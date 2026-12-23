/** The full run, in waves. No model is called here.
 *   wave.ts order --census DIR/census.json --aids aids.json --out order.json
 *   wave.ts slice --order order.json --from 0 --n 250 --work DIR   # DIR/pilot.json, which inputs.ts reads
 *   wave.ts clean --work DIR [--held model]
 *                                                        # DIR/clean/<trialId>.json: the specs less every P1 and every ungraded value; DIR/p2.json.
 *                                                        # With --held model, the model-read values are left out of clean/ too: their class is held. */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { AuthoredProtocolSpecSchema, protocolSpecNumberGrounding, type ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import type { DecisionGate } from "../../src/lib/reasoning/argument-schema";
import type { Value } from "./assemble";
import type { Row } from "./census";
import { arg, sha } from "./shared";

/** Decision-aid trials, then trials with a linked paper, then the rest; within each by the hash of the id. */
export function order(rows: Pick<Row, "id" | "pmids">[], aids: Set<string>) {
  const group = (r: Pick<Row, "id" | "pmids">) => aids.has(r.id) ? 0 : r.pmids.length ? 1 : 2;
  return [...rows].sort((a, b) => group(a) - group(b) || sha(a.id).localeCompare(sha(b.id))).map(r => r.id);
}

/** Lists a value can be taken out of, by the path that leads to them. */
const INDEXED = /^(.*)\[(\d+)\]$/;

/** The spec and gate without the values at `bad` paths: nothing is rewritten, and what rested only on them goes too. */
export function without(spec: ProtocolSpec, gate: DecisionGate | undefined, bad: string[]) {
  // The design and the gate are not values that can be cut from a spec: one takes the spec, the other the gate.
  if (bad.includes("authorityKind")) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const out: any = structuredClone(spec);
  const walk = (path: string) => {
    const parts = path.split(".");
    let holder = out;
    for (const p of parts.slice(0, -1)) {
      const m = INDEXED.exec(p);
      holder = m ? holder?.[m[1]]?.[+m[2]] : holder?.[p];
    }
    return { holder, last: parts.at(-1)! };
  };
  const gone = new Set(bad.filter(p => p !== "gate"));
  // From the highest index and the deepest path down, so that an earlier removal does not move a later one.
  const rank = (p: string) => [...p.matchAll(/\[(\d+)\]/g)].map(m => m[1].padStart(4, "0")).join(".");
  for (const path of [...gone].sort((a, b) => rank(b).localeCompare(rank(a)) || b.length - a.length)) {
    const { holder, last } = walk(path);
    if (!holder) continue;
    const m = INDEXED.exec(last);
    if (m) holder[m[1]]?.splice(+m[2], 1); else delete holder[last];
  }
  if (gone.has("renal.minCrCl")) delete out.renal?.exclusive;
  if (gone.has("cardiac.lvefMin")) delete out.cardiac?.lvefExclusive;
  // Where each surviving path now stands.
  const moved = (path: string): string | undefined => {
    let prefix = "", next = "";
    for (const part of path.split(".")) {
      const m = INDEXED.exec(part), name = m ? m[1] : part, list = prefix + name;
      if (gone.has(prefix + part)) return;
      const shift = m ? [...gone].filter(g => g.startsWith(list + "[") && /^\d+\]$/.test(g.slice(list.length + 1)) && parseInt(g.slice(list.length + 1)) < +m[2]).length : 0;
      next += (next && ".") + (m ? `${name}[${+m[2] - shift}]` : name);
      prefix += part + ".";
    }
    return next;
  };
  out.sources = out.sources.flatMap((s: { supports?: string[] }) => {
    const supports = (s.supports ?? []).flatMap(p => moved(p) ?? []);
    return supports.length ? [{ ...s, supports }] : [];
  });
  const prune = (holder: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(holder)) {
      if (k === "sources" || !v || typeof v !== "object") continue;
      prune(v as Record<string, unknown>);
      if (!Object.keys(v).length) delete holder[k];
    }
  };
  prune(out);
  const parsed = AuthoredProtocolSpecSchema.safeParse(out);
  if (!parsed.success || !out.sources.length || protocolSpecNumberGrounding(parsed.data).length) return undefined;
  let kept = bad.includes("gate") ? undefined : gate;
  if (kept) {
    const condition = kept.reversalTriggers[0].condition as { path: string };
    const path = moved(condition.path);
    kept = path ? { ...kept, reversalTriggers: [{ ...kept.reversalTriggers[0], condition: { ...condition, path } }] } as DecisionGate : undefined;
  }
  return { spec: parsed.data, gate: kept };
}

type Graded = Value & { grade: string; cause?: string; why?: string };

function clean(work: string) {
  const items = (JSON.parse(readFileSync(join(work, "audit.json"), "utf8")) as { items: Graded[] }).items;
  const values = JSON.parse(readFileSync(join(work, "items.json"), "utf8")) as Value[];
  const id = (v: Value) => JSON.stringify([v.trialId, v.path, v.value, v.quote]);
  const grades = new Map(items.map(i => [id(i), i.grade]));
  const held = arg("held", "") === "model";
  rmSync(join(work, "clean"), { recursive: true, force: true });
  mkdirSync(join(work, "clean"), { recursive: true });
  const count = { trials: 0, unlandable: 0, landed: 0, removed: 0 };
  for (const f of readdirSync(join(work, "spec"))) {
    const { spec, gate } = JSON.parse(readFileSync(join(work, "spec", f), "utf8")) as { spec?: ProtocolSpec; gate?: DecisionGate };
    if (!spec) continue;
    const mine = values.filter(v => v.trialId === f.slice(0, -5));
    const bad = mine.filter(v => (held && !v.code) || !["OK", "P2"].includes(grades.get(id(v)) ?? "missing")).map(v => v.path);
    const kept = without(spec, gate, bad);
    count.trials++;
    if (!kept) { count.unlandable++; continue; }
    count.removed += bad.length; count.landed += mine.length - bad.length;
    writeFileSync(join(work, "clean", f), JSON.stringify(kept, null, 1));
  }
  writeFileSync(join(work, "p2.json"), JSON.stringify(items.filter(i => i.grade === "P2"), null, 1));
  const audited = items.filter(i => i.grade !== "missing");
  const rate = (code: boolean) => {
    const part = audited.filter(i => !!i.code === code), p1 = part.filter(i => i.grade === "P1").length;
    return `${p1}/${part.length} (${(100 * p1 / (part.length || 1)).toFixed(2)}%)`;
  };
  console.log({ ...count, code: rate(true), model: rate(false), missing: items.length - audited.length });
}

function main() {
  const [command] = process.argv.slice(2), json = (file: string) => JSON.parse(readFileSync(resolve(file), "utf8"));
  if (command === "order") writeFileSync(resolve(arg("out")), JSON.stringify(order(json(arg("census")), new Set(json(arg("aids"))))));
  else if (command === "slice") {
    mkdirSync(resolve(arg("work")), { recursive: true });
    const from = +arg("from"), ids = (json(arg("order")) as string[]).slice(from, from + +arg("n"));
    writeFileSync(join(resolve(arg("work")), "pilot.json"), JSON.stringify(ids));
    console.log(ids.length, "trials");
  } else if (command === "clean") clean(resolve(arg("work")));
  else throw Error("order | slice | clean");
}
if (process.argv[1]?.endsWith("wave.ts")) main();
