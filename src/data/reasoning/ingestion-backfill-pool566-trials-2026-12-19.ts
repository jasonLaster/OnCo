import batch from "../paper-results-fulltext-pool566-trials-2026-12-19.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// Pool 566: SAFIA (36680581), APHINITY cardiac safety (36681013), LUNG-NEPA food intake (36690734), CSNO2012001 HGG (36705923).
// p566-safia-rad-cb-8m (radiological clinical benefit, CR + PR + SD > 6 months) is left unbound at paper level
// because clinical benefit / stable disease does not match objective-response.
// p566-aph-primary-ce supersedes p147-aph-cardiac and is bound here; its head claim (p147-aph-cardiac-claim) is updated in pool 147.

const safiaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const;

const aphPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["adjuvant-after-primary-surgery"],
} as const;

const lungNepaPop = {
  cancer: "nsclc",
} as const;

const hggPop = {
  cancer: "brain-tumours",
} as const;

const gbmPop = {
  cancer: "glioblastoma",
  gbmSetting: ["initial"],
} as const;

const hggMgmtUnmethPop = {
  cancer: "brain-tumours",
  mgmtMethylation: ["unmethylated"],
} as const;

const hggMgmtMethPop = {
  cancer: "brain-tumours",
  mgmtMethylation: ["methylated"],
} as const;

const hggRegimen = "Adjuvant temozolomide plus interferon alfa versus adjuvant temozolomide alone after concurrent chemoradiotherapy";

