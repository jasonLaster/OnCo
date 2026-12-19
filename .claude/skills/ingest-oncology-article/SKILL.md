---
name: ingest-oncology-article
description: Ingest or backfill a peer-reviewed oncology paper, trial report or PMID in OnCo, or identify under-extracted papers.
---

# Ingest an oncology article

For a pool, use your assignment for scope, local preflight, Modal gates and handoff. This is the worker checklist.
For standalone work see `docs/INGESTION-WORKFLOW.md` for selection, dedupe, before/after audits, registration
and both gate sets. Coordinators use its parallel ingestion and improvement sections.

## Coordinators

When the full text is unavailable, use `ingestion-ledger.ts plan --abstract-only` (12 per pool) and
send its pinned brief unchanged. Follow [the abstract-only commands](../../../docs/ingestion/README.md#abstract-only-pools).
Workers use `abstract-source.ts` locally in place of JATS and the strict `--abstract-only` spans job
on Modal. Record its JSON and give papers without original results a `no-original-results` disposition
before merge. Keep the paper caveat explicit, including confirmed PMC manuscripts without readable XML.

## Identify and read

- Follow AGENTS.md. Pool workers hand off on their branch as assigned. Coordinators and standalone
  agents take in-scope changes through the requested integration and release checks without another sign-off.
  Only public identifiers may cross from private material. Never record where they came from.
- Run corpus commands and tests on Modal. Local Node exceptions under `scripts/reasoning/` are pool-kit,
  fulltext-digest, table-grid, wave-review, ingestion-ledger, check-results on one file and the complete
  strict supplement verification with pdftotext.
- Resolve every DOI and PMID via Crossref or Europe PMC and read the returned abstract. Use ClinicalTrials.gov
  for registry IDs and compare the registered title with the paper: some papers print another trial's NCT number.
  Use the right one and record the misprint as a caveat. Look up journal notices in PubMed `CommentsCorrections`
  (erratum, correction, expression of concern). Read and link each one, or say it could not be read.
  For PubMed absence claims rerun queries with `randomized controlled trial[pt]`, never `RCT[pt]`.
- Use `npx tsx scripts/reasoning/fulltext-digest.ts --available <pmid,pmid>` and narrow searches for PMID, DOI and
  NCT ID. Read the owning record once by ID. Upgrade existing records and results in place, including IDs,
  cohorts, tests, analysis and timing. Coverage excludes unmerged work.
- When upgrading an existing paper to full text, update its abstract-only caveat in `src/data/` in place.
  Run `eval-corpus-consistency.ts --check` and confirm `stale: 0`.
- When you rewrite a record's `tldr` or withdraw a result statement, grep the trial or drug name across
  `src/data` and correct every surface that repeats it: idea records, `src/data/simple/`, all eight
  `src/data/i18n/*.ts` lines and `trial-outcomes.ts`. No check detects a stale translation (pool 466, BWEL).
- Read only via the digest with `--pmid ID --pmcid PMC…`. Without a selector it prints the outline. Narrow with
  `--grep`, `--section`, `--table` or `--region`. Use `--help` for options. Save cohort `--inventory` once to a
  temporary file. Select rows by ID, showing shared headings and notes once. Keep logs and large JSON on disk.
  Never dump XML, whole data/source files or write a replacement fetcher.
- Quote only the keyed paper's own raw text verbatim. No snippets, summaries or borrowed meeting results.
  Name inaccessible sources and abstract-only coverage on the record. For DOI-only updates, PDF or supplement
  work consult workflow stage 1. Check appendices for omitted null strata. Only a matching text layer verifies
  a quote. OCR and figures are leads, never pass OCR to `--check`. Report manual checks separately.

## Verify before writing

- Check **every** `source.text` before writing. Script-check abstracts against the fetched abstract. For full text
  run digest `--check "<span>"` (add `--supplement` for appendices). It has no table location, so the final
  batch check takes precedence. Compare `--abstract` with Results and counts. Preserve conflicting versions
  with `sourceConflict` on the later one. Flag contradictions and withhold unsupported directions.
- Quote `context.text` and `sourceConflict.text` as one verbatim span or join verbatim fragments
  with “…” to mark omissions. Never add a period where you stopped quoting or silently join non-adjacent sentences.
- `--check` can print `match` for a figure caption that `--check-batch` then reports as `in-figure`. It is not a
  verified quote: leave the result out and name the gap (pool 349).
- A DOCX supplement is one "page" (`--supplement --page <file>.docx:1`), with tab-separated cells and uneven blanks.
  Drop the empty cells, join the rest with `|`, and pass that row to `--supplement --check`. Count the cells before
  assigning columns: a row for one sex can print fewer (pool 358, PMID 39043021).
- Keep printed categories such as pN3 and stage labels as printed. Add a definition only if the paper gives it.
- When log-rank and Cox results disagree for the same contrast, extract both and document the disagreement
  in `sourceConflict`.
- Prefer compact `--grid --table "Table 1"`. Use `--grid --json` only to machine-parse footnote or candidate strings.
  Inspect flags. `?` marks a lead. Use `columns[].contextHeaderRow` to find the arm or unit in `headers`.
  Copy only location and text. Verify arm alignment. Paths and later headings cannot supply a `contextHeader`.
  Use `footnoteCandidates` for checked notes. Never repair a printed value silently.
- Join consecutive cells from one row with pipes, preserving order and blanks. For a multirow adverse-event
  block use spaces only. Keep the result quote focused. Every number including its sign must be in that quote
  or relevant quoted context. Use `context` for Methods, follow-up or rate footnotes and `contextHeader` only
  for a single verified thead or all-th row of the named table. Legacy `source.tableHeader` supplies no numbers.
  Keep the actual `perPersonYears` denominator in source or context. For split thousands see workflow stage 3.
- A row's structured numbers (`nAnalysed`, group `n`, `followUp`) must appear in `source.text`, `context.text` (max 700
  characters) or a verified `contextHeader`, so a table row can carry n or follow-up, not both. Keep n, which the TTE
  ratchet needs. A `source.text` may be a contiguous multi-sentence span. Copy a `contextHeader` from
  `--grid --json` `headers[].text`, blank cells included. Run `fulltext-digest.ts --check-batch FILE` before Modal.
