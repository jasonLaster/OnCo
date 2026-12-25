import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 5A (Breast cancer, December 2026):
 * Bridges the fourteen remaining unbridged breast absence claims and promotes protocol enrolment-envelope
 * exclusions (ECOG 2, older adults, moderate renal impairment, reduced LVEF) and competing-option indirect
 * comparisons into typed translation claims across seven breast slices.
 */

const CHECKED = "2026-12-12";

/** A verbatim ClinicalTrials.gov eligibility quote. */
const ctgov = (nct: string, text: string, field = "eligibility criteria") => ({
  quote: {
    label: `ClinicalTrials.gov ${nct}, ${field}`,
    url: `https://clinicaltrials.gov/study/${nct}`,
    text,
    checkedOn: CHECKED,
  },
});

const MHRPOS_FIRST = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
} as const;

const MHRPOS_LATER = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

export const translationWave5aBreast = defineTranslationWave({
  wave: "translation-wave-5a-breast-2026-12",
  slices: {
    "tnbc-residual": [
      // ---- Absence bridges -------------------------------------------------------------------------------
      {
        id: "tnbc-stop-pembrolizumab-after-pcr-translation",
        statement:
          "No randomised trial has tested stopping pembrolizumab after a complete response to chemoimmunotherapy; reading the KEYNOTE-522 complete-response subgroup, where the pembrolizumab arm continued after surgery, as evidence for or against stopping assumes the adjuvant phase adds nothing beyond the neoadjuvant phase.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["pcr"],
          neoadjuvantImmunotherapy: ["given"],
        },
        outcome: { endpoint: "event-free-survival" },
        intervention: ["pembrolizumab"],
        regimen: "Pembrolizumab stopped after surgery versus continued after surgery",
        premises: ["pembrolizumab-efs-after-pcr", "no-rct-stopping-pembrolizumab-after-pcr"],
        absencePremises: ["no-rct-stopping-pembrolizumab-after-pcr"],
        assumptions: [
          {
            id: "adjuvant-phase-adds-nothing-after-pcr",
            kind: "mechanism",
            statement:
              "Using the KEYNOTE-522 complete-response subgroup to judge stopping pembrolizumab assumes that, after a complete response, the neoadjuvant phase alone carries the benefit and the adjuvant phase adds no further event-free survival.",
            from: ["pembrolizumab-efs-after-pcr"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "no-rct-stopping-pembrolizumab-after-pcr",
            defeater: {
              id: "tnbc-stop-pembrolizumab-after-pcr-no-rct",
              statement:
                "No randomised trial has reported stopping pembrolizumab after a complete response; two such trials are still recruiting.",
              basis: { claim: "no-rct-stopping-pembrolizumab-after-pcr" },
            },
          },
        ],
      },
      {
        id: "tnbc-olaparib-vs-capecitabine-gbrca-indirect",
        statement:
          "No randomised trial has compared adjuvant olaparib with capecitabine in germline BRCA-mutated residual triple-negative disease; weighing the OlympiA and CREATE-X results against each other assumes their relative effects hold after neoadjuvant immunotherapy and across the different control arms.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["given"],
          germlineBrca: ["pathogenic-variant"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["olaparib"],
        comparator: ["capecitabine"],
        premises: [
          "olaparib-idfs-gbrca-residual-without-io",
          "capecitabine-dfs-residual-tnbc-without-io",
          "no-rct-olaparib-vs-capecitabine-gbrca",
        ],
        absencePremises: ["no-rct-olaparib-vs-capecitabine-gbrca"],
        assumptions: [
          {
            id: "olaparib-effect-carries-and-anchors",
            kind: "effect-homogeneity",
            statement:
              "Carrying the OlympiA relative effect into a comparison with capecitabine after neoadjuvant immunotherapy assumes it is unchanged by prior immunotherapy and that the olaparib control arm is comparable with the capecitabine control arm.",
            from: ["olaparib-idfs-gbrca-residual-without-io"],
            bridges: ["neoadjuvantImmunotherapy", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "no-rct-olaparib-vs-capecitabine-gbrca",
            defeater: {
              id: "tnbc-olaparib-vs-capecitabine-no-rct",
              statement:
                "No randomised trial has compared adjuvant olaparib with capecitabine in germline BRCA-mutated residual disease.",
              basis: { claim: "no-rct-olaparib-vs-capecitabine-gbrca" },
            },
          },
          {
            id: "capecitabine-effect-carries-to-gbrca",
            kind: "effect-homogeneity",
            statement:
              "Carrying the CREATE-X capecitabine result into germline BRCA-mutated disease after neoadjuvant immunotherapy, against olaparib, assumes capecitabine works equally in carriers and that disease-free survival stands for invasive disease-free survival.",
            from: ["capecitabine-dfs-residual-tnbc-without-io"],
            bridges: ["germlineBrca", "neoadjuvantImmunotherapy", "intervention", "comparator", "endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "no-rct-olaparib-vs-capecitabine-gbrca",
          },
        ],
      },
      {
        id: "tnbc-anthracycline-free-pembrolizumab-translation",
        statement:
          "No randomised trial has reported an anthracycline-free docetaxel, carboplatin and pembrolizumab regimen against KEYNOTE-522; reading carboplatin's gain in complete response together with the single-arm NeoPACT result assumes the anthracycline adds little once carboplatin and pembrolizumab are given.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          phase: ["neoadjuvant"],
        },
        outcome: { endpoint: "pathologic-complete-response" },
        intervention: ["pembrolizumab", "carboplatin", "docetaxel"],
        premises: ["carboplatin-raises-pcr", "neopact-anthracycline-free", "no-rct-anthracycline-free-pembrolizumab"],
        absencePremises: ["no-rct-anthracycline-free-pembrolizumab"],
        assumptions: [
          {
            id: "carboplatin-gain-holds-without-anthracycline",
            kind: "effect-homogeneity",
            statement:
              "Carrying carboplatin's rise in complete response into a docetaxel, carboplatin and pembrolizumab regimen assumes the gain does not depend on the anthracycline backbone of the carboplatin trials.",
            from: ["carboplatin-raises-pcr"],
            bridges: ["intervention"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "no-rct-anthracycline-free-pembrolizumab",
            defeater: {
              id: "tnbc-anthracycline-free-pembrolizumab-no-rct",
              statement:
                "No randomised trial has reported docetaxel, carboplatin and pembrolizumab without an anthracycline against KEYNOTE-522.",
              basis: { claim: "no-rct-anthracycline-free-pembrolizumab" },
            },
          },
        ],
      },
      {
        id: "tnbc-ctdna-triggered-survival-translation",
        statement:
          "No randomised trial has shown that treatment triggered by circulating tumour DNA improves survival in early triple-negative disease; reading detectable DNA after neoadjuvant treatment as a reason to treat assumes a prognostic signal also marks people who benefit from a change in treatment.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          phase: ["post-neoadjuvant"],
          ctdna: ["detected"],
        },
        outcome: { endpoint: "overall-survival" },
        premises: ["ctdna-prognosis-bre12-158", "no-rct-ctdna-triggered-survival"],
        absencePremises: ["no-rct-ctdna-triggered-survival"],
        assumptions: [
          {
            id: "prognostic-signal-is-treatable",
            kind: "mechanism",
            statement:
              "Moving from detectable circulating tumour DNA predicting worse outcomes to treatment improving them assumes the residual disease it marks is treatable by the added therapy.",
            from: ["ctdna-prognosis-bre12-158"],
            bridges: ["phase", "ctdna", "endpoint"],
            carries: "direction-only",
            failsTo: "no-effect",
            untestedPer: "no-rct-ctdna-triggered-survival",
            defeater: {
              id: "tnbc-ctdna-triggered-survival-no-rct",
              statement:
                "No randomised trial has shown that ctDNA-triggered treatment improves survival in early triple-negative disease.",
              basis: { claim: "no-rct-ctdna-triggered-survival" },
            },
          },
        ],
      },
      {
        id: "tnbc-positive-ctdna-capecitabine-search-translation",
        statement:
          "A trial registry search found no trial showing a survival benefit from starting treatment solely because circulating tumour DNA was detected after treatment for early triple-negative disease; offering capecitabine on that basis assumes its relative survival effect in unselected residual disease also holds in people with detectable DNA after neoadjuvant immunotherapy.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["given"],
          ctdna: ["detected"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["capecitabine"],
        premises: ["capecitabine-os-residual-tnbc-without-io", "wave10h-tnbc-positive-ctdna-survival-search"],
        absencePremises: ["wave10h-tnbc-positive-ctdna-survival-search"],
        assumptions: [
          {
            id: "capecitabine-effect-holds-with-detectable-dna",
            kind: "effect-homogeneity",
            statement:
              "Carrying the CREATE-X survival ratio into people with detectable circulating tumour DNA after neoadjuvant immunotherapy assumes capecitabine works equally whatever the DNA result and after immunotherapy.",
            from: ["capecitabine-os-residual-tnbc-without-io"],
            bridges: ["neoadjuvantImmunotherapy", "ctdna"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "wave10h-tnbc-positive-ctdna-survival-search",
            defeater: {
              id: "tnbc-positive-ctdna-survival-search-empty",
              statement:
                "A registry search found no trial that established a survival benefit from starting treatment solely because circulating tumour DNA was detected after treatment for early triple-negative disease.",
              basis: { claim: "wave10h-tnbc-positive-ctdna-survival-search" },
            },
          },
        ],
      },
      {
        id: "tnbc-hr-positive-ctdna-relapse-translation",
        statement:
          "Registry comparisons of a treatment change after molecular relapse in hormone receptor-positive, HER2-negative breast cancer have not yet reported relapse-free survival; reading the higher relapse risk seen with detectable circulating tumour DNA in a mixed early breast cancer cohort as a reason to change treatment assumes that risk applies to this subtype and that a change improves it.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          ctdna: ["detected"],
        },
        outcome: { endpoint: "recurrence-free-survival" },
        premises: ["wave10h-molecular-detection-relapse-risk", "wave10h-hr-positive-ctdna-relapse-search"],
        absencePremises: ["wave10h-hr-positive-ctdna-relapse-search"],
        assumptions: [
          {
            id: "relapse-risk-applies-to-hr-positive",
            kind: "effect-homogeneity",
            statement:
              "Applying the relapse risk linked to detectable circulating tumour DNA in a mixed early breast cancer cohort to hormone receptor-positive, HER2-negative disease assumes the association is similar in this subtype.",
            from: ["wave10h-molecular-detection-relapse-risk"],
            bridges: ["receptorStatus", "ctdna"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "wave10h-hr-positive-ctdna-relapse-search",
            defeater: {
              id: "tnbc-hr-positive-ctdna-relapse-results-pending",
              statement:
                "Registry comparisons of a treatment change after molecular relapse in hormone receptor-positive, HER2-negative disease have relapse-free survival results still pending.",
              basis: { claim: "wave10h-hr-positive-ctdna-relapse-search" },
            },
          },
        ],
      },
      // ---- Enrolment-envelope translations ---------------------------------------------------------------
      envelopeTranslation({
        id: "tnbc-capecitabine-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "capecitabine-os-residual-tnbc-without-io",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["not-given"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["capecitabine"],
        statement:
          "Extending the CREATE-X survival result for adjuvant capecitabine in residual triple-negative disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the capecitabine survival ratio into ECOG 2 patients assumes oral fluoropyrimidine tolerability and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement:
          "CREATE-X required a general performance status of 0 to 1 at registration.",
        protocolBasis: {
          quote: {
            label: "UMIN000000843, CREATE-X, inclusion criteria",
            url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
            text: "The patient's general performance status is 0 to 1.",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "tnbc-capecitabine-os-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "capecitabine-os-residual-tnbc-without-io",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["not-given"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["capecitabine"],
        statement:
          "Extending the CREATE-X survival result for adjuvant capecitabine in residual triple-negative disease to older adults goes beyond a trial that stopped enrolment at an upper age limit.",
        assumptionStatement:
          "Carrying the capecitabine survival ratio into adults aged 70 or older assumes hand-foot toxicity, dose reductions and competing mortality do not erase the relative benefit seen at ages 20 to 74.",
        protocolExclusionStatement: "CREATE-X enrolled patients aged 20 to 74 only.",
        protocolBasis: {
          quote: {
            label: "UMIN000000843, CREATE-X, inclusion criteria",
            url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
            text: "The patient is aged 20 to 74",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "tnbc-capecitabine-os-moderate-renal-envelope",
        criterion: "renal",
        premiseClaimId: "capecitabine-os-residual-tnbc-without-io",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["not-given"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["capecitabine"],
        statement:
          "Extending the CREATE-X survival result for adjuvant capecitabine in residual triple-negative disease to patients with moderate renal impairment goes beyond a trial that required better kidney function.",
        assumptionStatement:
          "Carrying the capecitabine survival ratio into creatinine clearance of 30 to 59 mL/min assumes reduced renal clearance of the drug and its metabolites does not cause toxicity that offsets the relative benefit.",
        protocolExclusionStatement: "CREATE-X required a creatinine clearance higher than 50 mL/min.",
        protocolBasis: {
          quote: {
            label: "UMIN000000843, CREATE-X, inclusion criteria",
            url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
            text: "The ptient's creatinine clearance is higher than 50 mL/min",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "tnbc-olaparib-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "olaparib-os-gbrca-residual-without-io",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantImmunotherapy: ["not-given"],
          germlineBrca: ["pathogenic-variant"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["olaparib"],
        statement:
          "Extending the OlympiA survival result for adjuvant olaparib in germline BRCA-mutated residual disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the olaparib survival ratio into ECOG 2 patients assumes haematological toxicity and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement: "OlympiA's eligibility criteria listed ECOG 0 to 1.",
        protocolBasis: ctgov("NCT02032823", "ECOG 0-1."),
      }),
      envelopeTranslation({
        id: "tnbc-pembrolizumab-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "pembrolizumab-os-5y-whole-trial",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["triple-negative"],
          clinicalStage: ["II", "III"],
          phase: ["neoadjuvant"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["pembrolizumab"],
        statement:
          "Extending the KEYNOTE-522 survival result for neoadjuvant pembrolizumab with chemotherapy in triple-negative breast cancer to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the KEYNOTE-522 survival ratio into ECOG 2 patients assumes tolerability of multi-agent chemotherapy plus pembrolizumab and immune-related toxicity do not erase the relative benefit.",
        protocolExclusionStatement:
          "KEYNOTE-522 required ECOG performance status 0 or 1 within 10 days of treatment initiation.",
        protocolBasis: ctgov(
          "NCT03036488",
          "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of treatment initiation.",
        ),
      }),
    ],

    "her2-residual": [
      {
        id: "her2-tdxd-os-benefit-translation",
        statement:
          "No trial has shown that T-DXd lengthens survival against T-DM1 after residual disease; carrying the DESTINY-Breast05 invasive disease-free survival gain to overall survival assumes the early benefit will translate into longer survival once more deaths accrue.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["single", "dual"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: ["trastuzumab-emtansine"],
        premises: ["her2-tdxd-idfs-vs-tdm1", "her2-no-reported-os-benefit-tdxd"],
        absencePremises: ["her2-no-reported-os-benefit-tdxd"],
        assumptions: [
          {
            id: "idfs-gain-stands-for-survival",
            kind: "endpoint-equivalence",
            statement:
              "Inferring a survival advantage for T-DXd over T-DM1 from its invasive disease-free survival result assumes fewer invasive events will become fewer deaths, despite later treatment of recurrences.",
            from: ["her2-tdxd-idfs-vs-tdm1"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "her2-no-reported-os-benefit-tdxd",
            defeater: {
              id: "her2-tdxd-os-benefit-not-reported",
              statement:
                "Overall survival was immature at the first DESTINY-Breast05 analysis. The estimate was compatible with no survival difference.",
              basis: {
                quote: {
                  label: "Daiichi Sankyo / AstraZeneca DESTINY-Breast05 interim analysis press release (18 Oct 2025, p. 2)",
                  url: "https://www.daiichisankyo.com/files/news/pressrelease/pdf/202510/20251018_E2.pdf#page=2",
                  checkedOn: "2026-12-25",
                  text: "Overall survival (OS) was not mature at the time of this planned interim analysis (2.9% maturity at data cutoff) and will be assessed in future analyses (HR=0.61; 95% CI: 0.34-1.10).",
                },
              },
            },
          },
        ],
      },
      {
        id: "her2-tdm1-vs-dual-adjuvant-blockade-indirect",
        statement:
          "No randomised trial has compared T-DM1 with trastuzumab plus pertuzumab after surgery for HER2-positive residual disease; weighing KATHERINE against APHINITY assumes pertuzumab's benefit seen before residual disease was known carries into residual disease and that the trastuzumab arms of the two trials are comparable.",
        situation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["dual"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["trastuzumab-emtansine"],
        comparator: ["trastuzumab", "pertuzumab"],
        premises: [
          "her2-tdm1-effect-after-dual-blockade",
          "her2-pertuzumab-node-positive-not-residual",
          "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
        ],
        absencePremises: ["her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
        assumptions: [
          {
            id: "tdm1-trastuzumab-contrast-anchors-dual-blockade",
            kind: "effect-homogeneity",
            statement:
              "Setting T-DM1 against trastuzumab plus pertuzumab through the trastuzumab control assumes the T-DM1 effect against trastuzumab alone is the same when the comparator also includes pertuzumab.",
            from: ["her2-tdm1-effect-after-dual-blockade"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
            defeater: {
              id: "her2-tdm1-vs-dual-blockade-no-rct",
              statement:
                "No randomised trial has compared T-DM1 with trastuzumab plus pertuzumab after surgery for HER2-positive residual disease.",
              basis: { claim: "her2-no-rct-tdm1-vs-dual-adjuvant-blockade" },
            },
          },
          {
            id: "pertuzumab-effect-carries-into-residual-disease",
            kind: "effect-homogeneity",
            statement:
              "Using APHINITY's pertuzumab benefit, randomised after surgery before residual disease could be seen, to represent dual adjuvant blockade assumes the benefit is the same in people left with residual disease after neoadjuvant treatment.",
            from: ["her2-pertuzumab-node-positive-not-residual"],
            bridges: ["neoadjuvantHer2Therapy", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
          },
        ],
      },
      envelopeTranslation({
        id: "her2-tdxd-idfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "her2-tdxd-idfs-vs-tdm1",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["single", "dual"],
          residualNodes: ["ypn-positive"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: ["trastuzumab-emtansine"],
        statement:
          "Extending the DESTINY-Breast05 gain for T-DXd over T-DM1 in HER2-positive residual disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the T-DXd invasive disease-free survival ratio into ECOG 2 patients assumes interstitial lung disease risk and baseline frailty do not erase the relative benefit over T-DM1.",
        protocolExclusionStatement: "DESTINY-Breast05 required ECOG performance status 0 or 1 at screening.",
        protocolBasis: ctgov("NCT04622319", "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 at Screening."),
      }),
      envelopeTranslation({
        id: "her2-tdxd-idfs-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "her2-tdxd-idfs-vs-tdm1",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["single", "dual"],
          residualNodes: ["ypn-positive"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["trastuzumab-deruxtecan"],
        comparator: ["trastuzumab-emtansine"],
        statement:
          "Extending the DESTINY-Breast05 gain for T-DXd over T-DM1 in HER2-positive residual disease to patients with reduced left ventricular ejection fraction goes beyond a trial that required preserved function.",
        assumptionStatement:
          "Carrying the T-DXd result into patients whose left ventricular ejection fraction is below 50% assumes cardiac safety and the relative benefit over T-DM1 are unchanged when function is reduced.",
        protocolExclusionStatement:
          "DESTINY-Breast05 required a left ventricular ejection fraction of at least 50% within 28 days before randomisation.",
        protocolBasis: ctgov(
          "NCT04622319",
          "Left ventricular ejection fraction (LVEF) ≥50% within 28 days prior to randomization.",
        ),
      }),
      envelopeTranslation({
        id: "her2-tdm1-os-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "her2-tdm1-os-residual",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["single", "dual"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["trastuzumab-emtansine"],
        comparator: ["trastuzumab"],
        statement:
          "Extending the KATHERINE survival result for adjuvant T-DM1 in HER2-positive residual disease to patients with reduced left ventricular ejection fraction goes beyond a trial that required preserved function after chemotherapy.",
        assumptionStatement:
          "Carrying the T-DM1 survival ratio into patients whose left ventricular ejection fraction is below 50% after neoadjuvant treatment assumes cardiac events do not offset the relative benefit.",
        protocolExclusionStatement:
          "KATHERINE required a left ventricular ejection fraction of at least 50% after neoadjuvant chemotherapy, with no fall of more than 15 absolute points from the pre-chemotherapy value.",
        protocolBasis: ctgov(
          "NCT01772472",
          "Screening Left ventricular ejection fraction (LVEF) \\>/= 50% on echocardiogram (ECHO) or multiple-gated acquisition (MUGA) after receiving neoadjuvant chemotherapy and no decrease in LVEF by more than 15% absolute points from the pre-chemotherapy LVEF. Or, if pre-chemotherapy LVEF was not assessed, the screening LVEF must be \\>/= 55% after completion of neoadjuvant chemotherapy.",
        ),
      }),
      envelopeTranslation({
        id: "her2-tdm1-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "her2-tdm1-os-residual",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          neoadjuvantHer2Therapy: ["single", "dual"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["trastuzumab-emtansine"],
        comparator: ["trastuzumab"],
        statement:
          "Extending the KATHERINE survival result for adjuvant T-DM1 in HER2-positive residual disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the T-DM1 survival ratio into ECOG 2 patients assumes thrombocytopenia, hepatotoxicity and baseline frailty do not erase the relative benefit over trastuzumab.",
        protocolExclusionStatement: "KATHERINE required ECOG performance status 0 or 1.",
        protocolBasis: ctgov("NCT01772472", "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
      }),
    ],

    "metastatic-hrpos": [
      {
        id: "mhrpos-sg-after-tdxd-predictor-translation",
        statement:
          "The searches found no prospective validation of a genomic predictor of benefit from sacituzumab govitecan after T-DXd in ER-positive, HER2-low disease; carrying the TROPiCS-02 survival result to that setting assumes its unselected population benefit holds after T-DXd and without a predictor.",
        situation: {
          ...MHRPOS_LATER,
          her2LowStatus: ["her2-low"],
        },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["sacituzumab-govitecan"],
        premises: ["mhrpos-sg-os", "mhrpos-no-sg-predictor"],
        absencePremises: ["mhrpos-no-sg-predictor"],
        assumptions: [
          {
            id: "sg-benefit-holds-after-tdxd-without-predictor",
            kind: "effect-homogeneity",
            statement:
              "Applying the TROPiCS-02 survival ratio to HER2-low disease after T-DXd assumes the unselected benefit is not concentrated in a genomic subgroup that this patient may lack.",
            from: ["mhrpos-sg-os"],
            bridges: ["her2LowStatus"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
            untestedPer: "mhrpos-no-sg-predictor",
            defeater: {
              id: "mhrpos-sg-after-tdxd-no-predictor",
              statement:
                "The searches found no prospective validation of a genomic predictor of benefit from sacituzumab govitecan after T-DXd in ER-positive, HER2-low disease.",
              basis: { claim: "mhrpos-no-sg-predictor" },
            },
          },
        ],
      },
      // ---- Competing-option indirect comparisons ---------------------------------------------------------
      {
        id: "mhrpos-abemaciclib-vs-palbociclib-first-line-indirect",
        statement:
          "No head-to-head randomised comparison of first-line abemaciclib and palbociclib with an aromatase inhibitor is recorded; weighing MONARCH 3 against PALOMA-2 on progression-free survival assumes the two placebo-controlled aromatase inhibitor contrasts are exchangeable across trial populations.",
        situation: { ...MHRPOS_FIRST },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["abemaciclib"],
        comparator: ["palbociclib"],
        premises: ["mhrpos-abemaciclib-pfs", "mhrpos-palbociclib-pfs"],
        assumptions: [
          {
            id: "abemaciclib-contrast-anchors-indirect",
            kind: "effect-homogeneity",
            statement:
              "Comparing MONARCH 3 with PALOMA-2 through the shared aromatase inhibitor backbone assumes the control arms performed alike in the two populations.",
            from: ["mhrpos-abemaciclib-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "palbociclib-contrast-anchors-indirect",
            kind: "effect-homogeneity",
            statement:
              "Using PALOMA-2 as the comparator for abemaciclib assumes baseline prognosis, endocrine partner drug and follow-up do not distort the indirect contrast.",
            from: ["mhrpos-palbociclib-pfs"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "mhrpos-elacestrant-vs-postmonarch-indirect",
        statement:
          "No randomised trial compares elacestrant with abemaciclib plus fulvestrant after CDK4/6 inhibition in ESR1-mutated disease; weighing EMERALD against postMONARCH assumes their endocrine control arms are comparable and that postMONARCH's effect holds in ESR1-mutated cancers.",
        situation: { ...MHRPOS_LATER, esr1Mutation: ["mutated"] },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["elacestrant"],
        comparator: ["abemaciclib", "fulvestrant"],
        premises: ["mhrpos-elacestrant-pfs", "mhrpos-switch-pfs"],
        assumptions: [
          {
            id: "emerald-endocrine-control-anchors-indirect",
            kind: "effect-homogeneity",
            statement:
              "Setting elacestrant against abemaciclib plus fulvestrant through their endocrine control arms assumes the EMERALD standard endocrine arm performs like fulvestrant alone in postMONARCH.",
            from: ["mhrpos-elacestrant-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "postmonarch-effect-holds-in-esr1-mutated",
            kind: "effect-homogeneity",
            statement:
              "Using postMONARCH as the comparator in ESR1-mutated cancers assumes abemaciclib's benefit over fulvestrant is the same whether or not an ESR1 mutation is present.",
            from: ["mhrpos-switch-pfs"],
            bridges: ["esr1Mutation", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "mhrpos-capivasertib-vs-postmonarch-indirect",
        statement:
          "No randomised trial compares capivasertib plus fulvestrant with abemaciclib plus fulvestrant in pathway-altered disease; weighing CAPItello-291 against postMONARCH through their shared fulvestrant control assumes the controls are comparable and that postMONARCH's effect is the same with or without pathway alterations.",
        situation: {
          ...MHRPOS_LATER,
          pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["abemaciclib", "fulvestrant"],
        premises: ["mhrpos-capivasertib-pfs", "mhrpos-switch-pfs"],
        assumptions: [
          {
            id: "capitello-fulvestrant-anchor-indirect",
            kind: "effect-homogeneity",
            statement:
              "Comparing CAPItello-291 with postMONARCH through fulvestrant assumes fulvestrant performed alike in the two control arms despite different prior therapy.",
            from: ["mhrpos-capivasertib-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "postmonarch-effect-holds-with-pathway-alteration",
            kind: "effect-homogeneity",
            statement:
              "Using postMONARCH as the comparator in pathway-altered cancers assumes abemaciclib's benefit over fulvestrant does not depend on PIK3CA, AKT1 or PTEN status.",
            from: ["mhrpos-switch-pfs"],
            bridges: ["pi3kAktPten", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "mhrpos-sg-vs-tdxd-later-line-indirect",
        statement:
          "No randomised trial compares sacituzumab govitecan with trastuzumab deruxtecan in HER2-low, hormone receptor-positive disease; weighing TROPiCS-02 against DESTINY-Breast06 through their chemotherapy control arms assumes the chemotherapy comparators and prior treatment lines are comparable.",
        situation: { ...MHRPOS_LATER, her2LowStatus: ["her2-low"] },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["sacituzumab-govitecan"],
        comparator: ["trastuzumab-deruxtecan"],
        premises: ["mhrpos-sg-pfs", "mhrpos-tdxd-low-before-chemo"],
        assumptions: [
          {
            id: "sg-contrast-chemotherapy-anchor-indirect",
            kind: "effect-homogeneity",
            statement:
              "Setting TROPiCS-02 against DESTINY-Breast06 assumes chemotherapy control arms chosen from different treatment lines perform alike.",
            from: ["mhrpos-sg-pfs"],
            bridges: ["her2LowStatus", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "tdxd-contrast-chemotherapy-anchor-indirect",
            kind: "effect-homogeneity",
            statement:
              "Using DESTINY-Breast06 as the comparator for sacituzumab govitecan assumes its before-chemotherapy population resembles the heavily pretreated TROPiCS-02 population.",
            from: ["mhrpos-tdxd-low-before-chemo"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      {
        id: "mhrpos-alpelisib-vs-capivasertib-indirect",
        statement:
          "No randomised trial compares alpelisib with capivasertib, each added to fulvestrant, in PIK3CA-mutated disease; weighing SOLAR-1 against CAPItello-291 through their fulvestrant control arms assumes the controls are comparable and capivasertib's benefit holds in PIK3CA-mutated cancers alone.",
        situation: { ...MHRPOS_LATER, pi3kAktPten: ["pik3ca-mutated"] },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["alpelisib", "fulvestrant"],
        comparator: ["capivasertib", "fulvestrant"],
        premises: ["mhrpos-alpelisib-pfs", "mhrpos-capivasertib-pfs"],
        assumptions: [
          {
            id: "solar-fulvestrant-anchor-indirect",
            kind: "effect-homogeneity",
            statement:
              "Comparing SOLAR-1 with CAPItello-291 through fulvestrant assumes fulvestrant performed alike in the two control arms.",
            from: ["mhrpos-alpelisib-pfs"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
          {
            id: "capitello-effect-holds-in-pik3ca-mutated",
            kind: "effect-homogeneity",
            statement:
              "Using CAPItello-291 as the comparator in PIK3CA-mutated cancers assumes capivasertib's benefit is not driven by AKT1 or PTEN alterations.",
            from: ["mhrpos-capivasertib-pfs"],
            bridges: ["pi3kAktPten", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
      // ---- Enrolment-envelope translations ---------------------------------------------------------------
      envelopeTranslation({
        id: "mhrpos-ribociclib-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mhrpos-ribociclib-os",
        premiseSituation: { ...MHRPOS_FIRST },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["ribociclib"],
        statement:
          "Extending the MONALEESA-2 survival gain for first-line ribociclib with letrozole to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the ribociclib survival ratio into ECOG 2 patients assumes neutropenia, QT prolongation and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement: "MONALEESA-2 required ECOG performance status 0 or 1.",
        protocolBasis: ctgov(
          "NCT01958021",
          "The patient had an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1.",
        ),
      }),
      envelopeTranslation({
        id: "mhrpos-ribociclib-os-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "mhrpos-ribociclib-os",
        premiseSituation: { ...MHRPOS_FIRST },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["ribociclib"],
        statement:
          "Extending the MONALEESA-2 survival gain for first-line ribociclib with letrozole to patients with reduced left ventricular ejection fraction goes beyond a trial that excluded such patients.",
        assumptionStatement:
          "Carrying the ribociclib survival ratio into patients whose left ventricular ejection fraction is below 50% assumes cardiac risk, including QT effects, does not offset the relative benefit.",
        protocolExclusionStatement:
          "MONALEESA-2 excluded patients with a left ventricular ejection fraction below 50% on MUGA scan or echocardiogram.",
        protocolBasis: ctgov(
          "NCT01958021",
          "The patient had a Left Ventricular Ejection Fraction (LVEF) < 50% as determined by Multiple Gated acquisition (MUGA) scan or echocardiogram (ECHO).",
        ),
      }),
      envelopeTranslation({
        id: "mhrpos-abemaciclib-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mhrpos-abemaciclib-pfs",
        premiseSituation: { ...MHRPOS_FIRST },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["abemaciclib"],
        statement:
          "Extending the MONARCH 3 progression-free survival gain for first-line abemaciclib with an aromatase inhibitor to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the abemaciclib progression-free survival ratio into ECOG 2 patients assumes diarrhoea, dose reductions and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement: "MONARCH 3 required a performance status of 1 or less on the ECOG scale.",
        protocolBasis: ctgov("NCT02246621", "Have a performance status ≤1 on the Eastern Cooperative Oncology Group (ECOG) scale"),
      }),
      envelopeTranslation({
        id: "mhrpos-abemaciclib-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mhrpos-abemaciclib-pfs",
        premiseSituation: { ...MHRPOS_FIRST },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["abemaciclib"],
        statement:
          "Extending the MONARCH 3 progression-free survival gain for first-line abemaciclib with an aromatase inhibitor to patients with active brain metastases goes beyond a trial that excluded central nervous system disease.",
        assumptionStatement:
          "Carrying the abemaciclib result into active brain metastases assumes the benefit seen without central nervous system disease applies to intracranial disease, which was not measured.",
        protocolExclusionStatement:
          "MONARCH 3 excluded patients with clinical evidence or a history of central nervous system metastasis.",
        protocolBasis: ctgov(
          "NCT02246621",
          "Have clinical evidence or a history of central nervous system (CNS) metastasis",
        ),
      }),
      envelopeTranslation({
        id: "mhrpos-capivasertib-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mhrpos-capivasertib-pfs",
        premiseSituation: {
          ...MHRPOS_LATER,
          pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["fulvestrant"],
        statement:
          "Extending the CAPItello-291 progression-free survival gain for capivasertib plus fulvestrant in pathway-altered disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the capivasertib progression-free survival ratio into ECOG 2 patients assumes hyperglycaemia, rash, diarrhoea and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement: "CAPItello-291 listed ECOG or WHO performance status 0 to 1.",
        protocolBasis: ctgov("NCT04305496", "ECOG/WHO PS: 0-1"),
      }),
      envelopeTranslation({
        id: "mhrpos-capivasertib-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mhrpos-capivasertib-pfs",
        premiseSituation: {
          ...MHRPOS_LATER,
          pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"],
        },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["capivasertib", "fulvestrant"],
        comparator: ["fulvestrant"],
        statement:
          "Extending the CAPItello-291 progression-free survival gain for capivasertib plus fulvestrant in pathway-altered disease to patients with active brain metastases goes beyond a trial that admitted only treated, stable and asymptomatic disease.",
        assumptionStatement:
          "Carrying the capivasertib result into active, untreated or progressing brain metastases assumes the benefit seen in treated, stable disease also applies when intracranial disease is active.",
        protocolExclusionStatement:
          "CAPItello-291 excluded spinal cord compression or brain metastases unless asymptomatic, treated and stable, and not requiring steroids, for four weeks before study treatment.",
        protocolBasis: ctgov(
          "NCT04305496",
          "Spinal cord compression or brain metastases unless asymptomatic, treated and stable and not requiring steroids up to 4 weeks before study treatment initiation",
        ),
      }),
      envelopeTranslation({
        id: "mhrpos-switch-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mhrpos-switch-pfs",
        premiseSituation: { ...MHRPOS_LATER },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["abemaciclib", "fulvestrant"],
        comparator: ["fulvestrant"],
        statement:
          "Extending the postMONARCH progression-free survival gain for abemaciclib plus fulvestrant after CDK4/6 inhibition to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the abemaciclib progression-free survival ratio into ECOG 2 patients assumes diarrhoea and baseline frailty do not erase the relative benefit after prior CDK4/6 inhibition.",
        protocolExclusionStatement: "postMONARCH required a performance status of 0 or 1 on the ECOG scale.",
        protocolBasis: ctgov(
          "NCT05169567",
          "Have a performance status of 0 or 1 on the Eastern Cooperative Oncology Group scale (Oken et al. 1982)",
        ),
      }),
      envelopeTranslation({
        id: "mhrpos-sg-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "mhrpos-sg-pfs",
        premiseSituation: { ...MHRPOS_LATER },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["sacituzumab-govitecan"],
        statement:
          "Extending the TROPiCS-02 progression-free survival gain for sacituzumab govitecan in heavily pretreated endocrine-resistant disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the sacituzumab govitecan progression-free survival ratio into ECOG 2 patients assumes neutropenia, diarrhoea and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement:
          "TROPiCS-02 required patients to have an Eastern Cooperative Oncology Group performance status of 0 or 1.",
        protocolBasis: {
          quote: {
            label: "TROPiCS-02, overall survival report, Methods",
            url: "https://www.thelancet.com/article/S014067362301245X/pdf",
            text: "Other eligibility criteria required patients to be 18 years or older, have an Eastern Cooperative Oncology Group performance status of 0 or 1, and to have at least one measurable target lesion per Response Evaluation Criteria in Solid Tumours (RECIST version 1.1).",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "mhrpos-sg-os-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mhrpos-sg-os",
        premiseSituation: { ...MHRPOS_LATER },
        outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        intervention: ["sacituzumab-govitecan"],
        statement:
          "Extending the TROPiCS-02 survival gain for sacituzumab govitecan in heavily pretreated endocrine-resistant disease to patients with active brain metastases goes beyond a trial that excluded known active central nervous system disease.",
        assumptionStatement:
          "Carrying the sacituzumab govitecan survival ratio into active brain metastases assumes the benefit seen in patients without active central nervous system disease applies to intracranial disease.",
        protocolExclusionStatement:
          "The TROPiCS-02 protocol excluded patients with known active central nervous system metastases and carcinomatous meningitis.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03901339, protocol, page 9",
            url: "https://cdn.clinicaltrials.gov/large-docs/39/NCT03901339/Prot_000.pdf#page=9",
            text: "Has known active central nervous system metastases and/or carcinomatous meningitis.",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "mhrpos-tdxd-low-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mhrpos-tdxd-low-before-chemo",
        premiseSituation: { ...MHRPOS_LATER, her2LowStatus: ["her2-low"] },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["trastuzumab-deruxtecan"],
        statement:
          "Extending the DESTINY-Breast06 progression-free survival gain for T-DXd in HER2-low, hormone receptor-positive disease to patients with clinically active brain metastases goes beyond a trial that excluded them.",
        assumptionStatement:
          "Carrying the T-DXd progression-free survival ratio into clinically active brain metastases assumes the benefit seen without active central nervous system disease applies to intracranial disease.",
        protocolExclusionStatement:
          "DESTINY-Breast06 excluded patients with spinal cord compression or clinically active central nervous system metastases, defined as untreated, symptomatic or needing corticosteroids or anticonvulsants.",
        protocolBasis: {
          quote: {
            label: "DESTINY-Breast06, patient-reported outcomes, Table 1",
            url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12167881/",
            text: "Patients with clinically active CNS metastases (untreated, or symptomatic, or requiring therapy with corticosteroids or anticonvulsants to control associated symptoms) were excluded.",
            checkedOn: CHECKED,
          },
        },
      }),
      envelopeTranslation({
        id: "mhrpos-alpelisib-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "mhrpos-alpelisib-pfs",
        premiseSituation: { ...MHRPOS_LATER, pi3kAktPten: ["pik3ca-mutated"] },
        outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        intervention: ["alpelisib", "fulvestrant"],
        comparator: ["fulvestrant"],
        statement:
          "Extending the SOLAR-1 progression-free survival gain for alpelisib plus fulvestrant in PIK3CA-mutated disease to patients with active brain metastases goes beyond a trial that admitted only stable central nervous system disease off steroids.",
        assumptionStatement:
          "Carrying the alpelisib result into active, untreated or progressing brain metastases assumes the benefit seen in stable, untreated-by-steroid disease also applies when intracranial disease is active.",
        protocolExclusionStatement:
          "SOLAR-1 excluded central nervous system involvement unless it had been stable at screening, at least four weeks after prior therapy, with no steroids or enzyme-inducing antiepileptics for brain metastases.",
        protocolBasis: ctgov(
          "NCT02437318",
          "The patient had CNS involvement unless he/she was at least 4 weeks from prior therapy completion to starting the study treatment and had a stable CNS tumor at the time of screening and was not receiving steroids and/or enzyme-inducing antiepileptic medications for brain metastases.",
        ),
      }),
    ],

    "breast-surgery": [
      {
        id: "bsurg-debra-endocrine-alone-translation",
        statement:
          "The searches found no DEBRA primary result on whether endocrine therapy alone after lumpectomy preserves same-breast control in a genomically selected population; reading the average recurrence reduction from irradiation after conservation as evidence for or against omitting it assumes the relative benefit does not differ in that low-risk group.",
        situation: {
          cancer: "breast-cancer",
          breastProcedure: ["conservation"],
        },
        outcome: { endpoint: "local-recurrence" },
        regimen: "Endocrine therapy alone without breast irradiation after lumpectomy in genomically selected disease",
        premises: ["bsurg-rt-recurrence", "bsurg-debra-pending"],
        absencePremises: ["bsurg-debra-pending"],
        assumptions: [
          {
            id: "irradiation-benefit-in-genomically-low-risk",
            kind: "effect-attenuation",
            statement:
              "Carrying the EBCTCG recurrence reduction from irradiation to women selected by a genomic assay assumes the benefit is the same in relative terms or only modestly smaller, so any absolute gain depends on their lower baseline risk.",
            from: ["bsurg-rt-recurrence"],
            bridges: ["endpoint", "regimen"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "bsurg-debra-pending",
            defeater: {
              id: "bsurg-debra-no-primary-result",
              statement:
                "The searches found no DEBRA primary result for endocrine therapy alone after lumpectomy in its genomically selected population.",
              basis: { claim: "bsurg-debra-pending" },
            },
          },
        ],
      },
      {
        id: "bsurg-tailor-rt-omission-translation",
        statement:
          "The searches found no TAILOR RT result for omitting chest-wall and regional irradiation after mastectomy in biomarker-selected disease; reading SUPREMO's intermediate-risk finding on chest-wall recurrence as a guide to omission assumes the relative benefit of irradiation is similar in biomarker-selected disease.",
        situation: {
          cancer: "breast-cancer",
          breastProcedure: ["mastectomy"],
        },
        outcome: { endpoint: "local-recurrence" },
        regimen: "Omitting chest-wall and regional irradiation after mastectomy in biomarker-selected disease",
        premises: ["axrt-supremo-local", "bsurg-tailor-pending"],
        absencePremises: ["bsurg-tailor-pending"],
        assumptions: [
          {
            id: "supremo-benefit-carries-to-biomarker-selected",
            kind: "effect-attenuation",
            statement:
              "Carrying the SUPREMO chest-wall recurrence reduction to biomarker-selected disease assumes the benefit of irradiation is the same in relative terms or only modestly smaller.",
            from: ["axrt-supremo-local"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            untestedPer: "bsurg-tailor-pending",
            defeater: {
              id: "bsurg-tailor-no-result",
              statement:
                "The searches found no TAILOR RT result for omitting chest-wall and regional irradiation after mastectomy in biomarker-selected disease.",
              basis: { claim: "bsurg-tailor-pending" },
            },
          },
        ],
      },
    ],

    "breast-axilla-nodal-rt": [
      {
        id: "axrt-residual-nodes-rt-instead-of-dissection-translation",
        statement:
          "The searches found no primary randomised outcome from Alliance A011202 or TAXIS showing that axillary irradiation can replace completion dissection for residual nodal metastases after chemotherapy; reading AMAROS, which randomised after upfront surgery, as support assumes its axillary control carries to disease that has already had chemotherapy.",
        situation: {
          cancer: "breast-cancer",
          phase: ["post-neoadjuvant"],
          postNeoadjuvantPathNodes: ["ypN-micro", "ypN-macro"],
        },
        outcome: { endpoint: "time-to-recurrence" },
        regimen: "Axillary irradiation in place of completion axillary dissection",
        premises: ["bsurg-axillary-control", "axrt-residual-pending"],
        absencePremises: ["axrt-residual-pending"],
        assumptions: [
          {
            id: "amaros-control-carries-after-chemotherapy",
            kind: "effect-homogeneity",
            statement:
              "Carrying AMAROS axillary control to residual nodal metastases after chemotherapy assumes irradiation controls the axilla equally well when nodal disease persists after systemic therapy.",
            from: ["bsurg-axillary-control"],
            bridges: ["phase", "postNeoadjuvantPathNodes", "regimen"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            untestedPer: "axrt-residual-pending",
            defeater: {
              id: "axrt-residual-no-primary-outcome",
              statement:
                "The searches found no primary randomised outcome from Alliance A011202 or TAXIS on axillary irradiation replacing completion dissection for residual nodal metastases.",
              basis: { claim: "axrt-residual-pending" },
            },
          },
        ],
      },
      {
        id: "axrt-omit-dissection-and-rt-after-response-translation",
        statement:
          "The searches found no primary ATNEC outcome showing that both dissection and axillary radiotherapy can be omitted after negative sentinel staging; reading targeted axillary dissection accuracy and B-51 nodal irradiation results as support assumes accurate staging and a null irradiation effect together imply safe omission.",
        situation: {
          cancer: "breast-cancer",
          phase: ["post-neoadjuvant"],
          postNeoadjuvantClinicalNodes: ["ycN0"],
          postNeoadjuvantPathNodes: ["ypN0"],
          axillaryStagingMethod: ["slnb-3plus-dual-tracer", "targeted-axillary-dissection"],
        },
        outcome: { endpoint: "invasive-breast-cancer-recurrence-free-interval" },
        regimen: "Omitting both axillary dissection and axillary radiotherapy after negative sentinel staging",
        premises: ["axrt-tad", "axrt-b51", "axrt-response-pending"],
        absencePremises: ["axrt-response-pending"],
        assumptions: [
          {
            id: "accurate-staging-stands-for-safe-omission",
            kind: "endpoint-equivalence",
            statement:
              "Using the low false-negative rate of targeted axillary dissection as evidence of safe omission assumes accurate staging translates into an equally low axillary recurrence without further treatment.",
            from: ["axrt-tad"],
            bridges: ["postNeoadjuvantPathNodes", "postNeoadjuvantClinicalNodes", "endpoint", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "axrt-response-pending",
            defeater: {
              id: "axrt-response-no-primary-atnec-outcome",
              statement:
                "The searches found no primary ATNEC outcome establishing that both dissection and axillary radiotherapy can be omitted after negative sentinel staging.",
              basis: { claim: "axrt-response-pending" },
            },
          },
          {
            id: "b51-null-irradiation-effect-with-no-dissection",
            kind: "effect-homogeneity",
            statement:
              "Using the B-51 finding of no significant gain from nodal irradiation after nodal response to support omitting both treatments assumes the finding holds when dissection is also omitted.",
            from: ["axrt-b51"],
            bridges: ["postNeoadjuvantPathNodes", "postNeoadjuvantClinicalNodes", "axillaryStagingMethod", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "axrt-response-pending",
          },
        ],
      },
    ],

    "breast-radiotherapy": [
      {
        id: "brt-europa-recurrence-translation",
        statement:
          "No tumour recurrence result has been reported from EUROPA, which randomised older people to radiotherapy alone or endocrine therapy alone; reading CALGB 9343 and PRIME II, which added radiotherapy to endocrine therapy, as a guide to recurrence with radiotherapy alone assumes radiotherapy gives the same local control without endocrine therapy.",
        situation: {
          cancer: "breast-cancer",
          breastProcedure: ["conservation"],
          hormoneReceptor: ["positive"],
          ageBand: ["70-or-older"],
        },
        outcome: { endpoint: "locoregional-recurrence-free" },
        regimen: "Breast irradiation alone versus endocrine therapy alone",
        premises: ["brt-calgb", "brt-prime-local", "brt-no-europa-recurrence-result"],
        absencePremises: ["brt-no-europa-recurrence-result"],
        assumptions: [
          {
            id: "calgb-addon-effect-stands-for-radiotherapy-alone",
            kind: "exposure-equivalence",
            statement:
              "Carrying the CALGB 9343 local control benefit of adding radiation to tamoxifen to radiotherapy alone assumes radiotherapy controls local recurrence equally well without endocrine therapy.",
            from: ["brt-calgb"],
            bridges: ["regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "brt-no-europa-recurrence-result",
            defeater: {
              id: "brt-europa-no-recurrence-result",
              statement:
                "No tumour recurrence result has been reported from EUROPA; its published interim result concerns quality of life.",
              basis: { claim: "brt-no-europa-recurrence-result" },
            },
          },
          {
            id: "prime-addon-effect-stands-for-radiotherapy-alone",
            kind: "exposure-equivalence",
            statement:
              "Carrying the PRIME II local recurrence difference to adults aged 70 or older receiving radiotherapy alone assumes the benefit seen in women aged 65 or older is the same in the older group and without endocrine therapy.",
            from: ["brt-prime-local"],
            bridges: ["ageBand", "endpoint", "regimen"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "brt-no-europa-recurrence-result",
          },
        ],
      },
      envelopeTranslation({
        id: "brt-boost-20y-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "brt-boost-20y",
        premiseSituation: {
          cancer: "breast-cancer",
          phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
          clinicalStage: ["I", "II"],
          breastProcedure: ["conservation"],
          breastRtField: ["whole-breast"],
          breastRtSchedule: ["conventional-25f"],
        },
        outcome: { endpoint: "ipsilateral-breast-tumour-recurrence" },
        regimen: "16 Gy boost versus no boost",
        statement:
          "Extending the EORTC boost trial's reduction in recurrence in the treated breast to older adults goes beyond a trial that stopped enrolment at an upper age limit.",
        assumptionStatement:
          "Carrying the boost's relative reduction in local recurrence into adults older than 70 assumes the benefit is unchanged at lower baseline recurrence risk, where late fibrosis and competing mortality weigh more.",
        protocolExclusionStatement: "The EORTC 22881 boost trial's maximum age field was 70 years.",
        protocolBasis: ctgov("NCT02295033", "70 Years", "maximum age field"),
      }),
    ],

    "hr-positive-cdk46": [
      envelopeTranslation({
        id: "hrpos-abemaciclib-idfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hrpos-abemaciclib-idfs-node-positive",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
          axillaryNodes: ["1-3", "4-or-more"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["abemaciclib"],
        statement:
          "Extending the monarchE gain for adjuvant abemaciclib in node-positive, high-risk disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 1 or lower.",
        assumptionStatement:
          "Carrying the abemaciclib invasive disease-free survival ratio into ECOG 2 patients assumes diarrhoea, venous thromboembolism risk and baseline frailty do not erase the relative benefit over two years of treatment.",
        protocolExclusionStatement: "monarchE required an ECOG performance status of 1 or less.",
        protocolBasis: ctgov("NCT03155997", "The participant has a Eastern Cooperative Oncology Group (ECOG) performance status ≤1."),
      }),
      envelopeTranslation({
        id: "hrpos-abemaciclib-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hrpos-abemaciclib-os-node-positive",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
          axillaryNodes: ["1-3", "4-or-more"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["abemaciclib"],
        statement:
          "Extending the monarchE survival result for adjuvant abemaciclib in node-positive, high-risk disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 1 or lower.",
        assumptionStatement:
          "Carrying the abemaciclib survival ratio into ECOG 2 patients assumes treatment discontinuation and baseline frailty do not erase the relative benefit.",
        protocolExclusionStatement: "monarchE required an ECOG performance status of 1 or less.",
        protocolBasis: ctgov("NCT03155997", "The participant has a Eastern Cooperative Oncology Group (ECOG) performance status ≤1."),
      }),
      envelopeTranslation({
        id: "hrpos-ribociclib-idfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "hrpos-ribociclib-idfs-stage-ii-iii",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["ribociclib"],
        statement:
          "Extending the NATALEE gain for adjuvant ribociclib in stage II or III disease to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying the ribociclib invasive disease-free survival ratio into ECOG 2 patients assumes neutropenia, liver toxicity and baseline frailty do not erase the relative benefit over three years of treatment.",
        protocolExclusionStatement: "NATALEE required an ECOG performance status of 0 or 1.",
        protocolBasis: ctgov(
          "NCT03701334",
          "Patient has an Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1.",
        ),
      }),
      envelopeTranslation({
        id: "hrpos-ribociclib-idfs-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "hrpos-ribociclib-idfs-stage-ii-iii",
        premiseSituation: {
          cancer: "breast-cancer",
          receptorStatus: ["hr-positive-her2-negative"],
          clinicalStage: ["II", "III"],
          phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
        },
        outcome: { endpoint: "invasive-disease-free-survival" },
        intervention: ["ribociclib"],
        statement:
          "Extending the NATALEE gain for adjuvant ribociclib in stage II or III disease to patients with reduced left ventricular ejection fraction goes beyond a trial that excluded them.",
        assumptionStatement:
          "Carrying the ribociclib result into patients whose left ventricular ejection fraction is below 50% assumes cardiac risk, including QT prolongation, does not offset the relative benefit.",
        protocolExclusionStatement:
          "NATALEE excluded patients with a left ventricular ejection fraction below 50% on MUGA scan or echocardiogram.",
        protocolBasis: ctgov(
          "NCT03701334",
          "Left Ventricular Ejection Fraction (LVEF) \\< 50% as determined by Multiple Gated acquisition (MUGA) scan or echocardiogram (ECHO) (testing not mandatory)",
        ),
      }),
    ],
  },
});
