# Ingestion documentation

This folder holds the briefs, protocols, dated measurements and append-only data files for OnCo's paper ingestion pipeline. For the full five-stage procedure, read [the ingestion workflow](../INGESTION-WORKFLOW.md). For corpus-wide counts, read [the architecture overview](../ARCHITECTURE.md). For how gates run on Modal and in CI, read [testing and gates](../TESTING.md).

## Procedure

- [INGESTION-WORKFLOW.md](../INGESTION-WORKFLOW.md): the five-stage reference behind full-text ingestion (resolve primary source, deduplicate, extract for yield, wire into the argument graph, run Modal gates), plus parallel wave planning, ledger mirroring and the improvement loop.
- [ingest-oncology-article SKILL.md](../../.claude/skills/ingest-oncology-article/SKILL.md): compact worker checklist read once at pool startup. Maintained to a token budget.
- [COHORT-DEPTH.md](COHORT-DEPTH.md): analysis-preserving cohort protocol and worker review checklist for denominators, subgroup families, omnibus tests, shared bounds and interaction tests.

## Review result labels

After registering the results, run one Modal lookup for the pool with
`npx tsx scripts/check-paper-result-reviews.ts --open <pmids>`. Use space-separated PMIDs for papers
with result rows, including upgrades. Omit papers without results. Skip the lookup and both checks if
the list is empty.

1. Create or extend `src/data/paper-result-reviews/<pmid>.json` for each paper. Keep existing decisions.
   Include `pmid` as a string and `reviewedBy` naming the reviewer or model even if no labels need decisions.
2. Use the exact labels in `questions` as keys in `groups` or `endpoints`. Also decide every label in
   `endpointsWithoutId`. Use [PaperReviewSchema](../../src/lib/paper-result-v2.ts) for the allowed fields.
   For groups, check the arms on record and distinguish an assigned arm from a measured characteristic.
   For endpoints, choose `canonical` only for the outcome the article defines. Use `none` if the list
   has no such outcome.
3. For `arm`, `same-as` and `canonical`, copy supporting `evidence` verbatim and find it again in the
   assigned article, or only the pinned abstract for an abstract-only pool. Use `unsure` with a `note`
   explaining what is unclear. A decision changes registry links only. Leave result numbers and quotes alone.
4. Include both checks below in one job in the final Modal batch. Repeat after a review or result edit.
   Commit the review files with the pool. After adding or changing review files, run
   `npx tsx scripts/build-paper-result-review-index.ts` and commit the regenerated
   `src/data/paper-result-reviews/index.ts`; the checker fails while the index is stale. On a merge
   conflict in that file, take either side and rerun the script. The coordinator checks both success
   lines before merging.

```sh
npx tsx scripts/check-paper-result-reviews.ts <pmids> && npx tsx scripts/check-paper-result-reviews.ts --unanswered <pmids>
```

The first prints "Every review file checks." The second prints "Every question and endpoint has a decision."
A documented `unsure` counts as a decision.

## Abstract-only pools

Use this route for reports whose full text was unavailable to us. Check access first. A PMCID alone
establishes neither manuscript status nor the absence of XML. Use the [abstract brief](POOL-BRIEF-ABSTRACT.md)
printed by the planner. The default is 12 papers per pool. The planner skips existing abstract and full-text
results and applies the usual reservations, open assignments and review exclusions. Full-text plans can
still upgrade abstract rows.

```sh
L=scripts/reasoning/ingestion-ledger.ts
npx tsx "$L" plan --abstract-only --wave "$WAVE" --pools "$POOLS" --pmids "$PMIDS" --claim convex --write
# Worker Modal job named spans. Expand PINS from the brief and list only PMIDs with result rows.
npx tsx scripts/reasoning/verify-fulltext-spans.ts --abstract-only --pmid "$RESULT_PMIDS" --pins "$PINS" --strict --json
# Coordinator, after worker commit. Omit --verification to use the latest JSON spans job on this branch.
npx tsx "$L" record --pool "$POOL" --branch "$BRANCH" --commit "$SHA" --verification "$SPANS_LOG" --write
# Only for papers without original results, before merge
npx tsx "$L" disposition --pool "$POOL" --pmids "$NO_RESULTS_PMIDS" --reason no-original-results --write
npx tsx "$L" merge --pool "$POOL" --commit "$INTEGRATION_SHA" --write
npx tsx "$L" report --wave "$WAVE"
```

