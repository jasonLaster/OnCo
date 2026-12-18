import type { ClaimInput, Cohort, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { AFTER_ARPI } from "./metastatic-prostate/situations";
import { OPERABLE } from "./pancreatic-first/situations";
import { FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";

type Comparison = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Evidence = NonNullable<ClaimInput["evidence"]>[number];
type ClaimOptions = {
  kind?: ClaimInput["kind"];
  inference?: Evidence["inference"];
  applicability?: Evidence["applicability"];
  limit?: string;
  contrary?: Evidence | Evidence[];
};

export const wave9hBackfill: Record<string, SliceAddition> = {};

function readout(slice: string, paper: string, population: Situation, comparison: Comparison) {
  const additions = (wave9hBackfill[slice] ??= { claims: [], cohorts: [], bindings: [], defeaters: [] });

  return (endpoint: ResultBindingInput["endpoint"], statement: string, suffixes: string[], options: ClaimOptions = {}) => {
    const results = suffixes.map(suffix => prefix(paper, suffix));
    const id = `${results[0]}-claim`;
    const { comparator, intervention, regimen } = comparison;
    additions.bindings.push(...results.map(result => ({ result, endpoint, population, ...comparison })));
    additions.claims.push({
      id, kind: options.kind ?? "effect", situation: population, intervention, comparator, regimen,
      outcome: { endpoint }, statement,
      evidence: [...results.map((result, index): Evidence => ({
        result, direction: "supports", inference: options.inference ?? (index === 0 ? "randomized-comparison" : "rate-description"),
        applicability: options.applicability ?? {},
        ...(index > 0 && { overlapNote: "A companion result from the same trial report, with participants shared across the estimates." }),
      })), ...(options.contrary ? (Array.isArray(options.contrary) ? options.contrary : [options.contrary]) : [])],
    });
    if (options.limit) additions.defeaters.push({
      id: `${results[0]}-limitation`, kind: "undercutting", status: "residual",
      target: { claim: id }, basis: { result: results[0] }, statement: options.limit,
    });
  };
}

const prefix = (paper: string, suffix: string) => `wave9h-${paper}-${suffix}`;
const cohort = (id: string, trial: string, description: string, n?: number, containedIn?: string): Cohort =>
  ({ id: `wave9h-${id}`, trial, description, n, ...(containedIn && { containedIn: `wave9h-${containedIn}` }) });

const os = "overall-survival";
const pfs = "progression-free-survival";
const efs = "event-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";
const pcr = "pathologic-complete-response";
const safety = { kind: "safety", inference: "rate-description" } as const;
const description = { kind: "rate", inference: "rate-description" } as const;
// The lung vocabulary has no consolidation phase or operability dimension.
// Model the IIIB application and keep the full post-CRT restriction explicit.
const unresectable: Situation = { cancer: "nsclc", clinicalStage: ["III"], lungStage: ["IIIB"] };

// Consolidation and adjuvant therapy can share a drug but are distinct comparisons.
const consolidation = (id: string, regimen: string): Comparison => ({
  intervention: [{ kind: "drug", id, qualifier: regimen }], comparator: [], comparatorKind: "placebo", regimen,
});
const pacificComparison = consolidation("durvalumab", "consolidation-after-concurrent-chemoradiotherapy");
const pacific = readout("nsclc-resected", "pacific", unresectable, pacificComparison);
const pacificLimit = "The long-term estimates come from an exploratory follow-up of patients whose cancer had not progressed after concurrent chemoradiotherapy.";
const pacificNotes = { analysis: pacificLimit };
pacific(os, "In unresectable stage III disease without progression after concurrent chemoradiotherapy, exploratory five-year overall survival in PACIFIC was 42.9% with durvalumab and 33.4% with placebo.",
  ["os-hr", "os-median", "os-5y"], { applicability: pacificNotes, limit: pacificLimit });
pacific(pfs, "In unresectable stage III disease without progression after concurrent chemoradiotherapy, exploratory five-year progression-free survival in PACIFIC was 33.1% with durvalumab and 19.0% with placebo.",
  ["pfs-hr", "pfs-median", "pfs-5y"], { applicability: pacificNotes });

// Keep the earlier PACIFIC cuts bound so the 3-cut supersession chains stay typed without creating standalone
// claims that rest solely on superseded data cuts.
wave9hBackfill["nsclc-resected"].bindings.push(
  { result: prefix("pacific", "pfs-primary"), endpoint: pfs, population: unresectable, ...pacificComparison },
  { result: prefix("pacific", "pfs-intermediate"), endpoint: pfs, population: unresectable, ...pacificComparison },
  { result: prefix("pacific", "os-primary"), endpoint: os, population: unresectable, ...pacificComparison },
);

const laura = readout("nsclc-resected", "laura", { ...unresectable, driverAlteration: ["egfr-sensitizing"] },
  consolidation("osimertinib", "consolidation-after-chemoradiotherapy"));
laura(pfs, "For unresectable stage III EGFR-mutated disease without progression after chemoradiotherapy in LAURA, median progression-free survival was 39.1 months with osimertinib and 5.6 months with placebo.",
  ["pfs-hr", "pfs-median", "pfs-12m"]);
const lauraImmature = "Few of the planned deaths had occurred at the interim analysis. The confidence interval was wide, and the abstract could not establish a survival benefit.";
laura(os, "For unresectable stage III EGFR-mutated disease without progression after chemoradiotherapy, the interim LAURA analysis (20% maturity) did not establish an overall survival benefit with osimertinib versus placebo (36-month overall survival 84% versus 74%; hazard ratio 0.81, 95% CI 0.42 to 1.56, P = 0.53).", ["os-hr", "os-36m"], {
  applicability: { immature: lauraImmature, imprecise: lauraImmature }, limit: lauraImmature,
});
laura(ae, "In LAURA after chemoradiotherapy for unresectable stage III EGFR-mutated disease, grade 3 or higher adverse events (35% versus 12%) and radiation pneumonitis (48% versus 38%) were more frequent with osimertinib than with placebo.",
  ["grade3", "pneumonitis"], safety);

const chemo = { kind: "strategy", id: "platinum-doublet-chemotherapy" } as const;
const cm77t = readout("nsclc-resected", "cm77t", {
  cancer: "nsclc", lungStage: ["II", "IIIA", "IIIB"], phase: ["neoadjuvant"],
}, { intervention: ["nivolumab", chemo], comparator: [chemo], comparatorKind: "active", regimen: "perioperative-nivolumab" });
const cm77tLimit = "The prespecified interim report measured event-free survival. Comparing complete treatment strategies cannot isolate the contribution of the postoperative nivolumab.";
cm77t(efs, "In CheckMate 77T, perioperative nivolumab with preoperative chemotherapy improved event-free survival compared with preoperative chemotherapy and placebo.",
  ["efs-hr", "efs-18m"], { applicability: { immature: cm77tLimit }, limit: cm77tLimit });
cm77t(pcr, "CheckMate 77T reported more pathological complete responses with perioperative nivolumab.",
  ["pcr-or", "pcr-rate"], description);
cm77t("major-pathologic-response", "CheckMate 77T reported more major pathological responses with perioperative nivolumab.",
  ["mpr-or", "mpr-rate"], description);
cm77t(ae, "Severe treatment-related adverse events were more frequent with perioperative nivolumab than with placebo in CheckMate 77T.",
  ["grade3"], safety);

const egfrAdvanced: Situation = { cancer: "nsclc", phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] };
const flaura = readout("metastatic-nsclc", "flaura2", egfrAdvanced, {
  intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"], comparator: [], comparatorKind: "none",
  regimen: "flaura2-combination-arm-by-exposure-period",
});
const flauraLimit = "The analysis was post hoc and described patients by the treatment periods they actually reached, with different exposure and follow-up in each period. It cannot estimate a randomized difference between periods.";
flaura(ae, "In the FLAURA2 combination arm, new severe treatment-related adverse events were reported most often during induction chemotherapy.",
  ["induction-grade3", "maintenance-grade3", "osimertinib-only-grade3", "induction-any", "maintenance-any", "osimertinib-only-any"],
  { ...safety, applicability: { analysis: flauraLimit }, limit: flauraLimit });
flaura(ae, "Renal adverse events were reported more often during pemetrexed maintenance than during induction in the FLAURA2 combination arm.",
  ["maintenance-renal", "induction-renal"], { ...safety, applicability: { analysis: flauraLimit } });

const wildType: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"] };
const triplet: Comparison = { intervention: ["durvalumab", "tremelimumab", chemo], comparator: [chemo], comparatorKind: "active" };
const doublet: Comparison = { ...triplet, intervention: ["durvalumab", chemo] };
const poseidon = readout("metastatic-nsclc", "poseidon", wildType, triplet);
const histologyLimit = "The abstract reports separate estimates by histology and gives no interaction test showing that benefit differs by histology.";
const squamousUncertainty: Evidence = {
  result: prefix("poseidon", "squamous-os"), direction: "disputes", inference: "randomized-subgroup",
  applicability: {
    subgroup: histologyLimit, imprecise: "The interval for squamous disease includes no effect.",
  },
  overlapNote: "A histology subgroup in the same trial. The five-year report did not restrict this estimate to the blood-evaluable population.",
};
const tmbLimit = "Tumor mutational burden strata were measured. The abstract reports descriptive differences and gives no interaction test that establishes a threshold for choosing treatment.";
const poseidonTissueUncertainties: Evidence[] = [
  "p71-p-triplet-tissue", "p71-p-triplet-tissue-10-low", "p71-p-triplet-tissue-13-low", "p71-p-triplet-tissue-16-low",
].map(result => ({
  result, direction: "disputes" as const, inference: "randomized-subgroup" as const,
  applicability: {
    subgroup: tmbLimit, imprecise: "The tissue mutational burden subgroup interval includes no effect.",
  },
  overlapNote: "A tissue mutational burden subgroup in POSEIDON whose confidence interval crosses or touches 1.0.",
}));
const poseidonContrary: Evidence[] = [squamousUncertainty, ...poseidonTissueUncertainties];
poseidon(os, "In POSEIDON, the overall survival benefit from adding durvalumab and tremelimumab to chemotherapy persisted at the five-year follow-up.",
  ["triplet-os-hr", "triplet-os-5y"], { contrary: poseidonContrary });
poseidon(os, "In POSEIDON, the survival effect estimate for adding both immunotherapy drugs was larger in nonsquamous than squamous cancers.",
  ["histology-os"], { ...description, limit: histologyLimit });
for (const [histology, suffix, label] of [
  ["non-squamous", "nonsquamous-os", "nonsquamous"],
  ["squamous", "squamous-os", "squamous"],
] as const) {
  const byHistology = readout("metastatic-nsclc", "poseidon", { ...wildType, nsclcHistology: [histology] }, triplet);
  byHistology(os, `The POSEIDON five-year report gave a separate overall survival estimate for ${label} tumors.`, [suffix], { ...description, applicability: { subgroup: histologyLimit } });
}
const poseidonDoublet = readout("metastatic-nsclc", "poseidon", wildType, doublet);
poseidonDoublet(os, "The POSEIDON five-year estimate for adding durvalumab alone to chemotherapy was less conclusive.",
  ["doublet-os-hr", "doublet-os-5y"], { ...description });

const tmbTriplet = readout("metastatic-nsclc", "poseidon-tmb", wildType, triplet);
const tmbDoublet = readout("metastatic-nsclc", "poseidon-tmb", wildType, doublet);
// This is the randomized comparison within the blood-evaluable population,
// distinct from both the five-year ITT estimate and a test of interaction.
const bloodLimit = "Only participants with evaluable blood tumour mutational burden contributed. This comparison cannot establish a predictive threshold.";
tmbTriplet(os, "Among POSEIDON participants with evaluable blood tumour mutational burden, the overall survival hazard ratio for tremelimumab and durvalumab with chemotherapy versus chemotherapy alone was 0.73 (95% CI 0.61 to 0.89).",
  ["blood-evaluable-os"], { applicability: { subgroup: bloodLimit }, limit: bloodLimit, contrary: poseidonContrary });
tmbTriplet(os, "The POSEIDON biomarker analysis described a larger apparent survival benefit with dual immunotherapy plus chemotherapy in tumors with higher mutational burden.",
  ["triplet-os"], { ...description, applicability: { analysis: tmbLimit }, limit: tmbLimit });
tmbDoublet(os, "The POSEIDON biomarker analysis described similar survival-effect estimates across mutational-burden strata when durvalumab alone was added to chemotherapy.",
  ["doublet-os"], { ...description, applicability: { analysis: tmbLimit } });

const stellar = readout("rectal-neoadjuvant", "stellar", {
  cancer: "colorectal", primarySite: ["rectum"], clinicalStage: ["II", "III"], phase: ["neoadjuvant"],
}, {
  intervention: ["capox", { kind: "radiotherapy", id: "short-course-pelvic-radiotherapy" }],
  comparator: ["capecitabine", "capox", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
  comparatorKind: "active", regimen: "short-course-rt-and-capox-vs-long-course-crt-with-postoperative-capox",
});
stellar(dfs, "In STELLAR, short-course radiation followed by chemotherapy met the prespecified noninferiority criterion for disease-free survival against long-course chemoradiotherapy.",
  ["dfs-hr", "dfs-3y"], { limit: "The primary test addressed noninferiority to a prespecified margin. The groups also received different schedules of postoperative chemotherapy." });
stellar(os, "Three-year overall survival favored short-course radiotherapy followed by chemotherapy in STELLAR.",
  ["os-3y"], { ...description, limit: "Overall survival was a secondary outcome. The trial was designed to test noninferiority for disease-free survival." });
stellar(ae, "Severe acute toxicities before surgery occurred more often with the short-course strategy in STELLAR.",
  ["acute-grade3"], safety);
stellar(dfs, "STELLAR reported similar disease-free survival effects across the prognostic factors examined.",
  ["dfs-prognostic"], { ...description, limit: "The abstract gives no interaction test for the prognostic factors it describes." });
stellar(os, "STELLAR reported similar overall survival effects across the prognostic factors examined.",
  ["os-prognostic"], description);

const preopanc = readout("pancreatic-first", "preopanc2", { ...OPERABLE, performanceStatus: ["0-1"] }, {
  intervention: ["folfirinox"], comparator: ["gemcitabine", { kind: "radiotherapy", id: "hypofractionated-radiotherapy" }],
  comparatorKind: "active", regimen: "neoadjuvant-folfirinox-vs-gemcitabine-crt-with-adjuvant-gemcitabine",
});
preopanc(os, "PREOPANC-2 did not show an overall survival improvement with neoadjuvant FOLFIRINOX over gemcitabine-based chemoradiotherapy followed by postoperative gemcitabine.",
  ["os-hr", "os-median"], { applicability: { imprecise: "The confidence interval spans benefit and harm." }, limit: "The survival interval includes both a benefit and a small disadvantage. The trial compared whole perioperative strategies with different postoperative treatment." });
preopanc(ae, "PREOPANC-2 reported severe, serious and fatal adverse events with both perioperative strategies.",
  ["grade3", "serious-ae", "neutropenia", "diarrhoea", "leukopenia", "treatment-deaths"], safety);

const splash = readout("metastatic-prostate", "splash", { ...AFTER_ARPI, psmaPet: ["positive"] }, {
  intervention: [{ kind: "strategy", id: "lutetium-177-pnt2002-radioligand-therapy" }], comparator: [], comparatorKind: "none",
});
const leadInLimit = "This small, nonrandomized lead-in had no comparator. It describes outcomes on the radioligand in selected patients who had yet to receive chemotherapy for metastatic castration-resistant disease.";
splash("radiographic-progression-free-survival", "The SPLASH lead-in reported a median radiographic progression-free survival of 11.5 months on lutetium PNT2002.",
  ["rpfs-median"], { ...description, inference: "single-arm", limit: leadInLimit });
splash("psa-response", "In the SPLASH lead-in, some participants had at least a 50% fall in prostate-specific antigen.",
  ["psa50"], { ...description, inference: "single-arm" });
splash("objective-response", "The SPLASH lead-in reported confirmed responses in half of the patients with evaluable disease.",
  ["orr"], { ...description, inference: "single-arm" });
splash(ae, "Dry mouth, fatigue, nausea and anemia were among the treatment-related adverse events reported in the SPLASH lead-in.",
  ["dry-mouth", "fatigue", "nausea", "anaemia"], safety);

const cosmic = readout("rcc-treatment", "cosmic313", FIRST_LINE_INTERMEDIATE_POOR, {
  intervention: ["cabozantinib", "nivolumab", "ipilimumab"], comparator: ["nivolumab", "ipilimumab"], comparatorKind: "active",
});
cosmic(pfs, "In its primary progression analysis, COSMIC-313 found that adding cabozantinib to nivolumab and ipilimumab extended progression-free survival.",
  ["pfs-hr", "pfs-12m"], { limit: "The primary progression analysis included only the first patients randomized. Overall survival follow-up was ongoing in the primary report." });
cosmic("objective-response", "Tumor responses were more frequent with the cabozantinib combination in the primary COSMIC-313 progression cohort.",
  ["response"], description);
cosmic(ae, "Severe adverse events were more frequent with cabozantinib plus nivolumab and ipilimumab in COSMIC-313.",
  ["grade3"], safety);

const cystectomy = { kind: "procedure", id: "radical-cystectomy" } as const;
const ev303 = readout("urothelial-treatment", "ev303", {
  cancer: "muscle-invasive-bladder-cancer", phase: ["neoadjuvant"],
}, {
  intervention: ["enfortumab-vedotin", "pembrolizumab", cystectomy], comparator: [cystectomy],
  comparatorKind: "active", regimen: "perioperative-enfortumab-pembrolizumab-and-cystectomy",
});
ev303(efs, "Perioperative enfortumab vedotin and pembrolizumab improved event-free survival over surgery alone in KEYNOTE-905 participants who could not take cisplatin or declined it.",
  ["efs-hr", "efs-2y"], { limit: "Participants were ineligible for cisplatin or declined it. The control was surgery alone and the trial was open label." });
ev303(os, "In KEYNOTE-905 participants who could not take cisplatin or declined it, overall survival was longer with enfortumab vedotin and pembrolizumab around surgery than with surgery alone.",
  ["os-hr", "os-2y"]);
ev303(pcr, "KEYNOTE-905 found a higher pathological complete response rate with perioperative enfortumab vedotin and pembrolizumab.",
  ["pcr"], description);
ev303(ae, "KEYNOTE-905 reported more severe adverse events with perioperative enfortumab vedotin and pembrolizumab than with surgery alone.",
  ["grade3", "grade3-drug"], safety);

wave9hBackfill["nsclc-resected"].cohorts.push(
  cohort("pacific-itt", "pacific", "PACIFIC patients randomized after concurrent chemoradiotherapy without progression", 713),
  cohort("laura-itt", "laura", "LAURA randomized population after chemoradiotherapy", 216),
  cohort("laura-safety", "laura", "LAURA safety population", undefined, "laura-itt"),
  cohort("cm77t-itt", "nct04025879", "CheckMate 77T randomized population", 461),
  cohort("cm77t-safety", "nct04025879", "CheckMate 77T safety population", undefined, "cm77t-itt"),
);
wave9hBackfill["metastatic-nsclc"].cohorts.push(
  { ...cohort("flaura2-combination", "flaura2", "FLAURA2 combination arm, parent for the exposure periods"), containedIn: "flaura2-itt" },
  cohort("flaura2-induction", "flaura2", "FLAURA2 patients exposed to platinum-pemetrexed induction", 276, "flaura2-combination"),
  cohort("flaura2-maintenance", "flaura2", "FLAURA2 patients exposed to maintenance pemetrexed with osimertinib", 201, "flaura2-combination"),
  cohort("flaura2-osimertinib-only", "flaura2", "FLAURA2 combination-arm patients who reached the osimertinib-only period", 206, "flaura2-combination"),
  cohort("poseidon-itt", "nct03164616", "POSEIDON randomized population", 1013),
  cohort("poseidon-tmb-evaluable", "nct03164616", "POSEIDON patients with an evaluable blood or tissue mutational burden measurement", undefined, "poseidon-itt"),
  cohort("poseidon-blood-evaluable", "nct03164616", "POSEIDON participants with evaluable blood tumour mutational burden", 784, "poseidon-tmb-evaluable"),
  cohort("poseidon-nonsquamous", "nct03164616", "POSEIDON nonsquamous subgroup", undefined, "poseidon-itt"),
  cohort("poseidon-squamous", "nct03164616", "POSEIDON squamous subgroup", undefined, "poseidon-itt"),
);
wave9hBackfill["rectal-neoadjuvant"].cohorts.push(
  cohort("stellar-itt", "stellar-rectal", "STELLAR randomized population with distal or mid-rectal tumors", 599),
  cohort("stellar-safety", "stellar-rectal", "STELLAR participants who received protocol treatment", 591, "stellar-itt"),
);
wave9hBackfill["pancreatic-first"].cohorts.push(
  cohort("preopanc2-randomized", "preopanc-2", "PREOPANC-2 patients randomized with resectable or borderline resectable disease", 375),
  cohort("preopanc2-mitt", "preopanc-2", "PREOPANC-2 modified intention-to-treat population", 369, "preopanc2-randomized"),
  cohort("preopanc2-safety", "preopanc-2", "PREOPANC-2 safety population, with arm counts in the abstract", 351, "preopanc2-randomized"),
);
wave9hBackfill["metastatic-prostate"].cohorts.push(
  cohort("splash-lead-in", "splash", "SPLASH nonrandomized dose and safety lead-in", 27),
  cohort("splash-psa", "splash", "SPLASH lead-in participants evaluable for PSA response", 26, "splash-lead-in"),
  cohort("splash-measurable", "splash", "SPLASH lead-in participants with disease evaluable for response", 10, "splash-lead-in"),
);
wave9hBackfill["rcc-treatment"].cohorts.push(
  cohort("cosmic313-itt", "cosmic-313", "COSMIC-313 randomized population", 855),
  cohort("cosmic313-pfs", "cosmic-313", "COSMIC-313 prespecified progression analysis population", 550, "cosmic313-itt"),
  cohort("cosmic313-safety", "cosmic-313", "COSMIC-313 safety population", undefined, "cosmic313-itt"),
);
wave9hBackfill["urothelial-treatment"].cohorts.push(
  cohort("ev303-itt", "ev-303", "KEYNOTE-905 randomized surgery and combination-plus-surgery population", 344),
  cohort("ev303-safety", "ev-303", "KEYNOTE-905 safety population", undefined, "ev303-itt"),
);
