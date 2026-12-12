import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as cllArms } from "./cll-treatment/bindings";
import { relapsedVenetoclaxNaive as relapsed, relapsedVenetoclaxNaiveTp53 } from "./cll-treatment/situations";
import { ae, arms, cr, orr, os, pfs } from "./indolent-mantle-lymphoma/bindings";
import { flAxi, flLater, flMosun, indolentAxi } from "./indolent-mantle-lymphoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML retrieved 2026-12-12. SHA-256 of JATS, followed by the cited supplement where used.
// PMC5024033 c61f0c58c2a8548d66dd7d6ecb75f8acb54106065dbe9bb96daa5e1733c2f8e2
// PMC6518882 99c020afa4c70ee9b62a24a3aa71668bb26216fe908d7e0fde4dc02a42a2abfa
//   2018.205096.PHILLIPS_SUPPL.pdf 7f6e207f6d6e8a150326ce5e1d1114cdb6c4476efadfad733e385c6f71a54beb
// PMC12824681 f68b0386455d555b3b2d179a21f71ef90f31f460eed948d02977b67f3d32006b
//   BLOOD_BLD-2024-025525-mmc1.pdf ea548ec1330c9c1d33df63b159db33bba373329f482c7c53ae4e2bce18846b89
// PMC11863491 0015beed6438ba0fcba64bfb04b5e5795a98b78bbaaa8c732078e7d7372c86b2
//   BLOOD_BLD-2024-025454-mmc1.pdf 87bd976148e9e1ca0740d468e2e993df0e1db0e97bcbac3f873555d6d92a7bb7
// PMC11103095 c6b21244caa2835fc92839276e6d685c7b84a681370009bca06215ff94f1cef9
//   BLOOD_BLD-2023-021567-mmc1.pdf e3194ed8b65166db2a396374012dbd81a158ca5c498e2cf4a48ebeea08fb8db5
// PMC12622262 d25545989728388adffc0988dde5443f71e126a44410ced47c162e74173e04fa

const atll: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "atll-mlsg15", trial: "mlsg15-mogamulizumab-atll", n: 54, description: "Randomised population in the published report of first-line therapy for aggressive CCR4-positive disease" },
    { id: "atll-mlsg15-treated", trial: "mlsg15-mogamulizumab-atll", containedIn: "atll-mlsg15", n: 53, description: "Treated and evaluable patients after one withdrawal before chemotherapy alone" },
    { id: "atll-mlsg15-cr-blood", trial: "mlsg15-mogamulizumab-atll", containedIn: "atll-mlsg15-treated", n: 21,
      overlapsWith: ["atll-mlsg15-cr-nodal", "atll-mlsg15-cr-skin"], description: "Blood response assessment, fourteen and seven participants" },
    { id: "atll-mlsg15-cr-nodal", trial: "mlsg15-mogamulizumab-atll", containedIn: "atll-mlsg15-treated", n: 48,
      overlapsWith: ["atll-mlsg15-cr-skin"], description: "Nodal and extranodal response assessment, twenty-six and twenty-two participants" },
    { id: "atll-mlsg15-cr-skin", trial: "mlsg15-mogamulizumab-atll", containedIn: "atll-mlsg15-treated", n: 13, description: "Skin response assessment, eight and five participants" },
    { id: "atll-phillips-orr-blood", trial: "mogamulizumab-atll-0761-009", containedIn: "atll-phillips", n: 57,
      overlapsWith: ["atll-phillips-orr-skin"], description: "Blood compartment, thirty-nine and eighteen participants" },
    { id: "atll-phillips-orr-skin", trial: "mogamulizumab-atll-0761-009", containedIn: "atll-phillips", n: 27, description: "Skin compartment, eighteen and nine participants" },
    { id: "atll-phillips", trial: "mogamulizumab-atll-0761-009", n: 71, description: "All randomised participants with relapsed or refractory disease, also the safety population" },
  ],
};

