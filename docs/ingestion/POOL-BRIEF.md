Pool {{POOL}} (wave {{WAVE}}). OnCo repository. Commit locally on your own branch, based on {{BASE}}; no push.

Papers, assigned to this pool only. Do not take others, even ones that look better: another pool may hold them.
{{PMIDS}}

Follow `.claude/skills/ingest-oncology-article/SKILL.md` and `docs/INGESTION-WORKFLOW.md`. AGENTS.md "Never" rules bind
you. Three rules decide most of the cost of a pool:

1. Read papers only through `scripts/reasoning/fulltext-digest.ts` (`--pmid`, `--grep`, `--section`, `--table`,
   `--check`). Never print raw XML, a whole JSON data file or a whole source file into your context: everything you
   read is re-sent on every later step. Use `rg -n` with a narrow pattern, or `sed -n` on a known range.
2. Write the pool as data plus one `definePool` call (`src/data/reasoning/ingestion-pool.ts`; docs/INGESTION-WORKFLOW.md,
   stage 4) and register it with one line appended to `src/data/reasoning/ingestion-pools.ts`. Never copy another
   pool's loop, and do not edit `paper-results.ts` or `reasoning/index.ts` for the pool. Read one migrated pool
   (`rg -l definePool src/data/reasoning`) for the shape, once.
3. Run `--check` on every span before writing it. A result quotes the paper it is keyed under.

Gates, on Modal (onco-modal-runner skill), two batches at most. Script names are exact:
- `npm run validate && npm run typecheck`
- `npx tsx scripts/reasoning/lint.ts`, `trace-lineage.ts --audit`, `check-freshness-ratchet.ts --strict-all-fields`,
  `verify-fulltext-spans.ts --pmid <your pmids>`, `ingestion-audit.ts --paper <pmid>` for each paper
- `npx vitest run src/lib/reasoning/gates.test.ts src/lib/paper-result.test.ts src/lib/reasoning/ask-reasoning.test.ts scripts/audit.test.ts`

A failure in a file you did not touch: compare with a Modal run on {{BASE}} before reporting it. Report: commit sha,
per paper PMID / results added / yield before and after / spans matched, gate results with trace paths.
