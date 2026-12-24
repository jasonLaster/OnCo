import { describe, expect, it } from "vitest";
import { effectTimeText, timeVaryingRatioModel, untypedRatioTime } from "./effect-time";
import { PaperResultSchema, unsourcedNumbers, type PaperResult } from "./paper-result";
import { paperResults } from "../data/paper-results";
import { argumentGraph } from "../data/reasoning";
import { doubtName } from "./reasoning/argument";
import { figureOf } from "./reasoning/trial-outcomes";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
type Ratio = Extract<PaperResult, { kind: "relative-effect" }>;
const ratios = (pmid: string) => paperResults[pmid].filter((r): r is Ratio => r.kind === "relative-effect");
const POSH = "29337092";
const posh = new Map(ratios(POSH).filter(r => r.id?.startsWith("p288-posh-")).map(r => [r.id!, r]));
const years = (n: number) => ({ at: { value: n, unit: "years" as const } });
const ok = (r: unknown) => PaperResultSchema.safeParse(r).success;

describe("a ratio with a time of its own", () => {
  const base = posh.get("p288-posh-tn-os-2-hr")!;

  it("is a moment or a stretch of follow-up, on a hazard ratio", () => {
    expect(ok(base)).toBe(true);
    expect(ok({ ...base, effectTime: { until: { value: 2, unit: "years" } } })).toBe(true);
    expect(ok({ ...base, effectTime: { from: { value: 2, unit: "years" }, until: { value: 5, unit: "years" } } })).toBe(true);
    expect(ok({ ...base, effectTime: {} })).toBe(false);
    expect(ok({ ...base, effectTime: { from: { value: 5, unit: "years" }, until: { value: 2, unit: "years" } } })).toBe(false);
    expect(ok({ ...base, effectTime: { at: { value: 0, unit: "years" } } })).toBe(false);
    expect(ok({ ...base, effectTime: { at: { value: 2, unit: "years" }, until: { value: 5, unit: "years" } } })).toBe(false);
    expect(ok({ ...base, effectTime: "2 years" })).toBe(false);
  });

  it("is refused on an odds or risk ratio, and a rate ratio takes a period but not a moment", () => {
    const plain = { ...base, hazards: undefined, model: undefined };
    for (const measure of ["odds-ratio", "risk-ratio"]) expect(ok({ ...plain, measure }), measure).toBe(false);
    expect(ok({ ...plain, measure: "rate-ratio" })).toBe(false);
    expect(ok({ ...plain, measure: "rate-ratio", effectTime: { until: { value: 2, unit: "years" } } })).toBe(true);
  });

  it("cannot sit beside proportional hazards, under which one ratio holds throughout", () => {
    expect(ok({ ...base, hazards: "proportional" })).toBe(false);
    expect(ok({ ...base, hazards: "non-proportional" })).toBe(true);
    expect(ok({ ...base, hazards: undefined })).toBe(true);
  });

  it("is required when the model's name says the ratio changes over time", () => {
    expect(ok({ ...base, effectTime: undefined })).toBe(false);
    expect(ok({ ...base, effectTime: undefined, model: { type: "cox", name: "Step function for a time-varying coefficient" } })).toBe(false);
    // The exposure changes here, not the ratio: one ratio still covers the follow-up.
    for (const name of ["Time-dependent exposure", "Time-dependent Cox model", "Cox model with a time-dependent covariate", "Lifetime-varying hazards"]) {
      expect(timeVaryingRatioModel(name), name).toBe(false);
      expect(ok({ ...base, effectTime: undefined, hazards: undefined, model: { type: "cox", name } }), name).toBe(true);
    }
    for (const name of ["Flexible parametric survival model with time-varying hazards", "Univariable survival analysis with a time-varying hazard ratio", "Time-dependent effects", "time varying coefficients"]) {
      expect(timeVaryingRatioModel(name), name).toBe(true);
    }
  });

  it("must be printed in the quotation the row was read from", () => {
    expect(unsourcedNumbers(base)).toEqual([]);
    expect(unsourcedNumbers({ ...base, effectTime: years(7) })).toEqual([7]);
  });

  it("is said in words wherever the estimate is printed", () => {
    expect(effectTimeText(base)).toBe("at 2 years");
    expect(effectTimeText({ ...base, effectTime: { at: { value: 1, unit: "years" } } })).toBe("at 1 year");
    expect(effectTimeText({ ...base, effectTime: { until: { value: 28, unit: "months" } } })).toBe("up to 28 months");
    expect(effectTimeText({ ...base, effectTime: { from: { value: 28, unit: "months" } } })).toBe("from 28 months");
    expect(effectTimeText({ ...base, effectTime: { from: { value: 2, unit: "years" }, until: { value: 5, unit: "years" } } })).toBe("from 2 to 5 years");
    expect(effectTimeText({ ...base, effectTime: { from: { value: 6, unit: "months" }, until: { value: 2, unit: "years" } } })).toBe("from 6 months to 2 years");
    expect(effectTimeText({ ...base, effectTime: undefined })).toBe("");
    expect(effectTimeText({ kind: "landmark-rate", effectTime: years(2) })).toBe("");
    expect(figureOf(base)).toBe("HR at 2 years 0.59 (95% CI 0.35 to 0.99)");
    expect(figureOf(posh.get("p288-posh-cc-all-os-mva")!)).toBe("HR 0.87 (95% CI 0.66 to 1.13)");
  });
});

