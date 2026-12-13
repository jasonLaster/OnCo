import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the JATS bytes before parsing.
// PMC5877438 78df44ccce2ee6130479320a6eb3b7792403a75016060d4961b6aa987fa38861
// PMC7867111 57c5b70e126c9094b6aa8e2505eaf3e484c938b3ef84140ea0f5725f745394a2
// PMC8038183 15a8466b98d1c17cf93e9068d89f05a97871899f10eb847716f3ec05c118f96f
// PMC9553376 c519e55b0ebab47575f9cd972a461ceec99a13b5dc1bd5ed6da8b8a613965142
export const pool122Results: Record<string, PaperResult[]> = {};
const additions: Record<string, SliceAddition> = {};
const ci = (lower: number, upper: number) => ({ levelPercent: 95, lower, upper });
const test = (pValue: number, relation: "equal" | "less-than" = "equal") => ({ pValue, relation });
const observation = (label: string) => ({
  kind: "observation" as const,
  id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
});

type Row = Extract<PaperResultInput, { kind: "relative-effect" | "median-time-to-event" | "landmark-rate" }>;
type Span = { location: string; text: string };
function study(pmid: string, pmcid: string, name: string, situation: Situation, cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = additions[name] ??= { cohorts: [], claims: [], bindings: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  if (pool122Results[pmid]) throw new Error("Duplicate Pool 122 PMID " + pmid);
  const rows: PaperResult[] = [];
  pool122Results[pmid] = rows;
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  function cite(location: string, sourceSpan: string, sourceContext: Span, tableHeader?: string) {
    return { source: { section: "full-text" as const, url, location, text: sourceSpan, tableHeader }, context: sourceContext };
  }
  function add(row: Row & { id: string; cohort: string }, endpoint: Endpoint, statement: string, limitation: string) {
    rows.push(PaperResultSchema.parse(row));
    const result = row.id;
    const single = row.groupBasis === "single-group";
    const [group, reference] = row.kind === "relative-effect"
      ? [row.group, row.referenceGroup] : row.groups.map(g => g.group);
    if (!group || (!single && !reference)) throw new Error("Missing contrast for " + result);
    const contrast = {
      intervention: [observation(group)], comparator: reference ? [observation(reference)] : [],
      regimen: row.population + " (" + row.endpoint + ")",
    };
    data.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "observation" });
    const id = result + "-claim";
    data.claims.push({
      id, statement, kind: single ? "rate" : "prognosis", situation, ...contrast, outcome: { endpoint },
      evidence: [{ result, direction: "supports", inference: single ? "single-arm" : "prognostic-association",
        applicability: row.subgroup ? { subgroup: limitation } : {} }],
    });
    data.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "There was no concurrent control for this estimate. " : "") + limitation,
    });
  }
  return { add, cite };
}

export function appendPool122(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts], bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims], defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

// Rampazzo et al. The postoperative marker was measured months into the PFS clock.
// Table 4 and the statistical methods identify Cox models despite "logistic" in Results.
const rectal = study("29449673", "PMC5877438", "rectal-neoadjuvant", { cancer: "colorectal", primarySite: ["rectum"] }, [
  { id: "p122-rectal", n: 176, description: "Rectal adenocarcinoma treated with chemoradiotherapy and total mesorectal excision" },
  { id: "p122-pre", n: 153, containedIn: "p122-rectal", description: "Plasma TERT measured after chemoradiotherapy before surgery" },
  { id: "p122-pre-model", n: 147, containedIn: "p122-pre", description: "Complete data for the preoperative multivariable progression model" },
  { id: "p122-post", n: 102, containedIn: "p122-rectal", description: "Plasma TERT measured four to eight months after surgery" },
  { id: "p122-post-model", n: 92, containedIn: "p122-post", description: "Complete data for the postoperative multivariable progression model" },
]);
const rectalPopulation = "Rectal adenocarcinoma after neoadjuvant chemoradiotherapy";
const responseContext = { location: "Patients and methods, Evaluation of pathologic tumour response",
  text: "In accordance with previous studies (Beddy et al, 2008; Pucciarelli et al, 2012), this classification was further simplified by considering patients classified as TRG1 and 2 as responders, and those with TRG 3 to 5 as non-responders." };
const response = rectal.cite("Results, Prediction of tumour response to neoadjuvant therapy",
  "When the T2 TERT levels were undetectable or below the median level, the OR of tumour response was 7.84 (95% CI 3.64–16.87, P<0.0001) and 8.32 (95% CI 3.80–18.20, P<0.0001), respectively (Table 2).", responseContext);
