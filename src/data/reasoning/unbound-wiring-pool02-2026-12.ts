import type { ClaimInput, Cohort, Endpoint, EvidenceLine, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { bindings as breastBindings } from "./tnbc-residual/bindings";
import { CARD, DE_NOVO, MCRPC, MHSPC, PROSTATE, PSMA_AFTER_TAXANE, PSMA_BEFORE_TAXANE, THERAP } from "./metastatic-prostate/situations";
import { METASTATIC_TNBC as mtn } from "./tnbc-residual/situations";
import { response, withHrd } from "./ovarian-maintenance/situations";

// Reports on the original PaperResults only. No decision options or model inputs.
export const pool02Unbound: Record<string, SliceAddition> = {};
function additions(name: string): SliceAddition {
  return pool02Unbound[name] ??= { bindings: [], claims: [], cohorts: [], defeaters: [] };
}

type Notes = EvidenceLine["applicability"];
type Arm = NonNullable<ResultBindingInput["intervention"]>;
const readings = {
  comparison: ["effect", "randomized-comparison"],
  subgroup: ["effect", "randomized-subgroup"],
  modifier: ["effect", "randomized-subgroup"],
  observed: ["effect", "observational-comparison"],
  association: ["prognosis", "prognostic-association"],
  description: ["rate", "rate-description"],
  single: ["rate", "single-arm"],
  withinArm: ["prognosis", "prognostic-association"],
} satisfies Record<string, [ClaimInput["kind"], EvidenceLine["inference"]]>;
type Reading = keyof typeof readings;

function report(slice: SliceAddition, binding: ResultBindingInput, reading: Reading,
  statement: string, limit: string, applicability: Notes = {}) {
  const { result, endpoint, population, intervention, comparator, regimen, assay } = binding;
  const [kind, inference] = readings[reading];
  const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
  const uncontrolled = reading === "single" || reading === "withinArm";
  const id = "report-" + result;
  // A pooled result is relevant to the first branch's slice only as pooled
  // evidence. Keep all participating cancers and explicitly state the gap.
  const situation = Array.isArray(population) ? population[0] : population;
  slice.claims.push({
    id, statement, kind: safety ? "safety" : kind, situation, outcome: { endpoint },
    intervention, comparator, regimen, assay,
    evidence: [{ result, direction: "supports", inference, applicability }],
  });
  slice.defeaters.push({
    id: id + (uncontrolled ? "-no-control" : "-limit"), kind: "undercutting",
    target: { claim: id }, basis: { result }, status: uncontrolled ? "open" : "residual",
    statement: uncontrolled && limit !== noControl ? limit + " " + noControl : limit,
  });
}

function study(name: string, population: Situation, intervention: Arm, comparator: Arm,
  comparatorKind: ResultBindingInput["comparatorKind"], cohorts: Cohort[]) {
  const slice = additions(name);
  slice.cohorts.push(...cohorts);
  return (result: string, endpoint: Endpoint, reading: Reading, statement: string, limit: string,
    notes: Notes = {}, override: Partial<Omit<ResultBindingInput, "result" | "endpoint">> = {}) => {
    const binding = { result, endpoint, population, intervention, comparator, comparatorKind, ...override };
    slice.bindings.push(binding);
    report(slice, binding, reading, statement, limit, notes);
  };
}

const strategy = (id: string) => ({ kind: "strategy" as const, id });
const observation = (id: string) => ({ kind: "observation" as const, id });
const radiation = (id: string) => ({ kind: "radiotherapy" as const, id });
const procedure = (id: string) => ({ kind: "procedure" as const, id });
const breast: Situation = { cancer: "breast-cancer" };
const breastNeo: Situation = { ...breast, phase: ["neoadjuvant"] };
const tn: Situation = { ...breast, receptorStatus: ["triple-negative"] };
const neo: Situation = { ...tn, phase: ["neoadjuvant"] };
const crc: Situation = { cancer: "colorectal" };
const colon: Situation = { ...crc, primarySite: ["colon"] };
const rect: Situation = { ...crc, primarySite: ["rectum"] };
const mcrc: Situation = { ...crc, phase: ["metastatic-first-line", "metastatic-later-line"] };
const lung: Situation = { cancer: "nsclc" };
const small: Situation = { cancer: "extensive-stage-sclc" };
const ovarian: Situation = { cancer: "ovarian" };
const maintenance = withHrd(response);
const pancreas: Situation = { cancer: "pancreatic" };
const melanoma: Situation = { cancer: "melanoma" };
const dlbcl: Situation = { cancer: "dlbcl" };
const cll: Situation = { cancer: "cll" };

const imprecise = { imprecise: "The confidence interval includes no difference." };
const exploratory = { analysis: "The analysis was exploratory or post hoc." };
const subgroup = { subgroup: "Prespecification of this subgroup is not established by the result." };
const interim = { immature: "Follow-up was incomplete at this analysis." };
const confounding = "Treatment was not randomly assigned. Differences between patients may explain the association.";
const uncertain = "An inconclusive comparison does not establish equivalence.";
const interaction = "A test that finds no clear interaction cannot rule out a difference between subgroups.";
const marker = "This association cannot tell us whether choosing treatment by the marker improves outcomes.";
const treated = "Events in the safety population may also reflect underlying disease or other treatment.";
const responseLimit = "Response at surgery does not establish whether the treatment prevents recurrence.";
const surrogate = "This endpoint alone cannot show whether people live longer.";
const posthoc = "This post hoc selection limits how far the result can be applied to the full trial population.";
const invitation = "The comparison measures the effect of an invitation, including people who did not attend.";
const landmark = "Grouping patients by response during treatment loses the protection of randomisation.";
const immune = "The immune response was measured after vaccination. The groups may differ in underlying risk.";
const pooled = "This study includes multiple cancers. The pooled estimate cannot be applied to any one cancer in isolation.";
const companion = "The landmark and time-to-event analyses follow the same patients and do not independently confirm each other.";
const subset = "A result within the subgroup does not establish that the benefit differs by receptor status.";
const noControl = "Without a control group, this observation cannot establish a treatment effect.";

// PMID 42545411
{
  const add = study("breast-surgery", breast, [observation("younger-age")], [observation("older-age")], "active", [
    { id: "ispy-surgery-tx-cohort", description: "Patients with clinical or molecular high-risk stage II to III breast cancer in the I-SPY2 trial", trial: "i-spy-2", containedIn: "ispy2-trial" },
  ]);
  add("ispy-surgery-tx", "treatment-received", "description",
    "Breast-conserving surgery was less common in the younger group after neoadjuvant treatment in the high-risk breast cancer cohort.",
    "Surgery was not assigned by age and patient preferences may differ.");
}

// PMID 40152443
{
  const add = study("breast-surgery", breast, [radiation("radiation-without-breast-surgery")], [], "none", [
    { id: "biopsy-omission-ibtr-cohort", description: "Patients with breast pCR on biopsy who did not have breast surgery", trial: "nct02945579" },
  ]);
  add("biopsy-omission-ibtr", "ipsilateral-breast-tumour-recurrence", "single",
    "No same-breast recurrences were observed during follow-up among selected biopsy complete responders who omitted surgery.",
    "The small selected cohort cannot exclude later recurrence or establish equivalence to surgery.");
  add("biopsy-omission-os", "overall-survival", "single",
    "All patients in the biopsy complete response cohort that omitted breast surgery were alive at the reported landmark.",
    "Selection for complete response limits application to other patients.");
}

// PMID 39466024
{
  const add = study("cll-treatment", cll, [strategy("ror1-car-t")], [], "none", [
    { id: "ror-basket-orr-cohort", description: "Patients with relapsed or refractory ROR1-positive chronic lymphocytic leukaemia (cohort A)", trial: "nct02706392", containedIn: "ror-basket-ae-cohort" },
    { id: "ror-basket-ae-cohort", description: "Patients receiving ROR1 CAR-T cells: CLL (cohort A) and TNBC or NSCLC (cohort B)", trial: "nct02706392" },
  ]);
  add("ror-basket-orr", "objective-response", "single",
    "Partial responses were observed in the small chronic lymphocytic leukaemia cohort after CAR T cell infusion.",
    "The small group cannot determine how frequently a response would occur in broader practice.");
  add("ror-basket-ae", "adverse-event", "single",
    "Severe cytokine release syndrome occurred in both the leukaemia and solid tumour cohorts after CAR T cell infusion.",
    pooled, { cancer: pooled }, { population: [cll, mtn, lung] });
}

// PMID 31337882
{
  const add = study("colon-adjuvant", colon, [observation("lynch-surveillance")], [], "none", [
    { id: "lynch-colon-os-cohort", description: "Carriers of path_MLH1, path_MSH2 or path_MSH6 with a cancer diagnosed after surveillance began and before age 65" },
  ]);
  add("lynch-colon-os", "overall-survival", "single",
    "Most carriers in the Lynch syndrome database were alive a decade after a colon cancer diagnosis during surveillance.",
    "Without an unscreened comparison this cannot establish the effect of surveillance.");
}

// PMID 41237309
{
  const add = study("colon-adjuvant", crc, [observation("genetically-predicted-height")], [], "none", [
    { id: "height-crc-dss-cohort", description: "People of European ancestry diagnosed with invasive colorectal cancer in 15 GECCO and CCFR studies" },
  ]);
  add("height-crc-dss", "disease-specific-survival", "association",
    "The genetic analysis found no clear association of height with colorectal cancer mortality.",
    "The analysis relies on assumptions about the genetic instruments and was restricted to people of European ancestry.");
}

// PMID 28236467
{
  const add = study("colon-adjuvant", crc, [strategy("sigmoidoscopy-invitation")], [], "observation", [
    { id: "uk-flexible-scope-dss-cohort", description: "UK Flexible Sigmoidoscopy Screening Trial analytical cohort: adults aged 55 to 64 who had said they were interested in screening (n=170,034)" },
  ]);
  add("uk-flexible-scope-dss", "disease-specific-survival", "comparison",
    "Colorectal cancer mortality was lower among people invited to flexible sigmoidoscopy than among controls.",
    invitation);
  add("uk-flexible-scope-os", "overall-survival", "comparison",
    "The UK sigmoidoscopy trial found no clear difference in all-cause mortality by screening invitation.",
    invitation, imprecise);
  add("uk-flexible-scope-os-interaction", "overall-survival", "subgroup",
    "The UK trial found no clear evidence that the effect of invitation on all-cause mortality differed by sex.",
    interaction);
}

// PMID 41115454
{
  const add = study("colon-adjuvant", colon, ["nivolumab", "ipilimumab"], [], "none", [
    { id: "proficient-colon-pcr-cohort", description: "30 of the efficacy-analysis patients who underwent surgery", containedIn: "proficient-colon-os-cohort" },
    { id: "proficient-colon-os-cohort", description: "31 patients with mismatch repair-proficient colon cancer in the efficacy and translational analyses" },
    { id: "proficient-colon-stop-cohort", description: "Neoadjuvant immunotherapy in mismatch-repair-proficient colon cancers — The 16 patients randomised to celecoxib" },
  ]);
  add("proficient-colon-pcr", "pathologic-complete-response", "single",
    "Some patients with mismatch repair-proficient colon cancer had no residual viable tumour at surgery after nivolumab and ipilimumab with or without celecoxib.",
    "Only patients who underwent surgery could have this response assessed.");
  add("proficient-colon-os", "overall-survival", "single",
    "Median overall survival had not been reached in the mismatch repair-proficient colon cancer cohort.",
    "A median that has not been reached cannot establish the eventual duration of survival.");
  add("proficient-colon-stop", "treatment-discontinuation", "single",
    "Some patients assigned celecoxib stopped it because of toxicity.",
    "This describes only the group given celecoxib.", {}, { intervention: ["nivolumab", "ipilimumab", "celecoxib"], comparator: [], comparatorKind: "none" });
}

// PMID 40301653
{
  const add = study("colon-adjuvant", colon, [observation("clonal-variants")], [observation("subclonal-variants")], "active", [
    { id: "plasma-clonality-dna-cohort", description: "Whole-exome plasma sequencing without tumor tissue for residual disease detection and relapse biology in colon cancer — Discovery cohort (Spain)" },
  ]);
  add("plasma-clonality-dna", "ctdna-detection", "description",
    "In the colon cancer discovery cohort, plasma sequencing detected a larger share of clonal than subclonal tumour variants.",
    "The analysis counts variants and cannot establish sensitivity for detecting recurrence in patients.");
}

// PMID 42192947
{
  const add = study("colon-adjuvant", crc, [strategy("folfox-or-folfiri")], [], "none", [
    { id: "organoid-sensitive-orr-cohort", description: "20 patients with FOLFOX or FOLFIRI response data and organoid data" },
  ]);
  add("organoid-sensitive-orr", "objective-response", "single",
    "All patients in the subgroup with chemotherapy-sensitive organoids by diameter change had a clinical response.",
    "This small exploratory subgroup does not show that choosing therapy by organoid testing improves outcomes.", exploratory);
}

// PMID 27384348
{
  const add = study("colon-adjuvant", colon, [observation("ctdna-positive")], [observation("ctdna-negative")], "active", [
    { id: "postoperative-colon-rfs-cohort", description: "178 patients not treated with adjuvant chemotherapy" },
  ]);
  add("postoperative-colon-rfs", "recurrence-free-survival", "association",
    "Among patients who did not receive adjuvant chemotherapy, detectable postoperative tumour DNA was associated with shorter recurrence-free survival.",
    marker);
}

// PMID 34625408
{
  const add = study("colon-adjuvant", crc, [observation("ctdna-growth-rate")], [], "none", [
    { id: "serial-crc-os-cohort", description: "Recurrence patients with two or more consecutive positive samples" },
  ]);
  add("serial-crc-os", "overall-survival", "association",
    "In patients with recurrence and repeated positive samples, faster growth of circulating tumour DNA was associated with shorter overall survival.",
    "The analysis requires serial positive samples and cannot be applied to patients with persistently negative tests.", exploratory);
}

// PMID 29800179
{
  const add = study("colon-adjuvant", crc, [strategy("more-frequent-ct-and-cea")], [strategy("less-frequent-ct-and-cea")], "active", [
    { id: "colofol-frequency-os-cohort", description: "2,509 patients who had curative resection of stage II or III colorectal cancer", trial: "nct00225641" },
  ]);
  add("colofol-frequency-os", "overall-survival", "comparison",
    "COLOFOL found no clear difference in overall mortality between more and less frequent testing after colorectal surgery.",
    uncertain);
  add("colofol-frequency-os-interaction", "overall-survival", "subgroup",
    "COLOFOL found no clear interaction by stage for the effect of testing frequency on overall mortality.",
    interaction, exploratory);
}

// PMID 41721101
{
  const add = study("colon-adjuvant", crc, [strategy("colonoscopy-invitation")], [strategy("usual-care")], "active", [
    { id: "screesco-invitation-os-cohort", description: "SCREESCO intention-to-screen population: 278,051 Swedish residents aged about 60 randomised 2014 to 2018, followed through the 2014 to 2020 diagnostic phase" },
  ]);
  add("screesco-invitation-os", "overall-survival", "comparison",
    "In SCREESCO, all-cause mortality did not clearly differ between invitation to colonoscopy and usual care.",
    invitation, imprecise);
  add("screesco-invitation-ae", "adverse-event", "description",
    "Cardiovascular event rates were similar after invitation to colonoscopy and with usual care.",
    "This comparison by invitation cannot isolate events caused by the procedure.");
}

// PMID 42359543
{
  const add = study("colon-adjuvant", crc, [observation("postsurgical-follow-up")], [], "none", [
    { id: "follow-up-recurrence-ttr-cohort", description: "354 patients disease-free 12 months after curative colorectal cancer surgery, six Dutch hospitals" },
  ]);
  add("follow-up-recurrence-ttr", "time-to-recurrence", "single",
    "Recurrences occurred during the second postoperative year among patients disease-free at the start of that interval.",
    "The pooled count cannot compare follow-up strategies or include earlier recurrences.", exploratory);
}

// PMID 35258578
{
  const add = study("colon-adjuvant", crc, [observation("confirmed-recurrence")], [], "none", [
    { id: "recurrence-care-tx-cohort", description: "ctDNA, imaging and CEA compared for finding recurrence of resected colorectal cancer — 15 patients with confirmed recurrence" },
  ]);
  add("recurrence-care-tx", "treatment-received", "single",
    "A minority of patients with confirmed colorectal recurrence received treatment with curative intent.",
    "Treatment intent does not establish that the recurrence was cured.");
}

// PMID 41037274
{
  const add = study("colon-adjuvant", colon, [strategy("adjuvant-chemotherapy")], [], "none", [
    { id: "pooled-recurrence-ttr-cohort", description: "35 213 patients with stage II or III colon cancer given adjuvant chemotherapy in 15 phase 3 trials" },
  ]);
  add("pooled-recurrence-ttr", "time-to-recurrence", "single",
    "In pooled adjuvant colon trials, the recurrence rate peaked in the latter half of the first year.",
    "The peak is a group average across trials and cannot predict when an individual recurrence will occur.");
}

// PMID 38238616
{
  const add = study("dlbcl-treatment", dlbcl, [strategy("cd19-car-nk")], [], "none", [
    { id: "car-nk-lymphoma-cr-cohort", description: "Safety, efficacy and determinants of response of allogeneic CD19-specific CAR-NK cells in CD19+ B cell tumors — Patients with diffuse large B cell lymphoma", trial: "nct03056339" },
  ]);
  add("car-nk-lymphoma-cr", "complete-response", "single",
    "Some patients with diffuse large B cell lymphoma were in complete response at follow-up after CAR natural killer cell treatment.",
    "This small disease subgroup cannot establish comparative effectiveness.", subgroup);
}

// PMID 38246194
{
  const add = study("melanoma-io", melanoma, [strategy("individualised-mrna-vaccine"), "pembrolizumab"], ["pembrolizumab"], "active", [
    { id: "melanoma-personalised-rfs-cohort", n: 157, description: "Patients with completely resected high-risk melanoma (stage IIIB-IV)", trial: "nct03897881" },
  ]);
  // Pool 470 cites the later recurrence-free survival cut. Keep the original binding for history.
  additions("melanoma-io").bindings.push({
    result: "melanoma-personalised-rfs", endpoint: "recurrence-free-survival", population: melanoma,
    intervention: [strategy("individualised-mrna-vaccine"), "pembrolizumab"], comparator: ["pembrolizumab"], comparatorKind: "active",
  });
  add("melanoma-personalised-ae", "adverse-event", "description",
    "Severe treatment-related events were more frequent in the vaccine and pembrolizumab group than with pembrolizumab alone.",
    treated);
}

// PMID 35970920
{
  const add = study("metastatic-colorectal", mcrc, [strategy("individualised-vaccine-and-checkpoint-blockade")], [], "none", [
    { id: "vaccine-mss-os-cohort", description: "Patients with microsatellite-stable colorectal cancer in the phase 1 part", trial: "nct03639714", containedIn: "vaccine-mss-ae-cohort" },
    { id: "vaccine-mss-ae-cohort", description: "14 treated patients with advanced MSS-CRC, GEA or NSCLC", trial: "nct03639714" },
  ]);
  add("vaccine-mss-os", "overall-survival", "single",
    "In the personalised vaccine study, median overall survival was 8.7 months for the microsatellite-stable colorectal subgroup.",
    "This is a small subgroup of a trial enrolling several tumour types.");
  add("vaccine-mss-ae", "adverse-event", "single",
    "Fever attributed to treatment was common across the vaccine study groups with colorectal, gastroesophageal and lung cancers.",
    pooled, { cancer: pooled, phase: "The pooled cohort includes other cancers without a separate treatment line for each." }, { population: [mcrc, { cancer: "gastric" }, { cancer: "esophageal" }, lung] });
}

// PMID 31228622
{
  const add = study("metastatic-nsclc", lung, [observation("egfr-rb1-tp53-altered")], [observation("egfr-altered-without-rb1-or-tp53-alterations")], "active", [
    { id: "egfr-coalterations-os-cohort", description: "Patients not yet treated with an EGFR inhibitor at the time of sequencing" },
  ]);
  add("egfr-coalterations-os", "overall-survival", "association",
    "Median overall survival was numerically shorter with concurrent RB1 and TP53 alterations in EGFR-mutant lung cancer, but the trend was uncertain.",
    marker);
}

// PMID 23470965
{
  const add = study("metastatic-nsclc", lung, [strategy("egfr-inhibitor")], [], "none", [
    { id: "egfr-acquired-os-cohort", description: "EGFR-mutant lung adenocarcinoma with acquired resistance to erlotinib or gefitinib and a biopsy adequate for molecular analysis" },
  ]);
  add("egfr-acquired-os", "overall-survival", "single",
    "The acquired-resistance series measured median overall survival from diagnosis of metastatic EGFR-mutant lung cancer.",
    "Selection for acquired resistance excludes patients who did not live to that point.", exploratory);
}

// PMID 35995953
{
  const add = study("metastatic-nsclc", lung, ["atezolizumab"], [strategy("platinum-chemotherapy")], "active", [
    { id: "blood-tmb-pfs-cohort", description: "Previously untreated stage IIIB or IV non-small-cell lung cancer with blood tumour mutational burden of 16 or more mutations on the trial assay, without sensitizing EGFR mutation or ALK fusion", trial: "nct03178552" },
  ]);
  add("blood-tmb-pfs", "progression-free-survival", "comparison",
    "With high blood tumour mutational burden, the trial found no clear progression-free survival advantage for atezolizumab over chemotherapy.",
    "The investigator assessment and the selected blood marker population limit generalisation.");
  add("blood-tmb-os", "overall-survival", "comparison",
    "In this high blood tumour mutational burden group, overall survival did not clearly differ between atezolizumab and chemotherapy.",
    uncertain, imprecise);
}

// PMID 37270698
{
  const add = study("metastatic-nsclc", lung, ["tepotinib"], [], "none", [
    { id: "tepotinib-pooled-orr-cohort", description: "Tepotinib Treatment in Patients With MET Exon 14-Skipping Non-Small Cell Lung Cancer — Cohorts A and C, all lines, T and/or L positive", trial: "nct02864992" },
  ]);
  add("tepotinib-pooled-orr", "objective-response", "single",
    "Objective responses to tepotinib were observed in the pooled lung cancer cohorts across prior treatment lines.",
    "The pooled estimate combines previously treated and untreated patients.");
  add("tepotinib-pooled-os", "overall-survival", "single",
    "The tepotinib study reported median overall survival across the pooled cohorts selected by tissue or liquid testing.",
    "The pooled estimate cannot show how outcomes compare with another treatment.");
}

// PMID 41213939
{
  const add = study("metastatic-nsclc", lung, [strategy("ablation-and-immunotherapy")], [strategy("immunotherapy-maintenance")], "active", [
    { id: "booster-ablation-pfs-cohort", description: "Patients with advanced non-small cell lung cancer and oligo-residual disease after anti-PD-1/L1 therapy" },
  ]);
  add("booster-ablation-pfs", "progression-free-survival", "comparison",
    "Adding ablation to ongoing immunotherapy prolonged progression-free survival in the selected BOOSTER population.",
    "The trial selected patients with limited residual disease during immunotherapy.");
  add("booster-ablation-os", "overall-survival", "comparison",
    "The BOOSTER overall survival estimate favoured ablation, but its confidence interval included no difference.",
    "The reported test and interval give different signals about statistical uncertainty.", imprecise);
}

// PMID 39762422
{
  const add = study("metastatic-nsclc", lung, [strategy("autogene-cevumeran"), "atezolizumab"], [], "none", [
    { id: "cevumeran-lung-orr-cohort", description: "Checkpoint inhibitor-experienced patients with non-small cell lung cancer in phase 1b expansion cohorts", trial: "nct03289962" },
  ]);
  add("cevumeran-lung-orr", "objective-response", "single",
    "A confirmed response occurred in the lung cancer expansion cohort previously exposed to checkpoint inhibitors.",
    "The exploratory cohort does not establish the contribution of the vaccine.", exploratory);
}

// PMID 36793385
{
  const add = study("metastatic-nsclc", lung, ["pembrolizumab", strategy("chemotherapy")], [strategy("chemotherapy")], "active", [
    { id: "keynote-nonsquamous-tmb-os-cohort", description: "KEYNOTE-189: previously untreated metastatic nonsquamous non-small-cell lung cancer without sensitizing EGFR or ALK alterations, biomarker-evaluable", containedIn: "keynote-189-itt" },
  ]);
  add("keynote-nonsquamous-tmb-os", "overall-survival", "subgroup",
    "In KEYNOTE-189's higher tissue mutation burden subgroup with nonsquamous lung cancer, the overall survival estimate favoured adding pembrolizumab but remained uncertain.",
    "A subgroup estimate does not establish a difference in benefit by mutation burden.", { ...imprecise, ...exploratory });
}

// PMID 39293462
{
  const add = study("metastatic-prostate", PSMA_BEFORE_TAXANE, ["pluvicto"], ["abiraterone", "enzalutamide"], "active", [
    { id: "psmafore-initial-ae-cohort", description: "Randomised patients who received assigned treatment", trial: "psmafore", containedIn: "psmafore-itt" },
  ]);
  add("psmafore-initial-os", "overall-survival", "description",
    "In the initial PSMAfore report, median overall survival was 23.66 months on lutetium therapy and 23.85 months after a change of hormone pathway inhibitor.",
    "This earlier analysis shares participants with the final report and cannot independently confirm it.", interim);
  add("psmafore-initial-ae", "adverse-event", "description",
    "Severe adverse events were less frequent with lutetium therapy than with a switch of hormone pathway inhibitor in the treated population.",
    treated);
}

// PMID 38043558
{
  const add = study("metastatic-prostate", THERAP, ["pluvicto"], ["cabazitaxel"], "active", []);
  // The test evaluates whether uptake can guide treatment selection.
  add("therap-uptake-os", "overall-survival", "modifier",
    "The TheraP interaction test did not establish baseline PSMA uptake as a predictor of which treatment offers longer overall survival.",
    interaction);
}

// PMID 39839782
{
  const add = study("metastatic-prostate", THERAP, [strategy("lutetium-177-pnt2002-radioligand-therapy")], [], "none", []);
  add("splash-lead-os", "overall-survival", "single",
    "The SPLASH lead-in cohort reached median overall survival on lutetium therapy, but the upper confidence limit could not be estimated.",
    "The lead-in cohort had no control group and follow-up was limited.");
}

// PMID 40680993
{
  const add = study("metastatic-prostate", PSMA_BEFORE_TAXANE, ["pluvicto"], ["abiraterone", "enzalutamide"], "active", []);
  add("psmafore-mouth-ae", "adverse-event", "description",
    "Dry mouth developed sooner with lutetium therapy than with a switch of hormone pathway inhibitor in PSMAfore.",
    "Time to first report does not indicate how severe or persistent dry mouth was.");
}

// PMID 25454616
{
  const add = study("metastatic-prostate", MCRPC, [observation("pten-loss")], [observation("pten-retained")], "active", [
    { id: "prostate-pten-os-cohort", description: "Men with metastatic castration-resistant prostate cancer treated with abiraterone after docetaxel who had tissue for PTEN staining (n=144)" },
  ]);
  add("prostate-pten-os", "overall-survival", "association",
    "Loss of PTEN expression was associated with shorter overall survival in men with metastatic castration-resistant prostate cancer.",
    "The unadjusted association may reflect other differences in disease severity.");
}

// PMID 37866028
{
  const add = study("metastatic-prostate", MCRPC, [observation("higher-psa")], [observation("lower-psa")], "active", [
    { id: "prostate-psa-first-pfs-cohort", description: "Selected patients with metastatic castration-resistant prostate cancer who completed three treatment lines" },
  ]);
  add("prostate-psa-first-pfs", "progression-free-survival", "association",
    "Baseline PSA groups showed no clear difference in first-line progression-free survival in this selected cohort.",
    "A wide interval leaves clinically important differences possible.");
}

// PMID 39255537
{
  const add = study("metastatic-prostate", MCRPC, [observation("brca-altered")], [observation("no-detected-hrr-alteration")], "active", [
    { id: "parp-real-world-os-cohort", description: "US clinicogenomic real-world metastatic castration-resistant prostate cancer cohort receiving a first single-agent PARP inhibitor; Tumor tissue genomic profiling" },
  ]);
  add("parp-real-world-os", "overall-survival", "association",
    "Among men treated with a PARP inhibitor, overall survival was longer with a BRCA alteration than with no detected repair alteration.",
    marker);
}

// PMID 41057655
{
  const add = study("metastatic-prostate", MHSPC, ["niraparib", "abiraterone", "prednisone"], ["abiraterone", "prednisone"], "active", [
    { id: "amplitude-repair-rpfs-cohort", description: "Men with metastatic castration-sensitive prostate cancer and a homologous recombination repair gene alteration, intention to treat", trial: "nct04497844" },
    { id: "amplitude-repair-ae-cohort", description: "Niraparib and abiraterone acetate plus prednisone for HRR-deficient metastatic castration-sensitive prostate cancer — Safety population", trial: "nct04497844", containedIn: "amplitude-repair-rpfs-cohort" },
  ]);
  add("amplitude-repair-rpfs", "radiographic-progression-free-survival", "comparison",
    "Adding niraparib to abiraterone and prednisone delayed radiographic progression or death in men with a DNA repair gene alteration.",
    "The trial required a repair gene alteration and cannot establish benefit without one.");
  add("amplitude-repair-os", "overall-survival", "comparison",
    "The interim comparison of overall survival with and without niraparib was inconclusive.",
    uncertain, { ...imprecise, ...interim });
  add("amplitude-repair-ae", "adverse-event", "description",
    "Severe adverse events were more frequent when niraparib was added to abiraterone and prednisone.",
    treated);
}

// PMID 33738495
{
  const add = study("metastatic-prostate", CARD, ["cabazitaxel"], ["abiraterone", "enzalutamide"], "active", [
    { id: "card-exclusion-rpfs-cohort", description: "Randomized CARD subgroup after excluding upfront combination therapy for newly diagnosed metastatic disease (n=222; 217 received study treatment)", trial: "card", containedIn: "card-itt" },
    { id: "card-exclusion-ae-cohort", description: "Cabazitaxel versus abiraterone or enzalutamide in metastatic castration-resistant prostate cancer — Treated patients", trial: "card", containedIn: "card-exclusion-rpfs-cohort" },
  ]);
  add("card-exclusion-rpfs", "radiographic-progression-free-survival", "subgroup",
    "After exclusion of upfront combination therapy, the CARD analysis found longer radiographic progression-free survival with cabazitaxel than with another hormone pathway inhibitor.",
    posthoc, exploratory);
  add("card-exclusion-os", "overall-survival", "description",
    "In the CARD analysis excluding upfront combination therapy, median overall survival was 13.9 months on cabazitaxel and 11.8 months on abiraterone or enzalutamide.",
    posthoc, exploratory);
  add("card-exclusion-ae", "adverse-event", "description",
    "Fatal adverse events during the assessment period were less frequent with cabazitaxel in the selected CARD population.",
    "A death during the reporting window need not have been caused by treatment.", exploratory);
  add("card-exclusion-rpfs-interaction", "radiographic-progression-free-survival", "subgroup",
    "The selected CARD analysis found no clear interaction between performance status and treatment for radiographic progression-free survival.",
    interaction, exploratory);
}

// PMID 30355464
{
  const add = study("metastatic-prostate", DE_NOVO, [radiation("prostate-radiotherapy")], [strategy("standard-care")], "active", [
    { id: "stampede-local-early-os-cohort", description: "Men with newly diagnosed metastatic prostate cancer, intention to treat", trial: "stampede" },
    { id: "stampede-local-early-ae-cohort", description: "Men allocated radiotherapy who started it and completed an acute toxicity form", trial: "stampede", containedIn: "stampede-local-early-os-cohort" },
  ]);
  add("stampede-local-early-os", "overall-survival", "comparison",
    "The earlier STAMPEDE comparison found no clear overall survival advantage from prostate radiotherapy across all metastatic burdens.",
    "The later report follows the same participants and cannot independently confirm this estimate.", imprecise);
  add("stampede-local-early-ae", "adverse-event", "single",
    "Severe acute radiation toxicity occurred among men who started prostate radiotherapy and completed a toxicity form.",
    "Only treated men returning the form contributed.", {}, { intervention: [radiation("prostate-radiotherapy")], comparator: [], comparatorKind: "none" });
  add("stampede-local-early-os-interaction", "overall-survival", "subgroup",
    "In the earlier STAMPEDE analysis, the estimated effect of prostate radiotherapy on overall survival diminished as pretreatment PSA rose.",
    "A continuous interaction does not define a PSA threshold for treatment.", exploratory);
}

// PMID 39279580
{
  const add = study("metastatic-prostate", MHSPC, ["darolutamide", strategy("androgen-deprivation")], [strategy("androgen-deprivation")], "active", [
    { id: "aranote-primary-rpfs-cohort", description: "Men with metastatic hormone-sensitive prostate cancer, full analysis set", trial: "aranote" },
    { id: "aranote-primary-ae-cohort", description: "Darolutamide in Combination With Androgen-Deprivation Therapy in Patients With Metastatic Hormone-Sensitive Prostate Cancer From the Phase III ARANOTE Trial — Safety analysis set", trial: "aranote" },
  ]);
  add("aranote-primary-rpfs", "radiographic-progression-free-survival", "comparison",
    "Darolutamide added to androgen deprivation delayed radiographic progression or death in hormone-sensitive metastatic disease.",
    surrogate);
  add("aranote-primary-ae", "adverse-event", "description",
    "Fatigue was reported less often with darolutamide than with placebo in the ARANOTE safety analysis.",
    "All grades were counted together, so this cannot establish a reduction in severe fatigue.");
}

// PMID 41968137
{
  const add = study("metastatic-prostate", MCRPC, [strategy("deutenzalutamide")], [], "placebo", [
    { id: "deutenzalutamide-trial-rpfs-cohort", description: "Chinese patients with metastatic castration-resistant prostate cancer after abiraterone, with or without docetaxel, intention to treat", trial: "nct03851640" },
    { id: "deutenzalutamide-trial-ae-cohort", description: "Deutenzalutamide, a novel androgen receptor inhibitor, after progression on docetaxel and abiraterone in metastatic castration-resistant prostate cancer — Treated patients", trial: "nct03851640", containedIn: "deutenzalutamide-trial-rpfs-cohort" },
  ]);
  add("deutenzalutamide-trial-rpfs", "radiographic-progression-free-survival", "comparison",
    "Deutenzalutamide delayed radiographic progression or death compared with placebo in this Chinese trial.",
    surrogate);
  add("deutenzalutamide-trial-os", "overall-survival", "comparison",
    "Final overall survival did not clearly differ between deutenzalutamide and placebo.",
    uncertain, imprecise);
  add("deutenzalutamide-trial-ae", "adverse-event", "description",
    "Severe adverse events were more frequent with deutenzalutamide than with placebo.",
    treated);
}

// PMID 36353661
{
  const add = study("metastatic-prostate", MCRPC, [strategy("registry-treatment-sequences")], [], "none", [
    { id: "registry-sequences-os-cohort", description: "Men in the observational Prostate Cancer Registry with one of seven documented first- and second-line mCRPC treatment sequences" },
  ]);
  add("registry-sequences-os", "overall-survival", "description",
    "The prostate registry reported different median overall survival estimates across treatment sequences, with some medians not estimable.",
    "Patients must reach the next treatment to enter a sequence and the sequence was not randomly assigned.");
}

// PMID 41851476
{
  const add = study("metastatic-prostate", PROSTATE, ["darolutamide"], ["enzalutamide"], "active", [
    { id: "arpi-practice-prog-cohort", description: "US practice cohort with nonmetastatic castration-resistant prostate cancer starting a first androgen receptor inhibitor" },
  ]);
  add("arpi-practice-prog", "clinical-progression", "observed",
    "In US practice, progression from nonmetastatic to metastatic castration-resistant disease was less frequent with darolutamide than with enzalutamide.",
    confounding, { ...exploratory, confounded: confounding });
}

// PMID 41757352
{
  const add = study("metastatic-prostate", MCRPC, ["enzalutamide"], ["abiraterone"], "active", [
    { id: "real-pro-psa-cohort", description: "REAL-Pro randomized patients aged at least 75 years with metastatic castration-resistant prostate cancer" },
  ]);
  add("real-pro-psa", "psa-response", "description",
    "In REAL-Pro, a PSA response was recorded in both treatment groups among older men.",
    surrogate);
  add("real-pro-os", "overall-survival", "comparison",
    "REAL-Pro did not establish an overall survival difference between enzalutamide and abiraterone in older men.",
    uncertain, imprecise);
  add("real-pro-ae", "adverse-event", "description",
    "Serious or treatment-related events were recorded with both drugs in REAL-Pro.",
    "The reporting criteria exclude some adverse events.");
}

// PMID 39606160
{
  const add = study("metastatic-prostate", PROSTATE, [observation("oligometastatic-pet")], [observation("polymetastatic-pet")], "active", [
    { id: "psma-fields-tx-cohort", description: "Men with newly diagnosed metastatic prostate cancer with baseline PSMA PET/CT, single centre audit (n=62)" },
  ]);
  add("psma-fields-tx", "treatment-received", "description",
    "The proportion receiving prostate-only radiation was the same in both PSMA PET burden groups.",
    "The audit describes treatment choices at a single centre and cannot tell us which field is preferable.");
}

// PMID 42315637
{
  const add = study("metastatic-prostate", MCRPC, [strategy("lutetium-psma-i-and-t"), "capecitabine"], [], "none", [
    { id: "lucape-escalation-pfs-cohort", description: "Twelve treated phase Ia LuCape participants with previously treated metastatic castration-resistant prostate cancer" },
  ]);
  add("lucape-escalation-pfs", "progression-free-survival", "single",
    "The LuCape dose escalation study estimated median clinical progression-free survival across dose levels.",
    "The composite counted starting another systemic treatment as an event.");
  add("lucape-escalation-os", "overall-survival", "single",
    "Median overall survival was reached in the previously treated LuCape cohort.",
    "The small cohort pools different capecitabine doses.");
  add("lucape-escalation-ae", "adverse-event", "single",
    "Severe events occurred in LuCape despite the absence of dose-limiting toxicity during escalation.",
    "A toxicity outside the escalation rules may still matter to patients.");
}

// PMID 33634707
{
  const add = study("metastatic-prostate", PROSTATE, [strategy("dcfpyl-pet")], [], "none", [
    { id: "psma-occult-dm-cohort", description: "Cohort B men with only locoregional disease on conventional imaging", trial: "nct02981368" },
  ]);
  add("psma-occult-dm", "distant-metastasis", "single",
    "PSMA PET suggested distant metastases in some men whose conventional scans showed only regional or local disease.",
    "The scan finding alone does not confirm that every suspected lesion was malignant.");
}

// PMID 40334149
{
  const add = study("metastatic-prostate", MHSPC, [strategy("radium-223"), radiation("ablative-radiation")], [radiation("ablative-radiation")], "active", [
    { id: "ravens-composite-pfs-cohort", description: "Modified intention-to-treat RAVENS participants with oligometastatic castration-sensitive prostate cancer and at least one bone metastasis" },
  ]);
  add("ravens-composite-pfs", "progression-free-survival", "comparison",
    "RAVENS found no clear progression-free survival improvement from adding radium to ablative radiotherapy.",
    "The composite included starting hormone treatment as well as progression and death.", imprecise);
  add("ravens-composite-ae", "adverse-event", "description",
    "Severe lymphopenia occurred in both RAVENS groups, with more cases in the combination group.",
    "Few events make the size of the difference uncertain.");
}

// PMID 32215577
{
  const add = study("metastatic-prostate", MHSPC, [radiation("ablative-radiation")], [], "observation", [
    { id: "oriole-composite-prog-cohort", description: "Men with recurrent hormone-sensitive prostate cancer and 1 to 3 metastases, intention to treat", trial: "oriole" },
  ]);
  add("oriole-composite-prog", "clinical-progression", "comparison",
    "Fewer men met the early composite progression endpoint after ablative radiation than with observation in ORIOLE.",
    "The endpoint included PSA changes and starting treatment as well as clinical progression.");
}

// PMID 40332939
{
  const add = study("metastatic-prostate", MHSPC, [observation("lower-psa-on-enzalutamide")], [observation("higher-psa-on-enzalutamide")], "active", [
    { id: "arches-psa-rpfs-cohort", description: "ARCHES patients with detectable baseline PSA and available six-month PSA", trial: "arches", containedIn: "arches-itt" },
  ]);
  add("arches-psa-rpfs", "radiographic-progression-free-survival", "withinArm",
    "Among men receiving enzalutamide, lower PSA at the landmark visit was associated with longer radiographic progression-free survival.",
    landmark, { ...exploratory, ...subgroup });
  add("arches-psa-os", "overall-survival", "withinArm",
    "Among men receiving enzalutamide, lower PSA at the landmark visit was associated with longer overall survival.",
    landmark, { ...exploratory, ...subgroup });
}

// PMID 35671327
{
  const add = study("metastatic-prostate", DE_NOVO, [radiation("prostate-radiotherapy")], [strategy("standard-care")], "active", []);
  add("stampede-local-later-os", "overall-survival", "comparison",
    "With longer follow-up, STAMPEDE still found no clear overall survival advantage for prostate radiotherapy across all metastatic burdens.",
    "The overall result averages across different amounts of metastatic disease.", imprecise);
  add("stampede-local-later-os-interaction", "overall-survival", "subgroup",
    "The comparison of prostate radiotherapy and standard care for overall survival differed by baseline metastatic burden.",
    "The interaction concerns the trial definition of burden and need not transfer to a different staging method.");
}

// PMID 37269841
{
  const add = study("metastatic-prostate", PSMA_AFTER_TAXANE, ["pluvicto", strategy("standard-care")], [strategy("standard-care")], "active", [
    { id: "vision-function-qol-cohort", description: "VISION patients randomised on or after 5 March 2019: PSMA-positive metastatic castration-resistant prostate cancer after hormone-pathway drug and taxane (n=581)", trial: "vision", containedIn: "vision-itt" },
    { id: "vision-function-ae-cohort", description: "Health-related quality of life and pain outcomes with [177Lu]Lu-PSMA-617 plus standard of care versus standard of care in patients with metastatic castration-resistant prostate cancer (VISION) — Patients who received 177Lu-PSMA-617", trial: "vision", containedIn: "vision-itt" },
  ]);
  add("vision-function-qol", "quality-of-life", "comparison",
    "In VISION, worsening of prostate cancer-related quality of life occurred later with lutetium and standard care than with standard care alone.",
    "Questionnaire follow-up and how worsening is defined affect this estimate.");
  add("vision-function-ae", "adverse-event", "single",
    "Bone marrow suppression led to dose reductions in some patients receiving lutetium in VISION.",
    "Episodes of marrow suppression without a dose reduction are outside this count.", {}, { intervention: ["pluvicto"], comparator: [], comparatorKind: "none" });
}

// PMID 34757812
{
  const add = study("metastatic-prostate", PROSTATE, ["docetaxel"], ["abiraterone", strategy("prednisolone")], "active", [
    { id: "stampede-quality-fail-cohort", description: "STAMPEDE patients contemporaneously randomisable to docetaxel or abiraterone who returned at least one quality-of-life questionnaire (n=515)", trial: "stampede" },
  ]);
  add("stampede-quality-fail", "biochemical-or-clinical-failure", "description",
    "Among STAMPEDE questionnaire respondents, freedom from treatment failure was numerically lower with docetaxel than with abiraterone and prednisolone.",
    "The analysis selected participants returning a questionnaire and counted biochemical progression.", exploratory);
  add("stampede-quality-qol-interaction", "quality-of-life", "subgroup",
    "STAMPEDE found no clear interaction by metastatic status for the difference in global quality of life between regimens.",
    interaction, exploratory);
}

// PMID 41223345
{
  const add = study("metastatic-prostate", MHSPC, [strategy("lutetium-177-pnt2002-radioligand-therapy"), radiation("stereotactic-radiotherapy")], [radiation("stereotactic-radiotherapy")], "active", [
    { id: "lunar-recurrence-pfs-cohort", description: "LUNAR oligorecurrent hormone-sensitive prostate cancer with evaluable postrandomization data" },
  ]);
  add("lunar-recurrence-pfs", "progression-free-survival", "comparison",
    "In LUNAR, progression-free survival was longer with radioligand therapy before stereotactic radiation than with radiation alone.",
    "This trial selected men with limited recurrent disease.");
}

// PMID 37404070
{
  const add = study("metastatic-prostate", MCRPC, [observation("brca-alteration")], [observation("other-repair-alteration")], "active", [
    { id: "galahad-quality-qol-cohort", description: "GALAHAD participants with metastatic castration-resistant prostate cancer receiving niraparib" },
  ]);
  add("galahad-quality-qol", "quality-of-life", "withinArm",
    "Among participants receiving niraparib, improvement in prostate cancer-related quality of life was more frequent in the BRCA cohort than in the other repair alteration cohort.",
    marker);
}

// PMID 42890411
{
  const add = study("metastatic-prostate", MHSPC, ["enzalutamide"], [strategy("nonsteroidal-antiandrogen")], "active", []);
  add("enzamet-economic-os", "overall-survival", "description",
    "The ENZAMET economic analysis estimated more mean life years over its time horizon with enzalutamide than with a standard antiandrogen.",
    "The economic analysis limits this estimate to the study horizon.");
}

// PMID 39031642
{
  const add = study("metastatic-prostate", PSMA_AFTER_TAXANE, ["pluvicto", strategy("standard-care")], [strategy("standard-care")], "active", [
    { id: "vision-events-rpfs-cohort", description: "VISION participants with PSMA-positive metastatic castration-resistant prostate cancer in the 581-patient PFS full analysis set", trial: "vision", containedIn: "vision-itt" },
  ]);
  add("vision-events-rpfs", "radiographic-progression-free-survival", "description",
    "In VISION the crude fraction with radiographic progression or death was higher in the lutetium group at the analysis cut.",
    "Crude event fractions ignore observation time and censoring and cannot estimate the comparative hazard.", exploratory);
}

// PMID 35086949
{
  const add = study("metastatic-tnbc", mtn, ["pembrolizumab", "capecitabine"], [], "none", [
    { id: "cape-immune-orr-cohort", description: "Changes in T-cell subsets and clonal repertoire during chemoimmunotherapy with pembrolizumab and paclitaxel or capecitabine for metastatic triple-negative breast cancer — Patients in the capecitabine arm", trial: "nct02734290" },
  ]);
  add("cape-immune-orr", "objective-response", "single",
    "Investigators observed tumour responses with pembrolizumab and capecitabine in metastatic triple-negative breast cancer.",
    "The response rate in this arm cannot isolate the contribution of pembrolizumab.");
}

// PMID 41708895
{
  const add = study("metastatic-tnbc", mtn, ["nivolumab"], [], "none", [
    { id: "tonic-specimens-orr-cohort", description: "Patients with a sample at the stated time point, TONIC cohort", trial: "nct02499367" },
  ]);
  add("tonic-specimens-orr", "objective-response", "single",
    "Nivolumab responses were reported among patients with tumour samples available at each TONIC sampling time.",
    "Patients can contribute samples at multiple times and the denominators change.", exploratory);
}

// PMID 37882661
{
  const add = study("metastatic-tnbc", mtn, ["carboplatin", "nab-paclitaxel", "pembrolizumab"], [], "none", [
    { id: "chemo-pembro-met-orr-cohort", description: "Metastatic triple-negative breast cancer evaluable for response", trial: "nct03121352", containedIn: "chemo-pembro-met-os-cohort" },
    { id: "chemo-pembro-met-os-cohort", description: "All enrolled patients with metastatic triple-negative breast cancer", trial: "nct03121352" },
    { id: "chemo-pembro-met-ae-cohort", description: "Phase II Clinical Trial of Pembrolizumab and Chemotherapy Reveals Distinct Transcriptomic Profiles by Radiologic Response in Metastatic Triple-Negative Breast Cancer — Treated patients", trial: "nct03121352" },
  ]);
  add("chemo-pembro-met-orr", "objective-response", "single",
    "Complete and partial responses occurred with carboplatin, nab-paclitaxel and pembrolizumab in metastatic triple-negative disease.",
    "Only people evaluable for response contributed to this proportion.");
  add("chemo-pembro-met-os", "overall-survival", "single",
    "Median overall survival was reached in the metastatic cohort receiving carboplatin, nab-paclitaxel and pembrolizumab.",
    noControl);
  add("chemo-pembro-met-ae", "adverse-event", "single",
    "Severe neutropenia was common with carboplatin, nab-paclitaxel and pembrolizumab.",
    "The study cannot separate the contribution of each drug.");
}

// PMID 38211606
{
  const add = study("metastatic-tnbc", mtn, [strategy("subtype-guided-therapy")], ["nab-paclitaxel"], "active", [
    { id: "future-guided-pfs-cohort", description: "Females with untreated metastatic or recurrent triple-negative breast cancer (intention-to-treat population)", trial: "future-super" },
    { id: "future-guided-ae-cohort", description: "Females with untreated metastatic or recurrent triple-negative breast cancer", trial: "future-super" },
  ]);
  add("future-guided-pfs", "progression-free-survival", "comparison",
    "The pooled subtype-guided group had longer progression-free survival than the nab-paclitaxel group in FUTURE-SUPER.",
    "Pooling regimens cannot establish which component explains the difference.");
  add("future-guided-ae", "adverse-event", "description",
    "Severe treatment-related neutropenia occurred in both FUTURE-SUPER groups.",
    "The pooled arm combines different regimens with potentially different toxicities.");
}

// PMID 37377890
{
  const add = study("metastatic-tnbc", mtn, [strategy("cmet-car-t")], [], "none", [
    { id: "cmet-basket-pfs-cohort", description: "Seven treated subjects (4 triple-negative breast cancer, 3 melanoma)", trial: "nct03060356" },
  ]);
  add("cmet-basket-pfs", "progression-free-survival", "single",
    "Median progression-free survival was 0.9 months across the combined breast cancer and melanoma cohort receiving cell therapy.",
    pooled, { cancer: pooled, phase: "The pooled cohort includes other cancers without a separate treatment line for each.", receptorStatus: "Triple-negative status describes the breast cancer participants only." }, { population: [mtn, melanoma] });
  add("cmet-basket-os", "overall-survival", "single",
    "Median overall survival was 4.4 months in the combined breast cancer and melanoma cohort receiving cell therapy.",
    pooled, { cancer: pooled, phase: "The pooled cohort includes other cancers without a separate treatment line for each.", receptorStatus: "Triple-negative status describes the breast cancer participants only." }, { population: [mtn, melanoma] });
  add("cmet-basket-ae", "adverse-event", "single",
    "No treatment-limiting toxicity was observed in the small combined breast cancer and melanoma cohort.",
    pooled, { cancer: pooled, phase: "The pooled cohort includes other cancers without a separate treatment line for each.", receptorStatus: "Triple-negative status describes the breast cancer participants only." }, { population: [mtn, melanoma] });
}

// PMID 34911956
{
  const add = study("metastatic-tnbc", mtn, [strategy("tetrathiomolybdate")], [], "none", [
    { id: "copper-depletion-efs-cohort", description: "Patients with stage 4 triple-negative breast cancer with no evidence of disease in a phase II tetrathiomolybdate trial", trial: "nct00195091" },
  ]);
  add("copper-depletion-efs", "event-free-survival", "single",
    "The copper depletion study reported an event-free proportion above half in its metastatic triple-negative subgroup.",
    "The group had no evidence of disease at entry and cannot represent patients with measurable progression.");
}

// PMID 29373071
{
  const add = study("metastatic-tnbc", mtn, ["enzalutamide"], [], "none", [
    { id: "androgen-tnbc-pfs-cohort", description: "Patients with locally advanced or metastatic androgen receptor-positive triple-negative breast cancer, intention-to-treat population" },
  ]);
  add("androgen-tnbc-pfs", "progression-free-survival", "single",
    "The enzalutamide study reported median progression-free survival in the full enrolled group with androgen receptor-expressing advanced breast cancer.",
    "The evaluable subset overlaps with the full group and cannot confirm the finding independently.");
  add("androgen-tnbc-os", "overall-survival", "single",
    "Median overall survival was reached in the full study group receiving enzalutamide for advanced triple-negative breast cancer.",
    noControl);
}

// PMID 36172173
{
  const add = study("ovarian-maintenance", maintenance, ["niraparib"], [], "placebo", []);
  add("prima-restricted-pfs", "progression-free-survival", "subgroup",
    "In the repair-deficient PRIMA subgroup, mean progression-free time over the study window was longer with niraparib than with placebo.",
    "The restricted mean ends at the study horizon and cannot be extrapolated beyond it.", exploratory);
  add("prima-restricted-ae", "adverse-event", "description",
    "In the repair-deficient PRIMA subgroup the interval for the difference in time with symptomatic toxicity before progression included no difference.",
    "The analysis excludes time with symptoms after progression.", exploratory);
}

// PMID 40994830
{
  const add = study("ovarian-recurrent", ovarian, [observation("tumour-informed-plasma-assay")], [], "none", [
    { id: "plasma-hotspots-dna-cohort", description: "Epithelial ovarian cancer patients with tumour hotspot mutations and serial plasma, Asan Medical Center, Korea" },
  ]);
  add("plasma-hotspots-dna", "ctdna-detection", "single",
    "Serial plasma testing detected some but not all of the targeted tumour variants in the ovarian cancer series.",
    "The denominator is targeted variants and cannot give a patient detection rate.");
}

// PMID 33610123
{
  const add = study("ovarian-recurrent", ovarian, [strategy("cediranib-during-and-after-chemotherapy")], [strategy("placebo-during-and-after-chemotherapy")], "active", [
    { id: "icon-relapse-os-cohort", description: "Platinum-sensitive relapsed ovarian, fallopian tube or primary peritoneal cancer at first relapse (ICON6, 20 mg cediranib or placebo)", trial: "nct00532194" },
  ]);
  add("icon-relapse-os", "overall-survival", "comparison",
    "In platinum-sensitive relapse, the overall survival comparison of cediranib during and after chemotherapy with placebo remained uncertain.",
    uncertain, imprecise);
}

// PMID 38580393
{
  const add = study("ovarian-recurrent", ovarian, [observation("ctdna-detected")], [observation("ctdna-undetected")], "active", [
    { id: "serous-plasma-os-cohort", description: "High-grade serous ovarian cancer patients with plasma collected during treatment (CHEMOVA subset)" },
  ]);
  add("serous-plasma-os", "overall-survival", "association",
    "In high-grade serous disease, detectable tumour DNA at the last on-treatment sample was associated with shorter overall survival.",
    marker, subgroup);
}

// PMID 35803835
{
  const add = study("ovarian-recurrent", ovarian, ["olaparib"], [], "none", [
    { id: "light-cohorts-orr-cohort", description: "Platinum-sensitive relapsed high-grade serous or endometrioid ovarian cancer, no prior PARP inhibitor, USA and Canada (LIGHT)" },
  ]);
  add("light-cohorts-orr", "objective-response", "single",
    "The observed response proportion on olaparib varied across repair biomarker cohorts in platinum-sensitive relapse.",
    marker);
}

// PMID 37165196
{
  const add = study("pancreatic-first", pancreas, [observation("vaccine-expanded-t-cells")], [observation("no-expansion")], "active", [
    { id: "pancreas-vaccine-early-rfs-cohort", description: "Patients with resected pancreatic ductal adenocarcinoma treated with atezolizumab and autogene cevumeran" },
  ]);
  add("pancreas-vaccine-early-rfs", "recurrence-free-survival", "withinArm",
    "In the initial pancreatic vaccine cohort, recurrence-free survival was longer in patients with vaccine-expanded T cells.",
    immune);
}

// PMID 39972124
{
  const add = study("pancreatic-first", pancreas, [observation("vaccine-induced-t-cells")], [observation("no-expansion")], "active", []);
  add("pancreas-vaccine-follow-up-rfs", "recurrence-free-survival", "withinArm",
    "At longer follow-up, patients with a vaccine-induced T cell response had longer recurrence-free survival than nonresponders.",
    immune);
}

// PMID 31540791
{
  const add = study("prostate-localised", PROSTATE, [radiation("fractionated-radiotherapy")], [radiation("stereotactic-radiotherapy")], "active", [
    { id: "pace-b-urinary-ui-cohort", description: "Men with low or intermediate-risk localised prostate cancer who received at least one fraction (per protocol)", trial: "pace-b", containedIn: "pace-b-itt" },
  ]);
  add("pace-b-urinary-ui", "urinary-incontinence", "description",
    "In PACE-B the interval for the difference in reported incontinence between radiation schedules included no difference.",
    "The analysis included only those who started radiation. Some questionnaire responses were missing.");
}

// PMID 39266383
{
  const add = study("prostate-localised", PROSTATE, [procedure("radical-prostatectomy")], [radiation("stereotactic-radiotherapy")], "active", [
    { id: "pace-a-pads-ui-cohort", description: "PACE-A participants with low- or intermediate-risk localized prostate cancer and an available outcome at the visit" },
  ]);
  add("pace-a-pads-ui", "urinary-incontinence", "description",
    "More PACE-A respondents reported daily pad use after surgery than after stereotactic radiotherapy.",
    "Missing responses can bias a comparison based on those who completed follow-up.");
}

// PMID 36633877
{
  const add = study("prostate-localised", PROSTATE, [radiation("mri-guided-radiotherapy")], [radiation("ct-guided-radiotherapy")], "active", [
    { id: "prostate-mri-guidance-qol-cohort", description: "Men with clinically localised prostate cancer who received SBRT as randomised and were analysable at 90 days (complete case)", trial: "nct04384770" },
  ]);
  add("prostate-mri-guidance-qol", "quality-of-life", "description",
    "A clinically important early decline in bowel quality of life was less common with MRI guidance than with CT guidance.",
    "The radiation margins also differed between groups.");
}

// PMID 42080884
{
  const add = study("prostate-localised", PROSTATE, [observation("higher-precise-score")], [observation("lower-precise-score")], "active", [
    { id: "precise-biopsy-prog-cohort", description: "Men with localized Grade Group 1 or 2 cancer on active surveillance with biopsy immediately after the first follow-up mri" },
  ]);
  add("precise-biopsy-prog", "clinical-progression", "association",
    "Higher PRECISE scores on surveillance MRI were associated with more progression on biopsy.",
    "Progression on biopsy does not establish that immediate treatment improves outcomes.");
}

// PMID 42225101
{
  const add = study("prostate-localised", PROSTATE, [strategy("aglatimagene-valacyclovir-radiotherapy")], [strategy("placebo-valacyclovir-radiotherapy")], "active", [
    { id: "aglatimagene-rt-dfs-cohort", description: "Men with intermediate or high-risk localised prostate cancer electing radiotherapy, intention to treat", trial: "nct01436968" },
    { id: "aglatimagene-rt-ae-cohort", description: "Aglatimagene besadenovec (CAN-2409) with radiotherapy for patients with localised prostate cancer — Safety population: at least one injection", trial: "nct01436968", containedIn: "aglatimagene-rt-dfs-cohort" },
  ]);
  add("aglatimagene-rt-dfs", "disease-free-survival", "comparison",
    "With valacyclovir and radiotherapy, disease-free survival was longer with aglatimagene than with placebo.",
    surrogate);
  add("aglatimagene-rt-ae", "adverse-event", "description",
    "Severe treatment-emergent events were uncommon in both injection groups.",
    treated);
}

// PMID 36367998
{
  const add = study("prostate-localised", PROSTATE, ["enzalutamide", radiation("salvage-rt")], [radiation("salvage-rt")], "active", [
    { id: "salv-enza-fail-cohort", description: "SALV-ENZA high-risk PSA recurrence after radical prostatectomy" },
    { id: "salv-enza-ae-cohort", description: "Phase II Randomized Study of Salvage Radiation Therapy Plus Enzalutamide or Placebo for High-Risk Prostate-Specific Antigen Recurrent Prostate Cancer After Radical Prostatectomy — SALV-ENZA, published arm-specific safety results" },
  ]);
  add("salv-enza-fail", "biochemical-or-clinical-failure", "comparison",
    "Adding enzalutamide to salvage radiotherapy delayed confirmed PSA progression after prostatectomy.",
    "PSA progression alone does not tell us when symptoms or metastases will appear.");
  add("salv-enza-ae", "adverse-event", "single",
    "Severe adverse events occurred in the placebo arm during salvage radiotherapy.",
    "A count in the placebo arm alone cannot estimate the extra risk with enzalutamide.", {}, { intervention: [radiation("salvage-rt")], comparator: [], comparatorKind: "none" });
  add("salv-enza-fail-interaction", "biochemical-or-clinical-failure", "subgroup",
    "SALV-ENZA found no clear interaction by study site for PSA progression.",
    interaction, exploratory);
}

// PMID 38814624
{
  const add = study("prostate-localised", PROSTATE, [observation("active-surveillance")], [], "none", [
    { id: "pass-metastasis-dm-cohort", description: "Canary PASS participants with clinically localized prostate cancer" },
  ]);
  add("pass-metastasis-dm", "distant-metastasis", "single",
    "Distant spread was observed during follow-up of men who entered active surveillance in Canary PASS.",
    "Men could receive treatment later, so this is not a rate for remaining untreated.");
}

// PMID 41101975
{
  const add = study("prostate-localised", PROSTATE, [strategy("psma-pet-staging")], [strategy("conventional-staging")], "active", [
    { id: "veterans-psma-tx-cohort", description: "U.S. veterans with newly diagnosed unfavourable intermediate, high or very high-risk prostate cancer, 2022 to 2023 (emulated trial)" },
  ]);
  add("veterans-psma-tx", "treatment-received", "observed",
    "In the veterans cohort, upfront PSMA PET staging was associated with more starts of androgen deprivation than conventional staging.",
    confounding, { confounded: confounding });
}

// PMID 39262180
{
  const add = study("prostate-localised", PROSTATE, [observation("higher-tumour-uptake")], [observation("lower-tumour-uptake")], "active", [
    { id: "brisbane-uptake-fail-cohort", description: "Brisbane development cohort after robot-assisted radical prostatectomy" },
  ]);
  add("brisbane-uptake-fail", "biochemical-or-clinical-failure", "association",
    "The Brisbane model estimated less freedom from biochemical recurrence after surgery with higher tumour uptake.",
    "These are fitted estimates from the model development cohort.");
}

// PMID 39801657
{
  const add = study("prostate-localised", PROSTATE, [observation("survey-treatment-histories")], [], "none", [
    { id: "euproms-pads-ui-cohort", description: "Respondents to the EUPROMS 2.0 one-year follow-up survey after prostate cancer" },
  ]);
  add("euproms-pads-ui", "urinary-incontinence", "description",
    "The proportion reporting no pad or diaper use varied across prostate treatment histories in the follow-up survey.",
    "Survey participation and differences before treatment may account for some of the variation.");
}

// PMID 41311640
{
  const add = study("prostate-localised", PROSTATE, [observation("local-treatment-cohort")], [], "none", [
    { id: "spanish-long-term-os-cohort", description: "Prospective Spanish localized prostate cancer cohort treated with prostatectomy, external beam radiotherapy or brachytherapy" },
  ]);
  add("spanish-long-term-os", "overall-survival", "single",
    "More than half of the original Spanish prostate cohort had died by the long-term assessment.",
    "The death count pools treatments and follow-up was incomplete.");
}

// PMID 42752988
{
  const add = study("prostate-localised", PROSTATE, [procedure("prostate-biopsy")], [], "none", [
    { id: "depromp-biopsy-qol-cohort", description: "Biopsy-naive DEPROMP participants undergoing systematic, MRI-targeted and PSMA-targeted transrectal biopsy at one session" },
  ]);
  add("depromp-biopsy-qol", "quality-of-life", "single",
    "Some DEPROMP participants reported worse quality of life at the interview after prostate biopsy.",
    "The interview cannot separate effects of the diagnosis from effects of biopsy.");
}

// PMID 38261983
{
  const add = study("prostate-localised", PROSTATE, ["apalutamide", strategy("androgen-deprivation")], [strategy("androgen-deprivation")], "active", [
    { id: "presto-recurrence-fail-cohort", description: "Men with high-risk biochemical recurrence after prostatectomy and no metastases on conventional imaging" },
    { id: "presto-recurrence-ae-cohort", description: "Men with high-risk biochemical recurrence after prostatectomy and no metastases on conventional imaging in the safety population" },
  ]);
  add("presto-recurrence-fail", "biochemical-or-clinical-failure", "comparison",
    "At interim analysis, adding apalutamide to androgen deprivation delayed PSA progression or death after prostatectomy.",
    "This composite includes PSA progression before any symptoms.", interim);
  add("presto-recurrence-ae", "adverse-event", "description",
    "Severe hypertension was most frequent in the PRESTO group receiving both apalutamide and abiraterone with prednisone alongside androgen deprivation.",
    treated, {}, { intervention: ["apalutamide", "abiraterone", "prednisone", strategy("androgen-deprivation")], comparator: [strategy("androgen-deprivation")], comparatorKind: "active" });
}

// PMID 41037308
{
  const add = study("prostate-localised", PROSTATE, [radiation("psma-pet-intensified-salvage")], [radiation("standard-salvage")], "active", [
    { id: "pet-salvage-fail-cohort", description: "Randomized PSMAiSRT participants after prostatectomy who proceeded to salvage radiotherapy" },
  ]);
  add("pet-salvage-fail", "biochemical-or-clinical-failure", "comparison",
    "In patients who proceeded to salvage radiation, PET-guided intensification delayed the composite of progression, further therapy or death.",
    "The clock started after radiotherapy and excluded patients who did not proceed to it.");
  add("pet-salvage-ae", "adverse-event", "description",
    "The salvage trial found no clear difference in time to a first severe event with PET-guided intensification.",
    "The wide interval is compatible with substantial differences in harm.");
}

// PMID 41349040
{
  const add = study("prostate-localised", PROSTATE, ["enzalutamide"], ["leuprolide"], "active", [
    { id: "embark-monotherapy-os-cohort", description: "Randomized monotherapy and leuprolide control groups with high-risk nonmetastatic biochemical recurrence", trial: "embark" },
  ]);
  add("embark-monotherapy-os", "overall-survival", "comparison",
    "Overall survival did not clearly differ between enzalutamide alone and leuprolide alone in EMBARK.",
    uncertain, { ...imprecise, ...interim });
}

// PMID 37137444
{
  const add = study("prostate-localised", PROSTATE, [observation("decipher-score")], [], "none", [
    { id: "decipher-dose-prog-cohort", description: "RTOG 0126 patients with intermediate-risk prostate cancer and a biopsy sample passing genomic quality control" },
  ]);
  add("decipher-dose-prog", "clinical-progression", "association",
    "A higher biopsy genomic classifier score was associated with more disease progression in intermediate-risk prostate cancer.",
    marker);
  add("decipher-dose-os", "overall-survival", "association",
    "Higher classifier scores were associated with shorter overall survival after adjustment in the radiotherapy trial.",
    marker, exploratory);
  add("decipher-dose-fail-interaction", "biochemical-or-clinical-failure", "subgroup",
    "The exploratory analysis found no clear interaction between genomic risk and radiation dose for biochemical failure by the Phoenix definition.",
    interaction, exploratory, { intervention: [radiation("escalated-dose")], comparator: [radiation("standard-dose")], comparatorKind: "active" });
}

// PMID 41896701
{
  const add = study("prostate-localised", PROSTATE, [observation("cribriform-positive")], [], "none", [
    { id: "protect-cribriform-fail-cohort", description: "Assigned to upfront prostatectomy and operated per protocol", trial: "protect", containedIn: "protect-itt" },
  ]);
  add("protect-cribriform-fail", "biochemical-or-clinical-failure", "single",
    "In the ProtecT surgery cohort all events on the composite of metastasis, very high PSA or prostate cancer death occurred in men with cribriform disease.",
    "The few events in this selected surgical group cannot establish the effect of surgery.");
}

// PMID 27415448
{
  const add = study("prostate-localised", PROSTATE, [observation("baseline-at-biopsy")], [], "none", [
    { id: "protect-baseline-ui-cohort", description: "Men with clinically localised prostate cancer randomised in ProtecT, completing measures at first biopsy, before treatment", trial: "protect", containedIn: "protect-itt" },
  ]);
  add("protect-baseline-ui", "urinary-incontinence", "single",
    "Most ProtecT respondents reported no urinary incontinence before treatment.",
    "A baseline measurement cannot describe the effects of treatment.");
}

// PMID 33538782
{
  const add = study("prostate-localised", PROSTATE, [strategy("mri-selective-biopsy")], [procedure("systematic-biopsy")], "active", [
    { id: "biopsy-strategy-ae-cohort", description: "Biopsy-naive men with suspected prostate cancer, intention to treat", trial: "nct02936258" },
  ]);
  add("biopsy-strategy-ae", "adverse-event", "description",
    "Fewer men reported adverse events with an MRI strategy allowing biopsy avoidance than with systematic biopsy.",
    "This compares diagnostic strategies and includes men who avoided biopsy.");
}

// PMID 35422134
{
  const add = study("prostate-localised", PROSTATE, [strategy("biennial-psa-invitation")], [], "observation", [
    { id: "goteborg-invitation-pcm-cohort", description: "Eligible men randomized in the Göteborg population-based screening trial", trial: "erspc" },
  ]);
  add("goteborg-invitation-pcm", "prostate-cancer-mortality", "comparison",
    "Prostate cancer mortality was lower in the group invited to repeated PSA screening in Göteborg.",
    invitation);
  add("goteborg-invitation-os", "overall-survival", "comparison",
    "At the earlier follow-up in Göteborg, all-cause mortality did not clearly differ by invitation to screening.",
    "The follow-up interval differs from that of the later prostate cancer mortality estimate.", imprecise);
}

// PMID 42255253
{
  const add = study("prostate-localised", PROSTATE, [strategy("psma-pet-staging")], [strategy("sodium-fluoride-pet-staging")], "active", [
    { id: "prisma-staging-pfs-cohort", description: "PRISMA-PET analyzed patients with newly diagnosed prostate cancer requiring staging" },
  ]);
  add("prisma-staging-pfs", "progression-free-survival", "comparison",
    "PRISMA-PET found no clear difference in progression-free survival between PSMA and sodium fluoride imaging strategies.",
    uncertain, imprecise);
}

// PMID 40214032
{
  const add = study("prostate-localised", PROSTATE, [procedure("prostate-biopsy")], [], "none", [
    { id: "barcode-sepsis-ae-cohort", description: "High-polygenic-risk BARCODE1 participants who underwent prostate biopsy" },
  ]);
  add("barcode-sepsis-ae", "adverse-event", "single",
    "Sepsis requiring admission occurred after biopsy in the high polygenic risk screening cohort.",
    "This proportion covers only people who underwent biopsy.");
}

// PMID 41240091
{
  const add = study("prostate-localised", PROSTATE, [strategy("psma-pet-staging")], [], "none", [
    { id: "dktk-imaging-tx-cohort", description: "Patients in the imaging dataset who did not have surgery", trial: "nct03362359", containedIn: "dktk-imaging-ae-cohort" },
    { id: "dktk-imaging-ae-cohort", description: "The German Cancer Consortium (DKTK) multi-center prospective phase 1/2 68Ga-PSMA-11 PET-imaging trial in newly-diagnosed high-risk prostate cancer — All patients who received the tracer", trial: "nct03362359" },
  ]);
  add("dktk-imaging-tx", "treatment-received", "single",
    "Among patients who did not have planned surgery, previously unrecognised metastases on PSMA PET accounted for some changes in management.",
    "The denominator excludes people who went ahead with surgery.");
  add("dktk-imaging-ae", "adverse-event", "single",
    "Treatment-emergent events were recorded after administration of the imaging tracer.",
    "The timing of an event does not establish that the tracer caused it.");
}

// PMID 41160819
{
  const add = study("prostate-localised", PROSTATE, [strategy("repeat-psa-invitation")], [], "observation", [
    { id: "erspc-long-pcm-cohort", description: "ERSPC core-age participants aged 55 to 69 at randomization, excluding French centers", trial: "erspc" },
  ]);
  add("erspc-long-pcm", "prostate-cancer-mortality", "comparison",
    "Long-term prostate cancer mortality was lower among men invited to repeat PSA screening in the core age group.",
    invitation);
}

// PMID 38664019
{
  const add = study("prostate-localised", PROSTATE, [strategy("psma-pet-before-radiation")], [strategy("conventional-staging-before-radiation")], "active", [
    { id: "staging-before-rt-pfs-cohort", description: "Patients included in the primary endpoint analysis (24 PSMA PET/CT, 28 control)", trial: "nct04457245" },
  ]);
  add("staging-before-rt-pfs", "progression-free-survival", "description",
    "The small trial found no clear difference in progression-free survival with or without PSMA PET before radiation.",
    "The small analysed groups do not establish equivalence between staging approaches.");
}

// PMID 39847361
{
  const add = study("rectal-neoadjuvant", rect, [procedure("transanal-tme")], [procedure("laparoscopic-tme")], "active", [
    { id: "tme-route-dfs-cohort", description: "1089 patients with clinical stage I to III mid-low rectal cancer in the primary analysis set (544 transanal, 545 laparoscopic TME)" },
  ]);
  add("tme-route-dfs", "disease-free-survival", "description",
    "The rectal cancer trial reported disease-free survival after both transanal and laparoscopic total mesorectal excision.",
    "The reported rates alone cannot establish equivalence of the techniques.");
}

// PMID 42141911
{
  const add = study("rectal-neoadjuvant", rect, [procedure("transanal-irrigation")], [strategy("supportive-care")], "active", [
    { id: "irrigation-harm-persistent-cohort", description: "40 analysed patients with major low anterior resection syndrome at least 12 months after surgery (19 irrigation, 21 supportive care)" },
    { id: "irrigation-harm-ae-cohort", description: "Transanal irrigation for low anterior resection syndrome treatment — 19 patients assigned to transanal irrigation", containedIn: "irrigation-harm-persistent-cohort" },
  ]);
  add("irrigation-harm-persistent", "persistent-symptoms", "comparison",
    "Fewer patients continued to have major bowel symptoms after rectal surgery with transanal irrigation than with supportive care.",
    "This was an exploratory analysis of a small trial.", exploratory);
  add("irrigation-harm-ae", "adverse-event", "single",
    "Some patients assigned transanal irrigation for bowel dysfunction after rectal surgery experienced complications.",
    "The intervention arm alone does not establish comparative safety.", {}, { intervention: [procedure("transanal-irrigation")], comparator: [], comparatorKind: "none" });
}

// PMID 33482121
{
  const add = study("sclc-treatment", small, [observation("inflamed-subtype")], [observation("other-subtypes")], "active", [
    { id: "inflamed-sclc-os-cohort", description: "IMpower133 patients assigned atezolizumab with chemotherapy and classified by subtype" },
  ]);
  add("inflamed-sclc-os", "overall-survival", "withinArm",
    "In the atezolizumab and chemotherapy arm, the inflamed small-cell subtype was associated with longer overall survival than other subtypes.",
    marker, exploratory);
}

// PMID 31717320
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemotherapy")], [], "none", [
    { id: "sequencing-neo-pcr-cohort", description: "Patients with triple-negative breast cancer given anthracycline and taxane-based neoadjuvant chemotherapy" },
  ]);
  add("sequencing-neo-pcr", "pathologic-complete-response", "single",
    "A minority of patients in the targeted sequencing series had a complete pathological response after chemotherapy.",
    responseLimit);
}