/**
 * POSH (PMID 29337092, PMC5805863). Read against the archived JATS and supp/mmc1.pdf (SHA-256 4559eb7e…d948b0).
 * Results: "overall survival was significantly better at 2 years … HR 0·59 [95% CI 0·35–0·99]", "Overall survival at
 * 5 years was … HR 1·13 [95% CI 0·70–1·84]", "and at 10 years was … HR 2·12 [95% CI 0·82–5·49]". Appendix Figure 7:
 * "(A) Overall Survival (OS) by BRCA status – analysis population (PH assumption met)", "(E) OS by BRCA status – TNBC
 * population (PH assumption not met)"; B, C, D and G met, F, H and I not met.
 */
describe("POSH: ratios by carrier status at 2, 5 and 10 years", () => {
  const timed = [...posh.values()].filter(r => r.effectTime);

  it("types the time on every ratio the paper prints for one time, and on no other", () => {
    expect(timed).toHaveLength(45);
    for (const r of posh.values()) {
      const named = /\bat (\d+) years\b/.exec(r.endpoint)?.[1];
      expect(r.effectTime, r.id).toEqual(named ? years(Number(named)) : undefined);
      expect(timeVaryingRatioModel(r.model?.name), r.id).toBe(Boolean(named));
      expect(r.timeOrigin, r.id).toBe("diagnosis");
    }
    expect(ratios(POSH).filter(r => !posh.has(r.id ?? "")).map(r => [r.id, r.effectTime])).toEqual([["mst-posh", undefined]]);
  });

  it("keeps the three triple-negative ratios apart: the point estimate changes side between 2 and 10 years", () => {
    const at = (id: string) => { const r = posh.get(id)!; return [r.effectTime, r.estimate, r.confidenceInterval?.lower, r.confidenceInterval?.upper, r.hazards]; };
    expect(at("p288-posh-tn-os-2-hr")).toEqual([years(2), 0.59, 0.35, 0.99, "non-proportional"]);
    expect(at("p288-posh-tn-os-5-hr")).toEqual([years(5), 1.13, 0.7, 1.84, "non-proportional"]);
    expect(at("p288-posh-tn-os-10-hr")).toEqual([years(10), 2.12, 0.82, 5.49, "non-proportional"]);
    expect(at("p288-posh-bm-os-2-hr")).toEqual([years(2), 0.52, 0.29, 0.91, "non-proportional"]);
    expect(at("p288-posh-bm-os-5-hr")).toEqual([years(5), 0.98, 0.58, 1.65, "non-proportional"]);
    expect(at("p288-posh-new-os-10-hr")).toEqual([years(10), 1.24, 0.39, 3.96, "non-proportional"]);
    // The paper prints no carrier ratio for the whole follow-up in triple-negative disease, so none may appear here.
    const carrier = [...posh.values()].filter(r => r.group === "BRCA-positive" && ["p288-posh-tn", "p288-posh-bm", "p288-posh-new"].includes(r.cohort!));
    expect(carrier).toHaveLength(30);
    expect(carrier.every(r => r.effectTime)).toBe(true);
  });

  it("records the proportional-hazards test only for the analyses Appendix Figure 7 names", () => {
    const status = (v: string) => [...posh.values()].filter(r => r.hazards === v).map(r => r.id!).sort();
    // Panels A, B, C, D and G: multivariable analyses of carrier status in the analysis population.
    expect(status("proportional")).toEqual(["p288-posh-cc-all-ddfs-mva", "p288-posh-cc-all-draw-mva", "p288-posh-cc-all-os-mva", "p288-posh-cc-one-os-mva", "p288-posh-cc-two-os-mva"]);
    // Panels E, F, H and I: multivariable analyses of carrier status in the triple-negative population.
    const failed = status("non-proportional");
    expect(failed).toHaveLength(18);
    for (const id of failed) {
      const r = posh.get(id)!;
      expect(r.adjustment, id).toBe("adjusted");
      expect(r.group, id).toBe("BRCA-positive");
      expect(["p288-posh-tn", "p288-posh-bm", "p288-posh-new"], id).toContain(r.cohort);
      expect(r.effectTime, id).toBeDefined();
    }
    // The figure names multivariable analyses and carrier status: univariable rows and covariates carry no status,
    // and the oestrogen-receptor rows carry their time without one.
    for (const r of posh.values()) {
      if (r.adjustment === "unadjusted" || !/^BRCA/.test(r.group ?? "")) expect(r.hazards, r.id).toBeUndefined();
    }
    const er = [...posh.values()].filter(r => r.group === "ER+");
    expect(er).toHaveLength(15);
    expect(er.every(r => r.effectTime && r.hazards === undefined)).toBe(true);
    // Panel A is also the principal comparison, which the mastectomy slice holds.
    expect(ratios(POSH).find(r => r.id === "mst-posh")).toMatchObject({ estimate: 0.96, hazards: "proportional" });
    expect(ratios(POSH).find(r => r.id === "mst-posh")?.effectTime).toBeUndefined();
  });

  it("raises a time-specific doubt in place of the averaging one, cleared by citing another time from the same people", () => {
    const g = argumentGraph();
    const named = (claim: Parameters<typeof g.doubts>[0]) => g.doubts(claim).map(d => [doubtName(d), d.status, d.advisory]);
    const two = g.claims.get("p288-posh-tn-os-2-hr-claim")!;
    expect(named(two)).toContainEqual(["time-specific", "residual", true]);
    expect(named(two).map(d => d[0])).not.toContain("non-proportional");
    expect(g.doubts(two).find(d => doubtName(d) === "time-specific")?.statement).toMatch(/^ratio at 2 years only\b/);
    const line = two.evidence[0];
    const also = (result: string) => named({ ...two, evidence: [...two.evidence, { ...line, result }] }).filter(d => d[0] === "time-specific").length;
    expect(also("p288-posh-tn-os-10-hr")).toBe(0);
    // The same time from another model, a landmark rate, and other people do not show how the ratio moves.
    expect(also("p288-posh-cc-tn-os-mva-2")).toBeGreaterThan(0);
    expect(also("p288-posh-tn-os-2")).toBe(1);
    expect(also("p288-posh-cc-all-os-er-10")).toBeGreaterThan(0);
    expect(also("p288-posh-bm-os-5-hr")).toBeGreaterThan(0);
    // A ratio for the whole follow-up raises neither doubt here.
    const whole = g.claims.get("p288-posh-cc-all-os-mva-claim")!;
    expect(named(whole).map(d => d[0])).not.toContain("time-specific");
    expect(named(whole).map(d => d[0])).not.toContain("non-proportional");
  }, SLOW_MS);
});

