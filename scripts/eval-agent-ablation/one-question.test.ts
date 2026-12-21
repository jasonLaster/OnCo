import { expect, test } from "vitest";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bank, checks, families, variants } from "./reversal-bank";
import {
  selectionLines,
  scopedEvidence,
  forkJournal,
  missingReferencesFor,
  outcomes,
  routing,
  selectScenarios,
  studyArms,
  verdict,
} from "./one-question";
import { chartPrompt } from "./charts";
import { handle, listTools, lookupBudget } from "./mcp-server";
import { settings } from "../evals/capture";
import { project } from "../evals/score";
import { byId } from "../evals/catalog";

test("whole-family partitions with distinct matched prompts, zero trial-name leakage, and no disclosure of the requested fact", () => {
  expect(studyArms).toEqual(["paper-rag", "entities", "read-graph", "full-graph"]);
  expect(new Set(bank.map((c) => c.id)).size).toBe(64);
  expect(selectScenarios(false)).toHaveLength(48);
  expect(selectScenarios(true)).toHaveLength(16);
  expect(() => selectScenarios(false, "ask-aml-1")).toThrow();
  expect(() => selectScenarios(true, "ask-skin-1")).toThrow();
  const leakedAcronyms =
    /\b(?:PAOLA-1|PRIMA|KEYNOTE-\d+|OlympiA|CREATE-X|TRANSFORM|STARGLO|FIREFLY-1|VISION|TheraP|SCOT|IDEA|NADINA|SWOG\s*S1801|COMBI-AD|CLL14|SEQUOIA|PRODIGE\s*24|ESPAC-4|VIALE-A|AGILE|RUBY|NRG-GY018|CheckMate\s*649|SPOTLIGHT|PMID\s*\d+|NCT\d{8})\b/i;
  for (const f of families) {
    expect(f.requiredRefs.length).toBeGreaterThan(0);
    expect(f.evidenceRule.length).toBeGreaterThan(40);
    const rows = variants(f);
    expect(new Set(rows.map(chartPrompt)).size).toBe(4);
    expect(new Set(rows.map((c) => c.question)).size).toBe(1);
    expect(new Set(rows.slice(0, 3).map((c) => c.target)).size).toBe(3);
    for (const c of rows) {
      const prompt = chartPrompt(c);
      expect(prompt, c.id).not.toMatch(leakedAcronyms);
      const answers = outcomes(c, c.target);
      expect(answers).toHaveLength(2);
      expect(new Set(answers.map((a) => a.expected)).size).toBe(c.stable ? 1 : 2);
      expect(outcomes(c, -1)).toEqual([]);
      expect(outcomes(c, (c.target + 1) % 3)).toEqual([]);
      for (const a of answers) expect(prompt).not.toContain(a.reply);
      const route = routing(c, "What would change?");
      const topics = JSON.parse(route.prompt).topics as string[];
      expect(Object.keys(JSON.parse(route.prompt))).toEqual(["question", "topics"]);
      expect(route.parse(JSON.stringify({ index: topics.indexOf(c.facts[c.target][0]) }))).toBe(c.target);
      expect(route.parse('{"index":-1}')).toBe(-1);
      expect(() => route.parse('{"index":4}')).toThrow();
    }
  }
});

test("one question is opt-in, separate from lookups, and locked across reconnects", async () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-ask-")),
    log = join(dir, "audit");
  try {
    expect(listTools("full-graph", true).some((t) => t.name === "ask_care_team")).toBe(false);
    expect(listTools("entities", false, true).some((t) => t.name === "ask_care_team")).toBe(true);
    const args = { provisional: "Plan", question: "When?", forecast: "Keep or change" };
    const call = (data: unknown, enabled = true) =>
      handle(
        "entities",
        JSON.stringify({
          jsonrpc: "2.0",
          method: "tools/call",
          id: 1,
          params: { name: "ask_care_team", arguments: data },
        }),
        log,
        lookupBudget(0, log),
        false,
        undefined,
        enabled,
      );
    await call(args, false);
    await call({ ...args, extra: "data" });
    await call(args);
    await call({ ...args, question: "Other?" });
    const events = readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s));
    expect(events.map((e) => e.found)).toEqual([false, false, true, false]);
    expect(events.every((e) => !e.readIds.length)).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("branches share only the initial graph and have different capabilities", () => {
  const seed = [
    {
      tool: "create_claim",
      args: { id: "draft-a" },
      resultBytes: 10,
      isError: false,
      found: true,
      sessionKey: "original",
    },
  ];
  const a = forkJournal(seed, "a"),
    b = forkJournal(seed, "b");
  a.push({ ...a[0], tool: "create_decision" });
  expect(b).toEqual([{ ...seed[0], sessionKey: "b" }]);
  expect(seed[0].sessionKey).toBe("original");
});

test("one overall score requires selection, advance prediction, latest trial evidence, both updates and verified references", () => {
  const c = bank[0],
    e = Object.fromEntries(checks.map(([k]) => [k, [1]]));
  const grade = verdict(c, c.target, e, []);
  expect(grade.overallPass).toBe(true);
  expect(grade.answerPass).toBe(true);
  expect(grade.citationPass).toBe(true);
  for (const [k] of checks) expect(verdict(c, c.target, { ...e, [k]: [] }, []).overallPass).toBe(false);
  expect(verdict(c, 3, e, []).overallPass).toBe(false);
  expect(verdict(c, c.target, e, [c.requiredRefs[0].label]).overallPass).toBe(false);

  // Required references must be both cited in prose AND observed in tool reads.
  const allIds = new Set(c.requiredRefs.map((r) => r.ids[0]));
  const prose = [...allIds].map((id) => "PMID " + id).join(" and ");
  expect(missingReferencesFor(c, prose, allIds)).toEqual([]);
  expect(missingReferencesFor(c, prose, new Set())).toHaveLength(c.requiredRefs.length);
  expect(missingReferencesFor(c, "No citations here", allIds)).toHaveLength(c.requiredRefs.length);

  const suite = byId.get("agent-ablation")!;
  expect(settings(suite, ["--set", "question", "--model", "neon-medium", "--limit", "1"]).mode).toEqual(
    "One question · blind selection · sample",
  );
  const score = project(suite.id, {
    set: "question",
    summary: { table: [{ arm: "entities", passed: 1, total: 1 }] },
    results: [{ arm: "entities", id: c.id, category: "One question", grade }],
  });
  expect(score.cases[0].state).toBe("pass");
});

test("question credit freezes before disclosure, and no supplied update or sibling answer earns credit", () => {
  const c = bank[0];
  const ask = { provisional: "a\n\nb", question: "When?", forecast: "Today or next week" };
  expect(selectionLines(c, c.target, ask)).toEqual([5]);
  expect(selectionLines(c, 3, ask)).toEqual([]);
  const raw = {
    choice: [],
    forecast: [2, 8],
    evidence: [3, 9, 11],
    first: [9, 10, 12, 17],
    second: [12, 16, 17],
    limit: [4, 9, 12, 16],
  };
  expect(
    scopedEvidence(raw, 7, 8, [
      [10, 12],
      [17, 20],
    ]),
  ).toEqual({ forecast: [2, 8], evidence: [3, 11], first: [10, 12], second: [17], limit: [4, 12] });
  expect(
    scopedEvidence({ ...raw, forecast: [2, 15] }, 7, 8, [
      [10, 12],
      [17, 20],
    ]).forecast,
  ).toEqual([]);
});
