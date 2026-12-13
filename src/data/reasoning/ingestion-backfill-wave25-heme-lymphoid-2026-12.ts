import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { THIRD_LINE_PLUS } from "./dlbcl-treatment/situations";
import { ae, arms, orr, os, pfs } from "./indolent-mantle-lymphoma/bindings";
import { flAugment, flFirst, indolentAugment, mclFirst, mclSympatico } from "./indolent-mantle-lymphoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { limitationBasis, type Limitation } from "./ingestion-limitations";
import { arms as cns } from "./pcnsl-treatment/bindings";

const iml: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "iml-enrich", trial: "enrich", n: 397, description: "ENRICH randomised participants aged 60 or older without planned autologous transplant" },
    { id: "iml-enrich-rchop", trial: "enrich", containedIn: "iml-enrich", n: 107, description: "R-CHOP selected before randomisation" },
    { id: "iml-enrich-br", trial: "enrich", containedIn: "iml-enrich", n: 290, description: "Bendamustine and rituximab selected before randomisation" },
    // The safety breakdown uses the entire intervention arm twice, unlike the stratified efficacy analyses.
    { id: "iml-enrich-safety-rchop", trial: "enrich", containedIn: "iml-enrich", overlapsWith: ["iml-enrich-safety-br", "iml-enrich-rchop", "iml-enrich-br"],
      description: "All 198 completing a cycle of ibrutinib and rituximab and 52 completing a cycle of R-CHOP" },
    { id: "iml-enrich-safety-br", trial: "enrich", containedIn: "iml-enrich", overlapsWith: ["iml-enrich-rchop", "iml-enrich-br"],
      description: "All 198 completing a cycle of ibrutinib and rituximab and 143 completing a cycle of bendamustine and rituximab" },
    { id: "iml-prima", trial: "prima-follicular", n: 1018, description: "PRIMA responders randomised after first-line immunochemotherapy" },
    { id: "iml-prima-safety", trial: "prima-follicular", containedIn: "iml-prima",
      description: "PRIMA safety population after withdrawals before the first maintenance cycle or observation visit, 501 and 508 respectively" },
    { id: "iml-sympatico-pod24", trial: "sympatico", containedIn: "iml-sympatico",
      description: "Progression within 24 months of prior first-line therapy, 52 on venetoclax and 55 on placebo" },
    { id: "iml-augment-mzl", trial: "augment", containedIn: "iml-augment", n: 63, description: "AUGMENT marginal zone lymphoma stratum" },
    { id: "iml-augment-fl", trial: "augment", containedIn: "iml-augment", n: 295, description: "AUGMENT follicular lymphoma stratum" },
  ],
};
const dlbcl: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "dlbcl-echelon3", trial: "nct04404283", n: 230, description: "ECHELON-3 randomised participants, excluding the open-label safety run-in" },
    { id: "dlbcl-echelon3-safety", trial: "nct04404283", containedIn: "dlbcl-echelon3", n: 228,
      description: "ECHELON-3 randomised participants who received at least one dose, 112 on brentuximab and 116 on placebo" },
  ],
};
const alliance: SliceAddition = { bindings: [], claims: [], defeaters: [], cohorts: [] };

