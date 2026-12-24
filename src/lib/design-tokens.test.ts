import { describe, expect, it } from "vitest";
import { DARK, LIGHT, TEXT_PAIRS, TOKEN_NAMES, contrast } from "./design-tokens";

/**
 * Palette tokens in src/lib/design-tokens.ts must stay complete and hold every text pairing to WCAG AA (4.5:1).
 */
describe("design tokens stay complete", () => {
  it.each([["light", LIGHT], ["dark", DARK]] as const)("%s defines every token", (_name, palette) => {
    for (const k of TOKEN_NAMES) expect(palette[k], `--${k}`).toBeTruthy();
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
