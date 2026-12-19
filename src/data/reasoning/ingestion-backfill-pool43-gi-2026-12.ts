/** Full-text outcomes in pretreated colorectal, biliary and pancreatic cancer and first-line upper GI trials. */
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { later } from "./metastatic-colorectal/situations";
import { biliary } from "./biliary-tract-treatment/situations";
import { UNRESECTABLE } from "./pancreatic-first/situations";
import { cpsFive, negative, positive, toga } from "./gastric-gej-treatment/situations";
import { arms as gastricArms } from "./gastric-gej-treatment/bindings";

const colorectal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p43-mono", trial: "nct04585035", n: 26, description: "KRAS G12C metastatic colorectal cancer treated with garsorasib alone after resistance or intolerance to standard therapy." },
    { id: "p43-combo", trial: "nct04585035", n: 42, description: "KRAS G12C metastatic colorectal cancer treated with garsorasib and cetuximab after progression on standard therapy." },
  ],
};

const basket = "destiny-pantumor02";
const duct: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p43-btc", trial: basket, n: 41, containedIn: "ovrec-dpt02-all", description: "DESTINY-PanTumor02, treated biliary tract cohort including ampullary, gallbladder and bile duct cancers." },
    { id: "p43-btc-ihc", trial: basket, n: 16, containedIn: "p43-btc", description: "Biliary tract cancers with central HER2 IHC 3+ staining." },
  ],
};
const pancreas: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p43-pc", trial: basket, n: 25, containedIn: "ovrec-dpt02-all", description: "DESTINY-PanTumor02, treated pancreatic cancer cohort. Recruitment closed under the protocol futility rule." },
    { id: "p43-pc-ihc", trial: basket, n: 19, containedIn: "p43-pc", description: "Pancreatic cancers with central HER2 IHC 2+ staining." },
  ],
};
const gastric: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p43-toga-scored", trial: "toga", containedIn: "gge-toga-analysis", description: "ToGA participants with a HER2 staining score available for the exploratory comparison." },
    { id: "p43-toga-low", trial: "toga", containedIn: "p43-toga-scored", description: "ToGA lower expression group with HER2 IHC 0 or 1+ and positive FISH." },
    { id: "p43-cm-measurable", trial: "checkmate-649", containedIn: "gge-cm", description: "CheckMate 649 participants with baseline target lesion measurements on blinded independent central review." },
    { id: "p43-cm-measurable-high", trial: "checkmate-649", containedIn: ["p43-cm-measurable", "gge-cm-high"], description: "CheckMate 649 participants with central target lesion measurements and PD-L1 combined positive score of at least 5." },
  ],
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;

// Keep the original bindings and claim IDs. Pool 522 binds the four-year results.
const updatedResults = new Map([
  ["p43-cm-os-all", "40632415-all-os"],
  ["p43-cm-pfs-all", "40632415-all-pfs"],
  ["p43-cm-os", "40632415-five-median-os"],
  ["p43-cm-pfs", "40632415-five-median-pfs"],
  ["p43-cm-any-severe", "40632415-safety-severe"],
]);

// Group repeated estimates only within the same cohort, endpoint, treatment and analysis.
function report(slice: SliceAddition, prefix: string, situation: Situation, treatment: Treatment,
  noControl?: string, applicability: Record<string, string> = {}, subgroup = false) {
  const { intervention, comparator, regimen, assay } = treatment;
  return (keys: string[], endpoint: Endpoint, statement: string, limit: string) => {
    const results = keys.map(key => prefix + key);
    const id = results[0] + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    const comparison = !noControl && (endpoint === os || endpoint === pfs);
    const inference = noControl ? "single-arm" : !comparison ? "rate-description"
      : subgroup ? "randomized-subgroup" : "randomized-comparison";
    for (const result of results) slice.bindings.push({ result, population: situation, endpoint, ...treatment });
    const cited = results.map(result => updatedResults.get(result) ?? result);
    const updatedSubgroup = subgroup && updatedResults.has(results[0]);
    slice.claims.push({
      id, kind: safety ? "safety" : comparison && !updatedSubgroup ? "effect" : "rate",
      situation, statement, intervention, comparator, regimen, assay, outcome: { endpoint },
      evidence: cited.map((result, i) => ({
        result, direction: "supports", inference,
        applicability: prefix === "p43-toga-low-" && keys[i].endsWith("-hr")
          ? { ...applicability, imprecise: "The confidence interval includes no difference and is compatible with benefit or harm." }
          : subgroup && result !== results[i] ? { ...applicability, subgroup: limit } : applicability,
        ...(i > 0 && { overlapNote: "These estimates come from the same participants and cannot independently confirm each other." }),
      })),
    });
    const target = { claim: id };
    const basis = { result: cited[0] };
    if (noControl) slice.defeaters.push({
      id: id + "-no-control", kind: "undercutting", target, basis, status: "open", statement: noControl,
    });
    slice.defeaters.push({
      id: id + "-limit", kind: "undercutting", target, basis, status: "residual", statement: limit,
    });
  };
}