for (const [key, group, referenceGroup, estimate, lower, upper] of [
  ["absent", "Undetectable TERT", "Detectable TERT", 7.84, 3.64, 16.87],
  ["low", "TERT at or below the median", "TERT above the median", 8.32, 3.80, 18.20],
] as const) {
  rectal.add({
    id: "p122-response-" + key, cohort: "p122-pre", population: rectalPopulation + " with preoperative plasma TERT",
    endpoint: "Pathological tumour response", endpointDefinition: "Mandard tumour regression grades one and two",
    kind: "relative-effect", measure: "odds-ratio", groupBasis: "measured-characteristic", group, referenceGroup,
    adjustment: "adjusted", estimate, confidenceInterval: ci(lower, upper), hypothesisTest: test(0.0001, "less-than"), ...response,
  }, "major-pathologic-response",
  `The adjusted odds ratio for tumour regression in rectal cancer was ${estimate} for ${group} versus ${referenceGroup} before surgery.`,
  "The response category included rare residual cancer cells. The models used the same cohort and cannot establish that surgery can safely be omitted.");
}
const clock = { location: "Patients and methods, Statistical analysis",
  text: "Progression-free survival (PFS) was calculated from the date of surgery to the occurrence of relapse/progression or death." };
const preLimit = "The analysis required available plasma samples. The marker was measured after treatment, so the association cannot identify who benefits from chemoradiotherapy.";
const postLimit = "The survival clock started at surgery. Only patients who later provided blood could enter this analysis, which may bias the comparison.";
const preRates = "At a median follow-up of 61.2 months, the 5-year PFS of the patients with detectable (>0) or undetectable (=0) T2 TERT levels were 58.8 % (95%CI 47.1–68.7) and 79.9 % (95% CI 67.8–87.8), respectively (P=0.0008, Table 3 and Figure 2A), and with T2 TERT levels > or ⩽ median level were 59.2% (95% CI 47.0–69.4) and 77.6 % (95% CI 65.9–85.7), respectively (P=0.0030, Table 3 and Figure 2B).";
const postRates = "The 5-year PFS of the patients with detectable or undetectable T3 TERT levels were 53.1% (95% CI 37.6–66.3) and 90.6% (95% CI 76.6–96.4), respectively (P<0.0001, Table 3 and Figure 2C).";
const rate = (percent: number, lower: number, upper: number) => ({ percent, confidenceInterval: ci(lower, upper) });
const detectable = ["Detectable TERT", "Undetectable TERT"] as const;
for (const [key, timing, [group, referenceGroup], first, second, p, row, estimate, lower, upper, pValue] of [
  ["pre", "before surgery", detectable, rate(58.8, 47.1, 68.7), rate(79.9, 67.8, 87.8), test(0.0008),
    ">0 | 2.13 | 1.10; 4.11 | 0.0242", 2.13, 1.10, 4.11, 0.0242],
  ["median", "before surgery", ["TERT above the median", "TERT at or below the median"],
    rate(59.2, 47.0, 69.4), rate(77.6, 65.9, 85.7), test(0.003),
    ">median | 2.08 | 1.12; 3.87 | 0.0212", 2.08, 1.12, 3.87, 0.0212],
  ["post", "after surgery", detectable, rate(53.1, 37.6, 66.3), rate(90.6, 76.6, 96.4), test(0.0001, "less-than"),
    ">0 | 4.55 | 1.48; 13.95 | 0.0081", 4.55, 1.48, 13.95, 0.0081],
] as const) {
  const post = key === "post";
  const base = {
    cohort: post ? "p122-post" : "p122-pre", population: rectalPopulation + " with plasma TERT measured " + timing,
    endpoint: "Progression-free survival", timeOrigin: "surgery", groupBasis: "measured-characteristic",
  } as const;
  const limit = post ? postLimit : preLimit;
  rectal.add({
    ...base, id: "p122-tert-" + key + "-pfs-5y", kind: "landmark-rate", landmark: { value: 5, unit: "years" },
    groups: [{ group, ...first }, { group: referenceGroup, ...second }],
    hypothesisTest: { ...p, test: "log-rank" }, ...(!post && { followUp: { statistic: "median", value: 61.2, unit: "months" } }),
    ...rectal.cite("Results, Prognostic value of TERT levels for PFS", post ? postRates : preRates, clock),
  }, "progression-free-survival",
  `With plasma measured ${timing} for rectal cancer, estimated progression-free survival at 5 years was ${first.percent}% for ${group} and ${second.percent}% for ${referenceGroup}.`, limit);
  rectal.add({
    ...base, cohort: base.cohort + "-model", id: "p122-tert-" + key + "-hr",
    kind: "relative-effect", measure: "hazard-ratio", adjustment: "adjusted", group, referenceGroup,
    estimate, confidenceInterval: ci(lower, upper), hypothesisTest: test(pValue),
    ...rectal.cite("Table 4, TERT " + timing, row, clock, "HR | 95% CI | P-value"),
  }, "progression-free-survival",
  `In rectal cancer, the adjusted hazard ratio for progression or death was ${estimate} for ${group} versus ${referenceGroup} measured ${timing}.`, limit);
}

