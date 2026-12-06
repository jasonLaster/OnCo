import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import RootLayout from "@/app/layout";
import EngineFormat from "@/app/pipeline/engine/[format]/page";
import { EngineStopped } from "@/components/EngineStopped";
import { engine, formatIndex } from "@/lib/modular";
import { engineStoppedTableId, FORMATS } from "@/lib/modular-formats";
import { pageRows, TABLE_PAGE, tableFile } from "@/lib/static-tables";
import { allTables, pagedTables } from "@/lib/tables";
import { engineStoppedRows, STOPPED_QUOTE_MAX, type StoppedRow } from "./engine";

/**
 * "Stopped, and why" on an engine format page (/pipeline/engine/<format>/) is a list that grows with the corpus: one
 * card for every stopped study, withdrawn approval and negative result of every medicine in the format. Unpaged, the
 * small-molecule page carried 164 of them on 30 November 2026 and went over its markup budget. The page now carries
 * the first TABLE_PAGE and every reason lives in a row file, so the section costs the same however many are recorded.
 * These tests keep every reason reachable (the file holds them all, in the page's order) and linkable (each has its
 * own anchor), and hold the section to a size that does not depend on the corpus.
 */
vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "font-geist-sans" }), Geist_Mono: () => ({ variable: "font-geist-mono" }) }));
const router: AppRouterInstance = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), bfcacheId: "static" };
const render = (el: ReactElement) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, createElement(RootLayout, null, el)));
const KB = 1024;
/** The whole section with a full first page: 30 cards at about 900 bytes each, the heading and the foot. Not a function of the corpus. */
const SECTION_BUDGET = 48 * KB;
/** From the section's opening tag to the next section's. */
const section = (html: string) => { const at = html.indexOf('<section id="stopped"'); return html.slice(at, html.indexOf("<section", at + 1)); };
const anchors = (html: string) => [...html.matchAll(/<li id="(stopped-[^"]+)"/g)].map((m) => m[1]);

describe("engine: the Stopped, and why list is paged", () => {
  it("gives every recorded reason one row with its own anchor, in the page's order", () => {
    let over = 0;
    for (const f of engine().formats) {
      const rows = engineStoppedRows(f);
      expect(rows.length, f.format.id).toBe(f.stopped.length);
      expect(new Set(rows.map((r) => r.id)).size, f.format.id).toBe(rows.length);
      rows.forEach((r, i) => {
        const s = f.stopped[i];
        expect(r.id, f.format.id).toMatch(/^stopped-[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(r.id.startsWith(`stopped-${s.drugId}-${s.record}`), r.id).toBe(true);
        expect(r.drug).toBe(s.drugName);
        expect(r.drugHref).toBe(s.drugRoute);
        expect(r.state).toBe(s.drugState);
        expect(r.label).toBe(s.label);
        expect(r.href).toBe(s.href);
        expect(!!r.ext).toBe(/^https?:/.test(s.href));
        // The reason is the record's own words, cut only at the card's length.
        expect(r.quote.length).toBeLessThanOrEqual(STOPPED_QUOTE_MAX);
        expect(s.quote.startsWith(r.quote.replace(/…$/, ""))).toBe(true);
        if (s.quote.length <= STOPPED_QUOTE_MAX) expect(r.quote).toBe(s.quote);
      });
      if (rows.length > TABLE_PAGE) over++;
    }
    // The case this exists for: at least one format has more reasons than a page.
    expect(over).toBeGreaterThan(0);
  });

  it("registers a row file for every format whose list is longer than a page, holding every reason", () => {
    const all = new Map(allTables().map((t) => [t.id, t]));
    const paged = new Set(pagedTables().map((t) => t.id));
    for (const f of engine().formats) {
      const id = engineStoppedTableId(f.format.id);
      const rows = engineStoppedRows(f);
      expect(all.get(id)?.rows, id).toEqual(rows);
      expect(paged.has(id), id).toBe(rows.length > TABLE_PAGE);
      const page = pageRows(id, rows);
      expect(page.rows).toEqual(rows.slice(0, TABLE_PAGE));
      expect(page.more).toEqual(rows.length > TABLE_PAGE ? { total: rows.length, src: tableFile(id) } : undefined);
    }
  });

  it("renders one page of reasons on every format page, with the way to the rest, inside a fixed budget", { timeout: 300_000 }, async () => {
    for (const def of FORMATS) {
      const f = formatIndex(def.id)!;
      const rows = engineStoppedRows(f);
      const html = section(render(await EngineFormat({ params: Promise.resolve({ format: def.id }) })));
      // The heading still states the whole count.
      expect(html, def.id).toContain(`${f.stopped.length.toLocaleString("en-GB")} recorded reason${f.stopped.length === 1 ? "" : "s"}`);
      expect(anchors(html), def.id).toEqual(rows.slice(0, TABLE_PAGE).map((r) => r.id));
      if (rows.length > TABLE_PAGE) {
        expect(html, def.id).toContain("data-more");
        expect(html, def.id).toContain(`Show ${Math.min(TABLE_PAGE, rows.length - TABLE_PAGE)} more`);
        expect(html, def.id).toContain(`href="${tableFile(engineStoppedTableId(def.id))}"`);
        expect(html, def.id).toContain(`All ${rows.length.toLocaleString("en-GB")} recorded reasons as JSON`);
      } else {
        expect(html, def.id).not.toContain("data-more");
        if (!rows.length) expect(html, def.id).toContain("No stopped study, withdrawn approval or negative result is recorded");
      }
      expect(Buffer.byteLength(html, "utf8"), `engine ${def.id} stopped section`).toBeLessThan(SECTION_BUDGET);
    }
  });

  it("costs the same markup for 31 reasons as for 3,000", () => {
    const row = (i: number): StoppedRow => ({ id: `stopped-drug-${i}-trial-${i}`, drug: `Medicine ${i}`, drugHref: `/drugs/drug-${i}/`, state: i % 2 ? "stopped" : "development", quote: "Stopped for slow accrual.", label: `Trial ${i}: phase 2, terminated or withdrawn`, href: `/trials/trial-${i}/`, note: "trial record" });
    const list = (n: number) => Array.from({ length: n }, (_, i) => row(i));
    const markup = (n: number) => { const p = pageRows("engine-stopped-test", list(n)); return render(createElement(EngineStopped, { rows: p.rows, more: p.more })); };
    const few = markup(TABLE_PAGE + 1), many = markup(3000);
    expect(anchors(few)).toHaveLength(TABLE_PAGE);
    expect(anchors(many)).toHaveLength(TABLE_PAGE);
    // The two differ only in the counts they print ("Show 1 more" against "Show 30 more", "All 31" against "All 3,000").
    expect(Math.abs(Buffer.byteLength(many, "utf8") - Buffer.byteLength(few, "utf8"))).toBeLessThan(64);
    // A list that fits in one page is rendered whole, with nothing to fetch.
    const whole = render(createElement(EngineStopped, { rows: list(TABLE_PAGE) }));
    expect(anchors(whole)).toHaveLength(TABLE_PAGE);
    expect(whole).not.toContain("data-more");
    expect(whole).not.toContain("as JSON");
    // An outside source opens as an ordinary link; a record of ours as a route.
    const ext = render(createElement(EngineStopped, { rows: [{ ...row(1), href: "https://clinicaltrials.gov/study/NCT00000001", ext: true }] }));
    expect(ext).toContain('href="https://clinicaltrials.gov/study/NCT00000001" rel="noopener"');
  });
});
