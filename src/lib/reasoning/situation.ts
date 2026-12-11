import { z } from "zod";

/**
 * A SITUATION is the set of people a statement is about, written in a controlled vocabulary instead of a free-text
 * `setting` string, so that two situations can be compared by a program.
 *
 * A situation restricts some dimensions to a set of values and leaves the others open. "Triple-negative, stage II-III,
 * residual disease after neoadjuvant chemotherapy with pembrolizumab" restricts four dimensions; a trial population
 * that "did not require any particular neoadjuvant regimen" leaves the immunotherapy dimension open.
 *
 * Comparing the situation a claim is about with the population a result was measured in gives the applicability gaps
 * of `situationGaps`: the dimensions where the people measured are not the people the claim speaks for. That is
 * GRADE's indirectness, computed per dimension rather than judged once for the whole body of evidence.
 */
export const DIMENSIONS = {
  /** Receptor-defined breast cancer type. */
  receptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"],
  /** Clinical stage before treatment, by AJCC group. */
  clinicalStage: ["I", "II", "III", "IV"],
  /** Where in the course of treatment the statement applies. */
  phase: ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "metastatic-first-line", "metastatic-later-line"],
  /** What surgery after neoadjuvant treatment found. */
  pathologicResponse: ["pcr", "rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
  /** Pembrolizumab or another PD-1/PD-L1 antibody given with neoadjuvant chemotherapy. */
  neoadjuvantImmunotherapy: ["given", "not-given"],
  /** Platinum in the neoadjuvant regimen. */
  neoadjuvantPlatinum: ["given", "not-given"],
  /** Anthracycline and taxane in the neoadjuvant regimen. */
  neoadjuvantAnthracyclineTaxane: ["given", "not-given"],
  germlineBrca: ["pathogenic-variant", "no-variant"],
  /**
   * Basal or non-basal within triple-negative disease, by PAM50 or by the immunohistochemical surrogate (CK5/6 or EGFR
   * positive) as each source defines it. A claim that rests on one definition says so in its statement.
   */
  intrinsicSubtype: ["basal", "non-basal"],
  /** Lymphovascular invasion in the surgical specimen after neoadjuvant treatment. */
  residualLvi: ["present", "absent"],
  /** Lymph nodes at surgery after neoadjuvant treatment. */
  residualNodes: ["ypn0", "ypn-positive"],
  /** Circulating tumour DNA after neoadjuvant treatment or surgery. */
  ctdna: ["detected", "not-detected"],
  /** Adjuvant pembrolizumab after surgery. */
  adjuvantImmunotherapy: ["given", "not-given"],
  /** Adjuvant capecitabine after surgery. */
  adjuvantCapecitabine: ["given", "not-given"],
  /** Disease, when a statement borrows from outside breast cancer. */
  disease: ["breast-cancer", "melanoma", "solid-tumours"],
  /**
   * Positive axillary lymph nodes counted at surgery (pN, or ypN after neoadjuvant treatment). Added for the adjuvant
   * CDK4/6 slice: monarchE, NATALEE and PALLAS draw their risk groups on the node count, not on stage alone.
   */
  axillaryNodes: ["none", "1-3", "4-or-more"],
  /** Ki-67 index of the primary tumour, at the 20% cut monarchE used for its cohort 2 and its Ki-67 analyses. */
  ki67: ["below-20-percent", "20-percent-or-more"],
  /** Histologic grade of the primary tumour: monarchE's cohort 1 admits one to three nodes only with grade 3 (or a tumour of 5 cm or more). */
  histologicGrade: ["1", "2", "3"],
} as const;

export type Dimension = keyof typeof DIMENSIONS;
export const DIMENSION_NAMES = Object.keys(DIMENSIONS) as Dimension[];

const dimensionShape = Object.fromEntries(
  DIMENSION_NAMES.map(d => [d, z.array(z.enum(DIMENSIONS[d] as unknown as [string, ...string[]])).min(1).optional()]),
) as { [D in Dimension]: z.ZodOptional<z.ZodArray<z.ZodEnum<{ [V in (typeof DIMENSIONS)[D][number]]: V }>>> };

/**
 * Each listed dimension holds the values the people can have; an absent dimension is unrestricted. `cancer` is a
 * corpus cancer id, checked to resolve.
 */
export const SituationSchema = z.strictObject({
  cancer: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  ...dimensionShape,
});
export type Situation = z.infer<typeof SituationSchema>;

/**
 * How one dimension of a result's population stands against the claim's situation:
 * - match: the result counted only people the claim speaks for, on this dimension.
 * - broader: the result also counted people outside the claim (a whole-trial estimate used for a subgroup).
 * - partial: the result's population overlaps the claim's on this dimension but includes other values as well as
 *   excluding some, so neither contains the other.
 * - differs: no overlap; the result was measured in other people (no immunotherapy where the claim requires it).
 * - unrestricted-claim: the claim does not restrict this dimension and the result does. No gap for the claim.
 */
export type GapKind = "match" | "broader" | "partial" | "differs";
export type DimensionGap = { dimension: Dimension | "cancer"; kind: Exclude<GapKind, "match">; claim: readonly string[] | "any"; result: readonly string[] | "any" };

const valuesOf = (s: Situation, d: Dimension): readonly string[] | undefined => s[d] as readonly string[] | undefined;

/** The gaps between the people a claim speaks for and the people a result counted. Empty when the result is direct. */
export function situationGaps(claim: Situation, result: Situation): DimensionGap[] {
  const gaps: DimensionGap[] = [];
  if (claim.cancer !== result.cancer) gaps.push({ dimension: "cancer", kind: "differs", claim: [claim.cancer], result: [result.cancer] });
  for (const d of DIMENSION_NAMES) {
    const c = valuesOf(claim, d);
    if (!c) continue;
    const r = valuesOf(result, d);
    if (!r) { gaps.push({ dimension: d, kind: "broader", claim: c, result: "any" }); continue; }
    const inside = r.filter(v => c.includes(v));
    if (inside.length === r.length) continue;
    gaps.push({ dimension: d, kind: inside.length === 0 ? "differs" : r.length > inside.length && c.some(v => !r.includes(v)) ? "partial" : "broader", claim: c, result: r });
  }
  return gaps;
}

/** True when every person in `inner` is also in `outer`. */
export function within(inner: Situation, outer: Situation): boolean {
  return situationGaps(outer, inner).length === 0;
}

/** One line per restricted dimension, for reports. */
export function describeSituation(s: Situation): string {
  const parts = [s.cancer, ...DIMENSION_NAMES.flatMap(d => (valuesOf(s, d) ? [`${d}=${valuesOf(s, d)!.join("|")}`] : []))];
  return parts.join("; ");
}
