# Working with OnCo records and merges

## Records

- Identify a paper by DOI and PubMed ID, a trial by registry ID. Check `npm run dedupe` through
  the [test runner](../TESTING.md#running-checks-on-modal) before adding records.
  [Contributing](../../CONTRIBUTING.md) covers registration and [ingestion](../INGESTION-WORKFLOW.md)
  covers paper results and source spans.
- Use `SpikeSupplement` in `src/data/spikes/index.ts` when another file owns the record. Its ID
  must exist. A spike needs a `cancerId`, so for records without a cancer, edit the owning array.
- Name a record for its subject. Ask indexes the name. A question about survivorship once outranked
  the answer to a benchmark question about tazemetostat.
- Match fragments at word boundaries. Test both the intended match and a near miss. Matching
  `imid` inside `pyrimidine` once put a myeloma medicine's clot warning on unrelated pages.
- Point `SCHEMATIC_ALIAS` directly at the drawing. It resolves one hop. Check
  `src/data/animated-wave8.test.ts`.
- Grade widely sold, unproven interventions using `evidence:<grade>` in `src/data/complementary.ts`.
  Include numbers only where the source states them.

See [cancer pages](../CANCER-PAGES.md), [family roll-ups](../CANCER-FAMILIES.md),
[source access](../DATA-SOURCES.md) and [tables](../TABLES.md). For visual changes check
`npm run audit:mobile` and `npm run audit:weight`. The [page weight check](../../scripts/page-weight.ts)
counts the hydration payload as well as the markup against `src/data/page-weight.json`.

## Merging

Integrate contributor changes one at a time and read each overlapping hunk. Preserve earlier
corrections to the same record and combine distinct array entries. Blindly keeping both versions
once left duplicate object properties and broken TypeScript across eleven overlapping PRs.

| Conflict | Resolution |
| --- | --- |
| Independent lines in an append-only log | Inspect the hunk before using `scripts/resolve-additive.py`. It keeps both sides. |
| `src/data/spikes/index.ts` | Use `scripts/resolve-spike-registry.py` and inspect the imports and array. |
| `scripts/spike-sources.ts` | Merge the map by key, preserving every registration once. The line-based resolver duplicates keys. Run `scripts/audit.test.ts` to catch missing files. |
| Reasoning slices | Follow the [ingestion workflow](../INGESTION-WORKFLOW.md) for that batch. |

Recheck the integrated result before pushing. If the remote moves, reconcile and check again.
Do not force-push over another agent's work.

## Live probes

When checking `onco.jlast.io` or `expert-gazelle-103.convex.{site,cloud}` (for example `/build-id.txt`,
`/skill.md`, `/mcp`, or route smoke tests), send `-A 'OnCo-Internal-Check/1.0 (<check-name>)'` so internal
checks stay separated from reader counts. See [Deployment](DEPLOY.md#internal-check-user-agent-and-reader-counts).
