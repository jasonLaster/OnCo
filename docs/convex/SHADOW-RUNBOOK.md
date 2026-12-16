# Convex shadow integration: the runbook and the ledger

*16 December 2026, on `6d53c1455`. Git stays authoritative. Nothing the site reads is changed by a shadow
integration, nothing is pushed or deployed, and the shared local Convex on ports 3210 and 3211 is never used.*

A shadow integration takes the corpus at two consecutive wave commits and shows that a Convex deployment can
follow git from one to the other: the older commit lands as an edition, the newer lands as one changeset that is
exactly the difference between the two, and each edition exports as the dump it was made from. The mechanism is
[Phase 3B](PHASE-3B.md)'s `shadow_sync.py`; the schemas reach the deployment directly from
`src/lib/reasoning/schemas.ts` since [Decision E](PHASE-3.md#decision-e-taken-the-bundle-is-gone).

[Phase 0](PHASE-0.md)'s plan cuts over "after three consecutive integrations whose fingerprints match and whose
gates pass from the edition". The ledger below counts the first half of that on real waves. The second half
needs the loader, which is a product change and is not written, so no row here says the gates pass from an
edition.

## The ledger

| # | Waves | Commits | Edition before | Edition after | Delta | Drift | Fingerprints | Repeats | Receipts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 60 to 61 | `8a52678f3` to `d2494792b` | 143,783 rows, content `6c4b65b2…36e9` | 143,971 rows, content `e906fdfe…17f8` | 188 added, 0 changed, 0 moved, 0 retired | 0 missing, 0 extra, 0 differing, both editions | 8 of 8, both editions | 0 rows written, both | `~/.onco-convex/shadow-integrations/run-1-w60-w61/` |
| 2 | 61 to 62 | `d2494792b` to the commit that records wave 62's last pool | | | | | | | |
| 3 | 62 to 63 | | | | | | | | |

An integration counts when all of these hold, and each is a field of a receipt or of `delta-check.json`:

- **The older commit**, into an empty deployment: `ok`, sequence 1, 0 retirements, 0 unchanged, `verify` with 0
  missing, 0 extra and 0 differing, and 8 of 8 fingerprints equal to the `normal` lines of its `git.json`.
- **The same again**: no changeset key, 0 staged, 0 written, the same manifest hash, the edition not recorded
  again, the publication not moved, the same two materialised files.
- **The newer commit**: one changeset at the next sequence; the set of (kind, key, what it does) the deployment
  returns for review equals `shadow_sync.py delta` on the two dump files; rows written equals the delta's record
  count; `verify` with 0, 0 and 0; 8 of 8 fingerprints.
- **The same again**: as the first repeat.

Integrations are consecutive when each starts from the commit the last one ended on. The scratch deployment is
deleted after each run, so the next one syncs its older commit into an empty store again. Its first edition must
then have the content hash the ledger holds for that commit (for integration 2,
`e906fdfe4b43a10a1af50e7873e757f1f40599eb276ac815acfa1d58138117f8`). The manifest hash will differ, because a
manifest names its sequence and its parent ([Phase 3B](PHASE-3B.md), the recovery drill).

## The runbook

Everything is run from the root of a worktree at or after the newer commit. The scratch deployment, both dumps'
working copies and the exported editions live under one temporary directory that is deleted at the end. Receipts
go to `~/.onco-convex/shadow-integrations/run-<n>-w<older>-w<newer>/`, outside the repository.

```sh
W=$PWD; OLD=<older commit, 40 hex>; NEW=<newer commit, 40 hex>
RUN=~/.onco-convex/shadow-integrations/run-<n>-w<older>-w<newer>
T=$(mktemp -d); mkdir -p "$RUN/dumps"
(cd packages/convex-mirror && npm ci)            # a new worktree does not have this package's node_modules
lsof -nP -iTCP:3210 -sTCP:LISTEN -t | xargs ps -o pid,lstart -p     # the shared server, to compare at the end
```

### 1. Two dumps, one a commit

A dump is taken from a checkout of the commit it describes. Local, 39 s each side by side, about 4.2 GB at peak.

```sh
for side in old:$OLD new:$NEW; do
  git worktree add --detach "$T/${side%%:*}" "${side##*:}"
  ln -s "$W/node_modules" "$T/${side%%:*}/node_modules"          # a link is enough for tsx
done
(cd "$T/old" && npx tsx scripts/convex/phase3-dump.ts "$T/dump-old") &
(cd "$T/new" && npx tsx scripts/convex/phase3-dump.ts "$T/dump-new") &
wait
python3 packages/convex-mirror/shadow_sync.py delta "$T/dump-old/dump.tsv.gz" "$T/dump-new/dump.tsv.gz" | tee "$RUN/delta.json"
```

Read the delta before anything is written anywhere, and account for it from git:
`git diff --stat $OLD $NEW -- src/data` names the pool files, and their row counts are the additions.

### 2. A scratch deployment on 3610 and 3611, with scoped tokens

A local deployment keeps its state in `<project>/.convex/local`, so it needs a project directory of its own.
`convex/kinds.js` and `convex/graphSchema.js` import `../../../src/lib/...`, so the copy sits two levels down and
three links stand in for the checkout.

```sh
P="$T/convex/packages/convex-mirror"; CFG="$T/convex/onco-evidence.json"; mkdir -p "$P"
cp -R packages/convex-mirror/convex "$P/convex"; cp packages/convex-mirror/package.json "$P/"
ln -s "$W/packages/convex-mirror/node_modules" "$P/node_modules"
ln -s "$W/src" "$T/convex/src"; ln -s "$W/node_modules" "$T/convex/node_modules"
(cd "$P" && CONVEX_AGENT_MODE=anonymous nohup ./node_modules/.bin/convex dev --local-cloud-port 3610 \
  --local-site-port 3611 --typecheck disable --codegen disable --tail-logs disable > "$T/convex-dev.log" 2>&1 &)
until grep -q "Convex functions ready" "$T/convex-dev.log"; do sleep 1; done
cat "$P/.convex/local/default/config.json"       # must say cloud 3610, site 3611 before the next two lines
HASHES="$(ONCO_EVIDENCE_SITE=http://127.0.0.1:3611 python3 packages/convex-mirror/evidence.py --config "$CFG" tokens)"
(cd "$P" && ./node_modules/.bin/convex env set ONCO_EVIDENCE_TOKENS "$HASHES")
```

`tokens` writes four tokens (admin, stage, promote, export) to `$CFG`, mode 0600, and prints only their hashes,
which is all the deployment is given. The tokens die with `$T`. Every command below names `--config "$CFG"`:
without it the driver reads `packages/convex-mirror/.convex/onco-evidence.json`, which in another worktree may
be the shared deployment's.

### 3. Four syncs

```sh
shadow() { python3 packages/convex-mirror/shadow_sync.py sync "$T/dump-$1/dump.tsv.gz" --config "$CFG" \
  --commit "$2" --git "$T/dump-$1/git.json" --out "$RUN/$3" "${@:4}"; }
shadow old "$OLD" a-sync-old --rebuild
shadow old "$OLD" b-sync-old-again
shadow new "$NEW" c-sync-new --rebuild
shadow new "$NEW" d-sync-new-again
```

Each prints its receipt as one line of JSON, writes it to `receipt.json` under its directory and exits 0 only
when `ok` is true. The third also writes the changeset as a diff. A first sync takes about 3.5 minutes, a wave
about 50 s and a repeat about 22 s.

### 4. The changeset against the delta

`sync` checks that the review the deployment returns has the plan's counts. That it is the dump delta record for
record is checked here, as `phase3b.py` checks it. `reviewEqualsDelta` and `writtenEqualsDelta` must both be
true:

```sh
python3 - "$CFG" "$T/dump-old/dump.tsv.gz" "$T/dump-new/dump.tsv.gz" "$RUN/c-sync-new" <<'EOF'
import json, sys
sys.path.insert(0, "packages/convex-mirror")
from evidence import review, status
from shadow_sync import clients, dump_delta, tally
config, old, new, out = sys.argv[1:]
receipt = json.load(open(out + "/receipt.json"))
export = clients(json.load(open(config)))["export"]
expected = dump_delta(old, new)
_said, staged, _bodies = review(export, receipt["changeset"]["key"])
reviewed = {(row["kind"], row["key"]): status(row) for row in staged}
result = dict(reviewRows=len(staged), deltaRecords=len(expected), reviewEqualsDelta=reviewed == expected,
              writtenEqualsDelta=receipt["changeset"]["written"] == len(expected),
              does=tally((kind, did) for (kind, _key), did in expected.items()), tip=export("tip"))
json.dump(result, open(out + "/delta-check.json", "w"), indent=1)
print(json.dumps(result))
EOF
```

### 5. Keep, then tear down

```sh
cp "$T"/dump-old/git.json "$RUN/dumps/old.git.json"; cp "$T"/dump-new/git.json "$RUN/dumps/new.git.json"
cp "$T"/dump-new/dump.tsv.gz "$RUN/dumps/new.dump.tsv.gz"        # the older side of the next integration's delta
B=$(lsof -nP -iTCP:3610 -sTCP:LISTEN -t); kill "$(ps -o ppid= -p "$B" | tr -d ' ')"; sleep 3; kill "$B" 2>/dev/null
git worktree remove --force "$T/old"; git worktree remove --force "$T/new"; git worktree prune
rm -rf "${T:?}"
lsof -nP -iTCP:3610 -iTCP:3611 -sTCP:LISTEN                      # nothing
find "$RUN" -name "*.ndjson"                                     # nothing: no sync above passed --keep
lsof -nP -iTCP:3210 -sTCP:LISTEN -t | xargs ps -o pid,lstart -p  # the same pid and start time as before
```

Then add a row to the ledger above, with a section like the one below.

## Integration 1: wave 60 to wave 61

*16 December 2026. `8a52678f3` (the commit that records pool 403, the last of wave 60) to `d2494792b` (the commit
that records pool 406, the last of wave 61), 11 commits apart. Run from `6d53c1455`, one commit later, which adds
only a ledger line and the ops snapshot. One laptop, an anonymous local deployment on 3610 and 3611, empty at the
start, one client a scope. No Modal run was needed. 6 min 50 s from the start of the first sync to the deployment
stopped.*

### What wave 61 changes

`shadow_sync.py delta` on the two dump files, before anything was written:

| Kind | Added | Changed | Moved | Retired |
| --- | --- | --- | --- | --- |
| `paper-result` | 188, in 4 papers | 0 | 0 | 0 |
| The other nine kinds | 0 | 0 | 0 | 0 |
| **All** | **188, in 4 groups** | **0** | **0** | **0** |

Accounted for from git, row for row: `paper-results-fulltext-pool405-w61-2026-12.json` holds 25 rows for PubMed
id 32245369 and 41 for 32116658, and `paper-results-fulltext-pool406-w61-2026-12.json` holds 89 for 32499531 and
33 for 32025018. 66 and 122 make 188. Both pools register no graph additions, and the delta holds none.

The rest of the wave is outside the ten kinds an edition holds, so a shadow integration says nothing about it:
the summary of paper record 32105305 in `src/data/papers-cited-wave7.ts` (the entity corpus), the table grid
under `scripts/reasoning/`, and the Ask tie-break in `src/lib/semantic.ts`.

### The four steps

| Step | Changeset | Rows written | Sequence | Edition | Missing, extra, differing | Time | Calls |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Sync `8a52678f3` into the empty store | `cs-shadow-8a52678f3e26-ef45d5d10613` | 143,783 | 1 | 1, recorded | 0, 0, 0 | 205.8 s | 913 |
| B. The same again | none opened | 0 | 1 | 1, not recorded again | 0, 0, 0 | 22.2 s | 314 |
| C. Sync `d2494792b` | `cs-shadow-d2494792b771-8198de3ec582` | 188 | 2 | 2, recorded | 0, 0, 0 | 48.8 s | 553 |
| D. The same again | none opened | 0 | 2 | 2, not recorded again | 0, 0, 0 | 22.1 s | 314 |

Staging refused no row of either changeset: each is checked inside Convex by its kind's schema, as
`src/lib/reasoning/schemas.ts` and `src/lib/paper-result.ts` export it, and one refusal stops the sync. The
deployment records both as promoted. Steps B
and D reported 143,783 and 143,971 records unchanged, staged nothing, and left the manifest hash, the publication
and both materialised files as they were. Publication moved from nothing to 1 in A and from 1 to 2 in C.

Where the time went, in seconds:

| | Read | Plan | Stage and seal | Promote | Review | Export | Compare with the dump | Materialise | Rebuild and fingerprint |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0.32 | 0.31 | 89.22 (288 calls) | 66.52 (144 calls) | not printed | 28.81 (twice, compared) | 1.61 | 2.01 | 16.66 |
| B | 0.32 | 4.85 | 0 | | | 13.34 (once) | 1.58 | 2.01 | not run |
| C | 0.32 | 4.56 | 0.19 (1 call) | 0.13 (1 call) | 0.14 | 28.00 (twice, compared) | 1.62 | 2.01 | 11.76 |
| D | 0.32 | 4.51 | 0 | | | 13.59 (once) | 1.58 | 2.00 | not run |

The two dumps took 39.3 s each side by side on the same laptop, at 3.96 GB and 4.16 GB peak resident memory. The
local backend's SQLite file was 982,335,488 bytes at the end.

### The two editions

| | Edition 1, `8a52678f3` | Edition 2, `d2494792b` |
| --- | --- | --- |
| Dump SHA-256 | `f13aa944f91405b80d09c76737d3fbed4e297530e86d746cacfd013798322164` | `957e66934d5d20c5fcf7c0b3ba4d94bb048f6afc2e9f63babf56bd7c63f63d8c` |
| Rows | 143,783 | 143,971 |
| Bytes | 137,730,143 | 137,986,697 |
| Content hash | `6c4b65b203ae3372d83566be9733c01eb28dc45442480d0e47e8bcc835b936e9` | `e906fdfe4b43a10a1af50e7873e757f1f40599eb276ac815acfa1d58138117f8` |
| Manifest hash | `9cd1ca631a56943460ebe0b174644ef5a8044443fc03e17fbe91e89375ab016b` | `0abb0b3cd05cb12a202277a1d4ee285ad44acf688f8bcedcc40f4b759d0b108a`, parent edition 1 |
| Results file | `fe080a6fba9e78ac37fa7ae0174871819cb581cc60a182405929e08128cd443f`, 62,091 rows of 2,122 papers | `8383f2a2832d4611abb1ccfa5f19561c49723b6ff5cbc2f4c0f2cf12b9694827`, 62,279 rows of 2,126 papers |
| Graph file | `f253979faf04cfd19d941ab44cbc8b5adbb6fe6f9a03d49a7f5b5393ac0a6df5`, 81,597 members of 72 slices | the same |

| Kind | Edition 1 | Edition 2 |
| --- | --- | --- |
| `paper-result` | 62,091 | 62,279 |
| `claim` | 25,194 | 25,194 |
| `binding` | 24,803 | 24,803 |
| `defeater` | 24,476 | 24,476 |
| `cohort` | 5,987 | 5,987 |
| `model-input` | 919 | 919 |
| `consumer` | 141 | 141 |
| `decision-model` | 77 | 77 |
| `slice` | 72 | 72 |
| `cohort-protocol` | 23 | 23 |

The nine files other than `paper-result.ndjson` are byte for byte the same in the two editions: the same rows,
bytes and SHA-256 in both manifests.

### The wave as a changeset

The changeset for `d2494792b` holds 188 rows. The review the deployment returns for it holds the same 188
records, each an addition, and the set of (kind, key, what it does) equals the set `delta` computed from the two
dump files (`delta-check.json`: `reviewEqualsDelta` and `writtenEqualsDelta` both true). All 188 landed at
sequence 2 with 143,783 records untouched. The diff file is 7,829 lines, SHA-256 `1bd6e3bd…d466`: 188 lines
beginning `add` (25, 41, 89 and 33 for the four papers) and none beginning `change`, `move` or `retire`.

### Fingerprints

Rebuilt by `phase3-rebuild.ts` from each edition's two files and compared with the `normal` lines of the
`git.json` its dump wrote.

| Line | Edition 1 (`8a52678f3`) | Edition 2 (`d2494792b`) |
| --- | --- | --- |
| `argumentData` | `4bd453cc…0c76` | `4bd453cc…0c76` |
| `decisionModels` | `3066ba37…b3ee` | `3066ba37…b3ee` |
| `citableResults` | `b42aa77e…c7f1` | `bb5ecb16…40c3` |
| `paperResults` | `1b5f1096…b13a` | `9dd31e33…77d8` |
| `argumentGraph` | `6d747b85…9dd8` | `aeecf9fd…96c6` |
| `namedSlices` (insertion order) | `ca5d04ac…060a` | `ca5d04ac…060a` |
| `namedSlices` (sorted keys) | `1c06e44b…04f4` | `1c06e44b…04f4` |
| built (all but the insertion-order slices) | `ccc69d1c…d9e8` | `3d208fd3…2dac` |

8 of 8 match git's normal form for both editions; 4 of them also match git in its own key order and none the
line `ingestion-identity.ts` prints, as in Phase 3A and 3B (decisions A and D). The four lines that take no
result rows did not move between the two commits, which is what a wave of results alone should do. Edition 1 was
rebuilt twice: by the sync, with the code of `6d53c1455`, and in a checkout of `8a52678f3` itself. Both gave the
same eight lines.

### Receipts

`~/.onco-convex/shadow-integrations/run-1-w60-w61/`: `results.json` holds the four receipts, the delta and the
final state of the deployment; each step's directory holds its `receipt.json` and its two materialised files;
`a-sync-w60` and `c-sync-w61` also hold the edition's manifest (`edition-1.manifest.json`,
`edition-2.manifest.json`), the rebuild's output and, for the wave,
`diff-cs-shadow-d2494792b771-8198de3ec582.txt` and `delta-check.json`; `dumps/` holds both dumps with their
`git.json` and timing logs. 67 MB, no `.ndjson` file. The scratch project directory, its SQLite file, its tokens,
the two exported editions and the two temporary worktrees were deleted. The server on 3210 and 3211 kept its
process id and its start time of 13 December.