// Giannis et al. Table 3 reports overall survival, unlike the separate regression
// in Table 4. The paper gives no origin for the survival clock.
const gallbladder: Situation = { cancer: "gallbladder" };
const ncdb = study("33535552", "PMC7867111", "incidental-gallbladder", gallbladder, [
  { id: "p122-ncdb", n: 7743, description: "Gallbladder carcinoma in the National Cancer Database staging comparison" },
]);
const nodalHeader = "N Stage | T1 | | T2 | | T3 | | T4 |";
const nodalContext = { location: "Results, section 2.2",
  text: "Relative mortality was higher within strata of T1, T2, and T3 patients with N2 compared with N1 stage (T1 HR: 2.258, p < 0.001; T2 HR: 1.607, p < 0.001; Τ3 HR: 1.306, p < 0.001; Table 3). N2 nodal disease was not identified as a significant factor of increased risk of death in T4 patients. The risk of death was higher in T1–T3 patients with Nx compared with N1 stage (T1 HR: 1.281, p = 0.043, T2 HR: 2.221, p < 0.001, T3 HR: 2.194, p < 0.001)." };
const smallP = test(0.001, "less-than");
for (const [group, row, strata] of [
  ["N2", "N2 | 2.258 | [1.656,3.079] | 1.607 | [1.455,1.778] | 1.306 | [1.178,1.449] | 0.857 | [0.603,1.218]", [
    ["T1", 2.258, 1.656, 3.079, smallP], ["T2", 1.607, 1.455, 1.778, smallP],
    ["T3", 1.306, 1.178, 1.449, smallP], ["T4", 0.857, 0.603, 1.218, undefined],
  ]],
  ["Nx", "Nx | 1.281 | [1.008,1.627] | 2.221 | [1.983,2.487] | 2.194 | [1.946,2.473] | 0.991 | [0.650,1.511]", [
    ["T1", 1.281, 1.008, 1.627, test(0.043)], ["T2", 2.221, 1.983, 2.487, smallP],
    ["T3", 2.194, 1.946, 2.473, smallP], ["T4", 0.991, 0.650, 1.511, undefined],
  ]],
] as const) {
  for (const [stage, estimate, lower, upper, hypothesisTest] of strata) {
    ncdb.add({
      id: "p122-ncdb-" + stage.toLowerCase() + "-" + group.toLowerCase(), cohort: "p122-ncdb",
      population: "National Cancer Database patients with " + stage + " gallbladder carcinoma",
      subgroup: { basis: "measured-characteristic", definition: "AJCC eighth edition " + stage }, endpoint: "Overall survival", timeOrigin: "not-stated",
      groupBasis: "measured-characteristic", group, referenceGroup: "N1", kind: "relative-effect", measure: "hazard-ratio",
      estimate, confidenceInterval: ci(lower, upper), hypothesisTest, ...ncdb.cite("Table 3, " + stage, row, nodalContext, nodalHeader),
    }, "overall-survival",
    `In ${stage} gallbladder cancer, the registry hazard ratio for death was ${estimate} for ${group} versus N1 nodal status.`,
    (group === "Nx" ? "Unknown nodal status may reflect incomplete assessment and unrecognised advanced disease."
      : "The number of involved nodes found depends on how many were examined. Other differences may explain the association.")
      + (stage === "T4" ? " The confidence interval includes no difference." : ""));
  }
}

