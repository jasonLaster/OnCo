import { describe, expect, test } from "bun:test";
import { searchEntities } from "../convex/explorer.js";

// Ops feedback fb-c691bb5046bd5be77a710396: full-text ranking left these records outside the first 100 hits for
// their own names. The ids and names are the corpus records'.
const doc = (entityId: string, kind: string, name: string, edgeCount: number) => ({ entityId, kind, name, edgeCount });
const nivolumab = doc("nivolumab", "drug", "Nivolumab", 900);
const cll = doc("cll", "cancer", "Chronic lymphocytic leukaemia", 300);
const gallbladder = doc("gallbladder", "cancer", "Gallbladder cancer", 200);
const primer = doc("paper-roa-gallbladder-cancer-primer-nat-rev-dis-primers-2022", "paper", "Gallbladder cancer", 5);
const combination = doc("nct04042701", "trial", "Trastuzumab deruxtecan with pembrolizumab", 10);
const records = [nivolumab, cll, gallbladder, primer];

/** Full-text search returns only other records, as hosted search did. `ranked` is what the name search returns. */
function fake(ranked = records) {
  const reads: Array<[string, number]> = [];
  const query = () => ({
    withIndex: (index: string, apply: (q: unknown) => void) => {
      let value = "";
      apply({ eq: (_field: string, v: string) => (value = v) });
      const rows = records.filter(r => (index === "by_name" ? r.name === value : index === "by_entity_id" && r.entityId === value));
      return { unique: async () => rows[0] ?? null, take: async (n: number) => (reads.push([index, n]), rows.slice(0, n)) };
    },
    withSearchIndex: (index: string, apply: (q: unknown) => void) => {
      let kind: string | undefined;
      const builder = { search: () => builder, eq: (_field: string, v: string) => ((kind = v), builder) };
      apply(builder);
      const rows = (index === "search_names" ? ranked : [combination]).filter(r => !kind || r.kind === kind);
      return { take: async (n: number) => (reads.push([index, n]), rows.slice(0, n)) };
    },
  });
  return { ctx: { db: { query } }, reads };
}

const ids = async (q: string, kind?: string, ranked = records) =>
  (await searchEntities._handler(fake(ranked).ctx, { q, kind, limit: 100 })).items.map((i: { entityId: string }) => i.entityId);

describe("catalogue search puts an exact record name first", () => {
  test("for the three names full-text search missed, whatever the case", async () => {
    for (const q of ["Nivolumab", "nivolumab", "NIVOLUMAB"]) expect((await ids(q))[0]).toBe("nivolumab");
    for (const q of ["Chronic lymphocytic leukaemia", "chronic lymphocytic LEUKAEMIA"]) expect((await ids(q))[0]).toBe("cll");
    // Two records share the name: the more connected one leads, and a kind filter picks the other.
    expect((await ids("gallbladder cancer")).slice(0, 2)).toEqual([gallbladder.entityId, primer.entityId]);
    expect((await ids("Gallbladder cancer", "paper"))[0]).toBe(primer.entityId);
  });

  test("when the name search ranks the record out, for a name as written or in lower case", async () => {
    expect((await ids("Nivolumab", undefined, []))[0]).toBe("nivolumab");
    expect((await ids("chronic lymphocytic leukaemia", undefined, []))[0]).toBe("cll");
  });

  test("a partial name is not an exact hit, by_name skips search_names on hit, and fallback reads are bounded", async () => {
    expect(await ids("Gallbladder")).toEqual([combination.entityId]);
    const exact = fake();
    await searchEntities._handler(exact.ctx, { q: "nivolumab", limit: 100 });
    expect(exact.reads).toEqual([["by_name", 8], ["by_name", 8], ["search_entities", 100]]);
    const fallback = fake();
    await searchEntities._handler(fallback.ctx, { q: "NIVOLUMAB", limit: 100 });
    expect(fallback.reads).toEqual([["by_name", 8], ["search_names", 64], ["search_entities", 100]]);
  });
});
