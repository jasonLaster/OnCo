# Eval coverage map and gap audit

Measured on `33e80e436` (15 December 2026). This page lists what OnCo's evals measure, what nothing measures yet, and
the three suites added to close the most expensive gaps. Every number below was produced by a command named beside it.
Re-run the command rather than trusting this page once the corpus moves.

## What is measured today

| Area | Evals | What they prove | What they cannot see |
| --- | --- | --- | --- |
| Reasoning over the argument graph | `scripts/reasoning/eval.ts` (multi-axis composite), `eval-v6` to `eval-v18`, `eval-real-world*`, `eval-multicancer-specialty`, `eval-vignettes`; logic in `src/lib/reasoning/eval-*.ts` | Synthetic histories and trial populations run through the live decision models: safety gates, rechallenge, comedication, regulatory and proof grounding, bias, tumour-board humility. Known gaps are declared and reported as GAP or STALE | Whether the rows those models stand on were extracted correctly. Every probe is about trials and drugs |
| Quote existence | `verify-fulltext-spans.ts`, `fulltext-digest.ts --check`, `audit-quotes.ts`, `check-results.ts` | Each quote is in the paper's JATS body, table or footnote, cell order holds, and every number in a row appears in its quote | Whether the right number went under the right arm, whether an endpoint was skipped, whether the paper contradicts itself. A supplement location is a lead, not a match, unless pdftotext finds it (the Modal image has none) |
| Extraction depth | `ingestion-audit.ts`, `ingestion-yield`, `wave-baseline.ts`, `yield-baseline.ts` | How much of each paper has been extracted, and which papers to backfill next | Correctness of what was extracted |
| Corpus integrity | `scripts/audit.test.ts`, `npm run validate`, `src/data/*.test.ts` (30 files), `paper-identity.test.ts`, dedupe | Schema, ids, registries, duplicate records, paper identity | Content truth |
| Reader-facing text | `src/lib/tone.test.ts`, patient-safety and red-card tests, `link-sense-audit` | House style, tone, wrongly matched safety cards, word-boundary fragments | Numbers inside the prose |
| Ask | `src/lib/ask.test.ts` and `scripts/ask-recall.ts` (extractive recall and rubric floors over `src/data/benchmark`), `ask-pipeline.test.ts`, `ask-reasoning.test.ts` | Retrieval recall and answer rubric for the benchmark questions, which are mostly drugs, trials and approvals | Observational, registry, screening, workforce and access questions; whether the composed answer states the figure |
| Page cost | `page-weight.ts --check`, `audit:weight`, `audit:mobile`, `client-bundle.test.ts` | What a reader downloads, against a ratchet | – |
| Worker cost | `ingestion-ledger.ts report`, `worker-overhead.ts`, `worker-trajectory.ts`, `agent-diagnose.ts` | Per-pool tokens, medians by provider, model and setting, before/after medians for each recorded `improve` | No regression check: nothing fails when a wave gets more expensive |
| Convex edition | `packages/convex-mirror/test_*.py` (39 tests), `test/*.test.mjs`, `mirror.py verify`, ledger `parity()` | Mirrored rows and fingerprints match Git; the ledger export reproduces the same report | Whether a reader gets the same page, ranking or Ask answer from the Convex edition as from the static build (step 4 of `docs/ingestion/CONVEX-CUTOVER-TESTS.md` is written down, not automated) |

## Gaps, ranked by clinical and cost risk

