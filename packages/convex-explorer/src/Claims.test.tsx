import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { annotationsFor, preferred } from "./annotations";
import { ClaimCard, COMPOSED_NOTE, ComposedEstimates, TransferabilityBridge, bridgeAnchor } from "./Claims";
import type { ClaimCompositionSummary, ClaimFacets, ClaimRow } from "./api";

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
      statement: "This estimate has no control group.",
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
  it("renders clinical facets, strategy badges, study link, estimate, applicability, source conflict, and a design defeater", () => {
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
    expect(html).toContain("both randomised groups combined 25/610 (4.1%)");
    expect(html).toContain("Not recorded in trial.");
    expect(html).toContain("Source conflict");
    // "No control group" is a property of the design, shown as a badge, not as an open dispute.
    expect(html).toContain("No control group");
    expect(html).not.toContain("1 open defeater");
    expect(html).toContain("Design limitation");
    expect(html).toContain("Source conflict · Analysis set");
    expect(html).toContain('<mark class="diff-token">');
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
    expect(html).toContain("Key assumption");
    expect(html).toContain("Logged registry search (1) · last checked 2026-12-11");
    // Translation cards show premises and searches open, and explain the missing article.
    expect(html.match(/<details class="disclosure-block " open="">/g)).toHaveLength(2);
    expect(html).toContain("78 hits");
    expect(html).toContain("Open query ↗");
    expect(html).toContain("Disputes");
    expect(html.match(/Jump to passage/g)).toHaveLength(2);
    expect(preferred(annotationsFor(richSynthesis))?.article).toBe("32101663");
    expect(html).toContain("KEYNOTE-522 abstract");
    expect(html).toContain("Pathological complete response was assessed at surgery.");
  });
});

const adauraItem = (
  id: string,
  paper: 1 | 2,
  body: Record<string, unknown>,
  extra: Partial<ClaimRow["evidenceItems"][number]> = {},
): ClaimRow["evidenceItems"][number] => ({
  resultId: id,
  key: (paper === 1 ? "42732874/" : "37272535/") + id,
  rev: "r",
  pmid: paper === 1 ? "42732874" : "37272535",
  paperId: paper === 1 ? "paper-adaura-2026" : "paper-adaura-2023",
  paperTitle: paper === 1 ? "ADAURA eight-year update" : "Overall Survival with Osimertinib",
  paperYear: paper === 1 ? 2026 : 2023,
  hasConflict: false,
  direction: "supports",
  inference: "randomized-subgroup",
  body: {
    endpoint: "Overall survival",
    population: "Resected EGFR-mutant stage II to IIIA NSCLC",
    groupBasis: "assigned-treatment",
    ...body,
  } as ClaimRow["evidenceItems"][number]["body"],
  ...extra,
});

const adaura: ClaimRow = {
  ...empiricalRow,
  key: "nsclc-resected/nsclc-osimertinib-os-egfr-stage-ii-iiia",
  sliceId: "nsclc-resected",
  claimId: "nsclc-osimertinib-os-egfr-stage-ii-iiia",
  claimKind: "effect",
  signal: "efficacy",
  statement: "In stage II to IIIA, 5-year overall survival was 85% with osimertinib and 73% with placebo.",
  cancer: "nsclc",
  subtypes: [],
  settings: ["first-line", "metastatic", "metastatic-first-line"],
  rcb: [],
  stages: [],
  targets: [],
  payloads: [],
  drugs: ["carboplatin", "osimertinib"],
  strategies: ["Durvalumab · consolidation-after-chemoradiotherapy", "Focus4 registration"],
  hasConflict: false,
  defeaters: [
    {
      id: "d1",
      kind: "undercutting",
      status: "residual",
      statement: "Overall survival follow-up was ongoing. Few deaths had occurred.",
    },
  ],
  openDefeatersCount: 0,
  evidenceItems: [
    adauraItem(
      "os-hr-2026",
      1,
      { kind: "relative-effect", measure: "hazard-ratio", estimate: 0.53, group: "Osimertinib", referenceGroup: "Placebo", analysis: "post-hoc", confidenceInterval: { levelPercent: 95, lower: 0.38, upper: 0.75 } },
      {
        applicability: {
          immature: "The interim analysis; the final analysis reports the same comparison.",
          superseded: "The interim analysis; the final analysis reports the same comparison.",
          imprecise: "Overall survival follow-up was ongoing. Few deaths had occurred.",
        },
      },
    ),
    adauraItem("os-8y-2026", 1, { kind: "landmark-rate", landmark: { value: 8, unit: "years" }, groups: [{ group: "Osimertinib", percent: 74 }, { group: "Placebo", percent: 58 }] }),
    adauraItem("os-hr-2023", 2, { kind: "relative-effect", measure: "hazard-ratio", estimate: 0.49, group: "Osimertinib", referenceGroup: "Placebo", analysis: "secondary", hypothesisTest: { pValue: 0.001, relation: "less-than" } }),
    adauraItem("os-5y-2023", 2, { kind: "landmark-rate", landmark: { value: 5, unit: "years" }, groups: [{ group: "Osimertinib", percent: 85 }, { group: "Placebo", percent: 73 }] }),
  ],
};

