# Access to OnCo: web, API and MCP

OnCo records are served publicly without an API key, carrying the attribution line: `Data from OnCo (onco.cc), CC BY-NC 4.0; commercial use needs a licence`.

| Route | For | Where |
|---|---|---|
| Explorer web app | People | `https://onco.jlast.io` (React + Vite app over hosted Convex `expert-gazelle-103`) |
| Hosted MCP endpoint | Claude, Cursor and other assistants | `https://onco.jlast.io/mcp` (11 tools, keyless Streamable HTTP) and `https://onco.jlast.io/skill.md` |
| Reasoning/lineage/proof JSON exports | Scripts and audits | `scripts/build-reasoning-api.ts`, `scripts/build-lineage-api.ts`, `scripts/build-proof-api.ts` |
| Local session graph server | Research and evaluation runs in a checkout | `scripts/eval-agent-ablation/mcp-server.ts` |

The legacy static Next.js site (`onco.cc`), its `build-api.ts` bundle pipeline, and the `packages/onco-cli` and `packages/onco-mcp` packages were removed from this fork on 24 December 2026 (`onco.cc` remains upstream's).

## Reasoning, lineage and proof exports

The remaining static JSON exporters write under `public/api/v1/reasoning/`:

- `scripts/build-reasoning-api.ts`: graded claims, decision models and open-question indexes.
- `scripts/build-lineage-api.ts`: compact provenance lineage files for claims, decision options and model inputs.
- `scripts/build-proof-api.ts`: cryptographic proof bundles and release manifests.

Citation metadata is in `CITATION.cff`; tagged releases attach dataset bundles (see `.github/workflows/release-dataset.yml` and `docs/DISTRIBUTION.md`).

## Public agent endpoint

The hosted Convex deployment serves a keyless MCP endpoint at `https://onco.jlast.io/mcp` (Streamable HTTP, JSON replies,
stateless; the Explorer proxies it to the deployment's `.convex.site` origin). The skill an agent reads is
`https://onco.jlast.io/skill.md`, a hosted rewrite of `.claude/skills/use-onco-graph/SKILL.md` for these tools. The landing
page's Getting started section carries a copyable prompt, and `/evals/examples` shows the latest archived agent
answers over synthetic patient charts with every tool call.

Reads call the Explorer's public queries (`search_claims`, `get_claim`, `search_entities`, `get_entity`,
`get_paper_results`, `get_clinical_dossier`, `check_trial_fit_and_safety`, `verify_argument`). Writes, `create_claim` and `create_decision`, save drafts in the
`agentDrafts` table under an unguessable session id that the first write returns; `get_session` and `get_claim` read
them back. Drafts must cite existing claims or the session's earlier drafts, cap at 60 per session, are
never synced, reviewed or promoted, and can be read by anyone who holds the session id, so agents send public or
synthetic details only. The endpoint exposes no generic function dispatch and no corpus writes. Code:
`packages/convex-mirror/convex/agent.js` and `lib/agentTools.js`; test: `node --test packages/convex-mirror/test/agent.test.mjs`.

## Research with the argument graph

Use the [graph skill](../.claude/skills/use-onco-graph/SKILL.md) with the
[local session graph server](../scripts/eval-agent-ablation/README.md#using-the-skill-in-a-checkout).
It reads this checkout and adds two private drafting tools to the eight research tools.
User sessions save review candidates locally. Use `--read-only` to opt out.
The public package above has a different tool list.

For a public question, try `/use-onco-graph What evidence connects tumor-to-nipple
distance with nipple recurrence? Check the cohort and objections before describing
what the result supports.` Check the returned evidence against the original report.

| Question | Where to start | What to inspect |
| --- | --- | --- |
| What supports a claim? | `get_claim` with `id: "mst-close"`, `view: "map"` | Open the premise `mst-distance-nipple`. Compare its evidence with the objection `mst-no-distance-guarantee`. |
| Does a later analysis change the relevant estimate? | `get_supersession` with `resultIdOrPmid: "36228963"` | Follow the individual result links. Compare the endpoint, population and reported cut in the original and later papers. |
| What did a prior search actually cover? | `search_claims` with `kind: "absence"`, `query: "CAPPA"` | Read the matching claim in full. Check the search date, comparison and results available then. |
| What can a decision model represent? | `evaluate_decision` with only `modelId: "mastectomy-type-decision"` | Inspect the allowed inputs, or add `fieldQuery: "nipple"` for matching fields. Leave unknown facts out. |

Use public or synthetic inputs only. Interactive work does not create a scored run.
The [evaluation runner](../scripts/eval-agent-ablation/README.md#testing-the-graph-skill)
captures the prompts, responses and grades for a controlled comparison.
