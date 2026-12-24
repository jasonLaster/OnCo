import { interventionKind } from "./intervention";
import type { DecisionOption } from "./decision-schema";
import type { Atom, Patient, Rule } from "./criterion";
import { situationBranches, type Situation } from "./situation";
import type { TrialCaveat } from "./trial-eligibility";

/**
 * A narrow invasive margin after breast conservation, beside radiotherapy that assumes a clear one.
 *
 * NICE NG101 offers whole-breast radiotherapy after conservation "with clear margins", and considers further surgery
 * when invasive cancer lies within 1 mm of a radial margin. No situation dimension holds a margin width, so a chart
 * that measured 0.5 mm read the same as one that measured 5 mm. This is the invasive threshold only. DCIS alone has its
 * own, 2 mm, and is handled apart; a 1 mm invasive margin is at the threshold, not below it.
 *
 * It is a caveat and never changes eligibility. Both rules quote the claim `bsurg-margin` in the pinned edition
 * (invasive-margin-caveat.test.ts compares them).
 */
const guideline = (id: string, max: number, quote: string, quoteSha256: string): Rule => ({
  id, subject: { kind: "option-limit", id: "radiotherapy-after-breast-conservation" }, statedAs: "excluded",
  criterion: { not: { atom: "number", quantity: "radial-margin-clearance", unit: "mm", max, ...(max > 0 ? { maxExclusive: true } : {}) } },
  reach: { kind: "all" }, trust: "checked", lost: [],
  source: { kind: "paper", ref: "NICE NG101", path: "claim:bsurg-margin", quote, quoteSha256 },
});

export const INK_ON_TUMOUR_RULE = guideline("ng101-1-4-3-tumour-on-ink", 0,
  "Offer further surgery (re-excision or mastectomy, as appropriate) after breast-conserving surgery where invasive cancer or DCIS is present at the radial margins ('tumour on ink'; 0 mm).",
  "5454b6bf0f4218c4ebddc6bef904b0cbd6271e96b3c7145b0a791fb72976717d");
export const INVASIVE_UNDER_1MM_RULE = guideline("ng101-1-4-5-invasive-margin-under-1mm", 1,
  "Consider further surgery (re-excision or mastectomy, as appropriate) after breast-conserving surgery for invasive cancer with or without DCIS if tumour cells are present within 1 mm of, but not at, the radial margins (greater than 0 mm and less than 1 mm).",
  "928dd0baece2a4bd4a9341969a2c627bfdc62e09b27cd69980c520a7d5fea976");

/** Margins NICE's wording covers. An anterior or posterior margin (skin, chest wall) is not a radial margin. */
const RADIAL_MARGINS = ["radial", "medial", "lateral", "superior", "inferior", "invasive", "surgical", "closest"]
  .map(side => `${side}-margin-clearance`).concat("margin-clearance");

/** In situ disease has other thresholds, and phyllodes tumours are not carcinomas. */
const NOT_INVASIVE_CARCINOMA = ["ductal-carcinoma-in-situ", "lobular-carcinoma-in-situ", "phyllodes-tumour", "paget-disease-of-the-nipple"];

const irradiatesConservedBreast = (o: DecisionOption) => o.argumentsFor.some(a => a.claim === "bsurg-whole")
  || (Boolean(o.intervention?.some(i => interventionKind(i) === "radiotherapy"))
    && situationBranches(o.appliesTo as Situation | Situation[]).every(b => b.cancer === "breast-cancer" && b.breastProcedure?.every(p => p === "conservation")));

export function invasiveMarginCaveats(option: DecisionOption, patient: Situation, facts: Patient | undefined): TrialCaveat[] {
  if (!facts || !patient.breastProcedure?.length || !patient.breastProcedure.every(p => p === "conservation")) return [];
  if (NOT_INVASIVE_CARCINOMA.includes(patient.cancer) || !irradiatesConservedBreast(option)) return [];
  let closest: { key: string; atom: Atom; width: number; upperBoundOnly: boolean } | undefined;
  for (const quantity of RADIAL_MARGINS) {
    const key = JSON.stringify([quantity, "mm"]);
    const fact = facts.facts[key];
    if (!fact || !("max" in fact) || fact.max === undefined) continue;
    // "Less than 1 mm" is recorded as an upper bound with no lower one.
    const upperBoundOnly = fact.min === undefined;
    if (!(fact.max < 1 || (fact.max === 1 && upperBoundOnly)) || (closest && closest.width <= fact.max)) continue;
    closest = { key, atom: { atom: "number", quantity, unit: "mm", max: 1, maxExclusive: true }, width: fact.max, upperBoundOnly };
  }
  if (!closest) return [];
  const onInk = closest.width === 0;
  const rule = onInk ? INK_ON_TUMOUR_RULE : INVASIVE_UNDER_1MM_RULE;
  const quote = facts.factQuotes?.[closest.key];
  return [{
    ruleId: rule.id, trialId: "nice-ng101", trialLabel: onInk ? "NICE NG101 1.4.3" : "NICE NG101 1.4.5",
    statedAs: rule.statedAs, trust: rule.trust, atoms: [closest.atom], missing: [], source: rule.source,
    reason: onInk
      ? "NICE offers further surgery when cancer reaches the cut edge (0 mm). Its advice on radiotherapy after conservation is for clear margins, so ask about further surgery first."
      : `NICE considers further surgery when invasive cancer lies within 1 mm of the cut edge. The stated clearance is ${closest.upperBoundOnly ? "under " : ""}${closest.width} mm, so this is not a settled clear margin. Ask about further surgery before radiotherapy.`,
    ...(quote ? { chartQuotes: [quote] } : {}),
  }];
}
