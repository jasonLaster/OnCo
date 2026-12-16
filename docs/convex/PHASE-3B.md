# Convex Phase 3B: a shadow integration in one command, a recovery drill, and parity beyond the fingerprints

> Historical record, 15 December 2026. Current reference: [Convex in OnCo](README.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](CUTOVER.md).

*15 December 2026. The base was `5e63610cb`, which holds [Phase 3A](PHASE-3.md). Git stays authoritative, and
nothing the site reads was changed: no file under `src/` was touched, nothing was pushed or deployed, and the
shared local Convex on ports 3210 and 3211 was not used. Nothing left this machine except two Modal runs of
repository code.*

Phase 3A ended with the mechanism of a shadow integration measured once by hand, no recovery drill, and parity
shown only by eight fingerprints. This phase takes those three.

The routine after a wave, and the ledger of real wave-to-wave integrations, are in [SHADOW-RUNBOOK.md](SHADOW-RUNBOOK.md).

| | Milestone | Result | |
| --- | --- | --- | --- |
| 1 | A shadow integration as one idempotent command, with a receipt | `shadow_sync.py sync`. A first sync of 141,335 records, a second that writes nothing, then the next commit landing as 889 added records and nothing else | Done |
| 2 | Recovery drill: an exported edition restored into an empty deployment (plan step 8, on a local deployment) | `shadow_sync.py restore`. 142,224 records in 10 kinds, the same content hash, 0 missing, extra or differing, the same two materialised files byte for byte, 8 of 8 fingerprints | Done locally. A cloud deployment is still the owner's to open |
| 3 | Parity beyond the fingerprints (plan step 5, cutover test 4), without a loader | `phase3-parity-surfaces.ts`. 14 surfaces, 14 identical between the edition and git's normal form; 10 of them also byte-identical to git as it stands, and the other 4 differ only in order. A deliberately edited edition differs on all 14 | Done for what can be run without a loader |

Two anonymous local deployments were used, on ports 3410/3411 (the source) and 3510/3511 (the recovery target).
Both had scoped tokens enabled, were wiped before the measured run and were stopped afterwards. They held result
rows and the argument graph: no file from `research/paper-archive` was read.

## What was built

In `packages/convex-mirror`. No function the deployment runs was changed, and no table.

- `shadow_sync.py`: three commands.
  - `sync DUMP.tsv.gz --out DIR`: plan against the live heads with a retirement for each record the dump lacks,
    stage, seal, promote, review the changeset as a diff, cut the edition, publish it forward, export it, compare
    the export with the dump record for record, materialise the two files a rebuild reads, and (with `--rebuild`
    or `--rebuilt FILE`) compare the eight fingerprints with git's. It writes `DIR/receipt.json`.
  - `restore EDITION_DIR --config TARGET.json --out DIR`: put an exported edition into an empty deployment, cut
    an edition there, and compare the two record for record and file for file.
  - `delta OLD.tsv.gz NEW.tsv.gz`: what the second dump changes in the first, from the two files alone. It is
    the answer a sync's diff is checked against.
- `phase3b.py`: the measured run below, start to finish, against two empty deployments.
- `evidence.py --config FILE`: any command against another deployment's saved site and tokens.
- `scripts/convex/phase3-rebuild.ts --out` now also records the SHA-256 of the two files it read, so a receipt
  can refuse fingerprints that were rebuilt from another edition's files.
- `scripts/convex/phase3-parity-surfaces.ts`: the parity proof of section 3. Read-only.
- Tests, from the repository root: `python3 -m unittest discover -s packages/convex-mirror -p "test_*.py"` runs
  56 (13 belong to the mirror, the ledger and the ops tables; 25 run offline, 7 of them new in
  `test_shadow_sync.py` against an in-memory deployment; 18 are live, 2 of them new in the class `Recovery`).
  The live tests need `ONCO_EVIDENCE_TEST=1` and empty throwaway deployments, and all 36 of `test_evidence.py`
  passed there in 14.4 s with none skipped, on the final code.
  `node --test packages/convex-mirror/test/*.test.mjs` runs 15, as before.

### The receipt

