import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool533-trials-2026-12-18.json";
import { arms as hodgkinArms } from "./hodgkin-lymphoma/bindings";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 533 covers four trial result papers:
// - PMID 37855029 (Hokusai VTE Cancer post hoc thrombocytopenia analysis): mixed cancer-associated thrombosis supportive
//   care, with no matching oncology treatment slice; its 17 results remain unbound at paper level.
// - PMID 37883734 (Oesterheld et al., NMTRC003B vs COG ANBL0032): externally controlled eflornithine maintenance in
//   high-risk neuroblastoma (neuroblastoma-treatment).
// - PMID 37883739 (Luminari et al., RATHL long-term follow-up): 7.3-year follow-up in advanced Hodgkin lymphoma
//   (hodgkin-lymphoma), superseding chl-rathl-pfs and chl-rathl-os.
// - PMID 37903909 (Jo et al., KG4/2015): GV1001 + GM-CSF + GemCap vs GemCap in advanced PDAC (pancreatic-first).

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const obs = (id: string): InterventionItem => ({ kind: "observation", id });

const avd: InterventionItem[] = ["doxorubicin", "vinblastine", "dacarbazine"];
const abvd: InterventionItem[] = [...avd, "bleomycin"];
const rathlAdult = { cancer: "hodgkin-lymphoma", chlAge: ["18-60", "61-70", "71-75", "over-75"] } as const satisfies Situation;
const rathlAllPop = { ...rathlAdult, clinicalStage: ["II", "III", "IV"], chlSetting: ["advanced-untreated"] } as const satisfies Situation;
const rathlStage2Pop = { ...rathlAdult, clinicalStage: ["II"], chlSetting: ["advanced-untreated"] } as const satisfies Situation;
const rathlStage34Pop = { ...rathlAdult, clinicalStage: ["III", "IV"], chlSetting: ["advanced-untreated"] } as const satisfies Situation;
const rathlStage34Le60Pop = { cancer: "hodgkin-lymphoma", clinicalStage: ["III", "IV"], chlSetting: ["advanced-untreated"], chlAge: ["18-60"] } as const satisfies Situation;
const rathlPet2NegPop = hodgkinArms.rathl.population;
const rathlPet2PosPop = { ...rathlAdult, clinicalStage: ["II", "III", "IV"], chlSetting: ["advanced-after-abvd"], chlPetAfterAbvd: ["positive"] } as const satisfies Situation;
const rathlPet2ProgPop = { ...rathlAdult, clinicalStage: ["II", "III", "IV"], chlSetting: ["advanced-after-abvd"] } as const satisfies Situation;

const nblPop = {
  cancer: "neuroblastoma",
  nblSetting: ["high"],
  nblPhase: ["after-antibody"],
  nblPostAntibodyResponse: ["partial-or-better"],
} as const satisfies Situation;

const kg4Pop = {
  cancer: "pancreatic",
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1", "2"],
} as const satisfies Situation;
const kg4LaPop = { cancer: "pancreatic", resectability: ["locally-advanced"], performanceStatus: ["0-1", "2"] } as const satisfies Situation;
const kg4MetPop = { cancer: "pancreatic", resectability: ["metastatic"], performanceStatus: ["0-1", "2"] } as const satisfies Situation;
const kg4Ecog0Pop = { cancer: "pancreatic", resectability: ["locally-advanced", "metastatic"], performanceStatus: ["0-1"] } as const satisfies Situation;

const kg4Arm: InterventionItem[] = [strategy("gv1001-vaccine"), "sargramostim", "gemcitabine", "capecitabine"];
const gemCap: InterventionItem[] = ["gemcitabine", "capecitabine"];

