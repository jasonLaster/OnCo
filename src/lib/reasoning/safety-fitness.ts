// Shared by the board and browser. Keep this module independent of the corpus and decision engine.
/**
 * Regimens the corpus names with one id, by their component drugs. Definitions of the acronyms, nothing more: each is
 * the component list of the corpus record of the same id (src/data/regimens.ts, src/data/spikes). 7+3 gives an
 * anthracycline that is daunorubicin or idarubicin, so both are listed, as an option allowing carboplatin lists it
 * beside cisplatin. CPX-351 is daunorubicin and cytarabine in one liposome. `patient-safety.test.ts` fails if an option
 * gives a corpus regimen or combined formulation that is not expanded here.
 */
export const REGIMEN_COMPONENTS: { readonly [regimen: string]: readonly string[] } = {
  folfirinox: ["fluorouracil", "leucovorin", "irinotecan", "oxaliplatin"],
  nalirifox: ["liposomal-irinotecan", "fluorouracil", "leucovorin", "oxaliplatin"],
  folfox: ["fluorouracil", "leucovorin", "oxaliplatin"],
  folfiri: ["fluorouracil", "leucovorin", "irinotecan"],
  folfoxiri: ["fluorouracil", "leucovorin", "oxaliplatin", "irinotecan"],
  flot: ["fluorouracil", "leucovorin", "oxaliplatin", "docetaxel"],
  capox: ["capecitabine", "oxaliplatin"],
  "gemcitabine-nab-paclitaxel": ["gemcitabine", "nab-paclitaxel"],
  "relatlimab-nivolumab": ["relatlimab", "nivolumab"],
  "cytarabine-7-3": ["cytarabine", "daunorubicin", "idarubicin"],
  "cpx-351": ["daunorubicin", "cytarabine"],
};

/**
 * Cytotoxic chemotherapy among the corpus drugs, for the fitness gates. Busulfan, melphalan, bleomycin, ifosfamide,
 * methotrexate, dactinomycin, topotecan and procarbazine added in Wave 21C: alkylating agents, antitumour antibiotics,
 * an antimetabolite and a topoisomerase inhibitor the corpus gives in sarcoma, lymphoma and conditioning regimens.
 */
export const CYTOTOXIC: readonly string[] = [
  "docetaxel", "paclitaxel", "nab-paclitaxel", "cabazitaxel", "cisplatin", "carboplatin", "oxaliplatin", "capecitabine", "fluorouracil",
  "gemcitabine", "irinotecan", "liposomal-irinotecan", "pemetrexed", "cyclophosphamide", "doxorubicin", "epirubicin", "vincristine",
  "etoposide", "cytarabine", "temozolomide", "lomustine", "daunorubicin", "idarubicin", "mitomycin",
  "busulfan", "melphalan", "bleomycin", "ifosfamide", "methotrexate", "dactinomycin", "topotecan", "procarbazine",
];

/**
 * Options whose drug is applied to the skin rather than given into the body, by option id, with the drugs so applied.
 * The corpus writes topical fluorouracil for superficial basal cell carcinoma as `fluorouracil`, the id of the infusion,
 * but the cream has its own US label (Efudex), and the gates read that label for it, not the injection's: the injection
 * and capecitabine labels ask for a DPYD test before the first dose, and the cream's label asks for none.
 * `patient-safety.test.ts` fails if an option labelled topical gives a gated drug that is not listed here. Imiquimod
 * cream and methyl aminolevulinate cream (with red light, photodynamic therapy) for basal cell carcinoma are applied to
 * the skin too (Wave 19B): the gates written for systemic treatment (`DrugGate.systemicOnly`: hepatitis B reactivation,
 * hepatic function, fitness and performance status) do not read them. Route-specific labels still speak: the Efudex
 * DPD and pregnancy contraindications for the cream, and the pregnancy gates for every drug.
 */
