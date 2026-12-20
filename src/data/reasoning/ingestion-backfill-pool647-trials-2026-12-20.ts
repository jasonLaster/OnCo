import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool647-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const colorectalResected = {
  cancer: "colorectal",
  clinicalStage: ["I", "II", "III"],
  primarySite: ["colon", "rectum"],
} as const satisfies Situation;

const hrposFirstLine = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const nsclcNonSquamFirst = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const rccOpenNephrectomy = {
  cancer: "rcc",
} as const satisfies Situation;

const designs = {
  periop01: {
    slice: "colon-adjuvant",
    population: colorectalResected,
    intervention: [{ kind: "drug", id: "tinzaparin", qualifier: "extended-perioperative" }],
    comparator: [{ kind: "drug", id: "tinzaparin", qualifier: "in-hospital-postoperative" }],
    comparatorKind: "active",
  },
  compleement1It: {
    slice: "metastatic-hrpos",
    population: hrposFirstLine,
    intervention: ["ribociclib", "letrozole"],
    comparator: [],
    comparatorKind: "none",
  },
  ctp16: {
    slice: "metastatic-nsclc",
    population: nsclcNonSquamFirst,
    intervention: [{ kind: "drug", id: "bevacizumab", qualifier: "ct-p16-biosimilar" }, "paclitaxel", "carboplatin"],
    comparator: [{ kind: "drug", id: "bevacizumab", qualifier: "eu-reference" }, "paclitaxel", "carboplatin"],
    comparatorKind: "active",
  },
  thurmRcc: {
    slice: "rcc-treatment",
    population: rccOpenNephrectomy,
    intervention: [{ kind: "procedure", id: "spinal-anaesthesia-with-clonidine" }],
    comparator: [{ kind: "procedure", id: "epidural-analgesia" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  periop01Primary:
    "PERIOP-01 was open label and stopped recruitment early at the first interim analysis for futility, enrolling a mixed colon and rectal cancer cohort.",
  periop01Secondary:
    "PERIOP-01 stopped early for futility and did not meet its primary disease-free survival endpoint; secondary survival and safety comparisons are descriptive without multiplicity adjustment.",
  periop01Subgroup:
    "PERIOP-01 stopped early for futility and did not meet its primary disease-free survival endpoint; subgroup and compliant per-protocol analyses are unadjusted and imprecise.",
  compleement1SingleArm:
    "Single-arm, open-label Phase 3b national subgroup with no control arm and no overall survival endpoint.",
  compleement1Discont:
    "Single-arm, open-label Phase 3b national subgroup with no control arm; the disposition narrative reports a slightly lower count of adverse-event discontinuations than the adverse-event overview table.",
  ctp16Primary:
    "NCT03676192 was powered for short-term induction objective response rate equivalence rather than progression-free or overall survival.",
  ctp16PerProtocol:
    "The per-protocol response analysis in NCT03676192 supported the primary intention-to-treat analysis and excluded some randomised patients.",
  ctp16Secondary:
    "Secondary time-to-event analyses in NCT03676192 were descriptive with ongoing follow-up (median 11.91 months).",
  ctp16Safety:
    "Safety analysis in NCT03676192 was ongoing at the September data cut-off, and three patients randomised to EU-bevacizumab who received CT-P16 were analysed in the CT-P16 safety set.",
  thurmPrimary:
    "Single-centre, unblinded trial reporting as-treated results using a study-specific Mobility Index Score that has not been externally validated.",
  thurmSecondary:
    "Single-centre, unblinded trial reporting as-treated secondary outcomes without multiplicity adjustment; satisfaction questionnaires had higher missingness in the epidural group.",
} as const;

const additions = {
  "colon-adjuvant": {
    cohorts: [
      {
        id: "p647-periop01-itt",
        description:
          "PERIOP-01 intention-to-treat population: adults undergoing surgical resection for non-metastatic colon or rectal adenocarcinoma (extended tinzaparin n = 307 vs in-hospital thromboprophylaxis n = 307)",
        n: 614,
      },
      {
        id: "p647-periop01-compliant",
        description:
          "PERIOP-01 compliant sensitivity population (>80% study drug compliance: extended tinzaparin n = 276 vs in-hospital thromboprophylaxis n = 292)",
        n: 568,
        containedIn: ["p647-periop01-itt"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p647-compleement1-it-fas",
        description:
          "CompLEEment-1 Italian subpopulation (full analysis set and safety set): patients with HR+, HER2- advanced breast cancer receiving first-line ribociclib plus letrozole",
        n: 554,
      },
      {
        id: "p647-compleement1-it-measurable",
        description: "CompLEEment-1 Italian subpopulation with measurable disease at baseline",
        n: 353,
        containedIn: ["p647-compleement1-it-fas"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p647-ctp16-itt",
        description:
          "NCT03676192 intention-to-treat population: adults with stage IV or recurrent non-squamous NSCLC randomised to CT-P16 (n = 342) or EU-bevacizumab (n = 347) with paclitaxel and carboplatin",
        n: 689,
      },
      {
        id: "p647-ctp16-pp",
        description:
          "NCT03676192 per-protocol population (CT-P16 n = 318 vs EU-bevacizumab n = 303)",
        n: 621,
        containedIn: ["p647-ctp16-itt"],
      },
      {
        id: "p647-ctp16-safety",
        description:
          "NCT03676192 safety population (CT-P16 n = 345 vs EU-bevacizumab n = 344)",
        n: 689,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "rcc-treatment": {
    cohorts: [
      {
        id: "p647-thurm-rcc-astreated",
        description:
          "NCT02030717 as-treated population: patients undergoing open radical or partial nephrectomy for kidney tumours (spinal anaesthesia with clonidine n = 64 vs epidural analgesia n = 68; 135 randomised)",
        n: 132,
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
      if (r.analysisSet === "as-treated" && r.groupBasis === "received-treatment") {
        notes.confounded = "Analysed as-treated rather than by randomised assignment.";
      }
    }
    return notes;
  },
  kind(r, { endpoint }) {
    if (r.endpointType === "safety" || endpoint === "adverse-event" || endpoint === "treatment-discontinuation") {
      return "safety";
    }
    if (r.groupBasis === "single-group" || descriptiveAnalysis(r)) {
      return "rate";
    }
    if (r.kind === "relative-effect") return "effect";
    if (r.kind === "reported-percentage" && "difference" in r && r.difference) return "effect";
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
    when: (r, { design }) => design.comparatorKind === "none" || r.groupBasis === "single-group",
    note: "No concurrent control group.",
  },
};

export const pool647 = definePool({
  pool: 647,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // 36100263 PERIOP-01
    [
      "36100263-dfs-3y-hr",
      "periop01",
      "disease-free-survival",
      "periop01Primary",
      "In PERIOP-01 (614 adults undergoing surgical resection for non-metastatic colorectal cancer), extended perioperative tinzaparin versus in-hospital thromboprophylaxis had a three-year disease-free survival hazard ratio of 1.1 (95% CI 0.90 to 1.33; P = 0.4), crossing no effect.",
    ],
    [
      "36100263-dfs-3y-rate",
      "periop01",
      "disease-free-survival",
      "periop01Primary",
      "In PERIOP-01, three-year disease-free survival occurred in 235 of 307 patients (76.5%) with extended perioperative tinzaparin versus 243 of 307 patients (79.2%) with in-hospital thromboprophylaxis (P = 0.4).",
    ],
    [
      "36100263-os-5y-hr",
      "periop01",
      "overall-survival",
      "periop01Secondary",
      "In PERIOP-01 (614 patients), five-year overall survival with extended perioperative tinzaparin versus in-hospital thromboprophylaxis had a hazard ratio of 1.12 (95% CI 0.72 to 1.76; P = 0.1), crossing no effect.",
    ],
    [
      "36100263-os-5y-rate",
      "periop01",
      "overall-survival",
      "periop01Secondary",
      "In PERIOP-01, five-year overall survival was 272 of 307 patients (88.6%) with extended perioperative tinzaparin versus 280 of 307 patients (91.2%) with in-hospital thromboprophylaxis (P = 0.1).",
    ],
    [
      "36100263-vte",
      "periop01",
      "adverse-event",
      "periop01Secondary",
      "In PERIOP-01, postoperative venous thromboembolism occurred in 5 of 307 patients (1.6%) with extended tinzaparin versus 4 of 307 patients (1.3%) with in-hospital thromboprophylaxis (P = 0.8).",
    ],
    [
      "36100263-major-surg-bleeding",
      "periop01",
      "adverse-event",
      "periop01Secondary",
      "In PERIOP-01, major surgery-related bleeding occurred in 1 of 307 patients (0.3%) with extended tinzaparin versus 6 of 307 patients (2.0%) with in-hospital thromboprophylaxis (P = 0.1).",
    ],
    [
      "36100263-major-bleeding",
      "periop01",
      "adverse-event",
      "periop01Secondary",
      "In PERIOP-01, ISTH major bleeding occurred in 0 of 307 patients (0%) with extended tinzaparin versus 2 of 307 patients (0.7%) with in-hospital thromboprophylaxis (P = 0.5).",
    ],
    [
      "36100263-crnm-bleeding",
      "periop01",
      "adverse-event",
      "periop01Secondary",
      "In PERIOP-01, clinically relevant non-major bleeding occurred in 9 of 307 patients (2.9%) with extended tinzaparin versus 6 of 307 patients (2.0%) with in-hospital thromboprophylaxis (P = 0.5).",
    ],
    [
      "36100263-dfs-compliant",
      "periop01",
      "disease-free-survival",
      "periop01Subgroup",
      "In the PERIOP-01 compliant sensitivity analysis (>80% study drug compliance), three-year disease-free survival was 216 of 276 patients (78%) with extended tinzaparin versus 235 of 292 patients (80%) with in-hospital thromboprophylaxis (hazard ratio 1.13, 95% CI 0.90 to 1.42; P = 0.3).",
    ],

    // 36152144 CompLEEment-1 Italian subpopulation
    [
      "36152144-ae-grade3plus",
      "compleement1It",
      "adverse-event",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients with HR+, HER2- advanced breast cancer receiving ribociclib plus letrozole), all-cause grade 3 or higher adverse events occurred in 431 of 554 patients (77.8%).",
    ],
    [
      "36152144-trae-grade3plus",
      "compleement1It",
      "adverse-event",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), treatment-related grade 3 or higher adverse events occurred in 394 of 554 patients (71.1%).",
    ],
    [
      "36152144-sae-grade3plus",
      "compleement1It",
      "adverse-event",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), grade 3 or higher serious adverse events occurred in 76 of 554 patients (13.7%).",
    ],
    [
      "36152144-fatal-sae",
      "compleement1It",
      "adverse-event",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), fatal on-treatment serious adverse events occurred in 10 of 554 patients (1.8%).",
    ],
    [
      "36152144-ae-discontinuation",
      "compleement1It",
      "treatment-discontinuation",
      "compleement1Discont",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), adverse events led to treatment discontinuation in 70 of 554 patients (12.6%), including 42 (7.6%) grade 3 or higher events.",
    ],
    [
      "36152144-trae-discontinuation",
      "compleement1It",
      "treatment-discontinuation",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), treatment-related adverse events led to discontinuation in 54 of 554 patients (9.7%).",
    ],
    [
      "36152144-ae-dose-mod",
      "compleement1It",
      "adverse-event",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), adverse events led to dose adjustment or interruption in 443 of 554 patients (80.0%).",
    ],
    [
      "36152144-orr-all",
      "compleement1It",
      "objective-response",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation (554 patients receiving ribociclib plus letrozole), investigator-assessed overall response rate was 28.2% (156 of 554; 95% CI 24.4 to 32.1).",
    ],
    [
      "36152144-orr-measurable",
      "compleement1It",
      "objective-response",
      "compleement1SingleArm",
      "In the CompLEEment-1 Italian subpopulation with measurable disease at baseline (353 patients receiving ribociclib plus letrozole), investigator-assessed overall response rate was 42.8% (151 of 353; 95% CI 37.6 to 48.1).",
    ],

    // 36169807 CT-P16 vs EU-bevacizumab (NCT03676192)
    [
      "36169807-orr-itt-rate",
      "ctp16",
      "objective-response",
      "ctp16Primary",
      "In NCT03676192 (689 patients with stage IV or recurrent non-squamous NSCLC), central-review induction objective response rate was 42.40% (95% CI 37.16 to 47.64) with CT-P16 plus paclitaxel and carboplatin versus 42.07% (95% CI 36.88 to 47.27) with EU-bevacizumab plus paclitaxel and carboplatin (risk difference 0.40 percentage points, 95% CI -7.02 to 7.83, within the predefined equivalence margin of -12.5 to +12.5 percentage points).",
    ],
    [
      "36169807-orr-itt-rr",
      "ctp16",
      "objective-response",
      "ctp16Primary",
      "In NCT03676192 (689 patients with stage IV or recurrent non-squamous NSCLC), the central-review induction objective response rate risk ratio for CT-P16 versus EU-bevacizumab was 1.0136 (90% CI 0.8767 to 1.1719), within the predefined equivalence margin of 0.7368 to 1.3572.",
    ],
    [
      "36169807-orr-pp-rr",
      "ctp16",
      "objective-response",
      "ctp16PerProtocol",
      "In the NCT03676192 per-protocol population (318 CT-P16 versus 303 EU-bevacizumab patients), the central-review induction objective response rate risk ratio for CT-P16 versus EU-bevacizumab was 0.9962 (90% CI 0.8387 to 1.1132).",
    ],
    [
      "36169807-pfs-hr",
      "ctp16",
      "progression-free-survival",
      "ctp16Secondary",
      "In NCT03676192 (689 patients with stage IV or recurrent non-squamous NSCLC), central-review progression-free survival with CT-P16 versus EU-bevacizumab had a hazard ratio of 0.92 (95% CI 0.77 to 1.10), crossing no effect.",
    ],
    [
      "36169807-pfs-median",
      "ctp16",
      "progression-free-survival",
      "ctp16Secondary",
      "In NCT03676192 (689 patients), median central-review progression-free survival was 7.9 months (95% CI 6.9 to 8.3) with CT-P16 versus 7.2 months (95% CI 6.5 to 8.3) with EU-bevacizumab.",
    ],
    [
      "36169807-os-hr",
      "ctp16",
      "overall-survival",
      "ctp16Secondary",
      "In NCT03676192 (689 patients with stage IV or recurrent non-squamous NSCLC), overall survival with CT-P16 versus EU-bevacizumab had a hazard ratio of 0.95 (95% CI 0.77 to 1.19), crossing no effect.",
    ],
    [
      "36169807-os-median",
      "ctp16",
      "overall-survival",
      "ctp16Secondary",
      "In NCT03676192 (689 patients), median overall survival was 17.1 months (95% CI 14.6 to 18.7) with CT-P16 versus 15.6 months (95% CI 13.4 to 18.0) with EU-bevacizumab.",
    ],
    [
      "36169807-teae-grade3plus",
      "ctp16",
      "adverse-event",
      "ctp16Safety",
      "In the NCT03676192 safety population, grade 3 or higher treatment-emergent adverse events occurred in 151 of 345 patients (43.8%) receiving CT-P16 versus 144 of 344 patients (41.9%) receiving EU-bevacizumab.",
    ],
    [
      "36169807-teae-serious",
      "ctp16",
      "adverse-event",
      "ctp16Safety",
      "In the NCT03676192 safety population, serious treatment-emergent adverse events occurred in 69 of 345 patients (20.0%) receiving CT-P16 versus 73 of 344 patients (21.2%) receiving EU-bevacizumab.",
    ],
    [
      "36169807-teae-discontinuation",
      "ctp16",
      "treatment-discontinuation",
      "ctp16Safety",
      "In the NCT03676192 safety population, treatment-emergent adverse events led to discontinuation in 55 of 345 patients (15.9%) receiving CT-P16 versus 55 of 344 patients (16.0%) receiving EU-bevacizumab.",
    ],
    [
      "36169807-teae-death",
      "ctp16",
      "adverse-event",
      "ctp16Safety",
      "In the NCT03676192 safety population, treatment-emergent adverse events led to death in 23 of 345 patients (6.7%) receiving CT-P16 versus 24 of 344 patients (7.0%) receiving EU-bevacizumab.",
    ],

    // 36177827 Thurm et al. (NCT02030717)
    [
      "36177827-mobis13-pod3-or",
      "thurmRcc",
      "quality-of-life",
      "thurmPrimary",
      "In the Thurm et al. trial (NCT02030717, open nephrectomy for kidney tumours), spinal anaesthesia with clonidine versus epidural analgesia had an odds ratio of 4.87 (95% CI 2.27 to 10.45; P < 0.001) for achieving a Mobility Index Score of 13 or higher on postoperative day 3.",
    ],
    [
      "36177827-pain-pod1-2",
      "thurmRcc",
      "quality-of-life",
      "thurmSecondary",
      "In the Thurm et al. trial (NCT02030717, open nephrectomy for kidney tumours), mean maximum movement pain score on postoperative days 1 and 2 was 4.86 (95% CI 4.13 to 5.59) with spinal anaesthesia with clonidine versus 2.76 (95% CI 2.17 to 3.36) with epidural analgesia (P < 0.001).",
    ],
    [
      "36177827-pain-service-or",
      "thurmRcc",
      "adverse-event",
      "thurmSecondary",
      "In the Thurm et al. trial (NCT02030717, open nephrectomy for kidney tumours), pain management problems requiring anaesthesiologic pain service occurred more frequently with epidural analgesia than spinal anaesthesia with clonidine (32.4% versus 9.4%; odds ratio 3.45; P = 0.001).",
    ],
    [
      "36177827-satisfaction",
      "thurmRcc",
      "quality-of-life",
      "thurmSecondary",
      "In the Thurm et al. trial (NCT02030717, open nephrectomy for kidney tumours), 44 of 64 patients (68.8%) with spinal anaesthesia with clonidine versus 45 of 68 patients (66.2%) with epidural analgesia reported total satisfaction with pain management at discharge.",
    ],
  ],
});
