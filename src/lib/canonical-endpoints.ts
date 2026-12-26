import type { CANONICAL_ENDPOINTS, GROUP_CHARACTERISTICS } from "./paper-result-v2";
import type { Endpoint } from "./reasoning/argument-schema";

/**
 * ONE CANONICAL ENDPOINT TABLE for schema v3 (docs/proposals/schema-v3-taxonomies.md).
 *
 * Two vocabularies name outcomes today and neither knows the other:
 * - version 2 of the publication result (`CANONICAL_ENDPOINTS` in src/lib/paper-result-v2.ts) uses short codes such
 *   as `os`, `pfs` and `orr` on each paper's endpoint registry;
 * - the argument graph (`ENDPOINTS` in src/lib/reasoning/argument-schema.ts) uses long slugs such as
 *   `overall-survival` on claims, bindings and compositions.
 *
 * This table holds both, one row per outcome, with a bijection between `code` and `slug`. A row marks where its names
 * come from (`origin`): `both` when each vocabulary already names it, `v2` or `argument` when only one does (the other
 * name is proposed here), and `v3` for an outcome neither names yet. Nothing reads the table yet; it is additive, so
 * the two existing lists stay as they are until the v3 migration moves their readers here.
 *
 * Each row also says:
 * - `family`: the kind of outcome. Argument slugs keep the family `ENDPOINT_FAMILY` gives them, so a line still answers
 *   a doubt on another line only when both measure the same kind of outcome.
 * - `directionOfBenefit`: which way the endpoint's own quantity reads. A survival, free-of or time-to quantity reads
 *   higher-is-better; a count or share of events, harms or deaths reads lower-is-better; an unordered category, a time on
 *   treatment or a receipt of care is neutral. Effect estimates need their own event definition and comparison order.
 * - `isSurrogateFor`: the later endpoints a reader may be tempted to read this one as standing in for. Being listed is
 *   a warning, not evidence: whether a surrogate is valid depends on the setting and needs a claim of its own.
 * - `broader`: a more general row this one is a case of (breast cancer mortality is a cancer mortality). Results on
 *   the two are never pooled automatically.
 * - `definition` and `excludes`: what the row counts and the near neighbours it does not, so a reviewer can tell
 *   `pr` from `orr` and `ae-death` from `early-death`. The publication's own definition still governs each result.
 */

export const ENDPOINT_FAMILIES = ["death", "event", "response", "harm", "function", "care", "detection", "biomarker"] as const;
export type EndpointFamily = (typeof ENDPOINT_FAMILIES)[number];
export const DIRECTIONS_OF_BENEFIT = ["higher-is-better", "lower-is-better", "neutral"] as const;
export type DirectionOfBenefit = (typeof DIRECTIONS_OF_BENEFIT)[number];
/** Where a row's names come from: both vocabularies, one of them, or neither (new in v3). */
export const ENDPOINT_ORIGINS = ["both", "v2", "argument", "v3"] as const;
export type EndpointOrigin = (typeof ENDPOINT_ORIGINS)[number];

export type CanonicalEndpointDef<C extends string = string, S extends string = string> = {
  readonly code: C;
  readonly slug: S;
  readonly family: EndpointFamily;
  readonly directionOfBenefit: DirectionOfBenefit;
  readonly origin: EndpointOrigin;
  readonly definition: string;
  readonly excludes: readonly string[];
  readonly isSurrogateFor?: readonly string[];
  readonly broader?: string;
};

const H = "higher-is-better", L = "lower-is-better", N = "neutral";
type More = { isSurrogateFor?: readonly string[]; broader?: string };
function row<const C extends string, const S extends string>(
  code: C, slug: S, family: EndpointFamily, directionOfBenefit: DirectionOfBenefit, origin: EndpointOrigin,
  definition: string, excludes: readonly string[], more: More = {},
): CanonicalEndpointDef<C, S> {
  return { code, slug, family, directionOfBenefit, origin, definition, excludes, ...more };
}

