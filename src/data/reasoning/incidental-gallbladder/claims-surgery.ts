import type { ClaimInput } from "@/lib/reasoning/argument";
import { DEEP, IGBC, INDEX, INVASIVE, T1B } from "./situations";

const observation = { direction: "supports", inference: "observational-comparison" } as const;
const association = { direction: "supports", inference: "prognostic-association" } as const;
const allT1b = {
  cancer: "The comparison includes surgically treated T1b cancers without requiring incidental discovery.",
  confounded: "The operation was chosen in clinical practice. Fitness, referral and disease extent may influence both surgery and survival.",
};
const selection = "The patients who reached a second operation may have differed in fitness and extent of disease.";
const stageMix = "The timing analysis was not restricted to the aid's T1b through T3 categories.";
const hpb = (text: string) => ({
  label: "McClements et al., CAPBIL surgical cohort, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/42399203/", text, checkedOn: "2026-12-11",
});

export const surgeryClaims: ClaimInput[] = [
  {
    id: "igbc-t1b-dss", kind: "effect", situation: T1B, outcome: { endpoint: "disease-specific-survival" },
    statement: "Among 237 patients in Kim's T1b series, 5-year disease-specific survival was 93.7% after simple and 95.5% after extended surgery (P = 0.496), and the pooled disease-specific estimate also included no difference.",
    evidence: [
      { ...observation, result: "igbc-kim-dss", applicability: allT1b },
      { ...observation, result: "igbc-cho-dss", applicability: { ...allT1b, imprecise: "The interval allows both lower and higher cancer mortality." },
        overlapNote: "Cho includes Kim 2018 for disease-specific survival. The pooled estimate adds other cohorts." },
    ],
  },
  {
    id: "igbc-t1b-os", kind: "effect", situation: T1B, outcome: { endpoint: "overall-survival" }, regimen: "re-resection-vs-none",
    statement: "In the Dutch registry study by de Savornin Lohman and colleagues, re-resection for incidental T1b gallbladder cancer showed no significant overall survival difference (median 56.0 versus 60.0 months, P = 0.705), whereas the meta-analysis of 26 cohorts (1,316 patients) by Cho and colleagues associated extended versus simple cholecystectomy with better 5-year overall survival (hazard ratio 0.48, 95% CI 0.33 to 0.70, P = 0.0001).",
    evidence: [
      { ...observation, result: "igbc-dutch-t1b", applicability: { confounded: selection } },
      { ...observation, result: "igbc-cho-os", direction: "disputes", applicability: { ...allT1b,
        regimen: "Extended versus simple surgery includes primary operations and does not isolate returning for a second operation." } },
    ],
  },
  {
    id: "igbc-t1b-choice", kind: "translation", situation: { ...T1B, cysticDuctMargin: ["clear"] },
    premises: ["igbc-t1b-trial", "igbc-completion", "igbc-t1b-dss", "igbc-t1b-os"],
    statement: "Discuss the consensus recommendation alongside uncertainty about the added benefit of a second operation for clear-margin T1b disease.",
    assumptions: [
      {
        id: "completion-with-clear-margin",
        kind: "mechanism",
        statement: "The recommendation for completion surgery across invasive stages can guide discussion in incidental T1b disease even when the cystic duct margin is clear.",
        from: ["igbc-completion"],
        bridges: ["gallbladderT", "cysticDuctMargin"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
      {
        id: "t1b-comparisons-with-clear-margin",
        kind: "effect-homogeneity",
        statement: "The broader T1b comparisons can inform discussion after incidental discovery, but the comparison of primary operations may differ from the choice faced after cholecystectomy.",
        from: ["igbc-t1b-dss", "igbc-t1b-os"],
        bridges: ["cysticDuctMargin"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "igbc-t1b-trial",
      },
    ],
  },
  {
    id: "igbc-deep-os", kind: "effect", situation: DEEP, outcome: { endpoint: "overall-survival", timeOrigin: "diagnosis" },
    statement: "In the Dutch registry study by de Savornin Lohman and colleagues, median overall survival from diagnosis was longer with re-resection than without for both T2 disease (60.0 versus 18.1 months, P < 0.001) and the group labelled T3/Tx in the figure (23.1 versus 12.1 months, P < 0.015).",
    evidence: [
      { ...observation, result: "igbc-dutch-t2", applicability: { confounded: selection } },
      { ...observation, result: "igbc-dutch-t3", applicability: { confounded: selection, gallbladderT: "The text says T3 but the methods and figure include Tx, where depth could not be assigned." } },
    ],
  },
  {
    id: "igbc-window", kind: "effect", situation: INVASIVE, outcome: { endpoint: "overall-survival", timeOrigin: "surgery" },
    regimen: "under-four-vs-four-to-eight-vs-over-eight",
    statement: "In the US Extrahepatic Biliary Malignancy Consortium cohort by Ethun and colleagues (207 reoperations, excluding early postoperative deaths), median overall survival from reoperation was longest at 4 to 8 weeks (40.4 months versus 17.4 months under 4 weeks and 22.4 months over 8 weeks, log-rank P = 0.03).",
    evidence: [{ ...observation, result: "igbc-ethun-os", applicability: { gallbladderT: stageMix, confounded: selection } }],
  },
  {
    id: "igbc-pool", kind: "effect", situation: INVASIVE, outcome: { endpoint: "overall-survival" },
    statement: "The review included 2,067 patients across 12 retrospective studies, but the individual-data comparison at a 4-week cut point had an unspecified sample size and an inconclusive hazard ratio of 1.29 (95% CI 0.79 to 2.10).",
    evidence: [{ ...observation, result: "igbc-timing-hr", applicability: {
      gallbladderT: stageMix, imprecise: "The interval includes substantial differences in either direction.",
      confounded: "All included studies were retrospective and timing definitions differed.",
    } }],
  },
  {
    id: "igbc-timing", kind: "translation", situation: INVASIVE, premises: ["igbc-window", "igbc-pool", "igbc-timing-trial", "igbc-stage"],
    statement: "The US window can frame a scheduling discussion while staging proceeds, but the studies do not establish an optimal week.",
    assumptions: [
      {
        id: "timing-across-depths",
        kind: "effect-homogeneity",
        statement: "The timing studies may inform scheduling across depths of invasion even though they included a broader mix of stages. An interval observed in selected reoperated patients may help organise referral. It cannot establish the safety of delaying surgery for an individual.",
        from: ["igbc-window", "igbc-pool"],
        bridges: ["gallbladderT"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "igbc-timing-trial",
      },
    ],
  },
  {
    id: "igbc-uk-rate", kind: "rate", situation: IGBC, outcome: { endpoint: "treatment-received" },
    statement: "Across 24 UK centres, 193 of 285 incidental cases (67.7%) had liver resection, and 97.9% of those resections involved segments IVb and V.",
    evidence: [
      { result: "igbc-liver-rate", direction: "supports", inference: "rate-description" },
      { result: "igbc-segment-rate", direction: "supports", inference: "rate-description", overlapNote: "The second denominator is the subset who had liver surgery." },
    ],
  },
  ...(["dfs", "os"] as const).flatMap((key): ClaimInput[] => {
    const endpoint = key === "dfs" ? "disease-free-survival" : "overall-survival";
    return [
      {
        id: `igbc-uk-${key}`, kind: "effect", situation: IGBC, outcome: { endpoint },
        statement: key === "dfs" ? "CAPBIL reported longer disease-free survival with liver resection (51 versus 15 months, P < 0.001)."
          : "CAPBIL reported longer overall survival with liver resection (72 versus 26 months, P < 0.001).",
        evidence: [{ ...observation, result: `igbc-liver-${key}`, applicability: { confounded: selection } }],
      },
      {
        id: `igbc-completed-${key}`, kind: "effect", situation: IGBC, outcome: { endpoint },
        statement: key === "dfs" ? "CAPBIL associated completing chemotherapy with longer disease-free survival (35 versus 15 months, P = 0.021)."
          : "CAPBIL associated completing chemotherapy with longer overall survival (47 versus 26 months, P = 0.009).",
        evidence: [{ ...observation, result: `igbc-completion-${key}`, applicability: { confounded: "Completion depends on events after treatment begins, including progression and tolerance." } }],
      },
    ];
  }),
  {
    id: "igbc-nodal-dfs", kind: "prognosis", situation: IGBC, outcome: { endpoint: "disease-free-survival" },
    statement: "Nodal spread predicted poorer disease-free survival in CAPBIL (adjusted HR 2.04, 95% CI 1.30 to 3.20, P = 0.002).",
    evidence: [{ ...association, result: "igbc-nodes-dfs" }],
  },
  {
    id: "igbc-prognosis-os", kind: "prognosis", situation: IGBC, outcome: { endpoint: "overall-survival" },
    statement: "CAPBIL linked poorer overall survival to T3–T4 disease (adjusted HR 1.70, 95% CI 1.04 to 2.77, P = 0.034) and nodal spread (2.15, 95% CI 1.33 to 3.48, P = 0.002).",
    evidence: [{ ...association, result: "igbc-stage-os" }, { ...association, result: "igbc-nodes-os", overlapNote: "These are different predictors in the same multivariable analysis." }],
  },
  {
    id: "igbc-matched", kind: "effect", situation: { cancer: "gallbladder" },
    statement: "The broader UK surgical series found no significant survival advantage with receipt of adjuvant treatment after propensity matching.",
    evidence: [{ ...observation, quote: hpb("Propensity score-matched analysis demonstrated no significant benefit in DFS or OS among patients who received adjuvant therapy compared with those who did not.") }],
  },
  {
    id: "igbc-pni", kind: "prognosis", situation: { cancer: "gallbladder" }, outcome: { endpoint: "disease-free-survival" },
    statement: "Perineural invasion independently predicted poorer disease-free survival in the broader UK surgical cohort.",
    evidence: [{ ...association, quote: hpb("On multivariable analysis, T3-T4 stage, nodal disease, and perineural invasion predicted poorer DFS, while T3-T4 stage and nodal disease predicted worse OS.") }],
  },
  {
    id: "igbc-invasion", kind: "translation", situation: { ...INDEX, gallbladderInvasion: ["present"] }, premises: ["igbc-pni", "igbc-completion"],
    statement: "Clarify whether the report describes nerve invasion, vessel invasion or both before applying the UK finding.",
    assumptions: [
      {
        id: "nerve-invasion-after-cholecystectomy",
        kind: "effect-homogeneity",
        statement: "The broader surgical cohort may inform prognosis after incidental discovery only where the same pathological finding was assessed.",
        from: ["igbc-pni"],
        bridges: ["cancer", "gallbladderOperation", "gallbladderInvasion"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
      {
        id: "completion-after-invasion-finding",
        kind: "mechanism",
        statement: "The recommendation for completion surgery in invasive disease may still apply when the first operation reveals nerve or vessel invasion.",
        from: ["igbc-completion"],
        bridges: ["gallbladderOperation", "gallbladderInvasion"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
  {
    id: "igbc-depth", kind: "prognosis", situation: IGBC,
    statement: "The review associated increasing T category with a greater risk of spread to the lining of the abdomen.",
    evidence: [{ ...association, quote: { label: "Søreide systematic review", url: "https://pubmed.ncbi.nlm.nih.gov/30582640/", checkedOn: "2026-12-11",
      text: "Risk of peritoneal carcinomatosis increases with each T category." } }],
  },
  {
    id: "igbc-perforation", kind: "prognosis", situation: { ...INDEX, gallbladderSpill: ["perforated"] },
    statement: "Perforation at the first operation was associated with greater risk of spread in the review.",
    evidence: [{ ...association, quote: { label: "Søreide systematic review", url: "https://pubmed.ncbi.nlm.nih.gov/30582640/", checkedOn: "2026-12-11",
      text: "Perforation at initial surgery had a higher risk of disease dissemination." } }],
  },
  {
    id: "igbc-port-rate", kind: "rate", situation: IGBC, outcome: { endpoint: "port-site-metastasis" },
    statement: "The review estimated about 10% port-site metastases overall, without separate rates for intact and perforated specimens.",
    evidence: [{ result: "igbc-ports", direction: "supports", inference: "rate-description" }],
  },
];