`receipt.json` is one line of canonical JSON, format `onco-shadow-receipt-v1`. It holds the commit, the SHA-256
and row count of the dump, the changeset (its key, what it does by kind, rows staged and written, the sequence it
landed at, and the SHA-256 of the diff file written beside it), the edition (sequence, rows, bytes, manifest
hash, content hash, whether this run recorded it), the publication (previous and current), the comparison with
the dump (missing, extra, differing), the two materialised files' hashes, the eight fingerprints each beside
git's, the seconds each step took, and `ok`. The exit code is 0 only when `ok` is true. A restore writes
`onco-restore-receipt-v1` with the same parts and the source edition's hashes.

### What makes a second run write nothing

- **The plan is made against the store.** `plan-shadow` reads the live heads and emits a row only where a body,
  a group or a position differs, and a retirement only for a live record the dump lacks. The same dump against
  the same store plans zero rows, and then no changeset is opened at all.
- **The changeset key is the plan.** `cs-shadow-<commit, 12 hex>-<plan hash, 12 hex>`, where the plan hash is
  over every row's kind, key, operation, body revision, expected head, group and position. A run that died after
  opening its changeset plans the same rows, derives the same key and continues it: stage is idempotent by row,
  seal and promote by key.
- **An edition is recorded once a sequence.** If the tip already has an edition, the run exports it once and
  checks the export against the recorded hashes in place of cutting it again.
- **Publication only moves forward**, with the value the run read as its compare-and-set (Phase 3A).

A run that stops between two steps is finished by the next run of the same command. Four such stops (at seal,
at promote, at recording the edition and at publish) are tested offline against the in-memory deployment. They
were not provoked against a live one.

A changeset of at most 5,000 rows (`--diff-rows`) has its diff written beside the receipt, and the run stops if
what the deployment returns for review is not what was planned. A larger one is named in the receipt with the
command that prints it.

## How to repeat it

```sh
cd packages/convex-mirror && npm ci
# The source deployment, as in Phase 3A, with scoped tokens saved to .convex/onco-evidence.json
CONVEX_AGENT_MODE=anonymous ./node_modules/.bin/convex dev --local-cloud-port 3410 --local-site-port 3411 \
  --typecheck disable --codegen disable --tail-logs disable          # leave running
./node_modules/.bin/convex env set ONCO_EVIDENCE_TOKENS \
  "$(ONCO_EVIDENCE_SITE=http://127.0.0.1:3411 python3 evidence.py tokens)"

# The recovery target. A local deployment keeps its state in <project>/.convex/local, so a second one needs a
# second project directory: a copy of packages/convex-mirror (convex/, package.json) under a scratch directory
# whose src and node_modules are links to this checkout's, started on 3510 and 3511 the same way. Save its site
# and tokens to packages/convex-mirror/.convex/onco-evidence-restore.json (ignored by git, mode 0600).

# Two dumps, one a commit (Modal; 151 s and 3,685 MB for the newer one)
onco_modal.py run --worktree "$PWD" \
  --cmd "dump=npx tsx scripts/convex/phase3-dump.ts phase3-out" \
  --pull phase3-out/dump.tsv.gz --pull phase3-out/git.json

# One shadow integration
python3 packages/convex-mirror/shadow_sync.py sync dump.tsv.gz --git git.json --out <dir> --rebuild

# The whole measured run: old, old again, new, new again, restore, restore again (local; 8 min 49 s)
python3 packages/convex-mirror/phase3b.py --old old.tsv.gz --old-git old.git.json --old-commit <sha> \
  --new new.tsv.gz --new-git new.git.json --new-commit <sha> \
  --target packages/convex-mirror/.convex/onco-evidence-restore.json --out <dir> --rebuild

# Parity beyond the fingerprints, on the two files a sync leaves in <dir> (Modal; three jobs side by side)
npx tsx scripts/convex/phase3-parity-surfaces.ts <dir>/graph.materialised.json.gz \
  <dir>/paper-results.materialised.json.gz --only ask --out ask.json      # then decisions, then payloads
```

Both deployments must be empty before `phase3b.py` or the live tests: stop the backend, delete
`.convex/local` in its project directory, start it and set the token hashes again.

Traces on the machine that ran this: `~/.onco-convex/phase3b-run1/` (`results.json` holds every figure of
sections 1 and 2; each step's directory holds its `receipt.json`, the manifest of its edition, its two
materialised files and, for the wave, `diff-cs-shadow-5e63610cbd8f-83b740303d91.txt`; the manifests of edition 2
and of the restored edition; the two `git.json` files) and the Modal runs under
`~/.onco-modal/traces/`:

- `20261215-220448-t3-convex-phase-3b-shadow-sync-parity-modal-74e3`: typecheck and lint, the dump at
  `5e63610cb`, and the parity script given an edition one integration behind.