// Albrecht et al. Use the inclusive 10% boundary explicitly printed in Table 4
// for the adjusted estimate. Keep the cut-offs as described in the survival prose.
const heidelberg = study("33918309", "PMC8038183", "incidental-gallbladder", gallbladder, [
  { id: "p122-heidelberg", n: 131, description: "Primary gallbladder carcinomas resected at Heidelberg" },
  { id: "p122-heidelberg-os", n: 104, containedIn: "p122-heidelberg", description: "Patients with survival data in the Heidelberg series" },
]);
const heidelbergOS = {
  cohort: "p122-heidelberg-os", population: "Resected gallbladder carcinoma at Heidelberg with survival data",
  endpoint: "Overall survival", timeOrigin: "not-stated", groupBasis: "measured-characteristic",
} as const;
const survivalContext = { location: "Results, section 3.5",
  text: "Survival data were available for a subset of 104 patients. Kaplan-Meier survival curves were compared using log-rank testing, which revealed a significantly worse overall survival of those patients with a particularly high PD-L1 expression in the tumor cells (Figure 3)." };
const stainingLimit = "Very few tumours had high PD-L1 staining. Survival data were incomplete and several thresholds were examined. These findings cannot predict benefit from immunotherapy.";
for (const [key, group, referenceGroup, row, estimate, lower, upper, p] of [
  ["tps", "Tumour proportion score at least 10%", "Tumour proportion score below 10%", "TPS ≥ 10% | 9.404 | 1.733 | 51.020 | 0.009", 9.404, 1.733, 51.020, 0.009],
  ["iii", "UICC stage III", "UICC stage II", "UICC 3 | 4.649 | 1.320 | 16.372 | 0.017", 4.649, 1.320, 16.372, 0.017],
  ["iv", "UICC stage IV", "UICC stage II", "UICC 4 | 5.469 | 1.468 | 20.375 | 0.011", 5.469, 1.468, 20.375, 0.011],
] as const) {
  heidelberg.add({
    ...heidelbergOS, id: "p122-heidelberg-" + key, kind: "relative-effect", measure: "hazard-ratio", adjustment: "adjusted",
    group, referenceGroup, estimate, confidenceInterval: ci(lower, upper), hypothesisTest: { ...test(p), test: "Wald" },
    ...heidelberg.cite("Table 4", row, survivalContext, "Variable | Groups | HR | Lower CI (95%) | Upper CI (95%) | p-Value"),
  }, "overall-survival",
  `In resected gallbladder cancer, the adjusted hazard ratio for death was ${estimate} for ${group} versus ${referenceGroup}.`,
  key === "tps" ? stainingLimit + " The wide interval leaves the size of the association uncertain."
    : "Only a subset of the surgical series had survival data. The model included tumour PD-L1 staining and stage, and the interval is wide.");
}
const highCutoffs = "Median survival was six times lower in cases with a TPS above 10% and comparably poor in cases with a TPS above 25% (p = 0.0003, 0.4 years vs. 2.2 years, for both analyses).";
for (const [cut, high, low, p, span] of [
  [1, 1.7, 2.4, 0.567, "No significant difference was detected when using a minimal 1% TPS cutoff value (p = 0.567, 1.7 years vs. 2.4 years)."],
  [10, 0.4, 2.2, 0.0003, highCutoffs],
  [25, 0.4, 2.2, 0.0003, highCutoffs],
] as const) {
  heidelberg.add({
    ...heidelbergOS, id: "p122-heidelberg-median-" + cut, kind: "median-time-to-event", estimator: "kaplan-meier", unit: "years",
    groups: [{ group: "Higher TPS at the " + cut + "% cut-off", median: high }, { group: "Lower TPS at the " + cut + "% cut-off", median: low }],
    hypothesisTest: { ...test(p), test: "log-rank" }, ...heidelberg.cite("Results, section 3.5", span, survivalContext),
  }, "overall-survival",
  `At the ${cut}% tumour PD-L1 cut-off in gallbladder cancer, median overall survival was ${high} years in the higher group and ${low} years in the lower group.`, stainingLimit);
}

// Dbouk et al. The nine screen-detected CAPS5 cases are included in the
// programme-wide surveillance group. Survival starts at diagnosis in both.
const caps = study("35704792", "PMC9553376", "pancreatic-first", { cancer: "pancreatic" }, [
  { id: "p122-caps", n: 26, description: "Pancreatic ductal adenocarcinomas diagnosed across the CAPS studies" },
  { id: "p122-caps-screen", n: 19, containedIn: "p122-caps", description: "Pancreatic cancers detected during CAPS surveillance" },
  { id: "p122-caps5-screen", n: 9, containedIn: "p122-caps-screen", description: "Pancreatic cancers detected during CAPS5 surveillance" },
]);
const capsOS = {
  cohort: "p122-caps", population: "People at high risk diagnosed with pancreatic ductal adenocarcinoma across CAPS studies",
  endpoint: "Overall survival", timeOrigin: "diagnosis", groupBasis: "measured-characteristic", analysis: "secondary",
} as const;
const group = "Detected during surveillance";
const referenceGroup = "Diagnosed outside surveillance";
const capsContext = { location: "Methods, Statistics",
  text: "The study's secondary outcome was overall survival after a diagnosis of PDAC or HGD for HRIs enrolled in all CAPS studies (CAPS1-5), which was estimated using the Kaplan-Meier method." };
