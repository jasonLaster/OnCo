import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { cancer as trophoblastic } from "./gtn-treatment/situations";
import { jakarta2 } from "./mpn-treatment/situations";

// SHA-256 of the NCBI PMC EFetch XML, before extracting the body and table cells.
// PMC7527156  2b81acf0fe9dd7063020c31b91c19adf9c206f647ba4ffe440a73c2cd23f8eba
// PMC7530821  abc91cf16905de98193e7428c6e213d31a139be42d6889d051d066a3e92e906b
// PMC7499607  b76fd255bc1332c3393d15cced3593258b8a323d9cef3de4588bcf1e128feec8
// PMC7317815  699912421d34ef7270d0a3387ae8a93eb9d520e8cd3fc347d3243187c39abd59

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const gynae = slice([
  { id: "p26-portec-classified", trial: "portec-3", n: 410, containedIn: "ft25-portec-eligible", description: "PORTEC-3 participants with successfully classified tumours" },
  { id: "p26-portec-p53", trial: "portec-3", n: 93, containedIn: "p26-portec-classified", description: "Abnormal p53" },
  { id: "p26-portec-pole", trial: "portec-3", n: 51, containedIn: "p26-portec-classified", description: "POLE mutation" },
  { id: "p26-portec-mmrd", trial: "portec-3", n: 137, containedIn: "p26-portec-classified", description: "Deficient mismatch repair" },
  { id: "p26-portec-nsmp", trial: "portec-3", n: 129, containedIn: "p26-portec-classified", description: "No specific molecular profile" },
  { id: "p26-garnet-treated", trial: "garnet", n: 104, description: "GARNET, everyone treated in the mismatch repair-deficient endometrial cohort" },
  { id: "p26-garnet-efficacy", trial: "garnet", n: 71, containedIn: "p26-garnet-treated", description: "Measurable disease on central review and at least six months of potential follow-up" },
  { id: "p26-garnet-responders", trial: "garnet", n: 30, containedIn: "p26-garnet-efficacy", description: "Confirmed responders on central review" },
  { id: "p26-garnet-i", trial: "garnet", n: 50, containedIn: "p26-garnet-efficacy", description: "Type I endometrial cancer" },
  { id: "p26-garnet-ii", trial: "garnet", n: 21, containedIn: "p26-garnet-efficacy", description: "Type II endometrial cancer" },
]);
const gtn = slice([]); // The original TROPHIMMUN cohort covers both efficacy and safety.
const mpn = slice([
  { id: "p26-jakarta-strict", trial: "jakarta2", n: 79, containedIn: "mpn-jakarta2-itt", description: "Met stricter criteria for prior ruxolitinib failure" },
  { id: "p26-jakarta-sensitivity", trial: "jakarta2", n: 66, containedIn: "p26-jakarta-strict", description: "Reached cycle six or discontinued earlier for reasons other than study closure" },
  { id: "p26-jakarta-strict-symptoms", trial: "jakarta2", n: 74, containedIn: "p26-jakarta-strict", description: "Stricter criteria and evaluable symptom scores" },
  { id: "p26-jakarta-sensitivity-symptoms", trial: "jakarta2", n: 62, containedIn: "p26-jakarta-sensitivity", overlapsWith: ["p26-jakarta-strict-symptoms"], description: "Sensitivity analysis with evaluable symptom scores" },
  { id: "p26-jakarta-low", trial: "jakarta2", n: 33, containedIn: "mpn-jakarta2-itt", description: "Baseline platelet count from 50 to below 100 × 10⁹/L" },
  { id: "p26-jakarta-high", trial: "jakarta2", n: 64, containedIn: "mpn-jakarta2-itt", description: "Baseline platelet count of at least 100 × 10⁹/L" },
  { id: "p26-jakarta-low-symptoms", trial: "jakarta2", containedIn: "p26-jakarta-low", description: "Lower platelet group with evaluable symptom scores" },
  { id: "p26-jakarta-high-symptoms", trial: "jakarta2", containedIn: "p26-jakarta-high", description: "Higher platelet group with evaluable symptom scores" },
]);

