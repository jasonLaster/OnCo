import { describe, expect, it } from "vitest";
import type { Edition } from "../../../src/lib/convex-edition";
import type { LoadedBundle, PoolBundle } from "../../../src/lib/pool-bundle";
import { planPromotion } from "./pool-promote";

const asEntity = (e: object) => e as unknown as Edition["entities"][number];
const asResult = (r: object) => r as unknown as Edition["paperResults"][string][number];

function edition(): Edition {
  return {
    entities: [
      asEntity({ id: "paper-a", kind: "paper", pmid: "100", title: "A", reportedResults: [asResult({ id: "100-old", v: 1 })] }),
      asEntity({ id: "drug-x", kind: "drug", name: "X" }),
    ],
    paperResults: { "100": [asResult({ id: "100-old", v: 1 })] },
    graph: {
      slices: [["slice-one", { claims: [{ id: "c1", statement: "one" }], bindings: [{ result: "100-old", cohort: "k" }] }]],
      cohortProtocols: [],
    },
  };
}

const bundle = (extra: Partial<PoolBundle> = {}): PoolBundle => ({
  format: "onco-pool-bundle-v1",
  pool: "901",
  wave: "w90",
  ...extra,
});
const loaded = (b: PoolBundle): LoadedBundle => ({ ...b, file: "pool-901.json" });

describe("pool-promote dry run", () => {
  it("builds edition-shaped rows, counts them by kind and reports no errors for a good bundle", () => {
    const plan = planPromotion(edition(), [loaded(bundle({
      entities: [asEntity({ id: "paper-b", kind: "paper", pmid: "200", title: "B" })],
      paperResults: { "100": [asResult({ id: "100-new" })], "200": [asResult({ id: "200-a" })] },
      graphSlices: { "slice-one": { claims: [{ id: "c2", statement: "two" }], bindings: [{ result: "200-a", cohort: "k" }], consumers: [{ tool: "t", card: "c" }] } },
      paperResultReviews: { "200": { pmid: "200", groups: { a: {} } } },
    }))]);
    expect(plan.problems).toEqual([]);
    expect(plan.counts).toEqual({ entity: 2, "paper-result": 2, slice: 1, claim: 1, binding: 1, consumer: 1, paperResultReviews: 1 });
    const byKey = new Map(plan.rows.map(r => [r.kind + " " + r.key, r]));
    // paper-a is rewritten because its attached results changed; its results are not embedded in the body.
    expect(JSON.parse(byKey.get("entity paper-a")!.json)).not.toHaveProperty("reportedResults");
    expect(byKey.get("paper-result 100/100-new")).toMatchObject({ group: "100", ordinal: 1, graphId: "100-new" });
    expect(byKey.get("binding slice-one/200-a")).toMatchObject({ group: "slice-one", graphId: "200-a", ordinal: 1 });
    expect(byKey.get("consumer slice-one/t#c")!.graphId).toBeUndefined();
    expect(byKey.get("entity paper-b")).toMatchObject({ ordinal: 2, group: "paper", graphId: "paper-b" });
    expect(plan.reviews[0]).toMatchObject({ pmid: "200", decisionCount: 1 });
  });

  it("reports results with no paper entity and does not touch the base", () => {
    const base = edition();
    const before = JSON.stringify(base);
    const plan = planPromotion(base, [loaded(bundle({ paperResults: { "999": [asResult({ id: "999-a" })] } }))]);
    expect(plan.problems.join()).toContain("PMID 999 have no paper entity");
    expect(JSON.stringify(base)).toBe(before);
  });
});
