import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { Cohort, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS. SHA-256 before parsing. Both excerpts are body prose.
// PMC9377412 03445d97eb4ae1831f5b5927a539b48d43598dd5b7ff5ab94d2f7692e5bce537
// PMC11075114 ca06263f1888ed69fd259a528554d0e5f9b72337f419702693b8c871140782eb
// PMC8687736 130e1a5ca4684cdc66c19207f58ca16ffc0a3873c8bc6e17f2c8fb69ff7789bd
// PMC6886121 41dececd28285a12c3622670ea547472021ce0f8d5d8fc2357c65dbb92812e88

type Design = {
  pmid: string;
  pmcid: string;
  slice: string;
  situation: Situation;
  intervention: NonNullable<ResultBindingInput["intervention"]>;
  comparator: NonNullable<ResultBindingInput["comparator"]>;
  regimen: string;
  efficacy: Cohort;
  safety: Cohort;
};
type Clinical = Extract<PaperResultInput, { kind: "relative-effect" | "landmark-rate" | "interaction-test"
  | "observed-proportion" | "reported-percentage" | "median-time-to-event" }>;
type Measures<T> = T extends Clinical ? Omit<T, "id" | "source" | "context" | "groupBasis" | "population" | "cohort" | "analysisSet"> : never;
type Reading = {
  id: string;
  endpoint: Endpoint;
  sourceLocation?: string;
  sourceSpan: string;
  sourceContext: string;
  contextLocation: string;
  measures: Measures<Clinical>;
  statement: string;
  limitation: string;
  subgroup?: Cohort;
  earlier?: Pick<Reading, "id" | "measures" | "sourceSpan" | "sourceContext">;
};

const additions: Record<string, SliceAddition> = {};
const ci = (lower: number, upper: number) => ({ levelPercent: 95, lower, upper });
const followUp = (value: number) => ({ statistic: "median", unit: "months", value } as const);
const grade34 = { minimum: 3, maximum: 4 };

const results: Record<string, PaperResult[]> = {};

export function appendPool120Results(paperResults: Record<string, PaperResult[]>) {
  // Keep the original study rows ahead of later reviewed additions.
  const additionsByPaper: Record<string, string> = { "33592176": "p194-", "27979383": "p195-oak-", "34600602": "p196-acis-" };
  for (const [pmid, rows] of Object.entries(results)) {
    const prefix = additionsByPaper[pmid];
    const existing = paperResults[pmid] ?? [];
    if (existing.some(r => !prefix || !("id" in r && r.id?.startsWith(prefix)))) {
      throw new Error("Pool 120 overlaps another extraction for PMID " + pmid);
    }
    paperResults[pmid] = [...rows, ...existing];
  }
}

function study(design: Design) {
  const { pmid, pmcid, slice, situation, intervention, comparator, regimen, efficacy, safety } = design;
  const rows: PaperResult[] = results[pmid] ??= [];
  const data: SliceAddition = additions[slice] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  data.cohorts.push(efficacy, safety);
  const contrast = { intervention, comparator, regimen };

  return ({ id, endpoint, sourceLocation, sourceSpan, sourceContext, contextLocation, measures, statement, limitation, subgroup, earlier }: Reading) => {
    const harm = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const cohort = subgroup ?? (harm ? safety : efficacy);
    if (subgroup) data.cohorts.push(subgroup);
    const binding: Omit<ResultBindingInput, "result"> = { ...contrast, population: situation, endpoint, comparatorKind: "active" };
    const put = (result: string, values: Measures<Clinical>, text: string, context: string, location?: string) => {
      const row = PaperResultSchema.parse({
        ...values, id: result, cohort: cohort.id, population: cohort.description, groupBasis: "assigned-treatment",
        analysisSet: harm ? "safety" : "intention-to-treat",
        source: { section: "full-text", location: location ?? "Results, " + values.endpoint, url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/", text },
        context: { location: contextLocation, text: context },
      });
      rows.push(row);
      data.bindings.push({ ...binding, result });
    };
    if (earlier) put(earlier.id, earlier.measures, earlier.sourceSpan, earlier.sourceContext);
    put(id, measures, sourceSpan, sourceContext, sourceLocation);

    const claim = id + "-claim";
    const subgroupAnalysis = Boolean(subgroup) || measures.kind === "interaction-test";
    const applicability: Record<string, string> = {};
    if (measures.kind === "relative-effect" && measures.confidenceInterval &&
        measures.confidenceInterval.lower < 1 && measures.confidenceInterval.upper > 1) applicability.imprecise = limitation;
    if (measures.subgroup && !measures.subgroup.prespecified) applicability.subgroup = limitation;
    data.claims.push({
      id: claim, statement, ...contrast, situation, outcome: { endpoint },
      kind: harm ? "safety" : measures.kind === "median-time-to-event" ? "rate" : "effect",
      evidence: [
        { result: id, direction: "supports", inference: subgroupAnalysis ? "randomized-subgroup" : "randomized-comparison", applicability },
        ...(earlier ? [{
          result: earlier.id, direction: "supports" as const, inference: "randomized-comparison" as const,
          overlapNote: "The primary analysis and update follow the same randomised patients.",
          applicability: { superseded: "The later analysis updates this estimate with longer follow-up." },
        }] : []),
      ],
    });
    data.defeaters.push({
      id: id + "-limit", kind: "undercutting", status: "residual", target: { claim }, basis: { result: id }, statement: limitation,
    });
    if (earlier) data.defeaters.push({
      id: earlier.id + "-limit", kind: "undercutting", status: "residual", target: { claim }, basis: { result: earlier.id },
      statement: "The primary analysis had shorter follow-up and fewer events. The update follows the same participants and provides no independent replication.",
    });
  };
}

export function appendPool120(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const acis = study({
  pmid: "34600602", pmcid: "PMC9377412", slice: "metastatic-prostate",
  situation: { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorTaxane: ["not-given"] },
  intervention: ["apalutamide", "abiraterone", "prednisone"], comparator: ["abiraterone", "prednisone"],
  regimen: "Apalutamide or placebo added to abiraterone and prednisone with ongoing androgen deprivation",
  efficacy: { id: "p120-acis-itt", trial: "nct02257736", n: 982, description: "ACIS randomised men with chemotherapy-naive metastatic castration-resistant prostate cancer" },
  safety: { id: "p120-acis-treated", trial: "nct02257736", containedIn: "p120-acis-itt", description: "ACIS patients who received at least one dose of study drug" },
});
const acisArms = { group: "Apalutamide plus abiraterone-prednisone", referenceGroup: "Abiraterone-prednisone" };
const acisProgression = {
  ...acisArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Radiographic progression-free survival",
  timeOrigin: "randomization", hypothesisTest: { pValue: 0.0001, relation: "less-than" },
} as const;
const acisFinal = "We also report the final analysis of OS and updated rPFS (clinical cutoff, September 15, 2020; median follow-up, 54·8 months, IQR 51·5–58·4).";
acis({
  id: "p120-acis-rpfs-updated", endpoint: "radiographic-progression-free-survival",
  earlier: {
    id: "p120-acis-rpfs-primary",
    measures: { ...acisProgression, analysis: "primary", estimate: 0.69, confidenceInterval: ci(0.58, 0.83), nEvents: 484, followUp: followUp(25.7) },
    sourceSpan: "The primary analysis of rPFS by investigator review was performed after 484 rPFS events (212/492 [44%], apalutamide plus abiraterone-prednisone; 272/490 [56%], abiraterone-prednisone). Median rPFS was extended by 6 months with apalutamide plus abiraterone-prednisone versus abiraterone-prednisone (22·6 (95% CI 19·5–27·4) vs 16·6 (95% CI 13·9–19·3) months; HR 0·69 [95% CI 0·58–0·83]; p<0·0001) (figure 2A).",
    sourceContext: "We report the primary endpoint analysis of rPFS (clinical cutoff, March 19, 2018; median follow-up, 25·7 months, interquartile range [IQR] 23·0–28·9).",
  },
  measures: { ...acisProgression, supersedes: "p120-acis-rpfs-primary", estimate: 0.70, confidenceInterval: ci(0.60, 0.83), nEvents: 587, followUp: followUp(54.8) },
  sourceSpan: "With long-term follow-up after 587 rPFS events (257/492 [52%], apalutamide plus abiraterone-prednisone; 330/490 [67%], abiraterone-prednisone), results were consistent, with a 7·4-month difference in median rPFS between treatments (24·0 (95% CI 19·7–27·5) vs 16·6 (95% CI 13·9–19·3) months; HR 0·70 [95% CI 0·60–0·83]; p<0·0001) (figure 2A).",
  contextLocation: "Results, analysis cutoffs", sourceContext: acisFinal,
  statement: "Adding apalutamide delayed radiographic progression or death in ACIS. The hazard ratio was 0.69 at the primary analysis and 0.70 at the update.",
  limitation: "The scans and deaths form a combined endpoint. A delay in this endpoint alone cannot establish longer survival.",
});
acis({
  id: "p120-acis-os", endpoint: "overall-survival",
  measures: { ...acisArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival", analysis: "secondary",
    timeOrigin: "randomization", estimate: 0.95, confidenceInterval: ci(0.81, 1.11), hypothesisTest: { pValue: 0.50 },
    maturity: { final: true, eventsObserved: 665 }, followUp: followUp(54.8) },
  sourceSpan: "At the final analysis, after 665 deaths (329/492 [70%], apalutamide plus abiraterone-prednisone; 336/490 [69%], abiraterone-prednisone), the median OS was 36·2 (95% CI 32·8–38·8) months with apalutamide plus abiraterone-prednisone and 33·7 (95% CI 31·2–38·3) months with abiraterone-prednisone; this difference did not attain statistical significance (HR 0·95 [95% CI 0·81–1·11]; p=0·50 [figure 3A, table 2]).",
  contextLocation: "Results, final analysis", sourceContext: acisFinal,
  statement: "ACIS found no clear overall survival difference with added apalutamide (hazard ratio 0.95, 95% CI 0.81 to 1.11).",
  limitation: "The interval includes both benefit and harm. Subsequent treatments may also have influenced survival.",
});
for (const [key, endpoint, label, pValue] of [
  ["rpfs", "radiographic-progression-free-survival", "radiographic progression-free survival", 0.020],
  ["os", "overall-survival", "overall survival", 0.0027],
] as const) {
  acis({
    id: "p120-acis-age-" + key, endpoint,
    measures: { kind: "interaction-test", endpoint: label, modifier: "Age", contrast: "Adding apalutamide to abiraterone-prednisone", hypothesisTest: { pValue } },
    sourceSpan: "The interaction between age and treatment effect was significant for rPFS (p=0·020) and OS (p=0·0027); however, interaction between visceral disease and treatment effect for rPFS (p=0·83) and OS (p=0·17) was not, most likely due to the small sample and event size.",
    contextLocation: "Results, prespecified subgroups", sourceContext: "For rPFS and OS, the treatment effects in the prespecified baseline characteristic subgroups are shown in figure 2B and figure 3B.",
    statement: `ACIS found evidence that the effect of adding apalutamide on ${label} varied by age (interaction p=${pValue}).`,
    limitation: "The investigators examined multiple subgroups. An interaction in this study alone cannot establish an age cutoff for choosing therapy.",
  });
}
acis({
  id: "p120-acis-severe", endpoint: "adverse-event",
  measures: { kind: "observed-proportion", endpoint: "Grade 3 or 4 treatment-emergent adverse events", endpointType: "safety",
    assessment: "Treatment-emergent period", adverseEventGrade: grade34,
    groups: [{ group: acisArms.group, numerator: 294, denominator: 490 }, { group: acisArms.referenceGroup, numerator: 250, denominator: 489 }] },
  sourceSpan: "Grade 3 or 4 TEAEs, driven mainly by hypertension, were reported in 60% (294/490) of patients receiving apalutamide plus abiraterone-prednisone versus 51% (250/489) receiving abiraterone-prednisone; grade 4 TEAEs accounted for 5% (26/490) and 7% (36/489), respectively (table 3 and appendix p 6).",
  contextLocation: "Methods, safety population", sourceContext: "TEAEs are reported for the safety population (all patients who received at least one dose of study drug).",
  statement: "Grade 3 or 4 events occurred in 294 of 490 treated men with added apalutamide and 250 of 489 with the control regimen.",
  limitation: "This analysis includes only treated patients. An event after treatment began need not have been caused by a study drug.",
});

const chemoradiation = ["cisplatin", { kind: "radiotherapy" as const, id: "pelvic-radiotherapy" }];
const outback = study({
  pmid: "37080223", pmcid: "PMC11075114", slice: "gynae-endometrial-cervical",
  situation: { cancer: "locally-advanced-cervical-cancer", cervicalFigo2008: ["ib1-node-positive", "ib2-iib", "iiib", "iva"] },
  intervention: [...chemoradiation, "carboplatin", "paclitaxel"], comparator: chemoradiation,
  regimen: "Cisplatin chemoradiation followed by carboplatin and paclitaxel versus cisplatin chemoradiation alone",
  efficacy: { id: "p120-outback-itt", trial: "outback", n: 919, description: "OUTBACK eligible randomised women with locally advanced cervical cancer" },
  safety: { id: "p120-outback-safety", trial: "outback", containedIn: "p120-outback-itt", description: "OUTBACK participants starting adjuvant chemotherapy or, in the control arm, chemoradiation" },
});
const outbackArms = { group: "Chemoradiation plus adjuvant chemotherapy", referenceGroup: "Chemoradiation alone" };
const outbackFollowUp = "919 women were included in the primary analysis: 456 randomly allocated to the control group and 463 to the adjuvant chemotherapy group. The median duration of follow-up was 60 months (IQR 45–65) at the data cut-off for the primary analysis (12 April 2021).";
const outbackOS = "Overall survival was similar between allocated treatments. By the time of data cut-off there had been 109 deaths in the 463 participants assigned chemo-radiation plus adjuvant chemotherapy and 123 deaths in the 456 assigned chemo-radiation alone. The respective rates of 5-year OS were 72% (95% CI 67–76%, 105 deaths) vs 71% (95% CI 66–75%, 116 deaths) , difference 1% (p=0.81). The hazard ratio for OS was 0.90 (95% CI 0.70 to 1.17). Median overall survival time was not reached in either arm (Figure 2A).";
outback({
  id: "p120-outback-os-5y", endpoint: "overall-survival",
  measures: { kind: "landmark-rate", endpoint: "Overall survival", analysis: "primary", timeOrigin: "randomization",
    landmark: { value: 5, unit: "years" }, followUp: followUp(60), difference: { percentagePoints: 1 }, hypothesisTest: { pValue: 0.81 },
    groups: [{ group: outbackArms.group, percent: 72, confidenceInterval: ci(67, 76) },
      { group: outbackArms.referenceGroup, percent: 71, confidenceInterval: ci(66, 75) }] },
  sourceSpan: outbackOS, contextLocation: "Results, primary analysis", sourceContext: outbackFollowUp,
  statement: "In OUTBACK, estimated overall survival at 5 years was 72% with assignment to extra chemotherapy and 71% with chemoradiation alone.",
  limitation: "Some women assigned extra chemotherapy never started it. This comparison estimates the effect of assignment and cannot establish equivalence.",
});
outback({
  id: "p120-outback-os-hr", endpoint: "overall-survival",
  measures: { ...outbackArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival",
    timeOrigin: "randomization", estimate: 0.90, confidenceInterval: ci(0.70, 1.17), followUp: followUp(60) },
  sourceSpan: outbackOS, contextLocation: "Results, primary analysis", sourceContext: outbackFollowUp,
  statement: "The OUTBACK hazard ratio for death with added chemotherapy was 0.90 (95% CI 0.70 to 1.17).",
  limitation: "The interval allows for a lower or higher hazard of death. This estimate covers follow-up beyond the primary landmark.",
});
outback({
  id: "p120-outback-pfs", endpoint: "progression-free-survival",
  measures: { ...outbackArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Progression-free survival", analysis: "secondary",
    timeOrigin: "randomization", hazards: "non-proportional", estimate: 0.86, confidenceInterval: ci(0.69, 1.07), hypothesisTest: { pValue: 0.6 } },
  sourceSpan: "The hazard ratio for PFS was 0.86 (95% CI:0.69–1.07, p=0.6) (Figure 2B).",
  contextLocation: "Methods, proportional hazards", sourceContext: "Tests of the proportional hazards assumption showed no evidence of non-proportionality for OS (P=0.36), but some evidence for PFS (P=0.008). However, there were 20 participants with persistent disease (5 assigned adjuvant chemotherapy, 15 assigned chemo-radiation alone) whose progression was set to have occurred 0.5 days after randomisation. When these participants were removed, the proportional hazards assumption was upheld (P=0.07) but all participants are included in all survival analyses reported unless otherwise indicated.",
  statement: "OUTBACK found no clear progression-free survival difference with added chemotherapy (hazard ratio 0.86, 95% CI 0.69 to 1.07).",
  limitation: "The interval crosses one and the relative hazard varied over time. Early events in women with persistent disease influenced this pattern.",
});
for (const [key, endpoint, label, pValue] of [
  ["pfs", "progression-free-survival", "progression-free survival", 0.015],
  ["os", "overall-survival", "overall survival", 0.019],
] as const) {
  outback({
    id: "p120-outback-age-" + key, endpoint,
    measures: { kind: "interaction-test", endpoint: label, modifier: "Age", contrast: "Adjuvant chemotherapy after chemoradiation versus chemoradiation alone", hypothesisTest: { pValue } },
    sourceSpan: "However, there was some evidence that the effects of adjuvant chemotherapy were less favourable among women aged 60 years or older, with interaction p-values of 0.015 for PFS and 0.019 for OS.",
    contextLocation: "Results, other interaction analyses", sourceContext: "Forest plots and p-values for interactions showed no evidence that adjuvant chemotherapy had different effects on OS or PFS in pre-specified sub-groups defined by nodal status, requirement for extended field radiotherapy, FIGO stage, country and smoking status, or post-hoc subgroup histological sub-type (Figure 3).",
    statement: `OUTBACK suggested a less favourable effect of added chemotherapy on ${label} in women aged 60 or older (interaction p=${pValue}).`,
    limitation: "The trial examined several potential modifiers. The interaction does not establish a benefit in younger women.",
  });
}
outback({
  id: "p120-outback-acute", endpoint: "adverse-event",
  measures: { kind: "observed-proportion", endpoint: "Grade 3 or worse acute adverse events", endpointType: "safety", analysis: "secondary",
    assessment: "First year after randomisation", adverseEventGrade: { minimum: 3 }, hypothesisTest: { pValue: 0.0001, relation: "less-than" },
    groups: [{ group: outbackArms.group, numerator: 292, denominator: 361 }, { group: outbackArms.referenceGroup, numerator: 280, denominator: 453 }] },
  sourceSpan: "In the safety population (361 in CRT+ACT arm, 453 in CRT arm), Grade 2 or worse adverse events were reported in the first year after randomisation in 356 (99%) assigned adjuvant chemotherapy versus 409 (90%) participants assigned control, and ≥ grade 3 in 292 (81%) versus 280 (62%), p<0·0001.",
  contextLocation: "Methods, safety population", sourceContext: "The overall safety population comprised eligible participants in the control group who started chemo-radiation, and eligible participants in the experimental group who received at least one dose of adjuvant chemotherapy, with participants analysed according to their randomly allocated treatment group.",
  statement: "In the first year, grade 3 or worse events occurred in 292 of 361 women who started extra chemotherapy and 280 of 453 controls who started chemoradiation.",
  limitation: "The two groups entered the safety analysis at different treatment steps. Women who never started the assigned extra chemotherapy were excluded.",
});

const papmet = study({
  pmid: "33592176", pmcid: "PMC8687736", slice: "rcc-treatment",
  situation: { cancer: "papillary-rcc", phase: ["metastatic-first-line", "metastatic-later-line"] },
  intervention: ["cabozantinib"], comparator: ["sunitinib"], regimen: "Cabozantinib versus sunitinib",
  efficacy: { id: "p120-papmet-eligible", trial: "papmet", n: 90, description: "PAPMET eligible patients with metastatic papillary renal cell carcinoma randomised to cabozantinib or sunitinib after at most one prior systemic therapy" },
  safety: { id: "p120-papmet-treated", trial: "papmet", n: 88, containedIn: "p120-papmet-eligible", description: "PAPMET patients who received cabozantinib or sunitinib" },
});
// Only the two arms completing accrual contribute to these pairwise estimates.
const papmetArms = { group: "Cabozantinib", referenceGroup: "Sunitinib" };
const papmetMethods = "The primary endpoint was PFS, defined as the time from randomization to the time of radiographic or clinical progression, symptomatic deterioration or death from any cause, whichever occurred first. Secondary endpoints included toxicity, objective response rate and overall survival, defined as the time from randomization to death from any cause.";
const papmetEligibility = "147 eligible patients were randomized to receive sunitinib (46 patients), cabozantinib (n=44), savolitinib (n=29) and crizotinib (n=28). All eligible patients were used in the intention-to-treat population for analysis of efficacy. One patient in each arm received no protocol therapy, and they were excluded from the safety assessment.";
papmet({
  id: "p120-papmet-pfs", endpoint: "progression-free-survival",
  measures: { ...papmetArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Progression-free survival",
    analysis: "primary", timeOrigin: "randomization", estimate: 0.60, adjustment: "adjusted", confidenceInterval: ci(0.37, 0.97),
    hypothesisTest: { pValue: 0.019, sidedness: "one-sided" }, maturity: { final: true } },
  sourceSpan: "At final analysis, median PFS was 5.6 months for sunitinib and 9.0 months, 2.8 months, and 3.0 months for cabozantinib, crizotinib and savolitinib, respectively (Figure 2a). The covariate-adjusted hazard ratio for PFS in the comparison of cabozantinib to sunitinib was 0.60 (95%CI 0.37–0.97 [1-sided P-value=0.019]).",
  contextLocation: "Methods, endpoint definitions", sourceContext: papmetMethods,
  statement: "In PAPMET, cabozantinib prolonged progression-free survival compared with sunitinib (adjusted hazard ratio 0.60, 95% CI 0.37 to 0.97).",
  limitation: "This phase II trial used a one-sided test. Investigators knew treatment assignments and assessed progression without central imaging review.",
});
papmet({
  id: "p120-papmet-os", endpoint: "overall-survival",
  measures: { ...papmetArms, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival",
    analysis: "secondary", timeOrigin: "randomization", estimate: 0.84, confidenceInterval: ci(0.47, 1.51) },
  sourceSpan: "Median overall survival was 16.4 months for sunitinib, and was 20.0, 19.9 and 11.7 months for cabozantinib, crizotinib and savolitinib, respectively (Figure 2b). The hazard ratio for the survival comparison between cabozantinib and sunitinib was 0.84 (95%CI 0.47–1.51). No significant differences in overall survival were observed between treatment arms.",
  contextLocation: "Methods, endpoint definitions", sourceContext: papmetMethods,
  statement: "PAPMET did not establish longer overall survival with cabozantinib than with sunitinib (hazard ratio 0.84, 95% CI 0.47 to 1.51).",
  limitation: "The trial was sized for progression-free survival. The wide interval for death allows substantial benefit or harm.",
});
papmet({
  id: "p120-papmet-response", endpoint: "objective-response",
  measures: { kind: "reported-percentage", endpoint: "Confirmed objective response", assessment: "Confirmed response during protocol assessment",
    analysis: "secondary", groups: [{ group: "Sunitinib", percent: 4 }, { group: "Cabozantinib", percent: 23 }],
    hypothesisTest: { pValue: 0.010, sidedness: "two-sided" } },
  sourceSpan: "The confirmed overall response rate was 4%, 23%, 0% and 3% with sunitinib, cabozantinib, crizotinib and savolitinib, respectively (Supplemental Table 1). Two patients (5%) achieved a complete response with cabozantinib – no complete responses were observed on the other treatment arms. The response rate associated with cabozantinib was significantly higher than that with sunitinib (2-sided P-value=0.010).",
  contextLocation: "Results, eligible patients", sourceContext: papmetEligibility,
  statement: "Confirmed responses occurred in 23% with cabozantinib and 4% with sunitinib in PAPMET.",
  limitation: "Response was secondary and the groups were small. Tumour shrinkage alone cannot establish longer survival.",
});
papmet({
  id: "p120-papmet-pfs-median", endpoint: "progression-free-survival",
  measures: { kind: "median-time-to-event", endpoint: "Progression-free survival", analysis: "primary", unit: "months",
    timeOrigin: "randomization", groups: [{ group: "Sunitinib", n: 46, median: 5.6 }, { group: "Cabozantinib", n: 44, median: 9.0 }] },
  sourceSpan: "At final analysis, median PFS was 5.6 months for sunitinib and 9.0 months, 2.8 months, and 3.0 months for cabozantinib, crizotinib and savolitinib, respectively (Figure 2a).",
  contextLocation: "Results, eligible patients", sourceContext: papmetEligibility,
  statement: "Median progression-free survival was 9.0 months with cabozantinib and 5.6 months with sunitinib in PAPMET.",
  limitation: "The median describes the middle of each group’s time distribution. It cannot predict an individual patient’s time without progression.",
});
papmet({
  id: "p120-papmet-severe", endpoint: "adverse-event",
  measures: { kind: "reported-percentage", endpoint: "Grade 3 or 4 adverse events", assessment: "Protocol therapy", analysis: "secondary",
    endpointType: "safety", adverseEventGrade: grade34, groups: [{ group: "Sunitinib", percent: 69 }, { group: "Cabozantinib", percent: 74 }] },
  sourceSpan: "Grade 3 or 4 adverse events occurred in 69%, 74%, 37% and 39% of patients treated with sunitinib, cabozantinib, crizotinib, and savolitinib, respectively.",
  contextLocation: "Results, safety exclusions", sourceContext: papmetEligibility,
  statement: "In PAPMET, 74% receiving cabozantinib and 69% receiving sunitinib had grade 3 or 4 adverse events.",
  limitation: "The safety analysis excluded untreated patients. These percentages alone cannot establish which drug is safer.",
});

const oak = study({
  pmid: "27979383", pmcid: "PMC6886121", slice: "metastatic-nsclc",
  situation: { cancer: "nsclc", clinicalStage: ["III", "IV"], phase: ["metastatic-later-line"] },
  intervention: ["atezolizumab"], comparator: ["docetaxel"], regimen: "Atezolizumab versus docetaxel after platinum chemotherapy",
  efficacy: { id: "p120-oak-itt", trial: "oak", n: 850, description: "OAK first randomised patients with previously treated stage IIIB or IV non-small-cell lung cancer" },
  safety: { id: "p120-oak-treated", trial: "oak", overlapsWith: ["p120-oak-itt"], description: "OAK patients given any study drug across the expanded enrolment" },
});
const oakArms = { group: "Atezolizumab", referenceGroup: "Docetaxel" };
const oakPrimary = "At the primary analysis (data cutoff July 7, 2016), the median follow-up was 21 months and 569 patients had died (271 in the atezolizumab group and 298 in the docetaxel group; event to patient ratio 67%). Compared with docetaxel, overall survival was better with atezolizumab in both the ITT and TC1/2/3 or IC1/2/3 populations (figures 2A, 2B). Overall survival was improved in the ITT population with atezolizumab (median 13·8 months [95% CI 11·8–15·7]) versus docetaxel (median 9·6 months [8·6–11·2]; HR 0·73 [95% CI 0·62–0·87], p=0·0003; figure 2A).";
const oakPopulation = "Therefore, the primary efficacy analysis population comprises the first 850 patients who were randomly assigned to a treatment group.";
const oakSafety = "Of the final 1225 patients randomly assigned in the total patient population, 609 patients received atezolizumab and 578 patients received docetaxel (safety population).";
const oakSurvival = { ...oakArms, kind: "relative-effect", measure: "hazard-ratio", analysis: "co-primary",
  endpoint: "Overall survival", timeOrigin: "randomization", adjustment: "adjusted" } as const;
oak({
  id: "p120-oak-os", endpoint: "overall-survival",
  measures: { ...oakSurvival, estimate: 0.73, confidenceInterval: ci(0.62, 0.87), hypothesisTest: { pValue: 0.0003, sidedness: "two-sided" },
    followUp: followUp(21), nEvents: 569 },
  sourceSpan: oakPrimary, contextLocation: "Methods, primary population", sourceContext: oakPopulation,
  statement: "Among the first 850 patients in OAK, atezolizumab improved overall survival versus docetaxel (hazard ratio 0.73, 95% CI 0.62 to 0.87).",
  limitation: "The study excluded prior treatment targeting PD-L1 or PD-1. This result cannot establish benefit after previous checkpoint inhibition.",
});
oak({
  id: "p120-oak-os-positive", endpoint: "overall-survival",
  subgroup: { id: "p120-oak-positive", trial: "oak", containedIn: "p120-oak-itt", description: "OAK primary population with PD-L1 expression on at least 1% of tumour cells or tumour-infiltrating immune cells" },
  measures: { ...oakSurvival, estimate: 0.74, confidenceInterval: ci(0.58, 0.93), hypothesisTest: { pValue: 0.0102, sidedness: "two-sided" },
    nEvents: 300, subgroup: { definition: "SP142 TC1/2/3 or IC1/2/3", basis: "measured-characteristic", formedAt: "before-randomization", prespecified: true } },
  sourceSpan: "At the cutoff date in the TC1/2/3 or IC1/2/3 population, 300 patients had died (149 [67%] of 222 patients in the docetaxel group and 151 [63%] of 241 patients in the atezolizumab group). Overall survival was significantly longer with atezolizumab than with docetaxel (median 15·7 months [95% CI 12·6–18·0] with atezolizumab vs 10·3 months [8·8–12·0] with docetaxel; HR 0·74 [95% CI 0·58–0·93], p=0·0102; figure 2B).",
  contextLocation: "Methods, primary endpoint", sourceContext: "The primary endpoint was overall survival compared between treatment groups within the ITT and the PD-L1 TC1/2/3 or IC1/2/3 populations (PD-L1 expression on ≥1% of tumour cells or tumour-infiltrating immune cells18). Secondary endpoints included investigator-assessed progression-free survival, proportion of patients who had an objective response, duration of response, and safety.",
  statement: "In the OAK group with PD-L1 expression on at least 1% of tumour or tumour-infiltrating immune cells, the overall survival hazard ratio was 0.74 for atezolizumab versus docetaxel.",
  limitation: "This group is part of the primary population. Its result cannot show whether benefit depends on PD-L1 expression.",
});
oak({
  id: "p120-oak-pfs", endpoint: "progression-free-survival",
  measures: { ...oakArms, kind: "relative-effect", measure: "hazard-ratio", analysis: "secondary", endpoint: "Progression-free survival",
    timeOrigin: "randomization", estimate: 0.95, confidenceInterval: ci(0.82, 1.10) },
  sourceSpan: "Progression-free survival was similar between treatment groups in the ITT population (HR 0·95 [95% CI 0·82–1·10]). Median progression-free survival was 2·8 months (95% CI 2·6–3·0) with atezolizumab and 4·0 months (3·3–4·2) with docetaxel (table 2, appendix).",
  contextLocation: "Methods, primary population", sourceContext: oakPopulation,
  statement: "OAK found no clear difference in progression-free survival between atezolizumab and docetaxel (hazard ratio 0.95, 95% CI 0.82 to 1.10).",
  limitation: "The interval includes no difference. Investigators assessed progression in an open-label trial.",
});
oak({
  id: "p120-oak-os-median", endpoint: "overall-survival",
  measures: { kind: "median-time-to-event", endpoint: "Overall survival", analysis: "co-primary", unit: "months",
    timeOrigin: "randomization", followUp: followUp(21), groups: [
      { group: "Atezolizumab", median: 13.8, confidenceInterval: ci(11.8, 15.7) },
      { group: "Docetaxel", median: 9.6, confidenceInterval: ci(8.6, 11.2) },
    ] },
  sourceSpan: oakPrimary, contextLocation: "Methods, primary population", sourceContext: oakPopulation,
  statement: "Median overall survival in the OAK primary population was 13.8 months with atezolizumab and 9.6 months with docetaxel.",
  limitation: "The medians describe the first patients enrolled. They do not estimate the extra time any individual would live.",
});
const oakHarms = {
  kind: "observed-proportion", endpointType: "safety", assessment: "Safety follow-up", analysis: "secondary",
} as const;
const oakCounts = (atezolizumab: number, docetaxel: number) => [
  { group: "Atezolizumab", numerator: atezolizumab, denominator: 609 },
  { group: "Docetaxel", numerator: docetaxel, denominator: 578 },
];
oak({
  id: "p120-oak-severe", endpoint: "adverse-event",
  measures: { ...oakHarms, endpoint: "Grade 3 or 4 adverse events", adverseEventGrade: grade34, groups: oakCounts(227, 310) },
  sourceSpan: "Grade 3 or 4 adverse events were reported in 227 (37%) of 609 patients treated with atezolizumab and 310 (54%) of 578 patients treated with docetaxel.",
  contextLocation: "Results, safety population", sourceContext: oakSafety,
  statement: "Grade 3 or 4 events occurred in 227 of 609 people receiving atezolizumab and 310 of 578 receiving docetaxel.",
  limitation: "These events include all causes. The safety population extends beyond the primary efficacy population.",
});
oak({
  id: "p120-oak-related", endpoint: "adverse-event",
  measures: { ...oakHarms, endpoint: "Grade 3 or 4 treatment-related adverse events", adverseEventGrade: grade34, groups: oakCounts(90, 247) },
  sourceLocation: "Table 3, Safety population",
  sourceSpan: "Treatment-related grade 3 or 4 adverse events | 90 (15%) | 247 (43%)",
  contextLocation: "Results, safety population", sourceContext: oakSafety,
  statement: "Investigators attributed grade 3 or 4 events to treatment in 90 of 609 patients with atezolizumab and 247 of 578 with docetaxel.",
  limitation: "Investigators knew which drug patients received. These events overlap the all-cause counts.",
});
oak({
  id: "p120-oak-stop", endpoint: "treatment-discontinuation",
  measures: { ...oakHarms, endpoint: "Treatment discontinuation due to adverse events", groups: oakCounts(46, 108) },
  sourceSpan: "Adverse events leading to treatment discontinuation occurred in 46 (8%) of 609 patients with atezolizumab and in 108 (19%) of 578 patients with docetaxel.",
  contextLocation: "Results, safety population", sourceContext: oakSafety,
  statement: "Adverse events led to stopping treatment in 46 of 609 patients with atezolizumab and 108 of 578 with docetaxel.",
  limitation: "The drugs had different durations of exposure. These proportions do not account for time on treatment.",
});
