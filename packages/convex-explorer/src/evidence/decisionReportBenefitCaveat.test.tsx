import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow } from "../api";
import { DecisionReport } from "./DecisionReport";
import { BENEFIT_OUTCOME_CAVEATS, formatBenefitOutcomeCaveat } from "./decisionReportModel";

function makeCard(overrides: Partial<DecisionCardRow> = {}): DecisionCardRow {
  return {
    cardKey: "ovarian-recurrent-decision/ovrec-rucaparib-brca-relapse",
    decisionId: "ovarian-recurrent-decision",
    optionId: "ovrec-rucaparib-brca-relapse",
    sliceId: "ovarian-recurrent",
    label: "Rucaparib for relapsed BRCA-mutated ovarian cancer after chemotherapy",
    shortName: "Rucaparib monotherapy (BRCA relapse)",
    studyLabel: "ARIEL4",
    comparisonLabel: "vs Chemotherapy",
    comparisonMode: "controlled",
    tier: "high",
    tierDisplay: "high",
    tierRule: "strongest-argument-for",
    benefitVerdict: "supported",
    cardSummary: {
      text: "Extended median PFS over chemotherapy (5.7 to 7.4 months), but overall survival was shorter (19.4 vs 25.4 months).",
      claims: ["ovrec-ariel4-pfs"],
    },
    detailNarrative: {
      text: "Extended median PFS over chemotherapy (5.7 to 7.4 months), but overall survival was shorter (19.4 vs 25.4 months).",
      claims: ["ovrec-ariel4-pfs", "ovrec-ariel4-os"],
    },
    branches: [{ cancer: "ovarian-cancer" }],
    appliesTo: ["Relapsed BRCA-mutated ovarian cancer"],
    intervention: ["Rucaparib"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [
      {
        id: "ovrec-ariel4-pfs",
        role: "for",
        summary: "Extended PFS from 5.7 to 7.4 months (HR 0.67).",
        statement: "Rucaparib lengthened median PFS from 5.7 to 7.4 months.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["35298906"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [],
    papers: [{ pmid: "35298906", url: "https://pubmed.ncbi.nlm.nih.gov/35298906/" }],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
    ...overrides,
  };
}

function makeReport(cards: DecisionCardRow[]): DecisionReportRow {
  return {
    decisionId: cards[0]?.decisionId ?? "ovarian-recurrent-decision",
    sliceId: cards[0]?.sliceId ?? "ovarian-recurrent",
    cancer: "ovarian-cancer",
    title: "Recurrent ovarian cancer",
    questionTitle: "Recurrent ovarian cancer",
    situation: { cancer: "ovarian-cancer" },
    situationText: "Recurrent ovarian cancer",
    cancerParents: {},
    narrativeStatus: "compiled",
    lede: { text: "Summary.", claims: [] },
    comparabilityMode: "incomparable",
    comparabilityHeadline: "Separate trials.",
    comparabilityNarrative: { text: "Separate trials.", claims: [] },
    comparators: [],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "all", label: "Modelled options", options: cards.map(c => c.optionId) }],
    questions: [],
    visitPrompt: "Discuss options.",
    toolQuestions: [],
    notes: [],
    keyClaimIds: [],
    optionCount: cards.length,
    cards,
  };
}

describe("DecisionReport benefit outcome caveats", () => {
  it("covers exactly the 7 whole-population adverse/null OS options with plain, non-overstated copy", () => {
    const keys = Object.keys(BENEFIT_OUTCOME_CAVEATS);
    expect(keys).toHaveLength(7);
    for (const text of Object.values(BENEFIT_OUTCOME_CAVEATS)) {
      expect(text).not.toContain("—");
      expect(text.toLowerCase()).not.toContain("os not improved");
      expect(text.toLowerCase()).not.toContain("overall survival not improved");
    }
  });

  it("renders the ARIEL4 caveat beside Benefit: Supported in both list and drill-down views", () => {
    const card = makeCard();
    const report = makeReport([card]);
    const listHtml = renderToStaticMarkup(<DecisionReport report={report} />);
    expect(listHtml).toContain("Benefit: Supported");
    expect(listHtml).toContain("Supported for progression only; overall survival was shorter");
    expect(listHtml).toContain('data-testid="benefit-outcome-caveat"');

    const drillHtml = renderToStaticMarkup(
      <DecisionReport report={report} selectedOptionId={card.optionId} />,
    );
    expect(drillHtml).toContain("Benefit: Supported");
    expect(drillHtml).toContain("Supported for progression only; overall survival was shorter");
    expect(drillHtml).toContain('data-testid="benefit-outcome-caveat"');
  });

  it("does not render a caveat for subgroup-only OS options or non-supported verdicts", () => {
    const subgroupCard = makeCard({
      cardKey: "rcc-treatment-decision/opt-rcc-1l-pembrolizumab-axitinib",
      decisionId: "rcc-treatment-decision",
      optionId: "opt-rcc-1l-pembrolizumab-axitinib",
      benefitVerdict: "supported",
    });
    expect(formatBenefitOutcomeCaveat(subgroupCard)).toBeNull();

    const contestedAri = makeCard({ benefitVerdict: "contested" });
    expect(formatBenefitOutcomeCaveat(contestedAri)).toBeNull();
    const html = renderToStaticMarkup(<DecisionReport report={makeReport([contestedAri])} />);
    expect(html).not.toContain('data-testid="benefit-outcome-caveat"');
  });
});
