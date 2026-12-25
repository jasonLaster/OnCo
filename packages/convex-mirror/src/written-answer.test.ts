import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { LIMITS } from "../../../src/lib/written-answer/limits";
import { reserve, settle, spend, writtenAnswer, writtenAnswerOptions } from "../convex/writtenAnswer.js";
import { writtenAnswerTables } from "../convex/writtenAnswerSchema.js";

/** The few database calls these functions make, over plain arrays. */
function fakeDb() {
  const tables: Record<string, any[]> = { writtenAnswerSpend: [], writtenAnswerRuns: [], writtenAnswerVisits: [] };
  let n = 0;
  const all = () => Object.values(tables).flat();
  const chain = (rows: any[]) => ({
    unique: async () => {
      if (rows.length > 1) throw new Error("not unique");
      return rows[0] ?? null;
    },
    take: async (k: number) => rows.slice(0, k),
  });
  const db = {
    query: (t: string) => ({
      withIndex: (_: string, f: (q: any) => any) => {
        const tests: ((r: any) => boolean)[] = [];
        const q: any = {
          eq: (k: string, v: any) => (tests.push(r => r[k] === v), q),
          lt: (k: string, v: any) => (tests.push(r => r[k] < v), q),
          gt: (k: string, v: any) => (tests.push(r => r[k] > v), q),
        };
        f(q);
        return chain(tables[t]!.filter(r => tests.every(x => x(r))));
      },
    }),
    insert: async (t: string, d: any) => {
      const _id = t + n++;
      tables[t]!.push({ _id, ...d });
      return _id;
    },
    get: async (id: string) => all().find(r => r._id === id) ?? null,
    patch: async (id: string, d: any) => void Object.assign(all().find(r => r._id === id), d),
    replace: async (id: string, d: any) => void Object.assign(all().find(r => r._id === id), d),
    delete: async (id: string) => {
      for (const t of Object.keys(tables)) tables[t] = tables[t]!.filter(r => r._id !== id);
    },
  };
  return { ctx: { db }, tables };
}
const call = (fn: any, ctx: any, args: any) => fn._handler(ctx, args);
const saved = { ...process.env };
beforeEach(() => {
  process.env.WRITTEN_ANSWERS_ENABLED = "on";
  process.env.AI_GATEWAY_API_KEY = "test-key";
});
afterEach(() => {
  process.env = { ...saved };
});

describe("written answer: the ledger", () => {
  it("holds the money first and swaps it for the real cost once", async () => {
    const { ctx, tables } = fakeDb();
    const { run } = await call(reserve, ctx, { visitor: "a" });
    expect(tables.writtenAnswerSpend!.map(r => r.reservedUsd)).toEqual([LIMITS.reserveUsd, LIMITS.reserveUsd]);
    await call(settle, ctx, { run, usd: 0.9, shown: true });
    await call(settle, ctx, { run, usd: 0.9, shown: true });
    expect(tables.writtenAnswerSpend!.every(r => r.reservedUsd === 0 && r.settledUsd === 0.9 && r.answers === 1)).toBe(true);
    expect((await call(spend, ctx, {})).month.usdPerAnswer).toBe(0.9);
  });

  it("never passes $50 in a month, whatever answers cost and however many runs crash", async () => {
    const { ctx, tables } = fakeDb();
    let refused = 0;
    for (let i = 0; i < 400; i++) {
      const r = await call(reserve, ctx, { visitor: "v" + i });
      // Clear each day's money and running slots, so only the month can refuse.
      for (const row of tables.writtenAnswerSpend!) if (row.period.length === 10) Object.assign(row, { settledUsd: 0, reservedUsd: 0 });
      for (const row of tables.writtenAnswerRuns!) row.startedAt = 0;
      if (r.refusal) {
        expect(r.refusal).toBe("month-cap");
        refused++;
      } else if (i % 7) await call(settle, ctx, { run: r.run, usd: (i % 5) * 0.6, shown: true });
      const month = tables.writtenAnswerSpend!.find(row => row.period.length === 7)!;
      expect(month.settledUsd + month.reservedUsd).toBeLessThanOrEqual(LIMITS.monthUsd);
    }
    expect(refused).toBeGreaterThan(300);
  });

  it("stops one visitor after the daily number, a crowd at the running limit, and everyone when switched off", async () => {
    const { ctx } = fakeDb();
    for (let i = 0; i < LIMITS.visitorPerDay; i++)
      await call(settle, ctx, { run: (await call(reserve, ctx, { visitor: "a" })).run, usd: 0, shown: false });
    expect(await call(reserve, ctx, { visitor: "a" })).toEqual({ refusal: "visitor-limit" });

    const busy = fakeDb();
    for (let i = 0; i < LIMITS.running; i++) {
      await call(reserve, busy.ctx, { visitor: "b" + i });
      // The day's money would refuse before the running limit does.
      for (const r of busy.tables.writtenAnswerSpend!) r.reservedUsd = 0;
    }
    expect(await call(reserve, busy.ctx, { visitor: "z" })).toEqual({ refusal: "busy" });

    process.env.WRITTEN_ANSWERS_ENABLED = "off";
    expect(await call(reserve, ctx, { visitor: "c" })).toEqual({ refusal: "off" });
  });
});

describe("written answer: the endpoint", () => {
  const ctx = {
    runMutation: () => {
      throw new Error("nothing may be reserved");
    },
    meta: { getRequestMetadata: async () => ({ ip: "203.0.113.9" }) },
  };
  const post = (question: unknown, origin = "https://onco.jlast.io") =>
    call(writtenAnswer, ctx, new Request("https://x.convex.site/written-answer", { method: "POST", headers: { origin }, body: JSON.stringify({ question }) }));

  it("turns away other sites, personal details and a switched-off service before any spending", async () => {
    expect((await post("Is A better than B for lung cancer?", "https://evil.example")).status).toBe(403);
    const options = new Request("https://x/", { headers: { origin: "https://onco.jlast.io.evil.example" } });
    expect((await call(writtenAnswerOptions, ctx, options)).status).toBe(403);
    const personal = await post("My name is Pat Example, chest pain on chemo, what now?");
    expect(personal.status).toBe(422);
    expect(await personal.json()).toMatchObject({ code: "personal", urgent: true });
    process.env.WRITTEN_ANSWERS_ENABLED = "";
    const off = await post("I have a fever on chemo for lung cancer, is that normal?");
    expect(off.status).toBe(503);
    expect(await off.json()).toMatchObject({ code: "off", urgent: true });
  });
});

describe("written answer: nothing a visitor types is kept", () => {
  const source = readFileSync(new URL("../convex/writtenAnswer.js", import.meta.url), "utf8");
  it("has no field for a question or an answer, and logs nothing", () => {
    expect(Object.values(writtenAnswerTables).flatMap((t: any) => Object.keys(t.validator.fields)).sort())
      .toEqual(["answers", "count", "day", "day", "failed", "month", "period", "reservedUsd", "reservedUsd", "settledUsd", "startedAt", "visitor"]);
    expect(source).not.toMatch(/console\.|scheduler\./);
    const mutations = [...source.matchAll(/runMutation\((\w+), \{([^}]*)\}/g)];
    expect(mutations.length).toBe(2);
    for (const args of mutations) expect(args[2]).not.toMatch(/question|answer|asked/);
  });
});