export const CANONICAL_ENDPOINT_TABLE = [
  // Death.
  row("os", "overall-survival", "death", H, "both", "Time from the stated origin to death from any cause, or the share alive at a landmark.",
    ["Death from one named cause (css, cancer-mortality)", "Deaths counted with no time to event (all-cause-mortality)"]),
  row("css", "disease-specific-survival", "death", H, "both", "Time to death from the index cancer, with deaths from other causes censored or competing.",
    ["Death from any cause (os)", "Death from a different cancer"]),
  row("all-cause-mortality", "all-cause-mortality", "death", L, "both", "Deaths from any cause counted as a share or rate, not timed from an origin.",
    ["Time to death (os)"]),
  row("cancer-mortality", "cancer-mortality", "death", L, "both", "Deaths from cancer counted as a share or rate.",
    ["Deaths from any cause (all-cause-mortality)", "Deaths from other causes (other-cause-mortality)"]),
  row("other-cause-mortality", "other-cause-mortality", "death", L, "both", "Deaths from causes other than the cancer studied.",
    ["Cancer deaths (cancer-mortality)"]),
  row("breast-cancer-mortality", "breast-cancer-mortality", "death", L, "argument", "Deaths from breast cancer.",
    ["Deaths from other cancers or other causes"], { broader: "cancer-mortality" }),
  row("prostate-cancer-mortality", "prostate-cancer-mortality", "death", L, "argument", "Deaths from prostate cancer.",
    ["Deaths from other cancers or other causes"], { broader: "cancer-mortality" }),
  row("early-death", "early-death", "death", L, "argument", "Death within an early window after diagnosis or the start of treatment, as the publication sets the window.",
    ["Death at any time (os)", "Death attributed to treatment (ae-death)"]),
  row("non-relapse-mortality", "non-relapse-mortality", "death", L, "v3", "Death without a preceding relapse or progression, with relapse as a competing event (transplant and cellular therapy studies).",
    ["Deaths after relapse", "Deaths from any cause (os)"]),

  // Disease events: progression, recurrence, metastasis, and survival free of them.
  row("pfs", "progression-free-survival", "event", H, "both", "Time to disease progression or death from any cause.",
    ["Imaging-only progression the publication calls radiographic (rpfs)", "Progression with deaths censored (ttp)"], { isSurrogateFor: ["os"] }),
  row("rpfs", "radiographic-progression-free-survival", "event", H, "both", "Time to imaging-based progression or death (metastatic prostate cancer).",
    ["PSA progression (psa-progression)", "Clinical progression without imaging (clinical-progression)"], { isSurrogateFor: ["os"] }),
  row("pfs2", "second-progression-free-survival", "event", H, "v2", "Time to progression on the next line of therapy, or death.",
    ["First progression (pfs)"], { isSurrogateFor: ["os"] }),
  row("dfs", "disease-free-survival", "event", H, "both", "Time to recurrence or death, as the publication defines it, from a point when no disease was evident.",
    ["Invasive events only (idfs)", "Distant events only (ddfs)"], { isSurrogateFor: ["os"] }),
  row("idfs", "invasive-disease-free-survival", "event", H, "both", "Time to invasive recurrence, invasive contralateral breast cancer, a second invasive primary cancer or death.",
    ["Non-invasive (in situ) events"], { isSurrogateFor: ["os"] }),
  row("ddfs", "distant-disease-free-survival", "event", H, "both", "Time to distant disease or death, as the publication defines it.",
    ["Local or regional recurrence"], { isSurrogateFor: ["os"] }),
  row("efs", "event-free-survival", "event", H, "both", "Time to any event the publication lists (progression that precludes surgery, recurrence, death), usually in a neoadjuvant or perioperative trial.",
    ["Recurrence counted only after surgery (rfs)"], { isSurrogateFor: ["os"] }),
  row("rfs", "recurrence-free-survival", "event", H, "both", "Time to recurrence or death.",
    ["Recurrence with deaths censored (ttr)"], { isSurrogateFor: ["os"] }),
  row("drfs", "distant-recurrence-free-survival", "event", H, "both", "Time to distant recurrence or death, as the publication defines it.",
    ["Local or regional recurrence"], { isSurrogateFor: ["os"] }),
  row("lrfs", "locoregional-recurrence-free", "event", H, "both", "Time free of local or locoregional recurrence, or the share free of it at a landmark.",
    ["Distant recurrence", "Local control at the treated site (local-control)"]),
  row("mfs", "metastasis-free-survival", "event", H, "both", "Time to metastasis or death.",
    ["Biochemical recurrence (bcrfs)"], { isSurrogateFor: ["os"] }),
  row("dmfs", "distant-metastasis-free-survival", "event", H, "v2", "Time to distant metastasis or death.",
    ["Local or regional recurrence"], { isSurrogateFor: ["os"] }),
  row("bcrfs", "biochemical-recurrence-free-survival", "event", H, "v2", "Time to biochemical (PSA) recurrence or death, as the publication defines it.",
    ["Clinical or radiographic recurrence", "PSA progression on treatment for advanced disease (psa-progression)"]),
  row("ffs", "failure-free-survival", "event", H, "v2", "Time to treatment failure as the publication defines it: progression, relapse, a new treatment or death.",
    ["Stopping treatment for any reason (ttf)"]),
  row("ttp", "time-to-progression", "event", H, "both", "Time to disease progression, with deaths without progression censored.",
    ["Progression or death (pfs)"]),
  row("ttr", "time-to-recurrence", "event", H, "both", "Time to recurrence, with deaths without recurrence censored.",
    ["Recurrence or death (rfs, dfs)"]),
  row("ttf", "time-to-treatment-failure", "event", H, "v2", "Time to stopping treatment for any reason, including progression, toxicity or death.",
    ["Time on treatment (treatment-duration)"]),
  row("tfst", "time-to-first-subsequent-therapy", "event", H, "both", "Time to the start of the next anticancer therapy, or death, as the publication defines it.",
    ["Receipt of later therapy without time (subsequent-anticancer-therapy)"]),
  row("recurrence", "recurrence", "event", L, "both", "Recurrence counted as a share or number, not timed.",
    ["Time to recurrence (ttr)"]),
  row("local-recurrence", "local-recurrence", "event", L, "both", "Recurrence at the site of the primary tumour.",
    ["Regional or distant recurrence"], { broader: "recurrence" }),
  row("distant-metastasis", "distant-metastasis", "event", L, "both", "Distant metastasis counted, excluding deaths without it.",
    ["Local or regional recurrence"]),
  row("cancer-incidence", "cancer-incidence", "event", L, "both", "New cancers diagnosed in a population, counted as a share or rate.",
    ["Recurrence of a treated cancer (recurrence)"]),
  row("cns-recurrence", "cns-recurrence", "event", L, "argument", "Recurrence in the brain or central nervous system as the site of first recurrence.",
    ["Recurrence at other sites"], { broader: "recurrence" }),
  row("axillary-recurrence", "axillary-recurrence", "event", L, "argument", "Recurrence in the axillary lymph nodes.",
    ["Breast or chest-wall recurrence"], { broader: "recurrence" }),
  row("locoregional-recurrence", "locoregional-recurrence", "event", L, "argument", "Local or regional recurrence counted.",
    ["Distant recurrence"], { broader: "recurrence" }),
  row("nipple-areola-recurrence", "nipple-areola-recurrence", "event", L, "argument", "Local recurrence in a retained nipple or areola.",
    ["Other local recurrences"], { broader: "local-recurrence" }),
  row("ipsilateral-breast-tumour-recurrence", "ipsilateral-breast-tumour-recurrence", "event", L, "argument", "Recurrence in the treated breast only.",
    ["Regional nodal failure"], { broader: "local-recurrence" }),
  row("contralateral-breast-cancer", "contralateral-breast-cancer", "event", L, "argument", "A new primary cancer in the opposite breast.",
    ["Recurrence of the first cancer"]),
  row("invasive-breast-cancer-recurrence-free-interval", "invasive-breast-cancer-recurrence-free-interval", "event", H, "argument",
    "Time free of invasive breast cancer recurrence or a new invasive breast cancer, with the composite's own denominator.",
    ["Non-breast second cancers and deaths without recurrence"]),
  row("breast-cancer-free-interval", "breast-cancer-free-interval", "event", H, "argument", "Time free of breast cancer recurrence or a new breast cancer.",
    ["Deaths without a breast cancer event"]),
  row("biochemical-or-clinical-failure", "biochemical-or-clinical-failure", "event", L, "argument", "Biochemical (PSA) or clinical failure after treatment of localised prostate cancer.",
    ["Deaths without failure"]),
  row("disease-related-treatment-failure", "disease-related-treatment-failure", "event", L, "argument", "Treatment failure caused by the disease, as the publication defines it.",
    ["Failure from toxicity or other causes"]),
  row("clinical-progression", "clinical-progression", "event", L, "argument", "Clinical progression counted, excluding deaths without it.",
    ["Imaging-defined progression (rpfs)", "PSA progression (psa-progression)"]),
  row("tme-free-survival", "tme-free-survival", "event", H, "argument", "Survival free of total mesorectal excision (organ preservation in rectal cancer).",
    ["Overall survival (os)"]),
  row("local-regrowth", "local-regrowth", "event", L, "argument", "Regrowth of a rectal tumour after a clinical complete response managed without surgery.",
    ["Distant metastasis"]),
  row("local-treatment-failure", "local-treatment-failure", "event", L, "argument", "Failure of local treatment, including failure to clear the original lesion.",
    ["A subsequent primary (second-primary)"]),
  row("local-treatment-success", "local-treatment-success", "event", H, "argument", "Success of local treatment, including clearance of the original lesion.",
    ["A subsequent primary (second-primary)"]),
  row("second-primary", "second-primary", "event", L, "argument", "A subsequent primary cancer, a different tumour from the first.",
    ["Recurrence of the first cancer"]),
  row("port-site-metastasis", "port-site-metastasis", "event", L, "argument", "Tumour deposits at surgical access sites.",
    ["Other metastases"]),
  row("local-control", "local-control", "event", H, "argument", "Freedom from progression or recurrence at the treated site (local) or region (locoregional), as the publication defines it.",
    ["Distant control", "Local recurrence counted as an event (local-recurrence)", "Local progression-free survival, which also counts deaths"]),
  row("psa-progression", "psa-progression", "event", L, "argument", "PSA progression by the publication's criteria (such as the Prostate Cancer Working Group), counted.",
    ["PSA progression-free survival, which also counts deaths", "A PSA fall (psa-response)", "Biochemical recurrence after local treatment (bcrfs)"]),
  row("time-to-psa-progression", "time-to-psa-progression", "event", H, "argument", "Time to PSA progression by the publication's criteria.",
    ["Progression counts (psa-progression)", "Composites that also count death"]),
  row("time-to-symptomatic-skeletal-event", "time-to-first-symptomatic-skeletal-event", "event", H, "v3", "Time to the first symptomatic skeletal event.",
    ["Event counts (symptomatic-skeletal-event)", "Composites that also count death"]),
  row("symptomatic-skeletal-event", "symptomatic-skeletal-event", "event", L, "v3", "A first symptomatic skeletal event as the publication defines it, counted.",
    ["Composites that also count death", "Skeletal-related events that count asymptomatic fractures"]),

  // Response.
  row("pcr", "pathologic-complete-response", "response", H, "both", "No residual invasive cancer at surgery after neoadjuvant therapy, by the publication's definition (such as ypT0/is ypN0).",
    ["Residual disease at or below a threshold (mpr)", "Residual cancer burden index (rcb)"], { isSurrogateFor: ["efs"] }),
  row("mpr", "major-pathologic-response", "response", H, "both", "Residual viable tumour at or below the publication's threshold at surgery. The paper determines whether this includes complete responses.",
    ["Complete response alone (pcr)"], { isSurrogateFor: ["efs"] }),
  row("rcb", "residual-cancer-burden", "response", L, "v2", "The residual cancer burden index or class after neoadjuvant therapy.",
    ["Pathologic complete response alone (pcr)"]),
  row("orr", "objective-response", "response", H, "both", "Complete or partial response.",
    ["Partial response alone (pr)", "Disease control, which adds stable disease (dcr)"], { isSurrogateFor: ["pfs", "os"] }),
  row("cr", "complete-response", "response", H, "both", "Complete response, or complete remission, by the publication's criteria.",
    ["Complete response with incomplete recovery pooled in (composite-complete-remission)", "Complete response or better (complete-response-or-better)"]),
  row("tumour-shrinkage", "tumour-shrinkage", "response", N, "argument", "Measurable tumour shrinkage regardless of response category.",
    ["Objective response"]),
  row("prescreening-biomarker-positivity", "prescreening-biomarker-positivity", "biomarker", N, "argument", "Meeting the marker threshold at prescreening.",
    ["Response after treatment"]),
  row("screening-entry", "screening-entry", "care", N, "argument", "Entry into further eligibility screening after prescreening.",
    ["Treatment receipt"]),
  row("cell-product-manufacture", "cell-product-manufacture", "care", N, "argument", "Production of a cellular therapy product.",
    ["Infusion"]),
  row("cell-engraftment", "cell-engraftment", "biomarker", N, "argument", "Engraftment of infused cells as graded by the study.",
    ["Persistence at follow-up"]),
  row("cell-persistence", "cell-persistence", "biomarker", N, "argument", "Continued detection of infused cells at follow-up.",
    ["Initial engraftment"]),
  row("time-to-peak-cells", "time-to-peak-cells", "biomarker", N, "argument", "Time from infusion to peak circulating cell levels.",
    ["Time to treatment"]),
  row("time-to-peak-cytokines", "time-to-peak-cytokines", "biomarker", N, "argument", "Time from administration to peak serum cytokine levels.",
    ["Graded adverse events"]),
  row("consent-withdrawal", "consent-withdrawal", "care", N, "argument", "Withdrawal of consent to participate in the study.",
    ["Treatment discontinuation"]),
  row("withdrawal-or-loss-to-follow-up", "withdrawal-or-loss-to-follow-up", "care", N, "argument", "Study withdrawal or loss to follow-up as a combined outcome.",
    ["Death"]),
  row("dcr", "disease-control", "response", H, "both", "Complete or partial response, or stable disease.",
    ["Stable disease alone (sd)"]),
  row("cbr", "clinical-benefit", "response", H, "both", "Complete or partial response, or stable disease lasting at least the period the publication sets.",
    ["Disease control without a duration (dcr)"]),
  row("bor", "best-overall-response", "response", N, "both", "The distribution of best overall response categories.",
    ["A single category (cr, pr, sd, pd)"]),
  row("dor", "duration-of-response", "response", H, "both", "Time from first response to progression or death, among responders.",
    ["Time to response (time-to-response)"]),
  row("pr", "partial-response", "response", N, "argument", "Partial response (or remission) as its own category, by the publication's criteria.",
    ["Complete or partial response together (orr)", "Very good partial response (vgpr)", "Partial response or better"]),
  row("sd", "stable-disease", "response", N, "argument", "Stable disease as the best overall response category.",
    ["Stable disease or better (dcr)", "Clinical benefit with a duration (cbr)"]),
  row("pd", "progressive-disease", "response", L, "argument", "Progressive disease as the best overall response category.",
    ["Progression events over follow-up (pfs, ttp, clinical-progression)"]),
  row("vgpr", "very-good-partial-response", "response", N, "v3", "Very good partial response as its own category (myeloma response criteria).",
    ["Very good partial response or better (vgpr-or-better)", "Partial response (pr)"]),
  row("vgpr-or-better", "very-good-partial-response-or-better", "response", H, "argument", "Very good partial response or any deeper response.",
    ["Very good partial response alone (vgpr)", "Complete response or better (complete-response-or-better)"]),
  row("complete-response-or-better", "complete-response-or-better", "response", H, "argument", "Complete response or stringent complete response.",
    ["Complete response alone (cr)"]),
  row("stringent-complete-response", "stringent-complete-response", "response", H, "argument", "Stringent complete response (myeloma response criteria).",
    ["Complete response (cr)"]),
  row("mrd-negativity", "mrd-negativity", "response", H, "both", "Undetectable minimal or measurable residual disease, excluding a fall in its level.",
    ["MRD negativity in complete responders only (mrd-negative-complete-response)"]),
  row("mrd-negative-complete-response", "mrd-negative-complete-response", "response", H, "argument", "Complete response with undetectable measurable residual disease.",
    ["MRD negativity regardless of response (mrd-negativity)"]),
  row("mmr", "major-molecular-response", "response", H, "argument", "BCR::ABL1 transcripts at or below the major molecular response level on the International Scale, as the publication defines it.",
    ["A deeper threshold reported separately (MR4, MR4.5)", "Complete cytogenetic response"]),
  row("composite-complete-remission", "composite-complete-remission", "response", H, "v3", "Complete remission pooled with complete remission with incomplete haematological or count recovery, as the publication pools them.",
    ["Complete remission alone (cr)"]),
  row("hcg-normalisation", "hcg-normalisation", "response", H, "argument", "Normalisation of the blood hCG level (gestational trophoblastic neoplasia).",
    ["Clinical response", "Early death (early-death)"]),
  row("clinical-complete-response", "clinical-complete-response", "response", H, "argument", "No clinically detectable tumour after treatment, without surgical pathology (rectal organ preservation).",
    ["Pathologic complete response (pcr)"]),
  row("psa-response", "psa-response", "response", H, "argument", "A fall in PSA by at least the publication's threshold.",
    ["PSA progression (psa-progression)"], { isSurrogateFor: ["os"] }),
  row("ctdna-detection", "ctdna-detection", "response", L, "both", "Presence of circulating tumour DNA, excluding its fraction and detection of relapse.",
    ["Clearance of ctDNA (ctdna-clearance)"]),
  row("ctdna-clearance", "ctdna-clearance", "response", H, "both", "Clearance of circulating tumour DNA, excluding a single negative result.",
    ["Presence of ctDNA (ctdna-detection)"]),
  row("time-to-response", "time-to-response", "response", N, "argument", "Time from the stated origin to the first documented response, usually among responders.",
    ["Time to best response", "Duration of response (dor)"]),
  row("transfusion-independence", "transfusion-independence", "response", H, "argument", "Freedom from red cell or platelet transfusion over a period the publication sets.",
    ["Haemoglobin response without a transfusion criterion"]),
  row("spleen-volume-response", "spleen-volume-response", "response", H, "argument", "A reduction in spleen volume of at least the publication's threshold at a set time (myelofibrosis).",
    ["Symptom response"]),

  // Harm.
  row("dlt", "dose-limiting-toxicity", "harm", L, "v2", "Dose-limiting toxicity in a dose-finding study.",
    ["Adverse events outside the dose-limiting window (adverse-events)"]),
  row("adverse-events", "adverse-event", "harm", L, "both", "Any adverse event, with its grade and attribution as modifiers.",
    ["One named adverse event (adverse-event-term)"]),
  row("adverse-event-term", "adverse-event-term", "harm", L, "v2", "One named adverse event, such as neutropenia; the label says which.",
    ["Any adverse event (adverse-events)", "Deaths from adverse events (ae-death)"]),
  row("ae-discontinuation", "adverse-event-discontinuation", "harm", L, "both", "Treatment stopped because of adverse events.",
    ["Stops without a stated cause (treatment-discontinuation)", "Stops for progression (pd-discontinuation)"]),
  row("ae-dose-interruption", "adverse-event-dose-interruption", "harm", L, "v2", "Treatment interrupted because of adverse events.",
    ["Dose reductions (ae-dose-reduction)"]),
  row("ae-dose-reduction", "adverse-event-dose-reduction", "harm", L, "v2", "Dose reduced because of adverse events.",
    ["Reductions without a stated cause (dose-reduction)"]),
  row("ae-death", "adverse-event-death", "harm", L, "v3", "Death attributed to an adverse event or to treatment (grade 5 events), as the publication attributes it.",
    ["Deaths from the disease", "Early deaths without attribution (early-death)"]),
  row("treatment-discontinuation", "treatment-discontinuation", "harm", L, "both", "Stopping treatment without a specified cause, excluding stops attributed to toxicity.",
    ["Stops for adverse events (ae-discontinuation)", "Stops for progression (pd-discontinuation)"]),
  row("dose-reduction", "dose-reduction", "harm", L, "both", "Dose reduction without a specified cause, excluding reductions attributed to toxicity.",
    ["Reductions for adverse events (ae-dose-reduction)"]),
  row("reconstruction-complication", "reconstruction-complication", "harm", L, "argument", "A complication of breast reconstruction.",
    ["Recurrence after reconstruction"]),
  row("late-normal-tissue-effect", "late-normal-tissue-effect", "harm", L, "argument", "A late effect of radiotherapy on normal tissue.",
    ["Acute toxicity"]),
  row("cardiac-event", "cardiac-event", "harm", L, "argument", "A cardiac event as the publication defines it.",
    ["A measured fall in ejection fraction without an event (organ-function)"]),
  row("premature-ovarian-insufficiency", "premature-ovarian-insufficiency", "harm", L, "argument", "Premature ovarian insufficiency after treatment.",
    ["Return of menses (menstrual-resumption)", "Pregnancy (pregnancy-rate)"]),

  // Function, symptoms and patient-reported outcomes.
  row("quality-of-life", "quality-of-life", "function", N, "argument", "Quality of life on any instrument.",
    ["Single symptom scales"]),
  row("fact-p-total", "fact-p-total", "function", H, "v2", "FACT-P total score.",
    ["Individual FACT-P subscales"], { broader: "quality-of-life" }),
  row("qlq-c30-global-health", "qlq-c30-global-health", "function", H, "v2", "QLQ-C30 global health status or quality of life.",
    ["The QLQ-C30 summary score"], { broader: "quality-of-life" }),
  row("qlq-c30-physical-functioning", "qlq-c30-physical-functioning", "function", H, "v2", "QLQ-C30 physical functioning.", ["Other instruments"]),
  row("qlq-c30-emotional-functioning", "qlq-c30-emotional-functioning", "function", H, "v2", "QLQ-C30 emotional functioning.", ["Other instruments"]),
  row("qlq-c30-role-functioning", "qlq-c30-role-functioning", "function", H, "v2", "QLQ-C30 role functioning.", ["Other instruments"]),
  row("qlq-c30-social-functioning", "qlq-c30-social-functioning", "function", H, "v2", "QLQ-C30 social functioning.", ["Other instruments"]),
  row("qlq-c30-pain", "qlq-c30-pain", "function", L, "v2", "QLQ-C30 pain symptom scale; a higher score is more pain.", ["Time to deterioration"]),
  row("qlq-c30-fatigue", "qlq-c30-fatigue", "function", L, "v2", "QLQ-C30 fatigue symptom scale; a higher score is more fatigue.", ["Time to deterioration"]),
  row("epic-26-bowel", "epic-26-bowel", "function", H, "v2", "EPIC-26 bowel domain.", ["Isolated bowel symptoms"]),
  row("epic-26-sexual", "epic-26-sexual", "function", H, "v2", "EPIC-26 sexual domain.", ["Individual sexual symptoms"]),
  row("epic-26-hormonal", "epic-26-hormonal", "function", H, "v2", "EPIC-26 hormonal domain.", ["Individual hormonal symptoms"]),
  row("epic-26-urinary-incontinence", "epic-26-urinary-incontinence", "function", H, "v2", "EPIC-26 urinary incontinence domain.", ["Irritation or obstruction"]),
  row("epic-26-urinary-irritation-obstruction", "epic-26-urinary-irritation-obstruction", "function", H, "v2", "EPIC-26 urinary irritation or obstruction domain.", ["Incontinence"]),
  row("urinary-incontinence", "urinary-incontinence", "function", L, "argument", "Urinary incontinence, as the publication measures it.", ["Urinary irritation or obstruction"]),
  row("erectile-function", "erectile-function", "function", H, "argument", "Erectile function, as the publication measures it.", ["The wider sexual domain"]),
  row("faecal-leakage", "faecal-leakage", "function", L, "argument", "Faecal leakage, as the publication measures it.", ["Other bowel symptoms"]),
  row("cosmetic-outcome", "cosmetic-outcome", "function", N, "argument", "Cosmetic outcome as rated by patient or clinician.", ["Reconstruction complications (reconstruction-complication)"]),
  row("persistent-symptoms", "persistent-symptoms", "function", L, "argument", "Symptoms persisting after treatment.", ["Symptoms before treatment"]),
  row("menstrual-resumption", "menstrual-resumption", "function", H, "argument", "Return of menses after treatment.", ["Pregnancy (pregnancy-rate)"]),
  row("pregnancy-rate", "pregnancy-rate", "function", H, "argument", "Conception after treatment.", ["Live birth (live-birth)"]),
  row("live-birth", "live-birth", "function", H, "argument", "A live birth after treatment.", ["Conception (pregnancy-rate)"]),
  row("organ-function", "organ-function", "function", N, "v3", "A measured function of an organ affected by the cancer or its treatment: visual acuity, ejection fraction, renal, hepatic, pulmonary or hearing function. Its direction is the measure's own.",
    ["Patient-reported functioning scales (qlq-c30-*)", "An adverse event graded on a toxicity scale (adverse-event-term)", "Urinary, bowel or sexual function (their own rows)"]),

  // Care given.
  row("treatment-received", "treatment-received", "care", N, "argument", "The share of patients given a treatment.", ["A recommendation or offer"]),
  row("chemotherapy-receipt", "chemotherapy-receipt", "care", N, "v2", "Receipt of chemotherapy, excluding a recommendation or offer.", ["Radiotherapy (radiotherapy-receipt)"], { broader: "treatment-received" }),
  row("radiotherapy-receipt", "radiotherapy-receipt", "care", N, "v2", "Receipt of radiotherapy, excluding a recommendation or offer.", ["Chemotherapy (chemotherapy-receipt)"], { broader: "treatment-received" }),
  row("treatment-duration", "treatment-duration", "care", N, "both", "Time on treatment, excluding time to treatment failure.", ["Time to treatment failure (ttf)"]),
  row("treatment-completion", "treatment-completion", "care", N, "v2", "Completion of treatment, excluding individual cycles or follow-up visits.", ["Individual cycles"]),
  row("relative-dose-intensity", "relative-dose-intensity", "care", N, "both", "Delivered dose intensity relative to plan, excluding absolute dose intensity.", ["Absolute dose intensity"]),
  row("subsequent-anticancer-therapy", "subsequent-anticancer-therapy", "care", N, "v2", "Receipt of later anticancer treatment, excluding time to that treatment.", ["Time to it (tfst)"]),
  row("subsequent-systemic-therapy", "subsequent-systemic-therapy", "care", N, "v2", "Receipt of later systemic therapy, excluding local treatment.", ["Local treatment"]),
  row("time-to-treatment", "time-to-treatment", "care", L, "argument", "Time from a stated point (diagnosis, leukapheresis) to the start of treatment.", ["Time on treatment (treatment-duration)"]),
  row("breast-biopsy", "breast-biopsy", "care", N, "argument", "Breast biopsies performed.", ["Cancers detected (breast-cancer-detection)"]),
  row("pd-discontinuation", "progression-discontinuation", "care", L, "v3", "Treatment stopped because the disease progressed.",
    ["Stops for adverse events (ae-discontinuation)", "Stops without a stated cause (treatment-discontinuation)"]),

  // Detection and diagnostic accuracy.
  row("gallbladder-cancer-detection", "gallbladder-cancer-detection", "detection", N, "argument", "Gallbladder cancer found in a person.", ["Malignancy within a sampled polyp (polyp-malignancy)"]),
  row("polyp-malignancy", "polyp-malignancy", "detection", N, "argument", "Malignancy within a sampled polyp.", ["Cancer detected in the person (gallbladder-cancer-detection)"]),
  row("polyp-growth", "polyp-growth", "detection", N, "argument", "Growth of a polyp on follow-up imaging.", ["Polyp size at one time (polyp-size)"]),
  row("polyp-size", "polyp-size", "detection", N, "argument", "Polyp size at one time.", ["Growth (polyp-growth)"]),
  row("false-negative-rate", "false-negative-rate", "detection", L, "argument", "The share of positive cases a sampling method misses (nodal sampling accuracy).", ["Sensitivity of imaging (breast-imaging-sensitivity)"]),
  row("breast-cancer-detection", "breast-cancer-detection", "detection", N, "argument", "Breast cancers detected.", ["Imaging sensitivity (breast-imaging-sensitivity)"]),
  row("breast-imaging-sensitivity", "breast-imaging-sensitivity", "detection", H, "argument", "Sensitivity of breast imaging; imaging performance cannot stand in for survival.", ["Cancers detected (breast-cancer-detection)"]),

  // Tumour biomarkers measured as outcomes.
  row("tmb", "tumour-mutation-burden", "biomarker", N, "v2", "Tumour mutation burden, excluding associations with response and individual mutations.", ["Individual mutations"]),
  row("msi-high", "microsatellite-instability-high", "biomarker", N, "v2", "High microsatellite instability, excluding a composite with mismatch repair deficiency.", ["Mismatch repair deficiency"]),
] as const;

