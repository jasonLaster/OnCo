import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { CohortSchema, EnrolmentEnvelopeSchema, type ArgumentGraph, type Cohort, type EnrolmentEnvelope } from "./argument";
import { optionSituations } from "./decision";
import { validatePlan } from "./reasoner";
import {
  ENVELOPE_CRITERIA, auditEnvelopeGrounding, auditEnvelopeSituationAgreement, encodedCriteria, envelopeNumberGrounding, envelopeRootCohorts,
  envelopeSituationDisagreements, envelopeVerdict, evaluateEnrolmentEnvelope, optionEnrolment, optionEnvelopeCohorts, optionRootCohorts, quoteNumbers,
  resolveCohortEnvelope, type EnvelopeCriterion, type EnvelopeFit, type EnvelopeGraph, type ReadEnvelope,
} from "./enrolment-envelope";
import { DIMENSIONS, numericBands, type Situation } from "./situation";
import { compareOptionsForBoard, envelopeGraph } from "./tumor-board";

const quote = (text: string) => ({ label: "Protocol eligibility criteria", url: "https://example.org/protocol", text, checkedOn: "2026-12-12" });

/** A first-line protocol: ECOG 0-1, adults to 75, treated stable brain metastases, CrCl 30, LVEF 50. */
const FIRST_LINE: EnrolmentEnvelope = {
  ecogMax: 1, ageMin: 18, ageMax: 75, cns: "treated-stable-only", renalMinCrCl: 30, lvefMin: 50,
  enrolled: { ecog2Percent: 0, medianAge: 56 },
  sources: [quote("Patients aged 18 to 75 years with ECOG performance status 0 or 1, creatinine clearance of at least 30 mL/min and LVEF of at least 50%; median age 56 years; 0% had ECOG 2. Brain metastases allowed if treated and stable.")],
};
const OLDER: EnrolmentEnvelope = { ecogMax: 2, ageMin: 70, cns: "asymptomatic-allowed", renalMinCrCl: 60, enrolled: { ecog2Percent: 12.5 }, sources: [quote("Aged 70 or older, ECOG 0 to 2 (12.5% ECOG 2), creatinine clearance 60 mL/min or more.")] };
const BRAIN: EnrolmentEnvelope = { cns: "required", leptomeningeal: "excluded", sources: [quote("Untreated or progressing brain metastases required; leptomeningeal disease excluded.")] };
/** No performance-status limit recorded (as for MARIPOSA in the Wave 15 data). */
const NO_ECOG: EnrolmentEnvelope = { ageMin: 18, cns: "asymptomatic-allowed", sources: [quote("18 Years. A participant with asymptomatic or previously treated and stable brain metastases may participate.")] };
/** No performance-status limit recorded, but the share enrolled reported (as for RELATIVITY-047). */
const NO_ECOG_REPORTED: EnrolmentEnvelope = {
  ageMin: 12, cns: "treated-stable-only", enrolled: { ecog2Percent: 0, cnsPercent: 2.4 },
  sources: [quote("12 years of age or older; 0% ECOG 2; 2.4% had brain metastases, treated and stable.")],
};
/** An exclusive ejection-fraction floor and a serum-creatinine route (as for DREAMseq). */
const EXCLUSIVE_LVEF: ReadEnvelope = {
  ecogMax: 1, renalMinCrCl: 40, renalSerumCreatinineAlternative: "or serum creatinine at most 1.5 times the upper limit of normal",
  lvefMin: 45, lvefMinExclusive: true,
  sources: [quote("ECOG 0 or 1. Serum creatinine =< 1.5 x ULN or CrCl >= 40 ml/min. Excluded: LVEF =< 45%.")],
};
/** A lower clearance floor for women and no other route (SECOMBIT's floors, without its serum creatinine route). */
const FEMALE_FLOOR: ReadEnvelope = { renalMinCrCl: 60, renalMinCrClFemale: 50, sources: [quote("creatinine clearance >= 60 mL/min in males and >= 50 mL/min in females")] };
/** An exclusive clearance floor (as for ASCENT's CrCl > 60 mL/min). */
const EXCLUSIVE_CRCL: ReadEnvelope = { renalMinCrCl: 60, renalMinCrClExclusive: true, sources: [quote("creatinine clearance [CrCL] > 60 mL/min")] };

function graph(cohorts: Cohort[], links: { claim: string; result: string; cohort: string; direction?: string }[] = []): EnvelopeGraph {
  return {
    cohorts: new Map(cohorts.map(c => [c.id, c])),
    claims: new Map(links.map(l => [l.claim, { evidence: links.filter(x => x.claim === l.claim).map(x => ({ result: x.result, direction: x.direction ?? "supports" })) }])),
    results: new Map(links.map(l => [l.result, { result: { cohort: l.cohort } }])),
  };
}
const cohort = (id: string, extra: Partial<Cohort> = {}): Cohort => ({ id, description: id, ...extra });
const fitOf = (r: { findings: { criterion: EnvelopeCriterion; fit: EnvelopeFit }[] }, c: EnvelopeCriterion) => r.findings.find(f => f.criterion === c)!.fit;

describe("EnrolmentEnvelopeSchema", () => {
  it("leaves every existing cohort valid and adds an optional, quoted envelope", () => {
    expect(CohortSchema.safeParse({ id: "trial-itt", description: "ITT" }).success).toBe(true);
    expect(CohortSchema.safeParse({ id: "trial-itt", description: "ITT", envelope: FIRST_LINE }).success).toBe(true);
    expect(EnrolmentEnvelopeSchema.safeParse({ ecogMax: 1, sources: [] }).success, "an unsourced envelope").toBe(false);
    expect(EnrolmentEnvelopeSchema.safeParse({ ecogMax: 5, sources: FIRST_LINE.sources }).success, "ECOG above 4").toBe(false);
    expect(EnrolmentEnvelopeSchema.safeParse({ ageMin: 80, ageMax: 75, sources: FIRST_LINE.sources }).success, "ageMin above ageMax").toBe(false);
    expect(EnrolmentEnvelopeSchema.safeParse({ cns: true, sources: FIRST_LINE.sources }).success, "CNS is not a boolean").toBe(false);
    expect(EnrolmentEnvelopeSchema.safeParse({ ...FIRST_LINE, sources: [{ ...FIRST_LINE.sources[0], checkedOn: undefined }] }).success, "a quote without checkedOn").toBe(false);
  });
});

