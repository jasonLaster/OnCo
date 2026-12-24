import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ClaimRow, DecisionCardRow, DecisionReportRow, EntityDetail, HeadRow } from "../api";
import type { Annotation } from "../annotations";

vi.mock("convex/react", () => ({
  useQuery: () => undefined,
  useAction: () => async () => null,
}));

import { EvidenceCard } from "../Evidence";
import { ClaimCard } from "../Claims";
import { ArticleContent } from "./ArticleView";
import { DecisionReport } from "./DecisionReport";
import { EntityPaperResultsSection } from "./EntityResults";
import { Inspector } from "./Inspector";
import { PaperBackfillSection } from "./PaperBackfillSection";
import { ProtocolSummarySection } from "./V3Facets";
import { TrustLegendDialog } from "./TrustLegend";
import {
  isDisplayOnlyTrust,
  parseTrustLabel,
  parseTrustTier,
  TRUST_LABEL_META,
  TRUST_LEGEND_ORDER,
  TRUST_META,
} from "./trust";
import type { PaperBackfillRecord } from "./prototypeFeedback";

describe("shared trust vocabulary", () => {
  it("recognizes all 4 Rule Contract v0 tiers and never invents a tier when absent", () => {
    expect(parseTrustTier("checked")).toBe("checked");
    expect(parseTrustTier("quoted")).toBe("quoted");
    expect(parseTrustTier("inferred")).toBe("inferred");
    expect(parseTrustTier("rejected")).toBe("rejected");
    expect(parseTrustTier(undefined)).toBeNull();
    expect(parseTrustTier("unknown")).toBeNull();

    expect(isDisplayOnlyTrust("checked")).toBe(false);
    expect(isDisplayOnlyTrust("quoted")).toBe(true);
    expect(isDisplayOnlyTrust("inferred")).toBe(true);
    expect(isDisplayOnlyTrust("rejected")).toBe(true);
    expect(isDisplayOnlyTrust(null)).toBe(false);
    expect(TRUST_META.inferred.badge).toBe("Inferred · display-only");
  });
});

describe("PaperBackfillSection trust-tier visual distinction", () => {
  const mixedRecord: PaperBackfillRecord = {
    pmid: "19066607",
    pmcid: "PMC2744260",
    quotes: ["Median follow-up was 24 months.", "Age >= 65 | 40%", "ECOG 0 | 60%"],
    quoted: [
      { t: "a", f: "followUp", id: "a1", v: "24 months", q: 0, a: 1 },
      { t: "a", f: "dataCut", id: "a2", v: "2008-06-01", q: 0 },
      { t: "b", f: "baseline", v: "40%", q: 1, a: 1, arm: "Arm A", var: "Age >= 65", tbl: "Table 1" },
      { t: "b", f: "baseline", v: "60%", q: 2, arm: "Arm A", var: "ECOG 0", tbl: "Table 1" },
    ],
    inferred: [],
  };

  it("distinguishes unaudited Quoted from paper (is-proposed) from Audited (is-decided) and labels each baseline row", () => {
    const html = renderToStaticMarkup(<PaperBackfillSection pmid="19066607" initialRecord={mixedRecord} />);
    expect(html).toContain('data-trust="checked"');
    expect(html).toContain('data-trust="quoted"');
    expect(html).toContain("v3-chip is-decided");
    expect(html).toContain("v3-chip is-proposed");
    expect(html).toContain("display-only quoted extractions");
    expect(html).toContain('<th scope="col">Trust</th>');
    expect(html).toContain(">checked<");
    expect(html).toContain(">quoted<");
  });
});

