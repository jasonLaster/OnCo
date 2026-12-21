import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { ResultBindingSchema, type ResultBinding } from "@/lib/reasoning/argument-schema";
import { logStandardError, Z95 } from "@/lib/reasoning/interval-math";
import { testMeasurement } from "../evals/test-report";
import { anchorAudit, armCensus, comparisonArms, backtest, CANDIDATES, CONFIRMED_TRIANGLES, findTriangles, indirect, intervalCensus, legOf, measureBacktest, report, type Leg } from "./indirect-backtest";

const g = argumentGraph();
/** `levelPercent: null` is an interval that states no level. */
const leg = (estimate: number, lower: number, upper: number, levelPercent: number | null = 95, id = "x"): Leg => ({ id, estimate, lower, upper, ...(levelPercent !== null ? { levelPercent } : {}) });

describe("the indirect formula", () => {
  const a = leg(0.78, 0.64, 0.95, 95, "a"), b = leg(0.85, 0.69, 1.05, 95, "b");

  it("is the difference of the logs, with the variances added", () => {
    const r = indirect(a, b);
    if (!r.ok) throw new Error("unreachable");
    const sa = logStandardError(a), sb = logStandardError(b);
    if (!sa.ok || !sb.ok) throw new Error("unreachable");
    expect(r.estimate).toBeCloseTo(0.78 / 0.85, 12);
    expect(r.printed.logSE).toBeCloseTo(Math.hypot(sa.printed, sb.printed), 12);
    expect(r.logSE).toBeCloseTo(Math.hypot(sa.widened, sb.widened), 12);
    expect(r.lower).toBeCloseTo((0.78 / 0.85) * Math.exp(-Z95 * r.logSE), 12);
    // Rounding widens and never narrows.
    expect(r.lower).toBeLessThan(r.printed.lower);
    expect(r.upper).toBeGreaterThan(r.printed.upper);
  });

  it("turned round gives the reciprocal estimate and the reciprocal ends", () => {
    const ab = indirect(a, b), ba = indirect(b, a);
    if (!ab.ok || !ba.ok) throw new Error("unreachable");
    expect(ab.estimate * ba.estimate).toBeCloseTo(1, 12);
    expect(ab.lower * ba.upper).toBeCloseTo(1, 12);
    expect(ab.upper * ba.lower).toBeCloseTo(1, 12);
    expect(ab.logSE).toBeCloseTo(ba.logSE, 12);
  });

  it("never gives a narrower answer from a wider leg", () => {
    const narrow = indirect(a, b), wide = indirect(leg(0.78, 0.6, 1.01, 95, "a"), b);
    if (!narrow.ok || !wide.ok) throw new Error("unreachable");
    expect(wide.logSE).toBeGreaterThan(narrow.logSE);
    expect(wide.lower).toBeLessThan(narrow.lower);
    expect(wide.upper).toBeGreaterThan(narrow.upper);
  });

  it("reads each leg at its own level: one standard error printed at two levels gives one answer", () => {
    // The same standard error (0.15) printed as a 95% and as a 99.5% interval, to six places so that rounding is not in it.
    const at = (level: number, z: number) => leg(0.7, Number((0.7 * Math.exp(-z * 0.15)).toFixed(6)), Number((0.7 * Math.exp(z * 0.15)).toFixed(6)), level, "a");
    const p95 = indirect(at(95, Z95), b), p995 = indirect(at(99.5, 2.807033768343811), b);
    if (!p95.ok || !p995.ok) throw new Error("unreachable");
    expect(p995.printed.logSE).toBeCloseTo(p95.printed.logSE, 6);
    // Read as 95%, the 99.5% interval would have given a standard error 1.43 times too large for that leg.
    const misread = logStandardError({ ...at(99.5, 2.807033768343811), levelPercent: 95 });
    if (!misread.ok) throw new Error("unreachable");
    expect(misread.printed / 0.15).toBeCloseTo(2.807033768343811 / Z95, 4);
  });

  it("reads the verdict from the unrounded interval and never calls two treatments equivalent", () => {
    const r = indirect(a, b);
    if (!r.ok) throw new Error("unreachable");
    expect(r.verdict).toBe("not-distinguished");
    const clear = indirect(leg(0.4, 0.3, 0.53, 95, "a"), leg(0.9, 0.75, 1.08, 95, "b"));
    expect(clear.ok && clear.verdict).toBe("favours-left");
    const other = indirect(leg(0.9, 0.75, 1.08, 95, "a"), leg(0.4, 0.3, 0.53, 95, "b"));
    expect(other.ok && other.verdict).toBe("favours-right");
    // An upper end that prints as 1.00 and is below 1 is still a separation; one above 1 is not.
    const edge = indirect(leg(0.74, 0.6, 0.92, 95, "a"), leg(0.999, 0.99, 1.008, 95, "b"));
    if (!edge.ok) throw new Error("unreachable");
    expect(edge.verdict).toBe(edge.upper < 1 ? "favours-left" : "not-distinguished");
  });

  it("refuses when a leg's standard error cannot be rebuilt, and names the leg", () => {
    expect(indirect(leg(0.78, 0.64, 0.95, null, "no-level"), b)).toMatchObject({ ok: false, leg: "no-level", issue: "ci-level-missing" });
    expect(indirect(a, leg(0.648, 0.508, 0.823, 95, "lopsided"))).toMatchObject({ ok: false, leg: "lopsided", issue: "ci-log-asymmetry" });
    expect(indirect(leg(0, 0, 1.04, 95, "zero"), b)).toMatchObject({ ok: false, leg: "zero", issue: "invalid-log-estimate" });
  });
});

