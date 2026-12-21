import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

// Keep each protocol bound with its source, including registry spelling and escapes.
// A band can overlap eligibility. Only the portion beyond the stated limit is extrapolated.
type Bound = Pick<EnvelopeTranslationSpec, "criterion" | "protocolExclusionStatement" | "protocolBasis" | "warrant"> & {
  population: string;
  crossesStage?: boolean;
  includeEligibility?: boolean;
};

function translate(
  premise: Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator">,
  trial: string,
  finding: string,
  bounds: Bound[],
  singleArm = false,
) {
  return bounds.map(({ population, crossesStage, includeEligibility, ...bound }) => {
    const claim = envelopeTranslation({
      ...premise,
      ...bound,
      id: `${premise.premiseClaimId}-${bound.criterion}-envelope`,
      statement: includeEligibility
        ? `${bound.protocolExclusionStatement} It is uncertain whether ${finding} applies to ${population}.`
        : `It is uncertain whether ${finding} in ${trial} applies to ${population}.`,
      assumptionStatement: singleArm
        ? `Using the observed rate for ${population} assumes their probability of the same outcome on this regimen matches that of the studied group.`
        : `Applying the comparison to ${population} assumes the treatments would still rank in the same order for this outcome.`,
      ...(singleArm
        ? { kind: "baseline-exchangeability" as const, carries: "absolute-risk" as const }
        : { carries: "direction-only" as const }),
      failsTo: "source-does-not-apply",
    });
    if (!crossesStage) return claim;
    return {
      ...claim,
      assumptions: claim.assumptions.map(a => ({
        ...a,
        bridges: [...a.bridges, "clinicalStage"],
        statement: "This assumes the direction of the perioperative comparison persists across the change to stage IV disease with active brain metastases.",
      })),
    };
  });
}

const keynote522Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "KEYNOTE-522 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03036488, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03036488",
      text: "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of treatment initiation.",
      checkedOn: "2026-12-12",
    },
  },
};

const createxEcog: Bound = {
  criterion: "ecog",
  population: "people with a performance status above one",
  protocolExclusionStatement: "CREATE-X required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "UMIN000000843, CREATE-X, inclusion criteria",
      url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
      text: "The patient's general performance status is 0 to 1.",
      checkedOn: "2026-12-12",
    },
  },
};

const createxAge: Bound = {
  criterion: "age",
  population: "older adults above the trial’s upper age limit",
  protocolExclusionStatement: "CREATE-X set the maximum age at 74 years.",
  protocolBasis: {
    quote: {
      label: "UMIN000000843, CREATE-X, inclusion criteria",
      url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
      text: "The patient is aged 20 to 74",
      checkedOn: "2026-12-12",
    },
  },
};

const createxRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment at or below the trial’s clearance cutoff",
  protocolExclusionStatement: "CREATE-X required creatinine clearance above 50 mL/min.",
  protocolBasis: {
    quote: {
      label: "UMIN000000843, CREATE-X, inclusion criteria",
      url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
      text: "The ptient's creatinine clearance is higher than 50 mL/min",
      checkedOn: "2026-12-12",
    },
  },
};

const sysucc001Age: Bound = {
  criterion: "age",
  population: "older adults above the trial’s upper age limit",
  protocolExclusionStatement: "SYSUCC-001 set the maximum age at 70 years.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT01112826, maximum age field",
      url: "https://clinicaltrials.gov/study/NCT01112826",
      text: "70 Years",
      checkedOn: "2026-12-17",
    },
  },
};

const olympiaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "OlympiA required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02032823, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02032823",
      text: "ECOG 0-1.",
      checkedOn: "2026-12-12",
    },
  },
};

const geparnuevoEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "GeparNuevo required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02685059, inclusion criteria",
      url: "https://clinicaltrials.gov/study/NCT02685059",
      text: "ECOG Performance status 0-1.",
      checkedOn: "2026-12-17",
    },
  },
};

const calgb40603Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "CALGB-40603 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT00861705, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT00861705",
      text: "Zubrod performance status 0-1",
      checkedOn: "2026-12-12",
    },
  },
};

const neopactEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "NeoPACT required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03639948, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03639948",
      text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const ascentEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "ASCENT required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02574455",
      text: "Eastern Cooperative Oncology Group (ECOG) performance score of 0 or 1.",
      checkedOn: "2026-12-12",
    },
  },
};

const ascentCns: Bound = {
  includeEligibility: true,
  criterion: "cns",
  population: "people with brain metastases who fall outside the trial’s stated criteria",
  protocolExclusionStatement: "ASCENT allowed people with treated brain metastases that were not progressing if they had been off high-dose steroids for at least four weeks.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02574455",
      text: "Participants with treated, non-progressive brain metastases, off high-dose steroids (>20 mg prednisone or equivalent) for at least 4 weeks can be enrolled in the trial.",
      checkedOn: "2026-12-12",
    },
  },
};

const ascentRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment",
  protocolExclusionStatement: "ASCENT required creatinine clearance above 60 mL/min.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02574455",
      text: "Adequate renal and hepatic function (creatinine clearance [CrCL] > 60 mL/min, bilirubin ≤ 1.5 institutional upper limit of normal [IULN], aspartate aminotransferase [AST] and alanine aminotransferase [ALT] ≤ 2.5 x IULN or ≤ 5 x IULN if known liver metastases and serum albumin ≥3 g/dL).",
      checkedOn: "2026-12-12",
    },
  },
};

const cleopatraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "CLEOPATRA required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT00567190, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT00567190",
      text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const cleopatraCns: Bound = {
  criterion: "cns",
  population: "people with active brain metastases",
  protocolExclusionStatement: "CLEOPATRA excluded current clinical or radiographic evidence of central nervous system metastases.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT00567190, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT00567190",
      text: "Current clinical or radiographic evidence of central nervous system (CNS) metastases",
      checkedOn: "2026-12-12",
    },
  },
};

const cleopatraCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction",
  protocolExclusionStatement: "CLEOPATRA required a left ventricular ejection fraction of at least 50%.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT00567190, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT00567190",
      text: "Left ventricular ejection fraction (LVEF) ≥50 percent (%) at baseline (within 42 days of randomization)",
      checkedOn: "2026-12-12",
    },
  },
};

const destinybreast09Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "DESTINY-Breast09 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT04784715, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT04784715",
      text: "ECOG performance status 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const destinybreast03Cns: Bound = {
  warrant: ["mher2-db12-active"],
  // Single-arm evidence supports activity only. It cannot establish the comparison with trastuzumab emtansine.
  criterion: "cns",
  population: "people with active brain metastases",
  protocolExclusionStatement: "DESTINY-Breast03 excluded clinically active brain metastases.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03529110, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03529110",
      text: "Spinal cord compression or clinically active central nervous system (CNS) metastases, defined as untreated or symptomatic, or requiring therapy with corticosteroids or anticonvulsants to control associated symptoms.",
      checkedOn: "2026-12-12",
    },
  },
};

const destinybreast03Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction",
  protocolExclusionStatement: "DESTINY-Breast03 required a left ventricular ejection fraction of at least 50%.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03529110, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03529110",
      text: "LVEF \\< 50% within 28 d prior to randomization",
      checkedOn: "2026-12-12",
    },
  },
};

const destinybreast12Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "DESTINY-Breast12 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT04739761, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT04739761",
      text: "Eastern Cooperative Oncology Group performance status 0-1",
      checkedOn: "2026-12-12",
    },
  },
};

const destinybreast12Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction",
  protocolExclusionStatement: "DESTINY-Breast12 required a left ventricular ejection fraction of at least 50%.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT04739761, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT04739761",
      text: "Left ventricular ejection fraction ≥ 50% within 28 days before enrollment",
      checkedOn: "2026-12-12",
    },
  },
};

const her2climbEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "HER2CLIMB required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02614794, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02614794",
      text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const her2climbCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction",
  protocolExclusionStatement: "HER2CLIMB required a left ventricular ejection fraction of at least 50%.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02614794, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02614794",
      text: "Left ventricular ejection fraction (LVEF) ≥ 50%",
      checkedOn: "2026-12-12",
    },
  },
};

const adauraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "ADAURA required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02511106, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02511106",
      text: "World Health Organization Performance Status of 0 to 1.",
      checkedOn: "2026-12-12",
    },
  },
};

const alinaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "ALINA required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03456076, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03456076",
      text: "Eastern Cooperative Oncology Group Performance Status of Grade 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const impower010Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "IMpower010 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02486718, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02486718",
      text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
      checkedOn: "2026-12-12",
    },
  },
};

const checkmate816Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "CheckMate-816 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02998528, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02998528",
      text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0-1",
      checkedOn: "2026-12-12",
    },
  },
};

const keynote671Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "KEYNOTE-671 required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03425643, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03425643",
      text: "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 within 10 days of randomization.",
      checkedOn: "2026-12-12",
    },
  },
};

const aegeanEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "AEGEAN required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03800134, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03800134",
      text: "World Health Organization (WHO)/ECOG PS of 0 or 1 at enrollment",
      checkedOn: "2026-12-12",
    },
  },
};

const aegeanCns: Bound = {
  crossesStage: true,
  criterion: "cns",
  population: "people with active brain metastases",
  protocolExclusionStatement: "AEGEAN excluded brain metastases.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03800134, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03800134",
      text: "Patients who have brain metastases or spinal cord compression",
      checkedOn: "2026-12-12",
    },
  },
};

const pacificEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "PACIFIC required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT02125461, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT02125461",
      text: "World Health Organisation (WHO) Performance Status of 0 to 1.",
      checkedOn: "2026-12-12",
    },
  },
};

const lauraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  protocolExclusionStatement: "LAURA required a performance status of 0 or 1.",
  protocolBasis: {
    quote: {
      label: "ClinicalTrials.gov NCT03521154, eligibility criteria",
      url: "https://clinicaltrials.gov/study/NCT03521154",
      text: "World Health Organization (WHO) performance status of 0 or 1.",
      checkedOn: "2026-12-12",
    },
  },
};

