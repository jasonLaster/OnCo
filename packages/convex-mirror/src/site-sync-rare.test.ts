import { describe, expect, test } from "bun:test";
import type { Dossier } from "../../../src/data/rare/dossiers";
import type { Generated } from "../../../src/data/rare/generated";
import type { Schedule } from "../../../src/lib/surveillance";
import * as site from "../convex/site.js";
import type { RpcClient } from "./client";
import {
  buildGeneratedDossierAndSchedule,
  buildRareDataset,
  diffRows,
  extractOrphaFromNotes,
  fitPayloadJson,
  getRareStatus,
  loadRareSources,
  MAX_PAYLOAD_BYTES,
  RARE_META_CATEGORY,
  syncRareAll,
  syncTable,
  type RareDossierPayload,
  type RareSources,
} from "./site-sync-rare";

function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

type Doc = Record<string, unknown> & { _id: string };

function createMockSiteRpc() {
  const tables = new Map<string, Doc[]>();
  const calls: Array<{ op: string; args: Record<string, unknown> }> = [];
  let seq = 0;

  const listOf = (table: string) => {
    let rows = tables.get(table);
    if (!rows) {
      rows = [];
      tables.set(table, rows);
    }
    return rows;
  };

  function makeQuery(table: string, initialRows: Doc[]) {
    let working = [...initialRows];
    return {
      withIndex(_index: string, cb?: (q: { eq: (field: string, value: unknown) => unknown }) => unknown) {
        const filters: Record<string, unknown> = {};
        const builder = {
          eq(field: string, value: unknown) {
            filters[field] = value;
            return builder;
          },
        };
        if (cb) cb(builder);
        working = working.filter(doc => Object.entries(filters).every(([k, v]) => doc[k] === v));
        return makeQuery(table, working);
      },
      async unique() {
        if (working.length > 1) throw Error(`Expected unique row in ${table}`);
        return working[0] ?? null;
      },
      async paginate(opts: { cursor: string | null; numItems: number }) {
        const start = opts.cursor ? Number(opts.cursor) : 0;
        const slice = working.slice(start, start + opts.numItems);
        const next = start + slice.length;
        const isDone = next >= working.length;
        return {
          page: slice,
          isDone,
          continueCursor: isDone ? "" : String(next),
        };
      },
    };
  }

  const ctx = {
    db: {
      query(table: string) {
        return makeQuery(table, listOf(table));
      },
      async insert(table: string, doc: Record<string, unknown>) {
        const id = `${table}:${++seq}`;
        listOf(table).push({ ...doc, _id: id });
        return id;
      },
      async patch(id: string, patch: Record<string, unknown>) {
        for (const rows of tables.values()) {
          const idx = rows.findIndex(r => r._id === id);
          if (idx >= 0) {
            const next = { ...rows[idx] };
            for (const [k, v] of Object.entries(patch)) {
              if (v === undefined) delete next[k];
              else next[k] = v;
            }
            rows[idx] = next;
            return;
          }
        }
        throw Error("Row not found: " + id);
      },
      async delete(id: string) {
        for (const rows of tables.values()) {
          const idx = rows.findIndex(r => r._id === id);
          if (idx >= 0) {
            rows.splice(idx, 1);
            return;
          }
        }
      },
    },
  };

  const rpc = (async <T = unknown>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
    calls.push({ op, args });
    if (op === "siteHashes") return (await handlerOf(site.siteHashes)(ctx, args)) as T;
    if (op === "siteUpsertBatch") return (await handlerOf(site.siteUpsertBatch)(ctx, args)) as T;
    if (op === "sitePrune") return (await handlerOf(site.sitePrune)(ctx, args)) as T;
    throw new Error(`Unexpected op: ${op}`);
  }) as RpcClient;
  rpc.endpoint = "/mirror";
  rpc.site = "http://127.0.0.1:3211";

  return { rpc, ctx, tables, calls };
}

