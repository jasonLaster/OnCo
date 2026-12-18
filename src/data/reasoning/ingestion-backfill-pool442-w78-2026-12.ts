import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool442-w78-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";

// Pool 442 (wave 2026-12-w78):
// - PMID 39369582 (PMC11491967; Bodeker et al., Redox Biol 2024; NCT02905578): small unblinded randomised trial of
//   pharmacological ascorbate added to gemcitabine and nab-paclitaxel in stage IV pancreatic cancer (36 randomised,
//   34 treated). The primary endpoint (overall survival), progression-free survival, adjusted sensitivity hazard
//   ratios, response, the global quality-of-life comparison and the safety rows are wired into pancreatic-first.
//   On-treatment gemcitabine dose intensity stays unbound at paper level.
// - PMID 41228347 (PMC12607806; Fedele et al., Cancers 2025): retrospective multicentre Italian cohort of stage II or
//   III triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy. The overall response,
//   the unadjusted and adjusted dose-intensity associations, three baseline marker comparisons and three grade 3 to 4
//   toxicity rows are wired into tnbc-residual. The comorbidity row stays unbound because its printed groups cannot
//   both fall below the cohort-wide rate.

const obs = (id: string) => ({ kind: "observation", id }) as const;
const strat = (id: string) => ({ kind: "strategy", id }) as const;
const checkedOn = "2026-12-17";

const metastaticPancreas = {
  cancer: "pancreatic",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  resectability: ["metastatic"],
  performanceStatus: ["0-1", "2"],
} as const satisfies Situation;

const earlyTnbc = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const ascorbate: PoolDesign = {
  slice: "pancreatic-first",
  population: metastaticPancreas,
  intervention: ["gemcitabine-nab-paclitaxel", strat("pharmacological-ascorbate")],
  comparator: ["gemcitabine-nab-paclitaxel"],
  comparatorKind: "active",
  regimen: "Pharmacological ascorbate added to gemcitabine and nab-paclitaxel versus gemcitabine and nab-paclitaxel alone",
};

const regimen = ["pembrolizumab", "carboplatin", "paclitaxel", strat("doxorubicin-or-epirubicin"), "cyclophosphamide"] as const;
const tnbcAll: PoolDesign = {
  slice: "tnbc-residual",
  population: earlyTnbc,
  intervention: [...regimen],
  comparator: [],
  comparatorKind: "none",
  regimen: "Neoadjuvant pembrolizumab with paclitaxel, carboplatin, an anthracycline and cyclophosphamide in early triple-negative breast cancer",
};
const contrast = (intervention: string, comparator: string, text: string): PoolDesign => ({
  slice: "tnbc-residual",
  population: earlyTnbc,
  intervention: [obs(intervention)],
  comparator: [obs(comparator)],
  comparatorKind: "observation",
  regimen: text,
});

const ascTrial = "In the Bodeker et al. randomised trial in stage IV pancreatic cancer of pharmacological ascorbate added to gemcitabine and nab-paclitaxel (18 treated) versus gemcitabine and nab-paclitaxel alone (16 treated), ";
const fedele = "In the Fedele et al. retrospective Italian multicentre cohort of patients with stage II or III triple-negative breast cancer treated with neoadjuvant pembrolizumab and chemotherapy, ";

