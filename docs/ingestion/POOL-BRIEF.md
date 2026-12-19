OnCo repository. Commit locally on your own branch, based on the base commit named at the end; no push.

The papers listed at the end are assigned to this pool only. Do not take others, even ones that look better: another pool may hold them.

Follow AGENTS.md. For startup read only `.claude/skills/ingest-oncology-article/SKILL.md` once and run
`npx tsx scripts/reasoning/pool-kit.ts` once. Use its output for examples, types, module and registration.
Skip the code it summarises and other pools. Look up only the relevant passage of `docs/INGESTION-WORKFLOW.md`
for supplements, PDFs or special cases and `docs/ingestion/COHORT-DEPTH.md` for complex cohort tables.
The coordinator handles selection, deduplication, tracing, wave evaluation and integration checks.

Before Modal, fix all failures from both local checks on the final JSON.
- `npx tsx scripts/reasoning/check-results.ts <file>` checks schema and numbers.
- `npx tsx scripts/reasoning/fulltext-digest.ts --check-batch <file>` checks locations, rows and headings
  against cached XML. Check appendices separately. The independent verification below still applies.

After registration, follow the skill's review step for each paper with results. Run `--open` on Modal
before step 1. Use space-separated result PMIDs for both review checks below, skipping them
only if there are no results. Include each review file in the commit.
After writing review files, run `npx tsx scripts/build-paper-result-review-index.ts` and commit the regenerated
`src/data/paper-result-reviews/index.ts` with them; the review checks fail while it is stale.

Run only these pool gates on Modal with the onco-modal-runner skill. Use the runner defaults and a separate job for each bullet.

Step 1. Run these jobs together.
- `validate` runs `npm run validate`.
- `pre` runs `npx tsx scripts/reasoning/pool-precheck.ts --pmids <pmid,pmid>` with all assigned PMIDs.
- `reviews` runs `npx tsx scripts/check-paper-result-reviews.ts <pmids> && npx tsx scripts/check-paper-result-reviews.ts --unanswered <pmids>`.

Step 2. Only after step 1 passes, run these jobs together.
- `typecheck` runs `npm run typecheck`.
- `gates` runs `npx vitest run src/lib/reasoning/gates.test.ts`.
- Name the job `spans` and run `npx tsx scripts/reasoning/verify-fulltext-spans.ts --pmid <pmid,pmid> --cloud-first --strict --json --no-supplement` (comma-separated, or repeat `--pmid`).
  For supplement quotes, omit `--strict` in this job and run the complete strict check locally with pdftotext,
  using `--cloud-first --strict --json --trace` without `--no-supplement`. Report the receipt digest, including
  any failed attempt. Repeat after the last result edit.
- Run `npx tsx scripts/reasoning/ingestion-audit.ts --paper <pmid>` once per assigned paper after editing.
  If supplied, copy the shared baseline to the untracked baseline file named at the end in your worktree before the batch.
  Pass `--baseline-json <baseline file>` to each audit. Remove that copy before committing.

On retry run failed, missing and changed-input jobs only. A result edit invalidates both steps.
Keep the successful traces for unchanged inputs. The coordinator runs `paper-result.test.ts`,
`ask-reasoning.test.ts` and `scripts/audit.test.ts` on the integrated wave.
The coordinator owns `lint.ts`, `trace-lineage.ts --audit`, `check-freshness-ratchet.ts --strict-all-fields` and
`eval.ts` once per integrated wave, plus identity, orphan, tone, style and stress tests. Flag ID and prose edits.
Never rerun gates on the base commit named at the end. Compare failures with the shared baseline and flag unknowns for the coordinator.
Report commit SHA, results added by PMID, before and after yields where measured, span matches and gate trace paths.

Pool {{POOL}} (wave {{WAVE}}). Base commit: {{BASE}}.
Papers: {{PMIDS}}
{{BASELINE}}
Baseline file if supplied: `scripts/wave-{{BASE}}.json`
