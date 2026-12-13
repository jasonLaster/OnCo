/** Full-text outcomes from LIVERTI, OrigAMI-1, MOUNTAINEER and RATIONALE-306. */
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { hcc } from "./hcc-treatment/situations";
import { later, mount } from "./metastatic-colorectal/situations";
import { arms } from "./oesophageal-treatment/bindings";
import { escc, highSq, positiveSq } from "./oesophageal-treatment/situations";

const liver: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p35-liv-treated", trial: "nct05724563", n: 29, description: "LIVERTI, participants with advanced hepatocellular carcinoma after anti-PD-1 or anti-PD-L1 therapy. Eligible liver function was Child-Pugh A, B7 or B8." },
  ],
};
const colorectal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p35-ami-treated", trial: "nct05379595", n: 94, description: "OrigAMI-1, amivantamab alone after two or three lines of treatment. Screening excluded EGFR ectodomain mutations and HER2 amplification in circulating tumour DNA." },
    { id: "p35-ami-a", trial: "nct05379595", n: 17, containedIn: "p35-ami-treated", description: "Left-sided primary tumour without prior anti-EGFR antibody treatment." },
    { id: "p35-ami-b", trial: "nct05379595", n: 54, containedIn: "p35-ami-treated", description: "Left-sided primary tumour after anti-EGFR antibody treatment." },
    { id: "p35-ami-c", trial: "nct05379595", n: 23, containedIn: "p35-ami-treated", description: "Right-sided primary tumour with or without previous anti-EGFR antibody treatment." },
    { id: "p35-mount-fish", trial: "mountaineer", n: 65, containedIn: "mcrc-mount", description: "MOUNTAINEER, participants receiving both drugs with evaluable baseline HER2 testing by FISH." },
  ],
};
const oesophageal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p35-rat-tap-one", trial: "rationale-306", n: 481, containedIn: "oes-rat", description: "Tumour area positivity of at least 1% in RATIONALE-306." },
    { id: "p35-rat-tap-ten", trial: "rationale-306", n: 223, containedIn: "oes-rat-tap", description: "Tumour area positivity of at least 10% in RATIONALE-306." },
    { id: "p35-rat-cps-one", trial: "rationale-306", n: 480, containedIn: "oes-rat", description: "Retrospective combined positive score of at least 1 in RATIONALE-306." },
    { id: "p35-rat-cps-ten", trial: "rationale-306", n: 228, containedIn: "p35-rat-cps-one", description: "Retrospective combined positive score of at least 10 in RATIONALE-306." },
  ],
};

type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
const untested = "The authors did not formally test whether the treatment effect differed across PD-L1 subgroups.";
type Notes = Record<string, string>;

function report(slice: SliceAddition, prefix: string, situation: Situation, treatment: Treatment, noControl?: string) {
  const { intervention, comparator, assay } = treatment;
  return (keys: string[], endpoint: Endpoint, statement: string, limit: string, applicability: Notes = {}) => {
    const results = keys.map(key => prefix + key);
    const id = results[0] + "-claim";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const survival = endpoint === "overall-survival" || endpoint === "progression-free-survival";
    const inference = noControl ? "single-arm" : !survival ? "rate-description"
      : assay ? "randomized-subgroup" : "randomized-comparison";
    for (const result of results) slice.bindings.push({ result, endpoint, population: situation, ...treatment });
    slice.claims.push({
      id, kind: safety ? "safety" : survival && !noControl ? "effect" : "rate",
      situation, intervention, comparator, assay, statement, outcome: { endpoint },
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference, applicability,
        ...(i > 0 && { overlapNote: "These estimates describe the same participants and cannot independently confirm each other." }),
      })),
    });
    const target = { claim: id };
    const basis = { result: results[0] };
    if (noControl) slice.defeaters.push({
      id: id + "-no-control", kind: "undercutting", status: "open", target, basis, statement: noControl,
    });
    slice.defeaters.push({
      id: id + "-limit", kind: "undercutting", status: "residual", target, basis,
      statement: inference === "randomized-subgroup" ? limit + " " + untested : limit,
    });
  };
}

