import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32 } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { build, parseSpec, run } from "./build-results";

const xml = `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmc">456</article-id></article-meta></front><body>
  <sec><title>Results</title><p>Response occurred in 31 of 57 patients with everolimus and 15 of 52 with placebo.</p>
    <p>Discontinuation was 9% with everolimus. Discontinuation was 4% with placebo.</p></sec>
  <table-wrap><label>Table 1</label><caption><p>Adverse events</p></caption><table>
    <thead><tr><th>Event</th><th>Everolimus (n&#x2009;=&#x2009;57)</th><th>Placebo (n&#x2009;=&#x2009;52)</th></tr></thead>
    <tbody><tr><td>Fatigue</td><td>14 (25)</td><td>6 (12)</td></tr><tr><td>Nausea</td><td>9 (16)</td><td>4 (8)</td></tr></tbody>
  </table><table-wrap-foot><fn><label>a</label><p>Safety population only.</p></fn></table-wrap-foot></table-wrap>
</body></article>`;

// A two-table appendix whose header line repeats, as a stored ZIP holding word/document.xml.
const cell = (t: string) => `<w:tc><w:p><w:r><w:t>${t}</w:t></w:r></w:p></w:tc>`;
const row = (...c: string[]) => `<w:tr>${c.map(cell).join("")}</w:tr>`;
const para = (t: string) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
const documentXml = `<w:document><w:body>${para("Supplementary Table 1. Deaths in the intention to treat population")}
  <w:tbl>${row("", "Everolimus", "Placebo")}${row("Deaths", "", "12", "9")}</w:tbl>${para("Supplementary Table 2. Deaths in the safety population")}
  <w:tbl>${row("", "Everolimus", "Placebo")}${row("Deaths", "7", "5")}</w:tbl>${para("End of the appendix. ".repeat(6))}</w:body></w:document>`;
function zip(name: string, data: Buffer) {
  const n = Buffer.from(name), local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt32LE(crc32(data), 16); central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24); central.writeUInt16LE(n.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + n.length, 12); end.writeUInt32LE(local.length + n.length + data.length, 16);
  return Buffer.concat([local, n, data, central, n, end]);
}

const home = mkdtempSync(join(tmpdir(), "onco-build-test-"));
const cache = join(home, "onco-jats");
mkdirSync(join(cache, "supp", "PMC456", "files"), { recursive: true });
writeFileSync(join(cache, "PMC456.xml"), xml);
writeFileSync(join(cache, "supp", "PMC456", "files", "s1.docx"), zip("word/document.xml", Buffer.from(documentXml)));
writeFileSync(join(cache, "supp", "PMC456", "files.complete"), "1 files\n");
afterAll(() => rmSync(home, { recursive: true, force: true }));

const responded = { r: "p1", from: "Response occurred", to: "with placebo.", at: "Results" };
const base = {
  id: "t-orr", cohort: "c1", kind: "observed-proportion", endpoint: "Response", endpointType: "clinical", population: "Test population",
  groupBasis: "assigned-treatment", assessment: "Investigator assessment", source: "@orr",
  groups: { eve: { numerator: 31, denominator: 57 }, pbo: { numerator: 15, denominator: 52 } },
};
type Paper = Record<string, unknown>;
const spec = (paper: Paper = {}) => ({ papers: [{ pmid: "123", pmcid: "PMC456", arms: { eve: "Everolimus", pbo: "Placebo" },
  quotes: { orr: responded }, rows: [base], ...paper }] });
const errors = async (paper: Paper) => (await build(spec(paper), { cache })).errors.join("\n");
const quoting = (quote: unknown, field = "source") => errors({ quotes: { orr: responded, q: quote },
  rows: [field === "source" ? { ...base, source: "@q" } : { ...base, [field]: field === "sourceConflict" ? { q: "@q", note: "n" } : "@q" }] });
const text = async (quote: unknown) => {
  const built = await build(spec({ quotes: { q: quote }, rows: [{ ...base, source: "@q" }] }), { cache });
  expect(built.errors).toEqual([]);
  return (built.batch["123"][0].source as { text: string }).text;
};

