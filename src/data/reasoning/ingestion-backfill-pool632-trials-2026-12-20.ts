import batch from "../paper-results-fulltext-pool632-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "bone-sarcoma": {
    cohorts: [
      { id: "p632-euramos-ms", trial: "euramos-1", containedIn: "bone-sarcoma-euramos", n: 1631, description: "EURAMOS-1 metastases-free patients with resected high-grade osteosarcoma included in multistate model (randomised and non-randomised combined)" },
      { id: "p632-euramos-ms-lr", trial: "euramos-1", containedIn: "p632-euramos-ms", n: 61, description: "EURAMOS-1 multistate subset experiencing local recurrence as first intermediate event" },
      { id: "p632-euramos-ms-nm", trial: "euramos-1", containedIn: "p632-euramos-ms", n: 407, description: "EURAMOS-1 multistate subset experiencing new metastatic disease as first intermediate event" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "nsclc-stage3": {
    cohorts: [
      { id: "p632-pacific-iiia-n2", trial: "pacific", n: 287, description: "PACIFIC randomised patients with unresectable stage IIIA-N2 NSCLC (197 durvalumab, 90 placebo)" },
      { id: "p632-pacific-non-iiia-n2", trial: "pacific", n: 426, description: "PACIFIC randomised patients without stage IIIA-N2 unresectable stage III NSCLC (279 durvalumab, 147 placebo)" },
      { id: "p632-pacific-iiia-n2-resp", trial: "pacific", containedIn: "p632-pacific-iiia-n2", n: 268, description: "PACIFIC response-assessable patients with stage IIIA-N2 NSCLC (185 durvalumab, 83 placebo)" },
      { id: "p632-pacific-non-iiia-n2-resp", trial: "pacific", containedIn: "p632-pacific-non-iiia-n2", n: 388, description: "PACIFIC response-assessable patients without stage IIIA-N2 NSCLC (258 durvalumab, 130 placebo)" },
      { id: "p632-pacific-iiia-n2-safety", trial: "pacific", containedIn: "p632-pacific-iiia-n2", n: 284, description: "PACIFIC as-treated patients with stage IIIA-N2 NSCLC (195 durvalumab, 89 placebo)" },
      { id: "p632-pacific-non-iiia-n2-safety", trial: "pacific", containedIn: "p632-pacific-non-iiia-n2", n: 425, description: "PACIFIC as-treated patients without stage IIIA-N2 NSCLC (280 durvalumab, 145 placebo)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      { id: "p632-lim-hipec-itt", trial: "lim-ovarian-hipec", n: 184, description: "Korean two-centre randomised trial of cytoreductive surgery with or without cisplatin HIPEC in stage III or IV primary advanced epithelial ovarian cancer (92 HIPEC, 92 control)" },
      { id: "p632-lim-hipec-interval", trial: "lim-ovarian-hipec", containedIn: "p632-lim-hipec-itt", n: 77, description: "Interval cytoreductive surgery after neoadjuvant chemotherapy subgroup (34 HIPEC, 43 control; unstratified)" },
      { id: "p632-lim-hipec-primary", trial: "lim-ovarian-hipec", containedIn: "p632-lim-hipec-itt", n: 107, description: "Primary cytoreductive surgery subgroup (58 HIPEC, 49 control; unstratified)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p632-alex-cfdna-bep", trial: "alex", containedIn: "alex-itt", n: 276, description: "ALEX biomarker-evaluable population with baseline plasma cfDNA (137 alectinib, 139 crizotinib)" },
      { id: "p632-alex-cfdna-low", trial: "alex", containedIn: "p632-alex-cfdna-bep", n: 138, description: "ALEX baseline plasma cfDNA ≤median (≤11.53 ng/mL; 66 alectinib, 72 crizotinib)" },
      { id: "p632-alex-cfdna-high", trial: "alex", containedIn: "p632-alex-cfdna-bep", n: 138, description: "ALEX baseline plasma cfDNA >median (>11.53 ng/mL; 71 alectinib, 67 crizotinib)" },
      { id: "p632-alex-cfdna-alec", trial: "alex", containedIn: "p632-alex-cfdna-bep", n: 137, description: "ALEX alectinib arm biomarker-evaluable population (66 ≤median, 71 >median cfDNA)" },
      { id: "p632-alex-cfdna-criz", trial: "alex", containedIn: "p632-alex-cfdna-bep", n: 139, description: "ALEX crizotinib arm biomarker-evaluable population (72 ≤median, 67 >median cfDNA)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const osteoPostop = { cancer: "osteosarcoma", boneSarcomaSetting: ["localised-after-map-and-surgery"] } as const;
const pacificPop = { cancer: "nsclc", clinicalStage: ["III"], resectability: ["locally-advanced"], nsclcCrt: ["after-concurrent-stable"] } as const;
const ovarianAdv = { cancer: "ovarian", clinicalStage: ["III", "IV"] } as const;
const alexAlk = { cancer: "nsclc", clinicalStage: ["III", "IV"], phase: ["metastatic-first-line"], driverAlteration: ["alk-rearranged"] } as const;

const designs = {
  euramosPoor: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "poor-histological-response" }],
    comparator: [{ kind: "observation", id: "good-histological-response" }],
    comparatorKind: "observation",
  },
  euramosAxial: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "axial-osteosarcoma-location" }],
    comparator: [{ kind: "observation", id: "other-limb-osteosarcoma-location" }],
    comparatorKind: "observation",
  },
  euramosProximal: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "proximal-limb-osteosarcoma-location" }],
    comparator: [{ kind: "observation", id: "other-limb-osteosarcoma-location" }],
    comparatorKind: "observation",
  },
  euramosIntralesional: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "intralesional-excision" }],
    comparator: [{ kind: "observation", id: "wide-or-radical-excision" }],
    comparatorKind: "observation",
  },
  euramosAgeLt12: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "age-under-12-years" }],
    comparator: [{ kind: "observation", id: "age-12-to-18-years" }],
    comparatorKind: "observation",
  },
  euramosVolGe200: {
    slice: "bone-sarcoma",
    population: osteoPostop,
    intervention: [{ kind: "observation", id: "tumour-volume-at-least-200-cm3" }],
    comparator: [{ kind: "observation", id: "tumour-volume-under-200-cm3" }],
    comparatorKind: "observation",
  },
  pacific: {
    slice: "nsclc-stage3",
    population: pacificPop,
    intervention: ["durvalumab"],
    comparator: [],
    comparatorKind: "placebo",
  },
  hipecAll: {
    slice: "ovarian-maintenance",
    population: ovarianAdv,
    intervention: ["cisplatin", { kind: "procedure", id: "intraoperative-hipec" }],
    comparator: [{ kind: "procedure", id: "surgery-alone" }],
    comparatorKind: "active",
    regimen: "Cytoreductive surgery with or without intraoperative cisplatin HIPEC (75 mg/m2, 41.5 °C, 90 min), followed by adjuvant chemotherapy in both arms",
  },
  hipecInterval: {
    slice: "ovarian-maintenance",
    population: { ...ovarianAdv, ovarianSurgery: ["interval"] },
    intervention: ["cisplatin", { kind: "procedure", id: "intraoperative-hipec" }],
    comparator: [{ kind: "procedure", id: "surgery-alone" }],
    comparatorKind: "active",
    regimen: "Interval cytoreductive surgery after neoadjuvant chemotherapy with or without intraoperative cisplatin HIPEC",
  },
  hipecPrimary: {
    slice: "ovarian-maintenance",
    population: { ...ovarianAdv, ovarianSurgery: ["upfront-complete", "upfront-residual"] },
    intervention: ["cisplatin", { kind: "procedure", id: "intraoperative-hipec" }],
    comparator: [{ kind: "procedure", id: "surgery-alone" }],
    comparatorKind: "active",
    regimen: "Primary cytoreductive surgery with or without intraoperative cisplatin HIPEC",
  },
  alexTrt: {
    slice: "metastatic-nsclc",
    population: alexAlk,
    intervention: ["alectinib"],
    comparator: ["crizotinib"],
    comparatorKind: "active",
  },
  alexCfdnaProg: {
    slice: "metastatic-nsclc",
    population: alexAlk,
    intervention: [{ kind: "observation", id: "baseline-cfdna-above-median" }],
    comparator: [{ kind: "observation", id: "baseline-cfdna-at-or-below-median" }],
    comparatorKind: "observation",
  },
  alexCtdnaProg: {
    slice: "metastatic-nsclc",
    population: alexAlk,
    intervention: [{ kind: "observation", id: "baseline-ctdna-positive" }],
    comparator: [{ kind: "observation", id: "baseline-ctdna-negative" }],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  euramosPrognostic: "Secondary multistate prognostic analysis of EURAMOS-1 combining randomised and non-randomised metastases-free patients with 10-fold multiple imputation for missing predictors; estimates are observational prognostic associations rather than randomised treatment effects.",
  euramosTimeVarying: "This prognostic association weakened over time. The model combines a constant with a time-dependent factor to estimate the hazard ratio after surgery.",
  pacificPostHoc: "Post hoc exploratory subgroup analysis of PACIFIC using unstratified Cox models without formal interaction testing or multiplicity control, from earlier primary cut-offs rather than 5-year follow-up.",
  pacificSafety: "Post hoc exploratory subgroup safety summary from PACIFIC in the as-treated population at the primary OS cut-off, without formal statistical comparison between arms or subgroups.",
  hipecPrimary: "Two-centre single-blind Korean randomised trial (n = 184) that missed its primary overall progression-free survival endpoint; 87 of 92 patients assigned to HIPEC received HIPEC, and no overall hazard ratio was printed.",
  hipecSubgroup: "Unstratified subgroup analysis from a trial that missed its primary overall progression-free survival endpoint (P = 0.43), with baseline stage and surgical-timing imbalances and no multiplicity adjustment.",
  hipecSafety: "Secondary safety comparison from a two-centre Korean trial that missed its primary overall progression-free survival endpoint; adverse events were collected from randomisation through 6 weeks after adjuvant chemotherapy.",
  alexSubgroup: "Retrospective exploratory biomarker subgroup analysis of the ALEX cfDNA biomarker-evaluable population using the sample median cfDNA cut-off without multiplicity adjustment; PFS was investigator-assessed.",
  alexPrognosticPfs: "Retrospective exploratory biomarker analysis of ALEX comparing baseline cfDNA or ctDNA strata within a single treatment arm; this is an observational prognostic association rather than a randomised treatment comparison.",
  alexPrognosticOs: "Retrospective exploratory biomarker analysis of ALEX using immature overall survival data within a single treatment arm; this is an observational prognostic association rather than a randomised treatment comparison.",
} as const;

