# OnCo architecture

## As built

1. **Convex is the source of truth for content.** The owner decided this on 16 December 2026. Content means
   the catalogue entities (kind `entity`), the full-text result rows (`paper-result`), the argument graph
   (`claim`, `defeater`, `binding`, `cohort`, `decision-model`, `model-input`, `consumer`, `slice` and
   `cohort-protocol`), the ingestion ledger and operations telemetry. Convex checks each body against the
   schemas this repository defines (`EntitySchema`, `PaperResultSchema`, `GRAPH_SCHEMAS`) and records each
   export as an immutable edition (`dataEditions`) with SHA-256 manifest and content hashes.
   The ledger still defaults to the file `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`).
   Its switch is tracked on the same status page.
2. **Git holds the software and one pin.** Code, Zod schemas, tests, the interface, documentation and
   `convex-edition.lock.json`, which names the edition a build reads.
3. **The public site** is a static Next.js export (`next.config.ts`: `output: "export"`). Content pages make
   no database call in the browser. With `ONCO_CONTENT_SOURCE=convex-edition` the build reads the pinned
   edition. Without it the build reads the content modules under `src/data/`, and until the default changes
   that is how the live site is built.
4. **The Explorer** (`packages/convex-explorer/`) is a separate Vite app that reads only the public
   `explorer:*` Convex queries. It ships no corpus.
5. **One page crosses the line:** `/admin/ops/` reads `ops:dashboard` in the browser when
   `NEXT_PUBLIC_OPS_CONVEX_URL` is set, and the committed snapshot `public/ops-dashboard.json` otherwise.
6. **The Convex tooling has one runtime.** The command-line tools in `packages/convex-mirror/src/`
   (`ops.ts`, `mirror.ts`, `evidence-cli.ts`, `shadow-sync.ts`, `explorer-sync.ts`, `edition-cutover.ts`) and
   the Explorer in `packages/convex-explorer/` run on Bun and TypeScript.

**The switchover is not finished.** The content modules under `src/data/` are still in Git. They are removed
after a hosted Convex deployment and its backup have been verified and the edition loader has become the
default. [Cutover status](convex/CUTOVER.md) lists what has landed, with the evidence for each line, and
what still waits.

```text
Git src/data/ --> Git inputs (default) -----------------+
       |                                                |
       +--> Convex edition --> verified files (opt-in) --+--> entity and argument graphs
       |                             ^                              |
       |                   convex-edition.lock.json                 +--> static API files
       |                                                            +--> Next.js export
       +--> Explorer sync --> Convex catalogue and indexes --> explorer:* --> Explorer
       +--> Git mirror --> Convex objects by commit and format

Ingestion ledger --> Convex ingestion events, holds and span checks
Feedback and usage --> Convex ops tables --> ops:dashboard ---+
Git snapshot --------> /ops-dashboard.json ------------------+--> /admin/ops/ in browser
```

### From a record to a page

By default, [the corpus entry point](../src/data/index.ts) supplies `ALL_INPUTS`. With the edition
flag set, [the loader](../src/lib/convex-edition.ts) checks the local files against the
[pin](../convex-edition.lock.json) and supplies the entities, paper results and argument graph inputs.
The loader makes no network request. A missing or invalid cache stops the build.

The [entity schema](../src/lib/schema.ts) re-exports `KINDS`, `KIND_META` and `REL_FIELDS` from
[kinds.ts](../src/lib/kinds.ts). They define the record types, how to name them and which fields
link records. [graph.ts](../src/lib/graph.ts) validates the records, rejects duplicate ids and
dangling references, and builds indexes by id and kind. It derives backlinks from outgoing links.

The [argument graph](REASONING.md) connects reported results to claims and decision options.
A single paper entity can have many result rows. A claim can draw on several results.
These graphs answer different questions, so their counts stay separate.

