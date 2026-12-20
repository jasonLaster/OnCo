import batch from "../paper-results-fulltext-pool573-breast-2026-12-19.json";
import { definePool, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const early = "breast-survivorship";
const advanced = "metastatic-tnbc";
const additions = {
  [early]: {
    cohorts: [
      { id: "p573-37146605-all", trial: "i-spy-2", description: "I-SPY2 evaluable HER2-negative biomarker cohort", n: 283 },
      { id: "p573-37597579-all", description: "TBCRC-030 matched response sample", n: 38 },
      { id: "p573-37597579-rec", description: "TBCRC-030 separate recurrence sample", n: 16 },
      { id: "p573-32579551-all", description: "Hamy surgical cohort after neoadjuvant chemotherapy", n: 717 },
    ], claims: [], bindings: [], defeaters: [],
  },
  [advanced]: {
    cohorts: [
      { id: "p573-41033284-all", description: "Morganti metastatic breast cancer cohort treated with sacituzumab govitecan", n: 184 },
      { id: "p573-41033284-dna", description: "HER2-negative subset with plasma available", n: 74, containedIn: "p573-41033284-all" },
    ], claims: [], bindings: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const neo = { cancer: "breast-cancer", phase: ["neoadjuvant"] } as const;
const post = { cancer: "breast-cancer", phase: ["post-neoadjuvant"] } as const;
const metastatic = { cancer: "breast-cancer", clinicalStage: ["IV"] } as const;
const observation = (id: string) => ({ kind: "observation", id } as const);
const designs = {
  spy: { slice: early, population: { ...neo, receptorStatus: ["triple-negative", "hr-positive-her2-negative"] }, intervention: [observation("breast-cancer-subtype")], comparatorKind: "none" },
  clearance: { slice: early, population: { ...neo, receptorStatus: ["triple-negative"] }, intervention: [observation("early-ctdna-clearance")], comparator: [observation("persistent-ctdna")], comparatorKind: "observation" },
  tb: { slice: early, population: { ...neo, receptorStatus: ["triple-negative"] }, intervention: [observation("serial-ctdna-testing")], comparatorKind: "none" },
  rcb: { slice: early, population: post, intervention: [observation("residual-cancer-burden")], comparatorKind: "none" },
  sg: { slice: advanced, population: metastatic, intervention: ["sacituzumab-govitecan"], comparatorKind: "none" },
} as const satisfies Record<string, PoolDesign>;
const spy = "The study selected patients with available specimens. Blood test groups formed during treatment. Follow-up began at consent and the study did not test treatment decisions based on the assay.";
const tb = "Researchers selected responders and matched non-responders with complete samples. These rates may differ in an unselected population.";
const sg = "This retrospective study had no control arm. Patients had different prior treatments.";
const hamy = "The researchers reviewed surgical specimens retrospectively. Treatment and tumour characteristics varied. The adjusted interaction test did not establish that the association varied by subtype.";
const readings: PoolReading<keyof typeof designs, string>[] = [
  ["37146605-pcr", "spy", "pathologic-complete-response", spy, "In I-SPY2, after chemotherapy for high-risk early breast cancer, 21 of 145 patients with hormone receptor-positive, HER2-negative disease and 32 of 138 with triple-negative disease had a complete response at surgery."],
  ["37146605-early-pcr", "clearance", "pathologic-complete-response", spy, "In I-SPY2, patients with early triple-negative breast cancer whose tumour DNA cleared early during chemotherapy had an odds ratio for complete response at surgery of 13.06 (95% confidence interval 3.54 to 57.95) compared with patients whose blood tests stayed positive."],
  ["37597579-w0", "tb", "ctdna-detection", tb, "In the matched TBCRC-030 group with triple-negative breast cancer, tumour DNA was detectable in blood in 38 of 38 patients before preoperative chemotherapy."],
  ["37597579-w3", "tb", "ctdna-detection", tb, "In the matched TBCRC-030 group with triple-negative breast cancer, tumour DNA was detectable in blood in 30 of 38 patients at week three of preoperative chemotherapy."],
  ["37597579-w12", "tb", "ctdna-detection", tb, "In the matched TBCRC-030 group with triple-negative breast cancer, tumour DNA was detectable in blood in 21 of 38 patients at week twelve of preoperative chemotherapy."],
  ["37597579-clearance", "tb", "ctdna-detection", tb, "In TBCRC-030, tumour DNA became undetectable by week twelve of preoperative chemotherapy for triple-negative breast cancer in 10 of 11 patients with residual cancer burden class 0, 3 of 8 with class 1, 4 of 15 with class 2 and 0 of 4 with class 3."],
  ["37597579-recurrence", "tb", "ctdna-detection", "This separate sample was selected by recurrence history. Some patients lacked a blood sample.", "In the TBCRC-030 recurrence analysis of triple-negative breast cancer, 5 of 6 patients with known recurrence and available blood samples had detectable tumour DNA at week twelve of preoperative chemotherapy."],
  ["37597579-no-recurrence", "tb", "ctdna-detection", "This separate sample was selected by recurrence history. Some patients lacked a blood sample.", "In the TBCRC-030 recurrence analysis of triple-negative breast cancer, 2 of 7 patients without known recurrence and with available blood samples had detectable tumour DNA at week twelve of preoperative chemotherapy."],
  ["32579551-rfs-eight", "rcb", "recurrence-free-survival", hamy, "In Hamy’s breast cancer cohort after preoperative chemotherapy, relapse-free survival at eight years from surgery was 89.9% with complete response, 89.0% with minimal residual cancer, 67.8% with moderate burden and 52.7% with extensive burden."],
];

const receptor = { tn: "triple-negative", tnbc: "triple-negative", hr: "hr-positive-her2-negative", luminal: "hr-positive-her2-negative", her: "her2-positive", her2: "her2-positive" } as const;
const subtype = (key: string) => receptor[key as keyof typeof receptor];
for (const r of batch["37146605"]) {
  if (r.measure !== "hazard-ratio" || !r.confidenceInterval) continue;
  const type = subtype(r.id.split("-")[1]);
  const extensive = r.id.endsWith("-rcb");
  const { lower, upper } = r.confidenceInterval;
  readings.push([r.id, {
    slice: early, population: { ...post, receptorStatus: [type], pathologicResponse: extensive ? ["rcb-ii", "rcb-iii"] : ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"] },
    intervention: [observation("ctdna-detected")], comparator: [observation("ctdna-undetected")], comparatorKind: "observation",
  }, "distant-disease-free-survival", spy,
  `In I-SPY2, among patients with early ${type === "triple-negative" ? type : "hormone receptor-positive, HER2-negative"} breast cancer and ${extensive ? "moderate or extensive" : "any"} residual cancer after chemotherapy, the hazard ratio for distant recurrence or death was ${r.estimate} (95% confidence interval ${lower} to ${upper}) for detectable versus undetectable tumour DNA before surgery.`]);
}
for (const r of batch["41033284"]) {
  if (r.endpoint !== "Overall survival") continue;
  if (r.groups) {
    const g = r.groups[0];
    readings.push([r.id, { ...designs.sg, population: r.subgroup ? { ...metastatic, receptorStatus: [subtype(r.id.split("-")[2])] } : metastatic }, "overall-survival", sg,
      `In Morganti’s metastatic breast cancer cohort, median survival from starting sacituzumab govitecan was ${g.median} months (95% confidence interval ${g.confidenceInterval.lower} to ${g.confidenceInterval.upper}) among ${g.n} patients${r.subgroup ? " with " + g.group + " disease" : " overall"}.`]);
  } else if (r.confidenceInterval && r.group) {
    const { lower, upper } = r.confidenceInterval;
    readings.push([r.id, {
      slice: advanced, population: { ...metastatic, receptorStatus: ["triple-negative", "hr-positive-her2-negative"] },
      intervention: [observation("dnadx-" + r.group.toLowerCase())], comparator: [observation("dnadx-tf-low")], comparatorKind: "observation",
    }, "overall-survival", sg + " This exploratory subset had blood tests at different times before treatment. Some patients received intervening therapy.",
    `In Morganti’s HER2-negative metastatic breast cancer cohort treated with sacituzumab govitecan, the ${r.adjustment === "adjusted" ? "subtype-adjusted" : "unadjusted"} hazard ratio for death was ${r.estimate} (95% confidence interval ${lower} to ${upper}) for the ${r.group} blood profile versus low tumour fraction.`]);
  }
}
for (const r of batch["32579551"]) {
  if (!r.group || r.group === "others" || !r.confidenceInterval) continue;
  const key = r.id.split("-")[2];
  const survival = r.endpoint === "Overall survival";
  const { lower, upper } = r.confidenceInterval;
  readings.push([r.id, {
    slice: early, population: key === "all" ? post : { ...post, receptorStatus: [subtype(key)] },
    intervention: [observation(r.group.toLowerCase())], comparator: [observation("pathologic-complete-response")], comparatorKind: "observation",
  }, survival ? "overall-survival" : "recurrence-free-survival", hamy,
  `In Hamy’s ${r.subgroup ? r.subgroup.definition + " " : ""}breast cancer cohort after preoperative chemotherapy, the ${r.adjustment} hazard ratio for ${survival ? "death" : "relapse or death"} from surgery was ${r.estimate} (95% confidence interval ${lower} to ${upper}) for residual cancer burden class ${r.group.slice(4)} versus complete response.`]);
}
export const pool573 = definePool({
  pool: 573, results: batch, additions, designs, readings,
  rules: {
    kind: () => "rate",
    inference: r => r.kind === "relative-effect" ? "prognostic-association" : "observational-rate",
    uncontrolled: { when: () => true, note: "The comparison was observational." },
  },
});