| # | Gap | Risk | Evidence on `33e80e436` | Now measured by |
| --- | --- | --- | --- | --- |
| 1 | Arm assignment and direction of extracted numbers | A swapped arm reverses a treatment effect on a patient's page; span checks pass it because both numbers are in the quote | 1 printed-column transposition (Iran Table 2) kept as printed; it is flagged by a `sourceConflict`, so a reader is warned. 0 silent swaps across 45 gold endpoints | `eval-extraction-gold.ts` |
| 2 | Primary-endpoint recall in paper results | A paper page or Ask answer that lacks the result the trial was designed to test | OAK's ITT overall-survival HR (0.73, 0.62–0.87), ITT medians and co-primary PD-L1 HR exist only as a reasoning-claim measure in `ingestion-backfill-pool120`, not as result rows: primary recall 16/19 | `eval-extraction-gold.ts` |
| 3 | Internal contradictions in a paper | A reader quotes a figure the paper itself disowns elsewhere | 8/9 required `sourceConflict` flags present. Missing: Guam Attitude 28 prints 12 (15.1%), but 12 of 152 is 7.9% | `eval-extraction-gold.ts` |
| 4 | Observational and registry Ask synthesis | Waves 53–56 added registry, screening, workforce and access papers that no Ask benchmark asks about | 3/15 probes passed on `33e80e436`; 13/15 on 15 December 2026 after Ask began reading result rows (below). Retrieved 14/15, every figure stated 13/15, recorded caveats 3/3 | `eval-observational-ask.ts` |
| 5 | Token and compute regressions per wave | Spend rises unnoticed; the ledger only reports medians | Wave 56 (gemini-4-neon/high) against waves 53–55: output per verified result 910 vs 655 (limit 819) and `read file` residency 46.4% vs 30.9% (limit 45.9%) both regressed | `eval-efficiency.ts --check` |
| 6 | Reasoning-effort calibration (`medium` vs `high`) | Paying for `high` without a measured gain, or losing accuracy at `medium` | Not measurable yet: the ledger holds `claude-sonnet-5-5/medium` (82 pools), `gemini-4-neon/high` (13) and `gpt-6.3-astra/high` (115) / `medium` (1), and no `gemini-4-neon/medium` run. No pair of settings has extracted the same paper, so cost differences confound model, effort and paper | Partly: `eval-efficiency.ts` separates settings; an accuracy comparison needs the same gold papers run at both efforts and scored by `eval-extraction-gold.ts` |
| 7 | Messy tables and supplements | Values in image-only or floating tables, or in supplement PDFs, are either missed or quoted unverified | 2,029 spans in 29 recorded receipts: 119 are `in-supplementary-appendix` leads never matched (all in one run), 9 matched in a supplement. Assignments record 16 unparsed of 1,053 tables and 577 supplements. Nothing scores rows from these sources for correctness | Gold cases cover multi-column tables (CheckMate 214 Table 2, Mali Table 2, OAK Table 3); no gold case is supplement-only yet |
| 8 | Convex edition parity | A reader of the Convex edition sees a different page or answer from the static build | Row and fingerprint parity only; no page, ranking or Ask parity check | Not yet |
| 9 | Denominators and confidence intervals | A rate over the wrong population (cases instead of patients) or a one-sided bound read as two-sided | All gold denominator, CI and p-value fields correct on matched endpoints (149/153 fields; the 4 misses are the Iran transposition) | `eval-extraction-gold.ts` |

## The three new suites

### Gold-standard extraction recall and precision

`npx tsx scripts/reasoning/eval-extraction-gold.ts [--verbose] [--json] [--check] [--strict] [--verify-gold]`

Gold in `scripts/reasoning/gold-extraction-cases.json`: 8 papers, 45 endpoints, 19 primary. Every value and quote was
read from the paper's JATS, and `--verify-gold` checks all 89 gold strings against the cached XML (89/89 found).

| Paper | Design | Trap |
| --- | --- | --- |
| 27979383 OAK | phase 3 RCT | ITT HR beside four PD-L1 subgroup HRs of similar size; safety vs efficacy denominators |
| 28898379 ACOSOG Z0011 | phase 3 RCT | one-sided upper bound; adjusted and unadjusted HRs side by side |
| 39098455 CheckMate 214, 8 years | phase 3 RCT | any-grade and grade 3–4 columns per arm; favourable-risk HR above 1 |
| 36447540 Iran FIT programme | screening programme | Table 2 year headers reversed; prose sex counts do not sum |
| 36497991 Guam trial attitudes | survey | No/Not Sure printed before Yes; abstract 53% vs table 58.6%; Attitude 28 arithmetic |
| 36185725 Bamako liver trends | registry | prose swaps prostate and breast fold increases; 8553 vs 8603 |
| 35817480 TransCon IL-2 β/γ | preclinical | Day 25 sentence prints arms in reverse order |
| 35963179 T-DXd pooled ILD | pooled safety | 137/177 vs 137/1150; same endpoint per tumour type |

Baseline: recall 40/45 (88.9%), primary 16/19 (84.2%); accuracy 149/153 fields (97.4%; 83.7% counting missing
endpoints); conflicts 8/9; provenance 62/62; arm swaps 0 silent, 1 flagged; composite 0.9366. Misses: OAK ITT OS HR,
ITT median OS and co-primary PD-L1 OS HR (primary), OAK treatment-related grade 3–4 adverse events, Z0011 disease-free
survival events per arm. The floor in the gold file is set to this baseline, with a silent-swap ceiling of 0.

The tests inject a dropped primary endpoint, swapped arm values, exchanged effect labels, a removed `sourceConflict`, a
wrong denominator, a wrong CI bound and p value, and a broken quote and header, and require each to lower the score.

### Token and compute efficiency regression

`npx tsx scripts/reasoning/eval-efficiency.ts [--json] [--check] [--wave W] [--window N] [--thresholds FILE]`

