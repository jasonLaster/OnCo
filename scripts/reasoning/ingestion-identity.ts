/**
 * A fingerprint of everything the ingestion pools build, to prove that a refactor of the pool modules or their
 * registration changed nothing.
 *
 *   npx tsx scripts/reasoning/ingestion-identity.ts
 *
 * Run it at the base commit and at the head; every line must match. Objects are serialised in insertion order, so a
 * reordered key, claim or result changes the hash, and a key that is present but undefined is told apart from an
 * absent one. The raw slices are also hashed with sorted keys: Zod rewrites key order to the schema's before the
 * graph sees them, so that line shows whether a difference in the raw line reaches the graph at all.
 */
import { createHash, type Hash } from "node:crypto";
import { paperResults } from "@/data/paper-results";
import { argumentData, argumentGraph, citableResults, decisionModels, namedSlices } from "@/data/reasoning";

function feed(h: Hash, value: unknown, sorted: boolean, path: Set<object> = new Set()): void {
  if (value === undefined) return void h.update("u;");
  if (value === null || typeof value !== "object") {
    if (typeof value === "function") return void h.update("f;");
    return void h.update(typeof value + ":" + JSON.stringify(value) + ";");
  }
  if (path.has(value)) return void h.update("cycle;");
  path.add(value);
  if (Array.isArray(value)) {
    h.update("[" + value.length + ";");
    for (const v of value) feed(h, v, sorted, path);
    h.update("]");
  } else if (value instanceof Map) {
    h.update("M" + value.size + ";");
    for (const [k, v] of value) { feed(h, k, sorted, path); feed(h, v, sorted, path); }
  } else if (value instanceof Set) {
    h.update("S" + value.size + ";");
    for (const v of value) feed(h, v, sorted, path);
  } else {
    const keys = Object.keys(value);
    if (sorted) keys.sort();
    h.update("{" + (value.constructor?.name ?? "") + ";");
    for (const k of keys) { h.update(JSON.stringify(k) + "="); feed(h, (value as Record<string, unknown>)[k], sorted, path); }
    h.update("}");
  }
  path.delete(value);
}

function sha(value: unknown, sorted = false): string {
  const h = createHash("sha256");
  feed(h, value, sorted);
  return h.digest("hex");
}

const lines: [string, string][] = [
  ["argumentData", sha(argumentData)],
  ["decisionModels", sha(decisionModels)],
  ["citableResults", sha(citableResults())],
  ["paperResults", sha(paperResults)],
  ["argumentGraph", sha(argumentGraph())],
  ["namedSlices (insertion order)", sha(namedSlices)],
  ["namedSlices (sorted keys)", sha(namedSlices, true)],
];
const all = createHash("sha256").update(lines.filter(([k]) => k !== "namedSlices (insertion order)").map(([k, v]) => k + " " + v).join("\n")).digest("hex");
for (const [k, v] of lines) console.log(v + "  " + k);
console.log(all + "  built (all but the insertion-order slices)");
console.log("counts: claims " + argumentData.claims.length + ", bindings " + argumentData.bindings.length + ", defeaters "
  + argumentData.defeaters.length + ", cohorts " + argumentData.cohorts.length + ", papers with results " + Object.keys(paperResults).length);
