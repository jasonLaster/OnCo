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

## Backfill Explorer articles

From the repository root, use the mirror configuration and token described in
[Operations](../../docs/convex/OPERATIONS.md). The default target is the loopback configuration.
Remote targets require both HTTPS and `--allow-remote`, including for status.

```sh
bun run packages/convex-mirror/src/article-backfill.ts --status
bun run packages/convex-mirror/src/article-backfill.ts --limit 20
bun run packages/convex-mirror/src/article-backfill.ts --only-missing --workers 4
bun run packages/convex-mirror/src/article-backfill.ts --retry-pdf
bun run packages/convex-mirror/src/article-backfill.ts --retry-fulltext
```

Pass `--config FILE` to select a configuration. Restrict writes with `--pmids PMID,PMID`.
The CLI loads the reasoning pools, then selects only PMIDs with extracted results.
The limit applies after filtering and resume checks. Progress goes to stderr and the final JSON to stdout.

- `--status` reads coverage for the entire extraction set. `remaining` counts papers still eligible
  for the default run. The separate file counts show how many raw originals are actually stored.
- The default run skips rows with parsed content and a recorded PDF outcome. Rerun the same
  command after interruption. Use `--retry-pdf` for unavailable or failed PDFs and
  `--retry-fulltext` for rows missing parsed full text or raw XML. Each retry leaves the other file alone.
- The tool uses Europe PMC and NCBI metadata, including the [PMC Cloud dataset](https://pmc.ncbi.nlm.nih.gov/tools/pmcaws/).
  Only OA sources qualify for raw downloads. A PMCID alone does not establish OA.
  Keep the source attribution and check individual reuse terms before redistribution.
- Uploads are separate from the database transaction. An interruption between a successful upload
  and the upsert can leave an unattached object. Committed replacements delete superseded files.
  Review `failed`, `xmlErrors` and `pdfErrors` in the summary for PMIDs that need attention.
