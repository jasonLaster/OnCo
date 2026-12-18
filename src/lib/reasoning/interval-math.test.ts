import { describe, expect, it } from "vitest";
import { criticalValue, decimalsOf, logStandardError, normalCdf, normalQuantile, Z95 } from "./interval-math";

describe("the standard normal quantile", () => {
  // Reference values to sixteen figures.
  const known: [number, number][] = [
    [0.5, 0], [0.75, 0.6744897501960817], [0.9, 1.2815515655446004], [0.95, 1.6448536269514722], [0.975, 1.959963984540054],
    [0.99, 2.3263478740408408], [0.995, 2.5758293035489004], [0.9995, 3.2905267314919255],
  ];

  it("is right to 1e-9 at every level a publication prints, on both sides", () => {
    for (const [p, z] of known) {
      expect(Math.abs(normalQuantile(p) - z), String(p)).toBeLessThan(1e-9);
      expect(Math.abs(normalQuantile(1 - p) + z), String(1 - p)).toBeLessThan(1e-9);
    }
    expect(Math.abs(criticalValue(95) - Z95)).toBeLessThan(1e-12);
    expect(criticalValue(99.9)).toBeCloseTo(3.2905267314919255, 9);
  });

  it("inverts the distribution function across the whole range", () => {
    let worst = 0;
    for (let p = 1e-7; p < 1; p += 0.00037) worst = Math.max(worst, Math.abs(normalCdf(normalQuantile(p)) - p) / Math.min(p, 1 - p));
    expect(worst).toBeLessThan(1e-9);
    expect(normalCdf(0)).toBe(0.5);
    expect(normalCdf(Infinity)).toBe(1);
    expect(normalCdf(-Infinity)).toBe(0);
    // The series and the tail's continued fraction meet at five standard deviations.
    expect(Math.abs(normalCdf(-5.0000001) - normalCdf(-4.9999999))).toBeLessThan(1e-12);
  });

  it("refuses a probability that is not strictly between 0 and 1", () => {
    for (const p of [0, 1, -0.1, 1.5, NaN]) expect(() => normalQuantile(p)).toThrow(RangeError);
    for (const level of [0, 100, 120]) expect(() => criticalValue(level)).toThrow(RangeError);
  });
});

describe("a ratio's standard error from its printed interval", () => {
  it("uses the level the interval states: NADINA's 99.9% interval is not a 95% one", () => {
    // nadina-efs-hr-2024: 0.32 (99.9% CI 0.15 to 0.66).
    const stated = logStandardError({ estimate: 0.32, lower: 0.15, upper: 0.66, levelPercent: 99.9 });
    const assumed = logStandardError({ estimate: 0.32, lower: 0.15, upper: 0.66, levelPercent: 95 });
    if (!stated.ok || !assumed.ok) throw new Error("unreachable");
    expect(stated.printed).toBeCloseTo(0.2251, 4);
    expect(assumed.printed).toBeCloseTo(0.378, 4);
    expect(assumed.printed / stated.printed).toBeCloseTo(1.679, 3);
  });

  it("never assumes a level that is not stated", () => {
    expect(logStandardError({ estimate: 0.78, lower: 0.64, upper: 0.95 })).toMatchObject({ ok: false, issue: "ci-level-missing" });
  });

  it("widens by the rounding of the printed bounds and never narrows", () => {
    const se = logStandardError({ estimate: 0.78, lower: 0.64, upper: 0.95, levelPercent: 95 });
    if (!se.ok) throw new Error("unreachable");
    expect(se.decimals).toBe(2);
    expect(se.printed).toBeCloseTo((Math.log(0.95) - Math.log(0.64)) / (2 * Z95), 12);
    expect(se.widened).toBeCloseTo((Math.log(0.955) - Math.log(0.635)) / (2 * Z95), 12);
    expect(se.widened).toBeGreaterThan(se.printed);
    // A coarser print widens more.
    const coarse = logStandardError({ estimate: 0.78, lower: 0.64, upper: 0.95, levelPercent: 95, decimals: 1 });
    if (!coarse.ok) throw new Error("unreachable");
    expect(coarse.widened).toBeGreaterThan(se.widened);
  });

  it("refuses an interval the estimate is not the geometric centre of, at its printed precision", () => {
    // olympia-idfs-hr-neoadjuvant-2026: 0.648 (0.508 to 0.823). The centre of the bounds is 0.6466.
    expect(logStandardError({ estimate: 0.648, lower: 0.508, upper: 0.823, levelPercent: 95 })).toMatchObject({ ok: false, issue: "ci-log-asymmetry" });
    // The same three numbers printed to two places are within rounding of symmetric.
    expect(logStandardError({ estimate: 0.65, lower: 0.51, upper: 0.82, levelPercent: 95 }).ok).toBe(true);
    expect(logStandardError({ estimate: 0.9, lower: 0.5, upper: 0.95, levelPercent: 95 })).toMatchObject({ ok: false, issue: "ci-log-asymmetry" });
  });

  it("refuses numbers that are not an estimate inside a positive interval", () => {
    for (const r of [
      { estimate: 0, lower: 0, upper: 1.04 }, { estimate: 0.5, lower: 0.6, upper: 0.9 }, { estimate: 1.2, lower: 0.6, upper: 0.9 },
      { estimate: 0.7, lower: -0.1, upper: 0.9 }, { estimate: 0.7, lower: 0.5, upper: Infinity },
    ]) expect(logStandardError({ ...r, levelPercent: 95 }), JSON.stringify(r)).toMatchObject({ ok: false, issue: "invalid-log-estimate" });
    expect(logStandardError({ estimate: 0.7, lower: 0.5, upper: 0.9, levelPercent: 100 })).toMatchObject({ ok: false, issue: "invalid-log-estimate" });
  });

  it("counts decimal places as stored", () => {
    expect([0.648, 0.8, 1, 12.25, 1e-7].map(decimalsOf)).toEqual([3, 1, 0, 2, 7]);
  });
});
