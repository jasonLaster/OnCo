import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// Each bridge concerns the joint comparison. Its failure leaves the ranking unknown,
// even when both regimens improved the same outcome against their own controls.
export const translationWave7aPairs = defineTranslationWave({
  wave: "translation-wave-7a-pairs-2026-12",
  slices: {
    "cll-treatment": [
      // cll-venetoclax-obinutuzumab vs cll-ibrutinib-venetoclax
      {
        id: "cll-vo-vs-fixed-iv-indirect",
        statement: "Both fixed courses of venetoclax, with obinutuzumab or with ibrutinib, met the interim test against continuous ibrutinib. That does not show that the fixed courses give similar time without progression.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["obinutuzumab", "venetoclax"],
        comparator: ["ibrutinib", "venetoclax"],
        premises: ["cll-cll17-vo", "cll-cll17-vi"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using continuous ibrutinib as the reference assumes the two interim contrasts estimate effects over comparable follow-up and are precise enough to distinguish the fixed courses.",
            from: ["cll-cll17-vo", "cll-cll17-vi"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The test for venetoclax with ibrutinib allowed a margin against continuous treatment. That margin does not test either fixed course against the other.",
              basis: {
                claim: "cll-cll17-vi"
              }
            }
          }
        ]
      },
      // cll-venetoclax-obinutuzumab vs cll-ibrutinib-venetoclax-mrd-guided
      {
        id: "cll-vo-vs-guided-iv-indirect",
        statement: "For fit people with intact TP53, comparing venetoclax with obinutuzumab with residual disease-guided ibrutinib and venetoclax depends on which chemotherapy the trials used as a reference.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["obinutuzumab", "venetoclax"],
        comparator: [
          "ibrutinib",
          {
            kind: "strategy",
            id: "mrd-guided-duration"
          },
          "venetoclax"
        ],
        premises: ["cll-cll13-gv-pfs", "cll-flair-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The progression-free survival effect against the mixed chemoimmunotherapy control must also hold against fludarabine, cyclophosphamide and rituximab alone. The FLAIR effect must apply to fit people with intact TP53.",
            from: ["cll-cll13-gv-pfs", "cll-flair-pfs"],
            bridges: ["intervention", "comparator", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The mixed control includes bendamustine. A different outcome on that regimen could change the comparison with FLAIR even if the targeted treatments worked equally well.",
              basis: {
                claim: "cll-cll13-gv-pfs"
              }
            }
          }
        ]
      },
      // cll-venetoclax-obinutuzumab-ibrutinib vs cll-ibrutinib-venetoclax-mrd-guided
      {
        id: "cll-giv-vs-guided-iv-indirect",
        statement: "For fit people with intact TP53, comparing venetoclax with obinutuzumab and ibrutinib with residual disease-guided ibrutinib and venetoclax depends on which chemotherapy the trials used as a reference.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "obinutuzumab", "venetoclax"],
        comparator: [
          "ibrutinib",
          {
            kind: "strategy",
            id: "mrd-guided-duration"
          },
          "venetoclax"
        ],
        premises: ["cll-cll13-giv-pfs", "cll-flair-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The progression-free survival effect against the mixed chemoimmunotherapy control must also hold against fludarabine, cyclophosphamide and rituximab alone. The FLAIR effect must apply to fit people with intact TP53.",
            from: ["cll-cll13-giv-pfs", "cll-flair-pfs"],
            bridges: ["intervention", "comparator", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The mixed control includes bendamustine. A different outcome on that regimen could change the comparison with FLAIR even if the targeted treatments worked equally well.",
              basis: {
                claim: "cll-cll13-giv-pfs"
              }
            }
          }
        ]
      },
      // cll-venetoclax-obinutuzumab vs cll-acalabrutinib-obinutuzumab
      {
        id: "cll-vo-vs-ao-indirect",
        statement: "For older people or those with other illnesses, replacing chlorambucil with venetoclax or acalabrutinib alongside obinutuzumab prolonged time without progression in separate trials. The trials do not rank the replacements.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["obinutuzumab", "venetoclax"],
        comparator: ["acalabrutinib", "obinutuzumab"],
        premises: ["cll-cll14-pfs", "cll-elevate-tn-ao-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The effect of each replacement must hold across the mix of coexisting illnesses and over a common period of follow-up.",
            from: ["cll-cll14-pfs", "cll-elevate-tn-ao-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The acalabrutinib hazard ratio comes from earlier follow-up than the venetoclax estimate. The advantage could change after the fixed venetoclax course ends.",
              basis: {
                claim: "cll-elevate-tn-ao-pfs"
              }
            }
          }
        ]
      },
      // cll-venetoclax-obinutuzumab-ibrutinib vs cll-ibrutinib-venetoclax
      {
        id: "cll-giv-vs-fixed-iv-indirect",
        statement: "The evidence for the venetoclax, obinutuzumab and ibrutinib triplet and for fixed ibrutinib with venetoclax cannot isolate the benefit of adding obinutuzumab in fit people with intact TP53.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "obinutuzumab", "venetoclax"],
        comparator: ["ibrutinib", "venetoclax"],
        premises: ["cll-cll13-giv-vs-gv", "cll-cll17-vi", "cll-cll17-vo"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The fixed doublet result must apply in this fit group and the interim comparison of both fixed doublets against continuous ibrutinib must hold over the longer triplet follow-up.",
            from: ["cll-cll13-giv-vs-gv", "cll-cll17-vi", "cll-cll17-vo"],
            bridges: ["intervention", "comparator", "cllFitness", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Meeting the same non-inferiority test against continuous ibrutinib does not make the two fixed doublets interchangeable as controls for the triplet.",
              basis: {
                claim: "cll-cll17-vi"
              }
            }
          }
        ]
      },
      // cll-venetoclax-obinutuzumab-ibrutinib vs cll-ibrutinib-continuous
      {
        id: "cll-giv-vs-continuous-ibrutinib-indirect",
        statement: "Venetoclax with obinutuzumab links the triplet containing ibrutinib to continuous ibrutinib. The two comparisons do not show which approach keeps fit people with intact TP53 free of progression longer.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "obinutuzumab", "venetoclax"],
        comparator: ["ibrutinib"],
        premises: ["cll-cll13-giv-vs-gv", "cll-cll17-vo"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The venetoclax and obinutuzumab reference must perform comparably in the fit subgroup across studies, and the interim comparison must hold over the longer triplet follow-up.",
            from: ["cll-cll13-giv-vs-gv", "cll-cll17-vo"],
            bridges: ["intervention", "comparator", "cllFitness", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Interim non-inferiority of the reference regimen to continuous ibrutinib does not make those treatments interchangeable at the later triplet assessment.",
              basis: {
                claim: "cll-cll17-vo"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-venetoclax vs cll-ibrutinib-venetoclax-mrd-guided
      {
        id: "cll-fixed-vs-guided-iv-indirect",
        statement: "For fit people taking ibrutinib with venetoclax, the trials do not isolate how stopping at a fixed time or according to residual disease affects time without progression.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "venetoclax"],
        comparator: [
          "ibrutinib",
          {
            kind: "strategy",
            id: "mrd-guided-duration"
          },
          "venetoclax"
        ],
        premises: ["cll-cll17-vi", "cll-flair-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The fixed course must work similarly in fit patients, and differences between continuous ibrutinib and the FLAIR chemotherapy control must be separated from the effect of the stopping rule.",
            from: ["cll-cll17-vi", "cll-flair-pfs"],
            bridges: ["intervention", "comparator", "cllFitness"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "FLAIR changed the treatment as well as its duration relative to chemotherapy. It did not hold the drugs constant while varying the stopping rule.",
              basis: {
                claim: "cll-flair-pfs"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-venetoclax vs cll-acalabrutinib-obinutuzumab
      {
        id: "cll-fixed-iv-vs-ao-indirect",
        statement: "Fixed ibrutinib with venetoclax and acalabrutinib with obinutuzumab each prolonged time without progression against chlorambucil with obinutuzumab. Comparing them requires the acalabrutinib result to hold in people with intact TP53.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "venetoclax"],
        comparator: ["acalabrutinib", "obinutuzumab"],
        premises: ["cll-glow-pfs", "cll-elevate-tn-ao-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "In older people or those with other illnesses, TP53 status must not change the direction of the acalabrutinib effect, and the contrasts must remain comparable after fixed treatment stops.",
            from: ["cll-glow-pfs", "cll-elevate-tn-ao-pfs"],
            bridges: ["intervention", "comparator", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The overall acalabrutinib result does not isolate the intact TP53 group used for the fixed course. A different effect in that group could change the ranking.",
              basis: {
                claim: "cll-elevate-tn-ao-pfs"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-venetoclax vs cll-acalabrutinib-alone
      {
        id: "cll-fixed-iv-vs-acalabrutinib-indirect",
        statement: "Fixed ibrutinib with venetoclax and acalabrutinib alone each prolonged time without progression against chlorambucil with obinutuzumab. Comparing them requires the acalabrutinib result to hold in people with intact TP53.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "venetoclax"],
        comparator: ["acalabrutinib"],
        premises: ["cll-glow-pfs", "cll-elevate-tn-a-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "In older people or those with other illnesses, TP53 status must not change the direction of the acalabrutinib effect, and the contrasts must remain comparable after fixed treatment stops.",
            from: ["cll-glow-pfs", "cll-elevate-tn-a-pfs"],
            bridges: ["intervention", "comparator", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The overall acalabrutinib result does not isolate the intact TP53 group used for the fixed course. A different effect in that group could change the ranking.",
              basis: {
                claim: "cll-elevate-tn-a-pfs"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-venetoclax vs cll-zanubrutinib-first-line
      {
        id: "cll-fixed-iv-vs-zanubrutinib-indirect",
        statement: "For older people or those with other illnesses and intact TP53, weighing fixed ibrutinib with venetoclax against zanubrutinib requires comparing different chemotherapy controls.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib", "venetoclax"],
        comparator: ["zanubrutinib"],
        premises: ["cll-glow-pfs", "cll-sequoia-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The progression-free survival contrasts must hold in the same intact TP53 population, with any difference between chlorambucil with obinutuzumab and bendamustine with rituximab accounted for.",
            from: ["cll-glow-pfs", "cll-sequoia-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The zanubrutinib trial used bendamustine with rituximab. Its result cannot tell us how zanubrutinib would compare with chlorambucil and obinutuzumab.",
              basis: {
                claim: "cll-sequoia-pfs"
              }
            }
          }
        ]
      },
      // cll-acalabrutinib-obinutuzumab vs cll-zanubrutinib-first-line
      {
        id: "cll-ao-vs-zanubrutinib-indirect",
        statement: "For older people or those with other illnesses and intact TP53, weighing acalabrutinib with obinutuzumab against zanubrutinib requires comparing different chemotherapy controls.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["acalabrutinib", "obinutuzumab"],
        comparator: ["zanubrutinib"],
        premises: ["cll-elevate-tn-ao-pfs", "cll-sequoia-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The progression-free survival contrasts must hold in the same intact TP53 population, with any difference between chlorambucil with obinutuzumab and bendamustine with rituximab accounted for.",
            from: ["cll-elevate-tn-ao-pfs", "cll-sequoia-pfs"],
            bridges: ["intervention", "comparator", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The zanubrutinib trial used bendamustine with rituximab. Its result cannot tell us how zanubrutinib would compare with chlorambucil and obinutuzumab.",
              basis: {
                claim: "cll-sequoia-pfs"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-venetoclax-mrd-guided vs cll-ibrutinib-continuous
      {
        id: "cll-guided-iv-vs-continuous-ibrutinib-indirect",
        statement: "Comparing residual disease-guided ibrutinib with venetoclax with continuous ibrutinib requires a link between the chemotherapy control and venetoclax with obinutuzumab. The separate progression results do not establish a winner.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["fit-for-chemoimmunotherapy"],
          cllTp53Status: ["intact"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: [
          "ibrutinib",
          {
            kind: "strategy",
            id: "mrd-guided-duration"
          },
          "venetoclax"
        ],
        comparator: ["ibrutinib"],
        premises: ["cll-flair-pfs", "cll-cll17-vo", "cll-cll13-gv-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The mixed chemotherapy control must represent fludarabine, cyclophosphamide and rituximab alone. Both the guided course and the interim continuous ibrutinib comparison must apply to fit people with intact TP53.",
            from: ["cll-flair-pfs", "cll-cll17-vo", "cll-cll13-gv-pfs"],
            bridges: ["intervention", "comparator", "cllFitness", "cllTp53Status"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The interim comparison tested venetoclax with obinutuzumab against continuous ibrutinib. It supplies no estimate of continuous ibrutinib against the chemotherapy control.",
              basis: {
                claim: "cll-cll17-vo"
              }
            }
          }
        ]
      },
      // cll-acalabrutinib-obinutuzumab vs cll-ibrutinib-continuous
      {
        id: "cll-ao-vs-continuous-ibrutinib-indirect",
        statement: "Comparing acalabrutinib with obinutuzumab with continuous ibrutinib requires a link between the chemotherapy control and venetoclax with obinutuzumab. The separate progression results do not establish a winner.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["acalabrutinib", "obinutuzumab"],
        comparator: ["ibrutinib"],
        premises: ["cll-elevate-tn-ao-pfs", "cll-cll17-vo", "cll-cll14-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The effects against chlorambucil with obinutuzumab must hold across the same mix of coexisting illnesses. The interim comparison of venetoclax with obinutuzumab against continuous ibrutinib must also hold in this older or less fit group.",
            from: ["cll-elevate-tn-ao-pfs", "cll-cll17-vo", "cll-cll14-pfs"],
            bridges: ["intervention", "comparator", "cllFitness"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The interim comparison tested venetoclax with obinutuzumab against continuous ibrutinib. It supplies no estimate of continuous ibrutinib against the chemotherapy control.",
              basis: {
                claim: "cll-cll17-vo"
              }
            }
          }
        ]
      },
      // cll-zanubrutinib-relapsed vs cll-pirtobrutinib-venetoclax-rituximab
      {
        id: "cll-zanubrutinib-vs-pirtobrutinib-vr-indirect",
        statement: "At relapse before any targeted treatment, the benefit of adding pirtobrutinib to venetoclax and rituximab does not show whether the triplet delays progression longer than zanubrutinib. The search concerns venetoclax with rituximab alone. It does not establish whether the pirtobrutinib triplet has been compared directly with a BTK inhibitor.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["zanubrutinib"],
        comparator: ["pirtobrutinib", "rituximab", "venetoclax"],
        premises: ["cll-alpine-pfs", "cll-bruin-322-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The progression contrast against ibrutinib must hold before any targeted therapy, and ibrutinib and venetoclax with rituximab would need comparable outcomes in that group.",
            from: ["cll-alpine-pfs", "cll-bruin-322-pfs"],
            bridges: ["intervention", "comparator", "cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The triplet trial measured the contribution of pirtobrutinib against venetoclax and rituximab. It supplies no comparison of that backbone with ibrutinib.",
              basis: {
                claim: "cll-bruin-322-pfs"
              }
            }
          }
        ]
      },
      // cll-acalabrutinib-relapsed vs cll-pirtobrutinib-venetoclax-rituximab
      {
        id: "cll-acalabrutinib-vs-pirtobrutinib-vr-indirect",
        statement: "At relapse before any targeted treatment, the benefit of adding pirtobrutinib to venetoclax and rituximab does not show whether the triplet delays progression longer than acalabrutinib. The search concerns venetoclax with rituximab alone. It does not establish whether the pirtobrutinib triplet has been compared directly with a BTK inhibitor.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["acalabrutinib"],
        comparator: ["pirtobrutinib", "rituximab", "venetoclax"],
        premises: ["cll-elevate-rr-pfs", "cll-bruin-322-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The comparison in people with a chromosome deletion must extend to the same risk mix as the triplet trial before targeted therapy. The outcomes on ibrutinib and venetoclax with rituximab must be comparable.",
            from: ["cll-elevate-rr-pfs", "cll-bruin-322-pfs"],
            bridges: ["intervention", "comparator", "cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The acalabrutinib trial required deletion of 17p or 11q. Outcomes in its ibrutinib arm may depend on that selection.",
              basis: {
                claim: "cll-elevate-rr-pfs"
              }
            }
          }
        ]
      },
      // cll-ibrutinib-relapsed vs cll-pirtobrutinib-venetoclax-rituximab
      {
        id: "cll-ibrutinib-vs-pirtobrutinib-vr-indirect",
        statement: "At relapse before any targeted treatment, the benefit of adding pirtobrutinib to venetoclax and rituximab does not show whether the triplet delays progression longer than ibrutinib. The search concerns venetoclax with rituximab alone. It does not establish whether the pirtobrutinib triplet has been compared directly with a BTK inhibitor.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib"],
        comparator: ["pirtobrutinib", "rituximab", "venetoclax"],
        premises: ["cll-elevate-rr-pfs", "cll-bruin-322-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "comparable-cohorts",
            kind: "baseline-exchangeability",
            statement: "The ibrutinib control arm selected for chromosome deletions must represent the subgroup without prior targeted therapy of the triplet trial at comparable follow-up.",
            from: ["cll-elevate-rr-pfs", "cll-bruin-322-pfs"],
            bridges: ["intervention", "comparator", "cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The acalabrutinib trial required deletion of 17p or 11q. Outcomes in its ibrutinib arm may depend on that selection.",
              basis: {
                claim: "cll-elevate-rr-pfs"
              }
            }
          }
        ]
      },
      // cll-acalabrutinib-relapsed vs cll-venetoclax-rituximab
      {
        id: "cll-acalabrutinib-vs-vr-indirect",
        statement: "For people with relapsed disease who have had no targeted therapy, the searches found no randomised comparison of acalabrutinib with venetoclax and rituximab. The separate trials cannot rank time without progression.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["acalabrutinib"],
        comparator: ["rituximab", "venetoclax"],
        premises: ["cll-elevate-rr-pfs", "cll-murano-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The acalabrutinib result in people with a chromosome deletion must hold across the same risk mix as the venetoclax trial. The difference between ibrutinib and bendamustine with rituximab must also be accounted for.",
            from: ["cll-elevate-rr-pfs", "cll-murano-pfs"],
            bridges: ["intervention", "comparator", "cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The missing comparison leaves no randomised check on whether selection for chromosome deletions in the ibrutinib trial changes the ranking.",
              basis: {
                claim: "cll-no-venetoclax-rituximab-vs-btk-inhibitor"
              }
            },
            untestedPer: "cll-no-venetoclax-rituximab-vs-btk-inhibitor"
          }
        ]
      },
      // cll-ibrutinib-relapsed vs cll-venetoclax-rituximab
      {
        id: "cll-ibrutinib-vs-vr-indirect",
        statement: "For people with relapsed disease who have had no targeted therapy, the searches found no randomised comparison of ibrutinib with venetoclax and rituximab. The separate trials cannot rank time without progression.",
        situation: {
          cancer: "cll",
          cllLine: ["relapsed-refractory"],
          cllPriorTargeted: ["targeted-therapy-naive"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ibrutinib"],
        comparator: ["rituximab", "venetoclax"],
        premises: ["cll-elevate-rr-pfs", "cll-murano-pfs", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        absencePremises: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
        assumptions: [
          {
            id: "comparable-cohorts",
            kind: "baseline-exchangeability",
            statement: "The ibrutinib control arm and the venetoclax with rituximab arm must have comparable underlying progression risk and follow-up after restriction to people without prior targeted therapy.",
            from: ["cll-elevate-rr-pfs", "cll-murano-pfs"],
            bridges: ["intervention", "comparator", "cllPriorTargeted"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The missing comparison leaves no randomised check on whether selection for chromosome deletions in the ibrutinib trial changes the ranking.",
              basis: {
                claim: "cll-no-venetoclax-rituximab-vs-btk-inhibitor"
              }
            },
            untestedPer: "cll-no-venetoclax-rituximab-vs-btk-inhibitor"
          }
        ]
      },
    ],
    "ovarian-recurrent": [
      // ovrec-mirvetuximab-soravtansine vs ovrec-bevacizumab-with-chemotherapy
      {
        id: "ovrec-mirvetuximab-vs-bevacizumab-chemo-indirect",
        statement: "In platinum-resistant high-grade disease with high folate receptor alpha expression, comparing mirvetuximab soravtansine with bevacizumab plus chemotherapy depends on how closely the chemotherapy arms match.",
        situation: {
          cancer: "platinum-resistant-ovarian-cancer",
          ovarianGrade: ["high-grade"],
          folateReceptorAlpha: ["high"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["mirvetuximab-soravtansine"],
        comparator: [
          "bevacizumab",
          {
            kind: "strategy",
            id: "investigator-choice-single-agent-chemotherapy"
          }
        ],
        premises: ["ovrec-mirasol-pfs", "ovrec-aurelia-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The benefit of adding bevacizumab must persist in this high-expression group. The choice of single drugs and the assessment of progression must be comparable across trials.",
            from: ["ovrec-mirasol-pfs", "ovrec-aurelia-pfs"],
            bridges: ["intervention", "comparator", "ovarianGrade", "folateReceptorAlpha"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The bevacizumab result covers platinum-resistant disease more broadly. It does not establish the effect in the high-expression group studied with mirvetuximab.",
              basis: {
                claim: "ovrec-aurelia-pfs"
              }
            }
          }
        ]
      },
      // ovrec-bevacizumab-with-chemotherapy vs ovrec-trastuzumab-deruxtecan
      {
        id: "ovrec-bevacizumab-single-agent-vs-tdxd-indirect",
        statement: "In HER2 IHC 3+ ovarian cancer with platinum-resistant disease, the response results for bevacizumab with single-agent chemotherapy and trastuzumab deruxtecan cannot establish which is more likely to shrink a tumour.",
        situation: {
          cancer: "platinum-resistant-ovarian-cancer",
          ovarianHer2: ["ihc-3-plus"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: [
          "bevacizumab",
          {
            kind: "strategy",
            id: "investigator-choice-single-agent-chemotherapy"
          }
        ],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["ovrec-aurelia-orr", "ovrec-dpt02-ovarian-ihc3-orr"],
        assumptions: [
          {
            id: "comparable-cohorts",
            kind: "baseline-exchangeability",
            statement: "The bevacizumab response must apply in the centrally tested high-expression subgroup. The single-arm cohort must have comparable chances of response under the same assessment rules and represent platinum-resistant disease.",
            from: ["ovrec-aurelia-orr", "ovrec-dpt02-ovarian-ihc3-orr"],
            bridges: ["comparator", "ovarianHer2", "cancer"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The small centrally tested subgroup has no concurrent control. Its response rate cannot separate the effect of treatment from selection by platinum sensitivity.",
              basis: {
                claim: "ovrec-dpt02-ovarian-ihc3-orr"
              }
            }
          }
        ]
      },
      // ovrec-trastuzumab-deruxtecan vs ovrec-bevacizumab-with-platinum
      {
        id: "ovrec-bevacizumab-platinum-vs-tdxd-indirect",
        statement: "In HER2 IHC 3+ ovarian cancer with platinum-sensitive relapse, the response results for bevacizumab with gemcitabine and carboplatin and trastuzumab deruxtecan cannot establish which is more likely to shrink a tumour.",
        situation: {
          cancer: "platinum-sensitive-ovarian-cancer",
          ovarianHer2: ["ihc-3-plus"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: [
          "bevacizumab",
          {
            kind: "strategy",
            id: "platinum-based-combination-chemotherapy"
          }
        ],
        premises: ["ovrec-oceans-orr", "ovrec-dpt02-ovarian-ihc3-orr"],
        assumptions: [
          {
            id: "comparable-cohorts",
            kind: "baseline-exchangeability",
            statement: "The bevacizumab response must apply in the centrally tested high-expression subgroup. The single-arm cohort must have comparable chances of response under the same assessment rules and represent platinum-sensitive relapse.",
            from: ["ovrec-oceans-orr", "ovrec-dpt02-ovarian-ihc3-orr"],
            bridges: ["intervention", "comparator", "ovarianHer2", "cancer"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The small centrally tested subgroup has no concurrent control. Its response rate cannot separate the effect of treatment from selection by platinum sensitivity.",
              basis: {
                claim: "ovrec-dpt02-ovarian-ihc3-orr"
              }
            }
          }
        ]
      },
      // ovrec-bevacizumab-with-platinum vs ovrec-rucaparib-brca-relapse
      {
        id: "ovrec-bevacizumab-platinum-vs-rucaparib-indirect",
        statement: "For platinum-sensitive BRCA-mutated relapse after at least two chemotherapy regimens, comparing bevacizumab plus gemcitabine and carboplatin with rucaparib requires both progression results to hold in the same patients.",
        situation: {
          cancer: "platinum-sensitive-ovarian-cancer",
          tumourBrca: ["mutated"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: [
          "bevacizumab",
          {
            kind: "strategy",
            id: "platinum-based-combination-chemotherapy"
          }
        ],
        comparator: ["rucaparib"],
        premises: ["ovrec-oceans-pfs", "ovrec-ariel4-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "The bevacizumab effect must persist after prior regimens in BRCA-mutated disease. The rucaparib effect must hold in platinum-sensitive relapse against the specific gemcitabine and carboplatin control.",
            from: ["ovrec-oceans-pfs", "ovrec-ariel4-pfs"],
            bridges: ["intervention", "comparator", "cancer", "tumourBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The direction of the progression result may mislead if used to choose treatment on survival grounds. Median overall survival was shorter with rucaparib than with chemotherapy in ARIEL4. The progression result cannot establish a survival advantage.",
              basis: {
                claim: "ovrec-ariel4-os"
              }
            }
          }
        ]
      },
    ],
  },
});