const capsLimit = "Earlier diagnosis can lengthen measured survival even if death occurs at the same time. Surveillance may also preferentially detect slower growing cancers. The small groups were not randomised.";
const combined = "Results, CAPS1-5 Combined Cohort";
for (const [adjustment, estimate, lower, upper, span] of [
  ["unadjusted", 0.13, 0.03, 0.50, "Individuals in the CAPS1-5 cohort with screen-detected PDAC had a significantly longer survival than those whose PDACs were diagnosed outside surveillance (HR unadjusted: 0.13 [95% CI, 0.03 to 0.50], P = .003)."],
  ["adjusted", 0.04, 0.004, 0.32, "Adjusting for factors besides stage that could affect survival, specifically, age at PDAC diagnosis and risk group (pathogenic variant carriers v familial risk), yielded a slightly larger effect size (HR 0.04 [95% CI, 0.004 to 0.32], P = .003)."],
] as const) {
  caps.add({
    ...capsOS, id: "p122-caps-" + adjustment, kind: "relative-effect", measure: "hazard-ratio", adjustment,
    group, referenceGroup, estimate, confidenceInterval: ci(lower, upper), hypothesisTest: test(0.003),
    ...caps.cite(combined, span, capsContext),
  }, "overall-survival",
  `Across CAPS, the ${adjustment} hazard ratio for death was ${estimate} for pancreatic cancer detected during surveillance versus outside surveillance.`, capsLimit);
}
const survival = caps.cite(combined,
  "The median survival for the patients with a screen-detected PDAC was 9.8 years (95% CI, 5.2 to ∼ years, ∼; small sample size precludes upper survival limit estimate), compared with 1.5 years (0.50 to ∼ years) for patients whose PDACs were diagnosed outside surveillance (Fig 4C), and the 5-year survival to date of the CAPS screen-detected PDAC cases is 73.3% (54 to 100).", capsContext);
caps.add({
  ...capsOS, id: "p122-caps-median", kind: "median-time-to-event", estimator: "kaplan-meier", unit: "years",
  groups: [
    { group, median: 9.8, confidenceInterval: { levelPercent: 95, lower: 5.2, upper: "not-estimable" } },
    { group: referenceGroup, median: 1.5, confidenceInterval: { levelPercent: 95, lower: 0.5, upper: "not-estimable" } },
  ], ...survival,
}, "overall-survival",
"Across CAPS, median survival from pancreatic cancer diagnosis was 9.8 years for cancers detected during surveillance and 1.5 years for those diagnosed outside surveillance.", capsLimit);
caps.add({
  ...capsOS, id: "p122-caps-screen-5y", cohort: "p122-caps-screen", groupBasis: "single-group",
  population: "Pancreatic ductal adenocarcinoma detected during surveillance across CAPS studies",
  kind: "landmark-rate", landmark: { value: 5, unit: "years" }, groups: [{ group, percent: 73.3, confidenceInterval: { lower: 54, upper: 100 } }],
  ...survival,
}, "overall-survival",
"Across CAPS, estimated overall survival at 5 years was 73.3% after a surveillance diagnosis of pancreatic cancer.", capsLimit);
caps.add({
  ...capsOS, id: "p122-caps5-median", cohort: "p122-caps5-screen", groupBasis: "single-group",
  population: "Pancreatic ductal adenocarcinoma detected during CAPS5 surveillance",
  kind: "median-time-to-event", estimator: "kaplan-meier", unit: "years", groups: [{ group, median: 3.84 }],
  ...caps.cite("Results, Pancreatic Cancers and Other Resected Lesions",
    "Seven of the nine patients diagnosed with a screen-detected PDAC are alive, with median overall survival to date of 3.84 years.", capsContext),
}, "overall-survival",
"In CAPS5, the authors reported median overall survival to date of 3.84 years for pancreatic cancer detected during surveillance.",
"Most patients were still alive. This small cohort contributes to the pooled estimate and provides no independent confirmation.");
