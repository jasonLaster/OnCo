# Continual improvement

Use this CLI to file process findings, track their triage and measured impact, sync Modal compute and token telemetry into Convex, and refresh the committed snapshot (`public/ops-dashboard.json`) that serves `/admin/ops/`. For what each dashboard panel shows, the live-or-snapshot loading rule, and which feedback fields are public versus redacted or private, see [the operations overview](README.md).

Run the Bun CLI (`packages/convex-mirror/src/ops.ts`) from any checkout. It uses Bun with
Node standard libraries. Keep credentials out of arguments, feedback, Git and chat.

## Where writes go

The hosted Convex deployment is the store of record for ops feedback and telemetry, by the
owner's decision of 18 December 2026. The coordinator's loopback mirror is no longer where
feedback lives.

Every write goes first to one queue for the whole machine, `~/.onco-modal/ops/queue`
(`ONCO_OPS_HOME` moves `~/.onco-modal/ops`). It is outside every checkout, so removing a
worktree never removes a write. Each command then drains the queue to the store if one is
configured, and stops at the first failure so order is kept. The CLI finds the store in
this order:

1. `ONCO_MIRROR_SITE` and `ONCO_MIRROR_TOKEN` in the environment.
2. The hosted store registered with `ops register FILE`. FILE is an ignored credentials file
   holding `site` (the `.convex.site` origin) and `token`. Only its path is saved, in
   `~/.onco-modal/ops/store.json`, and only after the site answers.

A checkout's own `.convex/onco-local.json` is never used for ops. A worker's throwaway
loopback backend must not take everyone's queue.

The token for ops is `ONCO_OPS_TOKEN` on the deployment, not the mirror's own token. On `/mirror`
it opens only `opsDashboard`, `opsList`, `submit`, `setStatus`, `ingest` and `restore`, and gets
403 for anything else, so an agent that can file feedback cannot write the corpus, the ledger or
the Explorer. Set it from a file so it never appears in a command line, and keep the same value in
the credentials file you register:

```sh
cd packages/convex-mirror
npx convex env set --deployment <deployment> --from-file <file holding ONCO_OPS_TOKEN=64 hex characters>
bun run src/ops.ts register <ignored file holding {"site": "https://<deployment>.convex.site", "token": ...}>
```

| Queue directory | Holds | Drained by |
| --- | --- | --- |
| `record` | Submissions, status changes and telemetry for the store of record | The registered store, or a hosted site in the environment if none is registered |
| `restore` | History recovered from an earlier store (`ops restore-export`) | The same store, after `record`, so a deployment without the `restore` operation holds back only these |
| a 24-character hash | Writes made while the environment named another site, such as a loopback test mirror | That site only |
| `rejected` | Status changes for an id the store does not hold | Nobody. They are kept for inspection |

A status change for an item that is still waiting in `restore` waits behind it rather than
being rejected. `delivered.jsonl` and `recovered.jsonl` in the queue directory are receipts.
`ops queue` prints the counts and which store is configured, without credentials.

## File one finding

```sh
ops=packages/convex-mirror/src/ops.ts
bun run "$ops" feedback submit --area gate --severity high \
  --title "Workers repeat a failing check" \
  --observation "The same failure recurred on an unchanged base" \
  --evidence "Wave summaries" --proposal "Compare with a single baseline" \
  --metric "Repeated failed jobs per wave" --role worker
bun run "$ops" feedback list --status open
```

`feedback list` works with no store configured. It prints an object whose `showing` field
says what it shows: `store` when the store answered, `last known store state` when it did not
(the last successful list, saved in `~/.onco-modal/ops/feedback-cache.json` with its `asOf`
time), or `no store state yet`. The suffix `plus queued changes` means undelivered
submissions, restores and status changes from the shared queue are applied on top. Those items
carry `queued` (`submit`, `restore` or `status`).

Use a short public description. The title, evidence label, optional `--expected-saving`,
resolution commit and measured effect appear publicly. Describe the evidence without pasting
commands, logs, private identifiers or locations. Suspicious fields are replaced with
`Redacted` before queuing and on the server. The observation, proposal, metric, source
and owner stay off the dashboard. Repeating the same area, title and observation returns
the original ID and preserves triage.

## Sync and refresh

```sh
bun run "$ops" sync --since 2026-12-11
bun run "$ops" drain
bun run "$ops" snapshot --out public/ops-dashboard.json
```

