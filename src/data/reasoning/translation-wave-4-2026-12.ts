import { defineTranslationWave, envelopeTranslation } from "@/lib/reasoning/translation-wave";

/**
 * Translation Wave 4 (December 2026):
 * Completes 100% slice coverage (72/72 reasoning slices) by adding typed enrolment-envelope,
 * surrogate-endpoint, and cross-trial translation claims across the final twelve zero-translation
 * slices:
 *   - penile-cancer (2 claims)
 *   - nmibc-treatment (2 claims)
 *   - pcnsl-treatment (2 claims)
 *   - t-cell-lymphoma (2 claims)
 *   - thymic-tumours (2 claims)
 *   - neuroblastoma-treatment (2 claims)
 *   - vulvar-cancer (2 claims)
 *   - cup-treatment (2 claims)
 *   - gtn-treatment (2 claims)
 *   - waldenstrom-treatment (2 claims)
 *   - idh-mutant-glioma (2 claims)
 *   - nsclc-early-local (2 claims)
 */
export const translationWave4 = defineTranslationWave({
  wave: "translation-wave-4-2026-12",
  slices: {
    "penile-cancer": [
      envelopeTranslation({
        id: "pscc-hercules-os-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "pscc-hercules-os",
        premiseSituation: {
          cancer: "penile",
          penileHistology: ["squamous"],
          penileSetting: ["unresectable", "metastatic"],
          penilePrior: ["none"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["pembrolizumab", "fluorouracil"],
        statement:
          "Extending HERCULES survival outcomes for first-line pembrolizumab plus platinum-fluorouracil chemotherapy in advanced penile squamous cell carcinoma to patients with ECOG 2 performance status goes beyond a trial restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying HERCULES survival expectations into ECOG 2 patients assumes chemoimmunotherapy tolerability and baseline frailty do not substantially shorten survival.",
        protocolExclusionStatement:
          "HERCULES restricted enrolment to ECOG performance status 0 or 1 within seven days prior to enrolment.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT04224740, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT04224740",
            text: "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1. Evaluation of ECOG is to be performed within 7 days prior to the date of enrollment.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "pscc-hercules-vs-pf-1l-indirect",
        statement:
          "Weighing first-line pembrolizumab plus platinum-fluorouracil from single-arm HERCULES against historical cisplatin-fluorouracil response data in metastatic penile squamous cell carcinoma requires unanchored cross-trial transport and response-to-PFS surrogacy.",
        situation: {
          cancer: "penile",
          penileHistology: ["squamous"],
          penileSetting: ["metastatic"],
          penilePrior: ["none"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["pembrolizumab", "fluorouracil"],
        comparator: ["cisplatin", "fluorouracil"],
        premises: ["pscc-hercules-pfs", "pscc-pf-response"],
        assumptions: [
          {
            id: "hercules-unresectable-to-metastatic-bridge",
            kind: "effect-homogeneity",
            statement:
              "Applying HERCULES progression-free survival across unresectable and metastatic cohorts specifically to metastatic disease assumes comparable disease control in distant metastatic presentations.",
            from: ["pscc-hercules-pfs"],
            bridges: ["penileSetting"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "pscc-hercules-single-arm-design",
              statement:
                "HERCULES is a single-arm trial pooling unresectable locally advanced and metastatic penile cancer without a randomised chemotherapy control arm.",
              basis: { claim: "pscc-hercules-pfs" },
            },
          },
          {
            id: "pf-response-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Using historical cisplatin-fluorouracil objective response rates as a benchmark for progression-free survival assumes tumour shrinkage translates into comparable progression control across eras.",
            from: ["pscc-pf-response"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],

    "nmibc-treatment": [
      envelopeTranslation({
        id: "nmibc-immediate-gemcitabine-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "nmibc-immediate",
        premiseSituation: {
          cancer: "non-muscle-invasive-bladder-cancer",
        },
        outcome: { endpoint: "time-to-recurrence" },
        intervention: ["gemcitabine"],
        statement:
          "Extending SWOG S0337's recurrence reduction for immediate post-resection intravesical gemcitabine to patients with ECOG 2 performance status goes beyond a protocol restricted to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying SWOG S0337's relative recurrence reduction into ECOG 2 patients assumes bladder-instillation tolerability and competing mortality do not alter the local recurrence effect.",
        protocolExclusionStatement:
          "SWOG S0337 restricted enrolment to Zubrod performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00445601, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00445601",
            text: "Zubrod performance status 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "nmibc-potomac-vs-crest-bcg-naive-indirect",
        statement:
          "Comparing durvalumab plus BCG from POTOMAC against sasanlimab plus BCG from CREST in BCG-naive high-risk non-muscle-invasive bladder cancer through their BCG controls requires cross-trial exchangeability and bridging event-free onto disease-free survival definitions.",
        situation: {
          cancer: "non-muscle-invasive-bladder-cancer",
          nmibcRisk: ["high"],
          nmibcBcgStatus: ["naive"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: ["durvalumab", "bcg-intravesical"],
        comparator: ["sasanlimab", "bcg-intravesical"],
        premises: ["nmibc-potomac", "nmibc-crest"],
        assumptions: [
          {
            id: "potomac-bcg-anchor",
            kind: "effect-homogeneity",
            statement:
              "Carrying POTOMAC's disease-free survival effect against BCG into an indirect comparison with sasanlimab plus BCG assumes BCG maintenance schedules and cystoscopic surveillance match across trials.",
            from: ["nmibc-potomac"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "nmibc-potomac-vs-crest-indirect-basis",
              statement:
                "POTOMAC compared durvalumab plus BCG against BCG alone rather than directly against sasanlimab plus BCG.",
              basis: { claim: "nmibc-potomac" },
            },
          },
          {
            id: "crest-efs-to-dfs-endpoint-bridge",
            kind: "endpoint-equivalence",
            statement:
              "Comparing CREST's event-free survival contrast against POTOMAC's disease-free survival contrast assumes differing composite recurrence and persistence definitions behave consistently.",
            from: ["nmibc-crest"],
            bridges: ["endpoint", "intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],

    "pcnsl-treatment": [
      envelopeTranslation({
        id: "pcnsl-ielsg43-pfs-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "pcnsl-ielsg43-pfs",
        premiseSituation: {
          cancer: "primary-cns-lymphoma",
          pcnslSetting: ["consolidation"],
          pcnslAge: ["18-59", "60", "61-64", "65", "66-70"],
          pcnslFitness: ["transplant-fit"],
          pcnslInduction: ["matrix"],
          pcnslResponse: ["partial-or-complete"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "carmustine",
          "thiotepa",
          { kind: "procedure", id: "autologous-stem-cell-transplant" },
        ],
        comparator: ["rituximab", "dexamethasone", "etoposide", "ifosfamide", "carboplatin"],
        statement:
          "Extending IELSG43's consolidation advantage for myeloablative autologous stem cell transplant over R-DeVIC in primary CNS lymphoma to older adults above the protocol ceiling assumes transplant-related mortality does not offset disease control.",
        assumptionStatement:
          "Carrying IELSG43's progression-free survival advantage into adults aged 70 or older assumes conditioning toxicity and neurocognitive recovery remain acceptable above the protocol's age cap of 70 years.",
        protocolExclusionStatement:
          "IELSG43 capped eligibility at 70 years (and required ECOG 2 or better between ages 66 and 70).",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02531841, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02531841",
            text: "Age 18-65 years irrespective of ECOG or 66-70 years (with ECOG Performance Status ≤2)",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "pcnsl-ielsg43-pfs-renal-envelope",
        criterion: "renal",
        premiseClaimId: "pcnsl-ielsg43-pfs",
        premiseSituation: {
          cancer: "primary-cns-lymphoma",
          pcnslSetting: ["consolidation"],
          pcnslAge: ["18-59", "60", "61-64", "65", "66-70"],
          pcnslFitness: ["transplant-fit"],
          pcnslInduction: ["matrix"],
          pcnslResponse: ["partial-or-complete"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [
          "carmustine",
          "thiotepa",
          { kind: "procedure", id: "autologous-stem-cell-transplant" },
        ],
        comparator: ["rituximab", "dexamethasone", "etoposide", "ifosfamide", "carboplatin"],
        statement:
          "Applying IELSG43's consolidation transplant benefit in primary CNS lymphoma to patients with moderate renal impairment extends outside a protocol requiring preserved creatinine clearance.",
        assumptionStatement:
          "Carrying IELSG43's progression-free survival benefit into patients with creatinine clearance of 30 to 59 mL/min assumes altered thiotepa or carboplatin clearance does not increase conditioning toxicity.",
        protocolExclusionStatement:
          "IELSG43 excluded patients with inadequate renal function defined as creatinine clearance below 60 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02531841, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02531841",
            text: "Inadequate bone marrow (platelet count decreased ≥CTC grade 1, anemia ≥CTC grade 1, neutrophil count decreased ≥CTC grade 1), renal (creatinine clearance <60 ml/min), cardiac (ejection fraction decreased ≥CTC grade 2), or hepatic function (blood bilirubin increased ≥CTC grade 2, alanine aminotransferase increased ≥CTC grade 2, aspartate aminotransferase increased ≥CTC grade 2 or gamma-GT increased ≥CTC grade 2)",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "t-cell-lymphoma": [
      envelopeTranslation({
        id: "tcl-nlg-os-older-adults-envelope",
        criterion: "age",
        premiseClaimId: "tcl-nlg-os",
        premiseSituation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67"],
          tclSetting: ["untreated-ptcl"],
          tclHistology: ["ptcl-nos", "tfh", "alk-negative-alcl"],
          tclTransplant: ["eligible"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          { kind: "strategy", id: "age-adapted-choep" },
          { kind: "procedure", id: "autologous-stem-cell-transplant", qualifier: "in-responders" },
        ],
        statement:
          "Extending NLG-T-01 survival outcomes for upfront CHOEP induction with consolidative autologous stem cell transplant in peripheral T-cell lymphoma to older adults exceeds the protocol's age ceiling.",
        assumptionStatement:
          "Carrying NLG-T-01's overall survival expectations into adults aged 70 or older assumes intensive induction and autologous transplant remain deliverable without prohibitive treatment-related mortality.",
        protocolExclusionStatement:
          "NLG-T-01 enrolled patients aged 18 to 60 (up to 67 at physician discretion), excluding older adults.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00791947, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00791947",
            text: "Age 18-60 years. Patients in the age range 61-67 years may be included in this protocol at discretion of the treating physician.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "tcl-nlg-os-reduced-lvef-envelope",
        criterion: "cardiac",
        premiseClaimId: "tcl-nlg-os",
        premiseSituation: {
          cancer: "peripheral-t-cell-lymphoma",
          tclAge: ["18-60", "61-67"],
          tclSetting: ["untreated-ptcl"],
          tclHistology: ["ptcl-nos", "tfh", "alk-negative-alcl"],
          tclTransplant: ["eligible"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          { kind: "strategy", id: "age-adapted-choep" },
          { kind: "procedure", id: "autologous-stem-cell-transplant", qualifier: "in-responders" },
        ],
        statement:
          "Applying NLG-T-01's anthracycline-induction and transplant survival outcomes in peripheral T-cell lymphoma to patients with reduced left ventricular ejection fraction extends beyond the trial's cardiac exclusion.",
        assumptionStatement:
          "Carrying NLG-T-01 expectations into patients with reduced ejection fraction assumes doxorubicin-containing induction and high-dose conditioning can be tolerated without severe heart failure.",
        protocolExclusionStatement:
          "NLG-T-01 excluded patients with symptomatic heart failure or a cardiac ejection fraction below 45%.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00791947, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00791947",
            text: "Patients with severe cardiac (i.e. severe heart failure requiring symptomatic treatment or a cardiac ejection fraction of less than 45%), pulmonary, neurologic, psychiatric, renal, hepatic or metabolic disease.",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "thymic-tumours": [
      envelopeTranslation({
        id: "tet-lemma-carbo-paclitaxel-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "tet-lemma-c-response",
        premiseSituation: {
          cancer: "thymic-epithelial",
          thymicSetting: ["advanced-first-line"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["carboplatin", "paclitaxel"],
        statement:
          "Extending E1C99's response outcomes for first-line carboplatin and paclitaxel in advanced thymic epithelial tumours to patients with ECOG 2 performance status goes beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying E1C99's response expectations into ECOG 2 patients assumes doublet chemotherapy dosing and neuropathy or cytopenia tolerance remain comparable.",
        protocolExclusionStatement:
          "E1C99 restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00010257, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00010257",
            text: "ECOG Performance Status 0-1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "tet-remora-vs-thomas-thymic-carcinoma-indirect",
        statement:
          "Weighing salvage lenvatinib from single-arm REMORA against sunitinib in platinum-pretreated thymic carcinoma for progression-free survival requires unanchored cross-trial transport and response-to-PFS surrogacy.",
        situation: {
          cancer: "thymic-epithelial",
          thymicSetting: ["after-cisplatin", "after-other-platinum"],
          thymicHistology: ["thymic-carcinoma"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["lenvatinib"],
        comparator: ["sunitinib"],
        premises: ["tet-remora-response", "tet-thomas-c-response"],
        assumptions: [
          {
            id: "remora-orr-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring comparative progression-free survival for lenvatinib from REMORA's single-arm objective response rate assumes radiographic responses translate into durable disease control across different baseline risk profiles.",
            from: ["tet-remora-response"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              id: "tet-remora-single-arm-basis",
              statement:
                "REMORA evaluated lenvatinib in a single-arm phase II design without a randomised sunitinib comparator.",
              basis: { claim: "tet-remora-response" },
            },
          },
          {
            id: "thomas-sunitinib-orr-to-pfs-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Benchmarking Thomas's single-arm sunitinib response rate against REMORA assumes comparable prior platinum intensity and scan intervals.",
            from: ["tet-thomas-c-response"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "unknown-direction",
          },
        ],
      },
    ],

    "neuroblastoma-treatment": [
      {
        id: "nbl-anbl0032-efs-to-os-translation",
        statement:
          "Carrying ANBL0032's randomised event-free survival benefit for post-consolidation dinutuximab immunotherapy in high-risk neuroblastoma onto long-term overall survival relies on event-free-to-overall-survival surrogacy despite salvage chemoimmunotherapy at relapse.",
        situation: {
          cancer: "neuroblastoma",
          nblSetting: ["high"],
          nblPhase: ["immunotherapy"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["dinutuximab", "sargramostim", "isotretinoin", "aldesleukin"],
        comparator: ["isotretinoin"],
        premises: ["nbl-antibody"],
        assumptions: [
          {
            id: "anbl0032-efs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring long-term overall survival benefit for dinutuximab immunotherapy from ANBL0032's primary event-free survival contrast assumes preventing early relapse converts into durable cures without late relapse convergence.",
            from: ["nbl-antibody"],
            bridges: ["endpoint"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
            defeater: {
              id: "nbl-anbl0032-primary-efs-endpoint",
              statement:
                "The cited ANBL0032 primary efficacy claim measures event-free survival rather than long-term overall survival.",
              basis: { claim: "nbl-antibody" },
            },
          },
        ],
      },
      {
        id: "nbl-anbl0532-tandem-efs-to-os-translation",
        statement:
          "Carrying ANBL0532's randomised event-free survival gain for tandem autologous transplant over single transplant in high-risk neuroblastoma consolidation onto overall survival relies on EFS-to-OS surrogacy across post-consolidation immunotherapy and relapse salvage.",
        situation: {
          cancer: "neuroblastoma",
          nblSetting: ["high"],
          nblPhase: ["consolidation"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [
          "thiotepa",
          "cyclophosphamide",
          "carboplatin",
          "etoposide",
          "melphalan",
          { kind: "procedure", id: "tandem-transplant" },
        ],
        comparator: [
          "carboplatin",
          "etoposide",
          "melphalan",
          { kind: "procedure", id: "single-autologous-transplant" },
        ],
        premises: ["nbl-tandem"],
        assumptions: [
          {
            id: "anbl0532-efs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival advantage for tandem over single autologous transplant from ANBL0532 event-free survival assumes tandem-transplant toxicity and subsequent anti-GD2 therapy do not narrow the survival difference.",
            from: ["nbl-tandem"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "nbl-anbl0532-efs-endpoint-basis",
              statement:
                "The cited ANBL0532 primary comparison reports event-free survival rather than overall survival.",
              basis: { claim: "nbl-tandem" },
            },
          },
        ],
      },
    ],

    "vulvar-cancer": [
      {
        id: "vul-groinss-v2-macro-to-os-translation",
        statement:
          "Carrying GROINSS-V-II's groin-recurrence advantage for inguinofemoral lymphadenectomy over radiotherapy alone in sentinel-node macrometastatic early vulvar cancer onto overall survival relies on locoregional-control-to-survival surrogacy.",
        situation: {
          cancer: "vulvar",
          vulvarHistology: ["squamous"],
          vulvarSetting: ["early-groin-staging"],
          vulvarEarlyTumour: ["unifocal-under-4cm-nodes-clear"],
          vulvarSentinelNode: ["macrometastasis"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "procedure", id: "inguinofemoral-lymphadenectomy" }],
        comparator: [{ kind: "radiotherapy", id: "inguinofemoral-and-distal-pelvic-radiotherapy" }],
        premises: ["vul-v2-macro"],
        assumptions: [
          {
            id: "groinss-v2-groin-recurrence-to-os",
            kind: "endpoint-equivalence",
            statement:
              "Inferring an overall survival difference between lymphadenectomy and groin radiotherapy from GROINSS-V-II locoregional recurrence assumes isolated groin relapse translates directly into fatal progression.",
            from: ["vul-v2-macro"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "vul-groinss-v2-locoregional-basis",
              statement:
                "GROINSS-V-II's macrometastasis comparison measures isolated groin recurrence rather than randomised overall survival.",
              basis: { claim: "vul-v2-macro" },
            },
          },
        ],
      },
      {
        id: "vul-gog37-adjuvant-rt-vs-observation-translation",
        statement:
          "Applying GOG-37's randomised survival advantage for adjuvant groin and pelvic radiotherapy over pelvic lymph node resection in node-positive vulvar cancer to modern decisions against observation assumes pelvic node resection performs no worse than no adjuvant therapy.",
        situation: {
          cancer: "vulvar",
          vulvarHistology: ["squamous"],
          vulvarSetting: ["node-positive-after-groin-surgery"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: [{ kind: "radiotherapy", id: "adjuvant-groin-and-pelvic-radiotherapy" }],
        comparator: [{ kind: "observation", id: "no-adjuvant-treatment" }],
        premises: ["vul-gog37-two-year"],
        assumptions: [
          {
            id: "gog37-pelvic-resection-to-observation-bridge",
            kind: "effect-homogeneity",
            statement:
              "Translating GOG-37's survival gain against pelvic lymphadenectomy into a comparison against observation assumes omitting pelvic lymphadenectomy does not improve survival over performing it.",
            from: ["vul-gog37-two-year"],
            bridges: ["comparator"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "vul-gog37-historical-comparator",
              statement:
                "GOG-37 used pelvic lymph node resection rather than observation as its randomised control arm.",
              basis: { claim: "vul-gog37-two-year" },
            },
          },
        ],
      },
    ],

    "cup-treatment": [
      envelopeTranslation({
        id: "cup-cupisco-pfs-ecog-2-envelope",
        criterion: "ecog",
        premiseClaimId: "cup-primary",
        premiseSituation: {
          cancer: "cancer-of-unknown-primary",
          cupPattern: ["non-squamous"],
          cupCourse: ["controlled"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [{ kind: "strategy", id: "cup-molecularly-guided-treatment" }],
        comparator: [{ kind: "strategy", id: "cup-continue-platinum" }],
        statement:
          "Extending CUPISCO's progression-free survival advantage for molecularly guided therapy over continuing platinum chemotherapy in controlled non-squamous CUP to patients with ECOG 2 performance status goes beyond a protocol limited to ECOG 0 to 1.",
        assumptionStatement:
          "Carrying CUPISCO's progression-free survival effect into ECOG 2 patients assumes targeted or immune switch therapy retains its relative advantage when baseline performance status is impaired.",
        protocolExclusionStatement:
          "CUPISCO restricted enrolment to ECOG performance status 0 or 1.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03498521, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03498521",
            text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "cup-cupisco-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "cup-primary",
        premiseSituation: {
          cancer: "cancer-of-unknown-primary",
          cupPattern: ["non-squamous"],
          cupCourse: ["controlled"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: [{ kind: "strategy", id: "cup-molecularly-guided-treatment" }],
        comparator: [{ kind: "strategy", id: "cup-continue-platinum" }],
        statement:
          "Applying CUPISCO's molecularly guided progression-free survival benefit in non-squamous CUP to patients with active brain metastases extends outside a trial that excluded CNS metastasis.",
        assumptionStatement:
          "Carrying CUPISCO's benefit direction into active brain metastases assumes variable CNS penetration across matched targeted regimens does not negate systemic progression gains.",
        protocolExclusionStatement:
          "CUPISCO excluded patients with known brain or spinal cord metastases.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03498521, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03498521",
            text: "Known presence of brain or spinal cord metastasis (including metastases that have been irradiated only)",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "gtn-treatment": [
      envelopeTranslation({
        id: "gtn-trophimmun-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "gtn-trophimmun",
        premiseSituation: {
          cancer: "gestational-trophoblastic",
        },
        outcome: { endpoint: "hcg-normalisation" },
        intervention: ["avelumab"],
        statement:
          "Applying TROPHIMMUN's hCG normalisation findings for avelumab in chemotherapy-resistant gestational trophoblastic neoplasia to patients with untreated or progressing brain metastases extends beyond the trial's CNS eligibility restriction.",
        assumptionStatement:
          "Carrying TROPHIMMUN's hCG normalisation expectations into active brain metastases assumes intracranial haemorrhage risk and rapid progression do not preclude checkpoint-inhibitor response.",
        protocolExclusionStatement:
          "TROPHIMMUN excluded brain metastases unless treated locally, clinically stable for at least two weeks and off high-dose steroids.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT03135769, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT03135769",
            text: "Brain metastases that have been treated locally and are clinically stable for at least 2 weeks prior to enrollment",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "gtn-dactinomycin-vs-methotrexate-low-risk-os-translation",
        statement:
          "Carrying randomised first-line complete-response comparisons between pulsed dactinomycin and methotrexate in low-risk gestational trophoblastic neoplasia onto overall survival relies on primary-remission-to-survival surrogacy despite near-universal salvageability with second-line chemotherapy.",
        situation: {
          cancer: "gestational-trophoblastic",
          gtnSetting: ["low"],
          clinicalStage: ["I", "II", "III"],
          gtnCourse: ["untreated"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["dactinomycin"],
        comparator: ["methotrexate"],
        premises: ["gtn-weekly", "gtn-multiday"],
        assumptions: [
          {
            id: "gtn-weekly-cr-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival differences from GOG-174 weekly methotrexate versus pulsed dactinomycin complete-response rates assumes higher initial remission alters survival despite effective multi-agent salvage.",
            from: ["gtn-weekly"],
            bridges: ["gtnSetting", "endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "gtn-primary-cr-not-os",
              statement:
                "First-line low-risk GTN trials compare initial complete response rather than overall survival, because patients who fail first-line single-agent therapy are routinely salvaged.",
              basis: { claim: "gtn-weekly" },
            },
          },
          {
            id: "gtn-multiday-cr-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Projecting multi-day methotrexate versus pulsed dactinomycin complete-response results onto overall survival similarly assumes primary failure is not fully offset by second-line cure.",
            from: ["gtn-multiday"],
            bridges: ["gtnSetting", "endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
          },
        ],
      },
    ],

    "waldenstrom-treatment": [
      envelopeTranslation({
        id: "wm-innovate-pfs-active-cns-envelope",
        criterion: "cns",
        premiseClaimId: "wm-innovate-pfs",
        premiseSituation: {
          cancer: "waldenstrom",
          wmSetting: ["symptomatic-first-line"],
        },
        outcome: { endpoint: "progression-free-survival" },
        intervention: ["ibrutinib", "rituximab"],
        comparator: ["rituximab"],
        statement:
          "Extending iNNOVATE's progression-free survival benefit for first-line ibrutinib plus rituximab in Waldenstrom macroglobulinaemia to patients with active CNS involvement (Bing-Neel syndrome) goes beyond a trial that excluded CNS lymphoma.",
        assumptionStatement:
          "Carrying iNNOVATE's progression-free survival direction into CNS-involved Waldenstrom macroglobulinaemia assumes cerebrospinal-fluid drug penetration and CNS response durability match systemic disease.",
        protocolExclusionStatement:
          "iNNOVATE excluded patients with known central nervous system involvement by Waldenstrom macroglobulinaemia.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02165397, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02165397",
            text: "Known involvement of the central nervous system by WM",
            checkedOn: "2026-12-12",
          },
        },
      }),
      envelopeTranslation({
        id: "wm-venetoclax-response-renal-envelope",
        criterion: "renal",
        premiseClaimId: "wm-venetoclax-response",
        premiseSituation: {
          cancer: "waldenstrom",
          wmSetting: ["relapsed-after-covalent-btk"],
          wmMyd88: ["l265p"],
        },
        outcome: { endpoint: "objective-response" },
        intervention: ["venetoclax"],
        statement:
          "Applying phase II response outcomes for fixed-duration venetoclax in BTK-exposed MYD88-mutated Waldenstrom macroglobulinaemia to patients with moderate renal impairment extends outside the trial's creatinine clearance floor.",
        assumptionStatement:
          "Carrying venetoclax response expectations into patients with creatinine clearance of 30 to 59 mL/min assumes tumour lysis syndrome monitoring and ramp-up tolerability permit full target dosing.",
        protocolExclusionStatement:
          "The relapsed Waldenstrom venetoclax trial required a creatinine clearance of at least 50 mL/min.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT02677324, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT02677324",
            text: "Creatinine clearance ≥50 ml/min",
            checkedOn: "2026-12-12",
          },
        },
      }),
    ],

    "idh-mutant-glioma": [
      {
        id: "idhg-indigo-pfs-to-os-astrocytoma-translation",
        statement:
          "Carrying INDIGO's progression-free survival benefit for vorasidenib over active surveillance in grade 2 IDH-mutant astrocytoma onto overall survival relies on unproven progression-to-survival surrogacy given crossover and long natural history.",
        situation: {
          cancer: "idh-mutant-astrocytoma",
          idhgGrade: ["2"],
          idhgPriorTherapy: ["surgery-only"],
          idhgTumourRemaining: ["residual-or-recurrent"],
          idhgTreatmentNeed: ["can-wait"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["vorasidenib"],
        comparator: [{ kind: "observation", id: "active-surveillance" }],
        premises: ["idhg-indigo-pfs-astrocytoma"],
        assumptions: [
          {
            id: "indigo-astrocytoma-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival benefit for vorasidenib in grade 2 IDH-mutant astrocytoma from INDIGO progression-free survival assumes delaying initial chemoradiotherapy extends total life span despite placebo-arm crossover and effective salvage.",
            from: ["idhg-indigo-pfs-astrocytoma"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "idhg-indigo-astro-os-immature",
              statement:
                "INDIGO's primary analysis establishes progression-free survival and time to next intervention rather than mature overall survival.",
              basis: { claim: "idhg-indigo-pfs-astrocytoma" },
            },
          },
        ],
      },
      {
        id: "idhg-indigo-pfs-to-os-oligodendroglioma-translation",
        statement:
          "Carrying INDIGO's progression-free survival benefit for vorasidenib over active surveillance in grade 2 IDH-mutant oligodendroglioma onto overall survival relies on unproven surrogacy over a multi-decade disease course.",
        situation: {
          cancer: "oligodendroglioma",
          idhgGrade: ["2"],
          idhgPriorTherapy: ["surgery-only"],
          idhgTumourRemaining: ["residual-or-recurrent"],
          idhgTreatmentNeed: ["can-wait"],
        },
        outcome: { endpoint: "overall-survival" },
        intervention: ["vorasidenib"],
        comparator: [{ kind: "observation", id: "active-surveillance" }],
        premises: ["idhg-indigo-pfs-oligodendroglioma"],
        assumptions: [
          {
            id: "indigo-oligo-pfs-to-os-surrogacy",
            kind: "endpoint-equivalence",
            statement:
              "Inferring overall survival benefit for vorasidenib in grade 2 oligodendroglioma from INDIGO progression-free survival assumes earlier IDH inhibition improves long-term survival over deferred radiotherapy and chemotherapy.",
            from: ["idhg-indigo-pfs-oligodendroglioma"],
            bridges: ["endpoint"],
            carries: "direction-only",
            failsTo: "smaller-effect",
            defeater: {
              id: "idhg-indigo-oligo-os-immature",
              statement:
                "INDIGO's primary report establishes progression-free survival rather than mature overall survival in grade 2 oligodendroglioma.",
              basis: { claim: "idhg-indigo-pfs-oligodendroglioma" },
            },
          },
        ],
      },
    ],

    "nsclc-early-local": [
      envelopeTranslation({
        id: "thoracic-calgb-dfs-ecog-3-4-envelope",
        criterion: "ecog",
        targetValues: ["3-4"],
        premiseClaimId: "thoracic-calgb-dfs-claim",
        premiseSituation: {
          cancer: "nsclc",
          lungStage: ["IA"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: [{ kind: "procedure", id: "sublobar-resection" }],
        comparator: [{ kind: "procedure", id: "lobectomy" }],
        statement:
          "Extending CALGB 140503's disease-free survival non-inferiority of sublobar resection against lobectomy in peripheral stage IA NSCLC to patients with ECOG 3 to 4 performance status goes outside a surgical trial restricted to ECOG 0 to 2.",
        assumptionStatement:
          "Carrying CALGB 140503's surgical comparison into ECOG 3 to 4 patients assumes perioperative risk and non-surgical competing mortality do not override the surgical comparison.",
        protocolExclusionStatement:
          "CALGB 140503 required an ECOG performance status of 0 to 2, excluding ECOG 3 to 4 patients.",
        protocolBasis: {
          quote: {
            label: "ClinicalTrials.gov NCT00499330, eligibility criteria",
            url: "https://clinicaltrials.gov/study/NCT00499330",
            text: "ECOG performance status of 0-2.",
            checkedOn: "2026-12-12",
          },
        },
      }),
      {
        id: "thoracic-calgb-sublobar-stage-ib-translation",
        statement:
          "Extending CALGB 140503's disease-free survival non-inferiority of sublobar resection against lobectomy from small peripheral stage IA NSCLC to larger stage IB tumours assumes wider surgical margins and nodal-sampling risk remain equivalent.",
        situation: {
          cancer: "nsclc",
          lungStage: ["IB"],
        },
        outcome: { endpoint: "disease-free-survival" },
        intervention: [{ kind: "procedure", id: "sublobar-resection" }],
        comparator: [{ kind: "procedure", id: "lobectomy" }],
        premises: ["thoracic-calgb-dfs-claim"],
        assumptions: [
          {
            id: "calgb140503-stage-ia-to-ib-transport",
            kind: "effect-homogeneity",
            statement:
              "Transporting CALGB 140503's disease-free survival non-inferiority from peripheral tumours of two centimetres or less (stage IA) to stage IB NSCLC assumes higher occult nodal and local-recurrence risk does not favour lobectomy.",
            from: ["thoracic-calgb-dfs-claim"],
            bridges: ["lungStage"],
            carries: "direction-only",
            failsTo: "source-does-not-apply",
            defeater: {
              id: "calgb140503-stage-ia-only",
              statement:
                "CALGB 140503 restricted randomisation to peripheral stage IA NSCLC (T1aN0, 2 cm or smaller) and did not enrol stage IB tumours.",
              basis: { claim: "thoracic-calgb-dfs-claim" },
            },
          },
        ],
      },
    ],
  },
});