describe("Inspector and ArticleView trust propagation", () => {
  const claimRow: ClaimRow = {
    kind: "claim",
    key: "claim:demo/c1",
    rev: "r1",
    body: { id: "c1" },
    sliceId: "demo",
    claimId: "c1",
    statement: "Demo claim with quoted finding and scoped defeater.",
    claimKind: "effect",
    cancer: "breast-cancer",
    subtypes: [],
    settings: [],
    stages: [],
    rcb: [],
    drugs: [],
    strategies: [],
    targets: [],
    payloads: [],
    endpoint: "pfs",
    signal: "efficacy",
    isZeroCount: false,
    hasConflict: false,
    inDecision: false,
    decisions: [],
    premises: [],
    evidenceKey: null,
    pmid: "28106903",
    paperId: "paper-28106903",
    paperTitle: "Demo Trial",
    paperYear: 2017,
    openDefeatersCount: 1,
    defeaters: [
      {
        id: "def-1",
        kind: "undercutting",
        status: "open",
        statement: "Applies only after prior checkpoint therapy.",
        appliesWhen: {
          id: "rule-def-1",
          subject: { kind: "doubt", id: "def-1" },
          statedAs: "required",
          criterion: { atom: "dimension", dimension: "priorIo", values: ["yes"] },
          reach: { kind: "all" },
          source: { kind: "authored-judgement", note: "Protocol review" },
          trust: "quoted",
          lost: [],
        },
      },
    ],
    evidenceItems: [
      {
        resultId: "r-quoted",
        key: "paper-result:28106903:r-quoted",
        rev: "rev1",
        pmid: "28106903",
        paperId: "paper-28106903",
        paperTitle: "Demo Trial",
        paperYear: 2017,
        hasConflict: false,
        direction: "supports",
        body: {
          id: "r-quoted",
          kind: "observed-proportion",
          trust: "quoted",
          endpoint: "Treatment >2 years",
          population: "Asian subpopulation",
          groups: [{ group: "Rd", numerator: 12, denominator: 36 }],
          source: { text: "12 of 36 patients were treated >2 years.", location: "p10" },
        },
      },
    ],
  };

  it("renders display-only trust badge on Inspector findings and scope trust on defeaters", () => {
    const html = renderToStaticMarkup(
      <Inspector
        row={claimRow}
        tab="evidence"
        full={false}
        onToggleFull={() => {}}
        onTabChange={() => {}}
      />,
    );
    expect(html).toContain('data-testid="finding-trust-badge"');
    expect(html).toContain("Quoted · display-only");
    expect(html).toContain('data-testid="defeater-scope-trust"');
    expect(html).toContain("Scope: quoted");
  });

  it("preserves display-only trust badge inside ArticleContent quote footer", () => {
    const ann: Annotation = {
      article: "28106903",
      passage: "r-quoted",
      conflict: false,
      source: { text: "12 of 36 patients were treated >2 years.", location: "p10" },
      item: claimRow.evidenceItems[0]!,
      claim: claimRow,
    };
    const html = renderToStaticMarkup(
      <ArticleContent
        article={null}
        active={ann}
        annotations={[ann]}
        onSelectAnnotation={() => {}}
        onRetry={() => {}}
      />,
    );
    expect(html).toContain('data-testid="article-trust-badge"');
    expect(html).toContain("Quoted · display-only");
  });
});

describe("EntityResults & EvidenceCard non-checked trust tiers", () => {
  const inferredRow: HeadRow = {
    kind: "paper-result",
    key: "paper-result:99999999:inf-1",
    rev: "r1",
    seq: 1,
    group: "99999999",
    body: {
      id: "inf-1",
      kind: "observed-proportion",
      trust: "inferred",
      endpoint: "Response rate",
      population: "Subgroup",
      groups: [{ group: "Arm A", numerator: 5, denominator: 20 }],
      source: { text: "Context text.", location: "Methods" },
    },
  };

  it("badges inferred paper results on both EntityResults and EvidenceCard", () => {
    const detail: EntityDetail = {
      entity: {
        entityId: "trial-demo",
        kind: "trial",
        name: "Demo Trial",
        tldr: "",
        hasFullText: false,
        resultCount: 1,
        conflictCount: 0,
        edgeCount: 0,
        tags: [],
      },
      payload: {},
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [inferredRow],
    };
    const entityHtml = renderToStaticMarkup(
      <EntityPaperResultsSection data={detail} selectedPmid="" onSelectPmid={() => {}} />,
    );
    expect(entityHtml).toContain('data-trust="inferred"');
    expect(entityHtml).toContain('data-testid="result-trust-badge"');
    expect(entityHtml).toContain("Inferred · display-only");

    const cardHtml = renderToStaticMarkup(<EvidenceCard row={inferredRow} />);
    expect(cardHtml).toContain('data-testid="result-trust-disclaimer"');
    expect(cardHtml).toContain("Inferred · display-only");
  });
});

