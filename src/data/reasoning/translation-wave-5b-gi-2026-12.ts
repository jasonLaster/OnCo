import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 5B (December 2026): gastrointestinal and hepatobiliary slices.
 *
 * 1. Bridges all nine remaining unbridged GI/HPB absence claims (colon-adjuvant 3, metastatic-colorectal 1,
 *    pancreatic-first 2, hcc-treatment 2, incidental-gallbladder 1). Each cites its absence claim in
 *    `premises`, `absencePremises`, `untestedPer` and the defeater basis.
 * 2. Adds typed enrolment-envelope translations for the pivotal trials whose protocol excluded ECOG 2
 *    patients or those with moderate renal impairment or reduced cardiac function, across
 *    colon-adjuvant, metastatic-colorectal, pancreatic-first, hcc-treatment, biliary-tract-treatment,
 *    gastric-gej-treatment and anal-scc. Every protocol quote is verbatim from the trial's registry
 *    eligibility criteria (or, for ESPAC-4 and IDEA, the published methods) checked on 2026-12-12.
 */

const ctgov = (nct: string, text: string) => ({
  label: `ClinicalTrials.gov ${nct}, eligibility criteria`,
  url: `https://clinicaltrials.gov/study/${nct}`,
  text,
  checkedOn: "2026-12-12",
});

