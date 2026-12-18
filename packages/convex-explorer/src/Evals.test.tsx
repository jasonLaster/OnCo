import { renderToStaticMarkup as html } from "react-dom/server";
import { getFunctionName } from "convex/server";
import { describe, expect, it } from "vitest";
import {
  AgentScores, CheckRow, Directory, EvalTabs, EvalTypeFilter, HistoryFilters, InputList, Measurements, MiniTrend,
  Provenance, runUrl,
} from "./Evals";
import {
  attention, compareCases, date, delta, evals, filterCases, fraction, gateMiss, latestRun, source, status, trend, value,
  chartWindow, filterInputs, historyFilter, matchesEval, modelPair, modelSuite, studyPeer,
  type EvalCase, type Metric, type Run, type Suite,
} from "./evalData";

const probes = (n: number, total = 10): Metric => ({ name: "Probes", value: n, total, unit: "fraction" });
const run = (patch: Partial<Run> = {}): Run => ({
  key: "a", suite: "demo", at: "2026-09-10", source: "public", status: "complete",
  metrics: [probes(8)], cases: 0, misses: 0, ...patch,
});
const suite = (patch: Partial<Suite> = {}): Suite => ({
  id: "demo", name: "Safety demo", family: "Safety", description: "Synthetic cases", entry: "scripts/demo.ts",
  files: ["scripts/demo.ts"], version: "abc", count: 2, testCount: 1, inputCount: 2, restricted: false,
  recent: [run(), run({ key: "b", metrics: [probes(5)] })], ...patch,
});

describe("eval type shortcuts", () => {
  const study = (name: string, patch: Partial<Run> = {}) => run({
    suite: modelSuite, key: name, source: "study", reference: "study.md", variant: name + " · corpus citations",
    metrics: [{ ...probes(4), name: "bare" }], ...patch,
  });
  const selected = study("Example one"), other = study("Example two");
  const models = suite({ id: modelSuite, name: "Agent benchmark", family: "Agents", recent: [selected, other] });
  it("groups types by family, includes the model shortcut, and keeps a selected type with no tests", () => {
    const catalog = [suite({ testCount: 0 }), models];
    const all = html(<EvalTypeFilter catalog={catalog} />);
    expect(all).toContain('aria-label="Filter by eval type"');
    expect(all).toContain('optgroup label="Agents"');
    expect(all).toContain('value="agent-ablation">Model comparison</option>');
    expect(all).toContain("Model comparison</button>");
    expect(all).toContain("Safety demo");
    expect(html(<EvalTypeFilter catalog={catalog} tests />)).not.toContain("Safety demo");
    const active = html(<EvalTypeFilter catalog={catalog} selected="demo" tests />);
    expect(active).toContain("Safety demo");
    expect(active).toContain("Clear type");
  });
  it("uses the selected type on each tab, in a comparison and on the return from history", () => {
    const out = html(<EvalTabs selected={modelSuite} view="tests" />);
    for (const q of ["", "view=history&amp;", "view=tests&amp;"]) {
      expect(out).toContain('href="/evals?' + q + 'suite=agent-ablation"');
    }
    const context = new URLSearchParams("suite=agent-ablation&case=old&p=2");
    expect(runUrl(selected, other.key, context)).toBe("/evals?suite=agent-ablation&run=Example+one&compare=Example+two");
    context.set("view", "history");
    context.set("source", "study");
    expect(runUrl(selected, undefined, context)).toBe("/evals/agent-ablation?view=history&suite=agent-ablation&source=study&run=Example+one");
    expect(runUrl(selected)).toBe("/evals/agent-ablation?run=Example+one");
  });
  it("finds models by the experiment, tool names and model labels without matching RAG in coverage", () => {
    for (const term of ["model comparison", "simple RAG", "No Tools", "onco-graph", "paper-rag", "side-by-side", "Example two", "agent benchmark"]) {
      expect(matchesEval(models, term), term).toBe(true);
    }
    expect(matchesEval(suite({ family: "Coverage" }), "RAG")).toBe(false);
    expect(matchesEval(models, "simple rag unrelated")).toBe(false);
  });
  it("automatically pairs only distinct scored models in the same archived study", () => {
    const skipped = [
      { key: selected.key }, { reference: "older.md" }, { at: "2026-09-11" }, { inputs: "other" },
      { mode: "sample" }, { variant: "Example one · different rule" }, { source: "command" as const },
      { exclusion: { at: "2026-09-12", reason: "Fixture" } }, { metrics: [] }, { status: "error" as const },
      { suite: "unrelated" },
    ].map(patch => study("Example two", patch));
    expect(studyPeer(selected, [selected, ...skipped])).toBeUndefined();
    expect(studyPeer(selected, [selected, ...skipped, other])).toBe(other);
    expect(studyPeer(study("Missing", { reference: undefined }), [other])).toBeUndefined();
    expect(studyPeer(run(), [other])).toBeUndefined();
  });
  it("keeps the paired study available behind new single-model measurements", () => {
    const latest = study("Latest", { source: "command" });
    const unpaired = study("New report", { reference: "newer.md" });
    expect(modelPair([latest, unpaired, selected])).toBeUndefined();
    expect(modelPair([latest, unpaired, selected, other])).toEqual({ run: selected, other });
  });
  it("labels all setups, grades the same answers twice, and leaves a missing score blank", () => {
    const scores = ["bare", "paper-rag", "entities", "full-graph"].map((name, index) => ({ ...probes(index), name }));
    const original = { ...probes(8), name: "Task allowlist · bare" };
    const out = html(<AgentScores selected={{ ...selected, metrics: [...scores, original] }}
      baseline={{ ...other, metrics: [...scores.slice(1), original] }} />);
    expect(out).toContain('aria-label="Grading rule"');
    expect(out.match(/scope="col"/g)).toHaveLength(3);
    expect(out.match(/scope="row"/g)).toHaveLength(4);
    for (const label of ["Example one", "Example two", "No tools", "Simple RAG", "Entities", "OnCo graph", "0 / 10", "30%", "<td>—</td>"]) {
      expect(out).toContain(label);
    }
    expect(out).not.toContain("8 / 10");
    const task = html(<AgentScores selected={{ ...selected, metrics: [...scores, original] }} taskGrade />);
    expect(task).toContain("8 / 10");
    expect(task).not.toContain("0 / 10");
    expect(runUrl(selected, other.key, new URLSearchParams("grade=task"))).toContain("grade=task");
    expect(runUrl(run(), undefined, new URLSearchParams("grade=task"))).not.toContain("grade=");
  });
});

