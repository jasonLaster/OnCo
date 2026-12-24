import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow, DoubtScopeRule } from "../api";
import { DecisionReport } from "./DecisionReport";
import { evaluateCardDoubts } from "./decisionReportModel";

const MESO_RULE: DoubtScopeRule = {
  id: "doubt-meso-confirm-prior",
  subject: { kind: "doubt", id: "meso-confirm-prior" },
  statedAs: "required",
  criterion: { atom: "dimension", dimension: "mesoCheckpointHistory", values: ["previously-treated"] },
  reach: { kind: "all" },
  source: {
    kind: "paper",
    ref: "PMID:40691143",
    path: "defeater:meso-confirm-prior",
    quote: "CONFIRM excluded prior checkpoint therapy.",
    quoteSha256: "bc7bd41ead54aae1d70353da2d57c2ffbf304a56e814db881b25f1a47a7bc03f",
  },
  trust: "checked",
  lost: [],
};

function makeCard(rule: DoubtScopeRule = MESO_RULE): DecisionCardRow {
  return {
    cardKey: "pleural-mesothelioma-decision/meso-salvage",
    decisionId: "pleural-mesothelioma-decision",
    optionId: "meso-salvage",
    sliceId: "pleural-mesothelioma",
    label: "Nivolumab after platinum chemotherapy (without prior checkpoint therapy)",
    shortName: "Nivolumab after platinum chemotherapy",
    studyLabel: "CONFIRM",
    comparisonLabel: "vs Placebo",
    comparisonMode: "controlled",
    tier: "moderate",
    tierDisplay: "moderate",
    tierRule: "strongest-argument-for",
    cardSummary: {
      text: "Improved progression-free and overall survival against placebo in relapsed pleural mesothelioma without prior checkpoint therapy.",
      claims: ["meso-confirm-pfs"],
    },
    detailNarrative: {
      text: "In the randomized CONFIRM trial, nivolumab lengthened overall and progression-free survival compared with placebo after platinum chemotherapy.",
      claims: ["meso-confirm-pfs"],
    },
    branches: [{ cancer: "pleural-mesothelioma", mesoSetting: ["relapsed"], mesoCheckpointHistory: ["naive"] }],
    appliesTo: ["Relapsed pleural mesothelioma without prior checkpoint therapy"],
    intervention: ["Nivolumab"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [
      {
        id: "meso-confirm-pfs",
        role: "for",
        summary: "Nivolumab improved progression-free survival against placebo in CONFIRM.",
        statement: "Nivolumab improved progression-free survival against placebo in CONFIRM.",
        kind: "effect",
        tier: "moderate",
        tierDisplay: "moderate",
        downgrades: [],
        openDoubts: 1,
        citedPmids: ["40691143"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [
      {
        id: "meso-confirm-prior",
        kind: "undercutting",
        statement: "CONFIRM excluded prior checkpoint therapy. It leaves nivolumab after first-line checkpoint inhibitors unanswered.",
        appliesWhen: rule,
      },
    ],
    papers: [{ pmid: "40691143", url: "https://pubmed.ncbi.nlm.nih.gov/40691143/" }],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
  };
}

function makeReport(card: DecisionCardRow): DecisionReportRow {
  return {
    decisionId: "pleural-mesothelioma-decision",
    sliceId: "pleural-mesothelioma",
    cancer: "pleural-mesothelioma",
    title: "Pleural mesothelioma treatment",
    questionTitle: "Which treatment fits pleural mesothelioma?",
    situation: { cancer: "pleural-mesothelioma" },
    situationText: "Pleural mesothelioma",
    cancerParents: {},
    narrativeStatus: "compiled",
    lede: {
      text: "Structured synthesis across modelled options for pleural mesothelioma.",
      claims: ["meso-confirm-pfs"],
    },
    comparabilityMode: "incomparable",
    comparabilityHeadline: "Separate trials tested first-line and relapsed regimens.",
    comparabilityNarrative: {
      text: "Filter by clinical situation to see which options apply.",
      claims: ["meso-confirm-pfs"],
    },
    comparators: [
      {
        optionId: "meso-salvage",
        leftLabel: "Nivolumab after platinum chemotherapy",
        rightLabel: "vs Placebo",
        studyLabel: "CONFIRM",
        mode: "controlled",
        peerOptionIds: [],
        claimIds: ["meso-confirm-pfs"],
      },
    ],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "relapsed", label: "Relapsed disease", options: ["meso-salvage"] }],
    questions: [
      {
        id: "mesoCheckpointHistory",
        label: "Prior checkpoint therapy",
        options: [
          { value: "naive", label: "Naive", set: { mesoCheckpointHistory: ["naive"] } },
          { value: "previously-treated", label: "Previously treated", set: { mesoCheckpointHistory: ["previously-treated"] } },
        ],
      },
    ],
    visitPrompt: "Which modelled options fit my treatment history?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["meso-confirm-pfs"],
    optionCount: 1,
    cards: [card],
  };
}

describe("Explorer Q3 doubt-scope display", () => {
  it("moves checked not-met doubts to setAsideDoubts and keeps unknown, met, and non-checked blocking", () => {
    const card = makeCard();
    const report = makeReport(card);

    const naive = evaluateCardDoubts(card, report.questions, { mesoCheckpointHistory: "naive" }, report.situation);
    expect(naive.openDefeaters).toEqual([]);
    expect(naive.setAsideDoubts).toHaveLength(1);
    expect(naive.setAsideDoubts[0]!.id).toBe("meso-confirm-prior");
    expect(naive.setAsideDoubts[0]!.reason).toContain("prior checkpoint therapy");

    const unknown = evaluateCardDoubts(card, report.questions, {}, report.situation);
    expect(unknown.openDefeaters.map(d => d.id)).toEqual(["meso-confirm-prior"]);
    expect(unknown.setAsideDoubts).toEqual([]);

    const met = evaluateCardDoubts(card, report.questions, { mesoCheckpointHistory: "previously-treated" }, report.situation);
    expect(met.openDefeaters.map(d => d.id)).toEqual(["meso-confirm-prior"]);
    expect(met.setAsideDoubts).toEqual([]);

    for (const trust of ["quoted", "inferred", "rejected"] as const) {
      const untrusted = evaluateCardDoubts(
        makeCard({ ...MESO_RULE, trust }),
        report.questions,
        { mesoCheckpointHistory: "naive" },
        report.situation,
      );
      expect(untrusted.openDefeaters.map(d => d.id), trust).toEqual(["meso-confirm-prior"]);
      expect(untrusted.setAsideDoubts, trust).toEqual([]);
    }
  });

  it("renders set-aside doubts cleanly on the option card and list row without raw IDs in visible text", () => {
    const report = makeReport(makeCard());

    const listHtml = renderToStaticMarkup(
      <DecisionReport report={report} situationAnswers={{ mesoCheckpointHistory: "naive" }} />,
    );
    expect(listHtml).toContain("1 objection set aside");

    const cardHtml = renderToStaticMarkup(
      <DecisionReport
        report={report}
        selectedOptionId="meso-salvage"
        situationAnswers={{ mesoCheckpointHistory: "naive" }}
      />,
    );
    expect(cardHtml).toContain("Set aside for this situation (1)");
    expect(cardHtml).toContain("CONFIRM excluded prior checkpoint therapy.");
    expect(cardHtml).toContain("Applies when prior checkpoint therapy is previously treated; the stated situation is naive.");
    expect(cardHtml).toContain("PubMed 40691143");
    expect(cardHtml).not.toContain("Open objections");
    // Strip HTML tags to verify visible patient-facing text has no raw internal IDs
    const visibleText = cardHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(visibleText).not.toContain("meso-confirm-prior");
    expect(visibleText).not.toContain("doubt-meso-confirm-prior");
    expect(visibleText).not.toContain("mesoCheckpointHistory");
  });
});
