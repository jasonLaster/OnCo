import { describe, expect, it } from "vitest";
import { namedSlices } from "@/data/reasoning/index";

/**
 * Ensures audited breast / TNBC claims (all primary adjuvant TNBC claims and all
 * decision-cited claims in tnbc-residual & breast-radiotherapy) stand alone cleanly
 * without dangling anaphora or missing study context (see SKILL.md).
 */
const DANGLING_PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ["starts with 'The authors'", /^The authors\b/i],
  ["starts with 'The investigators'", /^The investigators\b/i],
  ["starts with 'These searches'", /^These searches\b/i],
  ["starts with 'In cycle N'", /^In cycle \d/i],
  ["starts with 'In the same'", /^In the same\b/i],
  ["starts with 'Across this cohort'", /^Across this cohort\b/i],
  ["starts with 'In this cohort'", /^In this cohort\b/i],
  ["starts with context-free 'Among patients treated in Asia'", /^Among patients treated in Asia\b/i],
  ["grammar glitch '1 were'", /\b1 were\b/],
  ["informal 'went with'", /\bwent with\b/i],
];

const ADJUVANT_PHASES = new Set(["adjuvant", "adjuvant-after-primary-surgery", "post-neoadjuvant", "extended-adjuvant"]);
const AUDITED_SLICES = new Set(["tnbc-residual", "breast-radiotherapy"]);

function isPrimaryAdjuvantTnbc(sit: unknown): boolean {
  if (!sit || typeof sit !== "object") return false;
  const s = sit as Record<string, unknown>;
  if (s.cancer !== "breast-cancer") return false;
  const rs = Array.isArray(s.receptorStatus) ? s.receptorStatus : [];
  if (!rs.includes("triple-negative")) return false;
  const ph = Array.isArray(s.phase) ? s.phase : [];
  return ph.some(p => typeof p === "string" && ADJUVANT_PHASES.has(p));
}

describe("standalone claim statements", () => {
  it("keeps all primary adjuvant TNBC claims and audited decision-cited claims free of dangling anaphora", () => {
    const decisionClaimIds = new Set<string>();
    const collect = (obj: unknown) => {
      if (!obj || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        obj.forEach(collect);
        return;
      }
      const rec = obj as Record<string, unknown>;
      if (typeof rec.claim === "string") decisionClaimIds.add(rec.claim);
      for (const [k, v] of Object.entries(rec)) {
        if ((k === "claims" || k === "uncertainties") && Array.isArray(v)) {
          for (const id of v) if (typeof id === "string") decisionClaimIds.add(id);
        } else {
          collect(v);
        }
      }
    };

    for (const [sid, cols] of namedSlices) {
      if (AUDITED_SLICES.has(sid)) {
        for (const d of cols.decisions ?? []) collect(d);
      }
    }

    const issues: string[] = [];
    let checked = 0;
    for (const [sid, cols] of namedSlices) {
      for (const c of cols.claims ?? []) {
        const inScope =
          isPrimaryAdjuvantTnbc(c.situation) || (AUDITED_SLICES.has(sid) && decisionClaimIds.has(c.id));
        if (!inScope) continue;
        checked++;
        for (const [label, re] of DANGLING_PATTERNS) {
          if (re.test(c.statement)) {
            issues.push(`${sid}/${c.id}: ${label} -> "${c.statement}"`);
          }
        }
      }
    }

    expect(checked).toBeGreaterThanOrEqual(340);
    expect(issues).toEqual([]);
  });
});
