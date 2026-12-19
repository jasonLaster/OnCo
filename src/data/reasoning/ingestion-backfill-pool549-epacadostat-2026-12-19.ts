import batch from "../paper-results-fulltext-pool549-epacadostat-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";
import { cps1, cps20, first as hnsccFirst } from "./hnscc-treatment/situations";
import { uro } from "./urothelial-treatment/situations";

// Pool 549 (wave 2026-12-w90) — four epacadostat plus pembrolizumab phase 3 trials stopped early after
// ECHO-301/KEYNOTE-252 in melanoma did not meet its primary endpoint:
// - PMID 39054430 (PMC11270760, NCT03260894): KEYNOTE-679/ECHO-302 in first-line metastatic clear-cell RCC
//   (129 of 630 planned patients). Unconfirmed ORR, CR, IMDC subgroups and safety/discontinuations are bound
//   in `rcc-treatment`; disease control rate and exploratory serum kynurenine remain unbound at paper level.
// - PMID 39054467 (PMC11270762, NCT03358472): KEYNOTE-669/ECHO-304 three-arm (2:1:2) trial in first-line
//   recurrent/metastatic HNSCC (89 randomised). Each pairwise contrast (pembro+epacadostat vs pembro,
//   pembro+epacadostat vs EXTREME, and pembro vs EXTREME for ORR) is bound separately in `hnscc-treatment`;
//   exploratory circulating kynurenine remains unbound at paper level.
// - PMID 39054485 (PMC11270759, NCT03374488): ECHO-303/KEYNOTE-698 in platinum-pretreated urothelial carcinoma
//   (84 of 648 planned patients, 62 days median follow-up). Unconfirmed ORR (cutoff and week 9), CR and
//   safety/discontinuations are bound in `urothelial-treatment`; exploratory kynurenine stays unbound.
// - PMID 39054491 (PMC11270764, NCT03361865): ECHO-307/KEYNOTE-672 in first-line cisplatin-ineligible
//   urothelial carcinoma (93 of 650 planned patients, 64 days median follow-up). Unconfirmed ORR (cutoff and
//   week 9), CR, PD-L1 CPS subgroups and safety/discontinuations are bound in `urothelial-treatment`;
//   exploratory kynurenine stays unbound.

