import type { EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";
import batch from "../paper-results-fulltext-pool544-trials-2026-12-19.json";

const nullStratumApplicability = {
  subgroup: "This exploratory stratification-factor subgroup was not powered to show benefit on its own.",
  analysis: "This exploratory analysis cannot establish that the treatment effect differs between groups.",
};
function nullStratum(result: string, group: string): EvidenceLine {
  return {
    result,
    direction: "disputes",
    inference: "randomized-subgroup",
    applicability: nullStratumApplicability,
    overlapNote: `${group}. These patients also contribute to the trial comparison. The interval includes no difference.`,
  };
}

const checkedOn = "2026-12-19";

const rhdLsUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC7616389/";
const rhdSnUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC7616360/";
const crtUrl = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11227300/";

const prostateLocal: Situation = { cancer: "prostate" };
const esccLocal: Situation = {
  cancer: "esophageal",
  resectability: ["locally-advanced"],
  oesophagealHistology: ["squamous"],
};
const hrposLater: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
};

const postopRt: InterventionItem = { kind: "radiotherapy", id: "postoperative-radiotherapy" };
const longAdt: InterventionItem = { kind: "strategy", id: "long-course-adt-24-months" };
const shortAdt: InterventionItem = { kind: "strategy", id: "short-course-adt-6-months" };

const defImrt: InterventionItem = { kind: "radiotherapy", id: "definitive-imrt-50gy" };
const capeInt: InterventionItem[] = ["capecitabine", defImrt];
const xeloxInt: InterventionItem[] = ["capecitabine", "oxaliplatin", defImrt];
const pfInt: InterventionItem[] = ["fluorouracil", "cisplatin", defImrt];

const sgInt: InterventionItem[] = ["sacituzumab-govitecan"];
const tpcComp: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-single-agent-chemotherapy" }];

const designs: Record<string, PoolDesign> = {
  rhdLongShort: {
    slice: "prostate-localised",
    population: prostateLocal,
    intervention: [postopRt, longAdt],
    comparator: [postopRt, shortAdt],
    comparatorKind: "active",
    regimen: "24 months versus 6 months of androgen deprivation therapy added to postoperative radiotherapy",
  },
  rhdShortNone: {
    slice: "prostate-localised",
    population: prostateLocal,
    intervention: [postopRt, shortAdt],
    comparator: [postopRt],
    comparatorKind: "active",
    regimen: "6 months of androgen deprivation therapy added to postoperative radiotherapy versus postoperative radiotherapy alone",
  },
  crtCapePf: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [...capeInt],
    comparator: [...pfInt],
    comparatorKind: "active",
    regimen: "capecitabine versus fluorouracil plus cisplatin with concurrent definitive IMRT",
  },
  crtXeloxPf: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [...xeloxInt],
    comparator: [...pfInt],
    comparatorKind: "active",
    regimen: "XELOX (capecitabine plus oxaliplatin) versus fluorouracil plus cisplatin with concurrent definitive IMRT",
  },
  crtCapeXelox: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [...capeInt],
    comparator: [...xeloxInt],
    comparatorKind: "active",
    regimen: "capecitabine versus XELOX (capecitabine plus oxaliplatin) with concurrent definitive IMRT",
  },
  crtThreeArm: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [...capeInt, "oxaliplatin"],
    comparator: [...pfInt],
    comparatorKind: "active",
    regimen: "capecitabine, XELOX, and fluorouracil plus cisplatin with concurrent definitive IMRT",
  },
  crtConsol: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [{ kind: "strategy", id: "consolidation-chemotherapy-after-dcrt" }],
    comparator: [{ kind: "strategy", id: "no-consolidation-chemotherapy-after-dcrt" }],
    comparatorKind: "observation",
    regimen: "two cycles of consolidation chemotherapy versus no consolidation chemotherapy after definitive chemoradiotherapy",
  },
  crtConsolCape: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: ["capecitabine", { kind: "strategy", id: "consolidation-chemotherapy-after-dcrt" }],
    comparator: ["capecitabine", { kind: "strategy", id: "no-consolidation-chemotherapy-after-dcrt" }],
    comparatorKind: "observation",
    regimen: "consolidation versus nonconsolidation capecitabine after definitive capecitabine chemoradiotherapy",
  },
  crtConsolXelox: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: ["capecitabine", "oxaliplatin", { kind: "strategy", id: "consolidation-chemotherapy-after-dcrt" }],
    comparator: ["capecitabine", "oxaliplatin", { kind: "strategy", id: "no-consolidation-chemotherapy-after-dcrt" }],
    comparatorKind: "observation",
    regimen: "consolidation versus nonconsolidation XELOX after definitive XELOX chemoradiotherapy",
  },
  crtConsolPf: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: ["fluorouracil", "cisplatin", { kind: "strategy", id: "consolidation-chemotherapy-after-dcrt" }],
    comparator: ["fluorouracil", "cisplatin", { kind: "strategy", id: "no-consolidation-chemotherapy-after-dcrt" }],
    comparatorKind: "observation",
    regimen: "consolidation versus nonconsolidation PF after definitive PF chemoradiotherapy",
  },
  crtCcrProg: {
    slice: "oesophageal-treatment",
    population: esccLocal,
    intervention: [{ kind: "observation", id: "week-16-clinical-complete-response" }],
    comparator: [{ kind: "observation", id: "no-week-16-clinical-complete-response" }],
    comparatorKind: "observation",
    regimen: "overall survival comparing patients achieving versus not achieving week-16 clinical complete response across CRTCOESC arms",
  },
  tropics02: {
    slice: "metastatic-hrpos",
    population: hrposLater,
    intervention: [...sgInt],
    comparator: [...tpcComp],
    comparatorKind: "active",
    regimen: "sacituzumab govitecan versus treatment of physician's choice chemotherapy",
  },
};

