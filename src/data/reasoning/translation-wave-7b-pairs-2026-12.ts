import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// The breast cancer comparisons with trastuzumab deruxtecan apply only before
// metastatic chemotherapy, even where the census matches the same drug later.
export const translationWave7bPairs = defineTranslationWave({
  wave: "translation-wave-7b-pairs-2026-12",
  slices: {
    "metastatic-hrpos": [
      // mhrpos-alpelisib-after-ribociclib vs mhrpos-postmonarch-after-ribociclib
      // mhrpos-alpelisib-after-ribociclib vs mhrpos-postmonarch-after-abemaciclib
      // mhrpos-alpelisib-after-ribociclib vs mhrpos-postmonarch-after-palbociclib
      // mhrpos-postmonarch-after-ribociclib vs mhrpos-alpelisib-after-abemaciclib
      // mhrpos-postmonarch-after-ribociclib vs mhrpos-alpelisib-after-palbociclib
      // mhrpos-alpelisib-after-abemaciclib vs mhrpos-postmonarch-after-abemaciclib
      // mhrpos-alpelisib-after-abemaciclib vs mhrpos-postmonarch-after-palbociclib
      // mhrpos-postmonarch-after-abemaciclib vs mhrpos-alpelisib-after-palbociclib
      // mhrpos-alpelisib-after-palbociclib vs mhrpos-postmonarch-after-palbociclib
      {
        id: "mhrpos-alpelisib-vs-postmonarch-indirect",
        statement: "No randomised trial in this evidence compares alpelisib plus fulvestrant with abemaciclib plus fulvestrant after a CDK4/6 inhibitor. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          pi3kAktPten: ["pik3ca-mutated"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["alpelisib", "fulvestrant"],
        comparator: ["abemaciclib", "fulvestrant"],
        premises: ["mhrpos-alpelisib-pfs", "mhrpos-switch-pfs"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Using fulvestrant as the reference assumes the effect in PIK3CA-mutated disease persists after the previous CDK4/6 inhibitor and that the postMONARCH effect holds in this mutation group.",
            from: ["mhrpos-alpelisib-pfs", "mhrpos-switch-pfs"],
            bridges: ["intervention", "comparator", "pi3kAktPten"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "SOLAR-1 reports the mutation group after endocrine therapy without isolating people whose cancer progressed on the same prior CDK4/6 inhibitor.",
              basis: {
                claim: "mhrpos-alpelisib-pfs"
              }
            }
          }
        ]
      },
      // mhrpos-elacestrant-after-ribociclib vs mhrpos-tdxd-low
      // mhrpos-elacestrant-after-abemaciclib vs mhrpos-tdxd-low
      // mhrpos-elacestrant-after-palbociclib vs mhrpos-tdxd-low
      {
        id: "mhrpos-elacestrant-vs-tdxd-low-indirect",
        statement: "No randomised trial in this evidence compares elacestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-low breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          esr1Mutation: ["mutated"],
          her2LowStatus: ["her2-low"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["elacestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-elacestrant-pfs", "mhrpos-tdxd-low-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For ESR1-mutated disease after CDK4/6 inhibition with HER2-low expression, comparison requires knowing how endocrine monotherapy would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-elacestrant-pfs", "mhrpos-tdxd-low-before-chemo"],
            bridges: ["intervention", "comparator", "esr1Mutation", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "EMERALD selected for prior CDK4/6 treatment. Its mutation subgroup does not isolate the same HER2 category as the chemotherapy comparison.",
              basis: {
                claim: "mhrpos-elacestrant-pfs"
              }
            }
          }
        ]
      },
      // mhrpos-elacestrant-after-ribociclib vs mhrpos-tdxd-ultralow
      // mhrpos-elacestrant-after-abemaciclib vs mhrpos-tdxd-ultralow
      // mhrpos-elacestrant-after-palbociclib vs mhrpos-tdxd-ultralow
      {
        id: "mhrpos-elacestrant-vs-tdxd-ultralow-indirect",
        statement: "No randomised trial in this evidence compares elacestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-ultralow breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          esr1Mutation: ["mutated"],
          her2LowStatus: ["her2-ultralow"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["elacestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-elacestrant-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For ESR1-mutated disease after CDK4/6 inhibition with HER2-ultralow expression, comparison requires knowing how endocrine monotherapy would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-elacestrant-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
            bridges: ["intervention", "comparator", "esr1Mutation", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The exploratory ultralow result remains uncertain even against chemotherapy. It cannot establish a benefit over elacestrant in ESR1-mutated disease after CDK4/6 inhibition.",
              basis: {
                claim: "mhrpos-tdxd-ultralow-before-chemo"
              }
            }
          }
        ]
      },
      // mhrpos-capivasertib-after-ribociclib vs mhrpos-tdxd-low
      // mhrpos-capivasertib-after-abemaciclib vs mhrpos-tdxd-low
      // mhrpos-capivasertib-after-palbociclib vs mhrpos-tdxd-low
      {
        id: "mhrpos-capivasertib-vs-tdxd-low-indirect",
        statement: "No randomised trial in this evidence compares capivasertib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-low breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"],
          her2LowStatus: ["her2-low"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-capivasertib-pfs", "mhrpos-tdxd-low-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For pathway-altered disease after an aromatase inhibitor with HER2-low expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-capivasertib-pfs", "mhrpos-tdxd-low-before-chemo"],
            bridges: ["intervention", "comparator", "pi3kAktPten", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CAPItello-291 groups several pathway alterations together. Their mix may differ in the group selected for HER2 expression.",
              basis: {
                claim: "mhrpos-capivasertib-pfs"
              }
            }
          }
        ]
      },
      // mhrpos-capivasertib-after-ribociclib vs mhrpos-tdxd-ultralow
      // mhrpos-capivasertib-after-abemaciclib vs mhrpos-tdxd-ultralow
      // mhrpos-capivasertib-after-palbociclib vs mhrpos-tdxd-ultralow
      {
        id: "mhrpos-capivasertib-vs-tdxd-ultralow-indirect",
        statement: "No randomised trial in this evidence compares capivasertib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-ultralow breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"],
          her2LowStatus: ["her2-ultralow"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-capivasertib-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For pathway-altered disease after an aromatase inhibitor with HER2-ultralow expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-capivasertib-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
            bridges: ["intervention", "comparator", "pi3kAktPten", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The exploratory ultralow result remains uncertain even against chemotherapy. It cannot establish a benefit over capivasertib plus fulvestrant in pathway-altered disease after an aromatase inhibitor.",
              basis: {
                claim: "mhrpos-tdxd-ultralow-before-chemo"
              }
            }
          }
        ]
      },
      // mhrpos-alpelisib-after-ribociclib vs mhrpos-tdxd-low
      // mhrpos-alpelisib-after-abemaciclib vs mhrpos-tdxd-low
      // mhrpos-alpelisib-after-palbociclib vs mhrpos-tdxd-low
      {
        id: "mhrpos-alpelisib-vs-tdxd-low-indirect",
        statement: "No randomised trial in this evidence compares alpelisib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-low breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          pi3kAktPten: ["pik3ca-mutated"],
          her2LowStatus: ["her2-low"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["alpelisib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-alpelisib-pfs", "mhrpos-tdxd-low-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For PIK3CA-mutated disease after endocrine therapy with HER2-low expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-alpelisib-pfs", "mhrpos-tdxd-low-before-chemo"],
            bridges: ["intervention", "comparator", "pi3kAktPten", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The SOLAR-1 mutation result does not isolate the HER2 expression group eligible for the antibody treatment.",
              basis: {
                claim: "mhrpos-alpelisib-pfs"
              }
            }
          }
        ]
      },
      // mhrpos-alpelisib-after-ribociclib vs mhrpos-tdxd-ultralow
      // mhrpos-alpelisib-after-abemaciclib vs mhrpos-tdxd-ultralow
      // mhrpos-alpelisib-after-palbociclib vs mhrpos-tdxd-ultralow
      {
        id: "mhrpos-alpelisib-vs-tdxd-ultralow-indirect",
        statement: "No randomised trial in this evidence compares alpelisib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-ultralow breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          pi3kAktPten: ["pik3ca-mutated"],
          her2LowStatus: ["her2-ultralow"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["alpelisib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-alpelisib-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For PIK3CA-mutated disease after endocrine therapy with HER2-ultralow expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-alpelisib-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
            bridges: ["intervention", "comparator", "pi3kAktPten", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The exploratory ultralow result remains uncertain even against chemotherapy. It cannot establish a benefit over alpelisib plus fulvestrant in PIK3CA-mutated disease after endocrine therapy.",
              basis: {
                claim: "mhrpos-tdxd-ultralow-before-chemo"
              }
            }
          }
        ]
      },
      // mhrpos-postmonarch-after-ribociclib vs mhrpos-tdxd-low
      // mhrpos-postmonarch-after-abemaciclib vs mhrpos-tdxd-low
      // mhrpos-postmonarch-after-palbociclib vs mhrpos-tdxd-low
      {
        id: "mhrpos-abemaciclib-vs-tdxd-low-indirect",
        statement: "No randomised trial in this evidence compares abemaciclib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-low breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          her2LowStatus: ["her2-low"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-switch-pfs", "mhrpos-tdxd-low-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For disease progressing after CDK4/6 inhibition with HER2-low expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-switch-pfs", "mhrpos-tdxd-low-before-chemo"],
            bridges: ["intervention", "comparator", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The postMONARCH result after prior CDK4/6 inhibition may differ for people selected by HER2 expression and ready for chemotherapy.",
              basis: {
                claim: "mhrpos-switch-pfs"
              }
            }
          }
        ]
      },
      // mhrpos-postmonarch-after-ribociclib vs mhrpos-tdxd-ultralow
      // mhrpos-postmonarch-after-abemaciclib vs mhrpos-tdxd-ultralow
      // mhrpos-postmonarch-after-palbociclib vs mhrpos-tdxd-ultralow
      {
        id: "mhrpos-abemaciclib-vs-tdxd-ultralow-indirect",
        statement: "No randomised trial in this evidence compares abemaciclib plus fulvestrant with trastuzumab deruxtecan before chemotherapy for metastatic HER2-ultralow breast cancer. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          her2LowStatus: ["her2-ultralow"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-switch-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "For disease progressing after CDK4/6 inhibition with HER2-ultralow expression, comparison requires knowing how fulvestrant would perform against chemotherapy at the same point in treatment. Both trial effects would also have to hold in that overlapping group.",
            from: ["mhrpos-switch-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
            bridges: ["intervention", "comparator", "her2LowStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The exploratory ultralow result remains uncertain even against chemotherapy. It cannot establish a benefit over abemaciclib plus fulvestrant in disease progressing after CDK4/6 inhibition.",
              basis: {
                claim: "mhrpos-tdxd-ultralow-before-chemo"
              }
            }
          }
        ]
      },
    ],
    "melanoma-io": [
      // opt-mel-adjuvant-pembrolizumab vs opt-mel-adjuvant-nivolumab
      {
        id: "mel-adjuvant-pembro-vs-nivo-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with nivolumab after melanoma surgery. The separate studies cannot show which treatment gives people more time without the cancer coming back.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
          phase: ["adjuvant-after-primary-surgery"]
        },
        outcome: {
          endpoint: "recurrence-free-survival"
        },
        intervention: ["pembrolizumab"],
        comparator: ["nivolumab"],
        premises: ["mel-adjuvant-pembrolizumab-rfs", "mel-adjuvant-nivolumab-vs-ipilimumab-rfs"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Comparison requires an estimate of how ipilimumab would perform against placebo in the same stage group and comparable follow-up after surgery.",
            from: ["mel-adjuvant-pembrolizumab-rfs", "mel-adjuvant-nivolumab-vs-ipilimumab-rfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CheckMate-238 included more advanced disease and its advantage over ipilimumab narrowed with longer follow-up.",
              basis: {
                claim: "mel-adjuvant-nivolumab-vs-ipilimumab-rfs"
              }
            }
          }
        ]
      },
      // opt-mel-adjuvant-pembrolizumab vs opt-mel-adjuvant-dabrafenib-trametinib
      {
        id: "mel-adjuvant-pembro-vs-dt-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with dabrafenib plus trametinib after surgery for melanoma with a BRAF V600 mutation. The separate studies cannot show which treatment gives people more time without the cancer coming back.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
          phase: ["adjuvant-after-primary-surgery"],
          brafV600: ["mutant"]
        },
        outcome: {
          endpoint: "recurrence-free-survival"
        },
        intervention: ["pembrolizumab"],
        comparator: ["dabrafenib", "trametinib"],
        premises: ["mel-adjuvant-pembrolizumab-rfs", "mel-adjuvant-dabrafenib-trametinib-rfs", "mel-no-rct-adjuvant-dt-vs-pd1"],
        absencePremises: ["mel-no-rct-adjuvant-dt-vs-pd1"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Using placebo as a reference assumes the pembrolizumab effect applies to the mutation group in COMBI-AD and that follow-up captures similar periods of recurrence risk.",
            from: ["mel-adjuvant-pembrolizumab-rfs", "mel-adjuvant-dabrafenib-trametinib-rfs"],
            bridges: ["intervention", "comparator", "brafV600"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The KEYNOTE-054 estimate covers the broader stage III population. The effect in the mutation group could differ.",
              basis: {
                claim: "mel-adjuvant-pembrolizumab-rfs"
              }
            }
          }
        ]
      },
    ],
    "nsclc-stage3": [
      // siii-pacific vs siii-gem
      {
        id: "siii-pacific-vs-gem-indirect",
        statement: "No randomised trial in this evidence compares durvalumab with sugemalimab after chemotherapy and radiation given together. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          lungStage: ["IIIB"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-concurrent-stable"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: [
          {
            kind: "drug",
            id: "durvalumab",
            qualifier: "consolidation-after-concurrent-chemoradiotherapy"
          }
        ],
        comparator: ["sugemalimab"],
        premises: ["wave9h-pacific-pfs-hr-claim", "siii-gem-pfs"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Using placebo as a reference assumes the mixed schedules in GEMSTONE give the same treatment effect as concurrent therapy alone and that the median and later survival estimates reflect a consistent effect over time.",
            from: ["wave9h-pacific-pfs-hr-claim", "siii-gem-pfs"],
            bridges: ["intervention", "comparator", "lungStage", "resectability", "nsclcCrt"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "GEMSTONE pooled sequential and concurrent treatment. Its median may hide a different effect after concurrent therapy alone.",
              basis: {
                claim: "siii-gem-pfs"
              }
            }
          }
        ]
      },
      // siii-sequential vs siii-gem
      {
        id: "siii-five-vs-gem-indirect",
        statement: "No randomised trial in this evidence compares durvalumab with sugemalimab after chemotherapy and radiation in people without known EGFR or ALK changes. The separate studies cannot show which treatment gives people more time before the cancer gets worse.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III"],
          resectability: ["locally-advanced"],
          nsclcCrt: ["after-concurrent-stable", "after-sequential-stable"],
          driverAlteration: ["no-egfr-alk"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: [
          {
            kind: "drug",
            id: "durvalumab",
            qualifier: "consolidation-after-chemoradiotherapy"
          }
        ],
        comparator: ["sugemalimab"],
        premises: ["siii-five-pfs", "siii-gem-pfs"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "The placebo comparisons would need similar proportions receiving sequential treatment and similar effects within the group without documented EGFR or ALK alterations.",
            from: ["siii-five-pfs", "siii-gem-pfs"],
            bridges: ["intervention", "comparator", "driverAlteration"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The GEMSTONE estimate from China combines both schedules and does not isolate the molecular group analysed in the durvalumab trial.",
              basis: {
                claim: "siii-gem-pfs"
              }
            }
          }
        ]
      },
    ],
    "cutaneous-scc-merkel": [
      // csccm-avelumab-first-line vs csccm-retifanlimab-first-line
      {
        id: "csccm-avelumab-vs-retifanlimab-indirect",
        statement: "No randomised trial in this evidence compares avelumab with retifanlimab as the first drug treatment for metastatic Merkel cell cancer. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "merkel-cell-carcinoma",
          mccSetting: ["metastatic"],
          mccPriorSystemic: ["none"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["avelumab"],
        comparator: ["retifanlimab"],
        premises: ["csccm-jav-b-orr", "csccm-pod-orr"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing response rates assumes similar disease burden and assessment schedules and that the broader retifanlimab result applies to metastatic disease.",
            from: ["csccm-jav-b-orr", "csccm-pod-orr"],
            bridges: ["mccSetting"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The retifanlimab group includes locally advanced disease. A different chance of response there could shift the overall rate.",
              basis: {
                claim: "csccm-pod-orr"
              }
            }
          }
        ]
      },
      // csccm-pembrolizumab-first-line vs csccm-retifanlimab-first-line
      {
        id: "csccm-pembro-vs-retifanlimab-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with retifanlimab as the first drug treatment for metastatic Merkel cell cancer. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "merkel-cell-carcinoma",
          mccSetting: ["metastatic"],
          mccPriorSystemic: ["none"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["retifanlimab"],
        premises: ["csccm-kn17-orr", "csccm-pod-orr"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Both broader response rates would need to apply to people with distant spread, with equal opportunities to detect and confirm a response.",
            from: ["csccm-kn17-orr", "csccm-pod-orr"],
            bridges: ["mccSetting"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pembrolizumab rate comes from longer follow-up. More time to see a response could change the comparison.",
              basis: {
                claim: "csccm-kn17-orr"
              }
            }
          }
        ]
      },
    ],
    "t-cell-lymphoma": [
      // tcl-bv-chp vs tcl-nlg
      {
        id: "tcl-bv-chp-vs-nlg-indirect",
        statement: "No randomised trial in this evidence compares brentuximab vedotin plus CHP with chemotherapy followed by a stem cell transplant for people who respond. The separate studies cannot show which approach helps people live longer.",
        situation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67"],
          tclSetting: ["untreated-ptcl"],
          tclCd30: ["positive"],
          performanceStatus: ["0-1", "2"],
          tclHistology: ["ptcl-nos", "tfh", "alk-negative-alcl"],
          tclTransplant: ["eligible"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["brentuximab-vedotin", "cyclophosphamide", "doxorubicin", "prednisone"],
        comparator: [
          {
            kind: "strategy",
            id: "age-adapted-choep"
          },
          {
            kind: "procedure",
            id: "autologous-stem-cell-transplant",
            qualifier: "in-responders"
          }
        ],
        premises: ["tcl-echelon-os", "tcl-nlg-os"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Survival from the start of treatment would need to be comparable across studies for transplant candidates with CD30-positive disease, after accounting for fitness and lymphoma subtype.",
            from: ["tcl-echelon-os", "tcl-nlg-os"],
            bridges: ["comparator", "tclAge", "tclCd30", "performanceStatus", "tclHistology", "tclTransplant"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The exploratory brentuximab survival estimate is dominated by systemic anaplastic large cell lymphoma and may not hold for the other transplant candidates.",
              basis: {
                claim: "tcl-echelon-os"
              }
            }
          }
        ]
      },
      // tcl-pralatrexate vs tcl-romidepsin
      {
        id: "tcl-pralatrexate-vs-romidepsin-indirect",
        statement: "No randomised trial in this evidence compares pralatrexate with romidepsin for the PTCL-NOS subtype of lymphoma that came back or resisted treatment. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67", "68-80", "over-80"],
          tclSetting: ["relapsed-refractory-ptcl"],
          tclHistology: ["ptcl-nos"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pralatrexate"],
        comparator: ["romidepsin"],
        premises: ["tcl-propel-orr", "tcl-romidepsin-orr"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing responses to pralatrexate and romidepsin assumes that both overall rates apply to this subtype, with similar resistance to earlier treatments and rules for counting people who could not be assessed.",
            from: ["tcl-propel-orr", "tcl-romidepsin-orr"],
            bridges: ["tclHistology"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PROPEL reports responses among evaluable patients. Excluding people who stopped early could raise the apparent response rate.",
              basis: {
                claim: "tcl-propel-orr"
              }
            }
          }
        ]
      },
      // tcl-pralatrexate vs tcl-belinostat
      {
        id: "tcl-pralatrexate-vs-belinostat-indirect",
        statement: "No randomised trial in this evidence compares pralatrexate with belinostat for the PTCL-NOS subtype of lymphoma that came back or resisted treatment. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67", "68-80", "over-80"],
          tclSetting: ["relapsed-refractory-ptcl"],
          tclHistology: ["ptcl-nos"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pralatrexate"],
        comparator: ["belinostat"],
        premises: ["tcl-propel-orr", "tcl-belief-orr"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing responses to pralatrexate and belinostat assumes that both overall rates apply to this subtype, with similar resistance to earlier treatments and rules for counting people who could not be assessed.",
            from: ["tcl-propel-orr", "tcl-belief-orr"],
            bridges: ["tclHistology"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PROPEL reports responses among evaluable patients. Excluding people who stopped early could raise the apparent response rate.",
              basis: {
                claim: "tcl-propel-orr"
              }
            }
          }
        ]
      },
      // tcl-romidepsin vs tcl-belinostat
      {
        id: "tcl-romidepsin-vs-belinostat-indirect",
        statement: "No randomised trial in this evidence compares romidepsin with belinostat for the PTCL-NOS subtype of lymphoma that came back or resisted treatment. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67", "68-80", "over-80"],
          tclSetting: ["relapsed-refractory-ptcl"],
          tclHistology: ["ptcl-nos"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["romidepsin"],
        comparator: ["belinostat"],
        premises: ["tcl-romidepsin-orr", "tcl-belief-orr"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing responses to romidepsin and belinostat assumes that both overall rates apply to this subtype, with similar resistance to earlier treatments and rules for counting people who could not be assessed.",
            from: ["tcl-romidepsin-orr", "tcl-belief-orr"],
            bridges: ["tclHistology"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "BELIEF counts evaluable patients. Its rate could change if people without an assessment were counted as having no response.",
              basis: {
                claim: "tcl-belief-orr"
              }
            }
          }
        ]
      },
    ],
    "kaposi-sarcoma-treatment": [
      // ks-art-pld vs ks-art-liposomal-daunorubicin
      {
        id: "ks-pld-vs-daunorubicin-indirect",
        statement: "No randomised trial in this evidence compares liposomal doxorubicin with liposomal daunorubicin for advanced HIV-related Kaposi sarcoma. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["hiv-associated"],
          ksStage: ["t1"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pegylated-liposomal-doxorubicin"],
        comparator: ["liposomal-daunorubicin"],
        premises: ["ks-northfelt-orr", "ks-gill-orr"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Using the same three-drug chemotherapy as a reference assumes comparable immune function, HIV care and criteria for response in both trials.",
            from: ["ks-northfelt-orr", "ks-gill-orr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The daunorubicin trial could not clearly distinguish its response rate from that of the combination. This leaves its relative effect uncertain.",
              basis: {
                claim: "ks-gill-orr"
              }
            }
          }
        ]
      },
      // ks-art-paclitaxel vs ks-art-liposomal-daunorubicin
      {
        id: "ks-paclitaxel-vs-daunorubicin-indirect",
        statement: "No randomised trial in this evidence compares paclitaxel with liposomal daunorubicin for HIV-related Kaposi sarcoma. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["hiv-associated"],
          ksStage: ["t1"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["paclitaxel"],
        comparator: ["liposomal-daunorubicin"],
        premises: ["ks-cianfrocca-orr", "ks-gill-orr"],
        assumptions: [
          {
            id: "comparable-effects",
            kind: "effect-homogeneity",
            statement: "Comparison requires knowing how liposomal doxorubicin would perform against the three-drug control in patients receiving comparable HIV care and with similar disease burden.",
            from: ["ks-cianfrocca-orr", "ks-gill-orr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The paclitaxel trial used liposomal doxorubicin alone as its reference. The response on that drug cannot stand in for response on the combination.",
              basis: {
                claim: "ks-cianfrocca-orr"
              }
            }
          }
        ]
      },
      // ks-art-pld vs ks-pomalidomide
      {
        id: "ks-pld-vs-pomalidomide-indirect",
        statement: "No randomised trial in this evidence compares liposomal doxorubicin with pomalidomide for HIV-related Kaposi sarcoma. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["hiv-associated"],
          ksStage: ["t1"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pegylated-liposomal-doxorubicin"],
        comparator: ["pomalidomide"],
        premises: ["ks-northfelt-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing response to liposomal doxorubicin with the HIV subgroup on pomalidomide assumes similar extent of disease, prior treatment, HIV control and response assessment across studies.",
            from: ["ks-northfelt-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
            bridges: ["comparator", "ksType", "ksStage"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The HIV subgroup on pomalidomide does not isolate advanced disease. Less extensive disease could change the response rate even with the same drug.",
              basis: {
                claim: "ks-pom-orr-hiv"
              }
            }
          }
        ]
      },
      // ks-art-liposomal-daunorubicin vs ks-pomalidomide
      {
        id: "ks-daunorubicin-vs-pomalidomide-indirect",
        statement: "No randomised trial in this evidence compares liposomal daunorubicin with pomalidomide for HIV-related Kaposi sarcoma. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["hiv-associated"],
          ksStage: ["t1"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["liposomal-daunorubicin"],
        comparator: ["pomalidomide"],
        premises: ["ks-gill-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing response to liposomal daunorubicin with the HIV subgroup on pomalidomide assumes similar extent of disease, prior treatment, HIV control and response assessment across studies.",
            from: ["ks-gill-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
            bridges: ["comparator", "ksType", "ksStage"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The HIV subgroup on pomalidomide does not isolate advanced disease. Less extensive disease could change the response rate even with the same drug.",
              basis: {
                claim: "ks-pom-orr-hiv"
              }
            }
          }
        ]
      },
      // ks-art-paclitaxel vs ks-pomalidomide
      {
        id: "ks-paclitaxel-vs-pomalidomide-indirect",
        statement: "No randomised trial in this evidence compares paclitaxel with pomalidomide for HIV-related Kaposi sarcoma. The separate studies cannot show which treatment is more likely to shrink the cancer.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["hiv-associated"],
          ksStage: ["t1"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["paclitaxel"],
        comparator: ["pomalidomide"],
        premises: ["ks-cianfrocca-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
        assumptions: [
          {
            id: "comparable-groups",
            kind: "baseline-exchangeability",
            statement: "Comparing response to paclitaxel with the HIV subgroup on pomalidomide assumes similar extent of disease, prior treatment, HIV control and response assessment across studies.",
            from: ["ks-cianfrocca-orr", "ks-pom-orr", "ks-pom-orr-hiv"],
            bridges: ["comparator", "ksType", "ksStage"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The HIV subgroup on pomalidomide does not isolate advanced disease. Less extensive disease could change the response rate even with the same drug.",
              basis: {
                claim: "ks-pom-orr-hiv"
              }
            }
          }
        ]
      },
    ],
  },
});
