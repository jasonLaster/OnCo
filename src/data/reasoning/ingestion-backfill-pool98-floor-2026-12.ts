import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation, SituationOrUnion } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool98-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { breast, nsm } from "./mastectomy-type/situations";
import { nipple, skin } from "./mastectomy-type/bindings";
import { n1, nodePositive, primary } from "./breast-axilla-nodal-rt/situations";
import { arms } from "./idh-mutant-glioma/bindings";
import { highRisk, SUBTYPES } from "./idh-mutant-glioma/situations";

// NCBI efetch JATS, SHA-256 before parsing. Table columns stay in print order.
// PMC6245050 479ecc03ce077ae77d45f8d4b4dda82233870e5848475b05b97e699f81883253
// PMC4075763 857f2f05e5c4bb4c808fdf6528ebc3124dee8fc23e4a9bfc8f562856a1b882d5
// PMC4556358 b2b9819b9b0e29c06ef3e6edf1bd0c4507832fe852ace92b0770ac53e39d3030
// PMC5170873 2d0f86a6ef7905fd09e9b4f28bd994d53f6e2353812b25541d3f039643d52866

const limits = {
  votes: "The units are questions. Panel agreement cannot quantify the safety or effectiveness of an operation.",
  era: "OPBC describes a historical nonrandomised series with a different surgical technique and many large or node-positive tumours. Selection for radiation may explain the difference.",
  registry: "This is a secondary account of selected patients. Survival or recurrence after surgery cannot establish equivalence to other operations.",
  surgical: "OPBC summarises a single-centre comparison. Surgical selection and technique can affect the result independently of the factor examined.",
  reverse: "This secondary account describes selected operations and findings at or after surgery. It cannot establish a preventive effect.",
  early: "The review reports early stopping for benefit, which can exaggerate an effect. It gives no arm-specific rates here.",
  relapse: "The denominator includes only relapses. It cannot estimate recurrence risk among everyone undergoing surgery.",
  stop: "Chemotherapy regimens varied and the study selected patients undergoing surgical evaluation. Reasons for stopping cannot be attributed to a particular drug.",
  mapping: "Finding a sentinel node does not show whether that node correctly represents the rest of the axilla.",
  response: "Only patients with adequate sampling and completion dissection contributed. Clearance of nodes does not establish a survival benefit.",
  distribution: "These counts describe the distribution of residual disease at surgery. They do not measure later recurrence.",
  miss: "The denominator includes only patients with residual disease. The authors report a Bayesian credible interval. Dissection was the reference test.",
  small: "Few patients with initially advanced nodal disease had residual cancer. A zero observed miss rate is compatible with substantial uncertainty.",
  explore: "The exploratory comparisons include only patients with residual disease and available measurements. A subgroup difference does not establish a change in treatment effect.",
  technique: "Mapping technique and number of nodes sampled were not randomised. The analyses overlap and only node count remained significant in the adjusted model.",
  maOS: "The interval includes no survival difference. The study mostly enrolled people with limited nodal involvement after breast conservation.",
  er: "The prespecified subgroup result does not establish a different effect by receptor status. The interaction test was inconclusive.",
  competing: "The analysis of breast cancer death was post hoc, accounted for competing causes of death and left substantial uncertainty.",
  maDFS: "This secondary outcome was tested without adjustment for multiple comparisons. It cannot establish an overall survival benefit.",
  receptor: "The report describes the subgroup pattern in words. It does not provide an interaction probability for this endpoint in the text.",
  counts: "These are observed event counts over follow-up. They do not account for censoring, and the categories can overlap.",
  treated: "Safety was analysed by irradiation received. The table tests totals across grades, with no separate tests for individual grades. Follow-up may miss late harm.",
  delayed: "This exploratory long-term analysis used a different test from the initial analysis. The curves separated late, so a single hazard ratio can obscure timing.",
  pathology: "The historical histological groups predate current molecular classification. Separate subgroup findings cannot establish equal effects.",
  tissue: "Only a subset had interpretable tissue. The exploratory analysis cannot establish that mutation status predicts benefit from PCV.",
  model: "The investigators selected the time cut from these data because the treatment effect changed over follow-up. This estimate does not apply throughout.",
  lost: "The result depends on assumptions about missing outcomes. Counting losses as deaths only in the combination group removed statistical significance.",
  prognosis: "These exploratory adjusted associations concern prognosis. Age, histology and mutation status were not randomised.",
  adherence: "Treatment delivered per protocol is distinct from stopping treatment. Protocol deviations or omitted treatment cannot be attributed to toxicity from this information.",
  tox: "The table lists selected toxicities. Categories can overlap, so their counts cannot be added to estimate the chance of any severe toxicity.",
  late: "The late morbidity analysis pools both treatment groups. It cannot isolate the additional toxicity of PCV.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: SituationOrUnion;
};
const procedure = (id: string) => ({ kind: "procedure" as const, id });
const radiation = (id: string) => ({ kind: "radiotherapy" as const, id });
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const op = { slice: "mastectomy-type", population: nsm, intervention: nipple, comparatorKind: "none" as const };
const ax = { slice: "breast-axilla-nodal-rt", population: nodePositive, intervention: [procedure("sentinel-node-biopsy")], comparatorKind: "none" as const };
const whole = radiation("whole-breast-irradiation");
const conservation: Situation = { ...primary, breastProcedure: ["conservation"] };
const glioma = { slice: "idh-mutant-glioma", population: SUBTYPES.map(s => highRisk(s.cancer)) };
const designs = {
  panel: { ...op, regimen: "Delphi panel voting on surgical practice" },
  nsm: op,
  irr: { ...op, intervention: [...nipple, radiation("post-mastectomy-radiotherapy")], comparator: nipple, comparatorKind: "active" },
  sharp: { ...op, population: breast, intervention: [procedure("sharp-dissection")], comparator: [procedure("cautery")], comparatorKind: "active" },
  trim: { ...op, population: breast, intervention: [procedure("angiography-guided-skin-trimming")], comparator: [procedure("standard-skin-trimming")], comparatorKind: "active" },
  nitro: { ...op, population: breast, intervention: [strategy("topical-nitroglycerine")], comparatorKind: "active", regimen: "Flap necrosis prevention trial summarised by OPBC" },
  margin: { ...op, population: breast, intervention: [procedure("mastectomy")], regimen: "Close versus wider final margins" },
  skin: { ...op, population: breast, intervention: skin },
  path: { ...op, population: breast, intervention: [procedure("mastectomy")] },
  chemo: { ...ax, intervention: [strategy("neoadjuvant-chemotherapy")] },
  sln: ax, n1: { ...ax, population: n1 },
  n2: { ...ax, population: { ...nodePositive, baselineNodalStatus: ["cN2-3"] }, regimen: "Initially cN2 only" },
  ma: { slice: ax.slice, population: conservation, intervention: [whole, radiation("regional-nodal-irradiation")], comparator: [whole], comparatorKind: "active" },
  rt: { ...glioma, ...arms.r9802 },
  prognosis: { ...glioma, comparatorKind: "none", regimen: "Prognostic analysis across both treatment groups" },
  pooled: { ...glioma, intervention: [radiation("brain-radiotherapy")], comparatorKind: "none", regimen: "Both treatment groups combined" },
  pcv: { ...glioma, intervention: arms.r9802.intervention, comparatorKind: "none" },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "mastectomy-type": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p98-op-early", description: "Early prospective series of nipple-sparing mastectomy reviewed by OPBC", n: 216 },
      { id: "p98-op-seer", description: "SEER survival analysis after nipple-sparing mastectomy reviewed by OPBC" },
      { id: "p98-op-msk", description: "Prospective mastectomy and reconstruction series reviewed by OPBC" },
      { id: "p98-op-mri", description: "Retrospective MRI review of flap thickness after nipple-sparing mastectomy" },
      { id: "p98-op-trim", description: "Japanese single-centre series reviewed by OPBC" },
      { id: "p98-op-ubc", description: "Early-stopped randomised trial reviewed by OPBC", n: 165 },
      { id: "p98-op-relapse", description: "Relapses after surgery in the single-centre database reviewed by OPBC", n: 14 },
      { id: "p98-op-margin", description: "Mayo Clinic margin series reviewed by OPBC" },
      { id: "p98-op-reexcised", description: "Skin-sparing mastectomies with a positive skin margin reviewed by OPBC", n: 64 },
      { id: "p98-op-nipple", description: "Retrospective series of nipple recurrence reviewed by OPBC", n: 861 },
      { id: "p98-op-involvement", description: "Mastectomy pathology series reviewed by OPBC", n: 217 },
    ],
  },
  "breast-axilla-nodal-rt": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p98-z-all", description: "Evaluable patients in Z1071", n: 701, trial: "acosog-z1071" },
      { id: "p98-z-attempt", description: "Patients who underwent sentinel surgery", n: 689, containedIn: "p98-z-all" },
      { id: "p98-z-both", description: "Initially cN1, at least two sentinel nodes and axillary dissection", n: 525, containedIn: "p98-z-attempt" },
      { id: "p98-z-advanced", description: "Initially cN2, at least two sentinel nodes and axillary dissection", n: 26, containedIn: "p98-z-attempt" },
      { id: "p98-z-residual", description: "Initially cN2, residual nodal disease", n: 14, containedIn: "p98-z-advanced" },
      { id: "p98-ma-er", description: "MA.20 patients with oestrogen receptor-negative breast cancer", containedIn: "axrt-ma20" },
      { id: "p98-ma-treated", description: "MA.20 patients classified by irradiation received", containedIn: "axrt-ma20" },
    ],
  },
  "idh-mutant-glioma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p98-rt-idh", description: "RTOG 9802 with interpretable IDH1 R132H immunohistochemistry", n: 113, containedIn: "idhg-r9802-all" },
      { id: "p98-rt-mutated", description: "Patients with IDH1 R132H-positive tissue", containedIn: "p98-rt-idh" },
      { id: "p98-rt-late", description: "RTOG 9802 late radiation morbidity assessment", n: 245, containedIn: "idhg-r9802-all" },
      { id: "p98-rt-combination", description: "Eligible patients assigned radiation and PCV", n: 125, containedIn: "idhg-r9802-all" },
    ],
  },
};

