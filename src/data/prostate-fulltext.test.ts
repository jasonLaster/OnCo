import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { paperResults } from "./paper-results";
import { applyProstateReading, prostateFulltextPapers } from "./prostate-fulltext";
import readings from "./prostate-fulltext-readings.json";

const papers = () => graph().kind("paper");
const byPmid = (pmid: string) => papers().find(p => p.pmid === pmid)!;
const pmids = () => [...prostateFulltextPapers.map(p => p.pmid!), ...Object.keys(readings).map(id => graph().must(id) as { pmid?: string }).map(p => p.pmid!)];

describe("prostate papers read in full", () => {
  it("is twenty-five distinct papers, each with results on its page record", () => {
    const all = pmids();
    expect(new Set(all).size).toBe(25);
    for (const pmid of all) {
      expect(paperResults[pmid]?.length, pmid).toBeGreaterThan(0);
      expect(byPmid(pmid).reportedResults?.length, pmid).toBe(paperResults[pmid].length);
      expect(papers().filter(p => p.pmid === pmid), pmid).toHaveLength(1);
    }
  });

  it("replaces an abstract-only stub's placeholder text and drops its ingest tag", () => {
    const paper = byPmid("30355464");
    expect(paper.tags).not.toContain("europepmc-ingest");
    expect(paper.tldr).not.toMatch(/matched/i);
    expect(paper.findings?.length).toBeGreaterThan(0);
  });

  it("leaves an editor's record in its own words", () => {
    const written = { id: "paper-ferraldeschi-pten-protein-loss-abiraterone-eur-urol-2015", kind: "paper" as const, tags: [], tldr: "The editor's sentence.", findings: ["The editor's finding."] };
    const out = applyProstateReading(written as never) as { tldr: string; findings: string[]; biomarkerDefinitions?: unknown[] };
    expect(out.tldr).toBe("The editor's sentence.");
    expect(out.findings).toEqual(["The editor's finding."]);
    expect(out.biomarkerDefinitions?.length).toBeGreaterThan(0);
  });

  it("carries the new shapes on real records", () => {
    const kinds = (pmid: string) => paperResults[pmid];
    expect(kinds("30355464").some(r => r.kind === "restricted-mean-time")).toBe(true);
    expect(kinds("37269841").some(r => "patientReported" in r && r.patientReported?.meaningfulChange?.points === 10)).toBe(true);
    expect(kinds("33538782").some(r => r.kind === "observed-proportion" && r.difference?.confidenceBound?.value === -3.4)).toBe(true);
    expect(kinds("41101975").some(r => r.kind === "landmark-rate" && r.estimand === "cumulative-incidence")).toBe(true);
    expect(kinds("33634707").some(r => r.kind === "diagnostic-accuracy" && r.measures.some(m => m.percentRange))).toBe(true);
    expect(kinds("39839782").some(r => r.kind === "pharmacokinetics" && r.parameter === "absorbed-dose")).toBe(true);
    expect(kinds("35598359").some(r => r.kind === "adverse-event-table" && r.events.some(e => e.counts.some(c => c.exposureRate)))).toBe(true);
  });

  it("keeps one comparison's design off a platform trial's record", () => {
    const g = graph();
    expect((g.must("stampede") as { arms?: unknown[] }).arms).toBeUndefined();
    expect((byPmid("30355464") as { studyDesign?: { arms?: unknown[] } }).studyDesign?.arms?.length).toBe(2);
  });

  it("keeps two MIRAGE interaction bounds without turning them into exact p-values", () => {
    const bounds = byPmid("36633877").reportedResults?.filter(r => r.kind === "interaction-test");
    expect(bounds?.map(r => [r.modifier, r.hypothesisTest.relation, r.hypothesisTest.pValue])).toEqual([
      ["Baseline International Prostate Symptom Score", "greater-than", 0.1],
      ["Baseline prostate volume", "greater-than", 0.1],
    ]);
  });

  it("keeps the OSPREY post-hoc accuracy estimate and interval on their printed scales", () => {
    const results = byPmid("33634707").reportedResults;
    const postHoc = results?.find(r => r.kind === "diagnostic-accuracy" && r.subgroup?.prespecified === false);
    expect(postHoc).toMatchObject({
      source: { location: "Figure 3 (printed labels, transcribed)" },
      measures: expect.arrayContaining([
        { measure: "sensitivity", percent: 60, confidenceIntervalProportion: { lower: 0.44, upper: 0.76 } },
      ]),
    });
  });

  it("preserves the printed response risk ratios from both niraparib trials", () => {
    const risks = (pmid: string) => byPmid(pmid).reportedResults?.filter(
      r => r.kind === "relative-effect" && r.measure === "risk-ratio",
    );
    expect(risks("36952634")).toMatchObject([
      { endpoint: "Objective response", estimate: 2.13 },
      { endpoint: "Objective response", estimate: 1.86 },
    ]);
    expect(risks("41057655")).toHaveLength(6);
    expect(risks("41057655")).toContainEqual(expect.objectContaining({
      endpoint: "Objective response", estimate: 0.97,
      confidenceInterval: { levelPercent: 95, lower: 0.83, upper: 1.15 },
    }));
  });

  it("retains all three ProtecT baseline mental-health means and the printed typography", () => {
    const result = byPmid("27415448").reportedResults?.find(
      r => r.kind === "continuous-summary" && r.endpoint === "Baseline SF-12 mental health score",
    );
    expect(result).toMatchObject({
      groups: [
        { group: "Active monitoring", summary: { statistic: "mean", value: 53.4 } },
        { summary: { statistic: "mean", value: 54.5 } },
        { summary: { statistic: "mean", value: 53.9 } },
      ],
    });
    expect(result?.source.text).toContain("53. 4 (8.2)");
  });
});
