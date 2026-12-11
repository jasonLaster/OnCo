import type { Situation } from "@/lib/reasoning/situation";

/**
 * The people this slice speaks for: adults with diffuse large B-cell lymphoma, placed by the line of treatment and by
 * when the last one failed, which is how the trials drew their entry criteria. The second-line CAR T-cell trials
 * (ZUMA-7, TRANSFORM, BELINDA) took people whose first-line treatment failed outright or within 12 months; STARGLO took
 * people who could not have a transplant, whatever the timing; the single-arm bispecific trials took people after two
 * or more lines. A dimension a paper's abstract does not state stays open on its binding.
 */
const DLBCL = "dlbcl";

/** Untreated disease: the population of POLARIX, intermediate-risk or high-risk, International Prognostic Index 2 to 5. */
export const FIRST_LINE: Situation = { cancer: DLBCL, dlbclLine: ["first-line"] };
export const POLARIX_POP: Situation = { ...FIRST_LINE, dlbclIpi: ["2", "3-5"] };
/** The activated B-cell subtype within that population, by gene-expression profiling. */
export const POLARIX_ABC: Situation = { ...POLARIX_POP, dlbclCellOfOrigin: ["abc"] };

/** First-line treatment failed outright or within 12 months: the second-line CAR T-cell trials' entry. */
export const EARLY_FAILURE: Situation = { cancer: DLBCL, dlbclLine: ["second-line"], dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months"] };
/** The same people, fit for high-dose chemotherapy with an autologous transplant: TRANSFORM's entry. */
export const EARLY_FAILURE_ELIGIBLE: Situation = { ...EARLY_FAILURE, transplantEligibility: ["eligible"] };
/** Relapse more than 12 months after first-line treatment: excluded from ZUMA-7, TRANSFORM and BELINDA. */
export const LATE_RELAPSE: Situation = { cancer: DLBCL, dlbclLine: ["second-line"], dlbclRelapseTiming: ["relapse-after-12-months"] };

/** Not fit for high-dose chemotherapy and transplant, after one or more lines: the population of STARGLO. */
export const INELIGIBLE_RELAPSED: Situation = { cancer: DLBCL, dlbclLine: ["second-line", "third-line-or-later"], transplantEligibility: ["ineligible"] };
export const INELIGIBLE_SECOND_LINE: Situation = { ...INELIGIBLE_RELAPSED, dlbclLine: ["second-line"] };
export const INELIGIBLE_EARLY_FAILURE: Situation = { ...INELIGIBLE_SECOND_LINE, dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months"] };
export const INELIGIBLE_THIRD_LINE: Situation = { ...INELIGIBLE_RELAPSED, dlbclLine: ["third-line-or-later"] };

/** After two or more lines: the single-arm bispecific trials' entry. */
export const THIRD_LINE_PLUS: Situation = { cancer: DLBCL, dlbclLine: ["third-line-or-later"] };
/** The same, with CD19 CAR T-cell therapy already given. */
export const AFTER_CAR_T: Situation = { ...THIRD_LINE_PLUS, priorCarT: ["given"] };
