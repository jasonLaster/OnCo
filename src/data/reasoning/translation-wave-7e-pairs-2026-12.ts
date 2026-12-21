import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

export const translationWave7ePairs = defineTranslationWave({
  wave: "translation-wave-7e-pairs-2026-12",
  slices: {
    "pleural-mesothelioma": [
      // meso-dual-non vs meso-bevacizumab
      {
        id: "meso-dual-vs-maps-non-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus ipilimumab with bevacizumab, cisplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["bevacizumab", "cisplatin", "pemetrexed"],
        premises: ["meso-cm-non", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with non-epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup.",
            from: ["meso-cm-non", "meso-maps-os"],
            bridges: ["mesoBevacizumab", "comparator", "performanceStatus", "mesoHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAPS selected people eligible for bevacizumab and reported survival across histologies. Its average benefit could differ in this histology.",
              basis: {
                claim: "meso-maps-os"
              }
            }
          }
        ]
      },
      // meso-dual-non vs meso-atezo-non
      {
        id: "meso-dual-vs-beat-non-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus ipilimumab with atezolizumab, bevacizumab, carboplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
        premises: ["meso-cm-non", "meso-beat-non", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with non-epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup and carry over to the carboplatin backbone in BEAT-meso.",
            from: ["meso-cm-non", "meso-beat-non", "meso-maps-os"],
            bridges: ["mesoBevacizumab", "comparator", "intervention", "performanceStatus", "mesoHistology"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "BEAT-meso tested adding atezolizumab to treatment that already included bevacizumab. If bevacizumab works differently with carboplatin, MAPS cannot connect the controls.",
              basis: {
                claim: "meso-beat-non"
              }
            }
          }
        ]
      },
      // meso-dual-epi vs meso-bevacizumab
      {
        id: "meso-dual-vs-maps-epi-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus ipilimumab with bevacizumab, cisplatin and pemetrexed for epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["bevacizumab", "cisplatin", "pemetrexed"],
        premises: ["meso-cm-os", "meso-maps-os", "meso-cm-histology"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup, as must the overall immunotherapy effect.",
            from: ["meso-cm-os", "meso-maps-os", "meso-cm-histology"],
            bridges: ["mesoHistology", "mesoBevacizumab", "comparator", "performanceStatus", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CheckMate showed a larger survival benefit in non-epithelioid disease, so the overall effect could overstate the benefit here.",
              basis: {
                claim: "meso-cm-histology"
              }
            }
          }
        ]
      },
      // meso-pembro-non vs meso-bevacizumab
      {
        id: "meso-pembro-vs-maps-non-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with bevacizumab, cisplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["pembrolizumab", "pemetrexed", {"kind": "strategy", "id": "cisplatin-or-carboplatin"}],
        comparator: ["bevacizumab", "cisplatin", "pemetrexed"],
        premises: ["meso-kn-non", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with non-epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup.",
            from: ["meso-kn-non", "meso-maps-os"],
            bridges: ["mesoBevacizumab", "comparator", "performanceStatus", "mesoHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAPS selected people eligible for bevacizumab and reported survival across histologies. Its average benefit could differ in this histology.",
              basis: {
                claim: "meso-maps-os"
              }
            }
          }
        ]
      },
      // meso-pembro-non vs meso-atezo-non
      {
        id: "meso-pembro-vs-beat-non-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with atezolizumab, bevacizumab, carboplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["pembrolizumab", "pemetrexed", {"kind": "strategy", "id": "cisplatin-or-carboplatin"}],
        comparator: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
        premises: ["meso-kn-non", "meso-beat-non", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with non-epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup and carry over to the carboplatin backbone in BEAT-meso.",
            from: ["meso-kn-non", "meso-beat-non", "meso-maps-os"],
            bridges: ["mesoBevacizumab", "comparator", "intervention", "performanceStatus", "mesoHistology"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "BEAT-meso tested adding atezolizumab to treatment that already included bevacizumab. If bevacizumab works differently with carboplatin, MAPS cannot connect the controls.",
              basis: {
                claim: "meso-beat-non"
              }
            }
          }
        ]
      },
      // meso-pembro-epi vs meso-bevacizumab
      {
        id: "meso-pembro-vs-maps-epi-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with bevacizumab, cisplatin and pemetrexed for epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["pembrolizumab", "pemetrexed", {"kind": "strategy", "id": "cisplatin-or-carboplatin"}],
        comparator: ["bevacizumab", "cisplatin", "pemetrexed"],
        premises: ["meso-kn-os", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For fit people with epithelioid disease who can take bevacizumab, cisplatin and carboplatin must give comparable reference outcomes with pemetrexed. The MAPS effect must hold in this subgroup, as must the overall immunotherapy effect.",
            from: ["meso-kn-os", "meso-maps-os"],
            bridges: ["mesoHistology", "mesoBevacizumab", "comparator", "performanceStatus", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAPS selected people eligible for bevacizumab and reported survival across histologies. Its average benefit could differ in this histology.",
              basis: {
                claim: "meso-maps-os"
              }
            }
          }
        ]
      },
      // meso-cisplatin-pemetrexed vs meso-atezo-non
      {
        id: "meso-cis-vs-beat-non-indirect",
        statement: "No randomised trial in this evidence compares cisplatin and pemetrexed with atezolizumab, bevacizumab, carboplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
          mesoBevacizumab: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["cisplatin", "pemetrexed"],
        comparator: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
        premises: ["meso-vog-os", "meso-beat-non", "meso-maps-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The survival benefit of adding bevacizumab to the older cisplatin doublet must apply to fit people with non-epithelioid disease across treatment eras. Replacing cisplatin with carboplatin must leave survival on the bevacizumab regimen unchanged.",
            from: ["meso-vog-os", "meso-beat-non", "meso-maps-os"],
            bridges: ["performanceStatus", "mesoHistology", "mesoBevacizumab", "comparator", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "BEAT-meso used carboplatin in both arms. A difference between platinum drugs could change the comparison with a cisplatin regimen.",
              basis: {
                claim: "meso-beat-non"
              }
            }
          }
        ]
      },
      // meso-bevacizumab vs meso-atezo-non
      {
        id: "meso-maps-vs-beat-non-indirect",
        statement: "No randomised trial in this evidence compares bevacizumab, cisplatin and pemetrexed with atezolizumab, bevacizumab, carboplatin and pemetrexed for non-epithelioid mesothelioma. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoBevacizumab: ["eligible"],
          mesoHistology: ["non-epithelioid"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["bevacizumab", "cisplatin", "pemetrexed"],
        comparator: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
        premises: ["meso-maps-os", "meso-beat-non"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The MAPS regimen must perform similarly in fit people with non-epithelioid disease eligible for bevacizumab. Replacing cisplatin with carboplatin must leave survival on the bevacizumab regimen unchanged.",
            from: ["meso-maps-os", "meso-beat-non"],
            bridges: ["performanceStatus", "mesoHistology", "comparator", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "BEAT-meso used carboplatin in both arms. A difference between platinum drugs could change the comparison with a cisplatin regimen.",
              basis: {
                claim: "meso-beat-non"
              }
            }
          }
        ]
      },
    ],
    "metastatic-nsclc": [
      // mnsclc-pembrolizumab vs mnsclc-227-positive
      {
        id: "mnsclc-pembrolizumab-vs-227-positive-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab alone with nivolumab and ipilimumab for tumours with high PD-L1 levels. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          pdl1TumourCells: ["50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["mnsclc-keynote-024-os", "mnsclc-checkmate-227-positive"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with high PD-L1.",
            from: ["mnsclc-keynote-024-os", "mnsclc-checkmate-227-positive"],
            bridges: ["comparator", "pdl1TumourCells", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The positive group also includes people with lower PD-L1 expression. Their benefit could differ from that in the high group.",
              basis: {
                claim: "mnsclc-checkmate-227-positive"
              }
            }
          }
        ]
      },
      // mnsclc-pembrolizumab vs mnsclc-9la
      {
        id: "mnsclc-pembrolizumab-vs-9la-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab alone with nivolumab and ipilimumab plus a short course of chemotherapy for tumours with high PD-L1 levels. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          pdl1TumourCells: ["50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab"],
        comparator: ["carboplatin", "cisplatin", "ipilimumab", "nivolumab", "paclitaxel", "pemetrexed"],
        premises: ["mnsclc-keynote-024-os", "mnsclc-checkmate-9la-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with high PD-L1.",
            from: ["mnsclc-keynote-024-os", "mnsclc-checkmate-9la-os"],
            bridges: ["comparator", "pdl1TumourCells", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The short chemotherapy course was tested against longer chemotherapy, so differences in chemotherapy exposure could change the apparent benefit.",
              basis: {
                claim: "mnsclc-checkmate-9la-os"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-189 vs mnsclc-227-positive
      {
        id: "mnsclc-keynote-189-vs-227-positive-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with nivolumab and ipilimumab for non-squamous disease with positive PD-L1 staining. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
          pdl1TumourCells: ["1-to-49", "50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "cisplatin", "pembrolizumab", "pemetrexed"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["mnsclc-keynote-189-os", "mnsclc-checkmate-227-positive"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with non-squamous disease with positive PD-L1 staining even if the mix of PD-L1 levels differed within that histology.",
            from: ["mnsclc-keynote-189-os", "mnsclc-checkmate-227-positive"],
            bridges: ["pdl1TumourCells", "comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The dual immunotherapy result groups people by PD-L1. A different effect in non-squamous disease could change the ranking.",
              basis: {
                claim: "mnsclc-checkmate-227-positive"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-189 vs mnsclc-227-negative
      {
        id: "mnsclc-keynote-189-vs-227-negative-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with nivolumab and ipilimumab for non-squamous disease with negative PD-L1 staining. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
          pdl1TumourCells: ["below-1"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "cisplatin", "pembrolizumab", "pemetrexed"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["mnsclc-keynote-189-os", "mnsclc-checkmate-227-negative"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with non-squamous disease with negative PD-L1 staining even if the mix of PD-L1 levels differed within that histology.",
            from: ["mnsclc-keynote-189-os", "mnsclc-checkmate-227-negative"],
            bridges: ["pdl1TumourCells", "comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The dual immunotherapy result groups people by PD-L1. A different effect in non-squamous disease could change the ranking.",
              basis: {
                claim: "mnsclc-checkmate-227-negative"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-189 vs mnsclc-9la
      {
        id: "mnsclc-keynote-189-vs-9la-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus platinum and pemetrexed with nivolumab and ipilimumab plus a short course of chemotherapy for non-squamous disease. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "cisplatin", "pembrolizumab", "pemetrexed"],
        comparator: ["carboplatin", "cisplatin", "ipilimumab", "nivolumab", "paclitaxel", "pemetrexed"],
        premises: ["mnsclc-keynote-189-os", "mnsclc-checkmate-9la-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with non-squamous disease.",
            from: ["mnsclc-keynote-189-os", "mnsclc-checkmate-9la-os"],
            bridges: ["comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The short chemotherapy course was tested against longer chemotherapy, so differences in chemotherapy exposure could change the apparent benefit.",
              basis: {
                claim: "mnsclc-checkmate-9la-os"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-407 vs mnsclc-227-positive
      {
        id: "mnsclc-keynote-407-vs-227-positive-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus carboplatin and a taxane with nivolumab and ipilimumab for squamous disease with positive PD-L1 staining. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["squamous"],
          pdl1TumourCells: ["1-to-49", "50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "nab-paclitaxel", "paclitaxel", "pembrolizumab"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["mnsclc-keynote-407-os", "mnsclc-checkmate-227-positive"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with squamous disease with positive PD-L1 staining even if the mix of PD-L1 levels differed within that histology.",
            from: ["mnsclc-keynote-407-os", "mnsclc-checkmate-227-positive"],
            bridges: ["pdl1TumourCells", "comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The dual immunotherapy result groups people by PD-L1. A different effect in squamous disease could change the ranking.",
              basis: {
                claim: "mnsclc-checkmate-227-positive"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-407 vs mnsclc-227-negative
      {
        id: "mnsclc-keynote-407-vs-227-negative-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus carboplatin and a taxane with nivolumab and ipilimumab for squamous disease with negative PD-L1 staining. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["squamous"],
          pdl1TumourCells: ["below-1"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "nab-paclitaxel", "paclitaxel", "pembrolizumab"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["mnsclc-keynote-407-os", "mnsclc-checkmate-227-negative"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with squamous disease with negative PD-L1 staining even if the mix of PD-L1 levels differed within that histology.",
            from: ["mnsclc-keynote-407-os", "mnsclc-checkmate-227-negative"],
            bridges: ["pdl1TumourCells", "comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The dual immunotherapy result groups people by PD-L1. A different effect in squamous disease could change the ranking.",
              basis: {
                claim: "mnsclc-checkmate-227-negative"
              }
            }
          }
        ]
      },
      // mnsclc-keynote-407 vs mnsclc-9la
      {
        id: "mnsclc-keynote-407-vs-9la-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus carboplatin and a taxane with nivolumab and ipilimumab plus a short course of chemotherapy for squamous disease. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["squamous"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["carboplatin", "nab-paclitaxel", "paclitaxel", "pembrolizumab"],
        comparator: ["carboplatin", "cisplatin", "ipilimumab", "nivolumab", "paclitaxel", "pemetrexed"],
        premises: ["mnsclc-keynote-407-os", "mnsclc-checkmate-9la-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with squamous disease.",
            from: ["mnsclc-keynote-407-os", "mnsclc-checkmate-9la-os"],
            bridges: ["comparator", "nsclcHistology", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The short chemotherapy course was tested against longer chemotherapy, so differences in chemotherapy exposure could change the apparent benefit.",
              basis: {
                claim: "mnsclc-checkmate-9la-os"
              }
            }
          }
        ]
      },
      // mnsclc-227-positive vs mnsclc-9la
      {
        id: "mnsclc-227-positive-vs-9la-indirect",
        statement: "No randomised trial in this evidence compares nivolumab and ipilimumab alone with nivolumab and ipilimumab plus a short course of chemotherapy for tumours that test positive for PD-L1. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          pdl1TumourCells: ["1-to-49", "50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["carboplatin", "cisplatin", "ipilimumab", "nivolumab", "paclitaxel", "pemetrexed"],
        premises: ["mnsclc-checkmate-227-positive", "mnsclc-checkmate-9la-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with positive PD-L1 staining.",
            from: ["mnsclc-checkmate-227-positive", "mnsclc-checkmate-9la-os"],
            bridges: ["comparator", "pdl1TumourCells", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The short chemotherapy course was tested against longer chemotherapy, so differences in chemotherapy exposure could change the apparent benefit.",
              basis: {
                claim: "mnsclc-checkmate-9la-os"
              }
            }
          }
        ]
      },
      // mnsclc-227-negative vs mnsclc-9la
      {
        id: "mnsclc-227-negative-vs-9la-indirect",
        statement: "No randomised trial in this evidence compares nivolumab and ipilimumab alone with nivolumab and ipilimumab plus a short course of chemotherapy for tumours that test negative for PD-L1. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          pdl1TumourCells: ["below-1"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["carboplatin", "cisplatin", "ipilimumab", "nivolumab", "paclitaxel", "pemetrexed"],
        premises: ["mnsclc-checkmate-227-negative", "mnsclc-checkmate-9la-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must provide a comparable survival reference across the trials despite differences in drug choice and follow-up. Both effects must apply to people with negative PD-L1 staining.",
            from: ["mnsclc-checkmate-227-negative", "mnsclc-checkmate-9la-os"],
            bridges: ["comparator", "pdl1TumourCells", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The short chemotherapy course was tested against longer chemotherapy, so differences in chemotherapy exposure could change the apparent benefit.",
              basis: {
                claim: "mnsclc-checkmate-9la-os"
              }
            }
          }
        ]
      },
    ],
    "rectal-neoadjuvant": [
      // rectal-induction vs rectal-opra-induction
      {
        id: "rectal-prodige-vs-opra-induction-indirect",
        statement: "No randomised trial in this evidence compares mFOLFIRINOX with FOLFOX or CAPOX as the first step before chemoradiotherapy. The separate trials cannot show which approach gives people more time alive without the cancer coming back.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          primarySite: ["rectum"],
          rectalProdige23: ["eligible"],
          performanceStatus: ["0-1"]
        },
        outcome: {
          endpoint: "disease-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["folfirinox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        comparator: ["capox", "folfox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        premises: ["rectal-prodige-dfs", "rectal-opra-dfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Comparing disease-free survival at the same follow-up requires similar baseline risk in fit candidates for intensive treatment and comparable surveillance after chemoradiotherapy.",
            from: ["rectal-prodige-dfs", "rectal-opra-dfs"],
            bridges: ["intervention", "comparator", "rectalProdige23", "performanceStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PRODIGE planned postoperative chemotherapy in both groups. Differences in treatment after chemoradiotherapy could explain a difference attributed to induction.",
              basis: {
                claim: "rectal-prodige-dfs"
              }
            }
          }
        ]
      },
      // rectal-induction vs rectal-selective
      {
        id: "rectal-prodige-vs-prospect-indirect",
        statement: "No randomised trial in this evidence compares mFOLFIRINOX followed by chemoradiotherapy with FOLFOX followed by chemoradiotherapy only if needed. The separate trials cannot show which approach gives people more time alive without the cancer coming back.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          primarySite: ["rectum"],
          rectalProdige23: ["eligible"],
          performanceStatus: ["0-1"],
          rectalProspect: ["eligible"]
        },
        outcome: {
          endpoint: "disease-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["folfirinox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        comparator: ["folfox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        premises: ["rectal-prodige-dfs", "rectal-prospect-dfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Routine chemoradiotherapy must be a comparable reference across trials, including postoperative treatment, and both effects must hold in fit people eligible for both strategies.",
            from: ["rectal-prodige-dfs", "rectal-prospect-dfs"],
            bridges: ["rectalProspect", "intervention", "comparator", "rectalProdige23", "performanceStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PROSPECT selected candidates for sphincter-sparing surgery. Their recurrence risk could differ from that of the full induction trial population.",
              basis: {
                claim: "rectal-prospect-dfs"
              }
            }
          }
        ]
      },
      // rectal-opra-induction vs rectal-selective
      {
        id: "rectal-opra-induction-vs-prospect-indirect",
        statement: "No randomised trial in this evidence compares planned chemoradiotherapy after FOLFOX or CAPOX with selective chemoradiotherapy after FOLFOX. The separate trials cannot show which approach gives people more time alive without the cancer coming back.",
        situation: {
          cancer: "colorectal",
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
          primarySite: ["rectum"],
          rectalProspect: ["eligible"],
          performanceStatus: ["0-1", "2"]
        },
        outcome: {
          endpoint: "disease-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["capox", "folfox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        comparator: ["folfox", {"kind": "radiotherapy", "id": "pelvic-radiotherapy"}],
        premises: ["rectal-opra-dfs", "rectal-prospect-dfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Comparing disease-free survival at the same follow-up requires similar surgical eligibility, recurrence risk and handling of patients who never start treatment.",
            from: ["rectal-opra-dfs", "rectal-prospect-dfs"],
            bridges: ["rectalProspect", "performanceStatus", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PROSPECT reported rates among people who started treatment. Excluding those who never started could make outcomes appear better than in the OPRA induction group.",
              basis: {
                claim: "rectal-prospect-dfs"
              }
            }
          }
        ]
      },
    ],
    "penile-cancer": [
      // pscc-orpheus vs pscc-pericles
      {
        id: "pscc-orpheus-vs-pericles-indirect",
        statement: "No randomised trial in this evidence compares retifanlimab with atezolizumab given with or without radiotherapy after platinum treatment. The separate trials cannot show which approach is more likely to shrink the cancer.",
        situation: {
          cancer: "penile",
          penileHistology: ["squamous"],
          penileSetting: ["unresectable", "metastatic"],
          penilePrior: ["platinum"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["retifanlimab"],
        comparator: ["atezolizumab", {"kind": "strategy", "id": "selective-radiotherapy"}],
        premises: ["pscc-orpheus-response", "pscc-pericles-response"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "For people previously treated with platinum, both cohorts must represent similar prior treatment histories and count partial and complete responses on the same basis.",
            from: ["pscc-orpheus-response", "pscc-pericles-response"],
            bridges: ["penilePrior"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PERICLES counted responses among those assessed. Missing assessments or selective radiotherapy could change the apparent chance of response.",
              basis: {
                claim: "pscc-pericles-response"
              }
            }
          }
        ]
      },
    ],
    "adrenocortical-carcinoma": [
      // acc-cabozantinib vs acc-gemcitabine-fluoropyrimidine
      {
        id: "acc-cabo-vs-gem-cap-indirect",
        statement: "No randomised trial in this evidence compares cabozantinib with gemcitabine and capecitabine plus continued mitotane. The separate trials cannot show which approach is more likely to leave people alive without their cancer getting worse at four months.",
        situation: {
          cancer: "adrenocortical",
          accSetting: ["previously-treated"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["cabozantinib"],
        comparator: ["capecitabine", "gemcitabine", "mitotane"],
        premises: ["acc-cabo-pfs-4m", "acc-sperone-nonprogression-4m", "acc-no-salvage-comparison"],
        absencePremises: ["acc-no-salvage-comparison"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The cabozantinib result must apply after mitotane and chemotherapy. Both studies must count deaths and progression alike at the same landmark, and the combined chemotherapy result must apply to capecitabine.",
            from: ["acc-cabo-pfs-4m", "acc-sperone-nonprogression-4m"],
            bridges: ["accSetting"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The chemotherapy trial allowed fluorouracil or capecitabine. Its pooled result could obscure a different outcome with capecitabine.",
              basis: {
                claim: "acc-sperone-nonprogression-4m"
              }
            }
          }
        ]
      },
      // acc-pembrolizumab vs acc-avelumab
      {
        id: "acc-pembro-vs-avel-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with avelumab after platinum chemotherapy. The separate trials cannot show which approach is more likely to shrink the cancer.",
        situation: {
          cancer: "adrenocortical",
          accSetting: ["previously-treated"],
          accPriorPlatinum: ["given"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["avelumab"],
        premises: ["acc-pembro-orr", "acc-avel-orr", "acc-no-salvage-comparison"],
        absencePremises: ["acc-no-salvage-comparison"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both cohorts must reflect similar disease after platinum and count tumour shrinkage at comparable times using the same response criteria.",
            from: ["acc-pembro-orr", "acc-avel-orr"],
            bridges: ["accPriorPlatinum"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The avelumab group had received platinum. A different mix of previous treatments in the pembrolizumab group could affect the chance of shrinkage.",
              basis: {
                claim: "acc-avel-orr"
              }
            }
          }
        ]
      },
    ],
    "nsclc-resected": [
      // nsclc-nivolumab vs nsclc-pembrolizumab
      {
        id: "nsclc-preop-nivo-vs-periop-pembro-indirect",
        statement: "No randomised trial in this evidence compares a course of nivolumab and chemotherapy given only before surgery with a pembrolizumab course that continues after surgery. The separate trials cannot show which approach helps people live longer.",
        situation: {
          cancer: "nsclc",
          phase: ["neoadjuvant"],
          driverAlteration: ["no-egfr-alk"],
          lungStage: ["II", "IIIA"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["nivolumab"],
        comparator: ["pembrolizumab"],
        premises: ["nsclc-neoadjuvant-nivolumab-os", "nsclc-perioperative-pembrolizumab-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The chemotherapy controls and later care must be comparable, and both survival effects must hold in the stages shared by the trials.",
            from: ["nsclc-neoadjuvant-nivolumab-os", "nsclc-perioperative-pembrolizumab-os"],
            bridges: ["lungStage", "comparator", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pembrolizumab course included treatment after surgery. A benefit from that phase could be mistaken for a difference between the drugs.",
              basis: {
                claim: "nsclc-perioperative-pembrolizumab-os"
              }
            }
          }
        ]
      },
      // nsclc-pembrolizumab vs nsclc-durvalumab
      {
        id: "nsclc-periop-pembro-vs-durva-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with durvalumab when each is given before and after surgery. The separate trials cannot show which approach gives people more time alive without the cancer growing or coming back.",
        situation: {
          cancer: "nsclc",
          phase: ["neoadjuvant"],
          driverAlteration: ["no-egfr-alk"],
          lungStage: ["II", "IIIA", "IIIB"]
        },
        outcome: {
          endpoint: "event-free-survival"
        },
        intervention: ["pembrolizumab"],
        comparator: ["durvalumab"],
        premises: ["nsclc-perioperative-pembrolizumab-efs", "nsclc-perioperative-durvalumab-efs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both trials must use comparable chemotherapy controls, count events around surgery alike and capture similar periods of risk.",
            from: ["nsclc-perioperative-pembrolizumab-efs", "nsclc-perioperative-durvalumab-efs"],
            bridges: ["comparator", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The durvalumab result comes from an interim analysis. Later recurrences could change the comparison with longer pembrolizumab follow-up.",
              basis: {
                claim: "nsclc-perioperative-durvalumab-efs"
              }
            }
          }
        ]
      },
    ],
    "urothelial-treatment": [
      // uro-adjuvant-nivolumab vs uro-adjuvant-pembrolizumab
      {
        id: "uro-adjuvant-nivo-vs-pembro-indirect",
        statement: "No randomised trial in this evidence compares nivolumab with pembrolizumab after surgery for high-risk urothelial cancer. The separate trials cannot show which approach gives people more time alive without the cancer coming back.",
        situation: {
          cancer: "urothelial",
          phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"]
        },
        outcome: {
          endpoint: "disease-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["nivolumab"],
        comparator: ["pembrolizumab"],
        premises: ["uro-cm274-dfs", "uro-ambassador-dfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Placebo and observation must represent similar care, with comparable recurrence risk and schedules for detecting recurrence after surgery.",
            from: ["uro-cm274-dfs", "uro-ambassador-dfs"],
            bridges: ["comparator", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "AMBASSADOR used observation. If surveillance differed from the placebo trial, recurrence could be detected earlier in one study.",
              basis: {
                claim: "uro-ambassador-dfs"
              }
            }
          }
        ]
      },
    ],
    "ovarian-maintenance": [
      // ovarian-olaparib vs ovarian-rucaparib
      {
        id: "ovarian-olaparib-vs-rucaparib-indirect",
        statement: "No randomised trial in this evidence compares olaparib with rucaparib as maintenance after initial chemotherapy for BRCA-mutated ovarian cancer. The separate trials cannot show which approach gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "ovarian",
          clinicalStage: ["III", "IV"],
          platinumResponse: ["complete-or-partial"],
          firstLineBevacizumab: ["not-given"],
          ovarianGrade: ["high-grade"],
          tumourBrca: ["mutated"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["olaparib"],
        comparator: ["rucaparib"],
        premises: ["ovarian-solo-pfs", "ovarian-athena-mono-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The placebo comparisons must start at a similar point after platinum response, and the overall rucaparib effect must apply to BRCA-mutated disease without prior bevacizumab.",
            from: ["ovarian-solo-pfs", "ovarian-athena-mono-pfs"],
            bridges: ["tumourBrca", "comparator", "firstLineBevacizumab", "timeOrigin", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ATHENA-MONO reported the result across all randomised patients. The benefit in people with a BRCA mutation could differ from that average.",
              basis: {
                claim: "ovarian-athena-mono-pfs"
              }
            }
          }
        ]
      },
    ],
    "soft-tissue-sarcoma": [
      // sts-pazopanib vs sts-trabectedin
      {
        id: "sts-pazopanib-vs-trabectedin-indirect",
        statement: "No randomised trial in this evidence compares pazopanib with trabectedin after chemotherapy for metastatic leiomyosarcoma. The separate trials cannot show which approach gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "sarcoma",
          stsHistology: ["leiomyosarcoma"],
          stsSetting: ["advanced-after-anthracycline-and-another"],
          stsAngiogenesisInhibitor: ["naive"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["pazopanib"],
        comparator: ["trabectedin"],
        premises: ["sts-palette-pfs", "sts-trab-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both effects must hold for leiomyosarcoma after an anthracycline and another treatment in people new to angiogenesis inhibitors. Comparing the effects also assumes similar progression under dacarbazine and placebo.",
            from: ["sts-palette-pfs", "sts-trab-pfs"],
            bridges: ["stsHistology", "stsSetting", "comparator", "stsAngiogenesisInhibitor", "intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Trabectedin was tested against active dacarbazine. If dacarbazine delays progression, that comparison could understate the benefit relative to a placebo control.",
              basis: {
                claim: "sts-trab-pfs"
              }
            }
          }
        ]
      },
    ],
  }
});
