import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./cll-treatment/bindings";
import { olderFirst, olderIntactFirst, olderTp53First, olderUnmutatedFirst, relapsedBtkNaive, relapsedBtkNaiveTp53 } from "./cll-treatment/situations";
import { cilta, ide } from "./myeloma-treatment/bindings";
import { bcmaNaive, relapse } from "./myeloma-treatment/situations";

// SHA-256 of Europe PMC fullTextXML responses.
// PMC12824692 4d673e6fd8d21f558d419c47bf900e288fdc9d043073c251868e22ac05d42c6c
// PMC12870863 65586e2c4eddc7fffd553a73db779723e78facd410c6ff08e8c94dd0203c2cac
// PMC7567803 340fec172b17cf1568cdd250ee0a6c5f8b26610ad3948a0f8f43f2f5a74dcc9f
// PMC9479060 b5ff8c5478a895af6138cf0337c6a150908d2107dc45c1f2e6ed260b1f6d836f

const addition = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });
const cll = addition([
  { id: "p91-et-treated", description: "ELEVATE-TN safety population by treatment received", containedIn: "cll-elevate-tn" },
  { id: "p91-et-crossover", description: "ELEVATE-TN patients who crossed over to acalabrutinib", n: 79, containedIn: "p91-et-treated" },
  { id: "p91-et-aca", description: "ELEVATE-TN acalabrutinib arms combined", containedIn: "cll-elevate-tn", overlapsWith: ["p91-et-treated"] },
  { id: "p91-et-cr", description: "ELEVATE-TN patients with complete response including incomplete count recovery", containedIn: "cll-elevate-tn", overlapsWith: ["p91-et-aca", "p91-et-treated"] },
  { id: "p91-et-arm-2", description: "ELEVATE-TN, Acalabrutinib plus obinutuzumab", containedIn: "p91-et-aca", overlapsWith: ["p91-et-cr", "p91-et-treated"] },
  { id: "p91-et-arm-6", description: "ELEVATE-TN, Acalabrutinib", containedIn: "p91-et-aca", overlapsWith: ["p91-et-cr", "p91-et-treated"] },
  { id: "p91-et-arm-14", description: "ELEVATE-TN, Chlorambucil plus obinutuzumab", containedIn: "cll-elevate-tn", overlapsWith: ["p91-et-cr", "p91-et-treated"] },
  { id: "p91-et-fatal-stop", description: "Deaths leading to acalabrutinib discontinuation", containedIn: "p91-et-aca" },
  { id: "p91-au", description: "AU-003, del(17p) or TP53 mutation, including extension follow-up", n: 24 },
  { id: "p91-au-first", description: "Treatment-naive patients in AU-003 with del(17p) or TP53 mutation", n: 5, containedIn: "p91-au" },
  { id: "p91-au-rr", description: "Relapsed or refractory disease in AU-003 with del(17p) or TP53 mutation", n: 19, containedIn: "p91-au" },
  { id: "p91-seq-intact", description: "SEQUOIA zanubrutinib patients without del(17p) or TP53 mutation", containedIn: "cll-sequoia-ab" },
  { id: "p91-al-treated", description: "ALPINE patients with del(17p) or TP53 mutation who started treatment", containedIn: "cll-alpine-tp53", overlapsWith: ["p84-al-treated"] },
]);
const myeloma = addition([
  { id: "p91-smm", description: "IMWG retrospective cohort of smouldering myeloma", n: 1996 },
  { id: "p91-smm-complete", description: "All three clinical measurements available", n: 1363, containedIn: "p91-smm" },
  { id: "p91-smm-fish", description: "Clinical measurements and cytogenetic data available", n: 689, containedIn: "p91-smm-complete" },
  { id: "p91-legend", description: "LEGEND-2, relapsed or refractory myeloma as summarised in the CAR T-cell review", n: 57, trial: "legend-2" },
  { id: "p91-cart", description: "CARTITUDE-1, heavily pretreated myeloma as summarised in the CAR T-cell review", n: 97, trial: "cartitude-1" },
  { id: "p91-cart-a", description: "CARTITUDE-2 cohort A, lenalidomide-refractory myeloma after one to three lines as summarised in the CAR T-cell review", n: 20, trial: "nct04133636" },
  { id: "p91-cart-b", description: "CARTITUDE-2 cohort B, early relapse after initial therapy as summarised in the CAR T-cell review", n: 19, trial: "nct04133636" },
  { id: "p91-kar", description: "KarMMa, heavily pretreated myeloma as summarised in the CAR T-cell review" },
  { id: "p91-legend-mrd", description: "LEGEND-2 with evaluable residual disease samples", containedIn: "p91-legend" },
  { id: "p91-cart-mrd", description: "CARTITUDE-1 with evaluable residual disease samples", n: 61, containedIn: "p91-cart" },
  { id: "p91-cart-a-mrd", description: "CARTITUDE-2 cohort A with evaluable residual disease samples", containedIn: "p91-cart-a" },
  { id: "p91-cart-b-mrd", description: "CARTITUDE-2 cohort B with evaluable residual disease samples", n: 15, containedIn: "p91-cart-b" },
  { id: "p91-kar-mrd", description: "KarMMa with evaluable residual disease samples", containedIn: "p91-kar" },
  { id: "p91-legend-responders", description: "LEGEND-2 responders", containedIn: "p91-legend", overlapsWith: ["p91-legend-mrd"] },
  { id: "p91-cart-responders", description: "CARTITUDE-1 responders", containedIn: "p91-cart", overlapsWith: ["p91-cart-mrd"] },
  { id: "p91-cart-a-responders", description: "CARTITUDE-2 cohort A responders", containedIn: "p91-cart-a", overlapsWith: ["p91-cart-a-mrd"] },
  { id: "p91-cart-b-responders", description: "CARTITUDE-2 cohort B responders", containedIn: "p91-cart-b", overlapsWith: ["p91-cart-b-mrd"] },
  { id: "p91-maic", description: "CARTITUDE-1 and KarMMa participants in the indirect comparison as described by the review", overlapsWith: ["p91-cart", "p91-kar"] },
]);