// PMID 32895401
{
  const add = study("tnbc-residual", neo, [observation("residual-tumour")], [observation("complete-response")], "active", [
    { id: "plasma-neo-dna-cohort", description: "Patients with TNBC and an evaluable blood draw before cycle two" },
  ]);
  add("plasma-neo-dna", "ctdna-detection", "association",
    "Early circulating tumour DNA detection was more frequent in patients who later had residual disease at surgery.",
    "The comparison groups were formed by later response and cannot establish a benefit from changing therapy.");
}

// PMID 36405725
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemotherapy")], [], "none", [
    { id: "peptide-neo-pcr-cohort", description: "Evaluable patients with stage II to III triple-negative breast cancer given neoadjuvant chemotherapy" },
  ]);
  add("peptide-neo-pcr", "pathologic-complete-response", "single",
    "Most evaluable patients in the peptide study had a complete pathological response after neoadjuvant chemotherapy.",
    "The small evaluable group does not establish how accurately a peptide assay predicts response.");
}

// PMID 36831368
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-systemic-therapy")], [], "none", [
    { id: "dynamic-mri-pcr-cohort", description: "100 patients with stage I to III triple-negative breast cancer with DCE MRI at three timepoints" },
  ]);
  add("dynamic-mri-pcr", "pathologic-complete-response", "single",
    "About half of the patients with serial breast MRI had a complete pathological response.",
    "Having scans at every time point may select a different group from all treated patients.");
}