describe("expanding a spec", () => {
  it("inherits by layer, names arms by key and copies each quote with its place", async () => {
    const built = await build(spec({
      blocks: { pop: { population: "Block population", cohort: "c1" }, safety: { analysisSet: "safety" } },
      all: { endpointType: "clinical", groupBasis: "assigned-treatment", analysis: "secondary" },
      rows: [{ with: { use: "pop", endpoint: "Response" }, rows: [
        { id: "t-orr", kind: "observed-proportion", assessment: "Investigator", source: "@orr", groups: base.groups },
        { kind: "adverse-event-table", use: ["safety"], analysis: null, endpointType: null, endpoint: null, cohort: null, source: "@orr",
          groups: { eve: { denominator: 57 } }, events: [{ term: "Fatigue", counts: { pbo: { n: 6 }, eve: { n: 14 } } }] },
      ] }],
    }), { cache });
    expect(built.errors).toEqual([]);
    const [first, second] = built.batch["123"];
    expect(first).toEqual({ id: "t-orr", cohort: "c1", kind: "observed-proportion", endpoint: "Response", endpointType: "clinical",
      population: "Block population", groupBasis: "assigned-treatment", analysis: "secondary", assessment: "Investigator",
      groups: [{ group: "Everolimus", numerator: 31, denominator: 57 }, { group: "Placebo", numerator: 15, denominator: 52 }],
      source: { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", location: "Results",
        text: "Response occurred in 31 of 57 patients with everolimus and 15 of 52 with placebo." } });
    // The counts keep the order written, each under the arm its key names.
    expect(second.events).toEqual([{ term: "Fatigue", counts: [{ group: "Placebo", n: 6 }, { group: "Everolimus", n: 14 }] }]);
    expect(Object.keys(second)).not.toContain("analysis");
    expect(built.rows[0].origin).toMatchObject({ endpointType: "all", population: "block pop", endpoint: "set 1", groups: "row" });
  });

  it("copies table rows, footnotes, appendix lines and joined paragraphs", async () => {
    expect(await text({ r: "t1.r2", has: "Fatigue" })).toBe("Fatigue | 14 (25) | 6 (12)");
    expect(await text({ grid: "t1.r1", has: "Everolimus" })).toBe("Event | Everolimus (n\u2009=\u200957) | Placebo (n\u2009=\u200952)");
    // The inventory flattens thin spaces; an anchor typed with a plain space still finds them in the grid row.
    expect(await text({ grid: "t1.r1", from: "Everolimus (n = 57)" })).toBe("Everolimus (n\u2009=\u200957) | Placebo (n\u2009=\u200952)");
    expect(await text({ r: "t1.r2", note: 1, has: "Safety population" })).toContain("Safety population only.");
    expect(await text({ join: " ", of: [{ r: "p1", from: "15 of 52" }, { r: "p2", to: "9% with everolimus." }] }))
      .toBe("15 of 52 with placebo. Discontinuation was 9% with everolimus.");
    expect(await text({ supp: "s1.docx", page: 1, line: "Deaths |", before: "Supplementary Table 2" })).toBe("Deaths |  | 12 | 9");
    expect(await text({ supp: "s1.docx", page: 1, line: "Deaths | 12", cells: "nonempty", before: "Supplementary Table 2" })).toBe("Deaths | 12 | 9");
    expect(await text({ supp: "s1.docx", page: 1, line: "Deaths |", after: "Supplementary Table 2" })).toBe("Deaths | 7 | 5");
  });
});

