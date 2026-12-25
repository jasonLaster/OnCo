/**
 * SINGLE-SOURCE MECHANISTIC SAFETY RULES: ONE DECLARATIVE RULE SET FOR THE BOARD AND THE BROWSER.
 *
 * Today the tumour board's safety gates (patient-safety.ts, with patient-safety-organ.ts and patient-safety-ddi.ts) are
 * code, and the /reasoning/ profile filter carries a hand-written copy of some of them (ReasoningWorkbenchSafety.ts).
 * A copy drifts: Wave 25D found seven places where the two disagreed. The white paper's cure (docs/IDEAL-ARCHITECTURE-
 * WHITEPAPER.md, "Single-source mechanistic safety") is to compile every reviewed rule once, as data, and to run the
 * same data through the same evaluator on both sides. This module is that compiler, evaluator and audit:
 *
 *   compileSafetyRulePack      the corpus safety tables (drug lists, organ thresholds, interaction index, pregnancy
 *                              label readings), handed in as plain data, compiled into a deterministic, JSON-ready
 *                              `CompiledSafetyPack` of declarative `CompiledSafetyRule`s.
 *   evaluateCompiledRules      one option, one patient, one rule set: the findings, sorted. Pure and deterministic;
 *                              the same function runs at build time and in the browser.
 *   sliceSafetyPack            only the rules a page's drugs can trip, so a static tool page ships no dead rules.
 *   encodeSafetyPack           a compact JSON wire form (row deltas and a string table), and `decodeSafetyPack` back.
 *   auditSafetyMirrorCoverage  every rule family against every decision model, with positive cases, negative
 *                              controls, absent facts, boundary values (cut - 1, cut, cut + 1) and conflicting inputs,
 *                              reporting any disagreement between a reference evaluator and a mirror by
 *                              (model, option, gate family).
 *
 * This file imports nothing at run time, so a client component may import it without pulling the corpus, the graph or
 * the decision engine into the browser (src/lib/client-bundle.test.ts). The corpus is read by the caller and passed to
 * `compileSafetyRulePack` as a `SafetyRuleSource`; the test builds that source from the live tables.
 *
 * What a rule may conclude is fixed by the board's conventions (patient-safety.ts):
 *  - A stated fact acts only when every value stated on its dimension is a value the rule acts on.
 *  - A measured value acts only when it was measured. An absent, blank, non-numeric or negative value is silence,
 *    never reassurance and never a trigger. A measurement takes precedence over a stated band on the same quantity.
 *  - A cut is applied exactly as its label words it: "less than 45 mL/min" is strict, "30 to 50 mL/min" is inclusive.
 *  - A drug that only a co-administered backbone gives is never dropped. The least restrictive permitted regimen decides
 *    whether the gate blocks treatment. An organ screen holds only a drug every regimen gives.
 *  - A drug applied to the skin is read on its own label: a rule written for systemic treatment does not read it.
 *  - An option whose own evidence is written on the dimension is decided by its evidence; a model that reads the
 *    dimension elsewhere turns the rule's finding into a deferred warning.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------------------------------------------------

export type CompiledSeverity = "warning" | "hold" | "contraindicated";
export const COMPILED_SEVERITIES: readonly CompiledSeverity[] = ["contraindicated", "hold", "warning"];
const RANK: Readonly<Record<CompiledSeverity, number>> = { contraindicated: 0, hold: 1, warning: 2 };

/** The cumulative anthracycline atoms and the dose at which each holds a further course of the class. */
export const ANTHRACYCLINE_CUMULATIVE_ATOMS = [
  { atom: "priorDoxorubicinMgM2", drug: "doxorubicin", holdAtMgM2: 400 },
  { atom: "priorEpirubicinMgM2", drug: "epirubicin", holdAtMgM2: 900 },
  { atom: "priorLiposomalDoxorubicinMgM2", drug: "liposomal doxorubicin", holdAtMgM2: 450 },
] as const;

// Salvage TIP in germ-cell cancer has a separate treatment context.
export const isPenileTip = (cancer: string | undefined, drugs: readonly string[]) =>
  cancer === "penile" && ["paclitaxel", "ifosfamide", "cisplatin"].every(d => drugs.includes(d)) && !drugs.includes("carboplatin");

/** A drug contraindication blocks the choice only when even the least restrictive alternative blocks it.
 * Unverified trial fitness remains a review of the chosen combination. */
export function backboneSeverity(hits: readonly ({ severity: CompiledSeverity } | undefined)[], fitness: boolean): CompiledSeverity {
  if (fitness || !hits.length || hits.some(h => !h || h.severity === "warning")) return "warning";
  return hits.some(h => h?.severity === "hold") ? "hold" : "contraindicated";
}

// Only the irinotecan injection label below is being applied to *6 carriers.
// A bare "6/6" can describe wild type at *28 and is not the diplotype "*6/*6".
export const GENOTYPE_REVIEWS = [
  {
    gate: "ugt1a1-poor-metaboliser", atom: "ugt1a1Genotype", gene: "UGT1A1", drug: "irinotecan",
    values: ["*6/*6", "*6/*28", "*28/*6"],
    basis: "Reduced UGT1A1 activity increases the risk of severe neutropenia with irinotecan. Review the starting dose and blood count monitoring before treatment (US irinotecan label, DailyMed setid b3526a9e-9408-4be5-bac7-8b9cf1babdab, sections 2.3 and 5.3).",
  },
  ...([
    { gate: "tpmt-deficiency", atom: "tpmtStatus", gene: "TPMT" },
    { gate: "nudt15-deficiency", atom: "nudt15Status", gene: "NUDT15" },
  ] as const).map(r => ({
    ...r, drug: "mercaptopurine", values: ["poor-metaboliser"],
    basis: `Poor metabolism due to ${r.gene} deficiency increases the risk of bone marrow suppression with mercaptopurine. Review the starting dose and blood count monitoring before treatment (US mercaptopurine label, DailyMed setid 0a366cf3-91f0-4aa4-8f34-a7a27cad8f15, sections 2.2 and 5.1).`,
  })),
] as const;

export const homozygous28 = (value: unknown) => value === "*28/*28" || value === "homozygous-28";
export const CYP_CONFLICT_REVIEW = "Both a strong CYP3A4 inducer and a CYP3A4 inhibitor are active. Hold treatment until a pharmacist reviews the medicines.";
export const cypConflictValues = (values?: string | readonly string[]) =>
  Array.isArray(values) && values.length ? [...values].sort() : ["hold"];
// Only extend moderate inhibition to drugs whose label we have checked for this strength.
export const MODERATE_CYP3A4 = [{
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor", drug: "olaparib",
  review: "Avoid combining olaparib with a moderate CYP3A inhibitor. If unavoidable, ask the team to review the olaparib dose before treatment.",
  basis: "Lynparza, sections 7.2 and 2.4 (DailyMed setid 741ff3e3-dc1a-45a6-84e5-2481b27131aa). Fluconazole, Drug Interactions, Olaparib (DailyMed setid 737e0fac-a2d2-4053-a0d7-edbfb6248f69).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:everolimus", drug: "everolimus",
  review: "Ask the pharmacist whether the moderate CYP3A4 inhibitor also inhibits P-gp. If it does, the Afinitor label calls for a lower everolimus dose.",
  basis: "Afinitor, sections 7.1 and 12.3 (DailyMed setid 2150f73a-179b-4afc-b8ce-67c85cc72f04). Verapamil inhibits both and increased everolimus AUC 3.5-fold.",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:venetoclax", drug: "venetoclax",
  review: "Reduce the venetoclax dose by at least half with a moderate CYP3A inhibitor, and monitor more closely for toxicity.",
  basis: "Venclexta, section 2.6, Table 8 (DailyMed setid b118a40d-6b56-cee3-10f6-ded821a97018).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:ibrutinib", drug: "ibrutinib",
  review: "Lower the ibrutinib dose with a moderate CYP3A inhibitor. The label gives 280 mg once daily for B-cell malignancies.",
  basis: "Imbruvica, section 2.3 (DailyMed setid 0dfd0279-ff17-4ea9-89be-9803c71bab44).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:acalabrutinib", drug: "acalabrutinib",
  review: "Reduce the acalabrutinib dose with a moderate CYP3A inhibitor. The label gives 100 mg once daily.",
  basis: "Calquence, sections 2.2 and 7.1 (DailyMed setid b1409184-3267-4d8c-8f17-4e01f69828b1).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:zanubrutinib", drug: "zanubrutinib",
  review: "Reduce the zanubrutinib dose with a moderate CYP3A inhibitor. The label gives 80 mg twice daily.",
  basis: "Brukinsa, section 2.3 (DailyMed setid 3e08fe23-d70e-424c-bc51-1222e320f902).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:avapritinib", drug: "avapritinib",
  review: "Avoid combining avapritinib with a moderate CYP3A inhibitor. If unavoidable, the label lowers the starting dose.",
  basis: "Ayvakit, section 2.6 (DailyMed setid 645c887c-8cd4-4623-8da9-ac223d71a8b9).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:bosutinib", drug: "bosutinib",
  review: "Avoid combining bosutinib with a moderate CYP3A inhibitor.",
  basis: "Bosulif, section 7.1 (DailyMed setid d5929f91-6496-4c0e-97e8-0bd524e15763).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:encorafenib", drug: "encorafenib",
  review: "Avoid combining encorafenib with a moderate CYP3A4 inhibitor. If unavoidable, the label reduces the encorafenib dose.",
  basis: "Braftovi, section 2.6 (DailyMed setid 235dfc38-0f0b-4037-b501-7a9f4294740c).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:neratinib", drug: "neratinib",
  review: "Ask the pharmacist whether the moderate CYP3A4 inhibitor also inhibits P-gp. If it does, the label says to avoid combining it with neratinib.",
  basis: "Nerlynx, section 7.1 (DailyMed setid d1e41dcf-e82a-47c2-a0ad-6c6eef621834).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:lurbinectedin", drug: "lurbinectedin",
  review: "Avoid combining lurbinectedin with a moderate CYP3A inhibitor. If unavoidable, the label halves the dose.",
  basis: "Zepzelca, section 2.3 (DailyMed setid 632bb50c-3bcb-4c85-9056-fc33410550ae).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:selpercatinib", drug: "selpercatinib",
  review: "Avoid combining selpercatinib with a moderate CYP3A inhibitor. If unavoidable, ask the team to review the dose and ECG monitoring.",
  basis: "Retevmo, section 2.6 (DailyMed setid 7fa848ba-a59c-4144-9f52-64d090f4d828).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:pemigatinib", drug: "pemigatinib",
  review: "Avoid combining pemigatinib with a moderate CYP3A inhibitor. If unavoidable, the label reduces the dose.",
  basis: "Pemazyre, section 2.4 (DailyMed setid 9e1f2222-1d89-4e63-989c-ccebe2ab1eb4).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:capivasertib", drug: "capivasertib",
  review: "Reduce capivasertib to 320 mg twice daily, 4 days on and 3 days off, with a moderate CYP3A inhibitor.",
  basis: "Truqap, section 2.6 (DailyMed setid d698c106-2322-401e-b738-cbd83c843ecf).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:elacestrant", drug: "elacestrant",
  review: "Avoid combining elacestrant with a moderate CYP3A inhibitor.",
  basis: "Orserdu, sections 2.4 and 7.1 (DailyMed setid aa66ae5c-2bd2-4444-8178-b55651e054ef).",
}, {
  ruleId: "drug-interaction-cyp3a4:moderate-inhibitor:pacritinib", drug: "pacritinib",
  review: "Monitor for more side effects of pacritinib with a moderate CYP3A4 inhibitor.",
  basis: "Vonjo, section 7.1 (DailyMed setid 4b5ab444-0e1a-4984-99db-76ad11a298ee).",
}] as const;

export const BLEOMYCIN_REVIEW_UNITS = 400;
export const BLEOMYCIN_REVIEW = `Review lung toxicity before further bleomycin. Risk increases above a cumulative dose of ${BLEOMYCIN_REVIEW_UNITS} units and can occur at lower doses.`;
export const BLEOMYCIN_BASIS = `${BLEOMYCIN_REVIEW} Bleomycin for Injection, boxed warning (DailyMed setid 640602f9-a7df-46f0-a9b1-19c471008bee).`;
export const METHOTREXATE_INTERACTIONS = [
  { drug: "ibuprofen", atom: "activeIbuprofen", gate: "methotrexate-nsaid", name: "ibuprofen (an NSAID)" },
  { drug: "probenecid", atom: "activeProbenecid", gate: "methotrexate-probenecid", name: "probenecid" },
] as const;
export const MTX_LABEL = "b080eb92-fc72-4ce6-a7ab-3f9ce2415526";
export const mtxReview = (name: string) =>
  `Ask the pharmacist to review ${name} before methotrexate. If both are needed, monitor closely for methotrexate toxicity (DailyMed setid ${MTX_LABEL}, section 7.1).`;

export type SafetyRuleFamily =
  | "ddi" | "organ-renal" | "organ-hepatic" | "organ-haematologic" | "qtc" | "pharmacogenomic" | "comorbidity-or-exposure";
export const SAFETY_RULE_FAMILIES: readonly SafetyRuleFamily[] = [
  "ddi", "organ-renal", "organ-hepatic", "organ-haematologic", "qtc", "pharmacogenomic", "comorbidity-or-exposure",
];

/** Which of the option's drugs a rule reads: all of them, those given into the body, or those applied to the skin. */
export type SafetyRoute = "any" | "systemic" | "topical";
export type Comparator = "<" | "<=" | ">" | ">=";

/** Measured quantities, by the atom (`AtomicValues`) each is read from. */
export const METRIC_ATOMS = {
  crcl: "creatinineClearanceMlMin",
  egfr: "egfr",
  qtc: "qtcMs",
  anc: "anc",
  platelets: "platelets",
  bilirubinUln: "bilirubinTimesUln",
  bilirubinBaseline: "bilirubinTimesBaseline",
  bilirubinUmol: "bilirubinUmolL",
  childPugh: "childPugh",
  bleomycinCumulative: "priorBleomycinUnits",
  cisplatinCumulative: "priorCisplatinMgM2",
  priorDoxorubicinMgM2: "priorDoxorubicinMgM2",
  priorEpirubicinMgM2: "priorEpirubicinMgM2",
  priorLiposomalDoxorubicinMgM2: "priorLiposomalDoxorubicinMgM2",
  mediastinal: "priorMediastinalRadiotherapyGy",
  platinumFreeMonths: "platinumFreeMonths",
} as const;
export type SafetyMetric = keyof typeof METRIC_ATOMS;

/**
 * How a rule is applied to an option:
 *   gate         a board gate on a stated fact (or a measurement that refines one): skipped when the option's evidence
 *                is written on the dimension, deferred to a warning when the model reads it elsewhere, first rule per
 *                gate id wins, and only mandatory backbone risks can block treatment.
 *   screen       an organ or blood-count screen over every drug of every regimen; holds only a drug every regimen
 *                gives, and yields to a board gate of the same id.
 *   own-measure  a measurement against the option's own drugs (QTc, cumulative dose); never deferred.
 *   interaction  a drug interaction over every regimen, with in-plan pairs read within one regimen only.
 */
export type RuleMode = "gate" | "screen" | "own-measure" | "interaction";
/** What a co-administered backbone does to the rule: take the least restrictive match, read it as the option's own,
 * hold only a drug every regimen gives, or nothing (the rule reads the option's own drugs). */
export type BackbonePolicy = "downgrade" | "as-own" | "every-regimen" | "none";

export type MeasuredCut = { metric: SafetyMetric; comparator: Comparator; cutoff: number; unit: string };
/** A fact on another dimension that silences a rule: when any (or every) stated value is among `values`. */
export type Suppression = { dimension: string; values: string[]; how: "any" | "all" };

type AtomCondition =
  | { atom: string; values: readonly string[] }
  | { atom: string; comparator: Comparator; cutoff: number; unit: string };

// DailyMed prescribing information checked against the SPLs on 2026-12-12.
// Avastin §4 lists no contraindications. Its instructions to withhold treatment
// are blocking holds, distinct from formal contraindications.
const avastin = "DailyMed setid 939b5d1f-9fb2-4499-80ef-0607aa6b114e";
const bevacizumab = ["bevacizumab", "bevacizumab-glioma"] as const;
const surgeryDays = 28;
const haemoptysis = { comparator: ">=", cutoff: 2.5, unit: "mL" } as const;
const tice = "DailyMed setid c9b74876-e665-442b-87ad-b7333bc9a67a";
const bcg = ["bcg-intravesical"] as const;
// Use the longer end of each label's interval for screening. Keep the range visible to the team.
const catheterDays = 14;
const recentInfarctionWeeks = 6;
// The labels specify the action. Merck Manual Professional, Hypokalemia, defines the serum threshold.
const lowPotassium = { atom: "potassiumMmolL", comparator: "<", cutoff: 3.5, unit: "mmol/L" } as const;
const potassiumBasis = `The threshold of ${lowPotassium.cutoff} ${lowPotassium.unit} comes from Merck Manual Professional, Hypokalemia (https://www.merckmanuals.com/professional/nephrology/electrolyte-disorders/hypokalemia).`;
const tasigna = "Tasigna, sections 4 and 5.2 (DailyMed setid 6093952a-5248-45cb-ad17-33716a411146).";
const lowMagnesium = { atom: "magnesiumMmolL", comparator: "<", cutoff: 0.7, unit: "mmol/L" } as const;
const magnesiumBasis = `NHS Specialist Pharmacy Service defines hypomagnesaemia in adults as serum magnesium below ${lowMagnesium.cutoff} ${lowMagnesium.unit} (https://sps.nhs.uk/articles/treating-acute-hypomagnesaemia-in-adults/).`;
// Total calcium assumes normal plasma proteins. Ionised calcium does not depend on albumin.
const lowCalcium = [
  { atom: "calciumMmolL", comparator: "<", cutoff: 2.2, unit: "mmol/L" },
  { atom: "ionizedCalciumMmolL", comparator: "<", cutoff: 1.17, unit: "mmol/L" },
] as const;
const calciumBasis = "The calcium thresholds (total below 2.20 mmol/L, ionised below 1.17 mmol/L) come from Merck Manual Professional, Hypocalcemia (https://www.merckmanuals.com/professional/nephrology/electrolyte-disorders/hypocalcemia).";
const vanflyta = "Vanflyta, sections 4 and 5.1 and the dose modification table (DailyMed setid 29cdbcfe-497d-4e78-bb7b-2d4acafe8e86).";
const highGlucose = { atom: "glucoseMgDl", comparator: ">", cutoff: 250, unit: "mg/dL" } as const;

/** One alert per gate. Any matching condition suffices. Keep the thresholds,
 * drug ids and cited actions together for the board, browser and pack compiler. */
