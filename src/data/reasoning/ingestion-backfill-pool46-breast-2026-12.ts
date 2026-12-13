import { paperResults } from "../paper-results";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { AFTER_SURGERY, HR_POS } from "./hr-positive-cdk46/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const makeSlice = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });

// The paired-sample analysis reuses participants from the original trial, including
// cohort E in Pool 38. It compares biomarker levels within treated groups.
const pm = makeSlice([
  { id: "p46-match-ad", trial: "plasmamatch", description: "plasmaMATCH cohorts A to D, advanced breast cancer selected by mutation" },
  { id: "p46-match-a", trial: "plasmamatch", description: "plasmaMATCH cohort A, advanced breast cancer with ESR1 mutation", n: 84, containedIn: "p46-match-ad" },
  { id: "p46-match-a-treated", trial: "plasmamatch", description: "plasmaMATCH cohort A, advanced breast cancer with ESR1 mutation, received at least one dose", n: 80, containedIn: "p46-match-a" },
  { id: "p46-match-a-response", trial: "plasmamatch", description: "plasmaMATCH cohort A, advanced breast cancer with ESR1 mutation, evaluable for response", n: 74, containedIn: "p46-match-a-treated" },
  { id: "p46-match-a-stopped", trial: "plasmamatch", description: "plasmaMATCH cohort A, advanced breast cancer with ESR1 mutation, stopped treatment", n: 76, containedIn: "p46-match-a-treated" },
  { id: "p46-match-a-clonality", trial: "plasmamatch", description: "plasmaMATCH cohort A, advanced breast cancer with ESR1 mutation, evaluable with known mutation clonality", n: 68, containedIn: "p46-match-a-response" },
  { id: "p46-match-b", trial: "plasmamatch", description: "plasmaMATCH cohort B, advanced breast cancer with HER2 mutation", n: 21, containedIn: "p46-match-ad" },
  { id: "p46-match-b-treated", trial: "plasmamatch", description: "plasmaMATCH cohort B, advanced breast cancer with HER2 mutation, received at least one dose", n: 20, containedIn: "p46-match-b" },
  { id: "p46-match-b-stopped", trial: "plasmamatch", description: "plasmaMATCH cohort B, advanced breast cancer with HER2 mutation, stopped treatment", n: 17, containedIn: "p46-match-b-treated" },
  { id: "p46-match-b-subset", trial: "plasmamatch", description: "plasmaMATCH cohort B, hormone receptor-positive, HER2-negative advanced breast cancer with a HER2 mutation", n: 17, containedIn: "p46-match-b-treated" },
  { id: "p46-match-c", trial: "plasmamatch", description: "plasmaMATCH cohort C, advanced breast cancer with AKT1 mutation and oestrogen receptor-positive disease", n: 18, containedIn: "p46-match-ad" },
  { id: "p46-match-c-stopped", trial: "plasmamatch", description: "plasmaMATCH cohort C, advanced breast cancer with AKT1 mutation and oestrogen receptor-positive disease, stopped treatment", n: 14, containedIn: "p46-match-c" },
  { id: "p46-match-d", trial: "plasmamatch", description: "plasmaMATCH cohort D, advanced breast cancer with either a PTEN alteration or an AKT1 mutation in oestrogen receptor-negative disease", n: 19, containedIn: "p46-match-ad" },
  { id: "p46-match-d-stopped", trial: "plasmamatch", description: "plasmaMATCH cohort D, advanced breast cancer with either a PTEN alteration or an AKT1 mutation in oestrogen receptor-negative disease, stopped treatment", n: 17, containedIn: "p46-match-d" },
  { id: "p46-match-d-subset", trial: "plasmamatch", description: "plasmaMATCH cohort D, oestrogen receptor-negative advanced breast cancer with an AKT1 mutation", n: 6, containedIn: "p46-match-d" },
  { id: "p46-dna-paired", trial: "plasmamatch", description: "plasmaMATCH participants with paired ctDNA results at the start of cycles one and two", n: 167 },
  { id: "p46-dna-ad", trial: "plasmamatch", description: "plasmaMATCH cohorts A to D, mutation-directed therapy with paired ctDNA results", n: 116, containedIn: ["p46-match-ad", "p46-dna-paired"] },
  { id: "p46-match-b-first", trial: "plasmamatch", description: "plasmaMATCH cohort B, advanced breast cancer with HER2 mutation, received at least one dose, first 16 evaluable participants", n: 16, containedIn: "p46-match-b-treated" },
  { id: "p46-match-c-first", trial: "plasmamatch", description: "plasmaMATCH cohort C, advanced breast cancer with AKT1 mutation and oestrogen receptor-positive disease, first 16 evaluable participants", n: 16, containedIn: "p46-match-c" },
  { id: "p46-match-d-first", trial: "plasmamatch", description: "plasmaMATCH cohort D, advanced breast cancer with either a PTEN alteration or an AKT1 mutation in oestrogen receptor-negative disease, first 16 evaluable participants", n: 16, containedIn: "p46-match-d" },
  { id: "p46-match-screen", trial: "plasmamatch", description: "Advanced breast cancer with a plasmaMATCH circulating tumour DNA result", n: 1034 },
  { id: "p46-match-sequenced", trial: "plasmamatch", description: "Advanced breast cancer with a plasmaMATCH targeted sequencing result", n: 800, containedIn: "p46-match-screen" },
]);
const tn = makeSlice([
  { id: "p46-dna-e", trial: "plasmamatch", description: "plasmaMATCH cohort E, triple-negative breast cancer on olaparib plus ceralasertib with paired ctDNA results", n: 51, containedIn: ["p38-match-all", "p46-dna-paired"] },
]);
const nat = makeSlice([
  { id: "p46-nat-nodes", trial: "natalee", description: "NATALEE, hormone receptor-positive, HER2-negative early breast cancer at high risk of recurrence, N1 to N3", containedIn: "natalee-itt" },
  { id: "p46-nat-ii", trial: "natalee", description: "NATALEE, hormone receptor-positive, HER2-negative early breast cancer at high risk of recurrence, Stage II", containedIn: "natalee-itt" },
  { id: "p46-nat-iii", trial: "natalee", description: "NATALEE, hormone receptor-positive, HER2-negative early breast cancer at high risk of recurrence, Stage III", containedIn: "natalee-itt" },
  { id: "p46-nat-safety", trial: "natalee", description: "NATALEE, hormone receptor-positive, HER2-negative early breast cancer at high risk of recurrence, monitored for deaths and second primary cancers at the five-year analysis", containedIn: "natalee-itt" },
]);
const db = makeSlice([
  { id: "p46-db-no", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer without brain metastases at baseline", n: 241 },
  { id: "p46-db-cns", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with measurable brain metastases", n: 138, containedIn: "mher2-db12-brain" },
  { id: "p46-db-brain-measurable", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with brain metastases at baseline, measurable disease at entry", n: 198, containedIn: "mher2-db12-brain" },
  { id: "p46-db-stable-measurable", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with treated, stable brain metastases, measurable disease at entry", n: 109, containedIn: "mher2-db12-stable" },
  { id: "p46-db-stable-cns", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with treated, stable brain metastases, measurable brain disease", n: 77, containedIn: ["mher2-db12-stable", "p46-db-cns"] },
  { id: "p46-db-active-measurable", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with active brain metastases, measurable disease at entry", n: 89, containedIn: "mher2-db12-active" },
  { id: "p46-db-active-cns", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with active brain metastases, measurable brain disease", n: 61, containedIn: ["mher2-db12-active", "p46-db-cns"] },
  { id: "p46-db-no-measurable", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer without brain metastases at baseline, measurable disease at entry", n: 215, containedIn: "p46-db-no" },
  { id: "p46-db-untreated", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with untreated brain metastases", n: 39, containedIn: "mher2-db12-active" },
  { id: "p46-db-untreated-cns", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with untreated brain metastases, measurable brain disease", n: 23, containedIn: ["p46-db-untreated", "p46-db-active-cns"] },
  { id: "p46-db-progressing", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with previously treated and progressing brain metastases", n: 67, containedIn: "mher2-db12-active" },
  { id: "p46-db-progressing-cns", trial: "destiny-breast12", description: "DESTINY-Breast12, previously treated HER2-positive advanced breast cancer with previously treated and progressing brain metastases, measurable brain disease", n: 38, containedIn: ["p46-db-progressing", "p46-db-active-cns"] },
]);

const breast: Situation = { cancer: "breast-cancer" };
const early: Situation = { ...HR_POS, phase: AFTER_SURGERY, clinicalStage: ["II", "III"] };
const endocrine = {
  slice: nat, intervention: ["ribociclib"], comparatorKind: "observation",
  regimen: "Ribociclib plus a nonsteroidal aromatase inhibitor versus the aromatase inhibitor alone",
} satisfies Partial<Design>;

type Design = Pick<ResultBindingInput, "intervention" | "comparatorKind" | "regimen" | "assay"> & {
  slice: SliceAddition;
  situation: Situation;
};
const match = (intervention: string[], regimen: string, situation = breast): Design => ({
  slice: pm, situation, intervention, regimen, comparatorKind: "none",
  assay: "Plasma droplet digital PCR or Guardant360 targeted sequencing. Cohort D also allowed prior tumour sequencing.",
});
const pairedAssay = "Guardant360 or GuardantOMNI restricted to the Guardant360 panel at baseline, then Guardant360 at the start of cycle two";
const brainGroup = (cnsMetastasisStatus: Situation["cnsMetastasisStatus"]): Design => ({
  slice: db, intervention: ["trastuzumab-deruxtecan"], comparatorKind: "none",
  situation: { ...breast, receptorStatus: ["her2-positive"], cnsMetastasisStatus },
  regimen: "Trastuzumab deruxtecan after prior HER2-directed therapy",
});
const designs = {
  seq: { slice: pm, situation: breast, intervention: [], comparatorKind: "none", assay: "Guardant360 targeted sequencing of screening samples" },
  screen: { slice: pm, situation: breast, intervention: [], comparatorKind: "none", assay: "Plasma droplet digital PCR or Guardant360 targeted sequencing" },
  a: match(["fulvestrant"], "Extended-dose fulvestrant for ESR1-mutated advanced breast cancer", { ...breast, esr1Mutation: ["mutated"] }),
  b: match(["neratinib"], "Neratinib for HER2-mutated advanced breast cancer, with fulvestrant if oestrogen receptor-positive"),
  bHr: match(["neratinib", "fulvestrant"], "Neratinib plus fulvestrant for HER2-mutated disease", HR_POS),
  c: match(["capivasertib", "fulvestrant"], "Capivasertib plus fulvestrant for oestrogen receptor-positive, AKT1-mutated disease"),
  d: match(["capivasertib"], "Capivasertib alone for oestrogen receptor-negative disease with an AKT1 mutation or disease with a PTEN alteration"),
  ad: { slice: pm, situation: breast, intervention: [], comparatorKind: "none", assay: pairedAssay, regimen: "Mutation-directed treatments in plasmaMATCH cohorts A to D" },
  e: {
    slice: tn, situation: { ...breast, receptorStatus: ["triple-negative"] },
    intervention: ["olaparib", "ceralasertib"], comparatorKind: "none", assay: pairedAssay,
    regimen: "Olaparib plus ceralasertib in plasmaMATCH cohort E",
  },
  nat: { ...endocrine, situation: early },
  nodes: { ...endocrine, situation: { ...early, axillaryNodes: ["1-3", "4-or-more"] } },
  ii: { ...endocrine, situation: { ...early, clinicalStage: ["II"] } },
  iii: { ...endocrine, situation: { ...early, clinicalStage: ["III"] } },
  no: brainGroup(["none"]),
  brain: brainGroup(["stable-treated", "active-untreated", "active-progressing"]),
  active: brainGroup(["active-untreated", "active-progressing"]),
  stable: brainGroup(["stable-treated"]),
  untreated: brainGroup(["active-untreated"]),
  progressing: brainGroup(["active-progressing"]),
} satisfies Record<string, Design>;

const limits = {
  thresholdA: "The cohort fell short of the planned response threshold. Fewer patients were evaluable than the design assumed.",
  thresholdB: "The cohort met its response threshold. Patients with oestrogen receptor-positive disease also received fulvestrant, so the study cannot isolate the contribution of each drug.",
  thresholdC: "The cohort met the response threshold in a small group selected for an AKT1 mutation and oestrogen receptor-positive disease.",
  thresholdD: "The cohort fell short of the response threshold. Eligibility included different alterations in the AKT pathway.",
  progression: "Median follow-up combined all four cohorts. The study censored progression that did not meet RECIST criteria, which may affect the estimate.",
  toxicity: "The safety analysis counted events after treatment began, regardless of whether the study drugs caused them.",
  serious: "These counts refer to patients with a serious reaction. Some patients had more than one reaction.",
  fatal: "The investigators assessed whether deaths were related to treatment. Rare fatal harms are difficult to estimate in small cohorts.",
  stopped: "The denominator includes only patients who stopped treatment. It excludes those still receiving treatment at the cutoff.",
  crude: "This count describes events recorded by the analysis date. Follow-up varied across patients.",
  clonal: "The exploratory comparison excluded patients whose mutation clonality was unknown. The groups were small and the difference was uncertain.",
  dose: "The study did not assign patients to different dose reductions. These counts cannot establish whether reducing the dose affected response.",
  small: "The prespecified subgroup included few patients. Response within it cannot show a difference in treatment benefit by mutation or receptor status.",
  baseline: "Researchers selected the baseline threshold using progression in this dataset. The analysis required paired blood samples and cannot establish which treatment works better.",
  interval: "The printed interval of 2.25% to 8% excludes the reported 9.7% response rate. The interval is left untyped. The study selected the baseline threshold using the same patients.",
  median: "The exploratory comparison used the median change in circulating tumour DNA. Patients needed a second blood sample on treatment, although follow-up began at cohort entry.",
  optimal: "The researchers chose the cut point that best separated progression outcomes in these patients. Assessing it in the same group can exaggerate the association.",
  clear: "This exploratory comparison required samples before treatment and at the next cycle. Grouping patients using a later sample can select those able to remain on treatment.",
  clearE: "Few patients had undetectable circulating tumour DNA. The body and abstract report different P values for response. This extraction follows the body.",
  stage: "The five-year analysis was descriptive. Separate estimates by stage and nodal status cannot establish that benefit differed between groups.",
  secondary: "This secondary outcome was descriptive at five years. It does not establish a survival benefit.",
  endocrine: "These percentages concern aromatase inhibitor use. Patients could stop ribociclib while continuing endocrine therapy.",
  censor: "More patients withdrew consent at randomisation in the control arm. Withdrawal and loss to follow-up affect how long the trial can observe recurrence.",
  mortality: "These are the percentages printed at the five-year analysis. Follow-up varied and the report describes overall survival as still maturing.",
  newCancer: "This follow-up tracked new primary cancers and deaths. It did not reassess all adverse events from the treatment period.",
  response: "Independent reviewers assessed confirmed responses. Overall response includes disease outside the brain and cannot establish longer survival.",
  immature: "Overall survival was immature. The one-year estimate cannot establish the longer-term chance of survival.",
  safety: "The safety set included all patients who received at least one dose. Several adverse events could affect the same patient.",
  discontinue: "The safety analysis counted adverse events that led to discontinuation. The separate account of primary reasons for stopping used a narrower definition.",
  ild: "Investigators reported lung inflammation without independent adjudication. Some patients with brain metastases also had an opportunistic infection.",
  heart: "The reported fall in the amount of blood the heart pumps does not by itself establish symptomatic heart failure.",
  posthoc: "This post hoc analysis selected patients by baseline disease characteristics. The trial did not plan a comparison between these groups.",
  second: "The median time to a second progression or death was still unknown. Subsequent treatment could affect this outcome.",
  intracranial: "Only patients with measurable brain lesions contributed to this response rate. A response in the brain does not measure control outside the brain.",
  newDeaths: "These counts cover the additional follow-up since the preceding analysis. They exclude deaths already reported at that time.",
  sequencing: "This analysis included patients with sequencing results. Many detected mutations did not qualify a patient for treatment.",
  screening: "A qualifying mutation was only one requirement. Clinical eligibility and whether a cohort was open also determined enrolment.",
};

const rows: [string, keyof typeof designs, Endpoint, string, keyof typeof limits][] = [
  ["p46-match-a-orr", "a", "objective-response", "In plasmaMATCH cohort A, 6 of 74 evaluable patients had a confirmed response.", "thresholdA"],
  ["p46-match-a-pfs", "a", "progression-free-survival", "In plasmaMATCH cohort A, median progression-free survival was 2.2 months from cohort entry.", "progression"],
  ["p46-match-a-ggt", "a", "adverse-event", "In plasmaMATCH cohort A, 13 of 80 treated patients had grade 3 or 4 increased gamma-glutamyltransferase.", "toxicity"],
  ["p46-match-a-serious", "a", "adverse-event", "In plasmaMATCH cohort A, 1 of 80 treated patients had a serious adverse reaction.", "serious"],
  ["p46-match-a-fatal", "a", "adverse-event", "In plasmaMATCH cohort A, no treatment-related deaths were reported among 80 treated patients.", "fatal"],
  ["p46-match-a-stop", "a", "treatment-discontinuation", "In plasmaMATCH cohort A, 72 of 76 patients who stopped treatment did so because their disease progressed.", "stopped"],
  ["p46-match-a-death", "a", "overall-survival", "In plasmaMATCH cohort A, 41 of 84 participants had died by the analysis date.", "crude"],
  ["p46-match-a-clonality", "a", "objective-response", "In plasmaMATCH cohort A, 5 of 41 patients with clonally dominant mutations and none of 27 with subclonal mutations responded.", "clonal"],
  ["p46-match-b-orr", "b", "objective-response", "In plasmaMATCH cohort B, 5 of 20 evaluable patients had a confirmed response.", "thresholdB"],
  ["p46-match-b-pfs", "b", "progression-free-survival", "In plasmaMATCH cohort B, median progression-free survival was 5.4 months from cohort entry.", "progression"],
  ["p46-match-b-diarrhoea", "b", "adverse-event", "In plasmaMATCH cohort B, 4 of 20 treated patients had grade 3 or 4 diarrhoea.", "toxicity"],
  ["p46-match-b-hypertension", "b", "adverse-event", "In plasmaMATCH cohort B, 3 of 20 treated patients had grade 3 or 4 hypertension.", "toxicity"],
  ["p46-match-b-serious", "b", "adverse-event", "In plasmaMATCH cohort B, 3 of 20 treated patients had a serious adverse reaction.", "serious"],
  ["p46-match-b-fatal", "b", "adverse-event", "In plasmaMATCH cohort B, no treatment-related deaths were reported among 20 treated patients.", "fatal"],
  ["p46-match-b-stop", "b", "treatment-discontinuation", "In plasmaMATCH cohort B, 16 of 17 patients who stopped treatment did so because their disease progressed.", "stopped"],
  ["p46-match-b-death", "b", "overall-survival", "In plasmaMATCH cohort B, 13 of 21 participants had died by the analysis date.", "crude"],
  ["p46-match-b-reduce", "b", "treatment-received", "In plasmaMATCH cohort B, 6 of 20 treated patients had their dose of neratinib reduced.", "dose"],
  ["p46-match-b-subset", "bHr", "objective-response", "In plasmaMATCH cohort B, 4 of 17 patients with hormone receptor-positive, HER2-negative disease responded to neratinib plus fulvestrant.", "small"],
  ["p46-match-c-orr", "c", "objective-response", "In plasmaMATCH cohort C, 4 of 18 evaluable patients had a confirmed response.", "thresholdC"],
  ["p46-match-c-pfs", "c", "progression-free-survival", "In plasmaMATCH cohort C, median progression-free survival was 10.2 months from cohort entry.", "progression"],
  ["p46-match-c-fatigue", "c", "adverse-event", "In plasmaMATCH cohort C, 4 of 18 treated patients had grade 3 or 4 fatigue.", "toxicity"],
  ["p46-match-c-rash", "c", "adverse-event", "In plasmaMATCH cohort C, 3 of 18 treated patients had grade 3 or 4 rash.", "toxicity"],
  ["p46-match-c-diarrhoea", "c", "adverse-event", "In plasmaMATCH cohort C, 2 of 18 treated patients had grade 3 or 4 diarrhoea.", "toxicity"],
  ["p46-match-c-hyperglycaemia", "c", "adverse-event", "In plasmaMATCH cohort C, 2 of 18 treated patients had grade 3 or 4 hyperglycaemia.", "toxicity"],
  ["p46-match-c-serious", "c", "adverse-event", "In plasmaMATCH cohort C, 4 of 18 treated patients had a serious adverse reaction.", "serious"],
  ["p46-match-c-fatal", "c", "adverse-event", "In plasmaMATCH cohort C, one of 18 treated patients died from treatment-related grade 4 breathlessness.", "fatal"],
  ["p46-match-c-stop", "c", "treatment-discontinuation", "In plasmaMATCH cohort C, 11 of 14 patients who stopped treatment did so because their disease progressed.", "stopped"],
  ["p46-match-c-reduce", "c", "treatment-received", "In plasmaMATCH cohort C, 7 of 18 treated patients had their dose of capivasertib reduced.", "dose"],
  ["p46-match-d-orr", "d", "objective-response", "In plasmaMATCH cohort D, 2 of 19 evaluable patients had a confirmed response.", "thresholdD"],
  ["p46-match-d-pfs", "d", "progression-free-survival", "In plasmaMATCH cohort D, median progression-free survival was 3.4 months from cohort entry.", "progression"],
  ["p46-match-d-rash", "d", "adverse-event", "In plasmaMATCH cohort D, 5 of 19 treated patients had grade 3 or 4 rash.", "toxicity"],
  ["p46-match-d-hypertension", "d", "adverse-event", "In plasmaMATCH cohort D, 2 of 19 treated patients had grade 3 or 4 hypertension.", "toxicity"],
  ["p46-match-d-transaminase", "d", "adverse-event", "In plasmaMATCH cohort D, 2 of 19 treated patients had grade 3 or 4 raised aminotransferase.", "toxicity"],
  ["p46-match-d-ggt", "d", "adverse-event", "In plasmaMATCH cohort D, 2 of 19 treated patients had grade 3 or 4 raised gamma-glutamyltransferase.", "toxicity"],
  ["p46-match-d-vomiting", "d", "adverse-event", "In plasmaMATCH cohort D, 2 of 19 treated patients had grade 3 or 4 vomiting.", "toxicity"],
  ["p46-match-d-serious", "d", "adverse-event", "In plasmaMATCH cohort D, 3 of 19 treated patients had a serious adverse reaction.", "serious"],
  ["p46-match-d-fatal", "d", "adverse-event", "In plasmaMATCH cohort D, no treatment-related deaths were reported among 19 treated patients.", "fatal"],
  ["p46-match-d-stop", "d", "treatment-discontinuation", "In plasmaMATCH cohort D, 15 of 17 patients who stopped treatment did so because their disease progressed.", "stopped"],
  ["p46-match-d-reduce", "d", "treatment-received", "In plasmaMATCH cohort D, 5 of 19 treated patients had their dose of capivasertib reduced.", "dose"],
  ["p46-match-d-subset", "d", "objective-response", "In plasmaMATCH cohort D, 2 of 6 patients with an AKT1 mutation responded to capivasertib.", "small"],
  ["p46-dna-ad-baseline-pfs", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, median progression-free survival was 3.9 and 3.4 months for baseline ctDNA at or below 22.375% versus above 22.375%.", "baseline"],
  ["p46-dna-ad-baseline-hr", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, the hazard ratio for progression or death was 0.6 for baseline ctDNA at or below 22.375% versus above 22.375%.", "baseline"],
  ["p46-dna-ad-baseline-orr", "ad", "objective-response", "In plasmaMATCH cohorts A to D, response rates were 15.2% and 5.7% for baseline ctDNA at or below 22.375% versus above 22.375%.", "baseline"],
  ["p46-dna-ad-baseline-or", "ad", "objective-response", "In plasmaMATCH cohorts A to D, the odds ratio for response was 2.96 for baseline ctDNA at or below 22.375% versus above 22.375%.", "baseline"],
  ["p46-dna-e-baseline-pfs", "e", "progression-free-survival", "In plasmaMATCH cohort E, median progression-free survival was 10.2 and 4.4 months for baseline ctDNA at or below 6.81% versus above 6.81%.", "baseline"],
  ["p46-dna-e-baseline-hr", "e", "progression-free-survival", "In plasmaMATCH cohort E, the hazard ratio for progression or death was 0.33 for baseline ctDNA at or below 6.81% versus above 6.81%.", "baseline"],
  ["p46-dna-e-baseline-orr", "e", "objective-response", "In plasmaMATCH cohort E, response rates were 40% and 9.7% for baseline ctDNA at or below 6.81% versus above 6.81%.", "interval"],
  ["p46-dna-e-baseline-or", "e", "objective-response", "In plasmaMATCH cohort E, the odds ratio for response was 6.22 for baseline ctDNA at or below 6.81% versus above 6.81%.", "interval"],
  ["p46-dna-ad-median-pfs", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, median progression-free survival was 5.3 and 2.2 months for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-ad-median-hr", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, the hazard ratio for progression or death was 0.47 for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-ad-median-orr", "ad", "objective-response", "In plasmaMATCH cohorts A to D, response rates were 20.7% and 4.6% for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-ad-median-or", "ad", "objective-response", "In plasmaMATCH cohorts A to D, the odds ratio for response was 7.04 for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-e-median-pfs", "e", "progression-free-survival", "In plasmaMATCH cohort E, median progression-free survival was 5.5 and 4.3 months for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-e-median-hr", "e", "progression-free-survival", "In plasmaMATCH cohort E, the hazard ratio for progression or death was 1.02 for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-e-median-orr", "e", "objective-response", "In plasmaMATCH cohort E, response rates were 30.8% and 12% for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-e-median-or", "e", "objective-response", "In plasmaMATCH cohort E, the odds ratio for response was 3.26 for lower versus higher circulating DNA ratio at the median cut point.", "median"],
  ["p46-dna-ad-optimal-pfs", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, median progression-free survival was 7.3 and 2.3 months for suppressed versus unsuppressed ctDNA at the study-selected ratio cut point.", "optimal"],
  ["p46-dna-ad-optimal-hr", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, the hazard ratio for progression or death was 0.29 for suppressed versus unsuppressed ctDNA at the study-selected ratio cut point.", "optimal"],
  ["p46-dna-ad-optimal-orr", "ad", "objective-response", "In plasmaMATCH cohorts A to D, response rates were 28% and 4% for suppressed versus unsuppressed ctDNA at the study-selected ratio cut point.", "optimal"],
  ["p46-dna-ad-optimal-or", "ad", "objective-response", "In plasmaMATCH cohorts A to D, the odds ratio for response was 9.43 for suppressed versus unsuppressed ctDNA at the study-selected ratio cut point.", "optimal"],
  ["p46-dna-ad-clear-pfs", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, median progression-free survival was 10.6 and 3.5 months for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-ad-clear-hr", "ad", "progression-free-survival", "In plasmaMATCH cohorts A to D, the hazard ratio for progression or death was 0.23 for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-ad-clear-orr", "ad", "objective-response", "In plasmaMATCH cohorts A to D, response rates were 46.2% and 7.9% for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-ad-clear-or", "ad", "objective-response", "In plasmaMATCH cohorts A to D, the odds ratio for response was 9.96 for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-e-clear-pfs", "e", "progression-free-survival", "In plasmaMATCH cohort E, median progression-free survival was 12 and 4.3 months for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-e-clear-hr", "e", "progression-free-survival", "In plasmaMATCH cohort E, the hazard ratio for progression or death was 0.25 for undetectable versus detectable ctDNA at the start of cycle two.", "clear"],
  ["p46-dna-e-clear-orr", "e", "objective-response", "In plasmaMATCH cohort E, response rates were 85.7% and 11.4% for undetectable versus detectable ctDNA at the start of cycle two.", "clearE"],
  ["p46-dna-e-clear-or", "e", "objective-response", "In plasmaMATCH cohort E, the odds ratio for response was 46.8 for undetectable versus detectable ctDNA at the start of cycle two.", "clearE"],
  ["p46-nat-nodes", "nodes", "invasive-disease-free-survival", "At the five-year NATALEE analysis, the hazard ratio for invasive disease-free survival with added ribociclib was 0.737 in the N1 to N3 subgroup.", "stage"],
  ["p46-nat-ii", "ii", "invasive-disease-free-survival", "At the five-year NATALEE analysis, the hazard ratio for invasive disease-free survival with added ribociclib was 0.66 in the Stage II subgroup.", "stage"],
  ["p46-nat-iii", "iii", "invasive-disease-free-survival", "At the five-year NATALEE analysis, the hazard ratio for invasive disease-free survival with added ribociclib was 0.73 in the Stage III subgroup.", "stage"],
  ["p46-nat-ddfs", "nat", "distant-disease-free-survival", "At the five-year NATALEE analysis, the hazard ratio for distant disease-free survival with added ribociclib was 0.709.", "secondary"],
  ["p46-nat-rfs", "nat", "recurrence-free-survival", "At the five-year NATALEE analysis, the hazard ratio for recurrence-free survival with added ribociclib was 0.7.", "secondary"],
  ["p46-nat-complete", "nat", "treatment-received", "In NATALEE, 36.5% with ribociclib plus an aromatase inhibitor and 34.4% with an aromatase inhibitor alone completed five years of aromatase inhibitor treatment.", "endocrine"],
  ["p46-nat-ongoing", "nat", "treatment-received", "In NATALEE, 27.1% with ribociclib plus an aromatase inhibitor and 23.7% with an aromatase inhibitor alone were still taking an aromatase inhibitor.", "endocrine"],
  ["p46-nat-stop", "nat", "treatment-discontinuation", "In NATALEE, 35.5% with ribociclib plus an aromatase inhibitor and 37.6% with an aromatase inhibitor alone stopped their aromatase inhibitor.", "endocrine"],
  ["p46-nat-events", "nat", "invasive-disease-free-survival", "In NATALEE, 12.4% with ribociclib plus an aromatase inhibitor and 15.9% with an aromatase inhibitor alone had an invasive disease-free survival event.", "censor"],
  ["p46-nat-censored", "nat", "invasive-disease-free-survival", "In NATALEE, 13.3% with ribociclib plus an aromatase inhibitor and 17.3% with an aromatase inhibitor alone were censored following withdrawal of consent or loss to follow-up.", "censor"],
  ["p46-nat-withdraw", "nat", "invasive-disease-free-survival", "In NATALEE, 3.3% with ribociclib plus an aromatase inhibitor and 7.9% with an aromatase inhibitor alone withdrew consent at randomisation.", "censor"],
  ["p46-nat-death", "nat", "overall-survival", "In NATALEE, 5.4% with ribociclib plus an aromatase inhibitor and 6.7% with an aromatase inhibitor alone had died by the data cutoff.", "mortality"],
  ["p46-nat-bc-death", "nat", "breast-cancer-mortality", "In NATALEE, 4% with ribociclib plus an aromatase inhibitor and 5.4% with an aromatase inhibitor alone had died from breast cancer.", "mortality"],
  ["p46-nat-malignancy", "nat", "adverse-event", "In NATALEE, 2.7% with ribociclib plus an aromatase inhibitor and 3% with an aromatase inhibitor alone developed another primary cancer.", "newCancer"],
  ["p46-db-brain-orr", "brain", "objective-response", "In DESTINY-Breast12 patients with brain metastases at entry, 51.7% had a confirmed response to trastuzumab deruxtecan.", "response"],
  ["p46-db-brain-cr", "brain", "complete-response", "In DESTINY-Breast12 patients with brain metastases at entry, 11 of 263 had a complete response.", "response"],
  ["p46-db-brain-os", "brain", "overall-survival", "In DESTINY-Breast12 patients with brain metastases at entry, estimated survival at 12 months was 90.3%.", "immature"],
  ["p46-db-brain-severe", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 134 of 263 had an adverse event of grade 3 or higher.", "safety"],
  ["p46-db-brain-neutropenia", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 43 of 263 had grade 3 or higher neutropenia.", "safety"],
  ["p46-db-brain-fatigue", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 23 of 263 had grade 3 or higher fatigue.", "safety"],
  ["p46-db-brain-anaemia", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 19 of 263 had grade 3 or higher anaemia.", "safety"],
  ["p46-db-brain-stop", "brain", "treatment-discontinuation", "In DESTINY-Breast12 patients with brain metastases at entry, 40 of 263 stopped treatment because of an adverse event.", "discontinue"],
  ["p46-db-brain-lung-stop", "brain", "treatment-discontinuation", "In DESTINY-Breast12 patients with brain metastases at entry, 27 of 263 stopped treatment because of interstitial lung disease or pneumonitis.", "discontinue"],
  ["p46-db-brain-fatal", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 6 of 263 had grade 5 interstitial lung disease or pneumonitis.", "ild"],
  ["p46-db-brain-heart", "brain", "adverse-event", "In DESTINY-Breast12 patients with brain metastases at entry, 31 of 263 had a decrease in left ventricular ejection fraction.", "heart"],
  ["p46-db-brain-pfs", "brain", "progression-free-survival", "In DESTINY-Breast12 patients with brain metastases at entry, median progression-free survival was 17.3 months.", "posthoc"],
  ["p46-db-brain-pfs2", "brain", "progression-free-survival", "In DESTINY-Breast12 patients with brain metastases at entry, an estimated 83.1% were alive without a second progression at 12 months.", "second"],
  ["p46-db-brain-cns", "brain", "progression-free-survival", "In DESTINY-Breast12 patients with brain metastases at entry, 101 of 263 had progression in the central nervous system.", "crude"],
  ["p46-db-no-orr", "no", "objective-response", "In DESTINY-Breast12 patients without brain metastases at entry, 62.7% had a confirmed response to trastuzumab deruxtecan.", "response"],
  ["p46-db-no-cr", "no", "complete-response", "In DESTINY-Breast12 patients without brain metastases at entry, 23 of 241 had a complete response.", "response"],
  ["p46-db-no-os", "no", "overall-survival", "In DESTINY-Breast12 patients without brain metastases at entry, estimated survival at 12 months was 90.6%.", "immature"],
  ["p46-db-no-severe", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 118 of 241 had an adverse event of grade 3 or higher.", "safety"],
  ["p46-db-no-neutropenia", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 44 of 241 had grade 3 or higher neutropenia.", "safety"],
  ["p46-db-no-fatigue", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 24 of 241 had grade 3 or higher fatigue.", "safety"],
  ["p46-db-no-anaemia", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 12 of 241 had grade 3 or higher anaemia.", "safety"],
  ["p46-db-no-stop", "no", "treatment-discontinuation", "In DESTINY-Breast12 patients without brain metastases at entry, 23 of 241 stopped treatment because of an adverse event.", "discontinue"],
  ["p46-db-no-lung-stop", "no", "treatment-discontinuation", "In DESTINY-Breast12 patients without brain metastases at entry, 13 of 241 stopped treatment because of interstitial lung disease or pneumonitis.", "discontinue"],
  ["p46-db-no-fatal", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 3 of 241 had grade 5 interstitial lung disease or pneumonitis.", "ild"],
  ["p46-db-no-heart", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, 26 of 241 had a decrease in left ventricular ejection fraction.", "heart"],
  ["p46-db-no-ild", "no", "adverse-event", "In DESTINY-Breast12 patients without brain metastases at entry, investigators reported interstitial lung disease or pneumonitis in 31 of 241 patients.", "ild"],
  ["p46-db-brain-measurable", "brain", "objective-response", "Among DESTINY-Breast12 patients with baseline brain metastases and measurable disease, 64.1% had a confirmed response.", "posthoc"],
  ["p46-db-brain-cns-orr", "brain", "objective-response", "In DESTINY-Breast12, 71.7% of patients with measurable baseline brain metastases had a confirmed intracranial response.", "intracranial"],
  ["p46-db-stable-measurable", "stable", "objective-response", "Among DESTINY-Breast12 patients with stable brain metastases and measurable disease, 67% had a confirmed response.", "posthoc"],
  ["p46-db-stable-cns-orr", "stable", "objective-response", "In DESTINY-Breast12, 79.2% of patients with measurable stable brain metastases had a confirmed intracranial response.", "intracranial"],
  ["p46-db-stable-orr", "stable", "objective-response", "In DESTINY-Breast12, 49.7% of patients with stable brain metastases had a confirmed overall response.", "response"],
  ["p46-db-active-measurable", "active", "objective-response", "Among DESTINY-Breast12 patients with active brain metastases and measurable disease, 60.7% had a confirmed response.", "posthoc"],
  ["p46-db-active-cns-orr", "active", "objective-response", "In DESTINY-Breast12, 62.3% of patients with measurable active brain metastases had a confirmed intracranial response.", "intracranial"],
  ["p46-db-active-orr", "active", "objective-response", "In DESTINY-Breast12, 54.7% of patients with active brain metastases had a confirmed overall response.", "response"],
  ["p46-db-no-measurable", "no", "objective-response", "Among DESTINY-Breast12 patients without brain metastases and measurable disease, 68.4% had a confirmed response.", "posthoc"],
  ["p46-db-untreated-cns", "untreated", "objective-response", "In DESTINY-Breast12, 19 of 23 patients with measurable untreated brain metastases had a confirmed intracranial response.", "posthoc"],
  ["p46-db-untreated-pfs", "untreated", "progression-free-survival", "In DESTINY-Breast12, estimated progression-free survival at 12 months was 47% for patients with untreated brain metastases.", "posthoc"],
  ["p46-db-progressing-cns", "progressing", "objective-response", "In DESTINY-Breast12, 19 of 38 patients with measurable previously treated and progressing brain metastases had a confirmed intracranial response.", "posthoc"],
  ["p46-db-progressing-pfs", "progressing", "progression-free-survival", "In DESTINY-Breast12, estimated progression-free survival at 12 months was 66.7% for patients with previously treated and progressing brain metastases.", "posthoc"],
  ["p46-match-b-first", "b", "objective-response", "In plasmaMATCH cohort B, 4 of the first 16 evaluable patients responded.", "thresholdB"],
  ["p46-match-c-first", "c", "objective-response", "In plasmaMATCH cohort C, 3 of the first 16 evaluable patients responded.", "thresholdC"],
  ["p46-match-d-first", "d", "objective-response", "In plasmaMATCH cohort D, 2 of the first 16 evaluable patients responded.", "thresholdD"],
  ["p46-nat-consistency-nodes", "nat", "invasive-disease-free-survival", "The NATALEE authors reported that estimates for invasive disease-free survival favoured adding ribociclib across groups defined by nodal status.", "stage"],
  ["p46-nat-consistency-stage", "nat", "invasive-disease-free-survival", "The NATALEE authors reported that estimates for invasive disease-free survival favoured adding ribociclib across groups defined by anatomical stage.", "stage"],
  ["p46-nat-new-deaths", "nat", "adverse-event", "NATALEE recorded 3 new deaths from adverse events with added ribociclib and 2 with an aromatase inhibitor alone, all considered unrelated to treatment.", "newDeaths"],
  ["p46-match-sequenced", "seq", "ctdna-detection", "In plasmaMATCH, targeted sequencing detected a somatic mutation in 743 of 800 patients with results.", "sequencing"],
  ["p46-match-targetable", "screen", "ctdna-detection", "Of 1034 patients with plasmaMATCH blood test results, 357 had a mutation that could qualify them for a treatment cohort.", "screening"],
];

const results = new Map(["32919527", "41159912", "41320342", "39271844"]
  .flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p46-") ? [[r.id, r] as const] : []));

for (const [result, design, endpoint, statement, key] of rows) {
  const r = results.get(result);
  if (!r || !("endpointType" in r)) throw new Error("Missing Pool 46 result " + result);
  const { slice, situation, comparatorKind, ...treatment }: Design = designs[design];
  const uncontrolled = comparatorKind === "none";
  const marker = r.groupBasis === "measured-characteristic";
  const safety = r.endpointType === "safety";
  const effect = !uncontrolled && (r.kind === "relative-effect" || r.kind === "effect-modification-claim");
  const claim = result + "-claim";
  const limit = limits[key];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;

  slice.bindings.push({ result, population: situation, endpoint, comparatorKind, ...treatment });
  slice.claims.push({
    id: claim, statement, situation, ...treatment, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: marker ? "prognosis" : safety ? "safety" : effect ? "effect" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: marker ? "prognostic-association" : uncontrolled ? "single-arm"
        : !effect ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  slice.defeaters.push({
    id: result + (uncontrolled ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    kind: "undercutting", status: uncontrolled ? "open" : "residual",
    statement: uncontrolled ? "There was no concurrent control group. " + limit : limit,
  });
  if (effect) {
    slice.defeaters.push({
      id: result + "-survival", target: { claim }, basis: { result }, kind: "undermining", status: "open",
      statement: "This outcome alone cannot establish whether ribociclib prolongs life.",
    });
  }
}

const additions: Record<string, SliceAddition> = {
  "metastatic-hrpos": pm,
  "metastatic-tnbc": tn,
  "hr-positive-cdk46": nat,
  "metastatic-her2": db,
};

export function appendPool46(name: string, slice: SliceAddition) {
  const extra = additions[name];
  if (!extra) return;
  slice.cohorts.push(...extra.cohorts);
  slice.bindings.push(...extra.bindings);
  slice.claims.push(...extra.claims);
  slice.defeaters.push(...extra.defeaters);
}
