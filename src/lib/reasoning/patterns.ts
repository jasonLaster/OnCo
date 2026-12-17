import { statementNumbers, type ArgumentGraph, type Claim, type Endpoint, type EvidenceLine } from "./argument";
import { interventionKey } from "./intervention";
import { cancerAncestors } from "./situation";

/**
 * ARGUMENT PATTERNS AND TRIAL-LEVEL DEFAULTS (Strategy 11).
 *
 * Across all five pilot slices, the same authoring boilerplate and the same structural completeness questions
 * recurred:
 * 1. Repeating identical trial-level applicability notes across 6-10 lines of the same trial (`withLineDefaults`).
 * 2. Checking whether every drug with an adjuvant efficacy claim also accounts for overall survival (an OS claim or
 *    an explicit OS absence claim) and safety/discontinuation (`adjuvant-drug-evidence`).
 * 3. Checking whether absence claims record ongoing registry trials or pair with a translation claim (`absence-bridge`).
 * 4. Checking whether linked decision-tool cards have any contested, unsourced, or wrong-population inputs
 *    (`decision-card-integrity`).
 *
 * Unfilled pattern slots become named gaps automatically rather than silent omissions.
 */

export type LineDefaults = {
  applicability?: Record<string, string>;
  overlapNote?: string;
};

/**
 * Attach shared trial-level applicability or overlap notes to a list of evidence lines.
 * Line-specific keys override shared defaults; keys set to `undefined` in `overrides` are omitted cleanly.
 */
export function withLineDefaults<T extends Partial<EvidenceLine>>(
  defaults: LineDefaults,
  lines: T[],
): (T & { applicability: Record<string, string>; overlapNote?: string })[] {
  return lines.map(line => ({
    ...line,
    applicability: { ...(defaults.applicability ?? {}), ...(line.applicability ?? {}) },
    ...(defaults.overlapNote && line.overlapNote === undefined ? { overlapNote: defaults.overlapNote } : {}),
  }));
}

export type PatternGap = {
  pattern: "adjuvant-drug-evidence" | "absence-bridge" | "decision-card-integrity";
  subject: string;
  slot: string;
  detail: string;
};

export type PatternAudit = {
  /** Drug/cancer pairs audited by `adjuvant-drug-evidence`. */
  drugsAudited: number;
  /** Absence claims audited by `absence-bridge`. */
  absencesAudited: number;
  /** Consumer cards audited by `decision-card-integrity`. */
  cardsAudited: number;
  gaps: PatternGap[];
};

/**
 * The endpoints a claim speaks to: its stated outcome and the endpoint of every result it cites, as bound. A claim
 * about invasive disease-free survival that also cites the trial's overall-survival result accounts for survival; a
 * claim with no stated outcome that cites an adverse-event result accounts for safety.
 */
export function claimEndpoints(g: ArgumentGraph, c: Claim): Set<Endpoint> {
  const out = new Set<Endpoint>();
  if (c.outcome?.endpoint) out.add(c.outcome.endpoint);
  for (const l of c.evidence) {
    const b = l.result ? g.bindings.get(l.result) : undefined;
    if (b) out.add(b.endpoint);
  }
  return out;
}

const SAFETY_ENDPOINTS: Endpoint[] = ["adverse-event", "treatment-discontinuation"];

/**
 * Cancers whose drug groups owe no overall-survival slot, with the reason, read through the cancer hierarchy. Topical
 * and photodynamic treatment of basal cell carcinoma is judged by clearance and recurrence: the British Association of
 * Dermatologists says basal cell carcinomas can almost always be cured and very rarely spread (as the corpus quotes it
 * in src/data/spikes/skin-living.ts), so no trial of a cream measures survival and none is missing. The safety slot is
 * still owed.
 */
export const OS_SLOT_NOT_OWED: { readonly [cancer: string]: string } = {
  "basal-cell-carcinoma": "local treatment of a cancer that very rarely spreads: trials measure clearance and recurrence, not survival",
};

export type PatternOptions = {
  /**
   * The text a decision-tool card prints (title, meaning, quotes, questions) by `tool#card`, when the caller has the
   * tools. A card that prints no figure owes no model input, so `decision-card-integrity` does not ask it for one.
   * Without it every linked card is asked, as before.
   */
  cardText?: (use: string) => string | undefined;
};

