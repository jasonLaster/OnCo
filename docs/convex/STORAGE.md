# Convex storage

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](CUTOVER.md) lists what has landed and what still waits.

To reproduce a content export, start with its sequence and manifest hash. To inspect the current
revision of a record, use its kind and key. The separate Git object mirror uses a commit and format.

The inventory below follows [schema.js](../../packages/convex-mirror/convex/schema.js) and its imports.
Each index lists its fields in order. For a search index, the searchable field comes first, followed by
the allowed filters.

## Evidence and revisions

[The evidence schema](../../packages/convex-mirror/convex/evidenceSchema.js#L12) changes two names from
[the proposal](../CONVEX-DATA-PROPOSAL.md). The object mirror already uses `editions`, so evidence uses
`dataEditions`. The sequence store uses `sequences`, leaving `counters` available.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `bodies` | Immutable canonical JSON, its byte length and its SHA-256 digest (`rev`). | `by_rev(rev)` |
| `heads` | Current revision, sequence and status (`live` or `retired`) for a record. | `by_kind_key(kind, key)`, `by_kind_group(kind, group, ordinal)` |
| `revisions` | A put or retirement, who made it, the changeset and the sequences that created and superseded it. | `by_kind_key_seq(kind, key, createdSeq)`, `by_kind_seq(kind, createdSeq)` |
| `changesets` | Author, schema commit, optional base edition, state, counts, progress and conflicts. | `by_key(key)` |
| `staged` | Proposed operation with the expected head revision and optional expected last position. | `by_changeset(changeset, kind, key)` |
| `sequences` | The promotion counter with its optional in-flight changeset, or the published pointer. | `by_name(name)` |
| `dataEditions` | A recorded export with sequence, manifest and content hashes, row and byte counts and optional parent sequence. | `by_seq(seq)` |

### What identifies a record

A record keeps its `(kind, key)` when the body changes. The same body can occur in several records.
[Canonical encoding](../../packages/convex-mirror/convex/lib/canonical.js) sorts object keys recursively,
keeps array order and leaves Unicode text unnormalised. The server hashes the encoded text. Placement
lives separately in `group`, `ordinal` and `graphId`, so a move can create a revision with the same digest.

The [edition writer](../../packages/convex-mirror/src/edition-cutover.ts#L84) stores each catalogue
entity under its id, grouped by entity kind. The ordinal preserves its position in the catalogue.
The writer detaches `reportedResults` from papers and stores the results as separate rows.
The [result keys](../../packages/convex-mirror/src/edition-cutover.ts#L99) group rows by PubMed
identifier (PMID) and use `PMID/id` when a result has an id, otherwise `PMID/~<12 hex>`, a hash of what the row is about
(`packages/convex-mirror/src/result-key.ts`: its identity fields and source location, never its figures). Rows that share an
identity are numbered `.2`, `.3`. The older `PMID/@ordinal` form is read but no longer written as a head by the edition
cutover, `--promote-evidence`, `plan-assembled`, `plan-pool` or a forward shadow dump; see the next two sections for the
index and for what a legacy head still means. A slice records its
position in the registry and its ordered collection names, plus `_editionOrder`, the field order of the slice as authored (keys with an undefined value
included). The edition writer and the Explorer sync build that body with the same function, so the index revision of a slice is its head revision. The compressed
`_editionOrder` depends on the runtime's zlib; see [Runtime for revision writers](OPERATIONS.md#runtime-for-revision-writers). Each member has a key prefixed by the slice id
and a position in its collection. Bindings use the result id, consumers use `tool#card` and other members
use their own id. A cohort protocol uses the trial id and the first cohort id.

**Canonical keys and legacy aliases.** Key *generation* always produces the canonical forms: `PMID/id` for a named result and
`PMID/~<12 hex>[.N]` for an unnamed one. A legacy `PMID/@N` head can still be *live* until its paper is migrated, and the
Explorer index may then carry that key as an *alias* for the row's canonical key: with `--skip-evidence` (the default) the
index describes the live head, so it follows the head's key, never a key the heads do not hold. A migration writes the
canonical key and retires the `@N` head in one diff. Because a legacy head's migrated key is the bare content key or a `.N`
sibling in order, a new unnamed append beside legacy heads reserves their projected keys first and takes the next free
sibling number. A stage-scoped author reads those projected keys from `identities` (a content id per head, never a body).

### Sync and import paths

`explorer-sync.ts sync` **skips the evidence graph by default** (`--skip-evidence`): it writes the catalogue, the index and
the stats and leaves the heads alone. `--promote-evidence` is the other mode: it stages, promotes, cuts and publishes the
evidence graph first. The two cannot be combined.

Four things decide whether a sync may write: the published edition (pointer and summary), the committed sequence
(`tip.seq`), the local pin (`convex-edition.lock.json`) and the live heads. Each state below is handled or refused, and
`packages/convex-mirror/src/evidence.test.ts` holds one test per cell (the IDs are in its comments).

| State | `sync` (`--skip-evidence`, default) | `sync --promote-evidence` |
| --- | --- | --- |
| P0 starts from unpublished heads (committed sequence ahead of the published edition) | refuse | refuse before planning: the sync would publish another writer's changes |
| P1 promotion in flight | refuse | refuse before planning, before cutting, and again after publishing |
| P2 nothing published | refuse | cut and publish after promoting, then require it took (an empty store is the one exception) |
| P3 committed sequence ahead of the published edition (unpublished heads) | refuse | as P0; after promoting, the cut is bound to the sequence this sync produced and the pointer it saw. A refused publication, or one that does not take, stops before the catalogue |
| P4 published pointer ahead of the committed sequence | refuse | stop before the catalogue |
| P5 published summary differs from the pointer | refuse | stop before the catalogue |
| P6-P8 local pin differs (sequence, manifest hash, content hash) | refuse | not read; the Explorer build checks the pin |
| P9 tip or publication moves during the run | refuse | the changeset is bound to the planning sequence, so a competing promotion conflicts; with nothing to write, a moved sequence is refused before anything is cut |
| H1 head at the row's key and revision | index under that key | unchanged, skipped |
| H2 legacy `@N` head, unchanged | index under the head's key (alias) | migrated: put the content key, retire `@N` |
| H3 head at the row's key, other revision | refuse | put on the head it replaces |
| H4 legacy head with a changed body | refuse | put the new key, retire the `@N` head |
| H5 row with no live head | refuse | put |
| H6 live head with no row | refuse | retire (the sync is whole-kind over the Explorer's evidence kinds) |
| H7 mixed migrated and legacy paper | alias per row | each row diffed on its own key |
| H8 identical legacy heads | pair in order | pair in order |
| H9 a legacy and a content head for one row | refuse | the surplus head is retired |
| `ONCO_POOL_OVERLAY` set | refuse (local rows no head holds) | the overlay rows are what is written |

A refusal names its reason, says nothing was written and leaves the published edition, the heads and the index as they were.

Writers that take a changeset to the heads do not run the sync's checks. They share one rule: **a plan is a proposal
against the state it read.** A changeset may name the promotion sequence its plan was read at (`expectedSeq`, set when it is
opened), and promotion applies it only while the store is still at that sequence. Row-level conditions say less than they
seem to: a revision says nothing about position, so a key that moves, appears or vanishes since planning slips past them.

| Path | What it plans | What stops a stale or concurrent plan | What it refuses outright |
| --- | --- | --- | --- |
| `plan-assembled`, `phase0` import | the complete diff of every paper the file names: puts, and retirements of replaced keys | bound to the sequence at the start of planning (`expectedSeq`): any other promotion since, in any paper, conflicts the whole changeset before a row is written. Plan again. Each row also keeps its revision condition | legacy `@N` keys; a plan made while a promotion is in flight or while the graph moved |
| `sync --promote-evidence` | the whole Explorer evidence kinds | bound to the sequence it read; it publishes only the sequence it produced, against the pointer it saw | an unpublished or busy start (P0, P1) |
| `plan-pool` | appends to papers (`withHeads`) | a row that appends names the paper's end (`expectedTail`) and lands only while the paper still ends there. This is weaker than `expectedSeq`: it does not see keys that move inside the paper | none; new unnamed rows are keyed from `identities` |
| `plan-shadow` and `shadow-sync sync` (whole kind) | puts for what changed, retirements for every live head the dump lacks | revisions only | legacy `@N` keys (unless `--historical-restore`); a dump that leaves live papers out (unless `--full-snapshot`, which `sync` does not imply); a paper whose positions are not 0..n-1 once each |
| `shadow-sync restore`, `phase3`, the phase 3B drill | a whole old edition into an empty, disposable deployment | the deployment must be empty | none: they set both flags |

What this does not give. A refusal at planning or at the start of promotion writes nothing. Once a changeset larger than the
promotion chunk (2000 rows by default, 400 in the Explorer sync) is applying, it is applied a page per call under an
`inFlight` lock, and an interruption leaves the paper partly applied. That state can hold a position twice or leave a gap.
There is no rollback of an in-flight changeset: resume it to the end (verify it is the same changeset first), then compensate
with a new plan if the result is wrong. The writers are also frozen during the hosted cutover
(`schema-v3-sync/RUNBOOK.md`), which remains the real protection against two writers.

**Known limits.** These paths are not bound to the sequence they planned on. Until the follow-up that binds them lands
(tracked as 4C), they are safe only while the writers are frozen:

- `plan-pool` retries: `expectedTail` guards an append, not a key that moves inside the paper, and a retried plan is not
  re-read against the store.
- The generic `stage` path (`evidence-cli.ts stage`, and the stage step of any author that does not set `expectedSeq`):
  it stages and promotes what it is given against revisions only.
- Bundle promotion (`pool-promote.ts --apply`; Node only for plans with entity or slice rows): it stages a bundle's rows and promotes them without `expectedSeq`.
- C1 `promote-all` (`edition-cutover.ts`): it plans the whole Git edition, stages it and promotes it without `expectedSeq`.
  It is the bootstrap, and is safe only under the enforced writer freeze of the cutover.
- A stale `plan-shadow` or `shadow-sync sync` plan: it is checked by revision only, so a promotion between planning and
  applying can slip past it.
- `shadow-sync restore`, `phase3` and the phase 3B drill check at the start that the deployment is empty. Nothing protects
  them against a write that arrives afterwards. Restore does check that a changeset it finds is its own (`cs-restore-…`).
- Resuming a foreign in-flight changeset: ordinary `shadow-sync sync` finishes whatever promotion is in flight, without
  checking that it is the one it planned. Nothing else verifies that either.
- Publication in `shadow-sync` reads the publication pointer immediately before it publishes. It does not compare it with the
  pointer it saw at the start, so an administrator rollback made during a shadow sync can be republished over.

Two checks cover the shadow paths today: a paper whose positions are not exactly 0..n-1 once each (a duplicate or a gap)
is refused before anything is staged. The Explorer evidence sync (`explorer-sync.ts sync --promote-evidence`, not shadow
sync) also refuses to publish if the publication pointer moved during its run, and publishes against the pointer it saw
before planning.

[collections.js](../../packages/convex-mirror/convex/lib/collections.js) maps each collection to its stored
kind. [graphSchema.js](../../packages/convex-mirror/convex/graphSchema.js) imports the shared
[reasoning validators](../../src/lib/reasoning/schemas.ts) and defines the slice and cohort protocol
wrappers. The [kind registry](../../packages/convex-mirror/convex/kinds.js#L33) checks `entity` with
[EntitySchema](../../src/lib/schema.ts#L1266) and `paper-result` with
[PaperResultSchema](../../src/lib/paper-result.ts#L530). Edition slices can also carry
[`_editionOrder`](../../packages/convex-mirror/convex/kinds.js#L27) to restore field order.
[Staging](../../packages/convex-mirror/convex/changesets.js#L85) refuses the batch if an entity, result
or graph body fails validation. For `raw-result` it records failures because assembly can complete a raw row.

### Changesets

The exact `state` union is `"open" | "sealed" | "checking" | "applying" | "promoted" | "conflicted"`.
[changesets.js](../../packages/convex-mirror/convex/changesets.js) takes different paths according to batch size.

- An `open` changeset takes new rows. A `put` carries a body. A `retire` carries none. Retrying the
  same row with the same contents and expectations leaves it alone. Sealing requires the expected
  non-empty row count. A `sealed` changeset takes no new rows.
- Promotion checks each `expectedHeadRev` against the live head. A missing or retired head counts as
  `null`. An append with `expectedTail` also checks that the group still ends where the author saw it.
  A mismatch leaves the changeset `conflicted` and records what differed.
- A changeset that fits one transaction goes directly from `sealed` to `promoted` or `conflicted`.
  A larger one reserves a sequence and blocks other promotions. It finishes `checking` every page
  before `applying` any. The cursor lets the caller resume. Only the final successful page commits the
  sequence. A promotion with no changes keeps the previous sequence.
- A `promoted` changeset can still be reviewed against the versions it replaced. Review uses revision
  history so later changes to the heads do not rewrite that comparison.

### Editions and publication

[editions.js](../../packages/convex-mirror/convex/editions.js#L32) pins each export page to a committed
sequence. A row belongs to that edition when it is a `put` created at or before that sequence and superseded later
or never. This matters during a large promotion, when some heads can already reflect the next sequence.

Recording an edition again with a different manifest hash fails. Publication checks the recorded sequence
and manifest hash. The optional `expected` value guards against a pointer that moved in the meantime.
Publishing the current edition again changes nothing. Moving backwards requires `rollback`, a matching
`expected` value and administrator access. The [published pointer](../../packages/convex-mirror/convex/editions.js#L79)
selects an edition in Convex. Moving it leaves the [repository lockfile](../../convex-edition.lock.json)
unchanged.

[Materialisation](../../packages/convex-mirror/src/edition-cutover.ts#L315) uses the repository pin when
present, unless given `--seq N` or `--write-lock`. An explicit sequence selects that recorded edition.
Without a sequence, `--write-lock` selects the published edition and updates the repository pin after
verification. The [opt-in loader](../../src/lib/convex-edition.ts#L106) reads the pinned directory under
`.convex-edition/` locally. It [checks the manifest and file hashes](../../src/lib/convex-edition.ts#L74)
before returning the catalogue, paper results and graph. See [edition commands](OPERATIONS.md#build-from-an-edition).

## Explorer read model

[explorerSchema.js](../../packages/convex-mirror/convex/explorerSchema.js) defines the catalogue and
indexes. The Explorer reads `explorerEntities` for its catalogue. Edition records of kind `entity`
have their own revision history in `heads` and `revisions`.
[The queries](../../packages/convex-mirror/convex/explorer.js) can look up evidence bodies on demand. A count of search entries would miss evidence kinds the sync does not index.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `explorerEntities` | Entity payload without `reportedResults`, with lookup fields, search text, flags, counts and a digest. | `by_entity_id(entityId)`, `by_kind_name(kind, name)`, `by_kind_results(kind, resultCount)`, `by_kind_conflicts(kind, conflictCount)`, `by_pmid(pmid)`, `by_nct(nctId)`, `search_entities(searchText)` filtered by `kind`, `hasFullText` |
| `explorerEdges` | Neighbour shown from an entity, with direction, relation and display text. | `by_from(fromId, toKind, toName)`, `by_from_only(fromId)` |
| `explorerEvidenceIndex` | Search text, kind, key, revision and conflict flag for a result, slice, claim, defeater, cohort or decision model. | `by_kind_key(kind, key)`, `by_kind_group(kind, group)`, `by_conflict(hasConflict, kind, group)`, `search_evidence(searchText)` filtered by `kind`, `group`, `hasConflict` |
| `explorerClaims` | One row per claim: statement, kind, cancer and other facets, open defeaters, premises, the decision models that cite it and a priority score. | `by_claim_key(claimKey)`, `by_claim_id(claimId)`, a family of indexes ordered by `priorityScore` or `paperYearSort` under cancer, slice, signal, claim kind and endpoint, and a search index on `searchText`. See the schema for the full list. |
| `explorerArticles` | A cached article for the reading pane: identifiers, source kind, parsed payload and optional stored PDF and XML with their SHA-256. | `by_key(key)`, `by_pmcid(pmcid)` |
| `explorerStats` | Sync commit and time, optional edition identifiers, totals including optional `totalOpenDefeaters`, counts by kind and slice summaries. | `by_key(key)` |

`explorer:overview` reads the `latest` stats row. A missing `totalOpenDefeaters` comes back as `null`.
The sync counts defeaters whose status is `open` across the registered slices before any display limit.
See the [dated counts](../ARCHITECTURE.md#measured-scale).

[article-backfill.ts](../../packages/convex-mirror/src/article-backfill.ts) populates `explorerArticles` with PMC JATS
XML, OA PDFs and parsed full text for verified result-bearing papers. Coordinators run it at batch landing with
`--allow-remote`, `--pool-bundles` (or `ONCO_POOL_OVERLAY`) and `--pmids` for the batch's extracted papers; papers
disposed as `--no-cancer-results` or `--dropped` are excluded, and mirror write tokens never enter pool-worker sandboxes.

## Ingest queue

[ingestSchema.js](../../packages/convex-mirror/convex/ingestSchema.js) holds every public article the
corpus knows about and where it stands. Rows carry public bibliographic identifiers and counts only,
never a local file name, a path or a note. [ingest-queue-sync.ts](../../packages/convex-mirror/src/ingest-queue-sync.ts)
fills it. The public queries `ingestQueue:summary` and `ingestQueue:list` read it.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `ingestQueue` | One article: identifiers, title, source bucket, priority, status, whether full text and a PDF are available, the wave and pool that took it, and result and claim counts. | `by_key(key)`, `by_pmid(pmid)`, `by_priority(priority)`, `by_status_priority(status, priority)`, `by_bucket_priority(sourceBucket, priority)`, `search_text(searchText)` filtered by `status`, `sourceBucket`, `hasFullText` |
| `ingestQueueMeta` | One row of precomputed counts by status and bucket, so the Explorer never counts the queue. | `by_key(key)` |

## Evaluation archive

[evalSchema.js](../../packages/convex-mirror/convex/evalSchema.js) stores the
[evaluation archive](../evals/ARCHIVE.md). Six public queries in
[evals.js](../../packages/convex-mirror/convex/evals.js) read it. Two suites that hold out their cases
return no case rows.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `evalSuites` | A suite's definition, counts and most recent runs. | `by_suite_id(id)` |
| `evalInputs` | The registered inputs of a suite version. | `by_version(suite, version)` |
| `evalRuns` | One run: source, time, metrics, gate and checksum. | `by_key(key)`, `by_time(at)`, `by_suite(suite, at)`, `by_source(source, at)`, `by_suite_source(suite, source, at)` |
| `evalCases` | A page of case rows for a run. | `by_run(key, page)` |
| `evalTestRuns` | The outcome of one test file check. | The same five indexes as `evalRuns` |
| `evalSourceRevisions` | The source revision of a suite at a commit. | `by_commit(suite, commit)` |
| `evalPublishedSources` | The source revision behind a published run. | `by_key(key)` |
| `evalArtifacts` | Presence and page count of a stored artefact, by hash. | `by_hash(hash)` |
| `evalChunks` | One page of an artefact's body. | `by_page(hash, page)` |

## Object mirror

[mirror.js](../../packages/convex-mirror/convex/mirror.js) checks that a page's children exist before
storing the page. Sealing binds a complete root page to a commit and format. That pair cannot later point
to a different root.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `objects` | Presence of a digest, its kind and an optional file reference. | `digest(digest)` |
| `chunks` | Raw or page body addressed by digest. | `digest(digest)` |
| `rows` | One payload at a position in a chunk, with collection, PMID and ordinal. | `chunk(digest, position)`, `paper(pmid, digest)` |
| `editions` | Sealed root for a Git commit and format. | `revision(commit, format)` |

## Ingestion ledger and checks

The [ledger command](../../scripts/reasoning/ingestion-ledger.ts#L719) defaults to
`docs/ingestion/ledger.jsonl`. Set `ONCO_LEDGER_SOURCE=convex` to select Convex. For reports,
`--source` takes precedence.

[ledgerFormat.js](../../packages/convex-mirror/convex/ledgerFormat.js) uses canonical form for identity
and preserves the original JSON line for export. [ledger.js](../../packages/convex-mirror/convex/ledger.js)
pins the last sequence on the first page so new events cannot extend an export in progress.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `ledgerEvents` | Ordered copy of an ingestion event with its digest and original line. | `by_digest(digest)`, `by_seq(seq)`, `by_pool(pool, seq)`, `by_event(event, seq)`, `by_wave(wave, seq)` |
| `ledgerAssignments` | Open hold on a PMID for a pool. A pending line lets the caller recover an interrupted file append. | `by_pmid(pmid, pool)`, `by_pool(pool)` |
| `spanChecks` | Result revision and quote digest checked by a verifier, with status and optional source artefact digest and location. | `by_run(runKey, ordinal)`, `by_rid_rev(rid, rev)`, `by_artifact(artifactSha256)` |

## Operations

[opsFields.js](../../packages/convex-mirror/convex/opsFields.js) defines the submitted fields.
[ops.js](../../packages/convex-mirror/convex/ops.js) reverses a replaced measurement's contribution
before updating the daily totals. The public dashboard reads daily aggregates, status counts and a
filtered selection of feedback fields. [opsPrivacy.json](../../packages/convex-mirror/convex/opsPrivacy.json)
supplies the privacy patterns and allowed categories.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `feedback` | Current submission, status and resolution. | `stable(id)`, `status(status, updatedAt)`, `updated(updatedAt)` |
| `feedbackEvents` | Status and resolution history for a submission. | `history(id, at)`, `event(id, eventId)` |
| `opsFeedbackCounts` | Number of submissions in a status. | `status(status)` |
| `opsModalJobs` | Resource use, outcome and estimated cost for a job within a run. | `identity(runId, job)` |
| `opsModalRuns` | Run day and interruption flag. | `identity(runId)` |
| `opsModalBilling` | Billed amount for an app and resource on a day. | `identity(day, app, resource)` |
| `opsTokenUsage` | Requests, tokens and result counts attributed to a revision. | `identity(revision)` |
| `opsDaily` | Daily compute, billing, interruption and token aggregates. | `day(day)` |
| `opsHourly` | The same measures rolled up by hour. | `start(start)` |
| `opsPacificDaily` | The same measures rolled up by Pacific-time day. | `start(start)` |

## Research journals and public board

[Bets and hypotheses](RESEARCH.md) use two tables in a dedicated local deployment. Only
[internal functions](../../packages/convex-mirror/convex/research.js) read and write them.
The editorial and fictional books have separate sequences and source captures.

| Table | What a row means | Indexes |
| --- | --- | --- |
| `researchJournal` | Immutable typed node, canonical JSON, revision hash, sequence and admission time. | `by_sequence(book, seq)` |
| `researchArtifacts` | Captured bytes pinned by SHA-256 within a book. | `by_hash(book, sha256)` |

The separate `researchReleases` table stores one reviewed public document at `by_slot("current")`.
[The board query](../../packages/convex-mirror/convex/researchBoard.js) reads only this document.
Only an internal mutation can replace or withdraw it. Production does not need either private book.
The internal `researchForecasts` table pins each editorial forecast at `by_key(key)`. It records
the canonical terms including the theme, the first publication timestamp and an optional
subsequent decision. Withdrawing the current release leaves the pinned terms intact. This table
has no public reader. The Explorer receives the reviewed forecasts inside the release.

## Access scopes

[http.js](../../packages/convex-mirror/convex/http.js) routes named operations. The authenticated
`/mirror` route covers the object mirror, ledger, operations and Explorer maintenance. Public Explorer
queries, the ingest queue, research board and evaluation queries, the two public actions and
`ops:dashboard` are separate from those writes.

For `/evidence`, [evidenceHttp.js](../../packages/convex-mirror/convex/evidenceHttp.js) checks
[the scope map](../../packages/convex-mirror/convex/lib/auth.js#L11) before dispatch. A caller can hold
several scopes. With scoped access configured, the mirror credential alone grants no evidence access.
Without that configuration the mirror credential acts as administrator.

| Scope | Operations |
| --- | --- |
| Any recognised scope | `tip`, `changeset`, `history`, `review`, `published`, `edition` |
| `stage` or `export` | `heads`, `live` |
| `stage` | `tail`, `group`, `revs`, `open`, `stage`, `seal` |
| `promote` | `promote`, forward `publish` |
| `export` | `kinds`, `page`, `bodies`, `record` |
| `admin` | All operations, including [rollback](../../packages/convex-mirror/convex/lib/auth.js#L60) and the [`validate` benchmark](../../packages/convex-mirror/convex/validate.js), which writes no rows. |

The [scope tests](../../packages/convex-mirror/test/auth.test.mjs),
[revision tests](../../packages/convex-mirror/test/canonical.test.mjs) and
[schema tests](../../packages/convex-mirror/test/graph-schema.test.mjs) check these rules without a deployment.