type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Reading = "subgroup" | "imprecise" | "post-hoc" | "post-hoc-subgroup" | "interim" | "platelets";
function report(data: SliceAddition, population: Situation, treatment: Treatment) {
  const { intervention, comparator, comparatorKind, regimen, assay } = treatment;
  const single = comparatorKind === "none";
  return (result: string, endpoint: Endpoint, statement: string, limit: string, reading?: Reading) => {
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const id = result + "-claim";
    const applicability = {
      ...(reading === "interim" && { immature: "This was an interim analysis with continuing follow-up." }),
      ...(reading?.startsWith("post-hoc") && { analysis: "This later analysis cannot confirm a treatment effect." }),
      ...((reading === "subgroup" || reading === "imprecise" || reading === "platelets" || reading === "post-hoc-subgroup") &&
        { subgroup: "This estimate is specific to a subgroup. Prespecification of this comparison is not established." }),
      ...(reading === "imprecise" && { imprecise: "The reported confidence interval includes a hazard ratio of one." }),
    };
    data.bindings.push({ result, population, endpoint, ...treatment });
    data.claims.push({
      id, statement, situation: population, intervention, comparator, regimen, assay,
      kind: safety ? "safety" : single ? "rate" : "effect", outcome: { endpoint },
      evidence: [{ result, direction: "supports", inference: single ? "single-arm" : "randomized-subgroup", applicability }],
    });
    data.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual", statement: limit,
    });
  };
}

const pelvic = { kind: "radiotherapy", id: "pelvic-radiotherapy" } as const;
const portec = report(gynae, { cancer: "endometrial", phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["I", "II", "III"] }, {
  intervention: [pelvic, "cisplatin", "carboplatin", "paclitaxel"], comparator: [pelvic], comparatorKind: "active",
  regimen: "Pelvic radiotherapy with cisplatin followed by carboplatin and paclitaxel versus pelvic radiotherapy alone",
});
const garnet = report(gynae, { cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"], mismatchRepair: ["deficient"] }, {
  intervention: ["dostarlimab"], comparatorKind: "none", assay: "Local immunohistochemistry for mismatch repair deficiency",
  regimen: "Dostarlimab after progression on or after platinum chemotherapy",
});
const troph = report(gtn, { cancer: trophoblastic }, {
  intervention: ["avelumab"], comparatorKind: "none", regimen: "Avelumab after resistance to single-agent chemotherapy",
});
const fedratinib = { intervention: ["fedratinib"], comparatorKind: "none" } satisfies Treatment;
const jakarta = report(mpn, jakarta2, fedratinib);
const jakartaLow = report(mpn, { ...jakarta2, mfPlatelets: ["50-to-99"] }, fedratinib);
const jakartaHigh = report(mpn, { ...jakarta2, mfPlatelets: ["100-or-more"] }, fedratinib);

const interactionLimit = "The analysis included only tumours with successful molecular testing. An inconclusive interaction test cannot establish equal benefit across groups.";
const subgroupLimit = "The treatment interaction across molecular groups was inconclusive. This estimate cannot show that this group benefits more or less than another.";
const rareRelapse = "Only one patient had a recurrence. The treatment interaction across molecular groups was inconclusive. This estimate cannot show that this group benefits more or less than another.";
const responseLimit = "GARNET had no control arm. The interim efficacy analysis required measurable disease and enough time for follow-up, so the response rate cannot establish a survival benefit.";
const histologyLimit = "There was no control arm. This small post hoc subgroup cannot establish how histology changes the treatment effect.";
const survivalLimit = "GARNET had no control group. Follow-up was still short at this interim analysis, so the survival estimate may change.";
const durationLimit = "GARNET had no control group. Duration was measured only in responders, so it cannot tell a person starting treatment how likely a lasting response is.";
const dostarlimabSafety = "GARNET had no control arm. Safety included all treated patients, and the study cannot compare this risk with another therapy.";
const hcgLimit = "Without a control group, TROPHIMMUN cannot compare avelumab with switching chemotherapy. Normalisation of hCG alone cannot establish a survival benefit.";
const resistanceLimit = "TROPHIMMUN had no control group. This endpoint tracked resistance to avelumab and cannot show that patients lived longer.";
const avelumabSafety = "TROPHIMMUN had no control arm. With so few participants, the frequency of this event is uncertain and uncommon harms could be missed.";
const spleenLimit = "JAKARTA2 had no control arm. The reanalysis used overlapping groups and counted missing scans as nonresponse. Spleen shrinkage alone cannot establish a survival benefit.";
const symptomLimit = "There was no control arm. The symptom analysis required a baseline and a later symptom score, which may exclude people who stopped treatment early.";
const plateletLimit = "Without a control group, differences between platelet groups cannot establish how the starting platelet count changes the effect of fedratinib.";
const fedratinibSafety = "There was no control group. Myelofibrosis itself can cause serious illness, and early trial closure limited observation of later harms.";

