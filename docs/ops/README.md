# Operations dashboard and telemetry

The operations dashboard at `/admin/ops/` (`src/app/admin/ops/page.tsx`, titled "What building OnCo costs") tracks what building OnCo spends on Modal compute and model tokens, what that buys in verified results, how evaluation suites score, and the improvements filed by agents against the process. For CLI commands to submit findings, sync telemetry and regenerate the snapshot, see [continual improvement](CONTINUAL-IMPROVEMENT.md).

## Where `/admin/ops/` sits in the architecture

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](../convex/CUTOVER.md) lists what has landed and what still waits.

1. **The public site** is a static Next.js export (`next.config.ts`: `output: "export"`). Content pages make
   no database call in the browser. With `ONCO_CONTENT_SOURCE=convex-edition` the build reads the pinned
   edition. Without it the build reads the content modules under `src/data/`, and until the default changes
   that is how the live site is built.
2. **The Explorer** (`packages/convex-explorer/`) is a separate Vite app that reads only the public
   `explorer:*` Convex queries. It ships no corpus.
3. **One page crosses the line:** `/admin/ops/` reads `ops:dashboard` in the browser when
   `NEXT_PUBLIC_OPS_CONVEX_URL` is set, and the committed snapshot `public/ops-dashboard.json` otherwise.

Because the static export has no server authentication, `/admin/ops/` is a public reading surface like `/admin/` ([release guide](../PRODUCT-APPROVAL.md)). Every figure it receives is aggregate or redacted by construction, and `src/app/admin/ops/page.tsx` passes no data into the client bundle so the page's hydration payload stays minimal.

## Live-or-snapshot loading rule

`src/components/OpsDashboard.tsx` and `src/lib/ops-dashboard.ts` (`loadOps`) resolve data in the browser in this order:

1. **Live query when configured.** If `NEXT_PUBLIC_OPS_CONVEX_URL` is set at build time, the browser sends `POST <NEXT_PUBLIC_OPS_CONVEX_URL>/api/query` with `{ path: "ops:dashboard", args: { days: 14 }, format: "json" }` (8,000 ms timeout, `cache: "no-store"`), and re-polls every 60 seconds while the tab is visible (`!document.hidden`).
2. **Snapshot supplement for learning panels.** The live `ops:dashboard` query in `packages/convex-mirror/convex/ops.js` returns Modal spend, token spend, yield and public feedback, not the three repository-computed learning sections (`effortBreakdown`, `sinkTrends`, `evalScoreboard`). When any of those three keys is null or absent on the live response, `loadOps` fetches `/ops-dashboard.json` (served from `public/ops-dashboard.json`) and fills only those missing sections (skipping fixtures where `fixture: true`), without overwriting live spend, feedback or an explicitly empty live section. The source note on the page prints both timestamps.
3. **Snapshot fallback.** When `NEXT_PUBLIC_OPS_CONVEX_URL` is unset or the live request fails, `loadOps` reads `/ops-dashboard.json` and displays a "Snapshot" notice showing `generatedAt` and the reason.
4. **Explicit failure.** If neither live nor snapshot data loads with a valid shape (`isDashboard`), the page prints an error rather than showing a guess or stale cache.

## Panels, data sources and refresh paths

The seven sections rendered by `OpsDashboardView` (`src/components/OpsDashboard.tsx`) map to the following sources and refresh commands (defined in root `package.json` under `ops:*`):