const mutant: Situation = { ...later, rasStatus: ["kras-g12c"], priorKrasG12c: ["none"] };
const uncontrolled = "The cohorts had different eligibility criteria and no randomised control. They cannot establish what adding cetuximab changes.";
const mono = report(colorectal, "p43-mono-", mutant,
  { intervention: ["garsorasib"], comparator: [], comparatorKind: "none" }, uncontrolled);
const combo = report(colorectal, "p43-combo-", mutant,
  { intervention: ["garsorasib", "cetuximab"], comparator: [], comparatorKind: "none" }, uncontrolled);

mono(["orr", "pr"], orr,
  "Investigators confirmed responses in 5 of 26 people receiving garsorasib alone, including 4 partial responses.",
  "The small cohort leaves substantial uncertainty about the response rate in other people with prior treatment.");
mono(["cr"], "complete-response",
  "One person receiving garsorasib alone had a complete response.",
  "Disappearance of measurable disease on scans does not establish cure.");
mono(["pfs", "pfs-6", "pfs-9", "pfs-12"], pfs,
  "With garsorasib alone, median progression-free survival was 5.5 months. Estimates at 6, 9 and 12 months were 49.7%, 45.2% and 31.0%.",
  "Investigators read the scans in an open-label study. The report does not specify the starting point for the survival clock.");
mono(["os", "os-6", "os-9", "os-12"], os,
  "With garsorasib alone, median survival was 13.1 months. Estimated survival at 6, 9 and 12 months was 96.0%, 83.6% and 58.0%.",
  "The upper confidence bound for median survival could not be estimated with the available follow-up.");
mono(["any", "severe", "alt"], ae,
  "On garsorasib alone, 14 people had treatment-related events. Five had grade 3 or 4 events, including 3 with raised alanine aminotransferase.",
  "The liver enzyme increases are included in the severe event count. They do not measure the rate of liver failure.");
mono(["mod"], ae,
  "Treatment-related events led to a garsorasib dose reduction or interruption in 19.2% on monotherapy.",
  "This combined measure cannot separate temporary pauses from dose reductions.");
mono(["stop"], stop,
  "One person stopped garsorasib monotherapy because of treatment-related events.",
  "People who stopped for progression are outside this count.");

combo(["orr", "pr"], orr,
  "Investigators confirmed responses in 19 of 42 people receiving garsorasib and cetuximab, including 18 partial responses.",
  "Enrolment required progression on prior treatment and excluded previous KRAS G12C inhibitor use.");
combo(["cr"], "complete-response",
  "One person receiving garsorasib and cetuximab had a complete response.",
  "A single complete response gives little information about how often tumours disappear on treatment.");
combo(["pfs", "pfs-6", "pfs-9", "pfs-12"], pfs,
  "With garsorasib and cetuximab, median progression-free survival was 7.5 months. Estimates at 6, 9 and 12 months were 55.0%, 33.4% and 30.6%.",
  "The investigators assessed progression in an open-label cohort and the report does not define the survival time origin.");
combo(["os", "os-6", "os-9", "os-12"], os,
  "With garsorasib and cetuximab, median survival had not been reached. Estimated survival at 6, 9 and 12 months was 92.7%, 82.5% and 67.5%.",
  "Follow-up was too short to establish longer-term survival with the combination.");
combo(["any", "severe", "rash"], ae,
  "All 42 people on garsorasib and cetuximab had treatment-related events. Six had grade 3 or 4 events, including 2 with rash.",
  "The trial reported these events for the combination. It cannot assign each rash to one of the drugs.");
combo(["mod", "cet-mod"], ae,
  "Treatment-related events led to dose reduction or interruption of garsorasib in 9.5% and cetuximab in 26.2% on the combination.",
  "A person could have changes to both drugs, so the percentages cannot be added.");
