import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Public PMC JATS, SHA-256 before parsing.
// PMC5344450 NCBI efetch 1e79b815e5a9411115f9fce44a23244438cc86dea955208453828e967c241585
// PMC3361530 NCBI efetch 30e0d17f2aee72c44fc91003b630ba197d3a219b10ba56fe9160d1e5e60a1c95
// PMC2631433 NCBI efetch e4e7975934062e4a49565dec17db43e6ef78421172819373a9c141bd98aa1be2
// PMC4832276 Europe PMC fullTextXML a25b484e2c9622878709934298256bc252be4c50c2030ec8296892cb9657144f

// As in Pool 80, this slice hosts supportive care across cancers. Keep its
// population separate from disease-specific breast cancer treatment claims.
const situation = { cancer: "supportive-care" };
const data: SliceAddition = {
  cohorts: [
    { id: "p97-ola-all", description: "NCT02116530, randomised before highly emetogenic chemotherapy.", n: 401 },
    { id: "p97-ola-eval", description: "Eligible participants starting treatment without major violations. Diary denominators vary by window.", n: 380, containedIn: "p97-ola-all" },
    { id: "p97-ola-active", description: "Olanzapine recipients in the evaluable population.", n: 192, containedIn: "p97-ola-eval" },
    { id: "p97-gin-all", description: "URCC CCOP ginger study, NCT00040742, randomised population.", n: 744 },
    { id: "p97-gin-base", description: "Participants completing the baseline cycle.", n: 662, containedIn: "p97-gin-all" },
    { id: "p97-gin-eval", description: "Participants providing data for either study medication cycle.", n: 576, containedIn: "p97-gin-base" },
    { id: "p97-rest-all", description: "REST trial, adults with advanced cancer randomised to massage or simple touch.", n: 380 },
    { id: "p97-rest-massage", description: "REST participants assigned to massage.", n: 188, containedIn: "p97-rest-all" },
    { id: "p97-rest-base", description: "REST baseline assessments from 172 massage and 177 control participants.", containedIn: "p97-rest-all" },
    { id: "p97-rest-now", description: "REST immediate assessment models.", n: 298, containedIn: "p97-rest-base" },
    { id: "p97-rest-later", description: "REST weekly assessment models.", n: 348, containedIn: "p97-rest-base", overlapsWith: ["p97-rest-now"] },
    { id: "p97-lash-all", description: "Participants randomised in the bimatoprost eyelash study.", n: 368 },
    { id: "p97-lash-chemo", description: "Eyelash loss after chemotherapy.", n: 130, containedIn: "p97-lash-all" },
    { id: "p97-lash-idio", description: "Idiopathic eyelash loss, separate from the post-chemotherapy cohort.", n: 238, containedIn: "p97-lash-all" },
    { id: "p97-lash-switch", description: "Idiopathic eyelash loss, assigned bimatoprost then vehicle.", n: 60, containedIn: "p97-lash-idio" },
    { id: "p97-lash-safety", description: "Participants taking at least one dose of study medication.", containedIn: "p97-lash-all" },
    { id: "p97-lash-active", description: "Participants exposed to bimatoprost during either treatment period.", containedIn: "p97-lash-safety" },
    { id: "p97-lash-treated", description: "Participants receiving bimatoprost throughout, including both causes of eyelash loss. Fewer contributed in the second period.", n: 214, containedIn: "p97-lash-active" },
  ],
  bindings: [], claims: [], defeaters: [],
};

const limits = {
  interim: "This planned look governed enrolment. The final comparison includes these patients.",
  cycle: "The analysis used available diaries from one cycle at one olanzapine dose. Longer courses and other chemotherapy regimens may differ.",
  response: "Complete response meant no vomiting and no rescue medication. It could include nausea. The complete-response table reports odds of failure and labels adjusted tests despite the methods describing secondary tests as exploratory.",
  threshold: "A low symptom score can include mild nausea. The trial followed just one cycle.",
  sensitivity: "The same diaries underpin the main analysis. Counting every missing assessment as nausea probes only one assumption.",
  attribution: "Few events occurred over a single cycle. Clinicians attributed none of the grade three or four events to olanzapine. Counts of events need not equal counts of patients.",
  pooled: "The report combines both arms. The brief assessment cannot exclude uncommon or delayed harm.",
  sedation: "Patients rated symptoms themselves. Severe sedation on this scale does not establish a particular toxicity grade.",
  dose: "Investigators changed from the planned baseline-adjusted analysis to a model of change. Chemotherapy regimens were unrecorded and baseline nausea was generally mild.",
  negative: "The results table prints a negative standard error for this contrast. The estimate and test are retained without treating the printed error as a valid measure of precision.",
  anticipate: "Anticipatory symptoms were measured before chemotherapy. Their association with subsequent nausea does not establish a treatment interaction.",
  delayed: "The text provides no arm-specific estimate for this comparison. A small difference could have gone undetected.",
  incidence: "This is a pooled mean without arm-specific estimates. Few participants reported vomiting.",
  adherence: "Pill counts cannot show when or whether participants took each dose.",
  attrition: "These pooled counts cannot separate the contribution of treatment from illness, study procedures or personal choice.",
  event: "The authors counted events. They did not give a complete breakdown by arm or grade, so the risk per participant remains uncertain.",
  immediate: "Unblinded providers collected the immediate assessments. Simple touch also provided attention. Neither arm measured routine care alone.",
  pain: "The study defined a clinically important pain change as one to one and a half points. Unblinded therapists recorded the immediate scores.",
  weekly: "Many participants were in hospice. Follow-up was short and illness could affect which weekly assessments were completed.",
  scale: "The analysis used available weekly ratings. Some scale ranges in the summary table conflict with the methods or the observed scores, limiting interpretation of their magnitude.",
  opioid: "The table gives parenteral morphine equivalents and marks the baseline summaries as medians. The clinical importance of a change was unknown.",
  modifier: "The authors provided no stratum estimates or interaction probability. This statement cannot rule out heterogeneity.",
  mortality: "Deaths were counted during brief study participation. The trial was designed for pain and provides no survival curve.",
  spontaneous: "Reporting depended on participants or staff volunteering events. Seriousness does not establish a toxicity grade or attribution.",
  enrol: "Patients could die or leave before an assessment. The baseline and randomised populations differ and missing observations may depend on illness.",
  selection: "Both groups were defined by subsequent participation. This comparison describes possible selection bias in the massage arm.",
  pooledLash: "The text supplies separate response rates by cause and no pooled estimate. Natural regrowth after chemotherapy complicates comparisons across causes.",
  lateLash: "Prior exposure and natural regrowth may affect later outcomes. No vehicle-only group remained after the switch and there was no formal test in this period.",
  power: "Power was planned for the pooled trial. Idiopathic eyelash loss was a separate population and cannot establish a benefit after chemotherapy.",
  regrowth: "Natural regrowth occurred after chemotherapy. The vehicle response denominator follows footnote c. The subgroup comparison does not test for a difference between causes of eyelash loss.",
  skew: "Sparse lashes at baseline made some percentage changes very large. The investigators used medians after chemotherapy. Lower intensity means darker lashes.",
  digital: "Images were not available for every participant. These means describe idiopathic eyelash loss. Lower intensity means darker lashes.",
  raw: "The number of readable images varied with visit and measurement. These raw means differ from the paired changes and do not measure satisfaction.",
  switch: "This sequence was studied only in idiopathic eyelash loss. Prior treatment could have a lasting effect after switching and missing values were carried forward.",
  late: "Everyone in this subgroup received bimatoprost in the second period. The authors did not test equivalence.",
  attritionLash: "Reasons for leaving varied by cause of eyelash loss. This pooled rate cannot establish tolerability in either subgroup.",
  stopping: "Several events can contribute to one withdrawal. Exposure varied by treatment sequence and the report does not assign a severity grade to each event.",
  aetiology: "Both groups received bimatoprost. The cause of eyelash loss was not randomised and fewer people contributed during the second period.",
  duration: "Exposure duration and the populations entering each treatment sequence differed. The study used descriptive safety analyses.",
  pressure: "The study measured pressure at several visits. A change at one visit need not be persistent or clinically important.",
  iris: "Colour was rated on a subjective scale. Small shifts in either direction may reflect measurement variability.",
};

