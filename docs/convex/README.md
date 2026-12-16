# Convex in OnCo

**Git is authoritative.** No edition loader exists yet. The public site builds from the corpus in Git.
Convex keeps a shadow copy of evidence so that an export can be compared with the same Git revision.
Publishing an edition moves a pointer inside Convex. It leaves the site unchanged.

## What reads the store

The standalone Explorer queries a catalogue of entities and links, a search index and saved counts.
For evidence details it can fetch the underlying revisions. A search hit, a live head and a row in a
published edition can refer to different versions. Check the sync commit and edition before comparing them.

On the public site, the browser at `/admin/ops/` can query `ops:dashboard` when
`NEXT_PUBLIC_OPS_CONVEX_URL` is set. It falls back to `public/ops-dashboard.json`.
Content pages have no Convex dependency. See the [architecture and measured scale](../ARCHITECTURE.md#measured-scale).

## Where to look

- [Storage](STORAGE.md) lists the tables, indexes and permissions. It explains how a proposed edit
  becomes a revision and how an export stays fixed while other edits land.
- [Operations](OPERATIONS.md) covers setup, sync and verification.
- [Explorer](EXPLORER.md) maps views to public queries and their limits.
- The [shadow runbook](SHADOW-RUNBOOK.md#the-runbook) gives the procedure for comparing successive Git revisions.
  Its [ledger](SHADOW-RUNBOOK.md#the-ledger) records what each run checked.

## What the experiments established

| Record | Result and boundary |
| --- | --- |
| [Phase 0](PHASE-0.md) | Staging checked result bodies, retries avoided duplicate writes and competing edits produced a conflict. Repeated exports at a fixed sequence agreed. Matching Git required comparing the results after schema processing. |
| [Phase 3A](PHASE-3.md) | The shadow edition carried the argument graph alongside results. The tests covered concurrent appends, publication order, repeat imports, retirements and scoped access. Review showed a diff for each changed record. [Decision E](PHASE-3.md#decision-e-taken-the-bundle-is-gone) replaced the prebuilt schema bundle with direct imports. |
| [Phase 3B](PHASE-3B.md) | Repeating a sync wrote nothing. The local restore recovered the content. Earlier history stayed in the source store. Ask, decision and payload checks matched Git after normalisation. Some ordering differed before normalisation. The experiment did not build pages from an edition. |
| [Shadow integrations](SHADOW-RUNBOOK.md) | The recorded changesets matched the differences between successive dumps. Comparing content hashes connected runs across disposable deployments. The [later comparison](SHADOW-RUNBOOK.md#fingerprints-and-parity) also checked that a deliberately changed copy produced different outputs. |

The [proposal](../CONVEX-DATA-PROPOSAL.md) and [cutover tests](../ingestion/CONVEX-CUTOVER-TESTS.md)
describe the questions the pilot set out to answer. A change of authority remains undecided.
