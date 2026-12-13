import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool154-gu-mel-hnscc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as headNeck } from "./hnscc-treatment/bindings";
import { hpv } from "./hnscc-treatment/situations";
import { ADJUVANT } from "./rcc-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. NCT01302834 also confirms that
// RTOG 1016 measured locoregional failure and distant metastasis from randomisation.
// PMC5972549  ccc82a9af15b1f3fc27c3a7dcfeadd8fc427498d3460d9d33024c72a3151491b
// PMC6541928  c6ad52b9ff994092f711a03259861abccd94e55ffec907e2867afe2d430df079
// PMC10259621 35f058f1e51263341ba22b3d4cda28475e20760433c597dc43fbd47ba1df4116
// PMC12314471 da2c4afd1e15fcfee4d9aa1849e80d7f49977b612342b74bad46e3ac493ee848

const renal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p154-cm914-sarcomatoid", containedIn: "cm914-part-a", n: 40, description: "CheckMate 914 part A participants with sarcomatoid features at baseline." },
    { id: "p154-cm914-treated", containedIn: "cm914-part-a", description: "CheckMate 914 part A safety population, 404 given combination therapy and 407 placebo." },
  ],
};
const hn: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p154-rtog-treated", trial: "rtog-1016", containedIn: "hn-rtog1016-eligible", description: "Eligible RTOG 1016 patients who started protocol treatment." },
    { id: "p154-rtog-ps0", trial: "rtog-1016", containedIn: "hn-rtog1016-eligible", description: "RTOG 1016 participants with baseline Zubrod performance status 0." },
    { id: "p154-rtog-ps1", trial: "rtog-1016", containedIn: "hn-rtog1016-eligible", description: "RTOG 1016 participants with baseline Zubrod performance status 1." },
  ],
};
const additions: Record<string, SliceAddition> = { "rcc-treatment": renal, "hnscc-treatment": hn };

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  population: Situation;
  slice: SliceAddition;
};
const cm914: Design = {
  slice: renal, population: ADJUVANT, intervention: ["nivolumab", "ipilimumab"], comparator: [], comparatorKind: "placebo",
};
const rtog: Design = { slice: hn, population: hpv, ...headNeck.cetuximabRt, comparatorKind: "active" };

// Keep the original abstract results and their later cuts intact. All full-text
// comparisons share the trial cohorts, including analyses with different readers.
const pending = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && r.id.startsWith("p154-") && "endpointType" in r ? [[r.id, r] as const] : []));

