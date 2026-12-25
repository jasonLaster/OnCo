import type { Fact, Patient } from "./criterion";

/**
 * One reading of surgical margin widths, for the invasive (NICE, 1 mm) and DCIS (SSO/ASTRO/ASCO and NICE, 2 mm) caveats.
 *
 * NICE NG101 1.4.3 to 1.4.5 are written on radial margins. An anterior margin (skin) or posterior margin (chest wall) is
 * not one. A margin whose side is not stated is read as radial, so a close one is not passed over.
 */
const RADIAL_SIDES = ["radial", "medial", "lateral", "superior", "inferior"];
const UNSTATED_SIDES = ["surgical", "closest"];
const named = (sides: readonly string[]) => sides.map(side => `${side}-margin-clearance`);

export const SKIN_OR_CHEST_WALL_MARGINS = named(["anterior", "posterior"]);
const SHARED_MARGINS = [...named([...RADIAL_SIDES, ...UNSTATED_SIDES]), "margin-clearance"];
export const INVASIVE_RADIAL_MARGINS = [...SHARED_MARGINS, "invasive-margin-clearance"];
export const DCIS_RADIAL_MARGINS = [...SHARED_MARGINS, "dcis-margin-clearance"];
const DCIS_MARGINS = new Set([...DCIS_RADIAL_MARGINS, ...SKIN_OR_CHEST_WALL_MARGINS]);
const ALL_MARGINS = new Set([...DCIS_MARGINS, ...INVASIVE_RADIAL_MARGINS]);

export const marginKey = (quantity: string) => JSON.stringify([quantity, "mm"]);
/** The closest margin of any side that bears on DCIS. */
export const DCIS_MARGIN_KEY = marginKey("marginClearanceMm");

export type Bounds = { min?: number; max?: number };
const boundsOf = (fact: Fact | undefined): Bounds | undefined => fact && !("values" in fact) ? fact : undefined;

const MM_PER_UNIT: Readonly<Record<string, number>> = {
  mm: 1, millimetre: 1, millimetres: 1, millimeter: 1, millimeters: 1,
  cm: 10, centimetre: 10, centimetres: 10, centimeter: 10, centimeters: 10,
};

/** The keys a chart margin is stored under, and its bounds in millimetres. Undefined when it is not a margin width. */
export function marginInMm(quantity: string, unit: string, bounds: Bounds): { keys: string[]; bounds: Bounds } | undefined {
  const scale = MM_PER_UNIT[unit.trim().toLowerCase()];
  if (!scale || !ALL_MARGINS.has(quantity)) return undefined;
  // Rounding removes binary error only: 0.07 cm is 0.7 mm, not 0.7000000000000001 mm.
  const mm = (v: number) => Number((v * scale).toFixed(6));
  return {
    keys: [marginKey(quantity), ...(DCIS_MARGINS.has(quantity) ? [DCIS_MARGIN_KEY] : [])],
    bounds: { ...(bounds.min !== undefined ? { min: mm(bounds.min) } : {}), ...(bounds.max !== undefined ? { max: mm(bounds.max) } : {}) },
  };
}

/** Whether `next` is a closer margin than `held`. "Under 1 mm" (no lower bound) is closer than exactly 1 mm. */
export function isCloser(next: Bounds, held: Bounds | undefined): boolean {
  if (!held) return true;
  if (next.max === undefined) return held.max === undefined && (next.min ?? 0) < (held.min ?? 0);
  if (held.max === undefined || next.max < held.max) return true;
  return next.max === held.max && next.min === undefined && held.min !== undefined;
}

/** Below `limit` mm: stated as less, or as an upper bound at the limit ("less than 2 mm"). */
export const isUnder = (b: Bounds | undefined, limit: number) =>
  b?.max !== undefined && (b.max < limit || (b.max === limit && b.min === undefined));

/** "1 mm", or "under 1 mm" for an upper bound alone. */
export const marginText = (b: Bounds) => `${b.min === undefined ? "under " : ""}${b.max} mm`;

export function closestMargin(facts: Patient, quantities: readonly string[]): { quantity: string; key: string; bounds: Bounds } | undefined {
  let closest: { quantity: string; key: string; bounds: Bounds } | undefined;
  for (const quantity of quantities) {
    const key = marginKey(quantity), bounds = boundsOf(facts.facts[key]);
    if (bounds && isCloser(bounds, closest?.bounds)) closest = { quantity, key, bounds };
  }
  return closest;
}

/**
 * The closest margin NICE's DCIS advice covers. Falls back to `marginClearanceMm` when no named margin says which side it
 * is. That fallback is not used when a named anterior or posterior margin accounts for it.
 */
export function closestDcisRadialMargin(facts: Patient): Bounds | undefined {
  const radial = closestMargin(facts, DCIS_RADIAL_MARGINS)?.bounds;
  if (radial || closestMargin(facts, SKIN_OR_CHEST_WALL_MARGINS)) return radial;
  return boundsOf(facts.facts[DCIS_MARGIN_KEY]);
}

/** In situ disease has other thresholds, and phyllodes tumours are not carcinomas. */
const NOT_INVASIVE_CARCINOMA = ["ductal-carcinoma-in-situ", "lobular-carcinoma-in-situ", "phyllodes-tumour", "paget-disease-of-the-nipple"];

/** An invasive margin close enough after breast conservation that NICE raises further surgery (1.4.3, 1.4.5). */
export function closeInvasiveMarginAfterConservation(patient: { cancer: string; breastProcedure?: readonly string[] }, facts: Patient | undefined) {
  if (!facts || !patient.breastProcedure?.length || !patient.breastProcedure.every(p => p === "conservation")) return;
  if (NOT_INVASIVE_CARCINOMA.includes(patient.cancer)) return;
  const closest = closestMargin(facts, INVASIVE_RADIAL_MARGINS);
  return closest && isUnder(closest.bounds, 1) ? closest : undefined;
}
