# Convex in OnCo

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](CUTOVER.md) lists what has landed and what still waits.

## What reads the store

The store holds six groups of tables. [Storage](STORAGE.md) lists every one.

```mermaid
flowchart LR
  CS[Changeset: staged puts and retirements] -->|promote| RV[Revisions, heads and bodies]
  RV -->|record at a sequence| ED[Immutable edition with manifest hash]
  ED -->|publish| PP[Published pointer]
  ED -->|materialise and pin in Git| B[Static build, opt-in]
  RV --> RM[Explorer read model: catalogue, edges, evidence and claims indexes]
  RM --> EX[Explorer]
  PP --> EX
```

| Group | What it holds | Who reads it |
| --- | --- | --- |
| Evidence and revisions | Every record as immutable bodies, with heads, revision history, changesets and editions. | Edition commands, the Explorer's detail views |
| Explorer read model | A catalogue, connections, an evidence index, a claims index, cached articles and saved totals. | The Explorer |
| Ingestion | The ledger mirror, assignments, span checks and the queue of papers awaiting ingestion. | The ledger command, the Explorer's Ingest page |
| Evaluations | Registered inputs, runs, cases and file checks. | The Explorer's Evals page |
| Operations | Feedback, Modal runs, billing and token aggregates. | `/admin/ops/` and the Explorer's Ops page |
| Research | Private journals and one reviewed public release. | The Explorer's Research page reads the release only |

The standalone Explorer reads twenty public functions: eight `explorer:*` queries, ten further queries
for the ingest queue, the research board, the evaluation archive and operations, and two actions that
read an article and parse a search phrase. [The Explorer guide](EXPLORER.md) lists each with its limits.
Every write goes through authenticated routes with [scopes](STORAGE.md#access-scopes).

For evidence details the Explorer can fetch the underlying revisions. A search hit, a live head and a
row in a published edition can refer to different versions. Check the sync commit and edition before
comparing them.

A hosted deployment serves the Explorer. On 18 December 2026 it reported published edition 23.
[System architecture](../ARCHITECTURE.md#what-is-live) records the check.

On the public site, the browser at `/admin/ops/` can query `ops:dashboard` when
`NEXT_PUBLIC_OPS_CONVEX_URL` is set. It falls back to `public/ops-dashboard.json`.
Browsers read static content pages with either build input. See the [architecture and measured scale](../ARCHITECTURE.md#measured-scale).

## Where to look

- [Storage](STORAGE.md) lists the tables, indexes and permissions. It explains how a proposed edit
  becomes a revision and how an export stays fixed while other edits land.
- [Operations](OPERATIONS.md) covers setup, sync and verification.
- [Explorer](EXPLORER.md) maps pages to public queries and actions and their limits.
- [Bets and hypotheses](RESEARCH.md) covers the public research board, private journals, replay and forecast scoring.
- [Where to edit a record](CUTOVER.md#until-the-switchover-where-a-record-is-edited) covers the current workflow.
  The [historical runbook](SHADOW-RUNBOOK.md#the-runbook) and its [ledger](SHADOW-RUNBOOK.md#the-ledger)
  record how earlier experiments compared successive Git revisions.

## What the experiments established

| Record | Result and boundary |
| --- | --- |
| [Phase 0](PHASE-0.md) | Staging checked result bodies, retries avoided duplicate writes and competing edits produced a conflict. Repeated exports at a fixed sequence agreed. Matching Git required comparing the results after schema processing. |
| [Phase 3A](PHASE-3.md) | The shadow edition carried the argument graph alongside results. The tests covered concurrent appends, publication order, repeat imports, retirements and scoped access. Review showed a diff for each changed record. [Decision E](PHASE-3.md#decision-e-taken-the-bundle-is-gone) replaced the prebuilt schema bundle with direct imports. |
| [Phase 3B](PHASE-3B.md) | Repeating a sync wrote nothing. The local restore recovered the content. Earlier history stayed in the source store. Ask, decision and payload checks matched Git after normalisation. Some ordering differed before normalisation. The experiment did not build pages from an edition. |
| [Shadow integrations](SHADOW-RUNBOOK.md) | The recorded changesets matched the differences between successive dumps. Comparing content hashes connected runs across disposable deployments. The [later comparison](SHADOW-RUNBOOK.md#fingerprints-and-parity) also checked that a deliberately changed copy produced different outputs. |
| [U3 edition comparison](CUTOVER.md#what-the-measurements-cover) | On 16 December 2026 at `379a7a753`, a disposable local Convex deployment reproduced every catalogue entity under strict field comparison and 8/8 Git fingerprints under both Bun and Node. The static export remains unverified. |

The [proposal](../CONVEX-DATA-PROPOSAL.md) and [cutover tests](../ingestion/CONVEX-CUTOVER-TESTS.md)
describe the questions the pilot set out to answer. The [decisions log](../DECISIONS.md) records the owner’s answers and the questions still open.
