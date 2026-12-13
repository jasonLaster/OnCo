import type { SafetyAtomsLite, SafetySeverityLite } from "./ReasoningWorkbenchSafety";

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

/**
 * Baseline neutrophil floors the cytotoxic labels state themselves (DailyMed, read 2026-12-12), for drugs whose corpus
 * dosing record gives none. Each entry is the label's own threshold and words; the first entry of a drug whose `when`
 * holds and whose floor is crossed speaks, and it takes the place of any compiled floor for that drug. A stated band
 * proves a floor crossed only when its whole range lies under it, as for the compiled floors. `inclusive`: the label
 * bars the floor itself (Jevtana, "≤1,500"). Labels read and found to give no baseline floor, only a count to recover
 * before a later cycle or a reduction after a nadir, are not here: epirubicin, liposomal doxorubicin, irinotecan,
 * oxaliplatin, etoposide, carboplatin, cisplatin, lomustine, melphalan, daunorubicin, busulfan, idarubicin, cytarabine,
 * vincristine, dactinomycin, procarbazine, bleomycin, ifosfamide and methotrexate. Cyclophosphamide is not here either:
 * its label bars neutrophils of 1,500 or fewer only together with platelets under 50,000.
 */
export type LabelCountFloor = {
  drug: string; floor: number; inclusive?: boolean; hold: boolean; basis: string;
  /** The patient facts under which this floor is the label's: AIDS-related Kaposi sarcoma has its own for paclitaxel. */
  when?: (patient: Readonly<Record<string, unknown>>) => boolean;
};
const statedOnly = (key: string, value: string) => (patient: Readonly<Record<string, unknown>>) => {
  const v = patient[key];
  return Array.isArray(v) && v.length > 0 && v.every(x => x === value);
};
const hivKs = statedOnly("ksType", "hiv-associated");
const PACLITAXEL_ANC = "The US paclitaxel label sets a baseline neutrophil floor, and below it paclitaxel is not started until the count has recovered (Paclitaxel Injection, USP; DailyMed, setid ea28753a-8631-460a-bfdc-b101eb8ac84a, read 2026-12-12). It says: \"Paclitaxel Injection, USP should not be used in patients with solid tumors who have baseline neutrophil counts of <1,500 cells/mm³ or in patients with AIDS-related Kaposi’s sarcoma with baseline neutrophil counts of <1,000 cells/mm³.\"";
export const LABEL_ANC_FLOORS: readonly LabelCountFloor[] = [
  { drug: "paclitaxel", floor: 1000, hold: true, when: hivKs, basis: PACLITAXEL_ANC },
  { drug: "paclitaxel", floor: 1500, hold: true, when: p => !hivKs(p), basis: PACLITAXEL_ANC },
  {
    drug: "nab-paclitaxel", floor: 1500, hold: true,
    basis: "The US label of paclitaxel protein-bound particles (Abraxane; DailyMed, setid 24d10449-2936-4cd3-b7db-a7683db721e4, read 2026-12-12) says: \"Do not administer ABRAXANE therapy to patients with baseline neutrophil counts of less than 1,500 cells/mm³\". Below that count it is not started until the count has recovered.",
  },
  {
    drug: "docetaxel", floor: 1500, hold: true,
    basis: "The US docetaxel label (DailyMed, setid dd0ca36d-1f54-4568-8d19-a7152addcd52, read 2026-12-12) says: \"Do not administer Docetaxel to patients with neutrophil counts of <1500 cells/mm³.\" Below that count it is not started until the count has recovered.",
  },
  {
    drug: "cabazitaxel", floor: 1500, inclusive: true, hold: true,
    basis: "The US cabazitaxel label (Jevtana; DailyMed, setid de3d9c26-572b-4ea4-9b2d-dd58a2b3e8fa, read 2026-12-12) says: \"JEVTANA is contraindicated in patients with neutrophil counts of ≤1,500 cells/mm³.\" At or below that count it is not started.",
  },
  {
    drug: "topotecan", floor: 1500, hold: true,
    basis: "The US topotecan injection label (Hycamtin; DailyMed, setid eeee060c-a9ec-423e-a374-8484009f8524, read 2026-12-12) says: \"Administer first cycle only to patients with baseline neutrophil counts of greater than or equal to 1,500/mm³ and platelet counts greater than or equal to 100,000/mm³.\" Below that count it is not started.",
  },
  {
    drug: "capecitabine", floor: 1500, hold: true,
    basis: "The US capecitabine label (Xeloda; DailyMed, setid e702d84d-7162-4751-bf37-d724cc7e45a5, read 2026-12-12) says: \"XELODA is not recommended in patients with baseline neutrophil counts <1.5 × 10⁹/L or platelet counts <100 × 10⁹/L.\" Below that count it is not started without a review.",
  },
  {
    drug: "temozolomide", floor: 1500, hold: true,
    basis: "The US temozolomide label (Temodar; DailyMed, setid 046a9011-3911-4d3f-a15f-fbb56d5aad56, read 2026-12-12) says: \"Prior to dosing, withhold TEMODAR until patients have an absolute neutrophil count (ANC) of 1.5 x 10⁹/L or greater and a platelet count of 100 x 10⁹/L or greater.\"",
  },
  {
    drug: "pemetrexed", floor: 1500, hold: true,
    basis: "The US pemetrexed label (Pemetrexed for Injection; DailyMed, setid 9483f06f-d725-0928-32a7-63aa12426740, read 2026-12-12) says: \"Obtain a complete blood count at the beginning of each cycle. Do not administer pemetrexed for injection until the ANC is at least 1500 cells/mm³ and platelet count is at least 100,000 cells/mm³.\"",
  },
  {
    drug: "liposomal-irinotecan", floor: 1500, hold: true,
    basis: "The US irinotecan liposome label (Onivyde; DailyMed, setid c8b58efa-1820-48a4-b70d-62918fc4abfc, read 2026-12-12) says: \"Withhold ONIVYDE for absolute neutrophil count below 1500/mm³ or neutropenic fever.\"",
  },
  {
    drug: "mitoxantrone", floor: 1500, hold: false,
    basis: "The US mitoxantrone label sets a baseline neutrophil floor outside acute leukaemia, where a low count may be the disease itself, so the team reviews the count rather than holding treatment (Mitoxantrone Injection, USP (concentrate); DailyMed, setid 1634528a-30c5-4309-acc8-4c0293ae14ae, read 2026-12-12). It says: \"Except for the treatment of acute nonlymphocytic leukemia, mitoxantrone injection (concentrate) therapy generally should not be given to patients with baseline neutrophil counts of less than 1,500 cells/mm³.\"",
  },
  {
    drug: "gemcitabine", floor: 500, hold: true,
    basis: "The US gemcitabine label sets the dose on the day of treatment by the neutrophil count, in its dose-modification table (Gemcitabine Injection; DailyMed, setid e18ed1cb-7dd0-4001-bfda-17d1f4587fb8, read 2026-12-12). For pancreatic and non-small cell lung cancer it gives the full dose at 1,000 per microlitre or more, 75% of it from 500 to 999, and none below 500. For breast cancer it holds the day 1 dose below 1,500.",
  },
  {
    drug: "gemcitabine", floor: 1000, hold: false,
    basis: "The US gemcitabine label sets the dose on the day of treatment by the neutrophil count, in its dose-modification table (Gemcitabine Injection; DailyMed, setid e18ed1cb-7dd0-4001-bfda-17d1f4587fb8, read 2026-12-12). For pancreatic and non-small cell lung cancer it gives the full dose at 1,000 per microlitre or more, 75% of it from 500 to 999, and none below 500. For breast cancer it holds the day 1 dose below 1,500.",
  },
];

