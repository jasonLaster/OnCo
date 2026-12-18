import { frHighAfterBev, parpNaive, resistant, sensitive } from "./ovarian-recurrent/situations";
import { response as ovarianResponse } from "./ovarian-maintenance/situations";
import { bindings as tnbcBindings } from "./tnbc-residual/bindings";
import { bindings as lungBindings } from "./metastatic-nsclc/bindings";
import { bindings as cdkBindings } from "./hr-positive-cdk46/bindings";
import { bindings as stageBindings } from "./nsclc-stage3/bindings";
import { bindings as ovarianBindings } from "./ovarian-maintenance/bindings";
import { bindings as resectedBindings } from "./nsclc-resected/bindings";
import { bindings as netBindings } from "./neuroendocrine-treatment/bindings";
import { bindings as headNeckBindings } from "./hnscc-treatment/bindings";
import { bindings as her2Bindings } from "./her2-residual/bindings";
import { wave9hBackfill } from "./ingestion-backfill-wave9-gi-gu-2026-12";
import { guMelHnsccBackfill } from "./ingestion-backfill-gu-mel-hnscc-2026-12";
import { ingestionBackfillWave8 } from "./ingestion-backfill-wave8-2026-12";
import { perioperativeBindings } from "./tnbc-residual/bindings-perioperative";
import type { ClaimInput, Cohort, Endpoint, EvidenceLine, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Each claim describes the cited analysis, without adding a treatment option.
// Repeated looks at the same participants are history on the updated claim.
export const pool01: Record<string, SliceAddition> = {};

type Reading = "comparison" | "subgroup" | "association" | "observed" | "rate" | "single";
const readings: Record<Reading, [ClaimInput["kind"], EvidenceLine["inference"]]> = {
  comparison: ["effect", "randomized-comparison"],
  subgroup: ["effect", "randomized-subgroup"],
  association: ["prognosis", "prognostic-association"],
  observed: ["effect", "observational-comparison"],
  rate: ["rate", "rate-description"],
  single: ["rate", "single-arm"],
};
const uncertain = { imprecise: "The confidence interval includes no difference." };
const exploratory = { analysis: "This analysis was exploratory or post hoc." };
const subgroup = { subgroup: "The result does not establish that this subgroup was prespecified." };
const immature = { immature: "Follow-up was incomplete at this analysis." };
const confounded = { confounded: "The groups may differ in baseline risk because treatment was not assigned at random." };
const prior = { superseded: "A later analysis replaces this estimate. It is included only to show how the estimate changed." };
const noDifference = "The interval allows for benefit or harm. This comparison does not establish equivalence.";
const interaction = "A test that finds no clear interaction cannot rule out differences between subgroups.";
const marker = "Response rates within a treated group cannot show whether the marker predicts benefit over other treatments.";
const prognosis = "This association describes prognosis. It cannot tell us whether changing treatment based on the marker helps.";
const toxicity = "Events during treatment can also reflect the underlying disease or other treatments.";
const noControl = "Without a control group, the outcome cannot be attributed to the treatment alone.";
const repeat = "These analyses share participants. Longer follow-up does not provide independent confirmation.";
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const radiation = (id: string) => ({ kind: "radiotherapy" as const, id });
const observation = (id: string) => ({ kind: "observation" as const, id });

function additions(name: string): SliceAddition {
  return pool01[name] ??= { bindings: [], claims: [], cohorts: [], defeaters: [] };
}

type Notes = EvidenceLine["applicability"];
function report(slice: SliceAddition, binding: ResultBindingInput, reading: Reading, statement: string,
  limit: string, applicability: Notes = {}, earlier: [string, Notes][] = [], uncontrolled = false) {
  const { result, population, endpoint, intervention, comparator, regimen, assay } = binding;
  const [kind, baseInference] = readings[reading];
  const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
  const id = "report-" + result;
  const single = reading === "single" || uncontrolled;
  const inference = single ? "single-arm" : baseInference;
  // SOLO1 and PRIMA enrol alternative eligibility branches. Keep the common
  // dimensions here and describe the eligibility restrictions in the claim.
  let situation: Situation;
  if (!Array.isArray(population)) situation = population;
  else if (result.startsWith("solo1-")) situation = { ...ovarianResponse, firstLineBevacizumab: ["not-given"] };
  else if (result === "prima-os-final") situation = ovarianResponse;
  else throw new Error(`Specify a claim population for ${result}`);
  slice.claims.push({
    id, statement, kind: safety ? "safety" : kind, situation, outcome: { endpoint },
    intervention, comparator, regimen, assay,
    evidence: [
      { result, direction: "supports", inference, applicability },
      ...earlier.map(([source, notes]): EvidenceLine => ({
        result: source, direction: "supports", inference, applicability: { ...notes, ...prior },
        overlapNote: "Earlier follow-up of the same trial participants, cited for the original estimate.",
      })),
    ],
  });
  slice.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual", statement: limit,
  });
}

type Arm = NonNullable<ResultBindingInput["intervention"]>;
function study(name: string, population: Situation, intervention: Arm, comparator: Arm,
  comparatorKind: ResultBindingInput["comparatorKind"], cohorts: Cohort[]) {
  const slice = additions(name);
  slice.cohorts.push(...cohorts);
  return (result: string, endpoint: Endpoint, reading: Reading, statement: string, limit: string,
    notes: Notes = {}, override: Partial<Omit<ResultBindingInput, "result" | "endpoint">> = {}, uncontrolled = false) => {
    const binding = { result, endpoint, population, intervention, comparator, comparatorKind, ...override };
    slice.bindings.push(binding);
    report(slice, binding, reading, statement, limit, notes, [], uncontrolled);
  };
}

const tn: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const neo: Situation = { ...tn, phase: ["neoadjuvant"] };
const mtn: Situation = { ...tn, phase: ["metastatic-first-line", "metastatic-later-line"] };
const breast: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant"] };
const crc: Situation = { cancer: "colorectal" };
const colon: Situation = { ...crc, primarySite: ["colon"] };
const mcrc: Situation = { ...crc, phase: ["metastatic-first-line", "metastatic-later-line"] };
const rect: Situation = { ...crc, primarySite: ["rectum"], phase: ["neoadjuvant"] };
const ov: Situation = { cancer: "ovarian" };
const lowGrade: Situation = { ...ov, ovarianGrade: ["low-grade"] };
const pancreas: Situation = { cancer: "pancreatic" };
const limited: Situation = { cancer: "limited-stage-sclc" };
const small: Situation = { cancer: "sclc" };
const lung: Situation = { cancer: "nsclc", phase: ["metastatic-first-line", "metastatic-later-line"] };
const resect: Situation = { cancer: "nsclc" };
const stage: Situation = { cancer: "nsclc", clinicalStage: ["III"] };

// PMID 25601342
{
  const add = study("nsclc-stage3", stage, ["cetuximab"], [], "observation", [
    { id: "rtog0617-cohort", description: "Eligible randomized patients with stage IIIA or IIIB non-small-cell lung cancer (modified intention to treat), cetuximab comparison", overlapsWith: ["siii-dose"], trial: "rtog-0617" },
    { id: "rtog0617-os-interaction-cohort", description: "Eligible randomized patients with stage IIIA or IIIB non-small-cell lung cancer (modified intention to treat), factorial interaction analysis", overlapsWith: ["siii-dose"], trial: "rtog-0617" },
  ]);
  add("rtog0617-ae", "adverse-event", "rate",
    "Severe toxicity was more frequent with cetuximab than without it during chemoradiotherapy in RTOG 0617.",
    "This comparison pools radiation doses and cannot isolate the effect of dose.");
  add("rtog0617-os-interaction", "overall-survival", "subgroup",
    "RTOG 0617 found no clear interaction between radiation dose and cetuximab use for overall survival.",
    interaction, exploratory);
}

// PMID 33271092
{
  const add = study("colon-adjuvant", colon, [strategy("shorter-oxaliplatin-course")], [strategy("longer-oxaliplatin-course")], "active", []);
  add("idea-duration-dfs-interaction", "disease-free-survival", "subgroup",
    "In IDEA, the disease-free survival comparison of shorter and longer chemotherapy differed by regimen.",
    "Random assignment to duration does not make the choice of regimen random.");
}

// PMID 37071094
{
  const add = study("metastatic-colorectal", mcrc, ["panitumumab"], ["bevacizumab"], "active", [
    { id: "paradigm-side-cohort", description: "Overall population (802 patients)", n: 802, containedIn: "mcrc-paradigm", trial: "paradigm" },
  ]);
  add("paradigm-side-os-subgroups", "overall-survival", "subgroup",
    "In PARADIGM, the authors reported no clear overall survival advantage of panitumumab over bevacizumab for right-sided tumours.",
    "An inconclusive result on the right does not by itself prove that treatment works differently by side.");
}

// PMID 36735893
{
  const add = study("metastatic-nsclc", lung, ["pembrolizumab"], [], "placebo", [
    { id: "keynote407-safety-cohort", description: "As-treated population", containedIn: "keynote-407-itt", trial: "keynote-407" },
  ]);
  add("keynote407-safety-ae", "adverse-event", "rate",
    "In treated patients with metastatic squamous lung cancer, severe adverse events were slightly more frequent with pembrolizumab plus chemotherapy than with placebo plus chemotherapy.",
    toxicity);
}

// PMID 36716407
{
  const add = study("ovarian-recurrent", frHighAfterBev, ["mirvetuximab-soravtansine"], [], "none", []);
  add("soraya-followup-os", "overall-survival", "single",
    "In SORAYA, median overall survival with mirvetuximab soravtansine was 13.8 months at this analysis.",
    "There was no control group and fewer than half the survival events had occurred.", immature);
}

// PMID 37272513
{
  const add = study("nsclc-resected", resect, ["pembrolizumab"], [], "placebo", [
    { id: "keynote671-immune-cohort", description: "Randomized participants who received at least one dose, as-treated population", containedIn: "keynote-671-itt", trial: "keynote-671" },
  ]);
  const resectable: Situation = { ...resect, phase: ["neoadjuvant"], lungStage: ["II", "IIIA", "IIIB"] };
  add("p174-kn671-histology", "event-free-survival", "subgroup",
    "In KEYNOTE-671, the authors described a similar event-free survival benefit from perioperative pembrolizumab in squamous and nonsquamous lung cancer.",
    "The report gives no interaction test here. A similar pattern cannot rule out differences between groups.", { ...exploratory, ...immature }, { population: resectable });
  add("p174-kn671-pdl1", "event-free-survival", "subgroup",
    "In KEYNOTE-671, the authors described a larger relative event-free survival benefit from perioperative pembrolizumab at higher PD-L1 levels.",
    "The estimates overlap. Without a formal interaction test the pattern cannot establish that PD-L1 predicts benefit.", { ...exploratory, ...immature },
    { population: resectable, assay: "PD-L1 IHC 22C3 pharmDx (TPS)" });
  add("keynote671-immune-ae", "adverse-event", "rate",
    "Severe potentially immune-mediated events or infusion reactions were more frequent with perioperative pembrolizumab than with placebo.",
    "The combined category does not isolate immune toxicity from infusion reactions.");
}

// PMID 37272534
{
  const add = study("rectal-neoadjuvant", rect, [strategy("folfox-selective-chemoradiation")], [strategy("chemoradiation")], "active", []);
  add("p166-pro-htn", "adverse-event", "rate",
    "In PROSPECT for rectal cancer, clinicians reported grade 3 or higher hypertension before surgery in 2.9% with the FOLFOX strategy and 1.7% with chemoradiotherapy.",
    "Patients on the FOLFOX strategy spent longer on treatment before surgery.");
  add("prospect-preop-ae", "adverse-event", "rate",
    "In PROSPECT, severe adverse events before surgery were more frequent with the FOLFOX strategy than with chemoradiotherapy.",
    "The FOLFOX group had a longer treatment period in which events could occur.");
}

// PMID 28642008
{
  const add = study("sclc-treatment", limited, [radiation("twice-daily")], [radiation("once-daily")], "active", [
    { id: "convert-toxicity-cohort", description: "Chemotherapy toxicity population", overlapsWith: ["sclc-convert"], trial: "convert" },
  ]);
  add("convert-toxicity-ae", "adverse-event", "rate",
    "In CONVERT, grade 4 neutropenia was more frequent with twice-daily than once-daily radiotherapy during chemotherapy.",
    "These patients received chemotherapy as well, so the rates do not describe radiation alone.");
}

