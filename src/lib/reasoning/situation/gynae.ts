const OVARIAN = ["ovarian"] as const;

export const gynae = {
  firstLineBevacizumab: { values: ["given", "not-given"], cancers: OVARIAN },
  ovarianGrade: { values: ["high-grade", "low-grade"], cancers: OVARIAN },
  /** Surgical entry criterion for stage III PRIMA (NCT02655016). Stage IV was eligible regardless. */
  ovarianSurgery: { values: ["upfront-complete", "upfront-residual", "interval", "inoperable"], cancers: OVARIAN },
  // Time to recurrence after adjuvant chemotherapy differs across first-line trials.
  endometrialHistory: { values: ["untreated", "adjuvant-under-6m", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m",
    "progression-after-platinum-no-prior-pd-or-vegf", "prior-pd-or-vegf", "other"], cancers: ["endometrial"] },
  // The cervical CPS cut is below the breast cancer cut. A score below ten cannot decide it.
  cervicalCps: { values: ["below-1", "1-or-more"], cancers: ["cervical"] },
  // Use the edition each report used. Do not translate a later FIGO stage automatically.
  cervicalFigo2014: { values: ["ib2-iib-node-positive", "iii-iva", "other"], cancers: ["cervical"] },
  cervicalFigo2008: { values: ["ib1-node-positive", "ib2-iib", "iiib", "iva", "other"], cancers: ["cervical"] },
  // Recurrent ovarian cancer. Platinum sensitivity is the child cancer. Leave an untested or inconclusive assay open.
  /** FOLR1 immunohistochemistry. MIRASOL and SORAYA both required at least 75% of viable tumour cells at 2+ staining intensity or stronger. */
  folateReceptorAlpha: { values: ["high", "not-high"], cancers: OVARIAN },
  /** HER2 immunohistochemistry on the ovarian tumour. DESTINY-PanTumor02 enrolled IHC 3+ and IHC 2+ and reported them separately. */
  ovarianHer2: { values: ["ihc-3-plus", "ihc-2-plus", "ihc-1-plus-or-0"], cancers: OVARIAN },
  /** A PARP inhibitor at any earlier point. SOLO2, ARIEL3 and NOVA excluded it, and OReO required it. */
  priorParpInhibitor: { values: ["exposed", "naive"], cancers: OVARIAN },
  /** Bevacizumab at any earlier point. SORAYA and ROSELLA required it, and MIRASOL allowed it. */
  priorBevacizumab: { values: ["given", "not-given"], cancers: OVARIAN },
  // Use the specialist's initial classification. PSTT and ETT are staged without the GTN score.
  gtnSetting: { values: ["low", "upper-low", "adverse", "high", "induction", "pstt-local", "pstt-spread", "other"], cancers: ["gestational-trophoblastic"] },
  gtnCourse: { values: ["untreated", "switch-from-mtx", "switch-from-act", "primary-mtx", "escalate", "after-ema-co", "after-platinum", "other"], cancers: ["gestational-trophoblastic"] },
  gtnInterval: { values: ["short", "long"], cancers: ["gestational-trophoblastic"] },
  // Vulvar cancer. Melanoma and Bartholin gland tumours sit below the same cancer record, so cell type stays explicit.
  vulvarHistology: { values: ["squamous", "other"], cancers: ["vulvar"] },
  vulvarSetting: { values: ["early-groin-staging", "node-positive-after-groin-surgery", "locally-advanced-unresectable", "recurrent-or-metastatic", "other"], cancers: ["vulvar"] },
  vulvarEarlyTumour: { values: ["unifocal-under-4cm-nodes-clear", "other"], cancers: ["vulvar"] },
  vulvarSentinelNode: { values: ["not-done", "negative", "micrometastasis", "macrometastasis"], cancers: ["vulvar"] },
  vulvarPriorDrugTreatment: { values: ["none", "previous-drug-treatment"], cancers: ["vulvar"] },
} as const;
