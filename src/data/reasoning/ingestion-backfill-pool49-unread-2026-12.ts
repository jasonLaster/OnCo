import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the JATS documents before parsing.
// PMC8192829 77ec5b190af7fe6a9416348a4bddc0922e2e27be0787eb62329156390d771eda
// PMC8641099 2ee792b2c725bd7b5e997144a209093cd0d52ba9b2e578cfe65b584b68616c89
// PMC7936068 ace774d3f4f9e48cd685d8f0b5f2e88005d92d5b0e331475efac3fe9124189d6
// PMC3193379 5c7d878fa6def1629504c4f4398ab7cbbbc6a4ea0492150cca5b4201cb41bfb8

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const screening = addition([
  { id: "p49-uk", trial: "ukctocs", n: 202562, description: "UKCTOCS eligible postmenopausal women analysed by screening assignment. Both comparisons share the unscreened group." },
  { id: "p49-uk-late", containedIn: "p49-uk", description: "Women contributing follow-up from January 2015 onwards in the secondary Cox analysis." },
]);
const transplant = addition([
  { id: "p49-rock", trial: "rockstar", n: 132, description: "ROCKstar participants with persistent chronic graft-versus-host disease after two to five prior systemic lines who received belumosudil." },
  { id: "p49-rock-responders", containedIn: "p49-rock", n: 100, description: "Participants with a complete or partial response at any time." },
  { id: "p49-rock-nonresponders", containedIn: "p49-rock", n: 32, description: "Participants without a complete or partial response." },
]);
const prevention = addition([
  { id: "p49-asp", trial: "aspree", n: 19114, description: "ASPREE older adults randomised to daily low-dose aspirin or placebo. Cancer site and stage describe events during follow-up, not diagnoses required at entry." },
  { id: "p49-asp-men", containedIn: "p49-asp", description: "Men in the prostate cancer analysis." },
  { id: "p49-asp-women", containedIn: "p49-asp", description: "Women in the breast and gynaecological cancer analyses." },
]);
const supportive = addition([
  { id: "p49-xm", trial: "xm01-22", n: 186, description: "XM01-22 participants with anaemia receiving nonplatinum chemotherapy for solid or nonmyeloid haematological cancers." },
  { id: "p49-xm-qol", containedIn: "p49-xm", description: "Participants with valid questionnaires for change from baseline to study end." },
]);