// PMID 33872070
{
  const add = study("metastatic-nsclc", lung, ["pembrolizumab"], [strategy("chemotherapy")], "active", [
    { id: "keynote024-safety-cohort", description: "As-treated population", containedIn: "keynote-024-itt", trial: "keynote-024-189" },
  ]);
  add("keynote024-safety-ae", "adverse-event", "rate",
    "In KEYNOTE-024, severe treatment-related events were less frequent with pembrolizumab than with chemotherapy.",
    "These rates count events attributed to treatment and exclude other events.");
}

// PMID 35657320
{
  const add = study("colon-adjuvant", colon, [strategy("ctdna-guided")], [strategy("standard-management")], "active", [
    { id: "dynamic-toxicity-cohort", description: "Patients with stage II colon cancer in the intention-to-treat population given adjuvant chemotherapy", containedIn: "dynamic-itt", trial: "dynamic" },
  ]);
  add("dynamic-toxicity-stop", "treatment-discontinuation", "rate",
    "In DYNAMIC, some patients in each strategy group stopped chemotherapy because of toxicity.",
    "The denominators include only patients who received chemotherapy, a group selected after randomization.");
}

// PMID 35108059
{
  const add = study("nsclc-stage3", stage, ["durvalumab"], [], "placebo", []);
  add("pacific-deaths-ae", "adverse-event", "rate",
    "In PACIFIC, deaths attributed solely to an adverse event occurred in both the durvalumab and placebo groups.",
    "The table separates deaths attributed to both disease and an adverse event. Attribution to an event does not establish drug causation.", exploratory);
}

// PMID 37883738
{
  const add = study("rectal-neoadjuvant", rect, [strategy("induction-before-chemoradiation")], [strategy("consolidation-after-chemoradiation")], "active", []);
  add("opra-sequence-os", "overall-survival", "rate",
    "OPRA reported similar five-year overall survival with induction and consolidation chemotherapy.",
    "Similar estimates alone do not prove that the sequences are equivalent.");
}

// PMID 36661037
{
  const add = study("rectal-neoadjuvant", rect, [strategy("short-course-rt-then-chemotherapy")], [strategy("long-course-chemoradiation")], "active", [
    { id: "rapido-followup-cohort", description: "All eligible randomized patients in RAPIDO", containedIn: "rapido-randomized", trial: "rapido" },
  ]);
  add("rapido-followup-os", "overall-survival", "comparison",
    "RAPIDO found no clear overall survival difference between the short-course strategy and long-course chemoradiotherapy.",
    noDifference, uncertain);
}

// PMID 41512219
{
  const scotWhole: Situation = { cancer: "colorectal", primarySite: ["colon", "rectum"], phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["II", "III"] };
  const add = study("colon-adjuvant", scotWhole, [strategy("shorter-oxaliplatin-course")], [strategy("longer-oxaliplatin-course")], "active", []);
  add("scot-regimen-os-subgroups", "overall-survival", "subgroup",
    "In SCOT, the authors found no obvious imbalance in prognostic factors to explain the apparent variation in overall survival by regimen with shorter treatment.",
    "Other differences between patients receiving the regimens could still explain the pattern.",
    { subgroup: "Patients and clinicians chose CAPOX or FOLFOX before randomization. SCOT randomized treatment duration, so differences between regimens may reflect who received each one." });
}

// PMID 27717299
{
  const add = study("ovarian-recurrent", sensitive, ["niraparib"], [], "placebo", [
    { id: "nova-platelets-cohort", description: "Patients with platinum-sensitive recurrent ovarian cancer" },
  ]);
  add("nova-platelets-ae", "adverse-event", "rate",
    "In recurrent platinum-sensitive ovarian cancer, severe thrombocytopenia occurred in 33.8% of patients receiving niraparib.",
    "The cited figure describes the niraparib arm alone and cannot quantify the excess over placebo.");
}

// PMID 35660797
{
  const add = study("rectal-neoadjuvant", rect, ["dostarlimab"], [], "none", [
    { id: "dostarlimab-safety-cohort", description: "All 16 patients with mismatch repair-deficient locally advanced rectal adenocarcinoma enrolled and treated", n: 16, containedIn: "cercek-rectal", overlapsWith: ["cercek-first"] },
  ]);
  add("dostarlimab-safety-ae", "adverse-event", "single",
    "In the initial rectal cancer series, most patients reported an adverse event during dostarlimab treatment, with none graded severe or higher.",
    "The small uncontrolled series cannot exclude uncommon serious harms.");
}

// PMID 35857659
{
  const add = study("metastatic-tnbc", mtn, ["pembrolizumab"], [], "placebo", [
    { id: "keynote355-safety-cohort", description: "Patients with previously untreated advanced triple-negative breast cancer in the safety analysis", containedIn: "mtnbc-keynote-355", trial: "keynote-355" },
  ]);
  add("keynote355-safety-ae", "adverse-event", "rate",
    "In advanced triple-negative breast cancer, severe treatment-related adverse events were common with either pembrolizumab or placebo added to chemotherapy.",
    "Both groups received chemotherapy, so neither rate describes pembrolizumab alone.");
}

// PMID 36252167
{
  const add = study("ovarian-maintenance", { ...ov, clinicalStage: ["III", "IV"] }, ["bevacizumab"], [], "placebo", [
    { id: "gog218-unfavourable-cohort", description: "Stage III or IV ovarian, fallopian tube or primary peritoneal cancer assessable for CA-125 kinetics (GOG-0218, bevacizumab concurrent-maintenance versus placebo arms), unfavourable KELIM", containedIn: "gog218-kelim", trial: "gog-0218-icon7" },
  ]);
  add("gog218-unfavourable-pfs", "progression-free-survival", "subgroup",
    "In the unfavourable KELIM subgroup, time without progression favoured concurrent and maintenance bevacizumab over placebo.",
    "A subgroup defined by marker changes during treatment cannot establish whom to select before treatment.", exploratory);
}

// PMID 38913881
{
  const add = study("tnbc-residual", neo, ["pembrolizumab"], [], "placebo", []);
  add("keynote522-questionnaires-qol", "quality-of-life", "rate",
    "In the neoadjuvant phase of KEYNOTE-522, quality-of-life questionnaire compliance was similar between treatment groups.",
    "Completion measures data availability and cannot establish that patients felt equally well.");
  add("keynote522-questionnaires-qol-subgroups", "quality-of-life", "subgroup",
    "KEYNOTE-522 investigators described similar patient-reported quality-of-life results in the PD-L1-positive subgroup and the full analysis set.",
    "These populations overlap and the description provides no formal test of interaction.", {}, { assay: "PD-L1 IHC 22C3 pharmDx" });
}

// PMID 35123694
{
  const add = study("ovarian-recurrent", lowGrade, ["trametinib"], [strategy("standard-care")], "active", [
    { id: "logs-cohort", description: "Recurrent low-grade serous ovarian or peritoneal carcinoma after at least one platinum regimen (GOG 281/LOGS), intention to treat" },
    { id: "logs-stop-cohort", description: "GOG 281 safety population", overlapsWith: ["logs-cohort"] },
  ]);
  add("logs-pfs", "progression-free-survival", "comparison",
    "In recurrent low-grade serous carcinoma, trametinib prolonged time without progression compared with standard care.",
    "The result applies to low-grade serous disease after platinum and cannot be extended to high-grade tumours.");
  add("logs-os", "overall-survival", "rate",
    "Median overall survival in GOG 281 was numerically longer on trametinib than on standard care.",
    "The reported interval for the death hazard ratio includes no difference.", immature);
  add("logs-stop", "treatment-discontinuation", "rate",
    "More patients stopped trametinib than standard care because of toxicity in GOG 281.",
    "Stopping treatment also depends on how side effects are managed.");
  add("logs-pfs-interaction", "progression-free-survival", "subgroup",
    "GOG 281 found no clear interaction between mutation status and trametinib treatment for time without progression.",
    interaction);
}

// PMID 37643382
{
  const add = study("ovarian-recurrent", sensitive, ["atezolizumab"], [], "placebo", [
    { id: "atalante-cohort", description: "Platinum-sensitive first or second relapse of non-mucinous epithelial ovarian cancer, all randomised (ATALANTE/ENGOT-ov29)" },
    { id: "atalante-ae-cohort", description: "ATALANTE safety population", overlapsWith: ["atalante-cohort"] },
  ]);
  add("atalante-pfs", "progression-free-survival", "comparison",
    "In ATALANTE, adding atezolizumab to chemotherapy and bevacizumab did not meet the progression-free survival objective in all randomized patients.",
    "The nominal result did not meet the trial criterion for this co-primary endpoint.");
  add("atalante-os", "overall-survival", "comparison",
    "ATALANTE reported a numerically lower hazard of death with atezolizumab than with placebo alongside chemotherapy and bevacizumab.",
    noDifference, { ...uncertain, ...immature });
  add("atalante-ae", "adverse-event", "rate",
    "In ATALANTE, severe adverse events occurred at similar rates in the atezolizumab and placebo groups.",
    "Overall rates can obscure differences in the types of events experienced.");
  add("atalante-pfs-interaction", "progression-free-survival", "subgroup",
    "ATALANTE found no clear evidence that age modified the effect of atezolizumab on time without progression.",
    interaction, exploratory);
}

// PMID 29378733
{
  const add = study("tnbc-residual", neo, [observation("lehmann-subtype")], [], "none", [
    { id: "lehmann-response-cohort", description: "Patients with triple-negative breast cancer and available RNAseq treated with neoadjuvant carboplatin and docetaxel", trial: "nct01560663" },
  ]);
  add("lehmann-response-pcr", "pathologic-complete-response", "association",
    "Among patients given carboplatin and docetaxel, pathological complete response varied by Lehmann subtype and was highest in the basal-like BL1 group.",
    marker, exploratory, {}, true);
}

// PMID 31796517
{
  const add = study("tnbc-residual", neo, [observation("hr-deficient")], [observation("hr-proficient")], "active", [
    { id: "platinum-hrd-cohort", description: "Patients with stage I to III triple-negative breast cancer pooled from five neoadjuvant platinum-based phase II trials" },
  ]);
  add("platinum-hrd-pcr", "pathologic-complete-response", "association",
    "In pooled platinum studies, homologous recombination deficiency was associated with higher odds of pathological complete response.",
    "The pooled association does not compare platinum with a non-platinum regimen.", {}, {}, true);
}

// PMID 33599688
{
  const add = study("tnbc-residual", neo, [observation("nonbasal")], [observation("basal")], "active", [
    { id: "brightness-pam50-cohort", description: "482 women with stage II to III triple-negative breast cancer and evaluable RNA sequencing", n: 482, containedIn: "brightness-itt", trial: "brightness" },
  ]);
  add("brightness-pam50-pcr", "pathologic-complete-response", "association",
    "In the BrighTNess sequencing group, the bivariable model linked nonbasal-like tumours to higher odds of pathological complete response than basal-like tumours.",
    "The model includes only patients with evaluable RNA and does not isolate a treatment effect.");
}

// PMID 33963012
{
  const add = study("tnbc-residual", neo, [observation("fall-in-pd1-positive-cd4")], [observation("rise-in-pd1-positive-cd4")], "active", [
    { id: "paired-biopsies-cohort", trial: "nct01815242", description: "WSG-ADAPT-TN paired tumour biopsies" },
  ]);
  add("paired-biopsies-pcr", "pathologic-complete-response", "association",
    "In paired tumour biopsies, falling counts of PD1-positive CD4 cells were associated with lower odds of pathological complete response than rising counts.",
    "The change was measured during treatment and cannot guide the initial choice of treatment.", exploratory);
}

// PMID 34638323
{
  const add = study("tnbc-residual", neo, [observation("io-signature-positive")], [observation("io-signature-negative")], "active", [
    { id: "durvalumab-signature-cohort", description: "Patients with stage I to III triple-negative breast cancer treated with neoadjuvant durvalumab and chemotherapy", trial: "nct02489448" },
  ]);
  add("durvalumab-signature-pcr", "pathologic-complete-response", "association",
    "A positive immune gene signature was associated with higher odds of pathological complete response during durvalumab and chemotherapy.",
    "There was no control group here to show whether the signature predicts benefit specifically from durvalumab.", {}, {}, true);
}

// PMID 35377948
{
  const add = study("tnbc-residual", neo, [observation("tumour-mutation-burden")], [], "none", [
    { id: "basal-tmb-cohort", description: "Basal-like triple-negative breast cancer, durvalumab plus chemotherapy" },
  ]);
  add("basal-tmb-pcr", "pathologic-complete-response", "association",
    "In basal-like tumours treated with durvalumab and chemotherapy, mutation burden was associated with pathological complete response.",
    "The fitted model does not establish a threshold for selecting treatment.", {}, {}, true);
}

