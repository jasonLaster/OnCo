import type { SafetyAtomsLite } from "./ReasoningWorkbenchSafety";

export type RenalRule = { kind: "severe" } | ({ kind: "crcl" | "egfr" } & ({ below: number } | { through: number }));
export type LiverRule =
  | { kind: "grades"; grades: string; avoidSevere: boolean }
  | { kind: "umol"; ranges: readonly (readonly [number, number])[] }
  | { kind: "above-uln" } | { kind: "doubled" };
export type CountRule = Partial<Record<"anc" | "platelets", { floor: number; hold: boolean }>>;
export type OrganRules = {
  renal: Record<string, RenalRule>;
  liver: Record<string, LiverRule>;
  counts: Record<string, CountRule>;
};

// The compiled projection of sourced interactions and drug dosing. The parity test
// compares every entry to the server compiler, including drugs outside the models.
const grades = (grades: string, avoidSevere = false): LiverRule => ({ kind: "grades", grades, avoidSevere });
const hold = (floor: number) => ({ floor, hold: true });
export const organRulesLite: OrganRules = {
  renal: {
    mitotane: { kind: "severe" },
    pralatrexate: { kind: "severe" },
    belinostat: { kind: "crcl", through: 59 },
    vorasidenib: { kind: "crcl", through: 40 },
    afatinib: { kind: "egfr", through: 29 },
    lenalidomide: { kind: "crcl", through: 60 },
    ruxolitinib: { kind: "crcl", below: 60 },
    olaparib: { kind: "crcl", through: 50 },
    talazoparib: { kind: "crcl", through: 59 },
    lenvatinib: { kind: "severe" },
    capecitabine: { kind: "crcl", through: 50 },
    cisplatin: { kind: "crcl", below: 60 },
    oxaliplatin: { kind: "crcl", below: 30 },
    pemetrexed: { kind: "crcl", below: 45 },
    etoposide: { kind: "crcl", through: 50 },
    eribulin: { kind: "crcl", through: 49 },
    "brentuximab-vedotin": { kind: "crcl", below: 30 },
    pluvicto: { kind: "crcl", below: 50 },
    bleomycin: { kind: "crcl", below: 50 },
  },
  liver: {
    osimertinib: grades("C"), erlotinib: { kind: "doubled" }, gefitinib: grades("C"),
    alectinib: grades("C"), crizotinib: grades("BC"), selpercatinib: grades("C"),
    sotorasib: grades("C"), lapatinib: grades("C"), tucatinib: grades("C"),
    palbociclib: grades("C"), ribociclib: grades("BC"), abemaciclib: grades("C"),
    abiraterone: grades("BC", true), ibrutinib: grades("ABC", true), acalabrutinib: grades("C", true),
    zanubrutinib: grades("C"), venetoclax: grades("C"), bortezomib: grades("BC"),
    bosutinib: grades("ABC"), cabozantinib: grades("BC", true), lenvatinib: grades("C"),
    pazopanib: grades("BC", true), axitinib: grades("B"), regorafenib: grades("C", true),
    everolimus: grades("ABC"), docetaxel: { kind: "above-uln" },
    doxorubicin: { kind: "umol", ranges: [[20, 50], [50, 85]] },
    trabectedin: grades("BC", true), eribulin: grades("AB"),
    mitotane: grades("ABC", true), romidepsin: grades("BC"), vorinostat: grades("ABC"),
    belinostat: grades("BC", true), vorasidenib: grades("BC"), "brentuximab-vedotin": grades("BC"),
  },
  counts: {
    zynlonta: { anc: hold(1000), platelets: hold(50000) },
    talazoparib: { anc: hold(1000), platelets: hold(50000) },
    "trifluridine-tipiracil": { anc: hold(1500), platelets: hold(75000) },
    niraparib: { platelets: { floor: 150000, hold: false } },
  },
};

export type OrganGate = `${string}-renal` | `${string}-hepatic` | `${string}-anc` | `${string}-platelets`;
type Facts = Readonly<Record<string, unknown>>;
type OrganAlert = {
  option: string; drugs: string[]; gate: OrganGate; kind: "contraindication"; severity: "hold" | "warning";
  dimension: "hepaticFunction" | "bilirubin" | "egfr" | "anc" | "platelets";
  values: string[]; deferredToModel: false; detail: string; basis: string;
};