function makeSampleGenerated(overrides: Partial<Generated> = {}): Generated {
  return {
    orpha: "999",
    slug: "sample-rare-condition",
    name: "Sample rare condition",
    synonyms: ["SRC", "Sample syndrome"],
    generated: "2026-12-15",
    model: "claude-opus-5-5",
    sources: {
      S1: { label: "Guideline 2025", url: "https://doi.org/10.1000/example", kind: "guideline" },
    },
    tldr: { text: "A sample rare genetic condition.", evidence: [{ src: "S1", quote: "Sample quote." }] },
    summary: [{ text: "Summary line.", evidence: [{ src: "S1", quote: "Summary quote." }] }],
    facts: [{ value: "1 in 50,000", text: "estimated prevalence", evidence: [{ src: "S1", quote: "1 in 50,000" }] }],
    urgent: [{ sign: "Sudden pain", text: "Seek urgent care.", evidence: [{ src: "S1", quote: "Urgent." }] }],
    how: [{ text: "A gene change alters signalling.", evidence: [{ src: "S1", quote: "Signalling." }] }],
    ages: [{ age: "Childhood", title: "Early signs", text: "Appear early.", evidence: [{ src: "S1", quote: "Early." }] }],
    body: [{ part: "Brain", name: "Lesion", text: "Benign lesion.", evidence: [{ src: "S1", quote: "Benign." }] }],
    checks: [
      {
        organ: "Brain",
        test: "MRI",
        who: "Everyone",
        start: "At diagnosis",
        repeat: "Every year",
        text: "Annual brain MRI.",
        evidence: [{ src: "S1", quote: "Annual MRI." }],
      },
    ],
    diagnosis: [{ text: "Genetic test confirms it.", evidence: [{ src: "S1", quote: "Genetic test." }] }],
    alike: [{ name: "Lookalike", text: "Differs by gene.", evidence: [{ src: "S1", quote: "Lookalike." }] }],
    treatments: [
      {
        name: "Drug X",
        use: "Main symptom",
        text: "Reduced lesions.",
        watch: "Monitor labs.",
        standing: "Approved",
        evidence: [{ src: "S1", quote: "Drug X." }],
      },
    ],
    family: [{ q: "Inherited?", text: "Autosomal dominant.", evidence: [{ src: "S1", quote: "Dominant." }] }],
    living: [{ title: "School", text: "Plan ahead.", evidence: [{ src: "S1", quote: "School." }] }],
    differ: [],
    ask: [{ when: "At diagnosis", qs: ["Which scans are due?"] }],
    unknowns: [{ text: "Long-term outcomes.", evidence: [{ src: "S1", quote: "Unknown." }] }],
    ...overrides,
  };
}

function makeSampleHandDossier(): Dossier {
  return {
    facts: [{ value: "1 in 10,000", label: "births", src: "ref1" }],
    urgent: [{ sign: "Emergency sign", why: "Get help.", src: "ref1" }],
    ages: [{ age: "Birth", title: "Signs", text: "Visible at birth.", src: "ref1" }],
    body: [{ part: "Kidneys", items: [{ name: "Growth", text: "Watched regularly.", src: "ref1" }] }],
    diagnosis: { intro: "Clinical criteria.", groups: [{ title: "Major", items: ["Sign A"] }], note: "Note.", src: "ref1" },
    treatments: [
      {
        name: "Therapy A",
        use: "Growths",
        shows: "Shrank growths.",
        watch: "Side effects.",
        standing: "Approved",
        src: "ref1",
      },
    ],
    results: [],
    disputes: [],
    ask: [{ when: "Diagnosis", qs: ["Question?"] }],
    help: [],
    how: { steps: ["Step 1"], src: "ref1" },
    family: [],
    living: [],
    alike: [],
    history: [],
    unknowns: ["Open question."],
    sources: { ref1: { label: "Consensus 2024", url: "https://example.org/consensus" } },
  };
}

