import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionReportRow } from "../api";
import { DecisionReport } from "./DecisionReport";
import { evaluateCardTolerability } from "./decisionReportModel";

function makeCard(overrides: Partial<DecisionCardRow>): DecisionCardRow {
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
    cardSummary: {
      text: "Improved overall survival and progression-free survival compared with T-DM1 in DESTINY-Breast03.",
      claims: ["mher2-db03-os"],
    },
    detailNarrative: {
      text: "DESTINY-Breast03 showed longer overall survival and progression-free survival with T-DXd versus T-DM1.",
      claims: ["mher2-db03-os", "mher2-db03-ild"],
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
        summary: "Improved overall survival versus T-DM1.",
        statement: "T-DXd improved overall survival versus T-DM1 in DESTINY-Breast03.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["38825627"],
        ongoingTrials: [],
      },
      {
        id: "mher2-db03-ild",
        role: "against",
        summary: "Drug-related interstitial lung disease or pneumonitis occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
        statement:
          "With longer follow-up in DESTINY-Breast03, adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
        kind: "safety",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["38825627"],
        ongoingTrials: [],
        safetyProfile: {
          category: "severe-organ-risk",
          tolerabilityStanding: "severe-organ-risk",
          pricedInBenefit: "priced-in-itt",
          trust: "checked",
          lost: [],
        },
      },
    ],
    openDefeaters: [],
    tolerability: {
      standing: "severe-organ-risk",
      pricedInBenefit: "priced-in-itt",
      claims: {
        favorable: [],
        manageable: [],
        tolerability: [],
        severeHarm: [
          {
            claimId: "mher2-db03-ild",
            statement:
              "With longer follow-up in DESTINY-Breast03, adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% with T-DXd and 3.4% with T-DM1.",
            summary: "ILD or pneumonitis in 16.7% vs 3.4%.",
            tier: "high",
            category: "severe-organ-risk",
            standing: "severe-organ-risk",
            pricedInBenefit: "priced-in-itt",
            trust: "checked",
          },
        ],
      },
      quotedClaims: [],
      patientRiskWitnesses: [],
    },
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
      text: "DESTINY-Breast03 compared T-DXd directly against T-DM1.",
      claims: ["mher2-db03-os"],
    },
    comparators: [],
    headToHeadCount: 1,
    incomparableCount: 0,
    optionGroups: [{ id: "all", label: "Modelled options", options: cards.map(c => c.optionId) }],
    questions: [
      {
        id: "ps",
        label: "Performance status",
        options: [
          { value: "0-1", label: "ECOG 0 to 1", set: { performanceStatus: ["0-1"] } },
          { value: "2", label: "ECOG 2", set: { performanceStatus: ["2"] } },
        ],
      },
    ],
    visitPrompt: "Which option balances survival benefit against organ safety risks for me?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["mher2-db03-os"],
    optionCount: cards.length,
    cards,
  };
}