| Panel on `/admin/ops/` | JSON fields | Underlying source | Refresh path |
| --- | --- | --- | --- |
| Modal compute | `budget.modalDailyUsd` ($10/day constant in `convex/ops.js`), `modal.days` | Convex `opsDaily` rollup built from `opsModalRuns`, `opsModalJobs` (`~/.onco-modal/traces/*/meta.json` and `summary.json`) and `opsModalBilling` (`modal billing report` for app `onco-gates`) | `npm run ops:sync` (or `bun run packages/convex-mirror/src/ops.ts sync-modal` and `sync-billing`), `bun run packages/convex-mirror/src/ops.ts drain`, then `npm run ops:snapshot` for the static fallback |
| Where the compute went | `modal.byKind`, `modal.byBranchClass` | Convex `opsDaily` rollup of `opsModalJobs`, classified by job kind allow-list (`opsPrivacy.json`) and branch class (`coordinator`, `worker`, `other`) | `bun run packages/convex-mirror/src/ops.ts sync-modal` or `npm run ops:sync` (+ `npm run ops:snapshot`) |
| Model tokens and what they bought | `yield.costPerVerifiedResultUsd`, `yield.tokensPerVerifiedResult`, `tokens.days`, `tokens.byTaskKind` | Convex `opsDaily` rollup of `opsTokenUsage`, derived by `packages/convex-mirror/src/ops.ts` (`sync-tokens`) from `run`, `trajectory` and `merge` events in `docs/ingestion/ledger.jsonl` (excluding dropped PMIDs from verified counts) | `bun run packages/convex-mirror/src/ops.ts sync-tokens` or `npm run ops:sync` (+ `npm run ops:snapshot`) |
| Reasoning effort and model efficiency | `effortBreakdown` | `scripts/ops-snapshot.ts` (`poolHistory` calling `waveReview` over `docs/ingestion/ledger.jsonl` and local Modal traces, excluding rescues and multi-revision pools) | `npm run ops:snapshot` (invokes `scripts/ops-snapshot.ts` when `node_modules/tsx` exists) |
| Worker context by wave | `sinkTrends` | `scripts/ops-snapshot.ts` (`poolHistory`, last 10 waves matching `waveName`, averaging residency shares across `readFile`, `digest`, `poolKit` and `other`) | `npm run ops:snapshot` |
| Eval coverage and scoreboard | `evalScoreboard.gapCount`, `evalScoreboard.suites` | `scripts/ops-snapshot.ts` (`scoreboard`): ranked gap count parsed from the `## Gaps, ranked` table in `docs/evals/EVAL-COVERAGE-MAP.md`; 7 measured suites (`eval-extraction-gold.ts`, `eval-corpus-consistency.ts`, `eval-observational-ask.ts`, `eval-clinical-ask.ts`, `eval-safety-ask.ts`, `eval-ask-holdout.ts`, `eval-efficiency.ts`); 3 ratcheted floors read from `src/lib/reasoning/eval-{real-world,real-world-multicancer,v18}.test.ts` | `npm run ops:snapshot` (see [evals](../evals/README.md) for suite floors) |
| Improvements | `feedback.open`, `feedback.byStatus`, `feedback.items` | Convex `opsFeedbackCounts` (all-time counts by status) and the 100 most recently updated `feedback` rows filtered through `publicItem` in `convex/ops.js` | `npm run ops:feedback -- submit` or `set-status`, `bun run packages/convex-mirror/src/ops.ts drain` (+ `npm run ops:snapshot`) |

The public `ops:dashboard` query accepts a `days` window from 1 to 90 UTC days (default 14). In the committed snapshot at `public/ops-dashboard.json` (`generatedAt`: `2026-12-16T15:05:59.213Z`), the 14-day window records `$0.012` Modal spend per verified result and `44.0 thousand` total tokens per verified result across 34,375 verified pool results, against the `$10` daily Modal budget. Any dollar or token figure quoted from the dashboard must carry its `generatedAt` timestamp.

## Privacy boundary: public vs redacted and private fields

The privacy policy lives in `packages/convex-mirror/convex/opsPrivacy.json` and is enforced at three points: client-side in `packages/convex-mirror/src/ops.ts` before spooling, server-side in `packages/convex-mirror/convex/ops.js` on mutation and again on read in `publicItem`, plus fail-closed checks in `ops.ts snapshot` (`checkPublic`) and `src/lib/ops-dashboard.test.ts`.

### Feedback fields (`convex/opsFields.js` and `convex/ops.js`)

| Field | Stored in Convex | Returned by `ops:dashboard` and snapshot | Handling |
| --- | --- | --- | --- |
| `id` | `feedback`, `feedbackEvents` | Public | Deterministic `fb-<24 hex>` hash of area, title and observation computed before redaction |
| `createdAt` | `feedback` | Public | ISO UTC timestamp |
| `area` | `feedback` | Public | Allow-listed enum: `modal`, `tokens`, `brief`, `tooling`, `data`, `gate`, `other` |
| `severity` | `feedback` | Public | Allow-listed enum: `low`, `medium`, `high` |
| `status` | `feedback`, `feedbackEvents` | Public | Allow-listed enum: `open`, `triaged`, `in_progress`, `done`, `rejected` |
| `title` | `feedback` | Public (redacted if matched) | Trimmed to 512 chars; replaced with `"Redacted"` if it matches any `opsPrivacy.json` `private` pattern |
| `expectedSaving` | `feedback` (optional) | Public (redacted if matched, nullable) | Same `clean()` redaction rule as `title` |
| `evidenceRef` | `feedback` (optional) | Public (redacted if matched, nullable) | Same `clean()` redaction rule as `title` |
| `measuredEffect` | `feedback`, `feedbackEvents` (optional) | Public (redacted if matched, nullable) | Same `clean()` redaction rule as `title` |
| `resolvedBy` | `feedback`, `feedbackEvents` (optional) | Public (commit SHA only, nullable) | Returned only if matching `/^[a-f0-9]{7,40}$/`, otherwise `null` |
| `observation` | `feedback` (required) | Private (omitted) | Scrubbed with `clean()` on write; never returned by `publicItem` |
| `proposal` | `feedback` (optional) | Private (omitted) | Scrubbed with `clean()` on write; never returned by `publicItem` |
| `metric` | `feedback` (optional) | Private (omitted) | Scrubbed with `clean()` on write; never returned by `publicItem` |
| `source` (`provider`, `model`, `role`) | `feedback` (required) | Private (omitted) | Each subfield scrubbed with `clean()` on write; never returned by `publicItem` |
| `owner` | `feedback`, `feedbackEvents` (optional) | Private (omitted) | Scrubbed with `clean()` on write; never returned by `publicItem` |
| `updatedAt` and `feedbackEvents` rows | `feedback`, `feedbackEvents` | Private (omitted) | Used internally for ordering (`updated` index) and idempotent status history (`eventId`) |