describe("the rest of the corpus", () => {
  const all = Object.entries(paperResults).flatMap(([pmid, rows]) => rows.filter((r): r is Ratio => r.kind === "relative-effect").map(r => ({ pmid, r })));

  it("types PARADIGM's two periods from the sentence that names them", () => {
    const rows = ratios("37071094").filter(r => r.effectTime);
    expect(rows.map(r => [r.endpoint, effectTimeText(r), r.estimate])).toEqual([
      ["Overall survival, first 28 months", "up to 28 months", 1.04],
      ["Overall survival, after 28 months", "from 28 months", 0.63],
      ["Overall survival, first 28 months", "up to 28 months", 1],
      ["Overall survival, after 28 months", "from 28 months", 0.67],
    ]);
    for (const r of rows) expect(r.source.text).toContain("during the first 28 months");
  });

  it("keeps the early and late estimates with the periods the papers report", () => {
    const periods = (pmid: string) => ratios(pmid).filter(r => r.effectTime).map(r => {
      expect(unsourcedNumbers(r)).toEqual([]);
      return [r.estimate, effectTimeText(r)];
    });
    expect(periods("29946728")).toEqual([[0.2, "up to 1.85 months"], [0.12, "from 1.85 months"]]);
    expect(ratios("29946728").filter(r => r.effectTime).map(r => r.hazards)).toEqual(["non-proportional", "non-proportional"]);
    expect(periods("38740044")).toEqual([[1.28, "up to 42 months"]]);
    expect(periods("41037274")).toEqual([2.93, 1.61, 1.56, 0.58].map(hr => [hr, "from 6 years"]));
    expect(periods("43013837")).toEqual([
      [0.99, "up to 6 months"], [0.42, "from 6 months"],
      [1.01, "up to 6 months"], [0.5, "from 6 months"],
    ]);
  });

  // The inventory predates the later timed cohorts. Pin the direction and unit
  // for every additional row, including each sensitivity analysis censoring year.
  const laterPeriods = {
    "24091623": Array(9).fill({ until: { value: 2.75, unit: "years" } }),
    "27890936": Array(3).fill({ at: { value: 6, unit: "months" } }),
    "29106448": [years(1)],
    "29615082": [{ until: { value: 18, unit: "months" } }],
    "36649570": [0, 1, 2, 3, 4, 5, 6, 7].map(i => i === 6
      ? { from: { value: 5, unit: "years" } } : { until: { value: 5, unit: "years" } }),
    "39047219": Array(2).fill({ from: { value: 5.2, unit: "years" } }),
    "39360943": [3, 6, 3, 6].map(value => ({ from: { value, unit: "months" } })),
    "41188218": Array.from({ length: 6 }, () => [5, 6, 7, 8, 9, 10].map(value => ({ until: { value, unit: "years" } }))).flat(),
    "41436191": [
      { until: { value: 12, unit: "months" } },
      { from: { value: 12, unit: "months" }, until: { value: 36, unit: "months" } },
      { from: { value: 36, unit: "months" } },
    ],
  };
  it.each(Object.entries(laterPeriods))("preserves the reported windows in PMID %s", (pmid, expected) => {
    const rows = ratios(pmid).filter(r => r.effectTime);
    expect(rows.map(r => r.effectTime)).toEqual(expected);
    for (const r of rows) expect(unsourcedNumbers(r), r.id).toEqual([]);
  });

  it("holds no ratio typed against its own model or scale", () => {
    for (const { pmid, r } of all) {
      if (r.effectTime) expect(r.hazards, `${pmid} ${r.id ?? r.endpoint}`).not.toBe("proportional");
      if (r.effectTime && "at" in r.effectTime) expect(r.measure, `${pmid} ${r.id ?? r.endpoint}`).toBe("hazard-ratio");
      if (r.measure === "hazard-ratio" && timeVaryingRatioModel(r.model?.name)) expect(r.effectTime, `${pmid} ${r.id ?? r.endpoint}`).toBeDefined();
    }
    expect(new Set(all.filter(x => x.r.effectTime).map(x => x.pmid))).toEqual(new Set([POSH, "37071094", "29946728", "38740044", "41037274", "43013837", ...Object.keys(laterPeriods)]));
  });

  /**
   * Hazard ratios whose endpoint says "at N years" and which carry no time. Each needs its source read: the time is
   * typed if the publication printed the ratio for that time, and taken out of the endpoint if the ratio covers
   * follow-up. This list only shrinks. It is not filled from the endpoint string, which is how the error it guards
   * against would be made.
   */
  // PMID 38238616 reports one-year survival probabilities but gives no time-specific hazard model.
  const UNRESOLVED_TIMING: Record<string, number> = { "38238616": 4 };

  it("has no new hazard ratio that names a time in its endpoint and leaves it untyped", () => {
    const found: Record<string, number> = {};
    for (const { pmid, r } of all) if (untypedRatioTime(r)) found[pmid] = (found[pmid] ?? 0) + 1;
    expect(found).toEqual(UNRESOLVED_TIMING);
    expect(untypedRatioTime({ kind: "relative-effect", measure: "hazard-ratio", endpoint: "Time to progression by age (per 10 years)" })).toBeUndefined();
    expect(untypedRatioTime({ kind: "relative-effect", measure: "hazard-ratio", endpoint: "5-year overall survival" })).toBeUndefined();
    expect(untypedRatioTime({ kind: "relative-effect", measure: "odds-ratio", endpoint: "Response at 12 weeks" })).toBeUndefined();
    expect(untypedRatioTime({ kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival at 2 years" })).toBe("at 2 years");
  });
});
