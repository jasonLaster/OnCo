import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClaimCard } from "./Claims";
import type { ClaimFacets, ClaimRow } from "./api";

const facets: ClaimFacets = {
  cancers: [{ value: "breast-cancer", label: "Breast cancer", count: 4304 }],
  subtypes: [{ value: "triple-negative", label: "Triple-negative (TNBC)", count: 1776 }],
  settings: [
    { value: "adjuvant", label: "Adjuvant (all)", count: 2630 },
    { value: "post-neoadjuvant", label: "Post-neoadjuvant", count: 1029 },
  ],
  stages: [{ value: "III", label: "Stage III", count: 2036 }],
  rcb: [
    { value: "rcb-any", label: "Any RCB / residual disease", count: 210 },
    { value: "rcb-ii", label: "RCB-II", count: 210 },
  ],
  drugs: [{ value: "sacituzumab-govitecan", label: "Sacituzumab govitecan", count: 39 }],
  targets: [{ value: "trop2", label: "TROP2", count: 39 }],
  payloads: [{ value: "sn-38", label: "SN-38 (TOP1 inhibitor)", count: 39 }],
  endpoints: [{ value: "invasive-disease-free-survival", label: "Invasive DFS (iDFS)", count: 187 }],
  claimKinds: [{ value: "absence", label: "Absence", count: 163 }],
};

const row: ClaimRow = {
  kind: "claim",
  key: "breast-tnbc/no-reported-rct-adjuvant-adc-in-residual-tnbc",
  group: "breast-tnbc",
  rev: "rev-1",
  sliceId: "breast-tnbc",
  claimId: "no-reported-rct-adjuvant-adc-in-residual-tnbc",
  statement: "No randomized trial has reported an ADC after surgery for residual TNBC.",
  claimKind: "absence",
  cancer: "breast-cancer",
  subtypes: ["triple-negative"],
  settings: ["adjuvant", "post-neoadjuvant"],
  stages: ["III"],
  rcb: ["rcb-any", "rcb-ii"],
  drugs: ["sacituzumab-govitecan"],
  targets: ["trop2"],
  payloads: ["sn-38"],
  endpoint: "invasive-disease-free-survival",
  body: {
    id: "no-reported-rct-adjuvant-adc-in-residual-tnbc",
    statement: "No randomized trial has reported an ADC after surgery for residual TNBC.",
    kind: "absence",
  },
};

describe("claim card rendering", () => {
  it("renders clinical, stage, RCB, drug, target, payload, and endpoint facet badges", () => {
    const html = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(html).toContain("Breast cancer");
    expect(html).toContain("Triple-negative (TNBC)");
    expect(html).toContain("Post-neoadjuvant");
    expect(html).not.toContain("Adjuvant (all)");
    expect(html).toContain("Stage</strong> III");
    expect(html).toContain("RCB-II");
    expect(html).not.toContain("Any RCB");
    expect(html).toContain("Sacituzumab govitecan");
    expect(html).toContain("TROP2");
    expect(html).toContain("SN-38 (TOP1 inhibitor)");
    expect(html).toContain("Invasive DFS (iDFS)");
    expect(html).toContain('href="#/slices/breast-tnbc?kind=claim"');
    expect(html).toContain('href="#/entity/sacituzumab-govitecan"');
  });
});
