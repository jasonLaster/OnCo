import batch from "../paper-results-fulltext-pool608-breast-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const slice = "tnbc-residual";
const neo = { slice, population: { cancer: "breast-cancer", phase: ["neoadjuvant"] }, intervention: [{ kind: "strategy", id: "chemotherapy" }], comparator: [], comparatorKind: "none" } as const;
const tnbc = { ...neo, population: { ...neo.population, receptorStatus: ["triple-negative"] } } as const;
const post = { slice, population: { cancer: "breast-cancer", phase: ["post-neoadjuvant"] }, intervention: [], comparator: [] } as const;
const residual = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"] as const;
const designs = {
  neo: tnbc, tnbc, all: neo,
  luminal: { ...neo, population: { ...neo.population, receptorStatus: ["hr-positive-her2-negative"] } },
  her2: { ...neo, population: { ...neo.population, receptorStatus: ["her2-positive"] } },
  post: { ...post, population: { ...post.population, receptorStatus: ["triple-negative"] } },
  res: { ...post, population: { ...post.population, receptorStatus: ["triple-negative"], pathologicResponse: residual } },
  paired: { ...post, population: { ...post.population, pathologicResponse: residual } },
} as const satisfies Record<string, PoolDesign>;
const additions = { [slice]: { cohorts: [
  {
    "id": "p608-ny",
    "n": 809,
    "description": "Nyqvist-Streng, Swedish triple-negative breast cancer cohort after neoadjuvant chemotherapy"
  },
  {
    "id": "p608-rd",
    "n": 755,
    "description": "Nyqvist-Streng, residual disease with paired Ki67 measurements",
    "containedIn": "p608-ny"
  },
  {
    "id": "p608-nl",
    "n": 4494,
    "description": "Claassens, Dutch women with triple-negative breast cancer treated before surgery"
  },
  {
    "id": "p608-dcis",
    "n": 442,
    "description": "Claassens, ductal carcinoma in situ on initial biopsy",
    "containedIn": "p608-nl"
  },
  {
    "id": "p608-se",
    "n": 2494,
    "description": "Toli, invasive breast cancer treated before surgery in Sweden"
  },
  {
    "id": "p608-se-rd",
    "n": 1826,
    "description": "Toli, residual breast cancer after chemotherapy",
    "containedIn": "p608-se"
  },
  {
    "id": "p608-it",
    "n": 221,
    "description": "Toli, independent Italian triple-negative breast cancer cohort"
  },
  {
    "id": "p608-kr",
    "n": 1063,
    "description": "Sung, breast cancer treated with chemotherapy before surgery in Korea"
  },
  {
    "id": "p608-pair",
    "n": 670,
    "description": "Sung, paired samples with residual disease",
    "containedIn": "p608-kr"
  },
  {
    "id": "p608-pos",
    "n": 423,
    "description": "Sung, hormone receptor-positive paired samples",
    "containedIn": "p608-pair"
  },
  {
    "id": "p608-neg",
    "n": 247,
    "description": "Sung, hormone receptor-negative paired samples",
    "containedIn": "p608-pair"
  }
], bindings: [], claims: [], defeaters: [] } } as const satisfies SliceAdditions;
const limits = {
  registry: "The registry included a selected group with surgical outcomes. Regimens varied.",
  ki: "The comparison excludes rising Ki67. Residual disease burden may explain the association and some scores were missing.",
  component: "This response concerns only the in situ component seen on biopsy. Invasive cancer could remain.",
  marker: "The investigators divided tumours at the subtype median. Baseline Ki-67 was missing for some patients.",
  cut: "The researchers chose thresholds using survival outcomes. These comparisons cannot establish equivalent survival or guide treatment omission.",
  sung: "This single-centre review included different regimens. Only patients with residual disease could contribute paired samples.",
};
export const pool608 = definePool({
  pool: 608, results: batch, designs, additions, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: () => true, note: "The study had no randomised comparison." },
  },
  readings: [
    ["39799529-incomplete", "neo", "treatment-discontinuation", "registry", "In the Nyqvist-Streng Swedish triple-negative breast cancer cohort, 272 of 809 patients did not complete chemotherapy as planned during treatment before surgery."],
    ["39799529-toxicity", "neo", "treatment-discontinuation", "registry", "In the Nyqvist-Streng Swedish triple-negative breast cancer cohort, 201 of 809 patients stopped chemotherapy because of side effects during treatment before surgery."],
    ["39799529-hospital", "neo", "adverse-event", "registry", "In the Nyqvist-Streng Swedish triple-negative breast cancer cohort, 146 of 809 patients needed inpatient care for complications during treatment before surgery."],
    ["39799529-dss-five", "res", "disease-specific-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, five-year disease-specific survival from diagnosis was 78% among 567 patients with unchanged Ki67 category and 89% among 181 with a decrease."],
    ["39799529-dss-11", "res", "disease-specific-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, the unadjusted hazard ratio for disease-specific survival from diagnosis was 2.86 (95% CI 1.49 to 5.49) for unchanged versus decreased Ki67 category."],
    ["39799529-dss-22", "res", "disease-specific-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, the adjusted hazard ratio for disease-specific survival from diagnosis was 1.86 (95% CI 0.78 to 4.45) for unchanged versus decreased Ki67 category."],
    ["39799529-os-five", "res", "overall-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, five-year overall survival from diagnosis was 66% among 567 patients with unchanged Ki67 category and 87% among 181 with a decrease."],
    ["39799529-os-11", "res", "overall-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, the unadjusted hazard ratio for overall survival from diagnosis was 3.26 (95% CI 1.85 to 5.76) for unchanged versus decreased Ki67 category."],
    ["39799529-os-22", "res", "overall-survival", "ki", "In the Nyqvist-Streng cohort with residual triple-negative breast cancer after preoperative chemotherapy, the adjusted hazard ratio for overall survival from diagnosis was 1.90 (95% CI 0.93 to 3.86) for unchanged versus decreased Ki67 category."],
    ["39983436-clearance", "neo", "pathologic-complete-response", "component", "In the Claassens Dutch triple-negative breast cancer cohort, 237 of 442 women with ductal carcinoma in situ at biopsy had a pathological complete response of the in situ component after chemotherapy before surgery."],
    ["40980814-luminal-response", "luminal", "pathologic-complete-response", "marker", "In the Toli cohort of 1091 patients with ER-positive HER2-negative breast cancer, pathological complete response after preoperative chemotherapy was 13.1% with high and 4.4% with low baseline Ki-67."],
    ["40980814-tnbc-response", "tnbc", "pathologic-complete-response", "marker", "In the Toli cohort of 543 patients with triple-negative breast cancer, pathological complete response after preoperative chemotherapy was 40.1% with high and 29.2% with low baseline Ki-67."],
    ["40980814-her2-response", "her2", "pathologic-complete-response", "marker", "In the Toli cohort of 820 patients with HER2-positive breast cancer, pathological complete response after preoperative chemotherapy was 51.7% with high and 39.7% with low baseline Ki-67."],
    ["40980814-five-year", "post", "overall-survival", "cut", "In the Toli triple-negative breast cancer cohort after preoperative chemotherapy, five-year overall survival from surgery was 77.9% (95% CI 67.4 to 90.1) with residual disease and at least a 48% decrease in Ki-67 versus 89.6% (95% CI 85.0 to 94.3) with a pathological complete response."],
    ["40980814-derivation", "res", "overall-survival", "cut", "In the Toli derivation cohort of 279 patients with residual triple-negative breast cancer after preoperative chemotherapy, the comparison of overall survival from surgery across Ki-67 change groups gave P < 0.0001."],
    ["40980814-validation", "res", "overall-survival", "cut", "In the Toli validation cohort of 221 patients with residual triple-negative breast cancer after preoperative chemotherapy, the comparison of overall survival from surgery across Ki-67 change groups gave P = 0.00073."],
    ["40968607-pcr", "all", "pathologic-complete-response", "sung", "In the Sung breast cancer cohort, 393 of 1,063 patients had a pathological complete response after chemotherapy before surgery."],
    ["40968607-dfs-13-2", "paired", "disease-free-survival", "sung", "In the Sung analysis of 670 patients with residual breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 1.535 (95% CI 1.054 to 2.234), unadjusted."],
    ["40968607-dfs-13-5", "paired", "disease-free-survival", "sung", "In the Sung analysis of 670 patients with residual breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 1.618 (95% CI 1.105 to 2.370), adjusted for pretreatment variables."],
    ["40968607-dfs-23-2", "paired", "disease-free-survival", "sung", "In the Sung analysis of 423 patients with residual hormone receptor-positive breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 2.021 (95% CI 1.273 to 3.208), unadjusted."],
    ["40968607-dfs-23-5", "paired", "disease-free-survival", "sung", "In the Sung analysis of 423 patients with residual hormone receptor-positive breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 1.881 (95% CI 1.185 to 2.988), adjusted for pretreatment variables."],
    ["40968607-dfs-33-5", "paired", "disease-free-survival", "sung", "In the Sung analysis of 670 patients with residual breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 1.683 (95% CI 1.146 to 2.472), adjusted for postoperative variables."],
    ["40968607-dfs-44-2", "paired", "disease-free-survival", "sung", "In the Sung analysis of 410 patients with residual hormone receptor-positive breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 2.051 (95% CI 1.256 to 3.348), unadjusted."],
    ["40968607-dfs-44-5", "paired", "disease-free-survival", "sung", "In the Sung analysis of 410 patients with residual hormone receptor-positive breast cancer, the disease-free survival hazard ratio from the start of preoperative chemotherapy for discordant versus concordant HER2 status was 2.135 (95% CI 1.338 to 3.409), adjusted for postoperative variables."],
    ["40968607-curves-pair", "paired", "disease-free-survival", "sung", "In the Sung cohort of 670 patients with residual breast cancer, the comparison of disease-free survival from the start of preoperative chemotherapy by HER2 concordance gave P = 0.024."],
    ["40968607-curves-pos", "paired", "disease-free-survival", "sung", "In the Sung cohort of 423 patients with residual hormone receptor-positive breast cancer, the comparison of disease-free survival from the start of preoperative chemotherapy by HER2 concordance gave P = 0.002."],
    ["40968607-curves-neg", "paired", "disease-free-survival", "sung", "In the Sung cohort of 247 patients with residual hormone receptor-negative breast cancer, the comparison of disease-free survival from the start of preoperative chemotherapy by HER2 concordance gave P = 0.807."],
  ],
});