describe("failing loudly", () => {
  it("names the row for a wrong region, a missing anchor and a repeated anchor", async () => {
    expect(await quoting({ r: "p2", from: "Response occurred" })).toBe('t-orr: source: from anchor "Response occurred" is absent in region p2');
    expect(await quoting({ r: "p9", has: "Response" })).toBe('t-orr: source: no region "p9" in PMC456');
    expect(await quoting({ r: "p1", from: "Response", to: "with sunitinib." })).toContain('to anchor "with sunitinib." is absent in region p1');
    expect(await quoting({ r: "p2", from: "Discontinuation was" })).toContain('anchor "Discontinuation was" matches 2 times in region p2');
    // The row label is what stops a neighbouring table row from passing.
    expect(await quoting({ r: "t1.r3", has: "Fatigue" })).toContain('has anchor "Fatigue" is absent in region t1.r3');
    expect(await quoting({ grid: "t1.r3", has: "Fatigue" })).toContain("is absent in grid row t1.r3");
    expect(await quoting({ r: "p1" })).toContain("state from, to or has");
    expect(await quoting({ supp: "s1.docx", page: 1, line: "Deaths |" })).toContain("matches 2 times in s1.docx page 1");
    expect(await quoting({ supp: "s1.docx", page: 2, line: "Deaths |" })).toContain("has 1 page(s), not 2");
  });

  it("refuses typed text, stitched quotes and literals the article does not contain", async () => {
    expect(await errors({ rows: [{ ...base, source: "Response occurred in 31 of 57 patients" }] })).toContain("text is copied, not typed");
    expect(await errors({ rows: [{ ...base, source: "@nope" }] })).toContain('no quote "@nope"');
    expect(await quoting({ join: " … ", of: [{ r: "p1", has: "Response" }, { r: "p2", has: "9%" }] })).toContain("must be contiguous");
    expect(await quoting({ join: " ", of: [{ r: "p1", to: "31 of 57" }, { r: "p2", has: "9%" }] })).toContain("end of one paragraph");
    expect(await quoting({ join: ". ", of: [{ r: "p1", has: "31" }, { r: "p2", has: "9%" }] })).toContain("join must be");
    expect(await quoting({ literal: "31 of 58 patients" })).toContain("is not in the article text");
    const built = await build(spec({ quotes: { q: { literal: "31 of 58", unmatched: "test" } }, rows: [{ ...base, source: "@q" }] }), { cache });
    expect(built.notes).toEqual(["PMID 123: literal NOT in the article text, @q (test): t-orr"]);
  });

  it("refuses an unknown arm, clashing blocks and a repeated key", async () => {
    expect(await errors({ rows: [{ ...base, groups: { eva: { numerator: 1 } } }] })).toContain('t-orr: "eva" is not one of this paper\'s arms');
    expect(await errors({ arms: { eve: "Everolimus", pbo: "Everolimus" } })).toContain("two arm aliases");
    expect(await errors({ rows: [{ ...base, groups: { eve: { numerator: 1 }, Everolimus: { numerator: 2 } } }] })).toContain("listed twice");
    expect(await errors({ blocks: { a: { nAnalysed: 1 }, b: { nAnalysed: 2 } }, rows: [{ ...base, use: ["a", "b"] }] })).toContain("blocks a and b both set nAnalysed");
    expect(await errors({ rows: [{ ...base, use: "gone" }] })).toContain('no block "gone"');
    expect(() => parseSpec('{"groups": {"eve": 1,\n "eve": 2}}')).toThrow('repeats the key "eve" (line 2)');
    expect(parseSpec('{"a": {"x": "{\\"x\\":"}, "b": {"x": 1}}')).toEqual({ a: { x: '{"x":' }, b: { x: 1 } });
    await expect(build(spec({ arm: {} }), { cache })).rejects.toThrow("arm");
  });
});

describe("the command", () => {
  const invoke = async (value: unknown, ...args: string[]) => {
    const file = join(home, "spec.json"), lines: string[] = [];
    writeFileSync(file, JSON.stringify(value));
    const code = await run([file, ...args], line => lines.push(line), { cache });
    return { code, printed: lines.join("\n") };
  };

  it("writes only what check-results accepts and prints a summary, not the rows", async () => {
    const out = join(home, "ok.json");
    const { code, printed } = await invoke(spec(), "--out", out);
    expect(code).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8"))["123"]).toHaveLength(1);
    expect(printed).toContain("check-results: ok: 1 results");
    expect(printed).toContain("123: 1 rows; quotes copied: 1 region");
    expect(printed).not.toContain("Response occurred");

    const bad = join(home, "bad.json");
    const wrong = await invoke(spec({ rows: [{ ...base, groups: { eve: { numerator: 32, denominator: 57 } } }] }), "--out", bad);
    expect(wrong.code).toBe(1);
    expect(wrong.printed).toContain("numbers not in source text");
    expect(wrong.printed).toContain("NOT WRITTEN");
    expect(existsSync(bad)).toBe(false);
  }, 30_000);

  it("shows one row in full with the layer each value came from", async () => {
    const { code, printed } = await invoke(spec({ all: { analysis: "secondary" } }), "--show", "123[0]");
    expect(code).toBe(0);
    expect(printed).toContain("Response occurred in 31 of 57");
    expect(printed).toContain("from all: analysis");
    expect((await invoke(spec(), "--show", "absent")).code).toBe(1);
  });
});
