import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool534-trials-2026-12-18.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";

const gastricPm = {
  cancer: "gastric",
  clinicalStage: ["IV"],
  resectability: ["metastatic"],
} as const satisfies Situation;

const colonNac = {
  cancer: "colorectal",
  primarySite: ["colon"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const sclcPas = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
  cnsMetastasisStatus: ["none"],
} as const satisfies Situation;

const sclcFas = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;

const sclcBrain = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
  cnsMetastasisStatus: ["stable-treated", "active-untreated"],
} as const satisfies Situation;

const sclcBrainTreated = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
  cnsMetastasisStatus: ["stable-treated"],
} as const satisfies Situation;

const sclcBrainUntreated = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
  cnsMetastasisStatus: ["active-untreated"],
} as const satisfies Situation;

const sclcPdl1 = {
  cancer: "extensive-stage-sclc",
  phase: ["metastatic-first-line"],
  performanceStatus: ["0-1"],
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const mmEligible = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["newly-diagnosed"],
  myelomaTransplant: ["eligible"],
} as const satisfies Situation;

const designs = {
  gastripec: {
    slice: "gastric-gej-treatment",
    population: gastricPm,
    intervention: [
      { kind: "strategy", id: "perioperative-or-adjuvant-chemotherapy" },
      { kind: "procedure", id: "resection" },
      { kind: "procedure", id: "heated-intraperitoneal-chemotherapy" },
      "mitomycin",
      "cisplatin",
    ],
    comparator: [
      { kind: "strategy", id: "perioperative-or-adjuvant-chemotherapy" },
      { kind: "procedure", id: "resection" },
    ],
    comparatorKind: "active",
  },
  foxtrotSingle: {
    slice: "colon-adjuvant",
    population: colonNac,
    intervention: [{ kind: "strategy", id: "preoperative-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  foxtrotObs: {
    slice: "colon-adjuvant",
    population: colonNac,
    intervention: [{ kind: "strategy", id: "preoperative-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  skyPas: {
    slice: "sclc-treatment",
    population: sclcPas,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  skyFas: {
    slice: "sclc-treatment",
    population: sclcFas,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  skyBrain: {
    slice: "sclc-treatment",
    population: sclcBrain,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  skyBrainTreated: {
    slice: "sclc-treatment",
    population: sclcBrainTreated,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  skyBrainUntreated: {
    slice: "sclc-treatment",
    population: sclcBrainUntreated,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  skyPdl1: {
    slice: "sclc-treatment",
    population: sclcPdl1,
    intervention: ["tiragolumab", "atezolizumab", "carboplatin", "etoposide"],
    comparator: ["atezolizumab", "carboplatin", "etoposide"],
    comparatorKind: "active",
  },
  gemCohort: {
    slice: "myeloma-treatment",
    population: mmEligible,
    intervention: ["bortezomib", "lenalidomide", "dexamethasone", { kind: "procedure", id: "autologous-stem-cell-transplant" }],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  gastripecMain: "GASTRIPEC-I was open label, closed early because of slow recruitment, and censored over half of randomised patients who stopped study treatment before cytoreductive surgery.",
  gastripecSec: "GASTRIPEC-I was open label and closed early for slow recruitment; secondary endpoints were not adjusted for multiplicity and long-term survival curves were influenced by two long-term survivors. People who stopped trial treatment early were censored for progression and metastasis. The Fleming-Harrington test gives more weight to later events.",
  gastripecSafety: "GASTRIPEC-I was open label and closed early. Surgical and postoperative rates count only people who reached that stage, so the arms are no longer the randomised groups. The Results text prints a higher perioperative rate for HIPEC than the abstract, and supplement tables were unavailable.",
  gastripecCcr0: "This subgroup is defined by complete cytoreduction achieved after randomisation in a small subset of an early-stopped open-label trial, so it is vulnerable to post-randomisation selection bias.",
  foxtrotNac: "Preoperative obstruction was studied within one arm of FOxTROT with a small event count, and one patient withdrew data after randomisation.",
  foxtrotObs: "Comparison of obstructed versus unobstructed patients within the FOxTROT neoadjuvant arm is non-randomised, had few obstructed events, and had missing values for several surgical and pathological items.",
  foxtrotModel: "The nested case-control model within FOxTROT had few obstruction events, wide credible intervals, and retrospectively extracted endoscopic findings with incomplete data.",
  skyPrimary: "SKYSCRAPER-02 primary progression-free and overall survival analyses were confined to patients without baseline brain metastases and did not meet prespecified significance boundaries.",
  skySecondary: "Secondary endpoints in the SKYSCRAPER-02 full analysis set were not formally alpha-controlled after the primary endpoints missed statistical significance.",
  skySubgroup: "Exploratory subgroup analyses in SKYSCRAPER-02 had small sample sizes, no multiplicity adjustment and unstratified estimates in brain metastasis strata.",
  skySafety: "Safety analyses in SKYSCRAPER-02 were descriptive in treated patients; individual adverse-event tables and online supplements were unavailable in the PubMed Central XML.",
  gemOverall: "This biomarker substudy analysed patients from PETHEMA/GEM trials with stored serum samples, without a concurrent untreated comparator and without modern anti-CD38 or CAR-T therapy. Everyone had done well enough to enter the maintenance trial, so survival here is likely to be better than for all newly diagnosed patients.",
  gemPrognosis: "This observational biomarker analysis within PETHEMA/GEM trials had modest landmark sample sizes, no external validation, and predates anti-CD38, bispecific and CAR-T regimens.",
} as const;

const additions = {
  "gastric-gej-treatment": {
    cohorts: [
      { id: "p534-gastripec-fas", trial: "gastripec-i", n: 105, description: "GASTRIPEC-I full analysis set of gastric or gastro-oesophageal junction cancer with synchronous peritoneal metastases" },
      { id: "p534-gastripec-crs", trial: "gastripec-i", n: 50, containedIn: "p534-gastripec-fas", description: "GASTRIPEC-I patients who underwent complete cytoreductive surgery" },
      { id: "p534-gastripec-safety", trial: "gastripec-i", n: 100, containedIn: "p534-gastripec-fas", description: "GASTRIPEC-I safety analysis set receiving investigational treatment or starting cytoreductive surgery" },
      { id: "p534-gastripec-ccr0", trial: "gastripec-i", n: 35, containedIn: "p534-gastripec-crs", description: "GASTRIPEC-I prespecified post-randomisation subgroup achieving CCR0 after completed cytoreductive surgery" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "colon-adjuvant": {
    cohorts: [
      { id: "p534-foxtrot-nac", trial: "foxtrot", n: 698, containedIn: "foxtrot-cohort", description: "FOxTROT patients randomised to neoadjuvant chemotherapy for high-risk operable colon cancer excluding one data withdrawal" },
      { id: "p534-foxtrot-obstructed", trial: "foxtrot", n: 30, containedIn: "p534-foxtrot-nac", description: "FOxTROT neoadjuvant chemotherapy patients developing proven or symptomatic preoperative bowel obstruction" },
      { id: "p534-foxtrot-cc", trial: "foxtrot", n: 120, containedIn: "p534-foxtrot-nac", description: "FOxTROT nested age- and sex-matched case-control cohort within the neoadjuvant chemotherapy arm" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "sclc-treatment": {
    cohorts: [
      { id: "p534-sky02-fas", trial: "skyscraper-02", n: 490, description: "SKYSCRAPER-02 full analysis set of untreated extensive-stage small-cell lung cancer" },
      { id: "p534-sky02-pas", trial: "skyscraper-02", n: 397, containedIn: "p534-sky02-fas", description: "SKYSCRAPER-02 primary analysis set without baseline history or presence of brain metastases" },
      { id: "p534-sky02-safety", trial: "skyscraper-02", n: 485, containedIn: "p534-sky02-fas", description: "SKYSCRAPER-02 safety population receiving at least one dose of study treatment" },
      { id: "p534-sky02-brain", trial: "skyscraper-02", n: 93, containedIn: "p534-sky02-fas", description: "SKYSCRAPER-02 full analysis set subgroup with baseline history or presence of brain metastases" },
      { id: "p534-sky02-brain-treated", trial: "skyscraper-02", n: 33, containedIn: "p534-sky02-brain", description: "SKYSCRAPER-02 subgroup with treated baseline brain metastases" },
      { id: "p534-sky02-brain-untreated", trial: "skyscraper-02", n: 60, containedIn: "p534-sky02-brain", description: "SKYSCRAPER-02 subgroup with untreated asymptomatic baseline brain metastases" },
      { id: "p534-sky02-ldh-low", trial: "skyscraper-02", containedIn: "p534-sky02-fas", description: "SKYSCRAPER-02 full analysis set subgroup with baseline lactate dehydrogenase at or below upper limit of normal" },
      { id: "p534-sky02-pdl1-pos", trial: "skyscraper-02", containedIn: "p534-sky02-fas", description: "SKYSCRAPER-02 full analysis set subgroup with PD-L1 expression at least one percent on SP263 assay" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "myeloma-treatment": {
    cohorts: [
      { id: "p534-gem-all", trial: "pethema-gem2014main", n: 245, description: "PETHEMA/GEM newly diagnosed transplant-eligible multiple myeloma patients with available immunoglobulin samples" },
      { id: "p534-gem-diag-classic", trial: "pethema-gem2014main", n: 234, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients evaluated for classic total immunoglobulin at diagnosis" },
      { id: "p534-gem-diag-uhlc", trial: "pethema-gem2014main", n: 202, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients evaluated for uninvolved heavy/light chain immunoparesis at diagnosis" },
      { id: "p534-gem-cons-classic", trial: "pethema-gem2014main", n: 195, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients with baseline classic immunoparesis evaluated after consolidation" },
      { id: "p534-gem-cons-uhlc", trial: "pethema-gem2014main", n: 181, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients with baseline uninvolved heavy/light chain immunoparesis evaluated after consolidation" },
      { id: "p534-gem-m1-classic", trial: "pethema-gem2014main", n: 133, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients with baseline classic immunoparesis event-free at one year of maintenance" },
      { id: "p534-gem-m1-uhlc", trial: "pethema-gem2014main", n: 124, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients with baseline uninvolved heavy/light chain immunoparesis event-free at one year of maintenance" },
      { id: "p534-gem-m1-uhlc-all", trial: "pethema-gem2014main", n: 163, containedIn: "p534-gem-all", description: "PETHEMA/GEM patients with uninvolved heavy/light chain levels assessed at one year of maintenance regardless of baseline status" },
      { id: "p534-gem-m1-mrd", trial: "pethema-gem2014main", n: 122, containedIn: "p534-gem-m1-uhlc", description: "PETHEMA/GEM patients with both post-consolidation minimal residual disease and one-year maintenance uninvolved heavy/light chain recovery data" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const credibleSpansOne = (r: PoolRow) =>
  r.kind === "relative-effect" && !!r.credibleInterval && r.credibleInterval.lower < 1 && r.credibleInterval.upper > 1;

export const pool534 = definePool({
  pool: 534,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (r.analysis === "interim" || r.maturity?.final === false) notes.immature = limit;
      if (intervalSpansOne(r) || credibleSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind(r) {
      if (r.groupBasis === "measured-characteristic") return "prognosis";
      if (r.groupBasis === "observed-outcome") return r.endpointType === "safety" ? "safety" : "rate";
      if (r.groupBasis === "single-group") return r.endpointType === "safety" ? "safety" : "rate";
      if (r.endpointType === "safety") return "safety";
      // Whether surgery could be completed was settled before HIPEC was given, so the row cannot show an effect of it.
      if (descriptiveAnalysis(r) || r.id === "37906724-crs-completed") return "rate";
      return "effect";
    },
    inference(r) {
      if (r.groupBasis === "measured-characteristic") return "prognostic-association";
      if (r.groupBasis === "observed-outcome") return "observational-comparison";
      if (r.groupBasis === "single-group") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      if (r.endpointType === "safety") return "rate-description";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r, { design }) => design.comparatorKind === "none" && r.groupBasis === "single-group",
      note: "This single-group estimate has no concurrent control arm.",
    },
  },
  readings: [
    // GASTRIPEC-I (PMID 37906724)
    ["37906724-os-median", "gastripec", "overall-survival", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, median overall survival was 14.9 months with cytoreductive surgery plus HIPEC (97.2% CI 8.7 to 17.7, n = 52) and 14.9 months with cytoreductive surgery alone (97.2% CI 7.0 to 19.4, n = 53; Fleming-Harrington P = 0.1647)."],
    ["37906724-os-hr", "gastripec", "overall-survival", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases (n = 105), adding HIPEC to cytoreductive surgery gave an adjusted overall survival hazard ratio of 0.72 (95% CI 0.39 to 1.32), which crosses no effect."],
    ["37906724-os-1y", "gastripec", "overall-survival", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, one-year overall survival was 58.2% (95% CI 38.0 to 73.8, n = 52) with cytoreductive surgery plus HIPEC versus 60.5% (95% CI 37.8 to 77.1, n = 53) with cytoreductive surgery alone."],
    ["37906724-os-2y", "gastripec", "overall-survival", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, 2-year overall survival was 25.5% (95% CI 11.3 to 42.4, n = 52) with cytoreductive surgery plus HIPEC versus 15.4% (95% CI 3.9 to 33.9, n = 53) with cytoreductive surgery alone."],
    ["37906724-os-3y", "gastripec", "overall-survival", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, 3-year overall survival was 13.6% (95% CI 3.9 to 29.5, n = 52) with cytoreductive surgery plus HIPEC versus 0.0% (n = 53) with cytoreductive surgery alone."],
    ["37906724-pfs-median", "gastripec", "progression-free-survival", "gastripecSec",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, median progression-free survival was 7.1 months (95% CI 3.7 to 10.5, n = 52) with cytoreductive surgery plus HIPEC versus 3.5 months (95% CI 3.0 to 7.0, n = 53) with cytoreductive surgery alone (P = 0.0472)."],
    ["37906724-mfs-median", "gastripec", "distant-disease-free-survival", "gastripecSec",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, median other distant metastasis-free survival was 10.2 months (95% CI 7.7 to 14.7) with cytoreductive surgery plus HIPEC versus 9.2 months (95% CI 6.8 to 11.5) with cytoreductive surgery alone (Fleming-Harrington P = 0.0286)."],
    ["37906724-crs-completed", "gastripec", "treatment-received", "gastripecMain",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, cytoreductive surgery aiming for complete cytoreduction was possible in 28 of 52 patients (53.8%) assigned to HIPEC and 22 of 53 patients (41.5%) assigned to surgery alone."],
    ["37906724-qol-global", "gastripec", "quality-of-life", "gastripecSec",
      "In GASTRIPEC-I for gastric cancer with synchronous peritoneal metastases, adding HIPEC to cytoreductive surgery showed no statistically significant effect on EORTC QLQ-C30 global health status (P = 0.102)."],
    ["37906724-ae-g3-preop", "gastripec", "adverse-event", "gastripecSafety",
      "In the GASTRIPEC-I safety analysis set (50 patients per arm), grade 3 or higher adverse events during preoperative chemotherapy occurred in 46.0% of the HIPEC arm and 62.0% of the cytoreductive surgery alone arm (P = 0.160)."],
    ["37906724-ae-g3-periop", "gastripec", "adverse-event", "gastripecSafety",
      "In GASTRIPEC-I, among people who reached surgery, grade 3 or higher adverse events during perioperative treatment occurred in 43.6% of the HIPEC arm and 38.1% of the cytoreductive surgery alone arm (P = 0.79)."],
    ["37906724-ae-g3-postop", "gastripec", "adverse-event", "gastripecSafety",
      "In GASTRIPEC-I, among people who reached postoperative chemotherapy, grade 3 or higher adverse events during that stage occurred in 43.5% of the HIPEC arm and 76.9% of the cytoreductive surgery alone arm (P = 0.08)."],
    ["37906724-mortality-30d", "gastripec", "adverse-event", "gastripecSafety",
      "In GASTRIPEC-I, one patient (2.6%) in the cytoreductive surgery plus HIPEC arm died from treatment-related renal insufficiency within 30 days after surgery, whereas nobody died in the surgery alone arm."],
    ["37906724-os-ccr0-test", "gastripec", "overall-survival", "gastripecCcr0",
      "In the prespecified GASTRIPEC-I subgroup of 35 patients achieving CCR0 after completed cytoreductive surgery (19 HIPEC versus 16 surgery alone), overall survival favoured HIPEC on the Fleming-Harrington test (P = 0.0428)."],

    // FOxTROT nested case-control analysis (PMID 37947140)
    ["37947140-obstruction-rate", "foxtrotSingle", "adverse-event", "foxtrotNac",
      "In the FOxTROT neoadjuvant chemotherapy arm for high-risk operable colon cancer, 30 of 698 analysable patients (4.3%; the abstract uses the full randomised denominator before one data withdrawal) developed preoperative bowel obstruction."],
    ["37947140-obstruction-proven-rate", "foxtrotSingle", "adverse-event", "foxtrotNac",
      "In the FOxTROT neoadjuvant chemotherapy arm for high-risk operable colon cancer, 22 of 698 patients (3.2%) developed radiologically proven preoperative bowel obstruction."],
    ["37947140-obstruction-time", "foxtrotSingle", "adverse-event", "foxtrotNac",
      "Among the 30 obstructed patients in the FOxTROT neoadjuvant chemotherapy arm for operable colon cancer, median time from randomisation to bowel obstruction was 1.6 months (IQR 1.1 to 2.0 months)."],
    ["37947140-bowel-perforation", "foxtrotObs", "adverse-event", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients (30 obstructed cases versus 668 unobstructed), macroscopic or microscopic bowel perforation occurred in 4 cases (13.3%) versus 52 unobstructed patients (7.8%; P = 0.454)."],
    ["37947140-death-30d", "foxtrotObs", "early-death", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients (30 obstructed cases versus 668 unobstructed), 30-day postoperative death occurred in 1 obstructed case (3.6%) versus 3 unobstructed patients (0.5%; P = 0.396)."],
    ["37947140-reoperation-30d", "foxtrotObs", "adverse-event", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients (30 obstructed cases versus 668 unobstructed), 30-day reoperation occurred in 1 obstructed case (3.6%) versus 28 unobstructed patients (4.3%; P = 1)."],
    ["37947140-anastomotic-leak-30d", "foxtrotObs", "adverse-event", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients with an anastomosis (30 obstructed cases versus 668 unobstructed), 30-day anastomotic leak occurred in 1 obstructed case (3.6%) versus 21 unobstructed patients (3.3%; P = 1)."],
    ["37947140-adjuvant-completed", "foxtrotObs", "treatment-received", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients (30 obstructed cases versus 668 unobstructed), 10 obstructed cases (33.3% in the outcomes table; prose prints a lower completion percentage) completed postoperative adjuvant chemotherapy versus 436 unobstructed patients (65.3%; P < 0.001)."],
    ["37947140-recurrence-2y", "foxtrotObs", "time-to-recurrence", "foxtrotObs",
      "In FOxTROT neoadjuvant colon cancer patients (30 obstructed cases versus 668 unobstructed), two-year overall recurrence occurred in 7 obstructed cases (24.1% in the outcomes table, excluding one preoperative death) versus 119 unobstructed patients (17.8%; P = 0.599)."],
    ["37947140-or-endoscopic-obstruction", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, obstructing disease on endoscopy or inability to pass the endoscope had an adjusted odds ratio of 9.09 (95% credible interval 2.34 to 39.66)."],
    ["37947140-or-stricturing", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, stricturing disease on radiology or endoscopy had an adjusted odds ratio of 7.18 (95% credible interval 1.84 to 32.34)."],
    ["37947140-or-t4", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, radiological T4 versus T3 stage had an adjusted odds ratio of 1.61 (95% credible interval 0.39 to 6.60), which crosses no effect."],
    ["37947140-or-flexures", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, hepatic or splenic flexure versus ascending or descending colon location had an adjusted odds ratio of 1.39 (95% credible interval 0.18 to 9.83), which crosses no effect."],
    ["37947140-or-transverse", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, transverse colon versus ascending or descending colon location had an adjusted odds ratio of 0.55 (95% credible interval 0.05 to 4.99), which crosses no effect."],
    ["37947140-or-sigmoid", "foxtrotObs", "adverse-event", "foxtrotModel",
      "In the FOxTROT nested case-control Bayesian model for preoperative colon cancer obstruction, sigmoid or rectosigmoid versus ascending or descending colon location had an adjusted odds ratio of 0.36 (95% credible interval 0.06 to 2.25), which crosses no effect."],

    // SKYSCRAPER-02 (PMID 37976444)
    ["37976444-pas-pfs-hr", "skyPas", "progression-free-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases (n = 397), adding tiragolumab to atezolizumab, carboplatin and etoposide did not improve progression-free survival (stratified HR 1.11, 95% CI 0.89 to 1.38, P = 0.3504), which crosses no effect."],
    ["37976444-pas-pfs-median", "skyPas", "progression-free-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases, median progression-free survival was 5.4 months with tiragolumab (n = 196) versus 5.6 months with placebo control (n = 201) added to atezolizumab, carboplatin and etoposide."],
    ["37976444-pas-pfs-6m", "skyPas", "progression-free-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases, 6-month progression-free survival was 35.2% with tiragolumab (n = 196) versus 42.4% with control (n = 201) added to atezolizumab, carboplatin and etoposide."],
    ["37976444-pas-pfs-12m", "skyPas", "progression-free-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases, 12-month progression-free survival was 14.2% with tiragolumab (n = 196) versus 17.3% with control (n = 201) added to atezolizumab, carboplatin and etoposide."],
    ["37976444-fas-pfs-hr", "skyFas", "progression-free-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer (n = 490), adding tiragolumab to atezolizumab, carboplatin and etoposide gave a progression-free survival stratified HR of 1.08 (95% CI 0.89 to 1.31), which crosses no effect."],
    ["37976444-fas-pfs-median", "skyFas", "progression-free-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer, median progression-free survival was 5.1 months with tiragolumab (n = 243) versus 5.4 months with control (n = 247) added to atezolizumab, carboplatin and etoposide."],
    ["37976444-fas-pfs-6m", "skyFas", "progression-free-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer, 6-month progression-free survival was 31.3% with tiragolumab (n = 243) versus 38.0% with control (n = 247)."],
    ["37976444-fas-pfs-12m", "skyFas", "progression-free-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer, 12-month progression-free survival was 12.3% with tiragolumab (n = 243) versus 14.1% with control (n = 247)."],
    ["37976444-pas-os-hr", "skyPas", "overall-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases (n = 397; 284 deaths), adding tiragolumab to atezolizumab, carboplatin and etoposide did not improve final overall survival (stratified HR 1.14, 95% CI 0.90 to 1.44, P = 0.2859), which crosses no effect."],
    ["37976444-pas-os-median", "skyPas", "overall-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases, final median overall survival was 13.1 months in both the tiragolumab (n = 196) and control (n = 201) arms."],
    ["37976444-pas-os-24m", "skyPas", "overall-survival", "skyPrimary",
      "In the SKYSCRAPER-02 primary analysis set without baseline brain metastases, 24-month overall survival was 20% with tiragolumab (n = 196) versus 28% with control (n = 201)."],
    ["37976444-fas-os-hr", "skyFas", "overall-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer (n = 490; 350 deaths), adding tiragolumab gave a final overall survival stratified HR of 1.09 (95% CI 0.88 to 1.35, P = 0.4205), which crosses no effect."],
    ["37976444-fas-os-median", "skyFas", "overall-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer, final median overall survival was 12.8 months with tiragolumab (n = 243) versus 12.9 months with control (n = 247)."],
    ["37976444-fas-os-24m", "skyFas", "overall-survival", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set for untreated extensive-stage small-cell lung cancer, 24-month overall survival was 21% with tiragolumab (n = 243) versus 26% with control (n = 247)."],
    ["37976444-fas-os-ldh-low", "skyFas", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 full analysis set subgroup with baseline LDH at or below the upper limit of normal, overall survival favoured the control arm over tiragolumab (HR 1.46, 95% CI 1.02 to 2.10; median 19.4 versus 14.9 months)."],
    ["37976444-fas-os-brain-hr", "skyBrain", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with baseline brain metastases (47 tiragolumab versus 46 control), adding tiragolumab gave an unstratified overall survival HR of 0.93 (95% CI 0.57 to 1.50, P = 0.7523), which crosses no effect."],
    ["37976444-fas-os-brain-median", "skyBrain", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with baseline brain metastases, median overall survival was 11.7 months with tiragolumab (n = 47) versus 10.8 months with control (n = 46)."],
    ["37976444-fas-os-brain-treated-hr", "skyBrainTreated", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with treated baseline brain metastases (14 tiragolumab versus 19 control), adding tiragolumab gave an unstratified overall survival HR of 0.95 (95% CI 0.39 to 2.29), which crosses no effect."],
    ["37976444-fas-os-brain-treated-median", "skyBrainTreated", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with treated baseline brain metastases, median overall survival was 12.4 months with tiragolumab (n = 14) versus 15.7 months with control (n = 19)."],
    ["37976444-fas-os-brain-untreated-hr", "skyBrainUntreated", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with untreated asymptomatic baseline brain metastases (33 tiragolumab versus 27 control), adding tiragolumab gave an unstratified overall survival HR of 0.92 (95% CI 0.51 to 1.67), which crosses no effect."],
    ["37976444-fas-os-brain-untreated-median", "skyBrainUntreated", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 subgroup with untreated asymptomatic baseline brain metastases, median overall survival was 11.7 months with tiragolumab (n = 33) versus 10.2 months with control (n = 27)."],
    ["37976444-fas-os-pdl1-pos-hr", "skyPdl1", "overall-survival", "skySubgroup",
      "In the exploratory SKYSCRAPER-02 full analysis set subgroup with PD-L1 expression at least 1% on SP263 assay, overall survival HR with tiragolumab versus control was 1.01 (95% CI 0.75 to 1.37; median 14.5 versus 13.1 months), which crosses no effect."],
    ["37976444-pas-orr", "skyPas", "objective-response", "skySecondary",
      "In the SKYSCRAPER-02 primary analysis set, confirmed investigator-assessed objective response rate was 73.5% with tiragolumab versus 66.7% with control added to atezolizumab, carboplatin and etoposide."],
    ["37976444-pas-cr", "skyPas", "complete-response", "skySecondary",
      "In the SKYSCRAPER-02 primary analysis set, confirmed complete response occurred in 1.5% of patients in both the tiragolumab and control arms."],
    ["37976444-fas-orr", "skyFas", "objective-response", "skySecondary",
      "In the SKYSCRAPER-02 full analysis set, confirmed investigator-assessed objective response rate was 70.8% with tiragolumab versus 65.6% with control added to atezolizumab, carboplatin and etoposide."],
    ["37976444-ae-any", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, any adverse event occurred in 238 of 239 patients (99.6%) with tiragolumab and 245 of 246 patients (99.6%) with control added to atezolizumab, carboplatin and etoposide."],
    ["37976444-ae-g34", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, grade 3 or 4 adverse events occurred in 153 of 239 patients (64.0%) with tiragolumab and 157 of 246 patients (63.8%) with control added to atezolizumab, carboplatin and etoposide."],
    ["37976444-trae-any", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, treatment-related adverse events occurred in 223 of 239 patients (93.3%) with tiragolumab and 227 of 246 patients (92.3%) with control."],
    ["37976444-trae-g34", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, grade 3 or 4 treatment-related adverse events occurred in 126 of 239 patients (52.7%) with tiragolumab and 137 of 246 patients (55.7%) with control."],
    ["37976444-sae-any", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population (239 tiragolumab versus 246 control), serious adverse events occurred in 45.2% with tiragolumab and 42.3% with control."],
    ["37976444-ae-g5", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, grade 5 adverse events occurred in 15 of 239 patients (6.3%) with tiragolumab and 16 of 246 patients (6.5%) with control."],
    ["37976444-trae-g5", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, grade 5 treatment-related adverse events occurred in one of 239 patients (0.4%) with tiragolumab and five of 246 patients (2.0%) with control."],
    ["37976444-ae-discontinuation", "skyFas", "treatment-discontinuation", "skySafety",
      "In the SKYSCRAPER-02 safety population, adverse events leading to withdrawal of any study treatment occurred in 20 of 239 patients (8.4%) with tiragolumab and 23 of 246 patients (9.3%) with control."],
    ["37976444-aesi-any", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, immune-mediated adverse events occurred in 130 of 239 patients (54.4%) with tiragolumab and 121 of 246 patients (49.2%) with control."],
    ["37976444-aesi-g34", "skyFas", "adverse-event", "skySafety",
      "In the SKYSCRAPER-02 safety population, grade 3 or 4 immune-mediated adverse events occurred in 19 of 239 patients (7.9%) with tiragolumab and 19 of 246 patients (7.7%) with control."],

    // PETHEMA/GEM immunoparesis substudy (PMID 38031761)
    ["38031761-overall-pfs-median", "gemCohort", "progression-free-survival", "gemOverall",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma biomarker cohort (Lakhwani et al., n = 245; 84 events), median progression-free survival was not reached after a median follow-up of 84 months."],
    ["38031761-overall-os-3y", "gemCohort", "overall-survival", "gemOverall",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma biomarker cohort (Lakhwani et al., n = 245), 3-year overall survival was 94.6% at a median follow-up of 84 months."],
    ["38031761-diag-classic-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 234), classic total immunoglobulin immunoparesis at diagnosis was not significantly associated with progression-free survival from diagnosis (HR 0.56, 95% CI 0.26 to 1.22, P = 0.14), which crosses no effect."],
    ["38031761-diag-uhlc-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 202), uninvolved heavy/light chain immunoparesis at diagnosis was not significantly associated with progression-free survival from diagnosis (HR 0.49, 95% CI 0.12 to 2.01, P = 0.32), which crosses no effect."],
    ["38031761-cons-classic-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 195), recovery from classic total immunoglobulin immunoparesis after consolidation was not significantly associated with progression-free survival (HR 0.93, 95% CI 0.61 to 1.61, P = 0.99), which crosses no effect."],
    ["38031761-cons-uhlc-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 181), recovery from uninvolved heavy/light chain immunoparesis after consolidation was not significantly associated with progression-free survival (HR 0.82, 95% CI 0.50 to 1.36, P = 0.45), which crosses no effect."],
    ["38031761-m1-classic-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 133), recovery from classic total immunoglobulin immunoparesis after one year of maintenance was not significantly associated with landmark progression-free survival (HR 1.22, 95% CI 0.65 to 2.30, P = 0.538), which crosses no effect."],
    ["38031761-m1-uhlc-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 124), recovery from uninvolved heavy/light chain immunoparesis after 1 year of maintenance was associated with longer landmark progression-free survival (HR 0.42, 95% CI 0.21 to 0.81, P = 0.008)."],
    ["38031761-m1-uhlc-cutoff-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy regardless of baseline status (Lakhwani et al., n = 163), uninvolved heavy/light chain levels above cutoff after one year of maintenance were associated with longer progression-free survival (HR 0.45, 95% CI 0.25 to 0.84, P = 0.009)."],
    ["38031761-m1-mrd-uhlc-both-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 122), patients with both post-consolidation MRD negativity and one-year maintenance uninvolved heavy/light chain recovery had longer landmark progression-free survival than patients with neither (HR 0.23, 95% CI 0.09 to 0.61, P = 0.001)."],
    ["38031761-m1-mrd-uhlc-fav-vs-one-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 122), comparing both favourable factors (MRD negativity and uninvolved heavy/light chain recovery) with one favourable factor gave a landmark progression-free survival HR of 0.47 (95% CI 0.19 to 1.15, P = 0.091), which crosses no effect."],
    ["38031761-m1-mrd-uhlc-one-vs-unfav-pfs-hr", "gemCohort", "progression-free-survival", "gemPrognosis",
      "In the PETHEMA/GEM transplant-eligible multiple myeloma substudy (Lakhwani et al., n = 122), comparing one favourable factor (MRD negativity or uninvolved heavy/light chain recovery) with neither gave a landmark progression-free survival HR of 0.48 (95% CI 0.22 to 1.03, P = 0.054), which crosses no effect."],
  ],
});
