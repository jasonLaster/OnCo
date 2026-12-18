import batch from "../paper-results-fulltext-pool107-unread-2026-12.json";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const exploratory = new Set(Object.values(batch).flatMap((rows: { id?: string; analysis?: string }[]) =>
  rows.flatMap(row => row.id && (row.analysis === "exploratory" || row.analysis === "post-hoc") ? [row.id] : []),
));

// All four trials enrolled across tumour sites. The host slices organise the
// records only. Keep the basket population even for a single reported case.
// SHA-256 of the JATS downloads before parsing.
// PMC9394388 (NCBI efetch) dd3b437ea204a67484111e6ba1b6529111e7ceee1c6050434aaf977cd085acf1
// PMC10053355 (Europe PMC) 8b21e24405647f9081fb4a3cd4ad9873569a42e03c702601b0e4ead2a2d549ea
// PMC10957469 (Europe PMC) acedee0df615a7d175ed51a2e86fdc9beb98a33ae6c3fdb9672015c549a15f9c
// PMC11734590 (Europe PMC) 9b208c4fd83c676cb367cd25883f7fb8695cf93c8e2dc29692dc808d1ead91b0

const limits = {
  response: "The trial pooled different tumour types. Responses in this selected group do not establish a survival benefit or the chance of response in one cancer.",
  stable: "Stable disease includes tumours that did not shrink. Early withdrawals and differences in the timing of scans can change who is assessable.",
  small: "The tumour groups are very small and share patients with the overall analysis. The subgroup estimates cannot establish differences in treatment benefit.",
  survival: "Follow-up was limited and some interval bounds could not be estimated. Tumour mix and later therapy may influence survival.",
  association: "The comparison is between measured characteristics within the treated group. Differences in tumour type or prior treatment may explain the association.",
  assay: "Local and central assays did not always agree. Retesting depended on available tissue and these analyses share participants.",
  marker: "This exploratory analysis depends on available specimens. A marker associated with outcome on one regimen does not establish who benefits from it.",
  conflict: "The baseline table and the response paragraph give different lower limits for this CPS group. The exact band is uncertain.",
  model: "The small development sample was used to assess discrimination. Performance in new patients is unknown.",
  exit: "These counts describe disposition at cutoff. Progression, withdrawal and toxicity can end observation at different times.",
  duration: "Entry into this analysis depends on the response already observed. Ongoing responses may last longer than the reported follow-up.",
  reverse: "The denominator is people with stable disease. This does not estimate the chance of stabilisation for a patient with this tumour type.",
  case: "This is an individual observation. Changes in tumour volume or blood markers cannot substitute for a confirmed response or survival estimate.",
  escalation: "Initial dose groups were small and dose escalation was not randomised. Exposure and time at risk differed between participants.",
  doses: "These are counts of events or administrations. One participant can contribute repeatedly, so the count does not measure individual risk.",
  dlt: "The protocol defined which toxicities limited dosing. Monitoring and supportive care during escalation can affect this finding.",
  tox: "These are reports during treatment. Seriousness, severity and attribution are separate judgements. Small cohorts can miss uncommon harms.",
  fatal: "Deaths during treatment may reflect disease progression. These reports do not establish a drug-related death rate.",
};

const additions: Record<string, SliceAddition> = {};

function study(host: string, prefix: string, regimen: string, intervention: SliceAddition["bindings"][number]["intervention"],
  cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = additions[host] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  const situation = { cancer: "basket-trial" };
  const treatment = { intervention, comparator: [], regimen };
  return (key: string, endpoint: Endpoint, limit: keyof typeof limits, statement: string) => {
    const result = prefix + key;
    const id = result + "-claim";
    const timed = endpoint === "overall-survival" || endpoint === "progression-free-survival";
    const safety = endpoint === "adverse-event" || (endpoint === "treatment-discontinuation" && limit !== "exit");
    data.bindings.push({ result, population: situation, endpoint, ...treatment, comparatorKind: "none" });
    data.claims.push({
      id, statement, situation, ...treatment, kind: safety ? "safety" : "rate",
      outcome: { endpoint, ...(timed ? { timeOrigin: "start-of-treatment" as const } : {}) },
      evidence: [{ result, direction: "supports", inference: "single-arm", applicability: exploratory.has(result) ? { analysis: limits[limit] } : {} }],
    });
    data.defeaters.push({
      id: id + "-no-control", target: { claim: id }, kind: "undercutting", status: "open", basis: { result },
      statement: "There was no concurrent control arm. " + limits[limit],
    });
  };
}

