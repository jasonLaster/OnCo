import { describe, expect, it } from "vitest";
import { buildAllFilterEntries, scoreFilterMatch, searchFilterEntries, type FilterPreset } from "./FilterMenu";
import type { ClaimFacets } from "./api";

const sampleFacets: ClaimFacets = {
  cancers: [
    { value: "breast-cancer", label: "Breast cancer (all types)", count: 4304 },
    { value: "nsclc", label: "Non-small-cell lung cancer", count: 1879 },
  ],
  subtypes: [
    { value: "triple-negative", label: "Triple-negative (TNBC)", count: 1776 },
    { value: "her2-positive", label: "HER2+", count: 525 },
  ],
  settings: [
    { value: "metastatic", label: "Metastatic (all)", count: 6214 },
    { value: "adjuvant", label: "Adjuvant (all)", count: 2088 },
    { value: "post-neoadjuvant", label: "Post-neoadjuvant", count: 1029 },
  ],
  stages: [
    { value: "III", label: "Stage III", count: 2036 },
    { value: "IV", label: "Stage IV", count: 5100 },
  ],
  rcb: [
    { value: "rcb-ii", label: "RCB-II", count: 210 },
    { value: "rcb-iii", label: "RCB-III", count: 180 },
  ],
  drugs: [
    { value: "pembrolizumab", label: "Pembrolizumab", count: 1765 },
    { value: "capecitabine", label: "Capecitabine", count: 95 },
    { value: "sacituzumab-govitecan", label: "Sacituzumab govitecan", count: 40 },
  ],
  targets: [
    { value: "pd1", label: "PD-1", count: 3478 },
    { value: "trop2", label: "TROP2", count: 39 },
  ],
  payloads: [
    { value: "dxd", label: "DXd (TOP1 inhibitor)", count: 140 },
    { value: "sn-38", label: "SN-38 (TOP1 inhibitor)", count: 39 },
  ],
  endpoints: [
    { value: "overall-survival", label: "Overall survival (OS)", count: 3586 },
    { value: "adverse-event", label: "Adverse event / toxicity", count: 8777 },
  ],
  claimKinds: [
    { value: "safety", label: "Safety", count: 9672 },
    { value: "effect", label: "Effect", count: 4445 },
  ],
};

const emptyActive = {
  facets: {
    cancer: "",
    subtype: "",
    setting: "",
    stage: "",
    rcb: "",
    drug: "",
    target: "",
    payload: "",
    endpoint: "",
    claimKind: "",
  },
  signal: "",
  inDecision: undefined,
  hasConflict: undefined,
  hideZero: false,
};

describe("FilterMenu cross-category typeahead", () => {
  const entries = buildAllFilterEntries(sampleFacets, {
    ...emptyActive,
    facets: { ...emptyActive.facets, cancer: "breast-cancer" },
  });

  it("ranks exact and prefix matches across all categories cleanly", () => {
    expect(scoreFilterMatch("capecit", "Capecitabine", "capecitabine")).toBe(1);
    expect(scoreFilterMatch("tnbc", "Triple-negative (TNBC)", "triple-negative")).toBe(2);

    const cap = searchFilterEntries(entries, "capecit", null);
    expect(cap[0]?.category).toBe("drug");
    expect(cap[0]?.value).toBe("capecitabine");

    const tnbc = searchFilterEntries(entries, "tnbc", null);
    expect(tnbc[0]?.category).toBe("subtype");
    expect(tnbc[0]?.value).toBe("triple-negative");

    const rcb = searchFilterEntries(entries, "rcb-ii", null);
    expect(rcb[0]?.category).toBe("rcb");
    expect(rcb[0]?.value).toBe("rcb-ii");

    const dxd = searchFilterEntries(entries, "dxd", null);
    expect(dxd[0]?.category).toBe("payload");
    expect(dxd[0]?.value).toBe("dxd");
  });

  it("finds scope toggles, clinical signals, and category drill shortcuts", () => {
    const conflicts = searchFilterEntries(entries, "conflict", null);
    expect(conflicts.some(e => e.category === "scope" && e.scopeKey === "conflict")).toBe(true);

    const safety = searchFilterEntries(entries, "safety", null);
    expect(safety.some(e => e.category === "signal" && e.value === "safety")).toBe(true);
    expect(safety.some(e => e.category === "claimKind" && e.value === "safety")).toBe(true);

    const drugCat = searchFilterEntries(entries, "drug", null);
    expect(drugCat[0]?.drillOnly).toBe(true);
    expect(drugCat[0]?.category).toBe("drug");
  });

  it("filters within a drilled category and marks active selections", () => {
    const cancers = searchFilterEntries(entries, "", "cancer");
    expect(cancers).toHaveLength(2);
    expect(cancers[0]?.active).toBe(true);

    const filteredDrugs = searchFilterEntries(entries, "sacit", "drug");
    expect(filteredDrugs).toHaveLength(1);
    expect(filteredDrugs[0]?.value).toBe("sacituzumab-govitecan");
  });
});

describe("FilterMenu transferability and quick views", () => {
  const presets: FilterPreset[] = [
    { id: "typed-transfer", title: "Typed transfer", params: { transfer: "typed" } },
    { id: "tnbc", title: "Breast · TNBC", params: { cancer: "breast-cancer", subtype: "triple-negative" } },
  ];
  const entries = buildAllFilterEntries(sampleFacets, { ...emptyActive, transfer: "contested" }, presets);

  it("offers typed and contested transfer toggles, marking the active one and clearing it on reselect", () => {
    const transfer = searchFilterEntries(entries, "", "transfer");
    expect(transfer.map(e => e.value)).toEqual(["typed", "contested"]);
    expect(transfer.find(e => e.value === "contested")).toMatchObject({ active: true, scopeKey: "transfer", scopeNext: undefined });
    expect(transfer.find(e => e.value === "typed")).toMatchObject({ active: false, scopeNext: "typed" });
  });
  it("finds transfer filters and quick views from the cross-category typeahead", () => {
    const hits = searchFilterEntries(entries, "contested", null);
    expect(hits.some(e => e.category === "transfer" && e.value === "contested")).toBe(true);
    // A quick view of the same name replaces every filter, so the additive filter ranks first.
    const withView = buildAllFilterEntries(sampleFacets, emptyActive, [
      ...presets,
      { id: "contested", title: "Contested assumptions", params: { transfer: "contested" } },
    ]);
    expect(searchFilterEntries(withView, "contested assump", null)[0]).toMatchObject({ category: "transfer" });
    const typed = searchFilterEntries(entries, "typed", null);
    expect(typed.some(e => e.category === "preset" && e.presetParams?.transfer === "typed")).toBe(true);
    expect(searchFilterEntries(entries, "transfer", null)[0]).toMatchObject({ drillOnly: true, category: "transfer" });
    expect(searchFilterEntries(entries, "", "preset").map(e => e.label)).toEqual(["Typed transfer", "Breast · TNBC"]);
  });
  it("adds no preset entries when none are given", () => {
    expect(buildAllFilterEntries(sampleFacets, emptyActive).some(e => e.category === "preset")).toBe(false);
  });
});