portec("p26-portec-rfs-interaction", "recurrence-free-survival",
  "In PORTEC-3, the test for differences in the effect of chemotherapy on recurrence-free survival across molecular groups was inconclusive (P = 0.072).", interactionLimit);
portec("p26-portec-p53-rfs-5y", "recurrence-free-survival",
  "In PORTEC-3 patients with p53-abnormal tumours, five-year recurrence-free survival was 58.6% with chemoradiotherapy and 36.2% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-p53-rfs-hr", "recurrence-free-survival",
  "For p53-abnormal tumours in PORTEC-3, the hazard ratio for relapse or death with chemoradiotherapy versus radiotherapy alone was 0.52 (95% CI 0.3 to 0.91).", subgroupLimit, "subgroup");
portec("p26-portec-pole-rfs-5y", "recurrence-free-survival",
  "In PORTEC-3 patients with POLE-mutated tumours, five-year recurrence-free survival was 100% with chemoradiotherapy and 96.6% with radiotherapy alone.", rareRelapse, "subgroup");
portec("p26-portec-mmrd-rfs-5y", "recurrence-free-survival",
  "In PORTEC-3 patients with mismatch repair-deficient tumours, five-year recurrence-free survival was 68% with chemoradiotherapy and 75.5% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-mmrd-rfs-hr", "recurrence-free-survival",
  "For mismatch repair-deficient tumours in PORTEC-3, the hazard ratio for relapse or death with chemoradiotherapy versus radiotherapy alone was 1.29 (95% CI 0.68 to 2.45).", subgroupLimit, "imprecise");
portec("p26-portec-nsmp-rfs-5y", "recurrence-free-survival",
  "In PORTEC-3 patients with tumours without a specific molecular profile, five-year recurrence-free survival was 79.7% with chemoradiotherapy and 67.7% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-nsmp-rfs-hr", "recurrence-free-survival",
  "For tumours without a specific molecular profile in PORTEC-3, the hazard ratio for relapse or death with chemoradiotherapy versus radiotherapy alone was 0.68 (95% CI 0.36 to 1.3).", subgroupLimit, "imprecise");
portec("p26-portec-os-interaction", "overall-survival",
  "In PORTEC-3, the test for differences in the effect of chemotherapy on overall survival across molecular groups was inconclusive (P = 0.113).", interactionLimit);
portec("p26-portec-p53-os-5y", "overall-survival",
  "In PORTEC-3 patients with p53-abnormal tumours, five-year overall survival was 64.9% with chemoradiotherapy and 41.8% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-p53-os-hr", "overall-survival",
  "For p53-abnormal tumours in PORTEC-3, the hazard ratio for death with chemoradiotherapy versus radiotherapy alone was 0.55 (95% CI 0.3 to 1).", subgroupLimit, "imprecise");
portec("p26-portec-pole-os-5y", "overall-survival",
  "In PORTEC-3 patients with POLE-mutated tumours, five-year overall survival was 100% with chemoradiotherapy and 96.6% with radiotherapy alone.", rareRelapse, "subgroup");
