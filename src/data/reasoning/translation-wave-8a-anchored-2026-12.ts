import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// Anchored indirect comparisons in metastatic NSCLC. Each claim connects two regimens
// through a shared control arm; failure of cross-trial comparability leaves the ranking unknown.
export const translationWave8aAnchored = defineTranslationWave({
  wave: "translation-wave-8a-anchored-2026-12",
  slices: {
    "metastatic-nsclc": [
      // 0: cemiplimab + platinum-doublet-chemotherapy vs durvalumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-cemiplimab-chemo-vs-durvalumab-indirect",
        statement:
          "No randomised trial in this evidence compares cemiplimab plus platinum-doublet chemotherapy head to head with durvalumab alone in untreated advanced non-small-cell lung cancer without EGFR or ALK alterations. The separate trials against platinum-doublet chemotherapy cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "cemiplimab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: ["durvalumab"],
        premises: ["36008722-os-hr-claim", "ft26-mystic-d-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing cemiplimab plus chemotherapy with durvalumab through platinum-doublet chemotherapy assumes the relative survival effects hold across the trials' different PD-L1 selection rules, stage mixes, and chemotherapy regimens.",
            from: ["36008722-os-hr-claim", "ft26-mystic-d-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The durvalumab survival analysis restricted to patients with higher tumour PD-L1 expression and stage IV disease, whereas EMPOWER-Lung-3 enrolled across PD-L1 levels and included stage III disease, so control-arm outcomes and treatment effects may not match.",
              basis: { claim: "ft26-mystic-d-os-claim" },
            },
          },
        ],
      },
      // 1: cemiplimab + platinum-doublet-chemotherapy vs durvalumab + tremelimumab + platinum-doublet-chemotherapy (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-cemiplimab-chemo-vs-poseidon-triplet-indirect",
        statement:
          "No randomised trial in this evidence compares cemiplimab plus platinum-doublet chemotherapy head to head with durvalumab plus tremelimumab and platinum-doublet chemotherapy. The separate trials against platinum-doublet chemotherapy cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: [
          "cemiplimab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: [
          "durvalumab",
          "tremelimumab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        premises: ["36008722-os-hr-claim", "wave9h-poseidon-triplet-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two chemoimmunotherapy regimens through platinum-doublet chemotherapy assumes comparable control-arm outcomes, enrolled populations, and follow-up across EMPOWER-Lung-3 and POSEIDON.",
            from: ["36008722-os-hr-claim", "wave9h-poseidon-triplet-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "POSEIDON restricted enrolment to stage IV disease and reported longer follow-up than EMPOWER-Lung-3, which also included stage III disease and differed in platinum-doublet choices.",
              basis: { claim: "wave9h-poseidon-triplet-os-hr-claim" },
            },
          },
        ],
      },
      // 2: cemiplimab + platinum-doublet-chemotherapy vs durvalumab + tremelimumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-cemiplimab-chemo-vs-durvalumab-tremelimumab-indirect",
        statement:
          "No randomised trial in this evidence compares cemiplimab plus platinum-doublet chemotherapy head to head with durvalumab plus tremelimumab without chemotherapy. The separate trials against platinum-doublet chemotherapy cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "cemiplimab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: ["durvalumab", "tremelimumab"],
        premises: ["36008722-os-hr-claim", "ft26-mystic-dt-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Linking cemiplimab plus chemotherapy to durvalumab plus tremelimumab through platinum-doublet chemotherapy assumes the trials' relative survival effects transfer across their different PD-L1 cutoffs, stages, and control regimens.",
            from: ["36008722-os-hr-claim", "ft26-mystic-dt-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The durvalumab plus tremelimumab survival comparison applied only to patients with higher tumour PD-L1 expression in stage IV disease, whereas EMPOWER-Lung-3 enrolled broader PD-L1 and stage groups.",
              basis: { claim: "ft26-mystic-dt-os-claim" },
            },
          },
        ],
      },
      // 3: cemiplimab + platinum-doublet-chemotherapy vs nivolumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-cemiplimab-chemo-vs-nivolumab-1l-indirect",
        statement:
          "No randomised trial in this evidence compares cemiplimab plus platinum-doublet chemotherapy head to head with single-agent nivolumab as first-line treatment. The separate trials against platinum-doublet chemotherapy cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "cemiplimab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: ["nivolumab"],
        premises: ["36008722-os-hr-claim", "p132-cm-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing cemiplimab plus chemotherapy with nivolumab through platinum-doublet chemotherapy assumes the relative effects hold across different PD-L1 eligibility thresholds, trial eras, and chemotherapy backbones.",
            from: ["36008722-os-hr-claim", "p132-cm-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The nivolumab primary survival analysis selected patients with PD-L1-positive tumours, whereas EMPOWER-Lung-3 enrolled across PD-L1 levels with a different mix of platinum doublets and subsequent therapies.",
              basis: { claim: "p132-cm-os-claim" },
            },
          },
        ],
      },
      // 4: durvalumab vs durvalumab + tremelimumab + platinum-doublet-chemotherapy (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-durvalumab-vs-poseidon-triplet-indirect",
        statement:
          "No randomised trial in this evidence compares first-line durvalumab alone head to head with durvalumab plus tremelimumab and platinum-doublet chemotherapy. The separate trials against platinum-doublet chemotherapy cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["durvalumab"],
        comparator: [
          "durvalumab",
          "tremelimumab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        premises: ["ft26-mystic-d-os-claim", "wave9h-poseidon-triplet-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing durvalumab alone with the POSEIDON triplet through platinum-doublet chemotherapy assumes the relative survival effects apply to the same population and over comparable follow-up.",
            from: ["ft26-mystic-d-os-claim", "wave9h-poseidon-triplet-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The durvalumab monotherapy analysis was restricted to higher tumour PD-L1 expression, whereas POSEIDON enrolled unselected PD-L1 levels and reported extended follow-up, which can shift control-arm performance and relative effects.",
              basis: { claim: "ft26-mystic-d-os-claim" },
            },
          },
        ],
      },
      // 5: durvalumab vs nivolumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-durvalumab-vs-nivolumab-1l-indirect",
        statement:
          "No randomised trial in this evidence compares first-line durvalumab head to head with first-line nivolumab in advanced non-small-cell lung cancer without EGFR or ALK alterations. The separate trials against platinum-doublet chemotherapy cannot establish which checkpoint inhibitor gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab"],
        comparator: ["nivolumab"],
        premises: ["ft26-mystic-d-os-claim", "p132-cm-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing first-line durvalumab and nivolumab through platinum-doublet chemotherapy assumes the two trials' primary populations and chemotherapy controls are comparable.",
            from: ["ft26-mystic-d-os-claim", "p132-cm-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The two trials used different PD-L1 expression thresholds for their primary survival populations and could differ in baseline tumour burden, chemotherapy regimens, and post-progression crossover.",
              basis: { claim: "p132-cm-os-claim" },
            },
          },
        ],
      },
      // 6: durvalumab + tremelimumab + platinum-doublet-chemotherapy vs durvalumab + tremelimumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-poseidon-triplet-vs-durvalumab-tremelimumab-indirect",
        statement:
          "No randomised trial in this evidence compares durvalumab plus tremelimumab and platinum-doublet chemotherapy head to head with durvalumab plus tremelimumab without chemotherapy. The separate trials against platinum-doublet chemotherapy cannot establish which approach gives longer survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: [
          "durvalumab",
          "tremelimumab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: ["durvalumab", "tremelimumab"],
        premises: ["wave9h-poseidon-triplet-os-hr-claim", "ft26-mystic-dt-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Using platinum-doublet chemotherapy to compare durvalumab plus tremelimumab with or without chemotherapy assumes the two trials had comparable enrolled populations, control-arm outcomes, and follow-up.",
            from: ["wave9h-poseidon-triplet-os-hr-claim", "ft26-mystic-dt-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The chemotherapy-free durvalumab plus tremelimumab survival comparison restricted to higher tumour PD-L1 expression, whereas POSEIDON enrolled across PD-L1 levels and reported extended follow-up.",
              basis: { claim: "ft26-mystic-dt-os-claim" },
            },
          },
        ],
      },
      // 7: durvalumab + tremelimumab + platinum-doublet-chemotherapy vs nivolumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-poseidon-triplet-vs-nivolumab-1l-indirect",
        statement:
          "No randomised trial in this evidence compares durvalumab plus tremelimumab and platinum-doublet chemotherapy head to head with single-agent nivolumab as first-line therapy. The separate trials against platinum-doublet chemotherapy cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: [
          "durvalumab",
          "tremelimumab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        comparator: ["nivolumab"],
        premises: ["wave9h-poseidon-triplet-os-hr-claim", "p132-cm-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the POSEIDON triplet with first-line nivolumab through platinum-doublet chemotherapy assumes the relative effects hold across different PD-L1 eligibility rules, chemotherapy controls, and follow-up durations.",
            from: ["wave9h-poseidon-triplet-os-hr-claim", "p132-cm-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The nivolumab primary population selected for PD-L1-positive tumours, whereas POSEIDON enrolled unselected stage IV disease with longer reported follow-up and potentially different subsequent treatments.",
              basis: { claim: "p132-cm-os-claim" },
            },
          },
        ],
      },
      // 8: durvalumab + tremelimumab vs nivolumab (anchor: platinum-doublet-chemotherapy, OS)
      {
        id: "w8a-nsclc-durvalumab-tremelimumab-vs-nivolumab-1l-indirect",
        statement:
          "No randomised trial in this evidence compares first-line durvalumab plus tremelimumab head to head with first-line nivolumab alone. The separate trials against platinum-doublet chemotherapy cannot establish which immunotherapy regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab", "tremelimumab"],
        comparator: ["nivolumab"],
        premises: ["ft26-mystic-dt-os-claim", "p132-cm-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing durvalumab plus tremelimumab with nivolumab through platinum-doublet chemotherapy assumes comparable patient selection, control-arm outcomes, and post-progression therapy across the two trials.",
            from: ["ft26-mystic-dt-os-claim", "p132-cm-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The two trials used different PD-L1 cutoffs for their primary survival populations and could differ in chemotherapy choices, crossover rates, and baseline disease characteristics.",
              basis: { claim: "ft26-mystic-dt-os-claim" },
            },
          },
        ],
      },
      // 9: alectinib vs ensartinib (anchor: crizotinib, OS)
      {
        id: "w8a-nsclc-alectinib-vs-ensartinib-os-indirect",
        statement:
          "No randomised trial in this evidence compares first-line alectinib head to head with ensartinib in ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["alectinib"],
        comparator: ["ensartinib"],
        premises: ["mnsclc-alex-os", "ft26-exalt3-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing overall survival for alectinib and ensartinib through crizotinib assumes comparable enrolled populations, crizotinib control outcomes, follow-up maturity, and post-progression ALK inhibitor use.",
            from: ["mnsclc-alex-os", "ft26-exalt3-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Neither trial established a clear survival advantage over crizotinib, and differences in follow-up duration, stage III inclusion, performance status, and subsequent ALK-targeted therapy after crizotinib can obscure any true difference.",
              basis: { claim: "mnsclc-alex-os" },
            },
          },
        ],
      },
      // 10: alectinib vs dirozalkib-monotherapy (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-alectinib-vs-dirozalkib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares alectinib head to head with dirozalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor delays progression longer.",
        situation: {
          cancer: "nsclc",
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["alectinib"],
        comparator: [{ kind: "strategy", id: "dirozalkib-monotherapy" }],
        premises: ["mnsclc-alex-pfs", "43011476-local-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing alectinib and dirozalkib through crizotinib assumes comparable crizotinib control outcomes, baseline brain-metastasis and stage distributions, and progression assessment methods across ALEX and DIAMOND-2.",
            from: ["mnsclc-alex-pfs", "43011476-local-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "DIAMOND-2 included stage III alongside stage IV disease and reported investigator-assessed progression-free survival with different follow-up than ALEX, which can shift the apparent relative effect against crizotinib.",
              basis: { claim: "43011476-local-pfs-hr-claim" },
            },
          },
        ],
      },
      // 11: alectinib vs envonalkib (anchor: crizotinib, OS)
      {
        id: "w8a-nsclc-alectinib-vs-envonalkib-os-indirect",
        statement:
          "No randomised trial in this evidence compares first-line alectinib head to head with envonalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which drug gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["alectinib"],
        comparator: [{ kind: "strategy", id: "envonalkib" }],
        premises: ["mnsclc-alex-os", "37574511-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing overall survival for alectinib and envonalkib through crizotinib assumes comparable enrolled populations, follow-up maturity, and post-progression treatment across ALEX and the envonalkib trial.",
            from: ["mnsclc-alex-os", "37574511-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Overall survival in the envonalkib trial remained immature with wide uncertainty, whereas ALEX reported final survival analysis, so differences in maturity and subsequent therapy prevent reliable ranking.",
              basis: { claim: "37574511-os-hr-claim" },
            },
          },
        ],
      },
      // 12: ensartinib vs lorlatinib (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-ensartinib-vs-lorlatinib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares first-line ensartinib head to head with lorlatinib in ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor keeps people free of progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ensartinib"],
        comparator: ["lorlatinib"],
        premises: ["ft26-exalt3-pfs-claim", "mnsclc-crown-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ensartinib and lorlatinib through crizotinib assumes comparable baseline disease stage, performance status, brain-metastasis mix, and follow-up duration across the two trials.",
            from: ["ft26-exalt3-pfs-claim", "mnsclc-crown-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CROWN reported long-term progression-free survival in stage IV disease, whereas the ensartinib trial included stage III disease and broader performance status with different prior-chemotherapy allowance and follow-up.",
              basis: { claim: "mnsclc-crown-pfs" },
            },
          },
        ],
      },
      // 13: ensartinib vs dirozalkib-monotherapy (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-ensartinib-vs-dirozalkib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares ensartinib head to head with dirozalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor delays progression longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ensartinib"],
        comparator: [{ kind: "strategy", id: "dirozalkib-monotherapy" }],
        premises: ["ft26-exalt3-pfs-claim", "43011476-local-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ensartinib and dirozalkib through crizotinib assumes similar crizotinib control outcomes, patient selection, and progression assessment methods across the two trials.",
            from: ["ft26-exalt3-pfs-claim", "43011476-local-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "DIAMOND-2 reported investigator-assessed progression-free survival and may differ from the ensartinib trial in prior therapy, regional practice, and follow-up duration.",
              basis: { claim: "43011476-local-pfs-hr-claim" },
            },
          },
        ],
      },
      // 14: ensartinib vs envonalkib (anchor: crizotinib, OS)
      {
        id: "w8a-nsclc-ensartinib-vs-envonalkib-os-indirect",
        statement:
          "No randomised trial in this evidence compares first-line ensartinib head to head with envonalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which drug gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["ensartinib"],
        comparator: [{ kind: "strategy", id: "envonalkib" }],
        premises: ["ft26-exalt3-os-claim", "37574511-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing overall survival for ensartinib and envonalkib through crizotinib assumes comparable enrolled populations, survival follow-up maturity, and post-progression ALK-targeted therapy.",
            from: ["ft26-exalt3-os-claim", "37574511-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Neither trial showed a clear survival difference against crizotinib, and overall survival in the envonalkib trial remained immature with few deaths.",
              basis: { claim: "37574511-os-hr-claim" },
            },
          },
        ],
      },
      // 15: lorlatinib vs dirozalkib-monotherapy (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-lorlatinib-vs-dirozalkib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares lorlatinib head to head with dirozalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor prolongs progression-free survival more.",
        situation: {
          cancer: "nsclc",
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lorlatinib"],
        comparator: [{ kind: "strategy", id: "dirozalkib-monotherapy" }],
        premises: ["mnsclc-crown-pfs", "43011476-local-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lorlatinib and dirozalkib through crizotinib assumes comparable crizotinib control outcomes, stage distributions, and progression-free survival follow-up across CROWN and DIAMOND-2.",
            from: ["mnsclc-crown-pfs", "43011476-local-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CROWN reported long-term follow-up in stage IV disease, whereas DIAMOND-2 included stage III disease and reported investigator-assessed progression-free survival over a shorter timeframe.",
              basis: { claim: "43011476-local-pfs-hr-claim" },
            },
          },
        ],
      },
      // 16: lorlatinib vs envonalkib (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-lorlatinib-vs-envonalkib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares first-line lorlatinib head to head with envonalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor keeps people free of progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lorlatinib"],
        comparator: [{ kind: "strategy", id: "envonalkib" }],
        premises: ["mnsclc-crown-pfs", "37574511-pfs-irc-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing lorlatinib and envonalkib through crizotinib assumes comparable enrolled populations, crizotinib control performance, and progression assessment schedules across CROWN and the envonalkib trial.",
            from: ["mnsclc-crown-pfs", "37574511-pfs-irc-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CROWN reported extended follow-up in stage IV disease, whereas the envonalkib trial included stage III disease and reported independent-review progression-free survival at earlier follow-up.",
              basis: { claim: "37574511-pfs-irc-hr-claim" },
            },
          },
        ],
      },
      // 17: dirozalkib-monotherapy vs envonalkib (anchor: crizotinib, PFS)
      {
        id: "w8a-nsclc-dirozalkib-vs-envonalkib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares dirozalkib head to head with envonalkib in advanced ALK-rearranged non-small-cell lung cancer. The separate trials against crizotinib cannot establish which ALK inhibitor delays progression longer.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          driverAlteration: ["alk-rearranged"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [{ kind: "strategy", id: "dirozalkib-monotherapy" }],
        comparator: [{ kind: "strategy", id: "envonalkib" }],
        premises: ["43011476-local-pfs-hr-claim", "37574511-pfs-irc-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing dirozalkib and envonalkib through crizotinib assumes comparable enrolled populations, crizotinib control outcomes, and progression assessment methods across DIAMOND-2 and the envonalkib trial.",
            from: ["43011476-local-pfs-hr-claim", "37574511-pfs-irc-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "DIAMOND-2 reported investigator-assessed progression-free survival whereas the envonalkib estimate used independent review, and differences in baseline brain metastases or follow-up could alter the comparison.",
              basis: { claim: "43011476-local-pfs-hr-claim" },
            },
          },
        ],
      },
      // 18: pembrolizumab + platinum-doublet vs ivonescimab (anchor: pembrolizumab, PFS)
      {
        id: "w8a-nsclc-pembro-chemo-vs-ivonescimab-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares pembrolizumab plus histology-specific platinum-doublet chemotherapy head to head with ivonescimab in first-line PD-L1-positive non-small-cell lung cancer. The separate trials against pembrolizumab alone cannot establish which regimen delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: [
          "pembrolizumab",
          "carboplatin",
          "cisplatin",
          "pemetrexed",
          "paclitaxel",
        ],
        comparator: ["ivonescimab"],
        premises: ["mnsclc-persee-pfs", "40057343-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing pembrolizumab plus chemotherapy with ivonescimab through pembrolizumab alone assumes comparable pembrolizumab control outcomes and consistent relative effects across different PD-L1 strata and trial populations.",
            from: ["mnsclc-persee-pfs", "40057343-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "PERSEE enrolled only high PD-L1 stage IV disease, whereas HARMONi-2 enrolled a broader PD-L1-positive population including locally advanced disease and reported an interim progression-free survival review.",
              basis: { claim: "40057343-pfs-hr-claim" },
            },
          },
        ],
      },
      // 19: pembrolizumab + platinum-doublet vs pembrolizumab + sacituzumab-tirumotecan (anchor: pembrolizumab, PFS)
      {
        id: "w8a-nsclc-pembro-chemo-vs-pembro-sac-tmt-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares pembrolizumab plus platinum-doublet chemotherapy head to head with pembrolizumab plus sacituzumab tirumotecan as first-line treatment. The separate trials against pembrolizumab alone cannot establish which combination delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: [
          "pembrolizumab",
          "carboplatin",
          "cisplatin",
          "pemetrexed",
          "paclitaxel",
        ],
        comparator: ["sacituzumab-tirumotecan", "pembrolizumab"],
        premises: ["mnsclc-persee-pfs", "42214392-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two pembrolizumab combinations through pembrolizumab alone assumes the relative effects hold across different PD-L1 thresholds, disease stages, and control-arm outcomes.",
            from: ["mnsclc-persee-pfs", "42214392-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "PERSEE was restricted to high PD-L1 stage IV disease, whereas the sacituzumab tirumotecan trial enrolled a broader PD-L1-positive population including locally advanced disease, so pembrolizumab control performance may differ.",
              basis: { claim: "42214392-pfs-hr-claim" },
            },
          },
        ],
      },
      // 20: ivonescimab vs pembrolizumab + sacituzumab-tirumotecan (anchor: pembrolizumab, PFS)
      {
        id: "w8a-nsclc-ivonescimab-vs-pembro-sac-tmt-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares first-line ivonescimab head to head with pembrolizumab plus sacituzumab tirumotecan in advanced PD-L1-positive non-small-cell lung cancer. The separate trials against pembrolizumab alone cannot establish which regimen delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          pdl1TumourCells: ["1-to-49", "50-or-more"],
          resectability: ["locally-advanced", "metastatic"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: ["ivonescimab"],
        comparator: ["sacituzumab-tirumotecan", "pembrolizumab"],
        premises: ["40057343-pfs-hr-claim", "42214392-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ivonescimab with pembrolizumab plus sacituzumab tirumotecan through pembrolizumab assumes comparable PD-L1 distributions, histology mixes, pembrolizumab control outcomes, and follow-up across the two trials.",
            from: ["40057343-pfs-hr-claim", "42214392-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "HARMONi-2 reported an interim progression-free survival review, and differences in PD-L1 subgroup balance, histology mix, or imaging schedules between the trials could shift the relative hazard ratios.",
              basis: { claim: "40057343-pfs-hr-claim" },
            },
          },
        ],
      },
      // 21: ABCP vs nivolumab + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-abcp-vs-nivolumab-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab, bevacizumab, carboplatin and paclitaxel head to head with nivolumab plus pemetrexed and platinum after tyrosine kinase inhibitor progression. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: [
          "nivolumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        premises: ["37861993-os-hr-claim", "38252907-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ABCP with nivolumab plus pemetrexed-platinum through pemetrexed plus platinum assumes comparable driver-mutation mixes, prior TKI exposure, and control-arm survival across ATTLAS and CheckMate 722.",
            from: ["37861993-os-hr-claim", "38252907-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ATTLAS included both EGFR-mutated and ALK-rearranged disease whereas CheckMate 722 enrolled EGFR-mutated disease including exon 20 insertions, and neither trial showed a clear survival benefit over chemotherapy alone.",
              basis: { claim: "37861993-os-hr-claim" },
            },
          },
        ],
      },
      // 22: ABCP vs osimertinib + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-abcp-vs-osimertinib-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab, bevacizumab, carboplatin and paclitaxel head to head with continuing osimertinib alongside pemetrexed and platinum after tyrosine kinase inhibitor progression. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: [
          "osimertinib",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        premises: ["37861993-os-hr-claim", "ft25-compel-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ABCP with continuing osimertinib plus chemotherapy through pemetrexed plus platinum assumes comparable patient selection, prior TKI lines, and control-arm outcomes across ATTLAS and COMPEL.",
            from: ["37861993-os-hr-claim", "ft25-compel-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "COMPEL specifically enrolled patients with non-CNS progression on osimertinib, whereas ATTLAS enrolled EGFR-mutated or ALK-rearranged disease after TKI failure, and neither trial showed a statistically clear survival gain.",
              basis: { claim: "ft25-compel-os-claim" },
            },
          },
        ],
      },
      // 23: ABCP vs pembrolizumab + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-abcp-vs-pembro-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab, bevacizumab, carboplatin and paclitaxel head to head with pembrolizumab plus pemetrexed and platinum after tyrosine kinase inhibitor failure. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: [
          "pembrolizumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        premises: ["37861993-os-hr-claim", "39173098-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing ABCP with pembrolizumab plus pemetrexed-platinum through pemetrexed plus platinum assumes comparable driver-mutation profiles, histology, and chemotherapy control outcomes across ATTLAS and KEYNOTE-789.",
            from: ["37861993-os-hr-claim", "39173098-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ATTLAS included ALK-rearranged patients alongside EGFR-mutated disease whereas KEYNOTE-789 restricted to EGFR-mutant non-squamous disease, and neither trial crossed its efficacy threshold for overall survival.",
              basis: { claim: "39173098-os-hr-claim" },
            },
          },
        ],
      },
      // 24: nivolumab + pemetrexed + platinum vs osimertinib + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-nivolumab-chemo-vs-osimertinib-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares nivolumab plus pemetrexed and platinum head to head with continuing osimertinib alongside pemetrexed and platinum after EGFR tyrosine kinase inhibitor progression. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: [
          "nivolumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        comparator: [
          "osimertinib",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        premises: ["38252907-os-hr-claim", "ft25-compel-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing nivolumab plus chemotherapy with continuing osimertinib plus chemotherapy through pemetrexed plus platinum assumes comparable EGFR mutation mixes, progression patterns, and control-arm survival across CheckMate 722 and COMPEL.",
            from: ["38252907-os-hr-claim", "ft25-compel-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "COMPEL restricted to non-CNS progression on osimertinib whereas CheckMate 722 enrolled a broader post-EGFR-TKI population, and both survival hazard ratios had wide confidence intervals crossing no effect.",
              basis: { claim: "ft25-compel-os-claim" },
            },
          },
        ],
      },
      // 25: nivolumab + pemetrexed + platinum vs pembrolizumab + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-nivolumab-chemo-vs-pembro-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares nivolumab plus pemetrexed and platinum head to head with pembrolizumab plus pemetrexed and platinum after EGFR tyrosine kinase inhibitor progression. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: [
          "nivolumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        comparator: [
          "pembrolizumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        premises: ["38252907-os-hr-claim", "39173098-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing nivolumab and pembrolizumab added to pemetrexed-platinum through chemotherapy alone assumes comparable EGFR mutation spectra, prior TKI exposure, and follow-up across CheckMate 722 and KEYNOTE-789.",
            from: ["38252907-os-hr-claim", "39173098-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Both trials reported overall survival confidence intervals crossing no effect, and differences in prior third-generation TKI use, histology eligibility, and follow-up maturity prevent distinguishing the two regimens.",
              basis: { claim: "39173098-os-hr-claim" },
            },
          },
        ],
      },
      // 26: osimertinib + pemetrexed + platinum vs pembrolizumab + pemetrexed + platinum (anchor: pemetrexed + platinum, OS)
      {
        id: "w8a-nsclc-osimertinib-chemo-vs-pembro-chemo-post-tki-os-indirect",
        statement:
          "No randomised trial in this evidence compares continuing osimertinib alongside pemetrexed and platinum head to head with pembrolizumab plus pemetrexed and platinum in TKI-resistant EGFR-mutated non-small-cell lung cancer. The separate trials against pemetrexed plus platinum cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-later-line"],
          driverAlteration: ["egfr-sensitizing"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "osimertinib",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
          "pemetrexed",
        ],
        comparator: [
          "pembrolizumab",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-carboplatin" },
        ],
        premises: ["ft25-compel-os-claim", "39173098-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing continuing osimertinib with adding pembrolizumab alongside pemetrexed-platinum assumes comparable patient selection, progression sites, and control-arm outcomes across COMPEL and KEYNOTE-789.",
            from: ["ft25-compel-os-claim", "39173098-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "COMPEL restricted to non-CNS progression after osimertinib whereas KEYNOTE-789 enrolled a broader TKI-resistant non-squamous population, and neither trial established a statistically clear survival gain over chemotherapy alone.",
              basis: { claim: "ft25-compel-os-claim" },
            },
          },
        ],
      },
      // 27: atezolizumab vs sugemalimab + platinum-chemotherapy (anchor: platinum-chemotherapy, OS)
      {
        id: "w8a-nsclc-atezolizumab-vs-sugemalimab-chemo-os-indirect",
        statement:
          "No randomised trial in this evidence compares single-agent atezolizumab head to head with sugemalimab plus platinum chemotherapy in advanced non-small-cell lung cancer. The separate trials against platinum chemotherapy cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "nsclc",
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab"],
        comparator: [
          "sugemalimab",
          { kind: "strategy", id: "platinum-chemotherapy" },
        ],
        premises: ["report-blood-tmb-os", "37322367-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab with sugemalimab plus platinum chemotherapy through platinum chemotherapy assumes the relative survival effects transfer across biomarker-selected and unselected populations and different chemotherapy backbones.",
            from: ["report-blood-tmb-os", "37322367-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The atezolizumab survival result came from a high blood tumour mutational burden subgroup whereas the sugemalimab trial enrolled unselected untreated metastatic disease and reported an interim analysis.",
              basis: { claim: "report-blood-tmb-os" },
            },
          },
        ],
      },
      // 28: anlotinib + gefitinib vs aumolertinib (anchor: gefitinib, PFS)
      {
        id: "w8a-nsclc-anlotinib-gefitinib-vs-aumolertinib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares gefitinib plus anlotinib head to head with aumolertinib in untreated EGFR-mutated advanced non-small-cell lung cancer. The separate trials against gefitinib cannot establish which first-line option delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gefitinib", "anlotinib"],
        comparator: ["aumolertinib"],
        premises: ["39134529-pfs-hr-claim", "p16-tg-aen-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing gefitinib plus anlotinib with aumolertinib through gefitinib assumes comparable gefitinib control outcomes, baseline brain-metastasis and mutation mixes, and follow-up across FL-ALTER and AENEAS.",
            from: ["39134529-pfs-hr-claim", "p16-tg-aen-pfs-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline CNS involvement, EGFR exon 19 versus L858R distribution, and assessment schedules between FL-ALTER and AENEAS could alter gefitinib control performance and the relative hazard ratios.",
              basis: { claim: "39134529-pfs-hr-claim" },
            },
          },
        ],
      },
      // 29: anlotinib + gefitinib vs gefitinib + pemetrexed + cisplatin/nedaplatin (anchor: gefitinib, OS)
      {
        id: "w8a-nsclc-anlotinib-gefitinib-vs-gefitinib-chemo-os-indirect",
        statement:
          "No randomised trial in this evidence compares gefitinib plus anlotinib head to head with gefitinib plus pemetrexed and platinum in untreated EGFR-mutated non-small-cell lung cancer. The separate trials against gefitinib alone cannot establish which combination gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gefitinib", "anlotinib"],
        comparator: [
          "gefitinib",
          "pemetrexed",
          { kind: "strategy", id: "cisplatin-or-nedaplatin" },
        ],
        premises: ["39134529-os-hr-claim", "36753281-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing gefitinib plus anlotinib with gefitinib plus pemetrexed-platinum through gefitinib alone assumes comparable enrolled populations, gefitinib control survival, and follow-up maturity across FL-ALTER and GAP BRAIN.",
            from: ["39134529-os-hr-claim", "36753281-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "GAP BRAIN specifically enrolled patients with active untreated brain metastases, whereas FL-ALTER enrolled a broader stage III and IV population with immature overall survival data.",
              basis: { claim: "39134529-os-hr-claim" },
            },
          },
        ],
      },
      // 30: anlotinib + gefitinib vs limertinib (anchor: gefitinib, PFS)
      {
        id: "w8a-nsclc-anlotinib-gefitinib-vs-limertinib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares gefitinib plus anlotinib head to head with limertinib in untreated EGFR-mutated advanced non-small-cell lung cancer. The separate trials against gefitinib cannot establish which first-line regimen delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: ["gefitinib", "anlotinib"],
        comparator: ["limertinib"],
        premises: ["39134529-pfs-hr-claim", "40550238-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing gefitinib plus anlotinib with limertinib through gefitinib assumes comparable gefitinib control outcomes, enrolled patient characteristics, and progression assessment methods across the two trials.",
            from: ["39134529-pfs-hr-claim", "40550238-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in baseline brain metastases, stage mix, imaging intervals, and follow-up duration between FL-ALTER and the limertinib trial could shift the apparent relative effects against gefitinib.",
              basis: { claim: "39134529-pfs-hr-claim" },
            },
          },
        ],
      },
      // 32: aumolertinib vs limertinib (anchor: gefitinib, PFS)
      {
        id: "w8a-nsclc-aumolertinib-vs-limertinib-pfs-indirect",
        statement:
          "No randomised trial in this evidence compares first-line aumolertinib head to head with limertinib in advanced EGFR-mutated non-small-cell lung cancer. The separate trials against gefitinib cannot establish which third-generation EGFR inhibitor delays progression longer.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          driverAlteration: ["egfr-sensitizing"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: ["aumolertinib"],
        comparator: ["limertinib"],
        premises: ["p16-tg-aen-pfs-claim", "40550238-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing aumolertinib and limertinib through gefitinib assumes comparable gefitinib control-arm progression-free survival, mutation subgroup proportions, and assessment methods across AENEAS and the limertinib trial.",
            from: ["p16-tg-aen-pfs-claim", "40550238-pfs-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "Differences in enrolled stage mix, baseline CNS disease, or scan schedules between AENEAS and the limertinib trial could change control-arm outcomes enough to confound an indirect ranking.",
              basis: { claim: "40550238-pfs-hr-claim" },
            },
          },
        ],
      },
      // 35: atezolizumab vs datopotamab-deruxtecan (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-atezolizumab-vs-dato-dxd-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab head to head with datopotamab deruxtecan in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which treatment gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab"],
        comparator: ["datopotamab-deruxtecan"],
        premises: ["p120-oak-os-claim", "39250535-os-all-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab with datopotamab deruxtecan through docetaxel assumes comparable prior-therapy histories, driver-alteration mixes, and docetaxel control survival across OAK and TROPION-Lung01.",
            from: ["p120-oak-os-claim", "39250535-os-all-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "OAK enrolled patients after platinum chemotherapy in an earlier treatment era whereas TROPION-Lung01 enrolled a modern previously treated population, so prior immunotherapy exposure and docetaxel outcomes differ markedly.",
              basis: { claim: "p120-oak-os-claim" },
            },
          },
        ],
      },
      // 37: atezolizumab vs nivolumab (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-atezolizumab-vs-nivolumab-2l-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab head to head with nivolumab in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which checkpoint inhibitor gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab"],
        comparator: ["nivolumab"],
        premises: ["p120-oak-os-claim", "33449799-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab and nivolumab through docetaxel assumes comparable histology proportions, docetaxel control-arm survival, and follow-up duration across OAK and the pooled CheckMate 017 and CheckMate 057 update.",
            from: ["p120-oak-os-claim", "33449799-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The nivolumab estimate pools two separate histology-specific trials with long-term follow-up, whereas OAK analysed a mixed-histology cohort at earlier follow-up, so baseline risk and subsequent therapies may differ.",
              basis: { claim: "33449799-os-hr-claim" },
            },
          },
        ],
      },
      // 38: atezolizumab vs sintilimab (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-atezolizumab-vs-sintilimab-2l-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab head to head with sintilimab in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which checkpoint inhibitor gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["atezolizumab"],
        comparator: ["sintilimab"],
        premises: ["p120-oak-os-claim", "36336841-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab and sintilimab through docetaxel assumes the relative survival benefit is consistent across tumour histologies, regions, and docetaxel control outcomes in OAK and ORIENT-3.",
            from: ["p120-oak-os-claim", "36336841-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ORIENT-3 enrolled exclusively squamous non-small-cell lung cancer whereas OAK enrolled both squamous and non-squamous disease, so histology-related differences in prognosis and treatment effect can confound the anchor.",
              basis: { claim: "36336841-os-hr-claim" },
            },
          },
        ],
      },
      // 39: atezolizumab + cabozantinib vs datopotamab-deruxtecan (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-atezo-cabo-vs-dato-dxd-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab plus cabozantinib head to head with datopotamab deruxtecan in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which treatment gives longer overall survival.",
        situation: {
          cancer: "nsclc",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "cabozantinib"],
        comparator: ["datopotamab-deruxtecan"],
        premises: ["38552197-os-itt-hr-claim", "39250535-os-all-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab plus cabozantinib with datopotamab deruxtecan through docetaxel assumes comparable prior-therapy eligibility, stage and histology mixes, and docetaxel control survival across CONTACT-01 and TROPION-Lung01.",
            from: ["38552197-os-itt-hr-claim", "39250535-os-all-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CONTACT-01 required prior checkpoint inhibitor and platinum therapy in stage IV disease whereas TROPION-Lung01 enrolled a broader previously treated stage III and IV cohort, and neither trial improved overall survival over docetaxel.",
              basis: { claim: "38552197-os-itt-hr-claim" },
            },
          },
        ],
      },
      // 40: atezolizumab + cabozantinib vs gotistobart (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-atezo-cabo-vs-gotistobart-os-indirect",
        statement:
          "No randomised trial in this evidence compares atezolizumab plus cabozantinib head to head with gotistobart after chemotherapy and immunotherapy in metastatic non-small-cell lung cancer. The separate trials against docetaxel cannot establish which regimen gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "cabozantinib"],
        comparator: ["gotistobart"],
        premises: ["38552197-os-itt-hr-claim", "p16-tg-pres-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing atezolizumab plus cabozantinib with gotistobart through docetaxel assumes comparable histology, prior treatment histories, and follow-up maturity across CONTACT-01 and the gotistobart trial.",
            from: ["38552197-os-itt-hr-claim", "p16-tg-pres-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The gotistobart estimate comes from an early analysis restricted to squamous disease, whereas CONTACT-01 enrolled mixed histologies, so histology and follow-up maturity could shift the indirect comparison.",
              basis: { claim: "p16-tg-pres-os-claim" },
            },
          },
        ],
      },
      // 43: datopotamab-deruxtecan vs gotistobart (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-dato-dxd-vs-gotistobart-os-indirect",
        statement:
          "No randomised trial in this evidence compares datopotamab deruxtecan head to head with gotistobart in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which treatment gives longer overall survival.",
        situation: {
          cancer: "nsclc",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["datopotamab-deruxtecan"],
        comparator: ["gotistobart"],
        premises: ["39250535-os-all-claim", "p16-tg-pres-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing datopotamab deruxtecan with gotistobart through docetaxel assumes comparable histology, prior immunotherapy exposure, and follow-up maturity across TROPION-Lung01 and the gotistobart trial.",
            from: ["39250535-os-all-claim", "p16-tg-pres-os-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "The gotistobart result comes from an early squamous-only comparison after chemotherapy and immunotherapy, whereas TROPION-Lung01 enrolled broader histologies and stages.",
              basis: { claim: "p16-tg-pres-os-claim" },
            },
          },
        ],
      },
      // 44: datopotamab-deruxtecan vs nivolumab (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-dato-dxd-vs-nivolumab-2l-os-indirect",
        statement:
          "No randomised trial in this evidence compares datopotamab deruxtecan head to head with nivolumab in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which treatment gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["datopotamab-deruxtecan"],
        comparator: ["nivolumab"],
        premises: ["39250535-os-all-claim", "33449799-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing datopotamab deruxtecan with nivolumab through docetaxel assumes comparable prior-therapy histories, control-arm survival, and follow-up maturity across TROPION-Lung01 and the pooled CheckMate 017 and CheckMate 057 trials.",
            from: ["39250535-os-all-claim", "33449799-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CheckMate 017 and CheckMate 057 were conducted in an earlier checkpoint-inhibitor-naive era with long-term pooled follow-up, whereas TROPION-Lung01 enrolled a modern previously treated population.",
              basis: { claim: "33449799-os-hr-claim" },
            },
          },
        ],
      },
      // 45: datopotamab-deruxtecan vs sintilimab (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-dato-dxd-vs-sintilimab-2l-os-indirect",
        statement:
          "No randomised trial in this evidence compares datopotamab deruxtecan head to head with sintilimab in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which treatment gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["datopotamab-deruxtecan"],
        comparator: ["sintilimab"],
        premises: ["39250535-os-all-claim", "36336841-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing datopotamab deruxtecan with sintilimab through docetaxel assumes comparable tumour histology, prior-therapy histories, and docetaxel control survival across TROPION-Lung01 and ORIENT-3.",
            from: ["39250535-os-all-claim", "36336841-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ORIENT-3 enrolled only squamous disease in a different prior-treatment context than TROPION-Lung01, which enrolled mixed histologies, so docetaxel control outcomes and relative effects may not be comparable.",
              basis: { claim: "36336841-os-hr-claim" },
            },
          },
        ],
      },
      // 48: nivolumab vs sintilimab (anchor: docetaxel, OS)
      {
        id: "w8a-nsclc-nivolumab-vs-sintilimab-2l-os-indirect",
        statement:
          "No randomised trial in this evidence compares nivolumab head to head with sintilimab in previously treated advanced non-small-cell lung cancer. The separate trials against docetaxel cannot establish which PD-1 inhibitor gives longer overall survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-later-line"],
        },
        outcome: {
          endpoint: "overall-survival",
        },
        intervention: ["nivolumab"],
        comparator: ["sintilimab"],
        premises: ["33449799-os-hr-claim", "36336841-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing nivolumab and sintilimab through docetaxel assumes consistent relative survival effects across histologies, regions, and follow-up durations in CheckMate 017/057 and ORIENT-3.",
            from: ["33449799-os-hr-claim", "36336841-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "ORIENT-3 enrolled only squamous non-small-cell lung cancer whereas the nivolumab estimate pools squamous and non-squamous trials with long-term follow-up, which can alter baseline risk and control-arm outcomes.",
              basis: { claim: "36336841-os-hr-claim" },
            },
          },
        ],
      },
      // 51: camrelizumab + carboplatin + pemetrexed vs serplulimab + carboplatin + pemetrexed (anchor: carboplatin + pemetrexed, OS)
      {
        id: "w8a-nsclc-camrelizumab-chemo-vs-serplulimab-chemo-os-indirect",
        statement:
          "No randomised trial in this evidence compares camrelizumab plus carboplatin and pemetrexed head to head with serplulimab plus carboplatin and pemetrexed in untreated advanced non-squamous non-small-cell lung cancer without EGFR or ALK alterations. The separate trials against carboplatin and pemetrexed cannot establish which regimen gives longer survival.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
          nsclcHistology: ["non-squamous"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "carboplatin", "pemetrexed"],
        comparator: ["serplulimab", "carboplatin", "pemetrexed"],
        premises: ["39608979-os-hr-claim", "42282892-os-bc-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing camrelizumab and serplulimab added to carboplatin and pemetrexed assumes comparable control-arm survival, crossover rates, PD-L1 distributions, and follow-up maturity across CameL and ASTRUM-002.",
            from: ["39608979-os-hr-claim", "42282892-os-bc-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "CameL reported overall survival as randomised without adjustment for crossover, so differences in post-progression immunotherapy crossover and follow-up between CameL and ASTRUM-002 could shift the indirect comparison.",
              basis: { claim: "39608979-os-hr-claim" },
            },
          },
        ],
      },
      // 53: cemiplimab vs cemiplimab + platinum-doublet-chemotherapy (anchor: platinum-doublet-chemotherapy, QoL)
      {
        id: "w8a-nsclc-cemiplimab-vs-cemiplimab-chemo-qol-indirect",
        statement:
          "No randomised trial in this evidence compares first-line cemiplimab alone head to head with cemiplimab plus platinum-doublet chemotherapy for quality-of-life deterioration. The separate trials against platinum-doublet chemotherapy cannot establish which regimen better preserves global health status.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          driverAlteration: ["no-egfr-alk"],
        },
        outcome: {
          endpoint: "quality-of-life",
          timeOrigin: "randomization",
        },
        intervention: ["cemiplimab"],
        comparator: [
          "cemiplimab",
          { kind: "strategy", id: "platinum-doublet-chemotherapy" },
        ],
        premises: ["36308296-ghs-ttdd-claim", "36008722-qol-ttd-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing quality-of-life deterioration for cemiplimab alone versus cemiplimab plus chemotherapy through platinum-doublet chemotherapy assumes comparable PD-L1 populations, questionnaire completion, and deterioration definitions across EMPOWER-Lung-1 and EMPOWER-Lung-3.",
            from: ["36308296-ghs-ttdd-claim", "36008722-qol-ttd-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "EMPOWER-Lung-1 restricted enrolment to high PD-L1 tumours whereas EMPOWER-Lung-3 enrolled across PD-L1 levels, and both quality-of-life hazard ratios crossed no effect.",
              basis: { claim: "36308296-ghs-ttdd-claim" },
            },
          },
        ],
      },
      // 54: bevacizumab(ct-p16-biosimilar) + carboplatin + paclitaxel vs bevacizumab(mb02-biosimilar) + carboplatin + paclitaxel (anchor: bevacizumab(eu-reference) + carboplatin + paclitaxel, OS)
      {
        id: "w8a-nsclc-bevacizumab-ctp16-vs-mb02-os-indirect",
        statement:
          "No randomised trial in this evidence compares the CT-P16 and MB02 bevacizumab biosimilars head to head alongside carboplatin and paclitaxel in first-line non-squamous non-small-cell lung cancer. The separate trials against EU-reference bevacizumab plus carboplatin and paclitaxel cannot establish whether overall survival differs between the two biosimilars.",
        situation: {
          cancer: "nsclc",
          phase: ["metastatic-first-line"],
          nsclcHistology: ["non-squamous"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "drug", id: "bevacizumab", qualifier: "ct-p16-biosimilar" },
          "paclitaxel",
          "carboplatin",
        ],
        comparator: [
          { kind: "drug", id: "bevacizumab", qualifier: "mb02-biosimilar" },
          "paclitaxel",
          "carboplatin",
        ],
        premises: ["36169807-os-hr-claim", "33914256-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing CT-P16 and MB02 through EU-reference bevacizumab plus carboplatin and paclitaxel assumes comparable stage distributions, follow-up maturity, and reference-arm survival across NCT03676192 and STELLA.",
            from: ["36169807-os-hr-claim", "33914256-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "In STELLA median overall survival was not reached in either arm and stage IIIB disease was included alongside stage IV, whereas NCT03676192 enrolled stage IV or recurrent disease, leaving both survival estimates imprecise.",
              basis: { claim: "33914256-os-hr-claim" },
            },
          },
        ],
      },
      // 55: tislelizumab + nab-paclitaxel + carboplatin vs tislelizumab + paclitaxel + carboplatin (anchor: paclitaxel + carboplatin, PFS)
      {
        id: "w8a-nsclc-tislelizumab-nabpac-vs-pac-pfs-indirect",
        statement:
          "RATIONALE-307 tested tislelizumab plus nab-paclitaxel and carboplatin and tislelizumab plus paclitaxel and carboplatin separately against paclitaxel and carboplatin alone in untreated advanced squamous non-small-cell lung cancer. Those separate comparisons against the shared chemotherapy control cannot establish whether nab-paclitaxel or paclitaxel gives longer progression-free survival with tislelizumab.",
        situation: {
          cancer: "nsclc",
          clinicalStage: ["III", "IV"],
          phase: ["metastatic-first-line"],
          nsclcHistology: ["squamous"],
        },
        outcome: {
          endpoint: "progression-free-survival",
        },
        intervention: ["tislelizumab", "nab-paclitaxel", "carboplatin"],
        comparator: ["tislelizumab", "paclitaxel", "carboplatin"],
        premises: ["p662-r307-pfs-bc-claim", "p662-r307-pfs-ac-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement:
              "Comparing the two tislelizumab taxane arms through their shared paclitaxel and carboplatin control assumes the separate hazard ratios are precise enough and proportional over follow-up to rank nab-paclitaxel against paclitaxel.",
            from: ["p662-r307-pfs-bc-claim", "p662-r307-pfs-ac-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement:
                "RATIONALE-307 was powered to test each tislelizumab arm separately against chemotherapy alone rather than to compare the two taxane combinations head to head, leaving overlapping confidence intervals.",
              basis: { claim: "p662-r307-pfs-bc-claim" },
            },
          },
        ],
      },
    ],
  },
});