const designs = {
  ola: ["olanzapine-plus-antiemetics", "placebo", "Olanzapine or placebo added to three standard antiemetics"],
  olaOnly: ["olanzapine-plus-antiemetics", "none", "Olanzapine alongside standard antiemetics"],
  olaPool: ["antiemetic-study-arms", "none", "Both groups in the olanzapine trial"],
  ginger: ["ginger-plus-antiemetics", "placebo", "Ginger or placebo alongside antiemetics"],
  dose1: ["ginger-500-mg", "placebo", "Ginger 0.5 g daily versus placebo"],
  dose2: ["ginger-1000-mg", "placebo", "Ginger 1.0 g daily versus placebo"],
  dose3: ["ginger-1500-mg", "placebo", "Ginger 1.5 g daily versus placebo"],
  risk: ["higher-anticipatory-nausea", "active", "Pre-chemotherapy nausea score and acute nausea", "lower-anticipatory-nausea"],
  gingerPool: ["ginger-study-arms", "none", "Pooled participants in the ginger study"],
  gingerOnly: ["ginger-plus-antiemetics", "none", "Events attributed to ginger"],
  massage: ["massage-therapy", "active", "Massage versus simple touch alongside routine care", "simple-touch"],
  massageOnly: ["massage-therapy", "none", "Massage alongside routine care"],
  touchOnly: ["simple-touch", "none", "Simple touch alongside routine care"],
  selection: ["missing-massage-assessments", "active", "Participation within the massage arm", "available-massage-assessments"],
  overall: ["bimatoprost-eyelash", "placebo", "Bimatoprost versus vehicle across both causes of eyelash loss"],
  lash: ["bimatoprost-eyelash", "placebo", "Bimatoprost versus vehicle in the first treatment period"],
  switch: ["bimatoprost-then-vehicle", "none", "Bimatoprost followed by vehicle for idiopathic eyelash loss"],
  delayed: ["vehicle-then-bimatoprost", "active", "Delayed versus immediate bimatoprost after chemotherapy", "continuous-bimatoprost"],
  lashPool: ["eyelash-study-arms", "none", "All groups in the bimatoprost study"],
  exposed: ["continuous-bimatoprost", "none", "Safety by cause of eyelash loss during continuous bimatoprost"],
  sequence: ["bimatoprost-sequences", "none", "Examination findings during bimatoprost exposure by treatment sequence"],
  active: ["bimatoprost-eyelash", "none", "Patients exposed to bimatoprost"],
  vehicle: ["vehicle-alone", "none", "Patients without prior bimatoprost exposure"],
} as const;

function record(result: string, endpoint: Endpoint, design: keyof typeof designs, limit: keyof typeof limits,
  statement: string, note?: "subgroup" | "immature") {
  const [treatment, comparatorKind, regimen, reference] = designs[design];
  const strategy = (id: string) => ({ kind: "strategy" as const, id });
  const contrast = { intervention: [strategy(treatment)], comparator: reference ? [strategy(reference)] : [], regimen };
  const single = comparatorKind === "none";
  const inference: EvidenceLine["inference"] = single ? "single-arm"
    : design === "risk" ? "prognostic-association"
    : design === "selection" ? "observational-comparison"
    : design === "lash" || design === "delayed" ? "randomized-subgroup" : "randomized-comparison";
  const id = result + "-claim";
  data.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind });
  data.claims.push({
    id, statement, situation, ...contrast, outcome: { endpoint },
    kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety" : "rate",
    evidence: [{ result, direction: "supports", inference, applicability: note ? { [note]: limits[limit] } : {} }],
  });
  data.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: (single ? "This analysis has no control group. " : "") + limits[limit],
  });
}

export function appendPool97(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "breast-survivorship") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...data.cohorts],
    bindings: [...slice.bindings, ...data.bindings],
    claims: [...slice.claims, ...data.claims],
    defeaters: [...slice.defeaters, ...data.defeaters],
  });
}

