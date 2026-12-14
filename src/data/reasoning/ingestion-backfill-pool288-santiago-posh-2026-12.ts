import batch from "../paper-results-fulltext-pool288-santiago-posh-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// PMC6974378 JATS SHA-256 cdc853b24e009f2e5ae31950bcedebe827a1d20cf5ee75c775d828be87f5c35c
// PMC5805863 JATS SHA-256 430bd2288512fe1bdbe5d33b5aa8c98cc5e4a6a12aed272518e88b4024c7097a
// mmc1.pdf SHA-256 4559eb7eb3b2baabc68804c35eade0c745938cfe3d03783bf7893d2a91d948b0
// Appendix Figure 7 (mmc1.pdf, printed page 17) reports the proportional-hazards tests of the multivariable analyses
// for BRCA status: met for the analysis population (panels A to D and G), not met for the triple-negative population
// (E, F, H, I). The rows carry that as `hazards`, and every ratio printed for 2, 5 or 10 years carries `effectTime`.
// Univariable rows and covariate rows are not named by the figure and carry no status. The appendix analysis plan
// reports a failed test for oestrogen receptor status without naming a population, so those rows carry the time only.
// Santiago counts registered tumours across sites. No treatment situation describes that denominator.
// POSH baseline characteristics and individual adjustment terms stay at paper level. The principal
// adjusted comparison is already wired as mst-posh. These readings describe prognosis in that cohort.
const posh: PoolDesign = {
  slice: "mastectomy-type",
  population: { cancer: "breast-cancer", ageBand: ["under-70"] },
  intervention: [], comparator: [], comparatorKind: "none",
  regimen: "Inherited BRCA variant carriers versus noncarriers diagnosed by age forty",
};
const triple: PoolDesign = {
  ...posh, population: { ...posh.population, receptorStatus: ["triple-negative"] },
};

export const pool288 = definePool({
  pool: 288, results: batch, prefix: "p288-posh-",
  additions: {
    "mastectomy-type": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        { id: "p288-posh-eligible", description: "Eligible women recruited to POSH", n: 3021 },
        { id: "p288-posh-presentation", containedIn: "mst-posh", description: "Patients with mode of presentation recorded", n: 2721 },
        { id: "p288-posh-referred", containedIn: "mst-posh", description: "Clinical genetics referral and BRCA testing", n: 388 },
        { id: "p288-posh-carriers", containedIn: "mst-posh", description: "Carriers of pathogenic BRCA variants", n: 338 },
        { id: "p288-posh-deaths", containedIn: "mst-posh", description: "Deaths recorded over follow-up", n: 678 },
        { id: "p288-posh-one", containedIn: "mst-posh", description: "BRCA1 carriers and noncarriers of either gene", n: 2596 },
        { id: "p288-posh-two", containedIn: "mst-posh", description: "BRCA2 carriers and noncarriers of either gene", n: 2532 },
        { id: "p288-posh-tn", containedIn: "mst-posh", description: "Prespecified triple-negative subgroup, including unknown progesterone receptor status", n: 558 },
        // Appendix Table 5 disagrees internally on total size in the mastectomy exclusion column.
        { id: "p288-posh-bm", containedIn: "p288-posh-tn", description: "Excluding bilateral mastectomy in the first year after diagnosis" },
        { id: "p288-posh-new", containedIn: "p288-posh-tn", description: "Excluding new primary breast or ovarian cancer", n: 521 },
      ],
    },
  },
  designs: { posh, triple },
  limits: {
    cohort: "These estimates describe women diagnosed by age forty. Treatment followed local practice. Carrier status cannot establish which operation improves survival.",
    subgroup: "The triple-negative subgroup was planned. The association changed over time, and the study did not establish a difference between tumour subtypes.",
    surgery: "The authors excluded women based on surgery after diagnosis in a later analysis. The remaining groups compare carrier status and cannot establish an effect of surgery.",
    second: "Excluding women based on later cancers can change who remains in each group. The estimate is imprecise.",
    complete: "These checks used complete records from the same cohort. Missing information can change which patients contribute to the estimates.",
  },
  readings: [
    ["all-os-2", "posh", "overall-survival", "cohort", "In POSH, estimated survival two years after diagnosis was 97% for carriers and 96.6% for noncarriers."],
    ["all-os-5", "posh", "overall-survival", "cohort", "In POSH, estimated five-year survival was 83.8% for carriers and 85% for noncarriers."],
    ["all-os-10", "posh", "overall-survival", "cohort", "In POSH, estimated ten-year survival was 73.4% for carriers and 70.1% for noncarriers."],
    ["tn-os-2", "triple", "overall-survival", "subgroup", "In triple-negative disease, POSH estimated two-year survival at 95% for carriers and 91% for noncarriers."],
    ["tn-os-5", "triple", "overall-survival", "subgroup", "In triple-negative disease, POSH estimated five-year survival at 81% for carriers and 74% for noncarriers."],
    ["tn-os-10", "triple", "overall-survival", "subgroup", "In triple-negative disease, POSH estimated ten-year survival at 72% for carriers and 69% for noncarriers."],
    ["tn-os-2-hr", "triple", "overall-survival", "subgroup", "In the triple-negative subgroup, carriers had a lower estimated hazard of death at two years. The adjusted hazard ratio was 0.59 with a confidence interval of 0.35 to 0.99."],
    ["tn-os-5-hr", "triple", "overall-survival", "subgroup", "At five years the adjusted comparison in triple-negative disease was inconclusive. The hazard ratio was 1.13 with a confidence interval of 0.70 to 1.84."],
    ["tn-os-10-hr", "triple", "overall-survival", "subgroup", "At ten years the adjusted comparison in triple-negative disease was inconclusive. The hazard ratio was 2.12 with a confidence interval of 0.82 to 5.49."],
    ["bm-os-2-hr", "triple", "overall-survival", "surgery", "After excluding early bilateral mastectomy, the two-year hazard ratio for death in carriers versus noncarriers was 0.52 in triple-negative disease."],
    ["bm-os-5-hr", "triple", "overall-survival", "surgery", "After excluding early bilateral mastectomy, POSH found no clear difference by carrier status at five years in triple-negative disease."],
    ["new-os-10-hr", "triple", "overall-survival", "second", "After excluding new breast or ovarian cancers, POSH found no clear difference by carrier status at ten years in triple-negative disease."],
    ["cc-all-os-mva", "posh", "overall-survival", "complete", "In the complete-case analysis, overall survival did not clearly differ by carrier status. The adjusted hazard ratio was 0.87."],
    ["cc-all-ddfs-mva", "posh", "distant-disease-free-survival", "complete", "In the complete-case analysis, time to first distant disease did not clearly differ by carrier status. The adjusted hazard ratio was 0.91."],
    ["cc-all-draw-mva", "posh", "overall-survival", "complete", "Accounting for time to the blood draw in the complete-case analysis gave a hazard ratio for death of 0.89, with no clear difference by carrier status."],
  ],
  rules: {
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    applicability(row, { limit }) {
      const notes: Record<string, string> = {};
      if (row.analysis === "post-hoc") notes.analysis = limit;
      if (row.subgroup && !row.subgroup.prespecified) notes.subgroup = limit;
      if (row.kind === "relative-effect" && row.effectTime) notes["time-specific"] = "POSH reported this comparison separately at two, five and ten years. This ratio describes one of those times.";
      return notes;
    },
  },
});