export const translationWave6bEnvelope = defineTranslationWave({
  wave: "translation-wave-6b-envelope-2026-12",
  slices: {
    "tnbc-residual": [
      ...translate(
        {
          premiseClaimId: "pembrolizumab-efs-rcb2",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["pembrolizumab"],
        },
        "KEYNOTE-522",
        "the event-free survival comparison with pembrolizumab in the RCB-II subgroup formed after randomisation",
        [keynote522Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "capecitabine-dfs-residual-tnbc-without-io",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], neoadjuvantImmunotherapy: ["not-given"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["capecitabine"],
        },
        "CREATE-X",
        "the lower hazard of recurrence or death with capecitabine for residual triple-negative disease",
        [createxEcog, createxAge, createxRenal],
      ),
      ...translate(
        {
          premiseClaimId: "capecitabine-dfs-early-tnbc",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], neoadjuvantImmunotherapy: ["not-given"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["capecitabine"],
        },
        "SYSUCC-001",
        "the post hoc disease-free survival estimate for adjuvant capecitabine in early triple-negative disease",
        [sysucc001Age],
      ),
      ...translate(
        {
          premiseClaimId: "capecitabine-os-early-tnbc",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], neoadjuvantImmunotherapy: ["not-given"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["capecitabine"],
        },
        "SYSUCC-001",
        "the uncertain post hoc overall survival estimate for adjuvant capecitabine in early triple-negative disease",
        [sysucc001Age],
      ),
      ...translate(
        {
          premiseClaimId: "olaparib-idfs-gbrca-residual-without-io",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], neoadjuvantImmunotherapy: ["not-given"], germlineBrca: ["pathogenic-variant"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["olaparib"],
        },
        "OlympiA",
        "the lower hazard of invasive recurrence or death with olaparib for residual disease in germline BRCA variant carriers",
        [olympiaEcog],
      ),
      ...translate(
        {
          premiseClaimId: "geparnuevo-neoadjuvant-only-after-pcr",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"], pathologicResponse: ["pcr"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["durvalumab"],
        },
        "GeparNuevo",
        "the uncertain invasive disease-free survival estimate for preoperative durvalumab among complete responders",
        [geparnuevoEcog],
      ),
      ...translate(
        {
          premiseClaimId: "geparnuevo-neoadjuvant-only-survival",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["durvalumab"],
        },
        "GeparNuevo",
        "the longer invasive disease-free survival with durvalumab given only before surgery",
        [geparnuevoEcog],
      ),
      ...translate(
        {
          premiseClaimId: "carboplatin-raises-pcr",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"]},
          outcome: {endpoint: "pathologic-complete-response"},
          intervention: ["carboplatin"],
        },
        "CALGB-40603",
        "the higher pathological complete response rate with added carboplatin before surgery",
        [calgb40603Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "neopact-anthracycline-free",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"]},
          outcome: {endpoint: "pathologic-complete-response"},
          intervention: ["pembrolizumab", "carboplatin", "docetaxel"],
        },
        "NeoPACT",
        "the pathological complete response rate on docetaxel, carboplatin and pembrolizumab in this single-arm study",
        [neopactEcog],
        true,
      ),
      ...translate(
        {
          premiseClaimId: "sacituzumab-metastatic-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["sacituzumab-govitecan"],
        },
        "ASCENT",
        "the longer overall survival with sacituzumab govitecan versus chemotherapy in metastatic disease without brain metastases",
        [ascentEcog, ascentCns, ascentRenal],
      ),
    ],
    "metastatic-her2": [
      ...translate(
        {
          premiseClaimId: "mher2-thp-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], cnsMetastasisStatus: ["none"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["pertuzumab", "trastuzumab", "docetaxel"],
          comparator: ["trastuzumab", "docetaxel"],
        },
        "CLEOPATRA",
        "the longer progression-free survival when pertuzumab was added to trastuzumab and docetaxel",
        [cleopatraEcog, cleopatraCns, cleopatraCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-thp-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], cnsMetastasisStatus: ["none"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pertuzumab", "trastuzumab", "docetaxel"],
          comparator: ["trastuzumab", "docetaxel"],
        },
        "CLEOPATRA",
        "the lower hazard of death when pertuzumab was added to trastuzumab and docetaxel",
        [cleopatraEcog, cleopatraCns, cleopatraCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db09-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], cnsMetastasisStatus: ["none", "stable-treated"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["trastuzumab-deruxtecan", "pertuzumab"],
          comparator: ["trastuzumab", "pertuzumab"],
        },
        "DESTINY-Breast09",
        "the interim progression-free survival advantage of first-line trastuzumab deruxtecan plus pertuzumab over taxane-based triple therapy",
        [destinybreast09Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db03-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["none", "stable-treated"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "registration"},
          intervention: ["trastuzumab-deruxtecan"],
          comparator: ["trastuzumab-emtansine"],
        },
        "DESTINY-Breast03",
        "the longer progression-free survival with trastuzumab deruxtecan versus trastuzumab emtansine after trastuzumab and a taxane",
        [destinybreast03Cns, destinybreast03Cardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db03-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["none", "stable-treated"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "start-of-treatment"},
          intervention: ["trastuzumab-deruxtecan"],
          comparator: ["trastuzumab-emtansine"],
        },
        "DESTINY-Breast03",
        "the lower hazard of death with trastuzumab deruxtecan versus trastuzumab emtansine",
        [destinybreast03Cardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db03-median",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["metastatic-first-line", "metastatic-later-line"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "start-of-treatment"},
          intervention: ["trastuzumab-deruxtecan"],
          comparator: ["trastuzumab-emtansine"],
        },
        "DESTINY-Breast03",
        "the longer median overall survival with trastuzumab deruxtecan versus trastuzumab emtansine at extended follow-up",
        [destinybreast03Cns, destinybreast03Cardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db12-active",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-untreated", "active-progressing"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "start-of-treatment"},
          intervention: ["trastuzumab-deruxtecan"],
        },
        "DESTINY-Breast12",
        "the single-arm progression-free survival rate on trastuzumab deruxtecan in the active brain metastases subgroup",
        [destinybreast12Ecog, destinybreast12Cardiac],
        true,
      ),
      ...translate(
        {
          premiseClaimId: "mher2-db12-brain",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["stable-treated", "active-untreated", "active-progressing"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "start-of-treatment"},
          intervention: ["trastuzumab-deruxtecan"],
        },
        "DESTINY-Breast12",
        "the single-arm progression-free survival rate on trastuzumab deruxtecan across the brain metastases cohort",
        [destinybreast12Ecog, destinybreast12Cardiac],
        true,
      ),
      ...translate(
        {
          premiseClaimId: "mher2-climb-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the lower hazard of progression or death when tucatinib was added to trastuzumab and capecitabine",
        [her2climbEcog, her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-climb-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the longer overall survival with added tucatinib after prior HER2-directed therapy",
        [her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-active-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-untreated", "active-progressing"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the exploratory finding of a lower hazard of death with added tucatinib in active brain metastases",
        [her2climbEcog, her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-untreated-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-untreated"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the longer median survival with added tucatinib in the small untreated brain metastases subgroup",
        [her2climbEcog, her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-stable-cns",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["stable-treated"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the lower hazard of brain progression or death with added tucatinib for treated, stable brain metastases",
        [her2climbEcog, her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-active-cns",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-untreated", "active-progressing"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the exploratory finding of less brain progression or death with added tucatinib for active brain metastases",
        [her2climbEcog, her2climbCardiac],
      ),
      ...translate(
        {
          premiseClaimId: "mher2-untreated-cns",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-untreated"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["tucatinib", "trastuzumab", "capecitabine"],
          comparator: ["trastuzumab", "capecitabine"],
        },
        "HER2CLIMB",
        "the longer median time to brain progression or death with added tucatinib in the exploratory untreated brain metastases subgroup",
        [her2climbEcog, her2climbCardiac],
      ),
    ],
    "nsclc-resected": [
      ...translate(
        {
          premiseClaimId: "nsclc-osimertinib-os-egfr-stage-ii-iiia",
          premiseSituation: {cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["egfr-sensitizing"], lungStage: ["II", "IIIA"], stagingEdition: ["ajcc-7"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["osimertinib"],
        },
        "ADAURA",
        "the longer overall survival with adjuvant osimertinib after resection of stage II to IIIA EGFR-mutated disease",
        [adauraEcog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-osimertinib-dfs-after-chemotherapy",
          premiseSituation: {cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["egfr-sensitizing"], lungStage: ["IB", "II", "IIIA"], stagingEdition: ["ajcc-7"], adjuvantChemotherapy: ["given"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["osimertinib"],
        },
        "ADAURA",
        "the longer disease-free survival with osimertinib after surgery and chemotherapy for EGFR-mutated disease",
        [adauraEcog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-alectinib-dfs-alk",
          premiseSituation: {cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["alk-rearranged"], lungStage: ["IB", "II", "IIIA"], stagingEdition: ["ajcc-7"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["alectinib"],
        },
        "ALINA",
        "the longer disease-free survival with alectinib versus chemotherapy after resection of ALK-positive disease",
        [alinaEcog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-atezolizumab-os-pdl1-50",
          premiseSituation: {cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"], lungStage: ["II", "IIIA"], stagingEdition: ["ajcc-7"], adjuvantChemotherapy: ["given"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["atezolizumab"],
        },
        "IMpower010",
        "the exploratory association between adjuvant atezolizumab and longer survival in the high PD-L1 subgroup without EGFR or ALK alterations",
        [impower010Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-atezolizumab-dfs-pdl1-1",
          premiseSituation: {cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49", "50-or-more"], lungStage: ["II", "IIIA"], stagingEdition: ["ajcc-7"], adjuvantChemotherapy: ["given"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["atezolizumab"],
        },
        "IMpower010",
        "the longer disease-free survival with atezolizumab after surgery and chemotherapy in PD-L1-positive disease",
        [impower010Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-neoadjuvant-nivolumab-os",
          premiseSituation: {cancer: "nsclc", phase: ["neoadjuvant"], driverAlteration: ["no-egfr-alk"], lungStage: ["IB", "II", "IIIA"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["nivolumab"],
        },
        "CheckMate-816",
        "the longer overall survival with nivolumab added to chemotherapy before surgery",
        [checkmate816Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-neoadjuvant-nivolumab-efs",
          premiseSituation: {cancer: "nsclc", phase: ["neoadjuvant"], driverAlteration: ["no-egfr-alk"], lungStage: ["IB", "II", "IIIA"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["nivolumab"],
        },
        "CheckMate-816",
        "the longer event-free survival with nivolumab added to chemotherapy before surgery",
        [checkmate816Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-perioperative-pembrolizumab-os",
          premiseSituation: {cancer: "nsclc", phase: ["neoadjuvant"], driverAlteration: ["no-egfr-alk"], lungStage: ["II", "IIIA", "IIIB"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["pembrolizumab"],
        },
        "KEYNOTE-671",
        "the longer overall survival with pembrolizumab given before and after surgery",
        [keynote671Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-perioperative-pembrolizumab-efs",
          premiseSituation: {cancer: "nsclc", phase: ["neoadjuvant"], driverAlteration: ["no-egfr-alk"], lungStage: ["II", "IIIA", "IIIB"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["pembrolizumab"],
        },
        "KEYNOTE-671",
        "the longer event-free survival with pembrolizumab given before and after surgery",
        [keynote671Ecog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-perioperative-durvalumab-efs",
          premiseSituation: {cancer: "nsclc", phase: ["neoadjuvant"], driverAlteration: ["no-egfr-alk"], lungStage: ["II", "IIIA", "IIIB"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["durvalumab"],
        },
        "AEGEAN",
        "the longer event-free survival with perioperative durvalumab in disease without EGFR or ALK alterations",
        [aegeanEcog],
      ),
      ...translate(
        {
          premiseClaimId: "nsclc-perioperative-durvalumab-efs",
          premiseSituation: {cancer: "nsclc", clinicalStage: ["IV"], driverAlteration: ["no-egfr-alk"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["durvalumab"],
        },
        "AEGEAN",
        "the longer event-free survival with perioperative durvalumab in disease without EGFR or ALK alterations",
        [aegeanCns],
      ),
      ...translate(
        {
          premiseClaimId: "wave9h-pacific-os-hr-claim",
          premiseSituation: {cancer: "nsclc", clinicalStage: ["III"], lungStage: ["IIIB"]},
          outcome: {endpoint: "overall-survival"},
          intervention: [{kind: "drug", id: "durvalumab", qualifier: "consolidation-after-concurrent-chemoradiotherapy"}],
        },
        "PACIFIC",
        "the exploratory overall survival advantage with durvalumab after concurrent chemoradiotherapy for unresectable stage III disease",
        [pacificEcog],
      ),
      ...translate(
        {
          premiseClaimId: "wave9h-laura-pfs-hr-claim",
          premiseSituation: {cancer: "nsclc", clinicalStage: ["III"], driverAlteration: ["egfr-sensitizing"], lungStage: ["IIIB"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: [{kind: "drug", id: "osimertinib", qualifier: "consolidation-after-chemoradiotherapy"}],
        },
        "LAURA",
        "the longer median progression-free survival with osimertinib after chemoradiotherapy for unresectable EGFR-mutated stage III disease",
        [lauraEcog],
      ),
      ...translate(
        {
          premiseClaimId: "wave9h-pacific-pfs-hr-claim",
          premiseSituation: {cancer: "nsclc", clinicalStage: ["III"], lungStage: ["IIIB"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: [{kind: "drug", id: "durvalumab", qualifier: "consolidation-after-concurrent-chemoradiotherapy"}],
        },
        "PACIFIC",
        "the exploratory progression-free survival advantage with durvalumab after concurrent chemoradiotherapy for unresectable stage III disease",
        [pacificEcog],
      ),
    ],
  },
});
