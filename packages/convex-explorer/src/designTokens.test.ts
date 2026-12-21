import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DARK, LIGHT, TEXT_PAIRS, TOKENS, contrast, type Palette } from "./designTokens";

const readRel = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const css = readRel("./style.css");
const editorialCss = readRel("./editorialTokens.css");
const atlasCss = readRel("./evidence/atlas.css");

function block(source: string, opener: string): Record<string, string> {
  const start = source.indexOf(opener);
  expect(start, opener).toBeGreaterThanOrEqual(0);
  const body = source.slice(start + opener.length, source.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? "", (m[2] ?? "").trim()]),
  );
}

describe("design tokens match style.css", () => {
  it.each([[":root {", LIGHT], [':root[data-theme="dark"] {', DARK]] as Array<[string, Palette]>)("%s", (opener, palette) => {
    const got = block(css, opener);
    for (const k of TOKENS) expect(got[k], `--${k}`).toBe(palette[k]);
  });
});

describe("every text pairing keeps AA contrast", () => {
  for (const [theme, p] of [["light", LIGHT], ["dark", DARK]] as const)
    for (const { fg, on } of TEXT_PAIRS)
      for (const bg of on) it(`${theme}: ${fg} on ${bg}`, () => expect(contrast(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5));
});

const EDITORIAL_PAIRS: ReadonlyArray<{ fg: string; on: readonly string[] }> = [
  { fg: "ink", on: ["paper", "surface", "stone", "tint", "rust-bg", "canvas-well", "canvas-card"] },
  { fg: "prose", on: ["paper", "surface", "stone", "purple-surface", "canvas-card"] },
  { fg: "dim", on: ["paper", "surface", "stone", "tint", "canvas-well", "canvas-card"] },
  { fg: "muted", on: ["paper", "surface", "stone", "hair-soft", "rust-bg", "canvas-well"] },
  { fg: "sep", on: ["paper", "surface", "stone"] },
  { fg: "blue", on: ["paper", "surface", "stone", "tint", "tint-hover"] },
  { fg: "blue-hover", on: ["paper", "surface", "stone", "tint", "tint-hover"] },
  { fg: "on-accent", on: ["blue"] },
  { fg: "btn-ink", on: ["btn-bg", "btn-hover"] },
  { fg: "rust", on: ["paper", "surface", "stone", "rust-bg", "rust-hover"] },
  { fg: "ok", on: ["paper", "surface", "ok-bg"] },
  { fg: "bad", on: ["paper", "surface", "bad-bg"] },
  { fg: "purple", on: ["paper", "surface", "purple-bg", "purple-surface"] },
  { fg: "teal", on: ["paper", "surface", "teal-bg"] },
  { fg: "amber-pill", on: ["paper", "surface", "amber-pill-bg"] },
];

describe("editorial tokens keep AA contrast in light and dark themes", () => {
  const light = block(editorialCss, ":root {");
  const dark = block(editorialCss, ':root[data-theme="dark"] {');
  for (const [theme, p] of [["light", light], ["dark", dark]] as const) {
    for (const { fg, on } of EDITORIAL_PAIRS) {
      for (const bg of on) {
        it(`${theme}: --${fg} on --${bg}`, () => {
          expect(p[fg], `${theme} --${fg}`).toMatch(/^#[0-9a-f]{3,6}$/i);
          expect(p[bg], `${theme} --${bg}`).toMatch(/^#[0-9a-f]{3,6}$/i);
          expect(contrast(p[fg]!, p[bg]!)).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }
});

describe("atlas tokens keep AA contrast in light and dark themes", () => {
  const light = block(atlasCss, ".atlas {");
  const dark = block(atlasCss, ':root[data-theme="dark"] .atlas {');
  const pairs: ReadonlyArray<[string, string]> = [
    ["a-ink", "a-white"],
    ["a-ink", "a-bg"],
    ["a-ink", "a-sel"],
    ["a-dim", "a-white"],
    ["a-dim", "a-bg"],
    ["a-blue", "a-white"],
    ["a-blue", "a-bg"],
    ["a-blue", "a-sel"],
    ["a-green", "a-white"],
    ["a-orange", "a-white"],
    ["a-purple", "a-white"],
    ["a-teal", "a-white"],
  ];
  for (const [theme, p] of [["light", light], ["dark", dark]] as const) {
    for (const [fg, bg] of pairs) {
      it(`${theme}: --${fg} on --${bg}`, () => {
        expect(contrast(p[fg]!, p[bg]!)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("editorial stylesheets avoid hardcoded hex colors outside token declarations", () => {
  const themedSheets = [
    "./evidence/style.css",
    "./evidence/decisionReport.css",
    "./review/style.css",
    "./ops/ops.css",
    "./evals.css",
  ];
  it.each(themedSheets)("%s uses semantic variables for colors and surfaces", (rel) => {
    const lines = readRel(rel).split("\n");
    const offenders: string[] = [];
    lines.forEach((line, idx) => {
      const t = line.trim();
      if (/^--[a-z0-9-]+:/.test(t)) return;
      if (/^(?:box-shadow|mask-image|stroke):/.test(t)) return;
      if (/(?:^|\s)(?:color|background|background-color|border-color)\s*:\s*[^;]*#[0-9a-f]{3,8}\b/i.test(t)) {
        if (!/var\([^)]*#[0-9a-f]{3,8}/i.test(t)) {
          offenders.push(`L${idx + 1}: ${t}`);
        }
      }
    });
    expect(offenders).toEqual([]);
  });
});

describe("HTML entrypoints initialize persisted theme before render", () => {
  it.each(["../app.html", "../evals.html", "../ops.html", "../legacy.html"])("%s sets dataset.theme", (rel) => {
    const html = readRel(rel);
    expect(html).toContain('localStorage.getItem("theme")');
    expect(html).toContain("document.documentElement.dataset.theme");
  });
});
