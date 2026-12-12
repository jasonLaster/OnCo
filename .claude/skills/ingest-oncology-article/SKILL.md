---
name: ingest-oncology-article
description: Ingest a peer-reviewed oncology paper into the OnCo corpus so that it yields everything it reports, or backfill a paper that is already there but thinly extracted. Use when asked to add, ingest, extract or backfill a paper, trial report or PubMed id, or to find which papers are under-extracted.
---

# Ingest an oncology article

The reference is `docs/INGESTION-WORKFLOW.md`; read it first on a new session. This file is the checklist to work
down. The corpus is public and cited, and its readers are patients: a page that is confidently wrong is the worst
thing it can ship.

## Before anything

- Never invent a fact, figure, citation or date. A source you cannot reach is a gap you name.
- Never cite an identifier you remember. Resolve each DOI and PubMed id through Crossref or Europe PMC and read the
  abstract that comes back. Get registry ids from ClinicalTrials.gov.
- Never copy patient data or anything from a private project into the repository. If you found a PubMed id in
  private material, the id is public and may be used; nothing else from where you found it may be.
- Work in your own git worktree. Do not ship, push or set `ONCO_PRODUCT_APPROVED`: data ships on its own, product
  changes wait for the owner.

## Procedure

1. **Pick the paper.** For a backfill: `npx tsx scripts/reasoning/ingestion-audit.ts --top-backfill 30`, or `--slice
   <name>`. For a new paper: you have a PMID or DOI.
2. **Resolve and read.** Fetch the full text (Europe PMC `fullTextXML` for the PMC id, saved to a scratch directory
   outside the repository). Fall back to the abstract and say so. Read the numbers from the raw text, not from a
   summary of it.
3. **Check what exists.** Search the corpus for the PMID, DOI and NCT id; run `npm run dedupe`; for a known paper,
   `ingestion-audit.ts --paper <pmid>`. Supplement the record that exists; do not write a second one.
4. **Extract down the checklist**: primary efficacy with interval and test; overall survival and its maturity;
   grade 3 or higher harms and discontinuations; subgroups and any interaction test; `timeOrigin` (write
   `not-stated` when the paper does not say); cohorts with sample sizes; supersession of an earlier cut.
   Every result needs a verbatim `source.text`. Put the results in a dated file `src/data/paper-results-backfill-<yyyy>-<mm>.json`
   registered in `src/data/paper-results.ts`.
5. **Add the paper record** if the corpus has none, in a dated `src/data/papers-*.ts` file registered in
   `src/data/index.ts`: DOI, PMID, trial, registration, `studyRole`, and a caveat that says only what the paper says.
6. **Wire it.** Cohorts, bindings, claims and defeaters in a dated module under `src/data/reasoning/`, appended to
   its slice in `src/data/reasoning/index.ts`. Write a defeater wherever the analysis limits the claim.
7. **Gate it**: `npx tsx scripts/reasoning/check-results.ts <file>`; `npx tsx scripts/reasoning/lint.ts` (target "0
   owed"); `npx tsx scripts/reasoning/eval.ts`; validate, typecheck, lint and the reasoning, tone and audit tests,
   on Modal through the `onco-modal-runner` skill rather than a busy laptop.
8. **Measure.** Re-run `ingestion-audit.ts --paper <pmid>` and report the before and after score and the items still
   below full credit, with the reason.

## Traps that have already cost a round

- A PubMed query for an absence claim needs the valid tag `randomized controlled trial[pt]`; `RCT[pt]` is not a tag and
  silently returns zero. Re-run every recorded query with the valid tag before you cite its count.
- A pattern fragment needs word boundaries.
- A record named as a question outranks the right answer in Ask; name it for its subject.
- A number that is not in `source.text` fails `check-results`; do not widen the quote to make it pass, cut the field.
- Two endpoints in one result must be two results.
- Cohort ids are unique across every slice.
- Never resolve contributor changes by union; read each hunk.

## Traps from the second backfill (wave 8)

- The gate is `scripts/reasoning/check-results.ts`, not `scripts/check-results.ts`. Give it no argument to check the whole corpus.
- Raise a thin legacy result in place (ids, cohort, `hypothesisTest`, `analysis`, `timeOrigin`) before adding a result for the
  same quantity: the audit picks an already wired result first, so a duplicate leaves the score where it was.
- `timeOrigin: "not-stated"` counts as missing in the typing score. An abstract that gives no clock cannot earn that item; do
  not add many timed abstract-only results hoping to raise it, they can lower it.
- An `adverse-event-table` takes no `id` and no `cohort`; Zod rejects both.
- `supersedes` goes on the LATER result and names the earlier result's id. It is needed only when two papers of one trial
  report the same endpoint family; a subgroup paper reads as another data cut, a ceiling the audit cannot tell apart.
- `interaction-untested` is not an applicability key. The lint may advise it; do not write it. A note for a gap the lint did
  not compute (a `clinicalStage` note on a trial that does not need one) is a "stale note" and fails.
- A claim statement may print a number only if a cited result carries it, sign included: a result quoting "−5.4" does not
  carry "5.4". Quote the figure as the source writes it, and keep trial names free of loose numbers ("ACCORD 11").
- Register a new backfill file in `src/data/paper-results.ts` (the `batches` array) and in `extend()` in
  `src/data/reasoning/index.ts`; the `SliceAddition` of each slice merges with the first backfill's.
- A PMC author manuscript can differ from the abstract (a 99.5% interval against a 95% one, 6.5 against 6.9 months). Keep both
  and mark the later one with `sourceConflict`; never choose silently.
- Verify every `source.text` against the fetched abstract or full text with a script before writing the file, not after.
