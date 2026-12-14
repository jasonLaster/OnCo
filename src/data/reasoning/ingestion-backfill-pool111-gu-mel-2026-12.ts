import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MCRPC, MHSPC, PROSTATE } from "./metastatic-prostate/situations";
import results from "../paper-results-fulltext-pool111-gu-mel-2026-12.json";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC2193107 81dd96d498ee6f48190664f04d6df8ab4fb8e1de278b08840c8c510d9f91606c
// PMC7108902 c54b61389ee2a8c7cdd49b8a25ce62370d02d5b1b8493d44c5a97855ae6999e9
// PMC13100841 535a73b6f8802b6dc4683a1fd27555efbf6d9fc4877664ecefd5693df0a3b516
// PMC8906451 6ae4c66e82adc71f9756ae5afadd5c1925f2c5bb1c517ae469058e97949800e7

const limits = {
  prior: "This response preceded T cell therapy. It cannot be attributed to the later infusions.",
  stable: "Stable masses do not establish tumour shrinkage. The patient had prior chemotherapy and immunotherapy, and later infusions included interleukin-2.",
  death: "The authors give an interval after progression and palliative treatment. This is an individual timeline and cannot establish median survival from infusion.",
  skin: "Interleukin-2 accompanied the later infusions. The case cannot separate its contribution from that of the cells or establish how often these reactions occur.",
  infiltrate: "These percentages count cells from two sites in the same patient. They cannot estimate the risk of skin injury or show that the tumour responded.",
  adt: "The clock stops at the start of treatment for resistant disease. Clinical decisions can affect that date. The analysis selected patients who eventually developed metastatic resistance.",
  metastatic: "The clock starts when metastases first appeared. The clinical subset came from one centre and included only people who later developed resistant disease.",
  brca2: "The exploratory test cannot rule out a clinically important difference. The report groups inherited and acquired alterations and gives no treatment interaction.",
  rb1: "The analysis was exploratory and relied on one diagnostic core per patient. A prognostic association does not establish that a particular treatment works better.",
  paired: "Repeat biopsy selected people who survived to sampling. Treatment histories overlap and the paper gives no separate denominators for the two drug classes.",
  era: "Relative survival compares survival after diagnosis with expected survival in the general population. Earlier detection and changes in treatment can both affect it.",
  age: "The comparison uses expected survival among Swiss men. Screening, underlying health and stage at diagnosis may differ by age.",
  stage: "The denominator is expected survival in the general population. Relative survival can exceed that expectation if healthier people are more likely to undergo testing. Missing stage or grade limits comparisons.",
  mortality: "The denominator is the male population of Switzerland. A population mortality rate cannot estimate an individual patient's risk or the effect of screening.",
  scores: "The trial was open label. Scores were assessed only until progression, with no adjustment for multiple comparisons. The reported mean differences were below the study’s threshold for clinical importance.",
  early: "This early comparison was exploratory. The interval allows both more and less deterioration with enzalutamide.",
  control: "This is a description of the control group only. Physicians chose whether to plan early chemotherapy. The two control populations overlap and cannot show its effect.",
  interaction: "These post hoc analyses report bounds across tests. Physicians chose the chemotherapy plan. Failure to detect interaction does not establish equal effects.",
};

const additions: Record<string, SliceAddition> = {};
type Row = { id: string; cohort: string; endpoint: string; groupBasis: string; subgroup?: unknown; analysis?: string };

function study(name: string, key: string, rows: readonly Row[], situation: Situation,
  description: string, cohorts: SliceAddition["cohorts"]) {
  const slice: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  slice.cohorts.push(...cohorts);

  return (suffix: string, endpoint: Endpoint, limit: keyof typeof limits, statement: string) => {
    const result = `p111-${key}-${suffix}`;
    const row = rows.find(r => r.id === result);
    if (!row) throw new Error("Missing Pool 111 result " + result);
    const id = result + "-claim";
    const randomized = row.groupBasis === "assigned-treatment";
    const prognostic = row.groupBasis === "measured-characteristic";
    const single = !randomized && !prognostic;
    const observation = (label: string) => ({ kind: "observation" as const, id: label });
    const marker = suffix.split("-")[0];
    const control = { kind: "strategy" as const, id: "enzamet-standard-antiandrogen" };
    const contrast = {
      intervention: randomized ? ["enzalutamide"] : key === "enza" ? [control]
        : [observation(prognostic ? "p111-" + marker + "-altered" : row.cohort)],
      comparator: randomized ? [control] : prognostic ? [observation("p111-" + marker + "-unaltered")] : [],
      regimen: description + ". " + row.endpoint,
    };
    const note = limits[limit];
    slice.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint },
      kind: randomized ? "effect" : prognostic ? "prognosis" : endpoint === "adverse-event" ? "safety" : "rate",
      evidence: [{
        result, direction: "supports", inference: randomized ? "randomized-comparison" : prognostic ? "prognostic-association" : "single-arm",
        applicability: { ...(!!row.subgroup && { subgroup: note }), ...(row.analysis && { analysis: note }) },
      }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting",
      target: { claim: id }, basis: { result }, status: single ? "open" : "residual",
      statement: (single ? "There is no control arm for this estimate. " : "") + note,
    });
  };
}

