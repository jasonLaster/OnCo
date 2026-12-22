# OnCo agent ablation

For Neon Medium and the 64-chart [One question benchmark](../../docs/evals/ONE-QUESTION.md), use the dedicated protocol and run commands.

Run from a checkout with dependencies installed, Bun, and a local Claude Code login.
The harness uses the Claude CLI directly. It requires no API key or AI Gateway.
Claude still sends prompts and retrieved public evidence to the model service and
uses the signed-in account's quota. Use only the supplied synthetic questions.

```sh
bun test scripts/eval-agent-ablation/ablation.test.ts
bun run scripts/eval-agent-ablation/run.ts --limit 1 --arms bare,full-graph
bun run scripts/eval-agent-ablation/run.ts --model opus --arms bare,paper-rag,entities,full-graph --concurrency 2
```

The default run uses Claude Opus and the original 24 questions
in each of the four arms, for 96 independent invocations. A limit takes the
first N questions in file order. Reduce concurrency on memory-constrained machines.
All sets record the selected model family and keep the CLI's reported model IDs with the restricted responses when available.
The CLI needs the restricted mode and strict MCP flags available in Claude Code 2.1.346.

## Testing the graph skill

Open [Model comparison](https://onco.jlast.io/evals?suite=agent-ablation) to review the
Opus runs. [Evidence, scoring and repeat plan](../../docs/evals/EVIDENCE.md) describes the
synthetic cases, the clinical literature and limitations.
[Complex charts](../../docs/evals/COMPLEX.md) is the default Explorer comparison. Open questions across multiple cancers test connections between reports and patient histories. The [original six charts](../../docs/evals/JUDGMENT.md#open-patient-questions) use the same separate Opus grader.
[Clinical judgment](../../docs/evals/JUDGMENT.md) tests which findings change the next step without requesting calculations.
[Combined decisions](../../docs/evals/PLANS.md) asks six questions about acting under uncertainty.
[New studies](../../docs/evals/TRANSFER.md) uses eight questions with a separate set of 18 publications.

```sh
bun run scripts/eval-agent-ablation/run.ts --model opus --set complex --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set charts --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set pathways --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set pathways --arms full-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set judgment --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set judgment --arms full-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set plans --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set plans --arms full-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set transfer --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set transfer --arms full-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set briefs --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set briefs --arms full-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set research --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set research --unlimited --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set evidence --concurrency 2
```

Each case runs once with no tools, paper search, entities and Graph. Graph includes
the [research skill](../../.claude/skills/use-onco-graph/SKILL.md). The legacy
`guided-graph` flag aliases `full-graph` and specifying both schedules one answer.
Historical receipts retain their original treatment IDs and scores. Use the
`graphSkill` report field to distinguish new Graph runs from earlier unguided runs.

The runner rotates the first arm and starts independent sessions. Repeat on a clean
revision with the same inputs and model to measure consistency. Open research
counts every lookup toward the eight-call cap unless run with `--unlimited`.

## Using the skill in a checkout

For interactive research, the local Graph server automatically starts a private user session.
From the repository root in Claude Code, register it under a separate name so it can
coexist with the public package.

```sh
claude mcp add --scope local --transport stdio onco-graph -- bun run "$PWD/scripts/eval-agent-ablation/mcp-server.ts" --arm full-graph
```

In a new session, invoke `/use-onco-graph` with a public research question. Use public or
synthetic inputs only. The server reads the checked-out records. Verify consequential details
against the primary publication and distinguish current facts from dated searches.
See the [lookup examples](../../docs/ACCESS.md#research-with-the-argument-graph).

## Decision scenarios

```sh
bun run scripts/eval-agent-ablation/run.ts --set decisions --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --set decisions --case nipple-calendar --arms bare,full-graph --concurrency 1
```

Use `--set decisions` for 18 synthetic cases per arm. `--set core` (the default) preserves the original benchmark.
Run Opus once to compare all four tool sets. For an optional cross-model comparison, use the same
clean commit and complete question set. A case, limit or arm subset marks either set as a sample. Each command gets a Convex run record with one case per model invocation. The [design and sources](../../docs/evals/DECISIONS.md)
explain the assumptions, scoring and limits. Each complete decision run uses 72 calls to the local Claude CLI.

To rescore the same complete matrix of answers, use
`bun run scripts/eval-agent-ablation/run.ts --set decisions --from-run KEY`.
This reads a previous decision report with the configured Convex writer and archives a separate linked regrade.
It rejects changed prompts, mismatched revisions, incomplete sets, samples, exclusions and invocation failures.
Regrades make no model calls. Tool counts and response latencies belong to the original answers.

## Evidence available to each arm

| Arm | Information available |
| --- | --- |
| A · bare | Question only |
| B · paper-rag | Paper titles, TLDRs and verbatim excerpts from source and context fields |
| C · entities | Entity records and structured paper rows without argument annotations |
| D · full-graph | C plus the research skill, conflicts, evidence, claims, defeaters, cohorts, later cuts and the live decision engine |

Each invocation starts in its own empty directory under the run's sandbox.
The CLI receives a shared base prompt, no built-in tools and only the selected
MCP server, if any. The server rejects cross-arm calls before loading data.
It uses newline-delimited JSON-RPC on stdio. This controls information available
through tools. It cannot control model pretraining or guarantee honest answers.

The runner prints the output directory under /tmp. Use --out DIR for a fresh
persistent destination. Each completion updates results.json and REPORT.md.
The JSON includes the checkout revision, questions, answers, Claude usage, grades
and failed patterns. Per-invocation JSONL files record tool calls, including
rejected requests.

Large read responses used to exceed what the CLI would display, leaving the model a path it could
not open. The read tools now page the visible text at 12,000 UTF-16 units. Pass the returned
`nextOffset` as `offset` to continue, or provide a literal `find` phrase. No local file reader is
available. The tool server applies the existing projection before it cuts the page or searches.
The restricted report keeps the returned byte count and, for windowed responses, the original byte
count. A run with paging has a new input version. Compare it separately from older tool conditions.

In the graph conditions, a paper result can include `citingClaims`. Pass a claim ID to
`get_claim` with `view: "map"` and read the basis of any relevant objection. The link is
specific to the cited result. A claim can cite several results and an objection can concern
another part of that claim. A link alone establishes neither support nor applicability.

A zero call count can mean the model skipped retrieval.
Check the audit before attributing a difference to an evidence source. The restricted report
retains the names of the tools called. The public case row counts calls exclusive to the graph arm
separately. It does not expose the tool arguments, raw responses or local paths.

On the original benchmark, scores count a pass only when every required figure and caveat is present,
no forbidden pattern appears and any explicit PMIDs and NCTs are on the task's
corpus-verified allowlist, or a study the model itself requested (`requestedIds` in the trace: the PMID it
passed to get_paper_results, read_paper or get_supersession, or the paper or trial entity it opened with
get_entity). An ID that a search reply or an opened page merely showed, such as a pointer to another study on a
claim, cohort or decision page, is a lead, not a read (`seenIds`, `readIds`), so it still fails and is reported as
`seenOnlyCitations`. Unlisted citations otherwise fail even if real. Tasks grounded
only in decision-engine probes have no allowed paper or trial IDs. Run the tests
before benchmarking a new revision to check the answer key against that checkout.
The two absence questions use the recorded December 11, 2026 searches.

The [Explorer](https://onco.jlast.io/evals?suite=agent-ablation&set=core) also has a study
with both the CLI grade and the [historical registry rule](../../docs/evals/AGENT-ABLATION.md).
The latter admits additional PMIDs in paper results or on entities, registry IDs and NCT numbers
in entities, and ongoing trial IDs from claim searches. A matching identifier does not establish that
a paper supports the answer. A missing identifier need not be fabricated. The CLI keeps its fixed
per-task rule. Changing the rule in Explorer never reruns the model.

Deltas are signed differences in passes over paired questions. Missing arms
have no delta. CLI errors count as failures and set a nonzero exit status.
A failed answer alone leaves the exit status zero. Regex grading can miss
paraphrases or accept misleading wording. Review the actual answers before
drawing conclusions. A one-question run tests plumbing only.


The skill builds provisional claims and decisions, tests objections, then revises
the comparison. For an unresolved choice it prioritizes one missing patient fact
and predicts how the answer changes the plan. Simple lookups need no invented
choice. Add `--read-only` to the server command to disable all writes.

### Private user sessions

A new stdio process owns a new user session. Use a separate process per conversation.
A server shared by multiple chats cannot distinguish them. On the first successful
write it creates a private snapshot under `~/.onco/graph-sessions`. Only successful
drafts, their links and session metadata are retained. Drafts can include sensitive
text. Keep inputs public or synthetic and do not share snapshots. The personal
inbox is local to this computer. It has no automatic expiry.

```sh
bun run scripts/eval-agent-ablation/user-sessions.ts list
bun run scripts/eval-agent-ablation/user-sessions.ts show <id>
```

To continue, add `--resume <id>` to the server command for that conversation.
The new process forks the saved graph and leaves the original intact. Reopen source
claims for any new inference. If the current checkout no longer contains a premise,
review the saved draft against the changed sources. A session can hold 100 drafts.
Remove its UUID-named JSON file to forget it. Forks have independent copies.

For editorial review, follow the final decision back to its premises. Check for
duplicate records, confirm each underlying publication and retain objections.
Extract only reviewed, reusable reasoning through the normal content workflow.
Never publish the session itself or its patient questions. No assistant tool can
enumerate other sessions, choose a storage path or promote a draft.

### Disposable eval sessions

The runner passes `--session-kind eval` in both model clients. Only
`--session-graph` adds an isolated writable graph for each answer. The graph
disappears with the server. The local audit and synthetic Convex receipt remain
available for reproducibility. Eval sessions never populate the user inbox.
Use a fresh output directory for every run.

```sh
bun run scripts/eval-agent-ablation/run.ts --set reversal --model neon-medium --arms entities,full-graph
bun run scripts/eval-agent-ablation/run.ts --set reversal --model neon-medium --arms full-graph --session-graph
```

The two matched synthetic charts test whether the model chooses a single
decision-changing question. A tool-free Neon High router checks just the final
ASK line against the prewritten target. A missed question receives no disclosure
and cannot pass. On a match, two independent, tool-free Neon Medium processes see
the same chart and frozen initial answer plus one different team update apiece.
A fresh Neon High grader checks the prediction, both responses and evidence
limits. The pilot measures conditional decisions under stated team preferences.
It does not estimate real-world probabilities, safety thresholds or clinical utility.

To continue a control that was denied disclosure by an earlier router, supply
`--set reversal --model neon-medium --from-run KEY --case reversal-a --arms entities,full-graph`.
Only select controls with an unanswered ASK line. The command verifies the
original chart and system prompt, freezes the original prediction and question,
and runs the router, any disclosed branches and the grader under a new receipt.
The earlier run retains the original tool trace and score. The router checks
whether the team has a relevant reply independently of the grading criteria.
