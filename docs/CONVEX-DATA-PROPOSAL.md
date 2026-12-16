# Moving OnCo's data off git and onto Convex

> Historical record, 13 December 2026. Current reference: [Convex in OnCo](convex/README.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](convex/CUTOVER.md).

*Draft for review, 13 December 2026. No data has moved.* The original measurements below describe
`745cf2668` on the working branch. The [cutover tests](ingestion/CONVEX-CUTOVER-TESTS.md) use a later inventory
at `b604b8821` and take precedence for pilot sizing. Complete local verification now covers **371 archive
entries and 1,624 files**. Of 890 MB, 584 MB are outside Git. The other 306 MB are committed locally.
The archive still needs an independent backup.

## The decision in brief

**Start with a reversible pilot.** Store approved source bytes in Convex File Storage and the ingestion ledger
and extracted results in the Convex database. Keep code, schemas, tests, documents and product decisions in Git.
Defer the 26,266 entity records to a separate decision in Phase 4.

A Git lockfile pins an immutable, hash-identified edition. Builds, tests, agents and readers consume that
snapshot. Only the ingestion, custody and release services interact with live state. This preserves offline builds,
lets reviewers inspect a data diff and lets the site roll back by changing the pin. Require audited source
references, explicit gaps and a public change log before replacing the current review process.

A Professional subscription for one or two developers would start at $25 to $50 per month in the US.
Repeated full reads can cost more than the seats. Measure the [I/O scenarios](ingestion/CONVEX-CUTOVER-TESTS.md)
with a cached edition before committing to a plan. The pilot must also prove that the current graph can be
reproduced from stored results and that backup recovery preserves withdrawals.