- `20261215-222430-t3-convex-phase-3b-shadow-sync-parity-modal-8704`: typecheck and lint on the final code, the
  parity script on the edition of `5e63610cb`, and its eight fingerprints rebuilt on Linux.

In both, typecheck and lint exit 0: lint with 41 warnings in the first, one of them an unused constant in the
new script, and 40 in the second after it was removed, none in these files, and no errors. Estimated cost $0.26
and $0.23. A third run was allowed and not needed. The exported `.ndjson` files and the copies of the dumps
were deleted after the run.

## 1. A shadow integration in one command

### Two commits

The older dump is the one Phase 3A measured: its branch at `f0ee1e397`, 141,335 records, SHA-256
`d9b9af13…6900`. The newer is `5e63610cb`, the tip of main after that branch was merged: 142,224 records,
`7702100c…e34b`, taken on Modal in 151 s. Between them main gained ingestion waves 54 and 55.

`shadow_sync.py delta` on the two files, before anything was written anywhere:

| Kind | Added | Changed | Moved | Retired |
| --- | --- | --- | --- | --- |
| `paper-result` | 869, in 16 papers | 0 | 0 | 0 |
| `claim`, `binding`, `defeater` | 6 each, in the slice `metastatic-her2` | 0 | 0 | 0 |
| `cohort` | 2, in the same slice | 0 | 0 | 0 |
| **All** | **889, in 20 groups** | **0** | **0** | **0** |

### The measured run

`phase3b.py`, one client a scope, one laptop, both deployments empty at the start. 8 min 49 s from start to
finish, every step `ok`, no expectation failed.

| Step | Changeset | Rows written | Sequence | Edition | Time |
| --- | --- | --- | --- | --- | --- |
| Sync `f0ee1e397` into the empty store | `cs-shadow-f0ee1e397bd5-a012a9e3f183` | 141,335 | 1 | 1, recorded | 201.2 s |
| The same again | none opened | 0 | 1 | 1, not recorded again | 23.1 s |
| Sync `5e63610cb` | `cs-shadow-5e63610cbd8f-83b740303d91` | 889 | 2 | 2, recorded | 51.7 s |
| The same again | none opened | 0 | 2 | 2, not recorded again | 23.6 s |

Where the time went, in seconds:

| | Read | Plan | Stage and seal | Promote | Review | Export | Compare with the dump | Materialise | Rebuild and fingerprint | Calls |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| First sync | 0.31 | 0.36 | 87.07 (283 calls) | 67.67 | not printed, see below | 28.68 (twice, compared) | 1.55 | 1.94 | 13.29 | 896 |
| Again | 0.32 | 5.01 | 0 | | | 14.22 (once) | 1.54 | 1.96 | not run | 308 |
| The next commit | 0.31 | 4.96 | 0.63 (2 calls) | 0.38 | 0.35 | 29.18 (twice, compared) | 1.54 | 1.96 | 12.25 | 548 |
| Again | 0.32 | 4.79 | 0 | | | 14.95 (once) | 1.56 | 1.96 | not run | 315 |

A plan against a full store reads 141,335 or 142,224 heads, which is the 5 s. The export is what a routine
integration costs: 29 s of the 52, because cutting an edition exports it twice and compares the two.

**Edition 1** is the edition Phase 3A cut from the same dump on another day and another wiped deployment: 141,335
rows, 134,171,344 bytes, manifest `44d8aee6…5f68`, content `80abefd5…607b`, and the same two materialised files
(`6d3674ee…2542`, `97b65a72…9a04`). **Edition 2**: 142,224 rows, 135,645,023 bytes, manifest
`4ea7cc78a51e85b8149b8f572dead54932e05c05de47230ed7b51a11fe2306d5`, content
`3dbf79e640c5c0a76e6a141119ddd0f82d70f57d2ce62cf6763a84010b06d281`, its parent edition 1. Publication moved
from nothing to 1, then from 1 to 2, and stayed on each repeat.

In all four runs the export compared with the dump gave 0 missing, 0 extra and 0 differing.

### The second run

The receipt of each repeat was checked for eight things, and all eight held both times: no changeset, nothing
staged, nothing written, the same sequence, the same edition by manifest hash, the edition not recorded again,
the publication not moved, and the same two materialised files by SHA-256. 141,335 and then 142,224 records were
reported unchanged.

