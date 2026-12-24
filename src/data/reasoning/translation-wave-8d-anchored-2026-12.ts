import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// Anchored indirect comparisons for Neuro, Thoracic, Head & Neck, Melanoma, and Sarcoma slices.
// Each claim links two regimens tested against a shared anchor control without a head-to-head trial in this evidence.
export const translationWave8dAnchored = defineTranslationWave({
  wave: "translation-wave-8d-anchored-2026-12",
  slices: {
    "nsclc-resected": [
      {
        id: "w8d-nsclc-nivo-ipi-vs-periop-nivo-indirect",
        statement:
          "No randomised trial in this evidence compares neoadjuvant nivolumab plus ipilimumab head to head with perioperative nivolumab plus preoperative platinum-doublet chemotherapy. Separate trials against preoperative platinum-doublet chemotherapy cannot establish which improves event-free survival more.",
        situation: {
          cancer: "nsclc",
          phase: ["neoadjuvant"],
          lungStage: ["II", "IIIA"],
        },
        outcome: {
          endpoint: "event-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: [
          "nivolumab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        premises: ["39778121-efs-claim", "wave9h-cm77t-efs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Using preoperative platinum-doublet chemotherapy as the shared anchor assumes the two trials had comparable enrolled stage distributions, staging criteria, surgical resection rates, and control-arm event-free survival.",
            from: ["39778121-efs-claim", "wave9h-cm77t-efs-hr-claim"],
            bridges: ["intervention", "comparator", "lungStage", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CheckMate 816 enrolled stage IB to IIIA disease under AJCC seventh-edition staging without postoperative immunotherapy, whereas CheckMate 77T enrolled stage II to IIIB disease and included postoperative nivolumab.",
              basis: { claim: "wave9h-cm77t-efs-hr-claim" },
            },
          },
        ],
      },
    ],

    "glioblastoma-mgmt": [
      {
        id: "w8d-gbm-bev-tmz-vs-lomustine-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-methylated glioblastoma, no randomised trial in this evidence compares bevacizumab plus temozolomide chemoradiation head to head with lomustine plus temozolomide chemoradiation. Separate trials against standard temozolomide chemoradiation cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["methylated"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bevacizumab-glioma", "temozolomide"],
        comparator: ["lomustine", "temozolomide"],
        premises: ["gbm-bev-os", "gbm-ceteg-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the overall bevacizumab effect applies to MGMT-methylated tumours and that control-arm survival and follow-up are comparable across trials.",
            from: ["gbm-bev-os", "gbm-ceteg-os"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "AVAglio and RTOG-0825 enrolled patients unselected for MGMT promoter methylation, whereas CeTeG was a small trial restricted to MGMT-methylated glioblastoma.",
              basis: { claim: "gbm-ceteg-os" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-bev-tmz-vs-nivo-indirect",
        statement:
          "In newly diagnosed MGMT-unmethylated glioblastoma, no randomised trial in this evidence compares bevacizumab plus temozolomide chemoradiation head to head with nivolumab plus radiation. Separate trials against standard temozolomide chemoradiation cannot establish which gives longer overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["unmethylated"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bevacizumab-glioma", "temozolomide"],
        comparator: ["nivolumab"],
        premises: ["gbm-bev-os", "gbm-cm498-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on temozolomide chemoradiation assumes the overall bevacizumab contrast holds in MGMT-unmethylated disease and that enrolled populations and control-arm outcomes are comparable across trials.",
            from: ["gbm-bev-os", "gbm-cm498-os"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "AVAglio and RTOG-0825 enrolled patients regardless of MGMT methylation status and added bevacizumab to temozolomide, whereas CheckMate-498 restricted enrolment to unmethylated tumours and omitted temozolomide in the nivolumab arm.",
              basis: { claim: "gbm-cm498-os" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-bev-tmz-vs-nivo-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-methylated or indeterminate glioblastoma, no randomised trial in this evidence compares adding bevacizumab head to head with adding nivolumab to temozolomide chemoradiation. Separate trials against standard temozolomide chemoradiation cannot establish which is better for overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["methylated", "indeterminate"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bevacizumab-glioma", "temozolomide"],
        comparator: ["nivolumab", "temozolomide"],
        premises: ["gbm-bev-os", "gbm-cm548-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on temozolomide chemoradiation assumes the unselected bevacizumab effect applies to methylated or indeterminate tumours and that baseline prognosis and follow-up are comparable across trials.",
            from: ["gbm-bev-os", "gbm-cm548-os"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "AVAglio and RTOG-0825 enrolled patients unselected for MGMT status, whereas CheckMate-548 was restricted to methylated or indeterminate tumours with different era and post-progression care.",
              basis: { claim: "gbm-cm548-os" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-bev-tmz-vs-marizomib-tmz-indirect",
        statement:
          "In newly diagnosed glioblastoma, no randomised trial in this evidence compares adding bevacizumab head to head with adding marizomib to standard temozolomide chemoradiation. Separate trials against temozolomide chemoradiation alone cannot establish which yields better overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bevacizumab-glioma", "temozolomide"],
        comparator: ["temozolomide", { kind: "strategy", id: "marizomib" }],
        premises: ["gbm-bev-os", "38502052-os-itt-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the enrolled populations, control-arm survival, and subsequent salvage treatments are comparable across the bevacizumab trials and EORTC 1709.",
            from: ["gbm-bev-os", "38502052-os-itt-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The bevacizumab summary spans AVAglio and RTOG-0825 with opposite point estimates around no effect, and differences in trial era, eligibility, and salvage therapy limit cross-trial comparison with EORTC 1709.",
              basis: { claim: "gbm-bev-os" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-lomustine-tmz-vs-nivo-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-methylated glioblastoma, no randomised trial in this evidence compares lomustine plus temozolomide chemoradiation head to head with nivolumab plus temozolomide chemoradiation. Separate trials against standard temozolomide chemoradiation cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["methylated"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lomustine", "temozolomide"],
        comparator: ["nivolumab", "temozolomide"],
        premises: ["gbm-ceteg-os", "gbm-cm548-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the CheckMate-548 result holds in strictly MGMT-methylated tumours and that patient selection, control-arm outcomes, and follow-up are comparable across trials.",
            from: ["gbm-ceteg-os", "gbm-cm548-os"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CeTeG analysed a smaller strictly methylated cohort of patients who started assigned chemotherapy, whereas CheckMate-548 enrolled methylated or indeterminate tumours with broader international eligibility.",
              basis: { claim: "gbm-ceteg-os" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-lomustine-tmz-vs-marizomib-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-methylated glioblastoma, no randomised trial in this evidence compares lomustine plus temozolomide chemoradiation head to head with marizomib plus temozolomide chemoradiation. Separate trials against standard temozolomide chemoradiation cannot establish which is better for overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["methylated"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lomustine", "temozolomide"],
        comparator: ["temozolomide", { kind: "strategy", id: "marizomib" }],
        premises: ["gbm-ceteg-os", "38502052-os-itt-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the overall EORTC 1709 marizomib contrast applies to MGMT-methylated tumours and that control-arm outcomes and follow-up are comparable across trials.",
            from: ["gbm-ceteg-os", "38502052-os-itt-hr-claim"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CeTeG was restricted to MGMT-methylated glioblastoma in a smaller modified cohort, whereas EORTC 1709 enrolled all newly diagnosed glioblastoma regardless of MGMT promoter status.",
              basis: { claim: "38502052-os-itt-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-nivo-vs-marizomib-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-unmethylated glioblastoma, no randomised trial in this evidence compares nivolumab plus radiation head to head with marizomib plus temozolomide chemoradiation. Separate trials against standard temozolomide chemoradiation cannot establish which gives longer overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["unmethylated"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab"],
        comparator: ["temozolomide", { kind: "strategy", id: "marizomib" }],
        premises: ["gbm-cm498-os", "38502052-os-itt-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the overall EORTC 1709 marizomib contrast holds in MGMT-unmethylated tumours and that control-arm survival and follow-up are comparable across trials.",
            from: ["gbm-cm498-os", "38502052-os-itt-hr-claim"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CheckMate-498 restricted enrolment to MGMT-unmethylated tumours and replaced temozolomide with nivolumab, whereas EORTC 1709 enrolled unselected newly diagnosed glioblastoma and added marizomib to temozolomide.",
              basis: { claim: "38502052-os-itt-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-gbm-nivo-tmz-vs-marizomib-tmz-indirect",
        statement:
          "In newly diagnosed MGMT-methylated or indeterminate glioblastoma, no randomised trial in this evidence compares adding nivolumab head to head with adding marizomib to standard temozolomide chemoradiation. Separate trials against temozolomide chemoradiation alone cannot establish which is better for overall survival.",
        situation: {
          cancer: "glioblastoma",
          gbmSetting: ["initial"],
          mgmtMethylation: ["methylated", "indeterminate"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "temozolomide"],
        comparator: ["temozolomide", { kind: "strategy", id: "marizomib" }],
        premises: ["gbm-cm548-os", "38502052-os-itt-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on standard temozolomide chemoradiation assumes the unselected EORTC 1709 marizomib effect applies to methylated or indeterminate tumours and that control-arm outcomes and follow-up are comparable across trials.",
            from: ["gbm-cm548-os", "38502052-os-itt-hr-claim"],
            bridges: ["intervention", "comparator", "mgmtMethylation", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CheckMate-548 enrolled only methylated or indeterminate tumours, whereas EORTC 1709 reported intention-to-treat overall survival across unselected newly diagnosed glioblastoma.",
              basis: { claim: "38502052-os-itt-hr-claim" },
            },
          },
        ],
      },
    ],

    "melanoma-io": [
      {
        id: "w8d-mel-bempeg-nivo-vs-ipi-nivo-indirect",
        statement:
          "In previously untreated unresectable or metastatic melanoma, no randomised trial in this evidence compares bempegaldesleukin plus nivolumab head to head with ipilimumab plus nivolumab. Separate trials against nivolumab alone cannot establish which yields longer overall survival.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bempegaldesleukin", "nivolumab"],
        comparator: ["ipilimumab", "nivolumab"],
        premises: ["37651676-os-hr-claim", "mel-nivo-ipi-vs-nivo"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on nivolumab monotherapy assumes the enrolled populations, control-arm survival, and follow-up duration are comparable between PIVOT-IO-001 and CheckMate-067.",
            from: ["37651676-os-hr-claim", "mel-nivo-ipi-vs-nivo"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "PIVOT-IO-001 reported an early interim overall survival analysis with short follow-up, whereas CheckMate-067 reported a descriptive long-term comparison that was not powered against nivolumab alone.",
              basis: { claim: "37651676-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-mel-bempeg-nivo-vs-rela-nivo-indirect",
        statement:
          "In previously untreated unresectable or metastatic melanoma, no randomised trial in this evidence compares bempegaldesleukin plus nivolumab head to head with relatlimab plus nivolumab. Separate trials against nivolumab alone cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["bempegaldesleukin", "nivolumab"],
        comparator: ["relatlimab-nivolumab"],
        premises: ["37651676-os-hr-claim", "mel-relatlimab-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on nivolumab monotherapy assumes patient characteristics, control-arm outcomes, and follow-up maturity are comparable between PIVOT-IO-001 and RELATIVITY-047.",
            from: ["37651676-os-hr-claim", "mel-relatlimab-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "PIVOT-IO-001 reported an early interim survival cut with wide multiplicity-adjusted intervals, whereas RELATIVITY-047 had longer follow-up and its formal survival test missed its significance threshold.",
              basis: { claim: "37651676-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-mel-ipi-vs-ipi-gp100-indirect",
        statement:
          "In previously treated advanced melanoma, this evidence compares ipilimumab alone and ipilimumab plus the gp100 peptide vaccine each against the peptide vaccine alone, without a direct head-to-head comparison claim between them. Comparing those two contrasts against the shared vaccine control cannot establish whether adding the vaccine to ipilimumab improves overall survival.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ipilimumab"],
        comparator: [
          "ipilimumab",
          { kind: "strategy", id: "gp100-peptide-vaccine" },
        ],
        premises: ["p177-hodi-mono-claim", "p177-hodi-combo-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on the shared gp100 peptide vaccine control assumes the two contrasts are sufficiently precise and comparable over follow-up to distinguish ipilimumab alone from ipilimumab plus the vaccine.",
            from: ["p177-hodi-mono-claim", "p177-hodi-combo-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both contrasts compare an ipilimumab arm against the same peptide vaccine control with overlapping confidence intervals and do not directly test whether adding the vaccine changes survival.",
              basis: { claim: "p177-hodi-combo-claim" },
            },
          },
        ],
      },
    ],

    "hnscc-treatment": [
      {
        id: "w8d-hnscc-pembro-chemo-vs-nivo-ipi-indirect",
        statement:
          "In first-line recurrent or metastatic head and neck squamous cell carcinoma, no randomised trial in this evidence compares pembrolizumab plus platinum and fluorouracil head to head with nivolumab plus ipilimumab. Separate trials against cetuximab plus platinum and fluorouracil cannot establish which improves overall survival more.",
        situation: {
          cancer: "recurrent-metastatic-hnscc",
          phase: ["metastatic-first-line"],
          hnsccPlatinumStatus: ["not-refractory"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["hn-k048-combo-total", "36473143-os-hr-all-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on cetuximab plus platinum and fluorouracil assumes enrolled populations, control-arm survival, subsequent immunotherapy use, and follow-up duration are comparable between KEYNOTE-048 and CheckMate 651.",
            from: ["hn-k048-combo-total", "36473143-os-hr-all-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "KEYNOTE-048 reported long-term survival after extended follow-up, whereas CheckMate 651 enrolled a later cohort in which subsequent immunotherapy and control-arm outcomes may differ.",
              basis: { claim: "36473143-os-hr-all-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-hnscc-nivo-ipi-vs-pembro-mono-indirect",
        statement:
          "In first-line recurrent or metastatic head and neck squamous cell carcinoma, no randomised trial in this evidence compares nivolumab plus ipilimumab head to head with pembrolizumab alone. Separate trials against cetuximab plus platinum and fluorouracil cannot establish which gives longer overall survival.",
        situation: {
          cancer: "recurrent-metastatic-hnscc",
          phase: ["metastatic-first-line"],
          hnsccPlatinumStatus: ["not-refractory"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: ["pembrolizumab"],
        premises: ["36473143-os-hr-all-claim", "hn-k048-mono-total"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on cetuximab plus platinum and fluorouracil assumes baseline biomarker distributions, control-arm survival, subsequent therapy, and follow-up are comparable between CheckMate 651 and KEYNOTE-048.",
            from: ["36473143-os-hr-all-claim", "hn-k048-mono-total"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CheckMate 651 and KEYNOTE-048 differed in trial era, follow-up duration, and control-arm subsequent immunotherapy exposure, which can shift overall survival contrasts against EXTREME.",
              basis: { claim: "36473143-os-hr-all-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-hnscc-cetuximab-rt-vs-xevinapant-cisplatin-rt-indirect",
        statement:
          "In cisplatin-eligible locoregionally advanced head and neck squamous cell carcinoma treated with definitive radiotherapy, no randomised trial in this evidence compares cetuximab plus radiotherapy head to head with xevinapant plus cisplatin chemoradiotherapy. Separate trials against cisplatin plus definitive radiotherapy cannot establish which yields better overall survival.",
        situation: {
          cancer: "head-and-neck",
          hnsccPathway: ["definitive-radiotherapy"],
          hnsccCisplatinFitness: ["eligible"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "cetuximab",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: [
          "xevinapant",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        premises: ["33052757-os-hr-claim", "40902136-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on cisplatin plus definitive radiotherapy assumes enrolled tumour sites, HPV status mix, cisplatin dosing schedules, and follow-up maturity are comparable between ARTSCAN III and TrilynX.",
            from: ["33052757-os-hr-claim", "40902136-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "TrilynX reported an interim overall survival analysis in unresected locally advanced disease, whereas ARTSCAN III used an adjusted hazard ratio in a different regional cohort with distinct radiotherapy and follow-up characteristics.",
              basis: { claim: "40902136-os-hr-claim" },
            },
          },
        ],
      },
    ],

    "sclc-treatment": [
      {
        id: "w8d-sclc-benm-anlo-chemo-vs-atezo-chemo-indirect",
        statement:
          "In first-line extensive-stage small-cell lung cancer, no randomised trial in this evidence compares benmelstobart plus anlotinib with carboplatin and etoposide head to head with atezolizumab plus carboplatin and etoposide. Separate trials against carboplatin and etoposide alone cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "extensive-stage-sclc",
          phase: ["metastatic-first-line"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["benmelstobart", "anlotinib", "etoposide", "carboplatin"],
        comparator: ["atezolizumab", "carboplatin", "etoposide"],
        premises: ["p548-eter701-os-hr-benm-claim", "sclc-impower-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on carboplatin and etoposide assumes patient demographics, geographic practice patterns, control-arm survival, and follow-up maturity are comparable between ETER701 and IMpower133.",
            from: ["p548-eter701-os-hr-benm-claim", "sclc-impower-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The ETER701 survival estimate comes from a prespecified interim analysis with shorter follow-up, whereas the IMpower133 estimate comes from longer follow-up in a different trial population.",
              basis: { claim: "p548-eter701-os-hr-benm-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-sclc-benm-anlo-chemo-vs-socaz-chemo-indirect",
        statement:
          "In first-line extensive-stage small-cell lung cancer, no randomised trial in this evidence compares benmelstobart plus anlotinib with carboplatin and etoposide head to head with socazolimab plus carboplatin and etoposide. Separate trials against carboplatin and etoposide alone cannot establish which improves overall survival more.",
        situation: {
          cancer: "extensive-stage-sclc",
          phase: ["metastatic-first-line"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["benmelstobart", "anlotinib", "etoposide", "carboplatin"],
        comparator: ["socazolimab", "carboplatin", "etoposide"],
        premises: ["p548-eter701-os-hr-benm-claim", "39800716-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on carboplatin and etoposide assumes enrolled baseline risk, control-arm survival, subsequent treatments, and follow-up maturity are comparable between ETER701 and the socazolimab trial.",
            from: ["p548-eter701-os-hr-benm-claim", "39800716-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ETER701 reported an interim overall survival analysis, whereas the socazolimab trial reported a final survival analysis; differences in follow-up maturity and control-arm outcomes can shift cross-trial rankings.",
              basis: { claim: "p548-eter701-os-hr-benm-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-sclc-anlo-chemo-vs-atezo-chemo-indirect",
        statement:
          "In first-line extensive-stage small-cell lung cancer, no randomised trial in this evidence compares anlotinib plus carboplatin and etoposide head to head with atezolizumab plus carboplatin and etoposide. Separate trials against carboplatin and etoposide alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "extensive-stage-sclc",
          phase: ["metastatic-first-line"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["anlotinib", "etoposide", "carboplatin"],
        comparator: ["atezolizumab", "carboplatin", "etoposide"],
        premises: ["p548-eter701-os-hr-anlo-claim", "sclc-impower-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on carboplatin and etoposide assumes enrolled populations, control-arm survival, and follow-up maturity are comparable between ETER701 and IMpower133.",
            from: ["p548-eter701-os-hr-anlo-claim", "sclc-impower-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The anlotinib contrast comes from a prespecified interim analysis in ETER701, whereas the atezolizumab contrast comes from longer follow-up in IMpower133 with different baseline populations.",
              basis: { claim: "p548-eter701-os-hr-anlo-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-sclc-anlo-chemo-vs-socaz-chemo-indirect",
        statement:
          "In first-line extensive-stage small-cell lung cancer, no randomised trial in this evidence compares anlotinib plus carboplatin and etoposide head to head with socazolimab plus carboplatin and etoposide. Separate trials against carboplatin and etoposide alone cannot establish which yields longer overall survival.",
        situation: {
          cancer: "extensive-stage-sclc",
          phase: ["metastatic-first-line"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["anlotinib", "etoposide", "carboplatin"],
        comparator: ["socazolimab", "carboplatin", "etoposide"],
        premises: ["p548-eter701-os-hr-anlo-claim", "39800716-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on carboplatin and etoposide assumes patient populations, control-arm outcomes, and follow-up maturity are comparable between ETER701 and the socazolimab trial.",
            from: ["p548-eter701-os-hr-anlo-claim", "39800716-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The anlotinib estimate comes from an interim ETER701 analysis with an interval crossing no effect, whereas the socazolimab trial reported a final analysis in a separate cohort.",
              basis: { claim: "p548-eter701-os-hr-anlo-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-sclc-hs20093-vs-liposomal-irinotecan-indirect",
        statement:
          "After progression following first-line platinum chemotherapy for small-cell lung cancer, no randomised trial in this evidence compares risvutatug rezetecan head to head with liposomal irinotecan. Separate trials against topotecan cannot establish which gives longer overall survival.",
        situation: {
          cancer: "sclc",
          platinumResponse: ["progressed"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["hs-20093"],
        comparator: ["liposomal-irinotecan"],
        premises: ["43112883-os-hr-claim", "38648575-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on topotecan assumes enrolled platinum-free intervals, performance status, prior immunotherapy exposure, control-arm survival, and follow-up maturity are comparable between ARTEMIS-008 and RESILIENT.",
            from: ["43112883-os-hr-claim", "38648575-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ARTEMIS-008 reported an interim overall survival analysis, whereas RESILIENT reported final survival in a separate trial cohort where differences in topotecan control-arm outcomes or prior therapy could alter the indirect comparison.",
              basis: { claim: "43112883-os-hr-claim" },
            },
          },
        ],
      },
    ],

    "pleural-mesothelioma": [
      {
        id: "w8d-meso-pegargiminase-chemo-vs-nivo-ipi-indirect",
        statement:
          "In untreated unresectable non-epithelioid pleural mesothelioma, no randomised trial in this evidence compares pegargiminase plus platinum and pemetrexed head to head with nivolumab plus ipilimumab. Separate trials against platinum and pemetrexed alone cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "adi-peg20",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["38358753-os-hr-claim", "meso-cm-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on platinum plus pemetrexed assumes the overall CheckMate 743 survival contrast applies to non-epithelioid disease and that control-arm outcomes and follow-up are comparable across trials.",
            from: ["38358753-os-hr-claim", "meso-cm-os"],
            bridges: ["intervention", "comparator", "mesoHistology", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ATOMIC-Meso enrolled only non-epithelioid pleural mesothelioma, whereas the CheckMate 743 premise covers all histologies combined and has substantially longer follow-up.",
              basis: { claim: "meso-cm-os" },
            },
          },
        ],
      },
      {
        id: "w8d-meso-pegargiminase-chemo-vs-pembro-chemo-indirect",
        statement:
          "In untreated unresectable non-epithelioid pleural mesothelioma, no randomised trial in this evidence compares adding pegargiminase head to head with adding pembrolizumab to platinum and pemetrexed. Separate trials against platinum and pemetrexed alone cannot establish which improves overall survival more.",
        situation: {
          cancer: "pleural-mesothelioma",
          performanceStatus: ["0-1"],
          mesoSetting: ["unresectable-first-line"],
          mesoHistology: ["non-epithelioid"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "adi-peg20",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        comparator: [
          "pembrolizumab",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        premises: ["38358753-os-hr-claim", "meso-kn-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on platinum plus pemetrexed assumes the overall KEYNOTE-483 survival contrast applies to non-epithelioid disease and that control-arm survival and follow-up are comparable across trials.",
            from: ["38358753-os-hr-claim", "meso-kn-os"],
            bridges: ["intervention", "comparator", "mesoHistology", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ATOMIC-Meso restricted enrolment to non-epithelioid pleural mesothelioma, whereas the KEYNOTE-483 premise reflects all histologies combined with different baseline prognosis and control-arm outcomes.",
              basis: { claim: "meso-kn-os" },
            },
          },
        ],
      },
    ],

    "soft-tissue-sarcoma": [
      {
        id: "w8d-sts-gem-doc-vs-dox-olaratumab-indirect",
        statement:
          "In first-line advanced soft-tissue sarcoma, no randomised trial in this evidence compares gemcitabine plus docetaxel head to head with doxorubicin plus olaratumab. Separate trials against doxorubicin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "sarcoma",
          stsHistology: [
            "leiomyosarcoma",
            "synovial-sarcoma",
            "undifferentiated-pleomorphic-sarcoma",
            "malignant-peripheral-nerve-sheath-tumour",
            "liposarcoma",
            "high-grade-myxoid-liposarcoma",
          ],
          stsSetting: ["advanced-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gemcitabine", "docetaxel"],
        comparator: ["doxorubicin", "olaratumab"],
        premises: ["sts-geddis-os", "sts-announce-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on single-agent doxorubicin assumes the mix of sarcoma histologies, prior non-anthracycline treatments, control-arm survival, and follow-up are comparable between GeDDiS and ANNOUNCE.",
            from: ["sts-geddis-os", "sts-announce-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "GeDDiS enrolled previously untreated patients and reported an unadjusted hazard ratio, whereas ANNOUNCE enrolled anthracycline-naive patients with longer control-arm median survival.",
              basis: { claim: "sts-announce-os" },
            },
          },
        ],
      },
      {
        id: "w8d-sts-gem-doc-vs-dox-trabectedin-indirect",
        statement:
          "In first-line advanced leiomyosarcoma, no randomised trial in this evidence compares gemcitabine plus docetaxel head to head with doxorubicin plus trabectedin followed by trabectedin maintenance. Separate trials against doxorubicin alone cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "sarcoma",
          stsHistology: ["leiomyosarcoma"],
          stsSetting: ["advanced-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gemcitabine", "docetaxel"],
        comparator: [
          "doxorubicin",
          {
            kind: "drug",
            id: "trabectedin",
            qualifier: "combination-then-maintenance",
          },
        ],
        premises: ["sts-geddis-os", "sts-lms-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on doxorubicin alone assumes the overall GeDDiS effect across mixed sarcoma histologies holds in leiomyosarcoma and that control-arm survival and follow-up are comparable across trials.",
            from: ["sts-geddis-os", "sts-lms-os"],
            bridges: ["intervention", "comparator", "stsHistology", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "GeDDiS pooled multiple soft-tissue sarcoma histologies with shorter control-arm survival, whereas LMS-04 enrolled only leiomyosarcoma with longer doxorubicin-arm survival.",
              basis: { claim: "sts-geddis-os" },
            },
          },
        ],
      },
      {
        id: "w8d-sts-dox-ifos-vs-dox-olaratumab-indirect",
        statement:
          "In first-line advanced soft-tissue sarcoma, no randomised trial in this evidence compares doxorubicin plus ifosfamide head to head with doxorubicin plus olaratumab. Separate trials against doxorubicin alone cannot establish which yields longer overall survival.",
        situation: {
          cancer: "sarcoma",
          stsHistology: [
            "leiomyosarcoma",
            "synovial-sarcoma",
            "undifferentiated-pleomorphic-sarcoma",
            "malignant-peripheral-nerve-sheath-tumour",
            "liposarcoma",
            "high-grade-myxoid-liposarcoma",
          ],
          stsSetting: ["advanced-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["doxorubicin", "ifosfamide"],
        comparator: ["doxorubicin", "olaratumab"],
        premises: ["sts-eortc-os", "sts-announce-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on doxorubicin alone assumes histology mix, baseline fitness, control-arm survival, and subsequent salvage therapies are comparable between EORTC 62012 and ANNOUNCE.",
            from: ["sts-eortc-os", "sts-announce-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Control-arm median overall survival was substantially longer in ANNOUNCE than in EORTC 62012, reflecting differences in enrolled populations, trial era, and subsequent therapies.",
              basis: { claim: "sts-announce-os" },
            },
          },
        ],
      },
      {
        id: "w8d-sts-dox-olaratumab-vs-dox-trabectedin-indirect",
        statement:
          "In first-line advanced leiomyosarcoma, no randomised trial in this evidence compares doxorubicin plus olaratumab head to head with doxorubicin plus trabectedin followed by trabectedin maintenance. Separate trials against doxorubicin alone cannot establish which improves overall survival more.",
        situation: {
          cancer: "sarcoma",
          stsHistology: ["leiomyosarcoma"],
          stsSetting: ["advanced-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["doxorubicin", "olaratumab"],
        comparator: [
          "doxorubicin",
          {
            kind: "drug",
            id: "trabectedin",
            qualifier: "combination-then-maintenance",
          },
        ],
        premises: ["sts-announce-os", "sts-lms-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on doxorubicin alone assumes the overall ANNOUNCE result across mixed sarcoma histologies holds in leiomyosarcoma and that control-arm outcomes and follow-up are comparable across trials.",
            from: ["sts-announce-os", "sts-lms-os"],
            bridges: ["intervention", "comparator", "stsHistology", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ANNOUNCE enrolled multiple anthracycline-naive sarcoma histologies, whereas LMS-04 was restricted to previously untreated leiomyosarcoma with longer doxorubicin-arm survival.",
              basis: { claim: "sts-announce-os" },
            },
          },
        ],
      },
      {
        id: "w8d-sts-dox-ifos-vs-dox-trabectedin-pfs-indirect",
        statement:
          "In first-line advanced leiomyosarcoma, no randomised trial in this evidence compares doxorubicin plus ifosfamide head to head with doxorubicin plus trabectedin followed by trabectedin maintenance. Separate trials against doxorubicin alone cannot establish which delays progression longer.",
        situation: {
          cancer: "sarcoma",
          stsHistology: ["leiomyosarcoma"],
          stsSetting: ["advanced-first-line"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["doxorubicin", "ifosfamide"],
        comparator: [
          "doxorubicin",
          {
            kind: "drug",
            id: "trabectedin",
            qualifier: "combination-then-maintenance",
          },
        ],
        premises: ["sts-eortc-pfs", "sts-lms-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on doxorubicin alone assumes the overall EORTC 62012 progression-free survival effect across mixed high-grade sarcomas holds in leiomyosarcoma and that control-arm progression outcomes and assessment schedules are comparable.",
            from: ["sts-eortc-pfs", "sts-lms-pfs"],
            bridges: ["intervention", "comparator", "stsHistology", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "EORTC 62012 enrolled multiple high-grade sarcoma histologies, whereas LMS-04 enrolled only leiomyosarcoma and had longer control-arm progression-free survival.",
              basis: { claim: "sts-eortc-pfs" },
            },
          },
        ],
      },
    ],

    "nasopharyngeal-carcinoma": [
      {
        id: "w8d-npc-doc-cis-ic-vs-gem-cis-ic-indirect",
        statement:
          "In locoregionally advanced untreated nasopharyngeal carcinoma, no randomised trial in this evidence compares docetaxel and cisplatin induction before cisplatin chemoradiotherapy head to head with gemcitabine and cisplatin induction before cisplatin chemoradiotherapy. Separate trials against concurrent cisplatin chemoradiotherapy alone cannot establish which improves overall survival more.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["locoregionally-advanced-untreated"],
          npcRiskGroup: ["n2-3-or-t4n1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "docetaxel",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: [
          "gemcitabine",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        premises: ["40233976-os-hr-claim", "npc-gem2012-os-hr"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on concurrent cisplatin chemoradiotherapy assumes the gemcitabine-cisplatin induction effect holds in the narrower node-positive risk group and that radiotherapy delivery, follow-up, and survival time origin are comparable across trials.",
            from: ["40233976-os-hr-claim", "npc-gem2012-os-hr"],
            bridges: ["intervention", "comparator", "npcRiskGroup", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The gemcitabine-cisplatin trial included a broader stage risk group than the docetaxel-cisplatin trial, and the two trials differed in induction cycle schedule and survival time origin.",
              basis: { claim: "npc-gem2012-os-hr" },
            },
          },
        ],
      },
      {
        id: "w8d-npc-doc-cis-ic-vs-nedaplatin-rt-indirect",
        statement:
          "In locoregionally advanced untreated nasopharyngeal carcinoma, no randomised trial in this evidence compares docetaxel and cisplatin induction before cisplatin chemoradiotherapy head to head with concurrent nedaplatin and radiotherapy. Separate trials against concurrent cisplatin and definitive radiotherapy cannot establish which yields longer overall survival.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["locoregionally-advanced-untreated"],
          npcRiskGroup: ["n2-3-or-t4n1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "docetaxel",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: [
          "nedaplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        premises: ["40233976-os-hr-claim", "34928359-os-hr-itt-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on concurrent cisplatin and radiotherapy assumes the nedaplatin contrast across broader locoregionally advanced stages holds in higher-risk node-positive disease and that control-arm outcomes and follow-up are comparable across trials.",
            from: ["40233976-os-hr-claim", "34928359-os-hr-itt-claim"],
            bridges: ["intervention", "comparator", "npcRiskGroup", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The nedaplatin trial enrolled a broader stage II to IVB population with few deaths and tested platinum substitution rather than induction intensification, limiting comparability with the higher-risk docetaxel-cisplatin trial.",
              basis: { claim: "34928359-os-hr-itt-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-npc-gem-cis-ic-vs-nedaplatin-rt-indirect",
        statement:
          "In locoregionally advanced untreated nasopharyngeal carcinoma, no randomised trial in this evidence compares gemcitabine and cisplatin induction before cisplatin chemoradiotherapy head to head with concurrent nedaplatin and radiotherapy. Separate trials against concurrent cisplatin and definitive radiotherapy cannot establish which gives longer overall survival.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["locoregionally-advanced-untreated"],
          npcRiskGroup: ["n2-3-or-t4n1", "t3n1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "gemcitabine",
          "cisplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        comparator: [
          "nedaplatin",
          { kind: "radiotherapy", id: "definitive-radiotherapy" },
        ],
        premises: ["npc-gem2012-os-hr", "34928359-os-hr-itt-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on concurrent cisplatin and radiotherapy assumes the nedaplatin contrast across stage II to IVB disease holds in the higher-risk induction trial population and that control-arm survival and follow-up are comparable.",
            from: ["npc-gem2012-os-hr", "34928359-os-hr-itt-claim"],
            bridges: ["intervention", "comparator", "npcRiskGroup", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The nedaplatin trial included lower-risk stage II disease with limited death events, whereas the gemcitabine-cisplatin induction trial enrolled higher-risk locoregionally advanced disease.",
              basis: { claim: "34928359-os-hr-itt-claim" },
            },
          },
        ],
      },
      {
        id: "w8d-npc-camrelizumab-vs-tislelizumab-chemo-indirect",
        statement:
          "In first-line recurrent or metastatic nasopharyngeal carcinoma, no randomised trial in this evidence compares camrelizumab plus gemcitabine and cisplatin head to head with tislelizumab plus gemcitabine and cisplatin. Separate trials against gemcitabine and cisplatin alone cannot establish which lengthens overall survival more.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["recurrent-or-metastatic"],
          npcPriorSystemic: ["none"],
          npcPriorPd1: ["none"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "gemcitabine", "cisplatin"],
        comparator: ["tislelizumab", "gemcitabine", "cisplatin"],
        premises: ["npc-cap-os-hr", "npc-r309-os-hr"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on gemcitabine and cisplatin assumes baseline disease burden, control-arm survival, crossover to immunotherapy after progression, and follow-up duration are comparable between CAPTAIN-1st and RATIONALE-309.",
            from: ["npc-cap-os-hr", "npc-r309-os-hr"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Control-arm median survival was longer in RATIONALE-309 than in CAPTAIN-1st and the tislelizumab survival interval included no effect, reflecting differences in trial populations, crossover, or follow-up.",
              basis: { claim: "npc-r309-os-hr" },
            },
          },
        ],
      },
      {
        id: "w8d-npc-tislelizumab-vs-toripalimab-chemo-indirect",
        statement:
          "In first-line recurrent or metastatic nasopharyngeal carcinoma, no randomised trial in this evidence compares tislelizumab plus gemcitabine and cisplatin head to head with toripalimab plus gemcitabine and cisplatin. Separate trials against gemcitabine and cisplatin alone cannot establish which improves overall survival more.",
        situation: {
          cancer: "nasopharyngeal",
          npcSetting: ["recurrent-or-metastatic"],
          npcPriorSystemic: ["none"],
          npcPriorPd1: ["none"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tislelizumab", "gemcitabine", "cisplatin"],
        comparator: ["toripalimab", "gemcitabine", "cisplatin"],
        premises: ["npc-r309-os-hr", "npc-jup-os-hr"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on gemcitabine and cisplatin assumes enrolled patient risk, subsequent immunotherapy crossover, control-arm survival, and follow-up maturity are comparable between RATIONALE-309 and JUPITER-02.",
            from: ["npc-r309-os-hr", "npc-jup-os-hr"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "RATIONALE-309's overall survival interval included no effect, whereas JUPITER-02 had not reached median survival in the toripalimab arm; differences in post-progression immunotherapy and follow-up prevent direct ranking.",
              basis: { claim: "npc-r309-os-hr" },
            },
          },
        ],
      },
    ],

    "idh-mutant-glioma": [
      {
        id: "w8d-idhg-rt-pcv-vs-tmz-oligo-pfs-indirect",
        statement:
          "In high-risk grade 2 oligodendroglioma needing immediate postoperative treatment, no randomised trial in this evidence compares brain radiotherapy followed by procarbazine, lomustine, and vincristine head to head with temozolomide alone. Separate trials against brain radiotherapy alone cannot establish which delays progression longer.",
        situation: {
          cancer: "oligodendroglioma",
          idhgGrade: ["2"],
          idhgPriorTherapy: ["surgery-only"],
          idhgTreatmentNeed: ["needed-now"],
          idhgRisk: ["high-risk"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "radiotherapy", id: "brain-radiotherapy" },
          "procarbazine",
          "lomustine",
          "vincristine",
        ],
        comparator: ["temozolomide"],
        premises: [
          "p98-rt-pfs-hr-oligodendroglioma-claim",
          "idhg-e22033-pfs-oligodendroglioma",
        ],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Anchoring on brain radiotherapy alone assumes the EORTC 22033 progression-free survival contrast across high-risk grade 2 gliomas holds specifically in oligodendroglioma and that risk criteria and follow-up are comparable with RTOG 9802.",
            from: [
              "p98-rt-pfs-hr-oligodendroglioma-claim",
              "idhg-e22033-pfs-oligodendroglioma",
            ],
            bridges: ["intervention", "comparator", "idhgRisk", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "EORTC 22033 reported an unadjusted hazard ratio across all high-risk grade 2 gliomas rather than an oligodendroglioma-specific estimate, and used different high-risk criteria and shorter follow-up than RTOG 9802.",
              basis: { claim: "idhg-e22033-pfs-oligodendroglioma" },
            },
          },
        ],
      },
    ],
  },
});
