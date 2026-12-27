# Product evaluations in Convex

Open **Evals** in [Explorer](../../packages/convex-explorer/README.md). The dashboard reads Convex
directly, independently of a catalogue edition or a static site build. It works with just the eval tables.

| To inspect | Explorer path |
| --- | --- |
| Suites by family, latest results and checks needing attention | `/evals` |
| Compare Opus with no tools, simple paper RAG, entities, the graph and the graph with guidance | `/evals?suite=agent-ablation` |
| Model timing, recurrence risk and access together | `/evals?suite=agent-ablation&set=plans` |
| Check the policy after one assumption changes | `/evals?suite=agent-ablation&set=plans&grade=sensitivity` |
| Graph passes with a study ID missing from reads beyond search | `/evals?suite=agent-ablation&set=transfer&outcome=read-gap` |
| Audit decisions against a different set of publications | `/evals?suite=agent-ablation&set=transfer` |
| New adjuvant cases with a missed skill check | `/evals?suite=agent-ablation&set=transfer&topic=adjuvant&outcome=skill-miss` |
| Decision briefs where adding guidance changed the outcome | `/evals?suite=agent-ablation&set=briefs&outcome=skill` |
| Cases where an answer gave a number the evidence could not identify | `/evals?suite=agent-ablation&set=briefs&outcome=unsupported` |
| Open research with eight lookups per answer | `/evals?suite=agent-ablation&set=research` |
| The same questions with unrestricted lookups | `/evals?suite=agent-ablation&set=research&budget=unlimited` |
| The named-study pilot | `/evals?suite=agent-ablation&set=evidence` |
| Synthetic decisions on nipple margins, treatment timing and three postoperative drugs | `/evals?suite=agent-ablation&set=decisions` |
| Look at original tasks where the graph and simple RAG disagree | `/evals?suite=agent-ablation&set=core&outcome=rag` |
| Original tasks where Opus used graph-only tools | `/evals?suite=agent-ablation&set=core&outcome=graph` |
| Same original answers with the task citation allowlist | `/evals?suite=agent-ablation&grade=task` |
| Runs, old reports, studies, failures and interruptions | `/evals?view=history` |
| Published Ask results through a UTC date | `/evals?view=history&suite=benchmark-ask&source=public&through=2026-09-10` |
| Indirect comparison back-test | `/evals?view=history&suite=indirect-backtest` |
| Lineage audits from builds, tests and the CLI | `/evals?view=history&suite=trace-lineage` |
| Vitest file outcomes, including failures before a measurement | `/evals?view=tests` |
| Historical GitHub Actions test outcomes | `/evals?view=tests&source=github` |
| A safety evaluation with challenges and controls | `/evals/v18` |
| A particular run and a comparison | `/evals/v18?run=<key>&compare=<other-key>` |
| Registered questions, expected answers or rubric where public | `/evals/benchmark-ask?view=inputs` |

Use **All eval types** to pick a suite. The selection follows you across **Suites**, **Run history**
and **Tests**. Clear the type to return to the full list. A specific `run` or `compare` link keeps its selection.