// PMID 40590696
{
  const add = study("tnbc-residual", neo, [observation("radiologic-complete-response")], [observation("incomplete-imaging-response")], "active", [
    { id: "mri-training-cohort", description: "Training set (175 patients), multivariable logistic model", n: 175},
  ]);
  add("mri-training-pcr", "pathologic-complete-response", "association",
    "In the training sample, complete response on MRI was associated with higher odds of pathological complete response.",
    "A training model cannot establish that imaging can safely replace pathological assessment.");
}

// PMID 40736162
{
  const add = study("tnbc-residual", neo, [observation("early-shrinkage-above-cutoff")], [observation("early-shrinkage-below-cutoff")], "active", [
    { id: "early-shrinkage-cohort", description: "90 women with triple-negative breast cancer treated with neoadjuvant chemoimmunotherapy at one center, training set", n: 90},
  ]);
  add("early-shrinkage-pcr", "pathologic-complete-response", "association",
    "In a single-centre training set, greater early tumour shrinkage was associated with higher odds of pathological complete response after chemoimmunotherapy.",
    "The threshold may perform differently in a new population.");
}

// PMID 26933849
{
  const add = study("ovarian-maintenance", ov, [strategy("weekly-paclitaxel-carboplatin")], [strategy("three-weekly-paclitaxel-carboplatin")], "active", [
    { id: "weekly-paclitaxel-cohort", description: "Intention-to-treat, 692 patients with newly diagnosed ovarian, fallopian tube or primary peritoneal cancer", trial: "nct01167712" },
    { id: "weekly-paclitaxel-ae-cohort", description: "Patients evaluable for safety", overlapsWith: ["weekly-paclitaxel-cohort"], trial: "nct01167712" },
  ]);
  add("weekly-paclitaxel-pfs", "progression-free-survival", "comparison",
    "With carboplatin for newly diagnosed ovarian cancer, weekly paclitaxel did not clearly prolong time without progression compared with the less frequent schedule.",
    noDifference, uncertain);
  add("weekly-paclitaxel-os", "overall-survival", "comparison",
    "The updated overall survival analysis did not show a clear difference between paclitaxel schedules.",
    noDifference, { ...uncertain, ...immature });
  add("weekly-paclitaxel-ae", "adverse-event", "rate",
    "Severe anaemia was more frequent with weekly paclitaxel than with the less frequent schedule alongside carboplatin.",
    "The analysis covers patients evaluable for safety and only this particular toxicity.");
  add("weekly-paclitaxel-pfs-interaction", "progression-free-survival", "subgroup",
    "The progression-free survival comparison of paclitaxel schedules differed according to whether patients chose bevacizumab.",
    "Patients chose whether to receive bevacizumab, so other differences may explain the interaction.");
}

// PMID 28632865
{
  const add = study("metastatic-colorectal", mcrc, ["cetuximab"], ["bevacizumab"], "active", [
    { id: "biologic-first-line-cohort", description: "Previously untreated advanced or metastatic KRAS wild-type (exon 2) colorectal cancer" },
  ]);
  add("biologic-first-line-os", "overall-survival", "comparison",
    "With first-line chemotherapy for advanced KRAS wild-type colorectal cancer, overall survival did not clearly differ between cetuximab and bevacizumab.",
    noDifference, uncertain);
  add("biologic-first-line-ae", "adverse-event", "single",
    "More than half the patients across the cetuximab and bevacizumab groups reported severe adverse events.",
    "The pooled rate provides no separate control group for comparing the biologic agents.", {}, { intervention: [strategy("pooled-biologic-arms")], comparator: [], comparatorKind: "none" });
  add("biologic-first-line-os-interaction", "overall-survival", "subgroup",
    "The trial found no clear interaction between chemotherapy backbone and biologic agent for overall survival.",
    interaction, exploratory);
}

// PMID 24954781
{
  const add = study("pancreatic-first", pancreas, [strategy("sequential-vaccine-chemotherapy")], ["gemcitabine", "capecitabine"], "active", [
    { id: "telomerase-vaccine-cohort", description: "Treatment-naive locally advanced or metastatic pancreatic cancer, intention to treat" },
    { id: "telomerase-vaccine-ae-cohort", description: "Treatment-naive locally advanced or metastatic pancreatic cancer, safety population", overlapsWith: ["telomerase-vaccine-cohort"] },
    { id: "telomerase-vaccine-os-interaction-cohort", description: "Treatment-naive locally advanced or metastatic pancreatic cancer", overlapsWith: ["telomerase-vaccine-cohort"] },
  ]);
  add("telomerase-vaccine-os", "overall-survival", "comparison",
    "Sequential chemoimmunotherapy did not clearly improve overall survival over gemcitabine and capecitabine alone in advanced pancreatic cancer.",
    noDifference, uncertain);
  add("telomerase-vaccine-ae", "adverse-event", "rate",
    "Severe neutropenia occurred with chemotherapy alone and with both vaccine schedules.",
    "The rates cannot distinguish effects of the vaccine from effects of chemotherapy.", {}, { intervention: [strategy("vaccine-schedules")], comparator: ["gemcitabine", "capecitabine"], comparatorKind: "active" });
  add("telomerase-vaccine-os-interaction", "overall-survival", "subgroup",
    "The investigators found no clear evidence that the overall survival comparison of vaccine strategies and chemotherapy varied by tumour stage.",
    interaction, {}, { intervention: [strategy("vaccine-schedules")], comparator: ["gemcitabine", "capecitabine"], comparatorKind: "active" });
}

// PMID 36230495
{
  const add = study("tnbc-residual", neo, [observation("germline-brca-carrier")], [observation("noncarrier")], "active", [
    { id: "brca-response-cohort", description: "Stage I to III triple-negative breast cancer treated with neoadjuvant chemotherapy at one centre" },
  ]);
  add("brca-response-pcr", "pathologic-complete-response", "association",
    "In a single-centre series, germline BRCA carriers had a higher pathological complete response rate after chemotherapy than noncarriers.",
    marker);
}

// PMID 39028667
{
  const add = study("colon-adjuvant", crc, [strategy("fit-screening")], [], "observation", [
    { id: "fit-mortality-cohort", description: "10,711 Kaiser Permanente members aged 52 to 85 years: 1,103 who died of colorectal cancer and 9,608 matched people without it", n: 10711},
  ]);
  add("fit-mortality-dss", "disease-specific-survival", "association",
    "In a matched case-control study, stool blood testing was associated with lower odds of colorectal cancer death than no screening.",
    "People who completed screening may differ from those who did not in other aspects of care.");
}

// PMID 38245661
{
  const add = study("ovarian-recurrent", ov, ["paclitaxel"], ["olaparib"], "active", [
    { id: "octova-cohort", description: "Ovarian, fallopian tube or primary peritoneal cancer relapsed within 12 months of platinum, UK (OCTOVA), intention to treat" },
    { id: "octova-ae-cohort", description: "OCTOVA treated patients", overlapsWith: ["octova-cohort"] },
  ]);
  add("octova-pfs", "progression-free-survival", "comparison",
    "In OCTOVA, weekly paclitaxel did not show a clear difference from olaparib in time without progression.",
    "Even the narrower interval used in this trial included no difference.", uncertain);
  add("octova-os", "overall-survival", "rate",
    "At a year in OCTOVA, the proportion alive was numerically lower with olaparib plus cediranib than with either single agent.",
    "A landmark comparison cannot establish a difference over the whole follow-up period.", {}, { intervention: [strategy("octova-three-arms")], comparator: [], comparatorKind: "none" });
  add("octova-ae", "adverse-event", "rate",
    "OCTOVA reported a higher percentage of severe anaemia events with olaparib alone than with olaparib plus cediranib.",
    "The report describes events, so the percentages should not be read as individual risks.", {}, { intervention: ["olaparib"], comparator: [strategy("olaparib-cediranib")], comparatorKind: "active" });
}

// PMID 27604504
{
  const add = study("metastatic-nsclc", lung, [strategy("supportive-care")], [radiation("whole-brain-with-supportive-care")], "active", [
    { id: "quartz-brain-cohort", description: "Non-small-cell lung cancer with brain metastases unsuitable for surgery or stereotactic radiotherapy, intention to treat", trial: "quartz" },
  ]);
  add("quartz-brain-os", "overall-survival", "comparison",
    "In QUARTZ, adding whole-brain radiotherapy to supportive care did not clearly change overall survival for patients unsuitable for surgery or stereotactic treatment.",
    noDifference, uncertain);
  add("quartz-brain-ae", "adverse-event", "rate",
    "Patients in both QUARTZ groups reported serious adverse events.",
    "Counts alone do not tell us how many events were caused by radiation.");
  add("quartz-brain-os-interaction", "overall-survival", "subgroup",
    "QUARTZ reported an interaction between age and treatment for overall survival.",
    "The interaction alone does not define an age cutoff for treatment.", exploratory);
}

// PMID 31262657
{
  const add = study("metastatic-colorectal", mcrc, [strategy("regorafenib-dose-escalation")], [strategy("standard-regorafenib-dose")], "active", [
    { id: "redos-cohort", description: "116 evaluable patients with refractory metastatic colorectal cancer (54 dose escalation, 62 standard dose)", n: 116, trial: "nct02368886" },
  ]);
  add("redos-received", "treatment-received", "comparison",
    "In ReDOS, more evaluable patients started the third cycle with regorafenib dose escalation than with standard dosing.",
    "Reaching another cycle reflects both disease control and tolerability.");
  add("redos-os", "overall-survival", "comparison",
    "ReDOS reported a numerically lower hazard of death with dose escalation than with standard dosing.",
    noDifference, uncertain);
  add("redos-ae", "adverse-event", "rate",
    "Serious adverse events were reported less often with regorafenib dose escalation than with standard dosing among evaluable patients.",
    "The comparison includes events regardless of their attribution to regorafenib.");
  add("redos-received-interaction", "treatment-received", "subgroup",
    "ReDOS investigators pooled the clobetasol groups after finding no clear interaction with regorafenib dosing strategy.",
    interaction);
}

// PMID 19269519
{
  const add = study("rectal-neoadjuvant", rect, [radiation("preoperative")], [strategy("selective-postoperative-chemoradiation")], "active", [
    { id: "rectal-preop-cohort", description: "Patients with operable adenocarcinoma of the rectum, all randomised" },
    { id: "rectal-preop-ae-cohort", description: "Patients who had an anterior resection", overlapsWith: ["rectal-preop-cohort"] },
  ]);
  add("rectal-preop-local", "local-recurrence", "comparison",
    "In operable rectal cancer, preoperative radiotherapy reduced local recurrence compared with selective postoperative chemoradiotherapy.",
    "Local recurrence counts failures in the treated area and misses distant relapses.");
  add("rectal-preop-os", "overall-survival", "comparison",
    "The comparison of preoperative radiotherapy and selective postoperative chemoradiotherapy showed no clear difference in overall survival.",
    noDifference, uncertain);
  add("rectal-preop-ae", "adverse-event", "rate",
    "Clinical anastomotic leak rates were similar after anterior resection in the preoperative and selective postoperative groups.",
    "The estimate excludes patients who did not undergo anterior resection.");
  add("rectal-preop-local-interaction", "local-recurrence", "subgroup",
    "The local recurrence analysis found no clear interaction between treatment and circumferential margin status.",
    "Margin status is measured after treatment and cannot define a baseline treatment group.");
}

// PMID 37578666
{
  const add = study("tnbc-residual", neo, ["carboplatin"], [], "observation", [
    { id: "nacatrine-cohort", description: "Women with stage II or III triple-negative breast cancer randomised to neoadjuvant chemotherapy at one Brazilian centre", trial: "nct02978495" },
  ]);
  add("nacatrine-pcr", "pathologic-complete-response", "comparison",
    "In NACATRINE, the higher pathological complete response rate with carboplatin fell short of the prespecified improvement.",
    "A numerical difference alone does not mean the trial met its goal.");
  add("nacatrine-os", "overall-survival", "rate",
    "NACATRINE found no clear difference in three-year overall survival with or without carboplatin.",
    "The reported hazard ratio interval allows substantial effects in either direction.");
  add("nacatrine-stop", "treatment-discontinuation", "rate",
    "NACATRINE reported similar rates of permanent discontinuation with and without carboplatin.",
    "Stopping therapy does not capture toxicity managed by reducing or delaying doses.");
  add("nacatrine-pcr-interaction", "pathologic-complete-response", "subgroup",
    "NACATRINE found no clear interaction between BRCA status and carboplatin for pathological complete response.",
    "The wide interaction interval leaves substantial uncertainty about differences by BRCA status.", exploratory);
}

