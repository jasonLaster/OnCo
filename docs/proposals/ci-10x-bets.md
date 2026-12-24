# CI bets: telemetry first, then 2x to 10x

> **Update (24 December 2026):** By owner decision ("Let's just delete the old site and build step. It's not needed in the new world"), the legacy static Next.js site (`src/app/`, `src/components/`, `next.config.ts`, root `vercel.json`, `a11y.yml`) and the CI `build` job were deleted on branch `t3/delete-old-static-site`. As a result, **T6** (export cost per route), **Q5** (grouping the 172 country page render tests), **B2** (splitting/skipping the static export), and all static-export tuning items are **dropped / moot**. The remaining CI critical path is `build-eval` and the sharded `tests` suite.

Written 24 December 2026 against `1985f369e4`. Proposal only: nothing here has been built. The audit read existing
traces, logs and Git history. It started no CI, Modal or Vitest run and made no Convex call.

## Summary

1. **CI gave almost no signal until today.** GitHub lists 3 successful CI runs on the fork up to `eb4319e53d`, all on
   24 December from 10:43 AM PT. The 721 runs before them in the retained list (from 17 December, 5:46 PM PT) had none.
   Two more have since passed. A red CI blocks nothing: `main` is unprotected, and the only Vercel deployment check is `Deploy Convex functions`.
2. **A green run takes 40 to 44 minutes, nearly all of it two serial jobs**: `build-eval` (11 to 22 minutes) and then
   `build` (26 to 28 minutes, or 20.5 on the newest run, the first with `1985f369e4`). That run saved about 6 minutes in
   `build` and lost them to a slow `build-eval`, so total time did not move. The 16 test shards also wait for
   `build-eval`, though only 4 of 757 test files import the evaluation.
3. **About 60% of test worker time is import, not testing.** 600 of 757 files reload the corpus.
4. **Most pushes cannot change most results.** Replayed over 154 runs, skipping a file whose inputs already passed
   would run 41% of test time on average and 25% on the median push. The only failures it would have hidden were
   15 wall-clock assertions.
5. **The biggest telemetry gap is that identical work varies 2.2x between runs, and nothing records the machine that ran
   it.** Thirteen consecutive evaluations with identical inputs took 610 to 1,337 s. A single before/after timing on
   GitHub cannot establish a 2x gain.

Recommended order: Phase 0 with quick wins Q1 to Q4, then B1 (memoized tests) and B2 (split export). Those form the
base for the 10x bet, X1.

## How to read the numbers

- **Measured** comes from logs or traces. **Replayed** applies a proposed rule to real commits and outcomes.
  **Projected** is arithmetic on measured inputs, and still needs a trial.
- GitHub sample: 158 completed runs, 22 December 3:45 AM to 24 December 11:18 AM PT, 3,445 jobs. Test outcomes come
  from the 154 runs with complete logs (114,770 file results). Per-file timings use the three green runs
  `51646159126`, `51647302976` and `51651421147`.
- Vitest prints a file's test time, not its import time. Each file's total was inferred from completion timestamps on
  two workers. Sums are reliable. A single file's total is approximate.
- "Inputs" means the file's static import closure at `1985f369e4`, plus the Edition and site locks. It misses files
  read at run time and `import.meta.glob`. The 113 test files that read files or run commands were treated as always
  changed unless stated.
- Local Vitest was not run. Swap was at 18 GB, over the local guard's 16 GB limit.

### Common assumptions, checked

