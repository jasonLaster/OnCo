// The three evidence-check tools over stdio from the pinned local edition: no hosted Convex reads, no network, no model.
// Arguments, tool list and logic are the ones hosted /mcp uses (convex/lib/agentTools.js and semiFormal.js).
//   bun scripts/semiformal-mcp/server.ts [--log calls.jsonl]
import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { handleRpc, ToolError, TOOLS } from "../../packages/convex-mirror/convex/lib/agentTools.js";
import { checkTrialFitAndSafety, getClinicalDossier, verifyArgument } from "../../packages/convex-mirror/convex/lib/semiFormal.js";
import { editionDb, readEdition } from "./edition-db";

const at = process.argv.indexOf("--log");
const log = at > 0 ? process.argv[at + 1] : undefined;
const CHECKS = ["get_clinical_dossier", "check_trial_fit_and_safety", "verify_argument"];
let db: ReturnType<typeof editionDb> | undefined;
const today = new Date().toISOString().slice(0, 10);

async function callTool(name: string, args: never) {
  const started = performance.now();
  db ??= editionDb(readEdition(fileURLToPath(new URL("../..", import.meta.url))));
  const out = name === CHECKS[0] ? await getClinicalDossier(db, args, today)
    : name === CHECKS[1] ? await checkTrialFitAndSafety(db, args)
    : name === CHECKS[2] ? await verifyArgument(db, args, today)
    : undefined;
  if (!out) throw new ToolError("The local server runs only " + CHECKS.join(", ") + ".");
  if (log) appendFileSync(log, JSON.stringify({ name, args, ms: Math.round(performance.now() - started), bytes: JSON.stringify(out).length, out }) + "\n");
  return out;
}

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const message = JSON.parse(line);
  const reply = message.method === "tools/list"
    ? { jsonrpc: "2.0", id: message.id, result: { tools: TOOLS.filter(t => CHECKS.includes(t.name)) } }
    : await handleRpc(message, callTool);
  if (reply) console.log(JSON.stringify(reply));
}
