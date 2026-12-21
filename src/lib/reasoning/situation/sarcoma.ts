export const sarcoma = {
  // Adult soft-tissue sarcoma. Record high-grade myxoid disease separately for the preoperative trial.
  // A generic HLA-A*02 result does not establish an eligible allele. Omit untested markers.
  stsHistology: { values: ["leiomyosarcoma", "liposarcoma", "high-grade-myxoid-liposarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour"], cancers: ["sarcoma"] },
  stsSetting: { values: ["high-risk-limb-trunk", "resectable-retroperitoneal", "advanced-first-line", "advanced-after-chemotherapy", "advanced-after-anthracycline-and-another"], cancers: ["sarcoma"] },
  stsHla: { values: ["eligible-a02", "ineligible"], cancers: ["sarcoma"] },
  stsMageA4: { values: ["positive", "negative"], cancers: ["sarcoma"] },
  stsPriorBackbone: { values: ["anthracycline-or-ifosfamide", "neither"], cancers: ["sarcoma"] },
  stsAngiogenesisInhibitor: { values: ["naive", "exposed"], cancers: ["sarcoma"] },
  // Bone sarcomas. The two post-VIDE randomisations had different eligibility and control treatments.
  boneSarcomaSetting: { values: ["localised-at-diagnosis", "metastatic-at-diagnosis", "localised-after-map-and-surgery",
    "high-risk-localised-after-vide", "lung-or-pleura-only-after-vide-vai", "progressive-metastatic-after-chemotherapy", "other"], cancers: ["osteosarcoma", "ewing-sarcoma"] },
  /** Viable tumour in the resection specimen after preoperative MAP, as classified in EURAMOS-1. */
  osteosarcomaResponse: { values: ["under-10-percent-viable", "at-least-10-percent-viable"], cancers: ["osteosarcoma"] },
  /** Age at diagnosis and completeness of resection for a mifamurtide discussion. */
  osteosarcomaMtpGroup: { values: ["age-2-to-30-complete-resection", "outside-group"], cancers: ["osteosarcoma"] },
  /** Progressive disease populations in the two targeted therapy studies. */
  boneSarcomaAge: { values: ["under-12", "12-to-17", "adult"], cancers: ["osteosarcoma", "ewing-sarcoma"] },
  // Kaposi sarcoma. The type of disease comes first: each has its own evidence, and a transplant patient must not be
  // offered what was studied in people with intact immunity or with HIV.
  ksType: { values: ["hiv-associated", "transplant-related", "classic", "endemic", "other-iatrogenic"], cancers: ["kaposi-sarcoma"] },
  /** AIDS Clinical Trials Group tumour stage, used in HIV-associated disease. */
  ksStage: { values: ["t0", "t1"], cancers: ["kaposi-sarcoma"] },
  /** Whether antiretroviral therapy is only now starting, or the sarcoma has persisted or grown despite it. */
  ksArt: { values: ["starting", "persisting-or-progressing"], cancers: ["kaposi-sarcoma"] },
  /** How widespread classic or endemic disease is. */
  ksExtent: { values: ["localised", "extensive"], cancers: ["kaposi-sarcoma"] },
  /** Whether a systemic treatment has been given for the sarcoma before. */
  ksPriorSystemic: { values: ["none", "given"], cancers: ["kaposi-sarcoma"] },
  /** Which organ was transplanted; the sirolimus evidence is in kidney recipients. */
  ksGraft: { values: ["kidney", "liver", "lung", "other-organ"], cancers: ["kaposi-sarcoma"] },
} as const;
