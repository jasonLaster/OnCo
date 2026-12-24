import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { EntityDetail, HeadRow } from "../api";

const mockUseQuery = vi.fn();
vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

import { EntityPaperResultsSection } from "./EntityResults";
import { EvidenceCard } from "../Evidence";

const QUOTED_ROW: HeadRow = {
  kind: "paper-result",
  key: "paper-result:28106903:asian-rd-continuous-treated-over-2-years",
  rev: "rev-quoted-1",
  seq: 1,
  group: "28106903",
  body: {
    id: "asian-rd-continuous-treated-over-2-years",
    kind: "observed-proportion",
    trust: "quoted",
    endpoint: "Treatment for >2 years",
    population: "Asian subpopulation",
    groupBasis: "assigned-treatment",
    assessment: "at 24 May 2013 data cut-off",
    groups: [{ group: "Rd continuous", numerator: 12, denominator: 36 }],
    source: {
      section: "full-text",
      location: "[p10]",
      text: "As of the 24 May 2013 data cut-off, one-third of the patients (n = 12) in the Rd continuous arm were treated for >2 years.",
    },
  },
};

const CHECKED_ROW: HeadRow = {
  kind: "paper-result",
  key: "paper-result:28106903:first-asian-os-hr",
  rev: "rev-checked-1",
  seq: 2,
  group: "28106903",
  body: {
    id: "first-asian-os-hr",
    kind: "relative-effect",
    trust: "checked",
    endpoint: "Overall survival",
    population: "Asian subpopulation",
    groupBasis: "assigned-treatment",
    measure: "hazard-ratio",
    intervention: "Rd continuous",
    comparator: "MPT",
    estimate: 0.68,
    confidenceInterval: { levelPercent: 95, lower: 0.48, upper: 0.96 },
    source: {
      section: "full-text",
      location: "Results",
      text: "Rd continuous improved overall survival versus MPT (HR 0.68, 95% CI 0.48 to 0.96).",
    },
  },
};

const PAPER_DETAIL: EntityDetail = {
  entity: {
    entityId: "paper-28106903",
    kind: "paper",
    name: "Lenalidomide plus low-dose dexamethasone vs MPT in Asian patients with NDMM (FIRST)",
    pmid: "28106903",
    year: 2017,
    tldr: "",
    hasFullText: true,
    conflictCount: 0,
    tags: [],
    edgeCount: 2,
    resultCount: 2,
  },
  payload: { pmid: "28106903" },
  edgesByKind: {},
  totalEdgesLoaded: 0,
  linkedPmids: ["28106903"],
  paperResults: [QUOTED_ROW, CHECKED_ROW],
};

describe("Quoted (display-only) paper results UI", () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
    mockUseQuery.mockReturnValue({
      pmid: "28106903",
      paper: PAPER_DETAIL.entity,
      rows: [QUOTED_ROW, CHECKED_ROW],
    });
  });

  it("renders a visible display-only disclaimer banner and per-card badge for quoted results", () => {
    const html = renderToStaticMarkup(
      <EntityPaperResultsSection
        data={PAPER_DETAIL}
        selectedPmid=""
        onSelectPmid={() => {}}
      />,
    );

    expect(html).toContain('data-testid="quoted-results-disclaimer"');
    expect(html).toContain("Quoted results (display-only · 1 result).");
    expect(html).toContain("feed evidence grades, clinical verdicts, trial eligibility, or Lean certificates");
    expect(html).toContain('data-trust="quoted"');
    expect(html).toContain('data-trust="checked"');
    expect(html).toContain('data-testid="quoted-result-badge"');
    expect(html).toContain("Quoted · display-only");
    // Only the quoted card gets the quoted badge, not the checked card
    expect(html.match(/data-testid="quoted-result-badge"/g)?.length).toBe(1);
  });

  it("omits the quoted disclaimer banner when all results are checked", () => {
    mockUseQuery.mockReturnValue({
      pmid: "28106903",
      paper: PAPER_DETAIL.entity,
      rows: [CHECKED_ROW],
    });
    const html = renderToStaticMarkup(
      <EntityPaperResultsSection
        data={{ ...PAPER_DETAIL, paperResults: [CHECKED_ROW] }}
        selectedPmid=""
        onSelectPmid={() => {}}
      />,
    );

    expect(html).not.toContain('data-testid="quoted-results-disclaimer"');
    expect(html).not.toContain('data-testid="quoted-result-badge"');
  });

  it("renders inline disclaimer and badge on EvidenceCard for quoted paper-result rows", () => {
    const quotedHtml = renderToStaticMarkup(<EvidenceCard row={QUOTED_ROW} />);
    expect(quotedHtml).toContain('data-testid="quoted-result-disclaimer"');
    expect(quotedHtml).toContain('data-testid="quoted-result-badge"');
    expect(quotedHtml).toContain("Quoted result (display-only)");

    const checkedHtml = renderToStaticMarkup(<EvidenceCard row={CHECKED_ROW} />);
    expect(checkedHtml).not.toContain('data-testid="quoted-result-disclaimer"');
    expect(checkedHtml).not.toContain('data-testid="quoted-result-badge"');
  });
});
