import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow, DoubtScopeRule } from "../api";
import { DecisionReport } from "./DecisionReport";
import { evaluateCardTrialCaveats } from "./decisionReportModel";

const APHINITY_RULE: DoubtScopeRule = {
  id: "aphinity-reg-12",
  subject: { kind: "trial", id: "aphinity" },
  statedAs: "excluded",
  criterion: {
    not: {
      atom: "dimension",
      dimension: "axillaryNodes",
      values: ["none"],
    },
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT01358877",
    path: "waves/wave02/in/aphinity.json",
    quote: "* Any node-negative tumor",
    quoteSha256: "e3ebad739794aa752f549234f844fe836f1400e5706781a2841777c53d215284",
  },
  trust: "checked",
  lost: [],
};

const KEYNOTE_ECOG_RULE: DoubtScopeRule = {
  id: "keynote-024-189-reg-4",
  subject: { kind: "trial", id: "keynote-024-189" },
  statedAs: "required",
  criterion: {
    atom: "number",
    quantity: "ecogScore",
    unit: "score",
    min: 0,
    max: 1,
  },
  reach: { kind: "all" },
  source: {
    kind: "registry",
    ref: "NCT02142738",
    path: "waves/wave01/in/keynote-024-189.json",
    quote: "* Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status",
    quoteSha256: "e515e0617b24233f14f04abdde4c46fd5377281206be12d9f20a3c259fbd8afe",
  },
  trust: "checked",
  lost: [],
};