// PMID 38254917
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemotherapy")], [], "none", [
    { id: "paired-tumours-orr-cohort", description: "10 patients with matched pre- and post-chemotherapy tumors" },
  ]);
  add("paired-tumours-orr", "objective-response", "single",
    "Some patients with paired tumour specimens had no clinical response to chemotherapy by imaging criteria.",
    "Requiring tissue after treatment can exclude patients with the deepest responses.");
}

// PMID 40069763
{
  const add = study("tnbc-residual", neo, ["pembrolizumab", strategy("chemotherapy")], [], "none", [
    { id: "matched-pembro-pcr-cohort", description: "Patients with matched baseline and on-treatment samples (pooled cohorts)", trial: "nct02622074" },
  ]);
  add("matched-pembro-pcr", "pathologic-complete-response", "single",
    "Most participants with matched samples had a complete pathological response after pembrolizumab and chemotherapy.",
    "This pooled analysis selected participants with tissue available at both visits.", exploratory);
}

// PMID 40833777
{
  const add = study("tnbc-residual", breast, [observation("triple-negative")], [observation("luminal")], "active", [
    { id: "kornelia-response-orr-cohort", description: "Patients with HER2-negative breast cancer analysed for circulating immune cells in the KORNELIA trial", trial: "nct04061863" },
  ]);
  add("kornelia-response-orr", "objective-response", "single",
    "In the KORNELIA treatment cohort, responses were recorded in both triple-negative and luminal breast cancer.",
    marker);
}