function add(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const r = pending.get(result);
  if (!r) throw new Error("Missing or repeated Pool 154 result " + result);
  pending.delete(result);
  const { population, slice, comparatorKind, ...contrast } = design;
  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const rate = r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "landmark-rate";
  const applicability: Record<string, string> = {};
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  slice.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  slice.claims.push({
    id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: r.timeOrigin },
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : rate ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  slice.defeaters.push({
    id: id + "-limit", kind: "undercutting", status: "residual", target: { claim: id }, basis: { result }, statement: limit,
  });
}

const os = "overall-survival";
const pfs = "progression-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

add("p154-rtog-os-margin", rtog, os,
  "With radiotherapy, cetuximab failed to show noninferiority to cisplatin for survival. The upper confidence bound of 1.94 exceeded the margin of 1.45.",
  "The monitoring committee recommended disclosure at an interim analysis. The trial enrolled patients eligible for cisplatin.");
add("p154-rtog-os-logrank", rtog, os,
  "The additional survival comparison found a higher hazard of death with cetuximab than cisplatin alongside radiotherapy (hazard ratio 1.45).",
  "This additional one-sided log-rank test was unplanned. The paper reports a two-sided confidence interval for the hazard ratio.");
add("p154-rtog-distant", rtog, "distant-metastasis",
  "The hazard ratio for distant metastasis with cetuximab versus cisplatin alongside radiotherapy was 1.49.",
  "The confidence interval includes equal hazards and a substantial increase. The secondary analysis cannot establish equivalence.");
add("p154-rtog-local", rtog, "locoregional-recurrence",
  "The hazard of locoregional failure was higher with cetuximab than cisplatin alongside radiotherapy (hazard ratio 2.05).",
  "This secondary endpoint includes failures requiring salvage surgery. It does not isolate the risk of a new recurrence after complete response.");
const performance = "These performance status comparisons were unplanned. After adjustment for multiple comparisons, the difference between the subgroups was not statistically significant.";
add("p154-rtog-pfs-ps0", rtog, pfs,
  "At Zubrod performance status 0, the hazard ratio for progression or death with cetuximab versus cisplatin alongside radiotherapy was 1.43.", performance);
add("p154-rtog-pfs-ps1", rtog, pfs,
  "At Zubrod performance status 1, the hazard ratio for progression or death with cetuximab versus cisplatin alongside radiotherapy was 2.68.", performance);
add("p154-rtog-acute", rtog, ae,
  "Acute grade 3 or 4 treatment-related adverse events occurred in 77.4% with cetuximab and 81.7% with cisplatin alongside radiotherapy.",
  "The comparison included patients who started treatment. Similar overall rates can hide different types and numbers of events per patient.");
add("p154-rtog-late", rtog, ae,
  "Late grade 3 or 4 treatment-related adverse events occurred in 16.5% with cetuximab and 20.4% with cisplatin alongside radiotherapy.",
  "Late effects were assessed after the acute period. The overall rate does not describe individual toxicities such as hearing impairment.");

// The printed recurrence/death total disagrees with the arm counts. Keep the
// reported HR and omit the inconsistent event tally. The OS counts are separate.
add("p154-cm914-central", cm914, dfs,
  "After nephrectomy, central review found no clear disease-free survival benefit with nivolumab plus ipilimumab versus placebo (hazard ratio 0.92).",
  "The interval includes both benefit and harm. This comparison concerns high-risk disease after surgery.");
add("p154-cm914-investigator", cm914, dfs,
  "Investigators also found no clear difference in disease-free survival with nivolumab plus ipilimumab versus placebo (hazard ratio 0.92).",
  "The investigators assessed the same patients as the central reviewers. The interval includes equal hazards.");
add("p154-cm914-uncensored", cm914, dfs,
  "When follow-up continued through subsequent therapy, the hazard ratio for recurrence or death with nivolumab plus ipilimumab versus placebo was 0.93.",
  "This sensitivity analysis uses the same participants and a different censoring rule. Its interval includes equal hazards.");
add("p154-cm914-dfs-24m", cm914, dfs,
  "At 24 months, an estimated 76% with nivolumab plus ipilimumab and 74% with placebo were alive without recurrence.",
  "This comparison at a single time point cannot establish a lasting reduction in recurrence.");
add("p154-cm914-sarcomatoid", cm914, dfs,
  "Among 40 patients with sarcomatoid features, the hazard ratio for recurrence or death with nivolumab plus ipilimumab versus placebo was 0.29.",
  "This small exploratory subgroup cannot establish that sarcomatoid features predict benefit. The primary comparison in the whole trial was inconclusive.");
add("p154-cm914-deaths", cm914, os,
  "By the cutoff, 33 of 405 patients assigned nivolumab plus ipilimumab and 28 of 411 assigned placebo had died.",
  "Too few deaths had occurred for the planned interim survival analysis. These counts ignore censoring and cannot establish a survival difference.");
add("p154-cm914-related", cm914, ae,
  "Grade 3 or 4 treatment-related adverse events occurred in 28% with nivolumab plus ipilimumab and 2% with placebo.",
  "These rates cover treated patients and depend on attribution. They exclude fatal events.");
add("p154-cm914-stop", cm914, stop,
  "Treatment-related adverse events led to discontinuation in 29% with nivolumab plus ipilimumab and 1% with placebo.",
  "This measure includes events of any grade among patients who started treatment. It does not establish whether symptoms persisted.");

if (pending.size) throw new Error("Uncited Pool 154 results " + [...pending.keys()].join(", "));

export function appendPool154(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
