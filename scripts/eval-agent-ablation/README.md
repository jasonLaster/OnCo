# OnCo agent ablation

Run from a checkout with dependencies installed, Bun, and a local Claude Code login.
The harness uses the Claude CLI directly. It requires no API key or AI Gateway.
Claude still sends prompts and retrieved public evidence to the model service and
uses the signed-in account's quota. Use only the supplied synthetic questions.

```sh
bun test scripts/eval-agent-ablation/ablation.test.ts
bun run scripts/eval-agent-ablation/run.ts --limit 1 --model haiku --arms bare,full-graph
bun run scripts/eval-agent-ablation/run.ts --model sonnet --arms bare,paper-rag,entities,full-graph --concurrency 3
```

Choose haiku, sonnet or opus. The default run uses Haiku and the original 24 questions
in each of the four arms, for 96 independent invocations. A limit takes the
first N questions in file order. Reduce concurrency on memory-constrained machines.
The CLI needs the restricted mode and strict MCP flags available in Claude Code 2.1.346.

## Decision scenarios

```sh
bun run scripts/eval-agent-ablation/run.ts --set decisions --model haiku --concurrency 1
bun run scripts/eval-agent-ablation/run.ts --set decisions --model sonnet --concurrency 1
bun run scripts/eval-agent-ablation/run.ts --set decisions --case nipple-calendar --arms bare,full-graph --concurrency 1
```

Use `--set decisions` for 18 synthetic cases per arm. `--set core` (the default) preserves the original benchmark.
Run both models at the same clean commit for a paired comparison. A case, limit or arm subset marks a decision
run as a sample. Each command gets a Convex run record with one case per model invocation. The [design and sources](../../docs/evals/DECISIONS.md)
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
| D · full-graph | C plus conflicts, evidence, claims, defeaters, cohorts, later cuts and the live decision engine |

Each invocation starts in its own empty directory under the run's sandbox.
The CLI receives a common system prompt, no built-in tools and only the selected
MCP server, if any. The server rejects cross-arm calls before loading data.
It uses newline-delimited JSON-RPC on stdio. This controls information available
through tools. It cannot control model pretraining or guarantee honest answers.

The runner prints the output directory under /tmp. Use --out DIR for a fresh
persistent destination. Each completion updates results.json and REPORT.md.
The JSON includes the checkout revision, questions, answers, Claude usage, grades
and failed patterns. Per-invocation JSONL files record tool calls, including
rejected requests. A zero call count can mean the model skipped retrieval.
Check the audit before attributing a difference to an evidence source.

On the original benchmark, scores count a pass only when every required figure and caveat is present,
no forbidden pattern appears and any explicit PMIDs and NCTs are on the task's
corpus-verified allowlist. Unlisted citations fail even if real. Tasks grounded
only in decision-engine probes have no allowed paper or trial IDs. Run the tests
before benchmarking a new revision to check the answer key against that checkout.
The two absence questions use the recorded December 11, 2026 searches.

Deltas are signed differences in passes over paired questions. Missing arms
have no delta. CLI errors count as failures and set a nonzero exit status.
A failed answer alone leaves the exit status zero. Regex grading can miss
paraphrases or accept misleading wording. Review the actual answers before
drawing conclusions. A one-question run tests plumbing only.
