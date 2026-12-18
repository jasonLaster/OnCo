import { describe, expect, it } from "vitest";
import { EXAMPLE_QUERIES, SMART_SEARCH_CSS, filtersToUrlParams, sourceBadge } from "./smartSearchParams";

// The component needs `convex/react`, which only this package installs; the repository's root Vitest run does
// not, so that one check is skipped there and runs in the package's own `bun run test`.
const component = await import("./SmartClaimSearch").catch(() => null);

describe("filtersToUrlParams", () => {
  it("maps every filter to the Claims page's URL params", () => {
    const params = filtersToUrlParams({
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "adjuvant",
      stage: "III",
      rcb: "rcb-ii",
      drug: "pembrolizumab",
      target: "her2",
      payload: "topoisomerase-i-inhibitor",
      endpoint: "overall-survival",
      claimKind: "efficacy-result",
      signal: "safety",
      onlyDecisions: true,
      onlyConflicts: true,
      hideZero: true,
      sort: "newest",
      q: "late relapse",
    });
    expect(params).toMatchObject({
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "adjuvant",
      stage: "III",
      rcb: "rcb-ii",
      drug: "pembrolizumab",
      target: "her2",
      payload: "topoisomerase-i-inhibitor",
      endpoint: "overall-survival",
      claimKind: "efficacy-result",
      signal: "safety",
      inDecision: "1",
      conflict: "1",
      hideZero: "1",
      sort: "newest",
      q: "late relapse",
    });
  });

  it("clears every owned key that the search does not set, and resets paging and the open claim", () => {
    const params = filtersToUrlParams({ drug: "olaparib" });
    expect(params.drug).toBe("olaparib");
    for (const key of [
      "cancer",
      "subtype",
      "setting",
      "stage",
      "rcb",
      "target",
      "payload",
      "endpoint",
      "claimKind",
      "signal",
      "inDecision",
      "conflict",
      "hasConflict",
      "hideZero",
      "sort",
      "q",
      "offset",
      "claimKey",
      "claimId",
    ]) {
      expect(Object.hasOwn(params, key), key).toBe(true);
      expect(params[key], key).toBeUndefined();
    }
  });

  it("drops blanks, false toggles and unknown sorts", () => {
    const params = filtersToUrlParams({
      cancer: "  ",
      onlyDecisions: false,
      sort: "bogus" as never,
      q: "",
    });
    expect(Object.values(params).every(v => v === undefined)).toBe(true);
    expect(Object.values(filtersToUrlParams(null)).every(v => v === undefined)).toBe(true);
  });
});

describe("sourceBadge", () => {
  it("names the model for gateway results and a local parser otherwise", () => {
    expect(sourceBadge({ mode: "ai-gateway", model: "google/gemini-2.5-flash" })).toBe(
      "AI Gateway · google/gemini-2.5-flash",
    );
    expect(sourceBadge({ mode: "fallback", model: null })).toBe("Local parser");
  });
});

describe("component constants", () => {
  it("offers three or four example chips", () => {
    expect(EXAMPLE_QUERIES.length).toBeGreaterThanOrEqual(3);
    expect(EXAMPLE_QUERIES.length).toBeLessThanOrEqual(4);
  });
  it("keeps the injected CSS free of url() and @import", () => {
    expect(SMART_SEARCH_CSS).not.toMatch(/@import|url\s*\(/);
  });
  it.skipIf(!component)("exports the component and re-exports the pure helpers", () => {
    expect(component!.SmartClaimSearch).toBeTypeOf("function");
    expect(component!.useClaimQueryParser).toBeTypeOf("function");
    expect(component!.filtersToUrlParams).toBe(filtersToUrlParams);
  });
});
