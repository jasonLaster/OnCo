import {
  defineTranslationWave,
  envelopeTranslation,
} from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 5C (December 2026), haematology:
 * bridges the six remaining unbridged absence claims in the DLBCL and myeloma slices and promotes
 * enrolment-envelope exclusions (ECOG 2, active central nervous system involvement, moderate renal
 * impairment, reduced left ventricular ejection fraction, older adults) of the pivotal DLBCL, myeloma,
 * CLL and CML trials into typed translation claims. Every protocol quote is copied verbatim from the
 * materialised enrolment envelopes.
 *   - dlbcl-treatment (14 claims: 4 absence bridges, 10 envelope claims)
 *   - myeloma-treatment (7 claims: 2 absence bridges, 5 envelope claims)
 *   - cll-treatment (8 envelope claims)
 *   - cml-treatment (5 envelope claims)
 */
export const translationWave5cHaem = defineTranslationWave({
  wave: "translation-wave-5c-haem-2026-12",
  slices: {
    "dlbcl-treatment": [
      {
        id: "dlbcl-first-line-axi-cel-from-second-line-bridge",
        statement:
          "Weighing first-line axicabtagene ciloleucel in high-risk large B-cell lymphoma on the second-line randomised event-free survival result carries a benefit seen after early treatment failure into untreated disease, while the first-line registry entry has no posted results.",
        situation: { cancer: "dlbcl", dlbclLine: ["first-line"] },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["axicabtagene-ciloleucel"],
        premises: ["dlbcl-zuma7-efs", "dlbcl-zuma23-no-posted-results"],
        absencePremises: ["dlbcl-zuma23-no-posted-results"],
        assumptions: [
          {
            id: "axi-cel-second-line-benefit-holds-first-line",
            kind: "effect-homogeneity",
            statement:
              "Carrying the second-line event-free survival benefit into first-line high-risk disease assumes the effect against standard chemoimmunotherapy does not depend on treatment line or on having already shown early failure.",
            from: ["dlbcl-zuma7-efs"],
            bridges: ["dlbclLine"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "dlbcl-zuma23-no-posted-results",
            defeater: {
              id: "dlbcl-first-line-axi-cel-no-posted-results",
              statement:
                "The first-line axicabtagene ciloleucel trial (NCT05605899) is active with no results posted, so no result tests the benefit in untreated disease.",
              basis: { claim: "dlbcl-zuma23-no-posted-results" },
            },
          },
        ],
      },
      {
        id: "dlbcl-axi-cel-vs-liso-cel-indirect-bridge",
        statement:
          "Choosing between axicabtagene ciloleucel and lisocabtagene maraleucel as second-line treatment of early-failing, transplant-eligible large B-cell lymphoma rests on two trials that each used salvage chemoimmunotherapy with transplant as the control, in different people, with no randomised head-to-head comparison.",
        situation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
          transplantEligibility: ["eligible"],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["axicabtagene-ciloleucel"],
        comparator: ["lisocabtagene-maraleucel"],
        premises: [
          "dlbcl-zuma7-efs",
          "dlbcl-transform-efs",
          "dlbcl-no-axi-cel-vs-liso-cel-randomized",
        ],
        absencePremises: ["dlbcl-no-axi-cel-vs-liso-cel-randomized"],
        assumptions: [
          {
            id: "axi-cel-trial-population-matches-transplant-eligible",
            kind: "baseline-exchangeability",
            statement:
              "Using the axicabtagene ciloleucel trial result against lisocabtagene maraleucel assumes its patients, not all of whom were selected as transplant candidates, carry the same baseline risk as the transplant-eligible group in the other trial.",
            from: ["dlbcl-zuma7-efs"],
            bridges: ["transplantEligibility", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "dlbcl-no-axi-cel-vs-liso-cel-randomized",
            defeater: {
              id: "dlbcl-axi-cel-vs-liso-cel-no-head-to-head",
              statement:
                "No randomised trial has compared axicabtagene ciloleucel with lisocabtagene maraleucel; the registered randomised trial that includes both lets the investigator choose one, so it cannot separate them.",
              basis: { claim: "dlbcl-no-axi-cel-vs-liso-cel-randomized" },
            },
          },
          {
            id: "liso-cel-control-arm-matches-axi-cel-control-arm",
            kind: "effect-homogeneity",
            statement:
              "Setting the two products against each other through their separate control arms assumes salvage chemoimmunotherapy with transplant performed the same way in both trials, including crossover to cell therapy.",
            from: ["dlbcl-transform-efs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "dlbcl-no-axi-cel-vs-liso-cel-randomized",
          },
        ],
      },
      {
        id: "dlbcl-bispecific-choice-after-car-t-failure-bridge",
        statement:
          "Choosing between epcoritamab and glofitamab once CAR T-cell therapy has failed relies on complete response rates from CAR T-cell-exposed subgroups of single-arm trials, with no randomised comparison of treatments in that setting.",
        situation: {
          cancer: "dlbcl",
          dlbclLine: ["third-line-or-later"],
          priorCarT: ["given"],
        },
        outcome: { endpoint: "complete-response" },
        intervention: ["epcoritamab", "glofitamab"],
        premises: [
          "dlbcl-epcoritamab-single-arm",
          "dlbcl-glofitamab-single-arm",
          "dlbcl-no-randomized-trial-after-car-t-failure",
        ],
        absencePremises: ["dlbcl-no-randomized-trial-after-car-t-failure"],
        assumptions: [
          {
            id: "epcoritamab-response-holds-after-car-t",
            kind: "effect-homogeneity",
            statement:
              "Carrying the whole-trial response rate of epcoritamab into patients whose CAR T-cell therapy has failed assumes prior CAR T-cell exposure does not change the chance of complete response.",
            from: ["dlbcl-epcoritamab-single-arm"],
            bridges: ["priorCarT"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            warrant: ["dlbcl-bispecific-after-car-t"],
            untestedPer: "dlbcl-no-randomized-trial-after-car-t-failure",
            defeater: {
              id: "dlbcl-bispecific-after-car-t-no-randomized-trial",
              statement:
                "No randomised trial has reported which treatment to give after CAR T-cell therapy has failed; the registered trials are recruiting or not yet open (NCT05633615, NCT06414148, NCT06238648, NCT07602322).",
              basis: { claim: "dlbcl-no-randomized-trial-after-car-t-failure" },
            },
          },
          {
            id: "glofitamab-response-holds-after-car-t",
            kind: "effect-homogeneity",
            statement:
              "Carrying the whole-trial response rate of glofitamab into patients whose CAR T-cell therapy has failed assumes prior CAR T-cell exposure does not change the chance of complete response.",
            from: ["dlbcl-glofitamab-single-arm"],
            bridges: ["priorCarT"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            warrant: ["dlbcl-bispecific-after-car-t"],
            untestedPer: "dlbcl-no-randomized-trial-after-car-t-failure",
          },
        ],
      },
      {
        id: "dlbcl-polatuzumab-germinal-centre-bridge",
        statement:
          "Applying the POLARIX whole-population benefit of polatuzumab vedotin with R-CHP to germinal-centre B-cell lymphoma carries it across a cell-of-origin group that no randomised trial has tested, when the activated B-cell result is an exploratory subgroup.",
        situation: {
          cancer: "dlbcl",
          dlbclLine: ["first-line"],
          dlbclIpi: ["2", "3-5"],
          dlbclCellOfOrigin: ["gcb"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["polatuzumab-vedotin"],
        comparator: ["vincristine"],
        premises: [
          "dlbcl-polarix-pfs",
          "dlbcl-polarix-abc-subgroup",
          "dlbcl-no-polatuzumab-cell-of-origin-trial",
        ],
        absencePremises: ["dlbcl-no-polatuzumab-cell-of-origin-trial"],
        assumptions: [
          {
            id: "polarix-benefit-holds-in-germinal-centre",
            kind: "effect-homogeneity",
            statement:
              "Carrying the whole-population progression-free survival benefit into germinal-centre B-cell disease assumes the benefit does not come mainly from the activated B-cell subtype.",
            from: ["dlbcl-polarix-pfs"],
            bridges: ["dlbclCellOfOrigin"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "dlbcl-no-polatuzumab-cell-of-origin-trial",
            defeater: {
              id: "dlbcl-polatuzumab-no-cell-of-origin-trial",
              statement:
                "No randomised trial has tested polatuzumab vedotin with R-CHP within a cell-of-origin group or stratified by one; the activated B-cell result is an exploratory POLARIX subgroup.",
              basis: { claim: "dlbcl-no-polatuzumab-cell-of-origin-trial" },
            },
          },
          {
            id: "abc-subgroup-effect-does-not-define-germinal-centre",
            kind: "modifier-independence",
            statement:
              "Reading the activated B-cell subgroup result as informative about germinal-centre disease assumes cell of origin does not modify the effect, which an exploratory subgroup cannot show.",
            from: ["dlbcl-polarix-abc-subgroup"],
            bridges: ["dlbclCellOfOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "dlbcl-no-polatuzumab-cell-of-origin-trial",
          },
        ],
      },
      envelopeTranslation({
        id: "dlbcl-polarix-os-cns-envelope",
        criterion: "cns",
        premiseClaimId: "dlbcl-polarix-os",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["first-line"],
          dlbclIpi: ["2", "3-5"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["polatuzumab-vedotin"],
        comparator: ["vincristine"],
        statement:
          "Extending the overall survival result of polatuzumab vedotin with R-CHP against R-CHOP in untreated intermediate-risk or high-risk large B-cell lymphoma to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the overall survival result of polatuzumab vedotin with R-CHP against R-CHOP in untreated intermediate-risk or high-risk large B-cell lymphoma to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03274492) excluded participants with primary or secondary central nervous system lymphoma.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03274492, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03274492",
            text: "Participants with central nervous system (CNS) lymphoma (primary or secondary involvement), primary effusion DLBCL, and primary cutaneous DLBCL",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-polarix-pfs-cardiac-envelope",
        criterion: "cardiac",
        premiseClaimId: "dlbcl-polarix-pfs",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["first-line"],
          dlbclIpi: ["2", "3-5"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["polatuzumab-vedotin"],
        comparator: ["vincristine"],
        statement:
          "Extending the progression-free survival result of polatuzumab vedotin with R-CHP against R-CHOP in untreated intermediate-risk or high-risk large B-cell lymphoma to patients with reduced left ventricular ejection fraction goes beyond a protocol that required preserved cardiac function.",
        assumptionStatement:
          "Carrying the progression-free survival result of polatuzumab vedotin with R-CHP against R-CHOP in untreated intermediate-risk or high-risk large B-cell lymphoma to this group assumes treatment safety and benefit in patients with reduced left ventricular ejection fraction match those of trial patients with preserved cardiac function.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03274492) required a left ventricular ejection fraction of at least 50 percent on scan or echocardiogram.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03274492, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03274492",
            text: "Left ventricular ejection fraction (LVEF) >/= 50 percent (%) on cardiac multiple-gated acquisition (MUGA) scan or cardiac echocardiogram (ECHO)",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-zuma7-efs-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "dlbcl-zuma7-efs",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["axicabtagene-ciloleucel"],
        statement:
          "Extending the event-free survival benefit of axicabtagene ciloleucel over salvage chemoimmunotherapy with transplant in early-failing second-line large B-cell lymphoma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the event-free survival benefit of axicabtagene ciloleucel over salvage chemoimmunotherapy with transplant in early-failing second-line large B-cell lymphoma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03391466) limited enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03391466",
            text: "Eastern cooperative oncology group (ECOG) performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-zuma7-efs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "dlbcl-zuma7-efs",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["axicabtagene-ciloleucel"],
        statement:
          "Extending the event-free survival benefit of axicabtagene ciloleucel over salvage chemoimmunotherapy with transplant in early-failing second-line large B-cell lymphoma to patients with moderate renal impairment goes beyond a protocol that required better kidney function.",
        assumptionStatement:
          "Carrying the event-free survival benefit of axicabtagene ciloleucel over salvage chemoimmunotherapy with transplant in early-failing second-line large B-cell lymphoma to this group assumes treatment exposure, tolerability and benefit in patients with moderate renal impairment match those of trial patients with better kidney function.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03391466) required a Cockcroft-Gault creatinine clearance of at least 60 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03391466",
            text: "Creatinine clearance (Cockcroft Gault) ≥ 60 mL/min.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-zuma7-os-cns-envelope",
        criterion: "cns",
        premiseClaimId: "dlbcl-zuma7-os",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["axicabtagene-ciloleucel"],
        statement:
          "Extending the overall survival benefit of axicabtagene ciloleucel as second-line treatment of early-failing large B-cell lymphoma to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the overall survival benefit of axicabtagene ciloleucel as second-line treatment of early-failing large B-cell lymphoma to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03391466) excluded individuals with detectable cerebrospinal fluid malignant cells or known brain metastases, or a history of either.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03391466",
            text: "Individuals with detectable cerebrospinal fluid malignant cells or known brain metastases, or with a history of cerebrospinal fluid malignant cells or brain metastases.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-zuma7-os-cardiac-envelope",
        criterion: "cardiac",
        premiseClaimId: "dlbcl-zuma7-os",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["axicabtagene-ciloleucel"],
        statement:
          "Extending the overall survival benefit of axicabtagene ciloleucel as second-line treatment of early-failing large B-cell lymphoma to patients with reduced left ventricular ejection fraction goes beyond a protocol that required preserved cardiac function.",
        assumptionStatement:
          "Carrying the overall survival benefit of axicabtagene ciloleucel as second-line treatment of early-failing large B-cell lymphoma to this group assumes treatment safety and benefit in patients with reduced left ventricular ejection fraction match those of trial patients with preserved cardiac function.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03391466) required a cardiac ejection fraction of at least 50 percent.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03391466",
            text: "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion as determined by an Echocardiogram (ECHO), and no clinically significant Electrocardiogram (ECG) findings.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-transform-efs-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "dlbcl-transform-efs",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
          transplantEligibility: ["eligible"],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lisocabtagene-maraleucel"],
        statement:
          "Extending the event-free survival benefit of lisocabtagene maraleucel over salvage chemoimmunotherapy with transplant in transplant-eligible early-failing large B-cell lymphoma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the event-free survival benefit of lisocabtagene maraleucel over salvage chemoimmunotherapy with transplant in transplant-eligible early-failing large B-cell lymphoma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03575351) required an ECOG performance status of 1 or lower.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03575351, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03575351",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-belinda-efs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "dlbcl-belinda-efs",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line"],
          dlbclRelapseTiming: [
            "primary-refractory",
            "relapse-within-12-months",
          ],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tisagenlecleucel"],
        statement:
          "Extending the event-free survival comparison of tisagenlecleucel with salvage chemotherapy and transplant in early-failing second-line large B-cell lymphoma to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the event-free survival comparison of tisagenlecleucel with salvage chemotherapy and transplant in early-failing second-line large B-cell lymphoma to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03570892) excluded active central nervous system involvement unless it had been effectively treated more than 4 weeks before randomisation.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03570892, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03570892",
            text: "Patients with active central nervous system (CNS) involvement by disease under study are excluded, except if the CNS involvement has been effectively treated and local treatment was \\>4 weeks before randomization",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-starglo-os-cns-envelope",
        criterion: "cns",
        premiseClaimId: "dlbcl-starglo-os",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["second-line", "third-line-or-later"],
          transplantEligibility: ["ineligible"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["glofitamab"],
        comparator: ["rituximab"],
        statement:
          "Extending the survival benefit of glofitamab added to gemcitabine and oxaliplatin in transplant-ineligible relapsed or refractory large B-cell lymphoma to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the survival benefit of glofitamab added to gemcitabine and oxaliplatin in transplant-ineligible relapsed or refractory large B-cell lymphoma to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04408638) excluded primary or secondary central nervous system lymphoma at recruitment or in the past.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04408638, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04408638",
            text: "Primary or secondary central nervous system (CNS) lymphoma at the time of recruitment or history of CNS lymphoma",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "dlbcl-glofitamab-single-arm-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "dlbcl-glofitamab-single-arm",
        premiseSituation: {
          cancer: "dlbcl",
          dlbclLine: ["third-line-or-later"],
        },
        outcome: { endpoint: "complete-response" },
        intervention: ["glofitamab"],
        statement:
          "Extending the complete response rate of fixed-duration glofitamab after two or more lines of treatment in large B-cell lymphoma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the complete response rate of fixed-duration glofitamab after two or more lines of treatment in large B-cell lymphoma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03075696) limited enrolment to ECOG performance status 0 or 1.",
        carries: "direction-only",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03075696, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03075696",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "myeloma-treatment": [
      {
        id: "mm-first-line-cilta-cel-from-relapsed-bridge",
        statement:
          "Weighing cilta-cel as part of the first treatment of newly diagnosed myeloma on the randomised progression-free survival result in lenalidomide-refractory relapsed disease carries a benefit across disease setting, when no randomised first-line result has been reported.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ciltacabtagene-autoleucel"],
        comparator: [{ kind: "strategy", id: "pvd-or-dpd-standard-care" }],
        premises: ["mm-cartitude-pfs", "mm-no-first-line-cilta-result"],
        absencePremises: ["mm-no-first-line-cilta-result"],
        assumptions: [
          {
            id: "cilta-cel-relapsed-benefit-holds-newly-diagnosed",
            kind: "effect-homogeneity",
            statement:
              "Carrying the relapsed-disease benefit over standard care into newly diagnosed myeloma assumes the effect does not depend on prior treatment exposure or on what the control regimen would be at diagnosis.",
            from: ["mm-cartitude-pfs"],
            bridges: ["myelomaSetting"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mm-no-first-line-cilta-result",
            defeater: {
              id: "mm-first-line-cilta-cel-no-reported-result",
              statement:
                "The first-line cilta-cel trials (NCT04923893, NCT05257083) are active, no longer recruiting, with no results posted, and no indexed randomised report matched.",
              basis: { claim: "mm-no-first-line-cilta-result" },
            },
          },
        ],
      },
      {
        id: "mm-teclistamab-after-bcma-from-naive-bridge",
        statement:
          "Expecting a response to teclistamab in patients already exposed to BCMA-directed therapy from the cohort without prior BCMA exposure carries a response rate across prior BCMA treatment, when no randomised evidence establishes the best sequence of BCMA-directed treatments.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["three", "four", "five-or-more"],
          myelomaExposure: ["triple-class", "triple-class-refractory"],
          priorBcma: ["car-t", "adc", "car-t-and-adc"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["teclistamab"],
        premises: ["mm-majestec-response", "mm-no-bcma-sequence"],
        absencePremises: ["mm-no-bcma-sequence"],
        assumptions: [
          {
            id: "teclistamab-response-holds-after-bcma-exposure",
            kind: "effect-homogeneity",
            statement:
              "Carrying the response rate in patients without prior BCMA exposure to those who had BCMA-directed CAR T-cell therapy or an antibody-drug conjugate assumes prior BCMA targeting does not lower response.",
            from: ["mm-majestec-response"],
            bridges: ["priorBcma"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            warrant: ["mm-majestec-c-response"],
            untestedPer: "mm-no-bcma-sequence",
            defeater: {
              id: "mm-bcma-sequence-no-randomised-evidence",
              statement:
                "The searches found no randomised evidence on the best sequence of BCMA-directed treatments after prior BCMA therapy; the one recruiting record (NCT07009899) is a single group after CAR T-cell relapse.",
              basis: { claim: "mm-no-bcma-sequence" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "mm-perseus-pfs-age-envelope",
        criterion: "age",
        premiseClaimId: "mm-perseus-pfs",
        premiseSituation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["eligible"],
          myelomaAge: ["18-70"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "daratumumab",
          "bortezomib",
          "lenalidomide",
          "dexamethasone",
        ],
        comparator: ["bortezomib", "lenalidomide", "dexamethasone"],
        statement:
          "Extending the progression-free survival benefit of daratumumab added to bortezomib, lenalidomide and dexamethasone around transplant in newly diagnosed transplant-eligible myeloma to older adults goes beyond a protocol with an upper age limit.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of daratumumab added to bortezomib, lenalidomide and dexamethasone around transplant in newly diagnosed transplant-eligible myeloma to this group assumes the effect and tolerability seen in trial patients up to the age limit hold in older adults.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03710603) set an upper age limit of 70 years.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03710603, maximum age field",
            url: "https://clinicaltrials.gov/study/NCT03710603",
            text: "70 Years",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mm-karmma-pfs-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "mm-karmma-pfs",
        premiseSituation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["two", "three", "four"],
          myelomaExposure: ["triple-class", "triple-class-refractory"],
          lastRegimenRefractory: ["yes"],
          priorBcma: ["none"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["idecabtagene-vicleucel"],
        comparator: [{ kind: "strategy", id: "choice-of-five-standard-regimens" }],
        statement:
          "Extending the progression-free survival benefit of idecabtagene vicleucel over standard regimens in triple-class-exposed relapsed myeloma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of idecabtagene vicleucel over standard regimens in triple-class-exposed relapsed myeloma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03651128) limited enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03651128, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03651128",
            text: "Subject has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mm-karmma-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mm-karmma-pfs",
        premiseSituation: {
          cancer: "multiple-myeloma",
          performanceStatus: ["0-1"],
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["two", "three", "four"],
          myelomaExposure: ["triple-class", "triple-class-refractory"],
          lastRegimenRefractory: ["yes"],
          priorBcma: ["none"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["idecabtagene-vicleucel"],
        comparator: [{ kind: "strategy", id: "choice-of-five-standard-regimens" }],
        statement:
          "Extending the progression-free survival benefit of idecabtagene vicleucel over standard regimens in triple-class-exposed relapsed myeloma to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of idecabtagene vicleucel over standard regimens in triple-class-exposed relapsed myeloma to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03651128) excluded subjects with known central nervous system involvement with myeloma.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03651128, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03651128",
            text: "Subject with known central nervous system (CNS) involvement with myeloma.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mm-majestec-response-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "mm-majestec-response",
        premiseSituation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["three", "four", "five-or-more"],
          myelomaExposure: ["triple-class", "triple-class-refractory"],
          priorBcma: ["none"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["teclistamab"],
        statement:
          "Extending the response rate to teclistamab after three drug classes in relapsed myeloma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the response rate to teclistamab after three drug classes in relapsed myeloma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04557098) limited enrolment to ECOG performance status 0 or 1.",
        carries: "direction-only",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04557098, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04557098",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status score of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mm-majestec-c-response-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "mm-majestec-c-response",
        premiseSituation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["three", "four", "five-or-more"],
          myelomaExposure: ["triple-class", "triple-class-refractory"],
          priorBcma: ["car-t", "adc", "car-t-and-adc"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["teclistamab"],
        statement:
          "Extending the response rate to teclistamab after BCMA-directed treatment in relapsed myeloma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the response rate to teclistamab after BCMA-directed treatment in relapsed myeloma to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04557098) limited enrolment to ECOG performance status 0 or 1.",
        carries: "direction-only",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04557098, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04557098",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status score of 0 or 1",
            checkedOn: "2026-12-17",
          },
        },
      }),
    ],
    "cll-treatment": [
      envelopeTranslation({
        id: "cll-cll14-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-cll14-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["venetoclax", "obinutuzumab"],
        comparator: ["obinutuzumab", "chlorambucil"],
        statement:
          "Extending the progression-free survival benefit of fixed-duration venetoclax with obinutuzumab over chlorambucil with obinutuzumab in untreated chronic lymphocytic leukaemia with coexisting conditions to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of fixed-duration venetoclax with obinutuzumab over chlorambucil with obinutuzumab in untreated chronic lymphocytic leukaemia with coexisting conditions to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT02242942) excluded known central nervous system involvement.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02242942, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02242942",
            text: "Known central nervous system involvement",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-cll13-gv-pfs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "cll-cll13-gv-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["venetoclax", "obinutuzumab"],
        comparator: [
          "fludarabine",
          "cyclophosphamide",
          "rituximab",
          "bendamustine",
        ],
        statement:
          "Extending the progression-free survival benefit of venetoclax with obinutuzumab over chemoimmunotherapy in fit untreated chronic lymphocytic leukaemia to patients with moderate renal impairment goes beyond a protocol that required better kidney function.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of venetoclax with obinutuzumab over chemoimmunotherapy in fit untreated chronic lymphocytic leukaemia to this group assumes treatment exposure, tolerability and benefit in patients with moderate renal impairment match those of trial patients with better kidney function.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT02950051) required a creatinine clearance of at least 70 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02950051, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02950051",
            text: "Creatinine clearance ≥70ml/min directly measured with 24hr urine collection or calculated according to the modified formula of Cockcroft and Gault (for men: GFR ≈ ((140 - age) x bodyweight) / (72 x creatinine), for women x 0, 85). For patients with creatinine values within the normal range the calculation of the clearance is not necessary. Dehydrated patients with an estimated creatinine clearance less than 70 ml/min may be eligible if a repeat estimate after adequate hydration is \\> 70 ml/min",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-glow-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-glow-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ibrutinib", "venetoclax"],
        comparator: ["obinutuzumab", "chlorambucil"],
        statement:
          "Extending the progression-free survival benefit of fixed-duration ibrutinib with venetoclax over chlorambucil with obinutuzumab in older or comorbid untreated chronic lymphocytic leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of fixed-duration ibrutinib with venetoclax over chlorambucil with obinutuzumab in older or comorbid untreated chronic lymphocytic leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03462719) excluded central nervous system involvement or suspected Richter syndrome.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03462719, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03462719",
            text: "Central nervous system (CNS) involvement or suspected Richter's syndrome",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-elevate-tn-ao-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-elevate-tn-ao-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["acalabrutinib", "obinutuzumab"],
        comparator: ["obinutuzumab", "chlorambucil"],
        statement:
          "Extending the progression-free survival benefit of acalabrutinib with obinutuzumab over obinutuzumab with chlorambucil in older or comorbid untreated chronic lymphocytic leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of acalabrutinib with obinutuzumab over obinutuzumab with chlorambucil in older or comorbid untreated chronic lymphocytic leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT02475681) excluded known central nervous system lymphoma or leukaemia.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02475681, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02475681",
            text: "Known CNS lymphoma or leukemia.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-sequoia-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-sequoia-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["zanubrutinib"],
        comparator: ["bendamustine", "rituximab"],
        statement:
          "Extending the progression-free survival benefit of zanubrutinib over bendamustine with rituximab in untreated chronic lymphocytic leukaemia with intact TP53 to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of zanubrutinib over bendamustine with rituximab in untreated chronic lymphocytic leukaemia with intact TP53 to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03336333) excluded known central nervous system involvement by leukaemia or lymphoma.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03336333, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03336333",
            text: "Known central nervous system involvement by leukemia or lymphoma",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-alpine-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-alpine-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["zanubrutinib"],
        comparator: ["ibrutinib"],
        statement:
          "Extending the progression-free survival benefit of zanubrutinib over ibrutinib in relapsed or refractory chronic lymphocytic leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of zanubrutinib over ibrutinib in relapsed or refractory chronic lymphocytic leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT03734016) excluded known central nervous system involvement by leukaemia or lymphoma.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03734016, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03734016",
            text: "Known central nervous system involvement by leukemia or lymphoma",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-murano-pfs-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "cll-murano-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["venetoclax", "rituximab"],
        comparator: ["bendamustine", "rituximab"],
        statement:
          "Extending the progression-free survival benefit of venetoclax with rituximab over bendamustine with rituximab in relapsed or refractory chronic lymphocytic leukaemia to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of venetoclax with rituximab over bendamustine with rituximab in relapsed or refractory chronic lymphocytic leukaemia to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT02005471) required an ECOG performance score of 1 or lower.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02005471, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02005471",
            text: "Eastern Cooperative Oncology Group (ECOG) performance score of less than or equal to (\\</=) 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cll-bruin-322-pfs-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cll-bruin-322-pfs",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pirtobrutinib", "venetoclax", "rituximab"],
        comparator: ["venetoclax", "rituximab"],
        statement:
          "Extending the progression-free survival benefit of adding pirtobrutinib to venetoclax with rituximab in relapsed or refractory chronic lymphocytic leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the progression-free survival benefit of adding pirtobrutinib to venetoclax with rituximab in relapsed or refractory chronic lymphocytic leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04965493) excluded central nervous system involvement.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04965493, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04965493",
            text: "Central nervous system (CNS) involvement",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "cml-treatment": [
      envelopeTranslation({
        id: "cml-iris-os-age-envelope",
        criterion: "age",
        premiseClaimId: "cml-iris-os",
        premiseSituation: {
          cancer: "cml-chronic-phase",
          cmlSetting: ["newly-diagnosed"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["imatinib"],
        statement:
          "Extending the long-term overall survival of imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to older adults goes beyond a protocol with an upper age limit.",
        assumptionStatement:
          "Carrying the long-term overall survival of imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to this group assumes the effect and tolerability seen in trial patients up to the age limit hold in older adults.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT00006343) enrolled adults aged 18 to 70.",
        carries: "direction-only",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00006343, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00006343",
            text: "Age: 18 to 70 Performance status: ECOG 0-2",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cml-bfore-mmr-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cml-bfore-mmr",
        premiseSituation: {
          cancer: "cml-chronic-phase",
          cmlSetting: ["newly-diagnosed"],
        },
        outcome: { endpoint: "major-molecular-response" },
        intervention: ["bosutinib"],
        comparator: ["imatinib"],
        statement:
          "Extending the major molecular response advantage of bosutinib over imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the major molecular response advantage of bosutinib over imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT02130557) excluded any past or current central nervous system involvement, including leptomeningeal leukaemia.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02130557, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02130557",
            text: "Any past or current Central Nervous System (CNS) involvement, including leptomeningeal leukemia.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cml-asc4first-mmr-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "cml-asc4first-mmr",
        premiseSituation: {
          cancer: "cml-chronic-phase",
          cmlSetting: ["newly-diagnosed"],
        },
        outcome: { endpoint: "major-molecular-response" },
        intervention: ["asciminib"],
        comparator: [
          { kind: "strategy", id: "investigator-selected-first-line-tki" },
        ],
        statement:
          "Extending the major molecular response advantage of first-line asciminib over investigator-selected tyrosine kinase inhibitors in newly diagnosed chronic-phase chronic myeloid leukaemia to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the major molecular response advantage of first-line asciminib over investigator-selected tyrosine kinase inhibitors in newly diagnosed chronic-phase chronic myeloid leukaemia to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04971226) limited enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04971226, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04971226",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cml-asc4first-mmr-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cml-asc4first-mmr",
        premiseSituation: {
          cancer: "cml-chronic-phase",
          cmlSetting: ["newly-diagnosed"],
        },
        outcome: { endpoint: "major-molecular-response" },
        intervention: ["asciminib"],
        comparator: [
          { kind: "strategy", id: "investigator-selected-first-line-tki" },
        ],
        statement:
          "Extending the major molecular response advantage of first-line asciminib over investigator-selected tyrosine kinase inhibitors in newly diagnosed chronic-phase chronic myeloid leukaemia to patients with active central nervous system involvement goes beyond a protocol that excluded such involvement.",
        assumptionStatement:
          "Carrying the major molecular response advantage of first-line asciminib over investigator-selected tyrosine kinase inhibitors in newly diagnosed chronic-phase chronic myeloid leukaemia to this group assumes disease control and safety in patients with active central nervous system involvement match those of the trial population, which excluded it.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04971226) excluded known cytopathologically confirmed central nervous system infiltration.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04971226, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04971226",
            text: "Known cytopathologically confirmed CNS infiltration (in absence of suspicion of CNS involvement, lumbar puncture not required).",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cml-asc4first-imatinib-ecog-envelope",
        criterion: "ecog",
        premiseClaimId: "cml-asc4first-imatinib",
        premiseSituation: {
          cancer: "cml-chronic-phase",
          cmlSetting: ["newly-diagnosed"],
        },
        outcome: { endpoint: "major-molecular-response" },
        intervention: ["asciminib"],
        comparator: ["imatinib"],
        statement:
          "Extending the major molecular response advantage of first-line asciminib over imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the major molecular response advantage of first-line asciminib over imatinib in newly diagnosed chronic-phase chronic myeloid leukaemia to this group assumes tolerability and baseline frailty in patients with ECOG 2 performance status do not change the size of the effect seen in fitter trial patients.",
        protocolExclusionStatement:
          "The protocol (ClinicalTrials.gov NCT04971226) limited enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04971226, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04971226",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
  },
});