describe("site-sync-rare unit tests", () => {
  test("extractOrphaFromNotes parses Orphanet codes cleanly", () => {
    expect(extractOrphaFromNotes(["NHS R228. Orphanet ORPHA:805."])).toBe("805");
    expect(extractOrphaFromNotes(["orpha:636"])).toBe("636");
    expect(extractOrphaFromNotes(["No code here"])).toBeUndefined();
    expect(extractOrphaFromNotes(undefined)).toBeUndefined();
  });

  test("buildGeneratedDossierAndSchedule produces structured dossier and schedule", () => {
    const gen = makeSampleGenerated();
    const { dossier, schedule } = buildGeneratedDossierAndSchedule(gen);
    expect(dossier.facts).toEqual([{ value: "1 in 50,000", label: "estimated prevalence", src: "S1" }]);
    expect(dossier.body).toEqual([{ part: "Brain", items: [{ name: "Lesion", text: "Benign lesion.", src: "S1" }] }]);
    expect(schedule).not.toBeNull();
    expect(schedule?.checks).toHaveLength(1);
    expect(schedule?.checks[0].organ).toBe("Brain");

    const noChecks = buildGeneratedDossierAndSchedule(makeSampleGenerated({ checks: [] }));
    expect(noChecks.schedule).toBeNull();
  });

  test("buildRareDataset merges hand + generated without duplicates, preserves overlapped raw JSON, and applies signoff + hub schedules", () => {
    const genOnly = makeSampleGenerated({ slug: "gen-only", name: "Gen Only", orpha: "101" });
    const genOverlap = makeSampleGenerated({
      slug: "von-hippel-lindau-disease",
      hub: "vhl-disease",
      name: "Von Hippel-Lindau disease",
      orpha: "892",
    });

    const vhlSchedule: Schedule = {
      subject: "vhl-disease",
      note: "VHL surveillance",
      checks: [
        { organ: "Brain", test: "MRI", who: "Everyone", start: "Age 11", every: 24, src: "ref1" },
        { organ: "Kidneys", test: "MRI", who: "Everyone", start: "Age 15", every: 24, src: "ref1" },
      ],
      sources: { ref1: { label: "VHL 2023", url: "https://example.org/vhl" } },
    };

    const tscSchedule: Schedule = {
      subject: "tuberous-sclerosis-complex",
      note: "TSC surveillance",
      checks: [{ organ: "Brain", test: "MRI", who: "Everyone", start: "At diagnosis", every: [12, 36], src: "ref1" }],
      sources: { ref1: { label: "TSC 2021", url: "https://example.org/tsc" } },
    };

    const sources: RareSources = {
      generated: [genOnly, genOverlap],
      handDossiers: {
        "tuberous-sclerosis-complex": makeSampleHandDossier(),
        "von-hippel-lindau-disease": makeSampleHandDossier(),
      },
      schedules: [vhlSchedule, tscSchedule],
      signoffs: {
        "tuberous-sclerosis-complex": { by: "Dr Jane Doe", role: "Consultant", on: "2026-12-18" },
      },
      studyLines: {
        NCT05104983: { disease: "tuberous-sclerosis-complex", kind: "Medicine", line: "STOP2B trial." },
      },
      studiesJson: {
        NCT05104983: { status: "RECRUITING", min: "1 Month", max: "6 Months", countries: ["US"], sites: [] },
      },
      hubEntities: new Map([
        [
          "tuberous-sclerosis-complex",
          {
            id: "tuberous-sclerosis-complex",
            name: "Tuberous sclerosis complex",
            aka: ["TSC"],
            tldr: "Genetic condition causing benign growths.",
            notes: ["Orphanet ORPHA:805."],
          },
        ],
      ]),
    };

    const ds = buildRareDataset(sources);
    expect(ds.stats.totalDossiers).toBe(3);
    expect(ds.stats.handCount).toBe(2);
    expect(ds.stats.generatedOnlyCount).toBe(1);
    expect(ds.stats.generatedFilesCount).toBe(2);
    expect(ds.stats.overlappedSlugs).toEqual(["von-hippel-lindau-disease"]);
    expect(ds.stats.signedCount).toBe(1);
    expect(ds.stats.surveillanceCheckTotal).toBe(4); // 1 (TSC) + 2 (VHL) + 1 (gen-only)

    const tsc = ds.dossiers.find(d => d.slug === "tuberous-sclerosis-complex")!;
    expect(tsc.sourceKind).toBe("hand");
    expect(tsc.orpha).toBe("805");
    expect(tsc.hasSignoff).toBe(true);
    expect(tsc.surveillanceCount).toBe(1);
    expect(tsc.searchText).toContain("TSC");
    const tscPayload = JSON.parse(tsc.payloadJson) as RareDossierPayload;
    expect(tscPayload.signed?.by).toBe("Dr Jane Doe");
    expect(tscPayload.studies).toHaveLength(1);
    expect(tscPayload.studies[0].nct).toBe("NCT05104983");

    const vhl = ds.dossiers.find(d => d.slug === "von-hippel-lindau-disease")!;
    expect(vhl.sourceKind).toBe("hand");
    expect(vhl.hub).toBe("vhl-disease");
    expect(vhl.orpha).toBe("892");
    expect(vhl.surveillanceCount).toBe(2);
    const vhlPayload = JSON.parse(vhl.payloadJson) as RareDossierPayload;
    expect(vhlPayload.raw?.slug).toBe("von-hippel-lindau-disease");
    expect(vhlPayload.generatedSchedule?.checks).toHaveLength(1);

    expect(ds.meta.map(m => m.slug)).toEqual(["rare/meta", "rare/signoff", "rare/studies"]);
    expect(ds.meta.every(m => m.category === RARE_META_CATEGORY)).toBe(true);
  });

  test("fitPayloadJson omits raw JSON cleanly when combined payload exceeds maxBytes", () => {
    const hugeQuote = "x".repeat(5_000);
    const gen = makeSampleGenerated({
      summary: [{ text: "Short summary", evidence: [{ src: "S1", quote: hugeQuote }] }],
    });
    const { dossier, schedule } = buildGeneratedDossierAndSchedule(gen);
    const payload: RareDossierPayload = {
      slug: gen.slug,
      name: gen.name,
      sourceKind: "generated",
      hub: gen.slug,
      orpha: gen.orpha,
      synonyms: [],
      signed: null,
      dossier,
      schedule,
      studies: [],
      raw: gen,
    };

    const fitted = fitPayloadJson(payload, 4_000);
    expect(fitted.trimmed).toBe(true);
    expect(fitted.bytes).toBeLessThanOrEqual(4_000);
    const parsed = JSON.parse(fitted.payloadJson) as RareDossierPayload;
    expect(parsed.raw).toBeUndefined();
    expect(parsed.rawOmittedReason).toContain("exceeded 4000 byte cap");
    expect(parsed.dossier.facts).toHaveLength(1);
  });

  test("syncRareAll is idempotent, prunes stale rare rows, and NEVER touches other siteContent categories", async () => {
    const { rpc, ctx, tables, calls } = createMockSiteRpc();

    // Seed an unrelated siteContent row from another worker thread's category.
    await handlerOf(site.siteUpsertBatch)(ctx, {
      table: "siteContent",
      rows: [
        { slug: "guides/first-visit", category: "guides", itemCount: 5, sha256: "keep-me", payloadJson: "{}" },
        { slug: "rare/obsolete-meta", category: "rare-meta", itemCount: 1, sha256: "old", payloadJson: "{}" },
      ],
    });
    await handlerOf(site.siteUpsertBatch)(ctx, {
      table: "rareDossiers",
      rows: [
        {
          slug: "obsolete-rare-slug",
          name: "Obsolete",
          sourceKind: "generated",
          hasSignoff: false,
          surveillanceCount: 0,
          searchText: "obsolete",
          sha256: "stale",
          payloadJson: "{}",
        },
      ],
    });

    const sources: RareSources = {
      generated: [makeSampleGenerated()],
      handDossiers: { "tuberous-sclerosis-complex": makeSampleHandDossier() },
      schedules: [],
      signoffs: {},
      studyLines: {},
      studiesJson: {},
      hubEntities: new Map(),
    };
    const dataset = buildRareDataset(sources);

    // First pass: inserts new rows and prunes obsolete rows in rareDossiers + rare-meta ONLY.
    const first = await syncRareAll(rpc, dataset, { workers: 2 });
    expect(first.rareDossiers.inserted).toBe(2);
    expect(first.rareDossiers.pruned).toBe(1);
    expect(first.rareMeta.inserted).toBe(3);
    expect(first.rareMeta.pruned).toBe(1);

    // Verify unrelated `guides` siteContent row was NEVER touched or pruned!
    const allSiteContent = tables.get("siteContent") ?? [];
    expect(allSiteContent.find(r => r.slug === "guides/first-visit")).toBeTruthy();
    expect(allSiteContent.find(r => r.slug === "rare/obsolete-meta")).toBeUndefined();

    // Verify EVERY siteHashes call for siteContent passed category: "rare-meta"!
    const siteContentHashCalls = calls.filter(c => c.op === "siteHashes" && c.args.table === "siteContent");
    expect(siteContentHashCalls.length).toBeGreaterThan(0);
    for (const c of siteContentHashCalls) {
      expect(c.args.category).toBe(RARE_META_CATEGORY);
    }

    // Second pass: strictly idempotent (zero inserts, zero updates, zero prunes).
    const second = await syncRareAll(rpc, dataset, { workers: 2 });
    expect(second.rareDossiers.inserted).toBe(0);
    expect(second.rareDossiers.updated).toBe(0);
    expect(second.rareDossiers.pruned).toBe(0);
    expect(second.rareDossiers.unchanged).toBe(2);
    expect(second.rareMeta.inserted).toBe(0);
    expect(second.rareMeta.updated).toBe(0);
    expect(second.rareMeta.pruned).toBe(0);
    expect(second.rareMeta.unchanged).toBe(3);

    // Status reports fully inSync.
    const status = await getRareStatus(rpc, dataset);
    expect(status.rareDossiers.inSync).toBe(true);
    expect(status.rareMeta.inSync).toBe(true);
  });

  test("syncTable refuses unscoped siteContent sync or non-rare-meta category rows", async () => {
    const { rpc } = createMockSiteRpc();
    await expect(syncTable(rpc, "siteContent", [], {})).rejects.toThrow("Refusing unscoped sync on siteContent");
    await expect(
      syncTable(
        rpc,
        "siteContent",
        [{ slug: "x", category: "guides", itemCount: 1, sha256: "a", payloadJson: "{}" }] as never,
        { category: RARE_META_CATEGORY },
      ),
    ).rejects.toThrow('with category "guides"');
  });

  test("diffRows identifies inserts, updates, unchanged, and prunes", () => {
    const remote = new Map([
      ["a", "h1"],
      ["b", "h2-old"],
      ["c", "h3"],
    ]);
    const diff = diffRows(
      [
        { slug: "a", sha256: "h1" },
        { slug: "b", sha256: "h2-new" },
        { slug: "d", sha256: "h4" },
      ],
      remote,
    );
    expect(diff.unchanged).toBe(1);
    expect(diff.toUpsert.map(r => r.slug)).toEqual(["b", "d"]);
    expect(diff.toPrune).toEqual(["c"]);
  });

  test("real repository rare corpus builds cleanly with zero duplicates and all payloads < 750 KB", async () => {
    const sources = await loadRareSources();
    const dataset = buildRareDataset(sources);

    expect(dataset.stats.generatedFilesCount).toBe(474);
    expect(dataset.stats.handCount).toBe(5);
    expect(dataset.stats.overlappedSlugs).toEqual([
      "neurofibromatosis-type-1",
      "systemic-mastocytosis",
      "von-hippel-lindau-disease",
    ]);
    expect(dataset.stats.generatedOnlyCount).toBe(471);
    expect(dataset.stats.totalDossiers).toBe(476);
    expect(dataset.stats.trimmedDossierSlugs).toEqual([]);
    expect(dataset.stats.maxDossierPayloadBytes).toBeLessThan(MAX_PAYLOAD_BYTES);
    expect(dataset.stats.maxMetaPayloadBytes).toBeLessThan(MAX_PAYLOAD_BYTES);

    // Every hand dossier has its surveillance schedule attached.
    for (const slug of [
      "tuberous-sclerosis-complex",
      "cloves-syndrome",
      "neurofibromatosis-type-1",
      "von-hippel-lindau-disease",
      "systemic-mastocytosis",
    ]) {
      const row = dataset.dossiers.find(d => d.slug === slug);
      expect(row, slug).toBeDefined();
      expect(row?.sourceKind).toBe("hand");
      expect(row?.surveillanceCount).toBeGreaterThan(0);
    }

    // All 474 generated JSON files are represented: 471 as sourceKind="generated", 3 preserved in hand payload.raw.
    const rawCount = dataset.dossiers.filter(d => Boolean((JSON.parse(d.payloadJson) as RareDossierPayload).raw)).length;
    expect(rawCount).toBe(474);
  });
});
