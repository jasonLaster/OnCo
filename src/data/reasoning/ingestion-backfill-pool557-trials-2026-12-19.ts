import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool557-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const impower132Pop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["non-squamous"],
} as const satisfies Situation;

const jacobPop = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["metastatic"],
  gastricHer2: ["ihc-3", "ihc-2-ish-positive"],
} as const satisfies Situation;

const bucyPop = {
  cancer: "all-leukemia",
  allSetting: ["consolidation"],
  allLineage: ["b-cell"],
} as const satisfies Situation;

const aall1931Pop = {
  cancer: "all-leukemia",
  allSetting: ["newly-diagnosed"],
} as const satisfies Situation;

const designs = {
  imp132: {
    slice: "metastatic-nsclc",
    population: impower132Pop,
    intervention: ["atezolizumab", "cisplatin", "pemetrexed"],
    comparator: ["cisplatin", "pemetrexed"],
    comparatorKind: "active",
  },
  jacob: {
    slice: "gastric-gej-treatment",
    population: jacobPop,
    intervention: ["pertuzumab", "trastuzumab", "cisplatin", { kind: "strategy", id: "capecitabine-or-fluorouracil" }],
    comparator: ["trastuzumab", "cisplatin", { kind: "strategy", id: "capecitabine-or-fluorouracil" }],
    comparatorKind: "active",
  },
  bucy: {
    slice: "all-treatment",
    population: bucyPop,
    intervention: ["busulfan", "cyclophosphamide"],
    comparator: [{ kind: "radiotherapy", id: "total-body-irradiation" }, "cyclophosphamide"],
    comparatorKind: "active",
  },
  aall1931: {
    slice: "all-treatment",
    population: aall1931Pop,
    intervention: ["crisantaspase"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  imp132Pfs: "Regional China cohort (including an extension phase enrolled after the global trial), open-label, unstratified and not powered for statistical significance, without tumour PD-L1 testing; the global IMpower132 trial missed its co-primary overall survival endpoint, and the China cohort hazard-ratio confidence interval crosses no effect.",
  imp132Os: "Regional China cohort (including an extension phase enrolled after the global trial), open-label, unstratified and not powered for statistical significance, without tumour PD-L1 testing; interim overall survival data were immature, the hazard-ratio confidence interval crosses no effect, and the global IMpower132 trial missed its co-primary overall survival endpoint.",
  imp132Orr: "Regional China cohort (including an extension phase enrolled after the global trial), open-label, investigator-assessed and not powered for statistical significance, without tumour PD-L1 testing; the global IMpower132 trial missed its co-primary overall survival endpoint.",
  imp132Safety: "Descriptive safety summary from the open-label IMpower132 China cohort (including a post-global extension phase) with longer treatment exposure in the atezolizumab arm and no formal hypothesis testing between arms.",
  imp132Hepatitis: "Open-label IMpower132 China cohort with longer treatment exposure in the atezolizumab arm and no formal testing between arms. The paper says most of these hepatitis events were abnormal laboratory results rather than diagnosed hepatitis, and it attributes the high rate in both arms partly to how common hepatitis is in China.",
  jacobEfficacy: "JACOB missed its primary overall survival endpoint at the primary analysis; all end-of-study analyses were descriptive without formal alpha control and cannot turn a negative trial into a positive result.",
  jacobSafety: "Descriptive end-of-study safety summary from JACOB; no formal hypothesis testing was performed between arms, and JACOB missed its primary overall survival endpoint.",
  bucyOsNi: "Open-label Chinese multicentre trial analysed per protocol in standard-risk B-cell ALL in first complete remission with HLA-matched donors; the upper confidence bound lay close to the non-inferiority limit, and the comparator used a lower total body irradiation dose than higher-dose standard schedules.",
  bucySecondary: "Open-label Chinese multicentre trial analysed per protocol in standard-risk B-cell ALL in first complete remission with HLA-matched donors using a lower total body irradiation dose; non-inferiority was tested only for two-year overall survival, so a non-significant superiority test does not show equivalence.",
  bucySafety: "Open-label Chinese multicentre trial in standard-risk B-cell ALL in first complete remission with HLA-matched donors; non-inferiority was tested only for two-year overall survival, so lack of a statistically significant difference in toxicity or graft-versus-host disease does not show equivalence.",
  bucyLateEffects: "Post-randomisation subset restricted to patients disease-free after transplantation in an open-label Chinese trial; non-inferiority was not tested for late effects, follow-up may be too short for later-onset toxicities, and the printed total count and appendix table denominators conflict with the arm counts.",
  aall1931Safety: "Non-randomised open-label sequential dosing cohorts combining newly diagnosed ALL and lymphoblastic lymphoma with no comparator arm; some patients remained on treatment at data cutoff so long-term safety follow-up was incomplete, and the primary efficacy endpoint was blood asparaginase activity rather than survival or remission.",
} as const;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p557-imp132-china-itt",
        description: "IMpower132 China intention-to-treat cohort: 1 Chinese patient from Taiwan in the global phase plus 162 mainland China patients in the China extension phase (82 APP, 81 PP).",
        n: 163,
        trial: "impower132",
      },
      {
        id: "p557-imp132-china-safety",
        description: "IMpower132 China safety-evaluable population (82 APP, 81 PP).",
        n: 163,
        containedIn: "p557-imp132-china-itt",
        trial: "impower132",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p557-jacob-itt",
        description: "JACOB intention-to-treat population: 780 patients with untreated HER2-positive metastatic gastric or GEJ cancer (388 pertuzumab, 392 placebo).",
        n: 780,
        trial: "jacob",
      },
      {
        id: "p557-jacob-measurable",
        description: "JACOB ITT patients with measurable disease at baseline (351 pertuzumab, 352 placebo).",
        n: 703,
        containedIn: "p557-jacob-itt",
        trial: "jacob",
      },
      {
        id: "p557-jacob-safety",
        description: "JACOB safety population: patients receiving at least one dose of study treatment (385 pertuzumab, 388 placebo).",
        n: 773,
        containedIn: "p557-jacob-itt",
        trial: "jacob",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "all-treatment": {
    cohorts: [
      {
        id: "p557-bucy-pp",
        description: "NCT02670252 per-protocol population: 545 patients aged 14 to 65 years with standard-risk B-cell ALL in CR1 receiving HLA-matched allo-HSCT after BuCy (273) or 9 Gy TBI-Cy (272).",
        n: 545,
        trial: "bucy-tbicy-b-all-2016",
      },
      {
        id: "p557-bucy-6m-df",
        description: "NCT02670252 post-randomisation subset disease-free at 6 months post-transplantation evaluated for late effects (231 BuCy, 234 TBI-Cy).",
        n: 465,
        containedIn: "p557-bucy-pp",
        trial: "bucy-tbicy-b-all-2016",
      },
      {
        id: "p557-aall1931-part-a",
        description: "AALL1931 Part A safety analysis set: 167 patients with newly diagnosed ALL or LBL and hypersensitivity or silent inactivation to E. coli asparaginase across sequential IM JZP458 cohorts 1a (33), 1b (83) and 1c (51).",
        n: 167,
        trial: "aall1931",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool557 = definePool({
  pool: 557,
  prefix: "p557-",
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) notes.analysis = limit;
      if (("analysis" in r && r.analysis === "interim") || ("maturity" in r && r.maturity?.final === false)) notes.immature = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind(r, { design }) {
      if (r.endpointType === "safety") return "safety";
      if (design.comparatorKind === "none") return "rate";
      if (r.id === "p557-bucy-os-2y") return "effect";
      return descriptiveAnalysis(r) ? "rate" : "effect";
    },
    inference(r, { design }) {
      if (design.comparatorKind === "none") return "single-arm";
      if ("subgroup" in r && r.subgroup?.formedAt === "after-randomization") return "observational-comparison";
      if (r.endpointType === "safety") return "rate-description";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, { design }) => design.comparatorKind === "none",
      note: "Single-arm non-randomised cohort study with no comparator arm; adverse event rates describe treated cohorts without a control comparison.",
    },
  },
  readings: [
    // IMpower132 China cohort (PMID 36052772)
    ["imp132-pfs-hr", "imp132", "progression-free-survival", "imp132Pfs",
      "In the IMpower132 China cohort of 163 patients with untreated stage IV non-squamous NSCLC without sensitising EGFR or ALK alterations, unstratified investigator-assessed progression-free survival HR for atezolizumab plus cisplatin and pemetrexed versus cisplatin and pemetrexed was 0.73 (95% CI 0.50 to 1.08), crossing no effect; global IMpower132 missed its co-primary overall survival endpoint."],
    ["imp132-pfs-median", "imp132", "progression-free-survival", "imp132Pfs",
      "In the IMpower132 China cohort of untreated stage IV non-squamous NSCLC without sensitising EGFR or ALK alterations, median investigator-assessed progression-free survival was 8.3 months with atezolizumab plus cisplatin and pemetrexed (n = 82) and 5.8 months with cisplatin and pemetrexed (n = 81; unstratified HR 0.73, 95% CI 0.50 to 1.08, crossing no effect)."],
    ["imp132-pfs-6m", "imp132", "progression-free-survival", "imp132Pfs",
      "In the IMpower132 China cohort of untreated stage IV non-squamous NSCLC, 6-month progression-free survival was 65.7% with atezolizumab plus cisplatin and pemetrexed (n = 82) and 47.5% with cisplatin and pemetrexed (n = 81)."],
    ["imp132-pfs-12m", "imp132", "progression-free-survival", "imp132Pfs",
      "In the IMpower132 China cohort of untreated stage IV non-squamous NSCLC, 12-month progression-free survival was 25.1% with atezolizumab plus cisplatin and pemetrexed (n = 82) and 24.1% with cisplatin and pemetrexed (n = 81)."],
    ["imp132-os-hr", "imp132", "overall-survival", "imp132Os",
      "At the immature interim overall survival analysis of the IMpower132 China cohort (n = 163, median follow-up 11.7 months), the unstratified overall survival HR for atezolizumab plus cisplatin and pemetrexed versus cisplatin and pemetrexed was 0.70 (95% CI 0.40 to 1.24), crossing no effect; global IMpower132 missed its co-primary overall survival endpoint."],
    ["imp132-os-median", "imp132", "overall-survival", "imp132Os",
      "At the immature interim overall survival analysis of the IMpower132 China cohort (n = 82 vs n = 81, median follow-up 11.7 months), median overall survival was not estimable in either arm; global IMpower132 missed its co-primary overall survival endpoint."],
    ["imp132-os-12m", "imp132", "overall-survival", "imp132Os",
      "At the immature interim overall survival analysis of the IMpower132 China cohort, 12-month overall survival was 75.0% with atezolizumab plus cisplatin and pemetrexed (n = 82) and 66.3% with cisplatin and pemetrexed (n = 81); global IMpower132 missed its co-primary overall survival endpoint."],
    ["imp132-orr", "imp132", "objective-response", "imp132Orr",
      "In the IMpower132 China cohort of untreated stage IV non-squamous NSCLC, confirmed objective response occurred in 46 of 82 patients (56.1%, 95% CI 44.7% to 67.0%) with atezolizumab plus cisplatin and pemetrexed and 22 of 81 (27.2%, 95% CI 17.9% to 38.2%) with cisplatin and pemetrexed (difference 28.9 percentage points, 95% CI 13.3 to 44.6)."],
    ["imp132-ae-any", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, any-grade all-cause adverse events occurred in 81 of 82 patients (98.8%) receiving atezolizumab plus cisplatin and pemetrexed and 78 of 81 (96.3%) receiving cisplatin and pemetrexed."],
    ["imp132-ae-g34", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 3 or 4 all-cause adverse events occurred in 54 of 82 patients (65.9%) receiving atezolizumab plus cisplatin and pemetrexed and 38 of 81 (46.9%) receiving cisplatin and pemetrexed."],
    ["imp132-trae-any", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, any-grade treatment-related adverse events occurred in 80 of 82 patients (97.6%) receiving atezolizumab plus cisplatin and pemetrexed and 74 of 81 (91.4%) receiving cisplatin and pemetrexed."],
    ["imp132-trae-g34", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 3 or 4 treatment-related adverse events occurred in 51 of 82 patients (62.2%) receiving atezolizumab plus cisplatin and pemetrexed and 37 of 81 (45.7%) receiving cisplatin and pemetrexed."],
    ["imp132-sae-any", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, any-grade serious adverse events occurred in 32 of 82 patients (39.0%) receiving atezolizumab plus cisplatin and pemetrexed and 23 of 81 (28.4%) receiving cisplatin and pemetrexed."],
    ["imp132-sae-tr", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, treatment-related serious adverse events occurred in 26 of 82 patients (31.7%) receiving atezolizumab plus cisplatin and pemetrexed and 14 of 81 (17.3%) receiving cisplatin and pemetrexed."],
    ["imp132-ae-g5", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 5 all-cause adverse events occurred in 5 of 82 patients (6.1%) receiving atezolizumab plus cisplatin and pemetrexed and 7 of 81 (8.6%) receiving cisplatin and pemetrexed."],
    ["imp132-trae-g5", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 5 treatment-related adverse events occurred in 2 of 82 patients (2.4%) receiving atezolizumab plus cisplatin and pemetrexed and 2 of 81 (2.5%) receiving cisplatin and pemetrexed."],
    ["imp132-ae-withdrawal", "imp132", "treatment-discontinuation", "imp132Safety",
      "In the IMpower132 China safety cohort, adverse events led to withdrawal of any study treatment in 13 of 82 patients (15.9%) receiving atezolizumab plus cisplatin and pemetrexed and 16 of 81 (19.8%) receiving cisplatin and pemetrexed."],
    ["imp132-aesi-any", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, any-grade atezolizumab adverse events of special interest occurred in 61 of 82 patients (74.4%) receiving atezolizumab plus cisplatin and pemetrexed and 34 of 81 (42.0%) receiving cisplatin and pemetrexed."],
    ["imp132-aesi-g34", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 3 or 4 atezolizumab adverse events of special interest occurred in 8 of 82 patients (9.8%) receiving atezolizumab plus cisplatin and pemetrexed and 5 of 81 (6.2%) receiving cisplatin and pemetrexed."],
    ["imp132-aesi-hepatitis", "imp132", "adverse-event", "imp132Hepatitis",
      "In the IMpower132 China safety cohort, any-grade hepatitis recorded as an adverse event of special interest, mostly abnormal laboratory results, occurred in 44 of 82 patients (53.7%) receiving atezolizumab plus cisplatin and pemetrexed and 25 of 81 (30.9%) receiving cisplatin and pemetrexed."],
    ["imp132-ae-neutrophil-g34", "imp132", "adverse-event", "imp132Safety",
      "In the IMpower132 China safety cohort, grade 3 or 4 decreased neutrophil count occurred in 41 of 82 patients (50.0%) receiving atezolizumab plus cisplatin and pemetrexed and 21 of 81 (25.9%) receiving cisplatin and pemetrexed."],

    // JACOB end-of-study analysis (PMID 36066725)
    ["jacob-os-hr", "jacob", "overall-survival", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint in untreated HER2-positive metastatic gastric or gastro-oesophageal junction cancer (n = 780); in the descriptive end-of-study analysis (median follow-up 46.1 vs 44.4 months), the stratified overall survival HR for pertuzumab versus placebo added to trastuzumab and chemotherapy was 0.85 (95% CI 0.72 to 0.99)."],
    ["jacob-os-median", "jacob", "overall-survival", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint in untreated HER2-positive metastatic gastric or gastro-oesophageal junction cancer; in the descriptive end-of-study analysis, median overall survival was 18.1 months (95% CI 16.2 to 19.5; n = 388) with pertuzumab versus 14.2 months (95% CI 12.9 to 15.7; n = 392) with placebo added to trastuzumab and chemotherapy."],
    ["jacob-pfs-hr", "jacob", "progression-free-survival", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint in untreated HER2-positive metastatic gastric or gastro-oesophageal junction cancer (n = 780); in the descriptive end-of-study analysis (median PFS follow-up 50.4 vs 47.4 months), the stratified progression-free survival HR for pertuzumab versus placebo added to trastuzumab and chemotherapy was 0.73 (95% CI 0.62 to 0.85)."],
    ["jacob-pfs-median", "jacob", "progression-free-survival", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint in untreated HER2-positive metastatic gastric or gastro-oesophageal junction cancer; in the descriptive end-of-study analysis, median progression-free survival was 8.5 months (95% CI 8.3 to 9.7; n = 388) with pertuzumab versus 7.2 months (95% CI 6.4 to 8.2; n = 392) with placebo added to trastuzumab and chemotherapy."],
    ["jacob-orr", "jacob", "objective-response", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint; in the descriptive end-of-study analysis of HER2-positive metastatic gastric or gastro-oesophageal junction cancer patients with measurable disease at baseline, objective response occurred in 200 of 351 (57.0%) with pertuzumab and 171 of 352 (48.6%) with placebo added to trastuzumab and chemotherapy."],
    ["jacob-cr", "jacob", "complete-response", "jacobEfficacy",
      "JACOB missed its primary overall survival endpoint; in the descriptive end-of-study analysis of HER2-positive metastatic gastric or gastro-oesophageal junction cancer patients with measurable disease at baseline, complete response occurred in 20 of 351 (5.7%) with pertuzumab and 7 of 352 (2.0%) with placebo added to trastuzumab and chemotherapy."],
    ["jacob-ae-any", "jacob", "adverse-event", "jacobSafety",
      "In the JACOB end-of-study safety population, any-grade adverse events occurred in 381 of 385 patients (99.0%) receiving pertuzumab and 385 of 388 (99.2%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-ae-g35", "jacob", "adverse-event", "jacobSafety",
      "In the JACOB end-of-study safety population, grade 3 to 5 adverse events occurred in 310 of 385 patients (80.5%) receiving pertuzumab and 288 of 388 (74.2%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-sae", "jacob", "adverse-event", "jacobSafety",
      "In the JACOB end-of-study safety population, serious adverse events occurred in 178 of 385 patients (46.2%) receiving pertuzumab and 156 of 388 (40.2%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-ae-fatal", "jacob", "adverse-event", "jacobSafety",
      "In the JACOB end-of-study safety population, fatal adverse events occurred in 27 of 385 patients (7.0%) receiving pertuzumab and 31 of 388 (8.0%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-ae-diarrhoea", "jacob", "adverse-event", "jacobSafety",
      "In the JACOB end-of-study safety population, any-grade diarrhoea occurred in 241 of 385 patients (62.6%) receiving pertuzumab and 139 of 388 (35.8%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-ae-disc", "jacob", "treatment-discontinuation", "jacobSafety",
      "In the JACOB end-of-study safety population, adverse events led to discontinuation of pertuzumab or placebo in 48 of 385 patients (12.5%) in the pertuzumab arm and 46 of 388 (11.9%) in the placebo arm."],
    ["jacob-lvsd-symp", "jacob", "cardiac-event", "jacobSafety",
      "In the JACOB end-of-study safety population, symptomatic left ventricular systolic dysfunction occurred in 3 of 385 patients (0.8%) receiving pertuzumab and 1 of 388 (0.3%) receiving placebo with trastuzumab and chemotherapy."],
    ["jacob-lvsd-asymp", "jacob", "cardiac-event", "jacobSafety",
      "In the JACOB end-of-study safety population, asymptomatic left ventricular systolic dysfunction occurred in 20 of 385 patients (5.2%) receiving pertuzumab and 18 of 388 (4.6%) receiving placebo with trastuzumab and chemotherapy."],

    // BuCy vs TBI-Cy in standard-risk B-ALL (PMID 36084276)
    ["bucy-os-2y", "bucy", "overall-survival", "bucyOsNi",
      "In the Zhang et al. phase III non-inferiority trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT (per-protocol: 273 BuCy vs 272 TBI-Cy, median follow-up 42 months), 2-year overall survival was 76.6% (95% CI 71.7% to 81.8%) with BuCy versus 79.4% (95% CI 74.7% to 84.4%) with TBI-Cy; the treatment-adjusted difference (TBI-Cy minus BuCy) was 2.9 percentage points (95% CI -4.1 to 9.8; one-sided non-inferiority P = 0.022), meeting the 10-percentage-point non-inferiority margin."],
    ["bucy-os-superiority", "bucy", "overall-survival", "bucySecondary",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT (per-protocol: 273 BuCy vs 272 TBI-Cy, 131 total deaths at median follow-up 42 months), two-sided superiority comparison of overall survival between BuCy and TBI-Cy gave P = 0.457 (separate from the one-sided non-inferiority test)."],
    ["bucy-dfs-2y", "bucy", "disease-free-survival", "bucySecondary",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT (per-protocol: 273 BuCy vs 272 TBI-Cy), 2-year disease-free survival was 68.9% (95% CI 63.6% to 74.6%) with BuCy and 70.6% (95% CI 65.4% to 76.2%) with TBI-Cy (superiority log-rank P = 0.643; non-inferiority was not tested for DFS)."],
    ["bucy-rrt-g3plus", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, grade 3 or worse regimen-related toxicity within 28 days post-transplantation occurred in 28 of 273 patients (10.3%) after BuCy and 25 of 272 (9.2%) after TBI-Cy (P = 0.675; non-inferiority was not tested)."],
    ["bucy-rrt-fatal", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, fatal regimen-related toxicity within 28 days post-transplantation occurred in 3 of 273 patients after BuCy and 0 of 272 after TBI-Cy."],
    ["bucy-ae-g3plus-100d", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, grade 3 or worse non-haematologic adverse events within 100 days post-transplantation occurred in 177 of 273 patients (64.8%) after BuCy and 163 of 272 (60.0%) after TBI-Cy (P = 0.237; non-inferiority was not tested)."],
    ["bucy-ae-fatal-100d", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, fatal adverse events within 100 days post-transplantation occurred in 16 of 273 patients (5.9%) after BuCy and 14 of 272 (5.1%) after TBI-Cy."],
    ["bucy-agvhd-g24-100d", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, 100-day cumulative incidence of grade 2 to 4 acute graft-versus-host disease was 30.8% (95% CI 25.4% to 36.3%; n = 273) after BuCy and 27.9% (95% CI 22.7% to 33.4%; n = 272) after TBI-Cy (P = 0.463; non-inferiority was not tested)."],
    ["bucy-agvhd-g34-100d", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, 100-day cumulative incidence of grade 3 to 4 acute graft-versus-host disease was 10.6% (95% CI 7.3% to 14.6%; n = 273) after BuCy and 10.3% (95% CI 7.0% to 14.3%; n = 272) after TBI-Cy (P = 0.870; non-inferiority was not tested)."],
    ["bucy-cgvhd-2y", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, 2-year cumulative incidence of chronic graft-versus-host disease was 31.1% (95% CI 25.7% to 36.7%; n = 273) after BuCy and 28.7% (95% CI 23.4% to 34.1%; n = 272) after TBI-Cy (P = 0.524; non-inferiority was not tested)."],
    ["bucy-cgvhd-severe-2y", "bucy", "adverse-event", "bucySafety",
      "In the Zhang et al. phase III trial of standard-risk B-cell ALL in CR1 undergoing HLA-matched allo-HSCT, 2-year cumulative incidence of severe chronic graft-versus-host disease was 7.0% (95% CI 4.3% to 10.4%; n = 273) after BuCy and 8.5% (95% CI 5.5% to 12.2%; n = 272) after TBI-Cy (P = 0.538; non-inferiority was not tested)."],
    ["bucy-late-effects", "bucy", "late-normal-tissue-effect", "bucyLateEffects",
      "In the Zhang et al. phase III trial post-randomisation subset of 465 patients disease-free at 6 months post-transplantation, at least one late effect was reported in 84 of 231 patients (36.4%) after BuCy and 93 of 234 (39.7%) after TBI-Cy (P = 0.453; non-inferiority was not tested)."],

    // AALL1931 Part A safety & discontinuation (PMID 36108304)
    ["aall1931-trae-any", "aall1931", "adverse-event", "aall1931Safety",
      "In the non-randomised AALL1931 Part A study of intramuscular JZP458 (crisantaspase) in newly diagnosed ALL or lymphoblastic lymphoma after hypersensitivity or silent inactivation to E. coli asparaginase, any treatment-related adverse event occurred in 124 of 167 patients (74%) overall: 21 of 33 (64%) in cohort 1a, 66 of 83 (80%) in cohort 1b and 37 of 51 (73%) in cohort 1c."],
    ["aall1931-trae-g34", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, grade 3 or 4 treatment-related adverse events occurred in 86 of 167 patients (51%) overall: 14 of 33 (42%) in cohort 1a, 46 of 83 (55%) in cohort 1b and 26 of 51 (51%) in cohort 1c."],
    ["aall1931-trsae", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, treatment-related serious adverse events occurred in 45 of 167 patients (27%) overall: 5 of 33 (15%) in cohort 1a, 28 of 83 (34%) in cohort 1b and 12 of 51 (24%) in cohort 1c."],
    ["aall1931-trae-disc", "aall1931", "treatment-discontinuation", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, treatment-related adverse events led to study drug discontinuation in 21 of 167 patients (13%) overall: 2 of 33 (6%) in cohort 1a, 14 of 83 (17%) in cohort 1b and 5 of 51 (10%) in cohort 1c."],
    ["aall1931-trae-death", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, 0 of 167 patients (0%) died from a treatment-related adverse event across cohort 1a (0 of 33), cohort 1b (0 of 83) and cohort 1c (0 of 51)."],
    ["aall1931-aesi-allergic", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, grade 3 or 4 treatment-related allergic reactions occurred in 2 of 33 patients (6%) in cohort 1a, 6 of 83 (7%) in cohort 1b and 1 of 51 (2%) in cohort 1c."],
    ["aall1931-aesi-pancreatitis", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, grade 3 or 4 treatment-related pancreatitis occurred in 0 of 33 patients (0%) in cohort 1a, 6 of 83 (7%) in cohort 1b and 4 of 51 (8%) in cohort 1c."],
    ["aall1931-aesi-thrombosis", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, grade 3 or 4 treatment-related thrombosis occurred in 0 of 33 patients (0%) in cohort 1a, 2 of 83 (2%) in cohort 1b and 0 of 51 (0%) in cohort 1c."],
    ["aall1931-teae-g34", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, any grade 3 or 4 treatment-emergent adverse event occurred in 23 of 33 patients (70%) in cohort 1a, 73 of 83 (88%) in cohort 1b and 44 of 51 (86%) in cohort 1c."],
    ["aall1931-teae-death", "aall1931", "adverse-event", "aall1931Safety",
      "In AALL1931 Part A of intramuscular JZP458 in newly diagnosed ALL or lymphoblastic lymphoma, treatment-emergent adverse events leading to death (none deemed related to JZP458) occurred in 1 of 33 patients (3%) in cohort 1a, 2 of 83 (2%) in cohort 1b and 0 of 51 (0%) in cohort 1c."],
  ],
});