const additions = {
  "rcc-treatment": {
    cohorts: [
      { id: "p549-kn679-itt", trial: "nct03260894", description: "KEYNOTE-679/ECHO-302 randomised intention-to-treat population with untreated locally advanced or metastatic clear-cell RCC", n: 129 },
      { id: "p549-kn679-safety", description: "KEYNOTE-679/ECHO-302 all-patients-as-treated safety population", containedIn: "p549-kn679-itt", n: 127 },
      { id: "p549-kn679-imdc-fav", description: "KEYNOTE-679/ECHO-302 IMDC favorable risk subgroup", containedIn: "p549-kn679-itt", n: 38 },
      { id: "p549-kn679-imdc-intpoor", description: "KEYNOTE-679/ECHO-302 IMDC intermediate or poor risk subgroup", containedIn: "p549-kn679-itt", n: 91 },
      { id: "p549-kn679-imdc-int", description: "KEYNOTE-679/ECHO-302 IMDC intermediate risk subgroup", containedIn: "p549-kn679-itt", n: 71 },
      { id: "p549-kn679-imdc-poor", description: "KEYNOTE-679/ECHO-302 IMDC poor risk subgroup", containedIn: "p549-kn679-itt", n: 20 },
      { id: "p549-kn679-pd", description: "KEYNOTE-679/ECHO-302 pharmacodynamic kynurenine evaluable subset", containedIn: "p549-kn679-itt", n: 113 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p549-kn669-itt", trial: "nct03358472", description: "KEYNOTE-669/ECHO-304 randomised intention-to-treat population with untreated recurrent or metastatic HNSCC", n: 89 },
      { id: "p549-kn669-safety", description: "KEYNOTE-669/ECHO-304 safety population (received at least one dose)", containedIn: "p549-kn669-itt", n: 87 },
      { id: "p549-kn669-cps1", description: "KEYNOTE-669/ECHO-304 PD-L1 CPS 1 or higher subgroup", containedIn: "p549-kn669-itt", n: 64 },
      { id: "p549-kn669-cps20", description: "KEYNOTE-669/ECHO-304 PD-L1 CPS 20 or higher subgroup", containedIn: "p549-kn669-itt", n: 34 },
      { id: "p549-kn669-pd", description: "KEYNOTE-669/ECHO-304 pharmacodynamic kynurenine evaluable subset", containedIn: "p549-kn669-itt" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "urothelial-treatment": {
    cohorts: [
      { id: "p549-echo303-itt", trial: "echo-303-keynote-698", description: "ECHO-303/KEYNOTE-698 intent-to-treat population with platinum-pretreated advanced urothelial carcinoma", n: 84 },
      { id: "p549-echo303-safety", description: "ECHO-303/KEYNOTE-698 as-treated safety population", containedIn: "p549-echo303-itt", n: 83 },
      { id: "p549-echo307-itt", trial: "echo-307-keynote-672", description: "ECHO-307/KEYNOTE-672 intention-to-treat population with untreated cisplatin-ineligible advanced urothelial carcinoma", n: 93 },
      { id: "p549-echo307-safety", description: "ECHO-307/KEYNOTE-672 as-treated safety population", containedIn: "p549-echo307-itt", n: 92 },
      { id: "p549-echo307-cps-high", description: "ECHO-307/KEYNOTE-672 PD-L1 CPS 10 or higher subgroup", containedIn: "p549-echo307-itt", n: 52 },
      { id: "p549-echo307-cps-low", description: "ECHO-307/KEYNOTE-672 PD-L1 CPS below 10 subgroup", containedIn: "p549-echo307-itt", n: 41 },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const uroSecondLine = { ...uro, phase: ["metastatic-later-line"], platinumResponse: ["progressed"] } as const;
const uroCisIneligible = { ...uro, phase: ["metastatic-first-line"], platinumFitness: ["carboplatin-only", "neither"] } as const;
const extremeComparator = ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"] as const;

const designs = {
  // KEYNOTE-679/ECHO-302 (mRCC)
  kn679: {
    slice: "rcc-treatment",
    population: FIRST_LINE,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["sunitinib", "pazopanib"],
    comparatorKind: "active",
  },
  kn679Fav: {
    slice: "rcc-treatment",
    population: FIRST_LINE_FAVORABLE,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["sunitinib", "pazopanib"],
    comparatorKind: "active",
  },
  kn679IntPoor: {
    slice: "rcc-treatment",
    population: FIRST_LINE_INTERMEDIATE_POOR,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["sunitinib", "pazopanib"],
    comparatorKind: "active",
  },
  kn679Int: {
    slice: "rcc-treatment",
    population: { ...FIRST_LINE, imdcRisk: ["intermediate"] },
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["sunitinib", "pazopanib"],
    comparatorKind: "active",
  },
  kn679Poor: {
    slice: "rcc-treatment",
    population: { ...FIRST_LINE, imdcRisk: ["poor"] },
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["sunitinib", "pazopanib"],
    comparatorKind: "active",
  },
  // KEYNOTE-669/ECHO-304 (R/M HNSCC, three separate pairwise contrasts)
  kn669VsPembro: {
    slice: "hnscc-treatment",
    population: hnsccFirst,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["pembrolizumab"],
    comparatorKind: "active",
  },
  kn669VsExtreme: {
    slice: "hnscc-treatment",
    population: hnsccFirst,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
  },
  kn669PembroVsExtreme: {
    slice: "hnscc-treatment",
    population: hnsccFirst,
    intervention: ["pembrolizumab"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
  },
  kn669Cps1VsPembro: {
    slice: "hnscc-treatment",
    population: cps1,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["pembrolizumab"],
    comparatorKind: "active",
  },
  kn669Cps1VsExtreme: {
    slice: "hnscc-treatment",
    population: cps1,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
  },
  kn669Cps20VsPembro: {
    slice: "hnscc-treatment",
    population: cps20,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: ["pembrolizumab"],
    comparatorKind: "active",
  },
  kn669Cps20VsExtreme: {
    slice: "hnscc-treatment",
    population: cps20,
    intervention: ["pembrolizumab", "epacadostat"],
    comparator: [...extremeComparator],
    comparatorKind: "active",
  },
  // ECHO-303/KEYNOTE-698 (2L advanced urothelial)
  echo303: {
    slice: "urothelial-treatment",
    population: uroSecondLine,
    intervention: ["epacadostat", "pembrolizumab"],
    comparator: ["pembrolizumab"],
    comparatorKind: "placebo",
  },
  // ECHO-307/KEYNOTE-672 (1L cisplatin-ineligible advanced urothelial)
  echo307: {
    slice: "urothelial-treatment",
    population: uroCisIneligible,
    intervention: ["epacadostat", "pembrolizumab"],
    comparator: ["pembrolizumab"],
    comparatorKind: "placebo",
  },
  echo307CpsHigh: {
    slice: "urothelial-treatment",
    population: { ...uroCisIneligible, pdl1Cps: ["10-or-more"] },
    intervention: ["epacadostat", "pembrolizumab"],
    comparator: ["pembrolizumab"],
    comparatorKind: "placebo",
  },
  echo307CpsLow: {
    slice: "urothelial-treatment",
    population: { ...uroCisIneligible, pdl1Cps: ["below-10"] },
    intervention: ["epacadostat", "pembrolizumab"],
    comparator: ["pembrolizumab"],
    comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  kn679Eff: "Open-label trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, enrolling 129 of 630 planned patients; original dual primary endpoints of progression-free survival and overall survival were removed and replaced by descriptive investigator-assessed unconfirmed objective response rate without formal between-arm hypothesis testing or survival evaluation.",
  kn679Sub: "Small exploratory IMDC subgroup from an open-label trial stopped early at 129 of 630 planned patients; responses were investigator-assessed without confirmation and no formal statistical comparison or interaction test was performed.",
  kn679Safe: "Safety summary from an open-label trial stopped early far below planned enrolment with descriptive reporting only and no formal between-arm safety comparison.",
  kn669Eff: "Open-label three-arm trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, randomising 89 patients (original pre-amendment target size not printed); progression-free survival, overall survival and duration of response were deleted, efficacy imaging stopped after the first on-study scan, responses were investigator-assessed without confirmation, and no formal between-arm comparison was possible.",
  kn669Sub: "Small descriptive PD-L1 subgroup from a prematurely closed open-label three-arm trial (89 patients overall) with imbalanced baseline features, unconfirmed responses after first on-study imaging, and no formal between-arm hypothesis test.",
  kn669Safe: "Safety summary from a prematurely closed open-label three-arm trial with small arms, unequal treatment exposures, and descriptive reporting only.",
  kn669SafeDiscont: "Safety summary from a prematurely closed open-label three-arm trial with descriptive reporting only; Table 3 prints a typographical error of 98% beside 3 of 34 patients for all-cause discontinuations in the pembrolizumab plus epacadostat arm.",
  echo303Eff: "Trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, enrolling 84 of 648 planned patients, with unblinding after the first on-study scan; original dual primary endpoints (progression-free survival and overall survival) were replaced by unconfirmed investigator-assessed objective response rate at a median follow-up of 62 days without formal statistical testing. Printed 95% confidence intervals do not match exact Clopper-Pearson intervals for the intention-to-treat denominators and instead match denominators excluding patients with no post-baseline assessment.",
  echo303Cr: "Trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, enrolling 84 of 648 planned patients; complete responses were unconfirmed investigator assessments at 62 days median follow-up with no formal between-arm hypothesis test or survival analysis.",
  echo303Safe: "Safety summary from a prematurely closed trial with small arm sizes and short follow-up (about two months median follow-up), limiting detection of late toxicities, with descriptive reporting only.",
  echo307Eff: "Trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, enrolling 93 of 650 planned patients, with unblinding after the first on-study scan; original dual primary endpoints (progression-free survival and overall survival) were replaced by unconfirmed investigator-assessed objective response rate at a median follow-up of 64 days without formal statistical testing. Printed 95% confidence intervals do not match exact Clopper-Pearson intervals for the intention-to-treat denominators.",
  echo307Cr: "Trial stopped early after ECHO-301/KEYNOTE-252 failed in melanoma, enrolling 93 of 650 planned patients; complete responses were unconfirmed investigator assessments at 64 days median follow-up with no formal between-arm hypothesis test or survival analysis.",
  echo307Sub: "Small exploratory PD-L1 subgroup from a trial stopped early at 93 of 650 planned patients with unconfirmed investigator-assessed responses at 64 days median follow-up and no formal between-arm statistical test.",
  echo307Safe: "Safety summary from a prematurely closed trial with small arm sizes and short follow-up (about two months median follow-up), limiting detection of late toxicities, with descriptive reporting only.",
};

export const pool549 = definePool({
  pool: 549,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
    inference: r =>
      r.endpointType === "safety" ? "rate-description"
        : r.subgroup ? "randomized-subgroup"
        : "randomized-comparison",
  },
  readings: [
    // =========================================================================
    // 39054430 — KEYNOTE-679/ECHO-302 (mRCC, rcc-treatment)
    // =========================================================================
    ["39054430-orr", "kn679", "objective-response", "kn679Eff",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues), stopped early at 129 of 630 planned patients with untreated clear-cell metastatic renal cell carcinoma after progression-free and overall survival were removed, investigator-assessed unconfirmed objective response rate at 10.3 months median follow-up was 31.3% (20 of 64; 95% CI 20.2 to 44.1) with pembrolizumab plus epacadostat versus 29.2% (19 of 65; 95% CI 18.6 to 41.8) with sunitinib or pazopanib; the trial could not formally test between-arm efficacy or survival."],
    ["39054430-cr", "kn679", "complete-response", "kn679Eff",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues), stopped early at 129 of 630 planned patients with untreated clear-cell metastatic renal cell carcinoma, unconfirmed complete response occurred in 1 of 64 patients (1.6%; 95% CI 0.0 to 8.4) with pembrolizumab plus epacadostat versus 0 of 65 (0%; 95% CI 0.0 to 5.5) with sunitinib or pazopanib at 10.3 months median follow-up."],
    ["39054430-orr-imdc-fav", "kn679Fav", "objective-response", "kn679Sub",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) among patients with untreated clear-cell metastatic renal cell carcinoma in the IMDC favorable risk subgroup, investigator-assessed unconfirmed objective response rate was 21.1% (4 of 19; 95% CI 6.1 to 45.6) with pembrolizumab plus epacadostat versus 31.6% (6 of 19; 95% CI 12.6 to 56.6) with sunitinib or pazopanib, with no formal subgroup test."],
    ["39054430-orr-imdc-intpoor", "kn679IntPoor", "objective-response", "kn679Sub",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) among patients with untreated clear-cell metastatic renal cell carcinoma in the IMDC intermediate or poor risk subgroup, investigator-assessed unconfirmed objective response rate was 35.6% (16 of 45; 95% CI 21.9 to 51.2) with pembrolizumab plus epacadostat versus 28.3% (13 of 46; 95% CI 16.0 to 43.5) with sunitinib or pazopanib, with no formal subgroup test."],
    ["39054430-orr-imdc-int", "kn679Int", "objective-response", "kn679Sub",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) among patients with untreated clear-cell metastatic renal cell carcinoma in the IMDC intermediate risk subgroup, investigator-assessed unconfirmed objective response rate was 38.9% (14 of 36; 95% CI 23.1 to 56.5) with pembrolizumab plus epacadostat versus 28.6% (10 of 35; 95% CI 14.6 to 46.3) with sunitinib or pazopanib."],
    ["39054430-orr-imdc-poor", "kn679Poor", "objective-response", "kn679Sub",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) among patients with untreated clear-cell metastatic renal cell carcinoma in the IMDC poor risk subgroup, investigator-assessed unconfirmed objective response rate was 22.2% (2 of 9; 95% CI 2.8 to 60.0) with pembrolizumab plus epacadostat versus 27.3% (3 of 11; 95% CI 6.0 to 61.0) with sunitinib or pazopanib."],
    ["39054430-ae-any", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, any adverse event occurred in 64 of 64 treated patients (100.0%) with pembrolizumab plus epacadostat versus 63 of 63 (100.0%) with sunitinib or pazopanib."],
    ["39054430-ae-grade3-5", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, grade 3 to 5 adverse events occurred in 34 of 64 treated patients (53.1%) with pembrolizumab plus epacadostat versus 39 of 63 (61.9%) with sunitinib or pazopanib."],
    ["39054430-ae-tr-any", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, any treatment-related adverse event occurred in 52 of 64 treated patients (81.3%) with pembrolizumab plus epacadostat versus 59 of 63 (93.7%) with sunitinib or pazopanib."],
    ["39054430-ae-tr-grade3-5", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, grade 3 to 5 treatment-related adverse events occurred in 22 of 64 treated patients (34.4%) with pembrolizumab plus epacadostat versus 27 of 63 (42.9%) with sunitinib or pazopanib."],
    ["39054430-ae-sae", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, serious adverse events occurred in 18 of 64 treated patients (28.1%) with pembrolizumab plus epacadostat versus 15 of 63 (23.8%) with sunitinib or pazopanib."],
    ["39054430-ae-tr-sae", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, serious treatment-related adverse events occurred in 4 of 64 treated patients (6.3%) with pembrolizumab plus epacadostat versus 6 of 63 (9.5%) with sunitinib or pazopanib."],
    ["39054430-ae-tr-discont", "kn679", "treatment-discontinuation", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, treatment-related adverse events led to discontinuation of any study drug in 8 of 64 treated patients (12.5%) with pembrolizumab plus epacadostat versus 5 of 63 (7.9%) with sunitinib or pazopanib."],
    ["39054430-ae-death", "kn679", "adverse-event", "kn679Safe",
      "In KEYNOTE-679/ECHO-302 (Lara and colleagues) for first-line metastatic clear-cell renal cell carcinoma, death due to an adverse event occurred in 0 of 64 treated patients (0%) with pembrolizumab plus epacadostat versus 1 of 63 (1.6%) with sunitinib or pazopanib (not treatment-related)."],

    // =========================================================================
    // 39054467 — KEYNOTE-669/ECHO-304 (R/M HNSCC, hnscc-treatment, separate contrasts)
    // =========================================================================
    ["39054467-orr-vspembro", "kn669VsPembro", "objective-response", "kn669Eff",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues), stopped early at 89 randomised patients with untreated recurrent or metastatic head and neck squamous cell carcinoma after survival endpoints were removed, investigator-assessed unconfirmed objective response rate was 31% (11 of 35; 95% CI 17 to 49) with pembrolizumab plus epacadostat versus 21% (4 of 19; 95% CI 6 to 46) with pembrolizumab monotherapy; the trial could not formally test between-arm efficacy or survival."],
    ["39054467-orr-vsextreme", "kn669VsExtreme", "objective-response", "kn669Eff",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues), stopped early at 89 randomised patients with untreated recurrent or metastatic head and neck squamous cell carcinoma after survival endpoints were removed, investigator-assessed unconfirmed objective response rate was 31% (11 of 35; 95% CI 17 to 49) with pembrolizumab plus epacadostat versus 34% (12 of 35; 95% CI 19 to 52) with EXTREME; the trial could not formally test between-arm efficacy or survival."],
    ["39054467-orr-pembro-vsextreme", "kn669PembroVsExtreme", "objective-response", "kn669Eff",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues), stopped early at 89 randomised patients with untreated recurrent or metastatic head and neck squamous cell carcinoma after survival endpoints were removed, investigator-assessed unconfirmed objective response rate was 21% (4 of 19; 95% CI 6 to 46) with pembrolizumab monotherapy versus 34% (12 of 35; 95% CI 19 to 52) with EXTREME; the trial could not formally test between-arm efficacy or survival."],
    ["39054467-cr-vspembro", "kn669VsPembro", "complete-response", "kn669Eff",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues), stopped early at 89 randomised patients with untreated recurrent or metastatic head and neck squamous cell carcinoma, unconfirmed complete response occurred in 3 of 35 patients (9%) with pembrolizumab plus epacadostat versus 0 of 19 (0%) with pembrolizumab monotherapy."],
    ["39054467-cr-vsextreme", "kn669VsExtreme", "complete-response", "kn669Eff",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues), stopped early at 89 randomised patients with untreated recurrent or metastatic head and neck squamous cell carcinoma, unconfirmed complete response occurred in 3 of 35 patients (9%) with pembrolizumab plus epacadostat versus 2 of 35 (6%) with EXTREME."],
    ["39054467-orr-cps1-vspembro", "kn669Cps1VsPembro", "objective-response", "kn669Sub",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) among patients with untreated recurrent or metastatic head and neck squamous cell carcinoma and PD-L1 CPS 1 or higher, unconfirmed objective response rate was 34% (10 of 29; 95% CI 18% to 54%) with pembrolizumab plus epacadostat versus 18% (2 of 11; 95% CI 2% to 52%) with pembrolizumab monotherapy, with no formal subgroup test."],
    ["39054467-orr-cps1-vsextreme", "kn669Cps1VsExtreme", "objective-response", "kn669Sub",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) among patients with untreated recurrent or metastatic head and neck squamous cell carcinoma and PD-L1 CPS 1 or higher, unconfirmed objective response rate was 34% (10 of 29; 95% CI 18% to 54%) with pembrolizumab plus epacadostat versus 29% (7 of 24; 95% CI 13% to 51%) with EXTREME, with no formal subgroup test."],
    ["39054467-orr-cps20-vspembro", "kn669Cps20VsPembro", "objective-response", "kn669Sub",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) among patients with untreated recurrent or metastatic head and neck squamous cell carcinoma and PD-L1 CPS 20 or higher, unconfirmed objective response rate was 40% (6 of 15; 95% CI 16% to 68%) with pembrolizumab plus epacadostat versus 33% (2 of 6; 95% CI 4% to 78%) with pembrolizumab monotherapy, with no formal subgroup test."],
    ["39054467-orr-cps20-vsextreme", "kn669Cps20VsExtreme", "objective-response", "kn669Sub",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) among patients with untreated recurrent or metastatic head and neck squamous cell carcinoma and PD-L1 CPS 20 or higher, unconfirmed objective response rate was 40% (6 of 15; 95% CI 16% to 68%) with pembrolizumab plus epacadostat versus 31% (4 of 13; 95% CI 9% to 61%) with EXTREME, with no formal subgroup test."],
    ["39054467-ae-any-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any-grade all-cause adverse events occurred in 34 of 34 treated patients (100%) with pembrolizumab plus epacadostat versus 17 of 19 (89%) with pembrolizumab monotherapy."],
    ["39054467-ae-any-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any-grade all-cause adverse events occurred in 34 of 34 treated patients (100%) with pembrolizumab plus epacadostat versus 34 of 34 (100%) with EXTREME."],
    ["39054467-ae-grade3-4-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 all-cause adverse events occurred in 16 of 34 treated patients (47%) with pembrolizumab plus epacadostat versus 13 of 19 (68%) with pembrolizumab monotherapy."],
    ["39054467-ae-grade3-4-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 all-cause adverse events occurred in 16 of 34 treated patients (47%) with pembrolizumab plus epacadostat versus 29 of 34 (85%) with EXTREME."],
    ["39054467-ae-discont-vspembro", "kn669VsPembro", "treatment-discontinuation", "kn669SafeDiscont",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, all-cause adverse events led to discontinuation in 3 of 34 treated patients (Table 3 prints 98% in error) with pembrolizumab plus epacadostat versus 2 of 19 (11%) with pembrolizumab monotherapy."],
    ["39054467-ae-discont-vsextreme", "kn669VsExtreme", "treatment-discontinuation", "kn669SafeDiscont",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, all-cause adverse events led to discontinuation in 3 of 34 treated patients (Table 3 prints 98% in error) with pembrolizumab plus epacadostat versus 7 of 34 (21%) with EXTREME."],
    ["39054467-ae-sae-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, serious all-cause adverse events occurred in 12 of 34 treated patients (35%) with pembrolizumab plus epacadostat versus 8 of 19 (42%) with pembrolizumab monotherapy."],
    ["39054467-ae-sae-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, serious all-cause adverse events occurred in 12 of 34 treated patients (35%) with pembrolizumab plus epacadostat versus 12 of 34 (35%) with EXTREME."],
    ["39054467-ae-tr-any-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any treatment-related adverse event occurred in 28 of 34 treated patients (82%) with pembrolizumab plus epacadostat versus 12 of 19 (63%) with pembrolizumab monotherapy."],
    ["39054467-ae-tr-any-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any treatment-related adverse event occurred in 28 of 34 treated patients (82%) with pembrolizumab plus epacadostat versus 34 of 34 (100%) with EXTREME."],
    ["39054467-ae-tr-grade3-4-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 treatment-related adverse events occurred in 8 of 34 treated patients (24%) with pembrolizumab plus epacadostat versus 3 of 19 (16%) with pembrolizumab monotherapy."],
    ["39054467-ae-tr-grade3-4-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 treatment-related adverse events occurred in 8 of 34 treated patients (24%) with pembrolizumab plus epacadostat versus 28 of 34 (82%) with EXTREME."],
    ["39054467-ae-tr-discont-vspembro", "kn669VsPembro", "treatment-discontinuation", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, treatment-related adverse events led to discontinuation in 2 of 34 treated patients (6%) with pembrolizumab plus epacadostat versus 2 of 19 (11%) with pembrolizumab monotherapy."],
    ["39054467-ae-tr-discont-vsextreme", "kn669VsExtreme", "treatment-discontinuation", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, treatment-related adverse events led to discontinuation in 2 of 34 treated patients (6%) with pembrolizumab plus epacadostat versus 6 of 34 (18%) with EXTREME."],
    ["39054467-ae-tr-sae-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, serious treatment-related adverse events occurred in 4 of 34 treated patients (12%) with pembrolizumab plus epacadostat versus 2 of 19 (11%) with pembrolizumab monotherapy."],
    ["39054467-ae-tr-sae-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, serious treatment-related adverse events occurred in 4 of 34 treated patients (12%) with pembrolizumab plus epacadostat versus 3 of 34 (9%) with EXTREME."],
    ["39054467-ae-death-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, death due to an adverse event occurred in 0 of 34 treated patients with pembrolizumab plus epacadostat versus 0 of 19 with pembrolizumab monotherapy."],
    ["39054467-ae-death-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, death due to an adverse event occurred in 0 of 34 treated patients with pembrolizumab plus epacadostat versus 0 of 34 with EXTREME."],
    ["39054467-ae-immune-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any immune-mediated adverse event occurred in 8 of 34 treated patients (24%) with pembrolizumab plus epacadostat versus 4 of 19 (21%) with pembrolizumab monotherapy."],
    ["39054467-ae-immune-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, any immune-mediated adverse event occurred in 8 of 34 treated patients (24%) with pembrolizumab plus epacadostat versus 3 of 34 (9%) with EXTREME."],
    ["39054467-ae-immune-grade3-4-vspembro", "kn669VsPembro", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 immune-mediated adverse events occurred in 3 of 34 treated patients (9%) with pembrolizumab plus epacadostat versus 0 of 19 with pembrolizumab monotherapy."],
    ["39054467-ae-immune-grade3-4-vsextreme", "kn669VsExtreme", "adverse-event", "kn669Safe",
      "In KEYNOTE-669/ECHO-304 (Cho and colleagues) for first-line recurrent or metastatic head and neck squamous cell carcinoma, grade 3 to 4 immune-mediated adverse events occurred in 3 of 34 treated patients (9%) with pembrolizumab plus epacadostat versus 2 of 34 (6%) with EXTREME."],

    // =========================================================================
    // 39054485 — ECHO-303/KEYNOTE-698 (2L UC, urothelial-treatment)
    // =========================================================================
    ["39054485-orr", "echo303", "objective-response", "echo303Eff",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues), stopped early at 84 of 648 planned patients with platinum-pretreated advanced urothelial carcinoma after progression-free and overall survival were removed, investigator-assessed unconfirmed objective response rate at 62 days median follow-up was 26.2% (11 of 42; printed 95% CI 16.35 to 48.11) with epacadostat plus pembrolizumab versus 11.9% (5 of 42; printed 95% CI 4.67 to 29.50) with placebo plus pembrolizumab; the trial could not formally test between-arm efficacy or survival."],
    ["39054485-orr-wk9", "echo303", "objective-response", "echo303Eff",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues), stopped early at 84 of 648 planned patients with platinum-pretreated advanced urothelial carcinoma, investigator-assessed unconfirmed objective response rate based on week-nine scans only (Supplementary Table 1) at 62 days median follow-up was 21.4% (9 of 42; printed 95% CI 12.88 to 44.36) with epacadostat plus pembrolizumab versus 9.5% (4 of 42; printed 95% CI 3.20 to 26.74) with placebo plus pembrolizumab, with no formal statistical comparison."],
    ["39054485-cr", "echo303", "complete-response", "echo303Cr",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues), stopped early at 84 of 648 planned patients with platinum-pretreated advanced urothelial carcinoma, unconfirmed complete response at 62 days median follow-up occurred in 0 of 42 patients with epacadostat plus pembrolizumab versus 2 of 42 (4.8%) with placebo plus pembrolizumab."],
    ["39054485-ae-any", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, any adverse event occurred in 41 of 42 treated patients (97.6%) with epacadostat plus pembrolizumab versus 37 of 41 (90.2%) with placebo plus pembrolizumab."],
    ["39054485-ae-tr-any", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, any treatment-related adverse event occurred in 24 of 42 treated patients (57.1%) with epacadostat plus pembrolizumab versus 22 of 41 (53.7%) with placebo plus pembrolizumab."],
    ["39054485-ae-grade3plus", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, grade 3 or higher adverse events occurred in 15 of 42 treated patients (35.7%) with epacadostat plus pembrolizumab versus 16 of 41 (39.0%) with placebo plus pembrolizumab."],
    ["39054485-ae-tr-grade3plus", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, grade 3 or higher treatment-related adverse events occurred in 7 of 42 treated patients (16.7%) with epacadostat plus pembrolizumab versus 3 of 41 (7.3%) with placebo plus pembrolizumab."],
    ["39054485-ae-sae", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, serious adverse events occurred in 11 of 42 treated patients (26.2%) with epacadostat plus pembrolizumab versus 12 of 41 (29.3%) with placebo plus pembrolizumab."],
    ["39054485-ae-tr-sae", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, serious treatment-related adverse events occurred in 3 of 42 treated patients (7.1%) with epacadostat plus pembrolizumab versus 0 of 41 with placebo plus pembrolizumab."],
    ["39054485-ae-discont", "echo303", "treatment-discontinuation", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, adverse events led to study drug discontinuation in 3 of 42 treated patients (7.1%) with epacadostat plus pembrolizumab versus 5 of 41 (12.2%) with placebo plus pembrolizumab."],
    ["39054485-ae-tr-discont", "echo303", "treatment-discontinuation", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, treatment-related adverse events led to study drug discontinuation in 3 of 42 treated patients (7.1%) with epacadostat plus pembrolizumab versus 2 of 41 (4.9%) with placebo plus pembrolizumab."],
    ["39054485-ae-death", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, death due to an adverse event occurred in 1 of 42 treated patients (2.4%) with epacadostat plus pembrolizumab versus 1 of 41 (2.4%) with placebo plus pembrolizumab."],
    ["39054485-ae-tr-death", "echo303", "adverse-event", "echo303Safe",
      "In ECHO-303/KEYNOTE-698 (Cicin and colleagues) for platinum-pretreated advanced urothelial carcinoma, treatment-related death due to an adverse event occurred in 0 of 42 treated patients with epacadostat plus pembrolizumab versus 0 of 41 with placebo plus pembrolizumab."],

    // =========================================================================
    // 39054491 — ECHO-307/KEYNOTE-672 (1L cisplatin-ineligible UC, urothelial-treatment)
    // =========================================================================
    ["39054491-orr", "echo307", "objective-response", "echo307Eff",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues), stopped early at 93 of 650 planned cisplatin-ineligible patients with untreated advanced urothelial carcinoma after progression-free and overall survival were removed, investigator-assessed unconfirmed objective response rate at 64 days median follow-up was 31.8% (14 of 44; printed 95% CI 22.46 to 55.24) with epacadostat plus pembrolizumab versus 24.5% (12 of 49; printed 95% CI 15.33 to 43.67) with placebo plus pembrolizumab; the trial could not formally test between-arm efficacy or survival."],
    ["39054491-orr-wk9", "echo307", "objective-response", "echo307Eff",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues), stopped early at 93 of 650 planned cisplatin-ineligible patients with untreated advanced urothelial carcinoma, investigator-assessed unconfirmed objective response rate based on week-nine scans only (Supplementary Table 1) at 64 days median follow-up was 27.3% (12 of 44; printed 95% CI 18.01 to 49.79) with epacadostat plus pembrolizumab versus 20.4% (10 of 49; printed 95% CI 11.76 to 38.63) with placebo plus pembrolizumab, with no formal statistical comparison."],
    ["39054491-cr", "echo307", "complete-response", "echo307Cr",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues), stopped early at 93 of 650 planned cisplatin-ineligible patients with untreated advanced urothelial carcinoma, unconfirmed complete response at 64 days median follow-up occurred in 2 of 44 patients (4.5%) with epacadostat plus pembrolizumab versus 1 of 49 (2.0%) with placebo plus pembrolizumab."],
    ["39054491-orr-cps-high", "echo307CpsHigh", "objective-response", "echo307Sub",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) among cisplatin-ineligible patients with untreated advanced urothelial carcinoma and PD-L1 CPS 10 or higher, investigator-assessed unconfirmed objective response rate at 64 days median follow-up was 36.0% (9 of 25) with epacadostat plus pembrolizumab versus 18.5% (5 of 27) with placebo plus pembrolizumab, with no formal subgroup test."],
    ["39054491-orr-cps-low", "echo307CpsLow", "objective-response", "echo307Sub",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) among cisplatin-ineligible patients with untreated advanced urothelial carcinoma and PD-L1 CPS below 10, investigator-assessed unconfirmed objective response rate at 64 days median follow-up was 26.3% (5 of 19) with epacadostat plus pembrolizumab versus 31.8% (7 of 22) with placebo plus pembrolizumab, with no formal subgroup test."],
    ["39054491-ae-any", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, any adverse event occurred in 39 of 43 treated patients (90.7%) with epacadostat plus pembrolizumab versus 43 of 49 (87.8%) with placebo plus pembrolizumab."],
    ["39054491-ae-tr-any", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, any treatment-related adverse event occurred in 25 of 43 treated patients (58.1%) with epacadostat plus pembrolizumab versus 29 of 49 (59.2%) with placebo plus pembrolizumab."],
    ["39054491-ae-grade3plus", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, grade 3 or higher adverse events occurred in 22 of 43 treated patients (51.2%) with epacadostat plus pembrolizumab versus 20 of 49 (40.8%) with placebo plus pembrolizumab."],
    ["39054491-ae-tr-grade3plus", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, grade 3 or higher treatment-related adverse events occurred in 9 of 43 treated patients (20.9%) with epacadostat plus pembrolizumab versus 7 of 49 (14.3%) with placebo plus pembrolizumab."],
    ["39054491-ae-sae", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, serious adverse events occurred in 13 of 43 treated patients (30.2%) with epacadostat plus pembrolizumab versus 13 of 49 (26.5%) with placebo plus pembrolizumab."],
    ["39054491-ae-tr-sae", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, serious treatment-related adverse events occurred in 3 of 43 treated patients (7.0%) with epacadostat plus pembrolizumab versus 5 of 49 (10.2%) with placebo plus pembrolizumab."],
    ["39054491-ae-discont", "echo307", "treatment-discontinuation", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, adverse events led to study drug discontinuation in 6 of 43 treated patients (14.0%) with epacadostat plus pembrolizumab versus 7 of 49 (14.3%) with placebo plus pembrolizumab."],
    ["39054491-ae-tr-discont", "echo307", "treatment-discontinuation", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, treatment-related adverse events led to study drug discontinuation in 5 of 43 treated patients (11.6%) with epacadostat plus pembrolizumab versus 2 of 49 (4.1%) with placebo plus pembrolizumab."],
    ["39054491-ae-immune", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, immune-related adverse events occurred in 7 of 43 treated patients with epacadostat plus pembrolizumab versus 5 of 49 with placebo plus pembrolizumab."],
    ["39054491-ae-death", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, death due to an adverse event occurred in 2 of 43 treated patients (4.7%) with epacadostat plus pembrolizumab versus 1 of 49 (2.0%) with placebo plus pembrolizumab."],
    ["39054491-ae-tr-death", "echo307", "adverse-event", "echo307Safe",
      "In ECHO-307/KEYNOTE-672 (Necchi and colleagues) for cisplatin-ineligible advanced urothelial carcinoma, treatment-related death due to an adverse event occurred in 0 of 43 treated patients with epacadostat plus pembrolizumab versus 0 of 49 with placebo plus pembrolizumab."],
  ],
});
