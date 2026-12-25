import { describe, expect, test } from "bun:test";
import schema from "../convex/schema.js";
import { candidateWindow } from "../convex/lib/facets.js";
import { searchClaims, searchEntities, searchEvidence, upsertClaims, upsertEvidenceIndex } from "../convex/explorer.js";
import { byteBatches, deriveConvexUrl, isLoopbackUrl, mapPool, sha256Hex, type RpcClient } from "./client";
import { diffShadow, promoteChangeset, stageChangeset, type EvidenceRow, type LiveHead } from "./evidence";
import { restoreOrder } from "./edition-cutover";
import {
  buildClaimFacetDoc,
  buildSliceEvidenceBody,
  commonClaimWords,
  buildTransferabilityIndex,
  classifySourceConflict,
  designWarning,
  buildEdgesForEntity,
  buildEntityDoc,
  extractNctId,
  facetToken,
  isSafetyResultRow,
  isZeroCountResultRow,
  normalizePayloadFamily,
  paperPmid,
  resolveSyncEvidenceMode,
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
      if (op === "tip") return { seq: 7, published: 7, inFlight: null } as T;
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
    const staged = await stageChangeset(client, "cs-test-1", [row], "abc1234", undefined, 7);
    expect(staged.state).toBe("sealed");
    expect(calls.find(c => c.op === "seal")?.args).toEqual({ changeset: "cs-test-1", rows: 1 });
    // The changeset is opened bound to the sequence the plan was read at.
    expect(calls.find(c => c.op === "open")?.args).toMatchObject({ key: "cs-test-1", expectedSeq: 7 });

    const promoted = await promoteChangeset(client, "cs-test-1", 500);
    expect(promoted.seq).toBe(1);
    expect(calls.find(c => c.op === "promote")?.args).toEqual({ changeset: "cs-test-1", chunk: 500 });
  });
});

