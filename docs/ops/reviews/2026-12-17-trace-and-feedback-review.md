# Trace and feedback review, 17 December 2026 (cycle 1)

The first cycle of the standing review described in [continual improvement](../CONTINUAL-IMPROVEMENT.md). It reads
the local Modal traces, the Modal billing report, the public Convex queries, the ingestion ledger and the committed
dashboard snapshot. All dollar figures are estimates from trace summaries unless marked as billed. Times are UTC
unless stated.

## Measured

### Modal spend has fallen about twentyfold, and what remains is full-suite runs

| Window | Billed (`onco-gates`) | Traced estimate | Jobs |
| --- | --- | --- | --- |
| 12 to 13 Dec | $186.83 and $187.91 a day | $185.57 and $133.46 a day | 5,132 and 3,125 a day |
| 16 Dec | $8.87 | $4.50 | 380 |
| 17 Dec (part day) | $9.03 | $5.40 | 88 |

- *Corrected in [cycle 2](2026-12-18-cost-curves.md):* the figures in this table group traces by their
  directory names, which are in local time, eight hours behind UTC. By UTC day, 14 Dec was traced ($70.74 against
  $75.84 billed) and 16 Dec matches billing (1.04). Only 17 Dec has a real gap, explained there.
- 14 Dec was billed $75.84 with no local trace directories, as already recorded. 13 trace directories from 16 Dec have
  no `meta.json`, so a run can still die before it is traced.
- For 16 and 17 Dec the traced estimate is about half of what Modal billed. The per-day attribution is not exact (trace
  directories are named in local time, billing is UTC), so this needs a two-day comparison before it is called a
  pricing error. Until then, treat dashboard Modal dollars after 15 Dec as a lower bound.
- Worker pools now cost $0.08 to $0.23 of Modal per wave (Waves 53 to 77, from trace names). Wave 77 was $0.188 for
  15 jobs, of which 4 failed ($0.070).
- On 17 Dec two full 8-shard Vitest runs on the coordinator cost $1.71 and $1.74, about 64% of the day's traced
  spend, and 15 of their 16 shards exited 1. A single stress file run cost another $0.22.

### Full-suite runs always report false failures

Each of those two runs reported the same 11 package test files as failed before any real failure:

- **9 files in `packages/convex-mirror/src` import `bun:test`.** They run under `bun test` in their package. The root
  Vitest `include` takes `packages/*/src/**/*.test.ts`, so Vitest tries and fails to load them on every full run.
- **2 files in `packages/convex-explorer/src` import `convex/server` or `convex/react`**, which the root install does
  not provide in the Modal snapshot.

Every coordinator therefore triages at least 11 failures that are not regressions. Fixed for the 9 Bun files in the
runner (below). The 2 Explorer files are left to the Explorer's owner.

### One stale span receipt hid an eval

Wave 77 Pool 441 ran `verify-spans.ts --check && eval-corpus-consistency.ts --check` as one job. The span ledger had
three receipts for PMID 35263150 (STELLAR) checked on 12 Dec, before full-text Pool 185 (13 Dec) replaced those spans
with longer full-text passages. The check failed, `&&` skipped the consistency eval, and the worker reported the
failure as pre-existing. Only this one run chained the two checks, so the cost was one skipped eval, not a pattern.

### The public Convex deployment has no operations data

On the public deployment `ops:dashboard` returns empty Modal, token and feedback lists, and `ingestQueue:summary`
reports 0 ledger events and 0 feedback. The queue itself is populated (6,067 papers: 3,871 pending, 1,790 extracted,
406 verified). Feedback has lived in the coordinator's loopback mirror, which was not running during this review.
Four submissions are queued there waiting for it. The committed snapshot (`public/ops-dashboard.json`, generated
16 Dec 15:05) is the newest public view: 80 items done, 2 in progress, 1 rejected, 0 open.

### Token telemetry stops at Pool 432

`docs/ingestion/ledger.jsonl` on this branch has no events for Pools 433 to 441 (Waves 75 to 77). Its last run event
is 16 Dec 15:32. `ops.ts sync-tokens` reads only that file. If those pools were recorded only in the Convex ledger,
token use and cost per verified result for the last three waves are missing from the dashboard. This needs checking
against the coordinator's mirror once it is up.

### Provider comparison (ledger run events since 15 Dec)

| Provider and model | Runs | Failed commands | Minutes a run | Uncached input tokens per verified result | Verified results |
| --- | --- | --- | --- | --- | --- |
| Antigravity, Gemini 4 Neon | 51 | 0.3% | 14.8 | 1,848 | 5,939 |
| Antigravity, Claude Sonnet 5.5 | 6 | 2.0% | 5.7 | 8,226 | 73 |

The Sonnet sample is small (6 runs, 73 results) and its pools differ, so this shows a gap worth measuring on matched
pools, not a verdict. There are no Codex runs in the file ledger since 15 Dec.

### AI claim search falls back on the same queries every time

Five varied claim-search questions, each sent three times to `aiSearch:parseClaimQuery` on the public deployment:
9 of 15 calls used AI Gateway (1.5 to 3.4 s), and 6 of 15 fell back with "AI Gateway reply was not valid JSON".
The failures were deterministic: the same two questions failed all three times.

- "ctDNA minimal residual disease predicting relapse in colorectal cancer after surgery": the fallback set
  `rcb: rcb-any` (residual cancer burden), a filter the question does not ask for.
- "HPV vaccine effectiveness against CIN2+ in Africa": the fallback kept only `signal: efficacy`.

A wrong filter narrows a reader's results without saying so, which is worse than no filter.