export function appendPool107(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

{
  const record = study("cup-treatment", "p107-my-", "MyPathway atezolizumab for high tumour mutational burden", ["atezolizumab"], [
    { id: "p107-my-all", description: "MyPathway — All participants treated with atezolizumab in the current TMB analysis", n: 121, trial: "mypathway" },
    { id: "p107-my-any", description: "MyPathway — Efficacy evaluable by any qualifying assay", n: 120, containedIn: "p107-my-all" },
    { id: "p107-my-f", description: "MyPathway — FoundationOne efficacy population", n: 90, containedIn: "p107-my-any" },
    { id: "p107-my-high", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb", n: 42, containedIn: "p107-my-f" },
    { id: "p107-my-low", description: "MyPathway — FoundationOne TMB ≥10 and <16 mut/Mb, efficacy evaluable", n: 48, containedIn: "p107-my-f" },
    { id: "p107-my-ah", description: "MyPathway — Any CLIA-certified assay, TMB ≥16 mut/Mb", n: 56, containedIn: "p107-my-any" },
    { id: "p107-my-al", description: "MyPathway — Any CLIA-certified assay, TMB ≥10 and <16 mut/Mb, efficacy evaluable", n: 64, containedIn: "p107-my-any" },
    { id: "p107-my-early", description: "MyPathway — Separate earlier cohort assessed by immune-modified RECIST", n: 53, trial: "mypathway" },
    { id: "p107-my-msih", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb and high microsatellite instability", n: 11, containedIn: "p107-my-high" },
    { id: "p107-my-sl", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb and stable or low microsatellite instability", n: 29, containedIn: "p107-my-high" },
    { id: "p107-my-missing", description: "MyPathway — No central retest result", n: 13, containedIn: "p107-my-all" },
    { id: "p107-my-respond", description: "MyPathway — Confirmed responders in the primary cohort", n: 16, containedIn: "p107-my-high" },
    { id: "p107-my-stopped", description: "MyPathway — Participants who stopped treatment", n: 108, containedIn: "p107-my-all" },
    { id: "p107-my-hist-colorectal", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Colorectal", n: 10, containedIn: "p107-my-high" },
    { id: "p107-my-hist-breast", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Breast", n: 7, containedIn: "p107-my-high" },
    { id: "p107-my-hist-carcinoma-of-unknown-primary", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Carcinoma of unknown primary", n: 3, containedIn: "p107-my-high" },
    { id: "p107-my-hist-head-and-neck", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Head and neck", n: 3, containedIn: "p107-my-high" },
    { id: "p107-my-hist-uterine", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Uterine", n: 3, containedIn: "p107-my-high" },
    { id: "p107-my-hist-biliary-tract", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Biliary tract", n: 2, containedIn: "p107-my-high" },
    { id: "p107-my-hist-lung", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Lung", n: 2, containedIn: "p107-my-high" },
    { id: "p107-my-hist-prostate", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Prostate", n: 2, containedIn: "p107-my-high" },
    { id: "p107-my-hist-sarcoma", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Sarcoma", n: 2, containedIn: "p107-my-high" },
    { id: "p107-my-hist-urothelial", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Urothelial", n: 2, containedIn: "p107-my-high" },
    { id: "p107-my-hist-adrenocortical", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Adrenocortical", n: 1, containedIn: "p107-my-high" },
    { id: "p107-my-hist-cervical", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Cervical", n: 1, containedIn: "p107-my-high" },
    { id: "p107-my-hist-gastroesophageal", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Gastroesophageal", n: 1, containedIn: "p107-my-high" },
    { id: "p107-my-hist-ovarian", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Ovarian", n: 1, containedIn: "p107-my-high" },
    { id: "p107-my-hist-pancreatic", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Pancreatic", n: 1, containedIn: "p107-my-high" },
    { id: "p107-my-hist-skin", description: "MyPathway — FoundationOne TMB ≥16 mut/Mb, Skin", n: 1, containedIn: "p107-my-high" },
  ]);
  record("on", "treatment-received", "exit", "MyPathway — Still on treatment at cutoff, 13 of 121.");
  record("on-h", "treatment-received", "exit", "MyPathway — Still on treatment with high FoundationOne TMB at cutoff, 10 of 42.");
  record("on-l", "treatment-received", "exit", "MyPathway — Still on treatment in the lower FoundationOne band at cutoff, 1 of 49.");
  record("off", "treatment-discontinuation", "exit", "MyPathway — Left the study at cutoff, 73 of 121.");
  record("follow", "treatment-discontinuation", "exit", "MyPathway — Stopped treatment but continued follow-up at cutoff, 35 of 121.");
  record("progress", "treatment-discontinuation", "exit", "MyPathway — Progression as reason for stopping at cutoff, 90 of 108.");
  record("high-months", "treatment-received", "exit", "MyPathway — Median treatment duration was 5 months for participants with FoundationOne TMB ≥16 mut/Mb.");
  record("high-cycles", "treatment-received", "exit", "MyPathway — Median treatment duration was 8 cycles for participants with FoundationOne TMB ≥16 mut/Mb.");
  record("low-months", "treatment-received", "exit", "MyPathway — Median treatment duration was 1.4 months for participants with FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("low-cycles", "treatment-received", "exit", "MyPathway — Median treatment duration was 3 cycles for participants with FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("ah-months", "treatment-received", "exit", "MyPathway — Median treatment duration was 4.3 months for participants with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("ah-cycles", "treatment-received", "exit", "MyPathway — Median treatment duration was 6.5 cycles for participants with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("al-months", "treatment-received", "exit", "MyPathway — Median treatment duration was 0.8 months for participants with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay.");
  record("al-cycles", "treatment-received", "exit", "MyPathway — Median treatment duration was 2 cycles for participants with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay.");
  record("high-orr", "objective-response", "response", "MyPathway — Confirmed objective response occurred in 16 of 42 participants with FoundationOne TMB ≥16 mut/Mb (38.1%).");
  record("high-dcr", "objective-response", "response", "MyPathway — Disease control occurred in 26 of 42 participants with FoundationOne TMB ≥16 mut/Mb (61.9%).");
  record("low-orr", "objective-response", "assay", "MyPathway — Confirmed objective response occurred in 1 of 48 participants with FoundationOne TMB ≥10 and <16 mut/Mb (2.1%).");
  record("low-dcr", "objective-response", "assay", "MyPathway — Disease control occurred in 11 of 48 participants with FoundationOne TMB ≥10 and <16 mut/Mb (22.9%).");
  record("ah-orr", "objective-response", "assay", "MyPathway — Confirmed objective response occurred in 16 of 56 participants with TMB ≥16 mut/Mb by any CLIA-certified assay (28.6%).");
  record("ah-dcr", "objective-response", "assay", "MyPathway — Disease control occurred in 31 of 56 participants with TMB ≥16 mut/Mb by any CLIA-certified assay (55.4%).");
  record("al-orr", "objective-response", "assay", "MyPathway — Confirmed objective response occurred in 2 of 64 participants with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay (3.1%).");
  record("al-dcr", "objective-response", "assay", "MyPathway — Disease control occurred in 14 of 64 participants with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay (21.9%).");
  record("msih-orr", "objective-response", "assay", "MyPathway — Confirmed objective response occurred in 6 of 11 participants with FoundationOne TMB ≥16 mut/Mb, MSI-high (54.5%).");
  record("sl-orr", "objective-response", "assay", "MyPathway — Confirmed objective response occurred in 9 of 29 participants with FoundationOne TMB ≥16 mut/Mb, MSI-stable or low (31%).");
  record("high-complete", "complete-response", "response", "MyPathway — Complete response was seen in 3 of 42 participants with FoundationOne TMB ≥16 mut/Mb.");
  record("high-partial", "objective-response", "response", "MyPathway — Partial response was seen in 13 of 42 participants with FoundationOne TMB ≥16 mut/Mb.");
  record("low-partial", "objective-response", "response", "MyPathway — Partial response was seen in 1 of 48 participants with FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("ah-complete", "complete-response", "response", "MyPathway — Complete response was seen in 3 of 56 participants with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("ah-partial", "objective-response", "response", "MyPathway — Partial response was seen in 13 of 56 participants with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("al-partial", "objective-response", "response", "MyPathway — Partial response was seen in 2 of 64 participants with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay.");
  record("dor", "objective-response", "duration", "MyPathway — Median duration of response had not been reached among confirmed responders.");
  record("high-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 5.7 months with FoundationOne TMB ≥16 mut/Mb.");
  record("high-os", "overall-survival", "survival", "MyPathway — Median overall survival was 19.8 months with FoundationOne TMB ≥16 mut/Mb.");
  record("low-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 1.8 months with FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("low-os", "overall-survival", "survival", "MyPathway — Median overall survival was 11.4 months with FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("ah-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 4.8 months with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("ah-os", "overall-survival", "survival", "MyPathway — Median overall survival was 19.8 months with TMB ≥16 mut/Mb by any CLIA-certified assay.");
  record("al-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 1.4 months with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay.");
  record("al-os", "overall-survival", "survival", "MyPathway — Median overall survival was 8.5 months with TMB ≥10 and <16 mut/Mb by any CLIA-certified assay.");
  record("msih-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 8.3 months with FoundationOne TMB ≥16 mut/Mb, MSI-high.");
  record("msih-os", "overall-survival", "survival", "MyPathway — Median overall survival was not reached with FoundationOne TMB ≥16 mut/Mb, MSI-high.");
  record("sl-pfs", "progression-free-survival", "survival", "MyPathway — Median progression-free survival was 5.6 months with FoundationOne TMB ≥16 mut/Mb, MSI-stable or low.");
  record("sl-os", "overall-survival", "survival", "MyPathway — Median overall survival was 19.8 months with FoundationOne TMB ≥16 mut/Mb, MSI-stable or low.");
  record("hr-pfs", "progression-free-survival", "association", "MyPathway — The hazard ratio for progression or death was 0.34 for FoundationOne TMB ≥16 mut/Mb versus FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("hr-os", "overall-survival", "association", "MyPathway — The hazard ratio for death was 0.53 for FoundationOne TMB ≥16 mut/Mb versus FoundationOne TMB ≥10 and <16 mut/Mb.");
  record("hr-msi", "progression-free-survival", "association", "MyPathway — The hazard ratio for progression or death was 0.33 for FoundationOne TMB ≥16 mut/Mb in MSI-stable or low disease versus FoundationOne TMB ≥10 and <16 mut/Mb in MSI-stable or low disease.");
  record("hr-wt", "progression-free-survival", "association", "MyPathway — The hazard ratio for progression or death was 0.36 for FoundationOne TMB ≥16 mut/Mb without proofreading mutations versus FoundationOne TMB ≥10 and <16 mut/Mb without proofreading mutations.");
  record("hr-mut", "progression-free-survival", "association", "MyPathway — The hazard ratio for progression or death was 0.38 for FoundationOne TMB ≥16 mut/Mb with proofreading mutations versus FoundationOne TMB ≥10 and <16 mut/Mb without proofreading mutations.");
  record("diff", "objective-response", "association", "MyPathway — The confirmed response rate differed by 36 percentage points between FoundationOne bands.");
  record("adjust", "objective-response", "association", "MyPathway — Adjusted response was 36.4% in the higher FoundationOne band.");
  record("cutoff", "objective-response", "association", "MyPathway — The estimated change in log odds of response was 0.061 per unit increase in the TMB threshold.");
  record("sensitivity-response", "objective-response", "assay", "MyPathway — Including participants with high local TMB and no central result yielded 16 responses among 48 participants.");
  record("missing-response", "objective-response", "assay", "MyPathway — None of six participants with high local TMB and missing central retesting responded.");
  record("early-response", "objective-response", "assay", "MyPathway — In the earlier cohort with high FoundationOne TMB, 6 of 28 participants responded by immune-modified RECIST.");
  record("untyped-response", "objective-response", "assay", "MyPathway — One of 13 participants without FoundationOne results had a partial response.");
  record("earlier-bands", "objective-response", "assay", "MyPathway — Under the earlier protocol, six of 28 in the higher FoundationOne band responded, with no responders among 13 in the lower band.");
  record("retested", "objective-response", "assay", "MyPathway — No confirmed responses occurred among nine participants reclassified below the higher cutoff or among 17 retesting below the inclusion cutoff.");
  record("follow-up", "treatment-received", "exit", "MyPathway — Median follow-up from treatment initiation was 9.9 months.");
  record("pole-any", "objective-response", "association", "MyPathway — The broader proofreading gene analysis found no significant difference in response or survival by mutation status in the higher TMB band.");
  record("tps-a", "objective-response", "marker", "MyPathway — Among patients with high FoundationOne TMB and TPS <1, 5 of 15 responded.");
  record("tps-b", "objective-response", "marker", "MyPathway — Among patients with high FoundationOne TMB and TPS ≥1 and <50, 2 of 5 responded.");
  record("tps-c", "objective-response", "marker", "MyPathway — Among patients with high FoundationOne TMB and TPS ≥50, 3 of 6 responded.");
  record("cps-a", "objective-response", "marker", "MyPathway — Among patients with high FoundationOne TMB and CPS <1, 1 of 4 responded.");
  record("cps-b", "objective-response", "conflict", "MyPathway — Among patients with high FoundationOne TMB and CPS ≥16 and <50 as printed in the text, 5 of 14 responded.");
  record("cps-c", "objective-response", "marker", "MyPathway — Among patients with high FoundationOne TMB and CPS ≥50, 2 of 5 responded.");
  record("pole-all", "objective-response", "association", "MyPathway — In the FoundationOne efficacy cohort, response was 22.2% with a proofreading mutation and 18.5% without one.");
  record("pole-high", "objective-response", "association", "MyPathway — In the higher TMB band, response was 40% with a proofreading mutation and 37.8% without one.");
  record("pole-wt-low", "progression-free-survival", "association", "MyPathway — No exonuclease mutation in the lower TMB band was associated with median progression-free survival of 1.9 months.");
  record("pole-wt-high", "progression-free-survival", "association", "MyPathway — No exonuclease mutation in the higher TMB band was associated with median progression-free survival of 5.6 months.");
  record("pole-mut-high", "progression-free-survival", "association", "MyPathway — Exonuclease mutation in the higher TMB band was associated with median progression-free survival of 5.7 months.");
  record("joint-overall-3", "objective-response", "small", "MyPathway — Across tumour types in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-high with a proofreading gene mutation.");
  record("joint-overall-4", "objective-response", "small", "MyPathway — Across tumour types in the higher FoundationOne band, 6 of 10 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("joint-overall-5", "objective-response", "small", "MyPathway — Across tumour types in the higher FoundationOne band, 2 of 4 responded in the group classified as MSI-stable or low with a proofreading gene mutation.");
  record("joint-overall-6", "objective-response", "small", "MyPathway — Across tumour types in the higher FoundationOne band, 7 of 25 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("joint-overall-7", "objective-response", "small", "MyPathway — Across tumour types in the higher FoundationOne band, 1 of 2 responded in the group classified as MSI unknown without a detected proofreading gene mutation.");
  record("orr-colorectal", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 7 of 10 with colorectal tumours responded.");
  record("pfs-colorectal", "progression-free-survival", "small", "MyPathway — For colorectal tumours in the higher FoundationOne band, median progression-free survival was 11.1 months.");
  record("joint-colorectal-4", "objective-response", "small", "MyPathway — For colorectal tumours in the higher FoundationOne band, 3 of 4 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("joint-colorectal-5", "objective-response", "small", "MyPathway — For colorectal tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-stable or low with a proofreading gene mutation.");
  record("joint-colorectal-6", "objective-response", "small", "MyPathway — For colorectal tumours in the higher FoundationOne band, 2 of 4 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("joint-colorectal-7", "objective-response", "small", "MyPathway — For colorectal tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI unknown without a detected proofreading gene mutation.");
  record("orr-breast", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 7 with breast tumours responded.");
  record("pfs-breast", "progression-free-survival", "small", "MyPathway — For breast tumours in the higher FoundationOne band, median progression-free survival was 1.4 months.");
  record("joint-breast-5", "objective-response", "small", "MyPathway — For breast tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low with a proofreading gene mutation.");
  record("joint-breast-6", "objective-response", "small", "MyPathway — For breast tumours in the higher FoundationOne band, 1 of 6 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-carcinoma-of-unknown-primary", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 2 of 3 with carcinoma of unknown primary responded.");
  record("pfs-carcinoma-of-unknown-primary", "progression-free-survival", "small", "MyPathway — For carcinoma of unknown primary in the higher FoundationOne band, median progression-free survival was 4.8 months.");
  record("joint-carcinoma-of-unknown-primary-3", "objective-response", "small", "MyPathway — For carcinoma of unknown primary in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-high with a proofreading gene mutation.");
  record("joint-carcinoma-of-unknown-primary-5", "objective-response", "small", "MyPathway — For carcinoma of unknown primary in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-stable or low with a proofreading gene mutation.");
  record("joint-carcinoma-of-unknown-primary-6", "objective-response", "small", "MyPathway — For carcinoma of unknown primary in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-head-and-neck", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 3 with head and neck tumours responded.");
  record("pfs-head-and-neck", "progression-free-survival", "small", "MyPathway — For head and neck tumours in the higher FoundationOne band, median progression-free survival was 5.7 months.");
  record("joint-head-and-neck-6", "objective-response", "small", "MyPathway — For head and neck tumours in the higher FoundationOne band, 1 of 3 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-uterine", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 3 with uterine tumours responded.");
  record("pfs-uterine", "progression-free-survival", "small", "MyPathway — For uterine tumours in the higher FoundationOne band, median progression-free survival was 1.3 months.");
  record("joint-uterine-4", "objective-response", "small", "MyPathway — For uterine tumours in the higher FoundationOne band, 0 of 2 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("joint-uterine-6", "objective-response", "small", "MyPathway — For uterine tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-biliary-tract", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 2 with biliary tract tumours responded.");
  record("pfs-biliary-tract", "progression-free-survival", "small", "MyPathway — For biliary tract tumours in the higher FoundationOne band, median progression-free survival was not estimable.");
  record("joint-biliary-tract-6", "objective-response", "small", "MyPathway — For biliary tract tumours in the higher FoundationOne band, 1 of 2 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-lung", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 2 with lung tumours responded.");
  record("pfs-lung", "progression-free-survival", "small", "MyPathway — For lung tumours in the higher FoundationOne band, median progression-free survival was 7.9 months.");
  record("joint-lung-5", "objective-response", "small", "MyPathway — For lung tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low with a proofreading gene mutation.");
  record("joint-lung-6", "objective-response", "small", "MyPathway — For lung tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-prostate", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 2 with prostate tumours responded.");
  record("pfs-prostate", "progression-free-survival", "small", "MyPathway — For prostate tumours in the higher FoundationOne band, median progression-free survival was 8.4 months.");
  record("joint-prostate-4", "objective-response", "small", "MyPathway — For prostate tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("joint-prostate-6", "objective-response", "small", "MyPathway — For prostate tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-sarcoma", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 2 with sarcoma tumours responded.");
  record("pfs-sarcoma", "progression-free-survival", "small", "MyPathway — For sarcoma tumours in the higher FoundationOne band, median progression-free survival was not estimable.");
  record("joint-sarcoma-6", "objective-response", "small", "MyPathway — For sarcoma tumours in the higher FoundationOne band, 0 of 2 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-urothelial", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 2 with urothelial tumours responded.");
  record("pfs-urothelial", "progression-free-survival", "small", "MyPathway — For urothelial tumours in the higher FoundationOne band, median progression-free survival was 3.2 months.");
  record("joint-urothelial-6", "objective-response", "small", "MyPathway — For urothelial tumours in the higher FoundationOne band, 0 of 2 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-adrenocortical", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 1 with adrenocortical tumours responded.");
  record("pfs-adrenocortical", "progression-free-survival", "small", "MyPathway — For adrenocortical tumours in the higher FoundationOne band, median progression-free survival was not estimable.");
  record("joint-adrenocortical-6", "objective-response", "small", "MyPathway — For adrenocortical tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("orr-cervical", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 1 with cervical tumours responded.");
  record("pfs-cervical", "progression-free-survival", "small", "MyPathway — For cervical tumours in the higher FoundationOne band, median progression-free survival was not estimable.");
  record("joint-cervical-4", "objective-response", "small", "MyPathway — For cervical tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("orr-gastroesophageal", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 1 with gastroesophageal tumours responded.");
  record("pfs-gastroesophageal", "progression-free-survival", "small", "MyPathway — For gastroesophageal tumours in the higher FoundationOne band, median progression-free survival was 4.1 months.");
  record("joint-gastroesophageal-4", "objective-response", "small", "MyPathway — For gastroesophageal tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("orr-ovarian", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 1 with ovarian tumours responded.");
  record("pfs-ovarian", "progression-free-survival", "small", "MyPathway — For ovarian tumours in the higher FoundationOne band, median progression-free survival was 1.3 months.");
  record("joint-ovarian-7", "objective-response", "small", "MyPathway — For ovarian tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI unknown without a detected proofreading gene mutation.");
  record("orr-pancreatic", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 1 of 1 with pancreatic tumours responded.");
  record("pfs-pancreatic", "progression-free-survival", "small", "MyPathway — For pancreatic tumours in the higher FoundationOne band, median progression-free survival was not estimable.");
  record("joint-pancreatic-4", "objective-response", "small", "MyPathway — For pancreatic tumours in the higher FoundationOne band, 1 of 1 responded in the group classified as MSI-high without a detected proofreading gene mutation.");
  record("orr-skin", "objective-response", "small", "MyPathway — In the higher FoundationOne band, 0 of 1 with skin tumours responded.");
  record("pfs-skin", "progression-free-survival", "small", "MyPathway — For skin tumours in the higher FoundationOne band, median progression-free survival was 2.7 months.");
  record("joint-skin-6", "objective-response", "small", "MyPathway — For skin tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.");
  record("clia-0", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 7 of 11 participants with colorectal cancer responded.");
  record("clia-1", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 12 participants with breast cancer responded.");
  record("clia-2", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 2 of 3 participants with unknown primary cancer responded.");
  record("clia-3", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 3 participants with biliary tract cancer responded.");
  record("clia-4", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 3 participants with cervical cancer responded.");
  record("clia-5", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 3 participants with head and neck cancer responded.");
  record("clia-6", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 3 participants with prostate cancer responded.");
  record("clia-7", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 1 participants with adrenocortical cancer responded.");
  record("clia-8", "objective-response", "small", "MyPathway — In the higher TMB band by any qualifying assay, 1 of 1 participants with pancreatic cancer responded.");
  record("clia-9", "objective-response", "small", "MyPathway — In the lower TMB band by any qualifying assay, 2 of 3 participants with biliary tract cancer responded.");
  record("cr-orbit", "complete-response", "case", "MyPathway — The complete response in orbital squamous cell carcinoma was ongoing at 17.9 months.");
  record("cr-bile", "complete-response", "case", "MyPathway — The complete response in biliary cancer was ongoing at 15.5 months.");
  record("cr-colon", "complete-response", "case", "MyPathway — The complete response in colon cancer lasted 4.1 months.");
  record("safety-teae", "adverse-event", "tox", "MyPathway — Any treatment-emergent event was recorded for 110 of 121 participants.");
  record("safety-severe", "adverse-event", "tox", "MyPathway — Grade 3 to 5 treatment-emergent event was recorded for 58 of 121 participants.");
  record("safety-serious", "adverse-event", "tox", "MyPathway — Serious treatment-emergent event was recorded for 40 of 121 participants.");
  record("safety-related", "adverse-event", "tox", "MyPathway — Treatment-related event was recorded for 68 of 121 participants.");
  record("safety-severe-related", "adverse-event", "tox", "MyPathway — Grade 3 or 4 related event was recorded for 15 of 121 participants.");
  record("safety-srae", "adverse-event", "tox", "MyPathway — Serious related event was recorded for 8 of 121 participants.");
  record("safety-sodium", "adverse-event", "tox", "MyPathway — Grade 3 or 4 related hyponatraemia was recorded for 2.5% of treated participants.");
  record("safety-lymph", "adverse-event", "tox", "MyPathway — Grade 3 or 4 related decrease in lymphocyte count was recorded for 2.5% of treated participants.");
  record("safety-pause", "adverse-event", "tox", "MyPathway — Interruption after an adverse event was recorded for 23 of 121 participants.");
  record("safety-stop", "treatment-discontinuation", "tox", "MyPathway — Withdrawal due to an adverse event was recorded for 6 of 121 participants.");
  record("safety-fatal", "adverse-event", "fatal", "MyPathway — Fatal treatment-emergent event was recorded for 5 of 121 participants. None was attributed to the drug.");
  record("safety-reduction", "adverse-event", "tox", "MyPathway — Dose reduction due to an adverse event was recorded for 0 of 121 participants.");
}

{
  const record = study("metastatic-colorectal", "p107-neo-", "NEO-201 dose escalation in refractory solid tumours", [{ kind: "strategy", id: "neo-201-dose-escalation" }], [
    { id: "p107-neo-all", description: "NEO-201 — All treated participants with refractory metastatic solid tumours", n: 17, trial: "nct03476681" },
    { id: "p107-neo-eval", description: "NEO-201 — Participants assessed for response", n: 13, containedIn: "p107-neo-all" },
    { id: "p107-neo-sd", description: "NEO-201 — Participants with stable colorectal cancer", n: 4, containedIn: "p107-neo-eval" },
    { id: "p107-neo-immune", description: "NEO-201 — Participants with samples for the soluble factor and natural killer cell analysis", n: 11, containedIn: "p107-neo-all" },
    { id: "p107-neo-dl2", description: "NEO-201 — Evaluable at the highest dose", n: 6, containedIn: "p107-neo-all" },
    { id: "p107-neo-mid", description: "NEO-201 — Treated at the intermediate dose", n: 6, containedIn: "p107-neo-all" },
  ]);
  record("stop-consent", "treatment-discontinuation", "exit", "NEO-201 — Withdrawal of consent before completion of toxicity evaluation occurred in 2 of 17 participants.");
  record("stop-progression", "treatment-discontinuation", "exit", "NEO-201 — Stopping for progression occurred in 12 of 17 participants.");
  record("stop-toxicity", "treatment-discontinuation", "dlt", "NEO-201 — Stopping for dose-limiting toxicity occurred in 3 of 17 participants.");
  record("neut", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 transient neutropenia affected 17 of 17 participants.");
  record("neut-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 transient neutropenia occurred with 26 of 69 doses.");
  record("neut-cell-1", "adverse-event", "doses", "NEO-201 — At 1 mg/kg the table lists 2 grade three transient neutropenia events.");
  record("neut-cell-2", "adverse-event", "doses", "NEO-201 — At 1 mg/kg the table lists 4 grade four transient neutropenia events.");
  record("neut-cell-3", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 2 grade three transient neutropenia events.");
  record("neut-cell-4", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 10 grade four transient neutropenia events.");
  record("neut-cell-5", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 1 grade three transient neutropenia event.");
  record("neut-cell-6", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 7 grade four transient neutropenia events.");
  record("wbc", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 decreased white blood cell count affected 12 of 17 participants.");
  record("wbc-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 decreased white blood cell count occurred with 16 of 69 doses.");
  record("wbc-cell-1", "adverse-event", "doses", "NEO-201 — At 1 mg/kg the table lists 2 grade three decreased white blood cell count events.");
  record("wbc-cell-3", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 7 grade three decreased white blood cell count events.");
  record("wbc-cell-4", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 2 grade four decreased white blood cell count events.");
  record("wbc-cell-5", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 1 grade three decreased white blood cell count event.");
  record("wbc-cell-6", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 4 grade four decreased white blood cell count events.");
  record("lymph", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 decreased lymphocyte count affected 6 of 17 participants.");
  record("lymph-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 decreased lymphocyte count occurred with 8 of 69 doses.");
  record("lymph-cell-1", "adverse-event", "doses", "NEO-201 — At 1 mg/kg the table lists 1 grade three decreased lymphocyte count event.");
  record("lymph-cell-3", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 4 grade three decreased lymphocyte count events.");
  record("lymph-cell-4", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 2 grade four decreased lymphocyte count events.");
  record("lymph-cell-6", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 1 grade four decreased lymphocyte count event.");
  record("febrile", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 febrile neutropenia affected 4 of 17 participants.");
  record("febrile-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 febrile neutropenia occurred with 4 of 69 doses.");
  record("febrile-cell-3", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 2 grade three febrile neutropenia events.");
  record("febrile-cell-4", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 1 grade four febrile neutropenia event.");
  record("febrile-cell-5", "adverse-event", "doses", "NEO-201 — At 1.5 mg/kg the table lists 1 grade three febrile neutropenia event.");
  record("anaemia", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 anaemia affected 2 of 17 participants.");
  record("anaemia-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 anaemia occurred with 2 of 69 doses.");
  record("anaemia-cell-3", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 2 grade three anaemia events.");
  record("sepsis", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 sepsis affected 1 of 17 participants.");
  record("sepsis-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 sepsis occurred with 1 of 69 doses.");
  record("sepsis-cell-4", "adverse-event", "doses", "NEO-201 — At 2 mg/kg the table lists 1 grade four sepsis event.");
  record("htn", "adverse-event", "tox", "NEO-201 — Grade 3 or 4 hypertension affected 1 of 17 participants.");
  record("htn-doses", "adverse-event", "doses", "NEO-201 — Grade 3 or 4 hypertension occurred with 1 of 69 doses.");
  record("htn-cell-1", "adverse-event", "doses", "NEO-201 — At 1 mg/kg the table lists 1 grade three hypertension event.");
  record("mid-neut", "adverse-event", "doses", "NEO-201 — At the recommended dose, grade 3 or 4 neutropenia occurred with 8 of 23 doses.");
  record("mid-wbc", "adverse-event", "doses", "NEO-201 — At the recommended dose, grade 3 or 4 decreased white blood cell count occurred with 5 of 23 doses.");
  record("mid-lymph", "adverse-event", "doses", "NEO-201 — At the recommended dose, grade 3 or 4 lymphopenia occurred with 1 of 23 doses.");
  record("mid-dlt", "adverse-event", "dlt", "NEO-201 — At 1.5 mg/kg, the maximum tolerated and recommended dose, 1 of 6 participants had dose-limiting grade 3 febrile neutropenia.");
  record("high-prolonged", "adverse-event", "dlt", "NEO-201 — At the highest dose, 1 of 6 evaluable participants had dose-limiting prolonged neutropenia.");
  record("high-fever", "adverse-event", "dlt", "NEO-201 — At the highest dose, 1 of 6 evaluable participants had dose-limiting grade 4 febrile neutropenia.");
  record("low", "adverse-event", "dlt", "NEO-201 — Three participants completed two doses at the lowest level without dose-limiting toxicity.");
  record("sd", "objective-response", "stable", "NEO-201 — Four of 13 participants had stable disease, all with colorectal cancer. There were no partial or complete responses.");
  record("size", "objective-response", "stable", "NEO-201 — Among patients with stable disease, the best changes were increases of 2.4% to 19.6%.");
  record("additional", "treatment-received", "duration", "NEO-201 — Participants with stable disease received between 1 and 11 additional doses.");
  record("treg", "objective-response", "marker", "NEO-201 — In one participant with stable disease, regulatory T cells staining for the antibody decreased by 86.4% and then 50.6% from baseline.");
  record("treg-pd", "objective-response", "marker", "NEO-201 — One participant with progressive disease had a transient 33.93% decrease in antibody-positive regulatory T cells.");
  record("continued", "treatment-received", "stable", "NEO-201 — All four participants with stable disease continued treatment.");
  record("longest", "treatment-received", "case", "NEO-201 — One participant received 15 doses over 36 weeks before clinical progression.");
  record("ras-kras", "objective-response", "marker", "NEO-201 — Among participants with stable disease, the authors reported 3 with KRAS mutations.");
  record("ras-nras", "objective-response", "marker", "NEO-201 — Among participants with stable disease, the authors reported 1 with NRAS mutations.");
  record("ras-both", "objective-response", "marker", "NEO-201 — Among participants with stable disease, the authors reported 1 with both mutations.");
  record("ca-1", "objective-response", "case", "NEO-201 — One pancreatic cancer participant had a tumour marker decline from 882.8 to 802.9 U/mL.");
  record("ca-2", "objective-response", "case", "NEO-201 — One pancreatic cancer participant had a tumour marker decline from 113 to 84.9 U/mL.");
  record("mica", "objective-response", "marker", "NEO-201 — Median baseline serum soluble MICA was 97.76 pg/mL with later progression and 9.71 pg/mL with stable disease.");
  record("nkg", "objective-response", "marker", "NEO-201 — Median baseline NKG2D+/CD107a+ natural killer cells was 10.8 percent with later progression and 41.1 percent with stable disease.");
  record("nkp", "objective-response", "marker", "NEO-201 — Median baseline NKp46+ natural killer cells was 25.6 percent with later progression and 38.8 percent with stable disease.");
}

{
  const record = study("salivary-gland", "p107-omo-", "Weekly OMO-103 dose escalation in advanced solid tumours", [{ kind: "strategy", id: "omo-103-dose-escalation" }], [
    { id: "p107-omo-all", description: "OMO-103 — All treated participants with advanced solid tumours", n: 22 },
    { id: "p107-omo-eval", description: "OMO-103 — Evaluable for efficacy", n: 19, containedIn: "p107-omo-all" },
    { id: "p107-omo-scan", description: "OMO-103 — Reached the scheduled scan at nine weeks", n: 12, containedIn: "p107-omo-eval" },
    { id: "p107-omo-sd", description: "OMO-103 — Stable disease at best response", n: 8, containedIn: "p107-omo-scan" },
    { id: "p107-omo-pdac", description: "OMO-103 — Pancreatic cancer case at dose level three", n: 1, containedIn: "p107-omo-sd" },
    { id: "p107-omo-ovca", description: "OMO-103 — Ovarian cancer case assessed after early withdrawal", n: 1, containedIn: "p107-omo-all" },
  ]);
  record("orr", "objective-response", "response", "OMO-103 — No objective responses were seen among 19 evaluable participants.");
  record("scan", "treatment-received", "exit", "OMO-103 — Twelve of 22 participants reached the planned first scan.");
  record("sd", "objective-response", "stable", "OMO-103 — Eight of the 12 participants reaching the scheduled scan had stable disease at best response.");
  record("range", "objective-response", "duration", "OMO-103 — Reported stabilisation lasted a further 35 to 765 days.");
  record("sd-pancreas", "objective-response", "reverse", "OMO-103 — Of eight participants with stable disease, 2 had pancreatic cancer.");
  record("sd-crc", "objective-response", "reverse", "OMO-103 — Of eight participants with stable disease, 3 had colorectal cancer.");
  record("sd-nsclc", "objective-response", "reverse", "OMO-103 — Of eight participants with stable disease, 1 had non-small cell lung cancer.");
  record("sd-sarcoma", "objective-response", "reverse", "OMO-103 — Of eight participants with stable disease, 1 had fusocellular sarcoma.");
  record("sd-salivary", "objective-response", "reverse", "OMO-103 — Of eight participants with stable disease, 1 had salivary gland carcinoma.");
  record("early", "treatment-discontinuation", "exit", "OMO-103 — Ten of 22 participants withdrew before the scheduled scan after progression, pancreatitis or an infusion reaction.");
  record("case-shrink", "objective-response", "case", "OMO-103 — Target lesion shrinkage at first CT was 8 percent.");
  record("case-ct", "ctdna-detection", "case", "OMO-103 — Circulating tumour DNA reduction after eleven weeks was 83 percent.");
  record("case-burden", "objective-response", "case", "OMO-103 — Best reduction in total tumour volume was 49 percent.");
  record("case-pdac", "treatment-received", "case", "OMO-103 — Time on study for the pancreatic cancer case was about 7 months.");
  record("case-sarc", "treatment-received", "case", "OMO-103 — Treatment duration in the sarcoma case was about 8 months.");
  record("case-sal", "objective-response", "case", "OMO-103 — Stability including compassionate use in the salivary gland case was about 26 months.");
  record("case-ov", "ctdna-detection", "case", "OMO-103 — Circulating tumour DNA reduction in the ovarian cancer case after two cycles was 30 percent.");
  record("irr", "adverse-event", "tox", "OMO-103 — An infusion reaction was recorded in 10 of 22 participants.");
  record("once", "adverse-event", "tox", "OMO-103 — Single infusion reaction was recorded in 6 of 22 participants.");
  record("repeat", "adverse-event", "tox", "OMO-103 — More than one infusion reaction was recorded in 4 of 22 participants.");
  record("first", "adverse-event", "tox", "OMO-103 — Reaction after the first infusion was recorded in 7 of 22 participants.");
  record("held", "adverse-event", "tox", "OMO-103 — Temporary interruption after a mild infusion reaction was recorded in 4 of 22 participants.");
  record("dlt", "adverse-event", "dlt", "OMO-103 — Dose-limiting grade 2 pancreatitis was recorded in 1 of 22 participants.");
  record("brain", "treatment-discontinuation", "exit", "OMO-103 — Withdrawal after detection of brain metastases was recorded in 1 of 22 participants.");
  record("fatal", "adverse-event", "fatal", "OMO-103 — Fatal progression of pancreatic cancer was recorded in 2 of 22 participants.");
  record("severe", "adverse-event", "tox", "OMO-103 — Grade 3 infusion reaction was recorded in 1 of 22 participants.");
  record("stop-irr", "treatment-discontinuation", "tox", "OMO-103 — Withdrawal for a severe infusion reaction was recorded in 1 of 22 participants.");
  record("stop-pan", "treatment-discontinuation", "tox", "OMO-103 — Withdrawal for pancreatitis was recorded in 1 of 22 participants.");
  record("dose", "adverse-event", "dlt", "OMO-103 — The investigators selected 6.48 mg/kg for further study without reaching a maximum tolerated dose.");
  record("myc", "objective-response", "marker", "OMO-103 — The investigators observed no correlation between MYC staining and disease stabilisation.");
  record("interrupted", "treatment-discontinuation", "exit", "OMO-103 — One participant stopped permanently when progression was discovered on the day of an infusion reaction.");
  record("saes", "adverse-event", "doses", "OMO-103 — Investigators attributed one of 18 serious events to treatment.");
  record("grade", "adverse-event", "doses", "OMO-103 — One grade 3 event accounted for 1.4% of treatment-related events.");
  record("odds-cd", "objective-response", "marker", "OMO-103 — The odds ratio for disease stabilisation by baseline CD62E was 0.125.");
  record("odds-il", "objective-response", "marker", "OMO-103 — The odds ratio for disease stabilisation by baseline IL-8 was 0.088.");
  record("odds-mip", "objective-response", "marker", "OMO-103 — The odds ratio for disease stabilisation by baseline MIP-1β was 0.002.");
  record("auc-42-0", "objective-response", "model", "OMO-103 — Baseline MIP-1β gave an area under the ROC curve of 0.97 for distinguishing stable from progressive disease.");
  record("auc-42-1", "objective-response", "model", "OMO-103 — Baseline IL-8 gave an area under the ROC curve of 0.89 for distinguishing stable from progressive disease.");
  record("auc-42-2", "objective-response", "model", "OMO-103 — Baseline CD62E gave an area under the ROC curve of 0.87 for distinguishing stable from progressive disease.");
  record("auc-42-3", "objective-response", "model", "OMO-103 — Baseline GM-CSF gave an area under the ROC curve of 0.85 for distinguishing stable from progressive disease.");
  record("auc-43-0", "objective-response", "model", "OMO-103 — Baseline CD62E and MIP-1β gave an area under the ROC curve of 0.96 for distinguishing stable from progressive disease.");
  record("auc-43-1", "objective-response", "model", "OMO-103 — Baseline MCP-1 and MIP-1β gave an area under the ROC curve of 0.98 for distinguishing stable from progressive disease.");
  record("auc-43-2", "objective-response", "model", "OMO-103 — Baseline CD62E and IL-8 gave an area under the ROC curve of 0.98 for distinguishing stable from progressive disease.");
  record("auc-48-0", "objective-response", "model", "OMO-103 — On-treatment IFNγ gave an area under the ROC curve of 0.96 for distinguishing stable from progressive disease.");
  record("auc-48-1", "objective-response", "model", "OMO-103 — On-treatment CD62E gave an area under the ROC curve of 0.96 for distinguishing stable from progressive disease.");
  record("auc-48-2", "objective-response", "model", "OMO-103 — On-treatment IL-17A gave an area under the ROC curve of 1 for distinguishing stable from progressive disease.");
}

{
  const record = study("neuroendocrine-treatment", "p107-me-", "23ME-00610 dose escalation in advanced solid malignancies", [{ kind: "strategy", id: "23me-00610-dose-escalation" }], [
    { id: "p107-me-all", description: "23ME-00610 — All participants with advanced solid malignancies", n: 28, trial: "nct05199272" },
    { id: "p107-me-exposed", description: "23ME-00610 — Received at least 600 mg, including participants who escalated from 200 mg", n: 19, containedIn: "p107-me-all" },
    { id: "p107-me-benefit", description: "23ME-00610 — Participants with a partial response or stable disease", containedIn: "p107-me-all" },
    { id: "p107-me-pr", description: "23ME-00610 — Participant with a partial response in pancreatic neuroendocrine cancer", n: 1, containedIn: "p107-me-benefit" },
    { id: "p107-me-eso", description: "23ME-00610 — Participant with prolonged stable oesophageal adenocarcinoma", n: 1, containedIn: "p107-me-benefit" },
    { id: "p107-me-dose-2", description: "23ME-00610 — Initial dose of 2 mg", n: 1, containedIn: "p107-me-all" },
    { id: "p107-me-dose-6", description: "23ME-00610 — Initial dose of 6 mg", n: 1, containedIn: "p107-me-all" },
    { id: "p107-me-dose-20", description: "23ME-00610 — Initial dose of 20 mg", n: 3, containedIn: "p107-me-all" },
    { id: "p107-me-dose-60", description: "23ME-00610 — Initial dose of 60 mg", n: 4, containedIn: "p107-me-all" },
    { id: "p107-me-dose-200", description: "23ME-00610 — Initial dose of 200 mg", n: 3, containedIn: "p107-me-all" },
    { id: "p107-me-dose-600", description: "23ME-00610 — Initial dose of 600 mg", n: 8, containedIn: "p107-me-all" },
    { id: "p107-me-dose-1400", description: "23ME-00610 — Initial dose of 1400 mg", n: 8, containedIn: "p107-me-all" },
  ]);
  record("best-pr", "objective-response", "response", "CD200R1 antibody trial — Partial response was recorded in 1 of 28 participants (3.6%).");
  record("best-sd", "objective-response", "stable", "CD200R1 antibody trial — Stable disease was recorded in 13 of 28 participants (46.4%).");
  record("control", "objective-response", "escalation", "CD200R1 antibody trial — Partial response or stable disease was reported for 9 of 19 participants who received at least 600 mg.");
  record("durable", "objective-response", "escalation", "CD200R1 antibody trial — Partial response or stable disease lasting over six months was reported for 5 of 19 participants who received at least 600 mg.");
  record("duration", "treatment-received", "duration", "CD200R1 antibody trial — Median time on treatment was 211 days among participants with stable disease or a partial response.");
  record("shrink", "objective-response", "case", "CD200R1 antibody trial — The participant with a partial response had a 39% reduction in the sum of target lesion diameters.");
  record("pr-study", "clinical-progression", "case", "CD200R1 antibody trial — The responder remained on study for about 20 months before progression.");
  record("sd-duration", "objective-response", "case", "CD200R1 antibody trial — One participant with oesophageal cancer had stable disease for more than 20 months.");
  record("cd", "objective-response", "marker", "CD200R1 antibody trial — All assessed tumour cells in the responder expressed CD200, with the highest reported staining score.");
  record("exit-all", "treatment-discontinuation", "exit", "CD200R1 antibody trial — Treatment discontinuation was reported in 27 of 28 participants.");
  record("exit-pd", "treatment-discontinuation", "exit", "CD200R1 antibody trial — Discontinuation for progression was reported in 26 of 28 participants.");
  record("exit-six", "treatment-received", "exit", "CD200R1 antibody trial — Receipt of at least six cycles was reported in 12 of 28 participants.");
  record("exit-thirteen", "treatment-received", "exit", "CD200R1 antibody trial — Receipt of at least thirteen cycles was reported in 3 of 28 participants.");
  record("past", "treatment-discontinuation", "exit", "CD200R1 antibody trial — One participant continued treatment for 71 days after progression.");
  record("emergent-0", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 1 of 1 participant starting at 2 mg.");
  record("emergent-1", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 1 of 1 participant starting at 6 mg.");
  record("emergent-2", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 3 of 3 participants starting at 20 mg.");
  record("emergent-3", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 4 of 4 participants starting at 60 mg.");
  record("emergent-4", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 3 of 3 participants starting at 200 mg.");
  record("emergent-5", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 8 of 8 participants starting at 600 mg.");
  record("emergent-6", "adverse-event", "escalation", "CD200R1 antibody trial — Any treatment-emergent event was reported for 7 of 8 participants starting at 1400 mg.");
  record("emergent-7", "adverse-event", "tox", "CD200R1 antibody trial — Any treatment-emergent event was reported for 27 of 28 participants overall.");
  record("immune-0", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 0 of 1 participant starting at 2 mg.");
  record("immune-1", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 0 of 1 participant starting at 6 mg.");
  record("immune-2", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 0 of 3 participants starting at 20 mg.");
  record("immune-3", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 1 of 4 participants starting at 60 mg.");
  record("immune-4", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 2 of 3 participants starting at 200 mg.");
  record("immune-5", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 5 of 8 participants starting at 600 mg.");
  record("immune-6", "adverse-event", "escalation", "CD200R1 antibody trial — Immune-related event was reported for 4 of 8 participants starting at 1400 mg.");
  record("immune-7", "adverse-event", "tox", "CD200R1 antibody trial — Immune-related event was reported for 12 of 28 participants overall.");
  record("related-0", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 1 of 1 participant starting at 2 mg.");
  record("related-1", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 0 of 1 participant starting at 6 mg.");
  record("related-2", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 2 of 3 participants starting at 20 mg.");
  record("related-3", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 2 of 4 participants starting at 60 mg.");
  record("related-4", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 3 of 3 participants starting at 200 mg.");
  record("related-5", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 6 of 8 participants starting at 600 mg.");
  record("related-6", "adverse-event", "escalation", "CD200R1 antibody trial — Treatment-related event was reported for 5 of 8 participants starting at 1400 mg.");
  record("related-7", "adverse-event", "tox", "CD200R1 antibody trial — Treatment-related event was reported for 19 of 28 participants overall.");
  record("stop-0", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 1 participant starting at 2 mg.");
  record("stop-1", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 1 participant starting at 6 mg.");
  record("stop-2", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 3 participants starting at 20 mg.");
  record("stop-3", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 4 participants starting at 60 mg.");
  record("stop-4", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 3 participants starting at 200 mg.");
  record("stop-5", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 1 of 8 participants starting at 600 mg.");
  record("stop-6", "treatment-discontinuation", "escalation", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 0 of 8 participants starting at 1400 mg.");
  record("stop-7", "treatment-discontinuation", "tox", "CD200R1 antibody trial — Discontinuation for a treatment-related event was reported for 1 of 28 participants overall.");
  record("severe-0", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 0 of 1 participant starting at 2 mg.");
  record("severe-1", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 0 of 1 participant starting at 6 mg.");
  record("severe-2", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 1 of 3 participants starting at 20 mg.");
  record("severe-3", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 2 of 4 participants starting at 60 mg.");
  record("severe-4", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 1 of 3 participants starting at 200 mg.");
  record("severe-5", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 5 of 8 participants starting at 600 mg.");
  record("severe-6", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 3 of 8 participants starting at 1400 mg.");
  record("severe-7", "adverse-event", "tox", "CD200R1 antibody trial — Grade 3 or higher adverse event was reported for 12 of 28 participants overall.");
  record("severe-related-0", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 0 of 1 participant starting at 2 mg.");
  record("severe-related-1", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 0 of 1 participant starting at 6 mg.");
  record("severe-related-2", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 0 of 3 participants starting at 20 mg.");
  record("severe-related-3", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 0 of 4 participants starting at 60 mg.");
  record("severe-related-4", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 0 of 3 participants starting at 200 mg.");
  record("severe-related-5", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 2 of 8 participants starting at 600 mg.");
  record("severe-related-6", "adverse-event", "escalation", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 1 of 8 participants starting at 1400 mg.");
  record("severe-related-7", "adverse-event", "tox", "CD200R1 antibody trial — Grade 3 treatment-related event was reported for 3 of 28 participants overall.");
  record("exposure-doses-0", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 11 doses for participants starting at 2 mg.");
  record("exposure-doses-1", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 11 doses for participants starting at 6 mg.");
  record("exposure-doses-2", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 3 doses for participants starting at 20 mg.");
  record("exposure-doses-3", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 3 doses for participants starting at 60 mg.");
  record("exposure-doses-4", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 6 doses for participants starting at 200 mg.");
  record("exposure-doses-5", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 2.5 doses for participants starting at 600 mg.");
  record("exposure-doses-6", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 3.5 doses for participants starting at 1400 mg.");
  record("exposure-doses-7", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 4 doses overall.");
  record("exposure-days-0", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 229 days for participants starting at 2 mg.");
  record("exposure-days-1", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 231 days for participants starting at 6 mg.");
  record("exposure-days-2", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 51 days for participants starting at 20 mg.");
  record("exposure-days-3", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 73 days for participants starting at 60 mg.");
  record("exposure-days-4", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 134 days for participants starting at 200 mg.");
  record("exposure-days-5", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 53 days for participants starting at 600 mg.");
  record("exposure-days-6", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 70 days for participants starting at 1400 mg.");
  record("exposure-days-7", "treatment-received", "escalation", "CD200R1 antibody trial — Median exposure was 93.5 days overall.");
  record("dose", "adverse-event", "dlt", "CD200R1 antibody trial — The investigators selected 1,400 mg for expansion without reaching a maximum tolerated dose.");
  record("dlt", "adverse-event", "dlt", "CD200R1 antibody trial — One of 28 participants had a dose-limiting rash and received no further doses.");
  record("sae", "adverse-event", "tox", "CD200R1 antibody trial — Six participants had seven serious events. Investigators considered none related to treatment.");
  record("first", "adverse-event", "tox", "CD200R1 antibody trial — Immune-related events appeared during the first cycle in 6 of 28 participants.");
  record("later", "adverse-event", "tox", "CD200R1 antibody trial — Immune-related events appeared after the first cycle in 7 of 28 participants.");
  record("rash", "treatment-discontinuation", "dlt", "CD200R1 antibody trial — One participant at 600 mg stopped for a grade 3 rash.");
  record("specific", "adverse-event", "tox", "CD200R1 antibody trial — Three participants had grade 3 related events in the first cycle, comprising rash and increases in alkaline phosphatase or creatine phosphokinase. No grade four or five treatment-emergent events occurred.");
}
