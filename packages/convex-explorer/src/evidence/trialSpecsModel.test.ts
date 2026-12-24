import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { compactSearchId, expandQueryVariants, normalizeSearchText } from "./landingSearch";
import {
  STATUS_LABELS,
  buildTrialSpecFeedbackDraft,
  countActiveEligibilityFilters,
  countActiveProtocolSpecOnlyFilters,
  evaluateTrialSpecEntry,
  filterAndCountTrialSpecs,
  formatStatedAge,
  formatStatedCrCl,
  formatStatedEcog,
  formatTrialPhase,
  hasProtocolSpecFilter,
  parseTrialSpecsParams,
  trialQueryMatchScore,
  type TrialSpecIndexEntry,
  type TrialSpecIndexPayload,
} from "./trialSpecsModel";

const CANCER_LABELS = {
  nsclc: "Non-small-cell lung cancer",
  breast: "Breast cancer",
};

const sampleEntries: TrialSpecIndexEntry[] = [
  {
    id: "t-stated",
    nct: "NCT00000001",
    label: "STATED-1",
    name: "Stated limits trial",
    cancers: ["nsclc"],
    phase: "3",
    status: "recruiting",
    ak: "randomized-protocol",
    gs: "trial-eligibility",
    w: "wave01",
    amin: 18,
    amax: 75,
    ecog: 2,
    crcl: 40,
    lvef: 50,
    cns: "excluded",
    bm: [["EGFR", "required-positive"]],
    cv: 10,
    mv: 3,
    hg: 1,
  },
  {
    id: "t-strict",
    nct: "NCT00000002",
    label: "STRICT-2",
    name: "Strict renal exclusive trial",
    cancers: ["nsclc"],
    phase: "2",
    status: "recruiting",
    ak: "single-arm-protocol",
    gs: "trial-eligibility",
    w: "wave01",
    amin: 18,
    ecog: 1,
    crcl: 60,
    crclEx: 1,
    cv: 8,
    mv: 1,
  },
  {
    id: "t-not-stated",
    nct: "NCT00000003",
    label: "UNSTATED-3",
    name: "No ECOG or renal limit stated",
    cancers: ["breast"],
    phase: "2",
    status: "completed",
    ak: "single-arm-protocol",
    gs: "trial-eligibility",
    w: "wave02",
    amin: 18,
    cv: 4,
    mv: 0,
  },
  {
    id: "t-withheld",
    nct: "NCT00000004",
    label: "WITHHELD-4",
    name: "Conditional CNS and held ECOG trial",
    cancers: ["nsclc"],
    phase: "3",
    status: "recruiting",
    ak: "randomized-protocol",
    gs: "trial-eligibility",
    w: "wave01",
    amin: 18,
    pt: ["cns", "surgery"],
    wh: ["cns", "ecog", "operability"],
    cv: 6,
    mv: 2,
    hv: 1,
  },
];

