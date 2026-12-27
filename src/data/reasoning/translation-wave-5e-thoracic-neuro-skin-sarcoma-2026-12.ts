import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 5E (Thoracic, CNS, Skin & Sarcoma, December 2026):
 * Bridges the 11 remaining unbridged absence claims across small-cell lung cancer, glioblastoma, melanoma,
 * basal cell carcinoma, Merkel cell carcinoma, GIST and soft-tissue sarcoma, and adds protocol enrolment-envelope
 * translations for people excluded by pivotal trials (ECOG 2, older adults, active brain metastases, reduced LVEF)
 * across ten slices. Every protocol bound is quoted from the registry criteria held in the enrolment envelopes.
 */
export const translationWave5eThoracicNeuroSkinSarcoma = defineTranslationWave({
  wave: "translation-wave-5e-thoracic-neuro-skin-sarcoma-2026-12",
  slices: {
    "sclc-treatment": [
      {
        id: "sclc-limited-pci-survival-translation",
        statement:
          "No final peer-reviewed randomised overall survival result compares MRI surveillance alone with surveillance plus prophylactic cranial irradiation in limited-stage small-cell lung cancer; carrying survival evidence from a pooled meta-analysis and from an extensive-stage trial with scheduled MRI to this setting assumes the effect of irradiation transfers across stage and surveillance practice.",
        situation: {
          cancer: "limited-stage-sclc",
          platinumResponse: ["complete-or-partial", "no-evidence-of-disease", "stable"],
          cnsMetastasisStatus: ["none"],
          sclcTreatmentPoint: ["after-concurrent-chemoradiotherapy"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          { kind: "radiotherapy", id: "prophylactic-cranial-irradiation" },
          { kind: "observation", id: "scheduled-brain-mri" },
        ],
        comparator: [{ kind: "observation", id: "scheduled-brain-mri" }],
        premises: ["sclc-auperin-os", "sclc-takahashi-os", "sclc-limited-pci-survival-gap"],
        absencePremises: ["sclc-limited-pci-survival-gap"],
        assumptions: [
          {
            id: "auperin-pci-benefit-under-mri",
            kind: "effect-homogeneity",
            statement:
              "The survival benefit of prophylactic cranial irradiation pooled across patients in complete remission, most of whom were not under scheduled MRI surveillance, is assumed to hold in limited-stage disease when brain MRI surveillance is scheduled after concurrent chemoradiotherapy, whatever the response category.",
            from: ["sclc-auperin-os"],
            bridges: ["cancer", "platinumResponse", "cnsMetastasisStatus", "sclcTreatmentPoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "sclc-limited-pci-survival-gap",
            defeater: {
              id: "sclc-limited-pci-no-final-rct",
              statement:
                "The searches found no final peer-reviewed randomised overall survival result for MRI surveillance alone versus surveillance plus prophylactic cranial irradiation in limited-stage small-cell lung cancer, and three trials are still ongoing.",
              basis: { claim: "sclc-limited-pci-survival-gap" },
            },
          },
          {
            id: "takahashi-no-benefit-transfers-to-limited-stage",
            kind: "effect-homogeneity",
            statement:
              "The absence of a survival gain from adding prophylactic cranial irradiation to scheduled MRI in extensive-stage disease responding to platinum is assumed to carry to limited-stage disease after chemoradiotherapy.",
            from: ["sclc-takahashi-os"],
            bridges: ["cancer", "sclcTreatmentPoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "sclc-limited-pci-survival-gap",
          },
        ],
      },
      envelopeTranslation({
        id: "sclc-adriatic-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"limited-stage-sclc","platinumResponse":["complete-or-partial","no-evidence-of-disease","stable"],"sclcTreatmentPoint":["after-concurrent-chemoradiotherapy"]},
        premiseClaimId: "sclc-adriatic-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["durvalumab"],
        statement:
          "Applying ADRIATIC's overall survival benefit of durvalumab consolidation after concurrent chemoradiotherapy in limited-stage small-cell lung cancer to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of durvalumab consolidation after concurrent chemoradiotherapy in limited-stage small-cell lung cancer holds in people with ECOG 2 performance status, whom ADRIATIC did not enrol.",
        protocolExclusionStatement:
          "ADRIATIC enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03703297, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03703297",
            text: "ECOG 0 or 1 at enrolment.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sclc-impower133-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {"cancer":"extensive-stage-sclc","phase":["metastatic-first-line"],"performanceStatus":["0-1"]},
        premiseClaimId: "sclc-impower-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["atezolizumab","carboplatin","etoposide"],
        comparator: ["carboplatin","etoposide"],
        statement:
          "Applying IMpower133's overall survival benefit of atezolizumab with carboplatin and etoposide in extensive-stage small-cell lung cancer to people with active or untreated brain metastases assumes the direction of benefit carries to intracranial disease, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the overall survival benefit of atezolizumab with carboplatin and etoposide in extensive-stage small-cell lung cancer holds in people with active, untreated or progressing brain metastases, whom IMpower133 excluded or admitted only once stable.",
        protocolExclusionStatement:
          "IMpower133 excluded people with active or untreated central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02763579, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02763579",
            text: "Active or untreated central nervous system (CNS) metastases as determined by computed tomography (CT) or magnetic resonance imaging (MRI) evaluation",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sclc-caspian-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"extensive-stage-sclc","phase":["metastatic-first-line"],"performanceStatus":["0-1"]},
        premiseClaimId: "sclc-caspian-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["durvalumab",{"kind":"strategy","id":"cisplatin-or-carboplatin"},"etoposide"],
        comparator: [{"kind":"strategy","id":"cisplatin-or-carboplatin"},"etoposide"],
        statement:
          "Applying CASPIAN's overall survival benefit of adding durvalumab to platinum-etoposide in extensive-stage small-cell lung cancer to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of adding durvalumab to platinum-etoposide in extensive-stage small-cell lung cancer holds in people with ECOG 2 performance status, whom CASPIAN did not enrol.",
        protocolExclusionStatement:
          "CASPIAN enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03043872, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03043872",
            text: "ECOG 0 or 1 at enrolment.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sclc-imforte-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"extensive-stage-sclc","phase":["metastatic-maintenance"],"platinumResponse":["complete-or-partial","no-evidence-of-disease","stable"],"sclcTreatmentPoint":["after-atezolizumab-induction"]},
        premiseClaimId: "sclc-imforte-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["lurbinectedin","atezolizumab"],
        comparator: ["atezolizumab"],
        statement:
          "Applying IMforte's overall survival benefit of adding lurbinectedin to atezolizumab maintenance in extensive-stage small-cell lung cancer to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of adding lurbinectedin to atezolizumab maintenance in extensive-stage small-cell lung cancer holds in people with ECOG 2 performance status, whom IMforte did not enrol.",
        protocolExclusionStatement:
          "IMforte enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT05091567, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT05091567",
            text: "ECOG PS of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sclc-dellphi304-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"sclc","phase":["metastatic-later-line"],"performanceStatus":["0-1"],"platinumResponse":["progressed"],"sclcPriorLines":["one"]},
        premiseClaimId: "sclc-dellphi304-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["tarlatamab"],
        comparator: [{"kind":"strategy","id":"investigator-choice-sclc-chemotherapy"}],
        statement:
          "Applying DeLLphi-304's overall survival benefit of tarlatamab over investigator-choice chemotherapy in previously treated small-cell lung cancer to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of tarlatamab over investigator-choice chemotherapy in previously treated small-cell lung cancer holds in people with ECOG 2 performance status, whom DeLLphi-304 did not enrol.",
        protocolExclusionStatement:
          "DeLLphi-304 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT05740566, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT05740566",
            text: "Eastern Cooperative Oncology Group (ECOG) PS of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "sclc-atezolizumab-vs-socazolimab-indirect-translation",
        statement:
          "No randomised trial compares first-line atezolizumab directly against socazolimab, each added to carboplatin and etoposide, in extensive-stage small-cell lung cancer; weighing their overall survival results through the shared chemotherapy control assumes the relative effects are transitive across trials in different populations and care settings.",
        situation: { cancer: "extensive-stage-sclc", phase: ["metastatic-first-line"], performanceStatus: ["0-1"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["atezolizumab", "carboplatin", "etoposide"],
        comparator: ["socazolimab", "carboplatin", "etoposide"],
        premises: ["sclc-impower-os", "39800716-os-claim"],
        assumptions: [
          {
            id: "impower133-chemotherapy-anchor",
            kind: "effect-homogeneity",
            statement:
              "IMpower133's survival gain over carboplatin and etoposide is assumed to be measured against a control that behaves like the control arm of the socazolimab trial, so the two gains can be set side by side.",
            from: ["sclc-impower-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "socazolimab-trial-chemotherapy-anchor",
            kind: "effect-homogeneity",
            statement:
              "The socazolimab trial's survival gain over carboplatin and etoposide is assumed to transfer unchanged to a comparison with atezolizumab, despite differences in enrolment, regional practice and later-line treatment.",
            from: ["39800716-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],
    "pleural-mesothelioma": [
      envelopeTranslation({
        id: "meso-checkmate743-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"pleural-mesothelioma","performanceStatus":["0-1"],"mesoSetting":["unresectable-first-line"]},
        premiseClaimId: "meso-cm-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["nivolumab","ipilimumab"],
        comparator: [{"kind":"strategy","id":"cisplatin-or-carboplatin"},"pemetrexed"],
        statement:
          "Applying CheckMate 743's overall survival benefit of nivolumab plus ipilimumab over platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of nivolumab plus ipilimumab over platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma holds in people with ECOG 2 performance status, whom CheckMate 743 did not enrol.",
        protocolExclusionStatement:
          "CheckMate 743 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02899299, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02899299",
            text: "ECOG Performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "meso-checkmate743-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {"cancer":"pleural-mesothelioma","performanceStatus":["0-1"],"mesoSetting":["unresectable-first-line"]},
        premiseClaimId: "meso-cm-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["nivolumab","ipilimumab"],
        comparator: [{"kind":"strategy","id":"cisplatin-or-carboplatin"},"pemetrexed"],
        statement:
          "Applying CheckMate 743's overall survival benefit of nivolumab plus ipilimumab over platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma to people with active or untreated brain metastases assumes the direction of benefit carries to intracranial disease, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the overall survival benefit of nivolumab plus ipilimumab over platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma holds in people with active, untreated or progressing brain metastases, whom CheckMate 743 excluded or admitted only once stable.",
        protocolExclusionStatement:
          "CheckMate 743 excluded people with active or untreated central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02899299, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02899299",
            text: "Active, untreated central nervous system (CNS) metastasis",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "meso-keynote483-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"pleural-mesothelioma","performanceStatus":["0-1"],"mesoSetting":["unresectable-first-line"]},
        premiseClaimId: "meso-kn-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["pembrolizumab",{"kind":"strategy","id":"cisplatin-or-carboplatin"},"pemetrexed"],
        comparator: [{"kind":"strategy","id":"cisplatin-or-carboplatin"},"pemetrexed"],
        statement:
          "Applying KEYNOTE-483's overall survival benefit of adding pembrolizumab to platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of adding pembrolizumab to platinum-pemetrexed chemotherapy in unresectable pleural mesothelioma holds in people with ECOG 2 performance status, whom KEYNOTE-483 did not enrol.",
        protocolExclusionStatement:
          "KEYNOTE-483 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02784171, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02784171",
            text: "ECOG performance status 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "meso-beat-meso-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"pleural-mesothelioma","performanceStatus":["0-1"],"mesoSetting":["unresectable-first-line"],"mesoHistology":["non-epithelioid"],"mesoBevacizumab":["eligible"]},
        premiseClaimId: "meso-beat-non",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["atezolizumab","bevacizumab","carboplatin","pemetrexed"],
        comparator: ["bevacizumab","carboplatin","pemetrexed"],
        statement:
          "Applying BEAT-meso's overall survival effect of adding atezolizumab to bevacizumab, carboplatin and pemetrexed in non-epithelioid pleural mesothelioma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival effect of adding atezolizumab to bevacizumab, carboplatin and pemetrexed in non-epithelioid pleural mesothelioma holds in people with ECOG 2 performance status, whom BEAT-meso did not enrol.",
        protocolExclusionStatement:
          "BEAT-meso enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03762018, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03762018",
            text: "Performance Status 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "meso-confirm-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"mesothelioma","performanceStatus":["0-1"],"mesoSetting":["progressing-after-platinum"],"mesoCheckpointHistory":["naive"]},
        premiseClaimId: "meso-confirm-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["nivolumab"],
        carries: "direction-only",
        failsTo: "unknown-direction",
        statement:
          "Applying CONFIRM to people with poorer performance status than the trial allowed assumes that nivolumab still improves progression-free survival after platinum chemotherapy.",
        assumptionStatement:
          "Nivolumab still improves progression-free survival after platinum chemotherapy in people whose performance status was outside the range studied in CONFIRM.",
        protocolExclusionStatement:
          "CONFIRM enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03063450, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03063450",
            text: "ECOG PS 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "meso-nivolumab-ipilimumab-vs-pembrolizumab-chemotherapy-indirect-translation",
        statement:
          "No randomised trial compares nivolumab plus ipilimumab directly against pembrolizumab added to platinum and pemetrexed in untreated unresectable pleural mesothelioma; weighing CheckMate 743 against KEYNOTE-483 through their shared platinum and pemetrexed control assumes the relative effects are transitive across trials with different populations and histology mix.",
        situation: { cancer: "pleural-mesothelioma", performanceStatus: ["0-1"], mesoSetting: ["unresectable-first-line"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["pembrolizumab", { kind: "strategy", id: "cisplatin-or-carboplatin" }, "pemetrexed"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["meso-cm-os", "meso-kn-os"],
        assumptions: [
          {
            id: "checkmate-743-chemotherapy-anchor",
            kind: "effect-homogeneity",
            statement:
              "CheckMate 743's survival gain over platinum and pemetrexed is assumed to be measured against a control that behaves like the control arm of KEYNOTE-483.",
            from: ["meso-cm-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "keynote-483-chemotherapy-anchor",
            kind: "effect-homogeneity",
            statement:
              "KEYNOTE-483's survival gain from adding pembrolizumab to platinum and pemetrexed is assumed to transfer to a comparison with nivolumab plus ipilimumab, despite differences in histology mix and follow-up.",
            from: ["meso-kn-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],
    "glioblastoma-mgmt": [
      {
        id: "gbm-niraparib-replacement-translation",
        statement:
          "No overall survival result has been reported from the phase III trial testing niraparib in place of temozolomide for newly diagnosed MGMT-unmethylated glioblastoma; reading its likely effect from the trial that replaced temozolomide with nivolumab assumes a replacement of temozolomide behaves alike across drug classes.",
        situation: { cancer: "glioblastoma", mgmtMethylation: ["unmethylated"], gbmSetting: ["initial"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["niraparib"],
        comparator: ["temozolomide"],
        premises: ["gbm-cm498-os", "gbm-niraparib-pending"],
        absencePremises: ["gbm-niraparib-pending"],
        assumptions: [
          {
            id: "replacement-of-temozolomide-across-agents",
            kind: "exposure-equivalence",
            statement:
              "The direction of the survival comparison seen when nivolumab replaced temozolomide alongside radiotherapy in unmethylated glioblastoma is assumed to indicate what replacing temozolomide with niraparib will show, despite their different mechanisms.",
            from: ["gbm-cm498-os"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gbm-niraparib-pending",
            defeater: {
              id: "gbm-niraparib-os-not-reported",
              statement:
                "The searches found no overall survival result from the phase III trial testing niraparib in place of temozolomide for newly diagnosed MGMT-unmethylated glioblastoma.",
              basis: { claim: "gbm-niraparib-pending" },
            },
          },
        ],
      },
      {
        id: "gbm-lomustine-confirmation-translation",
        statement:
          "No overall survival report is available from either phase III trial seeking to confirm the CeTeG result in MGMT-methylated glioblastoma; reading CeTeG's survival gain from the patients who started assigned chemotherapy as a gain from randomisation assumes the starting clock and analysis population do not change the effect.",
        situation: { cancer: "glioblastoma", mgmtMethylation: ["methylated"], gbmSetting: ["initial"] },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["lomustine", "temozolomide"],
        comparator: ["temozolomide"],
        regimen: "lomustine and temozolomide schedule versus standard chemoradiation",
        premises: ["gbm-ceteg-os", "gbm-lomustine-pending"],
        absencePremises: ["gbm-lomustine-pending"],
        assumptions: [
          {
            id: "ceteg-survival-clock-from-randomisation",
            kind: "clock-shift",
            statement:
              "CeTeG's overall survival comparison, reported in the patients who started their assigned chemotherapy, is assumed to describe the same effect when survival is counted from randomisation.",
            from: ["gbm-ceteg-os"],
            bridges: ["timeOrigin"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "gbm-lomustine-pending",
            defeater: {
              id: "gbm-lomustine-confirmation-pending",
              statement:
                "The searches found no overall survival report from either of the two phase III trials seeking to confirm the CeTeG result in MGMT-methylated glioblastoma.",
              basis: { claim: "gbm-lomustine-pending" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "gbm-eortc26981-older-envelope-translation",
        criterion: "age",
        premiseSituation: {"cancer":"glioblastoma","gbmSetting":["initial"]},
        premiseClaimId: "gbm-stupp",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["temozolomide", { kind: "radiotherapy", id: "brain-radiotherapy" }],
        comparator: [{ kind: "radiotherapy", id: "brain-radiotherapy" }],
        regimen: "conventional radiation with or without temozolomide",
        statement:
          "Applying EORTC 26981's overall survival benefit of adding temozolomide to radiotherapy in newly diagnosed glioblastoma to adults older than the trial's upper age limit assumes the relative effect and the tolerability of treatment persist in older age.",
        assumptionStatement:
          "The overall survival benefit of adding temozolomide to radiotherapy in newly diagnosed glioblastoma holds in adults aged 70 years or older, above the upper age limit of EORTC 26981.",
        protocolExclusionStatement:
          "EORTC 26981 set an upper age limit of 70 years.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00006353, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00006353",
            text: "Age: 18 to 70 Performance status: WHO 0-2",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "melanoma-io": [
      {
        id: "mel-adjuvant-dt-vs-pd1-indirect-translation",
        statement:
          "No randomised trial has compared adjuvant dabrafenib plus trametinib with an adjuvant PD-1 antibody after resection of BRAF V600-mutant stage III melanoma; setting COMBI-AD's placebo-controlled result beside CheckMate-238's nivolumab against ipilimumab result has no shared control arm and assumes relative effects transfer across trials, populations and follow-up.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III"],
          phase: ["adjuvant-after-primary-surgery"],
          brafV600: ["mutant"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
        },
        outcome: { endpoint: "recurrence-free-survival" },
        intervention: ["dabrafenib", "trametinib"],
        comparator: ["nivolumab"],
        premises: [
          "mel-adjuvant-dabrafenib-trametinib-rfs",
          "mel-adjuvant-nivolumab-vs-ipilimumab-rfs",
          "mel-no-rct-adjuvant-dt-vs-pd1",
        ],
        absencePremises: ["mel-no-rct-adjuvant-dt-vs-pd1"],
        assumptions: [
          {
            id: "combi-ad-placebo-contrast-against-pd1",
            kind: "effect-homogeneity",
            statement:
              "COMBI-AD's relapse-free survival benefit over placebo is assumed to be comparable in size to a PD-1 antibody's benefit when the two are weighed against each other without a shared control arm.",
            from: ["mel-adjuvant-dabrafenib-trametinib-rfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mel-no-rct-adjuvant-dt-vs-pd1",
            defeater: {
              id: "mel-adjuvant-dt-vs-pd1-no-rct",
              statement:
                "No randomized trial has compared adjuvant dabrafenib plus trametinib with an adjuvant PD-1 antibody after resection of BRAF V600-mutant stage III melanoma.",
              basis: { claim: "mel-no-rct-adjuvant-dt-vs-pd1" },
            },
          },
          {
            id: "checkmate-238-contrast-in-braf-mutant-disease",
            kind: "effect-homogeneity",
            statement:
              "CheckMate-238's relapse-free survival comparison of nivolumab with ipilimumab in stage IIIB to IV disease regardless of BRAF status is assumed to represent the PD-1 antibody's standing against targeted therapy in BRAF V600-mutant stage III disease.",
            from: ["mel-adjuvant-nivolumab-vs-ipilimumab-rfs"],
            bridges: ["brafV600", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mel-no-rct-adjuvant-dt-vs-pd1",
          },
        ],
      },
      {
        id: "mel-neoadjuvant-os-translation",
        statement:
          "No phase 3 trial has reported overall survival for treatment before surgery against the same treatment after it in stage III melanoma; reading an overall survival advantage for neoadjuvant ipilimumab plus nivolumab from NADINA's event-free survival result assumes event-free survival stands for survival.",
        situation: {
          cancer: "melanoma",
          clinicalStage: ["III"],
          phase: ["neoadjuvant"],
          melanomaNodalPresentation: ["clinically-detected"],
          melanomaPrimary: ["cutaneous", "unknown-primary"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["ipilimumab", "nivolumab"],
        comparator: ["nivolumab"],
        regimen: "neoadjuvant-response-adapted-vs-adjuvant",
        premises: ["mel-nadina-efs", "mel-no-phase3-os-neoadjuvant"],
        absencePremises: ["mel-no-phase3-os-neoadjuvant"],
        assumptions: [
          {
            id: "nadina-efs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "NADINA's event-free survival advantage for neoadjuvant ipilimumab plus nivolumab is assumed to translate into longer overall survival once follow-up matures, despite effective later-line therapy.",
            from: ["mel-nadina-efs"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mel-no-phase3-os-neoadjuvant",
            defeater: {
              id: "mel-neoadjuvant-os-not-reported",
              statement:
                "No phase 3 trial has reported overall survival for treatment before surgery against the same treatment after it in stage III melanoma.",
              basis: { claim: "mel-no-phase3-os-neoadjuvant" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "mel-nadina-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"melanoma","clinicalStage":["III"],"phase":["neoadjuvant"],"melanomaNodalPresentation":["clinically-detected"],"melanomaPrimary":["cutaneous","unknown-primary"]},
        premiseClaimId: "mel-nadina-efs",
        outcome: {"endpoint":"event-free-survival"},
        intervention: ["ipilimumab","nivolumab"],
        comparator: ["nivolumab"],
        regimen: "neoadjuvant-response-adapted-vs-adjuvant",
        statement:
          "Applying NADINA's event-free survival benefit of neoadjuvant ipilimumab plus nivolumab over adjuvant nivolumab in resectable stage III melanoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The event-free survival benefit of neoadjuvant ipilimumab plus nivolumab over adjuvant nivolumab in resectable stage III melanoma holds in people with ECOG 2 performance status, whom NADINA did not enrol.",
        protocolExclusionStatement:
          "NADINA enrolled only people with WHO performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04949113, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04949113",
            text: "World Health Organization (WHO) Performance Status 0 or 1;",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mel-combi-ad-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"melanoma","clinicalStage":["III"],"phase":["adjuvant-after-primary-surgery"],"brafV600":["mutant"],"melanomaPrimary":["cutaneous","unknown-primary"]},
        premiseClaimId: "mel-adjuvant-dabrafenib-trametinib-rfs",
        outcome: {"endpoint":"recurrence-free-survival"},
        intervention: ["dabrafenib","trametinib"],
        statement:
          "Applying COMBI-AD's recurrence-free survival benefit of adjuvant dabrafenib plus trametinib in resected BRAF V600-mutant stage III melanoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The recurrence-free survival benefit of adjuvant dabrafenib plus trametinib in resected BRAF V600-mutant stage III melanoma holds in people with ECOG 2 performance status, whom COMBI-AD did not enrol.",
        protocolExclusionStatement:
          "COMBI-AD enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01682083, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01682083",
            text: "ECOG Performance Status of 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mel-checkmate067-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"melanoma","clinicalStage":["III","IV"],"phase":["metastatic-first-line"],"melanomaPrimary":["cutaneous","unknown-primary"]},
        premiseClaimId: "mel-nivo-ipi-os-vs-ipi",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["ipilimumab","nivolumab"],
        comparator: ["ipilimumab"],
        statement:
          "Applying CheckMate-067's overall survival benefit of nivolumab plus ipilimumab over ipilimumab in unresectable stage III or IV melanoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of nivolumab plus ipilimumab over ipilimumab in unresectable stage III or IV melanoma holds in people with ECOG 2 performance status, whom CheckMate-067 did not enrol.",
        protocolExclusionStatement:
          "CheckMate-067 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01844505, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01844505",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "mel-dreamseq-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {"cancer":"melanoma","clinicalStage":["III","IV"],"phase":["metastatic-first-line"],"brafV600":["mutant"],"melanomaPrimary":["cutaneous","unknown-primary"]},
        premiseClaimId: "mel-dreamseq-io-first",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["ipilimumab","nivolumab"],
        comparator: ["dabrafenib","trametinib"],
        regimen: "immunotherapy-first-vs-targeted-first",
        statement:
          "Applying DREAMseq's overall survival benefit of starting with nivolumab plus ipilimumab before dabrafenib plus trametinib in BRAF V600-mutant metastatic melanoma to people with active or untreated brain metastases assumes the direction of benefit carries to intracranial disease, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the overall survival benefit of starting with nivolumab plus ipilimumab before dabrafenib plus trametinib in BRAF V600-mutant metastatic melanoma holds in people with active, untreated or progressing brain metastases, whom DREAMseq excluded or admitted only once stable.",
        protocolExclusionStatement:
          "DREAMseq excluded people with active or untreated central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02224781, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02224781",
            text: "Patients are ineligible if they have any currently known active and definitive central nervous system (CNS) metastases; patients who have treated brain metastases (with either surgical resection or stereotactic radiosurgery [SRS]) could be eligible",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "bcc-treatment": [
      {
        id: "bcc-watch-satisfaction-translation",
        statement:
          "These searches found no reported randomised comparison of satisfaction after a year of surveillance versus usual treatment in older adults with low-risk basal cell carcinoma; reading satisfaction with surveillance from patient-rated appearance after active treatment assumes appearance ratings stand for satisfaction, that they carry across treatments, and that older adults rate alike.",
        situation: { cancer: "basal-cell-carcinoma", bccRisk: ["low"], ageBand: ["70-or-older"] },
        outcome: { endpoint: "quality-of-life" },
        intervention: [{ kind: "observation", id: "observation" }],
        premises: ["bcc-pdt-appearance", "bcc-watch-satisfaction"],
        absencePremises: ["bcc-watch-satisfaction"],
        assumptions: [
          {
            id: "appearance-rating-stands-for-satisfaction",
            kind: "endpoint-equivalence",
            statement:
              "Patient-rated cosmetic outcome after photodynamic therapy or excision is assumed to indicate how satisfied people will be after a year of surveillance.",
            from: ["bcc-pdt-appearance"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bcc-watch-satisfaction",
            defeater: {
              id: "bcc-watch-satisfaction-no-rct",
              statement:
                "These searches found no reported randomized comparison of satisfaction after a year of surveillance versus usual treatment in older adults with low-risk BCC.",
              basis: { claim: "bcc-watch-satisfaction" },
            },
          },
          {
            id: "active-treatment-ratings-carry-to-surveillance",
            kind: "mechanism",
            statement:
              "Appearance ratings after an active treatment are assumed to inform satisfaction with surveillance because both depend on how the lesion and any scar look over time, even though surveillance involves no treatment.",
            from: ["bcc-pdt-appearance"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bcc-watch-satisfaction",
          },
          {
            id: "older-adults-rate-like-trial-participants",
            kind: "modifier-independence",
            statement:
              "The appearance ratings of mixed-age trial participants are assumed to apply to adults aged 70 years or older, whose priorities about treatment burden may differ.",
            from: ["bcc-pdt-appearance"],
            bridges: ["ageBand"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bcc-watch-satisfaction",
          },
        ],
      },
      {
        id: "bcc-short-course-clearance-translation",
        statement:
          "These searches found no randomised three-year clearance result for short-course fluorouracil plus calcipotriene versus standard fluorouracil in superficial basal cell carcinoma; reading its clearance from trials of standard fluorouracil assumes the shortened schedule with calcipotriene clears lesions as durably as the standard course.",
        situation: { cancer: "basal-cell-carcinoma", bccSubtype: ["superficial"] },
        outcome: { endpoint: "local-treatment-failure", timeOrigin: "post-treatment" },
        intervention: ["fluorouracil"],
        regimen: "short-course-fluorouracil-plus-calcipotriene",
        premises: ["bcc-fu-pdt", "bcc-imi-fu", "bcc-short-course-clearance"],
        absencePremises: ["bcc-short-course-clearance"],
        assumptions: [
          {
            id: "standard-fluorouracil-durability-stands-for-short-course",
            kind: "exposure-equivalence",
            statement:
              "The five-year treatment failure of standard fluorouracil, set against photodynamic therapy, is assumed to stand for the durability of short-course fluorouracil with calcipotriene.",
            from: ["bcc-fu-pdt"],
            bridges: ["comparator", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bcc-short-course-clearance",
            defeater: {
              id: "bcc-short-course-clearance-no-rct",
              statement:
                "These searches found no randomized three-year clearance result for short-course fluorouracil plus calcipotriene versus standard fluorouracil for superficial BCC.",
              basis: { claim: "bcc-short-course-clearance" },
            },
          },
          {
            id: "fluorouracil-arm-of-imiquimod-comparison",
            kind: "exposure-equivalence",
            statement:
              "Fluorouracil's failure rate in its comparison with imiquimod is assumed to be the benchmark that a short-course fluorouracil schedule with calcipotriene must match.",
            from: ["bcc-imi-fu"],
            bridges: ["intervention", "comparator", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bcc-short-course-clearance",
          },
        ],
      },
    ],
    "cutaneous-scc-merkel": [
      {
        id: "csccm-adjuvant-pembrolizumab-merkel-translation",
        statement:
          "The searches found a single published randomised report of an adjuvant checkpoint inhibitor in completely resected Merkel cell carcinoma, the interim nivolumab report, and no published results from the larger pembrolizumab and avelumab trials; expecting a disease-free survival benefit from adjuvant pembrolizumab assumes the nivolumab signal and pembrolizumab's activity in advanced disease transfer to the adjuvant setting.",
        situation: { cancer: "merkel-cell-carcinoma", mccSetting: ["completely-resected"] },
        outcome: { endpoint: "disease-free-survival" },
        intervention: ["pembrolizumab"],
        comparator: [{ kind: "observation", id: "observation" }],
        premises: ["csccm-admec-dfs", "csccm-kn17-orr", "csccm-adjuvant-merkel-pending"],
        absencePremises: ["csccm-adjuvant-merkel-pending"],
        assumptions: [
          {
            id: "nivolumab-signal-stands-for-pembrolizumab",
            kind: "exposure-equivalence",
            statement:
              "The interim disease-free survival signal of adjuvant nivolumab after resection is assumed to stand for adjuvant pembrolizumab, as both block PD-1.",
            from: ["csccm-admec-dfs"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "csccm-adjuvant-merkel-pending",
            defeater: {
              id: "csccm-adjuvant-merkel-results-pending",
              statement:
                "The searches found a single published randomised report of an adjuvant checkpoint inhibitor in Merkel cell carcinoma, the interim nivolumab report, and no published results from the larger pembrolizumab and avelumab trials.",
              basis: { claim: "csccm-adjuvant-merkel-pending" },
            },
          },
          {
            id: "advanced-disease-response-implies-adjuvant-benefit",
            kind: "mechanism",
            statement:
              "Tumour responses to first-line pembrolizumab in advanced Merkel cell carcinoma are assumed to indicate that pembrolizumab can eradicate microscopic residual disease after complete resection.",
            from: ["csccm-kn17-orr"],
            bridges: ["mccSetting", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "csccm-adjuvant-merkel-pending",
          },
        ],
      },
      envelopeTranslation({
        id: "csccm-cpost-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"cutaneous-scc","csccSetting":["high-risk-resected-irradiated"]},
        premiseClaimId: "csccm-cpost-dfs",
        outcome: {"endpoint":"disease-free-survival"},
        intervention: ["cemiplimab"],
        statement:
          "Applying C-POST's disease-free survival benefit of adjuvant cemiplimab after surgery and radiotherapy in high-risk cutaneous squamous cell carcinoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The disease-free survival benefit of adjuvant cemiplimab after surgery and radiotherapy in high-risk cutaneous squamous cell carcinoma holds in people with ECOG 2 performance status, whom C-POST did not enrol.",
        protocolExclusionStatement:
          "C-POST enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03969004, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03969004",
            text: "Eastern Cooperative Oncology Group performance status (ECOG PS) ≤1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "csccm-javelin-merkel-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {"cancer":"merkel-cell-carcinoma","mccSetting":["metastatic"],"mccPriorSystemic":["none"]},
        premiseClaimId: "csccm-jav-b-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["avelumab"],
        carries: "direction-only",
        statement:
          "Applying the avelumab trial's overall survival observed with avelumab as first-line treatment of metastatic Merkel cell carcinoma to people with active or untreated brain metastases assumes the direction of benefit carries to intracranial disease, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the overall survival observed with avelumab as first-line treatment of metastatic Merkel cell carcinoma holds in people with active, untreated or progressing brain metastases, whom the avelumab trial excluded or admitted only once stable.",
        protocolExclusionStatement:
          "The avelumab trial excluded people with active or untreated central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02155647, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02155647",
            text: "Participants with active central nervous system (CNS) metastases are excluded. Participants with a history of treated CNS metastases (by surgery or radiation therapy) are not eligible unless they have fully recovered from treatment, demonstrated no progression for at least 2 months, and do not require continued steroid therapy",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "csccm-keynote017-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"merkel-cell-carcinoma","mccSetting":["recurrent-locally-advanced","metastatic"],"mccPriorSystemic":["none"]},
        premiseClaimId: "csccm-kn17-os-3y",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["pembrolizumab"],
        carries: "direction-only",
        statement:
          "Applying KEYNOTE-017's survival observed with first-line pembrolizumab in advanced Merkel cell carcinoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The survival observed with first-line pembrolizumab in advanced Merkel cell carcinoma holds in people with ECOG 2 performance status, whom KEYNOTE-017 did not enrol.",
        protocolExclusionStatement:
          "KEYNOTE-017 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02267603, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02267603",
            text: "Have a performance status of =\\< 1 on the Eastern Cooperative Oncology Group (ECOG) performance scale",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "gist-treatment": [
      {
        id: "gist-insight-loop-translation",
        statement:
          "The search found no completed randomised trial that prospectively selected the KIT activation loop subgroup in blood and established second-line superiority of ripretinib over sunitinib; expecting a survival advantage in that subgroup from the exploratory circulating tumour DNA analysis assumes progression-free survival stands for survival and that the overall population result carries into the subgroup.",
        situation: {
          cancer: "gist",
          gistGenotype: ["kit-exon-11"],
          gistSetting: ["after-imatinib"],
          gistResistance: ["exon-17-18-only"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["ripretinib"],
        comparator: ["sunitinib"],
        premises: ["gist-intrigue-loop", "gist-intrigue-os", "gist-insight-pending"],
        absencePremises: ["gist-insight-pending"],
        assumptions: [
          {
            id: "loop-subgroup-pfs-stands-for-os",
            kind: "endpoint-equivalence",
            statement:
              "The exploratory progression-free survival advantage of ripretinib over sunitinib in the circulating tumour DNA loop subgroup is assumed to translate into a survival advantage.",
            from: ["gist-intrigue-loop"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gist-insight-pending",
            defeater: {
              id: "gist-insight-loop-trial-pending",
              statement:
                "The search found no completed randomised trial prospectively selecting the KIT activation loop subgroup in blood that established second-line superiority of ripretinib over sunitinib.",
              basis: { claim: "gist-insight-pending" },
            },
          },
          {
            id: "overall-intrigue-survival-carries-to-loop-subgroup",
            kind: "modifier-independence",
            statement:
              "INTRIGUE's overall survival comparison across the whole second-line population is assumed to apply unchanged to the subgroup with KIT exon 11 plus exon 17 or 18 mutations.",
            from: ["gist-intrigue-os"],
            bridges: ["gistGenotype", "gistResistance"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "gist-insight-pending",
          },
        ],
      },
      {
        id: "gist-peak-sunitinib-benchmark-translation",
        statement:
          "ClinicalTrials.gov had no results posted for PEAK at this check, although the FDA had reported results for adding bezuclastinib to sunitinib; judging the combination's progression-free survival against sunitinib alone from INTRIGUE's sunitinib arm assumes that arm is a valid benchmark across trials.",
        situation: { cancer: "gist", gistSetting: ["after-imatinib"] },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["bezuclastinib", "sunitinib"],
        comparator: ["sunitinib"],
        premises: ["gist-intrigue-pfs", "gist-peak-registry"],
        absencePremises: ["gist-peak-registry"],
        assumptions: [
          {
            id: "intrigue-sunitinib-arm-benchmarks-peak-control",
            kind: "baseline-exchangeability",
            statement:
              "The progression-free survival of sunitinib in INTRIGUE is assumed to be a valid benchmark for sunitinib in PEAK despite differences in trial design, population and assessment.",
            from: ["gist-intrigue-pfs"],
            bridges: ["intervention"],
            carries: "absolute-risk",
            failsTo: "unknown-direction",
            untestedPer: "gist-peak-registry",
            defeater: {
              id: "gist-peak-registry-no-results",
              statement:
                "ClinicalTrials.gov had no results posted for PEAK at this check, although the FDA had reported results for adding bezuclastinib to sunitinib.",
              basis: { claim: "gist-peak-registry" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "gist-grid-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"gist","gistSetting":["after-imatinib-sunitinib","after-imatinib-sunitinib-regorafenib"]},
        premiseClaimId: "gist-grid-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["regorafenib"],
        statement:
          "Applying GRID's progression-free survival benefit of regorafenib over placebo in advanced gastrointestinal stromal tumour after imatinib and sunitinib to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The progression-free survival benefit of regorafenib over placebo in advanced gastrointestinal stromal tumour after imatinib and sunitinib holds in people with ECOG 2 performance status, whom GRID did not enrol.",
        protocolExclusionStatement:
          "GRID enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01271712, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01271712",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "gist-intrigue-lvef-envelope-translation",
        criterion: "cardiac",
        premiseSituation: {"cancer":"gist","gistSetting":["after-imatinib"]},
        premiseClaimId: "gist-intrigue-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["ripretinib"],
        comparator: ["sunitinib"],
        statement:
          "Applying INTRIGUE's progression-free survival comparison of ripretinib against sunitinib in advanced gastrointestinal stromal tumour after imatinib to people with reduced left ventricular ejection fraction assumes the direction of benefit holds where cardiac reserve is limited, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the progression-free survival comparison of ripretinib against sunitinib in advanced gastrointestinal stromal tumour after imatinib holds in people with reduced left ventricular ejection fraction, below the LVEF floor of INTRIGUE.",
        protocolExclusionStatement:
          "INTRIGUE excluded people with a left ventricular ejection fraction below 50% at screening.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03673501, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03673501",
            text: "5. Left ventricular ejection fraction (LVEF) < 50% at screening.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "soft-tissue-sarcoma": [
      {
        id: "sts-masct-cell-addition-translation",
        statement:
          "The search found no completed randomised trial of adding MASCT-I cell therapy to first-line doxorubicin and ifosfamide for synovial sarcoma; expecting a survival benefit assumes the chemotherapy backbone behaves in synovial sarcoma as it did in the mixed-histology trial that established it.",
        situation: { cancer: "sarcoma", stsHistology: ["synovial-sarcoma"], stsSetting: ["advanced-first-line"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["doxorubicin", "ifosfamide", { kind: "strategy", id: "masct-i" }],
        comparator: ["doxorubicin", "ifosfamide"],
        premises: ["sts-eortc-os", "sts-cell-addition"],
        absencePremises: ["sts-cell-addition"],
        assumptions: [
          {
            id: "eortc-backbone-performs-in-synovial-sarcoma",
            kind: "effect-homogeneity",
            statement:
              "The survival effect of doxorubicin plus ifosfamide against doxorubicin alone in mixed high-grade soft-tissue sarcoma is assumed to hold in synovial sarcoma, so the combination is a sound control arm for testing a cell therapy addition.",
            from: ["sts-eortc-os"],
            bridges: ["stsHistology", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "sts-cell-addition",
            defeater: {
              id: "sts-cell-addition-no-completed-rct",
              statement:
                "The search found no completed randomised trial of adding MASCT-I cell therapy to first-line doxorubicin and ifosfamide for synovial sarcoma.",
              basis: { claim: "sts-cell-addition" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "sts-announce-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"sarcoma","stsHistology":["leiomyosarcoma","synovial-sarcoma","undifferentiated-pleomorphic-sarcoma","malignant-peripheral-nerve-sheath-tumour","liposarcoma","high-grade-myxoid-liposarcoma"],"stsSetting":["advanced-first-line"]},
        premiseClaimId: "sts-announce-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["doxorubicin","olaratumab"],
        comparator: ["doxorubicin"],
        carries: "direction-only",
        statement:
          "Applying ANNOUNCE's finding that adding olaratumab to doxorubicin did not improve overall survival to people with ECOG 2 performance status assumes the null result also holds despite poorer baseline fitness.",
        assumptionStatement:
          "The absence of an overall survival gain from adding olaratumab to doxorubicin holds in people with ECOG 2 performance status, whom ANNOUNCE did not enrol.",
        protocolExclusionStatement:
          "ANNOUNCE enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02451943, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02451943",
            text: "Performance status 0-1 on the Eastern Cooperative Oncology Group (ECOG) scale.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sts-lms04-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"sarcoma","stsHistology":["leiomyosarcoma"],"stsSetting":["advanced-first-line"]},
        premiseClaimId: "sts-lms-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["doxorubicin",{"kind":"drug","id":"trabectedin","qualifier":"combination-then-maintenance"}],
        comparator: ["doxorubicin"],
        statement:
          "Applying LMS-04's overall survival benefit of doxorubicin plus trabectedin with trabectedin maintenance over doxorubicin alone in previously untreated advanced leiomyosarcoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of doxorubicin plus trabectedin with trabectedin maintenance over doxorubicin alone in previously untreated advanced leiomyosarcoma holds in people with ECOG 2 performance status, whom LMS-04 did not enrol.",
        protocolExclusionStatement:
          "LMS-04 enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "LMS-04, eligibility, abstract",
            url: "https://pubmed.ncbi.nlm.nih.gov/35835135/",
            text: "Eligible patients were aged 18 years or older, had an Eastern Cooperative Oncology Group performance status of 0-1, and had metastatic or relapsed unresectable leiomyosarcomas that had not previously been treated with chemotherapy.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sts-palette-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"sarcoma","stsHistology":["leiomyosarcoma","synovial-sarcoma","undifferentiated-pleomorphic-sarcoma","malignant-peripheral-nerve-sheath-tumour"],"stsSetting":["advanced-after-chemotherapy","advanced-after-anthracycline-and-another"],"stsAngiogenesisInhibitor":["naive"]},
        premiseClaimId: "sts-palette-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["pazopanib"],
        statement:
          "Applying PALETTE's progression-free survival benefit of pazopanib over placebo in metastatic non-adipocytic soft-tissue sarcoma after chemotherapy to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The progression-free survival benefit of pazopanib over placebo in metastatic non-adipocytic soft-tissue sarcoma after chemotherapy holds in people with ECOG 2 performance status, whom PALETTE did not enrol.",
        protocolExclusionStatement:
          "PALETTE enrolled only people with WHO performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00753688, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00753688",
            text: "WHO PS 0-1;",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sts-sar3007-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"sarcoma","stsHistology":["leiomyosarcoma","liposarcoma","high-grade-myxoid-liposarcoma"],"stsSetting":["advanced-after-anthracycline-and-another"]},
        premiseClaimId: "sts-trab-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["trabectedin"],
        comparator: ["dacarbazine"],
        statement:
          "Applying the trabectedin versus dacarbazine trial's progression-free survival benefit of trabectedin over dacarbazine in advanced liposarcoma or leiomyosarcoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The progression-free survival benefit of trabectedin over dacarbazine in advanced liposarcoma or leiomyosarcoma holds in people with ECOG 2 performance status, whom the trabectedin versus dacarbazine trial did not enrol.",
        protocolExclusionStatement:
          "The trabectedin versus dacarbazine trial enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01343277, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01343277",
            text: "ECOG Performance Status score of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "sts-gemcitabine-docetaxel-vs-doxorubicin-ifosfamide-indirect-translation",
        statement:
          "No randomised trial compares gemcitabine plus docetaxel directly against doxorubicin plus ifosfamide in previously untreated advanced soft-tissue sarcoma; weighing GeDDiS against EORTC 62012 through their shared doxorubicin control assumes the relative effects are transitive across trials with different populations and eras.",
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
        outcome: { endpoint: "overall-survival" },
        intervention: ["gemcitabine", "docetaxel"],
        comparator: ["doxorubicin", "ifosfamide"],
        premises: ["sts-geddis-os", "sts-eortc-os"],
        assumptions: [
          {
            id: "geddis-doxorubicin-anchor",
            kind: "effect-homogeneity",
            statement:
              "GeDDiS's survival comparison against doxorubicin alone is assumed to be anchored on a doxorubicin control that performs like the control arm of EORTC 62012.",
            from: ["sts-geddis-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "eortc-62012-doxorubicin-anchor",
            kind: "effect-homogeneity",
            statement:
              "EORTC 62012's survival comparison of doxorubicin plus ifosfamide against doxorubicin alone is assumed to transfer to a comparison with gemcitabine plus docetaxel, despite different enrolment and follow-up.",
            from: ["sts-eortc-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "sts-eribulin-vs-trabectedin-indirect-translation",
        statement:
          "No randomised trial compares eribulin directly against trabectedin in previously treated advanced liposarcoma or leiomyosarcoma; weighing their overall survival results through the shared dacarbazine control assumes the relative effects are transitive across two trials with different populations.",
        situation: {
          cancer: "sarcoma",
          stsHistology: ["leiomyosarcoma", "liposarcoma", "high-grade-myxoid-liposarcoma"],
          stsSetting: ["advanced-after-anthracycline-and-another"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["eribulin"],
        comparator: ["trabectedin"],
        premises: ["sts-eri-os", "sts-trab-os"],
        assumptions: [
          {
            id: "eribulin-dacarbazine-anchor",
            kind: "effect-homogeneity",
            statement:
              "The eribulin trial's survival comparison against dacarbazine is assumed to be anchored on a dacarbazine control that performs like the control arm of the trabectedin trial.",
            from: ["sts-eri-os"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "trabectedin-dacarbazine-anchor",
            kind: "effect-homogeneity",
            statement:
              "The trabectedin trial's survival comparison against dacarbazine is assumed to transfer to a comparison with eribulin, despite different enrolment and follow-up.",
            from: ["sts-trab-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],
    "uveal-melanoma": [
      envelopeTranslation({
        id: "um-tebentafusp-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"uveal-melanoma","umSetting":["metastatic"],"umHlaA0201":["positive"],"umPriorTherapy":["untreated"]},
        premiseClaimId: "um-202-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["tebentafusp"],
        comparator: [{"kind":"strategy","id":"investigators-choice"}],
        statement:
          "Applying the tebentafusp trial's overall survival benefit of tebentafusp over investigator choice in metastatic uveal melanoma to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The overall survival benefit of tebentafusp over investigator choice in metastatic uveal melanoma holds in people with ECOG 2 performance status, whom the tebentafusp trial did not enrol.",
        protocolExclusionStatement:
          "The tebentafusp trial enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03070392, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03070392",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1 at Screening",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "um-scandium-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"uveal-melanoma","performanceStatus":["0-1"],"umSetting":["metastatic"],"umLiverSpread":["liver-only"],"umLiverInvolvement":["half-or-less"],"umPriorTherapy":["untreated"]},
        premiseClaimId: "um-scandium-pfs",
        outcome: {"endpoint":"progression-free-survival"},
        intervention: ["melphalan",{"kind":"procedure","id":"isolated-hepatic-perfusion"}],
        comparator: [{"kind":"strategy","id":"best-alternative-care"}],
        statement:
          "Applying SCANDIUM's progression-free survival effect of isolated hepatic perfusion with melphalan over best alternative care in uveal melanoma liver metastases to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The progression-free survival effect of isolated hepatic perfusion with melphalan over best alternative care in uveal melanoma liver metastases holds in people with ECOG 2 performance status, whom SCANDIUM did not enrol.",
        protocolExclusionStatement:
          "SCANDIUM enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01785316, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01785316",
            text: "ECOG performance status of 0 or 1.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "um-gem1402-cns-envelope-translation",
        criterion: "cns",
        premiseSituation: {"cancer":"uveal-melanoma","performanceStatus":["0-1"],"umSetting":["metastatic"],"umPriorTherapy":["untreated"]},
        premiseClaimId: "um-gem-os",
        outcome: {"endpoint":"overall-survival"},
        intervention: ["nivolumab","ipilimumab"],
        carries: "direction-only",
        statement:
          "Applying GEM-1402's overall survival observed with first-line nivolumab plus ipilimumab in a single-arm study of metastatic uveal melanoma to people with active or untreated brain metastases assumes the direction of benefit carries to intracranial disease, which the trial did not enrol.",
        assumptionStatement:
          "The direction of the overall survival observed with first-line nivolumab plus ipilimumab in a single-arm study of metastatic uveal melanoma holds in people with active, untreated or progressing brain metastases, whom GEM-1402 excluded or admitted only once stable.",
        protocolExclusionStatement:
          "GEM-1402 excluded people with active or untreated central nervous system metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02626962, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02626962",
            text: "Active brain metastases or leptomeningeal metastases. Subjects with brain metastases are eligible if these have been treated and there is no magnetic resonance imaging (MRI) evidence of progression for at least 8 weeks after treatment is complete and within 28 days prior to first dose of study drug administration. There must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
    "bone-sarcoma": [
      envelopeTranslation({
        id: "bone-sarcoma-euramos1-lvef-envelope-translation",
        criterion: "cardiac",
        premiseSituation: {"cancer":"osteosarcoma","boneSarcomaSetting":["localised-after-map-and-surgery"],"osteosarcomaResponse":["at-least-10-percent-viable"]},
        premiseClaimId: "bone-sarcoma-mapie-efs",
        outcome: {"endpoint":"event-free-survival"},
        intervention: ["methotrexate","doxorubicin","cisplatin","ifosfamide","etoposide"],
        comparator: ["methotrexate","doxorubicin","cisplatin"],
        statement:
          "Applying EURAMOS-1's finding that adding ifosfamide and etoposide to postoperative methotrexate, doxorubicin and cisplatin did not improve event-free survival after a poor response to people with reduced left ventricular ejection fraction assumes the null result also holds where cardiac reserve is limited, which the trial did not enrol.",
        assumptionStatement:
          "The absence of an event-free survival gain from adding ifosfamide and etoposide holds in people with reduced left ventricular ejection fraction, below the ejection fraction floor of EURAMOS-1.",
        protocolExclusionStatement:
          "EURAMOS-1 required a left ventricular ejection fraction of at least 50%.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00134030, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00134030",
            text: "Ejection fraction ≥ 50% by radionuclide angiogram",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "bone-sarcoma-cabone-ecog2-envelope-translation",
        criterion: "ecog",
        premiseSituation: {"cancer":"osteosarcoma","performanceStatus":["0-1"],"boneSarcomaSetting":["progressive-metastatic-after-chemotherapy"],"boneSarcomaAge":["12-to-17","adult"]},
        premiseClaimId: "bone-sarcoma-cabo-osteo-orr",
        outcome: {"endpoint":"objective-response"},
        intervention: ["cabozantinib"],
        carries: "direction-only",
        statement:
          "Applying CABONE's response observed with cabozantinib in progressive osteosarcoma after chemotherapy to people with ECOG 2 performance status assumes the relative effect persists despite poorer baseline fitness and less physiological reserve for treatment toxicity.",
        assumptionStatement:
          "The response observed with cabozantinib in progressive osteosarcoma after chemotherapy holds in people with ECOG 2 performance status, whom CABONE did not enrol.",
        protocolExclusionStatement:
          "CABONE enrolled only people with ECOG performance status 0 to 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02243605, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02243605",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status =\\< 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],
  },
});