describe("guard 2: inheritance through containedIn", () => {
  const g = graph([
    cohort("trial", { envelope: FIRST_LINE }),
    cohort("trial-sub", { containedIn: "trial" }),
    cohort("trial-sub-sub", { containedIn: ["trial-sub"] }),
    cohort("trial-own", { containedIn: "trial", envelope: OLDER }),
    cohort("other", { envelope: OLDER }),
    cohort("pooled", { containedIn: ["trial", "other"] }),
    cohort("bare"),
    cohort("loop-a", { containedIn: "loop-b" }),
    cohort("loop-b", { containedIn: "loop-a" }),
  ]);

  it("reads a cohort's own envelope before its parent's, field by field", () => {
    expect(resolveCohortEnvelope(g, "trial")).toMatchObject({ envelope: FIRST_LINE, from: "trial", inherited: false, chain: ["trial"] });
    const own = resolveCohortEnvelope(g, "trial-own");
    expect(own).toMatchObject({ from: "trial-own", inherited: false, chain: ["trial-own", "trial"] });
    // Its own bounds win; the parent's bounds it does not state still hold, and the parent's figures are kept.
    expect(own.envelope).toMatchObject({ ecogMax: 2, ageMin: 70, ageMax: 75, cns: "asymptomatic-allowed", renalMinCrCl: 60, lvefMin: 50 });
    expect(own.envelope!.enrolled).toEqual({ ecog2Percent: 12.5, medianAge: 56 });
    expect(own.envelope!.sources).toEqual([...OLDER.sources, ...FIRST_LINE.sources]);
    expect(envelopeNumberGrounding(own.envelope!)).toEqual([]);
    expect(evaluateEnrolmentEnvelope(g, "trial-own", {}, { ageYears: 76 }).findings[1]).toMatchObject({ fit: "outside", bound: "aged 70 to 75" });
  });

  it("merges a bound with its qualifiers, never a child's floor with a parent's exclusivity", () => {
    const merged = graph([
      cohort("p", { envelope: EXCLUSIVE_LVEF }),
      cohort("c", { containedIn: "p", envelope: { lvefMin: 50, renalMinCrCl: 30, sources: [quote("LVEF 50% or more; CrCl 30 mL/min or more")] } }),
    ]);
    const e = resolveCohortEnvelope(merged, "c").envelope as ReadEnvelope;
    expect(e).toMatchObject({ ecogMax: 1, lvefMin: 50, renalMinCrCl: 30 });
    expect(e.lvefMinExclusive).toBeUndefined();
    expect(e.renalSerumCreatinineAlternative).toBeUndefined();
    expect(fitOf(evaluateEnrolmentEnvelope(merged, "c", {}, { lvefPercent: 50 }), "cardiac")).toBe("inside");
  });

  it("inherits from the nearest ancestor up a chain of single parents", () => {
    expect(resolveCohortEnvelope(g, "trial-sub")).toMatchObject({ envelope: FIRST_LINE, from: "trial", inherited: true });
    expect(resolveCohortEnvelope(g, "trial-sub-sub")).toMatchObject({ envelope: FIRST_LINE, from: "trial", inherited: true });
    expect(evaluateEnrolmentEnvelope(g, "trial-sub-sub", { performanceStatus: ["2"] })).toMatchObject({ from: "trial", inherited: true, fit: "outside" });
  });

  it("never guesses between two parents, and stops on a cycle", () => {
    expect(resolveCohortEnvelope(g, "pooled")).toMatchObject({ envelope: undefined, reason: "ambiguous", parents: ["trial", "other"] });
    const pooled = evaluateEnrolmentEnvelope(g, "pooled", { performanceStatus: ["2"] });
    expect(pooled.missing).toBe("ambiguous");
    expect(pooled.findings.every(f => f.fit === "not-stated")).toBe(true);
    expect(resolveCohortEnvelope(g, "bare")).toMatchObject({ envelope: undefined, reason: "none" });
    expect(resolveCohortEnvelope(g, "nowhere")).toMatchObject({ envelope: undefined, reason: "unknown-cohort" });
    expect(resolveCohortEnvelope(g, "loop-a")).toMatchObject({ envelope: undefined, reason: "cycle" });
    expect(envelopeRootCohorts(g, "pooled")).toEqual(["other", "trial"]);
  });
});

