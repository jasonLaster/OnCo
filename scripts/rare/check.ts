/**
 * Step 3: the check no model can talk its way past. A claim stays only if every quotation is in the source it names,
 * word for word, and every number in the claim is in one of them. Plain code, no model.
 */
import type { Pack } from "./gather";

export type Evidence = { src: string; quote: string };
export type Claim = { text: string; evidence: Evidence[] };
export type Verdict = { ok: true } | { ok: false; why: string };

/** Spacing, case, dashes and quotation marks differ between a page and a copy of it; words and figures may not. */
export const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[‐-―−]/g, "-").replace(/[‘’“”"'`]/g, "").replace(/\s+/g, " ").replace(/ ([,.;:)%])/g, "$1").trim();

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const numbers = (s: string) => new Set([...norm(s).replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(/\d+(?:\.\d+)?/g)].map((m) => String(Number(m[0]))));

export function check(c: Claim, pack: Pack): Verdict {
  if (!c.evidence.length) return { ok: false, why: "no quotation" };
  const have = new Set<string>();
  for (const { src, quote } of c.evidence) {
    const s = pack.sources.find((x) => x.id === src);
    if (!s) return { ok: false, why: `no source ${src}` };
    if (quote.split(/\s+/).length < 4) return { ok: false, why: "a quotation is too short to support anything" };
    if (!norm(s.text).includes(norm(quote))) return { ok: false, why: `this quotation is not in ${src}, word for word: ${quote.slice(0, 120)}` };
    for (const n of numbers(quote)) have.add(n);
    const words = norm(quote).split(/[^a-z]+/);
    WORDS.forEach((w, i) => { if (words.includes(w)) have.add(String(i)); });
  }
  // A name carries its own numbers ("FOXP3", "NCT0123"); only free-standing figures in the claim have to be quoted.
  const missing = [...numbers(c.text.replace(/\b[A-Za-z]+-?\d+[A-Za-z0-9]*\b/g, ""))].filter((n) => !have.has(n));
  return missing.length ? { ok: false, why: `no quotation contains ${missing.join(", ")}` } : { ok: true };
}
