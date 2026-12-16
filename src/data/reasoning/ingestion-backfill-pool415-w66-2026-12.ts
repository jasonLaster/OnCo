import batch from "../paper-results-fulltext-pool415-w66-2026-12.json";
import { definePool } from "./ingestion-pool";

/**
 * Pool 415 full-text backfill (wave 2026-12-w66):
 * - PMID 30134131 (PMC8011001): CheckMate 204 primary analysis (Tawbi et al., NEJM 2018; N = 94 asymptomatic
 *   melanoma brain metastases, 14.0-month median follow-up; later superseded by Lancet Oncology 2021 PMID 34774225).
 * - PMID 29466156 (PMC5857389): Drilon et al. larotrectinib integrated efficacy and safety analysis (NEJM 2018;
 *   N = 55 adults and children across 17 TRK fusion-positive non-CNS solid tumour types from NCT02122913, SCOUT,
 *   and NAVIGATE).
 *
 * The mechanistic acquired-resistance biomarker row (`p415-laro-acq-res-ntrk-mut`) is kept unbound because it
 * reports post-progression kinase domain mutation detection rather than a clinical treatment outcome.
 */
export const pool415 = definePool({
  pool: 415,
  results: batch,
  prefix: "p415-",
  additions: {
    "melanoma-io": {
      cohorts: [
        {
          id: "p415-cm204-eval",
          trial: "checkmate-204",
          n: 94,
          containedIn: "p41-mel-asym",
          description:
            "CheckMate 204 asymptomatic melanoma brain metastases cohort with at least 6 months of follow-up at the November 2017 primary analysis (94 of 101 treated patients).",
        },
        {
          id: "p415-cm204-ic-resp",
          trial: "checkmate-204",
          n: 52,
          containedIn: "p415-cm204-eval",
          description:
            "CheckMate 204 evaluable asymptomatic patients with an investigator-assessed intracranial objective response (52 of 94).",
        },
        {
          id: "p415-cm204-ec-resp",
          trial: "checkmate-204",
          n: 47,
          containedIn: "p415-cm204-eval",
          description:
            "CheckMate 204 evaluable asymptomatic patients with an investigator-assessed extracranial objective response (47 of 94).",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "salivary-gland": {
      cohorts: [
        {
          id: "p415-laro-itt",
          trial: "navigate",
          n: 55,
          overlapsWith: ["sgc-le"],
          description:
            "Integrated efficacy cohort of the first 55 consecutively enrolled adults and children with TRK fusion-positive non-CNS solid tumours across NCT02122913, SCOUT (NCT02637687), and NAVIGATE (NCT02576431).",
        },
        {
          id: "p415-laro-inv-resp",
          trial: "navigate",
          n: 44,
          containedIn: "p415-laro-itt",
          description:
            "Investigator-assessed responders (44 of 55) in the integrated larotrectinib efficacy cohort.",
        },
        {
          id: "p415-laro-acq-res",
          trial: "navigate",
          n: 10,
          containedIn: "p415-laro-itt",
          description:
            "Patients in the integrated larotrectinib cohort who developed acquired resistance after response or stable disease lasting at least 6 months (10 of 55).",
        },
        {
          id: "p415-laro-acq-res-seq",
          trial: "navigate",
          n: 9,
          containedIn: "p415-laro-acq-res",
          description:
            "Patients with acquired resistance to larotrectinib who underwent repeat tumour or plasma sequencing after progression (9 of 10).",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs: {
    cm204: {
      slice: "melanoma-io",
      population: {
        cancer: "melanoma",
        clinicalStage: ["IV"],
        phase: ["metastatic-first-line", "metastatic-later-line"],
        cnsMetastasisStatus: ["active-untreated"],
      },
      intervention: ["nivolumab", "ipilimumab"],
      regimen:
        "Nivolumab 1 mg/kg plus ipilimumab 3 mg/kg every 3 weeks for up to 4 doses, followed by nivolumab 3 mg/kg every 2 weeks for up to 24 months",
    },
    laro: {
      slice: "salivary-gland",
      population: {
        cancer: "salivary-gland",
        disease: ["solid-tumours"],
        salivaryNtrk: ["fusion"],
      },
      intervention: ["larotrectinib"],
      regimen:
        "Larotrectinib 100 mg twice daily (or 100 mg per square metre twice daily for children with body-surface area under 1 square metre), orally continuously",
    },
  },
  limits: {
    cm204Resp:
      "Investigator-assessed without central independent review; earlier primary analysis restricted to asymptomatic patients and later updated by the final CheckMate 204 follow-up report.",
    cm204Time:
      "Investigator-assessed without central independent review; immature follow-up at the primary cutoff, with later final follow-up reported separately in CheckMate 204.",
    cm204Os:
      "Initial immature survival analysis from the primary cutoff before median survival was reached; later final follow-up is reported separately in CheckMate 204.",
    cm204Safety:
      "Safety rates come from the evaluable asymptomatic primary cohort without a concurrent comparator arm and before the final CheckMate 204 safety update.",
    cm204Sub:
      "Exploratory subgroup comparison with no formal interaction test and without publicly accessible supplementary subgroup tables.",
    laroCentral:
      "Pooled across three non-randomised early-phase studies spanning diverse TRK fusion-positive solid tumours rather than salivary-gland cancer alone; overall survival was not reported.",
    laroInv:
      "Investigator-assessed outcome pooled across three non-randomised studies spanning diverse TRK fusion-positive solid tumours; overall survival was not reported.",
    laroImmature:
      "Immature follow-up before median duration of response or progression-free survival was reached, assessed by investigators across diverse solid tumours without a control arm.",
    laroSafety:
      "Safety profile from a small pooled non-randomised cohort across adults and children with limited follow-up duration.",
    laroExpl:
      "Exploratory post-progression or subgroup observation without a formal statistical interaction test; supplementary appendix figures and tables were not publicly accessible.",
  },
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Single-arm study with no concurrent control arm; observed outcomes cannot separate treatment effect from patient selection or baseline prognosis. ",
    },
    kind: r => (r.endpointType === "safety" ? "safety" : "effect"),
    inference: r => (r.endpointType === "safety" ? "rate-description" : "single-arm"),
    applicability(r, { design, limit }) {
      const notes: Record<string, string> = {};
      if (design.slice === "melanoma-io") {
        notes.superseded =
          "Earlier primary analysis of CheckMate 204; final follow-up of asymptomatic and symptomatic cohorts is reported in the later Lancet Oncology update.";
      }
      if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (r.maturity?.final === false) notes.immature = limit;
      return notes;
    },
  },
  readings: [
    // CheckMate 204 (PMID 30134131, NEJM 2018)
    [
      "cm204-ic-cbr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed intracranial clinical benefit occurred in 54 of 94 evaluable asymptomatic patients (57%, 95% CI 47 to 68).",
    ],
    [
      "cm204-ic-orr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed intracranial objective response occurred in 52 of 94 evaluable patients (55%, 95% CI 45 to 66).",
    ],
    [
      "cm204-ic-cr",
      "cm204",
      "complete-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed intracranial complete response occurred in 24 of 94 evaluable patients (26%).",
    ],
    [
      "cm204-ic-pr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed intracranial partial response occurred in 28 of 94 evaluable patients (30%).",
    ],
    [
      "cm204-ic-sd6m",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, intracranial stable disease lasting at least 6 months occurred in 2 of 94 evaluable patients (2%).",
    ],
    [
      "cm204-ic-pd",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, intracranial progressive disease as best overall response occurred in 31 of 94 evaluable patients (33%).",
    ],
    [
      "cm204-ec-cbr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed extracranial clinical benefit occurred in 53 of 94 evaluable patients (56%, 95% CI 46 to 67).",
    ],
    [
      "cm204-ec-orr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed extracranial objective response occurred in 47 of 94 evaluable patients (50%, 95% CI 40 to 60).",
    ],
    [
      "cm204-ec-cr",
      "cm204",
      "complete-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed extracranial complete response occurred in 7 of 94 evaluable patients (7%).",
    ],
    [
      "cm204-global-cbr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed global clinical benefit occurred in 53 of 94 evaluable patients (56%, 95% CI 46 to 67).",
    ],
    [
      "cm204-global-orr",
      "cm204",
      "objective-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed global objective response occurred in 48 of 94 evaluable patients (51%, 95% CI 40 to 62).",
    ],
    [
      "cm204-global-cr",
      "cm204",
      "complete-response",
      "cm204Resp",
      "In CheckMate 204, investigator-assessed global complete response occurred in 8 of 94 evaluable patients (9%).",
    ],
    [
      "cm204-ic-ongoing",
      "cm204",
      "objective-response",
      "cm204Time",
      "Among CheckMate 204 patients with an intracranial objective response, 47 of 52 responses (90%) remained ongoing at the primary analysis.",
    ],
    [
      "cm204-ic-ttr",
      "cm204",
      "objective-response",
      "cm204Time",
      "In CheckMate 204, median time to intracranial objective response was 2.3 months (range 1.1 to 10.8 months) among 52 responders.",
    ],
    [
      "cm204-ec-ongoing",
      "cm204",
      "objective-response",
      "cm204Time",
      "Among CheckMate 204 patients with an extracranial objective response, 43 of 47 responses (91%) remained ongoing at the primary analysis.",
    ],
    [
      "cm204-ec-ttr",
      "cm204",
      "objective-response",
      "cm204Time",
      "In CheckMate 204, median time to extracranial objective response was 2.1 months (range 1.1 to 15.0 months) among 47 responders.",
    ],
    [
      "cm204-ic-pfs-6m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 6-month intracranial progression-free survival was 64.2% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-ic-pfs-9m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 9-month intracranial progression-free survival was 59.5% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-ec-pfs-6m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 6-month extracranial progression-free survival was 75.9% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-ec-pfs-9m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 9-month extracranial progression-free survival was 70.4% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-global-pfs-6m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 6-month global progression-free survival was 61.1% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-global-pfs-9m",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, 9-month global progression-free survival was 56.6% at median follow-up of 14.0 months among 94 evaluable patients.",
    ],
    [
      "cm204-os-6m",
      "cm204",
      "overall-survival",
      "cm204Os",
      "In CheckMate 204, initial 6-month overall survival was 92.3% at median follow-up of 14.0 months, with 21 deaths among 94 evaluable patients.",
    ],
    [
      "cm204-os-9m",
      "cm204",
      "overall-survival",
      "cm204Os",
      "In CheckMate 204, initial 9-month overall survival was 82.8% at median follow-up of 14.0 months, with 21 deaths among 94 evaluable patients.",
    ],
    [
      "cm204-os-12m",
      "cm204",
      "overall-survival",
      "cm204Os",
      "In CheckMate 204, estimated 12-month overall survival was 81.5% at median follow-up of 14.0 months, with 21 deaths among 94 evaluable patients.",
    ],
    [
      "cm204-deaths",
      "cm204",
      "overall-survival",
      "cm204Os",
      "In CheckMate 204, 21 of 94 evaluable patients (22%) had died by the primary analysis cutoff at median follow-up of 14.0 months.",
    ],
    [
      "cm204-rad-prog",
      "cm204",
      "progression-free-survival",
      "cm204Time",
      "In CheckMate 204, radiographic progression occurred in 33 of 94 evaluable patients (35%), including 17 intracranial only, 4 extracranial only, and 12 both.",
    ],
    [
      "cm204-induction-4doses",
      "cm204",
      "treatment-received",
      "cm204Safety",
      "In CheckMate 204, 33 of 94 evaluable patients (35%) completed all 4 scheduled induction doses of nivolumab plus ipilimumab.",
    ],
    [
      "cm204-maint-nivo",
      "cm204",
      "treatment-received",
      "cm204Safety",
      "In CheckMate 204, 55 of 94 evaluable patients (59%) received nivolumab maintenance therapy (median 15 doses, range 1 to 48).",
    ],
    [
      "cm204-ae-any-g34",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, any-cause grade 3 or 4 adverse events occurred in 56 of 94 evaluable patients (60%).",
    ],
    [
      "cm204-trae-g34",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, treatment-related grade 3 or 4 adverse events occurred in 52 of 94 evaluable patients (55%).",
    ],
    [
      "cm204-trae-dc-any",
      "cm204",
      "treatment-discontinuation",
      "cm204Safety",
      "In CheckMate 204, treatment-related adverse events of any grade led to treatment discontinuation in 25 of 94 evaluable patients (27%).",
    ],
    [
      "cm204-trae-dc-g34",
      "cm204",
      "treatment-discontinuation",
      "cm204Safety",
      "In CheckMate 204, grade 3 or 4 treatment-related adverse events led to treatment discontinuation in 19 of 94 evaluable patients (20%).",
    ],
    [
      "cm204-cns-trae-any",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, any-grade central nervous system treatment-related adverse events occurred in 34 of 94 evaluable patients (36%).",
    ],
    [
      "cm204-cns-trae-g34",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, grade 3 or 4 central nervous system treatment-related adverse events occurred in 7 of 94 evaluable patients (7%).",
    ],
    [
      "cm204-cns-edema-g34",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, grade 3 or 4 treatment-related brain edema occurred in 2 of 94 evaluable patients (2%).",
    ],
    [
      "cm204-trae-death",
      "cm204",
      "adverse-event",
      "cm204Safety",
      "In CheckMate 204, 1 of 94 evaluable patients died from grade 5 treatment-related immune-mediated myocarditis.",
    ],
    [
      "cm204-sub-ldh",
      "cm204",
      "objective-response",
      "cm204Sub",
      "In CheckMate 204 exploratory subgroups, intracranial clinical benefit was 67% with lactate dehydrogenase above normal versus 51% at or below normal.",
    ],
    [
      "cm204-sub-pdl1",
      "cm204",
      "objective-response",
      "cm204Sub",
      "In CheckMate 204 exploratory subgroups, intracranial clinical benefit was 76% with tumour PD-L1 expression at least 5% versus 48% below 5%.",
    ],
    [
      "cm204-em-ldh",
      "cm204",
      "objective-response",
      "cm204Sub",
      "CheckMate 204 reported a higher descriptive intracranial clinical benefit rate with elevated lactate dehydrogenase (67% versus 51%) without an interaction test.",
    ],
    [
      "cm204-em-pdl1",
      "cm204",
      "objective-response",
      "cm204Sub",
      "CheckMate 204 reported a higher descriptive intracranial clinical benefit rate with tumour PD-L1 at least 5% (76% versus 48%) without an interaction test.",
    ],
    [
      "cm204-em-lesion-size",
      "cm204",
      "objective-response",
      "cm204Sub",
      "CheckMate 204 stated that intracranial clinical benefit was similar across target-lesion sizes, without a formal interaction test in the main text.",
    ],
    // Drilon et al. Larotrectinib (PMID 29466156, NEJM 2018)
    [
      "laro-orr-central",
      "laro",
      "objective-response",
      "laroCentral",
      "In the integrated larotrectinib cohort of 55 patients with TRK fusion-positive solid tumours, overall response rate by independent review was 75% (95% CI 61 to 85).",
    ],
    [
      "laro-orr-inv",
      "laro",
      "objective-response",
      "laroInv",
      "In the integrated larotrectinib cohort of 55 patients with TRK fusion-positive solid tumours, investigator-assessed overall response rate was 80% (95% CI 67 to 90).",
    ],
    [
      "laro-cr-central",
      "laro",
      "complete-response",
      "laroCentral",
      "On independent review of the 55-patient integrated larotrectinib cohort, 7 patients (13%) achieved a complete response.",
    ],
    [
      "laro-pr-central",
      "laro",
      "objective-response",
      "laroCentral",
      "On independent review of the 55-patient integrated larotrectinib cohort, 34 patients (62%) achieved a partial response.",
    ],
    [
      "laro-sd-central",
      "laro",
      "objective-response",
      "laroCentral",
      "On independent review of the 55-patient integrated larotrectinib cohort, 7 patients (13%) had stable disease as best response.",
    ],
    [
      "laro-pd-central",
      "laro",
      "objective-response",
      "laroCentral",
      "On independent review of the 55-patient integrated larotrectinib cohort, 5 patients (9%) had progressive disease as best response.",
    ],
    [
      "laro-ne-central",
      "laro",
      "objective-response",
      "laroCentral",
      "On independent review of the 55-patient integrated larotrectinib cohort, 2 patients (4%) could not be evaluated owing to early withdrawal for clinical deterioration.",
    ],
    [
      "laro-cr-inv",
      "laro",
      "complete-response",
      "laroInv",
      "On investigator assessment of the 55-patient integrated larotrectinib cohort, 16% of patients achieved a complete response.",
    ],
    [
      "laro-pr-inv",
      "laro",
      "objective-response",
      "laroInv",
      "On investigator assessment of the 55-patient integrated larotrectinib cohort, 64% of patients achieved a partial response.",
    ],
    [
      "laro-pd-inv",
      "laro",
      "objective-response",
      "laroInv",
      "In the 55-patient integrated larotrectinib cohort, primary resistance defined as investigator-assessed progressive disease occurred in 6 patients (11%).",
    ],
    [
      "laro-ttr",
      "laro",
      "objective-response",
      "laroInv",
      "In the integrated larotrectinib cohort, median time to objective response was 1.8 months (range 0.9 to 6.4 months).",
    ],
    [
      "laro-dor-median",
      "laro",
      "objective-response",
      "laroImmature",
      "Among 44 investigator-assessed larotrectinib responders, median duration of response was not reached after median follow-up of 8.3 months (range 0.03 to 24.9 months).",
    ],
    [
      "laro-dor-12m",
      "laro",
      "objective-response",
      "laroImmature",
      "Among 44 investigator-assessed larotrectinib responders, 71% of responses remained ongoing at 1 year (median follow-up 8.3 months).",
    ],
    [
      "laro-pfs-median",
      "laro",
      "progression-free-survival",
      "laroImmature",
      "In the 55-patient integrated larotrectinib cohort, median progression-free survival was not reached after median follow-up of 9.9 months (range 0.7 to 25.9 months).",
    ],
    [
      "laro-pfs-12m",
      "laro",
      "progression-free-survival",
      "laroImmature",
      "In the 55-patient integrated larotrectinib cohort, 55% of patients remained progression-free at 1 year (median follow-up 9.9 months).",
    ],
    [
      "laro-ongoing-or-surgery",
      "laro",
      "objective-response",
      "laroInv",
      "At data cutoff, 38 of 44 investigator-assessed larotrectinib responders (86%) were continuing treatment or had undergone curative-intent surgery.",
    ],
    [
      "laro-dose-red",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, 8 patients (15%) required dose reduction owing to adverse events.",
    ],
    [
      "laro-trae-g3-alt-ast",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, treatment-related grade 3 increased ALT or AST occurred in 5% of patients.",
    ],
    [
      "laro-ae-g3-anemia",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, grade 3 anemia regardless of attribution occurred in 11% of patients.",
    ],
    [
      "laro-ae-g3-alt-ast",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, grade 3 increased ALT or AST regardless of attribution occurred in 7% of patients.",
    ],
    [
      "laro-ae-g3-weight",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, grade 3 increased body weight regardless of attribution occurred in 7% of patients.",
    ],
    [
      "laro-ae-g3-neutropenia",
      "laro",
      "adverse-event",
      "laroSafety",
      "In the 55-patient integrated larotrectinib cohort, grade 3 decreased neutrophil count regardless of attribution occurred in 7% of patients.",
    ],
    [
      "laro-acq-res-beyond-pd",
      "laro",
      "treatment-received",
      "laroExpl",
      "Among 10 larotrectinib-treated patients who developed acquired resistance, 8 (80%) continued treatment beyond progression for ongoing clinical benefit.",
    ],
    [
      "laro-em-tumour-age-fusion",
      "laro",
      "objective-response",
      "laroExpl",
      "Drilon and colleagues reported that objective responses to larotrectinib occurred regardless of tumour type, patient age, or TRK fusion characteristics, without a formal interaction test.",
    ],
  ],
});
