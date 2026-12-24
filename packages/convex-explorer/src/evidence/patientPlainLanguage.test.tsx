import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  CLINICAL_TERMS,
  CLINICAL_TERM_DISCLAIMER,
  CLINICAL_TERM_ORDER,
  ClinicalTermPopoverBody,
  ClinicalTermTip,
  ClinicalTermsGuideButton,
  ClinicalTermsGuideDialog,
  detectClinicalTermIds,
  type ClinicalTermId,
} from "./ClinicalTerms";
import {
  PRINT_VISIT_DISCLAIMER,
  PrintVisitFooter,
  PrintVisitHeader,
  PrintVisitSummaryButton,
} from "./VisitSummaryPrint";
import { DecisionReport } from "./DecisionReport";
import type { DecisionReportRow } from "../api";

vi.mock("convex/react", () => ({
  useQuery: () => undefined,
  useMutation: () => vi.fn(),
}));

import { TrialSpecsExplorer } from "./TrialSpecsExplorer";
import type { TrialSpecIndexPayload } from "./trialSpecsModel";

const readRel = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

const REQUIRED_TERMS: ClinicalTermId[] = [
  "ecog",
  "crcl",
  "lvef",
  "child-pugh",
  "hr",
  "os",
  "pfs",
  "orr",
  "pcr",
  "ci-95",
];

const SAMPLE_TRIAL_INDEX: TrialSpecIndexPayload = {
  version: 1,
  generatedAt: "2026-12-23",
  totalTrialsInCorpus: 7287,
  releasableCount: 1,
  noSpecCount: 0,
  unlandableCount: 0,
  cancerLabels: { nsclc: "Non-small-cell lung cancer" },
  entries: [
    {
      id: "trial-plain-test",
      nct: "NCT01234567",
      label: "PLAIN-TEST-1",
      name: "Verbatim Protocol Title With ECOG 0-1 And CrCl >= 45",
      cancers: ["nsclc"],
      phase: "3",
      status: "recruiting",
      ak: "randomized-protocol",
      gs: "trial-eligibility",
      w: "wave01",
      amin: 18,
      ecog: 1,
      crcl: 45,
      lvef: 50,
      cp: "A",
      cv: 10,
      mv: 2,
    },
  ],
};

