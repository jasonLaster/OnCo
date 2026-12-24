import { describe, expect, it } from "vitest";
import { engine } from "@/lib/modular";
import { engineStoppedTableId } from "@/lib/modular-formats";
import { pageRows, TABLE_PAGE, tableFile } from "@/lib/static-tables";
import { allTables, pagedTables } from "@/lib/tables";
import { engineStoppedRows, STOPPED_QUOTE_MAX } from "./engine";

/**
 * "Stopped, and why" on an engine format page (/pipeline/engine/<format>/) is a list that grows with the corpus: one
 * card for every stopped study, withdrawn approval and negative result of every medicine in the format. Unpaged, the
 * small-molecule page carried 164 of them on 30 November 2026 and went over its markup budget. The page now carries
 * the first TABLE_PAGE and every reason lives in a row file, so the section costs the same however many are recorded.
 * These tests keep every reason reachable (the file holds them all, in the page's order) and linkable (each has its
 * own anchor), and hold the section to a size that does not depend on the corpus.
 */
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
});