const limits = {
  screen: "The trial excluded women at increased familial risk. Follow-up continued for years after annual screening ended, which could dilute an effect.",
  records: "Restricting electronic records to comparable sources tests ascertainment in the same trial. It provides no independent replication.",
  invasive: "This analysis counts only deaths from invasive epithelial disease. The paper gives different unscreened death counts in the paragraph and table, so this claim uses the reported test alone.",
  cox: "The Cox estimate is secondary. The primary test allowed the effect of screening to vary over time.",
  late: "The estimate uses only later follow-up among women still at risk, after screening had ended.",
  response: "Investigators at each site assessed response. A response within a time window does not imply a response sustained throughout it.",
  steroids: "Investigators decided when to taper steroids. Other immunosuppressive treatments could continue.",
  symptoms: "This comparison describes symptom scores in participants receiving active treatment at both schedules.",
  selected: "Response was determined after assignment. Selecting on response can change the balance between the groups.",
  failure: "Failure included starting another systemic therapy, relapse or non-relapse death. A treatment change could reflect a clinical decision.",
  events: "Concurrent steroids and other immunosuppressants complicate attribution of events during treatment.",
  severe: "The table reports severe or worse events. Small numbers limit estimates of differences between dosing schedules.",
  attribution: "Drug attribution was a clinical judgement in patients also receiving other therapies.",
  deaths: "The count includes deaths during longer follow-up. It does not identify how many deaths the drug caused.",
  person: "The analysis counts adjudicated cancer deaths after a recorded cancer event. The earlier all-cause mortality report used a broader definition. A death after diagnosis does not isolate an effect on treatment or survival after diagnosis.",
  spread: "Metastatic events include both first presentations and distant recurrences. The separate categories overlap the combined estimate.",
  solid: "Solid tumour analyses excluded blood cancers. Participants could contribute distinct primary tumours during follow-up.",
  stage: "Stage describes cancers observed after assignment. These analyses cannot establish a treatment effect in people who already have that stage of cancer.",
  site: "The investigators tested many sites without adjusting for multiple comparisons. These estimates concern prevention in older adults, not aspirin as cancer treatment.",
  haemoglobin: "The response threshold measures a rise in haemoglobin without a recent transfusion. It cannot establish a survival or symptom benefit.",
  partial: "The lower haemoglobin threshold includes people who also met the higher threshold. The two rates cannot be added, and a rise in haemoglobin alone cannot establish symptom relief.",
  transfusion: "Investigators decided whether to transfuse each patient. This secondary analysis depends on that practice.",
  questionnaire: "Only valid questionnaires contributed. The trial had limited power to detect changes in quality of life.",
  short: "The brief treatment period and few deaths cannot settle long-term mortality.",
  chemo: "Participants were receiving chemotherapy, which can also cause adverse events. The study was powered for haemoglobin response.",
  pressure: "Hypertension was uncommon in this short trial, so the size of the difference is uncertain.",
  tumour: "Tumour response to concurrent chemotherapy was descriptive. The study could not establish long-term cancer safety.",
  withdrawal: "Discontinuation included patient choice as well as adverse events.",
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
function study(slice: SliceAddition, prefix: string, cancer: string, arms: Arms) {
  const situation = { cancer };
  return (key: string, endpoint: Endpoint, statement: string, limitation: keyof typeof limits,
    inference: "rate-description" | "randomized-comparison", imprecise = false) => {
    const result = `p49-${prefix}-${key}`;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const applicability: Record<string, string> = {};
    if (imprecise) applicability.imprecise = "The interval includes no difference and allows effects in either direction.";
    slice.bindings.push({ result, endpoint, population: situation, ...arms });
    slice.claims.push({
      id: result, statement, situation, intervention: arms.intervention, comparator: arms.comparator,
      regimen: arms.regimen, outcome: { endpoint },
      kind: safety ? "safety" : inference === "rate-description" ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + "-limit", kind: "undercutting", basis: { result }, target: { claim: result },
      status: "residual", statement: limits[limitation],
    });
    if (slice === transplant) {
      slice.defeaters.push({
        id: result + "-no-control", kind: "undercutting", basis: { result }, target: { claim: result },
        status: "open", statement: "Both groups received belumosudil. There was no control group without the drug to show what would have happened without it.",
      });
    }
  };
}

const mms = study(screening, "uk", "ovarian", {
  intervention: [{ kind: "strategy", id: "annual-multimodal-ovarian-screening" }], comparator: [], comparatorKind: "observation",
});
const uss = study(screening, "uk", "ovarian", {
  intervention: [{ kind: "strategy", id: "annual-transvaginal-ultrasound" }], comparator: [], comparatorKind: "observation",
});
// The remaining trials span tumour sites. Use the corpus topic for the clinical setting
// so that no particular primary tumour is inferred from the slice hosting the evidence.
const rock = study(transplant, "rock", "gvhd", {
  intervention: [{ kind: "drug", id: "belumosudil", qualifier: "200 mg once daily" }],
  comparator: [{ kind: "drug", id: "belumosudil", qualifier: "200 mg twice daily" }],
  comparatorKind: "active", regimen: "Oral belumosudil once versus twice daily for chronic graft-versus-host disease",
});
const asp = study(prevention, "asp", "prevention", {
  intervention: ["aspirin"], comparator: [], comparatorKind: "placebo", regimen: "Daily low-dose aspirin versus placebo in older adults",
});
const xm = study(supportive, "xm", "anaemia", {
  intervention: ["epoetin-theta"], comparator: [], comparatorKind: "placebo", regimen: "Weekly epoetin theta versus placebo during nonplatinum chemotherapy",
});

mms("mms-deaths", "disease-specific-survival", "Ovarian or tubal cancer caused 296 deaths among 50,625 women assigned to multimodal screening and 619 among 101,314 assigned to no screening.", "screen", "randomized-comparison");
mms("mms-primary", "disease-specific-survival", "Annual multimodal screening did not show a reduction in ovarian or tubal cancer mortality compared with no screening (p = 0.58).", "screen", "randomized-comparison");
mms("mms-sensitivity", "disease-specific-survival", "Annual multimodal screening showed no clear mortality difference from no screening when ascertainment used comparable electronic records (p = 0.6).", "records", "randomized-comparison");
mms("mms-invasive", "disease-specific-survival", "Annual multimodal screening showed no clear mortality difference for invasive epithelial ovarian or tubal cancer versus no screening (p = 0.6).", "invasive", "randomized-comparison");
mms("mms-cox", "disease-specific-survival", "Annual multimodal screening versus no screening gave a hazard ratio for ovarian or tubal cancer death of 0.96 over all follow-up (95% CI 0.83 to 1.1).", "cox", "randomized-comparison", true);
mms("mms-late", "disease-specific-survival", "Annual multimodal screening versus no screening gave a hazard ratio for ovarian or tubal cancer death of 1.05 from 2015 onwards (95% CI 0.86 to 1.3).", "late", "randomized-comparison", true);
uss("uss-deaths", "disease-specific-survival", "Ovarian or tubal cancer caused 291 deaths among 50,623 women assigned to ultrasound screening and 619 among 101,314 assigned to no screening.", "screen", "randomized-comparison");
uss("uss-primary", "disease-specific-survival", "Annual transvaginal ultrasound did not show a reduction in ovarian or tubal cancer mortality compared with no screening (p = 0.36).", "screen", "randomized-comparison");
uss("uss-sensitivity", "disease-specific-survival", "Annual transvaginal ultrasound showed no clear mortality difference from no screening when ascertainment used comparable electronic records (p = 0.37).", "records", "randomized-comparison");
uss("uss-invasive", "disease-specific-survival", "Annual transvaginal ultrasound showed no clear mortality difference for invasive epithelial ovarian or tubal cancer versus no screening (p = 0.33).", "invasive", "randomized-comparison");
uss("uss-cox", "disease-specific-survival", "Annual transvaginal ultrasound versus no screening gave a hazard ratio for ovarian or tubal cancer death of 0.94 over all follow-up (95% CI 0.82 to 1.08).", "cox", "randomized-comparison", true);
uss("uss-late", "disease-specific-survival", "Annual transvaginal ultrasound versus no screening gave a hazard ratio for ovarian or tubal cancer death of 0.99 from 2015 onwards (95% CI 0.8 to 1.22).", "late", "randomized-comparison", true);

rock("best", "objective-response", "In ROCKstar, response rates at any time were 74% with once-daily belumosudil and 77% with twice-daily treatment.", "response", "rate-description");
rock("six", "objective-response", "In ROCKstar, response rates within six months were 71% with once-daily belumosudil and 73% with twice-daily treatment.", "response", "rate-description");
rock("year", "objective-response", "In ROCKstar, response rates within twelve months were 74% with once-daily belumosudil and 76% with twice-daily treatment.", "response", "rate-description");
rock("cr-six", "complete-response", "Complete response within six months occurred in 3% with once-daily belumosudil and 2% with twice-daily treatment.", "response", "rate-description");
rock("cr-year", "complete-response", "Complete response within twelve months occurred in 6% with once-daily belumosudil and 3% with twice-daily treatment.", "response", "rate-description");
rock("steroid-reduction", "treatment-received", "The proportions who reduced their corticosteroid dose were 64% with once-daily belumosudil and 67% with twice-daily treatment.", "steroids", "rate-description");
rock("steroid-stop", "treatment-received", "The proportions who stopped corticosteroids were 20% with once-daily belumosudil and 23% with twice-daily treatment.", "steroids", "rate-description");
rock("symptoms", "quality-of-life", "Among all treated participants, symptom improvement occurred in 59% with once-daily belumosudil and 62% with twice-daily treatment.", "symptoms", "rate-description");
rock("responders", "quality-of-life", "Among responders, symptom improvement occurred in 69% with once-daily belumosudil and 71% with twice-daily treatment.", "selected", "rate-description");
rock("nonresponders", "quality-of-life", "Among nonresponders, symptom improvement occurred in 29% with once-daily belumosudil and 33% with twice-daily treatment.", "selected", "rate-description");
rock("ffs-six", "event-free-survival", "At six months, failure-free survival was 73% with once-daily belumosudil and 76% with twice-daily treatment.", "failure", "rate-description");
rock("ffs-year", "event-free-survival", "At twelve months, failure-free survival was 57% with once-daily belumosudil and 56% with twice-daily treatment.", "failure", "rate-description");
rock("any-adverse-event", "adverse-event", "The reported rate for any adverse event was 99% with once-daily belumosudil and 100% with twice-daily treatment.", "events", "rate-description");
rock("any-grade-3-or-higher-adverse-event", "adverse-event", "The reported rate for any grade 3 or higher adverse event was 56% with once-daily belumosudil and 52% with twice-daily treatment.", "severe", "rate-description");
rock("drug-related-adverse-event", "adverse-event", "Drug-related adverse events occurred in 74% with once-daily belumosudil and 61% with twice-daily treatment.", "attribution", "rate-description");
rock("serious-adverse-event", "adverse-event", "Serious adverse events occurred in 41% with once-daily belumosudil and 35% with twice-daily treatment.", "events", "rate-description");
rock("death-during-the-study", "adverse-event", "The reported rate for death during the study was 12% with once-daily belumosudil and 9% with twice-daily treatment.", "deaths", "rate-description");
rock("drug-related-serious-adverse-event", "adverse-event", "Serious drug-related adverse events occurred in 8% with once-daily belumosudil and 3% with twice-daily treatment.", "attribution", "rate-description");
rock("fatigue", "adverse-event", "The reported rate for fatigue was 46% with once-daily belumosudil and 30% with twice-daily treatment.", "events", "rate-description");
rock("diarrhoea", "adverse-event", "The reported rate for diarrhoea was 35% with once-daily belumosudil and 32% with twice-daily treatment.", "events", "rate-description");
rock("nausea", "adverse-event", "The reported rate for nausea was 35% with once-daily belumosudil and 27% with twice-daily treatment.", "events", "rate-description");
rock("cough", "adverse-event", "The reported rate for cough was 30% with once-daily belumosudil and 26% with twice-daily treatment.", "events", "rate-description");
rock("upper-respiratory-tract-infection", "adverse-event", "The reported rate for upper respiratory tract infection was 26% with once-daily belumosudil and 27% with twice-daily treatment.", "events", "rate-description");
rock("shortness-of-breath", "adverse-event", "The reported rate for shortness of breath was 32% with once-daily belumosudil and 18% with twice-daily treatment.", "events", "rate-description");
rock("headache", "adverse-event", "The reported rate for headache was 20% with once-daily belumosudil and 27% with twice-daily treatment.", "events", "rate-description");
rock("peripheral-oedema", "adverse-event", "The reported rate for peripheral oedema was 26% with once-daily belumosudil and 20% with twice-daily treatment.", "events", "rate-description");
rock("vomiting", "adverse-event", "The reported rate for vomiting was 27% with once-daily belumosudil and 15% with twice-daily treatment.", "events", "rate-description");
rock("muscle-spasms", "adverse-event", "The reported rate for muscle spasms was 20% with once-daily belumosudil and 20% with twice-daily treatment.", "events", "rate-description");
rock("grade-3-or-higher-pneumonia", "adverse-event", "The reported rate for grade 3 or higher pneumonia was 9% with once-daily belumosudil and 6% with twice-daily treatment.", "severe", "rate-description");
rock("grade-3-or-higher-hypertension", "adverse-event", "The reported rate for grade 3 or higher hypertension was 6% with once-daily belumosudil and 6% with twice-daily treatment.", "severe", "rate-description");
rock("grade-3-or-higher-hyperglycaemia", "adverse-event", "The reported rate for grade 3 or higher hyperglycaemia was 5% with once-daily belumosudil and 5% with twice-daily treatment.", "severe", "rate-description");
rock("liver-related-adverse-event", "adverse-event", "Liver-related adverse events occurred in 18% with once-daily belumosudil and 29% with twice-daily treatment.", "events", "rate-description");
rock("increased-gamma-glutamyltransferase", "adverse-event", "The reported rate for increased gamma-glutamyltransferase was 9% with once-daily belumosudil and 15% with twice-daily treatment.", "events", "rate-description");
rock("increased-aspartate-aminotransferase", "adverse-event", "The reported rate for increased aspartate aminotransferase was 8% with once-daily belumosudil and 12% with twice-daily treatment.", "events", "rate-description");
rock("increased-alanine-aminotransferase", "adverse-event", "The reported rate for increased alanine aminotransferase was 6% with once-daily belumosudil and 11% with twice-daily treatment.", "events", "rate-description");
rock("increased-blood-alkaline-phosphatase", "adverse-event", "The reported rate for increased blood alkaline phosphatase was 6% with once-daily belumosudil and 9% with twice-daily treatment.", "events", "rate-description");
rock("low-albumin", "adverse-event", "The reported rate for low albumin was 3% with once-daily belumosudil and 3% with twice-daily treatment.", "events", "rate-description");
rock("increased-transaminases", "adverse-event", "The reported rate for increased transaminases was 2% with once-daily belumosudil and 2% with twice-daily treatment.", "events", "rate-description");
rock("increased-conjugated-bilirubin", "adverse-event", "The reported rate for increased conjugated bilirubin was one in 66 with once-daily belumosudil and zero in 66 with twice-daily treatment.", "events", "rate-description");
rock("increased-liver-function-test", "adverse-event", "The reported rate for increased liver function test was one in 66 with once-daily belumosudil and zero in 66 with twice-daily treatment.", "events", "rate-description");

asp("first", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from cancer after a first recorded cancer event with aspirin versus placebo was 1.35 (95% CI 1.13 to 1.61).", "person", "randomized-comparison");
asp("first-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from cancer after a first recorded cancer event were 6.4 with aspirin and 4.8 with placebo per 1,000 person-years.", "person", "rate-description");
asp("localised", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from cancer presenting as localised disease with aspirin versus placebo was 1.47 (95% CI 1.07 to 2.02).", "person", "randomized-comparison");
asp("localised-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from cancer presenting as localised disease were 2.1 with aspirin and 1.4 with placebo per 1,000 person-years.", "person", "rate-description");
asp("metastatic", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from metastatic cancer with aspirin versus placebo was 1.3 (95% CI 1.03 to 1.63).", "person", "randomized-comparison");
asp("metastatic-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from metastatic cancer were 3.9 with aspirin and 3 with placebo per 1,000 person-years.", "person", "rate-description");
asp("metastatic-incidence", "distant-metastasis", "Among older adults in ASPREE, the hazard ratio for metastatic cancer with aspirin versus placebo was 1.19 (95% CI 1 to 1.43).", "spread", "randomized-comparison");
asp("new-metastatic", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from newly diagnosed metastatic cancer with aspirin versus placebo was 1.32 (95% CI 1.03 to 1.7).", "person", "randomized-comparison");
asp("new-metastatic-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from newly diagnosed metastatic cancer were 3.2 with aspirin and 2.5 with placebo per 1,000 person-years.", "person", "rate-description");
asp("new-metastatic-incidence", "distant-metastasis", "Among older adults in ASPREE, the hazard ratio for newly diagnosed metastatic cancer with aspirin versus placebo was 1.18 (95% CI 0.96 to 1.46).", "spread", "randomized-comparison", true);
asp("recurrent", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from metastatic spread of a cancer reported before enrolment with aspirin versus placebo was 1.18 (95% CI 0.68 to 2.03).", "person", "randomized-comparison", true);
asp("recurrent-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from metastatic spread of a cancer reported before enrolment were 0.6 with aspirin and 0.5 with placebo per 1,000 person-years.", "person", "rate-description");
asp("recurrent-incidence", "distant-metastasis", "Among older adults in ASPREE, the hazard ratio for metastatic spread of a cancer reported before enrolment with aspirin versus placebo was 1.23 (95% CI 0.85 to 1.77).", "spread", "randomized-comparison", true);
asp("blood", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from blood or lymphatic cancer with aspirin versus placebo was 1.28 (95% CI 0.65 to 2.51).", "person", "randomized-comparison", true);
asp("blood-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from blood or lymphatic cancer were 0.4 with aspirin and 0.3 with placebo per 1,000 person-years.", "person", "rate-description");
asp("solid", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from solid tumours with aspirin versus placebo was 1.33 (95% CI 1.11 to 1.61).", "solid", "randomized-comparison");
asp("solid-rates", "disease-specific-survival", "Among older adults in ASPREE, death rates from solid tumours were 5.9 with aspirin and 4.4 with placebo per 1,000 person-years.", "solid", "rate-description");
asp("stage-one", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from stage I solid tumours with aspirin versus placebo was 0.56 (95% CI 0.19 to 1.67).", "stage", "randomized-comparison", true);
asp("stage-two", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from stage II solid tumours with aspirin versus placebo was 1.8 (95% CI 0.79 to 4.06).", "stage", "randomized-comparison", true);
asp("stage-three", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from stage III solid tumours with aspirin versus placebo was 2.11 (95% CI 1.03 to 4.33).", "stage", "randomized-comparison");
asp("stage-four", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from stage IV solid tumours with aspirin versus placebo was 1.31 (95% CI 1.04 to 1.64).", "stage", "randomized-comparison");
asp("unstaged", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from solid tumours of uncertain stage with aspirin versus placebo was 1.89 (95% CI 1.03 to 3.47).", "stage", "randomized-comparison");
asp("prostate", "prostate-cancer-mortality", "Among older adults in ASPREE, the hazard ratio for death from prostate cancer with aspirin versus placebo was 1.02 (95% CI 0.52 to 2.01).", "site", "randomized-comparison", true);
asp("colorectal", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from colorectal cancer with aspirin versus placebo was 1.77 (95% CI 1.02 to 3.06).", "site", "randomized-comparison");
asp("breast", "breast-cancer-mortality", "Among older adults in ASPREE, the hazard ratio for death from breast cancer with aspirin versus placebo was 2.15 (95% CI 0.88 to 5.27).", "site", "randomized-comparison", true);
asp("melanoma", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from melanoma with aspirin versus placebo was 1.51 (95% CI 0.62 to 3.69).", "site", "randomized-comparison", true);
asp("lung", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from lung cancer with aspirin versus placebo was 1.09 (95% CI 0.74 to 1.59).", "site", "randomized-comparison", true);
asp("bladder", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from bladder cancer with aspirin versus placebo was 0.9 (95% CI 0.35 to 2.33).", "site", "randomized-comparison", true);
asp("brain", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from brain cancer with aspirin versus placebo was 1.57 (95% CI 0.68 to 3.62).", "site", "randomized-comparison", true);
asp("biliary", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from gallbladder or bile duct cancer with aspirin versus placebo was 1.01 (95% CI 0.38 to 2.69).", "site", "randomized-comparison", true);
asp("kidney", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from kidney cancer with aspirin versus placebo was 2.28 (95% CI 0.7 to 7.39).", "site", "randomized-comparison", true);
asp("mesothelioma", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from mesothelioma with aspirin versus placebo was 2.53 (95% CI 0.49 to 13.03).", "site", "randomized-comparison", true);
asp("oesophageal", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from oesophageal cancer with aspirin versus placebo was 0.54 (95% CI 0.22 to 1.36).", "site", "randomized-comparison", true);
asp("gynae", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from ovarian or endometrial cancer with aspirin versus placebo was 1.16 (95% CI 0.55 to 2.43).", "site", "randomized-comparison", true);
asp("pancreas", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from pancreatic cancer with aspirin versus placebo was 1.39 (95% CI 0.8 to 2.45).", "site", "randomized-comparison", true);
asp("stomach", "disease-specific-survival", "Among older adults in ASPREE, the hazard ratio for death from stomach cancer with aspirin versus placebo was 2.27 (95% CI 0.7 to 7.38).", "site", "randomized-comparison", true);

xm("complete", "complete-response", "Complete haemoglobin response occurred in 72.6% with epoetin theta and 25.3% with placebo.", "haemoglobin", "rate-description");
xm("complete-odds", "complete-response", "The adjusted odds ratio for complete haemoglobin response with epoetin theta versus placebo was 7.944 (95% CI 4.182 to 15.632).", "haemoglobin", "randomized-comparison");
xm("complete-start", "complete-response", "Complete haemoglobin response at the starting dose occurred in 45.3% with epoetin theta and 9.9% with placebo.", "haemoglobin", "rate-description");
xm("complete-start-odds", "complete-response", "The adjusted odds ratio for complete haemoglobin response at the starting dose with epoetin theta versus placebo was 7.728 (95% CI 3.59 to 18.285).", "haemoglobin", "randomized-comparison");
xm("partial", "objective-response", "Partial haemoglobin response occurred in 82.1% with epoetin theta and 61.5% with placebo.", "partial", "rate-description");
xm("partial-odds", "objective-response", "The adjusted odds ratio for partial haemoglobin response with epoetin theta versus placebo was 2.841 (95% CI 1.462 to 5.694).", "partial", "randomized-comparison");
xm("partial-start", "objective-response", "Partial haemoglobin response at the starting dose occurred in 58.9% with epoetin theta and 26.4% with placebo.", "partial", "rate-description");
xm("partial-start-odds", "objective-response", "The adjusted odds ratio for partial haemoglobin response at the starting dose with epoetin theta versus placebo was 4.028 (95% CI 2.179 to 7.632).", "partial", "randomized-comparison");
xm("transfusion", "treatment-received", "Blood transfusion after randomisation occurred in 13.7% with epoetin theta and 25.3% with placebo.", "transfusion", "rate-description");
xm("transfusion-odds", "treatment-received", "The adjusted odds ratio for blood transfusion after randomisation with epoetin theta versus placebo was 0.352 (95% CI 0.133 to 0.868).", "transfusion", "randomized-comparison");
xm("anaemia", "quality-of-life", "Mean change in the FACT-An total score was 6.3 points with epoetin theta and 0.6 with placebo (p = 0.243).", "questionnaire", "rate-description");
xm("index", "quality-of-life", "Mean change in the FACT-An trial outcome index was 5.6 points with epoetin theta and 1.2 with placebo (p = 0.222).", "questionnaire", "rate-description");
xm("fatigue", "quality-of-life", "Mean change in the FACT-F fatigue module was 2.9 points with epoetin theta and 0.6 with placebo (p = 0.142).", "questionnaire", "rate-description");
xm("general", "quality-of-life", "Mean change in the FACT-G total score was 3 points with epoetin theta and -0.2 with placebo (p = 0.224).", "questionnaire", "rate-description");
xm("any", "adverse-event", "Any adverse event was recorded for 76 of 95 patients taking epoetin theta and 71 of 91 taking placebo.", "chemo", "rate-description");
xm("related", "adverse-event", "A suspected adverse drug reaction was recorded for 27 of 95 patients taking epoetin theta and 18 of 91 taking placebo.", "chemo", "rate-description");
xm("serious", "adverse-event", "A serious adverse event was recorded for 11 of 95 patients taking epoetin theta and 14 of 91 taking placebo.", "chemo", "rate-description");
xm("serious-related", "adverse-event", "A serious adverse drug reaction was recorded for 0 of 95 patients taking epoetin theta and 1 of 91 taking placebo.", "chemo", "rate-description");
xm("death", "adverse-event", "Death during the study was recorded for 6 of 95 patients taking epoetin theta and 5 of 91 taking placebo.", "short", "rate-description");
xm("hypertension", "adverse-event", "The rates of hypertension were 8.4% with epoetin theta and 1.1% with placebo.", "pressure", "rate-description");
xm("skin", "adverse-event", "The rates of possible injection-related skin reactions were 13.7% with epoetin theta and 7.7% with placebo.", "chemo", "rate-description");
xm("tumour", "objective-response", "The rates of complete or partial tumour response to chemotherapy were 45.3% with epoetin theta and 40.7% with placebo.", "tumour", "rate-description");
xm("stopped", "treatment-discontinuation", "Premature study discontinuation occurred in 10 of 95 patients on epoetin theta and 15 of 91 on placebo.", "withdrawal", "rate-description");
xm("stopped-ae", "treatment-discontinuation", "Study discontinuation after an adverse event occurred in 4 of 95 patients on epoetin theta and 6 of 91 on placebo.", "chemo", "rate-description");

const additions: Record<string, SliceAddition> = {
  "ovarian-maintenance": screening,
  "aml-mds-treatment": transplant,
  "colon-adjuvant": prevention,
  "breast-survivorship": supportive,
};

export function appendPool49(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
