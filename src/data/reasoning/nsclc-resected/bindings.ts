import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where
 * the paper says so, or another report of the same trial does; where it is silent the dimension stays open, and a gap
 * against a claim shows as "broader" rather than being filled in. Sources for dimensions not in the result's own text:
 * - Staging edition: ADAURA (JCO 2023, PMID 36720083), ALINA, IMpower010 and PEARLS name the seventh edition in their
 *   abstracts; AEGEAN names the eighth. CheckMate 816 and KEYNOTE-671 do not name an edition in the papers read.
 * - Driver: ADAURA enrolled EGFR exon 19 deletion or L858R; ALINA ALK-positive; AEGEAN's efficacy population excluded
 *   documented EGFR or ALK alterations; ANVIL excluded sensitizing EGFR or ALK variants in adenocarcinoma. IMpower010,
 *   PEARLS, CheckMate 816 and KEYNOTE-671 do not restrict the driver in the abstracts read.
 * - Chemotherapy: IMpower010 randomized after one to four cycles of adjuvant platinum chemotherapy, so every result
 *   is after chemotherapy. ADAURA and PEARLS left it to choice.
 */
const NSCLC: Situation = { cancer: "nsclc" };
const ADJ: Situation = { ...NSCLC, phase: ["adjuvant-after-primary-surgery"] };
const ED7 = { stagingEdition: ["ajcc-7" as const] };
const IB_IIIA = { lungStage: ["IB" as const, "II" as const, "IIIA" as const] };
const II_IIIA = { lungStage: ["II" as const, "IIIA" as const] };

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"], assay?: string) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, assay }));

/* ADAURA: osimertinib against placebo after resection, adjuvant chemotherapy by choice beforehand. */
const egfr = { driverAlteration: ["egfr-sensitizing" as const] };
const adauraAll: Situation = { ...ADJ, ...egfr, ...ED7, ...IB_IIIA };
const adauraII: Situation = { ...adauraAll, ...II_IIIA };
const adauraStage = (s: "IB" | "II" | "IIIA"): Situation => ({ ...adauraAll, lungStage: [s] });
const adauraChemo = (c: "given" | "not-given"): Situation => ({ ...adauraAll, adjuvantChemotherapy: [c] });
const osimertinib = (population: Situation, endpoint: B["endpoint"]) => bind(population, endpoint, ["osimertinib"], [], "placebo");

/* ALINA: alectinib against platinum-based chemotherapy (the abstract does not name the platinum). */
const alk = { driverAlteration: ["alk-rearranged" as const] };
const alinaAll: Situation = { ...ADJ, ...alk, ...ED7, ...IB_IIIA };
const alinaII: Situation = { ...alinaAll, ...II_IIIA };

/* IMpower010: atezolizumab against best supportive care, all after adjuvant chemotherapy. */
const afterChemo = { adjuvantChemotherapy: ["given" as const] };
const imp: Situation = { ...ADJ, ...ED7, ...IB_IIIA, ...afterChemo };
const impII: Situation = { ...imp, ...II_IIIA };
const impPdl1: Situation = { ...impII, pdl1TumourCells: ["1-to-49", "50-or-more"] };
const impPdl50: Situation = { ...impII, pdl1TumourCells: ["50-or-more"] };
const impPdl50NoDriver: Situation = { ...impPdl50, driverAlteration: ["no-egfr-alk"] };
// IMpower010 efficacy groups, https://pmc.ncbi.nlm.nih.gov/articles/PMC10619123/
export const impowerAssay = "VENTANA PD-L1 SP263 (tumour cells)";
const atezolizumab = (population: Situation, endpoint: B["endpoint"]) => bind(population, endpoint, ["atezolizumab"], [], "observation", population.pdl1TumourCells ? impowerAssay : undefined);

/* PEARLS/KEYNOTE-091: pembrolizumab against placebo, adjuvant chemotherapy optional. */
const pearls: Situation = { ...ADJ, ...ED7, ...IB_IIIA };
const pearls50: Situation = { ...pearls, pdl1TumourCells: ["50-or-more"] };

/* ANVIL: nivolumab against observation after planned adjuvant therapy. */
const anvil: Situation = { ...ADJ, driverAlteration: ["no-egfr-alk"] };
const anvil50: Situation = { ...anvil, pdl1TumourCells: ["50-or-more"] };

