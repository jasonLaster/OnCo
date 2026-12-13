import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { hn } from "./hnscc-treatment/situations";
import { AFTER_ARPI } from "./metastatic-prostate/situations";
import { arms } from "./nasopharyngeal-carcinoma/bindings";
import { firstLineAntibody } from "./nasopharyngeal-carcinoma/situations";

/**
 * PMC JATS, 2026-12-12. SHA-256 before parsing.
 * PMC12622271 90a44fcc98e5c5cd67451a658eeafe1131ab39627dc823b650528be9a9ee0896
 * PMC7655021 03df0b49894c1190a6e46d568ed37e27fb485dc911847da9f44cc8b65efa1449
 * PMC6902763 647fae258a39ebd79cb9049670c88644dc1bad4c020f5527630d3db242e2bae1
 * PMC12856745 af8ee4214e7ba8e7d0947bd8cbec3a8cdf5edf080c5592098db2adb1b17e4649
 * SunRISe-1 did not compare cohorts. TRITON2 used an earlier cutoff for safety.
 * Garcia reports inconsistent site totals for adverse events and no treated denominator.
 * CAPTAIN-1st refers PFS to its earlier paper. The age-adjusted test uses the more
 * precise body value (P = .006), rounded to .01 in the abstract.
 */
function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const bladder = slice([
  { id: "p14-gu-sun-c1", trial: "sunrise-1", n: 53, description: "Treated with TAR-200 and cetrelimab for BCG-unresponsive carcinoma in situ." },
  { id: "p14-gu-sun-c2", trial: "sunrise-1", n: 85, description: "Treated with TAR-200 alone for BCG-unresponsive carcinoma in situ." },
  { id: "p14-gu-sun-c3", trial: "sunrise-1", n: 28, description: "Treated with cetrelimab alone for BCG-unresponsive carcinoma in situ." },
  { id: "p14-gu-sun-c4", trial: "sunrise-1", n: 52, description: "Treated with TAR-200 alone for high-risk papillary disease without carcinoma in situ." },
  { id: "p14-gu-sun-responders", containedIn: "p14-gu-sun-c2", n: 70, description: "Complete responders by central assessment." },
  { id: "p14-gu-sun-papillary", containedIn: "p14-gu-sun-c2", description: "Concurrent papillary disease." },
  { id: "p14-gu-sun-no-papillary", containedIn: "p14-gu-sun-c2", description: "No concurrent papillary disease." },
  { id: "p14-gu-sun-ta", containedIn: "p14-gu-sun-c4", description: "High-grade Ta disease." },
  { id: "p14-gu-sun-t1", containedIn: "p14-gu-sun-c4", description: "T1 disease." },
]);

const prostate = slice([
  { id: "p14-gu-triton", n: 115, description: "TRITON2 (NCT02952534), treated patients with a deleterious BRCA alteration after an androgen receptor pathway drug and a taxane." },
  { id: "p14-gu-triton-irr", n: 62, containedIn: "p14-gu-triton", overlapsWith: ["p14-gu-triton-inv"], description: "Measurable disease on independent review. Both assessments found measurable disease in 57 patients." },
  { id: "p14-gu-triton-inv", n: 65, containedIn: "p14-gu-triton", description: "Measurable disease on investigator review." },
  { id: "p14-gu-triton-brca1", n: 13, containedIn: "p14-gu-triton", description: "BRCA1 alteration." },
  { id: "p14-gu-triton-mono", n: 9, containedIn: "p14-gu-triton", description: "Monoallelic BRCA alteration." },
  { id: "p14-gu-triton-bi", n: 36, containedIn: "p14-gu-triton", description: "Biallelic BRCA alteration." },
  { id: "p14-gu-triton-loss", n: 21, containedIn: "p14-gu-triton-bi", description: "Homozygous BRCA loss." },
]);

