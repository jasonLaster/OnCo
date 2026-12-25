import { describe, expect, test } from "bun:test";
import { searchEntities } from "../convex/explorer.js";

// Ops feedback fb-c691bb5046bd5be77a710396: full-text ranking left these records outside the first 100 hits for
// their own names. The ids and names are the corpus records'.
const doc = (entityId: string, kind: string, name: string, edgeCount: number, extra: Record<string, unknown> = {}) => ({
  entityId,
  kind,
  name,
  edgeCount,
  ...extra,
});
const nivolumab = doc("nivolumab", "drug", "Nivolumab", 900);
const cll = doc("cll", "cancer", "Chronic lymphocytic leukaemia", 300);
const gallbladder = doc("gallbladder", "cancer", "Gallbladder cancer", 200);
const primer = doc("paper-roa-gallbladder-cancer-primer-nat-rev-dis-primers-2022", "paper", "Gallbladder cancer", 5);
const keynote522 = doc("keynote-522", "trial", "KEYNOTE-522", 180, { nctId: "NCT03036488" });
const createXPaper = doc("paper-create-x-2017", "paper", "Adjuvant Capecitabine", 50, { pmid: "28564564" });
const combination = doc("nct04042701", "trial", "Trastuzumab deruxtecan with pembrolizumab", 10);
const records = [nivolumab, cll, gallbladder, primer, keynote522, createXPaper];

