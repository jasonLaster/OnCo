import { z } from "zod";

/**
 * WHAT A CLAIM, A RESULT OR AN OPTION GIVES.
 *
 * Most interventions in the argument graph are corpus drugs, written as their id. Some are not drugs: a mastectomy, a
 * course of radiotherapy, a ctDNA-guided strategy, active surveillance. Those are written as a typed item, so that two
 * of them can be compared by a program and a drug check does not trip on them:
 *
 *   "capecitabine"                                         a corpus drug id
 *   { kind: "drug", id: "capecitabine" }                   the same drug, typed
 *   { kind: "radiotherapy", id: "whole-breast-irradiation", qualifier: "hypofractionated" }
 *
 * Two items are the same intervention when their kind, id and qualifier agree; a bare string is a drug. This module
 * imports nothing from the rest of the engine, so that `argument.ts` and `decision.ts` can both use it without a cycle.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");

export const INTERVENTION_KINDS = ["drug", "procedure", "radiotherapy", "strategy", "observation"] as const;
export type InterventionKind = (typeof INTERVENTION_KINDS)[number];

export const InterventionItemSchema = z.union([
  id,
  z.strictObject({
    kind: z.enum(INTERVENTION_KINDS), id, qualifier: z.string().min(1).optional(),
    /**
     * The payload an antibody-drug conjugate carries, when a drug is not in `DRUG_PAYLOAD_CLASS` or a slice must state
     * it: two options sharing one payload class in a plan carry a cross-resistance warning. Not part of identity.
     */
    payloadClass: id.optional(),
  }),
]);
export type InterventionItem = z.infer<typeof InterventionItemSchema>;

/** A list of interventions; every existing `string[]` of drug ids is one. */
export const InterventionSchema = z.array(InterventionItemSchema);

/** The kind of an item: a bare string is a drug. */
export const interventionKind = (x: InterventionItem): InterventionKind => (typeof x === "string" ? "drug" : x.kind);

/**
 * The identity two items are compared by. A drug is its id, whether written bare or typed, so every key an existing
 * slice produced is unchanged; any other kind is prefixed with it. A qualifier is part of the identity.
 */
export function interventionKey(x: InterventionItem): string {
  if (typeof x === "string") return x;
  const base = x.kind === "drug" ? x.id : `${x.kind}:${x.id}`;
  return x.qualifier ? `${base}(${x.qualifier})` : base;
}

/** The corpus drug ids in a list: bare strings and `kind: "drug"` items. Other kinds are not corpus drugs. */
export const interventionDrugs = (xs: readonly InterventionItem[]): string[] =>
  xs.flatMap(x => (typeof x === "string" ? [x] : x.kind === "drug" ? [x.id] : []));

const ABVD = ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"];
const ESCALATED_BEACOPP = ["bleomycin", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "procarbazine", "prednisone"];

/**
 * Strategies that are a definite regimen, or a choice between named drugs, by the corpus drugs they give. A strategy's
 * identity is unchanged (`interventionKey`), and `interventionDrugs` still leaves it out: this list exists so that the
 * safety gates (patient-safety.ts `optionDrugs`) see the drugs a strategy gives. Definitions only. ABVD and escalated
 * BEACOPP are the component lists of the corpus regimen records of those ids (src/data/regimens.ts); BrECADD is the
 * HD21 paper's own list (brentuximab vedotin, etoposide, cyclophosphamide, doxorubicin, dacarbazine and dexamethasone).
 * A strategy not here (investigator's choice, "chemotherapy") names no drugs a gate could act on.
 */
export const STRATEGY_COMPONENTS: { readonly [strategy: string]: readonly string[] } = {
  "physician-choice-cabozantinib-or-vandetanib": ["cabozantinib", "vandetanib"],
  "pet-guided-brecadd": ["brentuximab-vedotin", "etoposide", "cyclophosphamide", "doxorubicin", "dacarbazine", "dexamethasone"],
  "pet-guided-escalated-beacopp": ESCALATED_BEACOPP,
  "switch-to-escalated-beacopp": ESCALATED_BEACOPP,
  "two-cycles-abvd": ABVD,
  "four-cycles-abvd": ABVD,
};

/** Strategies whose components are alternatives, one of which is given: the physician chooses cabozantinib or vandetanib. */
export const EITHER_OR_STRATEGIES: readonly string[] = ["physician-choice-cabozantinib-or-vandetanib"];

/** The drugs the strategies of a list give, by `STRATEGY_COMPONENTS`. */
export const strategyDrugs = (xs: readonly InterventionItem[]): string[] =>
  xs.flatMap(x => (typeof x !== "string" && x.kind === "strategy" ? [...(STRATEGY_COMPONENTS[x.id] ?? [])] : []));