Omit `--write` for a dry run. Reprint a saved assignment with `npx tsx "$L" brief-replay --pool "$POOL"`,
supplying the original `--baseline-json` path if used. Use `--candidates queue.json` instead of `--pmids` for a ranked queue.
Each assignment source marks `section: "abstract"` and pins the provider and SHA-256 of the text,
without storing the abstract. Europe PMC is tried first, then PubMed efetch. Read the pinned text with
`npx tsx scripts/reasoning/abstract-source.ts --pins "$PINS"` and add `--check-batch <file>` for local checks.
The independent verifier refetches that provider and requires exact, contiguous source, context and conflict
quotes. A changed source needs review. A pool with no result rows needs dispositions and no span job.
`record` rejects incomplete or stale verification for abstract results. `report` shows the mode and counts
each retained verified result once. See the [wave workflow](../INGESTION-WORKFLOW.md) for shared gates and integration.

## Tooling

Run the pool checks on Modal in two steps.

1. Run `validate`, `pre` and `reviews` together. For `pre`, use `--cmd "pre=npx tsx scripts/reasoning/pool-precheck.ts --pmids 40063243,39815637"` with your pool’s PMIDs. Run both review checks for papers with results.
2. Only after step 1 passes, run `typecheck`, `gates`, `spans` and the per-paper audits together.

The pre-check exits non-zero for matching uncited null strata, unsourced claim numbers, missing survival evidence, stale notes, claims supported only by superseded cuts or unanswered doubts on randomized lines. A new cut can expose a problem on an older claim. Matches can include previously reviewed rows. Check the comparison and population before using an `additions` hint.

The “re-read these” prompt is advisory. For assigned-treatment comparisons, it lists adjusted or sensitivity ratios whose confidence interval excludes every unadjusted or main estimate with the same PMID, cohort, population, endpoint, measure, groups and subgroup. It skips interactions. Check the source table before changing a record. Adjustment can legitimately move an estimate. The prompt never changes the exit code.

For numbered supplement tables, `verify-fulltext-spans.ts` reports a separate `tableAudit`. It compares identifiers only. A caption can misname the endpoint. Review the file, page and table labels in `found`. These results leave quotation status and `--strict` unchanged.

- `right-table` means at least one matching row sits under the cited table number.
- `wrong-table` warns that every match resolves to another table.
- `unresolved` means the table citation is **unchecked**. Read the reported reason and inspect the source, even when the quotation itself matched.

Ingestion scripts live under `scripts/reasoning/`. Corpus-loading commands run on Modal; `pool-kit.ts`, `fulltext-digest.ts`, `table-grid.ts`, `wave-review.ts`, `ingestion-ledger.ts`, `abstract-source.ts`, single-file `check-results.ts` and local strict supplement verification with `pdftotext` run locally.

| Script | Role | Key flags verified in source |
| --- | --- | --- |
| `scripts/reasoning/fulltext-digest.ts` | Cached JATS XML and supplement reader | `--pmid`, `--pmcid`, `--abstract`, `--section`, `--table`, `--grid`, `--json`, `--max-rows`, `--grep`, `--max`, `--inventory`, `--region`, `--check`, `--check-batch`, `--available`, `--sources`, `--pdf`, `--supplement`, `--force-supplement`, `--page`, `--wide`, `--ocr`, `-h`, `--help` |
| `scripts/reasoning/table-grid.ts` | Offline JATS table geometry, header-to-column mapping, separate footnote verification (`footnoteCandidates` vs `uncheckedFootnotes`) and review flags | `--pmid`, `--pmcid`, `--table`, `--json` |
| `scripts/reasoning/supplements.ts` | Library backing supplement fetching (PMC manifest and Europe PMC ZIP), `pdftotext` layout and default text layers, DOCX XML, XLSX structure inventory and marker OCR leads | Used by `fulltext-digest.ts` and `verify-fulltext-spans.ts` |
| `scripts/reasoning/pool-kit.ts` | Code-generated pool guide, result schemas and slice summaries | `--kind`, `--field`, `--slice`, `--match`, `-h`, `--help` |
| `scripts/reasoning/check-results.ts` | Zod schema (`PaperResultSchema`), source-number and cross-file ID checker | Positional `<file.json> [...]` (no arguments checks all `src/data/*paper-results*.json`) |
| `scripts/reasoning/verify-fulltext-spans.ts` | Independent strict quotation verifier against fetched abstract, XML and supplement text layers | `--abstract-only`, `--pins`, `--pmid`, `--strict`, `--cloud-first`, `--no-supplement`, `--json`, `--trace`, `--limit` |
| `scripts/reasoning/ingestion-audit.ts` | Extraction yield scorer (8 checklist items, 70 per cent extraction and 30 per cent wiring) | `--summary`, `--top-backfill`, `--candidates`, `--slice`, `--paper`, `--scores-json`, `--baseline-json`, `--coverage`, `--json` |
| `scripts/reasoning/wave-baseline.ts` | Single Modal audit emitting shared wave score baseline and candidate queue | `--out`, `--base`, `--queue-out`, `--known-json` |
| `scripts/reasoning/ingestion-ledger.ts` and `ledger-mirror.ts` | Append-only wave planning, recording, reporting, diagnosis, improvement tracking and Convex mirror sync | `plan`, `record`, `disposition`, `reopen`, `merge`, `replay`, `brief-replay`, `report`, `diagnose`, `improve`, `import`, `export`, `parity`, `drain`, `pending`, `expired` |
| `scripts/reasoning/wave-review.ts` | Per-wave and per-setting efficiency, context residency sinks and Modal cost estimates | `--last`, `--wave`, `--json` |
| `scripts/check-paper-result-reviews.ts` | Review decisions and coverage for papers with results | `--open`, `--unanswered`, space-separated PMIDs |