describe("DecisionReport Q4 benefit + tolerability side-by-side display", () => {
  it("renders Benefit: Supported alongside prominent Tolerability: Severe organ risk for T-DXd without raw IDs or em dashes", () => {
    const card = makeCard({});
    const report = makeReport([card]);

    const listHtml = renderToStaticMarkup(<DecisionReport report={report} />);
    expect(listHtml).toContain("Benefit: Supported");
    expect(listHtml).toContain("Tolerability: Severe organ risk");
    expect(listHtml).not.toContain("mher2-db03-ild");
    expect(listHtml).not.toContain("severe-organ-risk<");

    const drillHtml = renderToStaticMarkup(
      <DecisionReport report={report} selectedOptionId="mher2-tdxd-after-docetaxel" />,
    );
    const visibleDrill = drillHtml.replace(/<[^>]+>/g, " ");
    expect(drillHtml).toContain("Benefit: Supported");
    expect(drillHtml).toContain("Tolerability: Severe organ risk");
    expect(drillHtml).toContain("Severe organ risk");
    expect(drillHtml).toContain("checked");
    expect(drillHtml).toContain("Trial efficacy already includes participants who reduced dose or stopped early.");
    expect(drillHtml).toContain("16.7% with T-DXd and 3.4% with T-DM1");
    expect(visibleDrill).not.toContain("pricedInBenefit");
    expect(visibleDrill).not.toContain("elevatedRiskWhen");
    expect(visibleDrill).not.toContain("mher2-db03-ild");
    // No em/en dashes in the ratings or tolerability callout sections
    const tolSection = drillHtml.slice(drillHtml.indexOf("dr-ratings-grid"), drillHtml.indexOf("dr-elig-box"));
    expect(tolSection).not.toMatch(/[—–]/);
  });

  it("renders quoted safety profile with quoted trust pill while keeping Benefit: Contested", () => {
    const quotedCard = makeCard({
      cardKey: "uveal-melanoma-decision/um-perfusion-ipilimumab-nivolumab",
      decisionId: "uveal-melanoma-decision",
      optionId: "um-perfusion-ipilimumab-nivolumab",
      shortName: "Liver perfusion plus ipilimumab and nivolumab",
      benefitVerdict: "contested",
      tolerability: {
        standing: "unmeasured",
        pricedInBenefit: "not-applicable",
        claims: { favorable: [], manageable: [], tolerability: [], severeHarm: [] },
        quotedClaims: [
          {
            claimId: "um-chopin-safety",
            statement:
              "Grade 3 to 4 treatment-related side effects occurred in 82% with the combination and 41% with perfusion alone. One person in the combination group died from treatment-related triple M syndrome.",
            summary: "82% vs 41% grade 3 to 4 side effects; 1 fatal triple M syndrome death.",
            tier: "moderate",
            category: "severe-organ-risk",
            standing: "severe-organ-risk",
            pricedInBenefit: "not-priced-late-or-fatal-vs-surrogate",
            trust: "quoted",
          },
        ],
        patientRiskWitnesses: [],
      },
    });
    const report = makeReport([quotedCard]);

    const drillHtml = renderToStaticMarkup(
      <DecisionReport report={report} selectedOptionId="um-perfusion-ipilimumab-nivolumab" />,
    );
    const visibleQuotedDrill = drillHtml.replace(/<[^>]+>/g, " ");
    expect(drillHtml).toContain("Benefit: Contested");
    expect(drillHtml).toContain("Safety profile quoted");
    expect(drillHtml).toContain("quoted");
    expect(drillHtml).toContain("continues to contest benefit until verified");
    expect(visibleQuotedDrill).not.toContain("um-chopin-safety");
  });

  it("elevates client-side tolerability to elevated-patient-risk when checked elevatedRiskWhen matches active filter", () => {
    const riskCard = makeCard({
      tolerability: {
        standing: "burden-limiting",
        pricedInBenefit: "priced-in-itt",
        claims: {
          favorable: [],
          manageable: [],
          tolerability: [
            {
              claimId: "test-ecog-risk",
              statement: "Higher toxicity in patients with reduced performance status.",
              summary: "Toxicity risk with ECOG 2.",
              tier: "moderate",
              category: "burden-limiting",
              standing: "burden-limiting",
              pricedInBenefit: "priced-in-itt",
              trust: "checked",
              discontinuationRate: "15.9% vs 2.5%",
              elevatedRiskWhen: { atom: "number", quantity: "ecogScore", unit: "score", min: 2 },
            },
          ],
          severeHarm: [],
        },
        quotedClaims: [],
        patientRiskWitnesses: [],
      },
    });
    const report = makeReport([riskCard]);

    const baseEval = evaluateCardTolerability(riskCard, report.questions, { ps: "0-1" }, report.situation);
    expect(baseEval?.standing).toBe("burden-limiting");

    const riskEval = evaluateCardTolerability(riskCard, report.questions, { ps: "2" }, report.situation);
    expect(riskEval?.standing).toBe("elevated-patient-risk");
    expect(riskEval?.pricedInBenefit).toBe("not-priced-patient-risk");
    expect(riskEval?.patientRiskWitnesses).toEqual(["test-ecog-risk"]);
  });

  it("elevates client-side tolerability via ageBand, finding entailments, and treatment projections", () => {
    const makeRuleCard = (claimId: string, elevatedRiskWhen: NonNullable<DecisionCardRow["claims"][number]["safetyProfile"]>["elevatedRiskWhen"]) =>
      makeCard({
        tolerability: {
          standing: "severe-organ-risk",
          pricedInBenefit: "priced-in-itt",
          claims: {
            favorable: [],
            manageable: [],
            tolerability: [],
            severeHarm: [
              {
                claimId,
                statement: "Elevated risk for a matching patient.",
                summary: "Elevated risk.",
                tier: "moderate",
                category: "severe-organ-risk",
                standing: "severe-organ-risk",
                pricedInBenefit: "priced-in-itt",
                trust: "checked",
                elevatedRiskWhen,
              },
            ],
          },
          quotedClaims: [],
          patientRiskWitnesses: [],
        },
      });

    const ageCard = makeRuleCard("colon-capox-diarrhoea-older", { atom: "number", quantity: "ageYears", unit: "years", min: 70 });
    expect(evaluateCardTolerability(ageCard, [], {}, { ageBand: ["70-or-older"] })?.standing).toBe("elevated-patient-risk");
    expect(evaluateCardTolerability(ageCard, [], {}, { ageBand: ["under-70"] })?.standing).toBe("severe-organ-risk");

    const ildCard = makeRuleCard("nsclc-ild-pneumonitis", { atom: "finding", finding: "pre-existing-ild", values: ["yes"] });
    expect(evaluateCardTolerability(ildCard, [], {}, { priorIld: ["history-of-ild"] })?.standing).toBe("elevated-patient-risk");
    expect(evaluateCardTolerability(ildCard, [], {}, { priorIld: ["none"] })?.standing).toBe("severe-organ-risk");

    const sotCard = makeRuleCard("csccm-sot-rejection", { atom: "finding", finding: "solid-organ-transplant-recipient", values: ["yes"] });
    expect(evaluateCardTolerability(sotCard, [], {}, { immuneHistory: ["solid-organ-transplant"] })?.standing).toBe("elevated-patient-risk");

    const platCard = makeRuleCard("her2-tdm1-toxicity", { atom: "treatment", agentOrClass: "platinum", settings: ["prior", "neoadjuvant"] });
    expect(evaluateCardTolerability(platCard, [], {}, { neoadjuvantPlatinum: ["given"] })?.standing).toBe("elevated-patient-risk");
    expect(evaluateCardTolerability(platCard, [], {}, { neoadjuvantPlatinum: ["not-given"] })?.standing).toBe("severe-organ-risk");
  });
});
