# OnCo Convex mirror

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](../../docs/convex/CUTOVER.md) lists what has landed and what still waits.

## Where to start

- [Convex overview](../../docs/convex/README.md) explains what the mirror holds and what the phase runs tested.
- [Storage](../../docs/convex/STORAGE.md) describes the tables, changesets and editions.
- [Operations](../../docs/convex/OPERATIONS.md) covers configuration, credentials and the six Bun
  command-line tools. Start with [build editions](../../docs/convex/OPERATIONS.md#build-from-an-edition)
  to reproduce the repository pin.
- [The Explorer query guide](../../docs/convex/EXPLORER.md) maps each view to the tables it reads and the rows it can show.

## Package layout

| Path | Contents |
| --- | --- |
| `convex/` | Table definitions, public queries, internal functions and the authenticated HTTP routes. Shared rules live in `convex/lib/`. |
| `src/edition-cutover.ts` | Promote the catalogue, results and graph together, materialise an edition, check it against the checkout and update the build pin. |
| `src/explorer-sync.ts` | Populate the [Explorer](../convex-explorer/README.md) and check its public queries. |
| `src/evidence-cli.ts` | Plan and review changesets, promote changes, cut and publish exports, and run the phase0 and phase3 drills. |
| `src/shadow-sync.ts` | Compare dumps, integrate evidence, restore an export and run the phase3b recovery drill. |
| `src/mirror.ts` | Queue, write and verify Git snapshots. |
| `src/ops.ts` | Collect feedback and measurements and write the dashboard snapshot. |
| `src/client.ts`, `src/evidence.ts` | Shared HTTP client, batching, hashing, changesets and export logic. |
| `src/*.test.ts`, `test/*.test.mjs` | Bun tests for the tools and JavaScript tests for authorisation, canonical JSON and graph schemas. |
| `fingerprint.mjs` | Node helper for comparing JSON. |
| `.convex/` | Ignored local state, including private configuration. Keep it out of Git. |
