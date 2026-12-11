---
name: onco-modal-runner
description: Run OnCo's CPU- and memory-heavy work — validate, typecheck, lint, the full vitest suite in shards balanced by measured time, or any long tsx script such as a data migration — on Modal sandboxes started from a cached snapshot of the repository, and trace every run locally under ~/.onco-modal/ for later analysis. Use when an OnCo agent or worktree needs the gates, when tsc runs out of memory, when the suite is slow or times out under load from other worktrees, or when asked to offload OnCo compute to Modal or to analyse past runs.
---

# OnCo work on Modal, traced locally

A laptop running several OnCo worktrees at once runs out of room: `tsc` runs out of memory, and the whole-page
render tests hit their 120-second guards because of contention, not the code. This skill moves that work to Modal
sandboxes, each with its own CPUs and memory, and keeps a local trace of every run.

The runner is `scripts/onco_modal.py` next to this file: `.claude/skills/onco-modal-runner/scripts/onco_modal.py`
in the repository, or `~/.claude/skills/onco-modal-runner/scripts/onco_modal.py` for a user-level install. It is a
`uv run --script` file with Modal pinned inline. It needs `uv` and a Modal token (`modal token new` writes
`~/.modal.toml`); nothing else, and no repository secret.

## Commands

```sh
R=.claude/skills/onco-modal-runner/scripts/onco_modal.py   # or the ~/.claude path

# All gates: validate, typecheck, lint, and vitest in 8 time-balanced shards, each in its own sandbox at once
$R run --worktree "$PWD" --gates all --label "why this run"

# Only some gates
$R run --worktree "$PWD" --gates typecheck,lint

# Any heavy command, with files copied back into the trace (never into the worktree)
$R run --worktree "$PWD" --cmd "dedupe=npm run -s dedupe > /repo/dedupe.txt" --pull dedupe.txt

# The same jobs on the laptop, traced the same way: a baseline, or a check that a remote failure is real
$R run --worktree "$PWD" --where local --cmd "ask=npx vitest run src/lib/ask.test.ts"

$R report            # one line per run: total, slowest job, upload size, laptop load at start
$R show <run-id>     # per-job table (actual against estimated shard time) plus the slowest test files
$R timings           # the per-file test durations sharding uses; --rebuild re-reads every trace
$R base --list       # cached repository snapshots
```

The runner exits non-zero if any job fails, and prints the last 25 lines of each failing job's log.

## How a remote run starts fast

1. **Dependency image**: Node 22 with `npm ci`, built once per `package.json` + `package-lock.json`.
2. **Repository snapshot**: a sandbox from that image gets `git archive <commit>` (committed files only, so all
   of `src/data`) and is saved with `snapshot_filesystem`. Built once per commit, about a minute; listed in
   `~/.onco-modal/bases.json`, kept by Modal for 30 days.
3. **Each run** picks the cached snapshot with the fewest files differing from the worktree, uploads only those
   files (uncommitted edits and allowed untracked files included) and deletes the ones removed since. If more than
   `--rebase-after` files (400) differ, it snapshots HEAD first. Every sandbox then starts in under a second.

## How tests are sharded

`--shard=i/n` splits by file count, so one shard can draw every slow file (300 s against about 120 s in the first
run). Instead the runner lists the test files itself (the `include` globs of `vitest.config.ts`), and assigns them
longest-first to the shard with the least estimated time, using `~/.onco-modal/test-timings.json`. That file is
updated from every run's vitest JSON report, smoothed half-and-half with the previous figure. A file with no timing
costs the median. Each shard runs `vitest run` with its files as absolute paths: vitest matches a filter as a
substring of the path, so a relative path could also match a longer one in `packages/`.

## What leaves the laptop

- For a snapshot: committed files at that commit, from `git archive`.
- For a run: tracked files that differ from the snapshot, as they are on disk, and untracked files only under
  `src/ scripts/ packages/ mcp/ docs/ public/ tests/`. Other untracked files stay behind and are listed under
  `untracked_skipped` in `meta.json`. Check that list once per new worktree.