### The wave as a diff

The changeset for `5e63610cb` holds 889 rows, and the review the deployment returns for it holds the same 889
records, each an addition: the set of (kind, key, what it does) in the review equals the set `delta` computed
from the two dump files, and the driver fails if it does not. All 889 landed at sequence 2, with 141,335
records untouched. The diff file is 38,222 lines, SHA-256 `1982a716…cd99`. It begins:

```
changeset  cs-shadow-5e63610cbd8f-83b740303d91
author     shadow
schema     5e63610cbd8fd289b0cd048e7e91c3c729f2ddd1
state      promoted at sequence 2 (889 of 889 rows written)
rows       889: 889 added
invalid    0 recorded as failing a schema that is not enforced

add binding metastatic-her2/p387-tdxd-her2bc54-ild-any  [nothing -> 5b0fb5489a3d]  landed at sequence 2
  @@ -0,0 +1,17 @@
  +{
  + "comparatorKind": "none",
  + "endpoint": "adverse-event",
  + "intervention": [
  +  "trastuzumab-deruxtecan"
  + ],
```

It holds 889 lines beginning `add` (869 `paper-result`, 6 `claim`, 6 `binding`, 6 `defeater`, 2 `cohort`) and
none beginning `change`, `move` or `retire`. The first sync's changeset is not printed in full: its receipt
names the command that prints it (`evidence.py diff KEY --limit N`).

### Fingerprints

Rebuilt by `phase3-rebuild.ts` from each edition's two files and compared with the `git.json` its dump job
wrote. The receipt refuses a rebuild whose recorded input hashes are not this edition's files.

| Line | Edition 1 (`f0ee1e397`) | Edition 2 (`5e63610cb`) |
| --- | --- | --- |
| `argumentData` | `178d6cf0…e810` | `5cb8c82e…f4a4` |
| `decisionModels` | `3066ba37…b3ee` | `3066ba37…b3ee` |
| `citableResults` | `e37aafeb…91d5` | `763a9f10…b6f0` |
| `paperResults` | `797b9aed…8f60` | `29feaa9f…f5db` |
| `argumentGraph` | `a5541a62…e5bd` | `829bd7d2…b097` |
| `namedSlices` (insertion order) | `b17b8ac8…655c` | `6c55186b…5432` |
| `namedSlices` (sorted keys) | `63302c20…8ab7` | `f20a9802…560f` |
| built (all but the insertion-order slices) | `c0aed24e…79fc` | `37d609bf…43db` |

All 8 match git's normal form for both editions; 4 of them also match git in its own key order, and none
matches the line `ingestion-identity.ts` prints, for the reasons Phase 3A gives (decisions A and D). The decision
models did not change between the two commits and their line did not move. Edition 2 rebuilt on Modal (Linux,
Node 22, 57 s) printed the same eight lines from files with the same two hashes. It holds 25,146 claims,
24,755 bindings, 24,428 defeaters, 5,969 cohorts, 141 consumers, 919 inputs, 77 decision models, 72 slices and
60,694 results of 2,095 papers.

## 2. The recovery drill

### What a restore is

An exported edition is a `manifest.json` and one `.ndjson` file a kind, each line a record's envelope with its
body. `restore` reads them, checks every file against the manifest's hashes, plans one put a record against the
target, lands them as one changeset (`cs-restore-<content hash, 16 hex>`), cuts an edition there, exports it and
compares it with the source edition. It uses the same three scopes as a sync and no `admin` token.

It refuses any target that is not empty, with two exceptions that make it safe to repeat: a target that holds
exactly this edition (nothing is written), and a target where this restore's own changeset is partly landed (it
is finished). A target that holds any other record, or that has moved on since the restore, is refused and left
as it was.

### The measured drill

Edition 2 of the source (142,224 records in 10 files, 135,645,023 bytes) into the empty deployment on 3510/3511.

| Step | Result | Time |
| --- | --- | --- |
| Read the edition and check it against its manifest | 142,224 records | 1.03 s |
| Plan against the empty target | 142,224 puts | 0.35 s |
| Stage and seal | 142,224 rows, 142,155 distinct bodies, 285 calls | 78.89 s |
| Promote | 142,224 written at sequence 1, 144 calls | 67.22 s |
| Cut the edition there (two exports, compared) and export | 142,224 rows, 135,645,023 bytes | 31.66 s |
| Compare the restored edition with the source edition | 0 missing, 0 extra, 0 differing | 3.15 s |
| Materialise the two files | both byte-identical to the source's | 3.90 s |
| Rebuild and fingerprint | 8 of 8, the same eight lines as the source | 13.13 s |
| **Total** | | **199.4 s**, 907 calls |
| The same restore again | 0 written, the same sequence and edition | 27.8 s |

