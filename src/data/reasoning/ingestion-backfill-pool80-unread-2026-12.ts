import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing. Only article text and XML table
// cells are quoted. KRYSTAL-1 embeds its tables as images. The response and safety
// details unique to those images and the separate supplements lack XML spans.
// PMC6916350 e5566f8c358b1bc847fd4c386273ac0a97cf87795e8de3bf2be1b60af37b1bd9
// PMC12630073 2cf9261683512b3655c0832970a1f7cdfaa54ced7eb34b24427e828b7cfd1158
// PMC5248610 c28d1344f33256f2126511546bf3c889c3efa96219d9ea98378fb32cee158504
// PMC10852394 4ad4b3e60203e17c20d56158a2e034fbeb4fa5d6f136a32b70b416f480d95755

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const mindfulness = addition([
  { id: "p80-m-all", description: "Cancer patients and survivors in the mindfulness review of 29 randomised trials.", n: 3274 },
  { id: "p80-m-post-anxiety", description: "Mindfulness review, 13 trials reporting anxiety just after the programme.", containedIn: "p80-m-all", n: 1396 },
  { id: "p80-m-post-depression", description: "Mindfulness review, 13 trials reporting depression just after the programme.", containedIn: "p80-m-all", n: 1406 },
  { id: "p80-m-post-ptsd", description: "Mindfulness review, 6 trials reporting PTSD symptoms just after the programme.", containedIn: "p80-m-all", n: 482 },
  { id: "p80-m-post-fear", description: "Mindfulness review, 4 trials reporting fear of cancer recurrence just after the programme.", containedIn: "p80-m-all", n: 838 },
  { id: "p80-m-post-pain", description: "Mindfulness review, 4 trials reporting pain just after the programme.", containedIn: "p80-m-all", n: 587 },
  { id: "p80-m-post-sleep", description: "Mindfulness review, 8 trials reporting sleep disturbance just after the programme.", containedIn: "p80-m-all", n: 1021 },
  { id: "p80-m-post-fatigue", description: "Mindfulness review, 6 trials reporting fatigue just after the programme.", containedIn: "p80-m-all", n: 626 },
  { id: "p80-m-post-qol", description: "Mindfulness review, 9 trials reporting quality of life just after the programme.", containedIn: "p80-m-all", n: 987 },
  { id: "p80-m-post-mindfulness", description: "Mindfulness review, 17 trials reporting mindfulness skills just after the programme.", containedIn: "p80-m-all", n: 2138 },
  { id: "p80-m-post-compassion", description: "Mindfulness review, 6 trials reporting self-compassion just after the programme.", containedIn: "p80-m-all", n: 335 },
  { id: "p80-m-post-rumination", description: "Mindfulness review, 3 trials reporting rumination just after the programme.", containedIn: "p80-m-all", n: 361 },
  { id: "p80-m-later-distress", description: "Mindfulness review, 18 trials reporting psychological distress at follow-up.", containedIn: "p80-m-all", n: 2207 },
  { id: "p80-m-later-anxiety", description: "Mindfulness review, 8 trials reporting anxiety at follow-up.", containedIn: "p80-m-all", n: 1048 },
  { id: "p80-m-later-depression", description: "Mindfulness review, 8 trials reporting depression at follow-up.", containedIn: "p80-m-all", n: 1058 },
  { id: "p80-m-later-ptsd", description: "Mindfulness review, 6 trials reporting PTSD symptoms at follow-up.", containedIn: "p80-m-all", n: 482 },
  { id: "p80-m-later-pain", description: "Mindfulness review, 4 trials reporting pain at follow-up.", containedIn: "p80-m-all", n: 587 },
  { id: "p80-m-later-sleep", description: "Mindfulness review, 8 trials reporting sleep disturbance at follow-up.", containedIn: "p80-m-all", n: 1021 },
  { id: "p80-m-later-fatigue", description: "Mindfulness review, 6 trials reporting fatigue at follow-up.", containedIn: "p80-m-all", n: 645 },
  { id: "p80-m-later-qol", description: "Mindfulness review, 5 trials reporting quality of life at follow-up.", containedIn: "p80-m-all", n: 615 },
  { id: "p80-m-later-mindfulness", description: "Mindfulness review, 11 trials reporting mindfulness skills at follow-up.", containedIn: "p80-m-all", n: 1450 },
  { id: "p80-m-later-compassion", description: "Mindfulness review, 5 trials reporting self-compassion at follow-up.", containedIn: "p80-m-all", n: 332 },
  { id: "p80-m-post-mod-cancer", description: "Mindfulness review, 27 trials in the distress regression after the programme for breast cancer versus mixed cancers.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-stage", description: "Mindfulness review, 24 trials in the distress regression after the programme for non-metastatic versus mixed stages.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-selection", description: "Mindfulness review, 27 trials in the distress regression after the programme for requiring distress for enrolment versus no such requirement.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-control", description: "Mindfulness review, 25 trials in the distress regression after the programme for passive versus active controls.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-adaptation", description: "Mindfulness review, 28 trials in the distress regression after the programme for major versus minor adaptations.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-diagnosis", description: "Mindfulness review, 12 trials in the distress regression after the programme for time since cancer diagnosis.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-dose", description: "Mindfulness review, 26 trials in the distress regression after the programme for total contact hours.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-practice", description: "Mindfulness review, 11 trials in the distress regression after the programme for home practice/day (minutes).", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-attrition", description: "Mindfulness review, 28 trials in the distress regression after the programme for percentage lost to follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-quality", description: "Mindfulness review, 28 trials in the distress regression after the programme for intervention quality.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-cancer", description: "Mindfulness review, 16 trials in the distress regression at follow-up for breast cancer versus mixed cancers.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-stage", description: "Mindfulness review, 16 trials in the distress regression at follow-up for non-metastatic versus mixed stages.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-selection", description: "Mindfulness review, 16 trials in the distress regression at follow-up for requiring distress for enrolment versus no such requirement.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-control", description: "Mindfulness review, 14 trials in the distress regression at follow-up for passive versus active controls.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-adaptation", description: "Mindfulness review, 18 trials in the distress regression at follow-up for major versus minor adaptations.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-itt", description: "Mindfulness review, 18 trials in the distress regression at follow-up for intention-to-treat versus other analyses.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-gender", description: "Mindfulness review, 18 trials in the distress regression at follow-up for percentage of women.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-age", description: "Mindfulness review, 18 trials in the distress regression at follow-up for mean sample age (years).", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-diagnosis", description: "Mindfulness review, 8 trials in the distress regression at follow-up for time since cancer diagnosis (months).", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-timing", description: "Mindfulness review, 18 trials in the distress regression at follow-up for weeks to assessment.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-dose", description: "Mindfulness review, 15 trials in the distress regression at follow-up for total contact hours.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-attrition", description: "Mindfulness review, 16 trials in the distress regression at follow-up for percentage lost to follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-year", description: "Mindfulness review, 18 trials in the distress regression at follow-up for publication year.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-quality", description: "Mindfulness review, 18 trials in the distress regression at follow-up for intervention quality.", containedIn: "p80-m-all" },
  { id: "p80-m-post-mod-skills", description: "Mindfulness review, 17 trials in the distress regression after the programme for change in mindfulness skills.", containedIn: "p80-m-all" },
  { id: "p80-m-later-mod-skills", description: "Mindfulness review, 11 trials in the distress regression at follow-up for change in mindfulness skills.", containedIn: "p80-m-all" },
  { id: "p80-m-post-passive", description: "Mindfulness review, studies with passive controls, distress after the programme.", containedIn: "p80-m-all" },
  { id: "p80-m-post-active", description: "Mindfulness review, studies with active controls, distress after the programme.", containedIn: "p80-m-all" },
  { id: "p80-m-later-passive", description: "Mindfulness review, studies with passive controls, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-active", description: "Mindfulness review, studies with active controls, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-no-itt", description: "Mindfulness review, studies with no intention-to-treat analysis, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-itt", description: "Mindfulness review, studies with intention-to-treat analysis, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-minor", description: "Mindfulness review, studies with no or minor adaptations, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-later-major", description: "Mindfulness review, studies with major adaptations, distress at follow-up.", containedIn: "p80-m-all" },
  { id: "p80-m-exclude", description: "Mindfulness review, studies with the outlier excluded, distress after the programme.", containedIn: "p80-m-all" },
]);

const vaccine = addition([
  { id: "p80-v-all", description: "PRIMAVERA, vaccinated girls and women in Costa Rica (NCT03728881).", n: 1240 },
  { id: "p80-v-compare", description: "PRIMAVERA girls and historical single-dose recipients in the Costa Rica Vaccine Trial (CVT).", overlapsWith: ["p80-v-all"] },
  { id: "p80-v-36-16", description: "PRIMAVERA, HPV-16 at 36 months after first dose, 539 girls and 366 women in the type-specific analysis.", containedIn: "p80-v-all" },
  { id: "p80-v-36-18", description: "PRIMAVERA, HPV-18 at 36 months after first dose, 523 girls and 373 women in the type-specific analysis.", containedIn: "p80-v-all" },
  { id: "p80-v-24-16", description: "PRIMAVERA, HPV-16 at 24 months after first dose, 547 girls and 371 women in the type-specific analysis.", containedIn: "p80-v-all" },
  { id: "p80-v-24-18", description: "PRIMAVERA, HPV-18 at 24 months after first dose, 530 girls and 376 women in the type-specific analysis.", containedIn: "p80-v-all" },
  { id: "p80-v-cvt-16", description: "PRIMAVERA versus CVT, HPV-16 at 24 months after first dose, 541 girls and 86 women in the type-specific analysis.", containedIn: "p80-v-compare" },
  { id: "p80-v-cvt-18", description: "PRIMAVERA versus CVT, HPV-18 at 24 months after first dose, 524 girls and 82 women in the type-specific analysis.", containedIn: "p80-v-compare" },
  { id: "p80-v-women", description: "PRIMAVERA women starting the three-dose quadrivalent course.", containedIn: "p80-v-all", n: 620 },
  { id: "p80-v-older", description: "PRIMAVERA, girls aged 11–14 at enrolment compared with women receiving the quadrivalent vaccine.", containedIn: "p80-v-all" },
  { id: "p80-v-girls", description: "PRIMAVERA girls receiving one bivalent dose.", containedIn: "p80-v-all", n: 620 },
  { id: "p80-v-doris", description: "Quadrivalent three-dose recipients in PRIMAVERA and DoRIS.", overlapsWith: ["p80-v-women"] },
]);

const rescue = addition([
  { id: "p80-u-all", description: "Emergency uridine triacetate studies after fluorouracil or capecitabine overdose or early severe toxicity.", n: 173, trial: "vistogard-studies-1-2" },
  { id: "p80-u-over", description: "Overdose patients given uridine triacetate.", containedIn: "p80-u-all", n: 147, trial: "vistogard-studies-1-2" },
  { id: "p80-u-eval", description: "Overdose patients with known survival status after uridine triacetate.", overlapsWith: ["p80-u-chemo"], containedIn: "p80-u-over", n: 142, trial: "vistogard-studies-1-2" },
  { id: "p80-u-chemo", description: "Overdose patients assessed for resumption of chemotherapy.", containedIn: "p80-u-over", n: 141, trial: "vistogard-studies-1-2" },
  { id: "p80-u-restart", description: "Patients who resumed chemotherapy during observation.", containedIn: "p80-u-chemo", n: 53, trial: "vistogard-studies-1-2" },
  { id: "p80-u-early", description: "Early severe toxicity after a planned dose.", containedIn: "p80-u-all", n: 26, trial: "vistogard-studies-1-2" },
  { id: "p80-u-prompt", description: "Early severe toxicity, antidote started within 96 hours.", containedIn: "p80-u-early", n: 18, trial: "vistogard-studies-1-2" },
  { id: "p80-u-late", description: "Early severe toxicity, antidote started beyond 96 hours.", containedIn: "p80-u-early", n: 8, trial: "vistogard-studies-1-2" },
  { id: "p80-u-fatal", description: "Deaths during monitoring in the uridine triacetate studies.", containedIn: "p80-u-all", n: 10, trial: "vistogard-studies-1-2" },
  { id: "p80-u-late-deaths", description: "Early severe toxicity, deaths after late rescue.", containedIn: ["p80-u-late", "p80-u-fatal"], n: 5, trial: "vistogard-studies-1-2" },
  { id: "p80-u-over-deaths", description: "Deaths in the overdose group.", containedIn: ["p80-u-over", "p80-u-fatal"], n: 5, trial: "vistogard-studies-1-2" },
  { id: "p80-u-historic", description: "Overdose cases with survival data in the two emergency studies and historical supportive care reports.", overlapsWith: ["p80-u-eval"] },
  { id: "p80-u-intentional", description: "Intentional capecitabine ingestion in the emergency studies.", containedIn: "p80-u-over", n: 6, trial: "vistogard-studies-1-2" },
  { id: "p80-u-accidental", description: "Accidental capecitabine ingestion in the emergency studies.", containedIn: "p80-u-over", n: 3, trial: "vistogard-studies-1-2" },
]);

const basket = addition([
  { id: "p80-k-all", description: "KRYSTAL-1, enrolled patients with advanced KRAS G12C solid tumours other than non-small-cell lung or colorectal cancer.", n: 64, trial: "nct03785249" },
  { id: "p80-k-treated", description: "KRYSTAL-1 basket cohort given at least one dose of adagrasib.", containedIn: "p80-k-all", n: 63, trial: "nct03785249" },
  { id: "p80-k-review", description: "KRYSTAL-1, treated basket participants with measurable disease by independent central review.", containedIn: "p80-k-treated", n: 57, trial: "nct03785249" },
  { id: "p80-k-responders", description: "KRYSTAL-1, centrally confirmed responders in the basket cohort.", containedIn: "p80-k-review", n: 20, trial: "nct03785249" },
  { id: "p80-k-local", description: "KRYSTAL-1 basket responders by investigator assessment.", containedIn: "p80-k-treated", trial: "nct03785249" },
  { id: "p80-k-stopped", description: "KRYSTAL-1 basket patients who stopped adagrasib by the cutoff.", containedIn: "p80-k-treated", n: 49, trial: "nct03785249" },
  { id: "p80-k-pancreatic", description: "KRYSTAL-1, centrally evaluable KRAS G12C pancreatic cancer.", containedIn: "p80-k-review", n: 21, trial: "nct03785249" },
  { id: "p80-k-biliary", description: "KRYSTAL-1, centrally evaluable KRAS G12C biliary tract cancer.", containedIn: "p80-k-review", n: 12, trial: "nct03785249" },
  { id: "p80-k-ovarian", description: "KRYSTAL-1, centrally evaluable KRAS G12C ovarian cancer.", containedIn: "p80-k-gyn", n: 4, trial: "nct03785249" },
  { id: "p80-k-unknown", description: "KRYSTAL-1, centrally evaluable KRAS G12C cancer of unknown primary.", containedIn: "p80-k-review", n: 4, trial: "nct03785249" },
  { id: "p80-k-oesophageal", description: "KRYSTAL-1, centrally evaluable KRAS G12C gastro-oesophageal junction or oesophageal cancer.", containedIn: "p80-k-review", n: 3, trial: "nct03785249" },
  { id: "p80-k-endometrial", description: "KRYSTAL-1, centrally evaluable KRAS G12C endometrial cancer.", containedIn: "p80-k-gyn", n: 3, trial: "nct03785249" },
  { id: "p80-k-bowel", description: "KRYSTAL-1, centrally evaluable KRAS G12C small bowel cancer.", containedIn: "p80-k-review", n: 2, trial: "nct03785249" },
  { id: "p80-k-breast", description: "KRYSTAL-1, centrally evaluable KRAS G12C breast cancer.", containedIn: "p80-k-review", n: 1, trial: "nct03785249" },
  { id: "p80-k-appendix", description: "KRYSTAL-1, centrally evaluable KRAS G12C appendiceal cancer.", containedIn: "p80-k-review", n: 7, trial: "nct03785249" },
  { id: "p80-k-gyn", description: "KRYSTAL-1, centrally evaluable KRAS G12C gynaecological cancers.", containedIn: "p80-k-review", n: 7, trial: "nct03785249" },
]);

const limits = {
  distress: "The trials used different measures of distress. Positive values favour mindfulness. The authors rated the evidence as moderate because effects varied. Most trials did not assess adverse effects.",
  patient: "Positive values favour mindfulness on these self-reported measures. Studies differed in their control groups, and a standardised difference need not be large enough for a patient to notice.",
  follow: "Only trials reporting this outcome at follow-up contributed. Follow-up times varied, and the estimate cannot show how long an individual benefit lasts.",
  typo: "The table prints 002 for the effect test and the abstract gives an inequality. Only the interval and estimate are used here.",
  bias: "The adjustment imputes missing studies. It cannot establish what unpublished trials would have found.",
  mechanism: "A change in a proposed mediator cannot establish that it caused an improvement in distress.",
  moderator: "These are exploratory comparisons between studies. Study characteristics were not randomised, and the results cannot predict an individual response.",
  outlier: "The estimate depends on excluding an unusually large effect from one trial. The article gives no interval for this sensitivity analysis.",
  vaccine: "Age, formulation and number of doses differed together. The study measured antibodies, and neither antibody level nor seropositivity directly measures prevention of infection or cancer.",
  v16: "The lower confidence limit fell below the non-inferiority margin. Both virus types had to meet the criterion. This antibody comparison cannot determine clinical protection.",
  v18: "The lower confidence limit met the margin for this type alone. The joint criterion required both types to pass. Protection against infection was not measured.",
  cvt: "The comparison with historical single-dose recipients was post hoc. Age and selection differed across studies.",
  age: "Age comparisons within vaccine recipients were not randomised. The body text gives direction only. The detailed results are in a separate appendix.",
  events: "The paper counts events, which can recur in the same person. Age and dose schedules differed, so differences in these counts cannot be attributed to vaccination.",
  completion: "Completion only describes the multidose group. The antibody analyses imposed further timing, sampling and baseline serology requirements.",
  robust: "These are qualitative sensitivity checks. The article gives no interaction test in the body text, and the detailed estimates are in a separate appendix.",
  doris: "This post hoc comparison uses different age groups in separate studies. A ratio between antibodies to different HPV types cannot measure protection.",
  history: "The authors selected historical cases with complete dose, rate and outcome information. Severe cases may have been more likely to be reported. There was no inferential test.",
  missing: "Loss to follow-up leaves survival unknown for some treated patients. The denominator for chemotherapy resumption differs.",
  timing: "Time to recognition and severity could influence when rescue began. These small groups cannot isolate the effect of timing.",
  chemo: "Only overdose patients assessed for restarting chemotherapy contribute. Resumption also depends on the underlying cancer and treatment plan.",
  mean: "The Results call this a mean and the abstract calls it a median. The two summaries are not interchangeable.",
  harm: "The underlying toxicity and chemotherapy can cause the same symptoms. Attribution to the antidote is uncertain.",
  fatal: "The reported causes describe deaths during monitoring. They do not establish that the antidote caused them.",
  present: "These toxicities were present on presentation and cannot be attributed to the antidote.",
  case: "An individual clinical history does not estimate the frequency of these events in the study.",
  exposure: "Dose counts describe delivery in an emergency. They do not compare efficacy between schedules or routes.",
  orr: "Central review excluded patients without measurable disease. A partial response need not translate into longer survival. The XML provides no text for the image table with additional response data.",
  small: "The tumour-specific groups were small and selected for KRAS G12C. A response fraction cannot rank activity across tumour types.",
  assay: "Testing established eligibility. The sampling route does not measure assay sensitivity or comparative treatment benefit.",
  duration: "Response duration is conditional on having a response. Investigators and the central reviewers could identify different responders. The report does not specify the precise time origin.",
  pfs: "Investigators and central reviewers disagreed about measurable disease. The report does not specify the time origin for this Kaplan–Meier estimate.",
  survival: "Survival includes all enrolled patients, including one who had yet to start therapy at cutoff. Later treatments can influence survival. The time origin is not explicit.",
  kharms: "This describes treatment-related events in people who took the capsule formulation. Attribution was clinical and other formulations may differ.",
  stop: "This is treatment status at the data cutoff. Ongoing treatment and subsequent therapy do not establish benefit.",
  stable: "Stable disease is distinct from tumour shrinkage. The authors note that mucinous appendiceal tumours can grow slowly.",
};

const strategy = (id: string) => ({ kind: "strategy" as const, id });
const care: Situation = { cancer: "supportive-care" };
const prevention: Situation = { cancer: "prevention" };
const advanced: Situation = { cancer: "metastatic-cancer" };
const programme = [strategy("mindfulness-programme")];
const control = [strategy("active-or-passive-control")];
const girls = [strategy("primavera-single-bivalent")];
const women = [strategy("primavera-three-quadrivalent")];
const antidote = ["uridine-triacetate"];
type Arm = NonNullable<SliceAddition["bindings"][number]["intervention"]>;

function design(data: SliceAddition, situation: Situation, intervention: Arm, comparator: Arm,
  regimen: string, inference: EvidenceLine["inference"]) {
  return { data, situation, intervention, comparator, regimen, inference };
}

// A vaccine response is an antibody readout. Keep the assay and schedules
// explicit so it cannot be read as tumour shrinkage or cancer prevention.
const designs = {
  m: design(mindfulness, care, programme, control, "Mindfulness versus active or passive control in randomised trials", "systematic-review"),
  mod: design(mindfulness, care, programme, control, "Between-study associations with the standardised distress effect", "systematic-review"),
  v: design(vaccine, prevention, girls, women, "PRIMAVERA, ELISA response after one bivalent versus three quadrivalent doses in different age groups", "observational-comparison"),
  vs: design(vaccine, prevention, girls, women, "PRIMAVERA, serious events after vaccination", "rate-description"),
  vw: design(vaccine, prevention, women, [], "PRIMAVERA, completion of the quadrivalent series", "single-arm"),
  va: design(vaccine, prevention, girls, [], "PRIMAVERA, ELISA response by age among girls given one dose", "observational-comparison"),
  cvt: design(vaccine, prevention, girls, [strategy("cvt-single-bivalent")], "ELISA response to a single bivalent dose in PRIMAVERA versus CVT", "cross-trial"),
  vd: design(vaccine, prevention, women, [strategy("doris-three-quadrivalent")], "Antibody ratios after three quadrivalent doses in PRIMAVERA versus DoRIS", "cross-trial"),
  u: design(rescue, care, antidote, [], "Emergency uridine triacetate after fluoropyrimidine exposure", "single-arm"),
  uh: design(rescue, care, antidote, [strategy("historical-supportive-care")], "Overdose rescue versus historical supportive care", "cross-trial"),
  k: design(basket, advanced, ["adagrasib"], [], "KRYSTAL-1, KRAS G12C basket excluding non-small-cell lung and colorectal cancers", "single-arm"),
};

function record(result: string, endpoint: Endpoint, study: keyof typeof designs, limit: keyof typeof limits,
  statement: string, notes: ("analysis" | "immature" | "subgroup" | "confounded")[] = []) {
  const { data, situation, intervention, comparator, regimen, inference } = designs[study];
  const contrast = { intervention, comparator, regimen };
  const id = result + "-claim";
  const applicability = Object.fromEntries(notes.map(note => [note, limits[limit]]));
  data.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: comparator.length ? "active" : "none" });
  data.claims.push({
    id, statement, situation, ...contrast, outcome: { endpoint },
    kind: study === "m" ? "effect" :
      endpoint === "adverse-event" || endpoint === "early-death" || endpoint === "treatment-discontinuation" ? "safety" : "rate",
    evidence: [{ result, direction: "supports", inference, applicability }],
  });
  const target = { claim: id };
  const basis = { result };
  data.defeaters.push({ id: id + "-limit", target, basis, kind: "undercutting", status: "residual", statement: limits[limit] });
  if (!comparator.length || inference === "cross-trial") {
    data.defeaters.push({
      id: id + "-no-control", target, basis, kind: "undercutting", status: "open",
      statement: "There was no concurrent control group. This result cannot establish a causal treatment effect.",
    });
  }
}

