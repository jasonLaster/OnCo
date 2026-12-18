import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DARK, LIGHT, TEXT_PAIRS, TOKEN_NAMES, contrast, type Palette } from "./design-tokens";

/**
 * /design/ draws the palette from src/lib/design-tokens.ts; the site reads src/app/globals.css. These tests hold the
 * two to the same values, so the design page never shows a colour the site does not use, and hold every text pairing
 * to WCAG AA (4.5:1).
 */
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

/** The declarations of the first block opened by `opener`, as a token map. */
function block(opener: string): Record<string, string> {
  const start = css.indexOf(opener);
  expect(start, opener).toBeGreaterThanOrEqual(0);
  const body = css.slice(start + opener.length, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const sources: Array<[string, string, Palette]> = [
  ["default :root", ":root {", LIGHT],
  ["device dark", "@media (prefers-color-scheme: dark) {\n  :root {", DARK],
  ['data-theme="light"', '[data-theme="light"] {', LIGHT],
  ['data-theme="dark"', '[data-theme="dark"] {', DARK],
];

describe("design tokens match globals.css", () => {
  it.each(sources)("%s", (_name, opener, palette) => {
    const got = block(opener);
    for (const k of TOKEN_NAMES) expect(got[k], `--${k}`).toBe(palette[k]);
  });
});

describe("every text pairing keeps AA contrast", () => {
  for (const [theme, p] of [["light", LIGHT], ["dark", DARK]] as const) {
    for (const { fg, on } of TEXT_PAIRS) {
      for (const bg of on) {
        it(`${theme}: ${fg} on ${bg}`, () => expect(contrast(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5));
      }
    }
  }
});