describe("scannable claim cards", () => {
  const html = renderToStaticMarkup(<ClaimCard row={adaura} facets={facets} onFilter={() => {}} />);
  it("prints each study, population and direction once and collapses the rest behind a disclosure", () => {
    expect(html.match(/>ADAURA eight-year update/g)).toHaveLength(1); // plus the Read button tooltip
    expect(html.match(/Overall Survival with Osimertinib/g)).toHaveLength(1);
    expect(html.match(/Resected EGFR-mutant stage II to IIIA NSCLC/g)).toHaveLength(2);
    expect(html.match(/>Supports</g)).toHaveLength(2);
    expect(html).toContain("Show 1 more evidence row from this study");
    expect(html).toContain("Show 1 more study (2 results)");
    // Every block says what it measures.
    expect(html).toContain("Overall survival · Post hoc analysis");
    expect(html).toContain("Overall survival · At 8 years");
    expect(html).toContain("Overall survival · At 5 years");
    expect(html).toContain("Randomized subgroup");
  });
  it("merges identical notes under both labels and drops a note a defeater already says", () => {
    expect(html).toContain("Immature data · Superseded");
    expect(html.match(/The interim analysis; the final analysis reports the same comparison\./g)).toHaveLength(1);
    expect(html.match(/Overall survival follow-up was ongoing\. Few deaths had occurred\./g)).toHaveLength(1);
    expect(html).toContain("Accepted limitation");
    expect(html).not.toContain("Residual");
  });
  it("merges compound settings, humanises slug strategies and hides registration bookkeeping", () => {
    expect(html).toContain("Metastatic first line");
    expect(html).not.toMatch(/Setting<\/strong> First line/);
    expect(html).toContain("Durvalumab · consolidation after chemoradiotherapy");
    expect(html).not.toContain("Focus4 registration");
  });
  it("points Inspect at the intervention drug, not an alphabetical comparator", () => {
    expect(html).toContain("Inspect Osimertinib →");
    const explicit = renderToStaticMarkup(
      <ClaimCard
        row={{ ...adaura, drugs: ["carboplatin", "durvalumab"], interventionDrugs: ["durvalumab"], comparatorDrugs: ["carboplatin"] }}
        facets={facets}
        onFilter={() => {}}
      />,
    );
    expect(explicit).toContain("Inspect Durvalumab →");
    expect(explicit).toContain('<span class="facet-vs">vs</span>');
    expect(explicit.indexOf("is-intervention")).toBeLessThan(explicit.indexOf("is-comparator"));
  });
  it("counts only substantive open defeaters and explains a card with no article", () => {
    const row: ClaimRow = {
      ...synthesisRow,
      substantiveOpenDefeatersCount: 2,
      isSingleArmDesign: false,
      defeaters: [
        { id: "a", kind: "undermining", status: "open", statement: "The study took place in Asia." },
        { id: "b", kind: "undercutting", status: "open", statement: "Crossover after progression." },
      ],
    };
    const out = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(out).toContain("2 open defeaters");
    expect(out).not.toContain("No control group");
    expect(out).not.toContain("disabled");
    expect(out).toContain("No article of its own: this claim is reasoned from 2 premises and logged searches.");
  });
  it("keeps bundled multi-sentence -no-control defeaters counted as open objections (Audit 07 S4)", () => {
    const row: ClaimRow = {
      ...empiricalRow,
      hasConflict: false,
      substantiveOpenDefeatersCount: undefined,
      defeaters: [
        {
          id: "p62-mibg-all-no-control",
          kind: "undercutting",
          status: "open",
          statement:
            "This estimate has no control group. Investigators attributed a fatal case of acute myeloid leukaemia and a fatal case of myelodysplastic syndrome to late radiation toxicity.",
        },
      ],
    };
    const out = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(out).toContain("No control group");
    expect(out).toContain("1 open defeater");
    expect(out).not.toContain("Design limitation");
  });
  it("uses plain labels for inference and source quotes", () => {
    const row: ClaimRow = {
      ...adaura,
      evidenceItems: [
        adauraItem("rate", 1, {
          kind: "observed-proportion",
          groups: [{ group: "All", numerator: 58, denominator: 297 }],
          source: { section: "abstract", text: "58 of 297 patients" },
        }, { inference: "rate-description" }),
      ],
    };
    const out = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(out).toContain("Observed rate");
    expect(out).toContain("Source quote (abstract)");
    expect(out).toContain("All 58/297 (19.5%)");
    expect(out).not.toContain("Verbatim");
  });
});

