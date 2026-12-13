import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, EvidenceLine, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Paper } from "@/lib/schema";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML. Hashes cover the original response bytes before parsing.
export const pool114Sources = {
  "25047029": { pmcid: "PMC4159563", doi: "10.1007/s00401-014-1319-6", sha256: "1c1ca30b16746a6fae88ba523a798eae9f3f53dadd8124280f1462b02a270765" },
  "38771986": { pmcid: "PMC11305939", doi: "10.1200/jco.23.02019", sha256: "9eabd078be2ae2ddf0ff827129f3f1a6cca92a7ccc9f2e13b4f22a7d1e4bbc79" },
} as const;

type Pmid = keyof typeof pool114Sources;
type Reading = Extract<PaperResultInput, { kind: "observed-proportion" | "relative-effect" | "median-time-to-event" }>;
const url = (pmid: Pmid) => `https://pmc.ncbi.nlm.nih.gov/articles/${pool114Sources[pmid].pmcid}/`;
const sourceSpan = (pmid: Pmid, text: string, location = "Results") =>
  ({ section: "full-text" as const, url: url(pmid), location, text });
const sourceContext = (text: string, location = "Methods") => ({ location, text });

const additions: Record<string, SliceAddition> = {};
const results: Partial<Record<Pmid, PaperResult[]>> = {};

function study(pmid: Pmid, slice: string, cancer: string, cohorts: SliceAddition["cohorts"]) {
  const extra: SliceAddition = additions[slice] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  extra.cohorts.push(...cohorts);
  const rows: PaperResult[] = [];
  results[pmid] = rows;
  const situation = { cancer };
  return (row: Reading & { id: string; cohort: string; context: { text: string } },
    endpoint: Endpoint, inference: EvidenceLine["inference"], statement: string, limit: string,
    contrast: Pick<ResultBindingInput, "intervention" | "assay" | "regimen"> = {}) => {
    rows.push(PaperResultSchema.parse(row));
    const result = row.id;
    const id = result + "-claim";
    const single = row.groupBasis === "single-group";
    extra.bindings.push({
      result, population: situation, endpoint, ...contrast, comparator: [], comparatorKind: single ? "none" : "observation",
    });
    extra.claims.push({
      id, statement, situation, outcome: { endpoint, timeOrigin: row.timeOrigin }, ...contrast, comparator: [],
      kind: endpoint === "adverse-event" ? "safety" : endpoint === "overall-survival" ? "prognosis" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability: {} }],
    });
    extra.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: "open",
      statement: (single ? "There was no concurrent treatment control. " : "") + limit,
    });
  };
}

// The pathology series reports overall survival without an explicit time origin.
// The rounded Cox estimate below and its interval come from the same sentence.
const dipg = study("25047029", "glioblastoma-mgmt", "dipg-dmg", [
  { id: "p114-dipg", n: 72, description: "Children with diffuse intrinsic pontine glioma in the pathology series" },
  { id: "p114-dipg-histology", containedIn: "p114-dipg", description: "Children with astrocytic tumours grouped by histology" },
  { id: "p114-dipg-h3", n: 66, containedIn: "p114-dipg", description: "Children whose pontine tumour tissue was screened for histone mutations" },
]);
const survival = {
  endpoint: "Overall survival", timeOrigin: "not-stated", kind: "median-time-to-event",
  unit: "years", estimator: "kaplan-meier",
  context: sourceContext("Overall survival was estimated using the Kaplan–Meier method and univariate assessments of Kaplan–Meier plots were tested using log rank."),
} as const;
dipg({
  ...survival, id: "p114-dipg-os", cohort: "p114-dipg", population: "Children with diffuse intrinsic pontine glioma",
  groupBasis: "single-group", groups: [{ group: "Pathology series", median: 0.83 }],
  source: sourceSpan("25047029", "The median survival was 0.83 years.", "Methods, patients"),
}, "overall-survival", "observational-rate",
  "Median overall survival was 0.83 years in this paediatric series.",
  "Most tissue came from autopsies. The paper does not specify the start of survival follow-up.");
dipg({
  ...survival, id: "p114-dipg-histology-os", cohort: "p114-dipg-histology",
  population: "Children with pontine astrocytomas", groupBasis: "measured-characteristic",
  groups: [
    { group: "Grade II diffuse astrocytoma", median: 0.88 },
    { group: "Anaplastic astrocytoma", median: 0.83 },
    { group: "Glioblastoma", median: 0.85 },
  ],
  hypothesisTest: { pValue: 0.407, test: "log rank" },
  source: sourceSpan("25047029", "There was no significant difference in survival based on histology (Fig. 2a, p = 0.407). Median survival for patients with diffuse astrocytoma grade II, anaplastic astrocytoma and GBM was 0.88, 0.83 and 0.85 years, respectively."),
}, "overall-survival", "prognostic-association",
  "Median overall survival was 0.88 years for diffuse astrocytoma, 0.83 for anaplastic astrocytoma and 0.85 for glioblastoma.",
  "The histology comparison does not establish equivalent survival. Many specimens were collected after treatment.");
