import { createHash } from "node:crypto";
const runner = process.versions.bun ? "bun:test" : "vitest";
const { describe, expect, it }: typeof import("vitest") = await import(runner);
import type { Edition } from "../../../src/lib/convex-edition";
import { resultSha256, type LoadedBundle, type PoolBundle } from "../../../src/lib/pool-bundle";
import { placementRefusal, planPromotion } from "./pool-promote";
import { contentResultKeys } from "./result-key";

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
  it("updates a decision in its original slot alongside a narrower claim", () => {
    const base = edition();
    base.graph.slices[0][1].decisions = [{ id: "other" }, { id: "d1", title: "old" }];
    const plan = planPromotion(base, [loaded(bundle({ graphSlices: { "slice-one": {
      claims: [{ id: "c1", statement: "changed" }], decisions: [{ id: "d1", title: "new" }],
    } } }))]);
    expect(plan.problems).toEqual([]);
    const models = plan.rows.filter(r => r.kind === "decision-model");
    expect(models).toHaveLength(1);
    expect(models[0]).toMatchObject({ key: "slice-one/d1", ordinal: 1, graphId: "d1" });
    expect(models[0].op === "put" ? JSON.parse(models[0].json) : null).toEqual({ id: "d1", title: "new" });
    expect(plan.assumed!.rows["decision-model\tslice-one/d1"]).toBeDefined();
  });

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
    const paperARow = byKey.get("entity paper-a")!;
    expect(paperARow.op === "put" ? JSON.parse(paperARow.json) : null).not.toHaveProperty("reportedResults");
    expect(byKey.get("paper-result 100/100-new")).toMatchObject({ group: "100", ordinal: 1, graphId: "100-new" });
    expect(byKey.get("binding slice-one/200-a")).toMatchObject({ group: "slice-one", graphId: "200-a", ordinal: 1 });
    const consumerRow = byKey.get("consumer slice-one/t#c")!;
    expect(consumerRow.op === "put" ? consumerRow.graphId : "bad").toBeUndefined();
    expect(byKey.get("entity paper-b")).toMatchObject({ ordinal: 2, group: "paper", graphId: "paper-b" });
    expect(plan.reviews[0]).toMatchObject({ pmid: "200", decisionCount: 1 });
  });

  it("records what the pinned edition held where the plan writes: its revision and position for each row it supersedes, its members for each paper it appends to", () => {
    const base = edition();
    const plan = planPromotion(base, [loaded(bundle({ paperResults: { "100": [asResult({ id: "100-new" })] } }))]);
    const row = new Map(plan.rows.map(r => [r.kind + "\t" + r.key, r]));
    // The paper's entity row exists in the edition and is written again, so its edition revision and position are recorded; the new result has none.
    const was = planPromotion(base, [loaded(bundle({ paperResults: { "100": [asResult({ id: "100-old", v: 1 })] } }))]);
    expect(plan.assumed!.rows["entity\tpaper-a"]).toEqual({ ordinal: 0, rev: expect.stringMatching(/^[a-f0-9]{64}$/), group: "paper", graphId: "paper-a" });
    expect(plan.assumed!.rows["paper-result\t100/100-new"]).toBeUndefined();
    // Re-writing the result the edition already has is the same row at the same revision.
    const oldRow = was.rows.find(r => r.key === "100/100-old")!;
    expect(was.assumed!.rows["paper-result\t100/100-old"]).toEqual({ ordinal: 0, rev: createHash("sha256").update(oldRow.op === "put" ? oldRow.json : "").digest("hex"), group: "100", graphId: "100-old" });
    // The scope is the paper as the edition had it, before the append.
    expect(plan.assumed!.scopes).toEqual([{ kind: "paper-result", group: "100", keys: { "100/100-old": { ordinal: 0, rev: expect.stringMatching(/^[a-f0-9]{64}$/) } } }]);
    expect(row.get("paper-result\t100/100-new")).toMatchObject({ ordinal: 1 });
    // Entities are one list across the kind: no per-paper scope.
    expect(plan.assumed!.scopes.some(s => s.kind === "entity")).toBe(false);
  });

  it("records every collection of a slice it rewrites, because the slice's recorded order covers them all", () => {
    const base = edition();
    base.graph.slices[0][1].decisions = [{ id: "d1" }];
    const plan = planPromotion(base, [loaded(bundle({ graphSlices: { "slice-one": { claims: [{ id: "c2", statement: "two" }] } } }))]);
    const scope = (kind: string) => plan.assumed!.scopes.find(s => s.kind === kind && s.group === "slice-one");
    // The bundle writes only a claim, yet the decision it does not touch is in the order the slice row will record.
    expect(Object.keys(scope("decision-model")!.keys)).toEqual(["slice-one/d1"]);
    expect(Object.keys(scope("claim")!.keys)).toEqual(["slice-one/c1"]);
    expect(Object.keys(scope("binding")!.keys)).toEqual(["slice-one/100-old"]);
    expect(scope("defeater")!.keys).toEqual({});
  });

  it("reports results with no paper entity and does not touch the base", () => {
    const base = edition();
    const before = JSON.stringify(base);
    const plan = planPromotion(base, [loaded(bundle({ paperResults: { "999": [asResult({ id: "999-a" })] } }))]);
    expect(plan.problems.join()).toContain("PMID 999 have no paper entity");
    expect(JSON.stringify(base)).toBe(before);
  });

  it("updates id-less results in place under their content keys and refuses missing, ambiguous or key-shifting updates", () => {
    const r0 = asResult({ kind: "model-discrimination", model: "Final", auroc: 0.59, sourceConflict: { note: "1986–1992" } });
    const r1 = asResult({ kind: "model-discrimination", model: "Base", auroc: 0.60, sourceConflict: { note: "1986–1992" } });
    const base: Edition = {
      entities: [asEntity({ id: "paper-a", kind: "paper", pmid: "100", title: "A", reportedResults: [r0, r1] })],
      paperResults: { "100": [r0, r1] },
      graph: { slices: [], cohortProtocols: [] },
    };
    const keys = contentResultKeys("100", [r0, r1] as unknown as Record<string, unknown>[]);
    expect(keys[1]).toBe(`${keys[0]}.2`);

    const r1Fixed = asResult({ kind: "model-discrimination", model: "Base", auroc: 0.60, sourceConflict: { note: "1986 to 1992" } });
    const plan = planPromotion(base, [loaded(bundle({
      paperResultUpdates: { "100": [{ matchSha256: resultSha256(r1), result: r1Fixed }] },
    }))]);
    expect(plan.problems).toEqual([]);
    expect(plan.counts).toEqual({ entity: 1, "paper-result": 1 });
    const resRow = plan.rows.find(r => r.kind === "paper-result")!;
    expect(resRow).toMatchObject({ op: "put", key: keys[1], ordinal: 1, group: "100" });
    expect(resRow.op === "put" ? resRow.graphId : "bad").toBeUndefined();
    expect(plan.assumed!.rows[`paper-result\t${keys[1]}`]).toEqual({ ordinal: 1, rev: resultSha256(r1), group: "100", graphId: undefined });

    // Refuses missing hash.
    const missing = planPromotion(base, [loaded(bundle({
      paperResultUpdates: { "100": [{ matchSha256: "0".repeat(64), result: r1Fixed }] },
    }))]);
    expect(missing.problems.join()).toContain("no row matches sha256");

    // Refuses ambiguous hash.
    const dupBase: Edition = { ...base, paperResults: { "100": [r0, structuredClone(r0)] } };
    const ambig = planPromotion(dupBase, [loaded(bundle({
      paperResultUpdates: { "100": [{ matchSha256: resultSha256(r0), result: r1Fixed }] },
    }))]);
    expect(ambig.problems.join()).toContain("ambiguous sha256");

    // Refuses an update that changes an identity field (shifting the content key).
    const shifted = planPromotion(base, [loaded(bundle({
      paperResultUpdates: { "100": [{ matchSha256: resultSha256(r1), result: asResult({ kind: "correlation", value: 0.6 }) }] },
    }))]);
    expect(shifted.problems.join()).toContain("update changed content key");
  });

  it("retires an entity without leaving an ordinal gap and checks the retired head in placementRefusal", () => {
    const base: Edition = {
      entities: [
        asEntity({ id: "trial-retire", kind: "trial", name: "Ingest" }),
        asEntity({ id: "trial-keep", kind: "trial", name: "Curated" }),
        asEntity({ id: "term-ref", kind: "term", name: "List", trials: ["trial-retire"] }),
      ],
      paperResults: {},
      graph: { slices: [], cohortProtocols: [] },
    };
    const plan = planPromotion(base, [loaded(bundle({
      entities: [
        asEntity({ id: "trial-keep", kind: "trial", name: "Curated", nct: "NCT03168880" }),
        asEntity({ id: "term-ref", kind: "term", name: "List", trials: ["trial-keep"] }),
      ],
      retireEntities: ["trial-retire"],
    }))]);
    expect(plan.problems).toEqual([]);
    expect(plan.counts).toEqual({ entity: 2, "entity:retire": 1 });
    const byKey = new Map(plan.rows.map(r => [r.key, r]));
    // The last entity fills the freed ordinal 0; the edition reader refuses a gap. The others keep theirs.
    expect(byKey.get("trial-keep")).toMatchObject({ op: "put", ordinal: 1, group: "trial", graphId: "trial-keep" });
    expect(byKey.get("term-ref")).toMatchObject({ op: "put", ordinal: 0, group: "term", graphId: "term-ref" });
    expect(plan.assumed!.rows["entity\tterm-ref"]).toMatchObject({ ordinal: 2 });
    expect(byKey.get("trial-retire")).toEqual({ kind: "entity", key: "trial-retire", op: "retire" });
    expect(plan.assumed!.rows["entity\ttrial-retire"]).toMatchObject({ ordinal: 0, group: "trial", graphId: "trial-retire" });

    // placementRefusal passes when live heads match assumed, and refuses if the retired head moved or vanished.
    const live = new Map([["entity", new Map([
      ["trial-retire", { key: "trial-retire", ...plan.assumed!.rows["entity\ttrial-retire"] }],
      ["trial-keep", { key: "trial-keep", ...plan.assumed!.rows["entity\ttrial-keep"] }],
      ["term-ref", { key: "term-ref", ...plan.assumed!.rows["entity\tterm-ref"] }],
    ])]]);
    expect(placementRefusal(plan, live)).toBeUndefined();
    const appended = new Map([["entity", new Map([...live.get("entity")!, ["late", { key: "late", ordinal: 3, rev: "0" }]])]]);
    expect(placementRefusal(plan, appended as never)).toContain("would leave an ordinal gap");
    live.get("entity")!.delete("trial-retire");
    expect(placementRefusal(plan, live)).toContain("2 live, the edition had 3");

    // A moved entity is written even when the bundle does not name it.
    const unnamed = planPromotion({ ...base, entities: [base.entities[0], base.entities[1]] },
      [loaded(bundle({ retireEntities: ["trial-retire"] }))]);
    expect(unnamed.rows).toEqual([
      expect.objectContaining({ key: "trial-keep", op: "put", ordinal: 0 }),
      { kind: "entity", key: "trial-retire", op: "retire" },
    ]);

    // Refuses a retirement that something still names.
    expect(planPromotion(base, [loaded(bundle({ retireEntities: ["trial-retire"] }))]).problems)
      .toEqual(["Retired entity trial-retire is still named by entity term-ref"]);

    // Refuses retiring a missing entity.
    expect(planPromotion(base, [loaded(bundle({ retireEntities: ["ghost"] }))]).problems.join()).toContain("Cannot retire missing entity ghost");
  });
});
