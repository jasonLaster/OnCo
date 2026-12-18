import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";
import { checkBatch } from "./fulltext-digest";
import { verifyPaper } from "./verify-fulltext-spans";

const orderHint = ". List locations separated by semicolons in fragment order. Keep prose in document order and table fragments last.";
const xml = `<article><front><article-meta><article-id pub-id-type="pmid">123</article-id>
  <article-id pub-id-type="pmc">456</article-id></article-meta></front><body>
  <sec><title>Counts</title><p>Cases:   19&#x2009;346
    of 600\u2009000.</p></sec>
  <sec><title>Methods</title><p>Age   15\u2009years.</p></sec>
  <table-wrap><label>Table 1</label><caption>Counts</caption><table>
    <tr><td>Cases</td><td>55\u2009930</td><td>1\u2009600\u2009000</td></tr>
  </table></table-wrap>
  <table-wrap><label>Table 2</label><caption>Other</caption><table>
    <tr><td>Age</td><td>19</td><td>346</td></tr>
  </table></table-wrap>
  <fig><label>Fig. 1</label><caption><p>Distribution by age.</p></caption></fig>
  <fig><label>Extended Data Fig. 1</label><caption><p>Histogram of counts.</p></caption></fig>
  <table-wrap><label>Table 3</label><caption>Estimates</caption><table>
    <tr><td>Pre‑treatment</td><td>1.03 (1.01&#x2013;1.06)</td><td>−0.5</td><td>—</td></tr>
  </table></table-wrap></body></article>`;
const home = mkdtempSync(join(tmpdir(), "onco-digest-"));
const cache = join(home, ".cache", "onco-jats");
mkdirSync(cache, { recursive: true });
writeFileSync(join(cache, "PMC456.xml"), xml);
afterAll(() => rmSync(home, { recursive: true, force: true }));

function digest(...args: string[]) {
  return execFileSync(process.execPath, ["--import", "tsx", "scripts/reasoning/fulltext-digest.ts",
    "--pmid", "123", "--pmcid", "PMC456", ...args], { env: { ...process.env, HOME: home }, encoding: "utf8" });
}

// Keep the CLI offline and make even a swallowed request visible on stderr.
function cachedRun(source: string, ...args: string[]) {
  const dir = mkdtempSync(join(home, "fixture-"));
  const root = join(dir, ".cache", "onco-jats");
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "PMC456.xml"), source);
  const stub = `globalThis.fetch = async url => { console.error("fetch", url); return new Response("x".repeat(201)); };`;
  const result = spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(stub),
    "--import", "tsx", "scripts/reasoning/fulltext-digest.ts", "--pmid", "123", "--pmcid", "PMC456", ...args],
    { env: { ...process.env, HOME: dir }, encoding: "utf8" });
  return { ...result, root };
}

it("keeps a single space at a JATS break in both the inventory row and its cell", () => {
  const source = xml.replace("<td>346</td>", "<td>31.1<break/>(11.6, 83.4)</td>");
  const { regions } = JSON.parse(cachedRun(source, "--inventory").stdout);
  const row = regions.find((r: { id: string }) => r.id === "t2.r1");
  expect(row.text).toBe("Age | 19 | 31.1 (11.6, 83.4)");
  expect(row.cells[2].text).toBe("31.1 (11.6, 83.4)");
});

it("prints the same separated markers and powers in inventory, table and grid views", () => {
  const source = xml.replace("<td>Age</td><td>19</td><td>346</td>", `<td>Age<xref ref-type="fn">a</xref></td>
    <td>1.02<sup>1</sup></td><td>0.79<sup><xref ref-type="table-fn">2</xref></sup></td>
    <td>0.80<fn><label>3</label><p>Adjusted model</p></fn></td><td>10<sup>-6</sup>/m<sup>2</sup></td>`);
  const expected = "Age a | 1.02 1 | 0.79 2 | 0.80 3 | 10^-6/m^2";
  const [row] = JSON.parse(cachedRun(source, "--inventory", "--region", "t2.r1").stdout).regions;
  expect(row.text).toBe(expected);
  expect(row.cells[1].text).toBe("1.02 1");
  expect(row.notes.join(" ")).toContain("Adjusted model");
  for (const extra of [[], ["--grid"]]) expect(cachedRun(source, "--table", "Table 2", ...extra).stdout).toContain(expected);
});