export type CanonicalEndpoint = (typeof CANONICAL_ENDPOINT_TABLE)[number];
export type CanonicalCode = CanonicalEndpoint["code"];
export type CanonicalSlug = CanonicalEndpoint["slug"];

// Compile-time coverage: every version 2 code and every argument slug has a row. A missing one fails typecheck.
type V2Code = (typeof CANONICAL_ENDPOINTS)[number];
type Covers<Want, Have> = [Exclude<Want, Have>] extends [never] ? true : Exclude<Want, Have>;
export const V2_CODES_COVERED: Covers<V2Code, CanonicalCode> = true;
export const ARGUMENT_SLUGS_COVERED: Covers<Endpoint, CanonicalSlug> = true;

export const CODE_TO_SLUG: ReadonlyMap<CanonicalCode, CanonicalSlug> = new Map(CANONICAL_ENDPOINT_TABLE.map(r => [r.code, r.slug] as const));
export const SLUG_TO_CODE: ReadonlyMap<CanonicalSlug, CanonicalCode> = new Map(CANONICAL_ENDPOINT_TABLE.map(r => [r.slug, r.code] as const));
const BY_NAME = new Map<string, CanonicalEndpoint>(CANONICAL_ENDPOINT_TABLE.flatMap(r => [[r.code, r], [r.slug, r]] as const));

