/** bun run scripts/eval-agent-ablation/run.ts --limit 1 --arms bare,full-graph --model opus */
import { recordEval, runKey } from "../evals/capture";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { z } from "zod";
import { agyJudgeModel, agyModelId, defaultModel, isAgyModel, models, reportedModels } from "./models";
import { listTools } from "./mcp-server";
import { available, conditions, selectedArms, isEvidenceSet, permission, researchLimit, schedule, systemPrompt, toolAudit, type Condition } from "./conditions";
import { createHash, randomUUID } from "node:crypto";
import { tasks, type Task } from "./tasks";
import { clinicalCase, decisions, type Decision } from "./decisions";
import { evidence } from "./evidence";
import { research } from "./research";
import { briefs } from "./briefs";
import { transfer } from "./transfer";
import { pathways } from "./pathways";
import { complex } from "./complex";
import { forkAnswer, reversals, type Reversal } from "./reversal";
import { holdout } from "./holdout";
import { charts, chartPrompt, type Chart } from "./charts";
import { gradeChart, judgePrompt, judgeSystem, readJudgment } from "./chart-grader";
import { judgment } from "./judgment";
import { plans } from "./plans";
import { decisionPrompt, scoreDecision } from "./decision-grader";
import { gradeAnswer, report, summarizeRun, type Result } from "./grader";

const server = fileURLToPath(new URL("./mcp-server.ts", import.meta.url));
const execute = promisify(execFile);

export function cliArgs(condition: Condition, model: string, log: string, question: string, lookups?: number, protocols = false, session?: string) {
  const arm = permission(condition);
  if (session && arm !== "full-graph") throw Error("Session writes require Graph");
  const mcpServers = arm === "bare" ? {} : {
    onco: { command: process.execPath, args: ["run", server, "--session-kind", "eval", "--arm", arm, "--log", log, ...(session ? ["--session", session] : []), ...(protocols ? ["--protocols"] : []), ...(lookups ? ["--lookups", String(lookups)] : [])] },
  };
  return ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--mcp-config",
    JSON.stringify({ mcpServers }), "--allowedTools", "mcp__onco__*", "--no-session-persistence",
    "--restricted", "--no-chrome", "--setting-sources", "", "--disable-slash-commands", "--output-format", "json",
    "--system-prompt", systemPrompt(condition, lookups, !!session), "--", question];
}

const response = z.object({
  result: z.string().trim().min(1), is_error: z.literal(false), total_cost_usd: z.number(),
  usage: z.record(z.string(), z.unknown()), num_turns: z.number(), duration_ms: z.number(),
});

export function selectTasks(set: string, only?: string): (Task | Decision | Chart)[] {
  const banks = { reversal: reversals, core: tasks, decisions, evidence, research, briefs, transfer, plans, judgment, pathways, charts, complex, holdout };
  if (!Object.hasOwn(banks, set)) throw Error("Choose --set reversal, core, decisions, evidence, research, briefs, transfer, plans, judgment, pathways, charts, complex or holdout");
  const bank = banks[set as keyof typeof banks];
  if (only === undefined) return bank;
  const ids = new Set(only.split(",").map(s => s.trim()).filter(Boolean));
  const selected = bank.filter(t => ids.has(t.id));
  if (selected.length !== ids.size) throw Error("Unknown case in this question set");
  return selected;
}

const agyResponse = z.object({
  response: z.string().trim().min(1), status: z.literal("SUCCESS"),
  duration_seconds: z.number(), num_turns: z.number(),
  usage: z.record(z.string(), z.unknown()).optional(),
});

const agyDenySettings = JSON.stringify({
  permissions: {
    allow: ["mcp(onco_onco/*)", "mcp(onco/*)"],
    deny: ["read_file(*)", "write_file(*)", "read_url(*)", "execute_url(*)", "download_url(*)", "command(*)"],
  },
});