combo(["stop"], stop,
  "One person stopped cetuximab because of treatment-related events while on the combination.",
  "Stopping cetuximab does not imply that the person also stopped garsorasib.");

const btcPopulation: Situation = { ...biliary, resectability: ["locally-advanced", "metastatic"] };
const tdx: Treatment = { intervention: ["trastuzumab-deruxtecan"], comparator: [], comparatorKind: "none" };
const basketLimit = "DESTINY-PanTumor02 had no control arm. Outcomes in this HER2-selected cohort cannot establish benefit over another therapy.";
const ihcNotes = {
  analysis: "Central HER2 subgroups were exploratory. Local and central testing sometimes disagreed.",
  subgroup: "The small centrally tested subgroup cannot establish a predictive threshold for treatment benefit.",
};
const central = { ...tdx, assay: "HercepTest (Dako Agilent)" };
const btc = report(duct, "p43-btc-", btcPopulation, tdx, basketLimit);
const pc = report(pancreas, "p43-pc-", UNRESECTABLE, tdx, basketLimit);
const btcIhc = report(duct, "p43-btc-", btcPopulation, central, basketLimit, ihcNotes);
const pcIhc = report(pancreas, "p43-pc-", UNRESECTABLE, central, basketLimit, ihcNotes);

btc(["orr", "icr"], orr,
  "In biliary tract cancer treated with trastuzumab deruxtecan, investigators confirmed responses in 9 of 41 people and independent reviewers in 11 of 41.",
  "Investigators made the primary assessment. The two readings cover the same scans and cannot be pooled.");
btcIhc(["ihc"], orr,
  "Investigators confirmed responses in 9 of 16 people with biliary tract cancer scored IHC 3+ by the central laboratory.",
  "Local testing could qualify people for enrolment. The subgroup defined by central testing had a different denominator.");
btc(["pfs", "pfs-6", "pfs-12"], pfs,
  "In the biliary tract cohort, median progression-free survival was 4.6 months. Estimates at 6 and 12 months were 35.1% and 15.1%.",
  "Investigators assessed progression across several primary tumour sites. The pooled estimates may differ from those for gallbladder cancer alone.");
btc(["os", "os-6", "os-12"], os,
  "Median survival in the biliary tract cohort was 7.0 months. Estimated survival was 52.6% at 6 months and 30.0% at 12 months.",
  "Median follow-up was shorter than the last reported landmark, leaving substantial uncertainty about longer survival.");
btc(["any", "ild"], ae,
  "Drug-related events affected 80.5% of the biliary tract cohort. The independent committee attributed lung inflammation to the drug in 17.1%.",
  "The lung events underwent independent adjudication. Attribution of other events did not necessarily follow the same process.");
btc(["ild-2", "ild-3", "ild-5"], ae,
  "In the biliary tract cohort, adjudicators recorded 5 grade 2 cases of drug-related lung inflammation, one grade 3 case and one grade 5 case.",
  "The committee classified the fatal event as drug-related lung injury. The reporting investigator attributed the death to the cancer.");

pc(["orr", "icr"], orr,
  "In pancreatic cancer treated with trastuzumab deruxtecan, investigators confirmed a response in 1 of 25 people and independent reviewers in 3 of 25.",
  "Recruitment closed for futility after no responses in the first patients assessed. Independent review found additional responses in the enrolled group.");
pcIhc(["ihc"], orr,
  "Investigators confirmed a response in 1 of 19 people with pancreatic cancer scored IHC 2+ by the central laboratory.",
  "The central laboratory tested archived tissue. This result cannot estimate activity in pancreatic cancers with stronger staining.");
pc(["pfs", "pfs-6", "pfs-12"], pfs,
  "In the pancreatic cohort, median progression-free survival was 3.2 months. Estimates at 6 and 12 months were 32.8% and 10.9%.",
  "These are investigator readings. The central review identified more responses, so the two readings should be kept separate.");
pc(["os", "os-6", "os-12"], os,
  "Median survival in the pancreatic cohort was 5.0 months. Estimated survival was 48.0% at 6 months and 36.0% at 12 months.",
  "The confidence interval for the median was wide and follow-up was short. The cohort included few strongly staining tumours.");
pc(["any", "ild"], ae,
  "Drug-related events affected 60.0% of the pancreatic cohort. Adjudicators recorded grade 1 lung inflammation in 4.0%.",
  "A small cohort with short follow-up can miss uncommon or delayed lung injury.");