export const LABEL_SPECIFIC_SAFETY_RULES = [
  {
    gate: "vincristine-cmt", drugs: ["vincristine"], severity: "contraindicated",
    anyOf: [{ atom: "charcotMarieTooth", values: ["demyelinating"] }],
    detail: "Vincristine is contraindicated in the demyelinating form of Charcot–Marie–Tooth syndrome.",
    basis: "Vincristine Sulfate Injection, Contraindications (DailyMed setid 49596de6-ab18-49d1-9e5b-30968fc21c36).",
  },
  {
    gate: "ifosfamide-obstruction", drugs: ["ifosfamide"], severity: "contraindicated",
    anyOf: [{ atom: "urinaryOutflowObstruction", values: ["present"] }],
    detail: "Ifosfamide is contraindicated with urinary outflow obstruction. Correct the obstruction before treatment.",
    basis: "Ifosfamide for Injection, sections 4 and 5.3 (DailyMed setid 91e433a9-6800-43a6-ac13-a49a04a5aecd).",
  },
  {
    gate: "bevacizumab-surgery", drugs: bevacizumab, severity: "hold",
    anyOf: [
      { atom: "daysSinceMajorSurgery", comparator: "<", cutoff: surgeryDays, unit: "days" },
      { atom: "woundHealing", values: ["unhealed", "not-healed", "incomplete", "unresolved"] },
    ],
    detail: `Withhold bevacizumab until at least ${surgeryDays} days after major surgery and until the surgical wound has healed adequately.`,
    basis: `Avastin, sections 2.1 and 5.2 (${avastin}).`,
  },
  {
    gate: "bevacizumab-haemoptysis", drugs: bevacizumab, severity: "hold",
    // The v14 measurement uses the US spelling. Either spelling can establish the hold.
    anyOf: [{ atom: "recentHemoptysisMl", ...haemoptysis }, { atom: "recentHaemoptysisMl", ...haemoptysis }],
    detail: `Withhold bevacizumab after recent haemoptysis (coughing up at least ${haemoptysis.cutoff} mL of red blood).`,
    basis: `Avastin, sections 2.9 (Table 1) and 5.3 (${avastin}).`,
  },
  {
    gate: "methotrexate-third-space", drugs: ["methotrexate"], severity: "hold",
    anyOf: [{ atom: "thirdSpaceFluid", values: ["significant-pleural-effusion", "significant-ascites"] }],
    detail: "Hold methotrexate until the team drains significant third-space fluid (pleural effusion or ascites). Slow release of methotrexate from this fluid can prolong exposure and cause toxicity.",
    basis: "Methotrexate for Injection, section 5.17 and Medication Guide (DailyMed setid b080eb92-fc72-4ce6-a7ab-3f9ce2415526).",
  },
  {
    gate: "bcg-uti", drugs: bcg, severity: "hold",
    anyOf: [{ atom: "activeUTI", values: ["present"] }],
    detail: "Postpone BCG intravesical treatment until the urinary tract infection has resolved.",
    basis: `TICE BCG, Contraindications, Patients with Increased Risk of BCG Infection (${tice}).`,
  },
  {
    gate: "bcg-immunosuppression", drugs: bcg, severity: "contraindicated",
    anyOf: [{ atom: "immunosuppression", values: ["high-dose-corticosteroids", "severe"] }],
    detail: "BCG intravesical treatment is contraindicated in people with immunosuppression, including from high-dose corticosteroids.",
    basis: `TICE BCG, Contraindications, Immunosuppressed Patients (${tice}).`,
  },
  {
    gate: "bcg-traumatic-catheterization", drugs: bcg, severity: "hold",
    anyOf: [{ atom: "daysSinceTraumaticCatheterization", comparator: "<", cutoff: catheterDays, unit: "days" }],
    detail: `Hold BCG intravesical treatment after traumatic catheterisation. The label advises waiting 7 to ${catheterDays} days.`,
    basis: `TICE BCG, Contraindications, Patients with Increased Risk of BCG Infection, and Warnings, BCG Infection (${tice}).`,
  },
  {
    gate: "cyclophosphamide-obstruction", drugs: ["cyclophosphamide"], severity: "contraindicated",
    anyOf: [{ atom: "urinaryOutflowObstruction", values: ["present"] }],
    detail: "Cyclophosphamide is contraindicated with urinary outflow obstruction. Correct the obstruction before treatment.",
    basis: "Cyclophosphamide for Injection, sections 4 and 5.2 (DailyMed setid 1de02105-9c5b-4d11-bddf-bf8450d88b78).",
  },
  {
    gate: "doxorubicin-recent-mi", drugs: ["doxorubicin"], severity: "contraindicated",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: recentInfarctionWeeks * 7, unit: "days" }],
    detail: `Doxorubicin is contraindicated after a recent myocardial infarction (heart attack) within the past 4 to ${recentInfarctionWeeks} weeks.`,
    basis: "Doxorubicin Hydrochloride for Injection, section 4 (DailyMed setid d928625e-c1ef-4f25-8d25-764c8c6aab67).",
  },
  {
    gate: "epirubicin-recent-mi", drugs: ["epirubicin"], severity: "contraindicated",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: recentInfarctionWeeks * 7, unit: "days" }],
    detail: "Epirubicin is contraindicated after a recent myocardial infarction (heart attack).",
    basis: `Ellence, section 4 (DailyMed setid 0a03c798-a652-4895-b29c-3b521a89ba42). It gives no number of weeks, so OnCo borrows the ${recentInfarctionWeeks} weeks of the doxorubicin label.`,
  },
  {
    gate: "nilotinib-hypokalaemia", drugs: ["nilotinib"], severity: "contraindicated",
    anyOf: [lowPotassium],
    detail: "Nilotinib is contraindicated with low blood potassium (hypokalaemia). Correct the low potassium before starting treatment.",
    basis: `${tasigna} ${potassiumBasis}`,
  },
  {
    gate: "nilotinib-hypomagnesaemia", drugs: ["nilotinib"], severity: "contraindicated",
    anyOf: [lowMagnesium],
    detail: "Nilotinib is contraindicated with low blood magnesium (hypomagnesaemia). Correct the low magnesium before starting treatment.",
    basis: `${tasigna} ${magnesiumBasis}`,
  },
  {
    // This is a precaution while the readings disagree. No numeric QTc or label
    // threshold can be inferred. The mirror test checks the entire QT_PROLONGING list.
    gate: "qtc-conflict", severity: "hold",
    drugs: [
      "adagrasib", "amiodarone", "arsenic-trioxide", "ciprofloxacin", "clarithromycin", "crizotinib", "dasatinib", "domperidone",
      "encorafenib", "entrectinib", "eribulin", "escitalopram", "fluconazole", "gilteritinib", "haloperidol", "ibrutinib",
      "ivosidenib", "ketoconazole", "lapatinib", "lenvatinib", "methadone", "midostaurin", "mobocertinib", "nilotinib",
      "ondansetron", "osimertinib", "oxaliplatin", "pacritinib", "pazopanib", "posaconazole", "quizartinib", "revumenib",
      "ribociclib", "romidepsin", "selpercatinib", "sorafenib", "sunitinib", "tamoxifen", "vandetanib", "vemurafenib",
      "voriconazole",
    ],
    anyOf: [{ atom: "qtcConflict", values: ["conflict"] }],
    detail: "Conflicting QTc readings require review of the original ECGs or a repeat ECG before starting treatment.",
    basis: "OnCo precaution for drugs flagged for QT prolongation in the interaction table and label screens. For example, Kisqali requires a baseline ECG before treatment, section 5.3 (DailyMed setid aaeaef94-f3f5-4367-8ea2-b181d7be2da8).",
  },
  {
    gate: "ribociclib-hypokalaemia", drugs: ["ribociclib"], severity: "hold",
    anyOf: [lowPotassium],
    detail: "Hold off on starting ribociclib until the team corrects the low blood potassium (hypokalaemia).",
    basis: `Kisqali, section 5.3 (DailyMed setid aaeaef94-f3f5-4367-8ea2-b181d7be2da8). ${potassiumBasis}`,
  },
  {
    gate: "ribociclib-hypomagnesaemia", drugs: ["ribociclib"], severity: "hold",
    anyOf: [lowMagnesium],
    detail: "Hold off on starting ribociclib until the team corrects the low blood magnesium (hypomagnesaemia).",
    basis: `Kisqali, section 5.3 (DailyMed setid aaeaef94-f3f5-4367-8ea2-b181d7be2da8). ${magnesiumBasis}`,
  },
  {
    gate: "quizartinib-severe-electrolytes", drugs: ["quizartinib"], severity: "contraindicated",
    anyOf: [{ ...lowPotassium, cutoff: 3 }, { ...lowMagnesium, cutoff: 0.4 }],
    detail: "Quizartinib is contraindicated with severely low potassium or magnesium. Its label grades these as potassium below 3 mmol/L or magnesium below 0.4 mmol/L.",
    basis: vanflyta,
  },
  {
    gate: "quizartinib-electrolytes", drugs: ["quizartinib"], severity: "hold",
    anyOf: [lowPotassium, lowMagnesium],
    detail: "Hold off on starting quizartinib until the team corrects low blood potassium or magnesium.",
    basis: `${vanflyta} ${potassiumBasis} ${magnesiumBasis}`,
  },
  {
    gate: "vandetanib-electrolytes", drugs: ["vandetanib"], severity: "contraindicated", replaceable: true,
    anyOf: [lowPotassium, lowMagnesium, ...lowCalcium],
    detail: "Do not use vandetanib with low blood potassium, magnesium or calcium. Correct them first. Check a low total calcium against albumin or an ionised calcium.",
    basis: `Caprelsa, boxed warning (DailyMed setid e5721cb8-4185-47b9-bbb3-1c587e558a03). ${potassiumBasis} ${magnesiumBasis} ${calciumBasis}`,
  },
  {
    gate: "revumenib-electrolytes", drugs: ["revumenib"], severity: "hold",
    anyOf: [lowPotassium, lowMagnesium],
    detail: "Hold off on starting revumenib until the team corrects low blood potassium or magnesium.",
    basis: `Revuforj (DailyMed setid 6eb3cdbc-0e74-477d-82d6-3bb172d3f63f). ${potassiumBasis} ${magnesiumBasis}`,
  },
  {
    gate: "pacritinib-hypokalaemia", drugs: ["pacritinib"], severity: "hold",
    anyOf: [lowPotassium],
    detail: "Hold off on starting pacritinib until the team corrects the low blood potassium (hypokalaemia).",
    basis: `Vonjo (DailyMed setid 4b5ab444-0e1a-4984-99db-76ad11a298ee). ${potassiumBasis}`,
  },
  {
    gate: "enfortumab-vedotin-hyperglycaemia", drugs: ["enfortumab-vedotin"], severity: "hold",
    anyOf: [highGlucose],
    detail: `Hold enfortumab vedotin until blood glucose falls to ${highGlucose.cutoff} ${highGlucose.unit} or below.`,
    basis: "Padcev, sections 2.2 and 5.2 (DailyMed setid b5631d3e-4604-4363-8f20-11dfc5a4a8ed).",
  },
  {
    gate: "cabozantinib-melena", drugs: ["cabozantinib"], severity: "hold",
    anyOf: [{ atom: "recentMelena", values: ["present"] }],
    detail: "Hold cabozantinib for recent melena (black, tarry stools).",
    basis: "Cabozantinib can cause severe bleeding. Cabometyx, section 5.1 (DailyMed setid 3850cce2-6137-42e5-a792-d318c4a4b3b5).",
  },
  {
    gate: "lenvatinib-uncontrolled-hypertension", drugs: ["lenvatinib"], severity: "hold",
    anyOf: [{ atom: "hypertension", values: ["uncontrolled"] }],
    detail: "Defer starting lenvatinib until high blood pressure (hypertension) is controlled.",
    basis: "Lenvima, section 5.1 (DailyMed setid f4bedd21-efde-44c6-9d9c-b48b78d7ed1e).",
  },
] as const;

export type LabelSpecificSafetyRule = typeof LABEL_SPECIFIC_SAFETY_RULES[number];

/**
 * Renal limits a label states that the interaction table does not compile. A measured clearance is read against them.
 * Methotrexate: "Methotrexate elimination is reduced in patients with renal impairment [creatinine clearance (CLcr) less
 * than 90 mL/min, calculated using Cockcroft-Gault]" (Methotrexate Injection, 8.6; DailyMed, read 2026-12-12).
 * Pacritinib's limit is an eGFR, which is never converted from a creatinine clearance.
 */
export const LABEL_RENAL_RULES: Readonly<Record<string, RenalRuleSource>> = {
  methotrexate: { kind: "crcl", below: 90 },
  bendamustine: { kind: "crcl", below: 30 },
  vandetanib: { kind: "crcl", below: 50 },
  pacritinib: { kind: "egfr", below: 30 },
};
/** The rows above that hold below 30 mL/min and only warn at a higher labelled limit, with each label's words. */
export const LABEL_RENAL_HOLDS = [
  {
    drug: "bendamustine",
    basis: "The US bendamustine label (Bendeka, section 8.6; DailyMed setid ace9a43b-f9bd-4896-abfe-0ef4fec67ddf) says: \"Do not use BENDEKA in patients with creatinine clearance (CLcr) < 30 mL/min\".",
  },
  {
    drug: "vandetanib",
    basis: "The US vandetanib label (Caprelsa, section 5.12; DailyMed setid e5721cb8-4185-47b9-bbb3-1c587e558a03) says: \"Vandetanib is not recommended for use in patients with severe renal impairment (clearance below 30 mL/min).\" It lowers the starting dose to 200 mg from 30 to below 50 mL/min (section 2.1).",
  },
] as const;
export const PACRITINIB_RENAL_BASIS = "The US pacritinib label (Vonjo, section 8.7; DailyMed setid 4b5ab444-0e1a-4984-99db-76ad11a298ee) says: \"Avoid use of VONJO in patients with eGFR <30 mL/min\".";

/** Platelet floors stated beside the neutrophil floors of the same labels. The first floor crossed speaks. */
export const LABEL_PLATELET_FLOORS: readonly { drug: string; floor: number; hold: boolean; basis: string }[] = [
  {
    drug: "topotecan", floor: 100000, hold: true,
    basis: "The US topotecan label (Hycamtin; DailyMed setid eeee060c-a9ec-423e-a374-8484009f8524) gives the first cycle only with \"platelet counts greater than or equal to 100,000/mm³\".",
  },
  {
    drug: "capecitabine", floor: 100000, hold: true,
    basis: "The US capecitabine label (Xeloda; DailyMed setid e702d84d-7162-4751-bf37-d724cc7e45a5) says: \"XELODA is not recommended in patients with baseline neutrophil counts <1.5 × 10⁹/L or platelet counts <100 × 10⁹/L.\"",
  },
  {
    drug: "temozolomide", floor: 100000, hold: true,
    basis: "The US temozolomide label (Temodar; DailyMed setid 046a9011-3911-4d3f-a15f-fbb56d5aad56) withholds each dose until there is \"a platelet count of 100 x 10⁹/L or greater\".",
  },
  {
    drug: "pemetrexed", floor: 100000, hold: true,
    basis: "The US pemetrexed label (DailyMed setid 9483f06f-d725-0928-32a7-63aa12426740) says: \"Do not administer pemetrexed for injection until the ANC is at least 1500 cells/mm³ and platelet count is at least 100,000 cells/mm³.\"",
  },
  ...([[50000, true], [100000, false]] as const).map(([floor, hold]) => ({
    drug: "gemcitabine", floor, hold,
    basis: "The US gemcitabine label sets the dose by the platelet count on the day (DailyMed setid e18ed1cb-7dd0-4001-bfda-17d1f4587fb8). For pancreatic and non-small cell lung cancer it gives 75% of the dose from 50,000 to 99,999 and none below 50,000. For breast and ovarian cancer it holds or delays day 1 below 100,000.",
  })),
];

/**
 * Liver limits a label states in words the interaction table does not compile. Rows run worst first for each drug, and
 * the first that applies speaks. `grades` reads a Child-Pugh class or stated band. `metric` and `above` read bilirubin.
 */
export type LabelLiverRule = {
  drug: string; grades: string; metric: "bilirubinUln" | "bilirubinUmol"; above: number; severity: CompiledSeverity;
  /** The other drug the option may give in its place has no such limit. */
  replaceable?: boolean;
  basis: string;
};
const caprelsaLiver = "The US vandetanib label (Caprelsa, sections 2.1, 5.13 and 8.7; DailyMed setid e5721cb8-4185-47b9-bbb3-1c587e558a03) says: \"CAPRELSA is not recommended for use in patients with moderate and severe hepatic impairment\".";
const jevtanaLiver = "The US cabazitaxel label (Jevtana, section 2.3; DailyMed setid de3d9c26-572b-4ea4-9b2d-dd58a2b3e8fa) says: \"JEVTANA is contraindicated in patients with severe hepatic impairment\", a total bilirubin above 3 times the upper limit of normal.";
const zepzelcaLiver = "The US lurbinectedin label (Zepzelca, section 2.4; DailyMed setid 632bb50c-3bcb-4c85-9056-fc33410550ae) says: \"Avoid administration of ZEPZELCA in patients with severe hepatic impairment (total bilirubin > 3 × Upper Limit of Normal (ULN)).\"";
export const LABEL_LIVER_RULES: readonly LabelLiverRule[] = [
  { drug: "cabazitaxel", grades: "C", metric: "bilirubinUln", above: 3, severity: "contraindicated", basis: jevtanaLiver },
  { drug: "cabazitaxel", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "warning", basis: `${jevtanaLiver} Above 1.5 times, it lowers the dose to 15 mg/m².` },
  {
    drug: "epirubicin", grades: "C", metric: "bilirubinUmol", above: 85.5, severity: "contraindicated",
    basis: "The US epirubicin label (Ellence, section 4; DailyMed setid 0a03c798-a652-4895-b29c-3b521a89ba42) contraindicates it in \"Severe hepatic impairment (defined as Child-Pugh Class C or serum bilirubin level greater than 5 mg/dL)\". That is 85.5 µmol/L.",
  },
  {
    drug: "enfortumab-vedotin", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "hold",
    basis: "The US enfortumab vedotin label (Padcev, section 8.6; DailyMed setid b5631d3e-4604-4363-8f20-11dfc5a4a8ed) says: \"Avoid the use of PADCEV in patients with moderate or severe hepatic impairment (total bilirubin >1.5 × ULN and any AST).\"",
  },
  {
    drug: "mirvetuximab-soravtansine", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "hold",
    basis: "The US mirvetuximab label (Elahere, section 8.7; DailyMed setid 00c424b5-6ccd-48ab-9e88-1986451120e2) says: \"Avoid use of ELAHERE in patients with moderate or severe hepatic impairment (total bilirubin >1.5 ULN).\"",
  },
  {
    drug: "polatuzumab-vedotin", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "hold",
    basis: "The US polatuzumab vedotin label (Polivy, section 8.6; DailyMed setid 20a16ab2-f338-4abb-9dcd-254bd949a2bc) says: \"Avoid the administration of POLIVY in patients with moderate or severe hepatic impairment (total bilirubin greater than 1.5 × ULN and any AST).\"",
  },
  { drug: "lurbinectedin", grades: "C", metric: "bilirubinUln", above: 3, severity: "hold", basis: zepzelcaLiver },
  { drug: "lurbinectedin", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "warning", basis: `${zepzelcaLiver} In moderate impairment it lowers the dose to 1.6 mg/m².` },
  // Cabozantinib is itself held in class C, so it cannot take the place of vandetanib there.
  { drug: "vandetanib", grades: "C", metric: "bilirubinUln", above: Infinity, severity: "hold", basis: caprelsaLiver },
  { drug: "vandetanib", grades: "BC", metric: "bilirubinUln", above: 1.5, severity: "hold", replaceable: true, basis: caprelsaLiver },
];