function toolCatalogNote(arm: Condition, writable: boolean, consult = false) {
  const level = permission(arm);
  if (level === "bare") return "";
  const tools = listTools(level, writable, consult);
  return "\n\n## Available OnCo MCP Tools (ServerName: `onco_onco`)\n\nCall these tools via `call_mcp_tool` with `ServerName: \"onco_onco\"`, `ToolName`, and `Arguments`:\n" +
    tools.map(t => `- \`${t.name}\`: ${t.description} Schema: ${JSON.stringify(t.inputSchema)}`).join("\n");
}

export function setupAgySandbox(dir: string, system: string, arm: Condition, log: string, lookups?: number, protocols = false, excludeDefaults = false, session?: string, consult = false) {
  mkdirSync(join(dir, ".git"), { recursive: true, mode: 0o700 });
  mkdirSync(join(dir, ".agents", "agents", "eval-arm"), { recursive: true, mode: 0o700 });
  writeFileSync(join(dir, ".agents", "agents", "eval-arm", "agent.md"),
    `---\nname: eval-arm\ndescription: Isolated oncology benchmark agent.\nexcludeDefaultComponents: ${excludeDefaults}\nmainAgent: true\nsubagent: false\ntools: []\n---\n\n${system}${excludeDefaults ? "" : toolCatalogNote(arm, !!session, consult)}\n`);
  const level = permission(arm);
  if (level !== "bare" && !excludeDefaults) {
    mkdirSync(join(dir, ".agents", "plugins", "onco"), { recursive: true, mode: 0o700 });
    writeFileSync(join(dir, ".agents", "plugins", "onco", "plugin.json"), JSON.stringify({ name: "onco" }));
    writeFileSync(join(dir, ".agents", "plugins", "onco", "mcp_config.json"), JSON.stringify({
      mcpServers: {
        onco: {
          command: process.execPath,
          args: ["run", server, "--session-kind", "eval", "--arm", level, "--log", log, ...(consult ? ["--consult"] : []), ...(session ? ["--session", session] : []), ...(protocols ? ["--protocols"] : []), ...(lookups ? ["--lookups", String(lookups)] : [])],
        },
      },
    }));
  }
}

export async function invokeAgy(dir: string, modelId: string, prompt: string, env: NodeJS.ProcessEnv, timeout: number) {
  const args = ["--model", modelId, "--agent", "eval-arm", "--disable-slash-commands",
    "--output-format", "json", "--dangerously-skip-permissions", "--settings", agyDenySettings,
    `-p=${prompt}`];
  const { stdout } = await execute("agy", args, { cwd: dir, env, timeout, maxBuffer: 8_000_000, encoding: "utf8" });
  const raw = JSON.parse(stdout);
  const parsed = agyResponse.safeParse(raw);
  if (!parsed.success) throw new Error("Invalid agy response");
  const d = parsed.data;
  return {
    result: d.response, is_error: false as const, total_cost_usd: 0,
    usage: d.usage ?? {}, num_turns: d.num_turns, duration_ms: Math.round(d.duration_seconds * 1000),
    modelIds: [modelId],
  };
}

