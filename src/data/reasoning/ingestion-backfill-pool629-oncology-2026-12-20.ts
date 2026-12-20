import batch from "../paper-results-fulltext-pool629-oncology-2026-12-20.json";
import { definePool } from "./ingestion-pool";

export const pool629 = definePool({
  pool: 629,
  results: batch,
  additions: {
    "aml-mds-treatment": {
      cohorts: [
        {"id": "p629-admiral-long", "description": "ADMIRAL, single FLT3-ITD longer than 51 bp", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-short", "description": "ADMIRAL, single FLT3-ITD up to 51 bp", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-multiple", "description": "ADMIRAL, multiple FLT3-ITDs", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-high", "description": "ADMIRAL, high FLT3-ITD allelic ratio", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-low", "description": "ADMIRAL, low FLT3-ITD allelic ratio", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-high-intensive", "description": "ADMIRAL, high FLT3-ITD allelic ratio, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-low-intensive", "description": "ADMIRAL, low FLT3-ITD allelic ratio, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-dna-methylation-hydroxymethylation", "description": "ADMIRAL, DNA methylation/hydroxymethylation, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-chromatin-spliceosome", "description": "ADMIRAL, Chromatin-spliceosome, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-transcription", "description": "ADMIRAL, Transcription, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-rtk-ras-signaling", "description": "ADMIRAL, RTK-Ras signaling, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-npm1-class-defining", "description": "ADMIRAL, NPM1-Class defining, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-npm1", "description": "ADMIRAL, NPM1, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-dnmt3a", "description": "ADMIRAL, DNMT3A, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-npm1-dnmt3a", "description": "ADMIRAL, NPM1/DNMT3A, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-wt1", "description": "ADMIRAL, WT1, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"},
        {"id": "p629-admiral-intensive-idh1-idh2", "description": "ADMIRAL, IDH1/IDH2, preselected for intensive chemotherapy", "containedIn": "aml-admiral", "trial": "admiral"}
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-her2": {
      cohorts: [
        { id: "p629-reflections-b327-02", description: "REFLECTIONS, all randomised patients", trial: "reflections-b327-02", n: 707 },
        { id: "p629-reflections-b327-02-treated", description: "REFLECTIONS, patients who started treatment", trial: "reflections-b327-02", containedIn: "p629-reflections-b327-02", n: 702 },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    aml: {
      slice: "aml-mds-treatment",
      population: { cancer: "aml", amlSetting: ["relapsed-refractory"] },
      intervention: ["gilteritinib"],
      comparator: [{kind: "strategy", id: "salvage-chemotherapy"}],
      comparatorKind: "active",
    },
    breast: {
      slice: "metastatic-her2",
      population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"] },
      intervention: [{kind: "drug", id: "trastuzumab", qualifier: "PF-05280014"}, "paclitaxel"],
      comparator: [{kind: "drug", id: "trastuzumab", qualifier: "EU reference"}, "paclitaxel"],
      comparatorKind: "active",
    },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["35130342-long-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with single FLT3-ITD longer than 51 bp, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.48 (95% CI 0.311 to 0.742)."],
    ["35130342-short-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with single FLT3-ITD up to 51 bp, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.807 (95% CI 0.52 to 1.25)."],
    ["35130342-multiple-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with multiple FLT3-ITDs, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.624 (95% CI 0.331 to 1.175)."],
    ["35130342-high-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with high FLT3-ITD allelic ratio, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.49 (95% CI 0.34 to 0.71)."],
    ["35130342-low-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with low FLT3-ITD allelic ratio, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.795 (95% CI 0.526 to 1.2)."],
    ["35130342-high-intensive-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with high FLT3-ITD allelic ratio, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.586 (95% CI 0.359 to 0.955)."],
    ["35130342-low-intensive-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with low FLT3-ITD allelic ratio, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.804 (95% CI 0.467 to 1.384)."],
    ["35130342-s4-0-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with DNA methylation/hydroxymethylation, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.33 (95% CI 0.185 to 0.589)."],
    ["35130342-s4-1-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with Chromatin-spliceosome, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.874 (95% CI 0.374 to 2.046)."],
    ["35130342-s4-2-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with Transcription, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.484 (95% CI 0.239 to 0.979)."],
    ["35130342-s4-3-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with RTK-Ras signaling, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.479 (95% CI 0.138 to 1.66)."],
    ["35130342-s4-5-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with NPM1-Class defining, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.451 (95% CI 0.273 to 0.744)."],
    ["35130342-s4-6-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with NPM1, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.451 (95% CI 0.273 to 0.744)."],
    ["35130342-s4-7-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with DNMT3A, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.356 (95% CI 0.196 to 0.649)."],
    ["35130342-s4-8-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with NPM1/DNMT3A, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.216 (95% CI 0.105 to 0.446)."],
    ["35130342-s4-9-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with WT1, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.403 (95% CI 0.19 to 0.852)."],
    ["35130342-s4-10-hr", "aml", "overall-survival", "These molecular groups can overlap. The analysis did not adjust for multiple comparisons and cannot show that the treatment effect varies by mutation.", "In ADMIRAL, for relapsed or refractory acute myeloid leukaemia with IDH1/IDH2, preselected for intensive chemotherapy, the hazard ratio for death with gilteritinib versus salvage chemotherapy was 0.308 (95% CI 0.095 to 0.999)."],
    ["35133617-os", "breast", "overall-survival", "Survival was a secondary endpoint. The confidence interval crosses no effect and does not establish equivalence.", "In Li and colleagues’ first-line trial for HER2-positive metastatic breast cancer, the hazard ratio for death with biosimilar versus European reference trastuzumab, both with paclitaxel, was 0.929 (95% CI 0.656 to 1.316)."],
    ["35133617-t4-r5-0", "breast", "adverse-event", "This safety analysis included only people who started treatment. Events could have causes other than the study drugs.", "In Li and colleagues’ first-line trial for HER2-positive metastatic breast cancer, grade 3 or higher adverse events affected 143 of 349 people on biosimilar trastuzumab and 152 of 353 on European reference trastuzumab. Both groups also received paclitaxel."],
  ],
});