describe("complete comparator identity", () => {
  const { direct, left, right } = CONFIRMED_TRIANGLES[0]!;
  const base = g.bindings.get(left)!;
  const empty = { ...base, comparator: [], comparatorKind: "active" as const };

  it("distinguishes absent, explicitly untreated, and background-only controls", () => {
    expect(ResultBindingSchema.parse(empty)).not.toHaveProperty("background");
    expect(ResultBindingSchema.safeParse({ ...empty, background: [" "] }).success).toBe(false);
    expect(comparisonArms(empty)).toBeUndefined();
    expect(comparisonArms({ ...empty, background: [] })).toBeUndefined();
    expect(comparisonArms({ ...empty, comparatorKind: "placebo" })).toBeUndefined();
    expect(comparisonArms({ ...empty, comparatorKind: "none", background: base.comparator })).toBeUndefined();
    const placebo = comparisonArms({ ...empty, comparatorKind: "placebo", background: [] });
    expect(placebo).toBeDefined();
    expect(placebo).not.toEqual(comparisonArms({ ...empty, comparatorKind: "observation", background: [] }));
    expect(comparisonArms({ ...empty, intervention: base.comparator, background: base.comparator })).toBeUndefined();
  });

  it("recovers the same contrast whether the shared component is repeated or factored out", () => {
    const binding = g.bindings.get(direct)!;
    const factored = ResultBindingSchema.parse({
      ...binding, intervention: ["ipilimumab"], comparator: [], comparatorKind: "active",
      background: [{ kind: "drug", id: "nivolumab" }],
    });
    expect(comparisonArms(factored)).toEqual(comparisonArms(binding));
    expect(comparisonArms({ ...factored, background: binding.comparator })).toEqual(comparisonArms(binding));
  });

  it("matches unordered phase sets on all three edges and on control pairs", () => {
    const compare = (different = -1) => {
      const bindings = [direct, left, right].map((id, i) => ({
        ...g.bindings.get(id)!,
        population: { cancer: "melanoma", phase: i === different ? ["neoadjuvant"] as const :
          i === 0 ? ["metastatic-first-line", "metastatic-later-line"] as const :
            ["metastatic-later-line", "metastatic-first-line"] as const },
      }));
      return anchorAudit(g.derive({ claims: [...g.claims.values()], bindings, cohorts: [...g.cohorts.values()], defeaters: [], consumers: [] }));
    };
    expect(compare().current).toMatchObject({ pairs: 1, loops: 1 });
    for (const i of [0, 1, 2]) expect(compare(i).current).toMatchObject({ pairs: i === 0 ? 1 : 0, loops: 0 });
  });

  it("needs a complete three-arm match, including the backbone on the direct contrast", () => {
    // Structural perturbations of a known triangle, never written to the source graph.
    const triangle = (a: Partial<ResultBinding>, b: Partial<ResultBinding>, c: Partial<ResultBinding>) => {
      const bindings = [direct, left, right].map((id, i) => ({ ...g.bindings.get(id)!, ...[a, b, c][i] }));
      const copy = g.derive({ claims: [...g.claims.values()], bindings, cohorts: [...g.cohorts.values()], defeaters: [], consumers: [] });
      return findTriangles(copy);
    };
    const control = { comparator: [], comparatorKind: "active" as const };
    const shared = { background: ["backbone"] };
    expect(triangle({}, control, control)).toHaveLength(0);
    expect(triangle({}, { ...control, ...shared }, { ...control, ...shared })).toHaveLength(0);
    expect(triangle(shared, { ...control, ...shared }, { ...control, ...shared })).toHaveLength(1);
    expect(triangle(shared, shared, { background: ["different"] })).toHaveLength(0);
    expect(triangle(shared, shared, shared)).toHaveLength(1);
  });
});

