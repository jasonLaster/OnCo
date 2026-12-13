import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool137-gi-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the JATS bytes before parsing. NCBI PMC efetch for Moffitt,
// Europe PMC fullTextXML for Shumba, Qi and Yeh.
// PMC4912058  82d600a4c7311eff0a77201b778a30df6c29ff816a907dde5f4aac4aac50fa8b
// PMC10237221 ac0bc4e3521a4620679bfa9e47960628a1f3d18956cde0766a1e0e550152ba05
// PMC10501225 d8f7f89ac4f172711febc64533594b8ba95fff79f4ce626ef4aa7d929e782951
// PMC13320200 4e052e23c26c43d42fec9e0001201add128489e6a756aad9506a84ac65fdb6c2

const additions: Record<string, SliceAddition> = {
  "pancreatic-first": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p137-mof-tumour", description: "Resected pancreatic cancers in the UNC survival analysis by tumour expression subtype." },
      { id: "p137-mof-basal", containedIn: "p137-mof-tumour", description: "Basal-like tumours in the adjuvant treatment analysis." },
      { id: "p137-mof-classical", containedIn: "p137-mof-tumour", description: "Classical tumours in the adjuvant treatment analysis." },
      { id: "p137-mof-stroma", overlapsWith: ["p137-mof-tumour"], description: "Resected pancreatic cancers in the UNC analysis by stromal expression subtype." },
      { id: "p137-yeh", n: 615, description: "Patients at two Taiwanese hospitals with pancreatic ductal adenocarcinoma, pretreatment CA19-9 and survival data." },
    ],
  },
  "oesophageal-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p137-zm", n: 222, description: "Histologically confirmed oesophageal cancers at University Teaching Hospital in Lusaka from 2015 to 2017." },
      { id: "p137-zm-treatment", containedIn: "p137-zm", description: "Patients with a treatment modality in Table 1. The authors do not state the denominator for those rows." },
      { id: "p137-zm-hist", containedIn: "p137-zm", description: "Patients with squamous cell carcinoma or adenocarcinoma in the survival comparison." },
      { id: "p137-zm-model", containedIn: "p137-zm", description: "Patients with data for the multivariable Cox model. The authors excluded missing data from comparisons." },
    ],
  },
  "colon-adjuvant": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [{ id: "p137-qi-crc", n: 67, description: "Patients with colorectal adenocarcinoma in Qi’s analysis. Each detection rate uses the plasma samples available at that stage and visit." }],
  },
  "gastric-gej-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [{ id: "p137-qi-gastric", n: 18, description: "Patients with gastric adenocarcinoma in Qi’s analysis of circulating tumour DNA." }],
  },
};

const limits = {
  tumour: "The study grouped resected cancers by gene expression. The survival starting point is unclear. These groups cannot show which treatment works better.",
  stroma: "This analysis of the tissue around the tumour overlaps the tumour subtype analysis. The survival starting point is unclear. The association cannot show what would happen if treatment changed the stroma.",
  adjuvant: "Treatment was not randomly assigned. Recovery after surgery could influence who received therapy. The interval includes no difference and the separate estimates cannot establish that benefit varies by subtype.",
  follow: "The investigators lost many patients to follow-up. Recorded deaths and confirmed survivors leave most outcomes unknown and cannot give a survival probability.",
  modality: "The table gives no denominator for treatment type. The reported fraction seen for therapy disagrees with the printed percentage. These percentages cannot describe treatment uptake across all confirmed cases.",
  survival: "Most patients were lost to follow-up and the authors did not specify the exact survival starting point. Outcomes among patients who could be traced may differ from those who could not.",
  histology: "Follow-up was incomplete, stage was unavailable and the survival starting point is unclear. The study could not establish a survival difference by histology.",
  adjusted: "The confidence interval is wide and includes no difference. Stage was unavailable, missing data were excluded and the exact survival starting point is unclear.",
  pre: "These small groups count blood samples. The abstract and Results give different preoperative totals. Detection before surgery cannot establish whether cancer will return.",
  post: "The Results count plasma samples and give different totals from the abstract. The stage groups are small. A negative test can miss disease and a positive test alone cannot confirm relapse.",
  crc: "The abstract and Results disagree on the colorectal count and percentage. The Results explicitly count samples. The stage breakdown does not account for all postoperative colorectal samples.",
  gastric: "The group is small and sampling times after surgery could vary. Detectable tumour DNA alone cannot establish recurrence or show that changing treatment helps.",
  functional: "The groups reflect inherited differences in marker production. The study could not establish a survival difference by functional group. A low marker level alone can be misleading.",
  genotype: "The authors selected the marker cutoff using survival data. The estimates combine different stages and initial treatments. Similar medians cannot establish equivalent outcomes.",
  marker: "The cutoffs came from this Taiwanese study and may perform differently with other populations and laboratory assays. A low reading cannot confirm the genotype.",
  model: "The analysis adjusted for several clinical features, but other differences may remain. The association does not establish that treatment based on this cutoff improves survival.",
};

