const GBM = ["brain-tumours"] as const;

export const cns = {
  // CE.6 used 65 for eligibility. Fitness is a separate clinical assessment.
  mgmtMethylation: { values: ["methylated", "unmethylated", "indeterminate"], cancers: GBM },
  gbmAgeGroup: { values: ["under-65", "65-or-older"], cancers: GBM, exhaustive: true },
  /** EF-14 randomised only after chemoradiation, excluding progressive disease. */
  gbmSetting: { values: ["initial", "maintenance-without-progression"], cancers: GBM },
  // IDH-mutant astrocytoma and oligodendroglioma (src/data/reasoning/idh-mutant-glioma).
  /** WHO CNS grade. No trial in the slice enrolled grade 4 astrocytoma. */
  idhgGrade: { values: ["2", "3", "4"], cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  /** Treatment since diagnosis. The trials in the slice enrolled people who had had surgery or biopsy only. */
  idhgPriorTherapy: { values: ["surgery-only", "radiotherapy-or-chemotherapy"], cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  /** Whether tumour remains or has come back after surgery, which INDIGO required. */
  idhgTumourRemaining: { values: ["residual-or-recurrent", "none-visible"], cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  /** Whether the treating team judges that radiotherapy or chemotherapy can wait. */
  idhgTreatmentNeed: { values: ["can-wait", "needed-now"], cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  /** High risk as RTOG 9802 drew it: 40 or over, or under 40 without a gross total removal. */
  idhgRisk: { values: ["high-risk", "lower-risk"], cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
} as const;