const head = slice([
  { id: "p14-gu-xq-randomized", n: 399, description: "NCT01266044, head and neck cancer treated with radiotherapy at Fudan or MD Anderson." },
  { id: "p14-gu-xq-repeated", containedIn: "p14-gu-xq-randomized", description: "Baseline dry mouth questionnaire and at least one follow-up assessment." },
  { id: "p14-gu-xq", n: 339, containedIn: "p14-gu-xq-repeated", description: "Completed the one-year assessment. Table 3 gives counts and percentages without item-specific denominators." },
  { id: "p14-gu-xq-fudan", n: 212, containedIn: "p14-gu-xq", description: "One-year assessment in Shanghai." },
  { id: "p14-gu-xq-anderson", n: 127, containedIn: "p14-gu-xq", description: "One-year assessment in Houston." },
  { id: "p14-gu-xq-safety", containedIn: "p14-gu-xq-randomized", description: "Adverse event reporting at Fudan. The report does not specify which needling arm had the event." },
]);

const npc = slice([
  { id: "p14-gu-cap-negative", trial: "captain-1st", containedIn: "npc-cap-itt", description: "Negative baseline plasma Epstein-Barr virus DNA." },
  { id: "p14-gu-cap-cam", trial: "captain-1st", n: 134, containedIn: "npc-cap-itt", description: "Assigned camrelizumab with gemcitabine and cisplatin. All started study treatment." },
  { id: "p14-gu-cap-positive-cam", trial: "captain-1st", n: 89, containedIn: "p14-gu-cap-cam", description: "Detectable baseline plasma Epstein-Barr virus DNA in the camrelizumab group." },
]);

export const pool14GuMelBackfill: Record<string, SliceAddition> = {
  "urothelial-treatment": bladder, "metastatic-prostate": prostate,
  "hnscc-treatment": head, "nasopharyngeal-carcinoma": npc,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];

function report(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, inference: Inference = "single-arm",
    applicability: Record<string, string> = {}) => {
    const result = "p14-gu-" + key;
    const id = result + "-claim";
    const single = inference === "single-arm";
    const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
      : inference === "prognostic-association" ? "prognosis" : single || inference === "rate-description" ? "rate" : "effect";
    slice.bindings.push({ result, population, endpoint, ...contrast });
    slice.claims.push({ id, kind, situation: population, outcome: { endpoint }, statement,
      intervention: contrast.intervention, comparator: contrast.comparator, assay: contrast.assay,
      evidence: [{ result, inference, direction: "supports", applicability }] });
    slice.defeaters.push({ id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "This estimate has no control arm. " + limit : limit });
  };
}

const ae = "adverse-event";
const stop = "treatment-discontinuation";
const os = "overall-survival";
const cr = "complete-response";
const dfs = "disease-free-survival";
const rate = "rate-description";
const assigned = "randomized-comparison";
const subgroup = "randomized-subgroup";
const single = "single-arm";
const uncontrolled = { comparator: [], comparatorKind: "none" as const };
const nmibc: Situation = { cancer: "non-muscle-invasive-bladder-cancer" };
const tar = report(bladder, nmibc, { intervention: ["tar-200"], ...uncontrolled });
const both = report(bladder, nmibc, { intervention: ["tar-200", "cetrelimab"], ...uncontrolled });
const cet = report(bladder, nmibc, { intervention: ["cetrelimab"], ...uncontrolled });
const separate = "Enrolment changed during the study. The investigators did not test differences between cohorts.";
const follow = "The short follow-up limits what can be said about later outcomes.";
const toxicity = "Only patients who started treatment contributed. The small cohorts could miss uncommon harms.";
const split = "No interaction test established a difference between these subgroups.";
const subset = { subgroup: "The report does not state whether this subgroup analysis was prespecified." };

both("sun-c1-cr", cr, "With TAR-200 and cetrelimab, central review found a complete response in 67.9% of patients with carcinoma in situ.", separate);
both("sun-c1-os", os, "An estimated 98% of the combination cohort were alive at a year.", follow);
both("sun-c1-ae", ae, "With the combination, 20 of 53 patients had a treatment-related event of grade 3 or higher.", toxicity);
both("sun-c1-serious", ae, "Eight patients in the combination cohort had a serious treatment-related event.", toxicity);
both("sun-c1-stop", stop, "In the combination cohort, 13 of 53 patients stopped cetrelimab because of treatment-related events.", toxicity);
both("sun-c1-stop-tar", stop, "In the combination cohort, 14 of 53 patients stopped TAR-200 because of treatment-related events.", toxicity);

