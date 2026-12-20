import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool664-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const ovarianAdvanced = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
} as const satisfies Situation;

const ovarianStage3 = {
  cancer: "ovarian",
  clinicalStage: ["III"],
} as const satisfies Situation;

const ovarianStage4 = {
  cancer: "ovarian",
  clinicalStage: ["IV"],
} as const satisfies Situation;

const rccFirstLine = {
  cancer: "rcc",
  phase: ["metastatic-first-line"],
  rccHistology: ["clear-cell"],
} as const satisfies Situation;

const nsclcNonSquamFirst = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const indolentNhlRelapsed = {
  cancer: "non-hodgkin-lymphoma",
} as const satisfies Situation;

const flRelapsed = {
  cancer: "follicular-lymphoma",
  flSetting: ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"],
} as const satisfies Situation;

const mzlRelapsed = {
  cancer: "marginal-zone-lymphoma",
} as const satisfies Situation;

const designs = {
  imagyn050: {
    slice: "ovarian-maintenance",
    population: ovarianAdvanced,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["bevacizumab", "paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
  imagyn050Stage3: {
    slice: "ovarian-maintenance",
    population: ovarianStage3,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["bevacizumab", "paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
  imagyn050Stage4: {
    slice: "ovarian-maintenance",
    population: ovarianStage4,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["bevacizumab", "paclitaxel", "carboplatin"],
    comparatorKind: "placebo",
  },
  javelinSrcc: {
    slice: "rcc-treatment",
    population: rccFirstLine,
    intervention: ["avelumab", "axitinib"],
    comparator: ["sunitinib"],
    comparatorKind: "active",
  },
  stella: {
    slice: "metastatic-nsclc",
    population: nsclcNonSquamFirst,
    intervention: [{ kind: "drug", id: "bevacizumab", qualifier: "mb02-biosimilar" }, "paclitaxel", "carboplatin"],
    comparator: [{ kind: "drug", id: "bevacizumab", qualifier: "eu-reference" }, "paclitaxel", "carboplatin"],
    comparatorKind: "active",
  },
  bendaInhl: {
    slice: "indolent-mantle-lymphoma",
    population: indolentNhlRelapsed,
    intervention: ["bendamustine"],
    comparator: [],
    comparatorKind: "none",
  },
  bendaFl: {
    slice: "indolent-mantle-lymphoma",
    population: flRelapsed,
    intervention: ["bendamustine"],
    comparator: [],
    comparatorKind: "none",
  },
  bendaMzl: {
    slice: "indolent-mantle-lymphoma",
    population: mzlRelapsed,
    intervention: ["bendamustine"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  imagynPrimary:
    "IMagyn050 did not meet its prespecified two-sided significance boundary for progression-free survival; BRCA and homologous recombination deficiency status were unavailable at randomisation.",
  imagynOs:
    "IMagyn050 missed its co-primary progression-free survival endpoints, and interim overall survival was immature with low event maturity at the primary cut-off.",
  imagynSecondary:
    "IMagyn050 missed its co-primary progression-free survival endpoints; secondary response rates were restricted to response-evaluable patients with measurable residual disease after primary surgery.",
  imagynSubgroup:
    "IMagyn050 missed its co-primary progression-free survival endpoints; exploratory and post hoc subgroup analyses were unadjusted for multiplicity and should be treated as hypothesis generating.",
  imagynSafety:
    "IMagyn050 missed its co-primary progression-free survival endpoints; safety outcomes reflect patients who received at least one dose of study treatment, extracted from the results text and abstract.",
  javelinSrcc:
    "Post hoc subgroup analysis of Choueiri and colleagues' phase 3 trial identified from local pathology reports without central slide review or multiplicity adjustment; sample size was small and overall survival remained immature.",
  javelinSrccDisc:
    "Post hoc subgroup analysis of Choueiri and colleagues' phase 3 trial without multiplicity adjustment; discontinuations in the combination arm are reported separately for avelumab and axitinib.",
  stellaPrimary:
    "STELLA was powered for short-term objective response rate equivalence with non-responder imputation for missing evaluations rather than long-term survival.",
  stellaSecondary:
    "Secondary survival and ad hoc response analyses in STELLA were descriptive without multiplicity adjustment, and follow-up ended before median overall survival was reached.",
  stellaSafety:
    "Safety outcomes in STELLA reflect treated patients through the end of the study across both chemotherapy combination and monotherapy maintenance periods.",
  bendaSingleArm:
    "Open-label, single-arm phase 3 study in Chinese adults pooling multiple indolent B-cell NHL subtypes, without a concurrent comparator or overall survival endpoint.",
  bendaSubgroup:
    "Open-label, single-arm phase 3 study without a concurrent comparator; subtype and alkylator-refractory subgroup analyses were exploratory with small sample sizes.",
} as const;

const additions = {
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p664-imagyn050-itt",
        description:
          "IMagyn050 intention-to-treat population: newly diagnosed FIGO stage III or IV epithelial ovarian, fallopian tube, or primary peritoneal cancer (atezolizumab n = 651 vs placebo n = 650, both with bevacizumab, paclitaxel, and carboplatin)",
        n: 1301,
      },
      {
        id: "p664-imagyn050-pdl1",
        description:
          "IMagyn050 PD-L1-positive population (VENTANA SP142 immune cells >= 1%)",
        n: 784,
        containedIn: ["p664-imagyn050-itt"],
      },
      {
        id: "p664-imagyn050-pdl1-ic5",
        description:
          "IMagyn050 exploratory PD-L1 high subgroup (immune cells >= 5%: atezolizumab n = 119 vs placebo n = 141)",
        n: 260,
        containedIn: ["p664-imagyn050-pdl1"],
      },
      {
        id: "p664-imagyn050-resp-itt",
        description:
          "IMagyn050 response-evaluable intention-to-treat patients with measurable residual disease after primary surgery (atezolizumab n = 251 vs placebo n = 239)",
        n: 490,
        containedIn: ["p664-imagyn050-itt"],
      },
      {
        id: "p664-imagyn050-resp-pdl1",
        description:
          "IMagyn050 response-evaluable PD-L1-positive patients (atezolizumab n = 169 vs placebo n = 158)",
        n: 327,
        containedIn: ["p664-imagyn050-resp-itt", "p664-imagyn050-pdl1"],
      },
      {
        id: "p664-imagyn050-safety",
        description:
          "IMagyn050 safety-evaluable population receiving at least one dose of study treatment",
        n: 1286,
        containedIn: ["p664-imagyn050-itt"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "rcc-treatment": {
    cohorts: [
      {
        id: "p664-jav-srcc",
        trial: "javelin-renal-101",
        description:
          "JAVELIN Renal 101 post hoc sarcomatoid RCC subgroup (avelumab plus axitinib n = 47 vs sunitinib n = 61)",
        n: 108,
        containedIn: ["p532-jav"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p664-stella-itt",
        description:
          "STELLA intention-to-treat population: first-line stage IIIB/IV non-squamous NSCLC (MB02 n = 315 vs EU-bevacizumab n = 312, both with paclitaxel and carboplatin)",
        n: 627,
      },
      {
        id: "p664-stella-safety",
        description:
          "STELLA safety population receiving at least one dose of investigational product (MB02 n = 311 vs EU-bevacizumab n = 310)",
        n: 621,
        containedIn: ["p664-stella-itt"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      {
        id: "p664-benda-inhl",
        description:
          "NCT01596621 primary analysis and safety set: Chinese adults with relapsed indolent B-cell NHL receiving bendamustine 120 mg/m2",
        n: 102,
      },
      {
        id: "p664-benda-inhl-resp",
        description:
          "NCT01596621 IRC objective responders evaluated for duration of response",
        n: 74,
        containedIn: ["p664-benda-inhl"],
      },
      {
        id: "p664-benda-inhl-fl",
        description: "NCT01596621 follicular lymphoma subgroup",
        n: 60,
        containedIn: ["p664-benda-inhl"],
      },
      {
        id: "p664-benda-inhl-mzl",
        description: "NCT01596621 marginal zone lymphoma subgroup",
        n: 17,
        containedIn: ["p664-benda-inhl"],
      },
      {
        id: "p664-benda-inhl-sll",
        description: "NCT01596621 small lymphocytic lymphoma subgroup",
        n: 24,
        containedIn: ["p664-benda-inhl"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(r) {
    const notes: Record<string, string> = {};
    if (
      r.kind === "relative-effect" &&
      r.endpointType !== "safety" &&
      !descriptiveAnalysis(r)
    ) {
      if (
        r.confidenceInterval &&
        r.confidenceInterval.lower <= 1 &&
        r.confidenceInterval.upper >= 1
      ) {
        notes.imprecise = "The confidence interval spans 1 (crosses no effect).";
      }
    }
    if (r.analysis === "interim") {
      notes.immature = "Interim analysis with immature survival follow-up.";
    }
    if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
      notes.analysis =
        r.analysis === "post-hoc"
          ? "Post hoc analysis without multiplicity adjustment."
          : "Exploratory analysis without multiplicity adjustment.";
    }
    if ("subgroup" in r && r.subgroup && r.subgroup.prespecified !== true) {
      notes.subgroup = "Subgroup analysis.";
    }
    return notes;
  },
  kind(r, { endpoint }) {
    if (
      r.endpointType === "safety" ||
      endpoint === "adverse-event" ||
      endpoint === "treatment-discontinuation"
    ) {
      return "safety";
    }
    if (r.groupBasis === "single-group" || descriptiveAnalysis(r)) {
      return "rate";
    }
    if (r.kind === "relative-effect") return "effect";
    if (
      (r.kind === "observed-proportion" || r.kind === "reported-percentage") &&
      "difference" in r &&
      r.difference
    ) {
      return "effect";
    }
    return "rate";
  },
  inference(r, { design }) {
    if (design.comparatorKind === "none" || r.groupBasis === "single-group") {
      return "single-arm";
    }
    if ("subgroup" in r && r.subgroup) {
      return "randomized-subgroup";
    }
    return "randomized-comparison";
  },
  uncontrolled: {
    when: (r, { design }) =>
      design.comparatorKind === "none" || r.groupBasis === "single-group",
    note: "No concurrent control group.",
  },
};

export const pool664 = definePool({
  pool: 664,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // 33891472 IMagyn050
    [
      "33891472-pfs-itt-hr",
      "imagyn050",
      "progression-free-survival",
      "imagynPrimary",
      "In IMagyn050 (1,301 patients with newly diagnosed stage III or IV ovarian cancer), adding atezolizumab versus placebo to paclitaxel, carboplatin, and bevacizumab gave a progression-free survival hazard ratio of 0.92 (95% CI 0.79 to 1.07; stratified log-rank P = 0.28), crossing no effect.",
    ],
    [
      "33891472-pfs-itt-median",
      "imagyn050",
      "progression-free-survival",
      "imagynPrimary",
      "In IMagyn050, median investigator-assessed progression-free survival in the intention-to-treat population was 19.5 months (95% CI 18.1 to 20.8; n = 651) with atezolizumab versus 18.4 months (95% CI 17.2 to 19.8; n = 650) with placebo, both alongside bevacizumab and chemotherapy.",
    ],
    [
      "33891472-pfs-pdl1-hr",
      "imagyn050",
      "progression-free-survival",
      "imagynPrimary",
      "In IMagyn050 (784 patients with PD-L1-positive newly diagnosed stage III or IV ovarian cancer), atezolizumab versus placebo with bevacizumab and chemotherapy gave a progression-free survival hazard ratio of 0.80 (95% CI 0.65 to 0.99; stratified log-rank P = 0.038), which did not meet the prespecified two-sided alpha of 0.002.",
    ],
    [
      "33891472-pfs-pdl1-median",
      "imagyn050",
      "progression-free-survival",
      "imagynPrimary",
      "In IMagyn050 (784 patients with PD-L1-positive newly diagnosed stage III or IV ovarian cancer), median progression-free survival was 20.8 months (95% CI 19.1 to 24.2) with atezolizumab versus 18.5 months (95% CI 16.6 to 21.4) with placebo.",
    ],
    [
      "33891472-os-itt-2y",
      "imagyn050",
      "overall-survival",
      "imagynOs",
      "In IMagyn050 (1,301 patients; 219 deaths, 17%), interim two-year overall survival was 81% (95% CI 77 to 84; n = 651) with atezolizumab versus 79% (95% CI 75 to 83; n = 650) with placebo alongside bevacizumab and chemotherapy.",
    ],
    [
      "33891472-os-pdl1-2y",
      "imagyn050",
      "overall-survival",
      "imagynOs",
      "In IMagyn050 (784 PD-L1-positive patients; 116 deaths, 15%), interim two-year overall survival was 82% (95% CI 77 to 87) with atezolizumab versus 83% (95% CI 78 to 87) with placebo alongside bevacizumab and chemotherapy.",
    ],
    [
      "33891472-orr-itt",
      "imagyn050",
      "objective-response",
      "imagynSecondary",
      "In IMagyn050 response-evaluable patients with newly diagnosed stage III or IV ovarian cancer, objective response occurred in 233 of 251 patients (93%, 95% CI 89 to 96) with atezolizumab versus 212 of 239 patients (89%, 95% CI 84 to 92) with placebo.",
    ],
    [
      "33891472-orr-pdl1",
      "imagyn050",
      "objective-response",
      "imagynSecondary",
      "In IMagyn050 PD-L1-positive response-evaluable patients with newly diagnosed stage III or IV ovarian cancer, objective response occurred in 156 of 169 patients (92%, 95% CI 87 to 96) with atezolizumab versus 142 of 158 patients (90%, 95% CI 84 to 94) with placebo.",
    ],
    [
      "33891472-pfs-stage3-hr",
      "imagyn050Stage3",
      "progression-free-survival",
      "imagynSubgroup",
      "In the IMagyn050 exploratory FIGO stage III ovarian cancer subgroup, the progression-free survival hazard ratio for atezolizumab versus placebo with bevacizumab and chemotherapy was 0.80 (95% CI 0.67 to 0.97).",
    ],
    [
      "33891472-pfs-stage4-hr",
      "imagyn050Stage4",
      "progression-free-survival",
      "imagynSubgroup",
      "In the IMagyn050 exploratory FIGO stage IV ovarian cancer subgroup, the progression-free survival hazard ratio for atezolizumab versus placebo with bevacizumab and chemotherapy was 1.24 (95% CI 0.95 to 1.63), crossing no effect.",
    ],
    [
      "33891472-pfs-hgs-hr",
      "imagyn050",
      "progression-free-survival",
      "imagynSubgroup",
      "In the IMagyn050 post hoc high-grade serous ovarian cancer subgroup (993 of 1,301 patients), the progression-free survival hazard ratio for atezolizumab versus placebo with bevacizumab and chemotherapy was 1.01 (95% CI 0.84 to 1.20), crossing no effect.",
    ],
    [
      "33891472-pfs-pdl1-ic5-hr",
      "imagyn050",
      "progression-free-survival",
      "imagynSubgroup",
      "In the IMagyn050 exploratory subgroup of 260 patients with PD-L1 expression on 5% or more of immune cells (119 atezolizumab vs 141 placebo), the progression-free survival hazard ratio was 0.64 (95% CI 0.43 to 0.96).",
    ],
    [
      "33891472-pfs-pdl1-tc1-hr",
      "imagyn050",
      "progression-free-survival",
      "imagynSubgroup",
      "In the IMagyn050 exploratory subgroup with PD-L1 expression on 1% or more of tumor cells (6% of the intention-to-treat population), the progression-free survival hazard ratio was 0.41 (95% CI 0.19 to 0.90).",
    ],
    [
      "33891472-ae-g34",
      "imagyn050",
      "adverse-event",
      "imagynSafety",
      "In the IMagyn050 safety-evaluable population (1,286 patients), grade 3 or 4 adverse events occurred in 79% of atezolizumab-treated patients versus 73% of placebo-treated patients.",
    ],
    [
      "33891472-ae-fatal",
      "imagyn050",
      "adverse-event",
      "imagynSafety",
      "In the IMagyn050 safety-evaluable population (1,286 patients), fatal adverse events occurred in 1% of patients in both the atezolizumab and placebo groups.",
    ],
    [
      "33891472-ae-disc",
      "imagyn050",
      "treatment-discontinuation",
      "imagynSafety",
      "In the IMagyn050 safety-evaluable population (1,286 patients), adverse events led to discontinuation of any study treatment in 26% of atezolizumab-treated patients versus 22% of placebo-treated patients.",
    ],
    [
      "33891472-ae-neutropenia-g34",
      "imagyn050",
      "adverse-event",
      "imagynSafety",
      "In the IMagyn050 safety-evaluable population (1,286 patients), grade 3 or 4 neutropenia occurred in 21% of atezolizumab-treated patients versus 21% of placebo-treated patients.",
    ],

    // 33901870 JAVELIN Renal 101 sRCC
    [
      "33901870-pfs-hr",
      "javelinSrcc",
      "progression-free-survival",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis (108 patients: 47 avelumab plus axitinib vs 61 sunitinib), the blinded central review progression-free survival hazard ratio was 0.57 (95% CI 0.325 to 1.003), crossing no effect.",
    ],
    [
      "33901870-pfs-median",
      "javelinSrcc",
      "progression-free-survival",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis, median progression-free survival by blinded central review was 7.0 months (95% CI 5.3 to 13.8; n = 47) with avelumab plus axitinib versus 4.0 months (95% CI 2.7 to 5.7; n = 61) with sunitinib.",
    ],
    [
      "33901870-os-hr",
      "javelinSrcc",
      "overall-survival",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis (108 patients; 11 vs 20 deaths), the immature overall survival hazard ratio for avelumab plus axitinib versus sunitinib was 0.78 (95% CI 0.356 to 1.722), crossing no effect.",
    ],
    [
      "33901870-os-12m",
      "javelinSrcc",
      "overall-survival",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis, 12-month overall survival was 83.0% (95% CI 67.3% to 91.6%; n = 47) with avelumab plus axitinib versus 67.0% (95% CI 51.9% to 78.3%; n = 61) with sunitinib.",
    ],
    [
      "33901870-orr-or",
      "javelinSrcc",
      "objective-response",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis (108 patients), the odds ratio for confirmed objective response by blinded central review with avelumab plus axitinib versus sunitinib was 3.249 (95% CI 1.300 to 8.236).",
    ],
    [
      "33901870-orr",
      "javelinSrcc",
      "objective-response",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis, confirmed objective response by blinded central review was 46.8% (95% CI 32.1 to 61.9; n = 47) with avelumab plus axitinib versus 21.3% (95% CI 11.9 to 33.7; n = 61) with sunitinib.",
    ],
    [
      "33901870-cr",
      "javelinSrcc",
      "complete-response",
      "javelinSrcc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis, confirmed complete response by blinded central review occurred in 2 of 47 patients (4.3%) with avelumab plus axitinib versus 0 of 61 patients (0%) with sunitinib.",
    ],
    [
      "33901870-ae-disc",
      "javelinSrcc",
      "treatment-discontinuation",
      "javelinSrccDisc",
      "In Choueiri and colleagues' post hoc sarcomatoid RCC subgroup analysis, treatment discontinuation due to adverse events occurred in 8 of 47 patients (17.0%) for avelumab, 6 of 47 patients (12.8%) for axitinib, and 3 of 61 patients (4.9%) for sunitinib.",
    ],

    // 33914256 STELLA
    [
      "33914256-orr-rr",
      "stella",
      "objective-response",
      "stellaPrimary",
      "In STELLA (627 patients with first-line stage IIIB or IV non-squamous NSCLC), the primary objective response risk ratio for MB02 biosimilar versus EU-reference bevacizumab with paclitaxel and carboplatin was 0.910 (90% CI 0.780 to 1.060; 95% CI 0.758 to 1.092), within the predefined equivalence margin of 0.73 to 1.36.",
    ],
    [
      "33914256-orr",
      "stella",
      "objective-response",
      "stellaPrimary",
      "In STELLA (first-line stage IIIB or IV non-squamous NSCLC), Week 18 objective response by independent review occurred in 127 of 315 patients (40.3%, 95% CI 34.9 to 46.0) with MB02 versus 139 of 312 patients (44.6%, 95% CI 39.0 to 50.3) with EU-bevacizumab (risk difference -4.02 percentage points, 95% CI -11.76 to 3.71).",
    ],
    [
      "33914256-borr-rr",
      "stella",
      "objective-response",
      "stellaSecondary",
      "In STELLA (627 patients with first-line stage IIIB or IV non-squamous NSCLC), the ad hoc best overall response risk ratio up to Week 18 for MB02 versus EU-bevacizumab was 0.926 (90% CI 0.818 to 1.049).",
    ],
    [
      "33914256-pfs-hr",
      "stella",
      "progression-free-survival",
      "stellaSecondary",
      "In STELLA (627 patients with first-line stage IIIB or IV non-squamous NSCLC), the investigator-assessed progression-free survival hazard ratio for MB02 versus EU-bevacizumab with paclitaxel and carboplatin was 1.187 (95% CI 0.98 to 1.44), crossing no effect.",
    ],
    [
      "33914256-pfs-median",
      "stella",
      "progression-free-survival",
      "stellaSecondary",
      "In STELLA (first-line stage IIIB or IV non-squamous NSCLC), median progression-free survival was 36.00 weeks (95% CI 33.00 to 36.43; n = 315) with MB02 versus 37.29 weeks (95% CI 36.14 to 45.14; n = 312) with EU-bevacizumab.",
    ],
    [
      "33914256-os-hr",
      "stella",
      "overall-survival",
      "stellaSecondary",
      "In STELLA (627 patients with first-line stage IIIB or IV non-squamous NSCLC), the end-of-study overall survival hazard ratio for MB02 versus EU-bevacizumab was 1.108 (95% CI 0.83 to 1.49), crossing no effect, with median overall survival not reached in either arm.",
    ],
    [
      "33914256-ae-g34",
      "stella",
      "adverse-event",
      "stellaSafety",
      "In the STELLA safety population, grade 3 or 4 treatment-emergent adverse events occurred in 131 of 311 patients (42.1%) with MB02 versus 125 of 310 patients (40.3%) with EU-bevacizumab (P = 0.65).",
    ],
    [
      "33914256-ae-g34-tr",
      "stella",
      "adverse-event",
      "stellaSafety",
      "In the STELLA safety population, grade 3 or 4 treatment-related treatment-emergent adverse events occurred in 98 of 311 patients (31.5%) with MB02 versus 91 of 310 patients (29.4%) with EU-bevacizumab (P = 0.56).",
    ],
    [
      "33914256-ae-serious",
      "stella",
      "adverse-event",
      "stellaSafety",
      "In the STELLA safety population, serious treatment-emergent adverse events occurred in 58 of 311 patients (18.6%) with MB02 versus 54 of 310 patients (17.4%) with EU-bevacizumab (P = 0.69).",
    ],
    [
      "33914256-ae-fatal",
      "stella",
      "adverse-event",
      "stellaSafety",
      "In the STELLA safety population, fatal treatment-emergent adverse events occurred in 23 of 311 patients (7.4%) with MB02 versus 24 of 310 patients (7.7%) with EU-bevacizumab (P = 0.87).",
    ],
    [
      "33914256-ae-disc",
      "stella",
      "treatment-discontinuation",
      "stellaSafety",
      "In the STELLA safety population, treatment-emergent adverse events led to discontinuation in 72 of 311 patients (23.2%) with MB02 versus 63 of 310 patients (20.3%) with EU-bevacizumab (P = 0.39).",
    ],
    [
      "33914256-ae-disc-tr",
      "stella",
      "treatment-discontinuation",
      "stellaSafety",
      "In the STELLA safety population, treatment-related treatment-emergent adverse events led to discontinuation in 42 of 311 patients (13.5%) with MB02 versus 33 of 310 patients (10.6%) with EU-bevacizumab (P = 0.27).",
    ],

    // 33967195 Bendamustine Chinese relapsed indolent B-cell NHL
    [
      "33967195-orr-irc",
      "bendaInhl",
      "objective-response",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in Chinese adults with relapsed indolent B-cell NHL, IRC-assessed overall response occurred in 74 of 102 patients (73%, 95% CI 63% to 81%; P < 0.0001 against the 50% null rate).",
    ],
    [
      "33967195-orr-inv",
      "bendaInhl",
      "objective-response",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in Chinese adults with relapsed indolent B-cell NHL, investigator-assessed overall response occurred in 80 of 102 patients (78%, 95% CI 69% to 86%; P < 0.0001).",
    ],
    [
      "33967195-cr-irc",
      "bendaInhl",
      "complete-response",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in Chinese adults with relapsed indolent B-cell NHL, IRC-assessed complete response occurred in 19 of 102 patients (19%).",
    ],
    [
      "33967195-pfs-irc",
      "bendaInhl",
      "progression-free-survival",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL (median follow-up 29.5 months), median progression-free survival by IRC was 18.6 months (95% CI 12.3 to not reached).",
    ],
    [
      "33967195-pfs-inv",
      "bendaInhl",
      "progression-free-survival",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL (median follow-up 29.5 months), median progression-free survival by investigator assessment was 15.3 months (95% CI 11.3 to 19.4).",
    ],
    [
      "33967195-orr-fl",
      "bendaFl",
      "objective-response",
      "bendaSubgroup",
      "In the follicular lymphoma subgroup (60 patients) of Shi and colleagues' single-arm phase 3 bendamustine study, the IRC-assessed overall response rate was 72%.",
    ],
    [
      "33967195-orr-mzl",
      "bendaMzl",
      "objective-response",
      "bendaSubgroup",
      "In the marginal zone lymphoma subgroup (17 patients) of Shi and colleagues' single-arm phase 3 bendamustine study, the IRC-assessed overall response rate was 94%.",
    ],
    [
      "33967195-orr-alkylator-refractory",
      "bendaInhl",
      "objective-response",
      "bendaSubgroup",
      "In the alkylator-refractory subgroup (31 patients) of Shi and colleagues' single-arm phase 3 bendamustine study in relapsed indolent B-cell NHL, the IRC-assessed overall response rate was 68% (95% CI 49 to 83).",
    ],
    [
      "33967195-ae-neutropenia-g34",
      "bendaInhl",
      "adverse-event",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL, grade 3 or 4 neutropenia on laboratory values occurred in 76% of patients.",
    ],
    [
      "33967195-ae-sae",
      "bendaInhl",
      "adverse-event",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL, serious adverse events occurred in 29 of 102 patients (28%).",
    ],
    [
      "33967195-ae-fatal",
      "bendaInhl",
      "adverse-event",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL, 5 of 102 patients (5%) died during the study.",
    ],
    [
      "33967195-ae-disc",
      "bendaInhl",
      "treatment-discontinuation",
      "bendaSingleArm",
      "In Shi and colleagues' single-arm phase 3 study of bendamustine in 102 Chinese adults with relapsed indolent B-cell NHL, adverse events led to study drug withdrawal in 25 of 102 patients (25%).",
    ],
  ],
});