// PMID 22356322
{
  const add = study("colon-adjuvant", crc, [observation("adenomas-removed")], [observation("nonadenomatous-polyps")], "active", [
    { id: "polyp-followup-cohort", description: "National Polyp Study patients with and without adenomas" },
  ]);
  add("polyp-followup-dss", "disease-specific-survival", "association",
    "The National Polyp Study found no clear difference in colorectal cancer mortality during the first decade between patients with removed adenomas and those with only nonadenomatous polyps.",
    "Few deaths left a very wide interval, and both groups underwent colonoscopy.");
}

// PMID 29298117
{
  const add = study("metastatic-tnbc", mtn, [observation("higher-tumour-fraction")], [observation("lower-tumour-fraction")], "active", [
    { id: "plasma-fraction-cohort", description: "Patients with metastatic triple-negative breast cancer" },
  ]);
  add("plasma-fraction-os", "overall-survival", "association",
    "In metastatic triple-negative breast cancer, a higher plasma tumour fraction was associated with a higher hazard of death during follow-up from the first blood draw.",
    prognosis);
}

// PMID 29791287
{
  const add = study("tnbc-residual", neo, [observation("brca-mutated")], [observation("brca-wild-type")], "active", [
    { id: "genotyped-brca-cohort", description: "Genotyped triple-negative breast cancer, all arms", trial: "nct00567554" },
  ]);
  add("genotyped-brca-pcr", "pathologic-complete-response", "association",
    "Across treatment arms, genotyped patients with a BRCA mutation had higher pathological complete response rates than those without a mutation.",
    "Pooling the arms cannot establish whether BRCA status modifies the effect of bevacizumab.");
}

// PMID 31070691
{
  const add = study("colon-adjuvant", crc, [observation("ctdna-positive")], [observation("ctdna-negative")], "active", [
    { id: "plasma-postop-cohort", description: "94 patients with a day 30 plasma sample taken before adjuvant chemotherapy", n: 94},
  ]);
  add("plasma-postop-rfs", "recurrence-free-survival", "association",
    "Patients with detectable tumour DNA in plasma before adjuvant chemotherapy had shorter recurrence-free survival than those with a negative result.",
    prognosis);
}

// PMID 31621801
{
  const add = study("colon-adjuvant", colon, [observation("ctdna-positive")], [observation("ctdna-negative")], "active", [
    { id: "colon-postop-cohort", description: "96 patients with stage III colon cancer who had surgery and planned adjuvant chemotherapy", n: 96},
  ]);
  add("colon-postop-ttr", "time-to-recurrence", "association",
    "In resected stage III colon cancer, detectable circulating tumour DNA after surgery was associated with a higher recurrence hazard.",
    prognosis);
}

// PMID 36056374
{
  const add = study("tnbc-residual", neo, [observation("higher-stromal-tils")], [observation("lower-stromal-tils")], "active", [
    { id: "adapt-infiltrate-cohort", description: "286 patients in WSG-ADAPT TN with 3-week sTIL status", n: 286, overlapsWith: ["adapt-regimens-cohort"], trial: "nct01815242" },
  ]);
  add("adapt-infiltrate-pcr", "pathologic-complete-response", "association",
    "Higher stromal lymphocyte levels early during treatment were associated with higher odds of pathological complete response in WSG-ADAPT-TN.",
    "This on-treatment measurement cannot select patients before chemotherapy starts.");
}

// PMID 36646802
{
  const add = study("colon-adjuvant", crc, [observation("ctdna-positive")], [observation("ctdna-negative")], "active", [
    { id: "galaxy-postop-cohort", description: "1,039 patients with clinical stage II to IV or recurrent colorectal cancer who had curative-intent surgery and a 4-week ctDNA result", n: 1039, trial: "circulate-japan" },
  ]);
  add("galaxy-postop-dfs", "disease-free-survival", "association",
    "In GALAXY, patients with detectable circulating tumour DNA after surgery had shorter disease-free survival than those with a negative result.",
    prognosis, exploratory);
}

// PMID 37055640
{
  const add = study("nsclc-resected", resect, [observation("ctdna-negative")], [observation("ctdna-detected")], "active", [
    { id: "tracerx-plasma-cohort", description: "Single-primary adenocarcinoma", trial: "tracerx" },
  ]);
  add("tracerx-plasma-os", "overall-survival", "association",
    "In the TRACERx adenocarcinoma analysis, patients with undetectable preoperative tumour DNA had higher two-year overall survival than those with low detectable levels.",
    prognosis, exploratory);
}

// PMID 37079312
{
  const add = study("colon-adjuvant", crc, [observation("ctdna-positive")], [observation("ctdna-negative")], "active", [
    { id: "methylation-postop-cohort", description: "255 patients with a plasma sample about 1 month after surgery", n: 255},
  ]);
  add("methylation-postop-rfs", "recurrence-free-survival", "association",
    "In the methylation assay study, detectable tumour DNA about a month after surgery was associated with worse recurrence-free survival.",
    prognosis);
}

// PMID 37581616
{
  const add = study("ovarian-recurrent", lowGrade, [observation("kras-mutated")], [observation("kras-wild-type")], "active", [
    { id: "milo-kras-cohort", description: "Recurrent or persistent low-grade serous ovarian or peritoneal cancer with tumour sequencing (MILO/ENGOT-ov11), binimetinib arm" },
  ]);
  add("milo-kras-orr", "objective-response", "association",
    "In the sequenced binimetinib group, KRAS-mutated tumours had higher odds of response than KRAS wild-type tumours.",
    "A comparison within the binimetinib arm cannot establish which patients benefit more from binimetinib than chemotherapy.", exploratory, {}, true);
}

// PMID 38345692
{
  const add = study("tnbc-residual", neo, [observation("brca-wild-type")], [observation("germline-brca-carrier")], "active", [
    { id: "brca-outcome-cohort", description: "Women with locally advanced triple-negative breast cancer treated with neoadjuvant AC followed by paclitaxel and carboplatin" },
  ]);
  add("brca-outcome-os", "overall-survival", "association",
    "Germline BRCA carriers had better observed overall survival than noncarriers in this neoadjuvant chemotherapy cohort.",
    "The interval was very wide and the groups were defined by inherited status.", {}, {}, true);
}

// PMID 39478493
{
  const add = study("tnbc-residual", tn, [observation("higher-cps-eg")], [observation("lower-cps-eg")], "active", [
    { id: "cps-eg-risk-cohort", description: "Triple-negative breast cancer treated with neoadjuvant chemotherapy, single centre" },
  ]);
  add("cps-eg-risk-dfs", "disease-free-survival", "association",
    "In a single-centre cohort, a higher CPS-EG score was associated with shorter disease-free survival after neoadjuvant chemotherapy.",
    prognosis, {}, {}, true);
}

// PMID 40009381
{
  const add = study("tnbc-residual", tn, [observation("tp53-variant")], [observation("tp53-wild-type")], "active", [
    { id: "adapt-tumour-variant-cohort", description: "Early-stage triple-negative breast cancer with successful tumor sequencing", overlapsWith: ["adapt-regimens-cohort"], trial: "nct01815242" },
  ]);
  add("adapt-tumour-variant-idfs", "invasive-disease-free-survival", "association",
    "In the sequenced group, a pathogenic tumour TP53 variant was associated with worse invasive disease-free survival.",
    "The interval is wide and the analysis required successful tumour sequencing.", exploratory);
}

// PMID 40140821
{
  const add = study("tnbc-residual", neo, [observation("transcriptomic-response-score")], [], "none", [
    { id: "adapt-transcriptome-cohort", description: "Validation set (n = 68) of the WSG-ADAPT-TN patients with transcriptome data, early triple-negative breast cancer after 12 weeks of nab-paclitaxel with gemcitabine or carboplatin", n: 68, overlapsWith: ["adapt-regimens-cohort"], trial: "nct01815242" },
  ]);
  add("adapt-transcriptome-pcr", "pathologic-complete-response", "association",
    "In the WSG-ADAPT-TN validation sample, a higher transcriptomic response score was associated with higher odds of pathological complete response.",
    "The association in patients with transcriptome data does not establish a treatment selection rule.", exploratory);
}

// PMID 40160974
{
  const add = study("metastatic-nsclc", lung, [observation("ctdna-detected")], [observation("ctdna-undetected")], "active", [
    { id: "brightstar-dna-cohort", description: "Advanced ALK-rearranged non-small-cell lung cancer in the BRIGHTSTAR trial of brigatinib and local consolidative therapy" },
  ]);
  add("brightstar-dna-pfs", "progression-free-survival", "association",
    "In BRIGHTSTAR, detectable circulating tumour DNA was associated with shorter time without progression in ALK-rearranged lung cancer.",
    "The interval is wide and its rounded lower limit reaches no difference.", exploratory, {}, true);
}

// PMID 41154373
{
  const add = study("metastatic-colorectal", mcrc, [strategy("regorafenib-dose-escalation")], [strategy("fixed-starting-dose")], "active", [
    { id: "retrita-cohort", description: "713 regorafenib-treated patients by starting strategy (313 escalation, 142 below 160 mg, 258 at 160 mg)", n: 713},
  ]);
  add("retrita-os", "overall-survival", "observed",
    "The ReTrITA analysis found no clear overall survival advantage for regorafenib dose escalation over fixed starting doses.",
    "Starting dose in routine care may reflect how well patients were at baseline.", { ...confounded, ...exploratory });
}

// PMID 29946728
{
  const add = study("metastatic-colorectal", mcrc, ["fruquintinib"], [], "placebo", [
    { id: "fresco-followup-cohort", description: "416 patients with metastatic colorectal cancer after at least two chemotherapy regimens", n: 416, trial: "fresco" },
    { id: "fresco-followup-ae-cohort", containedIn: "fresco-followup-cohort", description: "FRESCO safety analysis set", trial: "fresco" },
  ]);
  add("fresco-followup-os", "overall-survival", "comparison",
    "In FRESCO, fruquintinib prolonged overall survival compared with placebo after prior chemotherapy.",
    "The trial studied previously treated metastatic disease and cannot determine the first-line effect.");
  add("fresco-followup-ae", "adverse-event", "rate",
    "Fatal events during treatment were reported in both FRESCO groups.",
    "Treatment-emergent deaths are not necessarily caused by treatment.");
  add("fresco-followup-pfs-interaction", "progression-free-survival", "subgroup",
    "FRESCO reported an interaction between KRAS status and treatment for time without progression.",
    "Small subgroups prevented a firm conclusion about who benefits more.", exploratory);
}

// PMID 37200022
{
  const add = study("metastatic-colorectal", mcrc, ["panitumumab", "trifluridine-tipiracil"], ["trifluridine-tipiracil"], "active", [
    { id: "velo-rechallenge-cohort", description: "62 patients with refractory RAS wild-type metastatic colorectal cancer, 31 per arm", n: 62, trial: "nct05468892" },
  ]);
  add("velo-rechallenge-pfs", "progression-free-survival", "comparison",
    "In VELO, adding panitumumab to trifluridine-tipiracil prolonged time without progression in refractory RAS wild-type disease.",
    "The trial studied rechallenge in selected patients and cannot establish a first-line effect.");
  add("velo-rechallenge-pfs-median", "progression-free-survival", "rate",
    "VELO reported a longer median time without progression with panitumumab rechallenge than with trifluridine-tipiracil alone.",
    "The median summarises the same patients as the hazard ratio and provides no independent confirmation.");
  add("velo-rechallenge-ae", "adverse-event", "rate",
    "Severe adverse events were more frequent with the panitumumab combination than with trifluridine-tipiracil alone in VELO.",
    toxicity);
  add("velo-rechallenge-pfs-subgroups", "progression-free-survival", "subgroup",
    "VELO investigators described better time without progression with rechallenge in the subgroup with plasma RAS and BRAF wild-type results.",
    "A favourable result in this subgroup does not establish a difference from the treatment effect in other patients.",
    { subgroup: "The groups were defined by plasma results before rechallenge. A comparison within the wild-type group cannot establish whether treatment benefit varies by plasma RAS status." });
}

// PMID 39308141
{
  const add = study("tnbc-residual", neo, [observation("determaio-positive")], [observation("determaio-negative")], "active", [
    { id: "neotrip-signature-cohort", description: "Patients with stage II/III triple-negative breast cancer", trial: "neotrip" },
  ]);
  add("neotrip-signature-pcr", "pathologic-complete-response", "association",
    "In NeoTRIP, pathological complete response was more frequent in signature-positive than signature-negative tumours in the atezolizumab combination group.",
    "Within-arm rates alone cannot establish that the signature predicts benefit from adding atezolizumab.", subgroup);
}

// PMID 26931369
{
  const add = study("pancreatic-first", pancreas, [observation("baseline-crp")], [], "none", [
    { id: "pancreatic-crp-cohort", description: "38 patients with advanced pancreatic cancer on sequential chemoimmunotherapy", n: 38},
  ]);
  add("pancreatic-crp-os", "overall-survival", "association",
    "Among patients receiving sequential chemoimmunotherapy, higher baseline C-reactive protein was associated with a higher hazard of death.",
    "The lower confidence limit reaches no difference, and the analysis comes from a small treated group.", exploratory, {}, true);
}

