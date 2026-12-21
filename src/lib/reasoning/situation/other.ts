export const other = {
  // The CUP team establishes the pattern. A predicted primary alone cannot set it.
  cupPattern: { values: ["workup", "axillary", "peritoneal", "neck", "colon", "local", "midline", "nec", "net", "non-squamous", "other-unfavourable", "other"], cancers: ["cancer-of-unknown-primary"] },
  cupCourse: { values: ["first", "controlled", "progression", "progression-no-alternative", "prior-no-alternative", "no-alternative", "unfit", "other"], cancers: ["cancer-of-unknown-primary"] },
  cupChemotherapy: { values: ["yes", "no"], cancers: ["cancer-of-unknown-primary"] },
  cupMarker: { values: ["msi", "tmb-high", "tmb-study", "ntrk", "ret", "braf", "her2", "protocol", "other"], cancers: ["cancer-of-unknown-primary"] },
  // Use the paediatric team's risk assessment. A relapse supersedes the original treatment phase.
  nblSetting: { values: ["infant", "local", "intermediate", "high", "relapse", "other"], cancers: ["neuroblastoma"] },
  nblPhase: { values: ["induction", "consolidation", "immunotherapy", "after-antibody", "other"], cancers: ["neuroblastoma"] },
  nblPostAntibodyResponse: { values: ["partial-or-better", "less"], cancers: ["neuroblastoma"] },
} as const;
