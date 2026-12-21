import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

type Premise = Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator" | "regimen">;
type Bound = Pick<EnvelopeTranslationSpec, "criterion" | "targetValues"> & {
  population: string;
  quote: { label: string; url: string; text: string; checkedOn: string };
  alternative?: string;
};

function translate(bounds: Bound[], finding: string, premise: Premise, descriptive = false) {
  return bounds.map(({ population, quote, alternative, ...axis }) => {
    const claim = envelopeTranslation({
      ...premise,
      ...axis,
      id: `${premise.premiseClaimId}-to-${axis.criterion}`,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      statement: `It is uncertain whether ${finding} applies to ${population}.`,
      assumptionStatement: descriptive
        ? `The observation would still inform expectations for ${population} without predicting an outcome or establishing comparative benefit.`
        : `The treatments would show a similar pattern of outcomes for ${population}, although the size of any difference could change.`,
      protocolExclusionStatement: `The eligibility criteria limit the evidence for ${population}. ${quote.label} states ${alternative ? `“${alternative}” ` : ""}“${quote.text}”`,
      protocolBasis: { quote },
    });
    // PERSEUS also encodes its upper age limit in the myeloma-specific age bands.
    if (axis.criterion !== "age" || claim.situation.cancer !== "multiple-myeloma") return claim;
    return {
      ...claim,
      situation: { ...claim.situation, myelomaAge: ["71-79", "80", "over-80"] as const },
      assumptions: claim.assumptions.map(a => ({ ...a, bridges: [...a.bridges, "myelomaAge"] })),
    };
  });
}

const boundProtectAge: Bound = {
  criterion: "age",
  population: "men aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT02044172, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT02044172",
    text: "69 Years",
    checkedOn: "2026-12-12",
  },
};

const boundAllianceA021501Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02839343, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02839343",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundPreopancEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "PREOPANC, eligibility",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8265386/",
    text: "Other inclusion criteria were a WHO performance status of ≤ 1 and adequate hematologic, renal, and hepatic function.",
    checkedOn: "2026-12-12",
  },
};

const boundProdige24Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01526135, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01526135",
    text: "WHO performance status 0-1.",
    checkedOn: "2026-12-12",
  },
};

const boundProdige4Accord11Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00112658, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00112658",
    text: "No cerebral metastases or meningeal involvement of the tumor",
    checkedOn: "2026-12-12",
  },
};

const boundNapoli3Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04083235, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04083235",
    text: "Known history of central nervous system (CNS) metastases.",
    checkedOn: "2026-12-12",
  },
};

const boundMpactCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00844649, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00844649",
    text: "Patient has known brain metastases, unless previously treated and well-controlled for at least 3 months (defined as clinically stable, no edema, no steroids and stable in 2 scans at least 4 weeks apart).",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote564Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03142334, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03142334",
    text: "Has an Eastern Cooperative Oncology Group Performance Status (ECOG PS) score of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote564Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03142334, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03142334",
    text: "Has pre-existing brain or bone metastatic lesions",
    checkedOn: "2026-12-12",
  },
};

const boundCheckmate9erCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03141177, protocol, pages 59–60",
    url: "https://cdn.clinicaltrials.gov/large-docs/77/NCT03141177/Prot_002.pdf#page=59",
    text: "Any active CNS metastases. Participants with treated, stable CNS metastases for at least 1 month are eligible as long as they meet the following criteria: Treated CNS metastases are defined as having no ongoing requirement for corticosteroids for at least 2 weeks prior to randomization and no evidence of progression or hemorrhage after treatment completed at least 1 month prior to randomization, as ascertained by clinical examination and brain imaging (MRI or CT).",
    checkedOn: "2026-12-12",
  },
};

const boundClearCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02811861, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02811861",
    text: "Participants with central nervous system (CNS) metastases are not eligible, unless they have completed local therapy (example, whole brain radiation therapy (WBRT), surgery or radiosurgery) and have discontinued the use of corticosteroids for this indication for at least 4 weeks before starting treatment in this study. Any signs (example, radiologic) or symptoms of CNS metastases must be stable for at least 4 weeks before starting study treatment",
    checkedOn: "2026-12-12",
  },
};

const boundPolarixCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT03274492, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03274492",
    text: "Participants with central nervous system (CNS) lymphoma (primary or secondary involvement), primary effusion DLBCL, and primary cutaneous DLBCL",
    checkedOn: "2026-12-12",
  },
};

const boundPolarixCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial minimum",
  quote: {
    label: "ClinicalTrials.gov NCT03274492, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03274492",
    text: "Left ventricular ejection fraction (LVEF) >/= 50 percent (%) on cardiac multiple-gated acquisition (MUGA) scan or cardiac echocardiogram (ECHO)",
    checkedOn: "2026-12-12",
  },
};

const boundZuma7Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03391466",
    text: "No known history or suspicion of central nervous system involvement by lymphoma.",
    checkedOn: "2026-12-12",
  },
};

const boundZuma7Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced cardiac ejection fraction below the trial minimum",
  quote: {
    label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03391466",
    text: "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion as determined by an Echocardiogram (ECHO), and no clinically significant Electrocardiogram (ECG) findings.",
    checkedOn: "2026-12-12",
  },
};

const boundZuma7Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03391466",
    text: "Eastern cooperative oncology group (ECOG) performance status of 0 or 1.",
    checkedOn: "2026-12-12",
  },
};

const boundZuma7Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment below the creatinine clearance threshold",
  quote: {
    label: "ClinicalTrials.gov NCT03391466, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03391466",
    text: "Creatinine clearance (Cockcroft Gault) ≥ 60 mL/min.",
    checkedOn: "2026-12-12",
  },
};

const boundBelindaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03570892, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03570892",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundStargloCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT04408638, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04408638",
    text: "Primary or secondary central nervous system (CNS) lymphoma at the time of recruitment or history of CNS lymphoma",
    checkedOn: "2026-12-12",
  },
};

const boundEpcoreNhl1Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT03625037, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03625037",
    text: "Primary central nervous system (CNS) lymphoma or CNS involvement by lymphoma at screening.",
    checkedOn: "2026-12-12",
  },
};

const boundAbc02Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00262769, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00262769",
    text: "No brain metastases",
    checkedOn: "2026-12-12",
  },
};

const boundTopaz1Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03875235, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03875235",
    text: "Brain metastases or spinal cord compression",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote966Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04003636, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04003636",
    text: "Has a known history of, or any evidence of, central nervous system (CNS) metastases and/or carcinomatous meningitis, as assessed by local site investigator",
    checkedOn: "2026-12-12",
  },
};

const boundAbc06Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01926236, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01926236",
    text: "ECOG performance status 0-1.",
    checkedOn: "2026-12-12",
  },
};

const boundAbc06Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01926236, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01926236",
    text: "Clinical evidence of metastatic disease to brain",
    checkedOn: "2026-12-12",
  },
};

const boundClaridhyEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02989857, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02989857",
    text: "Have an Eastern Cooperative Oncology Group performance status (ECOG PS) score of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundClaridhyCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing symptomatic brain metastases requiring steroids",
  quote: {
    label: "ClinicalTrials.gov NCT02989857, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02989857",
    text: "Have known symptomatic brain metastases requiring steroids. Participants with previously diagnosed brain metastases are eligible if they have completed their treatment and have recovered from the acute effects of radiation therapy or surgery prior to study entry, have discontinued corticosteroid treatment for these metastases for at least 4 weeks and have radiographically stable disease for at least 3 months prior to study entry. Note: up to 10 mg per day of prednisone equivalent will be allowed.",
    checkedOn: "2026-12-12",
  },
};

const boundHerizonBtc01Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04466891, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04466891",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1.",
    checkedOn: "2026-12-12",
  },
};

const boundHerizonBtc01Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04466891, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04466891",
    text: "Untreated central nervous system (CNS) metastases, symptomatic CNS metastases, or radiation treatment for CNS metastases within 4 weeks of start of study treatment. Stable, treated brain metastases are allowed (defined as subjects who are off steroids and anticonvulsants and are neurologically stable with no evidence of radiographic progression for at least 4 weeks at the time of screening).",
    checkedOn: "2026-12-12",
  },
};

const boundPerseusAge: Bound = {
  criterion: "age",
  population: "transplant-eligible adults older than seventy",
  quote: {
    label: "ClinicalTrials.gov NCT03710603, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT03710603",
    text: "70 Years",
    checkedOn: "2026-12-12",
  },
};

const boundImbrave150Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03434379, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03434379",
    text: "Symptomatic, untreated, or actively progressing central nervous system (CNS) metastases",
    checkedOn: "2026-12-12",
  },
};

const boundImbrave150Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03434379, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03434379",
    text: "ECOG Performance Status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundHimalayaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03298451, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03298451",
    text: "ECOG performance status of 0 or 1 at enrollment",
    checkedOn: "2026-12-12",
  },
};

const boundReflectEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01761266, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01761266",
    text: "Eastern Cooperative Oncology Group (ECOG)- performance status (PS) 0 or 1.",
    checkedOn: "2026-12-12",
  },
};

const boundReflectCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01761266, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01761266",
    text: "Any history of or current brain or subdural metastases.",
    checkedOn: "2026-12-12",
  },
};

const boundImbrave050Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04102098, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04102098",
    text: "ECOG Performance Status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundP163PoemsRandomisedAge: Bound = {
  criterion: "age",
  targetValues: ["under-70"],
  population: "premenopausal women over forty-nine and under seventy",
  quote: {
    label: "ClinicalTrials.gov NCT00068601, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT00068601",
    text: "18 to 49",
    checkedOn: "2026-12-17",
  },
};

const boundBsurvPositiveFertilityAge: Bound = {
  criterion: "age",
  targetValues: ["under-70"],
  population: "premenopausal women over forty-two and under seventy seeking pregnancy",
  quote: {
    label: "ClinicalTrials.gov NCT02308085, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT02308085",
    text: "Age ≥ 18 and ≤ 42 years at enrollment.",
    checkedOn: "2026-12-17",
  },
};

const boundSoftTextAge: Bound = {
  criterion: "age",
  targetValues: ["under-70"],
  population: "premenopausal women over sixty-five and under seventy",
  quote: {
    label: "ClinicalTrials.gov NCT00066690, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT00066690",
    text: "65 Years",
    checkedOn: "2026-12-12",
  },
};

const boundAdriaticEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03703297, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03703297",
    text: "ECOG 0 or 1 at enrolment.",
    checkedOn: "2026-12-12",
  },
};

const boundImpower133Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02763579, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02763579",
    text: "Eastern Cooperative Oncology Group performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundImpower133Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02763579, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02763579",
    text: "Active or untreated central nervous system (CNS) metastases as determined by computed tomography (CT) or magnetic resonance imaging (MRI) evaluation",
    checkedOn: "2026-12-12",
  },
};

const boundImforteCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT05091567, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05091567",
    text: "Presence or history of CNS metastases",
    checkedOn: "2026-12-12",
  },
};

const boundImforteEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT05091567, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05091567",
    text: "ECOG PS of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundNct05060016Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT05060016, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05060016",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 1.",
    checkedOn: "2026-12-12",
  },
};