const cll: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "cll-murano-final-safety", trial: "murano", containedIn: "cll-murano", n: 382,
      description: "Main study safety population, excluding the separate retreatment and crossover columns" },
    // The two assays cut across one another. Subgroup sizes are reported separately by arm.
    ...[
      ["tp53", "TP53 mutation or deletion 17p, 53 and 55 patients"],
      ["intact", "Neither alteration, 104 and 98 patients"],
      ["mutated", "Mutated IGHV, 53 and 51 patients"],
      ["unmutated", "Unmutated IGHV, 123 and 123 patients"],
    ].map(([key, description]) => ({
      id: "cll-murano-final-" + key, trial: "murano", containedIn: "cll-murano", description,
      overlapsWith: ["cll-murano-final-safety", ...(key === "tp53" || key === "intact"
        ? ["cll-murano-final-mutated", "cll-murano-final-unmutated"] : [])],
    })),
  ],
};

const iml: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  // ELARA subgroup denominators come from the efficacy set in Supplemental Figure 1.
  cohorts: [
    { id: "iml-mosun-with-crs", trial: "nct02500407", containedIn: "iml-mosun", n: 40, description: "Cytokine release syndrome during mosunetuzumab therapy" },
    { id: "iml-mosun-without-crs", n: 50, trial: "nct02500407", containedIn: "iml-mosun", description: "No cytokine release syndrome during mosunetuzumab therapy" },
    { id: "iml-elara-no-pod24", n: 33, trial: "elara", containedIn: "iml-elara-efficacy", overlapsWith: ["iml-elara-bulky", "iml-elara-nonbulky", "iml-elara-double", "iml-elara-not-double"], description: "No early progression or primary refractoriness" },
    { id: "iml-elara-nonbulky", n: 32, trial: "elara", containedIn: "iml-elara-efficacy", overlapsWith: ["iml-elara-double", "iml-elara-not-double"], description: "No bulky disease at baseline" },
    { id: "iml-elara-not-double", n: 29, trial: "elara", containedIn: "iml-elara-efficacy", description: "Without double refractory disease" },
    { id: "iml-elara-pod24", n: 61, trial: "elara", containedIn: "iml-elara-efficacy", overlapsWith: ["iml-elara-bulky", "iml-elara-nonbulky", "iml-elara-double", "iml-elara-not-double"], description: "Primary refractoriness or progression within two years of starting initial anti-CD20 treatment" },
    { id: "iml-elara-bulky", n: 62, trial: "elara", containedIn: "iml-elara-efficacy", overlapsWith: ["iml-elara-double", "iml-elara-not-double"], description: "Bulky disease at baseline" },
    { id: "iml-elara-double", n: 65, trial: "elara", containedIn: "iml-elara-efficacy", description: "Double refractory disease at baseline" },
  ],
};

export const wave26HemeLymphoidBackfill: Record<string, SliceAddition> = {
  "t-cell-lymphoma": atll,
  "cll-treatment": cll,
  "indolent-mantle-lymphoma": iml,
};

const stop = "treatment-discontinuation";
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const imprecise = { imprecise: "The interval includes both a lower and a higher hazard with mogamulizumab." };
const postHoc = { analysis: "The authors adjusted for baseline imbalance after seeing the data." };
const subgroup = { subgroup: "The report does not establish prespecification of this subgroup analysis." };

