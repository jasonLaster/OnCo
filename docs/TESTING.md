# Testing OnCo

GitHub Actions runs continuous integration (CI). Agents use Modal for checks that load the corpus or
render many pages. The release script runs its own gates. A pass in one place does not establish a pass
in the others.

## Choosing a check

Run commands from the repository root. For a focused change, start with the test that exercises it.
The [eval registry](evals/README.md) lists the fixtures, thresholds and limits of individual checks.
The root [package scripts](../package.json) define the wider gates.

| Command | What it runs |
| --- | --- |
| `npm run validate` | `tsx scripts/validate.ts` checks the corpus. |
| `npm run typecheck` | `tsc --noEmit` checks TypeScript. |
| `npm run lint` | `eslint` checks the source. |
| `npm test` | `vitest run` runs the configured suite. Agents name the files instead: `npx vitest run <files>`. See [Targeted tests only](#targeted-tests-only). |
| `npm run freshness:check` | `tsx scripts/freshness.ts --check` writes the review report and checks the critical overdue limit. `npm run freshness` only produces the report. |
| `npm run build` | `npm run build:api` generates the API, indexes and reports before `next build` exports the site. |
| `bun test packages/convex-mirror/src/` | Runs the Bun test suite for the Convex mirror, ops, evidence, shadow-sync, explorer-sync and edition-cutover CLIs (`bun run test` inside `packages/convex-mirror/`). |
| `bun run test` (in `packages/convex-explorer/`) | Runs the standalone Convex Explorer Vitest suite (`packages/convex-explorer/package.json`). |

[vitest.config.ts](../vitest.config.ts) includes `src/**/*.test.ts`, `scripts/**/*.test.ts` and
`packages/*/src/**/*.test.ts`. Its default test timeout is 30 seconds. A file can set its own guard.

## GitHub Actions

[ci.yml](../.github/workflows/ci.yml) runs on pull requests and pushes to `main`. The `gates` and
`build` jobs run independently on Ubuntu with Node 22 and `npm ci`. The final `check` runs even if a
dependency fails or is cancelled. Both jobs must succeed.

The gates job runs validation, type checking and lint in order, then runs these checks.

```sh
SLOW_TEST_MS=600000 npx vitest run --maxWorkers=2 --testTimeout=600000 --hookTimeout=600000
FRESHNESS_LIMIT=25 npx tsx scripts/freshness.ts --check
```

The build job runs `npm run build`. The freshness limit counts critical overdue records and calendar
events. The [trial prose ratchet](../scripts/reasoning/check-freshness-ratchet.ts) separately compares
trial wording with later results. A deadline check cannot detect that mismatch.

## Targeted tests only

By the owner's decision of 18 December 2026, agents run only the test files a change touches, never the
whole Vitest suite. On 17 December two whole-suite runs on Modal cost an estimated $1.71 and $1.74,
64 per cent of that day's traced Modal spend, and 15 of their 16 shards failed, mostly on failures already
known on a clean commit. CI still runs the whole suite on every pull request; that run is the check of
everything else.

The Modal runner enforces the rule. It refuses `--gates vitest`, and any `--cmd` that runs `vitest`,
`vitest run`, `npm test` or `npm run test` without naming a test file or a directory below `src/`, `scripts/`
or `packages/`. A filter of `.`, `src`, `scripts` or `packages`, or a bare word that only matches part of a
path, counts as the whole suite. The refusal comes before any sandbox starts, exits 4 and prints one line
saying how to name the files. `--gates all` runs validation, type checking and lint. Only the owner approves
a whole-suite run, by setting `ONCO_FULL_SUITE_APPROVED=1` for that run, and the runner records the
override in the trace's `meta.json`. An agent never sets it. On a Mac, [vitest-local-guard](../scripts/vitest-local-guard.ts) and [local-worker-guard](../scripts/local-worker-guard.ts)
refuse broad runs, heavy whole-corpus/render tests (`gates.test.ts` and the five render tests below),
explicit `--maxWorkers` above 2, and concurrent local runs beyond the machine-wide cap of 2 workers across
all worktrees (shared between Vitest and corpus-loading `tsx` scripts) or when macOS swap exceeds 16 GB.

## Running checks on Modal

The agent runner lives **outside this repository** in `~/.claude/skills/onco-modal-runner/`.
Use the [ingestion workflow](INGESTION-WORKFLOW.md) and that skill's `SKILL.md` for setup. Invoke it
with `uv` from the worktree being tested. Choose the focused command or the wider gates as needed.

```sh
R=~/.claude/skills/onco-modal-runner/scripts/onco_modal.py
uv run --script "$R" run --worktree "$PWD" --cmd "ops=npx vitest run src/lib/ops-dashboard.test.ts scripts/ops-snapshot.test.ts"
uv run --script "$R" run --worktree "$PWD" --gates all
uv run --script "$R" run --worktree "$PWD" --dry-run --gates all --cmd "t=npx vitest run src/lib/tone.test.ts"
```

Each `--cmd` gets a sandbox. The runner applies worktree changes to a cached snapshot, including eligible
untracked files. Keep private material out of the worktree. Check the job log and the files included in
the trace before interpreting a difference. `--dry-run` prints the planned jobs without starting
anything. The runner does not run the separate CI build or freshness command.

## When a render test times out

Five whole-page render tests are sensitive to machine load.

- `src/app/nested-anchors.test.ts`
- `src/app/mechanics/mechanics.test.ts`
- `src/app/record-fold.test.ts`
- `src/app/record-top.test.ts`
- `src/components/EntityDetail.test.ts`

Rerun the failing file alone before reporting a timeout. Four of these files read `SLOW_TEST_MS`
and default to 120 seconds. The mechanics file uses the runner timeout. Set both allowances when
reproducing CI. For example, with the runner variable above, use the following command.

```sh
uv run --script "$R" run --worktree "$PWD" --cmd "render=SLOW_TEST_MS=600000 npx vitest run src/app/record-fold.test.ts --testTimeout=600000 --hookTimeout=600000"
```

If the isolated run still fails, compare the same test on the base commit and inspect the rendered
page. Fix a failed assertion at its source. Never lower a floor or raise a budget to make a test pass.

## What a release does

[Releases](PRODUCT-APPROVAL.md#static-site) run validation, type checking, lint and the release
suite on the candidate tree. Product and data changes use the same checks. Inspect the rendered
page and the live build ID after deployment.

For changes to this workflow, run the focused tests without invoking a real deployment.

```sh
npx vitest run --maxWorkers=1 scripts/ship.test.ts scripts/change-class.test.ts scripts/gates-parity.test.ts scripts/recheck/workflow.test.ts scripts/write-build-id.test.ts src/app/admin/page.test.ts
```

The ship tests create a disposable Git origin. They exercise real commits, hooks, the classifier and
pushes with stand-ins for build commands, GitHub, Vercel and HTTP. They do not publish externally.