export const wave25HemeLymphoidBackfill: Record<string, SliceAddition> = {
  "indolent-mantle-lymphoma": iml,
  "dlbcl-treatment": dlbcl,
  "pcnsl-treatment": alliance,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const stop = "treatment-discontinuation";
const imprecise = { imprecise: "The confidence interval includes no difference and allows both benefit and harm." };

function report(slice: SliceAddition, prefix: string, situation: Situation, contrast: Contrast,
  population: ResultBindingInput["population"] = situation) {
  return (key: string, endpoint: Endpoint, statement: string, limitation: Limitation,
    applicability?: Record<string, string>, subgroup = false) => {
    const id = prefix + key;
    const safety = endpoint === ae || endpoint === stop;
    slice.bindings.push({ result: id, population, endpoint, ...contrast });
    slice.claims.push({
      id, situation, statement, kind: safety ? "safety" : "effect", outcome: { endpoint },
      intervention: contrast.intervention, comparator: contrast.comparator,
      evidence: [{ result: id, direction: "supports", applicability,
        inference: safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison" }],
    });
    slice.defeaters.push({
      id: id + "-limit", kind: "undercutting", status: "open",
      target: { claim: id }, ...limitationBasis(id, limitation),
    });
  };
}

// The decision already cites the survival comparison. Keep its absolute estimates descriptive.
// AUGMENT reports early survival by histology, while the later comparison pools both histologies.
function survivalSummary(slice: SliceAddition, id: string, situation: Situation, contrast: Contrast,
  statement: string, comparison: string, limitation: string, subgroupHR?: string) {
  for (const result of subgroupHR ? [id, subgroupHR] : [id]) {
    slice.bindings.push({ result, endpoint: os, population: situation, ...contrast });
  }
  const applicability = subgroupHR ? {
    immature: "Survival was still maturing and the study lacked power for this outcome.",
    subgroup: "The report describes prespecification for progression-free survival only.",
  } : undefined;
  slice.claims.push({
    id, situation, statement, kind: "rate", outcome: { endpoint: os },
    intervention: contrast.intervention, comparator: contrast.comparator,
    evidence: [
      { result: id, direction: "supports", inference: "rate-description", applicability },
      ...(subgroupHR ? [{
        result: subgroupHR, direction: "supports" as const, inference: "randomized-subgroup" as const, applicability,
        overlapNote: "The hazard ratio covers follow-up in the same patients as the two-year estimates.",
      }] : []),
    ],
  });
  slice.defeaters.push({
    id: id + "-limit", kind: "undercutting", status: "open",
    target: { claim: id }, basis: { claim: comparison }, statement: limitation,
  });
}

const olderMantle: Situation = { ...mclFirst, clinicalStage: ["II", "III", "IV"], performanceStatus: ["0-1", "2"] };
const enrichArm = ["ibrutinib", "rituximab"];
const enrich = report(iml, "iml-enrich-", olderMantle, {
  intervention: enrichArm, comparator: [{ kind: "strategy", id: "rchop-or-bendamustine-rituximab" }], comparatorKind: "active",
});
const older = "ENRICH enrolled people aged 60 or older without a planned transplant. Investigators knew which treatment each person received.";
enrich("pfs", pfs, "In older adults, ibrutinib and rituximab prolonged time without progression or death compared with the combined chemotherapy groups.", older);
enrich("choice-interaction", pfs,
  "The effect on progression-free survival differed by the chemotherapy chosen before randomisation (interaction P = 0.0038).",
  "Investigators selected the chemotherapy regimen. This test cannot establish which chemotherapy regimen works better.", undefined, true);
enrich("os", os, "ENRICH found no clear difference in overall survival at a median follow-up of 47.9 months.",
  "Deaths from causes other than lymphoma contributed in both groups.", imprecise);
enrich("os-5y", os, "Estimated survival at five years was 58% with ibrutinib and rituximab and 55% with immunochemotherapy.",
  "The estimate combines two different chemotherapy choices and does not establish a survival advantage.");

const rchop = report(iml, "iml-enrich-rchop-", olderMantle, {
  intervention: enrichArm, comparatorKind: "active",
  comparator: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", { kind: "drug", id: "prednisone", qualifier: "prednisolone" }],
});
const br = report(iml, "iml-enrich-br-", olderMantle, {
  intervention: enrichArm, comparator: ["bendamustine", "rituximab"], comparatorKind: "active",
});
rchop("pfs", pfs, "When the planned comparison was R-CHOP, progression-free survival favoured ibrutinib and rituximab (hazard ratio 0.37).", older, undefined, true);
br("pfs", pfs, "When bendamustine and rituximab were planned, the trial found no clear progression-free survival advantage with ibrutinib and rituximab (hazard ratio 0.91).",
  "The interval does not establish equivalence.", imprecise, true);
const shared = "Both safety comparisons use the entire ibrutinib group. These are descriptive rates among people completing a cycle, outside the randomised subgroup comparison.";
rchop("grade3", ae, "Across induction and maintenance, grade 3 or higher events affected 67% on ibrutinib and rituximab and 71% on R-CHOP.", shared);
br("grade3", ae, "Across induction and maintenance, grade 3 or higher events affected 67% on ibrutinib and rituximab and 69% on bendamustine and rituximab.", shared);

const echelon = report(dlbcl, "dlbcl-echelon3-", { ...THIRD_LINE_PLUS, performanceStatus: ["0-1", "2"] }, {
  intervention: ["brentuximab-vedotin", "lenalidomide", "rituximab"], comparator: ["lenalidomide", "rituximab"], comparatorKind: "placebo",
});
const interim = { immature: "The interim analysis crossed the planned efficacy boundary. The final analysis was still pending." };
const eligibility = "Participants were ineligible for stem cell transplant or CAR T-cell therapy. This comparison cannot rank those treatments.";
echelon("os", os, "Adding brentuximab vedotin to lenalidomide and rituximab improved overall survival at the interim analysis (hazard ratio 0.63).", eligibility, interim);
echelon("os-median", os, "Median survival was 13.8 months with brentuximab vedotin and 8.5 months with placebo on the same backbone.", eligibility, interim);
echelon("pfs", pfs, "Adding brentuximab vedotin prolonged investigator-assessed progression-free survival.",
  "Investigators assessed this secondary outcome. The independent monitoring committee evaluated overall survival.");
echelon("cd30-pfs", pfs, "Investigators described the progression-free survival results as consistent across CD30 expression groups.",
  "The report gives no interaction test establishing that the benefit varies with CD30 expression.", undefined, true);
const exposure = "Treatment lasted longer in the brentuximab group. The raw rates do not adjust for exposure.";
echelon("grade3", ae, "Grade 3 or higher events affected 88% with brentuximab vedotin and 77% with placebo.", exposure);
echelon("serious", ae, "Serious events affected 60% with brentuximab vedotin and 50% with placebo.", exposure);
echelon("fatal", ae, "Treatment-emergent events led to death in 12% with brentuximab vedotin and 8% with placebo.",
  "These deaths include COVID-19 events. Occurrence during the safety reporting period cannot establish drug causation.");
echelon("stop", stop, "Adverse events led 15% on brentuximab vedotin and 9% on placebo to stop treatment altogether.", exposure);
echelon("stop-bv", stop, "Adverse events led 20% to stop brentuximab vedotin and 9% to stop placebo.",
  "Stopping this component could leave the other drugs in place.");

const prima = report(iml, "iml-prima-", flFirst, { intervention: ["rituximab"], comparator: [], comparatorKind: "observation" });
const responders = "Only responders with high tumour burden entered randomisation. The clock starts after induction.";
prima("pfs", pfs, "Among responders to initial immunochemotherapy, maintenance rituximab prolonged progression-free survival compared with observation.", responders);
prima("os", os, "After a median follow-up of nine years, PRIMA found no clear survival difference between rituximab maintenance and observation.",
  "Only a subset consented to extended follow-up. Median survival remained unreached in both groups.", imprecise);
prima("os-10y", os, "Estimated ten-year survival was 80.1% with rituximab maintenance and 79.9% with observation.", responders);
prima("response-pfs", pfs, "The authors reported a progression-free survival benefit with rituximab maintenance after both complete and partial responses to induction.",
  "The authors did not report an interaction test. A consistent pattern cannot establish equal benefit.", undefined, true);
const primaSafety = "The safety analysis excluded people who withdrew before their first maintenance cycle or observation visit.";
prima("grade34", ae, "After induction, grade 3 to 4 events affected 24.4% on rituximab maintenance and 16.9% under observation.", primaSafety);
prima("serious", ae, "Serious events affected 21.2% on rituximab maintenance and 13.4% under observation.", primaSafety);
prima("fatal", ae, "Fatal adverse events occurred in 8 of 501 on maintenance and 3 of 508 under observation.",
  "These counts cover fatal adverse events regardless of cause and exclude other causes of death.");

const planned = report(alliance, "pcnsl-alliance-", cns.alliance.population, cns.alliance);
const before = "The groups had different rates of progression and death during the same induction treatment, before consolidation could have an effect.";
planned("pfs-6m", pfs, "Six months after randomisation, 89% assigned to transplant and 71% assigned to etoposide and cytarabine were alive without progression.", before);
survivalSummary(alliance, "pcnsl-alliance-os-2y", cns.alliance.population, cns.alliance,
  "Two years after randomisation, estimated survival was 87% with planned transplant and 78% with planned etoposide and cytarabine.",
  "pcnsl-alliance-os", "The overall survival comparison was inconclusive. The two-year rates cannot isolate the effect of consolidation.");
planned("induction-fatal", ae, "During common induction, there were 2 fatal events in the planned transplant group and 4 in the planned chemotherapy group.",
  "These deaths preceded consolidation and cannot be attributed to the planned transplant or consolidation chemotherapy.");
const selected = "These rates describe people who started consolidation. Early progression or death excluded some randomised patients.";
planned("febrile", ae, "During consolidation, grade 3 or worse febrile neutropenia affected 53% in each group.", selected);
planned("mucositis", ae, "Grade 3 or worse mouth inflammation affected 37% with transplant and 12% with etoposide and cytarabine.", selected);
planned("anaemia", ae, "Grade 3 or worse anaemia affected 53% with transplant and 76% with etoposide and cytarabine.", selected);

const marginal: Situation = { cancer: "marginal-zone-lymphoma" };
const mzl = report(iml, "iml-augment-mzl-", marginal, arms.augment);
mzl("pfs", pfs, "In marginal zone lymphoma, adding lenalidomide to rituximab showed no clear progression-free survival difference.",
  "The small subgroup had imbalances in baseline risk. The wide interval cannot establish equal efficacy.", imprecise, true);
const histology = "The later survival analysis pooled both lymphomas. The early estimates cannot establish a difference between subgroups without an interaction test.";
survivalSummary(iml, "iml-augment-fl-os-2y", flAugment, arms.augment,
  "In follicular lymphoma, estimated two-year survival was 95% with lenalidomide and rituximab and 86% with placebo and rituximab.",
  "iml-augment-os", histology, "iml-augment-fl-os-early");
survivalSummary(iml, "iml-augment-mzl-os-2y", marginal, arms.augment,
  "In marginal zone lymphoma, estimated two-year survival was 82% with lenalidomide and rituximab and 94% with placebo and rituximab.",
  "iml-augment-os", "The small number of deaths leaves a wide interval. " + histology, "iml-augment-mzl-os-early");

const augment = report(iml, "iml-augment-", flAugment, arms.augment, indolentAugment);
const pooled = {
  cancer: "Safety results combine follicular and marginal zone lymphoma.",
  flSetting: "Both histologies contributed at different relapsed lines.",
  flRituximab: "The trial excluded rituximab resistance across both histologies.",
};
const combined = "The rates pool both histologies and cannot give a follicular lymphoma rate alone.";
augment("grade34", ae, "Across both lymphomas, grade 3 or 4 events affected 69% with lenalidomide and rituximab and 32% with placebo and rituximab.", combined, pooled);
augment("fatal", ae, "Across both lymphomas, fatal events affected 2 of 176 treated with lenalidomide and rituximab and 2 of 180 on placebo and rituximab.", combined, pooled);
augment("serious", ae, "Across both lymphomas, serious events affected 26% with lenalidomide and rituximab and 14% with placebo and rituximab.", combined, pooled);
augment("stop", stop, "Across both lymphomas, adverse events led to discontinuation in 9% with lenalidomide and 5% with placebo, each given with rituximab.",
  "The discontinuation sentence misnames the control. The randomisation section and the safety population identify placebo plus rituximab.", pooled);

const sympatico = report(iml, "iml-sympatico-", mclSympatico, arms.sympatico);
const randomised = "This comparison covers the randomised relapsed or refractory cohort. The separate first-line cohort received open-label treatment.";
sympatico("pod24-pfs", pfs, "After early progression on prior therapy, median progression-free survival was 15.9 months with venetoclax and 11 months with placebo alongside ibrutinib.",
  "The authors reported no statistically clear difference. No interaction test shows that early progression changes the benefit.",
  { subgroup: "The report does not say whether the early progression analysis was planned in advance." }, true);
survivalSummary(iml, "iml-sympatico-os-median", mclSympatico, arms.sympatico,
  "At final analysis, median survival was 44.9 months with ibrutinib and venetoclax and 38.6 months with ibrutinib and placebo.",
  "iml-sympatico-os", "The trial found no clear overall survival advantage. The upper confidence limit for the combination median could not be estimated.");
sympatico("orr", orr, "Overall response was 82% with venetoclax and 74% with placebo alongside ibrutinib, without a statistically clear difference.", randomised);
const treated = {
  statement: "The safety population included only treated patients. Events were collected through 30 days after the last dose.",
  basis: { quote: { label: "SYMPATICO, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13462179/",
    text: "Treatment‐emergent adverse events (TEAEs) were collected during and up to 30\u2009days after the last dose of study treatment", checkedOn: "2026-12-12" } },
};
sympatico("grade3", ae, "Grade 3 or higher events affected 84% with venetoclax and 76% with placebo alongside ibrutinib.", treated);
sympatico("serious", ae, "Serious events affected 66% with venetoclax and 61% with placebo alongside ibrutinib.", treated);
sympatico("stop", stop, "Adverse events led 32% on ibrutinib and venetoclax and 36% on ibrutinib and placebo to stop at least one study drug.",
  "The total includes people stopping only one drug and people stopping both.");
sympatico("reduction", ae, "Adverse events led to dose reduction in 37% on ibrutinib and venetoclax and 22% on ibrutinib and placebo.", treated);
sympatico("fatal", ae, "Adverse events led to death in 16% on ibrutinib and venetoclax and 14% on ibrutinib and placebo.",
  "The table gives cumulative fatal events. The final report recorded no additional grade 5 events after the earlier analysis.");
