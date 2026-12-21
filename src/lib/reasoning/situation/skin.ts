const BCC = ["basal-cell-carcinoma"] as const;
const MELANOMA = ["melanoma"] as const;

export const skin = {
  /** Local BCC risk is a clinical assessment incorporating site, size, borders, histology and host factors. */
  bccRisk: { values: ["low", "high"], cancers: BCC },
  bccSubtype: { values: ["superficial", "nodular", "other"], cancers: BCC },
  bccPresentation: { values: ["primary", "recurrent"], cancers: BCC },
  bccSite: { values: ["face", "other-head-neck", "elsewhere"], cancers: BCC },
  /** BAD R18 limits nonsurgical alternatives to people who cannot have or decline standard excision. */
  bccExcision: { values: ["suitable-and-accepted", "unsuitable-or-declined"], cancers: BCC },
  /**
   * How stage III nodal disease was found: clinically detectable (palpable or on imaging, and biopsied), as NADINA and
   * S1801 required, or only microscopically in a sentinel node. The adjuvant trials admitted both.
   */
  melanomaNodalPresentation: { values: ["clinically-detected", "sentinel-node-only"], cancers: MELANOMA },
  /** Where the primary arose. Acral melanoma counts as cutaneous here. Trials that exclude only uveal disease admit mucosal. */
  melanomaPrimary: { values: ["cutaneous", "unknown-primary", "mucosal", "uveal"], cancers: MELANOMA },
  // Cutaneous squamous cell and Merkel cell carcinoma (src/data/reasoning/cutaneous-scc-merkel).
  /** Where a skin squamous cell carcinoma stands: removed and irradiated but high risk, about to be operated on, or advanced. */
  csccSetting: { values: ["high-risk-resected-irradiated", "resectable-before-surgery", "locally-advanced-not-curable", "recurrent-or-metastatic", "other"], cancers: ["cutaneous-scc"] },
  mccSetting: { values: ["completely-resected", "recurrent-locally-advanced", "metastatic"], cancers: ["merkel-cell-carcinoma"] },
  /** Systemic therapy already given for advanced Merkel cell carcinoma. */
  mccPriorSystemic: { values: ["none", "chemotherapy"], cancers: ["merkel-cell-carcinoma"] },
  // Uveal melanoma (src/data/reasoning/uveal-melanoma).
  /** Whether the tumour is confined to the eye or has spread. */
  umSetting: { values: ["primary-localised", "metastatic"], cancers: ["uveal-melanoma"] },
  /** COMS size class. Medium is 2.5 to 10 mm in height and no more than 16 mm across; the slice cites no trial of the others. */
  umTumourSize: { values: ["small", "medium", "large"], cancers: ["uveal-melanoma"] },
  /** HLA-A*02:01 on tissue typing, which tebentafusp requires. */
  umHlaA0201: { values: ["positive", "negative"], cancers: ["uveal-melanoma"] },
  /** Where spread disease is. "liver-predominant" allows limited disease elsewhere, as FOCUS and CHOPIN did. */
  umLiverSpread: { values: ["liver-only", "liver-predominant", "widespread-outside-liver"], cancers: ["uveal-melanoma"] },
  /** How much of the liver the metastases replace; the liver-directed trials excluded more than half. */
  umLiverInvolvement: { values: ["half-or-less", "more-than-half"], cancers: ["uveal-melanoma"] },
  /** Treatment already given for spread disease. */
  umPriorTherapy: { values: ["untreated", "previously-treated"], cancers: ["uveal-melanoma"] },
} as const;
