import batch from "../paper-results-fulltext-pool361-w51-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// ASCENT-J02, a single-arm phase 2 cohort in Japan (PMID 39302614), and a case-control study of hepatitis C and
// liver cancer in Georgia (PMID 39333949). The Georgian study compares no treatments, so it has no readings.
const additions = {
  "metastatic-tnbc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [{ id: "p361-aj02-p2", trial: "nct05101096", n: 36, description: "ASCENT-J02 phase 2 triple-negative breast cancer cohort in Japan, sacituzumab govitecan 10 mg/kg" }],
  },
};

const designs = {
  j02: {
    slice: "metastatic-tnbc", intervention: ["sacituzumab-govitecan"], comparator: [], comparatorKind: "none",
    population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-later-line"] },
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  early: "All 36 patients in Japan received the same drug. Follow-up was short, with a median of about six months.",
  safety: "All 36 patients in Japan received the same drug, so this cannot show how often the same events happen on other treatment.",
};

const who = "36 previously treated patients with triple-negative breast cancer in Japan";

export const pool361 = definePool({
  pool: 361, results: batch, additions, designs, limits, prefix: "39302614-",
  readings: [
    ["orr-irc", "j02", "objective-response", "early", `An independent committee confirmed a response to sacituzumab govitecan in 25% of ${who}.`],
    ["orr-inv", "j02", "objective-response", "early", `Investigators found a response to sacituzumab govitecan in 28% of ${who}.`],
    ["pfs-irc", "j02", "progression-free-survival", "early", `By independent review, median progression-free survival on sacituzumab govitecan was 5.6 months in ${who}.`],
    ["g3", "j02", "adverse-event", "safety", `A grade 3 or higher adverse event was recorded during treatment with sacituzumab govitecan in 72% of ${who}.`],
    ["interrupt", "j02", "adverse-event", "safety", `Adverse events led to a pause in sacituzumab govitecan treatment in 75% of ${who}.`],
    ["reduce", "j02", "adverse-event", "safety", `Adverse events led to a lower dose of sacituzumab govitecan in 28% of ${who}.`],
    ["stop", "j02", "treatment-discontinuation", "safety", `None of the ${who} stopped sacituzumab govitecan because of an adverse event.`],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "The study had no comparison group. " },
  },
});