const carryOver: ClaimRow = {
  ...synthesisRow,
  key: "tnbc-residual/capecitabine-effect-carries-over-after-io",
  group: "tnbc-residual",
  sliceId: "tnbc-residual",
  claimId: "capecitabine-effect-carries-over-after-io",
  statement: "Capecitabine's survival benefit in residual TNBC is carried over to people who had neoadjuvant pembrolizumab.",
  isExtrapolated: true,
  extrapolatedFrom: "Cross-trial extrapolation",
  inDecision: false,
  decisions: [],
  premises: [
    {
      id: "capecitabine-dfs-residual-tnbc-without-io",
      sliceId: "tnbc-residual",
      kind: "effect",
      statement: "In CREATE-X, capecitabine lowered the hazard of disease-free survival events in residual TNBC.",
      evidenceCount: 1,
      searchesCount: 0,
      openDefeatersCount: 0,
      applicabilityNotes: [],
    },
  ],
  body: { id: "capecitabine-effect-carries-over-after-io", kind: "translation" },
  hasTypedAssumptions: true,
  assumptions: [
    {
      id: "ratio-holds-after-io",
      kind: "effect-homogeneity",
      statement: "Capecitabine's relative effect measured after chemotherapy alone holds after chemotherapy with pembrolizumab.",
      from: ["capecitabine-os-residual-tnbc-without-io", "capecitabine-dfs-residual-tnbc-without-io"],
      bridges: ["neoadjuvantImmunotherapy"],
      carries: "relative-effect",
      failsTo: "no-effect",
      status: "contested",
      untestedPer: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      sourceSummary: "Residual TNBC after neoadjuvant chemotherapy alone",
      targetSummary: "Residual TNBC after neoadjuvant chemotherapy with pembrolizumab",
    },
    {
      id: "dfs-benefit-points-to-survival",
      kind: "endpoint-equivalence",
      statement: "The disease-free survival premise is read for the direction of capecitabine's effect on survival only.",
      from: ["capecitabine-dfs-residual-tnbc-without-io"],
      bridges: ["endpoint"],
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      status: "unchallenged",
      warrant: ["dfs-os-surrogacy-tnbc"],
      parameter: { value: 0.8, unit: "ratio", basis: "expert-judgement", note: "Illustrative parameter for the test." },
    },
  ],
};