tar("sun-c2-cr", cr, "With TAR-200 alone, central review confirmed complete responses in 70 of 85 patients with carcinoma in situ.", separate);
tar("sun-c2-os", os, "An estimated 94.7% of patients with carcinoma in situ given TAR-200 alone were alive at 12 months.", follow);
tar("sun-c2-cr-12", cr, "At 12 months, 45.9% of the carcinoma in situ cohort receiving TAR-200 alone had a complete response.", follow);
tar("sun-c2-papillary", cr, "With TAR-200 alone, 82.1% of patients with carcinoma in situ and concurrent papillary disease had a complete response.", split, single, subset);
tar("sun-c2-no-papillary", cr, "With TAR-200 alone, 82.5% of patients with carcinoma in situ without papillary disease had a complete response.", split, single, subset);
tar("sun-c2-dor", cr, "Among responders with carcinoma in situ receiving TAR-200 alone, median response duration was 25.8 months.", "Only responders contributed. The upper confidence limit could not be estimated.");
tar("sun-c2-progression", "clinical-progression", "With TAR-200 alone for carcinoma in situ, 7 of 85 patients progressed to T2 or higher.", follow);
tar("sun-c2-ae", ae, "With TAR-200 alone for carcinoma in situ, 11 of 85 patients had a treatment-related event of grade 3 or higher.", toxicity);
tar("sun-c2-serious", ae, "Five patients receiving TAR-200 alone for carcinoma in situ had a serious treatment-related event.", toxicity);
tar("sun-c2-stop", stop, "Three patients with carcinoma in situ stopped TAR-200 monotherapy because of treatment-related events.", toxicity);

cet("sun-c3-cr", cr, "With cetrelimab alone, central review found a complete response in 46.4% of patients with carcinoma in situ.", separate);
cet("sun-c3-os", os, "The estimated proportion alive at a year with cetrelimab alone was 100%.", follow);
cet("sun-c3-ae", ae, "With cetrelimab alone, 2 of 28 patients had a treatment-related event of grade 3 or higher.", toxicity);
cet("sun-c3-serious", ae, "One patient receiving cetrelimab alone had serious treatment-related myopericarditis.", toxicity);
cet("sun-c3-stop", stop, "Two patients stopped cetrelimab monotherapy because of treatment-related events.", toxicity);

tar("sun-c4-dfs-6", dfs, "With TAR-200 for papillary disease alone, an estimated 85.3% were disease-free at 6 months.", follow);
tar("sun-c4-dfs-9", dfs, "With TAR-200 for papillary disease alone, an estimated 81.1% were disease-free at 9 months.", follow);
tar("sun-c4-dfs-12", dfs, "With TAR-200 for papillary disease alone, an estimated 70.2% were disease-free at 12 months.", follow);
tar("sun-c4-dfs-median", dfs, "Median disease-free time could not be estimated in the papillary-only cohort.", follow);
tar("sun-c4-dfs-ta", dfs, "For high-grade Ta disease, the estimated disease-free rate at a year was 70.0% with TAR-200.", split, single, subset);
tar("sun-c4-dfs-t1", dfs, "For T1 disease, the estimated disease-free rate at a year was 72.2% with TAR-200.", split, single, subset);
tar("sun-c4-ae", ae, "With TAR-200 for papillary disease alone, 7 of 52 patients had a treatment-related event of grade 3 or higher.", toxicity);
tar("sun-c4-serious", ae, "Three patients receiving TAR-200 for papillary disease alone had a serious treatment-related event.", toxicity);
tar("sun-c4-stop", stop, "Four patients in the papillary-only cohort stopped TAR-200 because of treatment-related events.", toxicity);