const her2 = { ...gastricArms.toga, comparatorKind: "active" as const, assay: "HercepTest™ (Dako, Glostrup, Denmark) and HER2 FISH pharmDx™ (Dako)" };
const original = report(gastric, "p43-toga-", toga, her2);
const retrospective = {
  analysis: "The authors examined HER2 expression after the trial. The comparison is exploratory.",
  subgroup: "The staining groups were defined retrospectively and excluded people without an IHC score.",
};
const interaction = report(gastric, "p43-toga-", toga, her2, undefined, { analysis: retrospective.analysis }, true);
const higher = report(gastric, "p43-toga-high-", positive, her2, undefined, retrospective, true);
const lower = report(gastric, "p43-toga-low-", { ...toga, gastricHer2: ["ihc-0-1-fish-positive"] }, her2, undefined, retrospective, true);
original(["os"], os,
  "The ToGA screening report cites median survival of 13.8 months with trastuzumab plus chemotherapy and 11.1 months with chemotherapy alone.",
  "This restates the original trial comparison. Its P value concerns survival across the two arms and cannot test whether benefit varies by HER2 expression.");
interaction(["interaction"], os,
  "In ToGA, the exploratory test for a difference in the survival effect of trastuzumab between higher and lower HER2 expression groups gave P = 0.036.",
  "The investigators examined this split after the trial. The interaction does not establish a prospective treatment threshold.");
lower(["os", "os-hr"], os,
  "In ToGA's lower HER2 expression group, median survival was 10.0 months with trastuzumab plus chemotherapy and 8.7 months with chemotherapy alone. The hazard ratio was 1.07.",
  "The interval includes both benefit and harm. The ordering of the medians alone cannot establish a survival benefit.");
lower(["pfs", "pfs-hr"], pfs,
  "In ToGA's lower HER2 expression group, median progression-free survival was 5.3 months with trastuzumab plus chemotherapy and 4.8 months with chemotherapy alone. The hazard ratio was 1.00.",
  "The interval is wide. The survival interaction test does not establish an interaction for progression.");
lower(["orr", "odds"], orr,
  "In ToGA's lower HER2 expression group, response rates were 34.4% with trastuzumab plus chemotherapy and 31.4% with chemotherapy alone, with an odds ratio of 1.15.",
  "The interval for the odds ratio includes no difference. These tumours had amplification despite little protein staining.");
higher(["os"], os,
  "In ToGA's higher HER2 expression group, median survival was 16.0 months with trastuzumab plus chemotherapy and 11.8 months with chemotherapy alone.",
  "The comparison combines strongly staining tumours with moderately staining tumours that also showed gene amplification.");
higher(["pfs", "pfs-hr"], pfs,
  "In ToGA's higher HER2 expression group, median progression-free survival was 7.6 months with trastuzumab plus chemotherapy and 5.5 months with chemotherapy alone. The hazard ratio was 0.64.",
  "The screening report gives no separate interaction test for progression. The survival interaction cannot be transferred to this outcome.");
higher(["orr", "odds"], orr,
  "In ToGA's higher HER2 expression group, response rates were 51.3% with trastuzumab plus chemotherapy and 35.3% with chemotherapy alone, with an odds ratio of 1.93.",
  "The odds ratio compares the odds of response. It cannot be read as a ratio of response probabilities.");

const nivolumab = { ...gastricArms.cm, comparatorKind: "active" as const };
const cm = report(gastric, "p43-cm-", negative, nivolumab);
const high = report(gastric, "p43-cm-", cpsFive,
  { ...nivolumab, assay: "PD-L1 IHC 28-8 pharmDx assay" }, undefined, {}, true);
cm(["os-all"], os,
  "In the overall CheckMate 649 population, the hazard ratio for death with nivolumab plus chemotherapy versus chemotherapy alone was 0.79.",
  "The post hoc Q-TWiST report summarises survival across different tumour sites and PD-L1 scores.");
cm(["pfs-all"], pfs,
  "In the overall CheckMate 649 population, the hazard ratio for progression or death with nivolumab plus chemotherapy versus chemotherapy alone was 0.80.",
  "The post hoc Q-TWiST report uses centrally reviewed progression-free survival. This endpoint does not measure symptom relief.");
high(["os"], os,
  "In the higher PD-L1 group in CheckMate 649, median survival was 14.4 months with nivolumab plus chemotherapy and 11.1 months with chemotherapy alone.",
  "The post hoc Q-TWiST report cannot establish whether survival benefit differed below a combined positive score of 5.");