const ae = "adverse-event";
const stop = "treatment-discontinuation";
const orr = "objective-response";
const pfs = "progression-free-survival";
const os = "overall-survival";

const liv = report(liver, "p35-liv-", { ...hcc, phase: ["metastatic-later-line"], performanceStatus: ["0-1"] },
  { intervention: ["domvanalimab", "zimberelimab"], comparator: [], comparatorKind: "none" },
  "LIVERTI had no control arm. It cannot isolate the contribution of adding domvanalimab to PD-1 blockade.");
liv(["orr"], orr,
  "In LIVERTI, investigators confirmed a response in 17.2% of 29 people treated with domvanalimab and zimberelimab after progression on immunotherapy.",
  "The confirmed response rate fell short of the protocol threshold. Overall survival data were immature.");
liv(["cr"], "complete-response",
  "One person in LIVERTI had a complete response on imaging.",
  "The analysis could not yet establish how long responses lasted.");
liv(["pr"], orr,
  "Four people in LIVERTI had a partial response.",
  "A partial response requires tumour shrinkage and can still leave measurable disease.");
liv(["pfs", "pfs-six"], pfs,
  "Median progression-free survival in LIVERTI was 4.4 months. At 6 months, an estimated 40.4% were alive without progression.",
  "The study included few people with Child-Pugh B liver disease. The pooled estimate may poorly describe their outcomes.");
liv(["any", "serious", "severe"], ae,
  "In LIVERTI, 25 people had an adverse event during treatment, 15 had serious events and 16 had events of grade 3 or higher.",
  "These counts include events of any cause. Seriousness and severity can overlap.");
liv(["related"], ae,
  "The LIVERTI Results section attributes adverse events to treatment in 17 people (58.6%).",
  "The abstract reports fewer people. The Results include events judged at least possibly related by the investigator and an independent committee.");
liv(["related-severe"], ae,
  "The LIVERTI Results section reports grade 3 or 4 treatment-related events in 4 people (13.8%).",
  "The Discussion gives a lower percentage. People who stopped earlier immunotherapy because of toxicity were excluded.");
liv(["adrenal", "liver", "pancreas"], ae,
  "Grade 3 or 4 treatment-related adrenal insufficiency, hepatic failure and pancreatitis each occurred in 3.4% of LIVERTI participants.",
  "With a small group and possible overlap, the percentages cannot be added to estimate the chance of any severe event.");
liv(["hepatic"], ae,
  "Five people in LIVERTI had events involving liver function or decompensation.",
  "The investigators attributed most of these events to disease progression. Counting all as drug toxicity would overstate the risk.");

const amiPopulation: Situation = {
  ...later, rasStatus: ["wild-type"], brafStatus: ["wild-type"], her2Status: ["not-amplified"],
  crcChemoRefractory: ["yes"], performanceStatus: ["0-1"],
};
const amivantamab = (population: Situation) => report(colorectal, "p35-ami-", population,
  { intervention: ["amivantamab"], comparator: [], comparatorKind: "none" },
  "OrigAMI-1 had no concurrent control for amivantamab alone. Prior therapy and tumour location defined the cohorts.");
const left = amivantamab({ ...amiPopulation, primarySide: ["left"] });
const right = amivantamab({ ...amiPopulation, primarySide: ["right"] });
const ami = amivantamab(amiPopulation);
left(["a-orr"], orr,
  "With amivantamab alone, 29% of 17 people with left-sided disease and no prior anti-EGFR antibody treatment responded.",
  "The sponsor stopped enrolment early. The confidence interval for response was wide.");
left(["a-pfs"], pfs,
  "Median progression-free survival with amivantamab was 5.7 months in left-sided disease without prior anti-EGFR treatment.",
  "Investigators assessed progression in an open-label study, and enrolment closed at the interim analysis.");