// PMID 27410922 · PMC5344450
record("p97-ola-interim", "persistent-symptoms", "ola", "interim", "The interim test for freedom from nausea supported continuing enrolment.", "immature");
record("p97-ola-free-early", "persistent-symptoms", "ola", "cycle", "With olanzapine, 73.8% reported no nausea in the early period compared with 45.3% with placebo.");
record("p97-ola-response-early", "persistent-symptoms", "ola", "response", "With olanzapine, 85.7% had neither emesis nor rescue therapy in the early period compared with 64.6% with placebo.");
record("p97-ola-failure-or-early", "persistent-symptoms", "ola", "response", "The odds ratio for emesis or rescue medication with olanzapine versus placebo in the early period was 0.3.");
record("p97-ola-mild-early", "persistent-symptoms", "ola", "threshold", "More participants on olanzapine than placebo avoided clinically significant nausea in the early period.");
record("p97-ola-sensitivity-early", "persistent-symptoms", "ola", "sensitivity", "The comparison of freedom from nausea still favoured olanzapine in the early period when missing ratings counted as nausea.");
record("p97-ola-free-late", "persistent-symptoms", "ola", "cycle", "With olanzapine, 42.4% reported no nausea in the delayed period compared with 25.4% with placebo.");
record("p97-ola-response-late", "persistent-symptoms", "ola", "response", "With olanzapine, 66.9% had neither emesis nor rescue therapy in the delayed period compared with 52.4% with placebo.");
record("p97-ola-failure-or-late", "persistent-symptoms", "ola", "response", "The odds ratio for emesis or rescue medication with olanzapine versus placebo in the delayed period was 0.55.");
record("p97-ola-mild-late", "persistent-symptoms", "ola", "threshold", "More participants on olanzapine than placebo avoided clinically significant nausea in the delayed period.");
record("p97-ola-sensitivity-late", "persistent-symptoms", "ola", "sensitivity", "The comparison of freedom from nausea still favoured olanzapine in the delayed period when missing ratings counted as nausea.");
record("p97-ola-free-overall", "persistent-symptoms", "ola", "cycle", "With olanzapine, 37.3% reported no nausea over the full assessment period compared with 21.9% with placebo.");
record("p97-ola-response-overall", "persistent-symptoms", "ola", "response", "With olanzapine, 63.6% had neither emesis nor rescue therapy over the full assessment period compared with 40.6% with placebo.");
record("p97-ola-failure-or-overall", "persistent-symptoms", "ola", "response", "The odds ratio for emesis or rescue medication with olanzapine versus placebo over the full assessment period was 0.39.");
record("p97-ola-mild-overall", "persistent-symptoms", "ola", "threshold", "More participants on olanzapine than placebo avoided clinically significant nausea over the full assessment period.");
record("p97-ola-sensitivity-overall", "persistent-symptoms", "ola", "sensitivity", "The comparison of freedom from nausea still favoured olanzapine over the full assessment period when missing ratings counted as nausea.");
record("p97-ola-grade-three", "adverse-event", "ola", "attribution", "Each arm had two grade 3 events. These were fatigue and high blood sugar with olanzapine and abdominal pain and diarrhoea with placebo.");
record("p97-ola-grade-four", "adverse-event", "ola", "attribution", "Three grade 4 events occurred with olanzapine and none with placebo. Two involved blood disorders.");
record("p97-ola-grade-four-blood", "adverse-event", "olaOnly", "attribution", "Two of the grade 4 events on olanzapine were haematologic.");
record("p97-ola-grade-five", "adverse-event", "olaPool", "pooled", "The study reported no grade 5 adverse events.");
record("p97-ola-sedation", "adverse-event", "olaOnly", "sedation", "Severe sedation was reported by 5% of patients receiving olanzapine on day 2.");
record("p97-ola-drowsy", "adverse-event", "ola", "sedation", "Sedation increased more with olanzapine on day 2 and eased during continued dosing.");
record("p97-ola-appetite", "adverse-event", "ola", "sedation", "The trial found no clear difference in unwanted appetite increases.");
record("p97-ola-sedation-stop", "treatment-discontinuation", "olaPool", "pooled", "No participant left the study because of sedation.");
record("p97-ola-toxicity-stop", "treatment-discontinuation", "olaOnly", "attribution", "No participant stopped olanzapine because of toxicity and clinicians attributed no serious adverse events to the drug.");