const ruca = report(prostate, { ...AFTER_ARPI, priorTaxane: ["given"] }, { intervention: ["rucaparib"], ...uncontrolled });
const measured = "Reviewers disagreed about which tumours were measurable. The review populations overlap.";
const psa = "A confirmed PSA decline alone does not establish a clinical benefit.";
const genomic = "Small, overlapping molecular groups limit interpretation. The study did not test a treatment interaction.";
const exploratory = { analysis: "The genomic analyses were exploratory.", ...subset };
const early = "Safety follow-up ended earlier than efficacy follow-up. Events during treatment can have other causes.";
ruca("triton-irr", "objective-response", "Independent review confirmed responses in 27 of 62 patients with measurable BRCA-altered disease on rucaparib.", measured);
ruca("triton-inv", "objective-response", "Investigators confirmed responses in 33 of 65 patients they judged to have measurable disease on rucaparib.", measured);
ruca("triton-psa", "psa-response", "On rucaparib, 63 of 115 patients had a confirmed PSA response.", psa);
ruca("triton-brca1", "psa-response", "Among patients with a BRCA1 alteration, 2 of 13 had a PSA response.", genomic, single, exploratory);
ruca("triton-mono", "psa-response", "With a monoallelic BRCA alteration, 1 of 9 patients had a PSA response.", genomic, single, exploratory);
ruca("triton-bi", "psa-response", "With a biallelic BRCA alteration, 27 of 36 patients had a PSA response.", genomic, single, exploratory);
ruca("triton-loss", "psa-response", "With homozygous BRCA loss, 17 of 21 patients had a PSA response.", genomic, single, exploratory);
const rpfs = "radiographic-progression-free-survival";
const imaging = "The same patients contributed to both imaging assessments.";
ruca("triton-rpfs-central", rpfs, "Independent review estimated a median of 9 months to radiographic progression or death on rucaparib.", imaging);
ruca("triton-rpfs-local", rpfs, "Investigators estimated a median of 8.5 months to radiographic progression or death on rucaparib.", imaging);
ruca("triton-os", os, "An estimated 73% of the BRCA-altered group were alive at 12 months on rucaparib.", "The overall survival analysis was immature.", single,
  { immature: "Fewer than half the expected events had occurred." });
ruca("triton-ae", ae, "During rucaparib treatment, 70 of 115 patients had a treatment-emergent event of grade 3 or higher.", early);
ruca("triton-hold", ae, "Adverse events prompted a rucaparib interruption in 65 of 115 patients.", early);
ruca("triton-reduce", ae, "Adverse events prompted a rucaparib dose reduction in 47 of 115 patients.", early);
ruca("triton-stop", stop, "Nine patients stopped rucaparib because of treatment-emergent adverse events.", early);
ruca("triton-fatal", ae, "Three patients died from treatment-emergent events. The investigator attributed one death to rucaparib.", early);

const trueNeedling = { kind: "procedure", id: "true-acupuncture" } as const;
const sham = { kind: "procedure", id: "sham-acupuncture" } as const;
const care = { kind: "strategy", id: "standard-oral-care" } as const;
const againstCare = report(head, hn, { intervention: [trueNeedling], comparator: [care], comparatorKind: "active" });
const againstSham = report(head, hn, { intervention: [trueNeedling], comparator: [sham], comparatorKind: "active" });
const shamCare = report(head, hn, { intervention: [sham], comparator: [care], comparatorKind: "active" });
// The omnibus tests concern all treatment groups together.
const across = report(head, hn, { intervention: [], comparator: [], comparatorKind: "none" });
const needling = report(head, hn, { intervention: [{ kind: "procedure", id: "acupuncture" }], ...uncontrolled });
const dry = "persistent-symptoms";
const scale = "Lower scores indicate less dry mouth. The mean difference fell short of the authors’ threshold for clinical importance.";
const missing = "Patients with advanced disease were more likely to lack follow-up. The table gives percentages without item-specific denominators.";
const site = "The centres also differed in inpatient care and treatment setting. The comparison cannot isolate the cause of the difference.";
const sites = { analysis: "The institution analyses were exploratory.", subgroup: "The centres represent different care settings." };
againstCare("xq-care", dry, "A year after radiotherapy, adjusted dry mouth scores averaged 26.6 with true acupuncture and 34.8 with standard care.", scale, assigned);
againstSham("xq-sham", dry, "The difference in dry mouth scores between true and sham acupuncture at a year was statistically uncertain (P = 0.06).", scale, assigned);
across("xq-incidence-all", dry, "At a year, clinically significant dry mouth affected 34.6% with true acupuncture, 47.8% with sham acupuncture and 55.1% with standard care.", missing, rate);
across("xq-incidence-fudan", dry, "At Fudan, the rates of clinically significant dry mouth at a year differed across groups (P = 0.003).", missing, rate, sites);
across("xq-incidence-anderson", dry, "At MD Anderson, the test across groups for clinically significant dry mouth at a year was inconclusive (P = 0.21).", missing, rate, sites);
across("xq-interaction", dry, "The repeated-measures analysis found that differences in dry mouth scores across groups varied by centre (interaction P = 0.02).", site, subgroup, { analysis: sites.analysis });
againstCare("xq-fudan-care", dry, "At Fudan, patients reported less dry mouth with true acupuncture than with standard care (P = 0.005).", site, subgroup, sites);
againstSham("xq-fudan-sham", dry, "At Fudan, patients reported less dry mouth with true than with sham acupuncture (P = 0.004).", site, subgroup, sites);
shamCare("xq-fudan-sham-care", dry, "At Fudan, the difference in dry mouth scores between sham acupuncture and standard care was uncertain (P = 0.92).", site, subgroup, sites);
againstCare("xq-anderson-care", dry, "At MD Anderson, the difference between true acupuncture and standard care was uncertain (P = 0.07).", site, subgroup, sites);
againstSham("xq-anderson-sham", dry, "At MD Anderson, the difference between true and sham acupuncture was uncertain (P = 0.44).", site, subgroup, sites);
shamCare("xq-anderson-sham-care", dry, "At MD Anderson, patients reported less dry mouth with sham acupuncture than with standard care (P = 0.01).", site, subgroup, sites);
needling("xq-ae", ae, "Fudan reported one acupuncture-related event, pain at an ear needling site.", "The article gives neither an arm assignment for this event nor a treated denominator for a risk estimate.");

