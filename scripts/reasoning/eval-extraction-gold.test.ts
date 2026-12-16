import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { paperResults } from "../../src/data/paper-results";
import { checkRow, GOLD, jatsPlainText, scoreGold, squashText, type GoldFile, type Row } from "./eval-extraction-gold";

const gold = JSON.parse(readFileSync(GOLD, "utf8")) as GoldFile;
const corpus = paperResults as unknown as Record<string, Row[]>;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** The corpus rows for the gold papers, deep-copied so an injected error never leaks into another test. */
const rows = () => clone(Object.fromEntries(gold.cases.map(c => [c.pmid, corpus[c.pmid] ?? []])));
const baseline = scoreGold(gold, rows()).totals;
const endpoint = (id: string) => gold.cases.flatMap(c => c.endpoints).find(e => e.id === id)!;
/** The row the scorer picks for a gold endpoint on the unedited corpus. */
const rowFor = (data: Record<string, Row[]>, id: string) => {
  const c = gold.cases.find(x => x.endpoints.some(e => e.id === id))!;
  const report = scoreGold({ ...gold, cases: [{ ...c, endpoints: [endpoint(id)] }] }, data);
  const rowId = report.cases[0].endpoints[0].best?.rowId;
  return data[c.pmid].find(r => r.id === rowId)!;
};