portec("p26-portec-mmrd-os-5y", "overall-survival",
  "In PORTEC-3 patients with mismatch repair-deficient tumours, five-year overall survival was 78.6% with chemoradiotherapy and 84% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-mmrd-os-hr", "overall-survival",
  "For mismatch repair-deficient tumours in PORTEC-3, the hazard ratio for death with chemoradiotherapy versus radiotherapy alone was 1.33 (95% CI 0.64 to 2.75).", subgroupLimit, "imprecise");
portec("p26-portec-nsmp-os-5y", "overall-survival",
  "In PORTEC-3 patients with tumours without a specific molecular profile, five-year overall survival was 89.3% with chemoradiotherapy and 87.6% with radiotherapy alone.", subgroupLimit, "subgroup");
portec("p26-portec-nsmp-os-hr", "overall-survival",
  "For tumours without a specific molecular profile in PORTEC-3, the hazard ratio for death with chemoradiotherapy versus radiotherapy alone was 0.68 (95% CI 0.26 to 1.77).", subgroupLimit, "imprecise");

garnet("p26-garnet-orr", "objective-response",
  "In the GARNET interim analysis, 30 of 71 patients (42.3%) had a confirmed response to dostarlimab.", responseLimit);
garnet("p26-garnet-cr", "complete-response",
  "In GARNET, 9 of 71 patients (12.7%) had a complete response to dostarlimab.", responseLimit, "interim");
garnet("p26-garnet-pr", "objective-response",
  "In GARNET, 21 of 71 patients (29.6%) had a partial response to dostarlimab.", responseLimit, "interim");
garnet("p26-garnet-control", "objective-response",
  "In GARNET, 41 of 71 patients (57.7%) had disease control on central review.", responseLimit);
garnet("p26-garnet-orr-i", "objective-response",
  "In GARNET, 20 of 50 patients with type I endometrial cancer (40%) responded to dostarlimab.", histologyLimit, "post-hoc-subgroup");
garnet("p26-garnet-orr-ii", "objective-response",
  "In GARNET, 10 of 21 patients with type II endometrial cancer (47.6%) responded to dostarlimab.", histologyLimit, "post-hoc-subgroup");
garnet("p26-garnet-pfs", "progression-free-survival",
  "Median progression-free survival with dostarlimab was 8.1 months by central review in GARNET.", survivalLimit);
garnet("p26-garnet-os", "overall-survival",
  "Median overall survival had not been reached at the GARNET interim analysis.", survivalLimit);
garnet("p26-garnet-os-12m", "overall-survival",
  "Estimated survival 12 months after starting dostarlimab was 72.7% in GARNET.", survivalLimit);
garnet("p26-garnet-dor-median", "objective-response",
  "Among GARNET responders, median duration of response had not been reached after a median follow-up of 11.2 months.", durationLimit);
garnet("p26-garnet-dor-6m", "objective-response",
  "Among patients who responded to dostarlimab in GARNET, an estimated 96.4% remained in response at 6 months.", durationLimit);
garnet("p26-garnet-dor-12m", "objective-response",
  "Among patients who responded to dostarlimab in GARNET, an estimated 76.8% remained in response at 12 months.", durationLimit);
garnet("p26-garnet-severe", "adverse-event",
  "In GARNET, 12 of 104 patients (11.5%) had a treatment-related event of grade 3 or higher.", dostarlimabSafety);
garnet("p26-garnet-anaemia", "adverse-event",
  "In GARNET, 3 of 104 patients (2.9%) had treatment-related anaemia of grade 3 or higher.", dostarlimabSafety);
garnet("p26-garnet-serious", "adverse-event",
  "In GARNET, 10 of 104 patients (9.6%) had a serious treatment-related event.", dostarlimabSafety);
garnet("p26-garnet-colitis", "adverse-event",
  "In GARNET, 2 of 104 patients (1.9%) had serious treatment-related colitis.", dostarlimabSafety);