// PMID 41411609
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-systemic-therapy")], [], "none", [
    { id: "imaging-neo-pcr-cohort", description: "264 patients with stage I to III triple-negative breast cancer in the ARTEMIS trial" },
  ]);
  add("imaging-neo-pcr", "pathologic-complete-response", "single",
    "Just under half of patients in the imaging and tumour biomarker cohort had a complete pathological response.",
    "A cohort response rate cannot establish how well a model predicts individual responses.");
}

// PMID 33633150
{
  const add = study("tnbc-residual", tn, [observation("higher-cd8-infiltration")], [observation("lower-cd8-infiltration")], "active", [
    { id: "tcga-infiltration-os-cohort", description: "TCGA triple-negative breast cancer cases with RNA-Seq" },
  ]);
  add("tcga-infiltration-os", "overall-survival", "association",
    "In the TCGA analysis of triple-negative breast cancer, greater estimated cytotoxic T cell infiltration was associated with longer overall survival.",
    marker, exploratory);
}

// PMID 34253579
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemotherapy")], [], "none", [
    { id: "artemis-response-pcr-cohort", description: "105 patients with stage I to III triple-negative breast cancer in ARTEMIS", trial: "nct02276443" },
  ]);
  add("artemis-response-pcr", "pathologic-complete-response", "single",
    "Fewer than half of the ARTEMIS cohort had a complete pathological response to chemotherapy.",
    responseLimit);
}

