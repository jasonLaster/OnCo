import batch from "../paper-results-fulltext-pool676-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis, type PoolDesign } from "./ingestion-pool";

const designs = {
  nsclc: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["IV"],
      phase: ["metastatic-later-line"],
      driverAlteration: ["egfr-sensitizing"],
    },
    intervention: ["toripalimab", "carboplatin", "pemetrexed"],
    comparator: [],
    comparatorKind: "none",
  },
  cllScig: {
    slice: "cll-treatment",
    population: { cancer: "cll" },
    intervention: [{ kind: "strategy", id: "subcutaneous-immunoglobulin-replacement" }],
    comparator: [],
    comparatorKind: "none",
  },
  dlbclArmA: {
    slice: "dlbcl-treatment",
    population: { cancer: "dlbcl", dlbclLine: ["second-line", "third-line-or-later"] },
    intervention: ["avelumab", "utomilumab", "rituximab"],
    comparator: [],
    comparatorKind: "none",
  },
  dlbclAll: {
    slice: "dlbcl-treatment",
    population: { cancer: "dlbcl", dlbclLine: ["second-line", "third-line-or-later"] },
    intervention: [{ kind: "strategy", id: "avelumab-combination-regimens" }],
    comparator: [],
    comparatorKind: "none",
  },
  gastricIcg: {
    slice: "gastric-gej-treatment",
    population: { cancer: "gastric", resectability: ["resectable"] },
    intervention: [{ kind: "procedure", id: "subserosal-icg-guided-laparoscopic-lymphadenectomy" }],
    comparator: [{ kind: "procedure", id: "submucosal-icg-guided-laparoscopic-lymphadenectomy" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  nsclcSingleArm:
    "Open-label single-arm phase II study with local investigator response assessment, pooled toripalimab dose levels, and no chemotherapy-only control arm.",
  nsclcExploratory:
    "Exploratory biomarker or clinical subgroup analysis within a small single-arm phase II cohort without multiplicity adjustment.",
  nsclcDiscontConflict:
    "Single-arm safety summary; the efficacy disposition reports a lower count of study discontinuations due to adverse effects than the safety section reports for permanent toripalimab discontinuation.",
  cllSmall:
    "Small uncontrolled single-centre proof-of-concept cohort with no formal power calculation and no concurrent comparator arm.",
  dlbclPhase1b:
    "Small randomised phase Ib cohorts terminated early before phase III because of insufficient antitumour activity in arms A and B and infeasibility of expanding arm C, with no formal between-arm hypothesis testing.",
  fugesPerProtocol:
    "Single-centre open-label trial analysed in the per-protocol population; postoperative morbidity and mortality were secondary endpoints.",
} as const;

export const pool676 = definePool({
  pool: 676,
  results: batch,
  designs,
  limits,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p676-nct03513666-all",
          n: 40,
          trial: "nct03513666",
          description: "Enrolled patients with advanced EGFR-mutant, T790M-negative NSCLC after first-line EGFR-TKI failure treated with toripalimab plus carboplatin and pemetrexed",
        },
        {
          id: "p676-nct03513666-wes",
          n: 34,
          containedIn: "p676-nct03513666-all",
          trial: "nct03513666",
          description: "Patients in NCT03513666 with tumour and paired blood whole-exome sequencing and TMB evaluation",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "cll-treatment": {
      cohorts: [
        {
          id: "p676-nct03730129-enrolled",
          n: 15,
          trial: "nct03730129",
          description: "Adults with CLL and baseline serum IgG at least 400 mg/dL evaluated for humoral immunodeficiency",
        },
        {
          id: "p676-nct03730129-treated",
          n: 10,
          containedIn: "p676-nct03730129-enrolled",
          trial: "nct03730129",
          description: "Patients with CLL and humoral immunodeficiency who initiated subcutaneous immunoglobulin therapy",
        },
        {
          id: "p676-nct03730129-completers",
          n: 9,
          containedIn: "p676-nct03730129-treated",
          trial: "nct03730129",
          description: "Patients with CLL and humoral immunodeficiency who completed 24 weeks of subcutaneous immunoglobulin therapy",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "dlbcl-treatment": {
      cohorts: [
        {
          id: "p676-javelin-dlbcl-itt",
          n: 29,
          trial: "javelin-dlbcl",
          description: "JAVELIN DLBCL phase Ib randomised patients with relapsed or refractory DLBCL across arms A, B, and C",
        },
        {
          id: "p676-javelin-dlbcl-safety",
          n: 28,
          containedIn: "p676-javelin-dlbcl-itt",
          trial: "javelin-dlbcl",
          description: "JAVELIN DLBCL phase Ib safety population who received study treatment",
        },
        {
          id: "p676-javelin-dlbcl-dlt",
          n: 22,
          containedIn: "p676-javelin-dlbcl-safety",
          trial: "javelin-dlbcl",
          description: "JAVELIN DLBCL phase Ib dose-limiting toxicity evaluable population across arms A, B, and C",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "gastric-gej-treatment": {
      cohorts: [
        {
          id: "p676-fuges019-pp",
          n: 259,
          trial: "fuges-019",
          description: "FUGES-019 per-protocol patients with potentially resectable gastric adenocarcinoma randomised to submucosal or subserosal indocyanine green injection",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.design.comparatorKind === "none" || descriptiveAnalysis(r)) return "rate";
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (r.endpointType === "safety") return "rate-description";
      if (c.design.comparatorKind === "none") return "single-arm";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "No concurrent control arm.",
    },
  },
  readings: [
    // 34650034 — Jiang et al., toripalimab + carboplatin + pemetrexed in EGFR-mutant T790M-negative NSCLC
    [
      "34650034-orr",
      "nsclc",
      "objective-response",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of 40 patients with advanced EGFR-mutant NSCLC after EGFR-TKI failure, toripalimab plus carboplatin and pemetrexed had a confirmed objective response rate of 50.0% (95% CI 33.8 to 66.2).",
    ],
    [
      "34650034-pfs-median",
      "nsclc",
      "progression-free-survival",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of 40 patients with advanced EGFR-mutant NSCLC after EGFR-TKI failure, median progression-free survival with toripalimab plus carboplatin and pemetrexed was 7.0 months (95% CI 4.8 to 8.4) at 10.5 months median follow-up.",
    ],
    [
      "34650034-os-median",
      "nsclc",
      "overall-survival",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of 40 patients with advanced EGFR-mutant NSCLC after EGFR-TKI failure, median overall survival with toripalimab plus carboplatin and pemetrexed was 23.5 months (95% CI 18.0 to not reached) with 18 deaths at 10.5 months median follow-up.",
    ],
    [
      "34650034-trae-any",
      "nsclc",
      "adverse-event",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of advanced EGFR-mutant NSCLC, 39 of 40 patients (97.5%) treated with toripalimab plus carboplatin and pemetrexed experienced a treatment-related adverse event.",
    ],
    [
      "34650034-trae-g3plus",
      "nsclc",
      "adverse-event",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of advanced EGFR-mutant NSCLC, 26 of 40 patients (65.0%) treated with toripalimab plus carboplatin and pemetrexed experienced grade 3 or higher treatment-related adverse events.",
    ],
    [
      "34650034-irae-g3plus",
      "nsclc",
      "adverse-event",
      "nsclcSingleArm",
      "In the Jiang et al. NCT03513666 cohort of advanced EGFR-mutant NSCLC, 2 of 40 patients (5.0%) treated with toripalimab plus carboplatin and pemetrexed experienced grade 3 or higher immune-related adverse events.",
    ],
    [
      "34650034-trae-discont",
      "nsclc",
      "treatment-discontinuation",
      "nsclcDiscontConflict",
      "In the Jiang et al. NCT03513666 cohort of advanced EGFR-mutant NSCLC, permanent discontinuation of toripalimab due to treatment-related adverse events occurred in 4 of 40 patients (10%), with a lower discontinuation count due to adverse effects reported in the efficacy disposition.",
    ],
    [
      "34650034-orr-egfr-subgroups",
      "nsclc",
      "objective-response",
      "nsclcExploratory",
      "In exploratory subgroup analysis of the Jiang et al. NCT03513666 cohort, objective response rate with toripalimab plus carboplatin and pemetrexed was 58.8% in 17 patients with EGFR L858R and 43.5% in 23 patients with EGFR 19DEL.",
    ],
    [
      "34650034-pfs-egfr-subgroups",
      "nsclc",
      "progression-free-survival",
      "nsclcExploratory",
      "In exploratory subgroup analysis of the Jiang et al. NCT03513666 cohort, median progression-free survival with toripalimab plus carboplatin and pemetrexed was 7.6 months in 17 patients with EGFR L858R versus 5.4 months in 23 patients with EGFR 19DEL (p = 0.639).",
    ],
    [
      "34650034-os-egfr-subgroups",
      "nsclc",
      "overall-survival",
      "nsclcExploratory",
      "In exploratory subgroup analysis of the Jiang et al. NCT03513666 cohort, median overall survival with toripalimab plus carboplatin and pemetrexed was 23.5 months in 17 patients with EGFR L858R versus 18.0 months in 23 patients with EGFR 19DEL (p = 0.164).",
    ],
    [
      "34650034-orr-pdl1",
      "nsclc",
      "objective-response",
      "nsclcExploratory",
      "In exploratory biomarker analysis of the Jiang et al. NCT03513666 cohort, objective response rate with toripalimab plus carboplatin and pemetrexed was 61.9% in 21 PD-L1-positive patients versus 36.8% in 19 PD-L1-negative patients (p = 0.204).",
    ],
    [
      "34650034-pfs-pdl1",
      "nsclc",
      "progression-free-survival",
      "nsclcExploratory",
      "In exploratory biomarker analysis of the Jiang et al. NCT03513666 cohort, median progression-free survival with toripalimab plus carboplatin and pemetrexed was 7.6 months in 21 PD-L1-positive patients versus 5.8 months in 19 PD-L1-negative patients (p = 0.424).",
    ],
    [
      "34650034-pfs-tmb",
      "nsclc",
      "progression-free-survival",
      "nsclcExploratory",
      "In exploratory biomarker analysis of 34 TMB-evaluable patients in the Jiang et al. NCT03513666 cohort, median progression-free survival was 7.1 months with high TMB versus 5.1 months with low TMB (p = 0.422).",
    ],
    [
      "34650034-pfs-dspp-tp53",
      "nsclc",
      "progression-free-survival",
      "nsclcExploratory",
      "In exploratory whole-exome sequencing analysis of 34 patients in the Jiang et al. NCT03513666 cohort, DSPP and TP53 double mutation was associated with median progression-free survival of 9.3 months versus 4.9 months for wild type (p = 0.008).",
    ],
    [
      "34650034-orr-cns-liver",
      "nsclc",
      "objective-response",
      "nsclcExploratory",
      "In exploratory subgroup analysis of the Jiang et al. NCT03513666 cohort, partial response occurred in 4 of 6 patients (66.7%) with CNS metastasis, whereas 0 of 3 patients with liver metastasis had an objective response.",
    ],

    // 34653210 — Mustafa et al., SCIG in CLL
    [
      "34653210-scig-discont-fatigue",
      "cllScig",
      "treatment-discontinuation",
      "cllSmall",
      "In the Mustafa et al. CLL cohort, 1 of 10 patients who started subcutaneous immunoglobulin replacement discontinued early due to fatigue, while 9 completed 24 weeks of therapy.",
    ],

    // 34687398 — Hawkes et al., JAVELIN DLBCL phase Ib
    [
      "34687398-dlt",
      "dlbclArmA",
      "adverse-event",
      "dlbclPhase1b",
      "In JAVELIN DLBCL, 1 of 7 dose-limiting toxicity evaluable patients (14.3%) in arm A (avelumab, utomilumab, and rituximab) had two grade 3 dose-limiting toxicities (herpes zoster and ophthalmic herpes zoster), and no dose-limiting toxicities were reported in arms B or C.",
    ],
    [
      "34687398-orr",
      "dlbclAll",
      "objective-response",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, confirmed objective response rates were 11.1% (95% CI 0.3 to 48.2; 1 of 9) in arm A, 0% (95% CI 0 to 33.6; 0 of 9) in arm B, and 27.3% (95% CI 6.0 to 61.0; 3 of 11) in arm C.",
    ],
    [
      "34687398-cr",
      "dlbclAll",
      "complete-response",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, confirmed complete responses occurred in 0 of 9 patients in arm A, 0 of 9 in arm B, and 3 of 11 (27.3%) in arm C.",
    ],
    [
      "34687398-pfs-median",
      "dlbclAll",
      "progression-free-survival",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, median progression-free survival was 1.8 months (95% CI 0.6 to 3.5) in arm A (n = 9), 1.5 months (95% CI 0.3 to 1.8) in arm B (n = 9), and 2.7 months (95% CI 1.3 to not evaluable) in arm C (n = 11).",
    ],
    [
      "34687398-os-median",
      "dlbclAll",
      "overall-survival",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, median overall survival was 14.8 months (95% CI 0.9 to not evaluable) in arm A (n = 9), 4 months (95% CI 0.3 to 11.3) in arm B (n = 9), and 5.2 months (95% CI 1.3 to not evaluable) in arm C (n = 11).",
    ],
    [
      "34687398-trae-any",
      "dlbclAll",
      "adverse-event",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, treatment-related adverse events of any grade occurred in 4 of 8 patients (50.0%) in arm A, 5 of 9 (55.6%) in arm B, and 10 of 11 (90.9%) in arm C.",
    ],
    [
      "34687398-trae-g3plus",
      "dlbclAll",
      "adverse-event",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, grade 3 or higher treatment-related adverse events occurred in 2 of 8 patients (25.0%) in arm A, 1 of 9 (11.1%) in arm B, and 8 of 11 (72.7%) in arm C.",
    ],
    [
      "34687398-ae-discont",
      "dlbclAll",
      "treatment-discontinuation",
      "dlbclPhase1b",
      "In JAVELIN DLBCL for relapsed or refractory DLBCL, discontinuation due to adverse events occurred for rituximab in 1 of 9 patients (11.1%) in arm A, 0 of 9 in arm B, and for avelumab in 1 of 11 patients (9.1%) in arm C.",
    ],

    // 34702260 — Chen et al., FUGES-019 gastric cancer ICG SMA vs SSA
    [
      "34702260-postop-complications",
      "gastricIcg",
      "adverse-event",
      "fugesPerProtocol",
      "In FUGES-019 for potentially resectable gastric cancer, postoperative complications occurred in 23 of 130 patients (17.7%) with submucosal indocyanine green injection versus 21 of 129 patients (16.3%) with subserosal injection (p = 0.762).",
    ],
    [
      "34702260-postop-mortality",
      "gastricIcg",
      "early-death",
      "fugesPerProtocol",
      "In FUGES-019 for potentially resectable gastric cancer, postoperative mortality was 0 of 130 patients (0.0%) with submucosal indocyanine green injection and 0 of 129 patients (0.0%) with subserosal injection.",
    ],
  ],
});