- Never point it at anything holding patient data or private material. AGENTS.md forbids copying that into the
  repository, and uploading it to Modal is worse. Scratchpad files never go: they are not in the worktree.

## Results are a check, not a ship

- A remote pass is evidence for an agent's own loop and for a pull request. It does not replace the gates that
  `scripts/ship.sh` runs. Changing the ship chain to use this is a decision for the owner.
- `--pull` copies outputs into `~/.onco-modal/traces/<run>/pulled/<job>/`. Read them, then copy what you mean to
  keep into the worktree yourself.
- Treat a remote failure as real until a local run of that one file says otherwise. In the first runs every
  remote failure reproduced locally with identical numbers.
- Node 22 by default, to match `.github/workflows/ci.yml`. Pass `--node 26` to match a newer laptop.

## The trace

`~/.onco-modal/traces/<YYYYmmdd-HHMMSS>-<branch>-<where>-<id>/`

| File | Contents |
| --- | --- |
| `meta.json` | worktree, branch, HEAD, laptop load, snapshot used, files uploaded and deleted, shard estimates, jobs |
| `events.jsonl` | timestamped start and end of each phase: base, sandbox, overlay, command, pull |
| `summary.json` | per job: exit, wall time, estimated time, sandbox start, overlay time, CPU seconds, peak memory |
| `jobs/<job>.log` | full output |
| `vitest/<shard>.json` | vitest's JSON report: per-file and per-test durations |

Questions the traces answer: where the time goes (snapshot, sandbox start, overlay, command), whether the shards
finished together, which files dominate, how much memory `tsc` needs, and remote against local time under load.

## Defaults

| Job | CPU | Memory | Note |
| --- | ---: | ---: | --- |
| validate | 2 | 8 GiB | |
| typecheck | 4 | 24 GiB | `NODE_OPTIONS=--max-old-space-size=16384` on every job |
| lint | 4 | 16 GiB | |
| vitest shard | 8 | 32 GiB | `--maxWorkers` is set to the CPU count: in a container `os.cpus()` reports the host's cores |
| `--cmd` | 8 | 32 GiB | change with `--cpu` and `--memory` |

`SLOW_TEST_MS=600000` and 600-second test and hook timeouts are set, as in the ship chain and CI.

## Measured (December 2026)

All on one worktree (476–481 test files), 11 December 2026.

| Run | Sandbox start | Upload | Tests, end to end | Slowest shard | Shards |
| --- | ---: | ---: | ---: | ---: | --- |
| Whole worktree per run, `--shard=i/4` | 53–55 s | 136 MB | 368 s | 300 s | 114–300 s |
| Snapshot, first timed split (6) | 0.3 s | changed files only | 396 s | 389 s | 101–389 s |
| Cost model + seeded vitest cache (6) | 0.6 s | changed files only | 289 s | 286 s | 154–286 s |
| Same, 14 s per file, 8 shards (default) | 0.5 s | changed files only | 239 s | 234 s | 102–234 s |

- Building a snapshot: about 63 s, once per commit. The dependency image: about 75 s, once per lockfile.
- validate 14 s; typecheck 120–136 s with a peak of 5 GB; lint 130–189 s.
- What the traces showed, and the fixes they led to:
  - Vitest's per-file times leave out import and transform, which are about half of every shard's time. A
    multi-file shard is CPU-bound at 12–16 s per file, so `--per-file-s` defaults to 14.
  - A fresh sandbox has no vitest results cache, so a slow file can start last: `search-health.test.ts` (119 s)
    started at 264 s. The runner now writes that cache from the timings, and slow files start first.
  - The floor is the slowest single files (`nested-anchors`, `a11y`, `ask`, `search-health`, `record-sections`):
    120–170 s each, and they vary from run to run. Beyond 8 shards little is gained.