// PMID 40421023
{
  const add = study("tnbc-residual", neo, [strategy("neoadjuvant-chemoimmunotherapy")], [], "none", [
    { id: "chemoimmune-neo-pcr-cohort", description: "112 patients with early-stage TNBC after neoadjuvant chemoimmunotherapy" },
  ]);
  add("chemoimmune-neo-pcr", "pathologic-complete-response", "single",
    "About half of patients in this early triple-negative breast cancer cohort had a complete pathological response after chemoimmunotherapy.",
    responseLimit);
}

// PMID 34580291
{
  const add = study("tnbc-residual", tn, [observation("immune-excluded-phenotype")], [], "none", [
    { id: "excluded-immune-os-cohort", description: "Untreated primary triple-negative breast cancer, lymph-node negative (Cohort A)" },
  ]);
  add("excluded-immune-os", "overall-survival", "association",
    "The overall survival estimate for the immune-excluded phenotype in node-negative disease was imprecise.",
    "The interval includes no association and the reference phenotype is not specified in the reported estimate.");
}

// PMID 34173924
{
  const add = study("tnbc-residual", neo, ["docetaxel", "carboplatin"], [], "none", [
    { id: "docetaxel-carboplatin-pcr-cohort", description: "Evaluable patients with clinical stage II to III triple-negative breast cancer given neoadjuvant docetaxel and carboplatin", overlapsWith: ["docetaxel-carboplatin-ae-cohort"] },
    { id: "docetaxel-carboplatin-ae-cohort", description: "All patients who received at least 1 cycle of chemotherapy" },
  ]);
  add("docetaxel-carboplatin-pcr", "pathologic-complete-response", "single",
    "Just under half of evaluable patients had a complete pathological response after docetaxel and carboplatin.",
    responseLimit);
  add("docetaxel-carboplatin-ae", "adverse-event", "single",
    "Severe anaemia occurred during neoadjuvant docetaxel and carboplatin.",
    noControl);
}