export const pool632 = definePool({
  pool: 632,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    ...descriptiveAnalysis,
    kind(r, c) {
      if (r.endpointType === "safety" || c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation") return "safety";
      if (r.analysis === "primary" && r.groupBasis === "assigned-treatment" && !r.subgroup) return "effect";
      return "rate";
    },
    inference(r) {
      if (r.groupBasis === "measured-characteristic") return "prognostic-association";
      if (r.subgroup) return "randomized-subgroup";
      if (r.groupBasis === "received-treatment") return "randomized-subgroup";
      return "randomized-comparison";
    },
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.subgroup && r.subgroup.prespecified === false) notes.subgroup = "Post hoc or exploratory subgroup analysis rather than the full randomised trial population.";
      if (r.subgroup && r.subgroup.prespecified === undefined) notes.subgroup = "The report does not say whether the researchers planned this subgroup before seeing the data.";
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") notes.analysis = "Exploratory or post hoc analysis without multiplicity control.";
      return notes;
    },
  },
  readings: [
    // 35246418 — EURAMOS-1 multistate prognostic model
    ["35246418-poor-resp-lr", "euramosPoor", "local-recurrence", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, poor versus good histological response had an adjusted hazard ratio of 1.755 (95% CI 1.444 to 2.133) for local recurrence after surgery."],
    ["35246418-poor-resp-nm", "euramosPoor", "distant-metastasis", "euramosTimeVarying", "In EURAMOS-1, researchers modelled new metastases after surgery in 1,631 patients with high-grade osteosarcoma and no metastases. For poor versus good histological response, the constant component of the adjusted hazard ratio was 5.814 (95% CI 5.314 to 6.361). The hazard ratio decreased over time."],
    ["35246418-poor-resp-sm", "euramosPoor", "second-primary", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, poor versus good histological response had an adjusted hazard ratio of 2.072 (95% CI 1.479 to 2.904) for secondary malignancy after surgery."],
    ["35246418-axial-lr", "euramosAxial", "local-recurrence", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, axial versus other limb tumour location had an adjusted hazard ratio of 10.837 (95% CI 8.458 to 13.885) for local recurrence after surgery."],
    ["35246418-axial-nm", "euramosAxial", "distant-metastasis", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, axial versus other limb tumour location had an adjusted hazard ratio of 0.700 (95% CI 0.564 to 0.869) for new metastatic disease after surgery."],
    ["35246418-proximal-lr", "euramosProximal", "local-recurrence", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, proximal femur or humerus versus other limb tumour location had an adjusted hazard ratio of 1.601 (95% CI 1.208 to 2.123) for local recurrence after surgery."],
    ["35246418-proximal-nm", "euramosProximal", "distant-metastasis", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, proximal femur or humerus versus other limb tumour location had an adjusted hazard ratio of 1.410 (95% CI 1.278 to 1.556) for new metastatic disease after surgery."],
    ["35246418-intralesional-lr", "euramosIntralesional", "local-recurrence", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, intralesional versus wide or radical excision had an adjusted hazard ratio of 2.082 (95% CI 1.32 to 3.285) for local recurrence after surgery."],
    ["35246418-age-lt12-lr", "euramosAgeLt12", "local-recurrence", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, age under 12 versus the adolescent reference group had an adjusted hazard ratio of 0.662 (95% CI 0.509 to 0.861) for local recurrence after surgery."],
    ["35246418-age-lt12-nm", "euramosAgeLt12", "distant-metastasis", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, age under 12 versus the adolescent reference group had an adjusted hazard ratio of 0.798 (95% CI 0.724 to 0.88) for new metastatic disease after surgery."],
    ["35246418-vol-ge200-nm", "euramosVolGe200", "distant-metastasis", "euramosPrognostic", "In the EURAMOS-1 multistate model of 1,631 metastases-free patients with resected high-grade osteosarcoma, tumour volume of at least 200 cm3 versus under 200 cm3 had an adjusted hazard ratio of 1.513 (95% CI 1.397 to 1.638) for new metastatic disease after surgery."],

    // 35247871 — PACIFIC stage IIIA-N2 post hoc subgroup analysis
    ["35247871-pfs-iiia-n2", "pacific", "progression-free-survival", "pacificPostHoc", "In the post hoc PACIFIC subgroup with unresectable stage IIIA-N2 NSCLC (n = 287), consolidation durvalumab versus placebo had a progression-free survival hazard ratio of 0.46 (95% CI 0.33 to 0.65)."],
    ["35247871-pfs-non-iiia-n2", "pacific", "progression-free-survival", "pacificPostHoc", "In the post hoc PACIFIC subgroup without stage IIIA-N2 unresectable stage III NSCLC (n = 426), consolidation durvalumab versus placebo had a progression-free survival hazard ratio of 0.62 (95% CI 0.48 to 0.80)."],
    ["35247871-os-iiia-n2", "pacific", "overall-survival", "pacificPostHoc", "In the post hoc PACIFIC subgroup with unresectable stage IIIA-N2 NSCLC (n = 287), consolidation durvalumab versus placebo had an overall survival hazard ratio of 0.56 (95% CI 0.39 to 0.79)."],
    ["35247871-os-non-iiia-n2", "pacific", "overall-survival", "pacificPostHoc", "In the post hoc PACIFIC subgroup without stage IIIA-N2 unresectable stage III NSCLC (n = 426), consolidation durvalumab versus placebo had an overall survival hazard ratio of 0.78 (95% CI 0.57 to 1.06; crosses no effect)."],
    ["35247871-orr-iiia-n2", "pacific", "objective-response", "pacificPostHoc", "In the post hoc PACIFIC stage IIIA-N2 response-assessable subgroup, objective response occurred in 62 of 185 patients (33.5%) with durvalumab versus 13 of 83 (15.7%) with placebo."],
    ["35247871-orr-non-iiia-n2", "pacific", "objective-response", "pacificPostHoc", "In the post hoc PACIFIC non-stage IIIA-N2 response-assessable subgroup, objective response occurred in 64 of 258 patients (24.8%) with durvalumab versus 21 of 130 (16.2%) with placebo."],
    ["35247871-ae-g34-iiia-n2", "pacific", "adverse-event", "pacificSafety", "In the PACIFIC stage IIIA-N2 as-treated subgroup, grade 3 or 4 all-causality adverse events occurred in 68 of 195 patients (34.9%) with durvalumab versus 22 of 89 (24.7%) with placebo."],
    ["35247871-ae-g34-non-iiia-n2", "pacific", "adverse-event", "pacificSafety", "In the PACIFIC non-stage IIIA-N2 as-treated subgroup, grade 3 or 4 all-causality adverse events occurred in 87 of 280 patients (31.1%) with durvalumab versus 44 of 145 (30.3%) with placebo."],
    ["35247871-ae-discont-iiia-n2", "pacific", "treatment-discontinuation", "pacificSafety", "In the PACIFIC stage IIIA-N2 as-treated subgroup, adverse events led to treatment discontinuation in 32 of 195 patients (16.4%) with durvalumab versus 8 of 89 (9.0%) with placebo."],
    ["35247871-ae-discont-non-iiia-n2", "pacific", "treatment-discontinuation", "pacificSafety", "In the PACIFIC non-stage IIIA-N2 as-treated subgroup, adverse events led to treatment discontinuation in 41 of 280 patients (14.6%) with durvalumab versus 15 of 145 (10.3%) with placebo."],
    ["35247871-pneumonitis-iiia-n2", "pacific", "adverse-event", "pacificSafety", "In the PACIFIC stage IIIA-N2 as-treated subgroup, any-grade pneumonitis or radiation pneumonitis occurred in 72 of 195 patients (36.9%) with durvalumab versus 24 of 89 (27.0%) with placebo."],
    ["35247871-pneumonitis-non-iiia-n2", "pacific", "adverse-event", "pacificSafety", "In the PACIFIC non-stage IIIA-N2 as-treated subgroup, any-grade pneumonitis or radiation pneumonitis occurred in 89 of 280 patients (31.8%) with durvalumab versus 34 of 145 (23.4%) with placebo."],

    // 35262624 — Lim et al. ovarian cancer HIPEC RCT
    ["35262624-pfs-overall", "hipecAll", "progression-free-survival", "hipecPrimary", "In the Lim and colleagues randomised trial of 184 women with stage III or IV ovarian cancer, median progression-free survival was 19.8 months with cisplatin HIPEC versus 18.8 months without HIPEC (log-rank P = 0.43)."],
    ["35262624-os-overall", "hipecAll", "overall-survival", "hipecPrimary", "In the Lim and colleagues randomised trial of 184 women with stage III or IV ovarian cancer, median overall survival was 69.5 months with cisplatin HIPEC versus 61.3 months without HIPEC (log-rank P = 0.52)."],
    ["35262624-pfs-interval-hr", "hipecInterval", "progression-free-survival", "hipecSubgroup", "In the unstratified interval cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, cisplatin HIPEC versus control had a progression-free survival hazard ratio of 0.60 (95% CI 0.37 to 0.99; P = 0.04)."],
    ["35262624-pfs-interval-median", "hipecInterval", "progression-free-survival", "hipecSubgroup", "In the unstratified interval cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, median progression-free survival was 17.4 months with HIPEC (n = 34) versus 15.4 months without HIPEC (n = 43)."],
    ["35262624-os-interval-hr", "hipecInterval", "overall-survival", "hipecSubgroup", "In the unstratified interval cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, cisplatin HIPEC versus control had an overall survival hazard ratio of 0.53 (95% CI 0.29 to 0.96; P = 0.04)."],
    ["35262624-os-interval-median", "hipecInterval", "overall-survival", "hipecSubgroup", "In the unstratified interval cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, median overall survival was 61.8 months with HIPEC (n = 34) versus 48.2 months without HIPEC (n = 43)."],
    ["35262624-pfs-primary-median", "hipecPrimary", "progression-free-survival", "hipecSubgroup", "In the unstratified primary cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, median progression-free survival was 23.9 months with HIPEC (n = 58) versus 29.7 months without HIPEC (n = 49)."],
    ["35262624-os-primary-median", "hipecPrimary", "overall-survival", "hipecSubgroup", "In the unstratified primary cytoreductive surgery subgroup of the Lim and colleagues ovarian cancer trial, median overall survival was 71.3 months with HIPEC (n = 58) and not reached without HIPEC (n = 49)."],
    ["35262624-ae-g34-any", "hipecAll", "adverse-event", "hipecSafety", "In the Lim and colleagues ovarian cancer HIPEC trial, grade 3 or 4 adverse events occurred in 86 of 92 patients (93.5%) with HIPEC versus 80 of 92 (87.0%) in the control group."],
    ["35262624-ae-g34-electrolyte", "hipecAll", "adverse-event", "hipecSafety", "In the Lim and colleagues ovarian cancer HIPEC trial, grade 3 or 4 electrolyte disturbance occurred in 74 of 92 patients (80.4%) with HIPEC versus 41 of 92 (44.6%) in the control group (P < 0.001)."],
    ["35262624-ae-aki-any", "hipecAll", "adverse-event", "hipecSafety", "In the Lim and colleagues ovarian cancer HIPEC trial, any-grade acute kidney injury occurred in 19 of 92 patients (20.7%) with HIPEC versus 6 of 92 (6.5%) in the control group (P = 0.005)."],
    ["35262624-ae-g34-bowel-fistula", "hipecAll", "adverse-event", "hipecSafety", "In the Lim and colleagues ovarian cancer HIPEC trial, grade 3 or 4 bowel fistula, perforation, or leakage occurred in 5 of 92 patients (5.4%) with HIPEC versus 0 of 92 (0%) in the control group (difference 5.4 percentage points, 95% CI 0.8 to 10.1)."],

    // 35275991 — ALEX cfDNA biomarker analysis
    ["35275991-pfs-trt-low-cfdna-hr", "alexTrt", "progression-free-survival", "alexSubgroup", "In the ALEX ≤median baseline cfDNA subgroup of untreated advanced ALK-positive NSCLC, investigator-assessed progression-free survival for alectinib versus crizotinib had a hazard ratio of 0.38 (95% CI 0.23 to 0.61; P < 0.0001)."],
    ["35275991-pfs-trt-low-cfdna-med", "alexTrt", "progression-free-survival", "alexSubgroup", "In the ALEX ≤median baseline cfDNA subgroup of untreated advanced ALK-positive NSCLC, median investigator-assessed progression-free survival was not estimable with alectinib (n = 66) versus 14.8 months with crizotinib (n = 72)."],
    ["35275991-pfs-trt-high-cfdna-hr", "alexTrt", "progression-free-survival", "alexSubgroup", "In the ALEX >median baseline cfDNA subgroup of untreated advanced ALK-positive NSCLC, investigator-assessed progression-free survival for alectinib versus crizotinib had a hazard ratio of 0.43 (95% CI 0.29 to 0.65; P < 0.0001)."],
    ["35275991-pfs-trt-high-cfdna-med", "alexTrt", "progression-free-survival", "alexSubgroup", "In the ALEX >median baseline cfDNA subgroup of untreated advanced ALK-positive NSCLC, median investigator-assessed progression-free survival was 14.8 months with alectinib (n = 71) versus 8.6 months with crizotinib (n = 67)."],
    ["35275991-pfs-prog-alec-unadj", "alexCfdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX alectinib arm (n = 137), baseline cfDNA above versus at or below the median had an unadjusted progression-free survival hazard ratio of 1.94 (95% CI 1.20 to 3.15; P = 0.0071)."],
    ["35275991-pfs-prog-alec-adj", "alexCfdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX alectinib arm (n = 137), baseline cfDNA above versus at or below the median had a multivariate-adjusted progression-free survival hazard ratio of 2.04 (95% CI 1.07 to 3.89; P = 0.0305)."],
    ["35275991-pfs-prog-criz-unadj", "alexCfdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX crizotinib arm (n = 139), baseline cfDNA above versus at or below the median had an unadjusted progression-free survival hazard ratio of 2.10 (95% CI 1.44 to 3.07; P = 0.0001)."],
    ["35275991-pfs-prog-criz-adj", "alexCfdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX crizotinib arm (n = 139), baseline cfDNA above versus at or below the median had a multivariate-adjusted progression-free survival hazard ratio of 1.83 (95% CI 1.11 to 3.00; P = 0.0169)."],
    ["35275991-os-prog-alec-unadj", "alexCfdnaProg", "overall-survival", "alexPrognosticOs", "In the ALEX alectinib arm (n = 137), baseline cfDNA above versus at or below the median had an unadjusted overall survival hazard ratio of 2.58 (95% CI 1.37 to 4.86; P = 0.0033)."],
    ["35275991-os-prog-alec-adj", "alexCfdnaProg", "overall-survival", "alexPrognosticOs", "In the ALEX alectinib arm (n = 137), baseline cfDNA above versus at or below the median had a multivariate-adjusted overall survival hazard ratio of 2.52 (95% CI 1.08 to 5.88; P = 0.0333)."],
    ["35275991-os-prog-criz-unadj", "alexCfdnaProg", "overall-survival", "alexPrognosticOs", "In the ALEX crizotinib arm (n = 139), baseline cfDNA above versus at or below the median had an unadjusted overall survival hazard ratio of 3.53 (95% CI 1.99 to 6.28; P < 0.0001)."],
    ["35275991-os-prog-criz-adj", "alexCfdnaProg", "overall-survival", "alexPrognosticOs", "In the ALEX crizotinib arm (n = 139), baseline cfDNA above versus at or below the median had a multivariate-adjusted overall survival hazard ratio of 2.63 (95% CI 1.27 to 5.47; P = 0.0096)."],
    ["35275991-pfs-ctdna-alec-unadj", "alexCtdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX alectinib arm, baseline plasma circulating tumour DNA-positive versus negative status had an unadjusted progression-free survival hazard ratio of 2.72 (95% CI 1.16 to 6.35; P = 0.0210)."],
    ["35275991-pfs-ctdna-criz-unadj", "alexCtdnaProg", "progression-free-survival", "alexPrognosticPfs", "In the ALEX crizotinib arm, baseline plasma circulating tumour DNA-positive versus negative status had an unadjusted progression-free survival hazard ratio of 2.03 (95% CI 1.22 to 3.37; P = 0.0066)."],
    ["35275991-orr-alec-cfdna", "alexCfdnaProg", "objective-response", "alexPrognosticPfs", "In the ALEX alectinib arm, investigator-assessed objective response rate was 88.7% (n = 62) with ≤median cfDNA versus 86.6% (n = 67) with >median cfDNA (P = 0.9191)."],
    ["35275991-orr-criz-cfdna", "alexCfdnaProg", "objective-response", "alexPrognosticPfs", "In the ALEX crizotinib arm, investigator-assessed objective response rate was 80.3% (n = 71) with ≤median cfDNA versus 72.3% (n = 65) with >median cfDNA (P = 0.3720)."],
  ],
});