left(["b-orr"], orr,
  "Among 54 people with left-sided disease previously treated with anti-EGFR antibodies, 19% responded to amivantamab.",
  "Screening excluded people with EGFR ectodomain mutations in circulating tumour DNA. The response estimate may differ without that selection.");
left(["b-pfs"], pfs,
  "After prior anti-EGFR therapy for left-sided disease, median progression-free survival with amivantamab was 4.6 months.",
  "The interval since prior anti-EGFR treatment varied. The pooled median cannot establish when to restart treatment.");
left(["b-interval"], orr,
  "After an interval longer than 8.8 months since stopping anti-EGFR therapy, 32% responded to amivantamab, compared with 7% after a shorter or equal interval.",
  "People able to wait longer may have had slower disease. The study cannot show that delaying treatment improves response.",
  { subgroup: "The interval groups were small and the report does not establish that the split was prespecified." });
right(["c-orr"], orr,
  "In right-sided disease, 22% of 23 people responded to amivantamab.",
  "Enrolment stopped for futility at the interim review. Additional responses emerged during follow-up.");
right(["c-cr"], "complete-response",
  "One person with right-sided disease had a complete response to amivantamab.",
  "This isolated response gives little information about how often complete responses would last.");
right(["c-pfs"], pfs,
  "Median progression-free survival with amivantamab was 3.7 months in right-sided disease.",
  "The right-sided cohort included people with and without prior anti-EGFR therapy.");
ami(["g3", "g45"], ae,
  "On amivantamab, 39 people had grade 3 events and 7 had grade 4 or 5 events.",
  "The combined grade 4 and 5 category cannot establish how many events were fatal.");
ami(["severe", "related"], ae,
  "On amivantamab, 46 people had events of grade 3 or higher. Investigators considered events at these grades treatment-related in 25 people.",
  "Events that occurred during treatment include causes unrelated to amivantamab.");
ami(["serious", "serious-related"], ae,
  "Serious events affected 30 people on amivantamab, including 6 with events considered treatment-related.",
  "Serious events and high-grade events can affect the same person. The counts cannot be added.");
ami(["hold", "reduce"], ae,
  "Adverse events led to amivantamab interruptions in 41 people and dose reductions in 11.",
  "The report does not separate people who needed both changes.");
ami(["stop", "dermatitis"], stop,
  "Two people stopped amivantamab because of adverse events. One stopped because of treatment-related dermatitis.",
  "Few discontinuations occurred, so the risk of stopping for a specific side effect remains uncertain.");

const combination: Treatment = { intervention: ["tucatinib", "trastuzumab"], comparator: [], comparatorKind: "none" };
const pooled = "The pooled combination cohorts have no matched control. Only the expansion cohorts underwent randomisation, and crossover was allowed.";
const dual = report(colorectal, "p35-mount-", mount, combination, pooled);
const fish = report(colorectal, "p35-mount-", mount, {
  ...combination, assay: "Dako HER2 IQFISH pharmDX",
}, pooled);
const exploratory = { analysis: "The biomarker analyses were exploratory and required available specimens." };
dual(["pfs"], pfs,
  "In MOUNTAINEER, median progression-free survival by blinded central review was 8.1 months with tucatinib plus trastuzumab.",
  "Follow-up for this endpoint began at treatment start in the initial cohort and at randomisation in the expansion cohort.");
fish(["fish"], orr,
  "Among 65 people with evaluable FISH results, 41.5% had a confirmed response to tucatinib plus trastuzumab.",
  "Local HER2 testing determined eligibility. Retrospective central testing was possible only for a subset.",
  { ...exploratory, subgroup: "People with evaluable tissue may differ from those without it." });
