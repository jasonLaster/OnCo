import { describe, expect, it } from "vitest";
import { buildHash, parseHash, type Page } from "./router";

describe("hash navigation", () => {
  it.each(["", "catalog", "claims", "conflicts", "slices", "editions"] as Page[])("round-trips /%s", page => {
    const route = parseHash(buildHash(page));
    expect([route.page, route.id, route.params.size]).toEqual([page, "", 0]);
  });
  it("supports multi-facet claims filters", () => {
    const hash = buildHash("claims", "", {
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "post-neoadjuvant",
      rcb: "rcb-ii",
      payload: "dxd",
    });
    const route = parseHash(hash);
    expect(route.page).toBe("claims");
    expect(Object.fromEntries(route.params)).toEqual({
      cancer: "breast-cancer",
      subtype: "triple-negative",
      setting: "post-neoadjuvant",
      rcb: "rcb-ii",
      payload: "dxd",
    });
  });
  it.each(["entity", "slices"] as const)("preserves reserved characters in %s IDs", page => {
    const id = "Δ/1?# % +";
    const hash = buildHash(page, id, { kind: "model-input", key: "a/b #1", q: "A+B?", empty: undefined });
    const route = parseHash(hash);
    expect(route.id).toBe(id);
    expect(Object.fromEntries(route.params)).toEqual({ kind: "model-input", key: "a/b #1", q: "A+B?" });
  });
  it("supports linked catalog filters", () => {
    expect(buildHash("catalog", "", { kind: "paper", full: "1", sort: "results" })).toBe(
      "#/catalog?kind=paper&full=1&sort=results",
    );
  });
  it("decodes only once", () => expect(parseHash("#/entity/%252F").id).toBe("%2F"));
  it("survives a damaged escape", () => expect(parseHash("#/entity/bad%2").id).toBe("bad%2"));
  it.each(["", "#/unknown", "#/"])("falls back to overview for %s", hash =>
    expect(parseHash(hash).page).toBe(""),
  );
});