// A positive grade here identifies an attributed reaction, even after resolution.
// Both hypersensitivity contraindications refer to history. Avastin calls for discontinuation.
export const RECHALLENGE_RULES = {
  enzalutamide: {
    gate: "enzalutamide-seizure", drugs: ["enzalutamide"], severity: "hold",
    anyOf: [{ atom: "priorEnzalutamideSeizureGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue XTANDI in patients who develop a seizure during treatment. Do not restart enzalutamide.",
    basis: "XTANDI, section 5.1 (DailyMed setid b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf).",
  },
  avapritinib: {
    gate: "avapritinib-intracranial-hemorrhage", drugs: ["avapritinib"], severity: "hold",
    anyOf: [{ atom: "priorAvapritinibIchGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue AYVAKIT if intracranial hemorrhage of any grade occurs. Do not restart avapritinib.",
    basis: "AYVAKIT, section 5.1 (DailyMed setid 645c887c-8cd4-4623-8da9-ac223d71a8b9).",
  },
  lenvatinib: {
    gate: "lenvatinib-arterial-thrombotic-event", drugs: ["lenvatinib"], severity: "hold",
    anyOf: [{ atom: "priorLenvatinibAteGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue LENVIMA following an arterial thrombotic event. Do not restart lenvatinib.",
    basis: "LENVIMA, section 5.3 (DailyMed setid f4bedd21-efde-44c6-9d9c-b48b78d7ed1e).",
  },
  axitinib: {
    gate: "axitinib-rpls", drugs: ["axitinib"], severity: "hold",
    anyOf: [{ atom: "priorAxitinibRplsGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue INLYTA in patients developing RPLS. Do not restart axitinib.",
    basis: "INLYTA, section 5.9 (DailyMed setid 84137882-e000-47da-bd5b-fa76ab3c76f9).",
  },
  osimertinib: {
    gate: "osimertinib-symptomatic-chf", drugs: ["osimertinib"], severity: "hold",
    anyOf: [{ atom: "priorOsimertinibSymptomaticChfGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue osimertinib after symptomatic congestive heart failure, even after recovery.",
    basis: "Tagrisso, section 5.3 (DailyMed setid 5e81b4a7-b971-45e1-9c31-29cea8c87ce7).",
  },
  dasatinib: {
    gate: "dasatinib-pah", drugs: ["dasatinib"], severity: "hold",
    anyOf: [{ atom: "priorDasatinibPahGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue dasatinib after confirmed pulmonary arterial hypertension, even after recovery.",
    basis: "Sprycel, section 5.5 (DailyMed setid 4764f37b-c9e6-4ede-bcc2-8a03b7c521df).",
  },
  trametinib: {
    gate: "trametinib-rvo", drugs: ["trametinib"], severity: "hold",
    anyOf: [{ atom: "priorTrametinibRvoGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue trametinib after documented retinal vein occlusion, even after recovery.",
    basis: "Mekinist, section 5.6 (DailyMed setid 0002ad27-779d-42ab-83b5-bc65453412a1).",
  },
  sunitinib: {
    gate: "sunitinib-tma", drugs: ["sunitinib"], severity: "hold",
    anyOf: [{ atom: "priorSunitinibTmaGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue sunitinib after thrombotic microangiopathy of any grade, even after recovery.",
    basis: "Sutent, sections 5.7 and 2.4, Table 2 (DailyMed setid 43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c).",
  },
  enfortumab: {
    gate: "enfortumab-sjs-ten", drugs: ["enfortumab-vedotin"], severity: "hold",
    anyOf: [{ atom: "priorEnfortumabSjsGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Permanently discontinue enfortumab vedotin after confirmed Stevens-Johnson syndrome (SJS) or toxic epidermal necrolysis (TEN), even after recovery.",
    basis: "Padcev, boxed warning and section 5.1 (DailyMed setid b5631d3e-4604-4363-8f20-11dfc5a4a8ed).",
  },
  rituximab: {
    gate: "rituximab-active-pml", drugs: ["rituximab"], severity: "hold",
    anyOf: [{ atom: "activePml", values: ["present"] }],
    detail: "Discontinue rituximab in patients with active progressive multifocal leukoencephalopathy (PML).",
    basis: "Rituxan, section 5.4 (DailyMed setid b172773b-3905-4a1c-ad95-bab4b6126563).",
  },
  lenalidomide: {
    gate: "lenalidomide-thalidomide-rash", drugs: ["lenalidomide"], severity: "hold",
    anyOf: [{ atom: "priorThalidomideRashGrade", comparator: ">=", cutoff: 4, unit: "grade" }],
    detail: "Do not give lenalidomide after a grade 4 rash associated with thalidomide.",
    basis: "Revlimid, section 5.9 (DailyMed setid 5fa97bf5-28a2-48f1-8955-f56012d296be).",
  },
  paclitaxel: {
    gate: "paclitaxel-hypersensitivity", drugs: ["paclitaxel"], severity: "contraindicated",
    anyOf: [{ atom: "priorPaclitaxelHypersensitivityGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Paclitaxel injection is contraindicated after a hypersensitivity reaction to paclitaxel injection.",
    basis: "Paclitaxel injection US prescribing information, Contraindications and Warnings (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e4be6cbf-72b9-4f7f-9b1b-459b2d35961a).",
  },
  oxaliplatin: {
    gate: "oxaliplatin-hypersensitivity", drugs: ["oxaliplatin"], severity: "contraindicated",
    anyOf: [{ atom: "priorPlatinumHypersensitivityGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Oxaliplatin is contraindicated after a hypersensitivity reaction to oxaliplatin or another platinum drug.",
    basis: "Oxaliplatin US prescribing information, section 4 (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e9e47f3c-9acc-44f5-b0bd-d26fe9d35d64).",
  },
  cisplatin: {
    gate: "cisplatin-hypersensitivity", drugs: ["cisplatin"], severity: "contraindicated",
    anyOf: [{ atom: "priorPlatinumHypersensitivityGrade", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Cisplatin is contraindicated after an allergic reaction to cisplatin or another platinum drug.",
    basis: "Cisplatin injection, section 4 (DailyMed setid 00396546-6a80-4b9f-a5f8-c22c1d1bb173).",
  },
  carboplatin: {
    gate: "carboplatin-hypersensitivity", drugs: ["carboplatin"], severity: "contraindicated",
    anyOf: [{ atom: "priorPlatinumHypersensitivityGrade", comparator: ">=", cutoff: 3, unit: "grade" }],
    detail: "Carboplatin is contraindicated after a severe allergic reaction to cisplatin or another platinum drug.",
    basis: "Carboplatin injection, Contraindications (DailyMed setid 48aa7ef3-9f44-2a08-e054-00144ff88e88). OnCo reads severe as grade 3 or higher. The newer Kyxata carboplatin label lists no contraindications (DailyMed setid f91c48da-68d1-4aa7-89b8-d84a3e8b629b).",
  },
  bevacizumab: {
    gate: "bevacizumab-gi-perforation", drugs: ["bevacizumab", "bevacizumab-glioma"], severity: "hold",
    anyOf: [{ atom: "priorBevacizumabGiPerforation", comparator: ">", cutoff: 0, unit: "grade" }],
    detail: "Do not restart bevacizumab after gastrointestinal perforation. The Avastin label calls for discontinuation for any grade.",
    basis: "Avastin US prescribing information, sections 2.9 and 5.1 (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=939b5d1f-9fb2-4499-80ef-0607aa6b114e).",
  },
} as const;
export type RechallengeRule = typeof RECHALLENGE_RULES[keyof typeof RECHALLENGE_RULES];

export const CHECKPOINT_HOLD = [
  { atom: "priorCheckpointMyocarditisGrade", comparator: ">=", cutoff: 2, unit: "grade" },
  { atom: "priorCheckpointPneumonitisGrade", comparator: ">=", cutoff: 3, unit: "grade" },
  { atom: "checkpointRechallengeHold", values: ["hold"] },
] as const;
export const CHECKPOINT_REVIEW = "Hold checkpoint rechallenge pending specialist review of the prior toxicity, causality and the proposed drug’s label.";
export const CHECKPOINT_BASIS = "KEYTRUDA US prescribing information, dosage modifications for adverse reactions (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287).";

export type SafetyCondition =
  | { kind: "any-of"; conditions: readonly AtomCondition[] }
  | {
    kind: "stated"; dimension: string; when: string[];
    /** The stated values must include one of these, and none of `forbid`. */
    requireAny?: string[]; forbid?: string[];
    fitness?: "severe" | "reduced";
    evidence?: "preoperative" | "plasma" | "pdl1";
    /** When every stated value is among `values`, this severity replaces the rule's; the first that applies wins. */
    severityIfAll?: { values: string[]; severity: CompiledSeverity }[];
    /** A measurement that replaces the stated band when given (`MEASURE_BANDS` names its band). */
    measured?: MeasuredCut & { severity?: CompiledSeverity };
  }
  | ({ kind: "measured"; enzymes?: typeof DOCETAXEL_LIMITS; require?: Suppression; bandDimension?: string; suppressIf?: Suppression } & MeasuredCut)
  | { kind: "grade"; metric: "childPugh"; grades: string[]; avoidSevere: boolean; bandDimension: string; suppressIf?: Suppression }
  | { kind: "range"; metric: SafetyMetric; ranges: [number, number][]; unit: string; suppressIf?: Suppression }
  | ({ kind: "qtc"; plausible: [number, number]; suppressIf?: Suppression } & MeasuredCut)
  | { kind: "implausible"; metric: SafetyMetric; plausible: [number, number]; unit: string }
  | { kind: "exposure"; dimension: string; allIn: string[]; atom?: string; confirmedBy?: string }
  | {
    kind: "in-plan"; direction: "inducer" | "inhibitor"; perpetrators: Record<string, "strong" | "moderate">; substrates: string[];
    except?: { option: string; perpetrator: string; substrate: string }[];
  }
  | {
    kind: "radiotherapy-site"; dimension: string; when: string[];
    pelvicWords: string[]; pelvicIds: string[]; pelvicCancers: string[]; abdominalIds: string[]; elsewhere: CompiledSeverity;
  };

export type SourceBasis = { citation: string; section?: string };

export type CompiledSafetyRule = {
  /** Unique within a pack. */
  ruleId: string;
  /** The alert id the board shows; several rules may share one, and the first that fires speaks. */
  gate: string;
  family: SafetyRuleFamily;
  mode: RuleMode;
  /** The products the rule acts on (corpus drug ids, or a route label id such as `fluorouracil-topical`). */
  drugs: string[];
  /** Instead of a list: every drug except these (the hepatitis B opinion and unread pregnancy labels). */
  anyDrugExcept?: string[];
  /** The procedure the drug must be given by, such as `percutaneous-hepatic-perfusion`. */
  procedure?: string;
  route: SafetyRoute;
  /** Read each drug on its route's own label (`CompiledSafetyPack.routeLabels`). */
  readsRouteLabel?: boolean;
  /** Systemic cytotoxics used to assess the intensity of a regimen. */
  cytotoxic?: string[];
  appliesToBackbones: boolean;
  backbone: BackbonePolicy;
  condition: SafetyCondition;
  severity: CompiledSeverity;
  /** The first entry naming a matched drug decides the severity, unless the patient's cancer is within `unlessLineage`. */
  escalate?: { drugs: string[]; severity: CompiledSeverity; unlessLineage?: string[] }[];
  /** A drug the option may give instead: with it present, only a warning. */
  downgradeIfPresent?: string[];
  /** A matched drug the option may replace with an alternative outside `barred` is only a warning. */
  swap?: { policy: "all-or-nothing" | "per-drug"; barred: string[] };
  mechanism?: string;
  gene?: string;
  phenotype?: string[];
  requiredCheck: string;
  sourceBasis: SourceBasis;
};

export const SAFETY_PACK_SCHEMA = "onco.safety-rules/1";
export type CompiledSafetyPack = {
  schema: typeof SAFETY_PACK_SCHEMA;
  /** Evaluation order: the first rule per gate id that fires speaks. */
  rules: CompiledSafetyRule[];
  /** Regimen ids and their component drugs (safety-fitness.ts `REGIMEN_COMPONENTS`). */
  regimens: Record<string, string[]>;
  /** Options that apply a drug to the skin, and the drugs (safety-fitness.ts `TOPICAL_OPTIONS`). */
  topical: Record<string, string[]>;
  /** A drug read on another route's label, by option (reproductive-safety.ts `ROUTE_LABELS`). */
  routeLabels: Record<string, Record<string, string>>;
  /** The reviewed basis texts, by gate id (or `ruleId:drug`); only when compiled with `includeBasisText`. */
  bases?: Record<string, string>;
  /** FNV-1a of the rules' canonical JSON: two surfaces holding the same digest hold the same rules. */
  digest: string;
};

/** The Situation bands a measured value falls in: `renalFunction` for creatinine clearance. */
export const MEASURE_BANDS: Partial<Record<SafetyMetric, readonly { below: number; value: string }[]>> = {
  crcl: [{ below: 30, value: "crcl-under-30" }, { below: 60, value: "crcl-30-to-59" }, { below: Infinity, value: "crcl-60-or-higher" }],
};
/** `hepaticFunction` bands as Child-Pugh classes (patient-safety-organ.ts). */
export const HEPATIC_BAND_GRADES: Readonly<Record<string, string>> = { "mildly-impaired": "A", "moderately-impaired": "B", "severely-impaired": "C" };

// ---------------------------------------------------------------------------------------------------------------------
// Evaluator
// ---------------------------------------------------------------------------------------------------------------------

/** One decision option, as either surface knows it. */
export type CompiledOption = {
  id: string;
  /** The option's own drugs, regimen ids expanded (patient-safety.ts `optionDrugs`). */
  drugs: readonly string[];
  /** The option's drugs once per co-administered backbone (`safetyRegimens`); omitted when none is declared. */
  regimens?: readonly (readonly string[])[];
  topical?: readonly string[];
  procedures?: readonly string[];
  radiotherapy?: readonly string[];
  /** Groups of drugs of which the option gives one (cabozantinib or vandetanib). */
  alternatives?: readonly (readonly string[])[];
  /** Dimensions the option's own evidence is written on. */
  reads?: readonly string[];
  /** Dimensions the model reads in any option. */
  modelReads?: readonly string[];
  /** The decision model's cancer, for a radiotherapy field. */
  modelCancer?: string;
  /** Evidence read from the normalized option branches (the board audit holds eligibility open). */
  preoperativeOnly?: boolean;
  negativeAssays?: Readonly<Record<string, string>>;
  pdl1Dimensions?: readonly string[];
};

export type CompiledPatient = {
  facts?: Readonly<Record<string, readonly string[] | undefined>>;
  atoms?: Readonly<Record<string, number | string | undefined>>;
  /** From the same measuredSafetyFacts projection as the board. */
  activeIld?: boolean;
  /** The patient's cancer and its ancestors, nearest first. */
  lineage?: readonly string[];
};

export type SafetyFinding = {
  option: string;
  ruleId: string;
  gate: string;
  family: SafetyRuleFamily;
  severity: CompiledSeverity;
  drugs: string[];
  /** Every drug the finding names comes from a co-administered backbone, not the option's own list. */
  viaBackbone: boolean;
  deferredToModel: boolean;
  trigger: { dimension?: string; values?: string[]; metric?: SafetyMetric; value?: number | string };
  requiredCheck: string;
  sourceBasis: SourceBasis;
};

const finite = (v: unknown): number | undefined => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const nonNegative = (v: unknown): number | undefined => {
  const n = finite(v);
  return n !== undefined && n >= 0 ? n : undefined;
};
// Bilirubin conversion factor (https://pmc.ncbi.nlm.nih.gov/articles/PMC11135587/).
// An absolute concentration and a multiple of normal are comparable only with the reporting lab's ULN.
// When more than one reading is supplied, a lower one cannot clear a higher one.
export function bilirubin(atoms: NonNullable<CompiledPatient["atoms"]>) {
  const umol = (mg: number) => mg * 17.1;
  const uln = nonNegative(atoms.bilirubinUlnUmolL) || umol(nonNegative(atoms.bilirubinUlnMgDl) ?? 0);
  const absolute = Math.max(nonNegative(atoms.bilirubinUmolL) ?? 0, umol(nonNegative(atoms.bilirubinMgDl) ?? 0));
  const multiple = nonNegative(atoms.bilirubinTimesUln) ?? 0;
  return {
    umol: Math.max(absolute, multiple * uln),
    timesUln: Math.max(multiple, uln ? absolute / uln : 0),
  };
}

export function childPughAssessment(patient: Readonly<Record<string, unknown>>, atoms: NonNullable<CompiledPatient["atoms"]>) {
  const classes: Record<string, string> = { a: "A", b: "B", b7: "B", "b8-9": "B", c: "C" };
  const key = String(atoms.childPugh ?? "").trim().toLowerCase();
  const atomic = Object.hasOwn(classes, key) ? classes[key] : undefined;
  const stated = Array.isArray(patient.childPugh) ? patient.childPugh.map(g => classes[String(g).toLowerCase()]) : [];
  // A multi-class population is not a second clinical assessment. Both B bands represent class B.
  const categorical = stated.every(g => g === stated[0]) ? stated[0] : undefined;
  const conflict = atomic && categorical && atomic !== categorical;
  const grades = atomic ? [categorical && categorical > atomic ? categorical : atomic] : stated.length ? stated
    : Array.isArray(patient.hepaticFunction) ? patient.hepaticFunction.map(b => HEPATIC_BAND_GRADES[b]) : [];
  const notice = grades[0] && (conflict || atoms.childPughConflict === "conflict")
    ? ` Child-Pugh assessments conflict. Verify the discrepancy before treatment. Safety checks use class ${grades[0]}.` : "";
  return { grades, notice };
}

export function childPughGrades(patient: Readonly<Record<string, unknown>>, atoms: NonNullable<CompiledPatient["atoms"]>) {
  return childPughAssessment(patient, atoms).grades;
}

/** The gates that read a measured liver band. Other gates on the dimension have their own label screen. */
const MEASURED_HEPATIC_GATES: readonly string[] = ["hepatic-function", "hepatic-perfusion-liver"];
export const readsMeasuredHepaticBand = (gate: string) => MEASURED_HEPATIC_GATES.includes(gate);
/**
 * The liver band measurements prove, when it is worse than the stated one. Child-Pugh C, bilirubin above 3 times the
 * upper limit of normal or above 5 mg/dL is severe. Child-Pugh B or bilirubin above 1.5 times is moderate. These are
 * the definitions of the labels in `LABEL_LIVER_RULES`. A lower reading never clears a stated band. The band is for
 * safety only and never reaches trial eligibility.
 */
export function measuredHepaticBand(patient: Readonly<Record<string, unknown>>, atoms: NonNullable<CompiledPatient["atoms"]> = {}): string[] | undefined {
  const { grades } = childPughAssessment({ childPugh: patient.childPugh }, atoms);
  const { umol, timesUln } = bilirubin(atoms);
  const rank = timesUln > 3 || umol > DOXORUBICIN_LIMIT || (grades.length && grades.every(g => g === "C")) ? 3
    : timesUln > 1.5 || (grades.length && grades.every(g => g === "B" || g === "C")) ? 2 : 0;
  const stated = Array.isArray(patient.hepaticFunction) && patient.hepaticFunction.length
    ? Math.min(...patient.hepaticFunction.map(b => ["adequate", "mildly-impaired", "moderately-impaired", "severely-impaired"].indexOf(b))) : 0;
  return rank && rank > stated ? [rank === 3 ? "severely-impaired" : "moderately-impaired"] : undefined;
}
/** A measured band's general caution repeats a drug's own liver alert, so it is left out when every drug has one. */
export function withoutRepeatedHepatic<T extends { option: string; gate: string; severity: string; drugs: readonly string[] }>(alerts: readonly T[], option: string): T[] {
  return alerts.filter(a => a.option !== option || a.gate !== "hepatic-function" || a.severity !== "warning"
    || !a.drugs.every(d => alerts.some(x => x.option === option && x.gate === `${d}-hepatic`)));
}

export const LIVER_DISCREPANCY = " This result conflicts with the recorded assessment of adequate liver function. Check both before treatment.";
export const DOXORUBICIN_LIMIT = 85.5;
export const DOCETAXEL_LIMITS = { transaminase: 1.5, alp: 2.5 };

export function liverEnzymes(atoms: NonNullable<CompiledPatient["atoms"]>, limits = DOCETAXEL_LIMITS) {
  const transaminase = Math.max(nonNegative(atoms.astTimesUln) ?? 0, nonNegative(atoms.altTimesUln) ?? 0);
  const alp = Math.max(nonNegative(atoms.alkalinePhosphataseTimesUln) ?? 0, nonNegative(atoms.alpTimesUln) ?? 0);
  if (transaminase > limits.transaminase && alp > limits.alp) return [String(transaminase), String(alp)];
}

export function compare(n: number, comparator: Comparator, cutoff: number): boolean {
  return comparator === "<" ? n < cutoff : comparator === "<=" ? n <= cutoff : comparator === ">" ? n > cutoff : n >= cutoff;
}
const unique = <T>(xs: readonly T[]): T[] => [...new Set(xs)];
const stated = (facts: CompiledPatient["facts"], d: string): readonly string[] | undefined => {
  const v = facts?.[d];
  return Array.isArray(v) && v.length ? v : undefined;
};
const suppressed = (s: Suppression | undefined, facts: CompiledPatient["facts"]): boolean => {
  if (!s) return false;
  const v = stated(facts, s.dimension);
  return !!v && (s.how === "all" ? v.every(x => s.values.includes(x)) : v.some(x => s.values.includes(x)));
};
const covers = (rule: CompiledSafetyRule, id: string): boolean =>
  rule.drugs.includes(id) || (rule.anyDrugExcept !== undefined && !rule.anyDrugExcept.includes(id));
function routed(rule: CompiledSafetyRule, drugs: readonly string[], option: CompiledOption): string[] {
  const topical = option.topical ?? [];
  if (rule.route === "systemic") return drugs.filter(d => !topical.includes(d));
  if (rule.route === "topical") return drugs.filter(d => topical.includes(d));
  return [...drugs];
}
const bandOf = (metric: SafetyMetric, n: number): string => (MEASURE_BANDS[metric] ?? []).find(b => n < b.below)?.value ?? "";

type Ctx = {
  option: CompiledOption; values: readonly string[]; viaMeasure: boolean; lineage: readonly string[];
  labels?: Readonly<Record<string, string>>;
};

/** The drugs of `input` a gate rule acts on, and its severity; undefined when the rule leaves them alone. */
function matchGate(rule: CompiledSafetyRule, input: readonly string[], ctx: Ctx): { drugs: string[]; severity: CompiledSeverity } | undefined {
  const read = routed(rule, input, ctx.option);
  if (!read.length) return undefined;
  if (rule.procedure && !(ctx.option.procedures ?? []).includes(rule.procedure)) return undefined;
  const labels = rule.readsRouteLabel ? ctx.labels : undefined;
  const found = unique(read.filter(d => covers(rule, labels?.[d] ?? d)));
  if (!found.length) return undefined;
  const c = rule.condition;
  // safety-fitness.ts: only systemic agents count. A severe band holds an intensive regimen,
  // while a less severe band warns only on cytotoxic or intensive treatment.
  if (c.kind === "stated" && c.fitness) {
    const cytotoxic = found.some(d => rule.cytotoxic?.includes(d));
    const intensive = (cytotoxic && found.length >= 2) || found.length >= 4;
    if (c.fitness === "reduced" && !cytotoxic && !intensive) return undefined;
    return { drugs: found, severity: c.fitness === "severe" && intensive ? "hold" : "warning" };
  }
  let severity = rule.severity;
  if (c.kind === "stated") {
    if (ctx.viaMeasure && c.measured?.severity) return { drugs: found, severity: c.measured.severity };
    const by = c.severityIfAll?.find(s => ctx.values.every(v => s.values.includes(v)));
    if (by) severity = by.severity;
  }
  const e = rule.escalate?.find(x => found.some(d => x.drugs.includes(d)));
  if (e && !e.unlessLineage?.some(l => ctx.lineage.includes(l))) severity = e.severity;
  if (rule.downgradeIfPresent?.some(d => read.includes(d))) severity = "warning";
  if (rule.swap?.policy === "all-or-nothing") {
    const swappable = found.filter(d => replaceable(d, rule.swap!.barred, ctx.option));
    if (swappable.length === found.length) severity = "warning";
  }
  return { drugs: found, severity };
}

/** The option may give another drug of `d`'s alternatives that is not barred (patient-safety.ts `replaceable`). */
function replaceable(d: string, barred: readonly string[], option: CompiledOption): boolean {
  const group = option.alternatives?.find(g => g.includes(d));
  return !!group?.some(x => !barred.includes(x));
}

/** One trigger per gate, even if several observations meet its criteria. */
export function firstAtomTrigger<T extends string>(conditions: readonly (AtomCondition & { atom: T })[], atoms: NonNullable<CompiledPatient["atoms"]>, facts?: CompiledPatient["facts"]) {
  for (const c of conditions) {
    const value = atoms[c.atom];
    if ("values" in c) {
      const values = value === undefined ? stated(facts, c.atom) : typeof value === "string" ? [value] : undefined;
      if (values?.length && values.every(v => c.values.includes(v))) return { dimension: c.atom, values: [...values] };
    } else {
      const n = nonNegative(value);
      if (n !== undefined && compare(n, c.comparator, c.cutoff)) return { dimension: c.atom, values: [String(n)] };
    }
  }
}

export type CheckpointAtom = typeof CHECKPOINT_HOLD[number]["atom"];

export function checkpointReviewDetail(drugs: readonly string[], atoms: NonNullable<CompiledPatient["atoms"]>, check = CHECKPOINT_REVIEW) {
  const reasons = CHECKPOINT_HOLD.flatMap(c => {
    if (!("cutoff" in c)) return [];
    const grade = nonNegative(atoms[c.atom]);
    return grade !== undefined && grade >= c.cutoff ? [`grade ${grade} ${c.atom === "priorCheckpointMyocarditisGrade" ? "myocarditis" : "pneumonitis"}`] : [];
  });
  const conflict = atoms.checkpointHistoryConflict === "conflict" ? " The recorded checkpoint history conflicts with the toxicity record." : "";
  return `${drugs.join(", ")}. ${check}${reasons.length ? " Prior " + reasons.join(" and ") + "." : ""}${conflict}`;
}

function finding(
  option: CompiledOption, rule: CompiledSafetyRule, severity: CompiledSeverity, drugs: string[], trigger: SafetyFinding["trigger"],
  extra: { viaBackbone?: boolean; deferredToModel?: boolean } = {},
): SafetyFinding {
  return {
    option: option.id, ruleId: rule.ruleId, gate: rule.gate, family: rule.family, severity, drugs,
    viaBackbone: extra.viaBackbone ?? false, deferredToModel: extra.deferredToModel ?? false, trigger,
    requiredCheck: rule.requiredCheck, sourceBasis: rule.sourceBasis,
  };
}

/** Deterministic order: option, severity (gravest first), gate, rule, drugs. */
export function sortFindings(xs: readonly SafetyFinding[]): SafetyFinding[] {
  const key = (f: SafetyFinding) => [f.option, RANK[f.severity], f.gate, f.ruleId, f.drugs.join(",")] as const;
  return [...xs].sort((a, b) => {
    const x = key(a), y = key(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return 0;
  });
}

/**
 * Every finding the rules raise for one option and one patient, sorted. Pure: no corpus, no graph, no clock. `rules`
 * may be a whole pack, a slice of one, or a bare rule list (which reads no route labels).
 */
export function evaluateCompiledRules(
  option: CompiledOption, patient: CompiledPatient, rules: CompiledSafetyPack | readonly CompiledSafetyRule[],
): SafetyFinding[] {
  const list: readonly CompiledSafetyRule[] = isRuleList(rules) ? rules : rules.rules;
  const routeLabels: CompiledSafetyPack["routeLabels"] = isRuleList(rules) ? {} : rules.routeLabels;
  const atoms = patient.atoms ?? {};
  const facts: NonNullable<CompiledPatient["facts"]> = homozygous28(atoms.ugt1a1Genotype) ? { ...patient.facts, ugt1a1Genotype: ["homozygous-28"] } : patient.facts ?? {};
  const lineage = patient.lineage ?? [];
  const own = unique(option.drugs);
  const declared = option.regimens?.length ? option.regimens : undefined;
  const regimens: readonly (readonly string[])[] = declared ?? [own];
  const everyDrug = unique(regimens.flat());
  const reads = option.reads ?? [];
  const modelReads = option.modelReads ?? [];
  let out: SafetyFinding[] = [];
  const fired = new Set<string>();
  const hepaticBand = measuredHepaticBand(facts, atoms);

  // Board gates, in pack order.
  for (const rule of list) {
    if (rule.mode !== "gate") continue;
    const c = rule.condition;
    if (c.kind === "any-of") {
      const trigger = firstAtomTrigger(c.conditions, atoms, facts);
      if (!trigger) continue;
      const found = routed(rule, everyDrug, option).filter(d => covers(rule, d));
      if (!found.length) continue;
      const mandatory = regimens.every(r => r.some(d => found.includes(d)));
      const swapped = rule.swap && found.every(d => replaceable(d, rule.swap!.barred, option));
      const result = finding(option, rule, mandatory && !swapped ? rule.severity : "warning", found, trigger,
        { viaBackbone: found.every(d => !own.includes(d)) });
      if (rule.gate === "checkpoint-rechallenge") result.requiredCheck = checkpointReviewDetail(found, atoms, rule.requiredCheck);
      out.push(result);
      continue;
    }
    if (c.kind === "radiotherapy-site") {
      const values = stated(facts, c.dimension);
      const fields = option.radiotherapy ?? [];
      if (!values || !values.every(v => c.when.includes(v)) || reads.includes(c.dimension) || !fields.length) continue;
      const pelvic = (f: string) => f.split("-").some(w => c.pelvicWords.includes(w)) || c.pelvicIds.includes(f)
        || (option.modelCancer !== undefined && c.pelvicCancers.includes(option.modelCancer));
      const severe = fields.some(f => pelvic(f) || c.abdominalIds.includes(f));
      const deferred = modelReads.includes(c.dimension);
      out.push(finding(option, rule, deferred ? "warning" : severe ? rule.severity : c.elsewhere, [...fields],
        { dimension: c.dimension, values: [...values] }, { deferredToModel: deferred }));
      continue;
    }
    if (c.kind !== "stated") continue;
    if (c.evidence) {
      const values = stated(facts, c.dimension);
      if (!values || modelReads.includes(c.dimension) || !values.every(v => c.when.includes(v))) continue;
      const emit = (drugs: string[]) => out.push(finding(option, rule, rule.severity, drugs, { dimension: c.dimension, values: [...values] }));
      if (c.evidence === "preoperative" && option.preoperativeOnly) emit(own);
      if (c.evidence === "pdl1" && option.pdl1Dimensions?.some(d => reads.includes(d) && stated(facts, d))) emit([]);
      if (c.evidence === "plasma") {
        for (const [d, negative] of Object.entries(option.negativeAssays ?? {})) {
          if (reads.includes(d) && stated(facts, d)?.every(v => v === negative)) emit([]);
        }
      }
      continue;
    }
    if (!own.length && !declared) continue;
    let values: readonly string[] | undefined;
    let viaMeasure = false;
    let measuredValue: number | undefined;
    if (c.measured) {
      const n = nonNegative(atoms[METRIC_ATOMS[c.measured.metric]]);
      if (n !== undefined) {
        viaMeasure = true;
        measuredValue = n;
        values = compare(n, c.measured.comparator, c.measured.cutoff) ? [bandOf(c.measured.metric, n)] : [];
      }
    }
    if (!viaMeasure) values = hepaticBand && readsMeasuredHepaticBand(rule.gate) ? hepaticBand : stated(facts, c.dimension);
    if (!values?.length) continue;
    if (!viaMeasure && !values.every(v => c.when.includes(v))) continue;
    if (reads.includes(c.dimension)) continue;
    if (c.requireAny && !values.some(v => c.requireAny!.includes(v))) continue;
    if (c.forbid && values.some(v => c.forbid!.includes(v))) continue;
    const ctx: Ctx = { option, values, viaMeasure, lineage, labels: routeLabels[option.id] };
    const input = rule.backbone === "as-own" ? everyDrug : own;
    let m = input.length ? matchGate(rule, input, ctx) : undefined;
    let viaBackbone = false;
    if (m && rule.backbone === "as-own") viaBackbone = m.drugs.every(d => !own.includes(d));
    if (!m && rule.backbone === "downgrade" && declared) {
      const hits = declared.map(r => matchGate(rule, r, ctx));
      const found = unique(hits.flatMap(h => h?.drugs ?? []));
      if (found.length) {
        m = { drugs: found, severity: backboneSeverity(hits, !!c.fitness) };
        viaBackbone = true;
      }
    }
    // Each drug a CYP3A4 inhibitor affects has its own row and its own label action.
    const key = c.fitness ? c.dimension : rule.gate === "drug-interaction-cyp3a4" ? rule.ruleId : rule.gate;
    if (!m || fired.has(key)) continue;
    fired.add(key);
    const deferred = modelReads.includes(c.dimension);
    const trigger: SafetyFinding["trigger"] = viaMeasure
      ? { dimension: c.dimension, values: [...values], metric: c.measured!.metric, value: measuredValue }
      : { dimension: c.dimension, values: [...values] };
    const activeIld = patient.activeIld && c.dimension === "priorIld" && !viaBackbone;
    const tip = rule.gate === "neuropathy" && isPenileTip(option.modelCancer, own);
    out.push(finding(option, rule, deferred ? "warning" : tip || activeIld ? "hold" : m.severity, m.drugs, trigger, { viaBackbone, deferredToModel: deferred }));
  }

  // Organ and blood-count screens over every regimen. A board gate of the same id has already spoken.
  const spoken = new Set(out.map(f => f.gate));
  for (const rule of list) {
    if (rule.mode !== "screen") continue;
    for (const drug of everyDrug) {
      if (!covers(rule, drug) || spoken.has(rule.gate)) continue;
      const hit = screenHit(rule.condition, facts, atoms);
      if (!hit) continue;
      let severity = hit.severity ?? rule.severity;
      if (severity !== "warning" && (!regimens.every(r => r.includes(drug)) || (rule.swap && replaceable(drug, rule.swap.barred, option)))) severity = "warning";
      const result = finding(option, rule, severity, [drug], hit.trigger, { viaBackbone: !own.includes(drug) });
      if (rule.family === "organ-hepatic") {
        if (facts.hepaticFunction?.includes("adequate")) result.requiredCheck += LIVER_DISCREPANCY;
        result.requiredCheck += childPughAssessment(facts, atoms).notice;
      }
      out.push(result);
      // Ordered label floors (e.g. gemcitabine) speak once per drug, at the first crossed floor.
      spoken.add(rule.gate);
    }
  }
  if (hepaticBand) out = withoutRepeatedHepatic(out, option.id);

  // Interactions: a stated co-medication against every drug, and pairs the plan itself contains.
  for (const rule of list) {
    if (rule.mode !== "interaction") continue;
    const c = rule.condition;
    if (c.kind === "exposure") {
      const values = c.confirmedBy && atoms[c.confirmedBy] === "active" ? c.allIn : c.atom ? [atoms[c.atom]] : stated(facts, c.dimension);
      if (!values?.length || !values.every(v => typeof v === "string" && c.allIn.includes(v))) continue;
      const found = routed(rule, everyDrug, option).filter(d => covers(rule, d));
      if (found.length) {
        const reported = rule.gate === "comedication-conflict" ? cypConflictValues(facts[c.dimension]) : values.map(String);
        out.push(finding(option, rule, rule.severity, found, { dimension: c.dimension, values: reported },
          { viaBackbone: found.every(d => !own.includes(d)) }));
      }
    } else if (c.kind === "in-plan") {
      const pairs: string[] = [];
      for (const regimen of regimens) {
        if (regimen.length < 2) continue;
        for (const partner of regimen) {
          if (!Object.hasOwn(c.perpetrators, partner)) continue;
          for (const drug of regimen) {
            if (drug === partner || !c.substrates.includes(drug)) continue;
            if (c.except?.some(x => x.option === option.id && x.perpetrator === partner && x.substrate === drug)) continue;
            pairs.push(drug, partner);
          }
        }
      }
      if (pairs.length) out.push(finding(option, rule, rule.severity, unique(pairs), {}, { viaBackbone: unique(pairs).every(d => !own.includes(d)) }));
    }
  }

  // Measurements use the option's own drugs unless a rule explicitly includes backbones.
  const perDrug: { rule: CompiledSafetyRule; drugs: string[]; value: number }[] = [];
  for (const rule of list) {
    if (rule.mode !== "own-measure") continue;
    const c = rule.condition;
    const ownHits = own.filter(d => covers(rule, d));
    const found = rule.backbone === "as-own" || (rule.backbone === "downgrade" && !ownHits.length)
      ? everyDrug.filter(d => covers(rule, d)) : ownHits;
    if (!found.length) continue;
    if (c.kind === "qtc") {
      const n = finite(atoms[METRIC_ATOMS[c.metric]]);
      if (n === undefined || n < c.plausible[0] || n > c.plausible[1] || suppressed(c.suppressIf, facts)) continue;
      if (compare(n, c.comparator, c.cutoff)) perDrug.push({ rule, drugs: found, value: n });
    } else if (c.kind === "implausible") {
      const n = finite(atoms[METRIC_ATOMS[c.metric]]);
      if (n !== undefined && (n < c.plausible[0] || n > c.plausible[1])) {
        out.push(finding(option, rule, rule.severity, found, { metric: c.metric, value: n }));
      }
    } else if (c.kind === "measured") {
      const n = finite(atoms[METRIC_ATOMS[c.metric]]);
      if (n !== undefined && compare(n, c.comparator, c.cutoff) && !fired.has(rule.gate)) {
        fired.add(rule.gate);
        out.push(finding(option, rule, rule.severity, found, { metric: c.metric, value: n }, { viaBackbone: !ownHits.length }));
      }
    }
  }
  for (const { rule, drugs, value } of perDrug) {
    const barred = rule.swap?.policy === "per-drug"
      ? unique(perDrug.filter(p => p.rule.swap?.policy === "per-drug").flatMap(p => p.drugs))
      : [];
    const swapped = rule.swap?.policy === "per-drug" ? drugs.filter(d => replaceable(d, barred, option)) : [];
    const held = drugs.filter(d => !swapped.includes(d));
    const trigger = { metric: (rule.condition as MeasuredCut).metric, value };
    if (held.length) out.push(finding(option, rule, rule.severity, held, trigger));
    if (swapped.length) out.push(finding(option, rule, "warning", swapped, trigger));
  }
  return sortFindings(out);
}

/** The board's structured alert fields alongside the complete finding, including its check and source.
 * Narrative detail and expanded basis text are distinct from this projection. */
export function evaluateCompiledSafetyPack(option: CompiledOption, patient: CompiledPatient, pack: CompiledSafetyPack) {
  return evaluateCompiledRules(option, patient, pack).map(f => {
    const c = pack.rules.find(r => r.ruleId === f.ruleId)!.condition;
    const kind = c.kind === "stated" && c.fitness ? "unverified-fitness"
      : c.kind === "stated" && (c.evidence === "plasma" || c.evidence === "pdl1") ? "assay-sensitivity" : "contraindication";
    const { metric, value } = f.trigger;
    const dimension = f.trigger.dimension ?? (metric === "childPugh" ? "hepaticFunction" : metric === "qtc" ? "baselineQtc"
      : metric?.startsWith("bilirubin") ? "bilirubin" : metric ? METRIC_ATOMS[metric] : "cyp3a4Comedication");
    const values = f.trigger.values ?? (value === undefined ? [] : [String(value)]);
    return { ...f, kind, dimension, values };
  });
}

const isRuleList = (x: CompiledSafetyPack | readonly CompiledSafetyRule[]): x is readonly CompiledSafetyRule[] => Array.isArray(x);

/** Whether a screen's measurement or band is met, with the severity it implies when that is not the rule's. */
function screenHit(
  c: SafetyCondition, facts: CompiledPatient["facts"], atoms: NonNullable<CompiledPatient["atoms"]>,
): { severity?: CompiledSeverity; trigger: SafetyFinding["trigger"] } | undefined {
  if (c.kind === "measured") {
    if (suppressed(c.suppressIf, facts) || (c.require && !suppressed(c.require, facts))) return undefined;
    const n = c.metric === "bilirubinUln" ? bilirubin(atoms).timesUln
      : c.metric === "bilirubinUmol" ? bilirubin(atoms).umol : nonNegative(atoms[METRIC_ATOMS[c.metric]]);
    if (n !== undefined && compare(n, c.comparator, c.cutoff)) return { trigger: { metric: c.metric, value: n } };
    const enzymes = c.enzymes && liverEnzymes(atoms, c.enzymes);
    if (enzymes) return { trigger: { dimension: "hepaticFunction", values: enzymes } };
    if (n !== undefined) return undefined;
    if (!c.bandDimension) return undefined;
    // A broader band cannot prove that a narrower floor was crossed.
    const bands = stated(facts, c.bandDimension);
    const below = bands?.every(b => {
      const cut = /^below-(\d+)$/.exec(b);
      return !!cut && Number(cut[1]) <= c.cutoff;
    });
    return bands && below ? { trigger: { dimension: c.bandDimension, values: [...bands] } } : undefined;
  }
  if (c.kind === "grade") {
    if (suppressed(c.suppressIf, facts)) return undefined;
    const grades = childPughGrades(facts ?? {}, atoms);
    if (!grades.length || !grades.every(g => g && c.grades.includes(g))) return undefined;
    return {
      severity: c.avoidSevere && grades.every(g => g === "C") ? "hold" : undefined,
      trigger: { dimension: c.bandDimension, values: grades },
    };
  }
  if (c.kind === "range") {
    if (suppressed(c.suppressIf, facts)) return undefined;
    const n = c.metric === "bilirubinUmol" ? bilirubin(atoms).umol : nonNegative(atoms[METRIC_ATOMS[c.metric]]);
    return n !== undefined && c.ranges.some(([lo, hi]) => n >= lo && n <= hi) ? { trigger: { metric: c.metric, value: n } } : undefined;
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------------------------------

const MODES_BY_KIND: Readonly<Record<SafetyCondition["kind"], readonly RuleMode[]>> = {
  "any-of": ["gate"], stated: ["gate"], "radiotherapy-site": ["gate"], measured: ["screen", "own-measure"], grade: ["screen"], range: ["screen"],
  qtc: ["own-measure"], implausible: ["own-measure"], exposure: ["interaction"], "in-plan": ["interaction"],
};
const COMPARATORS: readonly Comparator[] = ["<", "<=", ">", ">="];

/** Every way a pack breaks the schema; empty when it is sound. Pure TS, so the browser can check what it loaded. */
export function validateCompiledSafetyPack(pack: CompiledSafetyPack): string[] {
  const problems: string[] = [];
  if (pack.schema !== SAFETY_PACK_SCHEMA) problems.push(`schema ${String(pack.schema)}`);
  const ids = new Set<string>();
  const cut = (id: string, m: { comparator: Comparator; cutoff: number }) => {
    if (!COMPARATORS.includes(m.comparator)) problems.push(`${id}: comparator ${m.comparator}`);
    if (!Number.isFinite(m.cutoff)) problems.push(`${id}: cutoff ${m.cutoff}`);
  };
  for (const r of pack.rules) {
    const id = r.ruleId;
    if (!id || ids.has(id)) problems.push(`duplicate or empty ruleId ${id}`);
    ids.add(id);
    if (!SAFETY_RULE_FAMILIES.includes(r.family)) problems.push(`${id}: family ${r.family}`);
    if (!COMPILED_SEVERITIES.includes(r.severity)) problems.push(`${id}: severity ${r.severity}`);
    if (!MODES_BY_KIND[r.condition.kind]?.includes(r.mode)) problems.push(`${id}: mode ${r.mode} with ${r.condition.kind}`);
    if (!["any", "systemic", "topical"].includes(r.route)) problems.push(`${id}: route ${r.route}`);
    if (!r.drugs.length && !r.anyDrugExcept && r.condition.kind !== "radiotherapy-site" && r.condition.kind !== "in-plan" && !(r.condition.kind === "stated" && r.condition.evidence)) problems.push(`${id}: no drugs`);
    if (!r.requiredCheck) problems.push(`${id}: no requiredCheck`);
    if (!r.sourceBasis?.citation) problems.push(`${id}: no sourceBasis`);
    if (r.appliesToBackbones !== (r.backbone !== "none")) problems.push(`${id}: appliesToBackbones ${r.appliesToBackbones} with ${r.backbone}`);
    for (const e of r.escalate ?? []) if (!COMPILED_SEVERITIES.includes(e.severity)) problems.push(`${id}: escalation ${e.severity}`);
    const c = r.condition;
    if (c.kind === "stated") {
      if (!c.when.length) problems.push(`${id}: empty when`);
      if (c.measured) cut(id, c.measured);
    }
    if (c.kind === "any-of") {
      if (!c.conditions.length) problems.push(`${id}: empty conditions`);
      for (const test of c.conditions) {
        if ("cutoff" in test) cut(id, test);
        else if (!test.values.length) problems.push(`${id}: empty values`);
      }
    }
    if (c.kind === "measured" || c.kind === "qtc") cut(id, c);
    if (c.kind === "range" && !c.ranges.every(([lo, hi]) => Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi)) problems.push(`${id}: ranges`);
  }
  if (pack.digest !== digestRules(pack.rules)) problems.push("digest does not match the rules");
  return problems;
}

/** JSON with every object's keys sorted, so that the digest does not depend on the order a builder wrote them in. */
function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => [k, canonical(o[k])]));
  }
  return v;
}

/** FNV-1a (32-bit) of the rules' canonical JSON, as hex. */
export function digestRules(rules: readonly CompiledSafetyRule[]): string {
  const s = JSON.stringify(canonical(rules));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// ---------------------------------------------------------------------------------------------------------------------
// Compiler
// ---------------------------------------------------------------------------------------------------------------------

/** patient-safety-organ.ts `RenalRule`, `LiverRule`, `CountRule`. */
export type RenalRuleSource = { kind: "severe" } | { kind: "crcl" | "egfr"; below: number } | { kind: "crcl" | "egfr"; through: number };
export type LiverRuleSource =
  | { kind: "grades"; grades: string; avoidSevere: boolean }
  | { kind: "umol"; ranges: readonly (readonly [number, number])[] }
  | { kind: "above-uln" } | { kind: "doubled" };
export type CountRuleSource = Partial<Record<"anc" | "platelets", { floor: number; hold: boolean }>>;

/**
 * The corpus safety tables, as data. Built by the caller from patient-safety.ts, patient-safety-organ.ts,
 * patient-safety-ddi.ts, reproductive-safety.ts and safety-fitness.ts, so that this module needs none of them.
 */
export type SafetyRuleSource = {
  /** The full board and release source supplies these tables. Historical evaluation inputs may omit them. */
  board?: {
    labels: readonly LabelSpecificSafetyRule[];
    cytotoxic: readonly string[];
    platinums: readonly string[];
    anthracyclineLimits: readonly { atom: "priorDoxorubicinMgM2" | "priorEpirubicinMgM2" | "priorLiposomalDoxorubicinMgM2"; holdAtMgM2: number }[];
    renal: Readonly<Record<string, RenalRuleSource>>;
    anc: readonly {
      drug: string; floor: number; inclusive?: boolean; hold: boolean; basis: string;
      when?: (patient: Readonly<Record<string, unknown>>) => boolean;
    }[];
  };
  lists: {
    checkpoint: readonly string[]; anthracyclines: readonly string[]; her2Directed: readonly string[];
    lvefLabelled: readonly string[]; neurotoxic: readonly string[]; ildAdcs: readonly string[]; ildLabelled: readonly string[];
    antiVegf: readonly string[]; fluoropyrimidines: readonly string[]; sn38: readonly string[];
    qtMonitored: readonly string[]; qtProlonging: readonly string[]; antiCd20: readonly string[]; hbvLabelled: readonly string[];
    hormonal: readonly string[]; nonSystemic: readonly string[]; btk: readonly string[]; bleeding: readonly string[];
    bleedingHighRisk: readonly string[]; hepaticDeliveryProcedures: readonly string[];
    cyp3a4InducerTargets: readonly string[]; cyp3a4InhibitorTargets: readonly string[];
  };
  qt: { startLimitMs: Readonly<Record<string, number>>; barredAtLimit: readonly string[]; plausibleMs: readonly [number, number] };
  cisplatinCumulativeReviewMgM2: number;
  organ: {
    renal: Readonly<Record<string, RenalRuleSource>>;
    liver: Readonly<Record<string, LiverRuleSource>>;
    counts: Readonly<Record<string, CountRuleSource>>;
  };
  ddi: {
    acid: Readonly<Record<string, string>>; pgp: readonly string[]; cyp2c8: readonly string[]; cyp1a2: readonly string[];
    substrates: readonly string[]; inducer: Readonly<Record<string, "strong" | "moderate">>;
    inhibitor: Readonly<Record<string, "strong" | "moderate">>; inr: readonly string[];
    inPlanExceptions: readonly { option: string; perpetrator: string; substrate: string }[];
  };
  pregnancy: {
    contraindicated: readonly string[]; fetalHarm: readonly string[]; noStatement: readonly string[];
    /** Ids an option gives that are not drugs with a label of their own: combinations, devices. */
    notDrugs: readonly string[];
    routeLabels: Readonly<Record<string, Readonly<Record<string, string>>>>;
  };
  radiotherapy: { pelvicWords: readonly string[]; pelvicIds: readonly string[]; pelvicCancers: readonly string[]; abdominalIds: readonly string[] };
  regimens: Readonly<Record<string, readonly string[]>>;
  topical: Readonly<Record<string, readonly string[]>>;
  /** The board's basis texts by gate id, one per gate in `SAFETY_GATES` order. */
  bases?: Readonly<Record<string, readonly string[]>>;
  /** A drug's label source (the interaction table's DailyMed link, or the dosing record's). */
  labelSources?: Readonly<Record<string, string>>;
};

/** The drugs that keep the board's own renal gates (patient-safety-organ.ts `renalBandGates`). */
const HAND_RENAL = ["cisplatin", "capecitabine", "bleomycin", "pemetrexed"];
/** The board's reviewed gate table, whose basis text for the gate is in `CompiledSafetyPack.bases`. */
const BOARD = "onco:patient-safety.ts";
const SETID = /setid[ =]([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const SECTION = /\bsections? (\d+(?:\.\d+)?)\b|\((\d+\.\d+)\)/;

function basisFrom(text: string | undefined, fallback: string): SourceBasis {
  if (!text) return { citation: fallback };
  const setid = SETID.exec(text)?.[1];
  const section = SECTION.exec(text);
  const out: SourceBasis = { citation: setid ? `dailymed:${setid.toLowerCase()}` : fallback };
  if (section) out.section = section[1] ?? section[2];
  return out;
}

/**
 * Compile the corpus safety tables into one rule pack. Deterministic: the same source gives the same rules in the same
 * order and the same digest. `includeBasisText` carries the reviewed basis texts (large; the browser fetches them
 * only when it shows a finding).
 */
export function compileSafetyRulePack(source: SafetyRuleSource, opts: { includeBasisText?: boolean } = {}): CompiledSafetyPack {
  const rules: CompiledSafetyRule[] = [];
  const bases: Record<string, string> = {};
  const L = source.lists;
  const sorted = (xs: readonly string[]) => unique(xs).sort();
  const labelBasis = (drug: string): SourceBasis => {
    const url = source.labelSources?.[drug];
    if (!url) return { citation: BOARD };
    const setid = SETID.exec(url)?.[1];
    return { citation: setid ? `dailymed:${setid.toLowerCase()}` : url };
  };
  const gateBasis = (gateId: string, index = 0, own?: string): SourceBasis => {
    const text = own ?? source.bases?.[gateId]?.[index];
    if (text && opts.includeBasisText) bases[index ? `${gateId}#${index}` : gateId] = text;
    return basisFrom(text, BOARD);
  };
  type GateSpec = {
    ruleId?: string; gate: string; family: SafetyRuleFamily; drugs: readonly string[]; severity: CompiledSeverity;
    condition: Extract<SafetyCondition, { kind: "stated" }>; requiredCheck: string; basisIndex?: number;
    /** The basis itself, for a rule whose text this module holds. The wire dictionary then holds its citation too. */
    basis?: string;
  } & Partial<Pick<CompiledSafetyRule,
    "route" | "procedure" | "cytotoxic" | "escalate" | "downgradeIfPresent" | "swap" | "mechanism" | "gene" | "phenotype" | "anyDrugExcept" | "readsRouteLabel" | "backbone">>;
  const gate = (s: GateSpec) => {
    const backbone = s.backbone ?? "downgrade";
    const rule: CompiledSafetyRule = {
      ruleId: s.ruleId ?? s.gate, gate: s.gate, family: s.family, mode: "gate", drugs: sorted(s.drugs),
      ...(s.anyDrugExcept ? { anyDrugExcept: sorted(s.anyDrugExcept) } : {}),
      ...(s.cytotoxic ? { cytotoxic: s.cytotoxic } : {}),
      ...(s.procedure ? { procedure: s.procedure } : {}),
      route: s.route ?? "any",
      ...(s.readsRouteLabel ? { readsRouteLabel: true } : {}),
      appliesToBackbones: backbone !== "none", backbone, condition: s.condition, severity: s.severity,
      ...(s.escalate ? { escalate: s.escalate } : {}),
      ...(s.downgradeIfPresent ? { downgradeIfPresent: s.downgradeIfPresent } : {}),
      ...(s.swap ? { swap: s.swap } : {}),
      ...(s.mechanism ? { mechanism: s.mechanism } : {}),
      ...(s.gene ? { gene: s.gene } : {}),
      ...(s.phenotype ? { phenotype: s.phenotype } : {}),
      requiredCheck: s.requiredCheck, sourceBasis: gateBasis(s.gate, s.basisIndex, s.basis),
    };
    rules.push(rule);
  };
  const crclCut = (r: RenalRuleSource): MeasuredCut => r.kind === "severe"
    ? { metric: "crcl", comparator: "<", cutoff: 30, unit: "mL/min" }
    : "below" in r ? { metric: r.kind === "egfr" ? "egfr" : "crcl", comparator: "<", cutoff: r.below, unit: r.kind === "egfr" ? "mL/min/1.73 m²" : "mL/min" }
      : { metric: r.kind === "egfr" ? "egfr" : "crcl", comparator: "<=", cutoff: r.through, unit: r.kind === "egfr" ? "mL/min/1.73 m²" : "mL/min" };
  const measuredRenal = (drug: string): MeasuredCut | undefined => {
    const r = source.organ.renal[drug] ?? source.board?.renal[drug];
    return r && r.kind !== "egfr" ? crclCut(r) : undefined;
  };
  const RENAL = ["crcl-30-to-59", "crcl-under-30"];
  const UNDER_30 = [{ values: ["crcl-under-30"], severity: "hold" as const }];

  // Renal: the label clearance rows, including the brentuximab hold, then the board renal gates.
  const renalDrugs = Object.keys(source.organ.renal).sort();
  for (const drug of renalDrugs) {
    const r = source.organ.renal[drug];
    if (r.kind === "egfr" || HAND_RENAL.includes(drug)) continue;
    const cut = crclCut(r);
    gate({
      ruleId: `${drug}-renal:label`, gate: `${drug}-renal`, family: "organ-renal", drugs: [drug], severity: drug === "brentuximab-vedotin" ? "hold" : "warning",
      condition: { kind: "stated", dimension: "renalFunction", when: compare(59, cut.comparator, cut.cutoff) ? RENAL : ["crcl-under-30"], measured: cut },
      requiredCheck: "creatinine clearance (Cockcroft-Gault)",
    });
  }
  gate({
    gate: "checkpoint-ineligible", family: "comorbidity-or-exposure", drugs: L.checkpoint, severity: "contraindicated",
    condition: { kind: "stated", dimension: "checkpointEligibility", when: ["ineligible"] }, requiredCheck: "immune history",
  });
  // A measured clearance is read against the drug's own label row, where it has one (patient-safety-organ.ts).
  const renalGate = (drug: string, severity: CompiledSeverity, o: { downgradeIfPresent?: string[]; ifAll?: typeof UNDER_30; measuredSeverity?: CompiledSeverity } = {}) => {
    const m = measuredRenal(drug);
    gate({
      gate: `${drug}-renal`, family: "organ-renal", drugs: [drug], severity, requiredCheck: "creatinine clearance (Cockcroft-Gault)",
      ...(o.downgradeIfPresent ? { downgradeIfPresent: o.downgradeIfPresent } : {}),
      condition: {
        kind: "stated", dimension: "renalFunction", when: RENAL,
        ...(o.ifAll ? { severityIfAll: o.ifAll } : {}),
        ...(m ? { measured: o.measuredSeverity ? { ...m, severity: o.measuredSeverity } : m } : {}),
      },
    });
  };
  renalGate("cisplatin", "contraindicated", { downgradeIfPresent: ["carboplatin"] });
  renalGate("capecitabine", "warning", { downgradeIfPresent: ["fluorouracil"], ifAll: UNDER_30 });
  renalGate("bleomycin", "warning");
  renalGate("ifosfamide", "warning");
  renalGate("mitomycin", "warning", { ifAll: UNDER_30 });
  renalGate("pemetrexed", "warning", { ifAll: UNDER_30, measuredSeverity: "hold" });
  if (source.board?.renal.methotrexate) renalGate("methotrexate", "warning", { ifAll: UNDER_30 });
  if (source.board) for (const { drug, basis } of LABEL_RENAL_HOLDS) gate({
    gate: `${drug}-renal`, family: "organ-renal", drugs: [drug], severity: "warning", basis,
    swap: { policy: "all-or-nothing", barred: [drug] }, requiredCheck: "creatinine clearance (Cockcroft-Gault)",
    condition: { kind: "stated", dimension: "renalFunction", when: ["crcl-under-30"], severityIfAll: UNDER_30, measured: measuredRenal(drug) },
  });
  // Heart, nerves, lungs.
  const LVEF = { kind: "stated" as const, dimension: "cardiacFunction", when: ["lvef-reduced"] };
  gate({ gate: "cardiac-lvef", family: "comorbidity-or-exposure", drugs: [...L.anthracyclines, ...L.her2Directed], severity: "hold", condition: LVEF, requiredCheck: "LVEF (echocardiogram or MUGA)" });
  gate({ gate: "cardiac-lvef-labelled", family: "comorbidity-or-exposure", drugs: L.lvefLabelled, severity: "warning", condition: LVEF, requiredCheck: "LVEF (echocardiogram or MUGA)" });
  gate({
    gate: "neuropathy", family: "comorbidity-or-exposure", drugs: L.neurotoxic, severity: "warning",
    condition: { kind: "stated", dimension: "baselineNeuropathy", when: ["grade-2-or-higher"] }, requiredCheck: "neuropathy grade (CTCAE)",
  });
  const ILD = { kind: "stated" as const, dimension: "priorIld", when: ["history-of-ild"] };
  gate({ gate: "ild-deruxtecan", family: "comorbidity-or-exposure", drugs: L.ildAdcs, severity: "hold", condition: ILD, requiredCheck: "pulmonary review" });
  gate({ gate: "ild-checkpoint", family: "comorbidity-or-exposure", drugs: L.checkpoint, severity: "warning", condition: ILD, requiredCheck: "pulmonary review" });
  gate({ gate: "ild-labelled", family: "comorbidity-or-exposure", drugs: L.ildLabelled, severity: "warning", condition: ILD, requiredCheck: "pulmonary review" });
  // Liver.
  const HEPATIC_MOD = { kind: "stated" as const, dimension: "hepaticFunction", when: ["moderately-impaired", "severely-impaired"] };
  gate({ gate: "vorasidenib-hepatic", family: "organ-hepatic", drugs: ["vorasidenib"], severity: "warning", condition: HEPATIC_MOD, requiredCheck: "liver tests" });
  gate({
    gate: "ibrutinib-hepatic", family: "organ-hepatic", drugs: ["ibrutinib"], severity: "warning", route: "systemic",
    condition: { ...HEPATIC_MOD, severityIfAll: [{ values: ["severely-impaired"], severity: "hold" }] }, requiredCheck: "Child-Pugh class",
  });
  // Melphalan by percutaneous hepatic perfusion (the HEPZATO KIT).
  const hepzato = { family: "comorbidity-or-exposure" as const, drugs: ["melphalan"], procedure: L.hepaticDeliveryProcedures[0] };
  gate({
    ...hepzato, family: "organ-hepatic", gate: "hepatic-perfusion-liver", severity: "hold",
    condition: { kind: "stated", dimension: "hepaticFunction", when: ["severely-impaired"] }, requiredCheck: "liver function and portal hypertension",
  });
  gate({
    ...hepzato, gate: "hepatic-perfusion-varices", severity: "hold", requiredCheck: "upper endoscopy for varices",
    condition: {
      kind: "stated", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
      severityIfAll: [{ values: ["untreated-high-risk-or-recent-bleed"], severity: "contraindicated" }],
    },
  });
  gate({
    ...hepzato, gate: "hepatic-perfusion-anticoagulation", severity: "hold", requiredCheck: "anticoagulant review",
    condition: { kind: "stated", dimension: "anticoagulation", when: ["none", "prophylactic", "therapeutic"], requireAny: ["therapeutic"] },
  });
  gate({
    ...hepzato, gate: "hepatic-perfusion-bleeding", severity: "hold", requiredCheck: "coagulation and bleeding risk",
    condition: { kind: "stated", dimension: "bleedingRisk", when: ["standard", "high"], requireAny: ["high"] },
  });
  gate({ ...hepzato, gate: "hepatic-perfusion-cardiac", severity: "hold", condition: LVEF, requiredCheck: "anaesthetic and cardiac review" });
  gate({
    ...hepzato, gate: "hepatic-perfusion-cns", severity: "hold", requiredCheck: "brain imaging",
    condition: {
      kind: "stated", dimension: "cnsMetastasisStatus", when: ["active-untreated", "active-progressing", "leptomeningeal"],
      severityIfAll: [{ values: ["active-untreated", "active-progressing"], severity: "contraindicated" }],
    },
  });
  gate({
    gate: "varices-bleeding", family: "comorbidity-or-exposure", drugs: L.antiVegf, severity: "hold", requiredCheck: "upper endoscopy for varices",
    condition: { kind: "stated", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"] },
  });
  // Pharmacogenomics: the route decides which label speaks.
  gate({
    ruleId: "dpyd-deficiency:poor-systemic", gate: "dpyd-deficiency", family: "pharmacogenomic", drugs: L.fluoropyrimidines, route: "systemic",
    severity: "contraindicated", gene: "DPYD", phenotype: ["poor-metaboliser"], requiredCheck: "DPYD genotype or DPD activity",
    condition: { kind: "stated", dimension: "dpydStatus", when: ["poor-metaboliser"] }, basisIndex: 0,
  });
  gate({
    ruleId: "dpyd-deficiency:intermediate-systemic", gate: "dpyd-deficiency", family: "pharmacogenomic", drugs: L.fluoropyrimidines, route: "systemic",
    severity: "warning", gene: "DPYD", phenotype: ["intermediate-metaboliser"], requiredCheck: "DPYD genotype or DPD activity",
    condition: { kind: "stated", dimension: "dpydStatus", when: ["intermediate-metaboliser"] }, basisIndex: 1,
  });
  gate({
    ruleId: "dpyd-deficiency:topical", gate: "dpyd-deficiency", family: "pharmacogenomic", drugs: L.fluoropyrimidines, route: "topical",
    severity: "warning", gene: "DPYD", phenotype: ["poor-metaboliser", "intermediate-metaboliser"], requiredCheck: "discussion with the prescriber",
    condition: {
      kind: "stated", dimension: "dpydStatus", when: ["poor-metaboliser", "intermediate-metaboliser"],
      severityIfAll: [{ values: ["poor-metaboliser"], severity: "contraindicated" }],
    },
    basisIndex: 2,
  });
  gate({
    gate: "ugt1a1-homozygous", family: "pharmacogenomic", drugs: L.sn38, severity: "warning", gene: "UGT1A1", phenotype: ["homozygous-28"],
    condition: { kind: "stated", dimension: "ugt1a1Genotype", when: ["homozygous-28"] }, requiredCheck: "UGT1A1 genotype",
  });
  // QT, stated as a band.
  const QT_OVER = { kind: "stated" as const, dimension: "baselineQtc", when: ["qtc-over-480"] };
  const qtStart = Object.keys(source.qt.startLimitMs).sort();
  gate({
    ruleId: "qt-prolongation:start-limit", gate: "qt-prolongation", family: "qtc", drugs: qtStart, severity: "hold", condition: QT_OVER,
    swap: { policy: "all-or-nothing", barred: qtStart }, requiredCheck: "baseline QTcF (ms)", basisIndex: 0,
  });
  gate({
    ruleId: "qt-prolongation:monitored", gate: "qt-prolongation", family: "qtc", drugs: L.qtMonitored, severity: "warning", condition: QT_OVER,
    escalate: [{ drugs: ["nilotinib"], severity: "hold" }], requiredCheck: "ECG, electrolytes and QT-prolonging medicines", basisIndex: 1,
  });
  // Hepatitis B: the first that applies speaks.
  const HBV = ["hbsag-positive", "resolved-anti-hbc-positive"];
  const hbv = { gate: "hbv-reactivation", family: "comorbidity-or-exposure" as const, route: "systemic" as const, requiredCheck: "HBsAg, anti-HBc and HBV DNA" };
  gate({ ...hbv, ruleId: "hbv-reactivation:anti-cd20", drugs: L.antiCd20, severity: "hold", condition: { kind: "stated", dimension: "hbvStatus", when: HBV }, basisIndex: 0 });
  gate({ ...hbv, ruleId: "hbv-reactivation:labelled", drugs: L.hbvLabelled, severity: "warning", condition: { kind: "stated", dimension: "hbvStatus", when: HBV }, basisIndex: 1 });
  const notHormonal = [...L.hormonal, ...L.nonSystemic];
  gate({
    ...hbv, ruleId: "hbv-reactivation:chronic-any-systemic", drugs: [], anyDrugExcept: notHormonal, severity: "warning",
    condition: { kind: "stated", dimension: "hbvStatus", when: ["hbsag-positive"] }, basisIndex: 2,
  });
  gate({
    ...hbv, ruleId: "hbv-reactivation:resolved-any-systemic", drugs: [], anyDrugExcept: notHormonal, severity: "warning",
    condition: { kind: "stated", dimension: "hbvStatus", when: ["resolved-anti-hbc-positive"] }, basisIndex: 3,
  });
  gate({
    gate: "transplant-autoimmune", family: "comorbidity-or-exposure", drugs: L.checkpoint, severity: "hold", requiredCheck: "transplant and autoimmune history",
    condition: { kind: "stated", dimension: "immuneHistory", when: ["solid-organ-transplant", "active-autoimmune-disease"] },
  });
  // A stated CYP3A4 perpetrator.
  gate({
    ruleId: "drug-interaction-cyp3a4:strong-inducer", gate: "drug-interaction-cyp3a4", family: "ddi", drugs: L.cyp3a4InducerTargets,
    severity: "warning", mechanism: "cyp3a4-inducer", escalate: [{ drugs: ["lorlatinib", "pacritinib"], severity: "contraindicated" }],
    condition: { kind: "stated", dimension: "cyp3a4Comedication", when: ["strong-inducer"] }, requiredCheck: "pharmacist review of the co-medication", basisIndex: 0,
  });
  gate({
    ruleId: "drug-interaction-cyp3a4:strong-inhibitor", gate: "drug-interaction-cyp3a4", family: "ddi", drugs: L.cyp3a4InhibitorTargets,
    severity: "warning", mechanism: "cyp3a4-inhibitor",
    escalate: [{ drugs: ["pacritinib"], severity: "contraindicated" }, { drugs: ["venetoclax"], severity: "hold", unlessLineage: ["aml"] }],
    condition: { kind: "stated", dimension: "cyp3a4Comedication", when: ["strong-inhibitor"] }, requiredCheck: "pharmacist review of the co-medication", basisIndex: 1,
  });
  // Match statedCyp3a4Gates order after the two strong exposures so each drug cites its own label.
  MODERATE_CYP3A4.forEach(({ ruleId, drug, review, basis }, i) => gate({
    ruleId, gate: "drug-interaction-cyp3a4", family: "ddi", drugs: [drug],
    severity: "warning", mechanism: "cyp3a4-inhibitor", requiredCheck: review, basisIndex: 2 + i, basis,
    condition: { kind: "stated", dimension: "cyp3a4Comedication", when: ["moderate-inhibitor"] },
  }));
  // Pregnancy: every drug the option may give, backbones included, each on its route's label; an unread label holds.
  const P = source.pregnancy;
  const contra = sorted(P.contraindicated);
  const harm = sorted(P.fetalHarm.filter(d => !contra.includes(d)));
  const silent = sorted(P.noStatement.filter(d => !contra.includes(d) && !harm.includes(d)));
  const PREGNANT = { kind: "stated" as const, dimension: "pregnancyStatus", when: ["pregnant"] };
  const preg = { family: "comorbidity-or-exposure" as const, condition: PREGNANT, readsRouteLabel: true, backbone: "as-own" as const, requiredCheck: "obstetric review" };
  gate({ ...preg, gate: "pregnancy-contraindicated", drugs: contra, severity: "contraindicated" });
  gate({ ...preg, gate: "pregnancy-fetal-harm", drugs: harm, severity: "hold" });
  gate({ ...preg, gate: "pregnancy-label-no-statement", drugs: silent, severity: "warning" });
  gate({ ...preg, gate: "pregnancy-label-unchecked", drugs: [], anyDrugExcept: [...contra, ...harm, ...silent, ...P.notDrugs], severity: "hold", requiredCheck: "pregnancy section of the label" });
  gate({
    gate: "cyp2d6-tamoxifen", family: "ddi", drugs: ["tamoxifen"], severity: "warning", mechanism: "cyp2d6-inhibitor",
    condition: { kind: "stated", dimension: "cyp2d6Comedication", when: ["strong-inhibitor", "moderate-inhibitor"] }, requiredCheck: "pharmacist review of the co-medication",
  });
  // Anticoagulation and bleeding risk.
  const ANTICOAG = ["none", "prophylactic", "therapeutic"];
  gate({
    gate: "bleeding-anticoagulation", family: "comorbidity-or-exposure", drugs: L.bleeding, severity: "warning", requiredCheck: "anticoagulant review",
    condition: { kind: "stated", dimension: "anticoagulation", when: ANTICOAG, requireAny: ["therapeutic"] },
  });
  gate({
    gate: "bleeding-anticoagulation-prophylactic", family: "comorbidity-or-exposure", drugs: L.btk, severity: "warning", requiredCheck: "anticoagulant review",
    condition: { kind: "stated", dimension: "anticoagulation", when: ANTICOAG, requireAny: ["prophylactic"], forbid: ["therapeutic"] },
  });
  gate({
    gate: "bleeding-high-risk", family: "comorbidity-or-exposure", drugs: L.bleedingHighRisk, severity: "warning", requiredCheck: "bleeding risk review",
    condition: { kind: "stated", dimension: "bleedingRisk", when: ["standard", "high"], requireAny: ["high"] },
  });
  // Radiotherapy in pregnancy, by anatomical site.
  const R = source.radiotherapy;
  rules.push({
    ruleId: "pregnancy-radiotherapy", gate: "pregnancy-radiotherapy", family: "comorbidity-or-exposure", mode: "gate", drugs: [], route: "any",
    appliesToBackbones: false, backbone: "none", severity: "contraindicated",
    condition: {
      kind: "radiotherapy-site", dimension: "pregnancyStatus", when: ["pregnant"], pelvicWords: [...R.pelvicWords], pelvicIds: [...R.pelvicIds],
      pelvicCancers: [...R.pelvicCancers], abdominalIds: [...R.abdominalIds], elsewhere: "hold",
    },
    requiredCheck: "medical physics estimate of fetal dose", sourceBasis: { citation: "pmid:11108925" },
  });

  if (source.board) {
    // The first matching fitness gate on a dimension speaks, as in safety-fitness.ts.
    for (const [dimension, severe, reduced, first, second] of [
      ["hepaticFunction", "severely-impaired", "moderately-impaired", "hepatic-function", "hepatic-function"],
      ["treatmentFitness", "not-fit", "less-fit", "fitness-not-fit", "fitness-less-fit"],
      ["performanceStatus", "3-4", "2", "performance-status-3-4", "performance-status-2"],
    ] as const) {
      for (const fitness of ["severe", "reduced"] as const) {
        const id = fitness === "severe" ? first : second;
        gate({
          ruleId: `${id}:${fitness}`, gate: id, family: dimension === "hepaticFunction" ? "organ-hepatic" : "comorbidity-or-exposure",
          drugs: [], anyDrugExcept: [...L.nonSystemic], route: "systemic", severity: "warning", cytotoxic: sorted(source.board.cytotoxic),
          condition: { kind: "stated", dimension, when: fitness === "severe" ? [severe] : [reduced, severe], fitness },
          basisIndex: first === second && fitness === "reduced" ? 1 : 0, requiredCheck: "fitness for systemic treatment",
        });
      }
    }
    for (const [id, dimension, when, evidence, requiredCheck] of [
      ["preoperative-unresectable", "resectability", ["locally-advanced", "metastatic"], "preoperative", "resectability"],
      ["plasma-ctdna-negative", "specimenSource", ["plasma-ctdna-negative-tissue-untested"], "plasma", "confirmatory specimen"],
      ["pdl1-assay", "pdl1Assay", ["22c3", "28-8", "sp142", "sp263"], "pdl1", "PD-L1 assay and cut-point"],
    ] as const) {
      gate({
        gate: id, family: "comorbidity-or-exposure", drugs: [], backbone: "none", severity: evidence === "preoperative" ? "contraindicated" : "warning",
        condition: { kind: "stated", dimension, when: [...when], evidence }, requiredCheck,
      });
    }
  }

  // Organ screens: eGFR rows, liver rows and blood-count floors, one rule per drug.
  const screen = (r: Omit<CompiledSafetyRule, "mode" | "route" | "appliesToBackbones" | "backbone">) =>
    rules.push({ ...r, mode: "screen", route: "any", appliesToBackbones: true, backbone: "every-regimen" });
  for (const drug of renalDrugs) {
    const r = source.organ.renal[drug];
    if (r.kind !== "egfr") continue;
    screen({
      ruleId: `${drug}-renal:egfr`, gate: `${drug}-renal`, family: "organ-renal", drugs: [drug], severity: "warning",
      condition: { kind: "measured", ...crclCut(r) }, requiredCheck: "eGFR", sourceBasis: labelBasis(drug),
    });
  }
  for (const drug of Object.keys(source.organ.liver).sort()) {
    const r = source.organ.liver[drug];
    const base = { ruleId: `${drug}-hepatic:label`, gate: `${drug}-hepatic`, family: "organ-hepatic" as const, drugs: [drug], sourceBasis: labelBasis(drug) };
    if (r.kind === "grades") {
      screen({
        ...base, severity: drug === "brentuximab-vedotin" ? "hold" : "warning", requiredCheck: "Child-Pugh class",
        condition: { kind: "grade", metric: "childPugh", grades: r.grades.split(""), avoidSevere: r.avoidSevere, bandDimension: "hepaticFunction" },
      });
    } else if (r.kind === "umol") {
      // Severe findings take precedence over dose review, even with a lower bilirubin.
      if (drug === "doxorubicin") {
        const severe = { ...base, severity: "contraindicated" as const, sourceBasis: { citation: "dailymed:5f71f79a-4f14-472d-b982-e28c3ce8f972", section: "4" } };
        screen({
          ...severe, ruleId: base.gate + ":class-c", requiredCheck: "Child-Pugh class",
          condition: { kind: "grade", metric: "childPugh", grades: ["C"], avoidSevere: false, bandDimension: "hepaticFunction" },
        });
        screen({
          ...severe, ruleId: base.gate + ":severe", requiredCheck: "bilirubin (µmol/L)",
          condition: { kind: "measured", metric: "bilirubinUmol", comparator: ">", cutoff: DOXORUBICIN_LIMIT, unit: "µmol/L" },
        });
      }
      screen({
        ...base, severity: "warning", requiredCheck: "bilirubin (µmol/L)",
        condition: { kind: "range", metric: "bilirubinUmol", unit: "µmol/L",
          ranges: drug === "doxorubicin" ? [[r.ranges[0][0], DOXORUBICIN_LIMIT]] : r.ranges.map(([lo, hi]) => [lo, hi] as [number, number]) },
      });
    } else {
      const uln = r.kind === "above-uln";
      screen({
        ...base, severity: "hold", requiredCheck: drug === "docetaxel" ? "bilirubin, AST, ALT and alkaline phosphatase against the upper limits of normal"
          : uln ? "bilirubin against the upper limit of normal" : "bilirubin against baseline",
        condition: uln
          ? { kind: "measured", metric: "bilirubinUln", comparator: ">", cutoff: 1, unit: "× ULN",
            ...(drug === "docetaxel" ? { enzymes: { ...DOCETAXEL_LIMITS } } : {}) }
          : { kind: "measured", metric: "bilirubinBaseline", comparator: ">=", cutoff: 2, unit: "× baseline" },
      });
    }
  }
  if (source.board) {
    const eGfr = LABEL_RENAL_RULES.pacritinib;
    if (opts.includeBasisText) bases["pacritinib-renal"] = PACRITINIB_RENAL_BASIS;
    screen({
      ruleId: "pacritinib-renal:egfr", gate: "pacritinib-renal", family: "organ-renal", drugs: ["pacritinib"], severity: "hold",
      condition: { kind: "measured", ...crclCut(eGfr) }, requiredCheck: "eGFR", sourceBasis: basisFrom(PACRITINIB_RENAL_BASIS, BOARD),
    });
    LABEL_LIVER_RULES.forEach((r, i) => {
      const id = `${r.drug}-hepatic`;
      if (opts.includeBasisText) bases[`${id}#${i}`] = r.basis;
      const base = {
        gate: id, family: "organ-hepatic" as const, drugs: [r.drug], severity: r.severity, sourceBasis: basisFrom(r.basis, BOARD),
        ...(r.replaceable ? { swap: { policy: "all-or-nothing" as const, barred: [r.drug] } } : {}),
      };
      screen({
        ...base, ruleId: `${id}:grade-${r.grades.toLowerCase()}`, requiredCheck: "Child-Pugh class",
        condition: { kind: "grade", metric: "childPugh", grades: r.grades.split(""), avoidSevere: false, bandDimension: "hepaticFunction" },
      });
      if (Number.isFinite(r.above)) screen({
        ...base, ruleId: `${id}:bilirubin-${r.above}`, requiredCheck: r.metric === "bilirubinUln" ? "bilirubin against the upper limit of normal" : "bilirubin (µmol/L)",
        condition: { kind: "measured", metric: r.metric, comparator: ">", cutoff: r.above, unit: r.metric === "bilirubinUln" ? "× ULN" : "µmol/L" },
      });
    });
    for (const row of LABEL_PLATELET_FLOORS) {
      const id = `${row.drug}-platelets`;
      if (opts.includeBasisText) bases[`${id}#${row.floor}`] = row.basis;
      screen({
        ruleId: `${id}:${row.floor}`, gate: id, family: "organ-haematologic", drugs: [row.drug], severity: row.hold ? "hold" : "warning",
        condition: { kind: "measured", metric: "platelets", comparator: "<", cutoff: row.floor, unit: "/µL", bandDimension: "platelets" },
        requiredCheck: "platelet count", sourceBasis: basisFrom(row.basis, BOARD),
      });
    }
  }
  // ReasoningWorkbenchSafetyOrgan.LABEL_ANC_FLOORS takes precedence over a general dosing row.
  const labelled = new Set<string>();
  for (const row of source.board?.anc ?? []) {
    const id = `${row.drug}-anc`;
    // Project the complementary paclitaxel predicates without sending functions over the wire.
    const hivKs: Suppression = { dimension: "ksType", values: ["hiv-associated"], how: "all" };
    if (row.when && (row.drug !== "paclitaxel" || row.when({}) === row.when({ ksType: hivKs.values }))) {
      throw new Error(`unrecognized ANC label predicate for ${row.drug}`);
    }
    labelled.add(row.drug);
    if (opts.includeBasisText) bases[`${id}#${row.floor}`] = row.basis;
    screen({
      ruleId: `${id}:${row.floor}`, gate: id, family: "organ-haematologic", drugs: [row.drug], severity: row.hold ? "hold" : "warning",
      condition: {
        kind: "measured", metric: "anc", comparator: row.inclusive ? "<=" : "<", cutoff: row.floor, unit: "/µL", bandDimension: "anc",
        ...(row.when ? row.when({}) ? { suppressIf: hivKs } : { require: hivKs } : {}),
      },
      requiredCheck: "absolute neutrophil count", sourceBasis: basisFrom(row.basis, BOARD),
    });
  }
  for (const drug of Object.keys(source.organ.counts).sort()) {
    for (const metric of ["anc", "platelets"] as const) {
      const r = source.organ.counts[drug][metric];
      if (!r || (metric === "anc" && labelled.has(drug))) continue;
      screen({
        ruleId: `${drug}-${metric}`, gate: `${drug}-${metric}`, family: "organ-haematologic", drugs: [drug], severity: r.hold ? "hold" : "warning",
        condition: { kind: "measured", metric, comparator: "<", cutoff: r.floor, unit: "/µL", bandDimension: metric },
        requiredCheck: metric === "anc" ? "absolute neutrophil count" : "platelet count", sourceBasis: labelBasis(drug),
      });
    }
  }

  for (const { gate, atom, gene, drug, values, basis } of GENOTYPE_REVIEWS) {
    if (opts.includeBasisText) bases[gate] = basis;
    rules.push({
      ruleId: gate, gate, family: "pharmacogenomic", mode: "interaction", route: "any", drugs: [drug],
      appliesToBackbones: true, backbone: "as-own", severity: "warning", gene, phenotype: [...values],
      condition: { kind: "exposure", atom, dimension: atom, allIn: [...values] },
      requiredCheck: `${gene} dose and toxicity review for ${drug}`, sourceBasis: basisFrom(basis, BOARD),
    });
  }
  rules.push({
    ruleId: "comedication-conflict", gate: "comedication-conflict", family: "ddi", mode: "interaction", route: "any",
    drugs: sorted([...L.cyp3a4InducerTargets, ...L.cyp3a4InhibitorTargets]), appliesToBackbones: true, backbone: "as-own",
    severity: "hold", condition: { kind: "exposure", atom: "cyp3a4ComedicationConflict", dimension: "cyp3a4Comedication", allIn: ["hold"] },
    requiredCheck: CYP_CONFLICT_REVIEW, sourceBasis: { citation: "onco:care-timeline.ts" },
  });
  if (source.board) {
    for (const rule of [...source.board.labels, ...Object.values(RECHALLENGE_RULES)]) {
      const { gate, drugs, severity, anyOf, detail, basis } = rule;
      if (opts.includeBasisText) bases[gate] = basis;
      rules.push({
        ruleId: gate, gate, family: gate === "qtc-conflict" ? "qtc" : "comorbidity-or-exposure", mode: "gate", route: "systemic",
        drugs: sorted(drugs), appliesToBackbones: true, backbone: "every-regimen", severity,
        condition: { kind: "any-of", conditions: anyOf }, requiredCheck: detail,
        ...("replaceable" in rule && rule.replaceable ? { swap: { policy: "all-or-nothing" as const, barred: sorted(drugs) } } : {}),
        // The hold for conflicting observations is a screening policy. The cited
        // example in its full basis is specific to ribociclib.
        sourceBasis: gate === "qtc-conflict" ? { citation: "onco:care-timeline.ts" } : basisFrom(basis, BOARD),
      });
    }
    if (opts.includeBasisText) {
      bases["checkpoint-rechallenge"] = CHECKPOINT_BASIS;
      bases["bleomycin-cumulative"] = BLEOMYCIN_BASIS;
    }
    rules.push({
      ruleId: "checkpoint-rechallenge", gate: "checkpoint-rechallenge", family: "comorbidity-or-exposure", mode: "gate", route: "systemic",
      drugs: sorted(L.checkpoint), appliesToBackbones: true, backbone: "every-regimen", severity: "hold",
      condition: { kind: "any-of", conditions: CHECKPOINT_HOLD }, requiredCheck: CHECKPOINT_REVIEW, sourceBasis: basisFrom(CHECKPOINT_BASIS, BOARD),
    }, {
      ruleId: "bleomycin-cumulative", gate: "bleomycin-cumulative", family: "comorbidity-or-exposure", mode: "own-measure", route: "systemic",
      drugs: ["bleomycin"], appliesToBackbones: true, backbone: "as-own", severity: "warning",
      condition: { kind: "measured", metric: "bleomycinCumulative", comparator: ">", cutoff: BLEOMYCIN_REVIEW_UNITS, unit: "units" },
      requiredCheck: BLEOMYCIN_REVIEW, sourceBasis: basisFrom(BLEOMYCIN_BASIS, BOARD),
    });
  }
  // Interactions.
  const D = source.ddi;
  const interaction = (r: Omit<CompiledSafetyRule, "mode" | "appliesToBackbones" | "backbone" | "family" | "severity">) =>
    rules.push({ ...r, family: "ddi", mode: "interaction", appliesToBackbones: true, backbone: "as-own", severity: "warning" });
  const table = { citation: "onco:src/data/interactions.ts" };
  const acid = Object.keys(D.acid).sort();
  if (opts.includeBasisText) for (const d of acid) bases[`acid-suppression:${d}`] = D.acid[d];
  interaction({
    ruleId: "acid-suppression", gate: "acid-suppression", drugs: acid, route: "systemic", mechanism: "acid-reducer",
    condition: { kind: "exposure", dimension: "acidReducer", allIn: ["ppi", "h2", "antacid"] }, requiredCheck: "acid reducer and dose timing", sourceBasis: table,
  });
  if (source.board) interaction({
    ruleId: "methotrexate-ppi", gate: "methotrexate-ppi", drugs: ["methotrexate"], route: "systemic", mechanism: "ppi",
    condition: { kind: "exposure", dimension: "acidReducer", allIn: ["ppi"], confirmedBy: "activePpi" }, requiredCheck: "pharmacist review of the proton pump inhibitor",
    sourceBasis: { citation: `dailymed:${MTX_LABEL}`, section: "7.1" },
  });
  if (source.board) for (const { gate, atom, name } of METHOTREXATE_INTERACTIONS) interaction({
    ruleId: gate, gate, drugs: ["methotrexate"], route: "systemic",
    condition: { kind: "exposure", dimension: atom, atom, allIn: ["active"] },
    requiredCheck: mtxReview(name), sourceBasis: { citation: `dailymed:${MTX_LABEL}`, section: "7.1" },
  });
  // ReasoningWorkbenchSafetyDdi.ddiWarnings also accepts a measured P-gp exposure for sirolimus.
  if (source.board) for (const direction of ["inducer", "inhibitor"] as const) {
    interaction({
      ruleId: `pgp-${direction}:sirolimus`, gate: `pgp-${direction}`, drugs: ["sirolimus"], route: "systemic", mechanism: `p-gp-${direction}`,
      condition: { kind: "exposure", atom: "pgpComedication", dimension: "pgpComedication", allIn: [`strong-${direction}`] },
      requiredCheck: "pharmacist review of P-gp interaction strength",
      sourceBasis: { citation: "dailymed:3275b824-3f82-4151-2ab2-0036a9ba0acc", section: "5.20" },
    });
  }
  const exposures = [
    ["pgp-inhibitor", D.pgp, "pgpComedication", "inhibitor", "p-gp-inhibitor"],
    ["cyp2c8-inhibitor", D.cyp2c8, "cyp2c8Comedication", "strong-inhibitor", "cyp2c8-inhibitor"],
    ["cyp1a2-inhibitor", D.cyp1a2, "cyp1a2Comedication", "strong-inhibitor", "cyp1a2-inhibitor"],
  ] as const;
  for (const [id, drugs, dimension, value, mechanism] of exposures) {
    interaction({
      ruleId: id, gate: id, drugs: sorted(drugs), route: "systemic", mechanism,
      condition: { kind: "exposure", dimension, allIn: [value] }, requiredCheck: "pharmacist review of the inhibitor", sourceBasis: table,
    });
  }
  interaction({
    ruleId: "warfarin-inr", gate: "warfarin-inr", drugs: sorted(D.inr), route: "systemic", mechanism: "warfarin-inr",
    condition: { kind: "exposure", dimension: "anticoagulation", allIn: ["therapeutic"] }, requiredCheck: "which anticoagulant, and INR monitoring",
    sourceBasis: { citation: "dailymed:26b8e43e-1a87-6655-e063-6394a90a1eaf" },
  });
  for (const direction of ["inducer", "inhibitor"] as const) {
    const perpetrators = Object.fromEntries(Object.entries(D[direction]).sort(([a], [b]) => (a < b ? -1 : 1)));
    interaction({
      ruleId: `in-plan-cyp3a4-${direction}`, gate: `in-plan-cyp3a4-${direction}`, drugs: [], route: "any", mechanism: `cyp3a4-${direction}`,
      condition: {
        kind: "in-plan", direction, perpetrators, substrates: sorted(D.substrates),
        ...(D.inPlanExceptions.length ? { except: D.inPlanExceptions.map(x => ({ ...x })) } : {}),
      },
      requiredCheck: "pharmacist review of the combination", sourceBasis: table,
    });
  }

  // Measurements against the option's own drugs.
  const own = (r: Omit<CompiledSafetyRule, "mode" | "route" | "appliesToBackbones" | "backbone">) =>
    rules.push({ ...r, mode: "own-measure", route: "any", appliesToBackbones: false, backbone: "none" });
  const plausible: [number, number] = [source.qt.plausibleMs[0], source.qt.plausibleMs[1]];
  const QT_SUPPRESS: Suppression = { dimension: "baselineQtc", values: ["qtc-over-480"], how: "all" };
  const qtBasis = gateBasis("qt-prolongation", 0);
  for (const drug of qtStart) {
    own({
      ruleId: `qtc-start:${drug}`, gate: "qt-prolongation", family: "qtc", drugs: [drug], severity: "hold",
      condition: {
        kind: "qtc", metric: "qtc", comparator: source.qt.barredAtLimit.includes(drug) ? ">=" : ">", cutoff: source.qt.startLimitMs[drug], unit: "ms",
        plausible, suppressIf: QT_SUPPRESS,
      },
      swap: { policy: "per-drug", barred: [] }, requiredCheck: "baseline QTcF (ms)", sourceBasis: qtBasis,
    });
  }
  own({
    ruleId: "qtc-over-480:nilotinib", gate: "qt-prolongation", family: "qtc", drugs: ["nilotinib"], severity: "hold",
    condition: { kind: "qtc", metric: "qtc", comparator: ">", cutoff: 480, unit: "ms", plausible, suppressIf: QT_SUPPRESS },
    requiredCheck: "ECG, potassium and magnesium", sourceBasis: { citation: "dailymed:6093952a-5248-45cb-ad17-33716a411146" },
  });
  own({
    ruleId: "qtc-over-480:monitored", gate: "qt-prolongation", family: "qtc", drugs: sorted(L.qtMonitored.filter(d => d !== "nilotinib")), severity: "warning",
    condition: { kind: "qtc", metric: "qtc", comparator: ">", cutoff: 480, unit: "ms", plausible, suppressIf: QT_SUPPRESS },
    requiredCheck: "ECG, electrolytes and QT-prolonging medicines", sourceBasis: gateBasis("qt-prolongation", 1),
  });
  own({
    ruleId: "qtc-implausible", gate: "qt-prolongation", family: "qtc", drugs: sorted(L.qtProlonging), severity: "warning",
    condition: { kind: "implausible", metric: "qtc", plausible, unit: "ms" }, requiredCheck: "the ECG value and its unit", sourceBasis: qtBasis,
  });
  own({
    ruleId: "cisplatin-cumulative", gate: "cisplatin-cumulative", family: "comorbidity-or-exposure", drugs: ["cisplatin"], severity: "warning",
    condition: { kind: "measured", metric: "cisplatinCumulative", comparator: ">=", cutoff: source.cisplatinCumulativeReviewMgM2, unit: "mg/m²" },
    requiredCheck: "nerve symptoms, hearing and kidney function", sourceBasis: { citation: "pmc:PMC10891440" },
  });

  // Historical evaluation inputs pass the drug lists without the optional board tables.
  for (const { atom, holdAtMgM2 } of source.board?.anthracyclineLimits ?? ANTHRACYCLINE_CUMULATIVE_ATOMS) own({
    ruleId: `anthracycline-cumulative:${atom}`, gate: "anthracycline-cumulative", family: "comorbidity-or-exposure",
    drugs: sorted(L.anthracyclines), severity: "hold", requiredCheck: "cumulative anthracycline exposure", sourceBasis: gateBasis("anthracycline-cumulative"),
    condition: { kind: "measured", metric: atom, comparator: ">=", cutoff: holdAtMgM2, unit: "mg/m²" },
  });
  if (source.board) {
    // patient-safety.ts platinumFreeIntervalFinding and mediastinalRadiotherapyFinding include backbones.
    for (const [id, drugs, metric, comparator, cutoff, unit, backbone] of [
      ["platinum-free-interval", source.board.platinums, "platinumFreeMonths", "<", 6, "months", "downgrade"],
      ["anthracycline-after-mediastinal-radiotherapy", L.anthracyclines, "mediastinal", ">", 0, "Gy", "as-own"],
    ] as const) rules.push({
      ruleId: id, gate: id, family: "comorbidity-or-exposure", mode: "own-measure", route: "any", appliesToBackbones: true, backbone,
      drugs: sorted(drugs), condition: { kind: "measured", metric, comparator, cutoff, unit },
      severity: "warning", requiredCheck: METRIC_ATOMS[metric], sourceBasis: gateBasis(id),
    });
  }
  const routeLabels = Object.fromEntries(Object.entries(source.pregnancy.routeLabels).map(([o, m]) => [o, { ...m }]));
  const pack: CompiledSafetyPack = {
    schema: SAFETY_PACK_SCHEMA, rules,
    regimens: Object.fromEntries(Object.entries(source.regimens).map(([k, v]) => [k, [...v]])),
    topical: Object.fromEntries(Object.entries(source.topical).map(([k, v]) => [k, [...v]])),
    routeLabels,
    ...(opts.includeBasisText ? { bases: Object.fromEntries(Object.entries(bases).sort(([a], [b]) => (a < b ? -1 : 1))) } : {}),
    digest: digestRules(rules),
  };
  return pack;
}

/** Every gate id a pack can raise, with its family. */
export function packGates(pack: Pick<CompiledSafetyPack, "rules">): Map<string, SafetyRuleFamily> {
  const out = new Map<string, SafetyRuleFamily>();
  for (const r of pack.rules) if (!out.has(r.gate)) out.set(r.gate, r.family);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Slicing and the wire form
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Only the rules the given drugs can trip, with "every drug except" rules made concrete for those drugs. For an option
 * whose drugs (own, backbones and strategy alternatives) are all within `drugs`, the slice gives exactly the findings
 * of the whole pack. `options` narrows the topical, route-label and in-plan exception tables to those options.
 */
export function sliceSafetyPack(
  pack: CompiledSafetyPack, scope: { drugs: readonly string[]; options?: readonly string[]; radiotherapy?: boolean; includeBasisText?: boolean },
): CompiledSafetyPack {
  const inScope = (o: string) => !scope.options || scope.options.includes(o);
  const routeLabels = Object.fromEntries(Object.entries(pack.routeLabels)
    .filter(([o, m]) => inScope(o) && Object.keys(m).some(d => scope.drugs.includes(d))));
  const ids = new Set(scope.drugs);
  for (const m of Object.values(routeLabels)) for (const [d, label] of Object.entries(m)) if (ids.has(d)) ids.add(label);
  const keep = (xs: readonly string[]) => xs.filter(d => ids.has(d));
  const rules = pack.rules.flatMap((rule): CompiledSafetyRule[] => {
    const c = rule.condition;
    if (c.kind === "stated" && c.evidence) return [rule];
    if (c.kind === "radiotherapy-site") return scope.radiotherapy ? [rule] : [];
    if (c.kind === "in-plan") {
      const perpetrators = Object.fromEntries(Object.entries(c.perpetrators).filter(([d]) => ids.has(d)));
      const substrates = keep(c.substrates);
      if (!Object.keys(perpetrators).length || !substrates.length) return [];
      const except = c.except?.filter(x => inScope(x.option) && ids.has(x.perpetrator) && ids.has(x.substrate));
      const { except: _drop, ...rest } = c;
      void _drop;
      return [{ ...rule, condition: { ...rest, perpetrators, substrates, ...(except?.length ? { except } : {}) } }];
    }
    const drugs = rule.anyDrugExcept
      ? [...ids].filter(d => rule.drugs.includes(d) || !rule.anyDrugExcept!.includes(d)).sort()
      : keep(rule.drugs);
    if (!drugs.length) return [];
    const { anyDrugExcept: _except, escalate, downgradeIfPresent, swap, ...rest } = rule;
    void _except;
    const esc = escalate?.map(e => ({ ...e, drugs: keep(e.drugs) })).filter(e => e.drugs.length);
    const down = downgradeIfPresent && keep(downgradeIfPresent);
    return [{
      ...rest, drugs,
      ...(rule.cytotoxic ? { cytotoxic: keep(rule.cytotoxic) } : {}),
      ...(esc?.length ? { escalate: esc } : {}),
      ...(down?.length ? { downgradeIfPresent: down } : {}),
      ...(swap ? { swap: { ...swap, barred: keep(swap.barred) } } : {}),
    }];
  });
  const gates = new Set(rules.map(r => r.gate));
  const bases = scope.includeBasisText && pack.bases
    ? Object.fromEntries(Object.entries(pack.bases).filter(([k]) => gates.has(k.split(/[#:]/)[0]) && (!k.includes(":") || ids.has(k.split(":")[1]))))
    : undefined;
  return {
    schema: pack.schema, rules,
    regimens: Object.fromEntries(Object.entries(pack.regimens).filter(([k]) => ids.has(k))),
    topical: Object.fromEntries(Object.entries(pack.topical).filter(([o, ds]) => inScope(o) && ds.some(d => ids.has(d)))),
    routeLabels,
    ...(bases ? { bases } : {}),
    digest: digestRules(rules),
  };
}

const WIRE_V1 = "onco-safety-pack/1";
// Version 3 keeps each row's base and mask as plain numbers in `h`, outside the interned tree.
const WIRE = "onco-safety-pack/3";
/** The fields every rule has, written as a row in this order; any others follow as one object. */
const RULE_ROW = [
  "ruleId", "gate", "family", "mode", "drugs", "route", "appliesToBackbones", "backbone", "condition", "severity", "requiredCheck", "sourceBasis",
] as const;
function ruleRow(r: CompiledSafetyRule): unknown[] {
  const rest = Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== undefined && !(RULE_ROW as readonly string[]).includes(k)));
  // Always include the tail. An empty tail must clear inherited optional fields.
  return [...RULE_ROW.map(k => r[k]), rest];
}

const fromRows = (wire: Record<string, unknown>): CompiledSafetyPack => ({
  ...wire,
  rules: (wire.rules as unknown[][]).map(row => ({
    ...Object.fromEntries(RULE_ROW.map((k, i) => [k, row[i]])),
    ...(row.length > RULE_ROW.length ? row[RULE_ROW.length] as object : {}),
  })),
}) as CompiledSafetyPack;

/**
 * The compiler already contains the shared check wording, condition shapes and gate defaults. Run it once
 * with empty external tables to make a dictionary, never an evaluable pack. Placeholder numeric inputs
 * are only for constructing rows. Each differing cell (including a whole condition) travels on the wire.
 * Binding the dictionary digest prevents a cached browser from interpreting another build's row numbers.
 */
let dictionary: { digest: string; rows: unknown[][] };
function wireDictionary() {
  if (!dictionary) {
    const empty = compileSafetyRulePack({
      board: {
        // The browser already uses these rules. Reuse their conditions, checks and citations
        // as templates. Local overrides still travel as ordinary cell deltas.
        cytotoxic: [], platinums: [], renal: LABEL_RENAL_RULES, anc: [], labels: LABEL_SPECIFIC_SAFETY_RULES,
        anthracyclineLimits: ANTHRACYCLINE_CUMULATIVE_ATOMS,
      },
      lists: {
        checkpoint: [], anthracyclines: [], her2Directed: [], lvefLabelled: [], neurotoxic: [], ildAdcs: [], ildLabelled: [],
        antiVegf: [], fluoropyrimidines: [], sn38: [], qtMonitored: [], qtProlonging: [], antiCd20: [], hbvLabelled: [],
        hormonal: [], nonSystemic: [], btk: [], bleeding: [], bleedingHighRisk: [], hepaticDeliveryProcedures: [],
        cyp3a4InducerTargets: [], cyp3a4InhibitorTargets: [],
      },
      qt: { startLimitMs: {}, barredAtLimit: [], plausibleMs: [0, 0] }, cisplatinCumulativeReviewMgM2: 0,
      // Blank ids instantiate the generic per-drug row shapes without embedding a drug list.
      organ: {
        renal: { "": { kind: "severe" } },
        liver: {
          "": { kind: "grades", grades: "", avoidSevere: false },
          // Instantiate the compound label checks so their full conditions need not travel per page.
          docetaxel: { kind: "above-uln" }, doxorubicin: { kind: "umol", ranges: [[0, 0]] },
        },
        counts: { "": { anc: { floor: 0, hold: true }, platelets: { floor: 0, hold: true } } },
      },
      ddi: { acid: {}, pgp: [], cyp2c8: [], cyp1a2: [], substrates: [], inducer: {}, inhibitor: {}, inr: [], inPlanExceptions: [] },
      pregnancy: { contraindicated: [], fetalHarm: [], noStatement: [], notDrugs: [], routeLabels: {} },
      radiotherapy: { pelvicWords: [], pelvicIds: [], pelvicCancers: [], abdominalIds: [] },
      regimens: {}, topical: {},
    });
    dictionary = { digest: empty.digest, rows: empty.rules.map(ruleRow) };
  }
  return dictionary;
}

/**
 * Each row references either a shared template or an earlier row in this pack. A bit set in the mask
 * replaces that column with the next literal. Compare canonical cells, never just gate or drug names.
 * A new rule needs no dictionary entry: even replacing every column is lossless.
 */
function deltaRows(rules: CompiledSafetyRule[]): unknown[][] {
  const templates = wireDictionary().rows;
  const keys = (row: unknown[]) => row.map(v => JSON.stringify(canonical(v)));
  const prior = templates.map(keys);
  return rules.map(rule => {
    const row = ruleRow(rule);
    const cells = keys(row);
    let best = 0, saved = -1;
    for (let i = 0; i < prior.length; i++) {
      let score = 0;
      for (let j = 0; j < cells.length; j++) if (cells[j] === prior[i][j]) score += Math.min(cells[j].length, 32);
      if (score > saved) { best = i; saved = score; }
    }
    let mask = 0;
    const values = row.filter((_, j) => {
      if (cells[j] === prior[best][j]) return false;
      mask |= 1 << j;
      return true;
    });
    prior.push(cells);
    return [best, mask, ...values];
  });
}

function expandRows(rows: unknown[][]): unknown[][] {
  const prior = [...wireDictionary().rows];
  return rows.map(([base, mask, ...values]) => {
    if (typeof base !== "number" || !prior[base] || typeof mask !== "number" || !Number.isInteger(mask)
      || mask < 0 || mask >= 1 << (RULE_ROW.length + 1)) throw new Error("invalid safety row reference");
    let next = 0;
    const row = prior[base].map((v, j) => mask & (1 << j) ? values[next++] : v);
    if (next !== values.length) throw new Error("invalid safety row length");
    prior.push(row);
    return row;
  });
}

// An array entry in the string table stores the suffix of this repeated label URL, verbatim.
const LABEL_QUERY = "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=";

/** Intern strings in the delta tree in frequency order. Numbers are decimal strings, distinct from indices. */
export function encodeSafetyPack(input: CompiledSafetyPack): string {
  const deltas = deltaRows(input.rules);
  const pack = canonical({ ...input, rules: deltas.map(([, , ...values]) => values) });
  const counts = new Map<string, number>();
  // A model's systemic drug set recurs across risk dimensions. Negative indices distinguish
  // shared string arrays from single strings (nonnegative) and measured numbers (decimal text).
  const lists = new Map<string, number>();
  const count = (v: unknown): void => {
    if (typeof v === "string") counts.set(v, (counts.get(v) ?? 0) + 1);
    else if (Array.isArray(v)) {
      if (v.length >= 3 && v.every(x => typeof x === "string")) {
        const key = JSON.stringify(v);
        lists.set(key, (lists.get(key) ?? 0) + 1);
      }
      v.forEach(count);
    }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (x !== undefined) { counts.set(k, (counts.get(k) ?? 0) + 1); count(x); }
  };
  count(pack);
  const table = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([s]) => s);
  const index = new Map(table.map((s, i) => [s, i]));
  const shared = [...lists].filter(([, n]) => n > 1).map(([key]) => key);
  const refs = new Map(shared.map((key, i) => [key, -1 - i]));
  const arrays = shared.map(key => (JSON.parse(key) as string[]).map(x => index.get(x)!));
  const enc = (v: unknown): unknown => {
    if (typeof v === "string") return index.get(v)!;
    if (typeof v === "number") return String(v);
    if (Array.isArray(v)) {
      const ref = v.length >= 3 && v.every(x => typeof x === "string") ? refs.get(JSON.stringify(v)) : undefined;
      return ref ?? v.map(enc);
    }
    if (v && typeof v === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) if (x !== undefined) o[index.get(k)!.toString(36)] = enc(x);
      return o;
    }
    return v;
  };
  const strings = table.map(s => s.startsWith(LABEL_QUERY) ? [s.slice(LABEL_QUERY.length)] : s);
  return JSON.stringify({ f: WIRE, d: wireDictionary().digest, h: deltas.flatMap(([base, mask]) => [base, mask]), a: arrays, s: strings, b: enc(pack) });
}

export function decodeSafetyPack(wire: string): CompiledSafetyPack {
  const { f, d, h = [], a, s: strings, b } = JSON.parse(wire) as {
    f: string; d?: string; h?: number[]; a: number[][]; s: (string | [string])[]; b: unknown;
  };
  if (f !== WIRE && f !== WIRE_V1) throw new Error(`not a safety pack: ${f}`);
  if (f === WIRE && d !== wireDictionary().digest) throw new Error("safety dictionary mismatch");
  const s = strings.map(entry => typeof entry === "string" ? entry : LABEL_QUERY + entry[0]);
  const dec = (v: unknown): unknown => {
    if (typeof v === "number") return v < 0 ? a[-1 - v].map(i => s[i]) : s[v];
    if (typeof v === "string") return Number(v);
    if (Array.isArray(v)) return v.map(dec);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [s[parseInt(k, 36)], dec(x)]));
    }
    return v;
  };
  const tree = dec(b) as Record<string, unknown>;
  if (f === WIRE) {
    // Materialize independent cells. A caller editing one decoded condition must never mutate a
    // sibling rule, another model's pack or the shared dictionary.
    const rows = tree.rules as unknown[][];
    if (h.length !== 2 * rows.length) throw new Error("invalid safety row headers");
    tree.rules = canonical(expandRows(rows.map((values, i) => [h[2 * i], h[2 * i + 1], ...values])));
  }
  const pack = fromRows(tree);
  if (digestRules(pack.rules) !== pack.digest) throw new Error("safety rule digest mismatch");
  return pack;
}

// ---------------------------------------------------------------------------------------------------------------------
// Mirror audit
// ---------------------------------------------------------------------------------------------------------------------

/** An alert as both surfaces can state it. */
export type MirrorAlert = { option: string; gate: string; severity: CompiledSeverity; drugs: readonly string[] };
export type MirrorCaseKind = "absent" | "positive" | "negative" | "mixed" | "boundary" | "conflict" | "invalid";
export type MirrorCase = {
  id: string; kind: MirrorCaseKind;
  facts: Readonly<Record<string, readonly string[]>>;
  atoms: Readonly<Record<string, number | string>>;
};

/**
 * The patient cases that exercise every rule of a pack: no facts; each value a stated rule acts on, alone and all
 * together; each value it does not act on (`dimensionValues`), alone and mixed with one it does; each measured cut
 * immediately below, on and above; every Child-Pugh class and bilirubin range edge; measurements that contradict a
 * stated band; and measurements that are not measurements (blank, negative, in seconds).
 */
export function mirrorCases(pack: Pick<CompiledSafetyPack, "rules">, dimensionValues: Readonly<Record<string, readonly string[]>> = {}): MirrorCase[] {
  const out = new Map<string, MirrorCase>();
  const add = (kind: MirrorCaseKind, facts: Record<string, string[]>, atoms: Record<string, number | string> = {}) => {
    const id = `${kind}:${JSON.stringify(facts)}${JSON.stringify(atoms)}`;
    if (!out.has(id)) out.set(id, { id, kind, facts, atoms });
  };
  add("absent", {});
  const acted = new Map<string, Set<string>>();
  const whens: [string, string[]][] = [];
  const cuts = new Map<string, Set<number>>();
  // Immediately below, on and above each cut; a cut under 10 (bilirubin as a multiple) also a tenth either side.
  const atomCut = (atom: string, n: number) => {
    const set = cuts.get(atom) ?? cuts.set(atom, new Set()).get(atom)!;
    const near = Math.abs(n) < 10 ? [n - 1, n - 0.1, n, n + 0.1, n + 1] : [n - 1, n, n + 1];
    for (const x of near) set.add(Math.round(x * 1000) / 1000);
  };
  const cut = (metric: SafetyMetric, n: number) => atomCut(METRIC_ATOMS[metric], n);
  for (const r of pack.rules) {
    const c = r.condition;
    if (c.kind === "any-of") {
      for (const test of c.conditions) {
        if ("values" in test) for (const v of test.values) add("positive", {}, { [test.atom]: v });
        else atomCut(test.atom, test.cutoff);
      }
    } else if (c.kind === "stated" || c.kind === "radiotherapy-site") {
      const set = acted.get(c.dimension) ?? acted.set(c.dimension, new Set()).get(c.dimension)!;
      c.when.forEach(v => set.add(v));
      whens.push([c.dimension, c.when]);
      if (c.kind === "stated" && c.measured) cut(c.measured.metric, c.measured.cutoff);
    } else if (c.kind === "exposure") {
      if (c.atom) {
        for (const value of c.allIn) add("positive", {}, { [c.atom]: value });
        continue;
      }
      const set = acted.get(c.dimension) ?? acted.set(c.dimension, new Set()).get(c.dimension)!;
      c.allIn.forEach(v => set.add(v));
      whens.push([c.dimension, c.allIn]);
    } else if (c.kind === "measured" || c.kind === "qtc") {
      cut(c.metric, c.cutoff);
      if (c.kind === "measured" && c.bandDimension) {
        const set = acted.get(c.bandDimension) ?? acted.set(c.bandDimension, new Set()).get(c.bandDimension)!;
        (dimensionValues[c.bandDimension] ?? []).forEach(v => set.add(v));
      }
    } else if (c.kind === "range") {
      for (const [lo, hi] of c.ranges) for (const x of [lo - 1, lo, hi, hi + 1]) cut(c.metric, x);
    } else if (c.kind === "implausible") {
      for (const x of c.plausible) cut(c.metric, x);
      add("invalid", {}, { [METRIC_ATOMS[c.metric]]: c.plausible[1] / 1000 });
    }
  }
  for (const [dimension, values] of [...acted.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const sortedValues = [...values].sort();
    for (const v of sortedValues) add("positive", { [dimension]: [v] });
    const others = (dimensionValues[dimension] ?? []).filter(v => !values.has(v));
    for (const v of others) {
      add("negative", { [dimension]: [v] });
      add("mixed", { [dimension]: [sortedValues[0], v] });
    }
  }
  for (const [dimension, when] of whens) if (when.length > 1) add("positive", { [dimension]: [...when] });
  for (const [atom, values] of [...cuts.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    for (const n of [...values].sort((a, b) => a - b)) add("boundary", {}, { [atom]: n });
    add("invalid", {}, { [atom]: -1 });
    add("invalid", {}, { [atom]: "" });
    add("invalid", {}, { [atom]: "not measured" });
  }
  for (const g of ["A", "B", "C"]) add("boundary", {}, { childPugh: g });
  for (const ugt1a1Genotype of ["*28/*28", "homozygous-28"]) add("positive", {}, { ugt1a1Genotype });
  add("negative", {}, { ugt1a1Genotype: "*1/*1", tpmtStatus: "normal-metaboliser", nudt15Status: "normal-metaboliser" });
  add("conflict", { cyp3a4Comedication: ["strong-inducer", "strong-inhibitor"] }, { cyp3a4ComedicationConflict: "hold" });
  add("boundary", {}, { bilirubinMgDl: 5 });
  add("boundary", {}, { bilirubinMgDl: 6 });
  add("boundary", {}, { astTimesUln: 2, alkalinePhosphataseTimesUln: 3 });
  add("boundary", {}, { altTimesUln: 2, alpTimesUln: 3 });
  // Conflicts between measurements and stated bands.
  add("conflict", { renalFunction: ["crcl-60-or-higher"] }, { creatinineClearanceMlMin: 25 });
  add("conflict", { renalFunction: ["crcl-under-30"] }, { creatinineClearanceMlMin: 90 });
  add("conflict", { baselineQtc: ["qtc-over-480"] }, { qtcMs: 470 });
  add("conflict", { baselineQtc: ["qtc-480-or-below"] }, { qtcMs: 500 });
  add("conflict", { childPugh: ["c"] }, { childPugh: "A" });
  add("conflict", { childPugh: ["a"] }, { childPugh: "C" });
  add("positive", { acidReducer: ["ppi", "h2"] }, { activePpi: "active" });
  add("conflict", { hepaticFunction: ["adequate"] }, { bilirubinTimesUln: 3, childPugh: "C" });
  add("conflict", { hepaticFunction: ["mildly-impaired"] }, { childPugh: "C" });
  add("conflict", { anc: ["below-1000"] }, { anc: 2000 });
  add("conflict", { hepaticFunction: ["severely-impaired"], pregnancyStatus: ["pregnant"], renalFunction: ["crcl-under-30"] });
  return [...out.values()];
}

export type MirrorDivergence = {
  model: string; option: string; gate: string; family: SafetyRuleFamily | "uncompiled"; case: string; caseKind: MirrorCaseKind;
  kind: "server-only" | "browser-only" | "severity" | "drugs";
  server: Partial<Record<CompiledSeverity, string[]>>; browser: Partial<Record<CompiledSeverity, string[]>>;
};

export type MirrorAudit = {
  models: number; cases: number; evaluations: number;
  /** (model, case, option, gate) groups either side raised. */
  comparisons: number; agreements: number; agreementRate: number;
  divergenceCount: number;
  /** The first 200, in model, case, option, gate order. */
  divergences: MirrorDivergence[];
  divergencesByFamily: Record<string, number>;
  /** Server alerts on a compared gate, by gate and by family; models where each gate fired. */
  firedByGate: Record<string, number>; firedByFamily: Record<string, number>; modelsByGate: Record<string, string[]>;
  /** Server alerts on gates outside the compared set (rules not compiled), by gate. */
  uncoveredGates: Record<string, number>;
  casesByKind: Record<string, number>;
};

export type MirrorHarness<M, G> = {
  modelId(model: M): string;
  server(model: M, g: G, c: MirrorCase): readonly MirrorAlert[];
  browser(model: M, g: G, c: MirrorCase): readonly MirrorAlert[];
  /** The patient cases; by default `mirrorCases(pack, dimensionValues)`. */
  cases?: readonly MirrorCase[];
  dimensionValues?: Readonly<Record<string, readonly string[]>>;
  /** The gates compared; by default every gate of the pack. */
  gates?: ReadonlyMap<string, SafetyRuleFamily>;
};

function group(alerts: readonly MirrorAlert[], gates: ReadonlyMap<string, SafetyRuleFamily>): Map<string, Partial<Record<CompiledSeverity, string[]>>> {
  const out = new Map<string, Partial<Record<CompiledSeverity, string[]>>>();
  for (const a of alerts) {
    if (!gates.has(a.gate)) continue;
    const key = `${a.option}\u0000${a.gate}`;
    const row = out.get(key) ?? out.set(key, {}).get(key)!;
    row[a.severity] = unique([...(row[a.severity] ?? []), ...a.drugs]).sort();
  }
  return out;
}
const same = (a: Partial<Record<CompiledSeverity, string[]>>, b: Partial<Record<CompiledSeverity, string[]>>) =>
  COMPILED_SEVERITIES.every(s => (a[s] ?? []).join(",") === (b[s] ?? []).join(","));

/**
 * Run the reference (`server`) and the mirror (`browser`) over every model and every case, and report each
 * (model, case, option, gate) where they disagree, with the gate's family. Alerts on gates outside the compared set are
 * counted as uncovered, never silently dropped.
 */
export function auditSafetyMirrorCoverage<M, G>(
  models: readonly M[], g: G, pack: Pick<CompiledSafetyPack, "rules">, harness: MirrorHarness<M, G>,
): MirrorAudit {
  const gates = harness.gates ?? packGates(pack);
  const cases = harness.cases ?? mirrorCases(pack, harness.dimensionValues);
  const audit: MirrorAudit = {
    models: models.length, cases: cases.length, evaluations: 0, comparisons: 0, agreements: 0, agreementRate: 1,
    divergenceCount: 0, divergences: [], divergencesByFamily: {}, firedByGate: {}, firedByFamily: {}, modelsByGate: {},
    uncoveredGates: {}, casesByKind: {},
  };
  for (const c of cases) audit.casesByKind[c.kind] = (audit.casesByKind[c.kind] ?? 0) + 1;
  for (const model of models) {
    const id = harness.modelId(model);
    for (const c of cases) {
      audit.evaluations++;
      const serverAlerts = harness.server(model, g, c);
      for (const a of serverAlerts) {
        const family = gates.get(a.gate);
        if (!family) {
          audit.uncoveredGates[a.gate] = (audit.uncoveredGates[a.gate] ?? 0) + 1;
          continue;
        }
        audit.firedByGate[a.gate] = (audit.firedByGate[a.gate] ?? 0) + 1;
        audit.firedByFamily[family] = (audit.firedByFamily[family] ?? 0) + 1;
        const ms = audit.modelsByGate[a.gate] ??= [];
        if (!ms.includes(id)) ms.push(id);
      }
      const server = group(serverAlerts, gates);
      const browser = group(harness.browser(model, g, c), gates);
      for (const key of [...new Set([...server.keys(), ...browser.keys()])].sort()) {
        audit.comparisons++;
        const s = server.get(key) ?? {}, b = browser.get(key) ?? {};
        if (same(s, b)) {
          audit.agreements++;
          continue;
        }
        const [option, gate] = key.split("\u0000");
        const family = gates.get(gate) ?? "uncompiled";
        const sk = Object.keys(s), bk = Object.keys(b);
        const kind: MirrorDivergence["kind"] = !bk.length ? "server-only" : !sk.length ? "browser-only"
          : sk.sort().join() === bk.sort().join() ? "drugs" : "severity";
        audit.divergenceCount++;
        audit.divergencesByFamily[family] = (audit.divergencesByFamily[family] ?? 0) + 1;
        if (audit.divergences.length < 200) audit.divergences.push({ model: id, option, gate, family, case: c.id, caseKind: c.kind, kind, server: s, browser: b });
      }
    }
  }
  audit.agreementRate = audit.comparisons ? audit.agreements / audit.comparisons : 1;
  return audit;
}
