import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// Anchored indirect comparisons across Breast, Gynaecologic, and Haematologic slices.
// Each bridge concerns the joint comparison via a shared anchor control; its failure
// leaves the relative ranking unknown even when both regimens were tested against the same anchor.
export const translationWave8cAnchored = defineTranslationWave({
  wave: "translation-wave-8c-anchored-2026-12",
  slices: {
    "tnbc-residual": [
      // [0] CBCSG010 vs PATTERN
      {
        id: "w8c-tnbc-capecitabine-chemo-vs-paclitaxel-carboplatin-indirect",
        statement:
          "No randomised trial in the evidence compares adjuvant capecitabine with docetaxel, epirubicin and cyclophosphamide head to head against paclitaxel plus carboplatin in early triple-negative breast cancer after primary surgery. Separate trials against cyclophosphamide, epirubicin, fluorouracil and docetaxel cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          phase: ["adjuvant-after-primary-surgery"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["capecitabine", "docetaxel", "epirubicin", "cyclophosphamide"],
        comparator: ["paclitaxel", "carboplatin"],
        premises: ["p66-cbc-os", "wave10h-pattern-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two adjuvant regimens through their shared anthracycline-taxane control assumes CBCSG010 and PATTERN enrolled comparable early triple-negative populations with similar control-arm outcomes and follow-up.",
            from: ["p66-cbc-os", "wave10h-pattern-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported inconclusive overall survival contrasts with wide confidence intervals, and differences in baseline nodal burden, dosing schedules, or follow-up across CBCSG010 and PATTERN could alter any indirect ranking.",
              basis: { claim: "p66-cbc-os" },
            },
          },
        ],
      },
      // [1] EA1131 vs BREASTIMMUNE
      {
        id: "w8c-tnbc-platinum-vs-nivolumab-ipilimumab-indirect",
        statement:
          "No randomised trial in the evidence compares post-neoadjuvant platinum chemotherapy head to head against nivolumab plus ipilimumab in residual triple-negative breast cancer without prior immunotherapy. Separate trials against capecitabine cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          phase: ["post-neoadjuvant"],
          neoadjuvantImmunotherapy: ["not-given"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["carboplatin", "cisplatin"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["ossafe-ea1131-basal-os-hr", "p179-claim-breastimmune-03-os-hr-itt"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing platinum against nivolumab plus ipilimumab through capecitabine assumes the EA1131 and BREASTIMMUNE cohorts had comparable residual-disease risk profiles and control-arm survival.",
            from: ["ossafe-ea1131-basal-os-hr", "p179-claim-breastimmune-03-os-hr-itt"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "EA1131 evaluated basal-subtype residual disease across residual burden classes whereas BREASTIMMUNE restricted enrolment to higher residual burden classes regardless of intrinsic subtype, and both survival estimates were imprecise.",
              basis: { claim: "ossafe-ea1131-basal-os-hr" },
            },
          },
        ],
      },
    ],

    "her2-residual": [
      // [3] ALTTO vs KATHERINE
      {
        id: "w8c-her2-lapatinib-trastuzumab-vs-tdm1-indirect",
        statement:
          "No randomised trial in the evidence compares concurrent lapatinib plus trastuzumab head to head against trastuzumab emtansine in HER2-positive early breast cancer. Separate trials against trastuzumab alone cannot establish which adjuvant HER2-directed regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lapatinib", "trastuzumab"],
        comparator: ["trastuzumab-emtansine"],
        premises: ["39418883-os-itt-hr-lt-vs-t-claim", "her2-tdm1-os-residual"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing concurrent lapatinib plus trastuzumab against trastuzumab emtansine through trastuzumab assumes treatment effects hold across ALTTO's broader early-stage population and KATHERINE's post-neoadjuvant residual-disease population.",
            from: ["39418883-os-itt-hr-lt-vs-t-claim", "her2-tdm1-os-residual"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "KATHERINE enrolled only patients with residual invasive disease after neoadjuvant therapy, whereas ALTTO included patients treated after primary surgery and post-neoadjuvant patients without restricting to residual disease.",
              basis: { claim: "her2-tdm1-os-residual" },
            },
          },
        ],
      },
      // [4] TCH vs AC-TH anchored on AC-T
      {
        id: "w8c-her2-tch-vs-acth-indirect",
        statement:
          "Neither premise directly compares docetaxel, carboplatin and trastuzumab head to head against doxorubicin, cyclophosphamide and docetaxel plus trastuzumab in HER2-positive early breast cancer after primary surgery. Separate comparisons against doxorubicin, cyclophosphamide and docetaxel alone cannot establish which trastuzumab regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["adjuvant-after-primary-surgery"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["docetaxel", "carboplatin", "trastuzumab"],
        comparator: ["doxorubicin", "cyclophosphamide", "docetaxel", "trastuzumab"],
        premises: ["p159-bc-tch-os-claim", "p159-bc-acth-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Ranking the two trastuzumab-containing regimens through their shared anthracycline-taxane control assumes the two contrasts are sufficiently precise and free of schedule or follow-up differences to distinguish them.",
            from: ["p159-bc-tch-os-claim", "p159-bc-acth-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Each contrast tests a trastuzumab regimen against chemotherapy without trastuzumab rather than powering a direct comparison between the non-anthracycline and anthracycline regimens.",
              basis: { claim: "p159-bc-tch-os-claim" },
            },
          },
        ],
      },
    ],

    "metastatic-her2": [
      // [5] CLEOPATRA vs PHILA
      {
        id: "w8c-mher2-pertuzumab-vs-pyrotinib-indirect",
        statement:
          "No randomised trial in the evidence compares pertuzumab head to head against pyrotinib when added to trastuzumab and docetaxel for untreated HER2-positive metastatic breast cancer. Separate trials against trastuzumab and docetaxel cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          cnsMetastasisStatus: ["none"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pertuzumab", "trastuzumab", "docetaxel"],
        comparator: ["pyrotinib", "trastuzumab", "docetaxel"],
        premises: ["mher2-thp-os", "41839514-os-update-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing pertuzumab against pyrotinib through trastuzumab and docetaxel assumes CLEOPATRA and PHILA enrolled comparable first-line populations with similar prior adjuvant exposure, post-progression therapies, and follow-up.",
            from: ["mher2-thp-os", "41839514-os-update-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CLEOPATRA reported mature end-of-study follow-up from an earlier treatment era whereas PHILA reported an updated survival analysis in a later era with different subsequent HER2-directed therapies available.",
              basis: { claim: "mher2-thp-os" },
            },
          },
        ],
      },
      // [6] DESTINY-Breast03 vs HER2CLIMB-02
      {
        id: "w8c-mher2-tdxd-vs-tucatinib-tdm1-indirect",
        statement:
          "No randomised trial in the evidence compares trastuzumab deruxtecan head to head against tucatinib plus trastuzumab emtansine in previously treated HER2-positive advanced breast cancer. Separate trials against trastuzumab emtansine cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: ["tucatinib", "trastuzumab-emtansine"],
        premises: ["mher2-db03-os", "41260264-overall-survival-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing trastuzumab deruxtecan against tucatinib plus trastuzumab emtansine through trastuzumab emtansine assumes DESTINY-Breast03 and HER2CLIMB-02 enrolled comparable previously treated populations with similar control-arm outcomes and follow-up maturity.",
            from: ["mher2-db03-os", "41260264-overall-survival-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in enrolled disease stage, central nervous system metastasis eligibility, prior lines of therapy, and survival follow-up maturity between DESTINY-Breast03 and HER2CLIMB-02 could shift the indirect comparison.",
              basis: { claim: "41260264-overall-survival-hr-claim" },
            },
          },
        ],
      },
      // [7] NALA vs RC48-C006 (Wang trial)
      {
        id: "w8c-mher2-neratinib-capecitabine-vs-disitamab-vedotin-indirect",
        statement:
          "No randomised trial in the evidence compares neratinib plus capecitabine head to head against disitamab vedotin in HER2-positive metastatic breast cancer. Separate trials against lapatinib plus capecitabine cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          clinicalStage: ["IV"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["neratinib", "capecitabine"],
        comparator: ["disitamab-vedotin"],
        premises: ["b25-nala-os-claim", "42802176-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing neratinib plus capecitabine against disitamab vedotin through lapatinib plus capecitabine assumes NALA and the Wang trial enrolled comparable metastatic cohorts with similar control-arm survival.",
            from: ["b25-nala-os-claim", "42802176-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The Wang trial specifically enrolled patients with liver metastases and reported a wide survival confidence interval crossing no effect, whereas NALA enrolled a broader later-line metastatic cohort.",
              basis: { claim: "42802176-os-hr-claim" },
            },
          },
        ],
      },
    ],

    "metastatic-hrpos": [
      // [8] postMONARCH vs SERENA-2
      {
        id: "w8c-mhrpos-abemaciclib-vs-camizestrant-indirect",
        statement:
          "No randomised trial in the evidence compares abemaciclib plus fulvestrant head to head against camizestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["camizestrant"],
        premises: ["mhrpos-switch-pfs", "39481395-pfs-hr-75-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing abemaciclib plus fulvestrant against camizestrant through fulvestrant assumes postMONARCH and SERENA-2 enrolled comparable endocrine-pretreated populations with similar control-arm progression risk.",
            from: ["mhrpos-switch-pfs", "39481395-pfs-hr-75-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "postMONARCH specifically enrolled patients after previous cyclin-dependent kinase inhibition whereas SERENA-2 enrolled postmenopausal women after endocrine therapy without requiring the same prior-therapy mix.",
              basis: { claim: "mhrpos-switch-pfs" },
            },
          },
        ],
      },
      // [9] postMONARCH vs LEONARDA-1 (OS)
      {
        id: "w8c-mhrpos-abemaciclib-vs-lerociclib-indirect",
        statement:
          "No randomised trial in the evidence compares abemaciclib plus fulvestrant head to head against lerociclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["lerociclib", "fulvestrant"],
        premises: ["mhrpos-switch-os", "39820749-os-update-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing abemaciclib plus fulvestrant against lerociclib plus fulvestrant through fulvestrant assumes postMONARCH and LEONARDA-1 enrolled comparable populations and had comparable survival follow-up.",
            from: ["mhrpos-switch-os", "39820749-os-update-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Neither trial established a clear survival advantage over fulvestrant, and LEONARDA-1 reported an unplanned survival update in endocrine-resistant disease rather than a final analysis in a uniformly pretreated cohort.",
              basis: { claim: "39820749-os-update-claim" },
            },
          },
        ],
      },
      // [11] postMONARCH vs Yin's trial (culmerciclib / tqb3616) (OS)
      {
        id: "w8c-mhrpos-abemaciclib-vs-culmerciclib-indirect",
        statement:
          "No randomised trial in the evidence compares abemaciclib plus fulvestrant head to head against culmerciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["tqb3616", "fulvestrant"],
        premises: ["mhrpos-switch-os", "41413016-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing abemaciclib plus fulvestrant against culmerciclib plus fulvestrant through fulvestrant assumes postMONARCH and Yin's trial enrolled comparable populations with similar prior therapy and follow-up.",
            from: ["mhrpos-switch-os", "41413016-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported overall survival confidence intervals crossing no effect, and differences in prior treatment exposure and follow-up maturity prevent ranking the combinations indirectly.",
              basis: { claim: "41413016-os-claim" },
            },
          },
        ],
      },
      // [12] postMONARCH vs BRIGHT-2 (bireociclib / xzp-3287)
      {
        id: "w8c-mhrpos-abemaciclib-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares abemaciclib plus fulvestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["mhrpos-switch-pfs", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing abemaciclib plus fulvestrant against bireociclib plus fulvestrant through fulvestrant assumes postMONARCH and BRIGHT-2 enrolled comparable populations with similar prior therapy and control-arm outcomes.",
            from: ["mhrpos-switch-pfs", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "postMONARCH enrolled patients after previous cyclin-dependent kinase inhibition whereas BRIGHT-2 did not restrict to that same pretreated population, which can substantially change relative progression-free survival effects.",
              basis: { claim: "mhrpos-switch-pfs" },
            },
          },
        ],
      },
      // [13] SERENA-2 vs FAKTION
      {
        id: "w8c-mhrpos-camizestrant-vs-capivasertib-indirect",
        statement:
          "No randomised trial in the evidence compares camizestrant head to head against capivasertib plus fulvestrant in postmenopausal women with hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          menopausalStatus: ["postmenopausal"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camizestrant"],
        comparator: ["capivasertib", "fulvestrant"],
        premises: ["39481395-pfs-hr-75-claim", "p09-br-faktion-itt-pfs-adjusted-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camizestrant against capivasertib plus fulvestrant through fulvestrant assumes SERENA-2 and FAKTION enrolled comparable postmenopausal cohorts with similar prior endocrine therapy and control-arm progression rates.",
            from: ["39481395-pfs-hr-75-claim", "p09-br-faktion-itt-pfs-adjusted-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "SERENA-2 and FAKTION differed in trial era, prior therapy exposure, and statistical reporting, so similar hazard ratios against fulvestrant cannot distinguish the two regimens.",
              basis: { claim: "39481395-pfs-hr-75-claim" },
            },
          },
        ],
      },
      // [14] SERENA-2 vs LEONARDA-1
      {
        id: "w8c-mhrpos-camizestrant-vs-lerociclib-indirect",
        statement:
          "No randomised trial in the evidence compares camizestrant head to head against lerociclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camizestrant"],
        comparator: ["lerociclib", "fulvestrant"],
        premises: ["39481395-pfs-hr-75-claim", "39820749-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camizestrant against lerociclib plus fulvestrant through fulvestrant assumes SERENA-2 and LEONARDA-1 enrolled comparable populations with similar control-arm progression risk and assessment schedules.",
            from: ["39481395-pfs-hr-75-claim", "39820749-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "SERENA-2 was restricted to postmenopausal women after endocrine therapy whereas LEONARDA-1 enrolled endocrine-resistant advanced breast cancer across menopausal statuses, and differences in prior treatment or assessment could shift the indirect contrast.",
              basis: { claim: "39481395-pfs-hr-75-claim" },
            },
          },
        ],
      },
      // [15] SERENA-2 vs TIFFANY
      {
        id: "w8c-mhrpos-camizestrant-vs-tibremciclib-indirect",
        statement:
          "No randomised trial in the evidence compares camizestrant head to head against tibremciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camizestrant"],
        comparator: [
          {
            kind: "strategy",
            id: "add-tibremciclib",
            qualifier: "Add tibremciclib after endocrine therapy",
          },
          "fulvestrant",
        ],
        premises: ["39481395-pfs-hr-75-claim", "40742733-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camizestrant against tibremciclib plus fulvestrant through fulvestrant assumes SERENA-2 and TIFFANY enrolled comparable endocrine-pretreated populations with similar control-arm outcomes.",
            from: ["39481395-pfs-hr-75-claim", "40742733-pfs-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "SERENA-2 restricted enrolment to postmenopausal women whereas TIFFANY enrolled a broader advanced population, and differences in prior lines of therapy or baseline endocrine sensitivity could alter the indirect comparison.",
              basis: { claim: "39481395-pfs-hr-75-claim" },
            },
          },
        ],
      },
      // [16] SERENA-2 vs Yin's trial (culmerciclib)
      {
        id: "w8c-mhrpos-camizestrant-vs-culmerciclib-indirect",
        statement:
          "No randomised trial in the evidence compares camizestrant head to head against culmerciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camizestrant"],
        comparator: ["tqb3616", "fulvestrant"],
        premises: ["39481395-pfs-hr-75-claim", "41413016-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camizestrant against culmerciclib plus fulvestrant through fulvestrant assumes SERENA-2 and Yin's trial enrolled comparable previously treated populations with similar control-arm progression rates.",
            from: ["39481395-pfs-hr-75-claim", "41413016-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "SERENA-2 restricted enrolment to postmenopausal women and differences in prior therapy, regional practice, or fulvestrant control-arm outcomes between the trials could confound an indirect ranking.",
              basis: { claim: "39481395-pfs-hr-75-claim" },
            },
          },
        ],
      },
      // [17] SERENA-2 vs BRIGHT-2 (bireociclib)
      {
        id: "w8c-mhrpos-camizestrant-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares camizestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camizestrant"],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["39481395-pfs-hr-75-claim", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camizestrant against bireociclib plus fulvestrant through fulvestrant assumes SERENA-2 and BRIGHT-2 enrolled comparable populations with similar control-arm progression risk.",
            from: ["39481395-pfs-hr-75-claim", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "SERENA-2 restricted enrolment to postmenopausal women after endocrine therapy, and cross-trial differences in prior therapy exposure or control-arm outcomes could change the indirect comparison.",
              basis: { claim: "39481395-pfs-hr-75-claim" },
            },
          },
        ],
      },
      // [18] FAKTION vs LEONARDA-1 (OS)
      {
        id: "w8c-mhrpos-capivasertib-vs-lerociclib-indirect",
        statement:
          "No randomised trial in the evidence compares capivasertib plus fulvestrant head to head against lerociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["lerociclib", "fulvestrant"],
        premises: ["p09-br-faktion-itt-os-adjusted-claim", "39820749-os-update-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing capivasertib plus fulvestrant against lerociclib plus fulvestrant through fulvestrant assumes FAKTION and LEONARDA-1 enrolled comparable populations with similar follow-up and post-progression care.",
            from: ["p09-br-faktion-itt-os-adjusted-claim", "39820749-os-update-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "LEONARDA-1 reported an unplanned survival update with a confidence interval crossing no effect, whereas FAKTION restricted enrolment to postmenopausal women and reported an adjusted intention-to-treat estimate.",
              basis: { claim: "39820749-os-update-claim" },
            },
          },
        ],
      },
      // [19] FAKTION vs TIFFANY
      {
        id: "w8c-mhrpos-capivasertib-vs-tibremciclib-indirect",
        statement:
          "No randomised trial in the evidence compares capivasertib plus fulvestrant head to head against tibremciclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: [
          {
            kind: "strategy",
            id: "add-tibremciclib",
            qualifier: "Add tibremciclib after endocrine therapy",
          },
          "fulvestrant",
        ],
        premises: ["p09-br-faktion-itt-pfs-adjusted-claim", "40742733-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing capivasertib plus fulvestrant against tibremciclib plus fulvestrant through fulvestrant assumes FAKTION and TIFFANY enrolled comparable populations with similar baseline endocrine resistance and control-arm outcomes.",
            from: ["p09-br-faktion-itt-pfs-adjusted-claim", "40742733-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "FAKTION enrolled postmenopausal women and reported an adjusted intention-to-treat estimate, whereas TIFFANY enrolled a different trial population with distinct baseline characteristics and investigator-assessed outcomes.",
              basis: { claim: "p09-br-faktion-itt-pfs-adjusted-claim" },
            },
          },
        ],
      },
      // [20] FAKTION vs Yin's trial (culmerciclib) (OS)
      {
        id: "w8c-mhrpos-capivasertib-vs-culmerciclib-indirect",
        statement:
          "No randomised trial in the evidence compares capivasertib plus fulvestrant head to head against culmerciclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["tqb3616", "fulvestrant"],
        premises: ["p09-br-faktion-itt-os-adjusted-claim", "41413016-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing capivasertib plus fulvestrant against culmerciclib plus fulvestrant through fulvestrant assumes FAKTION and Yin's trial enrolled comparable populations with similar survival maturity and subsequent therapies.",
            from: ["p09-br-faktion-itt-os-adjusted-claim", "41413016-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Yin's trial reported an imprecise overall survival interval crossing no effect, and differences in menopausal eligibility, trial era, and post-progression treatments between the two studies prevent a reliable ranking.",
              basis: { claim: "41413016-os-claim" },
            },
          },
        ],
      },
      // [21] FAKTION vs BRIGHT-2 (bireociclib)
      {
        id: "w8c-mhrpos-capivasertib-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares capivasertib plus fulvestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["p09-br-faktion-itt-pfs-adjusted-claim", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing capivasertib plus fulvestrant against bireociclib plus fulvestrant through fulvestrant assumes FAKTION and BRIGHT-2 enrolled comparable populations with similar control-arm progression rates.",
            from: ["p09-br-faktion-itt-pfs-adjusted-claim", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported identical point estimates against fulvestrant in differently selected cohorts, and differences in menopausal eligibility and prior treatment exposure leave the comparison unresolved.",
              basis: { claim: "p09-br-faktion-itt-pfs-adjusted-claim" },
            },
          },
        ],
      },
      // [22] LEONARDA-1 vs TIFFANY
      {
        id: "w8c-mhrpos-lerociclib-vs-tibremciclib-indirect",
        statement:
          "No randomised trial in the evidence compares lerociclib plus fulvestrant head to head against tibremciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lerociclib", "fulvestrant"],
        comparator: [
          {
            kind: "strategy",
            id: "add-tibremciclib",
            qualifier: "Add tibremciclib after endocrine therapy",
          },
          "fulvestrant",
        ],
        premises: ["39820749-pfs-claim", "40742733-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lerociclib plus fulvestrant against tibremciclib plus fulvestrant through fulvestrant assumes LEONARDA-1 and TIFFANY enrolled comparable endocrine-pretreated populations with similar control-arm progression rates.",
            from: ["39820749-pfs-claim", "40742733-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline endocrine resistance, prior chemotherapy exposure, and investigator assessment schedules between LEONARDA-1 and TIFFANY could account for apparent differences in hazard ratios.",
              basis: { claim: "39820749-pfs-claim" },
            },
          },
        ],
      },
      // [23] LEONARDA-1 vs Yin's trial (culmerciclib) (OS)
      {
        id: "w8c-mhrpos-lerociclib-vs-culmerciclib-indirect",
        statement:
          "No randomised trial in the evidence compares lerociclib plus fulvestrant head to head against culmerciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lerociclib", "fulvestrant"],
        comparator: ["tqb3616", "fulvestrant"],
        premises: ["39820749-os-update-claim", "41413016-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lerociclib plus fulvestrant against culmerciclib plus fulvestrant through fulvestrant assumes LEONARDA-1 and Yin's trial enrolled comparable populations with similar survival maturity and post-progression therapy.",
            from: ["39820749-os-update-claim", "41413016-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported immature or inconclusive overall survival intervals crossing no effect, including an unplanned update in LEONARDA-1, leaving no basis to rank the combinations.",
              basis: { claim: "39820749-os-update-claim" },
            },
          },
        ],
      },
      // [24] LEONARDA-1 vs BRIGHT-2 (bireociclib)
      {
        id: "w8c-mhrpos-lerociclib-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares lerociclib plus fulvestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lerociclib", "fulvestrant"],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["39820749-pfs-claim", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lerociclib plus fulvestrant against bireociclib plus fulvestrant through fulvestrant assumes LEONARDA-1 and BRIGHT-2 enrolled comparable populations with similar control-arm outcomes.",
            from: ["39820749-pfs-claim", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Overlapping confidence intervals and potential differences in prior endocrine resistance, disease stage, and tumour assessment schedules between LEONARDA-1 and BRIGHT-2 prevent ranking the regimens.",
              basis: { claim: "39820749-pfs-claim" },
            },
          },
        ],
      },
      // [25] TIFFANY vs Yin's trial (culmerciclib)
      {
        id: "w8c-mhrpos-tibremciclib-vs-culmerciclib-indirect",
        statement:
          "No randomised trial in the evidence compares tibremciclib plus fulvestrant head to head against culmerciclib plus fulvestrant in previously treated hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          {
            kind: "strategy",
            id: "add-tibremciclib",
            qualifier: "Add tibremciclib after endocrine therapy",
          },
          "fulvestrant",
        ],
        comparator: ["tqb3616", "fulvestrant"],
        premises: ["40742733-pfs-hr-claim", "41413016-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing tibremciclib plus fulvestrant against culmerciclib plus fulvestrant through fulvestrant assumes TIFFANY and Yin's trial enrolled comparable populations with similar control-arm progression rates.",
            from: ["40742733-pfs-hr-claim", "41413016-pfs-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported nearly identical hazard ratios with widely overlapping confidence intervals, and differences in enrolled populations or control-arm behaviour prevent distinguishing them.",
              basis: { claim: "40742733-pfs-hr-claim" },
            },
          },
        ],
      },
      // [26] TIFFANY vs BRIGHT-2 (bireociclib)
      {
        id: "w8c-mhrpos-tibremciclib-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares tibremciclib plus fulvestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          {
            kind: "strategy",
            id: "add-tibremciclib",
            qualifier: "Add tibremciclib after endocrine therapy",
          },
          "fulvestrant",
        ],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["40742733-pfs-hr-claim", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing tibremciclib plus fulvestrant against bireociclib plus fulvestrant through fulvestrant assumes TIFFANY and BRIGHT-2 enrolled comparable populations with similar prior therapy and control-arm outcomes.",
            from: ["40742733-pfs-hr-claim", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline endocrine resistance, prior lines of therapy, and control-arm progression rates between TIFFANY and BRIGHT-2 could explain the observed difference in hazard ratios.",
              basis: { claim: "40742733-pfs-hr-claim" },
            },
          },
        ],
      },
      // [27] Yin's trial (culmerciclib) vs BRIGHT-2 (bireociclib)
      {
        id: "w8c-mhrpos-culmerciclib-vs-bireociclib-indirect",
        statement:
          "No randomised trial in the evidence compares culmerciclib plus fulvestrant head to head against bireociclib plus fulvestrant in hormone-receptor-positive, HER2-negative advanced breast cancer. Separate trials against fulvestrant cannot establish which combination gives longer progression-free survival.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tqb3616", "fulvestrant"],
        comparator: ["xzp-3287", "fulvestrant"],
        premises: ["41413016-pfs-claim", "p17-br-bright-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing culmerciclib plus fulvestrant against bireociclib plus fulvestrant through fulvestrant assumes Yin's trial and BRIGHT-2 enrolled comparable populations with similar control-arm progression rates.",
            from: ["41413016-pfs-claim", "p17-br-bright-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in prior treatment history, baseline prognostic features, and follow-up between Yin's trial and BRIGHT-2 could shift the indirect comparison even with the same fulvestrant control.",
              basis: { claim: "41413016-pfs-claim" },
            },
          },
        ],
      },
    ],

    "ovarian-maintenance": [
      // [28] IMagyn050 vs DUO-O (durvalumab + olaparib)
      {
        id: "w8c-ovarian-atezolizumab-vs-durvalumab-olaparib-indirect",
        statement:
          "No randomised trial in the evidence compares adding atezolizumab head to head against adding durvalumab with olaparib maintenance alongside carboplatin, paclitaxel and bevacizumab in newly diagnosed advanced ovarian cancer. Separate trials against chemotherapy with bevacizumab cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "ovarian",
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: ["carboplatin", "paclitaxel", "bevacizumab", "durvalumab", "olaparib"],
        premises: ["33891472-pfs-itt-hr-claim", "ovarian-duo-o-pfs-itt"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two regimens through carboplatin, paclitaxel and bevacizumab assumes IMagyn050 and DUO-O enrolled comparable populations with similar surgical outcomes and control-arm progression risk.",
            from: ["33891472-pfs-itt-hr-claim", "ovarian-duo-o-pfs-itt"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "DUO-O excluded patients with a tumour BRCA mutation whereas IMagyn050 enrolled an unselected stage III or IV ovarian cancer cohort, and differences in maintenance schedules could also affect control-arm outcomes.",
              basis: { claim: "ovarian-duo-o-pfs-itt" },
            },
          },
        ],
      },
      // [29] IMagyn050 vs DUO-O (durvalumab without olaparib)
      {
        id: "w8c-ovarian-atezolizumab-vs-durvalumab-indirect",
        statement:
          "No randomised trial in the evidence compares adding atezolizumab head to head against adding durvalumab without olaparib to carboplatin, paclitaxel and bevacizumab in newly diagnosed advanced ovarian cancer. Separate trials against chemotherapy with bevacizumab cannot establish which immune checkpoint regimen gives longer progression-free survival.",
        situation: {
          cancer: "ovarian",
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: ["carboplatin", "paclitaxel", "bevacizumab", "durvalumab"],
        premises: ["33891472-pfs-itt-hr-claim", "ovarian-duo-o-durvalumab-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab against durvalumab through carboplatin, paclitaxel and bevacizumab assumes IMagyn050 and DUO-O enrolled comparable populations with similar control-arm progression rates.",
            from: ["33891472-pfs-itt-hr-claim", "ovarian-duo-o-durvalumab-pfs"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported progression-free survival intervals crossing no effect, and DUO-O restricted enrolment to patients without a tumour BRCA mutation whereas IMagyn050 did not.",
              basis: { claim: "ovarian-duo-o-durvalumab-pfs" },
            },
          },
        ],
      },
      // [30] Weekly paclitaxel + weekly carboplatin vs ICON8 weekly paclitaxel + 3-weekly carboplatin
      {
        id: "w8c-ovarian-weekly-carbo-paclitaxel-vs-weekly-paclitaxel-3w-carbo-indirect",
        statement:
          "No randomised trial in the evidence compares weekly paclitaxel plus weekly carboplatin head to head against weekly paclitaxel plus three-weekly carboplatin in ovarian cancer. Separate trials against three-weekly paclitaxel and carboplatin cannot establish which weekly schedule gives longer overall survival.",
        situation: {
          cancer: "ovarian",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [{ kind: "strategy", id: "weekly-paclitaxel-carboplatin" }],
        comparator: [{ kind: "strategy", id: "weekly-paclitaxel-three-weekly-carboplatin" }],
        premises: ["report-weekly-paclitaxel-os", "35690073-os-hr-2-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two weekly paclitaxel schedules through standard three-weekly paclitaxel and carboplatin assumes both trials enrolled comparable ovarian cancer populations with similar surgical timing and follow-up.",
            from: ["report-weekly-paclitaxel-os", "35690073-os-hr-2-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Neither trial showed a clear overall survival advantage over standard three-weekly chemotherapy, and differences in stage distribution, surgical approach, or follow-up between the trials could affect any indirect comparison.",
              basis: { claim: "35690073-os-hr-2-claim" },
            },
          },
        ],
      },
    ],

    "dlbcl-treatment": [
      // [31] REMoDL-B vs ROBUST
      {
        id: "w8c-dlbcl-bortezomib-rchop-vs-lenalidomide-rchop-indirect",
        statement:
          "No randomised trial in the evidence compares bortezomib plus R-CHOP head to head against lenalidomide plus R-CHOP in first-line diffuse large B-cell lymphoma. Separate trials against R-CHOP cannot establish which addition gives longer progression-free survival.",
        situation: {
          cancer: "dlbcl",
          dlbclLine: ["first-line"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bortezomib", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
        comparator: ["lenalidomide", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
        premises: ["p569-remodlb-pfs-overall-claim", "33621109-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing bortezomib plus R-CHOP against lenalidomide plus R-CHOP through R-CHOP assumes REMoDL-B and ROBUST enrolled comparable first-line populations with similar control-arm progression risk.",
            from: ["p569-remodlb-pfs-overall-claim", "33621109-pfs-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ROBUST restricted enrolment to activated B-cell-like disease with intermediate or high prognostic scores whereas REMoDL-B included all gene-expression-classified subtypes randomised after one cycle of R-CHOP, and neither trial showed a clear overall progression-free survival gain.",
              basis: { claim: "33621109-pfs-hr-claim" },
            },
          },
        ],
      },
    ],

    "gynae-endometrial-cervical": [
      // [32] RUBY vs LEAP-001
      {
        id: "w8c-endo-dostarlimab-chemo-vs-lenvatinib-pembrolizumab-indirect",
        statement:
          "No randomised trial in the evidence compares dostarlimab plus carboplatin and paclitaxel head to head against lenvatinib plus pembrolizumab in first-line advanced or recurrent endometrial cancer. Separate trials against carboplatin and paclitaxel cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
          endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
        comparator: ["lenvatinib", "pembrolizumab"],
        premises: ["gyn-ruby-os", "39591551-pmmr-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing dostarlimab plus chemotherapy against lenvatinib plus pembrolizumab through carboplatin and paclitaxel assumes RUBY Part One and LEAP-001 enrolled comparable populations with similar control-arm survival.",
            from: ["gyn-ruby-os", "39591551-pmmr-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The LEAP-001 claim is restricted to proficient mismatch repair disease whereas the RUBY Part One overall survival claim pools all enrolled patients including mismatch repair-deficient tumours.",
              basis: { claim: "39591551-pmmr-os-hr-claim" },
            },
          },
        ],
      },
      // [33] DUO-E (durvalumab + olaparib) vs LEAP-001
      {
        id: "w8c-endo-durvalumab-olaparib-chemo-vs-lenvatinib-pembrolizumab-indirect",
        statement:
          "No randomised trial in the evidence compares durvalumab plus carboplatin and paclitaxel followed by durvalumab and olaparib head to head against lenvatinib plus pembrolizumab in first-line advanced or recurrent endometrial cancer. Separate trials against carboplatin and paclitaxel cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
        comparator: ["lenvatinib", "pembrolizumab"],
        premises: ["gyn-duo-ola-os", "39591551-pmmr-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing durvalumab plus chemotherapy with olaparib maintenance against lenvatinib plus pembrolizumab through carboplatin and paclitaxel assumes DUO-E and LEAP-001 enrolled comparable populations and had similar survival maturity.",
            from: ["gyn-duo-ola-os", "39591551-pmmr-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "LEAP-001 restricted this analysis to proficient mismatch repair disease and allowed shorter prior-adjuvant recurrence intervals than DUO-E, whose survival result comes from an interim analysis across all mismatch repair groups.",
              basis: { claim: "39591551-pmmr-os-hr-claim" },
            },
          },
        ],
      },
      // [34] DUO-E (durvalumab) vs LEAP-001
      {
        id: "w8c-endo-durvalumab-chemo-vs-lenvatinib-pembrolizumab-indirect",
        statement:
          "No randomised trial in the evidence compares durvalumab plus carboplatin and paclitaxel head to head against lenvatinib plus pembrolizumab in first-line advanced or recurrent endometrial cancer. Separate trials against carboplatin and paclitaxel cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "advanced-recurrent-endometrial-cancer",
          phase: ["metastatic-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab", "carboplatin", "paclitaxel"],
        comparator: ["lenvatinib", "pembrolizumab"],
        premises: ["gyn-duo-os", "39591551-pmmr-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing durvalumab plus chemotherapy against lenvatinib plus pembrolizumab through carboplatin and paclitaxel assumes DUO-E and LEAP-001 enrolled comparable populations with similar follow-up maturity.",
            from: ["gyn-duo-os", "39591551-pmmr-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The DUO-E durvalumab estimate comes from an early interim analysis with a confidence interval including no difference across all mismatch repair statuses, whereas LEAP-001 evaluated proficient mismatch repair disease.",
              basis: { claim: "gyn-duo-os" },
            },
          },
        ],
      },
    ],

    "myeloma-treatment": [
      // [36] MAIA vs TOURMALINE-MM2
      {
        id: "w8c-mm-daratumumab-rd-vs-ixazomib-rd-indirect",
        statement:
          "No randomised trial in the evidence compares daratumumab plus lenalidomide and dexamethasone head to head against ixazomib plus lenalidomide and dexamethasone in newly diagnosed transplant-ineligible multiple myeloma. Separate trials against lenalidomide and dexamethasone cannot establish which triplet gives longer overall survival.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["ineligible"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["daratumumab", "lenalidomide", "dexamethasone"],
        comparator: ["ixazomib", "lenalidomide", "dexamethasone"],
        premises: ["mm-maia-os", "p662-tmm2-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing daratumumab plus lenalidomide and dexamethasone against ixazomib plus lenalidomide and dexamethasone through lenalidomide and dexamethasone assumes MAIA and TOURMALINE-MM2 enrolled comparable transplant-ineligible populations with similar control-arm survival and follow-up.",
            from: ["mm-maia-os", "p662-tmm2-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline frailty, cytogenetic risk mix, follow-up duration, and subsequent salvage therapies between MAIA and TOURMALINE-MM2 could influence control-arm and relative overall survival.",
              basis: { claim: "p662-tmm2-os-hr-claim" },
            },
          },
        ],
      },
      // [37] MAIA vs EMN01
      {
        id: "w8c-mm-daratumumab-rd-vs-mpr-indirect",
        statement:
          "No randomised trial in the evidence compares daratumumab plus lenalidomide and dexamethasone head to head against melphalan, prednisone and lenalidomide in newly diagnosed transplant-ineligible multiple myeloma. Separate trials against lenalidomide and dexamethasone cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["ineligible"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["daratumumab", "lenalidomide", "dexamethasone"],
        comparator: ["melphalan", "prednisone", "lenalidomide"],
        premises: ["mm-maia-os", "31582542-ind-os-mpr-vs-rd-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing daratumumab plus lenalidomide and dexamethasone against melphalan, prednisone and lenalidomide through lenalidomide and dexamethasone assumes MAIA and EMN01 enrolled comparable transplant-ineligible populations with similar control-arm schedules and follow-up.",
            from: ["mm-maia-os", "31582542-ind-os-mpr-vs-rd-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "EMN01 evaluated fixed-duration induction followed by maintenance in an earlier treatment era whereas MAIA gave continuous therapy, so differences in control-arm dosing and subsequent therapies could affect the indirect comparison.",
              basis: { claim: "31582542-ind-os-mpr-vs-rd-claim" },
            },
          },
        ],
      },
      // [38] TOURMALINE-MM2 vs EMN01
      {
        id: "w8c-mm-ixazomib-rd-vs-mpr-indirect",
        statement:
          "No randomised trial in the evidence compares ixazomib plus lenalidomide and dexamethasone head to head against melphalan, prednisone and lenalidomide in newly diagnosed transplant-ineligible multiple myeloma. Separate trials against lenalidomide and dexamethasone cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["newly-diagnosed"],
          myelomaTransplant: ["ineligible"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ixazomib", "lenalidomide", "dexamethasone"],
        comparator: ["melphalan", "prednisone", "lenalidomide"],
        premises: ["p662-tmm2-os-hr-claim", "31582542-ind-os-mpr-vs-rd-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ixazomib plus lenalidomide and dexamethasone against melphalan, prednisone and lenalidomide through lenalidomide and dexamethasone assumes TOURMALINE-MM2 and EMN01 enrolled comparable populations with similar control-arm survival.",
            from: ["p662-tmm2-os-hr-claim", "31582542-ind-os-mpr-vs-rd-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials showed overall survival confidence intervals crossing no effect against lenalidomide and dexamethasone, and differences in follow-up duration and induction versus continuous dosing prevent ranking them.",
              basis: { claim: "p662-tmm2-os-hr-claim" },
            },
          },
        ],
      },
      // [39] ICARIA-MM vs CANOVA
      {
        id: "w8c-mm-isatuximab-pom-dex-vs-venetoclax-dex-indirect",
        statement:
          "No randomised trial in the evidence compares isatuximab plus pomalidomide and dexamethasone head to head against venetoclax plus dexamethasone in relapsed and refractory multiple myeloma after at least two prior lines. Separate trials against pomalidomide and dexamethasone cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "multiple-myeloma",
          myelomaSetting: ["relapsed-refractory"],
          priorMyelomaLines: ["two", "three", "four", "five-or-more"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["isatuximab", "pomalidomide", "dexamethasone"],
        comparator: ["venetoclax", "dexamethasone"],
        premises: ["38299578-os-hr-claim", "p149-canova-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing isatuximab plus pomalidomide and dexamethasone against venetoclax plus dexamethasone through pomalidomide and dexamethasone assumes ICARIA-MM and the venetoclax trial enrolled comparable relapsed-refractory populations with similar control-arm survival.",
            from: ["38299578-os-hr-claim", "p149-canova-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CANOVA restricted enrolment to a translocation-defined multiple myeloma subgroup whereas ICARIA-MM enrolled an unselected relapsed and refractory cohort, and both survival confidence intervals crossed no effect.",
              basis: { claim: "p149-canova-os-claim" },
            },
          },
        ],
      },
    ],

    "breast-survivorship": [
      // [40] POEMS vs PROMISE-GIM6
      {
        id: "w8c-bsurv-goserelin-vs-triptorelin-indirect",
        statement:
          "No randomised trial in the evidence compares adding goserelin head to head against adding triptorelin during chemotherapy in premenopausal early breast cancer. Separate trials against chemotherapy alone cannot establish whether either gonadotropin-releasing hormone agonist gives longer overall survival.",
        situation: {
          cancer: "breast-cancer",
          clinicalStage: ["I", "II", "III"],
          phase: ["neoadjuvant", "adjuvant-after-primary-surgery"],
          menopausalStatus: ["premenopausal"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["goserelin", { kind: "strategy", id: "breast-chemotherapy" }],
        comparator: ["triptorelin", { kind: "strategy", id: "breast-chemotherapy" }],
        premises: ["bsurv-poems-os", "bsurv-promise-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing goserelin against triptorelin through chemotherapy alone assumes POEMS and PROMISE-GIM6 enrolled comparable premenopausal populations with similar chemotherapy backbones and survival follow-up.",
            from: ["bsurv-poems-os", "bsurv-promise-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "POEMS enrolled only hormone-receptor-negative breast cancer whereas PROMISE-GIM6 included a broader receptor-status mix, and neither trial established a clear overall survival difference.",
              basis: { claim: "bsurv-poems-os" },
            },
          },
        ],
      },
    ],

    "cll-treatment": [
      // [43] ELEVATE-TN acalabrutinib mono vs iLLUMINATE
      {
        id: "w8c-cll-acalabrutinib-vs-ibrutinib-obinutuzumab-indirect",
        statement:
          "No randomised trial in the evidence compares acalabrutinib monotherapy head to head against ibrutinib plus obinutuzumab in older or comorbid people with first-line chronic lymphocytic leukaemia. Separate trials against chlorambucil plus obinutuzumab cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["acalabrutinib"],
        comparator: ["ibrutinib", "obinutuzumab"],
        premises: ["p91-et-os-mono", "35021599-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing acalabrutinib alone against ibrutinib plus obinutuzumab through chlorambucil plus obinutuzumab assumes ELEVATE-TN and iLLUMINATE enrolled comparable older or comorbid populations with similar follow-up and crossover.",
            from: ["p91-et-os-mono", "35021599-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials showed wide overall survival confidence intervals crossing no effect against chlorambucil plus obinutuzumab, and differences in follow-up length and control-arm crossover can dilute or shift survival contrasts.",
              basis: { claim: "35021599-os-hr-claim" },
            },
          },
        ],
      },
      // [44] ELEVATE-TN acalabrutinib+obinutuzumab vs iLLUMINATE
      {
        id: "w8c-cll-acalabrutinib-obinutuzumab-vs-ibrutinib-obinutuzumab-indirect",
        statement:
          "No randomised trial in the evidence compares acalabrutinib plus obinutuzumab head to head against ibrutinib plus obinutuzumab in older or comorbid people with first-line chronic lymphocytic leukaemia. Separate trials against chlorambucil plus obinutuzumab cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["acalabrutinib", "obinutuzumab"],
        comparator: ["ibrutinib", "obinutuzumab"],
        premises: ["cll-elevate-tn-ao-os", "35021599-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing acalabrutinib plus obinutuzumab against ibrutinib plus obinutuzumab through chlorambucil plus obinutuzumab assumes ELEVATE-TN and iLLUMINATE enrolled comparable populations and observed survival over comparable follow-up.",
            from: ["cll-elevate-tn-ao-os", "35021599-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ELEVATE-TN reported substantially longer follow-up than iLLUMINATE, and differences in comorbidity burden, cytogenetic risk, and crossover from the control arm could alter the indirect survival comparison.",
              basis: { claim: "35021599-os-hr-claim" },
            },
          },
        ],
      },
      // [45] iLLUMINATE vs GLOW (PFS)
      {
        id: "w8c-cll-ibrutinib-obinutuzumab-vs-ibrutinib-venetoclax-indirect",
        statement:
          "No randomised trial in the evidence compares continuous ibrutinib plus obinutuzumab head to head against fixed-duration ibrutinib plus venetoclax in older or comorbid people with first-line chronic lymphocytic leukaemia. Separate trials against chlorambucil plus obinutuzumab cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ibrutinib", "obinutuzumab"],
        comparator: ["ibrutinib", "venetoclax"],
        premises: ["35021599-pfs-hr-claim", "cll-glow-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing continuous ibrutinib plus obinutuzumab against fixed-duration ibrutinib plus venetoclax through chlorambucil plus obinutuzumab assumes iLLUMINATE and GLOW enrolled comparable populations with similar control-arm progression rates.",
            from: ["35021599-pfs-hr-claim", "cll-glow-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "GLOW restricted enrolment to patients with intact TP53 whereas iLLUMINATE did not, and comparing continuous therapy against a fixed-duration course depends on the follow-up horizon.",
              basis: { claim: "cll-glow-pfs" },
            },
          },
        ],
      },
      // [46] iLLUMINATE vs CLL14 (OS)
      {
        id: "w8c-cll-ibrutinib-obinutuzumab-vs-venetoclax-obinutuzumab-indirect",
        statement:
          "No randomised trial in the evidence compares ibrutinib plus obinutuzumab head to head against venetoclax plus obinutuzumab in older or comorbid people with first-line chronic lymphocytic leukaemia. Separate trials against chlorambucil plus obinutuzumab cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
          cllFitness: ["older-or-comorbid"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ibrutinib", "obinutuzumab"],
        comparator: ["venetoclax", "obinutuzumab"],
        premises: ["35021599-os-hr-claim", "cll-cll14-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ibrutinib plus obinutuzumab against venetoclax plus obinutuzumab through chlorambucil plus obinutuzumab assumes iLLUMINATE and CLL14 enrolled comparable older or comorbid populations with similar follow-up and subsequent therapy.",
            from: ["35021599-os-hr-claim", "cll-cll14-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported overall survival confidence intervals crossing no effect, and iLLUMINATE had shorter median follow-up than the six-year CLL14 analysis.",
              basis: { claim: "35021599-os-hr-claim" },
            },
          },
        ],
      },
      // [47] BRUIN (pirtobrutinib) vs SEQUOIA (zanubrutinib)
      {
        id: "w8c-cll-pirtobrutinib-vs-zanubrutinib-indirect",
        statement:
          "No randomised trial in the evidence compares pirtobrutinib head to head against zanubrutinib in first-line chronic lymphocytic leukaemia. Separate trials against bendamustine plus rituximab cannot establish which Bruton tyrosine kinase inhibitor gives longer overall survival.",
        situation: {
          cancer: "cll",
          cllLine: ["first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pirtobrutinib"],
        comparator: ["zanubrutinib"],
        premises: ["p149-bruin-os-claim", "p74-s-os-hr"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing pirtobrutinib against zanubrutinib through bendamustine plus rituximab assumes the two trials enrolled comparable untreated populations with similar survival maturity and crossover.",
            from: ["p149-bruin-os-claim", "p74-s-os-hr"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The pirtobrutinib overall survival result comes from an interim analysis that missed its significance threshold, while the zanubrutinib trial enrolled older or comorbid patients and reported a confidence interval crossing no effect.",
              basis: { claim: "p149-bruin-os-claim" },
            },
          },
        ],
      },
    ],

    "aml-mds-treatment": [
      // [48] Wang (gilteritinib+aza) vs BRIGHT AML1019 non-intensive (glasdegib+aza)
      {
        id: "w8c-aml-gilteritinib-aza-vs-glasdegib-aza-indirect",
        statement:
          "No randomised trial in the evidence compares gilteritinib plus azacitidine head to head against glasdegib plus azacitidine in newly diagnosed acute myeloid leukaemia unsuitable for intensive chemotherapy. Separate trials against azacitidine cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "aml",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gilteritinib", "azacitidine"],
        comparator: ["glasdegib", "azacitidine"],
        premises: ["35917453-os-claim", "37604981-nonint-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing gilteritinib plus azacitidine against glasdegib plus azacitidine through azacitidine assumes Wang's trial and BRIGHT AML1019 enrolled comparable unfit populations with similar control-arm survival.",
            from: ["35917453-os-claim", "37604981-nonint-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Wang's trial restricted enrolment to FLT3-mutated acute myeloid leukaemia whereas BRIGHT AML1019 enrolled an unselected untreated population, and both overall survival confidence intervals crossed no effect.",
              basis: { claim: "35917453-os-claim" },
            },
          },
        ],
      },
      // [50] Wang (gilteritinib+aza) vs VIALE-A (venetoclax+aza)
      {
        id: "w8c-aml-gilteritinib-aza-vs-venetoclax-aza-indirect",
        statement:
          "No randomised trial in the evidence compares gilteritinib plus azacitidine head to head against venetoclax plus azacitidine in newly diagnosed acute myeloid leukaemia unsuitable for intensive chemotherapy. Separate trials against azacitidine cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "aml",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gilteritinib", "azacitidine"],
        comparator: ["venetoclax", "azacitidine"],
        premises: ["35917453-os-claim", "aml-viale-a-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing gilteritinib plus azacitidine against venetoclax plus azacitidine through azacitidine assumes the relative survival effect of venetoclax plus azacitidine holds in FLT3-mutated disease and both trials had comparable azacitidine control outcomes.",
            from: ["35917453-os-claim", "aml-viale-a-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Wang's trial enrolled only FLT3-mutated acute myeloid leukaemia whereas VIALE-A enrolled an unselected newly diagnosed population ineligible for intensive chemotherapy, so mutation-specific prognosis and post-progression therapy could shift the indirect contrast.",
              basis: { claim: "35917453-os-claim" },
            },
          },
        ],
      },
      // [51] BRIGHT AML1019 non-intensive (glasdegib+aza) vs AGILE (ivosidenib+aza)
      {
        id: "w8c-aml-glasdegib-aza-vs-ivosidenib-aza-indirect",
        statement:
          "No randomised trial in the evidence compares glasdegib plus azacitidine head to head against ivosidenib plus azacitidine in newly diagnosed acute myeloid leukaemia ineligible for intensive chemotherapy. Separate trials against azacitidine cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["less-fit", "not-fit"],
          amlSetting: ["newly-diagnosed"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["glasdegib", "azacitidine"],
        comparator: ["ivosidenib", "azacitidine"],
        premises: ["37604981-nonint-os-hr-claim", "aml-agile-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing glasdegib plus azacitidine against ivosidenib plus azacitidine through azacitidine assumes BRIGHT AML1019 and AGILE enrolled comparable unfit populations with similar azacitidine control-arm survival.",
            from: ["37604981-nonint-os-hr-claim", "aml-agile-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "AGILE restricted enrolment to IDH1-mutated acute myeloid leukaemia whereas BRIGHT AML1019 enrolled an unselected untreated cohort, and control-arm outcomes can differ markedly by molecular subtype.",
              basis: { claim: "aml-agile-os" },
            },
          },
        ],
      },
      // [52] BRIGHT AML1019 non-intensive (glasdegib+aza) vs VIALE-A (venetoclax+aza)
      {
        id: "w8c-aml-glasdegib-aza-vs-venetoclax-aza-indirect",
        statement:
          "No randomised trial in the evidence compares glasdegib plus azacitidine head to head against venetoclax plus azacitidine in newly diagnosed acute myeloid leukaemia ineligible for intensive chemotherapy. Separate trials against azacitidine cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["less-fit", "not-fit"],
          amlSetting: ["newly-diagnosed"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["glasdegib", "azacitidine"],
        comparator: ["venetoclax", "azacitidine"],
        premises: ["37604981-nonint-os-hr-claim", "aml-viale-a-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing glasdegib plus azacitidine against venetoclax plus azacitidine through azacitidine assumes BRIGHT AML1019 and VIALE-A enrolled comparable unfit populations with similar control-arm survival and follow-up.",
            from: ["37604981-nonint-os-hr-claim", "aml-viale-a-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline cytogenetic risk, performance status, subsequent salvage therapies, and follow-up duration between BRIGHT AML1019 and VIALE-A could alter control-arm performance and relative effects.",
              basis: { claim: "37604981-nonint-os-hr-claim" },
            },
          },
        ],
      },
      // [55] E2906 (clofarabine) vs BRIGHT AML1019 intensive (glasdegib+daunorubicin+cytarabine)
      {
        id: "w8c-aml-clofarabine-vs-glasdegib-intensive-indirect",
        statement:
          "No randomised trial in the evidence compares clofarabine head to head against glasdegib plus daunorubicin and cytarabine in fit adults with newly diagnosed acute myeloid leukaemia. Separate trials against daunorubicin and cytarabine cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "aml",
          treatmentFitness: ["fit"],
          amlSetting: ["newly-diagnosed"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["clofarabine"],
        comparator: ["glasdegib", "cytarabine", "daunorubicin"],
        premises: ["p489-aml-os-claim", "37604981-int-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing clofarabine against glasdegib plus daunorubicin and cytarabine through daunorubicin and cytarabine assumes E2906 and BRIGHT AML1019 intensive enrolled comparable fit populations with similar control-arm survival.",
            from: ["p489-aml-os-claim", "37604981-int-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "E2906 restricted enrolment to older adults and used a weighted primary survival analysis whereas BRIGHT AML1019 intensive enrolled a broader fit adult cohort, and neither regimen improved survival over standard induction.",
              basis: { claim: "p489-aml-os-claim" },
            },
          },
        ],
      },
    ],

    "ovarian-recurrent": [
      // [58] OCTOVA paclitaxel vs olaparib+cediranib anchored on olaparib
      {
        id: "w8c-ovrec-paclitaxel-vs-olaparib-cediranib-indirect",
        statement:
          "Neither premise in the evidence compares weekly paclitaxel directly against olaparib plus cediranib in ovarian cancer. Separate comparisons against olaparib alone in OCTOVA cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "ovarian",
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["paclitaxel"],
        comparator: [{ kind: "strategy", id: "olaparib-cediranib" }],
        premises: ["report-octova-pfs", "p179-claim-oct-combo"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Ranking weekly paclitaxel against olaparib plus cediranib through their shared olaparib control assumes the two OCTOVA contrasts are precise enough to distinguish the experimental arms.",
            from: ["report-octova-pfs", "p179-claim-oct-combo"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "OCTOVA was not powered to compare weekly paclitaxel directly against olaparib plus cediranib, and the combination contrast used a narrow screening confidence interval rather than a definitive head-to-head test.",
              basis: { claim: "p179-claim-oct-combo" },
            },
          },
        ],
      },
    ],

    "indolent-mantle-lymphoma": [
      // [59] RELEVANCE vs GALLIUM
      {
        id: "w8c-fl-lenalidomide-rituximab-vs-obinutuzumab-chemo-indirect",
        statement:
          "No randomised trial in the evidence compares lenalidomide plus rituximab head to head against obinutuzumab plus investigator-choice chemotherapy in untreated advanced follicular lymphoma. Separate trials against rituximab plus investigator-choice chemotherapy cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "follicular-lymphoma",
          flSetting: ["advanced-untreated-needing-treatment"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lenalidomide", "rituximab"],
        comparator: ["obinutuzumab", { kind: "strategy", id: "fl-investigator-choice-chemotherapy" }],
        premises: ["p149-relevance-os-claim", "iml-gallium-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lenalidomide plus rituximab against obinutuzumab plus chemotherapy through rituximab plus chemotherapy assumes RELEVANCE and GALLIUM used comparable chemotherapy backbones and observed overall survival over comparable follow-up.",
            from: ["p149-relevance-os-claim", "iml-gallium-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The RELEVANCE survival estimate comes from early follow-up whereas GALLIUM reported long-term survival, both confidence intervals crossed no effect, and the mix of investigator-choice chemotherapy backbones differed between trials.",
              basis: { claim: "p149-relevance-os-claim" },
            },
          },
        ],
      },
    ],

    "t-cell-lymphoma": [
      // [60] ECHELON-2 vs Ro-CHOP
      {
        id: "w8c-ptcl-bv-chp-vs-romidepsin-chop-indirect",
        statement:
          "No randomised trial in the evidence compares brentuximab vedotin plus cyclophosphamide, doxorubicin and prednisone head to head against romidepsin plus CHOP in untreated peripheral T-cell lymphoma. Separate trials against CHOP cannot establish which regimen gives longer progression-free survival.",
        situation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclSetting: ["untreated-ptcl"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["brentuximab-vedotin", "cyclophosphamide", "doxorubicin", "prednisone"],
        comparator: ["romidepsin", "cyclophosphamide", "doxorubicin", "prednisone", "vincristine"],
        premises: ["tcl-echelon-pfs", "tcl-ro-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing brentuximab vedotin plus CHP against romidepsin plus CHOP through CHOP assumes ECHELON-2 and the romidepsin trial enrolled comparable peripheral T-cell lymphoma subtypes with similar control-arm progression risk.",
            from: ["tcl-echelon-pfs", "tcl-ro-pfs"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ECHELON-2 restricted enrolment to CD30-positive disease dominated by systemic anaplastic large cell lymphoma with substantially longer control-arm median progression-free survival than the romidepsin trial, which enrolled a different histological mix.",
              basis: { claim: "tcl-echelon-pfs" },
            },
          },
        ],
      },
    ],
  },
});