**The runbook as written.** After the measured run, the six command blocks of the runbook above were taken from
this file and run in order by zsh against a second empty deployment on the same ports, with only the two
commits, the receipt directory and the temporary directory filled in. Both dumps came out with the same SHA-256
as before, and all four receipts agree with the measured run on the changeset key, rows written, both editions'
manifest and content hashes, the comparison with the dump, both materialised files, the diff file's hash and
all eight fingerprints. 200.9 s, 21.8 s, 47.4 s and 21.7 s. That deployment was stopped and deleted the same
way; what it showed is in `runbook-dry-run.json`.

Tests on this commit: `python3 -m unittest discover -s packages/convex-mirror -p "test_*.py"` ran 58 and passed
(19 live tests skipped, as they are without `ONCO_EVIDENCE_TEST=1`), and
`node --test packages/convex-mirror/test/*.test.mjs` passed 15 of 15.

## Friction met on a real wave

Nothing blocked the run and no code was changed. Each of these cost time or needed a step the tools do not
take, in the order it was met.

1. **A dump does not say which commit it is.** `phase3-dump.ts` dumps the checkout it runs in and `git.json`
   holds no commit. `sync --commit` is the operator's word, and the receipt's `commit` is that word. A dump of
   one commit synced under another's name would produce a receipt that looks right. The dump could record
   `git rev-parse HEAD` and whether the tree is clean, and `sync` could refuse a `--commit` that differs.
