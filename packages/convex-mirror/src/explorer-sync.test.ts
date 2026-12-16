import { describe, expect, test } from "bun:test";
import { byteBatches, deriveConvexUrl, isLoopbackUrl, mapPool, sha256Hex, type RpcClient } from "./client";
import { diffShadow, promoteChangeset, stageChangeset, type EvidenceRow, type LiveHead } from "./evidence";
import {
  buildClaimFacetDoc,
  buildEdgesForEntity,
  buildEntityDoc,
  extractNctId,
  facetToken,
  isSafetyResultRow,
  isZeroCountResultRow,
  normalizePayloadFamily,
} from "./explorer-sync";

describe("client helpers", () => {
  test("detects loopback URLs and derives Convex client URLs cleanly", () => {
    expect(isLoopbackUrl("http://127.0.0.1:3211")).toBe(true);
    expect(isLoopbackUrl("http://localhost:3211")).toBe(true);
    expect(isLoopbackUrl("https://happy-otter-123.convex.site")).toBe(false);

    expect(deriveConvexUrl("http://127.0.0.1:3211/")).toBe("http://127.0.0.1:3210");
    expect(deriveConvexUrl("https://happy-otter-123.convex.site")).toBe("https://happy-otter-123.convex.cloud");
    expect(deriveConvexUrl("http://127.0.0.1:3211", "http://127.0.0.1:3999/")).toBe("http://127.0.0.1:3999");
  });

  test("splits byteBatches by both item limit and UTF-8 byte budget", () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ id: i, text: "x".repeat(40) }));
    const byCount = byteBatches(items, 3, 10_000);
    expect(byCount.map(b => b.length)).toEqual([3, 3, 1]);

    const byBytes = byteBatches(items, 100, 120);
    expect(byBytes.every(b => b.length >= 1 && b.length <= 2)).toBe(true);
    expect(byBytes.flat().length).toBe(7);
  });

  test("mapPool preserves order under bounded concurrency", async () => {
    const out = await mapPool([1, 2, 3, 4, 5], 2, async n => {
      await Bun.sleep(6 - n);
      return n * 10;
    });
    expect(out).toEqual([10, 20, 30, 40, 50]);
  });

  test("sha256Hex matches canonical SHA-256", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("evidence diffShadow", () => {
  test("computes inserts, updates, ordinal moves, unchanged skips, and retirements", () => {
    const live = {
      "paper-result": new Map<string, LiveHead>([
        ["100/a", { key: "100/a", rev: "rev-a", group: "100", ordinal: 0 }],
        ["100/b", { key: "100/b", rev: "rev-b1", group: "100", ordinal: 1 }],
        ["100/c", { key: "100/c", rev: "rev-c", group: "100", ordinal: 2 }],
        ["100/old", { key: "100/old", rev: "rev-old", group: "100", ordinal: 3 }],
      ]),
    };
    const desired: EvidenceRow[] = [
      { kind: "paper-result", key: "100/a", op: "put", group: "100", ordinal: 0, rev: "rev-a", json: "{}" },
      { kind: "paper-result", key: "100/b", op: "put", group: "100", ordinal: 1, rev: "rev-b2", json: "{}" },
      { kind: "paper-result", key: "100/c", op: "put", group: "100", ordinal: 5, rev: "rev-c", json: "{}" },
      { kind: "paper-result", key: "100/new", op: "put", group: "100", ordinal: 6, rev: "rev-new", json: "{}" },
    ];
    const { dirty, counts } = diffShadow(["paper-result"], live, desired);
    expect(counts["paper-result"]).toEqual({ dump: 4, live: 4, put: 3, retire: 1, unchanged: 1 });
    expect(dirty.map(r => [r.op, r.key, r.expectedHeadRev])).toEqual([
      ["put", "100/b", "rev-b1"],
      ["put", "100/c", "rev-c"],
      ["put", "100/new", null],
      ["retire", "100/old", "rev-old"],
    ]);
  });

  test("rejects duplicate keys in desired rows", () => {
    const row: EvidenceRow = { kind: "slice", key: "melanoma-io", op: "put", ordinal: 0, rev: "r1", json: "{}" };
    expect(() => diffShadow(["slice"], { slice: new Map() }, [row, row])).toThrow(/Duplicate evidence key/);
  });

  test("stageChangeset strips rev, seals with { changeset, rows }, and promoteChangeset passes { changeset, chunk }", async () => {
    const calls: Array<{ op: string; args: Record<string, unknown> }> = [];
    const rev = sha256Hex("{}");
    const client: RpcClient = async <T,>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
      calls.push({ op, args });
      if (op === "open") return { created: true, state: "open" } as T;
      if (op === "stage") {
        const rows = args.rows as Array<Record<string, unknown>>;
        expect(rows.every(r => !("rev" in r))).toBe(true);
        return { ok: true, inserted: rows.length, existing: 0, bodies: rows.length, reported: 0, checkMs: 1, cpuMs: 2, revs: rows.map(() => rev) } as T;
      }
      if (op === "seal") return { state: "sealed" } as T;
      if (op === "promote") return { ok: true, done: true, seq: 1, written: 1, ms: 5 } as T;
      throw new Error(`Unexpected op ${op}`);
    };
    const row: EvidenceRow = { kind: "slice", key: "melanoma-io", op: "put", ordinal: 0, rev, json: "{}", expectedHeadRev: null };
    const staged = await stageChangeset(client, "cs-test-1", [row], "abc1234");
    expect(staged.state).toBe("sealed");
    expect(calls.find(c => c.op === "seal")?.args).toEqual({ changeset: "cs-test-1", rows: 1 });

    const promoted = await promoteChangeset(client, "cs-test-1", 500);
    expect(promoted.seq).toBe(1);
    expect(calls.find(c => c.op === "promote")?.args).toEqual({ changeset: "cs-test-1", chunk: 500 });
  });
});