const boundNct05060016Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT05060016, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05060016",
    text: "Untreated or symptomatic brain metastases and leptomeningeal disease.",
    checkedOn: "2026-12-12",
  },
};

const boundLurbinectedinBasketSclcCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02454972, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02454972",
    text: "Known central nervous system (CNS) involvement",
    checkedOn: "2026-12-12",
  },
};

const boundRtog9811Renal: Bound = {
  criterion: "renal",
  alternative: "Creatinine no greater than 1.5 mg/dL OR",
  population: "people with moderate renal impairment who meet neither creatinine criterion",
  quote: {
    label: "ClinicalTrials.gov NCT00003596, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00003596",
    text: "Creatinine clearance at least 80 mL/min",
    checkedOn: "2026-12-12",
  },
};

const boundInteraactCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02051868, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02051868",
    text: "Documented or symptomatic brain metastases and/or central nervous system metastases or leptomeningeal disease.",
    checkedOn: "2026-12-12",
  },
};

const boundInteraactRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment at or below the clearance cutoff",
  quote: {
    label: "ClinicalTrials.gov NCT02051868, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02051868",
    text: "creatinine clearance >50ml/minute",
    checkedOn: "2026-12-12",
  },
};

const boundNci9673Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02314169, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02314169",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1 (Karnofsky \\>= 80%)",
    checkedOn: "2026-12-12",
  },
};

const boundNci9673Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02314169, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02314169",
    text: "Brain metastases are allowed if they have been adequately treated with radiotherapy or surgery and have been stable for at least three months prior to registration; eligible subjects should be neurologically asymptomatic; there is no magnetic resonance imaging (MRI) evidence of progression for a minimum of 4 weeks after treatment is complete and within 28 days prior to the first dose of nivolumab administration; there must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration",
    checkedOn: "2026-12-12",
  },
};

const boundNci9673Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither creatinine criterion",
  quote: {
    label: "ClinicalTrials.gov NCT02314169, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02314169",
    text: "Serum creatinine =\\< 1.5 x ULN OR creatinine clearance (CrCl) \\>= 50 mL/min (if using the Cockcroft-Gault formula)",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote158Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02628067, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02628067",
    text: "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to first dose of pembrolizumab",
    checkedOn: "2026-12-17",
  },
};

const boundAnchorEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02135419, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02135419",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status <= 1 (Karnofsky >= 70%)",
    checkedOn: "2026-12-12",
  },
};

const boundEchelon2Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01777152, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01777152",
    text: "Cerebral/meningeal disease related to the underlying malignancy",
    checkedOn: "2026-12-12",
  },
};

const boundPropelPralatrexateCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT00364923, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00364923",
    text: "Patient has, or history of, brain metastases or central nervous system (CNS) disease.",
    checkedOn: "2026-12-12",
  },
};

const boundMavoricEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01728805, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01728805",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status score of ≤ 1 at study entry",
    checkedOn: "2026-12-12",
  },
};

const boundMavoricCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing CNS lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01728805, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01728805",
    text: "Clinical evidence of central nervous system (CNS) metastasis.",
    checkedOn: "2026-12-12",
  },
};

const boundE1c99Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT00010257, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00010257",
    text: "ECOG Performance Status 0-1",
    checkedOn: "2026-12-12",
  },
};

const boundEverolimusThymicCns: Bound = {
  criterion: "cns",
  population: "people with symptomatic untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02049047, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02049047",
    text: "Patients with symptomatic brain metastases. However, patients who have had treatment for their brain metastases and whose brain metastatic disease status has remained stable for at least 3 months without steroids may be enrolled at the discretion of the investigator.",
    checkedOn: "2026-12-12",
  },
};

const boundE1c97Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT00003283, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00003283",
    text: "Age: 18 and over Performance status: ECOG 0-1",
    checkedOn: "2026-12-12",
  },
};

const boundCupiscoEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03498521, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03498521",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundCupiscoCns: Bound = {
  criterion: "cns",
  population: "people with known untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03498521, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03498521",
    text: "Known presence of brain or spinal cord metastasis (including metastases that have been irradiated only)",
    checkedOn: "2026-12-12",
  },
};

