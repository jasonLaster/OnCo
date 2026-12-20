import batch from "../paper-results-fulltext-pool613.json";
import { definePool } from "./ingestion-pool";

export const pool613 = definePool({
  pool: 613,
  results: batch,
  additions: {
  "aml-mds-treatment": {
    "cohorts": [
      {
        "id": "p613-hct",
        "n": 96,
        "description": "blood cancers treated with a matched donor transplant",
        "trial": "hamilton-mini-mtx"
      }
    ],
    "claims": [],
    "bindings": [],
    "defeaters": []
  },
  "breast-radiotherapy": {
    "cohorts": [
      {
        "id": "p613-neo",
        "n": 247,
        "description": "node-positive breast cancer before surgery",
        "trial": "neo-shorter"
      },
      {
        "id": "p613-neo-pp",
        "n": 218,
        "description": "Neo-shorter participants undergoing surgery",
        "trial": "neo-shorter",
        "containedIn": "p613-neo"
      },
      {
        "id": "p613-neo-pp-luminal",
        "n": 153,
        "description": "Neo-shorter per-protocol subgroup: Luminal type",
        "trial": "neo-shorter",
        "containedIn": "p613-neo-pp"
      },
      {
        "id": "p613-neo-pp-triple-negative",
        "n": 41,
        "description": "Neo-shorter per-protocol subgroup: TNBC",
        "trial": "neo-shorter",
        "containedIn": "p613-neo-pp"
      },
      {
        "id": "p613-neo-pp-her2",
        "n": 24,
        "description": "Neo-shorter per-protocol subgroup: HER2-positive",
        "trial": "neo-shorter",
        "containedIn": "p613-neo-pp"
      }
    ],
    "claims": [],
    "bindings": [],
    "defeaters": []
  },
  "gastric-gej-treatment": {
    "cohorts": [
      {
        "id": "p613-gep",
        "n": 274,
        "description": "previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma",
        "trial": "keynote-061"
      },
      {
        "id": "p613-gep-nonlow",
        "n": 183,
        "description": "KEYNOTE-061 RNA subset with non-low T-cell inflammation score",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-low",
        "n": 91,
        "description": "KEYNOTE-061 RNA subset with low T-cell inflammation score",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-high",
        "n": 137,
        "description": "KEYNOTE-061 RNA subset with adjusted mMDSC score at or above the median",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-below",
        "n": 137,
        "description": "KEYNOTE-061 RNA subset with adjusted mMDSC score below the median",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-nonmsi-high",
        "n": 129,
        "description": "KEYNOTE-061 RNA subset with non-MSI-high tumours and adjusted mMDSC score at or above the median",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-nonmsi-low",
        "n": 128,
        "description": "KEYNOTE-061 RNA subset with non-MSI-high tumours and adjusted mMDSC score below the median",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-pembro",
        "n": 137,
        "description": "KEYNOTE-061 RNA analysis during pembrolizumab",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      },
      {
        "id": "p613-gep-pac",
        "n": 137,
        "description": "KEYNOTE-061 RNA analysis during paclitaxel",
        "trial": "keynote-061",
        "containedIn": "p613-gep"
      }
    ],
    "claims": [],
    "bindings": [],
    "defeaters": []
  }
},
  designs: {
  "hct": {
    "slice": "aml-mds-treatment",
    "population": {
      "cancer": "gvhd"
    },
    "intervention": [
      {
        "kind": "drug",
        "id": "methotrexate",
        "qualifier": "reduced dose with mycophenolate and tacrolimus"
      }
    ],
    "comparator": [
      {
        "kind": "drug",
        "id": "methotrexate",
        "qualifier": "full dose with tacrolimus"
      }
    ],
    "comparatorKind": "active",
    "regimen": "tacrolimus with reduced-dose methotrexate and mycophenolate versus tacrolimus with full-dose methotrexate"
  },
  "neo": {
    "slice": "breast-radiotherapy",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "neoadjuvant"
      ]
    },
    "intervention": [
      "fluorouracil",
      "epirubicin",
      "cyclophosphamide",
      "docetaxel"
    ],
    "comparator": [
      "doxorubicin",
      "cyclophosphamide",
      "docetaxel"
    ],
    "comparatorKind": "active",
    "regimen": "FEC3-D3 versus AC4-D4"
  },
  "gep": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "pembrolizumab"
    ],
    "comparator": [
      "paclitaxel"
    ],
    "comparatorKind": "active",
    "regimen": "pembrolizumab versus paclitaxel"
  },
  "pembro": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "pembrolizumab"
    ],
    "comparator": [],
    "comparatorKind": "none",
    "regimen": "Continuous gene expression associations during pembrolizumab"
  },
  "pac": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "paclitaxel"
    ],
    "comparator": [],
    "comparatorKind": "none",
    "regimen": "Continuous gene expression associations during paclitaxel"
  }
},
  limits: {
  "hct": "Five participants were excluded before transplant. The small single-centre comparison cannot establish equivalent protection. Follow-up starts at transplant. The later two-year analysis was post hoc.",
  "neo": "Slow accrual led to descriptive analysis in place of the planned non-inferiority test. Response at surgery does not establish longer survival. Surgery and subtype analyses select smaller groups after assignment.",
  "gep": "The trial missed its primary survival endpoints. This exploratory analysis selected treated participants with available tumour RNA. Within-arm associations and separate subgroup estimates cannot establish an interaction. The continuous tests used one-sided P values for pembrolizumab and two-sided values for paclitaxel. Tests for signatures other than the T-cell profile were adjusted for multiple comparisons."
},
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  // Engraftment is retained in the result file. The graph has no engraftment endpoint.
  readings: [
    ["37352262-acute", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, grade 2 to 4 acute graft-versus-host disease at 100 days was 28% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 27% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-severe", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, grade 3 or 4 acute graft-versus-host disease at 100 days was 13% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 4% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-chronic", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, chronic graft-versus-host disease at one year was 36% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 25% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-moderate", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, moderate to severe chronic graft-versus-host disease at one year was 24% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 21% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-relapse", "hct", "time-to-recurrence", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, relapse at 2 years was 21% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 22% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-nrm", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, non-relapse mortality at 2 years was 11% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 25% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-os", "hct", "overall-survival", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, overall survival at 2 years was 70% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 52% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-grfs", "hct", "disease-free-survival", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, graft-versus-host disease-free and relapse-free survival at one year was 36% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 39% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-mouth", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, severe mucositis occurred in 27 of 47 with tacrolimus with reduced-dose methotrexate and mycophenolate versus 40 of 49 with tacrolimus with full-dose methotrexate."],
    ["37352262-resp", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, respiratory failure requiring intubation occurred in 3 of 47 with tacrolimus with reduced-dose methotrexate and mycophenolate versus 9 of 49 with tacrolimus with full-dose methotrexate."],
    ["37365483-pcr", "neo", "pathologic-complete-response", "neo", "In Neo-shorter for node-positive breast cancer before surgery, pathological complete response occurred in 15 of 121 with FEC3-D3 versus 18 of 126 with AC4-D4."],
    ["37365483-dfs", "neo", "disease-free-survival", "neo", "In Neo-shorter for node-positive breast cancer before surgery, disease-free survival at 3 years was 75.8% with FEC3-D3 (n = 121) versus 75.6% with AC4-D4 (n = 126)."],
    ["37365483-pp-response", "neo", "pathologic-complete-response", "neo", "In Neo-shorter for node-positive breast cancer before surgery, per-protocol pathological complete response occurred in 15 of 114 with FEC3-D3 versus 18 of 104 with AC4-D4."],
    ["37365483-pp-dfs", "neo", "disease-free-survival", "neo", "In Neo-shorter for node-positive breast cancer before surgery, per-protocol disease-free survival at 3 years was 77% with FEC3-D3 (n = 114) versus 74.9% with AC4-D4 (n = 104)."],
    ["37365483-tox-4", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Neutropenia occurred in 23 of 121 with FEC3-D3 versus 27 of 126 with AC4-D4."],
    ["37365483-tox-5", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 febrile neutropenia occurred in 16 of 121 with FEC3-D3 versus 17 of 126 with AC4-D4."],
    ["37365483-tox-11", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Elevated ALT occurred in 2 of 121 with FEC3-D3 versus 1 of 126 with AC4-D4."],
    ["37365483-tox-12", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Elevated AST occurred in 1 of 121 with FEC3-D3 versus 0 of 126 with AC4-D4."],
    ["37365483-tox-16", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Insomnia occurred in 0 of 121 with FEC3-D3 versus 1 of 126 with AC4-D4."],
    ["37365483-tox-17", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Hyperglycemia occurred in 2 of 121 with FEC3-D3 versus 5 of 126 with AC4-D4."],
    ["37365483-tox-19", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Mucositis occurred in 0 of 121 with FEC3-D3 versus 1 of 126 with AC4-D4."],
    ["37365483-tox-20", "neo", "adverse-event", "neo", "In Neo-shorter for node-positive breast cancer before surgery, grade 3 to 4 Neuropathy occurred in 0 of 121 with FEC3-D3 versus 1 of 126 with AC4-D4."],
    ["37365483-luminal-response", "neo", "pathologic-complete-response", "neo", "In Neo-shorter for node-positive breast cancer before surgery, Luminal type pathological complete response occurred in 4 of 78 with FEC3-D3 versus 8 of 75 with AC4-D4."],
    ["37365483-luminal-dfs", "neo", "disease-free-survival", "neo", "In Neo-shorter for node-positive breast cancer before surgery, Luminal type disease-free survival at 3 years was 81.5% with FEC3-D3 (n = 78) versus 81.8% with AC4-D4 (n = 75)."],
    ["37365483-triple-negative-response", "neo", "pathologic-complete-response", "neo", "In Neo-shorter for node-positive breast cancer before surgery, TNBC pathological complete response occurred in 5 of 23 with FEC3-D3 versus 7 of 18 with AC4-D4."],
    ["37365483-triple-negative-dfs", "neo", "disease-free-survival", "neo", "In Neo-shorter for node-positive breast cancer before surgery, TNBC disease-free survival at 3 years was 50% with FEC3-D3 (n = 23) versus 55.6% with AC4-D4 (n = 18)."],
    ["37365483-her2-response", "neo", "pathologic-complete-response", "neo", "In Neo-shorter for node-positive breast cancer before surgery, HER2-positive pathological complete response occurred in 6 of 13 with FEC3-D3 versus 3 of 11 with AC4-D4."],
    ["37365483-her2-dfs", "neo", "disease-free-survival", "neo", "In Neo-shorter for node-positive breast cancer before surgery, HER2-positive disease-free survival at 3 years was 84.6% with FEC3-D3 (n = 13) versus 81.8% with AC4-D4 (n = 11)."],
    ["37399357-nonlow-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with non-low T-cell inflammation score, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.88 (95% CI 0.64 to 1.22)."],
    ["37399357-nonlow-p", "gep", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with non-low T-cell inflammation score, the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.28 (95% CI 0.94 to 1.74)."],
    ["37399357-nonlow-response", "gep", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with non-low T-cell inflammation score (n = 183), response was 15.9% on pembrolizumab versus 15.8% on paclitaxel."],
    ["37399357-low-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with low T-cell inflammation score, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.83 (95% CI 0.53 to 1.3)."],
    ["37399357-low-p", "gep", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with low T-cell inflammation score, the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.7 (95% CI 1.11 to 2.6)."],
    ["37399357-low-response", "gep", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with low T-cell inflammation score (n = 91), response was 4.1% on pembrolizumab versus 11.9% on paclitaxel."],
    ["37399357-high-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score at or above the median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 1.26 (95% CI 0.87 to 1.81)."],
    ["37399357-high-p", "gep", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score at or above the median, the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.83 (95% CI 1.28 to 2.61)."],
    ["37399357-high-response", "gep", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score at or above the median (n = 137), response was 7.1% on pembrolizumab versus 16.4% on paclitaxel."],
    ["37399357-below-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score below the median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.61 (95% CI 0.42 to 0.88)."],
    ["37399357-below-p", "gep", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score below the median, the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.14 (95% CI 0.8 to 1.64)."],
    ["37399357-below-response", "gep", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted mMDSC score below the median (n = 137), response was 16.4% on pembrolizumab versus 12.9% on paclitaxel."],
    ["37399357-nonmsi-high-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with non-MSI-high tumours and adjusted mMDSC score at or above the median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 1.44 (95% CI 0.99 to 2.1)."],
    ["37399357-nonmsi-low-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with non-MSI-high tumours and adjusted mMDSC score below the median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.66 (95% CI 0.45 to 0.96)."],
    ["37399357-gly-high-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted glycolysis at or above median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.58 (95% CI 0.4 to 0.85)."],
    ["37399357-gly-low-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted glycolysis below median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 1.24 (95% CI 0.86 to 1.81)."],
    ["37399357-pro-high-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted proliferation at or above median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.63 (95% CI 0.43 to 0.91)."],
    ["37399357-pro-low-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted proliferation below median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 1.12 (95% CI 0.77 to 1.63)."],
    ["37399357-myc-high-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted MYC at or above median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.63 (95% CI 0.43 to 0.92)."],
    ["37399357-myc-low-o", "gep", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, with adjusted MYC below median, the overall survival hazard ratio for pembrolizumab versus paclitaxel was 1.17 (95% CI 0.81 to 1.7)."],
    ["37399357-signature-3-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between TcellinfGEP and objective response gave P = 0.041."],
    ["37399357-signature-3-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between TcellinfGEP and progression-free survival gave P = 0.026."],
    ["37399357-signature-3-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between TcellinfGEP and overall survival gave P = 0.178."],
    ["37399357-signature-3-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between TcellinfGEP and objective response gave P = 0.822."],
    ["37399357-signature-3-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between TcellinfGEP and progression-free survival gave P = 0.207."],
    ["37399357-signature-3-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between TcellinfGEP and overall survival gave P = 0.644."],
    ["37399357-signature-5-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Angiogenesis and objective response gave P = 0.077."],
    ["37399357-signature-5-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Angiogenesis and progression-free survival gave P = 0.298."],
    ["37399357-signature-5-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Angiogenesis and overall survival gave P = 0.623."],
    ["37399357-signature-5-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Angiogenesis and objective response gave P = 0.220."],
    ["37399357-signature-5-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Angiogenesis and progression-free survival gave P = 0.462."],
    ["37399357-signature-5-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Angiogenesis and overall survival gave P = 0.263."],
    ["37399357-signature-6-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Glycolysis and objective response gave P = 0.934."],
    ["37399357-signature-6-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Glycolysis and progression-free survival gave P = 0.861."],
    ["37399357-signature-6-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Glycolysis and overall survival gave P = 0.956."],
    ["37399357-signature-6-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Glycolysis and objective response gave P = 0.223."],
    ["37399357-signature-6-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Glycolysis and progression-free survival gave P = 0.097."],
    ["37399357-signature-6-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Glycolysis and overall survival gave P = 0.018."],
    ["37399357-signature-7-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between gMDSC and objective response gave P = 0.626."],
    ["37399357-signature-7-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between gMDSC and progression-free survival gave P = 0.573."],
    ["37399357-signature-7-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between gMDSC and overall survival gave P = 0.623."],
    ["37399357-signature-7-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between gMDSC and objective response gave P = 0.694."],
    ["37399357-signature-7-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between gMDSC and progression-free survival gave P = 0.352."],
    ["37399357-signature-7-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between gMDSC and overall survival gave P = 0.263."],
    ["37399357-signature-8-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Hypoxia and objective response gave P = 0.934."],
    ["37399357-signature-8-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Hypoxia and progression-free survival gave P = 0.861."],
    ["37399357-signature-8-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Hypoxia and overall survival gave P = 0.956."],
    ["37399357-signature-8-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Hypoxia and objective response gave P = 0.223."],
    ["37399357-signature-8-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Hypoxia and progression-free survival gave P = 0.220."],
    ["37399357-signature-8-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Hypoxia and overall survival gave P = 0.440."],
    ["37399357-signature-9-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between mMDSC and objective response gave P = 0.077."],
    ["37399357-signature-9-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between mMDSC and progression-free survival gave P = 0.057."],
    ["37399357-signature-9-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between mMDSC and overall survival gave P = 0.033."],
    ["37399357-signature-9-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between mMDSC and objective response gave P = 0.694."],
    ["37399357-signature-9-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between mMDSC and progression-free survival gave P = 0.932."],
    ["37399357-signature-9-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between mMDSC and overall survival gave P = 0.263."],
    ["37399357-signature-10-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between MYC and objective response gave P = 0.934."],
    ["37399357-signature-10-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between MYC and progression-free survival gave P = 0.861."],
    ["37399357-signature-10-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between MYC and overall survival gave P = 0.956."],
    ["37399357-signature-10-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between MYC and objective response gave P = 0.223."],
    ["37399357-signature-10-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between MYC and progression-free survival gave P = 0.327."],
    ["37399357-signature-10-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between MYC and overall survival gave P = 0.057."],
    ["37399357-signature-11-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Proliferation and objective response gave P = 0.934."],
    ["37399357-signature-11-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Proliferation and progression-free survival gave P = 0.861."],
    ["37399357-signature-11-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Proliferation and overall survival gave P = 0.956."],
    ["37399357-signature-11-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Proliferation and objective response gave P = 0.223."],
    ["37399357-signature-11-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Proliferation and progression-free survival gave P = 0.071."],
    ["37399357-signature-11-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Proliferation and overall survival gave P = 0.002."],
    ["37399357-signature-12-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between RAS and objective response gave P = 0.934."],
    ["37399357-signature-12-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between RAS and progression-free survival gave P = 0.861."],
    ["37399357-signature-12-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between RAS and overall survival gave P = 0.956."],
    ["37399357-signature-12-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between RAS and objective response gave P = 0.223."],
    ["37399357-signature-12-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between RAS and progression-free survival gave P = 0.327."],
    ["37399357-signature-12-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between RAS and overall survival gave P = 0.440."],
    ["37399357-signature-13-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Stroma/EMT/TGFβ and objective response gave P = 0.306."],
    ["37399357-signature-13-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Stroma/EMT/TGFβ and progression-free survival gave P = 0.366."],
    ["37399357-signature-13-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between Stroma/EMT/TGFβ and overall survival gave P = 0.522."],
    ["37399357-signature-13-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Stroma/EMT/TGFβ and objective response gave P = 0.694."],
    ["37399357-signature-13-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Stroma/EMT/TGFβ and progression-free survival gave P = 0.462."],
    ["37399357-signature-13-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between Stroma/EMT/TGFβ and overall survival gave P = 0.263."],
    ["37399357-signature-14-0", "pembro", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between WNT and objective response gave P = 0.934."],
    ["37399357-signature-14-1", "pembro", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between WNT and progression-free survival gave P = 0.861."],
    ["37399357-signature-14-2", "pembro", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving pembrolizumab, the one-sided test of association between WNT and overall survival gave P = 0.956."],
    ["37399357-signature-14-3", "pac", "objective-response", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between WNT and objective response gave P = 0.097."],
    ["37399357-signature-14-4", "pac", "progression-free-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between WNT and progression-free survival gave P = 0.327."],
    ["37399357-signature-14-5", "pac", "overall-survival", "gep", "In KEYNOTE-061 for previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma, among 137 people receiving paclitaxel, the two-sided test of association between WNT and overall survival gave P = 0.440."],
    ["37352262-acute-hr", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, the hazard ratio for acute graft-versus-host disease with tacrolimus with reduced-dose methotrexate and mycophenolate versus tacrolimus with full-dose methotrexate was 1.35 (95% CI 0.66 to 2.8). The interval crosses no effect."],
    ["37352262-severe-hr", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, the hazard ratio for severe acute graft-versus-host disease with tacrolimus with reduced-dose methotrexate and mycophenolate versus tacrolimus with full-dose methotrexate was 3.9 (95% CI 0.83 to 18.3). The interval crosses no effect."],
    ["37352262-moderate-hr", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, the hazard ratio for moderate to severe chronic graft-versus-host disease with tacrolimus with reduced-dose methotrexate and mycophenolate versus tacrolimus with full-dose methotrexate was 1.8 (95% CI 0.82 to 3.94). The interval crosses no effect."],
    ["37352262-survival-year", "hct", "overall-survival", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, overall survival at one year was 72% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 71% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-relapse-year", "hct", "time-to-recurrence", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, relapse at one year was 19% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 21% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37352262-nrm-year", "hct", "adverse-event", "hct", "In Hamilton’s transplant trial for blood cancers treated with a matched donor transplant, non-relapse mortality at one year was 11% with tacrolimus with reduced-dose methotrexate and mycophenolate (n = 47) versus 22% with tacrolimus with full-dose methotrexate (n = 49)."],
    ["37365483-fact-baseline", "neo", "quality-of-life", "neo", "In Neo-shorter for node-positive breast cancer before surgery, FACT-B scores at baseline were 102.39 (SD 17.5) with FEC3-D3 versus 100.74 (SD 16.72) with AC4-D4. The text labels these means and the table labels them medians."],
    ["37365483-fact-midpoint", "neo", "quality-of-life", "neo", "In Neo-shorter for node-positive breast cancer before surgery, FACT-B scores at midpoint were 85.24 (SD 36.8) with FEC3-D3 versus 79.28 (SD 38.62) with AC4-D4. The text labels these means and the table labels them medians."],
    ["37365483-fact-completion", "neo", "quality-of-life", "neo", "In Neo-shorter for node-positive breast cancer before surgery, FACT-B scores at completion were 75.71 (SD 39.53) with FEC3-D3 versus 70.73 (SD 42.25) with AC4-D4. The text labels these means and the table labels them medians."],
  ],
});
