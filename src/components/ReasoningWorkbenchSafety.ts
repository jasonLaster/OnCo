import { evaluateEligibilityLite, unreadDimensionsLite } from "@/lib/reasoning/eligibility";

/**
 * PATIENT-SAFETY FACTS ON THE /reasoning/ PROFILE FILTER, FOR THE BROWSER.
 *
 * The tumour board (src/lib/reasoning/tumor-board.ts) reads facts about a patient that no trial population in the graph
 * is written on (kidney and heart function, nerve damage and lung inflammation before treatment, whether a checkpoint
 * inhibitor is possible) and checks them against each option's drugs with the safety gates of
 * src/lib/reasoning/patient-safety.ts. That module reaches the engine and the schema, so it cannot ship to the browser.
 * This file mirrors the drug gates the profile filter offers, and nothing else: the dimensions and their values, the
 * drug lists, the regimen expansions, the severities and the bases. ReasoningWorkbenchSafety.test.ts holds every one of
 * them to the engine's copy and checks that the alerts match `contraindicationAlertsFor` on every decision model.
 *
 * It imports only the eligibility mirror, which imports nothing (src/lib/client-bundle.test.ts).
 */

export type SafetySeverityLite = "contraindicated" | "hold" | "warning";
export type SafetyGateLiteId = "checkpoint-ineligible" | "cisplatin-renal" | "cardiac-lvef" | "neuropathy" | "ild-deruxtecan" | "ild-checkpoint";

/** patient-safety.ts `REGIMEN_COMPONENTS`. */
export const REGIMEN_COMPONENTS_LITE: { readonly [regimen: string]: readonly string[] } = {
  folfirinox: ["fluorouracil", "leucovorin", "irinotecan", "oxaliplatin"],
  nalirifox: ["liposomal-irinotecan", "fluorouracil", "leucovorin", "oxaliplatin"],
  folfox: ["fluorouracil", "leucovorin", "oxaliplatin"],
  capox: ["capecitabine", "oxaliplatin"],
  "gemcitabine-nab-paclitaxel": ["gemcitabine", "nab-paclitaxel"],
  "relatlimab-nivolumab": ["relatlimab", "nivolumab"],
};

/** patient-safety.ts `CHECKPOINT_INHIBITORS`, `ANTHRACYCLINES`, `HER2_DIRECTED`, `NEUROTOXIC`, `ILD_HIGH_RISK_ADCS`. */
export const DRUG_LISTS_LITE = {
  checkpoint: ["pembrolizumab", "nivolumab", "atezolizumab", "durvalumab", "avelumab", "cemiplimab", "dostarlimab", "ipilimumab", "tremelimumab", "relatlimab"],
  anthracyclines: ["doxorubicin", "epirubicin"],
  her2Directed: ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan"],
  neurotoxic: ["oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine", "brentuximab-vedotin", "polatuzumab-vedotin"],
  ildAdcs: ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"],
} as const;

type GateLite = {
  id: SafetyGateLiteId;
  dimension: string;
  when: readonly string[];
  match: (drugs: readonly string[]) => { drugs: string[]; severity: SafetySeverityLite } | undefined;
  /** patient-safety.ts `SAFETY_GATES[].basis`, word for word. */
  basis: string;
};

const hit = (list: readonly string[], severity: SafetySeverityLite) => (drugs: readonly string[]) => {
  const found = drugs.filter((d) => list.includes(d));
  return found.length ? { drugs: found, severity } : undefined;
};

