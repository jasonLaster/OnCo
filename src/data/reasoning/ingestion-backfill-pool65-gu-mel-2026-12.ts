import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC } from "./metastatic-prostate/situations";
import { PROSTATE } from "./prostate-localised/situations";
import { high } from "./nmibc-treatment/situations";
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

const metastatic = addition([
  { id: "p65-stop-md", n: 2992, overlapsWith: ["chaarted-itt", "stampede-abiraterone"], description: "STOpCaP metastatic docetaxel analysis across CHAARTED, GETUG-15 and STAMPEDE." },
  { id: "p65-stop-mb", n: 2740, overlapsWith: ["p65-stop-md"], description: "Metastatic bisphosphonate comparisons, sharing STAMPEDE participants with the docetaxel analysis." },
  { id: "p65-stop-mz", n: 2462, containedIn: "p65-stop-mb", description: "Metastatic trials of zoledronic acid." },
  { id: "p65-stop-mc", containedIn: "p65-stop-mb", description: "The one metastatic trial of sodium clodronate." },
]);
const local = addition([
  { id: "p65-stop-ldf", n: 2348, description: "STOpCaP non-metastatic docetaxel trials reporting failure-free survival." },
  { id: "p65-stop-ld", n: 2121, containedIn: "p65-stop-ldf", description: "Three of the four non-metastatic docetaxel trials reported overall survival." },
  { id: "p65-stop-lb", n: 4079, overlapsWith: ["p65-stop-ldf"], description: "Non-metastatic bisphosphonate comparisons, including STAMPEDE." },
  { id: "p65-stop-lz", n: 3608, containedIn: "p65-stop-lb", description: "Non-metastatic trials of zoledronic acid." },
]);
const melanoma = addition([
  { id: "p65-rcm", n: 3165, description: "Equivocal lesions in the Italian randomised confocal microscopy trial, NCT04789421. Melanoma was suspected at enrolment." },
  { id: "p65-rcm-excised", n: 2392, containedIn: "p65-rcm", description: "Lesions excised at baseline or follow-up, Table 3." },
  { id: "p65-rcm-follow", n: 853, containedIn: "p65-rcm", overlapsWith: ["p65-rcm-excised"], description: "Digital follow-up after adjunctive microscopy." },
  { id: "p65-rcm-short", n: 564, containedIn: "p65-rcm-follow", description: "Short-term digital follow-up." },
  { id: "p65-rcm-long", n: 289, containedIn: "p65-rcm-follow", description: "Long-term digital follow-up." },
]);
const bladder = addition([
  { id: "p65-crest-all", trial: "nct04165317", n: 1055, overlapsWith: ["nmibc-crest"], description: "All three randomised CREST arms." },
  { id: "p65-crest-bc", containedIn: "p65-crest-all", overlapsWith: ["nmibc-crest"], description: "Arms B and C share the maintenance BCG control with the primary comparison." },
  { id: "p65-crest-cis", containedIn: "nmibc-crest", description: "Carcinoma in situ at entry, with or without papillary tumours, arms A and C." },
  { id: "p65-crest-t1", containedIn: "nmibc-crest", overlapsWith: ["p65-crest-cis"], description: "T1 at entry with or without carcinoma in situ, arms A and C." },
  { id: "p65-crest-responders", containedIn: "p65-crest-cis", description: "Patients with a documented complete response." },
  { id: "p65-crest-safe", n: 1047, containedIn: "p65-crest-all", overlapsWith: ["nmibc-crest", "p65-crest-bc"], description: "CREST treated population. Arm A included 350 patients, arm B 348 and arm C 349. Each comparison names its two arms." },
]);