export const translationWave5bGi = defineTranslationWave({
  wave: "translation-wave-5b-gi-2026-12",
  slices: {
    "colon-adjuvant": [
      {
        id: "colon-circulate-us-ctdna-guided-translation",
        statement:
          "No reported result from CIRCULATE-US shows whether a tumour DNA blood test after surgery should steer adjuvant oxaliplatin chemotherapy in stage III colon cancer; carrying duration findings from IDEA, which did not test for tumour DNA, to patients grouped by that test rests on an untested assumption.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["III"],
          phase: ["adjuvant-after-primary-surgery"],
          primarySite: ["colon"],
          ctdna: ["not-detected"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: ["oxaliplatin"],
        comparator: ["oxaliplatin"],
        premises: ["colon-duration-depends-on-regimen", "colon-no-reported-circulate-us-result"],
        absencePremises: ["colon-no-reported-circulate-us-result"],
        assumptions: [
          {
            id: "idea-duration-effect-independent-of-ctdna",
            kind: "effect-homogeneity",
            statement:
              "Applying IDEA's finding that the cost of the shorter oxaliplatin course depended on the regimen to patients with no detectable circulating tumour DNA after surgery assumes the duration effect does not differ by tumour DNA result.",
            from: ["colon-duration-depends-on-regimen"],
            bridges: ["ctdna"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "colon-no-reported-circulate-us-result",
            defeater: {
              id: "colon-circulate-us-unreported",
              statement: "CIRCULATE-US has not reported a randomised result for tumour DNA-guided adjuvant chemotherapy in stage III colon cancer.",
              basis: { claim: "colon-no-reported-circulate-us-result" },
            },
          },
        ],
      },
      {
        id: "colon-dmmr-stage3-immunotherapy-alone-translation",
        statement:
          "No randomised trial has reported adjuvant checkpoint blockade without chemotherapy in stage III mismatch repair-deficient colon cancer; judging it from ATOMIC, where atezolizumab was added to chemotherapy, assumes the immunotherapy component carries the benefit without the chemotherapy backbone.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["III"],
          phase: ["adjuvant-after-primary-surgery"],
          primarySite: ["colon"],
          mismatchRepair: ["deficient"],
        },
        outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
        intervention: ["atezolizumab"],
        comparator: ["oxaliplatin", "fluorouracil"],
        premises: ["colon-dmmr-stage3-atomic-dfs", "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr"],
        absencePremises: ["colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr"],
        assumptions: [
          {
            id: "atomic-benefit-from-immunotherapy-component",
            kind: "mechanism",
            statement:
              "Reading ATOMIC's disease-free survival gain from adding atezolizumab to mFOLFOX6 as a gain from the checkpoint inhibitor alone assumes it does not depend on the chemotherapy given with it.",
            from: ["colon-dmmr-stage3-atomic-dfs"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr",
            defeater: {
              id: "colon-immunotherapy-alone-stage3-unreported",
              statement:
                "No randomised trial has reported adjuvant checkpoint blockade without chemotherapy against chemotherapy or chemo-immunotherapy after surgery for stage III mismatch repair-deficient colon cancer.",
              basis: { claim: "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr" },
            },
          },
        ],
      },
      {
        id: "colon-dmmr-stage2-immunotherapy-translation",
        statement:
          "No randomised trial has reported adjuvant checkpoint blockade for resected stage II mismatch repair-deficient colon cancer; applying ATOMIC, which enrolled stage III disease and added atezolizumab to chemotherapy, assumes the benefit reaches lower-risk stage II disease and does not depend on the chemotherapy.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["II"],
          phase: ["adjuvant-after-primary-surgery"],
          primarySite: ["colon"],
          mismatchRepair: ["deficient"],
        },
        outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
        intervention: ["atezolizumab"],
        comparator: [],
        premises: ["colon-dmmr-stage3-atomic-dfs", "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr"],
        absencePremises: ["colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr"],
        assumptions: [
          {
            id: "atomic-stage3-benefit-reaches-stage2",
            kind: "effect-homogeneity",
            statement:
              "Applying ATOMIC's relative reduction in recurrence or death with atezolizumab to stage II disease assumes the relative effect is the same at lower baseline recurrence risk.",
            from: ["colon-dmmr-stage3-atomic-dfs"],
            bridges: ["clinicalStage"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
            untestedPer: "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr",
            defeater: {
              id: "colon-immunotherapy-stage2-unreported",
              statement:
                "No randomised trial has reported adjuvant checkpoint blockade for resected stage II mismatch repair-deficient colon cancer, and the registered trial in high-risk stage II disease has not posted results.",
              basis: { claim: "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr" },
            },
          },
          {
            id: "atomic-chemotherapy-backbone-not-needed-stage2",
            kind: "mechanism",
            statement:
              "Judging atezolizumab on its own, or against no further treatment, from a trial that added it to mFOLFOX6 assumes the benefit does not depend on the chemotherapy.",
            from: ["colon-dmmr-stage3-atomic-dfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "colon-no-reported-rct-adjuvant-immunotherapy-stage2-dmmr",
          },
        ],
      },
      envelopeTranslation({
        id: "colon-idea-low-risk-capox-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "colon-duration-low-risk-capox",
        premiseSituation: {
          cancer: "colorectal",
          clinicalStage: ["III"],
          phase: ["adjuvant-after-primary-surgery"],
          primarySite: ["colon"],
          stageIIIRiskGroup: ["t1-3-n1"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: ["oxaliplatin", "capecitabine"],
        comparator: ["oxaliplatin", "capecitabine"],
        statement:
          "Applying IDEA's finding on the shorter CAPOX course in lower-risk stage III colon cancer to patients with ECOG 2 performance status goes beyond a pooled analysis restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying IDEA's relative disease-free survival comparison of three and six months of CAPOX into ECOG 2 patients assumes the neuropathy and tolerability advantage of the shorter course does not change who completes treatment.",
        protocolExclusionStatement: "The IDEA pooled stage III analysis included only patients with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "IDEA, pooled stage III analysis, Methods",
            url: "https://pubmed.ncbi.nlm.nih.gov/33271092/",
            text: "we included patients with stage III colon cancer aged at least 18 years with an Eastern Cooperative Oncology Group performance status of 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "colon-scot-capox-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "pool82-claim-p82-scot-capox-os",
        premiseSituation: {
          cancer: "colorectal",
          clinicalStage: ["II", "III"],
          phase: ["adjuvant-after-primary-surgery"],
          primarySite: ["colon", "rectum"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["oxaliplatin", "capecitabine"],
        comparator: ["oxaliplatin", "capecitabine"],
        statement:
          "Applying SCOT's overall survival comparison of three and six months of adjuvant CAPOX to patients with ECOG 2 performance status goes beyond a trial restricted to WHO performance status 0 to 1.",
        assumptionStatement:
          "Carrying SCOT's relative survival comparison into ECOG 2 patients assumes the shorter course is no worse when competing mortality and tolerability differ from the fitter patients enrolled.",
        protocolExclusionStatement: "SCOT restricted enrolment to WHO performance status 0 to 1.",
        protocolBasis: { quote: ctgov("NCT00749450", "WHO performance status 0-1") },
      }),
    ],

    "metastatic-colorectal": [
      {
        id: "mcrc-her2-first-line-translation",
        statement:
          "No reported randomised first-line result for tucatinib and trastuzumab with modified FOLFOX versus standard care exists in HER2-amplified RAS wild-type metastatic colorectal cancer; judging it from MOUNTAINEER's later-line single-arm response and survival assumes the activity seen after chemotherapy carries to untreated disease and stands for progression-free survival.",
        situation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          rasStatus: ["wild-type"],
          her2Status: ["amplified"],
        },
        outcome: { endpoint: "progression-free-survival" },
        premises: ["mcrc-mount-orr", "mcrc-mount-os", "mcrc-no-first-line-her2-result"],
        absencePremises: ["mcrc-no-first-line-her2-result"],
        assumptions: [
          {
            id: "mountaineer-later-line-activity-in-first-line",
            kind: "effect-homogeneity",
            statement:
              "Using MOUNTAINEER's activity in patients who had already received chemotherapy to represent first-line use assumes the combination works at least as well before resistance to chemotherapy has developed.",
            from: ["mcrc-mount-orr", "mcrc-mount-os"],
            bridges: ["phase"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mcrc-no-first-line-her2-result",
            defeater: {
              id: "mcrc-her2-first-line-unreported",
              statement: "The searches found no reported randomised first-line progression-free survival result for tucatinib and trastuzumab with modified FOLFOX versus standard care.",
              basis: { claim: "mcrc-no-first-line-her2-result" },
            },
          },
          {
            id: "mountaineer-response-stands-for-pfs",
            kind: "endpoint-equivalence",
            statement:
              "Treating MOUNTAINEER's confirmed response rate and single-arm survival as evidence about progression-free survival against standard care assumes response predicts a progression-free survival gain over a control arm.",
            from: ["mcrc-mount-orr", "mcrc-mount-os"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mcrc-no-first-line-her2-result",
          },
        ],
      },
      envelopeTranslation({
        id: "mcrc-keynote-177-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mcrc-kn-pfs",
        premiseSituation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          mismatchRepair: ["deficient"],
          checkpointEligibility: ["eligible"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab"],
        comparator: [{ kind: "strategy", id: "chemotherapy-with-or-without-targeted-therapy" }],
        statement:
          "Applying KEYNOTE-177's progression-free survival result for first-line pembrolizumab in mismatch repair-deficient metastatic colorectal cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying KEYNOTE-177's progression-free survival comparison into ECOG 2 patients assumes early progression, which crossed the chemotherapy curve in fitter patients, is not more frequent or more harmful with reduced fitness.",
        protocolExclusionStatement: "KEYNOTE-177 required ECOG performance status 0 or 1 within 10 days before study start.",
        protocolBasis: {
          quote: ctgov("NCT02563002", "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 10 days prior to study start"),
        },
      }),
      envelopeTranslation({
        id: "mcrc-paradigm-left-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mcrc-left-os",
        premiseSituation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          primarySide: ["left"],
          rasStatus: ["wild-type"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["panitumumab", "folfox"],
        comparator: ["bevacizumab", "folfox"],
        statement:
          "Applying PARADIGM's survival advantage for panitumumab over bevacizumab with mFOLFOX6 in left-sided RAS wild-type metastatic colorectal cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying PARADIGM's relative survival advantage into ECOG 2 patients assumes the skin and gastrointestinal toxicity of anti-EGFR therapy does not erode its benefit when reserve is lower.",
        protocolExclusionStatement: "PARADIGM required ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT02394795", "ECOG performance status (PS) of 0 or 1") },
      }),
      envelopeTranslation({
        id: "mcrc-breakwater-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mcrc-breakwater-os",
        premiseSituation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          rasStatus: ["wild-type"],
          brafStatus: ["v600e"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["encorafenib", "cetuximab", "folfox"],
        comparator: [{ kind: "strategy", id: "chemotherapy-with-or-without-bevacizumab" }],
        statement:
          "Applying BREAKWATER's interim survival advantage for first-line encorafenib, cetuximab and mFOLFOX6 in BRAF V600E-mutant metastatic colorectal cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying BREAKWATER's relative survival advantage into ECOG 2 patients assumes a three-drug targeted regimen with oxaliplatin chemotherapy can be delivered at similar dose intensity in less fit patients.",
        protocolExclusionStatement: "BREAKWATER restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT04607421", "ECOG PS 0-1") },
      }),
      envelopeTranslation({
        id: "mcrc-sunlight-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mcrc-sunlight-os",
        premiseSituation: {
          cancer: "colorectal",
          phase: ["metastatic-later-line"],
          priorCrcLines: ["one", "two"],
          crcChemoRefractory: ["yes"],
          crcSalvage: ["neither"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["trifluridine-tipiracil", "bevacizumab"],
        comparator: ["trifluridine-tipiracil"],
        statement:
          "Applying SUNLIGHT's survival advantage for adding bevacizumab to trifluridine-tipiracil in refractory metastatic colorectal cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying SUNLIGHT's relative survival advantage into ECOG 2 patients assumes the added bevacizumab toxicity does not remove the benefit in later-line patients with less reserve.",
        protocolExclusionStatement: "SUNLIGHT required ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT04737187", "Eastern Cooperative Oncology Group performance status (ECOG PS) 0 or 1") },
      }),
      envelopeTranslation({
        id: "mcrc-tribe2-pfs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "mcrc-tribe-pfs",
        premiseSituation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          crcTripletFitness: ["meets-tribe2"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["folfoxiri", "bevacizumab"],
        comparator: ["folfox", "folfiri", "bevacizumab"],
        statement:
          "Applying TRIBE2's progression-free survival advantage for upfront FOLFOXIRI with bevacizumab to patients with moderate renal impairment goes beyond a trial that required adequate renal function.",
        assumptionStatement:
          "Carrying TRIBE2's relative progression-free survival advantage into patients with creatinine clearance of 30 to 50 mL/min assumes irinotecan and oxaliplatin exposure and toxicity are not altered enough to change the benefit of the triplet.",
        protocolExclusionStatement: "TRIBE2 required creatinine clearance above 50 mL/min or serum creatinine up to 1.5 times the upper limit of normal.",
        protocolBasis: { quote: ctgov("NCT02339116", "Creatinine clearance >50 mL/min or serum creatinine 1.5 x UNL") },
      }),
    ],

    "pancreatic-first": [
      {
        id: "panc-perioperative-vs-postoperative-folfirinox-translation",
        statement:
          "No overall survival result from Alliance A021806 or PREOPANC-3 compares perioperative with entirely postoperative modified FOLFIRINOX in resectable pancreatic cancer; weighing the sequences from PRODIGE 24 and NORPACT-1 assumes results from different sequencing designs and comparators carry across.",
        situation: {
          cancer: "pancreatic",
          phase: ["neoadjuvant"],
          resectability: ["resectable"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["folfirinox"],
        comparator: ["folfirinox"],
        premises: ["panc-adjuvant-os", "panc-norpact", "panc-await-sequence"],
        absencePremises: ["panc-await-sequence"],
        assumptions: [
          {
            id: "prodige-24-adjuvant-benefit-carries-to-sequence-choice",
            kind: "effect-homogeneity",
            statement:
              "Using PRODIGE 24's survival gain from postoperative modified FOLFIRINOX over gemcitabine as the postoperative arm of the comparison assumes that benefit holds in resectable disease irrespective of whether chemotherapy also precedes surgery.",
            from: ["panc-adjuvant-os"],
            bridges: ["phase", "resectability", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "panc-await-sequence",
            defeater: {
              id: "panc-sequence-os-unreported",
              statement:
                "The searches found no overall survival results from Alliance A021806 or PREOPANC-3 comparing perioperative with entirely postoperative modified FOLFIRINOX in resectable disease.",
              basis: { claim: "panc-await-sequence" },
            },
          },
          {
            id: "norpact-surgery-first-stands-for-postoperative-folfirinox",
            kind: "exposure-equivalence",
            statement:
              "Reading NORPACT-1's comparison of preoperative FOLFIRINOX with surgery first as the comparison with entirely postoperative modified FOLFIRINOX assumes the surgery-first arm received postoperative chemotherapy of matching regimen, timing and completion.",
            from: ["panc-norpact"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "panc-await-sequence",
          },
        ],
      },
      {
        id: "panc-ras-inhibitor-first-line-translation",
        statement:
          "The searches found no randomised first-line result from RASolute-303 for adding daraxonrasib to gemcitabine and nab-paclitaxel; MPACT supports the chemotherapy backbone alone, so any benefit of the added RAS inhibitor rests on an assumption the backbone evidence cannot test.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["daraxonrasib", "gemcitabine-nab-paclitaxel"],
        comparator: ["gemcitabine-nab-paclitaxel"],
        premises: ["panc-mpact-os", "panc-await-ras"],
        absencePremises: ["panc-await-ras"],
        assumptions: [
          {
            id: "mpact-backbone-stands-with-added-ras-inhibitor",
            kind: "effect-homogeneity",
            statement:
              "Using MPACT's survival gain for gemcitabine plus nab-paclitaxel over gemcitabine as the foundation of a daraxonrasib combination assumes the backbone keeps its benefit and the added RAS inhibitor does not blunt it.",
            from: ["panc-mpact-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "panc-await-ras",
            defeater: {
              id: "panc-ras-first-line-unreported",
              statement: "The searches found no randomized first-line results from RASolute-303 for adding daraxonrasib to gemcitabine and nab-paclitaxel.",
              basis: { claim: "panc-await-ras" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "panc-prodige-24-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "panc-adjuvant-os",
        premiseSituation: {
          cancer: "pancreatic",
          phase: ["adjuvant-after-primary-surgery"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["folfirinox"],
        comparator: ["gemcitabine"],
        statement:
          "Applying PRODIGE 24's survival advantage for adjuvant modified FOLFIRINOX over gemcitabine after pancreatic resection to patients with ECOG 2 performance status goes beyond a trial restricted to WHO performance status 0 to 1.",
        assumptionStatement:
          "Carrying PRODIGE 24's relative survival advantage into ECOG 2 patients assumes the heavier toxicity of the triplet after major surgery does not reduce treatment completion enough to remove the benefit.",
        protocolExclusionStatement: "PRODIGE 24 restricted enrolment to WHO performance status 0 to 1.",
        protocolBasis: { quote: ctgov("NCT01526135", "WHO performance status 0-1.") },
      }),
      envelopeTranslation({
        id: "panc-espac-4-os-renal-envelope",
        criterion: "renal",
        premiseClaimId: "panc-gemcap-os",
        premiseSituation: {
          cancer: "pancreatic",
          phase: ["adjuvant-after-primary-surgery"],
          performanceStatus: ["0-1", "2"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["gemcitabine", "capecitabine"],
        comparator: ["gemcitabine"],
        statement:
          "Applying ESPAC-4's survival advantage for adding capecitabine to adjuvant gemcitabine after pancreatic resection to patients with moderate renal impairment goes beyond a trial that required adequate creatinine clearance.",
        assumptionStatement:
          "Carrying ESPAC-4's relative survival advantage into patients with creatinine clearance below 50 mL/min assumes capecitabine, which is cleared by the kidney, can be given at a safe adjusted dose without losing its benefit.",
        protocolExclusionStatement: "ESPAC-4 required a creatinine clearance of at least 50 mL/min.",
        protocolBasis: {
          quote: {
            label: "ESPAC4, eligibility",
            url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11949205/",
            text: "Patients were required to have had an adequate recovery from surgery, a WHO performance score of 2 or less, a creatinine clearance of at least 50 mL/min, and a life expectancy of more than 3 months.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "panc-napoli-3-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "panc-nalirifox-os",
        premiseSituation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["nalirifox"],
        comparator: ["gemcitabine-nab-paclitaxel"],
        statement:
          "Applying NAPOLI-3's survival advantage for NALIRIFOX over gemcitabine and nab-paclitaxel in untreated metastatic pancreatic cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying NAPOLI-3's relative survival advantage into ECOG 2 patients assumes a four-drug cytotoxic regimen remains tolerable and deliverable at similar intensity with less physiological reserve.",
        protocolExclusionStatement: "NAPOLI-3 restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT04083235", "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.") },
      }),
      envelopeTranslation({
        id: "panc-prodige-4-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "panc-folfirinox-os",
        premiseSituation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["folfirinox"],
        comparator: ["gemcitabine"],
        statement:
          "Applying PRODIGE 4's survival advantage for first-line FOLFIRINOX over gemcitabine in metastatic pancreatic cancer to patients with ECOG 2 performance status goes beyond a trial restricted to WHO performance status 0 to 1.",
        assumptionStatement:
          "Carrying PRODIGE 4's relative survival advantage into ECOG 2 patients assumes the neutropenia, diarrhoea and neuropathy burden of the triplet does not outweigh its benefit when fitness is reduced.",
        protocolExclusionStatement: "PRODIGE 4 restricted enrolment to WHO performance status 0 to 1.",
        protocolBasis: { quote: ctgov("NCT00112658", "WHO 0-1") },
      }),
    ],

    "hcc-treatment": [
      {
        id: "hcc-emerald-1-bev-os-translation",
        statement:
          "The EMERALD-1 progression-free survival gain for adding durvalumab and bevacizumab to chemoembolisation did not translate into longer overall survival in the July 2026 final analysis (Abstract 183O: median 29.9 versus 33.3 months; HR 1.10, 95% CI 0.87 to 1.39; p = 0.470; full peer-reviewed report pending).",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["tace-eligible"],
          childPugh: ["a", "b7"],
          hccGiBleeding: ["over-six-to-twelve-months", "none-within-year"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: [{ kind: "procedure", id: "tace" }, "durvalumab", "bevacizumab"],
        comparator: [{ kind: "procedure", id: "tace" }],
        premises: ["hcc-emerald-pfs", "hcc-emerald-os-pending"],
        absencePremises: ["hcc-emerald-os-pending"],
        assumptions: [
          {
            id: "emerald-1-pfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring an overall survival advantage for chemoembolisation plus durvalumab and bevacizumab assumes the progression-free survival benefit translates into longer survival despite effective later-line systemic therapy.",
            from: ["hcc-emerald-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hcc-emerald-os-pending",
            defeater: {
              id: "hcc-emerald-1-bev-os-unreported",
              kind: "rebutting",
              statement: "The July 2026 EMERALD-1 final overall survival abstract (183O; full paper pending) found no survival benefit for adding durvalumab and bevacizumab to chemoembolisation (median 29.9 versus 33.3 months; HR 1.10, 95% CI 0.87 to 1.39; p = 0.470), directly rebutting progression-to-survival surrogacy.",
              basis: { claim: "hcc-emerald-os-pending" },
            },
          },
        ],
      },
      {
        id: "hcc-emerald-1-durva-os-translation",
        statement:
          "In EMERALD-1, adding durvalumab alone to chemoembolisation showed neither a clear progression-free survival gain nor an overall survival benefit in the July 2026 final analysis (Abstract 183O: median 33.6 versus 33.3 months; HR 0.93, 95% CI 0.74 to 1.19; p = 0.666; full peer-reviewed report pending).",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["tace-eligible"],
          childPugh: ["a", "b7"],
          hccGiBleeding: ["over-six-to-twelve-months", "none-within-year"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: [{ kind: "procedure", id: "tace" }, "durvalumab"],
        comparator: [{ kind: "procedure", id: "tace" }],
        premises: ["hcc-emerald-durva-pfs", "hcc-emerald-durva-os-pending"],
        absencePremises: ["hcc-emerald-durva-os-pending"],
        assumptions: [
          {
            id: "emerald-1-durva-pfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring no overall survival effect for chemoembolisation plus durvalumab alone assumes a progression-free survival result without clear improvement predicts survival, even though later-line therapy may dilute or reveal a difference.",
            from: ["hcc-emerald-durva-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hcc-emerald-durva-os-pending",
            defeater: {
              id: "hcc-emerald-1-durva-os-unreported",
              statement: "The July 2026 EMERALD-1 final overall survival abstract (183O; full paper pending) found no survival benefit for adding durvalumab alone to chemoembolisation (median 33.6 versus 33.3 months; HR 0.93, 95% CI 0.74 to 1.19; p = 0.666).",
              basis: { claim: "hcc-emerald-durva-os-pending" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "hcc-imbrave150-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hcc-im150-os",
        premiseSituation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccVarices: ["screened-and-managed"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: ["sorafenib"],
        statement:
          "Applying IMbrave150's survival advantage for atezolizumab plus bevacizumab over sorafenib in untreated unresectable hepatocellular carcinoma to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying IMbrave150's relative survival advantage into ECOG 2 patients assumes bleeding risk, hypertension and immune toxicity do not offset the benefit in patients with less physiological reserve.",
        protocolExclusionStatement: "IMbrave150 required ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT03434379", "ECOG Performance Status of 0 or 1") },
      }),
      envelopeTranslation({
        id: "hcc-himalaya-stride-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hcc-stride-os",
        premiseSituation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccGiBleeding: ["none-within-year"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["tremelimumab", "durvalumab"],
        comparator: ["sorafenib"],
        statement:
          "Applying HIMALAYA's survival advantage for single-dose tremelimumab plus durvalumab over sorafenib in untreated unresectable hepatocellular carcinoma to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying HIMALAYA's relative survival advantage into ECOG 2 patients assumes the immune-related adverse events of dual checkpoint blockade do not remove the benefit in less fit patients with cirrhosis.",
        protocolExclusionStatement: "HIMALAYA required ECOG performance status 0 or 1 at enrolment.",
        protocolBasis: { quote: ctgov("NCT03298451", "ECOG performance status of 0 or 1 at enrollment") },
      }),
      envelopeTranslation({
        id: "hcc-checkmate-9dw-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hcc-cm9dw-os",
        premiseSituation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: ["lenvatinib", "sorafenib"],
        statement:
          "Applying CheckMate 9DW's survival advantage for nivolumab plus ipilimumab over lenvatinib or sorafenib in untreated unresectable hepatocellular carcinoma to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying CheckMate 9DW's relative survival advantage into ECOG 2 patients assumes the higher rate of immune-related toxicity with ipilimumab does not remove the benefit when fitness is reduced.",
        protocolExclusionStatement: "CheckMate 9DW required ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT04039607", "Eastern Cooperative Oncology Group (ECOG) performance status(PS) 0 or 1") },
      }),
      envelopeTranslation({
        id: "hcc-emerald-1-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hcc-emerald-pfs",
        premiseSituation: {
          cancer: "hcc",
          hccSetting: ["tace-eligible"],
          childPugh: ["a", "b7"],
          hccGiBleeding: ["over-six-to-twelve-months", "none-within-year"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: [{ kind: "procedure", id: "tace" }, "durvalumab", "bevacizumab"],
        comparator: [{ kind: "procedure", id: "tace" }],
        statement:
          "Applying EMERALD-1's progression-free survival advantage for adding durvalumab and bevacizumab to chemoembolisation to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying EMERALD-1's relative progression-free survival advantage into ECOG 2 patients assumes post-embolisation toxicity and bleeding risk with bevacizumab do not offset the benefit with less reserve.",
        protocolExclusionStatement: "EMERALD-1 required Child-Pugh class A to B7 and ECOG performance status 0 or 1 at enrolment.",
        protocolBasis: {
          quote: ctgov(
            "NCT03778957",
            "Child-Pugh score class A to B7 and Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 at enrollment",
          ),
        },
      }),
    ],

    "incidental-gallbladder": [
      {
        id: "igbc-opt-in-perioperative-chemotherapy-translation",
        statement:
          "The searches found no OPT-IN overall survival result for chemotherapy before and after re-resection versus after re-resection alone; weighing perioperative chemotherapy from BILCAP, which tested adjuvant capecitabine only, assumes the adjuvant result carries to a schedule that also starts treatment before surgery.",
        situation: {
          cancer: "incidental-gallbladder-cancer",
          gallbladderT: ["t2", "t3"],
        },
        outcome: { endpoint: "overall-survival" },
        regimen: "chemotherapy-before-and-after-re-resection-vs-after-re-resection-alone",
        premises: ["igbc-bilcap", "igbc-opt-in"],
        absencePremises: ["igbc-opt-in"],
        assumptions: [
          {
            id: "bilcap-adjuvant-result-carries-to-perioperative-schedule",
            kind: "exposure-equivalence",
            statement:
              "Using BILCAP's survival result for adjuvant capecitabine to represent chemotherapy given both before and after re-resection assumes the postoperative component carries the benefit and the preoperative component adds no harm.",
            from: ["igbc-bilcap"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "igbc-opt-in",
            defeater: {
              id: "igbc-opt-in-os-unreported",
              statement: "The searches found no OPT-IN overall survival result for chemotherapy before and after re-resection versus after re-resection alone.",
              basis: { claim: "igbc-opt-in" },
            },
          },
          {
            id: "bilcap-all-t-stages-to-t2-t3",
            kind: "effect-homogeneity",
            statement:
              "Applying BILCAP's result across its enrolled range of tumour depth, which included T1b disease, to T2 and T3 incidental gallbladder cancer assumes the relative effect does not differ by tumour depth.",
            from: ["igbc-bilcap"],
            bridges: ["gallbladderT"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "igbc-opt-in",
          },
        ],
      },
    ],

    "biliary-tract-treatment": [
      envelopeTranslation({
        id: "btc-topaz-1-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "btc-topaz-os",
        premiseSituation: {
          cancer: "biliary-tract-cancer",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          checkpointEligibility: ["eligible"],
          platinumFitness: ["cisplatin"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["durvalumab", "gemcitabine", "cisplatin"],
        comparator: ["gemcitabine", "cisplatin"],
        statement:
          "Applying TOPAZ-1's survival advantage for adding durvalumab to gemcitabine and cisplatin in advanced biliary tract cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying TOPAZ-1's relative survival advantage into ECOG 2 patients assumes cisplatin remains deliverable and the added immune toxicity does not offset the benefit in patients with biliary obstruction and reduced reserve.",
        protocolExclusionStatement: "TOPAZ-1 required WHO or ECOG performance status 0 or 1.",
        protocolBasis: { quote: ctgov("NCT03875235", "WHO/ECOG PS of 0 or 1") },
      }),
      envelopeTranslation({
        id: "btc-herizon-btc-01-orr-cardiac-envelope",
        criterion: "cardiac",
        premiseClaimId: "btc-herizon-high-orr",
        premiseSituation: {
          cancer: "biliary-tract-cancer",
          phase: ["metastatic-later-line"],
          resectability: ["locally-advanced", "metastatic"],
          performanceStatus: ["0-1"],
          biliaryProgression: ["gemcis-alone", "other-gemcitabine"],
          biliaryHer2: ["amplified-ihc-3-plus"],
          priorHer2Targeted: ["none"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["zanidatamab"],
        statement:
          "Applying the single-arm response seen with zanidatamab in HER2-amplified biliary tract cancer to patients with reduced left ventricular ejection fraction goes beyond a trial that required preserved cardiac function.",
        assumptionStatement:
          "Carrying HERIZON-BTC-01's response into patients with a left ventricular ejection fraction below 50% assumes HER2-directed therapy remains deliverable without interruption for cardiac toxicity.",
        protocolExclusionStatement: "HERIZON-BTC-01 required adequate cardiac function, defined as a left ventricular ejection fraction of at least 50%.",
        protocolBasis: {
          quote: ctgov("NCT04466891", "Adequate cardiac function, as defined by left ventricular ejection fraction ≥ 50%."),
        },
      }),
    ],

    "gastric-gej-treatment": [
      envelopeTranslation({
        id: "gge-matterhorn-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "gge-mh-os",
        premiseSituation: {
          cancer: "gastric",
          clinicalStage: ["II", "III", "IV"],
          phase: ["neoadjuvant"],
          resectability: ["resectable"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["durvalumab", "flot"],
        comparator: ["flot"],
        statement:
          "Applying MATTERHORN's survival advantage for perioperative durvalumab with FLOT in resectable gastric and gastro-oesophageal junction cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying MATTERHORN's relative survival advantage into ECOG 2 patients assumes a perioperative four-drug regimen with surgery can be completed at similar intensity with less reserve.",
        protocolExclusionStatement: "MATTERHORN required WHO or ECOG performance status 0 or 1 at enrolment.",
        protocolBasis: { quote: ctgov("NCT04592913", "World Health Organization (WHO)/ECOG performance status of 0 or 1 at enrollment.") },
      }),
      envelopeTranslation({
        id: "gge-keynote-859-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "gge-k859-os",
        premiseSituation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["negative"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil", "capox"],
        comparator: ["cisplatin", "fluorouracil", "capox"],
        statement:
          "Applying KEYNOTE-859's survival advantage for adding pembrolizumab to chemotherapy in HER2-negative advanced gastric or gastro-oesophageal junction cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying KEYNOTE-859's relative survival advantage into ECOG 2 patients assumes the added immune toxicity does not offset the benefit in patients with poor oral intake and reduced reserve.",
        protocolExclusionStatement: "KEYNOTE-859 required ECOG performance status 0 or 1 within three days before the start of study intervention.",
        protocolBasis: {
          quote: ctgov(
            "NCT03675737",
            "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 3 days prior to the start of study intervention",
          ),
        },
      }),
      envelopeTranslation({
        id: "gge-keynote-811-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "gge-k811-os",
        premiseSituation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["ihc-3", "ihc-2-ish-positive"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "trastuzumab", "cisplatin", "fluorouracil", "capox"],
        comparator: ["trastuzumab", "cisplatin", "fluorouracil", "capox"],
        statement:
          "Applying KEYNOTE-811's survival advantage for adding pembrolizumab to trastuzumab and chemotherapy in HER2-positive advanced gastric or gastro-oesophageal junction cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying KEYNOTE-811's relative survival advantage into ECOG 2 patients assumes the added immune toxicity on top of HER2-directed chemotherapy does not offset the benefit with less reserve.",
        protocolExclusionStatement: "KEYNOTE-811 required ECOG performance status 0 or 1 within three days before the first dose of trial treatment.",
        protocolBasis: {
          quote: ctgov(
            "NCT03615326",
            "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to the first dose of trial treatment",
          ),
        },
      }),
    ],

    "anal-scc": [
      envelopeTranslation({
        id: "anal-scc-interaact-os-renal-envelope",
        criterion: "renal",
        premiseClaimId: "anal-scc-interaact-os",
        premiseSituation: {
          cancer: "metastatic-anal-cancer",
          phase: ["metastatic-first-line"],
          analExtent: ["inoperable-local-recurrence", "metastatic"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["carboplatin", "paclitaxel"],
        comparator: ["cisplatin", "fluorouracil"],
        statement:
          "Applying InterAACT's survival comparison of carboplatin and paclitaxel with cisplatin and fluorouracil in advanced anal cancer to patients with moderate renal impairment goes beyond a trial that required adequate creatinine clearance.",
        assumptionStatement:
          "Carrying InterAACT's relative survival comparison into patients with creatinine clearance of 30 to 50 mL/min assumes the comparison is not distorted by the cisplatin dose reduction or exclusion that renal impairment imposes.",
        protocolExclusionStatement: "InterAACT required creatinine clearance above 50 mL/min.",
        protocolBasis: { quote: ctgov("NCT02051868", "creatinine clearance >50ml/minute") },
      }),
      envelopeTranslation({
        id: "anal-scc-podium-303-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "anal-scc-podium-pfs",
        premiseSituation: {
          cancer: "metastatic-anal-cancer",
          phase: ["metastatic-first-line"],
          analExtent: ["inoperable-local-recurrence", "metastatic"],
          analPriorPd1: ["none"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["retifanlimab", "carboplatin", "paclitaxel"],
        comparator: ["carboplatin", "paclitaxel"],
        statement:
          "Applying POD1UM-303's progression-free survival advantage for adding retifanlimab to carboplatin and paclitaxel in advanced anal cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying POD1UM-303's relative progression-free survival advantage into ECOG 2 patients assumes the added immune toxicity does not offset the benefit in patients with less reserve.",
        protocolExclusionStatement: "POD1UM-303 required ECOG performance status 0 to 1.",
        protocolBasis: { quote: ctgov("NCT04472429", "ECOG performance status 0 to 1.") },
      }),
    ],
  },
});
