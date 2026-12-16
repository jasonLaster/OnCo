# Convex Phase 3A: the store hardened, the argument graph in shadow, changesets reviewed as diffs

> Historical record, 15 December 2026. Current reference: [Convex storage](STORAGE.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](CUTOVER.md).

*15 December 2026. The base was `1529bd1cc`, which holds [Phase 0](PHASE-0.md). The code is `f0ee1e397` and was
measured at that commit; the three small fixes made after the measured run are listed under
[Known limits](#known-limits-of-this-code). Git stays authoritative, and nothing the site reads was changed: no
file under `src/` was touched. Nothing left this machine except three Modal runs of repository code.*

Phase 0 ended with five limits that each needed a decision, an argument graph that had not been carried, and no
way to review a changeset. This phase closes all three.

| | Milestone | Result | |
| --- | --- | --- | --- |
| 1 | The five limits Phase 0 left open | Each fixed, each with a test against a live deployment | Done |
| 2 | The whole argument graph in a shadow edition, rebuilt and fingerprinted | 141,335 records in 10 kinds. All 8 lines of `ingestion-identity.ts` match git's corpus *as the schemas return it from stored bodies*. None matches the line the script prints today, for the two reasons Phase 0 found and one new one | Done, with a decision for the owner |
| 3 | A changeset printed as a per-record diff beside its receipt | `evidence.py diff KEY` | Done |

Everything ran against an anonymous local deployment on ports 3410 and 3411, wiped before the measured run and
stopped afterwards. It held result rows and the argument graph: no file from `research/paper-archive` was read.

## What was built

In `packages/convex-mirror`, on the seven tables of Phase 0 (one optional field added to `staged`, two to a
recorded conflict):

- `convex/changesets.js`: an append names the tail it was planned against (`expectedTail`) and promotion checks
  it. New reads for planning and review: `group`, `revs`, `live`, `review`.
- `convex/editions.js`: `publish` moves forward only, takes `expected` as a compare-and-set, and goes back only
  with `rollback`.
- `convex/lib/auth.js` and `convex/evidenceHttp.js`: scoped tokens. Every operation declares the scopes that
  open it, and the route refuses to load if one does not.
- `convex/kinds.js` and `convex/graphSchema.js`: ten kinds, each with the Zod schema that decides whether a body
  is one. `convex/resultSchema.js` is gone; `kinds.js` replaces it.
- `convex/lib/graphSchemaBundle.js`: **generated**, and since deleted. It held the argument-graph schemas of
  `src/lib/reasoning`, bundled by `scripts/convex/build-graph-schema.mjs`. See
  [why](#why-the-schemas-are-pre-bundled) and [what replaced it](#decision-e-taken-the-bundle-is-gone).
- `evidence.py`: `plan-shadow`, `diff`, `publish`, `tokens`, `materialise-graph`, `compare-dump`, and `--as
  SCOPE` to run one command with one scope's token.
- `phase3.py`: the measured run below, start to finish, against an empty deployment.
- `scripts/convex/phase3-dump.ts`, `phase3-rebuild.ts`, `phase3-lib.ts`: the dump of everything the pools build,
  and the rebuild from an edition that never imports `src/data/reasoning` or `src/data/paper-results`.
- Tests: `node --test packages/convex-mirror/test/` (15: canonical JSON 8, scopes 4, graph schemas 3) and
  `python3 -m unittest discover -s packages/convex-mirror -p "test_*.py"` from the repository root (47: 13 belong
  to the mirror, the ledger and the ops tables, 18 run offline and 16 are live). The live tests need
  `ONCO_EVIDENCE_TEST=1` and an empty throwaway deployment, and take 12 to 16 s there.

## How to repeat it

```sh
cd packages/convex-mirror && npm ci
CONVEX_AGENT_MODE=anonymous ./node_modules/.bin/convex dev --local-cloud-port 3410 --local-site-port 3411 \
  --typecheck disable --codegen disable --tail-logs disable          # leave running
# Four tokens, one a scope, saved to .convex/onco-evidence.json (mode 0600). Only their hashes are printed.
./node_modules/.bin/convex env set ONCO_EVIDENCE_TOKENS \
  "$(ONCO_EVIDENCE_SITE=http://127.0.0.1:3411 python3 evidence.py tokens)"

# Everything the pools build, a line a record, with git's fingerprints (Modal; 84 s, 3,469 MB)
onco_modal.py run --worktree "$PWD" --gates typecheck,lint \
  --cmd "dump=npx tsx scripts/convex/phase3-dump.ts phase3-out" \
  --pull phase3-out/dump.tsv.gz --pull phase3-out/git.json

# Import, edition, parity, resync, retirement, restore, scopes, storage (local; 5 minutes)
python3 packages/convex-mirror/phase3.py --dump dump.tsv.gz --out <dir>

# The corpus rebuilt from the edition's two files, and its eight fingerprints (Modal; 55 s, 2,022 MB)
npx tsx scripts/convex/phase3-rebuild.ts <dir>/graph.materialised.json.gz \
  <dir>/paper-results.materialised.json.gz --expect git.json
```

Traces on the machine that ran this: `~/.onco-convex/phase3a-run1/` (`results.json` holds every figure below;
`git.json` the fingerprints from git; `diff-cs-shadow-3.txt` the review of the retirement changeset; the two
materialised files; each edition's `manifest.json`) and the Modal runs under `~/.onco-modal/traces/`:
`20261215-212404-t3-convex-phase-3a-evidence-hardening-modal-074c` (typecheck, lint, the dump and the identity
script), `20261215-213616-…-modal-75b8` (typecheck, lint and a first rebuild) and `20261215-214027-…-modal-cf3a` (the same
three on the final code; its `rebuilt.json` is copied beside `results.json`). In all three, typecheck and lint
exit 0, lint with 40 warnings, none in these files, and no errors. The exported `.ndjson` files were deleted after
the run.

## 1. The five limits

Each is quoted from Phase 0's list. The tests named are methods of `Live` in `test_evidence.py`.

### Two changesets appending to one paper could take the same position

A row that appends now carries `expectedTail`, the last position its group held when it was planned. Staging
refuses a row whose position does not come after the tail it names. Promotion compares the tail with the group's
live tail **in the same transaction that writes**, for a single-transaction promotion. A paged promotion
compares it in its check pass, and holds `inFlight` from there to its last write, which keeps every other
promotion out. A changeset that lost the race conflicts as a whole, names the record, and lands nothing:

```
conflict   paper-result t…/t…-r3: expected nothing, found nothing; expected the group to end at 1, found 2
```

Planned again, it takes the next place. The alternative, a position assigned by the server at promotion, was not
taken: the plan file would no longer say what the store will hold, and a retried stage could not be compared
with the first.

- `test_two_changesets_appending_to_one_paper_cannot_take_the_same_position`: two pools planned from one tail.
  The first lands; the second is refused with `expectedTail: 1, actualTail: 2`; re-planned, it lands at 3.
- `test_eight_racing_appends_to_one_paper_leave_one_row_at_each_position`: eight changesets, each appending two
  rows after the same tail, promoted from eight threads at once. Exactly one lands. The seven others each report
  `(expectedTail 0, actualTail 2)`, and the paper holds positions 0, 1, 2 with one row at each.

Phase 0's race of twenty promotions still passes beside these. Under that race the local backend once returned
HTTP 500, "Documents read from or written to the "sequences" table changed while this mutation was being run
and on every subsequent retry". Every operation is idempotent, so the driver now repeats a call that fails with
that text, as it already did for the other contention errors.

### A retried publish of an older edition moved the pointer back

`publish` refuses an edition older than the published one, and says why:

```json
{"ok": false, "moved": false, "reason": "older", "published": 3, "requested": 1}
```

With `expected`, it is a compare-and-set on the pointer the caller saw (`reason: "moved"` when it has changed).
Going back is a separate, deliberate act: `rollback: true`, which must name `expected` and needs the `admin`
scope. `evidence.py cut --publish` always sends the pointer it read.

- `test_publication_moves_forward_and_a_late_retry_cannot_take_it_back`: a late retry of the first publish, the
  same call with a stale `expected`, a forward move from a stale view, a rollback without `expected` (all
  refused, pointer unchanged each time), then a rollback that names what it replaces (moves).
- In the measured run, after three editions: the late publish of edition 1 returned exactly the JSON above.

### Planning a landed pool again under a new key appended its id-less rows twice

The plan now reads what the paper holds (`group`) and the revision each of its own bodies would have (`revs`,
computed by the server, so the driver never implements the hash a second time). A row without an id whose body a
live record of that paper already holds is matched to that record, one to one, so two equal rows match two
records. Only what is left appends.

- `test_planning_a_landed_pool_without_ids_again_under_a_new_key_adds_nothing`: three id-less rows, two of them
  identical, landed and then planned again under a new key. Every row names the record that already holds it;
  promotion writes 0 and the sequence does not move. The same file with a fourth row appends that row alone.

Of the 59,825 result rows in this corpus 9,227 have no id and are keyed by position (`<pmid>/@<n>`). Whether
pool output should always carry ids is still worth deciding; it is no longer a correctness problem.

### A re-import never retired a record the dump no longer held

`evidence.py plan-shadow` reads every live head of the kinds a dump covers and plans three things: nothing for
a record whose body and place are unchanged, a put carrying `expectedHeadRev` for one that is new or changed,
and **a retirement carrying `expectedHeadRev` for every live key the dump lacks**. A dump names the kinds it
covers on its first line, so a kind it does not carry is never retired by its absence.

- `test_a_record_the_dump_no_longer_holds_is_retired_and_leaves_the_next_edition`: four records landed; the
  next dump lacks one and changes another. The plan is one put and one retirement, the head is gone, and the
  retired key is absent from the edition cut afterwards and present in the one before.
- On the whole corpus: see [the retirement run](#resync-retirement-and-restore).

### One bearer token opened every operation

`ONCO_EVIDENCE_TOKENS` is a JSON map from scope to the SHA-256 of a token, or a list of them. **The deployment
holds no token, only hashes**, and a map it cannot parse grants nothing.

| Scope | Opens |
| --- | --- |
| `stage` | `open`, `stage`, `seal`, and what planning reads: `heads`, `live`, `tail`, `group`, `revs`. Never a body |
| `promote` | `promote`, and `publish` forward |
| `export` | `kinds`, `page`, `bodies`, `record`, `heads`, `live` |
| any of the three | `tip`, `changeset`, `history`, `review`, `published`, `edition` |
| `admin` | everything, and alone: `publish` with `rollback`, and the `validate` benchmark |

An unknown token gets 401, a known token without the scope gets 403 with the scope it needs, and an unknown
operation gets 400. Where `ONCO_EVIDENCE_TOKENS` is not set, `ONCO_MIRROR_TOKEN` is the administrator, as before.
Where it is set, the mirror token opens nothing on this route.

- `test_a_token_opens_only_the_operations_of_its_scope`, over HTTP with three clients: a stage token stages and
  seals and is refused `promote`, `page`, `kinds`, `bodies` and `record`; an export token reads and is refused
  `open`, `stage`, `seal` and `promote`, and no head changes; a promote token promotes and publishes and is
  refused `stage` and `page`; none of the three may roll back or run `validate`; a token one character off, and
  64 zeros, get 401.
- Both modes were run on the final code: 34 tests pass with scoped tokens, and 34 pass with one skipped (the
  scope test) with the mirror token alone. With scoped tokens set again, the mirror token got 401.
- On the corpus, from the measured run:

```
stage token:   promote  HTTP 403 {"error":"scope","op":"promote","needs":["promote"]}
stage token:   page     HTTP 403 {"error":"scope","op":"page","needs":["export"]}
stage token:   bodies   HTTP 403 {"error":"scope","op":"bodies","needs":["export"]}
export token:  stage    HTTP 403 {"error":"scope","op":"stage","needs":["stage"]}
export token:  promote  HTTP 403 {"error":"scope","op":"promote","needs":["promote"]}
promote token: stage    HTTP 403 {"error":"scope","op":"stage","needs":["stage"]}
promote token: page     HTTP 403 {"error":"scope","op":"page","needs":["export"]}
```

`author` on a changeset is still text the caller supplies. A scope says what a token may do, not who holds it.

## 2. The argument graph in a shadow edition

### Ten kinds

Phase 0's plan named four kinds. Covering all eight fingerprint lines takes ten, because the lines also hash
the decision models, the collections each slice lists and in what order, and the enrolment envelopes the
assembler attaches to cohorts after it has parsed them.

| Kind | Records | Body bytes | Largest | Group and place | Key |
| --- | --- | --- | --- | --- | --- |
| `paper-result` | 59,825 | 68,990,994 | 45,321 | paper, position in it | `<pmid>/<id>`, or `<pmid>/@<n>` without an id |
| `claim` | 25,140 | 17,635,435 | 11,215 | slice, position in its `claims` | `<slice>/<id>` |
| `binding` | 24,749 | 7,857,436 | 996 | slice, position | `<slice>/<result>` |
| `defeater` | 24,422 | 8,207,719 | 1,477 | slice, position | `<slice>/<id>` |
| `cohort` | 5,967 | 927,713 | 810 | slice, position | `<slice>/<id>` |
| `model-input` | 919 | 212,993 | 583 | slice, position | `<slice>/<id>` |
| `consumer` | 141 | 19,760 | 654 | slice, position | `<slice>/<tool>#<card>` |
| `decision-model` | 77 | 682,112 | 19,310 | slice, position | `<slice>/<id>` |
| `slice` | 72 | 6,624 | 92 | none, position in the registry | the slice's name |
| `cohort-protocol` | 23 | 15,269 | 2,065 | none, position | `<trial>/<first cohort>` |
| **All** | **141,335** | **104,556,055** | | | |

A `slice` record's body is the list of collections the slice has, in the slice's own order. The largest group
is 1,888 records (the defeaters of `glioblastoma-mgmt`); the store refuses to plan a pool against a group of
more than 4,000. Every body is checked inside Convex by its kind's schema at staging, and a row that fails
stages nothing (`test_the_argument_graph_kinds_are_checked_by_their_own_schemas`). All 141,335 passed.

### Why the schemas are pre-bundled

Phase 0 imported `src/lib/paper-result.ts` into a Convex function unchanged. The same does not work for the
graph: `src/lib/reasoning/argument.ts` and `decision.ts` hold the schemas and also the analysis, and the
analysis reaches `patient-safety.ts`, which reaches the entity graph and so all of `src/data`. Bundled as it
stands, the import is 2,160 files and 174,668,124 bytes of JavaScript.

`src/lib` decides what a page shows, so splitting those modules is a product change and was not made here.
Instead `scripts/convex/build-graph-schema.mjs` bundles the schemas with `patient-safety.ts` replaced by a stub
whose five exports throw if anything reads them, and writes one module of 195,878 bytes. Its header records the
SHA-256 of each of the 13 source files it was built from. `build-graph-schema.mjs --check` fails when any has
changed, the Modal dump runs that check, and `phase3.py` refuses to start on a stale bundle. The deployment does
not check it for itself. See decision E.

That was the code this phase measured. The bundle, its build script, the stub and the check have since been
deleted: see [Decision E, taken](#decision-e-taken-the-bundle-is-gone).

### The measured run

`phase3.py`, one client, one laptop, an empty local deployment. 302 s from start to finish, 2,336 calls.

| Step | Rows | Time | Calls |
| --- | --- | --- | --- |
| Read the dump (16.3 MB gzipped) | 141,335 | 0.32 s | |
| Plan it against an empty store | 141,335 puts | 0.35 s | |
| Stage and seal, 500 rows or 1 MiB a call | 141,335 rows, 141,266 distinct bodies | 85.1 s | 283; 7.6 s of timed work inside the mutations, slowest call 47.5 ms |
| Stage it again | 0 written, 141,335 already there | 33.3 s | 283 |
| Promote, 2,000 rows a page, check then apply | 141,335 | 66.4 s | 142; slowest page 436 ms |
| **Import** (stage and promote) | **141,335** | **152 s** | |
| **Export the edition**, twice, compared (134,171,344 bytes) | 141,335 | **14.3 s and 14.2 s** | |
| Compare the edition with the dump, record for record | 141,335 | 1.6 s | |
| Materialise the two files the rebuild reads | 59,825 results; 81,415 graph members | 2.0 s | |
| Convex's own `convex export` to a ZIP (87.0 MB) | 565,314 documents | 8.1 s | |

No refusal, no conflict, and no transaction limit reached.

**Edition 1** holds 141,335 rows in ten files: manifest `44d8aee6…5f68`, content `80abefd5…607b`. Both exports
gave the same hashes. So did a trial run earlier the same day, on a deployment wiped in between, from a dump
taken locally at `1529bd1cc` rather than on Modal: the same manifest hash, the same content hash, and the same
SHA-256 for each materialised file (`6d3674ee…2542` for the results, 69,077,834 bytes; `97b65a72…9a04` for the
graph, 35,648,110 bytes).

| Table | Documents | Bytes as exported JSON |
| --- | --- | --- |
| `bodies` | 141,267 | 138,337,475 |
| `revisions` | 141,341 | 55,046,825 |
| `staged` | 141,341 | 53,350,726 |
| `heads` | 141,335 | 51,190,339 |
| `changesets`, `dataEditions`, `sequences` | 3, 3, 2 | 1,967 |
| `_tables`, Convex's own | 22 | 726 |
| **Total** | **565,314** | **297,928,058** |

These are the counts at the end of the run, after the two small changesets below. The local backend's SQLite
file was 955,736,064 bytes. Phase 0's raw-row copy (decision B) was not loaded, so the two totals are not
comparable line for line: Phase 0 held 119,474 heads of results in two forms, and this holds 141,335 heads of
results and graph in one.

### Parity: eight lines, compared four ways

The comparison has the same three strengths as in Phase 0.

1. **Record for record.** `evidence.py compare-dump`: the edition holds the dump's 141,335 records under the same
   keys, groups and places, each with the same SHA-256 of its canonical JSON. 0 missing, 0 extra, 0 differing.
2. **File for file.** The two materialised files hash the same from two separately built deployments.
3. **End to end.** The two files were sent to Modal and the corpus was rebuilt from them alone by
   `phase3-rebuild.ts`: slices parsed by their schemas, `argumentData`, `decisionModels`, `citableResults` and
   the argument graph assembled as `src/data/reasoning/index.ts` assembles them, and all eight lines hashed by
   the identity script's own function.

`git.json` holds git's eight lines in three forms. **As printed**: what `ingestion-identity.ts` prints today;
the dump job and a separate run of the script itself agree on all eight. **Through the schemas**: the corpus
after a round trip through JSON, parsed again, with every object's keys in the order git has them. **Normal**:
the same, but with every object's keys sorted before the parse, which is what a stored body is.

| Line of `ingestion-identity.ts` | Git, as printed | Git, through the schemas | Git, normal | **Rebuilt from the edition** | |
| --- | --- | --- | --- | --- | --- |
| `argumentData` | `33dda202…bab3` | `7f2df22a…e77e` | `178d6cf0…e810` | **`178d6cf0…e810`** | = normal |
| `decisionModels` | `19af1010…478c` | `3066ba37…b3ee` | `3066ba37…b3ee` | **`3066ba37…b3ee`** | = normal, = through the schemas |
| `citableResults` | `aa965098…b2ac` | `e37aafeb…91d5` | `e37aafeb…91d5` | **`e37aafeb…91d5`** | = normal, = through the schemas |
| `paperResults` | `036efbb8…49d6` | `797b9aed…8f60` | `797b9aed…8f60` | **`797b9aed…8f60`** | = normal, = through the schemas |
| `argumentGraph` | `333b2a89…7b47` | `62b4b697…b389` | `a5541a62…e5bd` | **`a5541a62…e5bd`** | = normal |
| `namedSlices (insertion order)` | `866e6098…452b` | `53797c66…7e5b` | `b17b8ac8…655c` | **`b17b8ac8…655c`** | = normal |
| `namedSlices (sorted keys)` | `7d314d59…0eb3` | `63302c20…8ab7` | `63302c20…8ab7` | **`63302c20…8ab7`** | = normal, = through the schemas |
| `built (all but the insertion-order slices)` | `57eb770b…cb7c` | `aa1430e9…f7c0` | `c0aed24e…79fc` | **`c0aed24e…79fc`** | = normal |

**8 of 8 match git's normal form. 4 of 8 also match git through the schemas. 0 of 8 match the line printed
today.** Counts from the rebuild: claims 25,140, bindings 24,749, defeaters 24,422, cohorts 5,967, consumers
141, inputs 919, decision models 77, slices 72, papers 2,079, results 59,825, each equal to git's.

Why the columns differ, and what each difference is:

- **As printed against through the schemas: keys present with the value `undefined`.** The fingerprint tells
  such a key from an absent one on purpose, and JSON cannot carry it. There are 23,198 in the raw slices, 21,058
  in `argumentData`, 2 in `decisionModels` and 64 in `paperResults`. Phase 0 found the 64, and also the result
  rows written after their final parse. No line as printed can be reproduced by any store of JSON. This is
  decision A, now eight lines wide. How much of the difference on the graph lines is this cause alone was not
  separated out.
- **Through the schemas against normal: one field keeps the key order it is given.** Everywhere else, a parsed
  object comes back in its schema's own key order whatever order the input was in. The exception is
  `applicability` on a claim's evidence line: it is a `z.record`, a map from a free-text key to a note, and a
  record has no order of its own to return. **1,413 of the 25,140 claims** come out of the schema differently when
  their keys are sorted first, every one of them in `claims.evidence[].applicability`; in the other six
  collections and in all 59,825 results, none does. Canonical JSON sorts keys, so an edition returns those notes
  in alphabetical order of their keys. No value differs.
- This one is visible to a reader: `src/components/LineageDrawer.tsx` line 121 prints the notes with
  `Object.entries(l.applicability)`, in key order. A site built from an edition would show the same notes on
  those claims in a different order. See decision D.

So Phase 0's statement that "a loader that skips the schema parse breaks parity" holds for the graph too, and
is not enough for it: the parse makes order irrelevant everywhere except in that one map.

### Resync, retirement and restore

The same deployment, after edition 1 was published.

| Step | Plan | Result |
| --- | --- | --- |
| The same dump again | 4.9 s to read 141,335 live heads; 0 rows | No changeset is opened. The sequence stays 1 |
| A dump lacking one result and one claim, with one defeater's statement edited | 0.7 s; 1 put, 2 retirements | Staged in 0.09 s, promoted in 0.03 s as sequence 2. Edition 2: 141,333 rows, content `10bd349d…0963`. Both removed keys are absent from it. `compare-dump` against the modified dump: 0 differ |
| The first dump once more | 4.9 s; 3 puts | Sequence 3. Edition 3: 141,335 rows, **content `80abefd5…607b`, the same as edition 1**. Its manifest hash differs, because a manifest names its sequence |

The two records removed were `claim tnbc-residual/no-reported-rct-adjuvant-adc-in-residual-tnbc` and
`paper-result 2049749/tet-adoc-response`, chosen by the script and removed only from a copy of the dump. Each
one's `history`, read after the retirement, is a put at sequence 1 and a retirement at sequence 2.
The plan that took 0.7 s followed a plan with no write between them, and the two that took 4.9 s each followed
a promotion; the deployment's query cache is the likely reason, and it was not investigated.

Content addressing is what makes a shadow step after every integration cheap: the import wrote 141,266 bodies,
and the two later changesets wrote one more between them.

## 3. A changeset reviewed as a diff

`evidence.py diff KEY` prints the receipt, then one block a record the changeset changes: what it does (`add`,
`change`, `move`, `retire`), both revisions, where it landed, whose revision it replaced, and a unified diff of
the two bodies as indented JSON with sorted keys. It reads `review` for the staged rows with the revision each
replaced, and `bodies` for both sides, so it needs the `export` scope. It works on a changeset that is sealed,
promoted or conflicted, and its diff does not move when later changesets land on the same records. `--stat` prints the
receipt alone, `--limit N` the first N records, `--full` whole lines instead of the changed part of a long one,
and `--json` the rows for a tool.

From the measured run (`evidence.py --as export diff cs-shadow-3-f0ee1e397bd5`; the two retirements also print
the whole retired body, 53 and 21 lines, cut here):

```
changeset  cs-shadow-3-f0ee1e397bd5
author     shadow
schema     f0ee1e397bd5cf58143043910c694b83351f97b2
state      promoted at sequence 2 (3 of 3 rows written)
rows       3: 1 changed, 2 retired
invalid    0 recorded as failing a schema that is not enforced

retire claim tnbc-residual/no-reported-rct-adjuvant-adc-in-residual-tnbc  [e2c4fa6ff730 -> nothing]  landed at sequence 2
  replaces the revision of cs-shadow-1-f0ee1e397bd5 by shadow at sequence 1
  @@ -1,53 +0,0 @@
  -{
  - "id": "no-reported-rct-adjuvant-adc-in-residual-tnbc",
  ...

change defeater tnbc-residual/foxc1-points-both-ways  [b61c84563742 -> 22188072aa1b]  landed at sequence 2
  replaces the revision of cs-shadow-1-f0ee1e397bd5 by shadow at sequence 1
  @@ -6,3 +6,3 @@
    "kind": "rebutting",
  - "statement": …no benefit, SYSUCC-001's FOXC1-high result should not exist.",
  + "statement": …no benefit, SYSUCC-001's FOXC1-high result should not exist. [phase 3 test revision]",
    "status": "open",

retire paper-result 2049749/tet-adoc-response  [01a98898faca -> nothing]  landed at sequence 2
  replaces the revision of cs-shadow-1-f0ee1e397bd5 by shadow at sequence 1
  @@ -1,21 +0,0 @@
  -{
  - "assessment": "During treatment",
  ...
```

The edit to that defeater was made by the test, in a copy of the dump, and was reverted by the restore step.

- Offline: the receipt and diff of a fake changeset are rendered and compared as text, and a long replaced line
  is trimmed to the part that changed with its field name kept.
- `test_a_changeset_is_reviewed_as_a_diff_beside_its_receipt`: an add, a change, a retirement and a row that
  changes nothing, reviewed while sealed, again after promotion, and again after a later changeset has replaced
  one of the records. The three reviews differ only in where each record is said to have landed.
- A conflicted changeset's review names each conflict, with the tail it expected and the tail it found.

## Known limits of this code

- **Changed after the measured run.** `phase3-rebuild.ts --out` did not create its output directory, so the
  first rebuild on Modal printed all eight matching lines and then exited 1 writing its summary; it now creates
  the directory and the third Modal run repeated it: the same eight lines, exit 0. One live test left two sockets open and now closes them, and
  its token "one character off" could have equalled the real one once in sixteen runs. None of the three changes
  a function the deployment runs.
- **A plan is not one snapshot.** `live` reads the heads of a kind a page at a time. A promotion that lands
  between two pages gives the plan a mixed view. That cannot write a wrong record, because every put and
  retirement carries the revision it expects and every append its tail, so the stale plan conflicts; it has to
  be planned again.
- **A lost append is not retried for the author.** It conflicts and is planned again. Two pools that append to
  the same paper at the same time will do this once.
- **The rebuild repeats the assembler by hand.** `assemble` in `phase3-lib.ts` mirrors the last sixty lines of
  `src/data/reasoning/index.ts`, and the dump imports `cohortProtocols` from the one module that defines them
  today. If either drifts, the eight-line comparison fails, which is the right failure, and the mirror must then
  be brought back into step. The rebuild also takes the cancer hierarchy from git's entities, which are out of
  the proposal's scope.
- **The deployed schema bundle is checked by the driver, not by the deployment.** Since decision E there is no
  bundle and no check. What is left of this limit is under
  [Decision E, taken](#decision-e-taken-the-bundle-is-gone).
- `history` returns at most 200 revisions of one record. Pool planning refuses a group of more than 4,000 live
  records; the largest today is 1,888.
- The driver still writes to loopback only. Scopes are the precondition for a hosted run, not the run.
- Not measured, as in Phase 0, because each needs a cloud deployment: concurrent-mutation and write-throughput
  limits, metered I/O, network latency. Not started: the loader that reads an edition (a product change), build
  parity beyond fingerprints (`build:api` bytes, Ask rankings, sample pages), the recovery drill into an empty
  deployment, and `changes.ndjson`.

## Phase 0's plan for Phase 3, after 3A

| Step | Status |
| --- | --- |
| 1. Normalise git's corpus | Open: decision A, now covering all eight lines, and decision D |
| 2. Carry the argument graph | Done here |
| 3. Shadow every integration, with retirements | The mechanism is done and measured once. Running it after each integration is not wired |
| 4. Materialise and load | Both files materialise. The loader is not written |
| 5. Build parity beyond fingerprints | Not started |
| 6. The review surface | Done here |
| 7. Scopes before a cloud deployment | Done here |
| 8. Repeat on a cloud deployment, recovery drill | Not started |
| 9. Cut over | Not started |

## Decisions the owner still has to make

A, B and C from Phase 0 are unchanged and still open. A is larger than it looked: bringing git to its normal
form means removing 23,198 keys that are present with the value `undefined` from the slices as well as 64 from
the results.

New from Phase 3A:

- **D. The order of applicability notes.** 1,413 claims list their notes in an order the store does not keep,
  and the lineage drawer prints them in that order. Either give the notes an order that does not depend on how
  the object was written (sort them in the schema or where they are printed, which changes what a reader sees
  on those claims once and is a product change), or store them as a list (a schema change), or accept that an
  edition returns them sorted and define parity on the normal form, as this phase did. Until one is chosen, a
  site built from an edition differs from the site built from git in the order of those notes and in nothing
  else that the fingerprints can see.
- **E. Give the schemas a module of their own.** If `src/lib/reasoning` kept its Zod schemas apart from the
  analysis that reaches the corpus, Convex could import them as it imports `paper-result.ts`, and the generated
  bundle, its stub and its freshness check would all go. It is a product-classified change with no change in
  behaviour, so it needs the owner's word. **Taken**: see below.
- **F. Who holds which token.** The scopes exist. Which agent or person gets `stage`, which gets `promote`,
  and whether `promote` and `export` are ever the same holder, is policy and is not decided by the code.

## Decision E, taken: the bundle is gone

*15 December 2026, on `29e9ded65`, which holds [Phase 3B](PHASE-3B.md). Nothing was pushed or deployed, and the
shared local Convex on ports 3210 and 3211 was not used.*

`2a4cc8b2f` gave the Zod schemas modules of their own: `src/lib/reasoning/schemas.ts`, over `argument-schema.ts`
and `decision-schema.ts`, with nothing of the analysis in them. `convex/graphSchema.js` now imports that file as
`kinds.js` has imported `paper-result.ts` since Phase 0, so a field added to a schema reaches the deployment at
its next push with nothing to rebuild.

Deleted: `convex/lib/graphSchemaBundle.js` (196,595 bytes, checked in), `scripts/convex/build-graph-schema.mjs`,
`scripts/convex/graph-schema-entry.ts`, and `schema_bundle_stale` in `evidence.py` with its four callers
(`plan-shadow` in `evidence.py`, `sync` and `restore` in `shadow_sync.py`, and `phase3.py`).

**What Convex's bundler does with the import.** It follows it out of `convex/` without complaint. The push holds
eight files of `src/lib` (`paper-result.ts`, `effect-time.ts`, and `schemas.ts`, `argument-schema.ts`,
`decision-schema.ts`, `inferences.ts`, `intervention.ts` and `situation.ts` of `reasoning`) and none of
`src/data`. It is 891,563 bytes of JavaScript in 28 modules; with the generated bundle it was 977,960 in 30
(`convex dev --once --debug-bundle-path`, both measured on this commit).

**The one change under `src`.** `argument-schema.ts` and `schemas.ts` imported `@/lib/paper-result`. Convex's
bundler resolves that alias, because it reads the `tsconfig.json` nearest each file. Convex's own typecheck does
not: `tsc --noEmit -p packages/convex-mirror/convex/tsconfig.json` stopped on

```
src/lib/reasoning/argument-schema.ts(2,48): error TS2307: Cannot find module '@/lib/paper-result' or its corresponding type declarations.
src/lib/reasoning/schemas.ts(8,76): error TS2307: Cannot find module '@/lib/paper-result' or its corresponding type declarations.
```

Both now import `../paper-result`, and that typecheck exits 0 with `convex/tsconfig.json` unchanged. Nothing else
under `src` was touched. (`convex dev --typecheck enable` cannot run that check in this package, which does not
install `tsc`: it stops on "No `tsc` binary found". The documented start disables it.)

**What Node does with it.** Node does not load the import as it stands: the schema modules are TypeScript with
extensionless imports. So `test/graph-schema.test.mjs` bundles `kinds.js` and `graphSchema.js` with esbuild, as
Convex does, and reads what the bundle was made from before it runs it. It fails if any file of `src/data` or
`src/components`, `patient-safety.ts`, `argument.ts` or `decision.ts` is among the inputs, if a `@/` import is,
or if a kind's schema is not the very object `schemas.ts` exports. `src/lib/reasoning/schemas.test.ts` holds the
same line from the other side. Still 15 Node tests, 3 of them these.

**What is no longer checked.** The old check compared the bundle with the checkout, never with the deployment,
so a deployment pushed from an older checkout passed it then and is unchecked now. `convex dev` pushes again
when a schema file under `src` changes (observed: touching `decision-schema.ts` pushed once). A deployment left
without `convex dev` running holds the schemas of its last push, and nothing reports that.

**Measured.** An anonymous local deployment in a scratch project directory on ports 3610 and 3611, stopped and
deleted afterwards.

- `ONCO_EVIDENCE_TEST=1 python3 -m unittest discover -s packages/convex-mirror -p "test_evidence.py"`: 36 run,
  35 pass, 1 skipped (the recovery drill, which needs a second deployment). 11.9 s.
- The whole corpus of this commit through `shadow_sync.py sync`: 143,278 records staged, each checked inside
  Convex by its kind's schema, none refused (61,694 `paper-result`, 25,162 `claim`, 24,771 `binding`, 24,444
  `defeater`, 5,975 `cohort`, 919 `model-input`, 141 `consumer`, 77 `decision-model`, 72 `slice`, 23
  `cohort-protocol`), and the 86 records the live tests had left were retired. The exported edition is the dump record
  for record: 0 missing, 0 extra, 0 differing. 202 s, 906 calls. The eight fingerprints were not rebuilt.
- Modal, one batch: `npm run typecheck` exit 0, `npm run lint` exit 0 (40 warnings, none in these files, no
  errors), `schemas.test.ts` and `paper-results-import-order.test.ts` 2 of 2, the dump, and the 15 Node tests on
  Linux.

Traces on the machine that ran this: `~/.onco-convex/decision-e-run1/receipt.json` and the Modal run
`~/.onco-modal/traces/20261215-225514-t3-convex-retire-graph-schema-bundle-modal-42ff`.
