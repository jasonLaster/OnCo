import { readFileSync } from "node:fs";
import { CLAIM_INDEX_FILE, packClaims, unpackClaims } from "./claim-index";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { createWebMCPTools } from "@/lib/webmcp-tools";
import { buildEvalSummary, exportEval, buildReasoningApi, type ApiDecision, type ApiIndex } from "./api-export";
import { runReasoningEval, type EvalReport } from "./eval";
import { EVAL_RUNTIME_CHECK } from "./eval-v3";
import { expectedDefeaters, replicate } from "./eval-v4-surfaces-stress";
import { extractStatementNumbers } from "./number-parser";
import { carries, drugComponents, validatePlan } from "./reasoner";
import { situationGaps, type Situation } from "./situation";
import { statementNumbers } from "./argument";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

const PROBES = [
  "v4-e2e-eligibility-lite-parity", "v4-e2e-api-live-parity", "v4-e2e-decision-file-usable", "v4-e2e-webmcp-contract", "v4-e2e-superseded-visibility",
  "v4-e2e-free-text-numbers", "v4-e2e-zero-js-pages", "v4-e2e-statement-roundtrip", "v4-e2e-regulatory-replay",
  "v4-fuzz-statement-numbers", "v4-fuzz-union-disjoint", "v4-fuzz-rename-permute", "v4-fuzz-validate-plan", "v4-scale-50-slices", "v4-fuzz-impact-locality",
];

describe("eval v4: surfaces and stress", () => {
  let report: EvalReport;
  beforeAll(() => {
    // CI already executed every probe on this commit. Read the full report,
    // including failures, instead of repeating the benchmark under a hook
    // timer. A diagnostic subset or a mismatched build is never sufficient.
    const path = process.env.ONCO_EVAL_REPORT;
    if (!path) {
      report = runReasoningEval();
      return;
    }
    const artifact = JSON.parse(readFileSync(path, "utf8"));
    if (!artifact.sha || artifact.sha !== process.env.GITHUB_SHA || !process.env.ONCO_BUILD_EVAL ||
      artifact.report?.selectedChecks || !artifact.report?.checks?.length)
      throw new Error("Invalid or incomplete CI reasoning report");
    report = artifact.report;
    expect(exportEval(report)).toEqual(buildEvalSummary());
  }, SLOW_MS);

  it.each(PROBES)("%s passes", (id) => {
    const check = report.checks.find((c) => c.id === id);
    expect(check, `${id} is registered`).toBeDefined();
    expect(check!.detail, check!.detail).toBeTruthy();
    expect(check!.passed, check!.detail).toBe(true);
  });

  // build-eval writes its report and exits 0 whatever it scored, so that the report is uploaded even when a check fails.
  // This is what turns CI red. Only the timing check is excluded: it depends on the runner and is reported, not enforced.
  it("passes every check in the full report except the timing check", () => {
    expect(report.selectedChecks).toBeUndefined();
    const timing = report.checks.filter((c) => c.id === EVAL_RUNTIME_CHECK);
    expect(timing, "the excluded check is registered once").toHaveLength(1);
    expect(timing[0].assertions?.total, "the excluded check asserts nothing but the time").toBe(1);
    expect(report.checks.filter((c) => !c.passed && c.id !== EVAL_RUNTIME_CHECK).map((c) => `${c.id}: ${c.detail}`)).toEqual([]);
  });

  it("scores the two new axes in full", () => {
    for (const axis of ["surfaces", "stress"] as const) {
      const a = report.axes.find((x) => x.axis === axis);
      expect(a, axis).toBeDefined();
      expect(a!.passed, axis).toBe(a!.total);
    }
    expect(report.checks.filter((c) => c.axis === "surfaces")).toHaveLength(9);
    expect(report.checks.filter((c) => c.axis === "stress")).toHaveLength(6);
  });
});

