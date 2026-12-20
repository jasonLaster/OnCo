import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool628-clinical-2026-12-20.json";
import { definePool, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const solidTumours = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const nsclcNonSquamFirst = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const hccFirstLine = {
  cancer: "hcc",
  hccSetting: ["unresectable-first-line"],
} as const satisfies Situation;

const hccLaterLine = {
  cancer: "hcc",
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const designs = {
  protective1: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: ["docetaxel", { kind: "strategy", id: "plinabulin" }],
    comparator: ["docetaxel", "pegfilgrastim"],
    comparatorKind: "active",
  },
  bcd021: {
    slice: "metastatic-nsclc",
    population: nsclcNonSquamFirst,
    intervention: [{ kind: "drug", id: "bevacizumab", qualifier: "bcd-021-biosimilar" }, "paclitaxel", "carboplatin"],
    comparator: [{ kind: "drug", id: "bevacizumab", qualifier: "reference" }, "paclitaxel", "carboplatin"],
    comparatorKind: "active",
  },
  shiNivo: {
    slice: "hcc-treatment",
    population: hccFirstLine,
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "none",
  },
  shiCamre: {
    slice: "hcc-treatment",
    population: hccLaterLine,
    intervention: ["camrelizumab"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  protective1Primary:
    "PROTECTIVE-1 stopped early at the prespecified interim analysis owing to COVID-19 logistics and enrolled a mixed solid-tumour population (breast, NSCLC, and prostate cancer) without tumour-specific efficacy breakdowns.",
  protective1Exploratory:
    "Exploratory endpoint in PROTECTIVE-1 without multiplicity adjustment; the trial stopped early and was underpowered to detect differences in febrile neutropenia, infection, hospitalization, or docetaxel discontinuation.",
  protective1BonePain:
    "Secondary patient-reported endpoint in PROTECTIVE-1; more patients in the plinabulin arm had concomitant bisphosphonate use (likely for bone metastases), and the trial stopped early.",
  protective1Safety:
    "Descriptive safety summary in PROTECTIVE-1, which stopped early at the interim analysis; later-cycle safety blood draws coincided with the plinabulin ANC nadir rather than the pegfilgrastim nadir.",
  bcd021Primary:
    "The BCD-021 trial evaluated short-term overall response rate equivalence rather than progression-free or overall survival, with high early study withdrawal and baseline racial imbalance between arms.",
  bcd021Sensitivity:
    "Sensitivity analysis in the BCD-021 trial; overall response rate is a surrogate endpoint and survival outcomes were not reported.",
  bcd021Safety:
    "Safety endpoint in the BCD-021 trial (pooled safety population); after induction cycles, patients entering maintenance in both arms received unblinded BCD-021, and the abstract prints lower any-AE percentages than Table 4.",
  shiSmallSingleArm:
    "Exploratory translational cohort of only 5 patients per anti-PD-1 regimen with no control group, limiting precision of the response rate estimate.",
} as const;

const additions = {
  "cup-treatment": {
    cohorts: [
      {
        id: "p628-protective1-itt",
        description: "PROTECTIVE-1 intention-to-treat and safety population: adults with breast, prostate, or NSCLC receiving docetaxel plus plinabulin (n = 52) or pegfilgrastim (n = 53)",
        n: 105,
        trial: "protective-1",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p628-bcd021-rand",
        description: "BCD-021-2 all randomized population: untreated inoperable or advanced non-squamous NSCLC assigned 3:2 to BCD-021 (n = 212) or reference bevacizumab (n = 145) with paclitaxel and carboplatin",
        n: 357,
        trial: "bcd-021-2",
      },
      {
        id: "p628-bcd021-mitt",
        description: "BCD-021-2 pooled modified intention-to-treat efficacy population (BCD-021 n = 205, reference bevacizumab n = 136)",
        n: 341,
        containedIn: ["p628-bcd021-rand"],
        trial: "bcd-021-2",
      },
      {
        id: "p628-bcd021-pp",
        description: "BCD-021-2 per-protocol sensitivity population (BCD-021 n = 163, reference bevacizumab n = 107)",
        n: 270,
        containedIn: ["p628-bcd021-mitt"],
        trial: "bcd-021-2",
      },
      {
        id: "p628-bcd021-safety",
        description: "BCD-021-2 pooled safety and immunogenicity population (BCD-021 n = 206, reference bevacizumab n = 137)",
        n: 343,
        containedIn: ["p628-bcd021-rand"],
        trial: "bcd-021-2",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      {
        id: "p628-shi-hcc-icb",
        description: "Shi and colleagues advanced BCLC-C HCC cohort receiving anti-PD-1 monotherapy (n = 10: 5 first-line nivolumab, 5 second-line camrelizumab)",
        n: 10,
      },
      {
        id: "p628-shi-hcc-nivo",
        description: "Shi and colleagues first-line nivolumab BCLC-C HCC subcohort (NCT02576509, n = 5)",
        n: 5,
        containedIn: ["p628-shi-hcc-icb"],
      },
      {
        id: "p628-shi-hcc-camre",
        description: "Shi and colleagues second-line camrelizumab BCLC-C HCC subcohort (NCT02989922, n = 5)",
        n: 5,
        containedIn: ["p628-shi-hcc-icb"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(r, c) {
    const notes: Record<string, string> = {};
    if (c.design.comparatorKind === "none") {
      notes.imprecise = "Very small single-arm translational subcohort (5 patients); response rate estimate has wide uncertainty.";
    } else if (r.analysis === "exploratory") {
      notes.analysis = "Exploratory analysis without multiplicity adjustment.";
    }
    return notes;
  },
  kind(r, c) {
    if (r.endpointType === "safety" || c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation") {
      return "safety";
    }
    if (c.design.comparatorKind === "none" || r.analysis === "exploratory" || r.analysisSet === "per-protocol") {
      return "rate";
    }
    if (r.kind === "reported-percentage" || r.kind === "continuous-summary") {
      return "rate";
    }
    return "effect";
  },
  inference(r, c) {
    if (c.design.comparatorKind === "none") return "single-arm";
    if (r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "continuous-summary") {
      return "rate-description";
    }
    return "randomized-comparison";
  },
  uncontrolled: {
    when: (_r: PoolRow, c) => c.design.comparatorKind === "none",
    note: "Single-arm translational subcohort with no concurrent comparator.",
  },
};

export const pool628 = definePool({
  pool: 628,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // PROTECTIVE-1 (PMID 35084480)
    [
      "35084480-dsn-diff",
      "protective1",
      "adverse-event",
      "protective1Primary",
      "In PROTECTIVE-1 (n = 105 adults with breast, prostate, or non-small-cell lung cancer receiving docetaxel), plinabulin met prespecified non-inferiority to pegfilgrastim for cycle 1 days of severe neutropenia, with a mean difference of 0.52 days (98.52% CI 0.40 to 0.65; non-inferiority margin <0.65 days).",
    ],
    [
      "35084480-dsn-arms",
      "protective1",
      "adverse-event",
      "protective1Primary",
      "In PROTECTIVE-1 (n = 105 adults with solid tumours receiving docetaxel), mean cycle 1 duration of severe neutropenia was 0.25 days (CI 0.21 to 0.29) with pegfilgrastim (n = 53) and 0.77 days (CI 0.68 to 0.86) with plinabulin (n = 52).",
    ],
    [
      "35084480-fn",
      "protective1",
      "adverse-event",
      "protective1Exploratory",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel across study cycles), febrile neutropenia occurred in 0 of 52 patients with plinabulin and 1 of 53 (1.9%) with pegfilgrastim.",
    ],
    [
      "35084480-infection",
      "protective1",
      "adverse-event",
      "protective1Exploratory",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel across study cycles), infections occurred in 4 of 52 patients (7.7%) with plinabulin and 8 of 53 (15.1%) with pegfilgrastim.",
    ],
    [
      "35084480-hospitalization",
      "protective1",
      "adverse-event",
      "protective1Exploratory",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel across study cycles), all-cause hospitalization occurred in 7 of 52 patients (13.5%) with plinabulin and 5 of 53 (9.4%) with pegfilgrastim.",
    ],
    [
      "35084480-chemo-discontinuation",
      "protective1",
      "treatment-discontinuation",
      "protective1Exploratory",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel across cycles 1 to 4), permanent docetaxel discontinuation occurred in 7 of 52 patients (13.5%) with plinabulin and 14 of 53 (26.4%) with pegfilgrastim (p = 0.10 across cycles 1 to 4).",
    ],
    [
      "35084480-bone-pain",
      "protective1",
      "adverse-event",
      "protective1BonePain",
      "In PROTECTIVE-1 (n = 105 adults with solid tumours receiving docetaxel), plinabulin had a lower cycle 1 Brief Pain Inventory bone pain score than pegfilgrastim (least squares mean difference -0.67, 95% CI -1.17 to -0.16; p = 0.01).",
    ],
    [
      "35084480-thrombocytopenia",
      "protective1",
      "adverse-event",
      "protective1Exploratory",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel), cycle 1 thrombocytopenia occurred in 10 of 52 patients (19.2%) with plinabulin and 19 of 53 (35.8%) with pegfilgrastim (p = 0.06).",
    ],
    [
      "35084480-any-ae",
      "protective1",
      "adverse-event",
      "protective1Safety",
      "In PROTECTIVE-1 (solid tumours receiving docetaxel), any adverse event occurred in 51 of 52 patients (98.1%) with plinabulin and 49 of 53 (92.5%) with pegfilgrastim.",
    ],
    [
      "35084480-ae-discontinuation",
      "protective1",
      "treatment-discontinuation",
      "protective1Safety",
      "In PROTECTIVE-1 (n = 105 adults with solid tumours receiving docetaxel), study treatment was discontinued due to an adverse event in 1 of 52 patients (1.9%) with plinabulin and 1 of 53 (1.9%) with pegfilgrastim.",
    ],
    [
      "35084480-deaths",
      "protective1",
      "adverse-event",
      "protective1Safety",
      "In PROTECTIVE-1 (n = 105 adults with solid tumours receiving docetaxel), 3 of 52 patients in the plinabulin arm and 3 of 53 in the pegfilgrastim arm died during the study, with no deaths attributed to plinabulin.",
    ],

    // BCD-021 trial (PMID 35105329)
    [
      "35105329-orr-mitt",
      "bcd021",
      "objective-response",
      "bcd021Primary",
      "In the BCD-021 phase 3 trial (untreated advanced non-squamous NSCLC, pooled mITT population), centrally confirmed overall response rate was 34.63% (71 of 205) with BCD-021 plus paclitaxel and carboplatin versus 33.82% (46 of 136) with reference bevacizumab plus paclitaxel and carboplatin.",
    ],
    [
      "35105329-orr-diff-mitt",
      "bcd021",
      "objective-response",
      "bcd021Primary",
      "In the BCD-021 phase 3 trial (untreated advanced non-squamous NSCLC, pooled mITT population), the difference in overall response rate between BCD-021 and reference bevacizumab was 0.81 percentage points (95% CI -9.47 to 11.09), within the prespecified -18% to 18% equivalence margin.",
    ],
    [
      "35105329-orr-rand",
      "bcd021",
      "objective-response",
      "bcd021Sensitivity",
      "In the BCD-021 all-randomized sensitivity analysis (untreated advanced non-squamous NSCLC), overall response rate was 33.49% (71 of 212) with BCD-021 versus 31.72% (46 of 145) with reference bevacizumab.",
    ],
    [
      "35105329-orr-pp",
      "bcd021",
      "objective-response",
      "bcd021Sensitivity",
      "In the BCD-021 per-protocol sensitivity analysis (untreated advanced non-squamous NSCLC), overall response rate was 43.56% (71 of 163) with BCD-021 versus 42.99% (46 of 107) with reference bevacizumab.",
    ],
    [
      "35105329-any-ae",
      "bcd021",
      "adverse-event",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), any adverse event including serious adverse events occurred in 188 of 206 patients (91.26%) with BCD-021 versus 128 of 137 (93.43%) with reference bevacizumab (p = 0.4651; abstract prints lower any-AE percentages).",
    ],
    [
      "35105329-ae-g3-5",
      "bcd021",
      "adverse-event",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), grade 3 to 5 adverse events occurred in 74 of 206 patients (35.92%) with BCD-021 versus 51 of 137 (37.23%) with reference bevacizumab (p = 0.8059).",
    ],
    [
      "35105329-sae",
      "bcd021",
      "adverse-event",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), serious adverse events occurred in 28 of 206 patients (13.59%) with BCD-021 versus 15 of 137 (10.95%) with reference bevacizumab (p = 0.4690).",
    ],
    [
      "35105329-tr-sae",
      "bcd021",
      "adverse-event",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), therapy-related serious adverse events occurred in 7 of 206 patients (3.40%) with BCD-021 versus 3 of 137 (2.19%) with reference bevacizumab (p = 0.7454).",
    ],
    [
      "35105329-ae-discontinuation",
      "bcd021",
      "treatment-discontinuation",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), treatment discontinuation due to adverse or serious adverse events occurred in 4 of 206 patients (1.94%) with BCD-021 versus 2 of 137 (1.46%) with reference bevacizumab (p = 1.0000).",
    ],
    [
      "35105329-deaths",
      "bcd021",
      "adverse-event",
      "bcd021Safety",
      "In the BCD-021 trial (untreated advanced non-squamous NSCLC, pooled safety population n = 343), deaths occurred in 14 of 206 patients (6.80%) with BCD-021 versus 8 of 137 (5.84%) with reference bevacizumab (p = 0.7232).",
    ],

    // Shi et al. HCC CyTOF (PMID 35101942)
    [
      "35101942-nivo-pr",
      "shiNivo",
      "objective-response",
      "shiSmallSingleArm",
      "In Shi and colleagues' translational cohort of 5 systemic-therapy-naive patients with advanced BCLC-C HCC treated with first-line nivolumab (NCT02576509), 1 of 5 achieved a maintained partial response per RECIST 1.1.",
    ],
    [
      "35101942-camre-pr",
      "shiCamre",
      "objective-response",
      "shiSmallSingleArm",
      "In Shi and colleagues' translational cohort of 5 previously treated patients with advanced BCLC-C HCC treated with second-line camrelizumab (NCT02989922), 1 of 5 achieved a maintained partial response per RECIST 1.1.",
    ],
  ],
});
