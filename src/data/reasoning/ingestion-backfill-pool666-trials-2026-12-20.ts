import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool666-trials-2026-12-20.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const myelomaIneligible = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["newly-diagnosed"],
  myelomaTransplant: ["ineligible"],
} as const satisfies Situation;

const targitEarlyBreast = {
  cancer: "breast-cancer",
  phase: ["adjuvant-after-primary-surgery"],
  clinicalStage: ["I", "II"],
  breastProcedure: ["conservation"],
} as const satisfies Situation;

const nsclcNonSquamFirst = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const designs = {
  claridex: {
    slice: "myeloma-treatment",
    population: myelomaIneligible,
    regimen: "Clarithromycin plus lenalidomide and dexamethasone (C-Rd) versus lenalidomide and dexamethasone (Rd)",
    comparator: ["lenalidomide", "dexamethasone"],
    comparatorKind: "active",
  },
  targit: {
    slice: "breast-radiotherapy",
    population: targitEarlyBreast,
    regimen: "Risk-adapted radiation during lumpectomy versus postoperative whole-breast radiation",
    comparatorKind: "active",
  },
  targitReceived: {
    slice: "breast-radiotherapy",
    population: targitEarlyBreast,
    regimen: "Risk-adapted TARGIT-IORT split by receipt of supplemental whole-breast radiation versus whole-breast radiation",
    comparatorKind: "active",
  },
  kn189jp: {
    slice: "metastatic-nsclc",
    population: nsclcNonSquamFirst,
    intervention: ["pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"],
    comparator: ["pemetrexed", "carboplatin", "cisplatin"],
    comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  claridexPrimary:
    "GEM-CLARIDEX was an open-label randomised trial whose progression-free survival confidence interval crosses no effect; the Abstract prints an inverted hazard ratio relative to the Results text.",
  claridexSecondary:
    "GEM-CLARIDEX did not meet its primary progression-free survival endpoint; secondary endpoints were unadjusted for multiplicity.",
  claridexResponse:
    "GEM-CLARIDEX did not meet its primary progression-free survival endpoint; Table prints Fisher exact P values matching one-sided tests and percentages slightly discordant with printed arm denominators.",
  claridexMrd:
    "GEM-CLARIDEX did not meet its primary progression-free survival endpoint; MRD was assessed only in a small post-randomisation subset of patients achieving complete response.",
  claridexSubgroup:
    "GEM-CLARIDEX did not meet its primary progression-free survival endpoint; subgroup analyses were unadjusted without interaction tests, and the Results text prints inverted hazard ratios relative to the table.",
  claridexSafety:
    "GEM-CLARIDEX was open label and safety tables use randomised arm sizes despite slightly fewer patients receiving at least one treatment cycle; delayed steroid clearance from clarithromycin was proposed as a mechanism.",
  targitSubgroup:
    "Secondary subgroup analysis of TARGIT-A without formal multiplicity adjustment; the trial compared risk-adapted policies in which selected patients also received supplemental whole-breast radiation.",
  targitPostHoc:
    "Post-hoc subgroup analysis prompted during peer review without multiplicity adjustment; risk-adapted TARGIT-IORT included supplemental whole-breast radiation for patients with higher-risk pathology.",
  targitInteraction:
    "Exploratory time-dependent interaction analysis based on post-randomisation local recurrence events, which were few in both arms.",
  targitPostRand:
    "Exploratory comparison splitting the TARGIT-IORT arm by post-randomisation selection for supplemental external beam radiotherapy rather than random allocation.",
  targitSupp:
    "Descriptive proportion within the TARGIT-IORT arm reflecting multidisciplinary risk-adapted selection for supplemental whole-breast radiation.",
  kn189jpPrimary:
    "Descriptive Japanese subpopulation and extension cohort with small sample size and no preplanned inferential hypothesis testing; the confidence interval crosses no effect.",
  kn189jpSecondary:
    "Descriptive Japanese subpopulation and extension cohort with small sample size and no preplanned inferential hypothesis testing.",
  kn189jpSafety:
    "Small as-treated Japanese cohort; adverse events were reported irrespective of treatment attribution and without inferential comparison.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const additions: SliceAdditions = {
  "myeloma-treatment": {
    cohorts: [
      {
        id: "p666-claridex-itt",
        n: 286,
        description: "GEM-CLARIDEX (NCT02575144) randomised transplant-ineligible newly diagnosed multiple myeloma patients aged 65 years or older to C-Rd or Rd.",
      },
      {
        id: "p666-claridex-safety",
        containedIn: "p666-claridex-itt",
        n: 286,
        description: "GEM-CLARIDEX safety population reported in Tables 4 and 5 (275 patients received at least one treatment cycle).",
      },
      {
        id: "p666-claridex-mrd",
        containedIn: "p666-claridex-itt",
        n: 29,
        description: "GEM-CLARIDEX patients achieving complete response evaluated for minimal residual disease by next-generation flow cytometry.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "breast-radiotherapy": {
    cohorts: [
      {
        id: "p666-targit-iort-ebrt-vs-ebrt",
        containedIn: "b25-targit",
        description: "TARGIT-A exploratory comparison of patients allocated TARGIT-IORT who received supplemental EBRT versus patients allocated EBRT.",
      },
      {
        id: "p666-targit-iort-only-vs-ebrt",
        containedIn: "b25-targit",
        description: "TARGIT-A exploratory comparison of patients allocated TARGIT-IORT who did not receive supplemental EBRT versus patients allocated EBRT.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p666-kn189jp-itt",
        n: 40,
        description: "KEYNOTE-189 Japan Study (NCT02578680 and NCT03950674) combining Japanese patients from global KEYNOTE-189 and the Japan extension study.",
      },
      {
        id: "p666-kn189jp-responders",
        containedIn: "p666-kn189jp-itt",
        description: "KEYNOTE-189 Japan Study patients with confirmed complete or partial response by blinded independent central review.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const rules: PoolRules = {
  applicability(r: PoolRow) {
    const notes: Record<string, string> = {};
    if (r.subgroup) {
      notes.subgroup = `Subgroup analysis (${r.subgroup.definition}).`;
    }
    if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
      notes.analysis = `${r.analysis === "post-hoc" ? "Post-hoc" : "Exploratory"} analysis without multiplicity adjustment.`;
    }
    if (
      r.kind === "relative-effect" &&
      r.confidenceInterval &&
      r.confidenceInterval.lower <= 1 &&
      r.confidenceInterval.upper >= 1
    ) {
      notes.imprecise = "The confidence interval crosses no effect.";
    }
    return notes;
  },
  kind(r: PoolRow, c) {
    if (c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation" || c.endpoint === "second-primary") {
      return "safety";
    }
    if (r.kind === "interaction-test") return "prognosis";
    if (
      descriptiveAnalysis(r) ||
      r.groupBasis === "single-group" ||
      r.groupBasis === "observed-outcome" ||
      r.id.startsWith("34036692-")
    ) {
      return "rate";
    }
    return DEFAULT_RULES.kind(r, c);
  },
  inference(r: PoolRow, c) {
    if (r.id.startsWith("34035435-nbcm-")) return "observational-comparison";
    if (r.groupBasis === "observed-outcome") return "prognostic-association";
    if (r.groupBasis === "single-group" || r.endpointType === "safety") return "rate-description";
    if (r.subgroup || r.id.startsWith("34036692-")) return "randomized-subgroup";
    return DEFAULT_RULES.inference(r, c);
  },
};

export const pool666 = definePool<DesignKey, LimitKey>({
  pool: 666,
  results: batch,
  additions,
  designs,
  limits,
  rules,
  readings: [
    // 34021118: GEM-CLARIDEX (myeloma-treatment)
    [
      "34021118-pfs-hr",
      "claridex",
      "progression-free-survival",
      "claridexPrimary",
      "In GEM-CLARIDEX for newly diagnosed transplant-ineligible multiple myeloma, adding clarithromycin to lenalidomide and dexamethasone did not improve progression-free survival over lenalidomide and dexamethasone alone (hazard ratio 1.293, 95% CI 0.919 to 1.818; P = 0.14).",
    ],
    [
      "34021118-pfs-median",
      "claridex",
      "progression-free-survival",
      "claridexPrimary",
      "In GEM-CLARIDEX, median progression-free survival was 23 months (95% CI 15.3 to 30.6) with clarithromycin plus lenalidomide and dexamethasone versus 29 months (95% CI 22.4 to 35.5) with lenalidomide and dexamethasone alone.",
    ],
    [
      "34021118-pfs-19m",
      "claridex",
      "progression-free-survival",
      "claridexPrimary",
      "At 19 months in GEM-CLARIDEX, estimated progression-free survival was 53.4% (95% CI 44.5 to 62.2) with clarithromycin plus lenalidomide and dexamethasone versus 61.9% (95% CI 53.5 to 70.3) with lenalidomide and dexamethasone alone.",
    ],
    [
      "34021118-os-deaths",
      "claridex",
      "overall-survival",
      "claridexSecondary",
      "At a median follow-up of 19 months in GEM-CLARIDEX, 46 of 143 patients (32.1%) in the clarithromycin arm and 38 of 143 (26.5%) in the control arm had died, with median overall survival not reached in either arm.",
    ],
    [
      "34021118-orr",
      "claridex",
      "objective-response",
      "claridexSecondary",
      "In GEM-CLARIDEX, the overall response rate was 71.5% with clarithromycin plus lenalidomide and dexamethasone versus 76.4% with lenalidomide and dexamethasone alone.",
    ],
    [
      "34021118-cr-or-better",
      "claridex",
      "complete-response-or-better",
      "claridexResponse",
      "In GEM-CLARIDEX, complete response or better was recorded in 33 patients (22.6%) in the clarithromycin arm versus 21 patients (14.4%) in the control arm (one-sided Fisher exact P = 0.048).",
    ],
    [
      "34021118-scr",
      "claridex",
      "stringent-complete-response",
      "claridexResponse",
      "In GEM-CLARIDEX, stringent complete response was recorded in 31 patients (21.3%) in the clarithromycin arm versus 18 patients (12.4%) in the control arm (one-sided Fisher exact P = 0.029).",
    ],
    [
      "34021118-mrd-neg",
      "claridex",
      "mrd-negativity",
      "claridexMrd",
      "Among patients achieving complete response evaluated for minimal residual disease in GEM-CLARIDEX, undetectable MRD was observed in 4 of 15 (27%) in the clarithromycin arm and 5 of 14 (36%) in the control arm.",
    ],
    [
      "34021118-pfs-age-lt75",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients younger than 75 years, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 1.02 (95% CI 0.59 to 1.75).",
    ],
    [
      "34021118-pfs-age-ge75",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients aged 75 years or older, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 1.56 (95% CI 1.00 to 2.42).",
    ],
    [
      "34021118-pfs-riss3",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients with R-ISS stage III myeloma, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 3.89 (95% CI 1.41 to 10.7).",
    ],
    [
      "34021118-pfs-ecog-ge2",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients with ECOG performance status 2 or higher, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 1.99 (95% CI 1.13 to 3.51).",
    ],
    [
      "34021118-pfs-hr-cyto",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients with high-risk cytogenetics, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 2.16 (95% CI 0.96 to 4.86).",
    ],
    [
      "34021118-pfs-sr-cyto",
      "claridex",
      "progression-free-survival",
      "claridexSubgroup",
      "In GEM-CLARIDEX patients with standard-risk cytogenetics, the progression-free survival hazard ratio for clarithromycin plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone was 1.22 (95% CI 0.81 to 1.84).",
    ],
    [
      "34021118-ae-sae",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, serious adverse events occurred in 55.9% of patients in the clarithromycin arm versus 47.6% in the control arm.",
    ],
    [
      "34021118-ae-discont",
      "claridex",
      "treatment-discontinuation",
      "claridexSafety",
      "In GEM-CLARIDEX, adverse events led to discontinuation of trial treatment in 25% of patients in the clarithromycin arm versus 19.5% in the control arm.",
    ],
    [
      "34021118-ae-fatal",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, adverse events resulting in death occurred in 36 of 143 patients (25%) in the clarithromycin arm versus 22 of 143 (15%) in the control arm.",
    ],
    [
      "34021118-ae-g34-steroid",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, grade 3 or 4 steroid-related adverse events occurred in 22 of 143 patients (15%) in the clarithromycin arm versus 9 of 143 (6%) in the control arm (P = 0.021).",
    ],
    [
      "34021118-ae-g34-asthenia",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, grade 3 or 4 asthenia occurred in 16 of 143 patients (11%) in the clarithromycin arm versus 4 of 143 (3%) in the control arm (P = 0.009).",
    ],
    [
      "34021118-ae-g34-infections",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, grade 3 or 4 infections occurred in 43 of 143 patients (30%) in the clarithromycin arm versus 36 of 143 (25%) in the control arm (P = 0.428).",
    ],
    [
      "34021118-ae-g34-neutropenia",
      "claridex",
      "adverse-event",
      "claridexSafety",
      "In GEM-CLARIDEX, grade 3 or 4 neutropenia occurred in 17 of 143 patients (12%) in the clarithromycin arm versus 28 of 143 (19%) in the control arm (P = 0.104).",
    ],
    [
      "34021118-ae-spm",
      "claridex",
      "second-primary",
      "claridexSafety",
      "In GEM-CLARIDEX, invasive second primary cancers occurred in 4 of 143 patients (3%) in the clarithromycin arm versus 1 of 143 (1%) in the control arm (P = 0.371).",
    ],

    // 34035435: TARGIT-A secondary analyses (breast-radiotherapy)
    [
      "34035435-lrfs-grade12",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with grade 1 or 2 breast cancer (n = 1797), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.08 (95% CI 0.83 to 1.40).",
    ],
    [
      "34035435-lrfs-grade3",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with grade 3 breast cancer (n = 443), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.26 (95% CI 0.82 to 1.94).",
    ],
    [
      "34035435-lrfs-er-pos",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with ER-positive breast cancer (n = 2035), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.12 (95% CI 0.87 to 1.42).",
    ],
    [
      "34035435-lrfs-er-neg",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with ER-negative breast cancer (n = 207), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 0.95 (95% CI 0.55 to 1.65).",
    ],
    [
      "34035435-lrfs-her2-neg",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with HER2-negative breast cancer (n = 1845), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.12 (95% CI 0.87 to 1.44).",
    ],
    [
      "34035435-lrfs-her2-pos",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with HER2-positive breast cancer (n = 320), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.36 (95% CI 0.81 to 2.27).",
    ],
    [
      "34035435-lrfs-ln-neg",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with lymph node-negative breast cancer (n = 1765), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.14 (95% CI 0.88 to 1.46).",
    ],
    [
      "34035435-lrfs-ln-pos",
      "targit",
      "recurrence-free-survival",
      "targitSubgroup",
      "In TARGIT-A patients with lymph node-positive breast cancer (n = 488), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.07 (95% CI 0.68 to 1.70).",
    ],
    [
      "34035435-lrfs-lower-risk",
      "targit",
      "recurrence-free-survival",
      "targitPostHoc",
      "In the TARGIT-A lower-risk subgroup (n = 1468), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.05 (95% CI 0.77 to 1.44; P = 0.7450).",
    ],
    [
      "34035435-lrfs-not-lower-risk",
      "targit",
      "recurrence-free-survival",
      "targitPostHoc",
      "In the TARGIT-A not-lower-risk subgroup (n = 830), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 1.24 (95% CI 0.91 to 1.70; P = 0.1715).",
    ],
    [
      "34035435-lrfs-tnbc",
      "targit",
      "recurrence-free-survival",
      "targitPostHoc",
      "In TARGIT-A patients with triple-negative breast cancer (n = 143), the local recurrence-free survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 0.87 (95% CI 0.45 to 1.67; P = 0.6840).",
    ],
    [
      "34035435-os-lower-risk",
      "targit",
      "overall-survival",
      "targitPostHoc",
      "In the TARGIT-A lower-risk subgroup (n = 1468), the overall survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 0.65 (95% CI 0.44 to 0.96; P = 0.0308), with 12-year survival of 91.7% versus 87.3%.",
    ],
    [
      "34035435-os-grade12",
      "targit",
      "overall-survival",
      "targitPostHoc",
      "In TARGIT-A patients with grade 1 or 2 breast cancer (n = 1797), the overall survival hazard ratio for risk-adapted TARGIT-IORT versus whole-breast EBRT was 0.72 (95% CI 0.53 to 0.98; P = 0.0361), with 12-year survival of 89.3% versus 84.9%.",
    ],
    [
      "34035435-int-lr-dm",
      "targit",
      "distant-metastasis",
      "targitInteraction",
      "In TARGIT-A (n = 2298), the association between local recurrence and subsequent distant disease differed between the EBRT and TARGIT-IORT arms (interaction P = 0.008).",
    ],
    [
      "34035435-int-lr-bcm",
      "targit",
      "breast-cancer-mortality",
      "targitInteraction",
      "In TARGIT-A (n = 2298), the association between local recurrence and breast cancer mortality differed between the EBRT and TARGIT-IORT arms (interaction P = 0.003).",
    ],
    [
      "34035435-int-lr-os",
      "targit",
      "overall-survival",
      "targitInteraction",
      "In TARGIT-A (n = 2298), the association between local recurrence and overall mortality differed between the EBRT and TARGIT-IORT arms (interaction P = 0.020).",
    ],
    [
      "34035435-supp-ebrt",
      "targit",
      "treatment-received",
      "targitSupp",
      "In TARGIT-A, 241 of 1140 patients randomised to risk-adapted TARGIT-IORT received supplemental external beam radiotherapy.",
    ],

    // 34036692: KEYNOTE-189 Japan Study (metastatic-nsclc)
    [
      "34036692-os-hr",
      "kn189jp",
      "overall-survival",
      "kn189jpPrimary",
      "In the KEYNOTE-189 Japan Study for untreated metastatic nonsquamous NSCLC without EGFR or ALK alterations (n = 40), the overall survival hazard ratio for pembrolizumab plus pemetrexed-platinum versus placebo plus pemetrexed-platinum was 0.29 (95% CI 0.07 to 1.15).",
    ],
    [
      "34036692-os-median",
      "kn189jp",
      "overall-survival",
      "kn189jpPrimary",
      "In the KEYNOTE-189 Japan Study (n = 40), median overall survival was not reached with pembrolizumab plus pemetrexed-platinum (n = 25) versus 25.9 months (95% CI 11.9 to 29.0) with placebo plus pemetrexed-platinum (n = 15).",
    ],
    [
      "34036692-os-12m",
      "kn189jp",
      "overall-survival",
      "kn189jpSecondary",
      "In the KEYNOTE-189 Japan Study (n = 40), estimated 12-month overall survival was 92% with pembrolizumab plus pemetrexed-platinum (n = 25) versus 80% with placebo plus pemetrexed-platinum (n = 15).",
    ],
    [
      "34036692-pfs-hr",
      "kn189jp",
      "progression-free-survival",
      "kn189jpPrimary",
      "In the KEYNOTE-189 Japan Study (n = 40), the progression-free survival hazard ratio for pembrolizumab plus pemetrexed-platinum versus placebo plus pemetrexed-platinum was 0.62 (95% CI 0.27 to 1.42).",
    ],
    [
      "34036692-pfs-median",
      "kn189jp",
      "progression-free-survival",
      "kn189jpPrimary",
      "In the KEYNOTE-189 Japan Study (n = 40), median progression-free survival was 16.5 months (95% CI 8.8 to 21.1) with pembrolizumab plus pemetrexed-platinum (n = 25) versus 7.1 months (95% CI 4.7 to 21.4) with placebo plus pemetrexed-platinum (n = 15).",
    ],
    [
      "34036692-pfs-12m",
      "kn189jp",
      "progression-free-survival",
      "kn189jpSecondary",
      "In the KEYNOTE-189 Japan Study (n = 40), estimated 12-month progression-free survival was 64% with pembrolizumab plus pemetrexed-platinum (n = 25) versus 29% with placebo plus pemetrexed-platinum (n = 15).",
    ],
    [
      "34036692-orr",
      "kn189jp",
      "objective-response",
      "kn189jpSecondary",
      "In the KEYNOTE-189 Japan Study, confirmed objective response rate by blinded central review was 56% (95% CI 34.9 to 75.6) with pembrolizumab plus pemetrexed-platinum (n = 25) versus 33% (95% CI 11.8 to 61.6) with placebo plus pemetrexed-platinum (n = 15).",
    ],
    [
      "34036692-ae-g34",
      "kn189jp",
      "adverse-event",
      "kn189jpSafety",
      "In the KEYNOTE-189 Japan Study, grade 3 or 4 all-cause adverse events occurred in 18 of 25 patients (72%) on pembrolizumab plus pemetrexed-platinum versus 9 of 15 (60%) on placebo plus pemetrexed-platinum, with no grade 5 events.",
    ],
    [
      "34036692-ae-discont",
      "kn189jp",
      "treatment-discontinuation",
      "kn189jpSafety",
      "In the KEYNOTE-189 Japan Study, adverse events led to discontinuation of any treatment component in 9 of 25 patients (36%) on pembrolizumab plus pemetrexed-platinum versus 3 of 15 (20%) on placebo plus pemetrexed-platinum.",
    ],
    [
      "34036692-ae-imae-any",
      "kn189jp",
      "adverse-event",
      "kn189jpSafety",
      "In the KEYNOTE-189 Japan Study, immune-mediated adverse events and infusion reactions of any grade occurred in 10 of 25 patients (40%) on pembrolizumab plus pemetrexed-platinum versus 3 of 15 (20%) on placebo plus pemetrexed-platinum.",
    ],
    [
      "34036692-ae-imae-g34",
      "kn189jp",
      "adverse-event",
      "kn189jpSafety",
      "In the KEYNOTE-189 Japan Study, grade 3 or 4 immune-mediated adverse events and infusion reactions occurred in 4 of 25 patients (16%) on pembrolizumab plus pemetrexed-platinum versus 2 of 15 (13%) on placebo plus pemetrexed-platinum.",
    ],
  ],
});