export const TOPICAL_OPTIONS: { readonly [option: string]: readonly string[] } = {
  "bcc-fluorouracil": ["fluorouracil"],
  "bcc-imiquimod": ["imiquimod"],
  "bcc-nodular-imiquimod": ["imiquimod"],
  "bcc-pdt": ["methyl-aminolevulinate"],
};
/** The drugs an option applies to the skin (`TOPICAL_OPTIONS`); none for any other option. */
export const topicalDrugs = (o: { id: string }): readonly string[] => TOPICAL_OPTIONS[o.id] ?? [];

/** Drugs that modulate another rather than treat the cancer; not counted as an agent of a regimen. */
const MODULATORS = ["leucovorin"];

/**
 * An intensive regimen, for a patient stated unfit: two or more cytotoxic drugs (FOLFIRINOX, a platinum doublet), a
 * cytotoxic drug with another anticancer drug (the docetaxel triplet, chemo-immunotherapy), or four or more agents (a
 * myeloma quadruplet). Androgen deprivation is not written as a drug in the corpus, so the docetaxel triplet counts as
 * docetaxel with darolutamide.
 */
export function isIntensiveRegimen(drugs: readonly string[]): boolean {
  const regimenIds = new Set(Object.keys(REGIMEN_COMPONENTS));
  const agents = drugs.filter(d => !MODULATORS.includes(d) && !regimenIds.has(d));
  const cyto = agents.filter(d => CYTOTOXIC.includes(d)).length;
  return cyto >= 2 || (cyto >= 1 && agents.length >= 2) || agents.length >= 4;
}

/** Every anticancer drug of the option; a fitness concern bears on any systemic treatment. */
export const systemic = (drugs: readonly string[]) => drugs.filter(d => !MODULATORS.includes(d) && !(d in REGIMEN_COMPONENTS));

const severeFitness = (drugs: readonly string[]) => {
  const all = systemic(drugs);
  if (!all.length) return undefined;
  return isIntensiveRegimen(drugs)
    ? { drugs: all, severity: "hold" as const, note: "an intensive multi-agent regimen" }
    : { drugs: all, severity: "warning" as const };
};
const reducedFitness = (drugs: readonly string[]) => {
  const all = systemic(drugs);
  return all.some(d => CYTOTOXIC.includes(d)) || isIntensiveRegimen(drugs) ? { drugs: all, severity: "warning" as const } : undefined;
};

const FITNESS_BASIS = "The trials behind these options enrolled people with good performance status; the model does not say whether this option's evidence covers a patient this unwell, and an intensive multi-agent regimen should not be started before a fitness review.";

export const HEPATIC_FITNESS_GATES = [
  {
    id: "hepatic-function", kind: "unverified-fitness", dimension: "hepaticFunction", when: ["severely-impaired"], match: severeFitness, systemicOnly: true,
    basis: "The trials behind these options enrolled people with adequate liver function. With severe hepatic impairment (Child-Pugh C, or bilirubin well above the upper limit of normal) the evidence does not cover this patient, many anticancer drugs are cleared by the liver, and an intensive regimen is not started before a hepatology and dosing review.",
  },
  {
    id: "hepatic-function", kind: "unverified-fitness", dimension: "hepaticFunction", when: ["moderately-impaired", "severely-impaired"], match: reducedFitness, systemicOnly: true,
    basis: "The trials behind these options enrolled people with adequate liver function. With hepatic impairment the evidence may not cover this patient, and the labels of many cytotoxic and targeted drugs reduce or withhold the dose; dosing needs review before starting.",
  },
] as const;

export const FITNESS_GATES = [
  { id: "fitness-not-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["not-fit"], match: severeFitness, basis: FITNESS_BASIS, systemicOnly: true },
  { id: "fitness-less-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["less-fit", "not-fit"], match: reducedFitness, basis: FITNESS_BASIS, systemicOnly: true },
  { id: "performance-status-3-4", kind: "unverified-fitness", dimension: "performanceStatus", when: ["3-4"], match: severeFitness, basis: FITNESS_BASIS, systemicOnly: true },
  { id: "performance-status-2", kind: "unverified-fitness", dimension: "performanceStatus", when: ["2", "3-4"], match: reducedFitness, basis: FITNESS_BASIS, systemicOnly: true },
] as const;