/* Perioperative trials randomized before neoadjuvant treatment. Chemotherapy is in both arms, so the antibody is the comparison. */
const NEO: Situation = { ...NSCLC, phase: ["neoadjuvant"] };
const cm816: Situation = { ...NEO, ...IB_IIIA };
const kn671: Situation = { ...NEO, lungStage: ["II", "IIIA", "IIIB"] };
const aegean: Situation = { ...NEO, lungStage: ["II", "IIIA", "IIIB"], stagingEdition: ["ajcc-8"], driverAlteration: ["no-egfr-alk"] };

/* LACE: cisplatin-based chemotherapy against observation, any resected stage. */
const lace: Situation = { ...ADJ };
const laceStage = (lungStage: Situation["lungStage"]): Situation => ({ ...ADJ, lungStage });
const cisplatin = (population: Situation) => bind(population, "overall-survival", ["cisplatin"], [], "observation");

export const bindings: B[] = [
  ...osimertinib(adauraII, "disease-free-survival")(["adaura-dfs-hr-stage-ii-iiia-2020", "adaura-dfs-hr-stage-ii-iiia-2022", "adaura-dfs-4y-stage-ii-iiia-2022"]),
  ...osimertinib(adauraAll, "disease-free-survival")(["adaura-dfs-hr-itt-2020", "adaura-dfs-24m-itt-2020", "adaura-dfs-hr-itt-2022", "adaura-dfs-4y-itt-2022"]),
  ...osimertinib(adauraStage("IB"), "disease-free-survival")(["adaura-dfs-hr-stage-ib-2022", "adaura-dfs-48m-stage-ib-2022"]),
  ...osimertinib(adauraStage("II"), "disease-free-survival")(["adaura-dfs-hr-stage-ii-2022", "adaura-dfs-48m-stage-ii-2022"]),
  ...osimertinib(adauraStage("IIIA"), "disease-free-survival")(["adaura-dfs-hr-stage-iiia-2022", "adaura-dfs-48m-stage-iiia-2022"]),
  ...osimertinib(adauraChemo("given"), "disease-free-survival")(["adaura-dfs-hr-with-adjuvant-chemo"]),
  ...osimertinib(adauraChemo("not-given"), "disease-free-survival")(["adaura-dfs-hr-without-adjuvant-chemo"]),
  ...osimertinib(adauraAll, "overall-survival")(["adaura-deaths-itt-2020", "adaura-os-hr-itt-2023", "adaura-os-5y-itt-2023", "adaura-os-hr-itt-2026", "adaura-os-8y-itt-2026",
    "adaura-os-hr-ex19del-2026", "adaura-os-hr-l858r-2026"]),
  // The safety update reports a single count across the trial without identifying an arm.
  ...bind(adauraAll, "adverse-event", [], [], "none")(["adaura-new-serious-ae-2023"]),
  ...osimertinib(adauraII, "overall-survival")(["adaura-os-hr-stage-ii-iiia-2023", "adaura-os-5y-stage-ii-iiia-2023", "adaura-os-hr-stage-ii-iiia-2026", "adaura-os-8y-stage-ii-iiia-2026"]),

  ...bind(alinaII, "disease-free-survival", ["alectinib"], [], "active")(["alina-dfs-hr-stage-ii-iiia", "alina-dfs-2y-stage-ii-iiia"]),
  ...bind(alinaAll, "disease-free-survival", ["alectinib"], [], "active")(["alina-dfs-hr-itt", "alina-dfs-2y-itt"]),

  ...atezolizumab(imp, "disease-free-survival")(["impower010-dfs-hr-itt-2021", "impower010-dfs-hr-itt-2025"]),
  ...atezolizumab(impII, "disease-free-survival")(["impower010-dfs-hr-stage-ii-iiia-2021", "impower010-dfs-hr-stage-ii-iiia-2025"]),
  ...atezolizumab(impPdl1, "disease-free-survival")(["impower010-dfs-hr-stage-ii-iiia-pdl1-1-2021", "impower010-dfs-hr-stage-ii-iiia-pdl1-1-2025"]),
  ...atezolizumab(impPdl50, "disease-free-survival")(["impower010-dfs-hr-stage-ii-iiia-pdl1-50-2025"]),
  ...atezolizumab(impPdl50NoDriver, "disease-free-survival")(["impower010-dfs-hr-stage-ii-iiia-pdl1-50-no-egfr-alk-2025"]),
  ...atezolizumab(imp, "overall-survival")(["impower010-os-hr-itt-2023", "impower010-os-hr-itt-2025"]),
  ...atezolizumab(impII, "overall-survival")(["impower010-os-hr-stage-ii-iiia-2023", "impower010-os-hr-stage-ii-iiia-2025"]),
  ...atezolizumab(impPdl1, "overall-survival")(["impower010-os-hr-stage-ii-iiia-pdl1-1-2023", "impower010-os-hr-stage-ii-iiia-pdl1-1-2025"]),
  ...atezolizumab(impPdl50, "overall-survival")(["impower010-os-hr-stage-ii-iiia-pdl1-50-2023", "impower010-os-hr-stage-ii-iiia-pdl1-50-2025"]),
  ...atezolizumab(impPdl50NoDriver, "overall-survival")(["impower010-os-hr-stage-ii-iiia-pdl1-50-no-egfr-alk-2025"]),
  ...atezolizumab(imp, "adverse-event")(["impower010-grade-3-4-trae-2021"]),

  ...bind(pearls, "disease-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-091-dfs-hr-itt-2022", "keynote-091-dfs-median-itt-2022"]),
  // PEARLS central testing, study design: https://asset.researchtopractice.com/2023/Webinar/YIR2022_Non-TargetedLung_Apr13.pdf#page=88
  ...bind(pearls50, "disease-free-survival", ["pembrolizumab"], [], "placebo", "PD-L1 IHC 22C3 pharmDx (TPS)")(["keynote-091-dfs-hr-tps-50-2022"]),
  ...bind(pearls, "adverse-event", ["pembrolizumab"], [], "placebo")(["keynote-091-grade-3-ae-2022"]),
  ...bind(anvil, "disease-free-survival", ["nivolumab"], [], "observation")(["anvil-dfs-hr-itt-2026"]),
  // EA5142 (ANVIL) central testing: https://pmc.ncbi.nlm.nih.gov/articles/PMC13227333/
  ...bind(anvil50, "disease-free-survival", ["nivolumab"], [], "observation", "Dako PD-L1 IHC 28-8 (tumour cells)")(["anvil-dfs-hr-pdl1-50-2026"]),

  ...bind(cm816, "adverse-event", ["nivolumab"], [], "active")(["checkmate-816-grade-3-4-trae-2022"]),
  ...bind(cm816, "event-free-survival", ["nivolumab"], [], "active")(["checkmate-816-efs-hr-2022", "checkmate-816-efs-median-2022"]),
  ...bind(cm816, "pathologic-complete-response", ["nivolumab"], [], "active")(["checkmate-816-pcr-2022"]),
  ...bind(cm816, "overall-survival", ["nivolumab"], [], "active")(["checkmate-816-os-hr-interim-2022", "checkmate-816-os-hr-final-2025", "checkmate-816-os-5y-2025"]),
  ...bind(cm816, "overall-survival", ["nivolumab"], [], "none")(["checkmate-816-os-5y-by-pcr-nivolumab-arm-2025"]),
  ...bind(kn671, "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-671-efs-hr-itt-2023", "keynote-671-efs-hr-itt-2024", "keynote-671-efs-hr-itt-2026", "keynote-671-efs-5y-itt-2026"]),
  ...bind(kn671, "overall-survival", ["pembrolizumab"], [], "placebo")(["keynote-671-os-hr-itt-2024", "keynote-671-os-36m-itt-2024", "keynote-671-os-hr-itt-2026", "keynote-671-os-5y-itt-2026"]),
  ...bind(kn671, "adverse-event", ["pembrolizumab"], [], "placebo")(["keynote-671-grade-3-5-trae-2024"]),
  // The EGFR/ALK exclusions apply to efficacy. The safety report does not specify a driver restriction.
  ...bind({ ...NEO, lungStage: aegean.lungStage, stagingEdition: aegean.stagingEdition }, "adverse-event", ["durvalumab"], [], "placebo")(["aegean-max-grade-3-4-ae-2023"]),
  ...bind(aegean, "event-free-survival", ["durvalumab"], [], "placebo")(["aegean-efs-hr-mitt-2023", "aegean-efs-hr-mitt-2026"]),
  ...bind(aegean, "overall-survival", ["durvalumab"], [], "placebo")(["aegean-os-hr-mitt-2026"]),

  ...cisplatin(lace)(["lace-os-hr-all"]),
  ...cisplatin(laceStage(["IA"]))(["lace-os-hr-stage-ia"]),
  ...cisplatin(laceStage(["IB"]))(["lace-os-hr-stage-ib"]),
  ...cisplatin(laceStage(["II"]))(["lace-os-hr-stage-ii"]),
  ...cisplatin(laceStage(["IIIA", "IIIB"]))(["lace-os-hr-stage-iii"]),
];
