import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { packClaims } from "./reasoning/claim-index";
import type { ApiClaim } from "./reasoning/api-export";
import { createWebMCPTools } from "./webmcp-tools";

const { loadSearch, search } = vi.hoisted(() => ({ loadSearch: vi.fn(), search: vi.fn() }));
vi.mock("@/lib/search-client", () => ({ loadSearch }));
const [searchTool, entityTool] = createWebMCPTools();
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("window", { location: { origin: "https://onco.example" } });
  vi.stubGlobal("fetch", fetchMock);
  search.mockReturnValue([{ id: "her2" }, { id: "drug-a" }, { id: "drug-b" }]);
  loadSearch.mockResolvedValue({ ms: { search }, byId: new Map([
    ["her2", { id: "her2", kind: "target", name: "HER2", route: "/targets/her2/" }],
    ["drug-a", { id: "drug-a", kind: "drug", name: "A", route: "/drugs/drug-a/" }],
    ["drug-b", { id: "drug-b", kind: "drug", name: "B", route: "/drugs/drug-b/" }],
  ]) });
});
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("WebMCP public data tools", () => {
  it("filters before limiting, reuses search, and includes attribution", async () => {
    const result = await searchTool.execute({ query: " HER2 ", kind: "drug", limit: 1 });
    expect(search).toHaveBeenCalledWith("HER2");
    expect(result).toMatchObject({ data: { results: [{ id: "drug-a", url: "https://onco.example/drugs/drug-a/" }] }, attribution: expect.stringContaining("CC BY-NC 4.0"), disclaimer: expect.stringContaining("not medical advice") });
  });
  it.each([{}, null, { query: " " }, { query: "x", kind: "bad" }, { query: "x", limit: 21 }, { query: "x", limit: 0 }, { query: "x", limit: 1.5 }, { query: "x".repeat(301) }, { query: "x", extra: true }])("rejects invalid search input %j", async (input) => {
    expect(await searchTool.execute(input)).toMatchObject({ isError: true });
    expect(loadSearch).not.toHaveBeenCalled();
  });
  it.each(["../meta", "https://other.test", "a/b", "a?x=1", "a%2fb", ""]) ("rejects unsafe IDs %s before fetching", async (id) => {
    expect(await entityTool.execute({ id })).toMatchObject({ isError: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("returns the complete record with sources and neighbours", async () => {
    const record = { entity: { id: "her2", asOf: "2026-09-01", links: [{ url: "https://example.org/source" }] }, route: "/targets/her2/", neighbours: { drug: [{ id: "drug-a" }] } };
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(record)));
    expect(await entityTool.execute({ id: "her2" })).toMatchObject({ data: { ...record, found: true, url: "https://onco.example/targets/her2/" } });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/entities/her2.json");
  });
  it("distinguishes a missing record from failed requests", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    expect(await entityTool.execute({ id: "unknown" })).toMatchObject({ data: { found: false } });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect(await entityTool.execute({ id: "her2" })).toMatchObject({ isError: true });
    fetchMock.mockResolvedValueOnce(new Response("bad json"));
    expect(await entityTool.execute({ id: "her2" })).toMatchObject({ isError: true });
  });
  it("returns empty search results and recoverable loading errors", async () => {
    search.mockReturnValueOnce([]);
    expect(await searchTool.execute({ query: "no match" })).toMatchObject({ data: { results: [] } });
    loadSearch.mockRejectedValueOnce(new Error("offline"));
    expect(await searchTool.execute({ query: "her2" })).toMatchObject({ isError: true });
    expect(await searchTool.execute({ query: "her2" })).not.toHaveProperty("isError");
  });
});

describe("WebMCP reasoning tools", () => {
  const claim = (over: Partial<ApiClaim>): ApiClaim => ({ id: "c", slice: "s", cancer: "breast-cancer", kind: "effect", statement: "", tier: "moderate", downgrades: [], openDefeaters: [], citedPmids: [], ongoingTrials: [], premises: [], ...over });
  const claims = { version: 1, count: 3, attribution: "OnCo", disclaimer: "Test fixture", claims: [
    claim({ id: "olaparib-idfs", statement: "Olaparib lowered invasive recurrence", tier: "high", citedPmids: ["34081848"], downgrades: [] }),
    claim({ id: "capecitabine-dfs", statement: "Capecitabine lowered recurrence in a subgroup", tier: "very-low", openDefeaters: ["d1"], downgrades: [{ domain: "risk-of-bias", steps: 1, reason: "subgroup" }] }),
    claim({ id: "nsclc-absence", cancer: "nsclc", kind: "absence", statement: "No trial has reported", tier: "untested", ongoingTrials: ["NCT06284317"] }),
  ] };
  const question = (id: string, cancer: string) => ({ kind: "ongoing-trial", id, statement: "would answer x", url: `https://clinicaltrials.gov/study/${id}`, models: ["m"], cancers: [cancer], options: ["m/o"], claims: ["x"], inputs: [], unblocksOptions: [], unblocksInputs: [] });
  const index = {
    counts: { openQuestions: 2 },
    decisions: [{ id: "tnbc-decision", cancer: "breast-cancer", title: "T" }, { id: "nsclc-decision", cancer: "nsclc", title: "N" }],
    openQuestions: [question("NCT00000001", "breast-cancer"), question("NCT00000002", "nsclc")],
    openQuestionsByCancer: { "breast-cancer": [question("NCT00000001", "breast-cancer")], nsclc: [question("NCT00000002", "nsclc")] },
  };
  const decision = { id: "tnbc-decision", title: "T", options: [{ id: "o", verdict: "supported", argumentsFor: [{ claim: "olaparib-idfs", tier: "high", downgrades: [] }] }], pairs: [{ a: "o", b: "p", relation: "incomparable", claims: [] }] };
  const json = (x: unknown) => new Response(JSON.stringify(x));
  const tools = () => {
    const all = createWebMCPTools();
    const by = (n: string) => all.find((t) => t.name === n)!;
    return { decide: by("onco_reason_decision"), grade: by("onco_grade_claim"), open: by("onco_open_questions") };
  };

  it("registers the three read-only reasoning tools after the record tools", () => {
    expect(createWebMCPTools().map((t) => t.name)).toEqual(["onco_search", "onco_get_entity", "onco_reason_decision", "onco_grade_claim", "onco_open_questions"]);
    for (const t of createWebMCPTools()) expect(t.annotations).toMatchObject({ readOnlyHint: true });
  });

  it("reads a decision model from its static file, with a page link", async () => {
    fetchMock.mockResolvedValueOnce(json(decision));
    const result = await tools().decide.execute({ id: "tnbc-decision" });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/reasoning/decisions/tnbc-decision.json");
    expect(result).toMatchObject({ data: { found: true, id: "tnbc-decision", pairs: [{ relation: "incomparable" }], url: "https://onco.example/reasoning/?decision=tnbc-decision" }, disclaimer: expect.stringContaining("not medical advice") });
  });

  it("answers a missing decision with the ids that exist, and lists models by cancer", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 })).mockResolvedValueOnce(json(index));
    const t = tools();
    expect(await t.decide.execute({ id: "no-such-decision" })).toMatchObject({ data: { found: false, available: ["tnbc-decision", "nsclc-decision"] } });
    // The index is cached for the session: the listing below does not fetch it again.
    const listed = await t.decide.execute({ cancer: "nsclc" });
    expect(listed).toMatchObject({ data: { models: [{ id: "nsclc-decision" }], cancers: ["breast-cancer", "nsclc"] } });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("filters claims by keyword, tier, cancer and open defeaters, before limiting", async () => {
    fetchMock.mockResolvedValue(json(packClaims(claims)));
    const t = tools();
    expect(await t.grade.execute({ query: "LOWERED recurrence", limit: 1 })).toMatchObject({ data: { total: 2, claims: [{ id: "olaparib-idfs", pubmed: ["https://pubmed.ncbi.nlm.nih.gov/34081848/"] }] } });
    expect(await t.grade.execute({ tier: "very-low" })).toMatchObject({ data: { total: 1, claims: [{ id: "capecitabine-dfs", downgrades: [{ domain: "risk-of-bias", steps: 1 }] }] } });
    expect(await t.grade.execute({ openDefeaters: false, cancer: "nsclc" })).toMatchObject({ data: { total: 1, claims: [{ id: "nsclc-absence", trials: ["https://clinicaltrials.gov/study/NCT06284317"] }] } });
    expect(await t.grade.execute({ id: "capecitabine-dfs" })).toMatchObject({ data: { found: true, claim: { openDefeaters: ["d1"] } } });
    expect(await t.grade.execute({ id: "unknown-claim" })).toMatchObject({ data: { found: false } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns the value-of-information queue, for one cancer or the whole graph", async () => {
    fetchMock.mockResolvedValue(json(index));
    const t = tools();
    expect(await t.open.execute({})).toMatchObject({ data: { questions: [{ id: "NCT00000001" }, { id: "NCT00000002" }], total: 2 } });
    expect(await t.open.execute({ cancer: "nsclc", limit: 5 })).toMatchObject({ data: { questions: [{ id: "NCT00000002", url: "https://clinicaltrials.gov/study/NCT00000002" }], total: 1 } });
    expect(await t.open.execute({ cancer: "ovarian" })).toMatchObject({ data: { questions: [], total: 0 } });
  });

  it.each([
    ["onco_reason_decision", { id: "../index" }], ["onco_reason_decision", { id: "a/b" }], ["onco_reason_decision", { extra: 1 }],
    ["onco_grade_claim", {}], ["onco_grade_claim", { tier: "certain" }], ["onco_grade_claim", { query: "x", limit: 51 }], ["onco_grade_claim", { id: "https://x.test" }],
    ["onco_open_questions", { limit: 26 }], ["onco_open_questions", { cancer: "Breast Cancer" }],
  ])("%s rejects %j before fetching", async (name, input) => {
    const t = createWebMCPTools().find((x) => x.name === name)!;
    expect(await t.execute(input)).toMatchObject({ isError: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an unreachable file as recoverable and retries it", async () => {
    const t = tools();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect(await t.open.execute({})).toMatchObject({ isError: true });
    fetchMock.mockResolvedValueOnce(json(index));
    expect(await t.open.execute({})).not.toHaveProperty("isError");
  });
});