function report(slice: SliceAddition, prefix: string, situation: Situation, contrast: Arms,
  limitation: string, population: ResultBindingInput["population"] = situation) {
  const single = contrast.comparatorKind === "none";
  return (key: string, endpoint: Endpoint, statement: string, limit = limitation, applicability?: Record<string, string>) => {
    const id = prefix + key;
    const safety = endpoint === ae || endpoint === stop;
    slice.bindings.push({ result: id, population, endpoint, ...contrast });
    slice.claims.push({
      id, situation, statement, kind: safety ? "safety" : single ? "rate" : "effect",
      intervention: contrast.intervention, comparator: contrast.comparator, outcome: { endpoint },
      evidence: [{ result: id, direction: "supports", applicability,
        inference: single ? "single-arm" : safety ? "rate-description" : applicability?.subgroup ? "randomized-subgroup" : "randomized-comparison" }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: single ? "The single-arm study has no concurrent control. " + limit : limit,
    });
  };
}

// Preserve the specific cancer rather than widening either population to nodal peripheral T-cell lymphoma.
// The treatments and prose distinguish first-line from relapsed disease, which has no ATLL-specific line axis.
const adultT: Situation = { cancer: "adult-t-cell-leukaemia-lymphoma", performanceStatus: ["0-1", "2"] };
const backbone = { kind: "strategy", id: "mlsg15" } as const;
const induction = report(atll, "atll-mlsg15-", adultT, {
  intervention: ["mogamulizumab", backbone], comparator: [backbone], comparatorKind: "active",
}, "The first-line study counted events after treatment began. One person assigned to chemotherapy alone never started it.");

induction("cr", cr, "In newly diagnosed aggressive disease, complete responses including unconfirmed responses occurred in 52% with mogamulizumab plus chemotherapy and 33% with chemotherapy alone.",
  "This small selection trial counted unconfirmed remissions. The interval for the difference includes no improvement.");
induction("orr", orr, "In the first-line study, 86% responded with added mogamulizumab and 75% with chemotherapy alone.",
  "Independent reviewers assessed responses in treated participants. Response alone cannot establish longer survival.");
induction("pfs", pfs, "From treatment start, median progression-free survival was 8.5 months with added mogamulizumab and 6.3 months with chemotherapy alone.",
  "The first-line trial lacked the statistical power to confirm a difference in progression-free survival.");
induction("os", os, "Neither first-line group had reached median overall survival.",
  "Subsequent transplant and access to mogamulizumab after relapse could affect survival.",
  { immature: "Follow-up was short and the trial was designed around complete response." });
induction("stop", stop, "Seven patients receiving added mogamulizumab and four receiving chemotherapy alone stopped first-line treatment because of adverse events.");

for (const [key, event, added, alone] of [
  ["anaemia", "anaemia", 97, 79], ["platelets", "thrombocytopenia", 90, 71],
  ["lymphopenia", "lymphopenia", 97, 75], ["leucopenia", "leucopenia", 100, 88],
  ["appetite", "decreased appetite", 28, 13], ["infection", "infections and infestations", 34, 29],
  ["lung", "interstitial lung disease", 10, 0], ["rash", "papular rash", 21, 0],
  ["cmv", "cytomegalovirus infection", 7, 0], ["febrile", "febrile neutropenia", 90, 88],
] as const) {
  induction(key, ae, `In first-line treatment, grade 3 or higher ${event} occurred in ${added}% with added mogamulizumab and ${alone}% with chemotherapy alone.`);
}

const relapse = report(atll, "atll-phillips-", adultT, {
  intervention: ["mogamulizumab"], comparator: [{ kind: "strategy", id: "atll-investigator-choice-chemotherapy" }], comparatorKind: "active",
}, "These treatment-related events cover the randomised period in relapsed or refractory disease. Most controls later received mogamulizumab.");
const crossover = "Most patients assigned to chemotherapy crossed over to mogamulizumab. The survival comparison includes that later treatment.";
relapse("confirmed", orr, "In relapsed or refractory disease, independent reviewers confirmed responses in 11% with mogamulizumab and 0% with chemotherapy.",
  "The interval for the difference includes no benefit. Confirmation required a response to persist to the next assessment.");
relapse("best", orr, "Best response rates were 28% with mogamulizumab and 8% with chemotherapy after prior therapy.",
  "Best response counts responses that did not persist long enough for confirmation.");
relapse("pfs-median", pfs, "Median progression-free survival after prior therapy was 0.93 months with mogamulizumab and 0.88 months with chemotherapy.",
  "The groups differed in performance status and response to prior treatment.");
relapse("pfs", pfs, "The unadjusted comparison showed no clear difference in progression-free survival after prior therapy.",
  "The groups differed in important prognostic features despite randomisation.", imprecise);
relapse("pfs-ecog", pfs, "A post hoc adjustment for baseline performance status favoured mogamulizumab for progression-free survival.",
  "Results and the abstract give different lower confidence limits. This sensitivity analysis cannot replace the unadjusted comparison.", postHoc);
relapse("pfs-prior", pfs, "Adjustment for response to the last therapy left the progression-free survival difference uncertain.",
  "This separate sensitivity analysis used response to prior treatment instead of performance status.", { ...postHoc, ...imprecise });
relapse("os", os, "The final analysis showed no clear survival difference between mogamulizumab and chemotherapy after prior treatment.", crossover, imprecise);
relapse("os-median", os, "After prior therapy, median survival was 4.90 months with mogamulizumab and 6.87 months with chemotherapy.", crossover);
relapse("any", ae, "Treatment-related events of any grade occurred in 83% with mogamulizumab and 88% with chemotherapy.");
relapse("severe", ae, "Grade 3 or higher treatment-related events occurred in 32% with mogamulizumab and 29% with chemotherapy.");
relapse("serious", ae, "Serious treatment-related events occurred in 23% with mogamulizumab and 17% with chemotherapy.");
relapse("stop", stop, "Treatment-related events led to stopping therapy in 19% with mogamulizumab and 0% with chemotherapy.");
relapse("platelets", ae, "Grade 3 or higher treatment-related thrombocytopenia occurred in 9% with mogamulizumab and 17% with chemotherapy.");

// Disease compartments overlap. These responses are local to a site, not whole-person responses.
const siteLimit = "One patient could contribute to several sites. These local responses do not establish a difference in treatment effect between sites.";
induction("cr-blood", cr, "In the first-line trial, complete blood responses occurred in 100% with added mogamulizumab and 43% with chemotherapy alone.", siteLimit, subgroup);
induction("cr-nodal", cr, "Complete responses in nodal and extranodal lesions occurred in 92% with added mogamulizumab and 73% with chemotherapy alone.", siteLimit, subgroup);
induction("cr-skin", cr, "Complete skin responses occurred in 50% with added mogamulizumab and 60% with chemotherapy alone.", siteLimit, subgroup);
relapse("orr-blood", orr, "After prior therapy, investigators recorded blood responses in 54% with mogamulizumab and 6% with chemotherapy.", siteLimit, subgroup);
relapse("orr-skin", orr, "After prior therapy, investigators recorded skin responses in 44% with mogamulizumab and 56% with chemotherapy.", siteLimit, subgroup);

const muranoArms: Arms = { ...cllArms.murano, comparatorKind: "active" };
const murano = report(cll, "cll-murano-final-", relapsed, muranoArms,
  "The safety analysis covers the main study only. Treatment duration differed between arms and adverse event collection narrowed after treatment.");
// The decision already uses cll-murano-os for the randomised survival comparison.
// These describe the same cut by its medians and biomarker-specific absolute rates.
const median = "cll-murano-final-os-median";
const hazard = "cll-murano-final-os-hr";
const survival = { ...cllArms.murano, kind: "rate", outcome: { endpoint: os, timeOrigin: "randomization" } } as const;
for (const result of [median, hazard]) {
  cll.bindings.push({ result, population: relapsed, endpoint: os, ...muranoArms });
}
cll.claims.push({
  ...survival, id: median, situation: relapsed,
  statement: "Median survival remained unreached with venetoclax and rituximab and was 87.8 months with bendamustine and rituximab. The hazard ratio was 0.53.",
  evidence: [
    { result: median, direction: "supports", inference: "rate-description" },
    { result: hazard, direction: "supports", inference: "randomized-comparison",
      overlapNote: "The hazard ratio summarises follow-up in the same randomised participants as the medians." },
  ],
});
cll.defeaters.push({
  id: median + "-limit", kind: "undercutting", target: { claim: median }, basis: { claim: "cll-murano-os" }, status: "open",
  statement: "The final analysis used descriptive significance tests and included subsequent treatment, retreatment and crossover.",
});

for (const [key, situation, marker, ven, br] of [
  ["tp53", relapsedVenetoclaxNaiveTp53, "a TP53 mutation or deletion 17p", 50.6, 47],
  ["intact", { ...relapsed, cllTp53Status: ["intact"] }, "neither a TP53 mutation nor deletion 17p", 81.5, 49.9],
  ["mutated", { ...relapsed, cllIghvStatus: ["mutated"] }, "mutated IGHV", 77.2, 54.8],
  ["unmutated", { ...relapsed, cllIghvStatus: ["unmutated"] }, "unmutated IGHV", 67.7, 50.1],
] satisfies [string, Situation, string, number, number][]) {
  const id = "cll-murano-final-os-" + key;
  cll.bindings.push({ result: id, population: situation, endpoint: os, ...muranoArms });
  cll.claims.push({
    ...survival, id, situation,
    statement: `With ${marker}, estimated seven-year survival was ${ven}% with venetoclax and rituximab and ${br}% with bendamustine and rituximab.`,
    evidence: [{ result: id, direction: "supports", inference: "randomized-subgroup", applicability: subgroup }],
  });
  cll.defeaters.push({
    id: id + "-limit", kind: "undercutting", target: { claim: id }, basis: { result: id }, status: "open",
    statement: "These estimates apply to participants with biomarker results. The report gives no interaction test comparing treatment effects across these groups.",
  });
}
for (const [key, event, ven, br] of [
  ["severe", "Grade 3 or 4 events", 77.3, 64.4], ["fatal", "Events with a fatal outcome", 9.3, 9],
  ["serious", "Serious adverse events", 52.1, 44.7], ["related-serious", "Serious treatment-related events", 22.7, 27.1],
  ["stop", "Events leading to withdrawal of any treatment", 19.1, 9.6],
  ["interrupt", "Events leading to dose interruption", 70.1, 40.4], ["reduce", "Events leading to dose reduction", 15.5, 14.9],
] as const) {
  murano(key, key === "stop" ? stop : ae, `${event} affected ${ven}% with venetoclax and rituximab and ${br}% with bendamustine and rituximab.`);
}

const mosun = report(iml, "iml-mosun-update-", flMosun, arms.mosun,
  "Cumulative safety includes events reported before extended follow-up. The authors assessed attribution separately.");
const investigator = "Investigators assessed the updated results in the same expansion cohort as the earlier independent review.";
mosun("orr", orr, "Investigators recorded a response to mosunetuzumab in 77.8% of participants.", investigator);
mosun("pfs", pfs, "Estimated progression-free survival at 36 months was 43.2% with mosunetuzumab.", investigator);
mosun("os", os, "Estimated survival at 36 months was 82.4% with mosunetuzumab.", "Median survival remained unreached at the cutoff.");
mosun("os-median", os, "Median survival remained unreached after a median follow-up of 37.4 months with mosunetuzumab.", "The confidence limits for median survival could not be estimated.");
mosun("crs", ae, "Grade 3 or 4 cytokine release syndrome occurred in 2.2% with mosunetuzumab.");
mosun("severe", ae, "Grade 3 or 4 events affected 70% of people receiving mosunetuzumab.");
mosun("related-severe", ae, "Investigators attributed grade 3 or 4 events to mosunetuzumab in 51.1% of participants.");
mosun("serious", ae, "Serious adverse events occurred in 46.7% with mosunetuzumab.");
mosun("related-serious", ae, "Serious events attributed to mosunetuzumab occurred in 33.3%.");
mosun("fatal", ae, "Grade 5 events occurred in 2.2% with mosunetuzumab. Investigators attributed neither death to the drug.");
mosun("stop", stop, "Adverse events led 4.4% of participants to stop mosunetuzumab.");
mosun("related-stop", stop, "Treatment-related cytokine release syndrome led 2.2% of participants to stop mosunetuzumab.");

const crsLimit = "These groups formed during treatment. The comparison cannot establish whether cytokine release syndrome predicts response.";
const crsNotes = { analysis: "The relationship was exploratory.", subgroup: "The groups were defined by events after treatment began." };
mosun("orr-with-crs", orr, "Among patients who developed cytokine release syndrome, 77.5% responded to mosunetuzumab.", crsLimit, crsNotes);
mosun("orr-without-crs", orr, "Among patients without cytokine release syndrome, 78% responded to mosunetuzumab.", crsLimit, crsNotes);

const elara = report(iml, "iml-elara-update-", flLater, arms.tisa,
  "Safety includes everyone infused. The efficacy analysis required measurable disease at infusion.");
const efficacy = "The efficacy set excludes infused participants without measurable disease at baseline.";
elara("orr", orr, "At extended follow-up, 86.2% of evaluable patients responded to tisagenlecleucel.", efficacy);
elara("pfs", pfs, "Estimated progression-free survival at 24 months after tisagenlecleucel infusion was 57.4%.", efficacy);
elara("os", os, "Estimated survival in the efficacy set at 24 months after tisagenlecleucel infusion was 87.7%.",
  "The abstract and figure agree on the population. The Results paragraph labels the same estimate as applying to complete responders.");
for (const [key, risk, rate] of [
  ["pod24", "primary refractory disease or progression within two years of initial antibody treatment", 82],
  ["no-pod24", "neither primary refractory disease nor early progression", 93.9],
  ["nonbulky", "no bulky disease", 87.5], ["not-double", "no double refractoriness", 89.7],
  ["bulky", "bulky disease", 85.5], ["double", "double refractory disease", 84.6],
] as const) {
  elara("orr-" + key, orr, `Among participants with ${risk}, ${rate}% responded to tisagenlecleucel.`,
    "Risk groups can overlap. Similar response rates across groups cannot establish equal treatment effects.",
    { analysis: "The response analyses were post hoc.", subgroup: "The subgroup was examined after the main analysis." });
}
elara("severe", ae, "Grade 3 or higher events occurred in 81.4% after tisagenlecleucel infusion.");
elara("related-severe", ae, "Treatment-related grade 3 or higher events occurred in 48.5% after tisagenlecleucel infusion.");
elara("serious", ae, "Serious adverse events occurred in 46.4% after tisagenlecleucel infusion.");
elara("related-serious", ae, "Investigators suspected a link to tisagenlecleucel for serious events in 28.9% of participants.");
elara("infection", ae, "Grade 3 or higher infections affected 9.3% after tisagenlecleucel infusion.");
elara("hypogammaglobulinaemia", ae, "Grade 3 or higher hypogammaglobulinaemia occurred in 1% after tisagenlecleucel infusion.");

const pooled = {
  cancer: "The cohort included follicular and marginal zone lymphoma and one case reclassified after enrolment.",
  flSetting: "Eligibility required relapsed or refractory disease after prior lines of treatment across both histologies.",
  flPriorChemoimmunotherapy: "Both groups required prior anti-CD20 therapy and an alkylating agent.",
};
const enrolled = report(iml, "iml-zuma5-update-", flAxi, arms.axi,
  "The pooled estimate includes enrolled patients who never received an infusion. Causes of death do not establish treatment attribution.", indolentAxi);
enrolled("pfs", pfs, "Across the enrolled lymphoma cohort, estimated progression-free survival at 60 months was 50.4%.", undefined, pooled);
enrolled("pfs-median", pfs, "Median progression-free survival was 62.2 months in the enrolled lymphoma cohort.", undefined, pooled);
enrolled("os", os, "Estimated survival at 60 months was 69% in the enrolled lymphoma cohort.", undefined, pooled);
enrolled("nonrelapse", ae, "The study classified 23 deaths in the enrolled cohort as unrelated to relapse.", undefined, pooled);
enrolled("infection", ae, "The study attributed 11 nonrelapse deaths in the enrolled cohort to infection.", undefined, pooled);
enrolled("malignancy", ae, "The study attributed six nonrelapse deaths in the enrolled cohort to second primary cancers.", undefined, pooled);

const fl = report(iml, "iml-zuma5-update-fl-", flAxi, arms.axi,
  "The cumulative incidence analysis treats deaths unrelated to lymphoma or study treatment as competing events.");
const competing = { ...subgroup, analysis: "The authors describe the lymphoma-specific analyses as exploratory and post hoc." };
fl("progression", pfs, "In follicular lymphoma, cumulative incidence of progression or death from lymphoma or treatment was 35.1% at 60 months.", undefined, competing);
fl("mortality", "disease-specific-survival", "In follicular lymphoma, cumulative incidence of death from lymphoma or treatment was 15.6% at 60 months.", undefined, competing);