it("prints only the main JATS abstract with headings, inline text and paragraph boundaries intact", () => {
  const source = xml.replace("</article-meta>", `<abstract abstract-type="teaser"><p>Teaser</p></abstract>
    <abstract><sec><title>Results</title><p>Of 19&#x2009;346, <italic>n</italic> = 10 (2–3%).</p><p>A &amp; B.</p></sec>
    <sec><title>Conclusion</title><p>Uncertain.</p></sec></abstract></article-meta>`);
  const { status, stdout, stderr } = cachedRun(source, "--abstract");
  expect(status).toBe(0);
  expect(stderr).toBe("");
  expect(stdout).toBe("Results\nOf 19\u2009346, n = 10 (2–3%).\nA & B.\nConclusion\nUncertain.\n");
  expect(cachedRun(source, "--abstract", "--section", "Methods").stdout)
    .toBe(stdout + "\n---\n\n## Methods\nAge 15 years.\n\n");
});

it("reports a missing abstract without substituting teaser or body text", () => {
  const teaser = xml.replace("</article-meta>", '<abstract abstract-type="teaser"><p>Teaser</p></abstract></article-meta>');
  expect(cachedRun(teaser, "--abstract")).toMatchObject({ status: 1, stdout: "", stderr: "PMC456: no abstract in JATS XML\n" });
});

it("checks abstract quotes only against the main JATS abstract and respects number boundaries", () => {
  const dir = mkdtempSync(join(home, "abstract-"));
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/";
  const source = xml.replace("</article-meta>", `<abstract abstract-type="teaser"><p>Teaser</p></abstract>
    <abstract><sec><title>Results</title><p>Of 120, <italic>n</italic> = 10.</p></sec></abstract></article-meta>`);
  writeFileSync(join(dir, "PMC456.xml"), source);
  const rows = ["Results Of 120, n = 10.", "Of 12", "Teaser", "Age 15 years."].map((text, i) => ({
    id: "quote-" + i, source: { section: "abstract", text, url: i === 0 ? undefined : url },
  }));
  expect(checkBatch({ "123": rows }, dir)).toEqual({ matched: 1, appendices: 0, problems: [
    "quote-1: mismatch at abstract" + orderHint, "quote-2: mismatch at abstract" + orderHint, "quote-3: mismatch at abstract" + orderHint,
  ] });
  expect(checkBatch({ "123": [rows[3]] }, cache).problems).toEqual(["quote-3: missing JATS abstract at abstract" + orderHint]);
  expect(checkBatch({ "123": [rows[0]] }, dir).problems).toEqual(["quote-0: missing PMCID"]);
});

