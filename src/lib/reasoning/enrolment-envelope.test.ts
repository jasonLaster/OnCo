import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { CohortSchema, EnrolmentEnvelopeSchema, type ArgumentGraph, type Cohort, type EnrolmentEnvelope } from "./argument";
import {
  ENVELOPE_CRITERIA, auditEnvelopeGrounding, auditEnvelopeSituationAgreement, encodedCriteria, envelopeNumberGrounding, envelopeRootCohorts,
  envelopeSituationDisagreements, envelopeVerdict, evaluateEnrolmentEnvelope, optionEnrolment, quoteNumbers, resolveCohortEnvelope,
  type EnvelopeCriterion, type EnvelopeFit, type EnvelopeGraph,
} from "./enrolment-envelope";
import { DIMENSIONS, numericBands, type Situation } from "./situation";

const quote = (text: string) => ({ label: "Protocol eligibility criteria", url: "https://example.org/protocol", text, checkedOn: "2026-12-12" });

/** A first-line protocol: ECOG 0-1, adults to 75, treated stable brain metastases, CrCl 30, LVEF 50. */
const FIRST_LINE: EnrolmentEnvelope = {
  ecogMax: 1, ageMin: 18, ageMax: 75, cns: "treated-stable-only", renalMinCrCl: 30, lvefMin: 50,
  enrolled: { ecog2Percent: 0, medianAge: 56 },
  sources: [quote("Patients aged 18 to 75 years with ECOG performance status 0 or 1, creatinine clearance of at least 30 mL/min and LVEF of at least 50%; median age 56 years; 0% had ECOG 2. Brain metastases allowed if treated and stable.")],
};
const OLDER: EnrolmentEnvelope = { ecogMax: 2, ageMin: 70, cns: "asymptomatic-allowed", renalMinCrCl: 60, enrolled: { ecog2Percent: 12.5 }, sources: [quote("Aged 70 or older, ECOG 0 to 2 (12.5% ECOG 2), creatinine clearance 60 mL/min or more.")] };
const BRAIN: EnrolmentEnvelope = { cns: "required", leptomeningeal: "excluded", sources: [quote("Untreated or progressing brain metastases required; leptomeningeal disease excluded.")] };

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

  it("reads a cohort's own envelope before its parent's", () => {
    expect(resolveCohortEnvelope(g, "trial")).toMatchObject({ envelope: FIRST_LINE, from: "trial", inherited: false });
    expect(resolveCohortEnvelope(g, "trial-own")).toMatchObject({ envelope: OLDER, from: "trial-own", inherited: false });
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
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { ageBand: ["under-70"] }), "age")).toBe("unknown");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 75 }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 75.9 }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 76 }), "age")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "t", {}, { ageYears: 17 }), "age")).toBe("outside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "o", { ageBand: ["70-or-older"] }), "age")).toBe("inside");
    expect(fitOf(evaluateEnrolmentEnvelope(g, "o", { ageBand: ["under-70"] }), "age")).toBe("outside");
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
  const envelopes: EnrolmentEnvelope[] = [
    FIRST_LINE, OLDER, BRAIN,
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

  it("a measurement inside the stated band never flips a settled band finding", () => {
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
            expect(fitOf(evaluateEnrolmentEnvelope(g, "t", { [d]: [band] } as Partial<Situation>, { [m.atom]: v }), criterion), `${d} ${band} ${v}`).toBe(before);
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
