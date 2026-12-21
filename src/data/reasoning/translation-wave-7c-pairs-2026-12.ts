import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

export const translationWave7cPairs = defineTranslationWave({
  wave: "translation-wave-7c-pairs-2026-12",
  slices: {
    "indolent-mantle-lymphoma": [
      // fl-tisa-cel vs fl-mosunetuzumab
      {
        id: "fl-tisa-vs-mosun-indirect",
        statement: "No randomised trial in this evidence compares tisagenlecleucel with mosunetuzumab. The separate trials cannot show which is more likely to lead to complete remission.",
        situation: {
          cancer: "follicular-lymphoma",
          flSetting: ["relapsed-after-two-or-more-lines"],
          performanceStatus: ["0-1"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["tisagenlecleucel"],
        comparator: ["mosunetuzumab"],
        premises: ["iml-elara-cr", "iml-mosun-cr", "iml-fl-no-car-t-bispecific-comparison"],
        absencePremises: ["iml-fl-no-car-t-bispecific-comparison"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both cohorts must represent similarly fit people after comparable prior treatments and assess complete response at comparable times.",
            from: ["iml-elara-cr", "iml-mosun-cr"],
            bridges: ["performanceStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The mosunetuzumab cohort required good performance status. A broader mix of fitness in ELARA could change the response rate independently of treatment.",
              basis: {
                claim: "iml-mosun-cr"
              }
            }
          }
        ]
      },
      // mcl-acalabrutinib-br vs mcl-shine-ibrutinib-br
      {
        id: "mcl-echo-vs-shine-indirect",
        statement: "No randomised trial in this evidence compares acalabrutinib with ibrutinib as additions to bendamustine and rituximab. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "mantle-cell-lymphoma",
          performanceStatus: ["0-1"],
          mclLine: ["first-line"],
          mclFrontlineGroup: ["age-65-or-older-without-planned-transplant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["acalabrutinib", "bendamustine", "rituximab"],
        comparator: ["ibrutinib", "bendamustine", "rituximab"],
        premises: ["iml-echo-pfs", "iml-shine-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The shared chemotherapy and antibody regimen must provide a comparable baseline in older people without a planned transplant who meet the SHINE fitness criteria.",
            from: ["iml-echo-pfs", "iml-shine-pfs"],
            bridges: ["intervention", "comparator", "performanceStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ECHO also included people with poorer performance status. If fitness affects the benefit of adding acalabrutinib, its overall result may misrepresent the SHINE population.",
              basis: {
                claim: "iml-echo-pfs"
              }
            }
          }
        ]
      },
      // mcl-acalabrutinib vs mcl-zanubrutinib
      {
        id: "mcl-acalabrutinib-vs-zanubrutinib-indirect",
        statement: "No randomised trial in this evidence compares acalabrutinib with zanubrutinib for mantle cell lymphoma that has returned or resisted treatment. The separate trials cannot show which is more likely to lead to complete remission.",
        situation: {
          cancer: "mantle-cell-lymphoma",
          performanceStatus: ["0-1", "2"],
          mclLine: ["relapsed-refractory"],
          mclPriorTargeted: ["no-btk-or-bcl2-inhibitor"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["acalabrutinib"],
        comparator: ["zanubrutinib"],
        premises: ["iml-mcl-acalabrutinib-response", "iml-mcl-zanubrutinib-response"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both reports must distinguish complete from partial responses using comparable criteria and scan schedules in similarly pretreated patients.",
            from: ["iml-mcl-acalabrutinib-response", "iml-mcl-zanubrutinib-response"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The zanubrutinib study included refractory disease. A different proportion of resistant cases could change response rates without a drug advantage.",
              basis: {
                claim: "iml-mcl-zanubrutinib-response"
              }
            }
          }
        ]
      },
    ],
    "metastatic-tnbc": [
      // mtnbc-first-sg vs mtnbc-first-dato
      {
        id: "mtnbc-first-sg-vs-dato-indirect",
        statement: "No randomised trial in this evidence compares sacituzumab govitecan with datopotamab deruxtecan as first treatment when immunotherapy is unsuitable. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          checkpointEligibility: ["ineligible"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["sacituzumab-govitecan"],
        comparator: ["datopotamab-deruxtecan"],
        premises: ["mtnbc-ascent-03-pfs", "mtnbc-tropion-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The chemotherapy choices must provide comparable benchmarks and the reasons for avoiding immunotherapy must affect both trial results similarly.",
            from: ["mtnbc-ascent-03-pfs", "mtnbc-tropion-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The datopotamab deruxtecan result is relative to its own chemotherapy arm. A less effective mix of chemotherapy there could make its advantage look larger.",
              basis: {
                claim: "mtnbc-tropion-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-first-sg vs mtnbc-olaparib
      {
        id: "mtnbc-first-sg-vs-olaparib-indirect",
        statement: "No randomised trial in this evidence compares sacituzumab govitecan with olaparib as first treatment when immunotherapy is unsuitable. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          checkpointEligibility: ["ineligible"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["sacituzumab-govitecan"],
        comparator: ["olaparib"],
        premises: ["mtnbc-ascent-03-pfs", "mtnbc-olympiad-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must be a comparable reference and both effects must hold for first-line triple-negative disease with an inherited BRCA variant when immunotherapy is unsuitable.",
            from: ["mtnbc-ascent-03-pfs", "mtnbc-olympiad-pfs"],
            bridges: ["intervention", "comparator", "phase", "checkpointEligibility", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The olaparib result covers a wider group with HER2-negative disease across treatment lines. The effect may differ before any treatment for metastatic disease.",
              basis: {
                claim: "mtnbc-olympiad-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-first-dato vs mtnbc-olaparib
      {
        id: "mtnbc-first-dato-vs-olaparib-indirect",
        statement: "No randomised trial in this evidence compares datopotamab deruxtecan with olaparib as first treatment when immunotherapy is unsuitable. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          checkpointEligibility: ["ineligible"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["datopotamab-deruxtecan"],
        comparator: ["olaparib"],
        premises: ["mtnbc-tropion-pfs", "mtnbc-olympiad-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must be a comparable reference and both effects must hold for first-line triple-negative disease with an inherited BRCA variant when immunotherapy is unsuitable.",
            from: ["mtnbc-tropion-pfs", "mtnbc-olympiad-pfs"],
            bridges: ["intervention", "comparator", "phase", "checkpointEligibility", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The olaparib result covers a wider group with HER2-negative disease across treatment lines. The effect may differ before any treatment for metastatic disease.",
              basis: {
                claim: "mtnbc-olympiad-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-olaparib vs mtnbc-later-sg
      {
        id: "mtnbc-later-olaparib-vs-sg-indirect",
        statement: "No randomised trial in this evidence compares olaparib with sacituzumab govitecan after previous treatment. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["olaparib"],
        comparator: ["sacituzumab-govitecan"],
        premises: ["mtnbc-olympiad-pfs", "mtnbc-ascent-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The chemotherapy comparisons must hold after similar prior therapy in triple-negative disease with an inherited BRCA variant and no brain metastases.",
            from: ["mtnbc-olympiad-pfs", "mtnbc-ascent-pfs"],
            bridges: ["intervention", "comparator", "phase", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ASCENT excluded brain metastases from this analysis and did not isolate inherited BRCA carriers. Its overall effect could differ in carriers.",
              basis: {
                claim: "mtnbc-ascent-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-olaparib vs mtnbc-later-tdxd
      {
        id: "mtnbc-later-olaparib-vs-tdxd-indirect",
        statement: "No randomised trial in this evidence compares olaparib with trastuzumab deruxtecan in previously treated HER2-low disease. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          germlineBrca: ["pathogenic-variant"],
          her2Expression: ["low"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["olaparib"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mtnbc-olympiad-pfs", "mtnbc-db04-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both chemotherapy comparisons must apply to previously treated HER2-low triple-negative disease with an inherited BRCA variant, with comparable assessment of progression.",
            from: ["mtnbc-olympiad-pfs", "mtnbc-db04-pfs"],
            bridges: ["intervention", "comparator", "phase", "germlineBrca", "her2Expression"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The trastuzumab deruxtecan estimate comes from a small exploratory subgroup assessed by investigators. It may be unstable even before restricting it to BRCA carriers.",
              basis: {
                claim: "mtnbc-db04-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-first-sg vs mtnbc-talazoparib
      {
        id: "mtnbc-first-sg-vs-talazoparib-indirect",
        statement: "No randomised trial in this evidence compares sacituzumab govitecan with talazoparib as first treatment when immunotherapy is unsuitable. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          checkpointEligibility: ["ineligible"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["sacituzumab-govitecan"],
        comparator: ["talazoparib"],
        premises: ["mtnbc-ascent-03-pfs", "mtnbc-embraca-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must be a comparable reference and both effects must hold for first-line triple-negative disease with an inherited BRCA variant when immunotherapy is unsuitable.",
            from: ["mtnbc-ascent-03-pfs", "mtnbc-embraca-pfs"],
            bridges: ["intervention", "comparator", "phase", "checkpointEligibility", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The talazoparib result covers a wider group with HER2-negative disease across treatment lines. The effect may differ before any treatment for metastatic disease.",
              basis: {
                claim: "mtnbc-embraca-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-first-dato vs mtnbc-talazoparib
      {
        id: "mtnbc-first-dato-vs-talazoparib-indirect",
        statement: "No randomised trial in this evidence compares datopotamab deruxtecan with talazoparib as first treatment when immunotherapy is unsuitable. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          checkpointEligibility: ["ineligible"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["datopotamab-deruxtecan"],
        comparator: ["talazoparib"],
        premises: ["mtnbc-tropion-pfs", "mtnbc-embraca-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Chemotherapy must be a comparable reference and both effects must hold for first-line triple-negative disease with an inherited BRCA variant when immunotherapy is unsuitable.",
            from: ["mtnbc-tropion-pfs", "mtnbc-embraca-pfs"],
            bridges: ["intervention", "comparator", "phase", "checkpointEligibility", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The talazoparib result covers a wider group with HER2-negative disease across treatment lines. The effect may differ before any treatment for metastatic disease.",
              basis: {
                claim: "mtnbc-embraca-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-talazoparib vs mtnbc-later-sg
      {
        id: "mtnbc-later-talazoparib-vs-sg-indirect",
        statement: "No randomised trial in this evidence compares talazoparib with sacituzumab govitecan after previous treatment. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          germlineBrca: ["pathogenic-variant"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["talazoparib"],
        comparator: ["sacituzumab-govitecan"],
        premises: ["mtnbc-embraca-pfs", "mtnbc-ascent-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The chemotherapy comparisons must hold after similar prior therapy in triple-negative disease with an inherited BRCA variant and no brain metastases.",
            from: ["mtnbc-embraca-pfs", "mtnbc-ascent-pfs"],
            bridges: ["intervention", "comparator", "phase", "germlineBrca"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ASCENT excluded brain metastases from this analysis and did not isolate inherited BRCA carriers. Its overall effect could differ in carriers.",
              basis: {
                claim: "mtnbc-ascent-pfs"
              }
            }
          }
        ]
      },
      // mtnbc-talazoparib vs mtnbc-later-tdxd
      {
        id: "mtnbc-later-talazoparib-vs-tdxd-indirect",
        statement: "No randomised trial in this evidence compares talazoparib with trastuzumab deruxtecan in previously treated HER2-low disease. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
          germlineBrca: ["pathogenic-variant"],
          her2Expression: ["low"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["talazoparib"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mtnbc-embraca-pfs", "mtnbc-db04-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both chemotherapy comparisons must apply to previously treated HER2-low triple-negative disease with an inherited BRCA variant, with comparable assessment of progression.",
            from: ["mtnbc-embraca-pfs", "mtnbc-db04-pfs"],
            bridges: ["intervention", "comparator", "phase", "germlineBrca", "her2Expression"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The trastuzumab deruxtecan estimate comes from a small exploratory subgroup assessed by investigators. It may be unstable even before restricting it to BRCA carriers.",
              basis: {
                claim: "mtnbc-db04-pfs"
              }
            }
          }
        ]
      },
    ],
    "vulvar-cancer": [
      // vul-cisplatin-chemoradiation vs vul-split-course
      {
        id: "vul-weekly-vs-split-indirect",
        statement: "No randomised trial in this evidence compares weekly cisplatin and radiotherapy with split-course radiotherapy plus cisplatin and fluorouracil. The separate trials cannot show which is more likely to leave no visible cancer.",
        situation: {
          cancer: "vulvar",
          vulvarHistology: ["squamous"],
          vulvarSetting: ["locally-advanced-unresectable"]
        },
        outcome: {
          endpoint: "clinical-complete-response"
        },
        intervention: [
          "cisplatin",
          {
            kind: "radiotherapy",
            id: "vulvar-and-pelvic-radiotherapy"
          }
        ],
        comparator: [
          "cisplatin",
          "fluorouracil",
          {
            kind: "radiotherapy",
            id: "vulvar-and-pelvic-radiotherapy"
          }
        ],
        premises: ["vul-gog205-ccr", "vul-gog101-clear"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The examinations must detect residual disease equally well at similar intervals after treatment in tumours of similar extent.",
            from: ["vul-gog205-ccr", "vul-gog101-clear"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The split-course study assessed visible disease at planned surgery. A different interval before examination could allow more time for tumours to shrink.",
              basis: {
                claim: "vul-gog101-clear"
              }
            }
          }
        ],
        regimen: "Weekly cisplatin during radiotherapy versus split-course radiotherapy with cisplatin and fluorouracil"
      },
      // vul-pembrolizumab vs vul-paclitaxel
      {
        id: "vul-pembro-vs-paclitaxel-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with paclitaxel after drug treatment for vulvar cancer. The separate trials cannot show which is more likely to shrink the cancer.",
        situation: {
          cancer: "vulvar",
          vulvarHistology: ["squamous"],
          vulvarSetting: ["recurrent-or-metastatic"],
          vulvarPriorDrugTreatment: ["previous-drug-treatment"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["paclitaxel"],
        premises: ["vul-kn158-orr", "vul-paclitaxel-response"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The paclitaxel response must hold in previously treated recurrent or metastatic disease with the same response criteria as the pembrolizumab study.",
            from: ["vul-kn158-orr", "vul-paclitaxel-response"],
            bridges: ["vulvarSetting", "vulvarPriorDrugTreatment"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The paclitaxel population also covers unresectable local disease. Its response rate may differ from that after prior drug treatment for recurrent disease.",
              basis: {
                claim: "vul-paclitaxel-response"
              }
            }
          }
        ]
      },
      // vul-paclitaxel vs vul-cisplatin-vinorelbine
      {
        id: "vul-paclitaxel-vs-doublet-indirect",
        statement: "No randomised trial in this evidence compares paclitaxel with cisplatin plus vinorelbine for recurrent or metastatic vulvar cancer. The separate trials cannot show which is more likely to shrink the cancer.",
        situation: {
          cancer: "vulvar",
          vulvarHistology: ["squamous"],
          vulvarSetting: ["recurrent-or-metastatic"],
          vulvarPriorDrugTreatment: ["none"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["paclitaxel"],
        comparator: ["cisplatin", "vinorelbine"],
        premises: ["vul-paclitaxel-response", "vul-cormio-response"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The paclitaxel result must apply before prior drug therapy and both cohorts must count people who cannot be assessed in the same way.",
            from: ["vul-paclitaxel-response", "vul-cormio-response"],
            bridges: ["vulvarSetting", "vulvarPriorDrugTreatment"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The doublet rate is limited to those assessed. Excluding people whose disease worsened before assessment could inflate the apparent response.",
              basis: {
                claim: "vul-cormio-response"
              }
            }
          }
        ]
      },
    ],
    "gynae-endometrial-cervical": [
      // gyn-ruby-d vs gyn-ola-d
      {
        id: "gyn-deficient-dostarlimab-vs-duo-ola-indirect",
        statement: "No randomised trial in this evidence compares dostarlimab plus chemotherapy with durvalumab plus chemotherapy followed by durvalumab and olaparib for endometrial cancer with deficient mismatch repair. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          mismatchRepair: ["deficient"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
        premises: ["gyn-ruby-d-pfs", "gyn-duo-ola-d-pfs", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Carboplatin and paclitaxel must provide a comparable reference in both deficient mismatch repair groups, with similar prior therapy and timing of progression assessments.",
            from: ["gyn-ruby-d-pfs", "gyn-duo-ola-d-pfs"],
            bridges: ["intervention", "comparator", "endometrialHistory"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The DUO-E subgroup analysis was exploratory. Chance differences within the subgroup could change the apparent advantage over chemotherapy.",
              basis: {
                claim: "gyn-duo-ola-d-pfs"
              }
            }
          }
        ]
      },
      // gyn-gy018-d vs gyn-ola-d
      {
        id: "gyn-deficient-pembrolizumab-vs-duo-ola-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus chemotherapy with durvalumab plus chemotherapy followed by durvalumab and olaparib for endometrial cancer with deficient mismatch repair. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          mismatchRepair: ["deficient"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
        premises: ["gyn-gy018-d-pfs", "gyn-duo-ola-d-pfs", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Carboplatin and paclitaxel must provide a comparable reference in both deficient mismatch repair groups, with similar prior therapy and timing of progression assessments.",
            from: ["gyn-gy018-d-pfs", "gyn-duo-ola-d-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The DUO-E subgroup analysis was exploratory. Chance differences within the subgroup could change the apparent advantage over chemotherapy.",
              basis: {
                claim: "gyn-duo-ola-d-pfs"
              }
            }
          }
        ]
      },
      // gyn-ruby-p vs gyn-duo-p
      {
        id: "gyn-proficient-dostarlimab-vs-duo-indirect",
        statement: "No randomised trial in this evidence compares dostarlimab plus chemotherapy with durvalumab plus chemotherapy for endometrial cancer with proficient mismatch repair. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"],
          mismatchRepair: ["proficient"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel"],
        premises: ["gyn-ruby-os", "gyn-duo-os", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both interim survival effects against carboplatin and paclitaxel must hold in repair-proficient disease after comparable intervals since adjuvant therapy.",
            from: ["gyn-ruby-os", "gyn-duo-os"],
            bridges: ["intervention", "comparator", "endometrialHistory", "mismatchRepair"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The RUBY survival result combines repair groups. A larger benefit in repair-deficient disease could obscure a smaller effect in repair-proficient disease.",
              basis: {
                claim: "gyn-ruby-os"
              }
            }
          }
        ]
      },
      // gyn-ruby-p vs gyn-ola-p
      {
        id: "gyn-proficient-dostarlimab-vs-duo-ola-indirect",
        statement: "No randomised trial in this evidence compares dostarlimab plus chemotherapy with durvalumab plus chemotherapy followed by durvalumab and olaparib for endometrial cancer with proficient mismatch repair. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"],
          mismatchRepair: ["proficient"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
        premises: ["gyn-ruby-os", "gyn-duo-ola-os", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both interim survival effects against carboplatin and paclitaxel must hold in repair-proficient disease after comparable intervals since adjuvant therapy.",
            from: ["gyn-ruby-os", "gyn-duo-ola-os"],
            bridges: ["intervention", "comparator", "endometrialHistory", "mismatchRepair"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The RUBY survival result combines repair groups. A larger benefit in repair-deficient disease could obscure a smaller effect in repair-proficient disease.",
              basis: {
                claim: "gyn-ruby-os"
              }
            }
          }
        ]
      },
      // gyn-gy018-p vs gyn-duo-p
      {
        id: "gyn-proficient-pembrolizumab-vs-duo-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus chemotherapy with durvalumab plus chemotherapy for endometrial cancer with proficient mismatch repair. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          mismatchRepair: ["proficient"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel"],
        premises: ["gyn-gy018-p-pfs", "gyn-duo-p-pfs", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Carboplatin and paclitaxel must provide a comparable reference in both proficient mismatch repair groups, with similar prior therapy and timing of progression assessments.",
            from: ["gyn-gy018-p-pfs", "gyn-duo-p-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The DUO-E subgroup analysis was exploratory. Chance differences within the subgroup could change the apparent advantage over chemotherapy.",
              basis: {
                claim: "gyn-duo-p-pfs"
              }
            }
          }
        ]
      },
      // gyn-gy018-p vs gyn-ola-p
      {
        id: "gyn-proficient-pembrolizumab-vs-duo-ola-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus chemotherapy with durvalumab plus chemotherapy followed by durvalumab and olaparib for endometrial cancer with proficient mismatch repair. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          mismatchRepair: ["proficient"],
          endometrialHistory: ["untreated", "adjuvant-at-least-12m"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
        comparator: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
        premises: ["gyn-gy018-p-pfs", "gyn-duo-ola-p-pfs", "gyn-no-head-to-head"],
        absencePremises: ["gyn-no-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Carboplatin and paclitaxel must provide a comparable reference in both proficient mismatch repair groups, with similar prior therapy and timing of progression assessments.",
            from: ["gyn-gy018-p-pfs", "gyn-duo-ola-p-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The DUO-E subgroup analysis was exploratory. Chance differences within the subgroup could change the apparent advantage over chemotherapy.",
              basis: {
                claim: "gyn-duo-ola-p-pfs"
              }
            }
          }
        ]
      },
      // gyn-a18 vs gyn-interlace
      {
        id: "gyn-a18-vs-interlace-indirect",
        statement: "No randomised trial in this evidence compares adding pembrolizumab during and after chemoradiotherapy with giving chemotherapy beforehand. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "locally-advanced-cervical-cancer",
          cervicalFigo2014: ["ib2-iib-node-positive", "iii-iva"],
          cervicalFigo2008: ["ib1-node-positive", "ib2-iib", "iiib", "iva"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: [
          "pembrolizumab",
          "cisplatin",
          {
            kind: "radiotherapy",
            id: "external-beam-and-brachytherapy"
          }
        ],
        comparator: [
          "carboplatin",
          "paclitaxel",
          "cisplatin",
          {
            kind: "radiotherapy",
            id: "external-beam-and-brachytherapy"
          }
        ],
        premises: ["gyn-a18-pfs", "gyn-interlace-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both staging systems must identify comparable high-risk cervical cancer and the chemoradiotherapy controls must offer similar disease control.",
            from: ["gyn-a18-pfs", "gyn-interlace-pfs"],
            bridges: ["intervention", "comparator", "cervicalFigo2014", "cervicalFigo2008"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "INTERLACE includes earlier node-positive disease. Its overall effect may differ in the higher-risk group eligible for pembrolizumab.",
              basis: {
                claim: "gyn-interlace-pfs"
              }
            }
          }
        ]
      },
    ],
    "neuroendocrine-treatment": [
      // net-pancreatic-everolimus vs net-pancreatic-cabozantinib
      {
        id: "net-pancreatic-everolimus-vs-cabozantinib-indirect",
        statement: "No randomised trial in this evidence compares everolimus with cabozantinib for pancreatic neuroendocrine tumours. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["pancreas"],
          netGrade: ["grade-1", "grade-2"],
          netCabinetPrior: ["qualifying-prior-therapy"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["everolimus"],
        comparator: ["cabozantinib"],
        premises: ["net-radiant3-pfs", "net-cabinet-p-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both placebo comparisons must hold after qualifying prior therapy in the same tumour grades and sites, with similar progression assessments.",
            from: ["net-radiant3-pfs", "net-cabinet-p-pfs"],
            bridges: ["intervention", "comparator", "netGrade", "netCabinetPrior"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CABINET also included higher-grade tumours. Their response to cabozantinib may differ from that in the lower grades studied with everolimus.",
              basis: {
                claim: "net-cabinet-p-pfs"
              }
            }
          }
        ]
      },
      // net-pancreatic-everolimus vs net-pancreatic-sunitinib
      {
        id: "net-pancreatic-everolimus-vs-sunitinib-indirect",
        statement: "No randomised trial in this evidence compares everolimus with sunitinib for pancreatic neuroendocrine tumours. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["pancreas"],
          netGrade: ["grade-1", "grade-2"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["everolimus"],
        comparator: ["sunitinib"],
        premises: ["net-radiant3-pfs", "net-sun-investigator-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The placebo groups must represent comparable progressive pancreatic disease and investigators must assess progression on similar schedules.",
            from: ["net-radiant3-pfs", "net-sun-investigator-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The sunitinib estimate changed with central review. Differences in how investigators judge progression could alter an indirect ranking.",
              basis: {
                claim: "net-sun-investigator-pfs"
              }
            }
          }
        ]
      },
      // net-gi-lung-everolimus vs net-extrapancreatic-cabozantinib
      {
        id: "net-extrapancreatic-everolimus-vs-cabozantinib-indirect",
        statement: "No randomised trial in this evidence compares everolimus with cabozantinib for extrapancreatic neuroendocrine tumours. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["midgut", "hindgut", "other-gastrointestinal", "lung", "unknown-primary"],
          netGrade: ["grade-1", "grade-2", "lung-carcinoid"],
          netFunctional: ["nonfunctioning"],
          netCabinetPrior: ["qualifying-prior-therapy"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["everolimus"],
        comparator: ["cabozantinib"],
        premises: ["net-radiant4-pfs", "net-cabinet-ep-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both placebo comparisons must hold after qualifying prior therapy in the same tumour grades and sites, with similar progression assessments.",
            from: ["net-radiant4-pfs", "net-cabinet-ep-pfs"],
            bridges: ["intervention", "comparator", "netPrimary", "netGrade", "netFunctional", "netCabinetPrior"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CABINET included sites beyond those studied with everolimus. A stronger effect at those sites could distort the comparison for nonfunctioning gastrointestinal or lung tumours.",
              basis: {
                claim: "net-cabinet-ep-pfs"
              }
            }
          }
        ]
      },
      // net-pancreatic-cabozantinib vs net-pancreatic-sunitinib
      {
        id: "net-pancreatic-cabozantinib-vs-sunitinib-indirect",
        statement: "No randomised trial in this evidence compares cabozantinib with sunitinib for pancreatic neuroendocrine tumours. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "neuroendocrine",
          netSetting: ["unresectable-progressive", "metastatic-progressive"],
          netPrimary: ["pancreas"],
          netGrade: ["grade-1", "grade-2"],
          netCabinetPrior: ["qualifying-prior-therapy"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: ["cabozantinib"],
        comparator: ["sunitinib"],
        premises: ["net-cabinet-p-pfs", "net-sun-investigator-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both placebo comparisons must hold after qualifying prior therapy in the same tumour grades and sites, with similar progression assessments.",
            from: ["net-cabinet-p-pfs", "net-sun-investigator-pfs"],
            bridges: ["intervention", "comparator", "netGrade", "netCabinetPrior"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CABINET required prior therapy. If prior treatment changes sensitivity to sunitinib, the wider sunitinib result may not apply after those treatments.",
              basis: {
                claim: "net-cabinet-p-pfs"
              }
            }
          }
        ]
      },
    ],
    "all-treatment": [
      // all-blina-relapse vs all-brexu
      {
        id: "all-blina-vs-brexu-indirect",
        statement: "No randomised trial in this evidence compares blinatumomab with brexucabtagene autoleucel in adults with relapsed or resistant B-cell leukaemia. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "all-leukemia",
          allSetting: ["relapsed-refractory"],
          allLineage: ["b-cell"],
          allPhStatus: ["ph-negative"],
          allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["blinatumomab"],
        comparator: ["brexucabtagene-autoleucel"],
        premises: ["all-tower-os", "all-zuma3-os", "all-no-cart-antibody"],
        absencePremises: ["all-no-cart-antibody"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both survival estimates must apply to similarly pretreated Philadelphia-negative adults and start at the same treatment decision.",
            from: ["all-tower-os", "all-zuma3-os"],
            bridges: ["comparator", "allPhStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The CAR T-cell estimate counts treated adults. Excluding people who deteriorate before infusion could make survival appear longer.",
              basis: {
                claim: "all-zuma3-os"
              }
            }
          }
        ]
      },
      // all-brexu vs all-tisa
      {
        id: "all-brexu-vs-tisa-indirect",
        statement: "No randomised trial in this evidence compares brexucabtagene autoleucel with tisagenlecleucel in young adults. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "all-leukemia",
          allSetting: ["relapsed-refractory"],
          allLineage: ["b-cell"],
          allAge: ["18-to-24", "25"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["brexucabtagene-autoleucel"],
        comparator: ["tisagenlecleucel"],
        premises: ["all-zuma3-os-5y", "all-eliana-os-5y"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both long-term survival estimates must hold in the overlapping young adult age range with similar prior therapy and handling of subsequent transplant.",
            from: ["all-zuma3-os-5y", "all-eliana-os-5y"],
            bridges: ["allAge"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ELIANA survival changed when follow-up stopped at transplant. Different transplant practices could change the apparent ranking.",
              basis: {
                claim: "all-eliana-os-5y"
              }
            }
          }
        ]
      },
    ],
    "aml-mds-treatment": [
      // aml-venetoclax-azacitidine-unfit vs aml-venetoclax-low-dose-cytarabine
      {
        id: "aml-ven-aza-vs-ldac-indirect",
        statement: "No randomised trial in this evidence compares venetoclax plus azacitidine with venetoclax plus low-dose cytarabine. The separate trials cannot show which is more likely to lead to complete remission.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["less-fit", "not-fit"],
          amlSetting: ["newly-diagnosed"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["venetoclax", "azacitidine"],
        comparator: ["venetoclax", "cytarabine"],
        premises: ["aml-viale-a-remission", "aml-viale-c-remission"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Both trials must count complete remissions with or without full blood count recovery over comparable follow-up in people similarly unable to receive intensive chemotherapy.",
            from: ["aml-viale-a-remission", "aml-viale-c-remission"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The cytarabine trial updated its remission count with further follow-up. Unequal time to observe recovery could change the comparison.",
              basis: {
                claim: "aml-viale-c-remission"
              }
            }
          }
        ]
      },
      // aml-ivosidenib-azacitidine vs aml-venetoclax-low-dose-cytarabine
      {
        id: "aml-agi-vs-ven-ldac-indirect",
        statement: "No randomised trial in this evidence compares ivosidenib plus azacitidine with venetoclax plus low-dose cytarabine in IDH1-mutated leukaemia. The separate trials cannot show which keeps people alive and free of treatment failure or relapse for longer.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["less-fit", "not-fit"],
          idh1Mutation: ["mutant"],
          amlSetting: ["newly-diagnosed"]
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["ivosidenib", "azacitidine"],
        comparator: ["venetoclax", "cytarabine"],
        premises: ["aml-agile-efs", "aml-viale-c-efs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The cytarabine result must apply in IDH1-mutated disease, with equivalent event definitions and similar outcomes on the two different control regimens.",
            from: ["aml-agile-efs", "aml-viale-c-efs"],
            bridges: ["intervention", "comparator", "idh1Mutation"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The venetoclax trial used low-dose cytarabine alone as its reference. A difference from azacitidine alone could change the ranking even if both additions helped.",
              basis: {
                claim: "aml-viale-c-efs"
              }
            }
          }
        ]
      },
      // aml-quizartinib-chemotherapy vs aml-liposomal-chemotherapy
      {
        id: "aml-quiz-vs-cpx-indirect",
        statement: "No randomised trial in this evidence compares quizartinib plus standard chemotherapy with liposomal chemotherapy in high-risk or secondary AML with a FLT3-ITD mutation. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["fit"],
          amlSetting: ["newly-diagnosed"],
          flt3Status: ["itd-positive"],
          amlOrigin: ["high-risk-or-secondary"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["quizartinib", "cytarabine-7-3"],
        comparator: ["cpx-351"],
        premises: ["aml-quantum-first-os", "aml-cpx-351-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "Standard induction must be comparable and both survival effects must hold where the mutation and high-risk or secondary disease overlap.",
            from: ["aml-quantum-first-os", "aml-cpx-351-os"],
            bridges: ["intervention", "comparator", "flt3Status", "amlOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The liposomal chemotherapy result pools high-risk or secondary disease without isolating the mutation. Its effect may differ in mutation carriers.",
              basis: {
                claim: "aml-cpx-351-os"
              }
            }
          }
        ]
      },
    ],
    "rcc-treatment": [
      // opt-rcc-1l-nivolumab-ipilimumab vs opt-rcc-1l-pembrolizumab-axitinib
      {
        id: "rcc-nivo-ipi-vs-pembro-axi-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus ipilimumab with pembrolizumab plus axitinib for kidney cancer with intermediate or poor risk. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          imdcRisk: ["intermediate", "poor"],
          rccHistology: ["clear-cell"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: ["pembrolizumab", "axitinib"],
        premises: [
          "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor",
          "rcc-1l-pembrolizumab-axitinib-os-trend",
          "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head"
        ],
        absencePremises: ["rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The effect against sunitinib must apply at intermediate or poor risk in both trials over comparable follow-up.",
            from: ["rcc-1l-nivolumab-ipilimumab-os-intermediate-poor", "rcc-1l-pembrolizumab-axitinib-os-trend"],
            bridges: ["intervention", "comparator", "imdcRisk"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pembrolizumab and axitinib estimate includes favourable risk disease. A different effect there could change the combined survival result.",
              basis: {
                claim: "rcc-1l-pembrolizumab-axitinib-os-trend"
              }
            }
          }
        ]
      },
      // opt-rcc-1l-pembrolizumab-axitinib vs opt-rcc-1l-lenvatinib-pembrolizumab
      {
        id: "rcc-pembro-axi-vs-len-indirect",
        statement: "No randomised trial in this evidence compares axitinib with lenvatinib when each is given with pembrolizumab. The separate trials cannot show which helps people live longer.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          rccHistology: ["clear-cell"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["pembrolizumab", "axitinib"],
        comparator: ["lenvatinib", "pembrolizumab"],
        premises: ["rcc-1l-pembrolizumab-axitinib-os-trend", "rcc-1l-lenvatinib-pembrolizumab-os"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The trials must weight risk groups similarly and compare survival against sunitinib over similar follow-up.",
            from: ["rcc-1l-pembrolizumab-axitinib-os-trend", "rcc-1l-lenvatinib-pembrolizumab-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The lenvatinib analysis combines risk groups. A different mix of baseline risks could shift the overall effect against sunitinib.",
              basis: {
                claim: "rcc-1l-lenvatinib-pembrolizumab-os"
              }
            }
          }
        ]
      },
    ],
    "hodgkin-lymphoma": [
      // chl-brecadd vs chl-bv-avd
      {
        id: "chl-brecadd-vs-bv-avd-indirect",
        statement: "No randomised trial in this evidence compares PET-guided BrECADD with brentuximab vedotin plus AVD. The separate trials cannot show which gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "hodgkin-lymphoma",
          clinicalStage: ["III", "IV"],
          chlSetting: ["advanced-untreated"],
          chlAge: ["18-60"],
          performanceStatus: ["0-1", "2"]
        },
        outcome: {
          endpoint: "progression-free-survival"
        },
        intervention: [
          {
            kind: "strategy",
            id: "pet-guided-brecadd"
          }
        ],
        comparator: ["brentuximab-vedotin", "doxorubicin", "vinblastine", "dacarbazine"],
        premises: ["chl-hd21-pfs", "chl-echelon-pfs"],
        assumptions: [
          {
            id: "comparable-results",
            kind: "effect-homogeneity",
            statement: "The two control regimens must offer comparable disease control and both effects must apply in the younger age range eligible for PET-guided treatment.",
            from: ["chl-hd21-pfs", "chl-echelon-pfs"],
            bridges: ["intervention", "comparator", "chlAge", "performanceStatus"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The brentuximab trial used ABVD as its reference. If escalated BEACOPP controls disease differently, the gains against these controls cannot rank the treatments.",
              basis: {
                claim: "chl-echelon-pfs"
              }
            }
          }
        ]
      },
    ],
  }
});
