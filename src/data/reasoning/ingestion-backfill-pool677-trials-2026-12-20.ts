import batch from "../paper-results-fulltext-pool677-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis } from "./ingestion-pool";

export const pool677 = definePool({
  pool: 677,
  results: batch,
  designs: {
    cll14: {
      slice: "cll-treatment",
      population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"] },
      intervention: ["venetoclax", "obinutuzumab"],
      comparator: ["chlorambucil", "obinutuzumab"],
      comparatorKind: "active",
    },
    cll14Tp53: {
      slice: "cll-treatment",
      population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllTp53Status: ["del17p-or-tp53-mutated"] },
      intervention: ["venetoclax", "obinutuzumab"],
      comparator: ["chlorambucil", "obinutuzumab"],
      comparatorKind: "active",
    },
    cll14Mighv: {
      slice: "cll-treatment",
      population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllIghvStatus: ["mutated"] },
      intervention: ["venetoclax", "obinutuzumab"],
      comparator: ["chlorambucil", "obinutuzumab"],
      comparatorKind: "active",
    },
    cll14Uighv: {
      slice: "cll-treatment",
      population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllIghvStatus: ["unmutated"] },
      intervention: ["venetoclax", "obinutuzumab"],
      comparator: ["chlorambucil", "obinutuzumab"],
      comparatorKind: "active",
    },
    sympaticoSri: {
      slice: "indolent-mantle-lymphoma",
      population: {
        cancer: "mantle-cell-lymphoma",
        performanceStatus: ["0-1", "2"],
        mclLine: ["relapsed-refractory"],
        mclPriorTargeted: ["no-btk-or-bcl2-inhibitor"],
      },
      intervention: ["ibrutinib", "venetoclax"],
      comparator: [],
      comparatorKind: "none",
    },
    npcNedaplatin: {
      slice: "nasopharyngeal-carcinoma",
      population: { cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"] },
      intervention: ["nedaplatin", { kind: "radiotherapy", id: "definitive-radiotherapy" }],
      comparator: ["cisplatin", { kind: "radiotherapy", id: "definitive-radiotherapy" }],
      comparatorKind: "active",
    },
    ibsrBrca: {
      slice: "breast-survivorship",
      population: { cancer: "breast-cancer", phase: ["primary-prevention"], germlineBrca: ["pathogenic-variant"] },
      intervention: [{ kind: "strategy", id: "inquiry-based-stress-reduction" }],
      comparator: [{ kind: "strategy", id: "standard-brca-surveillance" }],
      comparatorKind: "active",
    },
  },
  additions: {
    "cll-treatment": {
      cohorts: [
        { id: "p677-cll14-tp53", description: "CLL14 patients with TP53 deletion and/or mutation", containedIn: "cll-cll14", trial: "cll14" },
        { id: "p677-cll14-mighv", description: "CLL14 patients with mutated IGHV", containedIn: "cll-cll14", trial: "cll14" },
        { id: "p677-cll14-uighv", description: "CLL14 patients with unmutated IGHV", containedIn: "cll-cll14", trial: "cll14" },
        { id: "p677-cll14-mrd-model", n: 307, description: "CLL14 patients with at least two measurable NGS MRD samples on and after follow-up month 3 (153 Ven-Obi, 154 Clb-Obi)", containedIn: "cll-cll14", trial: "cll14" },
        { id: "p677-cll14-safety", description: "CLL14 safety population (all randomly assigned patients who received at least one dose of study medication)", containedIn: "cll-cll14", trial: "cll14" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "indolent-mantle-lymphoma": {
      cohorts: [
        { id: "p677-sympatico-sri", n: 21, description: "SYMPATICO open-label safety run-in cohort in relapsed or refractory mantle cell lymphoma", containedIn: "iml-sympatico", trial: "sympatico" },
        { id: "p677-sympatico-sri-mrd", n: 11, description: "SYMPATICO safety run-in patients with baseline detectable MRD in peripheral blood or bone marrow", containedIn: "p677-sympatico-sri", trial: "sympatico" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "nasopharyngeal-carcinoma": {
      cohorts: [
        { id: "p677-npc-nedaplatin-itt", n: 402, description: "NCT01540136 intention-to-treat population: stage II to IVB nonkeratinising nasopharyngeal carcinoma randomised to nedaplatin or cisplatin concurrent chemoradiotherapy", trial: "npc-nedaplatin-cisplatin-ccrt" },
        { id: "p677-npc-nedaplatin-pp", n: 393, description: "NCT01540136 per-protocol population (196 nedaplatin, 197 cisplatin)", containedIn: "p677-npc-nedaplatin-itt", trial: "npc-nedaplatin-cisplatin-ccrt" },
        { id: "p677-npc-nedaplatin-safety", n: 398, description: "NCT01540136 safety population (200 nedaplatin, 198 cisplatin)", containedIn: "p677-npc-nedaplatin-itt", trial: "npc-nedaplatin-cisplatin-ccrt" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "breast-survivorship": {
      cohorts: [
        { id: "p677-ibsr-brca-itt", n: 100, description: "NCT03162276 intention-to-treat cohort: cancer-free Israeli women carrying pathogenic BRCA1 or BRCA2 variants randomised to IBSR or standard surveillance", trial: "ibsr-brca-israel" },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  limits: {
    cll14Superseded: "Open-label four-year follow-up cut; superseded for primary progression-free and overall survival by later CLL14 follow-up analyses.",
    cll14Subgroup: "Exploratory subgroup analysis from open-label four-year CLL14 follow-up without multiplicity adjustment or printed subgroup sample sizes.",
    cll14Mrd: "Exploratory next-generation sequencing MRD analysis in CLL14 with substantial missing samples during extended follow-up.",
    cll14Safety: "Safety population denominators were not printed in this follow-up report, and routine adverse event reporting stopped at progression or next-line therapy.",
    sympaticoSri: "Small open-label single-arm safety run-in (n = 21) with wide confidence intervals and unstated time origin for survival endpoints.",
    npcItt: "Open-label two-centre trial in endemic nonkeratinising nasopharyngeal carcinoma without induction chemotherapy; secondary five-year follow-up analysis.",
    npcPp: "Secondary per-protocol analysis of an open-label two-centre trial in endemic nonkeratinising nasopharyngeal carcinoma.",
    npcSafety: "Open-label late toxicity assessment in the safety population; Results prose reversed the arm order for auditory toxicity relative to Table 2.",
    ibsrPrimary: "Single-centre open-label trial in Israel without an active attention control, with incomplete follow-up and baseline imbalance in age and personal growth.",
    ibsrSecondary: "Secondary patient-reported outcome from a single-centre open-label trial without an active attention control.",
  },
  rules: {
    ...DEFAULT_RULES,
    kind: (r, c) => {
      if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation") return "safety";
      if (c.design.comparatorKind === "none") return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: (r, c) => {
      if (c.design.comparatorKind === "none") return "single-arm";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "Single-arm safety run-in without a concurrent comparator arm.",
    },
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if ("subgroup" in r && r.subgroup) {
        notes.subgroup = "Exploratory subgroup analysis without multiplicity adjustment.";
      }
      if (r.analysis === "exploratory") {
        notes.analysis = "Exploratory analysis without multiplicity adjustment.";
      }
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = "Confidence interval crosses no effect.";
      }
      return notes;
    },
  },
  readings: [
    // 34709929 — CLL14 4-year follow-up
    ["34709929-pfs-hr", "cll14", "progression-free-survival", "cll14Superseded",
      "In CLL14 (432 patients with previously untreated chronic lymphocytic leukaemia and coexisting conditions, median observation 52.4 months), venetoclax plus obinutuzumab prolonged progression-free survival compared with chlorambucil plus obinutuzumab (hazard ratio 0.33, 95% CI 0.25 to 0.45; P < 0.0001)."],
    ["34709929-pfs-median", "cll14", "progression-free-survival", "cll14Superseded",
      "In CLL14 (216 patients per arm, median observation 52.4 months), median progression-free survival was not reached with venetoclax plus obinutuzumab versus 36.4 months with chlorambucil plus obinutuzumab."],
    ["34709929-pfs-4y", "cll14", "progression-free-survival", "cll14Superseded",
      "In CLL14 (216 patients per arm), the 4-year progression-free survival rate was 74.0% with venetoclax plus obinutuzumab versus 35.4% with chlorambucil plus obinutuzumab."],
    ["34709929-os-hr", "cll14", "overall-survival", "cll14Superseded",
      "In CLL14 (432 patients, median observation 52.4 months), overall survival with venetoclax plus obinutuzumab versus chlorambucil plus obinutuzumab had a hazard ratio of 0.85 (95% CI 0.54 to 1.35; P = 0.49), which crosses no effect."],
    ["34709929-os-4y", "cll14", "overall-survival", "cll14Superseded",
      "In CLL14 (216 patients per arm), the 4-year Kaplan-Meier overall survival estimate was 85.4% with venetoclax plus obinutuzumab versus 83.1% with chlorambucil plus obinutuzumab."],
    ["34709929-pfs-tp53-hr", "cll14Tp53", "progression-free-survival", "cll14Subgroup",
      "In the exploratory TP53-aberrant subgroup of CLL14, the progression-free survival hazard ratio for venetoclax plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.44 (95% CI 0.21 to 0.91; P = 0.03)."],
    ["34709929-pfs-mighv-hr", "cll14Mighv", "progression-free-survival", "cll14Subgroup",
      "In the exploratory mutated IGHV subgroup of CLL14, the progression-free survival hazard ratio for venetoclax plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.36 (95% CI 0.19 to 0.68; P = 0.002)."],
    ["34709929-pfs-uighv-hr", "cll14Uighv", "progression-free-survival", "cll14Subgroup",
      "In the exploratory unmutated IGHV subgroup of CLL14, the progression-free survival hazard ratio for venetoclax plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.25 (95% CI 0.17 to 0.37; P < 0.0001)."],
    ["34709929-mrd-fum3-10e6", "cll14", "mrd-negativity", "cll14Mrd",
      "In CLL14 (216 patients per arm), undetectable minimal residual disease below 10^-6 in peripheral blood at follow-up month 3 was observed in 86 of 216 patients (39.8%) with venetoclax plus obinutuzumab versus 14 of 216 (6.5%) with chlorambucil plus obinutuzumab."],
    ["34709929-mrd-fum30-10e4", "cll14", "mrd-negativity", "cll14Mrd",
      "In CLL14 (216 patients per arm), undetectable minimal residual disease below 10^-4 in peripheral blood at follow-up month 30 was observed in 58 of 216 patients (26.9%) with venetoclax plus obinutuzumab versus 7 of 216 (3.2%) with chlorambucil plus obinutuzumab (P < 0.0001)."],
    ["34709929-spm-any", "cll14", "second-primary", "cll14Safety",
      "In the CLL14 safety population, second primary malignancies of any grade (including nonmelanoma skin cancers) occurred in 40 patients (18.9%) with venetoclax plus obinutuzumab versus 30 patients (14.0%) with chlorambucil plus obinutuzumab."],

    // 34717692 — SYMPATICO safety run-in
    ["34717692-tls-lab", "sympaticoSri", "adverse-event", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 1 of 21 patients experienced laboratory tumour lysis syndrome and no patient experienced clinical tumour lysis syndrome."],
    ["34717692-dlt", "sympaticoSri", "adverse-event", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 3 of 21 patients (14%) experienced dose-limiting toxicities during the venetoclax ramp-up."],
    ["34717692-ae-grade3-infections", "sympaticoSri", "adverse-event", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 8 of 21 patients (38%) experienced grade 3 or higher infections."],
    ["34717692-ae-grade3-diarrhea", "sympaticoSri", "adverse-event", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 7 of 21 patients (33%) experienced grade 3 or higher diarrhoea."],
    ["34717692-ae-grade3-neutropenia", "sympaticoSri", "adverse-event", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 7 of 21 patients (33%) experienced grade 3 or higher neutropenia."],
    ["34717692-ae-discontinuation", "sympaticoSri", "treatment-discontinuation", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma receiving concurrent ibrutinib plus venetoclax), 5 of 21 patients (24%) discontinued both study drugs due to adverse events."],
    ["34717692-orr", "sympaticoSri", "objective-response", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma, median follow-up 31 months), the overall response rate with concurrent ibrutinib plus venetoclax was 81% (17 of 21; 95% CI 58% to 95%)."],
    ["34717692-cr", "sympaticoSri", "complete-response", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma, median follow-up 31 months), the complete response rate with concurrent ibrutinib plus venetoclax was 62% (13 of 21; 95% CI 38% to 82%)."],
    ["34717692-mrd-neg", "sympaticoSri", "mrd-negativity", "sympaticoSri",
      "In the SYMPATICO safety run-in, all 11 of 11 patients with relapsed or refractory mantle cell lymphoma who had baseline detectable minimal residual disease achieved undetectable MRD on concurrent ibrutinib plus venetoclax."],
    ["34717692-pfs-median", "sympaticoSri", "progression-free-survival", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma, median follow-up 31 months), median progression-free survival on concurrent ibrutinib plus venetoclax was 35.0 months (95% CI 13.7 to not estimable)."],
    ["34717692-pfs-30m", "sympaticoSri", "progression-free-survival", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma, median follow-up 31 months), the 30-month progression-free survival estimate on concurrent ibrutinib plus venetoclax was 60% (95% CI 31% to 80%)."],
    ["34717692-os-median", "sympaticoSri", "overall-survival", "sympaticoSri",
      "In the SYMPATICO safety run-in (21 patients with relapsed or refractory mantle cell lymphoma, median follow-up 31 months), median overall survival on concurrent ibrutinib plus venetoclax was 35.0 months (95% CI 20.7 to not estimable)."],

    // 34928359 — Nedaplatin vs Cisplatin CCRT in Stage II-IVB NPC
    ["34928359-pfs-5y-itt", "npcNedaplatin", "progression-free-survival", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (402 patients with stage II to IVB disease, median follow-up 78 months), 5-year progression-free survival was 81.4% (95% CI 75.9% to 86.9%) with cisplatin plus IMRT versus 79.8% (95% CI 74.1% to 85.5%) with nedaplatin plus IMRT (difference 1.6%, 95% CI -6.3% to 9.5%; P = 0.002 for noninferiority against a 10% margin)."],
    ["34928359-pfs-hr-itt", "npcNedaplatin", "progression-free-survival", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (402 patients with stage II to IVB disease, 86 progression events), the intention-to-treat progression-free survival hazard ratio for nedaplatin plus IMRT versus cisplatin plus IMRT was 1.13 (95% CI 0.74 to 1.73; log-rank P = 0.56), which crosses no effect."],
    ["34928359-pfs-5y-pp", "npcNedaplatin", "progression-free-survival", "npcPp",
      "In the per-protocol analysis of the Tang et al. nasopharyngeal carcinoma trial (197 cisplatin, 196 nedaplatin), 5-year progression-free survival was 81.1% (95% CI 75.6% to 86.6%) with cisplatin plus IMRT versus 80.3% (95% CI 74.6% to 86.0%) with nedaplatin plus IMRT (difference 0.8%, 95% CI -7.1% to 8.7%; P = 0.003 for noninferiority)."],
    ["34928359-os-hr-itt", "npcNedaplatin", "overall-survival", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (402 patients with stage II to IVB disease, 49 deaths), the intention-to-treat overall survival hazard ratio for nedaplatin plus IMRT versus cisplatin plus IMRT was 1.15 (95% CI 0.66 to 2.01; log-rank P = 0.63), which crosses no effect."],
    ["34928359-os-5y-itt", "npcNedaplatin", "overall-survival", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (201 patients per arm), 5-year overall survival was 89.4% with cisplatin plus IMRT versus 88.8% with nedaplatin plus IMRT."],
    ["34928359-dm-hr-itt", "npcNedaplatin", "distant-metastasis", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (402 patients, 52 distant metastasis events), the Fine-Gray hazard ratio for cumulative incidence of distant metastasis with nedaplatin plus IMRT versus cisplatin plus IMRT was 0.75 (95% CI 0.44 to 1.28; P = 0.28), which crosses no effect."],
    ["34928359-lr-hr-itt", "npcNedaplatin", "locoregional-recurrence", "npcItt",
      "In the Tang et al. nasopharyngeal carcinoma trial (402 patients, 40 locoregional relapse events), the Fine-Gray hazard ratio for cumulative incidence of locoregional relapse with nedaplatin plus IMRT versus cisplatin plus IMRT was 1.62 (95% CI 0.86 to 3.05; P = 0.13), which crosses no effect."],
    ["34928359-late-auditory-g34", "npcNedaplatin", "late-normal-tissue-effect", "npcSafety",
      "In the safety population of the Tang et al. nasopharyngeal carcinoma trial, grade 3 to 4 late auditory toxic effects occurred in 21 of 200 patients (10.5%) with nedaplatin plus IMRT versus 35 of 198 patients (17.7%) with cisplatin plus IMRT (P = 0.04)."],
    ["34928359-late-auditory-any", "npcNedaplatin", "late-normal-tissue-effect", "npcSafety",
      "In the safety population of the Tang et al. nasopharyngeal carcinoma trial, any-grade late auditory toxic effects occurred in 82 of 200 patients (41.0%) with nedaplatin plus IMRT versus 112 of 198 patients (56.6%) with cisplatin plus IMRT (P = 0.002)."],

    // 34962562 — IBSR in cancer-free Israeli women with BRCA1/2 variants
    ["34962562-ryff-autonomy-t2", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff autonomy score at T2 was 63.64 (SD 8.35) with inquiry-based stress reduction versus 54.73 (SD 10.41) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-autonomy-t3", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff autonomy score at T3 was 62.68 (SD 9.05) with inquiry-based stress reduction versus 56.12 (SD 10.64) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-env-control-t3", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff environmental control score at T3 was 64.55 (SD 10.28) with inquiry-based stress reduction versus 59.35 (SD 12.98) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-personal-growth-t3", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff personal growth score at T3 was 72.00 (SD 8.06) with inquiry-based stress reduction versus 67.15 (SD 11.82) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-pos-rel-t2", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff positive relationships score at T2 was 71.17 (SD 9.99) with inquiry-based stress reduction versus 65.06 (SD 12.58) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-goals-t3", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff goals in life score at T3 was 68.33 (SD 8.54) with inquiry-based stress reduction versus 62.92 (SD 13.24) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-ryff-self-acceptance-t3", "ibsrBrca", "quality-of-life", "ibsrPrimary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Ryff self-acceptance score at T3 was 66.84 (SD 11.35) with inquiry-based stress reduction versus 58.97 (SD 17.03) with standard surveillance (time-by-group interaction P < 0.001)."],
    ["34962562-sleep-psqi-t2", "ibsrBrca", "quality-of-life", "ibsrSecondary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Pittsburgh Sleep Quality Inventory score at T2 was 4.76 (SD 3.76) with inquiry-based stress reduction versus 6.72 (SD 3.57) with standard surveillance (time-by-group interaction P = 0.06)."],
    ["34962562-sleep-psqi-t3", "ibsrBrca", "quality-of-life", "ibsrSecondary",
      "In the Landau et al. randomised trial of cancer-free women with BRCA1 or BRCA2 variants, mean Pittsburgh Sleep Quality Inventory score at T3 was 4.63 (SD 3.21) with inquiry-based stress reduction versus 6.80 (SD 3.66) with standard surveillance (time-by-group interaction P = 0.04)."],
  ],
});