Before changing a pool brief, save its original bytes under `docs/ingestion/briefs/<sha256>/` with
the same filename. The planner hashes the current template before filling it. Replay checks the
assigned hash against the current or archived template. Leave old ledger events unchanged.

## Dated measurements and research notes

These files are dated snapshots and research reports. They stay in place as historical evidence; check their dates before acting on them.

| File | Date | What it records |
| --- | --- | --- |
| [PARSERS.md](PARSERS.md) | 12 December 2026 | Benchmark of supplement, figure and PDF parsers (`pdftotext`, `marker-pdf` 2.2.1, `docling`, `pymupdf4llm`, Mistral OCR). The `pdftotext` supplement verifier and marker `--ocr` leads are wired into `supplements.ts` and `fulltext-digest.ts`. |
| [WORKER-CALIBRATION.md](WORKER-CALIBRATION.md) | 13 December 2026 | Replay of 128 recorded jobs through pool 302 and paired-comparison rules (`compare-workers.ts`). Its note naming Antigravity Sonnet as "the current operating choice" is dated 13 December 2026 and does not establish currency; check [the ops dashboard](../ops/README.md) for current effort breakdowns. |
| [TRACE-AUDIT.md](TRACE-AUDIT.md) | 13 December 2026 | Trace reconciliation through pool 376 (`f357f9c88`), covering 198 committed worker runs, 384 assigned paper slots and strict quotation replays. |
| [TRACE-OVERHEAD.md](TRACE-OVERHEAD.md) | 13 December 2026 | Pre-source-read fixed overhead and read-file residency split through pool 376. Frozen: tested verbatim by code (see below). |
| [CONVEX-CUTOVER-TESTS.md](CONVEX-CUTOVER-TESTS.md) | 13 December 2026 | Custody sizing and release-ordered acceptance tests for a Convex pilot, measured at `b604b8821`. |

Process changes logged as `improve` events in `ledger.jsonl` (13 entries recorded from 13 to 16 December 2026) track the hypotheses tested across waves; see [continual improvement](../ops/CONTINUAL-IMPROVEMENT.md) and [the ops overview](../ops/README.md).

## Data and frozen files: do not hand-edit

Code and tests read the files below directly. Never hand-edit them.

- **`POOL-BRIEF.md` and `POOL-BRIEF-ABSTRACT.md` (frozen):** `scripts/reasoning/ingestion-ledger.ts` renders the selected template and hashes its exact bytes. Hand-editing breaks replay matching against the 112 `brief-replay` entries in `ledger.jsonl`.
- **`TRACE-OVERHEAD.md` (frozen):** `scripts/reasoning/worker-overhead.test.ts` reads this file and asserts that 13 figures from `trace-overhead.json` appear in it verbatim.
- **`ledger.jsonl` (data, append-only):** Written by `scripts/reasoning/ingestion-ledger.ts` and read by `packages/convex-mirror/src/mirror.ts`, `packages/convex-mirror/src/ops.ts` and `scripts/reasoning/paper_archive.py` (which remains Python). Modify only through `ingestion-ledger.ts` subcommands.
- **`*.json` files (data):**
  - `cohort-pilot.json`: protocol configuration imported by `scripts/reasoning/ingestion-audit.ts`, `cohort-evaluation.ts` and `compare-workers.ts`.
  - `cohort-holdout.json`: frozen 20-family holdout set imported by `scripts/reasoning/ingestion-ledger.ts`, `cohort-evaluation.ts`, `cohort-evaluation.test.ts` and `scripts/reasoning/paper_archive.py`. Keep its entries out of prose and prompts.
  - `trace-audit.json`: aggregate audit snapshot written by `scripts/reasoning/audit-ingestion-traces.ts --raw --through 376 --snapshot`.
  - `trace-overhead.json`: aggregate overhead snapshot imported by `scripts/reasoning/worker-overhead.test.ts`.
