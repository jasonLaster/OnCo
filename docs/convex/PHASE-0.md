# Convex Phase 0: the risky parts, measured

> Historical record, 15 December 2026. Current reference: [Convex storage](STORAGE.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](CUTOVER.md).

*15 December 2026. The base was `7a9150eef`; the Phase 0 code was not yet committed when it was measured, and is
committed as `d34270ecc`. The committed code differs from the measured code by the fixes listed under
[Known limits of this code](#known-limits-of-this-code), and `~/.onco-convex/phase0-run3/results.json` is the same
run repeated on the committed code: every edition hash, every revision named in the conflict and every document
count came out the same as in run 2. Only the timings moved, and the exported size of each table by under 100
bytes. Git stays authoritative. Nothing left this machine except four Modal runs of repository code.*

Phase 0 of [the proposal](../CONVEX-DATA-PROPOSAL.md#migration-and-cutover) asks for five things to work on a
development deployment, or for the proposal to be revised. **Four work as proposed. The fifth, identity with the
corpus git assembles, works only after the proposal's parity test is revised**, because of two properties of
git's own corpus that no store of JSON can reproduce. Both are small and both are listed below.

Everything ran against an anonymous local deployment on ports 3310 and 3311, wiped before each measured run. It
held extracted result rows and nothing else: no file from `research/paper-archive` was read or uploaded.

| | Criterion | Result | |
| --- | --- | --- | --- |
| 1 | Zod schemas bundled into a Convex function, a real batch validated | 749 KB of JavaScript against a 230 MB limit. A 9-row pool checks in 3 to 5 ms; 8,000 rows take about 0.3 s of timed work against the 1 s limit | Pass |
| 2 | One real pool staged and promoted; retry idempotent; conflict rejected by key | Pool 373: 9 rows staged, 0 on retry, promoted in one transaction. A second changeset on one row was rejected and named it | Pass |
| 3 | Edition cut twice gives one hash; no mixed snapshot | Same manifest hash from two exports, and from two separately built deployments. An export that publication moved under came out identical | Pass |
| 4 | `paperResults` rebuilt from the export has git's identity fingerprint | All 59,703 rows match by revision and order. The fingerprint matches git's corpus *as the schema returns it*, not the line `ingestion-identity.ts` prints today | Pass, with a revision |
| 5 | Full import and export timed | 59,703 assembled rows in 74 s, 59,771 raw rows in 64 s, export in 6 to 11 s. 419,719 documents, 226 MB as JSON. No transaction limit reached | Pass |

## What was built

In `packages/convex-mirror`, beside the write-only mirror and sharing nothing with it but the bearer token:

- `convex/evidenceSchema.js`: seven tables, spread into `schema.js` in one line. `bodies` holds canonical JSON
  by its own SHA-256; `heads`, `revisions`, `staged` and `changesets` are the proposal's; `sequences` and
  `dataEditions` are the proposal's `counters` and `editions` under names nothing else uses (the mirror already
  has an `editions` table).
- `convex/changesets.js`: `open`, `stage`, `seal`, `promote`, and the reads an author needs (`heads`, `tail`,
  `history`). `convex/editions.js`: `page`, `bodies`, `record`, `publish`. `convex/resultSchema.js` imports
  `src/lib/paper-result.ts` unchanged. All are internal functions behind one token-guarded route, `/evidence`,
  that dispatches named operations only.
- `evidence.py`: the driver. It plans a changeset into a file, stages it, promotes it, cuts an edition,
  materialises `{ pmid: [rows] }` from one and compares an edition with the assembled corpus. It refuses any
  site that is not loopback.
- `phase0.py`: the measured run below, start to finish, against an empty deployment.
- `scripts/convex/phase0-corpus.ts`: dumps the corpus git assembles, for Modal.
- Tests: `node --test packages/convex-mirror/test/` (8) and
  `python3 -m unittest discover -s packages/convex-mirror` from the repository root (23: 5 are the mirror's
  own, 10 run offline and 8 are live). The live tests, class `Live` in `test_evidence.py`, need
  `ONCO_EVIDENCE_TEST=1` and an empty throwaway deployment: they take 4 s there, and minutes on one that holds
  the corpus, because one of them exports the whole current edition three rows a page.

## How to repeat it

```sh
cd packages/convex-mirror && npm ci
CONVEX_AGENT_MODE=anonymous ./node_modules/.bin/convex dev --local-cloud-port 3310 --local-site-port 3311 \
  --typecheck disable --codegen disable --tail-logs disable          # leave running
./node_modules/.bin/convex env set --from-file <file holding ONCO_MIRROR_TOKEN=64 hex characters>
<token on stdin> | ONCO_EVIDENCE_SITE=http://127.0.0.1:3311 python3 evidence.py enable-local

# The corpus as git assembles it (Modal; 84 s, 3,252 MB resident)
onco_modal.py run --worktree "$PWD" --gates "" \
  --cmd "corpus=npx tsx scripts/convex/phase0-corpus.ts /repo/phase0-out" \
  --pull phase0-out/summary.json --pull phase0-out/assembled.tsv.gz

# All five criteria (local; under four minutes)
python3 packages/convex-mirror/phase0.py --assembled assembled.tsv.gz --out <dir> --expect-sha256 <from summary.json>
```

Traces on the machine that ran this: `~/.onco-convex/phase0-run2/results.json` (the figures below),
`~/.onco-convex/phase0-run1/results.json` (the same run before a refactor, for the comparison in criterion 3),
`~/.onco-convex/phase0-run3/results.json` (the same run on the committed code) and the Modal runs under
`~/.onco-modal/traces/`: `20261215-195526-t3-convex-migration-phase-0-modal-6015` (a first dump, taken before the
argument graph loaded, and the identity script), `20261215-195933-…-modal-e121` (corpus dump),
`20261215-201529-…-modal-359f` (rebuild from the export, typecheck, lint) and `20261215-204359-…-modal-e360`
(typecheck and lint again on the committed code: both exit 0, lint with 40 warnings, none in these files, and no
errors). The exported `.ndjson` files were deleted after the runs; each edition's `manifest.json` is kept.

## 1. The schema inside Convex

`convex/resultSchema.js` is one import of `PaperResultSchema`. Convex's bundler followed it to
`src/lib/paper-result.ts`, `effect-time.ts` and Zod 4.5.4 with no configuration.

| Measure | Value |
| --- | --- |
| Bundle pushed, all modules (`convex dev --once --debug-bundle-path`) | 749,357 bytes of JavaScript, 150,872 gzipped; 639,056 more of source maps |
| Of which shared chunks | 644,355 bytes for Zod, `paper-result.ts`, `effect-time.ts` and `resultSchema.js`; 78,420 for Convex's own server runtime |
| Convex's code size limit | 230 MB |
| Pool 373, 9 rows, 9.7 KB, schema check inside the mutation | 3.2 ms when staged, 5.1 ms on a first call |
| 500 rows, 0.6 MB | 21 ms check; 32 ms with parsing, canonical JSON and SHA-256 |
| 8,000 rows, 9.4 MB | 135 to 171 ms check; 253 to 306 ms with parsing, canonical JSON and SHA-256, across two runs |
| 13,758 rows | Refused before it ran: an array argument holds at most 8,192 elements |
| All 59,703 assembled rows, while staging | 1.9 to 2.1 s of checking in total over 120 calls; none refused |
| All 59,771 raw rows | none fail the schema on their own |

Times are `performance.now()` inside the mutation, which the documentation says advances in mutations and
stands still in queries. They cover the parse, the schema check, canonical JSON and SHA-256. The same mutation
parses the batch a second time, untimed, to build its report, and the client saw 648 to 758 ms of wall time for
the 8,000-row call, HTTP included. `python3 packages/convex-mirror/evidence.py bench <result files>` repeats them.

**What it changes.** Assumption 2 of the proposal ("The Zod schemas can be bundled into Convex functions.
Unproven until Phase 0.") is proven. The one-second limit is not the constraint the proposal planned around: the
largest paper has 832 rows and the largest batch an argument can carry takes about a third of a second of timed
work. The proposal says validation runs
"per changeset, never over the corpus"; the corpus can in fact be re-validated in Convex in about two seconds of
compute, spread over calls. The limit that does bind is the 8,192-element array, which the proposal lists only
for documents. Not measured: whether a local deployment enforces the one-second limit as the cloud does.

## 2. A pool as a changeset

Pool 373 (`paper-results-fulltext-pool373-w52-2026-12.json`: one paper, PMID 37544479, nine rows, no claims) was
planned into a changeset file, staged, sealed and promoted.

| Step | Result |
| --- | --- |
| `stage` | 9 staged rows and 9 bodies written |
| `stage` again, same file | **0 rows, 0 bodies**; 9 reported as already there |
| `promote` | sequence 1, 9 revisions and 9 heads, one transaction, 2.5 ms |
| `promote` again | the same sequence, marked `repeated`; nothing written |
| The same, for 59,703 rows | a retried `stage` wrote 0 rows in 14 s |
| Two changesets revising `37544479/37544479-countries-replied` from one base | the first landed at sequence 465; the second was **rejected, naming that key**, the revision it expected (`67513444…`) and the one it found (`9ff7806d…`). The head did not move |

The live tests cover what one run cannot. They write no trace file; to repeat them, run
`ONCO_EVIDENCE_TEST=1 python3 -m unittest discover -s packages/convex-mirror` against an empty throwaway deployment
(class `Live` in `test_evidence.py`). They assert that a row the schema refuses stages nothing; that a rejected
changeset lands none of its rows, including one on a record nobody else touched; that a promotion stopped halfway
leaves the last sequence readable and blocks a second promotion until it resumes; and that of 22 promotions
started at once, 20 on separate records all land, the winners on consecutive sequences, while one of two rivals
for the same row loses.

**What it changes.**

- **The server names the revision, not the client.** A body is parsed, re-serialised as RFC 8785 by a
  seven-line function (`canonical` in `convex/lib/canonical.js`), and hashed, all inside the mutation. The
  Python driver never prints a number, so the two languages cannot disagree about `1e-7`.
- **A changeset is a file before it is a row.** "Staging is idempotent" holds only if the retry sends the same
  rows, and what a row expects to replace is read from live state. So `plan` writes the file once and `stage`
  sends it as often as needed. This is also the changeset file the proposal imagines in a contributor's pull
  request.
- **Large promotions take two passes, not one.** The proposal has chunks "idempotent by revision hash" under
  `inFlight`. That leaves a conflict found in a late chunk with earlier chunks already applied. Here every row
  is checked first, then every row is applied, a page a transaction, with the cursor kept in the changeset so no
  page runs twice. 59,703 rows took 60 calls.
- **A changeset that changes nothing takes no sequence number**, so re-importing identical content is free and
  does not make a new edition.
- **Result keys.** After assembly no result id repeats, within a paper or across papers (0 of 50,478). A row
  with an id is `<pmid>/<id>`; the 9,225 without are `<pmid>/@<ordinal>`, fixed at import as the proposal says.
- Not built: the `links`, `agents` and `spanChecks` tables, token scopes, the stage-time check that no other
  open changeset holds the same key, and any record kind but results. Pool 373 has no claims, so the generic
  tables have not yet carried a claim, binding, defeater or cohort.

## 3. Deterministic editions

An edition is every revision live at one committed sequence: created at or before it, and not replaced at or
before it. A later promotion can only stamp a larger `supersededSeq`, so the set is fixed the moment the
sequence commits. The exporter names the sequence on every page; there is no call that means "the latest".

| Check | Result |
| --- | --- |
| Edition 2 (59,703 results), exported twice from scratch | manifest `6bab02e4…5cac` both times |
| The same import into a second, separately built deployment | `6bab02e4…5cac` again, and `c5a332c8…4061` again for edition 464 |
| Edition 464 exported while a revision was promoted, edition 465 cut and the publication pointer moved to it, all between the first and second page | `c5a332c8…4061`, identical to the export made before |
| Edition 465 | `8543efec…b752`: different, as it must be |
| Recording a sequence a second time with another hash | refused (live test) |
| A page for a sequence that has not committed, during a half-applied promotion | refused (live test) |

The last two rows come from the live tests in `test_evidence.py` (section 2 says how to run them), not from
`results.json`. Nothing hashed holds a time, a Convex `_id` or `_creationTime`. Each line is canonical JSON: the
stored body first, then `graphId` when the record has one, `group`, `key`, `ordinal`, `rev` and `seq`, the
sequence that created it. The manifest lists each file's rows, bytes
and SHA-256, and a `contentSha256` over kind, key and revision alone.

**What it changes.**

- Bodies are fetched by revision, separately from the pinned page of envelopes, and each is checked against its
  hash on arrival. A page of envelopes is small and fixed in size; body calls are sized from the bytes the
  envelopes declare. An incremental export is then a matter of skipping bodies already held.
- The creation sequence is inside the hash. Two deployments that promoted the same changesets in the same order
  agree, which is what the table shows. A restore that replays history in another order would not, so a restore
  must carry sequences across, or be compared on `contentSha256`. The proposal's quarterly drill should say which.
- `changes.ndjson`, the parent link and the public snapshot are not built.

## 4. Identity with the corpus git assembles

The comparison was done three ways, each stronger than the last.

1. **Row for row.** The edition holds the 59,703 rows of the assembled corpus, in the same papers, in the same
   order, each with the same SHA-256 of its canonical JSON. `evidence.py compare`: 0 differ.
2. **Byte for byte.** The file materialised from the edition has SHA-256 `508406b7…f766`, the same as the file
   Modal wrote from git's corpus and then rebuilt `paperResults` from.
3. **End to end.** The materialised file itself was sent to Modal and parsed there with the loader's own
   expression. See the fingerprints below.

| `paperResults` fingerprint (`ingestion-identity.ts`) | Value |
| --- | --- |
| Git, as the script prints it today | `ceb204d3…b552` |
| Git, after a round trip through JSON | `4f709d56…cc67` |
| Git, parsed once more by the schema | `b9b87b81…11b0` |
| **Rebuilt from the Convex edition** | **`b9b87b81…11b0`** |

The first three rows differ from one another for two reasons, and neither is a difference in any value:

- **64 keys are present with the value `undefined`** (in PMIDs 29449673, 30419129, 32767735 and others:
  `source.tableHeader`, `analysis`, `sourceConflict`). The fingerprint tells that apart from an absent key on
  purpose. JSON cannot carry it, so no export can.
- **92 rows in 8 papers are not in the schema's key order** (PMIDs 29310602, 36657089, 38755585, 39972124,
  40421023, 40596034, 41037308, 42545411). They are written into `paperResults` after its final parse; some
  replace existing rows and some are appended. Checked inside Convex with
  `python3 packages/convex-mirror/evidence.py normal-form assembled.tsv.gz` (trace
  `~/.onco-convex/phase0-run2/normal-form.json`: 59,703 rows, 0 failed, 92 reshaped, 0 changed): all 92 differ
  from what the schema returns in key order only, and no row in the corpus differs in more than that.

Three other facts an import must respect came out of the same run:

- **`paperResults` is assembled in two places.** `src/data/paper-results.ts` exports 2,047 papers and 59,497
  rows. Loading `src/data/reasoning` then writes into the same object, leaving 2,070 papers and 59,703 rows: 23
  new papers hold 151 rows, 55 rows are appended to 14 papers that already existed, and rows in 14 existing
  papers are rewritten in place (pools 119 and 121 among them). Rows without an id fall from 9,253 to 9,225. The
  writes are made by `index.ts` itself for pools 115, 122 and 123, and by the modules of pools 114 and 116 to 121.
  A dump taken before the argument graph loads is 23 papers short, with no error.
- **The raw files are not the corpus.** Of 59,703 assembled rows, 58,854 are exactly one raw row as the schema
  returns it, 2 match several identical raw rows, and 847 match none: code wrote or edited them. The 57
  repeated PMID and id pairs in the raw files resolve to none in the corpus.
- **Both can be kept.** The raw rows were also loaded, keyed by file, paper and position, so all 59,771
  survive, repeats included. Because bodies are stored by content, this second copy added only 1,099 bodies.

**What it changes.** The proposal's parity test, "`ingestion-identity.ts` prints identical fingerprints from
the git files and from the edition", cannot pass as written, for any store. Two revisions are needed:

- *Body form.* Storing canonical JSON discards key order, and the fingerprint is sensitive to key order. That
  is sound only because the loader parses every row with the schema, and the schema was shown to return the
  same object whatever order its input was in (after the parse, the fingerprint from sorted keys equals the one
  from git's order). The proposal should state that dependency: **a loader that skips the schema parse breaks
  parity.**
- *The test.* Either git is brought to its own normal form first, so that the script prints `b9b87b81…` from
  the tree, or parity is defined on the corpus as the schema returns it. The first is better: it is one parse
  over the rows added late and the removal of 64 keys, it changes no value, and afterwards the existing script
  is the test with no special case. It changes the identity fingerprint every pool worker compares against, so
  it is a coordinated change and an owner decision, not something to slip into Phase 0.

## 5. Full import and export

On one laptop, local deployment, single client unless stated.

| Operation | Rows | Time | Calls |
| --- | --- | --- | --- |
| Plan the assembled corpus (read 59,703 heads) | 59,703 | 4.1 s | 60 |
| Stage it, 500 rows or 1 MiB a call | 59,703 | 39.2 s | 120 |
| Promote it, 2,000 rows a page, check then apply | 59,694 written, 9 already identical | 30.3 s | 60; slowest 596 ms |
| **Import, assembled corpus** | **59,703** | **74 s** | |
| Stage the raw files, four at a time | 59,771 in 462 changesets | 26.6 s | |
| Promote them, one transaction each (largest 2,992 rows) | 59,771 | 36.9 s | 462 |
| **Import, raw rows** | **59,771** | **64 s** | |
| **Export, results edition** (80.3 MB, of which 68.9 MB bodies) | 59,703 | **5.9 to 7.5 s** | |
| **Export, both kinds** (162.6 MB) | 119,474 | **11.0 to 11.3 s** | |
| Convex's own `convex export` to a ZIP (65.3 MB) | 419,719 documents | 6.6 s | |

| Table | Documents | Bytes as exported JSON |
| --- | --- | --- |
| `bodies` | 60,803 | 86,216,178 |
| `revisions` | 119,475 | 48,774,407 |
| `staged` | 119,485 | 47,115,353 |
| `heads` | 119,474 | 43,347,394 |
| `changesets`, `dataEditions`, `sequences` | 466, 3, 2 | 138,428 |
| `_tables`, Convex's own | 11 | 335 |
| **Total** | **419,719** | **225,592,095** |

The local backend's SQLite file was 737 MB after the run; it keeps indexes and the write log, and is not what a
cloud deployment bills. **Limits reached:** the 8,192-element argument array, deliberately, in the benchmark.
Nothing else: no call came near 16 MiB or 16,000 documents written, and the largest body is 45,321 bytes
against the 512 KiB staging limit.

**What it changes.**

- **Envelopes cost more than bodies.** Three envelope tables hold 139 MB against 86 MB of bodies, because every
  row repeats its kind, key, group and revision as text, `revisions` and `staged` rows also name their
  changeset, and staged rows are kept after promotion. The proposal's estimate ("About 0.3 GB of bodies; plan
  for 1 to 2 GB with indexes and revisions") stands, but the growth is in envelopes. Pruning `staged` after
  promotion, or keeping it as the audit trail, is a choice to make before Phase 3; so is whether the raw copy is
  worth its 180,874 documents (59,771 each of heads, revisions and staged rows, 1,099 bodies and 462 changesets).
- **A full export of results reads about 0.1 GB**, against the 0.225 GB per corpus load that the cutover tests
  assume, for scale, in their I/O scenarios. Those scenarios should be recomputed when the graph is in.
- A promotion page of 2,000 rows took up to 595.5 ms wall time inside the mutation in run 2, 372 ms in run 1
  and 341 ms in run 3. How that splits between user code and database time was not measured, so 1,000 is the
  safer default on a cloud deployment.
- Not measured, because it needs a cloud deployment: the S16 class's 16 concurrent mutations and 4 MiB write
  throughput, metered database I/O, and real network latency. None of the cutover tests on rights, recovery or
  cost has been run.

## Known limits of this code

An independent review of the code after the measured run found these.

- **Fixed before the commit, after the measured run.** A pool row without an id was keyed by its position in the
  pool file, which could replace the existing record at that position in the paper; it now takes the next free
  position. The comparison that decides whether a row is already in place treated a missing group and an empty
  one as equal. The export order crashed on a group that Python calls a digit but cannot parse as a number.
  Staging now refuses an ordinal that is not a whole number. Each has a test. None of the four touched a row of
  the measured run, which is why run 3 reproduces every hash.
- **Not fixed; each needs a decision before Phase 3.** All five were fixed in Phase 3A; see
  [PHASE-3.md](PHASE-3.md#1-the-five-limits).
  - Two changesets planned at the same time that both append rows with ids to one paper can take the same
    ordinal, and both land; order within the paper then falls back to the key. The server should assign the
    position at promotion, or the changeset should name the tail it expects.
  - A retried `publish` of an older edition moves the publication pointer back, because publication is not
    compare-and-set.
  - Planning a pool file again after it has landed is safe under the same changeset key (the stage is refused
    and writes nothing) and not under a new one: rows with ids are recognised and skipped, but each row without
    an id is appended a second time. 1,837 rows in 60 of the 352 full-text pool files have no id. Either pool
    output always carries ids, or a plan must recognise a body the paper already holds.
  - A re-import writes what the dump holds and never retires a record the dump no longer has. The shadow step in
    Phase 3 must emit retirements for keys absent from the dump.
  - One bearer token opens every operation.

## Assumptions in the proposal, after Phase 0

| Assumption | Status |
| --- | --- |
| 2. Zod schemas bundle into Convex functions | Proven |
| 4. Every body is under the staging limit once results are rows | Proven for results: largest 45 KB. Entities untested |
| 5. Stored pool output can replace pool modules without changing the graph | Proven for `paperResults` only, on the normalised fingerprint. `argumentData`, `decisionModels`, `citableResults`, `argumentGraph` and `namedSlices` untested |
| 1, 3, 6 to 9 | Not addressed here |

## Plan for Phase 1: custody of bytes

Blocked on the owner. No byte moves until questions 2, 3 and 6 of the proposal are answered.

1. **Freeze the inventory** at a pinned commit with `paper_archive.py verify --complete` (371 entries, 1,624
   file references, 889,854,759 bytes at `b604b8821`, as recorded in `docs/ingestion/CONVEX-CUTOVER-TESTS.md`
   and not re-measured here; regenerate).
2. **Back up first**, to the second store the owner names, and verify it from a clean machine. The proposal
   records 584 MB of the archive as outside Git and found its untracked files in one worktree; this work did not
   re-check either.
3. **Custody metadata through the tables that exist.** `source`, `source-version` and `artifact` records are
   small JSON with stable keys (`pmid:…`, `PMC….1`, version plus path). They fit the generic `heads`,
   `revisions` and `bodies` tables as new kinds with their own Zod gate, and then appear in every edition as
   `source.ndjson` and `artifact.ndjson` with no new export code. Only `blobs` and `custodyEvents` need tables
   of their own, added in a `custodySchema.js` beside `evidenceSchema.js`.
4. **Upload path on synthetic blobs first**: reservation, direct upload, commit against the server's digest
   (the mirror's `attach` already checks digest and size), then the 36.4 MB case on a throttled connection.
5. **Rights before bytes.** A storage, processing and publication decision per artifact, default withhold. The
   denial tests of cutover test 1 for a TDM manuscript, an NC-ND paper, a case report, an IGO paper, a
   supplement and a repository PDF, through an authenticated HTTP action and never a storage URL.
6. **First real tranche**: only what the owner clears. The 135 versions already public in git under CC BY or
   CC0 are the natural start, and still need the owner's word because the project and its region are undecided.
7. **Restore twice** on a clean machine from the mirror and the approved stores; `verify --complete` after.

Exit: every listed file is in an approved store with a matching digest, or in a withheld manifest with its
reason, and two restores agree.

## Plan for Phase 3: shadow editions and build parity

Phase 2, the ledger, is in progress separately. Phase 3 can start in shadow as soon as the first item lands.

1. **Normalise git's corpus** (the decision in criterion 4), so that `ingestion-identity.ts` is the parity test
   as it stands. Then give `paperResults` one place where it is final, or have the dump assert the paper count
   that the argument graph produces.
2. **Carry the argument graph.** Add `claim`, `binding`, `defeater` and `cohort` kinds with their schemas from
   `src/lib/reasoning/argument`, dumped on Modal as results were. Each needs its slice as `group` and its
   position as `ordinal`, because order decides what a slice holds. Parity is then all eight fingerprint lines
   of the identity script, not one.
3. **Shadow every integration.** After each integration: dump on Modal, plan against the heads, with a
   retirement for every key the dump no longer holds, stage, promote, cut, record. Content addressing makes this
   incremental already: unchanged rows are skipped and write nothing. Record the fingerprint from both sources
   beside the edition.
4. **Materialise and load.** `evidence.py materialise` writes the file; the loader change that reads it at a
   git-ignored path is a product change and goes through `scripts/propose-product-change.sh`. The loader must
   keep the schema parse.
5. **Build parity beyond fingerprints**, on Modal from both sources: `build:api` output bytes, Ask rankings and
   a sample of static pages, with any volatile build metadata listed separately (cutover test 4).
6. **The review surface.** `history` and `bodies` already give both sides of every changed record; the script
   that prints a changeset as a per-record diff beside its receipt is the missing piece the proposal makes a
   condition of cutover.
7. **Scopes before a cloud deployment.** Today one token opens every operation and the driver refuses anything
   but loopback. Hashed tokens with `stage`, `promote` and `export` scopes come before the first hosted run.
8. **Repeat criterion 5 and the race on a cloud development deployment** once a team exists, for the limits a
   local backend does not have, and run the recovery drill: restore an edition into an empty deployment, cut it,
   compare.
9. **Cut over** after three consecutive integrations whose fingerprints match and whose gates pass from the
   edition, as the proposal says.

## Decisions the owner still has to make

From the proposal, unchanged and still open: scope (1), who owns the Convex project and pays (2), whether TDM
and non-commercial copies may be stored on a third-party cloud and in which region (3), whether a published
change log replaces public git history of the data (4), whether a changeset that passes its gates promotes
without a person (5), where the second store is (6), whether traces are custodied (7), whether a pull request
carrying a changeset file is an acceptable path for outside contributions if entities ever move (8), retention
and takedown (9), how agents are identified (10) and whether a diff script is enough of a review surface (11).

New from Phase 0:

- **A.** Normalise git's corpus so both sources print one fingerprint (one extra schema parse, 64 keys removed,
  92 rows reordered, no value changed, and a new baseline for every pool worker), or define parity on the
  schema's output and leave git as it is.
- **B.** Keep a raw-row copy in Convex (59,771 rows, 1,099 extra bodies, about 181,000 extra documents) so every
  repeated id stays inspectable, or let git history be the record of the raw files.
- **C.** Keep staged rows after promotion as the audit trail of who proposed what, or prune them.