/** The row a short code or a long slug names, or undefined. */
export function canonicalEndpoint(name: string): CanonicalEndpoint | undefined {
  return BY_NAME.get(name);
}

/** The argument-graph slug for a version 2 code (`os` -> `overall-survival`). */
export const slugForCode = (code: CanonicalCode): CanonicalSlug => CODE_TO_SLUG.get(code)!;
/** The version 2 code for an argument-graph slug (`overall-survival` -> `os`). */
export const codeForSlug = (slug: CanonicalSlug): CanonicalCode => SLUG_TO_CODE.get(slug)!;

/** Historical census additions. Keep these codes in the census after they join the graph. */
const CENSUS_GRAPH_CODES = new Set<CanonicalCode>([
  "sd", "local-control", "psa-progression", "time-to-psa-progression", "pr", "pd", "vgpr-or-better", "mmr", "time-to-response", "transfusion-independence", "spleen-volume-response",
]);
export const V3_ADDED_ENDPOINTS = CANONICAL_ENDPOINT_TABLE.filter(r => r.origin === "v3" || CENSUS_GRAPH_CODES.has(r.code)).map(r => r.code);

// ---------------------------------------------------------------------------------------------------------------
// Reading an endpoint label that a reviewer marked "none"

/** A characteristic a Table 1 row describes. Such rows go to `baselines`, never to `endpoints`. */
export const BASELINE_CHARACTERISTICS = ["age", "sex", "demographics-social"] as const;
export type BaselineCharacteristic = (typeof BASELINE_CHARACTERISTICS)[number];

export type EndpointRoute =
  | { route: "canonical"; code: CanonicalCode }
  | { route: "baseline"; characteristic: BaselineCharacteristic }
  | { route: "none" };