it("rejects invented periods and silent omissions in supporting quotes", () => {
  const dir = mkdtempSync(join(home, "support-"));
  writeFileSync(join(dir, "PMC456.xml"), xml.replace("Age   15\u2009years.",
    "Age 15 years (median). All enrolled. None withdrew."));
  const source = { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", text: "All enrolled." };
  const row = {
    id: "study", source,
    context: { location: "Methods", text: "Age 15 years." },
    sourceConflict: { location: "Methods", text: "Age 15 years (median). None withdrew." },
  };
  expect(checkBatch({ "123": [row] }, dir)).toEqual({ matched: 1, appendices: 0, problems: [
    "study#context: mismatch at Methods" + orderHint, "study#sourceConflict: mismatch at Methods" + orderHint,
  ] });
  row.context.text = "Age 15 years (median). … None withdrew.";
  row.sourceConflict.text = "Age 15 years...None withdrew.";
  expect(checkBatch({ "123": [row] }, dir)).toEqual({ matched: 5, appendices: 0, problems: [] });
  row.sourceConflict.text = "Age 15 years...One withdrew.";
  row.context.text = "…";
  expect(checkBatch({ "123": [row] }, dir).problems).toEqual([
    "study#context: empty quote", "study#sourceConflict[1]: mismatch at Methods" + orderHint,
  ]);
});

it("checks supporting spans at their own locations even when the result is in the abstract", () => {
  const dir = mkdtempSync(join(home, "support-locations-"));
  writeFileSync(join(dir, "PMC456.xml"), xml.replace("</article-meta>",
    "<abstract><p>Initial estimate.</p></abstract></article-meta>"));
  const row = {
    id: "study",
    source: { section: "abstract", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", text: "Initial estimate." },
    context: { location: "Methods; Figure 1 caption", text: "Age 15 years. … Distribution by age." },
    sourceConflict: { location: "Abstract, Results", text: "Initial estimate." },
  };
  expect(checkBatch({ "123": [row] }, dir)).toEqual({ matched: 4, appendices: 0, problems: [] });
  row.sourceConflict.text = "Age 15 years.";
  row.context.text = "Age 15 years. … Histogram of counts.";
  expect(checkBatch({ "123": [row] }, dir).problems).toEqual([
    "study#context[1]: in-figure at Figure 1 caption" + orderHint, "study#sourceConflict: mismatch at Abstract, Results" + orderHint,
  ]);
});

it("skips supplement requests when JATS lists none and keeps inventory output valid JSON", () => {
  const message = "no supplements listed in JATS XML\n";
  const plain = cachedRun(xml, "--supplement");
  expect(plain).toMatchObject({ status: 0, stdout: message, stderr: "" });
  expect(existsSync(join(plain.root, "supp"))).toBe(false);
  expect(cachedRun(xml, "--supplement", "--inventory")).toMatchObject({ status: 0, stdout: "[]\n", stderr: message });
});

it("rejects non-ZIP HTTP 200 responses without caching them for listed or forced downloads", () => {
  const listed = xml.replace("</body>", "<supplementary-material><label>Appendix</label></supplementary-material></body>");
  for (const result of [cachedRun(listed, "--supplement"), cachedRun(xml, "--supplement", "--force-supplement")]) {
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("/PMC456/supplementaryFiles");
    expect(result.stderr).toContain("HTTP 200 with 201 bytes that are not a ZIP");
    expect(existsSync(join(result.root, "supp"))).toBe(false);
  }
});

it("keeps thousands in copied prose and cells through the result checker and independent span verification", async () => {
  const prose = digest("--section", "Counts").split("\n")[1];
  const cells = digest("--table", "1").split("\n")[1];
  const rows = [prose, cells].map((text, index) => ({
    id: "row-" + index, cohort: "series", kind: "observed-proportion", groupBasis: "single-group",
    population: "Participants", endpoint: "Cases", assessment: "At follow-up",
    groups: [{ group: "All", numerator: index ? 55930 : 19346, denominator: index ? 1600000 : 600000 }],
    source: { section: "full-text", text, url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", location: index ? "Table 1" : "Counts" },
  }));
  const file = join(home, "batch.json");
  writeFileSync(file, JSON.stringify({ "123": rows }));
  const checks = await verifyPaper("123", rows, async () => new Response(xml));
  expect(checks.map(c => c.status)).toEqual(["matched-body", "matched-table"]);
  expect(execFileSync(process.execPath, ["--import", "tsx", "scripts/reasoning/check-results.ts", file],
    { encoding: "utf8" })).toContain("ok: 2 results");
  expect(prose).toBe("Cases: 19\u2009346 of 600\u2009000.");
  expect(cells).toBe("Cases | 55\u2009930 | 1\u2009600\u2009000");
  expect(digest("--grep", "Cases")).toBe(`[Counts] ${prose}\n[Table 1] ${cells}\n`);
  const { regions } = JSON.parse(digest("--inventory"));
  expect(regions[0].text).toBe(prose);
  expect(regions[2].text).toBe(cells);
  expect(JSON.parse(digest("--region", "t1.r1")).regions[0].cells[1].text).toBe("55\u2009930");
});

it("prints all figure labels and unabridged captions in order while keeping the outline short", () => {
  const long = "Distribution by age. ".repeat(10);
  const source = xml.replace("<p>Distribution by age.</p>", `<title>Age.</title><p>${long}</p><p>Final <italic>panel</italic>.</p>`);
  const figures = `[f1] Fig. 1 Age. ${long}Final panel.\n[f2] Extended Data Fig. 1 Histogram of counts.\n`;
  expect(cachedRun(source, "--figures")).toMatchObject({ status: 0, stderr: "", stdout: figures });
  expect(cachedRun(source).stdout).not.toContain("Final panel.");
  expect(cachedRun(source, "--section", "Methods", "--figures").stdout)
    .toBe("## Methods\nAge 15 years.\n\n\n---\n\n" + figures);
});

it("reads figures by cached PMCID alone and reports an empty figure list", () => {
  const output = execFileSync(process.execPath, ["--import", "tsx", "scripts/reasoning/fulltext-digest.ts",
    "--pmcid", "PMC456", "--figures"], { env: { ...process.env, HOME: home }, encoding: "utf8" });
  expect(output).toBe("[f1] Fig. 1 Distribution by age.\n[f2] Extended Data Fig. 1 Histogram of counts.\n");
  expect(cachedRun(xml.replace(/<fig>.*?<\/fig>/g, ""), "--figures"))
    .toMatchObject({ status: 0, stderr: "", stdout: "PMC456: no figures in JATS XML\n" });
});

it("distinguishes verifiable captions from plot-only leads without changing inventory text", () => {
  const { regions } = JSON.parse(digest("--inventory"));
  const warning = "Verbatim <fig><caption> text can be matched-figure-caption. Plot-only values remain in-figure.";
  expect(regions.filter((r: { warning?: string }) => r.warning)).toEqual([
    expect.objectContaining({ id: "f1", text: "Fig. 1Distribution by age.", warning }),
    expect.objectContaining({ id: "f2", text: "Extended Data Fig. 1Histogram of counts.", warning }),
  ]);
  expect(JSON.parse(digest("--region", "f2")).regions[0].warning).toBe(warning);
  expect(digest("--check", "Histogram of counts.")).toContain("match\tHistogram of counts.");
});

it("warns that strict --no-supplement verification excludes supplement captions without changing their text", () => {
  const source = xml.replace("</body>", "<supplementary-material><caption><p>Extra counts.</p></caption></supplementary-material></body>");
  for (const args of [["--inventory"], ["--region", "s1"]]) {
    const { regions } = JSON.parse(cachedRun(source, ...args).stdout);
    expect(regions).toContainEqual(expect.objectContaining({
      id: "s1", kind: "supplement", text: "Extra counts.",
      warning: expect.stringContaining("--no-supplement excludes supplementary-material captions"),
    }));
  }
});

it("keeps adjacent caption paragraphs copyable from inventory into both span checks", async () => {
  const source = xml.replace("<p>Distribution by age.</p>",
    "<title>Age.</title><p>Patients aged <italic>18</italic>+.</p><p>Counts by group.</p>  <p>All sites.</p>");
  const { root, stdout } = cachedRun(source, "--inventory");
  const figure = JSON.parse(stdout).regions.find((r: { id: string }) => r.id === "f1");
  const text = figure.text.slice("Fig. 1".length);
  expect(text).toBe("Age. Patients aged 18+. Counts by group. All sites.");
  expect(cachedRun(source).stdout).toContain("Fig. 1 " + text);
  const rows = [{ id: "caption", source: { section: "full-text", location: "Figure 1", text,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/" } }];
  expect(checkBatch({ "123": rows }, root)).toEqual({ matched: 1, appendices: 0, problems: [] });
  expect(await verifyPaper("123", rows, async () => new Response(source))).toMatchObject([{ status: "matched-figure-caption" }]);
});

it("prints the same dashes as the inventory and verifies verbatim and ASCII table quotes", async () => {
  const row = digest("--table", "3").split("\n")[1];
  const expected = "Pre‑treatment | 1.03 (1.01–1.06) | −0.5 | —";
  const ascii = "Pre-treatment | 1.03 (1.01-1.06) | -0.5 | -";
  const rows = [row, ascii, ascii.replace("-0.5", "0.5")].map((text, i) => ({
    id: "estimate-" + i,
    source: { section: "full-text", text, url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", location: "Table 3" },
  }));
  const checks = await verifyPaper("123", rows, async () => new Response(xml));
  expect(checks.map(c => c.status)).toEqual(["matched-table", "matched-table", "mismatch"]);
  const { regions } = JSON.parse(digest("--inventory"));
  expect(regions.find((r: { id: string }) => r.id === "t3.r1").text).toBe(expected);
  expect(row).toBe(expected);
  expect(digest("--grep", "1.01-1.06")).toBe(`[Table 3] ${expected}\n`);
});

it("preserves single output and prints repeated sections and tables in command-line order", () => {
  const methods = "## Methods\nAge 15 years.\n\n";
  const other = "Table 2 Other\nAge | 19 | 346\n";
  expect(digest("--section", "Methods")).toBe(methods);
  expect(digest("--table", "2")).toBe(other);
  expect(digest("--table", "2", "--section", "Methods", "--table=1", "--section", "Counts"))
    .toBe(other + "\n---\n\n" + methods + "\n---\n\nTable 1 Counts\nCases | 55\u2009930 | 1\u2009600\u2009000\n" +
      "\n---\n\n## Counts\nCases: 19\u2009346 of 600\u2009000.\n\n");
});

it("accepts printed table labels in selection order and delegates cached grids", () => {
  expect(digest("--table", "TABLE 2", "--table", "Table 1")).toContain("Table 2 Other\nAge | 19 | 346\n\n---\n\nTable 1 Counts");
  const grid = JSON.parse(digest("--grid", "--table", "Table 1", "--json"));
  expect(grid.tables[0].leads[0].text).toBe("Cases | 55 930 | 1 600 000");
});

it("limits complete rows per table in both views, preserving notes and the untruncated total", () => {
  const source = xml.replace("</table>", `
    <tr><td>Second</td><td>2</td></tr><tr><td>Third</td><td>3</td></tr></table>
    <table-wrap-foot><fn><p>Keep this note.</p></fn></table-wrap-foot>`);
  for (const args of [["--table", "1"], ["--grid", "--table", "Table 1"]]) {
    const result = cachedRun(source, ...args, "--max-rows", "2");
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Second | 2");
    expect(result.stdout).not.toContain("Third");
    expect(result.stdout).toContain("Keep this note.");
    expect(result.stdout).toMatch(/\(showing 2 of 3 rows\)\n$/);
  }
  const json = cachedRun(source, "--grid", "--json", "--table", "1", "--max-rows", "1");
  expect(JSON.parse(json.stdout).tables[0]).toMatchObject({ totalRows: 3, leads: [{ row: 1 }] });
  expect(digest("--table", "1", "--max-rows", "1")).not.toContain("showing");
  expect(cachedRun(source, "--grid", "--max-rows", "0").status).toBe(1);
});

it("ignores trailing separators when selecting tables and keeps the printed labels", () => {
  const source = xml.replace("Table 1", "Table 1 |").replace("Table 2", "Table 2 :").replace("Table 3", "Table 3 .");
  const grid = cachedRun(source, "--table", "Table 1", "--grid", "--json");
  expect(grid).toMatchObject({ status: 0, stderr: "" });
  expect(JSON.parse(grid.stdout).tables).toMatchObject([{ label: "Table 1 |", index: 1 }]);
  const plain = cachedRun(source, "--table", "Table 3", "--table", "Table 2", "--table", "Table 1");
  expect(plain).toMatchObject({ status: 0, stderr: "" });
  expect(plain.stdout.match(/^Table .+$/gm)).toEqual(["Table 3 . Estimates", "Table 2 : Other", "Table 1 | Counts"]);
});

it("shows both help forms without a PMID or cache", () => {
  const help = (flag: string) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/fulltext-digest.ts", flag], { encoding: "utf8" });
  const usage = help("--help");
  expect(help("-h")).toBe(usage);
  for (const option of ["Usage:", "--pmid", "--pmcid", "--abstract", "--figures", "--grid", "--max-rows", "--json", "--check-batch", "--supplement", "--force-supplement"])
    expect(usage).toContain(option);
});

it("checks repeated fragments in mixed prose and table scopes without accepting a different table", () => {
  const source = { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC456/", text: "Age 15 years." };
  const check = (location: string, text: string) => checkBatch({ "123": [{ id: "study", source, context: { location, text } }] }, cache);
  const cells = "Age | 19 | 346";
  const prose = "Age 15 years.";
  expect(check("Table 2; Methods", cells + " … 19 … " + prose)).toEqual({ matched: 4, appendices: 0, problems: [] });
  expect(check("Table 2; Methods", cells + " … 19").matched).toBe(3);
  expect(check("Table 2 and Methods", prose).matched).toBe(2);
  expect(check("Methods, Table 2", cells).matched).toBe(2);
  expect(check("Counts; Table 2", prose).problems).toEqual(["study#context: mismatch at Counts or Table 2" + orderHint]);
  expect(check("Methods; Table 1", cells).problems).toEqual([
    "study#context: mismatch at Methods or Table 1" + orderHint,
  ]);
  expect(check("Methods; Table 2", cells + " … " + prose).problems).toEqual([
    "study#context[1]: mismatch at Table 2" + orderHint,
  ]);
  expect(check("Methods; Table 2", prose + " … " + cells + " … " + prose).problems).toEqual([
    "study#context[2]: mismatch at Table 2" + orderHint,
  ]);
});
