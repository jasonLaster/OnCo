# Operating the Convex mirror

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](CUTOVER.md) lists what has landed and what still waits.

Use the [Explorer checks](#check-the-explorer) for public queries, the [Git snapshot commands](#root-scripts)
for files at a commit and the [edition commands](#build-from-an-edition) for the public site's build input.
The [storage reference](STORAGE.md) explains what each stores.

## Check the Explorer

Run these [package scripts](../../packages/convex-mirror/package.json#L10) in `packages/convex-mirror/`.
The public checks need [connection settings](#choose-the-endpoint). Only the tests ran here.

| Command | What it checks |
| --- | --- |
| [bun run status](../../packages/convex-mirror/src/explorer-sync.ts#L728) | Reads the overview. Check the Git commit, sync time, promotion in flight and published sequence. The edition count covers the returned list. |
| [bun run verify](../../packages/convex-mirror/src/explorer-sync.ts#L761) | Checks overview thresholds, drug and trial searches, a paper entity, conflict results, a reasoning slice and revision history. A failed check returns a nonzero exit status. It does not call the separate paper results query or compare every row with Git. |
| [bun run test](../../packages/convex-mirror/package.json#L13) | Runs the Bun tests under `src/`. The [disposable ledger test](../../packages/convex-mirror/src/mirror.test.ts#L141) runs only with `ONCO_LEDGER_RACE=1`. |

## Choose the endpoint

All `.convex/` paths below are relative to `packages/convex-mirror/`. Git ignores this directory.
Keep private settings out of the browser, command output shared with others and the repository.

| Use | Local | Cloud |
| --- | --- | --- |
| Authenticated HTTP actions | Loopback port 3211 for `/mirror` and `/evidence` | The HTTP actions origin ending in `.convex.site` |
| Public queries | Loopback port 3210 | The client origin ending in `.convex.cloud` |
| [Vite client](../../packages/convex-explorer/src/main.tsx#L28) | The [dev script](../../packages/convex-explorer/package.json#L7) serves on loopback port 4173 and the app defaults to the local query port. | Set `VITE_CONVEX_URL` to the public client origin before starting Vite or building. It must contain no credentials. |

For `explorer-sync.ts` and `edition-cutover.ts` the [config loader](../../packages/convex-mirror/src/client.ts#L39)
takes `--config FILE` first. Otherwise it uses `ONCO_MIRROR_SITE` and `ONCO_MIRROR_TOKEN` together
if both are set, then falls back to `.convex/onco-local.json`. A file needs `site` and `token` and may also have `convexUrl`.

Both public checks go through that loader, even with `--convex-url URL`. The flag overrides the query
address for `status` and `verify` only. With environment credentials the next choices are `VITE_CONVEX_URL`
and `CONVEX_URL`, in that order. With file credentials the next choice is the file's `convexUrl`. Otherwise
the loader [derives the query origin](../../packages/convex-mirror/src/client.ts#L31) from the site using the port or
suffix above. The [public request](../../packages/convex-mirror/src/client.ts#L146) sends no bearer credential.

[Evidence and recovery](../../packages/convex-mirror/src/evidence-cli.ts#L79) use a different lookup.
For deployment calls, `--config FILE` supplies the settings directly. Otherwise `evidence-cli.ts` and
`shadow-sync.ts` read `.convex/onco-evidence.json` if present, falling back to `.convex/onco-local.json`.
The site comes from `ONCO_EVIDENCE_SITE`, then `ONCO_MIRROR_SITE`, then the file. The token comes
from `ONCO_EVIDENCE_TOKEN`, then `ONCO_MIRROR_TOKEN`, then the file. The `evidence-cli.ts` option
`--as SCOPE` selects
`tokens[SCOPE]` from the file instead of the single token. [Recovery](../../packages/convex-mirror/src/shadow-sync.ts#L52)
selects `stage`, `promote` and `export` separately when `tokens` exists and uses the single token otherwise.

These four tools [require loopback](../../packages/convex-mirror/src/client.ts#L91) for authenticated
calls unless you pass `--allow-remote`. Check the destination before enabling it. The public Explorer
queries do not use this guard. The [phase0 and phase3](../../packages/convex-mirror/src/evidence-cli.ts#L363)
and [phase3b](../../packages/convex-mirror/src/shadow-sync.ts#L696) drills still require loopback.

[Snapshots](../../packages/convex-mirror/src/mirror.ts#L275) use `ONCO_MIRROR_SITE` and
`ONCO_MIRROR_TOKEN`. With no site set they look for `.convex/onco-local.json`. Saved credentials
require `http://127.0.0.1:PORT`. For a hosted destination supply an HTTPS `.convex.site` origin and
token through the environment. The ops CLI differs: its store of record is the hosted deployment,
found through the environment pair or a credentials file registered with `ops register FILE`,
never `.convex/onco-local.json`. Its writes wait in one queue for the machine under `~/.onco-modal/ops/`
([continual improvement](../ops/CONTINUAL-IMPROVEMENT.md#where-writes-go)). [Complete archives](../../packages/convex-mirror/src/mirror.ts#L246)
(`ONCO_MIRROR_LOCAL_ARCHIVE=1`) require loopback. Neither command takes `--allow-remote`.

## Sync the Explorer

**Write operation, not run here.** Run [sync](../../packages/convex-mirror/src/explorer-sync.ts#L579) from the
repository root on Node through tsx. Never run it with Bun: see [Runtime for revision writers](#runtime-for-revision-writers).

```sh
npx tsx packages/convex-mirror/src/explorer-sync.ts sync
```

It loads the full corpus, so run it on a corpus runner with the intended checkout and destination. It imports the
[corpus modules](EXPLORER.md#what-the-totals-count) and stamps the result with Git `HEAD`. Check the working files and
`ONCO_CONTENT_SOURCE` before syncing.

**The default sync needs the matching published edition and writes derived tables only.** It refuses unless the repository
pin (`convex-edition.lock.json`) names the published edition, the committed sequence, publication pointer and published
summary agree, and nothing is in flight. It then writes the catalogue entities, the evidence search index (including the
paper-result facet signatures), claim documents, decisions and option cards, the trial catalogue with its protocol
summaries, the edges and the statistics row, and prunes stale entries from those tables. It does not stage, retire or publish
evidence, and it never moves a head or the publication pointer.

**Staging, retirement and publication happen only with the explicit `--promote-evidence` flag or through the edition
writer** (`promote-all`, see [Build from an edition](#build-from-an-edition)). With `--promote-evidence` the sync
[stages and promotes](../../packages/convex-mirror/src/evidence.ts#L306) changed results and graph rows, and when the
promotion sequence needs publication the [edition writer](../../packages/convex-mirror/src/evidence.ts#L280) exports it twice
in memory, compares the manifest hashes, records the edition and requests publication against the previous pointer.

**First-time setup.** A deployment with no matching published edition fails the default preflight. Create and pin the
edition first, using the bootstrap in [Build from an edition](#build-from-an-edition) (`promote-all`, then `materialize`
and the pin), and only then sync. Check the receipt and run the public checks again. Compare the reported commit,
promotion sequence and published sequence. The receipt's `runtime` field names the Node and zlib that computed the
revisions.

| [Sync option](../../packages/convex-mirror/src/explorer-sync.ts#L856) | Effect |
| --- | --- |
| `--allow-remote` | Permits the authenticated clients to use a non-loopback site. |
| `--promote-evidence` | Opt in to staging, retiring, promoting and publishing the evidence graph from the checkout before the derived tables. It cannot be combined with `--skip-evidence`. |
| `--workers N` | Sets concurrency for selected reads and batch writes. The default is 4. |
| `--skip-evidence` | The default. Leaves the graph unchanged but still reads publication and tip through `/evidence`. It still writes the catalogue, search index and stats. Those can then describe a different corpus from the live heads. |
| `--all-edges` | Replaces connections for every current entity. By default the initial sync writes all groups and later runs replace groups for changed entities. |
| `--skip-edges` | Skips edge replacement even with `--all-edges`. Pruning stale entities still removes their own edge lists. Use a full edge refresh to catch up after skipping replacements. |

The [evidence kinds](../../packages/convex-mirror/src/evidence.ts#L24) synced here exclude `entity`.
Sync writes the Explorer catalogue separately. To include catalogue revisions in an edition, use
[`promote-all`](#build-from-an-edition).

## Runtime for revision writers

Three commands compute revisions and write them to the hosted store: `edition-cutover.ts promote-all`,
`explorer-sync.ts sync` and `pool-promote.ts --apply`. They must run on a runtime whose `deflateRawSync` produces the same
bytes as the writer that wrote the live heads. An entity row and a slice row carry `_editionOrder`, a deflate-compressed
record of the original field order, and the row revision is the SHA-256 of the canonical body, so the compressed bytes are
part of the revision. Bun's zlib and a Node linked to the system zlib compress it differently. Every other kind is a plain
SHA-256 of canonical JSON and is the same on every runtime.

**What Bun changes on the Edition 42 pin: 23,627 of the 27,918 entity revisions and all 72 slice revisions** (4,291
entities happen to compress to the same bytes). A Node built against the system zlib changes all 27,918 entities and all 72
slices. The other 216,982 rows are unchanged on every runtime.

Run all three from the repository root on an **official Node.js build through tsx**. The minimum is Node 22.18, 24 or 26,
where `import.meta.main` is set for the entry file. Node 20 does not set it, so there the entry check compares the real path
of the script, and the commands work only as the relative commands below, with the `.ts` extension. Any other spelling of
the path that the loader alone resolves (no extension) can make the command exit 0 without doing anything.

```sh
npx tsx packages/convex-mirror/src/explorer-sync.ts sync
```

It loads the full corpus, so run it on a corpus runner with the intended checkout and destination. It imports the
[corpus modules](EXPLORER.md#what-the-totals-count) and stamps the result with Git `HEAD`. Check the working files and
`ONCO_CONTENT_SOURCE` before syncing.

**The default sync needs the matching published edition and writes derived tables only.** It refuses unless the repository
pin (`convex-edition.lock.json`) names the published edition, the committed sequence, publication pointer and published
summary agree, and nothing is in flight. It then writes the catalogue entities, the evidence search index (including the
paper-result facet signatures), claim documents, decisions and option cards, the trial catalogue with its protocol
summaries, the edges and the statistics row, and prunes stale entries from those tables. It does not stage, retire or publish
evidence, and it never moves a head or the publication pointer.

**Staging, retirement and publication happen only with the explicit `--promote-evidence` flag or through the edition
writer** (`promote-all`, see [Build from an edition](#build-from-an-edition)). With `--promote-evidence` the sync
[stages and promotes](../../packages/convex-mirror/src/evidence.ts#L306) changed results and graph rows, and when the
promotion sequence needs publication the [edition writer](../../packages/convex-mirror/src/evidence.ts#L280) exports it twice
in memory, compares the manifest hashes, records the edition and requests publication against the previous pointer.

**First-time setup.** A deployment with no matching published edition fails the default preflight. Create and pin the
edition first, using the bootstrap in [Build from an edition](#build-from-an-edition) (`promote-all`, then `materialize`
and the pin), and only then sync. Check the receipt and run the public checks again. Compare the reported commit,
promotion sequence and published sequence. The receipt's `runtime` field names the Node and zlib that computed the
revisions.

| [Sync option](../../packages/convex-mirror/src/explorer-sync.ts#L856) | Effect |
| --- | --- |
| `--allow-remote` | Permits the authenticated clients to use a non-loopback site. |
| `--promote-evidence` | Opt in to staging, retiring, promoting and publishing the evidence graph from the checkout before the derived tables. It cannot be combined with `--skip-evidence`. |
| `--workers N` | Sets concurrency for selected reads and batch writes. The default is 4. |
| `--skip-evidence` | The default. Leaves the graph unchanged but still reads publication and tip through `/evidence`. It still writes the catalogue, search index and stats. Those can then describe a different corpus from the live heads. |
| `--all-edges` | Replaces connections for every current entity. By default the initial sync writes all groups and later runs replace groups for changed entities. |
| `--skip-edges` | Skips edge replacement even with `--all-edges`. Pruning stale entities still removes their own edge lists. Use a full edge refresh to catch up after skipping replacements. |

The [evidence kinds](../../packages/convex-mirror/src/evidence.ts#L24) synced here exclude `entity`.
Sync writes the Explorer catalogue separately. To include catalogue revisions in an edition, use
[`promote-all`](#build-from-an-edition).

## Runtime for revision writers

Three commands compute revisions and write them to the hosted store: `edition-cutover.ts promote-all`,
`explorer-sync.ts sync` and `pool-promote.ts --apply`. They must run on a runtime whose `deflateRawSync` produces the same
bytes as the writer that wrote the live heads. An entity row and a slice row carry `_editionOrder`, a deflate-compressed
record of the original field order, and the row revision is the SHA-256 of the canonical body, so the compressed bytes are
part of the revision. Bun's zlib and a Node linked to the system zlib compress it differently. Every other kind is a plain
SHA-256 of canonical JSON and is the same on every runtime.

**What Bun changes on the Edition 42 pin: 23,627 of the 27,918 entity revisions and all 72 slice revisions** (4,291
entities happen to compress to the same bytes). A Node built against the system zlib changes all 27,918 entities and all 72
slices. The other 216,982 rows are unchanged on every runtime.

Run all three from the repository root on an **official Node.js build through tsx**. The minimum is Node 22.18, 24 or 26,
where `import.meta.main` is set for the entry file. Node 20 runs them only through the relative command written below,
from the repository root: its entry check falls back to a real-path comparison of the script path, which an extensionless
path or a path the loader alone resolves does not satisfy, and the command would then exit 0 without doing anything.

```sh
npx tsx packages/convex-mirror/src/explorer-sync.ts sync
npx tsx packages/convex-mirror/src/edition-cutover.ts promote-all
npx tsx packages/convex-mirror/src/pool-promote.ts --bundle FILE --apply
```

Do not use `bun run` for them, and do not use a Node built against the system zlib (the Homebrew one reports a plain
`1.2.12`). The guard does not trust a version string: [assertRevisionRuntime](../../packages/convex-mirror/src/revision-runtime.ts)
compresses fixed payloads and compares the output with a pinned SHA-256, and refuses with the command, the runtime and this
fix when the bytes differ. It runs before credentials are read or the corpus is built, and there is no override. For
`pool-promote.ts --apply` it runs only for a plan that contains entity or slice rows; dry runs and review-only writes are
unaffected. `status`, `verify`, `materialize` and `verify-parity` compute no revisions and run anywhere.

Measured on the pinned Edition 42 (244,972 live heads, 21 December 2026, offline against the edition artifacts and a saved
dump of the live heads; the writer is `rowsFromGit`):

| Runtime | zlib | Entities (27,918) | Slices (72) | Other kinds (216,982) |
| --- | --- | --- | --- | --- |
| Node 20.20.2 (reviewer), 24.22.3, 26.13.1, 26.14.0, 26.15.0, 26.15.1 (official builds) | bundled | 27,918 | 72 | all |
| Bun 1.4.5 | its own | 4,291 | 0 | all |
| Node 26.15.0 (Homebrew) | system 1.2.12 | 0 | 0 | all |

(Node 20.20.2 is the independent reviewer's measurement, which I did not repeat.) The Explorer slice revision is built by
the same function as the edition writer's head
([sliceEvidenceBody](../../packages/convex-mirror/src/edition-cutover.ts)) from the slices as authored. A JSON round trip
drops keys whose value is explicitly undefined, and the edition records them in the field order, so a revision built from the
projection differs from the head. At Edition 42 that affected 71 of the 72 slices (29,742 fields). The test
`src/revision-parity.test.ts` pins both facts, and with `ONCO_LIVE_HEADS=<saved heads.jsonl>` under Node it compares the 72
slice revisions with the live heads.

## Which credentials work

The [HTTP router](../../packages/convex-mirror/convex/http.js#L11) checks `ONCO_MIRROR_TOKEN` on
`/mirror`. The [evidence route](../../packages/convex-mirror/convex/evidenceHttp.js#L22) checks the
operation against [its scope table](../../packages/convex-mirror/convex/lib/auth.js#L11). Both require
a bearer credential of at least 32 characters. An unknown credential returns 401. A known credential
without the required evidence scope returns 403.

| Evidence scope | Operations |
| --- | --- |
| Any recognised scope | `tip`, `changeset`, `history`, `review`, `published`, `edition` |
| `stage` or `export` | `heads`, `live` |
| `stage` | `tail`, `group`, `revs`, `open`, `stage`, `seal` |
| `promote` | `promote`, forward `publish` |
| `export` | `kinds`, `page`, `bodies`, `record` |
| `admin` | All operations, including `validate` and [publication rollback](../../packages/convex-mirror/convex/lib/auth.js#L60) |

When `ONCO_EVIDENCE_TOKENS` is unset or empty, the mirror credential has administrator access on
`/evidence`. With a nonempty setting, access comes solely from its JSON map of scopes to SHA-256 hashes
or lists of hashes. Invalid maps grant nothing. The [Explorer writer](../../packages/convex-mirror/src/explorer-sync.ts#L589)
uses the same credential on both routes. A full sync needs that credential to work on `/mirror` and
cover `stage`, `promote` and `export` on `/evidence`. The `promote-all` command uses one
credential with the same three evidence scopes. Materialising an edition needs only `export`.

## Root scripts

From the repository root, use `npm run SCRIPT`. The [root scripts](../../package.json#L26) call Bun
except for `mirror:local`, which invokes the Convex CLI. Each was checked with `--help`. The actions
themselves were **not run here**.

| Script | Action and effect |
| --- | --- |
| `mirror:local` | Starts the Convex development CLI in anonymous mode. It can update the local deployment. |
| `mirror:plan` | Builds a snapshot plan from a Git revision offline. |
| `mirror:status` | Reads the pending queue and the stored root digest for the revision. |
| `mirror:verify` | Reads back snapshot objects, checks blob metadata and compares the root digest with Git. |
| `mirror:sync` | Writes a Git snapshot. The Explorer catalogue is separate. |
| `mirror:drain` | Retries queued snapshots for the destination and archive policy. |
| `ops:feedback` | Reads feedback with `list`. The `submit` and `set-status` actions write or queue changes. |
| `ops:sync` | Writes or queues aggregate measurements from Modal, token usage and billing. |
| `ops:snapshot` | Writes `public/ops-dashboard.json`. When `NEXT_PUBLIC_OPS_CONVEX_URL` is set, `/admin/ops/` tries `ops:dashboard` first. It [falls back to the snapshot](../../src/lib/ops-dashboard.ts#L156) if unavailable or unconfigured. |

When installed, the [post-commit hook](../../.githooks/post-commit#L4) runs `mirror.ts enqueue HEAD`
if the site is set or the local mirror config exists. It queues a Git snapshot, leaving the build pin alone.

## Bun command reference

Run `bun run packages/convex-mirror/src/FILE ACTION` from the repository root, except for the three revision writers
(`explorer-sync.ts sync`, `edition-cutover.ts promote-all` and `pool-promote.ts --apply`), which run with `npx tsx` on Node
([why](#runtime-for-revision-writers)). The first four entry
points below printed `--help` at `8b7cedb4f`. The last two reject that flag. Their usage messages and
argument parsers were checked instead. **Deployment calls and write actions were not run here.**

| Entry point | Actions and options |
| --- | --- |
| [ops.ts](../../packages/convex-mirror/src/ops.ts#L593) | `feedback list [--status STATUS]`, `feedback submit` and `feedback set-status ID STATUS` manage feedback. `list` works offline from the shared queue. `drain` retries queued writes. `queue` prints queue counts. `register FILE` names the hosted store of record. `recover [--prune] DIR...` copies stranded per-checkout queues, and `restore-export DIR` queues an export of an earlier store. `sync`, `sync-modal`, `sync-tokens` and `sync-billing` take `--since YYYY-MM-DD`. `snapshot --out FILE [--local]` writes a file even when reading the public loopback query with `--local`. |
| [mirror.ts](../../packages/convex-mirror/src/mirror.ts#L421) | `plan`, `status`, `verify`, `sync` and `enqueue` take a revision, default `HEAD`. `sync` and `verify` accept `--since ANCESTOR` for intervening changes. `enqueue` queues the revision and starts `drain`. `enable-local` checks a token from standard input and saves it with the site. `disable-local` removes that file. |
| [evidence-cli.ts](../../packages/convex-mirror/src/evidence-cli.ts#L52) | `enable-local` verifies a token from standard input. `tokens` saves scoped credentials and prints their hashes. `status` reads the tip and publication. [Evidence commands](#evidence-and-recovery) plan, review and promote changes, cut exports and run drills. |
| [shadow-sync.ts](../../packages/convex-mirror/src/shadow-sync.ts#L38) | `delta OLD.tsv.gz NEW.tsv.gz` compares dumps offline. `sync` imports a dump, `restore` writes to an explicit empty target and `phase3b` rehearses both. See [recovery options](#evidence-and-recovery). |
| [explorer-sync.ts](../../packages/convex-mirror/src/explorer-sync.ts#L854) | `status` and `verify` accept `--convex-url URL`. [`sync`](#sync-the-explorer) (run with `npx tsx`, not Bun) updates the Explorer tables, and the evidence only with `--promote-evidence`. |
| [edition-cutover.ts](../../packages/convex-mirror/src/edition-cutover.ts#L381) | `promote-all` (run with `npx tsx`, not Bun), `materialize` and `verify-parity` handle [build editions](#build-from-an-edition). |

[Feedback submission](../../packages/convex-mirror/src/ops.ts#L333) requires `--area`, `--severity`,
`--title` and `--observation`. Optional fields are `--evidence`, `--expected-saving`, `--proposal`,
`--metric`, `--provider`, `--model` and `--role`. The `set-status` action accepts `--owner`,
`--resolved-by SHA` and `--effect`. See the [ops reference](../ops/CONTINUAL-IMPROVEMENT.md).

## Build from an edition

To reproduce the pin already in Git, use the [connection settings](#choose-the-endpoint) above and
run this from the repository root. It writes local files and was **not run here**.

```sh
bun run packages/convex-mirror/src/edition-cutover.ts materialize
```

To change the pin, first materialise a candidate with `--seq N`, check the returned directory with
`verify-parity --dir DIR`, then use `materialize --seq N --write-lock` for that same sequence.
Only `promote-all` writes to Convex, and it runs with `npx tsx packages/convex-mirror/src/edition-cutover.ts promote-all` (see [Runtime for revision writers](#runtime-for-revision-writers)).

| Action | What it selects or changes |
| --- | --- |
| [promote-all](../../packages/convex-mirror/src/edition-cutover.ts#L236) | An administrator tool: run it only under a full writer freeze ([freeze-only limits](STORAGE.md#known-limits)). Reads the checkout with the Git reader even if the edition flag is set. It [promotes changes and retires missing rows](../../packages/convex-mirror/src/edition-cutover.ts#L123), checks the export against the input, reconstructs it, records it and requests publication. It leaves the repository lockfile alone. |
| [materialize](../../packages/convex-mirror/src/edition-cutover.ts#L315) | Uses the repository pin if present, otherwise the published edition. `--seq N` selects a recorded sequence explicitly. It verifies the export and writes the manifest, catalogue, results, graph and a local lockfile under `.convex-edition/<manifestSha256>/`. `--out DIR` changes that destination. |
| [verify-parity --dir DIR](../../packages/convex-mirror/src/edition-cutover.ts#L349) | Reads the directory's lockfile offline and compares entities, results, cohort protocols, graph fingerprints and row counts with the checkout and manifest. It does not render pages. |
| [materialize --write-lock](../../packages/convex-mirror/src/edition-cutover.ts#L345) | Pins the published edition, or the recorded sequence specified by `--seq N`. It also writes the repository's `convex-edition.lock.json`. |

For the opt-in build, materialise from the repository root without `--out`. The
[loader](../../src/lib/convex-edition.ts#L106) looks only in the directory named by the pinned manifest
hash. A recorded export needs all the expected kinds and [edition changeset provenance](../../packages/convex-mirror/src/edition-cutover.ts#L295)
to materialise. Check these before choosing an export made by another writer.

## Evidence and recovery

Use `evidence-cli.ts` for individual changesets and file exports. The spelling `materialise` here is
different from `materialize` in the build command.

| Action | Inputs and effects |
| --- | --- |
| `plan-pool FILE`, `plan-assembled TSV.gz`, `plan-shadow DUMP.tsv.gz` | Supply `--changeset KEY --out FILE` to write a plan. `plan-raw --out DIR` writes initial raw plans as a chain: each names the sequence the one before it leaves, so promote them in file-name order. `plan-raw` is an administrator tool (run only under a full writer freeze; see the [freeze-only limits](STORAGE.md#known-limits)); its later chain numbers are predictions until each predecessor's receipt is verified, and a no-op or repeated step can strand the suffix. `plan-pool` refuses a plan that adds a result (use a bundle); `plan-pool` and `plan-assembled` name the sequence they were read at, and `stage` refuses a plan that names none; for a non-empty plan it also refuses, best effort, one the store has moved past. Promotion applies the sequence atomically. Plan again under a new key. |
| `stage FILE [--rows N]`, `promote KEY [--chunk N]` | Stage and seal a plan, then promote by changeset key. |
| `diff KEY` | Review with `--stat`, `--limit N`, `--full` or `--json`. Reading changed bodies needs export access. |
| [cut --out DIR](../../packages/convex-mirror/src/evidence.ts#L689) | Exports the tip twice and checks the manifest hashes before recording. `--publish` also requests publication. |
| [publish SEQ](../../packages/convex-mirror/src/evidence.ts#L716) | Moves the published pointer. Moving back requires `--rollback` and administrator access. |
| `materialise DIR --out FILE`, `materialise-graph DIR --out FILE` | Read an export directory such as `DIR/a` from `cut` and write results or the graph respectively. |
| `compare DIR TSV.gz`, `compare-dump DIR DUMP.tsv.gz` | Compare an export with assembled results or a dump. |
| `bench FILE...`, `normal-form TSV.gz` | Call the administrator validation mutation. |
| `phase0 --assembled TSV.gz --out DIR [--expect-sha256 HEX]`, `phase3 --dump DUMP.tsv.gz --out DIR [--keep]` | Write test revisions to an empty disposable deployment. Administrator tools: run only under a full writer freeze (the [freeze-only limits](STORAGE.md#known-limits)). |

### Applying a pool bundle

`pool-promote.ts --bundle FILE [--bundle FILE...] --apply [--config FILE] [--allow-remote]` stages and promotes a bundle's evidence
rows with the `stage` and `promote` tokens. Its placement (where each appended result goes, the merged bodies and the owners'
recorded field order) comes from the pinned edition, so before it opens a changeset it reads the live heads once, at rest, and
checks them against what that edition held where the bundle writes (the checks are listed in
[Storage](STORAGE.md#sync-and-import-paths)): the papers it adds results to and the slices it rewrites have the same rows in the
same positions with the same revisions, the rows it supersedes are unchanged, no other row holds a position it takes, and no other
paper uses a result id it writes. A mismatch refuses and names it, for example `paper 9 moved since the pinned edition; re-materialize
and replan`, or `result id shared is already used by 5/shared`. A refusal before `open` applies no evidence rows and leaves no
changeset. Papers the bundle does not write to may have moved, and the live sequence need not equal the local pin or the published
sequence. The changeset is then bound to the sequence it read, the publication pointer is compared once more just before promotion
(an endpoint observation, not atomic with it), and the server refuses to promote a changeset bound to a sequence the store has left.
A refusal after that applies none of the bundle's rows. The command prints the generated changeset key and which state the record
is in: open (refused while staging), sealed (staged and not promoted, or blocked behind another promotion, and waiting) or conflicted.

- **Several bundles in one invocation** (`--bundle` repeated) share one placement and one promotion. Use one invocation for bundles
  whose additions overlap, from a common base.
- **Separate invocations** each place against the pinned edition, so they proceed only if their placements are independent. Different
  PMIDs alone do not make them so: new entities and new slices take global positions, papers can share a slice, and a slice rewrite
  covers all its collections. When they overlap, the second refuses as above.
- **The same paper** can take a second bundle only if the edition used for placement already holds the first. A bundle's changeset is
  named `cs-edition-<milliseconds>-pool-<pools>-<8 hex>`, so the edition readers resolve its provenance: cut the sequence it
  printed (`evidence-cli.ts --as export cut --out <empty dir>` with the `export` token, adding `--publish` only when the release is meant to publish it), then
  `npx tsx packages/convex-mirror/src/edition-cutover.ts materialize --seq N` writes the edition, and the next bundle is placed from
  it (`materialize --seq N --write-lock` pins it). The edition's source commit is the one the bundle's checkout was at and its cut
  time is the one in the key. Bundles promoted before this naming (`cs-pool-…`) have no provenance and cannot be materialized
  at their own sequence: see [Known limits](STORAGE.md#known-limits).
- `plan-pool` never rewrites a paper's owner, so a result or field it adds to a paper with an entity row leaves the whole store
  non-reconstructible (`Stale edition field order`; `materialize` fails for every paper) until an edition-aware writer rewrites the
  owner. Value-only corrections of existing named results reconstruct. The CLI refuses a plan that adds a result and points here;
  add results through a bundle. It cannot detect a correction that adds a field to an existing result, so do not use `plan-pool` for
  one. Bundles on a paper in that state are refused.
- A review-only bundle skips this path and upserts through the mirror API (mirror-only credentials suffice, and the stage and promote
  clients are not built), and a bundle whose evidence rows are all unchanged takes no sequence. Site reviews are separate writes, and the
  mirror config is checked before any evidence is promoted.
- The command prints advice about publication only when an evidence promotion advanced the sequence. Cutting and publishing an
  edition is an operator step with the `export` token (`--as export cut --out <empty dir>`) and then the `promote` token
  (`--as promote publish <verified cut sequence>`); the author's tokens are not asked to do either.

The other writers below and above (`plan-raw`, `plan-shadow`, `shadow-sync` and the phase 0, 3 and 3B drills, C1 `promote-all`) are
administrator tools: run them only under a full writer freeze, and read their [freeze-only limits](STORAGE.md#known-limits) first.

### Dump integration and recovery

Everything in this section (`plan-shadow`, `shadow-sync`, the phase 0, 3 and 3B drills) is an administrator tool: run it only under a full writer freeze, and read the [freeze-only limits](STORAGE.md#known-limits) first.

Use `shadow-sync.ts` for dump integration and recovery. Both writers below accept `--git GIT.json`,
`--keep` and either `--rebuild` or `--rebuilt FILE`. Check `DIR/receipt.json`. With `--keep` the
export remains in `DIR/edition/a`.

- `sync DUMP.tsv.gz --out DIR` checks the dump stamp, promotes changes, cuts and publishes the export
  and verifies it. Options include `--previous OLD.tsv.gz`, `--commit SHA`, `--diff-rows N` and
  the explicit `--allow-commit-mismatch` override.
- `restore EDITION_DIR --config TARGET.json --out DIR` requires an explicit destination. Start with an empty deployment. The [restore checks](../../packages/convex-mirror/src/shadow-sync.ts#L486) also allow a retry of the same restore when its receipt matches; a restore interrupted by a pre-upgrade CLI left metadata the new CLI cannot resume, and then needs a fresh verified empty target or a code change, because the CLI derives the key and offers no override ([freeze-only limits](STORAGE.md#known-limits)).

The [phase3b drill](../../packages/convex-mirror/src/shadow-sync.ts#L686) uses separate empty source
and target deployments. Supply `--old`, `--old-git`, `--old-commit`, `--new`, `--new-git`, `--new-commit`,
`--target` and `--out`. It accepts `--rebuild` and `--keep`.

The separate [Node helper](../../packages/convex-mirror/fingerprint.mjs#L42) reads a JSON file and prints
its fingerprint. The read-only check `node fingerprint.mjs package.json` ran in the mirror package.
