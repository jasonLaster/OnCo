import type { Situation } from "@/lib/reasoning/situation";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";
import batch from "../paper-results-fulltext-pool550-trials-2026-12-19.json";

const chronosNhlPop: Situation = { cancer: "non-hodgkin-lymphoma" };
const chronosFlPop: Situation = {
  cancer: "follicular-lymphoma",
  flSetting: ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"],
  flRituximab: ["previously-treated-not-refractory"],
};
const chronosMzlPop: Situation = { cancer: "marginal-zone-lymphoma" };

const flalterPop: Situation = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["egfr-sensitizing"],
};

const att4Pop: Situation = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
};

const kn789Pop: Situation = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing"],
  nsclcHistology: ["non-squamous"],
};

const chronosInt: InterventionItem[] = ["copanlisib", "rituximab", "bendamustine"];
const chronosComp: InterventionItem[] = ["rituximab", "bendamustine"];

const flalterInt: InterventionItem[] = ["gefitinib", "anlotinib"];
const flalterComp: InterventionItem[] = ["gefitinib"];

const att4Int: InterventionItem[] = ["nivolumab", { kind: "strategy", id: "investigator-choice-sox-or-capox" }];
const att4Comp: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-sox-or-capox" }];

const kn789Int: InterventionItem[] = ["pembrolizumab", "pemetrexed", { kind: "strategy", id: "cisplatin-or-carboplatin" }];
const kn789Comp: InterventionItem[] = ["pemetrexed", { kind: "strategy", id: "cisplatin-or-carboplatin" }];

