import type { Situation } from "@/lib/reasoning/situation";

/**
 * The people this slice speaks for: adults with clear-cell renal cell carcinoma, either after nephrectomy for disease at
 * increased risk of recurrence, or starting first-line systemic treatment for advanced disease. First-line risk is
 * drawn as the trials drew it, on the IMDC group at the start of treatment, so a trial that reports the whole
 * population shows as broader than a claim about intermediate- and poor-risk disease.
 */
export const RCC_CLEAR_CELL: Situation = { cancer: "rcc", rccHistology: ["clear-cell"] };

/** Nephrectomy done, with or without metastasectomy, and nothing systemic given yet: the population of the adjuvant trials. */
export const ADJUVANT: Situation = { ...RCC_CLEAR_CELL, phase: ["adjuvant-after-primary-surgery"] };

/** Advanced clear-cell disease before any systemic treatment, whatever the IMDC risk group. */
export const FIRST_LINE: Situation = { ...RCC_CLEAR_CELL, phase: ["metastatic-first-line"] };
export const FIRST_LINE_INTERMEDIATE_POOR: Situation = { ...FIRST_LINE, imdcRisk: ["intermediate", "poor"] };
export const FIRST_LINE_FAVORABLE: Situation = { ...FIRST_LINE, imdcRisk: ["favorable"] };
