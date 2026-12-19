import batch from "../paper-results-fulltext-pool518-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p518-danger", trial: "nct03668639", description: "DANGER-emesis participants receiving study medication", n: 73, containedIn: "p518-historical" },
      { id: "p518-pp", trial: "nct03668639", description: "DANGER-emesis participants completing all five cycles", n: 37, containedIn: "p518-danger" },
      { id: "p518-historical", description: "DANGER-emesis and the historical GAND-emesis fosaprepitant group" },
      { id: "p518-gand", description: "GAND-emesis fosaprepitant group", n: 118, containedIn: "p518-historical" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      { id: "p518-i", trial: "integrate-i", description: "INTEGRATE I after one or two lines of systemic therapy", n: 152 },
      { id: "p518-iia", trial: "integrate-iia", description: "INTEGRATE IIa after at least two lines of systemic therapy", n: 251 },
      { id: "p518-sim", description: "Simulated trials passing the interim futility rule" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const danger = {
  slice: "gynae-endometrial-cervical", population: { cancer: "cervical" },
  intervention: ["netupitant-palonosetron", "dexamethasone"], comparator: [], comparatorKind: "none",
  regimen: "Weekly antiemetic prophylaxis during cisplatin and radiotherapy",
} as const satisfies PoolDesign;
const gastric = {
  slice: "gastric-gej-treatment", population: { cancer: "gastric", resectability: ["locally-advanced", "metastatic"] },
  intervention: ["regorafenib"], comparator: [], comparatorKind: "placebo",
} as const satisfies PoolDesign;
const designs = {
  danger,
  historical: {
    ...danger, comparatorKind: "active",
    comparator: [{ kind: "drug", id: "aprepitant", qualifier: "fosaprepitant" }, "palonosetron", "dexamethasone"],
  },
  early: { ...gastric, regimen: "After one or two lines of systemic therapy" },
  late: { ...gastric, regimen: "After at least two lines of systemic therapy" },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  safety: "The investigators included possible links to the anti-sickness medicines and cases where attribution was missing. Chemoradiotherapy can also cause symptoms.",
  all: "The study counted events regardless of cause. Some women stopped treatment early and had less time to report symptoms.",
  stop: "The investigators judged the reason for withdrawal. These counts can overlap with serious side effects.",
  symptoms: "Some women stopped early. Investigators used their own assessments and the worst entries in incomplete diaries to fill gaps.",
  historical: "The comparison used an earlier study with different radiotherapy schedules. It cannot show which anti-sickness regimen works better.",
  completers: "Only women who finished all cycles contributed. Symptoms may have affected who could finish.",
  observed: "The authors reused the original trial data. They report neither a death count nor a median follow-up here.",
  progression: "This report restates the earlier trial result without defining the start of the progression clock. People could switch to regorafenib after progression.",
  structural: "The model assumes regorafenib has the same effect when started after progression. The interval crosses no effect.",
  weighting: "The weights can account only for recorded factors that affected switching. Other differences could change the estimate.",
  forecast: "The prediction uses an optimistic prior and assumptions about switching. It does not measure survival in the later trial.",
};

const during = "In DANGER-emesis, women receiving cisplatin and radiotherapy for cervical cancer took netupitant, palonosetron and dexamethasone.";
const earlier = "In INTEGRATE I for previously treated advanced stomach or gastro-oesophageal junction cancer, the modelled hazard ratio for death with regorafenib versus placebo";
const history = "In cervical cancer treated with cisplatin and radiotherapy, DANGER-emesis used netupitant and the earlier GAND-emesis group used fosaprepitant, both with palonosetron and dexamethasone.";

// The no-vomiting and nausea measures describe absence of symptoms. Antiemetic
// complete response, time to emesis and simulation bias have no exact endpoint here.
export const pool518 = definePool({
  pool: 518, results: batch, additions, designs, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.kind === "relative-effect" && r.analysis === "primary" ? "effect" : "rate",
    inference: r => {
      if (r.cohort === "p518-historical") return "cross-trial";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.kind === "relative-effect" && r.analysis === "primary") return "randomized-comparison";
      return "rate-description";
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group" || r.cohort === "p518-historical" || (r.cohort === "p518-i" && r.analysis === "secondary"),
      note: "There is no direct randomised comparison for this estimate.",
    },
  },
  readings: [
    ["40437122-ae", "danger", "adverse-event", "all", `${during} All 73 women had an adverse event.`],
    ["40437122-ae3", "danger", "adverse-event", "all", `${during} A grade 3 adverse event affected 24 of 73.`],
    ["40437122-ae4", "danger", "adverse-event", "all", `${during} A grade 4 adverse event affected 1 of 73.`],
    ["40437122-sae", "danger", "adverse-event", "all", `${during} Serious adverse events affected 5 of 73.`],
    ["40437122-trae", "danger", "adverse-event", "safety", `${during} Investigators classified side effects in 69 of 73 as treatment related.`],
    ["40437122-trae3", "danger", "adverse-event", "safety", `${during} Grade 3 treatment-related side effects affected 7 of 73.`],
    ["40437122-trae4", "danger", "adverse-event", "safety", `${during} Investigators reported grade 4 treatment-related side effects in 0 of 73.`],
    ["40437122-trsae", "danger", "adverse-event", "safety", `${during} Investigators reported serious treatment-related side effects in 0 of 73.`],
    ["40437122-stop-nepa", "danger", "treatment-discontinuation", "stop", `${during} Of 73 women, 3% stopped the study because of side effects linked to netupitant and palonosetron.`],
    ["40437122-stop-dex", "danger", "treatment-discontinuation", "stop", `${during} Of 73 women, 1% withdrew because of a side effect linked to dexamethasone.`],
    ["40437122-deaths", "danger", "adverse-event", "all", `${during} None of the 73 women died during the study.`],
    ["40437122-emesis", "danger", "adverse-event", "symptoms", `${during} The estimated proportion of the 73 women who remained free of vomiting through 5 weeks was 86%.`],
    ["40437122-vomit5", "historical", "adverse-event", "historical", `${history} Over days 1 to 5, 68 of 73 and 107 of 118 respectively reported no vomiting.`],
    ["40437122-vomit35", "historical", "adverse-event", "historical", `${history} Over days 1 to 35, 63 of 73 and 91 of 118 respectively reported no vomiting.`],
    ["40437122-mild5", "historical", "adverse-event", "historical", `${history} Over days 1 to 5, 63 of 73 and 95 of 118 respectively reported no more than mild nausea.`],
    ["40437122-mild35", "historical", "adverse-event", "historical", `${history} Over days 1 to 35, 45 of 73 and 31 of 118 respectively reported no more than mild nausea.`],
    ["40437122-nausea5", "historical", "adverse-event", "historical", `${history} Over days 1 to 5, 36 of 73 and 55 of 118 respectively reported no nausea.`],
    ["40437122-nausea35", "historical", "adverse-event", "historical", `${history} Over days 1 to 35, 13 of 73 and 18 of 118 respectively reported no nausea.`],
    ["40437122-mild-pp", "danger", "adverse-event", "completers", `${during} Of the 37 who completed all cycles, 57% had no more than mild nausea over days 1 to 35.`],
    ["40455046-os", "late", "overall-survival", "observed", "In INTEGRATE IIa for advanced stomach or gastro-oesophageal junction cancer after at least two lines of treatment, the observed hazard ratio for death with regorafenib versus placebo was 0.71 (95% confidence interval 0.54 to 0.93)."],
    ["40455046-pfs", "early", "progression-free-survival", "progression", "In INTEGRATE I for previously treated advanced stomach or gastro-oesophageal junction cancer, the reported hazard ratio for progression or death with regorafenib versus placebo was 0.40 (95% confidence interval 0.28 to 0.59)."],
    ["40455046-rpsft-shrink", "early", "overall-survival", "structural", `${earlier} without switching using a structural model with shrinkage was 0.61 (95% confidence interval 0.29 to 1.29).`],
    ["40455046-rpsft-optimistic", "early", "overall-survival", "forecast", `${earlier} without switching predicted using a structural model and an optimistic prior was 0.59 (95% confidence interval 0.48 to 0.73).`],
    ["40455046-ipcw-shrink", "early", "overall-survival", "weighting", `${earlier} without switching using weighting with shrinkage was 0.55 (95% confidence interval 0.31 to 0.99).`],
    ["40455046-ipcw-optimistic", "early", "overall-survival", "forecast", `${earlier} without switching predicted using weighting and an optimistic prior was 0.58 (95% confidence interval 0.46 to 0.72).`],
    ["40455046-cox", "early", "overall-survival", "structural", `${earlier} without switching using a structural model with Cox regression was 0.46 (95% confidence interval 0.20 to 1.05).`],
    ["40455046-weibull", "early", "overall-survival", "structural", `${earlier} without switching using a structural model with a Weibull distribution was 0.45 (95% confidence interval 0.19 to 1.05).`],
    ["40455046-recensor", "early", "overall-survival", "structural", `${earlier} without switching using a structural model with recensoring was 0.47 (95% confidence interval 0.21 to 1.05).`],
    ["40455046-progression", "early", "overall-survival", "weighting", `${earlier} without switching using weights that tracked progression over time was 0.37 (95% confidence interval 0.22 to 0.60).`],
    ["40455046-subset", "early", "overall-survival", "weighting", `${earlier} without switching using weights based on prior treatment lines and metastatic sites was 0.43 (95% confidence interval 0.26 to 0.72).`],
    ["40455046-lasso", "early", "overall-survival", "weighting", `${earlier} without switching using weights based on metastatic sites alone was 0.46 (95% confidence interval 0.27 to 0.77).`],
  ],
});