describe("explorer catalog builders", () => {
  test("extracts Trial.nct, strips embedded reportedResults, and includes aka aliases in searchText", () => {
    const trial = {
      id: "brf113928",
      kind: "trial",
      name: "BRF113928",
      aka: ["Dabrafenib-Trametinib NSCLC"],
      nct: "nct01336634",
      phase: "2",
      tldr: "BRAF V600E NSCLC trial",
      tags: ["nsclc"],
      reportedResults: [{ id: "huge", source: { text: "should be stripped" } }],
    };
    expect(extractNctId(trial)).toBe("NCT01336634");
    const doc = buildEntityDoc(trial, { hasFullText: true, resultCount: 54, conflictCount: 0, edgeCount: 12 });
    expect(doc.nctId).toBe("NCT01336634");
    expect(doc.searchText).toContain("NCT01336634");
    expect(doc.searchText).toContain("Dabrafenib-Trametinib NSCLC");
    expect(JSON.parse(doc.payload).reportedResults).toBeUndefined();

    // Deterministic sha256 across calls
    const doc2 = buildEntityDoc(trial, { hasFullText: true, resultCount: 54, conflictCount: 0, edgeCount: 12 });
    expect(doc.sha256).toBe(doc2.sha256);
  });

  test("deduplicates, sorts, and caps outgoing and incoming edges", () => {
    const lookup = (id: string) =>
      ({
        melanoma: { id: "melanoma", kind: "cancer", name: "Melanoma", tldr: "Skin cancer" },
        nivo: { id: "nivo", kind: "drug", name: "Nivolumab", tldr: "PD-1 inhibitor" },
      })[id];
    const { capped, totalCount } = buildEdgesForEntity(
      "trial-1",
      [
        ["trial-1", "self"],
        ["nivo", "drugs"],
        ["nivo", "drugs"],
        ["melanoma", "cancers"],
      ],
      [
        { id: "nivo", kind: "drug", name: "Nivolumab" },
        { id: "nivo", kind: "drug", name: "Nivolumab" },
      ],
      lookup,
      2,
    );
    expect(totalCount).toBe(3);
    expect(capped).toHaveLength(2);
    expect(capped[0].toKind).toBe("cancer");
    expect(capped[1].toKind).toBe("drug");
  });

  test("normalizes ADC payload families and extracts multi-dimensional claim facets", () => {
    expect(normalizePayloadFamily("DXd (exatecan derivative, TOP1 inhibitor), DAR ~8")).toEqual({
      id: "dxd",
      label: "DXd (TOP1 inhibitor)",
    });
    expect(normalizePayloadFamily("SN-38 (topoisomerase-I inhibitor), DAR ~7.6")).toEqual({
      id: "sn-38",
      label: "SN-38 (TOP1 inhibitor)",
    });
    expect(normalizePayloadFamily("MMAE (tubulin inhibitor), DAR ~3.5")?.id).toBe("mmae");

    const claim = {
      id: "no-reported-rct-adjuvant-adc-in-residual-tnbc",
      statement: "No randomized trial has reported an ADC after surgery for residual TNBC.",
      kind: "absence",
      situation: {
        cancer: "breast-cancer",
        receptorStatus: ["triple-negative"],
        clinicalStage: ["II", "III"],
        phase: ["post-neoadjuvant"],
        pathologicResponse: ["rcb-i", "rcb-ii"],
      },
      intervention: ["sacituzumab-govitecan"],
      comparator: ["trastuzumab-deruxtecan"],
      outcome: { endpoint: "invasive-disease-free-survival" },
    };
    const doc = buildClaimFacetDoc("breast-tnbc", claim.id, "rev123", claim, {
      drugInfo: id =>
        ({
          "sacituzumab-govitecan": {
            name: "Sacituzumab govitecan",
            targets: ["trop2"],
            payload: "SN-38 (topoisomerase-I inhibitor), DAR ~7.6",
          },
          "trastuzumab-deruxtecan": {
            name: "Trastuzumab deruxtecan",
            targets: ["her2"],
            payload: "DXd (exatecan derivative, TOP1 inhibitor), DAR ~8",
          },
        })[id],
      entityName: id => ({ "breast-cancer": "Breast cancer", trop2: "TROP2", her2: "HER2" })[id],
    });

    expect(doc.cancer).toBe("breast-cancer");
    expect(doc.subtypes).toEqual(["triple-negative"]);
    expect(doc.settings).toEqual(["adjuvant", "post-neoadjuvant"]);
    expect(doc.stages).toEqual(["II", "III"]);
    expect(doc.rcb).toEqual(["rcb-any", "rcb-i", "rcb-ii"]);
    expect(doc.drugs).toEqual(["sacituzumab-govitecan", "trastuzumab-deruxtecan"]);
    expect(doc.targets).toEqual(["her2", "trop2"]);
    expect(doc.payloads).toEqual(["dxd", "sn-38"]);
    expect(doc.endpoint).toBe("invasive-disease-free-survival");
    expect(doc.searchText).toContain(facetToken("subtype", "triple-negative"));
    expect(doc.searchText).toContain(facetToken("setting", "post-neoadjuvant"));
    expect(doc.searchText).toContain(facetToken("rcb", "rcb-ii"));
    expect(doc.searchText).toContain(facetToken("payload", "dxd"));
    expect(doc.searchText).toContain(facetToken("target", "trop2"));
  });

  test("terminates facet tokens so II/III and rcb-ii/rcb-iii never prefix-collide", () => {
    const s2 = facetToken("stage", "II");
    const s3 = facetToken("stage", "III");
    expect(s2).toBe("fxstageiix");
    expect(s3).toBe("fxstageiiix");
    expect(s3.startsWith(s2)).toBe(false);

    const r2 = facetToken("rcb", "rcb-ii");
    const r3 = facetToken("rcb", "rcb-iii");
    expect(r2).toBe("fxrcbrcbiix");
    expect(r3).toBe("fxrcbrcbiiix");
    expect(r3.startsWith(r2)).toBe(false);
  });

  test("preserves >6 evidence entries, quote-only evidence, premise conflicts, extrapolation, and safety signal", () => {
    const evidence = [
      ...Array.from({ length: 7 }, (_, i) => ({
        result: `res-${i}`,
        direction: i === 6 ? "disputes" : "supports",
        inference: "observational",
        applicability: i === 0 ? { cancer: "Melanoma, not breast cancer." } : undefined,
      })),
      {
        quote: {
          label: "KEYNOTE-522 abstract",
          url: "https://pubmed.ncbi.nlm.nih.gov/32101663/",
          checkedOn: "2026-12-12",
          text: "Pathological complete response was assessed at surgery.",
        },
        direction: "supports",
        inference: "randomized-comparison",
      },
    ];
    const doc = buildClaimFacetDoc(
      "tnbc-residual",
      "multi-ev-claim",
      "rev-multi",
      {
        id: "multi-ev-claim",
        statement: "Real-world immune toxicity across 7 results plus 1 verbatim abstract quote.",
        kind: "translation",
        situation: { cancer: "breast-cancer", pathologicResponse: ["rcb-ii"] },
        evidence,
        premises: ["olaparib-with-radiotherapy-skin"],
      },
      {
        drugInfo: () => undefined,
        entityName: () => "Breast cancer",
        evidenceMeta: rid => ({
          key: `999/${rid}`,
          rev: `r-${rid}`,
          pmid: "999",
          paperYear: 2025,
          hasConflict: false,
          isZeroCount: rid === "res-0",
          isSafetyResult: true,
        }),
        premiseSummary: () => ({
          id: "olaparib-with-radiotherapy-skin",
          sliceId: "tnbc-residual",
          kind: "safety",
          statement: "RadioPARP acute dermatitis.",
          evidenceCount: 2,
          searchesCount: 0,
          openDefeatersCount: 0,
          hasConflict: true,
          applicabilityNotes: ["Clinical stage: Not restricted."],
        }),
        decisionsForClaim: () => [{ sliceId: "tnbc-residual", id: "dec-1", title: "TNBC decision" }],
      },
    );

    const refs = JSON.parse(doc.evidenceRefsJson ?? "[]");
    expect(refs).toHaveLength(8);
    expect(refs[6].direction).toBe("disputes");
    expect(refs[7].quoteLabel).toBe("KEYNOTE-522 abstract");
    expect(refs[7].quoteText).toContain("Pathological complete response");
    expect(doc.isZeroCount).toBe(false);
    expect(doc.signal).toBe("safety");
    expect(doc.premiseHasConflict).toBe(true);
    expect(doc.isExtrapolated).toBe(true);
    expect(doc.extrapolatedFrom).toBe("Melanoma, not breast cancer.");
    expect(doc.rcbDirect).toBe(true);
    expect(doc.inDecision).toBe(true);
    expect(doc.priorityScore).toBeGreaterThan(10000);
    expect(doc.paperYearSort).toBe(2025);
  });

  test("classifies toxicity discontinuation as safety, propagates result-level defeaters, and flags extrapolated translations", () => {
    const toxStop = buildClaimFacetDoc(
      "tnbc-residual",
      "tox-stop",
      "rev-tox",
      {
        id: "tox-stop",
        statement: "In BREASTIMMUNE, 38% stopped treatment because of adverse events versus 14%.",
        kind: "safety",
        situation: { cancer: "breast-cancer" },
        outcome: { endpoint: "treatment-discontinuation" },
        evidence: [{ result: "res-tox-stop", direction: "supports" }],
      },
      {
        drugInfo: () => undefined,
        entityName: () => "Breast cancer",
        evidenceMeta: () => ({
          key: "123/res-tox-stop",
          rev: "r-tox",
          pmid: "123",
          paperYear: 2025,
          hasConflict: false,
          isZeroCount: false,
        }),
        defeatersForClaim: (_cid, resultIds) =>
          resultIds.includes("res-tox-stop")
            ? [{ id: "res-level-def", kind: "undermining", status: "open", statement: "Result-level warning." }]
            : [],
      },
    );
    expect(toxStop.signal).toBe("safety");
    expect(toxStop.openDefeatersCount).toBe(1);
    expect(JSON.parse(toxStop.defeatersJson ?? "[]")[0].id).toBe("res-level-def");

    const consentStop = buildClaimFacetDoc(
      "tnbc-residual",
      "consent-stop",
      "rev-con",
      {
        id: "consent-stop",
        statement: "In CBCSG010, 25 of 610 women withdrew consent before starting chemotherapy.",
        kind: "rate",
        situation: { cancer: "breast-cancer" },
        outcome: { endpoint: "treatment-received" },
      },
      { drugInfo: () => undefined, entityName: () => "Breast cancer" },
    );
    expect(consentStop.signal).toBe("conduct");

    const extTranslation = buildClaimFacetDoc(
      "tnbc-residual",
      "olaparib-effect-carries-over-after-io",
      "rev-ext",
      {
        id: "olaparib-effect-carries-over-after-io",
        statement: "For pathogenic germline BRCA residual disease after neoadjuvant pembrolizumab, olaparib's benefit is extrapolated from OlympiA.",
        kind: "translation",
        situation: { cancer: "breast-cancer" },
        assumption: "OlympiA's relative effect holds after neoadjuvant pembrolizumab.",
      },
      { drugInfo: () => undefined, entityName: () => "Breast cancer" },
    );
    expect(extTranslation.isExtrapolated).toBe(true);
  });

  test("detects double-zero reported-percentage rows and separates histologic grade from CTCAE safety", () => {
    expect(
      isZeroCountResultRow({
        kind: "reported-percentage",
        groups: [
          { group: "arm A", percent: 0, numerator: 0 },
          { group: "arm B", percent: 0, numerator: 0 },
        ],
      }),
    ).toBe(true);
    expect(
      isZeroCountResultRow({
        kind: "reported-percentage",
        groups: [
          { group: "arm A", percent: 0 },
          { group: "arm B", percent: 0.9 },
        ],
      }),
    ).toBe(false);
    expect(
      isSafetyResultRow({
        kind: "observed-proportion",
        endpoint: "Pathological complete response in grade 3 tumours",
        endpointType: "efficacy",
      }),
    ).toBe(false);
    expect(
      isSafetyResultRow({
        kind: "reported-percentage",
        endpoint: "Grade 3 febrile neutropenia",
        endpointType: "safety",
      }),
    ).toBe(true);
  });
});
