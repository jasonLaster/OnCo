---
name: ingest-oncology-article
description: Ingest a peer-reviewed oncology paper into the OnCo corpus so that it yields everything it reports, or backfill a paper that is already there but thinly extracted. Use when asked to add, ingest, extract or backfill a paper, trial report or PubMed id, or to find which papers are under-extracted.
---

# Ingest an oncology article

Use this checklist with `docs/INGESTION-WORKFLOW.md`. For an assigned pool, start with the reading guide in
`docs/ingestion/POOL-BRIEF.md`. For other work read the workflow first. The corpus is public and cited.
Its readers include patients.

## Before anything

- Never invent a fact, figure, citation or date. A source you cannot reach is a gap you name.
- Never cite an identifier you remember. Resolve each DOI and PubMed id through Crossref or Europe PMC and read the
  abstract that comes back. Get registry ids from ClinicalTrials.gov.
- Never copy patient data or anything from a private project into the repository. If you found a PubMed id in
  private material, the id is public and may be used; nothing else from where you found it may be.
- Work in your own git worktree. Do not ship, push or set `ONCO_PRODUCT_APPROVED`: data ships on its own, product
  changes wait for the owner.
- Run no Node on the laptop: no `node`, `npx`, `tsx`, `vitest`, `tsc`, `eslint` or `npm run`. Parallel worktrees ran
  the host out of memory. Every script and test goes to Modal (below); the laptop keeps `git`, `grep`, `curl`, small
  `python3` and file edits. Four small reading tools are the exception and run locally, because they load no corpus
  build: `scripts/reasoning/pool-kit.ts`, `fulltext-digest.ts`, `ingestion-ledger.ts` and `check-results.ts` on one
  file. A Modal round trip for each paper lookup would cost more than it saves.

## Procedure

1. **Pick the paper.** For a backfill: `ingestion-audit.ts --top-backfill 30`, or `--slice <name>` (on Modal). For a
   new paper: you have a PMID or DOI.
