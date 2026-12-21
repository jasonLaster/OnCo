const DLBCL = ["dlbcl"] as const;
const MYELOMA = ["multiple-myeloma"] as const;
const CLL = ["cll"] as const;
const AML = ["aml"] as const;

export const heme = {
  /*
   * Added for diffuse large B-cell lymphoma (src/data/reasoning/dlbcl-treatment), the first haematologic slice. Lymphoma
   * is staged by the line of treatment and by when the last one failed, not by receptor status or pathologic stage.
   */
  /** Line of systemic therapy the statement is about: first-line treatment, the line after one failure, or after two or more. */
  dlbclLine: { values: ["first-line", "second-line", "third-line-or-later"], cancers: DLBCL },
  /** International Prognostic Index at diagnosis. POLARIX enrolled the intermediate and high-risk groups. */
  dlbclIpi: { values: ["0-1", "2", "3-5"], cancers: DLBCL },
  /** When first-line therapy failed. The second-line CAR T-cell trials took the first two values; late relapse was excluded. */
  dlbclRelapseTiming: { values: ["primary-refractory", "relapse-within-12-months", "relapse-after-12-months"], cancers: DLBCL },
  /** Fit for high-dose chemotherapy with autologous stem-cell transplantation, as each trial defined it. */
  transplantEligibility: { values: ["eligible", "ineligible"], cancers: DLBCL },
  /** Cell of origin by gene-expression profiling unless a claim says immunohistochemistry (Hans algorithm); the two disagree. */
  dlbclCellOfOrigin: { values: ["abc", "gcb", "unclassified"], cancers: DLBCL },
  /** CD19 CAR T-cell therapy given before the treatment the statement is about. */
  priorCarT: { values: ["given", "not-given"], cancers: DLBCL },
  // Myeloma. Each prior-line count can sit in more than one trial's entry window.
  myelomaSetting: { values: ["newly-diagnosed", "relapsed-refractory"], cancers: MYELOMA },
  myelomaTransplant: { values: ["eligible", "ineligible", "deferred"], cancers: MYELOMA },
  myelomaAge: { values: ["18-70", "71-79", "80", "over-80"], cancers: MYELOMA },
  myelomaFrailty: { values: ["fit-or-intermediate", "frail"], cancers: MYELOMA },
  priorMyelomaLines: { values: ["one", "two", "three", "four", "five-or-more"], cancers: MYELOMA },
  lenalidomideRefractory: { values: ["yes", "no"], cancers: MYELOMA },
  // All three classes means a proteasome inhibitor, an immunomodulatory drug and an anti-CD38 antibody.
  myelomaExposure: { values: ["pi-imid-only", "triple-class", "triple-class-refractory", "other"], cancers: MYELOMA },
  lastRegimenRefractory: { values: ["yes", "no"], cancers: MYELOMA },
  priorBcma: { values: ["none", "car-t", "adc", "car-t-and-adc", "bispecific-or-other"], cancers: MYELOMA },
  // Chronic lymphocytic leukaemia. The first-line trials split on fitness for chemoimmunotherapy and on TP53; the
  // relapsed trials on which targeted drug came before. Cardiac and atrial fibrillation risk are not dimensions:
  // `cardiacFunction` is reserved for the safety gates, and the cardiac trade-offs are carried by safety claims.
  cllLine: { values: ["first-line", "relapsed-refractory"], cancers: CLL },
  /** CLL13 and FLAIR enrolled people fit for chemoimmunotherapy; CLL14, GLOW and ELEVATE-TN enrolled older people or those with coexisting conditions. */
  cllFitness: { values: ["fit-for-chemoimmunotherapy", "older-or-comorbid"], cancers: CLL },
  /** Deletion 17p or a TP53 mutation. CLL13 and GLOW excluded them; SEQUOIA treated them in a separate group. */
  cllTp53Status: { values: ["intact", "del17p-or-tp53-mutated"], cancers: CLL },
  cllIghvStatus: { values: ["mutated", "unmutated"], cancers: CLL },
  /** What the person has already had: ALPINE and ELEVATE-RR excluded a prior BTK inhibitor, MURANO and BRUIN CLL-322 excluded prior venetoclax. */
  cllPriorTargeted: { values: ["targeted-therapy-naive", "btk-inhibitor-exposed", "venetoclax-exposed", "btk-inhibitor-and-venetoclax-exposed"], cancers: CLL },
  // Acute myeloid leukaemia. Fitness for intensive induction reuses `treatmentFitness`; IDH1 reuses `idh1Mutation`.
  /** Where in treatment the person is: VIALE-A, AGILE and QuANTUM-First began at diagnosis, QUAZAR AML-001 in first remission, ADMIRAL and AUGMENT-101 at relapse or refractory disease. */
  amlSetting: { values: ["newly-diagnosed", "first-remission", "relapsed-refractory"], cancers: AML },
  /** CPX-351 Study 301 enrolled newly diagnosed high-risk or secondary disease; the other first-line trials did not select on it. */
  amlOrigin: { values: ["de-novo", "high-risk-or-secondary"], cancers: AML },
  /** RATIFY enrolled FLT3 ITD or tyrosine kinase domain mutations, QuANTUM-First only ITD, and PARADIGM excluded FLT3 mutations. */
  flt3Status: { values: ["itd-positive", "tkd-only", "wild-type"], cancers: AML },
  /** AUGMENT-101 enrolled relapsed or refractory KMT2A-rearranged acute leukaemia in one cohort and NPM1-mutated AML in another. */
  kmt2aNpm1Status: { values: ["kmt2a-rearranged", "npm1-mutated", "neither"], cancers: AML },
  /** QUAZAR AML-001 enrolled people in first remission who were not candidates for stem-cell transplantation. */
  amlTransplantCandidate: { values: ["candidate", "not-candidate"], cancers: AML },
  flSetting: { values: ["advanced-untreated-needing-treatment", "untreated-other", "relapsed-after-one-line", "relapsed-after-two-or-more-lines"], cancers: ["follicular-lymphoma"] },
  flRituximab: { values: ["previously-treated-not-refractory", "refractory", "not-given"], cancers: ["follicular-lymphoma"] },
  flPriorChemoimmunotherapy: { values: ["anti-cd20-and-alkylator", "other"], cancers: ["follicular-lymphoma"] },
  mclLine: { values: ["first-line", "relapsed-refractory"], cancers: ["mantle-cell-lymphoma"] },
  mclFrontlineGroup: { values: ["age-18-to-65-transplant-fit", "age-65-or-older-without-planned-transplant", "other"], cancers: ["mantle-cell-lymphoma"] },
  mclPriorTargeted: { values: ["no-btk-or-bcl2-inhibitor", "bcl2-inhibitor-only", "covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors", "other-btk-inhibitor"], cancers: ["mantle-cell-lymphoma"] },
  // Classical Hodgkin lymphoma. Risk groups and interim PET use the named trial criteria.
  chlSetting: { values: ["ghsg-favourable", "eortc-favourable", "eortc-unfavourable", "advanced-untreated", "advanced-after-abvd", "high-risk-post-asct", "relapse-after-asct", "relapsed-asct-ineligible", "other"], cancers: ["hodgkin-lymphoma"] },
  chlAge: { values: ["under-12", "12-14", "15", "16-17", "18-60", "61-70", "71-75", "over-75"], cancers: ["hodgkin-lymphoma"] },
  chlPetAfterAbvd: { values: ["negative", "positive", "not-assessed"], cancers: ["hodgkin-lymphoma"] },
  chlPriorCheckpoint: { values: ["none", "exposed"], cancers: ["hodgkin-lymphoma"] },
  chlPriorBv: { values: ["none", "responded", "did-not-respond"], cancers: ["hodgkin-lymphoma"] },
  // Acute lymphoblastic leukaemia (src/data/reasoning/all-treatment).
  /** Where a person is in treatment: before first therapy, in consolidation after remission, or after relapse or failure. */
  allSetting: { values: ["newly-diagnosed", "consolidation", "relapsed-refractory"], cancers: ["all-leukemia"] },
  allLineage: { values: ["b-cell", "t-cell"], cancers: ["all-leukemia"] },
  /** Philadelphia chromosome or BCR::ABL1. Leave an untested result open. */
  allPhStatus: { values: ["ph-negative", "ph-positive"], cancers: ["all-leukemia"] },
  /** Measurable residual disease after intensification, on the test the trial used. */
  allMrd: { values: ["negative", "positive"], cancers: ["all-leukemia"] },
  /** Age bands cut at the limits the leukaemia trials enrolled between. */
  allAge: { values: ["under-1", "1-to-2", "3-to-17", "18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"], cancers: ["all-leukemia"] },
  // Chronic phase is a corpus subtype. These are decision points, not stages.
  cmlSetting: { values: ["newly-diagnosed", "resistant-or-intolerant-after-one", "resistant-or-intolerant-after-multiple", "considering-discontinuation"], cancers: ["cml"] },
  cmlMutation: { values: ["t315i", "v299l", "neither"], cancers: ["cml"] },
  // EURO-SKI required ≥3 years without TKI failure and ≥1 year of confirmed deep response.
  // The overlapping STIM1 group also had ≥2 years of undetectable disease on imatinib.
  cmlTfrHistory: { values: ["euro-ski", "euro-ski-and-stim1", "insufficient"], cancers: ["cml"] },
  cmlMonitoring: { values: ["available", "unavailable"], cancers: ["cml"] },
  /** Myelofibrosis prognostic risk group (IPSS or DIPSS) as the trials enrolled by it. */
  mfRisk: { values: ["low", "intermediate-1", "intermediate-2", "high"], cancers: ["primary-myelofibrosis"] },
  /** Platelet count in thousand millions per litre, cut where myelofibrosis trials and labels cut it. */
  mfPlatelets: { values: ["below-50", "50-to-99", "100-or-more"], cancers: ["primary-myelofibrosis"] },
  mfAnaemia: { values: ["anaemic", "not-anaemic"], cancers: ["primary-myelofibrosis"] },
  /** Whether a JAK inhibitor has been given before. */
  mfPriorJak: { values: ["naive", "exposed"], cancers: ["primary-myelofibrosis"] },
  pvRisk: { values: ["low", "high"], cancers: ["polycythaemia-vera"] },
  /** Standing on hydroxyurea: never or briefly given, working, or failed or not tolerated. */
  pvHydroxyurea: { values: ["naive", "responding", "resistant-or-intolerant"], cancers: ["polycythaemia-vera"] },
  pvSpleen: { values: ["enlarged", "not-enlarged"], cancers: ["polycythaemia-vera"] },
  /** Whether phlebotomy is still needed to hold the haematocrit down. */
  pvPhlebotomy: { values: ["dependent", "not-dependent"], cancers: ["polycythaemia-vera"] },
  /** Confirmed IgM Waldenström disease only. Observation requires preserved blood production and no critical IgM elevation. */
  wmSetting: { values: ["asymptomatic-observation", "symptomatic-first-line", "relapsed-before-covalent-btk", "relapsed-after-covalent-btk"], cancers: ["waldenstrom"] },
  /** An untested tumour has no value here. ASPEN randomised the L265P group only. */
  wmMyd88: { values: ["l265p", "wild-type", "other-mutation"], cancers: ["waldenstrom"] },
  // T-cell lymphoma. Omit CD30 when untested. Count systemic treatments separately from skin radiation.
  tclSetting: { values: ["untreated-ptcl", "first-consolidation", "relapsed-refractory-ptcl", "ctcl-after-radiation-only", "ctcl-after-one-systemic", "ctcl-after-multiple-systemic"], cancers: ["peripheral-t-cell-lymphoma"] },
  tclCd30: { values: ["positive", "negative"], cancers: ["peripheral-t-cell-lymphoma"] },
  tclAge: { values: ["under-18", "18-60", "61-67", "68-80", "over-80"], cancers: ["peripheral-t-cell-lymphoma"] },
  tclTransplant: { values: ["eligible", "ineligible"], cancers: ["peripheral-t-cell-lymphoma"] },
  tclHistology: { values: ["ptcl-nos", "tfh", "alk-negative-alcl", "alk-positive-alcl", "other"], cancers: ["peripheral-t-cell-lymphoma"] },
  tclSkinStage: { values: ["ia", "ib-iva", "ivb"], cancers: ["cutaneous-t-cell-lymphoma"] },
  tclBexarotene: { values: ["received", "intolerant", "neither"], cancers: ["cutaneous-t-cell-lymphoma"] },
  // Primary CNS lymphoma. Age and fitness are independent. Induction history matters at consolidation.
  pcnslSetting: { values: ["untreated", "consolidation", "relapsed-refractory"], cancers: ["primary-cns-lymphoma"] },
  pcnslAge: { values: ["under-18", "18-59", "60", "61-64", "65", "66-70", "71-75", "over-75"], cancers: ["primary-cns-lymphoma"] },
  pcnslFitness: { values: ["transplant-fit", "methotrexate-without-transplant", "unfit-for-methotrexate"], cancers: ["primary-cns-lymphoma"] },
  pcnslInduction: { values: ["matrix", "mtx-ara-c", "r-mtx-ara-c", "r-mbvp-r-ara-c", "mtr-ara-c", "r-mpv", "mtx-with-or-without-ifosfamide"], cancers: ["primary-cns-lymphoma"] },
  pcnslResponse: { values: ["partial-or-complete", "stable", "progression"], cancers: ["primary-cns-lymphoma"] },
} as const;