2. **A dump of an older commit needs a checkout of it.** A temporary `git worktree add --detach` with a link to
   `node_modules` works. It is two commands a side and a cleanup that the runbook now spells out.
3. **The dump does not need Modal on this machine.** Phase 3B says it does. Here each took 39 s and about 4 GB
   locally, two at once. With other worktrees building, Modal is still the safer place.
4. **`packages/convex-mirror/node_modules` is not in a new worktree.** `npm ci` there is the first step. It
   prints an install-scripts warning for esbuild and works regardless.
5. **The scratch project needs three links, not two.** Phase 3B describes a copy "whose src and node_modules are
   links". The copy must sit at `<scratch>/packages/convex-mirror` so that `../../../src` resolves, and the
   root `node_modules` must be linked as well, for `zod`.
6. **Both local deployments are named `anonymous-agent`.** `convex env set` reports that name whichever one it
   reached. The port in `.convex/local/default/config.json` is the only thing that tells them apart, so the
   runbook reads it before setting anything.
7. **`sync` records the schema commit of the checkout that runs it, and `--rebuild` uses that checkout's code.**
   Both receipts say `schemaGitSha` `6d53c1455`, and edition 1 was fingerprinted with code two waves newer than
   its dump, including the cancer hierarchy `phase3-rebuild.ts` reads from the entity corpus. Nothing it reads
   changed between the commits and a rebuild at `8a52678f3` agreed, but that was checked by hand.
8. **`sync` cannot check its changeset against the previous dump.** Only `phase3b.py` compares the review with
   `delta` record for record, and it also demands a second deployment for the recovery drill and uses the
   package's own config. The runbook carries the check as fifteen lines of Python. A `sync --previous OLD.tsv.gz`
   that fails when the two differ would remove them.
9. **Keeping the manifest means keeping the edition.** `--keep` leaves 138 MB of `.ndjson`; without it the
   `manifest.json` goes too. In this run both were kept, the manifests copied out and the rest deleted. The
   receipt holds every hash the manifest does, so the runbook does not pass `--keep`.
10. **Nothing carries from one integration to the next.** With the deployment deleted each time, "three in a
    row" is three separate pairs that share a commit, joined by a content hash. One shadow deployment kept
    between waves would make each integration a single 50 s sync and would exercise sequences 3, 4 and 5. Where
    that deployment lives and who holds its tokens is the open owner question at the end of Phase 3B.
