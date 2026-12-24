import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ClaimRow, DecisionCardRow, DecisionReportRow, DoubtScopeRule, Json, Row } from "../api";
import { DecisionReport } from "./DecisionReport";
import {
  BENEFIT_VERDICT_LABELS,
  COMPARE_VISIT_DISCLAIMER,
  MAX_COMPARE_OPTIONS,
  OPTION_EXCLUSIONS_HEADING,
  OPTION_EXCLUSIONS_NOTE,
  TOLERABILITY_STANDING_LABELS,
  buildClientDecisionReport,
  formatBenefitOutcomeCaveat,
  formatCardApplicability,
  formatEvidenceFoundation,
  formatPricedInBenefitNote,
  isRawApplicabilityCode,
  parseCompareOptionIds,
  serializeCompareOptionIds,
} from "./decisionReportModel";
import { decisionHref } from "./links";

const readRel = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

function makeExclusionRule(overrides: Partial<DoubtScopeRule> & { id: string; quote: string }): DoubtScopeRule {
  const { quote, ...rest } = overrides;
  return {
    subject: { kind: "trial", id: "destiny-breast05" },
    statedAs: "excluded",
    criterion: {
      not: {
        atom: "finding",
        finding: "interstitial-lung-disease",
        values: ["yes"],
      },
    },
    reach: { kind: "all" },
    source: {
      kind: "registry",
      ref: "NCT04622319",
      path: "waves/wave01/in/destiny-breast05.json",
      quote,
      quoteSha256: "abc123",
    },
    trust: "checked",
    lost: [],
    ...rest,
  };
}