// PMID 28734759
{
  const add = study("metastatic-colorectal", mcrc, ["nivolumab"], [], "none", [
    { id: "checkmate142-cohort", description: "Previously treated metastatic or recurrent colorectal cancer assessed locally as mismatch repair deficient or microsatellite instability high", trial: "checkmate-142" },
  ]);
  add("checkmate142-orr", "objective-response", "single",
    "Investigators observed objective responses to nivolumab in previously treated colorectal cancer with mismatch repair deficiency or high microsatellite instability.",
    noControl);
  add("checkmate142-os", "overall-survival", "single",
    "Median overall survival had not been reached at this analysis of nivolumab in previously treated mismatch repair-deficient colorectal cancer.",
    "Follow-up was incomplete and there was no control group.", exploratory);
  add("checkmate142-ae", "adverse-event", "single",
    "Severe drug-related adverse events occurred during nivolumab monotherapy in this colorectal cancer cohort.",
    "There was no control group, and the count excludes events judged unrelated to the drug.");
}

// PMID 33928486
{
  const add = study("metastatic-colorectal", mcrc, ["panitumumab", "trifluridine-tipiracil"], [], "none", [
    { id: "apollon-cohort", description: "54 patients with RAS wild-type metastatic colorectal cancer in the full analysis set" },
    { id: "apollon-ae-cohort", description: "55 patients who received at least one dose of study treatment", overlapsWith: ["apollon-cohort"] },
  ]);
  add("apollon-pfs", "progression-free-survival", "single",
    "In APOLLON, the proportion without progression at six months did not meet the trial objective.",
    "The prespecified benchmark cannot substitute for a concurrent control group.");
  add("apollon-os", "overall-survival", "association",
    "In APOLLON, median overall survival was numerically longer among patients with early tumour shrinkage.",
    "The groups formed during treatment. Patients had to remain evaluable for shrinkage to be assessed.", exploratory, { intervention: [observation("early-shrinkage")], comparator: [observation("no-early-shrinkage")], comparatorKind: "active" }, true);
  add("apollon-ae", "adverse-event", "single",
    "Most treated patients in APOLLON experienced a severe treatment-emergent adverse event.",
    "There was no control group and the safety population differed from the efficacy population.");
}

// PMID 34473544
{
  const add = study("ovarian-recurrent", resistant, ["nivolumab"], [strategy("gemcitabine-or-liposomal-doxorubicin")], "active", [
    { id: "ninja-cohort", description: "Platinum-resistant epithelial ovarian cancer in Japan, all randomised (NINJA)" },
    { id: "ninja-stop-cohort", description: "NINJA safety analysis set", overlapsWith: ["ninja-cohort"] },
  ]);
  add("ninja-os", "overall-survival", "comparison",
    "In NINJA, nivolumab did not show an overall survival advantage over chemotherapy for platinum-resistant ovarian cancer.",
    noDifference, uncertain);
  add("ninja-stop", "treatment-discontinuation", "rate",
    "In NINJA, fewer patients stopped nivolumab than chemotherapy because of treatment-related events.",
    "Discontinuation captures only events severe enough to prompt stopping treatment.");
}

// PMID 37548831
{
  const add = study("metastatic-nsclc", lung, ["nivolumab", "ipilimumab"], [strategy("chemotherapy")], "active", [
    { id: "checkmate227-japan-cohort", description: "Japanese patients in CheckMate 227 Part 1 with tumour PD-L1 1% or more, randomized", containedIn: "checkmate-227-positive", trial: "checkmate-227" },
    { id: "checkmate227-japan-stop-cohort", description: "All treated Japanese patients, PD-L1 1% or more and below 1% combined", overlapsWith: ["checkmate-227-positive", "checkmate-227-negative"], trial: "checkmate-227" },
  ]);
  add("checkmate227-japan-os", "overall-survival", "subgroup",
    "In the Japanese subgroup with PD-L1-positive tumours, median overall survival was numerically longer with nivolumab plus ipilimumab than with chemotherapy.",
    "This exploratory estimate does not apply to all Japanese participants regardless of biomarker status.", { ...uncertain, ...subgroup, ...exploratory }, { assay: "PD-L1 IHC 28-8 pharmDx" });
  add("checkmate227-japan-stop", "treatment-discontinuation", "rate",
    "In the Japanese safety analysis, more patients stopped all drugs because of treatment-related events with nivolumab plus ipilimumab than with chemotherapy.",
    "The safety analysis pooled biomarker groups that were analysed separately for efficacy.", {}, { assay: "PD-L1 IHC 28-8 pharmDx" });
}

// PMID 37939124
{
  const add = study("ovarian-recurrent", parpNaive, [strategy("olaparib-durvalumab-with-or-without-bevacizumab")], [], "none", [
    { id: "mediola-cohort", description: "PARP inhibitor-naive, platinum-sensitive relapsed high-grade serous ovarian cancer after one or two lines (MEDIOLA ovarian cohorts)" },
  ]);
  add("mediola-orr", "objective-response", "single",
    "In MEDIOLA, responses occurred in both germline BRCA groups with olaparib and durvalumab and in the cohort also receiving bevacizumab.",
    "Separate nonrandomized cohorts cannot establish the contribution of bevacizumab.");
  add("mediola-os", "overall-survival", "single",
    "In MEDIOLA, median overall survival had not been reached in the germline BRCA mutation expansion cohort at this analysis.",
    "The cohorts differed in mutation status and treatment, with no randomized control group.");
  add("mediola-stop", "treatment-discontinuation", "single",
    "Among MEDIOLA patients without a germline BRCA mutation, median time to treatment discontinuation or death was numerically longer with the triplet than the doublet.",
    "The composite includes death and the nonrandomized comparison cannot isolate treatment tolerability.");
}

// PMID 38129136
{
  const add = study("ovarian-maintenance", { ...ovarianResponse, firstLineBevacizumab: ["given"] }, ["olaparib", "bevacizumab"], ["bevacizumab"], "active", [
    { id: "p165-pa-low", trial: "paola-1", containedIn: "paola-hrd",
      description: "PAOLA-1, HRD-positive stage III disease with complete resection at upfront surgery." },
    { id: "p165-pa-low-safe", trial: "paola-1", containedIn: "p165-pa-low", overlapsWith: ["paola-safety"],
      description: "Lower-risk HRD-positive PAOLA-1 participants who received olaparib or placebo." },
    { id: "p165-pa-high-safe", trial: "paola-1", containedIn: "paola-higher-risk-cohort", overlapsWith: ["paola-higher-risk-ae-cohort", "paola-safety"],
      description: "Higher-risk HRD-positive PAOLA-1 participants who received olaparib or placebo." },
    { id: "paola-higher-risk-cohort", description: "Newly diagnosed stage III or IV high-grade ovarian cancer in response after platinum plus bevacizumab (PAOLA-1), higher-risk, HRD-positive", containedIn: "paola-hrd", trial: "paola-1" },
    { id: "paola-higher-risk-ae-cohort", description: "Newly diagnosed stage III or IV high-grade ovarian cancer in response after platinum plus bevacizumab (PAOLA-1), higher-risk, safety analysis set", containedIn: "paola-itt", trial: "paola-1" },
  ]);
  const paolaHigherRiskHrd: Situation = { ...ovarianResponse, firstLineBevacizumab: ["given"], hrdStatus: ["hrd-positive"], ovarianSurgery: ["upfront-residual", "interval", "inoperable"] };
  add("p165-pa-risk", "overall-survival", "subgroup",
    "In PAOLA-1, the authors described a survival benefit from adding maintenance olaparib to bevacizumab in both higher-risk and lower-risk patients with HRD-positive ovarian cancer.",
    "The post hoc analysis gives no test here of whether clinical risk modifies benefit.", { ...subgroup, ...exploratory },
    { population: { ...ovarianResponse, firstLineBevacizumab: ["given"], hrdStatus: ["hrd-positive"] } });
  add("paola-higher-risk-pfs", "progression-free-survival", "subgroup",
    "In the higher-risk HRD-positive PAOLA-1 subgroup, adding olaparib to bevacizumab prolonged time without progression.",
    "This post hoc comparison does not establish that clinical risk modifies the treatment effect.", { ...subgroup, ...exploratory }, { population: paolaHigherRiskHrd });
  add("paola-higher-risk-os", "overall-survival", "subgroup",
    "In higher-risk HRD-positive patients, the overall survival hazard ratio favoured adding olaparib to bevacizumab.",
    "Few deaths made the median unstable in the olaparib group, and the subgroup analysis was post hoc.", { ...subgroup, ...exploratory }, { population: paolaHigherRiskHrd });
  add("paola-higher-risk-ae", "adverse-event", "rate",
    "In the higher-risk safety group, myelodysplasia, acute myeloid leukaemia or aplastic anaemia was reported in both arms.",
    "The combined event count is small and includes patients across biomarker groups.", subgroup);
}

// PMID 38745967
{
  const add = study("ovarian-recurrent", sensitive, ["niraparib"], [], "placebo", [
    { id: "nora-cohort", description: "Platinum-sensitive recurrent ovarian cancer responding to platinum after at least two platinum lines, China (NORA)" },
    { id: "nora-ae-cohort", description: "NORA participants receiving niraparib", containedIn: "nora-cohort" },
  ]);
  add("nora-os", "overall-survival", "rate",
    "NORA reported numerically longer median overall survival with niraparib maintenance than with placebo in platinum-sensitive recurrent disease.",
    "The reported interval for the death hazard ratio includes no difference.");
  add("nora-ae", "adverse-event", "single",
    "NORA reported cases of myelodysplastic syndrome or acute myeloid leukaemia in the niraparib arm.",
    "This rate describes the niraparib arm alone. The paper reports no cases with placebo, but too few events occurred to estimate the excess risk precisely.",
    {}, { comparatorKind: "none" });
}

// PMID 38754056
{
  const add = study("ovarian-recurrent", { ...resistant, ovarianGrade: ["high-grade"], priorParpInhibitor: ["naive"] }, ["niraparib", "dostarlimab", "bevacizumab"], [], "none", [
    { id: "opal-a-cohort", description: "Platinum-resistant, PARP inhibitor and anti-PD-1 naive recurrent high-grade ovarian cancer after one or two lines, USA (OPAL cohort A)" },
    { id: "opal-a-stop-cohort", overlapsWith: ["opal-a-cohort"], description: "OPAL cohort A safety population" },
  ]);
  add("opal-a-orr", "objective-response", "single",
    "Investigators observed confirmed responses to niraparib, dostarlimab and bevacizumab in platinum-resistant ovarian cancer.",
    "Without a control group the contribution of each drug is uncertain.");
  add("opal-a-os", "overall-survival", "single",
    "Median overall survival in OPAL cohort A was 22.1 months on the triplet.",
    noControl);
  add("opal-a-stop", "treatment-discontinuation", "single",
    "In OPAL cohort A, nearly half the patients stopped at least one drug after an adverse event.",
    "Stopping a component differs from stopping the whole triplet, and there was no comparison group.");
}

// PMID 29228315
{
  const add = study("tnbc-residual", neo, ["nab-paclitaxel", "carboplatin"], ["nab-paclitaxel", "gemcitabine"], "active", [
    { id: "adapt-regimens-cohort", description: "Patients with untreated early triple-negative breast cancer, intention-to-treat with surgery or histological confirmation", trial: "nct01815242" },
    { id: "adapt-regimens-ae-cohort", description: "WSG-ADAPT-TN safety population", overlapsWith: ["adapt-regimens-cohort"], trial: "nct01815242" },
  ]);
  add("adapt-regimens-pcr", "pathologic-complete-response", "comparison",
    "With neoadjuvant nab-paclitaxel, pathological complete response was more frequent with carboplatin than with gemcitabine.",
    "The analysis required surgery or histological confirmation and measures response at that point.");
  add("adapt-regimens-ae", "adverse-event", "rate",
    "Severe alanine aminotransferase elevation was more frequent with the gemcitabine combination than with the carboplatin combination.",
    "This liver enzyme result does not describe the overall toxicity of either regimen.");
}

// PMID 31162838
{
  const add = study("tnbc-residual", neo, ["nab-paclitaxel", "carboplatin"], ["nab-paclitaxel", "gemcitabine"], "active", [
    { id: "adapt-pam50-cohort", description: "Randomized patients with early triple-negative breast cancer", overlapsWith: ["adapt-regimens-cohort"], trial: "nct01815242" },
  ]);
  add("adapt-pam50-pcr", "pathologic-complete-response", "rate",
    "The WSG-ADAPT-TN subtype report recorded a higher pathological complete response rate with carboplatin than gemcitabine alongside nab-paclitaxel.",
    "This analysis reuses participants from the regimen trial and cannot count as independent confirmation.");
}