const SAMPLE_REPORT: DecisionReportRow = {
  decisionId: "sample-decision",
  sliceId: "sample-slice",
  cancer: "breast",
  title: "Sample decision",
  questionTitle: "Verbatim question title for decision report",
  narrativeStatus: "authored",
  reviewedOn: "2026-12-20",
  lede: { text: "Verbatim lede text stays unchanged.", claims: [] },
  comparabilityMode: "head-to-head",
  comparabilityHeadline: "Verbatim comparability headline",
  comparabilityNarrative: { text: "Verbatim comparability narrative.", claims: [] },
  comparators: [],
  headToHeadCount: 1,
  incomparableCount: 0,
  optionCount: 1,
  optionGroups: [{ id: "g1", label: "Group 1", options: ["opt-1"] }],
  visitPrompt: "Verbatim visit prompt.",
  toolQuestions: [],
  notes: [],
  keyClaimIds: [],
  situation: {},
  situationText: "Sample situation",
  cancerParents: {},
  questions: [
    {
      id: "perf",
      label: "ECOG performance status",
      unknownValue: "unknown",
      options: [
        { value: "0-1", label: "ECOG 0 to 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "ECOG 2", set: { performanceStatus: ["2"] } },
      ],
    },
  ],
  cards: [
    {
      cardKey: "card:sample-decision/opt-1",
      decisionId: "sample-decision",
      optionId: "opt-1",
      sliceId: "sample-slice",
      shortName: "Regimen A",
      label: "Regimen A",
      studyLabel: "STUDY-1",
      comparisonLabel: "vs standard",
      comparisonMode: "head-to-head",
      tier: "high",
      tierDisplay: "high",
      tierRule: "direct-rct",
      benefitVerdict: "supported",
      cardSummary: { text: "Verbatim summary: OS HR 0.72 (95% CI 0.58-0.89).", claims: [] },
      detailNarrative: { text: "Verbatim detail narrative.", claims: [] },
      branches: [],
      appliesTo: ["ECOG 0-1"],
      intervention: ["regimen-a"],
      requiresPrior: [],
      conflictsWith: [],
      claims: [],
      quotes: [],
      papers: [{ pmid: "35657079", url: "https://pubmed.ncbi.nlm.nih.gov/35657079/" }],
      trials: [{ nctId: "NCT01234567", url: "https://clinicaltrials.gov/study/NCT01234567" }],
      openDefeaters: [],
      setAsideDoubts: [],
      trialCaveats: [],
      hasAuthoredNarrative: true,
    },
  ],
};

describe("Plain-language clinical & eligibility terms", () => {
  it("defines all required clinical and eligibility shorthand in calm, house-style plain English", () => {
    for (const id of REQUIRED_TERMS) {
      expect(CLINICAL_TERM_ORDER).toContain(id);
      const def = CLINICAL_TERMS[id];
      expect(def.shortLabel.length).toBeGreaterThan(0);
      expect(def.fullName.length).toBeGreaterThan(0);
      expect(def.plain.length).toBeGreaterThan(20);
      expect(def.inContext.length).toBeGreaterThan(15);

      const combined = `${def.fullName} ${def.plain} ${def.inContext}`;
      // House style: no em dashes or en dashes, no fatalistic language.
      expect(combined).not.toMatch(/[—–]/);
      expect(combined).not.toMatch(
        /\b(?:relentless|merciless|dismal|bleak|hopeless|doomed|death sentence|untreatable|barely works)\b/i,
      );
    }
    expect(CLINICAL_TERM_DISCLAIMER).toMatch(/not medical advice/i);
  });

  it("cites a verified primary https source for every clinical term and renders it in both popover and dialog", () => {
    const allTermIds = Object.keys(CLINICAL_TERMS) as ClinicalTermId[];
    expect(allTermIds.length).toBeGreaterThanOrEqual(REQUIRED_TERMS.length);

    const dialogHtml = renderToStaticMarkup(<ClinicalTermsGuideDialog open={true} onClose={() => {}} />);

    for (const id of allTermIds) {
      const def = CLINICAL_TERMS[id];
      expect(def.sourceLabel.trim().length, `${id} sourceLabel`).toBeGreaterThan(3);
      expect(def.sourceUrl, `${id} sourceUrl`).toMatch(/^https:\/\/[^\s]+$/);
      expect(def.sourceUrl, `${id} no placeholder`).not.toMatch(/example\.com|todo|placeholder/i);

      // Full dialog renders clickable primary source link with safe rel/target
      expect(dialogHtml).toContain(`data-testid="term-guide-source-${id}"`);
      expect(dialogHtml).toContain(`href="${def.sourceUrl}"`);
      expect(dialogHtml).toContain(def.sourceLabel);

      // Individual term popover body renders clickable primary source link with safe rel/target
      const popHtml = renderToStaticMarkup(
        <ClinicalTermPopoverBody def={def} headingId={`h-${id}`} bodyId={`b-${id}`} />,
      );
      expect(popHtml).toContain(`data-testid="term-tip-source-${id}"`);
      expect(popHtml).toContain(`href="${def.sourceUrl}"`);
      expect(popHtml).toContain('target="_blank"');
      expect(popHtml).toContain('rel="noopener noreferrer"');
      expect(popHtml).toContain("Source: ");
      expect(popHtml).toContain(def.sourceLabel);
    }
  });

  it("detects clinical and eligibility shorthand in interface labels", () => {
    expect(detectClinicalTermIds("ECOG performance status")).toEqual(["ecog"]);
    expect(detectClinicalTermIds("Kidney CrCl (mL/min)")).toEqual(["crcl"]);
    expect(detectClinicalTermIds("Heart LVEF (%)")).toEqual(["lvef"]);
    expect(detectClinicalTermIds("Liver (Child-Pugh)")).toEqual(["child-pugh"]);
    expect(detectClinicalTermIds("HR 0.75 · 95% CI 0.59-0.96")).toEqual(["ci-95", "hr"]);
    expect(detectClinicalTermIds("OS / PFS / ORR / pCR")).toEqual(["os", "pfs", "orr", "pcr"]);
  });

  it("renders accessible ClinicalTermTip trigger and ClinicalTermsGuideDialog with disclaimer", () => {
    const tipHtml = renderToStaticMarkup(<ClinicalTermTip term="ecog" />);
    expect(tipHtml).toContain('data-testid="term-tip-ecog"');
    expect(tipHtml).toContain('data-clinical-term="ecog"');
    expect(tipHtml).toContain('aria-label="Explain ECOG: ECOG performance status"');

    const guideBtnHtml = renderToStaticMarkup(<ClinicalTermsGuideButton />);
    expect(guideBtnHtml).toContain('data-testid="clinical-terms-trigger"');
    expect(guideBtnHtml).toContain('aria-haspopup="dialog"');

    const dialogHtml = renderToStaticMarkup(<ClinicalTermsGuideDialog open={true} onClose={() => {}} />);
    expect(dialogHtml).toContain('role="dialog"');
    expect(dialogHtml).toContain('aria-modal="true"');
    expect(dialogHtml).toContain("Press Escape to close");
    expect(dialogHtml).toContain(CLINICAL_TERM_DISCLAIMER);
    for (const id of REQUIRED_TERMS) {
      expect(dialogHtml).toContain(`data-clinical-term="${id}"`);
    }
  });
});

describe("Printable visit summary controls and @media print CSS", () => {
  it("renders Print visit summary button, print header, and print footer with disclaimer and URL", () => {
    const btnHtml = renderToStaticMarkup(<PrintVisitSummaryButton />);
    expect(btnHtml).toContain('data-testid="print-visit-summary"');
    expect(btnHtml).toContain("Print visit summary");

    const headHtml = renderToStaticMarkup(
      <PrintVisitHeader surfaceLabel="Clinical decision report" editionLabel="Narrative reviewed 2026-12-20" />,
    );
    expect(headHtml).toContain("OnCo · Visit summary");
    expect(headHtml).toContain("Clinical decision report");

    const footHtml = renderToStaticMarkup(
      <PrintVisitFooter pagePath="/decisions/tnbc-residual" editionLabel="Edition 68" />,
    );
    expect(footHtml).toContain(PRINT_VISIT_DISCLAIMER);
    expect(footHtml).toContain("https://onco.jlast.io/decisions/tnbc-residual");
    expect(footHtml).toContain("Edition 68");
  });

  it("wires plain-language term tips and print summary into TrialSpecsExplorer without altering verbatim trial copy", () => {
    const html = renderToStaticMarkup(
      <TrialSpecsExplorer
        trialId="trial-plain-test"
        params={new URLSearchParams()}
        onNavigate={() => {}}
        initialIndex={SAMPLE_TRIAL_INDEX}
      />,
    );
    expect(html).toContain('data-testid="term-tip-ecog"');
    expect(html).toContain('data-testid="term-tip-crcl"');
    expect(html).toContain('data-testid="term-tip-lvef"');
    expect(html).toContain('data-testid="term-tip-child-pugh"');
    expect(html).toContain('data-testid="print-visit-summary"');
    expect(html).toContain('data-testid="print-visit-header"');
    expect(html).toContain('data-testid="print-visit-footer"');
    // Verbatim trial record content remains untouched.
    expect(html).toContain("Verbatim Protocol Title With ECOG 0-1 And CrCl &gt;= 45");
  });

  it("wires clinical terms guide, term tips, and print summary into DecisionReport without altering verbatim report copy", () => {
    const html = renderToStaticMarkup(<DecisionReport report={SAMPLE_REPORT} />);
    expect(html).toContain('data-testid="clinical-terms-trigger"');
    expect(html).toContain('data-testid="print-visit-summary"');
    expect(html).toContain('data-testid="term-tip-ecog"');
    expect(html).toContain('data-testid="print-visit-header"');
    expect(html).toContain('data-testid="print-visit-footer"');
    // Verbatim report record content remains untouched.
    expect(html).toContain("Verbatim question title for decision report");
    expect(html).toContain("Verbatim summary: OS HR 0.72 (95% CI 0.58-0.89).");
  });

  it("defines @media print rules hiding app chrome and showing print header/footer", () => {
    const styleCss = readRel("./style.css");
    const drCss = readRel("./decisionReport.css");

    expect(styleCss).toContain("@media print");
    expect(styleCss).toContain(".print-visit-header");
    expect(styleCss).toContain(".print-visit-footer");
    expect(styleCss).toContain(".app-pane-sidebar");
    expect(styleCss).toContain(".app-pane-list");
    expect(styleCss).toContain(".dr-sit-panel");
    expect(styleCss).toContain(".ts-inspector-nav");
    expect(styleCss).toContain(".ts-feedback-link");
    expect(styleCss).toContain(".print-visit-btn");
    expect(drCss).toContain("@media print");
  });
});