| Assumption | Measured |
| --- | --- |
| Typecheck needs 8 to 10 GiB | That predates the Convex cutover. Since 21 December, 287 Modal typechecks had a median peak of 3.9 GB and a maximum of 4.5 GB. The comment in `ci.yml` is stale |
| Typecheck is a bottleneck | It takes 82 s at the median (p90 99 s, n=157) and is not on the critical path |
| Flakiness is a major problem | 17 outcome changes in 91,871 identical-input pairs (0.02%). 13 were wall-clock assertions |
| CI cost is a dollar problem | Standard runners are [free for public repositories](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). The limits are wall time and [concurrent jobs](https://docs.github.com/en/actions/reference/limits) (20 on Free, 40 on Pro) |

## Baselines

### GitHub CI

| Job | n | p50 | p90 | Minutes per run (mean) | Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| `materialize` | 127 | 19 s | 132 s | 0.5 | Fast when the cache is warm |
| `gates` | 158 | 256 s | 313 s | 4.2 | validate 11 s, typecheck 82 s, lint 79 s, freshness 8 s |
| `mirror` | 158 | 190 s | 239 s | 3.2 | `bun test` 103 s |
| `build-eval` | 157 | 831 s | 1,230 s | 14.7 | The evaluation step alone: 748 s p50, 1,364 s max |
| `tests` (16) | 2,524 | 371 s | 583 s | 107.8 | Slowest shard decides |
| `build` | 61 | 1,423 s | 1,733 s | 26.1 | Finished jobs only. 95 others hit the 30-minute limit |
| **Whole run** | 158 | 45 min wall | 54 min wall | **157** | 20% of job time is checkout, install and materialize |

- Queueing is small at the median (7 s) but reached 693 s. One run starts about 18 jobs at once.
- The first failed test job arrives 19.8 minutes after the push at the median (p90 27.8, n=152).
- `build` in run `51651421147`: `build:api` 181 s, compile 26 s, page data 48 s, 66,159 pages 16.0 minutes,
  finalizing 4.5 minutes. `1985f369e4` targets the last two. See [its first run](#latest-run).
- Convex downloads by CI fell from 740 GB on 22 December to 2.4 GB on 24 December, after `54d571ebe1` cached them.
- Other workflows, last 46 to 60 runs: argument certificate 230 s p50, secret scan 58 s, Convex deploy 34 s.
  Accessibility has 4 recent runs and none passed.

### Tests

| Measure | Value |
| --- | ---: |
| Files run by the root Vitest | 757 |
| Worker-seconds per run (all files) | 9,471 |
| Share spent in import, tests, transform | 61%, 38%, 1.5% |
| Files that load the Edition | 600, holding 97% of the time |
| Import per Edition file, p50 and p90 | 6.8 s and 20.8 s |
| Slowest shard, three runs | 607, 500 and 613 s |
| Perfectly balanced 16 shards | 296 s |
| Slowest file (`scripts/search-health.test.ts`) | 277 s |
| 172 `countries/*/render.test.ts` files | 1,048 s, of which 50 s is tests |

A 21 December CPU profile (`20261221-105555-...-2e5f`) shows what repeats: about 7 s to load and Zod-parse the
reasoning slices, including 1.5 s to read and verify the Edition, and 3.3 s to parse the entities. Every isolated file
repeats this for a corpus already pinned by SHA-256.

### Evaluation

One full traced run on Modal (`20261221-212808-...-1a45`, 168 checks) spent 636 s in checks. Three used 54%:
`v4-scale-50-slices` 165 s, `v4-fuzz-impact-locality` 119 s and `v4-e2e-api-live-parity` 62 s. It runs in one process
on a 4-CPU runner.

### Modal

| Measure | Value |
| --- | ---: |
| Trace directories | 4,790 (4,693 Modal, 69 local, 28 with no metadata) |
| Modal runs with no summary | 115 |
| Estimated spend, 11 to 24 December | $493, of which $406 was 11 to 13 December |
| Spend since 21 December | $23.30 over 2,242 jobs. $2.13 on the 23rd, $0.50 so far on the 24th |
| Failed-job share since 21 December | 36% of spend |
| Time to first command, p50 and p90 | 7.7 s and 12.3 s (2,471 runs since 18 December) |
| Snapshot build, p50 and p90 | 43 s and 97 s (39 builds) |
| Exit 137 (memory or a killed sandbox) | 12 jobs in total |

Snapshots and overlays are already cheap. An [earlier scan](#evidence) found Modal bills 1.11 to 1.16 times the traced
estimate. At today's rate, Modal is a feedback-speed question, not a cost one.

### Local

The Mac allows 2 test workers across all worktrees. In 2,859 samples since 23 December, swap was 12.4 GB at the
median, 24.4 GB at the peak and over the 16 GB guard 3% of the time. The guard then refuses local tests. No local run
records its duration or a refusal.

## Phase 0: telemetry to fix first

| | Gap | Evidence | Fix | What it unlocks |
| --- | --- | --- | --- | --- |
| T1 | **Runner speed is invisible.** Hardware is the suspected cause, unproven | Identical evaluations took 610 to 1,337 s. Evaluation and typecheck times in the same CI run have zero correlation (n=60) | Record CPU model, steal time, memory and a 5-second calibration loop in every job | Any trustworthy speed claim |
| T2 | **No per-file import time** | The eval reporter covers about 30 of 757 files, and test time only | Extend `scripts/evals/reporter.ts` to every file: import, tests, heap, worker, input hash | Shard balance, B1, B3 |
| T3 | **The 10 to 22-minute evaluation prints one line** | `runReasoningEval` already has `onProgress`. `build-eval` does not use it | Write one JSON row per check | Q3, B5 |
| T4 | **A timeout is reported as "cancelled"** | All 95 cancelled builds had run the full 30 minutes | Have `check` report `timed out` and time used against the limit. Alert at 80% | Reliability |
| T5 | **Early failures hide later checks** | 19 typecheck failures skipped lint and freshness | Run each gate even if an earlier one failed | Complete failure lists |
| T6 | ~~**Export cost per route is unknown**~~ *(Dropped / moot — 24 Dec: old static site & CI `build` deleted)* | Next prints page counts only | ~~Log route, worker, page count and milliseconds~~ | ~~B2~~ |
| T7 | **No compiler breakdown** | None of the trace logs has `tsc` diagnostics | Add `--extendedDiagnostics`. Add ESLint `--stats` | B4 |
| T8 | **Modal test timings stopped on 17 December** | JSON reports exist only for whole-suite shards. `ops-trends` still names `nested-anchors` slowest at 960 s. It now takes 101 s | Write JSON for named-file jobs and stamp the age of each timing | Correct targets, sized timeouts |
| T9 | **Modal failures lack a cause** | 957 of 1,296 failures since 18 December have neither a failed file nor an error | Classify as assertion, type, data, memory, timeout or infrastructure | Cutting the 36% failed spend |
| T10 | **Some Modal passes may be false** | 25 jobs reported exit 0 through a pipe such as `\| tail`, and 77 ended in a command such as `; echo`. Two passing Vitest jobs contain failures in their logs | Use `pipefail` and compare the exit code with the log | Trust in green |
| T11 | **The Modal typecheck cache has been off since 20 December** | It requires the script to equal `tsc --noEmit`. `92feb1214b` added a prefix. Zero hits in 287 typechecks since | Match the compiler command, and alarm on a run of misses | B4 |
| T12 | **No single cost view** | GitHub minutes, Modal dollars, Convex bytes and Vercel builds are separate or absent | One row per commit and surface | Priorities |
| T13 | **No code-coverage measure, and known holes** | See below | List every test file and which job runs it. Fail on an unowned file | "100% of tests" becomes checkable |

**Tests CI never runs.** These were found by reading the workflows, not by running the tests:

- 30 `*.test.tsx` files in `packages/convex-explorer`, the deployed Explorer. The root glob matches `*.test.ts` only.
- 8 files in `packages/convex-mirror/test/*.test.mjs`, plus `scripts/x-research-monitor.test.mjs`.
- `scripts/ops/test_workstreams.py` and `scripts/reasoning/test_lineage_headers.py`.
- **Type checking for `packages/convex-mirror`.** The root config excludes it and its deploy uses `--typecheck disable`.

**How to measure from now on.** Run old and new code on the same machine, in alternating order. The evaluation's
variation between runs is about 30% of its mean. Unpaired, a 20% gain needs roughly 35 runs per side.

Effort: one to two days for T1 to T8. Cost: seconds per job. Risk: a reporter fault could affect a run, so telemetry
must never change an exit code. Kill rule: drop any field that no decision has used after 14 days, or if the total adds
over 1% to job time.

## Quick wins

Each can be reverted in one commit. "Ready" means it needs no product decision.

| | Change | Measured baseline | Expected | Effort | Status |
| --- | --- | --- | --- | --- | --- |
| Q1 | Start test shards without waiting for `build-eval` | Shards wait 14.7 min on average. First failure at 19.8 min | First failure near 7 min. Tests finish near 13 min, not 25 to 27 | Half a day | Ready |
| Q2 | Reuse the evaluation when its inputs are unchanged | It runs on every push | 41 to 54% of pushes skip it with a strict key, 71 to 82% with an import-closure key (replayed) | 1 day | Ready |
| Q3 | Run evaluation checks in 4 processes | 636 s of checks in one process | About 165 s of checks plus load, near 3x (simulated) | 1 day | Ready after T3 |
| Q4 | Balance shards by measured time | Slowest shard 500 to 613 s | 296 s ideal, about 1.8x on the test stage (simulated) | Half a day | Ready after T2 |
| Q5 | ~~Group the 172 country page tests into about 8 files~~ | 1,048 worker-s for 50 s of tests | ~~Saves about 940 worker-s, 10% of the suite~~ | — | **Dropped / moot** (24 Dec: 173 country render tests deleted with old site; data checks preserved in `src/lib/country-dives.test.ts`) |
| Q6 | Run the unowned tests above | 41 test files and one package's types unchecked | Coverage rises. CI gets slightly slower | 1 day | Ready to report. Require each once green |
| Q7 | T4, T5, T8 and T11 | See Phase 0 | Truthful results | 1 day | Ready |

All use free runners. Q4, Q5, B1 and B3 remove overlapping time, so their gains do not multiply.

How each is measured, kept safe and stopped:

- **Q1.** *Measure:* push to first failure, and push to last shard. *Safety:* the four importing files, plus
  `nested-anchors` and `a11y`, which load pages dynamically, stay in a job that waits. Every other shard sets a flag that
  makes the evaluation loader throw. Extend `gates-parity.test.ts` to prove the groups cover every file exactly once.
  *Kill:* any missing file, or queueing removes half the gain.
- **Q2.** *Measure:* hit rate and minutes saved. *Safety:* start with the strict key (all non-test source, both locks, the
  package lock and Node version). Move to the closure key only once files read at run time are declared. Keep the
  producing commit in the receipt and stamp the current one separately. Recompute one hit in 20 and nightly. *Kill:* one
  mismatch.
- **Q3.** *Measure:* paired serial and parallel runs on one machine. *Safety:* `runReasoningEval({ only })` already
  selects checks. The merged IDs must equal the full list, once each. Run `v4-scale-50-slices` alone, because it
  asserts how its own timing scales. *Kill:* results differ from serial, ignoring printed durations, or memory passes
  14 GB.
- **Q4.** *Measure:* slowest shard divided by the mean. *Safety:* unknown files get the p90 time, and Q1's coverage check
  applies. *Kill:* still over 1.3 after 20 runs.
- **Q5.** *Measure:* worker-seconds for these pages. *Safety:* every country and assertion stays a named test. Compare
  test names before and after. *Kill:* the count falls, or one country's failure hides another's.
- **Q6.** *Measure:* unowned test files, target zero. *Risk:* they may fail today, since nobody has been running them.
  Fix the cause rather than excluding them. *Kill:* none. Move a slow one to its own job.
- **Q7.** *Measure:* the counts in the Phase 0 table. *Risk:* an ungated later step adds up to 90 s to a failing job.
  *Kill:* any change to which failures turn CI red.

**Needs review:** `eval-v10` and `eval-v11` assert that they finish within 15 s of wall time. On slow runners they
failed at 15.9 to 22.5 s with unchanged inputs, causing 13 of the 17 outcome changes. Keep the limits. Use T1's
calibration to separate a slower machine from slower code, or count operations.

## Structural bets, 2x to 4x

Ranked by expected value.

### B1. Memoize test results by input hash

Skip a file only if the same file, with byte-identical inputs, has already passed. Failures always rerun.

- **Baseline:** 9,471 worker-seconds on every push, including pushes that touch only `docs/`. Of 725 push-to-push
  diffs, 226 changed no root code or lock.
- **Expected (replayed, n=149 after warm-up):** 41% of worker time on average (2.4x less) and 25% on the median push
  (4x less). Tracking the runtime reads of the 113 file-reading tests would improve this to 30% and 12%.
- **Soundness:** of 2,898 failing file results, the conservative rule would have skipped 15, all from `eval-v10` or
  `eval-v11`. Without the always-run rule it would also have hidden 15 failures in `designTokens.test.ts` and 1 in
  `eval-v4-surfaces-stress.test.ts`, which read files at run time. That is why the rule is required.
- **Measure:** worker-seconds run, hit rate, and disagreements between predicted and actual results.
- **Effort and cost:** 3 to 5 days, after T2. Uses the existing free cache.
- **Risk:** an undeclared input. First run in shadow: execute everything and record what would have been skipped. Then
  run the whole suite uncached nightly and on every lock, config or dependency change. `main` keeps a pass receipt for
  every file.
- **Kill rule:** one shadow disagreement not explained by a wall-clock assertion stops the rollout. Also stop if the
  mean saving is below 1.5x over 50 pushes.

### ~~B2. Split the static export, and skip it when nothing it reads changed~~ *(Dropped / moot — 24 Dec 2026)*

> **Dropped / moot (24 December 2026):** The old static Next.js site and the CI `build` job were deleted by owner decision. No static export runs in CI.

- **Baseline:** 20.5 minutes on the newest run (n=1), of which 66,159 pages took 13.7 on 6 workers. The four green runs
  before it took 26 to 28 of the 30 minutes allowed. 95 of 156 started builds in the sample hit that limit.
- **Expected:** four page groups on four runners cut `build` to about 10 minutes (2x, projected). On top of that, 66
  to 69% of pushes changed no build input by import closure (replayed). A strict key covering all source, scripts,
  `public/` and `docs/` skips only 16 to 24%, so the wider saving depends on T6 and a verified input list.
- **How:** each runner sets a group number, and `generateStaticParams` returns only that group's pages. Balance groups
  with T6.
- **Why it is safe to split:** this export only verifies. The fork never deploys it.
- **Measure:** slowest group, total runner-minutes, and the merged page list and hashes.
- **Effort:** 3 to 5 days. Free runners, though each group repeats about 4 minutes of setup and API generation unless
  those files are shared.
- **Risk:** a page in no group. A final job must match the union against the full route list with no duplicates. Run
  one unsplit export nightly.
- **Kill rule:** any missing or different page, or less than 1.5x wall gain over 10 paired runs.

### B3. Load the corpus once, not once per file

Two parts, separately measured:

1. **Shared modules.** 473 files have no mocks, environment changes, fake timers or globals. Run them with
   `isolate: false`.
2. **Pre-parsed corpus.** Save the validated, parsed corpus beside each Edition and load that. Full Zod validation still
   runs once per Edition in `validate`.

- **Baseline:** 5,857 worker-seconds of import per run. About 3,390 of that is repeated corpus loading, counting at most
  9 s per file.
- **Expected (projected):** part 1 alone removes 1,908 worker-seconds (1.25x). Removing all the repeated loading gives
  1.56x across the suite. For one focused test it could be 2x to 4x, which matters most to agents. **This is not a 10x
  bet by itself.**
- **Measure:** T2 import time, peak memory and single-file time, on the same machine.
- **Effort:** 2 days for part 1, 4 to 6 for part 2.
- **Risk:** state leaking between files. Run each file isolated and shared, in three random orders, and compare. Freeze
  the shared corpus in tests. Bind the snapshot to the Edition, schema and Node versions, and to a hash.
- **Kill rule:** any order-dependent result returns that file to isolation. Stop part 2 if loading is not at least 2x
  faster, or a deep comparison with the parsed original differs.

### B4. TypeScript 7

- **Baseline:** TypeScript 5.9.3 takes 82 s in CI (n=157) and 125 s on Modal (n=287, including setup). It covers 2,797
  files, 29 MB of source and 4 MB of imported JSON.
- **Expected:** Microsoft [reports 8x to 12x](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) on
  full builds. A cautious 4x gives about 20 s. **CI wall time will not change**, because gates are not the critical
  path. The gain is for agents and laptop memory.
- **Measure:** `--extendedDiagnostics` on the same machine, and identical error lists.
- **Effort:** 1 to 2 days. Install version 7 beside 5.9.3, since it has no stable JavaScript API for typescript-eslint.
- **Risk:** changed defaults such as `types`. Run both until 20 commits and a set of planted errors agree.
- **Kill rule:** any error found by 5.9 and missed by 7, or under 2x.
- **Typecheck cache:** repair T11, but expect little. On 19 December hits took 203 s, no faster than uncached runs. That
  was before the cutover, so measure it again. Remove it if it saves under 25%.

### B5. Fix the three slowest evaluation checks

- **Baseline:** 345 of 636 s (one run). After Q3, the largest check sets the floor at 165 s.
- **Expected:** a 3x gain in these three brings the parallel evaluation to about 100 s (projected).
- **Measure:** T3 rows and operation counts. **Effort:** 2 to 3 days, starting with a CPU profile.
- **Risk:** weakening a check. Keep the same samples, sizes and repeats, and plant one fault per check to prove it still
  fails.
- **Kill rule:** any changed result or reduced sample, or under 1.5x after two days.

### B6. Keep `main` green

- **Baseline:** 148 of 154 runs had a failing test file. Across the last 40 failing runs, 54 new failing tests
  appeared, and 11 pushes added failures while `main` was already red. Excluding the two timing files, 28 of 35 newly
  failing file events arrived with an Edition or site lock change.
- **Expected:** catch up to 80% of new failures before landing. The 53 files that ever failed cost 1,735
  worker-seconds, about 4 minutes on 8 workers.
- **How:** run every Edition-reading invariant on a candidate Edition before its lock lands. Page the owner thread on
  the first red push, naming the new failures only.
- **Do not** rely on recently failed files. Replayed forward, that catches only 16 of 32.
- **Measure:** share of green pushes and minutes from red to green. **Effort:** 2 to 3 days.
- **Risk:** slower Edition cuts. A Modal run would need budget and approval for its scope.
- **Kill rule:** revise if it catches under 60% of lock-related failures over 10 cuts, or adds over 10 minutes per cut.
- **Owner decision:** whether red CI should block production deploys. That is release policy, so it is not assumed here.

## Architectural bets, 10x

### X1. Verify by content, not by push

Extend Q2, B1 and B2 to every check. Each unit (test file, evaluation check, page group, typecheck, lint, validation)
has a hash of its inputs and a receipt of its last pass. `check` turns green when every unit in the full list
has a valid receipt, whether made now or earlier.

- **Baseline:** 40 to 44 minutes and about 157 runner-minutes per run, whatever changed.
- **Expected (projected):** the median push finishes in about 4 to 6 minutes, 7x to 10x faster. This needs the wider
  import-closure key for `build` in B2. With the strict key, most pushes still pay for the export. Average runner-minutes
  fall about 3x to 4x. **A push that moves the Edition does not get 10x**, because it touches 97% of test time. That
  needs X2.
- **Measure:** p50 and p90 wall time split by change type, hit rate, and disagreements in uncached runs.
- **Effort:** 2 to 3 weeks after B1 and B2. Watch the 10 GB cache limit. It holds 3 GB now.
- **Risk:** a wrong hit gives a false green. Hash the tools as well as the sources. Only `main` may write receipts, and
  pull requests may only read them. Run everything uncached each night, and recompute a random 5% of hits on each push.
- **Kill rule:** one confirmed false green disables reuse for that unit type until its inputs are fixed. Stop if median
  wall time is over 10 minutes after 100 pushes.

### X2. Check only the records an Edition changed

- **Baseline:** 37 of 725 pushes moved the Edition lock and re-ran everything over 276,444 rows. These are also where
  most new failures come from.
- **Expected:** up to 10x on the row-level part of an Edition push, if a cut changes under 10% of rows. **That share has
  not been measured.** Measure it first, along with how much time goes to row-local checks.
- **How:** split invariants into row-local, neighbourhood and whole-corpus. Memoize the first two by row revision and
  always run the third.
- **Measure:** invariant seconds per changed row, and agreement with the full run.
- **Effort:** 3 to 4 weeks, after X1. **Risk:** calling a global rule local. Prove each one by altering random rows and
  comparing with the full check.
- **Kill rule:** do not start if under 50% of Edition-push time is row-local. Stop on any missed violation.

### X3. A corpus that loads in under a second

- **Baseline:** 6.8 s median import and 20.8 s at p90, and a two-worker limit on the Mac because of memory.
- **Expected:** 10x faster start for a focused test, and more than two local workers within the same memory. This is the
  least certain bet here.
- **How:** an indexed file, read record by record and shared between processes, instead of three JSON files totalling
  299 MB parsed in full.
- **Measure:** time to first assertion and summed memory across workers. **Effort:** a 3-day trial, then 2 to 3 weeks.
- **Risk:** the graph code expects ordinary in-memory objects, and whole-corpus tests may gain nothing.
- **Kill rule:** end the trial if ten representative tests do not start at least 5x faster, or a full scan is over 20%
  slower.

## What not to do

| Idea | Why not |
| --- | --- |
| More test shards | About a quarter of shard job time is already setup and idle workers, and the slowest file needs 277 s alone |
| Persist Vitest's transform cache in CI | Transform is 1.5% of time |
| Automatic test retries | Flakes are 0.02%. Retries would hide real failures |
| Tune Modal snapshots | First command starts in 7.7 s |
| Larger GitHub runners | They are [billed even for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Fix repeated work first |
| Raise the 30-minute limit | It hides the growth. T4 should warn before the limit |

## Sequence and targets

| Stage | Work | Green push, wall time | Evidence |
| --- | --- | ---: | --- |
| Today | | 40 to 44 min | Measured, n=5 |
| Week 1 | T1 to T8, Q1 to Q7 | 22 to 28 min, first failure near 7 min | Projected |
| Weeks 2 to 3 | B1 in shadow, B2, B3 part 1, B4, B6 | 11 to 16 min | Projected |
| Weeks 4 to 6 | X1 | 4 to 6 min median. Edition pushes 11 to 16 min | Projected |
| After | X2 and X3, if their first measurements pass | Edition pushes under 8 min | Unproven |

Report p50 and p90 separately for code, docs-only and Edition pushes. A blended average would hide the slow case.

## Latest run

Run `51659489344` is the first with `1985f369e4`, which moves `api/v1` aside during `next build`, raises static workers
from 4 to 6 and lets `build:api` run 4 tasks at once instead of 3. It passed.

| | Green run `51651421147`, before | `51659489344`, after |
| --- | ---: | ---: |
| `build` job | 26.4 min | 20.5 min |
| `build:api` | 181 s | 133 s |
| Static pages | 16.0 min | 13.7 min |
| Finalizing | 4.5 min | 1.8 min |
| `build-eval` | 15.8 min | 22.0 min |
| Whole run | about 43 min | 43.5 min |

All three build gains are in steps the commit changed. The finalizing gain is the clearest. The exact sizes are uncertain
with one run each, given how much runners vary. The last 2% of pages took 2.4 of the 13.7 minutes, so a
few slow routes still leave workers idle at the end. T6 would name them.

## Evidence

- GitHub runs named above, on `jasonLaster/OnCo`. Read with `gh run list`, the jobs API and downloaded logs.
- Modal traces under `~/.onco-modal/traces/`. Costs use the runner's own list-price formula, which also fills in jobs
  from before it recorded `est_usd`.
- Import closures came from an esbuild metafile without running any code. Replays used Git tree hashes.
- The billed-against-traced ratio is from `~/onco-evals/efficiency/scan1-modal.md` (19 to 21 December), not re-measured.
- Scripts and raw tables: `~/onco-evals/ci-10x-bets-2026-12-24/evidence/`.
