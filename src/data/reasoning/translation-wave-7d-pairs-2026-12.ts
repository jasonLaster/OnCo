import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

export const translationWave7dPairs = defineTranslationWave({
  wave: "translation-wave-7d-pairs-2026-12",
  slices: {
    "salivary-gland": [
      // sgc-cab vs sgc-enza
      {
        id: "sgc-cab-vs-enza-indirect",
        statement: "No randomised trial in this evidence compares leuprorelin plus bicalutamide with enzalutamide alone. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct", "other-non-acc"],
          salivaryAr: ["positive"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["leuprolide", "bicalutamide"],
        comparator: ["enzalutamide"],
        premises: ["sgc-cab", "sgc-enza"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing response rates assumes similar androgen sensitivity and the same rules for confirming shrinkage.",
          from: ["sgc-cab", "sgc-enza"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Alliance required confirmation under its protocol. Responses counted in the Fushimi study might not meet that test.",
            basis: {
              claim: "sgc-enza"
            }
          }
        }],
        regimen: "leuprorelin plus bicalutamide versus enzalutamide alone"
      },
      // sgc-cab vs sgc-doc
      {
        id: "sgc-cab-vs-doc-indirect",
        statement: "No randomised trial in this evidence compares leuprorelin plus bicalutamide with trastuzumab plus docetaxel for salivary duct cancer with both hormone and HER2 targets. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct"],
          salivaryAr: ["positive"],
          salivaryHer2: ["ihc", "amplified", "both"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["leuprolide", "bicalutamide"],
        comparator: ["trastuzumab", "docetaxel"],
        premises: ["sgc-cab", "sgc-doc"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing shrinkage assumes the response to androgen blockade persists in HER2-positive duct cancer and the HER2 treatment works similarly in androgen receptor-positive tumours.",
          from: ["sgc-cab", "sgc-doc"],
          bridges: ["regimen", "salivarySetting", "salivaryHer2", "salivaryAr"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The docetaxel combination result selects for HER2. It does not isolate tumours that also express androgen receptors.",
            basis: {
              claim: "sgc-doc"
            }
          }
        }],
        regimen: "leuprorelin plus bicalutamide versus trastuzumab plus docetaxel for salivary duct cancer with both hormone and HER2 targets"
      },
      // sgc-cab vs sgc-tdm
      {
        id: "sgc-cab-vs-tdm-indirect",
        statement: "No randomised trial in this evidence compares leuprorelin plus bicalutamide with trastuzumab emtansine for salivary duct cancer with both hormone and HER2 targets. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct"],
          salivaryAr: ["positive"],
          salivaryHer2: ["amplified", "both"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["leuprolide", "bicalutamide"],
        comparator: ["trastuzumab-emtansine"],
        premises: ["sgc-cab", "sgc-tdm"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing shrinkage assumes the response to androgen blockade persists in HER2-positive duct cancer and the HER2 treatment works similarly in androgen receptor-positive tumours.",
          from: ["sgc-cab", "sgc-tdm"],
          bridges: ["regimen", "salivarySetting", "salivaryHer2", "salivaryAr"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The basket trial reports HER2-amplified salivary cancers together. The response in androgen receptor-positive duct cancers could differ.",
            basis: {
              claim: "sgc-tdm"
            }
          }
        }],
        regimen: "leuprorelin plus bicalutamide versus trastuzumab emtansine for salivary duct cancer with both hormone and HER2 targets"
      },
      // sgc-enza vs sgc-doc
      {
        id: "sgc-enza-vs-doc-indirect",
        statement: "No randomised trial in this evidence compares enzalutamide with trastuzumab plus docetaxel for salivary duct cancer with both hormone and HER2 targets. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct"],
          salivaryAr: ["positive"],
          salivaryHer2: ["ihc", "amplified", "both"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["enzalutamide"],
        comparator: ["trastuzumab", "docetaxel"],
        premises: ["sgc-enza", "sgc-doc"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing shrinkage assumes the response to androgen blockade persists in HER2-positive duct cancer and the HER2 treatment works similarly in androgen receptor-positive tumours.",
          from: ["sgc-enza", "sgc-doc"],
          bridges: ["regimen", "salivarySetting", "salivaryHer2", "salivaryAr"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The docetaxel combination result selects for HER2. It does not isolate tumours that also express androgen receptors.",
            basis: {
              claim: "sgc-doc"
            }
          }
        }],
        regimen: "enzalutamide versus trastuzumab plus docetaxel for salivary duct cancer with both hormone and HER2 targets"
      },
      // sgc-enza vs sgc-tdm
      {
        id: "sgc-enza-vs-tdm-indirect",
        statement: "No randomised trial in this evidence compares enzalutamide with trastuzumab emtansine for salivary duct cancer with both hormone and HER2 targets. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct"],
          salivaryAr: ["positive"],
          salivaryHer2: ["amplified", "both"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["enzalutamide"],
        comparator: ["trastuzumab-emtansine"],
        premises: ["sgc-enza", "sgc-tdm"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing shrinkage assumes the response to androgen blockade persists in HER2-positive duct cancer and the HER2 treatment works similarly in androgen receptor-positive tumours.",
          from: ["sgc-enza", "sgc-tdm"],
          bridges: ["regimen", "salivarySetting", "salivaryHer2", "salivaryAr"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The basket trial reports HER2-amplified salivary cancers together. The response in androgen receptor-positive duct cancers could differ.",
            basis: {
              claim: "sgc-tdm"
            }
          }
        }],
        regimen: "enzalutamide versus trastuzumab emtansine for salivary duct cancer with both hormone and HER2 targets"
      },
      // sgc-doc vs sgc-tdm
      {
        id: "sgc-doc-vs-tdm-indirect",
        statement: "No randomised trial in this evidence compares trastuzumab plus docetaxel with trastuzumab emtansine for salivary duct cancer. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct"],
          salivaryHer2: ["amplified", "both"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["trastuzumab", "docetaxel"],
        comparator: ["trastuzumab-emtansine"],
        premises: ["sgc-doc", "sgc-tdm"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both response rates would need to apply to duct cancers with HER2 amplification at the same point in treatment.",
          from: ["sgc-doc", "sgc-tdm"],
          bridges: ["regimen", "salivaryHer2", "salivarySetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The basket trial selected amplified cancers across salivary histologies. Duct cancers alone could respond differently.",
            basis: {
              claim: "sgc-tdm"
            }
          }
        }],
        regimen: "trastuzumab plus docetaxel versus trastuzumab emtansine for salivary duct cancer"
      },
      // sgc-laro vs sgc-entre
      {
        id: "sgc-laro-vs-entre-indirect",
        statement: "No randomised trial in this evidence compares larotrectinib with entrectinib for secretory salivary cancer with an NTRK fusion. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["secretory"],
          salivaryNtrk: ["fusion"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["larotrectinib"],
        comparator: ["entrectinib"],
        premises: ["sgc-laro", "sgc-entre"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "The pooled larotrectinib response would need to hold in secretory carcinoma under the same review rules as for entrectinib.",
          from: ["sgc-laro", "sgc-entre"],
          bridges: ["regimen", "salivarySetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The larotrectinib estimate covers the pooled salivary group and does not isolate secretory carcinoma.",
            basis: {
              claim: "sgc-laro"
            }
          }
        }],
        regimen: "larotrectinib versus entrectinib for secretory salivary cancer with an NTRK fusion"
      },
      // sgc-len vs sgc-axi
      {
        id: "sgc-len-vs-axi-indirect",
        statement: "No randomised trial in this evidence compares lenvatinib with axitinib for adenoid cystic carcinoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["acc-progressive", "acc-symptoms"]
        },
        outcome: {
          endpoint: "partial-response"
        },
        intervention: ["lenvatinib"],
        comparator: ["axitinib"],
        premises: ["sgc-len", "sgc-axi"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing confirmed partial responses assumes similar recent growth and the same rules for including patients in the analysis.",
          from: ["sgc-len", "sgc-axi"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The lenvatinib rate includes only evaluable participants. Leaving out people without a follow-up assessment could change the ranking.",
            basis: {
              claim: "sgc-len"
            }
          }
        }],
        regimen: "lenvatinib versus axitinib for adenoid cystic carcinoma"
      },
    ],
    "nmibc-treatment": [
      // nmibc-pembro vs nmibc-nado
      {
        id: "nmibc-pembro-vs-nado-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with nadofaragene firadenovec for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"],
          nmibcSurgery: ["declined", "unfit"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["nadofaragene-firadenovec"],
        premises: ["nmibc-pembro", "nmibc-nado"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need to have declined surgery or been unfit for it, with complete response measured at the same follow-up visit.",
          from: ["nmibc-pembro", "nmibc-nado"],
          bridges: ["regimen", "nmibcSurgery"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "A response occurring before the scheduled assessment could count for nadofaragene even if disease had returned by that visit.",
            basis: {
              claim: "nmibc-nado"
            }
          }
        }],
        regimen: "pembrolizumab versus nadofaragene firadenovec for bladder carcinoma in situ after BCG"
      },
      // nmibc-pembro vs nmibc-quilt
      {
        id: "nmibc-pembro-vs-quilt-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with nogapendekin alfa inbakicept plus BCG for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"],
          nmibcSurgery: ["declined", "unfit"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["nogapendekin-alfa", "bcg-intravesical"],
        premises: ["nmibc-pembro", "nmibc-quilt"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need to have declined surgery or been unfit for it, with complete response measured at the same follow-up visit.",
          from: ["nmibc-pembro", "nmibc-quilt"],
          bridges: ["regimen", "nmibcSurgery"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The published combination cohort gives a response count without isolating responses at the early assessment.",
            basis: {
              claim: "nmibc-quilt"
            }
          }
        }],
        regimen: "pembrolizumab versus nogapendekin alfa inbakicept plus BCG for bladder carcinoma in situ after BCG"
      },
      // nmibc-pembro vs nmibc-device
      {
        id: "nmibc-pembro-vs-device-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with the gemcitabine bladder device for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"],
          nmibcSurgery: ["declined", "unfit"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["tar-200"],
        premises: ["nmibc-pembro", "p14-gu-sun-c2-cr-claim"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need to have declined surgery or been unfit for it, with complete response measured at the same follow-up visit.",
          from: ["nmibc-pembro", "p14-gu-sun-c2-cr-claim"],
          bridges: ["regimen", "nmibcRisk", "nmibcBcgStatus", "nmibcSurgery"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Central review confirmed responses to the device. A different review process could classify the same findings differently.",
            basis: {
              claim: "p14-gu-sun-c2-cr-claim"
            }
          }
        }],
        regimen: "pembrolizumab versus the gemcitabine bladder device for bladder carcinoma in situ after BCG"
      },
      // nmibc-pembro vs nmibc-bond
      {
        id: "nmibc-pembro-vs-bond-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with cretostimogene for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"],
          nmibcSurgery: ["declined", "unfit"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["pembrolizumab"],
        comparator: ["cretostimogene"],
        premises: ["nmibc-pembro", "nmibc-bond"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need to have declined surgery or been unfit for it, with complete response measured at the same follow-up visit.",
          from: ["nmibc-pembro", "nmibc-bond"],
          bridges: ["regimen", "nmibcSurgery"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Cretostimogene counts responses at any point among evaluable patients. Later responses or missing assessments could change the comparison.",
            basis: {
              claim: "nmibc-bond"
            }
          }
        }],
        regimen: "pembrolizumab versus cretostimogene for bladder carcinoma in situ after BCG"
      },
      // nmibc-nado vs nmibc-quilt
      {
        id: "nmibc-nado-vs-quilt-indirect",
        statement: "No randomised trial in this evidence compares nadofaragene firadenovec with nogapendekin alfa inbakicept plus BCG for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["nadofaragene-firadenovec"],
        comparator: ["nogapendekin-alfa", "bcg-intravesical"],
        premises: ["nmibc-nado", "nmibc-quilt"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need comparable disease after BCG and the same opportunity to respond within the early nadofaragene assessment window.",
          from: ["nmibc-nado", "nmibc-quilt"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The published combination cohort gives a response count without isolating responses at the early assessment.",
            basis: {
              claim: "nmibc-quilt"
            }
          }
        }],
        regimen: "nadofaragene firadenovec versus nogapendekin alfa inbakicept plus BCG for bladder carcinoma in situ after BCG"
      },
      // nmibc-nado vs nmibc-device
      {
        id: "nmibc-nado-vs-device-indirect",
        statement: "No randomised trial in this evidence compares nadofaragene firadenovec with the gemcitabine bladder device for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["nadofaragene-firadenovec"],
        comparator: ["tar-200"],
        premises: ["nmibc-nado", "p14-gu-sun-c2-cr-claim"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need comparable disease after BCG and the same opportunity to respond within the early nadofaragene assessment window.",
          from: ["nmibc-nado", "p14-gu-sun-c2-cr-claim"],
          bridges: ["regimen", "nmibcRisk", "nmibcBcgStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Central review confirmed responses to the device. A different review process could classify the same findings differently.",
            basis: {
              claim: "p14-gu-sun-c2-cr-claim"
            }
          }
        }],
        regimen: "nadofaragene firadenovec versus the gemcitabine bladder device for bladder carcinoma in situ after BCG"
      },
      // nmibc-nado vs nmibc-bond
      {
        id: "nmibc-nado-vs-bond-indirect",
        statement: "No randomised trial in this evidence compares nadofaragene firadenovec with cretostimogene for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["nadofaragene-firadenovec"],
        comparator: ["cretostimogene"],
        premises: ["nmibc-nado", "nmibc-bond"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both groups would need comparable disease after BCG and the same opportunity to respond within the early nadofaragene assessment window.",
          from: ["nmibc-nado", "nmibc-bond"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Cretostimogene counts responses at any point among evaluable patients. Later responses or missing assessments could change the comparison.",
            basis: {
              claim: "nmibc-bond"
            }
          }
        }],
        regimen: "nadofaragene firadenovec versus cretostimogene for bladder carcinoma in situ after BCG"
      },
      // nmibc-quilt vs nmibc-device
      {
        id: "nmibc-quilt-vs-device-indirect",
        statement: "No randomised trial in this evidence compares nogapendekin alfa inbakicept plus BCG with the gemcitabine bladder device for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["nogapendekin-alfa", "bcg-intravesical"],
        comparator: ["tar-200"],
        premises: ["nmibc-quilt", "p14-gu-sun-c2-cr-claim"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "The BCG combination cohort and the other study would need the same follow-up window and criteria for confirming that no cancer remained.",
          from: ["nmibc-quilt", "p14-gu-sun-c2-cr-claim"],
          bridges: ["regimen", "nmibcRisk", "nmibcBcgStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Central review confirmed responses to the device. A different review process could classify the same findings differently.",
            basis: {
              claim: "p14-gu-sun-c2-cr-claim"
            }
          }
        }],
        regimen: "nogapendekin alfa inbakicept plus BCG versus the gemcitabine bladder device for bladder carcinoma in situ after BCG"
      },
      // nmibc-quilt vs nmibc-bond
      {
        id: "nmibc-quilt-vs-bond-indirect",
        statement: "No randomised trial in this evidence compares nogapendekin alfa inbakicept plus BCG with cretostimogene for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["nogapendekin-alfa", "bcg-intravesical"],
        comparator: ["cretostimogene"],
        premises: ["nmibc-quilt", "nmibc-bond"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "The BCG combination cohort and the other study would need the same follow-up window and criteria for confirming that no cancer remained.",
          from: ["nmibc-quilt", "nmibc-bond"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Cretostimogene counts responses at any point among evaluable patients. Later responses or missing assessments could change the comparison.",
            basis: {
              claim: "nmibc-bond"
            }
          }
        }],
        regimen: "nogapendekin alfa inbakicept plus BCG versus cretostimogene for bladder carcinoma in situ after BCG"
      },
      // nmibc-device vs nmibc-bond
      {
        id: "nmibc-device-vs-bond-indirect",
        statement: "No randomised trial in this evidence compares the gemcitabine bladder device with cretostimogene for bladder carcinoma in situ after BCG. The separate studies cannot show which treatment is more likely to lead to a complete response.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["unresponsive-cis"]
        },
        outcome: {
          endpoint: "complete-response"
        },
        intervention: ["tar-200"],
        comparator: ["cretostimogene"],
        premises: ["p14-gu-sun-c2-cr-claim", "nmibc-bond"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both studies would need to count the same patients and apply central review over the same period.",
          from: ["p14-gu-sun-c2-cr-claim", "nmibc-bond"],
          bridges: ["regimen", "nmibcRisk", "nmibcBcgStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Cretostimogene counts responses at any point among evaluable patients. Later responses or missing assessments could change the comparison.",
            basis: {
              claim: "nmibc-bond"
            }
          }
        }],
        regimen: "the gemcitabine bladder device versus cretostimogene for bladder carcinoma in situ after BCG"
      },
    ],
    "mpn-treatment": [
      // mpn-ruxolitinib-myelofibrosis vs mpn-fedratinib-first-line
      {
        id: "mpn-ruxolitinib-vs-fedratinib-indirect",
        statement: "No randomised trial in this evidence compares ruxolitinib with fedratinib as the first treatment targeting JAK in myelofibrosis. The separate studies cannot show which treatment is more likely to shrink an enlarged spleen.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-2", "high"],
          mfPriorJak: ["naive"],
          mfPlatelets: ["50-to-99", "100-or-more"]
        },
        outcome: {
          endpoint: "spleen-volume-response"
        },
        intervention: ["ruxolitinib"],
        comparator: ["fedratinib"],
        premises: ["mpn-comfort-spleen", "mpn-jakarta-spleen"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using placebo as a reference assumes comparable platelet counts and matching assessment and confirmation times for spleen shrinkage.",
          from: ["mpn-comfort-spleen", "mpn-jakarta-spleen"],
          bridges: ["intervention", "comparator", "mfPlatelets"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "JAKARTA reports separate responses by dose. Neither rate alone establishes a comparison at the COMFORT assessment time.",
            basis: {
              claim: "mpn-jakarta-spleen"
            }
          }
        }]
      },
      // mpn-pelabresib-ruxolitinib vs mpn-fedratinib-first-line
      {
        id: "mpn-pelabresib-vs-fedratinib-indirect",
        statement: "No randomised trial in this evidence compares pelabresib plus ruxolitinib with fedratinib as the first treatment targeting JAK in myelofibrosis. The separate studies cannot show which treatment is more likely to shrink an enlarged spleen.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-2", "high"],
          mfPlatelets: ["100-or-more"],
          mfPriorJak: ["naive"]
        },
        outcome: {
          endpoint: "spleen-volume-response"
        },
        intervention: ["pelabresib", "ruxolitinib"],
        comparator: ["fedratinib"],
        premises: ["mpn-manifest-spleen", "mpn-jakarta-spleen"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that the effect of ruxolitinib alone relative to placebo is known in the same higher-risk group with adequate platelets.",
          from: ["mpn-manifest-spleen", "mpn-jakarta-spleen"],
          bridges: ["intervention", "comparator", "mfRisk", "mfPlatelets"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The combination trial measures the gain over ruxolitinib. That gain leaves the effect of ruxolitinib itself against placebo unknown.",
            basis: {
              claim: "mpn-manifest-spleen"
            }
          }
        }]
      },
      // mpn-pelabresib-ruxolitinib vs mpn-momelotinib
      {
        id: "mpn-pelabresib-vs-momelotinib-indirect",
        statement: "No randomised trial in this evidence compares pelabresib plus ruxolitinib with momelotinib as the first treatment targeting JAK in myelofibrosis. The separate studies cannot show which treatment is more likely to shrink an enlarged spleen.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-1", "intermediate-2", "high"],
          mfPlatelets: ["100-or-more"],
          mfPriorJak: ["naive"],
          mfAnaemia: ["anaemic"]
        },
        outcome: {
          endpoint: "spleen-volume-response"
        },
        intervention: ["pelabresib", "ruxolitinib"],
        comparator: ["momelotinib"],
        premises: ["mpn-manifest-spleen", "mpn-simplify1-spleen"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using ruxolitinib as a reference assumes comparable spleen responses in people with anaemia and platelet counts eligible for the combination.",
          from: ["mpn-manifest-spleen", "mpn-simplify1-spleen"],
          bridges: ["intervention", "comparator", "mfAnaemia", "mfPlatelets"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Passing a non-inferiority test against ruxolitinib leaves uncertainty about the size of the difference from ruxolitinib.",
            basis: {
              claim: "mpn-simplify1-spleen"
            }
          }
        }]
      },
      // mpn-fedratinib-first-line vs mpn-momelotinib
      {
        id: "mpn-fedratinib-vs-momelotinib-indirect",
        statement: "No randomised trial in this evidence compares fedratinib with momelotinib as the first treatment targeting JAK in myelofibrosis. The separate studies cannot show which treatment is more likely to shrink an enlarged spleen.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-2", "high"],
          mfPlatelets: ["50-to-99", "100-or-more"],
          mfPriorJak: ["naive"],
          mfAnaemia: ["anaemic"]
        },
        outcome: {
          endpoint: "spleen-volume-response"
        },
        intervention: ["fedratinib"],
        comparator: ["momelotinib"],
        premises: ["mpn-jakarta-spleen", "mpn-simplify1-spleen"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that the difference between ruxolitinib and placebo can be accounted for in higher-risk patients with anaemia.",
          from: ["mpn-jakarta-spleen", "mpn-simplify1-spleen"],
          bridges: ["intervention", "comparator", "mfAnaemia", "mfRisk"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "SIMPLIFY tested momelotinib against active ruxolitinib. Its non-inferiority finding cannot supply a placebo comparison.",
            basis: {
              claim: "mpn-simplify1-spleen"
            }
          }
        }]
      },
      // mpn-fedratinib vs mpn-momelotinib
      {
        id: "mpn-fedratinib-vs-momelotinib-after-rux-indirect",
        statement: "No randomised trial in this evidence compares fedratinib with momelotinib after ruxolitinib. The separate studies cannot show which treatment is more likely to ease symptoms.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-2", "high"],
          mfPlatelets: ["50-to-99", "100-or-more"],
          mfPriorJak: ["exposed"],
          mfAnaemia: ["anaemic"]
        },
        outcome: {
          endpoint: "quality-of-life"
        },
        intervention: ["fedratinib"],
        comparator: ["momelotinib"],
        premises: ["mpn-jakarta2-symptoms", "mpn-momentum-symptoms"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both symptom results would need to apply to people with anaemia after ruxolitinib failure, with similar symptom burden and assessment times.",
          from: ["mpn-jakarta2-symptoms", "mpn-momentum-symptoms"],
          bridges: ["intervention", "comparator", "mfRisk", "mfAnaemia", "mfPlatelets"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "JAKARTA2 enrolled people with resistance or intolerance and had no control group. Their symptoms could change differently from those in the anaemia trial.",
            basis: {
              claim: "mpn-jakarta2-symptoms"
            }
          }
        }]
      },
    ],
    "metastatic-prostate": [
      // mprost-adt-docetaxel vs mprost-adt-enzalutamide
      {
        id: "mprost-docetaxel-vs-enzalutamide-indirect",
        statement: "No randomised trial in this evidence compares docetaxel with enzalutamide alongside hormone suppression for widespread hormone-sensitive prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          metastaticVolume: ["high"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["docetaxel"],
        comparator: ["enzalutamide"],
        premises: ["mprost-chaarted-high-volume", "mprost-arches-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using hormone suppression as the reference assumes the enzalutamide effect holds for high-volume disease with similar access to later treatments.",
          from: ["mprost-chaarted-high-volume", "mprost-arches-os"],
          bridges: ["intervention", "comparator", "metastaticVolume"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The CHAARTED estimate is specific to high-volume disease. The broader hormone drug estimate could hide a different effect at that volume.",
            basis: {
              claim: "mprost-chaarted-high-volume"
            }
          }
        }]
      },
      // mprost-adt-docetaxel vs mprost-adt-apalutamide
      {
        id: "mprost-docetaxel-vs-apalutamide-indirect",
        statement: "No randomised trial in this evidence compares docetaxel with apalutamide alongside hormone suppression for widespread hormone-sensitive prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          metastaticVolume: ["high"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["docetaxel"],
        comparator: ["apalutamide"],
        premises: ["mprost-chaarted-high-volume", "mprost-titan-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using hormone suppression as the reference assumes the apalutamide effect holds for high-volume disease with similar access to later treatments.",
          from: ["mprost-chaarted-high-volume", "mprost-titan-os"],
          bridges: ["intervention", "comparator", "metastaticVolume"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The CHAARTED estimate is specific to high-volume disease. The broader hormone drug estimate could hide a different effect at that volume.",
            basis: {
              claim: "mprost-chaarted-high-volume"
            }
          }
        }]
      },
      // mprost-adt-abiraterone vs mprost-triplet-darolutamide
      {
        id: "mprost-abiraterone-vs-darolutamide-triplet-indirect",
        statement: "No randomised trial in this evidence compares abiraterone without chemotherapy against darolutamide plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          mhspcPresentation: ["de-novo"],
          latitudeRisk: ["high"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["abiraterone"],
        comparator: ["darolutamide", "docetaxel"],
        premises: ["mprost-latitude-os", "mprost-arasens-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of darolutamide in newly diagnosed high-risk disease.",
          from: ["mprost-latitude-os", "mprost-arasens-os"],
          bridges: ["intervention", "comparator", "mhspcPresentation", "latitudeRisk"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "ARASENS kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to abiraterone.",
            basis: {
              claim: "mprost-arasens-os"
            }
          }
        }]
      },
      // mprost-adt-abiraterone vs mprost-triplet-abiraterone
      {
        id: "mprost-abiraterone-vs-abiraterone-triplet-indirect",
        statement: "No randomised trial in this evidence compares abiraterone without chemotherapy against abiraterone plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          mhspcPresentation: ["de-novo"],
          latitudeRisk: ["high"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["abiraterone"],
        comparator: ["abiraterone", "docetaxel"],
        premises: ["mprost-latitude-os", "mprost-peace1-os", "mprost-no-triplet-vs-arpi-doublet"],
        absencePremises: ["mprost-no-triplet-vs-arpi-doublet"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of abiraterone in newly diagnosed high-risk disease.",
          from: ["mprost-latitude-os", "mprost-peace1-os"],
          bridges: ["intervention", "comparator", "latitudeRisk"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The PEACE-1 analysis kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to abiraterone.",
            basis: {
              claim: "mprost-peace1-os"
            }
          }
        }]
      },
      // mprost-adt-enzalutamide vs mprost-triplet-darolutamide
      {
        id: "mprost-enzalutamide-vs-darolutamide-triplet-indirect",
        statement: "No randomised trial in this evidence compares enzalutamide without chemotherapy against darolutamide plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["enzalutamide"],
        comparator: ["darolutamide", "docetaxel"],
        premises: ["mprost-arches-os", "mprost-arasens-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of darolutamide among people fit enough for chemotherapy.",
          from: ["mprost-arches-os", "mprost-arasens-os"],
          bridges: ["intervention", "comparator"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "ARASENS kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to enzalutamide.",
            basis: {
              claim: "mprost-arasens-os"
            }
          }
        }]
      },
      // mprost-adt-enzalutamide vs mprost-triplet-abiraterone
      {
        id: "mprost-enzalutamide-vs-abiraterone-triplet-indirect",
        statement: "No randomised trial in this evidence compares enzalutamide without chemotherapy against abiraterone plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          mhspcPresentation: ["de-novo"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["enzalutamide"],
        comparator: ["abiraterone", "docetaxel"],
        premises: ["mprost-arches-os", "mprost-peace1-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of abiraterone in newly diagnosed metastatic disease.",
          from: ["mprost-arches-os", "mprost-peace1-os"],
          bridges: ["intervention", "comparator", "mhspcPresentation"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The PEACE-1 analysis kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to enzalutamide.",
            basis: {
              claim: "mprost-peace1-os"
            }
          }
        }]
      },
      // mprost-adt-apalutamide vs mprost-triplet-darolutamide
      {
        id: "mprost-apalutamide-vs-darolutamide-triplet-indirect",
        statement: "No randomised trial in this evidence compares apalutamide without chemotherapy against darolutamide plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["apalutamide"],
        comparator: ["darolutamide", "docetaxel"],
        premises: ["mprost-titan-os", "mprost-arasens-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of darolutamide among people fit enough for chemotherapy.",
          from: ["mprost-titan-os", "mprost-arasens-os"],
          bridges: ["intervention", "comparator"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "ARASENS kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to apalutamide.",
            basis: {
              claim: "mprost-arasens-os"
            }
          }
        }]
      },
      // mprost-adt-apalutamide vs mprost-triplet-abiraterone
      {
        id: "mprost-apalutamide-vs-abiraterone-triplet-indirect",
        statement: "No randomised trial in this evidence compares apalutamide without chemotherapy against abiraterone plus docetaxel, both alongside hormone suppression for metastatic prostate cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mhspc"],
          mhspcPresentation: ["de-novo"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["apalutamide"],
        comparator: ["abiraterone", "docetaxel"],
        premises: ["mprost-titan-os", "mprost-peace1-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival contribution of docetaxel can be separated from that of abiraterone in newly diagnosed metastatic disease.",
          from: ["mprost-titan-os", "mprost-peace1-os"],
          bridges: ["intervention", "comparator", "mhspcPresentation"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The PEACE-1 analysis kept docetaxel in both groups. It cannot isolate what giving chemotherapy adds to apalutamide.",
            basis: {
              claim: "mprost-peace1-os"
            }
          }
        }]
      },
    ],
    "thymic-tumours": [
      // tet-cap vs tet-adoc
      {
        id: "tet-cap-vs-adoc-indirect",
        statement: "No randomised trial in this evidence compares CAP with ADOC chemotherapy for advanced thymoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "thymic-epithelial",
          thymicHistology: ["thymoma"],
          thymicSetting: ["advanced-first-line"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["cisplatin", "doxorubicin", "cyclophosphamide"],
        comparator: ["cisplatin", "doxorubicin", "cyclophosphamide", "vincristine"],
        premises: ["tet-cap-response", "tet-adoc-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Clinical responses in the older ADOC series would need to meet the CAP objective response criteria in comparable invasive thymomas.",
          from: ["tet-cap-response", "tet-adoc-response"],
          bridges: ["regimen", "thymicHistology", "thymicSetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The older series counted clinical responses. Reassessment under objective shrinkage rules could change that count.",
            basis: {
              claim: "tet-adoc-response"
            }
          }
        }],
        regimen: "CAP versus ADOC chemotherapy for advanced thymoma"
      },
      // tet-cap vs tet-doublet-t
      {
        id: "tet-cap-vs-lemma-t-indirect",
        statement: "No randomised trial in this evidence compares CAP chemotherapy with carboplatin plus paclitaxel for advanced thymoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "thymic-epithelial",
          thymicHistology: ["thymoma"],
          thymicSetting: ["advanced-first-line"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["cisplatin", "doxorubicin", "cyclophosphamide"],
        comparator: ["carboplatin", "paclitaxel"],
        premises: ["tet-cap-response", "tet-lemma-t-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both response estimates would need to apply to the same thymoma subtypes at initial treatment.",
          from: ["tet-cap-response", "tet-lemma-t-response"],
          bridges: ["regimen", "thymicHistology", "thymicSetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The CAP estimate includes a thymic carcinoma. Restricting the analysis to the eligible thymoma subtypes could change the response rate.",
            basis: {
              claim: "tet-cap-response"
            }
          }
        }],
        regimen: "CAP chemotherapy versus carboplatin plus paclitaxel for advanced thymoma"
      },
      // tet-adoc vs tet-doublet-t
      {
        id: "tet-adoc-vs-lemma-t-indirect",
        statement: "No randomised trial in this evidence compares ADOC chemotherapy with carboplatin plus paclitaxel for advanced thymoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "thymic-epithelial",
          thymicHistology: ["thymoma"],
          thymicSetting: ["advanced-first-line"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["cisplatin", "doxorubicin", "cyclophosphamide", "vincristine"],
        comparator: ["carboplatin", "paclitaxel"],
        premises: ["tet-adoc-response", "tet-lemma-t-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Clinical response in the older series would need to match objective response in the later study for the same mix of thymoma subtypes.",
          from: ["tet-adoc-response", "tet-lemma-t-response"],
          bridges: ["regimen"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The carboplatin study excluded a thymoma subtype that the older response estimate does not separate.",
            basis: {
              claim: "tet-lemma-t-response"
            }
          }
        }],
        regimen: "ADOC chemotherapy versus carboplatin plus paclitaxel for advanced thymoma"
      },
      // tet-lenvatinib vs tet-pembrolizumab
      {
        id: "tet-remora-vs-giaccone-indirect",
        statement: "No randomised trial in this evidence compares lenvatinib with pembrolizumab for previously treated thymic carcinoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "thymic-epithelial",
          thymicHistology: ["thymic-carcinoma"],
          thymicSetting: ["after-cisplatin", "after-other-platinum"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["lenvatinib"],
        comparator: ["pembrolizumab"],
        premises: ["tet-remora-response", "tet-giaccone-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing responses after platinum assumes similar previous treatment and that counting only partial responses leaves the ordering unchanged.",
          from: ["tet-remora-response", "tet-giaccone-response"],
          bridges: ["regimen", "thymicSetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "REMORA gives a partial response count. A broader response definition for pembrolizumab could favour it.",
            basis: {
              claim: "tet-remora-response"
            }
          }
        }],
        regimen: "lenvatinib versus pembrolizumab for previously treated thymic carcinoma"
      },
      // tet-sunitinib-c vs tet-pembrolizumab
      {
        id: "tet-thomas-c-vs-giaccone-indirect",
        statement: "No randomised trial in this evidence compares sunitinib with pembrolizumab for previously treated thymic carcinoma. The separate studies cannot show which treatment is more likely to shrink the tumour.",
        situation: {
          cancer: "thymic-epithelial",
          thymicHistology: ["thymic-carcinoma"],
          thymicSetting: ["after-cisplatin", "after-other-platinum"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["sunitinib"],
        comparator: ["pembrolizumab"],
        premises: ["tet-thomas-c-response", "tet-giaccone-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "After platinum, the patients assessed for partial response would need to represent all treated patients and capture comparable shrinkage.",
          from: ["tet-thomas-c-response", "tet-giaccone-response"],
          bridges: ["regimen", "thymicSetting"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The sunitinib rate counts partial responses among those assessed. Missing assessments could change the apparent response rate.",
            basis: {
              claim: "tet-thomas-c-response"
            }
          }
        }],
        regimen: "sunitinib versus pembrolizumab for previously treated thymic carcinoma"
      },
    ],
    "hcc-treatment": [
      // hcc-atezo-bev vs hcc-durvalumab
      {
        id: "hcc-im150-vs-durvalumab-indirect",
        statement: "No randomised trial in this evidence compares atezolizumab plus bevacizumab with durvalumab alone as first treatment for liver cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccVarices: ["screened-and-managed"],
          hccGiBleeding: ["none-within-year"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: ["durvalumab"],
        premises: ["hcc-im150-os", "hcc-durva-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using sorafenib as a reference assumes comparable liver function, screening for bleeding from enlarged veins and access to later treatments.",
          from: ["hcc-im150-os", "hcc-durva-os"],
          bridges: ["intervention", "comparator", "hccGiBleeding", "hccVarices"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Durvalumab met a secondary non-inferiority test. The range of effects allowed by that test leaves its ranking against the combination uncertain.",
            basis: {
              claim: "hcc-durva-os"
            }
          }
        }]
      },
      // hcc-atezo-bev vs hcc-lenvatinib
      {
        id: "hcc-im150-vs-lenvatinib-indirect",
        statement: "No randomised trial in this evidence compares atezolizumab plus bevacizumab with lenvatinib as first treatment for liver cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccVarices: ["screened-and-managed"],
          hccGiBleeding: ["over-28-days-to-six-months", "over-six-to-twelve-months", "none-within-year"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: ["lenvatinib"],
        premises: ["hcc-im150-os", "hcc-reflect-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using sorafenib as a reference assumes comparable liver function, screening for bleeding from enlarged veins and access to later treatments.",
          from: ["hcc-im150-os", "hcc-reflect-os"],
          bridges: ["intervention", "comparator", "hccGiBleeding", "hccVarices"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The updated combination result is descriptive. Comparing it with a non-inferiority finding for lenvatinib ignores uncertainty in both estimates.",
            basis: {
              claim: "hcc-im150-os"
            }
          }
        }]
      },
      // hcc-stride vs hcc-lenvatinib
      {
        id: "hcc-stride-vs-lenvatinib-indirect",
        statement: "No randomised trial in this evidence compares tremelimumab plus durvalumab with lenvatinib as first treatment for liver cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccGiBleeding: ["none-within-year"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["tremelimumab", "durvalumab"],
        comparator: ["lenvatinib"],
        premises: ["hcc-stride-os", "hcc-reflect-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using sorafenib as a reference assumes comparable liver function, recent bleeding history and access to later treatments.",
          from: ["hcc-stride-os", "hcc-reflect-os"],
          bridges: ["intervention", "comparator", "hccGiBleeding"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The combination study reports long-term survival. A shorter follow-up could miss late differences between treatments.",
            basis: {
              claim: "hcc-stride-os"
            }
          }
        }]
      },
      // hcc-durvalumab vs hcc-lenvatinib
      {
        id: "hcc-durva-vs-lenvatinib-indirect",
        statement: "No randomised trial in this evidence compares durvalumab alone with lenvatinib as first treatment for liver cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
          hccGiBleeding: ["none-within-year"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["durvalumab"],
        comparator: ["lenvatinib"],
        premises: ["hcc-durva-os", "hcc-reflect-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using sorafenib as a reference assumes comparable liver function, recent bleeding history and access to later treatments.",
          from: ["hcc-durva-os", "hcc-reflect-os"],
          bridges: ["intervention", "comparator", "hccGiBleeding"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "Even if each drug meets its own margin against sorafenib, the lenvatinib result allows differences that could change their order.",
            basis: {
              claim: "hcc-reflect-os"
            }
          }
        }]
      },
    ],
    "waldenstrom-treatment": [
      // wm-pirtobrutinib vs wm-venetoclax
      {
        id: "wm-pirtobrutinib-vs-venetoclax-indirect",
        statement: "No randomised trial in this evidence compares pirtobrutinib with venetoclax after a covalent BTK inhibitor for Waldenström disease. The separate studies cannot show which treatment is more likely to produce a response, and the venetoclax result includes people who had never taken a BTK inhibitor.",
        situation: {
          cancer: "waldenstrom",
          performanceStatus: ["0-1", "2"],
          wmSetting: ["relapsed-after-covalent-btk"],
          wmMyd88: ["l265p"]
        },
        outcome: {
          endpoint: "objective-response"
        },
        intervention: ["pirtobrutinib"],
        comparator: ["venetoclax"],
        premises: ["wm-bruin-response", "wm-venetoclax-response"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Both response rates would need to hold after prior BTK treatment in the same mutation and fitness groups with matching response criteria.",
          from: ["wm-bruin-response", "wm-venetoclax-response"],
          bridges: ["regimen", "wmMyd88", "performanceStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The venetoclax rate includes patients who had never received a BTK inhibitor. Their responses could drive the overall result.",
            basis: {
              claim: "wm-venetoclax-response"
            }
          }
        }],
        regimen: "pirtobrutinib versus venetoclax after a covalent BTK inhibitor for Waldenström disease"
      },
    ],
    "oesophageal-treatment": [
      // oes-pembro vs oes-nivo-chemo
      {
        id: "oes-pembro-vs-nivo-chemo-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus chemotherapy with nivolumab plus chemotherapy for advanced squamous cancer of the oesophagus. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
          oesophagealCps: ["1-to-9", "10-or-more"],
          pdl1TumourCells: ["1-to-49", "50-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
        comparator: ["nivolumab", "cisplatin", "fluorouracil"],
        premises: ["oes-key-positive-os", "oes-nc-pos"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that the combined score and tumour-cell staining identify patients with comparable treatment effects against the same chemotherapy.",
          from: ["oes-key-positive-os", "oes-nc-pos"],
          bridges: ["intervention", "comparator", "pdl1TumourCells", "oesophagealCps"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The nivolumab estimate uses staining on tumour cells. The result could change if eligibility also required a positive combined score.",
            basis: {
              claim: "oes-nc-pos"
            }
          }
        }]
      },
      // oes-pembro vs oes-tisle
      {
        id: "oes-pembro-vs-tisle-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab plus chemotherapy with tislelizumab plus chemotherapy for advanced squamous cancer of the oesophagus. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
          oesophagealCps: ["1-to-9", "10-or-more"],
          oesophagealTap: ["5-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
        comparator: ["tislelizumab", {"kind": "strategy", "id": "platinum-doublet"}],
        premises: ["oes-key-positive-os", "oes-rat-tap-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that the combined score and tumour area positivity identify patients with comparable treatment effects across platinum regimens.",
          from: ["oes-key-positive-os", "oes-rat-tap-os"],
          bridges: ["intervention", "comparator", "oesophagealTap", "oesophagealCps"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The area-based result does not separate patients who also meet the combined score threshold. The benefit in that overlap could differ.",
            basis: {
              claim: "oes-rat-tap-os"
            }
          }
        }]
      },
      // oes-nivo-chemo vs oes-tisle
      {
        id: "oes-nivo-chemo-vs-tisle-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus chemotherapy with tislelizumab plus chemotherapy for advanced squamous cancer of the oesophagus. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          pdl1TumourCells: ["1-to-49", "50-or-more"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
          oesophagealTap: ["5-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["nivolumab", "cisplatin", "fluorouracil"],
        comparator: ["tislelizumab", {"kind": "strategy", "id": "platinum-doublet"}],
        premises: ["oes-nc-pos", "oes-rat-tap-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that tumour-cell staining and tumour area positivity identify patients with comparable treatment effects across platinum regimens.",
          from: ["oes-nc-pos", "oes-rat-tap-os"],
          bridges: ["intervention", "comparator", "oesophagealTap", "pdl1TumourCells"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The area-based result does not separate patients who also meet the tumour-cell staining threshold. The benefit in that overlap could differ.",
            basis: {
              claim: "oes-rat-tap-os"
            }
          }
        }]
      },
      // oes-dual vs oes-tisle
      {
        id: "oes-dual-vs-tisle-indirect",
        statement: "No randomised trial in this evidence compares nivolumab plus ipilimumab with tislelizumab plus chemotherapy for advanced squamous cancer of the oesophagus. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          pdl1TumourCells: ["1-to-49", "50-or-more"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
          oesophagealTap: ["5-or-more"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: ["tislelizumab", {"kind": "strategy", "id": "platinum-doublet"}],
        premises: ["oes-ni-pos", "oes-rat-tap-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes that tumour-cell staining and tumour area positivity identify patients with comparable treatment effects across platinum regimens.",
          from: ["oes-ni-pos", "oes-rat-tap-os"],
          bridges: ["intervention", "comparator", "oesophagealTap", "pdl1TumourCells"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The area-based result does not separate patients who also meet the tumour-cell staining threshold. The benefit in that overlap could differ.",
            basis: {
              claim: "oes-rat-tap-os"
            }
          }
        }]
      },
    ],
    "gastric-gej-treatment": [
      // gge-nivolumab vs gge-zolbetuximab
      {
        id: "gge-nivolumab-vs-zolbetuximab-indirect",
        statement: "No randomised trial in this evidence compares nivolumab with zolbetuximab as additions to chemotherapy for stomach or junction cancer positive for both markers. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["negative"],
          gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
          cldn182: ["positive"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["nivolumab", "folfox", "capox"],
        comparator: ["zolbetuximab", "folfox", "capox"],
        premises: ["gge-cm-one-os", "gge-spot-os", "gge-glow-os", "gge-no-zol-vs-cm"],
        absencePremises: ["gge-no-zol-vs-cm"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival effects in each marker group persist in cancers positive for both PD-L1 and CLDN18.2 across both chemotherapy schedules.",
          from: ["gge-cm-one-os", "gge-spot-os", "gge-glow-os"],
          bridges: ["intervention", "comparator", "cldn182", "gastricCps"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The nivolumab estimate groups patients by combined score. It does not isolate those whose tumours also meet the claudin threshold.",
            basis: {
              claim: "gge-cm-one-os"
            }
          }
        }]
      },
      // gge-pembrolizumab vs gge-zolbetuximab
      {
        id: "gge-pembrolizumab-vs-zolbetuximab-indirect",
        statement: "No randomised trial in this evidence compares pembrolizumab with zolbetuximab as additions to chemotherapy for stomach or junction cancer positive for both markers. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["negative"],
          gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
          cldn182: ["positive"]
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization"
        },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil", "capox"],
        comparator: ["zolbetuximab", "folfox", "capox"],
        premises: ["gge-k859-one-os", "gge-spot-os", "gge-glow-os", "gge-no-zol-vs-k859"],
        absencePremises: ["gge-no-zol-vs-k859"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparison assumes the survival effects in each marker group persist in cancers positive for both PD-L1 and CLDN18.2 when restricted to the shared CAPOX regimen.",
          from: ["gge-k859-one-os", "gge-spot-os", "gge-glow-os"],
          bridges: ["intervention", "comparator", "cldn182", "gastricCps"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The pembrolizumab estimate groups patients by combined score. It does not isolate those whose tumours also meet the claudin threshold.",
            basis: {
              claim: "gge-k859-one-os"
            }
          }
        }]
      },
    ],
    "pancreatic-first": [
      // panc-postop-modified vs panc-postop-gemcap
      {
        id: "panc-adjuvant-folfirinox-vs-gemcap-indirect",
        statement: "No randomised trial in this evidence compares modified FOLFIRINOX with gemcitabine plus capecitabine after pancreatic cancer surgery. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "pancreatic",
          phase: ["adjuvant-after-primary-surgery"],
          performanceStatus: ["0-1"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["folfirinox"],
        comparator: ["gemcitabine", "capecitabine"],
        premises: ["panc-adjuvant-os", "panc-gemcap-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Using gemcitabine as a reference assumes comparable recovery from surgery, fitness and follow-up in both trials.",
          from: ["panc-adjuvant-os", "panc-gemcap-os"],
          bridges: ["intervention", "comparator", "performanceStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "The gemcitabine and capecitabine survival estimates changed with longer follow-up. Comparing different follow-up periods could change the apparent advantage.",
            basis: {
              claim: "panc-gemcap-os"
            }
          }
        }]
      },
      // panc-met-ff vs panc-met-nab
      {
        id: "panc-folfirinox-vs-mpact-indirect",
        statement: "No randomised trial in this evidence compares the original FOLFIRINOX schedule with gemcitabine plus nab-paclitaxel as first treatment for metastatic pancreatic cancer. The separate studies cannot show which treatment helps people live longer.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
          performanceStatus: ["0-1"]
        },
        outcome: {
          endpoint: "overall-survival"
        },
        intervention: ["folfirinox"],
        comparator: ["gemcitabine-nab-paclitaxel"],
        premises: ["panc-folfirinox-os", "panc-mpact-os"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "The gemcitabine comparisons would need to apply to people equally fit for both regimens despite the different scales used to measure fitness.",
          from: ["panc-folfirinox-os", "panc-mpact-os"],
          bridges: ["intervention", "comparator", "performanceStatus"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "MPACT used a Karnofsky threshold. Its survival result could differ in the group meeting the FOLFIRINOX fitness criteria.",
            basis: {
              claim: "panc-mpact-os"
            }
          }
        }]
      },
    ],
    "myeloma-treatment": [
      // mm-isa-vrd vs mm-d-rd
      {
        id: "mm-imroz-vs-maia-indirect",
        statement: "No randomised trial in this evidence compares isatuximab with bortezomib, lenalidomide and dexamethasone against daratumumab with lenalidomide and dexamethasone for newly diagnosed myeloma when transplant is unsuitable. The separate studies cannot show which treatment gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["ineligible"],
          myelomaAge: ["18-70", "71-79", "80"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["isatuximab", "bortezomib", "lenalidomide", "dexamethasone"],
        comparator: ["daratumumab", "lenalidomide", "dexamethasone"],
        premises: ["mm-imroz-pfs", "mm-maia-pfs"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing time without progression assumes the contribution of bortezomib to the control regimen is known for the same age group.",
          from: ["mm-imroz-pfs", "mm-maia-pfs"],
          bridges: ["intervention", "comparator", "myelomaAge"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "IMROZ gave bortezomib in both arms. Its result cannot separate the effect of that drug from differences between the two treatment plans.",
            basis: {
              claim: "mm-imroz-pfs"
            }
          }
        }]
      },
      // mm-d-vrd-no-transplant vs mm-d-rd
      {
        id: "mm-cepheus-vs-maia-indirect",
        statement: "No randomised trial in this evidence compares starting daratumumab, lenalidomide and dexamethasone with or without bortezomib for newly diagnosed myeloma when transplant is unsuitable. The separate studies cannot show which treatment gives people more time alive without the cancer getting worse.",
        situation: {
          cancer: "multiple-myeloma",
          performanceStatus: ["0-1", "2"],
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["ineligible"],
          myelomaAge: ["18-70", "71-79"],
          myelomaFrailty: ["fit-or-intermediate"]
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization"
        },
        intervention: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"],
        comparator: ["daratumumab", "lenalidomide", "dexamethasone"],
        premises: ["mm-cepheus-pfs", "mm-maia-pfs"],
        assumptions: [{
          id: "comparable-effects",
          kind: "effect-homogeneity",
          statement: "Comparing time without progression assumes the contribution of bortezomib to the control regimen is known for similarly fit patients who cannot have a transplant.",
          from: ["mm-cepheus-pfs", "mm-maia-pfs"],
          bridges: ["intervention", "comparator", "myelomaTransplant", "performanceStatus", "myelomaAge", "myelomaFrailty"],
          carries: "direction-only",
          failsTo: "unknown-direction",
          defeater: {
            statement: "CEPHEUS combined people deferring transplant with those ineligible for it. The effect could differ among those unable to have a transplant.",
            basis: {
              claim: "mm-cepheus-pfs"
            }
          }
        }]
      },
    ],
  },
});