describe("explorer catalog builders", () => {
  test("keys a paper by pubmedIndex.pmid when it has no top-level pmid (Hodi 2010, PMID 20525992)", () => {
    expect(paperPmid({ pmid: "111", pubmedIndex: { pmid: "222" } })).toBe("111");
    expect(paperPmid({ pubmedIndex: { pmid: "20525992" } })).toBe("20525992");
    expect(paperPmid({ pmid: 20525992 })).toBe("20525992");
    expect(paperPmid({ pmid: "  ", pubmedIndex: null })).toBeUndefined();
    expect(paperPmid({})).toBeUndefined();
    const hodi = {
      id: "paper-hodi-ipilimumab-melanoma-nejm-2010",
      kind: "paper",
      name: "Hodi 2010",
      tldr: "Ipilimumab extends survival in metastatic melanoma",
      pubmedIndex: { pmid: "20525992", doi: "10.1056/nejmoa1003466" },
    };
    const doc = buildEntityDoc(hodi, { hasFullText: false, resultCount: 5, conflictCount: 0, edgeCount: 0 });
    expect(doc.pmid).toBe("20525992");
    expect(doc.resultCount).toBe(5);
    // Only papers carry a PMID; a trial with a stray pubmedIndex block must not.
    expect(buildEntityDoc({ ...hodi, kind: "trial" }, { hasFullText: false, resultCount: 0, conflictCount: 0, edgeCount: 0 }).pmid).toBeUndefined();
  });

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
    expect(doc.settings).toEqual(["post-neoadjuvant"]);
    expect(doc.searchText).toContain(facetToken("setting", "adjuvant"));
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

describe("Explorer claim facets and read model", () => {
  const drugs = new Map<string, string[]>([
    ["durvalumab", ["pdl1"]], ["nivolumab", ["pd1"]], ["ipilimumab", ["ctla4"]],
    ["erdafitinib", ["fgfr2"]], ["carboplatin", []], ["cisplatin", []],
    ["cabozantinib", []], ["vandetanib", []],
  ]);
  const lookups = {
    entityName: (id: string) => id,
    drugInfo: (id: string) => {
      const targets = drugs.get(id);
      return targets && { name: id, targets: [...targets] };
    },
    evidenceMeta: (id: string) => ({
      key: "paper/" + id, rev: id, pmid: "paper", isZeroCount: false,
      hasConflict: id !== "clean", ...(id !== "clean" ? classifySourceConflict(id) : {}),
    }),
  };
  const build = (claim: Record<string, unknown>, slice = "sample") =>
    buildClaimFacetDoc(slice, "claim", "rev", claim, lookups);

  test("PACIFIC-5 indexes qualified and alternate object drug forms without leaking slugs", () => {
    const doc = build({
      intervention: [{ kind: "drug", id: "durvalumab", qualifier: "consolidation-after-chemoradiotherapy" }],
      comparator: [{ kind: "strategy", id: "focus4-registration" }, "consolidation-after-chemoradiotherapy"],
    }, "nsclc-stage3");
    expect(doc.drugs).toEqual(["durvalumab"]);
    expect(doc.interventionDrugs).toEqual(["durvalumab"]);
    expect(doc.comparatorDrugs).toEqual([]);
    expect(doc.strategies).toEqual([]);
    expect(doc.targets).toEqual(["pdl1"]);
    expect(doc.searchText).toContain(facetToken("drug", "durvalumab"));
    const alt = build({
      intervention: { drug: "durvalumab", strategy: "consolidation-after-chemoradiotherapy" },
      comparator: [{ kind: "procedure", id: "lung-resection" }, { kind: "drug", id: "cisplatin" }],
    });
    expect(alt.drugs).toEqual(["durvalumab", "cisplatin"]);
    expect(alt.strategies).toEqual(["Lung resection"]);
    expect(build({ intervention: { kind: "strategy", id: "physician-choice-cabozantinib-or-vandetanib" } }).drugs)
      .toEqual(["cabozantinib", "vandetanib"]);
  });

  test("CheckMate 227 preserves arm order, shared drugs and comparator search", () => {
    const doc = build({
      intervention: ["nivolumab", "ipilimumab", "nivolumab"],
      comparator: ["carboplatin", "cisplatin", "nivolumab"],
    });
    expect(doc.interventionDrugs).toEqual(["nivolumab", "ipilimumab"]);
    expect(doc.comparatorDrugs).toEqual(["carboplatin", "cisplatin", "nivolumab"]);
    expect(doc.drugs).toEqual(["nivolumab", "ipilimumab", "carboplatin", "cisplatin"]);
    expect(doc.searchText).toContain(facetToken("drug", "carboplatin"));
  });

  test("normalizes stages without turning risk, prior treatment or metastatic recurrence into a stage", () => {
    const doc = build({ situation: {
      clinicalStage: ["II"], lungStage: ["ii", "IIIA"], stage: "stage-ib", rectalStageIIIPreop: ["none"],
    } });
    expect(doc.stages).toEqual(["IB", "II", "IIIA"]);
    expect(doc.searchText).toContain(facetToken("stage", "IIIA"));
    expect(build({ situation: { accStage: ["i-ii"], tclSkinStage: "ivb", ksStage: "t1" } }).stages)
      .toEqual(["I-II", "IVB", "T1"]);
    expect(build({ situation: { cervicalFigo2008: "iiib", cervicalFigo2014: ["other", "iii-iva"] } }).stages)
      .toEqual(["FIGO 2008 IIIB", "FIGO 2014 III-IVA"]);
    expect(build({ situation: { phase: "metastatic-first-line" } }).stages).toEqual([]);
    expect(build({ situation: { cancer: "limited-stage-sclc" } }).stages).toEqual(["limited"]);
  });

  test("uses specific settings once, keeps broad search tokens and falls back to slice context", () => {
    const doc = build({ situation: { phase: ["metastatic-first-line"], resectability: "metastatic" } });
    expect(doc.settings).toEqual(["metastatic-first-line"]);
    for (const value of ["metastatic", "first-line", "metastatic-first-line"]) {
      expect(doc.searchText).toContain(facetToken("setting", value));
    }
    expect(build({ situation: { gbmSetting: "initial" } }).settings).toEqual(["initial"]);
    expect(build({ situation: { hccSetting: ["unresectable-first-line", "other"] } }).settings)
      .toEqual(["unresectable-first-line"]);
    for (const [slice, setting] of Object.entries({
      "metastatic-nsclc": "metastatic", "colon-adjuvant": "adjuvant", "rectal-neoadjuvant": "neoadjuvant",
      "pancreatic-first": "first-line", "nsclc-resected": "resected", "tnbc-residual": "post-neoadjuvant",
    })) expect(build({}, slice).settings).toEqual([setting]);
    expect(build({ situation: { cancer: "early-detection" } }, "colon-adjuvant").settings).toEqual([]);
    expect(build({ situation: { prostateDiseaseState: "nmcrpc" } }, "metastatic-prostate").settings)
      .toEqual(["non-metastatic"]);
  });

  test("erdafitinib uses indication-specific FGFR targets, with gene boundaries", () => {
    const drug = { intervention: ["erdafitinib"] };
    expect(build({ ...drug, statement: "A susceptible FGFR3 alteration." }).targets).toEqual(["fgfr3"]);
    expect(build({ ...drug, situation: { biomarker: ["fgfr3-fusion"] } }).targets).toEqual(["fgfr3"]);
    expect(build({ ...drug, statement: "FGFR2 or FGFR3" }).targets).toEqual(["fgfr2", "fgfr3"]);
    expect(build({ ...drug, statement: "FGFR30" }).targets).toEqual(["fgfr2"]);
  });

  test("gallbladder polyp keeps distinct excerpts under one recommendation and leaves the original untouched", () => {
    const quote = { label: "Foley et al., recommendation 8", url: "https://example.org", text: "First passage." };
    const evidence = ["First passage.", "Second passage.", "Third passage."].map(text => ({
      quote: { ...quote, text }, inference: "guideline", direction: "supports",
    }));
    const doc = build({ situation: { cancer: "gallbladder", polypGrowth: ["gone"] }, evidence }, "gallbladder-polyp");
    expect(doc.cancer).toBe("gallbladder-polyp");
    expect(build({ situation: { cancer: "gallbladder" } }, "incidental-gallbladder").cancer).toBe("gallbladder");
    const refs = JSON.parse(doc.evidenceRefsJson!);
    expect(refs).toHaveLength(1);
    expect(refs[0].quoteText).toBe("First passage.\n\nSecond passage.\n\nThird passage.");
    expect(evidence[0].quote.text).toBe("First passage.");
  });

  test("deduplicates repeated results, quotes and applicability without losing disagreements or cancer semantics", () => {
    const result = { result: "clean", direction: "supports", applicability: { phase: "Same", cancer: "Same", age: "Age" } };
    const quote = { quote: { label: "Source", text: "Words." } };
    const doc = build({ evidence: [result, result, { ...result, direction: "disputes" }, quote, quote,
      { quote: { ...quote.quote, text: "Different." } }] });
    const refs = JSON.parse(doc.evidenceRefsJson!);
    expect(refs).toHaveLength(4);
    expect(refs[0].applicability).toEqual({ cancer: "Same", age: "Age" });
    expect(refs[1].direction).toBe("disputes");
    expect(doc.extrapolatedFrom).toBe("Same");
    expect(doc.conflictKind).toBeUndefined();
  });

  test("separates pure design-only notes from bundled or undermining open objections (Audit 07 S4)", () => {
    const pureDesign = { kind: "undercutting", status: "open", id: "rate-no-control", statement: "There was no control group." };
    const pureSingleArm = { kind: "uncontrolled", status: "open", id: "typed", statement: "Single-arm study with no control group." };
    const bundled = { kind: "undercutting", status: "open", id: "bundled-no-control", statement: "There was no control group. Follow-up varied." };
    const doc = buildClaimFacetDoc("sample", "id", "r", { evidence: [{ result: "clean", inference: "single-arm" }] }, {
      ...lookups,
      defeatersForClaim: () => [
        pureDesign,
        pureSingleArm,
        { ...pureDesign, id: "closed", status: "resolved" },
        bundled,
        { ...pureDesign, id: "tox-no-control", statement: "Counting interruptions overstates the risk." },
        { ...pureDesign, id: "bias", kind: "undermining", statement: "Outcome ascertainment differs." },
      ],
    });
    expect(doc.isSingleArmDesign).toBe(true);
    expect(doc.openDefeatersCount).toBe(5);
    expect(doc.substantiveOpenDefeatersCount).toBe(3);
    expect(JSON.parse(doc.defeatersJson!)).toHaveLength(6);
    expect(build({ evidence: [{ inference: "single-arm" }] }).isSingleArmDesign).toBe(true);
    expect(build({ evidence: [{ inference: "single-arm" }, { inference: "randomized-comparison" }] }).isSingleArmDesign).toBe(false);

    // Audit 07 S4 concrete examples (verbatim corpus statements) must never be demoted to design-only.
    expect(designWarning({
      kind: "undercutting",
      status: "open",
      statement: "No concurrent control arm in this single-arm or safety run-in study. Small, open-label, non-randomised safety run-in without a control arm or stated median follow-up; the subsequent randomised phase 3 CHRONOS-4 trial missed its primary progression-free survival endpoint with higher serious and fatal toxicity, and copanlisib was later withdrawn.",
    })).toBe(false);
    expect(designWarning({
      kind: "undercutting",
      status: "open",
      statement: "There was no control group for the MIBG study. Investigators attributed a fatal case of acute myeloid leukaemia and a fatal case of myelodysplastic syndrome to late radiation toxicity.",
    })).toBe(false);
    expect(designWarning({
      kind: "undermining",
      status: "open",
      statement: "There was no concurrent control arm in UNITY-NHL. The intent-to-treat population pooled marginal zone, follicular, and small lymphocytic lymphoma, and United States accelerated approvals of umbralisib were later withdrawn over safety concerns.",
    })).toBe(false);
    expect(designWarning({
      kind: "undermining",
      status: "open",
      statement: "Single-arm study with no control group.",
    })).toBe(false);
    expect(designWarning({
      kind: "undercutting",
      status: "resolved",
      statement: "Single-arm study with no control group.",
    })).toBe(false);

    // Pure single-arm / no-control-group statements remain classified as design-only.
    expect(designWarning({ kind: "undercutting", status: "open", statement: "Single-arm study with no control group." })).toBe(true);
    expect(designWarning({ kind: "undercutting", status: "open", statement: "There was no concurrent control group." })).toBe(true);
    expect(designWarning({ kind: "undercutting", status: "open", statement: "This estimate has no control group." })).toBe(true);
  });

  test("distinguishes conflict kinds and rolls up the estimate conflict even when it is secondary", () => {
    for (const [kind, note] of Object.entries({
      estimate: "The combination arm median differs between the prose and Table 2.",
      "p-value": "The published abstract gives a different p-value with the same hazard ratio and interval.",
      definition: "The event type is uncertain.",
      "analysis-set": "The abstract and Results use different subgroup denominators.",
      rounding: "The abstract gives one decimal place and the full text rounds to whole percentages.",
      other: "The explanation is unclear.",
    })) expect(classifySourceConflict(note)).toEqual({ conflictKind: kind, conflictAffectsEstimate: kind === "estimate" });
    expect(classifySourceConflict("The table gives a different adjusted estimate, interval and P value."))
      .toEqual({ conflictKind: "estimate", conflictAffectsEstimate: true });
    const doc = build({ evidence: [{ result: "Different P value" }, { result: "Different estimate" }] });
    expect(doc).toMatchObject({ hasConflict: true, conflictKind: "estimate", conflictAffectsEstimate: true });
    expect(JSON.parse(doc.evidenceRefsJson!).map((r: { conflictKind: string }) => r.conflictKind)).toEqual(["p-value", "estimate"]);
  });

  test("schema and mutation validators agree and accept pre-upgrade rows", () => {
    const tables = JSON.parse(schema.export()).tables;
    for (const [name, mutation] of [["explorerClaims", upsertClaims], ["explorerEvidenceIndex", upsertEvidenceIndex]] as const) {
      const fields = tables.find((t: { tableName: string }) => t.tableName === name).documentType.value;
      expect(JSON.parse(mutation.exportArgs()).value.entries.fieldType.value.value).toEqual(fields);
      const added = ["conflictKind", "conflictAffectsEstimate"];
      if (name === "explorerClaims") added.push("interventionDrugs", "comparatorDrugs", "settingAliases",
        "isSingleArmDesign", "substantiveOpenDefeatersCount", "hasTypedAssumptions", "assumptionsJson", "compositionsJson");
      for (const field of added) expect(fields[field].optional).toBe(true);
    }
  });

  const from = (row: object) => ({
    db: { query: (table: string) => ({ withIndex: () => ({ unique: () => table === "explorerClaims" ? row : null }) }) },
  });

  test("serializes and hydrates the contested capecitabine bridge and its worked composition", async () => {
    const transferability = await buildTransferabilityIndex();
    const { argumentGraph } = await import("../../../src/data/reasoning/index");
    const g = argumentGraph();
    const id = "capecitabine-effect-carries-over-after-io";
    const doc = buildClaimFacetDoc("tnbc-residual", id, "rev", g.claims.get(id)!, { ...lookups, transferability });
    expect(doc).toMatchObject({
      hasTypedAssumptions: true, isExtrapolated: true, extrapolatedFrom: "Bridges neoadjuvantImmunotherapy, endpoint",
    });
    const assumptions = JSON.parse(doc.assumptionsJson!);
    expect(assumptions).toHaveLength(2);
    expect(assumptions[0]).toMatchObject({
      ...g.claims.get(id)!.assumptions![0], status: "contested", parameter: null, warrant: [],
      untestedPer: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
    });
    expect(assumptions[0].sourceSummary).toContain("Neoadjuvant immunotherapy — Not given");
    expect(assumptions[0].targetSummary).toContain("Neoadjuvant immunotherapy — Given");
    expect(assumptions[1].status).toBe("unchallenged");
    const compositions = JSON.parse(doc.compositionsJson!);
    expect(compositions).toHaveLength(1);
    expect(compositions[0]).toMatchObject({
      inputId: "capecitabine-rcb2-efs-36m-composed", endpoint: "event-free-survival", timeOrigin: "randomization",
      landmarkValue: 36, landmarkUnit: "months", baselineClaimId: "residual-after-io-prognosis",
      baselineGroup: "Pembrolizumab plus chemotherapy", baselinePercent: 75.7, centralPercent: 85.1, standing: "contested",
      scenarios: [
        { kind: "central", valuePercent: 85.1 },
        { kind: "assumption-fails", valuePercent: 75.7, assumption: { claim: id, assumption: "ratio-holds-after-io" } },
        { kind: "ci-lower", valuePercent: 89.7 },
        { kind: "ci-upper", valuePercent: 78.5 },
      ],
    });
    expect(transferability.compositions.get(compositions[0].baselineClaimId)).toContainEqual(compositions[0]);
    const holder = "capecitabine-ratio-carried-to-rcb2-event-free-survival";
    expect(transferability.compositions.get(holder)).toEqual(compositions);
    expect(g.claims.has(holder)).toBe(true);
    expect(g.inputs.some(i => i.id === compositions[0].inputId)).toBe(true);
    const page = await searchClaims._handler(from(doc), { claimKey: doc.claimKey });
    expect(page.items[0]).toMatchObject({ hasTypedAssumptions: true, assumptions, compositions });
  }, 120_000);

  test("searchClaims matches broad settings and comparator drugs, hydrates both generations of rows", async () => {
    const doc = build({
      intervention: ["nivolumab"], comparator: ["carboplatin"], situation: { phase: "metastatic-first-line" },
      evidence: [{ result: "different p-value" }],
    });
    const page = await searchClaims._handler(from(doc), { claimKey: doc.claimKey, setting: "first-line", drug: "carboplatin" });
    expect(page.items[0]).toMatchObject({
      interventionDrugs: ["nivolumab"], comparatorDrugs: ["carboplatin"], settings: ["metastatic-first-line"],
      isSingleArmDesign: false, substantiveOpenDefeatersCount: 0, conflictKind: "p-value", conflictAffectsEstimate: false,
    });
    expect(page.items[0].evidenceItems[0].conflictKind).toBe("p-value");
    const legacy = { ...doc, settings: ["metastatic"] };
    delete legacy.settingAliases;
    delete legacy.interventionDrugs;
    const old = await searchClaims._handler(from(legacy), { claimKey: doc.claimKey, setting: "metastatic" });
    expect(old.items[0].interventionDrugs).toBeUndefined();
    expect(old.items[0].drugs).toEqual(doc.drugs);
    expect(old.items[0]).toMatchObject({ hasTypedAssumptions: false, assumptions: [], compositions: [] });
    const malformed = await searchClaims._handler(from({ ...doc, assumptionsJson: "{", compositionsJson: "null" }), { claimKey: doc.claimKey });
    expect(malformed.items[0]).toMatchObject({ assumptions: [], compositions: [] });
  });

  test("searchClaims verifies common-word hints and preserves native order below the cap", async () => {
    const words = commonClaimWords([
      ...Array(1023).fill({ searchText: "Trial trial rare rare fxstageiix" }),
      { searchText: "TRIAL fxstageiix" },
    ]);
    expect(words).toEqual(["trial"]);
    const doc = { ...build({}), searchText: "trial" };
    const efficacy = { ...doc, claimKey: "a", signal: "efficacy" };
    const safety = { ...doc, claimKey: "b", signal: "safety" };
    let rows = [safety, efficacy];
    const searches: string[] = [];
    const db = {
      query: (table: string) => ({
        withIndex: () => ({
          unique: () => table === "explorerStats" ? { claimCheckpointsJson: JSON.stringify({ commonWords: words }) } : null,
        }),
        withSearchIndex: (_name: string, apply: (builder: unknown) => void) => {
          const filters: Record<string, string> = {};
          const builder = {
            search: () => builder,
            eq: (key: string, value: string) => { filters[key] = value; return builder; },
          };
          apply(builder);
          searches.push([filters.signal, filters.claimKind].filter(Boolean).join("/") || "global");
          return { take: (n: number) => rows.filter(row =>
            (!filters.signal || row.signal === filters.signal) &&
            (!filters.claimKind || row.claimKind === filters.claimKind)).slice(0, n) };
        },
      }),
    };
    const short = await searchClaims._handler({ db }, { q: "trial" });
    expect(short.items.map((item: { key: string }) => item.key)).toEqual(["b", "a"]);
    expect(searches).toEqual(["efficacy", "safety", "conduct", "global"]);

    searches.length = 0;
    rows = [safety, ...Array.from({ length: 1025 }, (_, i) => ({
      ...efficacy, claimKey: String(i), claimKind: i < 2 ? "rate" : "effect",
    }))];
    const split = await searchClaims._handler({ db }, { q: "trial", limit: 1 });
    expect(split).toMatchObject({ totalMatched: 1026, truncated: false, items: [{ key: "0" }] });
    expect(searches).not.toContain("global");
    expect(searches).toContain("efficacy/effect");

    searches.length = 0;
    rows[2].claimKind = "effect";
    const clipped = await searchClaims._handler({ db }, { q: "trial", signal: "efficacy", limit: 1 });
    expect(clipped).toMatchObject({ totalMatched: 1024, truncated: true, items: [{ key: "0" }] });
    expect(searches).toEqual(["efficacy", "efficacy/safety", "efficacy/rate", "efficacy/effect"]);
  });

  test("seeks deep first-line pages with the setting-specific stride in either sort order", async () => {
    const doc = build({ situation: { phase: "metastatic-first-line" } });
    const cp = {
      step: 400, settingSteps: { "first-line": 80 }, totals: { setting: { "first-line": 81 } },
      settingPriority: { "first-line": [[2, "first"], [1, "last"]] },
      settingNewest: { "first-line": [[2025, 2, "first"], [2024, 1, "last"]] },
    };
    for (const sort of ["priority", "newest"]) {
      const sought: string[] = [];
      const bounds = {
        eq: () => bounds, lt: () => bounds,
        lte: (_field: string, key: string) => { sought.push(key); return bounds; },
      };
      const db = {
        query: (table: string) => ({
          withIndex: (_index: string, apply: (b: typeof bounds) => void) => {
            apply(bounds);
            return {
              unique: () => table === "explorerStats" ? { claimCheckpointsJson: JSON.stringify(cp) } : null,
              order: () => [doc],
            };
          },
        }),
      };
      const page = await searchClaims._handler({ db }, { setting: "first-line", sort, offset: 80, limit: 1 });
      expect(sought).toEqual(["last"]);
      expect(page.items[0].key).toBe(doc.claimKey);
      expect(page.totalMatched).toBe(81);
      expect(page.hasMore).toBe(false);
    }
  });

  test("backfills the evidence index at unchanged body revision, then skips it", async () => {
    let row = { kind: "paper-result", key: "key", rev: "rev", hasConflict: true };
    let head: { status: string; rev: string } | null = { status: "live", rev: "rev" };
    const ctx = { db: {
      query: (table: string) => ({
        withIndex: () => ({ unique: () => table === "bodies" ? null : table === "heads" ? head : row, take: () => [row] }),
      }),
      replace: (_id: string, entry: typeof row) => { row = entry; },
    } };
    const entries = [{ ...row, ...classifySourceConflict("Different p-value") }];
    expect((await upsertEvidenceIndex._handler(ctx, { entries })).updated).toBe(1);
    expect((await upsertEvidenceIndex._handler(ctx, { entries })).unchanged).toBe(1);
    const result = await searchEvidence._handler(ctx, { hasConflict: true });
    expect(result.items[0]).toMatchObject({ rev: "rev", conflictKind: "p-value", conflictAffectsEstimate: false });
    // The head advanced past the index row (a partial sync): the previous body and its badge are not a current result.
    head = { status: "live", rev: "newer" };
    expect((await searchEvidence._handler(ctx, { hasConflict: true })).items).toEqual([]);
    head = { status: "retired", rev: "rev" };
    expect((await searchEvidence._handler(ctx, { hasConflict: true })).items).toEqual([]);
    head = null;
    expect((await searchEvidence._handler(ctx, { hasConflict: true })).items).toEqual([]);
  });

  test("SF2: stale hits do not use up the requested limit; the candidate read stays bounded", async () => {
    // Index rows k0..k49 in order; heads for the even ones have moved on.
    const index = Array.from({ length: 50 }, (_, i) => ({ kind: "paper-result", key: `k${i}`, rev: `r${i}`, hasConflict: true }));
    const taken: number[] = [];
    const current = (key: string) => Number(key.slice(1)) % 2 === 1;
    const mk = (docs: typeof index) => ({
      db: {
        query: (table: string) => ({
          withIndex: (_name: string, apply?: (b: Record<string, unknown>) => unknown) => {
            const eqs: Record<string, string> = {};
            const bounds: Record<string, unknown> = { eq: (f: string, value: string) => { eqs[f] = value; return bounds; } };
            apply?.(bounds);
            return {
              take: (n: number) => { taken.push(n); return docs.slice(0, n); },
              unique: () => {
                if (table === "heads") return { status: "live", rev: current(eqs.key) ? "r" + eqs.key.slice(1) : "moved-on" };
                return null;
              },
            };
          },
        }),
      },
    });
    // limit=1 with a stale first hit (k0): the valid second hit (k1) is returned.
    const one = await searchEvidence._handler(mk(index), { hasConflict: true, limit: 1 });
    expect(one.items.map((i: { key: string }) => i.key)).toEqual(["k1"]);
    // limit=3 collects the three current rows, in order, past the stale ones between them.
    const three = await searchEvidence._handler(mk(index), { hasConflict: true, limit: 3 });
    expect(three.items.map((i: { key: string }) => i.key)).toEqual(["k1", "k3", "k5"]);
    // The read is bounded: never more than the candidate window, whatever the limit.
    expect(Math.max(...taken)).toBeLessThanOrEqual(400);
    expect(taken[0]).toBe(candidateWindow(1));
    // When candidates run out, fewer than the limit come back and nothing is invented.
    const few = await searchEvidence._handler(mk(index.slice(0, 4)), { hasConflict: true, limit: 10 });
    expect(few.items.map((i: { key: string }) => i.key)).toEqual(["k1", "k3"]);
    // Complete answers say so; the window running out says that too, instead of a short list posing as everything.
    expect([one.incomplete, three.incomplete, few.incomplete]).toEqual([false, false, false]);
    // The reviewer's probes: 25 stale rows then a valid one at limit=1, and 400 stale then a valid one at limit=80.
    const behind = (stale: number) => [
      ...Array.from({ length: stale }, (_, i) => ({ kind: "paper-result", key: `k${i * 2}`, rev: `r${i * 2}`, hasConflict: true })),
      { kind: "paper-result", key: "k1", rev: "r1", hasConflict: true },
    ];
    for (const [stale, limit] of [[25, 1], [400, 80]]) {
      const cut = await searchEvidence._handler(mk(behind(stale)), { hasConflict: true, limit });
      expect(cut).toEqual({ items: [], incomplete: true });
    }
    // Inside the window the valid row is found, whatever precedes it.
    expect((await searchEvidence._handler(mk(behind(24)), { hasConflict: true, limit: 1 })).items.map((i: { key: string }) => i.key)).toEqual(["k1"]);
    // A window with no current head at all returns nothing.
    expect((await searchEvidence._handler(mk(index.filter((_, i) => i % 2 === 0)), { hasConflict: true, limit: 5 })).items).toEqual([]);
  });

  test("searchEntities supports cursor pagination, faceted indexes, and entityIds batch lookup", async () => {
    const docs = [
      {
        entityId: "keynote-522",
        kind: "trial",
        name: "KEYNOTE-522",
        tldr: "TNBC trial",
        phase: "3",
        status: "positive",
        hasFullText: true,
        resultCount: 84,
        conflictCount: 0,
        edgeCount: 42,
        tags: [],
      },
      {
        entityId: "destiny-breast04",
        kind: "trial",
        name: "DESTINY-Breast04",
        tldr: "HER2-low trial",
        phase: "3",
        status: "positive",
        hasFullText: true,
        resultCount: 62,
        conflictCount: 2,
        edgeCount: 51,
        tags: [],
      },
      {
        entityId: "dxd",
        kind: "term",
        name: "DXd",
        tldr: "Exatecan derivative payload",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 14,
        tags: ["adc-payload"],
      },
      {
        entityId: "carboplatin",
        kind: "drug",
        name: "Carboplatin",
        tldr: "Platinum chemotherapy",
        status: "approved",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 1023,
        tags: ["generic"],
      },
      {
        entityId: "pembrolizumab",
        kind: "drug",
        name: "Pembrolizumab",
        tldr: "Anti-PD-1 checkpoint inhibitor",
        status: "approved",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 910,
        tags: ["nci-list"],
      },
    ];

    const usedIndexes: string[] = [];
    const ctx = {
      db: {
        query: () => ({
          withIndex: (indexName: string, apply: (idx: unknown) => void) => {
            usedIndexes.push(indexName);
            const eqs: Record<string, unknown> = {};
            const gts: Record<string, number> = {};
            const idx = {
              eq: (field: string, value: unknown) => {
                eqs[field] = value;
                return idx;
              },
              gt: (field: string, value: number) => {
                gts[field] = value;
                return idx;
              },
            };
            apply(idx);
            const matched = () =>
              docs.filter(d => {
                for (const [k, v] of Object.entries(eqs)) {
                  if ((d as Record<string, unknown>)[k] !== v) return false;
                }
                for (const [k, v] of Object.entries(gts)) {
                  if (!(((d as Record<string, unknown>)[k] as number) > v)) return false;
                }
                return true;
              });
            return {
              unique: () => matched()[0] ?? null,
              order: () => {
                const chain = {
                  filter: () => chain,
                  paginate: ({ numItems, cursor }: { numItems: number; cursor: string | null }) => {
                    const start = cursor ? Number(cursor) : 0;
                    const rows = matched();
                    const page = rows.slice(start, start + numItems);
                    const isDone = start + numItems >= rows.length;
                    return { page, isDone, continueCursor: isDone ? "" : String(start + numItems) };
                  },
                  [Symbol.asyncIterator]: async function* () {
                    for (const row of matched()) yield row;
                  },
                };
                return chain;
              },
            };
          },
        }),
      },
    };

    const batch = await searchEntities._handler(ctx, { entityIds: ["dxd", "keynote-522"], kind: "term" });
    expect(batch.mode).toBe("ids");
    expect(batch.items.map((x: { entityId: string }) => x.entityId)).toEqual(["dxd"]);

    const page1 = await searchEntities._handler(ctx, { kind: "trial", phase: "3", limit: 1 });
    expect(usedIndexes).toContain("by_kind_phase_results");
    expect(page1.mode).toBe("browse");
    expect(page1.items.map((x: { entityId: string }) => x.entityId)).toEqual(["keynote-522"]);
    expect(page1.isDone).toBe(false);
    expect(page1.continueCursor).toBe("1");

    const page2 = await searchEntities._handler(ctx, { kind: "trial", phase: "3", limit: 1, cursor: page1.continueCursor });
    expect(page2.items.map((x: { entityId: string }) => x.entityId)).toEqual(["destiny-breast04"]);
    expect(page2.isDone).toBe(true);

    const conflicts = await searchEntities._handler(ctx, { kind: "trial", onlyConflicts: true });
    expect(usedIndexes).toContain("by_kind_conflicts");
    expect(conflicts.items.map((x: { entityId: string }) => x.entityId)).toEqual(["destiny-breast04"]);

    const drugsByEdges = await searchEntities._handler(ctx, { kind: "drug", status: "approved", limit: 10 });
    expect(usedIndexes).toContain("by_kind_status_edges");
    expect(drugsByEdges.items.map((x: { entityId: string }) => x.entityId)).toEqual(["carboplatin", "pembrolizumab"]);

    const tagged = await searchEntities._handler(ctx, { kind: "drug", status: "approved", tag: "nci-list", limit: 1 });
    expect(tagged.items.map((x: { entityId: string }) => x.entityId)).toEqual(["pembrolizumab"]);
    expect(tagged.isDone).toBe(true);

    const hasRes = await searchEntities._handler(ctx, { kind: "trial", hasResults: true, limit: 10 });
    expect(usedIndexes).toContain("by_kind_results");
    expect(hasRes.items.map((x: { entityId: string }) => x.entityId)).toEqual(["keynote-522", "destiny-breast04"]);
  });

  test("searchClaims supports indexed paperId, pmid, and multi-pmids lookups", async () => {
    const docA = { ...build({}), claimKey: "breast-tnbc/a", paperId: "keynote-522-2024", pmid: "39282906", priorityScore: 100 };
    const docB = { ...build({}), claimKey: "breast-tnbc/b", paperId: "keynote-522-2022", pmid: "35139274", priorityScore: 90 };
    const all = [docA, docB];
    const usedIndexes: string[] = [];

    const db = {
      query: (table: string) => ({
        withIndex: (indexName: string, apply: (idx: unknown) => void) => {
          usedIndexes.push(`${table}:${indexName}`);
          const eqs: Record<string, unknown> = {};
          const idx = {
            eq: (field: string, value: unknown) => {
              eqs[field] = value;
              return idx;
            },
          };
          apply(idx);
          const matched = () =>
            table === "explorerClaims"
              ? all.filter(d => Object.entries(eqs).every(([k, v]) => (d as Record<string, unknown>)[k] === v))
              : [];
          return {
            unique: () => null,
            order: () => ({
              collect: () => matched(),
              take: (n: number) => matched().slice(0, n),
            }),
          };
        },
      }),
    };

    const byPaper = await searchClaims._handler({ db }, { paperId: "keynote-522-2024" });
    expect(usedIndexes).toContain("explorerClaims:by_paper_id");
    expect(byPaper.items.map((i: { key: string }) => i.key)).toEqual(["breast-tnbc/a"]);

    const byPmids = await searchClaims._handler({ db }, { pmids: ["39282906", "35139274"] });
    expect(usedIndexes).toContain("explorerClaims:by_pmid");
    expect(byPmids.items.map((i: { key: string }) => i.key)).toEqual(["breast-tnbc/a", "breast-tnbc/b"]);
    expect(byPmids.totalMatched).toBe(2);
  });

  test("searchClaims streams large cancers without collect() and scopes search_claims to effectiveCancer", async () => {
    const base = build({});
    const rows = Array.from({ length: 60 }, (_, i) => ({
      ...base,
      claimKey: `breast-tnbc/c-${i}`,
      claimId: `c-${i}`,
      cancer: "breast-cancer",
      subtypes: i % 2 === 0 ? ["triple-negative"] : ["hr-positive-her2-negative"],
      drugs: i === 5 ? ["pembrolizumab"] : ["carboplatin"],
      priorityScore: 1000 - i,
      searchText: i === 5 ? "pembrolizumab triple negative" : "carboplatin breast",
    }));
    let yielded = 0;
    let collectCalled = false;
    const searchCancers: string[] = [];

    const db = {
      query: (table: string) => ({
        withIndex: (_indexName: string, apply?: (idx: unknown) => void) => {
          const idx = { eq: () => idx, lt: () => idx, lte: () => idx };
          apply?.(idx);
          return {
            unique: () =>
              table === "explorerStats"
                ? {
                    claimFacetsJson: JSON.stringify({ cancers: [{ value: "breast-cancer", count: 5744 }] }),
                    claimCheckpointsJson: JSON.stringify({
                      singleCancer: { subtype: { "triple-negative": "breast-cancer" } },
                      facetCounts: { subtype: { "triple-negative": 1900 }, drug: { pembrolizumab: 120 } },
                    }),
                  }
                : null,
            order: () => ({
              collect: () => {
                collectCalled = true;
                throw new Error("unbounded collect() must not be called for large cancer");
              },
              take: (n: number) => rows.slice(0, n),
              async *[Symbol.asyncIterator]() {
                for (const r of rows) {
                  yielded++;
                  yield r;
                }
              },
            }),
          };
        },
        withSearchIndex: (_name: string, apply: (builder: unknown) => void) => {
          const filters: Record<string, string> = {};
          const builder = {
            search: () => builder,
            eq: (key: string, value: string) => {
              filters[key] = value;
              return builder;
            },
          };
          apply(builder);
          searchCancers.push(filters.cancer ?? "");
          return {
            take: () => rows.filter(r => (!filters.cancer || r.cancer === filters.cancer) && r.drugs.includes("pembrolizumab")),
          };
        },
      }),
    };

    const pageAll = await searchClaims._handler({ db }, { cancer: "breast-cancer", limit: 10 });
    expect(collectCalled).toBe(false);
    expect(yielded).toBeLessThanOrEqual(12);
    expect(pageAll.items).toHaveLength(10);
    expect(pageAll.totalMatched).toBe(5744);
    expect(pageAll.hasMore).toBe(true);

    yielded = 0;
    const pageTnbc = await searchClaims._handler({ db }, { cancer: "breast-cancer", subtype: "triple-negative", limit: 5 });
    expect(collectCalled).toBe(false);
    expect(yielded).toBeLessThanOrEqual(15);
    expect(pageTnbc.items).toHaveLength(5);
    expect(pageTnbc.totalMatched).toBe(1900);
    expect(pageTnbc.hasMore).toBe(true);

    const pageDrug = await searchClaims._handler({ db }, { cancer: "breast-cancer", drug: "pembrolizumab", limit: 10 });
    expect(searchCancers).toEqual(["breast-cancer"]);
    expect(pageDrug.items.map((i: { key: string }) => i.key)).toEqual(["breast-tnbc/c-5"]);
  });

  test("defaults to skipping evidence promotion and preserves _editionOrder on slice rows", () => {
    expect(resolveSyncEvidenceMode({})).toBe(true);
    expect(resolveSyncEvidenceMode({ skipEvidence: true })).toBe(true);
    expect(resolveSyncEvidenceMode({ promoteEvidence: true })).toBe(false);
    expect(() => resolveSyncEvidenceMode({ skipEvidence: true, promoteEvidence: true })).toThrow(
      /Cannot combine --skip-evidence and --promote-evidence/,
    );

    const collections = {
      claims: [{ z: 1, a: 2 }],
      defeaters: [],
    };
    const body = buildSliceEvidenceBody(collections);
    expect(body.collections).toEqual(["claims", "defeaters"]);
    expect(typeof body._editionOrder).toBe("string");
    expect(body._editionOrder.length).toBeGreaterThan(0);
    const restored = restoreOrder({ claims: [{ a: 2, z: 1 }], defeaters: [] }, body._editionOrder);
    expect(Object.keys(restored.claims[0]!)).toEqual(["z", "a"]);
  });

  test("searchClaims filters typed and contested transfers server-side past 160 rows and handles pre-backfill rows", async () => {
    // 220 typed translation claims: 120 contested (60 with hasContestedAssumptions flag, 60 legacy assumptionsJson-only),
    // 100 unchallenged, plus 10 untyped claims.
    const rows = Array.from({ length: 230 }, (_, i) => {
      const isUntyped = i >= 220;
      const isContested = i < 120;
      const hasFlag = i < 60;
      return {
        claimKey: `s/c-${i}`,
        sliceId: "s",
        claimId: `c-${i}`,
        rev: "r1",
        sha256: "h1",
        statement: `Claim ${i}`,
        claimKind: isUntyped ? "effect" : "translation",
        cancer: "nsclc",
        subtypes: [],
        settings: [],
        stages: [],
        rcb: [],
        drugs: [],
        targets: [],
        payloads: [],
        signal: "efficacy",
        inDecision: false,
        hasConflict: false,
        hasTypedAssumptions: !isUntyped,
        ...(hasFlag ? { hasContestedAssumptions: true } : {}),
        ...(isUntyped
          ? {}
          : {
              assumptionsJson: JSON.stringify([
                {
                  id: "a1",
                  kind: "effect-homogeneity",
                  statement: "Holds",
                  from: ["p1"],
                  bridges: ["performanceStatus"],
                  carries: "relative-effect",
                  failsTo: "smaller-effect",
                  status: isContested ? "contested" : "unchallenged",
                },
              ]),
            }),
        priorityScore: 10000 - i,
        paperYearSort: 2026,
        searchText: `claim ${i}`,
      };
    });

    const usedIndexes: string[] = [];
    const db = {
      query: (table: string) => ({
        withIndex: (idx: string, fn?: (q: unknown) => void) => {
          if (table === "explorerStats") {
            return {
              unique: async () => ({
                key: "latest",
                claimCheckpointsJson: JSON.stringify({
                  step: 400,
                  totals: { all: 230, claimKind: { translation: 220 }, transfer: { typed: 220, contested: 120 } },
                }),
              }),
            };
          }
          if (table === "heads" || table === "bodies") return { unique: async () => null };
          usedIndexes.push(idx);
          const filters: Record<string, unknown> = {};
          const builder = {
            eq: (k: string, val: unknown) => {
              filters[k] = val;
              return builder;
            },
          };
          fn?.(builder);
          const filtered = rows.filter(r =>
            Object.entries(filters).every(([k, val]) => (r as Record<string, unknown>)[k] === val),
          );
          return {
            order: () => ({
              async *[Symbol.asyncIterator]() {
                for (const r of filtered) yield r;
              },
            }),
          };
        },
      }),
    };

    // Page beyond the old 160-row client scan limit (offset 180, limit 50 -> remaining 40 of 220 typed).
    const typedPage = await searchClaims._handler({ db }, { transfer: "typed", offset: 180, limit: 50 });
    expect(usedIndexes).toContain("by_transfer_priority");
    expect(typedPage.totalMatched).toBe(220);
    expect(typedPage.items).toHaveLength(40);
    expect(typedPage.hasMore).toBe(false);
    expect(typedPage.truncated).toBe(false);

    // Contested filter matches both flagged rows (0..59) and legacy assumptionsJson-only rows (60..119).
    const contestedPage = await searchClaims._handler({ db }, { transfer: "contested", offset: 100, limit: 50 });
    expect(contestedPage.totalMatched).toBe(120);
    expect(contestedPage.items).toHaveLength(20);
    expect(contestedPage.items.every((item: { hasContestedAssumptions?: boolean }) => item.hasContestedAssumptions)).toBe(true);
    expect(contestedPage.truncated).toBe(false);
  });

  test("searchClaims bounds sliceId, inDecision, hasConflict, conduct, and selective multi-word reads", async () => {
    const base = build({});
    const rows = Array.from({ length: 120 }, (_, i) => ({
      ...base,
      claimKey: `tnbc-residual/c-${i}`,
      claimId: `c-${i}`,
      sliceId: "tnbc-residual",
      cancer: "breast-cancer",
      signal: i % 3 === 0 ? "conduct" : "efficacy",
      inDecision: i < 80,
      hasConflict: i < 50,
      priorityScore: 10000 - i,
      paperYearSort: 2026,
      searchText: i === 7 ? "c-7 datopotamab residual survival" : `c-${i} residual survival`,
    }));

    const takeCounts: Array<{ index: string; n: number }> = [];
    const searchedTerms: Array<{ term: string; sliceId?: string; signal?: string }> = [];
    let collectCalled = false;

    const db = {
      query: (table: string) => ({
        withIndex: (idx: string, fn?: (q: unknown) => void) => {
          if (table === "explorerStats") {
            return {
              unique: async () => ({
                key: "latest",
                slicesJson: JSON.stringify([{ id: "tnbc-residual", claims: 120 }]),
                claimCheckpointsJson: JSON.stringify({
                  totals: {
                    inDecision: { true: 80, false: 40 },
                    hasConflict: { true: 50, false: 70 },
                    signal: { conduct: 40, efficacy: 80, safety: 0 },
                  },
                }),
              }),
            };
          }
          if (table === "heads" || table === "bodies") return { unique: async () => null };
          const filters: Record<string, unknown> = {};
          const builder = {
            eq: (k: string, val: unknown) => {
              filters[k] = val;
              return builder;
            },
          };
          fn?.(builder);
          const filtered = rows.filter(r =>
            Object.entries(filters).every(([k, val]) => (r as Record<string, unknown>)[k] === val),
          );
          return {
            order: () => ({
              collect: async () => {
                collectCalled = true;
                throw new Error(`unbounded collect() must not be called on ${idx}`);
              },
              take: async (n: number) => {
                takeCounts.push({ index: idx, n });
                return filtered.slice(0, n);
              },
            }),
          };
        },
        withSearchIndex: (_name: string, fn: (sq: unknown) => void) => {
          let term = "";
          const filters: Record<string, string> = {};
          const sq = {
            search: (_field: string, qStr: string) => {
              term = qStr;
              return sq;
            },
            eq: (k: string, val: string) => {
              filters[k] = val;
              return sq;
            },
          };
          fn(sq);
          searchedTerms.push({ term, sliceId: filters.sliceId, signal: filters.signal });
          return {
            take: async (n: number) =>
              rows
                .filter(
                  r =>
                    (!filters.sliceId || r.sliceId === filters.sliceId) &&
                    (!filters.signal || r.signal === filters.signal) &&
                    r.searchText.includes(term.toLowerCase()),
                )
                .slice(0, n),
          };
        },
      }),
    };

    // 1. sliceId priority fast path uses bounded take(limit + 1), never collect()
    const slicePage = await searchClaims._handler({ db }, { sliceId: "tnbc-residual", sort: "priority", limit: 20 });
    expect(collectCalled).toBe(false);
    expect(takeCounts.at(-1)).toEqual({ index: "by_slice_priority", n: 21 });
    expect(slicePage.items).toHaveLength(20);
    expect(slicePage.totalMatched).toBe(120);
    expect(slicePage.hasMore).toBe(true);

    // 2. sliceId + q uses slice-scoped search_claims instead of collect()
    const sliceSearch = await searchClaims._handler({ db }, { sliceId: "tnbc-residual", q: "datopotamab", limit: 10 });
    expect(collectCalled).toBe(false);
    expect(searchedTerms.some(s => s.sliceId === "tnbc-residual" && s.term === "datopotamab")).toBe(true);
    expect(sliceSearch.items.map((i: { claimId: string }) => i.claimId)).toEqual(["c-7"]);

    // 3. inDecision / hasConflict / conduct fast paths use take(limit + 1), not take(2000)
    const decPage = await searchClaims._handler({ db }, { inDecision: true, limit: 10 });
    expect(takeCounts.at(-1)).toEqual({ index: "by_decision_priority", n: 11 });
    expect(decPage.totalMatched).toBe(80);
    expect(decPage.hasMore).toBe(true);

    const confPage = await searchClaims._handler({ db }, { hasConflict: true, limit: 10 });
    expect(takeCounts.at(-1)).toEqual({ index: "by_conflict_priority", n: 11 });
    expect(confPage.totalMatched).toBe(50);

    const condPage = await searchClaims._handler({ db }, { signal: "conduct", limit: 10 });
    expect(takeCounts.at(-1)).toEqual({ index: "by_signal_priority", n: 11 });
    expect(condPage.totalMatched).toBe(40);

    // 4. Multi-word q probes the most specific word first and skips probing the second word when selective (<= 200)
    searchedTerms.length = 0;
    const multiWord = await searchClaims._handler({ db }, { q: "datopotamab residual", limit: 10 });
    expect(multiWord.items.map((i: { claimId: string }) => i.claimId)).toEqual(["c-7"]);
    expect(searchedTerms.map(s => s.term)).toEqual(["datopotamab", "datopotamab", "datopotamab"]);
  });

  test("Q4 persisted safetyProfile on ClaimSchema flows through GRAPH_SCHEMAS.claim into explorerDecisionCards automatically", async () => {
    const { GRAPH_SCHEMAS } = await import("../convex/graphSchema.js");
    const { ArgumentGraph, ClaimSchema, CohortSchema, ResultBindingSchema } = await import("../../../src/lib/reasoning/argument");
    const { DecisionModelSchema } = await import("../../../src/lib/reasoning/decision");
    const { compileDecisionReport } = await import("../../../src/lib/reasoning/decision-report-schema");
    const { buildExplorerDecisionCardDoc } = await import("./explorer-sync");

    const results = new Map([
      [
        "res-eff",
        {
          pmid: "38825627",
          result: {
            id: "res-eff",
            kind: "comparative-effect",
            trialName: "DESTINY-Breast03",
            endpoint: "overall-survival",
            measure: "hazard-ratio",
            estimate: 0.73,
            ci: [0.56, 0.94],
            arm: "T-DXd",
            referenceGroup: "T-DM1",
            cohort: "coh-db03",
            randomized: true,
            source: { section: "results", text: "Overall survival favored T-DXd." },
          },
        },
      ],
      [
        "res-saf",
        {
          pmid: "38825627",
          result: {
            id: "res-saf",
            kind: "adverse-event",
            trialName: "DESTINY-Breast03",
            endpoint: "adverse-event",
            arm: "T-DXd",
            referenceGroup: "T-DM1",
            cohort: "coh-db03",
            randomized: true,
            source: { section: "results", text: "Drug-related ILD occurred in 16.7% with T-DXd and 3.4% with T-DM1." },
          },
        },
      ],
    ]) as unknown as ConstructorParameters<typeof ArgumentGraph>[1];

    const effectClaim = ClaimSchema.parse({
      id: "claim-tdxd-os",
      statement: "T-DXd improved overall survival versus T-DM1.",
      kind: "effect",
      situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
      outcome: { endpoint: "overall-survival" },
      intervention: ["trastuzumab-deruxtecan"],
      comparator: ["trastuzumab-emtansine"],
      evidence: [{ result: "res-eff", direction: "supports", inference: "randomized-comparison" }],
    });

    const safetyClaim = GRAPH_SCHEMAS.claim.parse({
      id: "claim-tdxd-ild",
      statement: "Drug-related ILD occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
      kind: "safety",
      situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
      outcome: { endpoint: "adverse-event" },
      intervention: ["trastuzumab-deruxtecan"],
      comparator: ["trastuzumab-emtansine"],
      evidence: [{ result: "res-saf", direction: "supports", inference: "randomized-comparison" }],
      safetyProfile: {
        category: "severe-organ-risk",
        tolerabilityStanding: "severe-organ-risk",
        pricedInBenefit: "priced-in-itt",
        discontinuationRate: "18%",
        trust: "checked",
        lost: [],
      },
    });

    const model = DecisionModelSchema.parse({
      id: "test-her2-decision",
      title: "Metastatic HER2-positive breast cancer",
      situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
      options: [
        {
          id: "opt-tdxd",
          label: "Trastuzumab deruxtecan (T-DXd)",
          appliesTo: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
          intervention: ["trastuzumab-deruxtecan"],
          argumentsFor: [{ claim: "claim-tdxd-os", summary: "Improved overall survival versus T-DM1." }],
          argumentsAgainst: [{ claim: "claim-tdxd-ild", summary: "Higher rate of ILD (16.7% vs 3.4%)." }],
        },
      ],
    });

    const g = new ArgumentGraph(
      {
        claims: [effectClaim, safetyClaim],
        defeaters: [],
        bindings: [
          ResultBindingSchema.parse({
            result: "res-eff",
            population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
            endpoint: "overall-survival",
            intervention: ["trastuzumab-deruxtecan"],
            comparator: ["trastuzumab-emtansine"],
          }),
          ResultBindingSchema.parse({
            result: "res-saf",
            population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
            endpoint: "adverse-event",
            intervention: ["trastuzumab-deruxtecan"],
            comparator: ["trastuzumab-emtansine"],
          }),
        ],
        cohorts: [CohortSchema.parse({ id: "coh-db03", trial: "destiny-breast03", description: "DESTINY-Breast03" })],
        consumers: [],
      },
      results,
    );

    const compiled = compileDecisionReport(g, model, "metastatic-her2");
    const doc = buildExplorerDecisionCardDoc(compiled.cards[0]!);
    const payload = JSON.parse(doc.payloadJson) as (typeof compiled.cards)[number];

    expect(payload.benefitVerdict).toBe("supported");
    expect(payload.tolerability?.standing).toBe("severe-organ-risk");
    expect(payload.tolerability?.pricedInBenefit).toBe("priced-in-itt");
    expect(payload.tolerability?.claims.severeHarm[0]?.discontinuationRate).toBe("18%");
    expect(payload.claims.find(c => c.id === "claim-tdxd-ild")?.safetyProfile?.trust).toBe("checked");
  });
});
