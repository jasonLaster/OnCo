import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Squamous Cell Cancer of the Vulva.
 * Covers early sentinel node & groin management, node-positive adjuvant radiotherapy, locally advanced chemoradiation, and recurrent/metastatic systemic therapy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "vulvar-cancer-decision",
  questionTitle: "Which surgical, radiotherapy, or drug pathway fits your stage of squamous vulvar cancer?",
  lede: {
    text: "Evidence in squamous vulvar cancer is strongest for tailoring groin management to sentinel-node deposit size—avoiding full groin dissection when nodes are clear or ≤2 mm to curb lasting leg swelling, while keeping dissection for deposits over 2 mm—whereas locally advanced and recurrent systemic choices rely almost entirely on small single-arm studies.",
    claims: [
      "vul-groinss-v-groin",
      "vul-groinss-v-lymphoedema",
      "vul-v2-micro",
      "vul-v2-macro",
      "vul-gog205-ccr",
      "vul-kn158-orr",
    ],
  },
  optionGroups: [
    {
      id: "early-groin-staging",
      label: "Early unifocal disease (<4 cm): sentinel node & groin care",
      summary: "Sentinel node biopsy when clear, groin radiotherapy for micrometastases ≤2 mm, and groin dissection for deposits >2 mm.",
      options: [
        "vul-sentinel",
        "vul-groin-radiotherapy",
        "vul-groin-dissection",
        "vul-macro-radiotherapy-warning",
      ],
    },
    {
      id: "node-positive-adjuvant",
      label: "Positive groin nodes after groin surgery",
      summary: "Adjuvant groin and pelvic radiotherapy versus pelvic node dissection from GOG 37 and registry data.",
      options: ["vul-adjuvant-radiotherapy"],
    },
    {
      id: "locally-advanced-unresectable",
      label: "Locally advanced unresectable disease (chemoradiation)",
      summary: "Single-arm phase 2 chemoradiation regimens using weekly cisplatin, cisplatin/gemcitabine, or split-course cisplatin/5-FU.",
      options: [
        "vul-cisplatin-chemoradiation",
        "vul-gemcitabine-chemoradiation",
        "vul-split-course",
      ],
    },
    {
      id: "recurrent-or-metastatic-systemic",
      label: "Recurrent or metastatic drug options & low-activity regimens",
      summary: "Small single-arm immunotherapy and chemotherapy cohorts, plus pilot regimens that showed zero responses.",
      options: [
        "vul-pembrolizumab",
        "vul-nivolumab",
        "vul-paclitaxel",
        "vul-cisplatin-vinorelbine",
        "vul-weekly-carboplatin",
        "vul-cisplatin-alone",
      ],
    },
  ],
  comparabilityHeadline: "Comparative evidence covers sentinel-node macrometastases (GROINSS-V II) and positive-node RT (GOG 37); advanced and metastatic drug choices lack randomized trials.",
  comparabilityNarrative: {
    text: "In early node-positive disease, GROINSS-V II directly compared groin node dissection against radiotherapy alone for deposits over 2 mm (2-year groin recurrence 6.9% vs 22.0%, though 2-year vulvar cancer mortality did not clearly differ at 24.2% vs 24.4%), and GOG 37 randomized node-positive patients after groin surgery to groin/pelvic radiotherapy versus pelvic node removal (2-year survival 68% vs 54%). By contrast, sentinel-node omission, micrometastasis radiotherapy, locally advanced chemoradiation schedules, and every recurrent/metastatic drug option come from non-randomized single-arm studies that cannot be directly compared.",
    claims: [
      "vul-v2-macro",
      "p20-fl-groin-macro-death-claim",
      "vul-gog37-two-year",
      "vul-groinss-v-groin",
      "vul-gog205-ccr",
      "vul-kn158-survival",
    ],
  },
  options: {
    "vul-sentinel": {
      shortName: "Sentinel node biopsy alone (if clear)",
      studyLabel: "GROINSS-V I",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "For unifocal tumours <4 cm with a clear sentinel node: groin recurrence was 2.3% (6 of 259; 2.5% at 5 years) and lasting leg swelling dropped to 1.9% vs 25.2% after groin dissection; vulvar local recurrence remains common (36.4% at 10 years).",
        claims: [
          "vul-groinss-v-groin",
          "vul-v1-groin-long",
          "vul-groinss-v-lymphoedema",
          "vul-v1-local",
        ],
      },
      detailNarrative: {
        text: "In GROINSS-V I for unifocal early vulvar cancer with a negative sentinel node, omitting full groin dissection kept isolated groin recurrence low (2.3%; 2.5% at 5 years) and yielded 91% 10-year disease-specific survival while sharply reducing chronic leg lymphoedema (1.9% vs 25.2%). Long-term follow-up remains essential because local vulvar recurrence reached 36.4% by 10 years.",
        claims: [
          "vul-groinss-v-groin",
          "vul-v1-groin-long",
          "vul-v1-dss",
          "vul-groinss-v-lymphoedema",
          "vul-v1-local",
        ],
      },
      watchFor: {
        text: "Cancer returned on the vulva itself by 10 years in 36.4% of people with a clear sentinel node and 46.4% with a positive node, requiring ongoing follow-up.",
        claims: ["vul-v1-local"],
      },
    },
    "vul-groin-radiotherapy": {
      shortName: "Groin radiotherapy (sentinel deposit ≤2 mm)",
      studyLabel: "GROINSS-V II",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "For sentinel-node micrometastases ≤2 mm, 2-year isolated groin recurrence was 1.6% without a randomized control, and 12-month lymphoedema was lower than after groin dissection (10.7% vs 22.9%).",
        claims: ["vul-v2-micro", "vul-v2-lymphoedema"],
      },
      detailNarrative: {
        text: "In GROINSS-V II for sentinel-node deposits of 2 mm or less, groin radiotherapy achieved a 1.6% 2-year isolated groin recurrence rate and lowered 12-month leg lymphoedema compared with groin node dissection (10.7% vs 22.9%), though without a randomized comparison.",
        claims: ["vul-v2-micro", "vul-v2-lymphoedema"],
      },
    },
    "vul-groin-dissection": {
      shortName: "Groin node dissection (deposit >2 mm)",
      studyLabel: "GROINSS-V II",
      comparisonLabel: "Head-to-head vs Groin RT alone",
      cardSummary: {
        text: "Lowered 2-year groin recurrence versus radiotherapy alone for deposits >2 mm (6.9% vs 22.0%), though 2-year vulvar cancer mortality did not clearly differ (24.2% vs 24.4%) and 12-month lymphoedema was higher (22.9% vs 10.7%).",
        claims: ["vul-v2-macro", "p20-fl-groin-macro-death-claim", "vul-v2-lymphoedema"],
      },
      detailNarrative: {
        text: "When a sentinel-node deposit exceeds 2 mm, GROINSS-V II found substantially lower 2-year groin recurrence after groin node removal than after radiotherapy alone (6.9% vs 22.0%), while 2-year vulvar cancer mortality was similar (24.2% vs 24.4%) and chronic leg swelling was more common.",
        claims: ["vul-v2-macro", "p20-fl-groin-macro-death-claim", "vul-v2-lymphoedema"],
      },
      watchFor: {
        text: "At 12 months, lasting leg swelling (lymphoedema) affected 22.9% after groin node removal versus 10.7% after sentinel biopsy and radiotherapy.",
        claims: ["vul-v2-lymphoedema"],
      },
    },
    "vul-macro-radiotherapy-warning": {
      shortName: "Radiotherapy alone for deposit >2 mm (caution)",
      studyLabel: "GROINSS-V II",
      comparisonLabel: "Head-to-head vs Groin dissection",
      cardSummary: {
        text: "For sentinel-node deposits over 2 mm, radiotherapy alone had much higher 2-year groin recurrence than groin dissection (22.0% vs 6.9%).",
        claims: ["vul-v2-macro"],
      },
      detailNarrative: {
        text: "GROINSS-V II showed that omitting groin node dissection in favour of radiotherapy alone for macrometastases larger than 2 mm led to a 22.0% 2-year groin recurrence rate versus 6.9% after node removal.",
        claims: ["vul-v2-macro"],
      },
    },
    "vul-adjuvant-radiotherapy": {
      shortName: "Adjuvant groin & pelvic radiotherapy (node+)",
      studyLabel: "GOG 37 & AGO-CaRE-1",
      comparisonLabel: "vs Pelvic node dissection",
      cardSummary: {
        text: "In GOG 37, improved 2-year survival (68% vs 54%) and lowered 6-year cancer deaths (29% vs 51%) over pelvic node dissection, though 6-year overall survival gap (51% vs 41%) was uncertain due to non-cancer deaths.",
        claims: ["vul-gog37-two-year", "vul-gog37-cancer-death", "vul-gog37-six-year"],
      },
      detailNarrative: {
        text: "For positive groin nodes after surgery, randomized GOG 37 favoured groin and pelvic radiotherapy over pelvic node removal at 2 years (68% vs 54% survival) and lowered 6-year cancer mortality (29% vs 51%), though 6-year all-cause survival (51% vs 41%) was imprecise. Retrospective German AGO records also linked adjuvant radiotherapy with higher 3-year PFS (39.6% vs 25.9%) and adjusted OS (HR 0.63), without proving causality.",
        claims: [
          "vul-gog37-two-year",
          "vul-gog37-cancer-death",
          "vul-gog37-six-year",
          "vul-ago-pfs",
          "vul-ago-os",
        ],
      },
    },
    "vul-cisplatin-chemoradiation": {
      shortName: "Weekly cisplatin + radiotherapy (unresectable)",
      studyLabel: "GOG 205",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In locally advanced unresectable disease, 64% had no visible tumour after treatment (29 of 34 biopsied had no cancer), with 9 of 58 stopping early for side effects and no control arm.",
        claims: ["vul-gog205-ccr", "vul-gog205-pcr", "vul-gog205-stopped"],
      },
      detailNarrative: {
        text: "In single-arm GOG 205, radiotherapy with weekly cisplatin cleared visible tumour in 64% of patients with locally advanced vulvar cancer, and 29 of 34 biopsied patients achieved pathological clearance, while 9 of 58 stopped early due to toxicity.",
        claims: ["vul-gog205-ccr", "vul-gog205-pcr", "vul-gog205-stopped"],
      },
    },
    "vul-gemcitabine-chemoradiation": {
      shortName: "IMRT + weekly cisplatin & gemcitabine",
      studyLabel: "GOG 279",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In a newer single-arm phase 2 trial, 73% (38 of 52) had no microscopic cancer found after IMRT with weekly cisplatin and gemcitabine.",
        claims: ["vul-gog279-pcr"],
      },
      detailNarrative: {
        text: "GOG 279 tested intensity-modulated radiotherapy with weekly cisplatin and gemcitabine in locally advanced vulvar cancer, finding pathological complete clearance in 73% (38 of 52) without a randomized comparator.",
        claims: ["vul-gog279-pcr"],
      },
    },
    "vul-split-course": {
      shortName: "Split-course RT + cisplatin/5-FU pre-surgery",
      studyLabel: "GOG 101",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In an older single-arm study, 46.5% had no visible vulvar cancer at planned surgery after split-course radiotherapy with cisplatin and fluorouracil.",
        claims: ["vul-gog101-clear"],
      },
      detailNarrative: {
        text: "GOG 101 reported 46.5% clinical clearance before planned surgery after split-course chemoradiotherapy with cisplatin and fluorouracil, with no randomized comparison group.",
        claims: ["vul-gog101-clear"],
      },
    },
    "vul-pembrolizumab": {
      shortName: "Pembrolizumab (previously treated)",
      studyLabel: "KEYNOTE-158",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Objective response was 10.9% (9.5% in 84 PD-L1+ and 28.6% in 7 PD-L1-negative) and median OS was 6.2 months without a control arm; severe drug-related toxicity occurred in 11.9%, including two fatal hepatitis cases.",
        claims: ["vul-kn158-orr", "vul-kn158-pdl1", "vul-kn158-survival", "vul-kn158-toxicity"],
      },
      detailNarrative: {
        text: "In single-arm KEYNOTE-158 for previously treated advanced vulvar cancer, pembrolizumab shrank tumours in 10.9% of patients (median overall survival 6.2 months), with responses seen in both PD-L1-positive and the very small PD-L1-negative subgroup (7 patients).",
        claims: ["vul-kn158-orr", "vul-kn158-pdl1", "vul-kn158-survival"],
      },
      watchFor: {
        text: "Severe adverse events attributed to pembrolizumab affected 11.9%, and two people died of liver inflammation.",
        claims: ["vul-kn158-toxicity"],
      },
    },
    "vul-nivolumab": {
      shortName: "Nivolumab (very small pooled cohort)",
      studyLabel: "CheckMate 358",
      comparisonLabel: "Single-arm (5 pooled patients)",
      cardSummary: {
        text: "Only five patients with vaginal or vulvar cancer were treated, giving a 20.0% response rate with an extremely wide confidence interval (0.5% to 71.6%).",
        claims: ["vul-cm358-orr"],
      },
      detailNarrative: {
        text: "CheckMate 358 pooled just five people with vaginal or vulvar cancer receiving nivolumab (20.0% response rate, 95% CI 0.5% to 71.6%), leaving true activity highly uncertain.",
        claims: ["vul-cm358-orr"],
      },
    },
    "vul-paclitaxel": {
      shortName: "Single-agent paclitaxel",
      studyLabel: "EORTC phase 2",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Response rate was 13.8% with 2.6 months median progression-free survival; grade 3–4 neutropenia affected 27.6% (8 of 29), with one death from neutropenic fever.",
        claims: ["vul-paclitaxel-response", "vul-paclitaxel-neutropenia"],
      },
      detailNarrative: {
        text: "In an EORTC phase 2 single-arm study of paclitaxel alone for advanced or recurrent vulvar cancer, 13.8% responded (median PFS 2.6 months), while 27.6% developed grade 3–4 neutropenia including one fatal neutropenic fever.",
        claims: ["vul-paclitaxel-response", "vul-paclitaxel-neutropenia"],
      },
    },
    "vul-cisplatin-vinorelbine": {
      shortName: "Cisplatin + vinorelbine (first systemic)",
      studyLabel: "Cormio et al. series",
      comparisonLabel: "Small single-arm series",
      cardSummary: {
        text: "A small single-arm series of 15 evaluable patients with no prior drug therapy reported a 40% response rate, without any comparison group.",
        claims: ["vul-cormio-response"],
      },
      detailNarrative: {
        text: "In a small non-randomized series of cisplatin plus vinorelbine as first drug therapy for recurrent vulvar cancer, 40% of 15 assessed patients responded; the design cannot compare it with other regimens.",
        claims: ["vul-cormio-response"],
      },
    },
    "vul-weekly-carboplatin": {
      shortName: "Weekly carboplatin + paclitaxel (no responses)",
      studyLabel: "Han et al. pilot",
      comparisonLabel: "Tiny pilot (0 of 6 responses)",
      cardSummary: {
        text: "In a 6-patient pilot study of a weekly carboplatin and paclitaxel schedule, none of the 6 people had a tumour response.",
        claims: ["vul-han-response"],
      },
      detailNarrative: {
        text: "A very small pilot study of weekly carboplatin plus paclitaxel saw zero responses among 6 patients, providing no evidence of activity for that weekly schedule.",
        claims: ["vul-han-response"],
      },
    },
    "vul-cisplatin-alone": {
      shortName: "Cisplatin alone (no responses)",
      studyLabel: "Older GOG phase 2",
      comparisonLabel: "Single-arm (0 of 22 responses)",
      cardSummary: {
        text: "In an older single-arm study of cisplatin alone, none of 22 patients with measurable disease had tumour shrinkage at the dose tested.",
        claims: ["vul-gog-cisplatin"],
      },
      detailNarrative: {
        text: "Single-agent cisplatin produced zero objective responses among 22 measurable patients in an older phase 2 study.",
        claims: ["vul-gog-cisplatin"],
      },
    },
  },
  visitPrompt: "“Based on my tumour size, sentinel-node deposit size, or prior treatments, can we safely avoid full groin dissection to lower leg-swelling risk—or if disease is advanced, which chemoradiation or systemic trial evidence applies best?”",
  reviewedOn: "2026-12-20",
};