describe("evaluation queries and labels", () => {
  it("keeps chart links large enough and a selected older record visible after resizing", () => {
    const rows = Array.from({ length: 40 }, (_, i) => run({ key: String(i) }));
    for (const width of [212, 314, 560, 810]) {
      const bars = chartWindow(rows, rows[30]!, width);
      expect(bars).toContain(rows[30]);
      expect((width - 4 * (bars.length - 1)) / bars.length).toBeGreaterThanOrEqual(28);
    }
    expect(chartWindow(rows, rows[0]!, 1000)).toEqual(rows.slice(0, 24));
    expect(chartWindow(rows, rows[0]!, 320)).toEqual(rows.slice(0, 10));
  });
  it("bounds the history query, preserves source and date and ignores invalid URL fields", () => {
    const filters = historyFilter(new URLSearchParams("suite=demo&source=github&through=2026-09-30"), true);
    expect(filters).toEqual({ suite: "demo", source: "github", through: "2026-09-30" });
    const fields = html(<HistoryFilters filters={filters} tests />);
    expect(fields).toContain("GitHub Actions");
    expect(fields).not.toContain("Snapshot");
    expect(fields).toContain("Clear filters");
    const link = html(<CheckRow filters={filters} check={{ key: "x", source: "github", at: "2026-09-29",
      suite: "demo", file: "src/demo.test.ts", workflow: "owner/repo · 740/1 · gates",
      status: "passed", total: 2, failed: 0, skipped: 0 }} />);
    expect(link).toContain("source=github&amp;through=2026-09-30");
    expect(link).toContain("#740/1");
    const bad = historyFilter(new URLSearchParams("source=study&through=2026-02-29"), true);
    expect(bad.source).toBeUndefined();
    expect(bad.through).toBeUndefined();
    expect(historyFilter(new URLSearchParams("source=__proto__")).source).toBeUndefined();
  });
  it("subscribes only to the six public projections", () => {
    expect(Object.values(evals).map(ref => getFunctionName(ref)).sort()).toEqual([
      "evals:cases", "evals:catalog", "evals:checks", "evals:detail", "evals:history", "evals:inputs",
    ]);
  });
  it("separates a recovered Git revision from inputs captured during the run", () => {
    const revision = { version: "old-version", files: ["past.ts"], commit: "ab42cb9" };
    const result = html(<Provenance suite={suite()} run={run({ source: "modal" })} revision={revision} />);
    expect(result).toContain("Not captured");
    expect(result).toContain("old-version");
    expect(result).toContain("past.ts");
    expect(result).toContain("Current suite files absent from this snapshot");
    expect(result).toContain("Recovered from the clean Git revision");
    const report = html(<Provenance suite={suite()} run={run()} revision={revision} />);
    expect(report).toContain("At publication");
    expect(report).toContain("ab42cb9");
    expect(report).not.toContain("clean Git revision");
    const workflow = html(<Provenance suite={suite()} run={run({ source: "github" })} revision={revision} />);
    expect(workflow).toContain("Workflow revision");
    expect(workflow).not.toContain("clean Git revision");
  });
  it("finds an input by rubric or reference across the entire registered set", () => {
    const rows = Array.from({ length: 32 }, (_, i) => ({ id: "Q" + i, title: "Question " + i, group: i ? "Natural" : "Open",
      records: ["source-" + i], rubric: [["answer-" + i, "alternative"]] }));
    expect(filterInputs(rows, "Natural", "source-31")).toEqual([rows[31]]);
    expect(filterInputs(rows, "Open", "answer-31")).toEqual([]);
    const result = html(<InputList rows={rows} params={new URLSearchParams("input=ANSWER-31")} version="test-version" />);
    expect(result).toContain("Question 31");
    expect(result).toContain("answer-31 · alternative");
    expect(result).not.toContain("Question 30");
    expect(result).toContain("Earlier runs may use different inputs");
  });
  it("distinguishes a score, a gate verdict and a failed or interrupted invocation", () => {
    expect(status(run({ exit: 0 })).text).toBe("Measured");
    expect(status(run({ gate: true })).text).toBe("Gate passed");
    expect(status(run({ gate: false })).text).toBe("Gate failed");
    expect(status(run({ exit: 3 })).text).toBe("Exit 3");
    expect(attention(run({ status: "interrupted", metrics: [] }))).toBe(true);
    expect(attention(run({ status: "running", metrics: [] }))).toBe(false);
    expect(status(undefined).text).toBe("No runs");
    expect(status(run({ metrics: [] })).text).toBe("No score");
    expect(source(run({ reference: "Trace 123" }))).toBe("Modal log");
  });
  it("never invents a wall time for a day-level measurement", () => {
    expect(date("2026-09-10")).toBe("Sep 10, 2026");
    expect(date("2026-09-10T02:03:04.000Z")).toBe("Sep 10, 2026 · 02:03:04 UTC");
  });
  it("shows excluded records with a reason, without measurements or a trend value", () => {
    const bad = run({ exclusion: { at: "2026-10-11", reason: "Missing original text." } });
    expect(status(bad).text).toBe("Excluded");
    expect(trend([bad], probes(8))[0]?.height).toBeUndefined();
    const out = html(<Measurements run={bad} />);
    expect(out).toContain("Missing original text.");
    expect(out).not.toContain("8 / 10");
  });
  it("keeps real failures and live runs visible when a newer fixture has been excluded", () => {
    const skipped = run({ key: "fixture", variant: "Selected papers", metrics: [],
      exclusion: { at: "2026-10-11", reason: "Fixture." } });
    const failed = run({ key: "real", gate: false });
    const s = suite({ recent: [skipped, failed, run({ gate: true })] });
    expect(latestRun(s)).toBe(failed);
    expect(latestRun(s, true)).toBe(skipped);
    const directory = (filter: string) => html(<Directory catalog={[s]} params={new URLSearchParams(filter)} />);
    expect(directory("status=attention")).toContain("Gate failed");
    expect(directory("")).toContain("8 / 10");
    expect(directory("")).not.toContain("Sample only");
    expect(directory("status=excluded")).toContain("Selected papers");
    expect(directory("status=excluded")).not.toContain("8 / 10");
    const live = run({ status: "running", metrics: [] });
    expect(latestRun(suite({ recent: [skipped, live, failed] }))).toBe(live);
    expect(latestRun(suite({ recent: [skipped] }))).toBe(skipped);
    expect(latestRun(suite({ recent: [] }))).toBeUndefined();
  });
});

