/**
 * House style for what a page says (docs/HOUSE-STYLE.md): no en or em dashes. A range becomes "40 to 50%", a pair of
 * names "Gorham-Stout", and any other dash a comma. Quotations and the titles of sources keep their authors' words.
 * The first batch wrote seventeen dashes into openings and summaries (11 December 2026).
 *
 *   npx tsx scripts/rare/house.ts     tidies every page already written
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const KEEP = new Set(["quote", "url", "label", "sources"]);

export function tidy(s: string): string {
  return s
    .replace(/(\d)\s*[–—]\s*(?=\d)/g, "$1 to ")
    .replace(/(\p{L})[–—](?=\p{L})/gu, "$1-")
    .replace(/\s*[–—]\s*/g, ", ");
}

export function house<T>(v: T, key = ""): T {
  if (KEEP.has(key)) return v;
  if (typeof v === "string") return tidy(v) as T;
  if (Array.isArray(v)) return v.map((x) => house(x, key)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, house(x, k)])) as T;
  return v;
}

if (process.argv[1]?.endsWith("house.ts")) {
  const dir = join(process.cwd(), "src/data/rare/generated");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const before = readFileSync(join(dir, f), "utf8"), after = `${JSON.stringify(house(JSON.parse(before)), null, 1)}\n`;
    if (after !== before) { writeFileSync(join(dir, f), after); console.log(`tidied ${f}`); }
  }
}