describe("DecisionReport trust pills and tolerability source provenance", () => {
  const card: DecisionCardRow = {
    cardKey: "demo-decision/opt-a",
    decisionId: "demo-decision",
    optionId: "opt-a",
    sliceId: "demo",
    label: "Option A",
    shortName: "Option A",
    studyLabel: "DEMO-1",
    comparisonLabel: "vs Control",
    comparisonMode: "controlled",
    tier: "moderate",
    tierDisplay: "moderate",
    tierRule: "strongest-argument-for",
    cardSummary: { text: "Summary", claims: [] },
    detailNarrative: { text: "Detail", claims: [] },
    branches: [{ cancer: "breast-cancer" }],
    appliesTo: ["Breast cancer"],
    intervention: ["Drug A"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [],
    openDefeaters: [
      {
        id: "open-quoted-doubt",
        kind: "undercutting",
        statement: "Unverified scope objection.",
        appliesWhen: {
          id: "rule-q",
          subject: { kind: "doubt", id: "open-quoted-doubt" },
          statedAs: "required",
          criterion: { atom: "dimension", dimension: "line", values: ["first"] },
          reach: { kind: "all" },
          source: { kind: "authored-judgement", note: "Draft" },
          trust: "quoted",
          lost: [],
        },
      },
    ],
    setAsideDoubts: [
      {
        id: "set-aside-1",
        kind: "undercutting",
        statement: "Prior IO objection set aside.",
        ruleId: "rule-checked",
        reason: "Applies only to prior IO.",
        witness: { ruleIds: ["rule-checked"], atoms: [] },
        source: { kind: "paper", ref: "PMID:40691143", path: "p", quote: "Excluded prior IO.", quoteSha256: "abc" },
      },
    ],
    tolerability: {
      standing: "manageable",
      pricedInBenefit: "priced-in-itt",
      claims: {
        favorable: [],
        manageable: [
          {
            claimId: "c-tox",
            statement: "Grade 3 fatigue occurred in 8%.",
            summary: "8% grade 3 fatigue",
            tier: "moderate",
            category: "uncomfortable-manageable",
            standing: "manageable",
            pricedInBenefit: "priced-in-itt",
            trust: "checked",
            source: {
              ref: "PMID 38825627",
              url: "https://pubmed.ncbi.nlm.nih.gov/38825627/",
              quote: "Grade 3 fatigue was reported in 8% of patients.",
              quoteSha256: "def",
            },
          },
        ],
        tolerability: [],
        severeHarm: [],
      },
      quotedClaims: [],
      patientRiskWitnesses: [],
    },
    papers: [],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
  };

  const report: DecisionReportRow = {
    decisionId: "demo-decision",
    sliceId: "demo",
    cancer: "breast-cancer",
    title: "Demo Decision",
    questionTitle: "Demo Decision?",
    situation: { cancer: "breast-cancer" },
    situationText: "Breast cancer",
    cancerParents: {},
    narrativeStatus: "compiled",
    lede: { text: "Lede", claims: [] },
    comparabilityMode: "controlled" as never,
    comparabilityHeadline: "Headline",
    comparabilityNarrative: { text: "Narrative", claims: [] },
    comparators: [],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "g1", label: "Options", options: ["opt-a"] }],
    questions: [],
    visitPrompt: "Ask.",
    toolQuestions: [],
    notes: [],
    keyClaimIds: [],
    optionCount: 1,
    cards: [card],
  };

  it("renders checked trust pill on set-aside doubts, scope trust on open defeaters, and source quote on tolerability", () => {
    const html = renderToStaticMarkup(<DecisionReport report={report} selectedOptionId="opt-a" />);
    expect(html).toContain('data-testid="set-aside-trust"');
    expect(html).toContain('data-testid="open-defeater-trust"');
    expect(html).toContain('data-testid="tolerability-source"');
    expect(html).toContain("Grade 3 fatigue was reported in 8% of patients.");
    expect(html).toContain("https://pubmed.ncbi.nlm.nih.gov/38825627/");
  });
});