const designs = {
  safia: {
    slice: "hr-positive-cdk46",
    population: safiaPop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "placebo",
    regimen: "Neoadjuvant fulvestrant (with or without goserelin) plus palbociclib versus placebo after induction fulvestrant response",
  },
  safiaInd: {
    slice: "hr-positive-cdk46",
    population: safiaPop,
    intervention: ["fulvestrant"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Induction neoadjuvant fulvestrant (with or without goserelin) before randomisation",
  },
  safiaPalOnly: {
    slice: "hr-positive-cdk46",
    population: safiaPop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Neoadjuvant fulvestrant (with or without goserelin) plus palbociclib arm only",
  },
  safiaAll: {
    slice: "hr-positive-cdk46",
    population: safiaPop,
    intervention: ["fulvestrant"],
    comparator: [],
    comparatorKind: "none",
    regimen: "All SAFIA randomised patients across fulvestrant plus palbociclib and fulvestrant plus placebo arms",
  },
  aph: {
    slice: "her2-residual",
    population: aphPop,
    intervention: ["pertuzumab"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Pertuzumab or placebo added to trastuzumab and chemotherapy after primary surgery",
  },
  aphAnthra: {
    slice: "her2-residual",
    population: aphPop,
    intervention: [{ kind: "strategy", id: "anthracycline-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "non-anthracycline-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Planned anthracycline-containing versus non-anthracycline adjuvant chemotherapy alongside trastuzumab with or without pertuzumab",
  },
  aphRf: {
    slice: "her2-residual",
    population: aphPop,
    intervention: ["trastuzumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Baseline cardiac risk factor association in the pooled APHINITY safety population receiving trastuzumab with or without pertuzumab",
  },
  lungNepa: {
    slice: "metastatic-nsclc",
    population: lungNepaPop,
    intervention: ["netupitant-palonosetron", "dexamethasone"],
    comparator: ["netupitant-palonosetron", "dexamethasone"],
    comparatorKind: "active",
    regimen: "Oral NEPA plus single-dose day-one dexamethasone (DEX1) versus NEPA plus four-day dexamethasone (DEX4) with high-dose cisplatin",
  },
  lungNepaAssoc: {
    slice: "metastatic-nsclc",
    population: lungNepaPop,
    intervention: ["netupitant-palonosetron", "dexamethasone"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Stratified Mantel-Haenszel association with usual daily food intake across NEPA plus DEX1 and NEPA plus DEX4 in cycle one cisplatin",
  },
  hgg: {
    slice: "glioblastoma-mgmt",
    population: hggPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: hggRegimen,
  },
  hggAll: {
    slice: "glioblastoma-mgmt",
    population: hggPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: [],
    comparatorKind: "none",
    regimen: "All CSNO2012001 randomised patients with newly diagnosed high-grade glioma across both arms",
  },
  hggG3: {
    slice: "glioblastoma-mgmt",
    population: hggPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: hggRegimen,
  },
  hggG4: {
    slice: "glioblastoma-mgmt",
    population: gbmPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: hggRegimen,
  },
  hggMgmtU: {
    slice: "glioblastoma-mgmt",
    population: hggMgmtUnmethPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: hggRegimen,
  },
  hggMgmtM: {
    slice: "glioblastoma-mgmt",
    population: hggMgmtMethPop,
    intervention: ["temozolomide", "interferon-alfa"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: hggRegimen,
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  safiaPrimary:
    "SAFIA randomised only patients who did not progress on induction fulvestrant, analysed only patients with surgical pathology, planned its sample size with one-sided significance testing, gave only four cycles of palbociclib with COVID-19 surgical delays, and printed an omnibus chi-square test across all Chevallier classes rather than a pairwise test of pathologic complete response alone.",
  safiaSecondary:
    "SAFIA did not meet its primary Chevallier pathologic complete response endpoint; only induction responders were randomised, surgery was delayed during the COVID-19 pandemic without further palbociclib, and the printed Sataloff test is an omnibus chi-square across all categories (the abstract also reversed arm order between Chevallier and Sataloff).",
  safiaPp:
    "SAFIA did not meet its primary Chevallier pathologic complete response endpoint; this per-protocol analysis excludes patients with major protocol deviations after randomisation and cannot establish a randomised treatment effect.",
  safiaRad:
    "SAFIA did not meet its primary Chevallier pathologic complete response endpoint; radiological response was assessed locally by investigators without central review in evaluable induction responders.",
  safiaSurg:
    "SAFIA did not meet its primary Chevallier pathologic complete response endpoint; surgery type was a secondary outcome in evaluable patients and reflects local surgical practice in participating centres.",
  safiaInd:
    "SAFIA did not meet its primary endpoint for adding palbociclib; induction response is a single-arm investigator-assessed rate before randomisation with no concurrent comparator.",
  safiaSafety:
    "SAFIA did not meet its primary efficacy endpoint; safety reflects a short course of four palbociclib cycles during neoadjuvant therapy in a relatively young regional population, and discontinuation was reported only for the palbociclib arm.",
  aphSafety:
    "Exploratory cardiac safety analysis grouped by treatment actually received rather than randomisation in a selected trial population with preserved baseline heart function and intensive protocol monitoring; the wide confidence interval shows no clear difference rather than proven equivalence.",
  aphCounts:
    "Exploratory cardiac safety counts grouped by treatment actually received rather than randomisation, in a selected trial population with preserved baseline heart function and intensive protocol monitoring. The paper prints no interval or test for these counts. Severe heart failure was more frequent with pertuzumab, on few events.",
  aphRecovery:
    "Exploratory post-randomisation subset restricted to patients who experienced a non-fatal cardiac event; recovery proportions are descriptive and do not establish a causal difference between arms.",
  aphAnthra:
    "Exploratory observational comparison in the pooled APHINITY safety population where adjuvant chemotherapy choice was made by investigators rather than randomly assigned; residual confounding by baseline clinical risk cannot be excluded.",
  aphRf:
    "Exploratory observational multivariable regression in the pooled APHINITY safety population excluding patients with missing body mass index or baseline ejection fraction; risk-factor odds ratios describe associations in a selected trial cohort rather than causal effects.",
  lungNepaArm:
    "Pre-planned exploratory per-protocol analysis of two of three arms from the open-label LUNG-NEPA trial during cycle one only, using a qualitative daily food-intake diary with wide confidence intervals and no formal equivalence test.",
  lungNepaPost:
    "Exploratory per-protocol Mantel-Haenszel association comparing patient groups formed after randomisation by achieved emesis or nausea control during cycle one; this is an observational post-randomisation association, not a randomised treatment effect.",
  lungNepaBase:
    "Exploratory per-protocol Mantel-Haenszel association stratified by antiemetic regimen in a small open-label NSCLC cohort during cycle one only, with wide confidence intervals and no adjustment for multiple testing.",
  hggPrimary:
    "Open-label trial conducted only across Chinese centres without blinded independent central review of progression or central pathology review, pooling WHO grade three and grade four gliomas without IDH or chromosomal codeletion profiling (with numerically more anaplastic oligodendroglioma in the combination arm); the survival time origin also conflicts across Methods, Discussion, figures and protocol.",
  hggSecondary:
    "Open-label trial conducted only across Chinese centres without central MRI or pathology review, pooling grade three and grade four gliomas without molecular profiling; Methods states significance thresholds were adjusted for secondary and subgroup analyses without reporting the adjusted threshold, and the progression-free survival clock conflicts between protocol and figures.",
  hggMulti:
    "Multivariable Cox model adjusted for receiving more than six treatment cycles (a variable determined after randomisation), so this adjusted hazard ratio cannot be read as a pure randomised treatment effect; the trial was also open-label without central review or molecular profiling.",
  hggGradeSub:
    "Prespecified subgroup analysis in an open-label Chinese trial without central review, molecular IDH or chromosomal codeletion profiling, or a reported interaction test by tumour grade; the adjusted multiplicity threshold was not stated, and anaplastic oligodendroglioma was numerically unbalanced in grade three.",
  hggMgmtSub:
    "Prespecified subgroup analysis in an open-label Chinese trial without central review or molecular tumour profiling; no formal interaction test for MGMT promoter status was reported, so a nominally significant estimate in one subgroup alongside a null estimate in the other does not establish an interaction.",
  hggSafety:
    "Open-label Chinese trial with modest sample size and no blinded safety adjudication; Results prose mis-paraphrases the supplementary toxicity table counts for epilepsy and low-grade fever.",
} as const;

const additions = {
  "hr-positive-cdk46": {
    cohorts: [
      { id: "p566-safia-enrolled", trial: "safia", n: 354, description: "SAFIA (NCT03447132): 354 women with operable stage II to IIIA HR-positive, HER2-negative luminal breast cancer enrolled across 24 centres in six MENA countries." },
      { id: "p566-safia-induction", containedIn: "p566-safia-enrolled", n: 277, description: "SAFIA patients treated with four months of induction fulvestrant with or without goserelin (211 with Oncotype DX RS < 31, 66 without RS)." },
      { id: "p566-safia-induction-eval", containedIn: "p566-safia-induction", n: 266, description: "SAFIA patients evaluable for radiological response to induction fulvestrant with or without goserelin." },
      { id: "p566-safia-rand", containedIn: "p566-safia-induction", n: 253, description: "SAFIA patients without progression on induction fulvestrant who were randomly assigned to fulvestrant plus palbociclib (n = 127) or placebo (n = 126); also the randomised safety population." },
      { id: "p566-safia-itt-path", containedIn: "p566-safia-rand", n: 229, description: "SAFIA randomised patients with surgical pathology evaluable for the primary Chevallier pCR endpoint (114 palbociclib, 115 placebo)." },
      { id: "p566-safia-sataloff", containedIn: "p566-safia-rand", overlapsWith: ["p566-safia-itt-path"], n: 228, description: "SAFIA randomised patients evaluable for combined tumour and lymph-node Sataloff pCR (114 palbociclib, 114 placebo)." },
      { id: "p566-safia-pp-chev", containedIn: "p566-safia-itt-path", n: 217, description: "SAFIA per-protocol population evaluable for Chevallier pCR (106 palbociclib, 111 placebo)." },
      { id: "p566-safia-pp-sat", containedIn: "p566-safia-sataloff", overlapsWith: ["p566-safia-pp-chev"], n: 215, description: "SAFIA per-protocol population evaluable for Sataloff pCR (105 palbociclib, 110 placebo)." },
      { id: "p566-safia-rad8m", containedIn: "p566-safia-rand", overlapsWith: ["p566-safia-itt-path"], n: 226, description: "SAFIA randomised patients with investigator radiological response assessment after eight months of neoadjuvant therapy (114 palbociclib, 112 placebo)." },
      { id: "p566-safia-surg", containedIn: "p566-safia-rand", overlapsWith: ["p566-safia-itt-path"], n: 232, description: "SAFIA randomised patients with surgical procedure type recorded after treatment completion (116 palbociclib, 116 placebo)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      { id: "p566-aph-ce-nonfatal", containedIn: "p147-aph-safe", n: 155, description: "APHINITY safety population patients who experienced a non-fatal cardiac event (81 pertuzumab plus trastuzumab, 74 placebo plus trastuzumab), evaluable for acute LVEF recovery." },
      { id: "p566-aph-ce-primary-nonfatal", containedIn: "p566-aph-ce-nonfatal", n: 22, description: "APHINITY safety population patients who experienced NYHA class III or IV heart failure (16 pertuzumab, 6 placebo), evaluable for acute recovery." },
      { id: "p566-aph-ce-secondary", containedIn: "p566-aph-ce-nonfatal", n: 133, description: "APHINITY safety population patients who experienced an asymptomatic or mildly symptomatic LVEF drop (65 pertuzumab, 68 placebo), evaluable for acute recovery." },
    ],
    bindings: [
      {
        result: "p566-aph-primary-ce",
        population: aphPop,
        endpoint: "cardiac-event",
        intervention: [...designs.aph.intervention],
        comparator: [...designs.aph.comparator],
        comparatorKind: designs.aph.comparatorKind,
        regimen: designs.aph.regimen,
      },
    ],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p566-lungnepa-pp", trial: "lung-nepa", n: 152, description: "LUNG-NEPA (NCT04201769) per-protocol cohort across the single-dose day 1 dexamethasone plus NEPA (n = 76) and four-day dexamethasone plus NEPA (n = 76) arms in chemotherapy-naive NSCLC undergoing first-cycle high-dose cisplatin." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      { id: "p566-hgg-itt", trial: "csno2012001", n: 199, description: "CSNO2012001 (NCT01765088): 199 patients with newly diagnosed WHO grade 3 or grade 4 high-grade glioma randomised across 15 Chinese centres to adjuvant temozolomide plus interferon alfa (n = 100) or temozolomide alone (n = 99)." },
      { id: "p566-hgg-g3", containedIn: "p566-hgg-itt", n: 91, description: "CSNO2012001 prespecified WHO grade 3 glioma subgroup (47 temozolomide plus interferon alfa, 44 temozolomide alone)." },
      { id: "p566-hgg-g4", containedIn: "p566-hgg-itt", n: 108, description: "CSNO2012001 prespecified WHO grade 4 glioma (glioblastoma) subgroup (53 temozolomide plus interferon alfa, 55 temozolomide alone)." },
      { id: "p566-hgg-mgmt-unmeth", containedIn: "p566-hgg-itt", overlapsWith: ["p566-hgg-g3", "p566-hgg-g4"], description: "CSNO2012001 prespecified MGMT promoter-unmethylated high-grade glioma subgroup (52 temozolomide plus interferon alfa, 55 temozolomide alone per Figure 3)." },
      { id: "p566-hgg-mgmt-meth", containedIn: "p566-hgg-itt", overlapsWith: ["p566-hgg-g3", "p566-hgg-g4"], description: "CSNO2012001 prespecified MGMT promoter-methylated high-grade glioma subgroup (48 temozolomide plus interferon alfa, 44 temozolomide alone per Figure 3)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const POST_RAND_IDS = new Set([
  "p566-aph-ce-recovery",
  "p566-aph-hf-recovery",
  "p566-aph-secondary-recovery",
  "p566-lungnepa-assoc-cr",
  "p566-lungnepa-assoc-nsn",
  "p566-hgg-os-hr-multi",
  "p566-hgg-pfs-hr-multi",
]);

const isObservational = (r: PoolRow) =>
  r.groupBasis === "received-treatment"
  || r.groupBasis === "measured-characteristic"
  || r.groupBasis === "observed-outcome"
  || r.groupBasis === "assigned-strategy"
  || POST_RAND_IDS.has(r.id);

export const pool566 = definePool({
  pool: 566,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, ctx) {
      const notes = DEFAULT_RULES.applicability(r, ctx);
      if (intervalSpansOne(r)) notes.imprecise = ctx.limit;
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (
        descriptiveAnalysis(r)
        || POST_RAND_IDS.has(r.id)
        || r.groupBasis === "single-group"
        || r.groupBasis === "measured-characteristic"
        || r.groupBasis === "observed-outcome"
      ) {
        return "rate";
      }
      return "effect";
    },
    inference(r) {
      if (r.groupBasis === "single-group") return "rate-description";
      if (isObservational(r)) {
        return r.kind === "relative-effect" ? "observational-comparison" : "rate-description";
      }
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This estimate comes from a single group with no concurrent comparator arm.",
    },
  },
  readings: [
    // === 36680581: SAFIA (18 bound + 1 unbound CB) ===
    ["p566-safia-pcr-chevallier", "safia", "pathologic-complete-response", "safiaPrimary",
      "In SAFIA for operable stage II to IIIA hormone receptor-positive, HER2-negative breast cancer responding to induction fulvestrant, Chevallier Class 1 plus Class 2 pathologic complete response showed no clear difference between fulvestrant plus palbociclib (3 of 114, 2% printed) and fulvestrant plus placebo (8 of 115, 7%; omnibus chi-square p = 0.1464)."],
    ["p566-safia-pcr-sataloff", "safia", "pathologic-complete-response", "safiaSecondary",
      "In SAFIA for operable hormone receptor-positive, HER2-negative breast cancer responding to induction fulvestrant, Sataloff pathologic complete response (T-A, N-A/N-B) showed no clear difference between fulvestrant plus palbociclib (4 of 114, 3% printed) and fulvestrant plus placebo (11 of 114, 10%; omnibus chi-square p = 0.3108)."],
    ["p566-safia-pcr-chevallier-pp", "safia", "pathologic-complete-response", "safiaPp",
      "In the SAFIA per-protocol population (n = 217), Chevallier Class 1 plus Class 2 pathologic complete response was 2 of 106 (2%) with fulvestrant plus palbociclib versus 8 of 111 (7%) with fulvestrant plus placebo (omnibus chi-square p = 0.0940)."],
    ["p566-safia-pcr-sataloff-pp", "safia", "pathologic-complete-response", "safiaPp",
      "In the SAFIA per-protocol population (n = 215), Sataloff pathologic complete response (T-A, N-A/N-B) was 4 of 105 (4%) with fulvestrant plus palbociclib versus 11 of 110 (10%) with fulvestrant plus placebo. The paper prints the same omnibus p-value (0.3108) here as for the main analysis, so it may have been repeated in error."],
    ["p566-safia-rad-major-8m", "safia", "objective-response", "safiaRad",
      "In SAFIA among 226 evaluable patients after eight months of neoadjuvant therapy, investigator-assessed major radiological response showed no clear difference between fulvestrant plus palbociclib (62%) and fulvestrant plus placebo (66%; p = 0.4963)."],
    ["p566-safia-bcs", "safia", "treatment-received", "safiaSurg",
      "In SAFIA among 232 patients with recorded surgery after neoadjuvant therapy, breast-conserving surgery showed no clear difference between fulvestrant plus palbociclib (54 of 116, 47%) and fulvestrant plus placebo (56 of 116, 48%; p = 0.7926)."],
    ["p566-safia-ind-orr", "safiaInd", "objective-response", "safiaInd",
      "In SAFIA, 65.8% of 266 evaluable patients with operable hormone receptor-positive, HER2-negative breast cancer had a major radiological response (complete or partial response) to induction fulvestrant with or without goserelin before randomisation."],
    ["p566-safia-ae-g34-neutropenia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population (127 palbociclib, 126 placebo), grade 3 to 4 neutropenia occurred in 25% with fulvestrant plus palbociclib versus 1.7% with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-neutropenia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 neutropenia occurred in 28 of 127 patients (22%) with fulvestrant plus palbociclib versus 1 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-g4-neutropenia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 4 neutropenia occurred in 4 of 127 patients (3%) with fulvestrant plus palbociclib versus 1 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-febrile-neutropenia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 febrile neutropenia occurred in 2 of 127 patients (1.7%) with fulvestrant plus palbociclib and 0 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-anaemia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 anaemia occurred in 1 of 127 patients with fulvestrant plus palbociclib and 1 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-leukopenia", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 leukopenia occurred in 1 of 127 patients with fulvestrant plus palbociclib and 0 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-hot-flushes", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 hot flushes occurred in 2 of 127 patients (1.7%) with fulvestrant plus palbociclib and 3 of 126 (2%) with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-fatigue", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 fatigue or asthenia occurred in 1 of 127 patients with fulvestrant plus palbociclib and 0 of 126 with fulvestrant plus placebo."],
    ["p566-safia-ae-g3-bone-pain", "safia", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population, grade 3 bone pain occurred in 0 of 127 patients with fulvestrant plus palbociclib and 1 of 126 (0.9%) with fulvestrant plus placebo."],
    ["p566-safia-discontinuation", "safiaPalOnly", "treatment-discontinuation", "safiaSafety",
      "In the SAFIA randomised safety population, discontinuation of fulvestrant plus palbociclib occurred in 3 of 127 patients (2.4%)."],
    ["p566-safia-deaths", "safiaAll", "adverse-event", "safiaSafety",
      "In the SAFIA randomised safety population (n = 253), 0 deaths were reported during the study."],

    // === 36681013: APHINITY cardiac safety (24 readings + p566-aph-primary-ce bound above) ===
    ["p566-aph-any-ce", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, any cardiac event occurred in 83 of 2364 patients (3.5%) who received pertuzumab plus trastuzumab and 76 of 2405 (3.2%) who received placebo plus trastuzumab."],
    ["p566-aph-hf-34", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, NYHA class III or IV heart failure occurred in 16 of 2364 patients (0.7%) who received pertuzumab plus trastuzumab and 6 of 2405 (0.2%) who received placebo plus trastuzumab."],
    ["p566-aph-cardiac-death", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, cardiac death occurred in 2 of 2364 patients (0.1%) who received pertuzumab plus trastuzumab and 2 of 2405 (0.1%) who received placebo plus trastuzumab."],
    ["p566-aph-secondary-ce", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, secondary cardiac events (asymptomatic or mildly symptomatic LVEF drop) occurred in 65 of 2364 patients (2.7%) who received pertuzumab plus trastuzumab and 68 of 2405 (2.8%) who received placebo plus trastuzumab."],
    ["p566-aph-ce-on-tx", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, cardiac events during anti-HER2 therapy occurred in 62 of 2364 patients (2.6%) who received pertuzumab plus trastuzumab and 61 of 2405 (2.5%) who received placebo plus trastuzumab."],
    ["p566-aph-ce-fu", "aph", "cardiac-event", "aphCounts",
      "In APHINITY at 74 months median follow-up, cardiac events during the post-treatment follow-up phase occurred in 21 of 2364 patients (0.9%) who received pertuzumab plus trastuzumab and 11 of 2405 (0.5%) who received placebo plus trastuzumab."],
    ["p566-aph-disc-trastuzumab-safety", "aph", "treatment-discontinuation", "aphCounts",
      "In the APHINITY safety population at 74 months median follow-up, discontinuation of trastuzumab for safety occurred in 175 of 2364 patients (7.4%) who received pertuzumab plus trastuzumab and 164 of 2405 (6.8%) who received placebo plus trastuzumab."],
    ["p566-aph-disc-trastuzumab-cardiac", "aph", "treatment-discontinuation", "aphCounts",
      "In the APHINITY safety population at 74 months median follow-up, discontinuation of trastuzumab for cardiac safety occurred in 78 of 2364 patients (3.3%) who received pertuzumab plus trastuzumab and 85 of 2405 (3.5%) who received placebo plus trastuzumab."],
    ["p566-aph-disc-pert-safety", "aph", "treatment-discontinuation", "aphCounts",
      "In the APHINITY safety population at 74 months median follow-up, discontinuation of pertuzumab or placebo for safety occurred in 175 of 2364 patients (7.4%) in the pertuzumab arm and 165 of 2405 (6.9%) in the placebo arm."],
    ["p566-aph-disc-pert-cardiac", "aph", "treatment-discontinuation", "aphCounts",
      "In the APHINITY safety population at 74 months median follow-up, discontinuation of pertuzumab or placebo for cardiac safety occurred in 79 of 2364 patients (3.3%) in the pertuzumab arm and 85 of 2405 (3.5%) in the placebo arm."],
    ["p566-aph-ce-recovery", "aph", "cardiac-event", "aphRecovery",
      "Among 155 APHINITY patients who experienced a non-fatal cardiac event at 74 months median follow-up, acute LVEF recovery was observed in 63 of 81 (77.8%) who received pertuzumab plus trastuzumab and 64 of 74 (86.5%) who received placebo plus trastuzumab."],
    ["p566-aph-hf-recovery", "aph", "cardiac-event", "aphRecovery",
      "Among 22 APHINITY patients who experienced NYHA class III or IV heart failure at 74 months median follow-up, acute LVEF recovery was observed in 9 of 16 who received pertuzumab plus trastuzumab and 4 of 6 who received placebo plus trastuzumab."],
    ["p566-aph-secondary-recovery", "aph", "cardiac-event", "aphRecovery",
      "Among 133 APHINITY patients who experienced a secondary cardiac event at 74 months median follow-up, acute LVEF recovery was observed in 54 of 65 who received pertuzumab plus trastuzumab and 60 of 68 who received placebo plus trastuzumab."],
    ["p566-aph-any-ce-or-uni", "aph", "cardiac-event", "aphSafety",
      "In APHINITY at 74 months median follow-up (n = 4769), the univariate odds ratio for any cardiac event with pertuzumab plus trastuzumab versus placebo plus trastuzumab was 1.12 (95% CI 0.81 to 1.53; p = 0.500), showing no clear difference."],
    ["p566-aph-any-ce-or-multi", "aph", "cardiac-event", "aphSafety",
      "In APHINITY at 74 months median follow-up, the multivariable odds ratio for any cardiac event with pertuzumab plus trastuzumab versus placebo plus trastuzumab was 1.14 (95% CI 0.83 to 1.57; p = 0.423), showing no clear difference."],
    ["p566-aph-rf-anthra-multi", "aphAnthra", "cardiac-event", "aphAnthra",
      "In the pooled APHINITY safety population at 74 months median follow-up, planned anthracycline-containing adjuvant chemotherapy (139 of 3724, 3.7%) was associated with higher odds of any cardiac event than non-anthracycline chemotherapy (20 of 1045, 1.9%; multivariable odds ratio 2.25, 95% CI 1.43 to 3.74; p < 0.001)."],
    ["p566-aph-rf-age65-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline age 65 years or older (41 of 595, 6.9%) was associated with higher cardiac event odds than age under 65 (118 of 4174, 2.8%; multivariable odds ratio 2.48, 95% CI 1.68 to 3.57; p < 0.001)."],
    ["p566-aph-rf-bmi25-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline BMI 25 kg/m² or higher (97 of 2230, 4.3%) was associated with higher cardiac event odds than BMI under 25 (62 of 2522, 2.5%; multivariable odds ratio 1.66, 95% CI 1.19 to 2.32; p = 0.003)."],
    ["p566-aph-rf-lvef55-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline LVEF 55% to under 60% (42 of 638, 6.6%) was associated with higher cardiac event odds than LVEF 60% or higher (116 of 4117, 2.8%; multivariable odds ratio 2.44, 95% CI 1.68 to 3.50; p < 0.001)."],
    ["p566-aph-rf-smoking-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, smoking history (47 of 1389, 3.4% ever smoked versus 112 of 3380, 3.3% never smoked) showed no clear multivariable association with cardiac events (odds ratio 1.03, 95% CI 0.72 to 1.46; p = 0.862)."],
    ["p566-aph-rf-htn-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline hypertension (53 of 1060, 5.0% versus 106 of 3709, 2.9%) showed no clear multivariable association with cardiac events (odds ratio 1.34, 95% CI 0.92 to 1.94; p = 0.125)."],
    ["p566-aph-rf-dm-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline diabetes mellitus (17 of 272, 6.3% versus 142 of 4497, 3.2%) showed no clear multivariable association with cardiac events (odds ratio 1.54, 95% CI 0.87 to 2.59; p = 0.116)."],
    ["p566-aph-rf-cardioprot-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, baseline cardioprotective medication use (32 of 713, 4.5% versus 127 of 4056, 3.1%) showed no clear multivariable association with cardiac events (odds ratio 1.07, 95% CI 0.69 to 1.60; p = 0.768)."],
    ["p566-aph-rf-leftrt-multi", "aphRf", "cardiac-event", "aphRf",
      "In the pooled APHINITY safety population at 74 months median follow-up, left-sided radiotherapy (67 of 1778, 3.8% versus 92 of 2991, 3.1%) showed no clear multivariable association with cardiac events (odds ratio 1.17, 95% CI 0.85 to 1.62; p = 0.331)."],

    // === 36690734: LUNG-NEPA (27 readings) ===
    ["p566-lungnepa-food-overall", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory per-protocol analysis of 152 patients with NSCLC receiving cisplatin, maintenance of usual daily food intake over the overall five-day period showed no clear difference between NEPA plus single-dose day-one dexamethasone (69.7%, 95% CI 58.6% to 78.9%) and NEPA plus four-day dexamethasone (72.4%, 95% CI 61.4% to 81.2%; p = 0.86)."],
    ["p566-lungnepa-food-acute", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, maintenance of usual daily food intake during the acute phase showed no clear difference between NEPA plus single-dose dexamethasone (85.5%, 95% CI 75.7% to 91.9%) and four-day dexamethasone (89.5%, 95% CI 80.3% to 94.8%; p = 0.63)."],
    ["p566-lungnepa-food-delayed", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, maintenance of usual daily food intake during the delayed phase showed no clear difference between NEPA plus single-dose dexamethasone (69.7%) and four-day dexamethasone (75%, 95% CI 64.2% to 83.4%; p = 0.59)."],
    ["p566-lungnepa-food-day2", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, usual daily food intake on day 2 showed no clear difference between NEPA plus single-dose dexamethasone (82.9%) and four-day dexamethasone (86.8%; p = 0.65)."],
    ["p566-lungnepa-food-day3", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, usual daily food intake on day 3 showed no clear difference between NEPA plus single-dose dexamethasone (76.3%) and four-day dexamethasone (82.9%; p = 0.42)."],
    ["p566-lungnepa-cr-day2", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, complete emesis response on day 2 showed no clear difference between NEPA plus single-dose dexamethasone (84.2%) and four-day dexamethasone (86.8%; p = 0.82)."],
    ["p566-lungnepa-cr-day3", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, complete emesis response on day 3 showed no clear difference between NEPA plus single-dose dexamethasone (81.6%) and four-day dexamethasone (88.2%; p = 0.37)."],
    ["p566-lungnepa-nsn-day2", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, no significant nausea on day 2 showed no clear difference between NEPA plus single-dose dexamethasone (84.2%) and four-day dexamethasone (89.5%; p = 0.47)."],
    ["p566-lungnepa-nsn-day3", "lungNepa", "persistent-symptoms", "lungNepaArm",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, no significant nausea on day 3 showed no clear difference between NEPA plus single-dose dexamethasone (80.3%) and four-day dexamethasone (84.2%; p = 0.67)."],
    ["p566-lungnepa-assoc-cr", "lungNepaAssoc", "persistent-symptoms", "lungNepaPost",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, achieving overall complete emesis response after randomisation was associated with higher odds of maintaining usual daily food intake (stratified Mantel-Haenszel odds ratio 3.82, 95% CI 1.74 to 8.35; p = 0.001)."],
    ["p566-lungnepa-assoc-nsn", "lungNepaAssoc", "persistent-symptoms", "lungNepaPost",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, achieving no significant nausea after randomisation was associated with higher odds of maintaining usual daily food intake (stratified Mantel-Haenszel odds ratio 4.39, 95% CI 1.97 to 9.77; p = 0.0004)."],
    ["p566-lungnepa-assoc-age", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, baseline age 55 years or older versus under 55 showed no clear association with maintaining usual daily food intake (stratified odds ratio 1.04, 95% CI 0.34 to 3.15; p = 0.83)."],
    ["p566-lungnepa-assoc-sex", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, female versus male sex showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.79, 95% CI 0.37 to 1.68; p = 0.67)."],
    ["p566-lungnepa-assoc-alcohol", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, no daily alcohol intake versus everyday alcohol intake showed no clear association with maintaining usual daily food intake (stratified odds ratio 1.43, 95% CI 0.68 to 3.0; p = 0.45)."],
    ["p566-lungnepa-assoc-ecog", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, baseline ECOG performance status 0 versus 1 showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.83, 95% CI 0.34 to 2.03; p = 0.86)."],
    ["p566-lungnepa-assoc-stage", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, early versus advanced tumour stage showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.91, 95% CI 0.41 to 2.05; p = 0.99)."],
    ["p566-lungnepa-assoc-food-base", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, unchanged or increased versus reduced pre-chemotherapy food intake showed no clear association with maintaining usual daily food intake (stratified odds ratio 1.63, 95% CI 0.77 to 3.43; p = 0.27)."],
    ["p566-lungnepa-assoc-wl", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy BMI-adjusted weight loss grade 0 to 1 versus 2 to 4 showed no clear association with maintaining usual daily food intake (stratified odds ratio 1.27, 95% CI 0.61 to 2.62; p = 0.65)."],
    ["p566-lungnepa-assoc-pain", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy pain showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.54, 95% CI 0.26 to 1.10; p = 0.13)."],
    ["p566-lungnepa-assoc-tiredness", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy tiredness showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.84, 95% CI 0.41 to 1.71; p = 0.77)."],
    ["p566-lungnepa-assoc-nausea", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy nausea showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.53, 95% CI 0.21 to 1.36; p = 0.28)."],
    ["p566-lungnepa-assoc-depression", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy depression showed no clear association with maintaining usual daily food intake (stratified odds ratio 1.08, 95% CI 0.52 to 2.24; p = 0.98)."],
    ["p566-lungnepa-assoc-anxiety", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy anxiety showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.63, 95% CI 0.31 to 1.29; p = 0.28)."],
    ["p566-lungnepa-assoc-drowsiness", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy drowsiness showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.80, 95% CI 0.39 to 1.62; p = 0.65)."],
    ["p566-lungnepa-assoc-appetite", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy loss of appetite showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.55, 95% CI 0.27 to 1.11; p = 0.13)."],
    ["p566-lungnepa-assoc-wellbeing", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy poor well-being showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.74, 95% CI 0.27 to 1.99; p = 0.72)."],
    ["p566-lungnepa-assoc-breathing", "lungNepaAssoc", "persistent-symptoms", "lungNepaBase",
      "In the LUNG-NEPA exploratory analysis of 152 patients with NSCLC, pre-chemotherapy difficulty breathing showed no clear association with maintaining usual daily food intake (stratified odds ratio 0.96, 95% CI 0.47 to 1.96; p = 0.94)."],

    // === 36705923: CSNO2012001 HGG (35 readings) ===
    ["p566-hgg-os-2y", "hgg", "overall-survival", "hggPrimary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), estimated 2-year overall survival (primary endpoint) was 57.4% (95% CI 47.6% to 67.2%; n = 100) with adjuvant temozolomide plus interferon alfa versus 37.3% (95% CI 27.7% to 46.9%; n = 99) with temozolomide alone."],
    ["p566-hgg-os-hr", "hgg", "overall-survival", "hggPrimary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199, 165 deaths at 66.0 months median follow-up), overall survival favoured adjuvant temozolomide plus interferon alfa over temozolomide alone (hazard ratio 0.64, 95% CI 0.47 to 0.88; log-rank p = 0.005)."],
    ["p566-hgg-os-hr-multi", "hgg", "overall-survival", "hggMulti",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), the multivariable Cox overall survival hazard ratio for temozolomide plus interferon alfa versus temozolomide alone (adjusted for baseline factors and receiving more than 6 cycles) was 0.65 (95% CI 0.47 to 0.89; p = 0.008)."],
    ["p566-hgg-os-median", "hgg", "overall-survival", "hggPrimary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), median overall survival was 26.7 months (95% CI 21.6 to 31.7; n = 100) with adjuvant temozolomide plus interferon alfa versus 18.8 months (95% CI 16.9 to 20.7; n = 99) with temozolomide alone (log-rank p = 0.005)."],
    ["p566-hgg-os-5y", "hgg", "overall-survival", "hggSecondary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), estimated 5-year overall survival was 18.1% (95% CI 10.1% to 26.1%; n = 100) with adjuvant temozolomide plus interferon alfa versus 9.1% (95% CI 2.4% to 15.8%; n = 99) with temozolomide alone."],
    ["p566-hgg-pfs-hr", "hgg", "progression-free-survival", "hggSecondary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199, 181 progressions), progression-free survival showed no clear difference between adjuvant temozolomide plus interferon alfa and temozolomide alone (hazard ratio 0.79, 95% CI 0.59 to 1.06; log-rank p = 0.11)."],
    ["p566-hgg-pfs-hr-multi", "hgg", "progression-free-survival", "hggMulti",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), the multivariable Cox progression-free survival hazard ratio for temozolomide plus interferon alfa versus temozolomide alone (adjusted for baseline factors and receiving more than 6 cycles) was 0.90 (95% CI 0.67 to 1.23; p = 0.521)."],
    ["p566-hgg-pfs-median", "hgg", "progression-free-survival", "hggSecondary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), median progression-free survival showed no clear difference between adjuvant temozolomide plus interferon alfa (14.8 months, 95% CI 12.3 to 17.4; n = 100) and temozolomide alone (12.9 months, 95% CI 11.8 to 14.0; n = 99; log-rank p = 0.11)."],
    ["p566-hgg-pfs-2y", "hgg", "progression-free-survival", "hggSecondary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), estimated 2-year progression-free survival was 27.9% (95% CI 19.1% to 36.7%; n = 100) with adjuvant temozolomide plus interferon alfa versus 18.5% (95% CI 10.9% to 26.1%; n = 99) with temozolomide alone."],
    ["p566-hgg-pfs-5y", "hgg", "progression-free-survival", "hggSecondary",
      "In CSNO2012001 for newly diagnosed high-grade glioma (n = 199), estimated 5-year progression-free survival was 9.6% (95% CI 3.5% to 15.7%; n = 100) with adjuvant temozolomide plus interferon alfa versus 4.8% (95% CI 0.5% to 9.1%; n = 99) with temozolomide alone."],
    ["p566-hgg-g3-os-hr", "hggG3", "overall-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 3 glioma subgroup (47 versus 44 patients), the overall survival hazard ratio for adjuvant temozolomide plus interferon alfa versus temozolomide alone was 0.61 (95% CI 0.37 to 0.99; p = 0.04)."],
    ["p566-hgg-g3-os-median", "hggG3", "overall-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 3 glioma subgroup, median overall survival was 39.6 months (95% CI 35.0 to 44.1; n = 47) with temozolomide plus interferon alfa versus 29.4 months (95% CI 24.9 to 33.9; n = 44) with temozolomide alone (p = 0.04)."],
    ["p566-hgg-g3-pfs-hr", "hggG3", "progression-free-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 3 glioma subgroup (47 versus 44 patients), the progression-free survival hazard ratio for adjuvant temozolomide plus interferon alfa versus temozolomide alone was 0.63 (95% CI 0.41 to 0.99; p = 0.04)."],
    ["p566-hgg-g3-pfs-median", "hggG3", "progression-free-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 3 glioma subgroup, median progression-free survival was 24.3 months (95% CI 21.7 to 27.0; n = 47) with temozolomide plus interferon alfa versus 14.1 months (95% CI 10.1 to 18.2 in text; n = 44) with temozolomide alone (p = 0.04)."],
    ["p566-hgg-g4-os-hr", "hggG4", "overall-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 4 glioblastoma subgroup (53 versus 55 patients), the overall survival hazard ratio for adjuvant temozolomide plus interferon alfa versus temozolomide alone was 0.67 (95% CI 0.45 to 0.99; p = 0.04)."],
    ["p566-hgg-g4-os-median", "hggG4", "overall-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 4 glioblastoma subgroup, median overall survival was 20.5 months (95% CI 16.5 to 24.6; n = 53) with temozolomide plus interferon alfa versus 17.7 months (95% CI 15.4 to 20.0; n = 55) with temozolomide alone (p = 0.04)."],
    ["p566-hgg-g4-pfs-hr", "hggG4", "progression-free-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 4 glioblastoma subgroup (53 versus 55 patients), progression-free survival showed no clear difference between temozolomide plus interferon alfa and temozolomide alone (hazard ratio 1.11, 95% CI 0.76 to 1.64; p = 0.58)."],
    ["p566-hgg-g4-pfs-median", "hggG4", "progression-free-survival", "hggGradeSub",
      "In the CSNO2012001 WHO grade 4 glioblastoma subgroup, median progression-free survival showed no clear difference between temozolomide plus interferon alfa (12.0 months, 95% CI 9.8 to 14.2; n = 53) and temozolomide alone (12.8 months, 95% CI 12.2 to 13.4; n = 55; p = 0.58)."],
    ["p566-hgg-mgmt-unmeth-os-hr", "hggMgmtU", "overall-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-unmethylated high-grade glioma subgroup, the overall survival hazard ratio for temozolomide plus interferon alfa versus temozolomide alone was 0.57 (95% CI 0.37 to 0.87; p = 0.008)."],
    ["p566-hgg-mgmt-unmeth-os-median", "hggMgmtU", "overall-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-unmethylated high-grade glioma subgroup, median overall survival was 24.7 months (95% CI 20.5 to 28.8) with temozolomide plus interferon alfa versus 17.4 months (95% CI 14.1 to 20.7) with temozolomide alone (p = 0.008)."],
    ["p566-hgg-mgmt-unmeth-pfs-hr", "hggMgmtU", "progression-free-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-unmethylated high-grade glioma subgroup, progression-free survival showed no clear difference between temozolomide plus interferon alfa and temozolomide alone (hazard ratio 0.68, 95% CI 0.46 to 1.02; p = 0.06)."],
    ["p566-hgg-mgmt-unmeth-pfs-median", "hggMgmtU", "progression-free-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-unmethylated high-grade glioma subgroup, median progression-free survival was 14.8 months (95% CI 11.6 to 18.0) with temozolomide plus interferon alfa versus 12.6 months (95% CI 11.8 to 13.5) with temozolomide alone (p = 0.06)."],
    ["p566-hgg-mgmt-meth-os-hr", "hggMgmtM", "overall-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-methylated high-grade glioma subgroup, overall survival showed no clear difference between temozolomide plus interferon alfa and temozolomide alone (hazard ratio 0.77, 95% CI 0.49 to 1.21; p = 0.25)."],
    ["p566-hgg-mgmt-meth-os-median", "hggMgmtM", "overall-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-methylated high-grade glioma subgroup, median overall survival was 28.3 months (95% CI 17.4 to 39.2) with temozolomide plus interferon alfa versus 22.4 months (95% CI 19.2 to 25.6) with temozolomide alone (p = 0.25)."],
    ["p566-hgg-mgmt-meth-pfs-hr", "hggMgmtM", "progression-free-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-methylated high-grade glioma subgroup, progression-free survival showed no clear difference between temozolomide plus interferon alfa and temozolomide alone (hazard ratio 0.93, 95% CI 0.60 to 1.43; p = 0.72)."],
    ["p566-hgg-mgmt-meth-pfs-median", "hggMgmtM", "progression-free-survival", "hggMgmtSub",
      "In the CSNO2012001 MGMT promoter-methylated high-grade glioma subgroup, median progression-free survival was 14.7 months (95% CI 8.7 to 20.7) with temozolomide plus interferon alfa versus 14.4 months (95% CI 11.9 to 16.9) with temozolomide alone (p = 0.72)."],
    ["p566-hgg-ae-discontinuation", "hgg", "treatment-discontinuation", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, adverse events led to discontinuation in 1 of 100 patients (1.0%) receiving temozolomide plus interferon alfa and 0 of 99 receiving temozolomide alone."],
    ["p566-hgg-ae-g4", "hggAll", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma across all 199 evaluated patients, 0 grade 4 toxic effects were reported."],
    ["p566-hgg-ae-g3-leukopenia", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade III leukopenia occurred in 5 of 100 patients (5.0%) with temozolomide plus interferon alfa and 5 of 99 (5.1%) with temozolomide alone (p = 0.99)."],
    ["p566-hgg-ae-g3-anemia", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade III anaemia occurred in 3 of 100 patients (3.0%) with temozolomide plus interferon alfa and 2 of 99 (2.0%) with temozolomide alone (p = 0.66)."],
    ["p566-hgg-ae-g3-liver", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade III liver dysfunction occurred in 1 of 100 patients (1.0%) with temozolomide plus interferon alfa and 1 of 99 (1.0%) with temozolomide alone (p = 0.99)."],
    ["p566-hgg-ae-g3-fatigue", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade III fatigue occurred in 1 of 100 patients (1.0%) with temozolomide plus interferon alfa and 0 of 99 (0.0%) with temozolomide alone (p = 0.32)."],
    ["p566-hgg-ae-g3-fever", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade III fever occurred in 1 of 100 patients (1.0%) with temozolomide plus interferon alfa and 0 of 99 (0.0%) with temozolomide alone (p = 0.32)."],
    ["p566-hgg-ae-g12-fever", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, grade I to II fever occurred in 5 of 100 patients (5.0%) with temozolomide plus interferon alfa and 0 of 99 (0.0%) with temozolomide alone (p = 0.02)."],
    ["p566-hgg-ae-epilepsy", "hgg", "adverse-event", "hggSafety",
      "In CSNO2012001 for newly diagnosed high-grade glioma, epilepsy occurred in 2 of 100 patients (2.0%) with temozolomide plus interferon alfa and 0 of 99 (0.0%) with temozolomide alone (p = 0.16)."],
  ],
});