const pdac: Situation = { cancer: "pancreatic" };
const oes: Situation = { cancer: "esophageal" };
const crc: Situation = { cancer: "colorectal" };
const gastric: Situation = { cancer: "gastric" };
const readings: Record<string, [Situation, Endpoint, keyof typeof limits, string]> = {
  "p137-mof-tumour-median": [pdac, "overall-survival", "tumour", "In the UNC surgical series, median survival was 11 months with basal-like tumours and 19 months with classical tumours."],
  "p137-mof-tumour-year": [pdac, "overall-survival", "tumour", "In the UNC surgical series, estimated one-year survival was 44% with basal-like tumours and 70% with classical tumours."],
  "p137-mof-stroma-median": [pdac, "overall-survival", "stroma", "Median survival was 15 months with the activated stromal subtype and 24 months with the normal stromal subtype."],
  "p137-mof-stroma-year": [pdac, "overall-survival", "stroma", "Estimated one-year survival was 60% with the activated stromal subtype and 82% with the normal stromal subtype."],
  "p137-mof-basal-adj": [pdac, "overall-survival", "adjuvant", "For basal-like tumours, the observed hazard ratio for death with versus without adjuvant therapy was 0.38 (95% CI 0.14 to 1.09)."],
  "p137-mof-classical-adj": [pdac, "overall-survival", "adjuvant", "For classical tumours, the observed hazard ratio for death with versus without adjuvant therapy was 0.76 (95% CI 0.40 to 1.43)."],

  "p137-zm-alive": [oes, "overall-survival", "follow", "At analysis, the Lusaka team confirmed that 2 of 222 patients were alive and still in follow-up."],
  "p137-zm-dead": [oes, "overall-survival", "follow", "The Lusaka team confirmed deaths in 39 of 222 patients during follow-up."],
  "p137-zm-chemo": [oes, "treatment-received", "modality", "The Lusaka treatment table lists 19 patients (46.3%) under chemotherapy."],
  "p137-zm-radiation": [oes, "treatment-received", "modality", "The Lusaka treatment table lists 9 patients (22.0%) under radiation."],
  "p137-zm-both": [oes, "treatment-received", "modality", "The Lusaka treatment table lists 13 patients (31.7%) under chemotherapy and radiation."],
  "p137-zm-os": [oes, "overall-survival", "survival", "Estimated median survival in the Lusaka study was 259 days (95% CI 151 to 501)."],
  "p137-zm-histology": [oes, "overall-survival", "histology", "In Lusaka, estimated median survival was 223 days with squamous cell carcinoma and 383 days with adenocarcinoma."],
  "p137-zm-adjusted": [oes, "overall-survival", "adjusted", "The adjusted hazard ratio for death with squamous cell carcinoma versus adenocarcinoma was 1.72 (95% CI 0.31 to 9.44)."],

  "p137-qi-pre-i": [{ ...crc, clinicalStage: ["I"] }, "ctdna-detection", "pre", "Before surgery, tumour DNA was detectable in 20% of 5 plasma samples from patients with stage I colorectal cancer."],
  "p137-qi-pre-ii": [{ ...crc, clinicalStage: ["II"] }, "ctdna-detection", "pre", "Before surgery, tumour DNA was detectable in 85.71% of 7 plasma samples from patients with stage II colorectal cancer."],
  "p137-qi-pre-iii": [{ ...crc, clinicalStage: ["III"] }, "ctdna-detection", "pre", "Before surgery, tumour DNA was detectable in 87.5% of 8 plasma samples from patients with stage III colorectal cancer."],
  "p137-qi-pre-iv": [{ ...crc, clinicalStage: ["IV"] }, "ctdna-detection", "pre", "Before surgery, tumour DNA was detectable in 100% of 5 plasma samples from patients with stage IV colorectal cancer."],
  "p137-qi-post-i": [{ ...crc, clinicalStage: ["I"] }, "ctdna-detection", "post", "After surgery, tumour DNA was detectable in 12.5% of 8 plasma samples from patients with stage I colorectal cancer."],
  "p137-qi-post-ii": [{ ...crc, clinicalStage: ["II"] }, "ctdna-detection", "post", "After surgery, tumour DNA was detectable in 8.33% of 12 plasma samples from patients with stage II colorectal cancer."],
  "p137-qi-post-iii": [{ ...crc, clinicalStage: ["III"] }, "ctdna-detection", "post", "After surgery, tumour DNA was detectable in 28% of 25 plasma samples from patients with stage III colorectal cancer."],
  "p137-qi-post-iv": [{ ...crc, clinicalStage: ["IV"] }, "ctdna-detection", "post", "After surgery, tumour DNA was detectable in 64.29% of 14 plasma samples from patients with stage IV colorectal cancer."],
  "p137-qi-post-crc": [crc, "ctdna-detection", "crc", "Qi and colleagues reported detectable tumour DNA in 33.33% of 63 postoperative colorectal cancer plasma samples in the Results."],
  "p137-qi-post-gastric": [gastric, "ctdna-detection", "gastric", "Tumour DNA was detectable in 33.33% of 18 postoperative gastric adenocarcinoma plasma samples."],
  "p137-qi-post-gastric-iv": [{ ...gastric, clinicalStage: ["IV"] }, "ctdna-detection", "gastric", "Tumour DNA was detectable in 57.14% of 7 postoperative plasma samples from patients with stage IV gastric adenocarcinoma."],

  "p137-yeh-functional": [pdac, "overall-survival", "functional", "Median survival from initial treatment was 13.5 months for FUT3-null, 15.1 for FUT-low, 14.5 for FUT-intermediate and 14.3 for FUT-high patients."],
  "p137-yeh-pfs": [pdac, "progression-free-survival", "genotype", "Median progression-free survival from initial treatment was 7.8 months for FUT3-null patients and 7.1, 10.5 and 11.0 months for FUT3-intact patients with CA19-9 above 200, above 37 to 200 and up to 37 U/mL, respectively."],
  "p137-yeh-os": [pdac, "overall-survival", "genotype", "Median survival from initial treatment was 13.5 months for FUT3-null patients and 12.9, 24.1 and 30.8 months for FUT3-intact patients with CA19-9 above 200, above 37 to 200 and up to 37 U/mL, respectively."],
  "p137-yeh-marker": [pdac, "overall-survival", "marker", "Median survival was 13.5 months for CA19-9 up to 7 U/mL, 23.2 months above 7 to 37, 22.0 months above 37 to 200 and 12.8 months above 200."],
  "p137-yeh-adjusted": [pdac, "overall-survival", "model", "The adjusted hazard ratio for death was 1.96 for CA19-9 up to 7 U/mL compared with above 7 to 37 U/mL (95% CI 1.26 to 3.07)."],
};