/** Run the three cross-slice completeness patterns over an `ArgumentGraph`. */
export function auditPatterns(g: ArgumentGraph, options: PatternOptions = {}): PatternAudit {
  const claims = [...g.claims.values()];
  const gaps: PatternGap[] = [];
  const endpoints = new Map(claims.map(c => [c.id, claimEndpoints(g, c)]));
  const speaksTo = (c: Claim, e: Endpoint[]) => e.some(x => endpoints.get(c.id)!.has(x));

  // Pattern 1: adjuvant-drug-evidence
  // Group effect claims by (cancer, intervention key).
  const byDrug = new Map<string, { cancer: string; drugs: string[]; claims: typeof claims }>();
  for (const c of claims) {
    if (c.intervention.length === 0) continue;
    const drugs = c.intervention.map(interventionKey).sort();
    const key = `${c.situation.cancer}:${drugs.join("+")}`;
    const entry = byDrug.get(key) ?? { cancer: c.situation.cancer, drugs, claims: [] };
    entry.claims.push(c);
    byDrug.set(key, entry);
  }

  let drugsAudited = 0;
  for (const [key, group] of byDrug) {
    const effects = group.claims.filter(c => c.kind === "effect");
    if (effects.length === 0) continue;
    drugsAudited++;

    const exempt = [group.cancer, ...cancerAncestors(group.cancer, g.cancerParents)].some(c => OS_SLOT_NOT_OWED[c] !== undefined);
    const hasOsEffect = exempt || effects.some(c => speaksTo(c, ["overall-survival"]));
    const hasOsAbsence = group.claims.some(
      c => c.kind === "absence" && /\b(overall survival|survival|os)\b/i.test(`${c.id} ${c.statement}`),
    );
    if (!hasOsEffect && !hasOsAbsence) {
      gaps.push({
        pattern: "adjuvant-drug-evidence",
        subject: key,
        slot: "overall-survival",
        detail: "Has an efficacy claim but neither an overall-survival claim nor an absence claim stating OS is unreported/immature.",
      });
    }

    const hasSafety = group.claims.some(c => c.kind === "safety" || speaksTo(c, SAFETY_ENDPOINTS));
    // Also check if any single drug in a combo or superset has a safety claim in the same cancer.
    const anyDrugSafety = hasSafety || group.drugs.some(d =>
      claims.some(c => c.situation.cancer === group.cancer && c.intervention.some(x => interventionKey(x) === d)
        && (c.kind === "safety" || speaksTo(c, SAFETY_ENDPOINTS))),
    );
    if (!anyDrugSafety) {
      gaps.push({
        pattern: "adjuvant-drug-evidence",
        subject: key,
        slot: "safety-or-discontinuation",
        detail: "Has an efficacy claim but no safety, adverse-event, or treatment-discontinuation claim for this regimen in this cancer.",
      });
    }
  }

  // Pattern 2: absence-bridge
  const absences = claims.filter(c => c.kind === "absence");
  for (const a of absences) {
    const hasOngoing = a.searches.some(s => (s.ongoingTrials?.length ?? 0) > 0);
    const hasTranslation = claims.some(c => c.kind === "translation" && c.premises.includes(a.id));
    if (!hasOngoing && !hasTranslation) {
      gaps.push({
        pattern: "absence-bridge",
        subject: a.id,
        slot: "ongoing-or-translation",
        detail: "Absence claim has no structured ongoingTrials (NCT ids) and no downstream translation claim stating how clinicians bridge the gap.",
      });
    }
  }

  // Pattern 3: decision-card-integrity
  const cardUses = new Set(g.consumers.map(u => `${u.tool}#${u.card}`));
  for (const cardUse of cardUses) {
    const inputs = g.inputs.filter(i => i.use === cardUse);
    const text = options.cardText?.(cardUse);
    if (inputs.length === 0 && text !== undefined && statementNumbers(text).length === 0) continue;
    if (inputs.length === 0) {
      gaps.push({
        pattern: "decision-card-integrity",
        subject: cardUse,
        slot: "model-inputs",
        detail: "Consumer card is linked to claims but has no ModelInput entries tracing its printed numbers.",
      });
      continue;
    }
    for (const inp of inputs) {
      const s = g.inputStanding(inp);
      // A composed figure that holds under its named, uncontested assumptions is as carried as a composed figure can be.
      if (s.verdict !== "traceable" && s.verdict !== "judgment" && s.verdict !== "conditional") {
        gaps.push({
          pattern: "decision-card-integrity",
          subject: cardUse,
          slot: `${inp.id}:${s.verdict}`,
          detail: s.open[0] ?? (s.unsourcedValues.length ? `not carried by claim: ${s.unsourcedValues.join(", ")}` : inp.note ?? s.verdict),
        });
      }
    }
  }

  return {
    drugsAudited,
    absencesAudited: absences.length,
    cardsAudited: cardUses.size,
    gaps,
  };
}
