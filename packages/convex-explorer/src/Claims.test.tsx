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
  key: "tnbc-residual/p66-cbc-withdrawal",
  group: "tnbc-residual",
  rev: "rev-1",
  sliceId: "tnbc-residual",
  claimId: "p66-cbc-withdrawal",
  statement: "In CBCSG010 (early TNBC), 25 of 610 randomly assigned women withdrew consent before starting treatment.",
  claimKind: "rate",
  cancer: "breast-cancer",
  subtypes: ["triple-negative"],
  settings: ["adjuvant", "post-neoadjuvant"],
  stages: ["III"],
  rcb: ["rcb-any", "rcb-ii"],
  drugs: ["sacituzumab-govitecan"],
  strategies: ["Adjuvant chemotherapy · CBCSG010 arms pooled"],
  targets: ["trop2"],
  payloads: ["sn-38"],
  endpoint: "invasive-disease-free-survival",
  signal: "conduct",
  isZeroCount: false,
  hasConflict: true,
  evidenceKey: "32275467/p66-cbc-withdrawal",
  pmid: "32275467",
  paperId: "paper-li-cbcsg010-2020",
  paperTitle: "CBCSG010 Phase III Trial",
  paperYear: 2020,
  openDefeatersCount: 1,
  defeaters: [
    {
      id: "p66-cbc-withdrawal-no-control",
      kind: "undercutting",
      status: "open",
      statement: "This estimate has no control group. The abstract describes 585 as randomised.",
    },
  ],
  evidenceBody: {
    kind: "observed-proportion",
    population: "Early triple-negative breast cancer after primary surgery in China",
    groups: [{ group: "both randomised groups combined", numerator: 25, denominator: 610 }],
    source: {
      section: "full-text",
      location: "Results, patient disposition",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7255982/",
      text: "Of the 610 randomly assigned patients, 25 withdrew consent before starting treatment.",
    },
    sourceConflict: {
      location: "Abstract, Results",
      text: "585 were randomly assigned to treatment.",
      note: "The body distinguishes all randomised women from those who started treatment.",
    },
  },
  body: {
    id: "p66-cbc-withdrawal",
    statement: "In CBCSG010 (early TNBC), 25 of 610 randomly assigned women withdrew consent before starting treatment.",
    kind: "rate",
  },
};

describe("claim card rendering", () => {
  it("renders clinical facets, strategy badges, study link, estimate, source conflict, and open defeaters", () => {
    const html = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(html).toContain("Breast cancer");
    expect(html).toContain("Triple-negative (TNBC)");
    expect(html).toContain("Post-neoadjuvant");
    expect(html).not.toContain("Adjuvant (all)");
    expect(html).toContain("Stage</strong> III");
    expect(html).toContain("RCB-II");
    expect(html).not.toContain("Any RCB");
    expect(html).toContain("Sacituzumab govitecan");
    expect(html).toContain("Adjuvant chemotherapy · CBCSG010 arms pooled");
    expect(html).toContain("TROP2");
    expect(html).toContain("SN-38 (TOP1 inhibitor)");
    expect(html).toContain("Invasive DFS (iDFS)");
    expect(html).toContain("CBCSG010 Phase III Trial (2020)");
    expect(html).toContain("PMID 32275467");
    expect(html).toContain("both randomised groups combined 25/610");
    expect(html).toContain("Source conflict");
    expect(html).toContain("The body distinguishes all randomised women from those who started treatment.");
    expect(html).toContain("585 were randomly assigned to treatment.");
    expect(html).toContain("1 open defeater");
    expect(html).toContain("This estimate has no control group.");
    expect(html).toContain("Trial conduct");
    expect(html).toContain('href="#/entity/paper-li-cbcsg010-2020"');
    expect(html).toContain('href="#/slices/tnbc-residual?kind=claim"');
  });
});
