import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MEL_II_RESECTED } from "./melanoma-io/situations";

// SHA-256 of the Europe PMC fullTextXML responses, before parsing.
// PMC4737894 a722eb79380155c7125a20c6e2aee91afb653ea13ec9dae01f3d0c60746f62fc
// PMC9161119 6c79e205ab5dbab04443ac8c5af13d7637a2c26a9a4e84cd14b662655356b6c1
// PMC12353837 a29fe164b50acc447ca8d08520c0d9d07718c23ecb4cebf08954e9578b82a078
// PMC11095869 76fee5926638c6ce345a59dec00ba1cc46dfd8b9ccc3e09d8b8f130a3666fb75
// For paired table cells, source holds the intervention and context the comparator.
// The location identifies the row and column. A bare zero is a count.

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const melanoma = addition([
  { id: "p65-rcm", n: 3165, description: "Equivocal lesions in the Italian randomised confocal microscopy trial, NCT04789421. Melanoma was suspected at enrolment." },
  { id: "p65-rcm-excised", n: 2392, containedIn: "p65-rcm", description: "Lesions excised at baseline or follow-up, Table 3." },
  { id: "p65-rcm-follow", n: 853, containedIn: "p65-rcm", overlapsWith: ["p65-rcm-excised"], description: "Digital follow-up after adjunctive microscopy." },
  { id: "p65-rcm-short", n: 564, containedIn: "p65-rcm-follow", description: "Short-term digital follow-up." },
  { id: "p65-rcm-long", n: 289, containedIn: "p65-rcm-follow", description: "Long-term digital follow-up." },
]);

const additions: Record<string, SliceAddition> = {
  "melanoma-io": melanoma,
};

