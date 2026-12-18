import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { tamoxifen } from "./breast-survivorship/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { ks } from "./kaposi-sarcoma-treatment/situations";
import { ep } from "./testicular-gct/bindings";
import { goodSeminoma } from "./testicular-gct/situations";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC8099394 a947d099ca66b7824e06c6860def8dddfbe48f807dc8279f794621edaf2dae58
// PMC8099402 7e73814f5ecbf4a8e53f143ad663786e17136e1a2cbfae640010c04bd7cd36fe
// PMC8898289 44068b8bda5dc0662479aafa926d94040272b15b92a6daf7cb7be245f441883b
// PMC13484932 5220d8d1eb84e3e1cb9d85d87319c65cf937c4db853b45d89e517dd611390d32
const documents = {
  "33729863": "PMC8099394",
  "33822655": "PMC8099402",
  "34862247": "PMC8898289",
  "42229584": "PMC13484932",
};
type Pmid = keyof typeof documents;
type Clinical = Extract<PaperResultInput, { endpoint: string }>;
type FromText<T> = T extends Clinical ? Omit<T, "source" | "context"> & {
  id: string; cohort: string; sourceSpan: string; sourceContext: string; location?: string;
} : never;
type Reading = FromText<Clinical>;
type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
  pmid: Pmid;
};
type Line = NonNullable<ClaimInput["evidence"]>[number];
const results: Record<string, PaperResult[]> = {};
const additions: Record<string, SliceAddition> = {};
function forSlice(name: string): SliceAddition {
  return additions[name] ??= { cohorts: [], claims: [], bindings: [], defeaters: [] };
}