export function appendPool91(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "cll-treatment" ? cll : name === "myeloma-treatment" ? myeloma : undefined;
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const limits = {
  post: "Independent review ended after the interim analysis. Investigators knew the assignments. These later comparisons were post hoc and the P values are descriptive.",
  os: "Patients could switch from chlorambucil to acalabrutinib after progression. Survival includes the effects of switching and later care. The tests were descriptive.",
  sub: "The subgroup estimate cannot establish whether the treatment effect differs across groups. The follow-up analysis was post hoc.",
  treated: "These rates describe people who started therapy. Exposure differed between regimens, and the safety analysis excluded untreated patients. Treatment received can differ from assignment.",
  stop: "The disposition and safety sections use different counts for stopping acalabrutinib. They should be read separately.",
  response: "Response was observed after treatment began. People who responded had to stay alive long enough to respond. These associations cannot establish that achieving a response prolongs survival.",
  mrd: "Only people with a complete response, including incomplete count recovery, were sampled. The result cannot be applied to everyone who started treatment.",
  predict: "The model pooled both acalabrutinib groups. Baseline health and disease features may confound the association even after adjustment.",
  cross: "Patients switched after progression. Selection for crossover and the change of therapy prevent a direct comparison with initial treatment.",
  seq: "The analysis combined a nonrandomised cohort with selected participants from another cohort. Baseline risk and the post hoc selection limit comparisons.",
  au: "The small post hoc analysis includes follow-up from an extension study. Few patients contributed to each treatment setting.",
  al: "The genetic subgroup was prespecified. The estimate within it does not establish a difference in benefit by genetic status.",
  split: "Small subgroups can give unstable estimates. The paper reports no interaction test for these strata.",
  covid: "Censoring deaths from COVID changes the survival question. Those who died may have had other risk factors for progression or death.",
  als: "Only patients who started treatment contributed to safety. The zanubrutinib percentages do not all agree with the arm size printed in the table. No denominator was inferred.",
  ck: "Chromosome findings were measured, not assigned. These groups can differ in other prognostic factors and the comparison cannot show a treatment effect.",
  smm: "The retrospective cohort excluded early progression and required follow-up. These estimates may understate risk for a newly diagnosed person.",
  model: "The authors selected predictors in the same cohort. Missing measurements reduced the sample. Associations with progression cannot establish a benefit from early treatment.",
  score: "Only patients with cytogenetic data contributed. These figures describe the model development sample and may differ in another population.",
  review: "The review summarises separate cohorts with different eligibility and follow-up. These data cannot establish which CAR T-cell product works better.",
  duration: "Duration describes responders only. The review does not give the precise starting rule or a comparison with another treatment.",
  tox: "The review combines reports with different follow-up. Toxicity definitions and reporting may differ between studies.",
  disagree: "The review gives inconsistent figures or labels. Check the primary study before using this estimate.",
  emd: "The presence of disease outside the marrow was not randomised. Differences in baseline risk may explain the association.",
  maic: "The comparison used separate studies and adjusted for measured differences. Unmeasured differences in eligibility, case mix or follow-up can confound it. The review gives no interval or test for this estimate.",
  intact: "These patients lacked the genetic alterations used to define the high-risk subgroup. This descriptive analysis cannot isolate the effect of genetic status.",
  readers: "Investigators knew the treatment assignment. The paper also provides a separate blinded review of progression, with different estimates.",
  postResponse: "Response can deepen over time. These post hoc results were investigator assessed after the independent review stopped.",
};

type Mode = "rate" | "single" | "effect" | "subgroup" | "prognosis" | "indirect";
type Note = "analysis" | "confounded" | "subgroup" | "imprecise";
type Treatment = { intervention: string[]; comparator: string[] };
const alone = (intervention: string[]): Treatment => ({ intervention, comparator: [] });
const threeArms = "Acalabrutinib with obinutuzumab, acalabrutinib alone and chlorambucil with obinutuzumab";
const highRisk: Situation = { cancer: "cll", cllTp53Status: ["del17p-or-tp53-mutated"] };

function report(slice: SliceAddition, population: Situation, treatment: Treatment, regimen?: string) {
  return (id: string, endpoint: Endpoint, mode: Mode, limit: keyof typeof limits, statement: string, ...notes: Note[]) => {
    const single = mode === "single";
    const effect = mode === "effect" || mode === "subgroup";
    const safety = ["adverse-event", "cardiac-event", "second-primary", "treatment-discontinuation"].includes(endpoint);
    const note = limits[limit];
    const applicability: Record<string, string> = {};
    for (const key of notes) applicability[key] = key === "imprecise" ? "The interval includes no difference." : note;
    const comparatorKind = treatment.comparator.length ? "active" : "none";
    slice.bindings.push({ result: id, population, endpoint, ...treatment, comparatorKind, regimen });
    const isCohort = population.cancer === "smouldering-myeloma";
    const inference = mode === "indirect" ? "cross-trial" : single ? (isCohort ? "observational-rate" : "single-arm") :
      mode === "prognosis" ? "prognostic-association" : mode === "subgroup" ? "randomized-subgroup" :
        effect ? "randomized-comparison" : "rate-description";
    const evidence: NonNullable<SliceAddition["claims"][number]["evidence"]> = [
      { result: id, direction: "supports", applicability, inference },
    ];
    // These abstract estimates describe the same patients. Keep a single claim for both readings.
    if (id === "p91-et-pfs-median") {
      const result = "cll-elevate-tn-pfs-median-2025";
      slice.bindings.push({ result, population, endpoint, ...treatment, comparatorKind, regimen });
      evidence.push({ result, direction: "supports", inference: "rate-description", applicability: {},
        overlapNote: "The abstract repeats the medians without the interval for the control arm." });
    }
    if (id === "p91-zan-al-os-36") {
      evidence.push({ result: "cll-alpine-tp53-os-36m-2026", direction: "supports", inference: "rate-description",
        applicability: { subgroup: limits.al, analysis: "The abstract gives the same exploratory landmark estimates." },
        overlapNote: "The full text adds the confidence intervals to the abstract estimates." });
    }
    slice.claims.push({
      id, situation: population, statement, ...treatment, regimen, outcome: { endpoint },
      kind: safety ? "safety" : effect ? "effect" : mode === "prognosis" ? "prognosis" : "rate",
      evidence,
    });
    slice.defeaters.push({
      id: id + (single || limit === "seq" ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: "open", statement: single || limit === "seq" ? "There is no treatment control for this estimate. " + note : note,
    });
  };
}

const ao = report(cll, olderFirst, arms.etAo);
const mono = report(cll, olderFirst, arms.etA);
const combo = report(cll, olderFirst, arms.etAoVsA);
const three = report(cll, olderFirst, arms.etAo, threeArms);
const ighv = report(cll, olderUnmutatedFirst, arms.etAo, threeArms);
const tp = report(cll, olderTp53First, arms.etAo, threeArms);
const pooled = report(cll, olderFirst, alone(arms.etA.intervention), "Acalabrutinib with or without obinutuzumab");
const onlyAO = report(cll, olderFirst, alone(arms.etAo.intervention));
const onlyA = report(cll, olderFirst, alone(arms.etA.intervention));
const onlyO = report(cll, olderFirst, alone(arms.etA.comparator));
const seq = report(cll, olderTp53First, arms.sequoiaSingle);
const seqIntact = report(cll, olderIntactFirst, arms.sequoiaSingle);
const bothAl = report(cll, relapsedBtkNaiveTp53, alone([]), "Karyotype groups in ALPINE");
const al = report(cll, relapsedBtkNaiveTp53, arms.alpine);
const intactAl = report(cll, { ...relapsedBtkNaive, cllTp53Status: ["intact"] }, arms.alpine);
const au = report(cll, highRisk, arms.sequoiaSingle);
const auFirst = report(cll, { ...highRisk, cllLine: ["first-line"] }, arms.sequoiaSingle);
const auRr = report(cll, { ...highRisk, cllLine: ["relapsed-refractory"] }, arms.sequoiaSingle);
const smm = report(myeloma, { cancer: "smouldering-myeloma" }, alone([]));
const legend = report(myeloma, relapse, alone(cilta));
const cart = report(myeloma, { ...relapse, myelomaExposure: ["triple-class", "triple-class-refractory"] }, alone(cilta));
const cartA = report(myeloma, { ...bcmaNaive, priorMyelomaLines: ["one", "two", "three"], lenalidomideRefractory: ["yes"] }, alone(cilta));
const cartB = report(myeloma, { ...bcmaNaive, priorMyelomaLines: ["one"] }, alone(cilta));
const kar = report(myeloma, relapse, alone(ide));
const maic = report(myeloma, { ...relapse, myelomaExposure: ["triple-class", "triple-class-refractory"] }, { intervention: cilta, comparator: ide });

// ELEVATE-TN, six-year follow-up
ao("p91-et-pfs-ao", "progression-free-survival", "effect", "post",
  "Acalabrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab had a progression-free survival hazard ratio of 0.14.", "analysis");
ao("p91-et-orr-ao", "objective-response", "rate", "postResponse",
  "Acalabrutinib plus obinutuzumab had a response rate of 96.1% compared with 83.1% with chlorambucil and obinutuzumab.", "analysis");
mono("p91-et-pfs-mono", "progression-free-survival", "effect", "post",
  "Acalabrutinib versus chlorambucil plus obinutuzumab had a progression-free survival hazard ratio of 0.24.", "analysis");
mono("p91-et-orr-mono", "objective-response", "rate", "postResponse",
  "Acalabrutinib had a response rate of 89.9% compared with 83.1% with chlorambucil and obinutuzumab.", "analysis");
combo("p91-et-pfs-combo", "progression-free-survival", "effect", "post",
  "The progression-free survival hazard ratio for adding obinutuzumab to acalabrutinib was 0.58.", "analysis");
combo("p91-et-pfs-nodes", "progression-free-survival", "subgroup", "sub",
  "For patients with lymph nodes at least 5 cm across, the progression-free survival hazard ratio for adding obinutuzumab was 0.67.", "subgroup", "analysis", "imprecise");
three("p91-et-pfs-landmark", "progression-free-survival", "rate", "post",
  "Progression-free survival at 72 months was 78%, 61.5%, 17.2% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "analysis");
three("p91-et-pfs-median", "progression-free-survival", "rate", "post",
  "Median progression-free survival was unreached in both acalabrutinib arms and 27.8 months with chemoimmunotherapy.", "analysis");
three("p91-et-os-landmark", "overall-survival", "rate", "os",
  "Overall survival at 72 months was 83.9%, 75.5%, 74.7% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "analysis");
three("p91-et-os-median", "overall-survival", "rate", "os",
  "No arm reached median overall survival.", "analysis");
ao("p91-et-os-ao", "overall-survival", "effect", "os",
  "Acalabrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab had an overall survival hazard ratio of 0.62.", "analysis");
mono("p91-et-os-mono", "overall-survival", "effect", "os",
  "In ELEVATE-TN, acalabrutinib alone versus chlorambucil plus obinutuzumab had an overall survival hazard ratio of 0.89 (95% CI 0.58 to 1.35, P = 0.5868).", "analysis", "imprecise");
combo("p91-et-os-combo", "overall-survival", "effect", "os",
  "In ELEVATE-TN, acalabrutinib plus obinutuzumab versus acalabrutinib alone had an overall survival hazard ratio of 0.69 (95% CI 0.44 to 1.09, P = 0.122).", "analysis", "imprecise");
ighv("p91-et-os-ighv", "overall-survival", "rate", "sub",
  "Unmutated IGHV was associated with 72-month survival of 83.6%, 76.4%, 74.3% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "subgroup", "analysis");
tp("p91-et-os-tp", "overall-survival", "rate", "sub",
  "Deletion of 17p or mutated TP53 was associated with 72-month survival of 67.5%, 71.6%, 53.2% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "subgroup", "analysis");
three("p91-et-os-ck", "overall-survival", "rate", "sub",
  "Complex karyotype with at least three abnormalities was associated with 72-month survival of 73.5%, 71.3%, 64.4% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "subgroup", "analysis");
three("p91-et-os-ck-high", "overall-survival", "rate", "sub",
  "Complex karyotype with at least five abnormalities was associated with 72-month survival of 55.6%, 62.5%, 45.5% with combination acalabrutinib, acalabrutinib alone and chemoimmunotherapy respectively.", "subgroup", "analysis");
combo("p91-et-orr-combo", "objective-response", "rate", "postResponse",
  "Overall response occurred in 96% with added obinutuzumab and 90% with acalabrutinib alone.", "analysis");
combo("p91-et-cr-combo", "complete-response", "rate", "postResponse",
  "Complete response occurred in 37% with added obinutuzumab and 19% with acalabrutinib alone.", "analysis");
three("p91-et-cr", "complete-response", "rate", "postResponse",
  "Complete response occurred in 36.9% with combination acalabrutinib, 19.0% with monotherapy and 13.6% with chemoimmunotherapy.", "analysis");
three("p91-et-mrd", "mrd-negativity", "rate", "mrd",
  "Among complete responders, blood residual disease was undetectable in 40.9% with combination acalabrutinib, 8.8% with monotherapy and 8.3% with chemoimmunotherapy.", "subgroup", "analysis");
pooled("p91-et-model-26-age", "progression-free-survival", "prognosis", "predict",
  "In the acalabrutinib arms, age at least 70 had an adjusted hazard ratio of 1.64 for progression or death.", "analysis", "confounded");
pooled("p91-et-model-26-ecog", "progression-free-survival", "prognosis", "predict",
  "In the acalabrutinib arms, ecog performance status at least 2 had an adjusted hazard ratio of 2.87 for progression or death.", "analysis", "confounded");
pooled("p91-et-model-31-age", "overall-survival", "prognosis", "predict",
  "In the acalabrutinib arms, age at least 70 had an adjusted hazard ratio of 2.54 for death.", "analysis", "confounded");
pooled("p91-et-model-31-ecog", "overall-survival", "prognosis", "predict",
  "In the acalabrutinib arms, ecog performance status at least 2 had an adjusted hazard ratio of 2.68 for death.", "analysis", "confounded");
onlyAO("p91-et-response-hr-2", "progression-free-survival", "prognosis", "response",
  "Acalabrutinib plus obinutuzumab had a progression-free survival hazard ratio of 0.29 for complete responders compared with others.", "analysis", "confounded");
onlyAO("p91-et-response-2-1", "overall-survival", "prognosis", "response",
  "Death occurred in 4.5% of complete responders and 16.8% of others with acalabrutinib plus obinutuzumab.", "analysis", "confounded");
onlyAO("p91-et-response-2-2", "clinical-progression", "prognosis", "response",
  "Disease progression occurred in 6.1% of complete responders and 13.3% of others with acalabrutinib plus obinutuzumab.", "analysis", "confounded");
onlyAO("p91-et-response-2-3", "progression-free-survival", "prognosis", "response",
  "Progression or death occurred in 10.6% of complete responders and 30.1% of others with acalabrutinib plus obinutuzumab.", "analysis", "confounded");
onlyA("p91-et-response-hr-6", "progression-free-survival", "prognosis", "response",
  "Acalabrutinib had a progression-free survival hazard ratio of 0.2 for complete responders compared with others.", "analysis", "confounded");
onlyA("p91-et-response-6-1", "overall-survival", "prognosis", "response",
  "Death occurred in 5.9% of complete responders and 17.9% of others with acalabrutinib.", "analysis", "confounded");
onlyA("p91-et-response-6-2", "clinical-progression", "prognosis", "response",
  "Disease progression occurred in 5.9% of complete responders and 23.4% of others with acalabrutinib.", "analysis", "confounded");
onlyA("p91-et-response-6-3", "progression-free-survival", "prognosis", "response",
  "Progression or death occurred in 11.8% of complete responders and 41.4% of others with acalabrutinib.", "analysis", "confounded");
pooled("p91-et-response-hr-10", "progression-free-survival", "prognosis", "response",
  "Pooled acalabrutinib had a progression-free survival hazard ratio of 0.23 for complete responders compared with others.", "analysis", "confounded");
pooled("p91-et-response-10-1", "overall-survival", "prognosis", "response",
  "Death occurred in 5% of complete responders and 17.4% of others with pooled acalabrutinib.", "analysis", "confounded");
pooled("p91-et-response-10-2", "clinical-progression", "prognosis", "response",
  "Disease progression occurred in 6% of complete responders and 19% of others with pooled acalabrutinib.", "analysis", "confounded");
pooled("p91-et-response-10-3", "progression-free-survival", "prognosis", "response",
  "Progression or death occurred in 11% of complete responders and 36.4% of others with pooled acalabrutinib.", "analysis", "confounded");
onlyO("p91-et-response-hr-14", "progression-free-survival", "prognosis", "response",
  "Chlorambucil plus obinutuzumab had a progression-free survival hazard ratio of 0.34 for complete responders compared with others.", "analysis", "confounded");
onlyO("p91-et-response-14-1", "overall-survival", "prognosis", "response",
  "Death occurred in 8.3% of complete responders and 7.2% of others with chlorambucil plus obinutuzumab.", "analysis", "confounded");
onlyO("p91-et-response-14-2", "clinical-progression", "prognosis", "response",
  "Disease progression occurred in 41.7% of complete responders and 67.3% of others with chlorambucil plus obinutuzumab.", "analysis", "confounded");
onlyO("p91-et-response-14-3", "progression-free-survival", "prognosis", "response",
  "Progression or death occurred in 50% of complete responders and 74.5% of others with chlorambucil plus obinutuzumab.", "analysis", "confounded");
onlyA("p91-et-cross-median", "progression-free-survival", "single", "cross",
  "Median time to second progression or death was unreached after crossover.", "analysis");
onlyA("p91-et-cross-rate", "progression-free-survival", "single", "cross",
  "In the crossover group, 53.6% were free of second progression or death at 72 months.", "analysis");
three("p91-et-grade-2", "adverse-event", "rate", "treated",
  "Grade 3 or worse Diarrhea was reported in 6.2% with acalabrutinib plus obinutuzumab, 0.6% with acalabrutinib alone and 1.8% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-3", "adverse-event", "rate", "treated",
  "Grade 3 or worse Neutropenia was reported in 30.9% with acalabrutinib plus obinutuzumab, 11.7% with acalabrutinib alone and 42% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-4", "adverse-event", "rate", "treated",
  "Grade 3 or worse COVID-19 was reported in 9% with acalabrutinib plus obinutuzumab, 7.3% with acalabrutinib alone and 0% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-5", "adverse-event", "rate", "treated",
  "Grade 3 or worse Anemia was reported in 7.3% with acalabrutinib plus obinutuzumab, 8.9% with acalabrutinib alone and 7.7% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-6", "adverse-event", "rate", "treated",
  "Grade 3 or worse Thrombocytopenia was reported in 8.4% with acalabrutinib plus obinutuzumab, 3.4% with acalabrutinib alone and 11.2% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-7", "adverse-event", "rate", "treated",
  "Grade 3 or worse Pneumonia was reported in 7.3% with acalabrutinib plus obinutuzumab, 6.1% with acalabrutinib alone and 1.8% with chemoimmunotherapy.", "confounded");
three("p91-et-grade-8", "adverse-event", "rate", "treated",
  "Grade 3 or worse Syncope was reported in 5.1% with acalabrutinib plus obinutuzumab, 2.2% with acalabrutinib alone and 0.6% with chemoimmunotherapy.", "confounded");
combo("p91-et-high", "adverse-event", "rate", "treated",
  "Grade 3 or worse adverse events were reported in 84.3% with acalabrutinib plus obinutuzumab, 70.4% with acalabrutinib alone.", "confounded");
combo("p91-et-af", "cardiac-event", "rate", "treated",
  "Grade 3 or worse atrial fibrillation was reported in 1.7% with acalabrutinib plus obinutuzumab, 1.7% with acalabrutinib alone.", "confounded");
combo("p91-et-bp", "adverse-event", "rate", "treated",
  "Grade 3 or worse hypertension was reported in 4.5% with acalabrutinib plus obinutuzumab, 5% with acalabrutinib alone.", "confounded");
combo("p91-et-bleed", "adverse-event", "rate", "treated",
  "Grade 3 or worse major haemorrhage was reported in 6.7% with acalabrutinib plus obinutuzumab, 4.5% with acalabrutinib alone.", "confounded");
combo("p91-et-spm", "second-primary", "rate", "treated",
  "Grade 3 or worse second primary cancer was reported in 9.6% with acalabrutinib plus obinutuzumab, 5% with acalabrutinib alone.", "confounded");
combo("p91-et-spm-ex", "second-primary", "rate", "treated",
  "Grade 3 or worse second cancer excluding nonmelanoma skin cancer was reported in 7.3% with acalabrutinib plus obinutuzumab, 3.9% with acalabrutinib alone.", "confounded");
combo("p91-et-study", "treatment-discontinuation", "rate", "stop",
  "Study discontinuation of acalabrutinib was reported in 45.8% with acalabrutinib plus obinutuzumab, 53.1% with acalabrutinib alone.");
combo("p91-et-tox", "treatment-discontinuation", "rate", "stop",
  "Discontinuation of acalabrutinib for adverse events in the disposition analysis was reported in 20.1% with acalabrutinib plus obinutuzumab, 17.9% with acalabrutinib alone.");
combo("p91-et-pd", "treatment-discontinuation", "rate", "stop",
  "Discontinuation for progression was reported in 6.1% with acalabrutinib plus obinutuzumab, 14% with acalabrutinib alone.");
combo("p91-et-death", "treatment-discontinuation", "rate", "stop",
  "Discontinuation owing to death was reported in 2.2% with acalabrutinib plus obinutuzumab, 8.9% with acalabrutinib alone.");
combo("p91-et-permanent", "treatment-discontinuation", "rate", "stop",
  "Permanent discontinuation of acalabrutinib was reported in 44.4% with acalabrutinib plus obinutuzumab, 53.1% with acalabrutinib alone.", "confounded");
combo("p91-et-reduction", "adverse-event", "rate", "treated",
  "Permanent dose reduction of acalabrutinib was reported in 3.9% with acalabrutinib plus obinutuzumab, 1.7% with acalabrutinib alone.", "confounded");
combo("p91-et-stop", "treatment-discontinuation", "rate", "stop",
  "Discontinuation of acalabrutinib for adverse events in the safety analysis was reported in 21.2% with acalabrutinib plus obinutuzumab, 17.9% with acalabrutinib alone.", "confounded");
three("p91-et-all-deaths", "overall-survival", "rate", "treated",
  "Death from any cause including crossover was reported in 18% with acalabrutinib plus obinutuzumab, 24.6% with acalabrutinib alone and 25.4% with chemoimmunotherapy.", "confounded");
three("p91-et-pd-deaths", "disease-specific-survival", "rate", "treated",
  "Death from progression including crossover was reported in 2.8% with acalabrutinib plus obinutuzumab, 2.2% with acalabrutinib alone and 2.4% with chemoimmunotherapy.", "confounded");
three("p91-et-early", "adverse-event", "rate", "treated",
  "Death within 30 days of last dose was reported in 7.9% with acalabrutinib plus obinutuzumab, 10.1% with acalabrutinib alone and 5.3% with chemoimmunotherapy.", "confounded");
onlyAO("p91-et-obi", "treatment-discontinuation", "single", "treated",
  "Obinutuzumab discontinuation for adverse events were reported in 5.6% with acalabrutinib plus obinutuzumab.");
onlyA("p91-et-cross-spm", "second-primary", "single", "cross",
  "Grade 3 or worse second primary cancer after crossover was reported in 2.5% with acalabrutinib.");
onlyA("p91-et-cross-ex", "second-primary", "single", "cross",
  "Grade 3 or worse second cancer excluding nonmelanoma skin cancer after crossover was reported in 2.5% with acalabrutinib.");
onlyO("p91-et-pre", "overall-survival", "single", "treated",
  "Death excluding crossover was reported in 15.4% with chlorambucil plus obinutuzumab.");
onlyO("p91-et-pre-early", "adverse-event", "single", "treated",
  "Death within 30 days excluding crossover was reported in 1.2% with chlorambucil plus obinutuzumab.");
combo("p91-et-infection", "treatment-discontinuation", "rate", "treated",
  "Infections accounted for 3 of 4 deaths leading to discontinuation with the combination and 5 of 16 with monotherapy.", "subgroup", "confounded");
combo("p91-et-covid-stop", "treatment-discontinuation", "rate", "treated",
  "COVID-19 led to 3 discontinuations with combination treatment and 5 with monotherapy.", "confounded");
three("p91-et-high-risk", "progression-free-survival", "subgroup", "sub",
  "For patients with high-risk genomic features, the authors reported higher progression-free survival at 72 months in both acalabrutinib arms than with chemoimmunotherapy.", "subgroup", "analysis");
combo("p91-et-high-risk-combo", "progression-free-survival", "subgroup", "sub",
  "The post hoc comparison in high-risk genomic subgroups found no significant reduction in progression or death with added obinutuzumab.", "subgroup", "analysis");

// SEQUOIA, ALPINE and AU-003
seq("p91-zan-pfs", "progression-free-survival", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, progression-free survival at 60 months was 70.7% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-pfs-median", "progression-free-survival", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, median progression-free survival was not reached with zanubrutinib.", "subgroup", "analysis");
seqIntact("p91-zan-intact-pfs", "progression-free-survival", "single", "intact",
  "In SEQUOIA patients without either genetic alteration, progression-free survival at 60 months was 76.5% with zanubrutinib.", "subgroup", "analysis");
seqIntact("p91-zan-intact-pfs-median", "progression-free-survival", "single", "intact",
  "In SEQUOIA patients without either genetic alteration, median progression-free survival was not reached with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-os", "overall-survival", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, overall survival at 60 months was 82.3% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-os-median", "overall-survival", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, median overall survival was not reached with zanubrutinib.", "subgroup", "analysis");
seqIntact("p91-zan-intact-os", "overall-survival", "single", "intact",
  "In SEQUOIA patients without either genetic alteration, overall survival at 60 months was 86.9% with zanubrutinib.", "subgroup", "analysis");
seqIntact("p91-zan-intact-os-median", "overall-survival", "single", "intact",
  "In SEQUOIA patients without either genetic alteration, median overall survival was not reached with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-pfs-covid", "progression-free-survival", "single", "covid",
  "In the high-risk subgroup of SEQUOIA, progression-free survival censoring COVID deaths at 60 months was 72.2% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-os-covid", "overall-survival", "single", "covid",
  "In the high-risk subgroup of SEQUOIA, overall survival censoring COVID deaths at 60 months was 84.7% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-pfs-ighv", "progression-free-survival", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, progression-free survival by IGHV status at 60 months was reported as follows (Mutated IGHV 76.3%, Unmutated IGHV 67.1%).", "subgroup", "analysis", "confounded");
seq("p91-zan-seq-ck", "progression-free-survival", "single", "ck",
  "In the high-risk subgroup of SEQUOIA, progression-free survival by complex karyotype at 60 months was reported as follows (Complex karyotype 68.5%, Without complex karyotype 72.2%).", "subgroup", "analysis", "confounded");
bothAl("p91-zan-al-ck", "progression-free-survival", "prognosis", "ck",
  "In the high-risk subgroup of ALPINE, progression-free survival by complex karyotype at 36 months was reported as follows (Complex karyotype 42.9%, Without complex karyotype 68.5%).", "subgroup", "confounded");
al("p91-zan-al-covid", "progression-free-survival", "rate", "covid",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival censoring COVID deaths at 36 months was 62.5% with zanubrutinib and 39.9% with ibrutinib.", "subgroup");
al("p91-zan-al-first", "progression-free-survival", "rate", "split",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival after one prior line at 36 months was 61.9% with zanubrutinib and 49.9% with ibrutinib.", "subgroup");
al("p91-zan-al-later", "progression-free-survival", "rate", "split",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival after two or more prior lines at 36 months was 53.8% with zanubrutinib and 27.8% with ibrutinib.", "subgroup");
al("p91-zan-al-mut", "progression-free-survival", "rate", "split",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival with mutated IGHV at 36 months was 72.9% with zanubrutinib and 57.2% with ibrutinib.", "subgroup");
al("p91-zan-al-unmut", "progression-free-survival", "rate", "split",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival with unmutated IGHV at 36 months was 54.6% with zanubrutinib and 32.2% with ibrutinib.", "subgroup");
al("p91-zan-irc-hr", "progression-free-survival", "subgroup", "al",
  "In ALPINE, the independently reviewed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.56 in the high-risk subgroup.", "subgroup");
al("p91-zan-irc-median", "progression-free-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, median independently reviewed progression-free survival was 50.2 months with zanubrutinib and 28 months with ibrutinib.", "subgroup");
intactAl("p91-zan-irc-intact-hr", "progression-free-survival", "subgroup", "split",
  "In ALPINE, the independently reviewed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.75 in the subgroup without either genetic alteration.", "subgroup");
intactAl("p91-zan-irc-intact-median", "progression-free-survival", "rate", "split",
  "In ALPINE patients without either genetic alteration, median independently reviewed progression-free survival was 50.1 months with zanubrutinib and 44.6 months with ibrutinib.", "subgroup");
al("p91-zan-investigator-hr", "progression-free-survival", "subgroup", "readers",
  "In ALPINE, the investigator-assessed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.51 in the high-risk subgroup.", "subgroup");
al("p91-zan-investigator-median", "progression-free-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, median investigator-assessed progression-free survival was 49.7 months with zanubrutinib and 27.7 months with ibrutinib.", "subgroup");
al("p91-zan-irc-36", "progression-free-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, independently reviewed progression-free survival at 36 months was 59.3% with zanubrutinib and 41.6% with ibrutinib.", "subgroup");
al("p91-zan-irc-covid-36", "progression-free-survival", "rate", "covid",
  "In the high-risk subgroup of ALPINE, independently reviewed progression-free survival censoring COVID deaths at 36 months was 63.7% with zanubrutinib and 43.1% with ibrutinib.", "subgroup");
intactAl("p91-zan-irc-intact-36", "progression-free-survival", "rate", "split",
  "In ALPINE patients without either genetic alteration, independently reviewed progression-free survival at 36 months was 69.8% with zanubrutinib and 60.6% with ibrutinib.", "subgroup");
al("p91-zan-inv-36", "progression-free-survival", "rate", "readers",
  "In the high-risk subgroup of ALPINE, investigator-assessed progression-free survival at 36 months was 59.2% with zanubrutinib and 38.5% with ibrutinib.", "subgroup");
al("p91-zan-al-os-hr", "overall-survival", "subgroup", "al",
  "In ALPINE, the overall survival hazard ratio for zanubrutinib versus ibrutinib was 0.73 in the high-risk subgroup.", "subgroup", "imprecise");
al("p91-zan-al-os-36", "overall-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, overall survival at 36 months was 73.6% with zanubrutinib and 72.5% with ibrutinib.", "subgroup");
al("p91-zan-al-os-median", "overall-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, median overall survival was not reached in either arm.", "subgroup");
al("p91-zan-al-covid-os-hr", "overall-survival", "subgroup", "covid",
  "In ALPINE, the overall survival censoring COVID deaths hazard ratio for zanubrutinib versus ibrutinib was 0.63 in the high-risk subgroup.", "subgroup", "imprecise");
al("p91-zan-al-covid-os-36", "overall-survival", "rate", "covid",
  "In the high-risk subgroup of ALPINE, overall survival censoring COVID deaths at 36 months was 78.8% with zanubrutinib and 74.8% with ibrutinib.", "subgroup");
al("p91-zan-al-covid-os-median", "overall-survival", "rate", "covid",
  "In the high-risk subgroup of ALPINE, median overall survival censoring COVID deaths was not reached in either arm.", "subgroup");
intactAl("p91-zan-al-intact-os-hr", "overall-survival", "subgroup", "split",
  "In ALPINE, the overall survival hazard ratio for zanubrutinib versus ibrutinib was 0.8 in the subgroup without either genetic alteration.", "subgroup", "imprecise");
intactAl("p91-zan-al-intact-os-36", "overall-survival", "rate", "split",
  "In ALPINE patients without either genetic alteration, overall survival at 36 months was 85.2% with zanubrutinib and 81.9% with ibrutinib.", "subgroup");
intactAl("p91-zan-al-intact-os-median", "overall-survival", "rate", "split",
  "In ALPINE patients without either genetic alteration, median overall survival was not reached in either arm.", "subgroup");
al("p91-zan-al-deaths", "overall-survival", "rate", "al",
  "In the high-risk subgroup of ALPINE, 21 of 75 patients died with zanubrutinib and 26 of 75 with ibrutinib.", "subgroup");
au("p91-zan-au-pd", "clinical-progression", "single", "au",
  "AU-003 reported progressive disease (Zanubrutinib 10 of 24).", "subgroup", "analysis");
au("p91-zan-au-os", "overall-survival", "single", "au",
  "AU-003 reported that median overall survival with zanubrutinib was not reached.", "subgroup", "analysis");
auFirst("p91-zan-au-first", "progression-free-survival", "single", "au",
  "Among previously untreated AU-003 participants, 4 of 5 remained progression free at 60 months.", "subgroup", "analysis");
auRr("p91-zan-au-rr", "progression-free-survival", "single", "au",
  "In relapsed or refractory disease, AU-003 reported progression-free survival of 50.6% at 60 months with zanubrutinib.", "subgroup", "analysis");
auRr("p91-zan-au-rr-pfs", "progression-free-survival", "single", "au",
  "In relapsed or refractory disease, AU-003 reported median progression-free survival of 61.4 months with zanubrutinib.", "subgroup", "analysis");
auRr("p91-zan-au-rr-os", "overall-survival", "single", "au",
  "In relapsed or refractory disease, AU-003 reported that median overall survival with zanubrutinib was not reached.", "subgroup", "analysis");
seq("p91-zan-seq-orr", "objective-response", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, response including partial response with lymphocytosis was 96.9% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-seq-cr", "complete-response", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, complete response including incomplete count recovery was 17.3% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-orr", "objective-response", "rate", "al",
  "In the high-risk subgroup of ALPINE, response including partial response with lymphocytosis by investigators was 89.3% with zanubrutinib and 76% with ibrutinib.", "subgroup");
al("p91-zan-al-irc", "objective-response", "rate", "al",
  "In the high-risk subgroup of ALPINE, response including partial response with lymphocytosis by independent review was 90.7% with zanubrutinib and 80% with ibrutinib.", "subgroup");
seq("p91-zan-seq-early", "complete-response", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, complete response including incomplete count recovery at 18 months was 3% with zanubrutinib.", "subgroup", "analysis");
seq("p91-zan-seq-late", "complete-response", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, complete response including incomplete count recovery at 36 months was 10% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-early", "complete-response", "rate", "al",
  "In the high-risk subgroup of ALPINE, complete response including incomplete count recovery at 24 months was 8% with zanubrutinib and 4% with ibrutinib.", "subgroup");
al("p91-zan-al-late", "complete-response", "rate", "al",
  "In the high-risk subgroup of ALPINE, complete response including incomplete count recovery at 48 months was 11% with zanubrutinib and 5% with ibrutinib.", "subgroup");
al("p91-zan-al-cr", "complete-response", "rate", "al",
  "In the high-risk subgroup of ALPINE, complete response including incomplete count recovery was 12% with zanubrutinib and 5% with ibrutinib.", "subgroup");
au("p91-zan-au-orr", "objective-response", "single", "au",
  "AU-003 reported response including partial response with lymphocytosis (Zanubrutinib 88%).", "subgroup", "analysis");
au("p91-zan-au-cr", "complete-response", "single", "au",
  "AU-003 reported complete response including incomplete count recovery (Zanubrutinib 29%).", "subgroup", "analysis");
seq("p91-zan-seq-safety-2-0", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, a treatment-emergent adverse event was reported in 97.6% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-0", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, a treatment-emergent adverse event was reported in 97.3% with zanubrutinib and 100% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-1", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, a grade 3 or worse adverse event was reported in 66.9% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-1", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, a grade 3 or worse adverse event was reported in 78.4% with zanubrutinib and 84% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-2", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, a serious adverse event was reported in 55.9% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-2", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, a serious adverse event was reported in 52.7% with zanubrutinib and 61.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-3", "treatment-discontinuation", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, discontinuation due to an adverse event was 19.7% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-3", "treatment-discontinuation", "rate", "als",
  "In the high-risk subgroup of ALPINE, discontinuation due to an adverse event was 23% with zanubrutinib and 33.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-4", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, dose interruption due to an adverse event was 68.5% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-4", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, dose interruption due to an adverse event was 54.1% with zanubrutinib and 60% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-5", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, dose reduction due to an adverse event was 11% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-5", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, dose reduction due to an adverse event was 10.8% with zanubrutinib and 17.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-2-6", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, a fatal adverse event was reported in 7.1% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-2-6", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, a fatal adverse event was reported in 17.6% with zanubrutinib and 18.7% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-0", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse anaemia was 0.8% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-0", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse anaemia was 6.8% with zanubrutinib and 2.7% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-1", "cardiac-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse atrial fibrillation or flutter was 3.9% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-1", "cardiac-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse atrial fibrillation or flutter was 1.4% with zanubrutinib and 1.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-2", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse haemorrhage was 7.1% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-2", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse haemorrhage was 5.4% with zanubrutinib and 1.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-3", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse major haemorrhage was 7.1% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-3", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse major haemorrhage was 5.4% with zanubrutinib and 1.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-4", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse hypertension was 7.9% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-4", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse hypertension was 17.6% with zanubrutinib and 10.7% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-5", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse infection was 31.5% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-5", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse infection was 35.1% with zanubrutinib and 36% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-6", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse opportunistic infection was 0.8% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-6", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse opportunistic infection was 2.7% with zanubrutinib and 1.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-7", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse neutropenia was 15.7% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-7", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse neutropenia was 23% with zanubrutinib and 30.7% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-8", "second-primary", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse second primary cancer was 7.9% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-8", "second-primary", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse second primary cancer was 6.8% with zanubrutinib and 2.7% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-9", "second-primary", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse skin cancer was 1.6% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-9", "second-primary", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse skin cancer was 1.4% with zanubrutinib and 1.3% with ibrutinib.", "subgroup", "confounded");
seq("p91-zan-seq-safety-3-10", "adverse-event", "single", "seq",
  "In the high-risk subgroup of SEQUOIA, grade 3 or worse thrombocytopenia was 1.6% with zanubrutinib.", "subgroup", "analysis");
al("p91-zan-al-safety-3-10", "adverse-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, grade 3 or worse thrombocytopenia was 5.4% with zanubrutinib and 2.7% with ibrutinib.", "subgroup", "confounded");
al("p91-zan-af", "cardiac-event", "rate", "als",
  "In the high-risk subgroup of ALPINE, atrial fibrillation of any grade was 4.1% with zanubrutinib and 16% with ibrutinib.", "subgroup", "confounded");
al("p91-zan-consistency-lines", "progression-free-survival", "subgroup", "split",
  "The ALPINE authors describe a trend toward longer progression-free survival with zanubrutinib than ibrutinib across prior treatment groups.", "subgroup");
al("p91-zan-consistency-ighv", "progression-free-survival", "subgroup", "split",
  "The ALPINE authors describe higher progression-free survival with zanubrutinib than ibrutinib for both IGHV groups.", "subgroup");
intactAl("p91-zan-intact-deaths", "overall-survival", "rate", "split",
  "In ALPINE patients without either genetic alteration, 48 deaths were reported with zanubrutinib and 57 with ibrutinib.", "subgroup");

// IMWG smouldering myeloma cohort
smm("p91-smm-ttp", "clinical-progression", "single", "smm",
  "Median time from diagnosis to progression was 6.4 years.");
smm("p91-smm-events", "clinical-progression", "single", "smm",
  "During follow-up, 815 patients progressed to myeloma or a related disorder.");
smm("p91-smm-progression-2", "clinical-progression", "single", "smm",
  "Progression risk at 2 years from diagnosis was 22%.");
smm("p91-smm-progression-5", "clinical-progression", "single", "smm",
  "Progression risk at 5 years from diagnosis was 42%.");
smm("p91-smm-progression-10", "clinical-progression", "single", "smm",
  "Progression risk at 10 years from diagnosis was 64%.");
smm("p91-smm-os-5", "overall-survival", "single", "smm",
  "Overall survival at 5 years from diagnosis was 93.8%.");
smm("p91-smm-os-10", "overall-survival", "single", "smm",
  "Overall survival at 10 years from diagnosis was 88.3%.");
smm("p91-smm-protein", "clinical-progression", "prognosis", "model",
  "Serum M-protein above 2 g/dL was associated with a progression hazard ratio of 2.07.", "subgroup", "confounded");
smm("p91-smm-flc", "clinical-progression", "prognosis", "model",
  "Involved to uninvolved free light chain ratio above 20 was associated with a progression hazard ratio of 2.66.", "subgroup", "confounded");
smm("p91-smm-marrow", "clinical-progression", "prognosis", "model",
  "A bone marrow plasma cell percentage above 20% was associated with a progression hazard ratio of 2.39.", "subgroup", "confounded");
smm("p91-smm-risk-16", "clinical-progression", "prognosis", "model",
  "Clinical model progression risks at 2 years were 6%, 18%, 44% in ascending risk groups.", "subgroup", "confounded");
smm("p91-smm-hr-16-0", "clinical-progression", "prognosis", "model",
  "Clinical model progression hazard ratio for one factor versus no factors was 2.99.", "subgroup", "confounded");
smm("p91-smm-hr-16-1", "clinical-progression", "prognosis", "model",
  "Clinical model progression hazard ratio for two or three factors versus no factors was 9.02.", "subgroup", "confounded");
smm("p91-smm-risk-17", "clinical-progression", "prognosis", "score",
  "Cytogenetic model progression risks at 2 years were 6%, 23%, 46%, 63% in ascending risk groups.", "subgroup", "confounded");
smm("p91-smm-hr-17-0", "clinical-progression", "prognosis", "score",
  "Cytogenetic model progression hazard ratio for one factor versus no factors was 4.16.", "subgroup", "confounded");
smm("p91-smm-hr-17-1", "clinical-progression", "prognosis", "score",
  "Cytogenetic model progression hazard ratio for two factors versus no factors was 9.82.", "subgroup", "confounded");
smm("p91-smm-hr-17-2", "clinical-progression", "prognosis", "score",
  "Cytogenetic model progression hazard ratio for at least three factors versus no factors was 15.5.", "subgroup", "confounded");
smm("p91-smm-risk-18", "clinical-progression", "prognosis", "score",
  "Weighted score progression risks at 2 years were 3.8%, 26%, 51%, 73% in ascending risk groups.", "subgroup", "confounded");
smm("p91-smm-hr-18-0", "clinical-progression", "prognosis", "score",
  "Weighted score progression hazard ratio for score 5 to 8 versus score 0 to 4 was 7.56.", "subgroup", "confounded");
smm("p91-smm-hr-18-1", "clinical-progression", "prognosis", "score",
  "Weighted score progression hazard ratio for score 9 to 12 versus score 0 to 4 was 17.3.", "subgroup", "confounded");
smm("p91-smm-hr-18-2", "clinical-progression", "prognosis", "score",
  "Weighted score progression hazard ratio for score above 12 versus score 0 to 4 was 31.9.", "subgroup", "confounded");
smm("p91-smm-univariate-1", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for age (per 10 years) was 1.09.", "confounded");
smm("p91-smm-univariate-2", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for female sex was 0.93.", "confounded", "imprecise");
smm("p91-smm-univariate-3", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for hemoglobin (g/dL) was 0.87.", "confounded");
smm("p91-smm-univariate-4", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for creatinine (mg/dL) was 1.2.", "confounded", "imprecise");
smm("p91-smm-univariate-5", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for calcium (mg/dL) was 0.98.", "confounded", "imprecise");
smm("p91-smm-univariate-6", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for albumin (g/dL) was 0.84.", "confounded", "imprecise");
smm("p91-smm-univariate-7", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for serum M-protein (g/dL) was 1.09.", "confounded");
smm("p91-smm-univariate-8", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for beta-2 microglobulin (mg/dL) was 1.21.", "confounded");
smm("p91-smm-univariate-9", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for absolute difference Kappa–Lambda (mg/dL), per 100 was 1.03.", "confounded");
smm("p91-smm-univariate-10", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for involved to uninvolved sFLC ratio, per 100 was 1.1.", "confounded");
smm("p91-smm-univariate-11", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for heavy-chain type (IgG versus IgM) was 0.92.", "confounded", "imprecise");
smm("p91-smm-univariate-12", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for heavy-chain type (IgG versus IgA) was 0.92.", "confounded", "imprecise");
smm("p91-smm-univariate-13", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for light-chain type (Kappa versus Lambda) was 0.83.", "confounded", "imprecise");
smm("p91-smm-univariate-15", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for immunoparesis was 1.53.", "confounded");
smm("p91-smm-univariate-16", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for urine M-spike (mg/24 h), per 1000 was 1.05.", "confounded", "imprecise");
smm("p91-smm-univariate-17", "clinical-progression", "prognosis", "model",
  "The unadjusted progression hazard ratio for marrow plasma cells per 10 percentage points was 1.44.", "confounded");
smm("p91-smm-score-3", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for free light chain ratio >10–25 was 1.99.", "subgroup", "confounded");
smm("p91-smm-score-4", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for free light chain ratio >25–40 was 2.61.", "subgroup", "confounded");
smm("p91-smm-score-5", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for free light chain ratio >40 was 4.73.", "subgroup", "confounded");
smm("p91-smm-score-8", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for serum M-protein >1.5–3 was 2.59.", "subgroup", "confounded");
smm("p91-smm-score-9", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for serum M-protein >3 was 3.65.", "subgroup", "confounded");
smm("p91-smm-score-12", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for marrow plasma cells >15–20 was 1.77.", "subgroup", "confounded");
smm("p91-smm-score-13", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for marrow plasma cells >20–30 was 2.74.", "subgroup", "confounded");
smm("p91-smm-score-14", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for marrow plasma cells >30–40 was 4.82.", "subgroup", "confounded");
smm("p91-smm-score-15", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for marrow plasma cells >40 was 7.42.", "subgroup", "confounded");
smm("p91-smm-score-16", "clinical-progression", "prognosis", "score",
  "The adjusted progression odds ratio for FISH abnormality was 2.28.", "subgroup", "confounded");
smm("p91-smm-actual", "clinical-progression", "prognosis", "score",
  "Observed progression ranged from 1.3% in the lowest score group to 88.9% in the highest.", "subgroup", "confounded");
smm("p91-smm-predicted-points", "clinical-progression", "prognosis", "score",
  "Risk score predictions for progression at 2 years ranged from 3.2% to 89.2%.", "subgroup", "confounded");
smm("p91-smm-predicted-regression", "clinical-progression", "prognosis", "score",
  "Full regression model predictions for progression at 2 years ranged from 3.3% to 86.2%.", "subgroup", "confounded");

// Narrative review of CAR T-cell cohorts. These are secondary reports of single-arm studies.
legend("p91-legend-orr", "objective-response", "single", "review",
  "The review reports overall response for LEGEND-2 (88%).");
legend("p91-legend-cr", "complete-response", "single", "review",
  "The review reports complete response for LEGEND-2 (68%).");
legend("p91-legend-vgpr", "objective-response", "single", "review",
  "The review reports very good partial response for LEGEND-2 (5%).");
legend("p91-legend-pr", "objective-response", "single", "review",
  "The review reports partial response for LEGEND-2 (14%).");
legend("p91-legend-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among evaluable samples for LEGEND-2 (63%).", "subgroup");
cart("p91-cart-orr", "objective-response", "single", "review",
  "The review reports overall response for CARTITUDE-1 (97.9%).");
cart("p91-cart-scr", "stringent-complete-response", "single", "review",
  "The review reports stringent complete response for CARTITUDE-1 (80.4%).");
cart("p91-cart-vgpr", "objective-response", "single", "review",
  "The review reports very good partial response or better for CARTITUDE-1 (94.8%).");
cart("p91-cart-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among evaluable samples for CARTITUDE-1 (91.8%).", "subgroup");
cart("p91-cart-sustained", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity sustained for at least 6 months for CARTITUDE-1 (44.3%).", "subgroup");
cart("p91-cart-orr-update", "objective-response", "single", "review",
  "The review reports overall response at longer follow-up for CARTITUDE-1 (98%).");
cart("p91-cart-vgpr-update", "objective-response", "single", "review",
  "The review reports very good partial response or better at longer follow-up for CARTITUDE-1 (95%).");
cartA("p91-cart-a-orr", "objective-response", "single", "review",
  "The review reports overall response for CARTITUDE-2 cohort A (95%).");
cartA("p91-cart-a-cr", "complete-response-or-better", "single", "review",
  "The review reports complete response or better for CARTITUDE-2 cohort A (85%).");
cartA("p91-cart-a-vgpr", "objective-response", "single", "disagree",
  "The review reports very good partial response or better for CARTITUDE-2 cohort A (95%), with conflicting figures in the review.");
cartA("p91-cart-a-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among evaluable samples for CARTITUDE-2 cohort A (92.3%).", "subgroup");
cartB("p91-cart-b-orr", "objective-response", "single", "review",
  "The review reports overall response for CARTITUDE-2 cohort B (100%).");
cartB("p91-cart-b-cr", "complete-response-or-better", "single", "review",
  "The review reports complete response or better for CARTITUDE-2 cohort B (90%).");
cartB("p91-cart-b-vgpr", "objective-response", "single", "review",
  "The review reports very good partial response or better for CARTITUDE-2 cohort B (95%).");
cartB("p91-cart-b-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among evaluable samples for CARTITUDE-2 cohort B (93%).", "subgroup");
kar("p91-kar-orr", "objective-response", "single", "review",
  "The review reports overall response for KarMMa (73%).");
kar("p91-kar-cr", "complete-response-or-better", "single", "review",
  "The review reports complete response or better for KarMMa (33.1%).");
kar("p91-kar-vgpr", "objective-response", "single", "review",
  "The review reports very good partial response or better for KarMMa (57.9%).");
kar("p91-kar-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among evaluable samples for KarMMa (26%).", "subgroup");
kar("p91-kar-cr-mrd", "mrd-negativity", "single", "review",
  "The review reports residual disease negativity among complete responders for KarMMa (79%).", "subgroup");
legend("p91-legend-emd-orr", "objective-response", "single", "emd",
  "The review reports response by extramedullary disease for LEGEND-2 (Extramedullary disease 82.4% and No extramedullary disease 90%).", "confounded");
legend("p91-legend-emd-pfs", "progression-free-survival", "single", "emd",
  "The review reports median progression-free survival by extramedullary disease for LEGEND-2 (Extramedullary disease 8.1 months and No extramedullary disease 25 months).", "confounded");
legend("p91-legend-emd-os", "overall-survival", "single", "emd",
  "The review reports median overall survival with extramedullary disease for LEGEND-2 (13.9 months).", "subgroup");
legend("p91-legend-pfs", "progression-free-survival", "single", "review",
  "The review reports median progression-free survival for LEGEND-2 (15 months).");
legend("p91-legend-time-0", "objective-response", "single", "review",
  "The review reports median time to first response for LEGEND-2 (1 months).");
legend("p91-legend-time-3", "objective-response", "single", "duration",
  "The review reports median duration of response for LEGEND-2 (14 months).", "subgroup");
cart("p91-cart-time-0", "objective-response", "single", "review",
  "The review reports median time to first response for CARTITUDE-1 (1 months).");
cart("p91-cart-time-1", "objective-response", "single", "review",
  "The review reports median time to best response for CARTITUDE-1 (2.6 months).");
cart("p91-cart-time-2", "complete-response-or-better", "single", "review",
  "The review reports median time to complete response or better for CARTITUDE-1 (2.6 months).");
cart("p91-cart-time-3", "objective-response", "single", "duration",
  "The review reports median duration of response for CARTITUDE-1 (21.8 months).", "subgroup");
cartA("p91-cart-a-time-0", "objective-response", "single", "review",
  "The review reports median time to first response for CARTITUDE-2 cohort A (1 months).");
cartA("p91-cart-a-time-1", "objective-response", "single", "review",
  "The review reports median time to best response for CARTITUDE-2 cohort A (3.3 months).");
cartA("p91-cart-a-time-2", "complete-response-or-better", "single", "review",
  "The review reports median time to complete response or better for CARTITUDE-2 cohort A (2.6 months).");
cartA("p91-cart-a-time-3", "objective-response", "single", "duration",
  "The review reports median duration of response for CARTITUDE-2 cohort A (not reached).", "subgroup");
cartB("p91-cart-b-time-0", "objective-response", "single", "review",
  "The review reports median time to first response for CARTITUDE-2 cohort B (0.95 months).");
cartB("p91-cart-b-time-1", "objective-response", "single", "review",
  "The review reports median time to best response for CARTITUDE-2 cohort B (5.1 months).");
cartB("p91-cart-b-time-2", "complete-response-or-better", "single", "review",
  "The review reports median time to complete response or better for CARTITUDE-2 cohort B (1.8 months).");
cartB("p91-cart-b-time-3", "objective-response", "single", "duration",
  "The review reports median duration of response for CARTITUDE-2 cohort B (not reached).", "subgroup");
cart("p91-cart-progression-free-survival-12", "progression-free-survival", "single", "review",
  "The review reports progression-free survival at 12 months for CARTITUDE-1 (66%).");
cart("p91-cart-overall-survival-12", "overall-survival", "single", "review",
  "The review reports overall survival at 12 months for CARTITUDE-1 (81%).");
cart("p91-cart-progression-free-survival-2", "progression-free-survival", "single", "review",
  "The review reports progression-free survival at 2 years for CARTITUDE-1 (61%).");
cart("p91-cart-overall-survival-2", "overall-survival", "single", "review",
  "The review reports overall survival at 2 years for CARTITUDE-1 (74%).");
cartA("p91-cart-a-progression-free-survival-6", "progression-free-survival", "single", "review",
  "The review reports progression-free survival at 6 months for CARTITUDE-2 cohort A (90%).");
cartA("p91-cart-a-progression-free-survival-12", "progression-free-survival", "single", "review",
  "The review reports progression-free survival at 12 months for CARTITUDE-2 cohort A (84%).");
cartB("p91-cart-b-progression-free-survival-12", "progression-free-survival", "single", "review",
  "The review reports progression-free survival at 12 months for CARTITUDE-2 cohort B (90%).");
kar("p91-kar-progression-free-survival-time", "progression-free-survival", "single", "review",
  "The review reports progression-free survival for KarMMa (8.6 months).");
kar("p91-kar-overall-survival-time", "overall-survival", "single", "review",
  "The review reports overall survival for KarMMa (24.8 months).");
kar("p91-kar-objective-response-time", "objective-response", "single", "review",
  "The review reports duration of response for KarMMa (10.9 months).");
cart("p91-cart-blood-0", "adverse-event", "single", "disagree",
  "The review reports grade 3 or worse neutropenia for CARTITUDE-1 (94.8%), with conflicting figures in the review.");
cart("p91-cart-blood-1", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse anaemia for CARTITUDE-1 (68%).");
cart("p91-cart-blood-2", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse leukopenia for CARTITUDE-1 (60.8%).");
cart("p91-cart-blood-3", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse thrombocytopenia for CARTITUDE-1 (59.8%).");
cart("p91-cart-blood-4", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse lymphopenia for CARTITUDE-1 (49.5%).");
kar("p91-kar-blood-0", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse neutropenia for KarMMa (89%).");
kar("p91-kar-blood-1", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse anaemia for KarMMa (60%).");
kar("p91-kar-blood-2", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse thrombocytopenia for KarMMa (52%).");
legend("p91-legend-severe", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse adverse events for LEGEND-2 (65%).");
cart("p91-cart-neuro", "adverse-event", "single", "disagree",
  "The review reports grade 3 or worse neurotoxicity for CARTITUDE-1 (10.3%), with conflicting figures in the review.");
cart("p91-cart-icans", "adverse-event", "single", "disagree",
  "The review reports grade 3 or 4 ICANS for CARTITUDE-1 (2%), with conflicting figures in the review.");
cartB("p91-cart-b-crs-four", "adverse-event", "single", "tox",
  "The review reports grade 4 cytokine release syndrome for CARTITUDE-2 cohort B (5.5%).");
cartB("p91-cart-b-teae", "adverse-event", "single", "tox",
  "The review reports grade 3 treatment-emergent events on day 38 for CARTITUDE-2 cohort B (5.5%).");
kar("p91-kar-neuro", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse neurotoxicity for KarMMa (3%).");
legend("p91-legend-crs", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse cytokine release syndrome for LEGEND-2 (7%).");
legend("p91-legend-icans", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse ICANS for LEGEND-2 (0%).");
legend("p91-legend-deaths", "overall-survival", "single", "review",
  "The review reports deaths during follow-up for LEGEND-2 (6 of 57).");
cart("p91-cart-crs", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse cytokine release syndrome for CARTITUDE-1 (4.1%).");
cart("p91-cart-deaths", "overall-survival", "single", "review",
  "The review reports deaths during follow-up for CARTITUDE-1 (10 of 97).");
cartA("p91-cart-a-crs", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse cytokine release syndrome for CARTITUDE-2 cohort A (10%).");
cartA("p91-cart-a-icans", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse ICANS for CARTITUDE-2 cohort A (0%).");
cartA("p91-cart-a-deaths", "overall-survival", "single", "review",
  "The review reports deaths during follow-up for CARTITUDE-2 cohort A (4 of 20).");
cartB("p91-cart-b-crs", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse cytokine release syndrome for CARTITUDE-2 cohort B (5.5%).");
cartB("p91-cart-b-icans", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse ICANS for CARTITUDE-2 cohort B (0%).");
cartB("p91-cart-b-deaths", "overall-survival", "single", "disagree",
  "The review table lists 0 deaths among 19 patients in CARTITUDE-2 cohort B, in conflict with the narrative.");
kar("p91-kar-crs", "adverse-event", "single", "tox",
  "The review reports grade 3 or worse cytokine release syndrome for KarMMa (5%).");
maic("p91-maic-orr", "objective-response", "indirect", "maic",
  "The review describes a 1.3-fold likelihood of response with cilta-cel versus ide-cel in an indirect comparison.", "confounded");
maic("p91-maic-cr", "complete-response-or-better", "indirect", "maic",
  "The review describes 2.2 times the odds of complete response or better with cilta-cel versus ide-cel in an indirect comparison.", "confounded");
maic("p91-maic-dor", "objective-response", "indirect", "maic",
  "The review describes a longer response duration with cilta-cel than ide-cel in an indirect comparison.", "confounded");
maic("p91-maic-pfs", "progression-free-survival", "indirect", "maic",
  "The review describes longer progression-free survival with cilta-cel than ide-cel in an indirect comparison.", "confounded");
maic("p91-maic-os", "overall-survival", "indirect", "maic",
  "The review describes longer overall survival with cilta-cel than ide-cel in an indirect comparison.", "confounded");
