import type { Situation } from "@/lib/reasoning/situation";

/**
 * Stage IIB or IIC after surgery is restricted to cutaneous melanoma. The stage III and IV options also cover
 * melanoma of unknown primary. `phase` separates treatment before surgery, after it and for advanced disease.
 *
 * The neoadjuvant trials and the adjuvant trials enrolled different people. NADINA and S1801 required nodes found
 * clinically; KEYNOTE-054, CheckMate 238 and COMBI-AD also admitted nodes found only in a sentinel biopsy, and they
 * randomized after surgery. The dimensions keep both differences visible.
 */
const PRIMARY: Situation["melanomaPrimary"] = ["cutaneous", "unknown-primary"];

/** The stage vocabulary has a single II band. The aid explicitly asks for completely resected IIB or IIC. */
export const MEL_II_RESECTED: Situation = {
  cancer: "melanoma",
  clinicalStage: ["II"],
  melanomaPrimary: ["cutaneous"],
  phase: ["adjuvant-after-primary-surgery"],
};

/** Macroscopic, resectable stage III before surgery: the decision between neoadjuvant and adjuvant treatment. */
export const MEL_III_MACRO: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III"],
  melanomaNodalPresentation: ["clinically-detected"],
  melanomaPrimary: PRIMARY,
  phase: ["neoadjuvant"],
};

/** Stage III after complete resection, however the nodes were found: the people the adjuvant trials randomized. */
export const MEL_III_RESECTED: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III"],
  melanomaPrimary: PRIMARY,
  phase: ["adjuvant-after-primary-surgery"],
};

/** The same, with a BRAF V600 mutation: the people adjuvant dabrafenib with trametinib is offered to. */
export const MEL_III_RESECTED_BRAF: Situation = { ...MEL_III_RESECTED, brafV600: ["mutant"] };

/** Unresectable stage III or stage IV melanoma, untreated for advanced disease. */
export const MEL_ADVANCED_FIRST: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  melanomaPrimary: PRIMARY,
  phase: ["metastatic-first-line"],
};

/** The same with a BRAF V600 mutation: the people DREAMseq randomized between immunotherapy first and targeted therapy first. */
export const MEL_ADVANCED_FIRST_BRAF: Situation = { ...MEL_ADVANCED_FIRST, brafV600: ["mutant"] };

/** BRAF V600-mutant advanced melanoma after progression on first-line treatment: step 2 of DREAMseq. */
export const MEL_ADVANCED_LATER_BRAF: Situation = { ...MEL_ADVANCED_FIRST_BRAF, phase: ["metastatic-later-line"] };