async function runOne(task: Task | Decision | Chart, arm: Condition, model: string, root: string, out: string, lookups?: number, writable = false, frozen?: string) {
  const session = writable && permission(arm) === "full-graph" ? randomUUID() : undefined;
  const key = arm + "-" + task.id;
  const cwd = join(root, "sandbox", key);
  mkdirSync(cwd, { recursive: true, mode: 0o700 });
  const log = join(out, key + ".jsonl");
  const chart = "notes" in task ? task : undefined;
  const question = "notes" in task ? chartPrompt(task) : "figures" in task ? decisionPrompt(task) : task.question;
  // Core answers are graded against the identifiers the model requested. Ids a search or an opened page merely showed are seenIds.
  const grade = (answer: string, trace?: ReturnType<typeof toolAudit>) => "notes" in task ? gradeChart(task, answer) : "figures" in task ? scoreDecision(task, answer)
    : gradeAnswer(task, answer, { requestedIds: trace?.requestedIds?.flat(), seenIds: [...(trace?.seenIds?.flat() ?? []), ...(trace?.readIds?.flat() ?? [])] });
  const audit = () => toolAudit(arm, existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map(row => JSON.parse(row)) : []);
  const base = { id: task.id, category: task.category, arm, model, question,
    systemHash: createHash("sha256").update(systemPrompt(arm, lookups, !!session)).digest("hex"),
    title: "title" in task ? task.title : undefined, requireSource: chart ? true : "figures" in task ? !!task.requireSource : undefined };
  // Local CLI login only. No inherited API keys, custom endpoints, preload hooks or provider flags.
  const env = Object.fromEntries(["HOME", "USER", "PATH", "LANG", "TMPDIR", "SHELL", "LOGNAME"]
    .map(k => [k, process.env[k]])) as NodeJS.ProcessEnv;
  const useAgy = isAgyModel(model);
  try {
    let data: z.infer<typeof response>;
    let modelIds: string[];
    if (frozen !== undefined) {
      // The original receipt owns its tools and latency. Only measure the
      // new branches here. Do not give the model a chance to change its ask.
      data = { result: frozen, is_error: false, total_cost_usd: 0, usage: {}, num_turns: 0, duration_ms: 0 };
      modelIds = [agyModelId(model)];
    } else if (useAgy) {
      setupAgySandbox(cwd, systemPrompt(arm, lookups, !!session), arm, log, lookups, !!chart || clinicalCase(task.category), permission(arm) === "bare", session);
      const outAgy = await invokeAgy(cwd, agyModelId(model), question, env, 300_000);
      ({ modelIds, ...data } = outAgy);
    } else {
      const { stdout } = await execute("claude", cliArgs(arm, model, log, question, lookups, !!chart || clinicalCase(task.category), session), {
        cwd, env, timeout: 240_000, maxBuffer: 8_000_000, encoding: "utf8",
      });
      const raw = JSON.parse(stdout);
      const parsed = response.safeParse(raw);
      if (!parsed.success) throw new Error("Invalid Claude response");
      data = parsed.data;
      modelIds = reportedModels(raw.modelUsage);
      if (modelIds.length && !modelIds.some(id => id.split("-").includes(model))) {
        throw new Error("Reported model differs from the requested family");
      }
    }
    const calls = audit();
    const seen = new Set(calls.readIds?.flat());
    const rolesInReads = "references" in task && task.references && calls.readIds ?
      Object.values(task.references).filter(r => seen.has(r.id)).length : undefined;
    let fork: Awaited<ReturnType<typeof forkAnswer>> | undefined;
    if (chart && "replies" in chart) {
      try {
        fork = await forkAnswer(chart as Reversal, data.result, async (phase, system, prompt, judge) => {
          const dir = join(root, phase, key);
          setupAgySandbox(dir, system, "bare", "", undefined, false, true);
          return invokeAgy(dir, judge ? agyJudgeModel : agyModelId(model), prompt, env, 150_000);
        });
        data.result = fork.result;
        for (const branch of fork.branches) {
          data.duration_ms += branch.duration_ms;
          data.num_turns += branch.num_turns;
        }
      } catch {
        return { ...base, modelIds, ...calls, ...data, error: "Reversal routing or branch failed", grade: gradeChart(chart, data.result) };
      }
    }
    const completed = { ...base, modelIds, fork, ...calls, rolesInReads, ...data, audit: calls.toolCalls ? log : null };
    if (!chart) return { ...completed, error: undefined, grade: grade(data.result, calls) };
    // Use a fresh tool-free process with no transcript, condition or lookup history.
    const attempts = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        let judge: z.infer<typeof response>;
        let judgeModels: string[];
        if (useAgy) {
          const jdir = join(root, "judge", `${key}-${attempt}`);
          mkdirSync(jdir, { recursive: true, mode: 0o700 });
          setupAgySandbox(jdir, judgeSystem, "bare", "", undefined, false, true);
          const outJudge = await invokeAgy(jdir, agyJudgeModel, judgePrompt(chart, data.result), env, 150_000);
          ({ modelIds: judgeModels, ...judge } = outJudge);
        } else {
          const args = cliArgs("bare", "opus", "", judgePrompt(chart, data.result));
          args[args.indexOf("--system-prompt") + 1] = judgeSystem;
          const { stdout } = await execute("claude", args, { cwd, env, timeout: 120_000, maxBuffer: 8_000_000, encoding: "utf8" });
          const raw = JSON.parse(stdout);
          judge = response.parse(raw);
          judgeModels = reportedModels(raw.modelUsage);
          if (!judgeModels.some(id => id.startsWith("claude-opus-"))) {
            attempts.push({ ...judge, models: judgeModels });
            break;
          }
        }
        attempts.push({ ...judge, models: judgeModels });
        const evidence = readJudgment(chart, data.result, judge.result);
        if (fork && !fork.matched) {
          evidence.pivot = [];
          evidence.first = [];
          evidence.second = [];
        }
        return { ...completed, attempts, evidence, error: undefined, grade: gradeChart(chart, data.result, evidence) };
      } catch {
        if (attempts.length === attempt) attempts.push({ error: "Judge invocation failed" });
      }
    }
    return { ...completed, attempts, error: "Chart assessment failed", grade: gradeChart(chart, data.result) };
  } catch (e) {
    // ChildProcess errors include the full command. Do not copy environment or stderr into reports.
    const code = e && typeof e === "object" && "killed" in e && e.killed ? "process killed" :
      e && typeof e === "object" && "code" in e && e.code != null ? String(e.code) : "invalid output";
    let calls;
    try { calls = audit(); } catch { /* a terminated server may leave an incomplete log */ }
    return { ...base, ...calls, error: (useAgy ? "Agy" : "Claude") + " invocation failed (" + code + ")", grade: grade("") };
  }
}