high(["pfs"], pfs,
  "In the higher PD-L1 group in CheckMate 649, median progression-free survival was 8.3 months with nivolumab plus chemotherapy and 6.1 months with chemotherapy alone.",
  "The post hoc Q-TWiST report gives centrally reviewed estimates for overlapping score groups. They cannot establish whether benefit differs between groups.");
cm(["all-orr", "all-pr"], orr,
  "Among people with measurable target lesions in CheckMate 649, response rates were 58% with nivolumab plus chemotherapy and 46% with chemotherapy alone. Partial responses accounted for 47% and 39% of each group.",
  "Central reviewers required target lesion measurements at baseline. The denominators exclude some randomised participants.");
cm(["all-cr"], "complete-response",
  "Central reviewers recorded complete responses in 11% with nivolumab plus chemotherapy and 7% with chemotherapy alone among people with measurable lesions in CheckMate 649.",
  "A complete response on imaging does not establish that the cancer will stay away.");
high(["high-orr", "high-pr"], orr,
  "Among people with measurable lesions in the higher PD-L1 group in CheckMate 649, response rates were 60% with nivolumab plus chemotherapy and 45% with chemotherapy alone. Partial response rates were 47% and 38%.",
  "These participants also contribute to the overall response analysis, so the two estimates cannot independently confirm each other.");
high(["high-cr"], "complete-response",
  "Among people with measurable lesions in the higher PD-L1 group in CheckMate 649, complete response rates were 13% with nivolumab plus chemotherapy and 7% with chemotherapy alone.",
  "Only people with target lesion measurements on central review contributed. Tumours that could only be evaluated qualitatively are outside this comparison.");
cm(["any", "any-severe"], ae,
  "In the earlier CheckMate 649 report, treatment-related events affected 95% with nivolumab plus chemotherapy and 89% with chemotherapy alone. At four years, grade 3 or 4 events affected 60% and 45%, respectively.",
  "Attribution included chemotherapy in both arms. These rates cannot isolate toxicity from nivolumab alone.");
cm(["serious", "serious-severe"], ae,
  "In CheckMate 649, serious treatment-related events affected 23% with nivolumab plus chemotherapy and 12% with chemotherapy alone. Serious grade 3 or 4 events affected 17% and 10%.",
  "Seriousness and severity describe different features of an event. The higher-grade subset is already included in the serious event totals.");
cm(["stop", "stop-severe"], stop,
  "Treatment-related events led to discontinuation in 42% with nivolumab plus chemotherapy and 26% with chemotherapy alone in CheckMate 649. Grade 3 or 4 events led to discontinuation in 19% and 10%.",
  "The treatment arms had different exposure times. These percentages do not adjust for time on treatment.");
cm(["diarrhoea", "diarrhoea-severe"], ae,
  "In CheckMate 649, treatment-related diarrhoea affected 33% with nivolumab plus chemotherapy and 27% with chemotherapy alone. Grade 3 or 4 diarrhoea affected 4% and 3%.",
  "Diarrhoea can occur with either regimen. These counts do not identify which cases were immune-mediated.");
cm(["neuro", "neuro-severe"], ae,
  "Treatment-related peripheral neuropathy affected 29% with nivolumab plus chemotherapy and 25% with chemotherapy alone in CheckMate 649. Grade 3 or 4 events affected 4% and 3%.",
  "The study excluded people with more than mild peripheral neuropathy at baseline, limiting applicability to people with existing nerve damage.");
cm(["anaemia", "anaemia-severe"], ae,
  "In CheckMate 649, treatment-related anaemia affected 26% with nivolumab plus chemotherapy and 23% with chemotherapy alone. Grade 3 or 4 anaemia affected 6% and 3%.",
  "The event counts do not indicate how many people required transfusions.");
cm(["neutropenia", "neutropenia-severe"], ae,
  "In CheckMate 649, treatment-related neutropenia affected 25% with nivolumab plus chemotherapy and 24% with chemotherapy alone. Grade 3 or 4 neutropenia affected 16% and 13%.",
  "The table separately lists decreased neutrophil counts. Adding the categories could count the same person twice.");

const additions: Record<string, SliceAddition> = {
  "metastatic-colorectal": colorectal,
  "biliary-tract-treatment": duct,
  "pancreatic-first": pancreas,
  "gastric-gej-treatment": gastric,
};

export function appendPool43Gi(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
