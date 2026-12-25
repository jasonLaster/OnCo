import { describe, expect, it } from "vitest";
import { PaperResultSchema, reviewResultNumbers } from "./paper-result";
import { migratePaper, uncovered } from "./paper-result-v2-migrate";

const conflicts = (over: Record<string, unknown>) => reviewResultNumbers({
  kind: "observed-proportion", id: "x", cohort: "c", endpoint: "Response", endpointType: "clinical", population: "p",
  groupBasis: "assigned-treatment", analysis: "primary",
  source: { section: "full-text", url: "https://example.org", location: "Results", text: "Response was recorded." },
  groups: [{ group: "A", numerator: 5, denominator: 10 }, { group: "B", numerator: 9, denominator: 10 }],
  ...over,
} as never).conflicts;
const table = (text: string) => conflicts({ source: { section: "full-text", url: "https://example.org", location: "Table 1", text } });

describe("paper result conflict rules", () => {
  it("reads an aligned row by column, and still flags exchanged arms", () => {
    expect(table("Outcome | Total | A | B\nRate | 14 | 5 | 9")).toEqual([]);
    expect(table("Outcome | Total | A | B\nRate | 14 | 9 | 5")).toContain("groups: values under different arm headings");
  });

  it("does not treat a slash inside one heading cell as a two-level heading", () => {
    expect(table("Grade 3 / 4 | A | B\nRate | 9 | 5")).toContain("groups: values under different arm headings");
  });

  it("holds a single-grade row to that grade when the higher grades are negated", () => {
    const row = (minimum: number, maximum: number) => conflicts({ endpointType: "safety",
      endpoint: "Grade 3 adverse events (no grade 4 or 5 events)", adverseEventGrade: { minimum, maximum },
      source: { section: "full-text", url: "https://example.org", location: "Results", text: "No grade 4/5 events occurred." } });
    expect(row(3, 3)).toEqual([]);
    expect(row(4, 5)).toContain("adverseEventGrade: expected grade 3");
  });

  it("does not demand a single row-level grade when groups separate multiple grade bands", () => {
    expect(conflicts({
      endpointType: "safety",
      endpoint: "Haematological adverse events - Anaemia (Grade 1–2 and Grade 3–4)",
      groups: [
        { group: "Drug / Grade 1–2", numerator: 5, denominator: 10 },
        { group: "Drug / Grade 3–4", numerator: 2, denominator: 10 },
      ],
      source: { section: "full-text", url: "https://example.org", location: "Table 2", text: "Anaemia Grade 1–2 5/10, Grade 3–4 2/10." },
    })).toEqual([]);
  });

  it("supports standalone risk-difference results and carries trust through v2 migration", () => {
    const rd = PaperResultSchema.parse({
      kind: "risk-difference",
      id: "rd-test",
      endpoint: "Deaths at 5 years",
      population: "ITT",
      groupBasis: "assigned-treatment",
      group: "Arm A",
      referenceGroup: "Arm B",
      percentagePoints: -5.1,
      confidenceInterval: { levelPercent: 95, lower: -10, upper: -0.2 },
      trust: "quoted",
      source: { section: "full-text", text: "Absolute risk difference -5.1 (-10 to -0.2)." },
    });
    const doc = migratePaper([rd]);
    expect(doc.results[0]).toMatchObject({ kind: "contrast", statistic: "risk-difference", trust: "quoted" });
    expect(uncovered(rd, doc.results[0]!, doc)).toEqual([]);

    const propRd = PaperResultSchema.parse({
      kind: "risk-difference",
      id: "rd-prop-test",
      endpoint: "Remission at week 12",
      population: "ITT",
      groupBasis: "assigned-treatment",
      group: "Arm A",
      referenceGroup: "Arm B",
      proportionDifference: 0.031,
      confidenceInterval: { levelPercent: 97.5, lower: -0.052, upper: 0.083 },
      trust: "quoted",
      source: { section: "full-text", text: "Risk difference 0.031 (−0.052 to 0.083)." },
    });
    expect(reviewResultNumbers(propRd).missing).toEqual([]);
    const propDoc = migratePaper([propRd]);
    expect(propDoc.results[0]).toMatchObject({ kind: "contrast", statistic: "risk-difference", estimate: { scale: "measure", unit: "proportion", value: 0.031 } });
    expect(uncovered(propRd, propDoc.results[0]!, propDoc)).toEqual([]);
  });
});