const composition: ClaimCompositionSummary = {
  inputId: "capecitabine-rcb2-efs-36m-composed",
  label: "KEYNOTE-522 75.7% × CREATE-X 0.58 → 85.1%",
  endpoint: "event-free-survival",
  timeOrigin: "randomization",
  landmarkValue: 36,
  landmarkUnit: "months",
  baselineClaimId: "residual-after-io-prognosis",
  baselineGroup: "KEYNOTE-522 pembrolizumab arm, RCB-II",
  baselinePercent: 75.7,
  centralPercent: 85.1,
  standing: "contested",
  scenarios: [
    { label: "Central", valuePercent: 85.1, kind: "central" },
    {
      label: "Capecitabine has no effect after immunotherapy",
      valuePercent: 75.7,
      kind: "assumption-fails",
      assumption: { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
    },
    { label: "Hazard ratio at its upper limit (0.87)", valuePercent: 78.5, kind: "ci-upper" },
    { label: "Hazard ratio at its lower limit (0.39)", valuePercent: 89.7, kind: "ci-lower" },
  ],
};

const strip = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("transferability bridge", () => {
  const html = renderToStaticMarkup(<ClaimCard row={carryOver} facets={facets} onFilter={() => {}} />);
  const plain = strip(html);
  it("summarises the bridge by its weakest assumption and labels each one", () => {
    expect(html).toContain('aria-label="Transferability bridge"');
    expect(html).toContain('class="transfer-bridge is-contested"');
    expect(plain).toContain("Transferability bridge Contested 2 typed assumptions · 1 contested · 1 unchallenged");
    expect(html).toContain('<span class="badge transfer-status is-contested">Contested</span>');
    expect(html).toContain('<span class="badge transfer-status is-unchallenged">Unchallenged</span>');
  });
  it("draws the source and target of the carried estimate", () => {
    expect(html).toContain(
      'title="Residual TNBC after neoadjuvant chemotherapy alone → Residual TNBC after neoadjuvant chemotherapy with pembrolizumab"',
    );
    expect(plain).toMatch(
      /From Residual TNBC after neoadjuvant chemotherapy alone → carried to To Residual TNBC after neoadjuvant chemotherapy with pembrolizumab/,
    );
    // An assumption without summaries draws no line.
    expect(html.match(/class="transfer-line"/g)).toHaveLength(1);
  });
  it("shows kind, scale, bridged differences and failure in words", () => {
    for (const chip of [
      "Effect homogeneity",
      "Carries relative effect",
      "Bridges: neoadjuvant immunotherapy",
      "If wrong: no effect",
      "Endpoint equivalence",
      "Carries direction only",
      "Bridges: endpoint",
      "If wrong: source does not apply",
    ])
      expect(html).toContain(">" + chip + "</span>");
    expect(html).not.toContain("effect-homogeneity<");
    expect(html).toContain("Capecitabine&#x27;s relative effect measured after chemotherapy alone holds");
  });
  it("links the absence claim, premises and warrants to the claims list", () => {
    expect(html).toContain(
      'href="/claims?claimId=no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"',
    );
    expect(plain).toContain("Untested: no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab →");
    expect(html).toContain('href="/claims?claimId=capecitabine-os-residual-tnbc-without-io"');
    expect(html).toContain('href="/claims?claimId=dfs-os-surrogacy-tnbc"');
    // A premise on the card lends its statement as the link's tooltip.
    expect(html).toContain(
      'title="In CREATE-X, capecitabine lowered the hazard of disease-free survival events in residual TNBC."',
    );
    expect(plain).toContain("Sets 0.8 ratio · Expert judgement");
  });
  it("replaces the generic extrapolation pill with one that points at the bridge", () => {
    expect(html).not.toContain("Extrapolated · Cross-trial extrapolation");
    expect(html).toContain(">Typed transfer (2)</button>");
    expect(html).toContain('class="badge badge-button badge-transfer is-contested"');
    expect(html).toContain('id="' + bridgeAnchor(carryOver) + '"');
    expect(bridgeAnchor(carryOver)).toBe("transfer-tnbc-residual-capecitabine-effect-carries-over-after-io");
  });
  it("shows a single assumption's status once, in the header", () => {
    const one = renderToStaticMarkup(
      <ClaimCard
        row={{ ...carryOver, assumptions: [{ ...carryOver.assumptions![0]!, status: "qualified" }] }}
        facets={facets}
        onFilter={() => {}}
      />,
    );
    expect(one).toContain('class="transfer-bridge is-qualified"');
    expect(one.match(/>Qualified</g)).toHaveLength(1);
    expect(strip(one)).toContain("1 typed assumption ");
    expect(one).toContain(">Typed transfer (1)</button>");
  });
});

describe("composed estimate", () => {
  const row: ClaimRow = { ...carryOver, compositions: [composition] };
  const html = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
  const plain = strip(html);
  it("names what it estimates and how it stands", () => {
    expect(html).toContain('aria-label="Composed estimate: KEYNOTE-522 75.7% × CREATE-X 0.58 → 85.1%"');
    expect(html).toContain('<span class="badge composed-estimand">36-month event-free survival</span>');
    expect(html).toContain('<span class="badge transfer-status is-contested">Contested</span>');
    expect(plain).toContain("KEYNOTE-522 75.7% × CREATE-X 0.58 → 85.1%");
  });
  it("leads with the baseline and the central figure, then every scenario", () => {
    expect(plain).toContain("Baseline 75.7% KEYNOTE-522 pembrolizumab arm, RCB-II");
    expect(plain).toContain("Central scenario 85.1% if every assumption holds · clock from randomization");
    expect(html).toContain('href="/claims?claimId=residual-after-io-prognosis"');
    expect(plain).toContain(" Central 85.1% ");
    expect(plain).not.toContain("Central Central");
    expect(plain).toContain("If an assumption fails Capecitabine has no effect after immunotherapy ratio-holds-after-io 75.7%");
    expect(plain).toContain("Hazard ratio at its upper limit (0.87) 78.5%");
    expect(plain).toContain("Hazard ratio at its lower limit (0.39) 89.7%");
    expect(plain).toContain("Across the ratio&#x27;s 95% confidence interval 78.5%–89.7%");
  });
  it("says it is a conditional scenario, not a measured rate", () => {
    expect(html).toContain(COMPOSED_NOTE);
    expect(COMPOSED_NOTE).toContain("not a directly measured trial rate");
  });
  it("marks a conditional standing in the qualified tone", () => {
    const conditional = renderToStaticMarkup(
      <ClaimCard row={{ ...row, compositions: [{ ...composition, standing: "conditional" }] }} facets={facets} onFilter={() => {}} />,
    );
    expect(conditional).toContain('class="composed-estimate is-qualified"');
    expect(conditional).toContain(">Conditional</span>");
  });
});

describe("editions without typed transferability", () => {
  it("render exactly as before when assumptions and compositions are absent or empty", () => {
    const legacy: ClaimRow = { ...synthesisRow, isExtrapolated: true, extrapolatedFrom: "Cross-trial extrapolation" };
    const before = renderToStaticMarkup(<ClaimCard row={legacy} facets={facets} onFilter={() => {}} />);
    const empty = renderToStaticMarkup(
      <ClaimCard
        row={{ ...legacy, hasTypedAssumptions: false, assumptions: [], compositions: [] }}
        facets={facets}
        onFilter={() => {}}
      />,
    );
    expect(empty).toBe(before);
    expect(before).toContain("Extrapolated · Cross-trial extrapolation");
    expect(before).toContain("Key assumption");
    expect(before).not.toContain("Transferability bridge");
    expect(before).not.toContain("Typed transfer");
    expect(before).not.toContain("Composed estimate");
  });
});

describe("what-if toggle on a composed estimate", () => {
  const row: ClaimRow = { ...carryOver, compositions: [composition] };
  it("offers one unpressed toggle per assumption whose failure is priced", () => {
    const html = renderToStaticMarkup(<ClaimCard row={row} facets={facets} onFilter={() => {}} />);
    expect(html).toContain('role="group" aria-label="What-if scenarios"');
    expect(html.match(/class="whatif-toggle"/g)).toHaveLength(1);
    expect(html).toContain('aria-pressed="false"');
    expect(strip(html)).toContain("What if ratio-holds-after-io fails?");
    expect(html).not.toContain("is-whatif");
  });
  it("shows the fallback against the struck central figure and highlights its row when the assumption is dropped", () => {
    const html = renderToStaticMarkup(<ComposedEstimates row={row} whatIf="ratio-holds-after-io" onWhatIf={() => {}} />);
    const plain = strip(html);
    expect(html).toContain('class="composed-estimate is-contested is-whatif"');
    expect(html).toContain('aria-pressed="true"');
    expect(plain).toContain("If ratio-holds-after-io fails 85.1% → 75.7% −9.4 points");
    expect(plain).toContain("Capecitabine has no effect after immunotherapy");
    expect(html).toContain('class="is-assumption-fails is-whatif-active"');
    expect(html).toContain('class="is-central is-whatif-dimmed"');
    expect(plain).toContain("Assumption ratio-holds-after-io dropped: 85.1% falls to 75.7%, −9.4 points.");
    // The note that this is a conditional scenario stays.
    expect(html).toContain(COMPOSED_NOTE);
  });
  it("renders no toggle without a handler, and ignores an assumption the composition does not price", () => {
    expect(renderToStaticMarkup(<ComposedEstimates row={row} />)).not.toContain("whatif-toggle");
    expect(renderToStaticMarkup(<ComposedEstimates row={row} whatIf="unknown" onWhatIf={() => {}} />)).not.toContain(
      "is-whatif",
    );
  });
  it("marks the dropped assumption in the bridge", () => {
    const html = renderToStaticMarkup(<TransferabilityBridge row={row} dropped="ratio-holds-after-io" />);
    expect(html).toContain('class="transfer-item is-contested is-dropped"');
    expect(html.match(/Dropped in what-if/g)).toHaveLength(1);
  });
});