// PMID 33232761
{
  const add = study("tnbc-residual", breast, [observation("ctdna-persistent")], [observation("ctdna-cleared")], "active", [
    { id: "ispy-plasma-cohort", description: "High-risk early breast cancer patients in the I-SPY 2 trial", containedIn: "ispy2-trial", trial: "i-spy-2" },
  ]);
  add("ispy-plasma-pcr", "pathologic-complete-response", "association",
    "In high-risk early breast cancer, persistent circulating tumour DNA early in treatment was associated with higher odds of residual disease at surgery than clearance.",
    "The outcome here is failure to achieve pathological complete response and the groups formed after treatment started.");
}

// PMID 38755585
{
  const add = study("ovarian-recurrent", sensitive, [observation("hrd-positive")], [observation("hrd-negative")], "active", [
    { id: "lmoca-cohort", description: "Platinum-sensitive relapsed ovarian cancer responding to platinum, China and Malaysia, on olaparib maintenance (L-MOCA)" },
  ]);
  add("lmoca-pfs", "progression-free-survival", "association",
    "On olaparib maintenance in L-MOCA, the HRD-positive subgroup had longer median time without progression than the HRD-negative subgroup.",
    "There was no untreated control group to distinguish prognosis from differential benefit.", exploratory, {}, true);
}

// PMID 41378992
{
  const add = study("ovarian-recurrent", lowGrade, ["trametinib"], [strategy("chemotherapy")], "active", [
    { id: "logs-perk-cohort", description: "Recurrent or persistent low-grade serous carcinoma, GOG281/LOGS patients with diagnostic tumour tissue, high phospho-ERK", containedIn: "logs-cohort" },
  ]);
  add("logs-perk-pfs", "progression-free-survival", "subgroup",
    "In the high phospho-ERK subgroup of GOG 281, time without progression favoured trametinib over the chemotherapy subset of standard care.",
    "This exploratory comparison excludes other standard-care options and requires available tumour tissue.", { ...subgroup, ...exploratory });
}

// PMID 41707645
{
  const add = study("tnbc-residual", tn, [observation("high-tms")], [observation("low-tms")], "active", [
    { id: "tcga-tms-cohort", description: "83 TCGA patients with triple-negative breast cancer treated with chemotherapy", n: 83 },
  ]);
  add("tcga-tms-dfs", "disease-free-survival", "association",
    "In the chemotherapy-treated TCGA group, a high tumour microenvironment score was associated with better disease-free survival than a low score.",
    "The interval is wide and this estimate describes only the TCGA cohort.");
}

// PMID 34792531
{
  const add = study("rectal-neoadjuvant", rect, [strategy("induction-before-chemoradiation")], [strategy("consolidation-after-chemoradiation")], "active", [
    { id: "rectal-sequencing-cohort", description: "306 eligible patients with cT3-4 or node-positive rectal adenocarcinoma", n: 306, trial: "cao-aro-aio-12" },
    { id: "rectal-sequencing-ae-cohort", description: "Patients treated per protocol and disease-free at the time point", overlapsWith: ["rectal-sequencing-cohort"], trial: "cao-aro-aio-12" },
  ]);
  add("rectal-sequencing-dfs", "disease-free-survival", "rate",
    "In the CAO/ARO/AIO rectal sequencing trial, the estimated three-year disease-free survival rates were the same with induction and consolidation chemotherapy.",
    "Identical point estimates do not establish equivalence between the sequences.");
  add("rectal-sequencing-os", "overall-survival", "rate",
    "The CAO/ARO/AIO rectal sequencing trial reported similar overall survival with chemotherapy before or after chemoradiotherapy.",
    "The quoted estimate does not specify the landmark and the interval is wide.");
  add("rectal-sequencing-ae", "adverse-event", "rate",
    "Severe chronic toxicity occurred in both sequence groups at the first annual assessment.",
    "The estimates cover disease-free patients treated per protocol and may miss harms in other patients.");
}

// PMID 36546659
{
  const add = study("metastatic-colorectal", mcrc, ["adagrasib"], [], "none", [
    { id: "krystal-monotherapy-cohort", description: "Previously treated metastatic colorectal cancer with a KRAS G12C mutation, given adagrasib alone, evaluable for response", containedIn: "krystal-monotherapy-os-cohort" },
    { id: "krystal-monotherapy-os-cohort", description: "Previously treated metastatic colorectal cancer with a KRAS G12C mutation, given adagrasib alone" },
  ]);
  add("krystal-monotherapy-orr", "objective-response", "single",
    "Central review confirmed responses to adagrasib alone in previously treated KRAS G12C-mutated colorectal cancer.",
    "The monotherapy cohort cannot establish the added effect of cetuximab.");
  add("krystal-monotherapy-os", "overall-survival", "single",
    "Median overall survival with adagrasib alone in this colorectal cancer cohort was 19.8 months.",
    noControl);
  add("krystal-monotherapy-stop", "treatment-discontinuation", "single",
    "The adagrasib monotherapy cohort recorded no discontinuations for treatment-related events at this analysis.",
    "An uncontrolled series with no such discontinuations cannot exclude uncommon toxicity.");
}

// PMID 36657089
{
  const add = study("colon-adjuvant", colon, [strategy("preoperative-chemotherapy")], [strategy("postoperative-chemotherapy")], "active", [
    { id: "foxtrot-cohort", description: "Patients with radiologically staged T3-4, N0-2, M0 colon cancer randomly allocated 2:1" },
    { id: "foxtrot-ae-cohort", description: "Patients with a 30-day postoperative form", overlapsWith: ["foxtrot-cohort"] },
  ]);
  add("foxtrot-rfs", "recurrence-free-survival", "comparison",
    "In FOxTROT, residual or recurrent colon cancer within two years was less frequent with preoperative than postoperative chemotherapy.",
    "The composite includes persistent disease as well as recurrence after surgery.");
  add("foxtrot-os", "overall-survival", "comparison",
    "FOxTROT reported a numerically lower all-cause mortality rate with preoperative chemotherapy.",
    noDifference, uncertain);
  add("foxtrot-ae", "adverse-event", "rate",
    "Anastomotic leaks or intra-abdominal abscesses were numerically less frequent after preoperative chemotherapy in FOxTROT.",
    "The interval includes no difference and the analysis required a postoperative form.");
}

// PMID 40067142
{
  const add = study("colon-adjuvant", colon, ["aspirin"], [], "placebo", [
    { id: "sakk-aspirin-cohort", description: "112 patients with resected stage II or III colon cancer carrying a PIK3CA exon 9 or 20 mutation, randomised 2:1", n: 112},
  ]);
  add("sakk-aspirin-dfs", "disease-free-survival", "comparison",
    "In resected PIK3CA-mutated colon cancer, the disease-free survival estimate favoured aspirin over placebo but was inconclusive.",
    noDifference, uncertain);
  add("sakk-aspirin-os", "overall-survival", "comparison",
    "The aspirin study in resected PIK3CA-mutated colon cancer showed no clear overall survival advantage over placebo.",
    noDifference, uncertain);
  add("sakk-aspirin-ae", "adverse-event", "rate",
    "Severe treatment-emergent adverse events occurred in both arms of the aspirin study.",
    "The small number of events leaves the comparative risk uncertain.");
}

// PMID 40705396
{
  const add = study("ovarian-recurrent", ov, ["durvalumab"], [strategy("physician-choice-chemotherapy")], "active", [
    { id: "mocca-cohort", description: "Recurrent ovarian clear cell carcinoma after platinum, Singapore, South Korea and Australia, intention to treat (MOCCA)" },
    { id: "mocca-ae-cohort", overlapsWith: ["mocca-cohort"], description: "MOCCA safety population, patients with recurrent ovarian clear cell carcinoma who received treatment" },
  ]);
  add("mocca-pfs", "progression-free-survival", "comparison",
    "In recurrent ovarian clear cell carcinoma, durvalumab did not show longer time without progression than chemotherapy.",
    noDifference, uncertain);
  add("mocca-os", "overall-survival", "comparison",
    "MOCCA found no clear overall survival difference between durvalumab and chemotherapy.",
    noDifference, uncertain);
  add("mocca-ae", "adverse-event", "rate",
    "In MOCCA, severe treatment-related events were less frequent with durvalumab than with chemotherapy.",
    "The estimate excludes events judged unrelated to treatment.");
}

// PMID 41343176
{
  const add = study("colon-adjuvant", colon, ["celecoxib"], [], "placebo", [
    { id: "celecoxib-ctdna-cohort", description: "940 patients with resected stage III colon cancer from CALGB/SWOG 80702 who had a valid postoperative ctDNA result, postoperative ctDNA negative", n: 940, containedIn: "celecoxib-ctdna-dfs-interaction-cohort" },
    { id: "celecoxib-ctdna-dfs-interaction-cohort", description: "940 patients with resected stage III colon cancer from CALGB/SWOG 80702 who had a valid postoperative ctDNA result" },
  ]);
  add("celecoxib-ctdna-dfs", "disease-free-survival", "subgroup",
    "In the subgroup with negative postoperative circulating tumour DNA, celecoxib did not clearly improve disease-free survival over placebo.",
    "This post hoc subgroup estimate is compatible with benefit or harm.", { ...uncertain, ...subgroup, ...exploratory });
  add("celecoxib-ctdna-dfs-interaction", "disease-free-survival", "subgroup",
    "The analysis found no clear interaction between postoperative circulating tumour DNA status and celecoxib for disease-free survival.",
    interaction, exploratory);
}

// PMID 39948122
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemoimmunotherapy")], [], "none", [
    { id: "curie-chemoimmunotherapy-cohort", description: "208 patients with stage II to III triple-negative breast cancer treated with neoadjuvant chemoimmunotherapy at Institut Curie", n: 208},
  ]);
  add("curie-chemoimmunotherapy-pcr", "pathologic-complete-response", "single",
    "Most patients in the Institut Curie series had a pathological complete response after neoadjuvant chemoimmunotherapy.",
    "A single-centre series without a control group cannot isolate the effect of immunotherapy.");
}

// PMID 40450142
{
  const add = study("nsclc-resected", resect, [strategy("durvalumab-combination-cohorts")], [], "none", [
    { id: "perioperative-durvalumab-cohort", description: "Resectable stage IIA to IIIB non-small-cell lung cancer without sensitizing EGFR mutation or ALK translocation, modified intention to treat", trial: "nct05061550" },
    { id: "perioperative-durvalumab-ae-cohort", description: "Patients who underwent surgery", overlapsWith: ["perioperative-durvalumab-cohort"], trial: "nct05061550" },
  ]);
  add("perioperative-durvalumab-pcr", "pathologic-complete-response", "rate",
    "Pathological complete responses occurred in each reported perioperative durvalumab combination group.",
    "The groups received different combinations, so the rates cannot isolate any added agent.", {}, {}, true);
  add("perioperative-durvalumab-ae", "adverse-event", "rate",
    "Severe surgical complications occurred in each reported durvalumab combination group.",
    "The analysis includes only patients who reached surgery and lacks a standard-care control group.", {}, {}, true);
}

// PMID 31506387
{
  const add = study("sclc-treatment", small, ["rovalpituzumab-tesirine"], [], "none", [
    { id: "trinity-cohort", description: "All patients with DLL3-expressing small-cell lung cancer after two or more regimens", n: 339, trial: "nct02674568" },
    { id: "trinity-ae-cohort", overlapsWith: ["trinity-cohort"], description: "Patients who received at least one dose", trial: "nct02674568" },
  ]);
  add("trinity-orr", "objective-response", "single",
    "A minority of previously treated patients with DLL3-expressing small-cell lung cancer responded to rovalpituzumab tesirine.",
    noControl);
  add("trinity-os", "overall-survival", "single",
    "Median overall survival in the full rovalpituzumab tesirine cohort was 5.6 months.",
    noControl);
  add("trinity-ae", "adverse-event", "single",
    "Investigators classified some fatal treatment-emergent events as drug-related in the rovalpituzumab tesirine study.",
    "The attribution does not establish the excess risk over an untreated control group.");
}

