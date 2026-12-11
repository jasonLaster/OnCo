import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { AFTER_SURGERY, HR_POS, RESIDUAL } from "./situations";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where the
 * paper says so. Sources for dimensions that are not in the result's own text:
 * - monarchE (PMID 32954927): "Patients with four or more positive nodes, or one to three nodes and either tumor size
 *   >= 5 cm, histologic grade 3, or central Ki-67 >= 20%, were eligible". Cohort 2 is the one-to-three-node, Ki-67-only
 *   entry, so grade 1 or 2. Patients entered after surgery, with or without chemotherapy before it (PMID 35653145).
 * - NATALEE (PMID 39442617): "anatomical stage IIA (N0 with additional risk factors or N1), IIB, or III disease".
 *   PALLAS (PMID 41110701): "stage II-III HR-positive/HER2-negative breast cancer".
 * - PENELOPE-B (PMID 40139460): "residual disease and high relapse risk (clinical and pathological stage + estrogen
 *   receptor status and histological grade score >=3 or 2 and ypN+) after taxane-based neoadjuvant chemotherapy".
 * Endocrine therapy is background in both arms of every trial and is not named in `intervention` or `comparator`.
 */
type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"]) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind }));
const versusNothing = (population: Situation, endpoint: B["endpoint"], drug: string) => bind(population, endpoint, [drug], [], "observation");
const versusPlacebo = (population: Situation, endpoint: B["endpoint"], drug: string) => bind(population, endpoint, [drug], [], "placebo");

/* monarchE: abemaciclib for two years, open-label. */
const monarchE: Situation = { ...HR_POS, phase: AFTER_SURGERY, axillaryNodes: ["1-3", "4-or-more"] };
const cohort2: Situation = { ...monarchE, axillaryNodes: ["1-3"], ki67: ["20-percent-or-more"], histologicGrade: ["1", "2"] };
const monarchENac: Situation = { ...HR_POS, phase: ["post-neoadjuvant"], axillaryNodes: ["1-3", "4-or-more"] };
const monarchEYpn = (nodes: "1-3" | "4-or-more"): Situation => ({ ...HR_POS, phase: ["post-neoadjuvant"], pathologicResponse: RESIDUAL, residualNodes: ["ypn-positive"], axillaryNodes: [nodes] });

/* NATALEE: ribociclib 400 mg for three years; PALLAS: palbociclib 125 mg for two years. Both open-label, stage II-III. */
const stageIIToIII: Situation = { ...HR_POS, clinicalStage: ["II", "III"], phase: AFTER_SURGERY };
const nataleeN0: Situation = { ...stageIIToIII, clinicalStage: ["II"], axillaryNodes: ["none"] };

/* PENELOPE-B: palbociclib for 13 cycles against placebo, residual disease after neoadjuvant chemotherapy. */
const penelopeB: Situation = { ...HR_POS, phase: ["post-neoadjuvant"], pathologicResponse: RESIDUAL };

/* Prognosis by response to neoadjuvant chemotherapy; both series count complete responses as RCB 0. */
const symmans: Situation = { ...HR_POS, phase: ["neoadjuvant"], neoadjuvantAnthracyclineTaxane: ["given"] };
const yau: Situation = { ...HR_POS, phase: ["neoadjuvant"] };