// OPBC reports panel votes and summarises separate surgical series. Never count
// those series as participants in the panel or as replications of its vote.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p98-op-majority", "panel", "local-treatment-success", "votes", "The panel recorded a majority recommendation without consensus on 24 of 71 questions."],
  ["p98-op-unresolved", "panel", "local-treatment-success", "votes", "The panel recorded neither a majority nor consensus on 12 of 71 questions."],
  ["p98-op-regional", "irr", "locoregional-recurrence", "era", "In an early series reviewed by OPBC, locoregional recurrence was reported in 8.5% with irradiation and 28.4% without it."],
  ["p98-op-css5", "nsm", "disease-specific-survival", "registry", "The SEER analysis cited by OPBC reported 5-year cancer-specific survival of 96.9% after nipple-sparing mastectomy."],
  ["p98-op-css10", "nsm", "disease-specific-survival", "registry", "The SEER analysis cited by OPBC reported 10-year cancer-specific survival of 94.9% after nipple-sparing mastectomy."],
  ["p98-op-os5", "nsm", "overall-survival", "registry", "The SEER analysis cited by OPBC reported 5-year overall survival of 94.1% after nipple-sparing mastectomy."],
  ["p98-op-os10", "nsm", "overall-survival", "registry", "The SEER analysis cited by OPBC reported 10-year overall survival of 88% after nipple-sparing mastectomy."],
  ["p98-op-dissection", "sharp", "reconstruction-complication", "surgical", "OPBC cited higher adjusted odds of flap necrosis with sharp dissection than with cautery in one study, with conflicting evidence elsewhere."],
  ["p98-op-thickness", "nsm", "reconstruction-complication", "reverse", "OPBC cited thinner flaps on postoperative MRI in operations with ischaemic complications than in those without them."],
  ["p98-op-trimming", "trim", "reconstruction-complication", "surgical", "OPBC reviewed a series in which full-thickness skin necrosis fell from 17.8% to 4.8% with angiography-guided trimming."],
  ["p98-op-flap", "nitro", "reconstruction-complication", "early", "OPBC cited an early-stopped trial reporting a lower rate of flap necrosis with nitroglycerine."],
  ["p98-op-quadrant", "nsm", "local-recurrence", "relapse", "In a series cited by OPBC, 12 of 14 relapses arose in the subcutaneous tissue of the original tumour quadrant."],
  ["p98-op-margin", "margin", "local-recurrence", "surgical", "OPBC reported higher five-year local recurrence with closer final margins in a Mayo Clinic series."],
  ["p98-op-residual", "skin", "local-treatment-failure", "reverse", "In a series cited by OPBC, re-excision found residual cancer in 13 of 64 procedures with positive skin margins."],
  ["p98-op-nipple", "nsm", "nipple-areola-recurrence", "registry", "OPBC cited seven nipple recurrences among 861 patients."],
  ["p98-op-involvement", "path", "local-treatment-failure", "reverse", "OPBC cited malignant nipple involvement in 10.6% of a mastectomy series. Areolar involvement was reported in less than 1%."],
  ["p98-z-stopped", "chemo", "treatment-discontinuation", "stop", "In the evaluable cohort, 8.4% stopped chemotherapy early."],
  ["p98-z-stop-progression", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of disease progression in 1% of evaluable patients."],
  ["p98-z-stage-progression", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to disease progression occurred in 6 of 663 patients with cN1 disease and 1 of 38 with cN2 disease."],
  ["p98-z-stop-toxicity", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of intolerable adverse effects in 6% of evaluable patients."],
  ["p98-z-stage-toxicity", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to intolerable adverse effects occurred in 38 of 663 patients with cN1 disease and 4 of 38 with cN2 disease."],
  ["p98-z-stop-refusal", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of patient refusal in 0.7% of evaluable patients."],
  ["p98-z-stage-refusal", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to patient refusal occurred in 5 of 663 patients with cN1 disease and 0 of 38 with cN2 disease."],
  ["p98-z-stop-response", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of lack of tumour response in 0.4% of evaluable patients."],
  ["p98-z-stage-response", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to lack of tumour response occurred in 3 of 663 patients with cN1 disease and 0 of 38 with cN2 disease."],
  ["p98-z-stop-physician", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of physician discretion in 0.1% of evaluable patients."],
  ["p98-z-stage-physician", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to physician discretion occurred in 1 of 663 patients with cN1 disease and 0 of 38 with cN2 disease."],
  ["p98-z-stop-alternative", "chemo", "treatment-discontinuation", "stop", "Chemotherapy stopped early because of preference for another therapy in 0.1% of evaluable patients."],
  ["p98-z-stage-alternative", "chemo", "treatment-discontinuation", "stop", "Chemotherapy discontinuation due to preference for another therapy occurred in 1 of 663 patients with cN1 disease and 0 of 38 with cN2 disease."],
  ["p98-z-identified", "sln", "local-treatment-success", "mapping", "Surgeons identified a sentinel node in 639 of 689 patients who underwent sentinel surgery."],
  ["p98-z-identified-stage", "sln", "local-treatment-success", "mapping", "Sentinel node detection was 92.9% for cN1 and 89.5% for cN2 disease."],
  ["p98-z-n1-pcr", "n1", "pathologic-complete-response", "response", "Among patients with initial cN1 disease and at least two sentinel nodes removed, 41% had no residual nodal cancer."],
  ["p98-z-n2-pcr", "n2", "pathologic-complete-response", "response", "Among patients with initial cN2 disease and at least two sentinel nodes removed, 46.1% had no residual nodal cancer."],
  ["p98-z-sentinel", "n1", "local-treatment-failure", "distribution", "Of 525 patients initially staged cN1, 108 had residual cancer in sentinel nodes alone."],
  ["p98-z-other", "n1", "local-treatment-failure", "distribution", "Of 525 patients initially staged cN1, 39 had residual cancer in nodes removed by dissection alone."],
  ["p98-z-both-sites", "n1", "local-treatment-failure", "distribution", "Of 525 patients initially staged cN1, 163 had residual cancer in nodes from both procedures."],
  ["p98-z-misses", "n1", "false-negative-rate", "miss", "Sentinel surgery missed 39 of 310 cases with residual nodal cancer."],
  ["p98-z-n2-misses", "n2", "false-negative-rate", "small", "No false negatives were reported in the small cN2 group with residual disease. The interval extended to 23.2%."],
  ["p98-z-n2-sentinel", "n2", "local-treatment-failure", "small", "Of the 14 patients with residual disease after initial cN2 staging, 6 had cancer in sentinel nodes alone."],
  ["p98-z-n2-both", "n2", "local-treatment-failure", "small", "Of the 14 patients with residual disease after initial cN2 staging, 8 had cancer in nodes from both procedures."],
  ["p98-z-fn-age", "n1", "false-negative-rate", "explore", "The exploratory analysis by age found false-negative rates of 13.3% (18.0–49.9 years) and 11.9% (50.0+ years)."],
  ["p98-z-fn-bmi", "n1", "false-negative-rate", "explore", "The exploratory analysis by body mass index found false-negative rates of 11.0% (Overweight/obese (≥ 25.0)) and 16.9% (Underweight/normal (< 25.0))."],
  ["p98-z-fn-tumour", "n1", "false-negative-rate", "explore", "The exploratory analysis by clinical tumour category found false-negative rates of 14.2% (Tis/T0/T1/T2) and 8.2% (T3/T4)."],
  ["p98-z-fn-duration", "n1", "false-negative-rate", "explore", "The exploratory analysis by chemotherapy duration in months found false-negative rates of 10.0% (4.0 or less) and 17.4% (4.1 or more)."],
  ["p98-z-fn-palpation", "n1", "false-negative-rate", "explore", "The exploratory analysis by palpable or fixed nodes after chemotherapy found false-negative rates of 19.2% (yes) and 11.3% (no)."],
  ["p98-z-fn-mapping", "n1", "false-negative-rate", "technique", "The exploratory analysis by single versus dual mapping found false-negative rates of 20.3% (single) and 10.8% (dual)."],
  ["p98-z-fn-sites", "n1", "false-negative-rate", "technique", "The exploratory analysis by multiple injection sites found false-negative rates of 7.1% (yes) and 13.3% (no)."],
  ["p98-z-fn-number", "n1", "false-negative-rate", "technique", "The exploratory analysis by number of sentinel nodes examined found false-negative rates of 21.1% (2) and 9.1% (3 or more)."],
  ["p98-ma-os-rate", "ma", "overall-survival", "maOS", "In the trial, ten-year overall survival was 82.8% with added nodal irradiation and 81.8% with breast irradiation alone."],
  ["p98-ma-os-hr", "ma", "overall-survival", "maOS", "In the trial, the hazard ratio for death with added nodal irradiation versus breast irradiation alone was 0.91."],
  ["p98-ma-er-rate", "ma", "overall-survival", "er", "In the ER-negative subgroup, ten-year overall survival was 81.3% with added nodal irradiation and 73.9% with breast irradiation alone."],
  ["p98-ma-er-hr", "ma", "overall-survival", "er", "In the ER-negative subgroup, the hazard ratio for death with added nodal irradiation versus breast irradiation alone was 0.69."],
  ["p98-ma-death-rate", "ma", "breast-cancer-mortality", "competing", "In the trial, ten-year breast cancer mortality was 10.3% with added nodal irradiation and 12.3% with breast irradiation alone."],
  ["p98-ma-death-hr", "ma", "breast-cancer-mortality", "competing", "In the trial, the hazard ratio for breast cancer death with added nodal irradiation versus breast irradiation alone was 0.8."],
  ["p98-ma-dfs-rate", "ma", "disease-free-survival", "maDFS", "In the trial, ten-year disease-free survival was 82% with added nodal irradiation and 77% with breast irradiation alone."],
  ["p98-ma-local-rate", "ma", "locoregional-recurrence-free", "maDFS", "In the trial, ten-year isolated locoregional disease-free survival was 95.2% with added nodal irradiation and 92.2% with breast irradiation alone."],
  ["p98-ma-local-hr", "ma", "locoregional-recurrence-free", "maDFS", "In the trial, the hazard ratio for isolated locoregional recurrence with added nodal irradiation versus breast irradiation alone was 0.59."],
  ["p98-ma-distant-rate", "ma", "distant-disease-free-survival", "maDFS", "In the trial, ten-year distant disease-free survival was 86.3% with added nodal irradiation and 82.4% with breast irradiation alone."],
  ["p98-ma-distant-hr", "ma", "distant-disease-free-survival", "maDFS", "In the trial, the hazard ratio for distant recurrence or breast cancer death with added nodal irradiation versus breast irradiation alone was 0.76."],
  ["p98-ma-interaction", "ma", "overall-survival", "er", "The interaction test did not establish that the survival effect of nodal irradiation varied by ER status."],
  ["p98-ma-er-dfs", "ma", "disease-free-survival", "receptor", "The authors described a larger disease-free survival effect in ER-negative disease."],
  ["p98-ma-pr-dfs", "ma", "disease-free-survival", "receptor", "The authors described a larger disease-free survival effect in PR-negative disease."],
  ["p98-ma-events-2", "ma", "locoregional-recurrence", "counts", "The trial recorded isolated locoregional recurrence in 39 patients with added nodal irradiation and 62 with breast irradiation alone."],
  ["p98-ma-events-3", "ma", "local-recurrence", "counts", "The trial recorded isolated in-breast recurrence in 33 patients with added nodal irradiation and 38 with breast irradiation alone."],
  ["p98-ma-events-4", "ma", "locoregional-recurrence", "counts", "The trial recorded regional recurrence alone in 5 patients with added nodal irradiation and 23 with breast irradiation alone."],
  ["p98-ma-events-5", "ma", "locoregional-recurrence", "counts", "One patient in each group had simultaneous local and regional recurrence."],
  ["p98-ma-events-6", "ma", "distant-metastasis", "counts", "The trial recorded distant recurrence in 118 patients with added nodal irradiation and 151 with breast irradiation alone."],
  ["p98-ma-events-7", "ma", "distant-metastasis", "counts", "The trial recorded distant recurrence first or concurrent with locoregional recurrence in 100 patients with added nodal irradiation and 118 with breast irradiation alone."],
  ["p98-ma-events-8", "ma", "distant-metastasis", "counts", "The trial recorded distant recurrence following locoregional recurrence in 18 patients with added nodal irradiation and 33 with breast irradiation alone."],
  ["p98-ma-events-9", "ma", "disease-free-survival", "counts", "The trial recorded any recurrence or contralateral breast cancer in 154 patients with added nodal irradiation and 195 with breast irradiation alone."],
  ["p98-ma-events-10", "ma", "recurrence-free-survival", "counts", "The trial recorded any recurrence in 134 patients with added nodal irradiation and 175 with breast irradiation alone."],
  ["p98-ma-events-11", "ma", "contralateral-breast-cancer", "counts", "The trial recorded contralateral breast cancer in 20 patients with added nodal irradiation and 20 with breast irradiation alone."],
  ["p98-ma-events-12", "ma", "overall-survival", "counts", "The trial recorded death from any cause in 155 patients with added nodal irradiation and 168 with breast irradiation alone."],
  ["p98-ma-events-13", "ma", "breast-cancer-mortality", "counts", "The trial recorded death from breast cancer in 93 patients with added nodal irradiation and 113 with breast irradiation alone."],
  ["p98-ma-events-14", "ma", "overall-survival", "counts", "The trial recorded death from another cancer in 32 patients with added nodal irradiation and 26 with breast irradiation alone."],
  ["p98-ma-events-15", "ma", "overall-survival", "counts", "The trial recorded cardiovascular death in 11 patients with added nodal irradiation and 11 with breast irradiation alone."],
  ["p98-ma-events-16", "ma", "overall-survival", "counts", "The trial recorded death from another cause in 8 patients with added nodal irradiation and 12 with breast irradiation alone."],
  ["p98-ma-events-17", "ma", "overall-survival", "counts", "The trial recorded death of unknown cause in 11 patients with added nodal irradiation and 6 with breast irradiation alone."],
  ["p98-ma-regional-rate", "ma", "locoregional-recurrence", "maDFS", "At ten years, regional recurrence was 0.7% with added nodal irradiation and 2.7% with breast irradiation alone."],
  ["p98-ma-no-radiation", "ma", "treatment-received", "adherence", "Nine patients assigned nodal irradiation and three assigned breast irradiation alone received no radiation."],
  ["p98-ma-crossover", "ma", "treatment-received", "adherence", "Of those assigned nodal irradiation, 19 received breast irradiation alone. In the control group, 5 received both."],
  ["p98-rt-pfs-median", "rt", "progression-free-survival", "delayed", "Median progression-free survival was 10.4 years with radiotherapy then PCV and 4 years with radiotherapy alone."],
  ["p98-rt-pfs-hr", "rt", "progression-free-survival", "delayed", "The hazard ratio for progression or death was 0.50 for radiotherapy then PCV versus radiotherapy alone."],
  ["p98-rt-pfs-5", "rt", "progression-free-survival", "delayed", "At 5 years, progression-free survival was 61% with radiotherapy then PCV and 44% with radiotherapy alone."],
  ["p98-rt-pfs-10", "rt", "progression-free-survival", "delayed", "At 10 years, progression-free survival was 51% with radiotherapy then PCV and 21% with radiotherapy alone."],
  ["p98-rt-pfs-histology", "rt", "progression-free-survival", "pathology", "The investigators described longer progression-free survival with added PCV across historical histological groups."],
  ["p98-rt-pfs-mutant", "rt", "progression-free-survival", "tissue", "Among patients with IDH1 R132H-positive tumours, progression-free survival was longer after radiotherapy then PCV than after radiotherapy alone."],
  ["p98-rt-os-median", "rt", "overall-survival", "delayed", "Median overall survival was 13.3 years with radiotherapy then PCV and 7.8 years with radiotherapy alone."],
  ["p98-rt-os-5", "rt", "overall-survival", "delayed", "At 5 years, overall survival was 72% with radiotherapy then PCV and 63% with radiotherapy alone."],
  ["p98-rt-os-10", "rt", "overall-survival", "delayed", "At 10 years, overall survival was 60% with radiotherapy then PCV and 40% with radiotherapy alone."],
  ["p98-rt-os-histology", "rt", "overall-survival", "pathology", "The authors described longer survival with added PCV across histological groups, but the astrocytoma finding was inconclusive."],
  ["p98-rt-os-mutant", "rt", "overall-survival", "tissue", "Among patients with IDH1 R132H-positive tumours, overall survival was longer after radiotherapy then PCV than after radiotherapy alone."],
  ["p98-rt-lost-all", "rt", "overall-survival", "lost", "In a sensitivity analysis treating all patients lost to follow-up as having died, the hazard ratio for death with added PCV was 0.72."],
  ["p98-rt-lost-pcv", "rt", "overall-survival", "lost", "In a sensitivity analysis counting losses as deaths only in the PCV group, the hazard ratio for death with added PCV was 0.85."],
  ["p98-rt-lost-balanced", "rt", "overall-survival", "lost", "In a sensitivity analysis balancing losses between groups, the hazard ratio for death with added PCV was 0.68."],
  ["p98-rt-pfs-adjusted-pcv", "rt", "progression-free-survival", "model", "For the time-varying PCV comparison, the adjusted hazard ratio in the progression-free survival model was 0.24."],
  ["p98-rt-pfs-adjusted-mixed", "prognosis", "progression-free-survival", "prognosis", "For oligodendroglioma versus oligoastrocytoma, the adjusted hazard ratio in the progression-free survival model was 0.58."],
  ["p98-rt-pfs-adjusted-astro", "prognosis", "progression-free-survival", "prognosis", "For oligodendroglioma versus astrocytoma, the adjusted hazard ratio in the progression-free survival model was 0.5."],
  ["p98-rt-pfs-adjusted-idh", "prognosis", "progression-free-survival", "prognosis", "For tumours with versus without the IDH1 R132H mutation, the adjusted hazard ratio in the progression-free survival model was 0.58."],
  ["p98-rt-os-adjusted-pcv", "rt", "overall-survival", "model", "For the time-varying PCV comparison, the adjusted hazard ratio in the overall survival model was 0.35."],
  ["p98-rt-os-adjusted-mixed", "prognosis", "overall-survival", "prognosis", "For oligodendroglioma versus oligoastrocytoma, the adjusted hazard ratio in the overall survival model was 0.35."],
  ["p98-rt-os-adjusted-astro", "prognosis", "overall-survival", "prognosis", "For oligodendroglioma versus astrocytoma, the adjusted hazard ratio in the overall survival model was 0.38."],
  ["p98-rt-os-adjusted-idh", "prognosis", "overall-survival", "prognosis", "For tumours with versus without the IDH1 R132H mutation, the adjusted hazard ratio in the overall survival model was 0.66."],
  ["p98-rt-os-adjusted-age", "prognosis", "overall-survival", "prognosis", "For age under 40 versus age 40 or older, the adjusted hazard ratio in the overall survival model was 0.5."],
  ["p98-rt-idh-median", "prognosis", "overall-survival", "tissue", "Median overall survival was 13.1 years with the mutation and 5.1 years without it, pooling treatment groups."],
  ["p98-rt-idh-pfs", "prognosis", "progression-free-survival", "tissue", "Patients with the mutation had longer progression-free survival across treatment groups."],
  ["p98-rt-radiation", "rt", "treatment-received", "adherence", "Radiotherapy met protocol or acceptable variation criteria in 93% of the combination group and 98% of the radiotherapy group."],
  ["p98-rt-pcv", "pcv", "treatment-received", "adherence", "In the combination group, 56% received chemotherapy per protocol."],
  ["p98-rt-brain-3", "pooled", "late-normal-tissue-effect", "late", "One patient had grade 3 late brain toxicity attributed to radiation in the pooled analysis."],
  ["p98-rt-brain-4", "pooled", "late-normal-tissue-effect", "late", "One patient had grade 4 late brain toxicity attributed to radiation in the pooled analysis."],
];

// The same limitation applies to the original abstract-only observations.
for (const [slice, result, claim, statement] of [
  [ax.slice, "axrt-z1071", "axrt-z1071", "There was no control arm omitting dissection. This paired diagnostic study cannot establish recurrence risk after sentinel surgery alone."],
  [op.slice, "wave11i-opbc-nsm-consensus-questions", "wave11i-opbc-nipple-margin-consensus", "There was no control group. A count of consensus votes cannot establish patient outcomes."],
]) {
  additions[slice].defeaters.push({
    id: "p98-" + result + "-no-control", target: { claim }, basis: { result },
    kind: "undercutting", status: "open", statement,
  });
}

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

// Keep grade-specific counts and denominators in one place. Both tables
// print the reference arm first. The typed groups put the intervention first.
for (const [result, r] of results) {
  const pcv = result.startsWith("p98-rt-tox-");
  if (!pcv && r.cohort !== "p98-ma-treated") continue;
  if (r.kind !== "observed-proportion" || r.groups.length !== 2) throw new Error("Unexpected safety row " + result);
  const [a, b] = r.groups;
  const counts = (g: typeof a) => g.numerator + " of " + g.denominator;
  readings.push([result, pcv ? "rt" : "ma", "adverse-event", pcv ? "tox" : "treated",
    r.endpoint + " was reported in " + counts(a) + (pcv ? " assigned radiotherapy then PCV and " : " given nodal irradiation and ")
      + counts(b) + (pcv ? " assigned radiotherapy alone." : " given breast irradiation alone.")]);
}

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 98 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  const single = r.groupBasis === "single-group" || result.startsWith("p98-z-") || route === "nsm";
  const randomized = r.groupBasis === "assigned-treatment" && r.endpointType !== "safety"
    && r.kind !== "observed-proportion" && r.kind !== "reported-percentage" && r.kind !== "effect-modification-claim";
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "exploratory" || r.analysis === "post-hoc") applicability.analysis = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  // The slice has two modern tumour types. Each reads the same historical
  // cohort with an explicit population caveat, as in its original OS claims.
  if (Array.isArray(population)) applicability.cancer = "The trial pooled historical grade 2 histologies. This is not an estimate for a single modern molecular subtype.";
  for (const situation of Array.isArray(population) ? population : [population]) {
    const id = result + (Array.isArray(population) ? "-" + situation.cancer : "") + "-claim";
    extra.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
      kind: r.endpointType === "safety" ? "safety" : route === "panel" ? "practice"
        : randomized ? "effect" : route === "prognosis" ? "prognosis" : "rate",
      evidence: [{
        result, direction: "supports", applicability,
        inference: route === "panel" ? "guideline" : single ? "single-arm" : route === "prognosis" ? "prognostic-association"
          : randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
          : r.groupBasis === "received-treatment" ? "observational-comparison" : "rate-description",
      }],
    });
    extra.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There is no concurrent control for this analysis. " + limit : limit,
    });
  }
}

export function appendPool98(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
