import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { annotationsFor, preferred } from "./annotations";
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
  drugs: [{ value: "capecitabine", label: "Capecitabine", count: 95 }],
  targets: [{ value: "trop2", label: "TROP2", count: 39 }],
  payloads: [{ value: "sn-38", label: "SN-38 (TOP1 inhibitor)", count: 39 }],
  endpoints: [{ value: "invasive-disease-free-survival", label: "Invasive DFS (iDFS)", count: 187 }],
  claimKinds: [{ value: "translation", label: "Translation", count: 98 }],
};

const empiricalRow: ClaimRow = {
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
  drugs: ["capecitabine"],
  strategies: ["Adjuvant chemotherapy · CBCSG010 arms pooled"],
  targets: ["trop2"],
  payloads: ["sn-38"],
  endpoint: "invasive-disease-free-survival",
  signal: "conduct",
  isZeroCount: false,
  hasConflict: true,
  inDecision: false,
  decisions: [],
  premises: [],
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
  evidenceItems: [
    {
      resultId: "p66-cbc-withdrawal",
      key: "32275467/p66-cbc-withdrawal",
      rev: "ev-rev-1",
      pmid: "32275467",
      paperId: "paper-li-cbcsg010-2020",
      paperTitle: "CBCSG010 Phase III Trial",
      paperYear: 2020,
      hasConflict: true,
      inference: "single-arm",
      applicability: { neoadjuvantImmunotherapy: "Not recorded in trial." },
      body: {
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
    },
  ],
  evidenceBody: null,
  body: {
    id: "p66-cbc-withdrawal",
    statement: "In CBCSG010 (early TNBC), 25 of 610 randomly assigned women withdrew consent before starting treatment.",
    kind: "rate",
  },
};

const synthesisRow: ClaimRow = {
  ...empiricalRow,
  key: "breast-radiotherapy/brt-capecitabine-timing",
  group: "breast-radiotherapy",
  sliceId: "breast-radiotherapy",
  claimId: "brt-capecitabine-timing",
  statement: "For residual TNBC, concurrent vs sequential capecitabine with radiotherapy lacks randomized timing data.",
  claimKind: "translation",
  signal: "efficacy",
  hasConflict: false,
  inDecision: true,
  decisions: [{ sliceId: "breast-radiotherapy", id: "breast-radiotherapy-decision", title: "Radiotherapy after breast surgery" }],
  premises: [
    {
      id: "brt-no-randomized-timing-capecitabine",
      sliceId: "breast-radiotherapy",
      kind: "absence",
      statement: "No randomized comparison of concurrent versus sequential capecitabine with adjuvant breast radiotherapy.",
      evidenceCount: 0,
      searchesCount: 3,
      openDefeatersCount: 0,
      applicabilityNotes: [],
    },
    {
      id: "capecitabine-with-radiotherapy",
      sliceId: "tnbc-residual",
      kind: "safety",
      statement: "In a Turkish cohort, 8 of 95 patients had grade 3 dermatitis; Korean cohort 4-year DFS was 74.6% vs 63.7%.",
      evidenceCount: 2,
      searchesCount: 0,
      openDefeatersCount: 0,
      applicabilityNotes: ["Neoadjuvant Immunotherapy: Cohort excluded concurrent pembrolizumab."],
    },
  ],
  evidenceItems: [],
  evidenceKey: null,
  pmid: null,
  paperId: null,
  paperTitle: null,
  paperYear: null,
  openDefeatersCount: 0,
  defeaters: [],
  body: {
    id: "brt-capecitabine-timing",
    kind: "translation",
    assumption: "Neither observational cohort tested timing after neoadjuvant pembrolizumab.",
    searches: [
      {
        registry: "pubmed",
        on: "2026-12-11",
        found: 78,
        url: "https://pubmed.ncbi.nlm.nih.gov/?term=capecitabine",
        query: "breast AND capecitabine AND radiotherapy",
        reading: "No randomized timing trial found.",
      },
    ],
  },
};

describe("claim card rendering", () => {
  it("renders clinical facets, strategy badges, study link, estimate, applicability, source conflict, and open defeaters", () => {
    const html = renderToStaticMarkup(<ClaimCard row={empiricalRow} facets={facets} onFilter={() => {}} />);
    expect(html).toContain("Breast cancer");
    expect(html).toContain("Triple-negative (TNBC)");
    expect(html).toContain("Post-neoadjuvant");
    expect(html).not.toContain("Adjuvant (all)");
    expect(html).toContain("Stage</strong> III");
    expect(html).toContain("RCB-II");
    expect(html).not.toContain("Any RCB");
    expect(html).toContain("Capecitabine");
    expect(html).toContain("Adjuvant chemotherapy · CBCSG010 arms pooled");
    expect(html).toContain("CBCSG010 Phase III Trial (2020)");
    expect(html).toContain("PMID 32275467");
    expect(html).toContain("both randomised groups combined 25/610");
    expect(html).toContain("Not recorded in trial.");
    expect(html).toContain("Source conflict");
    expect(html).toContain("1 open defeater");
    expect(html).toContain("Trial conduct");
    expect(html).toContain("Read in article");
    expect(html.match(/Jump to passage/g)).toHaveLength(2);
    const entries = annotationsFor(empiricalRow);
    expect(entries.map(a => a.article)).toEqual(["32275467", "32275467"]);
    expect(entries[1]?.passage).toBe("p66-cbc-withdrawal~conflict");
  });

  it("renders decision-model links, exact claimId premises, premise conflict, extrapolation, assumption, and verified registry searches", () => {
    const richSynthesis: ClaimRow = {
      ...synthesisRow,
      premiseHasConflict: true,
      isExtrapolated: true,
      extrapolatedFrom: "Cross-trial extrapolation",
      decisions: [
        { sliceId: "breast-radiotherapy", id: "breast-radiotherapy-decision", title: "Radiotherapy after breast surgery" },
        { sliceId: "tnbc-residual", id: "tnbc-residual-decision", title: "Residual TNBC after surgery" },
      ],
      evidenceItems: [
        {
          resultId: "r-dispute",
          key: "123/r-dispute",
          rev: "ev-d",
          pmid: "123",
          paperTitle: "Lee et al. Cohort",
          paperYear: 2025,
          hasConflict: false,
          direction: "disputes",
          inference: "observational",
          body: { kind: "relative-effect", measure: "hazard-ratio", estimate: 0.91 },
        },
        {
          resultId: "",
          key: "",
          rev: "",
          hasConflict: false,
          direction: "supports",
          inference: "randomized-comparison",
          quoteLabel: "KEYNOTE-522 abstract",
          quoteUrl: "https://pubmed.ncbi.nlm.nih.gov/32101663/",
          quoteCheckedOn: "2026-12-12",
          quoteText: "Pathological complete response was assessed at surgery.",
          body: null,
        },
      ],
    };
    const html = renderToStaticMarkup(<ClaimCard row={richSynthesis} facets={facets} onFilter={() => {}} />);
    expect(html).toContain("Decision: Radiotherapy after breast surgery");
    expect(html).toContain("Decision: Residual TNBC after surgery");
    expect(html).toContain("Premise source conflict");
    expect(html).toContain("Extrapolated · Cross-trial extrapolation");
    expect(html).toContain("Built from 2 premises");
    expect(html).toContain("claimId=brt-no-randomized-timing-capecitabine");
    expect(html).toContain("cross-slice · tnbc-residual");
    expect(html).toContain("Cohort excluded concurrent pembrolizumab.");
    expect(html).toContain("Key assumption:");
    expect(html).toContain("Verified registry search (1)");
    expect(html).toContain("78 hits");
    expect(html).toContain("Open query ↗");
    expect(html).toContain("Disputes");
    expect(html.match(/Jump to passage/g)).toHaveLength(2);
    expect(preferred(annotationsFor(richSynthesis))?.article).toBe("32101663");
    expect(html).toContain("KEYNOTE-522 abstract");
    expect(html).toContain("Pathological complete response was assessed at surgery.");
  });
});