**Model comparison** opens the latest complete, clean Opus results for the chosen question set.
The default is [Complex charts](COMPLEX.md). The [original six charts](JUDGMENT.md#open-patient-questions) remain separate. Each open answer is assessed
on reasoning and limits, with reference ID coverage available separately. In the structured
[Clinical judgment](JUDGMENT.md#structured-control) control each case requires four clinical actions. Switch
the grading rule to include evidence limits and study IDs. The history shows all checks.
See [the comparison guide](EVIDENCE.md) for the five conditions, per-field grading, lookup counts,
matched repeats and source limitations. On **Clinical judgment**, **Care pathways**, [Combined decisions](PLANS.md), [New studies](TRANSFER.md) and **Decision briefs**, **Passes across three attempts**
totals the passes on each attempt. **Questions passed every time** counts distinct questions
that passed on all three attempts. Expand the summary for individual results. A linked count opens the
first miss for that question and tool set. **Missing IDs in reads** opens just the cases in
that attempt where a passing graph answer lacks a study ID in the lookup record.
Topic and grade selections carry over. The primary scores remain those of the full run.
An interrupted pair stays in history. Execution failures are linked separately from complete attempts.
**Passed with all source IDs in reads** counts passes where every expected ID occurred in a successful
lookup beyond search. A cross-reference can count, so inspect the source before drawing conclusions.
This is unavailable for runs that predate ID tracking. It never changes the grade.

The graph and skill columns compare the same model and the same tools in independent sessions.
**Answer only** and **Sources only** separate field errors from missing or misplaced study IDs.
Use [Decisions and limits](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&grade=choices)
to check decisions and statements of uncertainty, or
[Numbers only](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&grade=numbers)
to check calculations. Revised plans also have a
[Changed assumption](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&grade=sensitivity)
view that checks just the additional decision. The selector applies to the same answers,
including the matched repeats.
It leaves the archived grade unchanged. Outcome filters narrow the case list while leaving the
selected topic’s denominator fixed.

In the four-condition sets, **Used tools** counts answers with at least one call.
The graph row includes ordinary entity lookups. The separate graph-only count requires a call to a tool
unavailable to the entities arm. Missing logs leave that count unknown. The plus and minus columns count
passes gained and lost against the same questions with no tools. Filters narrow the list below the scores.
Use **All models** for older records and **Compare with** for an optional matched comparison.

A tool audit is a study of archived answers. Follow its source links to the original command and any
separate retry. Only an invocation that returned no answer can be replaced. The original command keeps
its exit status and score. Do not add study rows to the number of model calls. Where both citation
rules are available, the selector applies a different set of accepted identifiers
to the same answers. The [decision guide](DECISIONS.md) describes the exercises and their limits.

The [evaluation registry](README.md) explains the underlying checks and the floors they enforce.
The [catalogue](../../scripts/evals/catalog.ts) maps each suite to its executable, data, grading code
and tests. A product measurement and the outcome of a test file are separate observations. A test may
succeed because it correctly detects an expected gap. An interrupted job may have no score at all.

## Running evaluations

Use the normal checkout and dependencies. For corpus work use the [Modal runner](../TESTING.md#running-checks-on-modal)
through the wrapper from the repository root. It forwards runner flags, retrieves `.eval-runs` and sends
receipts from the host. It leaves the runner's budget, test limits and job exit status in place.

```sh
npm run evals:modal -- --cmd 'clinical=npx tsx scripts/reasoning/eval-clinical-ask.ts --check'
```

The instrumented CLI entry points also work directly. Invoking a command creates a new ID, even for a
repeat of the same measurement. Importing a scoring library does not start a run. Set `ONCO_EVAL_SAMPLE=1`
for a hand-picked subset that the command cannot recognise automatically. A long-running Vitest process
can report individual measurements and a separate result for each registered test file.
The publication and full-text checker tests launch their CLIs against fabricated articles.
Only the file outcomes count for those invocations. The same commands on real data still record runs.

Ordinary local runs write a start receipt, then replace it atomically with the outcome. Online writers
also send the start to Convex. A failed gate keeps its measurements and nonzero exit. A run without a
report stays unscored. A killed job can leave a start receipt. Sync skips a live process and records the
abandoned attempt as interrupted once the process is gone. Remote jobs report when their receipts return.

If delivery fails or a command calls `process.exit` before the network flush, the receipt remains in
`~/.onco-convex/eval-queue`. Replaying the same receipt is safe. Only an acknowledged local batch leaves
the queue. Pulled Modal files stay in their trace. Use the first command to send only pending local
receipts or the second to also recover completed Modal jobs, including jobs run without the wrapper.

```sh
npm run evals:sync -- --queue-only
npm run evals:sync
npm run evals:sync -- --trace /path/to/one/completed/trace
```

## Connecting a writer and a reader

1. Use a deployment with the [eval schema](../../packages/convex-mirror/convex/evalSchema.js),
   [functions](../../packages/convex-mirror/convex/evals.js) and [HTTP action](../../packages/convex-mirror/convex/http.js).
   Choose the deployment explicitly before configuring it. No production deployment is required.
2. Set `ONCO_EVAL_TOKEN` to a strong random secret of at least 32 characters on that deployment.
   The writer needs the same token and the HTTP origin ending in `.convex.site`. For local Convex the
   standard HTTP origin is `http://127.0.0.1:3211`. Store the pair as JSON fields `site` and `token`
   in a private file at `~/.onco-convex/product-evals.json` with mode `0600`, or supply both
   `ONCO_EVAL_SITE` and `ONCO_EVAL_TOKEN` in the writer environment. Keep the token out of the
   checkout, Vite, command lines, logs and Modal jobs. It permits both writes and archive recovery.
3. From the authoring checkout run `npm run evals:sync -- --register`. This explicitly updates the
   registered input versions. A normal sync adds missing suites and leaves existing registrations
   alone. A later run from an older worktree can have its own input hash without moving the pointer.
4. For Explorer set `VITE_EVAL_CONVEX_URL` to the **public client** origin ending in `.convex.cloud`
   (local port `3210`) before starting or building the app. It defaults to `VITE_CONVEX_URL`.
   Run `npm run dev` in `packages/convex-explorer` and open `http://127.0.0.1:4173/evals`.
   The browser has no writer credential.

`ONCO_EVAL_HOME` changes the private directory. `ONCO_EVAL_CONFIG` selects a specific config file.
`ONCO_MODAL_HOME` changes the trace root and `ONCO_MODAL_RUNNER` selects the installed runner script.

### GitHub Actions

The CI, accessibility, links and fact-check workflows collect receipts even after a failing check.
GitHub receipts include the repository, run ID, attempt and job when the workflow SHA matches
the checked-out commit. A different checkout retains the actual revision as a command run.
Configure repository variable `ONCO_EVAL_SITE` and secret `ONCO_EVAL_TOKEN` for direct delivery from
trusted main-branch jobs. The checked-in workflows withhold the writer from pull requests. When delivery
is unavailable the [receipt action](../../.github/actions/eval-receipts/action.yml) exports only the
public result fields to `eval-results-*` artifacts, retained for 30 days. Raw reports and source
archives stay out of these artifacts. Review the origin and contents of a downloaded artifact before
importing it. Never execute downloaded code or run an untrusted branch with writer credentials.

```sh
npm run evals:sync -- --receipts /path/to/extracted-reviewed-receipts --dry-run
npm run evals:sync -- --receipts /path/to/extracted-reviewed-receipts
```

## Reconstructing history

Start with a checkout containing the original Git history and a host with the saved traces. These
commands do not run a model or repeat any evaluation.

```sh
npm run evals:backfill -- --dry-run
npm run evals:backfill
npm run evals:sync -- --github owner/repository
npm run evals:sync -- --ci-history owner/repository --since 2026-09-18 --ci-cache /path/to/private-cache --dry-run
npm run evals:verify -- --deep
```

Use `--since` with an ISO date to limit historical jobs and reports. The GitHub importer needs `gh`
with read access to Actions. It verifies artifact ID, commit, byte length, SHA-256 digest and report
shape before reading historical `a11y-report` ZIPs. An optional `--zip-cache` directory can supply
already downloaded `<artifact-id>.zip` files. Modern reports bearing a native receipt ID are skipped
to avoid counting one command twice.

`--ci-history` reads completed main-branch pushes for the CI workflow. It requests each available
attempt and parses the consolidated job log in memory. It keeps the timestamps and counts of recognised
test files, freshness measurements and static API lineage audits. A build can report freshness
without enforcing the limit. Only a printed freshness check invocation gets that gate result.
GitHub timestamps are when output was logged. A workflow using native capture supplies its own
receipts. For the short interval between the uploader and the lineage integration, recovery of
the export and its two test files requires Git to confirm the original exporter at the job’s commit.

The static export checks all links, including decision options (and tool cards before their 27 December 2026
removal). Every claim can reach at least one source while other links remain broken. A printed lineage summary
preserves the two counts separately. New reports also store the audit and the failing locations. The slices 36 to 38
regression test records each full audit only when the test reaches it. The file’s overall outcome
appears once under evidence lineage.

Use a private, existing directory outside the checkout for optional `--ci-cache`. A dry run can populate
it with derived results. Review the totals and repeat without `--dry-run` to import. The cache stores
neither the log ZIPs nor the original console text. Expired attempts are counted separately. Pick
`--since` to fit the available retention window and API budget.

| Evidence | What it can establish |
| --- | --- |
| Native receipt | Time, mode, registered input files as read for this run, product measurements and any explicitly checked gate. |
| Modal job | Pulled receipts first, then identifiable structured results or printed measurements. A multi-command job's exit and duration cannot be assigned to an individual score. |
| GitHub Actions | Workflow, commit and logged time or a verified artifact. A workflow revision contains files at its recorded head. A merged checkout may have differed. |
| Git report or operations snapshot | A measurement recorded at publication. Repeated copies of the same report do not establish new executions. |
| Dated study or ratchet | Only the reported numbers, with the baseline or study identified. A ceiling is an upper bound. |
| Vitest file outcome | File, counts, status and available timing. Assertion text, stack traces, logs and shell commands are omitted. |

Prior work can identify the right artifact to inspect. A conversation alone is insufficient evidence for
a new score. Missing or expired files, truncated logs, changed worktrees, lost model responses and old
reports with no case details cannot be reconstructed from a passing test. Some studies have only a
published aggregate. The pre-harness safety replay remains labelled separately.

**Inputs** means the version attached to the invocation when available. **Recovered Git sources** are
the allowlisted files found at a clean job's commit. **At publication** means the commit publishing
the report. It may postdate the actual measurement. Missing files stay missing. None of these snapshots
reconstructs a transient graph, remote HTTP response, untracked overlay or external model state.

## Verifying, restoring and correcting

`npm run evals:verify` traverses run and test history, checks counts, reads the registered versions
and public input projections, samples stored reports and reads each latest result through its last page.
`--deep` additionally verifies every run against its stored case pages and every referenced compressed
artifact against its digest, including recovered source snapshots.

Use a new path outside the checkout under an existing parent. Restores check the digest and never execute
archived code. Materialisation checks the suite and allowlisted paths, refuses overwrites and preserves
the original source directory structure. Treat exports as private.

```sh
npm run evals:sync -- --materialize benchmark-ask --out /tmp/current-ask-inputs
npm run evals:sync -- --materialize benchmark-ask --run <record-key> --out /tmp/archived-ask-inputs
npm run evals:sync -- --restore <artifact-sha256> --out /tmp/archived-report.json
npm run bench:score -- --from-run <record-key>
```

The last command grades retained answers with the **current** open rubric and records a new linked
measurement. It refuses old search reports that retained only record IDs. A regrade does not alter
the original score or publish a leaderboard entry.

To take a demonstrably invalid measurement out of the score views, use
`npm run evals:sync -- --exclude <record-key> --reason '<public explanation>'`. The reason is visible.
The original receipt remains available for verification. Do not exclude a result because it failed.

## Data ownership and visibility

Convex stores the registered suite versions, run records, test outcomes, scores, cases, input
projections and available raw artifacts. Git still authors the evaluators and their fixtures and
supplies the [static build](../convex/CUTOVER.md). Existing leaderboard JSON and build-time imports
remain usable offline. The Explorer does not need those files to display the archive.

- `evalSuites` stores the current version and bounded recent summaries. `evalRuns` and `evalCases`
  hold history and ordered result pages. A completed run is immutable. An identical retry is a no-op
  and conflicting payloads fail. `evalTestRuns` stores separate test-file observations.
- `evalInputs` provides reviewed, question-level projections for suites with public inputs.
  `evalSourceRevisions` holds job and workflow revisions. `evalPublishedSources` holds the separately
  identified publication snapshots.
- `evalArtifacts` and `evalChunks` store content-addressed compressed files and reports. Only the
  authenticated endpoint can read their bytes. The digest covers the exact encoded payload.
- Public queries are `evals:catalog`, `history`, `checks`, `detail`, `cases` and `inputs`. Use only
  public OnCo material. Never include patient data, secrets or private project content. Sealed
  evaluations expose aggregate scores only. Custom input overrides omit source bodies and case details.

Older indirect comparison reports use the publication commit time because the original Markdown
has no execution date. A within-trial match tests the arithmetic. Across-trial matches are counted
separately. Interval coverage alone does not establish that two trials are comparable.

To add a suite, register the entry and its source files, attach the structured report at the point
where the command has computed it, add its score projection and test the actual report shape. Opt in
to question-level display only after checking the fields. Keep fixture-only invocations out of product
history. Register the new catalogue and verify a real run from start to detail before relying on it.

### Session graph pilot

Run the same synthetic chart twice on a clean revision. Both runs use the graph skill
and a separate tool-free judge (Neon High for Neon Medium, Opus for Opus). Only the second adds a drafting instruction and
the two write tools. A single pair checks the workflow and cannot establish an advantage.

```sh
bun run scripts/eval-agent-ablation/run.ts --set complex --case residual-forecast --model neon-medium --arms full-graph
bun run scripts/eval-agent-ablation/run.ts --set complex --case residual-forecast --model neon-medium --arms full-graph --session-graph
```

Runs marked **early draft** ask for a provisional comparison within the first eight
tool calls, a targeted search for contrary evidence, then a revised comparison with
a new ID. In the trace, check for a successful source read between the two decisions
and follow its ID into the revised arguments. These are workflow diagnostics. The
judge sees the same chart and answer rubric in both conditions.

Runs marked **patient questions** also ask the model to reconcile chart entries
and record missing facts in `create_decision.patientQuestions`. Each entry names
who to ask, what to check and how the answer could change the decision. Use
`revises` to link a revision to a prior draft in the same session. Its questions
are carried forward by `evaluate_decision`. A paper lookup cannot resolve them.
The judge receives neither the questions nor the trace.

The benchmark sets `--session-kind eval` even for controls. Writable runs load
the same drafting instructions as the interactive skill. Read-only controls
omit the drafting section. The [decision reversal pilot](../../scripts/eval-agent-ablation/README.md#disposable-eval-sessions)
keeps the original answer and each disclosed branch together in one case.
User sessions have a separate local review inbox and never become eval receipts.

Each writable eval answer gets a fresh random session key. Only its MCP process owns the
derived graph. Reconnecting requires the same key and local audit. The model cannot
supply a key. At most 12 draft claims and decisions can be added per answer. Existing
claims must be opened before use as premises. Drafts have no primary evidence and
their comparisons cover arguments only. Writes and draft reads earn no evidence
credit. Check **Tools → Session drafts** for the inference, limitation, linked options
and later reads. The synthetic run archive retains these steps for review without
the key. No draft enters the shared graph, the judge's tools or another run.
