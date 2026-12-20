import batch from "../paper-results-fulltext-pool592-breast-2026-12-19.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const slice = "tnbc-residual";
const additions = {
  [slice]: {
    cohorts: [
      { id: "neo-real-til", description: "Neo-Real with pretreatment stromal lymphocyte scores", n: 248, containedIn: "neo-real-all" },
      { id: "neo-real-dual", description: "High lymphocyte score and high Ki-67", n: 27, containedIn: "neo-real-til" },
      { id: "neo-real-til-pcr", description: "Complete response at surgery", n: 148, containedIn: ["neo-real-til", "neo-real-pcr"] },
      { id: "neo-real-residual", description: "Residual invasive disease at surgery", n: 80, containedIn: "neo-real-til" },
      { id: "yan-all", description: "Yan liver biopsy cohort", n: 542 },
      { id: "yan-pairs", description: "Paired receptor tests", n: 453, containedIn: "yan-all" },
      { id: "yan-hr", description: "Hormone receptor-positive, HER2-negative liver metastases", n: 321, containedIn: "yan-all" },
      { id: "yan-tn", description: "Triple-negative liver metastases", n: 90, containedIn: "yan-all" },
      { id: "marra-all", description: "Marra prospective breast cancer cohort", n: 20 },
      { id: "marra-trackable", description: "Trackable tumour mutations", n: 18, containedIn: "marra-all" },
      { id: "marra-longitudinal", description: "Longitudinal samples in the abstract", n: 13, containedIn: "marra-trackable" },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const chemo = { kind: "strategy", id: "chemotherapy" } as const;
const base = { slice, comparator: [], comparatorKind: "none" } as const;
const early = { cancer: "breast-cancer", clinicalStage: ["II", "III"], phase: ["neoadjuvant"] } as const;
const neo = { ...base, population: { ...early, receptorStatus: ["triple-negative"] }, intervention: ["pembrolizumab", chemo] } as const;
const liver = { ...base, population: { cancer: "breast-cancer", clinicalStage: ["IV"] }, intervention: [] } as const;
const designs = {
  neo, liver,
  hr: { ...liver, population: { ...liver.population, receptorStatus: ["hr-positive-her2-negative"] } },
  tn: { ...liver, population: { ...liver.population, receptorStatus: ["triple-negative"] } },
  marra: { ...base, population: early, intervention: [chemo] },
} as const;
const pcr = "pathologic-complete-response";
const neoLead = "In Neo-Real, people with early triple-negative breast cancer received pembrolizumab and chemotherapy before surgery.";
const marraLead = "In Marra’s node-positive breast cancer cohort treated with chemotherapy before surgery,";
const limits = {
  neo: "Only a subset had baseline lymphocyte scores. Everyone received pembrolizumab, so the study cannot isolate its contribution.",
  ki: "The Methods and the regression table disagree on the Ki-67 threshold.",
  efs: "Response groups formed after treatment. Few events occurred and the starting point for survival is unclear.",
  liver: "Only patients who had liver biopsies entered this retrospective study. Differences between groups could affect survival.",
  marra: "This small cohort included several breast cancer subtypes and treatment regimens.",
};
export const pool592 = definePool({
  pool: 592, results: batch, additions, designs, limits,
  rules: {
    kind: () => "rate",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: () => true, note: "There was no randomised comparison." },
  },
  readings: [
    ["43099099-pcr", "neo", pcr, "neo", `${neoLead} Complete response rates at surgery were 59% (95% CI 51 to 66.7%), 65.6% (46.8 to 81.4%) and 91.4% (77 to 98.2%) for stromal lymphocyte scores below 30%, 30% to 49% and at least 50%, respectively.`],
    ...batch["43099099"].filter(r => r.kind === "relative-effect").map(r => {
      const marker = r.id.includes("-ki-") ? "high versus low Ki-67 as labelled in the table" :
        r.id.includes("continuous") ? "each ten percentage point rise in stromal lymphocytes" :
        r.id.includes("mid") ? "intermediate versus low stromal lymphocyte scores" : "high versus low stromal lymphocyte scores";
      const model = r.id.endsWith("firth") ? "Firth-adjusted" : r.adjustment;
      return [r.id, "neo", pcr, r.id.includes("-ki-") ? "ki" : "neo",
        `${neoLead} The ${model} odds ratio for complete response at surgery for ${marker} was ${r.estimate} (95% CI ${r.confidenceInterval!.lower} to ${r.confidenceInterval!.upper}).`] as const;
    }),
    ["43099099-dual", "neo", pcr, "neo", `${neoLead} Among those with high stromal lymphocytes and high Ki-67, 26 of 27 had a complete response at surgery.`],
    ["43099099-efs-pcr", "neo", "event-free-survival", "efs", `${neoLead} Among 148 people with a complete response, two-year event-free survival was 97.0%, 95.2% and 93.2% across low, intermediate and high baseline lymphocyte groups.`],
    ["43099099-efs-residual", "neo", "event-free-survival", "efs", `${neoLead} Among 80 people with residual disease, two-year event-free survival was 73.3%, 90.0% and 100% across low, intermediate and high baseline lymphocyte groups.`],
    ["40773118-os-all", "liver", "overall-survival", "liver", "In Yan’s breast cancer cohort, median survival from diagnosis was 58 months for 321 people with hormone receptor-positive, HER2-negative liver metastases, 70 months for 131 with HER2-positive disease and 26 months for 90 with triple-negative disease."],
    ["40773118-os-er", "hr", "overall-survival", "liver", "Among 321 people in Yan’s breast cancer cohort with hormone receptor-positive, HER2-negative liver metastases, median survival from diagnosis was 38 months with negative oestrogen and positive progesterone receptors, 28 months with low oestrogen receptor expression and 61 months with high expression."],
    ["40773118-os-hr", "hr", "overall-survival", "liver", "In Yan’s breast cancer cohort with hormone receptor-positive liver metastases, median survival from diagnosis was 61 months for 89 people with HER2-zero disease and 58 months for 232 with HER2-low disease."],
    ["40773118-os-tn", "tn", "overall-survival", "liver", "In Yan’s breast cancer cohort with triple-negative liver metastases, median survival from diagnosis was 30 months for 39 people with HER2-zero disease and 23 months for 51 with HER2-low disease."],
    ["41781399-pcr", "marra", pcr, "marra", `${marraLead} 6 of 20 people had a complete pathological response at surgery.`],
    ["41781399-seq", "marra", "ctdna-detection", "marra", `${marraLead} targeted sequencing detected tumour mutations in baseline plasma from 14 of 18 people tested.`],
    ["41781399-ddpcr", "marra", "ctdna-detection", "marra", `${marraLead} droplet digital PCR detected circulating tumour DNA before treatment in 15 of 18 people tested.`],
    ["41781399-relapse", "marra", "distant-metastasis", "marra", `${marraLead} 5 of 20 people had a distant relapse during a median follow-up of 89 months.`],
    ["41781399-baseline-relapse", "marra", "distant-metastasis", "marra", `${marraLead} 5 of 15 people with detectable circulating tumour DNA before treatment had a distant relapse. None with an undetectable baseline result had a distant relapse.`],
  ],
});