describe("metric semantics", () => {
  it("compares fraction rates with changed denominators in percentage points", () => {
    expect(delta(probes(8), probes(2, 4))).toBe("+30 pp");
    expect(delta(probes(2, 4), probes(8))).toBe("−30 pp");
    expect(delta(probes(1, 2), probes(5))).toBe("No change");
    expect(delta(probes(0, 0), probes(1))).toBeUndefined();
    expect(delta(probes(7), { ...probes(6), name: "Controls" })).toBeUndefined();
    expect(delta(probes(7), { ...probes(6), unit: "number" })).toBeUndefined();
    expect(fraction(probes(0, 0))).toBeUndefined();
  });
  it("retains the native unit and handles ceilings as well as floors", () => {
    const bytes: Metric = { name: "Weight", unit: "bytes", value: 2048, target: 1024, lower: true };
    expect(gateMiss(bytes)).toBe(true);
    expect(value(bytes)).toBe("2 KB");
    expect(delta(bytes, { ...bytes, value: 2047 })).toBe("+1 B");
    expect(gateMiss({ ...probes(4), target: 4 })).toBe(false);
    expect(gateMiss({ ...probes(3), target: 4 })).toBe(true);
    expect(value({ name: "Runtime", unit: "ms", value: 1500 })).toBe("1.5 s");
  });
  it("leaves missing, incompatible and sampled points blank while preserving a measured zero", () => {
    const series = [run(), run({ key: "b", metrics: [probes(0)] }),
      run({ key: "c", variant: "Selected checks" }), run({ key: "d", metrics: [] })];
    expect(trend(series, probes(8)).map(r => r.height)).toEqual([undefined, undefined, 0, .8]);
    const first = run({ variant: "Selected papers" });
    expect(html(<MiniTrend suite={suite({ recent: [first, ...series] })} />)).toContain("Sample only");
    const out = html(<Measurements run={first} baseline={run({ metrics: [probes(1)] })} />);
    expect(out).not.toContain("+70 pp");
  });
  it("warns when source versions differ and preserves baseline-only metrics", () => {
    const previous = run({ key: "old", inputs: "a", metrics: [probes(7), { ...probes(4), name: "Old questions" }] });
    const out = html(<Measurements run={run({ inputs: "b" })} baseline={previous} />);
    expect(out).toContain("archived inputs differ");
    expect(out).toContain("+10 pp");
    expect(out).toContain("Old questions");
  });
});

