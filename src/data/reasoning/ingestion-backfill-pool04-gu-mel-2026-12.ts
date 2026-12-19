import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC, PROSTATE } from "./metastatic-prostate/situations";
import { FIRST_LINE } from "./rcc-treatment/situations";

/**
 * NCBI PMC efetch JATS, 2026-12-12, SHA-256 before parsing. Article text and tables only.
 * PMC4800035 2638cda07bbaf24202a58ce4aea198752fd4cfb5dc35a052ff69c0d0b3d58ab7
 * PMC12622257 d217805fbc741bfe13b05c783fca4b6a3d113429356ccb1270dc9c57b6d8157b
 * PMC12532709 2fb68b9620b92e9be10b0151a863ac8a57a1eb622cdb5569154d5d2d2fa220c8
 * PMC13623064 bbf76c09ea2e9d07fcbc974a3a83c3902f63ec3c8455a3f6a93404d42bc9515d
 * PIVOTAL and KEYNOTE-426 date follow-up from randomisation but do not restate
 * every endpoint's clock. IGNYTE reports landmark times without naming the origin.
 */
const prostate: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p04-gu-stampede-itt", trial: "stampede", n: 2962, overlapsWith: ["stampede-docetaxel-m0"],
      description: "STAMPEDE docetaxel and zoledronic acid comparisons. Each experimental group shares the same standard-care control. The trial included men with and without metastases." },
    { id: "p04-gu-stampede-m1", trial: "stampede", n: 1817, containedIn: "p04-gu-stampede-itt",
      description: "Participants with metastases at randomisation across all arms of these comparisons." },
    { id: "p04-gu-stampede-safety", trial: "stampede", containedIn: "p04-gu-stampede-itt",
      description: "Participants with an adverse event assessment grouped by treatment started. Table 5 lists standard care, added zoledronic acid, added docetaxel and both additions in that order." },
  ],
};

const kidney: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p04-gu-kn426-treated", trial: "keynote-426", containedIn: "kn426-itt", n: 854, description: "Received at least one dose of assigned treatment." },
    { id: "p04-gu-kn426-rna", trial: "keynote-426", containedIn: "p04-gu-kn426-treated", n: 730, description: "Treated participants with evaluable RNA sequencing." },
    { id: "p04-gu-kn426-gep", trial: "keynote-426", containedIn: "p04-gu-kn426-rna", description: "Non-low T-cell-inflamed gene expression profile by the prespecified first tertile cutoff." },
    { id: "p04-gu-kn426-angio-high", trial: "keynote-426", containedIn: "p04-gu-kn426-rna", description: "Angiogenesis signature at or above the median." },
    { id: "p04-gu-kn426-angio-low", trial: "keynote-426", containedIn: "p04-gu-kn426-rna", description: "Angiogenesis signature below the median." },
  ],
};

const melanoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p04-gu-pivotal-itt", trial: "nct02938299", n: 256, description: "PIVOTAL, resectable stage III melanoma with an injectable skin or nodal lesion." },
    { id: "p04-gu-pivotal-safety", trial: "nct02938299", containedIn: "p04-gu-pivotal-itt", description: "Safety-evaluable patients in the daromun and up-front surgery arms." },
    { id: "p04-gu-pivotal-rec", trial: "nct02938299", containedIn: "p04-gu-pivotal-itt", n: 222, description: "Already had recurrent melanoma at randomisation." },
    { id: "p04-gu-pivotal-systemic", trial: "nct02938299", containedIn: "p04-gu-pivotal-rec", n: 86, description: "Recurrence after surgery and systemic therapy." },
    { id: "p04-gu-pivotal-local", trial: "nct02938299", containedIn: "p04-gu-pivotal-rec", n: 136, description: "Recurrence after surgery with or without radiation and no systemic therapy." },
    { id: "p04-gu-ignyte", trial: "nct03767348", n: 140, description: "IGNYTE registration cohort treated with RP1 and nivolumab after progression on anti–PD-1 therapy. Prior treatment could have been adjuvant." },
    { id: "p04-gu-ignyte-ctla", trial: "nct03767348", containedIn: "p04-gu-ignyte", n: 65, description: "Prior anti–PD-1 and anti–CTLA-4 therapy." },
    { id: "p04-gu-ignyte-primary", trial: "nct03767348", containedIn: "p04-gu-ignyte", n: 92, description: "Primary resistance to prior anti–PD-1 therapy." },
    { id: "p04-gu-ignyte-secondary", trial: "nct03767348", containedIn: "p04-gu-ignyte", n: 48, description: "Secondary resistance group. The table includes a patient with unknown resistance status." },
    { id: "p04-gu-ignyte-adj", trial: "nct03767348", containedIn: "p04-gu-ignyte", n: 36, description: "Prior anti–PD-1 therapy in the adjuvant setting." },
    { id: "p04-gu-ignyte-nonadj", trial: "nct03767348", containedIn: "p04-gu-ignyte", n: 104, description: "Prior anti–PD-1 therapy outside the adjuvant setting." },
  ],
};