- Check arm totals, percentages, rounding, cell shifts and missingness against denominators. Compare eligibility,
  baseline, measurement timing and analysis populations. Keep pooled estimates out of conflicting subgroups.
  Check signed differences against arm order, rates and model coding. Preserve the sign even if direction is unclear.

## Extract in order

1. Declared primary endpoints including safety, effects, intervals, tests and analysis roles. One endpoint and
   one pairwise comparison per result and binding, with its own `group` and `referenceGroup`.
   Verify tests against their own row and column. Flag caption-only tests the verifier cannot check.
   Preserve shared bounds and rounded p-values without duplicating tests or treating printed zero as exact.
   For non-inferiority results, always record `testType: "non-inferiority"`, `margin`, and `marginScale` — never
   a bare `pValue` without the test type and margin.
2. Overall survival with maturity, events and follow-up. Keep observed and net survival separate. Log-rank tests
   compare curves, so record them separately from single-time rates.
3. Grade 3 or higher harms and discontinuations by arm. Check the observation window for each outcome, keep
   all-cause and treatment-related discontinuations separate, and store structured adverse-event table/row
   summaries rather than over-atomizing P-only or single-cell fragments.
4. Subgroups, including null and sensitivity results. Read the Discussion for further breakdowns. Never infer
   intersections from margins or interactions from differing directions. Record untested consistency as an
   effect-modification claim without a test. When a paper reports both a composite event-free measure and a direct
   score or endpoint (for example, ENZAMET cognitive deterioration-free survival alongside the direct cognitive
   functioning score), extract and cite BOTH so the composite cannot hide an opposite direct-score effect. For
   complex analyses, omnibus tests, interactions or joint groups use the worker checklist in
   `docs/ingestion/COHORT-DEPTH.md` before extraction.
5. For every time-to-event and subgroup result, record `n` per arm (or `nAnalysed`), `nEvents` when stated,
   follow-up duration (`followUp`), and `timeOrigin`. Use `sequencing` only when follow-up starts there. Use
   `birth` and `timeScale: "attained-age"` only for an explicit age-zero window (ages 0 through 74 give a 75-year
   landmark, not follow-up duration). Unknown starts take `not-stated`, which still scores missing.
6. Record cohort sizes and containment with globally unique cohort IDs. Keep clinical and postoperative stage
   distinct. Leave fitted sample sizes unknown unless supported.
7. For the same trial and endpoint family keep earlier cuts, point `supersedes` from the later result to the
   earlier ID, and cite only the latest cut on the head claim. Check subgroup papers for true replacement.

## Encode and bind

In `pool-kit.ts`, each `--field` applies to every `--kind` in the same call. Use the kit's examples. Consult
workflow stage 3 for model, test and timing details, especially time-specific hazard ratios.

- Run `pool-kit.ts --slices` for exact slice IDs such as `tnbc-residual`, `ovarian-recurrent` and `pleural-mesothelioma`.
- Before reading a slice file, run `pool-kit.ts --slice <name>` for cohorts, situations, interventions and allowed notes.
- Before Modal, always address `check-results.ts` TTE sample-size and `timeOrigin` warnings locally using the source so the `gates.test.ts` ratchets pass on the first batch.
- `observed-proportion` and `reported-percentage` require `assessment`, even for safety.
  Omit ID and cohort for `adverse-event-table`, `diagnostic-accuracy` and `correlation`.
- Extract explicit null results on their exact endpoint. For “no objective responses” without a denominator,
  use `event-count` with `events: 0` and bind to `objective-response`. Never substitute enrolment for the denominator.
- Bind reported dose-limiting toxicities to `adverse-event`. Keep the recommended dose in the statement
  and leave the dose multiple unbound unless there is a matching dose endpoint.
- Add a missing paper in dated `src/data/papers-*.ts`, registered in `src/data/index.ts`, with DOI, PMID,
  trial, registration, `studyRole`, sourced caveat and inbound link. Name records for their subject.