// PMID 41708868
{
  const add = study("tnbc-residual", tn, [strategy("individualised-neoantigen-vaccine")], [], "none", [
    { id: "adjuvant-rna-rfs-cohort", description: "Patients with early-stage triple-negative breast cancer after standard therapy, individualized neoantigen vaccine arm", trial: "nct02316457", containedIn: "adjuvant-rna-ae-cohort" },
    { id: "adjuvant-rna-ae-cohort", description: "Patients who received at least one dose of the individualized neoantigen vaccine and are included in the safety table", trial: "nct02316457" },
  ]);
  add("adjuvant-rna-rfs", "recurrence-free-survival", "single",
    "Most evaluable patients with early triple-negative disease remained relapse-free at follow-up after vaccination.",
    "The vaccinated patients had already received standard therapy.", exploratory);
  add("adjuvant-rna-ae", "adverse-event", "single",
    "Severe fever occurred in the individualised vaccine safety cohort.",
    "This describes patients who received a dose and does not estimate excess risk.");
}

// PMID 39298718
{
  const add = study("tnbc-residual", breastNeo, ["pembrolizumab", radiation("preoperative-radiation"), strategy("chemotherapy")], [], "none", [
    { id: "pearl-neo-pcr-cohort", description: "Patients with stage I to III triple-negative or high-risk hormone receptor-positive/HER2-negative breast cancer receiving pembrolizumab plus radiation before neoadjuvant chemotherapy", trial: "nct03366844" },
    { id: "pearl-neo-ae-cohort", description: "PEARL — All enrolled patients", trial: "nct03366844" },
  ]);
  add("pearl-neo-pcr", "pathologic-complete-response", "single",
    "PEARL reported complete pathological responses in both triple-negative and hormone receptor-positive disease.",
    "Response within these groups cannot isolate the contribution of radiation.");
  add("pearl-neo-ae", "adverse-event", "single",
    "Severe toxicities occurred in the PEARL cohort receiving pembrolizumab and radiation before chemotherapy.",
    "The study cannot assign the excess toxicity to a particular component.");
}

