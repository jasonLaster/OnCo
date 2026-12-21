import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 1 (Pilot, December 2026):
 * Bridges all 21 unbridged absence claims and 9 flagship protocol enrolment-envelope exclusions
 * across six previously zero-translation flagship slices:
 *   - metastatic-nsclc (8 claims)
 *   - cll-treatment (6 claims)
 *   - metastatic-her2 (4 claims)
 *   - metastatic-tnbc (5 claims)
 *   - nsclc-resected (6 claims)
 *   - rectal-neoadjuvant (3 claims)
 */
export const translationWave1Pilot = defineTranslationWave({
  wave: "translation-wave-1-pilot-2026-12",
  slices: {
    "metastatic-nsclc": [
      {
        id: "mnsclc-egfr-flaura2-vs-mariposa-indirect",
        statement:
          "No randomised trial compares osimertinib plus platinum and pemetrexed directly against amivantamab plus lazertinib in first-line EGFR-mutated non-squamous NSCLC; weighing FLAURA2 against MARIPOSA through their shared osimertinib control assumes transitivity across trial populations and follow-up.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
          nsclcHistology: ["non-squamous"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"],
        comparator: ["amivantamab", "lazertinib"],
        premises: ["mnsclc-flaura2-os", "mnsclc-mariposa-os", "mnsclc-no-egfr-head-to-head"],
        absencePremises: ["mnsclc-no-egfr-head-to-head"],
        assumptions: [
          {
            id: "flaura2-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Comparing FLAURA2's overall survival effect against MARIPOSA through their shared osimertinib control assumes the relative effect against osimertinib transfers across trial settings.",
            from: ["mnsclc-flaura2-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-no-egfr-head-to-head",
            defeater: {
              id: "mnsclc-egfr-indirect-no-rct",
              statement:
                "No first-line randomised trial directly compares osimertinib plus platinum-pemetrexed with amivantamab plus lazertinib.",
              basis: { claim: "mnsclc-no-egfr-head-to-head" },
            },
          },
          {
            id: "mariposa-anchor-transitivity",
            kind: "effect-homogeneity",
            statement:
              "Applying MARIPOSA's overall survival contrast against osimertinib to non-squamous EGFR-mutated disease alongside FLAURA2 assumes consistent relative survival effects across baseline CNS burden, histology mix and subsequent-line crossover.",
            from: ["mnsclc-mariposa-os"],
            bridges: ["nsclcHistology", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-no-egfr-head-to-head",
          },
        ],
      },
      {
        id: "mnsclc-alk-alectinib-vs-lorlatinib-indirect",
        statement:
          "No randomised trial compares first-line alectinib directly against lorlatinib in ALK-rearranged NSCLC; comparing ALEX and CROWN through their shared crizotinib control assumes cross-trial exchangeability across baseline CNS disease and follow-up.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["alectinib"],
        comparator: ["lorlatinib"],
        premises: ["mnsclc-alex-pfs", "mnsclc-crown-pfs", "mnsclc-no-alk-head-to-head"],
        absencePremises: ["mnsclc-no-alk-head-to-head"],
        assumptions: [
          {
            id: "alex-crizotinib-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying ALEX's progression-free survival comparison against crizotinib into an indirect comparison with lorlatinib assumes crizotinib performs consistently as an anchor across ALEX and CROWN.",
            from: ["mnsclc-alex-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-no-alk-head-to-head",
            defeater: {
              id: "mnsclc-alk-indirect-no-rct",
              statement: "No randomised trial has directly compared first-line alectinib against lorlatinib.",
              basis: { claim: "mnsclc-no-alk-head-to-head" },
            },
          },
          {
            id: "crown-crizotinib-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying CROWN's progression-free survival comparison against crizotinib into an indirect comparison with alectinib assumes patient mix, CNS surveillance and subsequent therapies do not distort the anchored contrast.",
            from: ["mnsclc-crown-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-no-alk-head-to-head",
          },
        ],
      },
      {
        id: "mnsclc-crown-pfs-to-os-surrogate-translation",
        statement:
          "Final overall survival from CROWN has not been reported; inferring an overall survival gain for first-line lorlatinib over crizotinib from its progression-free survival result relies on untested progression-to-survival surrogacy despite effective subsequent ALK inhibitors.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["lorlatinib"],
        comparator: ["crizotinib"],
        premises: ["mnsclc-crown-pfs", "mnsclc-await-crown-os"],
        absencePremises: ["mnsclc-await-crown-os"],
        assumptions: [
          {
            id: "crown-pfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring an overall survival advantage for first-line lorlatinib assumes its progression-free survival benefit translates into longer survival despite crossover and active later-line ALK inhibitors.",
            from: ["mnsclc-crown-pfs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-await-crown-os",
            defeater: {
              id: "mnsclc-crown-os-unreported",
              statement: "Final overall survival from CROWN has not been reported.",
              basis: { claim: "mnsclc-await-crown-os" },
            },
          },
        ],
      },
      {
        id: "mnsclc-insigna-sequence-translation",
        statement:
          "No reported survival result from INSIGNA compares immediate chemoimmunotherapy against pembrolizumab monotherapy followed by chemotherapy at progression in PD-L1-positive non-squamous NSCLC; weighing the strategies from separate chemotherapy-controlled trials rests on unverified cross-trial sequencing assumptions.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
          pdl1TumourCells: ["1-to-49", "50-or-more"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        regimen: "immediate-chemoimmunotherapy-vs-sequential-pembrolizumab-then-chemotherapy",
        premises: ["mnsclc-keynote-189-os", "mnsclc-keynote-024-os", "mnsclc-await-insigna"],
        absencePremises: ["mnsclc-await-insigna"],
        assumptions: [
          {
            id: "keynote-189-informs-sequencing",
            kind: "effect-homogeneity",
            statement:
              "Using KEYNOTE-189's overall survival benefit against chemotherapy alone to compare immediate chemoimmunotherapy with planned sequential therapy assumes the gain persists against a strategy that starts with pembrolizumab and reserves chemotherapy for progression.",
            from: ["mnsclc-keynote-189-os"],
            bridges: ["pdl1TumourCells", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-await-insigna",
            defeater: {
              id: "mnsclc-insigna-pending",
              statement: "INSIGNA has not reported a randomised survival comparison of immediate chemoimmunotherapy against sequential pembrolizumab then chemotherapy.",
              basis: { claim: "mnsclc-await-insigna" },
            },
          },
          {
            id: "keynote-024-informs-sequencing",
            kind: "effect-homogeneity",
            statement:
              "Using KEYNOTE-024's survival benefit in high PD-L1 disease to represent first-line pembrolizumab monotherapy across PD-L1-positive non-squamous NSCLC assumes comparable sequential outcomes across PD-L1 strata and histology.",
            from: ["mnsclc-keynote-024-os"],
            bridges: ["nsclcHistology", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mnsclc-await-insigna",
          },
        ],
      },
      envelopeTranslation({
        id: "mnsclc-flaura2-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
          nsclcHistology: ["non-squamous"],
        },
        premiseClaimId: "mnsclc-flaura2-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"],
        comparator: ["osimertinib"],
        statement:
          "Applying FLAURA2's overall survival benefit with osimertinib plus platinum and pemetrexed (hazard ratio 0.77) to patients with ECOG performance status 2 assumes the relative survival gain persists despite poorer baseline fitness and higher chemotherapy toxicity.",
        assumptionStatement:
          "The relative overall survival effect of adding platinum and pemetrexed to osimertinib holds in patients with ECOG performance status 2, whom FLAURA2 excluded.",
        protocolExclusionStatement:
          "FLAURA2 restricted enrolment to WHO performance status 0 or 1 with no clinically significant deterioration in the previous 2 weeks.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04035486, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04035486",
            text: "WHO PS of 0 to 1 at screening with no clinically significant deterioration in the previous 2 weeks.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mnsclc-flaura2-renal-envelope-translation",
        criterion: "renal",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
          nsclcHistology: ["non-squamous"],
        },
        premiseClaimId: "mnsclc-flaura2-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"],
        comparator: ["osimertinib"],
        statement:
          "Applying FLAURA2's overall survival benefit with osimertinib plus platinum and pemetrexed (hazard ratio 0.77) to patients with moderate renal impairment assumes dose-adapted platinum-pemetrexed retains efficacy and acceptable toxicity below the trial's renal clearance floor.",
        assumptionStatement:
          "The relative survival effect of adding platinum and pemetrexed to osimertinib holds in moderate renal impairment (CrCl 30 to 59 mL/min), which FLAURA2 excluded at CrCl <60 mL/min.",
        protocolExclusionStatement:
          "FLAURA2 excluded patients with creatinine clearance below 60 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04035486, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04035486",
            text: "Creatinine clearance <60 mL/min calculated by Cockcroft and Gault equation or 24 hour urine collection",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mnsclc-keynote-189-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
        },
        premiseClaimId: "mnsclc-keynote-189-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"],
        comparator: ["pemetrexed", "carboplatin", "cisplatin"],
        statement:
          "Extending KEYNOTE-189's overall survival benefit with pembrolizumab plus platinum-pemetrexed to patients with ECOG performance status 2 assumes the relative effect holds beyond patients with ECOG 0 or 1.",
        assumptionStatement:
          "The relative overall survival benefit of first-line pembrolizumab plus platinum-pemetrexed holds in patients with ECOG performance status 2, whom KEYNOTE-189 excluded.",
        protocolExclusionStatement:
          "KEYNOTE-189 required an ECOG performance status of 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02578680, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02578680",
            text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mnsclc-keynote-189-active-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
        },
        premiseClaimId: "mnsclc-keynote-189-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"],
        comparator: ["pemetrexed", "carboplatin", "cisplatin"],
        statement:
          "Extending KEYNOTE-189's overall survival benefit with pembrolizumab plus platinum-pemetrexed to patients with active or progressing brain metastases assumes intracranial benefit holds in a population excluded from the trial.",
        assumptionStatement:
          "The survival benefit direction of pembrolizumab plus platinum-pemetrexed extends to patients with active or progressing CNS metastases despite their exclusion from KEYNOTE-189.",
        protocolExclusionStatement:
          "KEYNOTE-189 excluded patients with known active CNS metastases or carcinomatous meningitis.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02578680, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02578680",
            text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "cll-treatment": [
      {
        id: "cll-zanubrutinib-vs-acalabrutinib-indirect",
        statement:
          "No randomised trial directly compares zanubrutinib against acalabrutinib in chronic lymphocytic leukaemia; contrasting ALPINE with ELEVATE-RR through their shared ibrutinib control assumes transitivity across distinct cytogenetic eligibility criteria and trial eras.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["zanubrutinib"],
        comparator: ["acalabrutinib"],
        premises: ["cll-alpine-pfs", "cll-elevate-rr-pfs", "cll-no-zanubrutinib-vs-acalabrutinib"],
        absencePremises: ["cll-no-zanubrutinib-vs-acalabrutinib"],
        assumptions: [
          {
            id: "alpine-ibrutinib-anchor",
            kind: "effect-homogeneity",
            statement:
              "Comparing zanubrutinib against acalabrutinib through ALPINE's ibrutinib arm assumes ALPINE's broader relapsed population is exchangeable with ELEVATE-RR's high-risk del(17p)/del(11q) population.",
            from: ["cll-alpine-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "cll-no-zanubrutinib-vs-acalabrutinib",
            defeater: {
              id: "cll-zanu-vs-acala-no-rct",
              statement: "No randomised trial directly compares zanubrutinib with acalabrutinib in CLL.",
              basis: { claim: "cll-no-zanubrutinib-vs-acalabrutinib" },
            },
          },
          {
            id: "elevate-rr-ibrutinib-anchor",
            kind: "effect-homogeneity",
            statement:
              "Comparing acalabrutinib against zanubrutinib through ELEVATE-RR's ibrutinib arm assumes ELEVATE-RR's non-inferiority result in high-risk relapsed CLL transfers to the broader relapsed setting.",
            from: ["cll-elevate-rr-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "cll-no-zanubrutinib-vs-acalabrutinib",
          },
        ],
      },
      {
        id: "cll-zanubrutinib-vs-venetoclax-obinutuzumab-indirect",
        statement:
          "No randomised trial directly compares continuous zanubrutinib against fixed-duration venetoclax plus obinutuzumab in first-line CLL; weighing SEQUOIA against CLL14 requires an unanchored cross-trial bridge across different chemoimmunotherapy controls and TP53 exclusions.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["zanubrutinib"],
        comparator: ["venetoclax", "obinutuzumab"],
        premises: ["cll-sequoia-pfs", "cll-cll14-pfs", "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab"],
        absencePremises: ["cll-no-zanubrutinib-vs-venetoclax-obinutuzumab"],
        assumptions: [
          {
            id: "sequoia-cross-control-bridge",
            kind: "effect-homogeneity",
            statement:
              "Comparing SEQUOIA (zanubrutinib versus bendamustine-rituximab) with CLL14 assumes the relative progression-free survival gains over different chemoimmunotherapy backbones can be weighed across trials.",
            from: ["cll-sequoia-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab",
            defeater: {
              id: "cll-zanu-vs-vo-no-rct",
              statement:
                "No randomised trial compares continuous zanubrutinib alone against fixed-duration venetoclax plus obinutuzumab in first-line CLL.",
              basis: { claim: "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab" },
            },
          },
          {
            id: "cll14-tp53-and-control-bridge",
            kind: "effect-homogeneity",
            statement:
              "Applying CLL14's overall progression-free survival effect against chlorambucil-obinutuzumab to TP53-intact disease for comparison with SEQUOIA assumes consistent relative benefit across TP53 status and different control regimens.",
            from: ["cll-cll14-pfs"],
            bridges: ["cllTp53Status", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab",
          },
        ],
      },
      {
        id: "cll-acalabrutinib-vs-venetoclax-obinutuzumab-indirect",
        statement:
          "No randomised trial directly compares continuous acalabrutinib monotherapy against fixed-duration venetoclax plus obinutuzumab in first-line CLL; contrasting ELEVATE-TN with CLL14 through their shared chlorambucil-obinutuzumab control assumes transitivity across comorbidity and risk distributions.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["acalabrutinib"],
        comparator: ["venetoclax", "obinutuzumab"],
        premises: ["cll-elevate-tn-a-pfs", "cll-cll14-pfs", "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab"],
        absencePremises: ["cll-no-acalabrutinib-vs-venetoclax-obinutuzumab"],
        assumptions: [
          {
            id: "elevate-tn-clb-o-anchor",
            kind: "effect-homogeneity",
            statement:
              "Comparing acalabrutinib monotherapy against venetoclax-obinutuzumab via chlorambucil-obinutuzumab assumes the anchor arm performed comparably across ELEVATE-TN and CLL14.",
            from: ["cll-elevate-tn-a-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab",
            defeater: {
              id: "cll-acala-vs-vo-no-rct",
              statement:
                "No randomised trial directly compares continuous acalabrutinib monotherapy with fixed-duration venetoclax plus obinutuzumab.",
              basis: { claim: "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab" },
            },
          },
          {
            id: "cll14-clb-o-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying CLL14's progression-free survival effect into an anchored comparison with ELEVATE-TN assumes fixed-duration and continuous hazard profiles are comparable despite differing baseline CIRS comorbidity criteria.",
            from: ["cll-cll14-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab",
          },
        ],
      },
      {
        id: "cll-venetoclax-rituximab-vs-btki-indirect",
        statement:
          "No randomised trial directly compares fixed-duration venetoclax plus rituximab against a continuous BTK inhibitor in relapsed or refractory CLL; weighing MURANO against ALPINE requires bridging different control regimens and distinct prior targeted-therapy exposures.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["venetoclax", "rituximab"],
        comparator: ["zanubrutinib"],
        premises: ["cll-murano-pfs", "cll-alpine-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "murano-control-and-exposure-bridge",
            kind: "effect-homogeneity",
            statement:
              "Weighing MURANO (venetoclax-rituximab versus bendamustine-rituximab) against continuous zanubrutinib assumes relative progression-free survival effects against different comparators can be compared in targeted-therapy-naive relapsed CLL.",
            from: ["cll-murano-pfs"],
            bridges: ["cllPriorTargeted", "comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
            defeater: {
              id: "cll-vr-vs-btki-no-rct",
              statement:
                "No randomised trial compares fixed-duration venetoclax plus rituximab directly against a continuous BTK inhibitor in relapsed CLL.",
              basis: { claim: "cll-no-venetoclax-rituximab-vs-btk-inhibitor" },
            },
          },
          {
            id: "alpine-exposure-and-comparator-bridge",
            kind: "effect-homogeneity",
            statement:
              "Carrying ALPINE's zanubrutinib-versus-ibrutinib result into a comparison with venetoclax-rituximab assumes exchangeability across prior venetoclax exposure and different trial control arms.",
            from: ["cll-alpine-pfs"],
            bridges: ["cllPriorTargeted", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
          },
        ],
      },
      {
        id: "cll-double-exposed-pirtobrutinib-translation",
        statement:
          "No completed randomised trial establishes the best regimen in CLL after progression on both a BTK inhibitor and venetoclax; extrapolating from BRUIN CLL-322's prior-BTK-inhibitor cohort assumes non-covalent BTK blockade retains activity after prior venetoclax failure.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["btk-inhibitor-and-venetoclax-exposed"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["pirtobrutinib", "venetoclax", "rituximab"],
        comparator: ["venetoclax", "rituximab"],
        premises: ["cll-bruin-322-prior-btk", "cll-no-randomised-double-exposed"],
        absencePremises: ["cll-no-randomised-double-exposed"],
        assumptions: [
          {
            id: "bruin-prior-btk-transfers-to-double-exposed",
            kind: "effect-homogeneity",
            statement:
              "Applying BRUIN CLL-322's prior-BTK-inhibitor progression-free survival benefit to double-exposed CLL assumes prior venetoclax resistance does not abrogate the incremental benefit of adding pirtobrutinib.",
            from: ["cll-bruin-322-prior-btk"],
            bridges: ["cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "cll-no-randomised-double-exposed",
            defeater: {
              id: "cll-double-exposed-no-rct",
              statement:
                "No completed randomised trial has compared treatments specifically in double-exposed CLL after both a BTK inhibitor and venetoclax.",
              basis: { claim: "cll-no-randomised-double-exposed" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "cll-murano-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed"],
        },
        premiseClaimId: "cll-murano-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["venetoclax", "rituximab"],
        comparator: ["bendamustine", "rituximab"],
        statement:
          "Applying MURANO's overall survival benefit with fixed-duration venetoclax plus rituximab to relapsed CLL patients with ECOG performance status 2 assumes the survival advantage persists despite poorer baseline fitness.",
        assumptionStatement:
          "The relative overall survival benefit of venetoclax plus rituximab over bendamustine plus rituximab holds in relapsed CLL patients with ECOG performance status 2, whom MURANO excluded.",
        protocolExclusionStatement:
          "MURANO required an ECOG performance score of 1 or lower at enrolment.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02005471, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02005471",
            text: "Eastern Cooperative Oncology Group (ECOG) performance score of less than or equal to (</=) 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "metastatic-her2": [
      {
        id: "mher2-active-cns-tdxd-vs-tucatinib-indirect",
        statement:
          "No randomised trial compares trastuzumab deruxtecan directly against tucatinib plus trastuzumab and capecitabine in active HER2-positive brain metastases; weighing single-arm DESTINY-Breast12 outcomes against HER2CLIMB's randomised CNS subgroup requires unverified cross-design and clock assumptions.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          cnsMetastasisStatus: ["active-untreated", "active-progressing"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        regimen: "trastuzumab-deruxtecan-vs-tucatinib-trastuzumab-capecitabine",
        premises: ["mher2-db12-active", "mher2-active-cns", "mher2-no-active-head-to-head"],
        absencePremises: ["mher2-no-active-head-to-head"],
        assumptions: [
          {
            id: "db12-single-arm-to-randomized-comparison",
            kind: "clock-shift",
            statement:
              "Comparing single-arm DESTINY-Breast12 active-CNS progression-free survival (measured from start of treatment) against HER2CLIMB assumes unanchored treatment-start cohorts can be weighed against a randomised contrast.",
            from: ["mher2-db12-active"],
            bridges: ["timeOrigin", "regimen"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "mher2-no-active-head-to-head",
            defeater: {
              id: "mher2-active-cns-no-rct",
              statement:
                "No randomised trial directly compares trastuzumab deruxtecan against tucatinib plus trastuzumab and capecitabine for active HER2-positive brain metastases.",
              basis: { claim: "mher2-no-active-head-to-head" },
            },
          },
          {
            id: "her2climb-active-cns-comparator-bridge",
            kind: "effect-homogeneity",
            statement:
              "Using HER2CLIMB's randomised CNS benefit over trastuzumab plus capecitabine to compare against trastuzumab deruxtecan assumes prior-therapy mix and CNS progression criteria align across studies.",
            from: ["mher2-active-cns"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mher2-no-active-head-to-head",
          },
        ],
      },
      {
        id: "mher2-tucatinib-post-tdxd-translation",
        statement:
          "No randomised trial establishes the best regimen after progression on trastuzumab deruxtecan in metastatic HER2-positive breast cancer; carrying HER2CLIMB's pre-T-DXd survival benefit into the post-T-DXd setting assumes prior antibody-drug conjugate resistance does not blunt tucatinib triplet efficacy.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        regimen: "tucatinib-trastuzumab-capecitabine-after-trastuzumab-deruxtecan",
        premises: ["mher2-climb-os", "mher2-post-tdxd", "mher2-no-post-tdxd-randomization"],
        absencePremises: ["mher2-no-post-tdxd-randomization"],
        assumptions: [
          {
            id: "her2climb-holds-post-tdxd",
            kind: "effect-homogeneity",
            statement:
              "Applying HER2CLIMB's overall survival benefit after trastuzumab deruxtecan assumes prior exposure and resistance to trastuzumab deruxtecan do not eliminate the survival advantage of adding tucatinib.",
            from: ["mher2-climb-os"],
            bridges: ["regimen"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
            untestedPer: "mher2-no-post-tdxd-randomization",
            warrant: ["mher2-post-tdxd"],
            defeater: {
              id: "mher2-post-tdxd-no-rct",
              statement:
                "HER2CLIMB enrolled patients before trastuzumab deruxtecan entered routine practice, and no randomised trial has tested post-T-DXd sequencing.",
              basis: { claim: "mher2-no-post-tdxd-randomization" },
            },
          },
          {
            id: "post-tdxd-pfs-warrants-survival-direction",
            kind: "endpoint-equivalence",
            statement:
              "Reading single-arm observational post-T-DXd progression-free survival alongside HER2CLIMB assumes real-world disease control translates into a survival benefit in randomised terms.",
            from: ["mher2-post-tdxd"],
            bridges: ["endpoint", "timeOrigin", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mher2-no-post-tdxd-randomization",
          },
        ],
      },
      envelopeTranslation({
        id: "mher2-db03-active-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          cnsMetastasisStatus: ["none", "stable-treated"],
        },
        premiseClaimId: "mher2-db03-os",
        warrant: ["mher2-db12-active"],
        outcome: { endpoint: "overall-survival", timeOrigin: "start-of-treatment" },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: ["trastuzumab-emtansine"],
        statement:
          "Extending DESTINY-Breast03's overall survival advantage with trastuzumab deruxtecan over trastuzumab emtansine to patients with active or progressing brain metastases assumes the randomised survival gain carries beyond clinically inactive CNS disease.",
        assumptionStatement:
          "The survival benefit direction of trastuzumab deruxtecan over trastuzumab emtansine extends to patients with active or progressing CNS metastases despite their exclusion from DESTINY-Breast03.",
        protocolExclusionStatement:
          "DESTINY-Breast03 excluded patients with clinically active (untreated, symptomatic, or steroid-requiring) CNS metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03529110, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03529110",
            text: "Spinal cord compression or clinically active central nervous system (CNS) metastases, defined as untreated or symptomatic, or requiring therapy with corticosteroids or anticonvulsants to control associated symptoms.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mher2-climb-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        premiseClaimId: "mher2-climb-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["tucatinib", "trastuzumab", "capecitabine"],
        comparator: ["trastuzumab", "capecitabine"],
        statement:
          "Applying HER2CLIMB's overall survival benefit with tucatinib plus trastuzumab and capecitabine to patients with ECOG performance status 2 assumes the relative survival gain holds despite poorer baseline fitness.",
        assumptionStatement:
          "The relative overall survival benefit of adding tucatinib to trastuzumab and capecitabine holds in patients with ECOG performance status 2, whom HER2CLIMB excluded.",
        protocolExclusionStatement:
          "HER2CLIMB restricted enrolment to patients with ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02614794, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02614794",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "metastatic-tnbc": [
      {
        id: "mtnbc-adc-sequence-order-translation",
        statement:
          "No reported randomised trial compares sacituzumab govitecan followed by trastuzumab deruxtecan against the reverse sequence in HER2-low metastatic triple-negative breast cancer; extrapolating from ASCENT and DESTINY-Breast04 assumes independent efficacy despite shared topoisomerase-I payloads.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          her2Expression: ["low"],
        },
        outcome: { endpoint: "progression-free-survival" },
        regimen: "sacituzumab-govitecan-then-trastuzumab-deruxtecan-vs-reverse",
        premises: ["mtnbc-ascent-pfs", "mtnbc-db04-pfs", "mtnbc-no-order-rct"],
        absencePremises: ["mtnbc-no-order-rct"],
        assumptions: [
          {
            id: "ascent-holds-in-her2-low-sequence",
            kind: "modifier-independence",
            statement:
              "Using ASCENT's progression-free survival benefit to plan ADC sequencing in HER2-low TNBC assumes sacituzumab govitecan efficacy is preserved across HER2-low status and regardless of prior topoisomerase-I ADC exposure.",
            from: ["mtnbc-ascent-pfs"],
            bridges: ["her2Expression", "regimen"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "mtnbc-no-order-rct",
            defeater: {
              id: "mtnbc-adc-order-no-rct",
              statement:
                "No reported randomised trial compares sacituzumab govitecan followed by trastuzumab deruxtecan against the reverse sequence.",
              basis: { claim: "mtnbc-no-order-rct" },
            },
          },
          {
            id: "db04-holds-in-adc-sequence",
            kind: "modifier-independence",
            statement:
              "Using DESTINY-Breast04's progression-free survival benefit to plan ADC sequencing assumes trastuzumab deruxtecan retains activity after progression on another topoisomerase-I payload ADC.",
            from: ["mtnbc-db04-pfs"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "mtnbc-no-order-rct",
          },
        ],
      },
      {
        id: "mtnbc-adc-alternation-translation",
        statement:
          "No reported randomised trial tests alternating sacituzumab govitecan and trastuzumab deruxtecan against continuous sacituzumab govitecan in metastatic TNBC; inferring benefit from single-agent trials rests on untested schedule and cross-resistance assumptions.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          her2Expression: ["low"],
        },
        outcome: { endpoint: "progression-free-survival" },
        regimen: "alternating-sacituzumab-govitecan-and-trastuzumab-deruxtecan-vs-continuous",
        premises: ["mtnbc-ascent-pfs", "mtnbc-db04-pfs", "mtnbc-no-alternation-rct"],
        absencePremises: ["mtnbc-no-alternation-rct"],
        assumptions: [
          {
            id: "ascent-alternation-schedule-bridge",
            kind: "exposure-equivalence",
            statement:
              "Assuming alternating sacituzumab govitecan with trastuzumab deruxtecan improves control over continuous sacituzumab govitecan extrapolates from continuous-dosing trials in unselected TNBC.",
            from: ["mtnbc-ascent-pfs"],
            bridges: ["her2Expression", "regimen"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "mtnbc-no-alternation-rct",
            defeater: {
              id: "mtnbc-adc-alternation-no-rct",
              statement:
                "No reported randomised trial has tested alternating sacituzumab govitecan and trastuzumab deruxtecan against sacituzumab govitecan alone.",
              basis: { claim: "mtnbc-no-alternation-rct" },
            },
          },
          {
            id: "db04-alternation-schedule-bridge",
            kind: "exposure-equivalence",
            statement:
              "Extrapolating DESTINY-Breast04's continuous-dosing benefit to an alternating ADC schedule assumes intermittent exposure delays resistance without losing dose intensity.",
            from: ["mtnbc-db04-pfs"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "mtnbc-no-alternation-rct",
          },
        ],
      },
      {
        id: "mtnbc-1l-parp-vs-io-brca-translation",
        statement:
          "No randomised first-line trial compares a PARP inhibitor alone against pembrolizumab plus chemotherapy in PD-L1-high, germline BRCA-mutated metastatic TNBC; weighing KEYNOTE-355 against OlympiAD and EMBRACA requires bridging distinct biomarker strata, lines of therapy and control regimens.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          pdl1Cps: ["10-or-more"],
          checkpointEligibility: ["eligible"],
          germlineBrca: ["pathogenic-variant"],
        },
        outcome: { endpoint: "progression-free-survival" },
        regimen: "parp-inhibitor-monotherapy-vs-pembrolizumab-plus-chemotherapy",
        premises: ["mtnbc-keynote-pfs", "mtnbc-olympiad-pfs", "mtnbc-embraca-pfs", "mtnbc-no-parp-io-rct"],
        absencePremises: ["mtnbc-no-parp-io-rct"],
        assumptions: [
          {
            id: "keynote355-holds-in-gbrca",
            kind: "effect-homogeneity",
            statement:
              "Applying KEYNOTE-355's PD-L1-high progression-free survival benefit to germline BRCA-mutated TNBC assumes BRCA mutation status does not alter the relative benefit of pembrolizumab plus chemotherapy.",
            from: ["mtnbc-keynote-pfs"],
            bridges: ["germlineBrca", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mtnbc-no-parp-io-rct",
            defeater: {
              id: "mtnbc-parp-vs-io-no-rct",
              statement:
                "No randomised first-line trial compares olaparib or talazoparib alone against pembrolizumab plus chemotherapy in PD-L1-high, germline BRCA-mutated metastatic TNBC.",
              basis: { claim: "mtnbc-no-parp-io-rct" },
            },
          },
          {
            id: "parp-trials-transfer-to-1l-pdl1-high",
            kind: "effect-homogeneity",
            statement:
              "Comparing OlympiAD and EMBRACA against first-line chemoimmunotherapy assumes PARP-inhibitor relative benefits measured across first and later lines in PD-L1-unselected patients hold in first-line PD-L1-high checkpoint-eligible TNBC.",
            from: ["mtnbc-olympiad-pfs", "mtnbc-embraca-pfs"],
            bridges: ["phase", "pdl1Cps", "checkpointEligibility", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mtnbc-no-parp-io-rct",
          },
        ],
      },
      envelopeTranslation({
        id: "mtnbc-keynote-355-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          pdl1Cps: ["10-or-more"],
          checkpointEligibility: ["eligible"],
        },
        premiseClaimId: "mtnbc-keynote-pfs",
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["pembrolizumab"],
        statement:
          "Applying KEYNOTE-355's progression-free survival benefit with first-line pembrolizumab plus chemotherapy to patients with ECOG performance status 2 assumes the relative effect persists despite poorer baseline fitness.",
        assumptionStatement:
          "The relative progression-free survival benefit of first-line pembrolizumab plus chemotherapy holds in patients with ECOG performance status 2, whom KEYNOTE-355 excluded.",
        protocolExclusionStatement:
          "KEYNOTE-355 restricted enrolment to patients with an ECOG performance status of 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02819518, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02819518",
            text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1, as assessed within 10 days prior to the start of study drug.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mtnbc-ascent-renal-envelope-translation",
        criterion: "renal",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        premiseClaimId: "mtnbc-ascent-os",
        outcome: { endpoint: "overall-survival" },
        intervention: ["sacituzumab-govitecan"],
        statement:
          "Applying ASCENT's overall survival benefit with sacituzumab govitecan to patients with moderate renal impairment assumes efficacy and tolerability persist below the trial's renal clearance entry floor.",
        assumptionStatement:
          "The relative overall survival benefit of sacituzumab govitecan holds in patients with moderate renal impairment (CrCl 30 to 59 mL/min), whom ASCENT excluded with a CrCl > 60 mL/min floor.",
        protocolExclusionStatement:
          "ASCENT required creatinine clearance above 60 mL/min at enrolment.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02574455",
            text: "Adequate renal and hepatic function (creatinine clearance [CrCL] > 60 mL/min, bilirubin ≤ 1.5 institutional upper limit of normal [IULN], aspartate aminotransferase [AST] and alanine aminotransferase [ALT] ≤ 2.5 x IULN",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "nsclc-resected": [
      {
        id: "nsclc-adjuvant-phase-after-neoadjuvant-io-translation",
        statement:
          "No randomised trial isolates whether adding a year of adjuvant checkpoint immunotherapy after surgery improves event-free survival beyond neoadjuvant chemo-immunotherapy alone; contrasting perioperative AEGEAN with neoadjuvant-only CheckMate 816 rests on cross-trial assumptions across stage mix and postoperative exposure.",
        situation: {
          cancer: "nsclc",
          phase: ["post-neoadjuvant"],
          lungStage: ["II", "IIIA", "IIIB"],
          driverAlteration: ["no-egfr-alk"],
          neoadjuvantImmunotherapy: ["given"],
        },
        outcome: { endpoint: "event-free-survival" },
        regimen: "adjuvant-checkpoint-continuation-vs-neoadjuvant-only",
        premises: [
          "nsclc-perioperative-durvalumab-efs",
          "nsclc-neoadjuvant-nivolumab-efs",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
        absencePremises: ["nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io"],
        assumptions: [
          {
            id: "aegean-isolates-adjuvant-contribution",
            kind: "modifier-independence",
            statement:
              "Using AEGEAN's whole-package perioperative event-free survival gain to argue for postoperative checkpoint continuation assumes the adjuvant phase contributes incremental benefit beyond neoadjuvant chemo-immunotherapy.",
            from: ["nsclc-perioperative-durvalumab-efs"],
            bridges: ["phase", "neoadjuvantImmunotherapy", "regimen"],
            carries: "direction-only",
            failsTo: "no-effect",
            untestedPer: "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
            defeater: {
              id: "nsclc-adjuvant-after-neoadj-io-no-rct",
              statement:
                "No randomised trial has isolated the incremental effect of the adjuvant immunotherapy phase after neoadjuvant chemo-immunotherapy in resected NSCLC.",
              basis: { claim: "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io" },
            },
          },
          {
            id: "checkmate816-captures-neoadjuvant-only-baseline",
            kind: "effect-homogeneity",
            statement:
              "Using CheckMate 816's neoadjuvant-only nivolumab benefit as the counterfactual comparator assumes resectable stage IB–IIIA and II–IIIB populations and PD-1/PD-L1 agents are comparable across trials.",
            from: ["nsclc-neoadjuvant-nivolumab-efs"],
            bridges: ["phase", "lungStage", "neoadjuvantImmunotherapy", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
          },
        ],
      },
      {
        id: "nsclc-osimertinib-without-adjuvant-chemo-translation",
        statement:
          "No randomised trial compares adjuvant osimertinib directly against adjuvant platinum chemotherapy in resected EGFR-mutated NSCLC; omitting chemotherapy on the strength of ADAURA assumes osimertinib alone achieves the same survival gain as sequential chemotherapy then osimertinib.",
        situation: {
          cancer: "nsclc",
          phase: ["adjuvant-after-primary-surgery"],
          lungStage: ["IB", "II", "IIIA"],
          stagingEdition: ["ajcc-7"],
          driverAlteration: ["egfr-sensitizing"],
          adjuvantChemotherapy: ["not-given"],
        },
        outcome: { endpoint: "overall-survival" },
        regimen: "adjuvant-osimertinib-alone-vs-adjuvant-platinum-chemotherapy",
        premises: [
          "nsclc-osimertinib-os-egfr",
          "nsclc-cisplatin-adjuvant-os",
          "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
        ],
        absencePremises: ["nsclc-no-rct-osimertinib-instead-of-chemotherapy"],
        assumptions: [
          {
            id: "adaura-os-holds-without-chemo",
            kind: "effect-homogeneity",
            statement:
              "Applying ADAURA's overall survival benefit to patients who omit adjuvant chemotherapy assumes the survival advantage is unchanged without prior platinum chemotherapy.",
            from: ["nsclc-osimertinib-os-egfr"],
            bridges: ["adjuvantChemotherapy", "regimen"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
            untestedPer: "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
            defeater: {
              id: "nsclc-osimertinib-vs-chemo-no-rct",
              statement:
                "ADAURA tested osimertinib versus placebo after clinician-chosen chemotherapy or observation and did not randomise osimertinib against chemotherapy.",
              basis: { claim: "nsclc-no-rct-osimertinib-instead-of-chemotherapy" },
            },
          },
          {
            id: "cisplatin-adjuvant-os-holds-in-egfr",
            kind: "effect-homogeneity",
            statement:
              "Using historical adjuvant cisplatin survival meta-analyses as the alternative benchmark assumes cisplatin's relative survival benefit is preserved in EGFR-mutated AJCC-7 stage IB–IIIA disease.",
            from: ["nsclc-cisplatin-adjuvant-os"],
            bridges: ["lungStage", "stagingEdition", "driverAlteration", "adjuvantChemotherapy", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
          },
        ],
      },
      {
        id: "nsclc-adjuvant-checkpoint-egfr-alk-translation",
        statement:
          "No randomised trial has tested adjuvant checkpoint immunotherapy as a dedicated strategy in resected EGFR-mutated or ALK-rearranged NSCLC; extrapolating IMpower010's disease-free survival benefit from EGFR/ALK-negative disease rests on an unverified assumption that oncogene-driven tumours respond similarly.",
        situation: {
          cancer: "nsclc",
          phase: ["adjuvant-after-primary-surgery"],
          lungStage: ["II", "IIIA"],
          stagingEdition: ["ajcc-7"],
          driverAlteration: ["egfr-sensitizing", "alk-rearranged"],
          adjuvantChemotherapy: ["given"],
          pdl1TumourCells: ["1-to-49", "50-or-more"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: ["atezolizumab"],
        premises: ["nsclc-atezolizumab-dfs-pdl1-1", "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk"],
        absencePremises: ["nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk"],
        assumptions: [
          {
            id: "impower010-transfers-to-egfr-alk",
            kind: "effect-homogeneity",
            statement:
              "Applying IMpower010's adjuvant atezolizumab disease-free survival benefit to EGFR-mutated or ALK-rearranged resected NSCLC assumes checkpoint blockade works equally well in oncogene-driven tumours.",
            from: ["nsclc-atezolizumab-dfs-pdl1-1"],
            bridges: ["driverAlteration"],
            carries: "direction-only",
            failsTo: "no-effect",
            untestedPer: "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk",
            defeater: {
              id: "nsclc-adjuvant-io-egfr-alk-untested",
              statement:
                "No randomised trial has established an adjuvant checkpoint inhibitor benefit in resected EGFR-mutated or ALK-rearranged NSCLC.",
              basis: { claim: "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk" },
            },
          },
        ],
      },
      {
        id: "nsclc-alectinib-dfs-to-os-surrogate-translation",
        statement:
          "Overall survival from ALINA remains immature; inferring a survival advantage for adjuvant alectinib over platinum chemotherapy in resected ALK-positive NSCLC relies on disease-free survival translating into overall survival despite active ALK inhibitors at relapse.",
        situation: {
          cancer: "nsclc",
          phase: ["adjuvant-after-primary-surgery"],
          lungStage: ["IB", "II", "IIIA"],
          stagingEdition: ["ajcc-7"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["alectinib"],
        premises: ["nsclc-alectinib-dfs-alk", "nsclc-no-reported-os-benefit-adjuvant-alectinib"],
        absencePremises: ["nsclc-no-reported-os-benefit-adjuvant-alectinib"],
        assumptions: [
          {
            id: "alina-dfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring an overall survival benefit for adjuvant alectinib assumes its disease-free survival gain over chemotherapy translates into longer survival despite effective ALK-directed salvage therapy at recurrence.",
            from: ["nsclc-alectinib-dfs-alk"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "nsclc-no-reported-os-benefit-adjuvant-alectinib",
            defeater: {
              id: "nsclc-alina-os-immature",
              statement: "Overall survival in ALINA was immature at primary reporting with no demonstrated survival benefit.",
              basis: { claim: "nsclc-no-reported-os-benefit-adjuvant-alectinib" },
            },
          },
        ],
      },
      {
        id: "nsclc-adjuvant-pembro-os-surrogate-translation",
        statement:
          "No mature overall survival benefit has been reported for adjuvant-only pembrolizumab after primary resection in NSCLC; inferring a survival gain from perioperative KEYNOTE-671 assumes postoperative pembrolizumab without neoadjuvant priming reproduces the perioperative survival effect.",
        situation: {
          cancer: "nsclc",
          phase: ["adjuvant-after-primary-surgery"],
          lungStage: ["II", "IIIA", "IIIB"],
          driverAlteration: ["no-egfr-alk"],
          adjuvantChemotherapy: ["given"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["pembrolizumab"],
        premises: ["nsclc-perioperative-pembrolizumab-os", "nsclc-no-reported-os-benefit-adjuvant-pembrolizumab"],
        absencePremises: ["nsclc-no-reported-os-benefit-adjuvant-pembrolizumab"],
        assumptions: [
          {
            id: "keynote671-transfers-to-adjuvant-only-pembro",
            kind: "exposure-equivalence",
            statement:
              "Applying perioperative KEYNOTE-671's overall survival benefit to adjuvant-only pembrolizumab after primary surgery assumes neoadjuvant immune priming with the primary tumour in situ is not required for the survival gain.",
            from: ["nsclc-perioperative-pembrolizumab-os"],
            bridges: ["phase", "adjuvantChemotherapy"],
            carries: "direction-only",
            failsTo: "no-effect",
            untestedPer: "nsclc-no-reported-os-benefit-adjuvant-pembrolizumab",
            defeater: {
              id: "nsclc-adjuvant-pembro-os-unreported",
              statement:
                "Adjuvant-only pembrolizumab (PEARLS/KEYNOTE-091) has not demonstrated an overall survival benefit in a published analysis.",
              basis: { claim: "nsclc-no-reported-os-benefit-adjuvant-pembrolizumab" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "nsclc-adaura-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {
          cancer: "nsclc",
          phase: ["adjuvant-after-primary-surgery"],
          lungStage: ["IB", "II", "IIIA"],
          stagingEdition: ["ajcc-7"],
          driverAlteration: ["egfr-sensitizing"],
        },
        premiseClaimId: "nsclc-osimertinib-os-egfr",
        outcome: { endpoint: "overall-survival" },
        intervention: ["osimertinib"],
        statement:
          "Applying ADAURA's overall survival benefit with adjuvant osimertinib to resected EGFR-mutated NSCLC patients with ECOG performance status 2 assumes the relative survival gain holds despite poorer postoperative fitness.",
        assumptionStatement:
          "The relative overall survival benefit of adjuvant osimertinib holds in patients with ECOG performance status 2, whom ADAURA excluded.",
        protocolExclusionStatement:
          "ADAURA restricted enrolment to patients with WHO performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02511106, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02511106",
            text: "World Health Organization Performance Status of 0 to 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "rectal-neoadjuvant": [
      {
        id: "rectal-dostarlimab-vs-crt-indirect",
        statement:
          "No randomised phase III trial compares neoadjuvant dostarlimab alone against chemoradiotherapy-based total neoadjuvant therapy in mismatch repair-deficient locally advanced rectal cancer; weighing single-arm clinical complete responses against PRODIGE-23 disease-free survival requires bridging study design, endpoint and clock.",
        situation: {
          cancer: "colorectal",
          primarySite: ["rectum"],
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          mismatchRepair: ["deficient"],
        },
        outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
        regimen: "dostarlimab-alone-vs-chemoradiotherapy-based-tnt",
        premises: ["rectal-dmmr-response", "rectal-prodige-dfs", "rectal-no-dostarlimab-vs-crt"],
        absencePremises: ["rectal-no-dostarlimab-vs-crt"],
        assumptions: [
          {
            id: "dostarlimab-ccr-stands-for-dfs",
            kind: "endpoint-equivalence",
            statement:
              "Comparing single-arm clinical complete response rates after dostarlimab against chemoradiotherapy-based disease-free survival assumes nonoperative complete responses remain durable over long-term randomised follow-up.",
            from: ["rectal-dmmr-response"],
            bridges: ["endpoint", "timeOrigin", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "rectal-no-dostarlimab-vs-crt",
            defeater: {
              id: "rectal-dostarlimab-vs-crt-no-rct",
              statement:
                "No randomised phase III trial has compared neoadjuvant dostarlimab alone against standard chemoradiotherapy in dMMR locally advanced rectal cancer.",
              basis: { claim: "rectal-no-dostarlimab-vs-crt" },
            },
          },
          {
            id: "prodige23-transfers-to-dmmr",
            kind: "effect-homogeneity",
            statement:
              "Using PRODIGE-23's mismatch-repair-unselected disease-free survival benchmark for dMMR rectal cancer assumes chemotherapy-based induction performs similarly in dMMR tumours despite lower chemotherapy sensitivity.",
            from: ["rectal-prodige-dfs"],
            bridges: ["mismatchRepair", "regimen"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "rectal-no-dostarlimab-vs-crt",
          },
        ],
      },
      {
        id: "rectal-rapido-vs-prodige23-indirect",
        statement:
          "No randomised trial compares the RAPIDO short-course radiotherapy sequence directly against PRODIGE-23 induction mFOLFIRINOX in locally advanced rectal cancer; weighing them requires bridging different MRI risk eligibility criteria and distinct primary endpoints.",
        situation: {
          cancer: "colorectal",
          primarySite: ["rectum"],
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          rectalRapidoRisk: ["high-on-mri"],
          rectalProdige23: ["eligible"],
          performanceStatus: ["0-1"],
          treatmentFitness: ["fit"],
        },
        outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
        regimen: "rapido-short-course-tnt-vs-prodige23-induction-tnt",
        premises: ["rectal-rapido-failure", "rectal-prodige-dfs", "rectal-no-rapido-vs-prodige"],
        absencePremises: ["rectal-no-rapido-vs-prodige"],
        assumptions: [
          {
            id: "rapido-drtf-to-dfs-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Weighing RAPIDO's disease-related treatment failure against PRODIGE-23's disease-free survival assumes the two composite endpoints and MRI-selected versus PRODIGE-23-eligible populations align.",
            from: ["rectal-rapido-failure"],
            bridges: ["rectalProdige23", "endpoint", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "rectal-no-rapido-vs-prodige",
            defeater: {
              id: "rectal-rapido-vs-prodige-no-rct",
              statement:
                "No randomised trial directly compares the RAPIDO short-course TNT sequence against the PRODIGE-23 induction mFOLFIRINOX sequence.",
              basis: { claim: "rectal-no-rapido-vs-prodige" },
            },
          },
          {
            id: "prodige23-mri-risk-bridge",
            kind: "effect-homogeneity",
            statement:
              "Applying PRODIGE-23's disease-free survival benefit to the RAPIDO MRI high-risk subgroup assumes induction mFOLFIRINOX maintains its relative effect in higher-risk pelvic anatomy.",
            from: ["rectal-prodige-dfs"],
            bridges: ["rectalRapidoRisk", "treatmentFitness", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "rectal-no-rapido-vs-prodige",
          },
        ],
      },
      envelopeTranslation({
        id: "rectal-prodige23-older-adults-envelope-translation",
        criterion: "age",
        premiseSituation: {
          cancer: "colorectal",
          primarySite: ["rectum"],
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          rectalProdige23: ["eligible"],
          performanceStatus: ["0-1"],
        },
        premiseClaimId: "rectal-prodige-os",
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["folfirinox"],
        comparator: ["capecitabine"],
        statement:
          "Applying PRODIGE-23's overall survival benefit with induction mFOLFIRINOX to older adults with locally advanced rectal cancer assumes triplet chemotherapy tolerability and survival gain extend beyond the trial's upper age limit.",
        assumptionStatement:
          "The relative overall survival benefit of induction mFOLFIRINOX holds in older adults aged 70 or older, including patients above PRODIGE-23's age 75 exclusion cap.",
        protocolExclusionStatement:
          "PRODIGE-23 restricted enrolment to patients aged 18 to 75 years.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01804790, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01804790",
            text: "Patient aged from 18 to 75 years",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
  },
});