2. **Resolve and read, through the digest.** `scripts/reasoning/fulltext-digest.ts` fetches the JATS once, caches it
   under `~/.cache/onco-jats`, and prints only what you ask for. Do not read raw XML into context and do not write
   your own fetch-and-parse script: in one pool that cost about 25 throwaway scripts, a third of which failed.
   Fall back to the abstract when there is no PMC copy, and say so. It needs `jsdom`; if the worktree's
   `node_modules` lacks it, run it on Modal or set `NODE_PATH` to a complete checkout's `node_modules`.

   ```sh
   D=scripts/reasoning/fulltext-digest.ts
   npx tsx $D --available <pmid,pmid,...>      # PMCID or no-pmc, and which corpus files already key the PMID
   npx tsx $D --pmid <pmid>                    # outline: sections with sizes, tables with shape, figures, supplements
   npx tsx $D --pmid <pmid> --grep "hazard ratio|grade 3"   # matching sentences, tagged with their section
   npx tsx $D --pmid <pmid> --section "Adverse"           # one section's prose
   npx tsx $D --pmid <pmid> --table 2                     # one table, cells joined by " | "
   npx tsx $D --pmid <pmid> --check "<span>" --check "<cell | cell>"   # would the span verifier match it?
   # Supplements: Europe PMC's open-access ZIP, fetched once, cached under ~/.cache/onco-jats/supp/<PMCID>/
   npx tsx $D --pmid <pmid> --supplement                        # files, types, PDF pages; Table S4 / eFigure 2 lines per page
   npx tsx $D --pmid <pmid> --supplement --grep "Any AE|Rash"   # matching lines, with file and PDF page
   npx tsx $D --pmid <pmid> --supplement --page <file>:<n>      # one page, pdftotext -layout, padding squeezed
   npx tsx $D --pmid <pmid> --supplement --check "<span>"       # which file and PDF page hold it, as the verifier judges
   npx tsx $D --pmid <pmid> --supplement --ocr <file>:<pages>   # marker OCR of image-only pages and figures: LEADS
   ```

   A table row printed by `--table` is already in the verifier's cell form: a run of its cells joined by `|` is a
   valid `source.text` for a table span. Pipes hold within one row only: for a block of several rows (an
   `adverse-event-table`), join all the cells with spaces and no pipes. `--check` takes no table location, so a span
   it matches can still fail `--check-batch` (a cell holding two paragraphs, or a figure dash printed as a hyphen);
   treat `--check-batch` as the answer. Run `--check` on every span before writing the JSON, then
   `verify-fulltext-spans.ts --pmid <pmid>` as the gate. A supplement span found in a supplement's text layer
   (pdftotext, or a DOCX's XML) is `matched-supplement`, a verified quote; write its PDF page index in the location,
   which can differ from the printed page. OCR output from `--ocr` can never be verified: compare each value with the
   page image, and never pass it to `--check`. Supplement mode needs poppler, which the Modal image lacks: run it
   locally, and on Modal pass `--no-supplement` to the verifier.
3. **Check what exists.** `--available` above names every corpus file that already keys the PMID. A paper another
   pool already took this round is not yours: CheckMate 9ER and TOWER each went into three pools in one wave. `--available` sees only merged files, not
   pools still running, so in a parallel round take only the PMIDs your brief assigns.
   Search for the DOI and NCT id with `grep -n` (or `rg -n`). Run `npm run dedupe` and, for a
   known paper, `ingestion-audit.ts --paper <pmid>`, both on Modal. Supplement the record that exists; do not write a second one.
4. **Extract down the checklist**: primary efficacy with interval and test; overall survival and its maturity;
   grade 3 or higher harms and discontinuations; subgroups and any interaction test; `timeOrigin` (write
   `not-stated` when the paper does not say); cohorts with sample sizes; supersession of an earlier cut.
   Every result needs a verbatim `source.text`. Put the results in a dated file, `src/data/paper-results-fulltext-pool<N>-<area>-<yyyy>-<mm>.json`
   for a pool; the pool's registry line (step 6) registers it.
5. **Add the paper record** if the corpus has none, in a dated `src/data/papers-*.ts` file registered in
   `src/data/index.ts`: DOI, PMID, trial, registration, `studyRole`, and a caveat that says only what the paper says.
6. **Wire it.** A pool module under `src/data/reasoning/` is data plus one call: `additions` (cohorts per slice),
   `designs`, `limits`, `readings` (`[result, design, endpoint, limit, statement]`) and
   `export const pool<N> = definePool({ pool: <N>, results: batch, additions, designs, limits, readings })` from
   `src/data/reasoning/ingestion-pool.ts`, which writes each binding, claim and `-limit` defeater. Where your rows read
   differently from `DEFAULT_RULES` (rates, single-arm rows, prognostic associations, effect modifiers), pass `rules`;
   never copy a loop. Register it with one line appended to `src/data/reasoning/ingestion-pools.ts`, and touch neither
   `paper-results.ts` nor `reasoning/index.ts`. Write a defeater wherever the analysis limits the claim
   (docs/INGESTION-WORKFLOW.md, stage 4).
7. **Gate it, on Modal.** Every command below runs in a Modal sandbox through the `onco-modal-runner` skill; the
   recipes are under "Run the gates on Modal". Then work down the pre-commit checklist below.
8. **Measure.** Re-run `ingestion-audit.ts --paper <pmid>` and report the before and after score and the items still
   below full credit, with the reason.

## Coordinating a wave

A coordinator plans, briefs, records and reports through `scripts/reasoning/ingestion-ledger.ts` (see "Running
ingestion in parallel" in `docs/INGESTION-WORKFLOW.md`). Brief pools with the text `plan` prints, `record` each pool
when it finishes, `merge` when it lands, and put the `report` table in the milestone changelog. Do not hand-write a pool
brief or let a pool choose its own papers.

After each task finishes, `record` it (with `--kind` when it is not a pool) and run `diagnose` on its branch; once per
milestone, make one change to the process that the diagnoses point at and log it with `improve`, so the next `report`
shows whether it helped. A worker writing a pool reads `scripts/reasoning/pool-kit.ts` output, not the source files.

## Traps that have already cost a round

- A parser or model may find a row; only a text layer may verify it. A supplement table can be quoted when its text
  is in the PDF's own text layer (`pdftotext -layout`). A number read by OCR or a vision model (Mistral, marker,
  docling) from an image, a figure or a scan is a lead until a person compares it with the image: Mistral read 26 of
  54 numbers at risk correctly on one Kaplan-Meier page and repeated one panel's numbers for another
  (`docs/ingestion/PARSERS.md`).

- A result quotes the paper it is keyed under. A figure found only in a meeting abstract is not a result of the later
  paper that restates it, and a sentence from a search snippet is not a verified quote: if no reachable page shows the
  raw text, name the gap rather than record it (APHINITY, December 2026).

- A PubMed query for an absence claim needs the valid tag `randomized controlled trial[pt]`; `RCT[pt]` is not a tag and
  silently returns zero. Re-run every recorded query with the valid tag before you cite its count.
- A pattern fragment needs word boundaries.
- A record named as a question outranks the right answer in Ask; name it for its subject.
- Omit a number if neither the source quote nor its relevant context supports it. Keep quotes focused on the result.
- `check-results` does not count numbers in `source.tableHeader`. When an arm size is printed only in the column headings,
  quote the headings as `context` too (pool 361).
- Two endpoints in one result must be two results.
- Cohort ids are unique across every slice.
- Never resolve contributor changes by union; read each hunk.

## Traps from the second backfill (wave 8)

- The gate is `scripts/reasoning/check-results.ts`, not `scripts/check-results.ts`. Give it no argument to check the whole corpus.
- Raise a thin legacy result in place (ids, cohort, `hypothesisTest`, `analysis`, `timeOrigin`) before adding a result for the
  same quantity: the audit picks an already wired result first, so a duplicate leaves the score where it was.
- A hazard ratio printed for one time or one period of follow-up ("HR at 2 years" from a flexible parametric model, a
  piecewise ratio for the first 28 months) carries `effectTime`: `{ at }`, or `{ from, until }` with either end open. The
  number must be in the row's quotation. Type it only when the publication prints the ratio for that time. "5-year overall
  survival" from one Cox model is not such a ratio, so leave it untyped and never fill a time from an endpoint string. Set
  `hazards` only for the population and analysis the publication's test names. POSH (pool 288) is the worked example.
- `timeOrigin: "not-stated"` counts as missing in the typing score. An abstract that gives no clock cannot earn that item; do
  not add many timed abstract-only results hoping to raise it, they can lower it.
- An `adverse-event-table` takes no `id` and no `cohort`; Zod rejects both.
- `diagnostic-accuracy` and `correlation` take no `id` or `cohort` either. `hypothesisTest.pValue` is a number, with
  `relation: "less-than"` for a printed bound, and a regression `model` is `{ type, covariates }`.
- A supplement table can have columns swapped or shifted in some rows. Check that each row's counts add to the total
  and match its percentages over the printed column sizes before quoting it (pool 341, PMID 41284371).
- `supersedes` goes on the LATER result and names the earlier result's id. It is needed only when two papers of one trial
  report the same endpoint family; a subgroup paper reads as another data cut, a ceiling the audit cannot tell apart.
- `interaction-untested` is not an applicability key. The lint may advise it; do not write it. A note for a gap the lint did
  not compute (a `clinicalStage` note on a trial that does not need one) is a "stale note" and fails.
- A claim statement may print a number only if a cited result carries it, sign included: a result quoting "−5.4" does not
  carry "5.4". Quote the figure as the source writes it, and keep trial names free of loose numbers ("ACCORD 11").
- A pool registers in `src/data/reasoning/ingestion-pools.ts` only: one appended line, which lists both its results and
  its wiring. A pool module must not read `paperResults` at import (`paper-results.ts` imports the registry);
  `definePool` defers that. A non-pool backfill file still goes in `src/data/paper-results.ts` (the `batches` array)
  and `extend()` in `src/data/reasoning/index.ts`.
- A PMC author manuscript can differ from the abstract (a 99.5% interval against a 95% one, 6.5 against 6.9 months). Keep both
  and mark the later one with `sourceConflict`; never choose silently.
- Verify every `source.text` against the fetched abstract or full text with a script before writing the file, not after.
- `observed-proportion` and `reported-percentage` need `assessment`, safety rows included; a missing one fails every gate
  at import (pool 188 lost a Modal batch to it). The number check reads number words ("eight", "Twenty-five") and
  leading-dot p-values (".029"), so a count printed as a word can still be typed.

- A PMC author manuscript can print a sample size with a space after the comma ("n = 7, 180" in a figure legend), which
  `check-results.ts` reads as two numbers. Take the count from a Methods sentence that prints it whole, as `context`
  (pool 350, PMID 38504017).

## Run the gates on Modal

For an assigned pool, use the commands in the pool brief. The coordinator runs the corpus evaluation
and strict vignettes once on the combined wave. Keep the pre-commit checklist below, including the
identity and style checks for new records and edited prose. The example below is for standalone work.

`R=~/.claude/skills/onco-modal-runner/scripts/onco_modal.py`, run from the worktree. Call it as `uv run --script $R`;
`python3 $R` fails with "No module named 'modal'". Each `--cmd` is `name=command` in its own sandbox; repeat it to run
several at once, and `--pull` copies a file back into the trace, never into the worktree.

```sh
uv run --script $R run --worktree "$PWD" --label "ingest <pmid>" \
  --cmd "results=npx tsx scripts/reasoning/check-results.ts src/data/<file>.json" \
  --cmd "lint=npx tsx scripts/reasoning/lint.ts" \
  --cmd "lineage=npx tsx scripts/reasoning/trace-lineage.ts --audit" \
  --cmd "fresh=npx tsx scripts/reasoning/check-freshness-ratchet.ts --strict-all-fields" \
  --cmd "spans=npx tsx scripts/reasoning/verify-fulltext-spans.ts --pmid <pmid,pmid>" \
  --cmd "eval=npx tsx scripts/reasoning/eval.ts && npx tsx scripts/reasoning/eval-vignettes.ts --strict"
uv run --script $R run --worktree "$PWD" --gates validate,typecheck,lint
uv run --script $R run --worktree "$PWD" --cmd "t=npx vitest run src/lib/reasoning/gates.test.ts src/lib/paper-result.test.ts \
  src/lib/tone.test.ts src/lib/corpus-rules.test.ts src/data/paper-identity.test.ts src/data/orphans.test.ts \
  src/lib/reasoning/eval-v4-surfaces-stress.test.ts src/lib/reasoning/ask-reasoning.test.ts scripts/audit.test.ts \
  src/lib/reasoning/eval-v<newest>.test.ts"
uv run --script $R run --worktree "$PWD" --cmd "audit=npx tsx scripts/reasoning/ingestion-audit.ts --paper <pmid>"
```

Script names drift in briefs. These are the real ones: `trace-lineage.ts --audit` (not lineage-audit),
`audit-contradictions.ts`, `check-freshness-ratchet.ts --strict-all-fields` (not freshness-audit), and
`eval-multicancer-specialty.ts`. `ls scripts/reasoning` before running a name a brief gave you.
`ask-reasoning.test.ts` is in the list because a new result can change which claim Ask puts first.

`lint.ts` wants "0 owed"; `trace-lineage.ts --audit` exits 1 on any broken hop; the freshness ratchet exits 0 only at
0 stale and 0 mixed; `eval-vignettes.ts --strict` fails on known gaps too. A remote failure is real until shown
otherwise; read `~/.onco-modal/traces/<run>/jobs/<job>.log`.

## Sources the abstract leaves out

- **Supplementary tables.** When the abstract reports only the subgroups that differed, the null strata are usually in
  the appendix. Europe PMC serves an open-access paper's supplement as one ZIP:
  `curl -sL -o supp.zip "https://www.ebi.ac.uk/europepmc/webservices/rest/<PMCID>/supplementaryFiles"`. Unzip it into
  its own empty scratch directory outside the repository, read the table there (a PDF or DOCX may need text extraction;
  an image-only table cannot be read, so name the gap), and quote the row verbatim in `source.text` with `section`
  naming the supplementary table. A supplement table is evidence, not a reason to drop the abstract's own result.
- **DOI-only conference updates** (an ASCO or ESMO abstract, an online-first NEJM paper not yet in PubMed). Results are
  keyed by PubMed id, so such a cut cannot be a `PaperResult`. Resolve the DOI through Crossref, then record what it
  says as a defeater or quote whose `basis.quote` carries the meeting abstract's own words, a `doi.org` URL and
  `checkedOn`, labelled as a meeting abstract; `oes-adj-survival` in
  `src/data/reasoning/oesophageal-treatment/defeaters.ts` is the model. Never borrow or guess a PubMed id for it. When
  the full paper is indexed, ingest it as a result with `supersedes` and retire the quote.

## Shaping results

- **One comparison per result.** When a paper reports three or more arms, write a separate `PaperResult` and a
  separate binding for each pairwise comparison, with its own `group` and `referenceGroup`. A three-arm hazard ratio
  bound to the union of arms lets `compareOptions()` and `gradeClaim()` read one arm's effect as another's. Models:
  `arms.etAo`, `arms.etA` and `arms.etAoVsA` for ELEVATE-TN in `src/data/reasoning/cll-treatment/bindings.ts`, and the
  pairwise Dutch BCC bindings in `src/data/reasoning/bcc-treatment/bindings.ts`.
- **No superseded lines on a head claim.** A claim cites the latest cut. The history lives on the result: the later
  `PaperResult` names the earlier one in `supersedes`, and the earlier one stays in the corpus. Do not add an earlier
  cut as a second evidence line on the head claim: the graph turns each such line into an undermining "superseded"
  doubt on the claim (`src/lib/reasoning/argument.ts`), and `gates.test.ts` refuses a claim that rests only on
  superseded cuts.

## Traps from registry and rate pools

- `incidence-rate` needs its actual `perPersonYears` denominator (for example 100,000) in `source.text` or `context.text`. A table
  row rarely carries it, so quote the rate footnote or the Methods sentence as `context` (pools 326, 359, 365).
- A record written from an abstract can carry the abstract's mistake. On backfill, compare its findings with the Results
  and the counts: in pool 365 (PMID 39950102) the abstract reversed the direction of one change.

## Pre-commit checklist

- [ ] No orphan paper: every new paper record has an inbound link (the trial's or cancer's `keyPapers`, or a result
      that cites it); `src/data/orphans.test.ts` holds the floor.
- [ ] Every new PubMed id is in `src/data/paper-ids.json` and agrees with its DOI (`npx tsx scripts/paper-ids.ts` on
      Modal, then `src/data/paper-identity.test.ts`).
- [ ] No unsourced digit in an option label, an option summary, a defeater statement or an input label: the
      `v4-e2e-free-text-numbers` probe in `eval-v4-surfaces-stress.test.ts`. Spell out what no result carries.
- [ ] `verify-fulltext-spans.ts --pmid <pmid>`: every non-abstract span is `matched-*`; a figure or appendix span
      is a lead, not a verified quote.
- [ ] `check-freshness-ratchet.ts --strict-all-fields`: 0 stale, 0 mixed. A trial summary that still prints an earlier cut's figure fails.
- [ ] `tone.test.ts` and `corpus-rules.test.ts` pass: no em or en dash in a paper summary or anywhere rendered (write
      "to" for a range), and no trial or endpoint abbreviation in a `tldr` that the glossary does not define.
- [ ] `check-results.ts`, `lint.ts` ("0 owed"), `trace-lineage.ts --audit` and `eval.ts` all clean on Modal.
