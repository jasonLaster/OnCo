# Operating the Convex mirror

Git is authoritative. Choose the command by what you want to check. The [Explorer](EXPLORER.md) reads
public queries. The Git snapshot mirror checks files at a commit. The [shadow runbook](SHADOW-RUNBOOK.md)
covers integration and recovery of the evidence graph. Publishing a Convex edition leaves the static
content pages unchanged.

## Check the Explorer

Run these [package scripts](../../packages/convex-mirror/package.json#L5) in `packages/convex-mirror/`.
The public checks need [connection settings](#choose-the-endpoint). The tests run offline.
All three passed locally when this reference was checked against `bcbf381d0`.

| Command | What it checks |
| --- | --- |
| [bun run status](../../packages/convex-mirror/src/explorer-sync.ts#L728) | Reads the overview. Check the Git commit, sync time, promotion in flight and published sequence. The edition count covers the returned list. |
| [bun run verify](../../packages/convex-mirror/src/explorer-sync.ts#L761) | Checks overview thresholds, drug and trial searches, a paper entity, conflict results, a reasoning slice and revision history. A failed check returns a nonzero exit status. It does not call the separate paper results query or compare every row with Git. |
| [bun run test](../../packages/convex-mirror/src/explorer-sync.test.ts#L6) | Runs local Bun tests for the client, evidence changes, catalogue entries and edges. It needs no deployment. |

The Bun TypeScript entry point is [src/explorer-sync.ts](../../packages/convex-mirror/src/explorer-sync.ts#L853).
[src/client.ts](../../packages/convex-mirror/src/client.ts) handles configuration, HTTP calls, hashing and
batches. [src/evidence.ts](../../packages/convex-mirror/src/evidence.ts#L306) compares live heads with the
desired rows, stages changes and handles editions. These two modules support the entry point. The former
`explorer_sync.py` and `scripts/convex/explorer-dump.ts` were removed in `bcbf381d0`.

## Choose the endpoint

All `.convex/` paths below are relative to `packages/convex-mirror/`. Git ignores this directory.
Keep private settings out of the browser, command output shared with others and the repository.

| Use | Local | Cloud |
| --- | --- | --- |
| Authenticated HTTP actions | Loopback port 3211 for `/mirror` and `/evidence` | The HTTP actions origin ending in `.convex.site` |
| Public queries | Loopback port 3210 | The client origin ending in `.convex.cloud` |
| [Vite client](../../packages/convex-explorer/src/main.tsx#L28) | The [dev script](../../packages/convex-explorer/package.json#L7) serves on loopback port 4173 and the app defaults to the local query port. | Set `VITE_CONVEX_URL` to the public client origin before starting Vite or building. It must contain no credentials. |

The [Bun config loader](../../packages/convex-mirror/src/client.ts#L31) takes `--config FILE` first.
Otherwise it uses `ONCO_MIRROR_SITE` and `ONCO_MIRROR_TOKEN` together if both are set, then falls back
to `.convex/onco-local.json`. A file needs `site` and `token` and may also have `convexUrl`.

Both public checks go through that loader, even with `--convex-url URL`. The flag overrides the query
address for `status` and `verify` only. With environment credentials the next choices are `VITE_CONVEX_URL`
and `CONVEX_URL`, in that order. With file credentials the next choice is the file's `convexUrl`. Otherwise
the loader derives the query origin from the site using the port or suffix above. The
[public request](../../packages/convex-mirror/src/client.ts#L146) sends no bearer credential.

## Sync the Explorer

**Write operation, not run here.** [bun run sync](../../packages/convex-mirror/src/explorer-sync.ts#L579)
loads the full corpus and can retire missing evidence, publish an edition and prune catalogue entries.
Run it in the mirror package on a corpus runner with the intended checkout and destination. It imports
the working files and stamps the result with Git `HEAD`, so confirm the files match that commit first.

For a changed graph, sync stages and promotes a changeset. When the promotion sequence needs publication,
the [edition writer](../../packages/convex-mirror/src/evidence.ts#L279) exports it twice in memory, compares
the manifest hashes, records the edition and requests publication against the previous pointer. Sync then
updates entities, edges and the evidence search index before writing statistics. Check the receipt and
run the public checks again. Compare the reported commit, promotion sequence and published sequence.

| [Sync option](../../packages/convex-mirror/src/explorer-sync.ts#L853) | Effect |
| --- | --- |
| `--allow-remote` | The [client](../../packages/convex-mirror/src/client.ts#L85) refuses to construct either authenticated client for a non-loopback site unless this flag is set. Check the site before allowing a remote write. The guard does not apply to public reads. |
| `--workers N` | Sets concurrency for selected reads and batch writes. The default is 4. |
| `--skip-evidence` | Leaves the graph unchanged but still reads publication and tip through `/evidence`. It still writes the catalogue, search index and stats. Those can then describe a different corpus from the live heads. |
| `--all-edges` | Replaces connections for every current entity. By default the initial sync writes all groups and later runs replace groups for changed entities. |
| `--skip-edges` | Skips edge replacement even with `--all-edges`. Pruning stale entities still removes their own edge lists. Use a full edge refresh to catch up after skipping replacements. |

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
| `admin` | All operations, including `validate` and publication rollback |

When `ONCO_EVIDENCE_TOKENS` is unset or empty, the mirror credential has administrator access on
`/evidence`. With a nonempty setting, access comes solely from its JSON map of scopes to SHA-256 hashes
or lists of hashes. Invalid maps grant nothing. The [Bun writer](../../packages/convex-mirror/src/explorer-sync.ts#L588)
uses the same credential on both routes. A full sync needs that credential to work on `/mirror` and
cover `stage`, `promote` and `export` on `/evidence`. It does not switch between saved Python credentials.

## Root scripts

Use `npm run` with the [script names](../../package.json#L26) below from the repository root.
Each Python wrapper was checked with `--help` only. The actions were **not run here**. They need
authenticated access, process the Git corpus, start a service or write state, as indicated below.

| Script | Action and effect |
| --- | --- |
| `mirror:local` | Starts the Convex development CLI in anonymous mode in the mirror package. It can update the local deployment. This is the exception to the Python wrappers. |
| `mirror:plan` | [mirror.py](../../packages/convex-mirror/mirror.py#L318) reads a Git revision and builds the snapshot plan offline. |
| `mirror:status` | Reads the pending queue and the stored root digest for the revision. |
| `mirror:verify` | Reads back snapshot objects, checks blob metadata and compares the root digest with Git. |
| `mirror:sync`, `mirror:drain` | Write snapshots. Sync mirrors a revision. Drain processes queued jobs for the destination and archive policy. Neither populates the Explorer catalogue. |
| `ops:feedback` | [ops.py](../../packages/convex-mirror/ops.py#L299) reads feedback with `list`. The `submit` and `set-status` actions write or queue changes. |
| `ops:sync` | Writes or queues aggregate measurements from Modal, token usage and billing. |
| `ops:snapshot` | Reads the dashboard and writes `public/ops-dashboard.json`. The public site's `/admin/ops/` page reads `ops:dashboard` when `NEXT_PUBLIC_OPS_CONVEX_URL` is set and [falls back to the snapshot](../../src/lib/ops-dashboard.ts#L156) if unavailable or unconfigured. |

Python mirror and ops clients use the site and credential from the environment. Without a site they look
in `.convex/onco-local.json`. Saved credentials are for loopback. For a hosted mirror use the environment
and an HTTPS Convex site. Complete archives (`ONCO_MIRROR_LOCAL_ARCHIVE=1`) require loopback.

## Python and Node reference

From the mirror package, `python3 mirror.py --help` shows the snapshot actions. The same `--help`
check ran for each Python CLI and each ops subcommand. The Python actions were **not run here**.
They require private settings, input files or disposable deployments, or write local or remote state.
Use the [shadow runbook](SHADOW-RUNBOOK.md) for the integration procedure and ledger.

| Entry point | Actions and options |
| --- | --- |
| [mirror.py](../../packages/convex-mirror/mirror.py#L318) | `plan`, `status`, `verify` and `sync` take an optional revision, default `HEAD`. For `sync` and `verify`, `--since ANCESTOR` includes intervening data changes. `enqueue` queues a revision and starts `drain`. `enable-local` reads a credential from standard input and saves local settings. `disable-local` removes them. |
| [ops.py feedback](../../packages/convex-mirror/ops.py#L301) | `list` accepts `--status`. `submit` requires `--area`, `--severity`, `--title` and `--observation`. Optional fields are `--evidence`, `--expected-saving`, `--proposal`, `--metric`, `--provider`, `--model` and `--role`. `set-status` takes an ID and a status, with optional `--owner`, `--resolved-by` and `--effect`. |
| [Other ops.py actions](../../packages/convex-mirror/ops.py#L318) | `drain` retries queued writes. `sync`, `sync-modal`, `sync-tokens` and `sync-billing` take `--since DATE`. `snapshot --out FILE` accepts `--local` for the public loopback query and still writes the file. See the [ops reference](../ops/CONTINUAL-IMPROVEMENT.md). |
| [evidence.py](../../packages/convex-mirror/evidence.py#L710) | `enable-local` and `tokens` write private settings. `status` reads the tip and publication. `diff KEY` reviews a changeset with `--stat`, `--limit N`, `--full` or `--json`. Reading changed bodies needs export access. |
| [Evidence files](../../packages/convex-mirror/evidence.py#L753) | `plan-pool`, `plan-assembled` and `plan-shadow` take a file, `--changeset KEY` and `--out FILE`. `plan-raw --out DIR` writes plans. `materialise` and `materialise-graph` take an edition directory and `--out FILE`. `compare` and `compare-dump` read an edition directory and an input file. |
| [Evidence writes](../../packages/convex-mirror/evidence.py#L785) | `stage FILE` accepts `--rows N`. `promote KEY` accepts `--chunk N`. `cut --out DIR` records an edition and can also publish with `--publish`. `publish SEQ` moves the pointer, with `--rollback` required to move back. `bench` and `normal-form` call the admin validation mutation. |
| [shadow_sync.py](../../packages/convex-mirror/shadow_sync.py#L422) | `delta OLD NEW` compares dump files offline. `sync DUMP --out DIR` writes the shadow. It accepts `--commit`, `--previous`, `--diff-rows` and an explicit `--allow-commit-mismatch` override. `restore EDITION_DIR --config FILE --out DIR` writes to a separate empty target. Both writers accept `--config`, `--git`, `--keep` and either `--rebuild` or `--rebuilt FILE`. |
| [phase0.py](../../packages/convex-mirror/phase0.py#L35) | Writes test revisions on an empty deployment. Takes `--assembled FILE`, `--out DIR` and optionally `--expect-sha256 HEX`. |
| [phase3.py](../../packages/convex-mirror/phase3.py#L36) | Exercises imports, edits and retirements on an empty deployment. Takes `--dump FILE`, `--out DIR` and optionally `--keep`. |
| [phase3b.py](../../packages/convex-mirror/phase3b.py#L32) | Writes to empty source and recovery deployments. Requires `--old`, `--old-git`, `--old-commit`, `--new`, `--new-git`, `--new-commit`, `--target` and `--out`. Accepts `--rebuild` and `--keep`. |

The [Python evidence client](../../packages/convex-mirror/evidence.py#L65) requires IPv4 loopback.
`evidence.py` reads `.convex/onco-evidence.json` or `--config FILE`. `ONCO_EVIDENCE_SITE` overrides the
saved site. It tries `ONCO_EVIDENCE_TOKEN`, then `ONCO_MIRROR_TOKEN`, then the saved credential.
`--as SCOPE` selects the saved scoped credential instead. [shadow_sync.py](../../packages/convex-mirror/shadow_sync.py#L47)
uses the saved site and selects credentials for stage, promote and export, falling back to the single
saved credential.

The separate [Node helper](../../packages/convex-mirror/fingerprint.mjs#L42) reads one JSON file and
prints its fingerprint. The read-only check `node fingerprint.mjs package.json` ran in the mirror package.