- Use dated `src/data/paper-results-fulltext-pool<N>-<area>-<date>.json` and
  `src/data/reasoning/ingestion-backfill-pool<N>-<area>-<date>.ts`. Append only the kit's registry line.
  Never read `paperResults` at import, copy a loop or edit `paper-results.ts` or `reasoning/index.ts` for a pool.
- Bind each citable result to the exact situation and endpoint. Read the endpoint's comment in
  `src/lib/reasoning/argument-schema.ts` before binding; if no exact endpoint matches (e.g. time to next
  treatment is not `time-to-treatment` and stable disease/disease control is not `objective-response`),
  leave the result unbound at paper level. Leave unrepresentable populations unbound.
  Give the declared primary endpoint (including phase 1 safety) a claim even when the enrolled population
  is mixed, using a union binding with an explicit population note. When a trial pools many tumour types without
  figures for each, use `{ cancer: "metastatic-cancer", disease: ["solid-tumours"] }`, never one of its cancers.
  Make `nAnalysed` specific to the exact model or contrast rather than copying a larger parent cohort `n`.
  Recompute any 2×2 Fisher/chi-square p-value from printed counts and record a `sourceConflict` when it
  does not reproduce. For simulation or modelling papers, encode one row per table row, attach an `open`
  defeater, and explicitly label any restated model input.
  Cite from a claim and give a plain-language defeater for each limitation, including post hoc, no alpha,
  interim, small adaptive arms and nested populations. Override default randomised-effect rules for descriptive,
  single-arm, prognostic and modifier readings. A subgroup, exploratory, post hoc or secondary per-protocol row is
  kind `rate`, even when it compares randomised arms. Use `descriptiveAnalysis` from `ingestion-pool.ts` and keep its
  randomised inference. Mark uncontrolled comparisons with `uncontrolled` (stage 4).
  Cover actual applicability gaps only. Never write `interaction-untested` as a key.
- Write every numeric claim `statement` (not only decision-cited claims) to stand alone without opening the JSON:
  name the study or cohort (trial name or first author), disease and clinical setting, compared arms or regimen,
  and the exact primary figure with denominator or 95% CI, using proper singular/plural agreement (`1 was`, never
  `1 were`). Trial-name digits (`KEYNOTE-355`, `PACIFIC-5`, `CheckMate 227`, `DESTINY-Breast05`, `CBCSG010`) are
  allowed and skipped by the number gate (`src/lib/reasoning/gates.test.ts:258-260`) — ALWAYS name the trial or
  cohort in claim statements and never omit trial names out of fear of "loose digits" (only avoid unrelated loose
  digits such as publication years or numeric protocol suffixes absent from the cited quote). When a disposition
  or analysis-population count conflicts with the abstract (e.g. randomised versus mITT), state that contrast
  plainly in the statement. Classify discontinuations caused by adverse events or toxicity as `safety` claims
  (`kind: "safety"`), never mere trial conduct.
- Re-read each claim before the gates. Exploratory, post hoc, nominal or untested results state the estimate, never
  "prolonged", "improved" or "reduced". A wide interval is not "similar" or "no difference". If the trial missed its
  primary endpoint, every secondary and subgroup claim's limit says so. Groups formed after randomisation
  (responders, completers) are observational. State no reason or limit the paper does not give. Apply this to
  `tldr`, `summary` and `whatItMeans` too.
- Look at every figure before writing that a number, interval or event count is "not printed". If a figure and the text
  give different values for one estimate, keep the text's value and record a `sourceConflict`. Say when a P value is
  one-sided. Beside an association with response or toxicity, give the landmark result if the paper has one.
- Check that a printed P value belongs to the counts beside it. Read the table footnote and recompute it roughly: it may
  test a trend across all grades, or be repeated from another analysis. If it does not fit, say what it tests or leave
  it out with a reason. Never replace it with your own calculation.
- Before writing that a figure, table or supplement cannot be read, open the typeset article and retry the supplement.
- If both arms later received the same drug, say so beside safety results that cover the whole study.
- Figures in defeaters and caveats need a source as well. On the final commit run
  `eval.ts --only v4-e2e-free-text-numbers,adv-overlap-hygiene --strict` on Modal. It must exit 0.
- Keep signs in claims and avoid loose digits in labels, names and summaries. Follow house style outside
  quotations, including “to” for ranges and glossary-defined abbreviations in summaries. Flag gaps and reasons.

## Review result labels

After registration, run `npx tsx scripts/check-paper-result-reviews.ts --open <pmids>` on Modal
(space-separated PMIDs with results). Create or extend `src/data/paper-result-reviews/<pmid>.json`
for each, even with no open labels. Follow [the review steps](../../../docs/ingestion/README.md#review-result-labels).
Decide every questioned label and endpoint without an id. Quote the assigned source verbatim. Use
`unsure` with a note for ambiguity. Keep results unchanged. Run both review checks in the pool batch. Then run `npx tsx scripts/build-paper-result-review-index.ts` and commit the regenerated `src/data/paper-result-reviews/index.ts` with the review files.