/** The tools as a model calls them: the schema, the loader, the real files served by a stubbed fetch. */
describe("WebMCP reasoning tools, end to end", () => {
  const g = argumentGraph();
  const api = buildReasoningApi(g, { audits: false });
  const files = new Map<string, unknown>([["index.json", api.index], [CLAIM_INDEX_FILE, api.claims], ...api.decisions.map((d) => [`decisions/${d.id}.json`, d] as const)]);
  const fetchMock = vi.fn(async (url: string) => {
    const file = files.get(url.replace("/api/v1/reasoning/", ""));
    return file === undefined ? new Response("", { status: 404 }) : new Response(JSON.stringify(file));
  });
  beforeEach(() => {
    vi.stubGlobal("window", { location: { origin: "https://onco.example" } });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => { vi.unstubAllGlobals(); fetchMock.mockClear(); });
  const tools = () => Object.fromEntries(createWebMCPTools().map((t) => [t.name, t]));
  const data = (r: unknown) => (r as { data: Record<string, unknown> }).data;

  it("reads a decision, a claim and the open questions as the files state them", async () => {
    const t = tools();
    const d = api.decisions[0]!;
    const decision = data(await t.onco_reason_decision!.execute({ id: d.id })) as unknown as ApiDecision & { found: boolean };
    expect(decision.found).toBe(true);
    expect(decision.options.map((o) => o.id)).toEqual(d.options.map((o) => o.id));
    expect(decision.options.every((o) => Array.isArray(o.branches) && o.branches.length === o.appliesTo.length)).toBe(true);
    const c = api.fullClaims.claims[3]!;
    const claim = data(await t.onco_grade_claim!.execute({ id: c.id })) as { found: boolean; claim: { tier: string; statement: string } };
    expect(claim.found).toBe(true);
    expect(claim.claim.tier).toBe(g.gradeClaim(c.id).tier);
    expect(claim.claim.statement).toBe(c.statement);
  }, SLOW_MS);

  it("answers an id that is not there with found:false, and the way forward", async () => {
    const t = tools();
    expect(data(await t.onco_reason_decision!.execute({ id: "no-such-decision" }))).toMatchObject({ found: false, error: expect.any(String), available: expect.any(Array) });
    expect(data(await t.onco_grade_claim!.execute({ id: "no-such-claim" }))).toMatchObject({ found: false, error: expect.any(String) });
    expect(data(await t.onco_open_questions!.execute({ cancer: "no-such-cancer" }))).toMatchObject({ found: false, error: expect.any(String), questions: [], total: 0 });
  });

  it.each(["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf", "isPrototypeOf"])("does not read %s as a cancer", async (cancer) => {
    const reply = await tools().onco_open_questions!.execute({ cancer });
    const body = (reply as { isError?: boolean; data?: Record<string, unknown> }).data ?? reply;
    expect(body).toMatchObject({ found: false });
    expect(JSON.stringify(body)).not.toMatch(/native code/);
  });

  it("refuses hostile input with a typed error, never a throw", async () => {
    const t = tools();
    const hostile = [{ id: "__proto__" }, { id: "x".repeat(5000) }, { cancer: "x".repeat(5000) }, JSON.parse('{"__proto__":{"polluted":1}}'), null, 5, [], { limit: -1 }, { limit: 26 }];
    for (const tool of ["onco_reason_decision", "onco_grade_claim", "onco_open_questions"]) {
      for (const input of hostile) {
        const reply = await t[tool]!.execute(input);
        expect(reply, `${tool} ${JSON.stringify(input)?.slice(0, 40)}`).toBeTruthy();
        expect(JSON.stringify(reply)).not.toMatch(/native code|TypeError/);
      }
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("reports the whole count of a cancer's open questions, not the 25 it lists", async () => {
    const index = api.index as ApiIndex;
    const cancer = Object.keys(index.openQuestionsByCancer)[0]!;
    const reply = data(await tools().onco_open_questions!.execute({ cancer, limit: 1 })) as { total: number; questions: unknown[] };
    expect(reply.total).toBe(index.openQuestionCountsByCancer[cancer]);
    expect(reply.questions).toHaveLength(1);
  });

  it("names the newer cut on a claim that rests on an earlier one", async () => {
    const file = unpackClaims(JSON.parse(JSON.stringify(api.claims)));
    const row = file.claims[0]!;
    row.supersededByCuts = [{ earlier: "trial-2022-cut", latest: "trial-2024-cut" }];
    row.supersededOnly = true;
    files.set(CLAIM_INDEX_FILE, packClaims(file));
    try {
      const reply = data(await tools().onco_grade_claim!.execute({ id: row.id })) as { supersession?: string };
      expect(reply.supersession).toContain("trial-2024-cut");
    } finally { files.set(CLAIM_INDEX_FILE, api.claims); }
  });
});

describe("statement numbers", () => {
  it.each<[string, number[]]>([
    ["hazard ratio 0·75 (95% CI 0·62–0·91)", [0.75, 95, 0.62, 0.91]],
    ["a difference of −4.1 percentage points", [-4.1]],
    ["CheckMate 816 enrolled 358 people", [358]],
    ["ASCENT-04 and DESTINY-Breast12 and MONARCH 3", []],
    ["CheckMate 9LA added two cycles", []],
    ["CA 19-9 above 500", [500]],
    ["ECOG 0-1 in 91%", [91]],
    ["HER2-0 in 15% and residual cancer burden 0/I in 7 of 28", [15, 7, 28]],
    ["WHO status 0 to 1 in 35 patients", [35]],
    ["HER2-0. The hazard ratio was 0.93", [0.93]],
    ["1.2 × 10^9 cells", [1.2e9]],
    ["1 234 patients", [1234]],
    ["n=1,234; 12,5%", [1234, 12.5]],
    ["CARTITUDE-1, -2 and -4 were reported", []],
    ["PMID 35653145 reported 12.5%", [12.5]],
    ["In ADAURA 36-month disease-free survival was 75.7%", [36, 75.7]],
    ["ADAURA 95% CI 0.39 to 0.87", [95, 0.39, 0.87]],
  ])("%s", (text, want) => {
    expect(extractStatementNumbers(text)).toEqual(want);
    expect(statementNumbers(text)).toEqual(want);
  });

  it("returns nothing for text that is not text, and survives a long string", () => {
    expect(extractStatementNumbers(undefined as unknown as string)).toEqual([]);
    expect(extractStatementNumbers(null as unknown as string)).toEqual([]);
    expect(extractStatementNumbers("1,".repeat(50_000))).toHaveLength(50_000);
  });
});

describe("a union that no branch overlaps", () => {
  const claim = { cancer: "breast-cancer", clinicalStage: ["II"], residualNodes: ["ypn0"] } as unknown as Situation;
  const union = [
    { cancer: "breast-cancer", clinicalStage: ["II"], residualNodes: ["ypn-positive"] },
    { cancer: "breast-cancer", clinicalStage: ["III"], residualNodes: ["ypn0"] },
  ] as unknown as Situation[];
  it("differs, though each dimension on its own is covered by some branch", () => {
    expect(situationGaps(claim, union).some((x) => x.kind === "differs")).toBe(true);
  });
  it("does not differ when one branch overlaps the claim", () => {
    const withMatch = [...union, { cancer: "breast-cancer", clinicalStage: ["II"], residualNodes: ["ypn0"] } as unknown as Situation];
    expect(situationGaps(claim, withMatch).some((x) => x.kind === "differs")).toBe(false);
  });
  it.each(["II", 5, null, {}, [1, 2], ["II", 3], "", [], [null]])("reads or ignores a malformed dimension value %j", (v) => {
    const bad = { cancer: "breast-cancer", clinicalStage: v } as unknown as Situation;
    expect(() => situationGaps(bad, claim)).not.toThrow();
    expect(() => situationGaps(claim, bad)).not.toThrow();
    expect(() => situationGaps(claim, [bad, union[0]!])).not.toThrow();
  });
});

describe("what a drug id is made of", () => {
  it.each<[string, string, boolean]>([
    ["relatlimab-nivolumab", "nivolumab", true],
    ["relatlimab-nivolumab", "relatlimab", true],
    ["nab-paclitaxel", "paclitaxel", true],
    ["gemcitabine-nab-paclitaxel", "paclitaxel", true],
    ["trastuzumab-deruxtecan", "trastuzumab", true],
    ["nivolumab", "nivolumab", false],
    ["paclitaxel", "nab-paclitaxel", false],
    ["trastuzumab-rezetecan", "trastuzumab", true],
    ["trastuzumab", "trastuzumab-rezetecan", false],
    ["trastuzumab-rezetecan", "trastuzumab-deruxtecan", false],
    ["liposomal-irinotecan", "irinotecan", true],
    ["irinotecan", "liposomal-irinotecan", false],
    ["sirolimus-albumin-bound", "sirolimus", true],
    ["aminolevulinic-acid-gleolan", "aminolevulinic-acid", true],
    ["decitabine-cedazuridine", "decitabine", true],
    ["decitabine-cedazuridine", "cedazuridine", true],
    ["netupitant-palonosetron", "netupitant", true],
    ["netupitant-palonosetron", "palonosetron", true],
    ["pembrolizumab-lookalike", "pembrolizumab", false],
    ["__proto__", "x", false],
    ["constructor", "constructor", false],
  ])("carries(%s, %s) is %s", (given, required, want) => {
    expect(carries(given, required)).toBe(want);
  });
  it("names no components for an id the registry does not hold", () => {
    expect(drugComponents("toString")).toEqual([]);
    expect(drugComponents("__proto__")).toEqual([]);
  });
});

describe("validatePlan on a malformed plan", () => {
  const m = decisionModels[0]!;
  const id = m.options[0]!.id;
  // The patient is passed as written, so `undefined` is a missing patient and not the default.
  const kinds = (plan: unknown, ...rest: [patient?: unknown, prior?: unknown]) =>
    validatePlan(g(), m, (rest.length ? rest[0] : m.situation) as Situation, plan as string[], (rest.length > 1 ? rest[1] : []) as string[]).issues.filter((i) => i.severity === "error").map((i) => i.kind);
  function g() { return argumentGraph(); }
  it("reports an empty plan", () => { expect(kinds([])).toContain("empty-plan"); expect(kinds(null)).toContain("empty-plan"); });
  it("reports a missing patient", () => {
    for (const p of [undefined, null, [], {}, "breast-cancer"]) expect(kinds([id], p)).toContain("missing-patient");
    // A step with no patient is a missing patient too: two options, the second step's patient is null.
    const two = m.options.map((o) => o.id).slice(0, 2);
    expect(two.length).toBe(2);
    expect(kinds(two, [m.situation, null])).toContain("missing-patient");
  });
  it("reports an unknown and a repeated option", () => {
    expect(kinds(["no-such-option"])).toContain("unknown-option");
    expect(kinds(["__proto__"])).toContain("unknown-option");
    expect(kinds([id, id])).toContain("duplicate-option");
  });
  it("does not throw on prior drugs that are not a list of text", () => {
    for (const prior of ["nivolumab", null, [1, null, {}], ["__proto__"]]) expect(() => kinds([id], m.situation, prior)).not.toThrow();
  });
});

describe("a graph of several copies of the corpus", () => {
  it("checks every target in order, including a repeated citation and a shared result", () => {
    const g = argumentGraph();
    const c = g.claims.get("rectal-dmmr-response")!;
    const line = c.evidence.find(l => l.result)!;
    const result = line.result!;
    const claims = new Map(["a", "b"].map(id => [id, { ...c, id, evidence: [line, line] }]));
    const d = g.defeaters[0];
    const defeaters = [
      { ...d, id: "first", target: { claim: "a" } },
      { ...d, id: "shared", target: { result } },
      { ...d, id: "specific", target: { claim: "a", result } },
    ];
    const expected = expectedDefeaters({ claims, defeaters });
    expect(expected.get("a")).toEqual(["first", "shared", "specific"]);
    expect(expected.get("b")).toEqual(["shared"]);
  });

  it("grades every original claim as the corpus does", () => {
    const g = argumentGraph();
    const big = replicate(g, 3);
    expect(big.claims.size).toBe(g.claims.size * 3);
    for (const c of g.claims.values()) expect(big.gradeClaim(c.id).tier).toBe(g.gradeClaim(c.id).tier);
  }, SLOW_MS);
});