Per pool, from `ingestion-ledger.ts report()` so the pools, settings and verified counts match the ledger report:
input, uncached and output tokens per verified result, first-batch pass, Modal batches, failed-command rate, and the
`read file`, `digest (paper text)` and `pool kit` residency shares. `--check` compares the latest wave with the previous
three waves of the same setting (tolerances: +25% tokens, −25 points first-batch pass, +1 Modal batch, +5 points failed
commands, +15 points `read file`); `--thresholds` adds absolute limits. No existing floor was changed.

Baseline (214 pools): `claude-sonnet-5-5/medium` 39k input, 1,431 uncached and 308 output tokens per verified result,
first batch 85.2%; `gemini-4-neon/high` 30k, 1,790 and 677, first batch 92.3%; `gpt-6.3-astra/high` 77k, 1,246 and 224,
first batch 9.8%. The check on wave 56 reports two regressions (above); `--check` exits 1 on this ledger.

### Observational and global registry Ask synthesis

`npx tsx scripts/reasoning/eval-observational-ask.ts [--verbose] [--json] [--check] [--verify-gold]`

Fifteen questions in `scripts/reasoning/observational-ask-probes.json`, one per paper assigned in waves 53–56, through
the same retrieval and composition path that `ask.test.ts` holds to a floor. Baseline **3/15** (Senegal HPV, Philippines
workforce, Nepal urban and rural pass). Gaps:

- composition, 9: the paper is retrieved, usually first, but the answer leads with another record: Bamako's registry
  (Mali), the Nay Pyi Taw registry (Myanmar), Ghana's medicines regulator (radiotherapy) and Thailand's screening
  programme (the Iran question); or states a rounded figure (Ghana "about 990 US dollars" for
  990.40; Kampala "between 33% and 58%" for 35.3% and 57.7%), or stops before the figure (Zimbabwe 341, Gaza 1.45, Syria 20.2%).
- retrieval, 2: T-DXd ILD (the drug and disease concept records outrank the pooled paper) and China's drug price
  negotiation (a policy record outranks the paper).
- caveat, 1, and 0/3 recorded caveats stated overall: Misurata's record says the abstract gives 71.1 but the answer
  drops it; Iran's Table 2 reversal and Bamako's 634 vs 1,633 liver cases are recorded only in result rows, not in the
  record text Ask reads.

**15 December 2026: 13/15** (floor raised to 13). Ask now reads a paper's reviewed result rows (`src/lib/ask.ts`):

- On a question that asks for a quantity, a paper in the answer adds its best sentence stating a figure its result
  rows quote, when that row measures what the sentence names (a word of its endpoint) and, for "die sooner" or "how
  often" questions, is of the kind asked for. This states 990.40, 35.3% and 57.7%, 341, 1.45, 110.6 and 47%, 125.9 and
  107.3, 19.41 and 8.15, and 14.23% and 12.89%.
- A row's `sourceConflict` note travels with the figure it is about, and a record caveat that restates a recorded
  conflict travels with any figure from that paper: Iran's Table 2 reversal and Bamako's 634 vs 1,633 now reach the answer.
- Ask's word search lifts the paper tier and the fetched-paper weight from a record whose name states the question
  (`semantic.ts nameStatesQuestion`), which retrieves the pooled T-DXd ILD paper.

Measured with `scripts/ask-recall.ts`, extractive recall 0.4227 to 0.4260 and rubric 0.6790 to 0.6840, with no benchmark
question losing a record or a rubric point. That was still under the 0.4293 floor, because the corpus had moved
from 0.4294 on 12 December: two of the three records lost since then were ties at the concept search's reported
precision decided by record id, so the company Arvinas took the place of vepdegestrant. Concept-search ties now fall
to the kind tier before the id (`semantic.ts semanticSearch`), which measured 0.4310 and 0.6840, back above the
floor, with the probes unchanged at 13/15. Two honest gaps remain:

- retrieval, China's drug price negotiation: the paper is fourth in the word search and absent from the concept search,
  so fusion leaves it seventh or lower; the policy and Medicare negotiation records hold the six. Placing records whose
  name states the question ahead of fusion was measured and not taken (it fired on 18 benchmark questions and cost recall).
- composition, northwest Syria: the answer gives 397 diagnoses and the split by sex, but not the overall shares
  (breast 20.2%) that answer "which cancers are diagnosed most"; the sentence that has them shares no word with the
  question.

## Next

1. Write OAK's ITT and co-primary results as paper-result rows, and add the Guam Attitude 28 conflict.
2. Done for Ask's extractive composer (15 December 2026, above); the templated answers in `ask-compose.ts` reach it only
   through their extractive detail sentences.
3. Run the eight gold papers at `medium` and `high` on one model and score both with the gold eval before choosing a
   default effort.
4. Add a supplement-only gold case once a supplement-matching image is available on Modal.
5. Automate step 4 of the Convex cutover plan: one page, one ranking and one Ask answer compared byte for byte.