// PMID 29310602
{
  const add = study("tnbc-residual", tn, [observation("higher-nodal-ratio")], [observation("lower-nodal-ratio")], "active", [
    { id: "node-ratio-os-cohort", description: "Clinical and pathological factors influencing survival in a large cohort of triple-negative breast cancer patients — 319 node-positive triple-negative breast cancers" },
  ]);
  add("node-ratio-os", "overall-survival", "association",
    "A high ratio of involved nodes was associated with shorter overall survival in node-positive triple-negative breast cancer.",
    "The ratio also depends on how many nodes were removed and examined.", exploratory);
}

// PMID 40596034
{
  const add = study("tnbc-residual", tn, [observation("no-remission")], [observation("complete-response")], "active", [
    { id: "seer-response-os-cohort", description: "Nomogram for the prediction of the prognosis of patients with triple-negative invasive ductal carcinoma of breast after neoadjuvant chemotherapy — Training group of SEER patients (n = 2501)" },
  ]);
  add("seer-response-os", "overall-survival", "association",
    "In the SEER training cohort, no remission after neoadjuvant chemotherapy was associated with shorter overall survival than complete response.",
    "A model fitted on the training cohort needs validation in other patients.");
}

// PMID 40675986
{
  const add = study("tnbc-residual", tn, [observation("ba-communities-all-score")], [], "none", [
    { id: "spatial-score-os-cohort", description: "Patients with triple-negative breast cancer in the Baylor Scott and White discovery cohort (26 Black American, 31 White American)" },
  ]);
  add("spatial-score-os", "overall-survival", "association",
    "In the discovery cohort, a higher spatial community score was associated with shorter overall survival after adjustment.",
    "An exploratory tissue score from a small discovery cohort needs independent validation.");
}

// PMID 42291245
{
  const add = study("tnbc-residual", tn, [observation("higher-panel-expression")], [], "none", [
    { id: "immune-panel-rfs-cohort", description: "220 patients with TNBC and survival data in the KM Plotter database" },
  ]);
  add("immune-panel-rfs", "recurrence-free-survival", "association",
    "Higher expression of the immune gene panel was associated with longer relapse-free survival in triple-negative breast cancer.",
    marker, exploratory);
}

// PMID 41463184
{
  const add = study("tnbc-residual", neo, ["pembrolizumab", strategy("chemotherapy")], [strategy("chemotherapy")], "active", [
    { id: "matched-neoadjuvant-pcr-cohort", description: "Propensity-matched patients with non-metastatic triple-negative breast cancer treated with neoadjuvant therapy at one centre" },
  ]);
  add("matched-neoadjuvant-pcr", "pathologic-complete-response", "observed",
    "In a matched cohort, complete pathological response was more common with pembrolizumab and chemotherapy than with chemotherapy alone.",
    confounding, { confounded: confounding });
}

// PMID 28270498
{
  const add = study("tnbc-residual", neo, ["everolimus", "cisplatin", "paclitaxel"], ["cisplatin", "paclitaxel"], "active", [
    { id: "everolimus-neo-pcr-cohort", description: "Stage II/III triple-negative breast cancer, intention to treat", trial: "nct00930930" },
    { id: "everolimus-neo-ae-cohort", description: "A Randomized Phase II Neoadjuvant Study of Cisplatin, Paclitaxel With or Without Everolimus in Patients with Stage II/III Triple-Negative Breast Cancer (TNBC) — All treated patients", trial: "nct00930930" },
  ]);
  add("everolimus-neo-pcr", "pathologic-complete-response", "comparison",
    "The trial did not show an increase in complete pathological response with the addition of everolimus to cisplatin and paclitaxel.",
    uncertain);
  add("everolimus-neo-ae", "adverse-event", "description",
    "Severe neutropenia without fever was more frequent with everolimus than with placebo alongside chemotherapy.",
    treated);
}

// PMID 31069589
{
  const add = study("tnbc-residual", neo, [strategy("weekly-carboplatin-and-neoadjuvant-chemotherapy")], [], "none", [
    { id: "weekly-carboplatin-pcr-cohort", description: "63 patients with stage II or III triple-negative breast cancer, intention-to-treat" },
    { id: "weekly-carboplatin-ae-cohort", description: "Patients treated with weekly paclitaxel and carboplatin followed by epirubicin and cyclophosphamide" },
  ]);
  add("weekly-carboplatin-pcr", "pathologic-complete-response", "single",
    "Just over half of patients had a complete pathological response with the weekly carboplatin regimen.",
    responseLimit);
  add("weekly-carboplatin-ae", "adverse-event", "single",
    "Severe neutropenia was common with the weekly carboplatin regimen.",
    "The combination does not isolate the marrow toxicity of carboplatin.");
}

// PMID 40467898
{
  const add = study("tnbc-residual", neo, ["atezolizumab", strategy("perioperative-regimen")], [strategy("placebo-and-preoperative-chemotherapy")], "active", [
    { id: "impassion-follow-up-efs-cohort", description: "Patients with stage II/III triple-negative breast cancer", trial: "impassion031", overlapsWith: ["impassion031-atezolizumab"] },
  ]);
  add("impassion-follow-up-efs", "event-free-survival", "comparison",
    "The perioperative atezolizumab event-free survival estimate favoured the combination but included no difference.",
    uncertain, imprecise);
  add("impassion-follow-up-os", "overall-survival", "comparison",
    "The overall survival estimate with perioperative atezolizumab also remained inconclusive.",
    uncertain, imprecise);
}

// PMID 32966830
{
  const add = study("tnbc-residual", neo, ["atezolizumab", strategy("neoadjuvant-chemotherapy")], [strategy("placebo-and-neoadjuvant-chemotherapy")], "active", []);
  add("impassion-pathology-pcr", "pathologic-complete-response", "comparison",
    "Complete pathological response was more frequent with atezolizumab and chemotherapy than with placebo and chemotherapy.",
    "The later follow-up concerns the same participants and measures different outcomes.");
}

// PMID 33242536
{
  const add = study("tnbc-residual", neo, ["olaparib"], [], "none", [
    { id: "olaparib-primary-orr-cohort", description: "Patients with unselected primary triple-negative breast cancer larger than 2 cm", trial: "nct02624973" },
  ]);
  add("olaparib-primary-orr", "objective-response", "single",
    "More than half of the patients with primary triple-negative disease had an objective response to olaparib alone.",
    responseLimit);
}

// Previously identified results. Reuse the original bindings, including the
// narrower populations and clocks of the trial-specific analyses.
function existing(name: string, bindings: ResultBindingInput[]) {
  return (result: string, reading: Reading, statement: string, limit: string, applicability: Notes = {}) => {
    const binding = bindings.find(b => b.result === result);
    if (!binding) throw new Error("Missing original binding for " + result);
    report(additions(name), binding, reading, statement, limit, applicability);
  };
}
const breastReport = existing("tnbc-residual", breastBindings);
const radiationReport = study("breast-radiotherapy", breast, [radiation("breast-radiotherapy")],
  [strategy("no-radiotherapy-or-more-surgery")], "active", []);
