import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { PaperResultSchema, resultNumbers, type PaperResult } from "./paper-result";
import { paperResults } from "../data/paper-results";

const all = Object.entries(paperResults).flatMap(([pmid, results]) => results.map(r => ({ pmid, r })));
const pick = <K extends PaperResult["kind"]>(pmid: string, kind: K) =>
  paperResults[pmid].find((r): r is Extract<PaperResult, { kind: K }> => r.kind === kind)!;

/** Publications print 0·56 and .006 for 0.56 and 0.006; thin spaces separate digits from units. */
const numericText = (text: string) => text.normalize("NFKC")
  .replace(/·/g, ".")
  .replace(/(^|[^0-9])\.(\d)/g, "$10.$2");

describe("publication results", () => {
  it("preserves each reviewed result in the graph", () => {
    const papers = graph().kind("paper");
    for (const [pmid, results] of Object.entries(paperResults)) {
      expect(papers.find(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid)?.reportedResults, pmid).toEqual(results);
    }
  });

  it("finds every recorded number in the sentence it was read from", () => {
    const missing = all.flatMap(({ pmid, r }) => {
      const text = numericText(r.source.text);
      return resultNumbers(r)
        .filter(n => ![String(n), n.toFixed(1), n.toFixed(2), n.toFixed(3)].some(form => text.includes(form)))
        .map(n => `${pmid} ${r.kind}: ${n}`);
    });
    expect(missing).toEqual([]);
  });

  it("rejects impossible counts, count fields on estimates and repeated group labels", () => {
    const pcr = pick("32966830", "observed-proportion");
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [{ group: "Arm", numerator: 3, denominator: 2 }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [pcr.groups[0], pcr.groups[0]] }).success).toBe(false);
    const estimate = pick("32053137", "model-estimated-proportion");
    expect(PaperResultSchema.safeParse({
      ...estimate, groups: [{ ...estimate.groups[0], numerator: 3, denominator: 5 }],
    }).success).toBe(false);
  });

  it("requires an interval or a test before a ratio can be read", () => {
    const bare = { ...pick("41062831", "relative-effect"), confidenceInterval: undefined };
    expect(PaperResultSchema.safeParse(bare).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...bare, hypothesisTest: { pValue: 0.01 } }).success).toBe(true);
  });

  it("keeps the two co-primary significance decisions distinct", () => {
    const decisions = paperResults["32966830"].map(r => {
      const test = r.kind === "observed-proportion" ? r.hypothesisTest : undefined;
      return test?.prespecifiedAlpha === undefined ? undefined : test.pValue < test.prespecifiedAlpha;
    });
    expect(decisions).toEqual([true, false]);
  });

  it("separates a randomized treatment effect from a prognostic association", () => {
    // KEYNOTE-522 compares assigned arms; BRE12-158 compares patients by measured ctDNA status.
    expect(pick("35139274", "relative-effect").groupBasis).toBe("assigned-treatment");
    expect(pick("32644110", "relative-effect").groupBasis).toBe("measured-characteristic");
    // FUTURE-SUPER randomized patients to acting on a subtype, not to one drug.
    expect(pick("38211606", "relative-effect").groupBasis).toBe("assigned-strategy");
  });

  it("keeps medians that were not reached as a stated value rather than a number", () => {
    expect(pick("32644110", "median-time-to-event").groups.map(g => g.median)).toEqual([32.5, "not-reached"]);
  });
});
