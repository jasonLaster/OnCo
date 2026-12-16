# OnCo Explorer

A standalone, read-only Vite client for the seven public Convex explorer queries. The app has no corpus snapshot, credentials or dependency on the Next.js site.

From this package directory, run `npm install` and `npm run dev`. Open [the explorer](http://127.0.0.1:4173/#/). The default backend is `http://127.0.0.1:3210`. Set `VITE_CONVEX_URL` to the Convex deployment URL before starting Vite or building for a different deployment. Vite exposes that value to readers. Never put a token in it.

The empty state displays the operator command for the first sync. The browser only subscribes to queries and never runs a sync.

## Navigating

Press `/` to focus the current search or open the catalog. Share the hash URL to preserve the selected entity, catalog filters, evidence search, slice tab or revision inspector. Open a result's revision history to see the current body and up to 25 revision entries.

## Reading the totals

- The overview counts paper results across abstract and full-text sources. The full-text paper count is separate. Conflict counts identify rows with a recorded source disagreement.
- Open defeaters are counted on demand from up to 150 rows per slice. The explorer labels a partial count and shows how many statuses were checked.
- Without search text, the catalog browses one kind at a time. Sorting a keyword search reorders the returned matches. Some NCT IDs appear only in trial payloads and cannot be found by the search index.
- Convex returns at most 100 catalog hits, 80 evidence matches, 350 edges per entity, 300 results per PMID and 12 editions. The trial preview samples four papers, with a PMID selector for more results. Filters on loaded paper rows apply within those limits.

Run `npm run typecheck`, `npm run test` and `npm run build` in this directory. Use `npm run preview` to serve the production build.