/** Lower case, straight hyphens and single spaces: the form every label rule reads. */
export function normaliseLabel(label: string): string {
  return label.normalize("NFKC").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
}

const EVENT_COMPOSITE = /\bor death\b|\bfree[- ]survival\b|\bevent-free\b/;
const MRD_QUALIFIED = /\b(residual disease|mrd)\b/;

/**
 * Label rules for the rows version 2 reviewers could not choose, including rows previously only in the argument graph. A rule never
 * proposes a code version 2 already had: a reviewer who saw `orr` and chose "none" made a judgement this does not undo.
 * Order matters only where labels overlap ("very good partial response or better" before "very good partial response").
 */
export const ENDPOINT_LABEL_RULES: readonly { code: CanonicalCode; pattern: RegExp; unless?: RegExp }[] = [
  { code: "vgpr-or-better", pattern: /^(rate of |confirmed )?((very good partial response|vgpr) or better|(?:≥|>=|at least) ?(?:a )?(very good partial response|vgpr)|(complete( response)?|cr) or (very good partial response|vgpr))\b/, unless: MRD_QUALIFIED },
  { code: "vgpr", pattern: /^(confirmed |rate of )?(very good partial response|vgpr)\b/, unless: /\bor (better|complete)\b|\b(residual disease|mrd)\b/ },
  { code: "complete-response-or-better", pattern: /^(confirmed |cumulative |rate of )?(complete (response|remission)|cr) or better\b/, unless: /\b(residual disease|mrd)\b|\btime to\b/ },
  { code: "stringent-complete-response", pattern: /^stringent complete (response|remission)\b/ },
  { code: "composite-complete-remission", pattern: /^(composite complete (remission|response)|complete (remission|response) or complete (remission|response) with incomplete (h[ae]matologic(al)?|count|blood count) recovery|cr ?(\/|or) ?cri)\b/, unless: /\bor partial\b|\b(residual disease|mrd)\b/ },
  { code: "mrd-negative-complete-response", pattern: /^(mrd|(minimal|measurable) residual disease)[- ]negative complete (response|remission)\b/, unless: /\bor better\b/ },
  { code: "clinical-complete-response", pattern: /^(sustained |confirmed )?clinical complete (response|remission)\b/, unless: /\bor\b|\bpathologic/ },
  { code: "pr", pattern: /^(confirmed |rate of )?partial (response|remission)\b/, unless: /\bor (better|complete|stable|higher)\b|\bcomplete or\b|\b(residual disease|mrd)\b/ },
  // Stable disease held for a stated time is clinical benefit, which version 2 already names (cbr).
  { code: "sd", pattern: /^(confirmed )?stable disease\b/, unless: /\bor (better|partial|complete|progressive)\b|\bresponse or\b|\b(lasting|durable|sustained|prolonged|at least|longer than|more than)\b|(≥|>=|>) ?\d|\b\d+ ?(weeks?|months?|wks?|mos?)\b/ },
  { code: "pd", pattern: /^progressive disease\b/, unless: /\bfree\b|\btime to\b|\bor stable\b/ },
  { code: "mmr", pattern: /^(rate of |achievement of )?major molecular response\b/, unless: /\b(mr4|mr4\.5|mr5|deep)\b/ },
  // "Time to response or progression" is a composite, not the time to a first response.
  { code: "time-to-response", pattern: /^time to (first |initial )?(objective |overall |complete |partial )?(response|remission)\b/, unless: /^time to [a-z ]*(response|remission),? (or|and\/or) / },
  { code: "ae-death", pattern: /^(treatment|drug)[- ]related (deaths?|mortality)\b|^(deaths?|mortality) (due to|from|attributed to) (an )?(adverse events?|treatment|toxicity)\b|^fatal (adverse events?|toxicit)|^grade 5 (adverse events?|toxicit)/, unless: /\bor (second|relapse|progression|recurrence)\b/ },
  { code: "pd-discontinuation", pattern: /\bdiscontinu\w*\b.{0,50}\b(for|due to|because of|owing to) (disease )?progression\b|\bprogression\b.*\breason for (treatment )?discontinu/, unless: /\bfree[- ]survival\b/ },
  { code: "local-control", pattern: /^(local|locoregional|loco-regional|local-regional) (tumou?r )?control\b|^freedom from local (failure|progression|recurrence)\b/ },
  { code: "time-to-psa-progression", pattern: /^time to (psa|prostate-specific antigen) progression\b/, unless: EVENT_COMPOSITE },
  { code: "psa-progression", pattern: /^(psa|prostate-specific antigen) progression\b/, unless: EVENT_COMPOSITE },
  { code: "psa-response", pattern: /^(confirmed )?(psa|prostate-specific antigen) (response|decline|reduction|fall)\b/ },
  { code: "clinical-progression", pattern: /^clinical progression\b/, unless: EVENT_COMPOSITE },
  { code: "biochemical-or-clinical-failure", pattern: /^biochemical or clinical failure\b/, unless: EVENT_COMPOSITE },
  { code: "disease-related-treatment-failure", pattern: /^disease[- ]related treatment failure\b/ },
  { code: "local-treatment-failure", pattern: /^local treatment failure\b/ },
  { code: "invasive-breast-cancer-recurrence-free-interval", pattern: /^(\d+(\.\d+)?[- ](year|month)s?[- ])?invasive breast cancer recurrence[- ]free interval\b/ },
  { code: "breast-cancer-free-interval", pattern: /^(\d+(\.\d+)?[- ](year|month)s?[- ])?breast cancer[- ]free interval\b/ },
  { code: "ipsilateral-breast-tumour-recurrence", pattern: /^ipsilateral breast (tumou?r |cancer )?recurrence\b/, unless: EVENT_COMPOSITE },
  { code: "contralateral-breast-cancer", pattern: /^(new |invasive )?contralateral breast cancer\b/, unless: /\bor\b|\b(free|survival|share of)\b/ },
  { code: "axillary-recurrence", pattern: /^(any |isolated )?axillary (lymph node )?recurrence\b/, unless: EVENT_COMPOSITE },
  { code: "false-negative-rate", pattern: /^false[- ]negative rate\b/ },
  { code: "second-primary", pattern: /^second (primary )?(malignanc|cancer|primar|tumou?r)/ },
  { code: "transfusion-independence", pattern: /^(red (blood )?cell |rbc |platelet )?transfusion[- ]independence\b/ },
  { code: "spleen-volume-response", pattern: /^spleen volume reduction\b/ },
  { code: "hcg-normalisation", pattern: /^hcg normali[sz]ation\b/ },
  { code: "time-to-symptomatic-skeletal-event", pattern: /^time to (first )?symptomatic skeletal event\b/, unless: EVENT_COMPOSITE },
  { code: "symptomatic-skeletal-event", pattern: /^(first )?symptomatic skeletal events?\b/, unless: EVENT_COMPOSITE },
  { code: "non-relapse-mortality", pattern: /^(\d+(\.\d+)?[- ](year|month|day)s?[- ])?(cumulative incidence of )?(non-?relapse mortality|death in remission)\b/ },
  { code: "cardiac-event", pattern: /^(any )?cardiac events?\b/, unless: /\b(free|survival|recovery|history|baseline)\b/ },
  { code: "premature-ovarian-insufficiency", pattern: /^(sustained )?premature ovarian insufficiency\b/ },
  { code: "menstrual-resumption", pattern: /^(menstrual resumption|resumption of menses)\b/ },
  { code: "live-birth", pattern: /^(at least one )?live births?\b/ },
  { code: "cosmetic-outcome", pattern: /^(good or excellent |excellent or good )?cosmetic outcome\b/ },
  { code: "erectile-function", pattern: /^erectile function\b/, unless: /\b(baseline|epic-26)\b/ },
  { code: "urinary-incontinence", pattern: /^(no )?urinary incontinence\b/, unless: /\b(baseline|epic-26)\b/ },
  { code: "faecal-leakage", pattern: /^f(ae|e)cal leakage\b/ },
  { code: "quality-of-life", pattern: /^(overall |global |health[- ]related )?(quality of life|hrqol)\b/, unless: /\b(qlq-c30|fact-p|time to|deterioration|degradation|worsening|dropout|completion|missing|survival|adjusted|qaly|subscales?|domains?|symptoms?|pain|fatigue|physical|emotional|role|social|cognitive)\b/ },
  { code: "organ-function", pattern: /\b(visual acuity|visual field|left ventricular ejection fraction|lvef|ejection fraction|audiometr\w*|hearing (loss|threshold|function)|renal function|kidney function|estimated glomerular filtration|creatinine clearance|liver function|hepatic function|pulmonary function|lung function|fev1|dlco|thyroid function)\b/, unless: /\b(cardiac events?|baseline|grade|adverse events?|toxicity)\b/ },
];

/**
 * Table 1 rows that were read as endpoints: a characteristic of the people at entry, not an outcome. Anchored at the
 * start so "Age-adjusted incidence" or "Sex-specific mortality" stay outcomes.
 */
