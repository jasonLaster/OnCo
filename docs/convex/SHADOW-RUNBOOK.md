# Convex shadow integration: the runbook and the ledger

> Historical record, 16 December 2026. Current reference: [Convex in OnCo](README.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](CUTOVER.md).

*16 December 2026, through `c1e6f42b7`. Git stays authoritative. Nothing the site reads is changed by a shadow
integration, nothing is pushed or deployed, and the shared local Convex on ports 3210 and 3211 is never used.*

A shadow integration takes the corpus at two wave commits and shows that a Convex deployment can
follow git from one to the other: the older commit lands as an edition, the newer lands as one changeset that is
exactly the difference between the two, and each edition exports as the dump it was made from. The mechanism is
[Phase 3B](PHASE-3B.md)'s `shadow_sync.py`; the schemas reach the deployment directly from
`src/lib/reasoning/schemas.ts` since [Decision E](PHASE-3.md#decision-e-taken-the-bundle-is-gone).

[Phase 0](PHASE-0.md)'s plan cuts over "after three consecutive integrations whose fingerprints match and whose
gates pass from the edition". The ledger below counts the first half of that on real waves, with three
single-wave integrations from wave 60 through 63 and a fourth that takes waves 64 through 72 in one changeset.
The second half needs the loader, which is a product change and is not written, so no row here says the gates
pass from an edition.
[Three of three](#three-of-three-what-is-proved-and-what-waits) says what the first three rows prove and what they do
not.

## The ledger

| # | Waves | Commits | Edition before | Edition after | Delta | Drift | Fingerprints | Repeats | Receipts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 60 to 61 | `8a52678f3` to `d2494792b` | 143,783 rows, content `6c4b65b2…36e9` | 143,971 rows, content `e906fdfe…17f8` | 188 added, 0 changed, 0 moved, 0 retired | 0 missing, 0 extra, 0 differing, both editions | 8 of 8, both editions | 0 rows written, both | `~/.onco-convex/shadow-integrations/run-1-w60-w61/` |
| 2 | 61 to 62 | `d2494792b` to `64d7a8bf3` | 143,971 rows, content `e906fdfe…17f8` | 144,522 rows, content `ec5429d2…72f1` | 551 added, 0 changed, 4 moved, 0 retired | 0 missing, 0 extra, 0 differing, both editions | 8 of 8, both editions | 0 rows written, both | `~/.onco-convex/shadow-integrations/run-2-w61-w62/` |
| 3 | 62 to 63 | `64d7a8bf3` to `da8e8c8c3` | 144,522 rows, content `ec5429d2…72f1` | 144,706 rows, content `27663bcb…506b` | 184 added, 0 changed, 0 moved, 0 retired | 0 missing, 0 extra, 0 differing, both editions | 8 of 8, both editions | 0 rows written, both | `~/.onco-convex/shadow-integrations/run-3-w62-w63/` |
| 4 | 63 to 72 | `da8e8c8c3` to `c1e6f42b7` | 144,706 rows, content `27663bcb…506b` | 147,909 rows, content `cb3d8985…62fe` | 3,203 added, 6 changed, 4 moved, 0 retired | 0 missing, 0 extra, 0 differing, both editions | 8 of 8, both editions | 0 rows written, both | `~/.onco-convex/shadow-integrations/run-4-w63-to-w72/` |

An integration counts when all of these hold, and each is a field of a receipt or, in the first three runs, of `delta-check.json`:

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
`e906fdfe4b43a10a1af50e7873e757f1f40599eb276ac815acfa1d58138117f8`, which it had; for integration 3,
`ec5429d252d328bdcf5c0e3cb97d347e961d9c760bc0391e9d883600c6f272f1`, which it had; for integration 4,
`27663bcb4322be85f0c89747139647275611b37c6e8f98d402112765ecbc506b`, which it had). The next run starting at
wave 72 must reproduce `cb3d8985de921f013b0789d6b2b538e7a98f526318027ff268943e75147362fe`. The manifest hash will differ, because a
manifest names its sequence and its parent ([Phase 3B](PHASE-3B.md), the recovery drill). So will the hash of
each `.ndjson` file the previous wave wrote to, because every line says the sequence its record landed at;
integrations 2 and 3 measure that below.

## Three of three: what is proved and what waits

*16 December 2026. Three integrations, each run once on one laptop against an anonymous local deployment that
was empty at the start and deleted at the end.*

| | Integration 1 | Integration 2 | Integration 3 |
| --- | --- | --- | --- |
| Waves | 60 to 61 | 61 to 62 | 62 to 63 |
| Commits | `8a52678f3` to `d2494792b` | `d2494792b` to `64d7a8bf3` | `64d7a8bf3` to `da8e8c8c3` |
| Rows before and after | 143,783 and 143,971 | 143,971 and 144,522 | 144,522 and 144,706 |
| Kinds the wave writes to | 1: results | 5: results, claims, bindings, defeaters, cohorts | 1: results |
| Records in the changeset | 188 added | 551 added and 4 moved | 184 added |
| Changeset equals the dump delta, record for record | yes | yes | yes |
| Edition against its dump, both editions | 0 missing, 0 extra, 0 differing | 0, 0, 0 | 0, 0, 0 |
| Fingerprints against git's normal form, both editions | 8 of 8 | 8 of 8 | 8 of 8 |
| Rows written by each repeat | 0 | 0 | 0 |
| Older edition's content hash is the last integration's newer one | first of the chain | yes, `e906fdfe…17f8` | yes, `ec5429d2…72f1` |

**What this proves.**

- **Three consecutive waves with no drift.** From `8a52678f3` to `da8e8c8c3`, waves 60, 61, 62 and 63, a Convex
  deployment followed git through three wave boundaries. At each one the newer commit landed as one changeset,
  and the set of (kind, key, what it does) the deployment returned for review was the set `shadow_sync.py delta`
  computed from the two dump files: 188, 555 and 184 records, with nothing in either that the other lacked.
- **Each edition is the dump it was made from.** Each of the twelve syncs compared the edition it exported
  with its dump: 0 missing, 0 extra and 0 differing, twelve times. No retirement and no change to an existing
  body was planned in any wave, and none was written.
- **The corpus rebuilt from each edition has git's fingerprints.** 8 of 8 lines against the normal form for
  each of the six editions, 48 comparisons in all. Integration 1 rebuilt its first edition, and integrations 2
  and 3 both of theirs, a second time in a checkout of the edition's own commit, with the same eight lines.
- **A wave of one kind and a wave of several.** Waves 61 and 63 add results alone. Wave 62 adds results and, in
  one slice, claims, bindings, defeaters and cohorts, and moves four records it does not touch. Both shapes
  land as the delta and nothing else.
- **A sync is idempotent.** Six repeats, each with no changeset opened, 0 rows staged, 0 written, the same
  manifest hash, the publication not moved and the same two materialised files.
- **The three pairs are one chain.** The scratch deployment is deleted each time, so what joins them is the
  content hash: integration 2's first edition has integration 1's second content hash, and integration 3's first
  has integration 2's second. For both joins every `.ndjson` file was also shown to be the same bytes once the
  sequence a line names is set aside.
- **The schemas are the checkout's own.** Every row of all six changesets was checked inside Convex by its
  kind's schema as `src/lib/reasoning/schemas.ts` and `src/lib/paper-result.ts` export it, with no generated
  bundle (Decision E). No row was refused.
- **The shared deployment was not touched.** The server on 3210 and 3211 had the same process id and start time
  before and after each run. Nothing was pushed or deployed.

**What this does not prove.**

- **That any gate passes from an edition.** Phase 0's condition has two halves and these rows are the first.
  The loader that would read `paperResults` and the argument graph from an edition's two files in place of
  `src/data` is a product change and is not written, so no gate, build or page has been run from an edition.
- **Parity with git as git prints it.** Parity here is on the normal form. 4 of the 8 lines also match git in
  its own key order and none matches the line `ingestion-identity.ts` prints (decisions A and D).
- **A change or a retirement on a real wave.** All three waves only add, and wave 62 also moves. A changed body
  and a retired record were measured in [Phase 3A](PHASE-3.md) on a copy of a dump edited for the purpose, not
  on a wave in this ledger.
- **A deployment that lives from wave to wave.** Each run started from an empty store, so sequences 3 and later
  were never reached and no deployment held more than two editions.
- **Anything outside the ten kinds.** The entity corpus, the full-text digests and the code a wave changes are
  not in an edition.
- **Anything hosted.** Every measurement is of a local backend on loopback.

**What still waits for the owner.** None of these was decided here, and cutover is blocked on all of them
([Phase 3B](PHASE-3B.md#what-still-waits-for-the-owner) has each in full):

- **A.** Normalise git's corpus, so that parity can be on what git prints and not on a normal form.
- **B.** Whether Convex keeps a raw-row copy. **C.** Whether staged rows are kept after promotion.
- **D.** The order of applicability notes on 1,413 claims.
- **F.** Who holds which token: `stage`, `promote`, `export`, and whether two of them are ever one holder.
- **The edition loader.** It is what the second half of the cutover condition needs: the gates run from an
  edition. It is product-classified and goes through `scripts/propose-product-change.sh`.
- **A cloud deployment.** An account, a deployment, where its tokens live, and lifting the loopback-only rule in
  the driver. Repeating the recovery drill there waits on it.
- **Where the sync runs.** After each merge to main, by whom, with which token, and where receipts are kept.
  Until then a shadow integration is a person following this runbook.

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

When the last integration kept its newer dump, that file is this integration's older one. Copy it and its
`git.json` to `$T/dump-old/dump.tsv.gz` and `$T/dump-old/git.json`, check its SHA-256 against the `dump.sha256` of
that integration's receipt, and make only the `new` worktree and dump. Integration 2 did this.

From integration 4, `phase3-dump.ts` writes the full source `commit` and a boolean `dirty` in `git.json` alongside
`dumpSha256`. Use a clean checkout for the ledger. When running an older commit's own script, expect an
unstamped file. Keep the original metadata and verify the archive against its receipt before reuse.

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
python3 -c 'import json,sys; assert json.load(open(sys.argv[1]))["ports"] == {"cloud":3610, "site":3611}' \
  "$P/.convex/local/default/config.json" || exit 1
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
shadow new "$NEW" c-sync-new --rebuild --previous "$T/dump-old/dump.tsv.gz"
shadow new "$NEW" d-sync-new-again
```

Each prints its receipt as one line of JSON, writes it to `receipt.json` under its directory and exits 0 only
when `ok` is true. The third also writes the changeset as a diff. A first sync takes about 3.5 minutes, a wave
about 50 s and a repeat about 22 s.

### 4. Check the commit and the changeset

`sync` finds `git.json` beside `dump.tsv.gz` and `wNN-SHA.git.json` beside `wNN-SHA.dump.tsv.gz`. Use `--git` for
other names. Before any deployment call, it checks the dump SHA-256 against that metadata. For a stamped dump
it uses the stamp unless given `--commit`, which must match all 40 digits. Only `--allow-commit-mismatch`
permits another label. The receipt retains the requested `commit`, the actual `dump.commit`, `dump.dirty` and
`commitMismatchOverridden: true` in that case. The override never bypasses the file hash. Legacy dumps still
use `--commit` or, if omitted, the sync checkout's HEAD. Their receipts have no `dump.commit` or `dump.dirty`.
The checkout providing the schemas remains `schemaGitSha` in either case.

Use `--previous` on step C only. It checks the live records against the older dump and compares the planned
changes to the dump delta before staging. After promotion it checks every reviewed (kind, key, action) and the
write count before cutting the edition, even when the text diff exceeds `--diff-rows`. Check `deltaCheck` in
step C's receipt. Its `previousSha256` must equal step A's `dump.sha256`, `deltaRecords` and `reviewRows` must
equal the count in `delta.json`, and `baselineMatches`, `planEqualsDelta`, `reviewEqualsDelta` and
`writtenEqualsDelta` must all be true. After promotion the older dump is no longer the baseline. Omit
`--previous` on a repeat or when resuming a sync that already promoted its changeset.

For parity beyond the fingerprints, run the following on the two files from step C. The comparison uses all
items on all 14 surfaces, with an edited edition as a control. The groups can also run separately with
`--only ask`, `--only decisions` and `--only payloads`, each with a separate output file.

```sh
NODE_OPTIONS=--max-old-space-size=14336 npx tsx scripts/convex/phase3-parity-surfaces.ts \
  "$RUN/c-sync-new/graph.materialised.json.gz" "$RUN/c-sync-new/paper-results.materialised.json.gz" \
  --out "$RUN/parity.json"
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

## Integration 2: wave 61 to wave 62

*16 December 2026. `d2494792b` (the commit that records pool 406, the last of wave 61) to `64d7a8bf3` (the commit
that records pool 407, the last of wave 62 to be recorded), 9 commits apart. Run from `21edf96a9`, three commits
later, which differs from `64d7a8bf3` in this file, a line of `PHASE-3B.md`, the ingestion ledger and the ops
snapshot. One laptop, an anonymous local deployment on 3610 and 3611, empty at the start, one client a scope. No
Modal run was needed. 5 min 10 s from the start of the first sync to the end of the fourth, and 7 min 22 s to the
deployment stopped.*

This is the first integration whose wave reaches the argument graph. Wave 61 added results alone; wave 62 adds
results and, in one slice, claims, bindings, defeaters and cohorts.

### The older side was not dumped again

The dump of `d2494792b` is the file integration 1 kept, `run-1-w60-w61/dumps/w61-d2494792b.dump.tsv.gz`, with the
`git.json` beside it. Its SHA-256 was checked before use and is the one integration 1's receipt holds,
`957e6693…3d8c`. Only `64d7a8bf3` was dumped, in a temporary worktree at that commit: 37.5 s alone, 4.13 GB peak
resident memory, 144,522 records in 10 kinds, 16,812,533 bytes gzipped.

### What wave 62 changes

`shadow_sync.py delta` on the two dump files, before anything was written:

| Kind | Added | Changed | Moved | Retired |
| --- | --- | --- | --- | --- |
| `paper-result` | 187, in 4 papers | 0 | 0 | 0 |
| `claim` | 110, in `metastatic-nsclc` | 0 | 2 | 0 |
| `binding` | 110, in `metastatic-nsclc` | 0 | 0 | 0 |
| `defeater` | 110, in `metastatic-nsclc` | 0 | 2 | 0 |
| `cohort` | 34, in `metastatic-nsclc` | 0 | 0 | 0 |
| The other five kinds, `slice` among them | 0 | 0 | 0 | 0 |
| **All** | **551, in 8 groups** | **0** | **4** | **0** |

555 records. Accounted for from git:

- **The 187 results.** `paper-results-fulltext-pool407-w62-2026-12.json` holds 124 rows for PubMed id 32669708
  (the National Lung Matrix Trial) and 10 for 32552111, and `paper-results-fulltext-pool408-w62-2026-12.json`
  holds 25 for 32694610 and 28 for 32757469. 134 and 53 make 187.
- **The 364 graph records.** Pool 408 registers no graph additions. Pool 407 binds the trial's cohort outcomes
  and arm-level safety to `metastatic-nsclc`, and every one of the 364 added keys begins
  `metastatic-nsclc/p407-nlmt-`.
- **The 4 moves.** `os-safety-closure-2026-12.ts` appends its records after every pool's, so the two claims it
  holds in this slice (`ossafe-booster-fatigue`, `ossafe-curb-lung-adverse-events`) and their two defeaters
  (the same ids with `-limit`) sit 110 places later: ordinals 1360 and 1361 became 1470 and 1471, and 1530 and
  1531 became 1640 and 1641. Their bodies did not change. Bindings and cohorts were added at the end of theirs,
  so nothing moved there.
- **No slice record changed.** A slice's record holds its name and the names of its collections, not its
  members, so `slice.ndjson` is the same 72 rows and 15,958 bytes in both editions.

The rest of the wave is outside the ten kinds an edition holds: four files of the entity corpus
(`country-records-cm.ts`, `country-records-jm.ts`, `mced-census.ts`, `papers-cited-wave7.ts`), the full-text
digest under `scripts/reasoning/` and the yield audit in `src/lib/reasoning/ingestion-yield.ts`.

### The four steps

| Step | Changeset | Rows written | Sequence | Edition | Missing, extra, differing | Time | Calls |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Sync `d2494792b` into the empty store | `cs-shadow-d2494792b771-5800cda54ffe` | 143,971 | 1 | 1, recorded | 0, 0, 0 | 201.9 s | 912 |
| B. The same again | none opened | 0 | 1 | 1, not recorded again | 0, 0, 0 | 22.8 s | 314 |
| C. Sync `64d7a8bf3` | `cs-shadow-64d7a8bf3e91-1abf115aed04` | 555 | 2 | 2, recorded | 0, 0, 0 | 48.7 s | 559 |
| D. The same again | none opened | 0 | 2 | 2, not recorded again | 0, 0, 0 | 22.0 s | 317 |

Staging refused no row of either changeset. Steps B and D reported 143,971 and 144,522 records unchanged, staged
nothing, and left the manifest hash, the publication and both materialised files as they were. Publication moved
from nothing to 1 in A and from 1 to 2 in C. At the end the deployment's tip was sequence 2, published 2, nothing
in flight, with editions 1 and 2 on record under the hashes below.

Where the time went, in seconds:

| | Read | Plan | Stage and seal | Promote | Review | Export | Compare with the dump | Materialise | Rebuild and fingerprint |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0.32 | 0.31 | 86.44 (288 calls) | 66.27 (144 calls) | not printed | 27.90 (twice, compared) | 1.61 | 2.01 | 16.65 |
| B | 0.32 | 4.98 | 0 | | | 13.85 (once) | 1.60 | 1.99 | not run |
| C | 0.33 | 4.47 | 0.40 (2 calls) | 0.25 (1 call) | 0.23 | 26.83 (twice, compared) | 1.61 | 2.00 | 12.52 |
| D | 0.32 | 4.48 | 0 | | | 13.56 (once) | 1.59 | 2.00 | not run |

A wave of five kinds cost what a wave of one did: 48.7 s against 48.8 s in integration 1, nearly all of it the
export. The local backend's SQLite file was 986,390,528 bytes at the end.

### Edition 1 is integration 1's edition 2

Integration 1 reached `d2494792b` in two changesets. This run reached it in one, into an empty store.

| | Integration 1, edition 2 | Integration 2, edition 1 |
| --- | --- | --- |
| Dump SHA-256 | `957e66934d5d20c5fcf7c0b3ba4d94bb048f6afc2e9f63babf56bd7c63f63d8c` | the same file |
| Rows, bytes | 143,971 and 137,986,697 | the same |
| Content hash | `e906fdfe4b43a10a1af50e7873e757f1f40599eb276ac815acfa1d58138117f8` | the same, all 64 digits |
| Manifest hash | `0abb0b3c…108a`, sequence 2, parent edition 1 | `fa2c0cff…784a`, sequence 1, no parent |
| Results file | `8383f2a2…9827`, 62,279 rows of 2,126 papers | the same bytes |
| Graph file | `f253979f…6df5`, 81,597 members of 72 slices | the same bytes |
| Nine `.ndjson` files other than `paper-result.ndjson` | | the same rows, bytes and SHA-256, each |
| `paper-result.ndjson` | 62,279 rows, 84,184,600 bytes, `81ae0723…b147` | 62,279 rows, 84,184,600 bytes, `e7b01f65…5a7b` |
| Eight fingerprints | | the same eight lines |

The one file that differs does so in the sequence its lines name and in nothing else. In integration 1 the 188
results of wave 61 landed at sequence 2; here all 62,279 landed at sequence 1. Edition 1 was exported once more
from this deployment (the same manifest hash as step A), the 188 lines whose keys are integration 1's delta were
given `"seq":2` in place of `"seq":1`, and the file then had SHA-256
`81ae0723614f7ec349ee05eca298518c7d2cfbcf479b06ed85ee6650663fb147`, which is integration 1's
(`a-sync-w61/paper-result-sequence-check.json`). The content hash is over each record's kind, key and body
revision and does not see the sequence, which is why it is the value that joins two integrations.

### The two editions

| | Edition 1, `d2494792b` | Edition 2, `64d7a8bf3` |
| --- | --- | --- |
| Dump SHA-256 | `957e66934d5d20c5fcf7c0b3ba4d94bb048f6afc2e9f63babf56bd7c63f63d8c` | `7d7071d83c0d97d7c25a02db5c5f0a7c56d822f8e83364e7b81e63c0fa5609f4` |
| Rows | 143,971 | 144,522 |
| Bytes | 137,986,697 | 138,555,918 |
| Content hash | `e906fdfe4b43a10a1af50e7873e757f1f40599eb276ac815acfa1d58138117f8` | `ec5429d252d328bdcf5c0e3cb97d347e961d9c760bc0391e9d883600c6f272f1` |
| Manifest hash | `fa2c0cffb24aa393040376cf7fb20368c1fd07c2676a10c4e2baa3bf735b784a` | `bdcc2d1ece4a63862debeba28e455b85f5669007a866632039e41a1076c5c223`, parent edition 1 |
| Results file | `8383f2a2832d4611abb1ccfa5f19561c49723b6ff5cbc2f4c0f2cf12b9694827`, 62,279 rows of 2,126 papers | `1d09c67ccac9e7a6eafcbaf377da5852744f6ed82722e23192a3446804d29c3f`, 62,466 rows of 2,130 papers |
| Graph file | `f253979faf04cfd19d941ab44cbc8b5adbb6fe6f9a03d49a7f5b5393ac0a6df5`, 81,597 members of 72 slices | `9d021a618a8e5243f1b6e2f6e156bb490df451482aec8d095c33f4e2c304ea1e`, 81,961 members of 72 slices |

| Kind | Edition 1 | Edition 2 | More |
| --- | --- | --- | --- |
| `paper-result` | 62,279 | 62,466 | 187 |
| `claim` | 25,194 | 25,304 | 110 |
| `binding` | 24,803 | 24,913 | 110 |
| `defeater` | 24,476 | 24,586 | 110 |
| `cohort` | 5,987 | 6,021 | 34 |
| `model-input` | 919 | 919 | 0 |
| `consumer` | 141 | 141 | 0 |
| `decision-model` | 77 | 77 | 0 |
| `slice` | 72 | 72 | 0 |
| `cohort-protocol` | 23 | 23 | 0 |
| **All** | **143,971** | **144,522** | **551** |

The five files of the kinds the wave does not reach are byte for byte the same in the two editions: the same
rows, bytes and SHA-256 in both receipts. The graph file gained 364 members, which is 110, 110, 110 and 34.

### The wave as a changeset

The changeset for `64d7a8bf3` holds 555 rows and 551 bodies: a move names the body its record already has. The
review the deployment returns for it holds the same 555 records, and the set of (kind, key, what it does) equals
the set `delta` computed from the two dump files, with nothing in either that the other lacks
(`delta-check.json`: `reviewEqualsDelta` and `writtenEqualsDelta` both true, `onlyInReview` and `onlyInDelta`
both empty, and the review's own tally a kind equal to the table above). All 555 landed at sequence 2 with
143,967 records untouched. The diff file is 14,807 lines, SHA-256 `ceaa2487…ac16`: 551 lines beginning `add`
(187 results, 110 claims, 110 bindings, 110 defeaters and 34 cohorts), 4 beginning `move`, each with its old and
new ordinal and the same body revision on both sides, and none beginning `change` or `retire`.

### Fingerprints

Rebuilt by `phase3-rebuild.ts` from each edition's two files and compared with the `normal` lines of the
`git.json` its dump wrote.

| Line | Edition 1 (`d2494792b`) | Edition 2 (`64d7a8bf3`) |
| --- | --- | --- |
| `argumentData` | `4bd453cc…0c76` | `c0db84e7…1b23` |
| `decisionModels` | `3066ba37…b3ee` | `3066ba37…b3ee` |
| `citableResults` | `bb5ecb16…40c3` | `086f8936…2d88` |
| `paperResults` | `9dd31e33…77d8` | `4cce26ce…88d1` |
| `argumentGraph` | `aeecf9fd…96c6` | `6adb4e39…c580` |
| `namedSlices` (insertion order) | `ca5d04ac…060a` | `56719214…18d0` |
| `namedSlices` (sorted keys) | `1c06e44b…04f4` | `92860f54…e04c` |
| built (all but the insertion-order slices) | `3d208fd3…2dac` | `43d190c5…265b` |

8 of 8 match git's normal form for both editions; 4 of them also match git in its own key order and none the
line `ingestion-identity.ts` prints, as before. Edition 1's column is integration 1's edition 2 column, line for
line. Seven of the eight lines moved between the two commits, where a wave of results alone moved four: the
argument data and both slice lines now move as well, because a named slice is fingerprinted with its members.
The decision models did not change and their line did not move.

Each edition was rebuilt twice: by the sync, with the code of `21edf96a9`, and in a checkout of its own commit
(`rebuilt-at-d2494792b.json`, `rebuilt-at-64d7a8bf3.json`). Both gave the same eight lines, 8 of 8 against git.

### Receipts

`~/.onco-convex/shadow-integrations/run-2-w61-w62/`: `results.json` holds the four receipts, the delta, the
delta check, the comparison with integration 1 and the final state of the deployment; each step's directory
holds its `receipt.json` and its two materialised files; `a-sync-w61` and `c-sync-w62` also hold the rebuild's
output from the sync and from a checkout of the edition's own commit, and, for the wave,
`diff-cs-shadow-64d7a8bf3e91-1abf115aed04.txt` and `delta-check.json`; `dumps/` holds
`w62-64d7a8bf3.dump.tsv.gz`, which is the older side of integration 3, both `git.json` files and the dump's
timing log. 51 MB, no `.ndjson` file. No sync passed `--keep`, so no manifest file was kept; the receipts hold
every hash a manifest does. The scratch project directory, its SQLite file, its tokens, the exported editions
and the two temporary worktrees were deleted. The server on 3210 and 3211 kept its process id, 6972, and its
start time of 13 December.

Tests on this commit: `python3 -m unittest discover -s packages/convex-mirror -p "test_*.py"` ran 58 and passed
(19 live tests skipped, as they are without `ONCO_EVIDENCE_TEST=1`), and
`node --test packages/convex-mirror/test/*.test.mjs` passed 15 of 15.

## Integration 3: wave 62 to wave 63

*16 December 2026. `64d7a8bf3` (the commit that records pool 407, the last of wave 62 to be recorded) to
`da8e8c8c3` (the commit that records pool 410, the last of wave 63), 13 commits apart. Run from `ec0db3421`, one
commit later, which changes one regular expression in `numericText` in `src/lib/paper-result.ts` and adds two
lines to its test. One laptop, an anonymous local deployment on 3610 and 3611, empty at the start, one client a
scope. No Modal run was needed. 5 min 16 s from the start of the first sync to the end of the fourth, and
7 min 43 s to the deployment stopped.*

This is the third integration in a row and the second whose wave adds results alone. With it the ledger holds
waves 60 to 63 with no gap.

### The older side was not dumped again

The dump of `64d7a8bf3` is the file integration 2 kept, `run-2-w61-w62/dumps/w62-64d7a8bf3.dump.tsv.gz`, with the
`git.json` beside it. Its SHA-256 was checked before use and is the one integration 2's receipt holds,
`7d7071d8…09f4`. Only `da8e8c8c3` was dumped, in a temporary worktree at that commit: 37.8 s alone, 4.11 GB peak
resident memory, 144,706 records in 10 kinds, 16,849,434 bytes gzipped.

### What wave 63 changes

`shadow_sync.py delta` on the two dump files, before anything was written:

| Kind | Added | Changed | Moved | Retired |
| --- | --- | --- | --- | --- |
| `paper-result` | 184, in 4 papers | 0 | 0 | 0 |
| The other nine kinds | 0 | 0 | 0 | 0 |
| **All** | **184, in 4 groups** | **0** | **0** | **0** |

Accounted for from git, row for row:

- **Pool 409, 96 results.** `paper-results-fulltext-pool409-w63-2026-12.json` holds 76 rows for PubMed id
  32642585 (a household survey of breast cancer awareness in Niger) and 20 for 32873244 (unsupervised
  clustering of TAND in tuberous sclerosis complex).
- **Pool 410, 88 results.** `paper-results-fulltext-pool410-w63-2026-12.json` holds 33 rows for 32865804
  (Malaysia's 2017 regulatory approval timelines) and 55 for 33038342 (the TESLA neoantigen consortium).
- **No graph record.** Both pools register with `additions: {}` and say why in a comment: neither paper
  compares treatment options in a typed decision slice. The delta holds no claim, binding, defeater or cohort,
  and nothing moved, because nothing was added to a slice.

96 and 88 make 184. The ingestion ledger's run line for pool 410 gives 88 results added and a span check over 87
of them, 32 for 32865804; the file, the dump and the edition hold 33 for that paper and 88 for the pool.

The rest of the wave is outside the ten kinds an edition holds: three files of the entity corpus
(`country-records-ne.ts`, `papers-cited-wave7.ts`, `rare/tsc-core.ts`), the table grid and the span verifier
under `scripts/reasoning/`, and the yield audit in `src/lib/reasoning/ingestion-yield.ts`.

### The four steps

| Step | Changeset | Rows written | Sequence | Edition | Missing, extra, differing | Time | Calls |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Sync `64d7a8bf3` into the empty store | `cs-shadow-64d7a8bf3e91-d6fb5356fdac` | 144,522 | 1 | 1, recorded | 0, 0, 0 | 210.3 s | 921 |
| B. The same again | none opened | 0 | 1 | 1, not recorded again | 0, 0, 0 | 22.3 s | 317 |
| C. Sync `da8e8c8c3` | `cs-shadow-da8e8c8c37b3-03ebb7692e25` | 184 | 2 | 2, recorded | 0, 0, 0 | 50.6 s | 558 |
| D. The same again | none opened | 0 | 2 | 2, not recorded again | 0, 0, 0 | 23.1 s | 317 |

Staging refused no row of either changeset. Steps B and D reported 144,522 and 144,706 records unchanged, staged
nothing, and left the manifest hash, the publication and both materialised files as they were. Publication moved
from nothing to 1 in A and from 1 to 2 in C. At the end the deployment's tip was sequence 2, published 2, nothing
in flight, with editions 1 and 2 on record under the hashes below.

Where the time went, in seconds:

| | Read | Plan | Stage and seal | Promote | Review | Export | Compare with the dump | Materialise | Rebuild and fingerprint |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0.33 | 0.33 | 90.30 (290 calls) | 69.81 (146 calls) | not printed | 28.44 (twice, compared) | 1.64 | 1.99 | 16.99 |
| B | 0.33 | 4.69 | 0 | | | 13.60 (once) | 1.60 | 2.00 | not run |
| C | 0.33 | 4.80 | 0.19 (1 call) | 0.10 (1 call) | 0.12 | 28.26 (twice, compared) | 1.66 | 2.05 | 13.01 |
| D | 0.33 | 4.59 | 0 | | | 14.41 (once) | 1.60 | 2.11 | not run |

The three waves cost 48.8 s, 48.7 s and 50.6 s to land, whatever they held, and nearly all of each is the export
of the whole edition twice. The local backend's SQLite file was 987,676,672 bytes at the end.

### Edition 1 is integration 2's edition 2

Integration 2 reached `64d7a8bf3` in two changesets. This run reached it in one, into an empty store.

| | Integration 2, edition 2 | Integration 3, edition 1 |
| --- | --- | --- |
| Dump SHA-256 | `7d7071d83c0d97d7c25a02db5c5f0a7c56d822f8e83364e7b81e63c0fa5609f4` | the same file |
| Rows, bytes | 144,522 and 138,555,918 | the same |
| Content hash | `ec5429d252d328bdcf5c0e3cb97d347e961d9c760bc0391e9d883600c6f272f1` | the same, all 64 digits |
| Manifest hash | `bdcc2d1e…c223`, sequence 2, parent edition 1 | `df68c5ee…efc5`, sequence 1, no parent |
| Results file | `1d09c67c…9c3f`, 62,466 rows of 2,130 papers | the same bytes |
| Graph file | `9d021a61…ea1e`, 81,961 members of 72 slices | the same bytes |
| `cohort-protocol`, `consumer`, `decision-model`, `model-input`, `slice` | | the same rows, bytes and SHA-256, each |
| `paper-result.ndjson` | 62,466 rows, 84,503,746 bytes, `ebfc2a26…875e` | the same rows and bytes, `7360c965…ed73` |
| `claim.ndjson` | 25,304 rows, 23,368,014 bytes, `322a105c…aecf` | the same rows and bytes, `7e2d2938…81a2` |
| `binding.ndjson` | 24,913 rows, 13,257,568 bytes, `36c4d053…1b1a` | the same rows and bytes, `33d129d0…3f2d` |
| `defeater.ndjson` | 24,586 rows, 14,070,474 bytes, `dd44c38e…946a` | the same rows and bytes, `e2b81b74…8f18` |
| `cohort.ndjson` | 6,021 rows, 2,162,381 bytes, `68016de4…36a3` | the same rows and bytes, `e4c0c235…0ad5` |
| Eight fingerprints | | the same eight lines |

Five files differ this time, where one did in integration 2, because wave 62 wrote to five kinds. They differ in
the sequence their lines name and in nothing else. Edition 1 was exported once more from this deployment (the
same manifest hash as step A). The 555 lines whose keys are the delta of wave 62, taken from integration 1's
kept dump of `d2494792b` and this run's older dump, were given `"seq":2` in place of `"seq":1`: 187 results,
112 claims, 110 bindings, 112 defeaters and 34 cohorts, the four moved records among them. Each of the five
files then had the SHA-256 integration 2's receipt holds for it (`a-sync-w62/sequence-check.json`).

### The two editions

| | Edition 1, `64d7a8bf3` | Edition 2, `da8e8c8c3` |
| --- | --- | --- |
| Dump SHA-256 | `7d7071d83c0d97d7c25a02db5c5f0a7c56d822f8e83364e7b81e63c0fa5609f4` | `6372a002e5b3939fda09ab86fe17fc4d2b0d3da393374c44a359d807d4c1cf98` |
| Rows | 144,522 | 144,706 |
| Bytes | 138,555,918 | 138,821,540 |
| Content hash | `ec5429d252d328bdcf5c0e3cb97d347e961d9c760bc0391e9d883600c6f272f1` | `27663bcb4322be85f0c89747139647275611b37c6e8f98d402112765ecbc506b` |
| Manifest hash | `df68c5ee10c232410a9fad560a3e3cd6775a60aaff30bc1620fabfe83fb8efc5` | `718b6d267e6fa76bdba16c9d46d0e376e07d49a50e62120e18cb7c763e692cd5`, parent edition 1 |
| Results file | `1d09c67ccac9e7a6eafcbaf377da5852744f6ed82722e23192a3446804d29c3f`, 62,466 rows of 2,130 papers | `ee99d8646ada322d2050c4b9bdce51c7cdd064af6359ba16c2ab5884f2eded60`, 62,650 rows of 2,134 papers |
| Graph file | `9d021a618a8e5243f1b6e2f6e156bb490df451482aec8d095c33f4e2c304ea1e`, 81,961 members of 72 slices | the same |

| Kind | Edition 1 | Edition 2 | More |
| --- | --- | --- | --- |
| `paper-result` | 62,466 | 62,650 | 184 |
| `claim` | 25,304 | 25,304 | 0 |
| `binding` | 24,913 | 24,913 | 0 |
| `defeater` | 24,586 | 24,586 | 0 |
| `cohort` | 6,021 | 6,021 | 0 |
| `model-input` | 919 | 919 | 0 |
| `consumer` | 141 | 141 | 0 |
| `decision-model` | 77 | 77 | 0 |
| `slice` | 72 | 72 | 0 |
| `cohort-protocol` | 23 | 23 | 0 |
| **All** | **144,522** | **144,706** | **184** |

The nine files other than `paper-result.ndjson` are byte for byte the same in the two editions: the same rows,
bytes and SHA-256 in both receipts. `paper-result.ndjson` went from 84,503,746 to 84,769,368 bytes and from
`7360c965…ed73` to `6aea6dcd…a09e`.

### The wave as a changeset

The changeset for `da8e8c8c3` holds 184 rows and 184 bodies. The review the deployment returns for it holds the
same 184 records, each an addition, and the set of (kind, key, what it does) equals the set `delta` computed
from the two dump files, with nothing in either that the other lacks (`delta-check.json`: `reviewEqualsDelta`
and `writtenEqualsDelta` both true, `onlyInReview` and `onlyInDelta` both empty, and the review's own tally a
kind equal to the table above). All 184 landed at sequence 2 with 144,522 records untouched. The diff file is
7,056 lines, SHA-256 `712be4cd…c451`: 184 lines beginning `add` (76, 20, 33 and 55 for the four papers) and none
beginning `change`, `move` or `retire`.

### Fingerprints

Rebuilt by `phase3-rebuild.ts` from each edition's two files and compared with the `normal` lines of the
`git.json` its dump wrote.

| Line | Edition 1 (`64d7a8bf3`) | Edition 2 (`da8e8c8c3`) |
| --- | --- | --- |
| `argumentData` | `c0db84e7…1b23` | `c0db84e7…1b23` |
| `decisionModels` | `3066ba37…b3ee` | `3066ba37…b3ee` |
| `citableResults` | `086f8936…2d88` | `d9c0a61a…83f6` |
| `paperResults` | `4cce26ce…88d1` | `a7a41f2b…3519` |
| `argumentGraph` | `6adb4e39…c580` | `c4321662…1ce7` |
| `namedSlices` (insertion order) | `56719214…18d0` | `56719214…18d0` |
| `namedSlices` (sorted keys) | `92860f54…e04c` | `92860f54…e04c` |
| built (all but the insertion-order slices) | `43d190c5…265b` | `9b044193…3f05` |

8 of 8 match git's normal form for both editions; 4 of them also match git in its own key order and none the
line `ingestion-identity.ts` prints, as before. Edition 1's column is integration 2's edition 2 column, line for
line. Four of the eight lines moved between the two commits and the four that take no result rows did not, as
in integration 1 and as a wave of results alone should.

Each edition was rebuilt twice: by the sync, with the code of `ec0db3421`, and in a checkout of its own commit
(`rebuilt-at-64d7a8bf3.json`, `rebuilt-at-da8e8c8c3.json`). Both gave the same eight lines and counts, 8 of 8
against git; the two outputs differ in the time and memory they report and in nothing else.

### Receipts

`~/.onco-convex/shadow-integrations/run-3-w62-w63/`: `results.json` holds the four receipts, the delta, the
delta check, the comparison with integration 2 and the final state of the deployment; each step's directory
holds its `receipt.json` and its two materialised files; `a-sync-w62` and `c-sync-w63` also hold the rebuild's
output from the sync and from a checkout of the edition's own commit; `a-sync-w62` holds `sequence-check.json`
and `c-sync-w63` holds `diff-cs-shadow-da8e8c8c37b3-03ebb7692e25.txt` and `delta-check.json`; `dumps/` holds
`w63-da8e8c8c3.dump.tsv.gz`, which is the older side of an integration 4, both `git.json` files and the dump's
timing log. 51 MB in 32 files, no `.ndjson` file. No sync passed `--keep`. The scratch project directory, its
SQLite file, its tokens, the exported editions and the two temporary worktrees were deleted, and nothing
listens on 3610 or 3611. The server on 3210 and 3211 kept its process id, 6972, and its start time of
13 December (`shared-3210-before.txt`, `shared-3210-after.txt`).

Tests on this commit: `python3 -m unittest discover -s packages/convex-mirror -p "test_*.py"` ran 58 and passed
(19 live tests skipped, as they are without `ONCO_EVIDENCE_TEST=1`), and
`node --test packages/convex-mirror/test/*.test.mjs` passed 15 of 15.

## Integration 4: wave 63 to wave 72

*16 December 2026. `da8e8c8c3` to `c1e6f42b7`, 107 commits. This run crossed nine waves in one changeset.
The four syncs took 5 min 23 s wall time, including the checks between them. The scratch server on 3610 and
3611 stopped 5 min 33 s after the first sync started. Parity continued from the exported files. All work ran
locally, with no Modal jobs ($0.00).*

### The two dumps

The wave 63 dump came from integration 3. Its SHA-256 matched both its original metadata and the earlier
receipt. It predates the stamp, so step A used the full commit from that receipt. Its edition reproduced the
previous content hash, both materialised files and all eight fingerprints at sequence 1 instead of 2.

The updated dumper ran from a temporary directory against the clean source tree at `c1e6f42b7`. A second
run from the edited worktree recorded `dirty: true` and produced the same compressed bytes. Step C used
the clean dump and verified its full stamp without an override. Giving the same archive the wave 63 label produced a
refusal with zero deployment calls (`rejected-label/receipt.json`). Both editions used the schemas and rebuild
code from `c1e6f42b7`, including the new `first-response` time origin, inclusive bounds
(`less-than-or-equal` and `greater-than-or-equal`) and the optional model name for score differences.

| | Wave 63 | Wave 72 |
| --- | --- | --- |
| Git commit | `da8e8c8c37b38cf16bf92b181698559b8446fb3c` | `c1e6f42b7458e47420a23faa2cb4ab9190f15921` |
| Dump SHA-256 | `6372a002e5b3939fda09ab86fe17fc4d2b0d3da393374c44a359d807d4c1cf98` | `25b7aa2c6a4b8637cc47dcf3c1ab2da9ac455147d203d0f89ca5bae13ac41f21` |
| Content SHA-256 | `27663bcb4322be85f0c89747139647275611b37c6e8f98d402112765ecbc506b` | `cb3d8985de921f013b0789d6b2b538e7a98f526318027ff268943e75147362fe` |
| Manifest SHA-256 | `9812329e2658fb7257115d4b834c42e35a1928be0d1203f5ddda24e306b88ea0` | `2434c940ffc5c2225d1f39bedfe5839f9b4a21dc8624a8737d096e67b107ccc1` |
| Rows | 144,706 | 147,909 |
| Papers | 2,134 | 2,169 |
| Members of 72 slices | 81,961 | 82,471 |

### What changed

| Kind | Wave 63 | Wave 72 | Net | Changed | Moved | Retired |
| --- | --- | --- | --- | --- | --- | --- |
| `paper-result` | 62,650 | 65,343 | +2,693 | 6 | 0 | 0 |
| `claim` | 25,304 | 25,457 | +153 | 0 | 2 | 0 |
| `binding` | 24,913 | 25,066 | +153 | 0 | 0 | 0 |
| `defeater` | 24,586 | 24,739 | +153 | 0 | 2 | 0 |
| `cohort` | 6,021 | 6,072 | +51 | 0 | 0 | 0 |
| `model-input`, `consumer`, `decision-model`, `slice`, `cohort-protocol` | 1,232 | 1,232 | 0 | 0 | 0 | 0 |
| **All** | **144,706** | **147,909** | **+3,203** | **6** | **4** | **0** |

Pools 411 through 428 account for all 2,693 added result rows. Five slices gained graph members. Two claims
and two defeaters in `metastatic-nsclc` moved forward 11 places apiece and kept their revisions.

This was the first integration to change existing bodies. The six edits were the `sourceConflict` disclosures
for `28379796/p08-heme-ifm2009-cr`, `32678716/b25-nala-os` and `38252908/csccm-ktr-orr`, and removal of
`resamples` from results `@29`, `@38` and `@51` of paper 33038342. Trial card and review edits outside the ten
kinds remain in Git. This check covers only the records in the edition.

### The four steps

| Step | Changeset | Written | Sequence | Missing, extra, differing | Time | Calls |
| --- | --- | --- | --- | --- | --- | --- |
| A. Load wave 63 into an empty store | `cs-shadow-da8e8c8c37b3-bedf3727847e` | 144,706 | 1 | 0, 0, 0 | 205.68 s | 919 |
| B. Repeat wave 63 | none | 0 | 1 | 0, 0, 0 | 23.35 s | 317 |
| C. Apply waves 64 through 72 | `cs-shadow-c1e6f42b7458-2656e482bafb` | 3,213 | 2 | 0, 0, 0 | 57.85 s | 666 |
| D. Repeat wave 72 | none | 0 | 2 | 0, 0, 0 | 30.28 s | 323 |

Step C's `--previous` check matched the live baseline to wave 63. The plan and the deployment's review each
matched all 3,213 (kind, key, action) entries in the dump delta. The write count was 3,213, with 144,696
records unchanged. Both repeats staged and wrote zero rows, kept their manifests and materialised files and
left publication in place. The final tip was sequence 2, published 2, with nothing in flight.

### Fingerprints and parity

Both editions matched all eight fingerprints of Git's normal form. Four of eight also matched in Git's
original key order on each side. Neither matched any line of the unnormalised identity script.

`phase3-parity-surfaces.ts` ran all three groups locally without an item limit. **14 of 14 surfaces were
byte-identical to Git's normal form**, and the edited control differed on all 14. Wall time from the first
sync through the last parity result was 13 min 37 s. The checks used the files from step C.

| Group | Items compared |
| --- | --- |
| Ask | 25,699 index entries, 136 served files, 43 answers, 107 reasoning cards, 43 retrieval rankings |
| Decisions | 25,457 claim standings, 807 model evaluations, 77 plans and sets of open questions, 10 graph audits |
| Payloads | 81 reasoning API files, 149 lineage files, 25,460 proof hashes, 2,169 paper result sets, 82,471 argument records |

**10 of 14 surfaces were also byte-identical to Git as assembled.** Key order differed in 102 lineage files,
8 paper result sets and 1,462 argument records. In the fourth surface, the graph audits, `staleNotes` walked
applicability keys in a different order. Sorting both lists confirmed the same 2,476 entries, with 69 positions
different across 34 claims (`stale-notes.json`). All 2,169 entity records printing results carried the same
bytes as the edition. No reader was switched to the edition and no page build ran from it.

### Receipts and tests

`~/.onco-convex/shadow-integrations/run-4-w63-to-w72/` holds `results.json`, the four step receipts and
materialised files, the step C diff, `delta.json`, the parity reports and test logs. The next run can reuse
`dumps/w72-c1e6f42b7.dump.tsv.gz` with `dumps/w72-c1e6f42b7.git.json`.

The default Python suite passed 44 tests and skipped 19 opt-in tests. With both live suites enabled, all 63
passed on fresh disposable stores on 3410/3411 and 3610/3611. All 15 Node tests passed. The shared server on
3210/3211 kept PID 6972 and its 13 December start time. Nothing was pushed or deployed to a hosted service.

## Friction met on a real wave

The first three integrations ran without changing code. Integration 4 closes items 1 and 8.

1. **Closed in integration 4.** Earlier dumps had no commit, so an operator could label a dump with another
   commit and the receipt would repeat it. [The stamp check](#4-check-the-commit-and-the-changeset) now
   verifies the label against the metadata before any deployment call.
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
8. **Closed in integration 4 by `sync --previous`.** Checking the review against the dump delta used to
   require a separate Python script or the two deployments of the recovery drill. The receipt now carries
   the check when the older dump is supplied.
9. **Keeping the manifest means keeping the edition.** `--keep` leaves 138 MB of `.ndjson`; without it the
   `manifest.json` goes too. In this run both were kept, the manifests copied out and the rest deleted. The
   receipt holds every hash the manifest does, so the runbook does not pass `--keep`.
10. **Nothing carries from one integration to the next.** With the deployment deleted each time, "three in a
    row" is three separate pairs that share a commit, joined by a content hash. One shadow deployment kept
    between waves would make each integration a single 50 s sync and would exercise sequences 3, 4 and 5. Where
    that deployment lives and who holds its tokens is the open owner question at the end of Phase 3B.

Met on integration 2, the first wave to reach the graph:

11. **A wave that adds graph records moves records it does not touch.** A record's place in its slice is an
    ordinal, and `os-safety-closure-2026-12.ts` appends after every pool. Pool 407's 110 claims and 110
    defeaters pushed that file's two claims and two defeaters in the slice 110 places on, so the changeset is
    555 rows for 551 additions. The delta and the review agree on all four, and the diff prints each as a
    `move` with both ordinals. A reader of a wave's diff should expect as many moves as the closure holds
    records in the slices the wave adds to.
12. **The same commit does not give the same files in two integrations.** Each `.ndjson` line carries the
    sequence its record landed at, so a kind the previous wave wrote to has another SHA-256 when the commit is
    synced whole. The content hash and both materialised files are the same, and they are what the ledger
    joins on. Showing that `paper-result.ndjson` differed in the sequence alone took one more export and
    twenty lines of Python. A per-file hash with the sequence set aside, in the receipt, would make it a
    comparison of two receipts.
13. **Kept dumps are named two ways.** Step 5 of the runbook writes `dumps/new.dump.tsv.gz`; the measured runs
    of integrations 1 and 2 named theirs for the wave and the commit (`w62-64d7a8bf3.dump.tsv.gz`). Integration
    3 reads the second form.

Met on integration 3:

14. **The checkout that runs the sync is rarely the newer commit.** The branch this ran from is one commit past
    the one that records wave 63's last pool, and that commit edits `src/lib/paper-result.ts`, the file the
    result schema is exported from. So every row of both changesets was checked by the schemas of `ec0db3421`, and both receipts say so in
    `schemaGitSha`. The edit is to `numericText`, which `reviewResultNumbers` calls and `PaperResultSchema` does
    not, and a rebuild in a checkout of each commit agreed. That was again read and checked by hand (item 7).
    Running the sync from the temporary worktree at the newer commit would make the receipt's schema commit and
    its dump's commit the same.
15. **The sequence check reaches two integrations back.** To show that five files differed from integration 2's
    in the sequence alone, the keys wave 62 wrote were needed, and so was integration 1's kept dump of
    `d2494792b`. `shadow_sync.py` already computes a hash a kind with the sequences left out (`envelopes`, for
    `restore`); a receipt that carried it would join two integrations without the dump before the last
    (item 12).
16. **A kept dump is kept for ever unless someone prunes it.** Each integration leaves 51 to 67 MB of receipts,
    17 MB of it the dump the next one reads. After the next integration the dump two back is only needed for
    item 15.
