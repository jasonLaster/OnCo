import { expect, it } from "vitest";
import { debris, fingerprint, scanQuotes } from "./quote-debris";
import reviewed from "./quote-debris-reviewed.json";

it.each([
  ["markup", "P &lt; 0.01"],
  ["markup", String.raw`P_{\text{interaction}}`],
  ["markup", "n = 6 <sup>a</sup>"],
  ["unicode", "1â€“2"],
  ["unicode", "0.4�0.5"],
  ["unicode", "n = \u0301 2"],
  ["split", "signi ficant"],
  ["split", "genitouri-\nnary"],
  ["cells", "11 (6)7 (8)"],
  ["cells", "12-month0.54 (0.47, 0.61)0.57 (0.49, 0.64)"],
  ["sign", "mean 3.1 ? 0.4"],
  ["sign", "difference -4.2"],
  ["superscript", "an ORR of 29%29"],
  ["superscript", "Public | 20 (19)2 | 8200"],
  ["spacing", "among 28patients"],
])("flags %s in %s", (kind, text) => {
  expect(debris(text).map(hit => hit.kind)).toContain(kind);
});

it("allows comparisons, costs, statistical stars, suspended hyphens and ordinary ranges", () => {
  expect(debris("Pre- and post-treatment (95% CI 4.2–7.1), **p < 0.01, ***p < 0.001. $5 to $10.")).toEqual([]);
});

it("requires source review of new or changed suspect quotations", () => {
  // The article may print this exact text, or a clean matching span may be unavailable.
  // Retire entries when resolved. Never replace an article span by regex or refresh this list wholesale.
  const remaining = new Set<string>(Object.values(reviewed).flat());
  const unexpected = scanQuotes().findings.filter(f => !remaining.delete(fingerprint(f)));
  expect(unexpected.map(f => [f.file, f.path, f.kind, f.match])).toEqual([]);
  expect([...remaining], "Remove obsolete reviewed fingerprints").toEqual([]);
});