The five questions, kept fixed so later cycles compare like with like: "overall survival with pembrolizumab in
triple-negative breast cancer"; "grade 3 or higher neutropenia rates for trastuzumab deruxtecan"; "ctDNA minimal
residual disease predicting relapse in colorectal cancer after surgery"; "hazard ratio for progression-free survival
in EGFR-mutant NSCLC with osimertinib"; "HPV vaccine effectiveness against CIN2+ in Africa".

### Live site

Content pages, `/status/` and `/ask/` serve 200. `/build-id.txt` returns 404, so the ship chain's verify loop and
`scripts/search-health.ts` cannot tell which commit is live. `/admin/ops/` is not deployed yet.

### Tests

- `ingestion-yield.test.ts` is not a current timeout hotspot. It timed out twice in all traces. The largest group of
  timeouts was `gates.test.ts` (61), all on 12 Dec before jobs were resized. None since 15 Dec.
- `proof.test.ts > verifies every bundle against the graph` fails at `44ca43252`: claims `pembrolizumab-asia-efs` and
  `pembrolizumab-asia-os` cite PMID 42743832, which has no paper record. It was introduced by `1256cbe71` (16 Dec).

## Landed in this cycle

| Change | Metric | Before | After |
| --- | --- | --- | --- |
| Refreshed the span ledger entry for PMID 35263150, after confirming all four changed spans word for word in the PMC full text | `verify-spans.ts --check` errors | 3 | 0 |
| | `eval-corpus-consistency.ts --check` | not run (skipped by `&&`) | exit 0, 0 differences |
| `verify-spans.ts --check` now prints the `--pmid … --write` command for stale receipts. `--pmid` takes a comma list | Steps to clear a stale receipt | Read the source of the script | One printed command |
| The coordinator's integrated check list in [the ingestion workflow](../../INGESTION-WORKFLOW.md) gives the span ledger and consistency eval their own jobs, with the rule against `&&` | Checks hidden by another's failure | 1 in Wave 77 | 0 by construction |
| The Modal runner's test listing skips files that import `bun:test` (a change to the shared runner skill, outside this repository) | False failed files in a full run | 11 | 2 |

## Backlog, ranked

| # | Item | Metric | Expected saving |
| --- | --- | --- | --- |
| 1 | Bring the ops mirror up where agents can reach it, or point feedback and sync at the hosted deployment | Feedback items reachable by `ops.ts feedback list` | All triage depends on it; 4 items queued now |
| 2 | Make `sync-tokens` read the Convex ledger when that is the source of record | Pools with token telemetry since Pool 432 | 9 pools (Waves 75 to 77) of yield data |
| 3 | AI claim search: find why two of five questions never parse, and stop the fallback adding `rcb` for "residual disease" | Fallback rate on a fixed question set; wrong filters added | 40% to under 10%; 1 wrong filter to 0 |
| 4 | Run full-suite Vitest only on a commit whose targeted tests pass, and reuse the previous run's receipts for unchanged files | Full-suite runs a day; dollars a day | About $1.70 for each run avoided, about 60% of 17 Dec |
| 5 | Exclude or install the two Explorer test files that need `convex/*` in the root run (Explorer owner) | False failed files in a full run | 2 to 0 |
| 6 | Reconcile traced estimates with billing for two full UTC days | Billed divided by traced | Find the missing half before the dashboard reports it |
| 7 | Write `build-id.txt` in whichever path now deploys the site | Live commit identifiable | Ship verification and search freshness checks work again |
| 8 | Give PMID 42743832 a paper record (resolved and read first) or unwire the two claims | `proof.test.ts` failures | 1 to 0 |
| 9 | Compare Gemini 4 Neon and Sonnet 5.5 on matched pools | Uncached tokens per verified result | Decide routing on evidence |

## Delta, 18 Dec 02:15 UTC

Five of the nine backlog items above landed on PR 571's branch within 30 minutes of being dispatched. Every Modal job
since the last review was targeted: 49 jobs, no full-suite run.

| Curve | Previous | Now | Direction |
| --- | --- | --- | --- |
| Full-suite Vitest runs since last review | 2 on 17 Dec | 0 | down |
| Traced Modal $ for 17 Dec (cumulative) | 5.40 | 5.98 (+0.58 in 32 min) | rising within the day |
| Failed-job $ for 17 Dec | not tracked | 4.64 of 5.98, almost all from the earlier full-suite shards | baseline |
| Failed jobs since last review | n/a | 9 of 49, each a worker's ordinary iteration (a pool 444 validate failure, a pool 445 type error, tracker lint) | flat |
| Ingestion ledger events | 1,026 | 1,056; Pools 433 to 441 rebuilt | up, as intended |
| Ops writes waiting for the hosted store | 4 items | 198 queued writes (104 records, 88 restores, 6 status changes); store not configured | waits on owner |
| onco.cc/build-id.txt | 404 | 404; the build fix is on the branch, not yet deployed | waits on deploy |

Landed: `15f5dbada` (runner refuses full-suite runs), `0e1a597c4` (every build writes `build-id.txt`), `7f7910051`
(one machine-wide ops queue), `414451f95` (paper record for PMID 42743832), `9f34738d1` (ledger rebuilt for Waves 75
to 77; the ledger test now fails when a registered pool has no events), `bf7000c38` (residual-disease searches stop
adding RCB filters). The trend tracker (`scripts/ops-trends.ts`) is still in progress. Wave 78 (Pools 442 to 444) is not
merged yet, so it has no ledger events to check.

Needs the owner: register hosted Convex credentials and deploy the restore operation so the queue drains; deploy so
`build-id.txt` is served.