/** Full-text search returns only other records, as hosted search did. `ranked` is what the name search returns. */
function fake(ranked = records) {
  const reads: Array<[string, number]> = [];
  const query = () => ({
    withIndex: (index: string, apply: (q: unknown) => void) => {
      let value = "";
      apply({ eq: (_field: string, v: string) => (value = v) });
      const rows = records.filter(r =>
        index === "by_name"
          ? r.name === value
          : index === "by_entity_id"
            ? r.entityId === value
            : index === "by_nct"
              ? r.nctId === value
              : index === "by_pmid" && r.pmid === value,
      );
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

  test("a partial name is not an exact hit, exact id/name hits skip search_names, and fallback reads are bounded", async () => {
    expect(await ids("lymphocytic")).toEqual([combination.entityId]);
    const exact = fake();
    await searchEntities._handler(exact.ctx, { q: "nivolumab", limit: 100 });
    expect(exact.reads).toEqual([["by_name", 8], ["by_name", 8], ["search_entities", 100]]);
    // Slug match on by_entity_id ("NIVOLUMAB" -> "nivolumab") also skips the 64-doc search_names scan.
    const slugHit = fake();
    await searchEntities._handler(slugHit.ctx, { q: "NIVOLUMAB", limit: 100 });
    expect(slugHit.reads).toEqual([["by_name", 8], ["search_entities", 100]]);
    // Case-mismatched full name whose entityId differs from the slug still uses the bounded search_names fallback.
    const fallback = fake();
    await searchEntities._handler(fallback.ctx, { q: "chronic lymphocytic LEUKAEMIA", limit: 100 });
    expect(fallback.reads).toEqual([["by_name", 8], ["by_name", 8], ["search_names", 64], ["search_entities", 100]]);
  });

  test("resolves punctuation-variant trial names and spaced NCT/PMID queries without scanning search_names", async () => {
    for (const q of ["KEYNOTE-522", "keynote-522", "keynote 522"]) {
      const run = fake();
      const res = await searchEntities._handler(run.ctx, { q, limit: 100 });
      expect(res.items[0]?.entityId).toBe("keynote-522");
      expect(run.reads.some(([idx]) => idx === "search_names")).toBe(false);
    }

    const nctRun = fake();
    const nctRes = await searchEntities._handler(nctRun.ctx, { q: "NCT 03036488", limit: 100 });
    expect(nctRes.items[0]?.entityId).toBe("keynote-522");
    expect(nctRun.reads).toEqual([["by_nct", 3], ["search_entities", 100]]);

    const pmidRun = fake();
    const pmidRes = await searchEntities._handler(pmidRun.ctx, { q: "PMID 28564564", limit: 100 });
    expect(pmidRes.items[0]?.entityId).toBe("paper-create-x-2017");
    expect(pmidRun.reads).toEqual([["by_pmid", 3], ["search_entities", 100]]);
  });

  test("blocks trial substring, space-collapse, and secondary-mention leaks while preserving prefix and topic searches", async () => {
    const laura = doc("laura", "trial", "LAURA", 20, { searchText: "laura LAURA osimertinib stage III EGFR NSCLC" });
    const flaura = doc("flaura", "trial", "FLAURA", 25, { searchText: "flaura FLAURA osimertinib compared with LAURA" });
    const adaura = doc("adaura", "trial", "ADAURA", 24, { searchText: "adaura ADAURA osimertinib see LAURA" });
    const aurelia = doc("aurelia", "trial", "AURELIA", 15, { searchText: "aurelia AURELIA bevacizumab ovarian cancer" });
    const cll13 = doc("gaia-cll13", "trial", "GAIA/CLL13", 18, { searchText: "gaia-cll13 GAIA CLL13 venetoclax" });
    const cll14 = doc("cll14", "trial", "CLL14", 22, { searchText: "cll14 CLL14 venetoclax distinct from CLL13" });
    const chopin = doc("chopin", "trial", "CHOPIN", 12, { searchText: "chopin CHOPIN melphalan PHP uveal melanoma" });
    const polarix = doc("polarix", "trial", "POLARIX", 20, { searchText: "polarix POLARIX pola-R-CHP vs R-CHOP in DLBCL" });
    const chopIn = doc("chop-in", "trial", "CHOP in", 5, { searchText: "chop-in CHOP in DLBCL" });
    const checkmate = doc("checkmate-274", "trial", "CheckMate 274", 16, { searchText: "checkmate-274 CheckMate 274 nivolumab" });
    const corpus = [laura, flaura, adaura, aurelia, cll13, cll14, chopin, polarix, chopIn, checkmate];

    const runWith = (items: typeof corpus, q: string, kind = "trial") => {
      const query = () => ({
        withIndex: (index: string, apply: (q: unknown) => void) => {
          let value = "";
          apply({ eq: (_field: string, v: string) => (value = v) });
          const rows = items.filter(r =>
            index === "by_name" ? r.name === value : index === "by_entity_id" && r.entityId === value,
          );
          return { unique: async () => rows[0] ?? null, take: async (n: number) => rows.slice(0, n) };
        },
        withSearchIndex: (_index: string, apply: (q: unknown) => void) => {
          let filterKind: string | undefined;
          const builder = { search: () => builder, eq: (_field: string, v: string) => ((filterKind = v), builder) };
          apply(builder);
          const rows = items.filter(r => !filterKind || r.kind === filterKind);
          return { take: async (n: number) => rows.slice(0, n) };
        },
      });
      return searchEntities._handler({ db: { query } }, { q, kind, limit: 20 });
    };

    expect((await runWith(corpus, "LAURA")).items.map((i: { entityId: string }) => i.entityId)).toEqual(["laura"]);
    expect((await runWith(corpus, "CLL13")).items.map((i: { entityId: string }) => i.entityId)).toEqual(["gaia-cll13"]);
    expect((await runWith(corpus, "CLL-13")).items.map((i: { entityId: string }) => i.entityId)).toEqual(["gaia-cll13"]);
    expect((await runWith(corpus, "CHOPIN")).items.map((i: { entityId: string }) => i.entityId)).toEqual(["chopin"]);
    // Even when CHOPIN is absent, "CHOP in" and POLARIX ("R-CHOP in") must not match CHOPIN.
    expect(
      (await runWith([polarix, chopIn], "CHOPIN")).items.map((i: { entityId: string }) => i.entityId),
    ).toEqual([]);
    // Even when LAURA is absent, FLAURA/ADAURA/AURELIA without whole-word LAURA must not match.
    expect(
      (await runWith([aurelia, doc("flaura-clean", "trial", "FLAURA", 25, { searchText: "flaura FLAURA osimertinib" })], "LAURA")).items,
    ).toEqual([]);
    // Legitimate prefix search and descriptive drug search remain intact.
    expect((await runWith(corpus, "CHECKM")).items.map((i: { entityId: string }) => i.entityId)).toEqual(["checkmate-274"]);
    expect((await runWith(corpus, "osimertinib")).items.map((i: { entityId: string }) => i.entityId)).toEqual([
      "laura",
      "flaura",
      "adaura",
    ]);
  });
});
