// The fingerprint scripts/reasoning/ingestion-identity.ts prints, as a function. Objects are fed in insertion
// order unless `sorted`, and a key that is present but undefined is told apart from an absent one. Run it on a
// file to fingerprint the JSON as parsed:  node packages/convex-mirror/fingerprint.mjs paper-results.json
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function feed(h, value, sorted, path = new Set()) {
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
    for (const k of keys) { h.update(JSON.stringify(k) + "="); feed(h, value[k], sorted, path); }
    h.update("}");
  }
  path.delete(value);
}

export function fingerprint(value, sorted = false) {
  const h = createHash("sha256");
  feed(h, value, sorted);
  return h.digest("hex");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(fingerprint(JSON.parse(readFileSync(process.argv[2], "utf8"))));
}