export const bindings: B[] = [
  ...versusNothing(monarchE, "invasive-disease-free-survival", "abemaciclib")([
    "monarche-idfs-hr-itt-2020", "monarche-idfs-2y-itt-2020", "monarche-idfs-hr-itt-2021-primary", "monarche-idfs-hr-itt-2021-followup",
    "monarche-idfs-hr-itt-2023", "monarche-idfs-4y-itt-2023", "monarche-idfs-hr-itt-2024", "monarche-idfs-5y-itt-2024",
    "monarche-idfs-hr-itt-2026", "monarche-idfs-7y-itt-2026", "monarche-idfs-hr-cohort1-2024"]),
  ...versusNothing(monarchE, "overall-survival", "abemaciclib")(["monarche-os-hr-itt-2023", "monarche-os-hr-itt-2024", "monarche-os-hr-itt-2026", "monarche-os-7y-itt-2026"]),
  ...versusNothing(cohort2, "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-cohort2-2024"]),
  ...versusNothing({ ...monarchE, ki67: ["20-percent-or-more"] }, "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-cohort1-ki67-high-2024"]),
  ...versusNothing({ ...monarchE, ki67: ["20-percent-or-more"] }, "overall-survival", "abemaciclib")(["monarche-os-hr-cohort1-ki67-high-2024"]),
  ...versusNothing({ ...monarchE, ki67: ["below-20-percent"] }, "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-cohort1-ki67-low-2024"]),
  ...versusNothing(monarchENac, "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-nac-2022"]),
  ...versusNothing(monarchEYpn("1-3"), "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-nac-ypn-1-3-2022", "monarche-idfs-2y-nac-ypn-1-3-2022"]),
  ...versusNothing(monarchEYpn("4-or-more"), "invasive-disease-free-survival", "abemaciclib")(["monarche-idfs-hr-nac-ypn-4plus-2022", "monarche-idfs-2y-nac-ypn-4plus-2022"]),
  // The control arm of the neoadjuvant subgroup set against the control arm of the whole trial: a prognostic comparison.
  ...bind(monarchENac, "invasive-disease-free-survival", [], [], "none")(["monarche-idfs-2y-event-nac-vs-itt-control"]),
  ...versusNothing(monarchE, "adverse-event", "abemaciclib")(["monarche-grade3plus-ae-2022", "monarche-vte-2022", "monarche-diarrhoea-grade3-4-2023", "monarche-neutropenia-grade3-4-2023"]),
  ...versusNothing(monarchE, "treatment-discontinuation", "abemaciclib")(["monarche-abemaciclib-ae-discontinuation-2020", "monarche-ae-discontinuation-2022"]),

  ...versusNothing(stageIIToIII, "invasive-disease-free-survival", "ribociclib")([
    "natalee-idfs-hr-itt-2023-interim", "natalee-idfs-3y-itt-2023-interim", "natalee-idfs-hr-itt-final", "natalee-idfs-3y-itt-final",
    "natalee-idfs-hr-itt-4y", "natalee-idfs-3y-itt-4y-cut", "natalee-idfs-4y-itt", "natalee-idfs-hr-itt-5y", "natalee-idfs-hr-itt-6y"]),
  ...versusNothing(stageIIToIII, "overall-survival", "ribociclib")(["natalee-os-hr-itt-4y", "natalee-os-hr-itt-5y", "natalee-os-hr-itt-6y"]),
  ...versusNothing(nataleeN0, "invasive-disease-free-survival", "ribociclib")(["natalee-idfs-hr-n0-5y"]),
  ...versusNothing(stageIIToIII, "adverse-event", "ribociclib")(["natalee-liver-grade3plus-2024", "natalee-neutropenia-grade3plus-2024"]),
  ...versusNothing(stageIIToIII, "treatment-discontinuation", "ribociclib")(["natalee-ribociclib-ae-discontinuation-2024", "natalee-liver-ae-discontinuation-2024"]),

  ...versusNothing(stageIIToIII, "invasive-disease-free-survival", "palbociclib")([
    "pallas-idfs-hr-itt-2021", "pallas-idfs-3y-itt-2021", "pallas-idfs-hr-itt-2022", "pallas-idfs-4y-itt-2022", "pallas-idfs-hr-itt-2026", "pallas-idfs-5y-itt-2026"]),
  ...versusNothing(stageIIToIII, "overall-survival", "palbociclib")(["pallas-os-hr-itt-2026", "pallas-os-5y-itt-2026"]),
  ...bind(stageIIToIII, "treatment-discontinuation", ["palbociclib"], [], "none")(["pallas-palbociclib-early-discontinuation"]),
  ...versusNothing(stageIIToIII, "invasive-disease-free-survival", "palbociclib")(["pallas-idfs-hr-weighted-per-protocol"]),

  ...versusPlacebo(penelopeB, "invasive-disease-free-survival", "palbociclib")(["penelope-b-idfs-hr-itt-2021", "penelope-b-idfs-hr-lobular-2025", "penelope-b-idfs-hr-premenopausal", "penelope-b-idfs-hr-premenopausal-tamoxifen-ofs"]),
  ...versusPlacebo(penelopeB, "overall-survival", "palbociclib")(["penelope-b-os-hr-itt-2025", "penelope-b-os-6y-itt-2025"]),

  ...bind(symmans, "recurrence-free-survival", [], [], "none")(["symmans-rfs-10y-by-rcb-class-hr-positive"]),
  ...bind(yau, "event-free-survival", [], [], "none")(["yau-efs-hr-per-rcb-unit-hr-positive-adjusted"]),
];