describe("trialSpecsModel clinical safety and filtering", () => {
  it("treats unstated limits as Not stated and excludes them from narrowing matches unless opted in", () => {
    const state = parseTrialSpecsParams(new URLSearchParams("ecog=2"));
    const res = filterAndCountTrialSpecs(sampleEntries, state, CANCER_LABELS);

    // t-stated matches (ecog 2 >= 2)
    // t-strict excluded (ecog 1 < 2)
    // t-not-stated is hidden as not-stated (NOT treated as eligible!)
    // t-withheld is RETAINED because ecog was withheld!
    expect(res.items.map(i => [i.entry.id, i.matchKind])).toEqual([
      ["t-stated", "matched"],
      ["t-withheld", "withheld"],
    ]);
    expect(res.notStatedHiddenCount).toBe(1);
    expect(res.withheldCount).toBe(1);

    // When user explicitly opts in to show unstated trials, it is badged not-stated, never matched
    const withUnstated = parseTrialSpecsParams(new URLSearchParams("ecog=2&unstated=1"));
    const res2 = filterAndCountTrialSpecs(sampleEntries, withUnstated, CANCER_LABELS);
    expect(res2.items.map(i => [i.entry.id, i.matchKind])).toEqual([
      ["t-stated", "matched"],
      ["t-withheld", "withheld"],
      ["t-not-stated", "not-stated"],
    ]);
    expect(res2.notStatedShownCount).toBe(1);
  });

  it("never hides a trial when a narrowing filter targets a withheld dimension (CNS, operability, ECOG)", () => {
    const cnsState = parseTrialSpecsParams(new URLSearchParams("cns=excluded"));
    const cnsRes = filterAndCountTrialSpecs(sampleEntries, cnsState, CANCER_LABELS);
    expect(cnsRes.items.map(i => [i.entry.id, i.matchKind, i.withheldDims])).toEqual([
      ["t-stated", "matched", []],
      ["t-withheld", "withheld", ["cns"]],
    ]);

    const opState = parseTrialSpecsParams(new URLSearchParams("operability=unresectable"));
    const opRes = filterAndCountTrialSpecs(sampleEntries, opState, CANCER_LABELS);
    expect(opRes.items.map(i => [i.entry.id, i.matchKind, i.withheldDims])).toEqual([
      ["t-withheld", "withheld", ["operability"]],
    ]);
  });

  it("enforces exclusive renal bounds strictly (CrCl > 60 rejects 60 and accepts 61)", () => {
    const strict = sampleEntries[1]!;
    const at60 = evaluateTrialSpecEntry(strict, parseTrialSpecsParams(new URLSearchParams("crcl=60")), CANCER_LABELS);
    const at61 = evaluateTrialSpecEntry(strict, parseTrialSpecsParams(new URLSearchParams("crcl=61")), CANCER_LABELS);
    expect(at60.evaluated).toBeNull();
    expect(at61.evaluated?.matchKind).toBe("matched");
  });

  it("formats unstated limits explicitly as Not stated", () => {
    const unstated = sampleEntries[2]!;
    expect(formatStatedAge(unstated)).toBe("≥ 18 yr (max not stated)");
    expect(formatStatedEcog(unstated)).toBe("Not stated");
    expect(formatStatedCrCl(unstated)).toBe("Not stated");
  });

  it("computes live facet counts including cancer, biomarkers, passages, and gates", () => {
    const res = filterAndCountTrialSpecs(sampleEntries, parseTrialSpecsParams(new URLSearchParams()), CANCER_LABELS);
    expect(res.facets.cancers).toEqual([
      { value: "nsclc", label: "Non-small-cell lung cancer", count: 3 },
      { value: "breast", label: "Breast cancer", count: 1 },
    ]);
    expect(res.facets.gateCount).toBe(1);
    expect(res.facets.biomarkers).toEqual([{ value: "EGFR", label: "EGFR", count: 1 }]);
    expect(res.facets.passages.map(p => [p.value, p.count])).toEqual([
      ["cns", 1],
      ["surgery", 1],
    ]);
  });

  it("includes no-spec trials unfiltered, excludes them from narrowing filters, and builds pre-filled feedback drafts", () => {
    const noSpecEntry: TrialSpecIndexEntry = {
      id: "t-nospec",
      nct: "NCT00000099",
      label: "NOSPEC-99",
      name: "Trial without audited spec",
      cancers: ["nsclc"],
      ak: "",
      gs: "",
      w: "wave05",
      ss: "no-spec",
      cv: 0,
      mv: 0,
    };
    const all = [...sampleEntries, noSpecEntry];

    const unfiltered = filterAndCountTrialSpecs(all, parseTrialSpecsParams(new URLSearchParams()), CANCER_LABELS);
    expect(unfiltered.noSpecShownCount).toBe(1);
    expect(unfiltered.items.some(i => i.entry.id === "t-nospec" && i.matchKind === "no-spec")).toBe(true);

    const narrowed = filterAndCountTrialSpecs(all, parseTrialSpecsParams(new URLSearchParams("ecog=1&unstated=1")), CANCER_LABELS);
    expect(narrowed.noSpecExcludedByFilterCount).toBe(1);
    expect(narrowed.items.some(i => i.entry.id === "t-nospec")).toBe(false);

    const fb = buildTrialSpecFeedbackDraft({
      trialId: "impower110",
      studyLabel: "IMpower110",
      nctId: "NCT02409342",
      path: "enrolled.medianAge",
      tier: "Failed audit bar (2.87% P1) — research preview",
      value: "64",
    });
    expect(fb.surface).toBe("trial-spec");
    expect(fb.recordKind).toBe("Trial");
    expect(fb.recordId).toBe("impower110");
    expect(fb.recordLabel).toBe("IMpower110");
    expect(fb.nctId).toBe("NCT02409342");
    expect(fb.fieldPath).toBe("enrolled.medianAge");
    expect(fb.trustTier).toContain("2.87% P1");
    expect(fb.displayedValue).toBe("64");
  });

  it("matches punctuation/case/acronym variants and ranks exact trial matches first without breaking bucket order", () => {
    const searchPool: TrialSpecIndexEntry[] = [
      {
        ...sampleEntries[0]!,
        id: "combo-mentioning-keynote",
        nct: "NCT09999901",
        label: "OTHER-1",
        name: "Follow-up after KEYNOTE-522 regimen in early breast cancer",
        bm: [["PD-L1", "required-positive"]],
      },
      {
        ...sampleEntries[0]!,
        id: "keynote-522",
        nct: "NCT03036488",
        pmid: "32101663",
        label: "KEYNOTE-522",
        name: "Pembrolizumab plus chemotherapy in early triple-negative breast cancer",
        bm: [["PD-L1", "stratified"]],
      },
    ];

    for (const q of ["KEYNOTE-522", "keynote 522", "keynote522", "NCT 03036488", "32101663"]) {
      const res = filterAndCountTrialSpecs(
        searchPool,
        parseTrialSpecsParams(new URLSearchParams({ q })),
        CANCER_LABELS,
      );
      expect(res.items[0]?.entry.id).toBe("keynote-522");
    }

    // Biomarker filter normalizes hyphens/case (pdl1 -> PD-L1)
    const bmRes = filterAndCountTrialSpecs(
      searchPool,
      parseTrialSpecsParams(new URLSearchParams("biomarker=pdl1")),
      CANCER_LABELS,
    );
    expect(bmRes.items.map(i => i.entry.id)).toEqual(["combo-mentioning-keynote", "keynote-522"]);
  });

  it("distinguishes shared core filters from protocol-spec filters and formats phases/statuses consistently", () => {
    const coreOnly = parseTrialSpecsParams(new URLSearchParams("q=KEYNOTE&phase=3&status=positive"));
    expect(hasProtocolSpecFilter(coreOnly)).toBe(false);
    expect(countActiveEligibilityFilters(coreOnly)).toBe(0);
    expect(countActiveProtocolSpecOnlyFilters(coreOnly)).toBe(0);

    const withEligibility = parseTrialSpecsParams(new URLSearchParams("phase=3&ecog=1&crcl=45&cancer=nsclc"));
    expect(hasProtocolSpecFilter(withEligibility)).toBe(true);
    expect(countActiveEligibilityFilters(withEligibility)).toBe(2);
    expect(countActiveProtocolSpecOnlyFilters(withEligibility)).toBe(3);

    expect(formatTrialPhase("3")).toBe("Phase 3");
    expect(formatTrialPhase("platform")).toBe("Platform trial");
    expect(formatTrialPhase("observational")).toBe("Observational");
    expect(STATUS_LABELS.positive).toBe("Positive");
    expect(STATUS_LABELS.negative).toBe("Negative");
    expect(STATUS_LABELS.mixed).toBe("Mixed");
  });

  it("isolates lazy normalized cache across distinct cancerLabels maps and distinct label/name fields", () => {
    const entry: TrialSpecIndexEntry = {
      ...sampleEntries[0]!,
      id: "custom-label-diff",
      label: "ALPHA-1",
      name: "Distinct protocol title mentioning pembrolizumab",
      cancers: ["rare-code"],
    };

    const labelsA = { "rare-code": "Melanoma" };
    const labelsB = { "rare-code": "Glioblastoma" };

    expect(trialQueryMatchScore(entry, "pembrolizumab", labelsA)).toBe(650);
    expect(trialQueryMatchScore(entry, "melanoma", labelsA)).toBeGreaterThan(0);
    expect(trialQueryMatchScore(entry, "glioblastoma", labelsA)).toBe(0);
    expect(trialQueryMatchScore(entry, "glioblastoma", labelsB)).toBeGreaterThan(0);
    expect(trialQueryMatchScore(entry, "melanoma", labelsB)).toBe(0);
  });

  it("matches the uncached reference scorer identically across all 7,287 corpus entries for a broad query set", () => {
    const referenceTrialQueryMatchScore = (
      entry: TrialSpecIndexEntry,
      rawQuery: string,
      cancerLabels: Record<string, string>,
    ): number => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return 1;
      const variants = expandQueryVariants(trimmed);
      const qCompact = compactSearchId(trimmed);
      if (variants.length === 0 && !qCompact) return 1;

      const labelNorm = normalizeSearchText(entry.label);
      const labelCompact = compactSearchId(entry.label);
      const idCompact = compactSearchId(entry.id);
      const nctCompact = entry.nct ? compactSearchId(entry.nct) : "";
      const pmidCompact = entry.pmid ? compactSearchId(entry.pmid) : "";
      const nameNorm = normalizeSearchText(entry.name);

      if (qCompact.length >= 2) {
        if (
          idCompact === qCompact ||
          labelCompact === qCompact ||
          (nctCompact && nctCompact === qCompact) ||
          (pmidCompact && pmidCompact === qCompact)
        ) {
          return 1000;
        }
        if (
          qCompact.length >= 3 &&
          (labelCompact.startsWith(qCompact) ||
            idCompact.startsWith(qCompact) ||
            (nctCompact && nctCompact.startsWith(qCompact)))
        ) {
          return 850;
        }
      }

      const haystackNorm = normalizeSearchText(
        [
          entry.label,
          entry.name,
          entry.id,
          entry.nct ?? "",
          entry.pmid ?? "",
          ...entry.cancers.map(c => cancerLabels[c] ?? c),
          ...(entry.bm?.map(([m]) => m) ?? []),
          ...(entry.st ?? []),
        ].join(" "),
      );
      const haystackCompact = compactSearchId(haystackNorm);

      let best = 0;
      for (let vi = 0; vi < variants.length; vi++) {
        const vNorm = variants[vi]!;
        const vCompact = compactSearchId(vNorm);
        const penalty = vi === 0 ? 0 : 15;
        if (labelNorm === vNorm) {
          best = Math.max(best, 980 - penalty);
          continue;
        }
        if (labelNorm.includes(vNorm)) {
          best = Math.max(best, 800 - penalty);
          continue;
        }
        if (nameNorm.includes(vNorm)) {
          best = Math.max(best, 650 - penalty);
          continue;
        }
        if (vCompact.length >= 4 && haystackCompact.includes(vCompact)) {
          best = Math.max(best, 600 - penalty);
          continue;
        }
        const tokens = vNorm.split(" ").filter(Boolean);
        if (
          tokens.length > 0 &&
          tokens.every(tok => haystackNorm.includes(tok) || (tok.length >= 4 && haystackCompact.includes(tok)))
        ) {
          best = Math.max(best, 480 - penalty);
        }
      }
      return best;
    };

    const indexPath = resolve(import.meta.dirname, "../../public/data/trial-specs-index.json");
    const payload = JSON.parse(readFileSync(indexPath, "utf8")) as TrialSpecIndexPayload;
    expect(payload.entries.length).toBeGreaterThan(7000);

    const queries = [
      // Report's six + empty
      "",
      "breast",
      "pembrolizumab",
      "nsclc",
      "her2",
      "tnbc",
      "nct02954874",
      // Whitespace / punctuation-only
      "   ",
      "---",
      // Multi-word
      "triple negative breast cancer",
      "egfr exon 19",
      // Synonyms / brand names / British spelling
      "keytruda",
      "enhertu",
      "pd-l1",
      "tumour",
      // Punctuation / case / IDs
      "KEYNOTE-522",
      "keynote522",
      "NCT 02954874",
      "32101663",
    ];

    for (const q of queries) {
      const state = parseTrialSpecsParams(new URLSearchParams(q ? { q } : {}));
      const actual = filterAndCountTrialSpecs(payload.entries, state, payload.cancerLabels);

      // Verify exact score parity on every entry and exact ranked IDs
      const expectedScored: { id: string; score: number; idx: number; bucket: number }[] = [];
      for (let idx = 0; idx < payload.entries.length; idx++) {
        const entry = payload.entries[idx]!;
        const refScore = referenceTrialQueryMatchScore(entry, q, payload.cancerLabels);
        const optScore = trialQueryMatchScore(entry, q, payload.cancerLabels);
        if (optScore !== refScore) {
          expect(optScore, `score mismatch for q=${JSON.stringify(q)} id=${entry.id}`).toBe(refScore);
        }
        if (!q.trim() || refScore > 0) {
          expectedScored.push({
            id: entry.id,
            score: refScore,
            idx,
            bucket: entry.ss ? 3 : 0,
          });
        }
      }

      if (q.trim()) {
        expectedScored.sort((a, b) => a.bucket - b.bucket || b.score - a.score || a.idx - b.idx);
      } else {
        expectedScored.sort((a, b) => a.bucket - b.bucket || a.idx - b.idx);
      }

      expect(actual.items.map(i => i.entry.id), `order/match mismatch for q=${JSON.stringify(q)}`).toEqual(
        expectedScored.map(e => e.id),
      );
      expect(actual.matchedCount + actual.noSpecShownCount).toBe(expectedScored.length);
    }
  }, 20_000);
});