fish(["copy"], orr,
  "Confirmed response was 45.6% with an ERBB2 copy number above 9.45 and 12.5% at or below that threshold.",
  "The lower copy number group was small and included responders. These data cannot establish a threshold for withholding therapy.", exploratory);
fish(["ratio"], orr,
  "Confirmed response was 48.0% with an ERBB2 to CEN17 ratio above 5 and 20.0% at or below 5.",
  "The groups had wide, overlapping confidence intervals. The ratio cannot establish who benefits more than with another treatment.", exploratory);
dual(["any", "serious"], ae,
  "Among 86 people given tucatinib plus trastuzumab, 82 had an adverse event and 20 had a serious event.",
  "Safety included everyone treated in the combination cohorts. The efficacy analysis required locally confirmed HER2 positivity.");
dual(["g3", "g4"], ae,
  "With tucatinib plus trastuzumab, 29 people had grade 3 events and 6 had grade 4 events.",
  "These events occurred during treatment. The trial did not attribute all of them to tucatinib.");
dual(["trast-stop"], stop,
  "Adverse events led 3 people to stop trastuzumab in MOUNTAINEER.",
  "The same person could discontinue both drugs. The separate drug counts cannot be added.");
dual(["modify", "hold", "reduce"], ae,
  "Adverse events led to tucatinib dose changes in 25 people, including holds in 23 and reductions in 9.",
  "A dose hold could precede a reduction. Neither necessarily meant stopping treatment permanently.");
dual(["bp", "diarrhoea", "pain"], ae,
  "Grade 3 hypertension occurred in 7.0% on tucatinib plus trastuzumab. Grade 3 diarrhoea and abdominal pain each occurred in 3.5%.",
  "The safety table includes events irrespective of cause. Drug-related risks may differ.");
dual(["alt", "ast", "pneumonia"], ae,
  "Grade 4 elevations in alanine and aspartate aminotransferase each occurred in 2 people. Grade 4 pneumonia from COVID affected 2 people.",
  "The same person can have both liver enzyme elevations. These small counts give imprecise estimates of rare events.");

const rationale = (situation: Situation, assay?: string) =>
  report(oesophageal, "p35-rat-", situation, { ...arms.rat, comparatorKind: "placebo", assay });
const rat = rationale(escc);
const update = { analysis: "These are exploratory estimates from extended follow-up of the same randomised patients." };
rat(["os"], os,
  "Median survival with first-line tislelizumab plus chemotherapy was 17.2 months, compared with 10.6 months with placebo plus chemotherapy.",
  "The longer follow-up describes the same randomised comparison as the primary analysis. Its tests were nominal.", update);
rat(["os-12", "os-24", "os-36"], os,
  "With tislelizumab versus placebo alongside chemotherapy, survival was 65.0% versus 44.7% at 12 months, 37.9% versus 24.8% at 24 months and 22.1% versus 14.1% at 36 months.",
  "These estimates follow the same population over time. The report gives no intervals alongside these percentages.", update);
rat(["pfs"], pfs,
  "Median progression-free survival was 7.3 months with tislelizumab plus chemotherapy and 5.6 months with placebo plus chemotherapy.",
  "Investigators assessed progression. The trial pooled different chemotherapy partners, so the median cannot rank them.", update);
rat(["pfs-12", "pfs-24", "pfs-36"], pfs,
  "With tislelizumab versus placebo alongside chemotherapy, progression-free survival was 30.4% versus 15.7% at 12 months, 18.1% versus 7.2% at 24 months and 15.0% versus 2.9% at 36 months.",
  "These investigator-assessed rates include progression and death. They cannot be read as the proportion alive regardless of progression.", update);
rat(["orr"], orr,
  "Investigators recorded responses in 63.5% with tislelizumab plus chemotherapy and 42.4% with placebo plus chemotherapy.",
  "The response rate includes partial responses and gives no information about how long a response lasts.", update);