async function main() {
  const { values: v } = parseArgs({ options: {
    set: { type: "string", default: "core" }, case: { type: "string" }, "from-run": { type: "string" },
    model: { type: "string", default: defaultModel }, arms: { type: "string" },
    "session-graph": { type: "boolean" }, unlimited: { type: "boolean" }, limit: { type: "string" }, concurrency: { type: "string", default: "3" }, out: { type: "string" },
  } });
  if (v.unlimited && v.set !== "research") throw Error("Use --unlimited only with --set research");
  const lookups = v.set === "research" && !v.unlimited ? researchLimit : undefined;
  if (v["from-run"] && v.set !== "reversal") {
    if (v["session-graph"] || v.set !== "decisions" || v.case || v.limit || v.out || process.argv.slice(2).some(arg =>
      /^--(?:model|arms|concurrency)(=|$)/.test(arg))) throw Error("Use --set decisions --from-run KEY by itself");
    const report = await (await import("./decision-replay")).fromRun(v["from-run"]);
    recordEval(report);
    console.log("Regraded", report.results.length, report.model, "answers", report.summary.table.map(t => [t.arm, t.passed]));
    return;
  }
  const model = z.enum(models).parse(v.model);
  if (v.set === "question" || v.set === "question-reserve") {
    if (model !== "neon-medium" || v["session-graph"]) throw Error("Use --model neon-medium. The three conditions already include session writes.");
    const root = mkdtempSync("/tmp/onco-question-");
    const { stdout } = await execute("git", ["rev-parse", "HEAD"], { cwd: fileURLToPath(new URL(".", import.meta.url)) });
    const out = v.out ? resolve(v.out) : join(root, "output");
    console.log("Output", out);
    if (runKey) console.error("Eval receipt", runKey);
    return (await import("./one-question")).runStudy({
      reserve: v.set === "question-reserve", only: v.case, limit: v.limit, arms: v.arms,
      concurrency: z.coerce.number().int().positive().parse(v.concurrency),
      root, out, revision: stdout.trim(), record: recordEval,
    });
  }
  if (v.set === "reversal" && model !== "neon-medium") throw Error("Reversal pilot uses --model neon-medium");
  const allowed = available(v.set!);
  const selected = v.arms === undefined ? [...allowed] : selectedArms(v.arms.split(",").map(a => z.enum(conditions).parse(a)));
  if (v["session-graph"] && ((model !== "opus" && model !== "neon-medium") || !selected.includes("full-graph"))) {
    throw Error("--session-graph requires Opus or Neon Medium and the Graph arm");
  }
  const studies = isEvidenceSet(v.set);
  const bank = selectTasks(v.set!, v.case);
  const limit = z.coerce.number().int().positive().parse(v.limit ?? bank.length);
  const concurrency = z.coerce.number().int().positive().parse(v.concurrency);
  const root = mkdtempSync("/tmp/onco-ablation-run-" + Date.now() + "-");
  const out = v.out ? resolve(v.out) : join(root, "output");
  mkdirSync(out, { recursive: true, mode: 0o700 });
  const jobs = schedule(bank.slice(0, limit), selected, studies);
  const frozen = new Map<string, string>();
  if (v["from-run"]) {
    if (v["session-graph"] || v.limit || !v.case || !v.arms) throw Error("Specify the blocked reversal controls with --case and --arms");
    const { blockedAnswers } = await import("./reversal-replay");
    const answers = await blockedAnswers(v["from-run"]);
    for (const {task, arm} of jobs) {
      const name = arm + "/" + task.id;
      const initial = answers.get(name);
      if (!initial) throw Error("No matching undisclosed control");
      frozen.set(name, initial);
    }
  }
  for (const file of ["results.json", "REPORT.md", ...jobs.map(j => j.arm + "-" + j.task.id + ".jsonl")]) {
    if (existsSync(join(out, file))) throw new Error("Output already exists. Choose a fresh --out directory.");
  }
  const { stdout: revision } = await execute("git", ["rev-parse", "HEAD"], { cwd: fileURLToPath(new URL(".", import.meta.url)) });
  const results: Awaited<ReturnType<typeof runOne>>[] = [];
  let next = 0;
  const meta = { replayOf: v["from-run"], revision: revision.trim(), model, set: v.set, planned: jobs.length, sessionKind: "eval", sessionGraph: v["session-graph"], graphSkill: selected.includes("full-graph"),
    lookupLimit: lookups, citationPolicy: v.set === "reversal" || v.set === "complex" || v.set === "holdout" || v.set === "charts" ? "reference-coverage" : studies ? "source-roles" : v.set === "decisions" ? "scenario-sources" : "task-allowlist" };
  console.log("Output", out);
  if (v.set === "research") console.log("Evidence calls per answer", lookups ?? "unlimited");
  if (runKey) console.error("Eval receipt", runKey);
  async function worker() {
    while (next < jobs.length) {
      const index = next++;
      const { task, arm } = jobs[index];
      const r = results[index] = await runOne(task, arm, model, root, out, lookups, v["session-graph"], frozen.get(arm + "/" + task.id));
      console.log(arm, task.id, r.error ?? (r.grade.overallPass ? "PASS" : "FAIL"), r.toolCalls ?? 0, "calls");
      const done: Result[] = results.filter(Boolean);
      const summary = summarizeRun(done);
      writeFileSync(join(out, "results.json"), JSON.stringify({ ...meta, results: done, summary }, null, 2) + "\n");
      writeFileSync(join(out, "REPORT.md"), report(done, model, lookups));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker));
  // Keep sandbox paths out of Convex. The benchmark statements and graded responses are synthetic.
  recordEval({ ...meta, results: results.map(r => ({ ...r, audit: undefined })), summary: summarizeRun(results) });
  if (results.some(r => r.error)) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("/run.ts")) void main();
