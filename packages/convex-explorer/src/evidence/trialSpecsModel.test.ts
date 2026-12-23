import { describe, expect, it } from "vitest";
import {
  evaluateTrialSpecEntry,
  filterAndCountTrialSpecs,
  formatStatedAge,
  formatStatedCrCl,
  formatStatedEcog,
  parseTrialSpecsParams,
  type TrialSpecIndexEntry,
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
});