export function appendPool65(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const imprecision = "The confidence interval includes no difference.";
function report(slice: SliceAddition, situation: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  return (id: string, endpoint: Endpoint, statement: string, limit: string,
    mode: "rate" | "effect" | "subgroup" | "single" | "review" = "rate", applicability: Record<string, string> = {}) => {
    const single = mode === "single";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const inference = single ? "single-arm" : mode === "review" ? "systematic-review"
      : mode === "subgroup" ? "randomized-subgroup" : mode === "effect" ? "randomized-comparison" : "rate-description";
    slice.bindings.push({ result: id, population: situation, endpoint, intervention, comparator, comparatorKind: single ? "none" : comparator.length ? "active" : "placebo" });
    const claim = id.startsWith("kn716-") ? "p65-" + id : id;
    slice.claims.push({
      id: claim, statement, situation, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : mode === "rate" || single ? "rate" : "effect",
      evidence: [{ result: id, inference, direction: "supports", applicability }],
    });
    slice.defeaters.push({
      id: claim + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This estimate has no control group. " : "") + limit,
    });
  };
}

const strategy = (id: string, qualifier: string): InterventionItem => ({ kind: "strategy", id, qualifier });
// Randomisation was to a diagnostic pathway for equivocal lesions.
const dermoscopy = strategy("clinical-dermoscopy", "Clinical evaluation and dermoscopy");
const microscopy = strategy("adjunctive-rcm", "Reflectance confocal microscopy");
const rcm = report(melanoma, { cancer: "melanoma" }, [dermoscopy, microscopy], [dermoscopy]);
const rcmOnly = report(melanoma, { cancer: "melanoma" }, [dermoscopy, microscopy]);
const rcmLimit = "Experienced referral centres evaluated equivocal lesions. Follow-up could include additional imaging in either group.";
const rcmConflict = "The abstract gives a different reduction. The results text and Table 3 agree on the value shown here.";
const rcmSelected = "Excision depended on the diagnostic pathway. The distribution among excisions cannot measure sensitivity across all lesions.";
const rcmFollow = "The clinicians selected these lesions for surveillance after imaging. Follow-up varied in length and some patients were lost.";

rcm("p65-rcm-nne", "treatment-received", "With confocal microscopy, clinicians excised 3.0 lesions per melanoma found, compared with 5.3 under standard care alone.", rcmLimit);
rcm("p65-rcm-reduction", "treatment-received", "The main results report a 43.2% relative reduction in excisions per melanoma with adjunctive confocal microscopy.", rcmConflict);
rcm("p65-rcm-excised", "treatment-received", "Among all randomly assigned patients, the percentages for lesions excised by the end of follow-up were 52.8% with confocal microscopy and 98.4% with standard care alone.", rcmLimit);
rcm("p65-rcm-histology", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions with a histology diagnosis were 45.5% with confocal microscopy and 98.4% with standard care alone.", rcmLimit);
rcm("p65-rcm-early-mel", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions showing melanoma were 16.6% with confocal microscopy and 18.6% with standard care alone.", rcmLimit);
rcm("p65-rcm-early-other", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions showing a non-melanocytic malignancy were 0.9% with confocal microscopy and 2.3% with standard care alone.", rcmLimit);
rcm("p65-rcm-early-nevus", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions showing a benign melanocytic lesion were 26.2% with confocal microscopy and 71.7% with standard care alone.", rcmLimit);
rcm("p65-rcm-early-benign", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions showing a benign non-melanocytic lesion were 0.9% with confocal microscopy and 2.7% with standard care alone.", rcmLimit);
rcm("p65-rcm-early-inflammatory", "treatment-received", "Among all randomly assigned patients, the percentages for baseline excisions showing a benign inflammatory lesion were 0.9% with confocal microscopy and 3.1% with standard care alone.", rcmLimit);
rcm("p65-rcm-surveillance", "treatment-received", "Among all randomly assigned patients, the percentages for lesions referred for digital follow-up were 53.9% with confocal microscopy and 0.2% with standard care alone.", rcmLimit);
rcm("p65-rcm-refused", "treatment-received", "Among all randomly assigned patients, the percentages for lesions without a baseline diagnosis because excision was declined were 0.6% with confocal microscopy and 1.5% with standard care alone.", rcmLimit);
rcm("p65-rcm-mel", "treatment-received", "Among excised lesions, the percentages for excised lesions showing melanoma were 33.2% with confocal microscopy and 18.9% with standard care alone.", rcmSelected, "rate", { subgroup: rcmSelected });
rcm("p65-rcm-other", "treatment-received", "Among excised lesions, the percentages for excised lesions showing a non-melanocytic malignancy were 1.9% with confocal microscopy and 2.4% with standard care alone.", rcmSelected, "rate", { subgroup: rcmSelected });
rcm("p65-rcm-nevus", "treatment-received", "Among excised lesions, the percentages for excised lesions showing a benign melanocytic lesion were 60.9% with confocal microscopy and 72.9% with standard care alone.", rcmSelected, "rate", { subgroup: rcmSelected });
rcm("p65-rcm-benign", "treatment-received", "Among excised lesions, the percentages for excised lesions showing a benign non-melanocytic lesion were 2% with confocal microscopy and 2.7% with standard care alone.", rcmSelected, "rate", { subgroup: rcmSelected });
rcm("p65-rcm-inflammatory", "treatment-received", "Among excised lesions, the percentages for excised lesions showing a benign inflammatory lesion were 1.9% with confocal microscopy and 3.1% with standard care alone.", rcmSelected, "rate", { subgroup: rcmSelected });
rcmOnly("p65-rcm-short", "treatment-received", "After confocal microscopy, 101 of 564 lesions sent for short-term follow-up were assigned to excision.", rcmFollow, "single", { subgroup: rcmFollow });
rcmOnly("p65-rcm-long", "treatment-received", "After confocal microscopy, 21 of 289 lesions sent for long-term follow-up were assigned to excision.", rcmFollow, "single", { subgroup: rcmFollow });
rcmOnly("p65-rcm-delayed", "treatment-received", "After confocal microscopy, 15 of 853 lesions sent for digital follow-up were subsequently identified as melanoma.", rcmFollow, "single", { subgroup: rcmFollow });

// KEYNOTE-716. The protocol did not repeat formal hypothesis tests at this cut.
// Stage was analysed post hoc. The paper does not give a separate DMFS clock.
const kn = report(melanoma, MEL_II_RESECTED, ["pembrolizumab"]);
const stageLimit = "The methods describe this stage analysis as post hoc. The estimates cannot establish whether benefit differs between stages.";
const medianLimit = "The authors did not repeat formal hypothesis tests at this cutoff. They did not report overall survival here.";
const knSafe = "These rates describe treated patients. The table lists treatment-related events meeting its reporting threshold.";
const immuneLimit = "The immune-mediated and treatment-related tables can include the same events. Their percentages cannot be added.";

// Wave 25's CheckMate 76K precedent uses distant-disease-free-survival for
// melanoma DMFS. The stage II situation is shared, with IIB and IIC kept on
// the result, named cohort and claim. Reuse the six estimates from Wave 9.
const postHoc = { analysis: stageLimit, subgroup: stageLimit };
kn("kn716-dmfs-hr-final", "distant-disease-free-survival", "For distant metastasis-free survival the hazard ratio with pembrolizumab versus placebo was 0.59 (95% CI 0.44 to 0.79).", medianLimit, "effect");
kn("kn716-dmfs-36m-itt", "distant-disease-free-survival", "Estimated distant metastasis-free survival at 36 months was 84.4% with pembrolizumab and 74.7% with placebo.", medianLimit);
kn("kn716-dmfs-hr-stage-iib", "distant-disease-free-survival", "For stage IIB melanoma the distant metastasis-free survival hazard ratio with pembrolizumab versus placebo was 0.62 (95% CI 0.42 to 0.92).", stageLimit, "subgroup", postHoc);
kn("kn716-dmfs-hr-stage-iic", "distant-disease-free-survival", "For stage IIC melanoma the distant metastasis-free survival hazard ratio with pembrolizumab versus placebo was 0.57 (95% CI 0.36 to 0.88).", stageLimit, "subgroup", postHoc);
kn("kn716-rfs-hr-stage-iib", "recurrence-free-survival", "For stage IIB melanoma the recurrence-free survival hazard ratio with pembrolizumab versus placebo was 0.58 (95% CI 0.43 to 0.79).", stageLimit, "subgroup", postHoc);
kn("kn716-rfs-hr-stage-iic", "recurrence-free-survival", "For stage IIC melanoma the recurrence-free survival hazard ratio with pembrolizumab versus placebo was 0.65 (95% CI 0.45 to 0.94).", stageLimit, "subgroup", postHoc);

kn("p65-kn-rfs-iib", "recurrence-free-survival", "For stage IIB melanoma, estimated recurrence-free survival at 36 months was 79.7% with pembrolizumab and 66.5% with placebo.", stageLimit, "rate", postHoc);
kn("p65-kn-rfs-iic", "recurrence-free-survival", "For stage IIC melanoma, estimated recurrence-free survival at 36 months was 71.4% with pembrolizumab and 58% with placebo.", stageLimit, "rate", postHoc);
kn("p65-kn-rfs-median", "recurrence-free-survival", "Neither group had reached median recurrence-free survival at the final analysis of distant metastasis-free survival.", medianLimit);
kn("p65-kn-dmfs-iib", "distant-disease-free-survival", "For stage IIB melanoma, estimated distant metastasis-free survival at 36 months was 86.7% with pembrolizumab and 78.9% with placebo.", stageLimit, "rate", postHoc);
kn("p65-kn-dmfs-iic", "distant-disease-free-survival", "For stage IIC melanoma, estimated distant metastasis-free survival at 36 months was 80.9% with pembrolizumab and 68.1% with placebo.", stageLimit, "rate", postHoc);
kn("p65-kn-dmfs-median", "distant-disease-free-survival", "Neither group had reached median distant metastasis-free survival at the final analysis of distant metastasis-free survival.", medianLimit);
kn("p65-kn-trae", "adverse-event", "The rate of treatment-related adverse events of any grade was 82.6% with pembrolizumab and 63.6% with placebo.", knSafe);
kn("p65-kn-immune", "adverse-event", "The rate of immune-mediated adverse events or infusion reactions of any grade was 37.9% with pembrolizumab and 9.5% with placebo.", knSafe);
kn("p65-kn-deaths", "adverse-event", "No treatment-related deaths were reported with pembrolizumab or placebo.", knSafe);
kn("p65-kn-trae-pruritus", "adverse-event", "The rate of treatment-related pruritus (any grade) was 24.6% with pembrolizumab and 10.7% with placebo.", knSafe);
kn("p65-kn-trae-pruritus-severe", "adverse-event", "The rate of treatment-related pruritus (grade 3 or 4) was 0.6% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-fatigue", "adverse-event", "The rate of treatment-related fatigue (any grade) was 21.5% with pembrolizumab and 19.1% with placebo.", knSafe);
kn("p65-kn-trae-fatigue-severe", "adverse-event", "The rate of treatment-related fatigue (grade 3 or 4) was 0.2% with pembrolizumab and 0.2% with placebo.", knSafe);
kn("p65-kn-trae-diarrhea", "adverse-event", "The rate of treatment-related diarrhea (any grade) was 18.6% with pembrolizumab and 11.5% with placebo.", knSafe);
kn("p65-kn-trae-diarrhea-severe", "adverse-event", "The rate of treatment-related diarrhea (grade 3 or 4) was 1% with pembrolizumab and 0.2% with placebo.", knSafe);
kn("p65-kn-trae-arthralgia", "adverse-event", "The rate of treatment-related arthralgia (any grade) was 16.4% with pembrolizumab and 8% with placebo.", knSafe);
kn("p65-kn-trae-arthralgia-severe", "adverse-event", "The rate of treatment-related arthralgia (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-rash", "adverse-event", "The rate of treatment-related rash (any grade) was 16.1% with pembrolizumab and 7% with placebo.", knSafe);
kn("p65-kn-trae-rash-severe", "adverse-event", "The rate of treatment-related rash (grade 3 or 4) was 1.4% with pembrolizumab and 0.2% with placebo.", knSafe);
kn("p65-kn-trae-hypothyroidism", "adverse-event", "The rate of treatment-related hypothyroidism (any grade) was 15.9% with pembrolizumab and 2.7% with placebo.", knSafe);
kn("p65-kn-trae-hypothyroidism-severe", "adverse-event", "The rate of treatment-related hypothyroidism (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-hyperthyroidism", "adverse-event", "The rate of treatment-related hyperthyroidism (any grade) was 10.1% with pembrolizumab and 0.6% with placebo.", knSafe);
kn("p65-kn-trae-hyperthyroidism-severe", "adverse-event", "The rate of treatment-related hyperthyroidism (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-asthenia", "adverse-event", "The rate of treatment-related asthenia (any grade) was 9.7% with pembrolizumab and 8.2% with placebo.", knSafe);
kn("p65-kn-trae-asthenia-severe", "adverse-event", "The rate of treatment-related asthenia (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-alt-level-increased", "adverse-event", "The rate of treatment-related ALT level increased (any grade) was 8.1% with pembrolizumab and 4.5% with placebo.", knSafe);
kn("p65-kn-trae-alt-level-increased-severe", "adverse-event", "The rate of treatment-related ALT level increased (grade 3 or 4) was 0.8% with pembrolizumab and 0.2% with placebo.", knSafe);
kn("p65-kn-trae-nausea", "adverse-event", "The rate of treatment-related nausea (any grade) was 7.7% with pembrolizumab and 6.8% with placebo.", knSafe);
kn("p65-kn-trae-nausea-severe", "adverse-event", "The rate of treatment-related nausea (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-rash-maculopapular", "adverse-event", "The rate of treatment-related rash maculopapular (any grade) was 7.5% with pembrolizumab and 1.9% with placebo.", knSafe);
kn("p65-kn-trae-rash-maculopapular-severe", "adverse-event", "The rate of treatment-related rash maculopapular (grade 3 or 4) was 0.4% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-myalgia", "adverse-event", "The rate of treatment-related myalgia (any grade) was 6.6% with pembrolizumab and 3.3% with placebo.", knSafe);
kn("p65-kn-trae-myalgia-severe", "adverse-event", "The rate of treatment-related myalgia (grade 3 or 4) was 0.4% with pembrolizumab and 0% with placebo.", knSafe);
kn("p65-kn-trae-ast-level-increased", "adverse-event", "The rate of treatment-related AST level increased (any grade) was 6.4% with pembrolizumab and 2.3% with placebo.", knSafe);
kn("p65-kn-trae-ast-level-increased-severe", "adverse-event", "The rate of treatment-related AST level increased (grade 3 or 4) was 0.2% with pembrolizumab and 0.2% with placebo.", knSafe);
kn("p65-kn-immune-adrenal-insufficiency", "adverse-event", "The rate of immune-mediated adrenal insufficiency (any grade) was 2.7% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-adrenal-insufficiency-severe", "adverse-event", "The rate of immune-mediated adrenal insufficiency (grade 3 or 4) was 1% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-arthritis", "adverse-event", "The rate of immune-mediated arthritis (any grade) was 0.4% with pembrolizumab and 0.4% with placebo.", immuneLimit);
kn("p65-kn-immune-arthritis-severe", "adverse-event", "The rate of immune-mediated arthritis (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-colitis", "adverse-event", "The rate of immune-mediated colitis (any grade) was 4.1% with pembrolizumab and 1% with placebo.", immuneLimit);
kn("p65-kn-immune-colitis-severe", "adverse-event", "The rate of immune-mediated colitis (grade 3 or 4) was 1.7% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-hepatitis", "adverse-event", "The rate of immune-mediated hepatitis (any grade) was 2.3% with pembrolizumab and 0.6% with placebo.", immuneLimit);
kn("p65-kn-immune-hepatitis-severe", "adverse-event", "The rate of immune-mediated hepatitis (grade 3 or 4) was 1.9% with pembrolizumab and 0.4% with placebo.", immuneLimit);
kn("p65-kn-immune-hyperthyroidism", "adverse-event", "The rate of immune-mediated hyperthyroidism (any grade) was 10.6% with pembrolizumab and 0.6% with placebo.", immuneLimit);
kn("p65-kn-immune-hyperthyroidism-severe", "adverse-event", "The rate of immune-mediated hyperthyroidism (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-hypophysitis", "adverse-event", "The rate of immune-mediated hypophysitis (any grade) was 2.5% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-hypophysitis-severe", "adverse-event", "The rate of immune-mediated hypophysitis (grade 3 or 4) was 0.6% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-hypothyroidism", "adverse-event", "The rate of immune-mediated hypothyroidism (any grade) was 17.2% with pembrolizumab and 3.7% with placebo.", immuneLimit);
kn("p65-kn-immune-hypothyroidism-severe", "adverse-event", "The rate of immune-mediated hypothyroidism (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-infusion-reactions", "adverse-event", "The rate of infusion reactions (any grade) was 0.6% with pembrolizumab and 1.4% with placebo.", immuneLimit);
kn("p65-kn-immune-infusion-reactions-severe", "adverse-event", "The rate of infusion reactions (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-myasthenic-syndrome", "adverse-event", "The rate of immune-mediated myasthenic syndrome (any grade) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-myasthenic-syndrome-severe", "adverse-event", "The rate of immune-mediated myasthenic syndrome (grade 3 or 4) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-myelitis", "adverse-event", "The rate of immune-mediated myelitis (any grade) was 0.2% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-myelitis-severe", "adverse-event", "The rate of immune-mediated myelitis (grade 3 or 4) was 0.2% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-myocarditis", "adverse-event", "The rate of immune-mediated myocarditis (any grade) was 0.2% with pembrolizumab and 0.2% with placebo.", immuneLimit);
kn("p65-kn-immune-myocarditis-severe", "adverse-event", "The rate of immune-mediated myocarditis (grade 3 or 4) was 0% with pembrolizumab and 0.2% with placebo.", immuneLimit);
kn("p65-kn-immune-myositis", "adverse-event", "The rate of immune-mediated myositis (any grade) was 1.2% with pembrolizumab and 0.2% with placebo.", immuneLimit);
kn("p65-kn-immune-myositis-severe", "adverse-event", "The rate of immune-mediated myositis (grade 3 or 4) was 0.6% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-nephritis", "adverse-event", "The rate of immune-mediated nephritis (any grade) was 1.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-nephritis-severe", "adverse-event", "The rate of immune-mediated nephritis (grade 3 or 4) was 0.6% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-pancreatitis", "adverse-event", "The rate of immune-mediated pancreatitis (any grade) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-pancreatitis-severe", "adverse-event", "The rate of immune-mediated pancreatitis (grade 3 or 4) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-sarcoidosis", "adverse-event", "The rate of immune-mediated sarcoidosis (any grade) was 1% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-sarcoidosis-severe", "adverse-event", "The rate of immune-mediated sarcoidosis (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-severe-skin-reactions", "adverse-event", "The rate of immune-mediated severe skin reactions (any grade) was 3.1% with pembrolizumab and 0.6% with placebo.", immuneLimit);
kn("p65-kn-immune-severe-skin-reactions-severe", "adverse-event", "The rate of immune-mediated severe skin reactions (grade 3 or 4) was 2.9% with pembrolizumab and 0.6% with placebo.", immuneLimit);
kn("p65-kn-immune-thyroiditis", "adverse-event", "The rate of immune-mediated thyroiditis (any grade) was 1.7% with pembrolizumab and 0.4% with placebo.", immuneLimit);
kn("p65-kn-immune-thyroiditis-severe", "adverse-event", "The rate of immune-mediated thyroiditis (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-type-one-diabetes-mellitus", "adverse-event", "The rate of immune-mediated type 1 diabetes mellitus (any grade) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-type-one-diabetes-mellitus-severe", "adverse-event", "The rate of immune-mediated type 1 diabetes mellitus (grade 3 or 4) was 0.4% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-uveitis", "adverse-event", "The rate of immune-mediated uveitis (any grade) was 0.2% with pembrolizumab and 0% with placebo.", immuneLimit);
kn("p65-kn-immune-uveitis-severe", "adverse-event", "The rate of immune-mediated uveitis (grade 3 or 4) was 0% with pembrolizumab and 0% with placebo.", immuneLimit);
