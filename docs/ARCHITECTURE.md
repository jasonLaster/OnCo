# OnCo architecture

## As built

1. **The public site** is a static Next.js export (`next.config.ts`: `output: "export"`) built from `src/data`
   in Git. Content pages read no database.
2. **The Explorer** (`packages/convex-explorer/`) is a separate Vite app that reads only public Convex queries.
3. **Git is authoritative.** Convex holds a shadow edition of the evidence graph, the Explorer's read model, the
   ingestion ledger mirror and ops telemetry.
4. **One page crosses the line:** `/admin/ops/` reads a public aggregate query in the browser when configured,
   and a committed snapshot otherwise.

```text
Git
  src/data  +--> entity and argument graphs --> Next.js export --> content pages
            |                               +-> API files under /api/v1/
            |
            |    Convex
            +--> evidence revisions and editions --+
            +--> Explorer catalogue and indexes ---+--> public queries --> Explorer
            +--> object mirror (commit and format)
  ledger ------> ingestion events, holds and span checks

Feedback and usage --> Convex ops tables --> ops:dashboard ---+
Git snapshot --------> /ops-dashboard.json ------------------+--> /admin/ops/ in browser
```

### From a record to a page

[The corpus entry point](../src/data/index.ts) assembles `ALL_INPUTS`. The
[entity schema](../src/lib/schema.ts) re-exports `KINDS`, `KIND_META` and `REL_FIELDS` from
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
and verifies the live release. [The classifier](../scripts/change-class.ts) separates data changes
from product changes that [require owner approval](PRODUCT-APPROVAL.md). A Convex sync runs separately.

### What a browser reads

The [Explorer](../packages/convex-explorer/README.md) reads public queries for the catalogue, links,
search results and revision details. The [Convex guide](convex/README.md) explains which tables
support each use. No loader builds the public site from an evidence edition.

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
The [shadow experiments](convex/README.md#what-the-experiments-established) tested export and recovery.
A cutover remains undecided.