radiationReport("ebctcg-2005-non-bc-mortality-rr-rt", "adverse-event", "description",
  "In the historical pooled trials, mortality from causes other than breast cancer was higher with radiotherapy than with no radiotherapy or more surgery.",
  "The analysis includes older radiation techniques and combines different control treatments.");
breastReport("symmans-rfs-hr-per-rcb-unit-tnbc-full-model", "association",
  "A higher residual cancer burden index was associated with shorter recurrence-free survival in the multivariable triple-negative analysis.",
  marker);
breastReport("ma-henan-dfs-hr-capecitabine-adjusted", "observed",
  "In the Ma et al. Henan observational cohort of residual triple-negative breast cancer, adjuvant capecitabine was associated with longer disease-free survival after multivariable adjustment (adjusted hazard ratio 0.60, 95% CI 0.37 to 0.97; P = 0.036).",
  confounding, { confounded: confounding });
breastReport("create-x-dfs-hr-itt", "comparison",
  "In CREATE-X (all HER2-negative residual invasive breast cancer after neoadjuvant chemotherapy), adjuvant capecitabine improved disease-free survival over control (hazard ratio 0.70, 95% CI 0.53 to 0.92; P = 0.01; 5-year rate 74.1% versus 67.6%).",
  "The overall estimate includes hormone receptor-positive disease as well as triple-negative disease.");
breastReport("create-x-dfs-5y-itt", "description",
  "In CREATE-X (all HER2-negative residual invasive breast cancer), 5-year disease-free survival was 74.1% with adjuvant capecitabine versus 67.6% with control treatment.",
  companion);
breastReport("create-x-os-5y-itt", "description",
  "In CREATE-X (all HER2-negative residual invasive breast cancer), 5-year overall survival was 89.2% with adjuvant capecitabine versus 83.6% with control treatment.",
  companion);
breastReport("create-x-dfs-rate-tnbc", "subgroup",
  "In the triple-negative subgroup of CREATE-X (residual invasive disease), reported disease-free survival was 69.8% with capecitabine versus 56.1% with control (hazard ratio 0.58, 95% CI 0.39 to 0.87; time point not stated in the subgroup sentence).",
  subset, subgroup);
breastReport("create-x-os-rate-tnbc", "description",
  "In the triple-negative subgroup of CREATE-X (residual invasive disease), reported overall survival was 78.8% with capecitabine versus 70.3% with control (hazard ratio 0.52, 95% CI 0.30 to 0.90; time point not stated in the subgroup sentence).",
  subset, subgroup);
breastReport("a-brave-dfs-hr-itt", "comparison",
  "In A-BRAVE (high-risk early triple-negative breast cancer), adjuvant avelumab did not significantly improve disease-free survival over observation in the intention-to-treat population (hazard ratio 0.81, 95% CI 0.61 to 1.09; P = 0.172; 3-year disease-free survival 68.3% versus 63.2%).",
  uncertain, imprecise);
breastReport("a-brave-dfs-3y-itt", "description",
  "In A-BRAVE (high-risk early triple-negative breast cancer, intention-to-treat population), 3-year disease-free survival was 68.3% with adjuvant avelumab versus 63.2% with observation.",
  companion);
breastReport("a-brave-dfs-3y-stratum-b", "description",
  "In the residual-disease stratum (stratum B) of A-BRAVE, 3-year disease-free survival was 66.9% with adjuvant avelumab versus 60.7% with observation.",
  "The reported proportions alone do not establish benefit in this stratum.");
breastReport("keynote-522-efs-36m-itt", "description",
  "In KEYNOTE-522 (stage II or III triple-negative breast cancer), estimated 36-month event-free survival was 84.5% (95% CI 81.7 to 86.9) with pembrolizumab plus chemotherapy versus 76.8% (95% CI 72.2 to 80.7) with placebo plus chemotherapy.",
  "The trial compared the full treatment strategies and cannot isolate the contribution after surgery.");

// Limitations on results already cited elsewhere. Target the result so that
// every claim relying on that estimate carries the same qualification.
function qualify(slice: string, result: string, statement: string) {
  additions(slice).defeaters.push({
    id: result + "-interpretation-limit", target: { result }, basis: { result },
    status: "residual", kind: "undercutting", statement,
  });
}

qualify("mastectomy-type", "mst-california",
  "This registry comparison cannot separate the choice of bilateral surgery from differences in the patients choosing it.");
qualify("mastectomy-type", "mst-dutch",
  "The conservation group also received radiotherapy, so the comparison cannot isolate the effect of surgery.");
qualify("mastectomy-type", "mst-posh",
  "A comparison of carriers with non-carriers cannot establish the effect of preventive surgery in carriers.");
qualify("mastectomy-type", "mst-mri-distance",
  "The distance analysis is restricted to people with MRI available and cannot establish a universal cut-off for nipple preservation.");
qualify("mastectomy-type", "mst-distance-local",
  "Matching cannot remove unmeasured differences between people selected for nipple preservation at different tumour distances.");
qualify("mastectomy-type", "mst-sweden",
  "The groups differ in both surgery and radiation exposure, even after adjustment for recorded patient characteristics.");
qualify("mastectomy-type", "mst-young-risk",
  "The retrospective comparison is vulnerable to differences in which young carriers went on to risk-reducing surgery.");
qualify("mastectomy-type", "mst-skin-local",
  "The skin preservation studies were observational. Selection for immediate reconstruction could affect the comparison.");
qualify("mastectomy-type", "mst-tnbc",
  "Pooling local recurrence odds does not correct for differences in which tumours could be treated with breast conservation.");
qualify("mastectomy-type", "mst-carrier-cpm",
  "The observed difference in breast cancer mortality may reflect selection for contralateral surgery or differences in other treatment.");
qualify("mastectomy-type", "mst-young",
  "The pooled estimates from young patients do not establish that the operations are interchangeable for every tumour.");
qualify("breast-radiotherapy", "brt-fabrec",
  "Physical well-being in participants with paired assessments after implant or expander reconstruction may differ from that of people missing follow-up.");
qualify("breast-radiotherapy", "brt-rtog",
  "A recurrence in the treated breast is only one pattern of relapse. This measure excludes distant recurrence.");
qualify("breast-survivorship", "bsurv-soft-bcfi",
  "The breast cancer-free interval in premenopausal patients does not measure the burden of symptoms caused by ovarian suppression.");
qualify("breast-survivorship", "bsurv-givio-deaths",
  "The mortality comparison does not establish whether different follow-up schedules affect reassurance or distress.");
qualify("breast-survivorship", "wave11i-asco-2025-fertility-gnrha-comparison",
  "The recommendation distinguishes ovarian suppression from established fertility preservation methods. It does not estimate an individual chance of live birth.");
qualify("tnbc-residual", "wave11i-esmo-ctdna-mrd-utility-comparison",
  "Detecting molecular relapse earlier does not establish that starting treatment on the basis of that test helps patients.");
qualify("gallbladder-polyp", "gbpolyp-babu",
  "The share of polyps found to be malignant in the reviewed studies need not match the risk for an incidental finding on a routine scan.");
qualify("gallbladder-polyp", "gbpolyp-bhatt",
  "An association with sessile shape cannot establish the benefit of operating on the basis of shape alone.");
qualify("metastatic-colorectal", "mcrc-code-os",
  "The interval for overall survival includes both lower and higher mortality with the combination than with investigator choice.");
qualify("uveal-melanoma", "um-coms-vision-20-200",
  "The acuity threshold does not capture smaller losses of vision or the impact on activities that depend on both eyes.");
qualify("glioblastoma-mgmt", "gbm-hegi-prognosis",
  "A prognostic comparison by methylation status across treatment groups does not test whether chemotherapy benefit differs by methylation.");
qualify("vulvar-cancer", "vul-v1-dss",
  "The sentinel node comparison concerns selected unifocal vulvar cancers and cannot establish outcomes in multifocal disease.");
qualify("melanoma-io", "checkmate-067-os-6-5y-braf-mutant",
  "The survival proportion in the mutation subgroup is not a test of whether mutation status modifies treatment benefit.");
qualify("hr-positive-cdk46", "monarche-grade3plus-ae-2022",
  "The severe event proportion combines different toxicities and does not describe how long they persisted.");
qualify("mpn-treatment", "mpn-comfort2-svr35-48w",
  "A reduction in spleen volume does not establish how much symptoms improved or whether the effect persisted.");
qualify("thyroid-treatment", "thy-hilo-ablation-activity",
  "Successful remnant ablation is an early outcome and cannot by itself show that thyroid cancer is less likely to recur.");
qualify("mpn-treatment", "mpn-response-composite-32w",
  "The combined endpoint requires both haematocrit control and a spleen response. It does not estimate either outcome separately.");
qualify("pcnsl-treatment", "pcnsl-matrix-doublet",
  "Remission in assessable patients at the initial randomisation cannot establish the durability of response after consolidation.");
qualify("mpn-treatment", "mpn-response2-hct-28w",
  "Haematocrit control in patients without palpable splenomegaly does not measure prevention of thrombosis.");
qualify("thyroid-treatment", "thy-l531-tolerability",
  "Time bothered by side effects while on treatment excludes the experience after discontinuation.");
qualify("sclc-treatment", "sclc-auperin-os",
  "The pooled radiation comparison was restricted to patients in complete remission and cannot settle the question after a partial response.");
qualify("gist-treatment", "gist-s0033-pfs",
  "A median time to progression or death cannot describe differences in the tails of the curves.");
qualify("nsclc-resected", "lace-os-hr-all",
  "The pooled postoperative estimate averages over stages and cannot establish the size of benefit at each stage.");
qualify("aml-mds-treatment", "mds-aza-001-os",
  "The overall comparison with conventional care cannot establish the effect against each individual conventional regimen.");
qualify("prostate-localised", "eortc22961-os",
  "A comparison of different durations of hormone suppression does not estimate the effect of omitting suppression entirely.");
qualify("vulvar-cancer", "vul-gog37-six-year",
  "Overall mortality includes deaths from other causes and can differ from the pattern for vulvar cancer deaths alone.");
qualify("biliary-tract-treatment", "btc-abc02-os",
  "The survival estimate pools biliary tract sites and need not apply equally to each primary site.");
qualify("colon-adjuvant", "sargent-dfs-hr-pmmr",
  "The estimate in repair-proficient tumours cannot establish the effect of fluorouracil in repair-deficient disease.");
qualify("neuroendocrine-treatment", "net-radiant3-pfs",
  "Delayed progression in pancreatic neuroendocrine tumours does not establish a gain in overall survival.");
qualify("glioblastoma-mgmt", "gbm-noa-os",
  "The trial included older patients meeting its performance requirement. The result may not apply to frailer patients.");
qualify("colon-adjuvant", "accent-oxaliplatin-dfs-hr-age70-2013",
  "The interval in older participants includes no difference and does not by itself show that the effect varies by age.");
qualify("glioblastoma-mgmt", "gbm-rtog-os",
  "The interval does not rule out worse overall survival with bevacizumab added to chemoradiation.");
qualify("adrenocortical-carcinoma", "acc-galacctic-os",
  "Similar observed medians do not establish equivalence in advanced disease that could not be treated locally.");
qualify("metastatic-colorectal", "mcrc-raise-os",
  "The estimate after prior treatment cannot establish the effect of the same regimen as initial therapy.");
qualify("breast-axilla-nodal-rt", "axrt-ma20",
  "A disease-free survival comparison cannot establish whether the extra radiation improves overall survival.");
qualify("breast-axilla-nodal-rt", "axrt-eortc",
  "The regional radiation comparison covers selected tumour locations or nodal involvement and cannot be extended to all lateral node-negative cancers.");
qualify("ovarian-recurrent", "ovrec-oceans-os-hr",
  "A lack of clear separation in overall survival does not exclude differences in the timing of progression.");
qualify("ovarian-recurrent", "ovrec-solo2-pfs-hr",
  "Investigator-assessed progression depends on assessment timing and does not measure survival after progression.");
qualify("metastatic-hrpos", "mhrpos-pal2-pfs",
  "This estimate concerns initial treatment of advanced disease in postmenopausal women and cannot establish efficacy after progression on another inhibitor.");
qualify("metastatic-hrpos", "mhrpos-m3-pfs",
  "The comparison with an aromatase inhibitor alone cannot rank abemaciclib against other drugs in its class.");
qualify("soft-tissue-sarcoma", "sts-eri-lms-os",
  "The comparison in leiomyosarcoma cannot establish the effect of eribulin in other sarcoma subtypes.");
qualify("pancreatic-first", "panc-polo-pfs-hr",
  "A maintenance comparison after disease control on platinum cannot tell us what to give when disease progresses on platinum.");
qualify("gastric-gej-treatment", "gge-msi-os",
  "The wide interval in the high-instability subgroup leaves both benefit and harm possible.");
qualify("metastatic-prostate", "card-rpfs",
  "The imaging endpoint cannot show how soon patients noticed a change in pain or daily function.");
