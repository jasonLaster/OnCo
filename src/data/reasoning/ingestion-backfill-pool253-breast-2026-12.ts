import batch from "../paper-results-fulltext-pool253-breast-2026-12.json";
import { definePool } from "./ingestion-pool";
import { metastatic } from "./metastatic-tnbc/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC2835546   bbcbcd71a40c2a096bc4f40a4f17f601f77a97a96feabfc9d3972781c116f0f5
// PMC13402888  1e1b0d2cd0728f03e24f50b4dad0cf18c2778d0fbd4d9b4213b12a8b967cf745

const slice = "metastatic-tnbc";
const seen = (id: string) => ({ kind: "observation" as const, id });
const series = {
  slice, population: metastatic, intervention: [seen("lin-metastatic-tnbc")],
  comparator: [], comparatorKind: "none" as const,
};

// The audit reports testing, eligibility and surgical choices. A planned
// procedure cannot be bound to treatment received. Preserve the analysis sets
// here, including counts written in words in section 3 of the paper.
export const pool253 = definePool({
  pool: 253, results: batch, prefix: "p253-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p253-lin", n: 116, description: "Metastatic triple-negative breast cancer at Dana-Farber, identified from treatment and pathology records." },
        { id: "p253-cns", n: 53, containedIn: "p253-lin", description: "Brain or leptomeningeal metastases at first metastatic presentation or later in follow-up." },
        { id: "p253-initial", n: 16, containedIn: "p253-cns", description: "Central nervous system involvement already present at first metastatic diagnosis." },
      ],
    },
    "breast-surgery": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p253-bath", n: 1812, description: "New diagnoses of invasive breast cancer or ductal carcinoma in situ at the Bath unit." },
        { id: "p253-eligible", n: 255, containedIn: "p253-bath", description: "Eligible under either NHS testing pathway before exclusions and decisions about testing." },
        { id: "p253-tested", n: 196, containedIn: "p253-eligible", description: "Patients who underwent genetic testing at Bath." },
        { id: "p253-r208", n: 191, containedIn: "p253-tested", description: "Tested through the main breast cancer pathway." },
        { id: "p253-r444", n: 5, containedIn: "p253-tested", description: "Tested through the postoperative pathway for PARP inhibitor eligibility." },
        { id: "p253-positive", n: 28, containedIn: "p253-tested", description: "Pathogenic or likely pathogenic variant found through either pathway." },
        { id: "p253-main-positive", n: 27, containedIn: ["p253-r208", "p253-positive"], description: "Positive result through the main breast cancer pathway." },
        { id: "p253-conserve", n: 21, containedIn: "p253-main-positive", description: "Candidates for breast conservation with a positive result through the main pathway." },
        { id: "p253-before", n: 13, containedIn: "p253-conserve", description: "Positive genetic result available before surgery." },
        { id: "p253-after", n: 8, containedIn: "p253-conserve", description: "Positive genetic result unavailable at the time of surgery." },
        { id: "p253-mastectomy", n: 8, containedIn: "p253-before", description: "Chose therapeutic mastectomy after receiving a positive result before surgery." },
      ],
    },
  },
  designs: {
    bath: {
      slice: "breast-surgery", population: { cancer: "breast-cancer" },
      intervention: [seen("bath-pathogenic-or-likely-pathogenic-variant")],
      comparator: [], comparatorKind: "none",
    },
    series,
    initial: {
      slice, population: metastatic, intervention: [seen("cns-at-metastatic-diagnosis")],
      comparator: [seen("no-cns-at-metastatic-diagnosis")], comparatorKind: "observation",
    },
    cns: {
      ...series, intervention: [seen("lin-cns-metastasis")],
      population: { ...metastatic, cnsMetastasisStatus: ["active-untreated", "leptomeningeal"] },
    },
  },
  limits: {
    surgery: "This count covers everyone who tested positive at the unit, including people with distant spread. It does not measure the effect of testing on the choice of operation.",
    detection: "Most scans followed neurological symptoms. This historical series included only people with metastatic disease and cannot estimate the risk for everyone with early breast cancer.",
    historical: "The centre identified patients through past treatment records. Treatment has changed since then and this group median cannot predict an individual's survival.",
    clock: "The clock started at diagnosis of spread to the brain or its lining. This historical estimate applies to the group who developed that spread.",
    adjusted: "The researchers adjusted for age and race. Differences in other features of the disease could also affect survival. Grouping people by spread at any time gave no clear survival difference.",
    landmark: "These historical estimates use the sites involved at the first metastatic diagnosis. The group with central nervous system involvement was small, and later spread did not change the original groups.",
    treatment: "Patients could receive several types of treatment. The records describe care at the centre and cannot show whether a treatment extended survival.",
  },
  readings: [
    ["bath-no-surgery", "bath", "treatment-received", "surgery", "In the Bath audit, 2 of 28 people with a pathogenic or likely pathogenic variant did not have surgery because the cancer had spread to distant sites."],
    ["lin-os", "series", "overall-survival", "historical", "In the historical Dana-Farber series of metastatic triple-negative breast cancer, median survival was 13.3 months from metastatic diagnosis."],
    ["lin-os-from-cns", "cns", "overall-survival", "clock", "Among the 53 people in the Dana-Farber series with spread to the brain or its lining, median survival was 4.9 months from that diagnosis."],
    ["lin-hazard", "initial", "overall-survival", "adjusted", "In the Dana-Farber series, the rate of death was 3.4 times as high when the central nervous system was already involved at metastatic diagnosis as when it was not."],
    ["lin-survival-1", "initial", "overall-survival", "landmark", "At one year from metastatic diagnosis, estimated survival in the Dana-Farber series was 18.8% with central nervous system involvement at diagnosis and 61.6% without it."],
    ["lin-survival-2", "initial", "overall-survival", "landmark", "At two years from metastatic diagnosis, estimated survival in the Dana-Farber series was 0% with central nervous system involvement at diagnosis and 21.8% without it."],
    ["lin-survival-3", "initial", "overall-survival", "landmark", "At three years from metastatic diagnosis, estimated survival in the Dana-Farber series was 0% with central nervous system involvement at diagnosis and 14.4% without it."],
    ["lin-cns-initial", "series", "cns-recurrence", "detection", "At first metastatic diagnosis, 16 of 116 people in the Dana-Farber series had spread to the brain or its lining."],
    ["lin-isolated", "series", "cns-recurrence", "detection", "In 4 of 116 people in the Dana-Farber series, the central nervous system was the only site of spread at first metastatic diagnosis."],
    ["lin-cns-ever", "series", "cns-recurrence", "detection", "Including later diagnoses, 53 of 116 people in the Dana-Farber series had spread to the brain or its lining."],
    ["lin-wbrt", "cns", "treatment-received", "treatment", "In the Dana-Farber series, 47 of 53 people with central nervous system involvement received whole-brain radiotherapy."],
    ["lin-srs", "cns", "treatment-received", "treatment", "In the Dana-Farber series, 7 of 53 people with central nervous system involvement received stereotactic radiosurgery."],
    ["lin-none", "cns", "treatment-received", "treatment", "In the Dana-Farber series, 3 of 53 people with central nervous system involvement had no treatment directed at those sites."],
    ["lin-multiple", "cns", "treatment-received", "treatment", "In the Dana-Farber series, 13 of 53 people with central nervous system involvement received more than one line of treatment for it."],
  ],
  rules: {
    kind: (_, c) => c.endpoint === "overall-survival" ? "prognosis" : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association" : "observational-rate",
  },
});
