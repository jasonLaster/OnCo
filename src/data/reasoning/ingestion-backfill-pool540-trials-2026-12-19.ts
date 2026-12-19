import type { Situation } from "@/lib/reasoning/situation";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";
import batch from "../paper-results-fulltext-pool540-trials-2026-12-19.json";

const checkedOn = "2026-12-19";

const ev301Url = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12011061/";
const peonyUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10925021/";
const eortcUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11376448/";
const contactUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11227305/";

const uroLaterLine: Situation = { cancer: "urothelial", phase: ["metastatic-later-line"] };
const her2Neoadj: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["neoadjuvant"] };
const her2Tpcr: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["pcr"] };
const her2Residual: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};
const gbmInitial: Situation = { cancer: "glioblastoma", gbmSetting: ["initial"] };
const gbmUnmeth: Situation = { cancer: "glioblastoma", mgmtMethylation: ["unmethylated"], gbmSetting: ["initial"] };
const gbmMeth: Situation = { cancer: "glioblastoma", mgmtMethylation: ["methylated"], gbmSetting: ["initial"] };
const nsclcLaterLine: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"] };
const nsclcPdl1High: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], pdl1TumourCells: ["50-or-more"] };
const nsclcPdl1Mid: Situation = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], pdl1TumourCells: ["1-to-49"] };

const ev301Int: InterventionItem[] = ["enfortumab-vedotin"];
const ev301Comp: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-paclitaxel-docetaxel-or-vinflunine" }];

const peonyInt: InterventionItem[] = ["pertuzumab", "trastuzumab", "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"];
const peonyComp: InterventionItem[] = ["trastuzumab", "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"];

const eortcInt: InterventionItem[] = ["temozolomide", { kind: "strategy", id: "marizomib" }];
const eortcComp: InterventionItem[] = ["temozolomide"];

const contactInt: InterventionItem[] = ["atezolizumab", "cabozantinib"];
const contactComp: InterventionItem[] = ["docetaxel"];

const designs: Record<string, PoolDesign> = {
  ev301: {
    slice: "urothelial-treatment",
    population: uroLaterLine,
    intervention: [...ev301Int],
    comparator: [...ev301Comp],
    comparatorKind: "active",
    regimen: "enfortumab vedotin versus investigator choice of paclitaxel, docetaxel, or vinflunine",
  },
  peony: {
    slice: "her2-residual",
    population: her2Neoadj,
    intervention: [...peonyInt],
    comparator: [...peonyComp],
    comparatorKind: "placebo",
    regimen: "neoadjuvant and adjuvant pertuzumab versus placebo with trastuzumab, docetaxel, and adjuvant FEC",
  },
  peonyPooled: {
    slice: "her2-residual",
    population: her2Neoadj,
    intervention: [...peonyInt],
    comparator: [],
    comparatorKind: "none",
    regimen: "pooled PEONY pertuzumab and placebo arms",
  },
  peonyTpcr: {
    slice: "her2-residual",
    population: her2Tpcr,
    intervention: [...peonyInt],
    comparator: [...peonyComp],
    comparatorKind: "placebo",
    regimen: "neoadjuvant and adjuvant pertuzumab versus placebo with trastuzumab, docetaxel, and adjuvant FEC",
  },
  peonyResidual: {
    slice: "her2-residual",
    population: her2Residual,
    intervention: [...peonyInt],
    comparator: [...peonyComp],
    comparatorKind: "placebo",
    regimen: "neoadjuvant and adjuvant pertuzumab versus placebo with trastuzumab, docetaxel, and adjuvant FEC",
  },
  eortcItt: {
    slice: "glioblastoma-mgmt",
    population: gbmInitial,
    intervention: [...eortcInt],
    comparator: [...eortcComp],
    comparatorKind: "active",
    regimen: "marizomib added to standard radiotherapy and temozolomide versus standard radiotherapy and temozolomide alone",
  },
  eortcUmgmt: {
    slice: "glioblastoma-mgmt",
    population: gbmUnmeth,
    intervention: [...eortcInt],
    comparator: [...eortcComp],
    comparatorKind: "active",
    regimen: "marizomib added to standard radiotherapy and temozolomide versus standard radiotherapy and temozolomide alone",
  },
  eortcMmgmt: {
    slice: "glioblastoma-mgmt",
    population: gbmMeth,
    intervention: [...eortcInt],
    comparator: [...eortcComp],
    comparatorKind: "active",
    regimen: "marizomib added to standard radiotherapy and temozolomide versus standard radiotherapy and temozolomide alone",
  },
  contactItt: {
    slice: "metastatic-nsclc",
    population: nsclcLaterLine,
    intervention: [...contactInt],
    comparator: [...contactComp],
    comparatorKind: "active",
  },
  contactPdl1High: {
    slice: "metastatic-nsclc",
    population: nsclcPdl1High,
    intervention: [...contactInt],
    comparator: [...contactComp],
    comparatorKind: "active",
  },
  contactPdl1Mid: {
    slice: "metastatic-nsclc",
    population: nsclcPdl1Mid,
    intervention: [...contactInt],
    comparator: [...contactComp],
    comparatorKind: "active",
  },
};