dipg({
  kind: "relative-effect", id: "p114-dipg-k27m-os", cohort: "p114-dipg-h3",
  population: "Children with diffuse intrinsic pontine glioma and known histone mutation status",
  endpoint: "Overall survival", timeOrigin: "not-stated", groupBasis: "measured-characteristic",
  group: "K27M in H3.1 or H3.3", referenceGroup: "No histone mutation", adjustment: "adjusted",
  measure: "hazard-ratio", estimate: 2.8, confidenceInterval: { levelPercent: 95, lower: 1.35, upper: 5.78 },
  hypothesisTest: { pValue: 0.006, test: "Wald" },
  source: sourceSpan("25047029", "On multivariate analysis (Cox regression), which included histone mutational status, age of diagnosis, histological grade and sex, only histone mutation status was determined to be a significant predictor of overall survival with a hazard ratio of 2.8 (95 % confidence intervals, 1.35–5.78, p = 0.006, Table 2)."),
  context: sourceContext("In this larger series, the observation that patients with K27M mutation in either histone H3.1 or H3.3 have worse overall survival compared to patients with no histone mutations remains significant (Fig. 2b, Log rank, p = 0.0026).", "Results"),
}, "overall-survival", "prognostic-association",
  "The adjusted hazard ratio for death was 2.8 for children with a K27M histone mutation compared with those without a histone mutation.",
  "Tissue availability selected the analysis group. The association cannot show whether treatment works differently by mutation status.");

// Count children once. The patient who re-enrolled at a higher dose is not a new participant.
const gail = study("38771986", "glioblastoma-mgmt", "brain-tumours", [
  { id: "p114-gail", trial: "nct04099797", n: 11, description: "GAIL-B participants treated for high-grade paediatric CNS tumours",
    envelope: { ageMax: 21, sources: [{ label: "GAIL-B eligibility", checkedOn: "2026-12-12", url: url("38771986"),
      text: "Patients age 12 months to 21 years with newly diagnosed H3K27-altered DMG (pontine or thalamic), recurrent H3K27-altered DMG (except pontine), or other recurrent/progressive GD2-expressing CNS tumors were eligible for study after molecular confirmation of a tumor H3K27 alteration from a Clinical Laboratory Improvement Amendments– and College of American Pathologists-certified laboratory (for DMG) or immunohistochemical demonstration of GD2 expression (in >50% of tumor cells) at Texas Children’s Hospital (TCH)." }] } },
  { id: "p114-gail-c7r", trial: "nct04099797", n: 8, containedIn: "p114-gail",
    description: "Children who received C7R-GD2 CAR T cells at either dose level" },
]);
const gailAll = { intervention: [{ kind: "strategy" as const, id: "gd2-car-t-with-or-without-c7r" }] };
const boosted = { intervention: ["c7r-gd2-cart"] };
const toxicity = {
  kind: "observed-proportion", cohort: "p114-gail-c7r", groupBasis: "single-group",
  population: "Children receiving C7R-GD2 CAR T cells", assessment: "After infusion", endpointType: "safety",
} as const;
gail({
  ...toxicity, id: "p114-gail-dlt", cohort: "p114-gail", population: "All treated children in GAIL-B",
  endpoint: "Dose-limiting toxicity", assessment: "During the four weeks after infusion",
  groups: [{ group: "All treated children", numerator: 0, denominator: 11 }],
  source: sourceSpan("38771986", "The 11 patients received a total of 24 CART infusions. Seven of the eight (88%) patients treated with C7R-GD2.CARTs received multiple cycles. No DLTs were observed (Table 2, Fig 2A). None of the three patients who received GD2.CARTs without C7R (dose level 0, 1 × 107 cells/m2) experienced CRS or TIAN. In the cohorts treated with C7R-GD2.CARTs, seven of 8 (88%) patients experienced grade 1 TIAN and five of eight (63%) grade 1 CRS (Appendix Fig A1)."),
  context: sourceContext("Dose escalation followed a standard 3 + 3 design with a 4-week toxicity period after infusion."),
}, "adverse-event", "single-arm",
  "No dose-limiting toxicity was observed in the 11 treated children.",
  "The protocol allowed severe cytokine release syndrome that improved promptly. This small trial cannot exclude rare harms.", gailAll);
gail({
  ...toxicity, id: "p114-gail-tian", endpoint: "Grade 1 tumour inflammation-associated neurotoxicity",
  adverseEventGrade: { minimum: 1, maximum: 1 },
  groups: [{ group: "C7R-GD2 CAR T cells", numerator: 7, denominator: 8 }],
  source: sourceSpan("38771986", "In the cohorts treated with C7R-GD2.CARTs, seven of 8 (88%) patients experienced grade 1 TIAN and five of eight (63%) grade 1 CRS (Appendix Fig A1)."),
  context: sourceContext("A grading system for tumor inflammation–associated neurotoxicity (TIAN)20 was published after the data collection period for the current trial and scoring was retroactively assigned."),
}, "adverse-event", "single-arm",
  "Grade 1 tumour inflammation-associated neurotoxicity occurred in 7 of 8 children given the cells with the additional receptor.",
  "The investigators applied the grading system retrospectively. Treatment for inflammation began early in this study.", boosted);
