import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 2 (December 2026):
 * Bridges all 25 unbridged absence claims and 18 flagship protocol enrolment-envelope exclusions
 * across ten major previously zero-translation slices:
 *   - aml-mds-treatment (6 claims)
 *   - gynae-endometrial-cervical (5 claims)
 *   - hnscc-treatment (5 claims)
 *   - all-treatment (5 claims)
 *   - indolent-mantle-lymphoma (4 claims)
 *   - oesophageal-treatment (3 claims)
 *   - nasopharyngeal-carcinoma (4 claims)
 *   - thyroid-treatment (4 claims)
 *   - neuroendocrine-treatment (4 claims)
 *   - nsclc-stage3 (4 claims)
 */
export const translationWave2 = defineTranslationWave({
  wave: "translation-wave-2-2026-12",
  slices: {
    "aml-mds-treatment": [
      {
        id: "aml-gilteritinib-vs-revumenib-indirect",
        statement:
          "No randomised trial compares gilteritinib directly against revumenib in relapsed or refractory AML with co-occurring FLT3 and NPM1 mutations; weighing ADMIRAL survival results against single-arm AUGMENT-101 remission rates requires both subgroup transport and remission-to-survival surrogacy.",
        situation: {
          cancer: "aml",
          amlSetting: ["relapsed-refractory"],
          flt3Status: ["itd-positive", "tkd-only"],
          kmt2aNpm1Status: ["npm1-mutated"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["gilteritinib"],
        comparator: ["revumenib"],
        premises: ["aml-admiral-os", "aml-augment-npm1", "aml-no-gilteritinib-vs-revumenib"],
        absencePremises: ["aml-no-gilteritinib-vs-revumenib"],
        assumptions: [
          {
            id: "admiral-npm1-co-mutation-transport",
            kind: "effect-homogeneity",
            statement:
              "Applying ADMIRAL's overall survival effect for gilteritinib against salvage chemotherapy to co-mutated FLT3 and NPM1 disease assumes the relative effect holds in the NPM1-mutated subgroup and transfers into an indirect contrast with revumenib.",
            from: ["aml-admiral-os"],
            bridges: ["kmt2aNpm1Status", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-gilteritinib-vs-revumenib",
            defeater: {
              id: "aml-gilteritinib-vs-revumenib-no-rct",
              statement:
                "No randomised trial compares gilteritinib against revumenib in relapsed or refractory AML carrying both FLT3 and NPM1 mutations.",
              basis: { claim: "aml-no-gilteritinib-vs-revumenib" },
            },
          },
          {
            id: "augment-npm1-remission-to-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative overall survival for revumenib in co-mutated FLT3 and NPM1 AML from single-arm complete remission rates in AUGMENT-101 assumes remission translates into survival and is not altered by concurrent FLT3 mutation.",
            from: ["aml-augment-npm1"],
            bridges: ["flt3Status", "endpoint", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-gilteritinib-vs-revumenib",
          },
        ],
      },
      {
        id: "aml-ven-aza-vs-induction-fit-phase3-gap",
        statement:
          "No phase III randomised survival comparison establishes venetoclax plus azacitidine against intensive induction chemotherapy in fit newly diagnosed AML; carrying PARADIGM event-free survival and VIALE-A older-unfit survival requires both EFS-to-OS surrogacy and cross-fitness transport.",
        situation: {
          cancer: "aml",
          amlSetting: ["newly-diagnosed"],
          treatmentFitness: ["fit"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["venetoclax", "azacitidine"],
        comparator: [{ kind: "strategy", id: "induction-chemotherapy" }],
        premises: [
          "aml-paradigm-efs",
          "aml-viale-a-os",
          "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
        ],
        absencePremises: ["aml-no-phase-iii-venetoclax-azacitidine-vs-induction"],
        assumptions: [
          {
            id: "paradigm-efs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival for venetoclax plus azacitidine versus intensive induction in fit adults from PARADIGM's phase II event-free survival result assumes event-free survival translates into overall survival despite crossover and allogeneic transplant.",
            from: ["aml-paradigm-efs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
            defeater: {
              id: "aml-ven-aza-fit-no-phase3",
              statement:
                "No published phase III randomised trial compares venetoclax plus azacitidine with intensive induction chemotherapy for overall survival in fit newly diagnosed AML.",
              basis: { claim: "aml-no-phase-iii-venetoclax-azacitidine-vs-induction" },
            },
          },
          {
            id: "viale-a-unfit-to-fit-transport",
            kind: "effect-homogeneity",
            statement:
              "Bringing VIALE-A's survival result against azacitidine alone in less-fit adults into a fit-patient decision against intensive induction assumes venetoclax plus azacitidine retains comparative efficacy against an intensive comparator.",
            from: ["aml-viale-a-os"],
            bridges: ["treatmentFitness", "comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
          },
        ],
      },
      {
        id: "aml-midostaurin-vs-quizartinib-indirect",
        statement:
          "No randomised trial directly compares midostaurin against quizartinib with intensive induction chemotherapy in newly diagnosed FLT3-ITD AML; comparing RATIFY and QuANTUM-First through their chemotherapy-plus-placebo controls assumes cross-trial exchangeability across age limits and transplant rates.",
        situation: {
          cancer: "aml",
          amlSetting: ["newly-diagnosed"],
          treatmentFitness: ["fit"],
          flt3Status: ["itd-positive"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["midostaurin", "cytarabine-7-3"],
        comparator: ["quizartinib", "cytarabine-7-3"],
        premises: ["aml-ratify-os", "aml-quantum-first-os", "aml-no-midostaurin-vs-quizartinib"],
        absencePremises: ["aml-no-midostaurin-vs-quizartinib"],
        assumptions: [
          {
            id: "ratify-itd-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Carrying RATIFY's overall survival effect across both ITD and TKD mutations into an anchored FLT3-ITD comparison against quizartinib assumes the relative effect holds specifically in FLT3-ITD disease and transfers across trial eras.",
            from: ["aml-ratify-os"],
            bridges: ["flt3Status", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-midostaurin-vs-quizartinib",
            defeater: {
              id: "aml-midostaurin-vs-quizartinib-no-rct",
              statement:
                "No randomised trial directly compares midostaurin with quizartinib when added to intensive induction chemotherapy in newly diagnosed FLT3-ITD AML.",
              basis: { claim: "aml-no-midostaurin-vs-quizartinib" },
            },
          },
          {
            id: "quantum-first-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Weighing QuANTUM-First against RATIFY through induction chemotherapy assumes older age eligibility and higher transplant rates in QuANTUM-First do not shift the relative survival contrast.",
            from: ["aml-quantum-first-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-midostaurin-vs-quizartinib",
          },
        ],
      },
      {
        id: "aml-ivosidenib-vs-venetoclax-aza-idh1-indirect",
        statement:
          "No randomised trial compares ivosidenib plus azacitidine directly against venetoclax plus azacitidine in newly diagnosed IDH1-mutated AML for adults unfit for intensive induction; weighing AGILE against VIALE-A through azacitidine monotherapy assumes transitivity across IDH1-selected and unselected trial cohorts.",
        situation: {
          cancer: "aml",
          amlSetting: ["newly-diagnosed"],
          treatmentFitness: ["less-fit", "not-fit"],
          idh1Mutation: ["mutant"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["ivosidenib", "azacitidine"],
        comparator: ["venetoclax", "azacitidine"],
        premises: [
          "aml-agile-os",
          "aml-viale-a-os",
          "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
        ],
        absencePremises: ["aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine"],
        assumptions: [
          {
            id: "agile-azacitidine-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying AGILE's survival comparison against azacitidine into an indirect contrast with venetoclax plus azacitidine assumes the azacitidine control arm behaves comparably across trials.",
            from: ["aml-agile-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
            defeater: {
              id: "aml-ivosidenib-vs-venetoclax-no-rct",
              statement:
                "No randomised trial directly compares ivosidenib plus azacitidine against venetoclax plus azacitidine in IDH1-mutated newly diagnosed AML.",
              basis: { claim: "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine" },
            },
          },
          {
            id: "viale-a-idh1-transport",
            kind: "effect-homogeneity",
            statement:
              "Applying VIALE-A's overall survival effect from a genetically unselected unfit AML cohort to IDH1-mutated disease alongside AGILE assumes the relative benefit against azacitidine holds in IDH1-mutated AML.",
            from: ["aml-viale-a-os"],
            bridges: ["idh1Mutation", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
          },
        ],
      },
      envelopeTranslation({
        id: "aml-ratify-os-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "aml-ratify-os",
        premiseSituation: {
          cancer: "aml",
          amlSetting: ["newly-diagnosed"],
          treatmentFitness: ["fit"],
          flt3Status: ["itd-positive", "tkd-only"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["midostaurin", "cytarabine-7-3"],
        comparator: ["cytarabine-7-3"],
        statement:
          "Extending RATIFY's survival advantage for midostaurin plus intensive induction to fit older adults assumes the relative benefit holds above the protocol's upper age limit despite higher induction toxicity.",
        assumptionStatement:
          "Carrying RATIFY's overall survival effect into adults aged 70 or older assumes midostaurin maintains relative survival benefit above the protocol's maximum age of 59 years.",
        protocolExclusionStatement:
          "RATIFY capped enrolment at a maximum age of 59 years, excluding fit older adults.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00651261, maximum age field",
            url: "https://clinicaltrials.gov/study/NCT00651261",
            text: "59 Years",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "aml-paradigm-efs-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "aml-paradigm-efs",
        premiseSituation: {
          cancer: "aml",
          amlSetting: ["newly-diagnosed"],
          treatmentFitness: ["fit"],
          flt3Status: ["wild-type"],
        },
        outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
        intervention: ["venetoclax", "azacitidine"],
        comparator: [{ kind: "strategy", id: "induction-chemotherapy" }],
        statement:
          "Applying PARADIGM's comparison of venetoclax plus azacitidine against intensive induction to adults with reduced left ventricular ejection fraction extends beyond the trial's cardiac eligibility floor.",
        assumptionStatement:
          "Carrying PARADIGM's event-free survival direction into patients with reduced ejection fraction assumes comparative benefit persists where anthracycline-based induction carries elevated cardiotoxicity risk.",
        protocolExclusionStatement:
          "PARADIGM required a left ventricular ejection fraction above 50%, excluding adults with reduced systolic function.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04801797, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04801797",
            text: "Left ventricular ejection fraction > 50% as measured by echocardiogram or MUGA scan",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "gynae-endometrial-cervical": [
      {
        id: "gyn-endometrial-1l-checkpoint-indirect",
        statement:
          "No randomised trial compares first-line dostarlimab, pembrolizumab and durvalumab directly against one another with carboplatin and paclitaxel in mismatch-repair-deficient advanced endometrial cancer; weighing RUBY, NRG-GY018 and DUO-E through their chemotherapy controls assumes cross-trial exchangeability.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"],
          mismatchRepair: ["deficient"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["pembrolizumab", "carboplatin", "paclitaxel"],
        premises: ["gyn-ruby-d-pfs", "gyn-gy018-d-pfs", "gyn-duo-d-pfs", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "ruby-dmmr-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying RUBY's dMMR progression-free survival effect into an indirect comparison restricted to untreated or late-relapsing disease assumes earlier-relapsing adjuvant cases included in RUBY do not alter the relative contrast.",
            from: ["gyn-ruby-d-pfs"],
            bridges: ["endometrialHistory", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gyn-no-head-to-head",
            defeater: {
              id: "gyn-endometrial-1l-no-head-to-head",
              statement:
                "No randomised trial compares first-line dostarlimab, pembrolizumab and durvalumab with carboplatin and paclitaxel directly against one another.",
              basis: { claim: "gyn-no-head-to-head" },
            },
          },
          {
            id: "gy018-dmmr-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing NRG-GY018's dMMR progression-free survival effect against RUBY through carboplatin-paclitaxel assumes trial populations, imaging schedules and follow-up maturity are exchangeable.",
            from: ["gyn-gy018-d-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gyn-no-head-to-head",
          },
          {
            id: "duo-e-dmmr-anchor",
            kind: "effect-homogeneity",
            statement:
              "Including DUO-E's dMMR progression-free survival effect alongside RUBY and NRG-GY018 assumes consistent chemotherapy-control performance across the three studies.",
            from: ["gyn-duo-d-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gyn-no-head-to-head",
          },
        ],
      },
      {
        id: "gyn-gy018-pfs-to-os-surrogate",
        statement:
          "The updated survival comparison in mismatch repair-deficient disease provides direct evidence. A delay in progression alone cannot establish longer life.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"],
          mismatchRepair: ["deficient"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
        comparator: ["carboplatin", "paclitaxel"],
        premises: ["gyn-gy018-d-pfs"],
        assumptions: [
          {
            id: "gy018-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring mature overall survival benefit for pembrolizumab plus chemotherapy from NRG-GY018 progression-free survival assumes progression delay translates into longer survival despite post-progression checkpoint blockade.",
            from: ["gyn-gy018-d-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "gyn-gy018-os-not-mature",
              status: "residual",
              statement:
                "NRG reported longer overall survival in the mismatch repair-deficient group. This direct observation does not validate progression-free survival as a substitute for overall survival.",
              basis: {
                quote: {
                  label: "NRG Oncology meeting update on NRG-GY018 prolonged follow-up",
                  url: "https://www.nrgoncology.org/Home/News/Post/addition-of-immunotherapy-continues-to-show-survival-benefit-in-prolonged-follow-up-in-nrg-oncology-trial-for-primary-advanced-stage-or-recurrent-endometrial-cancer/",
                  checkedOn: "2026-12-25",
                  text: "At 48 months, 79% of the dMMR patients treated with pembrolizumab were alive versus 60% of the patients treated with placebo, HR 0.56 (95% CI 0.34 to 0.92).",
                },
              },
            },
          },
        ],
      },
      {
        id: "gyn-duo-pfs-to-os-surrogate",
        statement:
          "Mature overall survival from DUO-E has not been reported; inferring a final survival gain for first-line durvalumab plus carboplatin and paclitaxel from progression-free survival relies on unproven progression-to-survival surrogacy.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["durvalumab", "carboplatin", "paclitaxel"],
        comparator: ["carboplatin", "paclitaxel"],
        premises: ["gyn-duo-pfs", "gyn-duo-os-pending"],
        absencePremises: ["gyn-duo-os-pending"],
        assumptions: [
          {
            id: "duo-e-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring mature overall survival benefit for durvalumab plus chemotherapy from DUO-E progression-free survival assumes interim progression gains convert into final survival gains across MMR strata.",
            from: ["gyn-duo-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "gyn-duo-os-pending",
            defeater: {
              id: "gyn-duo-e-os-not-mature",
              statement:
                "Final mature overall survival results from DUO-E have not yet been reported.",
              basis: { claim: "gyn-duo-os-pending" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "gyn-ruby-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "gyn-ruby-os",
        premiseSituation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["carboplatin", "paclitaxel"],
        statement:
          "Extending RUBY's survival benefit for first-line dostarlimab plus carboplatin and paclitaxel to patients with ECOG 2 performance status assumes the relative survival gain holds outside the trial's ECOG 0 to 1 enrolment ceiling.",
        assumptionStatement:
          "Carrying RUBY's overall survival effect into ECOG 2 patients assumes treatment tolerance and competing non-cancer mortality do not erode the relative benefit seen in ECOG 0 to 1.",
        protocolExclusionStatement:
          "RUBY restricted eligibility to ECOG performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03981796, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03981796",
            text: "Participant has an ECOG performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "gyn-k826-positive-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "gyn-k826-positive-os",
        premiseSituation: {
          cancer: "recurrent-metastatic-cervical-cancer",
          phase: ["metastatic-first-line"],
          cervicalCps: ["1-or-more"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: [
          "pembrolizumab",
          "paclitaxel",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          { kind: "strategy", id: "optional-bevacizumab" },
        ],
        comparator: [
          "paclitaxel",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          { kind: "strategy", id: "optional-bevacizumab" },
        ],
        statement:
          "Applying KEYNOTE-826's survival benefit for first-line pembrolizumab plus chemotherapy in PD-L1-positive cervical cancer to patients with active brain metastases extends beyond a trial that excluded active CNS disease.",
        assumptionStatement:
          "Carrying KEYNOTE-826's survival direction into patients with active or progressing brain metastases assumes intracranial activity and steroid constraints do not negate systemic benefit.",
        protocolExclusionStatement:
          "KEYNOTE-826 excluded patients with known active CNS metastases or carcinomatous meningitis.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03635567, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03635567",
            text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "hnscc-treatment": [
      {
        id: "hn-k048-mono-vs-combo-cps20-indirect",
        statement:
          "KEYNOTE-048 did not randomise pembrolizumab alone directly against pembrolizumab plus platinum and fluorouracil in high PD-L1 combined positive score disease; weighing both experimental arms through their shared EXTREME control assumes transitivity across early progression risk and symptom burden.",
        situation: {
          cancer: "recurrent-metastatic-hnscc",
          phase: ["metastatic-first-line"],
          hnsccPlatinumStatus: ["not-refractory"],
          hnsccCps: ["20-or-more"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab"],
        comparator: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
        premises: ["hn-k048-mono-cps20", "hn-k048-combo-cps20", "hn-no-mono-vs-combo"],
        absencePremises: ["hn-no-mono-vs-combo"],
        assumptions: [
          {
            id: "k048-mono-extreme-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying KEYNOTE-048's pembrolizumab monotherapy survival contrast against EXTREME into an indirect comparison with pembrolizumab plus chemotherapy assumes the EXTREME anchor behaves identically for both experimental arms.",
            from: ["hn-k048-mono-cps20"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hn-no-mono-vs-combo",
            defeater: {
              id: "hn-k048-mono-vs-combo-no-direct",
              statement:
                "KEYNOTE-048 was not powered or designed for a direct statistical comparison between pembrolizumab alone and pembrolizumab plus platinum and fluorouracil.",
              basis: { claim: "hn-no-mono-vs-combo" },
            },
          },
          {
            id: "k048-combo-extreme-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing KEYNOTE-048's pembrolizumab plus chemotherapy arm against monotherapy through EXTREME assumes early mortality differences and chemotherapy eligibility do not distort the anchored comparison.",
            from: ["hn-k048-combo-cps20"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hn-no-mono-vs-combo",
          },
        ],
      },
      {
        id: "hn-nivo-vs-pembro-platinum-refractory-indirect",
        statement:
          "No randomised trial compares nivolumab directly against pembrolizumab in platinum-refractory recurrent or metastatic HNSCC; weighing CheckMate 141 against KEYNOTE-040 through investigator-choice standard therapy assumes exchangeability across subsequent immunotherapy crossover.",
        situation: {
          cancer: "recurrent-metastatic-hnscc",
          phase: ["metastatic-first-line", "metastatic-later-line"],
          hnsccPlatinumStatus: ["refractory"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["nivolumab"],
        comparator: ["pembrolizumab"],
        premises: ["hn-cm141-os", "hn-k040-os", "hn-no-nivo-vs-pembro"],
        absencePremises: ["hn-no-nivo-vs-pembro"],
        assumptions: [
          {
            id: "cm141-standard-care-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying CheckMate 141's survival contrast against investigator-choice therapy into an indirect comparison with pembrolizumab assumes the control mix of methotrexate, docetaxel and cetuximab performs consistently across trials.",
            from: ["hn-cm141-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hn-no-nivo-vs-pembro",
            defeater: {
              id: "hn-nivo-vs-pembro-no-rct",
              statement:
                "No randomised trial directly compares nivolumab against pembrolizumab after platinum progression in HNSCC.",
              basis: { claim: "hn-no-nivo-vs-pembro" },
            },
          },
          {
            id: "k040-standard-care-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing KEYNOTE-040 against CheckMate 141 assumes differing control-arm crossover to subsequent PD-1 inhibitors does not bias the indirect survival comparison.",
            from: ["hn-k040-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "hn-no-nivo-vs-pembro",
          },
        ],
      },
      {
        id: "hn-k689-efs-to-os-surrogate",
        statement:
          "Overall survival has not yet matured for perioperative pembrolizumab in resectable locally advanced HNSCC; inferring a survival gain from KEYNOTE-689's event-free survival result relies on unproven surrogacy in curative head and neck surgery.",
        situation: {
          cancer: "head-and-neck",
          phase: ["neoadjuvant"],
          hnsccPathway: ["surgery-based"],
          hnsccCps: ["1-to-9", "10-to-19", "20-or-more"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: [
          "pembrolizumab",
          { kind: "strategy", id: "surgery-with-adjuvant-radiotherapy" },
        ],
        comparator: [{ kind: "strategy", id: "surgery-with-adjuvant-radiotherapy" }],
        premises: ["hn-k689-cps1", "hn-no-perioperative-os"],
        absencePremises: ["hn-no-perioperative-os"],
        assumptions: [
          {
            id: "k689-efs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival benefit for perioperative pembrolizumab from KEYNOTE-689 event-free survival assumes early recurrence reductions translate into fewer deaths without late toxicity offset.",
            from: ["hn-k689-cps1"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "hn-no-perioperative-os",
            defeater: {
              id: "hn-k689-os-unreported",
              statement:
                "No mature overall survival report is available for neoadjuvant and adjuvant pembrolizumab in resectable locally advanced HNSCC.",
              basis: { claim: "hn-no-perioperative-os" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "hn-k048-combo-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hn-k048-combo-total",
        premiseSituation: {
          cancer: "recurrent-metastatic-hnscc",
          phase: ["metastatic-first-line"],
          hnsccPlatinumStatus: ["not-refractory"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
        comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        statement:
          "Extending KEYNOTE-048's overall survival gain for pembrolizumab plus platinum and fluorouracil to patients with ECOG 2 performance status assumes comparative benefit persists outside the trial's ECOG 0 to 1 enrolment restriction.",
        assumptionStatement:
          "Carrying KEYNOTE-048's survival effect into ECOG 2 patients assumes platinum-fluorouracil chemoimmunotherapy remains tolerable and preserves its relative advantage over EXTREME.",
        protocolExclusionStatement:
          "KEYNOTE-048 limited enrolment to ECOG performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02358031, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02358031",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "hn-k689-cps10-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hn-k689-cps10",
        premiseSituation: {
          cancer: "head-and-neck",
          phase: ["neoadjuvant"],
          hnsccPathway: ["surgery-based"],
          hnsccCps: ["10-to-19", "20-or-more"],
        },
        outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
        intervention: [
          "pembrolizumab",
          { kind: "strategy", id: "surgery-with-adjuvant-radiotherapy" },
        ],
        comparator: [{ kind: "strategy", id: "surgery-with-adjuvant-radiotherapy" }],
        statement:
          "Applying KEYNOTE-689's perioperative pembrolizumab event-free survival benefit to surgical candidates with ECOG 2 performance status extends beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying KEYNOTE-689's event-free survival effect into ECOG 2 patients assumes perioperative immune toxicity and surgical morbidity do not attenuate the relative benefit.",
        protocolExclusionStatement:
          "KEYNOTE-689 required ECOG performance status 0 or 1 within ten days of randomisation.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03765918, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03765918",
            text: "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of randomization",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "all-treatment": [
      {
        id: "all-blina-vs-ino-rr-indirect",
        statement:
          "No randomised trial compares blinatumomab directly against inotuzumab ozogamicin in relapsed or refractory adult B-cell ALL; comparing TOWER and INO-VATE through their salvage chemotherapy controls assumes cross-trial exchangeability across Philadelphia-chromosome status and disease burden.",
        situation: {
          cancer: "all-leukemia",
          allLineage: ["b-cell"],
          allSetting: ["relapsed-refractory"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["blinatumomab"],
        comparator: ["inotuzumab-ozogamicin"],
        premises: ["all-tower-os", "all-inovate-os", "all-no-blina-ino"],
        absencePremises: ["all-no-blina-ino"],
        assumptions: [
          {
            id: "tower-salvage-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying TOWER's survival contrast against salvage chemotherapy into an indirect comparison with inotuzumab ozogamicin assumes salvage chemotherapy performed comparably across TOWER and INO-VATE.",
            from: ["all-tower-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-blina-ino",
            defeater: {
              id: "all-blina-vs-ino-no-rct",
              statement:
                "No randomised trial directly compares blinatumomab against inotuzumab ozogamicin in relapsed or refractory adult B-cell ALL.",
              basis: { claim: "all-no-blina-ino" },
            },
          },
          {
            id: "inovate-salvage-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing INO-VATE against TOWER through salvage chemotherapy assumes differing marrow blast burden, Philadelphia-positive enrolment and transplant bridging rates do not bias the indirect survival comparison.",
            from: ["all-inovate-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-blina-ino",
          },
        ],
      },
      {
        id: "all-cart-vs-antibody-rr-indirect",
        statement:
          "No completed randomised trial compares brexucabtagene autoleucel directly against inotuzumab ozogamicin in relapsed or refractory B-cell ALL; weighing single-arm ZUMA-3 remission data against randomised INO-VATE survival requires unanchored cross-trial transport and remission-to-survival surrogacy.",
        situation: {
          cancer: "all-leukemia",
          allLineage: ["b-cell"],
          allSetting: ["relapsed-refractory"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["brexucabtagene-autoleucel"],
        comparator: ["inotuzumab-ozogamicin"],
        premises: ["all-zuma3-cr", "all-inovate-os", "all-no-cart-antibody"],
        absencePremises: ["all-no-cart-antibody"],
        assumptions: [
          {
            id: "zuma3-cr-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative survival for brexucabtagene autoleucel from ZUMA-3 complete remission rates assumes deep CAR T-cell remissions convert into durable survival after accounting for manufacturing attrition.",
            from: ["all-zuma3-cr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-cart-antibody",
            defeater: {
              id: "all-cart-vs-antibody-no-rct",
              statement:
                "No completed randomised trial compares CAR T-cell therapy directly against blinatumomab or inotuzumab ozogamicin in relapsed or refractory B-cell ALL.",
              basis: { claim: "all-no-cart-antibody" },
            },
          },
          {
            id: "inovate-unanchored-comparator",
            kind: "effect-homogeneity",
            statement:
              "Using INO-VATE's survival comparison against salvage chemotherapy as a benchmark against single-arm ZUMA-3 assumes prior line count and patient selection do not confound the comparison.",
            from: ["all-inovate-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-cart-antibody",
          },
        ],
      },
      {
        id: "all-dasatinib-vs-ponatinib-ph-positive-indirect",
        statement:
          "No randomised trial compares chemotherapy-free dasatinib plus blinatumomab directly against ponatinib plus reduced-intensity chemotherapy in newly diagnosed Philadelphia-positive B-cell ALL; comparing D-ALBA and PhALLCON relies on MRD-to-survival surrogacy and unanchored cross-trial transport.",
        situation: {
          cancer: "all-leukemia",
          allSetting: ["newly-diagnosed"],
          allPhStatus: ["ph-positive"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
          allLineage: ["b-cell"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["dasatinib", "blinatumomab"],
        comparator: ["ponatinib", { kind: "strategy", id: "reduced-intensity-chemotherapy" }],
        premises: ["all-dalba-molresp", "all-phallcon-mrdcr", "all-no-dasatinib-ponatinib"],
        absencePremises: ["all-no-dasatinib-ponatinib"],
        assumptions: [
          {
            id: "dalba-mrd-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative survival for dasatinib plus blinatumomab from single-arm D-ALBA molecular response rates assumes molecular clearance translates into long-term survival without chemotherapy.",
            from: ["all-dalba-molresp"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-dasatinib-ponatinib",
            defeater: {
              id: "all-dasatinib-vs-ponatinib-no-rct",
              statement:
                "No randomised trial compares dasatinib plus blinatumomab directly against ponatinib-based induction in newly diagnosed Philadelphia-positive ALL.",
              basis: { claim: "all-no-dasatinib-ponatinib" },
            },
          },
          {
            id: "phallcon-mrd-to-os-transport",
            kind: "endpoint-equivalence",
            statement:
              "Comparing PhALLCON's MRD-negative complete remission gain for ponatinib over imatinib against D-ALBA assumes MRD clearance predicts survival equally across TKI-chemotherapy and TKI-blinatumomab regimens.",
            from: ["all-phallcon-mrdcr"],
            bridges: ["allLineage", "endpoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "all-no-dasatinib-ponatinib",
          },
        ],
      },
      envelopeTranslation({
        id: "all-zuma3-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "all-zuma3-os",
        premiseSituation: {
          cancer: "all-leukemia",
          allLineage: ["b-cell"],
          allSetting: ["relapsed-refractory"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["brexucabtagene-autoleucel"],
        statement:
          "Extending ZUMA-3 survival expectations for brexucabtagene autoleucel to adults with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying ZUMA-3's survival outcomes into ECOG 2 patients assumes cytokine release syndrome, neurotoxicity and bridging attrition do not substantially worsen survival compared with ECOG 0 to 1.",
        protocolExclusionStatement:
          "ZUMA-3 restricted enrolment to ECOG performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02614066, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02614066",
            text: "Eastern cooperative oncology group (ECOG) performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "all-zuma3-os-renal-envelope",
        criterion: "renal",
        premiseClaimId: "all-zuma3-os",
        premiseSituation: {
          cancer: "all-leukemia",
          allLineage: ["b-cell"],
          allSetting: ["relapsed-refractory"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["brexucabtagene-autoleucel"],
        statement:
          "Applying ZUMA-3 outcomes for brexucabtagene autoleucel to adults with moderate renal impairment extends outside a trial that excluded reduced creatinine clearance.",
        assumptionStatement:
          "Carrying ZUMA-3 outcomes into patients with creatinine clearance of 30 to 59 mL/min assumes fludarabine lymphodepletion dose adjustment and renal reserve do not compromise efficacy or safety.",
        protocolExclusionStatement:
          "ZUMA-3 required an estimated creatinine clearance of at least 60 cc/min by Cockcroft-Gault.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02614066, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02614066",
            text: "Creatinine clearance (as estimated by Cockcroft Gault) ≥ 60 cc/min",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "indolent-mantle-lymphoma": [
      {
        id: "iml-fl-cart-vs-bispecific-indirect",
        statement:
          "No randomised trial compares axicabtagene ciloleucel directly against mosunetuzumab in relapsed follicular lymphoma after two or more prior lines; weighing single-arm ZUMA-5 and GO29781 response data requires unanchored cross-trial transport and response-to-survival surrogacy.",
        situation: {
          cancer: "follicular-lymphoma",
          flSetting: ["relapsed-after-two-or-more-lines"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["axicabtagene-ciloleucel"],
        comparator: ["mosunetuzumab"],
        premises: ["iml-zuma5-orr", "iml-mosun-cr", "iml-fl-no-car-t-bispecific-comparison"],
        absencePremises: ["iml-fl-no-car-t-bispecific-comparison"],
        assumptions: [
          {
            id: "zuma5-response-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative survival for axicabtagene ciloleucel from ZUMA-5 single-arm response rates assumes high response rates translate into superior survival after accounting for leukapheresis selection and late toxicity.",
            from: ["iml-zuma5-orr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "iml-fl-no-car-t-bispecific-comparison",
            defeater: {
              id: "iml-fl-cart-vs-bispecific-no-rct",
              statement:
                "No randomised trial compares CAR T-cell therapy directly against a CD20 bispecific antibody in relapsed follicular lymphoma.",
              basis: { claim: "iml-fl-no-car-t-bispecific-comparison" },
            },
          },
          {
            id: "mosunetuzumab-cr-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Weighing GO29781's single-arm complete response rate for fixed-duration mosunetuzumab against ZUMA-5 assumes response durability and salvageability translate comparably into overall survival.",
            from: ["iml-mosun-cr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "iml-fl-no-car-t-bispecific-comparison",
          },
        ],
      },
      {
        id: "iml-mcl-cart-vs-pirtobrutinib-post-btk-indirect",
        statement:
          "No randomised trial compares sequencing brexucabtagene autoleucel first versus pirtobrutinib first after covalent BTK inhibition in relapsed mantle cell lymphoma; weighing single-arm ZUMA-2 and BRUIN response rates assumes response translates into comparative progression-free survival across differing patient fitness.",
        situation: {
          cancer: "mantle-cell-lymphoma",
          mclLine: ["relapsed-refractory"],
          mclPriorTargeted: ["covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["brexucabtagene-autoleucel"],
        comparator: ["pirtobrutinib"],
        premises: ["iml-zuma2-orr", "iml-bruin-orr", "iml-mcl-no-post-btk-sequence"],
        absencePremises: ["iml-mcl-no-post-btk-sequence"],
        assumptions: [
          {
            id: "zuma2-orr-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative progression-free survival for brexucabtagene autoleucel from ZUMA-2 objective response rates assumes CAR T-cell responses remain durable in patients able to complete manufacturing.",
            from: ["iml-zuma2-orr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "iml-mcl-no-post-btk-sequence",
            defeater: {
              id: "iml-mcl-post-btk-no-rct",
              statement:
                "No randomised trial assigns patients with covalent-BTK-exposed mantle cell lymphoma to CAR T-cell therapy first versus pirtobrutinib first.",
              basis: { claim: "iml-mcl-no-post-btk-sequence" },
            },
          },
          {
            id: "bruin-orr-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Weighing BRUIN's objective response rate for pirtobrutinib against ZUMA-2 assumes unadjusted baseline risk, prior lines and bridging feasibility do not confound progression-free survival.",
            from: ["iml-bruin-orr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "iml-mcl-no-post-btk-sequence",
          },
        ],
      },
      envelopeTranslation({
        id: "iml-shine-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "iml-shine-pfs",
        premiseSituation: {
          cancer: "mantle-cell-lymphoma",
          mclLine: ["first-line"],
          mclFrontlineGroup: ["age-65-or-older-without-planned-transplant"],
          performanceStatus: ["0-1"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["ibrutinib", "bendamustine", "rituximab"],
        comparator: ["bendamustine", "rituximab"],
        statement:
          "Extending SHINE's progression-free survival gain for adding ibrutinib to bendamustine and rituximab in older mantle cell lymphoma to patients with ECOG 2 performance status exceeds the trial's ECOG 0 to 1 eligibility.",
        assumptionStatement:
          "Carrying SHINE's progression-free survival effect into ECOG 2 older adults assumes added infectious and cardiac toxicity from continuous ibrutinib does not outweigh disease-control gains.",
        protocolExclusionStatement:
          "SHINE restricted eligibility to ECOG performance status grade 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01776840, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01776840",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status grade 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "iml-zuma2-orr-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "iml-zuma2-orr",
        premiseSituation: {
          cancer: "mantle-cell-lymphoma",
          mclLine: ["relapsed-refractory"],
          mclPriorTargeted: ["covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["brexucabtagene-autoleucel"],
        statement:
          "Applying ZUMA-2's response outcomes for brexucabtagene autoleucel in mantle cell lymphoma to patients with reduced left ventricular ejection fraction extends beyond the trial's cardiac eligibility floor.",
        assumptionStatement:
          "Carrying ZUMA-2 expectations into patients with reduced ejection fraction assumes cytokine release syndrome haemodynamic stress does not compromise safe delivery or treatment response.",
        protocolExclusionStatement:
          "ZUMA-2 required a cardiac ejection fraction of at least 50% on echocardiogram.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02601313, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02601313",
            text: "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion as determined by an echocardiogram (ECHO), and no clinically significant electrocardiogram (ECG) findings",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "oesophageal-treatment": [
      {
        id: "oes-flot-vs-cross-adjuvant-nivolumab-indirect",
        statement:
          "No randomised trial compares perioperative FLOT directly against CROSS chemoradiotherapy followed by planned adjuvant nivolumab for residual disease in resectable oesophageal adenocarcinoma; combining ESOPEC and CheckMate 577 requires bridging adjuvant DFS onto neoadjuvant overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["neoadjuvant"],
          resectability: ["resectable"],
          oesophagealHistology: ["adenocarcinoma"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["flot", { kind: "procedure", id: "resection" }],
        comparator: [
          "carboplatin",
          "paclitaxel",
          { kind: "radiotherapy", id: "preoperative-radiotherapy" },
          { kind: "procedure", id: "resection" },
          { kind: "strategy", id: "nivolumab-if-residual-after-r0" },
        ],
        premises: ["oes-eso-os", "oes-adj-dfs", "oes-no-sequence"],
        absencePremises: ["oes-no-sequence"],
        assumptions: [
          {
            id: "esopec-cross-without-nivo-comparator",
            kind: "effect-homogeneity",
            statement:
              "Applying ESOPEC's overall survival advantage for FLOT over CROSS to a decision where CROSS is followed by adjuvant nivolumab assumes adjuvant nivolumab would not erase the survival gap.",
            from: ["oes-eso-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "oes-no-sequence",
            defeater: {
              id: "oes-flot-vs-cross-nivo-no-rct",
              statement:
                "No randomised trial compares perioperative FLOT directly against CROSS with planned adjuvant nivolumab for residual disease after R0 resection.",
              basis: { claim: "oes-no-sequence" },
            },
          },
          {
            id: "cm577-adjuvant-dfs-to-neoadjuvant-os",
            kind: "endpoint-equivalence",
            statement:
              "Projecting CheckMate 577's post-resection disease-free survival gain for adjuvant nivolumab back to initial treatment choice assumes postoperative DFS translates into overall survival in adenocarcinoma and accounts for pre-surgical attrition.",
            from: ["oes-adj-dfs"],
            bridges: [
              "phase",
              "resectability",
              "oesophagealHistology",
              "endpoint",
              "intervention",
              "comparator",
            ],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "oes-no-sequence",
          },
        ],
      },
      {
        id: "oes-pembro-chemo-vs-nivo-ipi-sq-indirect",
        statement:
          "No randomised trial compares first-line pembrolizumab plus chemotherapy directly against nivolumab plus ipilimumab in advanced oesophageal squamous cell carcinoma; weighing KEYNOTE-590 against CheckMate 648 through cisplatin and fluorouracil assumes cross-trial transitivity across PD-L1 assays and early progression risk.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["oes-key-sq-os", "oes-ni-all", "oes-no-pembro-vs-dual"],
        absencePremises: ["oes-no-pembro-vs-dual"],
        assumptions: [
          {
            id: "k590-platinum-fu-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying KEYNOTE-590's squamous overall survival contrast against cisplatin-fluorouracil into an indirect comparison with nivolumab plus ipilimumab assumes the chemotherapy anchor performed consistently across trials.",
            from: ["oes-key-sq-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "oes-no-pembro-vs-dual",
            defeater: {
              id: "oes-pembro-vs-dual-no-rct",
              statement:
                "No first-line randomised trial compares pembrolizumab plus chemotherapy directly against nivolumab plus ipilimumab in advanced oesophageal squamous cell carcinoma.",
              basis: { claim: "oes-no-pembro-vs-dual" },
            },
          },
          {
            id: "cm648-platinum-fu-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing CheckMate 648's dual-immunotherapy survival contrast against KEYNOTE-590 assumes differing early-death curves and regional patient mix do not distort the anchored comparison.",
            from: ["oes-ni-all"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "oes-no-pembro-vs-dual",
          },
        ],
      },
      envelopeTranslation({
        id: "oes-key-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "oes-key-os",
        premiseSituation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
        comparator: ["cisplatin", "fluorouracil"],
        statement:
          "Extending KEYNOTE-590's overall survival benefit for first-line pembrolizumab plus cisplatin and fluorouracil to patients with ECOG 2 performance status assumes relative benefit holds outside the trial's ECOG 0 to 1 enrolment criterion.",
        assumptionStatement:
          "Carrying KEYNOTE-590's survival effect into ECOG 2 patients assumes cisplatin-fluorouracil chemoimmunotherapy remains deliverable without excess early mortality eroding the relative gain.",
        protocolExclusionStatement:
          "KEYNOTE-590 restricted enrolment to ECOG performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03189719, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03189719",
            text: "Eastern Cooperative Group (ECOG) performance status of 0 to 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "nasopharyngeal-carcinoma": [
      {
        id: "npc-first-line-pd1-antibodies-indirect",
        statement:
          "No randomised trial compares first-line toripalimab, camrelizumab and tislelizumab directly against one another with gemcitabine and cisplatin in recurrent or metastatic nasopharyngeal carcinoma; weighing JUPITER-02, CAPTAIN-1st and RATIONALE-309 through their shared chemotherapy control assumes cross-trial transitivity.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["recurrent-or-metastatic"],
          npcPriorSystemic: ["none"],
          npcPriorPd1: ["none"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["toripalimab", "gemcitabine", "cisplatin"],
        comparator: ["camrelizumab", "gemcitabine", "cisplatin"],
        premises: [
          "npc-jup-pfs-hr",
          "npc-cap-pfs-hr",
          "npc-r309-pfs-hr",
          "npc-no-first-line-antibody-comparison",
        ],
        absencePremises: ["npc-no-first-line-antibody-comparison"],
        assumptions: [
          {
            id: "jupiter02-gem-cis-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying JUPITER-02's progression-free survival effect against gemcitabine-cisplatin into an indirect comparison with other PD-1 antibodies assumes the chemotherapy backbone performed consistently across trials.",
            from: ["npc-jup-pfs-hr"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "npc-no-first-line-antibody-comparison",
            defeater: {
              id: "npc-1l-pd1-no-rct",
              statement:
                "No randomised trial compares toripalimab, camrelizumab and tislelizumab directly against one another with first-line gemcitabine and cisplatin.",
              basis: { claim: "npc-no-first-line-antibody-comparison" },
            },
          },
          {
            id: "captain1st-gem-cis-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing CAPTAIN-1st against JUPITER-02 through gemcitabine-cisplatin assumes regional enrolment, EBV DNA burden and baseline metastasis mix are exchangeable.",
            from: ["npc-cap-pfs-hr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "npc-no-first-line-antibody-comparison",
          },
          {
            id: "rationale309-gem-cis-anchor",
            kind: "effect-homogeneity",
            statement:
              "Including RATIONALE-309 alongside JUPITER-02 and CAPTAIN-1st assumes comparable baseline prognosis and radiographic review across the three PD-1 chemotherapy trials.",
            from: ["npc-r309-pfs-hr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "npc-no-first-line-antibody-comparison",
          },
        ],
      },
      {
        id: "npc-sintilimab-vs-adjuvant-camrelizumab-indirect",
        statement:
          "No randomised trial compares concurrent-and-adjuvant sintilimab from CONTINUUM directly against post-chemoradiotherapy adjuvant camrelizumab from DIPPER in high-risk locoregionally advanced nasopharyngeal carcinoma; weighing the two trials requires bridging different randomisation timepoints and backbones.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["locoregionally-advanced-untreated"],
          npcRiskGroup: ["n2-3-or-t4n1"],
        },
        outcome: { endpoint: "event-free-survival" },
        intervention: [
          "sintilimab",
          "gemcitabine",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: ["camrelizumab"],
        premises: [
          "npc-cont-efs-hr",
          "npc-dipper-efs-hr",
          "npc-no-sintilimab-vs-adjuvant-camrelizumab",
        ],
        absencePremises: ["npc-no-sintilimab-vs-adjuvant-camrelizumab"],
        assumptions: [
          {
            id: "continuum-induction-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying CONTINUUM's event-free survival gain for full-course sintilimab into a comparison against adjuvant-only camrelizumab assumes relative benefit transfers across regimens.",
            from: ["npc-cont-efs-hr"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "npc-no-sintilimab-vs-adjuvant-camrelizumab",
            defeater: {
              id: "npc-sintilimab-vs-camrelizumab-no-rct",
              statement:
                "No randomised trial compares sintilimab given throughout induction and chemoradiotherapy against adjuvant camrelizumab given only afterwards.",
              basis: { claim: "npc-no-sintilimab-vs-adjuvant-camrelizumab" },
            },
          },
          {
            id: "dipper-post-crt-timepoint-bridge",
            kind: "effect-homogeneity",
            statement:
              "Projecting DIPPER's post-chemoradiotherapy adjuvant camrelizumab effect back to initial diagnosis assumes pre-adjuvant progression and treatment attrition do not bias the comparison against CONTINUUM.",
            from: ["npc-dipper-efs-hr"],
            bridges: ["npcSetting", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "npc-no-sintilimab-vs-adjuvant-camrelizumab",
          },
        ],
      },
      envelopeTranslation({
        id: "npc-cont-efs-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "npc-cont-efs-hr",
        premiseSituation: {
          cancer: "nasopharyngeal",
          npcSetting: ["locoregionally-advanced-untreated"],
          npcRiskGroup: ["n2-3-or-t4n1"],
        },
        outcome: { endpoint: "event-free-survival" },
        intervention: [
          "sintilimab",
          "gemcitabine",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: [
          "gemcitabine",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        statement:
          "Extending CONTINUUM's event-free survival gain for adding sintilimab to induction chemotherapy and chemoradiotherapy to older adults goes beyond a protocol that capped enrolment age.",
        assumptionStatement:
          "Carrying CONTINUUM's event-free survival effect into adults aged 70 or older assumes cisplatin chemoradiotherapy plus PD-1 blockade preserves benefit despite higher age-related mucositis and organ toxicity.",
        protocolExclusionStatement:
          "CONTINUUM excluded patients older than 65 years from enrolment.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03700476, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03700476",
            text: "Age > 65 or < 18.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "npc-cap-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "npc-cap-os-hr",
        premiseSituation: {
          cancer: "nasopharyngeal",
          npcSetting: ["recurrent-or-metastatic"],
          npcPriorSystemic: ["none"],
          npcPriorPd1: ["none"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["camrelizumab", "gemcitabine", "cisplatin"],
        comparator: ["gemcitabine", "cisplatin"],
        statement:
          "Applying CAPTAIN-1st's survival results for first-line camrelizumab plus gemcitabine and cisplatin to patients with ECOG 2 performance status extends outside a trial limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying CAPTAIN-1st's survival effect into ECOG 2 patients assumes platinum-based chemoimmunotherapy retains its relative effect when baseline performance status is impaired.",
        protocolExclusionStatement:
          "CAPTAIN-1st required an ECOG performance status of 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03707509, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03707509",
            text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "thyroid-treatment": [
      {
        id: "thy-lenvatinib-vs-sorafenib-1l-indirect",
        statement:
          "No randomised trial compares first-line lenvatinib directly against sorafenib in progressive radioiodine-refractory differentiated thyroid cancer; weighing SELECT against DECISION through placebo assumes transitivity despite SELECT permitting prior VEGF therapy and differing progression criteria.",
        situation: {
          cancer: "thyroid",
          thyroidHistology: ["differentiated"],
          raiRefractory: ["refractory"],
          thyroidDiseaseCourse: ["progressive-or-symptomatic"],
          thyroidPriorTki: ["none"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["lenvatinib"],
        comparator: ["sorafenib"],
        premises: ["thy-select-pfs", "thy-decision-pfs", "thy-no-lenvatinib-vs-sorafenib"],
        absencePremises: ["thy-no-lenvatinib-vs-sorafenib"],
        assumptions: [
          {
            id: "select-placebo-anchor-first-line",
            kind: "effect-homogeneity",
            statement:
              "Carrying SELECT's progression-free survival effect from a mixed first- and second-line cohort into a first-line comparison against sorafenib assumes prior-TKI exposure in SELECT does not distort the TKI-naive relative effect.",
            from: ["thy-select-pfs"],
            bridges: ["thyroidPriorTki", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "thy-no-lenvatinib-vs-sorafenib",
            defeater: {
              id: "thy-lenvatinib-vs-sorafenib-no-rct",
              statement:
                "No randomised trial directly compares lenvatinib against sorafenib as first-line treatment in radioiodine-refractory differentiated thyroid cancer.",
              basis: { claim: "thy-no-lenvatinib-vs-sorafenib" },
            },
          },
          {
            id: "decision-placebo-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing DECISION's progression-free survival contrast against SELECT through placebo assumes baseline progression velocity and central review criteria are comparable across trials.",
            from: ["thy-decision-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "thy-no-lenvatinib-vs-sorafenib",
          },
        ],
      },
      {
        id: "thy-mtc-post-selpercatinib-sequence-indirect",
        statement:
          "No randomised trial establishes the optimal treatment sequence between selpercatinib and multikinase inhibitors or what to give after selpercatinib progression in RET-mutant medullary thyroid cancer; projecting LIBRETTO-531 first-line effects and single-arm pretreated LIBRETTO-001 responses into later-line sequencing relies on cross-line transport and response-to-PFS surrogacy.",
        situation: {
          cancer: "medullary-thyroid-cancer",
          thyroidDiseaseCourse: ["progressive-or-symptomatic"],
          mtcRetStatus: ["ret-mutant"],
          thyroidPriorTki: ["given"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["selpercatinib"],
        comparator: [{ kind: "strategy", id: "physician-choice-cabozantinib-or-vandetanib" }],
        premises: ["thy-l531-pfs", "thy-l001-orr-pretreated", "thy-no-after-selpercatinib"],
        absencePremises: ["thy-no-after-selpercatinib"],
        assumptions: [
          {
            id: "libretto531-line-transport",
            kind: "effect-homogeneity",
            statement:
              "Carrying LIBRETTO-531's kinase-inhibitor-naive progression-free survival comparison into previously treated RET-mutant medullary thyroid cancer assumes prior TKI resistance mechanisms do not alter the relative advantage.",
            from: ["thy-l531-pfs"],
            bridges: ["thyroidPriorTki"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "thy-no-after-selpercatinib",
            defeater: {
              id: "thy-post-selpercatinib-no-rct",
              statement:
                "No randomised trial compares treatment sequences after selpercatinib progression or compares giving selpercatinib before versus after multikinase inhibitors.",
              basis: { claim: "thy-no-after-selpercatinib" },
            },
          },
          {
            id: "libretto001-orr-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Using LIBRETTO-001's pretreated objective response rate to inform comparative progression-free survival assumes tumour shrinkage translates into durable disease control without a randomised control arm.",
            from: ["thy-l001-orr-pretreated"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "thy-no-after-selpercatinib",
          },
        ],
      },
      envelopeTranslation({
        id: "thy-cosmic-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "thy-cosmic-pfs",
        premiseSituation: {
          cancer: "thyroid",
          thyroidHistology: ["differentiated"],
          raiRefractory: ["refractory"],
          thyroidDiseaseCourse: ["progressive-or-symptomatic"],
          thyroidPriorTki: ["given"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["cabozantinib"],
        statement:
          "Extending COSMIC-311's progression-free survival benefit for salvage cabozantinib in differentiated thyroid cancer to patients with ECOG 2 performance status goes beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying COSMIC-311's progression-free survival effect into ECOG 2 patients assumes cabozantinib dose reductions and fatigue do not erode the relative benefit.",
        protocolExclusionStatement:
          "COSMIC-311 restricted enrolment to ECOG performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03690388, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03690388",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "thy-cosmic-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "thy-cosmic-pfs",
        premiseSituation: {
          cancer: "thyroid",
          thyroidHistology: ["differentiated"],
          raiRefractory: ["refractory"],
          thyroidDiseaseCourse: ["progressive-or-symptomatic"],
          thyroidPriorTki: ["given"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["cabozantinib"],
        statement:
          "Applying COSMIC-311's cabozantinib progression-free survival result to patients with untreated or progressing brain metastases extends beyond a trial that excluded inadequately treated intracranial disease.",
        assumptionStatement:
          "Carrying COSMIC-311's benefit direction into active brain metastases assumes intracranial bleeding risk and CNS progression do not offset systemic disease control.",
        protocolExclusionStatement:
          "COSMIC-311 excluded patients with brain metastases or cranial epidural disease unless adequately treated.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03690388, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03690388",
            text: "Known brain metastases or cranial epidural disease unless adequately treated",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "neuroendocrine-treatment": [
      {
        id: "net-pancreatic-dotatate-vs-everolimus-indirect",
        statement:
          "No dedicated randomised trial compares initial lutetium dotatate directly against everolimus in progressive pancreatic neuroendocrine tumours; weighing OCLURANDOM and RADIANT-3 relies on progression-to-survival surrogacy and cross-trial transport across grade and receptor selection.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["pancreas"],
          netSstr: ["positive"],
          netGrade: ["grade-1", "grade-2", "grade-3"],
          netPriorPrrt: ["no-prrt-after-systemic-treatment", "no-prrt-no-systemic-treatment"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["lutathera"],
        comparator: ["everolimus"],
        premises: [
          "net-oclurandom-dotatate-pfs",
          "net-radiant3-pfs",
          "net-no-initial-dotatate-vs-everolimus",
        ],
        absencePremises: ["net-no-initial-dotatate-vs-everolimus"],
        assumptions: [
          {
            id: "oclurandom-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative survival for lutetium dotatate in progressive pancreatic NET from OCLURANDOM progression-free survival assumes progression gains translate into overall survival despite crossover and subsequent lines.",
            from: ["net-oclurandom-dotatate-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "net-no-initial-dotatate-vs-everolimus",
            defeater: {
              id: "net-dotatate-vs-everolimus-no-rct",
              statement:
                "No dedicated randomised trial compares initial lutetium dotatate directly against everolimus alone in progressive pancreatic neuroendocrine tumours.",
              basis: { claim: "net-no-initial-dotatate-vs-everolimus" },
            },
          },
          {
            id: "radiant3-pfs-to-os-and-sstr-transport",
            kind: "effect-homogeneity",
            statement:
              "Comparing RADIANT-3's placebo-controlled progression-free survival effect for everolimus against OCLURANDOM assumes everolimus performs consistently in somatostatin-receptor-positive tumours and translates into overall survival.",
            from: ["net-radiant3-pfs"],
            bridges: ["netSstr", "netPriorPrrt", "endpoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "net-no-initial-dotatate-vs-everolimus",
          },
        ],
      },
      {
        id: "net-pancreatic-dotatate-vs-cabozantinib-indirect",
        statement:
          "No dedicated randomised trial compares initial lutetium dotatate directly against cabozantinib in progressive pancreatic neuroendocrine tumours; weighing OCLURANDOM against CABINET requires progression-to-survival surrogacy and transport across prior-PRRT and receptor-selected cohorts.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["pancreas"],
          netSstr: ["positive"],
          netGrade: ["grade-1", "grade-2", "grade-3"],
          netPriorPrrt: ["no-prrt-after-systemic-treatment", "no-prrt-no-systemic-treatment"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["lutathera"],
        comparator: ["cabozantinib"],
        premises: [
          "net-oclurandom-dotatate-pfs",
          "net-cabinet-p-pfs",
          "net-no-initial-dotatate-vs-cabozantinib",
        ],
        absencePremises: ["net-no-initial-dotatate-vs-cabozantinib"],
        assumptions: [
          {
            id: "oclurandom-dotatate-pfs-to-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative survival for lutetium dotatate against cabozantinib from OCLURANDOM progression-free survival assumes progression delay translates into longer survival.",
            from: ["net-oclurandom-dotatate-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "net-no-initial-dotatate-vs-cabozantinib",
            defeater: {
              id: "net-dotatate-vs-cabozantinib-no-rct",
              statement:
                "No dedicated randomised trial compares initial lutetium dotatate directly against cabozantinib alone in progressive pancreatic neuroendocrine tumours.",
              basis: { claim: "net-no-initial-dotatate-vs-cabozantinib" },
            },
          },
          {
            id: "cabinet-pfs-to-os-and-prior-prrt-transport",
            kind: "effect-homogeneity",
            statement:
              "Bringing CABINET's placebo-controlled progression-free survival effect for cabozantinib into a PRRT-naive SSTR-positive comparison assumes prior-therapy mix and unstratified receptor status do not alter the contrast.",
            from: ["net-cabinet-p-pfs"],
            bridges: ["netSstr", "netPriorPrrt", "endpoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "net-no-initial-dotatate-vs-cabozantinib",
          },
        ],
      },
      envelopeTranslation({
        id: "net-radiant4-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "net-radiant4-pfs",
        premiseSituation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "unknown-primary"],
          netGrade: ["grade-1", "grade-2", "lung-carcinoid"],
          netFunctional: ["nonfunctioning"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["everolimus"],
        statement:
          "Extending RADIANT-4's progression-free survival benefit for everolimus in progressive gastrointestinal or lung neuroendocrine tumours to patients with ECOG 2 performance status goes beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying RADIANT-4's progression-free survival effect into ECOG 2 patients assumes stomatitis, pneumonitis and dose interruptions do not blunt the relative disease-control benefit.",
        protocolExclusionStatement:
          "RADIANT-4 restricted eligibility to WHO performance status 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01524783, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01524783",
            text: "WHO performance status ≤1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "net-netter1-pfs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "net-netter1-pfs",
        premiseSituation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["midgut"],
          netGrade: ["grade-1", "grade-2"],
          netSstr: ["positive"],
          netPriorOctreotide: ["progressed-on-fixed-dose-octreotide"],
          netPriorPrrt: ["no-prrt-after-systemic-treatment"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "lutathera",
          { kind: "drug", id: "octreotide-lanreotide", qualifier: "octreotide LAR" },
        ],
        comparator: [
          { kind: "drug", id: "octreotide-lanreotide", qualifier: "high-dose octreotide LAR" },
        ],
        statement:
          "Applying NETTER-1's progression-free survival benefit for lutetium dotatate in midgut neuroendocrine tumours to patients with moderate renal impairment extends outside the trial's renal clearance threshold.",
        assumptionStatement:
          "Carrying NETTER-1's progression-free survival benefit into patients with creatinine clearance of 30 to 59 mL/min assumes renal radiation dosimetry and amino-acid protection preserve safe delivery across all planned cycles.",
        protocolExclusionStatement:
          "NETTER-1 excluded patients with creatinine clearance below 50 mL/min or serum creatinine above 150 µmol/L.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01578239, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01578239",
            text: "Either serum creatinine >150 µmol/L (>1.7 mg/dL), or creatinine clearance <50 mL/min calculated by the Cockroft Gault method",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "nsclc-stage3": [
      {
        id: "siii-alk-alectinib-vs-durvalumab-indirect",
        statement:
          "No reported randomised trial compares consolidation alectinib directly against durvalumab after definitive chemoradiotherapy in unresectable stage III ALK-rearranged NSCLC; projecting observational progression-free survival comparisons onto overall survival relies on unconfoundedness and PFS-to-OS surrogacy.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-concurrent-stable", "after-sequential-stable"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["alectinib"],
        comparator: ["durvalumab"],
        premises: ["siii-alk-tki-rwpfs", "siii-alk-gap"],
        absencePremises: ["siii-alk-gap"],
        assumptions: [
          {
            id: "alk-rwpfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival advantage for consolidation alectinib over durvalumab from retrospective progression-free survival assumes non-randomised selection bias and salvage ALK therapy at relapse do not negate a survival difference.",
            from: ["siii-alk-tki-rwpfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "siii-alk-gap",
            defeater: {
              id: "siii-alk-alectinib-vs-durvalumab-no-rct",
              statement:
                "No reported randomised trial compares consolidation alectinib against durvalumab after definitive chemoradiotherapy for unresectable stage III ALK-positive NSCLC.",
              basis: { claim: "siii-alk-gap" },
            },
          },
        ],
      },
      {
        id: "siii-sequential-crt-durvalumab-os-translation",
        statement:
          "No dedicated randomised survival comparison isolates consolidation durvalumab against placebo solely after sequential chemoradiotherapy; inferring an overall survival gain from PACIFIC-5's pooled concurrent-and-sequential progression-free survival requires both subgroup homogeneity and PFS-to-OS surrogacy.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-sequential-stable"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          {
            kind: "drug",
            id: "durvalumab",
            qualifier: "consolidation-after-chemoradiotherapy",
          },
        ],
        premises: ["siii-five-pfs", "siii-sequential-gap"],
        absencePremises: ["siii-sequential-gap"],
        assumptions: [
          {
            id: "pacific5-sequential-subgroup-and-os",
            kind: "effect-homogeneity",
            statement:
              "Carrying PACIFIC-5's pooled progression-free survival result across concurrent and sequential chemoradiotherapy onto overall survival after sequential chemoradiotherapy assumes effect homogeneity across CRT schedules and PFS-to-OS surrogacy.",
            from: ["siii-five-pfs"],
            bridges: ["nsclcCrt", "endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "siii-sequential-gap",
            defeater: {
              id: "siii-sequential-durvalumab-no-os-rct",
              statement:
                "No dedicated randomised overall survival comparison of consolidation durvalumab against placebo is confined to sequential chemoradiotherapy.",
              basis: { claim: "siii-sequential-gap" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "siii-five-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "siii-five-pfs",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-concurrent-stable", "after-sequential-stable"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          {
            kind: "drug",
            id: "durvalumab",
            qualifier: "consolidation-after-chemoradiotherapy",
          },
        ],
        statement:
          "Extending PACIFIC-5's progression-free survival benefit for consolidation durvalumab after chemoradiotherapy to patients with ECOG 2 performance status goes beyond a protocol limited to WHO status 0 to 1.",
        assumptionStatement:
          "Carrying PACIFIC-5's progression-free survival effect into ECOG 2 patients assumes post-chemoradiotherapy pneumonitis and frailty do not erode the relative benefit.",
        protocolExclusionStatement:
          "PACIFIC-5 required a WHO performance status of 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03706690, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03706690",
            text: "World Health Organization (WHO) PS of 0 or 1;",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "siii-gem-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "siii-gem-pfs",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-concurrent-stable", "after-sequential-stable"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["sugemalimab"],
        statement:
          "Applying GEMSTONE-301's progression-free survival benefit for consolidation sugemalimab after chemoradiotherapy to patients with ECOG 2 performance status extends outside the trial's ECOG 0 to 1 eligibility.",
        assumptionStatement:
          "Carrying GEMSTONE-301's progression-free survival effect into ECOG 2 patients assumes impaired post-chemoradiotherapy reserve does not attenuate the relative gain.",
        protocolExclusionStatement:
          "GEMSTONE-301 restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03728556, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03728556",
            text: "Eastern Cooperative Oncology Group(ECOG) Perfomance Status (PS) of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
  },
});