| | Source, edition 2 | Restored, edition 1 of the target |
| --- | --- | --- |
| Rows | 142,224 | 142,224 |
| Bytes | 135,645,023 | 135,645,023 |
| Content hash | `3dbf79e6…d281` | `3dbf79e6…d281` |
| Manifest hash | `4ea7cc78…06d5` | `53b4e573ed9886e13ac70c9a9a799223f1f6fed3e65afb2b8be7808758bb9932` |
| Results file | `3393fdeb3c5372c57595857e303046e6b1304fcb5b7253f32baf37af4ce18477` | the same |
| Graph file | `2206b1c6c6d3a35ec15a1e6c694194c7e9d627ef7673251e8b737ae66961bdd2` | the same |

The content hash is over every record's kind, key and body revision, and is the same. The manifest hash is not,
and should not be: a manifest names its sequence and its parent, and the restored store is at sequence 1 with no
parent where the source was at 2. For the same reason each `.ndjson` file differs from the source's in the
sequence each record says it landed at, and in nothing else:

| Kind | Source | Restored | The same bytes once the sequence is set aside |
| --- | --- | --- | --- |
| `binding` | 24,755 | 24,755 | yes |
| `claim` | 25,146 | 25,146 | yes |
| `cohort` | 5,969 | 5,969 | yes |
| `cohort-protocol` | 23 | 23 | yes |
| `consumer` | 141 | 141 | yes |
| `decision-model` | 77 | 77 | yes |
| `defeater` | 24,428 | 24,428 | yes |
| `model-input` | 919 | 919 | yes |
| `paper-result` | 60,694 | 60,694 | yes |
| `slice` | 72 | 72 | yes |

At the end the source published edition 2 and the target edition 1 of its own, both with content
`3dbf79e6…d281`. The two local SQLite files were 968,441,856 and 963,416,064 bytes.

### What a restore does not bring back

- **History.** The target holds one revision a record, one changeset and one edition. The source's earlier
  revisions, its changesets, their staged rows and receipts, its earlier editions and its publication history
  are not in an edition and are not restored. An edition is a recovery of the corpus, not of the audit trail;
  Convex's own `convex export` (Phase 3A measured it at 8.1 s and 87 MB) is the backup that holds the tables.
- **Sequence numbers.** Anything that names an edition by sequence names a different one after a restore. Name
  it by content hash.
- **Tokens.** The target needs its own.

### The live tests

Class `Recovery` in `test_evidence.py`, under the same `ONCO_EVIDENCE_TEST=1`, skipped unless a second empty
deployment is configured:

- `test_an_edition_restored_into_an_empty_deployment_is_the_same_corpus`: four kinds landed in the source in two
  changesets, cut, restored. 0 missing, extra or differing; the same count a kind; the same content hash and a
  different manifest hash; sequence 2 in the source and 1 in the target; the source's history absent from the
  target; the export token refused a stage and the stage token refused an export; a repeat that writes
  nothing; and a refusal once the target has moved on.
- `test_a_restore_refuses_a_deployment_that_holds_records`: restoring into the source itself is refused and its
  tip does not move.

## 3. Parity beyond the fingerprints

Eight fingerprints say the corpus rebuilt from an edition is git's corpus. They do not say that what is computed
from it is the same: an answer, a ranking, a decision model's verdict, a file the API serves. Phase 0 called that
cutover test 4. The whole of it needs a loader, which is a product change. This is the part that does not.

### Four copies in one process

`phase3-parity-surfaces.ts` changes no loader. It imports git's corpus as the site does, reads an edition's two
materialised files, and holds four copies of everything the ingestion pools build:

| Copy | What it is |
| --- | --- |
| `live` | Git's corpus as `src/data` assembles it today |
| `normal` | The same after a round trip through JSON with keys sorted, parsed by the schemas: the form an edition is compared with (Phase 3A) |
| `edition` | Rebuilt from the two files alone, as `phase3-rebuild.ts` rebuilds it |
| `control` | The edition with five named edits: the statement of the 30 claims the first decision model cites, one result's endpoint, the model's title, one open defeater removed, one binding removed |