Use `sync-modal`, `sync-billing`, `sync-tokens` or `sync-convex` ([Convex spend](CONVEX-SPEND.md#monitoring-on-ops)) independently. The npm equivalents are
`npm run ops:feedback -- list`, `npm run ops:sync` and `npm run ops:snapshot`. Pass `--local`
to `snapshot` to read the public `ops:dashboard` query on loopback port 3210 without mirror
credentials. When `node_modules/tsx` is present, `snapshot` also runs `scripts/ops-snapshot.ts`
to attach three repository-computed sections (`effortBreakdown`, `sinkTrends` for the last 10
waves, and `evalScoreboard` with the ranked gap count from `docs/evals/EVAL-COVERAGE-MAP.md`
plus measured and ratcheted eval suites) before running the public privacy check. Writes queue
in the shared queue described above. Check `pending` and retry with `drain` once a store is
configured. A failed snapshot leaves the previous file intact.

The public `ops:dashboard` query covers 14 UTC days by default (1 to 90 via `days`), includes
days with observations, and shows all-time counts plus the 100 most recently updated items.
Sync also defaults to 14 days. Use an earlier start to refresh older corrections.

- Modal uses the UTC run start, timed remote jobs and the runner's estimate or its legacy
  CPU and memory price formula. Utilization is weighted by requested resource-seconds.
  Memory uses peak RSS. Bursts can exceed 100%. Interrupted runs lack a summary and have
  no estimated job cost. The Modal CLI supplies daily billed resources for `onco-gates`
  only. Missing billing stays null.
- Tokens come from ledger run usage, with one observation per pool, kind, branch and
  commit. Matching trajectories supply requests and model settings. Missing request
  counts contribute zero. Mixed settings stay separate from individual models.
  Verification excludes dropped papers. No transcripts or raw commands are uploaded.
- Yield divides the window's estimated Modal dollars and total tokens (uncached input,
  cache reads and output) by verified results. This is a cost ratio across the window.
  It includes checks outside ingestion and excludes subscription pricing. No verified
  results means no ratio.

### Keep Explorer up to date on macOS

Deploy the mirror schema, index and ops functions first, then the Explorer. The shared
`~/.claude/skills/onco-modal-runner/scripts/onco_modal.py` starts
`bun run packages/convex-mirror/src/ops.ts sync-modal --auto` in the run checkout on
exit. Ledger `record` and `merge` writes start `sync-tokens --auto`. These detached
processes discard output. Install one five-minute backstop from a persistent checkout
that receives ledger updates, with Bun and the mirror dependencies installed.

```sh
python3 scripts/ops-sync-agent.py install
launchctl print "gui/$(id -u)/io.jlast.onco-ops-sync" | grep 'last exit code'
```

The user agent runs `sync-telemetry --auto` at load and every 300 seconds while logged
in. It uses the registered store and skips billing. It recovers dead runner PIDs as
interrupted runs without inventing job costs. Automatic scans start at the current
Pacific date for Modal (UTC buckets include part of the previous evening) and cover
14 UTC days for tokens. They save hashes under the ops home after queueing changed
rows and retry pending writes even on an unchanged scan. Use manual sync without
`--auto` to replay after a store reset or recover older history.

Run `python3 scripts/ops-sync-agent.py remove` to unload the timer and delete
`~/Library/LaunchAgents/io.jlast.onco-ops-sync.plist`. This leaves the hooks and
queue intact. Remove before moving the checkout, then reinstall from its new path.

Explorer's “Data as of” uses the latest synced command end, falling back to run
completion for older traces. An idle runner can show “Stale” after 30 minutes even
if sync is healthy. The query time is displayed separately. A replay keeps the
original completion time.

## Triage

Start with high severity and recurring, measurable waste. Check the evidence, name one
owner and record a baseline for the proposed metric. Mark duplicates or unsupported
proposals rejected. Record progress in the status history.

```sh
bun run "$ops" feedback set-status "$id" triaged --owner coordinator
bun run "$ops" feedback set-status "$id" in_progress
bun run "$ops" feedback set-status "$id" done --resolved-by "$commit" --effect "$before_after"
```

Close only after comparing the stated metric before and after on comparable work.
Give the units and sample size. Use a verified commit SHA where one exists. If the
follow-up measurement is missing, keep the item in progress.

## Recover a stranded queue

Code before the shared queue left writes in each checkout's ignored
`packages/convex-mirror/.convex/ops/<local or hash>/` directory. A checkout's own old queue is
copied into the shared queue on its next write. For another checkout's queue:

```sh
bun run "$ops" recover path/to/packages/convex-mirror/.convex/ops   # copies, never deletes
bun run "$ops" drain
bun run "$ops" recover --prune path/to/packages/convex-mirror/.convex/ops
```

`--prune` deletes only originals whose delivered receipt has the same digest. Jobs addressed
to `local` or to any loopback port join `record`.

To put an export of an earlier store back, run `restore-export DIR` on a directory holding
`recovered-feedback.jsonl`, `recovered-feedbackEvents.jsonl`, `recovered-opsTokenUsage.jsonl` and
`recovered-opsModalJobs.jsonl.gz`. Feedback becomes `restore` jobs. The `ops:restore` mutation keeps
each item's dates and status history and leaves alone an id the store already holds. Telemetry
becomes `ingest` batches stamped by day, so they reach the store before anything synced later
and a later sync of the same identity wins. Job names are derived from content, so running it
twice queues nothing new.

On 18 December 2026 this recovered 17 jobs stranded in three worktrees (4 in the coordinator's,
2 and 11 in two workers'), all of them for items absent from the stopped coordinator store. It also
queued that store's 88 feedback items with 222 history events, 255 token-usage rows and 10,605
Modal job rows. `feedback list` then showed 100 items: 88 restored and 12 new submissions, 5 of
which carry a queued status change. The store's 1,026 ledger events match
`docs/ingestion/ledger.jsonl` line for line, so the ledger's own import covers them.

The same night `ops:restore` and the ops token were deployed to the hosted deployment
`expert-gazelle-103` from `main` at `d41ea9662`, using a deploy key made for that one push and then
deleted. The first drain delivered all 198 queued jobs with none rejected, and the 10,860 telemetry
rows it changed are exactly the 255 token-usage rows plus 10,605 Modal job rows. `feedback list` then
read 102 items from the store, with the restored items keeping their original dates. The 15
originals still in two worktrees were pruned against their delivered receipts. The third worktree
had already been removed, and its 2 jobs had been copied first.

## Cost curves

The [Explorer operations page](https://onco.jlast.io/ops) shows the partial current hour beside the
median of active hours in the previous 24 and charts the last 14 Pacific days. The CLI checks the last **complete**
hour. Both use runner command start times (run start when unavailable) and ledger record times.
Failed dollars count nonzero exits. Memory shows the share of sized jobs above their request, wall time
is the mean per job, and each sharded Vitest suite counts once per runner invocation. Idle hours count
zero traced dollars and suites. Ratios without denominators are missing. Billing is daily only.

The CLI and Explorer share the same comparison for each metric. The partial and complete hours have different windows.
The baseline includes hours with jobs for dollar totals and hours with runner records for suite counts.
An active hour with no failures or no full suites contributes zero. Rates use hours with a denominator.
The check reports each sample count and returns `insufficient` below four samples. Estimated dollars
per job and the percentage of estimated dollars spent on failed jobs are checked independently.
A dollar total regresses only if both it and its corresponding rate exceed their medians by more
than the margin (25% by default). When upgrading older rollups, run the internal Convex mutation
`ops:backfillHourlyRuns` once after deploying the functions and before publishing Explorer.
It counts runner records for the current and preceding 24 hours. New rollups track this during ingest.

Hourly writes save [the latest complete hours](trends/hours.json) and redraw [the chart](trends/curves.svg).
Daily writes update [the billing-day and wave history](trends/series.json) and redraw the same chart.
The billing periods retain their original boundaries and display their Pacific start times.

```sh
bun run scripts/ops-trends.ts            # days, waves, gaps and the top five opportunities
bun run scripts/ops-trends.ts --write    # also update the series and redraw the chart
bun run scripts/ops-trends.ts --hours 24 --check  # exit 1 on an hourly regression
bun run scripts/ops-trends.ts --daily --check     # retain the daily regression check
npx tsx scripts/convex-spend.ts --check           # hosted Convex reads against the monthly spending limit
```

**Convex reads are a spend line beside Modal.** Run the last command on every review. It reports payload GB per
Pacific day from CI, Modal and this machine, against 7 GB a day and the owner's $70 monthly limit; exit 1 means stop
and find the source. It is an estimate at list price: the billed figure is on the Convex dashboard usage page, and the
Explorer sync and public traffic are not counted.

`npm run ops:trends` is the same command. Options: `--since` (default 2026-12-11), `--window` days for
opportunities (default 3), `--margin` percent for `--check` (default 25), `--billing FILE` to read a saved
`modal billing report --json` instead of calling Modal, `--no-billing`, `--json` and `--markdown`.

- **Sources.** Modal traces under the runner's trace directory, the runner's test timings, `modal billing report` for
  the `onco-gates` app (CPU, Memory and any GPU resource), and `docs/ingestion/ledger.jsonl`. Token rows,
  billing rows, job kinds and the privacy filter are imported from `packages/convex-mirror/src/ops.ts`, so the series
  and the dashboard count the same way. The hosted Convex deployment is the source of record, but on 18 December its
  public `ops:dashboard` and `ingestQueue:summary` held no operations rows and no ledger events, so the series reads
  the local files until the sync reaches it.
- **Days are UTC, by the time a job's command started.** Trace directory names are in the laptop's local time,
  eight hours behind. Grouping by directory name is what made 14 December look untraced and 16 December look
  half-priced in [cycle 1](reviews/2026-12-17-trace-and-feedback-review.md).
- **Per day:** estimated and billed dollars (CPU, memory and GPU billed separately), failed-job dollars, requested and
  used core-seconds, requested and peak-RSS GiB-seconds, the share of jobs whose peak passed 90% of their memory
  request, interrupted runs priced between a floor and a ceiling, p50 and p90 wall time per gate kind, the slowest
  test files, and uncached, cache-read and output tokens per verified result by provider and model, failed agent
  commands and agent minutes per pool. **Per wave:** Modal dollars, failed dollars, the critical path (the slowest
  pool's Modal time, runs end to end), assignment to merge, and the same token figures.
- **Known failures and heartbeats (runner from 18 December 2026).** The runner refuses to rerun test files, or a
  command, already recorded failing on the identical tree, warns when they failed on the same base, stops a named-file
  test run at its first failure, and marks each failed job that repeated a recorded failure. Per day the series
  carries `knownFailureJobs`, `knownFailureUsd` (the table's Known-failure $), `knownFailureSharePct` of the dollars
  the runner checked, and `refusedReruns`, the reruns it refused before starting a sandbox. Days before the check are
  `null`, never 0, so `--daily --check` reads the known-failure share as insufficient until three checked days exist. The
  failed-share panel draws it as a second series. A run's sandboxes now end themselves a few minutes after its runner
  stops (`heartbeat_s` in the trace), and an interrupted run's ceiling uses each job's own sized timeout. Before
  (15 to 17 December): failed jobs 44.05% of dollars against a 25.5% median, interrupted runs at least $0.38 a day,
  27 sandboxes in interrupted runs. After: the failed share and the interrupted floor should fall, and the
  opportunity "Close sandboxes when a run is interrupted" says how many interrupted runs had a heartbeat.
- **Tokens per verified result** divide only the runs that recorded verification. Ledger runs rebuilt after the
  fact (`reconstructed`, such as Pools 433 to 441) count towards token totals, commands and minutes, never towards
  a ratio, and are counted in `reconstructedRuns`.
- **Opportunities** are ranked by the share of the resource they would save (Modal dollars, job hours or uncached
  input tokens)
  over the window, scaled to a week. Each is an upper bound and says what it assumes.
- **`--daily --check`** compares the mean of the last 3 UTC days with the median of the last 7, over days with a figure, and
  flags a metric only when it is worse by more than the margin and by more than a per-metric minimum (for example
  $1 a day, 5 percentage points, 15 seconds). The requests were resized on 15 December, so until 22 December the
  7-day median straddles two regimes: the jobs-above-90%-of-memory share is flagged for that reason, not because
  spend rose.
- **The series is public.** Every key and string must pass `clean()` unchanged, test files must be repository
  paths, and the script refuses to write otherwise. Times of runs are stored as numbers. Each `--write` replaces the
  days and waves it recomputed (a later run sees reaps and billing an earlier one could not) and appends one entry
  to `runs`.
- **Known limit of the estimate.** The runner reads CPU and peak memory from `/usr/bin/time`. For a vitest shard
  with 8 workers the CPU total is right, but peak RSS is the largest single process, not the sandbox, and Modal bills
  each second at the larger of request and use. One instrumented shard cost 1.43 times its estimate (memory 2.4
  times, CPU 1.1 times). Read `billedOverAccounted` before trusting a day's estimate.