const sliceFor: Record<string, string> = { pancreatic: "pancreatic-first", esophageal: "oesophageal-treatment", colorectal: "colon-adjuvant", gastric: "gastric-gej-treatment" };
const observation = (group: string) => ({ kind: "observation" as const, id: group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") });

for (const pmid of Object.keys(batch)) {
  for (const row of paperResults[pmid]) {
    if (!("id" in row) || !row.id?.startsWith("p137-")) continue;
    const result = row.id;
    if (row.kind !== "relative-effect" && row.kind !== "median-time-to-event" && row.kind !== "landmark-rate" &&
        row.kind !== "reported-percentage" && row.kind !== "observed-proportion") throw new Error("Unexpected Pool 137 result " + result);

    const [situation, endpoint, key, statement] = readings[result];
    const extra = additions[sliceFor[situation.cancer]];
    const groups = row.kind === "relative-effect" ? [row.group, row.referenceGroup] : row.groups.map(g => g.group);
    const [first, ...others] = groups.filter((group): group is string => !!group);
    const single = row.groupBasis === "single-group";
    if (!first || single !== (others.length === 0) || groups.length !== others.length + 1) throw new Error("Unexpected Pool 137 groups for " + result);
    const contrast = {
      intervention: [observation(first)],
      comparator: others.map(observation),
      regimen: row.population + " (" + row.endpoint + ")",
    };
    extra.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "observation" });
    const id = result + "-claim";
    extra.claims.push({
      id, situation, statement, ...contrast, outcome: { endpoint, timeOrigin: row.timeOrigin },
      kind: single ? "rate" : "prognosis",
      evidence: [{ result, direction: "supports", inference: single ? "single-arm" : row.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association" }],
    });
    extra.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This analysis has no control group. " : "") + limits[key],
    });
  }
}

export function appendPool137(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