// PMC6916350
record("p80-m-post-distress", "quality-of-life", "m", "distress", "Among 3274 participants, the standardised effect of mindfulness versus control on psychological distress just after the programme was 0.32 (95% CI 0.22 to 0.41).");
record("p80-m-post-anxiety", "quality-of-life", "m", "patient", "Among 1396 participants, the standardised effect of mindfulness versus control on anxiety just after the programme was 0.36 (95% CI 0.22 to 0.51).");
record("p80-m-post-depression", "quality-of-life", "m", "patient", "Among 1406 participants, the standardised effect of mindfulness versus control on depression just after the programme was 0.38 (95% CI 0.18 to 0.58).");
record("p80-m-post-ptsd", "quality-of-life", "m", "patient", "Among 482 participants, the standardised effect of mindfulness versus control on PTSD symptoms just after the programme was 0.09 (95% CI -0.08 to 0.27).");
record("p80-m-post-fear", "quality-of-life", "m", "patient", "Among 838 participants, the standardised effect of mindfulness versus control on fear of cancer recurrence just after the programme was 0.29 (95% CI 0.12 to 0.45).");
record("p80-m-post-pain", "quality-of-life", "m", "patient", "Among 587 participants, the standardised effect of mindfulness versus control on pain just after the programme was 0.18 (95% CI -0.07 to 0.43).");
record("p80-m-post-sleep", "quality-of-life", "m", "patient", "Among 1021 participants, the standardised effect of mindfulness versus control on sleep disturbance just after the programme was 0.22 (95% CI -0.07 to 0.5).");
record("p80-m-post-fatigue", "quality-of-life", "m", "patient", "Among 626 participants, the standardised effect of mindfulness versus control on fatigue just after the programme was 0.51 (95% CI 0.22 to 0.79).");
record("p80-m-post-qol", "quality-of-life", "m", "patient", "Among 987 participants, the standardised effect of mindfulness versus control on quality of life just after the programme was 0.26 (95% CI -0.02 to 0.55).");
record("p80-m-post-mindfulness", "quality-of-life", "m", "mechanism", "Among 2138 participants, the standardised effect of mindfulness versus control on mindfulness skills just after the programme was 0.23 (95% CI 0.11 to 0.36).");
record("p80-m-post-compassion", "quality-of-life", "m", "mechanism", "Among 335 participants, the standardised effect of mindfulness versus control on self-compassion just after the programme was 0.42 (95% CI 0.21 to 0.64).");
record("p80-m-post-rumination", "quality-of-life", "m", "mechanism", "Among 361 participants, the standardised effect of mindfulness versus control on rumination just after the programme was 0.43 (95% CI 0.14 to 0.72).");
record("p80-m-later-distress", "quality-of-life", "m", "typo", "Among 2207 participants, the standardised effect of mindfulness versus control on psychological distress at follow-up was 0.19 (95% CI 0.07 to 0.3).");
record("p80-m-later-anxiety", "quality-of-life", "m", "follow", "Among 1048 participants, the standardised effect of mindfulness versus control on anxiety at follow-up was 0.36 (95% CI 0.15 to 0.56).");
record("p80-m-later-depression", "quality-of-life", "m", "follow", "Among 1058 participants, the standardised effect of mindfulness versus control on depression at follow-up was 0.2 (95% CI 0.01 to 0.4).");
record("p80-m-later-ptsd", "quality-of-life", "m", "follow", "Among 482 participants, the standardised effect of mindfulness versus control on PTSD symptoms at follow-up was 0.17 (95% CI -0.02 to 0.35).");
record("p80-m-later-pain", "quality-of-life", "m", "follow", "Among 587 participants, the standardised effect of mindfulness versus control on pain at follow-up was 0.2 (95% CI 0.04 to 0.36).");
record("p80-m-later-sleep", "quality-of-life", "m", "follow", "Among 1021 participants, the standardised effect of mindfulness versus control on sleep disturbance at follow-up was 0.23 (95% CI 0 to 0.45).");
record("p80-m-later-fatigue", "quality-of-life", "m", "follow", "Among 645 participants, the standardised effect of mindfulness versus control on fatigue at follow-up was 0.4 (95% CI -0.01 to 0.8).");
record("p80-m-later-qol", "quality-of-life", "m", "follow", "Among 615 participants, the standardised effect of mindfulness versus control on quality of life at follow-up was 0.09 (95% CI -0.15 to 0.32).");
record("p80-m-later-mindfulness", "quality-of-life", "m", "mechanism", "Among 1450 participants, the standardised effect of mindfulness versus control on mindfulness skills at follow-up was 0.2 (95% CI 0.08 to 0.32).");
record("p80-m-later-compassion", "quality-of-life", "m", "mechanism", "Among 332 participants, the standardised effect of mindfulness versus control on self-compassion at follow-up was 0.32 (95% CI 0.1 to 0.54).");
record("p80-m-adjusted-distress", "quality-of-life", "m", "bias", "After adjustment for publication bias, the standardised effect of mindfulness on distress was 0.29 (95% CI 0.19 to 0.4).");
record("p80-m-adjusted-anxiety", "quality-of-life", "m", "bias", "After adjustment for publication bias, the standardised effect of mindfulness on anxiety was 0.33 (95% CI 0.15 to 0.5).");
record("p80-m-post-mod-cancer", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for breast cancer versus mixed cancers was -0.1 (95% CI -0.25 to 0.05, p = 0.174).", ["analysis"]);
record("p80-m-post-mod-stage", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for non-metastatic versus mixed stages was -0.08 (95% CI -0.24 to 0.09, p = 0.349).", ["analysis"]);
record("p80-m-post-mod-selection", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for requiring distress for enrolment versus no such requirement was -0.02 (95% CI -0.19 to 0.15, p = 0.818).", ["analysis"]);
record("p80-m-post-mod-control", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for passive versus active controls was 0.23 (95% CI 0.03 to 0.43, p = 0.027).", ["analysis"]);
record("p80-m-post-mod-adaptation", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for major versus minor adaptations was 0 (95% CI -0.15 to 0.15, p = 0.991).", ["analysis"]);
record("p80-m-post-mod-itt", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for intention-to-treat versus other analyses was -0.06 (95% CI -0.29 to 0.17, p = 0.632).", ["analysis"]);
record("p80-m-post-mod-gender", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for percentage of women was 0 (95% CI 0 to 0.01, p = 0.137).", ["analysis"]);
record("p80-m-post-mod-age", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for mean sample age (years) was -0.02 (95% CI -0.03 to 0, p = 0.017).", ["analysis"]);
record("p80-m-post-mod-diagnosis", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for time since cancer diagnosis was 0 (95% CI -0.01 to 0, p = 0.698).", ["analysis"]);
record("p80-m-post-mod-timing", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for weeks to assessment was 0 (95% CI -0.04 to 0.03, p = 0.794).", ["analysis"]);
record("p80-m-post-mod-dose", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for total contact hours was 0.01 (95% CI 0 to 0.02, p = 0.122).", ["analysis"]);
record("p80-m-post-mod-practice", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for home practice/day (minutes) was 0.01 (95% CI 0 to 0.03, p = 0.082).", ["analysis"]);
record("p80-m-post-mod-attrition", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for percentage lost to follow-up was 0 (95% CI -0.01 to 0.01, p = 0.549).", ["analysis"]);
record("p80-m-post-mod-year", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for publication year was -0.02 (95% CI -0.04 to 0, p = 0.062).", ["analysis"]);
record("p80-m-post-mod-quality", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for intervention quality was -0.04 (95% CI -0.1 to 0.02, p = 0.193).", ["analysis"]);
record("p80-m-later-mod-cancer", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for breast cancer versus mixed cancers was -0.05 (95% CI -0.25 to 0.16, p = 0.67).", ["analysis"]);
record("p80-m-later-mod-stage", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for non-metastatic versus mixed stages was 0.12 (95% CI -0.09 to 0.32, p = 0.273).", ["analysis"]);
record("p80-m-later-mod-selection", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for requiring distress for enrolment versus no such requirement was 0 (95% CI -0.22 to 0.23, p = 0.985).", ["analysis"]);
record("p80-m-later-mod-control", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for passive versus active controls was 0.29 (95% CI 0.06 to 0.52, p = 0.014).", ["analysis"]);
record("p80-m-later-mod-adaptation", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for major versus minor adaptations was -0.21 (95% CI -0.39 to -0.03, p = 0.024).", ["analysis"]);
record("p80-m-later-mod-itt", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for intention-to-treat versus other analyses was -0.7 (95% CI -1.12 to -0.28, p = 0.001).", ["analysis"]);
record("p80-m-later-mod-gender", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for percentage of women was 0 (95% CI 0 to 0.01, p = 0.078).", ["analysis"]);
record("p80-m-later-mod-age", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for mean sample age (years) was -0.02 (95% CI -0.03 to 0, p = 0.028).", ["analysis"]);
record("p80-m-later-mod-diagnosis", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for time since cancer diagnosis (months) was 0 (95% CI -0.01 to 0, p = 0.062).", ["analysis"]);
record("p80-m-later-mod-timing", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for weeks to assessment was -0.02 (95% CI -0.04 to 0, p = 0.046).", ["analysis"]);
record("p80-m-later-mod-dose", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for total contact hours was 0 (95% CI -0.01 to 0.02, p = 0.662).", ["analysis"]);
record("p80-m-later-mod-attrition", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for percentage lost to follow-up was -0.01 (95% CI -0.02 to 0, p = 0.124).", ["analysis"]);
record("p80-m-later-mod-year", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for publication year was 0.01 (95% CI -0.04 to 0.05, p = 0.778).", ["analysis"]);
record("p80-m-later-mod-quality", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for intervention quality was -0.05 (95% CI -0.14 to 0.04, p = 0.283).", ["analysis"]);
record("p80-m-post-mod-skills", "quality-of-life", "mod", "moderator", "For distress after the programme, the study-level regression coefficient for change in mindfulness skills was 0.49 (95% CI 0.1 to 0.89, p = 0.015).", ["analysis"]);
record("p80-m-later-mod-skills", "quality-of-life", "mod", "moderator", "For distress at follow-up, the study-level regression coefficient for change in mindfulness skills was 0.2 (95% CI -0.35 to 0.75, p = 0.472).", ["analysis"]);
record("p80-m-post-passive", "quality-of-life", "m", "moderator", "In studies with passive controls, the standardised effect of mindfulness on distress after the programme was 0.4.", ["subgroup", "analysis"]);
record("p80-m-post-active", "quality-of-life", "m", "moderator", "In studies with active controls, the standardised effect of mindfulness on distress after the programme was 0.15.", ["subgroup", "analysis"]);
record("p80-m-later-passive", "quality-of-life", "m", "moderator", "In studies with passive controls, the standardised effect of mindfulness on distress at follow-up was 0.3.", ["subgroup", "analysis"]);
record("p80-m-later-active", "quality-of-life", "m", "moderator", "In studies with active controls, the standardised effect of mindfulness on distress at follow-up was 0.01.", ["subgroup", "analysis"]);
record("p80-m-later-no-itt", "quality-of-life", "m", "moderator", "In studies with no intention-to-treat analysis, the standardised effect of mindfulness on distress at follow-up was 0.84.", ["subgroup", "analysis"]);
record("p80-m-later-itt", "quality-of-life", "m", "moderator", "In studies with intention-to-treat analysis, the standardised effect of mindfulness on distress at follow-up was 0.14.", ["subgroup", "analysis"]);
record("p80-m-later-minor", "quality-of-life", "m", "moderator", "In studies with no or minor adaptations, the standardised effect of mindfulness on distress at follow-up was 0.25.", ["subgroup", "analysis"]);
record("p80-m-later-major", "quality-of-life", "m", "moderator", "In studies with major adaptations, the standardised effect of mindfulness on distress at follow-up was 0.05.", ["subgroup", "analysis"]);
record("p80-m-exclude", "quality-of-life", "m", "outlier", "In studies with the outlier excluded, the standardised effect of mindfulness on distress after the programme was 0.29.", ["subgroup", "analysis"]);

// PMC12630073
record("p80-v-36-16-gmc", "objective-response", "v", "vaccine", "For HPV16 at three years in PRIMAVERA, geometric mean concentrations were 21.4 IU/mL in girls and 42.9 IU/mL in women.");
record("p80-v-36-16-ratio", "objective-response", "v", "v16", "In PRIMAVERA at three years, the HPV16 antibody concentration ratio for girls versus women was 0.5 (96% CI 0.44 to 0.57), below the non-inferiority margin.");
record("p80-v-36-16-positive", "objective-response", "v", "vaccine", "For HPV16 at three years in PRIMAVERA, antibodies were detected in 538 of 539 girls and 366 of 366 women.");
record("p80-v-36-18-gmc", "objective-response", "v", "vaccine", "For HPV18 at three years in PRIMAVERA, geometric mean concentrations were 8 IU/mL in girls and 7.2 IU/mL in women.");
record("p80-v-36-18-ratio", "objective-response", "v", "v18", "In PRIMAVERA at three years, the HPV18 antibody concentration ratio for girls versus women was 1.11 (96% CI 0.95 to 1.29), meeting the criterion for this type alone.");
record("p80-v-36-18-positive", "objective-response", "v", "vaccine", "For HPV18 at three years in PRIMAVERA, antibodies were detected in 517 of 523 girls and 358 of 373 women.");
record("p80-v-24-16-gmc", "objective-response", "v", "vaccine", "For HPV16 at two years in PRIMAVERA, geometric mean concentrations were 20.6 IU/mL in girls and 48.8 IU/mL in women.", ["immature"]);
record("p80-v-24-16-ratio", "objective-response", "v", "v16", "For HPV16 at two years in PRIMAVERA, the antibody concentration ratio for girls versus women was 0.42 (99% CI 0.36 to 0.5).", ["immature"]);
record("p80-v-24-16-positive", "objective-response", "v", "vaccine", "For HPV16 at two years in PRIMAVERA, antibodies were detected in 546 of 547 girls and 371 of 371 women.", ["immature"]);
record("p80-v-24-18-gmc", "objective-response", "v", "vaccine", "For HPV18 at two years in PRIMAVERA, geometric mean concentrations were 7.9 IU/mL in girls and 8.8 IU/mL in women.", ["immature"]);
record("p80-v-24-18-ratio", "objective-response", "v", "v18", "For HPV18 at two years in PRIMAVERA, the antibody concentration ratio for girls versus women was 0.9 (99% CI 0.75 to 1.08).", ["immature"]);
record("p80-v-24-18-positive", "objective-response", "v", "vaccine", "For HPV18 at two years in PRIMAVERA, antibodies were detected in 521 of 530 girls and 367 of 376 women.", ["immature"]);
record("p80-v-cvt-16-gmc", "objective-response", "cvt", "cvt", "For HPV16 at two years in PRIMAVERA versus CVT, geometric mean concentrations were 20.6 IU/mL in girls and 16.6 IU/mL in women.", ["analysis"]);
record("p80-v-cvt-16-ratio", "objective-response", "cvt", "cvt", "For HPV16 at two years in PRIMAVERA versus CVT, the antibody concentration ratio for girls versus women was 1.24 (95% CI 0.96 to 1.61).", ["analysis"]);
record("p80-v-cvt-16-positive", "objective-response", "cvt", "cvt", "For HPV16 at two years in PRIMAVERA versus CVT, antibodies were detected in 540 of 541 girls and 85 of 86 women.", ["analysis"]);
record("p80-v-cvt-18-gmc", "objective-response", "cvt", "cvt", "For HPV18 at two years in PRIMAVERA versus CVT, geometric mean concentrations were 7.9 IU/mL in girls and 7.2 IU/mL in women.", ["analysis"]);
record("p80-v-cvt-18-ratio", "objective-response", "cvt", "cvt", "For HPV18 at two years in PRIMAVERA versus CVT, the antibody concentration ratio for girls versus women was 1.09 (95% CI 0.87 to 1.38).", ["analysis"]);
record("p80-v-cvt-18-positive", "objective-response", "cvt", "cvt", "For HPV18 at two years in PRIMAVERA versus CVT, antibodies were detected in 515 of 524 girls and 81 of 82 women.", ["analysis"]);
record("p80-v-events", "adverse-event", "vs", "events", "PRIMAVERA recorded two serious events in 620 girls and 13 in 620 women. Investigators judged all unrelated to vaccination.", ["confounded"]);
record("p80-v-complete", "treatment-received", "vw", "completion", "In PRIMAVERA, 559 of 620 women completed the quadrivalent course.");
record("p80-v-older-16", "objective-response", "v", "age", "In PRIMAVERA, HPV16 concentrations in girls aged 11 to 14 were roughly half as high as those in women at 36 months.", ["subgroup"]);
record("p80-v-age-16-1", "objective-response", "va", "age", "In PRIMAVERA, girls aged 9 to 10 had higher HPV16 concentrations at month 1 than girls aged 11 to 14.", ["subgroup"]);
record("p80-v-age-16-12", "objective-response", "va", "age", "In PRIMAVERA, girls aged 9 to 10 had higher HPV16 concentrations at month 12 than girls aged 11 to 14.", ["subgroup"]);
record("p80-v-older-18", "objective-response", "v", "age", "In PRIMAVERA, HPV18 concentrations in girls aged 11 to 14 were similar to those in women at 36 months.", ["subgroup"]);
record("p80-v-age-18-1", "objective-response", "va", "age", "In PRIMAVERA, girls aged 9 to 10 had higher HPV18 concentrations at month 1 than girls aged 11 to 14.", ["subgroup"]);
record("p80-v-age-18-12", "objective-response", "va", "age", "In PRIMAVERA, girls aged 9 to 10 had higher HPV18 concentrations at month 12 than girls aged 11 to 14.", ["subgroup"]);
record("p80-v-doris", "objective-response", "vd", "doris", "The ratio of HPV16 to HPV18 concentrations after three quadrivalent doses was 5.5 in PRIMAVERA and 3.7 in DoRIS.", ["analysis"]);
record("p80-v-check-age", "objective-response", "v", "robust", "The PRIMAVERA authors reported consistent antibody findings across categories of enrolment age.");
record("p80-v-check-month", "objective-response", "v", "robust", "The PRIMAVERA authors reported consistent antibody findings across categories of enrolment month.");
record("p80-v-check-region", "objective-response", "v", "robust", "The PRIMAVERA authors reported consistent antibody findings across categories of enrolment region.");
record("p80-v-check-population", "objective-response", "v", "robust", "The PRIMAVERA authors reported consistent antibody findings in the alternative analysis populations.");

// PMC5248610
record("p80-u-survival", "overall-survival", "uh", "history", "After overdose, 137 of 142 evaluable patients given uridine triacetate survived (96%), compared with 4 of 25 historical controls (16%).");
record("p80-u-lost", "overall-survival", "u", "missing", "The uridine triacetate studies lost 5 of 147 overdose patients to follow-up.");
record("p80-u-prompt", "overall-survival", "u", "timing", "All 18 early-onset patients who started uridine triacetate within 96 hours survived and recovered.", ["subgroup"]);
record("p80-u-late", "overall-survival", "u", "timing", "Among patients starting uridine triacetate beyond 96 hours for early toxicity, 3 of 8 survived (38%).", ["subgroup"]);
record("p80-u-restart", "treatment-received", "u", "chemo", "After rescue with uridine triacetate, 53 of 141 evaluable patients (38%) resumed chemotherapy within 30 days.");
record("p80-u-restart-time", "time-to-treatment", "u", "mean", "The Results give a mean of 19.6 days to restart chemotherapy after overdose.");
record("p80-u-vomiting", "adverse-event", "u", "harm", "During uridine triacetate treatment, 14 patients (8.1%) had vomiting.");
record("p80-u-nausea", "adverse-event", "u", "harm", "During uridine triacetate treatment, 8 patients (4.6%) had nausea.");
record("p80-u-diarrhea", "adverse-event", "u", "harm", "During uridine triacetate treatment, 6 patients (3.5%) had diarrhea.");
record("p80-u-severe", "adverse-event", "u", "harm", "One patient with prior serious nausea and vomiting had grade 3 nausea and vomiting during uridine triacetate treatment.");
record("p80-u-deaths", "early-death", "u", "fatal", "The uridine triacetate studies recorded 10 deaths among 173 treated patients.");
record("p80-u-late-fatal", "early-death", "u", "timing", "Among the 10 people who died, 5 began rescue more than 96 hours after exposure.", ["subgroup"]);
record("p80-u-late-deaths-respiratory", "early-death", "u", "fatal", "The authors attributed one death following early severe toxicity after delayed rescue to acute respiratory distress syndrome.", ["subgroup"]);
record("p80-u-late-deaths-sepsis", "early-death", "u", "fatal", "The authors attributed one death following early severe toxicity after delayed rescue to multisystem organ failure secondary to sepsis.", ["subgroup"]);
record("p80-u-late-deaths-shock", "early-death", "u", "fatal", "The authors attributed three deaths following early severe toxicity after delayed rescue to septic shock.", ["subgroup"]);
record("p80-u-over-deaths-cancer", "early-death", "u", "fatal", "The authors attributed three deaths following overdose to cancer progression.", ["subgroup"]);
record("p80-u-over-deaths-shock", "early-death", "u", "fatal", "The authors attributed one death following overdose to septic shock.", ["subgroup"]);
record("p80-u-over-deaths-lysis", "early-death", "u", "fatal", "The authors attributed one death following overdose to apparent tumour lysis syndrome.", ["subgroup"]);
record("p80-u-neurotoxicity", "adverse-event", "u", "present", "Before rescue, 10 patients presented with serious central neurotoxicity.");
record("p80-u-cardiotoxicity", "adverse-event", "u", "present", "Before rescue, 2 patients presented with acute life-threatening cardiotoxicity.");
record("p80-u-intentional", "overall-survival", "u", "timing", "All patients treated for intentional capecitabine ingestion survived with minimal toxicity.", ["subgroup"]);
record("p80-u-accidental", "overall-survival", "u", "timing", "All patients treated for accidental capecitabine ingestion survived with minimal toxicity.", ["subgroup"]);
record("p80-u-doses", "treatment-received", "u", "exposure", "Across the emergency studies, the median number of uridine triacetate doses taken was 20 (range 1 to 23).");
record("p80-u-tube", "treatment-received", "u", "exposure", "Fourteen patients in the emergency studies received uridine triacetate through a tube.");

// PMC10852394
record("p80-k-blood", "ctdna-detection", "k", "assay", "KRYSTAL-1 investigators confirmed the mutation in 10 of 64 basket participants using circulating tumour DNA and in 54 using tumour tissue.");
record("p80-k-unmeasurable", "objective-response", "k", "orr", "In KRYSTAL-1, six of 63 treated patients had measurable disease locally but not by central review.");
record("p80-k-orr", "objective-response", "k", "orr", "Central review found responses in 20 of 57 evaluable patients given adagrasib (35.1%), all partial.");
record("p80-k-orr-pancreatic", "objective-response", "k", "small", "In the adagrasib basket cohort, 7 of 21 patients with pancreatic cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-biliary", "objective-response", "k", "small", "In the adagrasib basket cohort, 5 of 12 patients with biliary tract cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-ovarian", "objective-response", "k", "small", "In the adagrasib basket cohort, 2 of 4 patients with ovarian cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-unknown", "objective-response", "k", "small", "In the adagrasib basket cohort, 1 of 4 patients with cancer of unknown primary had an objective response.", ["subgroup"]);
record("p80-k-orr-oesophageal", "objective-response", "k", "small", "In the adagrasib basket cohort, 1 of 3 patients with gastro-oesophageal junction or oesophageal cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-endometrial", "objective-response", "k", "small", "In the adagrasib basket cohort, 2 of 3 patients with endometrial cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-bowel", "objective-response", "k", "small", "In the adagrasib basket cohort, 1 of 2 patients with small bowel cancer had an objective response.", ["subgroup"]);
record("p80-k-orr-breast", "objective-response", "k", "small", "The only participant with breast cancer in the adagrasib basket cohort had an objective response.", ["subgroup"]);
record("p80-k-orr-gyn", "objective-response", "k", "small", "In the adagrasib basket cohort, 57% of patients with gynaecological cancers had an objective response.", ["subgroup"]);
record("p80-k-stable", "objective-response", "k", "stable", "Of seven people with appendiceal cancer, six (85.7%) had stable disease on adagrasib and none had an objective response.", ["subgroup"]);
record("p80-k-ttr", "objective-response", "k", "duration", "In the adagrasib basket cohort, median time to response was 1.4 months.");
record("p80-k-dor", "objective-response", "k", "duration", "In the adagrasib basket cohort, median duration of response by central review was 5.3 months (95% CI 2.8 to 7.3).");
record("p80-k-dor-local", "objective-response", "k", "duration", "In the adagrasib basket cohort, median duration of response by investigator review was 7 months (95% CI 3.1 to 9.9).");
record("p80-k-pfs", "progression-free-survival", "k", "pfs", "In the adagrasib basket cohort, median progression-free survival by central review was 7.4 months (95% CI 5.3 to 8.6).");
record("p80-k-pfs-local", "progression-free-survival", "k", "pfs", "In the adagrasib basket cohort, median progression-free survival by investigator review was 6.9 months (95% CI 5.3 to 8.3).");
record("p80-k-os", "overall-survival", "k", "survival", "Among all enrolled basket participants, median overall survival was 14 months (95% CI 8.5 to 18.6).");
record("p80-k-pfs-pancreatic", "progression-free-survival", "k", "small", "In the adagrasib basket cohort, median progression-free survival in pancreatic cancer was 5.4 months.", ["subgroup"]);
record("p80-k-os-pancreatic", "overall-survival", "k", "small", "In the adagrasib basket cohort, median overall survival in pancreatic cancer was 8 months.", ["subgroup"]);
record("p80-k-pfs-biliary", "progression-free-survival", "k", "small", "In the adagrasib basket cohort, median progression-free survival in biliary tract cancer was 8.6 months.", ["subgroup"]);
record("p80-k-os-biliary", "overall-survival", "k", "small", "In the adagrasib basket cohort, median overall survival in biliary tract cancer was 15.1 months.", ["subgroup"]);
record("p80-k-year", "overall-survival", "k", "survival", "Estimated overall survival at one year was 53.5% (95% CI 37.9 to 66.9) in the adagrasib basket cohort.");
record("p80-k-ongoing", "treatment-received", "k", "stop", "14 of 63 treated basket participants were still taking adagrasib at cutoff.");
record("p80-k-stopped", "treatment-discontinuation", "k", "stop", "49 of 63 treated basket participants had stopped adagrasib at cutoff.");
record("p80-k-stop-progression", "treatment-discontinuation", "k", "stop", "Among 49 participants who stopped adagrasib, 30 stopped because of disease progression.", ["subgroup"]);
record("p80-k-stop-health", "treatment-discontinuation", "k", "stop", "Among 49 participants who stopped adagrasib, 9 stopped because of deteriorating health.", ["subgroup"]);
record("p80-k-stop-ae", "treatment-discontinuation", "k", "stop", "Among 49 participants who stopped adagrasib, 4 stopped because of unrelated adverse events.", ["subgroup"]);
record("p80-k-stop-withdrawal", "treatment-discontinuation", "k", "stop", "Among 49 participants who stopped adagrasib, 3 stopped because of withdrawal.", ["subgroup"]);
record("p80-k-stop-death", "treatment-discontinuation", "k", "stop", "Among 49 participants who stopped adagrasib, 3 stopped because of death unrelated to treatment.", ["subgroup"]);
record("p80-k-exposure", "treatment-received", "k", "stop", "The median duration of adagrasib treatment in the basket cohort was 6.6 months.");
record("p80-k-next", "treatment-received", "k", "stop", "After adagrasib, 14 of 63 patients (22.2%) received further anticancer therapy.");
record("p80-k-safety-all", "adverse-event", "k", "kharms", "In the adagrasib safety group, 96.8% experienced a treatment-related adverse event of any grade.");
record("p80-k-safety-g3", "adverse-event", "k", "kharms", "In the adagrasib safety group, 25.4% experienced treatment-related grade 3 events.");
record("p80-k-safety-g4", "adverse-event", "k", "kharms", "In the adagrasib safety group, 1.6% experienced treatment-related grade 4 febrile neutropenia.");
record("p80-k-safety-g5", "adverse-event", "k", "kharms", "Investigators reported no treatment-related grade 5 events with adagrasib.");
record("p80-k-safety-nausea", "adverse-event", "k", "kharms", "In the adagrasib safety group, 49.2% experienced treatment-related nausea.");
record("p80-k-safety-diarrhoea", "adverse-event", "k", "kharms", "In the adagrasib safety group, 47.6% experienced treatment-related diarrhoea.");
record("p80-k-safety-fatigue", "adverse-event", "k", "kharms", "In the adagrasib safety group, 41.3% experienced treatment-related fatigue.");
record("p80-k-safety-vomiting", "adverse-event", "k", "kharms", "In the adagrasib safety group, 39.7% experienced treatment-related vomiting.");
record("p80-k-safety-fatigue-g3", "adverse-event", "k", "kharms", "In the adagrasib safety group, 6.3% experienced treatment-related grade 3 fatigue.");
record("p80-k-safety-qt", "adverse-event", "k", "kharms", "In the adagrasib safety group, 6.3% experienced treatment-related grade 3 QT prolongation.");
record("p80-k-safety-reduce", "adverse-event", "k", "kharms", "Treatment-related events led to dose reduction in 25 of 63 people taking adagrasib.");
record("p80-k-safety-pause", "adverse-event", "k", "kharms", "Treatment-related events led to dose interruption in 28 of 63 people taking adagrasib.");
record("p80-k-safety-end", "treatment-discontinuation", "k", "kharms", "Treatment-related events led to treatment discontinuation in 0 of 63 people taking adagrasib.");

// These existing slices own registration only. The situations above retain
// the studies’ cross-cancer populations, independent of the slice names.
const additions: Record<string, SliceAddition> = {
  "breast-survivorship": mindfulness,
  "gynae-endometrial-cervical": vaccine,
  "metastatic-colorectal": rescue,
  "pancreatic-first": basket,
};

export function appendPool80(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