Each surface is a function of `src/lib` that a page, the API or Ask calls, run once a copy. What it returns is
serialised a named item at a time and compared as bytes. `edition` must equal `normal` on every item of every
surface or the exit code is 1. `edition` against `live` is reported and not required: it is what a site built
from an edition would change. An item that differs there is classed as *the same values in another key order*
or as *other values*. `control` must differ on every surface: a surface that read a cache, or git's own modules,
in place of the graph it was handed would show the control as equal, and the script says so.

### The result

Edition 2 (`5e63610cb`), on Modal, three jobs side by side from files with the hashes of section 1. Every job
exit 0.

| Surface | Items | Edition against normal | Edition against git as it stands | Control |
| --- | --- | --- | --- | --- |
| **Ask**: the reasoning index (`buildReasoningAskIndex`) | 25,388 | all the same | all the same | differs on 29 |
| Ask: the files `/ask/` fetches (index, manifest, a shard a cancer) | 136 | all the same | all the same | differs on 2 |
| Ask: answers (`answerQuestion`, the whole pipeline) | 43 | all the same | all the same | differs on 5 |
| Ask: reasoning cards (`matchReasoningForQuestion`) | 107 | all the same | all the same | differs on 5 |
| Ask: ranked retrieval, top 10 with scores | 43 | all the same | all the same | differs on 43 |
| **Decisions**: every claim's standing | 25,146 | all the same | all the same | differs on 30 |
| Decisions: every model evaluated | 807 | all the same | all the same | differs on 15 |
| Decisions: plans and open questions | 77 | all the same | all the same | differs on 1 |
| Decisions: graph audits | 10 | all the same | 9 the same; 1 in another order | differs on 1 |
| **Payloads**: `/api/v1/reasoning/` files | 81 | all the same | all the same | differs on 7 |
| Payloads: lineage files, a decision and a slice | 149 | all the same | 47 the same; 102 in another key order | differs on 10 |
| Payloads: proof hashes | 25,149 | all the same | all the same | differs on 39 |
| Payloads: results by paper | 2,095 | all the same | 2,087 the same; 8 in another key order | differs on 1 |
| Payloads: the argument data, a record at a time | 81,435 | all the same | 80,022 the same; 1,413 in another key order | differs |

**14 of 14 surfaces are identical between the edition and git's normal form, item for item and byte for byte.**
10 are also byte-identical to git as it stands. On the other 4 no item holds another value: every difference is
order.

### What each surface holds

**Ask.** 38 questions written for this check (8 on drugs, 8 on trials, 7 on biomarkers, 6 on safety, 9 that
name a slice's comparison) and 5 taken from decision models' own comparisons. They are in the script. Nothing in
this path calls a model, so the same question gives the same answer.

- *Answers.* `answerQuestion` with `askHarness`, the harness the tests use, which builds the browser's own
  search index, and the copy's reasoning index: the question read, records retrieved and ranked, the answer composed, the reasoning card attached. The whole returned object
  is compared: intent, template, confidence, the records consulted in ranked order (411 across the 43), the
  sources cited (169), the text, and the card with its claims, tiers, cited result ids and PubMed ids (22 of
  the 43 answers carry a card).
- *Reasoning cards.* The matcher alone on those 43 and on one question a decision model that compares two
  options, 107 in all; 70 return a card.
- *Ranked retrieval.* A word search over the copy's claims and citable results with MiniSearch, the engine the
  site searches with, built here for the check: the ten best ids for each question with their scores as
  computed, not rounded. It is the surface most sensitive to the corpus, since every score depends on every
  document: against an edition one integration behind, all 43 rankings differed (below).

**Decision models.** All 77.

- *Every claim's standing*: for each of 25,146 claims its projected tier, its standing, its premises, its
  defeaters (total, open, and each id with its status), the number of doubts and coverage gaps, and each cited
  result with its PubMed id. The tiers: 320 high, 4,444 moderate, 8,427 low, 9,997 very low, 1,958 untested;
  24,428 defeaters, 12,890 open.
- *Every model evaluated*: `evaluateDecision`, `compareOptions` and `tumorBoard` for the model's own situation
  and each distinct situation its options name: 807 evaluations over 834 options.
- *Plans and open questions*: `validatePlan` for each option alone and for all together, and `whatIfResolved`.
- *Graph audits*: citation closure, supersession, crossover, trial and cross-trial freshness, surrogate
  closure, subsequent-therapy imbalances, stale notes, input standing and contradictions.

**Payloads.**

- *`/api/v1/reasoning/`*: `buildReasoningApi` with proofs, as files: the index, the claims, the audits, the
  timeline and one file a decision. 21.9 MB.
- *Lineage*: `decisionLineageBundle` for 77 decisions and `sliceLineageBundle` for 72 slices. 67.3 MB.
- *Proof hashes*: the graph hash (`4248ed2a…210c`), the section hashes, the claims' Merkle root
  (`f4b4e5e6…f366`) and each claim's root.
- *Results by paper*: every row of 2,095 papers. 70.3 MB.
- *The argument data*: every claim, defeater, binding, cohort, consumer, input and decision model.

### What a site built from an edition would change

Against git as it stands, four surfaces differ, all in order:

- **1,413 claims** hold their applicability notes in another key order. This is decision D, and the count is
  Phase 3A's.
- **102 of 149 lineage files** hold the same values in another key order. Lineage prints those notes, which is
  consistent with decision D; how much of the 102 is that cause alone was not separated.
- **The stale-notes audit** lists the same 2,432 entries with 69 of them in another position, inside 34 claims.
  It walks each claim's notes in key order (`staleNotes` in `argument.ts`), so it is decision D again. Checked
  locally by sorting both lists.
- **8 papers** hold rows whose keys are not in the schema's order (Phase 0's finding, decision A).

