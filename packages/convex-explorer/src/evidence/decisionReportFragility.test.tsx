import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow } from "../api";
import { DecisionReport } from "./DecisionReport";
import { EVIDENCE_FOUNDATION_HEADING, formatEvidenceFoundation } from "./decisionReportModel";

function makeCard(overrides: Partial<DecisionCardRow> = {}): DecisionCardRow {
  return {
    cardKey: "metastatic-her2-decision/mher2-tdxd-after-docetaxel",
    decisionId: "metastatic-her2-decision",
    optionId: "mher2-tdxd-after-docetaxel",
    sliceId: "metastatic-her2",
    label: "Trastuzumab deruxtecan after taxane and trastuzumab",
    shortName: "T-DXd after docetaxel",
    studyLabel: "DESTINY-Breast03",
    comparisonLabel: "vs T-DM1",
    comparisonMode: "head-to-head",
    tier: "high",
    tierDisplay: "high",
    tierRule: "strongest-argument-for",
    benefitVerdict: "supported",
    evidenceFoundation: {
      kind: "single-study",
      label: "Rests on one study",
      studyCount: 1,
      criticalStudies: [
        {
          studyId: "destiny-breast03",
          studyLabel: "DESTINY-Breast03",
          randomized: true,
          sampleSize: 524,
          certainty: "high",
          primaryClaimId: "mher2-db03-os",
          primaryClaimSummary: "Improved overall survival versus T-DM1 (HR 0.73)",
          primaryEndpoint: "overall-survival",
          resultIds: ["mher2-db03-os-2024"],
          verdictWithout: "uncertain",
          critical: true,
        },
      ],
      studies: [
        {
          studyId: "destiny-breast03",
          studyLabel: "DESTINY-Breast03",
          randomized: true,
          sampleSize: 524,
          certainty: "high",
          primaryClaimId: "mher2-db03-os",
          primaryClaimSummary: "Improved overall survival versus T-DM1 (HR 0.73)",
          primaryEndpoint: "overall-survival",
          resultIds: ["mher2-db03-os-2024"],
          verdictWithout: "uncertain",
          critical: true,
        },
      ],
      primaryStudy: {
        studyId: "destiny-breast03",
        studyLabel: "DESTINY-Breast03",
        randomized: true,
        sampleSize: 524,
        certainty: "high",
        primaryClaimId: "mher2-db03-os",
        primaryClaimSummary: "Improved overall survival versus T-DM1 (HR 0.73)",
        primaryEndpoint: "overall-survival",
        resultIds: ["mher2-db03-os-2024"],
        verdictWithout: "uncertain",
        critical: true,
      },
      whatWouldChange:
        "Without DESTINY-Breast03 (Improved overall survival versus T-DM1 (HR 0.73)), this option's verdict would drop from supported to uncertain.",
    },
    cardSummary: {
      text: "Improved overall survival and progression-free survival compared with T-DM1 in DESTINY-Breast03.",
      claims: ["mher2-db03-os"],
    },
    detailNarrative: {
      text: "DESTINY-Breast03 showed longer overall survival and progression-free survival with T-DXd versus T-DM1.",
      claims: ["mher2-db03-os"],
    },
    branches: [{ cancer: "breast-cancer", receptorStatus: ["her2-positive"] }],
    appliesTo: ["Metastatic HER2-positive breast cancer after docetaxel and trastuzumab"],
    intervention: ["Trastuzumab deruxtecan"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [
      {
        id: "mher2-db03-os",
        role: "for",
        summary: "Improved overall survival versus T-DM1 (HR 0.73).",
        statement: "T-DXd improved overall survival versus T-DM1 in DESTINY-Breast03.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["38825627"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [],
    papers: [{ pmid: "38825627", url: "https://pubmed.ncbi.nlm.nih.gov/38825627/" }],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
    ...overrides,
  };
}

function makeReport(cards: DecisionCardRow[]): DecisionReportRow {
  return {
    decisionId: "metastatic-her2-decision",
    sliceId: "metastatic-her2",
    cancer: "breast-cancer",
    title: "Metastatic HER2-positive breast cancer",
    questionTitle: "Which second-line therapy fits metastatic HER2-positive breast cancer?",
    situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
    situationText: "Metastatic HER2-positive breast cancer",
    cancerParents: {},
    narrativeStatus: "compiled",
    lede: {
      text: "Second-line systemic therapy options for metastatic HER2-positive breast cancer.",
      claims: ["mher2-db03-os"],
    },
    comparabilityMode: "head-to-head",
    comparabilityHeadline: "Direct randomized evidence compares T-DXd against T-DM1.",
    comparabilityNarrative: {
      text: "DESTINY-Breast03 compared T-DXd directly with T-DM1.",
      claims: ["mher2-db03-os"],
    },
    comparators: [],
    headToHeadCount: 1,
    incomparableCount: 0,
    optionGroups: [{ id: "all-options", label: "Modelled options", options: cards.map(c => c.optionId) }],
    questions: [],
    visitPrompt: "Which option fits my situation best?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["mher2-db03-os"],
    optionCount: cards.length,
    cards,
  };
}

describe("DecisionReport evidence foundation ('rests on one study')", () => {
  it("formats single-study foundation with trial size, certainty grade, reassurance, and what-would-change", () => {
    const card = makeCard();
    const formatted = formatEvidenceFoundation(card);
    expect(formatted).not.toBeNull();
    expect(formatted!.rowTag).toBe("Rests on one study · N = 524");
    expect(formatted!.headline).toBe("Rests on one study");
    expect(formatted!.studyMeta).toContain("DESTINY-Breast03");
    expect(formatted!.studyMeta).toContain("524 patients");
    expect(formatted!.studyMeta).toContain("High certainty");
    expect(formatted!.contextNote).toContain("does not make this option weak or unsafe");
    expect(formatted!.whatWouldChange).toContain("DESTINY-Breast03");
    expect(formatted!.whatWouldChange).toContain("uncertain");
  });

  it("renders the foundation pill on the list view and the full box on the option card detail view", () => {
    const card = makeCard();
    const report = makeReport([card]);

    const listHtml = renderToStaticMarkup(<DecisionReport report={report} />);
    expect(listHtml).toContain("evidence-foundation-tag");
    expect(listHtml).toContain("Rests on one study · N = 524");

    const detailHtml = renderToStaticMarkup(
      <DecisionReport report={report} selectedOptionId={card.optionId} />,
    );
    expect(detailHtml).toContain("evidence-foundation-box");
    expect(detailHtml).toContain(EVIDENCE_FOUNDATION_HEADING);
    expect(detailHtml).toContain("Rests on one study");
    expect(detailHtml).toContain("524 patients");
    expect(detailHtml).toContain("High certainty");
    expect(detailHtml).toContain("What would change this answer:");
    expect(detailHtml).toContain("DESTINY-Breast03");
  });

  it("omits the foundation box when evidenceFoundation is absent (e.g. non-supported card)", () => {
    const card = makeCard({ benefitVerdict: "uncertain", evidenceFoundation: undefined });
    const report = makeReport([card]);
    const detailHtml = renderToStaticMarkup(
      <DecisionReport report={report} selectedOptionId={card.optionId} />,
    );
    expect(detailHtml).not.toContain("evidence-foundation-box");
  });
});