export function appendPool111(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const yee = study("melanoma-io", "yee", results["11104805"],
  { cancer: "melanoma", clinicalStage: ["IV"], melanomaPrimary: ["unknown-primary"] },
  "Clinical course before and after MART-1-specific T cell infusions", [
    { id: "p111-yee", n: 1, description: "Metastatic melanoma of unknown primary treated with T cell infusions after progression on chemoimmunotherapy" },
  ]);
yee("prior", "clinical-progression", "prior",
  "After a partial response to chemoimmunotherapy, chest wall and nodal disease progressed three months after the final cycle.");
yee("stable", "objective-response", "stable",
  "Tumour masses remained stable on examination and imaging during four months of T cell infusions.");
yee("progression", "clinical-progression", "stable",
  "Central nervous system metastases and rapid chest wall growth appeared three months after the last infusion.");
yee("death", "overall-survival", "death",
  "After progression and palliative radiotherapy, the report records death six weeks later.");
yee("rash", "adverse-event", "skin",
  "Itchy inflammatory lesions appeared five days after the third infusion, with blistering, pigment changes and low-grade fever.");
yee("resolution", "adverse-event", "skin",
  "Skin infiltrates resolved without intervention by day ten. Mild anterior uveitis also resolved without treatment and later infusions were uneventful.");
yee("skin-biopsy", "adverse-event", "skin",
  "Three weeks after the third infusion, biopsy showed no remaining melanocytes in previously inflamed skin.");
yee("infiltrate", "adverse-event", "infiltrate",
  "MART-1-specific cells accounted for 28.2% of CD8 cells in inflamed skin and 1.2% in blood.");
yee("local", "adverse-event", "skin",
  "Tenderness and redness at the tumour site lasted 24 to 48 hours after each infusion.");

const mateo = study("metastatic-prostate", "mateo", results["31874108"], MCRPC,
  "Diagnostic prostate tissue from patients who subsequently developed metastatic castration-resistant disease", [
    { id: "p111-mateo", n: 470, description: "Patients with diagnostic prostate biopsies passing quality control" },
    { id: "p111-mateo-clinical", n: 210, containedIn: "p111-mateo", description: "Royal Marsden subset with retrospective clinical data" },
    { id: "p111-mateo-paired", n: 61, containedIn: "p111-mateo", description: "Paired diagnostic and metastatic castration-resistant biopsies" },
  ]);
mateo("adt", "time-to-treatment", "adt",
  "Median time from starting androgen deprivation to first treatment for metastatic castration-resistant disease was 1.17 years.");
mateo("survival", "overall-survival", "metastatic",
  "Median overall survival from the first evidence of metastases was 4.28 years in the clinical subset.");
mateo("brca2-median", "time-to-treatment", "brca2",
  "Median time to first treatment for resistant disease was 0.92 years from starting androgen deprivation in the BRCA2 subgroup. The comparison by alteration status was inconclusive (P = 0.39).");
mateo("rb1-median", "overall-survival", "rb1",
  "An RB1 alteration in the primary tumour was associated with shorter survival after metastases appeared (median 2.32 years, P = 0.006).");
mateo("prior-lines", "clinical-progression", "paired",
  "Before repeat biopsy, 50 of 61 patients had progressed on at least two further treatment lines after androgen deprivation.");
mateo("taxane", "clinical-progression", "paired",
  "The paired biopsy series reported progression after at least one taxane in 80% of cases.");
mateo("ar", "clinical-progression", "paired",
  "The paired biopsy series reported progression after abiraterone or enzalutamide or both in 90% of cases.");

// Supplement the existing scores and deterioration-free survival results.
// The early control rates describe one arm, even though the trial randomised treatment.
const enza = study("metastatic-prostate", "enza", results["34928708"], MHSPC,
  "ENZAMET quality of life with testosterone suppression and enzalutamide or a standard antiandrogen", [
    { id: "p111-enza", trial: "enzamet", n: 1042, containedIn: "enzamet-itt", description: "Participants reporting quality of life at baseline and during follow-up" },
  ]);
enza("week-12", "quality-of-life", "scores",
  "At week twelve, the model estimated a 1.9-point difference in overall health and quality of life favouring control. The interval included no difference.");
enza("role", "quality-of-life", "scores",
  "The mean role functioning score was 3.6 points higher with control, indicating better function.");
enza("social", "quality-of-life", "scores",
  "The mean social functioning score was 3.3 points higher with control, indicating better function.");
enza("appetite", "quality-of-life", "scores",
  "The mean appetite loss score was 2.5 points higher with enzalutamide, indicating worse symptoms.");
enza("urinary", "quality-of-life", "scores",
  "The mean urinary symptoms score was 1.9 points higher with enzalutamide, indicating worse symptoms.");
enza("dyspnoea", "quality-of-life", "scores",
  "The mean dyspnoea score was 1.8 points higher with enzalutamide, indicating worse symptoms.");
enza("emotional", "quality-of-life", "scores",
  "The trial found no clear difference between groups for emotional functioning.");
enza("other", "quality-of-life", "scores",
  "The trial found no clear difference between groups for pain, nausea and vomiting, insomnia, constipation, diarrhoea, hormonal symptoms and sexual activity or dysfunction.");
enza("early-ohql", "quality-of-life", "early",
  "The difference in early deterioration in overall health and quality of life was 1.3 percentage points for enzalutamide versus control. The interval included no difference.");
enza("physical-control", "quality-of-life", "control",
  "Among controls, 24% reported early deterioration in physical functioning.");
enza("physical-no-chemo", "quality-of-life", "control",
  "Among controls without early chemotherapy, 19% reported early deterioration in physical functioning.");
enza("fatigue-control", "quality-of-life", "control",
  "Among controls, 46% reported early deterioration in fatigue.");
enza("fatigue-no-chemo", "quality-of-life", "control",
  "Among controls without early chemotherapy, 43% reported early deterioration in fatigue.");
enza("docetaxel-scores", "quality-of-life", "interaction",
  "The authors found no clear evidence that planned early docetaxel modified the effect of enzalutamide on quality of life scores until progression.");
enza("docetaxel-dfs", "quality-of-life", "interaction",
  "The authors found no clear evidence that planned early docetaxel modified the effect of enzalutamide on deterioration-free survival.");
enza("docetaxel-early", "quality-of-life", "interaction",
  "The authors found no clear evidence that planned early docetaxel modified the effect of enzalutamide on early deterioration in quality of life.");

// Relative survival is a ratio to expected survival. When an estimate or CI
// exceeds the percentage schema's upper bound, keep the full interval as a
// continuous estimate. The registry total includes cases excluded from survival.
const swiss = study("prostate-localised", "swiss", results["42012828"], PROSTATE,
  "Swiss prostate cancer registry and population mortality data", [
    { id: "p111-swiss-registered", n: 142665, description: "Registered primary prostate cancer cases in Switzerland from 1980 to 2021" },
    { id: "p111-swiss", containedIn: "p111-swiss-registered", description: "Cases eligible for relative survival analysis after excluding cases detected at death or without positive follow-up" },
    { id: "p111-swiss-mortality", description: "Swiss male population used to estimate age-standardised mortality in 2021" },
  ]);
swiss("early", "overall-survival", "era",
  "For diagnoses in 1982 to 1991, ten-year relative survival was 46.2%.");
swiss("late", "overall-survival", "era",
  "For diagnoses in 2012 to 2021, ten-year relative survival was 88.5%.");
swiss("under-50", "overall-survival", "age",
  "In 2012 to 2021, ten-year relative survival was 91.7% for men under 50 years.");
swiss("age-50", "overall-survival", "age",
  "In 2012 to 2021, ten-year relative survival was 95.6% for men aged 50 to 59 years.");
swiss("age-60", "overall-survival", "age",
  "In 2012 to 2021, ten-year relative survival was 96% for men aged 60 to 69 years.");
swiss("age-70", "overall-survival", "age",
  "In 2012 to 2021, ten-year relative survival was 96.2% for men aged 70 to 79 years.");
swiss("age-80", "overall-survival", "age",
  "In 2012 to 2021, ten-year relative survival was 62.2% for men aged 80 years or older.");
swiss("distant", "overall-survival", "stage",
  "Ten-year relative survival was 19.5% for men with SEER distant disease.");
swiss("regional", "overall-survival", "stage",
  "Ten-year relative survival was 86.4% for men with SEER regional disease.");
swiss("local", "overall-survival", "stage",
  "Ten-year relative survival was 99.2% for men with SEER localised disease.");
swiss("stage-i", "overall-survival", "stage",
  "Ten-year relative survival was 96.4% for men with UICC stage I disease.");
swiss("stage-ii", "overall-survival", "stage",
  "Ten-year relative survival was 106.6% for men with UICC stage II disease.");
swiss("stage-iii", "overall-survival", "stage",
  "Ten-year relative survival was 91.4% for men with UICC stage III disease.");
swiss("stage-iv", "overall-survival", "stage",
  "Ten-year relative survival was 43.1% for men with UICC stage IV disease.");
swiss("gleason-low", "overall-survival", "stage",
  "Ten-year relative survival was 107% for men with a Gleason score of 6 or less.");
swiss("gleason-mid", "overall-survival", "stage",
  "Ten-year relative survival was 99.4% for men with a Gleason score of 7.");
swiss("gleason-high", "overall-survival", "stage",
  "Ten-year relative survival was 63.9% for men with a Gleason score of 8 to 10.");
swiss("mortality", "prostate-cancer-mortality", "mortality",
  "In 2021, age-standardised prostate cancer mortality in Switzerland was 34.8 per 100 000 men.");