describe("evaluateEnrolmentEnvelope", () => {
  const g = graph([cohort("t", { envelope: FIRST_LINE }), cohort("o", { envelope: OLDER }), cohort("b", { envelope: BRAIN }), cohort("n")]);

  it("returns one finding per criterion, not-stated where the protocol bound is not recorded", () => {
    const r = evaluateEnrolmentEnvelope(g, "b", {});
    expect(r.findings.map(f => f.criterion)).toEqual([...ENVELOPE_CRITERIA]);
    expect(r.findings.filter(f => f.fit === "not-stated").map(f => f.criterion)).toEqual(["ecog", "age", "renal", "cardiac"]);
    expect(fitOf(r, "cns")).toBe("unknown");
    expect(evaluateEnrolmentEnvelope(g, "n", { performanceStatus: ["2"] }).fit).toBe("not-stated");
  });

  it("reads performance status by band and by measured score", () => {
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1"] }), "ecog")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["2"] }), "ecog")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1", "2"] }), "ecog")).toBe("unknown");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ecogScore: 2 }), "ecog")).toBe("outside");
    const o = evaluateEnrolmentEnvelope(g, "o", { performanceStatus: ["2"] });
    expect(o.findings[0]).toMatchObject({ fit: "inside", enrolled: { percent: 12.5, of: "ECOG 2" } });
  });

  it("reads age in completed years, measured age before the band", () => {
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { ageBand: ["under-70"] }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 75 }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 75.9 }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 76 }), "age")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 17 }), "age")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "o", { ageBand: ["70-or-older"] }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "o", { ageBand: ["under-70"] }), "age")).toBe("outside");
  });

  it("uses the adult floor only for the band, preserving narrower limits and measured ages", () => {
    const trials = graph([
      cohort("adult", { envelope: NO_ECOG }),
      cohort("younger", { envelope: NO_ECOG_REPORTED }),
      cohort("capped", { envelope: { ageMin: 18, ageMax: 65, sources: [quote("Ages 18 to 65")] } }),
      cohort("older", { envelope: { ageMin: 21, sources: [quote("Aged 21 or older")] } }),
    ]);
    const under: Partial<Situation> = { ageBand: ["under-70"] };
    expect(fitOf(evaluateEnrolmentEnvelope(trials, "adult", under), "age")).toBe("inside");
    for (const id of ["younger", "capped", "older"]) expect(fitOf(evaluateEnrolmentEnvelope(trials, id, under), "age"), id).toBe("unknown");
    expect(fitOf(evaluateEnrolmentEnvelope(trials, "capped", { ageBand: ["70-or-older"] }), "age")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { ageBand: ["70-or-older"] }), "age")).toBe("unknown");
    const minor = evaluateEnrolmentEnvelope(trials, "adult", under, { ageYears: 17 });
    expect(minor.findings.find(f => f.criterion === "age")).toMatchObject({ via: "atom", fit: "outside", patient: 17 });
    expect(minor.conflicts).toBeUndefined();
  });

  it("flags a measured value outside every band the patient states, and reads the measurement", () => {
    const r = evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1"] }, { ecogScore: 3 });
    expect(r.findings[0]).toMatchObject({ fit: "outside", via: "atom", conflict: true });
    expect(evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1"] }, { ecogScore: 1 }).findings[0].conflict).toBeUndefined();
  });

  it("reads brain metastases on five protocol bounds, leptomeningeal disease apart", () => {
    const at = (c: string, s: Situation["cnsMetastasisStatus"]) => fitOf(evaluateEnrolmentEnvelope(g, c, { cnsMetastasisStatus: s }), "cns");
    expect(at("t", ["stable-treated"])).toBe("inside");
    expect(at("t", ["active-untreated"])).toBe("outside");
    expect(at("t", ["leptomeningeal"])).toBe("outside");
    expect(at("o", ["active-untreated"])).toBe("unknown");
    expect(at("o", ["leptomeningeal"])).toBe("unknown");
    expect(at("b", ["none"])).toBe("outside");
    expect(at("b", ["active-progressing"])).toBe("inside");
    expect(at("b", ["leptomeningeal"])).toBe("outside");
  });

  it("reads kidney function by band and clearance, heart function only by a measured fraction", () => {
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { renalFunction: ["crcl-30-to-59"] }), "renal")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { renalFunction: ["crcl-under-30"] }), "renal")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "o", { renalFunction: ["crcl-30-to-59"] }), "renal")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { creatinineClearanceMlMin: 29 }), "renal")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-reduced"] }), "cardiac")).toBe("unknown");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-reduced"] }, { lvefPercent: 45 }), "cardiac")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { lvefPercent: 50 }), "cardiac")).toBe("inside");
  });

  it("summarises a cohort: outside if any criterion is, inside only if every stated one is", () => {
    const full: Partial<Situation> = { performanceStatus: ["0-1"], cnsMetastasisStatus: ["none"], renalFunction: ["crcl-60-or-higher"] };
    expect(evaluateEnrolmentEnvelope(g, "t", full, { ageYears: 60, lvefPercent: 60 }).fit).toBe("inside");
    expect(evaluateEnrolmentEnvelope(g, "t", full, { ageYears: 60 }).fit).toBe("unknown");
    expect(evaluateEnrolmentEnvelope(g, "t", { ...full, performanceStatus: ["2"] }).fit).toBe("outside");
  });
});