export const pool04GuMelBackfill: Record<string, SliceAddition> = {
  "metastatic-prostate": prostate, "melanoma-io": melanoma, "rcc-treatment": kidney,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];
type Line = string | [key: string, applicability: Record<string, string>, population?: Situation];

function comparison(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (endpoint: Endpoint, inference: Inference, lines: Line[], statement: string, limit: string) => {
    const single = inference === "single-arm";
    const kind = endpoint === "adverse-event" ? "safety" : single || inference === "rate-description" ? "rate" : "effect";
    const evidence: NonNullable<ClaimInput["evidence"]> = lines.map((line, i) => {
      const [key, applicability, measured = population] = typeof line === "string" ? [line, {}] : line;
      const result = "p04-gu-" + key;
      slice.bindings.push({ result, population: measured, endpoint, ...contrast });
      return { result, inference, applicability, direction: "supports",
        ...(i > 0 && { overlapNote: "These estimates come from the same trial and do not provide independent confirmation." }) };
    });
    const result = evidence[0].result!;
    const id = result + "-claim";
    slice.claims.push({ id, kind, situation: population, outcome: { endpoint }, statement, evidence,
      intervention: contrast.intervention, comparator: contrast.comparator });
    slice.defeaters.push({ id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual", statement: limit });
  };
}

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const effect = "randomized-comparison";
const subgroup = "randomized-subgroup";
const rate = "rate-description";
const single = "single-arm";
const imprecise = "The interval includes both benefit and harm.";
const unplanned = "The article does not establish that this subgroup analysis was planned in advance.";
const exploratory = { analysis: "The authors describe this analysis as exploratory." };

// The primary report mixes disease stages. Only the metastatic strata use MHSPC.
const doc = ["docetaxel"];
const za = ["zoledronic-acid"];
const both = [...za, ...doc];
const stampede = (intervention: string[], population = PROSTATE, comparator: string[] = []) =>
  comparison(prostate, population, { intervention, comparator, comparatorKind: "active" });
const sharedControl = "All experimental groups shared a standard-care group. This comparison includes men with and without metastases.";
stampede(doc)(os, effect, ["stampede-doc-os", "stampede-doc-median", "stampede-doc-5y"],
  "In STAMPEDE, median survival was 81 months with added docetaxel and 71 months with standard care alone. At five years, 63% and 55% were alive, respectively.", sharedControl);
stampede(za)(os, effect, [["stampede-za-os", { imprecise }], "stampede-za-median", "stampede-za-5y"],
  "Adding zoledronic acid did not clearly prolong survival. The hazard ratio was 0.94 and five-year survival was 57% versus 55%.", sharedControl);
stampede(both)(os, effect, ["stampede-both-os", "stampede-both-median", "stampede-both-5y"],
  "Median survival was 76 months with added docetaxel and zoledronic acid and 71 months with standard care alone. Five-year survival was 60% versus 55%.",
  "This comparison alone cannot separate the contributions of the drugs.");
stampede(both, PROSTATE, doc)(os, effect, [["stampede-za-on-doc", { imprecise }]],
  "Adding zoledronic acid to docetaxel did not clearly improve survival compared with docetaxel alone on the same standard care (hazard ratio 1.06).",
  "The interval allows for benefit or harm. This comparison involved the experimental groups that improved survival over standard care.");
stampede(doc)(os, subgroup, [["stampede-interaction", exploratory]],
  "The exploratory factorial model found no clear evidence that the survival effect of docetaxel varied with assignment to zoledronic acid (interaction P = 0.401).",
  "An inconclusive interaction test cannot rule out a difference. This test concerns the combination of treatments.");

const stageLimit = "The trial planned this subset analysis. A result within metastatic disease cannot establish a difference by stage.";
stampede(doc, MHSPC)(os, subgroup, ["stampede-doc-m1"],
  "Among men with metastases, adding docetaxel to standard care lowered the hazard of death (hazard ratio 0.76).", stageLimit);
stampede(za, MHSPC)(os, subgroup, [["stampede-za-m1", { imprecise }]],
  "Among men with metastases, adding zoledronic acid to standard care showed no clear survival advantage (hazard ratio 0.93).", stageLimit);
stampede(both, MHSPC)(os, subgroup, ["stampede-both-m1"],
  "Among men with metastases, adding docetaxel and zoledronic acid to standard care lowered the hazard of death (hazard ratio 0.79).", stageLimit);

const failure = "biochemical-or-clinical-failure";
const failureLimit = "Failure included a PSA rise, progression or death from prostate cancer. The effect changed over time, so the average time without failure describes the study period only.";
stampede(doc)(failure, effect, ["stampede-doc-ffs"],
  "Over 84 months, men receiving added docetaxel averaged 9.4 more months without treatment failure than those receiving standard care alone.", failureLimit);
stampede(both)(failure, effect, ["stampede-both-ffs"],
  "Over 84 months, men receiving added docetaxel and zoledronic acid averaged 8.3 more months without treatment failure than those receiving standard care alone.", failureLimit);
stampede(za)(failure, effect, [["stampede-za-ffs", { imprecise }]],
  "Adding zoledronic acid showed no clear reduction in treatment failure (hazard ratio 0.92).",
  "A PSA rise alone could count as failure. The interval includes benefit and harm.");
stampede(doc)(failure, subgroup, ["stampede-doc-ffs-m0"],
  "Among men without metastases at entry, the hazard ratio for treatment failure with added docetaxel was 0.60 versus standard care alone.",
  "The endpoint included PSA rises. These patients also contributed to the later report on nonmetastatic disease.");
stampede(doc, MHSPC)(failure, subgroup, ["stampede-doc-ffs-m1"],
  "Among men with metastases at entry, the hazard ratio for treatment failure with added docetaxel was 0.61 versus standard care alone.",
  "A PSA rise could count as failure. The estimate within this group cannot establish a difference by stage.");

const safetyLimit = "The safety analysis grouped patients by the treatment they started. Fatal events could have causes unrelated to treatment.";
stampede(doc)(ae, rate, ["stampede-doc-ae", "stampede-doc-febrile", "stampede-doc-fatal"],
  "With added docetaxel, 288 of 550 patients had grade 3 to 5 events versus 399 of 1228 on standard care alone. Febrile neutropenia affected 15% versus 1%.", safetyLimit);
stampede(za)(ae, rate, ["stampede-za-ae", "stampede-za-fatal"],
  "Grade 3 to 5 events affected 197 of 608 patients with added zoledronic acid and 399 of 1228 with standard care alone.", safetyLimit);
stampede(both)(ae, rate, ["stampede-both-ae", "stampede-both-febrile", "stampede-both-fatal"],
  "With added docetaxel and zoledronic acid, 269 of 516 patients had grade 3 to 5 events versus 399 of 1228 on standard care alone. Febrile neutropenia affected 14% versus 1%.", safetyLimit);

const surgery = { kind: "procedure", id: "melanoma-resection" } as const;
const pivotal = comparison(melanoma, { cancer: "melanoma", clinicalStage: ["III"], phase: ["neoadjuvant"] },
  { intervention: ["daromun", surgery], comparator: [surgery], comparatorKind: "active" });
const rfs = "recurrence-free-survival";
const dmfs = "distant-disease-free-survival";
const efs = "event-free-survival";
const recurrence = { subgroup: unplanned };
const postHoc = { analysis: "The investigators added this event-free analysis after the fact." };
const prior = { ...postHoc, subgroup: unplanned };
const priorLimit = "These overlapping subgroup analyses cannot establish whether prior treatment changed the effect. Follow-up for deaths was incomplete.";
pivotal(rfs, effect, ["pivotal-rfs"],
  "In PIVOTAL, central review favoured daromun before surgery over up-front surgery for time without recurrence (hazard ratio 0.55).",
  "Participants needed an injectable lesion. Most had already had a recurrence. The data on deaths were immature.");
pivotal(dmfs, effect, ["pivotal-dmfs"],
  "The hazard ratio for the distant metastasis-free endpoint was 0.53 with daromun before surgery versus up-front surgery.",
  "This secondary endpoint cannot establish whether people lived longer. Treatment after surgery was at the physician’s discretion.");
pivotal(efs, effect, [["pivotal-efs", postHoc]],
  "A sensitivity analysis favoured daromun before surgery for time without an event (hazard ratio 0.71).",
  "This post hoc analysis used the same patients as the primary recurrence analysis. It cannot establish an effect on mortality.");
pivotal(rfs, subgroup, [["pivotal-rfs-rec", recurrence], ["pivotal-rfs-systemic", recurrence], ["pivotal-rfs-local", recurrence]],
  "In the per-protocol analysis of recurrent melanoma, the hazard ratio for the recurrence-free endpoint was 0.50 with daromun before surgery. Estimates were 0.53 after prior systemic therapy and 0.46 after local treatment alone.", priorLimit);
pivotal(dmfs, subgroup, [["pivotal-dmfs-rec", recurrence]],
  "Among patients with recurrent melanoma, the per-protocol estimate for the distant metastasis-free endpoint favoured daromun before surgery (hazard ratio 0.43).", priorLimit);
pivotal(efs, subgroup, [["pivotal-efs-rec", prior], ["pivotal-efs-systemic", { ...prior, imprecise }], ["pivotal-efs-local", { ...prior, imprecise }]],
  "In recurrent melanoma, the hazard ratio for an event was 0.68 with daromun before surgery. The estimates after systemic therapy and local treatment alone were 0.68 and 0.65.",
  "The analysis was post hoc. Both treatment-history intervals included no difference. Neither estimate establishes an effect on mortality.");
pivotal(ae, rate, ["pivotal-g3", "pivotal-trae", "pivotal-death"],
  "Grade 3 or higher events occurred in 41 of 122 patients given daromun before surgery and 14 of 124 with up-front surgery. Treatment-related grade 3 events affected 28.7% and 7.3%, respectively. Neither group had a treatment-related death.",
  "The analysis included patients evaluable for safety. Events attributed to treatment also count in the all-cause total.");

// IGNYTE allowed adjuvant therapy as the last prior treatment. Requiring a
// prior metastatic line would exclude some patients who entered this cohort.
const ignyte = comparison(melanoma, { cancer: "melanoma", clinicalStage: ["III", "IV"], melanomaPrimary: ["cutaneous"],
  phase: ["metastatic-first-line", "metastatic-later-line"] },
  { intervention: ["vusolimogene-oderparepvec", "nivolumab"], comparator: [], comparatorKind: "none" });
const orr = "objective-response";
const subgroupNote = { ...exploratory, subgroup: unplanned };
const selection = "There was no control group. These exploratory response rates cannot show who benefits more or whether treatment extends life.";
ignyte(orr, single, ["ignyte-modified", "ignyte-recist"],
  "In IGNYTE, central review found responses in 33.6% with vusolimogene oderparepvec and nivolumab under the primary modified criteria and 32.9% under standard RECIST.",
  "There was no control group. The modified criteria required confirmation of progression. Neither response rate measures an effect on mortality.");
ignyte("complete-response", single, ["ignyte-cr"],
  "Central review found a complete response in 15% of patients treated with vusolimogene oderparepvec and nivolumab by standard RECIST.",
  "There was no control group. A complete response on imaging does not establish cure.");
ignyte(pfs, single, ["ignyte-pfs"],
  "Median time to progression or death was 3.6 months in the IGNYTE cohort.",
  "There was no control group. This estimate includes patients regardless of response and cannot show whether treatment extends life.");
ignyte(os, single, ["ignyte-os-1y", "ignyte-os-2y"],
  "Estimated survival in IGNYTE was 75.3% at one year and 63.3% at two years.",
  "There was no control group. The later estimate extends beyond the median follow-up and cannot establish a survival benefit.");
ignyte(orr, single, [["ignyte-orr-ctla", subgroupNote]],
  "Among IGNYTE participants who had already received both types of checkpoint blockade, 26.2% responded by standard RECIST.", selection);
ignyte(orr, single, [["ignyte-orr-primary", subgroupNote], ["ignyte-orr-secondary", subgroupNote]],
  "In IGNYTE, response rates were 34.8% in the primary resistance group and 29.2% in the secondary resistance group.", selection);
ignyte(orr, single, [["ignyte-orr-adj", subgroupNote], ["ignyte-orr-nonadj", subgroupNote]],
  "In IGNYTE, 44.4% responded after prior adjuvant immunotherapy and 28.8% after immunotherapy in other settings.", selection);
ignyte(ae, single, ["ignyte-any", "ignyte-g34", "ignyte-death"],
  "In IGNYTE, 126 of 140 treated patients had a treatment-related event, including 18 with grade 3 or 4 events. Investigators attributed no deaths to treatment.",
  "There was no control group. The study cannot separate the harms of the injected treatment from those of nivolumab.");

// The existing five-year OS hazard ratio remains in place. The new analyses
// describe this data cut and do not replace the protocol-specified analysis.
const keynote426 = (population: Situation) =>
  comparison(kidney, population, { intervention: ["pembrolizumab", "axitinib"], comparator: ["sunitinib"], comparatorKind: "active" });
const kn = keynote426(FIRST_LINE);
const update = { analysis: "The study had already met its endpoints. The investigators conducted no formal hypothesis tests in this follow-up." };
const biomarker = { analysis: "Exploratory analysis with a prespecified gene expression cutoff in the RNA-evaluable population." };
const biomarkerLimit = "These exploratory estimates come from patients with usable tumour RNA. The study did not establish an interaction or validate a test for choosing treatment.";
kn(os, rate, [["kn426-os-median", update]],
  "In advanced clear cell kidney cancer, median survival was 47.2 months with pembrolizumab plus axitinib and 40.8 months with sunitinib.",
  "This follow-up describes the same participants as the earlier reports. Subsequent systemic treatments differed between groups.");
kn(pfs, effect, [["kn426-pfs", update], ["kn426-pfs-median", update]],
  "Median time to progression or death was 15.7 months with pembrolizumab plus axitinib and 11.1 months with sunitinib (hazard ratio 0.69).",
  "The later analysis was exploratory. Time to progression or death cannot show how much longer patients lived.");
kn(orr, rate, [["kn426-orr", update]],
  "Central review confirmed a response in 60.6% with pembrolizumab plus axitinib and 39.6% with sunitinib.",
  "A response on imaging does not establish how long it lasts or whether treatment extends life.");
kn("complete-response", rate, [["kn426-cr", update]],
  "Complete responses occurred in 50 of 432 patients with pembrolizumab plus axitinib and 17 of 429 with sunitinib.",
  "Complete responses form part of the overall response count. Disappearance on scans does not establish cure.");
kn("treatment-discontinuation", rate, ["kn426-stop"],
  "By the cutoff, 381 of 429 treated patients on pembrolizumab plus axitinib and 406 of 425 on sunitinib had permanently stopped study treatment.",
  "These counts include all reasons for stopping. Disease progression was the most common reason, so the counts cannot measure toxicity alone.");
// Enrolment in a region alone does not place a participant in either RNA subgroup.
const gepNonLow = keynote426({ ...FIRST_LINE, rccTCellInflamedGep: ["non-low"] });
const angioLow: Situation = { ...FIRST_LINE, rccAngiogenesisSignature: ["below-median"] };
const angioHigh: Situation = { ...FIRST_LINE, rccAngiogenesisSignature: ["at-or-above-median"] };
gepNonLow(os, subgroup, [["kn426-gep-os", biomarker]],
  "In patients with a non-low T-cell-inflamed gene expression profile, the hazard ratio for death was 0.77 with pembrolizumab plus axitinib versus sunitinib.", biomarkerLimit);
gepNonLow(pfs, subgroup, [["kn426-gep-pfs", biomarker]],
  "In patients with a non-low T-cell-inflamed gene expression profile, the hazard ratio for progression or death was 0.58 with pembrolizumab plus axitinib versus sunitinib.", biomarkerLimit);
keynote426(angioLow)(os, subgroup, [["kn426-angio-low-os", biomarker]],
  "With an angiogenesis signature below the median, the hazard ratio for death was 0.69 with pembrolizumab plus axitinib versus sunitinib.", biomarkerLimit);
keynote426({ ...FIRST_LINE, rccAngiogenesisSignature: ["below-median", "at-or-above-median"] })(pfs, subgroup,
  [["kn426-angio-low-pfs", biomarker, angioLow], ["kn426-angio-high-pfs", biomarker, angioHigh]],
  "The hazard ratio for progression or death with pembrolizumab plus axitinib versus sunitinib was 0.62 below the median angiogenesis score and 0.73 at or above it.", biomarkerLimit);