// PMID 21818642 · PMC3361530
record("p97-gin-average-doses", "persistent-symptoms", "ginger", "dose", "The global test found a difference across treatment groups in average nausea.");
record("p97-gin-average-dose-1", "persistent-symptoms", "dose1", "dose", "For average nausea, the adjusted change was -0.441 points with 0.5 g ginger versus 0.015 with placebo.");
record("p97-gin-average-dose-2", "persistent-symptoms", "dose2", "dose", "For average nausea, the adjusted change was -0.402 points with 1.0 g ginger versus 0.015 with placebo.");
record("p97-gin-average-dose-3", "persistent-symptoms", "dose3", "dose", "For average nausea, the adjusted change was -0.158 points with 1.5 g ginger versus 0.015 with placebo.");
record("p97-gin-average-any", "persistent-symptoms", "ginger", "negative", "Across doses, the estimated difference in change in average nausea for ginger versus placebo was -0.350 points.");
record("p97-gin-worst-doses", "persistent-symptoms", "ginger", "dose", "The global test found a difference across treatment groups in worst nausea.");
record("p97-gin-worst-dose-1", "persistent-symptoms", "dose1", "dose", "For worst nausea, the adjusted change was -0.566 points with 0.5 g ginger versus 0.024 with placebo.");
record("p97-gin-worst-dose-2", "persistent-symptoms", "dose2", "dose", "For worst nausea, the adjusted change was -0.506 points with 1.0 g ginger versus 0.024 with placebo.");
record("p97-gin-worst-dose-3", "persistent-symptoms", "dose3", "dose", "For worst nausea, the adjusted change was -0.269 points with 1.5 g ginger versus 0.024 with placebo.");
record("p97-gin-worst-any", "persistent-symptoms", "ginger", "dose", "Across doses, the estimated difference in change in worst nausea for ginger versus placebo was -0.470 points.");
record("p97-gin-anticipatory", "persistent-symptoms", "risk", "anticipate", "Nausea before chemotherapy was associated with nausea on the day of treatment.");
record("p97-gin-vomiting", "persistent-symptoms", "ginger", "delayed", "The trial did not establish a difference in vomiting between ginger and placebo.");
record("p97-gin-qol", "quality-of-life", "ginger", "delayed", "The trial did not establish a difference in quality of life between ginger and placebo.");
record("p97-gin-antiemetics", "treatment-received", "ginger", "delayed", "The trial did not establish a difference in use of antiemetics between ginger and placebo.");
record("p97-gin-delayed", "persistent-symptoms", "ginger", "delayed", "The trial did not establish a difference in delayed nausea between ginger and placebo.");
record("p97-gin-vomiting-mean", "persistent-symptoms", "gingerPool", "incidence", "The authors reported a mean vomiting incidence of 0.5 across groups.");
record("p97-gin-adherence", "treatment-received", "ginger", "adherence", "Reported adherence ranged from 83% to 93% across arms.");
record("p97-gin-cycle-2", "treatment-received", "gingerPool", "attrition", "Of those with baseline data, 85% completed study cycle 2.");
record("p97-gin-cycle-3", "treatment-received", "gingerPool", "attrition", "Of those with baseline data, 71% completed study cycle 3.");
record("p97-gin-stop-mind", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 81 cases of study non-completion due to change of mind.");
record("p97-gin-stop-forms", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 36 cases of study non-completion due to incomplete forms.");
record("p97-gin-stop-gi", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 32 cases of study non-completion due to gastrointestinal symptoms.");
record("p97-gin-stop-medical", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 31 cases of study non-completion due to other medical reasons.");
record("p97-gin-stop-chemo", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 22 cases of study non-completion due to ending chemotherapy.");
record("p97-gin-stop-toxicity", "treatment-discontinuation", "gingerPool", "attrition", "Investigators recorded 19 cases of study non-completion due to chemotherapy toxicity.");
record("p97-gin-mind-baseline", "treatment-discontinuation", "gingerPool", "attrition", "Among baseline dropouts, 43% were attributed to change of mind.");
record("p97-gin-mind-later", "treatment-discontinuation", "gingerPool", "attrition", "Among later dropouts, 23% were attributed to change of mind.");
record("p97-gin-forms-baseline", "treatment-discontinuation", "gingerPool", "attrition", "Among baseline dropouts, 13% were attributed to incomplete forms.");
record("p97-gin-forms-later", "treatment-discontinuation", "gingerPool", "attrition", "Among later dropouts, 13% were attributed to incomplete forms.");
record("p97-gin-events", "adverse-event", "gingerPool", "event", "The trial recorded 24 adverse events.");
record("p97-gin-withdrawal", "treatment-discontinuation", "gingerOnly", "event", "Nine events were attributed to ginger and the affected participants withdrew.");
record("p97-gin-follow-up", "persistent-symptoms", "ginger", "delayed", "The authors described weaker evidence of an effect on nausea by day four.");

// PMID 18794556 · PMC2631433
record("p97-rest-mood", "quality-of-life", "massage", "immediate", "Mood improved by 0.61 points more immediately after massage than after simple touch.");
record("p97-rest-pain", "persistent-symptoms", "massage", "pain", "The immediate difference in pain change for massage versus simple touch was -0.90 points. The difference fell short of the study’s threshold for clinical importance.");
record("p97-rest-heart", "quality-of-life", "massage", "immediate", "For heart rate, the immediate difference in change between massage and simple touch was -0.92 beats per minute. The interval included no difference.");
record("p97-rest-respiration", "quality-of-life", "massage", "immediate", "For respiratory rate, the immediate difference in change between massage and simple touch was -0.31 breaths per minute. The interval included no difference.");
record("p97-rest-mean-pain", "persistent-symptoms", "massage", "weekly", "For mean pain, the weekly difference in change between massage and simple touch was 0.07 points. The interval included no difference.");
record("p97-rest-worst-pain", "persistent-symptoms", "massage", "weekly", "For worst pain, the weekly difference in change between massage and simple touch was -0.14 points. The interval included no difference.");
record("p97-rest-interference", "persistent-symptoms", "massage", "weekly", "For pain interference, the weekly difference in change between massage and simple touch was 0.11 points. The interval included no difference.");
record("p97-rest-distress", "persistent-symptoms", "massage", "scale", "For global distress, the weekly difference in change between massage and simple touch was -0.002 points. The interval included no difference.");
record("p97-rest-physical", "persistent-symptoms", "massage", "scale", "For physical symptoms, the weekly difference in change between massage and simple touch was -0.03 points. The interval included no difference.");
record("p97-rest-psychological", "persistent-symptoms", "massage", "scale", "For psychological symptoms, the weekly difference in change between massage and simple touch was 0.06 points. The interval included no difference.");
record("p97-rest-quality", "quality-of-life", "massage", "scale", "For overall quality of life, the weekly difference in change between massage and simple touch was 0.08 points. The interval included no difference.");
record("p97-rest-wellbeing", "quality-of-life", "massage", "scale", "For physical well-being, the weekly difference in change between massage and simple touch was -0.18 points. The interval included no difference.");
record("p97-rest-existential", "quality-of-life", "massage", "scale", "For existential well-being, the weekly difference in change between massage and simple touch was -0.09 points. The interval included no difference.");
record("p97-rest-support", "quality-of-life", "massage", "scale", "For support, the weekly difference in change between massage and simple touch was -0.14 points. The interval included no difference.");
record("p97-rest-morphine", "treatment-received", "massage", "opioid", "For parenteral morphine equivalents, the weekly difference in change between massage and simple touch was -0.1. The interval included no difference.");
record("p97-rest-sites", "persistent-symptoms", "massage", "weekly", "The trial found no clear difference in local pain across the body sites assessed.");
record("p97-rest-modifier-expectation", "persistent-symptoms", "massage", "modifier", "The authors described no important variation in the effect of massage by expected helpfulness of massage.");
record("p97-rest-modifier-neuropathy", "persistent-symptoms", "massage", "modifier", "The authors described no important variation in the effect of massage by neuropathic pain.");
record("p97-rest-modifier-bone", "persistent-symptoms", "massage", "modifier", "The authors described no important variation in the effect of massage by bone metastases.");
record("p97-rest-mortality", "overall-survival", "massage", "mortality", "Deaths occurred in 13.8% of the massage group and 17.2% of the simple touch group during the study.");
record("p97-rest-serious", "adverse-event", "massage", "spontaneous", "The authors recorded two serious adverse events with massage and six with simple touch.");
record("p97-rest-stop", "treatment-discontinuation", "massage", "spontaneous", "One adverse event in each group led to withdrawal.");
record("p97-rest-ae-infection", "adverse-event", "massageOnly", "spontaneous", "In the massage group, investigators recorded 1 respiratory infection.");
record("p97-rest-ae-bleed", "adverse-event", "massageOnly", "spontaneous", "In the massage group, investigators recorded 1 gastrointestinal bleed.");
record("p97-rest-ae-fracture", "adverse-event", "touchOnly", "spontaneous", "In the simple touch group, investigators recorded 1 fracture.");
record("p97-rest-ae-pain", "adverse-event", "touchOnly", "spontaneous", "In the simple touch group, investigators recorded 3 pain control problems.");
record("p97-rest-ae-seizure", "adverse-event", "touchOnly", "spontaneous", "In the simple touch group, investigators recorded 1 seizure.");
record("p97-rest-ae-heart", "adverse-event", "touchOnly", "spontaneous", "In the simple touch group, investigators recorded 1 congestive heart failure diagnosis.");
record("p97-rest-no-treatment-died", "treatment-received", "massage", "enrol", "Among those with baseline data, death accounted for 3 missed treatment courses in the massage arm and 8 in the control arm.");
record("p97-rest-no-treatment-left", "treatment-received", "massage", "enrol", "Among those with baseline data, disenrolment accounted for 13 missed treatment courses in the massage arm and 16 in the control arm.");
record("p97-rest-no-treatment-other", "treatment-received", "massage", "enrol", "Among those with baseline data, other reasons accounted for 5 missed treatment courses in the massage arm and 6 in the control arm.");
record("p97-rest-missing-died", "treatment-received", "massage", "enrol", "The authors attributed missing follow-up to death in 2 massage and 4 control participants.");
record("p97-rest-missing-left", "treatment-received", "massage", "enrol", "The authors attributed missing follow-up to disenrolment in 11 massage and 7 control participants.");
record("p97-rest-missing-other", "treatment-received", "massage", "enrol", "The authors attributed missing follow-up to other reasons in 3 massage and 4 control participants.");
record("p97-rest-selection-pain", "persistent-symptoms", "selection", "selection", "People assigned to massage who received no sessions had worse pain at entry than those receiving sessions.");
record("p97-rest-selection-diagnosis", "persistent-symptoms", "selection", "selection", "People assigned to massage who lacked sustained data had a shorter interval since diagnosis.");
record("p97-rest-missing", "treatment-received", "massage", "enrol", "Seventeen participants assigned to massage and fifteen assigned to simple touch contributed no sustained outcomes.");
record("p97-rest-no-treatment", "treatment-received", "massage", "enrol", "Among those with baseline data, 21 in the massage group and 30 in the control group received no sessions.");

// PMID 25296533 · PMC4832276
record("p97-lash-idio-composite-4", "cosmetic-outcome", "lash", "power", "At month 4 with idiopathic eyelash loss, 40.2% on bimatoprost and 6.8% on vehicle met the criterion for composite response.");
record("p97-lash-idio-composite-6", "cosmetic-outcome", "lash", "power", "At month 6 with idiopathic eyelash loss, 47.5% on bimatoprost and 3.4% on vehicle met the criterion for composite response.");
record("p97-lash-idio-gea-4", "cosmetic-outcome", "lash", "power", "At month 4 with idiopathic eyelash loss, 74.3% on bimatoprost and 13.6% on vehicle met the criterion for improvement of at least one grade in eyelash prominence.");
record("p97-lash-idio-gea-6", "cosmetic-outcome", "lash", "power", "At month 6 with idiopathic eyelash loss, 77.7% on bimatoprost and 13.6% on vehicle met the criterion for improvement of at least one grade in eyelash prominence.");
record("p97-lash-idio-esq-4", "cosmetic-outcome", "lash", "power", "At month 4 with idiopathic eyelash loss, 47.5% on bimatoprost and 15.3% on vehicle met the criterion for improvement of at least three points in satisfaction.");
record("p97-lash-idio-esq-6", "cosmetic-outcome", "lash", "power", "At month 6 with idiopathic eyelash loss, 55.9% on bimatoprost and 15.3% on vehicle met the criterion for improvement of at least three points in satisfaction.");
record("p97-lash-idio-gea-two-4", "cosmetic-outcome", "lash", "power", "At month 4 with idiopathic eyelash loss, 25.7% on bimatoprost and 0% on vehicle met the criterion for improvement of at least two grades in eyelash prominence.");
record("p97-lash-idio-gea-two-6", "cosmetic-outcome", "lash", "power", "At month 6 with idiopathic eyelash loss, 30.7% on bimatoprost and 0% on vehicle met the criterion for improvement of at least two grades in eyelash prominence.");
record("p97-lash-idio-length-change-4", "cosmetic-outcome", "lash", "digital", "At month 4 with idiopathic eyelash loss, the mean change in eyelash length was 22.9% with bimatoprost and -4.9% with vehicle.");
record("p97-lash-idio-length-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 with idiopathic eyelash loss, mean eyelash length was 6.94 mm on bimatoprost and 5.53 mm on vehicle.");
record("p97-lash-idio-length-change-6", "cosmetic-outcome", "lash", "digital", "At month 6 with idiopathic eyelash loss, the mean change in eyelash length was 26% with bimatoprost and -1% with vehicle.");
record("p97-lash-idio-length-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 with idiopathic eyelash loss, mean eyelash length was 7.12 mm on bimatoprost and 5.75 mm on vehicle.");
record("p97-lash-idio-thickness-change-4", "cosmetic-outcome", "lash", "digital", "At month 4 with idiopathic eyelash loss, the mean change in eyelash thickness was 95.9% with bimatoprost and -7.2% with vehicle.");
record("p97-lash-idio-thickness-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 with idiopathic eyelash loss, mean eyelash thickness was 1.33 mm² on bimatoprost and 0.78 mm² on vehicle.");
record("p97-lash-idio-thickness-change-6", "cosmetic-outcome", "lash", "digital", "At month 6 with idiopathic eyelash loss, the mean change in eyelash thickness was 91.4% with bimatoprost and -7.7% with vehicle.");
record("p97-lash-idio-thickness-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 with idiopathic eyelash loss, mean eyelash thickness was 1.3 mm² on bimatoprost and 0.77 mm² on vehicle.");
record("p97-lash-idio-darkness-change-4", "cosmetic-outcome", "lash", "digital", "At month 4 with idiopathic eyelash loss, the mean change in eyelash darkness was -15.7% with bimatoprost and 1.4% with vehicle.");
record("p97-lash-idio-darkness-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 with idiopathic eyelash loss, mean eyelash darkness was 125.39 intensity units on bimatoprost and 143.73 intensity units on vehicle.");
record("p97-lash-idio-darkness-change-6", "cosmetic-outcome", "lash", "digital", "At month 6 with idiopathic eyelash loss, the mean change in eyelash darkness was -14.1% with bimatoprost and 1.6% with vehicle.");
record("p97-lash-idio-darkness-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 with idiopathic eyelash loss, mean eyelash darkness was 127.95 intensity units on bimatoprost and 146.08 intensity units on vehicle.");
record("p97-lash-chemo-composite-4", "cosmetic-outcome", "lash", "regrowth", "At month 4 after chemotherapy, 37.5% on bimatoprost and 18.2% on vehicle met the criterion for composite response.");
record("p97-lash-chemo-composite-6", "cosmetic-outcome", "lash", "regrowth", "At month 6 after chemotherapy, 46.9% on bimatoprost and 18.2% on vehicle met the criterion for composite response.");
record("p97-lash-chemo-gea-4", "cosmetic-outcome", "lash", "regrowth", "At month 4 after chemotherapy, 72.9% on bimatoprost and 54.5% on vehicle met the criterion for improvement of at least one grade in eyelash prominence.");
record("p97-lash-chemo-gea-6", "cosmetic-outcome", "lash", "regrowth", "At month 6 after chemotherapy, 80.2% on bimatoprost and 51.5% on vehicle met the criterion for improvement of at least one grade in eyelash prominence.");
record("p97-lash-chemo-esq-4", "cosmetic-outcome", "lash", "regrowth", "At month 4 after chemotherapy, 40.6% on bimatoprost and 24.2% on vehicle met the criterion for improvement of at least three points in satisfaction.");
record("p97-lash-chemo-esq-6", "cosmetic-outcome", "lash", "regrowth", "At month 6 after chemotherapy, 47.9% on bimatoprost and 36.4% on vehicle met the criterion for improvement of at least three points in satisfaction.");
record("p97-lash-chemo-gea-two-4", "cosmetic-outcome", "lash", "regrowth", "At month 4 after chemotherapy, 36.5% on bimatoprost and 6.1% on vehicle met the criterion for improvement of at least two grades in eyelash prominence.");
record("p97-lash-chemo-gea-two-6", "cosmetic-outcome", "lash", "regrowth", "At month 6 after chemotherapy, 45.8% on bimatoprost and 9.1% on vehicle met the criterion for improvement of at least two grades in eyelash prominence.");
record("p97-lash-chemo-length-change-4", "cosmetic-outcome", "lash", "skew", "At month 4 after chemotherapy, the median change in eyelash length was 28.5% with bimatoprost and 11.3% with vehicle.");
record("p97-lash-chemo-length-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 after chemotherapy, mean eyelash length was 6.32 mm on bimatoprost and 5.34 mm on vehicle.");
record("p97-lash-chemo-length-change-6", "cosmetic-outcome", "lash", "skew", "At month 6 after chemotherapy, the median change in eyelash length was 37.8% with bimatoprost and 16.3% with vehicle.");
record("p97-lash-chemo-length-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 after chemotherapy, mean eyelash length was 6.84 mm on bimatoprost and 5.61 mm on vehicle.");
record("p97-lash-chemo-thickness-change-4", "cosmetic-outcome", "lash", "skew", "At month 4 after chemotherapy, the median change in eyelash thickness was 180.1% with bimatoprost and 25% with vehicle.");
record("p97-lash-chemo-thickness-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 after chemotherapy, mean eyelash thickness was 1.01 mm² on bimatoprost and 0.63 mm² on vehicle.");
record("p97-lash-chemo-thickness-change-6", "cosmetic-outcome", "lash", "skew", "At month 6 after chemotherapy, the median change in eyelash thickness was 245.9% with bimatoprost and 33.3% with vehicle.");
record("p97-lash-chemo-thickness-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 after chemotherapy, mean eyelash thickness was 1.18 mm² on bimatoprost and 0.72 mm² on vehicle.");
record("p97-lash-chemo-darkness-change-4", "cosmetic-outcome", "lash", "skew", "At month 4 after chemotherapy, the median change in eyelash darkness was -14.4% with bimatoprost and -5.7% with vehicle.");
record("p97-lash-chemo-darkness-raw-4", "cosmetic-outcome", "lash", "raw", "At month 4 after chemotherapy, mean eyelash darkness was 138.41 intensity units on bimatoprost and 149.07 intensity units on vehicle.");
record("p97-lash-chemo-darkness-change-6", "cosmetic-outcome", "lash", "skew", "At month 6 after chemotherapy, the median change in eyelash darkness was -16.3% with bimatoprost and -6.5% with vehicle.");
record("p97-lash-chemo-darkness-raw-6", "cosmetic-outcome", "lash", "raw", "At month 6 after chemotherapy, mean eyelash darkness was 132.65 intensity units on bimatoprost and 148.5 intensity units on vehicle.");
record("p97-lash-switch-composite-1", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 0% met the criterion for composite response at month 1.");
record("p97-lash-switch-composite-2", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 13.3% met the criterion for composite response at month 2.");
record("p97-lash-switch-composite-4", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 41.7% met the criterion for composite response at month 4.");
record("p97-lash-switch-composite-6", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 48.3% met the criterion for composite response at month 6.");
record("p97-lash-switch-composite-7", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 51.7% met the criterion for composite response at month 7.");
record("p97-lash-switch-composite-8", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 50% met the criterion for composite response at month 8.");
record("p97-lash-switch-composite-10", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 20% met the criterion for composite response at month 10.");
record("p97-lash-switch-composite-12", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 11.7% met the criterion for composite response at month 12.");
record("p97-lash-switch-gea-1", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 10% met the criterion for improvement of at least one grade in eyelash prominence at month 1.");
record("p97-lash-switch-gea-2", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 40% met the criterion for improvement of at least one grade in eyelash prominence at month 2.");
record("p97-lash-switch-gea-4", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 71.7% met the criterion for improvement of at least one grade in eyelash prominence at month 4.");
record("p97-lash-switch-gea-6", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 76.7% met the criterion for improvement of at least one grade in eyelash prominence at month 6.");
record("p97-lash-switch-gea-7", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 78.3% met the criterion for improvement of at least one grade in eyelash prominence at month 7.");
record("p97-lash-switch-gea-8", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 78.3% met the criterion for improvement of at least one grade in eyelash prominence at month 8.");
record("p97-lash-switch-gea-10", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 46.7% met the criterion for improvement of at least one grade in eyelash prominence at month 10.");
record("p97-lash-switch-gea-12", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 35% met the criterion for improvement of at least one grade in eyelash prominence at month 12.");
record("p97-lash-switch-esq-1", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 13.3% met the criterion for improvement of at least three points in satisfaction at month 1.");
record("p97-lash-switch-esq-2", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 25% met the criterion for improvement of at least three points in satisfaction at month 2.");
record("p97-lash-switch-esq-4", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 48.3% met the criterion for improvement of at least three points in satisfaction at month 4.");
record("p97-lash-switch-esq-6", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 56.7% met the criterion for improvement of at least three points in satisfaction at month 6.");
record("p97-lash-switch-esq-7", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 56.7% met the criterion for improvement of at least three points in satisfaction at month 7.");
record("p97-lash-switch-esq-8", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 55% met the criterion for improvement of at least three points in satisfaction at month 8.");
record("p97-lash-switch-esq-10", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 43.3% met the criterion for improvement of at least three points in satisfaction at month 10.");
record("p97-lash-switch-esq-12", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 38.3% met the criterion for improvement of at least three points in satisfaction at month 12.");
record("p97-lash-switch-gea-two-1", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 0% met the criterion for improvement of at least two grades in eyelash prominence at month 1.");
record("p97-lash-switch-gea-two-2", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 3.3% met the criterion for improvement of at least two grades in eyelash prominence at month 2.");
record("p97-lash-switch-gea-two-4", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 25% met the criterion for improvement of at least two grades in eyelash prominence at month 4.");
record("p97-lash-switch-gea-two-6", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 30% met the criterion for improvement of at least two grades in eyelash prominence at month 6.");
record("p97-lash-switch-gea-two-7", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 30% met the criterion for improvement of at least two grades in eyelash prominence at month 7.");
record("p97-lash-switch-gea-two-8", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 28.3% met the criterion for improvement of at least two grades in eyelash prominence at month 8.");
record("p97-lash-switch-gea-two-10", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 8.3% met the criterion for improvement of at least two grades in eyelash prominence at month 10.");
record("p97-lash-switch-gea-two-12", "cosmetic-outcome", "switch", "switch", "In the idiopathic group assigned to switch from bimatoprost to vehicle, 5% met the criterion for improvement of at least two grades in eyelash prominence at month 12.");
record("p97-lash-switch-length", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean upper eyelash length moved back towards baseline in the idiopathic group.");
record("p97-lash-switch-length-change", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean percentage change in upper eyelash length moved back towards baseline in the idiopathic group.");
record("p97-lash-switch-thickness", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean upper eyelash thickness moved back towards baseline in the idiopathic group.");
record("p97-lash-switch-thickness-change", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean percentage change in upper eyelash thickness moved back towards baseline in the idiopathic group.");
record("p97-lash-switch-darkness", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean upper eyelash darkness moved back towards baseline in the idiopathic group.");
record("p97-lash-switch-darkness-change", "cosmetic-outcome", "switch", "switch", "After the switch to vehicle, mean percentage change in upper eyelash darkness moved back towards baseline in the idiopathic group.");
record("p97-lash-later", "cosmetic-outcome", "delayed", "late", "After chemotherapy, the authors described similar eyelash characteristics with delayed and continuous bimatoprost by the end of follow-up.");
record("p97-lash-attrition", "treatment-discontinuation", "lashPool", "attritionLash", "Overall, 14.9% discontinued the study. The most common reason after chemotherapy was loss to follow-up.");
record("p97-lash-related-stop", "treatment-discontinuation", "lashPool", "stopping", "Ten participants stopped because of treatment-related events, all in the idiopathic group. Investigators attributed no serious events to treatment.");
record("p97-lash-stop-redness", "treatment-discontinuation", "lashPool", "stopping", "The study listed conjunctival hyperaemia in 3 cases of discontinuation.");
record("p97-lash-stop-erythema", "treatment-discontinuation", "lashPool", "stopping", "The study listed eyelid erythema in 3 cases of discontinuation.");
record("p97-lash-stop-irritation", "treatment-discontinuation", "lashPool", "stopping", "The study listed eye irritation in 2 cases of discontinuation.");
record("p97-lash-stop-allergy", "treatment-discontinuation", "lashPool", "stopping", "The study listed allergic conjunctivitis in 1 case of discontinuation.");
record("p97-lash-stop-enophthalmos", "treatment-discontinuation", "lashPool", "stopping", "The study listed enophthalmos in 1 case of discontinuation.");
record("p97-lash-stop-itch", "treatment-discontinuation", "lashPool", "stopping", "The study listed eye itching in 1 case of discontinuation.");
record("p97-lash-stop-dry", "treatment-discontinuation", "lashPool", "stopping", "The study listed dry eye in 1 case of discontinuation.");
record("p97-lash-stop-crust", "treatment-discontinuation", "lashPool", "stopping", "The study listed eyelid margin crusting in 1 case of discontinuation.");
record("p97-lash-stop-oedema", "treatment-discontinuation", "lashPool", "stopping", "The study listed eyelid swelling in 1 case of discontinuation.");
record("p97-lash-stop-lid-itch", "treatment-discontinuation", "lashPool", "stopping", "The study listed eyelid itching in 1 case of discontinuation.");
record("p97-lash-stop-exfoliation", "treatment-discontinuation", "lashPool", "stopping", "The study listed eyelid exfoliation in 1 case of discontinuation.");
record("p97-lash-stop-pressure", "treatment-discontinuation", "lashPool", "stopping", "The study listed decreased intraocular pressure in 1 case of discontinuation.");
record("p97-lash-stop-dermatitis", "treatment-discontinuation", "lashPool", "stopping", "The study listed contact dermatitis in 1 case of discontinuation.");
record("p97-lash-ae-redness-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, conjunctival hyperaemia was reported in 16.7% after chemotherapy and 8.5% with idiopathic eyelash loss.");
record("p97-lash-ae-redness-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, conjunctival hyperaemia was reported in 15.6% after chemotherapy and 5.9% with idiopathic eyelash loss.");
record("p97-lash-ae-redness-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, conjunctival hyperaemia was reported in 1.1% after chemotherapy and 3.8% with idiopathic eyelash loss.");
record("p97-lash-ae-keratitis-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, punctate keratitis was reported in 9.4% after chemotherapy and 2.5% with idiopathic eyelash loss.");
record("p97-lash-ae-keratitis-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, punctate keratitis was reported in 8.3% after chemotherapy and 2.5% with idiopathic eyelash loss.");
record("p97-lash-ae-keratitis-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, punctate keratitis was reported in 1.1% after chemotherapy and 0% with idiopathic eyelash loss.");
record("p97-lash-ae-lid-itch-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, eyelid pruritus was reported in 3.1% after chemotherapy and 5.9% with idiopathic eyelash loss.");
record("p97-lash-ae-lid-itch-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, eyelid pruritus was reported in 3.1% after chemotherapy and 5.1% with idiopathic eyelash loss.");
record("p97-lash-ae-lid-itch-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, eyelid pruritus was reported in 1.1% after chemotherapy and 0.9% with idiopathic eyelash loss.");
record("p97-lash-ae-erythema-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, erythema of eyelid was reported in 3.1% after chemotherapy and 5.1% with idiopathic eyelash loss.");
record("p97-lash-ae-erythema-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, erythema of eyelid was reported in 1% after chemotherapy and 1.7% with idiopathic eyelash loss.");
record("p97-lash-ae-erythema-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, erythema of eyelid was reported in 2.2% after chemotherapy and 4.7% with idiopathic eyelash loss.");
record("p97-lash-ae-itch-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, eye pruritus was reported in 6.3% after chemotherapy and 0.8% with idiopathic eyelash loss.");
record("p97-lash-ae-itch-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, eye pruritus was reported in 5.2% after chemotherapy and 0.8% with idiopathic eyelash loss.");
record("p97-lash-ae-itch-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, eye pruritus was reported in 1.1% after chemotherapy and 0% with idiopathic eyelash loss.");
record("p97-lash-ae-pigment-year", "adverse-event", "exposed", "aetiology", "With bimatoprost during the full year, skin hyperpigmentation was reported in 5.2% after chemotherapy and 1.7% with idiopathic eyelash loss.");
record("p97-lash-ae-pigment-early", "adverse-event", "exposed", "aetiology", "With bimatoprost during the first six months, skin hyperpigmentation was reported in 3.1% after chemotherapy and 0% with idiopathic eyelash loss.");
record("p97-lash-ae-pigment-late", "adverse-event", "exposed", "aetiology", "With bimatoprost during the second six months, skin hyperpigmentation was reported in 2.2% after chemotherapy and 1.9% with idiopathic eyelash loss.");
record("p97-lash-exam", "adverse-event", "sequence", "duration", "Worsening on eye examination was reported in 4.2% with continuous bimatoprost, 5.0% before switching to vehicle and 2.4% after switching from vehicle.");
record("p97-lash-pressure-idio", "adverse-event", "lash", "pressure", "The mean pressure change in the idiopathic group was −1.17 with bimatoprost and 0.17 with vehicle.", "subgroup");
record("p97-lash-pressure-chemo", "adverse-event", "lash", "pressure", "The mean pressure change after chemotherapy was −1.22 with bimatoprost and −0.14 with vehicle.", "subgroup");
record("p97-lash-pooled-red", "adverse-event", "active", "duration", "During bimatoprost exposure, 12.1% of patients reported conjunctival hyperaemia.");
record("p97-lash-pooled-keratitis", "adverse-event", "active", "duration", "During bimatoprost exposure, 5.6% of patients reported keratitis.");
record("p97-lash-pooled-itch", "adverse-event", "active", "duration", "During bimatoprost exposure, 4.7% of patients reported eyelid itching.");
record("p97-lash-pooled-erythema", "adverse-event", "active", "duration", "During bimatoprost exposure, 4.2% of patients reported erythema.");
record("p97-lash-iris-event", "adverse-event", "switch", "iris", "One patient reported a change in iris colour after stopping bimatoprost. It subsequently resolved.");
record("p97-lash-iris-dark", "adverse-event", "active", "iris", "The authors recorded iris darkening in 5 participants treated with bimatoprost.");
record("p97-lash-iris-light", "adverse-event", "active", "iris", "The authors recorded iris lightening in 6 participants treated with bimatoprost.");
record("p97-lash-iris-control", "adverse-event", "vehicle", "iris", "Two participants had iris colour changes without prior bimatoprost exposure.");
record("p97-lash-overall", "cosmetic-outcome", "overall", "pooledLash", "The investigators reported meeting the composite eyelash endpoint in the full trial population.");
record("p97-lash-idio-prominence", "cosmetic-outcome", "active", "lateLash", "Among those with idiopathic eyelash loss, the authors described maintained improvement on continued bimatoprost.");
record("p97-lash-chemo-prominence", "cosmetic-outcome", "active", "lateLash", "After chemotherapy, the authors described further improvement in eyelash prominence with continued bimatoprost.");