export const BASELINE_LABEL_RULES: readonly { characteristic: BaselineCharacteristic; pattern: RegExp }[] = [
  { characteristic: "demographics-social", pattern: /^(median |mean |average )?age at (menarche|first (sexual|intercourse|birth|pregnancy|full-term))/ },
  { characteristic: "age", pattern: /^(median |mean |average )?age( at (diagnosis|enrol?l?ment|baseline|consent|entry|randomi[sz]ation|inclusion|presentation|assessment|tissue collection|first diagnosis|initial diagnosis|([a-z]+ )?cancer diagnosis)| in years| \(years\))?( (by|across|among|in) [a-z ,-]+)?$|^age (group|stratum|strata)( at (baseline|consent|diagnosis|enrol?l?ment|entry|randomi[sz]ation))?: .+/ },
  { characteristic: "sex", pattern: /^(sex|gender)(: (male|female|men|women))?$|^(female|male)( sex| patients| participants)?$|^(women|men)$/ },
  { characteristic: "demographics-social", pattern: /^(race|ethnicity|race\/ethnicity|race and ethnicity|marital status|education|educational (level|status|attainment)|income|household income|employment( status)?|occupation|health insurance|insurance( status)?|body mass index|bmi|smoking( status| history)?|history of smoking|current smokers?|ever smokers?|never smokers?|tobacco (exposure|use)|alcohol (use|consumption))(: .*)?$/ },
];

/**
 * Where an endpoint label a reviewer marked "none" belongs in version 3: a row added since, a baseline characteristic,
 * or still none. Deterministic, and a proposal for a reviewer, not a decision.
 */
export function routeEndpointLabel(label: string): EndpointRoute {
  const text = normaliseLabel(label);
  // A composite or a duration is not a single response category or event count.
  if (/\bsurvival\b|\bor death\b|\bresponse duration\b|\bresponse or (stable|partial|progressive) disease\b/.test(text)) return { route: "none" };
  for (const rule of ENDPOINT_LABEL_RULES) {
    if (rule.pattern.test(text) && !rule.unless?.test(text)) return { route: "canonical", code: rule.code };
  }
  if (/\b(survival|mortality|incidence|death|response|recurrence|risk|progression)\b/.test(text)) return { route: "none" };
  const baselineText = text.replace(/^table 1[.:]?\s+/, "").replace(/^baseline\s+/, "");
  for (const rule of BASELINE_LABEL_RULES) {
    if (rule.pattern.test(baselineText)) return { route: "baseline", characteristic: rule.characteristic };
  }
  return { route: "none" };
}

// ---------------------------------------------------------------------------------------------------------------
// Group characteristics

type V2Characteristic = (typeof GROUP_CHARACTERISTICS)[number];

/**
 * What formed a measured stratum, version 2's twelve kinds plus eleven that narrow its "other" bucket.
 * `other` stays last for what none of them names.
 * - cancer-type: the stratum is a cancer or primary organ ("Breast", "Non-Hodgkin lymphoma", "All sites").
 * - organ-site: where disease sits within one cancer: metastatic site, sidedness, laterality, focality.
 * - demographics-social: marital status, education, employment, income, insurance, race and ethnicity, and lifestyle
 *   and reproductive history (smoking, alcohol, body mass index, parity, menopause).
 * - geography-region: residence, region, country, rural or urban.
 * - calendar-period: a year or span of years of diagnosis, treatment or survey.
 * - risk-score: a risk class or score, a count of risk factors, an inherited or family risk.
 * - comorbidity: another disease or condition (HIV, diabetes, hypertension, a comorbidity index).
 * - imaging-feature: what imaging showed or which imaging selected the patient.
 * - surgical-margin: margin status or residual tumour after surgery.
 * - line-of-therapy: the line of treatment, or relapsed and refractory disease.
 * - care-setting: the hospital, centre, ward, sector or specialty where care was given.
 */
export const EXPANDED_GROUP_CHARACTERISTICS = [
  "biomarker", "stage", "histology", "subtype", "age", "sex", "performance-status", "prior-treatment", "treatment-received",
  "response", "outcome",
  "cancer-type", "demographics-social", "geography-region", "calendar-period", "risk-score", "comorbidity", "imaging-feature",
  "surgical-margin", "line-of-therapy", "organ-site", "care-setting",
  "other",
] as const;
export type ExpandedGroupCharacteristic = (typeof EXPANDED_GROUP_CHARACTERISTICS)[number];
export const V2_CHARACTERISTICS_COVERED: Covers<V2Characteristic, ExpandedGroupCharacteristic> = true;
export const ADDED_GROUP_CHARACTERISTICS = [
  "cancer-type", "demographics-social", "geography-region", "calendar-period", "risk-score", "comorbidity", "imaging-feature",
  "surgical-margin", "line-of-therapy", "organ-site", "care-setting",
] as const satisfies readonly Exclude<ExpandedGroupCharacteristic, V2Characteristic>[];

/**
 * Labels for a dataset, not a stratum: a case series or reference controls in a genetic association ("gnomAD controls
 * (51 mutated alleles in 60657 controls)"). They stay "other" without counting as uninformative.
 */
const DATASET = /\bmutated alleles in\b|\b(gnomad|exac|tcga)\b/;

/** Labels that name no characteristic at all: a total, a yes or no column, an unknown. They stay "other". */
const UNINFORMATIVE = /^(yes|no|not|total|totals|overall|other|others|unknown|none|missing|not stated|not reported|all|both|neither|mixed|all patients|all cases|all participants|all residents|all subjects|all women|all men|\d{1,3}(\.\d+)?|[-–]+)$/;

const COUNTRIES = [
  "afghanistan", "algeria", "argentina", "australia", "austria", "bangladesh", "belgium", "bhutan", "bolivia", "bosnia", "botswana", "brazil",
  "bulgaria", "cambodia", "cameroon", "canada", "chile", "china", "colombia", "croatia", "cuba", "cyprus", "czechia", "denmark", "egypt",
  "england", "eritrea", "estonia", "ethiopia", "fiji", "finland", "france", "gambia", "georgia", "germany", "ghana", "greece", "guam",
  "guatemala", "guinea", "haiti", "honduras", "hong kong", "hungary", "iceland", "india", "indonesia", "iran", "iraq", "ireland", "israel",
  "italy", "jamaica", "japan", "jordan", "kazakhstan", "kenya", "korea", "kosovo", "kuwait", "kyrgyzstan", "laos", "latvia", "lebanon",
  "lesotho", "liberia", "libya", "lithuania", "malawi", "malaysia", "mali", "malta", "mexico", "moldova", "mongolia", "morocco",
  "mozambique", "myanmar", "namibia", "nepal", "netherlands", "new zealand", "nicaragua", "niger", "nigeria", "norway", "oman", "pakistan",
  "palestine", "panama", "paraguay", "peru", "philippines", "poland", "portugal", "puerto rico", "qatar", "romania", "russia", "rwanda",
  "saudi arabia", "scotland", "senegal", "serbia", "sierra leone", "singapore", "slovakia", "slovenia", "somalia", "south africa", "spain",
  "sri lanka", "sudan", "suriname", "sweden", "switzerland", "syria", "taiwan", "tajikistan", "tanzania", "thailand", "tobago", "togo",
  "trinidad", "tunisia", "turkey", "uganda", "ukraine", "united kingdom", "united states", "uruguay", "usa", "uzbekistan", "venezuela",
  "vietnam", "wales", "yemen", "zambia", "zimbabwe", "europe", "africa", "asia", "latin america", "north america", "south america",
  "caribbean", "oceania", "middle east",
];
const COUNTRY = new RegExp(`\\b(${COUNTRIES.join("|")})\\b`);

/**
 * Ordered rules: the first that matches assigns the characteristic, and every rule that matches is reported, so a
 * joint stratum such as "Rectal, female, 2017" is assigned once and still counted as joint. Clinical kinds come
 * before demographic ones, and calendar period comes last so a year qualifies a stratum rather than defines it.
 */