describe("ProtocolSummarySection provenance badge", () => {
  it("renders Source-quoted provenance chip when sourceCount > 0 and omits it when sourceCount === 0", () => {
    const withSources = renderToStaticMarkup(
      <ProtocolSummarySection
        payload={{
          protocolSummaries: [
            {
              specId: "s1",
              authorityKind: "randomized-protocol",
              gateStrength: "trial-eligibility",
              sourceCount: 3,
            },
          ],
        }}
      />,
    );
    expect(withSources).toContain('data-testid="protocol-summary-provenance"');
    expect(withSources).toContain("Source-quoted");

    const withoutSources = renderToStaticMarkup(
      <ProtocolSummarySection
        payload={{
          protocolSummaries: [
            {
              specId: "s2",
              authorityKind: "randomized-protocol",
              gateStrength: "trial-eligibility",
              sourceCount: 0,
            },
          ],
        }}
      />,
    );
    expect(withoutSources).not.toContain('data-testid="protocol-summary-provenance"');
  });
});

describe("Legacy EvidenceCard & Claims.tsx trust pills (EXP-TRUST-LEGACY)", () => {
  it("parses all 5 canonical trust labels and never invents a label when absent", () => {
    for (const label of TRUST_LEGEND_ORDER) {
      expect(parseTrustLabel(label)).toBe(label);
    }
    expect(parseTrustLabel(undefined)).toBeNull();
    expect(parseTrustLabel(null)).toBeNull();
    expect(parseTrustLabel("verified")).toBeNull();
    expect(isDisplayOnlyTrust("withheld")).toBe(true);
    expect(isDisplayOnlyTrust("checked")).toBe(false);
  });

  it("renders canonical trust pills on EvidenceCard for explicit trust tiers and omits pills when trust is absent", () => {
    for (const tier of TRUST_LEGEND_ORDER) {
      const row: HeadRow = {
        kind: "paper-result",
        key: `paper-result:12345:${tier}`,
        rev: "r1",
        seq: 1,
        group: "12345",
        body: {
          id: `res-${tier}`,
          kind: "observed-proportion",
          trust: tier,
          endpoint: "Response rate",
          population: "Demo cohort",
          groups: [{ group: "Arm A", numerator: 4, denominator: 10 }],
          source: { text: "4 of 10 patients responded.", location: "Results" },
        },
      };
      const html = renderToStaticMarkup(<EvidenceCard row={row} />);
      expect(html).toContain(`data-trust="${tier}"`);
      expect(html).toContain(TRUST_LABEL_META[tier].badge);
      expect(html).toContain('aria-haspopup="dialog"');
    }

    const noTrustRow: HeadRow = {
      kind: "paper-result",
      key: "paper-result:12345:none",
      rev: "r1",
      seq: 2,
      group: "12345",
      body: {
        id: "res-none",
        kind: "observed-proportion",
        endpoint: "Response rate",
        population: "Demo cohort",
        groups: [{ group: "Arm A", numerator: 4, denominator: 10 }],
        source: { text: "4 of 10 patients responded.", location: "Results" },
      },
    };
    const noTrustHtml = renderToStaticMarkup(<EvidenceCard row={noTrustRow} />);
    expect(noTrustHtml).not.toContain('data-testid="result-trust-badge"');
    expect(noTrustHtml).not.toContain('data-testid="quoted-result-badge"');
    expect(noTrustHtml).not.toContain('data-trust="checked"');
  });

  it("renders scope trust pill on defeater EvidenceCard rows carrying appliesWhen.trust", () => {
    const defeaterRow: HeadRow = {
      kind: "defeater",
      key: "defeater:demo/d1",
      rev: "r1",
      seq: 3,
      group: "demo",
      body: {
        id: "d1",
        kind: "undercutting",
        statement: "Applies only to prior-IO patients.",
        appliesWhen: { trust: "quoted" },
      },
    };
    const html = renderToStaticMarkup(<EvidenceCard row={defeaterRow} />);
    expect(html).toContain('data-testid="evidence-scope-trust-badge"');
    expect(html).toContain('data-trust="quoted"');
    expect(html).toContain("Scope: quoted");
  });

  it("renders canonical trust pills on legacy ClaimCard evidence rows and defeaters without inventing missing tiers", () => {
    const legacyClaim: ClaimRow = {
      kind: "claim",
      key: "claim:legacy/c1",
      rev: "r1",
      body: { id: "c1" },
      sliceId: "legacy",
      claimId: "c1",
      statement: "Legacy claim card trust check.",
      claimKind: "effect",
      cancer: "breast-cancer",
      subtypes: [],
      settings: [],
      stages: [],
      rcb: [],
      drugs: [],
      strategies: [],
      targets: [],
      payloads: [],
      endpoint: "pfs",
      signal: "efficacy",
      isZeroCount: false,
      hasConflict: false,
      inDecision: false,
      decisions: [],
      premises: [],
      evidenceKey: null,
      pmid: "28106903",
      paperId: "paper-28106903",
      paperTitle: "Legacy Trial",
      paperYear: 2017,
      openDefeatersCount: 1,
      defeaters: [
        {
          id: "def-legacy",
          kind: "undercutting",
          status: "open",
          statement: "Applies only to prior-IO subgroup.",
          appliesWhen: {
            id: "rule-legacy",
            subject: { kind: "doubt", id: "def-legacy" },
            statedAs: "required",
            criterion: { atom: "dimension", dimension: "priorIo", values: ["yes"] },
            reach: { kind: "all" },
            source: { kind: "authored-judgement", note: "Protocol review" },
            trust: "inferred",
            lost: [],
          },
        },
      ],
      evidenceItems: [
        {
          resultId: "r-rejected",
          key: "paper-result:28106903:r-rejected",
          rev: "rev1",
          pmid: "28106903",
          paperId: "paper-28106903",
          paperTitle: "Legacy Trial",
          paperYear: 2017,
          hasConflict: false,
          direction: "supports",
          body: {
            id: "r-rejected",
            kind: "observed-proportion",
            trust: "rejected",
            endpoint: "ORR",
            population: "Subgroup",
            groups: [{ group: "Arm A", numerator: 3, denominator: 15 }],
            source: { text: "3 of 15 responded.", location: "Results" },
          },
        },
      ],
    };

    const html = renderToStaticMarkup(<ClaimCard row={legacyClaim} onFilter={() => {}} />);
    expect(html).toContain('data-testid="claim-evidence-trust-badge"');
    expect(html).toContain('data-trust="rejected"');
    expect(html).toContain("Rejected · excluded");
    expect(html).toContain('data-testid="claim-evidence-trust-note"');
    expect(html).toContain('data-testid="claim-defeater-scope-trust"');
    expect(html).toContain("Scope: inferred");
    // Claim body itself carries no `trust` field, so no claim-level badge is invented.
    expect(html).not.toContain('data-testid="claim-trust-badge"');
  });
});

describe("Plain-language TrustLegendDialog", () => {
  it("explains all 5 canonical trust labels in plain English with ARIA dialog semantics and house-style copy", () => {
    const html = renderToStaticMarkup(
      <TrustLegendDialog open activeTier="withheld" onClose={() => {}} />,
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('data-testid="trust-legend-dialog"');
    expect(html).toContain("What these trust labels mean");
    expect(html).toContain('data-trust="withheld" data-active="true"');

    for (const tier of TRUST_LEGEND_ORDER) {
      const meta = TRUST_LABEL_META[tier];
      expect(html).toContain(meta.label);
      expect(html).toContain(meta.plainLanguage);
      // Enforce docs/HOUSE-STYLE.md: no em dashes or en dashes in plain-language copy.
      expect(meta.plainLanguage).not.toMatch(/[—–]/);
      expect(meta.usageNote).not.toMatch(/[—–]/);
    }
    // Honest about automated check vs clinician review.
    expect(html).toContain("not a review by a clinician");
  });

  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(<TrustLegendDialog open={false} onClose={() => {}} />);
    expect(html).toBe("");
  });
});