### What `opsPrivacy.json` redacts and allow-lists

- **Text redaction (`private` patterns):** Any text matching slashes, backslashes, `~`, `@`, `=`, `_`, backticks, pipes, angle brackets, semicolons, `&`, braces, brackets, `#`, newlines, `--`, `$` followed by a non-digit, file extensions or dotted domains/IPs, credential/host/email/account/session/thread keywords, token prefixes (`sk-`, `pk-`, `sb-`, `t3-`, `sess-`, `xox*-`, `ghp`, `AKIA`, `ASIA`, `AIza`, `eyJ`), 24+ character unbroken tokens, 7+ digit numbers, workstation names, shell or CLI invocations (`npm`, `git`, `modal`, `vitest run`, `convex`, etc.), or any character outside `[a-z0-9 .,%+$()'!?-]` is replaced in full with `"Redacted"`.
- **Dimension allow-lists (`kind`, `taskKind`, `provider`, `model`):** Any value not listed in `opsPrivacy.json` is mapped to the list's final fallback (`other` for `kind` and `taskKind`; `unknown` for `provider` and `model`), and multi-provider or multi-model runs map to `mixed`. Arbitrary Modal job names and git branch names are hashed or collapsed before ingest and never appear on the public surface.

## Related documents

- [Continual improvement CLI reference](CONTINUAL-IMPROVEMENT.md)
- [Cost curves: the tracked daily and per-wave series](CONTINUAL-IMPROVEMENT.md#cost-curves), drawn in [trends/curves.svg](trends/curves.svg)
- [Architecture overview](../ARCHITECTURE.md)
- [Convex operations](../convex/OPERATIONS.md)
- [Eval registry and floors](../evals/README.md)
- [Optional proposals at `/admin/`](../PRODUCT-APPROVAL.md#optional-review)

## Explorer workstreams

The portfolio manager runs `python3 scripts/ops/publish_workstreams.py` after each tick
that changes the reports. Run locally from the repo root with Python 3.9 or later, never
in CI. Set `ONCO_PORTFOLIO_HOME` to override the default `~/.onco-modal` directory.

The script reads the problem statements and goal mappings in `pace-governor/prd.json`,
names, priorities and dated facts in `pace-governor/portfolio.json`, and only the latest
activity states from `portfolio/portfolio.db` (read-only). Counts and estimates use the
goal-linked entries in `portfolio/milestones/{schema,translation,ingestion}.json`.
Shared milestones count once per workstream. Missing estimates stay unknown.
The sum measures work left, not a promised completion date. Plans without a unit use
the milestone format’s default of wall-clock hours.

Review new wording locally before repeating the command with the printed
`--reviewed` digest. Keep private projects, personal information, account details,
operational notes and stale status updates out. A digest cannot override the leak check.
If a new estimate lacks a public basis, select the measurement only in the generator.
Run `python3 -B scripts/ops/test_workstreams.py` and inspect the diff. Unchanged data
leaves the Pacific timestamp untouched. Commit only the reviewed snapshot for refreshes.

The JSON is a literal in `packages/convex-explorer/src/ops/workstreams.generated.ts`.
This keeps the data inside the Explorer build without a JSON import, extra query or new
public API. Landing on fork/main triggers [deployment](DEPLOY.md). Check the live build
ID and the date, counts and links on [/ops/workstreams](https://onco.jlast.io/ops/workstreams).

Hosted Convex reads are tracked separately: see [Convex spend](CONVEX-SPEND.md).
