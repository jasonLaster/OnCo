import batch from "../paper-results-fulltext-pool377-w53-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

// The FDA summary of eflornithine for high-risk neuroblastoma (PMID 38917371) adds the overall survival ratio, the
// FDA's conservative sensitivity analysis, a later-controls analysis and a hearing-aid safety rate. The ReDO project
// paper (PMID 25075216) is a proposal for repurposing drugs and reports no result of its own, so it has no readings.
const additions = { "neuroblastoma-treatment": {
  cohorts: [{ id: "p377-safety-pooled", trial: "nmtrc003", n: 360, description: "Pooled eflornithine safety population from Study 3(b) and Study 14" }],
  bindings: [], claims: [], defeaters: [],
} };

const designs = {
  dfmo: {
    slice: "neuroblastoma-treatment", intervention: ["eflornithine"], comparator: [], comparatorKind: "observation",
    regimen: "Eflornithine after anti-GD2 immunotherapy",
    population: { cancer: "neuroblastoma", nblSetting: ["high"], nblPhase: ["after-antibody"], nblPostAntibodyResponse: ["partial-or-better"] },
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  external: "Patients came from different studies. Matching cannot rule out differences in follow-up, treatment timing or who was well enough to enrol.",
  sensitivity: "This is one of the FDA's extra checks of the matched comparison. It uses far fewer patients and wider intervals, and it does not remove the differences between studies.",
  safety: "The rate comes from two studies pooled with no comparison group, so it does not show how much hearing loss eflornithine adds.",
};

const who = "children with high-risk neuroblastoma in remission after immunotherapy";

export const pool377 = definePool({
  pool: 377, results: batch, additions, designs, limits, prefix: "38917371-",
  readings: [
    ["os-primary", "dfmo", "overall-survival", "external", `Among ${who}, the FDA reported an overall survival hazard ratio of 0.32 for eflornithine compared with matched external controls from ANBL0032 in the primary analysis.`],
    ["efs-fda-conservative", "dfmo", "event-free-survival", "sensitivity", `In the FDA's conservative sensitivity analysis the event-free survival hazard ratio was 0.59, with a confidence interval that crosses no effect, for eflornithine compared with matched external controls.`],
    ["os-fda-conservative", "dfmo", "overall-survival", "sensitivity", `In the FDA's conservative sensitivity analysis the overall survival hazard ratio was 0.16 for eflornithine compared with matched external controls.`],
    ["efs-index-2012", "dfmo", "event-free-survival", "sensitivity", `When control patients with earlier index dates were excluded, the event-free survival hazard ratio was 0.63, with a confidence interval that crosses no effect.`],
    ["os-index-2012", "dfmo", "overall-survival", "sensitivity", `When control patients with earlier index dates were excluded, the overall survival hazard ratio was 0.45.`],
    ["hearing-aid", "dfmo", "adverse-event", "safety", `New or worsening hearing loss needing new hearing aids occurred in 7% of the pooled eflornithine safety population.`],
  ],
  rules: {
    applicability(r, context) {
      const notes = DEFAULT_RULES.applicability(r, context);
      if (r.groupBasis === "received-treatment" && r.endpointType !== "safety") notes.confounded = limits.external;
      return notes;
    },
    kind: r => r.endpointType === "safety" ? "safety" : "effect",
    inference: r => r.endpointType === "safety" ? "rate-description" : "observational-comparison",
  },
});
