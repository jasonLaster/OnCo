# OnCo Explorer

A standalone, read-only React + Vite client for the public Convex explorer queries (`packages/convex-mirror/convex/explorer.js`). It has zero `src/data` imports, no static corpus snapshot, no credentials, and no dependency on the Next.js static export.

[Reader's guide](../../docs/EXPLORER-GUIDE.md) · [Queries and limits](../../docs/convex/EXPLORER.md) · [Sync and verification](../../docs/convex/OPERATIONS.md)

## Quick start (Bun)

1. Choose the [public query endpoint](../../docs/convex/OPERATIONS.md#choose-the-endpoint).
   The default is `http://127.0.0.1:3210`. To use another deployment, set `VITE_CONVEX_URL` to
   its public client origin before starting Vite or building. Keep credentials out of this value.
2. If the deployment already has Explorer data, skip to step 3. Otherwise, set up the published edition with the
   [edition bootstrap](../../docs/convex/OPERATIONS.md#build-from-an-edition), then check the
   [sync settings and destination](../../docs/convex/OPERATIONS.md#sync-the-explorer).
   The following command runs from the repository root, on Node through tsx and never Bun
   ([why](../../docs/convex/OPERATIONS.md#runtime-for-revision-writers)). The default sync needs the matching published
   edition and writes derived tables only. **Write operation, not run here.**
   ```bash
   npx tsx packages/convex-mirror/src/explorer-sync.ts sync
   ```
3. From the repository root, start the client.
   ```bash
   cd packages/convex-explorer
   bun install
   bun run dev
   ```
   Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/).

## Navigating

Open **Research** at [`/research`](http://127.0.0.1:4173/research) for the current themes.
Compare dated results, open numbered sources, challenge a premise or remove a study and
its follow-ups. [Questions](http://127.0.0.1:4173/research?view=questions) replays individual
bets and hypotheses. [Forecasts](http://127.0.0.1:4173/research?view=forecasts) contains OnCo’s
own estimates. [Authors](http://127.0.0.1:4173/research?view=authors) separates the history
of each argument from the scores of eligible forecasts. The board subscribes only to
`researchBoard:current` on `VITE_CONVEX_URL`. See [research publication](../../docs/convex/RESEARCH.md)
for the public fields and private journal boundary.

Open **Evals** at [`/evals`](http://127.0.0.1:4173/evals) to inspect suites, run history, input versions,
case comparisons and test outcomes. This view can read a separate deployment via `VITE_EVAL_CONVEX_URL`
(public client origin, defaulting to `VITE_CONVEX_URL`). It does not require a catalogue sync. See the
[evaluation archive guide](../../docs/evals/ARCHIVE.md) for setup and data visibility.

Press `/` to focus the search box or jump to Catalog. The URL preserves the view, catalogue filters,
slice tab, evidence search and revision inspector. Paper selection and filters within an entity stay in
the current view. Click **Revision History** to inspect the current head and up to 25 revisions.

## Query limits & totals

- Overview totals (`totalOpenDefeaters`, per-slice `openDefeaters`, `totalConflicts`, `fullTextPapers`, entity & evidence breakdowns) describe the corpus at the last sync, before display limits or filters.
- Search indexes include entity names, `aka` aliases, PMIDs, DOIs, and `Trial.nct` identifiers (with exact ID/PMID/NCT direct lookups pinned first).
- Per-request display bounds: up to 100 catalog hits, 80 evidence matches, 350 edges per entity, 300 results per PMID, 150 rows per slice kind, and 50 latest immutable editions.

## Verify

From the repository root, run the package checks. The typecheck, tests and build passed on a temporary copy of the package at `8b7cedb4f`.

```bash
cd packages/convex-explorer
bun run typecheck
bun run test
bun run build
```
