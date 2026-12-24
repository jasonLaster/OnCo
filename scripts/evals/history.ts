import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { bundle, count, digest, empty, metric, percent, ratio, root, type Bundle, type Run, type Score } from "./model";
import { list, project, safe, type Row } from "./score";

const read = (f: string) => readFileSync(join(root, f), "utf8");
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 48000000 });

/** The Git commit identifies the published copy. It may have been built from a different revision. */
function* publishedFiles(path: string) {
  const log = git("log", "--raw", "--no-abbrev", "--format=%H", "--", path);
  const seen = new Set<string>();
  let revision = "";
  for (const line of log.split("\n")) {
    if (/^[a-f0-9]{40}$/.test(line)) revision = line;
    const blob = line.match(/^:\d+ \d+ [a-f0-9]{40} ([a-f0-9]{40}) [AM]\t/)?.[1];
    if (!blob || seen.has(blob)) continue;
    seen.add(blob);
    yield { text: git("cat-file", "blob", blob), revision };
  }
}

function* versions(path: string) {
  for (const { text, revision } of publishedFiles(path)) yield { report: JSON.parse(text), revision };
}

// Before native capture only the rendered report survived. Preserve the complete
// text and read the printed verdict, since the estimates in the table are rounded.
export function indirectReport(text: string) {
  const totals = text.match(/The graph cites ([\d,]+) hazard ratios .+?\nrebuilt from ([\d,]+) of them and refused for (\d+)\./);
  const within = text.match(/^- \*\*Within one trial\*\* \((\d+)\)/m);
  const cross = text.match(/^- \*\*Across trials\*\* \((\d+)\)/m);
  if (!totals || !within || !cross) return;
  const cited = Number(totals[1].replaceAll(",", "")), rebuilt = Number(totals[2].replaceAll(",", ""));
  if (rebuilt + Number(totals[3]) !== cited) return;
  const rows = [];
  for (const [section, setting] of [["Within one trial", "within-trial"], ["Across trials", "cross-trial"]]) {
    const table = text.split("### " + section + "\n")[1]?.split(/^##/m)[0] ?? "";
    for (const line of table.split("\n")) {
      const [, label, , , covered, se] = line.split("|").map(s => s.trim());
      const ids = label?.match(/^`([^`]+)` .*; legs `([^`]+)`, `([^`]+)`\)$/);
      if (!ids || !["yes", "**no**"].includes(covered)) continue;
      rows.push({ direct: ids[1], left: ids[2], right: ids[3], setting, covers: covered === "yes",
        seRatio: /^\d+(?:\.\d+)?$/.test(se) ? Number(se) : undefined });
    }
  }
  return { text, census: { cited, rebuilt }, within: Number(within[1]), cross: Number(cross[1]), rows };
}

function historical(suite: string, at: string, source: Run["source"], reference: string, score: Score, data?: unknown,
  variant?: string, discriminator = "") {
  const key = digest(JSON.stringify([suite, at, source, reference, variant, discriminator]));
  return bundle({ key, suite, at, source, reference, variant, status: "complete" }, score, data);
}

export function snapshotScore(row: Row) {
  if (typeof row.measured !== "string") return;
  const n = row.measured.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const floor = String(row.floor).match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const score = empty();
  const a = score.metrics;
  let id = "", variant: string | undefined;
  if (row.suite === "Extraction gold" && n.length === 4) {
    id = "extraction-gold";
    a.push(percent("Composite", n[0], floor[0]), count("Silent arm swaps", n[1], floor[1]), ratio("Primary endpoints", n[2], n[3]));
  } else if (row.suite === "Corpus consistency" && n.length === 5) {
    id = "corpus-consistency";
    a.push(metric("Fields checked", n[0]), count("Trial differences", n[1]), count("Stale caveats", n[2]),
      count("Missing notices", n[3]), metric("Papers with conflicts", n[4]));
  } else if (row.suite === "Worker efficiency" && n.length >= 2) {
    id = "efficiency";
    variant = row.measured.split(",")[0];
    a.push(count("Regressions", n[n.length - 2], 0), metric("Comparisons", n[n.length - 1]));
  } else if (row.suite === "Observational Ask" && n.length === 5) {
    id = "observational-ask";
    a.push(ratio("Questions", n[0], n[1], floor[0]), ratio("Retrieved", n[2], n[1]), ratio("Caveats", n[3], n[4]));
  } else if (n.length === 8) {
    id = ({ "Clinical trial Ask": "clinical-ask", "Safety and toxicity Ask": "safety-ask", "Held out Ask": "ask-holdout" } as Record<string, string>)[String(row.suite)];
    a.push(ratio("Questions", n[0], n[1], floor[0]), ratio("Retrieved", n[2], n[1], floor[2]), ratio("Figures", n[3], n[1], floor[3]),
      ratio("Traps avoided", n[4], n[5], floor[4]), ratio("Caveats", n[6], n[7], floor[5]));
  }
  if (!id) return;
  if (row.status === "passing" || row.status === "baseline gap") score.gate = row.status === "passing";
  return { id, score, variant };
}

export function* published(): Generator<Bundle> {
  const pathToBacktest = "docs/proposals/indirect-backtest.md";
  for (const { text, revision } of publishedFiles(pathToBacktest)) {
    const data = indirectReport(text);
    if (!data) continue;
    // The report has no execution timestamp. Label the date as the publication time.
    const at = new Date(git("show", "-s", "--format=%cI", revision).trim()).toISOString();
    yield historical("indirect-backtest", at, "public", pathToBacktest + " · " + revision.slice(0, 9),
      project("indirect-backtest", data), data, "Published report · commit time");
  }
  for (const file of readdirSync(join(root, "public/eval")).sort()) {
    if (!/^(?:ask|onco)-\d{4}-\d\d-\d\d\.json$/.test(file)) continue;
    const path = "public/eval/" + file;
    const data = JSON.parse(read(path));
    const date = data.summary.date;
    const natural = "public/eval/ask-natural/" + date + ".json";
    const id = file.startsWith("onco-") ? "benchmark-run" : "benchmark-ask";
    if (id === "benchmark-ask" && existsSync(join(root, natural))) data.natural = JSON.parse(read(natural));
    yield historical(id, date, "public", path, project(id, data), data, safe(data.summary.system));
  }
  for (const { report, revision } of versions("docs/proposals/link-sense-audit.json")) {
    if (!report.generated || !Array.isArray(report.findings)) continue;
    yield historical("link-sense-audit", report.generated, "public",
      "docs/proposals/link-sense-audit.json · " + revision.slice(0, 9), project("link-sense-audit", report), report);
  }
  const measurements = read("src/lib/ask.test.ts").split("const EXTRACTIVE_RECALL_MEASURED:")[1]?.split("\n  ];")[0];
  if (!measurements) throw Error("Ask measurement history missing");
  for (const m of measurements.matchAll(/^\s*\{ date: "([\d-]+)", recall: ([\d.]+), note: "((?:[^"\\]|\\.)*)" \},?/gm)) {
    const score = empty();
    score.metrics.push(percent("Recall", +m[2]));
    const rubric = m[3].match(/\brubric (0\.\d+)/)?.[1];
    if (rubric) score.metrics.push(percent("Rubric", +rubric));
    yield historical("ask-recall", m[1], "ratchet", "src/lib/ask.test.ts", score, { recall: +m[2], note: m[3] },
      undefined, m[0].trim());
  }
  for (const { report, revision } of versions("public/freshness.json")) {
    if (!report.generated || !Number.isFinite(report.criticalStale)) continue;
    const at = new Date(report.generated).toISOString();
    yield historical("freshness", at, "public", "public/freshness.json · " + revision.slice(0, 9), project("freshness", report), report);
  }
  for (const [id, path] of [["audit", "public/audit.json"], ["factcheck", "public/factcheck.json"],
    ["check-links", "public/links.json"], ["gap-audit", "docs/proposals/gap-audit.json"]]) {
    for (const { report, revision } of versions(path)) {
      if (!report.generated || !Number.isFinite(Date.parse(report.generated))) continue;
      const at = report.generated.length === 10 ? report.generated : new Date(report.generated).toISOString();
      yield historical(id, at, "public", path + " · " + revision.slice(0, 9), project(id, report), report);
    }
  }
  for (const { report, revision } of versions("public/ops-dashboard.json")) {
    if (report.fixture !== false || !report.generatedAt) continue;
    for (const row of list(report.evalScoreboard?.suites)) {
      const value = snapshotScore(row);
      if (value) yield historical(value.id, new Date(report.generatedAt).toISOString(), "public",
        "public/ops-dashboard.json · " + revision.slice(0, 9), value.score, row, value.variant);
    }
  }
}

const arms = ["bare", "paper-rag", "entities", "full-graph"];
const fractions = (s: string) => Array.from(s.matchAll(/(\d+)\/(\d+)/g), m => [+m[1], +m[2]] as const);

/** Both grades are for the same invocations. A rescored answer is not a second model run. */
export function* studies(): Generator<Bundle> {
  const path = "docs/evals/AGENT-ABLATION.md";
  const md = read(path).replaceAll("**", "");
  if (!md.includes("Measured on 16 December 2026")) throw Error("Check agent benchmark date");
  const breakdown = md.split("## Category Breakdown")[1]?.split("## Component Metrics")[0];
  for (const [i, model] of ["Haiku", "Sonnet"].entries()) {
    const summary = md.split("\n").find(l => l.startsWith("| Claude " + model + " |"));
    const strict = md.split("\n").find(l => l.startsWith("- Claude " + model + ":"));
    const components = md.split("\n").filter(l => l.startsWith("| " + model + " · "));
    if (!summary || !strict || !breakdown || components.length !== 4) throw Error("Incomplete agent study");
    const scores = fractions(summary).slice(0, 4), initial = fractions(strict).slice(0, 4);
    const score = empty();
    const hallucinations = summary.match(/\| (\d+) \/ (\d+) \/ (\d+) \/ (\d+) \(/);
    if (!hallucinations || scores.length !== 4 || initial.length !== 4) throw Error("Check agent citation counts");
    for (const [index, label] of arms.entries()) {
      score.metrics.push(ratio(label, ...scores[index]));
    }
    for (const [index, label] of arms.entries()) {
      score.metrics.push(ratio("Task allowlist · " + label, ...initial[index]));
      const row = components[index], ms = row.match(/\| (\d+) \| ([\d.]+) s \|/);
      if (!ms) throw Error("Agent study timing missing");
      const metrics = fractions(row).map(([n, d], k) => ratio(["Figures", "Caveats", "Traps avoided", "Verified citations"][k], n, d));
      metrics.push(count("Hallucinated IDs", +hallucinations[index + 1]), count("Tool calls", +ms[1]), metric("Mean time", Math.round(+ms[2] * 1000), "ms"));
      score.cases.push({ id: label, group: "Components", state: "measured", metrics });
    }
    for (const m of breakdown.matchAll(/^\| .([\w-]+). \(4\) \| (.*)$/gm)) {
      const values = fractions(m[2]).slice(4 * i, 4 * i + 4);
      score.cases.push({ id: m[1], group: "Category", state: "measured", metrics: values.map(([x, y], k) => ratio(arms[k], x, y)) });
    }
    if (score.cases.length !== 10) throw Error("Incomplete category breakdown");
    yield historical("agent-ablation", "2026-12-16", "study", path, score, { summary, strict, components, breakdown }, model + " · corpus citations");
  }
  const claim = "docs/ops/reviews/2026-12-17-trace-and-feedback-review.md";
  const search = read(claim);
  const m = search.match(/(\d+) of (\d+) calls used AI Gateway .*?, and (\d+) of (\d+) fell back/);
  if (!m || +m[1] + +m[3] !== +m[2] || m[2] !== m[4]) throw Error("Check claim search measurement");
  const score = empty();
  score.metrics.push(ratio("Gateway responses", +m[1], +m[2]), count("Fallbacks", +m[3]));
  const fixed = search.split("The five questions, kept fixed")[1]?.split("###")[0]?.replace(/\s+/g, " ") ?? "";
  const questions = Array.from(fixed.matchAll(/"([^"]+)"/g), x => x[1]);
  const failures = Array.from(search.matchAll(/^- "([^"]+)": the fallback/gm), x => x[1]);
  if (questions.length !== 5 || failures.length !== 2 || !search.includes("same two questions failed all three times") ||
      !failures.every(q => questions.includes(q))) throw Error("Check fixed claim search questions");
  for (const [i, question] of questions.entries()) {
    const failed = failures.includes(question);
    score.cases.push({ id: "q" + (i + 1), title: question, state: failed ? "miss" : "pass",
      metrics: [ratio("Gateway responses", failed ? 0 : 3, 3)] });
  }
  yield historical("claim-search", "2026-12-17", "study", claim, score, { summary: m[0], questions, failures });

  const cohort = "docs/ingestion/COHORT-DEPTH.md";
  const depth = read(cohort);
  const bounds = depth.match(/frozen pilot has ([\d,]+) eligible rows and ([\d,]+) submitted rows, so at most ([\d.]+)% can match/);
  const reconciled = depth.match(/The ([\d,]+) reviewed matches cover ([\d.]+)% of reference rows and ([\d.]+)% of submitted rows/);
  if (!bounds || !reconciled) throw Error("Check cohort pilot measurements");
  const rows = (s: string) => Number(s.replaceAll(",", ""));
  const pilot = empty();
  const gate = depth.match(/Meeting the ([\d.]+)% gate requires/);
  if (!gate) throw Error("Check cohort pilot gate");
  pilot.metrics.push(metric("Recall ceiling", +bounds[3], "percent", undefined, +gate[1]), metric("Eligible rows", rows(bounds[1])),
    metric("Proposed rows", rows(bounds[2])), metric("Reviewed matches", rows(reconciled[1])),
    metric("Reference coverage", +reconciled[2], "percent"), metric("Submission coverage", +reconciled[3], "percent"));
  if (+bounds[3] < +gate[1]) pilot.gate = false;
  // No precision/recall score was issued. Preserve the conservative review counts as diagnostics only.
  yield historical("cohort-evaluation", "2026-12-13", "study", cohort + " · 4642aabd0", pilot,
    { ceiling: bounds[0], reconciliation: reconciled[0] }, "Pilot upper bound");

  // The second review reports the two conditions together. Earlier conditions
  // have no separate timestamps. Do not invent individual command executions.
  const pathToReview = "docs/proposals/cross-links-census-2026-11.md";
  const review = read(pathToReview).split("## Round 2: pairs 3 to 8, built 16 November 2026")[1]?.split("## 1. Drug")[0];
  if (!review) throw Error("Check cross-link review date");
  for (const [id, fields] of [
    ["measure-side-effect-chain", [["Side effects reaching a protocol", "Events reaching a protocol"],
      ["Toxicity rows showing a protocol", "Rows with a protocol"],
      ["Side effects with the full chain to a red card, linked", "Events with a linked red card"]]],
    ["measure-term-hovers", [["Glossary terms in hovered prose that get their hover", "Mentions with a hover"]]],
  ] as const) {
    const score = empty(), sources: string[] = [];
    for (const [label, name] of fields) {
      const row = review.split("\n").find(line => line.includes("| " + label + " |"));
      const [before, after] = (row ?? "").split("|").slice(3, 5).map(cell => cell.match(/^\s*([\d,]+) of ([\d,]+)/));
      if (!row || !before || !after) throw Error("Check cross-link measurements");
      sources.push(row);
      score.metrics.push(ratio(name, rows(after[1]), rows(after[2])), ratio("Before · " + name, rows(before[1]), rows(before[2])));
    }
    yield historical(id, "2026-11-16", "study", pathToReview, score, { sources }, "Round 2 · documented comparison");
  }

  const legacyPath = "scripts/perf-tti.ts";
  if (existsSync(join(root, legacyPath))) {
    const legacy = read(legacyPath);
    const times = legacy.match(/measured live at 1.6 Mbps on 24 September 2026 \(interactive: (\d+), (\d+), (\d+) \(warm chunks\), (\d+), (\d+)\)/);
    const paths = legacy.match(/const DEFAULT_PAGES = (\[.*\]);/)?.[1];
    if (times && paths) {
      const pages = JSON.parse(paths) as string[];
      if (pages.length !== times.length - 1) throw Error("Check interactive timing source");
      const score = empty();
      score.metrics.push(metric("Pages", pages.length));
      score.cases = pages.map((id, i) => ({ id, state: "measured", metrics: [metric("Interactive", +times[i + 1], "ms")],
        detail: i === 2 ? "Warm chunks" : undefined }));
      yield historical("perf-tti", "2026-09-24", "study", legacyPath, score,
        { measurements: times[0], paths: pages }, "Legacy timing · reported values");
    }
  }
}


/** Original --trace receipts have a timestamp and a digest of the ordered checks.
 * Files named audit-... are copies and lack an invocation time. Native runs already have a key. */
export function* spanReceipts(dir = join(process.env.ONCO_MODAL_HOME || join(homedir(), ".onco-modal"), "span-traces")) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir).sort()) {
    const m = /^(\d{13})-([a-f0-9]{64})\.json$/.exec(name);
    if (!m) continue;
    const raw = JSON.parse(readFileSync(join(dir, name), "utf8"));
    if (raw.runKey) continue;
    if (!Array.isArray(raw.checks) || digest(JSON.stringify(raw.checks)) !== m[2] ||
        raw.checks.length !== raw.totals?.spans ||
        list(raw.checks).filter(x => String(x.status).startsWith("matched-")).length !== raw.totals?.matched) {
      throw Error("Invalid local span receipt " + m[1]);
    }
    const at = new Date(+m[1]).toISOString();
    const suite = "verify-fulltext-spans";
    const mode = [raw.strict && "strict", raw.supplements === false && "no-supplement"].filter(Boolean).join(", ") || undefined;
    yield bundle({ key: digest("span:" + name), suite, at, status: "complete", source: "command", mode,
      reference: "Span receipt " + m[2].slice(0, 12), variant: raw.totals.papers < raw.totals.availablePapers ? "Selected papers" : undefined },
    project(suite, raw), raw);
  }
}
