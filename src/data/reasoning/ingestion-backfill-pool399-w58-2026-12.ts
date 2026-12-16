import batch from "../paper-results-fulltext-pool399-w58-2026-12.json";
import { anyFirst } from "./cll-treatment/situations";
import { definePool } from "./ingestion-pool";

// Pool 399 (wave 2026-12-w58):
// - PMID 34826411 (PMC9326222): Soumerai et al., Lancet Haematol 2021 (BOVen, NCT03824483),
//   multicentre single-arm phase 2 trial of zanubrutinib, obinutuzumab, and venetoclax with
//   MRD-driven discontinuation in previously untreated CLL/SLL. Headline efficacy, PFS, and
//   safety rows bind into cll-treatment as uncontrolled single-arm rate/safety claims; MRD
//   depth, assay concordance, and post-hoc delta-MRD400 biomarker kinetics remain unbound
//   in the JSON. Formal overall survival was not estimated (two early deaths occurred in
//   cycle 1: fatal intracranial haemorrhage after IV heparin for pulmonary emboli, and
//   metastatic adenocarcinoma opting for hospice). Uncached supplement PDF skipped (backfill gap).
// - PMID 35118423 (PMC8809887): Vanhersecke et al., Nature Cancer 2021, retrospective
//   pan-tumour biomarker study of mature tertiary lymphoid structures across discovery
//   (NCT02534649, n = 328) and two external validation cohorts (n = 131 and MATCH-R
//   NCT02517892, n = 81) treated with anti-PD-1/PD-L1 antibodies. Covers 11+ solid tumour
//   histotypes without treatment-arm comparisons and has no single matching oncology slice;
//   kept unbound in the JSON. Uncached supplement PDF and XLSX skipped (backfill gap).
export const pool399 = definePool({
  pool: 399,
  results: batch,
  prefix: "p399-boven-",
  additions: {
    "cll-treatment": {
      cohorts: [
        {
          id: "p399-boven-itt",
          description: "BOVen phase two primary cohort: previously untreated CLL or SLL patients enrolled and treated (intention-to-treat and safety population).",
          n: 39,
        },
        {
          id: "p399-boven-pp",
          description: "BOVen per-protocol efficacy population receiving at least two cycles with MRD and response assessment.",
          containedIn: "p399-boven-itt",
          n: 37,
        },
        {
          id: "p399-boven-umrd-stopped",
          description: "BOVen patients who met the prespecified undetectable MRD endpoint in blood and bone marrow and discontinued therapy.",
          containedIn: "p399-boven-pp",
          n: 33,
        },
        {
          id: "p399-boven-pb-umrd",
          description: "BOVen patients achieving peripheral blood undetectable MRD by flow cytometry.",
          containedIn: "p399-boven-pp",
          n: 35,
        },
        {
          id: "p399-boven-bm-umrd-seq",
          description: "BOVen patients achieving bone marrow undetectable MRD by flow cytometry with concurrent immunosequencing.",
          containedIn: "p399-boven-pp",
          n: 30,
        },
        {
          id: "p399-boven-surveillance-seq",
          description: "BOVen patients who discontinued therapy after undetectable MRD and underwent post-treatment immunosequencing surveillance.",
          containedIn: "p399-boven-umrd-stopped",
          n: 31,
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs: {
    boven: {
      slice: "cll-treatment",
      population: anyFirst,
      intervention: [
        "zanubrutinib",
        "obinutuzumab",
        "venetoclax",
        { kind: "strategy", id: "mrd-guided-duration" },
      ],
      comparator: [],
      comparatorKind: "none",
      regimen: "BOVen (zanubrutinib, obinutuzumab, and venetoclax) with MRD-guided treatment discontinuation",
    },
  },
  limits: {
    primarySurrogate: "Small cohort at two US academic centres; undetectable minimal residual disease is a surrogate endpoint and randomised data are needed to establish progression-free or overall survival benefit against standard first-line regimens.",
    perProtocolResponse: "Per-protocol analysis excludes two enrolled patients who did not reach two cycles (one fatal intracranial haemorrhage and one metastatic adenocarcinoma); responses were investigator-assessed without a concurrent comparator.",
    immaturePfs: "Follow-up remains short and median progression-free survival was not reached, so long-term durability after MRD-guided discontinuation is not yet established.",
    safetySmall: "Small safety cohort at two US academic centres; all-cause events are tabulated irrespective of attribution, and rare or late toxicities cannot be excluded.",
    neutropeniaConflict: "Small safety cohort at two US academic centres; Results prose prints a discrepant numerator alongside the percentage whereas Table Two lists grade three and grade four events summing to seven patients, matching the abstract.",
  },
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: () => "single-arm",
    uncontrolled: {
      when: () => true,
      note: "Single-arm phase two trial with no concurrent control arm. ",
    },
  },
  readings: [
    [
      "umrd-pp",
      "boven",
      "mrd-negativity",
      "primarySurrogate",
      "In the single-arm phase two BOVen study, 33 of 37 per-protocol patients (89%, 95% CI 75 to 97) achieved undetectable minimal residual disease in both peripheral blood and bone marrow.",
    ],
    [
      "umrd-itt",
      "boven",
      "mrd-negativity",
      "primarySurrogate",
      "In the BOVen intention-to-treat population, 33 of 39 patients (85%, 95% CI 70 to 94) achieved undetectable minimal residual disease in both peripheral blood and bone marrow.",
    ],
    [
      "orr",
      "boven",
      "objective-response",
      "perProtocolResponse",
      "In the BOVen per-protocol population, all 37 of 37 evaluable patients (100%) achieved an investigator-assessed overall response.",
    ],
    [
      "cr-cri",
      "boven",
      "complete-response",
      "perProtocolResponse",
      "In the BOVen per-protocol population, 21 of 37 evaluable patients (57%) achieved a complete response or complete response with incomplete marrow recovery.",
    ],
    [
      "pfs",
      "boven",
      "progression-free-survival",
      "immaturePfs",
      "In the BOVen trial, median progression-free survival was not reached after a median follow-up of 25.8 months, with one patient experiencing progressive disease.",
    ],
    [
      "ae-neutropenia-g3plus",
      "boven",
      "adverse-event",
      "neutropeniaConflict",
      "In the BOVen safety population of 39 patients, grade three or worse all-cause neutropenia occurred in 18% of patients.",
    ],
    [
      "ae-thrombocytopenia-g3",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three all-cause thrombocytopenia occurred in 3 of 39 patients (8%).",
    ],
    [
      "ae-rash-g3",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three all-cause rash occurred in 3 of 39 patients (8%).",
    ],
    [
      "ae-lung-infection-g3",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three all-cause lung infection occurred in 3 of 39 patients (8%).",
    ],
    [
      "ae-irr-g34",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three or four infusion-related reactions occurred in 2 of 39 patients (5%).",
    ],
    [
      "ae-febrile-neutropenia-g3",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three febrile neutropenia occurred in 1 of 39 patients (3%).",
    ],
    [
      "ae-heart-failure-g3",
      "boven",
      "cardiac-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade three heart failure occurred in 1 of 39 patients (3%).",
    ],
    [
      "ae-afib-g1",
      "boven",
      "cardiac-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, grade one atrial fibrillation occurred in one of 39 patients (3%), in a patient with prior paroxysmal atrial fibrillation.",
    ],
    [
      "ae-ich-g5",
      "boven",
      "adverse-event",
      "safetySmall",
      "In the BOVen safety population of 39 patients, fatal intracranial haemorrhage occurred in 1 of 39 patients (3%) on day one of cycle one after intravenous heparin for pulmonary emboli.",
    ],
    [
      "tls-events",
      "boven",
      "adverse-event",
      "safetySmall",
      "In BOVen, none of the 37 evaluable patients developed laboratory or clinical tumour lysis syndrome during venetoclax ramp-up after two lead-in cycles of zanubrutinib and obinutuzumab.",
    ],
  ],
});
