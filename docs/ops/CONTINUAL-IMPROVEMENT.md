# Continual improvement

Use this CLI to file process findings, track their triage and measured impact, sync Modal compute and token telemetry into Convex, and refresh the committed snapshot (`public/ops-dashboard.json`) that serves `/admin/ops/`. For what each dashboard panel shows, the live-or-snapshot loading rule, and which feedback fields are public versus redacted or private, see [the operations overview](README.md).

Run the Bun CLI (`packages/convex-mirror/src/ops.ts`) from any checkout. It uses Bun with
Node standard libraries and the mirror's ignored loopback configuration, or the pair
`ONCO_MIRROR_SITE` and `ONCO_MIRROR_TOKEN` in the environment. Keep credentials out of
arguments, feedback, Git and chat.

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

Use `sync-modal`, `sync-billing` or `sync-tokens` independently. The npm equivalents are
`npm run ops:feedback -- list`, `npm run ops:sync` and `npm run ops:snapshot`. Pass `--local`
to `snapshot` to read the public `ops:dashboard` query on loopback port 3210 without mirror
credentials. When `node_modules/tsx` is present, `snapshot` also runs `scripts/ops-snapshot.ts`
to attach three repository-computed sections (`effortBreakdown`, `sinkTrends` for the last 10
waves, and `evalScoreboard` with the ranked gap count from `docs/evals/EVAL-COVERAGE-MAP.md`
plus measured and ratcheted eval suites) before running the public privacy check. Writes queue
in this worktree's ignored `.convex/ops` directory. Check `pending` and retry with `drain`
when the mirror is back. Unconfigured submissions drain only to loopback. A failed snapshot
leaves the previous file intact.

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
