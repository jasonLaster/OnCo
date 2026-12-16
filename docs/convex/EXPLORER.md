# How the Explorer reads Convex

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](CUTOVER.md) lists what has landed and what still waits.

The [Explorer](../../packages/convex-explorer/README.md) is a separate Vite app. Its React client subscribes
to public Convex queries. It ships no corpus, static snapshot or credentials. The public site serves its
content pages as a static Next.js export.

## Views and query limits

[DataView](../../packages/convex-explorer/src/main.tsx#L84) subscribes to `explorer:overview` on every route.
It shares the result with the views below. Overview and Editions use that result directly. The table lists
the extra queries for the other views. The revision drawer can open on any route.

The limits come from the [server queries](../../packages/convex-mirror/convex/explorer.js#L164).
Where a query accepts `limit`, the minimum is 1. The client requests the maximum for each list.

| View and hash | Public query | Tables read | Limit per request |
| --- | --- | --- | --- |
| Overview `#/` | [explorer:overview](../../packages/convex-mirror/convex/explorer.js#L104) | `explorerStats`, `dataEditions`, `sequences` | Latest stats, promotion and publication pointers, and up to 50 newest editions. [Recent editions](../../packages/convex-explorer/src/Overview.tsx#L197) shows 3. |
| Catalog `#/catalog` | [explorer:searchEntities](../../packages/convex-mirror/convex/explorer.js#L155) | `explorerEntities` | 100 hits, default 40. Exact matches count towards the limit. |
| Entity `#/entity/ID` | [explorer:getEntity](../../packages/convex-mirror/convex/explorer.js#L229) | `explorerEntities`, `explorerEdges`, `heads`, `bodies` | 350 edges. A paper includes up to 120 result heads. A trial checks up to 6 paper edges and previews up to 40 heads for each of the first 4 distinct linked PubMed identifiers (PMIDs). |
| Entity, selected paper | [explorer:getPaperResults](../../packages/convex-mirror/convex/explorer.js#L292) | `heads`, `bodies`, `explorerEntities` | 300 results per PMID, default 150. The query applies the conflict filter after taking the heads. |
| Slices `#/slices/ID` | [explorer:getSlice](../../packages/convex-mirror/convex/explorer.js#L389) | `heads`, `bodies` | 150 rows for a selected kind, default 60. Without a kind the query caps decision models at 20 and each other section at 30, or the requested limit if lower. |
| Conflicts `#/conflicts` | [explorer:searchEvidence](../../packages/convex-mirror/convex/explorer.js#L317) | `explorerEvidenceIndex`, `bodies` | 80 matches, default 30. Each match uses the body at the indexed revision. |
| Editions `#/editions` | [explorer:overview](../../packages/convex-mirror/convex/explorer.js#L108) | `explorerStats`, `dataEditions`, `sequences` | Shows up to 50 latest immutable editions in descending sequence order. |
| Revision drawer | [explorer:getRevisionHistory](../../packages/convex-mirror/convex/explorer.js#L413) | `heads`, `revisions`, `bodies` | The current head, its body if present and the newest 25 revision summaries for the exact kind and key. |

A head points to the current revision of a record. [Loading its body](../../packages/convex-mirror/convex/explorer.js#L77)
skips retired heads, heads without a revision and missing bodies. A short page can therefore reflect a
limit or a filter. The [Entity view](../../packages/convex-explorer/src/Entity.tsx#L15) uses the separate
paper query when a PMID is selected, including when a paper opens. Its text filter searches the loaded rows.

Catalog search puts exact entity IDs first. It also checks up to 3 matches for a PMID of 6 to 9 digits or
an NCT identifier with 6 to 10 digits. It removes repeats before trimming the list. A DOI is searchable
text. When browsing with the full text filter on, the server reads up to twice the requested count before
filtering. [Catalog](../../packages/convex-explorer/src/Catalog.tsx#L66) checks the filter again and can
sort the returned matches. [Conflicts](../../packages/convex-explorer/src/Evidence.tsx#L123) starts with
conflicts only. With that filter off and no text or kind, it browses paper results.

## What the totals count

[Sync](../../packages/convex-mirror/src/explorer-sync.ts#L230) loads the graph, paper results and reasoning
slices in memory from the checkout's modules. The [graph](../../src/lib/graph.ts#L170),
[results](../../src/data/paper-results.ts#L615) and [slice registry](../../src/data/reasoning/index.ts#L459)
can read the pinned edition. Sync imports [cohort protocols](../../packages/convex-mirror/src/explorer-sync.ts#L239)
directly from the checkout and records
[Git `HEAD`](../../packages/convex-mirror/src/explorer-sync.ts#L240) as the sync commit. That commit
identifies the checkout and can differ from the edition's source commit.

Sync computes the following fields before writing [the latest statistics](../../packages/convex-mirror/src/explorer-sync.ts#L525).
The browser reads those totals directly, so selecting a tab or filtering a list leaves them unchanged.

- Each [defeater with status `open`](../../packages/convex-mirror/src/explorer-sync.ts#L434) adds one to
  its slice's `openDefeaters` and one to `totalOpenDefeaters`. Both are exact across the synced records.
  Older stats can lack these fields. Overview and Slices omit a missing count instead of displaying zero.
- [`totalConflicts`](../../packages/convex-mirror/src/explorer-sync.ts#L356) counts result rows with a
  `sourceConflict.note`. `conflictPapers` counts their distinct PMIDs. The [formatter](../../packages/convex-explorer/src/format.ts#L95)
  keeps the other passage separate from the estimate.
- [`fullTextPapers`](../../packages/convex-mirror/src/explorer-sync.ts#L296) counts paper entities with a
  PMID that has a result with a [nonempty source location](../../packages/convex-mirror/src/explorer-sync.ts#L259)
  that does not begin with the word “abstract”, ignoring case. This measures result coverage. It says nothing about access to the paper.
- [`edgeCount`](../../packages/convex-mirror/src/explorer-sync.ts#L316) on an entity counts its distinct
  connections before the cap of 350 edges. `totalEdges` sums the capped lists. `totalEdgesLoaded` counts the
  edges returned for the entity.

## How the read model changes

The [Explorer tables](../../packages/convex-mirror/convex/explorerSchema.js) hold a catalogue, connections,
an evidence search index and statistics. The catalogue omits embedded `reportedResults`. Search text includes
names, aliases, PMIDs, DOIs and trial NCT identifiers. The evidence index covers paper results, slices,
decision models, claims, defeaters and cohorts. For bindings, model inputs and consumers, open the slice.

The [authenticated sync](OPERATIONS.md) compares saved hashes and revisions through `/mirror`.
The internal [entityHashes](../../packages/convex-mirror/convex/explorer.js#L458) query defaults to 1,000
rows per page and caps at 2,000. [evidenceIndexRevs](../../packages/convex-mirror/convex/explorer.js#L539)
defaults to 2,000 and caps at 3,000. These page sizes apply to sync alone.

The internal mutations `upsertEntities` and `pruneEntities` update the catalogue and remove stale records.
`replaceEntityEdges` replaces each supplied list of connections. `upsertEvidenceIndex` and
`pruneEvidenceIndex` maintain search entries. `setStats` writes the latest totals last. These are separate
writes. During a sync the current heads, indexed revisions and statistics can differ. Compare the catalogue's
`editionSeq` with `tip.published`. Editions lists recorded exports and marks the published one.
Opening that view leaves queries on current data.

## Links and isolation

The [router](../../packages/convex-explorer/src/router.ts) reads the hash, decodes an ID for Entity or
Slices and sends an unknown page to Overview. For example, `#/catalog?kind=paper&full=1` records a filter.
`kind` selects the slice tab. The pair `inspect` and `key` opens the revision drawer. Ordinary links change
the hash. Filter edits replace the current history entry and dispatch `hashchange`, so Back need not retrace
each keystroke. The paper selector and filters within an entity stay in component state.

[The isolation test](../../packages/convex-explorer/src/isolation.test.ts) checks the client source directly.

- The [API references](../../packages/convex-explorer/src/api.ts#L124) must have exactly the seven expected
  names. Each resolves to `explorer:` followed by its name. The set of `useQuery(api.name, ...)`
  subscriptions must match that same set.
- It walks `src/` recursively. Files must be TypeScript, TSX or CSS. CSS cannot use `@import` or `url()`.
  Imports, re-exports, `import()` and `require()` need literal paths. Relative paths must stay inside
  this source directory. Other imports must be on the test's allowlist. It rejects `src/data`,
  `src/lib/graph` and JSON imports.
- Outside tests it rejects calls named `fetch`, `query`, `action`, `mutation`, `useMutation`, `useAction`,
  `glob` or `readFileSync`, including methods with those names.

There is no static data fallback. If the connection drops, the client warns that displayed data may be
stale and retries. A connection with no stats yet shows “Waiting for the first sync”.
