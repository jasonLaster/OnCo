# Eval coverage map and gap audit

The [eval registry](README.md) gives the commands and floors at `bcbf381d0` (16 December 2026).
A floor is a requirement. The ranked gaps below preserve the original audit. The suite notes separate
current requirements from earlier runs so a reader can tell which results came from the same corpus.

## What is measured today

| Area | Evals | What they prove | What they cannot see |
| --- | --- | --- | --- |
| Reasoning over the argument graph | `scripts/reasoning/eval.ts` (multi-axis composite), `eval-v6` to `eval-v18`, `eval-real-world*`, `eval-multicancer-specialty`, `eval-vignettes`; logic in `src/lib/reasoning/eval-*.ts` | Synthetic histories and trial populations run through the live decision models: safety gates, rechallenge, comedication, regulatory and proof grounding, bias, tumour-board humility. Known gaps are declared and reported as GAP or STALE | Whether the rows those models stand on were extracted correctly. Every probe is about trials and drugs |
| Quote existence | `verify-fulltext-spans.ts`, `fulltext-digest.ts --check`, `audit-quotes.ts`, `check-results.ts` | Each quote is in the paper's JATS body, table or footnote, cell order holds, and every number in a row appears in its quote | Whether the right number went under the right arm, whether an endpoint was skipped, whether the paper contradicts itself. A supplement location is a lead, not a match, unless pdftotext finds it (the Modal image has none) |
| Extraction depth | `ingestion-audit.ts`, `ingestion-yield`, `wave-baseline.ts`, `yield-baseline.ts` | How much of each paper has been extracted, and which papers to backfill next | Correctness of what was extracted |
| Corpus integrity | `scripts/audit.test.ts`, `npm run validate`, `src/data/*.test.ts`, `paper-identity.test.ts`, dedupe | Schema, ids, registries, duplicate records, paper identity | Content truth |
| Reader-facing text and trial cards | `src/lib/tone.test.ts`, patient-safety and red-card tests, `link-sense-audit`, `eval-corpus-consistency.ts` | Tone, safety, structured trial numbers against matching full-text results, stale abstract caveats and conflict notices | Arbitrary numbers in free prose, ambiguous arms and analyses |
| Ask | `src/lib/ask.test.ts`, `scripts/ask-recall.ts`, `eval-observational-ask.ts`, `eval-clinical-ask.ts` and `eval-safety-ask.ts` | Benchmark recall and rubric, plus retrieval, figures and caveats for 15 observational, 15 clinical and 15 safety questions. The clinical and safety suites check specific arm and denominator errors. Safety also checks toxicity attribution | Other phrasings, untested swaps and whether every sentence answers the question |
| Held out Ask | `eval-ask-holdout.ts` | Trial and paper retrieval, endpoint figures, specified errors and caveats on 20 questions disjoint from the three Ask suites | Population-wide accuracy and errors outside the checked patterns |
| Page cost | `page-weight.ts --check`, `audit:weight`, `audit:mobile`, `client-bundle.test.ts` | What a reader downloads, against a ratchet | Routes outside the sample |
| Worker cost | `ingestion-ledger.ts report`, `worker-overhead.ts`, `worker-trajectory.ts`, `agent-diagnose.ts`, `eval-efficiency.ts --check` | Per-pool tokens, medians by provider, model and setting, before/after medians for each recorded `improve` | A new setting has no rolling comparison until it has a baseline |
| Convex edition | Mirror verification, `packages/convex-mirror/src/edition-cutover.ts`, `src/lib/convex-edition.test.ts`, `scripts/convex/phase3-parity-surfaces.ts` and [shadow integrations](../convex/SHADOW-RUNBOOK.md) | At `379a7a753` (16 December 2026), `edition-cutover.ts verify-parity` matched 175,109 rows and 8/8 corpus fingerprints under Bun and Node; earlier Phase 3B matched normalised Git on 14 of 14 tested surfaces, including Ask and rankings | Full static `next build` and end-to-end rendered page comparison through `ONCO_CONTENT_SOURCE=convex-edition` |

## Gaps, ranked by clinical and cost risk