function record(
  { slice, population, pmid, comparatorKind, intervention, comparator }: Design,
  row: Reading, endpoint: Endpoint, kind: ClaimInput["kind"], inference: Line["inference"],
  statement: string, limit: string, applicability: Record<string, string> = {},
) {
  const { sourceSpan, sourceContext, location = "Results", ...fields } = row;
  const result = row.id;
  const source = { section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${documents[pmid]}/`, location, text: sourceSpan };
  (results[pmid] ??= []).push(PaperResultSchema.parse({ ...fields, source, context: { text: sourceContext } }));

  const extra = forSlice(slice);
  const claim = result + "-claim";
  extra.bindings.push({ result, population, endpoint, intervention, comparator, comparatorKind });
  extra.claims.push({
    id: claim, kind, statement, situation: population, intervention, comparator,
    outcome: { endpoint, timeOrigin: row.timeOrigin },
    evidence: [{ result, direction: "supports", inference, applicability }],
  });
  const uncontrolled = comparatorKind === "none";
  extra.defeaters.push({
    id: result + (uncontrolled ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    kind: "undercutting", status: uncontrolled ? "open" : "residual",
    statement: uncontrolled ? "There was no control group. " + limit : limit,
  });
}

const ci = (lower: number, upper: number) => ({ levelPercent: 95, lower, upper });
const semClock = "Primary end points were PFS and OS. OS was defined as the time from start of chemotherapy to death of any cause. PFS was defined from start of chemotherapy to progression, defined by radiologic progression, unequivocal tumor-marker increase, or death, whichever came first. PFS was used for the prognostic model training.";
const nsClock = "Primary end points were progression-free survival (PFS) and overall survival (OS). OS was defined as the time from start of chemotherapy to death of any cause. PFS was defined from start of chemotherapy to progression, defined by radiological progression, unequivocal tumor marker increase, or death, whichever came first. PFS was used for the prognostic model training.";
const ksClock = "Progression-free survival (PFS), defined as time from day 1 of pomalidomide therapy until progression from the best response on treatment, was estimated using the Kaplan-Meier method.";

// The methods resolve the clocks on the already cited abstract estimates too.
// Keep the original IDs, values and quotations. Do not infer clocks for later additions.
function completeClock(paperResults: Record<string, PaperResult[]>, pmid: Pmid, ids: string[]) {
  const rows = paperResults[pmid];
  for (const id of ids) {
    const index = rows.findIndex(r => "id" in r && r.id === id);
    const row = rows[index];
    if (!row || (row.kind !== "landmark-rate" && row.kind !== "median-time-to-event") || row.timeOrigin !== "not-stated") {
      throw new Error("Check the legacy clock for " + id);
    }
    rows[index] = PaperResultSchema.parse({ ...row, timeOrigin: "start-of-treatment" });
  }
}

export function appendPool118Results(paperResults: Record<string, PaperResult[]>) {
  completeClock(paperResults, "33729863", ["tgct-igcccg-sem-good-pfs", "tgct-igcccg-sem-good-os", "tgct-igcccg-sem-int-pfs", "tgct-igcccg-sem-int-os"]);
  completeClock(paperResults, "33822655", ["tgct-igcccg-ns-good-pfs", "tgct-igcccg-ns-good-os", "tgct-igcccg-ns-int-pfs",
    "tgct-igcccg-ns-int-os", "tgct-igcccg-ns-poor-pfs", "tgct-igcccg-ns-poor-os"]);
  completeClock(paperResults, "34862247", ["ks-pom-pfs"]);
  for (const [pmid, rows] of Object.entries(results)) paperResults[pmid].push(...rows);
}

const sem: Design = { slice: "testicular-gct", pmid: "33729863", population: goodSeminoma, intervention: ep, comparatorKind: "none" };
const ns: Design = { ...sem, pmid: "33822655", population: { cancer: "non-seminoma", tgctSetting: ["metastatic-first-line"] } };
forSlice(sem.slice).cohorts.push(
  { id: "p118-sem-os", containedIn: "tgct-igcccg-seminoma-good", n: 1197, description: "IGCCCG good-prognosis seminoma with complete candidate variables" },
  { id: "p118-sem-pfs", containedIn: "p118-sem-os", n: 1176, description: "Good-prognosis training set with progression information" },
  { id: "p118-ns-os", containedIn: "tgct-igcccg-nsgct", n: 9576, description: "Metastatic non-seminoma with an assignable IGCCCG group" },
  { id: "p118-ns-pfs", containedIn: "p118-ns-os", n: 9420, description: "IGCCCG non-seminoma series with consistent progression information" },
);
const high = "LDH above 2.5 times the upper limit of normal";
const low = "LDH at or below 2.5 times the upper limit of normal";
const ldh = {
  kind: "landmark-rate", groupBasis: "measured-characteristic", timeOrigin: "start-of-treatment",
  population: "Good-prognosis metastatic seminoma in the IGCCCG model analysis set",
  landmark: { value: 3, unit: "years" }, sourceContext: semClock,
  sourceSpan: "Good prognostic IGCCCG patients with LDH above 2.5× ULN had worse survival probabilities than patients with LDH below or equal to 2.5× ULN, as shown in Table 1. Good prognosis patients with LDH above 2.5× ULN had a 3-year PFS of only 80% (95% CI, 75 to 84) and a 3-year OS of only 92% (95% CI, 88 to 95) versus 92% (95% CI, 90 to 94) and 97% (95% CI, 96 to 98) in the group with lower LDH.",
} as const;
record(sem, {
  ...ldh, id: "p118-sem-ldh-pfs", cohort: "p118-sem-pfs", endpoint: "Progression-free survival by LDH",
  groups: [{ group: high, percent: 80, confidenceInterval: ci(75, 84) }, { group: low, percent: 92, confidenceInterval: ci(90, 94) }],
}, "progression-free-survival", "prognosis", "prognostic-association",
  "Among people with good-prognosis seminoma, three-year progression-free survival was 80% in the higher LDH group and 92% in the lower group.",
  "The researchers selected the LDH threshold using these data. The association cannot show whether more chemotherapy would help.");
record(sem, {
  ...ldh, id: "p118-sem-ldh-os", cohort: "p118-sem-os", endpoint: "Overall survival by LDH",
  groups: [{ group: high, percent: 92, confidenceInterval: ci(88, 95) }, { group: low, percent: 97, confidenceInterval: ci(96, 98) }],
}, "overall-survival", "prognosis", "prognostic-association",
  "In the good-prognosis seminoma analysis, three-year overall survival was 92% with higher LDH and 97% with lower LDH.",
  "Few deaths occurred. These estimates describe prognosis among people with complete measurements.");

const pooled = {
  kind: "landmark-rate", groupBasis: "single-group", timeOrigin: "start-of-treatment",
  population: "Metastatic non-seminoma across IGCCCG prognostic groups",
  landmark: { value: 5, unit: "years" }, location: "Discussion", sourceContext: nsClock,
  sourceSpan: "Given 5-year PFS and OS survival probabilities of 78% (95% CI, 77 to 79) and 87% (95% CI, 86 to 87) across all prognostic groups, metastatic NSGCT is, together with seminoma, the most curable metastatic solid cancer in males.",
} as const;
record(ns, {
  ...pooled, id: "p118-ns-pfs-5y", cohort: "p118-ns-pfs", endpoint: "Progression-free survival",
  groups: [{ group: "All prognosis groups", percent: 78, confidenceInterval: ci(77, 79) }],
}, "progression-free-survival", "prognosis", "observational-rate",
  "Across prognosis groups in metastatic non-seminoma, five-year progression-free survival was 78%.",
  "Some patients lacked reliable progression dates. The pooled estimate can differ substantially from the estimate for an individual risk group.");
record(ns, {
  ...pooled, id: "p118-ns-os-5y", cohort: "p118-ns-os", endpoint: "Overall survival",
  groups: [{ group: "All prognosis groups", percent: 87, confidenceInterval: ci(86, 87) }],
}, "overall-survival", "prognosis", "observational-rate",
  "Across prognosis groups in metastatic non-seminoma, five-year overall survival was 87%.",
  "Treatment and subsequent care varied across centres and years. The pooled survival rate cannot measure the benefit of a specific regimen.");

const pom: Design = { pmid: "34862247", slice: "kaposi-sarcoma-treatment", population: ks, intervention: ["pomalidomide"], comparatorKind: "none" };
forSlice(pom.slice).cohorts.push({
  id: "p118-pom-retreated", n: 4, containedIn: "ks-pom-full", trial: "nci-pomalidomide-kaposi",
  description: "Selected participants given a second course after progression",
});
record(pom, {
  id: "p118-pom-pfs-hiv", cohort: "ks-pom-full", kind: "median-time-to-event", endpoint: "Progression-free survival by HIV status",
  population: "First course of pomalidomide for symptomatic Kaposi sarcoma", groupBasis: "measured-characteristic",
  timeOrigin: "start-of-treatment", unit: "months", estimator: "kaplan-meier",
  groups: [
    { group: "With HIV", median: 10.3, confidenceInterval: ci(4.8, 21.9) },
    { group: "Without HIV", median: 9.4, confidenceInterval: ci(6, 26) },
  ],
  hypothesisTest: { test: "log-rank", pValue: 0.43 },
  maturity: { note: "Three partial and two complete responders needed no further specific therapy after more than three years of follow-up. This describes selected responders only." },
  sourceSpan: "The median PFS among participants with HIV was 10.3 months (95% CI: 4.8-21.9 months), and among those without HIV, it was 9.4 months (95% CI: 6.0-26.0 months); there was no difference in median PFS by HIV status (Figure 1A, log-rank P=0.43). Three participants with a PR and 2 with a CR had long-term responses with no further requirement for specific KS therapy after more 3 years of follow-up (Figure 1B).",
  sourceContext: ksClock,
}, "progression-free-survival", "prognosis", "prognostic-association",
  "Median progression-free survival on pomalidomide was 10.3 months with HIV and 9.4 months without HIV.",
  "Both groups received pomalidomide. The small groups and wide intervals leave considerable uncertainty about the association with HIV status.");
record(pom, {
  id: "p118-pom-retreatment", cohort: "p118-pom-retreated", kind: "observed-proportion", endpoint: "Partial response to retreatment",
  population: "Participants retreated after progression of Kaposi sarcoma", groupBasis: "single-group",
  subgroup: { definition: "Received a second course after clinical benefit on the first", basis: "observed-outcome" },
  assessment: "During the second course", groups: [{ group: "Pomalidomide retreatment", numerator: 2, denominator: 4 }],
  sourceSpan: "Four participants (3 with HIV) received a second course of pomalidomide at the time of KS progression, within 12 months of treatment cessation. Two of these participants had a PR during the second course; 1 of these had a prior PR and 1 had a CR in the first course of treatment (Table 2, Figure 1B).",
  sourceContext: "During the study (Amendment D: 01/2013), an option for a second course of pomalidomide was introduced; participants who had clinical response (complete or partial response) or other clinical benefit with the initial course of pomalidomide and still met the study eligibility criteria were able to receive a second course of pomalidomide if they had progression of KS during the follow-up period.",
}, "objective-response", "rate", "single-arm",
  "Two of four participants who received a second course of pomalidomide had a partial response.",
  "Retreatment required earlier clinical benefit and continued eligibility. The result cannot predict response for everyone whose cancer progresses.",
  { subgroup: "The protocol permitted retreatment after a change to the study. The subgroup was selected after the first course." });
record(pom, {
  id: "p118-pom-stop", cohort: "ks-pom-full", kind: "event-count", endpoint: "Treatment discontinuation for neuropsychiatric effects",
  endpointType: "safety", population: "Participants treated with pomalidomide for Kaposi sarcoma", groupBasis: "single-group",
  groups: [{ group: "Pomalidomide", events: 2 }],
  sourceSpan: "Two participants elected to stop study therapy due to neuropsychiatric effects (one with an exacerbation of pre-existing anxiety and another due to his perception of memory impairment).",
  sourceContext: "Pomalidomide was initially administered for 24 weeks unless discontinued earlier for toxicity, pregnancy, complete remission (CR), progressive disease (PD), patient preference, inability to maintain HIV control, or non-adherence.",
}, "treatment-discontinuation", "safety", "single-arm",
  "Two participants chose to stop pomalidomide because of neuropsychiatric symptoms.",
  "The reasons for stopping do not establish how often pomalidomide itself caused these symptoms.");

const soft: Design = {
  pmid: "42229584", slice: "breast-survivorship", population: tamoxifen.situation,
  intervention: tamoxifen.intervention, comparator: tamoxifen.comparator, comparatorKind: "active",
};
const plus = "Tamoxifen with ovarian suppression";
const alone = "Tamoxifen alone";
const softITT = {
  population: "Premenopausal women with hormone receptor-positive early breast cancer in SOFT",
  cohort: "bsurv-soft", groupBasis: "assigned-treatment", analysisSet: "intention-to-treat", timeOrigin: "randomization",
} as const;
const dfsDefinition = "The primary endpoint in both trials was DFS, defined as time from randomization to the first appearance of invasive breast cancer recurrence (local, regional, or distant), invasive contralateral breast cancer, second non-breast invasive cancer, or death.";
const dfsSpan = "In this final SOFT analysis, there were 815 DFS events reported, of these 655 (80.4%) were breast cancer events (Supplementary Table S2A). A moderate DFS benefit persisted for tamoxifen plus OFS versus tamoxifen [HR, 0.85 (95% CI 0.72–1.00) P=0.05]. DFS events were further reduced with exemestane plus OFS as compared with tamoxifen [HR, 0.73 (95% CI 0.61–0.86)]. The 15-year DFS was 73.5% with exemestane plus OFS, 70.5% with tamoxifen plus OFS and 67.0% with tamoxifen";
record(soft, {
  ...softITT, id: "p118-soft-dfs-hr", kind: "relative-effect", measure: "hazard-ratio", endpoint: "Disease-free survival",
  supersedes: "p172-soft-dfs",
  analysis: "primary", group: plus, referenceGroup: alone, estimate: 0.85, confidenceInterval: ci(0.72, 1),
  hypothesisTest: { pValue: 0.05 }, sourceSpan: dfsSpan, sourceContext: dfsDefinition,
}, "disease-free-survival", "effect", "randomized-comparison",
  "In the final SOFT analysis, the hazard ratio for a disease-free survival event was 0.85 with ovarian suppression added to tamoxifen.",
  "The confidence interval reaches one. The composite includes new cancers and death as well as breast cancer recurrence.");
record(soft, {
  ...softITT, id: "p118-soft-dfs-15y", kind: "landmark-rate", endpoint: "Disease-free survival", supersedes: "bsurv-soft-dfs",
  landmark: { value: 15, unit: "years" }, groups: [{ group: plus, percent: 70.5 }, { group: alone, percent: 67 }],
  sourceSpan: dfsSpan, sourceContext: dfsDefinition,
}, "disease-free-survival", "rate", "rate-description",
  "In SOFT, fifteen-year disease-free survival was 70.5% with ovarian suppression plus tamoxifen and 67% with tamoxifen alone.",
  "This later estimate follows the same participants. It cannot provide independent confirmation of the earlier results.");
record(soft, {
  ...softITT, id: "p118-soft-os-hr", kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival",
  analysis: "secondary", supersedes: "bsurv-soft-os", group: plus, referenceGroup: alone,
  estimate: 0.87, confidenceInterval: ci(0.68, 1.1), followUp: { statistic: "median", value: 15, unit: "years" },
  sourceSpan: "After 15 years median follow-up, there were 388 deaths reported in SOFT. There was no significant OS benefit for tamoxifen plus OFS versus tamoxifen [HR, 0.87 (95% CI 0.68–1.10)]",
  sourceContext: "Secondary endpoints included: BCFI, time from randomization to the recurrence of invasive breast cancer or invasive contralateral breast cancer; DRFI, time from randomization until first appearance of invasive breast cancer recurrence at a distant site; OS, time from randomization until death from any cause. OS was censored at the date last known alive.",
}, "overall-survival", "effect", "randomized-comparison",
  "The final SOFT analysis did not establish longer survival with ovarian suppression added to tamoxifen. The hazard ratio for death was 0.87.",
  "Treatment beyond the planned period varied between groups. The confidence interval allows benefit or harm.",
  { imprecise: "The interval includes no survival difference." });

forSlice(soft.slice).cohorts.push(
  { id: "p118-soft-no-chemo", containedIn: "bsurv-soft", n: 1329, description: "SOFT participants with HER2-negative tumours and no prior chemotherapy" },
  { id: "p118-soft-late", containedIn: "bsurv-soft", description: "SOFT participants followed without a disease-free survival event at six years" },
);
record(soft, {
  id: "p118-soft-bcfi-no-chemo", kind: "landmark-rate", endpoint: "Breast cancer-free interval",
  population: "SOFT, HER2-negative tumours without prior chemotherapy", cohort: "p118-soft-no-chemo",
  groupBasis: "assigned-treatment", timeOrigin: "randomization", landmark: { value: 15, unit: "years" },
  subgroup: { definition: "HER2-negative disease without prior chemotherapy", basis: "measured-characteristic", formedAt: "before-randomization" },
  groups: [{ group: plus, percent: 84.9 }, { group: alone, percent: 79.4 }],
  sourceSpan: "In the no-chemotherapy cohort with HER2-negative tumours (n=1329), 15-year BCFI was 87.8% with exemestane plus OFS, 84.9% with tamoxifen plus OFS, and 79.4% with tamoxifen",
  sourceContext: "Secondary endpoints included: BCFI, time from randomization to the recurrence of invasive breast cancer or invasive contralateral breast cancer; DRFI, time from randomization until first appearance of invasive breast cancer recurrence at a distant site; OS, time from randomization until death from any cause. OS was censored at the date last known alive.",
}, "breast-cancer-free-interval", "rate", "randomized-subgroup",
  "In the HER2-negative SOFT subgroup without prior chemotherapy, fifteen-year breast cancer-free interval rates were 84.9% with ovarian suppression plus tamoxifen and 79.4% with tamoxifen alone.",
  "The subgroup estimates cannot show that prior chemotherapy changes the benefit of ovarian suppression.",
  { subgroup: "The report does not establish prespecification of this joint subgroup." });
record(soft, {
  id: "p118-soft-late-fracture", kind: "reported-percentage", endpoint: "Cumulative incidence of late fractures", endpointType: "safety",
  population: "SOFT participants still followed and free of disease-free survival events at six years",
  cohort: "p118-soft-late", groupBasis: "assigned-treatment", assessment: "Over the nine years after year six",
  groups: [{ group: plus, percent: 6.6 }, { group: alone, percent: 4.2 }],
  sourceSpan: "Cumulative late fracture incidence was 4.2% in SOFT tamoxifen group, 6.6% in SOFT tamoxifen plus OFS group and 6.8% in SOFT exemestane plus OFS group.",
  sourceContext: "Among patients in follow-up without DFS events at 6 years, the cumulative incidence over the subsequent 9 years of late cardiovascular or cerebrovascular adverse events was 1.8% in SOFT tamoxifen group, 2.7% in SOFT tamoxifen plus OFS group, 2.6% in SOFT exemestane plus OFS group, and 2.1% in combined SOFT (OFS-assigned) and TEXT groups (Supplementary Methods).",
}, "adverse-event", "safety", "rate-description",
  "Among SOFT participants still followed and event-free at six years, fracture incidence over the next nine years was 6.6% with ovarian suppression plus tamoxifen and 4.2% with tamoxifen alone.",
  "Selection at six years can change the balance between arms. These estimates exclude earlier fractures from the observation window.");

const earlierCuts: Record<string, NonNullable<ClaimInput["evidence"]>[number]> = {
  "bsurv-soft-dfs": {
    result: "p118-soft-dfs-15y", direction: "supports", inference: "rate-description", applicability: {},
    overlapNote: "The fifteen-year final analysis follows the same SOFT participants.",
  },
  "bsurv-soft-os": {
    result: "p118-soft-os-hr", direction: "supports", inference: "randomized-comparison",
    applicability: { imprecise: "The interval includes no survival difference." },
    overlapNote: "The fifteen-year final analysis follows the same SOFT participants.",
  },
};
function noteEarlierCuts(claim: ClaimInput): ClaimInput {
  if (!claim.evidence?.some(line => line.result && line.result in earlierCuts)) return claim;
  const seen = new Set(claim.evidence.map(line => line.result).filter(Boolean));
  const updated = claim.evidence.map(line => line.result && line.result in earlierCuts
    ? { ...line, applicability: { ...line.applicability, superseded: "This is the twelve-year SOFT analysis. The final analysis provides longer follow-up of the same participants." } }
    : line);
  for (const line of claim.evidence) {
    const head = line.result ? earlierCuts[line.result] : undefined;
    if (head && !seen.has(head.result)) {
      updated.push(head);
      seen.add(head.result);
    }
  }
  return { ...claim, evidence: updated };
}

export function appendPool118(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  const claims = name === soft.slice ? (slice.claims as readonly ClaimInput[]).map(noteEarlierCuts) : slice.claims;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