gail({
  ...toxicity, id: "p114-gail-crs", endpoint: "Cytokine release syndrome",
  groups: [{ group: "C7R-GD2 CAR T cells", numerator: 6, denominator: 8 }],
  source: sourceSpan("38771986", "Among patients treated with C7R-GD2.CART cells, seven of 8 (88%) developed grade 1 tumor inflammation–associated neurotoxicity (TIAN) and six of eight (75%) cytokine release syndrome (grade 1 n = 5, grade 4 n = 1), controlled with anticytokine agents in all patients.", "Knowledge Generated"),
  context: sourceContext("A single instance of grade 4 CRS occurred in the first patient on the highest dose level after the administration of C7R-GD2.CARTs as a single infusion.", "Discussion"),
}, "adverse-event", "single-arm",
  "Cytokine release syndrome occurred in 6 of 8 children, including one grade 4 episode.",
  "The investigators split subsequent infusions at the higher dose after the severe episode. The pooled count spans both schedules.", boosted);
gail({
  ...toxicity, id: "p114-gail-crs-severe", endpoint: "Grade 4 cytokine release syndrome",
  adverseEventGrade: { minimum: 4, maximum: 4 },
  groups: [{ group: "C7R-GD2 CAR T cells", numerator: 1, denominator: 8 }],
  source: sourceSpan("38771986", "Among patients treated with C7R-GD2.CART cells, seven of 8 (88%) developed grade 1 tumor inflammation–associated neurotoxicity (TIAN) and six of eight (75%) cytokine release syndrome (grade 1 n = 5, grade 4 n = 1), controlled with anticytokine agents in all patients.", "Knowledge Generated"),
  context: sourceContext("All grade 4 neurotoxicity were considered a DLT, as was grade 3 or 4 cytokine release syndrome (CRS) that failed to improve to grade 2 CRS within 72 hours."),
}, "adverse-event", "single-arm",
  "One of 8 children receiving the cells with the additional receptor had grade 4 cytokine release syndrome.",
  "The episode improved to grade 2 by 72 hours and did not meet the protocol definition of dose-limiting toxicity.", boosted);
gail({
  ...toxicity, id: "p114-gail-repeat", endpointType: "clinical", endpoint: "Receipt of additional treatment cycles",
  assessment: "After the initial cycle", groups: [{ group: "C7R-GD2 CAR T cells", numerator: 7, denominator: 8 }],
  source: sourceSpan("38771986", "Seven of eight (88%) patients treated with C7R-GD2.CARTs (on either dose level) received additional treatment cycles (median 2.5; Table 2), while none of the patients treated with GD2.CARTs qualified for a second cycle."),
  context: sourceContext("Eleven of these 17 patients proceeded to receive CART therapy; of the other six patients, four experienced clinical deterioration before treatment, and two elected other experimental trials or no further therapy (Fig 1B). All treated patients were evaluable for response and toxicity assessment.", "Results"),
}, "treatment-received", "single-arm",
  "Seven of 8 children treated with the additional receptor received more than one cycle.",
  "Eligibility for further cycles depended on the clinical course. Receiving another cycle does not establish tumour response.", boosted);
gail({
  ...toxicity, id: "p114-gail-mri-pr", endpointType: "clinical", endpoint: "Partial response on MRI",
  assessment: "At six weeks", groups: [{ group: "C7R-GD2 CAR T cells", numerator: 1, denominator: 8 }],
  source: sourceSpan("38771986", "MRI at 6 weeks demonstrated partial response (PR) or stable disease (SD) in seven of the eight patients receiving C7R-GD2.CARTs (88%; PR, 1; SD, 6)."),
  context: sourceContext("Objective tumor response, including best overall response, or progression was determined using the iRANO21 criteria for CNS tumors to account for the possibility of immunotherapy-associated pseudoprogression."),
}, "objective-response", "single-arm",
  "At 6 weeks, MRI showed a partial response in 1 of 8 children treated with the additional receptor.",
  "This scan is a single assessment across tumour types. The best response over follow-up in children with diffuse midline glioma is a separate endpoint.", boosted);

// PMIDs 30419129 and 32767735 are owned by Pool 123 (higher yield 94.8/100).

// These inline results join the existing publication records when the reasoning
// registry loads. Refuse a second extraction or a different article identity.
export function registerPool114(byPmid: Record<string, PaperResult[]>, papers: readonly Paper[]) {
  for (const pmid of Object.keys(pool114Sources) as Pmid[]) {
    const paper = papers.find(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid);
    const rows = results[pmid];
    if (!paper || paper.doi?.toLowerCase() !== pool114Sources[pmid].doi || !rows?.length ||
        byPmid[pmid] || paper.reportedResults) throw new Error("Unexpected Pool 114 publication: " + pmid);
    byPmid[pmid] = paper.reportedResults = rows;
  }
}

export function appendPool114(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
