import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EvidenceCard } from "./Evidence";
import type { Evidence } from "./api";

const row: Evidence = {
  kind: "paper-result",
  key: "key/one",
  group: "test",
  rev: "revision",
  title: "Outcome",
  subtitle: null,
  hasConflict: true,
  conflictNote: "Index note",
  resultKind: "observed-proportion",
  entityId: "paper/a",
  body: {
    kind: "observed-proportion",
    endpoint: "Response",
    population: "Population A",
    subgroup: { definition: "Group A" },
    groups: [{ group: "A", numerator: 2, denominator: 8 }],
    source: { section: "full-text", location: "Table A", text: "  2 of 8\nwith response. " },
    sourceConflict: { location: "Abstract", text: "3 of 8.", note: "Different count." },
  },
};
describe("evidence rendering", () => {
  it("keeps exact passages, locations, and the canonical conflict note side by side", () => {
    const html = renderToStaticMarkup(<EvidenceCard row={row} />);
    expect(html).toContain("Kept source · full-text · Table A");
    expect(html).toContain("<blockquote>  2 of 8\nwith response. </blockquote>");
    expect(html).toContain("Conflicting source · Abstract");
    expect(html).toContain("<blockquote>3 of 8.</blockquote>");
    expect(html).toContain("Different count.");
    expect(html).not.toContain("Index note");
  });
  it("keeps the population and subgroup next to the estimate", () => {
    const html = renderToStaticMarkup(<EvidenceCard row={row} />);
    expect(html).toContain("Population A");
    expect(html).toContain("Response · Subgroup: Group A · A 2/8 (25%)");
    expect(html.match(/Group A/g)).toHaveLength(1);
  });
  it("uses the owning entity ID and retains history access if the body is absent", () => {
    const html = renderToStaticMarkup(<EvidenceCard row={{ ...row, body: null }} />);
    expect(html).toContain('href="#/entity/paper%2Fa"');
    expect(html).toContain("Revision History");
    expect(html).toContain("Body unavailable");
    expect(html).toContain("Index note");
  });
  it("links reasoning search results to their slice and kind", () => {
    const html = renderToStaticMarkup(
      <EvidenceCard row={{ ...row, kind: "claim", entityId: null, body: { statement: "Example" } }} />,
    );
    expect(html).toContain('href="#/slices/test?kind=claim"');
  });
});