describe("Wave 17B2: unrecorded bounds, reported shares, conflicts and strict floors", () => {
  const g = graph([
    cohort("t", { envelope: FIRST_LINE }), cohort("mariposa", { envelope: NO_ECOG }), cohort("relativity", { envelope: NO_ECOG_REPORTED }),
    cohort("dreamseq", { envelope: EXCLUSIVE_LVEF }), cohort("female", { envelope: FEMALE_FLOOR }), cohort("strict", { envelope: EXCLUSIVE_CRCL }),
  ]);

  it("never calls a patient inside when a fact they state has no recorded bound", () => {
    const settled: Partial<Situation> = { cnsMetastasisStatus: ["none"] };
    expect(evaluateEnrolmentEnvelope(g, "mariposa", settled, { ageYears: 60 }).fit).toBe("inside");
    const cases: [Partial<Situation>, Record<string, number>][] = [[{ ...settled, performanceStatus: ["3-4"] }, { ageYears: 60 }], [settled, { ageYears: 60, ecogScore: 4 }]];
    for (const [patient, atoms] of cases) {
      const r = evaluateEnrolmentEnvelope(g, "mariposa", patient, atoms);
      expect(r.findings[0]).toMatchObject({ criterion: "ecog", fit: "not-stated", bound: "" });
      expect(r.findings[0].via).not.toBe("none");
      expect(r.fit).toBe("unknown");
    }
    // Never outside on an unrecorded bound alone, and a recorded outside still wins.
    expect(evaluateEnrolmentEnvelope(g, "mariposa", { performanceStatus: ["3-4"] }, { ageYears: 16 }).fit).toBe("outside");
    const option = { id: "opt", appliesTo: { cancer: "nsclc" } as Situation, argumentsFor: [{ claim: "for", summary: "for" }] };
    const og = graph([cohort("mariposa", { envelope: NO_ECOG })], [{ claim: "for", result: "r", cohort: "mariposa" }]);
    expect(optionEnrolment(og, option, { ...settled, performanceStatus: ["3-4"] }, { ageYears: 60 }).fit).toBe("unknown");
    expect(optionEnrolment(og, option, settled, { ageYears: 60 }).fit).toBe("inside");
  });

  it("reports the share enrolled even where no bound is recorded", () => {
    expect(evaluateEnrolmentEnvelope(g, "relativity", { performanceStatus: ["2"] }).findings[0])
      .toMatchObject({ criterion: "ecog", fit: "not-stated", via: "band", patient: ["2"], enrolled: { percent: 0, of: "ECOG 2" } });
    expect(evaluateEnrolmentEnvelope(g, "relativity", {}, { ecogScore: 2 }).findings[0])
      .toMatchObject({ fit: "not-stated", via: "atom", patient: 2, enrolled: { percent: 0, of: "ECOG 2" } });
    expect(evaluateEnrolmentEnvelope(g, "relativity", { performanceStatus: ["0-1"] }).findings[0].enrolled).toBeUndefined();
    expect(evaluateEnrolmentEnvelope(g, "relativity", {}).findings[0]).toEqual({ criterion: "ecog", dimension: "performanceStatus", fit: "not-stated", bound: "", via: "none" });
  });

  it("carries a measured value that contradicts the stated band up to the cohort and the option", () => {
    const r = evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1"] }, { ecogScore: 2 });
    expect(r.conflicts).toEqual(["ecog"]);
    expect(evaluateEnrolmentEnvelope(g, "mariposa", { performanceStatus: ["0-1"] }, { ecogScore: 3 }).conflicts).toEqual(["ecog"]);
    expect(evaluateEnrolmentEnvelope(g, "t", { performanceStatus: ["0-1"] }, { ecogScore: 1 }).conflicts).toBeUndefined();
    const og = graph([cohort("t", { envelope: FIRST_LINE })], [{ claim: "for", result: "r", cohort: "t" }]);
    const option = { id: "opt", appliesTo: { cancer: "nsclc" } as Situation, argumentsFor: [{ claim: "for", summary: "for" }] };
    expect(optionEnrolment(og, option, { performanceStatus: ["0-1"], renalFunction: ["crcl-60-or-higher"] }, { ecogScore: 2, creatinineClearanceMlMin: 20 }).conflicts)
      .toEqual(["ecog", "renal"]);
    expect(optionEnrolment(og, option, { performanceStatus: ["0-1"] }, { ecogScore: 0 }).conflicts).toBeUndefined();
  });

  it("reads an exclusive ejection-fraction floor: 45 is outside DREAMseq's, 46 inside", () => {
    expect([44, 45, 45.5, 46].map(v => fitOf(evaluateEnrolmentEnvelope(g, "dreamseq", {}, { lvefPercent: v }), "cardiac")))
      .toEqual(["outside", "outside", "inside", "inside"]);
    expect(evaluateEnrolmentEnvelope(g, "dreamseq", {}, { lvefPercent: 46 }).findings[4].bound).toBe("left ventricular ejection fraction above 45%");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { lvefPercent: 50 }), "cardiac")).toBe("inside");
  });

  it("reads a serum-creatinine route, a lower floor for women and an exclusive clearance floor", () => {
    const renal = (c: string, v: number) => fitOf(evaluateEnrolmentEnvelope(g, c, {}, { creatinineClearanceMlMin: v }), "renal");
    const band = (c: string, b: Situation["renalFunction"]) => fitOf(evaluateEnrolmentEnvelope(g, c, { renalFunction: b }), "renal");
    // Below the clearance floor, the serum creatinine route may still admit the patient.
    expect([20, 39, 40, 80].map(v => renal("dreamseq", v))).toEqual(["unknown", "unknown", "inside", "inside"]);
    expect([band("dreamseq", ["crcl-under-30"]), band("dreamseq", ["crcl-30-to-59"]), band("dreamseq", ["crcl-60-or-higher"])]).toEqual(["unknown", "unknown", "inside"]);
    expect(evaluateEnrolmentEnvelope(g, "dreamseq", {}, { creatinineClearanceMlMin: 39 }).findings[3].bound)
      .toBe("creatinine clearance 40 mL/min or more, or serum creatinine at most 1.5 times the upper limit of normal");
    // Between the floors for women and for men, sex decides, and it is not read here.
    expect([49, 50, 55, 60].map(v => renal("female", v))).toEqual(["outside", "unknown", "unknown", "inside"]);
    expect([band("female", ["crcl-under-30"]), band("female", ["crcl-30-to-59"]), band("female", ["crcl-60-or-higher"])]).toEqual(["outside", "unknown", "inside"]);
    expect(evaluateEnrolmentEnvelope(g, "female", {}).findings[3].bound).toBe("creatinine clearance 60 mL/min or more (50 for women)");
    expect(envelopeNumberGrounding(FEMALE_FLOOR)).toEqual([]);
    expect(envelopeNumberGrounding({ ...FEMALE_FLOOR, renalMinCrClFemale: 45 })).toEqual([{ field: "renalMinCrClFemale", value: 45 }]);
    // CrCl > 60: 60 is outside, and the 60-or-higher band is not settled.
    expect([60, 60.5, 61].map(v => renal("strict", v))).toEqual(["outside", "inside", "inside"]);
    expect([band("strict", ["crcl-30-to-59"]), band("strict", ["crcl-60-or-higher"])]).toEqual(["outside", "unknown"]);
  });

  it("reads a sub-cohort's own envelope, with its parent's bounds, instead of skipping to the root", () => {
    const sg = graph(
      [cohort("trial", { envelope: FIRST_LINE }), cohort("trial-old", { containedIn: "trial", envelope: OLDER }), cohort("trial-sub", { containedIn: "trial" })],
      [{ claim: "old", result: "r-old", cohort: "trial-old" }, { claim: "sub", result: "r-sub", cohort: "trial-sub" }],
    );
    const opt = (claim: string) => ({ id: "opt", appliesTo: { cancer: "nsclc" } as Situation, argumentsFor: [{ claim, summary: claim }] });
    expect(optionEnvelopeCohorts(sg, opt("old"))).toEqual(["trial-old"]);
    // A sub-cohort with no envelope of its own reads its nearest ancestor's, once.
    expect(optionEnvelopeCohorts(sg, opt("sub"))).toEqual(["trial"]);
    const older: Partial<Situation> = { performanceStatus: ["2"], cnsMetastasisStatus: ["none"], renalFunction: ["crcl-60-or-higher"] };
    const r = optionEnrolment(sg, opt("old"), older, { ageYears: 72, lvefPercent: 55 });
    expect(r.fit).toBe("inside");
    expect(r.cohorts[0]).toMatchObject({ cohort: "trial-old", from: "trial-old", chain: ["trial-old", "trial"] });
    expect(optionEnrolment(sg, opt("old"), older, { ageYears: 76, lvefPercent: 55 }).fit).toBe("outside");
  });
});