const limits = {
  ev301W12: "EV-301 was open-label, quality of life was a secondary endpoint without multiplicity adjustment, completion declined substantially over time, and median follow-up duration is not reported in this paper.",
  ev301Responder: "EV-301 was open-label, confirmed improvement responder analyses were secondary endpoints restricted to patients whose baseline score allowed improvement without multiplicity adjustment.",
  ev301PostHoc: "EV-301 was open-label, time-to-event quality-of-life analyses were post hoc without multiplicity adjustment, and median follow-up duration is not reported in this paper.",
  peonyDesc: "PEONY was powered for pathologic complete response rather than long-term survival, so event-free, disease-free and overall survival are descriptive secondary endpoints without multiplicity control, and patients with residual disease did not switch to adjuvant T-DM1.",
  peonyDfs: "PEONY counted disease-free survival from surgery and only in people who had surgery, so these are not the full randomised groups. The trial was powered for pathologic complete response, this endpoint is descriptive without multiplicity control, and patients with residual disease did not switch to adjuvant T-DM1.",
  peonyOsImprecise: "PEONY was not powered for overall survival, few deaths occurred across both arms, and the printed 95% confidence interval for the landmark difference appears to omit a leading minus sign despite a non-significant P value.",
  peonyOsHr: "PEONY was not powered for overall survival, few deaths occurred across both arms, and the 95% confidence interval crosses no effect.",
  peonyPostRand: "Pathologic response groups in PEONY are formed after randomisation in a post hoc exploratory analysis without subgroup sample sizes printed in the text, and residual-disease patients did not receive adjuvant T-DM1.",
  peonyPrognostic: "PEONY pooled both treatment arms for exploratory prognostic biomarker and response analyses without multivariable adjustment or subgroup sample sizes in the text.",
  peonySafety: "PEONY safety reporting spans neoadjuvant taxane, adjuvant FEC and adjuvant HER2-directed phases without dedicated long-term cardiac follow-up after study completion.",
  eortcOsItt: "EORTC 1709/CCTG CE.8 was open-label and closed early after an interim review for lack of efficacy and toxicity; the Methods plan a wider confidence interval for this co-primary analysis than the 95% level printed in the Results, and the printed interval includes no difference.",
  eortcOsMedian: "EORTC 1709/CCTG CE.8 was open-label and closed early after an interim review for lack of efficacy and toxicity, and overall survival did not differ significantly between arms.",
  eortcOsUmgmt: "EORTC 1709/CCTG CE.8 was open-label, MGMT methylation was not a randomisation stratification factor, the Methods plan a wider confidence interval for this co-primary analysis than the 95% level printed in the Results, Table 1 contains an arithmetic discrepancy in standard-arm unmethylated count, and the interval crosses no effect.",
  eortcSubgroup: "EORTC 1709/CCTG CE.8 was open-label, MGMT promoter methylation was not a randomisation stratification factor, and the confidence interval crosses no effect.",
  eortcPfs: "EORTC 1709/CCTG CE.8 was open-label with investigator-assessed progression-free survival per RANO criteria and no multiplicity control for secondary endpoints.",
  eortcSafety: "EORTC 1709/CCTG CE.8 was open-label, so toxicity attribution and reporting could be influenced by treatment awareness; two patients randomised to marizomib who received standard therapy alone were analysed in the standard safety arm.",
  eortcGrade5: "EORTC 1709/CCTG CE.8 was open-label, and Table 2 reports four grade 5 adverse events in the standard arm whereas Results prose mentions one death from febrile neutropenia.",
  contactOs: "CONTACT-01 was open-label, reports minimum rather than median follow-up, and the overall survival confidence interval crosses no effect.",
  contactSubgroup: "CONTACT-01 did not improve overall survival, its primary endpoint. Its subgroup overall survival analyses by sex and archival PD-L1 status were exploratory, unstratified, unpowered and subject to baseline imbalances and heterogeneous PD-L1 assays.",
  contactPfs: "CONTACT-01 was open-label with investigator-assessed progression-free survival and objective response, no formal multiplicity-controlled test after negative overall survival, and no time-origin definition for progression-free survival in the main text.",
  contactSafety: "CONTACT-01 was open-label with longer median treatment exposure in the atezolizumab plus cabozantinib arm than in the docetaxel arm, and treatment-related grade 3 or 4 counts appear in the Abstract and online Data Supplement rather than main Results prose.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const isPrognostic = (r: PoolRow): boolean =>
  (r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic") && !r.subgroup;

const additions: SliceAdditions = {
  "urothelial-treatment": {
    cohorts: [
      {
        id: "p540-ev301-itt",
        description: "EV-301 randomised patients with previously treated locally advanced or metastatic urothelial carcinoma after PD-1/PD-L1 inhibitor and platinum chemotherapy (enfortumab vedotin n = 301, chemotherapy n = 307).",
        n: 608,
        trial: "ev-301",
        envelope: {
          ecogMax: 1,
          enrolled: { medianAge: 68 },
          sources: [
            {
              label: "EV-301 HRQoL Results (PMC12011061)",
              url: ev301Url,
              text: "Of 608 randomized patients (EV, n = 301; chemotherapy, n = 307), 79% in the EV arm and 76% in the chemotherapy arm were male. The median age in both groups was 68 yr (interquartile ranges: EV, 62–73 yr; chemotherapy, 62–74 yr).",
              checkedOn,
            },
            {
              label: "EV-301 HRQoL Discussion (PMC12011061)",
              url: ev301Url,
              text: "In addition, since enrolled patients had a baseline Eastern Cooperative Oncology Group performance status score of 0 or 1, the results may not apply to patients with poor performance status.",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p540-ev301-pro-responder",
        description: "EV-301 patients with baseline EORTC QLQ-C30 scores allowing clinically meaningful improvement (denominator varies by scale).",
        containedIn: "p540-ev301-itt",
        trial: "ev-301",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p540-peony-itt",
        description: "PEONY intention-to-treat population of women in the Asia-Pacific region with HER2-positive early or locally advanced breast cancer (pertuzumab n = 219, placebo n = 110).",
        n: 329,
        trial: "peony",
        envelope: {
          ageMin: 18,
          ecogMax: 1,
          lvefMin: 55,
          sources: [
            {
              label: "PEONY Methods (PMC10925021)",
              url: peonyUrl,
              text: "Patients were ≥18 years of age, had an Eastern Cooperative Oncology Group Performance Status of 0/1 and an LVEF of ≥55%, and were chemotherapy‑naive with a primary tumor size of >2 cm and histologically confirmed early-stage (T2–3, N0–1, M0) or locally advanced (T2–3, N2 or N3, M0; T4, any N, M0) HER2-positive breast cancer.",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p540-peony-surgery",
        description: "PEONY patients who underwent surgery after neoadjuvant therapy (DFS analysis population).",
        containedIn: "p540-peony-itt",
        trial: "peony",
      },
      {
        id: "p540-peony-tpcr",
        description: "PEONY patients achieving total pathologic complete response (tpCR, ypT0/is ypN0) at surgery.",
        containedIn: "p540-peony-surgery",
        trial: "peony",
      },
      {
        id: "p540-peony-residual",
        description: "PEONY patients with residual invasive disease at surgery after neoadjuvant therapy.",
        containedIn: "p540-peony-surgery",
        trial: "peony",
      },
      {
        id: "p540-peony-safety",
        description: "PEONY safety-evaluable population receiving at least one dose of study drug (pertuzumab n = 218, placebo n = 110).",
        n: 328,
        containedIn: "p540-peony-itt",
        trial: "peony",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      {
        id: "p540-eortc1709-itt",
        description: "EORTC 1709/CCTG CE.8 (MIRAGE) intention-to-treat population of adults with newly diagnosed glioblastoma (marizomib n = 375, standard TMZ/RT -> TMZ n = 374).",
        n: 749,
        trial: "eortc-1709-mirage",
        envelope: {
          ageMin: 18,
          organNotes: "Karnofsky performance status 70% or higher; stable or decreasing corticosteroids for at least 1 week; known IDH mutation excluded.",
          enrolled: { medianAge: 58 },
          sources: [
            {
              label: "EORTC 1709 Methods (PMC11376448)",
              url: eortcUrl,
              text: "Key eligibility criteria included newly diagnosed, histologically confirmed glioblastoma (WHO grade 4), age of 18 years or older and a KPS of 70% or higher.",
              checkedOn,
            },
            {
              label: "EORTC 1709 Table 1 (PMC11376448)",
              url: eortcUrl,
              text: "Median | 58.5 | 58.0 | 58.0",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p540-eortc1709-umgmt",
        description: "EORTC 1709/CCTG CE.8 (MIRAGE) ITT patients with MGMT promoter-unmethylated glioblastoma (co-primary subgroup, n = 440).",
        n: 440,
        containedIn: "p540-eortc1709-itt",
        trial: "eortc-1709-mirage",
      },
      {
        id: "p540-eortc1709-mmgmt",
        description: "EORTC 1709/CCTG CE.8 (MIRAGE) ITT patients with MGMT promoter-methylated glioblastoma (marizomib n = 122, standard n = 116).",
        n: 238,
        containedIn: "p540-eortc1709-itt",
        trial: "eortc-1709-mirage",
      },
      {
        id: "p540-eortc1709-safety",
        description: "EORTC 1709/CCTG CE.8 (MIRAGE) safety population by actual treatment received (marizomib n = 371, standard TMZ/RT -> TMZ n = 362).",
        n: 733,
        containedIn: "p540-eortc1709-itt",
        trial: "eortc-1709-mirage",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p540-contact01-itt",
        description: "CONTACT-01 intention-to-treat population of adults with metastatic NSCLC after progression on anti-PD-(L)1 immunotherapy and platinum chemotherapy (atezolizumab plus cabozantinib n = 186, docetaxel n = 180).",
        n: 366,
        trial: "contact-01",
        envelope: {
          ageMin: 18,
          ecogMax: 1,
          cns: "treated-stable-only",
          sources: [
            {
              label: "CONTACT-01 Methods (PMC11227305)",
              url: contactUrl,
              text: "CONTACT-01 (ClinicalTrials.gov identifier: NCT04471428) evaluated atezolizumab and cabozantinib versus docetaxel in patients age 18 years and older with metastatic NSCLC, measurable disease per RECIST 1.1, and an Eastern Cooperative Oncology Group performance status of 0 or 1. Patients with asymptomatic, treated CNS metastases were eligible.",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p540-contact01-safety",
        description: "CONTACT-01 safety-evaluable population receiving at least one dose of study treatment (atezolizumab plus cabozantinib n = 185, docetaxel n = 167).",
        n: 352,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
      {
        id: "p540-contact01-responders",
        description: "CONTACT-01 patients achieving a confirmed objective response per RECIST 1.1 (atezolizumab plus cabozantinib n = 22, docetaxel n = 24).",
        n: 46,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
      {
        id: "p540-contact01-female",
        description: "CONTACT-01 female subgroup (atezolizumab plus cabozantinib n = 52, docetaxel n = 53).",
        n: 105,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
      {
        id: "p540-contact01-male",
        description: "CONTACT-01 male subgroup (atezolizumab plus cabozantinib n = 134, docetaxel n = 127).",
        n: 261,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
      {
        id: "p540-contact01-pdl1-50plus",
        description: "CONTACT-01 subgroup with archival PD-L1 expression 50% or higher (atezolizumab plus cabozantinib n = 47, docetaxel n = 51).",
        n: 98,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
      {
        id: "p540-contact01-pdl1-1to49",
        description: "CONTACT-01 subgroup with archival PD-L1 expression 1% to 49% (atezolizumab plus cabozantinib n = 49, docetaxel n = 49).",
        n: 98,
        containedIn: "p540-contact01-itt",
        trial: "contact-01",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

export const pool540 = definePool<DesignKey, LimitKey>({
  pool: 540,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (isPrognostic(r)) return "prognosis";
      // The MGMT-unmethylated group in EORTC 1709 is a co-primary population, not a secondary subgroup.
      if (r.analysis !== "co-primary" && descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: (r) => {
      if (r.endpointType === "safety") return "rate-description";
      if (isPrognostic(r)) return "prognostic-association";
      if (r.subgroup?.formedAt === "after-randomization") return "observational-comparison";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
  readings: [
    // EV-301 (PMID 38418343) — 21 readings in urothelial-treatment
    ["38418343-w12-pain", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma (n = 608 randomised), enfortumab vedotin reduced EORTC QLQ-C30 pain scores at week 12 compared with chemotherapy (adjusted difference -5.7 points, 95% CI -10.8 to -0.7; P = 0.027)."],
    ["38418343-w12-appetite-loss", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma (n = 608 randomised), enfortumab vedotin worsened EORTC QLQ-C30 appetite loss scores at week 12 compared with chemotherapy (adjusted difference 7.3 points, 95% CI 0.9 to 13.7; P = 0.026)."],
    ["38418343-w12-ghs", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma, week 12 change from baseline in EORTC QLQ-C30 global health status did not differ significantly between enfortumab vedotin and chemotherapy (adjusted difference 2.2 points, 95% CI -1.5 to 5.8)."],
    ["38418343-w12-physical", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma, week 12 change from baseline in EORTC QLQ-C30 physical functioning did not differ significantly between enfortumab vedotin and chemotherapy (adjusted difference 3.3 points, 95% CI -0.7 to 7.3)."],
    ["38418343-w12-role", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma, week 12 change from baseline in EORTC QLQ-C30 role functioning did not differ significantly between enfortumab vedotin and chemotherapy (adjusted difference 4.6 points, 95% CI -0.9 to 10.0)."],
    ["38418343-w12-fatigue", "ev301", "quality-of-life", "ev301W12",
      "In EV-301 for previously treated advanced urothelial carcinoma (n = 608 randomised), week 12 change from baseline in EORTC QLQ-C30 fatigue did not differ between enfortumab vedotin and chemotherapy (adjusted difference -0.1 points, 95% CI -4.9 to 4.6)."],
    ["38418343-ci-ghs-or", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful EORTC QLQ-C30 global health status improvement was more frequent with enfortumab vedotin than with chemotherapy (76/257 vs 52/260; odds ratio 1.67, 95% CI 1.11 to 2.50)."],
    ["38418343-ci-ghs-prop", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful improvement in EORTC QLQ-C30 global health status occurred in 76 of 257 evaluable patients with enfortumab vedotin versus 52 of 260 with chemotherapy."],
    ["38418343-ci-pain-or", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful EORTC QLQ-C30 pain reduction was more frequent with enfortumab vedotin than with chemotherapy (98/190 vs 59/205; odds ratio 2.76, 95% CI 1.81 to 4.22)."],
    ["38418343-ci-pain-prop", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful improvement in EORTC QLQ-C30 pain occurred in 98 of 190 evaluable patients with enfortumab vedotin versus 59 of 205 with chemotherapy."],
    ["38418343-ci-physical-or", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful EORTC QLQ-C30 physical functioning improvement was more frequent with enfortumab vedotin than with chemotherapy (56/190 vs 32/199; odds ratio 2.22, 95% CI 1.35 to 3.64)."],
    ["38418343-ci-fatigue-or", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful EORTC QLQ-C30 fatigue improvement was more frequent with enfortumab vedotin than with chemotherapy (79/229 vs 40/239; odds ratio 2.62, 95% CI 1.69 to 4.06)."],
    ["38418343-ci-appetite-or", "ev301", "quality-of-life", "ev301Responder",
      "In EV-301 for previously treated advanced urothelial carcinoma, confirmed clinically meaningful improvement in EORTC QLQ-C30 appetite loss did not differ between enfortumab vedotin and chemotherapy (38/128 vs 43/138; OR 0.96, 95% CI 0.57 to 1.62)."],
    ["38418343-ttci-ghs-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), time to first confirmed clinically meaningful EORTC QLQ-C30 global health status improvement had a hazard ratio of 1.43 (95% CI 1.00 to 2.05; P = 0.048) for enfortumab vedotin versus chemotherapy."],
    ["38418343-ttci-pain-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), median time to first confirmed clinically meaningful EORTC QLQ-C30 pain improvement was 1.5 months with enfortumab vedotin versus 8.2 months with chemotherapy (HR 2.03, 95% CI 1.45 to 2.84; P < 0.001)."],
    ["38418343-ttci-fatigue-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), time to first confirmed clinically meaningful EORTC QLQ-C30 fatigue improvement had a hazard ratio of 1.98 (95% CI 1.35 to 2.91; P < 0.001) for enfortumab vedotin versus chemotherapy, where a ratio above one means earlier improvement."],
    ["38418343-ttcd-ghs-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), median time to first confirmed clinically meaningful EORTC QLQ-C30 global health status deterioration was 5.4 months with enfortumab vedotin versus 2.3 months with chemotherapy (HR 0.75, 95% CI 0.58 to 0.97; P = 0.027)."],
    ["38418343-ttcd-ghs-median", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (EV n = 301, chemotherapy n = 307), median time to first confirmed clinically meaningful EORTC QLQ-C30 global health status deterioration was 5.4 months with enfortumab vedotin versus 2.3 months with chemotherapy."],
    ["38418343-ttcd-appetite-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), first confirmed clinically meaningful deterioration in EORTC QLQ-C30 appetite loss occurred earlier with enfortumab vedotin than with chemotherapy (median 1.9 vs 4.4 months; HR 1.42, 95% CI 1.09 to 1.85; P = 0.009)."],
    ["38418343-ttcd-pain-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), time to first confirmed clinically meaningful EORTC QLQ-C30 pain deterioration did not differ significantly between enfortumab vedotin and chemotherapy (median 5.4 vs 2.4 months; HR 0.84, 95% CI 0.65 to 1.09; P = 0.19)."],
    ["38418343-ttdd-ghs-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), time to definitive deterioration in EORTC QLQ-C30 global health status did not differ significantly between enfortumab vedotin and chemotherapy (median 8.2 vs 5.4 months; HR 0.77, 95% CI 0.57 to 1.04; P = 0.086)."],
    ["38418343-ttdd-pain-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), median time to definitive deterioration in EORTC QLQ-C30 pain was 8.3 months with enfortumab vedotin versus 5.5 months with chemotherapy (HR 0.67, 95% CI 0.49 to 0.92; P = 0.013)."],
    ["38418343-eq5d-vas-ttdd-hr", "ev301", "quality-of-life", "ev301PostHoc",
      "In post hoc EV-301 analyses (n = 608), median time to definitive deterioration in EQ-5D-5L visual analogue scale score was 8.1 months with enfortumab vedotin versus 3.9 months with chemotherapy (HR 0.66, 95% CI 0.50 to 0.87; P = 0.003)."],

    // PEONY (PMID 38461323) — 26 readings in her2-residual
    ["38461323-efs-hr", "peony", "event-free-survival", "peonyDesc",
      "In the PEONY final analysis for HER2-positive early or locally advanced breast cancer (n = 329, 59 events, median follow-up 62.9 months), event-free survival was longer with neoadjuvant and adjuvant pertuzumab than with placebo (HR 0.53, 95% CI 0.32 to 0.89). This was a descriptive secondary endpoint."],
    ["38461323-efs-3y", "peony", "event-free-survival", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer (pertuzumab n = 219, placebo n = 110; median follow-up 62.9 months), 3-year event-free survival was 88.9% with pertuzumab versus 79.7% with placebo (difference 9.2 percentage points, 95% CI 0.29 to 18.1; P = 0.043)."],
    ["38461323-efs-5y", "peony", "event-free-survival", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer (pertuzumab n = 219, placebo n = 110; median follow-up 62.9 months), 5-year event-free survival was 84.8% with pertuzumab versus 73.7% with placebo (difference 11.1 percentage points, 95% CI 1.2 to 21.0; P = 0.027)."],
    ["38461323-t1-cns", "peony", "cns-recurrence", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer, central nervous system metastases as first event-free survival event occurred in 6 of 219 patients (2.7%) with pertuzumab versus 0 of 110 with placebo."],
    ["38461323-t1-distant-non-cns", "peony", "distant-metastasis", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer, distant metastasis without central nervous system metastases as first event occurred in 13 of 219 patients (5.9%) with pertuzumab versus 12 of 110 (10.9%) with placebo."],
    ["38461323-t1-locoregional-post", "peony", "locoregional-recurrence", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer, locoregional recurrence after surgery as first event occurred in 2 of 219 patients (0.9%) with pertuzumab versus 7 of 110 (6.4%) with placebo."],
    ["38461323-t1-contralateral", "peony", "contralateral-breast-cancer", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer, contralateral breast cancer as first event occurred in 4 of 219 patients (1.8%) with pertuzumab versus 1 of 110 (0.9%) with placebo."],
    ["38461323-t1-second-primary", "peony", "second-primary", "peonyDesc",
      "In PEONY for HER2-positive early or locally advanced breast cancer, second primary non-breast cancer as first event occurred in 2 of 219 patients (0.9%) with pertuzumab versus 3 of 110 (2.7%) with placebo."],
    ["38461323-dfs-hr", "peony", "disease-free-survival", "peonyDfs",
      "In the PEONY final analysis among patients who underwent surgery for HER2-positive early or locally advanced breast cancer (median follow-up 62.9 months), disease-free survival was longer with pertuzumab than with placebo (HR 0.52, 95% CI 0.30 to 0.88). This was a descriptive secondary endpoint."],
    ["38461323-dfs-3y", "peony", "disease-free-survival", "peonyDfs",
      "In PEONY among patients who underwent surgery (median follow-up 62.9 months), 3-year disease-free survival was 90.1% with pertuzumab versus 81.1% with placebo (difference 9.0 percentage points, 95% CI 0.30 to 17.7; P = 0.043)."],
    ["38461323-dfs-5y", "peony", "disease-free-survival", "peonyDfs",
      "In PEONY among patients who underwent surgery (median follow-up 62.9 months), 5-year disease-free survival was 86.0% with pertuzumab versus 75.0% with placebo (difference 11.0 percentage points, 95% CI 1.2 to 20.7; P = 0.028)."],
    ["38461323-os-hr", "peony", "overall-survival", "peonyOsHr",
      "In the PEONY final analysis for HER2-positive early or locally advanced breast cancer (n = 329, median follow-up 62.9 months), overall survival hazard ratio for pertuzumab versus placebo was 0.53 (95% CI 0.23 to 1.19), which includes no difference."],
    ["38461323-os-3y", "peony", "overall-survival", "peonyOsImprecise",
      "In PEONY (pertuzumab n = 219, placebo n = 110; median follow-up 62.9 months), 3-year overall survival was 97.0% with pertuzumab versus 91.0% with placebo (difference 6.0 percentage points; P = 0.0529). The paper prints a 95% CI of 0.08 to 12.1, which does not fit that P value and may be missing a minus sign, so this difference is not established."],
    ["38461323-os-5y", "peony", "overall-survival", "peonyOsImprecise",
      "In PEONY (pertuzumab n = 219, placebo n = 110; median follow-up 62.9 months), 5-year overall survival was 93.9% with pertuzumab versus 90.0% with placebo (difference 3.9 percentage points; P = 0.262). The paper prints a 95% CI of 2.9 to 10.7, which does not fit that P value and may be missing a minus sign, so this difference is not established."],
    ["38461323-dfs-tpcr-combined-5y", "peonyPooled", "disease-free-survival", "peonyPrognostic",
      "In PEONY with both treatment arms combined (median follow-up 62.9 months), 5-year disease-free survival was 92.4% (95% CI 87.3 to 97.5) in patients achieving total pathologic complete response versus 76.9% (95% CI 71.0 to 82.8) in those without."],
    ["38461323-dfs-tpcr-arm-5y", "peonyTpcr", "disease-free-survival", "peonyPostRand",
      "In post hoc PEONY analyses among patients achieving total pathologic complete response (median follow-up 62.9 months), 5-year disease-free survival was 91.5% (95% CI 85.4 to 97.5) with pertuzumab versus 95.7% (95% CI 87.3 to 100) with placebo. These groups formed after randomisation, so this is not a randomised comparison."],
    ["38461323-dfs-residual-arm-5y", "peonyResidual", "disease-free-survival", "peonyPostRand",
      "In post hoc PEONY analyses among patients with residual invasive disease after neoadjuvant therapy (median follow-up 62.9 months), 5-year disease-free survival was 82.1% (95% CI 75.2 to 89.1) with pertuzumab versus 68.8% (95% CI 58.5 to 79.2) with placebo. These groups formed after randomisation, so this is not a randomised comparison."],
    ["38461323-efs-pik3ca", "peonyPooled", "event-free-survival", "peonyPrognostic",
      "In PEONY pooled biomarker analyses (median follow-up 62.9 months), patients without a PIK3CA mutation had longer event-free survival than those with a PIK3CA mutation detected (HR 0.45, 95% CI 0.27 to 0.75)."],
    ["38461323-dfs-pik3ca", "peonyPooled", "disease-free-survival", "peonyPrognostic",
      "In PEONY pooled biomarker analyses (median follow-up 62.9 months), patients without a PIK3CA mutation had longer disease-free survival than those with a PIK3CA mutation detected (HR 0.48, 95% CI 0.28 to 0.81)."],
    ["38461323-efs-her2-ihc", "peonyPooled", "event-free-survival", "peonyPrognostic",
      "In PEONY pooled biomarker analyses (n = 329, median follow-up 62.9 months), the event-free survival hazard ratio for HER2 IHC 3+ versus HER2 IHC 1+/2+ was 0.70 (95% CI 0.41 to 1.20), which includes no difference."],
    ["38461323-ae-grade3plus", "peony", "adverse-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, grade 3 or higher adverse events occurred in 154 of 218 patients (70.6%) with pertuzumab versus 75 of 110 (68.2%) with placebo."],
    ["38461323-ae-serious", "peony", "adverse-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, serious adverse events occurred in 37 of 218 patients (17.0%) with pertuzumab versus 15 of 110 (13.6%) with placebo."],
    ["38461323-ae-grade5", "peony", "adverse-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, grade 5 adverse events occurred in 2 of 218 patients (0.9%) with pertuzumab versus 2 of 110 (1.8%) with placebo."],
    ["38461323-ae-withdrawal", "peony", "treatment-discontinuation", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, adverse events leading to treatment withdrawal occurred in 2 of 218 patients (0.9%) with pertuzumab versus 0 of 110 with placebo."],
    ["38461323-ae-lvef", "peony", "cardiac-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, significant left ventricular ejection fraction decline events occurred in 2 of 218 patients (0.9%) with pertuzumab versus 2 of 110 (1.8%) with placebo."],
    ["38461323-ae-primary-cardiac", "peony", "cardiac-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, primary cardiac events occurred in 0 of 218 patients with pertuzumab and 0 of 110 with placebo."],
    ["38461323-ae-diarrhea", "peony", "adverse-event", "peonySafety",
      "In the PEONY safety population for HER2-positive early breast cancer, any-grade diarrhoea occurred in 89 of 218 patients (40.8%) with pertuzumab versus 19 of 110 (17.3%) with placebo."],

    // EORTC 1709 / CCTG CE.8 MIRAGE (PMID 38502052) — 19 readings in glioblastoma-mgmt
    ["38502052-os-itt-hr", "eortcItt", "overall-survival", "eortcOsItt",
      "In EORTC 1709 for newly diagnosed glioblastoma (n = 749, 538 deaths), adding marizomib to standard radiotherapy and temozolomide did not improve overall survival (stratified HR 1.04, printed 95% CI 0.86 to 1.27; P = 0.64)."],
    ["38502052-os-itt-median", "eortcItt", "overall-survival", "eortcOsMedian",
      "In EORTC 1709 for newly diagnosed glioblastoma (n = 749, 538 deaths), median overall survival was 16.5 months (95% CI 15.4 to 17.6; n = 375) with marizomib plus standard therapy versus 17 months (95% CI 15.9 to 18.6; n = 374) with standard therapy alone."],
    ["38502052-os-itt-12m", "eortcItt", "overall-survival", "eortcOsMedian",
      "In EORTC 1709 for newly diagnosed glioblastoma (n = 749), 12-month overall survival was 71.1% (95% CI 66.1 to 75.5; n = 375) with marizomib plus standard therapy versus 71.9% (95% CI 66.9 to 76.2; n = 374) with standard therapy alone."],
    ["38502052-os-umgmt-hr", "eortcUmgmt", "overall-survival", "eortcOsUmgmt",
      "In the EORTC 1709 co-primary MGMT promoter-unmethylated glioblastoma subgroup (n = 440), adding marizomib to standard chemoradiation did not improve overall survival (stratified HR 1.13, printed 95% CI 0.88 to 1.44; P = 0.27)."],
    ["38502052-os-umgmt-median", "eortcUmgmt", "overall-survival", "eortcSubgroup",
      "In the EORTC 1709 co-primary MGMT promoter-unmethylated glioblastoma subgroup (n = 440), median overall survival was 15.1 months (95% CI 13.4 to 15.7) with marizomib plus standard therapy versus 14.5 months (95% CI 13.5 to 15.7) with standard therapy alone."],
    ["38502052-os-mmgmt-hr", "eortcMmgmt", "overall-survival", "eortcSubgroup",
      "In the EORTC 1709 MGMT promoter-methylated glioblastoma subgroup (n = 238), overall survival did not differ significantly between marizomib plus standard therapy and standard therapy alone (stratified HR 0.86, 95% CI 0.60 to 1.24; P = 0.41)."],
    ["38502052-os-mmgmt-median", "eortcMmgmt", "overall-survival", "eortcSubgroup",
      "In the EORTC 1709 MGMT promoter-methylated glioblastoma subgroup (n = 238), median overall survival was 29.4 months (95% CI 20.7 to 32.1; n = 122) with marizomib plus standard therapy versus 25.5 months (95% CI 21.1 to 31.3; n = 116) with standard therapy alone."],
    ["38502052-pfs-itt-hr", "eortcItt", "progression-free-survival", "eortcPfs",
      "In EORTC 1709 for newly diagnosed glioblastoma (n = 749), adding marizomib to standard radiotherapy and temozolomide did not improve progression-free survival (stratified HR 0.97, 95% CI 0.82 to 1.13; P = 0.67)."],
    ["38502052-pfs-itt-median", "eortcItt", "progression-free-survival", "eortcPfs",
      "In EORTC 1709 for newly diagnosed glioblastoma (n = 749), median progression-free survival was 6.3 months (95% CI 5.9 to 7.7; n = 375) with marizomib plus standard therapy versus 6.0 months (95% CI 5.2 to 6.4; n = 374) with standard therapy alone."],
    ["38502052-pfs-umgmt-hr", "eortcUmgmt", "progression-free-survival", "eortcSubgroup",
      "In the EORTC 1709 MGMT promoter-unmethylated glioblastoma subgroup (n = 440), progression-free survival did not differ significantly between marizomib plus standard therapy and standard therapy alone (median 5.9 vs 5.1 months; stratified HR 0.96, 95% CI 0.78 to 1.16; P = 0.64)."],
    ["38502052-pfs-mmgmt-hr", "eortcMmgmt", "progression-free-survival", "eortcSubgroup",
      "In the EORTC 1709 MGMT promoter-methylated glioblastoma subgroup (n = 238), progression-free survival did not differ significantly between marizomib plus standard therapy and standard therapy alone (median 10.4 vs 10.0 months; stratified HR 0.96, 95% CI 0.71 to 1.29; P = 0.79)."],
    ["38502052-ae-grade34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 adverse events occurred in 250 of 371 patients (67.4%) receiving marizomib plus standard therapy versus 174 of 362 (48.1%) receiving standard therapy alone."],
    ["38502052-ae-grade5", "eortcItt", "adverse-event", "eortcGrade5",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 5 adverse events occurred in 8 of 371 patients (2.2%) receiving marizomib plus standard therapy versus 4 of 362 (1.1%) receiving standard therapy alone."],
    ["38502052-ae-nervous-g34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 nervous system disorders occurred in 124 of 371 patients (33.4%) with marizomib plus standard therapy versus 73 of 362 (20.2%) with standard therapy alone."],
    ["38502052-ae-psychiatric-g34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 psychiatric disorders occurred in 53 of 371 patients (14.3%) with marizomib plus standard therapy versus 10 of 362 (2.8%) with standard therapy alone."],
    ["38502052-ae-hallucination-g34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 hallucination occurred in 25 of 371 patients (6.7%) with marizomib plus standard therapy versus 1 of 362 (0.3%) with standard therapy alone."],
    ["38502052-ae-ataxia-g34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 ataxia occurred in 19 of 371 patients (5.1%) with marizomib plus standard therapy versus 1 of 362 (0.3%) with standard therapy alone."],
    ["38502052-ae-withdrawal-g34", "eortcItt", "treatment-discontinuation", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, grade 3 or 4 adverse events led to dose withdrawal in 36% of patients in the marizomib arm versus 12% in the standard therapy arm."],
    ["38502052-ae-related-g34", "eortcItt", "adverse-event", "eortcSafety",
      "In the EORTC 1709 safety population for newly diagnosed glioblastoma, treatment-related grade 3 or 4 adverse events occurred in 55% of patients in the marizomib arm versus 27% in the standard therapy arm."],

    // CONTACT-01 (PMID 38552197) — 28 readings in metastatic-nsclc (38552197-dor-median left unbound)
    ["38552197-os-itt-hr", "contactItt", "overall-survival", "contactOs",
      "In CONTACT-01 for metastatic NSCLC after checkpoint inhibitor and platinum therapy (n = 366, minimum follow-up 10.9 months), atezolizumab plus cabozantinib did not improve overall survival versus docetaxel (stratified HR 0.88, 95% CI 0.68 to 1.16; P = 0.3668)."],
    ["38552197-os-itt-median", "contactItt", "overall-survival", "contactOs",
      "In CONTACT-01 for metastatic NSCLC after checkpoint inhibitor and platinum therapy (n = 366, minimum follow-up 10.9 months), median overall survival was 10.7 months (95% CI 8.8 to 12.3; n = 186) with atezolizumab plus cabozantinib versus 10.5 months (95% CI 8.6 to 13.0; n = 180) with docetaxel."],
    ["38552197-os-itt-1y", "contactItt", "overall-survival", "contactOs",
      "In CONTACT-01 for metastatic NSCLC (n = 366, minimum follow-up 10.9 months), 1-year overall survival was 43.3% (95% CI 36.0 to 50.6; n = 186) with atezolizumab plus cabozantinib versus 44.1% (95% CI 36.2 to 52.1; n = 180) with docetaxel."],
    ["38552197-os-female-hr", "contactItt", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for women with previously treated metastatic NSCLC, the unstratified overall survival hazard ratio for atezolizumab plus cabozantinib versus docetaxel was 1.70 (95% CI 0.98 to 2.96), which includes no difference."],
    ["38552197-os-male-hr", "contactItt", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for men with previously treated metastatic NSCLC, the unstratified overall survival hazard ratio for atezolizumab plus cabozantinib versus docetaxel was 0.72 (95% CI 0.53 to 0.98). The trial missed its primary endpoint, so this does not show that the combination helps men."],
    ["38552197-os-pdl1-50plus-hr", "contactPdl1High", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for metastatic NSCLC with archival PD-L1 50% or higher, the unstratified overall survival hazard ratio for atezolizumab plus cabozantinib versus docetaxel was 1.25 (95% CI 0.73 to 2.15), which includes no difference."],
    ["38552197-os-pdl1-1to49-hr", "contactPdl1Mid", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for metastatic NSCLC with archival PD-L1 1% to 49%, the unstratified overall survival hazard ratio for atezolizumab plus cabozantinib versus docetaxel was 0.66 (95% CI 0.40 to 1.11), which includes no difference."],
    ["38552197-os-female-median", "contactItt", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for women with previously treated metastatic NSCLC, median overall survival was 9.8 months with atezolizumab plus cabozantinib (n = 52) versus not reached with docetaxel (n = 53)."],
    ["38552197-os-male-median", "contactItt", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for men with previously treated metastatic NSCLC, median overall survival was 10.8 months with atezolizumab plus cabozantinib (n = 134) versus 9.5 months with docetaxel (n = 127). The trial missed its primary endpoint of overall survival."],
    ["38552197-os-pdl1-50plus-median", "contactPdl1High", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for metastatic NSCLC with archival PD-L1 50% or higher, median overall survival was 11.9 months with atezolizumab plus cabozantinib (n = 47) versus 13.4 months with docetaxel (n = 51)."],
    ["38552197-os-pdl1-1to49-median", "contactPdl1Mid", "overall-survival", "contactSubgroup",
      "In exploratory CONTACT-01 analyses for metastatic NSCLC with archival PD-L1 1% to 49%, median overall survival was 11.6 months with atezolizumab plus cabozantinib (n = 49) versus 11.0 months with docetaxel (n = 49)."],
    ["38552197-pfs-itt-hr", "contactItt", "progression-free-survival", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC (n = 366, minimum follow-up 10.9 months), investigator-assessed progression-free survival favoured atezolizumab plus cabozantinib over docetaxel (HR 0.74, 95% CI 0.59 to 0.92). Overall survival, the primary endpoint, was not improved, so this was not formally tested."],
    ["38552197-pfs-itt-median", "contactItt", "progression-free-survival", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC (n = 366), median investigator-assessed progression-free survival was 4.6 months (95% CI 4.1 to 5.6; n = 186) with atezolizumab plus cabozantinib versus 4.0 months (95% CI 3.1 to 4.4; n = 180) with docetaxel. The trial missed its primary endpoint, overall survival."],
    ["38552197-pfs-itt-6m", "contactItt", "progression-free-survival", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC (n = 366), 6-month progression-free survival was 39.5% (95% CI 32.4 to 46.6; n = 186) with atezolizumab plus cabozantinib versus 23.7% (95% CI 17.0 to 30.3; n = 180) with docetaxel. The trial missed its primary endpoint, overall survival."],
    ["38552197-pfs-itt-1y", "contactItt", "progression-free-survival", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC (n = 366), 1-year progression-free survival was 14.7% (95% CI 9.4 to 20.0; n = 186) with atezolizumab plus cabozantinib versus 8.4% (95% CI 4.0 to 12.8; n = 180) with docetaxel. The trial missed its primary endpoint, overall survival."],
    ["38552197-orr", "contactItt", "objective-response", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC, confirmed objective response rate was 22 of 186 patients (11.8%, 95% CI 7.6 to 17.4) with atezolizumab plus cabozantinib versus 24 of 180 (13.3%, 95% CI 8.7 to 19.2) with docetaxel."],
    ["38552197-cr", "contactItt", "complete-response", "contactPfs",
      "In CONTACT-01 for previously treated metastatic NSCLC, complete response occurred in 0 of 186 patients with atezolizumab plus cabozantinib and 0 of 180 with docetaxel."],
    ["38552197-ae-any-grade34", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, any-cause grade 3 or 4 adverse events occurred in 89 of 185 patients (48.1%) with atezolizumab plus cabozantinib versus 76 of 167 (45.5%) with docetaxel."],
    ["38552197-ae-tr-grade34", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, treatment-related grade 3 or 4 adverse events occurred in 73 of 185 patients (39.5%) with atezolizumab plus cabozantinib versus 58 of 167 (34.7%) with docetaxel."],
    ["38552197-ae-serious", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, serious adverse events occurred in 71 of 185 patients (38.4%) with atezolizumab plus cabozantinib versus 58 of 167 (34.7%) with docetaxel."],
    ["38552197-ae-grade5", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, any-cause grade 5 adverse events occurred in 14 of 185 patients (7.6%) with atezolizumab plus cabozantinib versus 10 of 167 (6.0%) with docetaxel."],
    ["38552197-ae-tr-grade5", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, treatment-related grade 5 adverse events occurred in 4 of 185 patients (2.2%) with atezolizumab plus cabozantinib versus 1 of 167 (0.6%) with docetaxel."],
    ["38552197-ae-discontinuation", "contactItt", "treatment-discontinuation", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, adverse events leading to study drug discontinuation occurred in 32 of 185 patients (17.3%) with atezolizumab plus cabozantinib versus 24 of 167 (14.4%) with docetaxel."],
    ["38552197-ae-diarrhea-tr", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, any-grade treatment-related diarrhoea occurred in 75 of 185 patients (40.5%) with atezolizumab plus cabozantinib versus 32 of 167 (19.2%) with docetaxel."],
    ["38552197-ae-ppe-tr", "contactItt", "adverse-event", "contactSafety",
      "In the CONTACT-01 safety population for metastatic NSCLC, any-grade treatment-related palmar-plantar erythrodysesthesia syndrome occurred in 40 of 185 patients (21.6%) with atezolizumab plus cabozantinib versus 2 of 167 (1.2%) with docetaxel."],
  ],
});