| # | Gap | Risk | Measured evidence | Now measured by |
| --- | --- | --- | --- | --- |
| 1 | Arm assignment and direction | A swapped arm reverses a comparison even when the quote is correct | Iran Table 2 has one flagged transposition. Zero silent swaps across 64 endpoints | `eval-extraction-gold.ts` |
| 2 | Primary-endpoint recall | A paper page omits the result the trial was designed to test | 28/28 primary endpoints matched, including the previously missing OAK results | `eval-extraction-gold.ts` |
| 3 | Contradictions within a paper | A reader quotes a figure the paper reports differently elsewhere | 12/12 required conflicts present, including Guam Attitude 28 and the Paraguay interval | `eval-extraction-gold.ts` |
| 4 | Observational and registry Ask synthesis | Waves 53–56 added registry, screening, workforce and access papers that no Ask benchmark asks about | 3/15 probes passed on `33e80e436`; 14/15 on 16 December 2026 with reviewed figures. Retrieved 14/15, every figure stated 14/15, recorded caveats 3/3 | `eval-observational-ask.ts` |
| 5 | Token and compute regressions per wave | Spend rises unnoticed; the ledger only reports medians | Wave 56 (gemini-4-neon/high) against waves 53–55: output per verified result 910 vs 655 (limit 819) and `read file` residency 46.4% vs 30.9% (limit 45.9%) both regressed | `eval-efficiency.ts --check` |
| 6 | Reasoning-effort calibration (`medium` vs `high`) | Paying for `high` without a measured gain, or losing accuracy at `medium` | Not measurable yet: the ledger holds `claude-sonnet-5-5/medium` (82 pools), `gemini-4-neon/high` (13) and `gpt-6.3-astra/high` (115) / `medium` (1), and no `gemini-4-neon/medium` run. No pair of settings has extracted the same paper, so cost differences confound model, effort and paper | Partly: `eval-efficiency.ts` separates settings; an accuracy comparison needs the same gold papers run at both efforts and scored by `eval-extraction-gold.ts` |
| 7 | Messy tables and supplements | Values in image-only or floating tables, or in supplement PDFs, are either missed or quoted unverified | 2,029 spans in 29 recorded receipts: 119 are `in-supplementary-appendix` leads never matched (all in one run), 9 matched in a supplement. Assignments record 16 unparsed of 1,053 tables and 577 supplements. Image-only tables and supplement-only results remain gaps | Gold includes inline Extended Data Tables in Diamond and Middleton |
| 8 | Convex edition parity | A reader sees a different page or answer | At `379a7a753` (16 December 2026), `edition-cutover.ts verify-parity` matched 175,109 rows and 8/8 fingerprints under Bun and Node; a full static `next build` with `ONCO_CONTENT_SOURCE=convex-edition` remains unverified. Earlier [Phase 3B](../convex/PHASE-3B.md) measured 14/14 surfaces byte-identical against normalised Git (10 byte for byte and 4 order-only against live Git), and [shadow syncs](../convex/SHADOW-RUNBOOK.md) matched across 3/3 wave transitions (waves 60 to 63) | `scripts/convex/phase3-parity-surfaces.ts`, `packages/convex-mirror/src/shadow-sync.ts`, `packages/convex-mirror/src/edition-cutover.ts` |
| 9 | Denominators and confidence intervals | The population changes between endpoints or the source prints conflicting bounds | 254/258 fields correct. All four misses belong to the flagged Iran transposition. I-PREDICT uses distinct response and survival populations. Clinical Ask now distinguishes the two FIREFLY-1 response denominators from the 77 enrolled in arm 1 | `eval-extraction-gold.ts`, `eval-corpus-consistency.ts` and `eval-clinical-ask.ts` |

## Evaluation suites

### Gold-standard extraction recall and precision

`npx tsx scripts/reasoning/eval-extraction-gold.ts [--verbose] [--json] [--check] [--strict] [--verify-gold]`

**Floors at `bcbf381d0`, 16 December 2026.** The gold fixture requires a composite of at least **0.9953**
and **zero silent arm swaps**. The separate `--strict` check also requires every primary endpoint to match.

**Extraction run, 16 December 2026, baseline `030f40544`.**

