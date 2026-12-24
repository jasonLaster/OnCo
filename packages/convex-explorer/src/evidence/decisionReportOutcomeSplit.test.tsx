import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { DecisionCardRow, DecisionReportRow } from "../api";
import { DecisionReport } from "./DecisionReport";
import { BENEFIT_VERDICT_LABELS, CLINICIAN_REVIEW_NOTICE } from "./decisionReportModel";

function makeCard(overrides: Partial<DecisionCardRow> = {}): DecisionCardRow {
  return {
    cardKey: "ovarian-recurrent-decision/ovrec-rucaparib-brca-relapse",
    decisionId: "ovarian-recurrent-decision",
    optionId: "ovrec-rucaparib-brca-relapse",
    sliceId: "ovarian-recurrent",
    label: "Rucaparib for BRCA-mutated relapsed ovarian cancer",
    shortName: "Rucaparib (ARIEL4)",
    studyLabel: "ARIEL4",
    comparisonLabel: "vs chemotherapy",
    comparisonMode: "controlled",
    tier: "high",
    tierDisplay: "high",
    tierRule: "outcome-split",
    benefitVerdict: "not-supported",
    outcomeLabel: "Not supported: survival was shorter",
    outcomeGrades: {
      survival: {
        bucket: "survival",
        label: "Survival",
        status: "worse",
        tier: "moderate",
        forClaims: [],
        againstClaims: ["ovrec-ariel4-os"],
        summary: "Shorter (moderate)",
      },
      progression: {
        bucket: "progression",
        label: "Recurrence or progression",
        status: "benefit",
        tier: "high",
        forClaims: ["ovrec-ariel4-pfs"],
        againstClaims: [],
        summary: "High",
      },
      response: {
        bucket: "response",
        label: "Response",
        status: "not-known",
        tier: "untested",
        forClaims: [],
        againstClaims: [],
        summary: "Not known",
      },
      function: {
        bucket: "function",
        label: "Function or quality of life",
        status: "not-known",
        tier: "untested",
        forClaims: [],
        againstClaims: [],
        summary: "Not known",
      },
    },
    survivalGuard: {
      triggered: true,
      claimId: "ovrec-ariel4-os",
      estimate: 1.3,
      lower: 1.0,
      upper: 1.7,
    },
    harmUncertain: false,
    cardSummary: { text: "Delays progression but survival was shorter.", claims: ["ovrec-ariel4-pfs"] },
    detailNarrative: { text: "ARIEL4 compared rucaparib with chemotherapy.", claims: ["ovrec-ariel4-pfs"] },
    branches: [],
    appliesTo: ["Relapsed BRCA-mutated ovarian cancer"],
    intervention: ["rucaparib"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [],
    openDefeaters: [],
    papers: [],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
    ...overrides,
  };
}

function makeReport(cards: DecisionCardRow[]): DecisionReportRow {
  return {
    decisionId: "ovarian-recurrent-decision",
    sliceId: "ovarian-recurrent",
    cancer: "ovarian-cancer",
    title: "Relapsed ovarian cancer",
    questionTitle: "Relapsed ovarian cancer",
    situation: { cancer: "ovarian-cancer" },
    situationText: "Ovarian cancer",
    cancerParents: {},
    narrativeStatus: "compiled",
    lede: { text: "Test decision report", claims: [] },
    comparabilityMode: "incomparable",
    comparabilityHeadline: "Separate trials",
    comparabilityNarrative: { text: "No single trial compares all options.", claims: [] },
    comparators: [],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "all", label: "Modelled options", options: cards.map(c => c.optionId) }],
    questions: [],
    visitPrompt: "Discuss with your oncologist.",
    toolQuestions: [],
    notes: [],
    keyClaimIds: [],
    optionCount: cards.length,
    cards,
  };
}

describe("DecisionReport Release 1 outcome-split UI & clinician-review disclosure", () => {
  it("renders survival guard verdict, all 4 outcome lines, and Not clinician-reviewed notice on option card", () => {
    const card = makeCard();
    const report = makeReport([card]);
    const html = renderToStaticMarkup(<DecisionReport report={report} selectedOptionId={card.optionId} />);

    expect(BENEFIT_VERDICT_LABELS["not-supported"]).toBe("Not supported");
    expect(html).toContain("Not supported: survival was shorter");
    expect(html).toContain('data-testid="outcome-grades-list"');
    expect(html).toContain("Survival");
    expect(html).toContain("Shorter (moderate)");
    expect(html).toContain("Recurrence or progression");
    expect(html).toContain("High");
    expect(html).toContain("Response");
    expect(html).toContain("Function or quality of life");
    expect(html).toContain('data-testid="clinician-review-notice"');
    expect(html).toContain("Not clinician-reviewed");
    expect(html).toContain(CLINICIAN_REVIEW_NOTICE.slice(0, 40));
  });

  it("renders Harm uncertain badge and Not clinician-reviewed notice on decision overview", () => {
    const card = makeCard({
      optionId: "cll-ibrutinib-continuous",
      shortName: "Continuous ibrutinib",
      benefitVerdict: "supported",
      outcomeLabel: "Longer survival (moderate). Harm uncertain.",
      harmUncertain: true,
    });
    const report = makeReport([card]);
    const html = renderToStaticMarkup(<DecisionReport report={report} />);

    expect(html).toContain('data-testid="harm-uncertain-badge"');
    expect(html).toContain("Harm uncertain");
    expect(html).toContain('data-testid="clinician-review-notice"');
    expect(html).toContain("Not clinician-reviewed");
  });
});