const additions: Record<string, SliceAddition> = {
  "metastatic-prostate": metastatic,
  "prostate-localised": local,
  "melanoma-io": melanoma,
  "nmibc-treatment": bladder,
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

// STOpCaP pooled trial results. Keep the standard-care assumptions visible.
const strategy = (id: string, qualifier: string): InterventionItem => ({ kind: "strategy", id, qualifier });
const standard = strategy("standard-care", "Background care as defined in each trial");
const bisphosphonates = strategy("bisphosphonates", "Sodium clodronate or zoledronic acid");
const docM = report(metastatic, MHSPC, ["docetaxel", standard], [standard]);
const docL = report(local, PROSTATE, ["docetaxel", standard], [standard]);
const bisM = report(metastatic, MHSPC, [bisphosphonates, standard], [standard]);
const bisL = report(local, PROSTATE, [bisphosphonates, standard], [standard]);
const zolM = report(metastatic, MHSPC, ["zoledronic-acid", standard], [standard]);
const zolL = report(local, PROSTATE, ["zoledronic-acid", standard], [standard]);
const clodM = report(metastatic, MHSPC, [strategy("sodium-clodronate", "Oral sodium clodronate"), standard], [standard]);
const docLimit = "This pooled estimate uses trial summaries. Sparse subgroup data precluded a reliable comparison by disease burden.";
const failureM = "Failure definitions varied. CHAARTED contributed time to hormone-refractory disease and STAMPEDE counted prostate cancer deaths only.";
const localLimit = "Only about half of the eligible non-metastatic participants contributed survival data. The interval allows benefit or harm.";
const failureL = "In non-metastatic disease, GETUG-12 counted salvage treatment and STAMPEDE counted only prostate cancer deaths. The paper gives inconsistent eligible totals but agrees on the analysed sample.";
const bisLimit = "A single positive sodium clodronate trial influenced this pooled estimate. It cannot establish a benefit for every bisphosphonate.";
const bisLocal = "Only four non-metastatic trials contributed survival results. The interval allows benefit or harm.";
const zolLimit = "This estimate excludes sodium clodronate. Its interval includes both benefit and harm.";
const clodLimit = "One trial contributed this estimate. It also appears in the pooled bisphosphonate result.";
const absoluteLimit = "The authors applied the hazard ratio to an assumed baseline rate. The absolute change depends on that assumption.";

docM("p65-stop-md-hr", "overall-survival", "In metastatic hormone-sensitive prostate cancer, adding docetaxel to standard care gave a hazard ratio for death of 0.77 (95% CI 0.68 to 0.87).", docLimit, "review");
docM("p65-stop-md-absolute", "overall-survival", "For metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added docetaxel was +9 percentage points (95% CI 5 to 14), assuming 40% with standard care.", absoluteLimit, "review");
docM("p65-stop-mdf-hr", "biochemical-or-clinical-failure", "In metastatic hormone-sensitive prostate cancer, adding docetaxel to standard care gave a hazard ratio for failure of 0.64 (95% CI 0.58 to 0.7).", failureM, "review");
docM("p65-stop-mdf-absolute", "biochemical-or-clinical-failure", "For metastatic hormone-sensitive prostate cancer, the estimated change in four-year failure-free survival with added docetaxel was +16 percentage points (95% CI 12 to 19), assuming 20% with standard care.", absoluteLimit, "review");
docL("p65-stop-ld-hr", "overall-survival", "In non-metastatic hormone-sensitive prostate cancer, adding docetaxel to standard care gave a hazard ratio for death of 0.87 (95% CI 0.69 to 1.09).", localLimit, "review", { imprecise: imprecision });
docL("p65-stop-ld-absolute", "overall-survival", "For non-metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added docetaxel was +2 percentage points (95% CI -2 to 7), assuming 80% with standard care.", absoluteLimit, "review");
docL("p65-stop-ldf-hr", "biochemical-or-clinical-failure", "In non-metastatic hormone-sensitive prostate cancer, adding docetaxel to standard care gave a hazard ratio for failure of 0.7 (95% CI 0.61 to 0.81).", failureL, "review");
docL("p65-stop-ldf-absolute", "biochemical-or-clinical-failure", "For non-metastatic hormone-sensitive prostate cancer, the estimated change in four-year failure-free survival with added docetaxel was +8 percentage points (95% CI 5 to 10), assuming 70% with standard care.", absoluteLimit, "review");
bisM("p65-stop-mb-hr", "overall-survival", "In metastatic hormone-sensitive prostate cancer, adding bisphosphonates to standard care gave a hazard ratio for death of 0.88 (95% CI 0.79 to 0.98).", bisLimit, "review");
bisM("p65-stop-mb-absolute", "overall-survival", "For metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added bisphosphonates was +5 percentage points (95% CI 1 to 8), assuming 40% with standard care.", absoluteLimit, "review");
zolM("p65-stop-mz-hr", "overall-survival", "In metastatic hormone-sensitive prostate cancer, adding zoledronic acid to standard care gave a hazard ratio for death of 0.94 (95% CI 0.83 to 1.07).", zolLimit, "review", { imprecise: imprecision });
zolM("p65-stop-mz-absolute", "overall-survival", "For metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added zoledronic acid was +2 percentage points (95% CI -3 to 7), assuming 40% with standard care.", absoluteLimit, "review");
clodM("p65-stop-mc-hr", "overall-survival", "In metastatic hormone-sensitive prostate cancer, adding sodium clodronate to standard care gave a hazard ratio for death of 0.77 (95% CI 0.6 to 0.98).", clodLimit, "review");
bisL("p65-stop-lb-hr", "overall-survival", "In non-metastatic hormone-sensitive prostate cancer, adding bisphosphonates to standard care gave a hazard ratio for death of 1.03 (95% CI 0.89 to 1.18).", bisLocal, "review", { imprecise: imprecision });
bisL("p65-stop-lb-absolute", "overall-survival", "For non-metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added bisphosphonates was a decrease of 1 percentage point (95% CI -3 to 2), assuming 80% with standard care.", absoluteLimit, "review");
zolL("p65-stop-lz-hr", "overall-survival", "In non-metastatic hormone-sensitive prostate cancer, adding zoledronic acid to standard care gave a hazard ratio for death of 0.98 (95% CI 0.82 to 1.16).", zolLimit, "review", { imprecise: imprecision });
zolL("p65-stop-lz-absolute", "overall-survival", "For non-metastatic hormone-sensitive prostate cancer, the estimated change in four-year overall survival with added zoledronic acid was 0 percentage points (95% CI -3 to 3), assuming 80% with standard care.", absoluteLimit, "review");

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

// CREST. Keep induction only distinct from induction plus maintenance.
const maintenance: InterventionItem = { kind: "drug", id: "bcg-intravesical", qualifier: "Induction and maintenance" };
const induction: InterventionItem = { kind: "drug", id: "bcg-intravesical", qualifier: "Induction only" };
const crestA = report(bladder, high, ["sasanlimab", maintenance], [maintenance]);
const crestB = report(bladder, high, ["sasanlimab", induction], [maintenance]);
const crestAB = report(bladder, high, ["sasanlimab", maintenance], ["sasanlimab", induction]);
const efsLimit = "The composite includes persistent carcinoma in situ, recurrence, progression and death. Central review gave a less precise estimate.";
const centralLimit = "This sensitivity analysis used retrospective central review. Its interval includes no difference.";
const bLimit = "This secondary comparison both added sasanlimab and omitted maintenance BCG. It cannot isolate the effect of either change.";
const subLimit = "The prespecified groups overlap. The paper does not report an interaction test establishing a different effect by stage.";
const interimLimit = "Few deaths had occurred at this interim analysis and median survival had not been reached.";
const crLimit = "This analysis covers patients with carcinoma in situ at entry. Response at any time does not establish how long it lasted.";
const confirmLimit = "Only patients with an investigator-assessed complete response contribute. Treatment may affect who enters this group.";
const qolLimit = "This is the change among questionnaire respondents at the end of treatment. The difference fell below the study threshold for clinical importance.";
const exposure = "Duration and completion describe treatment delivery. Patients could leave treatment because of toxicity or lack of efficacy.";
const safeLimit = "These descriptive results count treated patients. Treatment exposure differed and investigators judged whether events were related.";
const abLimit = "Both groups received sasanlimab. Their BCG schedules differed, and the comparison cannot isolate the risk from sasanlimab.";

crestA("p65-crest-efs", "event-free-survival", "Adding sasanlimab to induction and maintenance BCG reduced the hazard of an investigator-assessed event (hazard ratio 0.68, 95% CI 0.49 to 0.94).", efsLimit, "effect");
crestA("p65-crest-central", "event-free-survival", "On blinded central review the hazard ratio for an event with added sasanlimab was 0.75 (95% CI 0.52 to 1.06), missing the significance threshold.", centralLimit, "effect", { imprecise: imprecision });
crestB("p65-crest-induction", "event-free-survival", "Sasanlimab with induction BCG alone versus induction and maintenance BCG gave an event hazard ratio of 1.16 (95% CI 0.87 to 1.55).", bLimit, "effect", { imprecise: imprecision });
crestA("p65-crest-consistency", "event-free-survival", "The investigators described consistent event-free survival findings across prespecified regions and tumour stages.", subLimit);
crestA("p65-crest-cis-hr", "event-free-survival", "Among patients with carcinoma in situ, adding sasanlimab to induction and maintenance BCG gave an event hazard ratio of 0.53 (95% CI 0.29 to 0.98).", subLimit, "subgroup");
crestA("p65-crest-cis-rate", "event-free-survival", "Among patients with carcinoma in situ, estimated event-free survival at 36 months was 83% with sasanlimab plus induction and maintenance BCG versus 71.8% with BCG alone.", subLimit);
crestA("p65-crest-t1-hr", "event-free-survival", "Among patients with T1 disease, adding sasanlimab to induction and maintenance BCG gave an event hazard ratio of 0.63 (95% CI 0.41 to 0.96).", subLimit, "subgroup");
crestA("p65-crest-t1-rate", "event-free-survival", "Among patients with T1 disease, estimated event-free survival at 36 months was 81.3% with sasanlimab plus induction and maintenance BCG versus 72.2% with BCG alone.", subLimit);
crestA("p65-crest-os-a", "overall-survival", "Sasanlimab plus BCG induction and maintenance versus induction and maintenance BCG gave an interim hazard ratio for death of 1.13 (95% CI 0.68 to 1.87).", interimLimit, "effect", { immature: interimLimit, imprecise: imprecision });
crestB("p65-crest-os-b", "overall-survival", "Sasanlimab plus BCG induction only versus induction and maintenance BCG gave an interim hazard ratio for death of 1.07 (95% CI 0.64 to 1.79).", interimLimit, "effect", { immature: interimLimit, imprecise: imprecision });
crestA("p65-crest-cr", "complete-response", "Among patients with carcinoma in situ at entry, 89.8% had a complete response with sasanlimab plus induction and maintenance BCG versus 85.2% with induction and maintenance BCG alone.", crLimit);
crestA("p65-crest-cr-confirm", "complete-response", "Central review confirmed the biopsy in 86.6% of investigator-assessed complete responses with added sasanlimab and 85.7% with BCG alone.", confirmLimit, "rate", { subgroup: confirmLimit });
crestA("p65-crest-cr-duration", "complete-response", "Among complete responders, the estimated chances of remaining in response at 36 months were 91.7% with added sasanlimab and 67.7% with BCG alone.", confirmLimit, "rate", { subgroup: confirmLimit });
crestA("p65-crest-qol", "quality-of-life", "Mean global health scores changed by −5.7 points with added sasanlimab and −1.0 point with BCG alone by the end of treatment.", qolLimit);
crestAB("p65-crest-sas-duration", "treatment-received", "Duration of sasanlimab treatment had a median of 80.3 weeks with sasanlimab plus BCG induction and maintenance versus 84.8 weeks with sasanlimab plus BCG induction only.", exposure);
crestA("p65-crest-bcg-duration", "treatment-received", "Duration of BCG treatment had a median of 98.1 weeks with sasanlimab plus BCG induction and maintenance versus 98.9 weeks with BCG induction and maintenance.", exposure);
crestA("p65-crest-bcg-doses", "treatment-received", "Number of BCG doses had a median of 18 doses with sasanlimab plus BCG induction and maintenance versus 21 doses with BCG induction and maintenance.", exposure);
crestAB("p65-crest-sas-complete", "treatment-received", "The rate of completion of sasanlimab was 46.3% with sasanlimab plus BCG induction and maintenance and 45.7% with sasanlimab plus BCG induction only.", exposure);
crestAB("p65-crest-sas-stop", "treatment-discontinuation", "The rate of sasanlimab discontinuation due to adverse events was 31.8% with sasanlimab plus BCG induction and maintenance and 25% with sasanlimab plus BCG induction only.", abLimit);
crestA("p65-crest-bcg-complete", "treatment-received", "The rate of completion of induction and maintenance BCG was 48.6% with sasanlimab plus BCG induction and maintenance and 57.8% with BCG induction and maintenance.", exposure);
crestA("p65-crest-trae-a", "adverse-event", "The rate of any treatment-related adverse event was 87.1% with sasanlimab plus BCG induction and maintenance and 70.2% with BCG induction and maintenance.", safeLimit);
crestB("p65-crest-trae-b", "adverse-event", "The rate of any treatment-related adverse event was 79% with sasanlimab plus BCG induction only and 70.2% with BCG induction and maintenance.", safeLimit);
crestA("p65-crest-severe-a", "adverse-event", "The rate of grade 3 or higher treatment-related adverse events was 29.1% with sasanlimab plus BCG induction and maintenance and 6.3% with BCG induction and maintenance.", safeLimit);
crestB("p65-crest-severe-b", "adverse-event", "The rate of grade 3 or higher treatment-related adverse events was 21.8% with sasanlimab plus BCG induction only and 6.3% with BCG induction and maintenance.", safeLimit);
crestAB("p65-crest-sas-related", "treatment-discontinuation", "The rate of sasanlimab discontinuation due to treatment-related adverse events was 26.3% with sasanlimab plus BCG induction and maintenance and 16.7% with sasanlimab plus BCG induction only.", abLimit);
crestA("p65-crest-bcg-a", "treatment-discontinuation", "The rate of BCG discontinuation due to treatment-related adverse events was 16.9% with sasanlimab plus BCG induction and maintenance and 8.6% with BCG induction and maintenance.", safeLimit);
crestB("p65-crest-bcg-b", "treatment-discontinuation", "The rate of BCG discontinuation due to treatment-related adverse events was 2.3% with sasanlimab plus BCG induction only and 8.6% with BCG induction and maintenance.", safeLimit);
crestAB("p65-crest-immune", "adverse-event", "The rate of any immune-related adverse event was 42.6% with sasanlimab plus BCG induction and maintenance and 46.8% with sasanlimab plus BCG induction only.", abLimit);
crestAB("p65-crest-immune-severe", "adverse-event", "The rate of grade 3 or higher immune-related adverse events was 15.7% with sasanlimab plus BCG induction and maintenance and 14.1% with sasanlimab plus BCG induction only.", abLimit);
crestAB("p65-crest-thyroid", "adverse-event", "The rate of immune-related thyroid disorders was 17.7% with sasanlimab plus BCG induction and maintenance and 20.4% with sasanlimab plus BCG induction only.", abLimit);
crestAB("p65-crest-rash", "adverse-event", "The rate of immune-related rash was 13.1% with sasanlimab plus BCG induction and maintenance and 13.8% with sasanlimab plus BCG induction only.", abLimit);
crestAB("p65-crest-hepatitis", "adverse-event", "The rate of grade 3 or 4 immune-related hepatitis was 3.4% with sasanlimab plus BCG induction and maintenance and 3.2% with sasanlimab plus BCG induction only.", abLimit);
crestAB("p65-crest-injection", "adverse-event", "The rate of grade 1 injection site reactions related to sasanlimab was 2.3% with sasanlimab plus BCG induction and maintenance and 3.7% with sasanlimab plus BCG induction only.", abLimit);
crestA("p65-crest-a-dysuria", "adverse-event", "Treatment-related painful urination of any grade was reported in 29.4% with sasanlimab plus BCG induction and maintenance and 32.1% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-dysuria-severe", "adverse-event", "Grade 3 or higher treatment-related painful urination was reported in 0 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-dysuria", "adverse-event", "Treatment-related painful urination of any grade was reported in 13.2% with sasanlimab plus BCG induction only and 32.1% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-dysuria-severe", "adverse-event", "Grade 3 or higher treatment-related painful urination was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-frequency", "adverse-event", "Treatment-related frequent urination of any grade was reported in 22.9% with sasanlimab plus BCG induction and maintenance and 18.9% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-frequency-severe", "adverse-event", "Grade 3 or higher treatment-related frequent urination was reported in 0 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-frequency", "adverse-event", "Treatment-related frequent urination of any grade was reported in 7.8% with sasanlimab plus BCG induction only and 18.9% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-frequency-severe", "adverse-event", "Grade 3 or higher treatment-related frequent urination was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-haematuria", "adverse-event", "Treatment-related blood in the urine of any grade was reported in 20.9% with sasanlimab plus BCG induction and maintenance and 20.1% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-haematuria-severe", "adverse-event", "Grade 3 or higher treatment-related blood in the urine was reported in 4% with sasanlimab plus BCG induction and maintenance and 3.2% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-haematuria", "adverse-event", "Treatment-related blood in the urine of any grade was reported in 8.9% with sasanlimab plus BCG induction only and 20.1% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-haematuria-severe", "adverse-event", "Grade 3 or higher treatment-related blood in the urine was reported in 1.4% with sasanlimab plus BCG induction only and 3.2% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-uti", "adverse-event", "Treatment-related urinary tract infection of any grade was reported in 19.1% with sasanlimab plus BCG induction and maintenance and 20.1% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-uti-severe", "adverse-event", "Grade 3 or higher treatment-related urinary tract infection was reported in 2% with sasanlimab plus BCG induction and maintenance and 0.6% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-uti", "adverse-event", "Treatment-related urinary tract infection of any grade was reported in 8% with sasanlimab plus BCG induction only and 20.1% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-uti-severe", "adverse-event", "Grade 3 or higher treatment-related urinary tract infection was reported in 0.6% with sasanlimab plus BCG induction only and 0.6% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-lipase", "adverse-event", "Treatment-related increased lipase of any grade was reported in 61 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-lipase-severe", "adverse-event", "Grade 3 or higher treatment-related increased lipase was reported in 21 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-lipase", "adverse-event", "Treatment-related increased lipase of any grade was reported in 42 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-lipase-severe", "adverse-event", "Grade 3 or higher treatment-related increased lipase was reported in 5 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-fever", "adverse-event", "Treatment-related fever of any grade was reported in 15.4% with sasanlimab plus BCG induction and maintenance and 11.7% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-fever-severe", "adverse-event", "Grade 3 or higher treatment-related fever was reported in 1 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-fever", "adverse-event", "Treatment-related fever of any grade was reported in 10.1% with sasanlimab plus BCG induction only and 11.7% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-fever-severe", "adverse-event", "Grade 3 or higher treatment-related fever was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-hypothyroidism", "adverse-event", "Treatment-related hypothyroidism of any grade was reported in 50 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-hypothyroidism-severe", "adverse-event", "Grade 3 or higher treatment-related hypothyroidism was reported in 2 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-hypothyroidism", "adverse-event", "Treatment-related hypothyroidism of any grade was reported in 44 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-hypothyroidism-severe", "adverse-event", "Grade 3 or higher treatment-related hypothyroidism was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-amylase", "adverse-event", "Treatment-related increased amylase of any grade was reported in 41 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-amylase-severe", "adverse-event", "Grade 3 or higher treatment-related increased amylase was reported in 8 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-amylase", "adverse-event", "Treatment-related increased amylase of any grade was reported in 33 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-amylase-severe", "adverse-event", "Grade 3 or higher treatment-related increased amylase was reported in 3 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-alt", "adverse-event", "Treatment-related increased alanine aminotransferase of any grade was reported in 10.9% with sasanlimab plus BCG induction and maintenance and 1.7% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-alt-severe", "adverse-event", "Grade 3 or higher treatment-related increased alanine aminotransferase was reported in 2.3% with sasanlimab plus BCG induction and maintenance and 0.3% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-alt", "adverse-event", "Treatment-related increased alanine aminotransferase of any grade was reported in 6.9% with sasanlimab plus BCG induction only and 1.7% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-alt-severe", "adverse-event", "Grade 3 or higher treatment-related increased alanine aminotransferase was reported in 0.6% with sasanlimab plus BCG induction only and 0.3% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-cystitis", "adverse-event", "Treatment-related cystitis of any grade was reported in 10.9% with sasanlimab plus BCG induction and maintenance and 8.6% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-cystitis-severe", "adverse-event", "Grade 3 or higher treatment-related cystitis was reported in 1 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-cystitis", "adverse-event", "Treatment-related cystitis of any grade was reported in 2.9% with sasanlimab plus BCG induction only and 8.6% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-cystitis-severe", "adverse-event", "Grade 3 or higher treatment-related cystitis was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-ast", "adverse-event", "Treatment-related increased aspartate aminotransferase of any grade was reported in 10.6% with sasanlimab plus BCG induction and maintenance and 1.4% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-ast-severe", "adverse-event", "Grade 3 or higher treatment-related increased aspartate aminotransferase was reported in 7 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-ast", "adverse-event", "Treatment-related increased aspartate aminotransferase of any grade was reported in 6% with sasanlimab plus BCG induction only and 1.4% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-ast-severe", "adverse-event", "Grade 3 or higher treatment-related increased aspartate aminotransferase was reported in 4 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-urgency", "adverse-event", "Treatment-related urinary urgency of any grade was reported in 10.3% with sasanlimab plus BCG induction and maintenance and 10.6% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-urgency-severe", "adverse-event", "Grade 3 or higher treatment-related urinary urgency was reported in 0 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-urgency", "adverse-event", "Treatment-related urinary urgency of any grade was reported in 3.2% with sasanlimab plus BCG induction only and 10.6% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-urgency-severe", "adverse-event", "Grade 3 or higher treatment-related urinary urgency was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-fatigue", "adverse-event", "Treatment-related fatigue of any grade was reported in 10% with sasanlimab plus BCG induction and maintenance and 3.2% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-fatigue-severe", "adverse-event", "Grade 3 or higher treatment-related fatigue was reported in 1 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-fatigue", "adverse-event", "Treatment-related fatigue of any grade was reported in 7.5% with sasanlimab plus BCG induction only and 3.2% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-fatigue-severe", "adverse-event", "Grade 3 or higher treatment-related fatigue was reported in 1 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-pruritus", "adverse-event", "Treatment-related itching of any grade was reported in 9.7% with sasanlimab plus BCG induction and maintenance and 0.3% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-pruritus-severe", "adverse-event", "Grade 3 or higher treatment-related itching was reported in 0 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-pruritus", "adverse-event", "Treatment-related itching of any grade was reported in 10.6% with sasanlimab plus BCG induction only and 0.3% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-pruritus-severe", "adverse-event", "Grade 3 or higher treatment-related itching was reported in 1 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-asthenia", "adverse-event", "Treatment-related weakness of any grade was reported in 7.7% with sasanlimab plus BCG induction and maintenance and 2.6% with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-asthenia-severe", "adverse-event", "Grade 3 or higher treatment-related weakness was reported in 1 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-asthenia", "adverse-event", "Treatment-related weakness of any grade was reported in 5.5% with sasanlimab plus BCG induction only and 2.6% with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-asthenia-severe", "adverse-event", "Grade 3 or higher treatment-related weakness was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-hyperthyroidism", "adverse-event", "Treatment-related hyperthyroidism of any grade was reported in 27 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestA("p65-crest-a-hyperthyroidism-severe", "adverse-event", "Grade 3 or higher treatment-related hyperthyroidism was reported in 0 patients with sasanlimab plus BCG induction and maintenance and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-hyperthyroidism", "adverse-event", "Treatment-related hyperthyroidism of any grade was reported in 26 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-b-hyperthyroidism-severe", "adverse-event", "Grade 3 or higher treatment-related hyperthyroidism was reported in 0 patients with sasanlimab plus BCG induction only and 0 patients with induction and maintenance BCG alone.", safeLimit);
crestB("p65-crest-fatal", "adverse-event", "Two treatment-related deaths occurred with sasanlimab and induction BCG alone, one from bacterial pneumonia and one from myocarditis. None occurred with induction and maintenance BCG alone.", safeLimit);
crestAB("p65-crest-steroids", "treatment-received", "Systemic corticosteroids were given to 69 patients on sasanlimab with induction and maintenance BCG and 70 on sasanlimab with induction alone.", abLimit);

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