const cap = report(npc, firstLineAntibody, arms.captain);
const assay = "Local real-time quantitative PCR for plasma Epstein-Barr virus DNA";
const ebv = report(npc, firstLineAntibody, { ...arms.captain, assay });
const cam = { ...uncontrolled, intervention: arms.captain.intervention };
const course = report(npc, firstLineAntibody, cam);
const clearance = report(npc, firstLineAntibody, { ...cam, assay });
const post = { analysis: "This analysis was post hoc." };
const multiple = "The study did not adjust for multiple tests of overall survival.";
const selection = "Clearance was measured during treatment. Patients had to remain under observation for repeat testing. The association cannot establish a treatment effect.";
const association = "prognostic-association";
cap("cap-age", os, "After adjustment for the age imbalance, the hazard ratio for death with added camrelizumab was 0.65.", multiple, assigned, post);
ebv("cap-negative", os, "With undetectable baseline Epstein-Barr virus DNA, the hazard ratio for death with added camrelizumab was 1.04.", split, subgroup,
  { ...subset, imprecise: "The interval includes both a lower and a higher hazard." });
cap("cap-deaths", os, "At the updated analysis, 85 of 134 patients assigned camrelizumab and 95 of 129 assigned placebo had died.", "The counts ignore censoring and follow-up length.", rate, post);
cap("cap-subsequent", "treatment-received", "After study treatment, 82 of 134 patients assigned camrelizumab and 97 of 129 assigned placebo received further anticancer therapy.", "Subsequent treatment was not randomly assigned.", rate);
clearance("cap-clear-hr", os, "Among patients given camrelizumab with detectable baseline viral DNA, rapid clearance was associated with a lower hazard of death (hazard ratio 0.32).", selection, association, post);
clearance("cap-clear-median", os, "In the camrelizumab group, median overall survival was 50.5 months with rapid viral DNA clearance and 27.8 months without it.", selection, association, post);
clearance("cap-clear-rate", os, "In the camrelizumab group, five-year survival was 46.8% with rapid viral DNA clearance and 7.5% without it.", selection, association, post);
course("cap-stop", stop, "In the camrelizumab group, 26 of 134 patients stopped for reasons other than progression or death.", "The authors combined adverse events, withdrawal, physical decline and investigator decisions. The toxicity rate cannot be isolated.", single, post);
course("cap-duration", os, "Among patients who completed the planned camrelizumab course, estimated five-year survival was 87.1%.", "Completing treatment required surviving long enough to do so. This comparison cannot show that longer treatment caused better outcomes.", association, post);