// PMID 38052910
{
  const add = study("metastatic-colorectal", mcrc, ["divarasib", "cetuximab"], [], "none", [
    { id: "divarasib-combination-cohort", description: "24 patients with KRAS G12C colorectal cancer not previously given a KRAS G12C inhibitor", containedIn: "divarasib-combination-ae-cohort" },
    { id: "divarasib-combination-ae-cohort", description: "29 patients with KRAS G12C colorectal cancer given divarasib 200 or 400 mg daily plus cetuximab" },
  ]);
  add("divarasib-combination-orr", "objective-response", "single",
    "Most patients without prior KRAS G12C inhibitor exposure had a confirmed response to divarasib plus cetuximab.",
    "The selected cohort had no control group and excludes patients previously treated with this inhibitor class.");
  add("divarasib-combination-pfs", "progression-free-survival", "single",
    "Median time without progression was 8.1 months with divarasib plus cetuximab in patients without prior KRAS G12C inhibitor therapy.",
    noControl);
  add("divarasib-combination-ae", "adverse-event", "single",
    "Severe treatment-related events occurred with divarasib plus cetuximab.",
    "The safety cohort includes patients beyond the inhibitor-naive group and has no control group.");
}

// PMID 38843488
{
  const add = study("metastatic-nsclc", lung, ["telisotuzumab-vedotin"], [], "none", [
    { id: "luminosity-high-cohort", containedIn: "luminosity-high-stop-cohort", description: "Previously treated nonsquamous EGFR-wildtype non-small-cell lung cancer overexpressing c-Met, telisotuzumab vedotin 1.9 mg/kg every 2 weeks, c-Met high", trial: "luminosity" },
    { id: "luminosity-high-stop-cohort", description: "Nonsquamous EGFR-wildtype patients given at least one dose at 1.9 mg/kg", trial: "luminosity" },
  ]);
  add("luminosity-high-orr", "objective-response", "single",
    "In LUMINOSITY, about a third of patients with high c-Met expression responded to telisotuzumab vedotin.",
    "The selected cohort cannot establish a treatment advantage over a control group.");
  add("luminosity-high-os", "overall-survival", "single",
    "Median overall survival was 14.6 months with telisotuzumab vedotin in the high c-Met group.",
    noControl);
  add("luminosity-high-stop", "treatment-discontinuation", "single",
    "Some treated patients with nonsquamous EGFR wild-type lung cancer discontinued telisotuzumab vedotin because of treatment-related events.",
    "The safety population extends beyond the high-expression subgroup and there was no control group.");
}

// PMID 34764486
{
  const add = study("metastatic-colorectal", mcrc, ["pertuzumab", "trastuzumab"], [], "none", [
    { id: "triumph-tissue-cohort", description: "HER2-amplified, RAS wild-type metastatic colorectal cancer refractory to chemotherapy and anti-EGFR therapy, given pertuzumab plus trastuzumab, tissue-positive group", containedIn: "triumph-tissue-ae-cohort", trial: "triumph" },
    { id: "triumph-tissue-ae-cohort", description: "All patients given pertuzumab plus trastuzumab", trial: "triumph" },
  ]);
  add("triumph-tissue-orr", "objective-response", "single",
    "Confirmed responses occurred with pertuzumab and trastuzumab in the tissue-positive colorectal cancer cohort.",
    "The tissue and plasma groups may share patients and cannot serve as independent controls.");
  add("triumph-tissue-os", "overall-survival", "single",
    "Median overall survival in the tissue-positive colorectal cancer group receiving pertuzumab and trastuzumab was 10.1 months.",
    noControl);
  add("triumph-tissue-ae", "adverse-event", "single",
    "No unexpected or treatment-related deaths were reported among patients given pertuzumab and trastuzumab in this study.",
    "An uncontrolled cohort with no such deaths cannot rule out uncommon fatal events.");
}

// PMID 32278621
{
  const add = study("tnbc-residual", neo, ["pembrolizumab"], [], "none", [
    { id: "pembrolizumab-pooled-cohort", description: "Women with high-risk, early-stage, non-metastatic triple-negative breast cancer, cohorts A to F pooled (n = 60)", n: 60, trial: "nct02622074" },
  ]);
  add("pembrolizumab-pooled-pcr", "pathologic-complete-response", "single",
    "More than half the patients in the pooled early breast cancer cohorts had a pathological complete response with pembrolizumab and chemotherapy.",
    "The pooled rate combines chemotherapy schedules without a control group.");
  add("pembrolizumab-pooled-os", "overall-survival", "rate",
    "Observed overall survival at a year was numerically higher in the platinum cohorts than in the cohort without platinum.",
    "The cohorts do not provide a randomized control group for estimating the effect of platinum.", {}, { intervention: [strategy("platinum-cohorts")], comparator: [strategy("nonplatinum-cohort")], comparatorKind: "active" }, true);
  add("pembrolizumab-pooled-ae", "adverse-event", "single",
    "Most patients in these pooled pembrolizumab and chemotherapy cohorts experienced a severe treatment-related event.",
    "There was no control group to isolate toxicity attributable to pembrolizumab.");
}

// PMID 37440217
{
  const add = study("ovarian-maintenance", { ...ov, clinicalStage: ["III", "IV"], platinumResponse: ["complete-or-partial"] }, ["niraparib"], [], "placebo", [
    { id: "prime-cohort", description: "Newly diagnosed stage III or IV ovarian cancer responding to first-line platinum chemotherapy, China, all randomised (PRIME)" },
  ]);
  add("prime-pfs", "progression-free-survival", "rate",
    "In PRIME, blinded review found longer median time without progression with niraparib maintenance than with placebo.",
    "The trial included patients in China who had responded to first-line platinum chemotherapy.");
  add("prime-os", "overall-survival", "comparison",
    "In PRIME (Li et al.), the interim overall survival estimate numerically favoured niraparib maintenance over placebo but remained inconclusive (hazard ratio 0.63, 95% CI 0.38 to 1.03; estimated 24-month overall survival 87.3% versus 82.7%).",
    "Few deaths had occurred at this analysis and the interval includes no difference.", { ...uncertain, ...immature });
}

// PMID 34910554
{
  const add = study("tnbc-residual", { ...tn, phase: ["post-neoadjuvant"] }, [strategy("genomically-directed-therapy")], [strategy("physician-choice")], "active", [
    { id: "bre-residual-cohort", description: "Randomly allocated patients with residual triple-negative breast cancer (arms A and B randomized only)", trial: "bre12-158" },
    { id: "bre-residual-os-cohort", description: "Patients with residual triple-negative breast cancer after neoadjuvant chemotherapy, capecitabine received in either arm versus no therapy", trial: "bre12-158" },
    { id: "bre-residual-stop-cohort", description: "Arm A (genomically directed therapy); toxicity was not captured for arm B", trial: "bre12-158" },
  ]);
  add("bre-residual-dfs", "disease-free-survival", "rate",
    "In the BRE randomized residual triple-negative breast cancer trial, estimated 2-year disease-free survival was 56.6% with genomically directed therapy versus 62.4% with physician choice.",
    "Landmark rates alone cannot establish whether the treatment strategies differ.");
  add("bre-residual-os", "overall-survival", "observed",
    "In the BRE residual triple-negative breast cancer trial, non-randomised receipt of capecitabine versus no therapy had an inconclusive overall survival hazard ratio of 0.59 (95% CI 0.29 to 1.23; P = 0.16).",
    "The comparison was by treatment received and the interval includes no difference.", { ...uncertain, ...confounded, ...exploratory }, { intervention: ["capecitabine"], comparator: [], comparatorKind: "observation" });
  add("bre-residual-stop", "treatment-discontinuation", "single",
    "In the BRE randomized residual triple-negative breast cancer trial, 3% of patients on genomically directed therapy discontinued drug because of treatment-related adverse events.",
    "Toxicity was not collected for the comparison arm, leaving no control group for this rate.", {}, { intervention: [strategy("genomically-directed-therapy")], comparator: [], comparatorKind: "none" });
}

// Use the original binding for analyses already typed elsewhere.
const existing = new Map<string, ResultBindingInput>();
for (const binding of [
  ...tnbcBindings, ...perioperativeBindings, ...lungBindings, ...cdkBindings, ...stageBindings, ...ovarianBindings,
  ...resectedBindings, ...netBindings, ...headNeckBindings, ...her2Bindings,
  ...wave9hBackfill["nsclc-resected"].bindings, ...guMelHnsccBackfill["metastatic-prostate"].bindings,
  ...ingestionBackfillWave8["metastatic-tnbc"].bindings,
]) existing.set(binding.result, binding);

function bound(name: string, result: string, reading: Reading, statement: string, limit: string,
  notes: Notes = {}, earlier: [string, Notes][] = []) {
  const binding = existing.get(result);
  if (!binding) throw new Error(`Missing binding for ${result}`);
  report(additions(name), binding, reading, statement, limit, notes, earlier);
}

bound("neuroendocrine-treatment", "net-radiant4-os-interim", "comparison",
  "In the first pre-planned interim overall survival analysis of RADIANT-4 for advanced non-functional neuroendocrine tumours, everolimus versus placebo had a hazard ratio of 0.64 (95% CI 0.40 to 1.05, one-sided P = 0.037 against a prespecified significance boundary of 0.0002), not establishing a survival benefit.",
  "The interim result did not cross the prespecified statistical boundary.", { ...uncertain, ...immature });
bound("metastatic-nsclc", "keynote-024-os-hr-5y", "comparison",
  "In KEYNOTE-024, the lower hazard of death with pembrolizumab than chemotherapy persisted with longer follow-up.",
  repeat, {}, [["keynote-024-os-hr-initial", {}]]);
bound("nsclc-resected", "wave9h-pacific-pfs-hr", "comparison",
  "In PACIFIC, both the primary and updated analyses favoured durvalumab over placebo for time without progression after chemoradiotherapy.",
  repeat, exploratory, [["wave9h-pacific-pfs-primary", {}]]);
bound("nsclc-resected", "wave9h-pacific-os-hr", "comparison",
  "The updated PACIFIC analysis continued to show a lower hazard of death with durvalumab than placebo.",
  repeat, exploratory, [["wave9h-pacific-os-primary", {}]]);
bound("ovarian-maintenance", "solo1-pfs-2021", "comparison",
  "In BRCA-mutated disease, the SOLO1 follow-up continued to favour olaparib over placebo for time without progression.",
  "The update was post hoc and followed the same participants as the primary analysis.", exploratory, [["solo1-pfs-2018", {}]]);
bound("ovarian-maintenance", "prima-os-final", "comparison",
  "The final PRIMA analysis did not confirm an overall survival advantage for niraparib suggested by the interim point estimate.",
  "The interim estimate was uncertain and the final interval still includes no difference.", uncertain, [["prima-os-interim", { ...uncertain, ...immature }]]);
bound("ovarian-maintenance", "paola-pfs-itt-2023", "comparison",
  "In PAOLA-1, the lower hazard of progression or death with olaparib added to bevacizumab persisted at the updated analysis.",
  "The updated analysis was exploratory and does not provide independent confirmation.", exploratory, [["paola-pfs-itt-2019", {}]]);
bound("nsclc-stage3", "siii-low-os", "subgroup",
  "In the PACIFIC subgroup with tumour PD-L1 below one percent, neither analysis established an overall survival advantage for durvalumab.",
  "This post hoc subgroup had wide intervals compatible with both benefit and harm.", { ...uncertain, ...subgroup, ...exploratory }, [["siii-low-os-intermediate", { ...uncertain, ...subgroup, ...exploratory }]]);
bound("hr-positive-cdk46", "monarche-idfs-hr-itt-2026", "comparison",
  "In monarchE, the invasive disease-free survival advantage of adding abemaciclib to endocrine therapy persisted beyond the primary analysis.",
  repeat, {}, [["monarche-idfs-hr-itt-2021-primary", {}]]);
bound("ovarian-maintenance", "solo1-ae-2023", "rate",
  "In BRCA-mutated disease, severe adverse events remained more frequent with olaparib than placebo at the later SOLO1 analysis.",
  "These cumulative reports cover the same patients and the event counts cannot be added.", {}, [["solo1-ae-2021", {}]]);
bound("tnbc-residual", "keynote-522-efs-hr-itt-2022", "comparison",
  "In the reported KEYNOTE-522 event-free survival analysis, the hazard of an event or death was lower with the pembrolizumab regimen than with placebo and chemotherapy.",
  "The study compared whole treatment sequences and cannot isolate the contribution of treatment after surgery.");
study("tnbc-residual", tn, ["capecitabine"], [], "observation", [])(
  "gbg-ipd-capecitabine-tnbc-benefit-claim", "disease-free-survival", "subgroup",
  "The pooled trial report described a disease-free survival benefit with capecitabine in the triple-negative subgroup.",
  "The authors’ subgroup statement does not supply a formal interaction test showing a larger effect than in other subtypes.");
