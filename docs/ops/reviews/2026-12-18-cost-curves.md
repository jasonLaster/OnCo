# Cost curves and the billing gap, 18 December 2026 (cycle 2)

The second cycle of the standing review in [continual improvement](../CONTINUAL-IMPROVEMENT.md). It adds one tracked,
repeatable set of curves for what building OnCo costs, backfilled from 11 December, and settles the question cycle 1
left open: why the traced Modal estimate ran at about half of billing. All days are UTC. Dollar figures are the
runner's estimates unless marked billed.

```sh
bun run scripts/ops-trends.ts --write    # or npm run ops:trends -- --write
bun run scripts/ops-trends.ts --check
```

The series is [`docs/ops/trends/series.json`](../trends/series.json) and the chart is
[`docs/ops/trends/curves.svg`](../trends/curves.svg). How both are computed is under
[cost curves](../CONTINUAL-IMPROVEMENT.md#cost-curves).

![Modal dollars, billed over traced, resource use, failed share, gate wall time and tokens per verified result](../trends/curves.svg)

## The billing gap was mostly the calendar

Cycle 1 grouped traces by their directory names. Those names are in the laptop's local time, eight hours behind UTC,
and Modal bills by UTC day. Regrouped by the UTC time each job's command started, the traces cover every billed day:

| UTC day | Billed (`onco-gates`) | Traced, by directory name | Traced, by UTC start | Billed over traced, interrupted runs included |
| --- | ---: | ---: | ---: | ---: |
| 11 Dec | $19.16 | $86.74 | $18.93 | 1.01 |
| 12 Dec | $186.83 | $185.57 | $154.36 | 1.16 |
| 13 Dec | $187.91 | $133.46 | $161.74 | 1.14 |
| 14 Dec | $75.84 | none | $70.74 | 1.05 |
| 15 Dec | $0.00 | $4.23 | none | — |
| 16 Dec | $8.87 | $4.50 | $8.49 | 1.04 |
| 17 Dec | $9.03 | $5.52 | $5.60 | 1.34 |

- **14 December was traced.** Its $75.84 matches $70.74 of jobs whose directories are dated 13 December. Nothing
  ran on Modal on 15 December UTC. Billing has no rows for that day, and the directories dated 15 December all
  started between 03:00 and 08:00 UTC on the 16th.
- **16 December matches billing.** Hour by hour from 03:00 to 15:00 UTC, billed over traced runs 0.98 to 1.18.
- **17 December's gap is real, and it has two causes.** The hourly report (`modal billing report -r h`) puts it in
  two hours. At 16:00 UTC $1.23 was billed against $1.02 traced. At 22:00 UTC $7.08 was billed against $3.89
  traced. The other three hours of 17 December matched to within 15%, and 23:00 matched to the cent ($0.454
  billed, $0.455 traced).

### Cause 1: runs whose process died left sandboxes the trace cannot price

Three runs on 17 December lost their process before writing a summary: 23 sandboxes. The script prices each at its
request, from creation to the last event its trace recorded, as a floor of $1.10. The ceiling, to the reap or the
sandbox's own timeout, is $1.65.

- The PR 571 baseline run that started at 22:25 UTC died at about 22:34 with five vitest shards still running. The
  next run reaped them at 22:35:33.
- A Wave 76 verifier run left lint and typecheck sandboxes at 16:47. It was reaped only at 22:14, when another run
  started, yet billing for 17:00 to 21:59 UTC is $0.00, so those sandboxes stopped within the 16:00 hour. A reap
  time is therefore an upper bound, not a floor.

### Cause 2: the estimate cannot see a vitest shard's workers

The runner reads CPU time and peak memory from `/usr/bin/time`. To test what that misses, one 4-core, 12 GiB shard
with 8 workers ran 28 named test files on Modal with a 1-second sampler of the sandbox's `/proc/stat` and of the
summed RSS of every process. Run `20261217-174545-…-b1c0`, estimated $0.113:

| | From `/usr/bin/time` | From the sandbox, each second |
| --- | --- | --- |
| CPU | 2,125 core-seconds, 5.95 cores on average | 2,124 core-seconds. 56% of seconds above the 4-core request, peak 14.3 cores |
| Memory | 6.9 GiB peak (the largest single process) | 27.6 GiB on average, peak 43.4 GiB. 88% of seconds above the 12 GiB request |

Modal bills each second at the larger of request and use. Priced that way, the shard cost $0.161, 1.43 times its
estimate: CPU 1.12 times and memory 2.36 times. Summed RSS counts pages shared between workers more than once, so
the memory figure is an upper bound. This was one run of medium-length files, so the ratio is an estimate for
8-worker shards, not a constant.

On 17 December the 24 traced 4-core vitest shards were estimated at $3.84. At 1.43 times they add about $1.65.
With the interrupted sandboxes, that brings the traced total to between $8.38 and $8.93, against $9.03 billed. On
16 December vitest ran only as 162 single-core named-file jobs, and the day matched billing. On 12 and 13 December,
with the old 8-core and 32 GiB defaults, the ratio was 1.14 to 1.16.

**What this means for the dashboard.** Modal dollars after 15 December are accurate for single-process gates. Days
with 8-worker vitest shards are under-counted by up to about 40% of those shards' cost. The series carries
`billedOverAccounted` for every day so the loop can see it. Not yet changed: the runner could sample the sandbox
instead of the process tree. That is backlog item 3.

## The curves, 11 to 17 December

From `bun run scripts/ops-trends.ts --write` at commit `efca30633`. Interrupted dollars are the floor. Tokens per
verified result count only runs that recorded verification.

| UTC day | Billed $ | Traced $ | Interrupted $ | Billed ÷ accounted | Jobs | Failed $ | CPU used | Memory used | Jobs >90% memory | Typecheck p90 s | Uncached tokens per verified | Output tokens per verified | Failed commands % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-12-11 | 19.16 | 18.93 | 0 | 1.01 | 414 | 5.34 | 40% | 16% | 0% | 135 | — | — | — |
| 2026-12-12 | 186.83 | 154.36 | 6.58 | 1.16 | 3136 | 40.68 | 30% | 15% | 0% | 145 | — | — | — |
| 2026-12-13 | 187.91 | 161.74 | 3.08 | 1.14 | 4862 | 39.78 | 17% | 16% | 0% | 194 | 1223 | 231 | 6 |
| 2026-12-14 | 75.84 | 70.74 | 1.5 | 1.05 | 1526 | 16.69 | 20% | 17% | 0% | 238 | 759 | 165 | 4.7 |
| 2026-12-16 | 8.87 | 8.49 | 0.03 | 1.04 | 707 | 0.64 | 131% | 149% | 45% | 246 | 1911 | 658 | 0.3 |
| 2026-12-17 | 9.03 | 5.6 | 1.1 | 1.34 | 109 | 4.51 | 104% | 100% | 36% | 238 | — | — | 1.7 |

- Used above 100% of requested is the runner's design since 15 December: requests are billing floors and a job
  bursts above them. Before then, jobs used 15 to 40% of what they reserved.
- No GPU resource appears in billing for `onco-gates` on any day, and the traces record no GPU time. The series
  keeps GPU dollars at 0 from billing and GPU-seconds null.
- Per wave (pool gates only; engineering branches named "wave" are a different series and are left out):

| Wave | Pools | Modal $ | Failed $ | Critical path, min | Modal span, min | Assign to merge, min | Verified | Uncached per verified | Output per verified | Agent min per pool |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| w68 | 2 | 0.076 | 0 | 3.7 | 4.6 | 14.9 | 218 | 1855 | 549 | 11.5 |
| w69 | 2 | 0.091 | 0 | 4.3 | 5 | 16.1 | 337 | 1094 | 331 | 12.3 |
| w70 | 2 | 0.074 | 0 | 4.5 | 5.1 | 18.3 | 396 | 1004 | 415 | 14.2 |
| w71 | 2 | 0.084 | 0 | 3.5 | 3.7 | 17.7 | 312 | 1291 | 490 | 14.1 |
| w72 | 2 | 0.126 | 0.011 | 7.7 | 8.2 | 24.5 | 232 | 2052 | 864 | 18.4 |
| w73 | 2 | 0.079 | 0 | 4 | 10 | 20.2 | 235 | 1640 | 585 | 13.5 |
| w74 | 2 | 0.159 | 0.041 | 7.6 | 9.2 | 24.9 | 274 | 2057 | 746 | 21 |
| w75 | 3 | 0.184 | 0.076 | 7.4 | 10.8 | 22.4 | — | — | — | 17.9 |
| w76 | 3 | 0.168 | 0.002 | 7 | 8 | 23.6 | — | — | — | 17.9 |
| w77 | 3 | 0.188 | 0.07 | 3.5 | 13.1 | 333.7 | — | — | — | 18 |

Waves 75 to 77 come from ledger events rebuilt on 18 December (`9f34738d1`): their tokens and minutes count, and
they claim no verified results. Wave 77's assignment to merge includes three first attempts lost to the
17 December kernel panics. The critical path is the slowest pool's Modal time with its runs laid end to end.
Agent assignment to merge took 15 to 25 minutes a wave, against 4 to 8 minutes of Modal on the critical path, so wall time is spent mostly in the
agents, not the gates.

## Top five opportunities

Over the trailing three UTC days (15 to 17 December), scaled to a week, ranked by the share of the resource saved
(Modal dollars, job hours or uncached input tokens).

| # | Opportunity | Saving a week | Share | Evidence |
| --- | --- | ---: | ---: | --- |
| 1 | Stop paying for failed jobs | $12.03 | 28.8% of dollars | 77 of 816 jobs exited non-zero, costing $5.15 estimated, $4.18 of it vitest. An upper bound, as it assumes each failure reproduced a known baseline. $3.32 of it is the 15 failed shards of the two full 8-shard runs on 17 December, which the runner has refused since the owner's decision of 18 December |
| 2 | Close sandboxes when a run is interrupted | $2.64 | 6.3% of dollars | 27 sandboxes in interrupted runs billed at least $1.13. A dead run is reaped only when another run starts on the same machine |
| 3 | Speed up the five slowest test files | 4.0 job hours | 5.3% of hours | `src/app/nested-anchors.test.ts` (median 1,064 s), `src/lib/reasoning/eval-v4-bias.test.ts` (525 s), `src/app/a11y.test.ts` (278 s), `src/lib/record-sections.test.ts` (256 s) and `src/lib/reasoning/api-export.test.ts` (186 s) |
| 4 | Route pools to the setting with fewer uncached tokens per verified result | 879,802 uncached tokens | 2.7% of uncached tokens | Gemini 4 Neon 1,848 per result over 51 runs, against Claude Sonnet 5.5 7,561 over 5 runs. Pools differ, so measure on matched pools first |
| 5 | Lower the audit memory request | $0.07 | 0.2% of dollars | 94 audit jobs request 4 GiB and peak at 1.7 GiB at the 95th percentile, so 3 GiB keeps a fifth in reserve |

Below the top five: the lineage memory request ($0.04 a week). Not found at all: CPU requests (no gate kind used under 75% of its requested core-seconds) and
repeated identical commands (none on the same commit with a clean tree in the window).

## `--check` on 18 December

Four metrics are flagged against their 7-day medians:

- **Failed-job share of dollars:** 44% against 25.5%. This is real. It comes from the two full-suite runs on
  17 December.
- **Uncached and output tokens per verified result:** 1,911 against 1,223, and 658 against 231. 16 December is the
  only recent day with verified results (17 December's pools were rebuilt without them), so this compares one day's
  pools, mostly Gemini 4 Neon, with 13 and 14 December's. It needs matched pools before anyone calls it a regression.
- **Jobs above 90% of their memory request:** 40% against 0%. This is the resize of 15 December, not a cost
  regression. The flag clears once the 7-day window lies wholly after the resize, on 22 December.

## Where the data is missing

- **Pools 433 to 441 (Waves 75 to 77) were missing from the ledger** when this cycle began. `9f34738d1` rebuilt
  their events from worker sessions, traces and git, without verification. The series counts their tokens, commands
  and minutes and gives them no tokens-per-verified-result figure. It marks every rebuilt run
  (`reconstructedRuns`), and the script lists the pools among its gaps.
- **The hosted Convex deployment, the source of record, holds no operations data yet.** On 18 December at 01:46 UTC
  its public `ingestQueue:summary` reported 0 ledger events, and `ops:dashboard` returned empty Modal, token and
  feedback lists. The series reads the local traces, billing and ledger file until the sync reaches it.
- **Interrupted runs** are priced between a floor and a ceiling, never exactly. On 12 to 14 December that range is
  $6.58 to $26.05, $3.08 to $24.39 and $1.50 to $4.95.
- **19 trace directories have no `meta.json`** (13 on 16 December): runs that died before starting a sandbox. They
  cost nothing on Modal.
- **Correction to cycle 1's provider table:** Claude Sonnet 5.5 had 5 distinct pool runs, not 6. Pool 379 is
  recorded twice with the same commit, and the dashboard's token rows count it once. The corrected figures are
  7,561 uncached tokens per verified result over 66 verified results, and 1.6% failed commands.
- **Vitest per-file durations** exist only where a run kept its JSON report: full runs on 11, 12 and 17 December.
  Named-file runs keep none.

## Backlog changes

| # | Item | Metric | Expected saving |
| --- | --- | --- | --- |
| 1 | Close cycle 1 item 6: the gap is explained (above) | Billed over accounted on single-process days | 1.04 measured |
| 2 | Reap a dead run's sandboxes when its process dies, not when the next run starts, for example from a shell `trap` or a watchdog | Interrupted-run dollars | Up to $2.64 a week at the 15 to 17 December rate |
| 3 | Have the runner sample the sandbox's `/proc/stat` and summed RSS each second, and price jobs from that | Billed over accounted on vitest days | From 1.34 to near 1 |
| 4 | Measure 8 against 4 vitest workers per 4-core shard for cost and wall time, now that worker memory is known to dominate | Dollars and minutes per shard | Unknown until measured |
| 5 | Recover verification counts for the rebuilt Pools 433 to 441 from their merged commits, if the commits hold them | Pools with tokens per verified result | 9 pools of Waves 75 to 77 |

## Delta, 18 December 02:45 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $8.87 (16 Dec) | $9.03 (17 Dec); $1.46 by 02:36 on 18 Dec | flat |
| Modal traced since the last review | $0.58 in 32 minutes | $0.31 in 25 minutes, 11 runs | down |
| Full-suite runs | 0 | 0 | at target |
| Failed runs since the last review | 9 failed jobs | 2 runs (an eval history and a bets run) | down |
| CPU used of requested, 17 Dec | 26% (baseline) | 104% | better |
| `--check` regressions | 4 | the same 4, explained above | second run in a row |
| Claim search, fixed questions | 6 of 15 fell back | 6 of 15, and `rcb-any` still added | unchanged |
| `onco.cc/build-id.txt` | 404 | 404 | unchanged |
| Ops queue waiting for the store | 198 | 0; the hosted store lists 103 feedback items | delivered |
| Hosted ledger events | 0 | 0 | unchanged |

**Integration has split.** Since `2b8c32ff9`, `fork/main` has 13 commits that the PR 571 branch lacks and the
branch has 17 that `main` lacks, and they conflict. Four commits exist on both under different ids. Wave 79 and the
Explorer landed on `main`; the claim-search, build-id and ops fixes landed on the branch; Wave 78 is on neither. The
hosted deployment was deployed from `main`, which is why the claim-search fix is not live. Filed as
`fb-e41c53f64cfb85f0450ebe68` and sent to the coordinator to reconcile. Which branch is canonical waits on the owner.

Closed: the trend tracker (`568e4c295`), the Explorer root-Vitest fix (`be542c725`, on `main` only) and the billing-gap
item. No new threads were launched.

## Delta, 18 December 03:10 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day | flat |
| Runs since the last review | 11 in 25 minutes, 2 failed | 18 in 23 minutes, 2 failed (both product eval history) | flat |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | third run, unchanged, explained above |
| Ledger events on `fork/main` | 1,065 | 1,074; Pools 442 to 447 each have assign, run and merge | up, complete |
| Commits on one line only | 13 and 17 | 11 on `main` only, 0 on the branch only | reconciled |
| `onco.cc/build-id.txt` | 404 | 404 | unchanged |
| Hosted ledger events | 0 | 0 | unchanged |

**Integration is one line again.** The coordinator reconciled the branches at `1b6f0fdb8` with `fork/main` as first
parent. Waves 78 and 79 then landed on `main`, and every merged pool has ledger events. The claim-search fixes
(`94a291c71`, `bf7000c38`) and the build-id fix (`0e1a597c4`) are now ancestors of `fork/main`. None is live yet.
The owner allows prod updates without asking, so the hosted Convex redeploy, the hosted ledger import and the site
ship went to the coordinator, not to the owner list. A product-class diff still waits for the owner. The biggest
opportunity has not changed: failed jobs, up to $12 a week, mostly from full-suite Vitest. Closed: the integration
split and the Wave 78 ledger recording.

## Delta, 18 December 03:42 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day | flat |
| Runs since the last review | 18 in 23 minutes, 2 failed | 7 in 26 minutes, $0.14, 4 failed ($0.10) | failure share up |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | fourth run |
| Hosted aiSearch fallbacks | 6 of 15 | 0 of 15, no rcb filter (coordinator, 03:09Z) | down, fixed |
| Hosted ledger events | 0 | 1,074, parity identical | fixed |
| Commits on one line only | 11 and 0 | 0 and 0 | equal |
| `onco.cc/build-id.txt` | 404 | 404 | waits on the owner |

**Prod updates done, ship waits on the owner.** The coordinator redeployed hosted Convex from `88ea9be7f` and
imported the ledger. It stopped before shipping the site: `origin/main..fork/main` classes as 240 product files.
The build-id fix `0e1a597c4` alone classes as neither, so it can ship on its own if the owner wants that route.

**The tracker's four opportunities are now dispatched.** Failed jobs (up to $12 a week) and sandboxes outliving their
run (about $2.60 a week) went to one runner thread, since both change the same file. The five slowest test files
(3.98 job hours a week; nested-anchors alone has a median of 1,063 seconds) went to a second thread. The pool prompt
cache item (1,911 uncached tokens per verified result against a 1,223 median) went to the Ingestion Queue Manager.
Failed jobs are still the biggest opportunity.

## Delta, 18 December 04:07 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day | flat |
| Runs since the last review | 7, 4 failed | 27 in 24 minutes, 12 failed jobs | more work, see below |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | fifth run; the trailing window still holds 15 to 17 Dec |
| Ledger events on `fork/main` | 1,074 | 1,082; Pools 448 and 450 have assign, run and merge | up, complete for merged pools |
| Commits on one line only | 0 and 0 | 8 on `main` only, 0 on the branch only | sent to the coordinator |
| `onco.cc/build-id.txt` | 404 | 404 | waits on the owner |

**The failed-jobs opportunity is fixed.** `656e4ac90` makes the runner refuse a rerun of a failure already recorded
on the same tree, stop named-file Vitest at the first failure, and end any sandbox whose runner stops sending
heartbeats. Its effect shows in the curves only once a full UTC day has passed. Of the 12 failed jobs this window, two
were the slow-test thread's own 1,500-second baselines at HEAD and five were a first gate pass in Pool 450 that
passed on retry. The two feedback items for claim-search fallbacks and the hosted ops store were still marked in
progress after their fixes went live; both are now done. Slow test files remain the biggest open opportunity
(4.0 job hours a week), and their thread is still running. No new threads were launched.

## Delta, 18 December 04:40 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day; the runner's own estimate for the local day reached $10.37 | flat, at the cap |
| Runs since the last review | 27 in 24 minutes, 12 failed jobs | 94 jobs in 29 minutes, 3 failed (2,700 job seconds were the slow-test thread's A/B runs) | failure share down, 44% to 3% |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | sixth run; the trailing window still holds 15 to 17 Dec |
| Uncached tokens per verified result, Wave 80 | 1,911 (3-day) | Codex 987 and 1,841 (Pools 450, 448), Claude Fable 5,520 (Pool 449) | the provider gap holds |
| Ledger events on `fork/main` | 1,082 | 1,084; Pool 449 has assign, run and merge | complete for merged pools |
| Commits on one line only | 8 and 0 | 2 on `main` only, 0 on the branch only | sent to the coordinator |
| `onco.cc/build-id.txt` | 404 | 404 | waits on the owner |

**The runner fix shows in the first window after it.** 3 of 94 jobs failed, against 12 of 27 before `656e4ac90`.
The `--check` line for failed-job share will clear once 15 to 17 December leave its three-day window.

**The $10 daily Modal cap now holds ingestion.** The runner refused Pool 451's gate batch at an estimated $10.37 for
the local day. Its 504 results wait on `fork/t3/ingest-wave80-pool451` at `11e89a248`, and the Ingestion Queue
Manager resumes at 08:10 UTC. The cap did what it was set to do; it is noted because the slow-test thread's A/B runs
spent about 2.7 job hours in the same day, and measurement runs compete with ingestion for one budget.

**Biggest open opportunity:** pool routing by provider. Claude Fable read 5,520 uncached tokens per verified result
in Pool 449, against 987 to 1,841 for Codex, and used 5 Modal runs against 2. The Ingestion Queue Manager owns the
verdict after Pool 451. No new threads were launched.

## Delta, 18 December 05:10 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day; the local day is past the $10 cap | flat, at the cap |
| Runs since the last review | 94 jobs, 3 failed | 4 runs, 2 of them lifted the cap themselves | see below |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | seventh run; the window still holds 15 to 17 Dec |
| record-sections, paired median | 184 s | 165 s (`685dbd4ff`) | down 9% |
| Four other slow files | 1,063, 525, 278, 186 s | unchanged on `main` | flat |
| Claim index, bytes a claim | not measured | 667 against a 560 budget | over budget, dispatched |
| `onco.jlast.io/build-id.txt` | `16988d7e1`, text | index.html since the 05:03 deploy | lost, sent to the Explorer owner |
| Open ops feedback | 4 | 3 (2 closed as fixed, 1 filed) | down |

**The slow-test work missed its target.** One test-only change landed. The two biggest files spend their time in
the reasoning evaluation, which copies the 25,810-claim graph for every mutation, and the fix is product code. The
owner holds two decisions: a one-line garbage collection setting in `vitest.config.ts` (`30f6eb572`, 9 to 30% on
three files) and how the evaluation should stop copying the graph. nested-anchors now fails its own 600-second guard
on a clean `main`, and api-export fails its claim index budget, so both gates are red before any change is tested.

**The daily Modal cap is advisory in practice.** After it was reached, two of the next four runs passed the
over-budget flag on their own judgement, while the ingestion pool waited for the reset as told. Filed as
`fb-af94a11edd1f12f1a6ee853a`: only the coordinator or the owner should lift it, and dollars above the cap should be
a curve.

**Biggest open opportunity:** the reasoning evaluation's graph copies, about 1,400 seconds in each of three test
files, which waits on the owner's choice. Dispatched: the claim index budget to Codex (gpt-6.3-astra), and the
Explorer build-id file to the Explorer owner.

## Delta, 18 December 05:40 UTC

| Curve | Previous run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day; the local day stays over the $10 cap until 08:00 UTC | flat, at the cap |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4 | eighth run; no new traced jobs since 05:10 |
| `onco.jlast.io/build-id.txt` | index.html | `c22a22786`, text, equal to the `main` tip | fixed by `3ca40af93` |
| Hosted claim-search fallbacks | 0 of 15 | 2 of 15, then 0 of 15 | flat, within noise |
| Claim-search wrong filters | 0 | 1 question, 6 of 6 parses | new |
| Open ops feedback | 3 open, 4 in progress | 3 open, 3 in progress | down |

**The live Explorer names its commit again.** The Explorer owner's build step (`3ca40af93`) writes the build
commit, and the coordinator's redeploy serves it as plain text. The feedback item for it is closed with that
commit.

**Claim search puts a wrong endpoint on one fixed question.** "HPV vaccine effectiveness against CIN2+ in Africa"
parsed with the endpoint `objective-response` on all six gateway answers, and took 8 to 9 seconds against 2 to 4
for the other questions. A vaccine's protection against precancer is not a tumour response, so the filter narrows
the reader to the wrong claims. Sent to the owner of the claim-search action.

**Biggest open opportunity:** unchanged, the reasoning evaluation's graph copies, waiting on the owner. No new
threads were launched; the claim-index thread waits for the 08:00 UTC Modal reset before its one targeted test.

## Delta, 18 December 08:40 UTC

| Curve | 05:40 run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no new full day; $0.11 spent today at 08:06 UTC | flat |
| Full-suite runs | 0 | 0 | at target |
| `--check` regressions | 4 | the same 4, same values | no new billing rows since 17 Dec |
| Uncached input tokens per verified result, Codex pools | 1,911 (3-day, before routing) | median 1,339 over six pools in Waves 81 to 83 (375 to 2,644) | down 30% |
| The same, Claude Fable comparison pools | 2,162 and 5,520 (Wave 80) | 7,650 (pool 454) and 22,382 (pool 457) | up |
| Supplement-only quotations, pool 453 | 185 of 257 unchecked | all 186 checked in the Wave 81 audit (`a4907b61e`), all match | closed |
| Open ops feedback | 3 open, 3 in progress | 2 open, 3 in progress | down |

**Routing settled the token curve, not the prompt order.** Putting the shared instructions first (`b44586be1`) left
the Wave 80 median at 2,158. Making Codex the default pool model from Wave 81 brought the Codex pools' median to
1,339 uncached tokens per verified result, while each Fable comparison pool read 12 to 13 million input tokens for
11 to 30 results. The feedback item is closed with that effect, and the queue manager was told the comparison has
been made.

**Biggest open opportunity:** unchanged, failed-job dollars (28.8% of the week) and the reasoning evaluation's graph
copies behind them, which wait on the owner's choice. No new threads were launched.

## Delta, 18 December 12:40 UTC

| Curve | 08:40 run | Now | Direction |
| --- | ---: | ---: | --- |
| Hosted Convex calls that succeed (overview, entity search, claim search) | 10 of 10 claim-search calls at 07:40 UTC | 0 of 13 | down: outage |
| `onco.jlast.io` shell and `/build-id.txt` | 200 | 200, `2b21bf950`, 3 data commits behind `main` | flat |
| Modal billed, onco-gates, per UTC day | $9.03 (17 Dec) | no traced jobs since 09:20 UTC | flat |
| `--check` regressions | 4 | the same 4, same values | flat |
| Full-suite runs | 0 | 0 | at target |
| Open ops feedback | 2 open, 3 in progress | the same, plus 1 queued offline | up |

**The live Explorer has no data.** The hosted deployment `expert-gazelle-103` answers every public call with a bare
"Server Error". That includes the overview, entity search, claim search, a function that does not exist and a
module that does not exist, so the failure is deployment-wide rather than in one function. Its HTTP site answers
500, and Convex's status page shows no incident. The ops store was last reached at 11:07 UTC, so the outage began
between 11:07 and 12:08 UTC. The 12:08 run missed it, because `feedback list` quietly falls back to its cached
copy. No commit landed on `main` and no thread was running in that window. Sent to the coordinator to diagnose and
restore. It is also in the owner's list in case the deployment needs the owner's account. The feedback item
(`fb-5b80f777`) is queued until the store answers again.

**Biggest open opportunity:** for now, restoring the hosted deployment, which is every reader's content. After that,
failed-job dollars (28.8% of the week). The two-hourly live check should call `explorer:overview` as well as fetching
the build id; that is the proposal in the feedback item. No new threads were launched.

## Delta, 18 December 16:07 UTC

| Curve | 12:40 run | Now | Direction |
| --- | ---: | ---: | --- |
| Hosted Convex calls that succeed (overview, entity search, claim search, AI parse) | 0 of 13 | 5 of 5 | up: restored |
| AI search fallbacks on the TNBC pembrolizumab question | 10 of 10 hard errors | 0 of 2, parsed by the model with 4 filters | restored |
| `onco.jlast.io` shell and `/build-id.txt` | 200, `2b21bf950` | 200, `2b21bf950`, 7 commits behind `main`, none in the Explorer package | flat |
| `--check` regressions | 4 | the same 4, same values | flat |
| Full-suite runs | 0 | 0 | at target |
| Open ops feedback | 2 open, 3 in progress | 2 open, 4 in progress | outage item moved to in progress |

**The hosted deployment is serving again.** It was disabled at 11:34 UTC for exceeding the free plan's limits, as
the coordinator found in the deployment's logs, and was last seen down at 15:07 UTC. The offline ops queue flushed
once the store answered. Explorer claim search's read volume was the main contributor. The cut for it (`b009150e1`,
about 22% fewer documents read) is on `main` but not yet deployed. The coordinator has been asked to deploy it and run
the Explorer sync now, and to report the bytes read afterwards. The feedback item (`fb-5b80f777`) stays in progress
until that deploy is verified.

**Biggest open opportunity:** keeping the deployment under its plan's read limits, since another disable would again
take away every reader's content. After that, failed-job dollars (44% of the trailing three days), which wait on the
owner's choice about the reasoning evaluation. No new threads were launched.

## Delta, 18 December 16:40 UTC

| Curve | 16:07 run | Now | Direction |
| --- | ---: | ---: | --- |
| Hosted claim search bytes read, uncached `pembrolizumab` | not measured | 6.0 MB, 1,939 documents | new baseline |
| Hosted claim search bytes read, breast cancer, safety, rate | not measured | 0.35 MB, 48 documents | new baseline |
| Hosted Convex calls that succeed | 5 of 5 | 5 of 5, after the deploy at 16:08:48 UTC | flat |
| Modal runs traced since the last review | none since 01:20 UTC | 9 runs, no job exited non-zero | resumed, clean |
| `--check` regressions | 4 | the same 4, same values | flat |
| Full-suite runs | 0 | 0 | at target |
| Wave 85 pools with ledger events | 1 of 3 | 3 of 3 | complete |

**The outage is closed.** The coordinator deployed the claim search read cut (`b009150e1`) with `main` at `c009b9c9c`
and published Explorer edition 21. The deployment's plan tier cannot be read from the command line, so whether
another broad search burst would disable it again waits on the owner. The two design commits on `main`
(`4a5e61911`, `450b6a239`) change the static site, not the Explorer, so the live build check is unaffected; they
are product-class and wait for the owner before any ship to the static site.

**Biggest open opportunity:** unchanged. A slim search projection for claim search, if the plan stays Free; failing
that, failed-job dollars. No new threads were launched.

## Delta, 18 December 17:45 UTC

| Curve | 16:40 run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal runs traced since the last review | 9, none failed | 22 runs, $0.45 traced, 7 of 46 jobs non-zero (work in progress in agent branches) | busier, cheap |
| Runner day since the 08:00 UTC reset | not measured | $3.73 traced, under the $8 launch line | new baseline |
| Jobs above 90% of their memory request | 40% (check) | 20 of 46 since 17:10 UTC; every typecheck peaked at 9.1 to 9.8 GB against 8 GiB | flat, now explained |
| `--check` regressions | 4 | the same 4, same values | flat |
| Full-suite runs | 0 | 0 | at target |
| Wave 86 pools with run and merge ledger events | 0 of 3 | 3 of 3 (`5c82044e2`), 86, 92 and 77 results added | complete |

**Memory over request is filed, not dispatched** (`fb-310559b8`). The runner prices a job at its request, so the
memory a typecheck uses above 8 GiB is billed but not traced, which is part of why billed exceeds accounted. No job
was killed, so it waits for the next runner change rather than its own worker.

**The claim index encoding (`10c0e0603`) is now on `main`** through the orphan integration (`1521cb751`), beside
the two design commits. All three are product-class and still need the owner's yes before any static-site ship.
The PR 571 branch is one commit behind `main`; the coordinator was told. No new threads were launched.

**Biggest open opportunity:** unchanged. Failed-job dollars (44% of the trailing three days) wait on the owner's
choice about the reasoning evaluation; a slim claim search projection waits on the Convex plan answer.

## Delta, 18 December 18:06 UTC

| Curve | 17:45 run | Now | Direction |
| --- | ---: | ---: | --- |
| Modal runs traced since the last review | 22 runs, $0.45, 7 of 46 jobs non-zero | 40 runs, $1.48, 34 of 167 jobs non-zero ($0.39), 16 of them pool 475 audit retries | busier, cheap |
| Runner day since the 08:00 UTC reset | $3.73 | $5.98, under the $8 launch line | rising with the day |
| Jobs above 90% of their memory request | 20 of 46 | 32 of 167 (19%) | down |
| CPU used of requested, since the last review | not measured | 0.91 | new baseline |
| `--check` regressions | 4 | the same 4, same values | flat |
| Full-suite runs | 0 | 0 | at target |
| Hosted AI search fallbacks, five fixed questions | 0 of 2 (one question) | 0 of 5, all parsed by the model | flat |
| Wave 87 pools with run and merge ledger events | not measured | 470, 471 and the recovery pool 473 complete; 472, 474, 475 assigned and running | on track |

**The live Explorer moved to `ef86da411`.** It serves 200, the build is an ancestor of `main`, no Explorer file
changed since, and `explorer:overview` answers. The young-generation test flag (`85147d047`) is on `main`; the
slowest-file medians have not been re-measured since, so its effect is not yet known.

**The release rule changed on `main`** (`c9b1ae529`, owner): requested work on a release target now goes through
its checks and publication without a second approval, and the static site's ship script still targets the
upstream site. The three product-class items waiting on the owner were written under the old rule, so the owner
is asked whether they are now unblocked. `fork/main` holds one commit not on `main` (`11d5d57da`, a scripts change
to how trial result papers are chosen), and the PR 571 branch is one commit behind `main`; the coordinator was told.
No new threads were launched.

**Biggest open opportunity:** unchanged. Failed-job dollars (44% of the trailing three days) wait on the owner's
choice about the reasoning evaluation.

## Delta, 18 December 12:10 PM PT

The last full hour is 11 AM PT. The baseline is the previous 24 hours, measured over active hours with the
unlanded `50af5b1b9` check. The `main` check compares against all hours, so it flags hours that were only busier.

| Curve | 11 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | --- |
| Estimated Modal $ | 2.52 | 0.59 | ok (volume) |
| Modal $ per job | 0.0107 | 0.0129 | ok |
| Failed share of Modal $ | 11.6% | 35.0% | ok, falling for 3 hours |
| CPU used of requested | 108% | 93% | ok |
| Jobs over memory request | 44.9% | 26.9% | regressed once (16.4% at 10 AM PT), filed as `fb-310559b8` |
| Mean job wall seconds | 111.5 | 120.3 | ok |
| Tokens per verified result | 82,821 | 133,005 | ok |
| Full-suite runs | 0 | 0 | at target |

**The Modal day is at $10.46 against the $25 cap the owner approved for today only.** The cap returns to $10 at
midnight PT. **Pools 476 to 483 all have assign, run and merge events.** Uncached tokens per verified result for
pools 479 to 483 ran from 562 to 1,588, with a median of 855; the earlier median was 1,223. Hosted Convex is up on
edition 23, and `aiSearch` answered all five fixed questions through the gateway with no fallback. The live Explorer
build `f947af7b3` is an ancestor of `main`, and no Explorer file has changed since.

**The active-hour check is verified and waiting to land.** On branch `t3/ops-trends-active-hour-baseline` at
`50af5b1b9`, `ops-trends.test` passes 18 of 18 and `ops-hourly.test` passes 1 of 1. The coordinator was asked to land
it, deploy, backfill once and verify `/ops`. No new threads were launched.

**Biggest open opportunity:** unchanged. Failed-job dollars wait on the owner's choice about the reasoning evaluation.

## Delta, 18 December 3:25 PM PT

The last full hour is 2 PM PT. The baseline is the median of the active hours in the previous 24 hours. The
active-hour check is now on `main`, and no hourly curve has regressed. At 11 AM PT, one of nine had.

| Curve | 2 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | --- |
| Estimated Modal $ | 1.77 | 0.57 | ok (volume) |
| Modal $ per job | 0.0091 | 0.0128 | ok, down |
| Failed share of Modal $ | 7.0% | 29.0% | ok, down |
| CPU used of requested | 74% | 97% | ok, near the 25% margin |
| Jobs over memory request | 21.5% | 29.6% | ok, down from 44.9% at 11 AM PT |
| Mean job wall seconds | 103 | 116 | ok |
| Tokens per verified result | 81,108 | 117,210 | ok |
| Full-suite runs | 0 | 0 | at target |

**The traced Modal day is $13.16, against the $25 cap the owner approved for today only.** The cap returns to $10
at midnight PT. Since 11 AM PT, failed jobs cost $0.44 of $5.16. They were ordinary test failures in work under
way, with no repeated file. **Pools 484 to 495 all have assign, run and merge events.** Pools 490 to 495 ran on
Codex in 14 to 20 minutes each, with 372 to 1,987 uncached tokens per verified result and a median of 1,182. The
median for pools 479 to 483 was 855. Pools 496 to 498 are assigned. The ingestion queue manager is holding them, and
pools 490 to 495, out of hosted Convex until the W90d audit lands. Hosted Convex is on edition 24 from `247d2e97f`.
The live Explorer build `0c43cf0b6` is an ancestor of `main`, and no Explorer file has changed since. `main`,
`fork/main` and the PR 571 branch are all at `0438af4a4`.

The daily check reads complete days only. It still shows the same four regressions from 17 December. No new
threads were launched.

## Delta, 18 December 5:35 PM PT

The last full hour is 4 PM PT. All nine hourly curves are within margin of the active-hour median for the
previous 24 hours.

| Curve | 4 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | --- |
| Estimated Modal $ | 1.11 | 0.76 | ok (volume) |
| Modal $ per job | 0.0096 | 0.0112 | ok |
| Failed share of Modal $ | 18.5% | 15.2% | ok, but up two hours running (7.0%, 10.1%, 18.5%) |
| CPU used of requested | 95% | 97% | ok |
| Jobs over memory request | 24.3% | 30.8% | ok |
| Mean job wall seconds | 91 | 103 | ok |
| Tokens per verified result | 92,415 | 97,664 | ok |
| Full-suite runs | 0 | 0 | at target |

**Failed-job dollars come from the gates, not from a broken file.** In pools 470 to 510, 22 of 40 had at least one
failed gate run on Modal, which added 34 runs. Fifteen of those runs failed the null-strata ceiling in
`gates.test.ts` (173 or 181 rows against a bound of 169). Two failed the unsourced-number check. The assertion
prints only a count, so each worker rebuilds the closure to find the new rows. Each failure costs a Modal round
trip and agent tokens. Pool 505 had seven failed commands and 2,004 uncached tokens per verified result. The
median for pools 505 to 507 is 1,453, against 1,182 for pools 490 to 495. The ingestion queue manager has routed a fix
to Codex on branch `t3/gate-precheck`. The fix names the rows in the assertion, leaves the bound unchanged, and adds a
pool pre-check that runs before the gates (`fb-724736764f19b8c2430bd5e0`).

The traced Modal day is $14.72 through 4 PM PT, against today's $25 cap. Pools 505 to 507 have assign, run and merge
events. Pools 508 to 510 are assigned. Hosted Convex is on edition 25, and all five AI search questions were parsed
by the model. The live Explorer build `0c43cf0b6` is an ancestor of `main`, and no Explorer file has changed since.
`main`, `fork/main` and the PR 571 branch are all at `38f1641dc`. No new threads were launched.

## Delta, 18 December 7:10 PM PT

The last full hour is 6 PM PT. All nine hourly curves are within margin of the active-hour median for the
previous 24 hours. The failed share of Modal dollars, which had risen for four hours, fell back.

| Curve | 5 PM PT | 6 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.09 | 0.83 | 1.05 | ok |
| Modal $ per job | 0.0090 | 0.0070 | 0.0108 | ok |
| Failed jobs $ | 0.21 | 0.05 | 0.22 | ok |
| Failed share of Modal $ | 19.2% | 6.1% | 15.2% | ok, down from four rising hours |
| CPU used of requested | 88% | 87% | 94% | ok |
| Jobs over memory request | 18.2% | 17.8% | 25.6% | ok |
| Mean job wall seconds | 80 | 68 | 102 | ok |
| Tokens per verified result | 87,278 | 89,315 | 92,802 | ok |
| Full-suite runs | 0 | 0 | 0 | at target |

**The pool pre-check worked.** It landed on `main` in `bf4fceee0` at 5:34 PM PT. Before it, 8 of 9 pools (505 to
513) failed at least one gate run on Modal, with 11 failures in 26 gate runs. After it, 2 of 7 pools (514 to 520)
failed one, with 2 failures in 13 runs. Gate runs per pool fell from 2.9 to 1.9. The feedback item
(`fb-724736764f19b8c2430bd5e0`) is closed with that effect.

Pools 515 to 519 have assign, run and merge events. Pools 511 and 514 were recorded and merged on their own
branches at 5:40 PM and 6:08 PM PT but are not on `main` yet. Their merges sit on the Wave 90 clocks-fix branch
(`fork/t3/fix-w90-clocks`), which is still in progress. The live Explorer build `ef1d75282` is an ancestor of `main`,
and no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch are all at `7516af70c`. No new
threads were launched.

## Delta, 18 December 9:05 PM PT

The last full hour is 8 PM PT. Seven of nine hourly curves are within margin of the active-hour median for the
previous 24 hours. Two regressed for the first time.

| Curve | 7 PM PT | 8 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.87 | 0.63 | 0.92 | ok |
| Modal $ per job | 0.0087 | 0.0088 | 0.0099 | ok |
| Failed jobs $ | 0.07 | 0.19 | 0.16 | ok |
| Failed share of Modal $ | 8.5% | 29.8% | 10.8% | regressed |
| CPU used of requested | 88% | 89% | 91% | ok |
| Jobs over memory request | 17.0% | 18.3% | 22.2% | ok |
| Mean job wall seconds | 76 | 78 | 94 | ok |
| Tokens per verified result | 74,806 | 311,236 | 92,415 | regressed (one pool) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Root typecheck is red on `main`.** It has failed since `6f196073f` landed at 8:09 PM PT.
`scripts/evals/archive.test.ts` now imports `packages/convex-explorer/src/clinicalPrompt.ts`. That file imports
a type from `evalData.ts`, which imports `convex/server`. The repository root has no `convex` package, so tsc
fails with TS2307. The runner marked it a same-base known failure in 6 runs after 8:12 PM PT, across pools 525
and 526 and the Wave 90 clocks fix. Workers then also pay for an installed-package typecheck. That accounts for
most of the 8 PM PT failed share. The coordinator has been asked to route the fix.

**The token regression is one pool.** Pool 522 was the only run event in the hour. It used 15.2 million input
tokens (236,303 uncached) for 49 verified results, which is 4,823 uncached per result. Pools 515 to 523 used
810 to 2,908. One run is not a trend, so the loop is watching the next hour rather than dispatching.

Pools 522 and 523 have assign, run and merge events, and pools 524 and 525 are assigned. Hosted feedback has
3 open items and 3 in progress, none new. The live Explorer build `6f196073f` is an ancestor of `main`, and no
Explorer file has changed since. `main`, `fork/main` and the PR 571 branch are all at `42140510c`. Estimated
Modal spend for 18 December up to 8 PM PT is about $18.20, under the owner's $20 hold for today. No new
threads were launched.

## Delta, 18 December 10:05 PM PT

The last full hour is 9 PM PT. Eight of nine hourly curves are within margin of the active-hour median for the
previous 24 hours. Tokens per verified result recovered. The failed share halved but is still over its margin. It was
a quiet hour, with $0.13 of Modal spend, so one failed job moves the share.

| Curve | 8 PM PT | 9 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.63 | 0.13 | 0.88 | ok |
| Modal $ per job | 0.0088 | 0.0066 | 0.0096 | ok |
| Failed jobs $ | 0.19 | 0.02 | 0.16 | ok |
| Failed share of Modal $ | 29.8% | 14.6% | 10.8% | regressed, falling |
| CPU used of requested | 89% | 86% | 89% | ok |
| Jobs over memory request | 18.3% | 20.0% | 21.6% | ok |
| Mean job wall seconds | 78 | 67 | 93 | ok |
| Tokens per verified result | 141,467 | 96,293 | 92,415 | ok |
| Full-suite runs | 0 | 0 | 0 | at target |

The 8 PM PT token figure fell from 311,236 to 141,467 when pool 524's ledger event reached `main`.

**Root typecheck is green again.** `8a99c80d7` removed the import that reached `convex/server`. Typecheck passed on
Modal after the fix.

**Pool 522's token cost was a one-off.** Pools 524, 525 and 526 used 1,181, 1,442 and 1,059 uncached input tokens
per verified result, against 4,823 for pool 522.

**First-gate failures came back.** Two of 7 pools (514 to 520) failed the reasoning gates on their first check run.
For pools 521 to 528, leaving out 527, it was 5 of 7. In 4 of those 5 the pre-check or the review check failed in
the same run, but the pool brief runs them beside the gates, so the gates had already started. The Ingestion Queue
Manager has been asked to run the cheap checks first. Pool 528's gates job alone was two thirds of the failed
dollars in the 9 PM PT hour. Feedback item `fb-724736764f19b8c2430bd5e0` is open again.

**Biggest opportunity: typecheck always starts cold.** It was the largest Modal job type on 18 December, with 160
jobs, a median of 197 seconds and about $3.90. The compiler is set to incremental, but repository snapshots hold
committed files only, so saved compiler state is never there. Peak memory was 9.7 GB at the median on an 8 GB
request. One Codex thread is testing warm state against cold runs (`fb-d8c7fddfc15a3b8d1329c7dc`).

Pools 522 to 526 have assign, run and merge events on `main`. The Wave 90 audit of them is running, and pools 527
and 528 wait for it. The five AI search questions all came back from the model with no fallback. The live Explorer
build `7868a3b34` is an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the
PR 571 branch are all at `22aeec963`. Estimated Modal spend for 18 December is about $18.30, under the $20 hold.
The daily cap returns to $10 at midnight PT.

## Delta, 18 December 11:05 PM PT

The last full hour is 10 PM PT. Seven of nine hourly curves are within margin of the active-hour median for the
previous 24 hours. Both failed-job curves regressed.

| Curve | 9 PM PT | 10 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.13 | 1.42 | 0.87 | ok (rate is level) |
| Modal $ per job | 0.0066 | 0.0090 | 0.0095 | ok |
| Failed jobs $ | 0.02 | 0.35 | 0.12 | regressed |
| Failed share of Modal $ | 14.6% | 25.0% | 11.6% | regressed, third hour over margin |
| CPU used of requested | 86% | 94% | 89% | ok |
| Jobs over memory request | 20.0% | 12.7% | 21.5% | ok |
| Mean job wall seconds | 67 | 84 | 91 | ok |
| Tokens per verified result | 96,293 | 83,080 | 92,609 | ok |
| Full-suite runs | 0 | 0 | 0 | at target |

**Two causes explain $0.32 of the $0.35.** The warm typecheck experiment ran seven jobs that were meant to fail, for
$0.20. They tested that the cache still reports errors, and the experiment is finished. One strict reasoning eval
cost $0.11.

**The strict reasoning eval has been red since 17 December.** It failed 4 of 166 checks on `b29264130` after 20
minutes. The coordinator landed the commit and called the failures pre-existing. Earlier traces support that: each
of the four had failed in a 17 December run. But a check that always fails cannot catch a new error, and one of the
four is getting worse. Defeaters that print an unsourced figure went from 9 to 31 to 35, against a ratchet of 0.
There is also one open cohort overlap doubt. Filed as `fb-4bc611e6d89600cae76fbe1a` and sent to the Ingestion Queue
Manager for the next audit. The other two failures (renaming ids, larger graphs) need a code fix and wait for
Codex quota.

**First-gate failures are falling.** Pools 530, 531 and 532 all passed the reasoning gates first time, against 5 of 7
failing before the cheap checks moved ahead of the gates. The target is at most 1 failure in pools 530 to 536. Pool
529 also passed. The pre-check itself failed first in all four pools, at under half a cent each.

**Passing every check did not make pool 532 right.** Thirteen of its results came from the wrong supplement table and
still passed the strict quote check. They never reached `main`. One Codex thread is building a table-caption check
(`fb-f7b4e8c801e8987a60bb1268`). It has confirmed the 13 rows against the source file.

**The typecheck cache helps only unchanged trees.** Those fell from 194 to 35 seconds. Pool changes showed no reliable
saving, so the 80-second target was missed.

Uncached input tokens per verified result for pools 527 to 531 were 1,832, 1,573, 1,253, 599 and 1,464. Edition 27 is
live on hosted Convex at `b29264130`. The live Explorer build `0296df2cd` is an ancestor of `main`, and no Explorer
file has changed since. Estimated Modal spend for 18 December is $19.75 against the $20 hold. The cap returns to $10
at midnight PT.

## Delta, 19 December 12:05 AM PT

The last full hour is 11 PM PT on 18 December. Seven of nine hourly curves are within margin of the active-hour median
for the previous 24 hours. Tokens per verified result regressed. Failed share is falling but still over margin.

| Curve | 10 PM PT | 11 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.42 | 0.57 | 0.89 | ok |
| Modal $ per job | 0.0090 | 0.0053 | 0.0091 | ok |
| Failed jobs $ | 0.35 | 0.10 | 0.12 | ok |
| Failed share of Modal $ | 25.0% | 16.7% | 11.6% | regressed, falling |
| CPU used of requested | 94% | 99% | 89% | ok |
| Jobs over memory request | 12.7% | 6.5% | 21.5% | ok |
| Mean job wall seconds | 84 | 59 | 89 | ok |
| Tokens per verified result | 85,602 | 197,477 | 92,415 | regressed |
| Full-suite runs | 0 | 0 | 0 | at target |

**Biggest opportunity: Neon pools use about twice the tokens per result.** Pools 533, 534 and 536 were the first three
of this wave on Antigravity. They used 243K, 198K and 249K tokens per result. Codex pools 527 to 532 used 46K to 146K.
The Neon pools also wrote about 1,700 output tokens per result against 110 to 356, and peaked at 342K to 373K of
context against 157K to 191K. The papers differ, so the size of the gap is approximate. At the Codex median of 103K,
the three pools would have used about 34 million fewer tokens. The owner asked for this ramp while quota allows, so
it continues. The Ingestion Queue Manager has been asked to find what fills the context and test one limit on two
pools.

**The first-gate target is met.** One of pools 530 to 536 failed its first gates run (533, a missing note on a
superseded cut). It was 5 of 7 for pools 521 to 528. Feedback item `fb-724736764f19b8c2430bd5e0` is done.

**Pool 536 paid for two late typechecks.** Both failed on type mistakes in its own file, for about $0.06 of the hour's
$0.10 of failures.

**The wrong-table check is almost ready.** On cached papers from `main` it found 1,687 rows in the right table, none in
the wrong one, and 654 it could not check. It flags the 13 known bad rows and none of the 26 corrected ones. These
counts are the worker's own. The final typecheck is running. The corrected pool 532 is on `main`.

Pools 531 to 534 and 536 have assign, run and merge events on `main`. Pool 535 is on a second pass. All five AI search
questions came back from the model with no fallback. The live Explorer build `0296df2cd` is an ancestor of `main`, and
no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch are all at `ee6dc1896`. The runner
estimates $20.33 for 18 December, just over the $20 hold and under the $25 cap. Today's cap is $10, with an $8 hold.

## Delta, 19 December 1:10 AM PT

The last full hour is midnight to 1 AM PT on 19 December. Eight of nine hourly curves are within margin of the
active-hour median for the previous 24 hours. Tokens per verified result is still regressed, for the second hour.

| Curve | 11 PM PT | 12 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.57 | 0.93 | 0.89 | ok |
| Modal $ per job | 0.0053 | 0.0070 | 0.0090 | ok |
| Failed jobs $ | 0.10 | 0.03 | 0.10 | ok |
| Failed share of Modal $ | 16.7% | 3.3% | 11.6% | ok, recovered |
| CPU used of requested | 99% | 93% | 93% | ok |
| Jobs over memory request | 6.5% | 7.6% | 20.0% | ok |
| Mean job wall seconds | 59 | 70 | 85 | ok |
| Tokens per verified result | 197,477 | 190,328 | 92,802 | regressed, two hours |
| Full-suite runs | 0 | 0 | 0 | at target |

**Correction: the Neon gap is about 1.3 times, not twice.** The last delta compared tokens per result, but the Neon
pools' papers yield fewer results. Per paper, the median input is 4.79M tokens for 8 Neon pools and 3.64M for 12 Codex
pools. Results per paper are 22 and 43. Peak context is 361K and 183K, with fewer requests on Neon (88 against 100),
so the excess comes from context size. This is still the biggest opportunity, at about 4.6M input tokens per four-paper
pool. Splitting pools 538 and 540 late in the work did not clearly help. The next test should split right after the
results file is written, once the Wave 90k audit is in.

**The first live wrong-table warnings were false.** Pool 542 cited "Supplementary Table 4" and "Supplementary Table 5",
and the file prints "Table S4" and "Table S5". The check treated them as different tables, and the worker rewrote five
correct locations. On `main`, 3,515 results in 65 papers use the long wording. A Sonnet 5.5 thread is fixing this
(`fb-40d6b93b4e4caff04650c67f`) together with the rows that get no status (`fb-49987c03e59d3f15e1177e26`). The check
also left all 21 supplement rows in pool 540 and 10 of 16 in pool 541 unresolved.

**No gate batch failed first time in pools 537 to 541.** The cheap pre-check and record checks caught the problems
first, for $0.03 in total.

Pools 535 and 537 to 541 have assign, run and merge events on `main`. The Wave 90j audit of pools 533, 534 and 536 found
no P1 faults. It moved 21 claims from effect to rate and corrected one printed figure. Edition 28 is live on hosted
Convex with those corrections. The live Explorer still serves build `0296df2cd`. `main`, `fork/main` and the PR 571
branch are all at `b2368ea94`. Estimated Modal spend for 19 December is $0.93 by 1 AM PT, against an $8 hold.

## Delta, 19 December 2:05 AM PT

The last full hour is 1 AM to 2 AM PT. Eight of nine hourly curves are within margin of the active-hour median for the
previous 24 hours. Tokens per verified result is regressed for the third hour.

| Curve | 12 AM PT | 1 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.93 | 1.33 | 0.89 | ok, rates fell |
| Modal $ per job | 0.0070 | 0.0064 | 0.0090 | ok |
| Failed jobs $ | 0.03 | 0.07 | 0.09 | ok |
| Failed share of Modal $ | 3.3% | 5.6% | 10.1% | ok |
| CPU used of requested | 93% | 91% | 93% | ok |
| Jobs over memory request | 7.6% | 4.8% | 18.3% | ok |
| Mean job wall seconds | 70 | 63 | 84 | ok |
| Tokens per verified result | 190,328 | 204,368 | 92,802 | regressed, three hours |
| Full-suite runs | 0 | 0 | 0 | at target |

**Biggest opportunity: context size in Neon pools.** Every pool that finished this hour ran on Neon in one turn. Over
pools 537, 539 and 543 to 549, the median input is 5.10M tokens per paper. The early-split test has started with pools
552 to 554, and 555 will follow. It is adopted only if the median is 3.5M or less and the other three conditions hold.
Pool 549 used 3.52M without a split, so one low pool proves nothing.

**A caveat can carry an unsourced figure past the pool gates.** Pool 542 passed the pre-check with zeros and put six
such caveats on `main`. Pool 540 had two, which the Wave 90k audit fixed. The pre-check reads claim statements and never
reads caveats. The audit's own check does read them. A run on `main` at `eaaee6c23` took 44 seconds, cost $0.003 and
still found six, so pools 547 to 549 added none. The Ingestion Queue Manager has been asked to add it to each pool's
final gates (`fb-4bc611e6d89600cae76fbe1a`). The Wave 90l audit covers the six.

Pools 541 to 549 all passed their first full gate batch. Pools 542 to 549 have assign, run and merge events on `main`.
Edition 29 is live. All five AI search questions came back from the model with no fallback. The live Explorer build
`0296df2cd` is an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch
are all at `eaaee6c23`. Estimated Modal spend for 19 December is about $2.26 by 2 AM PT, against an $8 hold.

## Delta, 19 December 3:10 AM PT

The last full hour is 2 AM to 3 AM PT. Eight of nine hourly curves are within margin of the active-hour median for the
previous 24 hours. Tokens per verified result is regressed for the fourth hour.

| Curve | 1 AM PT | 2 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.33 | 1.02 | 0.93 | ok |
| Modal $ per job | 0.0064 | 0.0062 | 0.0088 | ok |
| Failed jobs $ | 0.07 | 0.05 | 0.09 | ok |
| Failed share of Modal $ | 5.6% | 4.6% | 10.1% | ok |
| CPU used of requested | 91% | 90% | 91% | ok |
| Jobs over memory request | 4.8% | 6.1% | 18.2% | ok |
| Mean job wall seconds | 63 | 65 | 84 | ok |
| Tokens per verified result | 204,368 | 193,440 | 93,358 | regressed, four hours |
| Full-suite runs | 0 | 0 | 0 | at target |

**Biggest opportunity: Neon pools type the results file by hand.** In pools 541, 550, 551 and 556 the model wrote the
whole results JSON in one turn, at 39K to 56K output tokens. Pools 544, 550, 553 and 556 wrote it twice. The text stays
in context and is sent again with every later request. Across 20 transcripts, writing that file and the module that
imports it is a median 15% of input and 44% of output. Codex pools write a short generator that copies quotes from the
digest by region. They use about 230 output tokens per result, against 1,650 on Neon. A Sonnet 5.5 thread is building a
shared version and must first rebuild three existing pool files exactly (`fb-463a9b19a911a18eba94767f`).

**Correction: the token breakdown for Neon pools was wrong.** The saved trace cuts every tool output at about 4,100
characters. For pool 551 the breakdown explains 4.4M of 20.7M input tokens, and it names file reads as the largest item.
Measured from prompt growth, the largest item is the model's own output, at a median 34% over 12 pools. Paper text is
16%. The `sinks` shares on Neon ledger events should not be used until this is fixed (`fb-e1f9c7f2e1a3c5d55668cc4f`).

**Splitting a pool into two turns is not adopted.** Pools 552 to 555 missed all three token limits set beforehand.

| Measure | Split, 4 pools | One turn, 14 pools | Limit |
| --- | ---: | ---: | ---: |
| Median input per paper | 5.92M | 5.03M | 3.5M |
| Median uncached input per pool | 738K | 442K | 435K |
| Lowest peak context in the second turn | 293K | n/a | 250K |
| Median results per paper | 38 | 22 | none set |
| Median input per result | 166K | 216K | none set |

Split pools used less input per result, but their papers also yielded more results, so this small test cannot separate
the two effects.

**The unsourced caveat figures are gone.** The strict check on `main` at `f71e72e05` passes, where it found six an hour
earlier. The same check now runs in the gates of pools 550 to 556.

The Wave 90l audit of pools 541 to 546 found no P1 faults in 675 results and is live as edition 30. Pools 550 to 555 have
assign, run and merge events on `main`. The Wave 90m audit of pools 547 to 555 is running. The live Explorer build
`0296df2cd` is an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch
are all at `3eb1d2a90`. Estimated Modal spend for 19 December is $3.35 by 3:10 AM PT, against an $8 hold.

## Delta, 19 December 4:10 AM PT

The last full hour is 3 AM to 4 AM PT. Eight of nine hourly curves are ok against the active-hour median for the
previous 24 hours. Tokens per verified result is regressed for the fifth hour and is at its highest since 8 AM PT on
18 December.

| Curve | 2 AM PT | 3 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.02 | 1.47 | 0.93 | ok, more jobs at a lower rate |
| Modal $ per job | 0.0062 | 0.0067 | 0.0088 | ok |
| Failed jobs $ | 0.05 | 0.13 | 0.08 | ok, share at the median |
| Failed share of Modal $ | 4.6% | 9.1% | 9.3% | ok |
| CPU used of requested | 90% | 92% | 91% | ok |
| Jobs over memory request | 6.1% | 8.7% | 17.8% | ok |
| Mean job wall seconds | 65 | 68 | 82 | ok |
| Tokens per verified result | 201,515 | 280,285 | 93,914 | regressed, five hours |
| Full-suite runs | 0 | 0 | 0 | at target |

**Biggest opportunity: the typecheck is 44% of Modal spend.** On 19 December 73 typechecks cost $2.08 of $4.75 by
4 AM PT. On 18 December it was 223 for $5.34 of $20.33, or 26%. The median full check takes 214 seconds, up from 199.
An earlier profile put most of that time in checking 3.85 million lines of result JSON. On a two-file example,
TypeScript 5.9.3 read a sibling declaration file in place of the JSON. A Sonnet 5.5 thread is testing that on the real
corpus. The target is under 80 seconds with the same errors caught (`fb-31e9b10077b2327be28c76ae`).

**Tokens rose because Neon pools added fewer results per paper.** Pools 557 to 561 used 250K to 332K tokens per result
and 4.4M to 5.5M input per paper. Pool 562 is the first told to write its results file once. It used 205K per result and
4.4M per paper. One pool is not enough to credit the rule. Pools 565 to 567 are testing the compact results builder, and
568 will follow.

**The pre-check has a gap.** Pools 558 and 560 passed it, then failed the reasoning gate on identical files. They added
an interim report whose later report was already on `main`. The pre-check looks only for the opposite order. The
Ingestion Queue Manager has been asked to fix it (`fb-3a903c4294e1d219a90738ea`).

Edition 31 is live with audited pools 547 to 555. Pools 556 to 562 have assign, run and merge events on `main`, and
their audit is running. All five AI search questions came back from the model with no fallback. The live Explorer build
`0296df2cd` is an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch
are all at `bcf9775e7`. At the last hour's pace, Modal spend reaches the $8 hold at about 6:15 AM PT.

## Delta, 19 December 5:10 AM PT

The last full hour is 4 AM to 5 AM PT. Eight of nine hourly curves are ok against the active-hour median for the
previous 24 hours. Tokens per verified result fell from the 3 AM hour but is still regressed, for the sixth hour.

| Curve | 3 AM PT | 4 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.53 | 1.43 | 0.94 | ok, $ per job within margin |
| Modal $ per job | 0.0067 | 0.0099 | 0.0087 | ok, raised by the typecheck timing runs |
| Failed jobs $ | 0.13 | 0.03 | 0.09 | ok |
| Failed share of Modal $ | 8.8% | 2.1% | 8.8% | ok |
| CPU used of requested | 93% | 96% | 91% | ok |
| Jobs over memory request | 8.8% | 11.1% | 17.3% | ok |
| Mean job wall seconds | 68 | 88 | 80 | ok |
| Tokens per verified result | 280,285 | 232,770 | 95,104 | regressed, six hours |
| Full-suite runs | 0 | 0 | 0 | at target |

**The compact results builder is not adopted.** It missed both token limits, though the output limit was set too low.

| Median | Builder, pools 565 to 568 | Before it, pools 562 to 564 | Limit |
| --- | ---: | ---: | ---: |
| Input per paper | 6.48M | 4.91M | 5.03M |
| Output per result | 1,310 | 1,745 | 800 |
| Input per result | 209K | 209K | none set |
| Results per paper | 29 | 24 | none set |

**No single thing fills a Neon pool's context.** In pools 563 to 568 the model's own output accounts for a median 32% of
input, because it is sent again with every later request. File reads, paper digests and searches account for about 10%
each. A typical pool makes 90 requests at about 270K tokens each. The split into two turns and the results builder have
both missed their limits, so no third prompt change is proposed. Codex pools used 46K to 103K per result in Wave 80, and
the Codex quota resets on Monday 21 December at 9 PM PT.

**The faster typecheck is not yet proven at the gate.** Declared JSON types took 100 to 132 seconds against about 206,
missed the 80 second target and were not landed. A larger Node young generation took 108 and 107 seconds against 197 and
173 in one sandbox. The runner now sets it for typecheck jobs only. Its first three gate runs took 132, 173 and 186
seconds, against a median of 215 for the 87 before them. Ten more runs will settle the saving. The native TypeScript
preview took 14 to 38 seconds and caught the same seven seeded errors, but it is a development build and a new dependency,
so it waits for the owner (`fb-31e9b10077b2327be28c76ae`).

Edition 32 is live with audited pools 556 to 562. Pools 563 to 568 have assign, run and merge events on `main`, all six
passed their first gate batch, and their audit is running. No pools are running, and pool 569 waits until after midnight
PT. Estimated Modal spend for 19 December is $6.24 by 5 AM PT, against an $8 hold. The live Explorer build `0296df2cd` is
an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the PR 571 branch are all at
`747099eec`.

## Delta, 19 December 6:05 AM PT

The last full hour is 5 AM to 6 AM PT. It was quiet, with 13 jobs for $0.14 and no pools running. Three curves have now
risen two hours in a row. The job mix explains them, not slower jobs.

| Curve | 4 AM PT | 5 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.43 | 0.14 | 0.98 | ok |
| Modal $ per job | 0.0099 | 0.0111 | 0.0088 | regressed, second rise |
| Failed jobs $ | 0.03 | 0.01 | 0.08 | ok |
| Failed share of Modal $ | 2.1% | 3.8% | 8.6% | ok |
| CPU used of requested | 96% | 98% | 92% | ok |
| Jobs over memory request | 11.1% | 23.1% | 17.2% | regressed, second rise, 3 of 13 jobs |
| Mean job wall seconds | 88 | 103 | 82 | regressed, second rise |
| Tokens per verified result | 232,770 | none | 96,293 | no ledger run in the hour |
| Full-suite runs | 0 | 0 | 0 | at target |

Three of the 13 jobs were typechecks, which made up 54% of the hour's cost against 30% over the previous 24 hours. Their
median was 198 seconds against 203. The reasoning gate took 146 seconds against a median of 145. The other long job was
one audit proof run of 215 seconds. Judge these three curves again when pools restart after midnight PT.

**The typecheck is still the biggest opportunity.** It is $2.64 of the $6.38 estimated for 19 December, or 41%. The
runner's larger Node young generation has now had six full runs, with a median of 189 seconds against 213 for the 107
before it, and $0.0248 against $0.0274 each. That is about 10%, well short of the 42% seen in one sandbox. Four more runs
will settle it. The native TypeScript preview took 14 to 38 seconds and waits for the owner (`fb-31e9b10077b2327be28c76ae`).

**The audit of pools 563 to 568 is on `main`.** It checked 682 results in 24 papers and found no P1 error, no arm swap and
no wrong estimate, interval, count or P value. In 11 papers a note said that a figure, table or supplement could not be
read when it could. The pool pre-check now lists such notes as advice (`06b53d733`). Pool 569 will be the first to use it,
and the next audit will count them again (`fb-af9a75a8d0c52f6c63c6f13e`).

Edition 33 is live with those pools. All five AI search questions came back from the model with no fallback. The live
Explorer build `0296df2cd` is an ancestor of `main`, and no Explorer file has changed since. `main`, `fork/main` and the
PR 571 branch are all at `06b53d733`.

## Delta, 19 December 9:00 AM PT

The last full hour is 8 AM to 9 AM PT, following two idle hours (6 AM and 7 AM PT). Six of eight measured curves are ok
against the active-hour median for the previous 24 hours; the three job-mix rises from the 5 AM PT hour all dropped back
into range. Failed jobs and failed share regressed for one hour (not two in a row).

| Curve | 5 AM PT | 8 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.14 | 0.45 | 0.98 | ok |
| Modal $ per job | 0.0111 | 0.0053 | 0.0088 | ok |
| Failed jobs $ | 0.01 | 0.14 | 0.08 | regressed, first hour |
| Failed share of Modal $ | 3.8% | 31.3% | 8.6% | regressed, first hour |
| CPU used of requested | 98% | 107% | 92% | ok |
| Jobs over memory request | 23.1% | 12.9% | 17.8% | ok |
| Mean job wall seconds | 103 | 58 | 82 | ok |
| Tokens per verified result | none | none | 96,293 | no ledger run in the hour |
| Full-suite runs | 0 | 0 | 0 | at target |

**One ad-hoc ingestion branch explains 87% of the failed dollars.** The branch `t3/ingest-pembro-vaccine-20261219`
(landed as `b2f0a0ed9`) accounted for $0.12 of the $0.14 in failed jobs across four verification rounds, including one
$0.066 gate failure. Pools 569, 570 and 571 (the first pools on the new Obsidian priority queue and the `06b53d733`
unreadable-figure advisory pre-check) accounted for $0.015 in expected step-1 pre-checks and are now in step-2 gates.

**Typecheck semi-space measurement is complete.** Across 10 full ok runs since 4:47 AM PT, the runner's larger Node
young generation cut median wall time from 212.8 to 185.0 seconds (-13.1%) and cost from $0.0274 to $0.0242 (-11.7%).
It is kept in `onco_modal.py`. Typecheck remains the largest Modal opportunity (~40% of 19 December spend);
`@typescript/native-preview` (14 to 38 seconds) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

Estimated Modal spend for 19 December is $6.77 against the $8 hold and $10 cap, with pools 569 to 571 finishing gates.
The live Explorer build `0296df2cd` is an ancestor of `main` with no Explorer change since; Edition 33 and five-question
AI search (0/5 fallback) were verified at 8:59 AM PT. `main`, `fork/main` and the PR 571 branch are all at `b2f0a0ed9`.

## Delta, 19 December 10:00 AM PT

The last full hour is 9 AM to 10 AM PT (28 jobs, $0.21). Seven of eight measured curves are ok against the active-hour
median for the previous 24 hours; the 8 AM PT failed-job spike ($0.15, 30.2%) dropped back to $0.0054 (2.6%). Only jobs
over memory request regressed for one hour (not two in a row).

| Curve | 8 AM PT | 9 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.50 | 0.21 | 0.98 | ok |
| Modal $ per job | 0.0054 | 0.0073 | 0.0086 | ok |
| Failed jobs $ | 0.15 | 0.01 | 0.10 | ok |
| Failed share of Modal $ | 30.2% | 2.6% | 9.4% | ok |
| CPU used of requested | 107% | 110% | 93% | ok |
| Jobs over memory request | 14.0% | 28.6% | 17.8% | regressed, first hour (8 of 28) |
| Mean job wall seconds | 59 | 79 | 79 | ok |
| Tokens per verified result | none | none | 95,104 | no ledger run in the hour |
| Full-suite runs | 0 | 0 | 0 | at target |

**Memory over request is a small-sample job mix.** All eight over-request jobs were typechecks (4 jobs at 10.9 to 11.2 GB
on 10.2 to 10.75 GiB requests, all finishing in 122 to 147 s on cache hits) and gates/vitest runs (4 jobs at 6.1 to
7.3 GB on 4 GiB requests). The sole failed job was one pool 569 `evals` check ($0.0054); pool 569's second gate batch and
pool 571's gates passed, with no ledger merge yet.

**Typecheck remains the largest Modal opportunity.** Through 10:00 AM PT on 19 December, 104 typecheck jobs account for
$2.86 of the $7.08 estimated PT-day spend (40.4%), against the $8 hold and $10 cap. `@typescript/native-preview` (14 to
38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Branch and live-build drift.** `main` and `fork/main` are equal at `795cab28f`, while PR 571
(`fork/t3/structured-reasoning-graph-study`) lags by 8 commits at `291fcea0d`. Live `onco.jlast.io/build-id.txt` serves
HTTP 200 at `04e295e90` (ancestor of `main`), one commit behind `795cab28f` which modified
`packages/convex-explorer/src/evalData.ts`. Coordinator was asked to fast-forward PR 571 and redeploy Explorer.

## Delta, 19 December 5:00 PM PT

After six consecutive idle hours (10 AM to 3 PM PT, $0 Modal), the 4 PM to 5 PM PT hour ran 7 Modal jobs ($0.09, 0
failed) and recorded ledger merges for Neon pools 569, 570 and 571 (151 results added). Five of nine curves are ok;
four regressed for a first hour (none for two consecutive runs).

| Curve | 3 PM PT | 4 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.00 | 0.09 | 0.91 | ok |
| Modal $ per job | — | 0.0131 | 0.0072 | regressed, first hour (job mix) |
| Failed jobs $ | 0.00 | 0.00 | 0.07 | ok |
| Failed share of Modal $ | — | 0.0% | 8.6% | ok |
| CPU used of requested | — | 96.3% | 92.9% | ok |
| Jobs over memory request | — | 28.6% | 15.5% | regressed, first hour (2 of 7) |
| Mean job wall seconds | — | 107.4 | 72.9 | regressed, first hour (job mix) |
| Tokens per verified result | — | 244,249 | 141,467 | regressed, first hour (Neon 569-571) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Job mix and Neon routing explain all four first-hour regressions.** Four of the seven Modal jobs were typechecks
(118 to 205 s, $0.0156 to $0.0265) and three were validates (22 to 41 s, $0.0011 to $0.0022), with zero failures. Both
over-memory jobs were pool typechecks (11.0 to 11.2 GB peak RSS on a 10.75 GiB request). Pools 569, 570 and 571 ran on
`gemini-4-neon` (244,249 tokens per verified result) while Codex remains on weekly quota hold until Monday 21 December
9:00 PM PT. Estimated PT-day Modal spend is $7.17 against the $8 hold and $10 cap.

**Biggest opportunities.** Routing pools back to Codex after the 21 December reset saves ~38.0M uncached tokens/week
(41.7% of uncached tokens). On Modal, typecheck remains the largest single spend (~40% of 19 December dollars);
`@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Live probe (5:00 PM PT) and branch drift.** `onco.jlast.io` (`/` and `/ops`) returned HTTP 200; `/build-id.txt`
returned `576d00ad6` (HTTP 200). Hosted Convex `overview`, `searchClaims` and `searchEntities` succeeded, and all five
fixed `aiSearch` questions parsed via `google/gemini-2.5-flash` (0/5 fallbacks, 1.95 to 4.07 s). `fork/main`
(`576d00ad6`, standalone evaluation reader) is 1 commit ahead of local `main` and PR 571 (`1586f8885`, 0/0); coordinator
asked to fast-forward local `main`, PR 571 and this review delta.

## Delta, 19 December 6:00 PM PT

The 5 PM to 6 PM PT hour ran 48 Modal jobs ($0.59, 0 failed) and landed Codex (`gpt-6.3-astra/medium`) pools 572 to 583
plus Wave 90p and Wave 90q audits (`53e8f830f`). Six of nine curves are ok; three regressed for a second consecutive
hour (`Jobs over memory request`, `Mean job wall seconds`, and `Modal $ per job`).

| Curve | 4 PM PT | 5 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.09 | 0.59 | 0.88 | ok |
| Modal $ per job | 0.0131 | 0.0123 | 0.0072 | regressed, 2nd hour (job mix) |
| Failed jobs $ | 0.00 | 0.00 | 0.07 | ok |
| Failed share of Modal $ | 0.0% | 0.0% | 8.3% | ok |
| CPU used of requested | 96.3% | 79.0% | 92.9% | ok |
| Jobs over memory request | 28.6% | 31.3% | 15.5% | regressed, 2nd hour (15 of 48) |
| Mean job wall seconds | 107.4 | 99.6 | 72.9 | regressed, 2nd hour (job mix) |
| Tokens per verified result | 190,905 | 155,008 | 190,328 | ok (Astra pools 572-583) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Typecheck job mix drives all three second-hour regressions.** Twenty of the 48 jobs were `typecheck` (mean 162.0 s,
$0.43 of $0.59 = 72.2% of hour spend), and all 15 over-memory jobs were `typecheck` peaking at 11.0 to 11.2 GB against
the 10.75 GiB request (0 OOMs). Switching back to Astra Medium brought `Tokens per verified result` down from 190,905
(revised 4 PM PT) to 155,008 and cut first-gate retries to 0 of 12 pools (`modalRuns=1` on pools 572 to 583, verifying
`b12787e1d`, was 2 of 7 on pools 556 to 562). Estimated PT-day Modal spend is $7.77 against the $8 hold and $10 cap; IQM
is holding Pool 588+ until after midnight PT.

**Biggest opportunities and status.** Routing pools to Codex saves ~38.0M uncached tokens/week (41.7% of uncached
tokens); on Modal, `typecheck` remains the largest spend (`@typescript/native-preview`, 14 to 38 s, awaits owner under
`fb-31e9b10077b2327be28c76ae`). `main`, `fork/main` and PR 571 are equal at `53e8f830f` (0/0), with no
`packages/convex-explorer/` changes since live build `576d00ad6`. Next 2-hour live probe is due at 7:00 PM PT.

## Delta, 19 December 7:00 PM PT

The 6 PM to 7 PM PT hour ran 4 Modal jobs ($0.06, 0 failed) while Audit W90r (`0d6f89482`, pools 581 to 587, 0 P1)
landed on `main` (`4656bf205`). Five of nine curves are ok, one is insufficient (no new ledger merges in the hour), and
three regressed for a third consecutive hour (`Jobs over memory request`, `Mean job wall seconds`, and `Modal $ per job`).

| Curve | 5 PM PT | 6 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.59 | 0.06 | 0.75 | ok |
| Modal $ per job | 0.0123 | 0.0147 | 0.0072 | regressed, 3rd hour (job mix) |
| Failed jobs $ | 0.00 | 0.00 | 0.06 | ok |
| Failed share of Modal $ | 0.0% | 0.0% | 6.9% | ok |
| CPU used of requested | 79.0% | 96.7% | 92.9% | ok |
| Jobs over memory request | 31.3% | 50.0% | 15.5% | regressed, 3rd hour (2 of 4) |
| Mean job wall seconds | 99.6 | 116.3 | 72.9 | regressed, 3rd hour (job mix) |
| Tokens per verified result | 158,812 | — | 190,328 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Small-sample `typecheck` mix drives all three third-hour regressions.** Three of the 4 jobs were `typecheck` ($0.0573
of $0.0587 = 97.6% of hour spend; 125.6 to 183.5 s), and both over-memory jobs were `typecheck` peaking at 10.8 to
11.2 GB against the 10.75 GiB request (0 OOMs). Estimated PT-day Modal spend is $7.82 across 1,070 jobs (131 `typecheck`
jobs = $3.43, 43.9% of day spend), still below the $8 hold and $10 cap; IQM is idle until after midnight PT with all 19
pools (569 to 587; 67 papers, 800 results) audited (0 P1) and on `main`.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (43.9% of 19 December
dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Live probe (7:00 PM PT) and branch drift.** `onco.jlast.io` (`/` and `/ops`) returned HTTP 200; `/build-id.txt`
returned `e0b530cde` (HTTP 200, equal to `fork/main`). Hosted Convex `overview`, `searchClaims` (`pembrolizumab`) and
`searchEntities` (`breast`) succeeded, and all five fixed `aiSearch` questions parsed via `google/gemini-2.5-flash`
(0/5 fallbacks, 2.34 to 6.24 s; HPV no wrong endpoint). `fork/main` (`e0b530cde`, 4 eval-reader and ablation commits
`6759b57d1..e0b530cde`) is 4 commits ahead of local `main` and PR 571 (`4656bf205`, 0 behind); coordinator asked to
fast-forward local `main`, PR 571 and this review delta. Next 2-hour live probe is due at 9:00 PM PT.

## Delta, 19 December 8:00 PM PT

The 7 PM to 8 PM PT hour ran 6 Modal jobs ($0.12, 0 failed), all `typecheck` runs on the one-question benchmark and
eval-reader branches. Five of nine curves are ok, one is insufficient (no new ledger merges in the hour), and three
regressed for a fourth consecutive hour (`Jobs over memory request`, `Mean job wall seconds`, and `Modal $ per job`).

| Curve | 6 PM PT | 7 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.06 | 0.12 | 0.61 | ok |
| Modal $ per job | 0.0147 | 0.0197 | 0.0080 | regressed, 4th hour (job mix) |
| Failed jobs $ | 0.00 | 0.00 | 0.04 | ok |
| Failed share of Modal $ | 0.0% | 0.0% | 5.1% | ok |
| CPU used of requested | 96.7% | 96.5% | 93.7% | ok |
| Jobs over memory request | 50.0% | 100.0% | 15.5% | regressed, 4th hour (6 of 6) |
| Mean job wall seconds | 116.3 | 148.2 | 76.8 | regressed, 4th hour (job mix) |
| Tokens per verified result | — | — | 190,617 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Pure `typecheck` job mix drives all three fourth-hour regressions.** All 6 jobs were `typecheck` (121.5 to 197.9 s,
all exit 0, peaking at 11.0 to 11.2 GB against the 10.75 GiB request, 0 OOMs). Individual `typecheck` wall times remain
below the pre-semi-space 212.8 s median. Estimated PT-day Modal spend is $7.94 across 1,076 jobs (137 `typecheck` jobs
= $3.55, 44.7% of day spend), $0.06 below the $8 hold and $10 cap; IQM remains idle until after midnight PT.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (44.7% of 19 December
dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Branch drift and live status.** `fork/main` (`b654f3a13`, 13 one-question benchmark and Explorer review commits
`2ae861d8f..b654f3a13`) is 13 commits ahead of local `main` and PR 571 (`0fb0c7b02`, 0 behind). `onco.jlast.io/build-id.txt`
already returns `b654f3a13` (HTTP 200). Coordinator asked to fast-forward local `main` and PR 571 to `b654f3a13` and
land this review delta. Next 2-hour full live probe is due at 9:00 PM PT.

## Delta, 19 December 9:00 PM PT

The 8 PM to 9 PM PT hour ran 9 Modal jobs ($0.11, 4 failed = $0.06), all from `t3/audit-mm-bcma-choice` (`093890840`).
Three of nine curves are ok, one is insufficient (no new ledger merges in the hour), three regressed for a fifth
consecutive hour (`Jobs over memory request`, `Mean job wall seconds`, and `Modal $ per job`), and two regressed for a
first hour (`Failed jobs $` and `Failed share of Modal $`).

| Curve | 7 PM PT | 8 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.12 | 0.11 | 0.58 | ok |
| Modal $ per job | 0.0197 | 0.0121 | 0.0081 | regressed, 5th hour (job mix) |
| Failed jobs $ | 0.00 | 0.06 | 0.03 | regressed, 1st hour (dev retries) |
| Failed share of Modal $ | 0.0% | 53.5% | 4.2% | regressed, 1st hour (dev retries) |
| CPU used of requested | 96.5% | 143.5% | 95.1% | ok |
| Jobs over memory request | 100.0% | 33.3% | 16.2% | regressed, 5th hour (3 of 9) |
| Mean job wall seconds | 148.2 | 105.0 | 78.5 | regressed, 5th hour (job mix) |
| Tokens per verified result | — | — | 190,905 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Single-branch test retries and job mix explain all five regressions.** All 9 jobs ran on `t3/audit-mm-bcma-choice`:
four exited non-zero (`lint` $0.0165, two `mm` vitest runs $0.0190 and $0.0227 before passing on the third run, and
`explorer` $0.0002), and all three over-memory jobs were `mm` vitest runs peaking at 7.5 to 7.7 GB on a 4 GiB request
(0 OOMs). Estimated PT-day Modal spend is $8.05 across 1,085 jobs (138 `typecheck` jobs = $3.58, 44.5% of day spend),
crossing the $8 hold (under the $10 cap); no Modal-heavy work will be launched until midnight PT.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (44.5% of 19 December
dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Live probe (9:00 PM PT) and branch drift.** `onco.jlast.io` (`/` and `/ops`) returned HTTP 200; `/build-id.txt`
returned `b654f3a13` (HTTP 200, ancestor of `main` `765477415`, 0 Explorer changes on `main`). Hosted Convex `overview`,
`searchClaims` (`pembrolizumab`, 165 KB) and `searchEntities` (`breast`, 17 KB) succeeded, and all five fixed `aiSearch`
questions parsed via `google/gemini-2.5-flash` (0/5 fallbacks, 3.17 to 7.93 s; HPV no wrong endpoint; ctDNA ok).
`fork/main` (`093890840`, `t3/audit-mm-bcma-choice`, 13 files including `packages/convex-explorer/src/evalGraphLinks.ts`)
is 1 commit ahead of local `main` and PR 571 (`765477415`, 0 behind); coordinator asked to fast-forward local `main` and
PR 571, redeploy Explorer for `evalGraphLinks.ts`, and land this review delta. Next 2-hour live probe is due at 11:00 PM PT.

## Delta, 19 December 11:00 PM PT

After an idle 9 PM to 10 PM PT hour ($0, 0 jobs), the 10 PM to 11 PM PT hour ran 25 Modal jobs ($0.281, 1 failed = $0.017)
across Wave 90 pools 588–592, 594 and 595 plus the coordinator's combined `validate,typecheck` batch for pools 588–594.
Five of nine curves are ok, one is insufficient (no ledger merges landed on `main` in the hour), and three regressed for
a first hour (`Jobs over memory request`, `Modal $ per job`, and `Failed share of Modal $`).

| Curve | 9 PM PT | 10 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.00 | 0.28 | 0.57 | ok |
| Modal $ per job | — | 0.0113 | 0.0090 | regressed, 1st hour (job mix) |
| Failed jobs $ | 0.00 | 0.02 | 0.03 | ok |
| Failed share of Modal $ | — | 6.0% | 3.8% | regressed, 1st hour (1 of 25) |
| CPU used of requested | — | 78.0% | 96.3% | ok |
| Jobs over memory request | — | 24.0% | 14.0% | regressed, 1st hour (6 of 25) |
| Mean job wall seconds | — | 92.8 | 84.4 | ok |
| Tokens per verified result | — | — | 197,477 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Single `typecheck` failure and `typecheck` RSS/mix explain all three first-hour regressions.** One of 25 jobs exited
non-zero (`t3/pool-588` first `typecheck` exit 2, $0.0170; passed on retry), and all 6 over-memory jobs were `typecheck`
runs peaking at 10.8 to 11.3 GB against the 10.75 GiB request (0 OOMs). Estimated PT-day Modal spend is $8.33 across 1,110
jobs (147 `typecheck` jobs = $3.77, 45.3% of day spend), above the $8 hold and under the $10 cap; the loop launched no new
Modal-heavy threads.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (45.1% of 19 December
dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Live probe (11:00 PM PT) and branch drift.** `onco.jlast.io` (`/`, `/ops`, `/evidence`) returned HTTP 200; `/build-id.txt`
returned `a465799bb` (HTTP 200, equal to `fork/main`). Hosted Convex `overview`, `searchClaims` (`pembrolizumab`, 165 KB)
and `searchEntities` (`breast`, 17 KB) succeeded, and all five fixed `aiSearch` questions parsed via
`google/gemini-2.5-flash` (0/5 fallbacks, 1.96 to 5.08 s; HPV no wrong endpoint; ctDNA ok). `fork/main` (`a465799bb`,
standalone `/evidence` claims ledger and focused inspector reader, 11 files in `packages/convex-explorer/`) is 1 commit
ahead of local `main` and PR 571 (`bac026ce7`, 0 behind); coordinator is already integrating pools 588–594 on top of
`a465799bb` and was asked to include this review delta when landing. Next 2-hour live probe is due at 1:00 AM PT.

## Delta, 20 December 10:00 AM PT

After ten consecutive idle hours (Saturday 19 December 11:00 PM PT through Sunday 20 December 8:00 AM PT, $0, 0 jobs),
ingestion resumed in the 9:00 AM to 10:00 AM PT hour with 47 Modal jobs ($0.5203 est, 2 failed = $0.0436) across Wave 90
pools 596–609, audits W90s and W90t, and coordinator validation. Six of nine curves are ok, one is insufficient, and two
regressed for a first hour (`Failed jobs $` and `Failed share of Modal $`).

| Curve | 8 AM PT | 9 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.00 | 0.52 | 0.12 | ok |
| Modal $ per job | — | 0.0111 | 0.0123 | ok |
| Failed jobs $ | 0.00 | 0.04 | 0.00 | regressed, 1st hour (2 of 47) |
| Failed share of Modal $ | — | 8.4% | 0.0% | regressed, 1st hour (2 of 47) |
| CPU used of requested | — | 74.3% | 96.5% | ok |
| Jobs over memory request | — | 36.2% | 31.3% | ok (within 25% margin) |
| Mean job wall seconds | — | 86.0 | 105.0 | ok |
| Tokens per verified result | — | — | 190,905 | insufficient (missing verification) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Two `typecheck` exit-2 runs and missing ledger verification explain the hour.** Both failed jobs were `typecheck` exit 2
(`t3/pool-598` $0.0166, 124.1 s, fixed in `d7e052c17`; `t3/pool-606` $0.0270, 208.6 s). All over-memory jobs were
`typecheck` runs (10.7 to 11.2 GB vs 10.0 to 10.75 GiB request, 0 OOMs), while `typecheck` median wall dropped to 135.0 s
(61.6% of hour Modal dollars). Twelve of fourteen recent pools (588–591 and 594–601) were recorded in `ledger.jsonl`
without a `verification` block (pools 580–587 all had one), which caused `Tokens per verified result` to report
insufficient for 9:00 AM PT despite six merged pools (596–601); filed `fb-7403cdeda7875b9cf0b43340` and notified the
Ingestion Queue Manager. Across pools 595–601, Codex (`gpt-6.3-astra`, pools 595, 599, 601) used a median 2,258 uncached
tokens/result vs 11,966 on Antigravity (`gemini-4-neon`, pools 596–598, 600). Estimated Sunday 20 December PT spend is
$0.52 against the $8 hold and $10 cap.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (61.6% of 9:00 AM PT
dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Branch drift and live build.** `fork/main` (`32da1009e`, `packages/convex-explorer/src/evidence/style.css`) is 1 commit
ahead of local `main` and PR 571 (`0bd93379b`, 0 behind) and is already live at `onco.jlast.io/build-id.txt` (HTTP 200).
Coordinator asked to fast-forward local `main` and PR 571 to `32da1009e` and land this review delta. Next 2-hour live
probe is due at 11:12 AM PT.

## Delta, 20 December 11:35 AM PT

The 10:00 AM to 11:00 AM PT hour ran 44 Modal jobs ($0.5100 est, **0 failed**) across Wave 90 pools 610–622 and
coordinator validation. All eight evaluated curves are **ok** (0/9 regressed, 0 rising for two runs in a row), and
`Tokens per verified result` returned to 167,965 (3 active hours, below the 4-hour median threshold) after all 12 newly
merged pools (610–618, 620–622) landed with strict verification blocks (666 checked results, 824/824 spans matched).

| Curve | 9 AM PT | 10 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.52 | 0.51 | 0.12 | ok |
| Modal $ per job | 0.0111 | 0.0116 | 0.0123 | ok |
| Failed jobs $ | 0.04 | 0.00 | 0.00 | ok (0 of 44) |
| Failed share of Modal $ | 8.4% | 0.0% | 0.0% | ok |
| CPU used of requested | 74.3% | 74.9% | 96.3% | ok |
| Jobs over memory request | 36.2% | 34.1% | 33.3% | ok (within 25% margin) |
| Mean job wall seconds | 86.0 | 90.6 | 105.0 | ok |
| Tokens per verified result | — | 167,965 | 190,905 | insufficient (3 active hours) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Zero failures and 100% ledger verification.** The 9:00 AM PT failed-job spike (8.4%) cleared to 0.0%. Nineteen of 44
jobs exceeded 90% of requested memory (16 `typecheck` + 3 `validate`, 0 OOMs). `typecheck` accounted for 66.3% of the
hour's Modal spend ($0.3381 across 16 jobs, median wall 145.5 s). Across the 11 newly merged pools with token usage,
Codex (`gpt-6.3-astra`, n=4: pools 614, 617, 618, 622) used a median 1,917 uncached tokens/result (119,697 input/result,
393 output/result, 13.2 min/pool) versus Antigravity (`gemini-4-neon`, n=7: pools 610–612, 615–616, 620–621) at 6,946
uncached/result (203,211 input/result, 2,090 output/result, 21.0 min/pool). Estimated Sunday 20 December PT spend is
$1.03 across 91 jobs (`typecheck` $0.664 = 64.5%), well under the $8 hold and $10 cap.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (64.5% of Sunday 20
December dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Live probe (11:38 AM PT) and branches.** `onco.jlast.io` (`/`, `/ops`, `/build-id.txt`) returned HTTP 200;
`/build-id.txt` returned `e6441d617` (ancestor of `main` `fcf7814c3`, 0 `packages/convex-explorer/` changes since).
Hosted Convex `overview` (96.5 KB), `searchClaims` (`pembrolizumab`, 164.6 KB) and `searchEntities` (`breast`, 16.8 KB)
succeeded, and all five fixed `aiSearch` questions parsed via `google/gemini-2.5-flash` (0/5 fallbacks, 2.26 to 6.55 s;
HPV no wrong endpoint; ctDNA ok). Local `main`, `fork/main`, and PR 571 are aligned at `fcf7814c3` (0/0). Next 2-hour
live probe is due at 1:38 PM PT.







## Delta, 20 December 12:00 PM PT

The 11:00 AM to 12:00 PM PT hour ran 35 Modal jobs ($0.3266 est, 3 failed) across Wave 90 pools 624–629, Audit W90w,
and the local worker-guard branch. Two curves regressed (1st hour in a row: `Failed jobs $` at $0.0292 and `Failed share`
at 8.9% against 0.0% medians), while six were **ok** and `Tokens per verified result` had no pool merges landed on `main`
during the hour. `Mean job wall seconds` rose for two runs in a row (86.0 -> 90.6 -> 94.3 s) due to job mix (`typecheck`
n=8 med 150.9 s and `gates` n=5 med 167.7 s = 13/35 jobs), staying under the 102.3 s active-hour median.

| Curve | 10 AM PT | 11 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.51 | 0.33 | 0.20 | ok |
| Modal $ per job | 0.0116 | 0.0093 | 0.0122 | ok |
| Failed jobs $ | 0.00 | 0.03 | 0.00 | regressed (1st hr; 3 of 35) |
| Failed share of Modal $ | 0.0% | 8.9% | 0.0% | regressed (1st hr) |
| CPU used of requested | 74.9% | 100.0% | 87.7% | ok |
| Jobs over memory request | 34.1% | 37.1% | 33.7% | ok (within 25% margin) |
| Mean job wall seconds | 90.6 | 94.3 | 102.3 | ok (rising 2 runs; job mix) |
| Tokens per verified result | 167,965 | — | 179,435 | insufficient (no merges in hr) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Failures, memory, and Audit W90w.** All 6 pool gate runs (pools 624–629) exited 0; the 3 failed jobs were one-off
branch checks on `t3/audit-w90w` (`tests` $0.0143, `corpus` $0.0015) and `t3/oom-global-worker-guard` (`lint` $0.0134).
Thirteen of 35 jobs exceeded requested memory (7 `typecheck` at 11.0–11.2 GB vs 10.75 GiB, 5 `gates` at 6.1–6.6 GB vs
4 GiB, 1 `tests` at 7.0 GB vs 4 GiB; 0 OOMs). Audit W90w (pools 616–618, 620–622; 23 papers, 292 results, `b211cc75b`)
caught and fixed 1 P1 (PIVOT response cohort 783 -> 543) and 3 P2s, with 5/23 unreadable-source notes resolved from
original images (8-audit post-precheck cumulative 18/191 = 9.4% vs 11/24 = 45.8% baseline). Estimated Sunday 20 December
PT spend is $1.36 across 126 jobs (`typecheck` 41 jobs = $0.83 = 61.2%), well under the $8 hold and $10 cap.

**Biggest opportunities.** Routing pools to Codex after the Monday 21 December 9:00 PM PT reset saves ~38.0M uncached
tokens/week (41.7% of uncached tokens). On Modal, `typecheck` remains the largest single spend (61.2% of Sunday 20
December dollars); `@typescript/native-preview` (14 to 38 s) still awaits the owner (`fb-31e9b10077b2327be28c76ae`).

**Branch drift and live probe.** `fork/main` (`adf18cf5c`, global macOS max-workers guard, 12 tooling/test files, 0
Explorer files) is 1 commit ahead of local `main` and PR 571 (`4c27a48c2`, 0 behind). Coordinator asked to fast-forward
local `main` and PR 571 to `adf18cf5c` and land this review delta. Next 2-hour live probe is due at 1:38 PM PT.

## Delta, 20 December 1:00 PM PT

The 12:00 PM to 1:00 PM PT hour ran 356 Modal jobs ($2.3879 est, 123 failed) across Wave 90 pools 630–644 and Audits
W90x/W90y. Two curves regressed for the **2nd hour in a row** (`Failed jobs $` at $0.9509 and `Failed share` at 39.8%
against 0.0% medians), while seven curves were **ok** (`Mean job wall seconds` dropped to 76.4 s, ending the 2-run
rising streak; `Tokens per verified result` fell to 84,271; `Jobs over memory request` fell to 23.9%).

| Curve | 11 AM PT | 12 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.33 | 2.39 | 0.28 | ok (`$ per job` down) |
| Modal $ per job | 0.0093 | 0.0067 | 0.0121 | ok |
| Failed jobs $ | 0.03 | 0.95 | 0.00 | regressed (2nd hr; 123 of 356) |
| Failed share of Modal $ | 8.9% | 39.8% | 0.0% | regressed (2nd hr) |
| CPU used of requested | 100.0% | 108.4% | 96.3% | ok |
| Jobs over memory request | 37.1% | 23.9% | 34.1% | ok |
| Mean job wall seconds | 94.3 | 76.4 | 99.6 | ok |
| Tokens per verified result | 204,585 | 84,271 | 190,905 | ok |
| Full-suite runs | 0 | 0 | 0 | at target |

**Root cause of failed-$ spike (dispatched to IQM).** Every failed `typecheck` (9/9, $0.1853) and every failed `gates`
job (34/34, $0.4795) in the 12:00 PM PT hour ran in parallel with `pre`/`validate` in the first Modal batch on pools
630–643 (0 failed in step 2). Seven of the 34 `gates` failures ($0.0850) were schema/validate errors already caught by
`validate` in the same batch, 17 ($0.2557) hit the `41611341/37641544` subgroup applicability bug fixed at 12:37 PM PT
(`804e20d3a`), and 10 ($0.1388) were other pool failures. Sent to the Ingestion Queue Manager to restore strict two-step
gate ordering for pools 650+ (target: 0 parallel `typecheck`/`gates` failures over pools 650–655, hourly failed share
under 10%). Also flagged pool 633's `run` event (`7d3786850`) missing its `usage` block (all 14 newly merged pools
619, 623–631, 633–636 have `assign`/`run`/`merge` and `verification` blocks in `ledger.jsonl`).

**Budget pace and biggest opportunities.** Estimated Sunday 20 December PT spend is $3.74 across 482 jobs (`typecheck`
81 jobs = $1.65 = 44.0%), under the $8 hold / $10 cap, though a sustained $2.39/hr pace would reach the $8 hold around
3:00 PM PT without the two-step fix. Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the
largest token opportunity (~38.0M uncached tokens/week, 41.7% share); `@typescript/native-preview` (14 to 38 s) remains
the largest Modal opportunity (`fb-31e9b10077b2327be28c76ae`, awaiting owner).

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are aligned at `804e20d3a` (0/0). `onco.jlast.io/build-id.txt`
returned HTTP 200 at `cecf674e8` (ancestor of `804e20d3a` with 0 `packages/convex-explorer/` changes since). Next full
2-hour live probe is due at 1:38 PM PT.

## Delta, 20 December 2:00 PM PT

The 1:00 PM to 2:00 PM PT hour ran 246 Modal jobs ($1.5714 est, 56 failed) across Wave 90 pools 646–658 and Audit W90y.
Two curves remained regressed for the **3rd hour in a row** (`Failed jobs $` at $0.4632 and `Failed share` at 29.5%,
both down from 12:00 PM PT's $1.0105 / 39.9%), while six curves were **ok** (`Jobs over memory request` fell to 13.8%,
`Mean job wall seconds` fell to 77.8 s, `Modal $ per job` fell to $0.0064) and `Tokens per verified result` was
insufficient (no ledger `run` timestamps in the 1:00 PM PT hour; pools 632 and 637–641 recorded between 12:32 and
12:57 PM PT and landed at `c667a362d`).

| Curve | 12 PM PT | 1 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 2.54 | 1.57 | 0.30 | ok (`$ per job` down) |
| Modal $ per job | 0.0069 | 0.0064 | 0.0119 | ok |
| Failed jobs $ | 1.01 | 0.46 | 0.01 | regressed (3rd hr, falling; 56 of 246) |
| Failed share of Modal $ | 39.9% | 29.5% | 3.0% | regressed (3rd hr, falling) |
| CPU used of requested | 105.5% | 91.9% | 96.4% | ok |
| Jobs over memory request | 24.1% | 13.8% | 33.7% | ok |
| Mean job wall seconds | 78.7 | 77.8 | 97.0 | ok |
| Tokens per verified result | 95,849 | — | 175,692 | insufficient (0 runs in hr) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Two-step gate fix verified (closed `fb-76a32dca`).** All seven pools launched under the restored two-step gate order
(pools 650–656) ran Step 1 to exit 0 first and passed Step 2 (`typecheck` + `gates`) on the first try with **0 wasted
Step 2 jobs** (down from 9 failed `typecheck` + 34 failed `gates` = $0.6648 in 12:00 PM PT). The only failed Step 2
jobs in 1:00 PM PT were three pre-fix pools (`pool-646`, `pool-647`, `pool-648`: $0.0498 total). Of the $0.4632 failed
spend, **61.7% ($0.2860)** came from a single one-off mistake: `pool-651` accidentally ran unscoped full-corpus
`eval.ts` twice (23 min exit 1, then 40 min timeout exit 137) before running the 67 s scoped pool eval. Excluding
`pool-651`'s unscoped eval runs, failed spend was $0.1772 (14.4%, mostly $0.002–$0.004 Step 1 checks).

**Ledger, budget pace, and biggest opportunities.** All six newly merged pools (`632`, `637–641` at `c667a362d`) carry
full `assign`/`run`/`merge`, `usage`, and strict `verification` blocks (367 checked results, 469/469 spans matched).
Estimated Sunday 20 December PT spend is **$5.47** across 742 jobs (`typecheck` 99 jobs = $2.01 = 36.7%), under the $8
hold / $10 cap (~$2.53 headroom to hold). Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains
the largest token opportunity (~38.0M uncached tokens/week, 41.7% share); `@typescript/native-preview` (14 to 38 s)
remains the largest Modal opportunity (`fb-31e9b10077b2327be28c76ae`, awaiting owner).

**Branches and 2-hour live probe.** Local `main`, `fork/main`, and PR 571 are aligned at `c667a362d` (0/0). Full 2-hour
live probe green at 2:01 PM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at `cecf674e8` (ancestor of
`c667a362d`, 0 `packages/convex-explorer/` changes since); hosted Convex `overview` (94.3 KB), `searchClaims`
(`pembrolizumab`, 160.9 KB), and `searchEntities` (`breast`, 16.5 KB) all 200; five fixed `aiSearch` questions 5/5
`ai-gateway` (`google/gemini-2.5-flash`, 2.16–5.89 s, 0/5 fallbacks; HPV no wrong endpoint; ctDNA ok). Next 2-hour live
probe is due at 4:00 PM PT.


## Delta, 20 December 3:00 PM PT

The 2:00 PM to 3:00 PM PT hour ran 339 Modal jobs ($1.9953 est, 67 failed) across Wave 90 pools 651–675 and Audits
W90z–W90ac. Seven of nine curves were **ok** (`Modal $ per job` hit a new low of $0.0059, `Mean job wall seconds` fell
to 70.2 s, `Tokens per verified result` was 102,061 against a 160,478 median, `Jobs over memory request` was 16.6%
against 33.3% with 0 OOMs). `Failed jobs $` ($0.2590 vs $0.0170 median) and `Failed share` (13.0% vs 6.0% median)
remained regressed for a **4th hour in a row** but continued falling steeply ($1.0105 / 39.9% at 12:00 PM PT →
$0.4632 / 28.5% at 1:00 PM PT → $0.2590 / 13.0% at 2:00 PM PT).

| Curve | 1 PM PT | 2 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.62 | 2.00 | 0.33 | ok (`$ per job` down) |
| Modal $ per job | 0.0065 | 0.0059 | 0.0116 | ok |
| Failed jobs $ | 0.46 | 0.26 | 0.02 | regressed (4th hr, falling; 67 of 339) |
| Failed share of Modal $ | 28.5% | 13.0% | 6.0% | regressed (4th hr, falling) |
| CPU used of requested | 92.9% | 105.9% | 96.3% | ok |
| Jobs over memory request | 13.7% | 16.6% | 33.3% | ok |
| Mean job wall seconds | 80.0 | 70.2 | 94.3 | ok |
| Tokens per verified result | 95,394 | 102,061 | 160,478 | ok |
| Full-suite runs | 0 | 0 | 0 | at target |

**Failure breakdown (Step 2 stays clean).** Of the 67 failed jobs ($0.2590), 63 ($0.1949 = 75.3%) were cheap
$0.002–$0.007 Step 1 pre-check, scoped `eval`, and review iterations catching issues before Step 2. Only 1 pool
`typecheck` failed (`pool-659`, $0.0223), and **0 pool `gates` jobs failed** (the 3 failed `gates` jobs totaling
$0.0418 were on `audit-w90ac`, `audit-w90z`, and `structured-reasoning-graph-study`). All 56 over-memory jobs were
`typecheck` (28) and `gates` (28) with 0 OOMs.

**Ledger, audits, and budget pace.** Eleven pools (`651`, `656–665`, 791 results) and two audits (`W90z`, `W90aa`)
landed on `main` (`1e561a3c5`); all 11/11 pools carry `assign`/`run`/`merge`, `usage`, and strict `verification`
blocks in `docs/ingestion/ledger.jsonl`. Estimated Sunday 20 December PT spend is **$7.51** across 1,083 jobs
(`typecheck` 127 jobs = $2.64 = 35.1%), $0.49 under the $8 hold / $10 cap; the Ingestion Queue Manager proactively held
Pool 676+ at 2:51 PM PT so in-flight pools (`673–675`) and audits finish cleanly under the hold. Routing pools to Codex
after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~38.0M uncached tokens/week, 41.7%
share); `@typescript/native-preview` (14 to 38 s) remains the largest Modal opportunity (`fb-31e9b10077b2327be28c76ae`,
awaiting owner).

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are aligned at `1e561a3c5` (0/0). Live build
`cecf674e8` has 0 `packages/convex-explorer/` changes since; next 2-hour live probe is due at 4:00 PM PT.


## Delta, 20 December 4:00 PM PT

The 3:00 PM to 4:00 PM PT hour ran 200 Modal jobs ($1.4024 est, 44 failed) as the Ingestion Queue Manager drained the
final pre-Schema-v3 batch (Pools 676–681, Audits W90ad–W90af) and Schema v3 dev branches ran checks. Seven of nine
curves were **ok**. `Failed jobs $` ($0.2426 vs $0.0231 median) and `Failed share` (17.3% vs 7.2% median) remained
regressed for a **5th hour in a row**, with share ticking up from 13.0% as volume tapered. Two curves rose for **2 runs
in a row** while remaining well under their 24-hour medians: `Jobs over memory request` (13.7% → 16.6% → 26.9% vs 32.3%
median, 54/200 jobs: 31 `typecheck`, 17 `gates`, 3 `parity`, 2 `migration`, 1 `corpus`, 0 OOMs) and
`Tokens per verified result` (95,394 → 103,763 → 115,989 vs 159,645 median).

| Curve | 2 PM PT | 3 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 2.00 | 1.40 | 0.42 | ok (`$ per job` under median) |
| Modal $ per job | 0.0059 | 0.0070 | 0.0114 | ok |
| Failed jobs $ | 0.26 | 0.24 | 0.02 | regressed (5th hr; 44 of 200) |
| Failed share of Modal $ | 13.0% | 17.3% | 7.2% | regressed (5th hr; up from 13.0%) |
| CPU used of requested | 105.9% | 106.6% | 96.4% | ok |
| Jobs over memory request | 16.6% | 26.9% | 32.3% | ok (rising 2 runs; 0 OOMs) |
| Mean job wall seconds | 70.2 | 73.5 | 93.6 | ok |
| Tokens per verified result | 103,763 | 115,989 | 159,645 | ok (rising 2 runs) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Failure breakdown.** Of the 44 failed jobs ($0.2426), $0.0677 (27.9%) came from 4 Schema v3 dev-branch failures
(`t3/schema-v3-canonical-endpoints-taxonomies` lint + typecheck, `t3/schema-v3-protocol-spec` parity ×2), $0.0459
(18.9%) from 2 pool `typecheck` failures (`pool-680`, `pool-679`), $0.0336 (13.8%) from 2 audit `gates` failures
(`audit-w90af`, `audit-w90ad`), and $0.0954 (39.3%) from 36 cheap Step 1 / pre-check / audit checks ($0.0007–$0.0066
each). Pool `gates` stayed at **0 failures**.

**Ledger, audits, and budget pace.** Sixteen pools (`666–681`) and three audits (`W90ad`, `W90ae`, `W90af`) landed on
`main` (`9f7e4a857`); all 16/16 pools carry `assign`/`run`/`merge` and strict `verification` blocks in
`docs/ingestion/ledger.jsonl` (15/16 carry `usage`; `pool 672` lacks `usage`). Estimated Sunday 20 December PT spend is
**$8.91** across 1,283 jobs (`typecheck` 158 jobs = $3.28 = 36.8%), above the $8 hold and under the $10 cap; IQM has
paused ingestion for Schema v3 (0 jobs in the 4:00 PM PT partial hour), and the loop launches no Modal-heavy work until
midnight PT. Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity
(~38.0M uncached tokens/week, 41.7% share); `@typescript/native-preview` (14 to 38 s) remains the largest Modal
opportunity (`fb-31e9b10077b2327be28c76ae`, awaiting owner).

**Branches and 2-hour live probe.** Local `main`, `fork/main`, and PR 571 are aligned at `9f7e4a857` (0/0). Full 2-hour
live probe green at 4:00 PM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at `57524ea82` (unified OnCo URLs
& SSR root shell; ancestor of `9f7e4a857`, 0 `packages/convex-explorer/` changes since); hosted Convex `overview`
(96.5 KB), `searchClaims` (`pembrolizumab`, 164.8 KB), and `searchEntities` (`breast`, 16.9 KB) all 200; five fixed
`aiSearch` questions 5/5 `ai-gateway` (`google/gemini-2.5-flash`, 2.47–5.73 s, 0/5 fallbacks; HPV no wrong endpoint;
ctDNA ok). Next 2-hour live probe is due at 6:00 PM PT.


## Delta, 20 December 5:00 PM PT

The 4:00 PM to 5:00 PM PT hour was quiet (7 Modal jobs across 2 dev runs, $0.0768 est, 1 failed) while ingestion stayed
paused for Schema v3. Six of nine curves were **ok** (`Failed jobs $` cleared its 5-hour regression at $0.0117 vs
$0.0292 median), `Tokens per verified result` was **insufficient** (no ledger merges in the hour), and two curves
regressed on the small sample: `Failed share of Modal $` (15.2% vs 8.4% median, **6th hour**, falling from 17.3%) and
`Jobs over memory request` (42.9% vs 31.3% median, **1st regressed hour**, rising **3 runs in a row** from 13.7% →
16.6% → 26.9% → 42.9%, 0 OOMs). `Modal $ per job` ($0.0059 → $0.0070 → $0.0110) and `Mean job wall seconds` (70.2 →
73.5 → 91.7 s) also rose **2 runs in a row** on the 2-of-7 `typecheck` job mix while remaining under their 24-hour
medians.

| Curve | 3 PM PT | 4 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.40 | 0.08 | 0.51 | ok |
| Modal $ per job | 0.0070 | 0.0110 | 0.0113 | ok (rising 2 runs; job mix) |
| Failed jobs $ | 0.24 | 0.01 | 0.03 | ok (cleared 5-hr regression; 1 of 7) |
| Failed share of Modal $ | 17.3% | 15.2% | 8.4% | regressed (6th hr, falling; 1 of 7) |
| CPU used of requested | 106.6% | 112.3% | 96.5% | ok |
| Jobs over memory request | 26.9% | 42.9% | 31.3% | regressed (1st hr; rising 3 runs; 0 OOMs) |
| Mean job wall seconds | 73.5 | 91.7 | 92.8 | ok (rising 2 runs; job mix) |
| Tokens per verified result | 115,989 | — | 158,812 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Job breakdown.** `t3/integrate-schema-v3-wave-1` ran 4 green jobs ($0.0478: `typecheck` 211.9 s / 11.2 GB vs 10.75 GiB,
`vitest` 157.0 s / 8.0 GB vs 4 GiB, `eslint` 7.0 s, `gitleaks` 1.3 s). `t3/fix-checkmate-227-envelope-test` ran 3 jobs
($0.0290: `typecheck` 128.7 s / 11.0 GB vs 10.75 GiB exit 0, `lint` 131.6 s / $0.0117 exit 1 same-base known failure,
`eslint` 4.7 s exit 0). All 3 over-memory jobs were `typecheck` (2) and `vitest` (1) with 0 OOMs.

**Ledger, budget pace, and opportunities.** Zero new ledger events landed on `main` or `fork/main`. Estimated Sunday 20
December PT spend is **$8.99** across 1,290 jobs (`typecheck` 160 jobs = $3.32 = 36.9%), above the $8 hold and $1.01
under the $10 cap; the loop launches no Modal-heavy work until midnight PT. Routing pools to Codex after the Monday 21
December 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share);
`@typescript/native-preview` (14 to 38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) and stopping failed jobs
($23.24/week upper bound, 21.6% share) remain the largest Modal opportunities.

**Branches and live build.** `fork/main` (`fa0bde4cb`) is **11 commits ahead** of local `main` and PR 571 (`b281410c2`,
0 behind): Explorer Admin/Ops split, Atlas V2 `/graph` + column scrolling, evals reports UI, editorial `/ops`/`/admin`/
`/ingest`, ablation tools, and Schema v3 Wave 1 (`4a98130ab..fa0bde4cb`). `onco.jlast.io/build-id.txt` already serves
HTTP 200 at `fa0bde4cb`. Coordinator asked to fast-forward local `main` and PR 571 to `fork/main` and land this review
delta. Next 2-hour live probe is due at 6:00 PM PT.


## Delta, 20 December 6:00 PM PT

All **8 of 9** active curves were **ok** in the 5:00 PM to 6:00 PM PT hour (83 Modal jobs across 10 branches, $0.5121
est, 3 failed), with `Tokens per verified result` **insufficient** (0 ledger merges in the hour) and **0 regressions**.
Every multi-run rise and regression from 4:00 PM PT cleared: `Failed share of Modal $` dropped from 15.2% to **1.02%**
(ending its 6-hour regression), `Jobs over memory request` dropped from 42.9% to **21.7%** (ending its 3-run rise; 0
OOMs), `Modal $ per job` fell from $0.0110 to **$0.0062** (ending its 2-run rise), and `Mean job wall seconds` fell from
91.7 s to **68.6 s** (ending its 2-run rise).

| Curve | 4 PM PT | 5 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.08 | 0.51 | 0.51 | ok |
| Modal $ per job | 0.0110 | 0.0062 | 0.0111 | ok (cleared 2-run rise) |
| Failed jobs $ | 0.01 | 0.005 | 0.03 | ok (3 cheap Step 1 checks) |
| Failed share of Modal $ | 15.2% | 1.0% | 8.9% | ok (cleared 6-hr regression) |
| CPU used of requested | 112.3% | 109.8% | 96.7% | ok |
| Jobs over memory request | 42.9% | 21.7% | 33.3% | ok (cleared 3-run rise; 0 OOMs) |
| Mean job wall seconds | 91.7 | 68.6 | 91.7 | ok (cleared 2-run rise) |
| Tokens per verified result | — | — | 137,401 | insufficient (no merges) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Job breakdown.** Pools `682–690` accounted for 77 of 83 jobs alongside `t3/wire-protocol-spec-eval-corpus`
(3 green jobs, $0.0483) and `t3/paper-results-v3-taxonomy-reader` (3 green jobs, $0.0458). All 3 failed jobs were cheap
Step 1 review checks (`t3/pool-687` `reviews` $0.0016, `t3/pool-688` `open-reviews` x2 $0.0036; 0 Step 2 failures). Over-
memory jobs were `typecheck`, `gates`, `tests`, and `targeted` with 0 OOMs.

**Ledger, budget pace, and opportunities.** Zero new ledger events landed on `main` or `fork/main`. Estimated Sunday 20
December PT spend is **$9.50** across 1,373 jobs (`typecheck` 169 jobs = $3.50 = 36.9%), $1.50 over the $8 hold and
$0.50 under the $10 cap; the loop launches no Modal-heavy work until midnight PT. Routing pools to Codex after the
Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share);
`@typescript/native-preview` (14 to 38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) and stopping failed jobs
($23.24/week upper bound, 19.4% share) remain the largest Modal opportunities.

**Branches and 2-hour live probe.** `fork/main` (`e539f6e63`) is **14 commits ahead, 0 behind** local `main` and PR 571
(`a6f05f31b`): `967f2dcdf..e539f6e63` (decision report & right-panel UI, resizable eval trace dock, additive Convex site
tables & sync CLIs, DOI-only article backfill, CheckMate-227 cohort check; product 2, data 6, neither 46). Full 2-hour
live probe green at 6:00 PM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at `1582a522b` (ancestor of
`fork/main` with 0 `packages/convex-explorer/` changes since); hosted Convex `overview` (97.9 KB), `searchClaims`
(`pembrolizumab`, 164.6 KB), and `searchEntities` (`breast`, 17.0 KB) all 200; five fixed `aiSearch` questions 5/5
`ai-gateway` (`google/gemini-2.5-flash`, 2.25–4.84 s, 0/5 fallbacks; HPV no wrong endpoint; ctDNA ok). Coordinator asked
to fast-forward local `main` and PR 571 to `fork/main` and land this review delta. Next 2-hour live probe is due at
8:00 PM PT.


## Delta, 20 December 7:00 PM PT

**8 of 9** curves were **ok** in the 6:00 PM to 7:00 PM PT hour (165 Modal jobs across 14 branches, $0.9861 est, 13
failed), with **1 regression** (`Tokens per verified result` at **142,418** against the 109,876 active-hour median;
first regressed hour, not 2 in a row). `Estimated Modal $` rose a second consecutive hour ($0.08 → $0.56 → $0.99) purely
from higher job volume (7 → 85 → 165 jobs), while `Modal $ per job` fell a second hour ($0.0110 → $0.0065 → **$0.0060**),
`Jobs over memory request` fell to **21.8%** (0 OOMs), and `Mean job wall seconds` fell to **66.7 s**.

| Curve | 5 PM PT | 6 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.56 | 0.99 | 0.51 | ok (volume; 2-hr total rise, rate fell) |
| Modal $ per job | 0.0065 | 0.0060 | 0.0110 | ok (falling) |
| Failed jobs $ | 0.005 | 0.067 | 0.029 | ok (11 Step 1 + 2 Step 2 gates) |
| Failed share of Modal $ | 0.9% | 6.8% | 8.9% | ok |
| CPU used of requested | 109.5% | 110.4% | 100.0% | ok |
| Jobs over memory request | 23.5% | 21.8% | 33.3% | ok (18 typecheck + 18 gates; 0 OOMs) |
| Mean job wall seconds | 71.6 | 66.7 | 90.6 | ok (falling) |
| Tokens per verified result | 100,098 | 142,418 | 109,876 | regressed (1st hr; low-yield pools) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Job & ledger breakdown.** Ten pools (`690–699`) landed on `main` with full ledger events (`234` verified results across
9 pools with results; Pool `699` had 4 dispositions / 0 results). All 9 result-bearing pools carried both `usage` and
`verification` blocks. The `Tokens per verified result` spike was driven by low-yield pools (`690`: 2 results, 1.07M
tot/res; `694`: 11 results, 370K; `698`: 14 results, 317K), while larger pools stayed lean (`693`: 58 results, 60.5K;
`697`: 55 results, 64.4K). Failed jobs (13/165, $0.0670) were 11 cheap Step 1 checks ($0.0343) plus 2 Step 2 `gates`
failures (`t3/pool-693` $0.0191, `t3/pool-694` $0.0136; 0 `typecheck` failures).

**Budget pace, feedback, and opportunities.** Estimated Sunday 20 December PT Modal spend reached **$10.53** across 1,540
jobs (`typecheck` 188 jobs = $3.89 = 36.9%), above the $8 hold and $10 daily cap; the loop launches no Modal-heavy work
until midnight PT. Hosted ops feedback is unchanged at 131 items (123 done, 4 in_progress, 3 open, 1 rejected; queue
pending 0). Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity
(~72.6M uncached tokens/week, 48.3% share); `@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`,
awaiting owner) and stopping failed jobs ($23.24/week upper bound, 21.6% share) remain the largest Modal opportunities.

**Branches and live build.** `fork/main` (`1d72b5ca9`) is **2 commits ahead, 0 behind** local `main` and PR 571
(`fbf1b7d50`): `6162b9d6c` (one-question evals + paper-rag arm) and `1d72b5ca9` (72 remaining decision report narratives,
77/77 authored; `product 0, data 69, neither 11`). `onco.jlast.io/build-id.txt` already serves HTTP 200 at `1d72b5ca9`.
Coordinator is actively integrating Pools `700–703, 705–706` on top of `1d72b5ca9` and was asked to land this review
delta. Next 2-hour live probe is due at 8:00 PM PT.


## Delta, 20 December 8:00 PM PT

**6 of 9** curves were **ok** in the 7:00 PM to 8:00 PM PT hour (184 Modal jobs across 56 runs / 15 branches, $1.6463
est, 27 failed), with **3 regressions** (`Failed jobs $` at **$0.6406** vs $0.0436 median, `Failed share of Modal $` at
**38.9%** vs 8.9%, and `CPU used %` at **74.6%** vs 105.5%). Both `Failed jobs $` ($0.0052 → $0.0670 → $0.6406) and
`Failed share of Modal $` (0.9% → 6.8% → 38.9%) rose for a second consecutive run, and `Estimated Modal $` rose a third
consecutive hour on volume ($0.56 → $0.99 → $1.65) while `Modal $ per job` ($0.00895) stayed under its $0.00933 median.
All three regressions came from a single one-off integration branch (`t3/convex-cutover-integrate`), whose one failed
35.5-minute `build` job ($0.5078, 26.2% CPU, 6,286 core-s unused) accounted for **79.3%** of failed dollars; the branch
overall accounted for **$0.5807 (90.6%)** of failed dollars. Excluding it, ingestion pools (`707–724`, 172 jobs) had
$0.0599 failed (~5.6%, only 1 `typecheck` failure on `t3/pool-722` and 0 `gates` failures). `Jobs over memory request`
fell a second hour to **19.0%** (0 OOMs), and `Tokens per verified result` cleared its 6 PM PT regression at **118,076**
(vs 115,989 median).

| Curve | 6 PM PT | 7 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.99 | 1.65 | 0.52 | ok (volume; rate under median) |
| Modal $ per job | 0.0060 | 0.0089 | 0.0093 | ok |
| Failed jobs $ | 0.067 | 0.641 | 0.044 | regressed (2nd rise; 90.6% cutover branch) |
| Failed share of Modal $ | 6.8% | 38.9% | 8.9% | regressed (2nd rise; 79.3% one build job) |
| CPU used of requested | 110.4% | 74.6% | 105.5% | regressed (1st hr; cutover build 26.2%) |
| Jobs over memory request | 21.8% | 19.0% | 26.9% | ok (falling; 16 tc + 16 gates + 3 val; 0 OOMs) |
| Mean job wall seconds | 66.7 | 79.6 | 86.0 | ok |
| Tokens per verified result | 119,476 | 118,076 | 115,989 | ok (cleared 6 PM PT spike) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Ledger & pools.** Twelve pools (`704, 707–716, 719`) landed on `main` with complete `assign`/`run`/`merge` events:
8 result-bearing pools (`210` verified results, 8/8 with both `usage` and strict `verification` blocks; `tot/res`
54K–233K) and 4 all-excluded/disposition-only pools (`711, 715, 716, 719`). No new audit commits landed since 7:00 PM PT.

**Budget pace, feedback, and opportunities.** Estimated Sunday 20 December PT Modal spend reached **$12.18** across 1,725
jobs (`typecheck` 207 jobs = $4.29 = 35.3%), above the $8 hold and $10 daily cap; the loop launches no Modal-heavy work
until midnight PT. Hosted ops feedback is unchanged at 3 open and 4 in-progress items (queue pending 0). Routing pools to
Codex after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week,
48.3% share); `@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) and stopping failed
jobs ($23.24/week upper bound, 19.4% share) remain the largest Modal opportunities.

**Branches and 2-hour live probe.** `fork/main` (`7ee680d61`) is **1 commit ahead, 0 behind** local `main` and PR 571
(`7f5d64e80`): `7ee680d61` (Explorer landing page search upgrade, 4 files in `packages/convex-explorer/src/evidence/`).
Full 2-hour live probe green at 8:00 PM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at `7ee680d61` (=
`fork/main`, 0 Explorer changes since); hosted Convex `overview` (98.6 KB), `searchClaims` (`pembrolizumab`, 164.6 KB),
and `searchEntities` (`breast`, 17.0 KB) all HTTP 200 `success`; five fixed `aiSearch` questions 5/5 `ai-gateway`
(`google/gemini-2.5-flash`, 2.13–3.97 s, 0/5 fallbacks; HPV no wrong endpoint; ctDNA ok). Coordinator asked to
fast-forward local `main` and PR 571 to `7ee680d61` and land this review delta. Next 2-hour live probe is due at
10:00 PM PT.


## Delta, 20 December 9:00 PM PT

**3 of 9** curves were **ok** in the 8:00 PM to 9:00 PM PT hour (55 Modal jobs in `ops-trends`, $0.7159 est, 10 failed
across 57 finished jobs), with **6 regressions**: `Estimated Modal $` (**$0.7159** vs $0.5565 median, rate-gated),
`Modal $ per job` (**$0.0130** vs $0.0090, 2nd consecutive rise), `Failed jobs $` (**$0.3649** vs $0.0584, down from
$0.6406), `Failed share of Modal $` (**51.0%** vs 13.0%, 3rd consecutive rise), `CPU used %` (**61.5%** vs 105.5%, 2nd
consecutive fall), and `Tokens per verified result` (**244,696** vs 117,732.5, 2nd consecutive rise). `Mean job wall
seconds` (**95.8 s** vs 80.0 s) stayed within the 25% margin though rising for a 2nd hour; `Jobs over memory request`
(**23.6%** vs 24.1%, 7 `typecheck` + 6 `gates` + 1 `validate`, 0 OOMs) and `Full-suite runs` (**0**) stayed ok. As in
the 7 PM PT hour, a single branch (`t3/convex-cutover-integrate`) drove **97.6%** (**$0.3563** of $0.3649) of failed
dollars and the low CPU figure via three failed `next_compile` jobs (165–896 s, 29–48% CPU, $0.3174) and one failed
`cutover_tests` job (161 s, 16.7% CPU, $0.0384). Ingestion pools (`722, 725, 726, 729`) had only **$0.0086** failed
(three cheap Step 1 checks on `t3/pool-725`, 0 `typecheck` or `gates` failures).

| Curve | 7 PM PT | 8 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.67 | 0.72 | 0.56 | regressed (rate over median; cutover branch) |
| Modal $ per job | 0.0090 | 0.0130 | 0.0090 | regressed (2nd rise; cutover branch) |
| Failed jobs $ | 0.641 | 0.365 | 0.058 | regressed (falling; 97.6% cutover branch) |
| Failed share of Modal $ | 38.3% | 51.0% | 13.0% | regressed (3rd rise; 97.6% cutover branch) |
| CPU used of requested | 74.9% | 61.5% | 105.5% | regressed (2nd fall; cutover `next_compile`) |
| Jobs over memory request | 19.4% | 23.6% | 24.1% | ok (7 tc + 6 gates + 1 val; 0 OOMs) |
| Mean job wall seconds | 79.9 | 95.8 | 80.0 | ok (2nd rise, under 25% margin) |
| Tokens per verified result | 145,544 | 244,696 | 117,733 | regressed (2nd rise; 5 small tail pools, 71 res) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Ledger & pools.** Nine pools (`722, 724–731`) landed on `main` with complete `assign`/`run`/`merge` events: 5 small
result-bearing tail pools (`722, 724, 725, 726, 729`, 1–2 papers each, **71** verified results total, 5/5 with both
`usage` and strict `verification` blocks; `tot/res` 185K–349K on low 6–25 result denominators despite small 2.1M–4.7M
pool totals) and 4 all-excluded pools (`727, 728, 730, 731`, completing the Obsidian Tier-1 PMID+PMCID backlog). No new
audit commits landed since 8:00 PM PT.

**Budget pace, feedback, and opportunities.** Estimated Sunday 20 December PT Modal spend reached **$12.92** across
1,781 jobs (`typecheck` 216 jobs = $4.47 = 34.6%), above the $8 hold and $10 daily cap; the loop launches no Modal-heavy
work until midnight PT. Hosted ops feedback is unchanged at 3 open and 4 in-progress items (queue pending 0). Routing
pools to Codex after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached
tokens/week, 48.3% share); `@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) and
stopping failed jobs ($23.24/week upper bound, 21.6% share) remain the largest Modal opportunities. Claude Fable 5.2 and
`claudeAgent` weekly limits reset at 10:00 PM PT tonight.

**Branches and live build.** `fork/main` (`f51eb8569`) is **5 commits ahead, 0 behind** local `main` and PR 571
(`4c93406ee`): `4765bb16a..f51eb8569` (17 files, all in `packages/convex-explorer/`: landing page/search, header nav
with Ops, SEO footer, `/evals` sidebar, `/decisions` polish). `onco.jlast.io/build-id.txt` already serves HTTP 200 at
`f51eb8569`. Coordinator asked to fast-forward local `main` and PR 571 to `f51eb8569` and land this review delta. Next
2-hour live probe is due at 10:00 PM PT.


## Delta, 20 December 10:00 PM PT

**5 of 9** curves were **ok** in the 9:00 PM to 10:00 PM PT hour (only **4** Modal jobs total, **$0.0460** est, **0**
failed — all four from a single green `t3/convex-cutover-integrate` gate run at `29d30ead5`), with **1 insufficient**
(`Tokens per verified result`, 0 ledger merges in hour) and **3 small-sample regressions**: `CPU used %` (**71.8%** vs
100.0% median, up from 61.5%, `validate` 53% and `merge_tests` 44% on 4 CPUs), `Mean job wall seconds` (**100.9 s** vs
80.0 s, 3rd consecutive rise: 79.9 → 95.8 → 100.9 s on all-gates mix), and `Modal $ per job` (**$0.0115** vs $0.0090,
down from $0.0130). `Estimated Modal $` (**$0.046** vs $0.716), `Failed jobs $` (**$0.000** vs $0.067), and `Failed
share of Modal $` (**0.0%** vs 13.0%) all cleared their prior regressions. `Jobs over memory request` (**25.0%** vs
24.0%, 2nd consecutive rise: 19.4% → 23.6% → 25.0%, still ok; 1/4 `validate` at 2,164 MB vs 2,048 MiB, 0 OOMs) and
`Full-suite runs` (**0**) stayed ok. Notably, post-Convex-cutover `typecheck` on `29d30ead5` dropped to **134.1 s** and
**4,259 MB** peak RSS (vs ~185 s and ~11.0 GB pre-cutover); once ~10 post-cutover runs accumulate, its 10,752 MiB
request can be re-evaluated.

| Curve | 8 PM PT | 9 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.72 | 0.05 | 0.72 | ok (cleared) |
| Modal $ per job | 0.0130 | 0.0115 | 0.0090 | regressed (falling; n=4 all-gates cutover run) |
| Failed jobs $ | 0.365 | 0.000 | 0.067 | ok (cleared) |
| Failed share of Modal $ | 51.0% | 0.0% | 13.0% | ok (cleared 3-hr streak) |
| CPU used of requested | 61.5% | 71.8% | 100.0% | regressed (rising; n=4 cutover run) |
| Jobs over memory request | 23.6% | 25.0% | 24.0% | ok (2nd rise, within margin; 1/4 validate, 0 OOMs) |
| Mean job wall seconds | 95.8 | 100.9 | 80.0 | regressed (3rd rise; n=4 all-gates mix) |
| Tokens per verified result | 244,696 | — | 119,476 | insufficient (0 merges in hour) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Ledger & pools.** No new pools or audit commits landed since 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Estimated Sunday 20 December PT Modal spend reached **$12.97** across
1,785 jobs (`typecheck` 217 jobs = $4.48 = 34.6%), above the $8 hold and $10 daily cap; no Modal-heavy work is
dispatched until midnight PT. Hosted ops feedback is unchanged at 3 open and 4 in-progress items (queue pending 0).
Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~72.6M
uncached tokens/week, 48.3% share); stopping failed jobs ($23.24/week upper bound, 21.6% share) and
`@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal
opportunities. Claude Fable 5.2 and `claudeAgent` weekly limits reset at 10:00 PM PT tonight.

**Branches and 2-hour live probe.** `fork/main` (`29d30ead5`) is **22 commits ahead, 0 behind** local `main` and PR 571
(`59862e0a6`): `a267668c1..29d30ead5` (Explorer `/docs` suite, WCAG AA contrast/typography and landing hero polish at
`98fc0cb50`, plus Phase 1–3 Convex cutover pinning Edition 38 + 77 Convex decision reports and removing raw data files
at `29d30ead5`). Full 2-hour live probe green at 10:00 PM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at
`98fc0cb50` (ancestor of `fork/main`, 0 `packages/convex-explorer/` changes since); hosted Convex `overview` (96.6 KB),
`searchClaims` (`pembrolizumab`, 160.9 KB), and `searchEntities` (`breast`, 16.6 KB) all HTTP 200 `success`; five fixed
`aiSearch` questions 5/5 `ai-gateway` (`google/gemini-2.5-flash`, 1.91–5.08 s, 0/5 fallbacks; HPV no wrong endpoint;
ctDNA ok). Coordinator asked to fast-forward local `main` and PR 571 to `29d30ead5` and land this review delta. Next
2-hour live probe is due at 12:00 AM PT.





## Delta, 20 December 11:00 PM PT

**5 of 9** curves were **ok** in the 10:00 PM to 11:00 PM PT hour (**32** Modal jobs, **$0.3104** est, **8** failed =
**$0.0898**), with **1 insufficient** (`Tokens per verified result`, 0 ledger merges in hour) and **3 regressions**:
`Failed jobs $` (**$0.090** vs $0.055 median, 1st hr after 9:00 PM PT $0), `Failed share of Modal $` (**28.9%** vs
11.0% median, 1st hr), and `CPU used %` (**56.6%** vs 96.5% median, 4th regressed hr, down from 71.8% on single-threaded
`tsc` and probe/proof jobs). All 8 failed jobs came from ordinary dev iterations on three Schema v3 / ablation branches
(`t3/fix-wave-1b-1c-2a-audit` $0.0564, `t3/fix-ablation-protocol-audit` $0.0213, `t3/translation-scaling-20261220`
$0.0121; 0 ingestion pool jobs). `Modal $ per job` (**$0.0097** vs $0.0092) and `Mean job wall seconds` (**88.1 s** vs
83.0 s) both cleared their 9:00 PM PT regressions (breaking the 3-hour wall-time rise). `Jobs over memory request`
dropped sharply from **25.0%** to **3.1%** (1/32 jobs, 0 OOMs): all 6 post-cutover `typecheck` jobs peaked at
**4,092–4,389 MB** (7 post-cutover runs total; 1/6 on a 4,096 MiB custom request hit 4,383 MB; the other 5 requested
10,752 MiB and can be resized after ~10 runs). `Full-suite runs` (**0**) stayed at target.

| Curve | 9 PM PT | 10 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.05 | 0.31 | 0.64 | ok |
| Modal $ per job | 0.0115 | 0.0097 | 0.0092 | ok (cleared) |
| Failed jobs $ | 0.000 | 0.090 | 0.055 | regressed (1st hr; dev retries on 3 v3/ablation branches) |
| Failed share of Modal $ | 0.0% | 28.9% | 11.0% | regressed (1st hr; 8/32 dev-branch jobs, 0 pool jobs) |
| CPU used of requested | 71.8% | 56.6% | 96.5% | regressed (4th hr; single-threaded tsc/probe mix) |
| Jobs over memory request | 25.0% | 3.1% | 24.1% | ok (post-cutover typecheck 4.1–4.4 GB; 0 OOMs) |
| Mean job wall seconds | 100.9 | 88.1 | 83.0 | ok (cleared 3-hr rise) |
| Tokens per verified result | — | — | 119,476 | insufficient (0 merges in hour) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Ledger & pools.** No new pools or audit commits landed since 10:00 PM PT.

**Budget pace, feedback, and opportunities.** Estimated Sunday 20 December PT Modal spend reached **$13.28** across
1,817 jobs (`typecheck` 223 jobs = $4.59 = 34.6%), above the $8 hold and $10 daily cap; no Modal-heavy work is
dispatched before the midnight PT reset. Hosted ops feedback is unchanged at 3 open and 4 in-progress items (queue
pending 0, 131 total). Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the largest token
opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs ($23.24/week upper bound, 21.6% share) and
`@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal
opportunities. Claude Fable 5.2 and `claudeAgent` weekly limits passed their 10:00 PM PT reset.

**Branches and live build.** `fork/main` (`8564606c0`) is **2 commits ahead, 0 behind** local `main` and PR 571
(`ab0d41690`): `9ee361a6c` (ablation protocol audit fixes) and `8564606c0` (Wave 1B/1C/2A audit fixes), with 0
`packages/convex-explorer/` changes since live build `98fc0cb50`. Coordinator asked to fast-forward local `main` and
PR 571 to `8564606c0` and land this review delta. Next 2-hour live probe is due at 12:00 AM PT.

## Delta, 21 December 12:00 AM PT

**6 of 9** curves were **ok** in the 11:00 PM to 12:00 AM PT hour (**80** Modal jobs, **$0.5596** est, **32** failed =
**$0.2340**), with **1 insufficient** (`Tokens per verified result`, 0 ledger merges in hour) and **2 regressions**
(2nd consecutive regressed hour for both): `Failed jobs $` (**$0.234** vs $0.078 median, up from $0.090) and
`Failed share of Modal $` (**41.8%** vs 14.1% median, up from 26.3%). Nearly all failed spend ($0.2057 of $0.2340) came
from dev iterations and temporary `convex-site.lock.json` drift on Phase 4 / Schema v3 / overlay branches
(`t3/ask-corpus-consistency-v3-cutover` $0.0831, `t3/post-cutover-pool-overlay` $0.0455, `t3/convex-phase4-cleanup`
$0.0330, `t3/wave-3b-decision-gate-hardening` $0.0272, `t3/translation-scaling-20261220` $0.0167; re-pinned at
`0efb6d561`), plus $0.0283 in Step 1 checks on post-cutover pools 733b–735b. `CPU used %` cleared its 4-hour regression
(**81.0%** vs 96.5% median, up from 58.9%). `Jobs over memory request` stayed low at **3.8%** (3/80 jobs, 0 OOMs), and
`Modal $ per job` fell to **$0.0070** (vs $0.0091 median). `Mean job wall seconds` (**84.7 s** vs 82.3 s) and
`Full-suite runs` (**0**) stayed ok.

| Curve | 10 PM PT | 11 PM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.34 | 0.56 | 0.64 | ok |
| Modal $ per job | 0.0092 | 0.0070 | 0.0091 | ok |
| Failed jobs $ | 0.090 | 0.234 | 0.078 | regressed (2nd hr; Phase 4 / v3 dev retries & site-lock drift) |
| Failed share of Modal $ | 26.3% | 41.8% | 14.1% | regressed (2nd hr; 32/80 jobs, mostly dev/cutover branches) |
| CPU used of requested | 58.9% | 81.0% | 96.5% | ok (cleared 4-hr regression) |
| Jobs over memory request | 2.7% | 3.8% | 23.9% | ok (0 OOMs; post-cutover typecheck 3.8–4.5 GB) |
| Mean job wall seconds | 84.5 | 84.7 | 82.3 | ok |
| Tokens per verified result | — | — | 117,733 | insufficient (0 merges in hour) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Post-cutover typecheck resize dispatched.** Across 10 passing post-cutover `typecheck` runs (median **135.5 s**),
peak RSS dropped from ~11.0 GB to **3,750–4,473 MB** (median **4,268 MB**, max **4,770 MB** across all 20 post-cutover
runs), yet `onco_modal.py` still bills a **10,752 MiB** floor. Filed `fb-9f730f2f479077caa4f204c9` and dispatched a
Claude Sonnet 5.5 thread to lower `GATES["typecheck"]` to **5,120 MiB** (~28.5% saving per typecheck job, ~$1.20/day
at Sun 20 Dec volume).

**Ledger, budget pace, feedback, and opportunities.** No new pool merges landed since 11:00 PM PT (pools 733b–735b ran
Step 1 checks). Sunday 20 December PT closed at **$13.84** estimated across 1,902 jobs (`typecheck` 237 jobs = $4.78 =
34.6%); Monday 21 December PT reset at **$0.00** vs $8 hold / $10 cap. Hosted ops feedback now has 4 open and 4
in-progress items (132 total, queue pending 0) after adding `fb-9f730f2f479077caa4f204c9`. Routing pools to Codex after
the Monday 21 December 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3%
share); stopping failed jobs ($23.24/week upper bound, 19.4% share) and `@typescript/native-preview` (14–38 s,
`fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal opportunities.

**Branches and 2-hour live probe.** Local `main`, `fork/main`, and PR 571 are all equal at `14ea45e63` (0/0). Full
2-hour live probe at 12:00 AM PT: `onco.jlast.io/`, `/ops`, and `/build-id.txt` HTTP 200 at `98fc0cb50` (ancestor of
`main`), hosted Convex `overview` (98.9 KB), `searchClaims` (`pembrolizumab`, 164.8 KB), and `searchEntities`
(`breast`, 17.0 KB) all HTTP 200 `success`, and five fixed `aiSearch` questions 5/5 `ai-gateway`
(`google/gemini-2.5-flash`, 2.23–5.83 s, 0/5 fallbacks; HPV no wrong endpoint; ctDNA ok). However, `5cf1ca4c3`
(Translation Waves 1–4, merged at `89190a6fc`) modified 4 `packages/convex-explorer/` files (`Claims.tsx`, `api.ts`,
`transfer.ts`, `transfer.test.ts`) and 3 `packages/convex-mirror/convex/` files (`explorer.js`, `explorerSchema.js`,
`publicExport.js`) after live build `98fc0cb50`. Coordinator asked to deploy Convex (if not yet deployed for
`5cf1ca4c3`) and redeploy Explorer from `main`, and to land this review delta. Next 2-hour live probe is due at
2:00 AM PT.

## Delta, 21 December 1:00 AM PT

**6 of 9** curves were **ok** in the 12:00 AM to 1:00 AM PT hour (**155** Modal jobs, **$0.9832** est, **45** failed =
**$0.2804**), with **3 regressions**: `Failed jobs $` (**$0.2804** vs $0.0898 median; 3rd consecutive regressed hour,
rising 3 runs in a row: $0.090 -> $0.234 -> $0.280), `Failed share of Modal $` (**28.5%** vs 15.2% median; 3rd
consecutive regressed hour, down from 41.8%), and `Tokens per verified result` (**457,095** vs 117,733 median; 1st
regressed hour). `Mean job wall seconds` (**94.1 s** vs 84.5 s median) rose for two runs in a row (84.5 -> 84.7 ->
94.1 s) but stayed within the 25% margin. `Modal $ per job` fell to **$0.0063** (vs $0.0090 median), `Jobs over memory
request` stayed low at **3.9%** (6/155 jobs, 0 OOMs), `CPU used %` (**75.7%** vs 92.9% median) stayed ok, and
`Full-suite runs` stayed at **0**.

| Curve | 11 PM PT | 12 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.56 | 0.98 | 0.56 | ok (rate-gated: $/job $0.0063 vs $0.0090) |
| Modal $ per job | 0.0070 | 0.0063 | 0.0090 | ok (falling) |
| Failed jobs $ | 0.234 | 0.280 | 0.090 | regressed (3rd hr, rising 3 runs; brief command drift) |
| Failed share of Modal $ | 41.8% | 28.5% | 15.2% | regressed (3rd hr, down from 41.8%; 45/155 jobs) |
| CPU used of requested | 81.0% | 75.7% | 92.9% | ok |
| Jobs over memory request | 3.8% | 3.9% | 23.6% | ok (0 OOMs; 5,120 MiB typecheck 3.6–4.0 GB RSS) |
| Mean job wall seconds | 84.7 | 94.1 | 84.5 | ok (rising 2 runs within margin) |
| Tokens per verified result | — | 457,095 | 117,733 | regressed (1st hr; low-yield 733/734 + 738/739/742 missing usage) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Post-cutover brief command drift explains 98% of failed dollars — already fixed for Pool 753+.** Forty-four of 45
failed jobs ($0.2750 of $0.2804) occurred on Wave 90 post-cutover pools 738 and 742–748 (`pre` 10/$0.066, `eval`
9/$0.058, `reviews` 9/$0.053, `audit` 8/$0.045, `validate` 4/$0.020, `gates` 1/$0.018, `spans` 3/$0.015), where the
initial `onco-pool-bundle-v1` brief template named five nonexistent commands/flags (`audit-graph.ts`, `run-eval.ts`,
`src/data/reasoning/gates.test.ts`, `--pmids`). Verified Pool 753's brief now carries all five corrected commands;
will confirm failed share clears in the 1:00 AM PT hour.

**Post-cutover typecheck resize verified across 5 runs.** All 5 passing `typecheck` jobs running at the new `5,120 MiB`
request (`fb-9f730f2f479077caa4f204c9`) peaked at **3,570–3,981 MB** RSS (0 over-memory, 0 OOMs, median **$0.0131**).

**Ledger remote-prefix bug blinds token and Modal telemetry (`fb-b59c3d15428ea47449f0cbeb`).** Pools 732–742 and 746
landed on `main` (`f677e64f6`, `c6d53e082`). While pools 733, 734, and 736 (`branch: "t3/pool-..."`) recorded full
`usage` and 4–5 Modal runs, pools 738, 739, and 742 on `main` (and 743, 744 on Batch 3) recorded with
`branch: "fork/t3/pool-..."`, missing both trajectory `usage` and Modal traces (`modalRuns: 0`). That excluded 61
verified results from the 12:00 AM PT ratio, leaving only low-yield pools 733 (`gemini-4-neon`, 3 results, 1.55M/res),
734 (`claude-sonnet-5-5`, 23 results, 485K/res), and 736 (`gemini-4-neon`, 20 results, 238K/res). Filed
`fb-b59c3d15428ea47449f0cbeb` and notified the Ingestion Queue Manager to pass bare `t3/pool-NNN` branch names from
Pool 745/748+ onward.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$0.98** across 155 jobs (well
under the $8 hold and $10 cap). Hosted ops feedback now has 4 open and 4 in-progress items (133 total, queue pending 0)
after filing `fb-b59c3d15428ea47449f0cbeb`. Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains
the largest token opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs ($23.24/week upper
bound, 21.6% share) and `@typescript/native-preview` (14–38 s, `fb-31e9b10077b2327be28c76ae`, awaiting owner) remain
the largest Modal opportunities.

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are all equal at `c6d53e082` (0/0), with 0
`packages/convex-explorer/` or `packages/convex-mirror/convex/` changes since live build `f863be9d8` (Edition 38,
verified at 12:10 AM PT). Coordinator asked to land this review delta. Next 2-hour live probe is due at 2:00 AM PT.

## Delta, 21 December 2:00 AM PT

**8 of 9** curves were **ok** in the 1:00 AM to 2:00 AM PT hour (**129** Modal jobs, **$0.9367** est in hourly rollup,
**27** failed = **$0.1437**), clearing both the 3-hour `Failed jobs $` (**$0.1437** vs $0.1619 median) and `Failed
share of Modal $` (**15.3%** vs 16.3% median) regressions after the Pool 753 brief command fix. Only **1 regression**
remained: `Tokens per verified result` (**448,503** vs 119,476 median; 2nd consecutive regressed hour, down slightly
from 457,095). `Mean job wall seconds` (**101.8 s** vs 84.6 s median) rose for 3 runs in a row (84.7 -> 94.9 ->
101.8 s) on `typecheck`/`gates` job mix while staying within the 25% margin; `CPU used %` (**71.6%** vs 87.0% median)
fell for 2 runs in a row (81.0% -> 75.2% -> 71.6%) within margin. `Jobs over memory request` fell to a new low of
**0.7%** (1/129 `validate` at 2,122/2,048 MB, 0 OOMs), `Modal $ per job` stayed low at **$0.0069** (vs $0.0080 median),
and `Full-suite runs` stayed at **0**.

| Curve | 12 AM PT | 1 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.02 | 0.94 | 0.64 | ok (rate-gated: $/job $0.0069 vs $0.0080) |
| Modal $ per job | 0.0065 | 0.0069 | 0.0080 | ok |
| Failed jobs $ | 0.280 | 0.144 | 0.162 | ok (cleared 3-hr regression; 0 failed typecheck/gates) |
| Failed share of Modal $ | 27.6% | 15.3% | 16.3% | ok (cleared 3-hr regression; 27/129 cheap Step 1 jobs) |
| CPU used of requested | 75.2% | 71.6% | 87.0% | ok (falling 2 runs within margin) |
| Jobs over memory request | 3.8% | 0.7% | 23.6% | ok (0 OOMs; 12/12 typecheck 3.25–3.94 GB RSS) |
| Mean job wall seconds | 94.9 | 101.8 | 84.6 | ok (rising 3 runs within margin; job mix) |
| Tokens per verified result | 457,095 | 448,503 | 119,476 | regressed (2nd hr; low-yield Tier-2 pools on Neon/Sonnet) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Ledger remote-prefix fix verified and closed (`fb-b59c3d15428ea47449f0cbeb`).** Batches 3–8 (pools 743–780) landed
on `main` (`618640f4b..047800f26`), with 42/42 merged pools carrying matching `run` events. **9 of 9** consecutive
result-bearing pools from Pool 745 onward (`745, 748, 750, 753, 755, 757, 764, 766, 768`) recorded bare `t3/pool-NNN`
branch names, full `usage` blocks, full `verification`, and `modalRuns` of 2–5 each (up from 0/5 in pools 738–744).
Closed `fb-b59c3d15428ea47449f0cbeb` (`resolvedBy: 047800f26`).

**Why tokens per verified result stayed high (448,503).** In the 1:00 AM PT hour, 21 of 30 merged Wave 90 Obsidian
Tier-2 pools yielded 0 cancer results, and the 9 result-bearing pools yielded only 65 verified results total (2–21 per
pool) across 6 Gemini Neon runs (359K–1.09M total tokens/res) and 3 Claude Sonnet 5.5 runs (1.95M–3.52M total
tokens/res) while Codex remains held until Monday 21 December 9:00 PM PT.

**Post-cutover typecheck memory savings confirmed.** Across 12 passing `typecheck` jobs in the 1:00 AM PT hour, peak
RSS was **3,250–3,942 MB** (median 3,520 MB), median wall **137.2 s**, median cost **$0.0102**, with 0 over-memory and
0 OOMs. Monday 21 December PT Modal spend is **$1.92** across 288 jobs (`typecheck` 28 jobs = **$0.32** = **16.6%** of
spend, down from 34.6% on Sunday 20 December), well under the $8 hold and $10 cap.

**2-hour live probe (2:01 AM PT).** `https://onco.jlast.io/` (HTTP 200), `/ops` (HTTP 200), and `/build-id.txt`
(`f863be9d8`, HTTP 200, ancestor of `main` `047800f26` with 0 `packages/convex-explorer/` or
`packages/convex-mirror/convex/` changes since) are all green. Hosted Convex `explorer:overview` (98.9 KB),
`searchClaims` (`pembrolizumab`, 166.4 KB), and `searchEntities` (`breast`, 17.0 KB) succeeded; the 5 fixed `aiSearch`
questions returned **0/5 fallbacks** (all `ai-gateway` `google/gemini-2.5-flash`, 2.35–5.42 s; HPV no wrong endpoint,
ctDNA ok). Local `main`, `fork/main`, and PR 571 are all equal at `047800f26` (0/0). Next 2-hour live probe is due at
4:00 AM PT.

## Delta, 21 December 3:00 AM PT

**6 of 9** curves were **ok** in the 2:00 AM to 3:00 AM PT hour (**202** Modal jobs, **$1.3273** est, **49** failed =
**$0.2961**), with **3 regressions**: `Failed jobs $` (**$0.2961** vs $0.1437 median; 1st regressed hour after clearing
in 1:00 AM PT), `Failed share of Modal $` (**22.3%** vs 15.2% median; 1st regressed hour), and `Tokens per verified
result` (**418,481** vs 132,510 median; 3rd consecutive regressed hour, falling from 476,968). No curve rose for two
consecutive runs: `Mean job wall seconds` fell to **96.7 s** (ending its 3-run rise), `CPU used %` ticked up to
**72.9%** (ending its 2-run fall), `Jobs over memory request` hit a new low of **0.0%** (0/202 jobs, 0 OOMs), `Modal $
per job` fell to **$0.0066** (vs $0.0070 median), and `Full-suite runs` stayed at **0**.

| Curve | 1 AM PT | 2 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.99 | 1.33 | 0.72 | ok (rate-gated: $/job $0.0066 vs $0.0070) |
| Modal $ per job | 0.0070 | 0.0066 | 0.0070 | ok (falling) |
| Failed jobs $ | 0.144 | 0.296 | 0.144 | regressed (1st hr; 48/49 Step 1 bundle schema) |
| Failed share of Modal $ | 14.4% | 22.3% | 15.2% | regressed (1st hr; 49/202 jobs) |
| CPU used of requested | 71.8% | 72.9% | 81.0% | ok (cleared 2-run fall) |
| Jobs over memory request | 0.7% | 0.0% | 23.5% | ok (new low; 0/202 jobs, 13/13 typecheck <=3.99 GB) |
| Mean job wall seconds | 101.7 | 96.7 | 84.7 | ok (cleared 3-run rise) |
| Tokens per verified result | 476,968 | 418,481 | 132,510 | regressed (3rd hr, falling; Tier-2 Neon/Sonnet) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Step 1 parallel bundle-schema failures explain 97% of failed dollars.** Forty-eight of 49 failed jobs (**$0.2871** of
$0.2961) were Step 1 checks (`eval` 11/$0.068, `pre` 11/$0.061, `reviews` 10/$0.057, `audit` 8/$0.047, `validate`
5/$0.035, `spans` 3/$0.019) across pools 788–804 where a single bundle schema error caused 5–6 parallel Step 1 sandboxes
to fail together (`pool-788` `model.type`, `pool-792` missing string `id`, `pool-798` invalid setting, `pool-801` missing
`assessment`). Step 2 stayed clean: **0/13** `typecheck` failures and **1/13** `gates` failure (`pool-801`, $0.0090).
Watching one more hour before escalating to avoid serializing passing pools' wall time unnecessarily.

**Ledger, pools, and token ratio.** Batches 10–11 (`d163246a4`, `8d0b92536`) landed 12 Wave 90 Obsidian Tier-2 pools
(`781, 782, 788–796, 799`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events and bare `t3/pool-NNN`
branches. Four pools yielded 0 cancer results (`789, 790, 793, 799`); the 8 result-bearing pools yielded 105 verified
results (9–18/pool) across 4 Gemini Neon runs (175K–326K total tokens/result, 13.2–18.5 min/pool) and 4 Claude Sonnet
5.5 runs (309K–920K total tokens/result, 10.4–22.1 min/pool) while Codex stays held until Monday 21 December 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Across 13 passing `typecheck` jobs at `5,120 MiB`, peak RSS stayed at
**<=3,995 MB** with median wall **114.8 s** and 0 OOMs. Monday 21 December PT Modal spend is **$3.34** across 502 jobs
(`typecheck` 43 jobs = **$0.49** = **14.8%**), well under the $8 hold and $10 cap. Hosted ops feedback is unchanged (3
open, 4 in-progress; queue pending 0). Routing pools to Codex after the Monday 21 December 9:00 PM PT reset remains the
largest token opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs ($23.24/week upper bound,
21.6% share) and `@typescript/native-preview` (`fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal
opportunities.

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are all equal at `8d0b92536` (0/0), with 0
`packages/convex-explorer/` or `packages/convex-mirror/convex/` changes since live build `f863be9d8`. Coordinator asked
to land this review delta. Next 2-hour live probe is due at 4:00 AM PT.

## Delta, 21 December 4:00 AM PT

**8 of 9** curves were **ok** in the 3:00 AM to 4:00 AM PT hour (**143** Modal jobs, **$0.8465** est, **28** failed =
**$0.1288**), with **1 regression**: `Tokens per verified result` (**244,671** vs 145,544 median; 4th consecutive
regressed hour, falling steadily from 476,968 at 1:00 AM PT and 329,774 at 2:00 AM PT). Both failed-job regressions from
2:00 AM PT cleared (`Failed jobs $` **$0.1288** vs $0.1889 median; `Failed share` **15.2%** vs 16.3% median). No
cost/latency curve rose for two consecutive runs: `Estimated Modal $`, `Modal $ per job` (**$0.0059**), `Mean job wall
seconds` (**89.0 s**), and `Tokens per verified result` all fell, while `CPU used %` improved for a second hour
(**79.8%** vs 78.1% median), `Jobs over memory request` stayed near zero (**0.7%**, 1/143 jobs: `pool-809` `validate` at
2,534 MB vs 2,048 MiB), and `Full-suite runs` stayed at **0**.

| Curve | 2 AM PT | 3 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 1.35 | 0.85 | 0.85 | ok (falling) |
| Modal $ per job | 0.0066 | 0.0059 | 0.0070 | ok (falling) |
| Failed jobs $ | 0.296 | 0.129 | 0.189 | ok (cleared) |
| Failed share of Modal $ | 22.0% | 15.2% | 16.3% | ok (cleared) |
| CPU used of requested | 72.7% | 79.8% | 78.1% | ok (improving) |
| Jobs over memory request | 0.0% | 0.7% | 22.7% | ok (1/143 jobs; 0/13 typecheck) |
| Mean job wall seconds | 97.0 | 89.0 | 85.4 | ok (falling) |
| Tokens per verified result | 329,774 | 244,671 | 145,544 | regressed (4th hr, falling; Neon/Sonnet) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Step 1 parallel bundle-schema failures cleared.** Zero `eval`, `pre`, `audit`, `spans`, or `typecheck` jobs failed in
the 3:00 AM PT hour. The 28 failures (**$0.1288**) were `reviews` (18/$0.0851), `validate` (5/$0.0224), `open`
(4/$0.0211), and `gates` (1/$0.0002). All **13/13** `typecheck` jobs passed at `5,120 MiB` with peak RSS
**3,287–3,996 MB** (median **3,429 MB**), median wall **129.2 s**, and 0 OOMs.

**Ledger, pools, and token ratio.** Batches 12–13 (`25acc49e3`, `c6b34795d`) landed 12 Wave 90 post-cutover pools
(`797, 798, 800–809`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events and bare `t3/pool-NNN` branches.
Pool `800` yielded 0 cancer results (`modalRuns: 0`); the 11 result-bearing pools yielded **358** verified results
(10–54/pool) across 5 Gemini Neon runs (`798, 801, 804, 806, 807`: 73K–230K total tokens/result, 16.3–26.8 min/pool) and
6 Claude Sonnet 5.5 runs (`797, 802, 803, 805, 808, 809`: 199K–890K total tokens/result, 15.7–27.0 min/pool) while Codex
stays held until Monday 21 December 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$4.21** across 648 jobs
(`typecheck` 57 jobs = **$0.64** = **15.1%** of spend), well under the $8 hold and $10 cap. Hosted ops feedback is
unchanged (3 open, 4 in-progress; queue pending 0, delivered 3,718). Routing pools to Codex after tonight's 9:00 PM PT
reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs
($23.24/week upper bound, 21.6% share) and `@typescript/native-preview` (`fb-31e9b10077b2327be28c76ae`, awaiting owner)
remain the largest Modal opportunities.

**2-hour live probe (4:00 AM PT) and branches.** `https://onco.jlast.io/` (HTTP 200), `/ops` (HTTP 200), and
`/build-id.txt` (`f863be9d8`, HTTP 200, ancestor of `main` `c6b34795d` with 0 `packages/convex-explorer/` or
`packages/convex-mirror/convex/` changes since) are all green. Hosted Convex `explorer:overview` (96.6 KB),
`searchClaims` (`pembrolizumab`, 162.5 KB), and `searchEntities` (`breast`, 16.6 KB) succeeded; the 5 fixed
`aiSearch:parseClaimQuery` questions returned **0/5 fallbacks** (all `google/gemini-2.5-flash`, 2.22–4.07 s; HPV no
wrong endpoint, ctDNA `ctdna-detection` + `resected` ok). Local `main`, `fork/main`, and PR 571 are all equal at
`c6b34795d` (0/0). Coordinator asked to land this review delta. Next 2-hour live probe is due at 6:00 AM PT.

## Delta, 21 December 5:00 AM PT

**8 of 9** curves were **ok** in the 4:00 AM to 5:00 AM PT hour (**122** Modal jobs, **$0.8395** est, **20** failed =
**$0.0955**), with **1 regression**: `Tokens per verified result` (**195,358** vs 153,011 median; 5th consecutive
regressed hour, falling for a 4th straight hour from 476,968 at 1:00 AM PT, 329,774 at 2:00 AM PT, and 215,120 at
3:00 AM PT). No curve rose for two consecutive runs: `Estimated Modal $` (**$0.8395**), `Failed jobs $` (**$0.0955**),
and `Failed share of Modal $` (**11.4%**) all fell for a 2nd hour, `Jobs over memory request` returned to **0.0%**
(0/122 jobs, 0 OOMs), and `Full-suite runs` stayed at **0**. `Modal $ per job` (**$0.0069** vs $0.0070 median), `Mean
job wall seconds` (**104.0 s** vs 86.0 s median), and `CPU used %` (**74.4%** vs 79.8% median) each moved slightly on
job mix while staying within the 25% margin.

| Curve | 3 AM PT | 4 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.85 | 0.84 | 0.85 | ok (falling) |
| Modal $ per job | 0.0059 | 0.0069 | 0.0070 | ok (within margin) |
| Failed jobs $ | 0.129 | 0.096 | 0.144 | ok (falling 2nd hr) |
| Failed share of Modal $ | 15.2% | 11.4% | 15.2% | ok (falling 2nd hr) |
| CPU used of requested | 79.8% | 74.4% | 79.8% | ok (within margin) |
| Jobs over memory request | 0.7% | 0.0% | 21.8% | ok (0/122 jobs; 15/15 typecheck <=3.93 GB) |
| Mean job wall seconds | 89.0 | 104.0 | 86.0 | ok (1st rise, within margin) |
| Tokens per verified result | 215,120 | 195,358 | 153,011 | regressed (5th hr, falling; Neon/Sonnet) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Clean Step 2 and low-cost Step 1 failures.** Zero `typecheck`, `gates`, `spans`, `eval`, `pre`, or `audit` jobs failed
in the 4:00 AM PT hour. All 20 failures (**$0.0955**) were cheap Step 1 checks: `reviews` (16/$0.0787), `validate`
(3/$0.0106), and `open` (1/$0.0062). All **15/15** `typecheck` jobs passed (at 4,096–5,120 MiB) with peak RSS
**3,251–3,933 MB** (median **3,318 MB**), median wall **150.1 s**, median cost **$0.0110**, and 0 OOMs.

**Ledger, pools, and token ratio.** Batches 14–15 (`21cd84b25`, `3580fc7f5`) landed 12 Wave 90 post-cutover pools
(`810–821`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events, bare `t3/pool-NNN` branches, full usage,
full verification, and 3–7 `modalRuns` each. Together they yielded **484** verified results (17–66/pool) across 6 Gemini
Neon runs (`810, 811, 815, 816, 819, 820`: 67K–184K total tokens/result, 17.7–21.7 min/pool) and 6 Claude Sonnet 5.5
runs (`812, 813, 814, 817, 818, 821`: 216K–398K total tokens/result, 14.7–18.7 min/pool) while Codex stays held until
Monday 21 December 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$5.04** across 769 jobs
(`typecheck` 72 jobs = **$0.82** = **16.4%** of spend), comfortably under the $8 hold and $10 daily cap. Hosted ops
feedback is unchanged (3 open, 4 in-progress; queue pending 0, delivered 3,836). Routing pools to Codex after tonight's
9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs
($23.24/week upper bound, 21.6% share) and `@typescript/native-preview` (`fb-31e9b10077b2327be28c76ae`, awaiting owner)
remain the largest Modal opportunities.

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are all equal at `3580fc7f5` (0/0), with 0
`packages/convex-explorer/` or `packages/convex-mirror/convex/` changes since live build `f863be9d8`. Coordinator asked
to land this review delta. Next 2-hour live probe is due at 6:00 AM PT.

## Delta, 21 December 6:00 AM PT

**9 of 9** curves were **ok** in the 5:00 AM to 6:00 AM PT hour (**134** Modal jobs, **$0.9292** est, **25** failed =
**$0.1298**). `Tokens per verified result` (**186,345** vs 160,478 median) **cleared** its 5-hour regression after
falling for a 5th straight hour (476,968 -> 329,774 -> 215,120 -> 193,922 -> 186,345). One curve rose for two
consecutive hours: `Estimated Modal $` (**$0.8465** at 3:00 AM -> **$0.9033** at 4:00 AM -> **$0.9292** at 5:00 AM PT),
driven by job volume (134 jobs; `Modal $ per job` fell to **$0.0069**, below the $0.0070 median) and well within the
25% margin. `Jobs over memory request` stayed at **0.0%** (0/134 jobs, 0 OOMs), `Mean job wall seconds` fell to **97.3 s**,
`CPU used %` improved to **75.7%**, and `Full-suite runs` stayed at **0**.

| Curve | 4 AM PT | 5 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.90 | 0.93 | 0.87 | ok (rising 2nd hr, volume; within margin) |
| Modal $ per job | 0.0071 | 0.0069 | 0.0070 | ok (falling) |
| Failed jobs $ | 0.105 | 0.130 | 0.136 | ok (1st rise, below median) |
| Failed share of Modal $ | 11.6% | 14.0% | 15.2% | ok (1st rise, below median) |
| CPU used of requested | 71.7% | 75.7% | 77.5% | ok (improving) |
| Jobs over memory request | 0.0% | 0.0% | 20.6% | ok (0/134 jobs; 13/13 typecheck <=3.99 GB) |
| Mean job wall seconds | 106.6 | 97.3 | 87.5 | ok (falling) |
| Tokens per verified result | 193,922 | 186,345 | 160,478 | ok (cleared; falling 5th hr) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Clean Step 2 and low-cost Step 1 failures.** Zero `typecheck`, `gates`, `spans`, `eval`, or `audit` jobs failed in the
5:00 AM PT hour. All 25 failures (**$0.1298**) were cheap Step 1 checks: `reviews` (18/$0.0985), `validate`
(4/$0.0181), `open` (2/$0.0068), and `pre` (1/$0.0064). All **13/13** `typecheck` jobs passed (at 4,096–10,240 MiB) with
peak RSS **3,256–3,987 MB** (median **3,344 MB**), median wall **142.9 s**, median cost **$0.0095**, and 0 OOMs.

**Ledger, pools, and token ratio.** Batches 16–17 (`18d02afe6`, `7243a6aa3`) landed 12 Wave 90 post-cutover pools
(`822–831, 833, 834`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events, bare `t3/pool-NNN` branches,
full usage, full verification, and 2–5 `modalRuns` each. Together they yielded **518** verified results (22–67/pool)
across 5 Gemini Neon runs (`823, 824, 827, 828, 831`: 96K–122K total tokens/result, 16.5–21.4 min/pool) and 7 Claude
Sonnet 5.5 runs (`822, 825, 826, 829, 830, 833, 834`: 174K–469K total tokens/result, 12.6–21.6 min/pool) while Codex
stays held until Monday 21 December 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$6.04** across 909 jobs
(`typecheck` 85 jobs = **$0.98** = **16.2%** of spend), under the $8 hold and $10 daily cap. Hosted ops feedback is
unchanged (3 open, 4 in-progress; queue pending 0, delivered 3,948). Routing pools to Codex after tonight's 9:00 PM PT
reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share); stopping failed jobs
($23.24/week upper bound, 19.4% share) and `@typescript/native-preview` (`fb-31e9b10077b2327be28c76ae`, awaiting owner)
remain the largest Modal opportunities.

**2-hour live probe (6:00 AM PT) and branches.** `https://onco.jlast.io/` (HTTP 200), `/ops` (HTTP 200), and
`/build-id.txt` (`f863be9d8`, HTTP 200, ancestor of `main` `7243a6aa3` with 0 `packages/convex-explorer/` or
`packages/convex-mirror/convex/` changes since) are all green. Hosted Convex `explorer:overview` (98.9 KB),
`searchClaims` (`pembrolizumab`, 166.2 KB), and `searchEntities` (`breast`, 17.0 KB) succeeded; the 5 fixed
`aiSearch:parseClaimQuery` questions returned **0/5 fallbacks** (all `google/gemini-2.5-flash`, 2.32–7.06 s; HPV no
wrong endpoint, ctDNA `colorectal`/`prognosis`/`resected` ok). Local `main`, `fork/main`, and PR 571 are all equal at
`7243a6aa3` (0/0). Coordinator asked to land this review delta. Next 2-hour live probe is due at 8:00 AM PT.

## Delta, 21 December 7:00 AM PT

**9 of 9** curves were **ok** in the 6:00 AM to 7:00 AM PT hour (**154** Modal jobs, **$0.9315** est, **23** failed =
**$0.1149**), with **0 regressions** and **0 curves rising for two consecutive runs**. Every major cost and latency
metric moved in the right direction: `Estimated Modal $` fell to **$0.9315** (ending the 2-hour volume rise), `Modal $
per job` fell a second hour to **$0.0060** (below the $0.0070 median), `Failed jobs $` (**$0.1149**) and `Failed share`
(**12.3%**) both fell below their medians, `Mean job wall seconds` fell a second hour to **91.1 s**, `CPU used %`
improved a second hour to **77.2%**, `Jobs over memory request` held at **0.0%** (0/154 jobs, 0 OOMs), `Tokens per
verified result` fell to **192,890** (within the 25% margin of the 177,200 median), and `Full-suite runs` stayed at **0**.

| Curve | 5 AM PT | 6 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.97 | 0.93 | 0.90 | ok (falling; ended 2-hr rise) |
| Modal $ per job | 0.0068 | 0.0060 | 0.0070 | ok (falling 2nd hr) |
| Failed jobs $ | 0.130 | 0.115 | 0.130 | ok (falling, below median) |
| Failed share of Modal $ | 13.4% | 12.3% | 15.2% | ok (falling, below median) |
| CPU used of requested | 76.3% | 77.2% | 76.3% | ok (improving 2nd hr) |
| Jobs over memory request | 0.0% | 0.0% | 19.4% | ok (0/154 jobs; 12/12 typecheck <=3.97 GB) |
| Mean job wall seconds | 96.5 | 91.1 | 89.0 | ok (falling 2nd hr) |
| Tokens per verified result | 201,339 | 192,890 | 177,200 | ok (falling, within margin) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Clean Step 2 and low-cost Step 1 failures.** Zero `typecheck`, `gates`, `spans`, `eval`, or `audit` jobs failed in the
6:00 AM PT hour. All 23 failures (**$0.1149**) were cheap Step 1 checks: `reviews` (10/$0.0501), `pre` (5/$0.0266),
`open` (5/$0.0229), and `validate` (3/$0.0153). All **12/12** `typecheck` jobs passed (at 4,096–5,120 MiB) with peak RSS
**3,247–3,971 MB** (median **3,350 MB**), median wall **152.5 s**, median cost **$0.0104**, and 0 OOMs.

**Ledger, pools, and token ratio.** Batches 18–19 (`6f6899c1f`, `f1ccf1468`) landed 12 Wave 90 post-cutover pools
(`832, 835–845`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events, bare `t3/pool-NNN` branches, full
usage, full strict verification (100% spans matched), and 3–8 `modalRuns` each. Together they yielded **477** verified
results (20–62/pool) across 6 Gemini Neon runs (`832, 835, 838, 840, 842, 843`: 72K–160K total tokens/result, 17.0–23.7
min/pool) and 6 Claude Sonnet 5.5 runs (`836, 837, 839, 841, 844, 845`: 267K–568K total tokens/result, 15.9–24.3
min/pool) while Codex stays held until tonight at 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$7.01** across 1,070 jobs
(`typecheck` 98 jobs = **$1.12** = **16.0%** of spend), **$0.99** under the $8 hold and **$2.99** under the $10 daily
cap. Hosted ops feedback is unchanged (3 open, 4 in-progress; queue pending 0, delivered 4,056). Routing pools to Codex
after tonight's 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached tokens/week, 48.3% share);
stopping failed jobs ($23.24/week upper bound, 19.4% share) and `@typescript/native-preview`
(`fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal opportunities.

**Branches and live build.** Local `main`, `fork/main`, and PR 571 are all equal at `f1ccf1468` (0/0), with 0
`packages/convex-explorer/` or `packages/convex-mirror/convex/` changes since live build `f863be9d8`. Coordinator asked
to land this review delta. Next 2-hour live probe is due at 8:00 AM PT.

## Delta, 21 December 8:00 AM PT

**9 of 9** curves were **ok** in the 7:00 AM to 8:00 AM PT hour (**149** Modal jobs, **$0.9694** est, **10** failed =
**$0.0531**), with **0 regressions** and **0 curves rising for two consecutive runs**. `Failed jobs $` (**$0.0531**,
down 54% from $0.1149) and `Failed share` (**5.5%**, down from 12.3%) both fell for a second hour to well below their
medians, `Tokens per verified result` fell a seventh straight hour to **157,360** (now below the 192,907 active-hour
median), `Jobs over memory request` held at **0.0%** (0/149 jobs, 0 OOMs; fourth straight hour at 0%), and `Full-suite
runs` stayed at **0**. `Estimated Modal $` ($0.9694), `Modal $ per job` ($0.0065, below the $0.0070 median), `Mean job
wall seconds` (99.6 s), and `CPU used %` (71.2%) all stayed within margin.

| Curve | 6 AM PT | 7 AM PT | Active-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.93 | 0.97 | 0.92 | ok (1st rise, within margin) |
| Modal $ per job | 0.0060 | 0.0065 | 0.0070 | ok (below median) |
| Failed jobs $ | 0.115 | 0.053 | 0.129 | ok (falling 2nd hr, -54%) |
| Failed share of Modal $ | 12.3% | 5.5% | 14.8% | ok (falling 2nd hr) |
| CPU used of requested | 77.2% | 71.2% | 76.8% | ok (within margin) |
| Jobs over memory request | 0.0% | 0.0% | 18.0% | ok (0/149 jobs; 14/14 typecheck <=4.00 GB) |
| Mean job wall seconds | 91.1 | 99.6 | 89.8 | ok (1st rise, within margin) |
| Tokens per verified result | 192,907 | 157,360 | 192,907 | ok (falling 7th hr, below median) |
| Full-suite runs | 0 | 0 | 0 | at target |

**Clean Step 2 and minimal Step 1 failures.** Zero `typecheck`, `gates`, `spans`, `eval`, or `audit` jobs failed in the
7:00 AM PT hour. All 10 failures (**$0.0531**) were cheap Step 1 checks: `reviews` (5/$0.0338), `open` (3/$0.0142),
`unanswered` (1/$0.0051), and one 0-cost `open` materialize wrapper ($0.0000). All **14/14** `typecheck` jobs passed
(at 4,096–5,120 MiB) with peak RSS **3,244–3,996 MB** (median **3,343 MB**), median wall **148.9 s**, median cost
**$0.0099**, and 0 OOMs.

**Ledger, pools, and token ratio.** Batches 20–21 (`f463ec4cd`, `57569bebc`) landed 12 Wave 90 post-cutover pools
(`846–857`) on `main`; all 12/12 carry complete `assign`/`run`/`merge` events, bare `t3/pool-NNN` branches, full usage,
full strict verification (100% spans matched), and 3–5 `modalRuns` each. Together they yielded **558** verified results
(18–70/pool) across 7 Gemini Neon runs (`846, 847, 850, 852, 853, 855, 857`: 58K–125K total tokens/result, 15.6–19.4
min/pool) and 5 Claude Sonnet 5.5 runs (`848, 849, 851, 854, 856`: 210K–725K total tokens/result, 15.1–26.9 min/pool)
while Codex stays held until tonight at 9:00 PM PT.

**Budget pace, feedback, and opportunities.** Monday 21 December PT Modal spend is **$7.98** across 1,220 jobs
(`typecheck` 112 jobs = **$1.27** = **15.9%** of spend), **$0.02** under the $8 hold and **$2.02** under the $10 daily
cap; no Modal-heavy work dispatched. Hosted ops feedback is unchanged (3 open, 4 in-progress; queue pending 0, delivered
4,161). Routing pools to Codex after tonight's 9:00 PM PT reset remains the largest token opportunity (~72.6M uncached
tokens/week, 48.3% share); stopping failed jobs ($23.24/week upper bound, 21.6% share) and `@typescript/native-preview`
(`fb-31e9b10077b2327be28c76ae`, awaiting owner) remain the largest Modal opportunities.

**2-hour live probe (8:00 AM PT) and branches.** `https://onco.jlast.io/` (HTTP 200), `/ops` (HTTP 200), and
`/build-id.txt` (`f863be9d8`, HTTP 200, ancestor of `main` `57569bebc` with 0 `packages/convex-explorer/` or
`packages/convex-mirror/convex/` changes since) are all green. Hosted Convex `explorer:overview` (96.6 KB),
`searchClaims` (`pembrolizumab`, 162.5 KB), and `searchEntities` (`breast`, 16.6 KB) succeeded; the 5 fixed
`aiSearch:parseClaimQuery` questions returned **0/5 fallbacks** (all `google/gemini-2.5-flash`, 1.71–5.11 s; HPV no
wrong endpoint, ctDNA `colorectal`/`prognosis`/`resected` ok). Local `main`, `fork/main`, and PR 571 are all equal at
`57569bebc` (0/0). Coordinator asked to land this review delta. Next 2-hour live probe is due at 10:00 AM PT.

## Delta, 21 December 11:00 AM PT

**5 of 9** curves **regressed** in the 10:00 AM to 11:00 AM PT hour (**1.16** estimated Modal $ against a 0.92 median;
failed jobs $ **1.083** against 0.122; failed share **93.2%** against 13.9%; mean job wall **314.8 s** against 90.9 s;
CPU used **42.7%** against 76.8%; jobs over memory request **11.8%** against 8.8%), with `Full-suite runs` at **0**
and `Tokens per verified result` not measurable (no verified pool results in the hour). The 9:00 AM PT hour was
quiet (**$0.26**, 7 failed-job cents). All of the 10:00 AM PT regression comes from one worktree, `refutation-audit`:
runs `1d38` (gates + reasoning tests), `5e6f` (final code), `4476` and `d0c8` (baseline `fork/main` comparisons) ran
`eval-v4-bias.test.ts` at 825 s to 1,377 s per job and a handful of reasoning test files that also fail on the clean
baseline commit `954822a4e`. Each failing job is a baseline-matched failure, not a new break, but slow `eval-v4-bias`
(`$0.20` to `$0.33` per run, repeated on both sides of every comparison) is the largest single Modal line this hour.
Three more runs from the same worktree (bias profile, final index and gates, baseline bias probes) were still running at
11:00 AM PT; the thread is already profiling the file (`scripts/_bias-time.ts`), so no duplicate dispatch.

| Curve | 9 AM PT | 10 AM PT | 24-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.26 | 1.16 | 0.92 | regressed (one worktree, baseline comparisons) |
| Modal $ per job | 0.0037 | 0.0684 | 0.0069 | regressed (long `eval-v4-bias` jobs) |
| Failed jobs $ | 0.007 | 1.083 | 0.122 | regressed (baseline-matched failures) |
| Failed share of Modal $ | 2.8% | 93.2% | 13.9% | regressed |
| CPU used of requested | 74.8% | 42.7% | 76.8% | regressed (jobs wait on one slow test file) |
| Jobs over memory request | 2.9% | 11.8% | 8.8% | regressed (2 of 17 jobs) |
| Mean job wall seconds | 48.3 | 314.8 | 90.9 | regressed |
| Tokens per verified result | none | none | 171,456 | insufficient |
| Full-suite runs | 0 | 0 | 0 | at target |

**Budget pace.** Monday 21 December PT Modal spend is **$9.66** (hours 12:00 AM to 10:00 AM PT), **$1.66** over the $8
hold and **$0.34** under the $10 cap, with three audit runs still in flight; the cap, not the hold, is now the
constraint. `fb-af94a11edd1f12f1a6ee853a` (workers lift the cap on their own judgement) stays open. Hosted ops
feedback is unchanged (3 open, 4 in-progress, 125 done). Codex pool routing after tonight's 9:00 PM PT reset remains
the largest token opportunity; `eval-v4-bias.test.ts` runtime (about 14 to 23 minutes a run, tracked by
`fb-4bc611e6d89600cae76fbe1a` and `fb-daaba4d30a1bb6865a1b2734`) is the largest Modal one this hour.

**2-hour live probe (11:00 AM PT) and branches.** `https://onco.jlast.io/` and `/ops` (HTTP 200) and `/build-id.txt`
(`a5123212d`, HTTP 200, equal to `fork/main`) are green. Hosted Convex `explorer:overview` succeeded and the 5 fixed
`aiSearch:parseClaimQuery` questions returned **0/5 fallbacks** (all `google/gemini-2.5-flash`, with explanations).
**Drift:** `fork/main` is **8 commits ahead** of local `main` (`e9fb243a5`; owner commits `4c8d863f6` to `a5123212d`, 9:35
to 10:47 AM PT, including Edition 40 pin `954822a4e` and the landing and ADC report pages), and PR 571's branch is
**9 commits behind** `main`. Coordinator asked to say which ref is the landing branch now that `fork/main` deploys
continuously (`ec59c7637`) and to land this review delta.

## Delta, 21 December 9:00 PM PT

**CI on `main` has no green run.** Every completed run kept by GitHub since runs stopped being cancelled failed. Run
50968835440 (`6d6212a86`, 8 shards) had failing tests in several shards (8 and 9 failing files in shards 2 and 5), two
shards and the build stopped at 30 minutes, and the freshness gate at 225 critical stale records against a limit of 25.
A fix thread is already running under the schema v3 backfill manager, so nothing more was dispatched for it. The daily
**Search health** workflow failed on each of the last 4 completed runs because the fork has issues disabled, and it
checks `onco.cc` rather than the fork site. That is dispatched.

Last full hour (7:00 PM PT), against the median of the previous 24 hours:

| Curve | 6 PM PT | 7 PM PT | 24-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.34 | 0.14 | 0.56 | ok |
| Modal $ per job | 0.0087 | 0.0127 | 0.0079 | regressed |
| Failed jobs $ | 0.085 | 0.012 | 0.090 | ok |
| CPU used of requested | 65.5% | 69.4% | 71.9% | ok |
| Jobs over memory request | 7.7% | 0% | 0.7% | ok |
| Mean job wall seconds | 118.8 | 184.4 | 100.7 | regressed |
| Tokens per verified result | none | none | 201,339 | insufficient |
| Full-suite runs | 0 | 0 | 0 | at target |

Traced Modal spend for Monday 21 December PT is about **$11.46** against the day's raised cap of $20 (hold $16).
The live site probe at 9:00 PM PT passed: `/`, `/ops` and `/build-id.txt` (`6d6212a86`, no Explorer change behind
`fork/main`) returned 200, `explorer:overview` succeeded and the 5 fixed questions had **0/5 fallbacks**.

## Delta, Tuesday 22 December, 3:00 AM PT

| Curve | 12 AM PT | 1 AM PT | 24-hour median | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.26 | 0 | 0.26 | ok |
| Failed jobs $ | 0.17 | 0 | 0.066 | ok |
| Failed share of Modal $ | 63.6% | none | 13.4% | no jobs at 1 AM; 11 PM and 12 AM were both high on under $0.30 |
| CPU used of requested | 111.1% | none | 72.7% | no jobs |
| Jobs over memory request | 7.7% | none | 0% | no jobs |
| Mean job wall seconds | 115.3 | none | 111.6 | no jobs |
| Tokens per verified result | none | none | 197,631 | insufficient |
| Full-suite runs | 0 | 0 | 0 | at target |

The 9 PM PT spike ($3.34, $1.53 failed) was mostly CI repair work. No completed CI run on main has passed
(62 failures and 35 cancellations in the last 100), while pushes to `fork/main` deploy. Three repair rounds left
57 failing assertions; a fourth thread (Codex Astra) started. The freshness gate (223 stale records, limit 25) and
the missing merge and report ledger events for pool 865 went to the Ingestion Queue Manager.
Live probe: build `bff13d5a9`, HTTP 200, overview succeeded, 0/5 search fallbacks.

## Delta, Tuesday 22 December, 9:00 AM PT

| Curve | 7 AM PT | 24-hour median | Previous run (1 AM PT) | Verdict |
| --- | ---: | ---: | ---: | --- |
| Estimated Modal $ | 0.012 | 0.200 | 0 | ok |
| Failed jobs $ | 0 | 0.031 | 0 | ok |
| CPU used of requested | 50.8% | 71.6% | none | regressed on 1 job-scale hour |
| Jobs over memory request | 0% | 0% | none | ok |
| Mean job wall seconds | 179 | 118.5 | none | regressed |
| Modal $ per job | 0.0119 | 0.0093 | none | regressed |
| Tokens per verified result | none | 136,906 | none | insufficient |
| Full-suite runs | 0 | 0 | 0 | at target |

Traced Modal spend for Tuesday through 7 AM PT is about $1.34. The daily view is regressed on billed dollars
($15.03 against $11.49), uncached tokens per verified result (4,289 against 2,940) and agent minutes per pool
(34.3 against 22.6).

CI is the largest open problem. Run 51099503649 at `cc29f44c0` fails gates, build, check and 15 test shards, while
pushes to `fork/main` deploy. A new type error at `scripts/v3-backfill/check.test.ts(381,56)` stops gates and build.
The CI thread was sent round 6. A new thread took the exact-name search misses. Pool 865 still has only an assign
event. Live probe: build `ebe868d4c`, HTTP 200, overview succeeded, 0 of 5 search fallbacks.

## Delta, Tuesday 22 December, 2:55 PM PT

No jobs ran in the last full hour (1 PM PT). The last active hour was 12 PM PT.

| Curve | 12 PM PT | 24-hour median | Previous run (7 AM PT hour) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.451 | 0.134 | 0.012 |
| Failed jobs $ | 0.280 | 0.018 | 0 |
| CPU used of requested | 176.7% | 82.6% | 50.8% |
| Jobs over memory request | 5.3% | 0% | 0% |
| Mean job wall seconds | 92 | 120 | 179 |
| Full-suite runs | 0 | 0 | 0 |

Daily view: agent minutes per pool (34.3 against 22.6) and uncached tokens per verified result (4,289 against
2,940) are still regressed, and validate p90 is newly regressed (64 s against 34 s). The continual improvement
manager has taken over from the coordinator. Live probe: HTTP 200, build `00d8eb474`, overview succeeded, 0 of 5
search fallbacks. The last completed CI runs on main failed.

## Delta, Tue 22 Dec 8:55 PM PT

| Curve, hour from 6 PM PT (7 PM idle) | Value | Median, previous 24 active hours |
| --- | ---: | ---: |
| Estimated Modal $ | 0.17 | 0.18 |
| Failed jobs $ | 0.11 | 0.11 |
| CPU used % | 105.5 | 97.1 |
| Jobs over memory request % | 0 | 1.9 |
| Mean job wall seconds | 68 | 136 |
| Full-suite runs | 0 | 0 |

- 4 PM and 5 PM PT cost $1.80 and $0.49, with 87% and 97% on failed jobs (CI repair rounds).
- Daily view, regressed against the 7-day median: validate p90 117 s against 34 s, uncached tokens per verified result 4,964 against 2,940, output tokens 1,236 against 838, agent minutes per pool 36 against 23.
- CI product commits held for the owner are now on fork/main. The latest finished CI runs are red with 9 failing test names, and a run takes 42 to 48 minutes.
- Search health failed: 1 record not in the first 100 results, 36 below the top three. Fix `ed63dbfe5` is not landed.
- Live site: 200, build `5f2adeacb` (fork/main head), overview ok, AI search 0 of 5 fallbacks.

## Delta, Wed 23 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT, idle) | Value | Median, previous 24 hours (14 active) |
| --- | ---: | ---: |
| Estimated Modal $ | 0 | 0.12 |
| Failed jobs $ | 0 | 0.03 |
| CPU used % | no jobs | 108 |
| Jobs over memory request % | no jobs | 1.9 |
| Mean job wall seconds | no jobs | 90 |
| Full-suite runs | 0 | 0 |

- Modal today is about $0.14, all in the 12 AM and 5 AM PT hours.
- CI has no passing run. The continual improvement manager is auditing two fix branches.
- Live site: 200, build `a4ca13159` (fork/main head), overview ok, AI search 0 of 5 fallbacks. Search health still failed on its last run.
- Largest opportunity is Convex spend. The open feedback item from 22 Dec put the month on course for $1,311 against $70.

## Delta, Wed 23 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (9 active) |
| --- | ---: | ---: |
| Estimated Modal $ | 0.061 | 0.105 |
| Failed jobs $ | 0.018 | 0.035 |
| CPU used % | 116 | 130 |
| Jobs over memory request % | 0 | 0 |
| Mean job wall seconds | 57 | 68 |
| Full-suite runs | 0 | 0 |

- No curve is flagged. No loop dispatch is open.
- Live site: 200, build `e08f8a50a` (ancestor of fork/main, no Explorer change after it), overview ok, AI search 0 of 5 fallbacks.
- fork/main is 11 commits ahead of local main (`fcbbc8bac` to `b19a52db2`), none behind.
- CI on `main` still has no passing run among the latest. The manager has a build-speed worker on the 30-minute limit, which is the largest open opportunity.
- The manager reports a much lower Convex read rate after the search read cut and the crawler pause. The loop has not verified that figure.

## Delta, Wed 23 Dec 8:55 PM PT

| Curve, last full hour (7 PM PT) | Value | Median, previous 24 hours (10 active) | 1 PM PT run |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.015 | 0.101 | 0.061 |
| Failed jobs $ | 0.000 | 0.020 | 0.018 |
| CPU used % | 149 | 112 | 116 |
| Jobs over memory request % | 0 | 0 | 0 |
| Mean job wall seconds | 31 | 59 | 57 |
| Full-suite runs | 0 | 0 | 0 |

- Daily view, rising two reviews running: uncached tokens per verified result 5,968 against 3,450, output tokens 1,570 against 870, validate p90 113 s against 34 s. Failed-job share of dollars is 42% against 30%.
- Search health passed (0 records unfindable, 0 below the top three; 1 and 36 before). `415dc0788` landed the exact-name lookup.
- The latest finished CI run (`63fba9755`, 8:07 PM PT) has 36 failing tests in 24 files. Newer runs were still in progress.
- Live site: 200, build `8f2aac5ec` (fork/main head), overview ok, AI search 0 of 5 fallbacks.
- Local main is 12 commits behind fork/main, none ahead.
- Largest opportunity is Convex spend. The manager reported $60 of $70 at 8:40 PM PT, with the Edition 68 cut and a crawler burst still in the window; the loop has not verified it.

## Delta, Thu 24 Dec 2:55 AM PT

| Curve, last full hour (1 AM PT) | Value | Median, previous 24 hours (14 active) | 7 PM PT run |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.026 | 0.053 | 0.015 |
| Failed jobs $ | 0.000 | 0.017 | 0.000 |
| CPU used % | 104 | 120 | 149 |
| Jobs over memory request % | 0 | 0 | 0 |
| Mean job wall seconds | 48 | 53 | 31 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 regressions (all 8 active checks ok; tokens per verified result insufficient with 0 active hours in the last 24). Today's Modal spend so far is $0.03 against the $8 hold / $10 cap.
- Daily view (trailing 3 days vs 7-day median), still regressed 2+ runs running: failed-job share 41.6% against 29.6%, validate p90 113 s against 34 s, uncached tokens per verified result 5,968 against 3,450, output tokens per verified result 1,570 against 870.
- Convex spend (`scripts/convex-spend.ts --check`, exit 1) is the largest opportunity: 356 GB, $61 of $70 on-demand limit, sampled pace 0.29 GB/h against 0.07 GB/h safe (projected $95). Top snapshot I/O: `publicExport:page` 174 MB, `changesets:live` 54 MB, `evals:catalog` 16 MB. Publish cut read-backs on 24 Dec PT (Editions 70 to 73): 115.1, 114.5, 126.2, and 120.6 MB (476.4 MB total).
- Latest CI run on `fork/main` (`51560419413`, `ec0dee71b`) failed (`check` and 7 test shards; `build` cancelled); `Secret scan`, `Deploy Convex`, and `Argument certificate` passed. Remaining 19 CI items are parked per Portfolio Manager instruction.
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `d84cb3fb9` (ancestor of `fork/main` `ec0dee71b`, 0 Explorer changes since), hosted Convex overview ok (Edition 73, 276,415 rows), `searchClaims` and `searchEntities` ok, AI search 0 of 5 fallbacks (2.1–5.5 s).
- Local `main` (`9a34e1709`) is 13 commits behind `fork/main` (`ec0dee71b`), 0 ahead; asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Thu 24 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT) | Value | Median, previous 24 hours (14 active) | 1 AM PT run |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.113 | 0.052 | 0.026 |
| Failed jobs $ | 0.023 | 0.017 | 0.000 |
| CPU used % | 117 | 117 | 104 |
| Jobs over memory request % | 0 | 0 | 0 |
| Mean job wall seconds | 65 | 53 | 48 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 2 of 8 active metrics regressed (1st run, not 2 in a row): failed jobs $ ($0.023 vs $0.017) and failed share (20.6% vs 11.9%), from 7 dev-retry jobs across Bet 2 fragility, CI perf/cert, and the Part 3 blog branch; tokens per verified result insufficient (0 active hours in last 24). Today's traced Modal spend is $0.32 (59 jobs) against the $8 hold / $10 cap.
- Daily view (trailing 3 days vs 7-day median), still regressed 2+ runs running: failed-job share 41.6% against 29.6%, validate p90 113 s against 34 s, uncached tokens per verified result 5,968 against 3,450, output tokens per verified result 1,570 against 870.
- Convex spend (`scripts/convex-spend.ts --check`, exit 1) remains the largest opportunity: estimated database I/O rose to 359 GB, $62 of $70 on-demand limit (up from 356 GB / $61 at 2:55 AM PT), pace 0.32 GB/h against 0.07 GB/h safe. 24 Dec PT payload downloads: 2.8 GB (publish 0.7 GB, local 1.0 GB, ci 1.1 GB).
- Fork CI on `fork/main` (`762596f365`, Edition 75): `Trial readout watch`, `Argument certificate`, `Secret scan`, and `Deploy Convex` passed; `CI` (`51625046492`) is still in progress (continual improvement manager tracking 1 failure in `revision-parity.test.ts:261` and the 16 test shards + build).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `762596f365` (`fork/main` head), hosted Convex overview ok (Edition 75, synced 8:30 AM PT, 39,356 claims, 121,099 paper results, 247,964 evidence rows, 77 decision models), `searchClaims` and `searchEntities` ok, AI search 0 of 5 fallbacks (1.8–5.0 s, `google/gemini-2.5-flash`).
- Local `main` (`db67a81c6f`) is 11 commits behind `fork/main` (`762596f365`), 0 ahead; asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Thu 24 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (19 active) | 8:55 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.271 | 0.045 | 0.113 |
| Failed jobs $ | 0.054 | 0.013 | 0.023 |
| CPU used % | 132 | 117 | 117 |
| Jobs over memory request % | 2.1 | 0 | 0 |
| Mean job wall seconds | 59 | 53 | 65 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 1 of 8 active metrics regressed (1st run, not 2 in a row): jobs over memory request (2.1% vs 0%), from a single passing job on `t3/delete-old-static-site` (8,267 MB peak RSS on 4,096 MiB, exit 0, $0.059); the 7 AM PT failed-job regression resolved back to ok (failed share 19.9% vs 16.3% median; $0.0058/job vs $0.0049/job); tokens per verified result insufficient (0 active hours in last 24). Today's traced Modal spend is $1.62 (186 jobs, 63 failed for $0.49) against the $8 hold / $10 cap.
- Daily view (trailing 3 days vs 7-day median), still regressed 2+ runs running (no new ledger runs since 8:55 AM PT): failed-job share 41.6% against 29.6%, validate p90 113 s against 34 s, uncached tokens per verified result 5,968 against 3,450, output tokens per verified result 1,570 against 870.
- Convex spend (`scripts/convex-spend.ts --check`, exit 1) remains the largest opportunity: estimated database I/O holds at 359 GB, $62 of $70 on-demand limit; pace eased from 0.32 to 0.27 GB/h (still above 0.07 GB/h safe). 24 Dec PT payload downloads: 3.6 GB (publish 0.8 GB, local 1.1 GB, ci 1.7 GB). PerplexityBot blocking (`8a71137cda`) and Plan B1 test manifest (`beb1ac1ec6`) landed on `fork/main`.
- Fork CI on `fork/main`: went green for 3 consecutive runs (`41b9b02c40`, `2444b65690`, `15361fba28`), then `cc65c2c8d8` (legacy static-site removal) broke 4 shards; root-cause fix `934ec7b9eb` landed and CI on `beb1ac1ec6`..`93ce8c3592` is in progress (`Secret scan` and `Deploy Convex` green on `93ce8c3592`).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `93ce8c3592` (`fork/main` head), hosted Convex overview ok (Edition 76, synced 9:27 AM PT, 39,356 claims, 121,099 paper results, 247,964 evidence rows, 77 decision models), `searchClaims` ok (170 KB), `searchEntities` ok (17 KB), AI search 0 of 5 fallbacks (1.9–4.5 s, `google/gemini-2.5-flash`).
- Local `main` (`db67a81c6f`) is 31 commits behind `fork/main` (`93ce8c3592`), 0 ahead (20 new commits since 8:55 AM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Thu 24 Dec 8:55 PM PT

| Curve, last full hour (7 PM PT) | Value | Median, previous 24 hours (19 active) | 2:55 PM PT run (1 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 1.865 | 0.045 | 0.271 |
| Failed jobs $ | 0.415 | 0.013 | 0.054 |
| CPU used % | 61 | 129 | 132 |
| Jobs over memory request % | 1.4 | 0 | 2.1 |
| Mean job wall seconds | 161 | 59 | 59 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 5 of 8 active metrics regressed (Estimated Modal $1.865 vs $0.045, $0.0252/job vs $0.0054, CPU 61% vs 129%, mean wall 161 s vs 59 s, jobs over memory 1.4% vs 0%); failed jobs $ ($0.415, 22.3% share vs 18.3% median) and full-suite runs (0) are ok; tokens per verified result insufficient (0 active hours in last 24). Only jobs over memory regressed 2 runs in a row, though falling (2.1% -> 1.4%, 1 of 74 jobs: `ask` on `t3/fix-audit07-ask-mcp-s1-s3`, 7,423 MB on 4,096 MiB, exit 0, $0.033). All four other hourly regressions come from long single-threaded reasoning-eval runs: `t3/fix-p2-audit-findings-m1-m4` ($1.046 across 8 jobs, incl. two `reval` jobs at 1,698 s / 1,152 s and 27% CPU) and `t3/fix-c1-build-eval-checks` (`full` eval 1,158 s, $0.185). Today's traced Modal spend is $6.20 (400 jobs, 119 failed for $2.23) against the $8 hold / $10 cap.
- Daily view (trailing 3 days vs 7-day median): failed-job share regressed 2+ runs running (44.4% vs 29.6%, up from 41.6%); validate p90 still regressed 2+ runs running (81.0 s vs 33.7 s, down from 112.7 s); known-failure share newly regressed (17.2% vs 11.2%). Uncached/output tokens per verified result are insufficient (no new ledger runs in trailing 3 days). Largest opportunity on Modal is stopping failed-job waste ($15.44/wk upper bound, 43.4% of dollars; $2.53/3d repeating known same-base failures), alongside reasoning-eval graph-copy speed (`fb-daaba4d30a1bb6865a1b2734`, awaiting owner).
- Convex spend (`scripts/convex-spend.ts --check`, exit 0): estimated database I/O holds steady at 359 GB, $62 on demand of $120 limit (limit raised in `d7ec9640e3`); 24 Dec PT payload downloads 5.6 GB (publish 1.1 GB, local 1.6 GB, ci 2.9 GB).
- Fork CI on `fork/main`: 10 consecutive green runs through `1ae36cff5a`; `64a75163aa` and `d59725fe85` failed solely in `tests (1)` because `decisionReportCancerFilter.test.ts` was `.ts` instead of `.tsx`; manager landed the rename in `796b0c8408` (`Deploy Convex` and `Secret scan` green, `CI` in progress; scheduled `Search health` green).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `796b0c8408` (`fork/main` head), hosted Convex overview ok (Edition 79, synced 6:10 PM PT, 39,355 claims, 121,105 paper results, 247,975 evidence rows, 77 decision models), `searchClaims` ok (72 KB), `searchEntities` ok (7.5 KB), AI search 0 of 5 fallbacks (1.7–4.3 s, `google/gemini-2.5-flash`; HPV no wrong endpoint).
- Local `main` (`db67a81c6f`) is 72 commits behind `fork/main` (`796b0c8408`), 0 ahead (41 new commits since 2:55 PM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Fri 25 Dec 2:55 AM PT

| Curve, last full hour (1 AM PT) | Value | Median, previous 24 hours (19 active) | 8:55 PM PT run (7 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.022 | 0.113 | 1.865 |
| Failed jobs $ | 0.008 | 0.023 | 0.415 |
| CPU used % | 93 | 113 | 61 |
| Jobs over memory request % | 0 | 0 | 1.4 |
| Mean job wall seconds | 48 | 65 | 161 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 1 of 8 active metrics regressed (1st run, not 2 in a row): failed share of Modal $ (33.8% vs 18.5% median), from a tiny 5-job hour ($0.022 total) with 1 failed dev retry ($0.008 on `t3/reasoning-foundations-semi-formal-onco`, passing 4 min later). All 5 regressions from the 7 PM PT hour resolved back to ok ($0.0044/job vs $0.0057/job, jobs over memory 0%); tokens per verified result insufficient (0 active hours in last 24). Today's traced Modal spend (Fri 25 Dec PT) is $0.10 (27 jobs, 3 failed for $0.01) against the $8 hold / $10 cap; Thu 24 Dec PT finished at $6.51 (471 jobs, 138 failed for $2.31).
- Daily view (trailing 3 days vs 7-day median), unchanged: failed-job share (44.4% vs 29.6%), validate p90 (81.0 s vs 33.7 s), and known-failure share (17.2% vs 11.2%) all regressed 2+ runs running; uncached/output tokens per verified result insufficient (no new ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste ($15.44/wk upper bound, 39% of dollars; $2.53/3d repeating known same-base failures), alongside reasoning-eval graph-copy speed (`fb-daaba4d30a1bb6865a1b2734`, awaiting owner).
- Convex spend (`scripts/convex-spend.ts --no-ci --check`, exit 0): estimated database I/O holds steady at 359 GB, $62 on demand of $120 limit; Fri 25 Dec PT non-CI payload downloads 1.1 GB (publish 0.5 GB, local 0.6 GB).
- Fork CI on `fork/main`: all green on `ec576d78a8` (`CI` `51769187004`, `Deploy Convex` `51769187137`, `Secret scan` `51769187042`, `Argument certificate` `51769187068`) after Editions 80–86 and local-path rejection landed.
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `3e186b9013` (ancestor of `fork/main` `ec576d78a8`, 0 Explorer changes since), hosted Convex overview ok (Edition 86, synced 2:18 AM PT, 39,539 claims, 121,105 paper results, 248,164 evidence rows, 77 decision models), `searchClaims` ok (171 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (2.2–4.1 s, `google/gemini-2.5-flash`; HPV no wrong endpoint).
- Local `main` (`db67a81c6f`) is 103 commits behind `fork/main` (`ec576d78a8`), 0 ahead (31 new commits since 8:55 PM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Fri 25 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT) | Value | Median, previous 24 hours (23 active) | 2:55 AM PT run (1 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.051 | 0.064 | 0.022 |
| Failed jobs $ | 0.009 | 0.012 | 0.008 |
| CPU used % | 113 | 108 | 93 |
| Jobs over memory request % | 0 | 0 | 0 |
| Mean job wall seconds | 41 | 49 | 48 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 of 8 active metrics regressed (all ok; cleared the 1 AM PT failed-share regression, now 18.0% vs 18.5% median; `$0.0039/job` vs `$0.0046/job`); tokens per verified result insufficient (0 active hours in last 24). Today's traced Modal spend (Fri 25 Dec PT) is `$0.25` across complete hours 12 AM–7 AM PT (`$0.31` including partial 8 AM PT, 87 jobs) against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median), unchanged: failed-job share (`44.4%` vs `29.6%`), validate p90 (`81.0 s` vs `33.7 s`), and known-failure share (`17.2%` vs `11.2%`) all regressed 2+ runs running; uncached/output tokens per verified result insufficient (no new ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste (`$15.44/wk` upper bound, 39% of dollars; `$2.53/3d` repeating known same-base failures), alongside reasoning-eval graph-copy speed (`fb-daaba4d30a1bb6865a1b2734`, awaiting owner).
- Convex spend (`scripts/convex-spend.ts --no-ci --check`, exit 0): estimated database I/O ticked up to `363 GB`, `$63` on demand of `$120` limit (was `359 GB` / `$62` at 2:55 AM PT); Fri 25 Dec PT non-CI payload downloads `2.1 GB` (`publish 0.8 GB`, `local 1.2 GB`).
- Fork CI on `fork/main`: `ff730b38dd` green (`CI`, `Deploy Convex`, `Secret scan`); `43611fa472` (Edition 89) passed `Deploy Convex`, `Secret scan`, and `Argument certificate`, with `CI` in progress.
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `ff730b38dd` (ancestor of `fork/main` `43611fa472`, 0 Explorer changes since), hosted Convex overview ok (Edition 89, synced 8:42 AM PT, 39,642 claims, 121,105 paper results, 248,267 evidence rows, 77 decision models), `searchClaims` ok (71.6 KB), `searchEntities` ok (6.1 KB), AI search 0 of 5 fallbacks (1.9–4.3 s, `google/gemini-2.5-flash`; HPV no wrong endpoint).
- Local `main` (`db67a81c6f`) is 122 commits behind `fork/main` (`43611fa472`), 0 ahead (19 new commits since 2:55 AM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Fri 25 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (23 active) | 8:55 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.046 | 0.064 | 0.051 |
| Failed jobs $ | 0.011 | 0.012 | 0.009 |
| CPU used % | 108 | 113 | 113 |
| Jobs over memory request % | 0 | 0 | 0 |
| Mean job wall seconds | 41 | 48 | 41 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 of 8 active metrics regressed (all ok; `$0.0036/job` vs `$0.0044/job` median, failed share `22.7%` vs `18.5%` median); tokens per verified result insufficient (0 active hours in last 24). Today's traced Modal spend (Fri 25 Dec PT) is `$0.75` (`$0.22` failed across 65 runs / 149 jobs / 22 failed) against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median), unchanged: failed-job share (`44.4%` vs `29.6%`), validate p90 (`81.0 s` vs `33.7 s`), and known-failure share (`17.2%` vs `11.2%`) all regressed 2+ runs running; uncached/output tokens per verified result insufficient (no new ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste (`$15.44/wk` upper bound, 39% of dollars; `$2.53/3d` repeating known same-base failures), alongside reasoning-eval graph-copy speed (`fb-daaba4d30a1bb6865a1b2734`, awaiting owner).
- Convex spend (`scripts/convex-spend.ts --no-ci --check`, exit 0): estimated database I/O ticked up to `374 GB`, `$65` on demand of `$120` limit (was `363 GB` / `$63` at 8:55 AM PT); Fri 25 Dec PT non-CI payload downloads `5.0 GB` (`publish 2.0 GB`, `local 2.9 GB`).
- Fork CI on `fork/main`: `2b34d67254` (Edition 98) CI failed (`51855147022`); manager landed the GTN monotonicity fix with Edition 99 in `7990aad952` (`Deploy Convex` and `Secret scan` green; `CI` and `Argument certificate` in progress).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `a98c7e33aa` (ancestor of `fork/main` `7990aad952`, 0 Explorer changes since), hosted Convex overview ok (Edition 99, synced 2:52 PM PT, 39,860 claims, 121,105 paper results, 248,485 evidence rows, 77 decision models), `searchClaims` ok (170.7 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (1.8–4.0 s, `google/gemini-2.5-flash`; HPV no wrong endpoint).
- Local `main` (`db67a81c6f`) is 148 commits behind `fork/main` (`7990aad952`), 0 ahead (26 new commits since 8:55 AM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Fri 25 Dec 8:55 PM PT

| Curve, last full hour (7 PM PT) | Value | Median, previous 24 hours (23 active) | 2:55 PM PT run (1 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.051 | 0.046 |
| Failed jobs $ | 0.000 | 0.008 | 0.011 |
| CPU used % | — | 113 | 108 |
| Jobs over memory request % | — | 0 | 0 |
| Mean job wall seconds | — | 47 | 41 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 regressions (7 PM PT was an idle hour: `$0`, 0 jobs, 0 full-suite runs; tokens per verified result insufficient with 0 active hours in last 24). Today's traced Modal spend (Fri 25 Dec PT) is `$0.99` (`$0.28` failed across 206 jobs / 38 failed) against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median): `known-failure share` (`16.9%` vs `14.7%`) and `validate p90` (`25.6 s` vs `33.7 s`) cleared back to ok; only `failed-job share` (`41.4%` vs `33.0%`) remains regressed (2+ runs running). Uncached/output tokens per verified result remain insufficient (0 ledger runs in trailing 3 days). Largest Modal opportunity is stopping failed-job waste (`$11.59/wk` upper bound, 36.3% of dollars).
- Convex spend (`scripts/convex-spend.ts --no-ci --check`, **exit 1 ALERT**) is the single biggest risk/opportunity: estimated database I/O rose to `389 GB`, `$68` on demand of `$120` limit (up from `374 GB` / `$65` at 2:55 PM PT), pace `0.54 GB/h` against `0.48 GB/h` safe — on course to cross the `$120` limit. Fri 25 Dec PT non-CI payload downloads reached `6.9 GB` (`publish 2.6 GB`, `local 4.2 GB`). Flagged to the continual improvement manager (already tracking `fb-8d3b038faf6568b75858e62c` with a 9:35 PM PT re-check).
- Fork CI on `fork/main` (`d1de74a061`, Edition 104): `Search health` (`51898812018`), `Deploy Convex` (`51881909891`), `Secret scan` (`51881910077`), and `Argument certificate` (`51881909954`) passed; `CI` (`51881909895`) failed (same on Edition 103 `d6feff686f`).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `336a89e31b` (ancestor of `fork/main` `d1de74a061`, 0 Explorer changes since), hosted Convex overview ok (Edition 104, synced 6:10 PM PT, 40,017 claims, 121,105 paper results, 248,642 evidence rows, 77 decision models), `searchClaims` ok (170.7 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (1.8–4.5 s, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Local `main` (`db67a81c6f`) is 155 commits behind `fork/main` (`d1de74a061`), 0 ahead (7 new commits since 2:55 PM PT); asked the continual improvement manager to fast-forward local `main` and pick up this delta.

## Delta, Sat 26 Dec 2:55 AM PT

| Curve, last full hour (1 AM PT) | Value | Median, previous 24 hours (19 active) | 8:55 PM PT run (7 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.049 | 0.000 |
| Failed jobs $ | 0.000 | 0.008 | 0.000 |
| CPU used % | — | 113 | — |
| Jobs over memory request % | — | 0 | — |
| Mean job wall seconds | — | 43 | — |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 regressions (1 AM PT was an idle hour: `$0`, 0 jobs, 0 full-suite runs; tokens per verified result insufficient with 0 active hours in last 24). Only one active hour ran since 8:55 PM PT (Fri 25 Dec 11 PM PT: `$0.23`, `$0.05` failed across 9 runs / 19 jobs / 3 failed on `t3/priority-2b-register-canonical-only-arm`). Fri 25 Dec PT closed at `$1.22` traced (`$0.32` failed, 225 jobs / 41 failed); Sat 26 Dec PT is `$0.00` against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median), unchanged: only `failed-job share` (`41.4%` vs `33.0%`) remains regressed (2+ runs running); all other active daily curves are ok (`billed $4.57/d` vs `$8.27/d`, `billed/traced 1.13`, `typecheck p90 117.4 s` vs `206.7 s`). Uncached/output tokens per verified result remain insufficient (0 ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste (`$11.59/wk` upper bound, 36.3% of dollars).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 1 ALERT**, rising 2+ runs in a row) remains the single biggest risk/opportunity: estimated database I/O rose to `410 GB`, `$72` on demand of `$120` limit (up from `389 GB` / `$68` at 8:55 PM PT), pace `0.75 GB/h` against `0.44 GB/h` safe (up from `0.54 GB/h` vs `0.48 GB/h`). Sat 26 Dec PT recorded `0.0 GB` payload downloads; Fri 25 Dec PT closed at `10.0 GB` (`publish 2.6 GB`, `local 4.2 GB`, `ci 3.2 GB`). The continual improvement manager keeps its Convex publish hold active and re-checks hourly (last checked 2:35 AM PT).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `336a89e31b` (ancestor of `fork/main` `d1de74a061`, 0 Explorer changes since), hosted Convex overview ok (Edition 104, synced Fri 25 Dec 6:10 PM PT, 40,017 claims, 121,105 paper results, 248,642 evidence rows, 77 decision models), `searchClaims` ok (170.7 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (1.7–3.9 s, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Hosted ops feedback: 136 total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), 0 new/updated since 8:55 PM PT; queue 0 pending (`5,636` delivered). Local `main` (`db67a81c6f`) remains 155 commits behind `fork/main` (`d1de74a061`), 0 ahead (0 new commits since 8:55 PM PT under the publish hold).

## Delta, Sat 26 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT) | Value | Median, previous 24 hours (14 active) | 2:55 AM PT run (1 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.052 | 0.000 |
| Failed jobs $ | 0.000 | 0.010 | 0.000 |
| CPU used % | — | 129 | — |
| Jobs over memory request % | — | 0 | — |
| Mean job wall seconds | — | 48 | — |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 regressions (7 AM PT was the 8th consecutive idle hour, 12 AM–7 AM PT: `$0`, 0 jobs, 0 full-suite runs; tokens per verified result insufficient with 0 active hours in last 24). Partial 8 AM PT hour has `$0.0124` traced (`$0.0004` failed across 2 finished runs / 4 jobs / 1 failed on `t3/content-cut`), bringing Sat 26 Dec PT to `$0.01` against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median), unchanged: only `failed-job share` (`41.4%` vs `33.0%`) remains regressed (2+ runs running); all other active daily curves are ok (`billed $4.57/d` vs `$8.27/d`, `billed/traced 1.13`, `typecheck p90 117.4 s` vs `206.7 s`). Uncached/output tokens per verified result remain insufficient (0 ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste (`$11.59/wk` upper bound, 36.3% of dollars).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 1 ALERT**, rising 3 runs in a row) remains the single biggest risk/opportunity: estimated database I/O rose to `462 GB`, `$82` on demand of `$120` limit (up from `410 GB` / `$72` at 2:55 AM PT), pace `1.25 GB/h` against `0.35 GB/h` safe (up from `0.75 GB/h` vs `0.44 GB/h`). Sat 26 Dec PT recorded `0.4 GB` payload downloads (`local 0.3 GB`, `publish 0.1 GB`). Four Explorer SSR searchClaims/reader-counter commits landed on `fork/main` (`35b6981313..8da1ca67cc`) and the continual improvement manager is cutting Consolidated Edition 105.
- Fork CI on `fork/main` (`8da1ca67cc`): `Deploy Convex` (`51969370163`) and `Secret scan` (`51969370545`) passed; `CI` (`51969370288`) failed (same 4 pre-existing tests already tracked by the portfolio and continual improvement managers).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `8da1ca67cc` (equals `fork/main`, 0 Explorer changes behind), hosted Convex overview ok (`tip.published` Edition 105, stats synced Fri 25 Dec 6:10 PM PT, 40,017 claims, 121,105 paper results, 248,642 evidence rows, 77 decision models), `searchClaims` ok (171.0 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (1.7–4.0 s, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Hosted ops feedback: 136 total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), 0 new/updated since 2:55 AM PT; queue 0 pending (`5,646` delivered). Local `main` (`db67a81c6f`) is now 159 commits behind `fork/main` (`8da1ca67cc`), 0 ahead (+4 Explorer commits since 2:55 AM PT); flagged drift, Convex pace rise, and this delta to the continual improvement manager.

## Delta, Sat 26 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (10 active) | 8:55 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.048 | 0.000 |
| Failed jobs $ | 0.000 | 0.009 | 0.000 |
| CPU used % | — | 119.4 | — |
| Jobs over memory request % | — | 0 | — |
| Mean job wall seconds | — | 44.4 | — |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check: 0 regressions (1 PM PT was the 4th consecutive idle hour, 10 AM–1 PM PT: `$0`, 0 jobs, 0 full-suite runs; tokens per verified result insufficient with 0 active hours in last 24). Since 8:55 AM PT, the 8 AM PT hour closed at `$0.0193` (`$0.0004` failed) and 9 AM PT ran `$0.0065` (`$0.0005` failed across 2 runs / 3 jobs / 2 failed on `t3/ed105-ci-fixes`), bringing Sat 26 Dec PT to `$0.0258` (`$0.0009` failed across 5 runs / 8 jobs / 3 failed) against the `$8` hold / `$10` cap.
- Daily view (trailing 3 days vs 7-day median), unchanged: only `failed-job share` (`41.4%` vs `33.0%`) remains regressed (2+ runs running); all other active daily curves are ok (`billed $4.57/d` vs `$8.27/d`, `billed/traced 1.13`, `typecheck p90 117.4 s` vs `206.7 s`). Uncached/output tokens per verified result remain insufficient (0 ledger runs in trailing 3 days). Largest Modal opportunity remains stopping failed-job waste (`$11.59/wk` upper bound, 36.3% of dollars).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 1 ALERT**, reversed from 3-run rise) remains the single biggest risk/opportunity: estimated database I/O fell to `414 GB`, `$73` on demand of `$120` limit (down from `462 GB` / `$82` at 8:55 AM PT), pace `0.70 GB/h` against `0.45 GB/h` safe (down from `1.25 GB/h` vs `0.35 GB/h`). Sat 26 Dec PT recorded `1.0 GB` payload downloads (`explorer-sync 0.5 GB`, `local 0.3 GB`, `publish 0.1 GB`, `ci 0.1 GB`). The `/graph?node=claim:*` SSR `searchClaims` skip landed in `2ad562e3b4` and is live; the continual improvement manager re-checks the Edition 106 hold at 3:00 PM PT.
- Fork CI on `fork/main` (`2ad562e3b4`): `Deploy Convex` (`51987503926`) and `Secret scan` (`51987504045`) passed (`Argument certificate` `51986719058` passed on `91d540af95`); `CI` (`51987504028`) failed solely on the held Edition 106 / hosted site-table updates (0 repo-side failures per continual improvement manager).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `2ad562e3b4` (equals `fork/main`, 0 Explorer changes behind), hosted Convex overview ok (`tip.published` Edition 105, synced Sat 26 Dec 8:57 AM PT, 40,212 claims, 121,105 paper results, 248,838 evidence rows, 77 decision models), `searchClaims` ok (171.0 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (2.1–6.9 s, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant-after-primary-surgery`).
- Hosted ops feedback: 136 total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), 0 new/updated since 8:55 AM PT; queue 0 pending (`5,660` delivered). Local `main` (`db67a81c6f`) is now 168 commits behind `fork/main` (`2ad562e3b4`), 0 ahead (+9 commits `3c21930004..2ad562e3b4` since 8:55 AM PT); flagged drift and this delta to the continual improvement manager.

## Delta, Sat 26 Dec 8:55 PM PT

| Curve, last full hour (7 PM PT) | Value | Median, previous 24 hours (5 active) | 2:55 PM PT run (1 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.092 | 0.019 | 0.000 |
| Failed jobs $ | 0.038 | 0.006 | 0.000 |
| CPU used % | 154.1 | 105.6 | — |
| Jobs over memory request % | 9.5 | 0.0 | — |
| Mean job wall seconds | 41.5 | 28.1 | — |
| Modal $ per job | 0.0044 | 0.0026 | — |
| Failed share of Modal $ (%) | 41.5 | 20.4 | — |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check (`--hours 24 --check`, exit 1): 6 of 9 metrics regressed for the 1st hour (none 2 runs in a row; tokens per verified result insufficient with 0 active hours in last 24). All 8 runs since 2:55 PM PT (`6:59–7:07 PM PT`, `$0.101` total across 26 jobs) were WIP test iterations on `t3/continual-improvement-remove-decision` / `-1` (Phase 1 decision-models removal, already completed); the 2 over-memory jobs peaked at `4.1–4.2 GB` vs `4 GiB` with 0 OOMs. Sat 26 Dec PT total is `$0.127` traced (`$0.045` failed across 15 runs / 34 jobs / 12 failed) against the `$8` hold / `$10` cap.
- Daily view (`--daily --check --no-billing`, **exit 0**): all active daily curves cleared to `ok` — `failed-job share` dropped from `41.4%` to `29.8%` vs `33.0%` median (`traced $2.77/d` vs `$4.63/d`, `known-failure share 13.6%` vs `14.7%`, `typecheck p90 101.6 s` vs `134.6 s`). Largest Modal opportunity is stopping failed-job waste (`$6.48/wk` upper bound, 32.9% of dollars; down from `$11.59/wk`).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 0**): cleared from exit 1 ALERT — estimated database I/O fell to `391 GB`, `$68` on demand of `$120` limit (down from `414 GB` / `$73` at 2:55 PM PT). Sat 26 Dec PT payload downloads remain `1.0 GB` (`explorer-sync 0.5 GB`, `local 0.3 GB`, `publish 0.1 GB`, `ci 0.1 GB`). Per the continual improvement manager's 7:30 PM PT check, live steady-state DB I/O is `0.050 GB/h` (`-97.2%`), while Edition 106 stays held until `projectedUsd` drops below `$110` (currently `$117.71`; next re-check 9:30 PM PT).
- Live site (`onco.jlast.io` and `/ops`): HTTP 200, build `2ad562e3b4` (equals `fork/main`, 0 Explorer changes behind), hosted Convex overview ok (`tip.published` Edition 105, stats synced Sat 26 Dec 8:57 AM PT, 40,212 claims, 121,105 paper results, 248,838 evidence rows, 77 decision models), `searchClaims` ok (171.0 KB), `searchEntities` ok (14.4 KB), AI search 0 of 5 fallbacks (2.4–4.1 s, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Hosted ops feedback: 136 total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), 0 new/updated since 2:55 PM PT; queue 0 pending (`5,682` delivered). Local `main` (`db67a81c6f`) remains 168 commits behind `fork/main` (`2ad562e3b4`), 0 ahead (unchanged since 2:55 PM PT; not re-flagged).

## Delta, Sun 27 Dec 2:55 AM PT

| Curve, last full hour (1 AM PT) | Value | Median, previous 24 hours (6 active) | 8:55 PM PT run (7 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.116 | 0.014 | 0.092 |
| Failed jobs $ | 0.078 | 0.003 | 0.038 |
| CPU used % | 62.3 | 121.1 | 154.1 |
| Jobs over memory request % | 0.0 | 0.0 | 9.5 |
| Mean job wall seconds | 83.2 | 34.4 | 41.5 |
| Modal $ per job | 0.0065 | 0.0030 | 0.0044 |
| Failed share of Modal $ (%) | 67.2 | 24.6 | 41.5 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check (`--hours 24 --check`, exit 1): 6 of 9 metrics regressed, with 5 rising for a 2nd consecutive run (`Estimated Modal $`, `Failed jobs $`, `Failed share`, `Modal $ per job`, `Mean job wall seconds`; `CPU used %` regressed 1st run; `Jobs over memory request %` cleared to `0%`; tokens per verified result insufficient with 0 active hours in last 24). All activity since 8:55 PM PT was `t3/content-cut` verification for Editions 108–109 and Phase 1 decision-models removal; 81% of 1 AM PT failed spend came from a single `reasoning` job exit-137 OOM/timeout (`958 s`, `$0.0635` on 4 GiB), followed in partial 2 AM PT by two `api-export.test.ts` exit-137 OOMs (`$0.0593` on 4 GiB and `$0.0395` on 8 GiB) — the same graph-copy issue awaiting the owner (`fb-daaba4d30a1bb6865a1b2734`). Sat 26 Dec PT closed at `$0.207` traced (`$0.114` failed); Sun 27 Dec PT is `$0.228` traced (`$0.177` failed across 24 jobs / 9 failed) against the `$8` hold / `$10` cap.
- Daily view (`--daily --check`, **exit 0**): all 12 active daily curves remain `ok` (`billed $3.06/d` vs `$5.01/d`, `traced $2.77/d` vs `$4.63/d`, `billed/traced 1.10`, `failed-job share 29.83%` vs `33.0%`, `known-failure share 13.63%` vs `14.7%`, `typecheck p90 101.6 s` vs `134.6 s`). Largest Modal opportunity remains stopping failed-job waste (`$6.48/wk` upper bound, `30.2%` of dollars), alongside reasoning-eval graph-copy speed (`fb-daaba4d30a1bb6865a1b2734`, awaiting owner).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 0**): estimated database I/O fell further to `383 GB`, `$67` on demand of `$120` limit (down from `391 GB` / `$68` at 8:55 PM PT). Payload downloads: Sat 26 Dec PT closed at `1.6 GB`; Sun 27 Dec PT is `1.6 GB` (`publish 0.4 GB`, `local 0.3 GB`, `explorer-sync 0.5 GB`, `ci 0.4 GB`).
- Fork CI on `fork/main`: Edition 109 (`66d96967ee`) passed all four workflows (`CI` `#52086493577`, `Argument certificate` `#52086493635`, `Deploy Convex` `#52086493599`, `Secret scan` `#52086493606`). On Phase 1 decision-models removal (`4defd27e99`), `Deploy Convex` (`#52095598645`), `Secret scan` (`#52095598611`), and `Argument certificate` (`#52095598535`) passed, while `CI` (`#52095598610`) failed (`check` and 7 test shards `2, 4, 5, 9, 10, 14, 15`); owned by the continual improvement manager (3:15 AM PT wake).
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP 200, build `4defd27e99` (equals `fork/main`, 0 Explorer changes behind), hosted Convex overview ok (`tip.published` Edition 109, stats synced Sun 27 Dec 1:14 AM PT, `40,215` claims, `121,105` paper results, `248,841` evidence rows), `searchClaims` ok (`167.0 KB`), `searchEntities` ok (`14.1 KB`), AI search `0` of `5` fallbacks (`1.6–3.5 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant`).
- Hosted ops feedback: `136` total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 8:55 PM PT; queue `0` pending (`5,704` delivered). Local `main` (`db67a81c6f`) is now `175` commits behind `fork/main` (`4defd27e99`), `0` ahead (`+7` commits `755f4959bc..4defd27e99` since 8:55 PM PT); flagged drift, CI `#52095598610` failure, and this delta to the continual improvement manager.



## Delta, Sun 27 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT) | Value | Median, previous 24 hours (9 active) | 2:55 AM PT run (1 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.019 | 0.116 |
| Failed jobs $ | 0.000 | 0.010 | 0.078 |
| CPU used % | — | 108.0 | 62.3 |
| Jobs over memory request % | — | 0.0 | 0.0 |
| Mean job wall seconds | — | 41.5 | 83.2 |
| Modal $ per job | — | 0.0039 | 0.0065 |
| Failed share of Modal $ (%) | — | 56.2 | 67.2 |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check (`--hours 24 --check`, **exit 0**): 0 of 9 metrics regressed (4th consecutive idle hour, `4:00–7:00 AM PT` all `$0` / `0` jobs; the 1 AM PT 5-curve rise cleared; tokens per verified result insufficient with 0 active hours in last 24). Only 3 Modal runs occurred since 2:55 AM PT (`3:00–3:16 AM PT`, all `t3/content-cut` CI fixes, `$0.0185` total, `$0.0104` failed across 8 jobs). Sun 27 Dec PT total is `$0.246` traced (`$0.187` failed across 12 runs / 32 jobs / 15 failed) against the `$8` hold / `$10` cap.
- Daily view (`--daily --check`, **exit 0**): all 12 active daily curves remain `ok` (`billed $3.06/d` vs `$5.01/d`, `traced $2.77/d` vs `$4.63/d`, `billed/traced 1.10` vs `1.11`, `failed-job share 29.83%` vs `33.0%`, `known-failure share 13.63%` vs `14.7%`, `CPU 94.4%` vs `82.5%`, `mem 56.0%` vs `59.5%`, `>90% mem 2.5%` vs `8.6%`, `typecheck p90 101.6 s` vs `134.6 s`). Largest Modal opportunity remains stopping failed-job waste (`$6.48/wk` upper bound, `30.2%` of dollars), followed by speeding up the five slowest test files (`3.3 job hours/wk`).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 0**): estimated database I/O fell to `369 GB`, `$64` on demand of `$120` limit (down from `382 GB` / `$67` at 2:55 AM PT). Sun 27 Dec PT payload downloads are `1.6 GB` (`explorer-sync 0.5 GB`, `publish 0.4 GB`, `ci 0.4 GB`, `local 0.3 GB`).
- CI (`jasonLaster/OnCo`): Phase 1 decision-models removal CI failure (`#52095598610`) was fixed by the continual improvement manager (`559ad47913`, `92f5efa22a`). `CI` (`#52103673157`), `Deploy Convex` (`#52103673199`), and `Secret scan` (`#52103673100`) are all green on `fork/main` tip `063cd857ca`; `Argument certificate` (`#52100504237`, `certified: true`) is green on `92f5efa22a`; `Search health` is green (last 3 scheduled runs).
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP 200, build `92f5efa22a` (ancestor of `fork/main` `063cd857ca`, 0 `packages/convex-explorer/` changes behind), hosted Convex overview ok (`tip.published` Edition 109, stats synced Sun 27 Dec 1:14 AM PT), `searchClaims` (`171.0 KB`) and `searchEntities` (`14.4 KB`) ok, AI search `0` of `5` fallbacks (`1.86–4.56 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Hosted ops feedback: `136` total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 2:55 AM PT; queue `0` pending (`5,709` delivered). Local `main` (`db67a81c6f`) is now `178` commits behind `fork/main` (`063cd857ca`), `0` ahead (`+3` commits `4defd27e99..063cd857ca` since 2:55 AM PT); flagged drift and this delta to the continual improvement manager.

## Delta, Sun 27 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (7 active) | 8:55 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | 0.080 | 0.000 |
| Failed jobs $ | 0.000 | 0.038 | 0.000 |
| CPU used % | — | 114.5 | — |
| Jobs over memory request % | — | 0.0 | — |
| Mean job wall seconds | — | 41.5 | — |
| Modal $ per job | — | 0.0044 | — |
| Failed share of Modal $ (%) | — | 62.0 | — |
| Full-suite runs | 0 | 0 | 0 |

- Hourly check (`--hours 24 --check`, **exit 0**): 0 of 9 metrics regressed (10th consecutive idle hour, `4:00 AM–1:00 PM PT` all `$0` / `0` jobs, plus partial `2:00 PM PT` idle; tokens per verified result insufficient with 0 active hours in last 24). Zero Modal runs occurred since 8:55 AM PT. Sun 27 Dec PT total remains `$0.246` traced (`$0.187` failed across 12 runs / 32 jobs / 15 failed) against the `$8` hold / `$10` cap.
- Daily view (`--daily --check --no-billing`, **exit 0**): all active daily curves remain `ok` (`traced $2.77/d` vs `$4.63/d`, `failed-job share 29.83%` vs `33.0%`, `known-failure share 13.63%` vs `14.7%`, `CPU 94.4%` vs `82.5%`, `mem 56.0%` vs `59.5%`, `>90% mem 2.5%` vs `8.6%`, `typecheck p90 101.6 s` vs `134.6 s`). Largest Modal opportunity remains stopping failed-job waste (`$6.48/wk` upper bound, `32.9%` of dollars), followed by speeding up the five slowest test files (`3.3 job hours/wk`).
- Convex spend (`scripts/convex-spend.ts --check`, **exit 0**): estimated database I/O is `371 GB`, `$64` on demand of `$120` limit (steady vs `369 GB` / `$64` at 8:55 AM PT). Sun 27 Dec PT payload downloads remain `1.6 GB` (`explorer-sync 0.5 GB`, `publish 0.4 GB`, `ci 0.4 GB`, `local 0.3 GB`).
- CI (`jasonLaster/OnCo`): `CI`, `Deploy Convex`, and `Secret scan` are all green on `fork/main` tip `a67928ad76` (and on `0531206093`, `92f90076e5`); `Search health` is green (last 4 scheduled runs).
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP 200, build `a67928ad76` (equals `fork/main`, 0 `packages/convex-explorer/` changes behind), hosted Convex overview ok (`tip.published` Edition 109, stats synced Sun 27 Dec 1:14 AM PT), `searchClaims` (`167.0 KB`) and `searchEntities` (`14.1 KB`) ok, AI search `0` of `5` fallbacks (`2.01–4.07 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `ctdna-detection`).
- Hosted ops feedback: `136` total (`126 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 8:55 AM PT; queue `0` pending (`5,709` delivered). Local `main` (`db67a81c6f`) is now `183` commits behind `fork/main` (`a67928ad76`), `0` ahead (`+5` commits `af7ac632c5..a67928ad76` since 8:55 AM PT); flagged drift and this delta to the continual improvement manager.


## Delta, Tue 29 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (0 active) | 8:53 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | — | 0.000 |
| Failed jobs $ | 0.000 | — | 0.000 |
| CPU used % | — | — | — |
| Jobs over memory request % | — | — | — |
| Mean job wall seconds | — | — | — |
| Modal $ per job | — | — | — |
| Failed share of Modal $ (%) | — | — | — |
| Full-suite runs | 0 | 0 | 0 |

- **Convex spend ALERT (`scripts/convex-spend.ts --check`, exit 1):** estimated billing-period database I/O rose to `429.4 GB`, `$75.88` on demand of `$120` limit (up from `423 GB` / `$75` at 8:53 AM PT), at **`0.493 GB/h` against `0.483 GB/h`** safe pace (projected `$120.93`). The collector filed `fb-c6bed1096b2598ded8c70ab3` (`open`, `high`) at 8:56 AM PT. Payload downloads on Mon 28 and Tue 29 Dec PT are `0.0 GB`; all I/O is live SSR traffic on `onco.jlast.io` (`explorer:searchClaims` `41.7 MB` / `104` calls, `explorer:getEntity` `22.8 MB` / `356` calls, `explorer:getPaperResults` `20.9 MB` / `270` calls at 2:00 PM PT). In the last 20 minutes of Vercel logs (`1,581` requests: `1,359` HTTP `200`, `221` HTTP `429`; `/graph` `1,227`, `/claims` `250`, `/entities` `91`, all `/api/ssr` cache misses), `ClaudeBot/1.0` got `229` HTTP `200` (`allow`), `meta-externalagent/1.1` got `221` HTTP `200` (`allow`) / `149` `429`, and `603` `wafAction: "log"` requests (spoofed Chrome/residential proxies from BR/AR/CO/BD/PY/PK/MX/VE/SA) passed through. Dispatched to the continual improvement manager for Vercel WAF / SSR crawler mitigation (`ClaudeBot`, `meta-externalagent`, `/graph` + `/claims` bot flood) and noted the last manual Convex dashboard reading is 7 days old (`344.7 GB`, Tue 22 Dec 11:03 AM PT).
- Hourly Modal check (`--hours 24 --check`, **exit 0**): 58th consecutive idle hour (`Sun 4 AM–Tue 1 PM PT`, `$0` / `0` jobs, `0` active hours in last 24, `0/9` regressed; `0` full-suite runs). Daily Modal check (`--daily --check --no-billing`, **exit 0**): all active curves `ok` (`traced $0.29/d` vs `$3.23/d`, `failed-job share 45.85%` vs `39.35%`, `known-failure share 18.95%` vs `15.95%`). Largest Modal opportunity remains failed jobs (`$0.92/wk` upper bound, `43.5%` of dollars), dwarfed by the active Convex I/O crawler spend (`~$2.4/day` at `0.493 GB/h` and risk of crossing the `$120` disable cap).
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP `200`, build `a67928ad76` (ancestor of `fork/main` `dfdff277dd`, `0` `packages/convex-explorer/` changes behind), hosted Convex `overview` ok (`tip.published` Edition 109), `searchClaims` (`166.7 KB`) and `searchEntities` (`14.1 KB`) ok, AI search `0` of `5` fallbacks (`2.40–4.24 s`, `ai-gateway`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant` / `clinical`).
- Hosted ops feedback: `137` total (`126 done`, `5 open`, `5 in_progress`, `1 rejected`), `+1` since 8:53 AM PT (`fb-c6bed1096b2598ded8c70ab3`); queue `0` pending (`5,713` delivered). Fork CI: `Trial readout watch` (`#52467323394`) and `Search health` (`#52452341684`) green on `dfdff277dd`. Local `main` (`db67a81c6f`) remains `184` commits behind `fork/main` (`dfdff277dd`), `0` ahead (unchanged since 8:53 AM PT).


## Delta, Tue 29 Dec 8:55 PM PT

| Curve, last full hour (7 PM PT) | Value | Median, previous 24 hours (0 active) | 2:55 PM PT run (1 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | — | 0.000 |
| Failed jobs $ | 0.000 | — | 0.000 |
| CPU used % | — | — | — |
| Jobs over memory request % | — | — | — |
| Mean job wall seconds | — | — | — |
| Modal $ per job | — | — | — |
| Failed share of Modal $ (%) | — | — | — |
| Full-suite runs | 0 | 0 | 0 |

- **Convex spend ALERT RESOLVED (`scripts/convex-spend.ts --check`, exit 0):** `8785992659` (block `ClaudeBot` and `meta-externalagent`, skip broad `searchClaims` on `/claims?claim=*`, raise SSR cache TTL) and `a99503a950` (skip secondary `getEntity` and `getPaperResults` on `/graph?node=result:*` and `entity:*` SSR) landed on `fork/main` and deployed live to `onco.jlast.io`. Rolling 24h DB I/O fell **37%** from `0.493 GB/h` (against `0.483 GB/h` safe, projected `$120.93`, exit 1) to **`0.309 GB/h`** (against `0.555 GB/h` safe, projected **`$97.86`**, `399.7 GB` / `$69.94` on demand of `$120`, **exit 0**). Latest 16.4-min live sample (`7:50–8:07 PM PT`, `1,024` executions) is `0.175 GB/h` (`47.7 MB`, with `explorer:getPaperResults` down from `270` calls / `20.9 MB` to `8` calls / `1.16 MB`). Manager closed `fb-c6bed1096b2598ded8c70ab3` as `done` (`resolvedBy: a99503a950`); loop closed `convex-spend-crawler-pace-dec29` (`STOP`).
- Hourly Modal check (`--hours 24 --check`, **exit 0**): 64th consecutive idle hour (`Sun 4 AM–Tue 7 PM PT`, `$0` / `0` jobs, `0` active hours in last 24, `0/9` regressed; `0` full-suite runs; Tue 29 Dec PT total `$0.00` vs `$8` hold / `$10` cap). Daily Modal check (`--daily --check`, exit 1) flags `failed-job share` (`70.1%` vs `34.9%`) and `known-failure share` (`27.2%` vs `15.5%`) solely as a trailing-window artifact after `Fri 25 Dec` rolled off, leaving only `Sat 26 Dec 4:00 PM PT` (`$0.43` traced, `$0.30` failed) in the 3-day window; zero new Modal runs since `Sun 27 Dec 3:16 AM PT`. Largest remaining Modal opportunity is failed-job waste (`$0.70/wk` upper bound, `48.3%` of dollars), while on the live-cost side the staged Vercel WAF draft (awaiting owner approval) remains the biggest lever to hold Convex spend well below `$120`.
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP `200`, build `a99503a950` (equals `fork/main`, `0` `packages/convex-explorer/` changes behind), hosted Convex `overview` ok (`tip.published` Edition 109), `searchClaims` (`69.9 KB`) and `searchEntities` (`6.0 KB`) ok, AI search `0` of `5` fallbacks (`1.98–5.44 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant-after-primary-surgery` / `efficacy`).
- Hosted ops feedback: `137` total (`127 done`, `4 open`, `5 in_progress`, `1 rejected`; `fb-c6bed1096b2598ded8c70ab3` moved `open` → `done`); queue `0` pending (`5,717` delivered). Fork CI: `CI` (`#52635121676`), `Deploy Convex` (`#52635121599`), `Secret scan` (`#52635121663`), and `Search health` (`#52681673277`) all green on `a99503a950`. Local `main` (`db67a81c6f`) is now `187` commits behind `fork/main` (`a99503a950`), `0` ahead (`+3` commits `8785992659`, `0cd869c960`, `a99503a950` since 2:55 PM PT); flagged drift and this delta to the continual improvement manager.


## Delta, Wed 30 Dec 2:55 AM PT

| Curve, last full hour (1 AM PT) | Value | Median, previous 24 hours (0 active) | 8:55 PM PT run (7 PM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | — | 0.000 |
| Failed jobs $ | 0.000 | — | 0.000 |
| CPU used % | — | — | — |
| Jobs over memory request % | — | — | — |
| Mean job wall seconds | — | — | — |
| Modal $ per job | — | — | — |
| Failed share of Modal $ (%) | — | — | — |
| Full-suite runs | 0 | 0 | 0 |

- **Convex spend (`scripts/convex-spend.ts --check`, exit 0):** overnight SSR fixes (`8785992659`, `a99503a950`) held and dropped rolling 24h DB I/O another **37%** from `0.309 GB/h` (projected `$97.86`) to **`0.194 GB/h`** (against `0.606 GB/h` safe pace, projected **`$83.40`**, `380.4 GB` / `$66.09` on demand of `$120`). Latest 37.0-min live sample (`1:34–2:11 AM PT`, `1,021` executions) is **`0.049 GB/h`** (`30.21 MB`, down from `0.175 GB/h` at 8:55 PM PT); payload downloads `0.0 GB` on Mon 28–Wed 30 Dec PT.
- Hourly Modal check (`--hours 24 --check`, **exit 0**): 70th consecutive idle hour (`Sun 4 AM–Wed 1 AM PT`, `$0` / `0` jobs, `0` active hours in last 24, `0/9` regressed; `0` full-suite runs; Wed 30 Dec PT total `$0.00` vs `$8` hold / `$10` cap). Daily Modal check (`--daily --check`, exit 1) shows the same trailing-window aging artifact (`failed-job share 70.1%` vs `34.9%`, `known-failure share 27.2%` vs `15.5%`; `0` new Modal runs since `Sun 27 Dec 3:16 AM PT`). Largest remaining Modal opportunity is failed-job waste (`$0.70/wk` upper bound, `48.3%` of dollars), while on the live-cost side the staged Vercel WAF draft (awaiting owner approval) remains the main lever if crawler traffic shifts.
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP `200`, build `a99503a950` (ancestor of `fork/main` `dbfccb9cb5`, `0` `packages/convex-explorer/` changes behind), hosted Convex `overview` ok (`tip.published` Edition 109), `searchClaims` (`167.0 KB`) and `searchEntities` (`14.1 KB`) ok, AI search `0` of `5` fallbacks (`2.21–5.12 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant` / `minimal residual disease`).
- Hosted ops feedback: `137` total (`127 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 8:55 PM PT; queue `0` pending (`5,717` delivered). Fork CI: `CI` (`#52682523289`), `Deploy Convex` (`#52682523254`), `Secret scan` (`#52682523292`), and `Trial readout watch` (`#52697686561`) all green on `dbfccb9cb5`. Local `main` (`db67a81c6f`) is `188` commits behind `fork/main` (`dbfccb9cb5`), `0` ahead (`+1` commit `dbfccb9cb5`, the 8:55 PM PT review delta).


## Delta, Wed 30 Dec 8:55 AM PT

| Curve, last full hour (7 AM PT) | Value | Median, previous 24 hours (0 active) | 2:55 AM PT run (1 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | — | 0.000 |
| Failed jobs $ | 0.000 | — | 0.000 |
| CPU used % | — | — | — |
| Jobs over memory request % | — | — | — |
| Mean job wall seconds | — | — | — |
| Modal $ per job | — | — | — |
| Failed share of Modal $ (%) | — | — | — |
| Full-suite runs | 0 | 0 | 0 |

- **Convex spend (`scripts/convex-spend.ts --check`, exit 0):** rolling 24h DB I/O dropped another **23%** from `0.194 GB/h` (projected `$83.40`) to **`0.150 GB/h`** (against `0.631 GB/h` safe pace, projected **`$77.76`**, `373.1 GB` / `$64.62` on demand of `$120`). Latest 25.8-min live sample (`7:50–8:16 AM PT`, `1,014` executions) is **`0.080 GB/h`** (`34.44 MB`); payload downloads `0.0 GB` on Mon 28–Wed 30 Dec PT.
- Hourly Modal check (`--hours 24 --check`, **exit 0**): 76th consecutive idle hour (`Sun 4 AM–Wed 7 AM PT`, `$0` / `0` jobs, `0` active hours in last 24, `0/9` regressed; `0` full-suite runs; Wed 30 Dec PT total `$0.00` vs `$8` hold / `$10` cap). Daily Modal check (`--daily --check`, exit 1) shows the same trailing-window aging artifact (`failed-job share 70.1%` vs `34.9%`, `known-failure share 27.2%` vs `15.5%`; `0` new Modal runs since `Sun 27 Dec 3:16 AM PT`). Largest remaining Modal opportunity is failed-job waste (`$0.70/wk` upper bound, `48.3%` of dollars), while on the live-cost side the staged Vercel WAF draft (awaiting owner approval) remains the main lever if crawler traffic shifts.
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP `200`, build `a99503a950` (ancestor of `fork/main` `181ebb779e`, `0` `packages/convex-explorer/` changes behind), hosted Convex `overview` ok (`tip.published` Edition 109), `searchClaims` (`171.0 KB`) and `searchEntities` (`14.4 KB`) ok, AI search `0` of `5` fallbacks (`2.20–7.19 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `adjuvant` / `minimal residual disease`).
- Hosted ops feedback: `137` total (`127 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 2:55 AM PT; queue `0` pending (`5,717` delivered). Fork CI: `CI` (`#52735226963`), `Deploy Convex` (`#52735226923`), and `Secret scan` (`#52735227108`) all green on `181ebb779e`. Local `main` (`db67a81c6f`) is `189` commits behind `fork/main` (`181ebb779e`), `0` ahead (`+1` commit `181ebb779e`, the 2:55 AM PT review delta).


## Delta, Wed 30 Dec 2:55 PM PT

| Curve, last full hour (1 PM PT) | Value | Median, previous 24 hours (0 active) | 8:55 AM PT run (7 AM PT) |
| --- | ---: | ---: | ---: |
| Estimated Modal $ | 0.000 | — | 0.000 |
| Failed jobs $ | 0.000 | — | 0.000 |
| CPU used % | — | — | — |
| Jobs over memory request % | — | — | — |
| Mean job wall seconds | — | — | — |
| Modal $ per job | — | — | — |
| Failed share of Modal $ (%) | — | — | — |
| Full-suite runs | 0 | 0 | 0 |

- **Convex spend (`scripts/convex-spend.ts --check`, exit 0):** rolling 24h DB I/O dropped another **21%** from `0.150 GB/h` (projected `$77.76`) to **`0.118 GB/h`** (against `0.651 GB/h` safe pace, projected **`$73.84`**, `367.9 GB` / `$63.58` on demand of `$120`). Latest 10.7-min live sample (`2:12–2:23 PM PT`, `1,029` executions) is **`0.162 GB/h`** (`28.90 MB`); payload downloads `0.0 GB` on Mon 28–Wed 30 Dec PT.
- Hourly Modal check (`--hours 24 --check`, **exit 0**): 82nd consecutive idle hour (`Sun 4 AM–Wed 1 PM PT`, `$0` / `0` jobs, `0` active hours in last 24, `0/9` regressed; `0` full-suite runs; Wed 30 Dec PT total `$0.00` vs `$8` hold / `$10` cap). Daily Modal check (`--daily --check --no-billing`, exit 1) shows the same trailing-window aging artifact (`failed-job share 70.1%` vs `34.9%`, `known-failure share 27.2%` vs `15.5%`; `0` new Modal runs since `Sun 27 Dec 3:16 AM PT`). Largest remaining Modal opportunity is failed-job waste (`$0.70/wk` upper bound, `48.3%` of dollars), while on the live-cost side the staged Vercel WAF draft (awaiting owner approval) remains the main lever if crawler traffic shifts.
- Live site (`https://onco.jlast.io/` and `https://onco.jlast.io/ops`): HTTP `200`, build `a99503a950` (ancestor of `fork/main` `b4d4d5282c`, `0` `packages/convex-explorer/` changes behind), hosted Convex `overview` ok (`tip.published` Edition 109), `searchClaims` (`171.0 KB`) and `searchEntities` (`14.4 KB`) ok, AI search `0` of `5` fallbacks (`2.18–5.69 s`, `google/gemini-2.5-flash`; HPV no wrong endpoint; ctDNA `resected` / `efficacy`).
- Hosted ops feedback: `137` total (`127 done`, `4 open`, `5 in_progress`, `1 rejected`), `0` new/updated since 8:55 AM PT; queue `0` pending (`5,717` delivered). Fork CI: `CI` (`#52796412072`), `Deploy Convex` (`#52796412342`), and `Secret scan` (`#52796412083`) all green on `b4d4d5282c`. Local `main` (`db67a81c6f`) is `190` commits behind `fork/main` (`b4d4d5282c`), `0` ahead (`+1` commit `b4d4d5282c`, the 8:55 AM PT review delta).