rat(["cr"], "complete-response",
  "Complete responses occurred in 15 people with tislelizumab plus chemotherapy and 8 with placebo plus chemotherapy.",
  "These complete responses also count towards objective response. A complete response on scans cannot establish cure.", update);

const tap = rationale(escc, "VENTANA PD-L1 (SP263) Assay, investigational use only, TAP score");
const cps = "VENTANA PD-L1 (SP263) CDx Assay, investigational use only, retrospective CPS";
const postHoc = {
  analysis: "These post hoc analyses used nominal P values without adjustment for multiple testing.",
  subgroup: "These subgroups overlap and depend on the availability of slides for retrospective scoring.",
};
tap(["tap-ten"], os,
  "For tumours with PD-L1 area positivity of at least 10%, the survival hazard ratio for adding tislelizumab was 0.71.",
  "Survival in this subgroup was a secondary endpoint. The extended analysis used a nominal one-sided test.",
  update);
tap(["tap-one"], os,
  "For tumours with PD-L1 area positivity of at least 1%, the survival hazard ratio for adding tislelizumab was 0.68.",
  "This group includes people with higher scores. Its result cannot isolate benefit for people just above the cutoff.", postHoc);
rationale(highSq, cps)(["cps-ten"], os,
  "For a PD-L1 combined positive score of at least 10, the survival hazard ratio for adding tislelizumab was 0.64.",
  "Pathologists scored the slides retrospectively. The combined positive score and tumour area positivity classify some tumours differently.", postHoc);
rationale(positiveSq, cps)(["cps-one"], os,
  "For a PD-L1 combined positive score of at least 1, the survival hazard ratio for adding tislelizumab was 0.67.",
  "The authors used previously stained slides. The assay was investigational for this scoring method.", postHoc);
rat(["any", "serious"], ae,
  "With tislelizumab versus placebo alongside chemotherapy, 99.7% versus 99.4% had an adverse event and 29.9% versus 19.6% had a serious treatment-related event.",
  "Serious treatment-related events could arise from any study drug, including chemotherapy.");
rat(["drug"], ae,
  "Grade 3 or higher events attributed to tislelizumab or placebo occurred in 32.1% and 20.2% respectively.",
  "Attribution here is specific to the blinded study drug. Toxicities attributed solely to chemotherapy fall outside this measure.");
rat(["modify"], ae,
  "Adverse events led to dose modifications for 53.7% on tislelizumab and 39.9% on placebo alongside chemotherapy.",
  "A dose modification need not mean permanent discontinuation or a change in chemotherapy.");
rat(["neut", "anaemia", "wbc"], ae,
  "With tislelizumab versus placebo alongside chemotherapy, grade 3 or higher treatment-related events included low neutrophils in 30.9% versus 32.7%, anaemia in 14.8% versus 12.8% and low white blood cells in 10.8% versus 15.6%.",
  "A low neutrophil count can contribute to a low white blood cell count. The same person can appear in several categories.");
rat(["fatal"], ae,
  "Treatment-related deaths occurred in 6 people with tislelizumab plus chemotherapy and 4 with placebo plus chemotherapy.",
  "Few deaths were attributed to treatment. The difference in counts cannot establish a difference in fatal toxicity risk.");
rat(["immune", "immune-severe"], ae,
  "Immune-mediated events occurred in 21.6% with tislelizumab and 5.9% with placebo alongside chemotherapy. Grade 3 or higher events affected 8.6% and 1.6% respectively.",
  "The higher-grade events are included in the overall immune-mediated event rates.");
rat(["immune-stop"], stop,
  "Immune-mediated events led to discontinuation in 12 people with tislelizumab plus chemotherapy and 2 with placebo plus chemotherapy.",
  "Other types of toxicity also led to discontinuation. This measure counts only immune-mediated causes.");

const additions: Record<string, SliceAddition> = {
  "hcc-treatment": liver,
  "metastatic-colorectal": colorectal,
  "oesophageal-treatment": oesophageal,
};

export function appendPool35Gi(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