describe("optionEnrolment", () => {
  const g = graph(
    [
      cohort("a", { envelope: FIRST_LINE }), cohort("a-sub", { containedIn: "a" }), cohort("b", { envelope: OLDER }), cohort("c"),
      cohort("d", { envelope: { ecogMax: 1, sources: [quote("ECOG performance status 0 or 1")] } }),
    ],
    [
      { claim: "for-a", result: "r-a", cohort: "a-sub" }, { claim: "for-b", result: "r-b", cohort: "b" },
      { claim: "for-c", result: "r-c", cohort: "c" }, { claim: "for-d", result: "r-d", cohort: "d" },
      { claim: "against", result: "r-x", cohort: "b", direction: "disputes" },
    ],
  );
  // Inside OLDER on every criterion it states except performance status, which the tests vary.
  const older = (performanceStatus: Situation["performanceStatus"]): Partial<Situation> => ({
    cancer: "nsclc", performanceStatus, ageBand: ["70-or-older"], cnsMetastasisStatus: ["none"], renalFunction: ["crcl-60-or-higher"],
  });
  const opt = (claims: string[], appliesTo: Situation | Situation[] = { cancer: "nsclc" }) => ({ id: "opt", appliesTo, argumentsFor: claims.map(claim => ({ claim, summary: claim })) });

  it("aggregates over the root cohorts of supporting results", () => {
    expect(optionEnrolment(g, opt(["for-a", "for-b"]), older(["2"])).fit).toBe("inside");
    // Every stated criterion must be settled inside: with age, brain and kidney facts missing, OLDER is unknown.
    expect(optionEnrolment(g, opt(["for-a", "for-b"]), { cancer: "nsclc", performanceStatus: ["2"] }).fit).toBe("unknown");
    expect(optionEnrolment(g, opt(["for-a"]), { cancer: "nsclc", performanceStatus: ["2"] }).fit).toBe("outside");
    expect(optionEnrolment(g, opt(["for-a", "for-b"]), older(["3-4"])).fit).toBe("outside");
    expect(optionEnrolment(g, opt(["for-a", "for-c"]), { cancer: "nsclc", performanceStatus: ["2"] }).fit).toBe("outside");
    expect(optionEnrolment(g, opt(["for-c"]), { cancer: "nsclc", performanceStatus: ["2"] }).fit).toBe("not-stated");
    expect(optionEnrolment(g, opt(["for-a"]), { cancer: "nsclc", performanceStatus: ["2"] }).cohorts.map(c => c.cohort)).toEqual(["a"]);
  });

  it("reads only supporting lines", () => {
    expect(optionEnrolment(g, opt(["against"]), { cancer: "nsclc", performanceStatus: ["2"] }).cohorts).toEqual([]);
  });

  it("skips a criterion the option's own appliesTo encodes in every branch", () => {
    const encoded = opt(["for-d"], { cancer: "nsclc", performanceStatus: ["0-1", "2"] });
    expect(encodedCriteria(encoded)).toEqual(["ecog"]);
    const r = optionEnrolment(g, encoded, { cancer: "nsclc", performanceStatus: ["2"] });
    expect(r.fit).toBe("not-stated");
    expect(r.cohorts[0].findings[0]).toMatchObject({ criterion: "ecog", fit: "outside", encodedByOption: true });
    expect(optionEnrolment(g, opt(["for-d"]), { cancer: "nsclc", performanceStatus: ["2"] }).fit).toBe("outside");
    expect(encodedCriteria(opt([], [{ cancer: "nsclc", performanceStatus: ["0-1"] }, { cancer: "nsclc" }]))).toEqual([]);
    expect(encodedCriteria(opt([], { cancer: "multiple-myeloma", myelomaAge: ["80"] }))).toEqual(["age"]);
  });
});