The [build scripts](../package.json) run `build:api` before `next build`.
[build-api.ts](../scripts/build-api.ts) writes the catalogue, per-record files, schema and metadata
under `public/api/v1/`. Other steps build the reasoning, lineage and [Ask](ASK.md) files.
[Next.js](../next.config.ts) exports the pages and assets to `out/`.
[vercel.json](../vercel.json) sets caching and cross-origin headers for the [static API](ACCESS.md).

[The release script](../scripts/ship.sh) runs checks, pushes the commit, requests a remote build
and verifies the live release. [The classifier](../scripts/change-class.ts) reports product and
data changes for [releases](PRODUCT-APPROVAL.md) and rejects product changes in data-only jobs.
The [edition command](../packages/convex-mirror/src/edition-cutover.ts) and
[Explorer sync](../packages/convex-mirror/src/explorer-sync.ts) run separately from the release.
Publishing an edition in Convex does not change the pin in Git.

### What a browser reads

The [Explorer](../packages/convex-explorer/README.md) reads public queries for the catalogue, links,
search results and revision details. The [Convex guide](convex/README.md) explains which tables
support each use. With either build input, browsers read exported content pages and static API files.

[OpsDashboard](../src/components/OpsDashboard.tsx) passes `NEXT_PUBLIC_OPS_CONVEX_URL` to
[loadOps](../src/lib/ops-dashboard.ts). If configured, the browser tries `ops:dashboard`.
If the setting is absent or the query fails, it reads `public/ops-dashboard.json`.
A live response can also use the dated snapshot for missing effort, trend or evaluation sections.
If both sources fail, the [dashboard](ops/README.md) reports the failure.

## Measured scale

The table compares Git at `bcbf381d0`, measured on Modal on 16 December 2026, with the local
Explorer sync at **`40bd0157e`**, the parent commit. A sync labelled `bcbf381d0` was not measured here.
`git diff --exit-code 40bd0157e bcbf381d0 -- src` found no changes.
The sync code changed, so the Git count below recomputes the figures from the source records.
Every row agreed with the public query. The links in each row give the exact commands.