additions("tnbc-residual").bindings.push({ result: "geparnuevo-os-hr-itt", population: neo, endpoint: "overall-survival", intervention: ["durvalumab"], comparatorKind: "placebo" });
bound("tnbc-residual", "geparnuevo-os-hr-itt-2026", "comparison",
  "In GeparNuevo, the overall survival estimate continued to favour neoadjuvant durvalumab over placebo with longer follow-up.",
  "Overall survival was a secondary endpoint and these reports follow the same participants.", {}, [["geparnuevo-os-hr-itt", {}]]);
bound("metastatic-prostate", "magnitude-adjusted-os-second", "comparison",
  "Both adjusted MAGNITUDE analyses numerically favoured adding niraparib to abiraterone for overall survival in patients with homologous recombination repair alterations.",
  "The models used different adjustments and neither interval excludes no effect.", { ...uncertain, ...exploratory, ...immature }, [["magnitude-adjusted-os-first", { ...uncertain, ...immature }]]);
bound("nsclc-resected", "impower010-os-hr-itt-2025", "comparison",
  "Neither interim IMpower010 analysis showed a clear overall survival advantage for atezolizumab in the full randomized population.",
  "Follow-up was incomplete and both intervals include no effect.", { ...uncertain, ...immature }, [["impower010-os-hr-itt-2023", { ...uncertain, ...immature }]]);
bound("metastatic-tnbc", "kn355-asia-pdl1-benefit-claim-2024", "subgroup",
  "The KEYNOTE-355 authors described a favourable progression-free survival result with pembrolizumab and chemotherapy in the Asian subgroup with high PD-L1 expression.",
  "The subgroup contributes to the global estimate and its wider interval does not show a regional difference in effect.", subgroup);
study("tnbc-residual", tn, ["capecitabine"], [], "observation", [])(
  "geicam-ciboma-foxc1-drfs-hr-nonblbc", "distant-disease-free-survival", "subgroup",
  "In the FOXC1-defined non-basal-like subgroup of GEICAM/CIBOMA, distant relapse-free survival favoured capecitabine over observation.",
  "A favourable subgroup estimate alone does not establish that FOXC1 should select treatment.");
study("tnbc-residual", tn, ["avelumab"], [], "observation", [])(
  "a-brave-dfs-pdl1-interaction", "disease-free-survival", "subgroup",
  "In A-BRAVE, the interaction test did not show that PD-L1 status predicted avelumab benefit for disease-free survival.",
  "A marker can be associated with prognosis without identifying a difference in treatment effect.");
bound("hr-positive-cdk46", "natalee-os-hr-itt-6y", "comparison",
  "In NATALEE, the early overall survival estimates were inconclusive and the later interval favoured adding ribociclib to endocrine therapy.",
  "Each estimate updates follow-up of the same participants, and the early analyses were immature.", {}, [["natalee-os-hr-itt-4y", { ...uncertain, ...exploratory, ...immature }], ["natalee-os-hr-itt-5y", { ...uncertain, ...immature }]]);
study("dlbcl-treatment", { cancer: "dlbcl", dlbclLine: ["second-line", "third-line-or-later"], transplantEligibility: ["ineligible"] }, ["polatuzumab-vedotin", "rituximab", "gemcitabine", "oxaliplatin"], ["rituximab", "gemcitabine", "oxaliplatin"], "active", [])(
  "polargo-os-subgroup-consistency", "overall-survival", "subgroup",
  "The POLARGO investigators reported that overall survival estimates favoured adding polatuzumab vedotin to R-GemOx across most prespecified subgroups.",
  "The exploratory summary does not demonstrate the same size of effect in every subgroup.", exploratory);
bound("tnbc-residual", "gagliato-os-hr-tnbc-ttc-31-60d", "observed",
  "In the Gagliato et al. triple-negative breast cancer cohort, starting adjuvant chemotherapy 31 to 60 days after surgery was associated with higher mortality than starting within 30 days (overall survival hazard ratio 1.74, 95% CI 1.32 to 2.29).",
  "Patients with delayed treatment may have had complications or other risk factors.", { ...confounded, ...subgroup, ...exploratory });
bound("hnscc-treatment", "hn-cm141-os-1y", "rate",
  "In platinum-refractory head and neck cancer, the proportion alive at a year was higher with nivolumab than with investigator-selected treatment.",
  "A landmark rate does not describe what happens after that time.");
study("tnbc-residual", tn, [observation("residual-cancer-burden")], [], "none", [])(
  "symmans-rfs-5y-by-rcb-class-tnbc", "recurrence-free-survival", "association",
  "In the triple-negative cohort, five-year relapse-free survival fell across increasing residual cancer burden classes.",
  "These classes were measured after chemotherapy and cannot determine its effect.");
bound("metastatic-tnbc", "olympiad-pfs-median-2017", "rate",
  "In OlympiAD, median time without progression was longer with olaparib than with standard therapy.",
  "The trial included multiple receptor subtypes and the median is for the combined population.");
bound("her2-residual", "extenet-idfs-5y-itt", "rate",
  "In ExteNET, five-year invasive disease-free survival was numerically higher with neratinib than placebo.",
  "This estimate covers the whole trial population and cannot establish the effect in patients with residual disease alone.");
study("tnbc-residual", tn, [observation("residual-disease-til-level")], [], "none", [])(
  "luen-os-hr-per-10pct-rd-tils-tnbc", "overall-survival", "association",
  "In residual triple-negative disease, higher lymphocyte infiltration was associated with a lower hazard of death.",
  prognosis);
study("tnbc-residual", tn, [observation("residual-node-positive")], [observation("residual-node-negative")], "active", [])(
  "kennedy-ffdm-hr-ypn-positive-tnbc-residual", "distant-metastasis", "association",
  "Among patients without a pathological complete response, nodal involvement after treatment was associated with a higher hazard of distant metastasis.",
  prognosis);
study("nsclc-resected", { ...resect, lungStage: ["II", "IIIA"], phase: ["adjuvant-after-primary-surgery"] }, ["osimertinib"], [], "placebo", [])(
  "adaura-dfs-24m-stage-ii-iiia-2020", "disease-free-survival", "rate",
  "In the stage II to IIIA ADAURA population, two-year disease-free survival was higher with osimertinib than placebo.",
  "This landmark excludes stage IB and cannot establish the effect after treatment ends.");
study("breast-surgery", { cancer: "breast-cancer" }, [observation("delay-to-surgery")], [], "none", [])(
  "hanna-bmj-os-hr-per-4wk-breast-surgery", "overall-survival", "observed",
  "In the pooled breast surgery analysis, longer delays were associated with a higher hazard of death.",
  "Illness and access to care may influence both waiting time and prognosis.", confounded);
study("metastatic-tnbc", mtn, ["sacituzumab-govitecan"], [strategy("single-agent-chemotherapy")], "active", [])(
  "ascent-pfs-median-brain-metastasis-negative", "progression-free-survival", "rate",
  "In ASCENT participants without brain metastases, median time without progression was longer with sacituzumab govitecan than with chemotherapy.",
  "This analysis does not measure the outcome in patients with brain metastases.");
study("tnbc-residual", tn, [observation("end-of-treatment-ctdna")], [], "none", [])(
  "stecklein-ctdna-positivity-eot-tnbc-residual", "ctdna-detection", "rate",
  "About a third of this residual triple-negative cohort had detectable circulating tumour DNA at the end of treatment.",
  "A detection rate alone does not show whether acting on the result helps.");
study("nsclc-resected", resect, ["durvalumab"], [], "placebo", [])(
  "aegean-efs-12m-mitt-2023", "event-free-survival", "rate",
  "At a year, event-free survival in the AEGEAN modified intention-to-treat population was higher with durvalumab than with placebo.",
  "The landmark cannot isolate the effect of the postoperative component.", immature);
study("tnbc-residual", tn, [strategy("concurrent-radiotherapy-capecitabine")], [strategy("sequential-radiotherapy-capecitabine")], "active", [])(
  "kim-krog-os-4y-concurrent-vs-sequential-rt-capecitabine", "overall-survival", "observed",
  "Four-year overall survival was numerically higher with concurrent radiation and capecitabine than with sequential treatment in this cohort.",
  "Treatment timing was observed and may reflect differences in patient selection.", confounded);
bound("hr-positive-cdk46", "penelope-b-idfs-hr-lobular-2025", "subgroup",
  "The exploratory lobular subgroup of PENELOPE-B had an invasive disease-free survival estimate favouring palbociclib over placebo.",
  "This post hoc subgroup finding cannot establish a treatment rule for lobular tumours.", { ...subgroup, ...exploratory });
study("tnbc-residual", tn, ["capecitabine"], [], "observation", [])(
  "ma-henan-dfs-3y-capecitabine-vs-none", "disease-free-survival", "observed",
  "In the Henan cohort, observed three-year disease-free survival was higher among patients receiving capecitabine than among those who did not.",
  "Differences in baseline risk could contribute to this nonrandomized comparison.", confounded);
study("tnbc-residual", { cancer: "breast-cancer", phase: ["post-neoadjuvant"] }, [strategy("concurrent-adjuvant-treatment")], [strategy("sequential-adjuvant-treatment")], "active", [])(
  "boucher-yale-toxicity-concurrent-vs-sequential", "adverse-event", "rate",
  "In the small Yale series, reported toxicity was numerically higher with concurrent adjuvant therapy than with sequential therapy.",
  "The groups were small, treatment was not randomized and the difference was inconclusive.");
study("tnbc-residual", tn, [observation("residual-cancer-burden")], [], "none", [])(
  "ispy2-efs-hr-per-rcb-unit-tnbc-residual-univariable", "event-free-survival", "association",
  "In the unadjusted I-SPY analysis of residual triple-negative disease, greater residual burden was associated with worse event-free survival.",
  "The unadjusted result does not separate residual burden from other prognostic features.", subgroup);
study("tnbc-residual", neo, ["pembrolizumab"], [], "none", [])(
  "licata-keynote-522-efs-events-48m-itt", "event-free-survival", "single",
  "The curve-based KEYNOTE-522 analysis estimated recurrence in the pembrolizumab arm at 17.5% by four years.",
  "The estimate was read from published curves and this result has no control group.", exploratory);
bound("tnbc-residual", "strahan-2025-rfs-hr-capecitabine", "observed",
  "In the Strahan et al. weighted observational cohort of residual triple-negative breast cancer, adjuvant capecitabine was associated with improved recurrence-free survival versus no adjuvant therapy (hazard ratio 0.70, 95% CI 0.54 to 0.91; P = 0.008).",
  "Weighting cannot remove differences that were never measured.", confounded);
bound("tnbc-residual", "graciano-colombia-dfs-hr-capecitabine-psm", "observed",
  "In the Graciano et al. propensity-matched Colombian cohort of residual triple-negative breast cancer (72 receiving adjuvant capecitabine versus 115 controls), adjuvant capecitabine was not associated with improved disease-free survival (hazard ratio 0.81, 95% CI 0.53 to 1.23; P = 0.321).",
  "Matching cannot remove all treatment selection bias and the interval includes no difference.", { ...uncertain, ...confounded });
bound("tnbc-residual", "magbanua-drfs-hr-ctdna-neg-t3-rcb-ii", "association",
  "In patients with intermediate residual burden, undetectable circulating tumour DNA before surgery was associated with better distant recurrence-free survival.",
  prognosis, subgroup);
study("tnbc-residual", tn, [observation("lymphovascular-invasion")], [observation("no-lymphovascular-invasion")], "active", [])(
  "lee-dfs-hr-lvi-residual-tnbc-univariable", "disease-free-survival", "association",
  "In residual triple-negative disease, lymphovascular invasion was associated with worse disease-free survival in the unadjusted analysis.",
  "The unadjusted estimate may reflect other features of residual disease.");
bound("tnbc-residual", "tavares-2026-os-hr-capecitabine", "observed",
  "In the Tavares et al. Brazilian observational cohort of residual triple-negative breast cancer after platinum neoadjuvant chemotherapy (44 receiving adjuvant capecitabine versus 67 untreated), overall survival showed no clear difference (hazard ratio 0.70, 95% CI 0.33 to 1.46; P = 0.34).",
  "Treatment selection and the wide interval limit any conclusion about benefit.", { ...uncertain, ...confounded });
study("nsclc-resected", resect, ["durvalumab"], [], "placebo", [])(
  "aegean-dfs-hr-resected-2026", "disease-free-survival", "subgroup",
  "Among patients who underwent resection in AEGEAN, disease-free survival numerically favoured the durvalumab group.",
  "Surgery occurred after randomization, so selection for resection may have changed the balance between arms.", {
    ...immature,
    subgroup: "The disease-free survival analysis included only patients in the modified intention-to-treat population who underwent resection.",
    "post-randomization": "Patients were randomized before surgery. Restricting the comparison to those who reached resection can leave the groups with different risks of recurrence.",
  });