The reasoning API files, the Ask index and its served files, every answer, every ranking, every model's
evaluation and every proof hash are byte-identical to git as it stands.

### Volatile fields

Two fields are outside the comparison, and neither is produced by the functions compared:

- `built` in `ask-reasoning.json`: the time of the build, added by `scripts/build-ask-reasoning.ts` after the
  index is made.
- `eval` in the reasoning `index.json`: the eval's own tallies. `buildReasoningApi` does not run the eval on a
  graph it is handed, so every copy says it was not run.

Nothing else was excluded or masked.

### That the check can fail

- **The control.** It differs from the edition on all 14 surfaces, in the items the five edits reach: the
  edited claims in the claim surfaces, 15 evaluations and the plan of the edited model, 7 API files, 10 lineage
  files, 5 answers, 5 cards, and all 43 rankings.
- **An edition one integration behind.** The first Modal run gave the script edition 1 against git at
  `5e63610cb`. It exited 1 in all three jobs: 9 of 14 surfaces differ, naming the 6 claims of pool 387 as
  missing, 16 papers as missing, 3 served Ask files, 2 API files, 1 lineage file (`slices/metastatic-her2.json`),
  the three graph-wide proof hashes and all 43 rankings. The argument-data surface names a binding by its
  position, so it reported every binding after the first new one as moved. The 5 surfaces that did not differ
  are the 43 answers, the 107 cards, the 807 evaluations, the plans and the audits: nothing in them reaches the
  889 new records.
- **What a copy cannot change.** `buildReasoningApi` takes its decision models and slice names from
  `@/data/reasoning` whatever graph it is given, and `sliceLineageBundle` its slices' claim ids. The script
  reports both under `readsGitModules` and asserts that the edition's are equal (the decision models byte for
  byte, each slice's name, claim ids and decision ids), so the files compared are the files an edition would
  give. A loader has to pass those in.

### What this does not show

- **The entity corpus, the regulatory records and the decision tools are git's in every copy.** They are not in
  an edition. An answer's records are retrieved from git's entities by every copy; what differs between copies
  is the reasoning index, the argument graph and the result rows.
- **No page was rendered and `build:api` was not run from an edition.** Both need the loader. The functions
  behind the reasoning API and the lineage files were run; the site's other endpoints were not.
- **Ask was run on its deterministic path.** No language model is called in it.
- **Four paper records print fewer rows than the corpus holds for them**, in git, whichever copy is asked. 2,078
  paper records carry `reportedResults`; for 2,074 the rows are the edition's rows for that PubMed id byte for
  byte. The other four (PubMed ids 29310602, 40596034, 40421023, 42545411) carry 24, 25, 19 and 12 rows where
  `paperResults`, and the edition, hold 30, 32, 24 and 15. The rows they lack all have ids beginning `p121-`.
  The likeliest cause is that the entity corpus takes its copy of a paper's rows before pool 121 appends to
  them; that was not traced further. Whether the built pages show the shorter list was not checked, and nothing
  was changed. A loader that fills `reportedResults` from an edition would print the longer one.
  **Since closed.** `2a4cc8b2f` assembles the pool readings before anything can read `paperResults`. At
  `29e9ded65` the four records carry 30, 32, 24 and 15 rows, with 6, 7, 5 and 4 of pool 121 among them, byte for
  byte what `paperResults` holds, and of the 2,115 paper records in `ALL_INPUTS` that carry `reportedResults`
  none differs from `paperResults` for its PubMed id (`~/.onco-convex/decision-e-run1/pool121.json`).
