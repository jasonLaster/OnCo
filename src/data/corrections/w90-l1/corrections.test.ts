/**
 * Offline replay of the Wave 90 L1 audit corrections (pools 676 to 681).
 *
 * Each `<label>.bundle.json` is an `onco-pool-bundle-v1` overlay. Its `<label>.guards.json` names every row the bundle
 * replaces with the SHA-256 of that row's canonical JSON before (`oldSha256`) and after (`newSha256`). Bundles replay in
 * label order. A row must be at its old revision, or already at the new one once a later edition carries the correction.
 * Any other revision means someone changed the row since the audit, and the replay refuses it.
 *
 * Nothing here reads the network or writes the edition cache: the bundles apply in memory over the pinned edition.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canonical } from "../../../../packages/convex-mirror/convex/lib/canonical.js";
import { convexEdition } from "../../../lib/convex-edition";
import { PaperResultSchema } from "../../../lib/paper-result";
import { applyPoolBundles, memberKey, validatePoolBundle, type PoolBundle } from "../../../lib/pool-bundle";

type Guard = { kind: string; key: string; pmid?: string; slice?: string; oldSha256: string; newSha256: string };
type GuardFile = { format: string; label: string; bundle: string; guards: Guard[]; changes: { id: string; severity: string; before: string; after: string; source: string }[] };

const dir = dirname(fileURLToPath(import.meta.url));
const sha = (v: unknown) => createHash("sha256").update(canonical(JSON.parse(JSON.stringify(v)))).digest("hex");
const labels = readdirSync(dir).filter(f => f.endsWith(".guards.json")).map(f => f.replace(/\.guards\.json$/, "")).sort();
const read = <T>(file: string) => JSON.parse(readFileSync(join(dir, file), "utf8")) as T;

type Ed = ReturnType<typeof convexEdition>;
function current(ed: Ed, g: Guard): unknown {
  if (g.kind === "paper-result") return (ed.paperResults[g.pmid!] ?? []).find(r => (r as { id?: string }).id === g.key);
  if (g.kind === "entity") {
    const e = (ed.entities as unknown as { id: string; reportedResults?: unknown }[]).find(x => x.id === g.key);
    if (!e) return undefined;
    const { reportedResults: _attached, ...rest } = e;
    return rest;
  }
  const coll = g.kind + "s";
  const slice = ed.graph.slices.find(([name]) => name === g.slice)?.[1] as Record<string, unknown[]> | undefined;
  return (slice?.[coll] ?? []).find(m => memberKey(coll, m) === g.key);
}

describe("Wave 90 L1 corrections replay offline", () => {
  it("has the corrections this suite expects", () => {
    expect(labels.length).toBeGreaterThan(0);
    expect(labels).toContain("p1");
  });

  it("applies every bundle in order at the expected old revision, adding nothing", () => {
    let ed = convexEdition();
    const seen = new Set<string>();
    for (const label of labels) {
      const gf = read<GuardFile>(`${label}.guards.json`);
      expect(gf.format).toBe("onco-correction-guards-v1");
      const bundle: PoolBundle = validatePoolBundle(read(gf.bundle), gf.bundle);
      expect(gf.guards.length).toBeGreaterThan(0);

      for (const g of gf.guards) {
        const id = g.kind + "\t" + g.key;
        const row = current(ed, g);
        expect(row, `${label}: ${id} must exist in the base`).toBeDefined();
        const now = sha(row);
        expect([g.oldSha256, g.newSha256], `${label}: ${id} is at an unexpected revision`).toContain(now);
        expect(g.oldSha256).not.toBe(g.newSha256);
        seen.add(id);
      }

      const countRows = (e: Ed) => ({
        entities: e.entities.length,
        results: Object.values(e.paperResults).reduce((n, rows) => n + rows.length, 0),
        members: e.graph.slices.reduce((n, [, s]) => n + Object.values(s as Record<string, unknown[]>).reduce((m, a) => m + (Array.isArray(a) ? a.length : 0), 0), 0),
      });
      const before = countRows(ed);
      ed = applyPoolBundles(ed, [bundle]);
      expect(countRows(ed), `${label}: a correction must replace rows, never add them`).toEqual(before);

      for (const g of gf.guards) expect(sha(current(ed, g)), `${label}: ${g.kind} ${g.key} after replay`).toBe(g.newSha256);
      // Replaying twice changes nothing.
      expect(sha(applyPoolBundles(ed, [bundle]).paperResults)).toBe(sha(ed.paperResults));

      for (const rows of Object.values(bundle.paperResults ?? {})) for (const r of rows) {
        const parsed = PaperResultSchema.safeParse(r);
        expect(parsed.success, `${label}: ${(r as { id?: string }).id} fails the result schema`).toBe(true);
      }
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  it("records source, before and after for every change, with no empty correction", () => {
    for (const label of labels) {
      const gf = read<GuardFile>(`${label}.guards.json`);
      expect(gf.changes.length).toBeGreaterThan(0);
      for (const c of gf.changes) {
        expect(c.source.length, c.id).toBeGreaterThan(10);
        expect(c.before, c.id).not.toBe(c.after);
      }
      expect(existsSync(join(dir, gf.bundle))).toBe(true);
    }
  });

  it("logs every guarded row in changes[], so downstream copies are explicit", () => {
    for (const label of labels) {
      const gf = read<GuardFile>(`${label}.guards.json`);
      const logged = new Set(gf.changes.map(c => c.id));
      const missing = gf.guards.filter(g => !logged.has(g.key) && !logged.has(g.key.replace(/-claim$/, ""))).map(g => g.kind + " " + g.key);
      expect(missing, `${label}: guarded rows without a change entry`).toEqual([]);
    }
  });

  it("proves chained final values: every key ends at the new revision of the last bundle that touched it", () => {
    let ed = convexEdition();
    const last = new Map<string, Guard>();
    for (const label of labels) {
      const gf = read<GuardFile>(`${label}.guards.json`);
      ed = applyPoolBundles(ed, [validatePoolBundle(read(gf.bundle), gf.bundle)]);
      for (const g of gf.guards) last.set(g.kind + "\t" + g.key, g);
    }
    expect(last.size).toBeGreaterThan(0);
    for (const [id, g] of last) expect(sha(current(ed, g)), `final value of ${id}`).toBe(g.newSha256);
  });
});