garnet("p26-garnet-stop", "treatment-discontinuation",
  "In GARNET, 2 of 104 patients (1.9%) stopped because of treatment-related liver enzyme elevations.", dostarlimabSafety);
garnet("p26-garnet-immune", "adverse-event",
  "In GARNET, 24 of 104 patients (23.1%) had a treatment-related immune adverse event.", dostarlimabSafety);
garnet("p26-garnet-immune-severe", "adverse-event",
  "In GARNET, 8 of 104 patients (7.7%) had a treatment-related immune event of grade 3 or higher.", dostarlimabSafety);

troph("p26-troph-during", "hcg-normalisation",
  "In TROPHIMMUN, hCG returned to normal during avelumab treatment in 7 of 15 patients (46.7%).", hcgLimit);
troph("p26-troph-after", "hcg-normalisation",
  "In TROPHIMMUN, 1 of 15 patients (6.7%) first had normal hCG after stopping avelumab.", hcgLimit);
troph("p26-troph-resistance-median", "event-free-survival",
  "In TROPHIMMUN, the median time from enrolment to avelumab resistance was not reached.", resistanceLimit);
troph("p26-troph-resistance-4m", "event-free-survival",
  "In TROPHIMMUN, an estimated 73.3% of patients remained free of avelumab resistance at four months.", resistanceLimit);
troph("p26-troph-trae", "adverse-event",
  "In TROPHIMMUN, 14 of 15 patients (93.3%) had treatment-related events, all grade 1 or 2.", avelumabSafety);
troph("p26-troph-fatigue", "adverse-event",
  "In TROPHIMMUN, 5 of 15 patients (33.3%) experienced treatment-related fatigue.", avelumabSafety);
troph("p26-troph-nausea", "adverse-event",
  "In TROPHIMMUN, 5 of 15 patients (33.3%) experienced treatment-related nausea or vomiting.", avelumabSafety);
troph("p26-troph-infusion", "adverse-event",
  "In TROPHIMMUN, 4 of 15 patients (26.7%) experienced treatment-related infusion reactions.", avelumabSafety);
troph("p26-troph-serious", "adverse-event",
  "In TROPHIMMUN, 2 of 15 patients (13.3%) had serious events, both judged unrelated to avelumab.", avelumabSafety);
troph("p26-troph-bleeding", "adverse-event",
  "In TROPHIMMUN, 1 of 15 patients (6.7%) had grade 3 uterine bleeding judged unrelated to avelumab.", avelumabSafety);
troph("p26-troph-immune", "adverse-event",
  "In TROPHIMMUN, 3 of 15 patients (20%) had immune-related thyroid events.", avelumabSafety);
troph("p26-troph-hyper", "adverse-event",
  "In TROPHIMMUN, 2 of 15 patients (13.3%) developed hyperthyroidism.", avelumabSafety);
troph("p26-troph-hypo", "adverse-event",
  "In TROPHIMMUN, 1 of 15 patients (6.7%) developed hypothyroidism.", avelumabSafety);

jakarta("p26-jakarta-itt-svr-3", "objective-response",
  "In JAKARTA2, 40% of all treated patients had at least a 35% reduction in spleen volume at the end of cycle three.", spleenLimit, "post-hoc");
jakarta("p26-jakarta-strict-svr-3", "objective-response",
  "In JAKARTA2, 43% of patients meeting stricter criteria for ruxolitinib failure had at least a 35% reduction in spleen volume at the end of cycle three.", spleenLimit, "post-hoc");
jakarta("p26-jakarta-strict-svr-6", "objective-response",
  "In JAKARTA2, 30% of patients meeting stricter criteria for ruxolitinib failure had a spleen volume response at the end of cycle six.", spleenLimit, "post-hoc");
jakarta("p26-jakarta-strict-symptoms", "quality-of-life",
  "In JAKARTA2, 27% of patients meeting stricter criteria for ruxolitinib failure with evaluable symptom scores reported at least a 50% improvement at the end of cycle six.", symptomLimit, "post-hoc");
