import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DARK, LIGHT, TEXT_PAIRS, TOKENS, contrast, type Palette } from "./designTokens";

const css = readFileSync(fileURLToPath(new URL("./style.css", import.meta.url)), "utf8");

function block(opener: string): Record<string, string> {
  const start = css.indexOf(opener);
  expect(start, opener).toBeGreaterThanOrEqual(0);
  const body = css.slice(start + opener.length, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? "", (m[2] ?? "").trim()]));
}

describe("design tokens match style.css", () => {
  it.each([[":root {", LIGHT], [':root[data-theme="dark"] {', DARK]] as Array<[string, Palette]>)("%s", (opener, palette) => {
    const got = block(opener);
    for (const k of TOKENS) expect(got[k], `--${k}`).toBe(palette[k]);
  });
});

describe("every text pairing keeps AA contrast", () => {
  for (const [theme, p] of [["light", LIGHT], ["dark", DARK]] as const)
    for (const { fg, on } of TEXT_PAIRS)
      for (const bg of on) it(`${theme}: ${fg} on ${bg}`, () => expect(contrast(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5));
});