describe("guard 1: monotonicity", () => {
  const envelopes: ReadEnvelope[] = [
    FIRST_LINE, OLDER, BRAIN, NO_ECOG, NO_ECOG_REPORTED, EXCLUSIVE_LVEF, FEMALE_FLOOR, EXCLUSIVE_CRCL,
    { ecogMax: 0, ageMax: 69, cns: "excluded", renalMinCrCl: 45, lvefMin: 55, sources: [quote("ECOG 0, aged 69 or younger, CrCl 45, LVEF 55")] },
    { ecogMax: 3, ageMin: 18, cns: "active-allowed", leptomeningeal: "allowed", sources: [quote("ECOG 0 to 3, 18 or older")] },
  ];
  const subsets = <T,>(xs: readonly T[]): T[][] => xs.reduce<T[][]>((acc, x) => [...acc, ...acc.map(s => [...s, x])], [[]]).filter(s => s.length);
  const BANDED = ["performanceStatus", "ageBand", "cnsMetastasisStatus", "renalFunction", "cardiacFunction"] as const;
  const settled = (f: EnvelopeFit) => f === "inside" || f === "outside";

  it("narrowing the stated values of a settled patient never flips the finding", () => {
    let checked = 0;
    for (const envelope of envelopes) {
      const g = graph([cohort("t", { envelope })]);
      for (const d of BANDED) {
        const criterion = ENVELOPE_CRITERIA[BANDED.indexOf(d)];
        for (const wide of subsets(DIMENSIONS[d])) {
          const before = fitOf(evaluateEnrolmentEnvelope(g, "t", { [d]: wide } as Partial<Situation>), criterion);
          if (!settled(before)) continue;
          for (const narrow of subsets(wide)) {
            expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { [d]: narrow } as Partial<Situation>), criterion), `${d} ${wide} -> ${narrow}`).toBe(before);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it("a measurement within the population represented by the band never flips a settled finding", () => {
    const ageSpans = Object.fromEntries(numericBands("ageBand").map(b => [b.value, b]));
    const members: Record<string, { atom: string; values: number[]; inBand: (band: string, v: number) => boolean }> = {
      performanceStatus: { atom: "ecogScore", values: [0, 1, 2, 3, 4], inBand: (b, v) => ({ "0-1": v <= 1, "2": v === 2, "3-4": v >= 3 })[b]! },
      ageBand: { atom: "ageYears", values: [17, 18, 45, 69, 69.5, 70, 74, 75, 75.5, 76, 80, 90], inBand: (b, v) => v >= ageSpans[b].min && (ageSpans[b].max === undefined || v < ageSpans[b].max!) },
      renalFunction: { atom: "creatinineClearanceMlMin", values: [10, 29.9, 30, 44, 45, 59.9, 60, 90], inBand: (b, v) => ({ "crcl-under-30": v < 30, "crcl-30-to-59": v >= 30 && v < 60, "crcl-60-or-higher": v >= 60 })[b]! },
    };
    let checked = 0;
    for (const envelope of envelopes) {
      const g = graph([cohort("t", { envelope })]);
      for (const [d, m] of Object.entries(members)) {
        const criterion = ENVELOPE_CRITERIA[BANDED.indexOf(d as (typeof BANDED)[number])];
        for (const band of DIMENSIONS[d as keyof typeof DIMENSIONS]) {
          const before = fitOf(evaluateEnrolmentEnvelope(g, "t", { [d]: [band] } as Partial<Situation>), criterion);
          if (!settled(before)) continue;
          for (const v of m.values.filter(v => m.inBand(band, v))) {
            // A measured minor overrides the adult interpretation of the band and must be outside.
            const expected = d === "ageBand" && envelope.ageMin === 18 && v < 18 ? "outside" : before;
            expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { [d]: [band] } as Partial<Situation>, { [m.atom]: v }), criterion), `${d} ${band} ${v}`).toBe(expected);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("the cohort and option verdicts are monotone in their findings", () => {
    const fits: EnvelopeFit[] = ["inside", "outside", "unknown", "not-stated"];
    const finding = (fit: EnvelopeFit) => ({ criterion: "ecog" as const, dimension: "performanceStatus" as const, fit, bound: "", via: "none" as const });
    for (const a of fits) for (const b of fits) {
      const v = envelopeVerdict([finding(a), finding(b)]);
      // Settling an unknown finding never flips a settled verdict.
      for (const settle of ["inside", "outside"] as const) {
        const after = envelopeVerdict([finding(a === "unknown" ? settle : a), finding(b)]);
        if (settled(v)) expect(after, `${a},${b} -> ${settle}`).toBe(v);
      }
    }
  });
});

describe("guard 3: every number of an envelope is quoted", () => {
  it("reads figures as the corpus writes them", () => {
    expect(quoteNumbers("ECOG 0-1; aged ≥18; CrCl 30 mL/min; 12·5%; 1,234 patients; 3,5%")).toEqual([0, 1, 18, 30, 12.5, 1234, 3.5]);
  });

  it("passes a grounded envelope and names each ungrounded number", () => {
    for (const e of [FIRST_LINE, OLDER, BRAIN]) expect(envelopeNumberGrounding(e)).toEqual([]);
    const invented = { ...FIRST_LINE, ageMax: 80, enrolled: { ecog2Percent: 4 } };
    expect(envelopeNumberGrounding(invented)).toEqual([{ field: "ageMax", value: 80 }, { field: "enrolled.ecog2Percent", value: 4 }]);
    expect(auditEnvelopeGrounding(graph([cohort("x", { envelope: invented }), cohort("y", { envelope: OLDER })]))).toEqual([
      { cohort: "x", field: "ageMax", value: 80 }, { cohort: "x", field: "enrolled.ecog2Percent", value: 4 },
    ]);
  });
});

describe("guard 4: a cohort's situation agrees with its envelope", () => {
  it("names values a population claims that the protocol admitted nobody from", () => {
    expect(envelopeSituationDisagreements(FIRST_LINE, { cancer: "nsclc", performanceStatus: ["0-1"], cnsMetastasisStatus: ["none", "stable-treated"] })).toEqual([]);
    expect(envelopeSituationDisagreements(FIRST_LINE, [
      { cancer: "nsclc", performanceStatus: ["0-1", "2"] },
      { cancer: "nsclc", cnsMetastasisStatus: ["active-untreated"], ageBand: ["under-70"] },
    ])).toEqual([
      { criterion: "ecog", dimension: "performanceStatus", values: ["2"], bound: "ECOG performance status 0 to 1", branch: 0 },
      { criterion: "cns", dimension: "cnsMetastasisStatus", values: ["active-untreated"], bound: "brain metastases treated stable only", branch: 1 },
    ]);
  });

  it("audits result bindings through the cohort their result belongs to", () => {
    const g: EnvelopeGraph = {
      ...graph([cohort("t", { envelope: FIRST_LINE }), cohort("t-sub", { containedIn: "t" })], [{ claim: "c", result: "r", cohort: "t-sub" }, { claim: "c", result: "ok", cohort: "t-sub" }]),
      bindings: new Map([
        ["r", { result: "r", population: { cancer: "nsclc", performanceStatus: ["2"] } }],
        ["ok", { result: "ok", population: { cancer: "nsclc", performanceStatus: ["0-1"] } }],
      ]),
    };
    expect(auditEnvelopeSituationAgreement(g).map(x => [x.result, x.cohort, x.disagreements[0].values])).toEqual([["r", "t-sub", ["2"]]]);
  });
});

describe("the corpus", () => {
  let g: ArgumentGraph;
  beforeAll(() => { g = argumentGraph(); }, 300_000);

  it("treats the ANBL0032 maximum age as an inclusive enrolment limit without blocking treatment", () => {
    const model = decisionModels.find(m => m.id === "neuroblastoma-treatment-decision")!;
    const option = model.options.find(o => o.id === "nbl-immunotherapy")!;
    const patient = optionSituations(option)[0];
    for (const ageYears of [30, 31]) {
      const options = { atoms: { ageYears } };
      const board = compareOptionsForBoard(g, model, patient, options);
      const row = board.options.find(o => o.id === option.id)!;
      const cohort = row.enrolment!.cohorts.find(c => c.cohort === "nbl-anbl0032")!;
      const outside = ageYears > 30;
      expect(cohort.findings.find(f => f.criterion === "age")).toMatchObject({
        via: "atom", patient: ageYears, fit: outside ? "outside" : "inside", bound: "aged 30 or younger",
      });
      expect(board.outsideEnrolment.includes(option.id)).toBe(outside);
      expect(row.caveats.filter(c => c.dimension === "ageBand")).toEqual(outside
        ? [expect.objectContaining({ kind: "enrolment-outside", cohorts: expect.arrayContaining(["nbl-anbl0032"]) })] : []);
      expect(validatePlan(g, model, patient, [option.id], [], options).valid).toBe(true);
    }
  });

  it("carries CUPISCO's enrolment limit through randomisation to the guided treatment option", () => {
    const model = decisionModels.find(m => m.id === "cup-treatment-decision")!;
    const option = model.options.find(o => o.id === "cup-guided")!;
    const patient = optionSituations(option)[0];
    const envelope = resolveCohortEnvelope(envelopeGraph(g), "cup-randomised");
    expect(envelope).toMatchObject({ from: "cup-enrolled", inherited: true, envelope: { ecogMax: 1, ageMin: 18, cns: "excluded" } });
    expect(envelopeNumberGrounding(envelope.envelope!)).toEqual([]);
    for (const ecogScore of [0, 1, 2, 3]) {
      const board = compareOptionsForBoard(g, model, patient, { atoms: { ecogScore } });
      const row = board.options.find(o => o.id === option.id)!;
      const outside = ecogScore > 1;
      const cohort = row.enrolment!.cohorts.find(c => c.cohort === "cup-enrolled")!;
      expect(cohort.findings.find(f => f.criterion === "ecog")).toMatchObject({
        via: "atom", patient: ecogScore, fit: outside ? "outside" : "inside", bound: "ECOG performance status 0 to 1",
      });
      expect(row.enrolment!.fit === "outside").toBe(outside);
      expect(board.outsideEnrolment.includes(option.id)).toBe(outside);
      const caveats = row.caveats.filter(c => c.dimension === "performanceStatus");
      expect(caveats).toEqual(outside ? [expect.objectContaining({ kind: "enrolment-outside", cohorts: expect.arrayContaining(["cup-enrolled"]) })] : []);
    }
  });

  it("avoids a spurious under-70 caveat on the 29 adult boards from Wave 17I", () => {
    const eg = envelopeGraph(g);
    const adults = enrolmentEnvelopesWave16.filter(e => e.ageMin === 18 && (e.ageMax ?? Infinity) >= 70);
    // A conditional age rule makes a caveat for a younger adult correct, not spurious (age-conditional.test.ts).
    const adult = new Set(adults.filter(e => !e.ageConditional).map(e => e.cohortId));
    const checked = new Set<string>();
    for (const model of decisionModels) for (const option of model.options) {
      if (!optionRootCohorts(g, option).some(id => adult.has(id))) continue;
      const patient: Situation = { ...optionSituations(option)[0], ageBand: ["under-70"] };
      const row = compareOptionsForBoard(g, model, patient, { priorDrugs: option.requiresPrior }).options.find(o => o.id === option.id)!;
      expect(row.enrolment?.cohorts.some(c => adult.has(c.cohort) && fitOf(c, "age") === "inside"), option.id).toBe(true);
      expect(row.caveats.filter(c => c.dimension === "ageBand"), option.id).toEqual([]);
      for (const c of row.enrolment!.cohorts) for (const f of c.findings) {
        expect(f.bound).not.toContain(c.cohort);
        expect(f.bound).not.toContain(f.dimension);
      }
      const ageMins = optionRootCohorts(g, option)
        .map(id => resolveCohortEnvelope(eg, id).envelope?.ageMin)
        .filter((n): n is number => typeof n === "number");
      const underAge = Math.min(...ageMins) - 1;
      const minor = compareOptionsForBoard(g, model, patient, { priorDrugs: option.requiresPrior, atoms: { ageYears: underAge } });
      expect(minor.options.find(o => o.id === option.id)?.caveats, option.id).toContainEqual(
        expect.objectContaining({ dimension: "ageBand", kind: "enrolment-outside", values: [String(underAge)] }),
      );
      checked.add(option.id);
    }
    expect(checked.size).toBeGreaterThanOrEqual(29);
  });

  it("every cohort envelope is grounded and agrees with the populations bound to it", () => {
    expect(auditEnvelopeGrounding(g)).toEqual([]);
    expect(auditEnvelopeSituationAgreement(g)).toEqual([]);
  });

  it("an ArgumentGraph is an EnvelopeGraph, and options with no envelopes behind them are not-stated", () => {
    const eg: EnvelopeGraph = g;
    const anyCohort = [...g.cohorts.keys()][0];
    expect(resolveCohortEnvelope(eg, anyCohort).cohort).toBe(anyCohort);
  });
});

describe("Wave 19A: an ejection fraction that contradicts its band, and bounds two parents share", () => {
  it("flags a measured LVEF below 50% stated as preserved, and leaves a higher threshold's reduced alone", () => {
    const g = graph([cohort("t", { envelope: FIRST_LINE }), cohort("n")]);
    const low = evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-preserved"] }, { lvefPercent: 30 });
    expect(low.findings.find(f => f.criterion === "cardiac")).toMatchObject({ fit: "outside", via: "atom", patient: 30, conflict: true });
    expect(low.conflicts).toEqual(["cardiac"]);
    // Recorded or not, the contradiction is in the patient's facts.
    expect(evaluateEnrolmentEnvelope(g, "n", { cardiacFunction: ["lvef-preserved"] }, { lvefPercent: 30 }).conflicts).toEqual(["cardiac"]);
    expect(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-preserved"] }, { lvefPercent: 55 }).conflicts).toBeUndefined();
    expect(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-reduced"] }, { lvefPercent: 30 }).conflicts).toBeUndefined();
    expect(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-reduced"] }, { lvefPercent: 52 }).conflicts).toBeUndefined();
    expect(evaluateEnrolmentEnvelope(g, "t", { cardiacFunction: ["lvef-preserved", "lvef-reduced"] }, { lvefPercent: 30 }).conflicts).toBeUndefined();
  });

  const A: EnrolmentEnvelope = { ecogMax: 1, ageMin: 18, cns: "excluded", lvefMin: 50, sources: [quote("Adults 18 or older, ECOG 0 or 1, LVEF 50% or more; brain metastases excluded.")] };
  const B: EnrolmentEnvelope = { ecogMax: 1, ageMin: 18, cns: "treated-stable-only", renalMinCrCl: 30, sources: [quote("Aged 18 or older with ECOG 0 to 1 and creatinine clearance of 30 mL/min or more; treated stable brain metastases allowed.")] };
  const g = graph([
    cohort("a", { envelope: A }), cohort("b", { envelope: B }), cohort("c", { envelope: OLDER }),
    cohort("ab", { containedIn: ["a", "b"] }), cohort("ab-sub", { containedIn: "ab" }),
    cohort("ab-own", { containedIn: ["a", "b"], envelope: { ageMax: 75, sources: [quote("Up to 75 years.")] } }),
    cohort("ac", { containedIn: ["a", "c"] }), cohort("a-bare", { containedIn: ["a", "bare"] }), cohort("bare"),
  ]);

  it("inherits what every parent states alike, and nothing the parents disagree on or one leaves unrecorded", () => {
    const ab = resolveCohortEnvelope(g, "ab");
    expect(ab).toMatchObject({ from: "ab", inherited: true, pooled: ["ab"] });
    expect(ab.envelope).toMatchObject({ ecogMax: 1, ageMin: 18 });
    expect(ab.envelope!.cns).toBeUndefined();
    expect(ab.envelope!.lvefMin).toBeUndefined();
    expect(ab.envelope!.renalMinCrCl).toBeUndefined();
    expect(ab.envelope!.enrolled).toBeUndefined();
    expect("chain" in ab ? ab.chain : []).toEqual(expect.arrayContaining(["a", "b"]));
    expect(envelopeNumberGrounding(ab.envelope!)).toEqual([]);
    const ps2 = evaluateEnrolmentEnvelope(g, "ab", { performanceStatus: ["2"], cnsMetastasisStatus: ["stable-treated"] });
    expect(fitOf(ps2, "ecog")).toBe("outside");
    expect(fitOf(ps2, "cns")).toBe("not-stated");
    // A sub-cohort of the pooled cohort, and a pooled cohort with its own bounds, read the same agreed bounds.
    expect(resolveCohortEnvelope(g, "ab-sub")).toMatchObject({ from: "ab", inherited: true, envelope: { ecogMax: 1, ageMin: 18 } });
    expect(resolveCohortEnvelope(g, "ab-own")).toMatchObject({ from: "ab-own", envelope: { ecogMax: 1, ageMin: 18, ageMax: 75 } });
  });

  it("stays ambiguous when the parents agree on nothing or one records nothing", () => {
    expect(resolveCohortEnvelope(g, "ac")).toMatchObject({ envelope: undefined, reason: "ambiguous", parents: ["a", "c"] });
    expect(resolveCohortEnvelope(g, "a-bare")).toMatchObject({ envelope: undefined, reason: "ambiguous", parents: ["a", "bare"] });
  });
});