describe("case exploration and provenance", () => {
  const row = (id: string, state: EvalCase["state"], group = "A"): EvalCase => ({ id, state, group, metrics: [] });
  it("only reports changes on unambiguous, shared IDs in the same group", () => {
    const rows = [row("q1", "pass"), row("q2", "pass"), row("q3", "pass"), row("q4", "miss")];
    const old = [row("q1", "miss"), row("q2", "pass"), row("q2", "miss"), row("q3", "miss", "B"), row("q5", "pass")];
    expect(compareCases(rows, old).changed).toBe(1);
    expect(compareCases(rows, old).previousByCase.size).toBe(1);
    expect(compareCases(old, rows).previousByCase.size).toBe(1);
  });
  it("searches outcomes, titles and details with the selected filter", () => {
    const rows = [row("q1", "pass"), { ...row("q2", "stale"), detail: "Stale declaration" }, row("q3", "alarm")];
    expect(filterCases(rows, "", "issues")).toHaveLength(2);
    expect(filterCases(rows, " decLaration ", "issues")).toEqual([rows[1]]);
    expect(filterCases(rows, "q1", "alarm")).toEqual([]);
  });
  it("combines suite filters, exposes the reset action, and escapes authored text", () => {
    const catalog = [suite(), suite({ id: "two", family: "Ask", name: "Input <x>", recent: [run({ gate: false })] })];
    const filtered = html(<Directory catalog={catalog} params={new URLSearchParams("status=attention&family=Ask")} />);
    expect(filtered).toContain("Input &lt;x&gt;");
    expect(filtered).not.toContain("Safety demo");
    expect(html(<Directory catalog={catalog} params={new URLSearchParams("q=unmatched")} />)).toContain("Clear filters");
  });
  it("shows only receipt identifiers for private files and a clear aggregate label", () => {
    const out = html(<Provenance suite={suite({ restricted: true })} run={run({ report: "hash" })} />);
    expect(out).toContain("Aggregate only");
    expect(out).toContain("Version unavailable");
    expect(out).not.toContain("href=");
  });
  it("compares the agent arms without conflating a second grade with a model run", () => {
    const selected = run({ source: "study", variant: "Model 1", metrics: [{ ...probes(5), name: "full-graph" }] });
    const baseline = run({ source: "study", key: "b", variant: "Model 2", metrics: [{ ...probes(2), name: "full-graph" }] });
    const out = html(<AgentScores selected={selected} baseline={baseline} />);
    expect(out).toContain("5 / 10");
    expect(out).toContain("2 / 10");
    expect(out).toContain("Full graph");
  });
  it("shows module failures with skipped assertions independently of suite scores", () => {
    const out = html(<CheckRow check={{ key: "x", file: "src/demo.test.ts", suite: "demo",
      at: "2026-09-10", source: "modal", total: 2, failed: 0, skipped: 2, status: "failed", jobTime: true }} />);
    expect(out).toContain("Job start");
    expect(out).toContain("2 skipped");
    expect(out).toContain("Failed");
    expect(out).not.toContain("Gate failed");
  });
});
