/** Private local review inbox. No transport from this store to eval capture or publication. */
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { claimInput, decisionInput, GraphSession, type Draft } from "./session-graph";
import type { ArgumentGraph } from "../../src/lib/reasoning/argument";
import type { DecisionModel } from "../../src/lib/reasoning/decision-schema";

type Launch = { "session-kind"?: string; "read-only"?: boolean; log?: string; session?: string; resume?: string };
export function launchPolicy(arm: string, args: Launch) {
  // Legacy benchmark commands always passed a log or an eval key.
  const kind = z.enum(["eval", "user"]).parse(args["session-kind"] ??
    (args.log !== undefined || args.session !== undefined ? "eval" : "user"));
  if (args.resume !== undefined && (kind !== "user" || arm !== "full-graph" || args["read-only"])) {
    throw Error("Resume requires a writable user graph.");
  }
  if (kind === "user" && (args.log !== undefined || args.session !== undefined)) {
    throw Error("Eval logs and keys cannot be used in user sessions.");
  }
  if (arm !== "full-graph" || args["read-only"]) {
    if (args.session !== undefined) throw Error("Session writes require Graph");
    return { kind: "readonly" } as const;
  }
  if (kind === "user") return { kind, resume: z.uuid().optional().parse(args.resume) } as const;
  if (args.session === undefined) return { kind: "readonly" } as const;
  return { kind, key: z.uuid().parse(args.session) } as const;
}

const directory = join(homedir(), ".onco", "graph-sessions");
const snapshot = z.strictObject({
  kind: z.literal("user"), id: z.uuid(), parent: z.uuid().optional(),
  updated: z.iso.datetime(), drafts: z.array(z.union([claimInput, decisionInput])).max(100),
});
function path(root: string, id: string) { return join(root, z.uuid().parse(id) + ".json"); }
export function readSession(id: string, root = directory) {
  const row = snapshot.parse(JSON.parse(readFileSync(path(root, id), "utf8")));
  if (row.id !== id) throw Error("Wrong user session");
  return row;
}

export function userSession(base: ArgumentGraph, models: DecisionModel[], parent?: string, root = directory) {
  // Fork on resume. Two clients continuing a conversation cannot overwrite
  // each other. Do not save prompts, tool logs, or unsuccessful writes.
  const id = randomUUID();
  const drafts: Draft[] = [];
  let restoring = true;
  const session = new GraphSession(id, base, models, {
    kind: "user",
    save(draft) {
      if (!restoring) {
        mkdirSync(root, { recursive: true, mode: 0o700 });
        const target = path(root, id);
        const tmp = target + "." + randomUUID();
        writeFileSync(tmp, JSON.stringify({ kind: "user", id, parent,
          updated: new Date().toISOString(), drafts: [...drafts, draft] }) + "\n", { mode: 0o600, flag: "wx" });
        renameSync(tmp, target);
      }
      drafts.push(draft);
    },
  });
  if (parent) {
    for (const draft of readSession(parent, root).drafts) {
      const ids = "premises" in draft ? draft.premises : draft.options.flatMap(o => [...o.supports, ...o.opposes]);
      for (const ref of ids) session.open(ref);
      session.create("premises" in draft ? "create_claim" : "create_decision", draft);
    }
  }
  restoring = false;
  return session;
}

// Only the human operator can list or resume other sessions. No cross-session
// listing or publication capability is advertised to an answering model.
export function inbox(root = directory) {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  return readdirSync(root).filter(f => f.endsWith(".json") && z.uuid().safeParse(f.slice(0, -5)).success)
    .map(f => readSession(f.slice(0, -5), root))
    .sort((a,b) => b.updated.localeCompare(a.updated))
    .map(({ id, updated, parent, drafts }) => ({
      id, updated, parent, claims: drafts.filter(d => "premises" in d).length,
      decisions: drafts.filter(d => "options" in d).length,
    }));
}

if (process.argv[1]?.endsWith("/user-sessions.ts")) {
  const [command = "list", id] = process.argv.slice(2);
  if (command === "list") console.table(inbox());
  else if (command === "show" && id) console.log(JSON.stringify(readSession(id), null, 2));
  else throw Error("Use list or show <user-session-id>");
}