export const SAFETY_GATES_LITE: readonly GateLite[] = [
  {
    id: "checkpoint-ineligible", dimension: "checkpointEligibility", when: ["ineligible"], match: hit(DRUG_LISTS_LITE.checkpoint, "contraindicated"),
    basis: "The patient is stated to be ineligible for a checkpoint inhibitor (for example active autoimmune disease, an organ transplant, or a prior severe immune-related toxicity). An option that gives a PD-1, PD-L1, CTLA-4 or LAG-3 antibody cannot be offered.",
  },
  {
    id: "cisplatin-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs) => {
      if (!drugs.includes("cisplatin")) return undefined;
      return drugs.includes("carboplatin") ? { drugs: ["cisplatin"], severity: "warning" } : { drugs: ["cisplatin"], severity: "contraindicated" };
    },
    basis: "Creatinine clearance below 60 mL/min is the renal criterion of the consensus definition of cisplatin ineligibility (Galsky and colleagues); cisplatin is renally cleared and nephrotoxic.",
  },
  {
    id: "cardiac-lvef", dimension: "cardiacFunction", when: ["lvef-reduced"], match: hit([...DRUG_LISTS_LITE.anthracyclines, ...DRUG_LISTS_LITE.her2Directed], "hold"),
    basis: "Anthracyclines and HER2-directed drugs can reduce the left ventricular ejection fraction. With the fraction already reduced, they are not started without a cardiac review.",
  },
  {
    id: "neuropathy", dimension: "baselineNeuropathy", when: ["grade-2-or-higher"], match: hit(DRUG_LISTS_LITE.neurotoxic, "warning"),
    basis: "Platinum drugs, taxanes, vinca alkaloids, bortezomib and enfortumab vedotin cause or worsen peripheral neuropathy; with grade 2 or worse neuropathy before treatment, the drug, dose or schedule needs review.",
  },
  {
    id: "ild-deruxtecan", dimension: "priorIld", when: ["history-of-ild"], match: hit(DRUG_LISTS_LITE.ildAdcs, "hold"),
    basis: "Interstitial lung disease is a labelled, sometimes fatal toxicity of deruxtecan conjugates, and their registration trials excluded people with a history of non-infectious ILD or pneumonitis that needed steroids; the evidence does not cover this patient.",
  },
  {
    id: "ild-checkpoint", dimension: "priorIld", when: ["history-of-ild"], match: hit(DRUG_LISTS_LITE.checkpoint, "warning"),
    basis: "Pneumonitis is a recognised immune-related toxicity of checkpoint inhibitors; a history of ILD or pneumonitis needs review before one is given.",
  },
];

/** A safety fact the profile filter can set: the dimension, its values in plain words (situation.ts `DIMENSIONS`). */
export type SafetyToggle = { dimension: string; label: string; hint: string; values: { value: string; label: string }[] };

export const SAFETY_TOGGLES: readonly SafetyToggle[] = [
  {
    dimension: "checkpointEligibility", label: "Could a checkpoint inhibitor be given?", hint: "Immunotherapy such as pembrolizumab or nivolumab.",
    values: [{ value: "eligible", label: "Yes" }, { value: "ineligible", label: "No, it is ruled out" }],
  },
  {
    dimension: "renalFunction", label: "Kidney function (creatinine clearance)", hint: "In mL/min; an eGFR is not converted.",
    values: [{ value: "crcl-60-or-higher", label: "60 or higher" }, { value: "crcl-30-to-59", label: "30 to 59" }, { value: "crcl-under-30", label: "Below 30" }],
  },
  {
    dimension: "cardiacFunction", label: "Heart function (ejection fraction)", hint: "Against the threshold the team uses.",
    values: [{ value: "lvef-preserved", label: "Preserved" }, { value: "lvef-reduced", label: "Reduced" }],
  },
  {
    dimension: "baselineNeuropathy", label: "Nerve damage before treatment", hint: "Peripheral neuropathy, by CTCAE grade.",
    values: [{ value: "none-or-grade-1", label: "None, or grade 1" }, { value: "grade-2-or-higher", label: "Grade 2 or worse" }],
  },
  {
    dimension: "priorIld", label: "Lung inflammation before (ILD or pneumonitis)", hint: "Non-infectious, including from a drug.",
    values: [{ value: "none", label: "None" }, { value: "history-of-ild", label: "Yes, a history of it" }],
  },
];