describe("the back-test on the live graph", () => {
  const rows = backtest(g);

  it("keeps all matching outcome triples and never joins undocumented controls", () => {
    const audit = anchorAudit(g);
    expect(audit.naive.unsupportedPairs).toBeGreaterThan(0);
    expect(audit.naive.unsupportedLoops).toBeGreaterThan(0);
    expect(audit.current.unsupportedPairs).toBe(0);
    expect(audit.current.unsupportedLoops).toBe(0);
    expect(audit.lost).toEqual([]);
    for (const id of ["36162037-os-hr-all", "ftp02-s1400i-os-hr"]) {
      expect(rows.some(t => t.direct === id)).toBe(false);
    }
    expect(rows.some(t => t.direct === "35653981-eortc-emotional-triplet-vs-doublet-hr")).toBe(false);
  });

  it("keeps the treated-population contrasts and exposes both discrepancies", () => {
    const restricted = rows.filter(t => t.setting === "within-trial-restricted");
    expect(restricted.map(t => [t.direct, t.directEstimate, t.indirect.ok && t.indirect.estimate.toFixed(3)])).toEqual([
      ["41819560-maintenance-overall-os", 1.02, "1.000"],
      ["41819560-maintenance-overall-pfs", 0.92, "0.851"],
    ]);
    for (const t of restricted) {
      expect(t.covers).toBe(true);
      expect(t.independentLegs).toBe(false);
      expect(t.seRatio!).toBeGreaterThan(1);
    }
  });

  it("recovers CheckMate 067's direct contrast from its two legs, and shows why a shared control is refused", () => {
    const c = CONFIRMED_TRIANGLES[0]!;
    const row = rows.find(r => r.direct === c.direct && r.left === c.left && r.right === c.right)!;
    expect(row).toBeDefined();
    expect(row.setting).toBe("within-trial");
    expect(row.independentLegs).toBe(false);
    // The legs are printed at 99.5% and the direct contrast at 95%.
    expect([legOf(g, c.left)!.levelPercent, legOf(g, c.right)!.levelPercent, legOf(g, c.direct)!.levelPercent]).toEqual([99.5, 99.5, 95]);
    if (!row.indirect.ok) throw new Error("unreachable");
    expect(row.indirect.estimate.toFixed(3)).toBe("0.737");
    expect(row.directEstimate).toBe(0.74);
    expect(row.covers).toBe(true);
    // Independent-legs arithmetic gives a standard error 36% wider than the trial's own contrast.
    expect(row.indirect.printed.logSE.toFixed(3)).toBe("0.149");
    expect(row.directLogSE!.toFixed(3)).toBe("0.109");
    expect(row.seRatio!.toFixed(2)).toBe("1.36");
  });

  it("agrees with every within-trial direct contrast to the second decimal, with a standard error that is always too wide", () => {
    const within = rows.filter(r => r.setting === "within-trial" && r.indirect.ok);
    expect(within.length).toBeGreaterThanOrEqual(4);
    for (const r of within) {
      if (!r.indirect.ok) continue;
      expect(Math.abs(r.indirect.estimate - r.directEstimate), r.direct).toBeLessThan(0.015);
      expect(r.covers, r.direct).toBe(true);
      expect(r.seRatio!, r.direct).toBeGreaterThan(1);
      expect(r.independentLegs, r.direct).toBe(false);
    }
  });

  it("forms no triangle from a result whose comparator is not named", () => {
    for (const t of findTriangles(g)) for (const id of [t.direct, t.left, t.right]) {
      const b = g.bindings.get(id)!;
      expect(b.comparator.length, id).toBeGreaterThan(0);
      expect(b.intervention.length, id).toBeGreaterThan(0);
    }
    const arms = armCensus(g);
    expect(arms.comparatorEmpty).toBeGreaterThan(0);
    expect(arms.bothArmsNamed + arms.comparatorEmpty).toBeLessThanOrEqual(arms.randomised);
  });

  it("counts what a standard error can be rebuilt from", () => {
    const c = intervalCensus(g);
    expect(c.rebuilt + c.refused["ci-level-missing"] + c.refused["ci-log-asymmetry"] + c.refused["invalid-log-estimate"]).toBe(c.cited);
    expect(c.cited).toBeGreaterThanOrEqual(3400);
    // Most printed intervals can be used; a formula that assumed 95% would be wrong for each of these.
    expect(c.rebuilt / c.cited).toBeGreaterThan(0.9);
    expect(Object.values(c.levels).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(100);
    expect(c.levels["99.9"]).toBeGreaterThanOrEqual(1);
  });

  it("finds every candidate pair of the proposal indistinguishable: each interval contains 1", () => {
    const got = CANDIDATES.map(c => {
      const r = indirect(legOf(g, c.left)!, legOf(g, c.right)!);
      if (!r.ok) throw new Error(`${c.left} against ${c.right}: ${r.issue}`);
      return [r.estimate.toFixed(3), r.printed.lower.toFixed(3), r.printed.upper.toFixed(3), r.verdict];
    });
    expect(got).toEqual([
      ["0.918", "0.688", "1.224", "not-distinguished"],
      ["0.942", "0.705", "1.260", "not-distinguished"],
      ["1.072", "0.791", "1.455", "not-distinguished"],
      ["0.996", "0.823", "1.205", "not-distinguished"],
      ["0.825", "0.641", "1.064", "not-distinguished"],
      // COMBI-AD against KEYNOTE-054's BRAF-mutant subgroup, whose interval is printed at 99%. Read as 95% it would be 0.682 to 1.524.
      ["1.020", "0.733", "1.418", "not-distinguished"],
    ]);
  });

  it("writes the same report from the same graph, and the committed one is current", () => {
    const record = testMeasurement("indirect-backtest");
    const result = measureBacktest(g);
    record(result);
    const { text } = result;
    expect(report(g)).toBe(text);
    expect(text).not.toMatch(/[–—]/);
    expect(readFileSync(resolve(__dirname, "../../docs/proposals/indirect-backtest.md"), "utf8")).toBe(text);
  });
});
