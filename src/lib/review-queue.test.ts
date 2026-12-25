import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { graph } from "./graph";
import { reviews } from "@/data/reviews";
import { reviewed } from "@/data/i18n/reviewed";
import { adoptions } from "@/data/adoptions";
import { LANGS } from "./layer";

describe("community side data stays sound", () => {
  const g = graph();
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;

  it("reviews.ts keys and personIds are real entities with dates and COI statements", () => {
    for (const [id, rs] of Object.entries(reviews)) {
      expect(g.get(id), id).toBeDefined();
      for (const r of rs) {
        expect(r.date).toMatch(isoDate);
        expect(r.coi.trim().length, `${id}: coi`).toBeGreaterThan(0);
        if (r.personId) expect(g.get(r.personId)?.kind, `${id}: personId`).toBe("person");
      }
    }
  });

  it("i18n/reviewed.ts keys are real entities in known languages", () => {
    const langs = new Set(LANGS.map((l) => l.code));
    for (const [id, rs] of Object.entries(reviewed)) {
      expect(g.get(id), id).toBeDefined();
      for (const r of rs) { expect(langs.has(r.lang), `${id}: ${r.lang}`).toBe(true); expect(r.lang).not.toBe("en"); expect(r.date).toMatch(isoDate); }
    }
  });

  it("adoptions.ts points at real ideas and carries a source URL", () => {
    for (const a of adoptions) {
      expect(g.get(a.ideaId)?.kind, a.ideaId).toBe("idea");
      expect(a.source).toMatch(/^https?:\/\//);
      expect(a.date).toMatch(isoDate);
    }
  });
});

describe("issue gate: every change link opens a form, never the file editor", () => {
  it("every issue template a reader is sent to exists as a form", () => {
    const dir = join(process.cwd(), ".github", "ISSUE_TEMPLATE");
    const files = new Set(readdirSync(dir));
    for (const t of ["suggest-edit", "fact-correction", "stale-fact", "trial-readout", "regional-approval", "translation-fix", "translation-review", "accessibility", "review", "new-object", "bug"]) expect(files.has(`${t}.yml`), t).toBe(true);
    expect(files.has("config.yml")).toBe(true);
  });

  it("no page or component links to GitHub's file editor", () => {
    const offenders: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) { walk(p); continue; }
        if (!/\.(tsx?|md)$/.test(f) || f.endsWith(".test.ts")) continue;
        const text = readFileSync(p, "utf8");
        if (/github\.com\/[^"'`\s]*\/edit\/main/.test(text) || /\/edit\/main\//.test(text)) offenders.push(p);
      }
    };
    walk(join(process.cwd(), "src", "lib"));
    walk(join(process.cwd(), "packages", "convex-explorer", "src"));
    // Known wiring debt outside this batch's files: source-location.ts still exposes editUrl until the main session removes it.
    const allowed = new Set([join(process.cwd(), "src", "lib", "source-location.ts")]);
    expect(offenders.filter((o) => !allowed.has(o))).toEqual([]);
  });
});