function measured(value: number | string | undefined) {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function affected(rule: RenalRule, n: number) {
  if (rule.kind === "severe") return n < 30; // the Situation severe band
  return "below" in rule ? n < rule.below : n <= rule.through;
}

function kidneyBasis(rule: RenalRule) {
  const limit = rule.kind === "severe" ? "severe kidney impairment"
    : `${rule.kind === "egfr" ? "an eGFR" : "a creatinine clearance"} ${"below" in rule ? "below " + rule.below : "of " + rule.through + " or lower"} ${rule.kind === "egfr" ? "mL/min/1.73 m²" : "mL/min"}`;
  return `With ${limit}, the team should check the drug’s kidney dosing guidance in DailyMed. A dose for one range may not apply at lower values.`;
}

// Keep the established gates for drugs with substitution or withholding rules.
// Register the other CrCl rows in both band screens so they also drive the profile toggle.
function renalBandGates(renal: OrganRules["renal"]) {
  return Object.entries(renal).flatMap(([id, rule]) => {
    if (rule.kind === "egfr" || ["cisplatin", "capecitabine", "bleomycin", "pemetrexed"].includes(id)) return [];
    return [{
      id: `${id}-renal` as const, kind: "contraindication" as const, dimension: "renalFunction" as const,
      when: affected(rule, 59) ? ["crcl-30-to-59", "crcl-under-30"] : ["crcl-under-30"],
      match: (drugs: readonly string[]) => drugs.includes(id) ? { drugs: [id], severity: "warning" as const } : undefined,
      basis: kidneyBasis(rule),
    }];
  });
}

function liverFinding(rule: LiverRule, bands: unknown, atoms: SafetyAtomsLite) {
  if (Array.isArray(bands) && bands.includes("adequate")) return;
  if (rule.kind === "grades") {
    const labels: Record<string, string> = { "mildly-impaired": "A", "moderately-impaired": "B", "severely-impaired": "C" };
    const grades = Array.isArray(bands) && bands.length ? bands.map(b => labels[b]) : [atoms.childPugh];
    if (!grades.every(g => typeof g === "string" && /^[ABC]$/.test(g) && rule.grades.includes(g))) return;
    const avoid = rule.avoidSevere && grades.every(g => g === "C");
    const basis = avoid ? "The drug label advises against use with severe liver impairment. The team should review treatment first."
      : "The team should check the drug’s DailyMed label for this degree of liver impairment and review the dose and monitoring plan.";
    return { dimension: "hepaticFunction" as const, values: Array.isArray(bands) && bands.length ? bands : grades.map(String), hold: avoid, basis };
  }
  const n = measured(rule.kind === "above-uln" ? atoms.bilirubinTimesUln : rule.kind === "doubled" ? atoms.bilirubinTimesBaseline : atoms.bilirubinUmolL);
  if (n === undefined) return;
  const hit = rule.kind === "above-uln" ? n > 1 : rule.kind === "doubled" ? n >= 2
    : rule.ranges.some(([low, high]) => n >= low && n <= high);
  if (!hit) return;
  const basis = rule.kind === "above-uln" ? "Bilirubin is above the upper limit of normal. The label advises against giving this drug."
    : rule.kind === "doubled" ? "Bilirubin has at least doubled from baseline. The team should review the label’s instructions for interrupting treatment."
    : `Bilirubin is ${n} µmol/L. The team should review the dose for this range before treatment.`;
  return { dimension: "bilirubin" as const, values: [String(n)], hold: rule.kind !== "umol", basis };
}

export function makeOrganScreen(rules: OrganRules) {
  return {
    bandGates: renalBandGates(rules.renal),
    hasInputs(patient: Facts, atoms?: SafetyAtomsLite) {
      return patient.anc || patient.platelets || patient.hepaticFunction || atoms?.childPugh ||
        atoms?.anc !== undefined || atoms?.platelets !== undefined || atoms?.egfr !== undefined ||
        atoms?.bilirubinTimesUln !== undefined || atoms?.bilirubinTimesBaseline !== undefined || atoms?.bilirubinUmolL !== undefined;
    },
    // The measured value resolves a straddling band, including a value exactly
    // at the upper end of an inclusive range. Never derive CrCl from eGFR.
    clearance(gate: string, value: SafetyAtomsLite[string]) {
      const n = measured(value);
      if (n === undefined || !gate.endsWith("-renal")) return;
      const rule = rules.renal[gate.slice(0, -6)];
      if (!rule || rule.kind === "egfr") return;
      return { n, values: affected(rule, n) ? [n < 30 ? "crcl-under-30" : n < 60 ? "crcl-30-to-59" : "crcl-60-or-higher"] : [] };
    },
    alerts(option: string, regimens: readonly string[][], patient: Facts, atoms: SafetyAtomsLite = {}, existing: readonly { gate: string; option: string }[] = []) {
      const out: OrganAlert[] = [];
      const blood = patient.anc || patient.platelets || atoms.anc !== undefined || atoms.platelets !== undefined;
      for (const id of new Set(regimens.flat())) {
        function add(gate: OrganGate, dimension: OrganAlert["dimension"], values: string[], hold: boolean, basis: string) {
          if (existing.some(a => a.option === option && a.gate === gate)) return;
          const severity = hold && regimens.every(r => r.includes(id)) ? "hold" : "warning";
          out.push({ option, gate, kind: "contraindication", drugs: [id], dimension, values, severity,
            deferredToModel: false, detail: `${id} needs review. ${basis}`, basis });
        }
        const renal = rules.renal[id], egfr = measured(atoms.egfr);
        if (renal?.kind === "egfr" && egfr !== undefined && affected(renal, egfr))
          add(`${id}-renal`, "egfr", [String(egfr)], false, kidneyBasis(renal));
        const liver = rules.liver[id];
        const hit = liver && liverFinding(liver, patient.hepaticFunction, atoms);
        if (hit) add(`${id}-hepatic`, hit.dimension, hit.values, hit.hold, hit.basis);
        if (!blood) continue;
        for (const dimension of ["anc", "platelets"] as const) {
          const rule = rules.counts[id]?.[dimension];
          if (!rule) continue;
          const n = measured(atoms[dimension]), bands = patient[dimension];
          // A broader band cannot prove that a narrower floor was crossed.
          const below = Array.isArray(bands) && bands.length && bands.every(b => {
            const cut = /^below-(\d+)$/.exec(b);
            return cut && Number(cut[1]) <= rule.floor;
          });
          if (n === undefined ? !below : n >= rule.floor) continue;
          const name = dimension === "anc" ? "absolute neutrophil count" : "platelet count";
          const action = rule.hold ? "review whether to delay treatment" : "check the starting dose for first-line maintenance";
          add(`${id}-${dimension}`, dimension, n === undefined ? bands as string[] : [String(n)], rule.hold,
            `The ${name} is below ${rule.floor.toLocaleString("en-US")} per microlitre. The dosing instructions call for the team to ${action}.`);
        }
      }
      return out;
    },
  };
}
export const organScreenLite = makeOrganScreen(organRulesLite);
