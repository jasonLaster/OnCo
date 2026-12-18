OnCo repository. Work only in your assigned worktree on the base below. Commit locally, no push.
Read AGENTS.md and `.claude/skills/ingest-oncology-article/SKILL.md` once. Run
`npx tsx scripts/reasoning/pool-kit.ts` once for schema, binding and registration examples.
Use the abstract-only instructions here in place of the full-text and JATS steps.

Read only the assigned abstracts. Set PINS to the list below and run
`npx tsx scripts/reasoning/abstract-source.ts --pins "$PINS"`. Stop and flag any changed source.
Resolve each PMID and DOI. Resolve trial registration IDs on ClinicalTrials.gov and link only confirmed
matches. Record the trial, arms, endpoints and n only as the abstract states them. Never fill gaps
from the registry, another report, figures, tables or supplements. Flag missing details.

Quote only the abstract verbatim. Every result row must use `source.section: "abstract"`.
Each source, context and conflict quote must be a single exact substring, including punctuation and
spacing. Omit locations or start them with "Abstract". No table headers, ellipsis joins or repairs.
Add an abstract-only caveat on each paper record saying the full text was not available to us.
Check any PMC links for author manuscript status. For each confirmed manuscript, including those
marked below, also say a PMC author manuscript exists but no machine-readable full text was available
to us. A PMCID alone does not establish manuscript status.
Papers with no original results get no result rows. Report their PMIDs for a `no-original-results`
disposition. Never borrow findings. Upgrade existing paper records in place, register new papers and
follow the kit for pool registration and claims. Use a dated `src/data/paper-results-abstract-pool<N>-<area>-<date>.json` batch.

Before Modal run both checks on the final batch and fix every failure.
- `npx tsx scripts/reasoning/check-results.ts <file>`
- `npx tsx scripts/reasoning/abstract-source.ts --pins "$PINS" --check-batch <file>`

After registration, follow the skill's review step for each paper with results. Run `--open` on Modal
before the gate batch. Use space-separated result PMIDs for both review checks below, skipping them
only if there are no results. Quote only the pinned abstract in review evidence.
After writing review files, run `npx tsx scripts/build-paper-result-review-index.ts` and commit the regenerated
`src/data/paper-result-reviews/index.ts` with them; the review checks fail while it is stale.

Use onco-modal-runner for one batch with the following jobs. In spans, expand PINS into the command
before submitting it. List only PMIDs with result rows. Skip spans and batch checks if there are none.
- `npx tsx scripts/check-paper-result-reviews.ts <pmids> && npx tsx scripts/check-paper-result-reviews.ts --unanswered <pmids>`
- `npm run validate && npm run typecheck`
- Name the job `spans` and run `npx tsx scripts/reasoning/verify-fulltext-spans.ts --abstract-only --pmid <ids> --pins "$PINS" --strict --json`.
- Run `npx tsx scripts/reasoning/ingestion-audit.ts --paper <pmid>` for each assigned paper.
  If supplied, copy the shared baseline to the untracked baseline file below, pass it with
  `--baseline-json` and remove the copy before committing.
- `npx vitest run src/lib/reasoning/gates.test.ts`

Repeat verification after the last result edit. Report the commit, counts and gaps by PMID, span
matches, trace paths and any gate failures. The coordinator records, merges and runs integration checks.

Pool {{POOL}} (wave {{WAVE}}). Base commit: {{BASE}}.
Papers: {{PMIDS}}
PINS={{PINS}}
{{BASELINE}}
Baseline file if supplied: `scripts/wave-{{BASE}}.json`