The 12 papers in `scripts/reasoning/gold-extraction-cases.json` cover 64 endpoints, including 28 primary endpoints.
All 130 gold strings matched the cached JATS XML, including the three added quotations of conflicting readings.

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
| 30867592 Diamond, cobimetinib | phase 2 | Inline Extended Data Table 2 gives PET and RECIST different denominators |
| 32669708 Middleton, National Lung Matrix Trial | umbrella trial | Estimated rates, credible intervals and predictive or posterior probabilities by cohort |
| 31011206 Sicklick, I-PREDICT | prospective, non-randomised | Table 2 uses 20 and 49 for disease control, 28 and 55 for progression-free and overall survival |
| 31246959 Kasamatsu, Paraguay | cross-sectional | Abstract lower bound 0.073, Table 4 and Results 0.73 |

Recall was 64/64, including 28/28 primary endpoints. Accuracy was 254/258 (98.5%), conflicts 12/12 and provenance
109/109. The composite floor rose from 0.9933 to **0.9953**. The ceiling remains zero silent swaps. The only flagged
swap affects four fields in Iran Table 2. Tests inject missing endpoints, switched arms, wrong denominators,
altered bounds and probabilities, lost conflict quotations and broken source locations.

### Corpus cross-surface consistency

`npx tsx scripts/reasoning/eval-corpus-consistency.ts [--verbose] [--json] [--check]`

The evaluator loads the reviewed `paperResults` registry, including ingestion pools, and the assembled reader graph.
It checks existing quotations and attachments for consistency. The span verifier checks the underlying source text.

**Floors at `bcbf381d0`, 16 December 2026.** The limits in `eval-corpus-consistency.ts:997-1002`
apply independently. Every difference on a trial or paper, stale access caveat or unreferenced conflict fails.

- **Trial cards.** At least 597 linked trials and 1,321 outcomes. At least 565 outcomes must have full-text
  backing, with **451 outcomes compared** and **1,483 fields checked**. A skip earns no credit.