**Decisions before live use** include who owns the project, where each class of source may be stored and
how the public can review changes. The [decision list](#open-questions-for-the-owner) covers the remaining choices.

## Original measurements at `745cf2668`

| What | Measure | Where |
| --- | --- | --- |
| Repository | 5,031 commits since 4 September 2026; 22,933 tracked files, 742 MB; packs 615 MiB | whole repo |
| Churn | 1,511 commits in the last 7 days, 335 of them merges, 1,068 touching `src/data` | `git rev-list` |
| Entity corpus | 26,266 records in 21 kinds; 158.6 MB as JSON; median 2.6 KB, 99th centile 65 KB, largest 1.23 MB | `graph()` |
| Data files | 2,787 TypeScript files (131 MB) and 571 JSON files (103 MB), tests and result files included | `src/data` |
| Paper results | 59,358 rows across 2,061 PubMed ids after assembly, 56,423 from full text; 68.4 MB; median row 1.1 KB, largest 45 KB | `paperResults` |
| Result files | 456 `*paper-results*.json` files, 84 MB, 59,426 raw rows; 9,690 rows with no id; 57 ids that occur more than once | `src/data` |
| Argument graph | 25,096 claims, 24,735 bindings, 24,378 defeaters, 5,966 cohorts, 919 inputs, 141 consumers, 77 decision models; 36 MB | `argumentData` |
| Pool modules | 356 pool files, 190 written with `definePool`, 184 in the registry, 75 that override `rules` with functions | `src/data/reasoning` |
| Paper archive, listed | 359 versions of 358 papers; 1,560 files; 834 MB; largest file 29.4 MB; 6 files over 20 MiB | `research/paper-archive/manifest.json` |
| Paper archive, in git | 533 files, 264 MB (135 versions) | `research/paper-archive/files` |
| Paper archive, not in git | 1,027 files, 570 MB, marked `tracked: false` | one local cache, in one worktree |
| Archive licences | 138 CC BY, 1 CC0, 58 CC BY-NC-ND, 26 CC BY-NC, 133 marked `TDM`, 3 unrecorded | manifest |
| Ledger | 840 events, 370 KB: 204 runs, 192 merges, 189 assignments, 128 trajectories, 112 brief replays, 8 dispositions, 7 improvements | `docs/ingestion/ledger.jsonl` |
| Verified quotations | 28,573 of 28,573 integrated full-text quotations matched in the independent replay, 7,023 of them in supplements | `docs/ingestion/TRACE-AUDIT.md` |
| Tests and gates | 639 test files; CI notes a full export at 17 min 43 s and tests over 11 minutes | `.github/workflows/ci.yml` |
| Load cost | Graph, results and argument data evaluate in 23 s at 1.58 GB resident on a loaded laptop | measured, see appendix |

`AGENTS.md` says "about 19,000 records" and "113 test files". Both are stale: the counts above are from the code.

## Why git is the wrong store for this

**1. The bytes we read are not in custody.** The manifest lists 834 MB of source files and git holds 264 MB of
them. The archive README says the rest "stay in the checkout" and adds: "Back it up before deleting the worktree."
On the machine this was measured on, git lists 24 worktrees of this repository and exactly one of them has that
cache: an agent worktree, of the kind that routine cleanup removes. All 1,027 untracked files are there with the
sizes the manifest records, and nowhere else. A second cache of fetched XML and supplements (546 MB) and the
Modal traces and span receipts (948 MB, 1,979 runs) sit in one home directory. The trace audit can only be re-run
"from a checkout with the original local evidence". A quotation that 28,573 checks say matches its source is
only as durable as that laptop.

**2. Git merges text, and this work is concurrent records.** The workflow already documents the damage: CheckMate
9ER and TOWER each extracted by three pools, six PubMed ids given to more than one pool in the first recorded
wave, eleven pull requests union-merged into TypeScript that would not parse, a hand-merge that silently dropped
seven files.
The hot files show it: `src/data/reasoning/index.ts` has 424 commits, `src/data/paper-results.ts` 414,
`scripts/spike-sources.ts` 243, `src/data/spikes/index.ts` 225, `src/data/reasoning/ingestion-pools.ts` 183 and
the ledger 160. Two resolver scripts and several `AGENTS.md` rules exist to survive merges that carry no real
disagreement. The ledger asks "is this paper already assigned" by reading a file another branch may have appended
to.

**3. Weight.** GitHub's own guidance is a repository "ideally less than 1 GB", with a hard block on files over 100
MiB. Packs are at 615 MiB after 100 days, the archive manifest was first committed on the day this was written,
and the directory holding 22 of this repository's worktrees occupies 48 GB. Every clone and every worktree pays
for every PDF.

**4. Lineage is a convention.** A result's link to its source is a PubMed id plus a quoted string. Which bytes that
string was verified against is in a receipt on a laptop. Record history is reconstructed by `scripts/provenance.ts`
and `scripts/history.ts` from `git blame` over TypeScript source, which is why a commit subject becomes a public
page and a reformat shows up as a change to a record.

**What git does well, and the design must keep.** Review of a change as a diff. A full offline copy. Free,
permanent, public history. Forks and outside pull requests. A build that needs nothing but a checkout. One
approval mechanism, the merge, that the owner already uses for product changes.

## Design principles

1. **Readers never touch Convex.** The site stays a static export. No Convex client ships to a browser, so the
   rule that a reader's answers cause no network request is untouched.
2. **Everything downstream reads an edition.** A build, a test run, an agent and a release read a snapshot that is
   immutable and named by hash. The live database is a workshop, not a dependency.
3. **Code, schema and product stay in git.** The Zod schemas remain the one definition of a valid record. Decision
   models, compiled tools and anything else the classifier calls product never enter Convex, so the owner's
   approval path does not change.
4. **Nothing is overwritten.** A record changes by gaining a new immutable revision. Heads move, history stays.
5. **Promotion is serial and conditional.** One changeset lands at a time, and only if every record it touches is
   still at the revision the author saw.
6. **We own the export format.** Editions are plain NDJSON with a manifest. Leaving Convex is a restore from our
   own files, and going back to git is committing them.
7. **Nothing unverifiable is promoted.** A full-text result without a span receipt against bytes we hold is a
   lead, as it is today.

## Convex facts this design depends on

Read from the official documentation on 13 December 2026. Features Convex labels beta are marked, and the design
avoids resting correctness on any of them.

| Fact | Value | Source |
| --- | --- | --- |
| Document size | 1 MiB; 1,024 top-level fields; nesting depth 16; arrays up to 8,192 elements | [Limits](https://docs.convex.dev/production/state/limits) |
| Transaction | 16 MiB read, 16 MiB written, 32,000 documents scanned, 16,000 written, 4,096 index ranges | Limits |
| Execution time | Query or mutation 1 second of user code; action 10 minutes on Node, 30 on the Convex runtime | Limits |
| Function arguments and returns | 16 MiB (5 MiB into a Node action) | Limits |
| Indexes | 32 per table, 16 fields each; "Each index is priced as another copy of the table." | Limits |
| Isolation | Optimistic concurrency with automatic retry; "true serializability" | [OCC](https://docs.convex.dev/database/advanced/occ) |
| Uniqueness | The schema and index pages describe no unique constraint, so uniqueness is enforced by reading an index inside the mutation. An inference from the documentation, not a quoted statement | [Indexes](https://docs.convex.dev/database/reading-data/indexes) |
| File upload | By generated URL, which expires in 1 hour; "file size is not limited" but the POST has a 2 minute timeout | [Upload](https://docs.convex.dev/file-storage/upload-files) |
| File metadata | Each file is a `_storage` document with `sha256` (base16), `size`, `contentType` | [Metadata](https://docs.convex.dev/file-storage/file-metadata) |
| File URLs | Bearer links: "anyone with the URL can access the file"; revoke by deleting the file | [Serving](https://docs.convex.dev/file-storage/serve-files) |
| Files through functions | A mutation may store or read 10 files and 16 MiB; an HTTP action response is capped at 100 MiB | Limits |
| Backups | Consistent snapshot, files optional. Manual and daily kept 7 days, weekly 14. Periodic needs Professional. Restore wipes tables and does not delete existing files | [Backups](https://docs.convex.dev/database/backup-restore) |
| Export and import | `npx convex export` gives a ZIP of `<table>/documents.jsonl` and `_storage/<id>`; import keeps `_id` and `_creationTime`, replaces tables atomically, 16 MiB per line. **Beta** | [Import](https://docs.convex.dev/database/import-export/import) |
| Streaming export | Data Sync API and Fivetran need Professional; S3 export as Iceberg is **beta** | [Streaming](https://docs.convex.dev/production/integrations/streaming-import-export) |
| Local and self-hosted | Local deployments keep state in `.convex` (**beta**); the backend is open source under FSL Apache 2.0 | [Local](https://docs.convex.dev/cli/local-deployments), [Self-hosting](https://docs.convex.dev/self-hosting) |
| Preview deployments | One per branch, removed after 5 days, 14 on Professional (**beta**) | [Deployments](https://docs.convex.dev/production/multiple-deployments) |
| Authorisation | No built-in framework: "implement manual authorization checks within your queries and mutations" | [State](https://docs.convex.dev/production/state) |
| Durability | Encrypted at rest, replicated across availability zones, 99.99 per cent availability target, no contract beyond the terms of service | State |
| Free and Starter | 0.5 GB database, 1 GB files, class S16: 16 concurrent queries and mutations | Limits |
| Professional | 25 US dollars per developer per month; 50 GB database, 100 GB files, 50 GB database I/O, 50 GB egress, 25 million calls; then 0.20 per GB database, 0.03 per GB files, 0.12 per GB egress | [Pricing](https://www.convex.dev/pricing) |
| Regions | US East at standard price; Ireland, Sydney and Canada at 1.3 times | [Regions](https://docs.convex.dev/production/regions) |

## Architecture

```
            git (code, schemas, product, docs, edition lock)
                 |                                  ^
                 | pins edition by hash             | one-line lock bump
                 v                                  |
  +---------------------------+        +-------------------------------+
  | edition cache on disk     | <----- | Convex                        |
  | NDJSON + manifest, by hash| export | file storage: source bytes    |
  | blobs by SHA-256, lazy    |        | database: custody, ledger,    |
  +---------------------------+        |   staging, revisions, heads,  |
     |         |          |            |   span receipts, editions     |
   build     tests     agents          +-------------------------------+
     |                    |                         ^
     v                    +--- stage changeset -----+
  static site                  (results, receipts, blobs)
```

### Stable identities

Identity is assigned once and never derived from a file path again.

| Thing | Identity | Notes |
| --- | --- | --- |
| Blob | SHA-256 of the bytes, hex | Convex computes the same digest on upload, so the claim is checked by the server |
| Source | `pmid:<n>`, else `doi:<lowercase>`, else `nct:<id>` and so on | Every other identifier maps to it in `sourceIds`, and a mapping cannot be written without a resolution receipt |
| Source version | The provider's version key, such as `PMC10973408.1` | Already the manifest key. One PubMed id has two versions today, so results bind to a version, not a paper |
| Artifact | Version key plus path, such as `PMC11827191.1/supp/appendix.pdf` or `data.zip/tables/appendix.pdf` | Role and parentage recorded; a derived inventory names its parser and parent hash |
| Result | `rid`, opaque and immutable, plus the existing graph `id` where one exists | 9,188 assembled rows have no id and are found today by file, PubMed id and array position, which "cannot be used as a graph ID". Import mints `rid` from that locator once and freezes it |
| Entity, claim, binding, defeater, cohort | The existing kebab-case id | Unchanged |
| Revision | SHA-256 of the record's canonical JSON | Content-addressed, so an identical re-import is a no-op |
| Changeset | `cs-<pool or task>` | Pool numbers come from a counter in a transaction, not from a coordinator's list |
| Edition | Sequence number plus manifest hash | The number orders, the hash proves |

"Never cite an identifier you remember" becomes structural: `sourceIds` rows carry `resolvedVia`, `resolvedAt` and
the title the resolver returned, and a result cannot reference a source that has none.

### Source bytes: Convex file storage

One file per distinct SHA-256. The upload path:

1. Check storage permission on the source reference before accepting any bytes. The client computes SHA-256.
   A mutation checks the hash index and writes an expiring reservation with an owner and nonce if absent.
   Only the reservation holder receives an upload URL. A concurrent claimant waits or attaches an authorised
   reference to an existing blob. Never disclose another caller's restricted file based on a hash alone.
2. Upload directly. Test the latest 36.4 MB maximum on a throttled connection and retry interrupted uploads
   against the reservation. The POST has a two-minute timeout.
3. On commit, verify the reservation, owner, size and server digest, and check the index again in one mutation.
   A rejected upload stays quarantined. Clean up unreferenced uploads after the lease expires.
4. Record separate storage, processing and publication decisions per version and artifact. Keep the licence
   text or locator, source code for the licence, reviewer, date and rationale. Default to withholding.
   Recheck retractions and terms periodically. The original inventory below describes candidate classes.

| Class | Today | Held in Convex | In a public edition |
| --- | --- | --- | --- |
| `portable` | CC BY or CC0 with an explicit grant: the 135 versions git tracks | Bytes | Hash, locator and, where mirrored, bytes |
| `restricted` | CC BY-NC, CC BY-NC-ND | Only after explicit storage clearance | Hash, size, approved public locator only |
| `tdm` | Marked `TDM` in the manifest, which I read as text and data mining access with no reuse grant: 133 versions | Bytes, private, if the owner confirms it is permitted | Hash, size, provider URL only |
| `unknown` | 3 versions | Metadata only until classified | Hash only |

Restricted bytes are never handed out as a storage URL, because those are bearer links. They are served by an
authenticated HTTP action, which fits every file we hold under the 100 MiB response cap. A takedown is a recorded
`custodyEvents` row, deletion of the file, and deletion from mirrors; Convex backups age out in 7 to 14 days.
Private PDFs and anything from a patient remain forbidden here exactly as they are in the repository.

### Database schema

Illustrative, not code to merge. The envelope is typed and indexed; the record body is canonical JSON text,
validated by the Zod schema in git at the commit the changeset names.

```ts
// Custody
blobs:          { sha256, bytes, mediaType, storageId?, state: "present" | "metadata-only" | "evicted" }
                  .index("by_sha256", ["sha256"])
sources:        { key, kind, title, year? }                         .index("by_key", ["key"])
sourceIds:      { scheme, value, sourceKey, resolvedVia, resolvedAt, resolvedTitle }
                  .index("by_scheme_value", ["scheme", "value"])    .index("by_source", ["sourceKey"])
sourceVersions: { versionKey, sourceKey, provider, providerUrl, licence?, rightsClass, fetchedAt, retractedAt? }
                  .index("by_version", ["versionKey"])              .index("by_source", ["sourceKey"])
artifacts:      { versionKey, path, role, sha256, bytes, derivedFrom?, producer?, hasTextLayer }
                  .index("by_version_path", ["versionKey", "path"]) .index("by_sha256", ["sha256"])
custodyEvents:  { sha256, event, at, actor, note? }                 .index("by_sha256", ["sha256", "at"])

// Ledger
assignments:    { sourceKey, pool, wave, state, leaseUntil, baseEdition, briefHash?, requested?, versionKey? }
                  .index("by_source_state", ["sourceKey", "state"]) .index("by_pool", ["pool"])
ledgerEvents:   { seq, event, at, pool?, json }
                  .index("by_seq", ["seq"])                         .index("by_pool", ["pool", "seq"])
spanChecks:     { rid, rev, artifactSha256, quoteSha256, location, status, verifier, runKey, at }
                  .index("by_rid_rev", ["rid", "rev"])              .index("by_artifact", ["artifactSha256"])

// Evidence: one generic pair for every record kind
heads:          { kind, key, rev, seq, group?, graphId?, status: "live" | "retired" }
                  .index("by_kind_key", ["kind", "key"])            .index("by_kind_group", ["kind", "group"])
revisions:      { kind, key, rev, createdSeq, supersededSeq?, changeset, author, origin? }
                  .index("by_kind_key_seq", ["kind", "key", "createdSeq"]).index("by_seq", ["createdSeq"])
bodies:         { rev, json, bytes }                                .index("by_rev", ["rev"])
links:          { fromKind, fromKey, rel, toKind, toKey, seq }      .index("by_to", ["toKind", "toKey"])
                                                                    .index("by_from", ["fromKind", "fromKey"])

// Staging and release
changesets:     { key, kind, author, baseEdition, schemaGitSha, state, counts, approvedBy?, promotedSeq? }
                  .index("by_state", ["state"])                     .index("by_key", ["key"])
staged:         { changeset, kind, key, op: "put" | "retire", rev, expectedHeadRev? }
                  .index("by_changeset", ["changeset"])             .index("by_kind_key", ["kind", "key"])
editions:       { seq, parentSeq, manifestSha256, snapshotSha256, publicSnapshotSha256, counts, gates, status }
                  .index("by_seq", ["seq"])
counters:       { name, value, inFlight? }                          .index("by_name", ["name"])
agents:         { name, tokenHash, scopes, revokedAt? }             .index("by_hash", ["tokenHash"])
```

Why these shapes:

- **Body as canonical JSON text, in its own table.** The snapshot hash is then a hash of stored bytes, with no
  round trip through Convex's value model: nothing to go wrong with key order, `undefined`, nesting depth or
  array length, and a quotation is stored byte for byte. The Zod schema stays the only schema. Keeping bodies out
  of the indexed tables matters because every index is billed as a copy of its table. The price is that a body
  field cannot be filtered on the server; the fields we query by (`kind`, `key`, `group`, `graphId`) are lifted
  into the envelope.
- **Results are rows, never arrays per paper.** Two papers' result sets exceed 1 MiB and 33 exceed 256 KiB. The
  same two papers are the two entity records over the document limit, because an assembled paper entity embeds
  its results as `reportedResults`. Checked: of the 40 entities over 256 KiB, none is over it once its largest
  field (`reportedResults` or `events`) is set aside. One row per result has a largest body of 45 KB.
- **Order is a field.** `ingestion-pools.ts` says: "Order can change what a slice holds, so append; do not sort."
  Every record carries the promotion sequence that created it, results carry their ordinal within the paper, and
  the exporter emits in that order.
- **`links` holds evidence lineage only**: claim cites result, binding types result, defeater targets claim, result
  supersedes result. On the order of 100,000 rows, an estimate from the counts above. The 333,866 neighbour links
  between entities stay derived at build time.
- **`ledgerEvents.json` is the event as written today**, so `report`, `replay` and the trace audit run unchanged
  from an export of the table.

### Evidence lineage

The chain a reader's figure hangs from, each hop a row:

```
rendered slot -> claim -> evidence line -> binding -> result (rid, rev)
   -> spanCheck (quote hash, location, verifier, status)
   -> artifact (version, path, SHA-256) -> source version (licence, fetched) -> source (resolved identifiers)
```

Running alongside it is the record of work: result revision, changeset, ledger run, assignment, brief hash,
model and effort. Three things follow that git cannot do. A new version of a paper at the provider is a new
`sourceVersions` row, and `spanChecks.by_artifact` lists every result whose quotation was verified against the
old bytes, which is the review queue behind the workflow's rule "A source version change needs review." A
retraction (pool 337 met one) flags its dependent claims through `links.by_to`. And `trace-lineage.ts --audit`
can check every hop against rows instead of against conventions.

### Concurrency

| Race today | Rule in Convex |
| --- | --- |
| Two planners assign one paper | `assignments.claim` reads `by_source_state` for an open row and inserts only if none exists. One transaction, so one winner |
| A worker dies holding papers | Assignments carry `leaseUntil`. An expired lease is listed for the coordinator; it is cleared only by an explicit disposition, as now |
| Two pools extend one registry line | There is no registry. A pool is a changeset; its order is its promotion sequence |
| Two changes to one record | Each staged row names `expectedHeadRev`. Promotion fails on any mismatch and lists the keys. Nothing is ever merged by union |
| Promotions interleave | Every promotion reads and writes the `promotion` counter, so they conflict and Convex runs them one after another |
| A changeset too large for one transaction | It promotes in chunks under one reserved sequence with `inFlight` set; no edition can be cut and no other promotion can start until it clears. Chunks are idempotent by revision hash |
| Reading the corpus while it changes | An edition is "every revision with `createdSeq` at or below N and not superseded at or below N". That set never changes once N is passed, so a paginated export is consistent without a long transaction |

A normal pool is far inside one transaction: the largest result file is 4.3 MB against 16 MiB, and the largest
paper has 832 rows against 16,000 documents.

### Ingest and staging

The worker's stages keep their names and their checks. What changes is where the output goes.

1. **Assign.** `plan` calls `assignments.claim`. The assignment records the version key and XML hash it found, as
   the ledger's `sources` field does today.
2. **Fetch.** `fulltext-digest.ts` reads through a blob cache keyed by SHA-256. A miss fetches from the provider,
   verifies as now, and uploads. A hit costs nothing and needs no network. The shared cache replaces
   `~/.cache/onco-jats` and `.cache/paper-archive`, and it is the same on every machine.
3. **Extract.** The worker writes the same batch file it writes today, in a scratch directory, against an
   **overlay**: the pinned edition plus its own uncommitted rows. `check-results.ts`, `lint.ts` and the pool
   generator run locally on the overlay exactly as they run on a branch now.
4. **Verify.** `verify-fulltext-spans.ts` checks each quotation against bytes fetched by hash and emits its
   receipt. The receipt already carries the article hash and quote hash; it becomes `spanChecks` rows instead of a
   file under a home directory.
5. **Stage.** One call uploads the changeset: result rows, the bindings, claims and defeaters the pool generator
   produced, the receipts, and the pool module's own text as a blob. Staging is idempotent, so a retry after a
   dropped connection is safe.

Storing what `definePool` *produced*, with the module kept as provenance, is deliberate. Seventy-five pools carry
rule functions, so a pool is not pure data and cannot be replayed from a table. The workflow's rule that "a
change to the generator or to the registration must leave every line identical at base and head" already treats
the output as the thing that matters, and `ingestion-identity.ts` is the fingerprint that proves an import
reproduced it.

### Review and promotion

Two gates, matching the two that exist.

**Changeset gates, to move the head.** Run by the worker and re-checked by the server or by CI on the overlay:
schema validation, every non-abstract row has a `matched-*` receipt against a blob we hold, no row cites an
unresolved identifier, no key collides with another open changeset, `lint.ts` owes nothing. A changeset that
passes and touches only data promotes without a person, which is the owner's existing rule that data ships on its
own. One that fails stays staged with its findings.

**Edition gates, to publish.** The exporter cuts a candidate edition at the current sequence. The full suite
runs against it on Modal or CI, pinned to a git commit and the edition hash: `validate`, typecheck, lint, the
vitest shards, the strict evaluation and vignettes, lineage, freshness, identity. The result is written to the
`editions` row. Only a green edition can be published.

The head can therefore be ahead of the last green edition, as an integration branch is ahead of a release. A
failed edition is fixed forward or by a **revert changeset**, which restores earlier revisions as new ones so the
history shows both.

**Review surface.** A changeset renders as a per-record diff of canonical JSON, grouped by paper, with each
quotation beside its receipt. That is a better read than a 1.8 MB JSON file in a pull request, and it needs
building: a script first, a page under `/admin/` later if the owner wants one. Until it exists, review of data is
worse than today, and Phase 3 should not cut over without it.

**Product approval is untouched.** Product-class content does not live in Convex. The loader and build changes
this proposal needs are themselves product changes and go through `scripts/propose-product-change.sh`.

### Editions: deterministic snapshots

```
edition-000412/
  manifest.json        edition, parent, sequence, schema commit, per-file rows, bytes and SHA-256, root hash
  paper-result.ndjson  one canonical line per live head, ordered by PubMed id then ordinal
  claim.ndjson  binding.ndjson  defeater.ndjson  cohort.ndjson   ordered by promotion sequence then key
  sources.ndjson  artifacts.ndjson                               identifiers, hashes, sizes, rights class; no bytes
  ledger.jsonl                                                   the public ledger, as today
  changes.ndjson       every record whose revision differs from the parent edition, with both hashes
```

Rules that make the hash reproducible: canonical JSON (RFC 8785) with no Unicode normalisation, so quotations keep
their bytes; a fixed sort; `\n` line endings; no wall-clock time and no Convex `_id` or `_creationTime` anywhere
in hashed content. CI exports each candidate twice and compares.

There are two snapshots per edition. The full one is private and is what a restore uses. The public one omits
nothing but restricted bytes, and it is what forks, outside contributors, the dataset release and Zenodo get.
`changes.ndjson` is the public replacement for reading data history out of git: it feeds `/history/` and
provenance from revisions instead of from `git blame`, which also ends the republishing of commit subjects.

Exports are incremental (revisions since the parent, applied to the parent snapshot) with a full export on a
schedule to prove the incremental path. A full export reads about 0.3 GB.

### Local agents, CI and the static build

- **Pin.** Git holds `data/edition.lock.json`: sequence, manifest hash, where to fetch. A commit plus its lock is
  a complete description of a build.
- **Fetch.** `npm run data:pull` downloads the snapshot into a cache directory named by hash and verifies it. All
  24 worktrees share one copy. A worktree stops carrying 264 MB of PDFs and 84 MB of result files.
- **Materialise.** The first step writes files into the tree at git-ignored paths, so every import stays a static
  import. That matters: 28 client-side files import values from the data modules directly, and a loader that
  reads the file system at run time would break their bundles. `paper-results.ts` shrinks from 282
  hand-maintained imports to one generated file.
- **Tests.** The exported interfaces (`paperResults`, `argumentData`, `graph()`) do not change, so the 639 test
  files do not change. The parity test for the cutover is that `ingestion-identity.ts` prints identical
  fingerprints from the git files and from the edition.
- **CI and forks.** CI needs no Convex credential: it fetches the public snapshot by hash. A pull request from a
  fork therefore still builds and tests.
- **Deploy.** `scripts/ship.sh` uploads the working tree with `vercel deploy --archive=tgz`, so the materialised
  files can travel in the upload and the remote build needs no fetch. This depends on `.vercelignore`, which must
  be checked before relying on it.
- **Offline.** Anything already in the cache works offline. Staging does not.
- **Convex's own functions** are tested with `convex-test` under vitest, and the migration scripts against a local
  deployment, so no gate depends on a cloud deployment being reachable.

### Access control

Every application function must enforce its own access policy. No function is callable anonymously.
Agents and CI present a token whose hash is in `agents` with scopes: `read`, `stage`, `verify`, `promote`,
`export`, `custody`, `admin`. Workers get `read`, `stage` and `verify`. Only the integrator and the promotion job
hold `promote`. Only custody tooling can fetch restricted bytes. Tokens live in the operating system keychain,
Modal secrets and CI secrets, never in the repository, a commit message or a brief; `gitleaks` already runs on
every ship. Admin and deploy keys stay with people.

### Backup, restore and rollback

| Layer | What it restores | How | Tested by |
| --- | --- | --- | --- |
| Site rollback | The published site | Revert `data/edition.lock.json` and ship. No database is touched | Every ship already verifies the build id |
| Record rollback | One bad changeset | A revert changeset, promoted like any other | A unit test on the revert function |
| Editions | The whole corpus at any published point | Import the full snapshot. Each is immutable and mirrored outside Convex | Quarterly: import into a scratch deployment, re-export, compare the manifest hash |
| Blob mirror | Source bytes | Every committed blob is copied, by hash, to a second store we control | A weekly job compares the two listings |
| Convex backups | Staging, ledger and everything between editions | Daily and weekly periodic backups; a weekly `npx convex export` kept off the platform, because Convex keeps backups 7 to 14 days | The same quarterly drill |

The mirror is the important line. Convex's durability statement is a target, not a contract, and its backups age
out in two weeks. Source bytes we cannot re-download (a superseded PMC version, a repository PDF) must exist in a
second place we control. The second store is an open question; an object bucket is enough.

A Convex restore is destructive for tables and does not delete files, so the drill restores into a scratch
deployment, never over production. Block reads until an independent withdrawal log has been reapplied.
Reconcile restored files against permitted references, including shared blobs. A withdrawal must survive a
restore from a backup taken before the withdrawal. Revoke outstanding public URLs where necessary.

## Migration and cutover

Each phase leaves the repository working if we stop there. Durations are estimates, not measurements.

**Phase 0. Prove the risky parts (days).** No production data. On a development deployment: bundle the Zod
schemas into a Convex function and validate a real batch; load one pool as a changeset and promote it; export
twice and compare hashes; rebuild `paperResults` from the export and compare identity fingerprints; time a full
export and a full import. Exit: all five work, or this proposal is revised.

**Phase 1. Custody of bytes (about a week).** Freeze a new inventory. Create a verified backup in a separate
approved location first. Upload only files cleared for third-party storage, retaining local-only files in the
authorised archive with explicit custody records. Treat every supplement separately. A CC BY label alone
does not clear an artifact. Test restoration twice on a clean machine from the mirror and approved stores.
Require matching digests and `verify --complete`. Preserve the original archive through cutover and rollback.
Any later removal of current files from Git needs a separate decision. Existing Git history remains intact.

**Phase 2. The ledger (about a week).** Import the 840 events. Write to both the file and the table for one wave
and compare `report` output from each. Then make the table authoritative, with `plan` using the transactional
claim, and export `ledger.jsonl` into each edition. Upload span receipts as `spanChecks`. Traces and transcripts
move only if the owner decides they should (see the questions). Exit: one full wave with no duplicate assignment
and a `report` identical from both sources. Rollback: the exported file is the old ledger.

**Phase 3. Extracted evidence (two to three weeks).** Import from the *assembled* corpus, not the raw files,
because the assembler resolves 57 repeated ids and that outcome is what readers see. Results, and the bindings,
claims, defeaters and cohorts that pools generated. Run in shadow: every integration also cuts an edition, and CI
runs the gates from both sources. Build the changeset diff. Cut over when, for three consecutive integrations, the
fingerprints match and the full gates pass from the edition. At cutover, in a quiet hour with no pool open: final
import, hash comparison, one pull request that switches the loader and adds the lock, sent through product
approval. The result files and pool modules leave the tree two green editions later. Rollback before that point
is reverting one pull request; after it, materialise the last edition back into the old paths and commit.

**Phase 4. Hand-written slices and the entity corpus (a separate decision).** The questions to answer with Phase 3
data: did conflicts and duplicate work actually fall, is review of a changeset as good as review of a pull
request, and how would an outside contributor take part. The likely design is that contributors keep sending pull
requests, which carry a changeset file that CI validates against the pinned edition and a maintainer stages. The
measured prize is that 131 MB of TypeScript literals would stop being typechecked; how much of the 5 GB `tsc` peak
that removes is unmeasured.

**Phase 5. Retire what is replaced.** `resolve-additive.py` for data, the registry files, `provenance.ts` and
`history.ts` over git, and the `AGENTS.md` rules that describe merge hazards that no longer exist.

## Failure modes

| Failure | What happens | Why it is contained |
| --- | --- | --- |
| Convex is down | Workers cannot stage or fetch uncached blobs. Builds, tests and the site are unaffected | Everything downstream reads a cached edition |
| Snapshot host is down during a build | The build fails closed on a missing or mismatched hash | It never builds from partial data; the snapshot can travel in the deploy archive |
| Upload interrupted, or bytes differ from the claimed hash | Commit is refused and the file deleted; orphans are swept daily | The server computes its own digest |
| Worker crashes mid-pool | Its assignment lease expires and is listed; its batch file is still on disk | Staging is idempotent |
| Two changesets edit one record | The second promotion fails and names the keys | No union merge exists to get wrong |
| A promoted changeset is wrong | Revert changeset; the published site is still on the last green edition | Head and published edition are separate |
| Export is not deterministic | CI's double export disagrees and the edition is not published | Hash excludes time and platform ids |
| Schema in git tightens after rows were written | The edition gate fails on `validate` | Each changeset records its schema commit; the fix is a migration changeset with a reviewable diff |
| A changeset exceeds a transaction limit | Chunked promotion under `inFlight`; editions wait | Limits are checked at staging, not discovered at promotion |
| A restricted file's URL leaks | It cannot: restricted bytes are only served by an authenticated action | Storage URLs are never issued for them |
| A token leaks | Revoke its row. A worker token cannot promote, export or read restricted bytes | Scopes |
| A blob is deleted by mistake | Restore by hash from the mirror | Eviction is two-step and waits for the mirror |
| A beta feature changes (import, export, local or preview deployments) | Backup tooling needs attention | Editions and the mirror use only our format and stable APIs |
| Convex changes price or terms, or ends | Restore the last edition and the mirror elsewhere, or self-host the open-source backend | We own the format |
| The laptop holding the archive fails before Phase 1 | 584 MB of local sources may need recovery, and unversioned or repository copies may be gone | This is today's risk, and the reason Phase 1 is first |

## Cost and limits

**Plan.** The free tier does not fit: the archive is already 0.83 GB against 1 GB of files, and 0.3 GB of record
bodies with indexes passes 0.5 GB of database. Professional is the right tier because periodic backups and
streaming export need it. One or two developer seats is 25 to 50 US dollars a month. This assumes agents and CI
authenticate with tokens and deploy keys and do not need seats, which should be confirmed with Convex.

| Resource | Today | Included on Professional | Headroom |
| --- | --- | --- | --- |
| File storage | 0.83 GB for 359 versions, about 2.3 MB each | 100 GB | Roughly 43,000 versions at today's average; the corpus has 4,305 paper records |
| Database | About 0.3 GB of bodies; plan for 1 to 2 GB with indexes and revisions | 50 GB | Above 25 times |
| Database I/O | A full export reads about 0.3 GB | 50 GB a month | Over 150 full exports a month; incremental exports are far smaller |
| Egress | A backup with files is about 1.1 GB; a new machine pulls up to 0.83 GB | 50 GB a month | Weekly backups and a dozen cold machines use about 15 GB before other transfers |
| Function calls | Tens of thousands a wave, including file reads (an estimate) | 25 million a month | Not a constraint |
| Concurrency | A dozen workers staging | 256 concurrent mutations on S256 | Not a constraint; S16 would also do |

Overage prices are low enough (0.03 dollars per GB of files a month) that storage is not the risk. The risk is a
loop that downloads blobs repeatedly, which the hash-keyed local cache prevents and the usage dashboard shows.

**Limits the design is built around.** The 1 MiB document (results as rows, bodies split from envelopes, staging
rejects any body over 512 KiB). The 16 MiB and 16,000 document transaction (chunked promotion). The 32,000
document scan (every read is by index and paginated; a filter over 59,000 results would simply fail). The 1 second
mutation (validation runs per changeset, never over the corpus). No unique constraints (checked in mutations). Authorisation checked in functions. Backups kept two weeks (editions and the mirror are the real archive).

## Trade-offs and alternatives

**What we give up.** A pull request as the place data is reviewed. A single `git clone` that contains everything.
Public, permanent, third-party-hosted history of every data change, replaced by change logs we publish ourselves.
Independence from a vendor for the working store. Simplicity: there are now two systems, and an edition lock to
explain to every new agent.

**Convex is not the obvious tool for this.** It is an application database built for reactive clients. We would
use transactions, file storage and TypeScript functions, and ignore the reactivity. Its strengths for us are
narrow and real: serialisable mutations for claims and promotion, a digest computed on upload, functions that can
import the Zod schemas, and cheap isolated deployments for tests. Its weaknesses for us are the two-week backup
horizon, bearer file URLs, no authorisation layer, and beta status on import, export and local deployments.

| Alternative | Solves | Leaves |
| --- | --- | --- |
| Git LFS or a bucket for bytes only | Custody and repository weight | Assignment races, merge conflicts, lineage. It is Phase 1 without Phases 2 and 3, and is the fallback if the owner declines the rest |
| Object store plus Postgres | Everything here, with SQL, constraints and long backups | Two services and their glue; no shared TypeScript schema path. A sound choice if the team prefers it |
| Stay on git, harden the tooling | Nothing new to operate | The races are inherent to merging text; each new rule in `AGENTS.md` is evidence |
| Convex for everything, including product data and live reads | One store | Breaks the static site's privacy guarantee and the owner's approval path. Not proposed |

**What would change this recommendation.** If the full-text backfill is a burst that ends in weeks, Phases 1 and
2 capture most of the value for a fraction of the risk and Phase 3 may not be worth its cutover. If the owner
requires data history to live on a third-party public host, editions should also be committed to a public data
repository, which is compatible with this design.

## Assumptions

1. Convex's documented limits and prices are as read on 13 December 2026. Several are marked as likely to change.
2. The Zod schemas can be bundled into Convex functions. Unproven until Phase 0.
3. Agents and CI do not consume developer seats.
4. Splitting results out of paper entities brings every body under the staging limit. Measured for the 40
   largest entities; the `events` field that makes some of them large was not examined further.
5. Stored pool output can replace pool modules without changing the graph. `ingestion-identity.ts` is the test;
   it has not been run against an import.
6. The later archive check verified all 1,624 listed files by digest. The inventory excludes unlisted files.
7. `vercel deploy --archive` will carry git-ignored materialised files given the right `.vercelignore`.
8. The ingestion rate of the past week continues. Growth figures are headroom, not forecasts.
9. Restricted copies stay local unless storage permission is established per artifact.

## Open questions for the owner

1. **Scope.** Approve Phases 0 to 3 now and decide Phase 4 later, or Phases 0 to 2 only?
2. **Ownership.** Whose Convex team holds the project, who pays, who holds admin keys? The upstream repository and
   this working branch have different owners.
3. **Rights.** May copies marked `TDM`, and non-commercial copies, be stored on a third-party cloud at all? If so,
   which region: US East, or Ireland at 1.3 times the price?
4. **Transparency.** Is a published per-edition change log an acceptable replacement for public git history of the
   data? Should public snapshots also be committed to a public data repository?
5. **Promotion authority.** Does the rule that data ships without waiting extend to automatic promotion of a
   changeset that passes its gates, or does an integrator approve each one?
6. **Second store.** Where does the blob and edition mirror live?
7. **Traces.** Should Modal traces and worker transcripts (948 MB, on one machine) be custodied? They can contain
   local paths and account details, and the ledger's rule is that nothing published holds either.
8. **Contributors.** Is a pull request carrying a changeset file an acceptable path for outside contributions if
   entities ever move?
9. **Retention and takedown.** How long are superseded revisions and withdrawn blobs kept, and who can order a
   deletion?
10. **Agent identity.** Hashed tokens in a table as proposed, or an identity provider the owner already trusts?
11. **Review surface.** Is a script that prints a changeset diff enough for Phase 3, or is an `/admin/` page a
    condition of cutover?

## Appendix: how the measurements were taken

All read-only, at commit `745cf2668`.

- Repository size and churn: `git count-objects -vH`, `git ls-files`, `git rev-list --count` with `--since` and
  per-path filters.
- Archive: a script over `research/paper-archive/manifest.json` summing bytes by file role, tracked flag and
  licence, and counting repeated digests.
- Results as stored: a script over every `*paper-results*.json` under `src/data`.
- Corpus as assembled: one `tsx` process importing `graph()`, `paperResults`, `argumentData` and `decisionModels`,
  serialising each record to measure it. 23 seconds, 1.58 GB resident. This is the source of the entity, result
  and argument counts.
- Ledger: event counts by type from `docs/ingestion/ledger.jsonl`.
- Verified quotation counts: quoted from `docs/ingestion/TRACE-AUDIT.md`, not re-run.
- Local custody: `du` over the archive cache, the JATS cache and the Modal trace directory on one machine, and a
  path and size comparison of the archive cache against the manifest.
- Convex: the documentation pages linked above, fetched as Markdown on 13 December 2026. GitHub's size guidance
  from its page on large files, the same day.