const limits = {
  rhdLsPrimary: "RADICALS-HD was open-label with local conventional imaging rather than central review or PSMA PET, primary outcome was amended from disease-specific survival to metastasis-free survival without viewing comparative data, most patients received prostate-bed-only radiotherapy, and Table 2 prints a column header typo for long-course arm size.",
  rhdLsOs: "RADICALS-HD was open-label, underpowered for overall survival because prostate cancer deaths were uncommon, Table 2 prints a column header typo for long-course arm size, and the confidence interval crosses no effect.",
  rhdLsSecondary: "RADICALS-HD was open-label with local conventional imaging without central review, secondary endpoints were not adjusted for multiplicity, and Table 2 prints a column header typo for long-course arm size.",
  rhdLsNonPh: "RADICALS-HD was open-label with local conventional imaging, secondary endpoints were unadjusted for multiplicity, and clinical progression-free survival showed clear non-proportional hazards, so restricted mean survival time is the preferred summary.",
  rhdLsSafety: "RADICALS-HD was open-label, routine toxicity scales captured five prespecified clinician-reported domains plus serious adverse events rather than full patient-reported hormone-therapy harms, and testosterone recovery was not measured.",
  rhdLsSubgroup: "RADICALS-HD exploratory subgroup analyses by randomisation stratification factors were unadjusted for multiple testing and cannot establish differential benefit across strata.",
  rhdLsInteraction: "RADICALS-HD subgroup interaction tests had limited power, and full subgroup forest plots for pre-radiotherapy PSA and Charlson Comorbidity Index appear only as images.",
  rhdSnPrimary: "RADICALS-HD was open-label with local conventional imaging rather than central review or PSMA PET, most patients received prostate-bed-only radiotherapy, this cohort had lower baseline risk than the long-versus-short comparison, and the confidence interval crosses no effect.",
  rhdSnOs: "RADICALS-HD was open-label, underpowered for overall survival and prostate cancer death because events were uncommon, and the confidence interval crosses no effect.",
  rhdSnSecondary: "RADICALS-HD was open-label with local conventional imaging without central review, and secondary endpoints were not adjusted for multiplicity.",
  rhdSnNonPh: "RADICALS-HD was open-label with local conventional imaging, and secondary endpoints were not adjusted for multiplicity. There was some evidence that the effect on clinical progression-free survival changed over time, so one hazard ratio does not describe it fully.",
  rhdSnSafety: "RADICALS-HD was open-label, routine toxicity scales captured five prespecified clinician-reported domains plus serious adverse events, and Table 3 footnote notes small numbers of participants with missing toxicity data despite full randomised denominators in the text.",
  rhdSnSubgroup: "RADICALS-HD exploratory subgroup analyses by randomisation stratification factors were unadjusted for multiple testing and confidence intervals cross no effect.",
  rhdSnInteraction: "RADICALS-HD subgroup interaction tests had limited power, particularly for higher comorbidity scores, and full subgroup forest plots appear only as images.",
  crtPrimary: "CRTCOESC was open-label, powered only to detect a large superiority gain in overall survival rather than non-inferiority, observed control survival exceeded assumptions, and the confidence interval crosses no effect. The sample was small and all patients were treated in China, so the result may not apply elsewhere.",
  crtSecondary: "CRTCOESC was open-label, secondary progression-free survival and clinical complete response endpoints had no multiplicity control, and staging used CT rather than PET-CT.",
  crtSafety: "CRTCOESC was open-label, adverse-event P values were nominal without multiplicity adjustment, and phase-specific tables in the online Data Supplement are not archived in PubMed Central.",
  crtConsol: "CRTCOESC consolidation versus nonconsolidation comparisons were prespecified as exploratory endpoints with nominal P values unadjusted for multiplicity and a modest sample size.",
  crtConsolArm: "Within-arm consolidation versus nonconsolidation comparisons in CRTCOESC were small exploratory subgroup analyses with nominal P values unadjusted for multiplicity.",
  crtPrognostic: "Week-16 clinical complete response is a post-randomisation outcome measured across pooled CRTCOESC arms, so this survival comparison is prognostic rather than a randomised treatment effect. Survival is counted from randomisation, so responders had to live long enough to reach the week-16 assessment, which favours them.",
  t02Ttwd: "TROPiCS-02 was open-label, all patient-reported outcome analyses were exploratory without multiplicity adjustment, differential missingness excluded more chemotherapy patients than sacituzumab govitecan patients, assessments stopped after treatment discontinuation, death was counted as an event, and median follow-up is not printed in this report.",
  t02Ls: "TROPiCS-02 was open-label, longitudinal mixed-model analyses were exploratory without multiplicity adjustment, differential missingness excluded more chemotherapy patients who had worse clinical outcomes, and assessments stopped after treatment discontinuation.",
  t02Sens: "TROPiCS-02 death-censored sensitivity analyses from Supplementary Table S2 were exploratory without multiplicity adjustment and remain subject to open-label assessment and differential missingness.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const isPrognostic = (r: PoolRow): boolean =>
  (r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic") && !r.subgroup;

const additions: SliceAdditions = {
  "prostate-localised": {
    cohorts: [
      {
        id: "p544-rhd-ls-itt",
        description: "RADICALS-HD short-versus-long comparison intention-to-treat population: men scheduled for adjuvant or early salvage postoperative radiotherapy after radical prostatectomy randomly assigned to 6 months (n = 761) or 24 months (n = 762) of androgen deprivation therapy.",
        n: 1523,
        trial: "radicals-hd",
        envelope: {
          enrolled: { medianAge: 65 },
          organNotes: "Post-radical prostatectomy with PSA <5 ng/mL, no metastatic disease, no previous pelvic radiotherapy, and no age restrictions.",
          sources: [
            {
              label: "RADICALS-HD short-vs-long Methods and Results (PMC7616389)",
              url: rhdLsUrl,
              text: "The exclusion criteria were previous pelvic radiotherapy, preoperative ADT for longer than 8 months, any ADT within 6 months before surgery, PSA greater than 5 ng/mL, or metastatic disease, other active malignancy likely to interfere with protocol treatment or follow-up, or any postoperative hormone therapy. There were no age restrictions. … The median age of participants was 65 years (IQR 60–69)",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p544-rhd-ls-safety",
        description: "RADICALS-HD short-versus-long comparison participants with Radiation Therapy Oncology Group toxicity data (short-course n = 753, long-course n = 757; 13 missing).",
        n: 1510,
        containedIn: "p544-rhd-ls-itt",
        trial: "radicals-hd",
      },
      {
        id: "p544-rhd-sn-itt",
        description: "RADICALS-HD none-versus-short comparison intention-to-treat population: men scheduled for adjuvant or early salvage postoperative radiotherapy after radical prostatectomy randomly assigned to no ADT (n = 737) or 6 months of ADT (n = 743).",
        n: 1480,
        trial: "radicals-hd",
        envelope: {
          enrolled: { medianAge: 66 },
          organNotes: "Post-radical prostatectomy with PSA <5 ng/mL, no metastatic disease, no previous pelvic radiotherapy, and no age restrictions.",
          sources: [
            {
              label: "RADICALS-HD none-vs-short Methods and Results (PMC7616360)",
              url: rhdSnUrl,
              text: "The exclusion criteria were previous pelvic radiotherapy, preoperative ADT for longer than 8 months, any ADT within 6 months before surgery, PSA greater than 5 ng/mL, metastatic disease, other active malignancy likely to interfere with protocol treatment or follow-up, or any postoperative hormone therapy. There were no age restrictions. … The median age of participants was 66 years (IQR 61–69)",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p544-rhd-sn-safety",
        description: "RADICALS-HD none-versus-short comparison safety population analysed by allocated group (no ADT n = 737, short-course ADT n = 743; Table 3 notes 6 and 9 missing toxicity records).",
        n: 1480,
        containedIn: "p544-rhd-sn-itt",
        trial: "radicals-hd",
      },
    ],
    bindings: [
      {
        result: "38763153-mfs-hr",
        population: prostateLocal,
        endpoint: "distant-disease-free-survival",
        intervention: [postopRt, longAdt],
        comparator: [postopRt, shortAdt],
        comparatorKind: "active",
        regimen: "24 months versus 6 months of androgen deprivation therapy added to postoperative radiotherapy",
      },
    ],
    claims: [
      {
        id: "38763153-mfs-hr-claim",
        kind: "effect",
        situation: prostateLocal,
        intervention: [postopRt, longAdt],
        comparator: [postopRt, shortAdt],
        regimen: "24 months versus 6 months of androgen deprivation therapy added to postoperative radiotherapy",
        outcome: { endpoint: "distant-disease-free-survival", timeOrigin: "randomization" },
        statement: "In the RADICALS-HD short-versus-long comparison after radical prostatectomy (n = 1523, median follow-up 8.9 years, 313 events), adding 24 months versus 6 months of androgen deprivation therapy to postoperative radiotherapy improved metastasis-free survival (stratified HR 0.773, 95% CI 0.612 to 0.975; P = 0.029).",
        evidence: [
          { result: "38763153-mfs-hr", direction: "supports", inference: "randomized-comparison" },
          nullStratum("38763153-sg-gleason-lt7", "Gleason score below 7"),
          nullStratum("38763153-sg-gleason-gt7", "Gleason score above 7"),
          nullStratum("38763153-sg-margins-absent", "Negative surgical margins"),
          nullStratum("38763153-sg-rt-66gy", "Planned radiotherapy schedule of 66 Gy in 33 fractions"),
          nullStratum("38763153-sg-rt-other", "Other planned radiotherapy schedule"),
          nullStratum("38763153-sg-timing-salvage", "Early salvage radiotherapy timing"),
          nullStratum("38763153-sg-adt-bicalutamide", "Planned bicalutamide androgen deprivation therapy"),
        ],
      },
    ],
    defeaters: [
      {
        id: "38763153-mfs-hr-claim-limit",
        kind: "undercutting",
        target: { claim: "38763153-mfs-hr-claim" },
        basis: { result: "38763153-mfs-hr" },
        status: "residual",
        statement: limits.rhdLsPrimary,
      },
    ],
  },
  "oesophageal-treatment": {
    cohorts: [
      {
        id: "p544-crtcoesc-itt",
        description: "CRTCOESC intention-to-treat and safety population: adults with inoperable locally advanced oesophageal squamous cell carcinoma randomly assigned to definitive concurrent IMRT with capecitabine (n = 80), XELOX (n = 85), or PF (n = 81), and secondarily randomised to consolidation (n = 121) or nonconsolidation (n = 125) chemotherapy.",
        n: 246,
        trial: "crtcoesc",
        envelope: {
          ageMin: 18,
          ageMax: 75,
          ecogMax: 2,
          organNotes: "Pulmonary ventilation function >80% of predicted normal values and adequate haematologic function.",
          sources: [
            {
              label: "CRTCOESC Methods (PMC11227300)",
              url: crtUrl,
              text: "Eligible patients were between age 18 and 75 years and had pathologically confirmed ESCC with a clinical stage of cT1bN1-2M0 or T2-T4aN0-2M0 (7th edition of the American Joint Committee on Cancer Staging Manual). … Patients had an Eastern Cooperative Oncology Group performance status of 0-2, pulmonary ventilation function >80% of the predicted normal values, and adequate hematologic function.",
              checkedOn,
            },
          ],
        },
      },
      {
        id: "p544-crtcoesc-cape",
        description: "CRTCOESC capecitabine arm subgroup (n = 80: consolidation n = 38, nonconsolidation n = 42).",
        n: 80,
        containedIn: "p544-crtcoesc-itt",
        trial: "crtcoesc",
      },
      {
        id: "p544-crtcoesc-xelox",
        description: "CRTCOESC XELOX arm subgroup (n = 85: consolidation n = 44, nonconsolidation n = 41).",
        n: 85,
        containedIn: "p544-crtcoesc-itt",
        trial: "crtcoesc",
      },
      {
        id: "p544-crtcoesc-pf",
        description: "CRTCOESC PF arm subgroup (n = 81: consolidation n = 39, nonconsolidation n = 42).",
        n: 81,
        containedIn: "p544-crtcoesc-itt",
        trial: "crtcoesc",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p544-tropics02-qlq",
        description: "TROPiCS-02 EORTC QLQ-C30-evaluable population: ITT patients with evaluable baseline and at least one post-baseline assessment (sacituzumab govitecan n = 236, TPC n = 210; second interim cutoff 1 July 2022).",
        n: 446,
        containedIn: "mhrpos-tropics",
        trial: "tropics-02",
      },
      {
        id: "p544-tropics02-eq5d",
        description: "TROPiCS-02 EQ-5D-5L-evaluable population: ITT patients with evaluable baseline and at least one post-baseline assessment (sacituzumab govitecan n = 238, TPC n = 207; second interim cutoff 1 July 2022).",
        n: 445,
        containedIn: "mhrpos-tropics",
        trial: "tropics-02",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

export const pool544 = definePool<DesignKey, LimitKey>({
  pool: 544,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (isPrognostic(r)) return "prognosis";
      if (r.kind === "interaction-test") return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: (r) => {
      if (r.endpointType === "safety") return "rate-description";
      if (isPrognostic(r)) return "prognostic-association";
      if (r.subgroup || r.kind === "interaction-test") return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
  readings: [
    // =========================================================================
    // 1. RADICALS-HD Long vs Short ADT (PMID 38763153) — 30 readings (+ 38763153-mfs-hr in additions)
    //    (3 time-to-non-protocol-ADT rows and 1 adverse-event-table left unbound)
    // =========================================================================
    ["38763153-mfs-10y", "rhdLongShort", "distant-disease-free-survival", "rhdLsPrimary",
      "In the RADICALS-HD short-versus-long comparison (n = 1523, median follow-up 8.9 years), 10-year metastasis-free survival was 78.1% (95% CI 74.2 to 81.5; n = 762) with 24 months of androgen deprivation therapy versus 71.9% (95% CI 67.6 to 75.7; n = 761) with 6 months."],
    ["38763153-mfs-rmst", "rhdLongShort", "distant-disease-free-survival", "rhdLsPrimary",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), 10-year restricted mean metastasis-free survival time was 9.12 years (95% CI 8.97 to 9.27; n = 762) with 24 months of androgen deprivation therapy versus 8.87 years (95% CI 8.70 to 9.03; n = 761) with 6 months."],
    ["38763153-os-hr", "rhdLongShort", "overall-survival", "rhdLsOs",
      "In the RADICALS-HD short-versus-long comparison (n = 1523, 211 deaths, median follow-up 8.9 years), overall survival did not differ significantly between 24 months and 6 months of androgen deprivation therapy (100 vs 111 events; stratified HR 0.880, 95% CI 0.663 to 1.169; P = 0.38)."],
    ["38763153-os-10y", "rhdLongShort", "overall-survival", "rhdLsOs",
      "In the RADICALS-HD short-versus-long comparison (n = 1523, 211 deaths), 10-year overall survival was 84.6% (95% CI 81.0 to 87.5; n = 762) with 24 months of androgen deprivation therapy versus 82.0% (95% CI 78.3 to 85.2; n = 761) with 6 months."],
    ["38763153-ffdm-hr", "rhdLongShort", "distant-metastasis", "rhdLsSecondary",
      "In the RADICALS-HD short-versus-long comparison (n = 1523, median follow-up 8.9 years), 24 months versus 6 months of androgen deprivation therapy improved freedom from distant metastasis (76 vs 117 events; stratified HR 0.634, 95% CI 0.471 to 0.853; P = 0.0024)."],
    ["38763153-ffdm-subhr", "rhdLongShort", "distant-metastasis", "rhdLsSecondary",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), a competing-risks regression model treating non-prostate cancer death as a competing risk gave a freedom from distant metastasis sub-hazard ratio of 0.623 (95% CI 0.467 to 0.831; P = 0.0013) for 24 months versus 6 months of androgen deprivation therapy."],
    ["38763153-ffdm-10y", "rhdLongShort", "distant-metastasis", "rhdLsSecondary",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), 10-year freedom from distant metastasis was 87.6% (95% CI 84.4 to 90.2; n = 762) with 24 months of androgen deprivation therapy versus 80.8% (95% CI 77.0 to 84.1; n = 761) with 6 months."],
    ["38763153-cpfs-hr", "rhdLongShort", "clinical-progression", "rhdLsNonPh",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), 24 months versus 6 months of androgen deprivation therapy improved clinical progression-free survival (173 vs 222 events; stratified HR 0.728, 95% CI 0.592 to 0.895; P = 0.0024), with clear non-proportional hazards (P < 0.0001)."],
    ["38763153-cpfs-rmst", "rhdLongShort", "clinical-progression", "rhdLsNonPh",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), 10-year restricted mean clinical progression-free survival time was 8.73 years (95% CI 8.55 to 8.91; n = 762) with 24 months of androgen deprivation therapy versus 8.12 years (95% CI 7.90 to 8.34; n = 761) with 6 months."],
    ["38763153-cpfs-10y", "rhdLongShort", "clinical-progression", "rhdLsNonPh",
      "In the RADICALS-HD short-versus-long comparison (n = 1523), 10-year clinical progression-free survival was 73.1% (95% CI 69.1 to 76.6; n = 762) with 24 months of androgen deprivation therapy versus 66.5% (95% CI 62.4 to 70.3; n = 761) with 6 months."],
    ["38763153-ae-rtog-g3plus", "rhdLongShort", "adverse-event", "rhdLsSafety",
      "In the RADICALS-HD short-versus-long comparison, RTOG grade 3 or higher toxicity occurred in 142 of 757 participants (19%) receiving long-course androgen deprivation therapy versus 105 of 753 (14%) receiving short-course therapy (P = 0.025)."],
    ["38763153-sae", "rhdLongShort", "adverse-event", "rhdLsSafety",
      "In the RADICALS-HD short-versus-long comparison, serious adverse events occurred in 49 of 762 participants with 24 months of androgen deprivation therapy versus 24 of 761 with 6 months."],
    ["38763153-tr-sae", "rhdLongShort", "adverse-event", "rhdLsSafety",
      "In the RADICALS-HD short-versus-long comparison, serious adverse events centrally reviewed as definitely or probably treatment-related occurred in 13 of 762 participants with 24 months of androgen deprivation therapy versus 5 of 761 with 6 months."],
    ["38763153-fatal-tr-ae", "rhdLongShort", "adverse-event", "rhdLsSafety",
      "In the RADICALS-HD short-versus-long comparison, no treatment-related fatal adverse events occurred in either the long-course or short-course androgen deprivation therapy arm."],
    ["38763153-int-psa", "rhdLongShort", "distant-disease-free-survival", "rhdLsInteraction",
      "In the prespecified RADICALS-HD short-versus-long subgroup analysis (n = 1523), the metastasis-free survival treatment effect did not differ significantly by pre-radiotherapy PSA level (interaction P = 0.99)."],
    ["38763153-int-cci", "rhdLongShort", "distant-disease-free-survival", "rhdLsInteraction",
      "In the prespecified RADICALS-HD short-versus-long subgroup analysis (n = 1523), the metastasis-free survival treatment effect did not differ significantly by Charlson Comorbidity Index score (interaction P = 0.67)."],
    ["38763153-int-gleason", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the exploratory RADICALS-HD short-versus-long subgroup analysis by Gleason score (n = 1523), the interaction P value was 0.032, which the authors judged not statistically significant after allowing for multiple testing."],
    ["38763153-pc-deaths", "rhdLongShort", "prostate-cancer-mortality", "rhdLsOs",
      "In the RADICALS-HD short-versus-long comparison (n = 1523, 211 total deaths), the appendix causes-of-death table recorded 28 prostate cancer deaths in the 24-month androgen deprivation therapy arm versus 39 in the 6-month arm."],
    ["38763153-sg-gleason-lt7", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory Gleason score below 7 subgroup (n = 114), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 2.11 (95% CI 0.82 to 5.45), crossing no effect."],
    ["38763153-sg-gleason-7", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory Gleason score 7 subgroup, the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.61 (95% CI 0.45 to 0.84)."],
    ["38763153-sg-gleason-gt7", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory Gleason score above 7 subgroup (n = 434), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.87 (95% CI 0.61 to 1.24), crossing no effect."],
    ["38763153-sg-margins-absent", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup without positive surgical margins (n = 559), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.78 (95% CI 0.55 to 1.12), crossing no effect."],
    ["38763153-sg-margins-present", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup with positive surgical margins (n = 964), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.75 (95% CI 0.57 to 1.00)."],
    ["38763153-sg-rt-52-5gy", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup planned for 52.5 Gy in 20 fractions (n = 293), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.46 (95% CI 0.27 to 0.78)."],
    ["38763153-sg-rt-66gy", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup planned for 66 Gy in 33 fractions (n = 1204), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.87 (95% CI 0.68 to 1.12), crossing no effect."],
    ["38763153-sg-rt-other", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup planned for other radiotherapy schedules (n = 24), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.82 (95% CI 0.11 to 5.84), crossing no effect."],
    ["38763153-sg-timing-adjuvant", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory adjuvant radiotherapy subgroup (n = 653), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.70 (95% CI 0.51 to 0.98)."],
    ["38763153-sg-timing-salvage", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory salvage radiotherapy subgroup (n = 870), the metastasis-free survival hazard ratio for long-course versus short-course androgen deprivation therapy was 0.82 (95% CI 0.60 to 1.11), crossing no effect."],
    ["38763153-sg-adt-gnrh", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup planned for GnRH agonist therapy (n = 1276), the metastasis-free survival hazard ratio for long-course versus short-course therapy was 0.73 (95% CI 0.58 to 0.93)."],
    ["38763153-sg-adt-bicalutamide", "rhdLongShort", "distant-disease-free-survival", "rhdLsSubgroup",
      "In the RADICALS-HD short-versus-long exploratory subgroup planned for bicalutamide (n = 243), the metastasis-free survival hazard ratio for long-course versus short-course therapy was 1.04 (95% CI 0.56 to 1.94), crossing no effect."],

    // =========================================================================
    // 2. RADICALS-HD Short vs No ADT (PMID 38763154) — 30 bound readings
    //    (3 time-to-non-protocol-ADT rows and 1 adverse-event-table left unbound)
    // =========================================================================
    ["38763154-mfs-hr", "rhdShortNone", "distant-disease-free-survival", "rhdSnPrimary",
      "In the RADICALS-HD none-versus-short comparison after radical prostatectomy (n = 1480, median follow-up 9.0 years, 268 events), adding 6 months of androgen deprivation therapy to postoperative radiotherapy did not improve metastasis-free survival over radiotherapy alone (126 vs 142 events; stratified HR 0.886, 95% CI 0.688 to 1.140; P = 0.35)."],
    ["38763154-mfs-10y", "rhdShortNone", "distant-disease-free-survival", "rhdSnPrimary",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, median follow-up 9.0 years), 10-year metastasis-free survival was 80.4% (95% CI 76.6 to 83.6; n = 743) with 6 months of androgen deprivation therapy versus 79.2% (95% CI 75.4 to 82.5; n = 737) with no androgen deprivation therapy."],
    ["38763154-mfs-rmst", "rhdShortNone", "distant-disease-free-survival", "rhdSnPrimary",
      "In the RADICALS-HD none-versus-short comparison (n = 1480), 10-year restricted mean metastasis-free survival time was 9.18 years (95% CI 9.03 to 9.33; n = 743) with 6 months of androgen deprivation therapy versus 9.06 years (95% CI 8.90 to 9.22; n = 737) with no androgen deprivation therapy."],
    ["38763154-os-hr", "rhdShortNone", "overall-survival", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, 190 deaths, median follow-up 9.0 years), overall survival did not differ significantly between 6 months of androgen deprivation therapy and radiotherapy alone (92 vs 98 events; stratified HR 0.882, 95% CI 0.651 to 1.194; P = 0.42)."],
    ["38763154-os-10y", "rhdShortNone", "overall-survival", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, 190 deaths), 10-year overall survival was 85.3% (95% CI 81.7 to 88.3; n = 743) with 6 months of androgen deprivation therapy versus 85.6% (95% CI 82.2 to 88.4; n = 737) with no androgen deprivation therapy."],
    ["38763154-ffdm-hr", "rhdShortNone", "distant-metastasis", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, median follow-up 9.0 years), freedom from distant metastasis did not differ significantly between 6 months of androgen deprivation therapy and no androgen deprivation therapy (65 vs 79 events; stratified HR 0.816, 95% CI 0.579 to 1.150; P = 0.24)."],
    ["38763154-ffdm-subhr", "rhdShortNone", "distant-metastasis", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480), a competing-risks regression model treating non-prostate cancer death as a competing risk gave a freedom from distant metastasis sub-hazard ratio of 0.814 (95% CI 0.586 to 1.130; P = 0.22) for 6 months of androgen deprivation therapy versus none, crossing no effect."],
    ["38763154-ffdm-10y", "rhdShortNone", "distant-metastasis", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480), 10-year freedom from distant metastasis was 89.9% (95% CI 87.0 to 92.2; n = 743) with 6 months of androgen deprivation therapy versus 88.1% (95% CI 85.0 to 90.6; n = 737) with no androgen deprivation therapy."],
    ["38763154-cpfs-hr", "rhdShortNone", "clinical-progression", "rhdSnNonPh",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, median follow-up 9.0 years), adding 6 months of androgen deprivation therapy improved clinical progression-free survival compared with radiotherapy alone (131 vs 210 events; stratified HR 0.544, 95% CI 0.433 to 0.684; P < 0.0001)."],
    ["38763154-cpfs-rmst", "rhdShortNone", "clinical-progression", "rhdSnNonPh",
      "In the RADICALS-HD none-versus-short comparison (n = 1480), 10-year restricted mean clinical progression-free survival time was 8.96 years (95% CI 8.79 to 9.14; n = 743) with 6 months of androgen deprivation therapy versus 8.16 years (95% CI 7.94 to 8.38; n = 737) with no androgen deprivation therapy."],
    ["38763154-cpfs-10y", "rhdShortNone", "clinical-progression", "rhdSnNonPh",
      "In the RADICALS-HD none-versus-short comparison (n = 1480), 10-year clinical progression-free survival was 79.4% (95% CI 75.8 to 82.6; n = 743) with 6 months of androgen deprivation therapy versus 68.3% (95% CI 64.3 to 71.9; n = 737) with no androgen deprivation therapy."],
    ["38763154-ae-rtog-g3plus", "rhdShortNone", "adverse-event", "rhdSnSafety",
      "In the RADICALS-HD none-versus-short comparison, RTOG grade 3 or higher toxicity was reported in 100 of 743 participants (14%) in the short-course androgen deprivation therapy group versus 121 of 737 (17%) in the no androgen deprivation therapy group (P = 0.15)."],
    ["38763154-sae", "rhdShortNone", "adverse-event", "rhdSnSafety",
      "In the RADICALS-HD none-versus-short comparison, the appendix serious-adverse-event table recorded serious adverse events in 27 of 743 participants with 6 months of androgen deprivation therapy versus 33 of 737 with no androgen deprivation therapy."],
    ["38763154-sar", "rhdShortNone", "adverse-event", "rhdSnSafety",
      "In the RADICALS-HD none-versus-short comparison, serious adverse reactions were reported in 7 of 743 participants with 6 months of androgen deprivation therapy versus 11 of 737 with no androgen deprivation therapy."],
    ["38763154-fatal-tr-ae", "rhdShortNone", "adverse-event", "rhdSnSafety",
      "In the RADICALS-HD none-versus-short comparison, no treatment-related fatal adverse events occurred in either the short-course androgen deprivation therapy or no androgen deprivation therapy arm."],
    ["38763154-int-psa", "rhdShortNone", "distant-disease-free-survival", "rhdSnInteraction",
      "In the prespecified RADICALS-HD none-versus-short subgroup analysis (n = 1480), the metastasis-free survival treatment effect did not differ significantly by pre-radiotherapy PSA level (interaction P = 0.68)."],
    ["38763154-int-cci", "rhdShortNone", "distant-disease-free-survival", "rhdSnInteraction",
      "In the prespecified RADICALS-HD none-versus-short subgroup analysis (n = 1480), the metastasis-free survival treatment effect did not differ significantly by Charlson Comorbidity Index score (interaction P = 0.29)."],
    ["38763154-pc-deaths", "rhdShortNone", "prostate-cancer-mortality", "rhdSnOs",
      "In the RADICALS-HD none-versus-short comparison (n = 1480, 190 total deaths), the appendix causes-of-death table recorded 18 prostate cancer deaths in the 6-month androgen deprivation therapy arm versus 29 in the no androgen deprivation therapy arm."],
    ["38763154-sg-gleason-lt7", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory Gleason score below 7 subgroup (n = 211), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.90 (95% CI 0.45 to 1.80), crossing no effect."],
    ["38763154-sg-gleason-7", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory Gleason score 7 subgroup, the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.89 (95% CI 0.67 to 1.18), crossing no effect."],
    ["38763154-sg-gleason-gt7", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory Gleason score above 7 subgroup (n = 169), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.79 (95% CI 0.45 to 1.38), crossing no effect."],
    ["38763154-sg-margins-absent", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup without positive surgical margins (n = 556), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 1.13 (95% CI 0.77 to 1.67), crossing no effect."],
    ["38763154-sg-margins-present", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup with positive surgical margins (n = 924), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.76 (95% CI 0.56 to 1.03), crossing no effect."],
    ["38763154-sg-rt-52-5gy", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup planned for 52.5 Gy in 20 fractions (n = 437), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.93 (95% CI 0.61 to 1.41), crossing no effect."],
    ["38763154-sg-rt-66gy", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup planned for 66 Gy in 33 fractions (n = 1021), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.87 (95% CI 0.64 to 1.16), crossing no effect."],
    ["38763154-sg-rt-other", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup planned for other radiotherapy schedules (n = 22), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.76 (95% CI 0.13 to 4.59), crossing no effect."],
    ["38763154-sg-timing-adjuvant", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory adjuvant radiotherapy subgroup (n = 423), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 1.07 (95% CI 0.66 to 1.74), crossing no effect."],
    ["38763154-sg-timing-salvage", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory salvage radiotherapy subgroup (n = 1057), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.82 (95% CI 0.62 to 1.08), crossing no effect."],
    ["38763154-sg-adt-gnrh", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup planned for GnRH agonist therapy (n = 1237), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.92 (95% CI 0.72 to 1.19), crossing no effect."],
    ["38763154-sg-adt-bicalutamide", "rhdShortNone", "distant-disease-free-survival", "rhdSnSubgroup",
      "In the RADICALS-HD none-versus-short exploratory subgroup planned for bicalutamide (n = 243), the metastasis-free survival hazard ratio for short-course versus no androgen deprivation therapy was 0.56 (95% CI 0.27 to 1.18), crossing no effect."],

    // =========================================================================
    // 3. CRTCOESC (PMID 38710003) — 24 bound readings (1 adverse-event-table unbound)
    // =========================================================================
    ["38710003-os-hr-cape-pf", "crtCapePf", "overall-survival", "crtPrimary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (median follow-up 33.6 months), capecitabine (n = 80) did not significantly improve overall survival compared with fluorouracil plus cisplatin (n = 81; HR 0.91, 95% CI 0.61 to 1.35; nominal P = 0.637)."],
    ["38710003-os-hr-xelox-pf", "crtXeloxPf", "overall-survival", "crtPrimary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (median follow-up 33.6 months), XELOX (n = 85) did not significantly improve overall survival compared with fluorouracil plus cisplatin (n = 81; HR 0.86, 95% CI 0.58 to 1.27; P = 0.444)."],
    ["38710003-os-2y", "crtThreeArm", "overall-survival", "crtPrimary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), 2-year overall survival was 75% (95% CI 64 to 83.1; n = 80) with capecitabine, 66.7% (95% CI 55.6 to 75.7; n = 85) with XELOX, and 70.9% (95% CI 59.5 to 79.6; n = 81) with fluorouracil plus cisplatin."],
    ["38710003-os-median", "crtThreeArm", "overall-survival", "crtPrimary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), median overall survival was 40.9 months (95% CI 34.4 to 49.9; n = 80) with capecitabine, 41.9 months (95% CI 28.6 to 52.1; n = 85) with XELOX, and 35.4 months (95% CI 30.4 to 45.4; n = 81) with fluorouracil plus cisplatin."],
    ["38710003-pfs-hr-cape-pf", "crtCapePf", "progression-free-survival", "crtSecondary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (median follow-up 33.6 months), progression-free survival did not differ significantly between capecitabine (n = 80) and fluorouracil plus cisplatin (n = 81; HR 1.15, 95% CI 0.79 to 1.68; nominal P = 0.450)."],
    ["38710003-pfs-hr-xelox-pf", "crtXeloxPf", "progression-free-survival", "crtSecondary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (median follow-up 33.6 months), progression-free survival did not differ significantly between XELOX (n = 85) and fluorouracil plus cisplatin (n = 81; HR 0.91, 95% CI 0.62 to 1.33; nominal P = 0.615)."],
    ["38710003-pfs-2y", "crtThreeArm", "progression-free-survival", "crtSecondary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), 2-year progression-free survival was 52.8% (95% CI 41.2 to 63.1; n = 80) with capecitabine, 56.5% (95% CI 45.3 to 66.2; n = 85) with XELOX, and 54.9% (95% CI 43.2 to 65.2; n = 81) with fluorouracil plus cisplatin."],
    ["38710003-pfs-median", "crtThreeArm", "progression-free-survival", "crtSecondary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), median progression-free survival was 26.1 months (95% CI 18.4 to 31.8; n = 80) with capecitabine, 30.2 months (95% CI 15.9 to 39.6; n = 85) with XELOX, and 28.2 months (95% CI 16.6 to 34.9; n = 81) with fluorouracil plus cisplatin."],
    ["38710003-ccr", "crtThreeArm", "clinical-complete-response", "crtSecondary",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), clinical complete response was achieved in 28 of 80 patients (35%) with capecitabine, 32 of 85 (37.6%) with XELOX, and 27 of 81 (33.3%) with fluorouracil plus cisplatin."],
    ["38710003-ccr-os-hr", "crtCcrProg", "overall-survival", "crtPrognostic",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), the 87 patients achieving a clinical complete response had longer overall survival than the 159 patients without a clinical complete response (median 52.8 vs 32.3 months; HR 0.45, 95% CI 0.31 to 0.64; nominal P < 0.0001)."],
    ["38710003-ae-g3-cape-pf", "crtCapePf", "adverse-event", "crtSafety",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma, grade 3 or higher adverse events during total therapy occurred in 23 of 80 patients (28.8%) with capecitabine versus 37 of 81 (45.7%) with fluorouracil plus cisplatin (nominal P = 0.034)."],
    ["38710003-ae-g3-xelox-pf", "crtXeloxPf", "adverse-event", "crtSafety",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma, grade 3 or higher adverse events during total therapy occurred in 31 of 85 patients (36.5%) with XELOX versus 37 of 81 (45.7%) with fluorouracil plus cisplatin (nominal P = 0.270)."],
    ["38710003-ae-g3-cape-xelox", "crtCapeXelox", "adverse-event", "crtSafety",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma, grade 3 or higher adverse events during total therapy occurred in 23 of 80 patients (28.8%) with capecitabine versus 31 of 85 (36.5%) with XELOX (nominal P = 0.332)."],
    ["38710003-ae-deaths", "crtThreeArm", "adverse-event", "crtSafety",
      "In CRTCOESC for inoperable locally advanced oesophageal squamous cell carcinoma (n = 246), no deaths occurred because of adverse events in any treatment arm."],
    ["38710003-consol-os-hr", "crtConsol", "overall-survival", "crtConsol",
      "In the exploratory CRTCOESC consolidation randomisation (n = 246), consolidation chemotherapy (n = 121) versus no consolidation chemotherapy (n = 125) showed median overall survival of 41.9 versus 36.9 months (HR 0.71, 95% CI 0.52 to 0.99; nominal P = 0.0403)."],
    ["38710003-consol-os-2y", "crtConsol", "overall-survival", "crtConsol",
      "In the exploratory CRTCOESC consolidation randomisation (n = 246), 2-year overall survival was 75.6% with consolidation chemotherapy (n = 121) versus 66.3% without consolidation chemotherapy (n = 125)."],
    ["38710003-consol-pfs-hr", "crtConsol", "progression-free-survival", "crtConsol",
      "In the exploratory CRTCOESC consolidation randomisation (n = 246), progression-free survival did not differ significantly between consolidation (n = 121) and nonconsolidation (n = 125) chemotherapy (median 30.7 vs 24.9 months; HR 0.857, 95% CI 0.631 to 1.164; nominal P = 0.322)."],
    ["38710003-consol-ae-g3", "crtConsol", "adverse-event", "crtConsol",
      "In the exploratory CRTCOESC consolidation randomisation, grade 3 or higher adverse events during total therapy occurred in 35.6% of the consolidation chemotherapy group versus 38.3% of the nonconsolidation chemotherapy group (nominal P = 0.693)."],
    ["38710003-consol-cape-os-hr", "crtConsolCape", "overall-survival", "crtConsolArm",
      "In the exploratory CRTCOESC capecitabine arm (n = 80), overall survival did not differ significantly between consolidation (n = 38) and nonconsolidation (n = 42) chemotherapy (median 44.2 vs 36.9 months; HR 0.71, 95% CI 0.40 to 1.24; nominal P = 0.225)."],
    ["38710003-consol-cape-pfs-hr", "crtConsolCape", "progression-free-survival", "crtConsolArm",
      "In the exploratory CRTCOESC capecitabine arm (n = 80), progression-free survival did not differ significantly between consolidation (n = 38) and nonconsolidation (n = 42) chemotherapy (median 26.5 vs 23.2 months; HR 1.05, 95% CI 0.63 to 1.74; nominal P = 0.860)."],
    ["38710003-consol-xelox-os-hr", "crtConsolXelox", "overall-survival", "crtConsolArm",
      "In the exploratory CRTCOESC XELOX arm (n = 85), overall survival did not differ significantly between consolidation (n = 44) and nonconsolidation (n = 41) chemotherapy (median 41.6 vs 42.3 months; HR 0.96, 95% CI 0.55 to 1.66; nominal P = 0.879)."],
    ["38710003-consol-xelox-pfs-hr", "crtConsolXelox", "progression-free-survival", "crtConsolArm",
      "In the exploratory CRTCOESC XELOX arm (n = 85), progression-free survival did not differ significantly between consolidation (n = 44) and nonconsolidation (n = 41) chemotherapy (median 29.5 vs 30.2 months; HR 0.94, 95% CI 0.55 to 1.61; nominal P = 0.832)."],
    ["38710003-consol-pf-os-hr", "crtConsolPf", "overall-survival", "crtConsolArm",
      "In the exploratory CRTCOESC fluorouracil plus cisplatin arm (n = 81), consolidation chemotherapy (n = 39) versus nonconsolidation (n = 42) showed median overall survival of 44 versus 30.4 months (HR 0.50, 95% CI 0.28 to 0.90; nominal P = 0.0193)."],
    ["38710003-consol-pf-pfs-hr", "crtConsolPf", "progression-free-survival", "crtConsolArm",
      "In the exploratory CRTCOESC fluorouracil plus cisplatin arm (n = 81), progression-free survival did not differ significantly between consolidation (n = 39) and nonconsolidation (n = 42) chemotherapy (median 31.3 vs 21.5 months; HR 0.61, 95% CI 0.35 to 1.08; nominal P = 0.0864)."],

    // =========================================================================
    // 4. TROPiCS-02 HRQoL/PROs (PMID 38748596) — 55 bound readings
    // =========================================================================
    // Table 2: Time to first meaningful worsening or death (18 domains)
    ["38748596-ttwd-ghs", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 quality-of-life analyses for pretreated HR-positive, HER2-negative metastatic breast cancer (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 global health status/QoL was 0.751 (95% CI 0.612 to 0.922; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 4.3 vs 3.0 months)."],
    ["38748596-ttwd-physical", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 physical functioning was 0.786 (95% CI 0.640 to 0.966; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 5.1 vs 4.2 months)."],
    ["38748596-ttwd-role", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 role functioning did not differ significantly between sacituzumab govitecan and chemotherapy (median 2.6 vs 2.8 months; stratified HR 0.912, 95% CI 0.745 to 1.117)."],
    ["38748596-ttwd-fatigue", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 fatigue was 0.732 (95% CI 0.598 to 0.894; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 2.2 vs 1.4 months)."],
    ["38748596-ttwd-pain", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 pain did not differ significantly between sacituzumab govitecan and chemotherapy (median 3.8 vs 3.5 months; stratified HR 0.918, 95% CI 0.748 to 1.126)."],
    ["38748596-ttwd-emotional", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 emotional functioning was 0.671 (95% CI 0.541 to 0.831; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 7.8 vs 5.3 months)."],
    ["38748596-ttwd-cognitive", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 cognitive functioning did not differ significantly between sacituzumab govitecan and chemotherapy (median 4.9 vs 5.0 months; stratified HR 0.865, 95% CI 0.703 to 1.066)."],
    ["38748596-ttwd-social", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 social functioning did not differ significantly between sacituzumab govitecan and chemotherapy (median 2.9 vs 3.6 months; stratified HR 0.894, 95% CI 0.726 to 1.100)."],
    ["38748596-ttwd-nausea", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 nausea and vomiting did not differ significantly between sacituzumab govitecan and chemotherapy (median 2.2 vs 5.0 months; stratified HR 1.071, 95% CI 0.874 to 1.314)."],
    ["38748596-ttwd-dyspnea", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 dyspnoea was 0.742 (95% CI 0.602 to 0.915; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 5.8 vs 4.5 months)."],
    ["38748596-ttwd-insomnia", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 insomnia was 0.795 (95% CI 0.641 to 0.986; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 6.3 vs 4.7 months)."],
    ["38748596-ttwd-appetite", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 appetite loss did not differ significantly between sacituzumab govitecan and chemotherapy (median 3.6 vs 4.7 months; stratified HR 0.933, 95% CI 0.754 to 1.155)."],
    ["38748596-ttwd-constipation", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 constipation did not differ significantly between sacituzumab govitecan and chemotherapy (median 3.9 vs 5.0 months; stratified HR 1.027, 95% CI 0.834 to 1.265)."],
    ["38748596-ttwd-diarrhea", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in EORTC QLQ-C30 diarrhoea was shorter with sacituzumab govitecan than with physician's choice chemotherapy (median 2.3 vs 6.1 months; stratified HR 1.409, 95% CI 1.148 to 1.731; P < 0.01)."],
    ["38748596-ttwd-financial", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), the stratified hazard ratio for time to first meaningful worsening or death in EORTC QLQ-C30 financial difficulties was 0.765 (95% CI 0.614 to 0.952; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 9.8 vs 8.0 months)."],
    ["38748596-ttwd-summary", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), time to first meaningful worsening or death in the EORTC QLQ-C30 summary score did not differ significantly between sacituzumab govitecan and chemotherapy (median 5.1 vs 5.5 months; stratified HR 0.924, 95% CI 0.751 to 1.136)."],
    ["38748596-ttwd-eq5d-hui", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 445), time to first meaningful worsening or death in the EQ-5D-5L health utility index did not differ significantly between sacituzumab govitecan and chemotherapy (median 5.7 vs 5.3 months; stratified HR 0.889, 95% CI 0.722 to 1.096)."],
    ["38748596-ttwd-eqvas", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 445), the stratified hazard ratio for time to first meaningful worsening or death in EQ-VAS was 0.794 (95% CI 0.646 to 0.975; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 4.7 vs 3.5 months)."],

    // Table 2: Medians (7 key domains)
    ["38748596-med-ghs", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 global health status/QoL was 4.3 months with sacituzumab govitecan (n = 236) versus 3.0 months with chemotherapy (n = 210)."],
    ["38748596-med-physical", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 physical functioning was 5.1 months with sacituzumab govitecan (n = 236) versus 4.2 months with chemotherapy (n = 210)."],
    ["38748596-med-role", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 role functioning was 2.6 months with sacituzumab govitecan (n = 236) versus 2.8 months with chemotherapy (n = 210)."],
    ["38748596-med-fatigue", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 fatigue was 2.2 months with sacituzumab govitecan (n = 236) versus 1.4 months with chemotherapy (n = 210)."],
    ["38748596-med-pain", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 pain was 3.8 months with sacituzumab govitecan (n = 236) versus 3.5 months with chemotherapy (n = 210)."],
    ["38748596-med-diarrhea", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 446), median time to first meaningful worsening or death in EORTC QLQ-C30 diarrhoea was 2.3 months with sacituzumab govitecan (n = 236) versus 6.1 months with chemotherapy (n = 210)."],
    ["38748596-med-eqvas", "tropics02", "quality-of-life", "t02Ttwd",
      "In exploratory TROPiCS-02 analyses (n = 445), median time to first meaningful worsening or death in EQ-VAS was 4.7 months with sacituzumab govitecan (n = 238) versus 3.5 months with chemotherapy (n = 207)."],

    // Table 3: Overall LS mean change from baseline (all 18 domains — direct scores alongside composite TTWD)
    ["38748596-ls-ghs", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference from baseline in EORTC QLQ-C30 global health status/QoL did not differ significantly between sacituzumab govitecan and chemotherapy (2.42 points, 95% CI -0.66 to 5.49; between-group CID 4)."],
    ["38748596-ls-physical", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), sacituzumab govitecan yielded a higher overall least-squares mean change from baseline in EORTC QLQ-C30 physical functioning than chemotherapy (3.86 points, 95% CI 0.87 to 6.86; P < 0.05; below the between-group CID of 5)."],
    ["38748596-ls-role", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 role functioning did not differ significantly between sacituzumab govitecan and chemotherapy (3.11 points, 95% CI -1.15 to 7.37; CID 6)."],
    ["38748596-ls-fatigue", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 fatigue did not differ significantly between sacituzumab govitecan and chemotherapy (-3.32 points, 95% CI -7.10 to 0.47; CID 5)."],
    ["38748596-ls-pain", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 pain did not differ significantly between sacituzumab govitecan and chemotherapy (-1.63 points, 95% CI -5.52 to 2.25; CID 6)."],
    ["38748596-ls-emotional", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 emotional functioning did not differ significantly between sacituzumab govitecan and chemotherapy (0.94 points, 95% CI -2.39 to 4.27; CID 3)."],
    ["38748596-ls-cognitive", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 cognitive functioning did not differ significantly between sacituzumab govitecan and chemotherapy (-0.20 points, 95% CI -3.26 to 2.86; CID 3)."],
    ["38748596-ls-social", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 social functioning did not differ significantly between sacituzumab govitecan and chemotherapy (0.77 points, 95% CI -3.17 to 4.72; CID 5)."],
    ["38748596-ls-nausea", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 nausea and vomiting did not differ significantly between sacituzumab govitecan and chemotherapy (1.44 points, 95% CI -0.91 to 3.78; CID 3)."],
    ["38748596-ls-dyspnea", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 dyspnoea favoured sacituzumab govitecan over chemotherapy (-4.25 points, 95% CI -8.45 to -0.06; nominal P < 0.05; the between-group clinically important difference was set at 4)."],
    ["38748596-ls-insomnia", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 insomnia did not differ significantly between sacituzumab govitecan and chemotherapy (-3.68 points, 95% CI -8.10 to 0.75; CID 4)."],
    ["38748596-ls-appetite", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 appetite loss did not differ significantly between sacituzumab govitecan and chemotherapy (-3.28 points, 95% CI -7.31 to 0.75; CID 5)."],
    ["38748596-ls-constipation", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 constipation did not differ significantly between sacituzumab govitecan and chemotherapy (-1.04 points, 95% CI -5.51 to 3.43; CID 5)."],
    ["38748596-ls-diarrhea", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 diarrhoea was 10.38 points worse with sacituzumab govitecan than with physician's choice chemotherapy (95% CI 6.32 to 14.45; nominal P < 0.01; the between-group clinically important difference was set at 3)."],
    ["38748596-ls-financial", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in EORTC QLQ-C30 financial difficulties did not differ significantly between sacituzumab govitecan and chemotherapy (0.85 points, 95% CI -2.45 to 4.16; CID 3)."],
    ["38748596-ls-summary", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 236, TPC n = 210), the overall least-squares mean difference in the EORTC QLQ-C30 summary score did not differ significantly between sacituzumab govitecan and chemotherapy (0.64 points, 95% CI -1.77 to 3.05; CID 5)."],
    ["38748596-ls-eq5d-hui", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 238, TPC n = 207), the overall least-squares mean difference in the EQ-5D-5L health utility index did not differ significantly between sacituzumab govitecan and chemotherapy (0.02, 95% CI -0.01 to 0.05; CID 0.08)."],
    ["38748596-ls-eqvas", "tropics02", "quality-of-life", "t02Ls",
      "In exploratory TROPiCS-02 longitudinal mixed-model analyses (SG n = 238, TPC n = 207), the overall least-squares mean difference in EQ-VAS did not differ significantly between sacituzumab govitecan and chemotherapy (1.81 points, 95% CI -0.87 to 4.48; CID 7)."],

    // Supplementary Table S2: Death-censored sensitivity analyses (12 domains)
    ["38748596-sens-ghs", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), the hazard ratio for time to first meaningful worsening in EORTC QLQ-C30 global health status/QoL was 0.698 (95% CI 0.543 to 0.897; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 4.3 vs 2.6 months)."],
    ["38748596-sens-physical", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), the hazard ratio for time to first meaningful worsening in EORTC QLQ-C30 physical functioning was 0.751 (95% CI 0.578 to 0.976; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 5.1 vs 3.4 months)."],
    ["38748596-sens-role", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 role functioning did not differ significantly between sacituzumab govitecan and chemotherapy (median 2.3 vs 2.2 months; HR 0.908, 95% CI 0.716 to 1.151)."],
    ["38748596-sens-fatigue", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), the hazard ratio for time to first meaningful worsening in EORTC QLQ-C30 fatigue was 0.730 (95% CI 0.582 to 0.916; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 2.0 vs 1.3 months)."],
    ["38748596-sens-pain", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 pain did not differ significantly between sacituzumab govitecan and chemotherapy (median 3.7 vs 3.2 months; HR 0.917, 95% CI 0.710 to 1.185)."],
    ["38748596-sens-emotional", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), the hazard ratio for time to first meaningful worsening in EORTC QLQ-C30 emotional functioning was 0.632 (95% CI 0.466 to 0.858; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 14.8 vs 4.6 months)."],
    ["38748596-sens-nausea", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 nausea and vomiting was shorter with sacituzumab govitecan than with chemotherapy (median 2.1 vs 4.6 months; HR 1.334, 95% CI 1.030 to 1.727; P < 0.05)."],
    ["38748596-sens-dyspnea", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), the hazard ratio for time to first meaningful worsening in EORTC QLQ-C30 dyspnoea was 0.686 (95% CI 0.519 to 0.906; nominal P < 0.01) with sacituzumab govitecan versus chemotherapy (median 5.9 vs 4.3 months)."],
    ["38748596-sens-insomnia", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 insomnia did not differ significantly between sacituzumab govitecan and chemotherapy (median 6.5 vs 4.2 months; HR 0.756, 95% CI 0.560 to 1.020), crossing no effect."],
    ["38748596-sens-diarrhea", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 diarrhoea was shorter with sacituzumab govitecan than with chemotherapy (median 2.1 vs 7.7 months; HR 2.374, 95% CI 1.781 to 3.164; P < 0.01)."],
    ["38748596-sens-financial", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 446), time to first meaningful worsening in EORTC QLQ-C30 financial difficulties did not differ significantly between sacituzumab govitecan and chemotherapy (HR 1.094, 95% CI 0.723 to 1.656), crossing no effect."],
    ["38748596-sens-eqvas", "tropics02", "quality-of-life", "t02Sens",
      "In the TROPiCS-02 death-censored sensitivity analysis (n = 445), the hazard ratio for time to first meaningful worsening in EQ-VAS was 0.751 (95% CI 0.580 to 0.972; nominal P < 0.05) with sacituzumab govitecan versus chemotherapy (median 4.7 vs 3.0 months)."],
  ],
});