function makeHer2Card(trialRules: DoubtScopeRule[] = [APHINITY_RULE]): DecisionCardRow {
  return {
    cardKey: "her2-residual-adjuvant-decision/opt-her2-hp-continuation",
    decisionId: "her2-residual-adjuvant-decision",
    optionId: "opt-her2-hp-continuation",
    sliceId: "her2-residual",
    label: "Continue trastuzumab plus pertuzumab",
    shortName: "Continue trastuzumab + pertuzumab",
    studyLabel: "APHINITY (primary surgery)",
    comparisonLabel: "No residual-disease RCT vs T-DM1",
    comparisonMode: "single-arm",
    tier: "low",
    tierDisplay: "low",
    tierRule: "strongest-argument-for",
    cardSummary: {
      text: "APHINITY studied node-positive disease after primary surgery rather than residual disease.",
      claims: ["her2-pertuzumab-node-positive-not-residual"],
    },
    detailNarrative: {
      text: "APHINITY demonstrated node-positive IDFS benefit for adding pertuzumab after primary surgery.",
      claims: ["her2-pertuzumab-node-positive-not-residual"],
    },
    branches: [{ cancer: "breast-cancer", receptorStatus: ["her2-positive"] }],
    appliesTo: ["Residual invasive HER2-positive breast cancer"],
    intervention: ["Trastuzumab", "Pertuzumab"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [
      {
        id: "her2-pertuzumab-node-positive-not-residual",
        role: "for",
        summary: "APHINITY showed IDFS benefit in node-positive primary-surgery disease.",
        statement: "APHINITY showed IDFS benefit in node-positive primary-surgery disease.",
        kind: "effect",
        tier: "low",
        tierDisplay: "low",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["28581356"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [],
    trialRules,
    papers: [{ pmid: "28581356", url: "https://pubmed.ncbi.nlm.nih.gov/28581356/" }],
    trials: [{ nctId: "NCT01358877", url: "https://clinicaltrials.gov/study/NCT01358877" }],
    quotes: [],
    hasAuthoredNarrative: true,
  };
}

function makeHer2Report(card: DecisionCardRow): DecisionReportRow {
  return {
    decisionId: "her2-residual-adjuvant-decision",
    sliceId: "her2-residual",
    cancer: "breast-cancer",
    title: "Residual HER2-positive breast cancer",
    questionTitle: "Which adjuvant therapy fits residual invasive HER2-positive breast cancer?",
    situation: { cancer: "breast-cancer", receptorStatus: ["her2-positive"] },
    situationText: "HER2-positive breast cancer",
    cancerParents: {},
    narrativeStatus: "authored",
    lede: {
      text: "Adjuvant options when invasive HER2-positive breast cancer remains at surgery.",
      claims: ["her2-pertuzumab-node-positive-not-residual"],
    },
    comparabilityMode: "mixed",
    comparabilityHeadline: "Direct trials compare T-DXd versus T-DM1 and T-DM1 versus trastuzumab.",
    comparabilityNarrative: {
      text: "No randomized trial compares continuing trastuzumab plus pertuzumab against T-DM1 in residual disease.",
      claims: ["her2-pertuzumab-node-positive-not-residual"],
    },
    comparators: [
      {
        optionId: "opt-her2-hp-continuation",
        leftLabel: "Continue trastuzumab + pertuzumab",
        rightLabel: "No residual-disease RCT vs T-DM1",
        studyLabel: "APHINITY (primary surgery)",
        mode: "single-arm",
        peerOptionIds: [],
        claimIds: ["her2-pertuzumab-node-positive-not-residual"],
      },
    ],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "ext", label: "Continuation options", options: ["opt-her2-hp-continuation"] }],
    questions: [
      {
        id: "residualNodes",
        label: "Lymph nodes at surgery",
        options: [
          { value: "ypn0", label: "Node-negative (ypN0)", set: { residualNodes: ["ypn0"] } },
          { value: "ypn-positive", label: "Node-positive (ypN+)", set: { residualNodes: ["ypn-positive"] } },
        ],
      },
    ],
    visitPrompt: "How do nodal status and trial entry criteria shape my options?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["her2-pertuzumab-node-positive-not-residual"],
    optionCount: 1,
    cards: [card],
  };
}

describe("Explorer Q2 trial entry-rule caveats", () => {
  it("surfaces failed checked trial rules as caveats without removing the option, and ignores untrusted/permitted/reach rules", () => {
    const card = makeHer2Card([
      APHINITY_RULE,
      { ...APHINITY_RULE, id: "aphinity-quoted", trust: "quoted" },
      { ...APHINITY_RULE, id: "aphinity-inferred", trust: "inferred" },
      { ...APHINITY_RULE, id: "aphinity-rejected", trust: "rejected" },
      { ...APHINITY_RULE, id: "aphinity-permitted", statedAs: "permitted" },
      { ...APHINITY_RULE, id: "aphinity-cohort", reach: { kind: "cohort", text: "Cohort A" } },
    ]);
    const report = makeHer2Report(card);

    const ypn0Caveats = evaluateCardTrialCaveats(card, report.questions, { residualNodes: "ypn0" }, report.situation);
    expect(ypn0Caveats).toHaveLength(1);
    expect(ypn0Caveats[0]!.ruleId).toBe("aphinity-reg-12");
    expect(ypn0Caveats[0]!.trust).toBe("checked");
    expect(ypn0Caveats[0]!.trialLabel).toBe("APHINITY");
    expect(ypn0Caveats[0]!.reason).toContain("node-negative");

    const ypnPosCaveats = evaluateCardTrialCaveats(card, report.questions, { residualNodes: "ypn-positive" }, report.situation);
    expect(ypnPosCaveats).toEqual([]);

    const unknownCaveats = evaluateCardTrialCaveats(card, report.questions, {}, report.situation);
    expect(unknownCaveats).toEqual([]);
  });

  it("evaluates ECOG 2 numeric caveats cleanly", () => {
    const card = makeHer2Card([KEYNOTE_ECOG_RULE]);
    const questions = [
      {
        id: "performanceStatus",
        label: "Performance status",
        options: [
          { value: "0-1", label: "ECOG 0 to 1", set: { performanceStatus: ["0-1"] } },
          { value: "2", label: "ECOG 2", set: { performanceStatus: ["2"] } },
        ],
      },
    ];
    const ecog2 = evaluateCardTrialCaveats(card, questions, { performanceStatus: "2" }, {});
    expect(ecog2).toHaveLength(1);
    expect(ecog2[0]!.ruleId).toBe("keynote-024-189-reg-4");
    expect(ecog2[0]!.reason).toBe("Trial required ECOG performance status 0 to 1; the stated situation is 2.");

    const ecog01 = evaluateCardTrialCaveats(card, questions, { performanceStatus: "0-1" }, {});
    expect(ecog01).toEqual([]);
  });

  it("renders trial entry caveats cleanly on the list row and card drill-down without removing the option or leaking IDs", () => {
    const report = makeHer2Report(makeHer2Card());

    const listHtml = renderToStaticMarkup(
      <DecisionReport report={report} situationAnswers={{ residualNodes: "ypn0" }} />,
    );
    expect(listHtml).toContain("Continue trastuzumab + pertuzumab");
    expect(listHtml).toContain("1 trial caveat");

    const cardHtml = renderToStaticMarkup(
      <DecisionReport
        report={report}
        selectedOptionId="opt-her2-hp-continuation"
        situationAnswers={{ residualNodes: "ypn0" }}
      />,
    );
    expect(cardHtml).toContain("Trial entry caveats (1)");
    expect(cardHtml).toContain("APHINITY");
    expect(cardHtml).toContain("checked");
    expect(cardHtml).toContain("NCT01358877");
    expect(cardHtml).toContain("Trial excluded node-negative disease; the stated situation is node-negative.");
    expect(cardHtml).toContain("* Any node-negative tumor");

    const visibleText = cardHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(visibleText).not.toContain("aphinity-reg-12");
    expect(visibleText).not.toContain("axillaryNodes");
    expect(visibleText).not.toContain("opt-her2-hp-continuation");
    expect(visibleText).not.toMatch(/[\u2013\u2014]/);
  });
});