export const SAFETY_SEVERITY_LABEL: Record<SafetySeverityLite, string> = {
  contraindicated: "Ruled out by a stated fact",
  hold: "On hold until reviewed",
  warning: "Caution",
};

export type SafetyOptionLite = { id: string; intervention: readonly string[]; branches: readonly Record<string, unknown>[] };
type Lite = Parameters<typeof evaluateEligibilityLite>[0][number];
type Patient = Lite;

/** An option's corpus drugs from its intervention keys (`interventionKey`), with every regimen id expanded. */
export function optionDrugsLite(intervention: readonly string[]): string[] {
  const drugs = intervention.filter((k) => !k.includes(":")).map((k) => k.replace(/\(.*\)$/, ""));
  return [...new Set(drugs.flatMap((d) => [d, ...(REGIMEN_COMPONENTS_LITE[d] ?? [])]))];
}

/** Whether these branches (and the model's situation, when given) are written on a dimension, implications included. */
function readsDimension(branches: readonly (readonly Lite[])[], situation: Lite | undefined, dimension: string, cancer: string, parents: ReadonlyMap<string, string>, value: string): boolean {
  return unreadDimensionsLite(branches, situation, { cancer, [dimension]: [value] } as Lite, parents).length === 0;
}

/**
 * The safety toggles worth showing for a decision: a gate that acts on a drug some option gives, on a dimension the
 * model's options are not already written on (the profile asks those itself).
 */
export function safetyTogglesFor(options: readonly SafetyOptionLite[], situation: Lite, parents: ReadonlyMap<string, string>): SafetyToggle[] {
  const branches = options.map((o) => o.branches as unknown as Lite[]);
  return SAFETY_TOGGLES.filter((t) => {
    if (readsDimension(branches, situation, t.dimension, situation.cancer, parents, t.values[0].value)) return false;
    const gates = SAFETY_GATES_LITE.filter((g) => g.dimension === t.dimension);
    return options.some((o) => { const drugs = optionDrugsLite(o.intervention); return gates.some((g) => g.match(drugs)); });
  });
}

export type SafetyAlertLite = { option: string; gate: SafetyGateLiteId; severity: SafetySeverityLite; dimension: string; drugs: string[]; deferredToModel: boolean; basis: string };

/**
 * `contraindicationAlertsFor` (patient-safety.ts) for the drug gates above: for every option the person is not ruled out
 * of, each gate whose dimension the person states only values it acts on, that the option's own branches leave open,
 * and that matches the option's drugs. A gate on a dimension other options are written on warns instead of excluding.
 */
export function safetyAlertsLite(options: readonly SafetyOptionLite[], situation: Lite, patient: Patient, parents: ReadonlyMap<string, string>): SafetyAlertLite[] {
  const allBranches = options.map((o) => o.branches as unknown as Lite[]);
  const out: SafetyAlertLite[] = [];
  for (const o of options) {
    const drugs = optionDrugsLite(o.intervention);
    if (!drugs.length) continue;
    const branches = o.branches as unknown as Lite[];
    if (evaluateEligibilityLite(branches, patient, parents).eligibility === "ineligible") continue;
    for (const gate of SAFETY_GATES_LITE) {
      const values = patient[gate.dimension];
      if (!Array.isArray(values) || !values.length || !values.every((v) => gate.when.includes(v))) continue;
      if (readsDimension([branches], undefined, gate.dimension, patient.cancer, parents, String(values[0]))) continue;
      const m = gate.match(drugs);
      if (!m) continue;
      const deferred = readsDimension(allBranches, situation, gate.dimension, patient.cancer, parents, String(values[0]));
      out.push({ option: o.id, gate: gate.id, severity: deferred ? "warning" : m.severity, dimension: gate.dimension, drugs: m.drugs, deferredToModel: deferred, basis: gate.basis });
    }
  }
  return out;
}
