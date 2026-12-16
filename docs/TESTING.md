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
| `npm test` | `vitest run` runs the configured suite. Pass filenames to `npx vitest run` for a focused check. |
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

## Running checks on Modal

The agent runner lives **outside this repository** in `~/.claude/skills/onco-modal-runner/`.
Use the [ingestion workflow](INGESTION-WORKFLOW.md) and that skill's `SKILL.md` for setup. Invoke it
with `uv` from the worktree being tested. Choose the focused command or the wider gates as needed.

```sh
R=~/.claude/skills/onco-modal-runner/scripts/onco_modal.py
uv run --script "$R" run --worktree "$PWD" --cmd "ops=npx vitest run src/lib/ops-dashboard.test.ts scripts/ops-snapshot.test.ts"
uv run --script "$R" run --worktree "$PWD" --gates validate,typecheck,lint
uv run --script "$R" run --worktree "$PWD" --gates vitest
```

Each `--cmd` gets a sandbox. The runner applies worktree changes to a cached snapshot, including eligible
untracked files. Keep private material out of the worktree. Check the job log and the files included in
the trace before interpreting a difference. The Vitest gate divides the suite into shards. It does not
run the separate CI build or freshness command.

## When a render test times out

[AGENTS.md](../AGENTS.md) identifies five files sensitive to machine load.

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

[scripts/ship.sh](../scripts/ship.sh) changes the working tree and publishes it. It syncs the changelog
and validates, then runs type checking, lint and Vitest in parallel. It takes the API build lock, checks
[product approval](PRODUCT-APPROVAL.md), refreshes the queue and builds the API. It stages the whole tree,
commits, incorporates upstream changes, pushes and requests a remote production build. The chain checks
the served build id against the commit and requires HTTP 200 on each requested page.

Keep the main checkout untouched during a ship. Do not start gates or another build while it runs.
The API build clears files that the deployment may still be packing. Check the log, the actual commit
and the served pages before reporting a release. Product changes require the owner's approval.
