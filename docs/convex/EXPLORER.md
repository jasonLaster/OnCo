# How the Explorer reads Convex

Convex (`expert-gazelle-103`) is the live source of truth for content, by the owner's decision of 16 December 2026.
Phases 1 to 3 of the cutover are complete ([Cutover status](CUTOVER.md)): Git holds the software and two content
pins (`convex-edition.lock.json` and `convex-site.lock.json`). The legacy static Next.js site was removed from
this fork on 24 December 2026 (`onco.cc` remains upstream's), and interactive decision aids (`/decisions`) were
removed on 27 December 2026.

The [Explorer](../../packages/convex-explorer/README.md) (`onco.jlast.io`) is a standalone React and Vite app.
Its client subscribes to public Convex queries, calls two read-only actions (`articles:getArticle` and the eval
trace inspector) and one write-only reader feedback mutation (`explorer:submitFeedback`), and ships no corpus
or credentials.

## Views and query limits

The Explorer serves two route sets: the reader interface in
[evidence/model.ts](../../packages/convex-explorer/src/evidence/model.ts) (`/`, `/claims`, `/graph`,
`/entities`, `/trials`, `/docs`, `/blog`) and the operational/workbench routes in
[router.ts](../../packages/convex-explorer/src/router.ts) (`/catalog`, `/entity/<id>`, `/slices`,
`/conflicts`, `/ingest`, `/ops`, `/admin`, `/evals`, plus `/review/`). Old `/ask` links redirect to
`/#getting-started`, and `/decisions` was removed on 27 December 2026.

The limits come from the [server queries](../../packages/convex-mirror/convex/explorer.js).
Where a query accepts `limit`, the minimum is 1.

| Page and path | Public function | Tables read | Limit per request |
| --- | --- | --- | --- |
| Overview `/` | `explorer:overview` | `explorerStats`, `dataEditions`, `sequences` | Latest stats, promotion and publication pointers, and up to 50 newest editions. |
| Catalog `/catalog` | `explorer:searchEntities` | `explorerEntities` | 100 hits, default 40. Exact matches count towards the limit. |
| Entity `/entity/ID` | `explorer:getEntity` | `explorerEntities`, `explorerEdges`, `heads`, `bodies` | 350 edges. A paper includes up to 120 result heads. A trial checks up to 6 paper edges and previews up to 40 heads for each of the first 4 distinct linked PubMed identifiers (PMIDs). |
| Entity, selected paper | `explorer:getPaperResults` | `heads`, `bodies`, `explorerEntities` | 300 results per PMID, default 150. The query applies the conflict filter after taking the heads. |
| Entity, article pane | `articles:getArticle` (action) | `explorerArticles` through an internal cache | One article by PMID or PMCID. The action requests Europe PMC only, and treats a source URL as an identifier, never as an address to fetch. |
| Claims `/claims` | `explorer:searchClaims` | `explorerClaims` | 80 claims, default 50, with an offset. Filters cover cancer, subtype, setting, stage, drug, target, endpoint, claim kind, slice, conflict and whether a decision model cites the claim. |
| Trials `/trials` | `explorer:getTrialSpec` | `explorerTrialSpecs` | One structured trial eligibility specification by `trialId` or `nctId`. |
| Reader feedback modal | `explorer:submitFeedback` (mutation) | `readerFeedback` | Write-only reader feedback submission with validation and rate limiting. |
| Slices `/slices/ID` | `explorer:getSlice` | `heads`, `bodies` | 150 rows for a selected kind, default 60. Without a kind the query caps decision models at 20 and each other section at 30, or the requested limit if lower. |
| Research `/research` | `researchBoard:current` | `researchReleases` | The one reviewed public release, or nothing. |
| Conflicts `/conflicts` | `explorer:searchEvidence` | `explorerEvidenceIndex`, `bodies` | 80 matches, default 30. Each match uses the body at the indexed revision. |
| Ingest `/ingest` | `ingestQueue:summary`, `ingestQueue:list` | `ingestQueueMeta`, `ingestQueue` | Precomputed counts, and a paged list of queued papers. |
| Editions `/editions` | `explorer:overview` | `explorerStats`, `dataEditions`, `sequences` | Up to 50 latest immutable editions in descending sequence order. |
| Ops & Admin `/ops`, `/ops/compute`, `/ops/tokens`, `/ops/feedback`, `/ops/ingest`, `/ops/schema`, `/ops/quality`, `/ops/coverage`, `/admin/*` | `ops:dashboard`, `ingestQueue:summary`, `ingestQueue:list`, `explorer:overview` | Operations aggregates, ingest queue, corpus stats | Dedicated Admin & Ops pages for Modal compute, token usage, filtered feedback, ingest pipeline, schema inventory, data quality and coverage. |
| Evals `/evals` | `evals:catalog`, `evals:history`, `evals:detail`, `evals:cases`, `evals:checks`, `evals:inputs`, plus eval trace inspector action | The `eval*` tables | Up to 128 suites. Runs, cases and file checks are paged. Two suites that hold out their cases return none. |
| Revision drawer | `explorer:getRevisionHistory` | `heads`, `revisions`, `bodies` | The current head, its body if present and the newest 25 revision summaries for the exact kind and key. |

The core client API in [api.ts](../../packages/convex-explorer/src/api.ts) exposes nine `explorer:*` queries,
one read-only article action (`articles:getArticle`) and one write-only feedback mutation
(`explorer:submitFeedback`), alongside the dedicated `ops:*`, `ingestQueue:*` and `evals:*` functions.
The Evals page can read a second deployment when `VITE_EVAL_CONVEX_URL` is set. Otherwise it uses the
same one.

A head points to the current revision of a record. Loading its body skips retired heads, heads without
a revision and missing bodies. A short page can therefore reflect a limit or a filter. The entity dossier
([EntityDossier.tsx](../../packages/convex-explorer/src/evidence/EntityDossier.tsx)) uses the separate paper
query when a PMID is selected, including when a paper opens. Its text filter searches the loaded rows.

Catalog search puts exact entity IDs first. It also checks up to 3 matches for a PMID of 6 to 9 digits or
an NCT identifier with 6 to 10 digits. It removes repeats before trimming the list. A DOI is searchable
text. When browsing with the full text filter on, the server reads up to twice the requested count before
filtering.

### The query parser (server-side)

[aiSearch.js](../../packages/convex-mirror/convex/aiSearch.js) remains on the Convex deployment for
server-side callers and search-health checks, turning a typed phrase into structured claim filters checked
against the live facet list (with a deterministic fallback when no gateway key is configured). The Explorer
client no longer calls `aiSearch:parseClaimQuery` via `useAction`.

## What the totals count

[Sync](../../packages/convex-mirror/src/explorer-sync.ts) loads the graph, paper results and reasoning
slices in memory from the checkout's modules. The [graph](../../src/lib/graph.ts),
[results](../../src/data/paper-results.ts) and [slice registry](../../src/data/reasoning/index.ts)
can read the pinned edition. Sync imports cohort protocols directly from the checkout and records
Git `HEAD` as the sync commit. That commit identifies the checkout and can differ from the edition's
source commit.

Sync computes the following fields before writing the latest statistics.
The browser reads those totals directly, so selecting a tab or filtering a list leaves them unchanged.

- Each defeater with status `open` adds one to its slice's `openDefeaters` and one to
  `totalOpenDefeaters`. Both are exact across the synced records.
  Older stats can lack these fields. Overview and Slices omit a missing count instead of displaying zero.
- `totalConflicts` counts result rows with a `sourceConflict.note`. `conflictPapers` counts their
  distinct PMIDs. The [formatter](../../packages/convex-explorer/src/format.ts)
  keeps the other passage separate from the estimate.
- `fullTextPapers` counts paper entities with a PMID that has a result with a nonempty source location
  that does not begin with the word “abstract”, ignoring case. This measures result coverage. It says
  nothing about access to the paper.
- `edgeCount` on an entity counts its distinct connections before the cap of 350 edges. `totalEdges`
  sums the capped lists. `totalEdgesLoaded` counts the edges returned for the entity.

[System architecture](../ARCHITECTURE.md#measured-scale) gives these totals for the hosted deployment
beside the same counts from Git.

## How the read model changes

The [Explorer tables](../../packages/convex-mirror/convex/explorerSchema.js) hold a catalogue, connections,
an evidence search index, a claims index, cached articles and statistics. The catalogue omits embedded
`reportedResults`. Search text includes names, aliases, PMIDs, DOIs and trial NCT identifiers. The
evidence index covers paper results, slices, decision models, claims, defeaters and cohorts. For
bindings, model inputs and consumers, open the slice. The claims index holds one row per claim with its
facets, its open defeaters, its premises and the decision models that cite it.

The [authenticated sync](OPERATIONS.md) compares saved hashes and revisions through `/mirror`.
The internal `entityHashes` query defaults to 1,000 rows per page and caps at 2,000.
`evidenceIndexRevs` defaults to 2,000 and caps at 3,000. `claimHashes` pages the claims index the same
way. These page sizes apply to sync alone.

The internal mutations `upsertEntities` and `pruneEntities` update the catalogue and remove stale records.
`replaceEntityEdges` replaces each supplied list of connections. `upsertEvidenceIndex` and
`pruneEvidenceIndex` maintain search entries. `upsertClaims` and `pruneClaims` maintain the claims
index. `setStats` writes the latest totals last. These are separate
writes. During a sync the current heads, indexed revisions and statistics can differ. Compare the catalogue's
`editionSeq` with `tip.published`. Editions lists recorded exports and marks the published one.
Opening that view leaves queries on current data.

## Links and isolation

The [router](../../packages/convex-explorer/src/router.ts) reads the path, decodes an ID for Entity,
Slices, Evals or Research and sends an unknown page to Overview. For example,
`/catalog?kind=paper&full=1` records a filter. `kind` selects the slice tab. The pair `inspect` and
`key` opens the revision drawer. An address in the older form `#/catalog` is rewritten to the path
form on load. Ordinary links push a history entry. Filter edits replace the current entry, so Back
need not retrace each keystroke. The paper selector and filters within an entity stay in component state.

[The isolation test](../../packages/convex-explorer/src/isolation.test.ts) checks the client source directly.

- The [API references](../../packages/convex-explorer/src/api.ts) must be exactly the nine `explorer:*`
  queries above plus `getArticle` (`articles:getArticle`) and `submitFeedback` (`explorer:submitFeedback`).
- Each operational view may subscribe only to its own named functions (`ops:dashboard`, `evals:*`,
  `ingestQueue:*`).
- `useAction` is allowed only in the article pane (`evidence/ArticleView.tsx`, for `api.getArticle`) and
  the eval trace views (`evidence/EvalTraceDock.tsx`, `EvalRunPage.tsx`, `review/main.tsx`, for
  `evalInspectRunResultsRef`).
- It walks `src/` recursively. Files must be TypeScript, TSX or CSS. CSS cannot use `@import` or `url()`.
  Imports, re-exports, `import()` and `require()` need literal paths. Relative paths must stay inside
  this source directory (with one explicit exception: `evidence/docsSkill.tsx` imports `../../public/skill.md?raw`).
  Other imports must be on the test's allowlist. It rejects `src/data`, `src/lib/graph` and JSON imports.

There is no static data fallback. If the connection drops, the client warns that displayed data may be
stale and retries. A connection with no stats yet shows “Waiting for the first sync”.