export const translationWave6gEnvelope = defineTranslationWave({
  wave: "translation-wave-6g-envelope-2026-12",
  slices: {
    "prostate-localised": [
      ...translate([boundProtectAge],
        "the higher risk of spread with monitoring than with surgery or radiotherapy in ProtecT", {
          premiseClaimId: "prostate-protect-spread",
          premiseSituation: {"cancer": "prostate", "prostateCpg": ["1", "2", "3"]},
          outcome: {"endpoint": "distant-metastasis", "timeOrigin": "randomization"},
          intervention: [],
          comparator: [],
        }),
    ],
    "pancreatic-first": [
      ...translate([boundAllianceA021501Ecog],
        "survival observed with preoperative modified FOLFIRINOX in borderline resectable pancreatic cancer", {
          premiseClaimId: "panc-borderline-modified",
          premiseSituation: {"cancer": "pancreatic", "phase": ["neoadjuvant"], "resectability": ["borderline"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["folfirinox"],
          comparator: [],
        }, true),
      ...translate([boundPreopancEcog],
        "the survival advantage of preoperative chemoradiotherapy over immediate surgery in PREOPANC", {
          premiseClaimId: "panc-preopanc",
          premiseSituation: {"cancer": "pancreatic", "phase": ["neoadjuvant"], "resectability": ["resectable", "borderline"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["gemcitabine"],
          comparator: ["gemcitabine"],
        }),
      ...translate([boundProdige24Ecog],
        "the disease-free survival advantage of modified FOLFIRINOX over gemcitabine after surgery", {
          premiseClaimId: "panc-adjuvant-dfs",
          premiseSituation: {"cancer": "pancreatic", "phase": ["adjuvant-after-primary-surgery"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "disease-free-survival", "timeOrigin": "randomization"},
          intervention: ["folfirinox"],
          comparator: ["gemcitabine"],
        }),
      ...translate([boundProdige4Accord11Cns],
        "the survival advantage of first-line FOLFIRINOX over gemcitabine in metastatic pancreatic cancer", {
          premiseClaimId: "panc-folfirinox-os",
          premiseSituation: {"cancer": "pancreatic", "phase": ["metastatic-first-line"], "resectability": ["metastatic"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["folfirinox"],
          comparator: ["gemcitabine"],
        }),
      ...translate([boundNapoli3Cns],
        "the survival advantage of NALIRIFOX over gemcitabine plus nab-paclitaxel", {
          premiseClaimId: "panc-nalirifox-os",
          premiseSituation: {"cancer": "pancreatic", "phase": ["metastatic-first-line"], "resectability": ["metastatic"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["nalirifox"],
          comparator: ["gemcitabine-nab-paclitaxel"],
        }),
      ...translate([boundMpactCns],
        "the survival advantage of adding nab-paclitaxel to gemcitabine in MPACT", {
          premiseClaimId: "panc-mpact-os",
          premiseSituation: {"cancer": "pancreatic", "phase": ["metastatic-first-line"], "resectability": ["metastatic"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["gemcitabine-nab-paclitaxel"],
          comparator: ["gemcitabine"],
        }),
    ],
    "rcc-treatment": [
      ...translate([boundKeynote564Ecog, boundKeynote564Cns],
        "the reduction in recurrence or death with pembrolizumab after nephrectomy", {
          premiseClaimId: "rcc-adj-pembrolizumab-dfs",
          premiseSituation: {"cancer": "rcc", "phase": ["adjuvant-after-primary-surgery"], "rccHistology": ["clear-cell"]},
          outcome: {"endpoint": "disease-free-survival"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }),
      ...translate([boundKeynote564Cns],
        "the survival advantage of pembrolizumab after nephrectomy", {
          premiseClaimId: "rcc-adj-pembrolizumab-os",
          premiseSituation: {"cancer": "rcc", "phase": ["adjuvant-after-primary-surgery"], "rccHistology": ["clear-cell"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }),
      ...translate([boundCheckmate9erCns],
        "the survival advantage of nivolumab plus cabozantinib over sunitinib in intermediate- or poor-risk disease", {
          premiseClaimId: "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor",
          premiseSituation: {"cancer": "rcc", "phase": ["metastatic-first-line"], "imdcRisk": ["intermediate", "poor"], "rccHistology": ["clear-cell"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["nivolumab", "cabozantinib"],
          comparator: ["sunitinib"],
        }),
      ...translate([boundClearCns],
        "the overall survival advantage of lenvatinib plus pembrolizumab over sunitinib across risk groups", {
          premiseClaimId: "rcc-1l-lenvatinib-pembrolizumab-os",
          premiseSituation: {"cancer": "rcc", "phase": ["metastatic-first-line"], "rccHistology": ["clear-cell"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lenvatinib", "pembrolizumab"],
          comparator: ["sunitinib"],
        }),
      ...translate([boundClearCns],
        "the survival advantage of lenvatinib plus pembrolizumab over sunitinib in intermediate- or poor-risk disease", {
          premiseClaimId: "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor",
          premiseSituation: {"cancer": "rcc", "phase": ["metastatic-first-line"], "imdcRisk": ["intermediate", "poor"], "rccHistology": ["clear-cell"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lenvatinib", "pembrolizumab"],
          comparator: ["sunitinib"],
        }),
    ],
    "dlbcl-treatment": [
      ...translate([boundPolarixCns],
        "the progression-free survival advantage of replacing vincristine with polatuzumab vedotin in POLARIX", {
          premiseClaimId: "dlbcl-polarix-pfs",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["first-line"], "dlbclIpi": ["2", "3-5"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["polatuzumab-vedotin"],
          comparator: ["vincristine"],
        }),
      ...translate([boundPolarixCns, boundPolarixCardiac],
        "the exploratory progression-free survival finding with polatuzumab vedotin in the activated B-cell subgroup", {
          premiseClaimId: "dlbcl-polarix-abc-subgroup",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["first-line"], "dlbclIpi": ["2", "3-5"], "dlbclCellOfOrigin": ["abc"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["polatuzumab-vedotin"],
          comparator: ["vincristine"],
        }),
      ...translate([boundPolarixCardiac],
        "the inconclusive overall survival comparison in POLARIX", {
          premiseClaimId: "dlbcl-polarix-os",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["first-line"], "dlbclIpi": ["2", "3-5"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["polatuzumab-vedotin"],
          comparator: ["vincristine"],
        }),
      ...translate([boundZuma7Cns, boundZuma7Cardiac],
        "the event-free survival advantage of second-line axicabtagene ciloleucel", {
          premiseClaimId: "dlbcl-zuma7-efs",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["second-line"], "dlbclRelapseTiming": ["primary-refractory", "relapse-within-12-months"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["axicabtagene-ciloleucel"],
          comparator: [],
        }),
      ...translate([boundZuma7Ecog, boundZuma7Renal],
        "the overall survival advantage of second-line axicabtagene ciloleucel", {
          premiseClaimId: "dlbcl-zuma7-os",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["second-line"], "dlbclRelapseTiming": ["primary-refractory", "relapse-within-12-months"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["axicabtagene-ciloleucel"],
          comparator: [],
        }),
      ...translate([boundBelindaEcog],
        "the lack of an event-free survival advantage for tisagenlecleucel in BELINDA", {
          premiseClaimId: "dlbcl-belinda-efs",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["second-line"], "dlbclRelapseTiming": ["primary-refractory", "relapse-within-12-months"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["tisagenlecleucel"],
          comparator: [],
        }),
      ...translate([boundStargloCns],
        "the second-line survival comparison in STARGLO after early treatment failure", {
          premiseClaimId: "dlbcl-starglo-early-failure-second-line",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["second-line"], "dlbclRelapseTiming": ["primary-refractory", "relapse-within-12-months"], "transplantEligibility": ["ineligible"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["glofitamab"],
          comparator: ["rituximab"],
        }),
      ...translate([boundStargloCns],
        "the progression-free survival advantage of glofitamab over rituximab with gemcitabine and oxaliplatin", {
          premiseClaimId: "dlbcl-starglo-progression-response",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["second-line", "third-line-or-later"], "transplantEligibility": ["ineligible"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["glofitamab"],
          comparator: ["rituximab"],
        }),
      ...translate([boundEpcoreNhl1Cns],
        "the response observed with epcoritamab after multiple lines of treatment", {
          premiseClaimId: "dlbcl-epcoritamab-single-arm",
          premiseSituation: {"cancer": "dlbcl", "dlbclLine": ["third-line-or-later"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["epcoritamab"],
          comparator: [],
        }, true),
    ],
    "biliary-tract-treatment": [
      ...translate([boundAbc02Cns],
        "the survival advantage of adding cisplatin to gemcitabine in advanced biliary tract cancer", {
          premiseClaimId: "btc-abc02-os",
          premiseSituation: {"cancer": "biliary-tract-cancer", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1", "2"], "platinumFitness": ["cisplatin"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["gemcitabine", "cisplatin"],
          comparator: ["gemcitabine"],
        }),
      ...translate([boundTopaz1Cns],
        "the survival advantage of adding durvalumab to gemcitabine and cisplatin", {
          premiseClaimId: "btc-topaz-os",
          premiseSituation: {"cancer": "biliary-tract-cancer", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1"], "checkpointEligibility": ["eligible"], "platinumFitness": ["cisplatin"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["durvalumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
          regimen: "gemcis-then-durvalumab-or-placebo-alone",
        }),
      ...translate([boundKeynote966Cns],
        "the survival advantage of adding pembrolizumab to gemcitabine and cisplatin", {
          premiseClaimId: "btc-keynote-os",
          premiseSituation: {"cancer": "biliary-tract-cancer", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1"], "checkpointEligibility": ["eligible"], "platinumFitness": ["cisplatin"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
          regimen: "pembrolizumab-or-placebo-with-gemcis-gemcitabine-can-continue",
        }),
      ...translate([boundAbc06Ecog, boundAbc06Cns],
        "the survival advantage of adding FOLFOX to active symptom control after cisplatin and gemcitabine", {
          premiseClaimId: "btc-abc06-os",
          premiseSituation: {"cancer": "biliary-tract-cancer", "phase": ["metastatic-later-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1"], "biliaryProgression": ["gemcis-alone"], "priorBiliaryLines": ["one"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["folfox"],
          comparator: [],
          regimen: "active-symptom-control-in-both-arms",
        }),
      ...translate([boundClaridhyEcog, boundClaridhyCns],
        "the progression-free survival advantage of ivosidenib over placebo in previously treated cholangiocarcinoma", {
          premiseClaimId: "btc-claridhy-pfs",
          premiseSituation: {"cancer": "cholangiocarcinoma", "phase": ["metastatic-later-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1"], "biliaryProgression": ["gemcis-alone", "other-gemcitabine", "fluorouracil-without-gemcitabine"], "priorBiliaryLines": ["one", "two"], "idh1Mutation": ["mutant"], "priorIdhInhibitor": ["none"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["ivosidenib"],
          comparator: [],
        }),
      ...translate([boundHerizonBtc01Ecog, boundHerizonBtc01Cns],
        "the response observed with zanidatamab in HER2-amplified biliary tract cancer", {
          premiseClaimId: "btc-herizon-high-orr",
          premiseSituation: {"cancer": "biliary-tract-cancer", "phase": ["metastatic-later-line"], "resectability": ["locally-advanced", "metastatic"], "performanceStatus": ["0-1"], "biliaryProgression": ["gemcis-alone", "other-gemcitabine"], "biliaryHer2": ["amplified-ihc-3-plus"], "priorHer2Targeted": ["none"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["zanidatamab"],
          comparator: [],
        }, true),
    ],
    "myeloma-treatment": [
      ...translate([boundPerseusAge],
        "the higher frequency of complete response or better with daratumumab in PERSEUS", {
          premiseClaimId: "mm-perseus-response",
          premiseSituation: {"cancer": "multiple-myeloma", "myelomaSetting": ["newly-diagnosed"], "myelomaTransplant": ["eligible"], "myelomaAge": ["18-70"]},
          outcome: {"endpoint": "complete-response-or-better"},
          intervention: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"],
          comparator: ["bortezomib", "lenalidomide", "dexamethasone"],
          regimen: "D-VRd then D-R vs VRd then R around transplant",
        }),
      ...translate([boundPerseusAge],
        "the higher frequency of undetectable residual disease with daratumumab in PERSEUS", {
          premiseClaimId: "mm-perseus-mrd-negative",
          premiseSituation: {"cancer": "multiple-myeloma", "myelomaSetting": ["newly-diagnosed"], "myelomaTransplant": ["eligible"], "myelomaAge": ["18-70"]},
          outcome: {"endpoint": "mrd-negativity"},
          intervention: ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"],
          comparator: ["bortezomib", "lenalidomide", "dexamethasone"],
          regimen: "D-VRd then D-R vs VRd then R around transplant",
        }),
    ],
    "hcc-treatment": [
      ...translate([boundImbrave150Cns],
        "the survival advantage of atezolizumab plus bevacizumab over sorafenib", {
          premiseClaimId: "hcc-im150-os",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["unresectable-first-line"], "childPugh": ["a"], "hccVarices": ["screened-and-managed"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["atezolizumab", "bevacizumab"],
          comparator: ["sorafenib"],
        }),
      ...translate([boundImbrave150Ecog, boundImbrave150Cns],
        "the progression-free survival advantage of atezolizumab plus bevacizumab over sorafenib", {
          premiseClaimId: "hcc-im150-pfs",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["unresectable-first-line"], "childPugh": ["a"], "hccVarices": ["screened-and-managed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["atezolizumab", "bevacizumab"],
          comparator: ["sorafenib"],
        }),
      ...translate([boundHimalayaEcog],
        "the overall survival comparison of durvalumab alone with sorafenib in HIMALAYA", {
          premiseClaimId: "hcc-durva-os",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["unresectable-first-line"], "childPugh": ["a"], "hccGiBleeding": ["none-within-year"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["durvalumab"],
          comparator: ["sorafenib"],
        }),
      ...translate([boundReflectEcog, boundReflectCns],
        "the overall survival comparison of lenvatinib with sorafenib in REFLECT", {
          premiseClaimId: "hcc-reflect-os",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["unresectable-first-line"], "childPugh": ["a"], "hccGiBleeding": ["over-28-days-to-six-months", "over-six-to-twelve-months", "none-within-year"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["lenvatinib"],
          comparator: ["sorafenib"],
        }),
      ...translate([boundImbrave050Ecog],
        "the loss of the early recurrence-free survival advantage with atezolizumab plus bevacizumab after surgery or ablation", {
          premiseClaimId: "hcc-im050-rfs",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["high-risk-after-resection", "high-risk-after-ablation"], "childPugh": ["a"]},
          outcome: {"endpoint": "recurrence-free-survival", "timeOrigin": "randomization"},
          intervention: ["atezolizumab", "bevacizumab"],
          comparator: [{"kind": "observation", "id": "active-surveillance"}],
        }),
      ...translate([boundImbrave050Ecog],
        "the uncertain overall survival finding for atezolizumab plus bevacizumab after surgery or ablation", {
          premiseClaimId: "hcc-im050-os",
          premiseSituation: {"cancer": "hcc", "performanceStatus": ["0-1"], "hccSetting": ["high-risk-after-resection", "high-risk-after-ablation"], "childPugh": ["a"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["atezolizumab", "bevacizumab"],
          comparator: [{"kind": "observation", "id": "active-surveillance"}],
        }),
    ],
    "breast-survivorship": [
      ...translate([boundP163PoemsRandomisedAge],
        "the survival comparison of chemotherapy with and without goserelin in POEMS", {
          premiseClaimId: "p163-po-os-claim",
          premiseSituation: {"cancer": "breast-cancer", "clinicalStage": ["I", "II", "III"], "phase": ["neoadjuvant", "adjuvant-after-primary-surgery"], "hormoneReceptor": ["negative"], "menopausalStatus": ["premenopausal"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "not-stated"},
          intervention: ["goserelin", {"kind": "strategy", "id": "breast-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "breast-chemotherapy"}],
          regimen: "Cyclophosphamide-containing chemotherapy with or without goserelin",
        }),
      ...translate([boundBsurvPositiveFertilityAge],
        "the live birth experience of POSITIVE participants who interrupted endocrine therapy", {
          premiseClaimId: "bsurv-positive-birth",
          premiseSituation: {"cancer": "breast-cancer", "clinicalStage": ["I", "II", "III"], "phase": ["adjuvant-after-primary-surgery", "post-neoadjuvant"], "hormoneReceptor": ["positive"], "menopausalStatus": ["premenopausal"], "fertilityGoal": ["future-pregnancy"]},
          outcome: {"endpoint": "live-birth"},
          intervention: [{"kind": "strategy", "id": "temporary-endocrine-interruption"}],
          comparator: [],
        }, true),
      ...translate([boundSoftTextAge],
        "the improvement in breast cancer-free interval with ovarian suppression added to tamoxifen in SOFT", {
          premiseClaimId: "bsurv-soft-recurrence",
          premiseSituation: {"cancer": "breast-cancer", "clinicalStage": ["I", "II", "III"], "phase": ["adjuvant-after-primary-surgery", "post-neoadjuvant"], "hormoneReceptor": ["positive"], "menopausalStatus": ["premenopausal"]},
          outcome: {"endpoint": "breast-cancer-free-interval", "timeOrigin": "randomization"},
          intervention: ["tamoxifen", {"kind": "strategy", "id": "adjuvant-ovarian-suppression"}],
          comparator: ["tamoxifen"],
        }),
    ],
    "sclc-treatment": [
      ...translate([boundAdriaticEcog],
        "the progression-free survival advantage of durvalumab after concurrent chemoradiotherapy", {
          premiseClaimId: "sclc-adriatic-pfs",
          premiseSituation: {"cancer": "limited-stage-sclc", "platinumResponse": ["complete-or-partial", "no-evidence-of-disease", "stable"], "sclcTreatmentPoint": ["after-concurrent-chemoradiotherapy"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["durvalumab"],
          comparator: [],
        }),
      ...translate([boundImpower133Ecog],
        "the survival advantage of adding atezolizumab to carboplatin and etoposide", {
          premiseClaimId: "sclc-impower-os",
          premiseSituation: {"cancer": "extensive-stage-sclc", "phase": ["metastatic-first-line"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["atezolizumab", "carboplatin", "etoposide"],
          comparator: ["carboplatin", "etoposide"],
        }),
      ...translate([boundImpower133Ecog, boundImpower133Cns],
        "the progression-free survival advantage of adding atezolizumab to carboplatin and etoposide", {
          premiseClaimId: "sclc-impower-pfs",
          premiseSituation: {"cancer": "extensive-stage-sclc", "phase": ["metastatic-first-line"], "performanceStatus": ["0-1"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["atezolizumab", "carboplatin", "etoposide"],
          comparator: ["carboplatin", "etoposide"],
        }),
      ...translate([boundImforteCns],
        "the survival advantage of adding lurbinectedin to maintenance atezolizumab", {
          premiseClaimId: "sclc-imforte-os",
          premiseSituation: {"cancer": "extensive-stage-sclc", "phase": ["metastatic-maintenance"], "platinumResponse": ["complete-or-partial", "no-evidence-of-disease", "stable"], "sclcTreatmentPoint": ["after-atezolizumab-induction"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lurbinectedin", "atezolizumab"],
          comparator: ["atezolizumab"],
        }),
      ...translate([boundImforteEcog, boundImforteCns],
        "the progression-free survival advantage of adding lurbinectedin to maintenance atezolizumab", {
          premiseClaimId: "sclc-imforte-pfs",
          premiseSituation: {"cancer": "extensive-stage-sclc", "phase": ["metastatic-maintenance"], "platinumResponse": ["complete-or-partial", "no-evidence-of-disease", "stable"], "sclcTreatmentPoint": ["after-atezolizumab-induction"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["lurbinectedin", "atezolizumab"],
          comparator: ["atezolizumab"],
        }),
      ...translate([boundNct05060016Ecog, boundNct05060016Cns],
        "the response observed with lower-dose tarlatamab after multiple lines of treatment", {
          premiseClaimId: "sclc-dellphi301-response",
          premiseSituation: {"cancer": "sclc", "phase": ["metastatic-later-line"], "platinumResponse": ["progressed"], "sclcPriorLines": ["two-or-more"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["tarlatamab"],
          comparator: [],
        }, true),
      ...translate([boundLurbinectedinBasketSclcCns],
        "the response observed with lurbinectedin after chemotherapy", {
          premiseClaimId: "sclc-basket-response",
          premiseSituation: {"cancer": "sclc", "phase": ["metastatic-later-line"], "performanceStatus": ["0-1", "2"], "platinumResponse": ["progressed"], "cnsMetastasisStatus": ["none"], "sclcPriorLines": ["one"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["lurbinectedin"],
          comparator: [],
        }, true),
    ],
    "anal-scc": [
      ...translate([boundRtog9811Renal],
        "the lower colostomy rate with mitomycin during radiotherapy than with cisplatin induction", {
          premiseClaimId: "anal-scc-rtog-colostomy",
          premiseSituation: {"cancer": "localised-anal-cancer", "clinicalStage": ["I", "II", "III"]},
          outcome: {"endpoint": "treatment-received"},
          intervention: ["mitomycin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy"}],
          comparator: ["cisplatin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy", "qualifier": "after-induction"}],
        }),
      ...translate([boundRtog9811Renal],
        "the disease-free survival advantage of the mitomycin strategy over cisplatin induction", {
          premiseClaimId: "anal-scc-rtog-dfs",
          premiseSituation: {"cancer": "localised-anal-cancer", "clinicalStage": ["I", "II", "III"]},
          outcome: {"endpoint": "disease-free-survival"},
          intervention: ["mitomycin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy"}],
          comparator: ["cisplatin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy", "qualifier": "after-induction"}],
        }),
      ...translate([boundRtog9811Renal],
        "the overall survival advantage of the mitomycin strategy over cisplatin induction", {
          premiseClaimId: "anal-scc-rtog-os",
          premiseSituation: {"cancer": "localised-anal-cancer", "clinicalStage": ["I", "II", "III"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["mitomycin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy"}],
          comparator: ["cisplatin", "fluorouracil", {"kind": "radiotherapy", "id": "definitive-radiotherapy", "qualifier": "after-induction"}],
        }),
      ...translate([boundInteraactCns],
        "the longer median survival with carboplatin and paclitaxel than with cisplatin and fluorouracil in InterAACT", {
          premiseClaimId: "anal-scc-interaact-os",
          premiseSituation: {"cancer": "metastatic-anal-cancer", "phase": ["metastatic-first-line"], "analExtent": ["inoperable-local-recurrence", "metastatic"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["carboplatin", "paclitaxel"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundInteraactCns, boundInteraactRenal],
        "the similar observed response rates with the two chemotherapy regimens in InterAACT", {
          premiseClaimId: "anal-scc-interaact-orr",
          premiseSituation: {"cancer": "metastatic-anal-cancer", "phase": ["metastatic-first-line"], "analExtent": ["inoperable-local-recurrence", "metastatic"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["carboplatin", "paclitaxel"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundNci9673Ecog, boundNci9673Cns, boundNci9673Renal],
        "the response observed with nivolumab in anal cancer", {
          premiseClaimId: "anal-scc-nci-orr",
          premiseSituation: {"cancer": "metastatic-anal-cancer", "phase": ["metastatic-later-line"], "analExtent": ["metastatic"], "analPriorPd1": ["none"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["nivolumab"],
          comparator: [],
        }, true),
      ...translate([boundKeynote158Ecog],
        "the response observed with pembrolizumab in the anal cancer cohort", {
          premiseClaimId: "anal-scc-keynote-orr",
          premiseSituation: {"cancer": "metastatic-anal-cancer", "phase": ["metastatic-later-line"], "analExtent": ["inoperable-local-recurrence", "metastatic"], "analPriorPd1": ["none"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }, true),
      ...translate([boundAnchorEcog],
        "the reduction in progression to anal cancer with treatment of high-grade lesions compared with monitoring", {
          premiseClaimId: "anal-scc-anchor-incidence",
          premiseSituation: {"cancer": "anal-hsil-precursor", "analHsilPopulation": ["hiv-age-35-plus-biopsy-confirmed"]},
          outcome: {"endpoint": "clinical-progression"},
          intervention: [{"kind": "strategy", "id": "local-hsil-treatment"}],
          comparator: [{"kind": "observation", "id": "active-monitoring"}],
        }),
    ],
    "t-cell-lymphoma": [
      ...translate([boundEchelon2Cns],
        "the progression-free survival advantage of brentuximab vedotin plus CHP over CHOP", {
          premiseClaimId: "tcl-echelon-pfs",
          premiseSituation: {"cancer": "peripheral-t-cell-lymphoma", "performanceStatus": ["0-1", "2"], "tclSetting": ["untreated-ptcl"], "tclCd30": ["positive"], "tclAge": ["18-60", "61-67", "68-80", "over-80"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["brentuximab-vedotin", "cyclophosphamide", "doxorubicin", "prednisone"],
          comparator: ["cyclophosphamide", "doxorubicin", "prednisone", "vincristine"],
        }),
      ...translate([boundEchelon2Cns],
        "the exploratory survival finding for brentuximab vedotin plus CHP compared with CHOP", {
          premiseClaimId: "tcl-echelon-os",
          premiseSituation: {"cancer": "peripheral-t-cell-lymphoma", "performanceStatus": ["0-1", "2"], "tclSetting": ["untreated-ptcl"], "tclCd30": ["positive"], "tclAge": ["18-60", "61-67", "68-80", "over-80"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["brentuximab-vedotin", "cyclophosphamide", "doxorubicin", "prednisone"],
          comparator: ["cyclophosphamide", "doxorubicin", "prednisone", "vincristine"],
        }),
      ...translate([boundPropelPralatrexateCns],
        "the response observed with pralatrexate in relapsed or refractory peripheral T-cell lymphoma", {
          premiseClaimId: "tcl-propel-orr",
          premiseSituation: {"cancer": "peripheral-t-cell-lymphoma", "tclSetting": ["relapsed-refractory-ptcl"], "tclAge": ["18-60", "61-67", "68-80", "over-80"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pralatrexate"],
          comparator: [],
        }),
      ...translate([boundMavoricEcog, boundMavoricCns],
        "the progression-free survival advantage of mogamulizumab over vorinostat in MAVORIC", {
          premiseClaimId: "tcl-mavoric-pfs",
          premiseSituation: {"cancer": "cutaneous-t-cell-lymphoma", "performanceStatus": ["0-1"], "tclSetting": ["ctcl-after-one-systemic", "ctcl-after-multiple-systemic"], "tclAge": ["18-60", "61-67", "68-80", "over-80"], "tclSkinStage": ["ib-iva", "ivb"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["mogamulizumab"],
          comparator: ["vorinostat"],
        }),
    ],
    "thymic-tumours": [
      ...translate([boundE1c99Ecog],
        "the response observed with carboplatin and paclitaxel in the thymoma cohort", {
          premiseClaimId: "tet-lemma-t-response",
          premiseSituation: {"cancer": "thymic-epithelial", "thymicHistology": ["thymoma"], "thymicSetting": ["advanced-first-line"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["carboplatin", "paclitaxel"],
          comparator: [],
        }, true),
      ...translate([boundEverolimusThymicCns],
        "the time without progression observed with everolimus after cisplatin in thymoma", {
          premiseClaimId: "tet-zucali-t-pfs",
          premiseSituation: {"cancer": "thymic-epithelial", "thymicHistology": ["thymoma"], "thymicSetting": ["after-cisplatin"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["everolimus"],
          comparator: [],
        }, true),
      ...translate([boundEverolimusThymicCns],
        "the time without progression observed with everolimus after cisplatin in thymic carcinoma", {
          premiseClaimId: "tet-zucali-c-pfs",
          premiseSituation: {"cancer": "thymic-epithelial", "thymicHistology": ["thymic-carcinoma"], "thymicSetting": ["after-cisplatin"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["everolimus"],
          comparator: [],
        }, true),
      ...translate([boundE1c97Ecog],
        "the complete response finding with octreotide and conditional prednisone after a positive octreotide scan", {
          premiseClaimId: "tet-octreotide-cr",
          premiseSituation: {"cancer": "thymic-epithelial", "thymicOctreotideScan": ["positive"]},
          outcome: {"endpoint": "complete-response"},
          intervention: [{"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "octreotide"}, {"kind": "drug", "id": "prednisone", "qualifier": "added for stable disease"}],
          comparator: [],
        }, true),
    ],
    "cup-treatment": [
      ...translate([boundCupiscoEcog, boundCupiscoCns],
        "the progression-free survival advantage of molecularly guided therapy after platinum induction in CUPISCO", {
          premiseClaimId: "cup-updated",
          premiseSituation: {"cancer": "cancer-of-unknown-primary", "cupPattern": ["non-squamous"], "cupCourse": ["controlled"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: [{"kind": "strategy", "id": "cup-molecularly-guided-treatment"}],
          comparator: [{"kind": "strategy", "id": "cup-continue-platinum"}],
        }),
    ],
  },
});
