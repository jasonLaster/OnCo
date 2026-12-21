import { describe, expect, it } from "vitest";
import { buildHash, buildUrl, isAppPath, parseHash, parseUrl, type Page } from "./router";

describe("URL routing", () => {
  it.each(["", "catalog", "claims", "conflicts", "slices", "ingest", "editions", "ops", "evals", "research"] as Page[])("round-trips /%s", page => {
    const url = buildUrl(page);
    expect(url).toBe(page ? "/" + page : "/");
    const route = parseUrl(url);
    expect([route.page, route.id, route.params.size]).toEqual([page, "", 0]);
  });
  it("supports multi-facet claims filters with clean path URLs", () => {
    const url = buildUrl("claims", "", {
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "post-neoadjuvant",
      rcb: "rcb-ii",
      payload: "dxd",
    });
    expect(url).toBe(
      "/claims?cancer=breast-cancer&subtype=triple-negative&setting=post-neoadjuvant&rcb=rcb-ii&payload=dxd",
    );
    const route = parseUrl(url);
    expect(route.page).toBe("claims");
    expect(Object.fromEntries(route.params)).toEqual({
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "post-neoadjuvant",
      rcb: "rcb-ii",
      payload: "dxd",
    });
  });
  it("supports ingest route query params", () => {
    const url = buildUrl("ingest", "", { status: "pending", bucket: "research-library", fulltext: "1", q: "tnbc" });
    expect(url).toBe("/ingest?status=pending&bucket=research-library&fulltext=1&q=tnbc");
    const route = parseUrl(url);
    expect(route.page).toBe("ingest");
    expect(Object.fromEntries(route.params)).toEqual({
      status: "pending",
      bucket: "research-library",
      fulltext: "1",
      q: "tnbc",
    });
  });
  it.each(["entity", "slices", "evals", "research"] as const)("preserves reserved characters in %s IDs", page => {
    const id = "Δ/1?# % +";
    const url = buildUrl(page, id, { kind: "model-input", key: "a/b #1", q: "A+B?", empty: undefined });
    const route = parseUrl(url);
    expect(route.id).toBe(id);
    expect(Object.fromEntries(route.params)).toEqual({ kind: "model-input", key: "a/b #1", q: "A+B?" });
  });
  it("supports linked catalog filters", () => {
    expect(buildUrl("catalog", "", { kind: "paper", full: "1", sort: "results" })).toBe(
      "/catalog?kind=paper&full=1&sort=results",
    );
    expect(buildHash("catalog", "", { kind: "paper" })).toBe("/catalog?kind=paper");
  });
  it("parses legacy hash URLs for seamless redirect compatibility", () => {
    const route = parseHash("#/claims?cancer=breast-cancer&subtype=triple-negative&setting=adjuvant");
    expect(route.page).toBe("claims");
    expect(Object.fromEntries(route.params)).toEqual({
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "adjuvant",
    });
  });
  it("identifies app paths vs external/asset paths", () => {
    expect(isAppPath("/")).toBe(true);
    expect(isAppPath("/claims")).toBe(true);
    expect(isAppPath("/entity/paper-123")).toBe(true);
    expect(isAppPath("/ingest")).toBe(true);
    expect(isAppPath("/ask")).toBe(true);
    expect(isAppPath("/assets/index.js")).toBe(false);
  });
  it("routes a question to the Ask page and back", () => {
    const route = parseUrl("/ask?q=Olaparib+or+capecitabine%3F");
    expect(route.page).toBe("ask");
    expect(route.params.get("q")).toBe("Olaparib or capecitabine?");
    expect(buildUrl("ask", "", { q: "Olaparib or capecitabine?" })).toBe("/ask?q=Olaparib+or+capecitabine%3F");
  });
  it("supports multi-segment /evals/reports and /evals/runs URLs cleanly", () => {
    expect(buildUrl("evals", "reports")).toBe("/evals/reports");
    expect(parseUrl("/evals/reports")).toMatchObject({ page: "evals", id: "reports" });
    const slugUrl = buildUrl("evals", "reports/complex-charts-graph-skill");
    expect(slugUrl).toBe("/evals/reports/complex-charts-graph-skill");
    expect(parseUrl(slugUrl)).toMatchObject({ page: "evals", id: "reports/complex-charts-graph-skill" });
    expect(isAppPath(slugUrl)).toBe(true);
    const runPageUrl = buildUrl("evals", "runs/e2db2134", { case: "mcl-transplant" });
    expect(runPageUrl).toBe("/evals/runs/e2db2134?case=mcl-transplant");
    expect(parseUrl(runPageUrl)).toMatchObject({ page: "evals", id: "runs/e2db2134" });
    expect(isAppPath(runPageUrl)).toBe(true);
  });
  it("supports multi-segment /ops and /admin sub-pages with query params", () => {
    for (const sub of ["compute", "tokens", "feedback", "ingest", "schema", "quality", "coverage"]) {
      const opsUrl = buildUrl("ops", sub, { days: "30" });
      expect(opsUrl).toBe(`/ops/${sub}?days=30`);
      expect(parseUrl(opsUrl)).toMatchObject({ page: "ops", id: sub });
      expect(isAppPath(opsUrl)).toBe(true);
    }
    expect(parseUrl("/admin")).toMatchObject({ page: "admin", id: "" });
    expect(parseUrl("/admin/feedback?status=open")).toMatchObject({ page: "admin", id: "feedback" });
    expect(parseUrl("/admin/ops/compute")).toMatchObject({ page: "admin", id: "ops/compute" });
    expect(isAppPath("/admin/quality")).toBe(true);
  });
  it("decodes only once", () => expect(parseUrl("/entity/%252F").id).toBe("%2F"));
  it("survives a damaged escape", () => expect(parseUrl("/entity/bad%2").id).toBe("bad%2"));
  it.each(["", "/", "/unknown", "#/unknown", "#/"])("falls back to overview for %s", input =>
    expect(parseUrl(input).page).toBe(""),
  );
});