type Assignable = Exclude<ExpandedGroupCharacteristic, "other">;
export const CHARACTERISTIC_RULES: readonly { characteristic: Assignable; pattern: RegExp; unless?: RegExp }[] = [
  // A label naming every cancer site is a cancer-type stratum, not a site within one cancer.
  { characteristic: "cancer-type", pattern: /^all (cancer )?sites\b|^all (cancers|cancer types|tumou?r types)\b/ },
  { characteristic: "biomarker", pattern: /\b(mutat\w*|unmutated|mutant|wild[- ]type|amplif\w*|fusions?|rearrange\w*|overexpress\w*|expression|methylat\w*|alterations?|altered|codelet\w*|co-delet\w*|deletions?|deleted|translocat\w*|homologous recombination|hrd|hrr|ighv|1p\/19q|mismatch repair|combined positive score|tumou?r proportion score|22c3|microsatellite (instabilit\w*|stable)|hormone[- ]receptors?|pd-?l1|her2|erbb2|egfr|kras|nras|braf|alk|ros1|brca[12]?|tp53|pik3ca|idh[12]?|mgmt|msi(-h)?|mss|dmmr|pmmr|tmb|ctdna|hpv|ebv|ki-?67|cd\d+\+?|tils?|stils?|flt3|npm1|jak2|calr|fgfr[1-4]?|ntrk[1-3]?|pten|atm|chek2|palb2|brip1|fanca|cdk12|rb1|arid1a|cdkn2a|mycn|bcl2|pdgfra|atrx|tert|ldh|lactate dehydrogenase|ast|alt|bilirubin|albumin|creatinine|haemoglobin|hemoglobin|platelets?|neutrophils?|crp|c-reactive|beta-2 microglobulin|psa|cea|ca ?19-9|ca-?125|afp|oestrogen receptor|estrogen receptor|progesterone receptor|androgen receptor|signatures?|genotypes?|alleles?|variants?|carriers?|germline|somatic|subclon\w*|neoantigens?|genes?|stroma|stromal|pmhc|hla|missense|nonsense|synonymous|dn\/ds|indels?|splice|haploid|diploid|copy[- ]number|chromosom\w*)\b|\b(er|pr|hr)([- ]?(positive|negative|status|low|high|rich|poor)|[+-])(?![a-z0-9])/ },
  { characteristic: "subtype", pattern: /\b(triple[- ]negative|tnbc|luminal( a| b)?|basal[- ]like|her2[- ]enriched|molecular subtype|intrinsic subtype|cms[1-4])\b/ },
  { characteristic: "performance-status", pattern: /\b(ecog|karnofsky|kps|performance status|who ps|ps [0-4])\b/ },
  { characteristic: "line-of-therapy", pattern: /\b(first|second|third|fourth|later|1st|2nd|3rd|4th)[- ]line\b|\blines? of (prior |previous )?(systemic |anti-?cancer |endocrine )?(therapy|treatment)\b|\bprior lines\b|\bpreviously (treated|untreated)\b|\btreatment[- ]na[iï]ve\b|\bpretreated\b|\brelapsed\b|\brefractory\b/ },
  { characteristic: "prior-treatment", pattern: /\b(prior|previous|previously)\b.{0,40}\b(therapy|treatment|chemotherapy|chemoradiotherap\w*|chemoradiation|radiochemotherap\w*|radiotherapy|surgery|resection|\w+ectomy|inhibitors?|transplant\w*|immunotherapy|endocrine|hormon\w*|systemic)\b|\bhistory of (surgery|chemotherapy|radiotherapy)\b/ },
  { characteristic: "surgical-margin", pattern: /\bmargins?\b|\br[0-2]\b|\bresection status\b|\bresidual tumou?r\b|\bno residual\b|\b(complete|incomplete) resection\b|\bdebulking\b|\bcytoreduct\w*/ },
  { characteristic: "imaging-feature", pattern: /\b(pet|ct|mri|ultrasound|sonograph\w*|mammogra\w*|tomosynthesis|bi-?rads|pi-?rads|li-?rads|lung-?rads|breast density|dense breasts?|suv\w*|psma|fdg|radiolog\w*|radiograph\w*|imaging|scans?|nodules?|calcifications?|enhancement)\b/ },
  { characteristic: "histology", unless: /gvhd|graft-versus-host/, pattern: /\b(histolog\w*|adenocarcinomas?|squamous|papillary|follicular|medullary|anaplastic|ductal|lobular|mucinous|signet|serous|endometrioid|clear[- ]cell|small[- ]cell|non-small[- ]cell|neuroendocrine|sarcomatoid|carcinoid|grade|gleason|isup|differentiat\w*|dcis|carcinoma in situ|cin ?[1-3]|hsil|lsil)\b/ },
  // Reproductive and sexual history before care setting and cancer type: "breastfeeding practice", "anal sex".
  { characteristic: "demographics-social", pattern: /\b\d+ ?(\+|or more|and more|to \d+|-\d+)? ?children\b|\b(parity|nulliparous|parous|menarche|menopaus\w*|premenopausal|postmenopausal|perimenopausal|contracepti\w*|breastfe\w*|pregnan\w*|(anal|oral|vaginal) sex|sex partners?|sexual partners?|lifetime partners?|partners?)\b|\bno child\b/ },
  { characteristic: "care-setting", pattern: /\b(hospitals?|cent(re|er)s?|(?<!\bbarcelona )clinics?|facilit(y|ies)|wards?|academic|teaching|tertiary|secondary care|primary care|health posts?|inpatients?|outpatients?|non-governmental|ngo|referral|referred|specialty|surgical oncology|oncologists?|surgeons?|physicians?|nurses?|(general|private|community|group) practices?|(oncology|intensive care|care|treatment) units?|community (sites?|hospitals?|settings?)|(private|public) (hospitals?|sector|clinics?|facilit(y|ies)))\b/, unless: /\b(education\w*|school\w*|universit\w*|information sources?)\b/ },
  { characteristic: "organ-site", pattern: /\b(liver|hepatic|lung|pulmonary|bone|brain|cns|central nervous system|peritoneal|pleural|adrenal|nodal|lymph node|visceral|skin|soft[- ]tissue)\b.{0,20}\bmetasta\w*|\bmetasta\w*.{0,20}\b(liver|hepatic|lung|pulmonary|bone|brain|cns|central nervous system|peritone\w*|pleura\w*|adrenal|nodal|lymph|visceral)\b|\b(baseline )?(cns|central nervous system) (disease|involvement)\b|\b(involvement|non-?visceral|visceral|bone-?only|leptomeningeal|sided|sidedness|side|(?<!\b(study|trial|clinical|enrol?l?ment|participating|investigational|community|asian|european|global|international|regional|us|uk|\d+) )sites?(?! in\b)|location|located|laterality|bilateral|unilateral|unifocal|multifocal|lobe|quadrant|subsite|proximal|distal|transverse|ascending|descending|sigmoid|rectosigmoid|ca?ecum|splenic flexure|hepatic flexure)\b|\bbone marrow (biopsy|involvement|infiltration)\b/ },
  { characteristic: "stage", pattern: /\bstages?\b|\b[cpy]?t[0-4][a-d]?\b|\b[cpy]?n[0-3][a-c]?\b|\b[cpy]?m[01][a-c]?\b|\b(figo|dukes|bclc|ann arbor|binet|iss)\b|\b(localised|localized|locally advanced|metastatic|early[- ]stage)\b|\bregional (disease|spread|stage|lymph)|^(distant|regional|local|localized|localised)$|\bnode[- ](positive|negative)\b|\btumou?r size\b|\b\d+(\.\d+)? ?(cm|mm)\b|\b(larger|smaller) than\b|\binvasion\b/ },
  { characteristic: "comorbidity", pattern: /\b(comorbid\w*|charlson|hct-?ci|hypertensi\w*|diabet\w*|hiv|hepatitis|hbv|hcv|cirrho\w*|cardiovascular|heart disease|cardiac disease|chronic (disease|kidney|liver|obstructive|illness)\w*|copd|asthma|stroke|renal impairment|kidney disease|liver disease|tuberculosis|autoimmune|dementia|depress\w*|anxiety|intellectual disabilit\w*|disabilit\w*|std|sexually transmitted|frail\w*|thrombo\w*|vte|aplasia|anaemia|anemia|a?gvhd|graft-versus-host)\b/, unless: /\b(knowledge|test results?|tested|testing)\b/ },
  // Diet-quality scores are exposures, read with lifestyle below.
  { characteristic: "risk-score", pattern: /\b(risks?(?! hpv\b)|(?<!\b(combined positive|tumou?r proportion|gleason|hrd|allred|h-|histoscore) )scores?|nomogram|prognostic (index|group|model)|ipi|mskcc|imdc|heng|eln|cytogenetic|favou?rable|intermediate|poor[- ]risk|adverse[- ]risk|family history|familial|personal (cancer )?history|relatives?|first-degree|second-degree|risk factors?|factors|prs\d*|polygenic|child-?pugh)\b/, unless: /\b(hei|ahei|dash|amed|dii|diet\w*|school\w*|educat\w*)\b/ },
  { characteristic: "treatment-received", pattern: /\b(treated|treatment|therapy|chemotherapy|chemoradiotherap\w*|chemoradiation|radiochemotherap\w*|chemo|radiotherapy|radiation|surgery|surgical(?! margins?)|resected|mastectomy|lumpectomy|breast-conserving|transplant\w*|immunotherapy|endocrine therapy|hormone therapy|hormonal therapy|received|receiving|given|taking|dose|doses|mg)\b/, unless: /\bpre-?(chemotherapy|treatment)\b|\bcontracepti\w*/ },
  { characteristic: "cancer-type", unless: /\bsymptoms?\b|\bscreen\w*/, pattern: /\b(cancers?|carcinomas?|tumou?rs?|neoplasms?|malignan\w*|leuka?emias?|lymphomas?|myelomas?|melanomas?|\w*sarcomas?|mesothelioma|gliomas?|astrocytomas?|glioblastomas?|oligodendrogliomas?|ependymomas?|medulloblastomas?|meningiomas?|schwannomas?|blastomas?|retinoblastoma|neuroblastoma|hepatoblastomas?|nephroblastomas?|cholangiocarcinomas?|dlbcl|nsclc|sclc|mastocytosis|myelofibrosis|erdheim-chester|breast|prostate|lung|stomach|gastric|thyroid|colorectal|colon|rectum|rectal|liver|hepatocellular|ovary|ovarian|pancrea\w*|cervix|cervical|uterus|uterine|uteri|corpus uteri|endometri\w*|bladder|kidney|renal|testis|testicular|larynx|laryngeal|pharynx|oropharyn\w*|hypopharyn\w*|nasopharyn\w*|oesophag\w*|esophag\w*|head and neck|oral cavity|lip|mouth|tongue|brain|bone|skin|anus|anal|vulva|vagina|penis|gallbladder|biliary|bile duct|small intestine|thymus|eye|hodgkin|haematolog\w*|hematolog\w*|gynaecolog\w*|gynecolog\w*|endocrine(?! (therapy|treatment|sensitive|resistant|resistance)))\b/ },
  { characteristic: "age", pattern: /\bage[ds]?\b|\byears? old\b|\b\d+ ?(-|to) ?\d+ ?(years|yrs|y)\b|(≥|>=|<=|≤|<|>) ?\d+ ?(years|yrs|y)\b|\b\d+ ?(years|yrs) (or|and) (older|younger|over|above|below|under)\b|\b(elderly|older adults|older patients|older people|younger adults|younger patients|young adults?|adolescen\w*|paediatric|pediatric|infants?|childhood|early[- ]onset|late[- ]onset)\b/ },
  { characteristic: "sex", pattern: /\b(males?|females?|men|women|man|woman|boys|girls|both sexes|(?<!\b(anal|oral|vaginal) )sex(?! partners?)|gender)\b/ },
  { characteristic: "geography-region", pattern: /\b(rural|urban|metropolitan|suburban|(?<!\b(variable|constant|coding|non-?coding|promoter|enhancer|regulatory|flanking|genomic|chromosomal|hypervariable|hinge|transmembrane|cytoplasmic|extracellular|intracellular|hotspot|target) )regions?(?! of [a-z0-9 -]*genes?\b)|provinces?|provincial|districts?|county|counties|states?|city|cities|towns?|villages?|municipal\w*|cantons?|governorates?|prefectures?|oblast|(?<!\bmarginal )zones?|valley|north\w*|south\w*|east\w*|west\w*|residence|residents?|countr(y|ies)|abroad|continent)\b/, unless: /\bincome\b/ },
  { characteristic: "geography-region", pattern: COUNTRY },
  { characteristic: "demographics-social", pattern: /\b(married|unmarried|single|widow\w*|divorc\w*|separated|marital|spouse|couple|employ\w*|unemploy\w*|retired|housewi\w*|homemaker|students?|occupation\w*|workers?|farmers?|military|professionals?|profession|educat\w*|school\w*|universit\w*|college|graduates?|undergraduate|literate|illiterate|income|wealth\w*|poverty|rich|richest|poorest|socio-?economic|deprivation|ses|insur\w*|insured|medicare|medicaid|uninsured|self-pay|(health|healthcare|insurance) coverage|race|racial|white|black|asian|hispanic|latin[oa]|caucasian|african|ethnic\w*|ancestry|indigenous|aboriginal|maori|amerindian|native hawaiian|pacific islander|saudi(?! arabia)|non-saudi|japanese american|chinese american|korean american|filipino|ashkenazi|census category coloured|nonwhite|non-white|religio\w*|muslim|christian|hindu|smok\w*|tobacco|cigarettes?|alcohol|drink\w*|bmi|body mass|overweight|obes\w*|underweight|internet|social media|transport|caste|language|nationality|nationals?|foreign|immigra\w*|migrants?|citizens?|homeless|living alone|household|physical activity|screened|screening|never screened|diet\w*|hei|ahei|dash|amed|dii|opium)\b/ },
  { characteristic: "calendar-period", pattern: /\b(1[89]\d{2}|20\d{2})s?\b|\b(period|era|calendar)\b|\byear of (diagnosis|treatment|survey)\b/ },
];

