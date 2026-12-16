import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool179-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Same reports and data cuts. Promote unlabelled rows in place and retain the ids
// already used in claims. Neither sensitivity analyses nor subsets supersede ITT.
type Row = {
  id?: string; kind: string; population: string; endpoint?: string; cohort?: string;
  estimate?: number; groups?: unknown[]; timeOrigin?: string;
};

const promote = new Set([
  "p179-oct-combo", "p179-oct-stop", "p179-oct-response",
  "p179-logs-high", "p179-logs-low", "p179-logs-chemo-high", "p179-logs-chemo-low",
  "p179-logs-orr-high", "p179-logs-orr-low", "p179-logs-pfs-test", "p179-logs-orr-test",
]);

const thresholds = [120, 160].flatMap(cut => ["high", "low"].map(level => ({
  id: `p179-logs-${level}-${cut}`, containedIn: "p179-logs-perk",
  description: `GOG 281 tumours with a phospho-ERK histoscore ${level === "high" ? "above" : "at or below"} ${cut} in the sensitivity analysis.`,
  suffix: `, ${level} phospho-ERK at cutoff ${cut}`,
})));

export function registerPool179(byPmid: Record<string, unknown[]>, data: Record<string, Row[]>) {
  for (const [pmid, records] of Object.entries(data)) {
    const rows = byPmid[pmid] as Row[];
    for (const row of records) {
      if (!row.id) throw new Error("Missing result id in pool 179");
      if (row.id.startsWith("p179-") && !promote.has(row.id)) {
        rows.push(row);
        continue;
      }
      const matches = rows.filter(old => old.kind === row.kind && old.endpoint === row.endpoint &&
        old.estimate === row.estimate && (old.id ? old.id === row.id :
          promote.has(row.id!) && old.population === row.population &&
          JSON.stringify(old.groups) === JSON.stringify(row.groups)));
      if (matches.length !== 1) throw new Error("Expected one matching result for " + row.id);
      rows[rows.indexOf(matches[0])] = row;
    }
  }

  // OCTOVA protocol, PMC7813404, Statistical analysis. PFS starts at randomisation.
  byPmid["38245661"] = (byPmid["38245661"] as Row[]).map(row => {
    if (row.endpoint !== "Progression-free survival") return row;
    return { ...row, timeOrigin: "randomization",
      ...(row.population.endsWith(", intention to treat") && { cohort: "octova-cohort" }) };
  });

  // NCT02101788 defines PFS from study entry. Keep the alternative histoscore
  // thresholds separate from the split at the median, even for the same assay.
  byPmid["41378992"] = (byPmid["41378992"] as Row[]).map(row => {
    if (!row.endpoint?.startsWith("Progression-free survival")) return row;
    const cohort = row.cohort ?? thresholds.find(t => row.population.endsWith(t.suffix))?.id ??
      (row.population.endsWith(", high phospho-ERK") ? "logs-perk-cohort" :
       row.population.endsWith(", low phospho-ERK") ? "p179-logs-low" : undefined);
    return { ...row, cohort, timeOrigin: "registration" };
  });
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  population: Situation;
};
const residual: Situation = {
  cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"],
  neoadjuvantImmunotherapy: ["not-given"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const bi: Design = {
  population: { ...residual, pathologicResponse: ["rcb-ii", "rcb-iii"] },
  intervention: ["nivolumab", "ipilimumab"], comparator: ["capecitabine"], comparatorKind: "active",
};
const ox: Design = {
  population: residual, intervention: ["nivolumab", "capecitabine"], comparator: ["nivolumab"], comparatorKind: "active",
};
const oxArms: Design = {
  population: residual, intervention: [strategy("oxel-three-arms")], comparator: [], comparatorKind: "none",
};
const marker: Design = { population: residual, intervention: [], comparator: [], comparatorKind: "none" };
const combo = strategy("olaparib-cediranib");
const oct: Design = {
  population: { cancer: "ovarian" }, intervention: [combo], comparator: ["olaparib"], comparatorKind: "active",
};
const octArms: Design = {
  population: oct.population, intervention: [strategy("octova-three-arms")], comparator: [], comparatorKind: "none",
};
const logs: Design = {
  population: { cancer: "ovarian", ovarianGrade: ["low-grade"] },
  intervention: ["trametinib"], comparator: [strategy("standard-care")], comparatorKind: "active",
};
const chemo: Design = { ...logs, comparator: [strategy("chemotherapy")] };
const pfs = "progression-free-survival";
const response = "objective-response";
const biLimit = "The trial stopped for myocarditis before the planned number of recurrences or deaths. The interval allows for benefit or harm.";
const subset = "The tissue analysis was exploratory. The investigators used the median score in the available samples, so the threshold needs independent testing.";
const chemoLimit = "The comparison excludes people assigned to hormonal therapy. It answers a narrower question than the comparison with all standard treatments.";
const sequencing = "Only patients with suitable tumour samples contributed. Response within a mutation group cannot establish a difference in treatment benefit between groups.";
const broad = "This sensitivity analysis allowed clinical progression during follow-up. It used the same patients and a narrower confidence interval than usual.";
const readings: Record<string, [Design, Endpoint, statement: string, limitation: string]> = {
  "breastimmune-03-dfs-hr-itt": [bi, "disease-free-survival",
    "In BREASTIMMUNE (residual RCB-II or RCB-III triple-negative breast cancer without prior immunotherapy), adjuvant nivolumab plus ipilimumab did not show a clear disease-free survival advantage over capecitabine after median 34.3 months of follow-up (hazard ratio 0.84, 95% CI 0.45 to 1.59).", biLimit],
  "breastimmune-03-os-hr-itt": [bi, "overall-survival",
    "In BREASTIMMUNE (residual RCB-II or RCB-III triple-negative breast cancer without prior immunotherapy), the overall survival hazard ratio with adjuvant nivolumab plus ipilimumab versus capecitabine was 0.98 (95% CI 0.44 to 2.20; P = 0.9673).", biLimit],
  "breastimmune-03-locoregional-hr-itt": [bi, "locoregional-recurrence-free",
    "In BREASTIMMUNE (residual RCB-II or RCB-III triple-negative breast cancer without prior immunotherapy), the locoregional recurrence-free survival hazard ratio with adjuvant nivolumab plus ipilimumab versus capecitabine was 1.31 (95% CI 0.40 to 4.28; P = 0.6586).", biLimit],
  "breastimmune-03-metastasis-free-hr-itt": [bi, "distant-disease-free-survival",
    "In BREASTIMMUNE (residual RCB-II or RCB-III triple-negative breast cancer without prior immunotherapy), the metastasis-free survival hazard ratio with adjuvant nivolumab plus ipilimumab versus capecitabine was 0.86 (95% CI 0.42 to 1.77; P = 0.6819).", biLimit],
  "p179-bi-local": [bi, "local-recurrence",
    "In BREASTIMMUNE (residual triple-negative breast cancer), local relapse occurred in 6 of 45 people assigned nivolumab plus ipilimumab and 5 of 50 assigned capecitabine.",
    "The counts omit the timing of relapse. Local and distant relapses can occur in the same person."],
  "p179-bi-distant": [bi, "distant-metastasis",
    "In BREASTIMMUNE (residual triple-negative breast cancer), metastatic relapse occurred in 13 of 45 people assigned nivolumab plus ipilimumab and 17 of 50 assigned capecitabine.",
    "These counts do not account for time under observation or deaths before relapse."],
  "p179-bi-any": [bi, "adverse-event",
    "In BREASTIMMUNE (residual triple-negative breast cancer), treatment-related adverse events affected 43 of 45 people on nivolumab plus ipilimumab and 48 of 50 on capecitabine.",
    "Combining mild and severe events can hide important differences in the type and severity of harm."],
  "p179-bi-onset": [{ ...bi, comparator: [], comparatorKind: "none" }, "cardiac-event",
    "In BREASTIMMUNE (residual triple-negative breast cancer), among the 5 people who developed grade 3 myocarditis on nivolumab plus ipilimumab, the median time to onset was 23 days.",
    "The timing describes only people who developed myocarditis. It cannot estimate the risk for everyone starting treatment."],

  "oxel-os-2y-itt": [oxArms, "overall-survival",
    "In OXEL, estimated survival at 2 years was 83% with nivolumab plus capecitabine, 80% with capecitabine and 70% with nivolumab.",
    "The primary endpoint was change in peripheral immunoscore. This small trial could not establish a survival advantage."],
  "p179-ox-low": [ox, "invasive-disease-free-survival",
    "In OXEL (residual triple-negative breast cancer), patients with a post-hoc landmark immunoscore at or below the median had a lower hazard of an invasive disease-free survival event with nivolumab plus capecitabine versus nivolumab alone (hazard ratio 0.027, 95% CI 0.002 to 0.35).",
    "The investigators developed this second score after the trial began. The small subgroup cannot establish that the score predicts benefit from adding capecitabine."],
  "p179-ox-dna": [marker, "invasive-disease-free-survival",
    "Detectable circulating tumour DNA before adjuvant therapy was associated with shorter invasive disease-free survival in OXEL. The adjusted hazard ratio was 50.70 (95% CI 6.52 to 393.98).",
    "The very wide interval shows how uncertain the size of the association is. The comparison pooled treatments and cannot identify the better drug."],
  "p179-ox-os": [marker, "overall-survival",
    "In OXEL (residual triple-negative breast cancer), patients with detectable circulating tumour DNA at baseline had shorter overall survival than those without detectable DNA.",
    "The test compared outcomes by biomarker status across treatment groups. Baseline disease burden may explain the difference."],
  "p179-ox-any": [oxArms, "adverse-event",
    "In OXEL (residual triple-negative breast cancer), drug-related adverse events affected 11 of 15 people on nivolumab, 14 of 15 on capecitabine and 14 of 15 on both drugs.",
    "Small groups and open treatment assignment limit comparisons of side effects. These counts include mild events."],
  "p179-ox-recurrence": [oxArms, "distant-metastasis",
    "Across OXEL treatment groups, 16 of 45 patients had a distant recurrence by a median follow-up of 20.4 months.",
    "The pooled count combines all treatments and follow-up times. It cannot estimate the benefit of a particular regimen."],

  "p179-oct-combo": [oct, pfs,
    "OCTOVA reported a hazard ratio for progression or death of 0.73 with olaparib plus cediranib versus olaparib (60% CI 0.59 to 0.89, one-sided p = 0.1).",
    "The trial used a one-sided threshold of 0.2 and a 60% interval. This early signal needs confirmation in a larger trial."],
  "p179-oct-broad-weekly": [{ ...oct, intervention: ["paclitaxel"] }, pfs,
    "Including clinical progression, the hazard ratio for weekly paclitaxel versus olaparib was 0.86 (60% CI 0.71 to 1.05).",
    broad + " The interval includes no difference."],
  "p179-oct-broad-combo": [oct, pfs,
    "Including clinical progression, the hazard ratio for olaparib plus cediranib versus olaparib was 0.71 (60% CI 0.59 to 0.87).", broad],
  "p179-oct-modifier": [octArms, pfs,
    "The OCTOVA investigators described broadly consistent progression-free survival effects across groups defined by prior treatment and BRCA status.",
    "The exploratory subgroup analyses reported no interaction p-values. Wide intervals leave open the possibility of differences."],
  "p179-oct-stop": [octArms, "treatment-discontinuation",
    "Adverse events led 4% of patients on weekly paclitaxel, 9% on olaparib and 2% on olaparib plus cediranib to stop treatment.",
    "These rates describe people who started therapy. Dose changes could allow someone to continue despite toxicity."],
  "p179-oct-response": [{ ...oct, intervention: ["paclitaxel"], comparator: [combo] }, response,
    "Among evaluable patients, a confirmed partial response occurred in 15 of 44 on weekly paclitaxel and 6 of 44 on olaparib plus cediranib.",
    "This counts partial responses only. The primary comparisons each used olaparib alone as the reference."],

  "p179-logs-high": [logs, pfs,
    "With high tumour phospho-ERK, median progression-free survival was 20.1 months on trametinib and 5.6 months on standard care.", subset],
  "p179-logs-low": [logs, pfs,
    "With low tumour phospho-ERK, median progression-free survival was 7.2 months on trametinib and 7.3 months on standard care.", subset],
  "p179-logs-chemo-high": [chemo, pfs,
    "In the high phospho-ERK comparison restricted to chemotherapy as the control, median progression-free survival was 15.9 months on trametinib and 5.4 months on chemotherapy.", chemoLimit],
  "p179-logs-chemo-low": [chemo, pfs,
    "In the low phospho-ERK comparison restricted to chemotherapy as the control, median progression-free survival was 6.8 months on trametinib and 10.2 months on chemotherapy.", chemoLimit],
  "p179-logs-orr-high": [logs, response,
    "With high phospho-ERK, 10 of 28 evaluable patients responded to trametinib and 3 of 34 to standard care.", subset],
  "p179-logs-orr-low": [logs, response,
    "With low phospho-ERK, 4 of 35 evaluable patients responded to trametinib and 0 of 41 to standard care.", subset],
  "p179-logs-pfs-test": [logs, pfs,
    "The effect of trametinib versus standard care on progression-free survival differed by tumour phospho-ERK status in this exploratory analysis (interaction p = 0.023).", subset],
  "p179-logs-orr-test": [logs, response,
    "The investigators found no clear difference by phospho-ERK status in the effect of trametinib on response (interaction p = 0.464).", subset],
  "p179-logs-mut-pfs": [logs, pfs,
    "The analysis found no clear evidence that KRAS, BRAF or NRAS mutation status modified the effect of trametinib on progression-free survival (interaction p = 0.719).", sequencing],
  "p179-logs-mut-orr": [logs, response,
    "The test for a difference in response benefit by KRAS, BRAF or NRAS mutation status gave p = 0.054.", sequencing],
  "p179-logs-orr-mut": [logs, response,
    "Among patients with a KRAS, BRAF or NRAS mutation, 11 of 22 responded to trametinib and 2 of 22 to standard care.", sequencing],
  "p179-logs-orr-wt": [logs, response,
    "Among patients without a KRAS, BRAF or NRAS mutation, 4 of 48 responded to trametinib and 3 of 42 to standard care.", sequencing],
};

const breast: SliceAddition = { claims: [], bindings: [], defeaters: [], cohorts: [
  { id: "p179-bi-cases", containedIn: "breastimmune-03-itt", n: 5, description: "BREASTIMMUNE-03 participants with grade 3 myocarditis on nivolumab plus ipilimumab." },
  { id: "p179-ox-low", containedIn: "oxel-itt", description: "OXEL participants with a baseline peripheral immunoscore #2 at or below the median." },
] };
const ovarian: SliceAddition = { claims: [], bindings: [], defeaters: [], cohorts: [
  { id: "p179-oct-response", containedIn: "octova-cohort", description: "OCTOVA participants evaluable for RECIST response." },
  { id: "p179-logs-tissue", containedIn: "logs-cohort", n: 170, description: "GOG 281 translational cohort with diagnostic tissue, 85 patients per arm (Table 1)." },
  { id: "p179-logs-perk", containedIn: "p179-logs-tissue", n: 148, description: "Tumours with evaluable phospho-ERK staining." },
  { id: "p179-logs-low", containedIn: "p179-logs-perk", description: "Tumours with a phospho-ERK histoscore at or below the median." },
  { id: "p179-logs-wes", containedIn: "p179-logs-tissue", n: 134, overlapsWith: ["p179-logs-perk"], description: "GOG 281 patients with tumour exome sequencing." },
  { id: "p179-logs-mut", containedIn: "p179-logs-wes", description: "Sequenced tumours with a KRAS, BRAF or NRAS mutation." },
  { id: "p179-logs-wt", containedIn: "p179-logs-wes", description: "Sequenced tumours without a KRAS, BRAF or NRAS mutation." },
  ...thresholds.map(({ id, containedIn, description }) => ({ id, containedIn, description })),
] };

for (const [pmid, rows] of Object.entries(batch)) {
  const extra = pmid === "38538574" || pmid === "41314029" ? breast : ovarian;
  for (const row of rows) {
    const result = row.id;
    const [{ population, intervention, comparator, comparatorKind }, endpoint, statement, limitation] = readings[result];
    const id = "p179-claim-" + result.replace(/^p179-/, "");
    const single = row.groupBasis === "single-group";
    const prognostic = row.groupBasis === "measured-characteristic";
    const safety = row.endpointType === "safety";
    const descriptive = row.kind === "observed-proportion" || row.kind === "reported-percentage" || row.kind === "landmark-rate";
    const subgroup = "subgroup" in row && row.subgroup;
    const applicability: Record<string, string> = {};
    if (subgroup) applicability.subgroup = limitation;
    if ("analysis" in row && (row.analysis === "post-hoc" || row.analysis === "exploratory")) applicability.analysis = limitation;
    if ("confidenceInterval" in row && row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
      applicability.imprecise = limitation;
    }
    const timeOrigin = "timeOrigin" in row && (row.timeOrigin === "registration" || row.timeOrigin === "randomization")
      ? row.timeOrigin : undefined;
    // The two whole-trial hazard ratios already have bindings in tnbc-residual.
    if (result !== "breastimmune-03-dfs-hr-itt" && result !== "breastimmune-03-os-hr-itt") {
      extra.bindings.push({ result, population, intervention, comparator, comparatorKind, endpoint });
    }
    extra.claims.push({
      id, statement, situation: population, intervention, comparator, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : prognostic ? "prognosis" : descriptive ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : prognostic ? "prognostic-association" : descriptive ? "rate-description" :
          subgroup ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: result === "p179-ox-low" ? "open" : "residual", statement: limitation,
    });
    if (single) extra.defeaters.push({
      id: id + "-no-control", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "open",
      statement: "This descriptive analysis has no separate control group and cannot establish a treatment effect.",
    });
  }
}

export function appendPool179(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "tnbc-residual" ? breast : name === "ovarian-recurrent" ? ovarian : undefined;
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
