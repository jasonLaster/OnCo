import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 5D (GU and gynaecologic, December 2026):
 * Bridges the eight remaining unbridged absence claims across the renal, urothelial and ovarian slices,
 * and adds typed enrolment-envelope and anchored indirect-comparison translation claims across
 * rcc-treatment, urothelial-treatment, ovarian-maintenance, ovarian-recurrent, metastatic-prostate and
 * prostate-localised. Envelope quotes are verbatim protocol text recorded in the enrolment envelopes.
 */
export const translationWave5dGuGyn = defineTranslationWave({
  wave: "translation-wave-5d-gu-gyn-2026-12",
  slices: {
    "rcc-treatment": [
      {
        id: "rcc-favorable-risk-survival-translation",
        statement:
          "No randomised trial has enrolled only favourable-risk clear-cell renal cell carcinoma to test whether a first-line checkpoint inhibitor combination improves overall survival over sunitinib; any survival advantage in that group is inferred from all-risk trials that were open to every IMDC risk group.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          imdcRisk: ["favorable"],
          rccHistology: ["clear-cell"],
        },
        outcome: { endpoint: "overall-survival" },
        comparator: ["sunitinib"],
        premises: [
          "rcc-1l-favorable-risk-os-benefit-not-shown",
          "rcc-1l-lenvatinib-pembrolizumab-os",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing",
          "rcc-no-favorable-risk-only-survival-trial",
        ],
        absencePremises: ["rcc-no-favorable-risk-only-survival-trial"],
        assumptions: [
          {
            id: "all-risk-survival-holds-in-favorable-risk",
            kind: "effect-homogeneity",
            statement:
              "Reading the all-risk survival results of CLEAR and CheckMate 9ER as evidence for favourable-risk disease assumes the relative survival effect over sunitinib does not differ by IMDC risk group.",
            from: ["rcc-1l-lenvatinib-pembrolizumab-os", "rcc-1l-nivolumab-cabozantinib-os-narrowing"],
            bridges: ["imdcRisk"],
            carries: "direction-only",
            failsTo: "no-effect",
            untestedPer: "rcc-no-favorable-risk-only-survival-trial",
            defeater: {
              id: "rcc-favorable-risk-no-dedicated-trial",
              statement:
                "No randomised trial has enrolled only favourable-risk disease to test a first-line checkpoint inhibitor combination against sunitinib for overall survival.",
              basis: { claim: "rcc-no-favorable-risk-only-survival-trial" },
            },
          },
        ],
      },
      {
        id: "rcc-cytoreductive-nephrectomy-immunotherapy-translation",
        statement:
          "No reported randomised trial has tested whether removing the primary kidney tumour adds to first-line immunotherapy-based treatment for metastatic clear-cell renal cell carcinoma; extending the survival benefit seen with systemic immunotherapy regimens to a strategy that includes nephrectomy rests on trials that did not randomise surgery, while PROBE, NORDIC-SUN and ITALIC-RCC are still recruiting.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          rccHistology: ["clear-cell"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "procedure", id: "cytoreductive-nephrectomy" }],
        premises: [
          "rcc-1l-lenvatinib-pembrolizumab-os",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing",
          "rcc-no-reported-randomized-cytoreductive-nephrectomy-with-immunotherapy",
        ],
        absencePremises: ["rcc-no-reported-randomized-cytoreductive-nephrectomy-with-immunotherapy"],
        assumptions: [
          {
            id: "systemic-survival-gain-persists-with-nephrectomy",
            kind: "effect-homogeneity",
            statement:
              "Reading the survival gain of first-line immunotherapy-based combinations against sunitinib as the effect of the same regimens combined with cytoreductive nephrectomy assumes the surgery neither adds nor removes survival benefit beyond the systemic regimen.",
            from: ["rcc-1l-lenvatinib-pembrolizumab-os", "rcc-1l-nivolumab-cabozantinib-os-narrowing"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "rcc-no-reported-randomized-cytoreductive-nephrectomy-with-immunotherapy",
            defeater: {
              id: "rcc-cytoreductive-nephrectomy-no-reported-rct",
              statement:
                "No reported randomised trial has tested cytoreductive nephrectomy added to immunotherapy-based first-line treatment in metastatic clear-cell renal cell carcinoma.",
              basis: { claim: "rcc-no-reported-randomized-cytoreductive-nephrectomy-with-immunotherapy" },
            },
          },
        ],
      },
      {
        id: "rcc-pembrolizumab-axitinib-vs-nivolumab-cabozantinib-indirect",
        statement:
          "No randomised trial compares first-line pembrolizumab plus axitinib directly against nivolumab plus cabozantinib in clear-cell renal cell carcinoma; weighing KEYNOTE-426 against CheckMate 9ER through their shared sunitinib control assumes the survival effect against sunitinib transfers across the two trial populations.",
        situation: {
          "cancer": "rcc",
          "phase": [
            "metastatic-first-line"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "pembrolizumab",
          "axitinib"
        ],
        comparator: [
          "nivolumab",
          "cabozantinib"
        ],
        premises: [
          "rcc-1l-pembrolizumab-axitinib-os-trend",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing pembrolizumab plus axitinib against nivolumab plus cabozantinib through their shared sunitinib control assumes the relative effect of pembrolizumab plus axitinib against their shared sunitinib control carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "rcc-1l-pembrolizumab-axitinib-os-trend"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "rcc-pembrolizumab-axitinib-nivolumab-cabozantinib-no-rct",
              statement:
                "KEYNOTE-426 and CheckMate 9ER each compared their regimen with sunitinib and neither randomised the two regimens against each other.",
              basis: { claim: "rcc-1l-pembrolizumab-axitinib-os-trend" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing nivolumab plus cabozantinib against pembrolizumab plus axitinib through their shared sunitinib control assumes the relative effect of nivolumab plus cabozantinib against their shared sunitinib control carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "rcc-1l-nivolumab-cabozantinib-os-narrowing"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "rcc-lenvatinib-pembrolizumab-vs-nivolumab-cabozantinib-indirect",
        statement:
          "No randomised trial compares first-line lenvatinib plus pembrolizumab directly against nivolumab plus cabozantinib in clear-cell renal cell carcinoma; weighing CLEAR against CheckMate 9ER through their shared sunitinib control assumes the survival effect against sunitinib transfers across the two trial populations.",
        situation: {
          "cancer": "rcc",
          "phase": [
            "metastatic-first-line"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "lenvatinib",
          "pembrolizumab"
        ],
        comparator: [
          "nivolumab",
          "cabozantinib"
        ],
        premises: [
          "rcc-1l-lenvatinib-pembrolizumab-os",
          "rcc-1l-nivolumab-cabozantinib-os-narrowing"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing lenvatinib plus pembrolizumab against nivolumab plus cabozantinib through their shared sunitinib control assumes the relative effect of lenvatinib plus pembrolizumab against their shared sunitinib control carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "rcc-1l-lenvatinib-pembrolizumab-os"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "rcc-lenvatinib-pembrolizumab-nivolumab-cabozantinib-no-rct",
              statement:
                "CLEAR and CheckMate 9ER each compared their regimen with sunitinib and neither randomised the two regimens against each other.",
              basis: { claim: "rcc-1l-lenvatinib-pembrolizumab-os" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing nivolumab plus cabozantinib against lenvatinib plus pembrolizumab through their shared sunitinib control assumes the relative effect of nivolumab plus cabozantinib against their shared sunitinib control carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "rcc-1l-nivolumab-cabozantinib-os-narrowing"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      envelopeTranslation({
        id: "rcc-keynote-564-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "rcc-adj-pembrolizumab-os",
        premiseSituation: {
          "cancer": "rcc",
          "phase": [
            "adjuvant-after-primary-surgery"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "pembrolizumab"
        ],
        statement:
          "Extending the KEYNOTE-564 overall survival result for adjuvant pembrolizumab after nephrectomy in clear-cell renal cell carcinoma to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying KEYNOTE-564's relative survival effect of adjuvant pembrolizumab into ECOG 2 patients assumes tolerability of a year of immunotherapy and competing non-cancer mortality do not erode the effect after nephrectomy.",
        protocolExclusionStatement:
          "KEYNOTE-564 restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03142334, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03142334",
            text: "Has an Eastern Cooperative Oncology Group Performance Status (ECOG PS) score of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "rcc-checkmate-214-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
        premiseSituation: {
          "cancer": "rcc",
          "phase": [
            "metastatic-first-line"
          ],
          "imdcRisk": [
            "intermediate",
            "poor"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "nivolumab",
          "ipilimumab"
        ],
        comparator: [
          "sunitinib"
        ],
        statement:
          "Extending the CheckMate 214 survival result for nivolumab plus ipilimumab against sunitinib in intermediate- and poor-risk clear-cell renal cell carcinoma to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying CheckMate 214's survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit of dual checkpoint blockade over sunitinib.",
        protocolExclusionStatement:
          "CheckMate 214 excluded patients with any history of or current central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02231749, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02231749",
            text: "Any history of or current central nervous system (CNS) metastases. Baseline imaging of the brain is required within 28 days prior to randomization",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "rcc-checkmate-9er-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "rcc-1l-nivolumab-cabozantinib-os-narrowing",
        premiseSituation: {
          "cancer": "rcc",
          "phase": [
            "metastatic-first-line"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "nivolumab",
          "cabozantinib"
        ],
        comparator: [
          "sunitinib"
        ],
        statement:
          "Extending the CheckMate 9ER survival result for nivolumab plus cabozantinib against sunitinib in clear-cell renal cell carcinoma to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying CheckMate 9ER's survival direction into patients with active, untreated or progressing brain metastases assumes the combination keeps its advantage over sunitinib when intracranial disease is not controlled.",
        protocolExclusionStatement:
          "CheckMate 9ER excluded patients with any active central nervous system metastases, admitting only treated, stable disease.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03141177, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03141177",
            text: "Any active CNS metastases",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "rcc-keynote-426-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "rcc-1l-pembrolizumab-axitinib-os-trend",
        premiseSituation: {
          "cancer": "rcc",
          "phase": [
            "metastatic-first-line"
          ],
          "rccHistology": [
            "clear-cell"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "pembrolizumab",
          "axitinib"
        ],
        comparator: [
          "sunitinib"
        ],
        statement:
          "Extending the KEYNOTE-426 survival result for pembrolizumab plus axitinib against sunitinib in clear-cell renal cell carcinoma to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying KEYNOTE-426's survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit over sunitinib.",
        protocolExclusionStatement:
          "KEYNOTE-426 excluded patients with known active central nervous system metastases or carcinomatous meningitis.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02853331, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02853331",
            text: "Has known active CNS metastases and/or carcinomatous meningitis.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "urothelial-treatment": [
      {
        id: "uro-durvalumab-to-nivolumab-switch-translation",
        statement:
          "After perioperative durvalumab with chemotherapy for muscle-invasive bladder cancer, no completed randomised trial has compared switching to adjuvant nivolumab against continuing durvalumab; extending adjuvant nivolumab trial evidence to patients who have already had durvalumab before cystectomy assumes survival benefit is independent of earlier checkpoint inhibitor exposure.",
        situation: {
          "cancer": "muscle-invasive-bladder-cancer",
          "phase": [
            "post-neoadjuvant"
          ],
          "neoadjuvantImmunotherapy": [
            "given"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "nivolumab"
        ],
        comparator: [
          "durvalumab"
        ],
        premises: [
          "uro-cm274-os",
          "uro-niagara-os",
          "uro-no-switch"
        ],
        absencePremises: [
          "uro-no-switch"
        ],
        assumptions: [
          {
            id: "adjuvant-nivolumab-after-prior-immunotherapy",
            kind: "effect-homogeneity",
            statement:
              "Applying CheckMate 274's survival result to patients who already received preoperative durvalumab assumes that earlier checkpoint inhibitor exposure does not change the effect of adjuvant nivolumab.",
            from: [
              "uro-cm274-os"
            ],
            bridges: [
              "cancer",
              "phase",
              "neoadjuvantImmunotherapy",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "uro-no-switch",
            defeater: {
              id: "uro-switch-no-randomised-comparison",
              statement:
                "After durvalumab with chemotherapy before cystectomy, no completed randomised trial has compared switching to nivolumab against continuing durvalumab.",
              basis: { claim: "uro-no-switch" },
            },
          },
          {
            id: "niagara-continuation-comparator",
            kind: "effect-homogeneity",
            statement:
              "Using NIAGARA's survival result for perioperative durvalumab as the comparator for a switch to nivolumab assumes the durvalumab effect carries from the neoadjuvant setting into the post-cystectomy period.",
            from: [
              "uro-niagara-os"
            ],
            bridges: [
              "phase",
              "neoadjuvantImmunotherapy",
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "uro-no-switch",
          },
        ],
      },
      {
        id: "uro-second-line-after-ev-pembrolizumab-translation",
        statement:
          "No reported randomised trial establishes which second-line treatment works best after progression on first-line enfortumab vedotin plus pembrolizumab; second-line survival evidence from platinum-pretreated, checkpoint inhibitor-naive populations assumes earlier enfortumab vedotin and pembrolizumab exposure does not change later-line benefit.",
        situation: {
          "cancer": "urothelial",
          "phase": [
            "metastatic-later-line"
          ],
          "urothelialFirstLine": [
            "ev-pembrolizumab"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        premises: [
          "p132-kn-os-claim",
          "36240478-os-hr-claim",
          "uro-no-second-line"
        ],
        absencePremises: [
          "uro-no-second-line"
        ],
        assumptions: [
          {
            id: "keynote-045-after-ev-pembrolizumab",
            kind: "effect-homogeneity",
            statement:
              "Applying KEYNOTE-045's survival result after platinum chemotherapy to patients whose first-line treatment was enfortumab vedotin plus pembrolizumab assumes prior exposure to the same checkpoint inhibitor and antibody-drug conjugate does not change later-line benefit.",
            from: [
              "p132-kn-os-claim"
            ],
            bridges: [
              "urothelialFirstLine"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "uro-no-second-line",
            defeater: {
              id: "uro-second-line-no-randomised-comparison",
              statement:
                "No reported randomised comparison establishes which second-line treatment works best after progression on first-line enfortumab vedotin plus pembrolizumab.",
              basis: { claim: "uro-no-second-line" },
            },
          },
          {
            id: "fort-1-after-ev-pembrolizumab",
            kind: "effect-homogeneity",
            statement:
              "Applying FORT-1's survival result against chemotherapy to patients whose first-line treatment was enfortumab vedotin plus pembrolizumab assumes prior exposure does not change later-line benefit.",
            from: [
              "36240478-os-hr-claim"
            ],
            bridges: [
              "urothelialFirstLine"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "uro-no-second-line",
          },
        ],
      },
      envelopeTranslation({
        id: "uro-niagara-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "uro-niagara-os",
        premiseSituation: {
          "cancer": "muscle-invasive-bladder-cancer",
          "phase": [
            "neoadjuvant"
          ],
          "platinumFitness": [
            "cisplatin"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "durvalumab",
          "gemcitabine",
          "cisplatin"
        ],
        comparator: [
          "gemcitabine",
          "cisplatin"
        ],
        statement:
          "Extending the NIAGARA overall survival result for perioperative durvalumab with gemcitabine and cisplatin in muscle-invasive bladder cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying NIAGARA's relative survival effect of perioperative durvalumab into ECOG 2 patients assumes cisplatin delivery, surgical fitness and competing mortality in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "NIAGARA restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03732677, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03732677",
            text: "ECOG performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "uro-checkmate-901-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "uro-cm901-os",
        premiseSituation: {
          "cancer": "urothelial",
          "phase": [
            "metastatic-first-line"
          ],
          "platinumFitness": [
            "cisplatin"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "nivolumab",
          "gemcitabine",
          "cisplatin"
        ],
        comparator: [
          "gemcitabine",
          "cisplatin"
        ],
        statement:
          "Extending the CheckMate 901 survival result for nivolumab with gemcitabine and cisplatin in cisplatin-eligible metastatic urothelial cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying CheckMate 901's relative survival effect of adding nivolumab to cisplatin chemotherapy into ECOG 2 patients assumes cisplatin tolerability and competing mortality in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "CheckMate 901 restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03036098, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03036098",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "ovarian-maintenance": [
      {
        id: "ovarian-one-year-olaparib-translation",
        statement:
          "No randomised result establishes whether one year of first-line olaparib maintenance preserves progression-free survival compared with two years; reading the SOLO1 and PAOLA-1 progression-free survival results as evidence for a shorter course assumes the benefit does not depend on the length of exposure.",
        situation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "ovarianGrade": [
            "high-grade"
          ],
          "hrdStatus": [
            "hrd-positive"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "olaparib"
        ],
        regimen: "olaparib-one-year-maintenance",
        premises: [
          "ovarian-solo-pfs",
          "ovarian-paola-pfs-hrd",
          "ovarian-no-shorter-ola"
        ],
        absencePremises: [
          "ovarian-no-shorter-ola"
        ],
        assumptions: [
          {
            id: "two-year-benefit-holds-at-one-year",
            kind: "exposure-equivalence",
            statement:
              "Reading the progression-free survival benefit of SOLO1's two-year olaparib course as the benefit of a one-year course assumes the effect is not lost when treatment stops earlier.",
            from: [
              "ovarian-solo-pfs"
            ],
            bridges: [
              "hrdStatus",
              "regimen"
            ],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "ovarian-no-shorter-ola",
            defeater: {
              id: "ovarian-one-year-olaparib-no-randomised-result",
              statement:
                "No randomised result establishes whether one year of first-line olaparib preserves progression-free survival compared with two years.",
              basis: { claim: "ovarian-no-shorter-ola" },
            },
          },
          {
            id: "paola-two-year-benefit-holds-at-one-year",
            kind: "exposure-equivalence",
            statement:
              "Reading PAOLA-1's progression-free survival benefit of olaparib with bevacizumab as the benefit of one year of olaparib alone assumes bevacizumab and a longer exposure are not what carried the effect.",
            from: [
              "ovarian-paola-pfs-hrd"
            ],
            bridges: [
              "intervention",
              "comparator",
              "regimen"
            ],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "ovarian-no-shorter-ola",
          },
        ],
      },
      {
        id: "ovarian-niraparib-with-or-without-bevacizumab-translation",
        statement:
          "No reported randomised trial compares first-line niraparib maintenance with and without bevacizumab begun during chemotherapy on progression-free survival; reading niraparib results from PRIMA and the bevacizumab-combination benefit from PAOLA-1 as one another's substitute assumes the PARP inhibitor and bevacizumab effects combine without interaction.",
        situation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "ovarianGrade": [
            "high-grade"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "niraparib",
          "bevacizumab"
        ],
        comparator: [
          "niraparib"
        ],
        premises: [
          "ovarian-prima-pfs-hrd",
          "ovarian-paola-pfs-hrd",
          "ovarian-no-bev-with-niraparib"
        ],
        absencePremises: [
          "ovarian-no-bev-with-niraparib"
        ],
        assumptions: [
          {
            id: "prima-effect-persists-with-bevacizumab",
            kind: "effect-homogeneity",
            statement:
              "Reading PRIMA's niraparib maintenance benefit as the benefit of niraparib with bevacizumab assumes bevacizumab does not alter the niraparib effect.",
            from: [
              "ovarian-prima-pfs-hrd"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-bev-with-niraparib",
            defeater: {
              id: "ovarian-niraparib-bevacizumab-no-randomised-comparison",
              statement:
                "No reported randomised trial has compared first-line niraparib maintenance with and without bevacizumab for progression-free survival.",
              basis: { claim: "ovarian-no-bev-with-niraparib" },
            },
          },
          {
            id: "paola-combination-benefit-is-class-effect",
            kind: "mechanism",
            statement:
              "Treating PAOLA-1's olaparib and bevacizumab benefit as evidence for niraparib with bevacizumab assumes the combination benefit is shared across PARP inhibitors.",
            from: [
              "ovarian-paola-pfs-hrd"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-bev-with-niraparib",
          },
        ],
      },
      {
        id: "ovarian-olaparib-vs-niraparib-hrd-indirect",
        statement:
          "No randomised trial compares first-line olaparib directly against niraparib maintenance in HRD-positive advanced ovarian cancer; weighing SOLO1 against PRIMA through their placebo controls assumes the progression-free survival effect against placebo transfers across the trial populations.",
        situation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "ovarianGrade": [
            "high-grade"
          ],
          "hrdStatus": [
            "hrd-positive"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "olaparib"
        ],
        comparator: [
          "niraparib"
        ],
        premises: [
          "ovarian-solo-pfs",
          "ovarian-prima-pfs-hrd",
          "ovarian-no-head-to-head"
        ],
        absencePremises: [
          "ovarian-no-head-to-head"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing olaparib against niraparib through their placebo controls assumes the relative effect of olaparib against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovarian-solo-pfs"
            ],
            bridges: [
              "hrdStatus",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-head-to-head",
            defeater: {
              id: "ovarian-olaparib-niraparib-no-rct",
              statement:
                "The searches found no randomised head-to-head comparison of first-line olaparib with niraparib.",
              basis: { claim: "ovarian-no-head-to-head" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing niraparib against olaparib through their placebo controls assumes the relative effect of niraparib against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovarian-prima-pfs-hrd"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-head-to-head",
          },
        ],
      },
      {
        id: "ovarian-niraparib-vs-rucaparib-hrd-indirect",
        statement:
          "No randomised trial compares first-line niraparib directly against rucaparib maintenance in HRD-positive advanced ovarian cancer; weighing PRIMA against ATHENA-MONO through their placebo controls assumes the progression-free survival effect against placebo transfers across the trial populations.",
        situation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "ovarianGrade": [
            "high-grade"
          ],
          "hrdStatus": [
            "hrd-positive"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "niraparib"
        ],
        comparator: [
          "rucaparib"
        ],
        premises: [
          "ovarian-prima-pfs-hrd",
          "ovarian-athena-mono-pfs",
          "ovarian-no-head-to-head"
        ],
        absencePremises: [
          "ovarian-no-head-to-head"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing niraparib against rucaparib through their placebo controls assumes the relative effect of niraparib against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovarian-prima-pfs-hrd"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-head-to-head",
            defeater: {
              id: "ovarian-niraparib-rucaparib-no-rct",
              statement:
                "The searches found no randomised head-to-head comparison of first-line niraparib with rucaparib.",
              basis: { claim: "ovarian-no-head-to-head" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing rucaparib against niraparib through their placebo controls assumes the relative effect of rucaparib against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovarian-athena-mono-pfs"
            ],
            bridges: [
              "hrdStatus",
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovarian-no-head-to-head",
          },
        ],
      },
      envelopeTranslation({
        id: "ovarian-paola-1-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "ovarian-paola-pfs-hrd",
        premiseSituation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "hrdStatus": [
            "hrd-positive"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "firstLineBevacizumab": [
            "given"
          ],
          "ovarianGrade": [
            "high-grade"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "olaparib",
          "bevacizumab"
        ],
        comparator: [
          "bevacizumab"
        ],
        statement:
          "Extending the PAOLA-1 progression-free survival result for olaparib added to bevacizumab in HRD-positive advanced ovarian cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying PAOLA-1's relative progression-free survival effect of maintenance olaparib with bevacizumab into ECOG 2 patients assumes maintenance tolerability and bone marrow reserve in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "PAOLA-1 restricted enrolment to ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02477644",
            text: "I-9. Eastern Cooperative Oncology Group (ECOG) performance status 0-1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovarian-paola-1-os-brca-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "ovarian-paola-os-brca",
        premiseSituation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "hrdStatus": [
            "hrd-positive"
          ],
          "tumourBrca": [
            "mutated"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "firstLineBevacizumab": [
            "given"
          ],
          "ovarianGrade": [
            "high-grade"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "olaparib",
          "bevacizumab"
        ],
        comparator: [
          "bevacizumab"
        ],
        statement:
          "Extending the PAOLA-1 exploratory survival result for olaparib added to bevacizumab in tumour BRCA-mutated advanced ovarian cancer to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying PAOLA-1's exploratory survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit of maintenance olaparib with bevacizumab.",
        protocolExclusionStatement:
          "PAOLA-1 excluded patients with a history or clinical suspicion of brain metastases or spinal cord compression.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02477644",
            text: "E-19. History or clinical suspicion of brain metastases or spinal cord compression. CT/MRI of the brain is mandatory (within 4 weeks prior to randomization) in case of suspected brain metastases. Spinal MRI is mandatory (within 4 weeks prior to randomization) in case of suspected spinal cord compression.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovarian-paola-1-os-hrd-renal-envelope",
        criterion: "renal",
        premiseClaimId: "ovarian-paola-os-hrd",
        premiseSituation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "hrdStatus": [
            "hrd-positive"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "firstLineBevacizumab": [
            "given"
          ],
          "ovarianGrade": [
            "high-grade"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "olaparib",
          "bevacizumab"
        ],
        comparator: [
          "bevacizumab"
        ],
        statement:
          "Extending the PAOLA-1 exploratory survival result for olaparib added to bevacizumab in HRD-positive advanced ovarian cancer to patients with moderate renal impairment goes beyond a protocol that required preserved renal function.",
        assumptionStatement:
          "Carrying PAOLA-1's exploratory relative survival effect into patients with moderate renal impairment assumes reduced olaparib clearance and tolerability do not erode the effect.",
        protocolExclusionStatement:
          "PAOLA-1 required serum creatinine of at most 1.25 times the institutional upper limit of normal and creatinine clearance above 50 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02477644",
            text: "Serum creatinine ≤ 1.25 x institutional ULN and creatinine clearance \\> 50 mL/min.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovarian-athena-mono-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "ovarian-athena-mono-pfs",
        premiseSituation: {
          "cancer": "ovarian",
          "clinicalStage": [
            "III",
            "IV"
          ],
          "platinumResponse": [
            "complete-or-partial"
          ],
          "ovarianGrade": [
            "high-grade"
          ]
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "rucaparib"
        ],
        statement:
          "Extending the ATHENA-MONO progression-free survival result for first-line rucaparib maintenance in advanced ovarian cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying ATHENA-MONO's relative progression-free survival effect of rucaparib maintenance into ECOG 2 patients assumes maintenance tolerability in ECOG 2 patients does not erode the effect.",
        protocolExclusionStatement:
          "ATHENA-MONO restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03522246, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03522246",
            text: "ECOG performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "ovarian-recurrent": [
      {
        id: "ovrec-parp-retreatment-os-translation",
        statement:
          "The searches found one randomised placebo-controlled trial of PARP inhibitor retreatment after an earlier PARP inhibitor, and it measured progression-free survival; no randomised overall survival result exists for retreatment, so a survival benefit is inferred from progression-free survival after retreatment and from PARP inhibitor-naive survival data.",
        situation: {
          "cancer": "platinum-sensitive-ovarian-cancer",
          "priorParpInhibitor": [
            "exposed"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "olaparib"
        ],
        premises: [
          "ovrec-oreo-pfs-brca",
          "ovrec-oreo-pfs-nonbrca",
          "ovrec-solo2-os",
          "ovrec-no-parp-rechallenge-os"
        ],
        absencePremises: [
          "ovrec-no-parp-rechallenge-os"
        ],
        assumptions: [
          {
            id: "oreo-pfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "Reading OReO's progression-free survival gain from olaparib retreatment as a survival gain assumes delaying progression after an earlier PARP inhibitor translates into longer survival.",
            from: [
              "ovrec-oreo-pfs-brca",
              "ovrec-oreo-pfs-nonbrca"
            ],
            bridges: [
              "endpoint"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovrec-no-parp-rechallenge-os",
            defeater: {
              id: "ovrec-parp-retreatment-no-os-result",
              statement:
                "The searches found no randomised overall survival result for PARP inhibitor retreatment after an earlier PARP inhibitor.",
              basis: { claim: "ovrec-no-parp-rechallenge-os" },
            },
          },
          {
            id: "solo2-naive-os-holds-after-parp",
            kind: "effect-homogeneity",
            statement:
              "Applying SOLO2's survival result in PARP inhibitor-naive germline BRCA-mutated disease to patients already exposed to a PARP inhibitor assumes earlier exposure does not erode the survival effect.",
            from: [
              "ovrec-solo2-os"
            ],
            bridges: [
              "priorParpInhibitor"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovrec-no-parp-rechallenge-os",
          },
        ],
      },
      {
        id: "ovrec-mirvetuximab-vs-trastuzumab-deruxtecan-translation",
        statement:
          "No randomised trial compares mirvetuximab soravtansine with trastuzumab deruxtecan, or tests their order, in platinum-resistant ovarian cancer; survival evidence for mirvetuximab against chemotherapy and single-arm response evidence for trastuzumab deruxtecan cannot be placed side by side without cross-trial and cross-endpoint assumptions.",
        situation: {
          "cancer": "platinum-resistant-ovarian-cancer"
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "mirvetuximab-soravtansine"
        ],
        comparator: [
          "trastuzumab-deruxtecan"
        ],
        premises: [
          "ovrec-mirasol-os",
          "ovrec-dpt02-ovarian-ihc3-orr",
          "ovrec-no-adc-sequencing"
        ],
        absencePremises: [
          "ovrec-no-adc-sequencing"
        ],
        assumptions: [
          {
            id: "mirasol-chemotherapy-anchor",
            kind: "effect-homogeneity",
            statement:
              "Placing MIRASOL's survival effect against investigator-choice chemotherapy beside trastuzumab deruxtecan assumes the chemotherapy benchmark carries across two different antibody-drug conjugate populations.",
            from: [
              "ovrec-mirasol-os"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovrec-no-adc-sequencing",
            defeater: {
              id: "ovrec-adc-no-randomised-comparison",
              statement:
                "The searches found no randomised trial that compared mirvetuximab soravtansine with trastuzumab deruxtecan, or that tested the order of the two, in platinum-resistant ovarian cancer.",
              basis: { claim: "ovrec-no-adc-sequencing" },
            },
          },
          {
            id: "dpt02-response-stands-for-survival",
            kind: "endpoint-equivalence",
            statement:
              "Reading DESTINY-PanTumor02's single-arm response rate in HER2-high ovarian tumours as survival evidence assumes tumour response translates into longer survival in platinum-resistant disease.",
            from: [
              "ovrec-dpt02-ovarian-ihc3-orr"
            ],
            bridges: [
              "endpoint",
              "cancer"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ovrec-no-adc-sequencing",
          },
        ],
      },
      {
        id: "ovrec-aurelia-vs-rosella-indirect",
        statement:
          "No randomised trial compares bevacizumab with chemotherapy directly against relacorilant with nab-paclitaxel in platinum-resistant ovarian cancer; weighing AURELIA against ROSELLA on progression-free survival rests on different chemotherapy backbones and trial eras.",
        situation: {
          "cancer": "platinum-resistant-ovarian-cancer"
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "bevacizumab",
          {
            "kind": "strategy",
            "id": "investigator-choice-single-agent-chemotherapy"
          }
        ],
        comparator: [
          "relacorilant",
          "nab-paclitaxel"
        ],
        premises: [
          "ovrec-aurelia-pfs",
          "ovrec-rosella-pfs"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing bevacizumab with chemotherapy against relacorilant with nab-paclitaxel through their chemotherapy controls assumes the relative effect of bevacizumab with chemotherapy against their chemotherapy controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovrec-aurelia-pfs"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "ovrec-aurelia-rosella-no-rct",
              statement:
                "AURELIA and ROSELLA each compared their regimen with a chemotherapy control and neither randomised the two regimens against each other.",
              basis: { claim: "ovrec-aurelia-pfs" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing relacorilant with nab-paclitaxel against bevacizumab with chemotherapy through their chemotherapy controls assumes the relative effect of relacorilant with nab-paclitaxel against their chemotherapy controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "ovrec-rosella-pfs"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      envelopeTranslation({
        id: "ovrec-mirasol-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "ovrec-mirasol-os",
        premiseSituation: {
          "cancer": "platinum-resistant-ovarian-cancer",
          "ovarianGrade": [
            "high-grade"
          ],
          "folateReceptorAlpha": [
            "high"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "mirvetuximab-soravtansine"
        ],
        comparator: [
          {
            "kind": "strategy",
            "id": "investigator-choice-single-agent-chemotherapy"
          }
        ],
        statement:
          "Extending the MIRASOL overall survival result for mirvetuximab soravtansine in platinum-resistant, folate receptor alpha-high ovarian cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying MIRASOL's relative survival effect of mirvetuximab soravtansine into ECOG 2 patients assumes antibody-drug conjugate tolerability and ocular toxicity monitoring in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "MIRASOL restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04209855, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04209855",
            text: "Participant must have an Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovrec-mirasol-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "ovrec-mirasol-os",
        premiseSituation: {
          "cancer": "platinum-resistant-ovarian-cancer",
          "ovarianGrade": [
            "high-grade"
          ],
          "folateReceptorAlpha": [
            "high"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "mirvetuximab-soravtansine"
        ],
        comparator: [
          {
            "kind": "strategy",
            "id": "investigator-choice-single-agent-chemotherapy"
          }
        ],
        statement:
          "Extending the MIRASOL overall survival result for mirvetuximab soravtansine in platinum-resistant, folate receptor alpha-high ovarian cancer to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying MIRASOL's survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit over chemotherapy.",
        protocolExclusionStatement:
          "MIRASOL excluded participants with untreated or symptomatic central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04209855, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04209855",
            text: "Participants with untreated or symptomatic central nervous system (CNS) metastases",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovrec-rosella-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "ovrec-rosella-os",
        premiseSituation: {
          "cancer": "platinum-resistant-ovarian-cancer",
          "priorBevacizumab": [
            "given"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "relacorilant",
          "nab-paclitaxel"
        ],
        comparator: [
          "nab-paclitaxel"
        ],
        statement:
          "Extending the ROSELLA overall survival result for relacorilant with nab-paclitaxel in platinum-resistant ovarian cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying ROSELLA's relative survival effect of adding relacorilant to nab-paclitaxel into ECOG 2 patients assumes chemotherapy tolerability in ECOG 2 patients does not erode the effect.",
        protocolExclusionStatement:
          "ROSELLA restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT05257408, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT05257408",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "ovrec-rosella-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "ovrec-rosella-os",
        premiseSituation: {
          "cancer": "platinum-resistant-ovarian-cancer",
          "priorBevacizumab": [
            "given"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "relacorilant",
          "nab-paclitaxel"
        ],
        comparator: [
          "nab-paclitaxel"
        ],
        statement:
          "Extending the ROSELLA overall survival result for relacorilant with nab-paclitaxel in platinum-resistant ovarian cancer to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying ROSELLA's survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit over nab-paclitaxel alone.",
        protocolExclusionStatement:
          "ROSELLA excluded participants with any untreated or symptomatic central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT05257408, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT05257408",
            text: "Has any untreated or symptomatic central nervous system (CNS) metastases.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "metastatic-prostate": [
      {
        id: "mprost-enzalutamide-vs-apalutamide-indirect",
        statement:
          "No randomised trial compares enzalutamide directly against apalutamide added to androgen deprivation in metastatic hormone-sensitive prostate cancer; weighing ARCHES against TITAN through their placebo controls assumes the survival effect against placebo transfers across the two trial populations.",
        situation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "enzalutamide"
        ],
        comparator: [
          "apalutamide"
        ],
        premises: [
          "mprost-arches-os",
          "mprost-titan-os"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing enzalutamide against apalutamide through their placebo controls assumes the relative effect of enzalutamide against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "mprost-arches-os"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "mprost-enzalutamide-apalutamide-no-rct",
              statement:
                "ARCHES and TITAN each compared their drug with placebo and neither randomised the two drugs against each other.",
              basis: { claim: "mprost-arches-os" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing apalutamide against enzalutamide through their placebo controls assumes the relative effect of apalutamide against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "mprost-titan-os"
            ],
            bridges: [
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "mprost-abiraterone-vs-apalutamide-high-risk-indirect",
        statement:
          "No randomised trial compares abiraterone directly against apalutamide added to androgen deprivation in de novo high-risk metastatic hormone-sensitive prostate cancer; weighing LATITUDE against TITAN through their placebo controls assumes the survival effect against placebo transfers into the high-risk, de novo group.",
        situation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ],
          "mhspcPresentation": [
            "de-novo"
          ],
          "latitudeRisk": [
            "high"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "abiraterone"
        ],
        comparator: [
          "apalutamide"
        ],
        premises: [
          "mprost-latitude-os",
          "mprost-titan-os"
        ],
        assumptions: [
          {
            id: "first-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing abiraterone against apalutamide through their placebo controls assumes the relative effect of abiraterone against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "mprost-latitude-os"
            ],
            bridges: [
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "mprost-abiraterone-apalutamide-no-rct",
              statement:
                "LATITUDE and TITAN each compared their drug with placebo and neither randomised the two drugs against each other.",
              basis: { claim: "mprost-latitude-os" },
            },
          },
          {
            id: "second-trial-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing apalutamide against abiraterone through their placebo controls assumes the relative effect of apalutamide against their placebo controls carries across the two trials' populations, follow-up and subsequent therapy.",
            from: [
              "mprost-titan-os"
            ],
            bridges: [
              "mhspcPresentation",
              "latitudeRisk",
              "intervention",
              "comparator"
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      envelopeTranslation({
        id: "mprost-arches-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mprost-arches-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "enzalutamide"
        ],
        statement:
          "Extending the ARCHES survival result for enzalutamide added to androgen deprivation in metastatic hormone-sensitive prostate cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying ARCHES's relative survival effect of enzalutamide into ECOG 2 patients assumes androgen receptor inhibitor tolerability and frailty in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "ARCHES restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02677896, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02677896",
            text: "Subject has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-titan-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mprost-titan-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "apalutamide"
        ],
        statement:
          "Extending the TITAN survival result for apalutamide added to androgen deprivation in metastatic hormone-sensitive prostate cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying TITAN's relative survival effect of apalutamide into ECOG 2 patients assumes androgen receptor inhibitor tolerability and frailty in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "TITAN restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02489318, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02489318",
            text: "Eastern Cooperative Oncology Group Performance Status (ECOG PS) grade of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-arasens-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mprost-arasens-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "darolutamide",
          "docetaxel"
        ],
        comparator: [
          "docetaxel"
        ],
        statement:
          "Extending the ARASENS survival result for darolutamide added to docetaxel and androgen deprivation in metastatic hormone-sensitive prostate cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying ARASENS's relative survival effect of adding darolutamide to docetaxel into ECOG 2 patients assumes docetaxel tolerability in ECOG 2 patients does not erode the effect.",
        protocolExclusionStatement:
          "ARASENS restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02799602, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02799602",
            text: "An Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-psmafore-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mprost-psmafore-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mcrpc"
          ],
          "priorArpi": [
            "given"
          ],
          "priorTaxane": [
            "not-given"
          ],
          "psmaPet": [
            "positive"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "pluvicto"
        ],
        comparator: [
          "abiraterone",
          "enzalutamide"
        ],
        statement:
          "Extending the PSMAfore survival result for lutetium PSMA radioligand therapy against a switched androgen receptor inhibitor in taxane-naive metastatic castration-resistant prostate cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying PSMAfore's survival direction for lutetium PSMA radioligand therapy into ECOG 2 patients assumes marrow reserve and radioligand tolerability in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "PSMAfore restricted enrolment to ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04689828, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04689828",
            text: "Participants must have an ECOG performance status of 0 to 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-peace-1-os-renal-envelope",
        criterion: "renal",
        premiseClaimId: "mprost-peace1-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mhspc"
          ],
          "mhspcPresentation": [
            "de-novo"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "abiraterone",
          "docetaxel"
        ],
        comparator: [
          "docetaxel"
        ],
        statement:
          "Extending the PEACE-1 survival result for abiraterone added to docetaxel and androgen deprivation in de novo metastatic hormone-sensitive prostate cancer to patients with moderate renal impairment goes beyond a protocol that required preserved renal function.",
        assumptionStatement:
          "Carrying PEACE-1's relative survival effect into patients with moderate renal impairment assumes docetaxel handling and abiraterone exposure do not erode the effect.",
        protocolExclusionStatement:
          "PEACE-1 required serum creatinine below 1.5 times the upper limit of normal or a calculated creatinine clearance of at least 60 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01957436, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01957436",
            text: "Renal function: Serum creatinine < 1.5 x ULN or a calculated creatinine clearance ≥ 60 mL/min,",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-vision-os-renal-envelope",
        criterion: "renal",
        premiseClaimId: "mprost-vision-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mcrpc"
          ],
          "priorArpi": [
            "given"
          ],
          "priorTaxane": [
            "given"
          ],
          "psmaPet": [
            "positive"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "pluvicto"
        ],
        statement:
          "Extending the VISION survival result for lutetium PSMA radioligand therapy in taxane-exposed metastatic castration-resistant prostate cancer to patients with moderate renal impairment goes beyond a protocol that required preserved renal function.",
        assumptionStatement:
          "Carrying VISION's relative survival effect into patients with moderate renal impairment assumes renal handling of the radioligand does not change the benefit or tolerability.",
        protocolExclusionStatement:
          "VISION required serum or plasma creatinine at most 1.5 times the upper limit of normal or creatinine clearance of at least 50 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03511664, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03511664",
            text: "Serum/plasma creatinine =< 1.5 x ULN or creatinine clearance >= 50 mL/min",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mprost-cabazitaxel-card-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mprost-card-os",
        premiseSituation: {
          "cancer": "prostate",
          "prostateDiseaseState": [
            "mcrpc"
          ],
          "priorArpi": [
            "given"
          ],
          "priorTaxane": [
            "given"
          ],
          "arpiProgression": [
            "within-12-months"
          ]
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "cabazitaxel"
        ],
        comparator: [
          "abiraterone",
          "enzalutamide"
        ],
        statement:
          "Extending the CARD survival result for cabazitaxel against a switched androgen receptor inhibitor in taxane- and ARPI-pretreated metastatic castration-resistant prostate cancer to patients with active, untreated or progressing brain metastases goes beyond a protocol that excluded them.",
        assumptionStatement:
          "Carrying CARD's survival direction into patients with active, untreated or progressing brain metastases assumes intracranial disease does not change the benefit of cabazitaxel over a switched androgen receptor inhibitor.",
        protocolExclusionStatement:
          "CARD excluded patients with brain metastases, among other central nervous system conditions.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02485691, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02485691",
            text: "History of seizure, underlying brain injury with loss of consciousness, transient ischemic attack within the past 12 months, cerebral vascular accident, brain arteriovenous malformation, brain metastases, or the use of concomitant medications that may lower the seizure threshold.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "prostate-localised": [
      envelopeTranslation({
        id: "prostate-protect-deaths-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "prostate-protect-deaths",
        premiseSituation: {
          "cancer": "prostate",
          "prostateCpg": [
            "1",
            "2",
            "3"
          ]
        },
        outcome: { endpoint: "prostate-cancer-mortality" },
        statement:
          "Extending the ProtecT prostate cancer mortality comparison of active monitoring, surgery and radiotherapy in localised prostate cancer to older men goes beyond a protocol that capped enrolment age.",
        assumptionStatement:
          "Carrying ProtecT's relative mortality comparison into older men assumes competing mortality and treatment tolerability at older ages do not change the relative cancer-specific outcome.",
        protocolExclusionStatement:
          "ProtecT set a maximum age of 69 years at enrolment.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02044172, maximum age field",
            url: "https://clinicaltrials.gov/study/NCT02044172",
            text: "69 Years",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "prostate-short-adt-spread-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "prostate-short-adt-spread",
        premiseSituation: {
          "cancer": "prostate",
          "prostateCpg": [
            "2",
            "3"
          ]
        },
        outcome: { endpoint: "distant-metastasis" },
        statement:
          "Extending the short-term androgen deprivation with radiotherapy result for distant metastasis in intermediate- and unfavourable-risk localised prostate cancer to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the trial's relative distant metastasis effect of short-term androgen deprivation with radiotherapy into ECOG 2 patients assumes androgen deprivation tolerability and competing mortality in ECOG 2 patients do not erode the effect.",
        protocolExclusionStatement:
          "The trial restricted enrolment to Zubrod performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00936390, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00936390",
            text: "Zubrod Performance Status 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

  },
});
