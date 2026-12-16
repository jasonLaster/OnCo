import batch from "../paper-results-fulltext-pool401-w59-2026-12.json";
import { locallyAdvanced } from "./cutaneous-scc-merkel/situations";
import { definePool } from "./ingestion-pool";

// Pool 401 (wave 2026-12-w59).
// JATS SHA-256 before parsing:
// PMC7771329 (PMID 31952975) 2accd0baa4e0c59f1fb4876171685ca333d76e403430e1478e2d704ef5435bc5
// PMC8322819 (PMID 32018062) 83aad34310b462b3b025579a6e87f508d8af9ca389f845c967f34ab881462e37
//
// - PMID 31952975 (PMC7771329): Migden MR et al., Lancet Oncology 2020 (EMPOWER-CSCC-1 group 2,
//   NCT02760498), open-label phase 2 single-arm trial of cemiplimab 3 mg/kg every 2 weeks in
//   78 patients with locally advanced cutaneous squamous cell carcinoma not candidates for
//   curative surgery or radiotherapy. Existing abstract rows (csccm-emp-la-orr, csccm-emp-la-ae)
//   remain in paper-results-cutaneous-scc-merkel-2026-12.json; this pool adds full-text response
//   breakdowns, investigator-assessed ORR, duration of response (noting Table 2 footnote § uses
//   the 34 confirmed responders as denominator), PFS, OS, post-hoc surgical-ineligibility
//   subgroups, exploratory PD-L1 TPS and TMB biomarker analyses, and detailed safety/discontinuation
//   outcomes, wiring load-bearing endpoints into cutaneous-scc-merkel. Uncached Europe PMC
//   supplement NIHMS1653888-supplement-Supplementary_Appendix.pdf (treatment disposition p 5,
//   exposure p 6, PD-L1 details p 7, treatment-related AEs p 8, TMB survival p 9) is a backfill gap.
//
// - PMID 32018062 (PMC8322819): Kurtzberg J et al., Biology of Blood and Marrow Transplantation
//   2020 (MSB-GVHD001 / MSB-GVHD002, NCT02336230), prospective multicenter phase 3 single-arm
//   study of remestemcel-L in pediatric patients (aged 2 months to 17 years) with primary
//   steroid-refractory grade B to D acute GVHD (55 enrolled FAS, 54 treated, 32 in 180-day
//   follow-up). Wired into aml-mds-treatment under situation { cancer: "gvhd" } (matching pool 49
//   ROCKstar) for headline response, survival, landmark log-rank tests, discontinuation, and
//   safety outcomes; prespecified Table 6 subgroups and descriptive continued-therapy rows stay
//   unbound in the JSON. Notes internal paper anomalies: Table 5 nonresponder count (17) plus
//   responders (38) sums to 55 while percentages divide by 54; Table 6 nonmalignant day 100 OS
//   prints 12/16 (81) although 12/16 is 75%; Results prose prints P = .0001 vs Discussion
//   P < .0001 for day 100 responder log-rank; and Results safety prose states two deaths between
//   day 100 and day 180 whereas Table 7 lists 3 (9.4%) in MSB-GVHD002. Uncached Europe PMC
//   supplement NIHMS1721332-supplement-1.docx (Supplementary Tables S1-S2) is a backfill gap.
export const pool401 = definePool({
  pool: 401,
  results: batch,
  prefix: "p401-",
  additions: {
    "cutaneous-scc-merkel": {
      cohorts: [
        {
          id: "p401-emp-la-responders",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 34,
          description: "EMPOWER-CSCC-1 locally advanced group patients with confirmed complete or partial response by independent central review.",
        },
        {
          id: "p401-emp-la-pdl1",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 48,
          description: "EMPOWER-CSCC-1 locally advanced group patients with baseline tumour samples available for PD-L1 tumour proportion score assessment.",
        },
        {
          id: "p401-emp-la-tmb",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 50,
          description: "EMPOWER-CSCC-1 locally advanced group patients with pre-treatment tumour samples available for tumour mutational burden analysis.",
        },
        {
          id: "p401-emp-la-inv",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 20,
          description: "EMPOWER-CSCC-1 locally advanced subgroup ineligible for surgery because of substantial local invasion precluding complete resection.",
        },
        {
          id: "p401-emp-la-anat",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 30,
          description: "EMPOWER-CSCC-1 locally advanced subgroup ineligible for surgery because of lesions in anatomically challenging locations.",
        },
        {
          id: "p401-emp-la-rec",
          trial: "empower-cscc-1",
          containedIn: "csccm-emp-la",
          n: 25,
          description: "EMPOWER-CSCC-1 locally advanced subgroup ineligible for surgery because of lesions in the same location after two or more surgical procedures.",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "aml-mds-treatment": {
      cohorts: [
        {
          id: "p401-gvhd-fas",
          trial: "msb-gvhd001",
          n: 55,
          description: "All enrolled pediatric patients with steroid-refractory grade B to D acute graft-versus-host disease (Full Analysis Set).",
        },
        {
          id: "p401-gvhd-treated",
          trial: "msb-gvhd001",
          containedIn: "p401-gvhd-fas",
          n: 54,
          description: "Enrolled pediatric patients who received at least one infusion of remestemcel-L (presented efficacy and primary safety population).",
        },
        {
          id: "p401-gvhd-followup",
          trial: "msb-gvhd001",
          containedIn: "p401-gvhd-treated",
          n: 32,
          description: "Patients continuing into the follow-up safety extension study through day one hundred eighty.",
        },
        {
          id: "p401-gvhd-d28-resp",
          trial: "msb-gvhd001",
          containedIn: "p401-gvhd-treated",
          n: 38,
          description: "Treated patients achieving an overall response at day twenty-eight.",
        },
        {
          id: "p401-gvhd-cont-pr",
          trial: "msb-gvhd001",
          containedIn: "p401-gvhd-d28-resp",
          n: 21,
          description: "Patients with partial response at day twenty-eight who received continued weekly remestemcel-L infusions.",
        },
        {
          id: "p401-gvhd-cont-mr",
          trial: "msb-gvhd001",
          containedIn: "p401-gvhd-treated",
          n: 2,
          description: "Patients with mixed response at day twenty-eight who received continued weekly remestemcel-L infusions.",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs: {
    empLa: {
      slice: "cutaneous-scc-merkel",
      population: locallyAdvanced,
      intervention: ["cemiplimab"],
      comparator: [],
      comparatorKind: "none",
      regimen: "Cemiplimab weight-based intravenous dosing every two weeks",
    },
    gvhdRem: {
      slice: "aml-mds-treatment",
      population: { cancer: "gvhd" },
      intervention: ["remestemcel-l"],
      comparator: [],
      comparatorKind: "none",
      regimen: "Intravenous remestemcel-L twice weekly for four weeks in pediatric steroid-refractory acute graft-versus-host disease",
    },
  },
  limits: {
    empResponse: "Small open-label cohort with short median follow-up; people with solid organ transplants, active autoimmune disease, or haematological malignancies were excluded, and tumour response is a surrogate endpoint.",
    empInvResponse: "Investigator-assessed response is open-label and unblinded, with higher estimated response than independent central review in the same single-arm cohort.",
    empImmatureSurvival: "Follow-up at the primary data cutoff was short and median survival had not been reached; without a randomised comparator, survival estimates cannot separate treatment effect from patient selection.",
    empSafety: "Small single-arm safety cohort excluding solid organ transplant recipients and people with active autoimmune disease; all-cause and attributed adverse events cannot exclude rarer or late toxicities.",
    gvhdPrimary: "Single-arm pediatric study compared against a derived historical control rate rather than a randomised comparator; the paper presents efficacy in treated patients rather than the full enrolled set and reports no confidence interval for the response rate.",
    gvhdSecondaryResp: "Secondary response endpoint in an open-label single-arm study with missing assessments at later visits and no concurrent control group.",
    gvhdSurvival: "Overall survival was measured through six months in a small single-arm pediatric cohort without a concurrent comparator; missing vital status was presumed deceased.",
    gvhdLandmark: "Survival comparison stratifies patients by post-baseline response status rather than randomised assignment, so responder survival reflects prognostic selection as well as treatment effect.",
    gvhdSafety: "High baseline illness severity, concomitant corticosteroids, and immunosuppressive therapy complicate attribution of adverse events and infections; death counts between day one hundred and day one hundred eighty differ slightly between safety prose and the summary table.",
    gvhdFollowup: "Follow-up outcomes apply only to survivors who enrolled in the extension phase rather than all treated patients.",
  },
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : r.groupBasis === "observed-outcome" ? "effect" : "rate"),
    inference: (r) => (r.groupBasis === "observed-outcome" ? "prognostic-association" : "single-arm"),
    uncontrolled: {
      when: () => true,
      note: "Single-arm trial with no concurrent control arm. ",
    },
  },
  readings: [
    // PMID 31952975 (EMPOWER-CSCC-1 locally advanced cohort)
    [
      "emp-cr-icr",
      "empLa",
      "complete-response",
      "empResponse",
      "In locally advanced cutaneous squamous cell carcinoma, 10 of 78 patients (13%) achieved a complete response by independent central review on cemiplimab.",
    ],
    [
      "emp-orr-inv",
      "empLa",
      "objective-response",
      "empInvResponse",
      "By investigator assessment, 41 of 78 patients (53%, 95% CI 41 to 64) with locally advanced cutaneous squamous cell carcinoma had an objective response to cemiplimab.",
    ],
    [
      "emp-pfs-12m",
      "empLa",
      "progression-free-survival",
      "empImmatureSurvival",
      "Estimated 12-month progression-free survival by independent central review was 58% (95% CI 44 to 70) among 78 patients with locally advanced cutaneous squamous cell carcinoma, based on 27 events.",
    ],
    [
      "emp-pfs-median",
      "empLa",
      "progression-free-survival",
      "empImmatureSurvival",
      "Median progression-free survival by independent central review had not been reached among 78 patients with locally advanced cutaneous squamous cell carcinoma after 27 events.",
    ],
    [
      "emp-os-12m",
      "empLa",
      "overall-survival",
      "empImmatureSurvival",
      "Estimated 12-month overall survival was 93% (95% CI 84 to 97) among 78 patients with locally advanced cutaneous squamous cell carcinoma, with seven deaths recorded by data cutoff.",
    ],
    [
      "emp-os-median",
      "empLa",
      "overall-survival",
      "empImmatureSurvival",
      "Median overall survival had not been reached among 78 patients with locally advanced cutaneous squamous cell carcinoma, with seven deaths recorded by data cutoff.",
    ],
    [
      "emp-disc-trae",
      "empLa",
      "treatment-discontinuation",
      "empSafety",
      "Six of 78 patients (8%) discontinued cemiplimab because of treatment-related adverse events.",
    ],
    [
      "emp-sae",
      "empLa",
      "adverse-event",
      "empSafety",
      "Serious treatment-emergent adverse events occurred in 23 of 78 patients (29%) treated with cemiplimab.",
    ],
    [
      "emp-tr-sae",
      "empLa",
      "adverse-event",
      "empSafety",
      "Treatment-related serious adverse events occurred in seven of 78 patients (9%) treated with cemiplimab.",
    ],
    [
      "emp-irae-g3",
      "empLa",
      "adverse-event",
      "empSafety",
      "Grade 3 or higher immune-related adverse events occurred in eight of 78 patients (10%) treated with cemiplimab.",
    ],
    [
      "emp-teae-g5",
      "empLa",
      "adverse-event",
      "empSafety",
      "Fatal grade 5 treatment-emergent adverse events occurred in 2 of 78 patients (3%), including one death after aspiration pneumonia considered related to cemiplimab.",
    ],
    [
      "emp-teae-g3",
      "empLa",
      "adverse-event",
      "empSafety",
      "Grade 3 treatment-emergent adverse events regardless of attribution occurred in 33 of 78 patients (42%) treated with cemiplimab.",
    ],
    [
      "emp-teae-g4",
      "empLa",
      "adverse-event",
      "empSafety",
      "Grade 4 treatment-emergent adverse events regardless of attribution occurred in 4 of 78 patients (5%) treated with cemiplimab.",
    ],
    [
      "emp-teae-htn-g3",
      "empLa",
      "adverse-event",
      "empSafety",
      "Grade 3 hypertension occurred in 6 of 78 patients (8%) treated with cemiplimab.",
    ],
    [
      "emp-teae-pneumonitis-g4",
      "empLa",
      "adverse-event",
      "empSafety",
      "Grade 4 pneumonitis occurred in 2 of 78 patients (3%) treated with cemiplimab.",
    ],

    // PMID 32018062 (MSB-GVHD001 / MSB-GVHD002 pediatric SR-aGVHD)
    [
      "gvhd-or-d28",
      "gvhdRem",
      "objective-response",
      "gvhdPrimary",
      "Among 54 treated children with steroid-refractory acute graft-versus-host disease, 38 (70.4%) achieved an overall response at day 28 with remestemcel-L, exceeding the 45% derived historical control rate (p = 0.0003).",
    ],
    [
      "gvhd-cr-d28",
      "gvhdRem",
      "complete-response",
      "gvhdSecondaryResp",
      "Among 54 treated children receiving remestemcel-L, 16 (29.6%) achieved a complete response at day twenty-eight.",
    ],
    [
      "gvhd-or-d56",
      "gvhdRem",
      "objective-response",
      "gvhdSecondaryResp",
      "Among 54 treated children receiving remestemcel-L, 32 (59.3%) achieved an overall response at day fifty-six.",
    ],
    [
      "gvhd-or-d100",
      "gvhdRem",
      "objective-response",
      "gvhdSecondaryResp",
      "At day 100, 38 of 54 treated children (70.4%) receiving remestemcel-L achieved an overall response.",
    ],
    [
      "gvhd-cr-d100",
      "gvhdRem",
      "complete-response",
      "gvhdSecondaryResp",
      "Among 54 treated children receiving remestemcel-L, 24 (44.4%) achieved a complete response at day one hundred.",
    ],
    [
      "gvhd-os-d100",
      "gvhdRem",
      "overall-survival",
      "gvhdSurvival",
      "Overall survival through day 100 was 74.1% (40 of 54 treated children) after remestemcel-L.",
    ],
    [
      "gvhd-os-d180",
      "gvhdRem",
      "overall-survival",
      "gvhdSurvival",
      "Overall survival at day 180 was 68.5% (37 of 54 treated children) after remestemcel-L.",
    ],
    [
      "gvhd-os-d100-resp-lr",
      "gvhdRem",
      "overall-survival",
      "gvhdLandmark",
      "Survival through day 100 was higher for day 28 responders than for nonresponders (86.8% versus 47.1%, log-rank p = 0.0001).",
    ],
    [
      "gvhd-os-d180-resp-lr",
      "gvhdRem",
      "overall-survival",
      "gvhdLandmark",
      "Survival through day 180 was higher for day 28 responders than for nonresponders (78.9% versus 43.8%, log-rank p = 0.001).",
    ],
    [
      "gvhd-disc-teae",
      "gvhdRem",
      "treatment-discontinuation",
      "gvhdSafety",
      "Treatment-emergent adverse events led to study drug discontinuation in 8 of 54 treated children (14.8%) during the primary study and 0 of 32 (0%) during the follow-up extension.",
    ],
    [
      "gvhd-disc-tesae",
      "gvhdRem",
      "treatment-discontinuation",
      "gvhdSafety",
      "Serious treatment-emergent adverse events led to study drug discontinuation in 6 of 54 treated children (11.1%) during the primary study and 0 of 32 (0.0%) during the follow-up extension.",
    ],
    [
      "gvhd-tesae-any",
      "gvhdRem",
      "adverse-event",
      "gvhdSafety",
      "Serious treatment-emergent adverse events occurred in 35 of 54 treated children (64.8%) during the primary study and 15 of 32 (46.9%) during the follow-up extension.",
    ],
    [
      "gvhd-tesae-rel",
      "gvhdRem",
      "adverse-event",
      "gvhdSafety",
      "Possibly treatment-related serious adverse events occurred in 5 of 54 treated children (9.3%) during the primary study and 0 of 32 (0.0%) during the follow-up extension.",
    ],
    [
      "gvhd-teae-infusion",
      "gvhdRem",
      "adverse-event",
      "gvhdSafety",
      "Acute infusion reaction adverse events occurred in 3 of 54 treated children (5.6%) during the primary study and 0 of 32 (0%) during the follow-up extension.",
    ],
    [
      "gvhd-tesae-inf",
      "gvhdRem",
      "adverse-event",
      "gvhdSafety",
      "Serious infections occurred in 17 of 54 treated children (31.5%) during the primary study and 8 of 32 (25.0%) during the follow-up extension.",
    ],
    [
      "gvhd-deaths",
      "gvhdRem",
      "adverse-event",
      "gvhdSafety",
      "All-cause deaths occurred in 14 of 54 treated children (25.9%) during the primary study and 3 of 32 (9.4%) during the follow-up extension, with none attributed to remestemcel-L.",
    ],
    [
      "gvhd-cgvhd",
      "gvhdRem",
      "adverse-event",
      "gvhdFollowup",
      "Chronic graft-versus-host disease was reported in 8 of 32 children during follow-up through 180 days (6 mild, 1 moderate, and 1 severe).",
    ],
  ],
});