const designs = {
  chronosAll: {
    slice: "indolent-mantle-lymphoma",
    population: chronosNhlPop,
    intervention: [...chronosInt],
    comparator: [...chronosComp],
    comparatorKind: "placebo",
    regimen: "copanlisib plus rituximab and bendamustine (or R-CHOP in two patients) versus placebo plus rituximab and bendamustine",
  },
  chronosFl: {
    slice: "indolent-mantle-lymphoma",
    population: chronosFlPop,
    intervention: [...chronosInt],
    comparator: [...chronosComp],
    comparatorKind: "placebo",
    regimen: "copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine",
  },
  chronosMzl: {
    slice: "indolent-mantle-lymphoma",
    population: chronosMzlPop,
    intervention: [...chronosInt],
    comparator: [...chronosComp],
    comparatorKind: "placebo",
    regimen: "copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine",
  },
  flalterAll: {
    slice: "metastatic-nsclc",
    population: flalterPop,
    intervention: [...flalterInt],
    comparator: [...flalterComp],
    comparatorKind: "placebo",
    regimen: "gefitinib plus anlotinib versus gefitinib plus placebo",
  },
  att4All: {
    slice: "gastric-gej-treatment",
    population: att4Pop,
    intervention: [...att4Int],
    comparator: [...att4Comp],
    comparatorKind: "placebo",
    regimen: "nivolumab plus SOX or CAPOX versus placebo plus SOX or CAPOX",
  },
  kn789All: {
    slice: "metastatic-nsclc",
    population: kn789Pop,
    intervention: [...kn789Int],
    comparator: [...kn789Comp],
    comparatorKind: "placebo",
    regimen: "pembrolizumab plus pemetrexed and platinum versus placebo plus pemetrexed and platinum",
  },
  kn789Crossover: {
    slice: "metastatic-nsclc",
    population: kn789Pop,
    intervention: ["pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "crossover pembrolizumab monotherapy after progression on placebo plus pemetrexed-platinum",
  },
} as const satisfies Record<string, PoolDesign>;

type DesignKey = keyof typeof designs;

const limits = {
  chronosPrimary:
    "CHRONOS-4 did not meet its primary progression-free survival endpoint (one-sided alpha 0.025); event counts by arm are printed only in the subgroup figure, treatment was capped at one year, and higher toxicity shortened copanlisib exposure.",
  chronosOs:
    "Overall survival in CHRONOS-4 was not yet mature at 54.6 months median follow-up (median not estimable in either arm), and exact death counts by arm are not printed.",
  chronosSecondary:
    "Secondary endpoint in a trial that did not meet its primary progression-free survival endpoint; P-values are one-sided.",
  chronosQol:
    "Secondary patient-reported symptom endpoint (FACT-Lym DRS-P) with one-sided P-values in a negative phase 3 trial; the baseline-evaluable sample size for time to improvement is not printed.",
  chronosSafety:
    "Safety analysis set is as-treated (two patients randomised to placebo received copanlisib by mistake and were analysed in the copanlisib arm); Discussion prints higher cytomegalovirus percentages than Results Safety and the adverse-event table.",
  chronosSubgroup:
    "Descriptive histologic or baseline subgroup analysis with no formal interaction test printed; the efficacy table misprints the placebo follicular lymphoma denominator relative to baseline and supplemental tables.",
  chronosHeavilyTreated:
    "Exploratory subgroup with few patients, no multiplicity control and no formal interaction test printed. The one-sided P-value does not fit its confidence interval, which lies well above no effect. The supplement prints the same P-value for patients with two prior lines, so it may have been copied from that group.",
  chronosExploratory:
    "Exploratory subgroup analysis with small sample size, no multiplicity control, and no formal interaction test printed.",
  flalterPrimary:
    "FL-ALTER compared against first-generation gefitinib (not a third-generation EGFR TKI such as osimertinib) in an exclusively Chinese population; the full analysis set excluded randomised patients who received no dose (155 per arm of 315 randomised). The overall row of the subgroup figure prints fewer events and a slightly wider interval than the text, without explaining why.",
  flalterOs:
    "Overall survival in FL-ALTER was immature at the data cutoff (thirty-eight vs 33 deaths across 155 vs 155 patients; median not reached in the placebo arm), and subsequent third-generation EGFR TKI therapy was common.",
  flalterSecondary:
    "Secondary response endpoint in a trial powered for progression-free survival against first-generation gefitinib in China.",
  flalterSubgroup:
    "Descriptive subgroup analysis with no formal interaction test printed; comparator was first-generation gefitinib.",
  flalterBiomarker:
    "Exploratory baseline ctDNA biomarker subgroup analysis with no per-arm subgroup counts and no formal interaction test printed.",
  flalterSafety:
    "Descriptive safety analysis in 155 treated patients per arm; the adverse-event table rounds 77/155 grade >=3 TEAEs to 50.0% whereas Abstract and text report 49.7%, and cause-of-death terms differ slightly between text and the table footnote.",
  att4PostHoc:
    "All ATTRACTION-4 three-year follow-up analyses were performed post hoc in Japan, South Korea and Taiwan. Death counts are printed only in the subgroup figure and median follow-up is not printed; subsequent nivolumab use in the placebo arm was common.",
  att4Landmark:
    "Post hoc landmark OS analysis selects only patients still alive at each time point and prints unstratified HRs without confidence intervals; conditioning on post-randomisation survival is not a randomised treatment effect and does not show benefit growing over time.",
  att4Responder:
    "Post hoc three-year survival among complete responders compares small groups defined by response after randomisation; this is not a randomised treatment effect.",
  att4Safety:
    "Post hoc three-year descriptive safety summary in the as-treated safety population (359 vs 358 patients); the safety table splits TRAEs by individual worst grade without printing a combined high-grade total.",
  kn789Primary:
    "Neither dual primary endpoint in KEYNOTE-789 crossed its prespecified one-sided efficacy boundary of P = 0.0117 (PFS P = 0.0122 even though the 95% CI excluded 1; OS P = 0.0362), and effective crossover to anti-PD-(L)1 therapy in the placebo arm was substantial.",
  kn789Secondary:
    "Secondary endpoint not formally tested because neither dual primary endpoint (PFS nor OS) crossed its prespecified one-sided efficacy boundary of P = 0.0117.",
  kn789Crossover:
    "Uncontrolled single-arm exploratory observation in 50 placebo-arm patients who crossed over to pembrolizumab monotherapy after progression.",
  kn789Pro:
    "Secondary patient-reported outcome analysis without formal alpha control; questionnaire completion declined by week 18, and the clock origin for time to true deterioration is stated only as baseline.",
  kn789Safety:
    "Descriptive as-treated safety analysis in 245 vs 246 patients who received at least one dose of study treatment.",
} as const;

type LimitKey = keyof typeof limits;

const additions: SliceAdditions = {
  "indolent-mantle-lymphoma": {
    cohorts: [
      {
        id: "p550-chronos4-fas",
        description: "CHRONOS-4 full analysis set of relapsed rituximab-sensitive indolent B-cell NHL randomised to copanlisib plus R-B/R-CHOP (n = 262) or placebo plus R-B/R-CHOP (n = 262).",
        n: 524,
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-safety",
        description: "CHRONOS-4 as-treated safety analysis set receiving >=1 dose (copanlisib plus R-B n = 263, placebo plus R-B n = 257).",
        n: 520,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-responders",
        description: "CHRONOS-4 overall iNHL patients achieving objective response per independent central review (224 vs 227).",
        n: 451,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-fl",
        description: "CHRONOS-4 follicular lymphoma histology subgroup (copanlisib plus R-B n = 175, placebo plus R-B n = 178 in Table 1 and Supplemental Table 2).",
        n: 353,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-mzl",
        description: "CHRONOS-4 marginal zone lymphoma histology subgroup (copanlisib plus R-B n = 43, placebo plus R-B n = 49).",
        n: 92,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-sll",
        description: "CHRONOS-4 small lymphocytic lymphoma histology subgroup (copanlisib plus R-B n = 19, placebo plus R-B n = 20).",
        n: 39,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-lplwm",
        description: "CHRONOS-4 lymphoplasmacytic lymphoma / Waldenström macroglobulinaemia subgroup (copanlisib plus R-B n = 25, placebo plus R-B n = 14).",
        n: 39,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-nonfl",
        description: "CHRONOS-4 pooled other/non-follicular indolent B-cell NHL subgroup (copanlisib plus R-B n = 87, placebo plus R-B n = 84).",
        n: 171,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
      {
        id: "p550-chronos4-lines3plus",
        description: "CHRONOS-4 subgroup with >=3 prior lines of systemic anticancer therapy (copanlisib plus R-B n = 19, placebo plus R-B n = 25).",
        n: 44,
        containedIn: "p550-chronos4-fas",
        trial: "chronos-4",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p550-flalter-fas",
        description: "FL-ALTER full analysis set and safety set of untreated stage IIIB or IV EGFR-mutated NSCLC receiving >=1 dose (gefitinib plus anlotinib n = 155, gefitinib plus placebo n = 155; of 315 randomised).",
        n: 310,
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-responders",
        description: "FL-ALTER responders achieving RECIST v1.1 partial response (118 vs 100).",
        n: 218,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-ex19del",
        description: "FL-ALTER EGFR exon 19 deletion subgroup (80 vs 81).",
        n: 161,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-l858r",
        description: "FL-ALTER EGFR exon 21 L858R subgroup (75 vs 74).",
        n: 149,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-bm-yes",
        description: "FL-ALTER baseline brain metastasis subgroup (49 vs 50).",
        n: 99,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-bm-no",
        description: "FL-ALTER no baseline brain metastasis subgroup (106 vs 105).",
        n: 211,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-flalter-ctdna",
        description: "FL-ALTER baseline peripheral blood ctDNA next-generation sequencing cohort.",
        n: 289,
        containedIn: "p550-flalter-fas",
        trial: "fl-alter",
      },
      {
        id: "p550-kn789-itt",
        description: "KEYNOTE-789 intention-to-treat population of TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (pembrolizumab plus pemetrexed-platinum n = 245, placebo plus pemetrexed-platinum n = 247).",
        n: 492,
        trial: "keynote-789",
      },
      {
        id: "p550-kn789-safety",
        description: "KEYNOTE-789 as-treated safety population receiving >=1 dose (245 vs 246).",
        n: 491,
        containedIn: "p550-kn789-itt",
        trial: "keynote-789",
      },
      {
        id: "p550-kn789-pro",
        description: "KEYNOTE-789 PRO analysis population completing >=1 QLQ-C30 and QLQ-LC13 assessment (237 vs 236).",
        n: 473,
        containedIn: "p550-kn789-itt",
        trial: "keynote-789",
      },
      {
        id: "p550-kn789-responders",
        description: "KEYNOTE-789 confirmed BICR responders in ITT (71 vs 67).",
        n: 138,
        containedIn: "p550-kn789-itt",
        trial: "keynote-789",
      },
      {
        id: "p550-kn789-crossover",
        description: "KEYNOTE-789 placebo-arm patients crossing over on study to pembrolizumab monotherapy after progression.",
        n: 50,
        containedIn: "p550-kn789-itt",
        trial: "keynote-789",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p550-att4-itt",
        description: "ATTRACTION-4 intention-to-treat population of previously untreated HER2-negative advanced gastric or GEJ cancer in Japan, South Korea and Taiwan (nivolumab plus chemotherapy n = 362, placebo plus chemotherapy n = 362).",
        n: 724,
        trial: "attraction-4",
      },
      {
        id: "p550-att4-safety",
        description: "ATTRACTION-4 safety population receiving >=1 dose (nivolumab plus chemotherapy n = 359, placebo plus chemotherapy n = 358).",
        n: 717,
        containedIn: "p550-att4-itt",
        trial: "attraction-4",
      },
      {
        id: "p550-att4-responders",
        description: "ATTRACTION-4 centrally assessed responders (CR or PR: 208 vs 173).",
        n: 381,
        containedIn: "p550-att4-itt",
        trial: "attraction-4",
      },
      {
        id: "p550-att4-inv-cr",
        description: "ATTRACTION-4 post-randomisation subset achieving investigator-assessed complete response (14 vs 11).",
        n: 25,
        containedIn: "p550-att4-itt",
        trial: "attraction-4",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

export const pool550 = definePool<DesignKey, LimitKey>({
  pool: 550,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    kind: (r: PoolRow) => {
      if (r.endpointType === "safety") return "safety";
      if (r.groupBasis === "single-group") return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: (r: PoolRow) => {
      if (r.endpointType === "safety") return "rate-description";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.groupBasis === "observed-outcome") return "observational-comparison";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "Uncontrolled single-arm observation without a concurrent randomised comparator.",
    },
  },
  readings: [
    // CHRONOS-4 (PMID 39058951) — 32 readings in indolent-mantle-lymphoma (39058951-dor-median unbound)
    ["39058951-pfs-hr", "chronosAll", "progression-free-survival", "chronosPrimary",
      "In CHRONOS-4 for relapsed indolent B-cell NHL (n = 524; median follow-up 47.1 months), copanlisib plus rituximab and bendamustine did not meet its primary progression-free survival endpoint versus placebo plus rituximab and bendamustine (HR 1.13, 95% CI 0.88 to 1.44, crossing no effect; one-sided P = 0.83)."],
    ["39058951-pfs-median", "chronosAll", "progression-free-survival", "chronosPrimary",
      "In CHRONOS-4 for relapsed indolent B-cell NHL (median follow-up 47.1 months), centrally reviewed median progression-free survival was 32.9 months (95% CI 24.4 to 38.6; n = 262) with copanlisib plus rituximab and bendamustine versus 33.3 months (95% CI 27.8 to 42.8; n = 262) with placebo plus rituximab and bendamustine."],
    ["39058951-os-hr", "chronosAll", "overall-survival", "chronosOs",
      "In CHRONOS-4 for relapsed indolent B-cell NHL (n = 524; median follow-up 54.6 months), overall survival data were immature with no clear difference between copanlisib plus rituximab and bendamustine and placebo plus rituximab and bendamustine (HR 1.13, 95% CI 0.80 to 1.60, crossing no effect; one-sided P = 0.76)."],
    ["39058951-orr", "chronosAll", "objective-response", "chronosSecondary",
      "In CHRONOS-4 for relapsed indolent B-cell NHL, centrally reviewed objective response rate was 224 of 262 patients (85.5%, 95% CI 80.6 to 89.5) with copanlisib plus rituximab and bendamustine versus 227 of 262 (86.6%, 95% CI 81.9 to 90.5) with placebo plus rituximab and bendamustine."],
    ["39058951-crr", "chronosAll", "complete-response", "chronosSecondary",
      "In CHRONOS-4 for relapsed indolent B-cell NHL, centrally reviewed complete response rate was 101 of 262 patients (38.5%) with copanlisib plus rituximab and bendamustine versus 108 of 262 (41.2%) with placebo plus rituximab and bendamustine."],
    ["39058951-drsp-ttd-hr", "chronosAll", "quality-of-life", "chronosQol",
      "In CHRONOS-4 for relapsed indolent B-cell NHL (n = 524), time to physical symptom deterioration (DRS-P decline of 3 or more points) was shorter with copanlisib plus rituximab and bendamustine than placebo plus rituximab and bendamustine (median 2.7 vs 6.3 months; HR 1.39, 95% CI 1.15 to 1.69; one-sided P = 0.99)."],
    ["39058951-drsp-tti-hr", "chronosAll", "quality-of-life", "chronosQol",
      "In CHRONOS-4 for relapsed indolent B-cell NHL, time to physical symptom improvement (DRS-P increase of 3 or more points) was longer with copanlisib plus rituximab and bendamustine than placebo plus rituximab and bendamustine (median 12.8 vs 5.1 months; HR 0.81, 95% CI 0.64 to 1.02, crossing no effect; one-sided P = 0.97)."],
    ["39058951-teae-g5", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, grade 5 treatment-emergent adverse events occurred in 8 of 263 patients (3.0%, including 3 treatment-related deaths) with copanlisib plus rituximab and bendamustine versus 0 of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-deaths-on-treatment", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, deaths during study treatment occurred in 8.4% of 263 patients with copanlisib plus rituximab and bendamustine versus 3.5% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-deaths-ae-non-pd", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, deaths from adverse events not associated with progressive disease occurred in 6.1% of 263 patients with copanlisib plus rituximab and bendamustine versus 1.9% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-teae-serious", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, serious treatment-emergent adverse events occurred in 61.2% of 263 patients with copanlisib plus rituximab and bendamustine versus 21.0% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-teae-g3plus-serious", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, grade 3 or higher serious treatment-emergent adverse events occurred in 51.7% of 263 patients with copanlisib plus rituximab and bendamustine versus 14.8% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-teae-g3plus", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, grade 3 or higher treatment-emergent adverse events occurred in 96.2% of 263 patients with copanlisib plus rituximab and bendamustine versus 79.0% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-teae-g4", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, grade 4 treatment-emergent adverse events occurred in 162 of 263 patients (61.6%) with copanlisib plus rituximab and bendamustine versus 114 of 257 (44.4%) with placebo plus rituximab and bendamustine."],
    ["39058951-teae-discont", "chronosAll", "treatment-discontinuation", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, treatment-emergent adverse events led to discontinuation of copanlisib or placebo in 57 of 263 patients (21.7%) with copanlisib plus rituximab and bendamustine versus 15 of 257 (5.8%) with placebo plus rituximab and bendamustine."],
    ["39058951-trae-discont", "chronosAll", "treatment-discontinuation", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, copanlisib- or placebo-related treatment-emergent adverse events led to treatment discontinuation in 15.6% of 263 patients with copanlisib plus rituximab and bendamustine versus 3.9% of 257 with placebo plus rituximab and bendamustine."],
    ["39058951-infection-teae-any", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, infection treatment-emergent adverse events occurred in 74.5% of 263 patients (grade 3: 28.5%, grade 4: 3.4%, grade 5: 0.8%) with copanlisib plus rituximab and bendamustine versus 55.3% of 257 (grade 3: 8.6%, no grade 4 or 5) with placebo plus rituximab and bendamustine."],
    ["39058951-serious-pneumonia", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, serious pneumonia occurred in 34 of 263 patients (12.9%) with copanlisib plus rituximab and bendamustine versus 3 of 257 (1.2%) with placebo plus rituximab and bendamustine."],
    ["39058951-serious-cmv", "chronosAll", "adverse-event", "chronosSafety",
      "In the CHRONOS-4 safety population for relapsed indolent B-cell NHL, serious cytomegalovirus infection was reported in 12 of 263 patients (4.6%) with copanlisib plus rituximab and bendamustine versus 2 of 257 (0.8%) with placebo plus rituximab and bendamustine in the serious adverse-event table (Discussion cites a higher percentage; see source conflict)."],
    ["39058951-fl-pfs-hr", "chronosFl", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 follicular lymphoma subgroup (n = 175 vs 178 in Table 1; median follow-up 47.1 months), the centrally reviewed progression-free survival hazard ratio for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine was 1.29 (95% CI 0.97 to 1.73, crossing no effect; one-sided P = 0.96)."],
    ["39058951-fl-pfs-median", "chronosFl", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 follicular lymphoma subgroup (median follow-up 47.1 months), centrally reviewed median progression-free survival was 22.4 months (95% CI 19.1 to 33.4; n = 175) with copanlisib plus rituximab and bendamustine versus 33.1 months (95% CI 27.6 to 47.0; n = 178) with placebo plus rituximab and bendamustine."],
    ["39058951-fl-os-hr", "chronosFl", "overall-survival", "chronosOs",
      "In the CHRONOS-4 follicular lymphoma subgroup (n = 175 vs 178; median follow-up 54.6 months), overall survival was immature with hazard ratio 1.18 (95% CI 0.77 to 1.82, crossing no effect; one-sided P = 0.78) for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine."],
    ["39058951-fl-orr", "chronosFl", "objective-response", "chronosSubgroup",
      "In the CHRONOS-4 follicular lymphoma subgroup, centrally reviewed objective response rate was 147 of 175 patients (84.0%, 95% CI 77.7 to 89.1) with copanlisib plus rituximab and bendamustine versus 155 of 178 (87.1%, 95% CI 81.2 to 91.6) with placebo plus rituximab and bendamustine."],
    ["39058951-mzl-pfs-hr", "chronosMzl", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 marginal zone lymphoma subgroup (n = 43 vs 49; median follow-up 47.1 months), the centrally reviewed progression-free survival hazard ratio for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine was 0.73 (95% CI 0.37 to 1.42, crossing no effect; one-sided P = 0.17)."],
    ["39058951-mzl-pfs-median", "chronosMzl", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 marginal zone lymphoma subgroup (median follow-up 47.1 months), centrally reviewed median progression-free survival was 63.8 months (95% CI 30.7 to not estimable; n = 43) with copanlisib plus rituximab and bendamustine versus 41.0 months (95% CI 22.0 to not estimable; n = 49) with placebo plus rituximab and bendamustine."],
    ["39058951-mzl-os-hr", "chronosMzl", "overall-survival", "chronosOs",
      "In the CHRONOS-4 marginal zone lymphoma subgroup (n = 43 vs 49; median follow-up 54.6 months), overall survival was immature with hazard ratio 0.92 (95% CI 0.42 to 2.04, crossing no effect; one-sided P = 0.42) for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine."],
    ["39058951-mzl-orr", "chronosMzl", "objective-response", "chronosSubgroup",
      "In the CHRONOS-4 marginal zone lymphoma subgroup, centrally reviewed objective response rate was 39 of 43 patients (90.7%, 95% CI 77.9 to 97.4) with copanlisib plus rituximab and bendamustine versus 43 of 49 (87.8%, 95% CI 75.2 to 95.4) with placebo plus rituximab and bendamustine."],
    ["39058951-lines3plus-pfs-hr", "chronosAll", "progression-free-survival", "chronosHeavilyTreated",
      "In the CHRONOS-4 exploratory subgroup with 3 or more prior lines of therapy (n = 19 vs 25; median follow-up 47.1 months), median progression-free survival was 19.3 months with copanlisib plus rituximab and bendamustine versus 60.5 months with placebo plus rituximab and bendamustine (HR 6.06, 95% CI 2.14 to 17.20; printed one-sided P = 0.20, which does not fit this interval and looks like a printing error)."],
    ["39058951-age65plus-pfs-hr", "chronosAll", "progression-free-survival", "chronosExploratory",
      "In the CHRONOS-4 exploratory subgroup aged 65 years or older (median follow-up 47.1 months), median progression-free survival was 27.5 months with copanlisib plus rituximab and bendamustine versus 35.0 months with placebo plus rituximab and bendamustine (HR 1.38, 95% CI 0.94 to 2.03, crossing no effect; one-sided P = 0.95)."],
    ["39058951-sll-pfs-hr", "chronosAll", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 small lymphocytic lymphoma subgroup (n = 19 vs 20), the centrally reviewed progression-free survival hazard ratio for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine was 0.94 (95% CI 0.43 to 2.03, crossing no effect; one-sided P = 0.43)."],
    ["39058951-lplwm-pfs-hr", "chronosAll", "progression-free-survival", "chronosSubgroup",
      "In the CHRONOS-4 lymphoplasmacytic lymphoma or Waldenström macroglobulinaemia subgroup (n = 25 vs 14), the centrally reviewed progression-free survival hazard ratio for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine was 0.59 (95% CI 0.25 to 1.40, crossing no effect; one-sided P = 0.11)."],
    ["39058951-nonfl-pfs-hr", "chronosAll", "progression-free-survival", "chronosExploratory",
      "In the CHRONOS-4 pooled non-follicular indolent B-cell NHL subgroup (n = 87 vs 84), the centrally reviewed progression-free survival hazard ratio for copanlisib plus rituximab and bendamustine versus placebo plus rituximab and bendamustine was 0.81 (95% CI 0.53 to 1.24, crossing no effect; one-sided P = 0.16)."],

    // FL-ALTER (PMID 39134529) — 25 readings in metastatic-nsclc (39134529-dor-median unbound)
    ["39134529-pfs-hr", "flalterAll", "progression-free-survival", "flalterPrimary",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC (n = 155 per arm; 99 vs 114 IRC events; median follow-up 18.5 vs 18.2 months), gefitinib plus anlotinib significantly prolonged progression-free survival over gefitinib plus placebo (HR 0.64, 95% CI 0.48 to 0.80; stratified log-rank P = 0.003)."],
    ["39134529-pfs-median", "flalterAll", "progression-free-survival", "flalterPrimary",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC (median follow-up 18.5 vs 18.2 months), IRC-confirmed median progression-free survival was 14.8 months (95% CI 12.9 to 15.4; n = 155) with gefitinib plus anlotinib versus 11.2 months (95% CI 9.6 to 12.2; n = 155) with gefitinib plus placebo."],
    ["39134529-pfs-12m", "flalterAll", "progression-free-survival", "flalterPrimary",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC, 12-month progression-free survival was 62.2% (95% CI 53.6 to 69.7; n = 155) with gefitinib plus anlotinib versus 42.2% (95% CI 33.6 to 50.6; n = 155) with gefitinib plus placebo."],
    ["39134529-pfs-24m", "flalterAll", "progression-free-survival", "flalterPrimary",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC, 24-month progression-free survival was 24.0% (95% CI 15.5 to 33.6; n = 155) with gefitinib plus anlotinib versus 12.2% (95% CI 6.4 to 20.0; n = 155) with gefitinib plus placebo."],
    ["39134529-os-hr", "flalterAll", "overall-survival", "flalterOs",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC (n = 155 per arm; median follow-up 18.5 vs 18.2 months), overall survival was immature (38 vs 33 deaths) with no clear difference between gefitinib plus anlotinib and gefitinib plus placebo (HR 1.12, 95% CI 0.70 to 1.78, crossing no effect; stratified log-rank P = 0.644)."],
    ["39134529-os-median", "flalterAll", "overall-survival", "flalterOs",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC (immature overall survival with 38 vs 33 deaths), median overall survival was 31.2 months (95% CI 25.7 to not estimable; n = 155) with gefitinib plus anlotinib versus not reached (95% CI 27.1 to not estimable; n = 155) with gefitinib plus placebo."],
    ["39134529-os-24m", "flalterAll", "overall-survival", "flalterOs",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC (immature overall survival), 24-month overall survival was 67.2% (95% CI 55.3 to 76.6; n = 155) with gefitinib plus anlotinib versus 73.6% (95% CI 62.9 to 81.7; n = 155) with gefitinib plus placebo."],
    ["39134529-orr", "flalterAll", "objective-response", "flalterSecondary",
      "In FL-ALTER for untreated EGFR-mutated advanced NSCLC, objective response rate was 118 of 155 patients (76.1%, 95% CI 68.6 to 82.6) with gefitinib plus anlotinib versus 100 of 155 (64.5%, 95% CI 56.4 to 72.0) with gefitinib plus placebo (chi-square P = 0.025)."],
    ["39134529-ex19del-pfs-hr", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER EGFR exon 19 deletion subgroup (n = 80 vs 81; no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (HR 0.60, 95% CI 0.40 to 0.90)."],
    ["39134529-ex19del-pfs-median", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER EGFR exon 19 deletion subgroup (no interaction test reported), median progression-free survival was 15.2 months (95% CI 14.4 to 16.1; n = 80) with gefitinib plus anlotinib versus 12.2 months (95% CI 11.0 to 13.4; n = 81) with gefitinib plus placebo."],
    ["39134529-l858r-pfs-hr", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER EGFR L858R subgroup (n = 149; no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (median 12.9 vs 8.6 months; HR 0.63, 95% CI 0.42 to 0.93)."],
    ["39134529-bm-yes-pfs-hr", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER baseline brain metastasis subgroup (n = 49 vs 50; no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (HR 0.47, 95% CI 0.29 to 0.77; log-rank P = 0.002)."],
    ["39134529-bm-yes-pfs-median", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER baseline brain metastasis subgroup (no interaction test reported), median progression-free survival was 13.8 months (n = 49) with gefitinib plus anlotinib versus 8.3 months (n = 50) with gefitinib plus placebo."],
    ["39134529-bm-no-pfs-hr", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER subgroup without baseline brain metastasis (n = 106 vs 105; no interaction test reported), the progression-free survival hazard ratio for gefitinib plus anlotinib versus gefitinib plus placebo was 0.72 (95% CI 0.51 to 1.01, crossing no effect; log-rank P = 0.05)."],
    ["39134529-bm-no-pfs-median", "flalterAll", "progression-free-survival", "flalterSubgroup",
      "In the FL-ALTER subgroup without baseline brain metastasis (no interaction test reported), median progression-free survival was 15.0 months (n = 106) with gefitinib plus anlotinib versus 12.0 months (n = 105) with gefitinib plus placebo."],
    ["39134529-ctdna-pfs-hr", "flalterAll", "progression-free-survival", "flalterBiomarker",
      "In the FL-ALTER baseline peripheral blood ctDNA cohort (n = 289), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (HR 0.62, 95% CI 0.47 to 0.83; P = 0.001)."],
    ["39134529-tml-high-pfs-hr", "flalterAll", "progression-free-survival", "flalterBiomarker",
      "In the FL-ALTER exploratory subgroup with high baseline ctDNA tumour mutational load (cutoff 3.0; no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (median 13.8 vs 7.6 months; HR 0.38, 95% CI 0.23 to 0.63; P < 0.001)."],
    ["39134529-tml-low-pfs-hr", "flalterAll", "progression-free-survival", "flalterBiomarker",
      "In the FL-ALTER exploratory subgroup with low baseline ctDNA tumour mutational load (no interaction test reported), the progression-free survival hazard ratio for gefitinib plus anlotinib versus gefitinib plus placebo was 0.70 (95% CI 0.49 to 1.00; log-rank P = 0.050; median 14.7 vs 12.2 months)."],
    ["39134529-egfr-amp-yes-pfs-hr", "flalterAll", "progression-free-survival", "flalterBiomarker",
      "In the FL-ALTER exploratory subgroup with baseline ctDNA EGFR amplification (no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (median 11.7 vs 6.8 months; HR 0.27, 95% CI 0.11 to 0.64; log-rank P = 0.002)."],
    ["39134529-egfr-amp-no-pfs-hr", "flalterAll", "progression-free-survival", "flalterBiomarker",
      "In the FL-ALTER exploratory subgroup without baseline ctDNA EGFR amplification (no interaction test reported), progression-free survival favoured gefitinib plus anlotinib over gefitinib plus placebo (HR 0.68, 95% CI 0.50 to 0.92; log-rank P = 0.012)."],
    ["39134529-teae-g3plus", "flalterAll", "adverse-event", "flalterSafety",
      "In the FL-ALTER safety population for untreated EGFR-mutated advanced NSCLC, grade 3 or higher treatment-emergent adverse events occurred in 77 of 155 patients (49.7% in text; printed as 50.0% in the adverse-event table) with gefitinib plus anlotinib versus 48 of 155 (31.0%) with gefitinib plus placebo."],
    ["39134529-teae-serious", "flalterAll", "adverse-event", "flalterSafety",
      "In the FL-ALTER safety population for untreated EGFR-mutated advanced NSCLC, serious treatment-emergent adverse events occurred in 17 of 155 patients (11.0%) with gefitinib plus anlotinib versus 9 of 155 (5.8%) with gefitinib plus placebo."],
    ["39134529-teae-discont", "flalterAll", "treatment-discontinuation", "flalterSafety",
      "In the FL-ALTER safety population for untreated EGFR-mutated advanced NSCLC, treatment-emergent adverse events led to treatment discontinuation in 16 of 155 patients (10.3%) with gefitinib plus anlotinib versus 7 of 155 (4.5%) with gefitinib plus placebo."],
    ["39134529-teae-death", "flalterAll", "adverse-event", "flalterSafety",
      "In the FL-ALTER safety population for untreated EGFR-mutated advanced NSCLC, treatment-emergent adverse events leading to death occurred in 2 of 155 patients (1.3%) with gefitinib plus anlotinib versus 1 of 155 (0.7%) with gefitinib plus placebo."],
    ["39134529-g3plus-hypertension", "flalterAll", "adverse-event", "flalterSafety",
      "In the FL-ALTER safety population for untreated EGFR-mutated advanced NSCLC, grade 3 or higher hypertension occurred in 46 of 155 patients (29.68%) with gefitinib plus anlotinib versus 8 of 155 (5.2%) with gefitinib plus placebo."],

    // ATTRACTION-4 3-year follow-up (PMID 39162872) — 13 readings in gastric-gej-treatment (39162872-dor-central-median unbound)
    ["39162872-pfs-central-hr", "att4All", "progression-free-survival", "att4PostHoc",
      "In the post hoc 3-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer (n = 724), centrally assessed progression-free survival was longer with nivolumab plus chemotherapy than placebo plus chemotherapy (median 10.94 vs 8.48 months; HR 0.67, 95% CI 0.55 to 0.82)."],
    ["39162872-pfs-central-3y", "att4All", "progression-free-survival", "att4PostHoc",
      "In the post hoc 3-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer, centrally assessed 3-year progression-free survival was 27.4% (n = 362) with nivolumab plus chemotherapy versus 12.3% (n = 362) with placebo plus chemotherapy."],
    ["39162872-pfs-inv-hr", "att4All", "progression-free-survival", "att4PostHoc",
      "In the post hoc 3-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer (n = 724), investigator-assessed progression-free survival was longer with nivolumab plus chemotherapy than placebo plus chemotherapy (median 8.34 vs 6.97 months; HR 0.72, 95% CI 0.61 to 0.86)."],
    ["39162872-os-hr", "att4All", "overall-survival", "att4PostHoc",
      "In the post hoc three-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer (n = 724), overall survival showed no clear difference between nivolumab plus chemotherapy and placebo plus chemotherapy (median 17.45 vs 17.15 months; HR 0.89, 95% CI 0.75 to 1.05, crossing no effect)."],
    ["39162872-os-3y", "att4All", "overall-survival", "att4PostHoc",
      "In the post hoc 3-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer, 3-year overall survival was 23.9% (n = 362) with nivolumab plus chemotherapy versus 19.4% (n = 362) with placebo plus chemotherapy."],
    ["39162872-os-landmark", "att4All", "overall-survival", "att4Landmark",
      "In ATTRACTION-4 post hoc landmark analyses selecting patients still alive at 1, 2 and 3 years (not a randomised effect; no confidence intervals printed), unstratified point-estimate overall survival hazard ratios were 0.88, 0.76 and 0.55 (annual hazards 0.29, 0.14 and 0.04 vs 0.33, 0.19 and 0.07)."],
    ["39162872-cr-3y-survival", "att4All", "overall-survival", "att4Responder",
      "In ATTRACTION-4 among patients who achieved investigator-assessed complete response after randomisation (not a randomised effect), 11 of 14 patients (78.6%) with nivolumab plus chemotherapy versus 4 of 11 (36.4%) with placebo plus chemotherapy were alive at 3 years."],
    ["39162872-orr-central", "att4All", "objective-response", "att4PostHoc",
      "In the post hoc three-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer, centrally assessed objective response rate was 208 of 362 patients (57.5%, 95% CI 52.2 to 62.6) with nivolumab plus chemotherapy versus 173 of 362 (47.8%, 95% CI 42.5 to 53.1) with placebo plus chemotherapy."],
    ["39162872-cr-central", "att4All", "complete-response", "att4PostHoc",
      "In the post hoc three-year follow-up of ATTRACTION-4 for untreated HER2-negative advanced gastric or GEJ cancer, centrally assessed complete response rate was 75 of 362 patients (20.7%) with nivolumab plus chemotherapy versus 50 of 362 (13.8%) with placebo plus chemotherapy."],
    ["39162872-trae-g3", "att4All", "adverse-event", "att4Safety",
      "In the ATTRACTION-4 3-year safety population for advanced gastric or GEJ cancer, grade 3 treatment-related adverse events occurred in 192 of 359 patients (53.5%) with nivolumab plus chemotherapy versus 160 of 358 (44.7%) with placebo plus chemotherapy."],
    ["39162872-trae-g5", "att4All", "adverse-event", "att4Safety",
      "In the ATTRACTION-4 3-year safety population for advanced gastric or GEJ cancer, grade 5 treatment-related adverse events occurred in 3 of 359 patients (0.8%) with nivolumab plus chemotherapy versus 2 of 358 (0.6%) with placebo plus chemotherapy."],
    ["39162872-serious-trae-g3", "att4All", "adverse-event", "att4Safety",
      "In the ATTRACTION-4 3-year safety population for advanced gastric or GEJ cancer, serious grade 3 treatment-related adverse events occurred in 60 of 359 patients (16.7%) with nivolumab plus chemotherapy versus 28 of 358 (7.8%) with placebo plus chemotherapy."],
    ["39162872-discont-toxicity", "att4All", "treatment-discontinuation", "att4Safety",
      "In the ATTRACTION-4 three-year safety population for advanced gastric or GEJ cancer, discontinuation of nivolumab or placebo due to unacceptable toxicity occurred in 31 of 359 patients (8.6%) with nivolumab plus chemotherapy versus 16 of 358 (4.5%) with placebo plus chemotherapy."],

    // KEYNOTE-789 (PMID 39173098) — 17 readings in metastatic-nsclc (39173098-dor-median unbound)
    ["39173098-pfs-hr", "kn789All", "progression-free-survival", "kn789Primary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (n = 492; 412 events at IA2, median 28.6 months to cutoff), pembrolizumab plus pemetrexed-platinum did not cross its prespecified one-sided efficacy boundary of P = 0.0117 for progression-free survival versus placebo plus pemetrexed-platinum (HR 0.80, 95% CI 0.65 to 0.97; one-sided P = 0.0122), even though the 95% CI excluded 1."],
    ["39173098-pfs-median", "kn789All", "progression-free-survival", "kn789Primary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (412 events at IA2; median 28.6 months to cutoff), BICR-assessed median progression-free survival was 5.6 months (95% CI 5.5 to 5.8; n = 245) with pembrolizumab plus pemetrexed-platinum versus 5.5 months (95% CI 5.4 to 5.6; n = 247) with placebo plus pemetrexed-platinum."],
    ["39173098-os-hr", "kn789All", "overall-survival", "kn789Primary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (n = 492; 438 deaths at final analysis, median 42.0 months to cutoff), pembrolizumab plus pemetrexed-platinum did not cross its prespecified one-sided efficacy boundary of P = 0.0117 for overall survival versus placebo plus pemetrexed-platinum (HR 0.84, 95% CI 0.69 to 1.02, crossing no effect; one-sided P = 0.0362)."],
    ["39173098-os-median", "kn789All", "overall-survival", "kn789Primary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (438 deaths at final analysis; median 42.0 months to cutoff), median overall survival was 15.9 months (95% CI 13.7 to 18.8; n = 245) with pembrolizumab plus pemetrexed-platinum versus 14.7 months (95% CI 12.7 to 17.1; n = 247) with placebo plus pemetrexed-platinum."],
    ["39173098-orr", "kn789All", "objective-response", "kn789Secondary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (not formally tested after negative primary endpoints), confirmed BICR objective response rate was 29.0% (95% CI 23.4 to 35.1; n = 245) with pembrolizumab plus pemetrexed-platinum versus 27.1% (95% CI 21.7 to 33.1; n = 247) with placebo plus pemetrexed-platinum."],
    ["39173098-cr", "kn789All", "complete-response", "kn789Secondary",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, confirmed BICR complete response occurred in 5 of 245 patients (2.0%) with pembrolizumab plus pemetrexed-platinum versus 3 of 247 (1.2%) with placebo plus pemetrexed-platinum."],
    ["39173098-crossover-pfs-median", "kn789Crossover", "progression-free-survival", "kn789Crossover",
      "In KEYNOTE-789 among 50 placebo-arm patients who crossed over on study to pembrolizumab monotherapy after progression, median progression-free survival from starting pembrolizumab monotherapy was 7.3 months (95% CI 4.8 to 8.5)."],
    ["39173098-qol-ghs-lsm-diff", "kn789All", "quality-of-life", "kn789Pro",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (PRO population n = 473: 237 vs 236), week-18 EORTC QLQ-C30 global health status/quality of life change showed no clear difference between pembrolizumab plus pemetrexed-platinum and placebo plus pemetrexed-platinum (LSM difference 1.59 points, 95% CI -1.93 to 5.10, crossing no effect)."],
    ["39173098-pro-ttd-hr", "kn789All", "quality-of-life", "kn789Pro",
      "In KEYNOTE-789 for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC (PRO population n = 473: 237 vs 236), time to true deterioration in the composite symptom endpoint of cough, chest pain and dyspnoea showed no clear difference between pembrolizumab plus pemetrexed-platinum and placebo plus pemetrexed-platinum (HR 0.93, 95% CI 0.68 to 1.27, crossing no effect; median not reached vs 17.97 months)."],
    ["39173098-ae-g3to5", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, grade 3 to 5 any-cause adverse events occurred in 137 of 245 patients (55.9%) with pembrolizumab plus pemetrexed-platinum versus 143 of 246 (58.1%) with placebo plus pemetrexed-platinum."],
    ["39173098-ae-death", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, any-cause adverse events leading to death occurred in 5 of 245 patients (2.0%) with pembrolizumab plus pemetrexed-platinum versus 12 of 246 (4.9%) with placebo plus pemetrexed-platinum."],
    ["39173098-trae-g3to5", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, grade 3 to 5 treatment-related adverse events occurred in 107 of 245 patients (43.7%) with pembrolizumab plus pemetrexed-platinum versus 95 of 246 (38.6%) with placebo plus pemetrexed-platinum."],
    ["39173098-trae-fatal", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, fatal treatment-related adverse events occurred in 1 of 245 patients (myocarditis) with pembrolizumab plus pemetrexed-platinum versus 2 of 246 (bone marrow failure and general physical health deterioration) with placebo plus pemetrexed-platinum."],
    ["39173098-trae-discont-any", "kn789All", "treatment-discontinuation", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, treatment-related adverse events led to discontinuation of any treatment component in 40 of 245 patients (16.3%) with pembrolizumab plus pemetrexed-platinum versus 29 of 246 (11.8%) with placebo plus pemetrexed-platinum."],
    ["39173098-trae-discont-pembro", "kn789All", "treatment-discontinuation", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, treatment-related adverse events led to discontinuation of pembrolizumab or placebo in 24 of 245 patients (9.8%) with pembrolizumab plus pemetrexed-platinum versus 11 of 246 (4.5%) with placebo plus pemetrexed-platinum."],
    ["39173098-imae-any", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, immune-mediated adverse events and infusion reactions occurred in 49 of 245 patients (20.0%) with pembrolizumab plus pemetrexed-platinum versus 20 of 246 (8.1%) with placebo plus pemetrexed-platinum."],
    ["39173098-imae-g3to5", "kn789All", "adverse-event", "kn789Safety",
      "In the KEYNOTE-789 as-treated safety population for TKI-resistant EGFR-mutant metastatic nonsquamous NSCLC, grade 3 to 5 immune-mediated adverse events and infusion reactions occurred in 11 of 245 patients (4.5%) with pembrolizumab plus pemetrexed-platinum versus 5 of 246 (2.0%) with placebo plus pemetrexed-platinum."],
  ],
});
