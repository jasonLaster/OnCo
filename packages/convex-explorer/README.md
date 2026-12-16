# OnCo Explorer

A standalone, read-only React + Vite client for the public Convex explorer queries (`packages/convex-mirror/convex/explorer.js`). It has zero `src/data` imports, no static corpus snapshot, no credentials, and no dependency on the Next.js static export.

[Reader's guide](../../docs/EXPLORER-GUIDE.md) · [Queries and limits](../../docs/convex/EXPLORER.md) · [Sync and verification](../../docs/convex/OPERATIONS.md)

## Quick start (Bun)

1. Populate Convex from the repository root (single-process in-memory Bun sync):
   ```bash
   bun run packages/convex-mirror/src/explorer-sync.ts sync
   ```
2. Start the explorer:
   ```bash
   cd packages/convex-explorer
   bun install
   bun run dev
   ```
   Open [http://127.0.0.1:4173/#/](http://127.0.0.1:4173/#/).

The default backend is `http://127.0.0.1:3210`. Set `VITE_CONVEX_URL` before starting Vite or building to point at a hosted Convex Cloud deployment. Never put a secret or admin token in `VITE_CONVEX_URL`.

## Navigating

Press `/` to focus the active search box or jump to the catalog. Every view (entity, catalog filters, slice tab, evidence search, revision inspector) is encoded in the hash URL so links and browser history work directly. Click **Revision History** on any result or graph record to inspect its live head and up to 25 immutable revisions from Convex.

## Query limits & totals

- Overview totals (`totalOpenDefeaters`, per-slice `openDefeaters`, `totalConflicts`, `fullTextPapers`, entity & evidence breakdowns) are exact corpus totals computed during sync.
- Search indexes include entity names, `aka` aliases, PMIDs, DOIs, and `Trial.nct` identifiers (with exact ID/PMID/NCT direct lookups pinned first).
- Per-request display bounds: up to 100 catalog hits, 80 evidence matches, 350 edges per entity, 300 results per PMID, 150 rows per slice kind, and 50 latest immutable editions.

## Verify

```bash
cd packages/convex-explorer
bun run typecheck
bun run test
bun run build
```
