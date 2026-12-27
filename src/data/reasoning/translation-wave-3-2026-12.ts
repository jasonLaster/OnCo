import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 3 (December 2026):
 * Bridges all 17 remaining unbridged absence claims plus key protocol enrolment-envelope exclusions
 * across eight previously zero-translation slices:
 *   - testicular-gct (4 claims)
 *   - adrenocortical-carcinoma (4 claims)
 *   - kaposi-sarcoma-treatment (3 claims)
 *   - mpn-treatment (4 claims)
 *   - breast-survivorship (3 claims)
 *   - hodgkin-lymphoma (2 claims)
 *   - salivary-gland (3 claims)
 *   - extragonadal-germ-cell (2 claims)
 */
export const translationWave3 = defineTranslationWave({
  wave: "translation-wave-3-2026-12",
  slices: {
    "testicular-gct": [
      {
        id: "tgct-stage1-surveillance-vs-carboplatin-indirect",
        statement:
          "No randomised trial directly compares active surveillance against single-dose adjuvant carboplatin in stage I seminoma; weighing surveillance cohort relapse rates against TE19's carboplatin-versus-radiotherapy trial requires cross-study exchangeability across baseline tumour size and rete testis invasion.",
        situation: {
          cancer: "seminoma",
          tgctSetting: ["stage-i"],
        },
        outcome: { endpoint: "recurrence-free-survival" },
        intervention: [{ kind: "observation", id: "active-surveillance" }],
        comparator: ["carboplatin"],
        premises: [
          "tgct-surv-seminoma-relapse",
          "tgct-te19-rfr-hr",
          "tgct-no-surveillance-vs-carboplatin",
        ],
        absencePremises: ["tgct-no-surveillance-vs-carboplatin"],
        assumptions: [
          {
            id: "surv-cohort-time-to-recurrence-bridge",
            kind: "effect-homogeneity",
            statement:
              "Comparing observational active-surveillance time-to-recurrence rates against adjuvant carboplatin assumes surveillance cohort risk profiles match patients offered adjuvant chemotherapy.",
            from: ["tgct-surv-seminoma-relapse"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "tgct-no-surveillance-vs-carboplatin",
            defeater: {
              id: "tgct-stage1-surveillance-vs-carbo-no-rct",
              statement:
                "No randomised trial directly compares active surveillance against single-dose carboplatin for stage I seminoma.",
              basis: { claim: "tgct-no-surveillance-vs-carboplatin" },
            },
          },
          {
            id: "te19-rt-comparator-bridge",
            kind: "effect-homogeneity",
            statement:
              "Carrying TE19's comparison of carboplatin against para-aortic radiotherapy into a contrast against active surveillance assumes radiotherapy-benchmarked recurrence rates align with modern surveillance.",
            from: ["tgct-te19-rfr-hr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "tgct-no-surveillance-vs-carboplatin",
          },
        ],
      },
      {
        id: "tgct-stage2-rplnd-vs-carbo-rt-indirect",
        statement:
          "No randomised trial compares primary retroperitoneal lymph node dissection against single-dose carboplatin plus involved-node radiotherapy in stage IIA or IIB seminoma; weighing single-arm SEMS and SAKK chemo-radiotherapy relapse outcomes onto long-term survival requires unanchored cross-trial transport and relapse-to-survival surrogacy.",
        situation: {
          cancer: "seminoma",
          tgctSetting: ["stage-iia-iib"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "procedure", id: "retroperitoneal-lymph-node-dissection" }],
        comparator: ["carboplatin", { kind: "radiotherapy", id: "involved-node-radiotherapy" }],
        premises: [
          "tgct-sems-rfs-2y",
          "tgct-sakk-pfs-3y",
          "tgct-no-stage-ii-deescalation-comparison",
        ],
        absencePremises: ["tgct-no-stage-ii-deescalation-comparison"],
        assumptions: [
          {
            id: "sems-rfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Projecting SEMS two-year recurrence-free survival for primary lymph node surgery onto comparative overall survival assumes surgical selection and salvage chemotherapy outcomes remain comparable across cohorts.",
            from: ["tgct-sems-rfs-2y"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "tgct-no-stage-ii-deescalation-comparison",
            defeater: {
              id: "tgct-stage2-deescalation-no-rct",
              statement:
                "No randomised trial compares primary retroperitoneal lymph node dissection directly against carboplatin plus involved-node radiotherapy for stage IIA or IIB seminoma.",
              basis: { claim: "tgct-no-stage-ii-deescalation-comparison" },
            },
          },
          {
            id: "sakk-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Weighing SAKK 01/10 progression-free survival for carboplatin plus involved-node radiotherapy against SEMS assumes nodal-size eligibility differences and salvageability do not confound long-term survival.",
            from: ["tgct-sakk-pfs-3y"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "tgct-no-stage-ii-deescalation-comparison",
          },
        ],
      },
      {
        id: "tgct-relapsed-tip-vs-high-dose-indirect",
        statement:
          "No published randomised trial has reported results comparing conventional-dose TIP against high-dose chemotherapy with stem cell support at first relapse of testicular germ cell tumour; using single-arm TIP progression-free survival to inform comparative overall survival awaits TIGER results.",
        situation: {
          cancer: "testicular",
          tgctSetting: ["relapsed"],
          tgctFirstLineResponse: ["complete-response"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["paclitaxel", "ifosfamide", "cisplatin"],
        comparator: [{ kind: "strategy", id: "high-dose-chemotherapy-with-stem-cell-support" }],
        premises: ["tgct-tip-pfs-2y", "tgct-no-reported-tip-vs-high-dose"],
        absencePremises: ["tgct-no-reported-tip-vs-high-dose"],
        assumptions: [
          {
            id: "tip-single-arm-pfs-to-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative overall survival for TIP versus high-dose chemotherapy from single-arm TIP progression-free survival assumes non-randomised salvage selection and durable remission rates translate equally to survival.",
            from: ["tgct-tip-pfs-2y"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "tgct-no-reported-tip-vs-high-dose",
            defeater: {
              id: "tgct-tip-vs-hdct-no-results",
              statement:
                "No published randomised comparison of TIP against high-dose chemotherapy with stem cell support has posted results.",
              basis: { claim: "tgct-no-reported-tip-vs-high-dose" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "tgct-sems-rfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "tgct-sems-rfs-2y",
        premiseSituation: {
          cancer: "seminoma",
          tgctSetting: ["stage-iia-iib"],
          tgctNodeSize: ["1-to-3cm"],
        },
        outcome: { endpoint: "recurrence-free-survival" },
        intervention: [{ kind: "procedure", id: "retroperitoneal-lymph-node-dissection" }],
        kind: "baseline-exchangeability",
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
        statement:
          "Extending SEMS surgical recurrence outcomes for primary retroperitoneal lymph node dissection in stage IIA to IIB seminoma to patients with ECOG 2 performance status goes beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying SEMS outcomes into ECOG 2 patients assumes operative morbidity and recovery do not compromise nodal clearance or postoperative surveillance.",
        protocolExclusionStatement:
          "SEMS required an ECOG performance status of 0 or 1, excluding ECOG 2 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02537548, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02537548",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status =< 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "adrenocortical-carcinoma": [
      {
        id: "acc-high-risk-adjuvant-mitotane-translation",
        statement:
          "No randomised trial evaluates adjuvant mitotane versus active surveillance after resection of high-risk adrenocortical carcinoma with elevated Ki-67; carrying ADIUVO's low-risk randomised result and retrospective Italian-German cohorts requires bridging across proliferation risk and non-randomised confounding.",
        situation: {
          cancer: "adrenocortical",
          accSetting: ["resected"],
          accResectionMargin: ["r0"],
          accKi67: ["over-10"],
        },
        outcome: { endpoint: "recurrence-free-survival" },
        intervention: ["mitotane"],
        comparator: [{ kind: "observation", id: "active-surveillance" }],
        premises: ["acc-adiuvo-rfs-hr", "acc-terzolo-hr-italy", "acc-no-high-risk-adjuvant-rct"],
        absencePremises: ["acc-no-high-risk-adjuvant-rct"],
        assumptions: [
          {
            id: "adiuvo-low-to-high-ki67-transport",
            kind: "effect-homogeneity",
            statement:
              "Projecting ADIUVO's randomised recurrence-free survival result from low-to-intermediate-risk Ki-67 tumours into high-risk elevated Ki-67 disease assumes biological aggressiveness does not modify mitotane's relative effect.",
            from: ["acc-adiuvo-rfs-hr"],
            bridges: ["accKi67"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "acc-no-high-risk-adjuvant-rct",
            defeater: {
              id: "acc-high-risk-adjuvant-no-rct",
              statement:
                "No randomised comparison of adjuvant mitotane versus active surveillance exists for resected high-risk adrenocortical carcinoma with elevated Ki-67.",
              basis: { claim: "acc-no-high-risk-adjuvant-rct" },
            },
          },
          {
            id: "terzolo-retrospective-ki67-and-control-transport",
            kind: "effect-homogeneity",
            statement:
              "Applying retrospective multi-centre adjuvant mitotane cohorts across unselected Ki-67 strata to high-risk disease assumes treatment-centre selection and historical surveillance differences do not explain the observed recurrence difference.",
            from: ["acc-terzolo-hr-italy"],
            bridges: ["accKi67", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "acc-no-high-risk-adjuvant-rct",
          },
        ],
      },
      {
        id: "acc-mitotane-alone-vs-edp-mitotane-indirect",
        statement:
          "No randomised trial directly compares mitotane monotherapy against EDP plus mitotane in advanced first-line adrenocortical carcinoma; extrapolating from FIRM-ACT's comparison of EDP-mitotane against streptozocin-mitotane assumes adding cytotoxic chemotherapy to mitotane beats mitotane alone.",
        situation: {
          cancer: "adrenocortical",
          accSetting: ["advanced-first-line"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["mitotane"],
        comparator: ["etoposide", "doxorubicin", "cisplatin", "mitotane"],
        premises: ["acc-firmact-pfs-hr", "acc-no-mitotane-alone-comparison"],
        absencePremises: ["acc-no-mitotane-alone-comparison"],
        assumptions: [
          {
            id: "firmact-streptozocin-to-mitotane-alone-bridge",
            kind: "effect-homogeneity",
            statement:
              "Inferring comparative progression-free survival between mitotane monotherapy and EDP-mitotane from FIRM-ACT assumes streptozocin-mitotane is at least as active as mitotane alone.",
            from: ["acc-firmact-pfs-hr"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "acc-no-mitotane-alone-comparison",
            defeater: {
              id: "acc-mitotane-alone-no-rct",
              statement:
                "No randomised trial compares mitotane monotherapy directly against EDP-mitotane in advanced adrenocortical carcinoma.",
              basis: { claim: "acc-no-mitotane-alone-comparison" },
            },
          },
        ],
      },
      {
        id: "acc-salvage-cabozantinib-vs-pembrolizumab-indirect",
        statement:
          "No published randomised trial compares cabozantinib against pembrolizumab in previously treated adrenocortical carcinoma; weighing single-arm phase II progression and response series onto overall survival relies on unanchored cross-trial transport and surrogate endpoints.",
        situation: {
          cancer: "adrenocortical",
          accSetting: ["previously-treated"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["cabozantinib"],
        comparator: ["pembrolizumab"],
        premises: ["acc-cabo-mpfs", "acc-pembro-orr", "acc-no-salvage-comparison"],
        absencePremises: ["acc-no-salvage-comparison"],
        assumptions: [
          {
            id: "cabo-pfs-to-os-and-setting-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Carrying cabozantinib's mixed-line single-arm progression-free survival into a previously treated overall survival comparison assumes prior mitotane washout and baseline burden do not confound outcomes.",
            from: ["acc-cabo-mpfs"],
            bridges: ["accSetting", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "acc-no-salvage-comparison",
            defeater: {
              id: "acc-salvage-no-rct",
              statement:
                "No published randomised trial compares cabozantinib, pembrolizumab or other salvage systemic agents directly in previously treated adrenocortical carcinoma.",
              basis: { claim: "acc-no-salvage-comparison" },
            },
          },
          {
            id: "pembro-orr-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Weighing pembrolizumab's single-arm objective response rate against cabozantinib assumes tumour response translates into overall survival regardless of cortisol secretion or mismatch-repair status.",
            from: ["acc-pembro-orr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "acc-no-salvage-comparison",
          },
        ],
      },
      envelopeTranslation({
        id: "acc-firmact-pfs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "acc-firmact-pfs-hr",
        premiseSituation: {
          cancer: "adrenocortical",
          accSetting: ["advanced-first-line"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["etoposide", "doxorubicin", "cisplatin", "mitotane"],
        comparator: ["streptozocin", "mitotane"],
        statement:
          "Applying FIRM-ACT's progression-free survival advantage for EDP-mitotane to patients with moderate renal impairment extends beyond a protocol that excluded reduced creatinine clearance.",
        assumptionStatement:
          "Carrying FIRM-ACT's progression-free survival effect into patients with creatinine clearance of 30 to 59 mL/min assumes cisplatin dose modification or nephrotoxicity does not attenuate efficacy.",
        protocolExclusionStatement:
          "FIRM-ACT excluded patients with renal insufficiency defined as serum creatinine of at least 2 mg/dL or creatinine clearance of 50 mL/min or below.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00094497, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00094497",
            text: "Renal insufficiency (serum creatinine ≥2 mg/dl or creatinine clearance ≤ 50 ml/min)",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "kaposi-sarcoma-treatment": [
      {
        id: "ks-transplant-sirolimus-switch-translation",
        statement:
          "No randomised trial compares switching from a calcineurin inhibitor to sirolimus against continuing calcineurin-inhibitor immunosuppression in transplant-related Kaposi sarcoma; projecting kidney-transplant case-series complete remissions onto durable progression-free survival assumes graft safety and non-randomised comparability.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["transplant-related"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["sirolimus"],
        comparator: [{ kind: "strategy", id: "calcineurin-inhibitor-immunosuppression" }],
        premises: ["ks-stallone-remission", "ks-no-transplant-rct"],
        absencePremises: ["ks-no-transplant-rct"],
        assumptions: [
          {
            id: "stallone-remission-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring durable progression-free survival for switching to sirolimus from complete lesion remissions in a kidney-transplant series assumes remission durability holds across organ grafts without unmeasured selection bias.",
            from: ["ks-stallone-remission"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ks-no-transplant-rct",
            defeater: {
              id: "ks-transplant-switch-no-rct",
              statement:
                "No randomised trial has tested switching immunosuppression to sirolimus for established post-transplant Kaposi sarcoma.",
              basis: { claim: "ks-no-transplant-rct" },
            },
          },
        ],
      },
      {
        id: "ks-immune-therapies-indirect",
        statement:
          "No randomised trial compares pomalidomide, pembrolizumab and nivolumab plus ipilimumab directly against one another in classic Kaposi sarcoma; weighing single-arm response series onto survival requires unanchored cross-trial transport across HIV status and disease extent.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["classic"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["pomalidomide"],
        comparator: ["pembrolizumab"],
        premises: ["ks-pom-orr", "ks-delyon-orr", "ks-zer-orr", "ks-no-immune-drug-rct"],
        absencePremises: ["ks-no-immune-drug-rct"],
        assumptions: [
          {
            id: "pomalidomide-subtype-and-os-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Applying mixed-subtype pomalidomide response rates to overall survival in classic Kaposi sarcoma assumes activity is consistent across subtypes and translates into durable survival.",
            from: ["ks-pom-orr"],
            bridges: ["ksType", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ks-no-immune-drug-rct",
            defeater: {
              id: "ks-immune-agents-no-rct",
              statement:
                "No randomised comparison of pomalidomide, pembrolizumab or nivolumab plus ipilimumab exists for Kaposi sarcoma.",
              basis: { claim: "ks-no-immune-drug-rct" },
            },
          },
          {
            id: "delyon-pembro-subtype-and-os-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Carrying pembrolizumab response rates from classic and endemic Kaposi sarcoma into an indirect classic-KS survival comparison assumes endemic-subtype inclusion does not shift response durability.",
            from: ["ks-delyon-orr"],
            bridges: ["ksType", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ks-no-immune-drug-rct",
          },
          {
            id: "zer-nivo-ipi-orr-to-os-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Including single-arm nivolumab plus ipilimumab response rates in previously treated classic Kaposi sarcoma assumes response rates translate comparably into survival.",
            from: ["ks-zer-orr"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ks-no-immune-drug-rct",
          },
        ],
      },
      {
        id: "ks-classic-endemic-systemic-chemo-translation",
        statement:
          "No randomised trial evaluates pegylated liposomal doxorubicin against paclitaxel in classic or endemic Kaposi sarcoma; transporting randomised progression-free survival comparisons from HIV-associated Kaposi sarcoma assumes cytotoxic activity is consistent outside HIV-related immune reconstitution.",
        situation: {
          cancer: "kaposi-sarcoma",
          ksType: ["classic", "endemic"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["paclitaxel"],
        comparator: ["pegylated-liposomal-doxorubicin"],
        premises: ["ks-cianfrocca-pfs", "ks-no-classic-systemic-rct"],
        absencePremises: ["ks-no-classic-systemic-rct"],
        assumptions: [
          {
            id: "cianfrocca-hiv-to-classic-endemic-transport",
            kind: "effect-homogeneity",
            statement:
              "Transporting Cianfrocca's randomised comparison of paclitaxel versus pegylated liposomal doxorubicin from HIV-associated to classic and endemic Kaposi sarcoma assumes relative progression-free survival holds in older HIV-negative populations.",
            from: ["ks-cianfrocca-pfs"],
            bridges: ["ksType"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "ks-no-classic-systemic-rct",
            defeater: {
              id: "ks-classic-systemic-no-rct",
              statement:
                "No randomised trial compares pegylated liposomal doxorubicin or paclitaxel in classic or endemic Kaposi sarcoma.",
              basis: { claim: "ks-no-classic-systemic-rct" },
            },
          },
        ],
      },
    ],

    "mpn-treatment": [
      {
        id: "mpn-momelotinib-vs-pacritinib-cytopenic-indirect",
        statement:
          "No randomised trial directly compares momelotinib against pacritinib in anaemic thrombocytopenic myelofibrosis; weighing MOMENTUM against PERSIST-2 requires cross-trial transport across platelet strata, anaemia selection and distinct control arms.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfAnaemia: ["anaemic"],
          mfPlatelets: ["below-50", "50-to-99"],
        },
        outcome: { endpoint: "quality-of-life" },
        intervention: ["momelotinib"],
        comparator: ["pacritinib"],
        premises: [
          "mpn-momentum-symptoms",
          "mpn-persist2-symptoms",
          "mpn-no-momelotinib-vs-pacritinib",
        ],
        absencePremises: ["mpn-no-momelotinib-vs-pacritinib"],
        assumptions: [
          {
            id: "momentum-platelet-and-danazol-bridge",
            kind: "effect-homogeneity",
            statement:
              "Carrying MOMENTUM's symptom response advantage over danazol into severely thrombocytopenic myelofibrosis assumes relative benefit holds below normal platelet thresholds and translates across distinct comparators.",
            from: ["mpn-momentum-symptoms"],
            bridges: ["mfPlatelets", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mpn-no-momelotinib-vs-pacritinib",
            defeater: {
              id: "mpn-momelotinib-vs-pacritinib-no-rct",
              statement:
                "No randomised trial compares momelotinib directly against pacritinib in cytopenic myelofibrosis.",
              basis: { claim: "mpn-no-momelotinib-vs-pacritinib" },
            },
          },
          {
            id: "persist2-anaemia-and-bat-bridge",
            kind: "effect-homogeneity",
            statement:
              "Weighing PERSIST-2's symptom comparison against best available therapy alongside MOMENTUM assumes anaemia severity and differing control arms do not confound the indirect contrast.",
            from: ["mpn-persist2-symptoms"],
            bridges: ["mfAnaemia", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mpn-no-momelotinib-vs-pacritinib",
          },
        ],
      },
      {
        id: "mpn-momelotinib-vs-ruxolitinib-cytopenic-1l-translation",
        statement:
          "No published randomised trial isolates momelotinib versus dose-adjusted ruxolitinib specifically in JAK-inhibitor-naive myelofibrosis with moderate thrombocytopenia; transporting SIMPLIFY-1's broader platelet-and-risk cohort assumes relative spleen non-inferiority holds when ruxolitinib must be dose-reduced.",
        situation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-2", "high"],
          mfPriorJak: ["naive"],
          mfPlatelets: ["50-to-99"],
        },
        outcome: { endpoint: "spleen-volume-response" },
        intervention: ["momelotinib"],
        comparator: ["ruxolitinib"],
        premises: ["mpn-simplify1-spleen", "mpn-no-momelotinib-vs-ruxolitinib-cytopenic"],
        absencePremises: ["mpn-no-momelotinib-vs-ruxolitinib-cytopenic"],
        assumptions: [
          {
            id: "simplify1-cytopenic-subgroup-homogeneity",
            kind: "effect-homogeneity",
            statement:
              "Applying SIMPLIFY-1's overall spleen-volume comparison across broader risk and platelet counts to moderate thrombocytopenia assumes ruxolitinib dose reduction does not shift the comparative effect.",
            from: ["mpn-simplify1-spleen"],
            bridges: ["mfRisk", "mfPlatelets"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mpn-no-momelotinib-vs-ruxolitinib-cytopenic",
            defeater: {
              id: "mpn-cytopenic-1l-no-rct",
              statement:
                "No published randomised trial compares momelotinib against dose-adjusted ruxolitinib specifically in JAK-inhibitor-naive cytopenic myelofibrosis.",
              basis: { claim: "mpn-no-momelotinib-vs-ruxolitinib-cytopenic" },
            },
          },
        ],
      },
      {
        id: "mpn-pv-ropeginterferon-vs-ruxolitinib-indirect",
        statement:
          "No published randomised trial compares ropeginterferon alfa-2b directly against ruxolitinib in high-risk polycythaemia vera; weighing PROUD-PV/CONTINUATION-PV against MAJIC-PV requires bridging across hydroxyurea-naive versus resistant settings and distinct control arms.",
        situation: {
          cancer: "polycythaemia-vera",
          pvRisk: ["high"],
        },
        outcome: { endpoint: "complete-response" },
        intervention: ["ropeginterferon-alfa-2b"],
        comparator: ["ruxolitinib"],
        premises: [
          "mpn-proud-36m",
          "mpn-majic-complete-response",
          "mpn-no-ropeginterferon-vs-ruxolitinib",
        ],
        absencePremises: ["mpn-no-ropeginterferon-vs-ruxolitinib"],
        assumptions: [
          {
            id: "proud-pv-hydroxyurea-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying PROUD-PV/CONTINUATION-PV's complete haematologic response comparison against hydroxyurea into an indirect contrast with ruxolitinib assumes risk stratification and prior cytoreductive exposure are exchangeable.",
            from: ["mpn-proud-36m"],
            bridges: ["pvRisk", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mpn-no-ropeginterferon-vs-ruxolitinib",
            defeater: {
              id: "mpn-pv-ropeg-vs-rux-no-rct",
              statement:
                "No published randomised trial directly compares ropeginterferon alfa-2b against ruxolitinib in high-risk polycythaemia vera.",
              basis: { claim: "mpn-no-ropeginterferon-vs-ruxolitinib" },
            },
          },
          {
            id: "majic-pv-resistant-anchor",
            kind: "effect-homogeneity",
            statement:
              "Weighing MAJIC-PV's complete response advantage for ruxolitinib over best available therapy in hydroxyurea-resistant disease against PROUD-PV assumes differing lines of therapy and control regimens do not confound the comparison.",
            from: ["mpn-majic-complete-response"],
            bridges: ["pvRisk", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "mpn-no-ropeginterferon-vs-ruxolitinib",
          },
        ],
      },
      envelopeTranslation({
        id: "mpn-simplify1-spleen-renal-envelope",
        criterion: "renal",
        premiseClaimId: "mpn-simplify1-spleen",
        premiseSituation: {
          cancer: "primary-myelofibrosis",
          mfRisk: ["intermediate-1", "intermediate-2", "high"],
          mfPriorJak: ["naive"],
          mfPlatelets: ["50-to-99", "100-or-more"],
        },
        outcome: { endpoint: "spleen-volume-response" },
        intervention: ["momelotinib"],
        comparator: ["ruxolitinib"],
        statement:
          "Applying SIMPLIFY-1's comparison of momelotinib against ruxolitinib in myelofibrosis to patients with moderate renal impairment extends beyond the trial's creatinine clearance floor.",
        assumptionStatement:
          "Carrying SIMPLIFY-1's spleen response comparison into patients with creatinine clearance of 30 to 59 mL/min assumes renal clearance differences for ruxolitinib do not shift comparative efficacy or toxicity.",
        protocolExclusionStatement:
          "SIMPLIFY-1 required a calculated creatinine clearance of at least 45 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT01969838, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT01969838",
            text: "Calculated creatinine clearance (CrCL) of ≥ 45 mL/min",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "breast-survivorship": [
      {
        id: "bsurv-endocrine-pause-pregnancy-safety-translation",
        statement:
          "No randomised trial compares temporarily pausing adjuvant endocrine therapy to attempt pregnancy against uninterrupted endocrine therapy in hormone-receptor-positive early breast cancer; weighing single-arm POSITIVE follow-up against randomised SOFT survival relies on external-control exchangeability and recurrence-to-survival surrogacy.",
        situation: {
          cancer: "breast-cancer",
          clinicalStage: ["I", "II", "III"],
          menopausalStatus: ["premenopausal"],
          phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
          hormoneReceptor: ["positive"],
          fertilityGoal: ["future-pregnancy"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "strategy", id: "temporary-endocrine-interruption" }],
        comparator: ["tamoxifen", { kind: "strategy", id: "adjuvant-ovarian-suppression" }],
        premises: ["followup-bsurv-positive-5y", "bsurv-soft-os", "bsurv-no-randomized-pause"],
        absencePremises: ["bsurv-no-randomized-pause"],
        assumptions: [
          {
            id: "positive-bc-free-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring long-term overall survival safety of temporary endocrine interruption from POSITIVE's intermediate-term breast-cancer-free interval assumes late hormone-receptor-positive recurrences do not emerge after longer follow-up.",
            from: ["followup-bsurv-positive-5y"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bsurv-no-randomized-pause",
            defeater: {
              id: "bsurv-pause-no-rct",
              statement:
                "No randomised trial compares pausing endocrine therapy for pregnancy against continuing uninterrupted adjuvant endocrine therapy.",
              basis: { claim: "bsurv-no-randomized-pause" },
            },
          },
          {
            id: "soft-external-control-exchangeability",
            kind: "effect-homogeneity",
            statement:
              "Benchmarking POSITIVE against SOFT's uninterrupted endocrine therapy survival assumes women choosing pregnancy interruption share the same baseline recurrence risk as SOFT participants.",
            from: ["bsurv-soft-os"],
            bridges: ["fertilityGoal", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bsurv-no-randomized-pause",
          },
        ],
      },
      {
        id: "bsurv-modern-surveillance-os-translation",
        statement:
          "No randomised trial shows that modern routine imaging, tumour-marker or ctDNA surveillance after curative breast cancer treatment prolongs life; carrying older intensive-surveillance trials and breast MRI detection rates onto overall survival assumes earlier asymptomatic detection converts into survival gain.",
        situation: {
          cancer: "breast-cancer",
          clinicalStage: ["I", "II", "III"],
          surveillanceContext: ["asymptomatic-curative-follow-up"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "strategy", id: "surveillance-breast-mri" }],
        comparator: [{ kind: "strategy", id: "clinical-visits-and-mammography" }],
        premises: ["bsurv-givio", "bsurv-mri-detection", "bsurv-modern-surveillance"],
        absencePremises: ["bsurv-modern-surveillance"],
        assumptions: [
          {
            id: "givio-legacy-to-modern-modality-bridge",
            kind: "effect-homogeneity",
            statement:
              "Carrying GIVIO's null survival effect for legacy intensive systemic testing into modern imaging surveillance assumes more sensitive modalities do not alter survival when metastatic relapse remains incurable.",
            from: ["bsurv-givio"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bsurv-modern-surveillance",
            defeater: {
              id: "bsurv-modern-surveillance-no-rct",
              statement:
                "No randomised evidence establishes that routine ctDNA, tumour-marker or modern intensive imaging surveillance prolongs survival in asymptomatic breast cancer survivors.",
              basis: { claim: "bsurv-modern-surveillance" },
            },
          },
          {
            id: "mri-detection-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring survival benefit from higher surveillance breast MRI cancer-detection rates assumes earlier detection avoids lethal recurrence rather than only adding lead-time bias and extra biopsies.",
            from: ["bsurv-mri-detection"],
            bridges: ["clinicalStage", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "bsurv-modern-surveillance",
          },
        ],
      },
      envelopeTranslation({
        id: "bsurv-soft-dfs-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "bsurv-soft-dfs",
        premiseSituation: {
          cancer: "breast-cancer",
          clinicalStage: ["I", "II", "III"],
          menopausalStatus: ["premenopausal"],
          phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
          hormoneReceptor: ["positive"],
        },
        outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
        intervention: ["tamoxifen", { kind: "strategy", id: "adjuvant-ovarian-suppression" }],
        comparator: ["tamoxifen"],
        statement:
          "Extending SOFT's disease-free survival benefit for adding ovarian suppression to tamoxifen beyond its age ceiling assumes ongoing ovarian function and similar endocrine risk-benefit in older age bands.",
        assumptionStatement:
          "Carrying SOFT's disease-free survival effect above the trial's upper age limit assumes endocrine sensitivity and toxicity balance remain comparable above 65 years.",
        protocolExclusionStatement:
          "SOFT capped enrolment at a maximum age of 65 years.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00066690, maximum age field",
            url: "https://clinicaltrials.gov/study/NCT00066690",
            text: "65 Years",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "hodgkin-lymphoma": [
      {
        id: "chl-nivo-avd-vs-brecadd-indirect",
        statement:
          "No direct randomised trial compares nivolumab plus AVD against PET-guided BrECADD in untreated advanced classical Hodgkin lymphoma for adults aged eighteen to sixty; weighing S1826 against HD21 relies on unanchored cross-trial transport across distinct standard-of-care control regimens.",
        situation: {
          cancer: "hodgkin-lymphoma",
          clinicalStage: ["III", "IV"],
          chlSetting: ["advanced-untreated"],
          chlAge: ["18-60"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["nivolumab", "doxorubicin", "vinblastine", "dacarbazine"],
        comparator: [{ kind: "strategy", id: "pet-guided-brecadd" }],
        premises: ["chl-swog-pfs", "chl-hd21-pfs", "chl-no-direct"],
        absencePremises: ["chl-no-direct"],
        assumptions: [
          {
            id: "s1826-age-and-comparator-bridge",
            kind: "effect-homogeneity",
            statement:
              "Carrying S1826's progression-free survival advantage for nivolumab plus AVD over BV-AVD across all ages into adults aged 18 to 60 against BrECADD assumes age-stratified efficacy and different control arms remain comparable.",
            from: ["chl-swog-pfs"],
            bridges: ["chlAge", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "chl-no-direct",
            defeater: {
              id: "chl-nivo-avd-vs-brecadd-no-rct",
              statement:
                "No direct randomised trial compares nivolumab plus AVD against PET-guided BrECADD in untreated advanced classical Hodgkin lymphoma.",
              basis: { claim: "chl-no-direct" },
            },
          },
          {
            id: "hd21-beacopp-comparator-bridge",
            kind: "effect-homogeneity",
            statement:
              "Weighing HD21's progression-free survival advantage for BrECADD over escalated BEACOPP alongside S1826 assumes baseline IPS risk and radiotherapy rules do not confound the unanchored comparison.",
            from: ["chl-hd21-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "chl-no-direct",
          },
        ],
      },
      envelopeTranslation({
        id: "chl-h10-f-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "chl-h10-f",
        premiseSituation: {
          cancer: "hodgkin-lymphoma",
          clinicalStage: ["I", "II"],
          chlAge: ["15", "16-17", "18-60", "61-70"],
          chlSetting: ["eortc-favourable"],
          chlPetAfterAbvd: ["negative"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
        comparator: [
          "doxorubicin",
          "vinblastine",
          "dacarbazine",
          "bleomycin",
          { kind: "radiotherapy", id: "involved-node" },
        ],
        statement:
          "Extending EORTC H10's PET-adapted radiotherapy-omission comparison in favourable early Hodgkin lymphoma to older adults exceeds the trial's upper age limit.",
        assumptionStatement:
          "Carrying H10's progression-free survival comparison into adults aged 70 or older assumes bleomycin toxicity and competing mortality do not alter the balance between chemotherapy alone and combined-modality therapy.",
        protocolExclusionStatement:
          "EORTC H10 capped enrolment at a maximum age of 70 years.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00433433, maximum age field",
            url: "https://clinicaltrials.gov/study/NCT00433433",
            text: "70 Years",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "salivary-gland": [
      {
        id: "sgc-adjuvant-cisplatin-port-translation",
        statement:
          "RTOG 1008 has no posted results testing whether adding cisplatin to postoperative radiotherapy improves outcomes in resected high-risk salivary gland carcinoma; extrapolating from postoperative radiotherapy's local-control benefit alone leaves survival benefit from concurrent cisplatin unproven.",
        situation: {
          cancer: "salivary-gland",
          salivarySetting: ["high-risk"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }, "cisplatin"],
        comparator: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }],
        premises: ["sgc-local", "sgc-rtog"],
        absencePremises: ["sgc-rtog"],
        assumptions: [
          {
            id: "sgc-port-local-to-cisplatin-os-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Inferring an overall survival benefit for adding cisplatin to postoperative radiotherapy from studies showing postoperative radiotherapy improves local control assumes radiosensitisation translates into longer survival beyond radiotherapy alone.",
            from: ["sgc-local"],
            bridges: ["endpoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "sgc-rtog",
            defeater: {
              id: "sgc-rtog1008-no-posted-results",
              statement:
                "RTOG 1008 has no posted results comparing postoperative radiotherapy plus cisplatin against postoperative radiotherapy alone in resected high-risk salivary gland cancer.",
              basis: { claim: "sgc-rtog" },
            },
          },
        ],
      },
      envelopeTranslation({
        id: "sgc-enza-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "sgc-enza",
        premiseSituation: {
          cancer: "salivary-gland",
          salivarySetting: ["duct", "other-non-acc"],
          salivaryAr: ["positive"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["enzalutamide"],
        statement:
          "Applying Alliance A091404's response findings for enzalutamide in androgen-receptor-positive salivary gland carcinoma to patients with ECOG 2 performance status extends beyond a trial limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying A091404's response expectations into ECOG 2 patients assumes fatigue and disease burden do not prevent adequate enzalutamide exposure.",
        protocolExclusionStatement:
          "Alliance A091404 restricted eligibility to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02749903, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02749903",
            text: "Eastern Cooperative Oncology Group (ECOG) Performance Status 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "sgc-tdm-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "sgc-tdm",
        premiseSituation: {
          cancer: "salivary-gland",
          salivaryHer2: ["amplified", "both"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["trastuzumab-emtansine"],
        statement:
          "Extending basket-trial response findings for trastuzumab emtansine in HER2-amplified salivary gland carcinoma to patients with reduced left ventricular ejection fraction goes outside the trial's cardiac safety floor.",
        assumptionStatement:
          "Carrying trastuzumab emtansine response expectations into patients with reduced ejection fraction assumes HER2-directed cardiotoxicity does not force premature discontinuation.",
        protocolExclusionStatement:
          "The HER2-amplified salivary basket trial required an LVEF of at least 50% on ECHO or MUGA.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02675829, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02675829",
            text: "Left ventricular ejection fraction (LVEF) ≥50% measured by echocardiogram (ECHO) or multiple gated acquisition scan (MUGA).",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "extragonadal-germ-cell": [
      {
        id: "egct-salvage-tip-vs-high-dose-indirect",
        statement:
          "TIGER has no posted results comparing TIP against high-dose carboplatin-etoposide with autologous stem cell transplant at first salvage in extragonadal germ cell tumours; extrapolating single-arm mediastinal nonseminoma high-dose survival data leaves comparative progression-free survival untested.",
        situation: {
          cancer: "extragonadal-germ-cell-tumour",
          egctCourse: ["salvage"],
          egctHistology: ["seminoma", "nonseminoma"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["paclitaxel", "ifosfamide", "cisplatin"],
        comparator: [
          "carboplatin",
          "etoposide",
          { kind: "procedure", id: "autologous-stem-cell-transplant" },
        ],
        premises: ["egct-salvage-os", "egct-tiger"],
        absencePremises: ["egct-tiger"],
        assumptions: [
          {
            id: "egct-hdct-salvage-os-to-pfs-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Using single-arm mediastinal nonseminoma high-dose salvage survival data to inform comparative progression-free survival across extragonadal histologies assumes non-randomised salvage series represent both TIP and TI-CE outcomes.",
            from: ["egct-salvage-os"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "egct-tiger",
            defeater: {
              id: "egct-tiger-no-posted-results",
              statement:
                "The TIGER registry record has no posted results comparing TIP against high-dose TI-CE at first salvage.",
              basis: { claim: "egct-tiger" },
            },
          },
        ],
      },
      {
        id: "egct-first-line-vip-vs-bep-mediastinal-nonseminoma",
        statement:
          "Applying the overall extragonadal first-line VIP-versus-BEP survival comparison specifically to primary mediastinal nonseminomatous germ cell tumours assumes relative survival equivalence holds in this higher-risk thoracic subset while avoiding bleomycin lung injury.",
        situation: {
          cancer: "mediastinal-germ-cell-tumour",
          egctCourse: ["first"],
          egctHistology: ["nonseminoma"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["etoposide", "ifosfamide", "cisplatin"],
        comparator: ["bleomycin", "etoposide", "cisplatin"],
        premises: ["egct-vip-os"],
        assumptions: [
          {
            id: "egct-vip-mediastinal-nonseminoma-homogeneity",
            kind: "effect-homogeneity",
            statement:
              "Restricting the pooled extragonadal first-line VIP-versus-BEP survival contrast to primary mediastinal nonseminoma assumes the relative effect holds specifically within this adverse-prognosis anatomical and histological subgroup.",
            from: ["egct-vip-os"],
            bridges: ["cancer", "egctHistology"],
            carries: "relative-effect",
            failsTo: "unknown-direction",
            defeater: {
              id: "egct-vip-subgroup-unstratified",
              statement:
                "The source VIP-versus-BEP comparison pools extragonadal sites and histologies rather than isolating primary mediastinal nonseminoma.",
              basis: { claim: "egct-vip-os" },
            },
          },
        ],
      },
    ],
  },
});