/** The alternatives a list offers: for each either-or strategy, the drugs of which one is given. */
export const strategyAlternatives = (xs: readonly InterventionItem[]): string[][] =>
  xs.flatMap(x => (typeof x !== "string" && x.kind === "strategy" && EITHER_OR_STRATEGIES.includes(x.id) ? [[...STRATEGY_COMPONENTS[x.id]]] : []));

// ---------------------------------------------------------------------------------------------------------------------
// Drug classes and ADC payloads
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Drug classes a prior line or a prerequisite can name, by corpus drug id. A drug can be in several classes: T-DXd is a
 * HER2-directed ADC and a topoisomerase I payload ADC. Pharmacology only; which class a trial's eligibility required
 * is the option's to state, in `requiresPriorClass`.
 */
export const DRUG_CLASSES: { readonly [drugClass: string]: readonly string[] } = {
  "cdk46-inhibitor": ["palbociclib", "ribociclib", "abemaciclib"],
  "parp-inhibitor": ["olaparib", "niraparib", "rucaparib", "talazoparib"],
  "pd1-pdl1-inhibitor": ["pembrolizumab", "nivolumab", "cemiplimab", "atezolizumab", "durvalumab", "avelumab"],
  "her2-adc": ["trastuzumab-emtansine", "trastuzumab-deruxtecan"],
  "top1i-adc": ["trastuzumab-deruxtecan", "sacituzumab-govitecan", "datopotamab-deruxtecan"],
  platinum: ["cisplatin", "carboplatin", "oxaliplatin"],
  "egfr-tki": ["osimertinib", "gefitinib", "erlotinib", "afatinib"],
  "alk-tki": ["alectinib", "lorlatinib", "brigatinib", "ceritinib", "crizotinib", "ensartinib"],
  // Inhibitors given for KIT-driven GIST. Imatinib also inhibits BCR-ABL, so a reader of this class keeps to GIST
  // (acquired-resistance.ts does).
  "kit-tki": ["imatinib", "sunitinib", "regorafenib", "ripretinib", "avapritinib"],
  "endocrine-therapy": ["tamoxifen", "letrozole", "anastrozole", "exemestane", "fulvestrant"],
};

/** The classes a corpus drug belongs to, in registry order. */
export const drugClassesOf = (drug: string): string[] => Object.keys(DRUG_CLASSES).filter(c => DRUG_CLASSES[c].includes(drug));

/**
 * The payload class of an antibody-drug conjugate. Deruxtecan and SN-38 (govitecan) are topoisomerase I inhibitors;
 * emtansine (DM1) is a maytansinoid that binds microtubules. Two ADCs sharing a payload class can share resistance.
 */
export const DRUG_PAYLOAD_CLASS: { readonly [drug: string]: string } = {
  "trastuzumab-deruxtecan": "top1i-adc",
  "sacituzumab-govitecan": "top1i-adc",
  "datopotamab-deruxtecan": "top1i-adc",
  "trastuzumab-emtansine": "microtubule-adc",
};

/** An item's payload class: stated on a typed item, or the registry's for a drug id. */
export function payloadClassOf(x: InterventionItem): string | undefined {
  if (typeof x === "string") return DRUG_PAYLOAD_CLASS[x];
  return x.payloadClass ?? (x.kind === "drug" ? DRUG_PAYLOAD_CLASS[x.id] : undefined);
}

export const PRIOR_OUTCOMES = ["progressed", "completed", "intolerant", "ongoing"] as const;
export type PriorOutcome = (typeof PRIOR_OUTCOMES)[number];

/**
 * One line of treatment a patient has already had: the drug or its class, the line number if known, and how it ended.
 * "progressed" (the disease grew on it) is not "completed" (the course ended as planned): a trial that enrolled
 * people after progression on a CDK4/6 inhibitor did not enrol people who finished one in the adjuvant setting.
 */
export const PriorLineSchema = z.strictObject({
  drug: id.optional(),
  drugClass: id.optional(),
  line: z.number().int().positive().optional(),
  outcome: z.enum(PRIOR_OUTCOMES),
}).refine(l => l.drug !== undefined || l.drugClass !== undefined, "A prior line names a drug or a drug class");
export type PriorLine = z.infer<typeof PriorLineSchema>;

/** Whether a prior line is of a class: it names the class, or a drug the registry puts in it. */
export const lineInClass = (l: PriorLine, drugClass: string): boolean =>
  l.drugClass === drugClass || (l.drug !== undefined && (DRUG_CLASSES[drugClass]?.includes(l.drug) ?? false));