const DISEASE_QUALIFIED = new Set<Assignable>(["biomarker", "subtype", "stage", "organ-site", "histology", "risk-score", "prior-treatment"]);
const CANCER_TYPE_RULE = CHARACTERISTIC_RULES.find(r => r.characteristic === "cancer-type" && r !== CHARACTERISTIC_RULES[0])!;
const DISEASE_QUALIFIED_RULES = CHARACTERISTIC_RULES.filter(r => DISEASE_QUALIFIED.has(r.characteristic));
const LINE_SPAN = /\b((received|had|with|no|number of|no\.)\s+)?(\d+|one|two|three|four|more than one|previous|prior)?\s*(first|second|third|fourth|later|1st|2nd|3rd|4th)?[- ]?(prior |previous )?lines? of (prior |previous )?(systemic |anti-?cancer |endocrine )?(therapy|treatment)\b|\b(treated with |starting )?(first|second|third|fourth|later|1st|2nd|3rd|4th)[- ]line(\s+(systemic |anti-?cancer )?(therapy|treatment|monotherapy))?\b|\bpreviously (treated|untreated)\b|\b(relapsed|refractory)( to [a-z0-9 -]{0,30}(therapy|treatment|chemotherapy))?\b/g;
const PRIOR_SPAN = /\b(prior|previous|previously)\b.{0,40}\b(therapy|treatment|chemotherapy|chemoradiotherap\w*|chemoradiation|radiochemotherap\w*|radiotherapy|surgery|resection|\w+ectomy|inhibitors?|transplant\w*|immunotherapy|endocrine( therapy)?|hormon\w*( therapy)?|systemic( therapy| treatment)?)\b|\bhistory of (surgery|chemotherapy|radiotherapy)\b/g;
const PRIOR_RULE = CHARACTERISTIC_RULES.find(r => r.characteristic === "prior-treatment")!;
const TREATMENT_RULE = CHARACTERISTIC_RULES.find(r => r.characteristic === "treatment-received")!;

export type CharacteristicReading = {
  /** The characteristic the first matching rule assigns; absent when no rule matches. */
  characteristic?: Assignable;
  /** Every characteristic a rule matched, in rule order without repeats. Multiple matches may describe a joint stratum or an ambiguity. */
  matched: Assignable[];
  /** True for a label that names no characteristic at all ("Total", "Yes", "Unknown"). */
  uninformative: boolean;
};

/**
 * What kind of characteristic a group label names, read from the label alone. For refining a reviewer's "other"; it
 * never overrides a kind a reviewer chose.
 */
export function classifyGroupCharacteristic(label: string): CharacteristicReading {
  const text = normaliseLabel(label);
  if (UNINFORMATIVE.test(text)) return { matched: [], uninformative: true };
  if (DATASET.test(text)) return { matched: [], uninformative: false };
  let matched: Assignable[] = [];
  for (const rule of CHARACTERISTIC_RULES) {
    if (rule.pattern.test(text) && !rule.unless?.test(text) && !matched.includes(rule.characteristic)) matched.push(rule.characteristic);
  }
  // A clinical stratum often names the disease it qualifies ("Triple-negative breast cancer", "Stage III colon cancer",
  // "Bone metastases", "Tumour grade"). Those disease words are not a second characteristic competing with it, unless the
  // label lists a separate cancer dimension ("Uterus, stage III", "Ovarian cancer, Clinical stage IV", or semicolon-separated
  // cancers). "All sites" (the first rule) still names a cancer-type stratum.
  const firstClause = text.includes(",") ? text.slice(0, text.indexOf(",")) : undefined;
  const separateCancerClause = text.includes(";") || (!!firstClause &&
    CANCER_TYPE_RULE.pattern.test(firstClause) && !CANCER_TYPE_RULE.unless?.test(firstClause) &&
    !DISEASE_QUALIFIED_RULES.some(r => r.pattern.test(firstClause) && !r.unless?.test(firstClause)));
  if (matched.some(c => DISEASE_QUALIFIED.has(c)) && !CHARACTERISTIC_RULES[0].pattern.test(text) && !separateCancerClause) {
    matched = matched.filter(c => c !== "cancer-type");
  }
  // A line-of-therapy phrase ("number of previous lines of therapy", "third-line treatment") or a prior-treatment phrase
  // ("prior chemotherapy") contains treatment words that do not name a separate current treatment unless another clause does.
  if (matched.includes("line-of-therapy") && (matched.includes("prior-treatment") || matched.includes("treatment-received"))) {
    const rest = text.replace(LINE_SPAN, " ");
    if (!PRIOR_RULE.pattern.test(rest)) matched = matched.filter(c => c !== "prior-treatment");
    if (!TREATMENT_RULE.pattern.test(rest) || TREATMENT_RULE.unless?.test(rest)) matched = matched.filter(c => c !== "treatment-received");
  }
  if (matched.includes("prior-treatment") && matched.includes("treatment-received")) {
    const rest = text.replace(PRIOR_SPAN, " ");
    if (!TREATMENT_RULE.pattern.test(rest) || TREATMENT_RULE.unless?.test(rest)) matched = matched.filter(c => c !== "treatment-received");
  }
  return { characteristic: matched[0], matched, uninformative: false };
}
