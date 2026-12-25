/**
 * Calls the local `claude` CLI on its subscription quota. The child gets an explicit environment allowlist, so an
 * ANTHROPIC_API_KEY in the parent shell can never turn a prototype run into paid API use.
 */
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
const ENV_ALLOWLIST = ["HOME", "USER", "PATH", "LANG", "TMPDIR", "SHELL", "LOGNAME"] as const;

export function childEnv(parent: NodeJS.ProcessEnv = process.env): Record<string, string> {
  return Object.fromEntries(ENV_ALLOWLIST.flatMap(k => (parent[k] === undefined ? [] : [[k, parent[k]!]])));
}

export class RateLimitError extends Error {}

export type ClaudeReply = { text: string; notionalUsd: number; ms: number; turns: number; models: string[] };

export async function callClaude(opts: {
  model: string;
  system: string;
  prompt: string;
  web: boolean;
  effort?: "low" | "medium" | "high" | "xhigh";
  timeoutMs?: number;
}): Promise<ClaudeReply> {
  const tools = opts.web ? "WebSearch,WebFetch" : "";
  const args = [
    "-p", "--model", opts.model, ...(opts.effort ? ["--effort", opts.effort] : []), "--tools", tools,
    "--strict-mcp-config", "--mcp-config", JSON.stringify({ mcpServers: {} }),
    ...(opts.web ? ["--allowedTools", tools] : []),
    "--no-session-persistence", "--restricted", "--no-chrome", "--setting-sources", "", "--disable-slash-commands",
    "--output-format", "json", "--system-prompt", opts.system, "--", opts.prompt,
  ];
  for (let attempt = 0; ; attempt++) {
    const cwd = mkdtempSync(join(tmpdir(), "onco-written-answer-"));
    try {
      const { stdout } = await exec("claude", args, {
        cwd, env: childEnv() as NodeJS.ProcessEnv, timeout: opts.timeoutMs ?? 900_000, maxBuffer: 16_000_000, encoding: "utf8",
      });
      const r = JSON.parse(stdout);
      const text = String(r.result ?? "");
      if (r.is_error || !text.trim()) throw new Error("bad_result: " + text.slice(0, 240));
      return {
        text, notionalUsd: Number(r.total_cost_usd ?? 0), ms: Number(r.duration_ms ?? 0), turns: Number(r.num_turns ?? 0),
        models: Object.keys(r.modelUsage ?? {}),
      };
    } catch (e) {
      const err = e as Error & { stderr?: string; stdout?: string };
      // The prompt is part of err.message for a failed child, so read only what the CLI itself printed.
      const said = `${err.stdout ?? ""} ${err.stderr ?? ""} ${err.message.startsWith("bad_result") ? err.message : ""}`;
      if (/rate.?limit|hit your (?:\w+ )?limit|usage limit|quota/i.test(said)) throw new RateLimitError(said.trim().slice(0, 300));
      if (attempt >= 1) throw new Error("claude call failed: " + (said.trim() || err.message).slice(0, 300));
      await new Promise(done => setTimeout(done, 3000));
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}