export const pool442 = definePool({
  pool: 442,
  prefix: "p442-",
  results: batch,
  additions: {
    "pancreatic-first": {
      cohorts: [
        {
          id: "p442-asc-randomized", n: 36,
          description: "Bodeker et al. randomised participants with pathologically confirmed stage IV pancreatic ductal adenocarcinoma recommended to receive gemcitabine and nab-paclitaxel, at two academic sites.",
          envelope: {
            ecogMax: 2,
            organNotes: "platelet count of at least 100,000 cells/mm3 and creatinine of <1.5x the institutional limit of normal or a creatinine clearance of at least 60 mL/min",
            sources: [
              {
                label: "Bodeker et al., Methods, Patients", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11491967/", checkedOn,
                text: "Additional key criteria included measurable disease as per RECIST 1.1 [25], platelet count of at least 100,000 cells/mm3 and creatinine of <1.5x the institutional limit of normal or a creatinine clearance of at least 60 mL/min.",
              },
              {
                label: "Bodeker et al., Methods, Patients", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11491967/", checkedOn,
                text: "Potential participants were required to provide independent consent and have an ECOG performance status of 0, 1, or 2 at screening.",
              },
            ],
          },
        },
        {
          id: "p442-asc-treated", n: 34, containedIn: "p442-asc-randomized",
          description: "Bodeker et al. participants who received at least one dose of their assigned treatment, the analysis cohort (16 on gemcitabine and nab-paclitaxel alone, 18 with pharmacological ascorbate).",
        },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "tnbc-residual": {
      cohorts: [
        {
          id: "p442-fedele-tnbc", n: 169,
          description: "Fedele et al. consecutive patients with histologically confirmed stage II or III triple-negative breast cancer treated with neoadjuvant pembrolizumab plus paclitaxel, carboplatin, an anthracycline and cyclophosphamide at 11 Italian oncology centres between January 2022 and January 2025.",
        },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    ascorbate,
    tnbcAll,
    doseReduction: contrast("no-dose-reduction", "dose-reduction", "Neoadjuvant chemotherapy delivered without versus with a dose reduction, with pembrolizumab"),
    discontinuation: contrast("completed-chemotherapy", "chemotherapy-discontinued", "Neoadjuvant chemotherapy completed versus discontinued, with pembrolizumab"),
    rdi: contrast("rdi-at-least-85-percent", "rdi-below-85-percent", "Relative dose intensity of at least 85% versus below 85% of planned neoadjuvant chemotherapy, with pembrolizumab"),
    tils: contrast("high-tils", "low-tils", "High versus low tumour-infiltrating lymphocytes before neoadjuvant chemotherapy with pembrolizumab"),
    brca: contrast("brca-mutated", "brca-wild-type", "BRCA-mutated versus wild-type disease before neoadjuvant chemotherapy with pembrolizumab"),
    ecog: contrast("ecog-0", "ecog-1-or-higher", "ECOG performance status 0 versus 1 or higher before neoadjuvant chemotherapy with pembrolizumab"),
    intensity: contrast("no-dose-reduction", "dose-reduction", "No dose reduction versus dose reduction in an adjusted model, with pembrolizumab"),
  },
  limits: {
    main: "The trial was small, unblinded and stopped at an interim analysis after a strong early signal, which can overstate a benefit. Testing was one-sided at a lenient significance level, and the intervals are 90% intervals that match one-sided testing, narrower than the usual two-sided intervals. The size of any benefit is uncertain until a larger trial confirms it.",
    adjusted: "These adjusted analyses were exploratory in a very small trial. Adjusting for different covariates gives hazard ratios whose intervals do or do not include no effect, so the size of the benefit is uncertain.",
    orr: "The paper prints no test or interval for response and does not state the denominators, so in a very small trial the difference could be due to chance.",
    qol: "Quality-of-life results were exploratory, limited by small sample size and subjective scoring, and the paper prints no interval. A non-significant global health comparison cannot show that quality of life is unchanged.",
    safety: "A very small trial can miss uncommon or severe harms. Adverse events were counted from the first dose of any treatment, and the grade 3 or 4 table lists only selected events.",
    infection: "The abstract says adverse event severity did not increase, but grade 4 infection appeared only with ascorbate. With so few participants the trial can neither confirm nor exclude more severe infection.",
    overall: "This is a retrospective review of records at several centres with no comparison group and no survival results, so the response rate describes this treated group only.",
    intensity: "Dose reductions, discontinuation and relative dose intensity arise during treatment, so the groups can reflect toxicity, fitness or disease behaviour rather than cause the difference in response. The comparison is unadjusted, the adjusted model did not show an independent association, and printed counts and percentages disagree in places.",
    discontinued: "Dose reductions and discontinuation arise during treatment, so the groups can reflect toxicity or fitness rather than cause the difference in response. The comparison is unadjusted, and the text and the table disagree on how many patients discontinued.",
    marker: "This is a retrospective association in one regimen with no comparison treatment, so it cannot show whether the marker predicts benefit from pembrolizumab. The printed p-value does not reproduce exactly from the printed counts, no adjustment was made for multiple testing, and one group is small.",
    adjustedOr: "This is a retrospective adjusted model. The exposure label differs between the table and its caption, and the interval includes no effect, so it cannot show whether dose intensity matters after adjustment.",
    toxicity: "This is a retrospective record review in a single treated group, so adverse event capture may be incomplete and the rates cannot be compared with another treatment.",
  },
  rules: {
    applicability(r, { limit }) {
      // Confounding is a doubt about an effect claim. The Fedele comparisons are prognosis claims, so they carry no
      // such note: each one's no-control defeater states the same limit.
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (!r.id.startsWith("p442-fedele")) return "effect";
      return r.groupBasis === "single-group" ? "rate" : "prognosis";
    },
    inference(r) {
      if (r.endpointType === "safety") return "rate-description";
      if (!r.id.startsWith("p442-fedele")) return "randomized-comparison";
      if (r.groupBasis === "single-group") return "observational-rate";
      return /-pcr-(tils|brca|ecog)$/.test(r.id) ? "prognostic-association" : "observational-comparison";
    },
    uncontrolled: {
      when: r => r.id.startsWith("p442-fedele"),
      note: "This is an uncontrolled retrospective cohort without randomisation or a concurrent comparison treatment. ",
    },
  },
  readings: [
    ["asc-os-hr", "ascorbate", "overall-survival", "main",
      ascTrial + "overall survival, the primary endpoint, had a hazard ratio of 0.46 (90% CI 0.23 to 0.92; one-sided p = 0.030) among 34 analysed participants."],
    ["asc-os-median", "ascorbate", "overall-survival", "main",
      ascTrial + "median overall survival was 16 months (90% CI 8.6 to not reached) with ascorbate versus 8.3 months (90% CI 5.6 to not estimable) with chemotherapy alone."],
    ["asc-pfs-hr", "ascorbate", "progression-free-survival", "main",
      ascTrial + "progression-free survival, a secondary endpoint, had a hazard ratio of 0.43 (90% CI 0.20 to 0.92; one-sided p = 0.029) among 34 analysed participants."],
    ["asc-pfs-median", "ascorbate", "progression-free-survival", "main",
      ascTrial + "median progression-free survival was 6.2 months (90% CI 3.9 to not estimable) with ascorbate versus 3.9 months (90% CI 2.3 to not estimable) with chemotherapy alone."],
    ["asc-os-hr-gemrdi", "ascorbate", "overall-survival", "adjusted",
      ascTrial + "the overall survival hazard ratio adjusted for gemcitabine relative dose intensity was 0.27 (90% CI 0.12 to 0.59) in an exploratory analysis."],
    ["asc-os-hr-age", "ascorbate", "overall-survival", "adjusted",
      ascTrial + "the overall survival hazard ratio adjusted for age was 0.53 (90% CI 0.24 to 1.14) in an exploratory analysis, and the interval crosses no effect."],
    ["asc-os-hr-multivariable", "ascorbate", "overall-survival", "adjusted",
      ascTrial + "the multivariable adjusted overall survival hazard ratio was 0.31 (90% CI 0.14 to 0.70) in an exploratory analysis."],
    ["asc-pfs-hr-multivariable", "ascorbate", "progression-free-survival", "adjusted",
      ascTrial + "the multivariable adjusted progression-free survival hazard ratio was 0.23 (90% CI 0.09 to 0.57) in an exploratory analysis."],
    ["asc-orr", "ascorbate", "objective-response", "orr",
      ascTrial + "objective response was 38% with ascorbate versus 23% with chemotherapy alone, with no test printed."],
    ["asc-qol-global", "ascorbate", "quality-of-life", "qol",
      ascTrial + "time to definitive deterioration of global health status did not differ significantly between the arms in an exploratory analysis."],
    ["asc-ae-stop", "ascorbate", "treatment-discontinuation", "safety",
      ascTrial + "5 of 16 participants on chemotherapy alone and 0 of 18 on ascorbate stopped treatment early because of adverse events."],
    ["asc-sae-total", "ascorbate", "adverse-event", "safety",
      ascTrial + "serious adverse events totalled 27 with chemotherapy alone versus 23 with ascorbate."],
    ["asc-neutrophil-g3", "ascorbate", "adverse-event", "safety",
      ascTrial + "grade 3 decreased neutrophil count occurred in 4 of 18 on ascorbate versus 5 of 16 on chemotherapy alone."],
    ["asc-neutrophil-g4", "ascorbate", "adverse-event", "safety",
      ascTrial + "grade 4 decreased neutrophil count occurred in 2 of 18 on ascorbate versus 5 of 16 on chemotherapy alone."],
    ["asc-infection-g3", "ascorbate", "adverse-event", "safety",
      ascTrial + "grade 3 infection occurred in 6 of 18 on ascorbate versus 11 of 16 on chemotherapy alone."],
    ["asc-infection-g4", "ascorbate", "adverse-event", "infection",
      ascTrial + "grade 4 infection occurred in 2 of 18 on ascorbate versus 0 of 16 on chemotherapy alone."],
    ["fedele-pcr-overall", "tnbcAll", "pathologic-complete-response", "overall",
      fedele + "the overall pathological complete response rate was 65.7% (111 of 169)."],
    ["fedele-pcr-dose-reduction", "doseReduction", "pathologic-complete-response", "intensity",
      fedele + "pathological complete response occurred in 74 of 102 (72.5%) patients with no dose reduction versus 37 of 67 (55.2%) with a dose reduction (p = 0.031, unadjusted)."],
    ["fedele-pcr-discontinuation", "discontinuation", "pathologic-complete-response", "discontinued",
      fedele + "pathological complete response occurred in 95 of 130 (73.1%) patients who completed chemotherapy versus 16 of 39 (41.0%) who discontinued it (p < 0.001, unadjusted)."],
    ["fedele-pcr-rdi", "rdi", "pathologic-complete-response", "intensity",
      fedele + "pathological complete response occurred in 69 of 87 (79.3%) patients with relative dose intensity of at least 85% versus 42 of 82 (51.2%) below 85% (p < 0.001, unadjusted)."],
    ["fedele-or-intensity", "intensity", "pathologic-complete-response", "adjustedOr",
      fedele + "the adjusted odds ratio for pathological complete response with no dose reduction versus a dose reduction was 1.18 (95% CI 0.67 to 2.05, p = 0.562), and the interval crosses no effect."],
    ["fedele-pcr-tils", "tils", "pathologic-complete-response", "marker",
      fedele + "pathological complete response occurred in 60 of 85 (70.6%) patients with high tumour-infiltrating lymphocytes versus 51 of 84 (60.7%) with low, printed as p = 0.049, which does not reproduce from these counts."],
    ["fedele-pcr-brca", "brca", "pathologic-complete-response", "marker",
      fedele + "pathological complete response occurred in 13 of 18 (72.2%) patients with a BRCA mutation versus 98 of 151 (64.9%) with wild-type BRCA (p = 0.506)."],
    ["fedele-pcr-ecog", "ecog", "pathologic-complete-response", "marker",
      fedele + "pathological complete response occurred in 91 of 138 (65.9%) patients with ECOG 0 versus 20 of 31 (64.5%) with ECOG 1 or higher (p = 0.902)."],
    ["fedele-ae-neutropenia-g34", "tnbcAll", "adverse-event", "toxicity",
      fedele + "grade 3 to 4 neutropenia occurred in 2 of 169 patients."],
    ["fedele-ae-anaemia-g34", "tnbcAll", "adverse-event", "toxicity",
      fedele + "grade 3 to 4 anaemia occurred in 10 of 169 patients."],
    ["fedele-ae-thrombocytopenia-g34", "tnbcAll", "adverse-event", "toxicity",
      fedele + "grade 3 to 4 thrombocytopenia occurred in 10 of 169 patients."],
  ],
});
