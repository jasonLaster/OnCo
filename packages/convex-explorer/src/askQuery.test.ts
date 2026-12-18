import { describe, expect, it } from "vitest";
import type { ClaimRow } from "./api";
import {
  claimArgsFromFilters,
  hasScope,
  ingestQueryFor,
  lastChecked,
  scopeArgsFromFilters,
  uniqueDecisions,
} from "./askQuery";

describe("Ask: question to claim searches", () => {
  const filters = {
    subtype: "triple-negative",
    rcb: "rcb-any",
    drug: "pembrolizumab",
    endpoint: "overall-survival",
    signal: "efficacy",
    onlyDecisions: true,
    q: "  ",
  };
  it("passes every parsed filter to the matching-claims search, blanks dropped", () => {
    expect(claimArgsFromFilters(filters)).toEqual({
      q: undefined,
      cancer: undefined,
      subtype: "triple-negative",
      setting: undefined,
      stage: undefined,
      rcb: "rcb-any",
      drug: "pembrolizumab",
      target: undefined,
      payload: undefined,
      endpoint: "overall-survival",
      claimKind: undefined,
      signal: "efficacy",
      inDecision: true,
      hasConflict: undefined,
      hideZero: undefined,
    });
  });
  it("scopes gap and transfer searches to the subject only", () => {
    expect(scopeArgsFromFilters(filters)).toEqual({ subtype: "triple-negative", drug: "pembrolizumab" });
    expect(hasScope(filters)).toBe(true);
    expect(hasScope({ signal: "safety", q: "late relapse" })).toBe(false);
  });
  it("searches the ingest queue for the agents and disease, else the question's content words", () => {
    expect(ingestQueryFor("ignored", { drug: "capecitabine", subtype: "triple-negative", cancer: "breast-cancer" })).toBe(
      "capecitabine triple negative breast cancer",
    );
    expect(ingestQueryFor("Should I stop pembrolizumab after an immune side effect?", null)).toBe(
      "stop pembrolizumab immune side effect",
    );
    expect(ingestQueryFor("What does it do?", { q: "late relapse HER2+" })).toBe("late relapse her2+");
    expect(ingestQueryFor("", {})).toBe("");
  });
  it("lists each decision model once and reads the latest search date", () => {
    const d1 = { sliceId: "s", id: "a", title: "A" };
    const d2 = { sliceId: "s", id: "b", title: "B" };
    expect(uniqueDecisions([{ decisions: [d1] }, { decisions: [d1, d2] }, { decisions: [] }])).toEqual([d1, d2]);
    const row = { body: { searches: [{ on: "2026-10-01" }, { on: "2026-11-12" }, { registry: "x" }] } } as unknown as ClaimRow;
    expect(lastChecked(row)).toBe("2026-11-12");
    expect(lastChecked({ body: null } as unknown as ClaimRow)).toBe("");
  });
});