describe("gold extraction cases", () => {
  it("covers at least twelve distinct papers, mixing randomised trials with observational and registry papers", () => {
    expect(new Set(gold.cases.map(c => c.pmid)).size).toBeGreaterThanOrEqual(12);
    expect(gold.cases.filter(c => c.design.startsWith("phase-3")).length).toBeGreaterThanOrEqual(2);
    expect(gold.cases.filter(c => c.design.startsWith("observational")).length).toBeGreaterThanOrEqual(3);
  });

  it("gives every endpoint a unique id, compiling patterns, a raw passage and something to score", () => {
    const ids = gold.cases.flatMap(c => c.endpoints.map(e => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of gold.cases.flatMap(c => c.endpoints)) {
      expect(e.raw.length, e.id).toBeGreaterThan(10);
      expect(Boolean(e.expect.effect || e.expect.groups?.length), e.id).toBe(true);
      for (const p of [e.match.endpoint, e.match.subgroup, e.match.context, e.span?.location, e.span?.header,
        e.expect.effect?.group, e.expect.effect?.reference, ...(e.expect.groups ?? []).map(g => g.group)]) {
        if (p !== undefined) expect(() => new RegExp(p, "iu"), `${e.id}: ${p}`).not.toThrow();
      }
    }
    for (const c of gold.cases) expect(c.endpoints.some(e => e.primary), c.pmid).toBe(true);
  });

  it("has every gold paper in the corpus", () => {
    for (const c of gold.cases) expect(corpus[c.pmid]?.length ?? 0, c.pmid).toBeGreaterThan(0);
  });
});

describe("extraction gold scoring catches injected errors", () => {
  it("scores the unedited corpus with no silent arm swap", () => {
    expect(baseline.silentArmSwaps).toBe(0);
    expect(baseline.composite).toBeGreaterThanOrEqual(gold.floors.composite);
  });

  it("a dropped primary endpoint lowers recall, primary recall and the composite", () => {
    const data = rows();
    const victim = rowFor(data, "ml-male-liver-irr");
    data["36185725"] = data["36185725"].filter(r => r !== victim);
    const t = scoreGold(gold, data).totals;
    expect(t.matched).toBe(baseline.matched - 1);
    expect(t.primaryMatched).toBe(baseline.primaryMatched - 1);
    expect(t.composite).toBeLessThan(baseline.composite);
  });

  it("swapped arm values in a group row are a silent arm swap and cost accuracy", () => {
    const data = rows();
    const row = rowFor(data, "tc-ct26-d25");
    const [a, b] = row.groups;
    [a.summary, b.summary] = [b.summary, a.summary];
    const report = scoreGold(gold, data);
    const ep = report.cases.flatMap(c => c.endpoints).find(e => e.id === "tc-ct26-d25")!;
    expect(ep.silentArmSwap).toBe(true);
    expect(report.totals.silentArmSwaps).toBe(baseline.silentArmSwaps + 1);
    expect(report.totals.fieldsOk).toBeLessThan(baseline.fieldsOk);
    expect(report.totals.composite).toBeLessThan(baseline.composite);
  });

  it("an effect with group and reference exchanged is an arm swap", () => {
    const data = rows();
    const row = rowFor(data, "cm-pfs-fav-hr");
    [row.group, row.referenceGroup] = [row.referenceGroup, row.group];
    const t = scoreGold(gold, data).totals;
    expect(t.silentArmSwaps).toBe(baseline.silentArmSwaps + 1);
    expect(t.composite).toBeLessThan(baseline.composite);
  });

  it("a swap in a row that records the contradiction is flagged, not silent", () => {
    const data = rows();
    const row = rowFor(data, "tc-ct26-d25");
    const [a, b] = row.groups;
    [a.summary, b.summary] = [b.summary, a.summary];
    row.sourceConflict = { location: "Results", text: "x", note: "Printed order is reversed." };
    const t = scoreGold(gold, data).totals;
    expect(t.silentArmSwaps).toBe(baseline.silentArmSwaps);
    expect(t.flaggedArmSwaps).toBe(baseline.flaggedArmSwaps + 1);
  });

  it("a missing sourceConflict on a paper that contradicts itself lowers conflict detection", () => {
    const data = rows();
    delete rowFor(data, "ml-prostate-irr").sourceConflict;
    const t = scoreGold(gold, data).totals;
    expect(t.conflictsFound).toBe(baseline.conflictsFound - 1);
    expect(t.conflicts).toBeLessThan(baseline.conflicts);
    expect(t.composite).toBeLessThan(baseline.composite);
  });

  it("checks the cohort, credible bounds and probability separately from the rate", () => {
    const data = rows();
    const row = rowFor(data, "nlmt-e2-dcb");
    delete row.posteriorProbability;
    row.groups[0].credibleInterval.lower = 0;
    expect(scoreGold(gold, data).totals.fieldsOk).toBe(baseline.fieldsOk - 2);
    data["32669708"] = data["32669708"].filter(r => r !== row);
    expect(scoreGold(gold, data).totals.matched).toBe(baseline.matched - 1);
  });

  it("requires the actual conflicting reading and the inline table location", () => {
    const data = rows();
    rowFor(data, "py-bound").sourceConflict.text = "Unrelated discrepancy";
    rowFor(data, "cobi-complete").source.location = "Table 2";
    const t = scoreGold(gold, data).totals;
    expect(t.conflictsFound).toBe(baseline.conflictsFound - 1);
    expect(t.spansOk).toBe(baseline.spansOk - 1);
  });

  it("a wrong denominator is caught", () => {
    const data = rows();
    // 137 low-grade cases over all 1150 patients instead of over the 177 with ILD.
    rowFor(data, "td-lowgrade-of-cases").groups[0].denominator = 1150;
    const t = scoreGold(gold, data).totals;
    expect(t.fieldsOk).toBe(baseline.fieldsOk - 1);
    expect(t.composite).toBeLessThan(baseline.composite);
  });

  it("a wrong CI bound and a wrong p value are each caught", () => {
    const data = rows();
    const row = rowFor(data, "cm-os-ip-hr");
    row.confidenceInterval.upper = 0.91;
    rowFor(data, "tc-ct26-d18").hypothesisTest.pValue = 0.11;
    expect(scoreGold(gold, data).totals.fieldsOk).toBe(baseline.fieldsOk - 2);
  });

  it("a quote that no longer holds the gold span, or a lost table header, lowers provenance", () => {
    const data = rows();
    const row = rowFor(data, "gu-k1");
    row.source = { ...row.source, text: "Knowledge 1 | 89 (58.6%)" };
    delete row.source.tableHeader;
    const t = scoreGold(gold, data).totals;
    expect(t.spansOk).toBe(baseline.spansOk - 2);
    expect(t.provenance).toBeLessThan(baseline.provenance);
  });
});

describe("helpers", () => {
  it("compares quotes across dash, middle-dot and table-cell spacing variants", () => {
    expect(squashText("HR 0·73 [95% CI 0·62–0·87]")).toBe(squashText("HR 0.73 [95% CI 0.62-0.87]"));
    expect(squashText("a |b|  c")).toBe(squashText("a | b | c"));
  });

  it("reads table cells from JATS joined by bars and decodes entities", () => {
    const xml = "<table><tr><td>Males</td><td>8603 (44.0)</td></tr></table><p>A&#x2013;B &amp; C</p>";
    expect(squashText(jatsPlainText(xml))).toContain(squashText("Males | 8603 (44.0)"));
    expect(jatsPlainText(xml)).toContain("A–B & C");
  });

  it("accepts a one-sided upper bound where the gold gives only an upper limit", () => {
    const ep = endpoint("z-os-hr");
    const check = checkRow(ep, { group: "Sentinel node dissection alone", referenceGroup: "Axillary dissection", estimate: 0.85,
      confidenceBound: { levelPercent: 95, direction: "upper", value: 1.16 }, hypothesisTest: { pValue: 0.02 } });
    expect(check.fields.every(f => f.ok)).toBe(true);
  });
});
