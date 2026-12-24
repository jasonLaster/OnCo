import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow, DoubtScopeRule } from "../api";
import { DecisionReport } from "./DecisionReport";
import {
  MAX_OPTION_DECIDING_EXCLUSIONS,
  OPTION_EXCLUSIONS_HEADING,
  OPTION_EXCLUSIONS_NOTE,
  selectCardDecidingExclusions,
} from "./decisionReportModel";

function makeRule(overrides: Partial<DoubtScopeRule> & { id: string; quote?: string }): DoubtScopeRule {
  const { quote = `* Exclusion sentence for ${overrides.id}`, ...rest } = overrides;
  return {
    subject: { kind: "trial", id: "olympia" },
    statedAs: "excluded",
    criterion: {
      not: {
        atom: "finding",
        finding: "metastatic-breast-cancer",
        values: ["yes"],
      },
    },
    reach: { kind: "all" },
    source: {
      kind: "registry",
      ref: "NCT02032823",
      path: "waves/wave01/in/olympia.json",
      quote,
      quoteSha256: "abc123",
    },
    trust: "checked",
    lost: [],
    ...rest,
  };
}

function makeCard(trialRules: DoubtScopeRule[]): DecisionCardRow {
  return {
    cardKey: "tnbc-residual-adjuvant-decision/opt-tnbc-adjuvant-olaparib",
    decisionId: "tnbc-residual-adjuvant-decision",
    optionId: "opt-tnbc-adjuvant-olaparib",
    sliceId: "tnbc-residual",
    label: "Adjuvant olaparib for germline BRCA1/2 carriers",
    shortName: "Adjuvant olaparib (gBRCA1/2)",
    studyLabel: "OlympiA",
    comparisonLabel: "vs Placebo (pre-IO era)",
    comparisonMode: "controlled",
    tier: "high",
    tierDisplay: "high",
    tierRule: "strongest-argument-for",
    cardSummary: {
      text: "OlympiA improved invasive disease-free survival and whole-trial overall survival.",
      claims: ["olaparib-idfs-gbrca-residual-without-io"],
    },
    detailNarrative: {
      text: "OlympiA randomized patients with germline BRCA1/2 variants to one year of olaparib versus placebo.",
      claims: ["olaparib-idfs-gbrca-residual-without-io"],
    },
    branches: [{ cancer: "breast-cancer" }],
    appliesTo: ["Residual triple-negative breast cancer with germline BRCA1/2 variant"],
    intervention: ["Olaparib"],
    requiresPrior: [],
    conflictsWith: [],
    claims: [
      {
        id: "olaparib-idfs-gbrca-residual-without-io",
        role: "for",
        summary: "OlympiA improved IDFS.",
        statement: "OlympiA improved invasive disease-free survival.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["34081848"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [],
    trialRules,
    papers: [{ pmid: "34081848", url: "https://pubmed.ncbi.nlm.nih.gov/34081848/" }],
    trials: [{ nctId: "NCT02032823", url: "https://clinicaltrials.gov/study/NCT02032823" }],
    quotes: [],
    hasAuthoredNarrative: true,
  };
}

function makeReport(card: DecisionCardRow): DecisionReportRow {
  return {
    decisionId: card.decisionId,
    sliceId: card.sliceId,
    cancer: "breast-cancer",
    title: "Adjuvant therapy for residual TNBC",
    questionTitle: "What treatment after surgery for triple-negative breast cancer?",
    situation: { cancer: "breast-cancer" },
    situationText: "Triple-negative breast cancer",
    cancerParents: {},
    narrativeStatus: "authored",
    lede: {
      text: "Postoperative options after neoadjuvant chemotherapy.",
      claims: ["olaparib-idfs-gbrca-residual-without-io"],
    },
    comparabilityMode: "incomparable",
    comparabilityHeadline: "Key adjuvant trials ran before neoadjuvant immunotherapy.",
    comparabilityNarrative: {
      text: "No randomized trial compares these options head to head.",
      claims: ["olaparib-idfs-gbrca-residual-without-io"],
    },
    comparators: [
      {
        optionId: card.optionId,
        leftLabel: card.shortName,
        rightLabel: card.comparisonLabel,
        studyLabel: card.studyLabel,
        mode: card.comparisonMode,
        peerOptionIds: [],
        claimIds: ["olaparib-idfs-gbrca-residual-without-io"],
      },
    ],
    headToHeadCount: 0,
    incomparableCount: 0,
    optionGroups: [{ id: "g1", label: "Residual disease", options: [card.optionId] }],
    questions: [],
    visitPrompt: "Which postoperative options apply to me?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["olaparib-idfs-gbrca-residual-without-io"],
    optionCount: 1,
    cards: [card],
  };
}

describe('Option card "Would this trial have included you?" exclusions', () => {
  it("strictly excludes non-checked rules (quoted, inferred, rejected), rules with lost fields, and non-exclusion rules", () => {
    const card = makeCard([
      makeRule({ id: "r-checked", trust: "checked", quote: "* Evidence of metastatic breast cancer" }),
      makeRule({ id: "r-quoted", trust: "quoted", quote: "* Quoted exclusion must never appear" }),
      makeRule({ id: "r-inferred", trust: "inferred", quote: "* Inferred exclusion must never appear" }),
      makeRule({ id: "r-rejected", trust: "rejected", quote: "* Rejected exclusion must never appear" }),
      makeRule({ id: "r-lost", trust: "checked", lost: ["partial-clause"], quote: "* Lost-clause exclusion must never appear" }),
      makeRule({ id: "r-required", trust: "checked", statedAs: "required", quote: "* Required inclusion must not appear here" }),
      makeRule({ id: "r-permitted", trust: "checked", statedAs: "permitted", quote: "* Permitted rule must not appear here" }),
      makeRule({
        id: "r-authored",
        trust: "checked",
        source: { kind: "authored-judgement", note: "No verbatim quote" },
      }),
    ]);

    const res = selectCardDecidingExclusions(card);
    expect(res.totalCheckedExclusions).toBe(1);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]!.ruleId).toBe("r-checked");
    expect(res.items[0]!.quote).toBe("* Evidence of metastatic breast cancer");

    const html = renderToStaticMarkup(
      <DecisionReport report={makeReport(card)} selectedOptionId={card.optionId} />,
    );
    expect(html).toContain(OPTION_EXCLUSIONS_HEADING);
    expect(html).toContain(OPTION_EXCLUSIONS_NOTE);
    expect(html).toContain("* Evidence of metastatic breast cancer");
    expect(html).not.toContain("Quoted exclusion must never appear");
    expect(html).not.toContain("Inferred exclusion must never appear");
    expect(html).not.toContain("Rejected exclusion must never appear");
    expect(html).not.toContain("Lost-clause exclusion must never appear");
    expect(html).not.toContain("Required inclusion must not appear here");
    expect(html).not.toContain("Permitted rule must not appear here");
  });

  it("caps output at 5 deciding exclusions and ranks clinical whole-trial exclusions ahead of boilerplate and subgroup rules", () => {
    const card = makeCard([
      makeRule({
        id: "r-boilerplate-1",
        quote: "* Is currently participating in an interventional clinical study with an investigational compound.",
      }),
      makeRule({
        id: "r-subgroup",
        reach: { kind: "stated-group", text: "patients who received neoadjuvant chemotherapy" },
        quote: "No chemotherapy after surgery was allowed in patients who received neoadjuvant chemotherapy.",
      }),
      makeRule({
        id: "r-clin-1",
        criterion: { not: { atom: "treatment", agentOrClass: "parp-inhibitor", settings: ["prior"] } },
        quote: "* Any previous treatment with a PARP inhibitor, including olaparib.",
      }),
      makeRule({
        id: "r-clin-2",
        criterion: { not: { atom: "dimension", dimension: "stage", values: ["metastatic"] } },
        quote: "* Evidence of metastatic breast cancer",
      }),
      makeRule({
        id: "r-clin-3",
        criterion: { atom: "number", quantity: "lvef", unit: "%", min: 50 },
        quote: "* Left ventricular ejection fraction less than 50%.",
      }),
      makeRule({
        id: "r-clin-4",
        quote: "* Has a history of (non-infectious) pneumonitis that required steroids or current pneumonitis.",
      }),
      makeRule({
        id: "r-clin-5",
        quote: "* Has known active Hepatitis B or Hepatitis C.",
      }),
      makeRule({
        id: "r-boilerplate-2",
        quote: "* Has received a live vaccine within 30 days of the first dose of study treatment.",
      }),
    ]);

    const res = selectCardDecidingExclusions(card);
    expect(res.totalCheckedExclusions).toBe(8);
    expect(res.items).toHaveLength(MAX_OPTION_DECIDING_EXCLUSIONS);
    expect(res.items.map(i => i.ruleId)).toEqual([
      "r-clin-1",
      "r-clin-2",
      "r-clin-3",
      "r-clin-4",
      "r-clin-5",
    ]);

    const html = renderToStaticMarkup(
      <DecisionReport report={makeReport(card)} selectedOptionId={card.optionId} />,
    );
    expect(html).toContain("Top 5 of 8 checked exclusions");
    expect(html.match(/data-testid="option-exclusion-quote"/g)?.length).toBe(5);
    expect(html).not.toContain("live vaccine");
  });

  it("renders text-only with no patient input controls and omits section when no checked exclusions exist", () => {
    const withExcl = makeCard([
      makeRule({ id: "r-1", quote: "* Evidence of metastatic breast cancer" }),
    ]);
    const htmlWith = renderToStaticMarkup(
      <DecisionReport report={makeReport(withExcl)} selectedOptionId={withExcl.optionId} />,
    );
    const sectionMatch = htmlWith.match(/<details[^>]*data-testid="option-exclusions-section"[\s\S]*?<\/details>/);
    expect(sectionMatch).not.toBeNull();
    const sectionHtml = sectionMatch![0];
    expect(sectionHtml).not.toMatch(/<(?:input|select|textarea|form)\b/i);
    expect(sectionHtml).not.toContain('type="checkbox"');

    const visibleText = sectionHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(visibleText).not.toMatch(/[\u2013\u2014]/);

    const withoutExcl = makeCard([
      makeRule({ id: "r-q", trust: "quoted", quote: "* Quoted only" }),
      makeRule({ id: "r-req", trust: "checked", statedAs: "required", quote: "* Required only" }),
    ]);
    const htmlWithout = renderToStaticMarkup(
      <DecisionReport report={makeReport(withoutExcl)} selectedOptionId={withoutExcl.optionId} />,
    );
    expect(htmlWithout).not.toContain(OPTION_EXCLUSIONS_HEADING);
    expect(htmlWithout).not.toContain('data-testid="option-exclusions-section"');
  });
});
