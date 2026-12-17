import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleReader } from "./ArticlePane";
import { annotationsFor } from "./annotations";
import type { Article, ClaimRow } from "./api";

const article: Article = {
  pmid: "123",
  pmcid: "PMC456",
  title: "Test trial",
  journal: "Journal",
  year: "2020",
  authors: "Trial group",
  pubType: "Trial",
  isOpenAccess: true,
  sourceKind: "pmc-fulltext",
  doi: "",
  externalUrls: { pubmed: "https://pubmed.ncbi.nlm.nih.gov/123/" },
  abstract: [{ id: "a0", text: "The abstract reports 10 cases." }],
  sections: [
    {
      id: "s0",
      level: 1,
      heading: "Results",
      blocks: [
        { type: "paragraph", id: "p0", text: "In this trial, 9 cases were reported." },
        {
          type: "table",
          id: "t1",
          label: "Table 2",
          headers: [["Event", "Count"]],
          rows: [
            ["Cases", "9"],
            ["Other", "8"],
          ],
        },
      ],
    },
  ],
};

function render(
  text: string,
  paper: Article | null = article,
  selected = 0,
  applicability: Record<string, string> = { cohort: "Trial only" },
  location?: string,
) {
  const claim: ClaimRow = {
    sliceId: "slice",
    claimId: "claim",
    cancer: "",
    subtypes: [],
    settings: [],
    stages: [],
    rcb: [],
    drugs: [],
    strategies: [],
    targets: [],
    payloads: [],
    endpoint: null,
    signal: "safety",
    isZeroCount: false,
    hasConflict: true,
    inDecision: false,
    decisions: [],
    premises: [],
    evidenceKey: "123/result",
    pmid: "123",
    paperId: null,
    paperTitle: null,
    paperYear: null,
    defeaters: [],
    rev: "1",
    body: null,
    kind: "claim",
    key: "slice/claim",
    claimKind: "rate",
    statement: "Nine cases in the trial.",
    openDefeatersCount: 1,
    evidenceItems: [
      {
        key: "123/result",
        resultId: "result",
        pmid: "123",
        rev: "1",
        direction: "supports",
        hasConflict: true,
        applicability,
        body: {
          kind: "observed-proportion",
          groups: [{ group: "all", numerator: 9, denominator: 100 }],
          source: { text, section: "full-text", ...(location ? { location } : {}) },
          sourceConflict: { text: "The abstract reports 10 cases.", location: "Abstract", note: "Counts differ." },
        },
      },
    ],
  };
  const annotations = annotationsFor(claim);
  return renderToStaticMarkup(
    <ArticleReader article={paper} annotations={annotations} active={annotations[selected]!} retry={() => {}} />,
  );
}

describe("annotated article", () => {
  it("marks just the passage with an inline claim, estimate and conflict link", () => {
    const html = render("9 cases were reported");
    expect(html).toContain('In this trial, <mark class="article-highlight">9 cases were reported</mark>.');
    for (const value of [
      "Supports",
      "Nine cases in the trial.",
      "all 9/100",
      "Counts differ.",
      "Jump to conflicting passage",
      "Trial only",
      "1 open defeater",
      "Matched in full text · Results",
      "Next annotation",
      "Previous annotation",
      "Close article",
      "PubMed",
    ])
      expect(html).toContain(value);
    expect(html).not.toContain("pinned-quote");
  });
  it("attaches the note immediately after its table row", () => {
    const html = render("Cases | 9");
    expect(html).toContain(
      '<tr class="article-row-highlight"><td>Cases</td><td>9</td></tr><tr class="article-row-note">',
    );
    expect(html).toContain("Matched in full text · Results · Table 2");
  });
  it("navigates to a conflicting abstract without assigning it the kept estimate", () => {
    const html = render("Cases | 9", article, 1);
    expect(html).toContain("Matched in abstract");
    expect(html).toContain("Kept estimate");
    expect(html).toContain("Jump to kept passage");
  });
  it("pins the unmodified quote and estimate for missing full text or a failed lookup", () => {
    for (const data of [null, { ...article, sections: [], sourceKind: "abstract-only" as const }]) {
      const html = render("Verbatim | 9 (9%)", data);
      expect(html).toContain("Passage shown in pinned quote card");
      expect(html).toContain("<blockquote>Verbatim | 9 (9%)</blockquote>");
      expect(html).toContain("all 9/100");
      expect(html).not.toContain("<mark");
    }
  });
  it("highlights every row of a flattened multi-row quote and attaches one note after the block", () => {
    const multi: Article = {
      ...article,
      sections: [
        {
          id: "s0",
          level: 1,
          heading: "Safety",
          blocks: [
            {
              type: "table",
              id: "t2",
              label: "Table 2",
              headers: [["Event", "Arm A", "Arm B"]],
              rows: [
                ["Any grade 3/4 event", "96 (43)", "149 (67)"],
                ["Serious event", "64 (29)", "61 (28)"],
                ["Event leading to discontinuation", "11 (5)", "20 (9)"],
                ["Event leading to death", "6 (3)", "8 (4)"],
              ],
            },
          ],
        },
      ],
    };
    const html = render(
      "Any grade 3/4 event 96 (43) 149 (67)\nSerious event 64 (29) 61 (28)\nEvent leading to discontinuation 11 (5) 20 (9)",
      multi,
      0,
      undefined,
      "Table 2, Event leading to discontinuation",
    );
    expect(html.match(/class="article-row-highlight/g)).toHaveLength(3);
    expect(html).toContain('<tr class="article-row-highlight is-focus"><td>Event leading to discontinuation</td>');
    expect(html.match(/article-row-note/g)).toHaveLength(1);
    expect(html).toContain(
      '<td>20 (9)</td></tr><tr class="article-row-note">',
    );
    expect(html).toContain("Matched in full text · Safety · Table 2 · 3 rows");
    expect(html).not.toContain("pinned-quote");
  });
  it("keeps the stored PDF link and shows each repeated note once", () => {
    const html = render(
      "9 cases were reported",
      { ...article, pdfUrl: "https://files.example/paper.pdf", pdfBytes: 2_400_000 },
      0,
      { immature: "Few events so far.", imprecise: "Few events so far." },
    );
    expect(html).toContain("PDF (2.3 MB) ↗");
    expect(html).toContain("Immature data · Imprecise");
    expect(html.match(/Few events so far\./g)).toHaveLength(1);
  });
});