- **Memory.** The Ask job peaked at 10.6 GB, the payloads job at 7.5 GB and the decisions job at 5.6 GB, each
  holding four copies. They ran on Modal's default request and burst above it.

| Modal job (second run) | Time | Peak memory |
| --- | --- | --- |
| Ask | 340 s | 10,627 MB |
| Decisions | 815 s | 5,621 MB |
| Payloads | 994 s | 7,460 MB |
| Rebuild and fingerprint | 57 s | 2,072 MB |
| typecheck, lint | 210 s, 162 s | 8,511 MB, 2,989 MB |

## Known limits of this code

- **The sync is not wired to anything.** It is one command an integration can run after a merge. Running it
  after every integration, and where its receipts are kept, is workflow and was not changed. A receipt is a
  file; it is not stored in Convex.
- **The dump is the slow part and needs Modal.** 151 s and 3.7 GB for the dump, then 52 s here for a routine
  wave. `--rebuild` needs about 2 GB on the machine that runs the sync; `--rebuilt` takes a rebuild run
  elsewhere.
- **A second run still exports.** It writes nothing, but it exports the edition once and materialises it to
  check them (23 s). There is no cheaper "nothing to do" answer than a plan of zero rows (5 s), and the command
  does not stop there.
- **The interrupted-run paths were tested against the in-memory deployment only.** The live tests cover a
  repeat and a refusal, not a process killed between two steps.
- **The recovery target was a second local deployment.** Plan step 8 says a cloud deployment. The driver still
  writes to loopback only, so write throughput, metered I/O and network latency against a hosted deployment
  remain unmeasured, as in Phase 0 and 3A.
- **A restore lands as one changeset.** 142,224 rows took 146 s to stage and promote. Nothing here bounds it
  for a corpus several times larger.
- **The parity script repeats the assembler by hand**, through `phase3-lib.ts`, as the rebuild does (Phase 3A).
- The limits Phase 3A lists are unchanged.

## Phase 0's plan for Phase 3, after 3B

| Step | Status |
| --- | --- |
| 1. Normalise git's corpus | Open: decisions A and D |
| 2. Carry the argument graph | Done in 3A |
| 3. Shadow every integration, with retirements | One command with a receipt, measured on two commits here. Running it after each integration is not wired |
| 4. Materialise and load | Both files materialise. The loader is not written: it is a product change |
| 5. Build parity beyond fingerprints | Done here for Ask, the decision models and the reasoning payloads, in process. Not done: `build:api` bytes for the whole site and rendered pages, which need the loader |
| 6. The review surface | Done in 3A |
| 7. Scopes before a cloud deployment | Done in 3A; used by every step here |
| 8. Repeat on a cloud deployment, recovery drill | The drill is done on a local deployment. The cloud deployment is not opened |
| 9. Cut over | Not started |

## What still waits for the owner

Nothing in this phase needed a decision, and none was taken. Cutover is blocked on these, all open:

- **A.** Normalise git's corpus (Phase 0; eight lines wide since 3A). Until then parity is defined on the normal
  form, as here.
- **B.** Whether Convex keeps a raw-row copy. **C.** Whether staged rows are kept after promotion.
- **D.** The order of applicability notes. Section 3 measures what it changes in what a reader is served.
- **E.** Give the schemas a module of their own, so the generated bundle can go. **Taken** since: see
  [Decision E, taken](PHASE-3.md#decision-e-taken-the-bundle-is-gone).
- **F.** Who holds which token.
- **The loader**: reading `paperResults` and the argument graph from an edition's two files in place of
  `src/data`. It is a product-classified change and was not written. Section 3 is the evidence for what it would
  and would not change.
- **A cloud deployment**: an account, a deployment, where its tokens live, and lifting the loopback-only rule
  in the driver. Step 8's cloud half and every hosted measurement wait on it.
- **Where the sync runs**: after each merge to main, by whom, with which token, and where receipts are kept.
