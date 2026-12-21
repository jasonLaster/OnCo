import { describe, expect, it } from "vitest";
import type { ClaimAssumptionSummary, ClaimRow } from "./api";
import {
  deltaLabel,
  hasContestedAssumption,
  hasTypedTransfer,
  matchesTransfer,
  parseTransfer,
  transferLabel,
  transferPage,
  whatIfScenarios,
} from "./transfer";

const assumption = (status: ClaimAssumptionSummary["status"], id = "a-" + status): ClaimAssumptionSummary => ({
  id,
  kind: "effect-homogeneity",
  statement: "",
  from: [],
  bridges: [],
  carries: "relative-effect",
  failsTo: "no-effect",
  status,
});
const row = (key: string, assumptions?: ClaimAssumptionSummary[], hasTypedAssumptions?: boolean) =>
  ({ key, assumptions, hasTypedAssumptions }) as unknown as ClaimRow;
const page = (items: ClaimRow[], hasMore = false, truncated = false) => ({
  items,
  totalMatched: items.length,
  offset: 0,
  hasMore,
  truncated,
});

describe("transfer filter", () => {
  it("accepts only the two known values", () => {
    expect(parseTransfer("typed")).toBe("typed");
    expect(parseTransfer("contested")).toBe("contested");
    expect(parseTransfer("1")).toBeUndefined();
    expect(parseTransfer(null)).toBeUndefined();
    expect(transferLabel("contested")).toBe("Contested assumptions");
  });
  it("keeps typed claims, and contested only when an assumption is contested", () => {
    expect(hasTypedTransfer(row("a", [assumption("unchallenged")]))).toBe(true);
    expect(hasTypedTransfer(row("b", [], true))).toBe(true);
    expect(hasTypedTransfer(row("c", []))).toBe(false);
    expect(hasContestedAssumption(row("d", [assumption("unchallenged"), assumption("contested")]))).toBe(true);
    expect(hasContestedAssumption(row("e", [assumption("qualified")]))).toBe(false);
    expect(hasContestedAssumption({ assumptions: [], hasContestedAssumptions: true })).toBe(true);
    expect(matchesTransfer({ hasTypedAssumptions: true, hasContestedAssumptions: true, assumptions: [] }, "contested")).toBe(true);
    expect(matchesTransfer(row("f", [assumption("qualified")]), "typed")).toBe(true);
    expect(matchesTransfer(row("f", [assumption("qualified")]), "contested")).toBe(false);
  });
  it("merges scanned pages, drops untyped and duplicate rows, and cuts the requested page", () => {
    const typed = Array.from({ length: 5 }, (_, i) => row("t" + i, [assumption("unchallenged")]));
    const result = transferPage(
      [page([typed[0]!, row("x"), typed[1]!, typed[2]!], true), page([typed[2]!, typed[3]!, row("y"), typed[4]!])],
      "typed",
      2,
      2,
    );
    expect(result.items.map(r => r.key)).toEqual(["t2", "t3"]);
    expect(result.totalMatched).toBe(5);
    expect(result.hasMore).toBe(true);
    expect(result.truncated).toBe(false);
    expect(result.scanned).toBe(8);
  });
  it("says the scan stopped short when the last page it read had more", () => {
    const result = transferPage([page([row("a", [assumption("contested")])], true), undefined], "contested", 0, 60);
    expect(result.truncated).toBe(true);
    expect(result.truncationReason).toBe("scan");
    expect(result.items).toHaveLength(1);
  });
});

describe("what-if scenarios", () => {
  const c = {
    centralPercent: 85.1,
    scenarios: [
      { label: "Central", valuePercent: 85.1, kind: "central" as const },
      {
        label: "create-x-dfs-hr-tnbc as no effect (hazard ratio 1)",
        valuePercent: 75.7,
        kind: "assumption-fails" as const,
        assumption: { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
      },
      { label: "Duplicate", valuePercent: 70, kind: "assumption-fails" as const, assumption: { claim: "x", assumption: "ratio-holds-after-io" } },
      { label: "No assumption named", valuePercent: 70, kind: "assumption-fails" as const },
      { label: "Lower", valuePercent: 89.7, kind: "ci-lower" as const },
    ],
  };
  it("offers one toggle per named assumption, with the fallback and its distance from the central figure", () => {
    const options = whatIfScenarios(c);
    expect(options).toHaveLength(1);
    expect(options[0]).toMatchObject({
      id: "ratio-holds-after-io",
      claim: "capecitabine-effect-carries-over-after-io",
      valuePercent: 75.7,
    });
    expect(deltaLabel(options[0]!.deltaPoints)).toBe("−9.4 points");
  });
  it("words the difference with its sign and says when there is none", () => {
    expect(deltaLabel(2.04)).toBe("+2.0 points");
    expect(deltaLabel(0.01)).toBe("no change");
    expect(deltaLabel(Number.NaN)).toBe("");
    expect(whatIfScenarios({ centralPercent: 50, scenarios: [] })).toEqual([]);
  });
});
