# OnCo agent ablation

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
[Complex charts](../../docs/evals/COMPLEX.md) is the default Explorer comparison. Eight open questions across seven cancers test connections between reports and patient histories. The [original six charts](../../docs/evals/JUDGMENT.md#open-patient-questions) use the same separate Opus grader.
[Clinical judgment](../../docs/evals/JUDGMENT.md) tests which findings change the next step without requesting calculations.
[Combined decisions](../../docs/evals/PLANS.md) asks six questions about acting under uncertainty.
[New studies](../../docs/evals/TRANSFER.md) uses eight questions with a separate set of 18 publications.

```sh
bun run scripts/eval-agent-ablation/run.ts --model opus --set complex --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set charts --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set pathways --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set pathways --arms full-graph,guided-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set judgment --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set judgment --arms full-graph,guided-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set plans --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set plans --arms full-graph,guided-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set transfer --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set transfer --arms full-graph,guided-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set briefs --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set briefs --arms full-graph,guided-graph --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set research --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set research --unlimited --concurrency 2
bun run scripts/eval-agent-ablation/run.ts --model opus --set evidence --concurrency 2
```

- **Care pathways** uses four additional cases with complete sets of alternatives. Run all five conditions
  once, then the graph pair twice on the same clean revision.
- **Clinical judgment** uses the first judgment command for 70 answers. Run the paired command twice
  at the same revision for 28 additional answers each time. Inspect all four actions before scoring sources.
- **Combined decisions** uses the first plans command for 30 answers. Run the plans pair twice
  on that clean revision for 12 more answers each time. Keep the same model and tools.
- **New studies** uses the first transfer command for 40 answers. Run the transfer pair twice for
  two independent repeats with the same graph tools and the same skill. Do this on one clean
  revision. Each repeat adds 16 answers.
- **Decision briefs** combine several reports with conditional decisions. Each of the ten briefs
  mixes quantities the evidence identifies with ones that require an explicit null. The first
  briefs command collects 50 answers. The next collects 20 in a separate graph pair. Run the pair
  twice on the same clean revision to measure consistency across three attempts. Keep the same
  model, dataset and grading rule. Each invocation receives a fresh output directory.
- **Open research** asks 12 questions without study names. The server counts every query
  toward the eight-call limit, including lookups that fail or return nothing. The unrestricted
  version has its own run. Each complete run collects 60 answers.
- **Named studies** supplies study names in 16 questions and collects 80 answers.
  All five sets rotate the starting tool condition between questions.

Only the guided condition appends the body of the [OnCo skill](../../.claude/skills/use-onco-graph/SKILL.md).
Both graph conditions use the same full-graph server. The evaluation deliberately disables
automatic skill discovery. It archives the hash of the actual system prompt and the source
file for the version tested. Correct answers and study roles earn credit independent of tool use.

## Using the skill in a checkout

For interactive research, a local MCP client can start the same read-only server.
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
| D · full-graph | C plus conflicts, evidence, claims, defeaters, cohorts, later cuts and the live decision engine |
| E · guided-graph | D with the research skill for combined decisions, new studies, briefs, open research and named studies |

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
corpus-verified allowlist. Unlisted citations fail even if real. Tasks grounded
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