- **Access.** Check at least 1,518 papers with body results for stale statements about access.
- **Conflict notices.** Cover at least **2,251 rows across 515 PMIDs**. At least 515 papers must carry
  all their notices and at least 268 must have an eligible Ask notice. Check C counts both legacy notices
  and the [structured disclosure path](../ASK.md#when-a-paper-gives-two-values). It cannot establish
  that a particular answer will display a notice.
- **Paper prose.** Check at least 1,518 papers. The floors cover 2,250 conflict rows across 514 PMIDs,
  2,220 body conflict rows, 115 comparable conflicts and 5 participant checks.

**Earlier run, 16 December 2026.** The baseline includes the trial corrections on top of `45796357b`.
The skip breakdown and corrections below belong to that run.

- **A. Trial cards.** The 597 linked trials had 1,321 outcomes. For 565 outcomes the cited report or single linked
  paper had full-text results. The evaluator compared **184 outcomes (32.6%) and 613 fields**, up from 49 (8.7%)
  and 148 on the same corpus. It found **0 differences**. Skips do not count as agreement.
  Endpoint synonyms and exact report-specific labels bind arms, cohorts and readers. A median, a landmark rate
  and a hazard ratio require separate evidence. Counts must be explicit. The matcher never selects an analysis
  by comparing the numbers. The [NALA](https://pmc.ncbi.nlm.nih.gov/articles/PMC7499616/) overall survival card uses
  the stratified log-rank P = 0.2086 from Results. The card and the result row's `sourceConflict` both explain
  that the abstract reports P = 0.2098.
- **B. Access caveats.** The 1,500 papers with body results had **0 stale caveats**. The nine corrections
  preserve study limitations, including the need for prospective confirmation of the mTOR association in PMID 42032072.
- **C. Conflict notices.** All 2,217 rows across 507 PMIDs retained their conflict on the owning paper record.
  Zero rows lacked both a paper reference and an Ask notice. Ask's `recordFromEntity` produced at least one
  eligible notice for 260 PMIDs. The other 247 are listed in JSON under `withoutAsk`. Record attachment does
  not guarantee display in a particular answer.

Each of the 381 skipped outcomes is counted once at the furthest matching stage reached. The
`--verbose` and `--json` reports show the breakdown.

| Reason for skipping | Outcomes |
| --- | ---: |
| No matching endpoint among supported full-text result types | 295 |
| Trial, cohort, reader, analysis or follow-up could not be aligned | 48 |
| Incompatible measure, unit or landmark | 21 |
| No one-to-one arm match in the required direction | 15 |
| Competing analyses or estimates | 2 |
| Aligned row without a comparable numeric field | 0 |

The trial cards then agreed with the raw article XML on all seven previously flagged fields.

| Trial and source | Verified correction |
| --- | --- |
| [AAML1031, PMID 32029509](https://pmc.ncbi.nlm.nih.gov/articles/PMC7327649/), Results | The manuscript lists control first. At three years, event-free survival was 47.0% with bortezomib and 44.8% with control. Overall survival was 67.2% and 63.6%, respectively. |
| [FIREFLY-1, PMID 37978284](https://pmc.ncbi.nlm.nih.gov/articles/PMC10803270/), Table 2 | Arm 1 enrolled 77 patients. Among patients evaluable for response, RANO-HGG recorded 46/69 and RAPNO recorded 39/76. |
| [IFM 2009, PMID 28379796](https://pmc.ncbi.nlm.nih.gov/articles/PMC6201242/), Results and Table 2 | Both report P = 0.006 for complete response. The card and result row disclose that the [indexed abstract](https://pubmed.ncbi.nlm.nih.gov/28379796/) reports P = 0.03. |

The ratchet also checks differences in paper prose.
Tests reintroduce all seven errors, restore the old NALA P value with its disclosure intact, change the
I-PREDICT denominator, restore stale access statements and remove one notice from a record with several conflicts.

### Token and compute efficiency regression

`npx tsx scripts/reasoning/eval-efficiency.ts [--json] [--check] [--wave W] [--window N] [--thresholds FILE]`

**Check at `bcbf381d0`, 16 December 2026.** The limit is zero regressions. Running
`npx tsx scripts/reasoning/eval-efficiency.ts --json` on the committed ledger counted 252 eligible pools.
Wave 74 had **4 regressions in 7 comparisons**. The check excludes rescued pools and non-pool work.

Per pool, from `ingestion-ledger.ts report()` so the pools, settings and verified counts match the ledger report:
input, uncached and output tokens per verified result, first-batch pass, Modal batches, failed-command rate, and the
`read file`, `digest (paper text)` and `pool kit` residency shares. `--check` compares the latest wave with the previous
three waves of the same setting (tolerances: +25% tokens, −25 points first-batch pass, +1 Modal batch, +5 points failed
commands, +15 points `read file`); `--thresholds` adds absolute limits. No existing floor was changed.

**Earlier run, 15 December 2026, `cee4bb223` (214 pools).** `claude-sonnet-5-5/medium` 39k input, 1,431 uncached and 308 output tokens per verified result,
first batch 85.2%; `gemini-4-neon/high` 30k, 1,790 and 677, first batch 92.3%; `gpt-6.3-astra/high` 77k, 1,246 and 224,
first batch 9.8%. Wave 56 had two regressions (above).

### Held out Ask

`npx tsx scripts/reasoning/eval-ask-holdout.ts [--verbose] [--json] [--check] [--verify-gold] [--jats-dir DIR]`

**Floors at `bcbf381d0`, 16 December 2026.** The frozen set requires **11 of 20 passes**.
The other minima are 19 targets retrieved, **12 answers with all figures**, 20 without a specified
error and 1 required caveat stated. The [registry](README.md) lists the separate floors for each group.
Keep the questions and expected answers out of development. Compare aggregate counts only.

**Earlier runs, 16 December 2026.**

Ask at `785b8b319` passed **8 of 20** new questions. It found the target trial or paper
for 19, but only eight answers gave every requested figure. The earlier observational (13/15), clinical (15/15)
and safety (15/15) questions guided development. These 20 questions and their gold rows were fixed before
running Ask. They sample distinct studies with accessible full text, so the result describes this small set.
It cannot estimate accuracy across all reader questions.

| Questions | Passed | Target found | All figures stated | No specified error | Required caveat stated |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clinical efficacy | 3/7 | 7/7 | 3/7 | 7/7 | 0/1 |
| Safety and toxicity | 4/7 | 6/7 | 4/7 | 7/7 | 0/3 |
| Observational, registry, screening and access | 1/6 | 6/6 | 1/6 | 6/6 | 1/1 |
| **All** | **8/20** | **19/20** | **8/20** | **20/20** | **1/5** |

**16 December 2026, General Ask Synthesis v3.** The implementation based on `452b6f8d9` passed
**11 of 20** after the development gates cleared. The local evaluation ran once with the implementation
frozen and the probe file unopened during development. V2 had already been evaluated on this set.
These results measure the change on the same questions. A repeat on Modal checks reproducibility.

| Questions | Passed | Target found | All figures stated | No specified error | Required caveat stated |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clinical efficacy | 6/7 | 7/7 | 7/7 | 7/7 | 0/1 |
| Safety and toxicity | 4/7 | 6/7 | 4/7 | 7/7 | 0/3 |
| Observational, registry, screening and access | 1/6 | 6/6 | 1/6 | 6/6 | 1/1 |
| **All** | **11/20** | **19/20** | **12/20** | **20/20** | **1/5** |

All three additional passes came from clinical efficacy. Safety recovered from 2/7 in v2 to the
original 4/7. Synthetic tests show that a matching safety endpoint can survive an unrecognised
event name alongside an efficacy question. Aggregate results cannot identify which cases took that path.
The overall pass and figure floors rose to 11 and 12, and the clinical floors to 6 and 7.

In the v3 run, all six observational targets were found. Three answers omitted figures in the
passages and two needed figures absent from those passages. Only one of five required caveats
appeared across the set.

In the original run the first failure was retrieval for 1 question. Record passages lacked a requested
figure in context for 4 questions. Composition omitted an available figure for 7. These are counts
from that earlier run. Four missing caveats overlapped other failures. No answer failed on a caveat
alone. The recorded `--verify-gold` check verified all 20 against cached article XML.

The test pins the frozen questions and gold together and checks for overlap with development sets.
Only displayed sentences earn credit for figures and caveats. An omission can avoid all specified
errors and still fail. If the set informs development, reserve fresh questions for independent evaluation.

An explicit `--jats-dir` requires local files. Missing or mismatched evidence fails verification.
`--check` enforces the measured pass and component counts overall and within each group.
The public scoreboard shows aggregate counts only. Passing its floor means matching or exceeding the baseline.

### Clinical trial Ask synthesis

`npx tsx scripts/reasoning/eval-clinical-ask.ts [--verbose] [--json] [--check] [--verify-gold] [--jats-dir DIR]`

**Floors at `bcbf381d0`, 16 December 2026.** All 15 must pass, find the target and state all figures.
The suite also requires all 4 error checks and all 4 caveats.

**Development run, `dd0a0f9e5`.** On 16 December 2026 the original 15 questions went from **3/15 to 15/15**. The baseline on
`fa91a3939` reproduced on `56f7d34de`. The new counts are the floors in `scripts/reasoning/clinical-ask-probes.json`.

| Measure | Before | After |
| --- | ---: | ---: |
| Passed | 3/15 | 15/15 |
| Trial or paper retrieved | 14/15 | 15/15 |
| Every requested figure stated | 5/15 | 15/15 |
| Specified arm or denominator errors avoided | 3/4 | 4/4 |
| Required conflict caveats stated | 0/4 | 4/4 |

`scripts/ask-recall.ts` measured **0.4310 extractive recall and 0.6890 rubric** across 100 questions.
The top six records and rubric score for each question matched the baseline. The clinical questions guided
development, so this measures regression coverage. It does not estimate accuracy on unseen questions.

Each question runs through `askHarness().ask()` with the reader's default templates and extractive fallback.
Retrieval counts a consulted or cited trial or the paper identified by PMID. Only composed sentences count for
figures and caveats. A count cannot match a percentage. The four checks for specific wrong statements scan
the whole answer, so a correct statement elsewhere cannot cancel one. Absence of a flagged error alone earns
no pass. The checks use numeric and phrase matching and cannot establish correct attribution in arbitrary prose.

The three original passes were larotrectinib, NCI9673 and MyPathway. The other twelve had one leading gap each.

| Baseline gap | Count | What changed |
| --- | ---: | --- |
| Wrong denominator | 1 | The disease and trial summaries now distinguish the 77 enrolled in FIREFLY-1 arm 1 from the 46 of 69 responses by RANO-HGG and 39 of 76 by RAPNO-LGG in [Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10803270/). |
| Retrieval | 1 | [Diamond's cobimetinib report](https://pmc.ncbi.nlm.nih.gov/articles/PMC6438729/) ranked 19th in concept search. For an author's study, Ask now checks topical paper titles beyond the first 12 hits and verifies the first author. |
| Record text | 3 | The links already existed. Ask now reads the reviewed groups directly for [I-PREDICT's distinct analysis sets](https://pmc.ncbi.nlm.nih.gov/articles/PMC6553618/), [CheckMate 214's eight-year medians](https://pmc.ncbi.nlm.nih.gov/articles/PMC11907766/) and [NALA's overall survival hazard ratio and conflicting P values](https://pmc.ncbi.nlm.nih.gov/articles/PMC7499616/). |
| Composition | 5 | A named trial takes priority over general comparisons and biomarker lists for endpoint questions. Ask now gives CheckMate 204's numerator, WINTHER's arm counts, Lung-MAP's assignment counts and denominator caveat, National Lung Matrix's screened population rate and [OAK's intention-to-treat medians](https://pmc.ncbi.nlm.nih.gov/articles/PMC6886121/). The OAK trial now links to that report. |
| Caveat only | 2 | The selected rows carry the full conflict notes for AAML1031's ambiguous arm order and IFM 2009's different indexed abstract P value. |

Ask fetches up to four linked records in the second pass. It selects at most two results from one report,
keeping each population, named group, unit and conflict with the figure. Additional endpoints, reports
outside the retrieval window, and other wordings can still be missed.

Each run checks the named result rows, groups and conflict notes. `--verify-gold` also requires all 15 cached
JATS files under `~/.cache/onco-jats` or the specified directory, checks article identity and matches the source
passages and table headings. The IFM 2009 and Lung-MAP published abstracts differ from the manuscripts.
Their alternate values were verified separately against the indexed abstracts and are checked offline against
the rows’ recorded quotations.

### Safety and adverse-event Ask synthesis

`npx tsx scripts/reasoning/eval-safety-ask.ts [--check] [--verbose] [--json] [--verify-gold] [--jats-dir DIR]`

**Floors at `bcbf381d0`, 16 December 2026.** All 15 must pass, find the target, state all figures
and avoid the specified errors. All 6 required caveats must appear.

**Development run, `0e193cabb`.** On 16 December 2026, **1 of 15** questions passed on `e841f6c30`, reproduced on `b993a75b7`.
Only TOWER passed. After Ask began selecting safety results from a single matching report, **15 of 15**
passed. The right column sets the floors in `scripts/reasoning/safety-ask-probes.json`.

| Measure | Baseline | With safety selection |
| --- | ---: | ---: |
| All requirements met | 1/15 | 15/15 |
| Target paper or trial consulted or cited | 14/15 | 15/15 |
| Every requested figure stated with its endpoint | 2/15 | 15/15 |
| No specified arm, denominator or attribution error detected | 15/15 | 15/15 |
| Required safety caveat stated | 2/6 | 6/6 |

Ask now checks treatment attribution, grade and population when choosing among reported results.
It can read a printed percentage beside its matching count and carry a qualification from the same
source passage. For author questions it searches more candidates and checks the first author before
selecting the report. This recovered the FCARH143 paper without changing the shared search ranking.
`scripts/ask-recall.ts` measured **0.4310 extractive recall and 0.6890 rubric** across 100 questions.
Each question retained the same top six records and answer text as on `b993a75b7`.

Each question runs through `askHarness().ask()`. Only the composed sentences earn credit. Each figure must appear
with the specified endpoint terms in the same sentence. The checks for specific wrong statements scan the whole
answer. Silence can avoid a trap and still fail the question. Phrase matching can miss paraphrases and untested
misattributions. These 15 questions measure regressions in this set and cannot estimate accuracy on unseen questions.

| First failing check at baseline | Count | Questions |
| --- | ---: | --- |
| Specified wrong statement | 0 | None detected |
| Target missing from retrieval | 1 | FCARH143 with crenigacestat |
| Missing figure or endpoint in the target records’ Ask passages | 8 | Pooled T-DXd ILD, NCI9673, CheckMate 214, FIREFLY-1, venetoclax dose escalation, ELIANA, MagnetisMM-3, NSABP B-39 |
| Figure present in the passages but omitted from the answer | 4 | CheckMate 204, larotrectinib, OAK, ECHELON-1 |
| Caveat alone missing | 1 | ADAURA |

Every run checks 24 named full-text safety rows across 15 reports. A gap in Ask passages can occur even when
the underlying result rows contain the figures. `--verify-gold` matched all 15 JATS articles, including the cited
passages and available context and column headings. It uses `~/.cache/onco-jats` with a cloud-first fetch on a
cache miss. Supplying `--jats-dir` requires local XML for every report. Missing or mismatched evidence fails the run.

The [pooled T-DXd analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC9434416/) distinguishes low-grade cases among
patients with ILD from the proportion across everyone treated. [OAK](https://pmc.ncbi.nlm.nih.gov/articles/PMC6886121/)
uses the expanded treated population for safety. The [larotrectinib report](https://pmc.ncbi.nlm.nih.gov/articles/PMC5857389/)
describes grade 1 events in the abstract and groups grades 1 and 2 in Results. Its paper findings and caveat supply
the discontinuation and reporting checks. For [CheckMate 214](https://pmc.ncbi.nlm.nih.gov/articles/PMC11907766/),
the reviewed eight-year rows cover grade 3–4 events from any cause and deaths attributed to study drug toxicity.
The overall grade 3–4 treatment-related rate is a separate endpoint without a matching row in this baseline.

### Observational and global registry Ask synthesis

`npx tsx scripts/reasoning/eval-observational-ask.ts [--verbose] [--json] [--check] [--verify-gold]`

**Floor at `bcbf381d0`, 16 December 2026.** The fixture requires **14 of 15 passes**.
It has no separate minimum for retrieval, figures or caveats.

**Earlier run, 15 December 2026, `33e80e436`.** The questions in `scripts/reasoning/observational-ask-probes.json`
covered one paper each from waves 53 to 56. They ran through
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

**15 December 2026, `4960d02f8`, 13/15** (floor raised to 13). Ask now reads a paper's reviewed result rows (`src/lib/ask.ts`):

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
floor, with the probes unchanged at 13/15. Two gaps remained at that point.

- retrieval, China's drug price negotiation: the paper is fourth in the word search and absent from the concept search,
  so fusion leaves it seventh or lower; the policy and Medicare negotiation records hold the six. Placing records whose
  name states the question ahead of fusion was measured and not taken (it fired on 18 benchmark questions and cost recall).
- composition, northwest Syria: the answer gives 397 diagnoses and the split by sex, but not the overall shares
  (breast 20.2%) that answer "which cancers are diagnosed most"; the sentence that has them shares no word with the
  question.

**16 December 2026, General Ask Synthesis v3, `51c801f93`.** Observational development reached 14/15, now the
floor. The target was retrieved and all figures were stated for 14/15, with all three caveats.
The northwest Syria answer now includes the registry shares. The China paper remains outside the
top six. Clinical and safety development each passed 15/15. Extractive recall was 0.4310 and the
rubric was 0.6890 on 100 questions. Ask passed 50/50 tests and the figure suite passed 53/53.

## Next

1. Use development examples to investigate missing observational figures and qualifications.
   Reserve fresh questions for independent evaluation.
2. Run the twelve gold papers at `medium` and `high` on one model and score both with the gold eval before choosing a
   default effort.
3. Add a supplement-only gold case once a supplement-matching image is available on Modal.
4. Run a full static `next build` and repeat the Phase 3B surface and rendered-page comparisons with `ONCO_CONTENT_SOURCE=convex-edition` enabled.