function makeFixtureReport(): DecisionReportRow {
  const cardA: DecisionCardRow = {
    cardKey: "ovarian-maintenance-decision/ovarian-niraparib",
    decisionId: "ovarian-maintenance-decision",
    optionId: "ovarian-niraparib",
    sliceId: "ovarian-maintenance",
    label: "Maintenance niraparib after platinum response",
    shortName: "Maintenance niraparib",
    studyLabel: "PRIMA",
    comparisonLabel: "vs Placebo",
    comparisonMode: "controlled",
    tier: "high",
    tierDisplay: "high",
    tierRule: "strongest-argument-for",
    benefitVerdict: "supported",
    evidenceFoundation: (() => {
      const primaStudy = {
        studyId: "prima",
        studyLabel: "PRIMA",
        sampleSize: 733,
        randomized: true,
        certainty: "high",
        primaryClaimId: "prima-pfs",
        primaryClaimSummary: "PRIMA improved PFS.",
        primaryEndpoint: "PFS",
        resultIds: ["res-prima-pfs"],
        verdictWithout: "undetermined" as const,
        critical: true,
      };
      return {
        kind: "single-study" as const,
        label: "Rests on one study",
        studyCount: 1,
        primaryStudy: primaStudy,
        studies: [primaStudy],
        criticalStudies: [primaStudy],
        whatWouldChange: "Removing PRIMA would change this verdict from Supported to Undetermined.",
      };
    })(),
    tolerability: {
      standing: "severe-organ-risk",
      pricedInBenefit: "not-priced-late-or-fatal-vs-surrogate",
      claims: {
        favorable: [],
        manageable: [],
        tolerability: [],
        severeHarm: [
          {
            claimId: "niraparib-hematologic-toxicity",
            statement: "Grade 3+ thrombocytopenia occurred in 28.7% of patients receiving niraparib.",
            summary: "Hematologic toxicity",
            tier: "high",
            category: "severe-organ-risk",
            standing: "severe-organ-risk",
            pricedInBenefit: "not-priced-late-or-fatal-vs-surrogate",
            trust: "checked",
            discontinuationRate: "12%",
            doseReductionRate: "70.9%",
          },
        ],
      },
      quotedClaims: [],
      patientRiskWitnesses: [],
    },
    cardSummary: {
      text: "PRIMA delayed progression compared with placebo; final overall survival did not show a clear gain.",
      claims: ["prima-pfs"],
    },
    detailNarrative: {
      text: "PRIMA randomized patients with advanced ovarian cancer after platinum response to niraparib versus placebo.",
      claims: ["prima-pfs"],
    },
    watchFor: {
      text: "Monitor complete blood counts weekly during the first month for thrombocytopenia.",
      claims: ["niraparib-hematologic-toxicity"],
    },
    branches: [{ cancer: "ovarian-cancer", brcaStatus: ["brca-mutated", "brca-wildtype"] }],
    appliesTo: ["Advanced ovarian cancer responding to first-line platinum"],
    intervention: ["Niraparib"],
    requiresPrior: ["first-line-platinum"],
    conflictsWith: [],
    claims: [
      {
        id: "prima-pfs",
        role: "for",
        summary: "PRIMA improved PFS.",
        statement: "Niraparib prolonged progression-free survival versus placebo in PRIMA.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 1,
        citedPmids: ["31562799"],
        ongoingTrials: [],
      },
      {
        id: "prima-os-gap",
        role: "uncertain",
        summary: "Overall survival uncertain.",
        statement: "No randomized trial has shown a statistically significant overall survival gain for niraparib in PRIMA.",
        kind: "absence",
        tier: "untested",
        tierDisplay: "untested",
        downgrades: [],
        openDoubts: 0,
        citedPmids: [],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [
      {
        id: "def-os-uncertain",
        kind: "endpoint-surrogacy",
        statement: "Final overall survival hazard ratio crossed 1.0 in the overall population.",
      },
    ],
    trialRules: [
      makeExclusionRule({
        id: "r-checked-1",
        trust: "checked",
        quote: "* History of myelodysplastic syndrome (MDS) or acute myeloid leukemia (AML).",
      }),
      makeExclusionRule({
        id: "r-quoted-hidden",
        trust: "quoted",
        quote: "* Quoted exclusion must never appear in compare matrix.",
      }),
      makeExclusionRule({
        id: "r-inferred-hidden",
        trust: "inferred",
        quote: "* Inferred exclusion must never appear in compare matrix.",
      }),
      makeExclusionRule({
        id: "r-lost-hidden",
        trust: "checked",
        lost: ["unparsed-clause"],
        quote: "* Lost exclusion must never appear in compare matrix.",
      }),
      makeExclusionRule({
        id: "r-required-hidden",
        trust: "checked",
        statedAs: "required",
        quote: "* Required inclusion must never appear as exclusion.",
      }),
    ],
    papers: [{ pmid: "31562799", url: "https://pubmed.ncbi.nlm.nih.gov/31562799/" }],
    trials: [{ nctId: "NCT02655016", url: "https://clinicaltrials.gov/study/NCT02655016" }],
    quotes: [],
    hasAuthoredNarrative: true,
  };

  const cardB: DecisionCardRow = {
    cardKey: "ovarian-maintenance-decision/ovarian-olaparib",
    decisionId: "ovarian-maintenance-decision",
    optionId: "ovarian-olaparib",
    sliceId: "ovarian-maintenance",
    label: "Maintenance olaparib for BRCA1/2-mutated disease",
    shortName: "Maintenance olaparib (BRCA1/2)",
    studyLabel: "SOLO-1",
    comparisonLabel: "vs Placebo",
    comparisonMode: "controlled",
    tier: "high",
    tierDisplay: "high",
    tierRule: "strongest-argument-for",
    benefitVerdict: "supported",
    tolerability: {
      standing: "manageable",
      pricedInBenefit: "priced-in-itt",
      claims: {
        favorable: [],
        manageable: [
          {
            claimId: "olaparib-anemia-profile",
            statement: "Anaemia and fatigue were the most frequent adverse events in SOLO-1.",
            summary: "Manageable anaemia",
            tier: "high",
            category: "uncomfortable-manageable",
            standing: "manageable",
            pricedInBenefit: "priced-in-itt",
            trust: "checked",
            discontinuationRate: "12%",
          },
        ],
        tolerability: [],
        severeHarm: [],
      },
      quotedClaims: [],
      patientRiskWitnesses: [],
    },
    cardSummary: {
      text: "SOLO-1 showed a large progression-free survival gain and 7-year overall survival advantage in BRCA1/2-mutated ovarian cancer.",
      claims: ["solo1-pfs"],
    },
    detailNarrative: {
      text: "SOLO-1 enrolled patients with newly diagnosed BRCA1/2-mutated advanced ovarian cancer after platinum response.",
      claims: ["solo1-pfs"],
    },
    branches: [{ cancer: "ovarian-cancer", brcaStatus: ["brca-mutated"] }],
    appliesTo: ["BRCA1/2-mutated advanced ovarian cancer after platinum response"],
    intervention: ["Olaparib"],
    requiresPrior: ["first-line-platinum"],
    conflictsWith: [],
    claims: [
      {
        id: "solo1-pfs",
        role: "for",
        summary: "SOLO-1 improved PFS.",
        statement: "Olaparib significantly prolonged progression-free survival in SOLO-1.",
        kind: "effect",
        tier: "high",
        tierDisplay: "high",
        downgrades: [],
        openDoubts: 0,
        citedPmids: ["30345884"],
        ongoingTrials: [],
      },
    ],
    openDefeaters: [],
    trialRules: [
      makeExclusionRule({
        id: "r-checked-b",
        subject: { kind: "trial", id: "solo1" },
        trust: "checked",
        quote: "* Prior treatment with a PARP inhibitor, including olaparib.",
      }),
    ],
    papers: [{ pmid: "30345884", url: "https://pubmed.ncbi.nlm.nih.gov/30345884/" }],
    trials: [{ nctId: "NCT01844986", url: "https://clinicaltrials.gov/study/NCT01844986" }],
    quotes: [],
    hasAuthoredNarrative: true,
  };

  const cardC: DecisionCardRow = {
    ...cardB,
    cardKey: "ovarian-maintenance-decision/ovarian-bevacizumab",
    optionId: "ovarian-bevacizumab",
    shortName: "Maintenance bevacizumab",
    label: "Maintenance bevacizumab",
    studyLabel: "GOG-0218",
  };

  return {
    decisionId: "ovarian-maintenance-decision",
    sliceId: "ovarian-maintenance",
    cancer: "ovarian-cancer",
    title: "Maintenance therapy after first-line platinum in ovarian cancer",
    questionTitle: "Which maintenance option fits after first-line platinum for ovarian cancer?",
    situation: { cancer: "ovarian-cancer" },
    situationText: "Advanced ovarian cancer",
    cancerParents: {},
    narrativeStatus: "authored",
    reviewedOn: "2026-12-20",
    lede: {
      text: "Compare maintenance options after platinum response.",
      claims: ["prima-pfs", "solo1-pfs"],
    },
    comparabilityMode: "incomparable",
    comparabilityHeadline: "No randomized trial compares niraparib and olaparib head to head.",
    comparabilityNarrative: {
      text: "PRIMA and SOLO-1 enrolled different populations.",
      claims: ["prima-pfs", "solo1-pfs"],
    },
    comparators: [],
    headToHeadCount: 0,
    incomparableCount: 3,
    optionGroups: [
      {
        id: "g1",
        label: "Maintenance options",
        options: [cardA.optionId, cardB.optionId, cardC.optionId],
      },
    ],
    questions: [
      {
        id: "brcaStatus",
        label: "BRCA1/2 mutation status",
        unknownValue: "unknown",
        options: [
          { value: "brca-mutated", label: "BRCA1/2 mutated", set: { brcaStatus: ["brca-mutated"] } },
          { value: "brca-wildtype", label: "No BRCA1/2 mutation", set: { brcaStatus: ["brca-wildtype"] } },
        ],
      },
    ],
    visitPrompt: "Which maintenance option fits my BRCA status and side-effect priorities?",
    toolQuestions: [],
    notes: [],
    keyClaimIds: ["prima-pfs", "solo1-pfs"],
    optionCount: 3,
    cards: [cardA, cardB, cardC],
  };
}

describe("DecisionReport side-by-side option comparator (EXP-OPTION-COMPARE)", () => {
  it("parses and round-trips ?compare=... URLs, ignores invalid IDs, deduplicates, and enforces the 2-option cap", () => {
    const valid = ["ovarian-niraparib", "ovarian-olaparib", "ovarian-bevacizumab"];

    expect(parseCompareOptionIds("ovarian-niraparib,ovarian-olaparib", valid)).toEqual([
      "ovarian-niraparib",
      "ovarian-olaparib",
    ]);

    // Silently ignores unknown/invalid IDs and deduplicates
    expect(
      parseCompareOptionIds("bad-id, ovarian-olaparib, ovarian-olaparib, unknown-2, ovarian-niraparib", valid),
    ).toEqual(["ovarian-olaparib", "ovarian-niraparib"]);

    // Enforces 2-option cap (stop rule for 3-pane 1024px–1440px readability)
    expect(MAX_COMPARE_OPTIONS).toBe(2);
    expect(
      parseCompareOptionIds("ovarian-niraparib,ovarian-olaparib,ovarian-bevacizumab", valid),
    ).toEqual(["ovarian-niraparib", "ovarian-olaparib"]);

    // Empty or single valid ID does not serialize into a compare query
    expect(serializeCompareOptionIds(["ovarian-niraparib"])).toBeUndefined();
    expect(serializeCompareOptionIds(["ovarian-niraparib", "ovarian-niraparib"])).toBeUndefined();
    expect(serializeCompareOptionIds(["ovarian-niraparib", "ovarian-olaparib"])).toBe(
      "ovarian-niraparib,ovarian-olaparib",
    );

    // decisionHref preserves decision, q, claim, and compare query params cleanly
    const href = decisionHref(
      "ovarian-maintenance",
      "ovarian-maintenance-decision",
      undefined,
      "ovarian",
      "ovarian-niraparib,ovarian-olaparib",
    );
    expect(href).toBe(
      "/decisions/ovarian-maintenance?decision=ovarian-maintenance-decision&q=ovarian&compare=ovarian-niraparib%2Covarian-olaparib",
    );
  });

  it("renders all 6 neutral comparison dimensions with exact parity to decisionReportModel helpers", () => {
    const report = makeFixtureReport();
    const cardA = report.cards[0]!;
    const cardB = report.cards[1]!;

    const html = renderToStaticMarkup(
      <DecisionReport
        report={report}
        compareParam="ovarian-niraparib,ovarian-olaparib"
        situationAnswers={{ brcaStatus: "brca-wildtype" }}
      />,
    );

    // Enters compare view with both pinned options
    expect(html).toContain('data-testid="decision-compare-view"');
    expect(html).toContain(`data-testid="compare-col-head-${cardA.optionId}"`);
    expect(html).toContain(`data-testid="compare-col-head-${cardB.optionId}"`);

    // 1. Applicability: cardA applies to brca-wildtype, cardB is ineligible with explanation
    expect(html).toContain('data-testid="compare-dim-applicability"');
    expect(html).toContain("Applies to stated situation");
    expect(html).toContain("Not applicable to stated situation");
    expect(html).toContain("Active situation context:");
    expect(html).toContain("BRCA1/2 mutation status: No BRCA1/2 mutation");

    // 2. Benefit verdict & OS caveat & priced-in note (exact helper parity)
    expect(html).toContain('data-testid="compare-dim-benefit"');
    expect(html).toContain(`Benefit: ${BENEFIT_VERDICT_LABELS.supported}`);
    const expectedCaveat = formatBenefitOutcomeCaveat(cardA);
    expect(expectedCaveat).toBeTruthy();
    expect(html).toContain(expectedCaveat!);
    const expectedPricedInA = formatPricedInBenefitNote("not-priced-late-or-fatal-vs-surrogate");
    const expectedPricedInB = formatPricedInBenefitNote("priced-in-itt");
    expect(html).toContain(expectedPricedInA!);
    expect(html).toContain(expectedPricedInB!);

    // 3. Tolerability & safety standing (exact helper parity)
    expect(html).toContain('data-testid="compare-dim-tolerability"');
    expect(html).toContain(`Tolerability: ${TOLERABILITY_STANDING_LABELS["severe-organ-risk"]}`);
    expect(html).toContain(`Tolerability: ${TOLERABILITY_STANDING_LABELS.manageable}`);
    expect(html).toContain("Treatment stopped: 12%. Dose reduced: 70.9%");

    // 4. Evidence foundation & clickable primary citations
    expect(html).toContain('data-testid="compare-dim-evidence"');
    const expectedFoundation = formatEvidenceFoundation(cardA);
    expect(expectedFoundation).toBeTruthy();
    expect(html).toContain(expectedFoundation!.headline);
    expect(html).toContain(expectedFoundation!.studyMeta);
    expect(html).toContain("https://pubmed.ncbi.nlm.nih.gov/31562799/");
    expect(html).toContain("https://clinicaltrials.gov/study/NCT02655016");
    expect(html).toContain("https://pubmed.ncbi.nlm.nih.gov/30345884/");

    // 5. Checked-only trial exclusions & verbatim source quotes untouched
    expect(html).toContain('data-testid="compare-dim-exclusions"');
    expect(html).toContain(OPTION_EXCLUSIONS_HEADING);
    expect(html).toContain(OPTION_EXCLUSIONS_NOTE);
    expect(html).toContain("* History of myelodysplastic syndrome (MDS) or acute myeloid leukemia (AML).");
    expect(html).toContain("* Prior treatment with a PARP inhibitor, including olaparib.");
    expect(html).not.toContain("Quoted exclusion must never appear");
    expect(html).not.toContain("Inferred exclusion must never appear");
    expect(html).not.toContain("Lost exclusion must never appear");
    expect(html).not.toContain("Required inclusion must never appear");

    // 6. Open questions & counter-evidence / doubts
    expect(html).toContain('data-testid="compare-dim-doubts"');
    expect(html).toContain("1 open objection");
    expect(html).toContain("1 open gap");
    expect(html).toContain("Final overall survival hazard ratio crossed 1.0 in the overall population.");
  });

  it("contains zero ranking or recommending language and includes the clinician visit print packet controls and disclaimer", () => {
    const report = makeFixtureReport();
    const html = renderToStaticMarkup(
      <DecisionReport report={report} compareParam="ovarian-niraparib,ovarian-olaparib" />,
    );

    // Strip HTML tags to inspect visible text only
    const text = html.replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\b(?:best option|recommended option|winner|superior option|top pick|preferred option)\b/i);
    expect(html).toContain("OnCo does not rank or choose between options.");

    // Printable clinician visit packet controls, header, footer, and exact plain-language disclaimer
    expect(html).toContain('data-testid="print-compare-visit"');
    expect(html).toContain("Print comparison for visit");
    expect(html).toContain('data-testid="print-visit-header"');
    expect(html).toContain('data-testid="print-visit-footer"');
    expect(html).toContain(COMPARE_VISIT_DISCLAIMER);
  });

  it("ignores invalid compareParam and stays on the standard decision report with Compare launch and pin buttons", () => {
    const report = makeFixtureReport();
    const html = renderToStaticMarkup(
      <DecisionReport report={report} compareParam="does-not-exist,still-invalid" />,
    );

    expect(html).not.toContain('data-testid="decision-compare-view"');
    expect(html).toContain('data-testid="open-compare-btn"');
    expect(html).toContain('data-testid="pin-compare-ovarian-niraparib"');
    expect(html).toContain('data-testid="pin-compare-ovarian-olaparib"');
  });

  it("adds zero Convex queries or network fetches in DecisionReportCompare.tsx", () => {
    const source = readRel("./DecisionReportCompare.tsx");
    expect(source).not.toMatch(/\buseQuery\b/);
    expect(source).not.toMatch(/\buseMutation\b/);
    expect(source).not.toMatch(/\buseAction\b/);
    expect(source).not.toMatch(/\bfetch\s*\(/);
  });

  it("formats live raw appliesTo rule strings into plain language identically on single card and comparison view, and omits unformattable raw codes", () => {
    const rawHer2Rule =
      "breast-cancer; receptorStatus=her2-positive; phase=post-neoadjuvant; pathologicResponse=rcb-i|rcb-ii|rcb-iii|residual-class-not-stated; residualNodes=ypn-positive; neoadjuvantHer2Therapy=single|dual";
    expect(isRawApplicabilityCode(rawHer2Rule)).toBe(true);

    const report = makeFixtureReport();
    const cardA: DecisionCardRow = {
      ...report.cards[0]!,
      branches: [
        {
          cancer: "breast-cancer",
          receptorStatus: ["her2-positive"],
          phase: ["post-neoadjuvant"],
          pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
          residualNodes: ["ypn-positive"],
          neoadjuvantHer2Therapy: ["single", "dual"],
        },
      ],
      appliesTo: [rawHer2Rule],
    };
    const cardB: DecisionCardRow = {
      ...report.cards[1]!,
      branches: [],
      appliesTo: ["ovarian-cancer; brcaStatus=brca-mutated|brca-wildtype"],
    };
    const patchedReport: DecisionReportRow = {
      ...report,
      cards: [cardA, cardB, report.cards[2]!],
    };

    const linesA = formatCardApplicability(cardA);
    expect(linesA).toHaveLength(1);
    expect(linesA[0]).toContain("HER2 positive");
    expect(linesA[0]).toContain("Residual lymph nodes: ypN+");
    expect(linesA[0]).not.toMatch(/[=|]/);
    expect(linesA[0]).not.toContain("receptorStatus");
    expect(linesA[0]).not.toContain("pathologicResponse");

    // When branches are absent, raw rule strings are omitted rather than leaked
    expect(formatCardApplicability(cardB)).toEqual([]);

    // Compare view renders plain language with zero raw codes
    const compareHtml = renderToStaticMarkup(
      <DecisionReport
        report={patchedReport}
        compareParam={`${cardA.optionId},${cardB.optionId}`}
      />,
    );
    const compareText = compareHtml.replace(/<blockquote\b[^>]*>[\s\S]*?<\/blockquote>/gi, " ").replace(/<[^>]+>/g, " ");
    expect(compareText).toContain(linesA[0]!);
    expect(compareText).not.toContain("receptorStatus=");
    expect(compareText).not.toContain("rcb-i|rcb-ii");
    expect(compareText).not.toContain("brcaStatus=");

    // Single option card drill-down renders the exact same plain-language line
    const singleHtml = renderToStaticMarkup(
      <DecisionReport report={patchedReport} selectedOptionId={cardA.optionId} />,
    );
    expect(singleHtml).toContain(linesA[0]!);
    expect(singleHtml).not.toContain("receptorStatus=");
    expect(singleHtml).not.toContain("rcb-i|rcb-ii");
  });

  it("all-decisions regression: renders comparison view across all 77 decisions and 837 options with zero raw internal '=' or '|' code strings", () => {
    const repoRoot = resolve(fileURLToPath(new URL("../../../../", import.meta.url)));
    const lockPath = resolve(repoRoot, "convex-edition.lock.json");
    if (!existsSync(lockPath)) return;
    const lock = JSON.parse(readFileSync(lockPath, "utf8")) as { manifestSha256?: string };
    const graphPath = lock.manifestSha256
      ? resolve(repoRoot, ".convex-edition", lock.manifestSha256, "graph.json")
      : "";
    if (!graphPath || !existsSync(graphPath)) return;

    const rawGraph = JSON.parse(readFileSync(graphPath, "utf8")) as {
      slices: Array<
        [
          string,
          {
            decisions?: Array<{
              id: string;
              title: string;
              situation?: Record<string, unknown>;
              options?: Array<Record<string, unknown>>;
            }>;
            claims?: Array<{
              id: string;
              statement?: string;
              kind?: string;
            }>;
            defeaters?: Array<{
              id: string;
              target?: string;
              kind?: string;
              statement?: string;
              status?: string;
            }>;
          },
        ]
      >;
    };

    // Simulates the exact raw `describeSituation(b)` format stored in live Convex `explorerDecisions`
    const serializeRawBranch = (b: Record<string, string | string[]>): string => {
      const parts: string[] = [];
      if (typeof b.cancer === "string") parts.push(b.cancer);
      for (const [k, v] of Object.entries(b)) {
        if (k === "cancer") continue;
        parts.push(`${k}=${Array.isArray(v) ? v.join("|") : v}`);
      }
      return parts.join("; ");
    };

    const rawCodeRe =
      /(?<![A-Za-z0-9_])(?!(?:[pPnNrR]|HR|OR|RR|CI|SD|SE|IQR)=)[a-zA-Z0-9_-]{2,}=[a-zA-Z0-9_-]+|[a-z0-9-]+\|[a-z0-9-]+/;
    const strictApplicabilityRe = /[=|]/;

    const stripQuotesAndTags = (html: string): string =>
      html
        .replace(/<blockquote\b[^>]*>[\s\S]*?<\/blockquote>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/\s+/g, " ");

    const extractSection = (html: string, testId: string): string => {
      const re = new RegExp(`<section[^>]*data-testid="${testId}"[^>]*>([\\s\\S]*?)<\\/section>`, "i");
      const m = html.match(re);
      return m ? m[1]! : "";
    };

    const sectionIds = [
      "compare-dim-applicability",
      "compare-dim-benefit",
      "compare-dim-tolerability",
      "compare-dim-evidence",
      "compare-dim-exclusions",
      "compare-dim-doubts",
    ] as const;

    let decisionsChecked = 0;
    let optionsChecked = 0;
    const leaks: Array<{ decisionId: string; section: string; match: string; snippet: string }> = [];

    for (const [sliceId, sliceData] of rawGraph.slices) {
      const decisions = sliceData.decisions ?? [];
      if (!decisions.length) continue;

      const defeatersByClaim = new Map<string, Array<{ id: string; kind: string; statement: string; status: string }>>();
      for (const d of sliceData.defeaters ?? []) {
        if (!d.target || !d.id) continue;
        const list = defeatersByClaim.get(d.target) ?? [];
        list.push({
          id: d.id,
          kind: d.kind ?? "undermining",
          statement: d.statement ?? "",
          status: d.status ?? "open",
        });
        defeatersByClaim.set(d.target, list);
      }

      const sliceClaims: ClaimRow[] = (sliceData.claims ?? []).map(c => ({
        claimId: c.id,
        statement: c.statement ?? "",
        claimKind: c.kind ?? "effect",
        defeaters: defeatersByClaim.get(c.id) ?? [],
      })) as unknown as ClaimRow[];

      for (const dec of decisions) {
        const decisionRow: Row = {
          id: dec.id,
          kind: "decision-model",
          body: dec as unknown as Record<string, Json>,
        } as unknown as Row;
        const report = buildClientDecisionReport(decisionRow, sliceId, sliceClaims);
        expect(report, `Failed to build report for ${dec.id}`).not.toBeNull();
        if (!report) continue;

        decisionsChecked++;
        // Inject raw Convex `describeSituation` strings onto every card to guard against live regression
        const liveLikeReport: DecisionReportRow = {
          ...report,
          cards: report.cards.map(card => ({
            ...card,
            appliesTo: card.branches.length > 0 ? card.branches.map(serializeRawBranch) : card.appliesTo,
          })),
        };
        optionsChecked += liveLikeReport.cards.length;

        // Verify formatCardApplicability on every option (including 1-option decisions if any)
        for (const card of liveLikeReport.cards) {
          const formatted = formatCardApplicability(card);
          for (const line of formatted) {
            if (strictApplicabilityRe.test(line)) {
              leaks.push({
                decisionId: dec.id,
                section: "formatCardApplicability",
                match: line.match(strictApplicabilityRe)?.[0] ?? "",
                snippet: line.slice(0, 140),
              });
            }
          }
        }

        if (liveLikeReport.cards.length < 2) continue;

        // Pair every option in the decision so all 837 options render through DecisionReportCompare
        const pairs: Array<[string, string]> = [];
        for (let i = 0; i < liveLikeReport.cards.length; i += 2) {
          const a = liveLikeReport.cards[i]!;
          const b = liveLikeReport.cards[i + 1] ?? liveLikeReport.cards[0]!;
          if (a.optionId !== b.optionId) pairs.push([a.optionId, b.optionId]);
        }

        for (const [optA, optB] of pairs) {
          const html = renderToStaticMarkup(
            <DecisionReport report={liveLikeReport} compareParam={`${optA},${optB}`} />,
          );
          for (const secId of sectionIds) {
            const secHtml = extractSection(html, secId);
            const secText = stripQuotesAndTags(secHtml);
            const re = secId === "compare-dim-applicability" ? strictApplicabilityRe : rawCodeRe;
            const m = secText.match(re);
            if (m) {
              const idx = m.index ?? 0;
              leaks.push({
                decisionId: dec.id,
                section: secId,
                match: m[0],
                snippet: secText.slice(Math.max(0, idx - 40), idx + 80),
              });
            }
          }
        }
      }
    }

    expect(decisionsChecked).toBeGreaterThanOrEqual(77);
    expect(optionsChecked).toBeGreaterThanOrEqual(837);
    expect(leaks, `Raw internal code leaks found: ${JSON.stringify(leaks.slice(0, 10), null, 2)}`).toEqual([]);
  });
});