const additions = {
  "neuroblastoma-treatment": {
    cohorts: [
      {
        id: "p533-dfmo-overall", trial: "nmtrc003", n: 944,
        overlapsWith: ["nbl-anbl0032", "nbl-matched"],
        description: "High-risk neuroblastoma in remission after anti-GD2 immunotherapy: 92 DFMO recipients from NMTRC003B and 852 eligible external controls from COG ANBL0032",
      },
      {
        id: "p533-dfmo-cr-ctrl", trial: "nmtrc003", containedIn: "p533-dfmo-overall",
        description: "Sensitivity population restricting ANBL0032 external controls to complete response at end of immunotherapy",
      },
      {
        id: "p533-dfmo-leadin", trial: "nmtrc003", containedIn: "p533-dfmo-overall",
        description: "Sensitivity population excluding ANBL0032 external controls with event-free survival dates within 123 days of immunotherapy end",
      },
      {
        id: "p533-dfmo-mice", trial: "nmtrc003", containedIn: "p533-dfmo-overall",
        description: "Sensitivity population using 100 multiply imputed matched datasets for missing ANBL0032 baseline covariates",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "hodgkin-lymphoma": {
    cohorts: [
      { id: "p533-rathl-eligible", trial: "rathl", n: 1201, containedIn: "chl-rathl", description: "Eligible registered patients in the RATHL 7.3-year follow-up analysis" },
      { id: "p533-rathl-pet2neg-pp", trial: "rathl", containedIn: "chl-rathl-negative", description: "RATHL PET2-negative patients who started their randomised allocation (per-protocol population)" },
      { id: "p533-rathl-pet2pos", trial: "rathl", n: 172, containedIn: "p533-rathl-eligible", description: "RATHL patients with a positive interim PET2 scan escalated to BEACOPP or BEACOPP-14" },
      { id: "p533-rathl-stage2", trial: "rathl", containedIn: "p533-rathl-eligible", description: "RATHL eligible patients with Ann Arbor stage II Hodgkin lymphoma" },
      { id: "p533-rathl-stage34", trial: "rathl", containedIn: "p533-rathl-eligible", description: "RATHL eligible patients with Ann Arbor stage III or IV Hodgkin lymphoma" },
      { id: "p533-rathl-stage34-le60", trial: "rathl", containedIn: "p533-rathl-stage34", description: "RATHL eligible patients aged 60 years or younger with stage III or IV Hodgkin lymphoma" },
    ],
    // Head claims chl-rathl-pfs and chl-rathl-os in hodgkin-lymphoma/claims.ts cite these updated cuts directly.
    bindings: [
      { result: "37883739-pet2neg-pfs-3y", ...hodgkinArms.rathl, endpoint: "progression-free-survival" },
      { result: "37883739-pet2neg-os-7y", ...hodgkinArms.rathl, endpoint: "overall-survival" },
    ],
    claims: [], defeaters: [],
  },
  "pancreatic-first": {
    cohorts: [
      { id: "p533-kg4-fas", trial: "kg4-2015", n: 148, description: "KG4/2015 full analysis set: 75 GV1001 patients (all eotaxin-high) and 73 control patients (36 eotaxin-high and 37 eotaxin-low)" },
      { id: "p533-kg4-pps", trial: "kg4-2015", containedIn: "p533-kg4-fas", description: "KG4/2015 per-protocol set" },
      { id: "p533-kg4-safety", trial: "kg4-2015", n: 142, containedIn: "p533-kg4-fas", description: "KG4/2015 safety set: 75 GV1001 and 67 control patients receiving at least one study dose" },
      { id: "p533-kg4-gv1001", trial: "kg4-2015", n: 75, containedIn: "p533-kg4-fas", description: "KG4/2015 GV1001 arm (all eotaxin-high)" },
      { id: "p533-kg4-control", trial: "kg4-2015", n: 73, containedIn: "p533-kg4-fas", description: "KG4/2015 control arm (36 eotaxin-high and 37 eotaxin-low)" },
      { id: "p533-kg4-tcell", trial: "kg4-2015", n: 35, containedIn: "p533-kg4-gv1001", description: "KG4/2015 GV1001 patients with blood samples for CD8+/CD4+ T-cell subpopulation analysis" },
      { id: "p533-kg4-protein", trial: "kg4-2015", n: 73, containedIn: "p533-kg4-fas", description: "KG4/2015 pretreatment protein-array correlative subset (49 GV1001 and 24 control samples)" },
      { id: "p533-kg4-sub-male", trial: "kg4-2015", n: 80, containedIn: "p533-kg4-fas", description: "KG4/2015 male subgroup (34 GV1001, 46 control)" },
      { id: "p533-kg4-sub-female", trial: "kg4-2015", n: 68, containedIn: "p533-kg4-fas", description: "KG4/2015 female subgroup (41 GV1001, 27 control)" },
      { id: "p533-kg4-sub-age-le65", trial: "kg4-2015", n: 88, containedIn: "p533-kg4-fas", description: "KG4/2015 age <=65 years subgroup (42 GV1001, 46 control)" },
      { id: "p533-kg4-sub-age-gt65", trial: "kg4-2015", n: 60, containedIn: "p533-kg4-fas", description: "KG4/2015 age >65 years subgroup (33 GV1001, 27 control)" },
      { id: "p533-kg4-sub-la", trial: "kg4-2015", n: 36, containedIn: "p533-kg4-fas", description: "KG4/2015 locally advanced PDAC subgroup (20 GV1001, 16 control)" },
      { id: "p533-kg4-sub-met", trial: "kg4-2015", n: 112, containedIn: "p533-kg4-fas", description: "KG4/2015 metastatic PDAC subgroup (55 GV1001, 57 control)" },
      { id: "p533-kg4-sub-ecog0", trial: "kg4-2015", n: 89, containedIn: "p533-kg4-fas", description: "KG4/2015 ECOG 0 subgroup (45 GV1001, 44 control)" },
      { id: "p533-kg4-sub-ecog12", trial: "kg4-2015", n: 59, containedIn: "p533-kg4-fas", description: "KG4/2015 ECOG 1 or 2 subgroup (30 GV1001, 29 control)" },
      { id: "p533-kg4-sub-head", trial: "kg4-2015", n: 71, containedIn: "p533-kg4-fas", description: "KG4/2015 pancreatic head tumour subgroup (39 GV1001, 32 control)" },
      { id: "p533-kg4-sub-others", trial: "kg4-2015", n: 77, containedIn: "p533-kg4-fas", description: "KG4/2015 body, tail or overlapping tumour subgroup (36 GV1001, 41 control)" },
      { id: "p533-kg4-sub-ca199-high", trial: "kg4-2015", n: 74, containedIn: "p533-kg4-fas", description: "KG4/2015 baseline CA 19-9 >379.9 IU/L subgroup (38 GV1001, 36 control)" },
      { id: "p533-kg4-sub-ca199-low", trial: "kg4-2015", n: 74, containedIn: "p533-kg4-fas", description: "KG4/2015 baseline CA 19-9 <=379.9 IU/L subgroup (37 GV1001, 37 control)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  dfmo: {
    slice: "neuroblastoma-treatment",
    intervention: ["eflornithine"],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Eflornithine maintenance after anti-GD2 immunotherapy",
    population: nblPop,
  },
  rathlAbvdVsAvd: {
    slice: "hodgkin-lymphoma",
    intervention: abvd,
    comparator: avd,
    comparatorKind: "active",
    regimen: "Continue ABVD versus omit bleomycin (AVD) after negative interim PET2",
    population: rathlPet2NegPop,
  },
  rathlAvdVsAbvd: {
    slice: "hodgkin-lymphoma",
    intervention: avd,
    comparator: abvd,
    comparatorKind: "active",
    regimen: "Omit bleomycin (AVD) versus continue ABVD after negative interim PET2",
    population: rathlPet2NegPop,
  },
  rathlPet2Pos: {
    slice: "hodgkin-lymphoma",
    intervention: [strategy("switch-to-escalated-beacopp")],
    comparator: [],
    comparatorKind: "none",
    regimen: "BEACOPP or BEACOPP-14 escalation after positive interim PET2",
    population: rathlPet2PosPop,
  },
  rathlPet2Prog: {
    slice: "hodgkin-lymphoma",
    intervention: [obs("deauville-4-to-5")],
    comparator: [obs("deauville-1-to-3")],
    comparatorKind: "active",
    population: rathlPet2ProgPop,
  },
  rathlAll: {
    slice: "hodgkin-lymphoma",
    intervention: [strategy("pet-guided-abvd")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Interim PET-adapted ABVD strategy",
    population: rathlAllPop,
  },
  rathlStage2: {
    slice: "hodgkin-lymphoma",
    intervention: [strategy("pet-guided-abvd")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Interim PET-adapted ABVD strategy",
    population: rathlStage2Pop,
  },
  rathlStage34: {
    slice: "hodgkin-lymphoma",
    intervention: [strategy("pet-guided-abvd")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Interim PET-adapted ABVD strategy",
    population: rathlStage34Pop,
  },
  rathlStage34Le60: {
    slice: "hodgkin-lymphoma",
    intervention: [strategy("pet-guided-abvd")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Interim PET-adapted ABVD strategy",
    population: rathlStage34Le60Pop,
  },
  kg4: {
    slice: "pancreatic-first",
    intervention: kg4Arm,
    comparator: gemCap,
    comparatorKind: "active",
    regimen: "GV1001 plus GM-CSF with gemcitabine and capecitabine versus gemcitabine and capecitabine",
    population: kg4Pop,
  },
  kg4La: {
    slice: "pancreatic-first",
    intervention: kg4Arm,
    comparator: gemCap,
    comparatorKind: "active",
    regimen: "GV1001 plus GM-CSF with gemcitabine and capecitabine versus gemcitabine and capecitabine",
    population: kg4LaPop,
  },
  kg4Met: {
    slice: "pancreatic-first",
    intervention: kg4Arm,
    comparator: gemCap,
    comparatorKind: "active",
    regimen: "GV1001 plus GM-CSF with gemcitabine and capecitabine versus gemcitabine and capecitabine",
    population: kg4MetPop,
  },
  kg4Ecog0: {
    slice: "pancreatic-first",
    intervention: kg4Arm,
    comparator: gemCap,
    comparatorKind: "active",
    regimen: "GV1001 plus GM-CSF with gemcitabine and capecitabine versus gemcitabine and capecitabine",
    population: kg4Ecog0Pop,
  },
  kg4Eotaxin: {
    slice: "pancreatic-first",
    intervention: [obs("baseline-serum-eotaxin")],
    comparator: [],
    comparatorKind: "none",
    population: kg4Pop,
  },
  kg4TcellProlif: {
    slice: "pancreatic-first",
    intervention: [obs("gv1001-tcell-proliferation-positive")],
    comparator: [obs("gv1001-tcell-proliferation-negative")],
    comparatorKind: "active",
    population: kg4Pop,
  },
  kg4Cd8Upreg: {
    slice: "pancreatic-first",
    intervention: [obs("cd8-tcell-upregulation")],
    comparator: [obs("no-cd8-tcell-upregulation")],
    comparatorKind: "active",
    population: kg4Pop,
  },
  kg4Cd8Base: {
    slice: "pancreatic-first",
    intervention: [obs("baseline-cd8-high")],
    comparator: [obs("baseline-cd8-low")],
    comparatorKind: "active",
    population: kg4Pop,
  },
  kg4Mmp2: {
    slice: "pancreatic-first",
    intervention: [obs("mmp2-high-expression")],
    comparator: [obs("mmp2-low-expression")],
    comparatorKind: "active",
    population: kg4Pop,
  },
  kg4Ctnna1: {
    slice: "pancreatic-first",
    intervention: [obs("catenin-alpha1-high-expression")],
    comparator: [obs("catenin-alpha1-low-expression")],
    comparatorKind: "active",
    population: kg4Pop,
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  dfmoExternal: "Patients came from separate studies without randomisation (single-arm NMTRC003B versus external COG ANBL0032 controls). Differences in era, transplant intensity, supportive care, socioeconomic factors and post-relapse treatment cannot be ruled out.",
  dfmoPsm: "Propensity score matching balanced the recorded baseline variables across 90 treated patients and 270 controls. Many of the original controls were left out because some of those details were missing. Unmeasured differences between the studies remain possible.",
  dfmoSens: "This sensitivity analysis addresses one potential source of selection or missing-data bias, but still compares non-randomised patients from separate studies.",
  rathlRand: "RATHL enrolled selected stage II patients alongside stages III and IV and did not compare directly against newer frontline regimens such as nivolumab plus AVD or brentuximab vedotin plus AVD.",
  rathlSub: "Subgroup analyses were reported only in Appendix Figure A4 without printed subgroup hazard ratios or interaction P values in the main text.",
  rathlSingle: "This cohort had no concurrent randomised comparator arm, so the rates describe outcomes under the RATHL strategy rather than a causal comparison.",
  rathlProg: "Interim PET2 status was observed during treatment rather than randomly assigned, and PET2-positive patients received escalated BEACOPP rather than continuing ABVD.",
  rathlSafety: "Second-malignancy and treatment-related death counts were secondary outcomes over extended follow-up and were not formally powered to prove a difference between ABVD and AVD.",
  kg4Main: "KG4/2015 was open label, used gemcitabine plus capecitabine rather than FOLFIRINOX or gemcitabine plus nab-paclitaxel as control, included 37 non-randomly assigned eotaxin-low patients in the control arm, and relied on a copula-graphic estimator because of heavy differential withdrawal of consent.",
  kg4Sub: "Exploratory subgroup analyses from Supplementary Table 4 had small arm sizes, no interaction tests, and no adjustment for multiple comparisons, alongside the non-random eotaxin-low control inclusion and differential censoring.",
  kg4Safety: "The trial was open label with a small safety set and compared against gemcitabine plus capecitabine rather than contemporary standard regimens.",
  kg4Bio: "This exploratory correlative biomarker analysis was performed in a small subset without external validation and cannot establish predictive utility.",
  kg4Response: "Immune response was measured after treatment started, so people had to live long enough to show one. The analysis was exploratory, small and not externally validated, and it cannot show that the response lengthened survival.",
  kg4Array: "Samples came from patients picked as good or poor responders, and markers were chosen because good responders had more of them. The survival differences are therefore likely to be overstated. The analysis was exploratory, small and not externally validated.",
};

export const pool533 = definePool({
  pool: 533,
  results: batch,
  additions,
  designs,
  limits,
  readings: [
    // ---- 37883734 (Oesterheld et al., NMTRC003B vs ANBL0032) ----
    ["37883734-efs-overall-hr", "dfmo", "event-free-survival", "dfmoExternal",
      "In NMTRC003B versus external COG ANBL0032 controls for high-risk neuroblastoma in remission after immunotherapy (92 DFMO versus 852 controls), eflornithine was associated with improved event-free survival (hazard ratio 0.50, 95% CI 0.29 to 0.84, P = 0.008)."],
    ["37883734-efs-overall-4y", "dfmo", "event-free-survival", "dfmoExternal",
      "In NMTRC003B versus external COG ANBL0032 controls for high-risk neuroblastoma in remission after immunotherapy, 4-year event-free survival from the end of immunotherapy was 84% with eflornithine (n = 92) versus 72% in controls (n = 852)."],
    ["37883734-os-overall-hr", "dfmo", "overall-survival", "dfmoExternal",
      "In NMTRC003B versus external COG ANBL0032 controls for high-risk neuroblastoma in remission after immunotherapy (92 DFMO versus 852 controls), eflornithine was associated with improved overall survival (hazard ratio 0.38, 95% CI 0.19 to 0.76, P = 0.007)."],
    ["37883734-os-overall-4y", "dfmo", "overall-survival", "dfmoExternal",
      "In NMTRC003B versus external COG ANBL0032 controls for high-risk neuroblastoma in remission after immunotherapy, 4-year overall survival from the end of immunotherapy was 96% with eflornithine (n = 92) versus 84% in controls (n = 852)."],
    ["37883734-efs-psm-hr", "dfmo", "event-free-survival", "dfmoPsm",
      "In 3:1 propensity score-matched cohorts from NMTRC003B and COG ANBL0032 (90 eflornithine versus 270 controls), eflornithine was associated with improved event-free survival (hazard ratio 0.48, 95% CI 0.27 to 0.85, P = 0.01)."],
    ["37883734-efs-psm-4y", "dfmo", "event-free-survival", "dfmoPsm",
      "In propensity score-matched cohorts from NMTRC003B and COG ANBL0032, 4-year event-free survival was 84% with eflornithine (n = 90) versus 73% in matched controls (n = 270)."],
    ["37883734-os-psm-hr", "dfmo", "overall-survival", "dfmoPsm",
      "In propensity score-matched cohorts from NMTRC003B and COG ANBL0032 (90 eflornithine versus 270 controls), eflornithine was associated with improved overall survival (hazard ratio 0.32, 95% CI 0.15 to 0.70, P = 0.005)."],
    ["37883734-os-psm-4y", "dfmo", "overall-survival", "dfmoPsm",
      "In propensity score-matched cohorts from NMTRC003B and COG ANBL0032, 4-year overall survival was 96% with eflornithine (n = 90) versus 84% in matched controls (n = 270)."],
    ["37883734-efs-cr-ctrl-hr", "dfmo", "event-free-survival", "dfmoSens",
      "In the NMTRC003B versus COG ANBL0032 sensitivity analysis excluding controls with VGPR or PR at end of immunotherapy, the event-free survival hazard ratio for eflornithine was 0.50 (95% CI 0.30 to 0.85, P = 0.01)."],
    ["37883734-efs-leadin-123d-hr", "dfmo", "event-free-survival", "dfmoSens",
      "In the NMTRC003B versus COG ANBL0032 sensitivity analysis excluding controls with event-free survival dates within 123 days of immunotherapy end, the event-free survival hazard ratio for eflornithine was 0.57 (95% CI 0.34 to 0.96, P = 0.03)."],
    ["37883734-efs-mice-hr", "dfmo", "event-free-survival", "dfmoSens",
      "In the NMTRC003B versus COG ANBL0032 multiple-imputation sensitivity analysis across 100 matched datasets, the pooled event-free survival hazard ratio for eflornithine was 0.49 (95% CI 0.27 to 0.88, P = 0.02)."],

    // ---- 37883739 (Luminari et al., RATHL long-term follow-up) ----
    ["37883739-pet2neg-pfs-3y-pp", "rathlAbvdVsAvd", "progression-free-survival", "rathlRand",
      "In the RATHL per-protocol analysis of PET2-negative patients at 7.3 years median follow-up, the 3-year progression-free survival difference between continued ABVD and AVD was 1.0 percentage points (95% CI -3.4 to 4.5), within the 5% non-inferiority margin."],
    ["37883739-pet2neg-pfs-hr", "rathlAvdVsAbvd", "progression-free-survival", "rathlRand",
      "In RATHL among 933 PET2-negative patients at 7.3 years median follow-up, omitting bleomycin (AVD) versus continuing ABVD showed a progression-free survival hazard ratio of 1.10 (95% CI 0.82 to 1.47, which crosses no effect)."],
    ["37883739-pet2neg-pfs-7y", "rathlAbvdVsAvd", "progression-free-survival", "rathlRand",
      "In RATHL among 933 PET2-negative patients at 7.3 years median follow-up, 7-year progression-free survival was 81% (95% CI 76.9 to 84.4) with continued ABVD versus 79.2% (95% CI 75.1 to 82.8) with AVD."],
    ["37883739-pet2neg-pfs-subgroups", "rathlAbvdVsAvd", "progression-free-survival", "rathlSub",
      "In RATHL among 933 PET2-negative patients, subgroup analyses of progression-free survival by stage, International Prognostic Score, bulky disease and B symptoms did not indicate significant interactions with treatment arm."],
    ["37883739-pet2neg-os-hr", "rathlAvdVsAbvd", "overall-survival", "rathlRand",
      "In RATHL among 933 PET2-negative patients at 7.3 years median follow-up, omitting bleomycin (AVD) versus continuing ABVD showed an overall survival hazard ratio of 0.84 (95% CI 0.51 to 1.37, which crosses no effect)."],
    ["37883739-pet2neg-sm-7y", "rathlAbvdVsAvd", "second-primary", "rathlSafety",
      "In RATHL among 933 PET2-negative patients at 7.3 years median follow-up, the 7-year cumulative incidence of second malignancies was 5.1% (95% CI 3.2 to 8.1) with ABVD and 5.8% (95% CI 3.8 to 9.0) with AVD."],
    ["37883739-pet2neg-sm-preprog-7y", "rathlAbvdVsAvd", "second-primary", "rathlSafety",
      "In RATHL among 933 PET2-negative patients treating progression as a competing risk, the 7-year cumulative incidence of pre-progression second malignancies was 3.7% (95% CI 2.2 to 6.2) with ABVD and 4.0% (95% CI 2.4 to 6.6) with AVD."],
    ["37883739-pet2neg-trd", "rathlAbvdVsAvd", "adverse-event", "rathlSafety",
      "In RATHL among 933 PET2-negative patients at 7.3 years median follow-up, 8 treatment-related deaths occurred in the continued ABVD arm versus 1 in the AVD arm."],
    ["37883739-pet2pos-pfs-7y", "rathlPet2Pos", "progression-free-survival", "rathlSingle",
      "In RATHL among 172 PET2-positive patients escalated to BEACOPP or BEACOPP-14, 7-year progression-free survival was 65.9% (95% CI 58.1 to 72.6)."],
    ["37883739-pet2pos-os-7y", "rathlPet2Pos", "overall-survival", "rathlSingle",
      "In RATHL among 172 PET2-positive patients escalated to BEACOPP or BEACOPP-14, 7-year overall survival was 83.2% (95% CI 76.2 to 88.3)."],
    ["37883739-pet2pos-sm-7y", "rathlPet2Pos", "second-primary", "rathlSingle",
      "In RATHL among 172 PET2-positive patients escalated to BEACOPP or BEACOPP-14, the 7-year cumulative incidence of second malignancies was 2.5% (95% CI 0.8 to 7.7)."],
    ["37883739-pet2pos-sm-preprog-7y", "rathlPet2Pos", "second-primary", "rathlSingle",
      "In RATHL among 172 PET2-positive patients escalated to BEACOPP or BEACOPP-14, the 7-year cumulative incidence of pre-progression second malignancies was 1.3% (95% CI 0.3 to 5.1)."],
    ["37883739-pet2pos-vs-neg-pfs-hr", "rathlPet2Prog", "progression-free-survival", "rathlProg",
      "In RATHL at 7.3 years median follow-up, a positive interim PET2 scan was associated with inferior progression-free survival after baseline adjustment (hazard ratio 2.03, 95% CI 1.50 to 2.75, P < 0.001)."],
    ["37883739-pet2pos-vs-neg-os-hr", "rathlPet2Prog", "overall-survival", "rathlProg",
      "In RATHL at 7.3 years median follow-up, a positive interim PET2 scan was associated with inferior overall survival after baseline adjustment (hazard ratio 2.90, 95% CI 1.82 to 4.64, P < 0.001)."],
    ["37883739-all-pfs-7y", "rathlAll", "progression-free-survival", "rathlSingle",
      "Across all 1,201 eligible patients in RATHL at 7.3 years median follow-up, 7-year progression-free survival was 78.2% (95% CI 75.6 to 80.5)."],
    ["37883739-all-os-7y", "rathlAll", "overall-survival", "rathlSingle",
      "Across all 1,201 eligible patients in RATHL at 7.3 years median follow-up, 7-year overall survival was 91.6% (95% CI 89.7 to 93.2)."],
    ["37883739-stage2-pfs-7y", "rathlStage2", "progression-free-survival", "rathlSingle",
      "In RATHL patients with stage II Hodgkin lymphoma at 7.3 years median follow-up, 7-year progression-free survival was 84.7% (95% CI 81.0 to 87.7)."],
    ["37883739-stage2-os-7y", "rathlStage2", "overall-survival", "rathlSingle",
      "In RATHL patients with stage II Hodgkin lymphoma at 7.3 years median follow-up, 7-year overall survival was 95.6% (95% CI 93.2 to 97.2)."],
    ["37883739-stage34-pfs-7y", "rathlStage34", "progression-free-survival", "rathlSingle",
      "In RATHL patients with stage III or IV Hodgkin lymphoma at 7.3 years median follow-up, 7-year progression-free survival was 73.4% (95% CI 69.7 to 76.8)."],
    ["37883739-stage34-os-7y", "rathlStage34", "overall-survival", "rathlSingle",
      "In RATHL patients with stage III or IV Hodgkin lymphoma at 7.3 years median follow-up, 7-year overall survival was 88.7% (95% CI 85.7 to 91.0)."],
    ["37883739-stage34-le60-pfs-7y", "rathlStage34Le60", "progression-free-survival", "rathlSingle",
      "In RATHL patients aged 60 years or younger with stage III or IV Hodgkin lymphoma, 7-year progression-free survival was 75.5% (95% CI 71.7 to 78.8)."],
    ["37883739-stage34-le60-os-7y", "rathlStage34Le60", "overall-survival", "rathlSingle",
      "In RATHL patients aged 60 years or younger with stage III or IV Hodgkin lymphoma, 7-year overall survival was 91.4% (95% CI 88.6 to 93.5)."],

    // ---- 37903909 (Jo et al., KG4/2015 GV1001 in PDAC) ----
    ["37903909-os-fas", "kg4", "overall-survival", "kg4Main",
      "In KG4/2015 for previously untreated advanced pancreatic ductal adenocarcinoma (full analysis set, n = 148), median overall survival was 11.3 months (95% CI 8.6 to 14.0) with GV1001 plus gemcitabine and capecitabine versus 7.5 months (95% CI 5.1 to 10.0) with gemcitabine and capecitabine alone (P = 0.021). Only 36 of the 73 control patients were randomly assigned."],
    ["37903909-os-pps", "kg4", "overall-survival", "kg4Main",
      "In the KG4/2015 per-protocol population for advanced pancreatic ductal adenocarcinoma, median overall survival was 11.3 months (95% CI 8.3 to 14.3) with GV1001 plus gemcitabine and capecitabine versus 7.5 months (95% CI 4.9 to 10.2) in the control group (P = 0.031)."],
    ["37903909-ttp-fas", "kg4", "clinical-progression", "kg4Main",
      "In KG4/2015 for advanced pancreatic ductal adenocarcinoma (full analysis set, n = 148), median time to progression was 7.3 months (95% CI 5.0 to 9.7) with GV1001 plus gemcitabine and capecitabine versus 4.5 months (95% CI 3.2 to 5.8) in the control group (P = 0.021)."],
    ["37903909-ttp-pps", "kg4", "clinical-progression", "kg4Main",
      "In the KG4/2015 per-protocol population for advanced pancreatic ductal adenocarcinoma, median time to progression was 7.2 months (95% CI 4.9 to 9.6) with GV1001 plus gemcitabine and capecitabine versus 4.6 months (95% CI 2.9 to 6.2) in the control group (P = 0.034)."],
    ["37903909-pfs-fas", "kg4", "progression-free-survival", "kg4Main",
      "In KG4/2015 for advanced pancreatic ductal adenocarcinoma (full analysis set, n = 148), median progression-free survival was 7.3 months (95% CI 5.1 to 9.6) with GV1001 plus gemcitabine and capecitabine versus 4.6 months (95% CI 3.5 to 5.7) in the control group (P = 0.016)."],
    ["37903909-orr-fas", "kg4", "objective-response", "kg4Main",
      "In KG4/2015 for advanced pancreatic ductal adenocarcinoma, objective response rate did not differ between GV1001 plus gemcitabine and capecitabine (20 of 75, 26.7%) and gemcitabine and capecitabine alone (20 of 73, 27.4%; P = 0.920)."],
    ["37903909-any-ae", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), any adverse event occurred in 75 of 75 patients (100%) with GV1001 plus gemcitabine and capecitabine versus 65 of 67 patients (97.01%) in the control group (P = 0.221)."],
    ["37903909-ae-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related adverse events occurred in 58 of 75 patients (77.3%) with GV1001 plus gemcitabine and capecitabine versus 49 of 67 patients (73.1%) in the control group (P = 0.562)."],
    ["37903909-ae-discontinuation", "kg4", "treatment-discontinuation", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), treatment-related adverse events led to discontinuation in 12 of 75 patients (16.0%) with GV1001 plus gemcitabine and capecitabine versus 13 of 67 patients (19.4%) in the control group (P = 0.595)."],
    ["37903909-ae-death", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), treatment-related adverse events led to death in 2 of 75 patients (2.7%) with GV1001 plus gemcitabine and capecitabine versus 4 of 67 patients (6.0%) in the control group (P = 0.421)."],
    ["37903909-ae-neutropenia-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related neutropenia occurred in 43 of 75 patients (57.3%) with GV1001 plus gemcitabine and capecitabine versus 34 of 67 patients (50.8%) in the control group."],
    ["37903909-ae-anaemia-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related anaemia occurred in 12 of 75 patients (16.0%) with GV1001 plus gemcitabine and capecitabine versus 9 of 67 patients (13.4%) in the control group."],
    ["37903909-ae-thrombocytopenia-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related thrombocytopenia occurred in 7 of 75 patients (9.3%) with GV1001 plus gemcitabine and capecitabine versus 9 of 67 patients (13.4%) in the control group."],
    ["37903909-ae-leukopenia-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related leukopenia occurred in 9 of 75 patients (12.0%) with GV1001 plus gemcitabine and capecitabine versus 6 of 67 patients (9.0%) in the control group."],
    ["37903909-ae-febrile-neutropenia-g3plus", "kg4", "adverse-event", "kg4Safety",
      "In the KG4/2015 safety set (n = 142), grade 3 or higher treatment-related febrile neutropenia occurred in 1 of 75 patients (1.3%) with GV1001 plus gemcitabine and capecitabine versus 1 of 67 patients (1.5%) in the control group."],
    // OS subgroups from Supplementary Table 4 (all 12 strata)
    ["37903909-os-sub-male", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 male subgroup, median overall survival was 11.7 months (95% CI 8.1 to 15.3; n = 34) with GV1001 plus gemcitabine and capecitabine versus 8.9 months (95% CI 4.9 to 12.9; n = 46) in the control group (P = 0.149)."],
    ["37903909-os-sub-female", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 female subgroup, median overall survival was 9.9 months (95% CI 5.7 to 14.2; n = 41) with GV1001 plus gemcitabine and capecitabine versus 6.1 months (95% CI 3.9 to 8.4; n = 27) in the control group (P = 0.059)."],
    ["37903909-os-sub-age-le65", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 subgroup aged 65 years or younger, median overall survival was 11.4 months (95% CI 8 to 14.9; n = 42) with GV1001 plus gemcitabine and capecitabine versus 7.2 months (95% CI 3.9 to 10.4; n = 46) in the control group (P = 0.036)."],
    ["37903909-os-sub-age-gt65", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 subgroup aged over 65 years, median overall survival was 9.9 months (95% CI 5.7 to 14.2; n = 33) with GV1001 plus gemcitabine and capecitabine versus 8.1 months (95% CI 4.5 to 11.6; n = 27) in the control group (P = 0.256)."],
    ["37903909-os-sub-la", "kg4La", "overall-survival", "kg4Sub",
      "In the KG4/2015 locally advanced pancreatic ductal adenocarcinoma subgroup, median overall survival was 15.2 months (95% CI 7.1 to 23.3; n = 20) with GV1001 plus gemcitabine and capecitabine versus 10.9 months (95% CI 0.4 to 21.4; n = 16) in the control group (P = 0.261)."],
    ["37903909-os-sub-met", "kg4Met", "overall-survival", "kg4Sub",
      "In the KG4/2015 metastatic pancreatic ductal adenocarcinoma subgroup, median overall survival was 9.9 months (95% CI 7.4 to 12.5; n = 55) with GV1001 plus gemcitabine and capecitabine versus 5.8 months (95% CI 3.9 to 7.8; n = 57) in the control group (P = 0.006)."],
    ["37903909-os-sub-ecog0", "kg4Ecog0", "overall-survival", "kg4Sub",
      "In the KG4/2015 ECOG 0 subgroup, median overall survival was 11.3 months (95% CI 6.6 to 16; n = 45) with GV1001 plus gemcitabine and capecitabine versus 8 months (95% CI 5.1 to 11; n = 44) in the control group (P = 0.127)."],
    ["37903909-os-sub-ecog12", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 ECOG 1 or 2 subgroup, median overall survival was 11.1 months (95% CI 7.7 to 14.6; n = 30) with GV1001 plus gemcitabine and capecitabine versus 5.2 months (95% CI 1.6 to 8.7; n = 29) in the control group (P = 0.010)."],
    ["37903909-os-sub-head", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 pancreatic head primary tumour subgroup, median overall survival was 11.4 months (95% CI 8 to 14.7; n = 39) with GV1001 plus gemcitabine and capecitabine versus 8.5 months (95% CI 5.5 to 11.5; n = 32) in the control group (P = 0.104)."],
    ["37903909-os-sub-others", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 non-head primary tumour subgroup (body, tail or overlapping), median overall survival was 11.1 months (95% CI 5.8 to 16.4; n = 36) with GV1001 plus gemcitabine and capecitabine versus 5.7 months (95% CI 2.4 to 9; n = 41) in the control group (P = 0.045)."],
    ["37903909-os-sub-ca199-high", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 subgroup with baseline CA 19-9 above 379.9 IU/L, median overall survival was 9.9 months (95% CI 7.2 to 12.7; n = 38) with GV1001 plus gemcitabine and capecitabine versus 7.2 months (95% CI 4.4 to 9.9; n = 36) in the control group (P = 0.082)."],
    ["37903909-os-sub-ca199-low", "kg4", "overall-survival", "kg4Sub",
      "In the KG4/2015 subgroup with baseline CA 19-9 at or below 379.9 IU/L, median overall survival was 14.4 months (95% CI 7.8 to 21; n = 37) with GV1001 plus gemcitabine and capecitabine versus 8.9 months (95% CI 5.3 to 12.6; n = 37) in the control group (P = 0.067)."],
    // Biomarker / correlative analyses
    ["37903909-eotaxin-os-gv1001", "kg4Eotaxin", "overall-survival", "kg4Bio",
      "In KG4/2015 multivariate Cox analysis of the GV1001 arm (n = 75), baseline serum eotaxin level was not significantly associated with overall survival (hazard ratio 1.012, 95% CI 0.999 to 1.024, P = 0.065)."],
    ["37903909-eotaxin-os-control", "kg4Eotaxin", "overall-survival", "kg4Bio",
      "In KG4/2015 multivariate Cox analysis of the control arm (n = 73), baseline serum eotaxin level was not significantly associated with overall survival (hazard ratio 1.007, 95% CI 0.997 to 1.017, P = 0.160)."],
    ["37903909-tcell-prolif-os", "kg4TcellProlif", "overall-survival", "kg4Response",
      "In the KG4/2015 GV1001 arm (n = 75), median overall survival did not differ significantly between patients with positive T-cell proliferation (12.3 months, n = 35) and negative T-cell proliferation (10.6 months, n = 40; P = 0.317)."],
    ["37903909-cd8-upreg-os", "kg4Cd8Upreg", "overall-survival", "kg4Response",
      "In 35 KG4/2015 GV1001 patients with T-cell subpopulation data, CD8+ T-cell upregulation was associated with longer median overall survival (15.3 months in 21 patients versus 8.4 months in 14 patients without upregulation, P = 0.012)."],
    ["37903909-cd8-baseline-os", "kg4Cd8Base", "overall-survival", "kg4Bio",
      "In 35 KG4/2015 GV1001 patients with T-cell subpopulation data, median overall survival did not differ by baseline CD8+ level (11.7 months in 17 high versus 11.8 months in 18 low, P = 0.512)."],
    ["37903909-mmp2-os", "kg4Mmp2", "overall-survival", "kg4Array",
      "In the KG4/2015 protein-array subset, high pretreatment MMP-2 expression was associated with longer median overall survival (16.5 versus 9.2 months, P = 0.005)."],
    ["37903909-mmp2-pfs", "kg4Mmp2", "progression-free-survival", "kg4Array",
      "In the KG4/2015 protein-array subset, high pretreatment MMP-2 expression was associated with longer median progression-free survival (10.4 versus 3.3 months, P = 0.001)."],
    ["37903909-ctnna1-os", "kg4Ctnna1", "overall-survival", "kg4Array",
      "In the KG4/2015 protein-array subset, median overall survival was 16.5 months with high versus 9.2 months with low pretreatment Catenin-alpha1 expression (P = 0.035, above the 0.005 Bonferroni threshold)."],
    ["37903909-ctnna1-pfs", "kg4Ctnna1", "progression-free-survival", "kg4Array",
      "In the KG4/2015 protein-array subset, high pretreatment Catenin-alpha1 expression was associated with longer median progression-free survival (10.3 versus 3.5 months, P = 0.001)."],
    ["37903909-mmp2-os-cox", "kg4Mmp2", "overall-survival", "kg4Array",
      "In KG4/2015 multivariate Cox analysis of 49 GV1001 samples, high pretreatment MMP-2 had an overall survival hazard ratio of 0.37 (95% CI 0.18 to 0.76, P = 0.007, above the 0.005 Bonferroni threshold)."],
    ["37903909-ctnna1-pfs-cox", "kg4Ctnna1", "progression-free-survival", "kg4Array",
      "In KG4/2015 multivariate Cox analysis of 49 GV1001 samples, high pretreatment Catenin-alpha1 was associated with longer progression-free survival (hazard ratio 0.37, 95% CI 0.20 to 0.68, P = 0.002)."],
  ],
  rules: {
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      // Confounding is a doubt about an effect. The sensitivity analyses are rates, and their limitation already says it.
      if (r.id.startsWith("37883734-") && r.kind === "relative-effect" && !descriptiveAnalysis(r)) {
        notes.confounded = c.limit;
      }
      return notes;
    },
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (c.design.slice === "neuroblastoma-treatment") {
        return r.kind === "relative-effect" && !descriptiveAnalysis(r) ? "effect" : "rate";
      }
      if (r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic") return "prognosis";
      if (r.groupBasis === "single-group") return "rate";
      if (descriptiveAnalysis(r) || r.kind === "effect-modification-claim") return "rate";
      // Half the KG4/2015 control arm was not randomised, so its arm comparisons describe what was seen.
      if (r.id === "37883739-pet2neg-pfs-7y" || r.id.startsWith("37903909-")) return "rate";
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (r.endpointType === "safety") {
        return r.groupBasis === "single-group" ? "single-arm" : "rate-description";
      }
      if (c.design.slice === "neuroblastoma-treatment") {
        return r.kind === "relative-effect" ? "observational-comparison" : "rate-description";
      }
      if (r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic") return "prognostic-association";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.id.startsWith("37903909-") && r.groupBasis === "assigned-treatment") {
        // 37 eotaxin-low patients joined the control arm without randomisation, in the whole set and in every subgroup.
        return "observational-comparison";
      }
      if (r.subgroup || r.kind === "effect-modification-claim") return "randomized-subgroup";
      if (r.id === "37883739-pet2neg-pfs-7y") return "rate-description";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This group had no concurrent randomised control arm.",
    },
  },
});