/**
 * Renal thresholds a label states that the interaction table does not compile, read by `clearance` like the compiled
 * ones: a measured creatinine clearance below the cut is mapped to its band. Methotrexate: "Methotrexate elimination is
 * reduced in patients with renal impairment [creatinine clearance (CLcr) less than 90 mL/min, calculated using
 * Cockcroft-Gault]" (Methotrexate Injection, 8.6; DailyMed, read 2026-12-12).
 */
export const LABEL_RENAL_RULES: Readonly<Record<string, RenalRule>> = { methotrexate: { kind: "crcl", below: 90 } };

export type OrganGate = `${string}-renal` | `${string}-hepatic` | `${string}-anc` | `${string}-platelets`;
type Facts = Readonly<Record<string, unknown>>;
type OrganAlert = {
  option: string; drugs: string[]; gate: OrganGate; kind: "contraindication"; severity: SafetySeverityLite;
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

const ADCETRIS = "US Adcetris label, DailyMed setid 3904f8dd-1aef-3490-e48f-bd55f32ed67f";
const DOXORUBICIN = "US doxorubicin label, DailyMed setid 5f71f79a-4f14-472d-b982-e28c3ce8f972";
const DOCETAXEL = "US docetaxel label, DailyMed setid 2992d633-08fa-44f3-b14d-41700f24686b";

// Keep the established gates for drugs with substitution or withholding rules.
// Register the other CrCl rows in both band screens so they also drive the profile toggle.
function renalBandGates(renal: OrganRules["renal"]) {
  return Object.entries(renal).flatMap(([id, rule]) => {
    if (rule.kind === "egfr" || ["cisplatin", "capecitabine", "bleomycin", "pemetrexed"].includes(id)) return [];
    const avoid = id === "brentuximab-vedotin";
    return [{
      id: `${id}-renal` as const, kind: "contraindication" as const, dimension: "renalFunction" as const,
      when: affected(rule, 59) ? ["crcl-30-to-59", "crcl-under-30"] : ["crcl-under-30"],
      match: (drugs: readonly string[]) => drugs.includes(id) ? { drugs: [id], severity: avoid ? "hold" as const : "warning" as const } : undefined,
      basis: avoid ? `Avoid brentuximab vedotin when creatinine clearance is below 30 mL/min (${ADCETRIS}, section 8.6).` : kidneyBasis(rule),
    }];
  });
}

// Bilirubin conversion factor (https://pmc.ncbi.nlm.nih.gov/articles/PMC11135587/).
// An absolute concentration and a multiple of normal are comparable only with the reporting lab's ULN.
// When more than one reading is supplied, a lower one cannot clear a higher one.
function bilirubin(atoms: SafetyAtomsLite) {
  const umol = (mg: number) => mg * 17.1;
  const uln = measured(atoms.bilirubinUlnUmolL) || umol(measured(atoms.bilirubinUlnMgDl) ?? 0);
  const absolute = Math.max(measured(atoms.bilirubinUmolL) ?? 0, umol(measured(atoms.bilirubinMgDl) ?? 0));
  const multiple = measured(atoms.bilirubinTimesUln) ?? 0;
  return {
    umol: Math.max(absolute, multiple * uln),
    timesUln: Math.max(multiple, uln ? absolute / uln : 0),
  };
}

function liverFinding(id: string, rule: LiverRule, patient: Facts, atoms: SafetyAtomsLite) {
  const bands = patient.hepaticFunction;
  const labels: Record<string, string> = { "mildly-impaired": "A", "moderately-impaired": "B", "severely-impaired": "C" };
  const child = String(atoms.childPugh ?? "").trim().toUpperCase();
  const classes: Record<string, string> = { a: "A", b: "B", b7: "B", "b8-9": "B", c: "C" };
  const grades = /^[ABC]$/.test(child) ? [child]
    : Array.isArray(patient.childPugh) && patient.childPugh.length ? patient.childPugh.map(g => classes[String(g).toLowerCase()])
    : Array.isArray(bands) ? bands.map(b => labels[b]) : [];
  function finding(dimension: "hepaticFunction" | "bilirubin", values: string[], severity: SafetySeverityLite, reason: string) {
    const discrepancy = Array.isArray(bands) && bands.includes("adequate")
      ? " This result conflicts with the recorded assessment of adequate liver function. Check both before treatment." : "";
    return { dimension, values, severity, basis: reason + discrepancy };
  }
  if (rule.kind === "grades") {
    if (!grades.length || !grades.every(g => g && rule.grades.includes(g))) return;
    if (id === "brentuximab-vedotin")
      return finding("hepaticFunction", grades, "hold", `Avoid brentuximab vedotin in moderate or severe liver impairment (Child-Pugh B or C, ${ADCETRIS}, section 8.7).`);
    const avoid = rule.avoidSevere && grades.every(g => g === "C");
    return finding("hepaticFunction", grades, avoid ? "hold" : "warning", avoid
      ? "The drug label advises against use with severe liver impairment. The team should review treatment first."
      : "The team should check the drug’s DailyMed label for this degree of liver impairment and review the dose and monitoring plan.");
  }
  if (rule.kind === "doubled") {
    const n = measured(atoms.bilirubinTimesBaseline);
    if (n !== undefined && n >= 2) return finding("bilirubin", [String(n)], "hold",
      "Bilirubin has at least doubled from baseline. The team should review the label’s instructions for interrupting treatment.");
    return;
  }
  const { umol, timesUln } = bilirubin(atoms);
  if (rule.kind === "above-uln") {
    if (timesUln > 1) return finding("bilirubin", [String(timesUln)], "hold", id === "docetaxel"
      ? `Bilirubin is above the upper limit of normal. Avoid docetaxel (${DOCETAXEL}, section 5.2).`
      : "Bilirubin is above the upper limit of normal. The label advises against giving this drug.");
    const transaminase = Math.max(measured(atoms.astTimesUln) ?? 0, measured(atoms.altTimesUln) ?? 0);
    const alp = Math.max(measured(atoms.alkalinePhosphataseTimesUln) ?? 0, measured(atoms.alpTimesUln) ?? 0);
    if (id === "docetaxel" && transaminase > 1.5 && alp > 2.5)
      return finding("hepaticFunction", [String(transaminase), String(alp)], "hold",
        `AST or ALT is above 1.5 times the upper limit of normal and alkaline phosphatase is above 2.5 times that test’s upper limit. Avoid docetaxel (${DOCETAXEL}, section 5.2).`);
    return;
  }
  if (id === "doxorubicin") {
    const severe = grades.length > 0 && grades.every(g => g === "C");
    if (severe || umol > 85.5)
      return finding(severe ? "hepaticFunction" : "bilirubin", severe ? grades : [String(umol)], "contraindicated",
        `Doxorubicin is contraindicated with Child-Pugh class C or bilirubin above 5 mg/dL (85.5 µmol/L) (${DOXORUBICIN}, section 4).`);
  }
  // Doxorubicin's dose review continues from the first compiled band up to the contraindication.
  if (id === "doxorubicin" ? umol >= rule.ranges[0][0] : rule.ranges.some(([low, high]) => umol >= low && umol <= high))
    return finding("bilirubin", [String(umol)], "warning", `Bilirubin is ${Number(umol.toFixed(2))} µmol/L. The team should review the dose for this range before treatment.`);
}

/**
 * Whether a measured count, or failing it a stated band, is under a floor: a band proves it only when its whole range
 * is (a band "below N" with N at or under the floor). An inclusive floor is crossed at the floor itself.
 */
function crossed(floor: number, n: number | undefined, bands: unknown, inclusive = false): boolean {
  if (n !== undefined) return inclusive ? n <= floor : n < floor;
  return Array.isArray(bands) && bands.length > 0 && bands.every(b => {
    const cut = /^below-(\d+)$/.exec(String(b));
    return !!cut && Number(cut[1]) <= floor;
  });
}

export function makeOrganScreen(rules: OrganRules) {
  return {
    bandGates: renalBandGates(rules.renal),
    hasInputs(patient: Facts, atoms?: SafetyAtomsLite) {
      return patient.anc || patient.platelets || patient.hepaticFunction || patient.childPugh || atoms?.childPugh ||
        atoms?.anc !== undefined || atoms?.platelets !== undefined || atoms?.egfr !== undefined ||
        atoms?.bilirubinMgDl !== undefined || atoms?.astTimesUln !== undefined || atoms?.altTimesUln !== undefined ||
        atoms?.bilirubinTimesUln !== undefined || atoms?.bilirubinTimesBaseline !== undefined || atoms?.bilirubinUmolL !== undefined;
    },
    // The measured value resolves a straddling band, including a value exactly
    // at the upper end of an inclusive range. Never derive CrCl from eGFR.
    clearance(gate: string, value: SafetyAtomsLite[string]) {
      const n = measured(value);
      if (n === undefined || !gate.endsWith("-renal")) return;
      const rule = rules.renal[gate.slice(0, -6)] ?? LABEL_RENAL_RULES[gate.slice(0, -6)];
      if (!rule || rule.kind === "egfr") return;
      return { n, values: affected(rule, n) ? [n < 30 ? "crcl-under-30" : n < 60 ? "crcl-30-to-59" : "crcl-60-or-higher"] : [] };
    },
    alerts(option: string, regimens: readonly string[][], patient: Facts, atoms: SafetyAtomsLite = {}, existing: readonly { gate: string; option: string }[] = []) {
      const out: OrganAlert[] = [];
      const blood = patient.anc || patient.platelets || atoms.anc !== undefined || atoms.platelets !== undefined;
      for (const id of new Set(regimens.flat())) {
        function add(gate: OrganGate, dimension: OrganAlert["dimension"], values: string[], level: SafetySeverityLite, basis: string) {
          if (existing.some(a => a.option === option && a.gate === gate)) return;
          const severity = regimens.every(r => r.includes(id)) ? level : "warning";
          out.push({ option, gate, kind: "contraindication", drugs: [id], dimension, values, severity,
            deferredToModel: false, detail: `${id} needs review. ${basis}`, basis });
        }
        const renal = rules.renal[id], egfr = measured(atoms.egfr);
        if (renal?.kind === "egfr" && egfr !== undefined && affected(renal, egfr))
          add(`${id}-renal`, "egfr", [String(egfr)], "warning", kidneyBasis(renal));
        const liver = rules.liver[id];
        const hit = liver && liverFinding(id, liver, patient, atoms);
        if (hit) add(`${id}-hepatic`, hit.dimension, hit.values, hit.severity, hit.basis);
        if (!blood) continue;
        const labelled = LABEL_ANC_FLOORS.filter(f => f.drug === id);
        if (labelled.length) {
          const n = measured(atoms.anc), bands = patient.anc;
          const floor = labelled.find(f => (f.when?.(patient) ?? true) && crossed(f.floor, n, bands, f.inclusive));
          if (floor) {
            add(`${id}-anc`, "anc", n === undefined ? bands as string[] : [String(n)], floor.hold ? "hold" : "warning",
              `The absolute neutrophil count is ${floor.inclusive ? "at or below" : "below"} ${floor.floor.toLocaleString("en-US")} per microlitre. ${floor.basis}`);
          }
        }
        for (const dimension of ["anc", "platelets"] as const) {
          const rule = rules.counts[id]?.[dimension];
          if (!rule || (dimension === "anc" && labelled.length)) continue;
          const n = measured(atoms[dimension]), bands = patient[dimension];
          // A broader band cannot prove that a narrower floor was crossed.
          const below = Array.isArray(bands) && bands.length && bands.every(b => {
            const cut = /^below-(\d+)$/.exec(b);
            return cut && Number(cut[1]) <= rule.floor;
          });
          if (n === undefined ? !below : n >= rule.floor) continue;
          const name = dimension === "anc" ? "absolute neutrophil count" : "platelet count";
          const action = rule.hold ? "review whether to delay treatment" : "check the starting dose for first-line maintenance";
          add(`${id}-${dimension}`, dimension, n === undefined ? bands as string[] : [String(n)], rule.hold ? "hold" : "warning",
            `The ${name} is below ${rule.floor.toLocaleString("en-US")} per microlitre. The dosing instructions call for the team to ${action}.`);
        }
      }
      return out;
    },
  };
}
export const organScreenLite = makeOrganScreen(organRulesLite);