| Measure | Count | Git commit | Explorer sync (UTC) | Commands |
| --- | ---: | --- | --- | --- |
| **All entities** | 26,266 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `trial` | 6,935 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `paper` | 4,305 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `institution` | 2,186 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `term` | 1,815 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `company` | 1,812 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `drug` | 1,770 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `target` | 1,718 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `person` | 1,684 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `idea` | 1,274 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `technology` | 972 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `cancer` | 476 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `journal` | 261 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `protocol` | 243 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `collection` | 214 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `year` | 180 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `pathway` | 110 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `biomarker` | 104 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `pairing` | 86 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `bottleneck` | 56 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `roadmap` | 45 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| Entity · `section` | 20 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [`npm run validate`](#validate-entities) + [overview](#read-the-sync) |
| **All evidence rows** | 148,843 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `paper-result` | 65,863 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `claim` | 25,580 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `binding` | 25,189 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `defeater` | 24,862 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `cohort` | 6,117 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `model-input` | 919 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `consumer` | 141 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `decision-model` | 77 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `slice` | 72 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Evidence · `cohort-protocol` | 23 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Entity kinds | 21 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Explorer edges | 392,912 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Papers with full-text results | 1,480 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Results with a source conflict | 2,268 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Distinct PMIDs with conflicts | 520 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |
| Open defeaters | 13,321 | `bcbf381d0` | 2026-12-16T18:46:07.328Z | [Git count](#count-the-git-corpus) + [overview](#read-the-sync) |

Add the entity kinds to reproduce the entity total and the evidence kinds to reproduce the evidence
total. The remaining measures describe the same records and should stay out of both sums.

- **Edges** count outgoing links and incoming references after deduplication and the per-entity cap
  in [buildEdgesForEntity](../packages/convex-mirror/src/explorer-sync.ts). A relationship can
  appear from both ends.
- **Full text** counts paper entities with a result whose source location is present and does not
  start with the word “abstract”, ignoring case. This count says nothing about which files are archived.
- **Conflicts** count result rows with a `sourceConflict.note` and the distinct PubMed identifiers
  (PMIDs) for those rows. **Open defeaters** count records with `status` equal to `open`.

### Validate entities

Run `npm run validate` on Modal at the Git commit in the table.
[validate.ts](../scripts/validate.ts) prints the total and the count for each entity kind.

### Read the sync

With `VITE_CONVEX_URL` set to the local query origin, read the complete breakdown from
[explorer:overview](../packages/convex-mirror/convex/explorer.js). Check `commit` and `syncedAt`
before comparing. The [status command](../packages/convex-mirror/src/explorer-sync.ts)
`bun run packages/convex-mirror/src/explorer-sync.ts status` prints selected totals.

```sh
curl -fsS -X POST "$VITE_CONVEX_URL/api/query" -H 'content-type: application/json' \
  -d '{"path":"explorer:overview","args":{},"format":"json"}' \
  | jq '.value.stats | del(.slices)'
```

### Count the Git corpus

<details>
<summary>Reproduce the table on Modal from the repository root, without writing to Convex</summary>

Load the reasoning registry before counting paper results so the contributions from ingestion pools
are present. The command uses the same collection names and edge builder as the sync.

```sh
node --import tsx --input-type=module -e '
import {createRequire} from "node:module"
const require = createRequire(import.meta.url)
const {namedSlices, argumentData, decisionModels} = require("./src/data/reasoning")
const {cohortProtocols} = require("./src/data/reasoning/enrolment-envelopes-pool-closure-2026-12")
const {paperResults} = require("./src/data/paper-results")
const {graph, outgoing} = require("./src/lib/graph")
const {buildEdgesForEntity} = await import("./packages/convex-mirror/src/explorer-sync.ts")
const {COLLECTIONS} = require("./packages/convex-mirror/convex/lib/collections")
const g = graph(), entities = {}, evidence = {}, results = Object.values(paperResults).flat()
let edges = 0, fullTextPapers = 0
for (const e of g.entities) {
  entities[e.kind] = (entities[e.kind] ?? 0) + 1
  const incoming = [...g.incoming(e.id).values()].flat()
  edges += buildEdgesForEntity(e.id, outgoing(e), incoming, id => g.get(id)).capped.length
  if (e.kind === "paper" && paperResults[e.pmid]?.some(r => r.source?.location && !/^abstract\b/i.test(r.source.location))) fullTextPapers++
}
for (const [field,kind] of Object.entries(COLLECTIONS)) evidence[kind] = (field === "decisions" ? decisionModels : argumentData[field]).length
evidence.slice = namedSlices.length
evidence["paper-result"] = results.length
evidence["cohort-protocol"] = cohortProtocols.length
console.log(JSON.stringify({entities, evidence, totalEntities:g.entities.length, kinds:Object.keys(entities).length,
  totalEvidenceRows:Object.values(evidence).reduce((a,b)=>a+b,0), totalEdges:edges, fullTextPapers,
  totalConflicts:results.filter(r=>r.sourceConflict?.note).length,
  conflictPapers:Object.values(paperResults).filter(rows=>rows.some(r=>r.sourceConflict?.note)).length,
  totalOpenDefeaters:argumentData.defeaters.filter(d=>d.status==="open").length}))
'
```

</details>

## Target

The [architecture white paper](IDEAL-ARCHITECTURE-WHITEPAPER.md) describes how a reader could trace
each conclusion to its evidence and see what changes when a source changes.
The [working-backwards announcement](VISION-PRESS-RELEASE.md) describes that intended experience.
The [experiments](convex/README.md#what-the-experiments-established) tested export and recovery.
[Cutover status](convex/CUTOVER.md) tracks the remaining work before the edition becomes the default.