jakarta("p26-jakarta-sensitivity-svr-3", "objective-response",
  "In JAKARTA2, 41% of patients in the sensitivity analysis had at least a 35% reduction in spleen volume at the end of cycle three.", spleenLimit, "post-hoc");
jakarta("p26-jakarta-sensitivity-svr-6", "objective-response",
  "In JAKARTA2, 36% of patients in the sensitivity analysis had a spleen volume response at the end of cycle six.", spleenLimit, "post-hoc");
jakarta("p26-jakarta-sensitivity-symptoms", "quality-of-life",
  "In JAKARTA2, 32% of patients in the sensitivity analysis with evaluable symptom scores reported at least a 50% improvement at the end of cycle six.", symptomLimit, "post-hoc");
jakartaLow("p26-jakarta-low-symptoms", "quality-of-life",
  "In JAKARTA2 patients with lower baseline platelet counts, 39% had a reduction of at least 50% in their symptom score at the end of cycle six.", plateletLimit, "post-hoc-subgroup");
jakartaLow("p26-jakarta-low-anaemia", "adverse-event",
  "In JAKARTA2 patients with lower baseline platelet counts, 46% had grade 3 or 4 anaemia.", plateletLimit, "platelets");
jakartaLow("p26-jakarta-low-thrombocytopenia", "adverse-event",
  "In JAKARTA2 patients with lower baseline platelet counts, 49% had grade 3 or 4 thrombocytopenia.", plateletLimit, "platelets");
jakartaHigh("p26-jakarta-high-symptoms", "quality-of-life",
  "In JAKARTA2 patients with higher baseline platelet counts, 20% had a reduction of at least 50% in their symptom score at the end of cycle six.", plateletLimit, "post-hoc-subgroup");
jakartaHigh("p26-jakarta-high-anaemia", "adverse-event",
  "In JAKARTA2 patients with higher baseline platelet counts, 34% had grade 3 or 4 anaemia.", plateletLimit, "platelets");
jakartaHigh("p26-jakarta-high-thrombocytopenia", "adverse-event",
  "In JAKARTA2 patients with higher baseline platelet counts, 8% had grade 3 or 4 thrombocytopenia.", plateletLimit, "platelets");
jakarta("p26-jakarta-severe", "adverse-event",
  "In JAKARTA2, 63% had a grade 3 or 4 event during treatment.", fedratinibSafety);
jakarta("p26-jakarta-serious", "adverse-event",
  "In JAKARTA2, 33 of 97 patients (34%) had a serious event during treatment.", fedratinibSafety);
jakarta("p26-jakarta-fatal", "adverse-event",
  "In JAKARTA2, 7 of 97 patients (7%) died during treatment or within 30 days of follow-up. The investigators attributed four deaths to disease progression and the others to events judged unrelated to treatment.", fedratinibSafety);
jakarta("p26-jakarta-stop", "treatment-discontinuation",
  "In JAKARTA2, 19 of 97 patients (20%) stopped fedratinib permanently because of an adverse event, regardless of its cause.", fedratinibSafety);
jakarta("p26-jakarta-stop-related", "treatment-discontinuation",
  "In JAKARTA2, 10 of 97 patients (10%) stopped fedratinib permanently because of an event attributed to treatment.", fedratinibSafety);

// Merge additively into the backfill registry so multiple pools can contribute to the same slice.
export function registerPool26(registry: Record<string, SliceAddition>) {
  const additions = { "gynae-endometrial-cervical": gynae, "gtn-treatment": gtn, "mpn-treatment": mpn };
  for (const [name, addition] of Object.entries(additions)) {
    const existing = registry[name];
    if (!existing) { registry[name] = addition; continue; }
    if (existing === addition) continue;
    registry[name] = {
      cohorts: [...existing.cohorts, ...addition.cohorts],
      claims: [...existing.claims, ...addition.claims],
      bindings: [...existing.bindings, ...addition.bindings],
      defeaters: [...existing.defeaters, ...addition.defeaters],
    };
  }
}
