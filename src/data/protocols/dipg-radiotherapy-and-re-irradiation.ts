import { protocol } from "./helpers";

/*
 * Radiotherapy at diagnosis and re-irradiation at progression for diffuse intrinsic pontine glioma.
 *
 * What was read, and how (all on 30 November 2026, fetched raw with curl and read as text):
 * - NCI PDQ, Childhood Astrocytomas, Other Gliomas, and Glioneuronal/Neuronal Tumors Treatment, health professional
 *   version, the page dated "Updated: April 14, 2025" (HTML, full text). It is the anchor: the only national summary
 *   read that states a standard, a dose range and a position on re-irradiation for this tumour, with levels of evidence.
 * - Zaghloul 2022, Janssens 2017, Amsbaugh 2019 and the SIOPE radiation oncology working group's 2020 rapid review:
 *   abstracts only, from the Europe PMC REST API.
 * Every DOI was resolved through Crossref and its title checked. Quotes are copied from the raw text with line breaks
 * and doubled spaces joined and nothing else changed. The PDQ says "can be considered" of re-irradiation, and so does
 * this record. No European or UK guideline with graded recommendations for DIPG radiotherapy was read; the CCLG
 * guidance belongs to the geography facet of the same deep dive.
 */
export const dipgRadiotherapyAndReIrradiation = protocol({
  id: "dipg-radiotherapy-and-re-irradiation",
  name: "Radiotherapy at diagnosis and re-irradiation at progression in diffuse intrinsic pontine glioma",
  aka: ["DIPG radiotherapy protocol", "re-irradiation for DIPG", "pontine glioma radiotherapy dose and fractionation", "diffuse midline glioma radiotherapy"],
  domain: "radiotherapy",
  tldr: "Radiotherapy to the pons is the standard first treatment for diffuse intrinsic pontine glioma: once a day for about six weeks, or a shorter course over about three weeks that gave similar survival in a randomised trial. If the tumour grows again after a response, a second, shorter course can be considered, and in studies it eased symptoms in most children who had it.",
  simple: "The main treatment is radiotherapy aimed at the tumour, given every weekday for three to six weeks. It usually helps for some months. If the tumour grows back, a second short course of radiotherapy is sometimes given, and it often helps symptoms again.",
  summary: "The NCI summary is the anchor. It states that standard treatment for a diffuse midline glioma centred in the pons is radiotherapy to the involved site, at a conventional dose of 54 to 60 Gy in single daily fractions, and that for these children radiotherapy alone can be considered the standard of care. The child's own radiotherapy team's plan comes first; this page is for understanding it.\n\nFractionation. The NCI summary describes hypofractionated radiotherapy as giving survival comparable with conventional fractionation, possibly with less treatment burden, and cites the randomised evidence at level A1. In that trial of 253 children, 39 Gy in 13 fractions and 45 Gy in 15 were each non-inferior to 54 Gy in 30, and the authors advised more caution with 45 Gy in 15 in children aged 2 to 5. Twice-daily (hyperfractionated) schedules and radiosensitising drugs did not improve outcome. The European paediatric radiotherapy group, in a review written for times of reduced capacity, advised short iso-effective courses only for selected patients.\n\nReading the scan afterwards. Radiation-induced change can mimic progression a few months after treatment, and the summary asks for care in telling the two apart before more treatment is judged.\n\nRe-irradiation. The summary says re-irradiation has been shown to prolong survival and can be considered at progression in children who had an initial response. The matched-cohort study behind that statement required at least three months since the first course, and the one dose-finding trial preferred 24 Gy in 12 fractions. All of the survival evidence is non-randomised.\n\nWhat is not part of the standard. No chemotherapy or immunotherapy added to radiotherapy has led to long-term survival, and for infants radiotherapy is generally omitted.",
  asOf: "2026-11-30",
  setting: {
    who: ["multidisciplinary-team", "doctor", "radiographer", "anaesthetist", "patient-or-carer"],
    where: ["radiotherapy-department", "outpatient-clinic"],
  },
  population: "Children and young people with a diffuse midline glioma centred in the pons (diffuse intrinsic pontine glioma), diagnosed on imaging with or without biopsy. The NCI summary gives the same starting dose (at least 54 Gy) for H3 K27-altered tumours of the thalamus and spinal cord, but its hypofractionation and re-irradiation statements are about pontine tumours. Infants are an exception: the summary says radiotherapy is generally omitted for them. Doses and fields are set by the treating team.",
  trigger: "A new diagnosis of diffuse intrinsic pontine glioma, or clinical or radiological progression after a response to the first course of radiotherapy.",
  steps: [
    {
      action: "Plan focal radiotherapy to the tumour as the standard first treatment",
      why: "It is the one treatment shown to help, and it gives most children a period of improvement.",
      source: "nci-pdq",
      quote: "Standard treatment for children with diffuse midline gliomas centered in the pons is radiation therapy to the involved site.",
    },
    {
      action: "Prescribe a conventional course of 54 to 60 Gy in single daily fractions, or discuss a hypofractionated course with the family",
      why: "The conventional dose is the long-standing reference; the shorter course gave similar survival and halves the number of visits.",
      source: "nci-pdq",
      quote: "The conventional dose of radiation ranges between 54 Gy and 60 Gy, given locally to the primary tumor site in single daily fractions.",
    },
    {
      action: "Where a shorter course is chosen, use a schedule tested in the randomised trials, and take more care with 45 Gy in 15 fractions in children aged 2 to 5",
      why: "Two short schedules were non-inferior to six weeks, but younger children did less well on the higher of the two.",
      source: "zaghloul-2022",
      quote: "The young age superiority was lost with a higher hypofractionated radiation therapy dose, necessitating more caution in applying 45 Gy in 15 fractions in younger children (2-5 years of age).",
    },
    {
      action: "Do not add chemotherapy to radiotherapy outside a clinical trial",
      why: "No drug added to radiotherapy has led to long-term survival, so a trial is the place for anything extra.",
      source: "nci-pdq",
      quote: "No chemotherapy (including neoadjuvant, concurrent, postradiation chemotherapy) or immunotherapy strategy, when added to radiation therapy, has led to long-term survival for children with DIPGs.",
      grade: "Level of evidence B4",
    },
    {
      action: "For an infant, discuss leaving radiotherapy out",
      why: "Radiation to a very young brain carries particular harm, though the summary says the chemotherapy-only alternative lacks published support.",
      source: "nci-pdq",
      quote: "However, similar to the treatment of other brain tumors, radiation therapy is generally omitted for infants with DIPGs, and chemotherapy-only approaches are used.",
    },
    {
      action: "Read a worse scan in the months after radiotherapy with care before calling it progression",
      why: "The radiation itself can cause changes that look like growth and then settle.",
      source: "nci-pdq",
      quote: "Radiation-induced changes may occur a few months after the completion of radiation therapy and may mimic tumor progression.",
    },
    {
      action: "At progression after an initial response, consider re-irradiation",
      why: "A second course improved symptoms in most children in the studies and was associated with longer survival; no grade 4 or 5 toxicity was recorded, and one grade 3 event occurred in the dose-finding trial.",
      source: "nci-pdq",
      quote: "For patients with DIPG, reirradiation has been shown to prolong survival and can be considered at progression in children who have had an initial response to radiation therapy.",
    },
    {
      action: "Allow at least three months between the end of the first course and re-irradiation",
      why: "That was the interval the matched-cohort study required, and the benefit was larger the later the tumour returned.",
      source: "janssens-2017",
      quote: "An interval of ≥3 months after upfront radiotherapy was required before re-irradiation.",
    },
    {
      action: "Choose the re-irradiation dose with the dose-finding trial in view",
      why: "Three doses were compared for benefit against toxicity and the lowest came out best.",
      source: "amsbaugh-2019",
      quote: "Utility analysis suggests that a regimen of 24 Gy in 12 fractions is preferred.",
    },
    {
      action: "Do not biopsy at progression as a routine",
      why: "The summary says it is neither necessary nor recommended in most cases, and reserves it for when radiation damage is a possible explanation.",
      source: "nci-pdq",
      quote: "In most cases of diffuse midline gliomas centered in the pons (diffuse intrinsic pontine glioma [DIPG]), biopsy at the time of clinical or radiological progression is neither necessary nor recommended.",
    },
  ],
  bestInClass: {
    statement: "Focal radiotherapy to the tumour, 54 to 60 Gy in daily fractions, is the standard stated by the NCI summary. A hypofractionated course is described as comparable by the same summary, at level of evidence A1, and by a randomised non-inferiority trial of 253 children; the European paediatric radiotherapy group, writing about capacity shortages, would reserve short courses for selected patients, so the two bodies differ in emphasis and both positions are given. Re-irradiation at progression is something the NCI says can be considered, on non-randomised evidence.",
    sources: ["nci-pdq", "zaghloul-2022", "siope-rt-2020", "janssens-2017"],
  },
  variants: [
    {
      name: "Hypofractionated first course: 39 Gy in 13 fractions",
      differs: "Thirteen treatments over about two and a half weeks in place of thirty over six.",
      evidence: "Non-inferior to 54 Gy in 30 fractions for survival at 18 months in a randomised trial of 253 children (median survival 9.6 against 8.7 months), with similar acute and late side effects.",
      sources: ["zaghloul-2022"],
    },
    {
      name: "Hypofractionation only for selected patients (SIOPE radiation oncology working group)",
      differs: "Treats the short course as an option for selected patients with a predicted poor prognosis when radiotherapy capacity is short, and otherwise keeps current standards.",
      evidence: "A rapid review with expert discussion, written for the COVID-19 pandemic and other crises; read as an abstract only.",
      sources: ["siope-rt-2020"],
    },
    {
      name: "Re-irradiation at 24 Gy in 12 fractions",
      differs: "The lowest of the three doses tested in the one prospective dose-finding trial.",
      evidence: "Twelve patients across three dose levels; all six at 24 Gy improved in at least two of three efficacy domains, and one patient at the highest dose had grade 3 acute toxicity.",
      sources: ["amsbaugh-2019"],
    },
  ],
  grades: [
    { claim: "Hypofractionated radiotherapy gives survival comparable with conventional fractionation", grade: "Level of evidence A1", source: "nci-pdq", quote: "This technique results in survival rates comparable with conventional fractionated radiation therapy techniques, possibly with less treatment burden." },
    { claim: "No chemotherapy or immunotherapy added to radiotherapy has led to long-term survival", grade: "Level of evidence B4", source: "nci-pdq", quote: "No chemotherapy (including neoadjuvant, concurrent, postradiation chemotherapy) or immunotherapy strategy, when added to radiation therapy, has led to long-term survival for children with DIPGs." },
  ],
  sources: [
    { key: "nci-pdq", label: "Childhood Astrocytomas, Other Gliomas, and Glioneuronal/Neuronal Tumors Treatment (PDQ), health professional version, updated 14 April 2025", publisher: "National Cancer Institute", year: 2025, url: "https://www.cancer.gov/types/brain/hp/child-astrocytoma-glioma-treatment-pdq", gradingScheme: "PDQ levels of evidence, printed as a letter for the study design and a number for the endpoint (for example A1, B4, C1); the NCI publishes its own key to them.", read: "full-text", accessed: "2026-11-30" },
    { key: "zaghloul-2022", label: "Hypofractionated Radiation Therapy For Diffuse Intrinsic Pontine Glioma: A Noninferiority Randomized Study Including 253 Children", publisher: "International Journal of Radiation Oncology, Biology, Physics", year: 2022, url: "https://doi.org/10.1016/j.ijrobp.2022.01.054", doi: "10.1016/j.ijrobp.2022.01.054", read: "abstract", accessed: "2026-11-30" },
    { key: "janssens-2017", label: "Survival benefit for patients with diffuse intrinsic pontine glioma (DIPG) undergoing re-irradiation at first progression: a matched-cohort analysis on behalf of the SIOP-E-HGG/DIPG working group", publisher: "European Journal of Cancer", year: 2017, url: "https://doi.org/10.1016/j.ejca.2016.12.007", doi: "10.1016/j.ejca.2016.12.007", read: "abstract", accessed: "2026-11-30" },
    { key: "amsbaugh-2019", label: "A Phase 1/2 Trial of Reirradiation for Diffuse Intrinsic Pontine Glioma", publisher: "International Journal of Radiation Oncology, Biology, Physics", year: 2019, url: "https://doi.org/10.1016/j.ijrobp.2018.12.043", doi: "10.1016/j.ijrobp.2018.12.043", read: "abstract", accessed: "2026-11-30" },
    { key: "siope-rt-2020", label: "A rapid review of evidence and recommendations from the SIOPE radiation oncology working group to help mitigate for reduced paediatric radiotherapy capacity during the COVID-19 pandemic or other crises", publisher: "SIOP Europe radiation oncology working group (Radiotherapy and Oncology)", year: 2020, url: "https://doi.org/10.1016/j.radonc.2020.04.035", doi: "10.1016/j.radonc.2020.04.035", read: "abstract", accessed: "2026-11-30" },
  ],
  upgrades: [],
  gaps: [
    "No guideline with graded recommendations written specifically for DIPG radiotherapy was read. The NCI summary is a narrative summary with levels of evidence, not a consensus guideline, and it does not grade its re-irradiation statement.",
    "The NCI page read was dated 14 April 2025, before the US approval of dordaviprone in August 2025, and does not mention that drug.",
    "The NCI summary reads the 253-child trial as showing the higher hypofractionated dose to be inferior, possibly because of toxicity, while the trial's own abstract reports both short courses as non-inferior with a caution in children aged 2 to 5. Both readings are given; the full paper was not read.",
    "Target volumes, margins, image guidance and the use of general anaesthesia in young children are not covered by the sources read and are left to the treating team.",
    "Re-irradiation has not been tested in a randomised trial; the dose-finding trial had 12 patients. The four abstracts were read through Europe PMC and their full texts were not.",
  ],
  cancers: ["dipg-dmg"],
  technologies: ["imrt-igrt", "hypofractionated-radiotherapy", "palliative-radiotherapy"],
  terms: ["dipg-tx-radiotherapy", "dipg-tx-fractionation-trials", "dipg-tx-re-irradiation", "re-irradiation", "hypofractionation"],
  related: ["head-and-neck-radiotherapy-immobilisation-mask", "radiotherapy-consent", "radiotherapy-dose-fractionation-reference", "paediatric-end-of-life-care"],
});
