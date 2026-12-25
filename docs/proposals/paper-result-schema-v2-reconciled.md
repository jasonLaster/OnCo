# Paper result schema v2, reconciled with today's schema

The owner decided on 18 December 2026 to adopt the paper result schema v2 and reconcile it with the schema that grew
on `main` after it was written. This file is that reconciliation. It answers the open questions at the end of the
v2 proposal (branch `t3/paper-result-schema-v2`, commits `d90a21dff` to `fb0bba081`, 11 December, carried in
[judegomila/OnCo#568](https://github.com/judegomila/OnCo/pull/568) and never merged into this fork) and keeps its
four principles:

- A printed value is never converted to another scale.
- Every printed number has one shape, `Quantity`.
- Groups, endpoints, populations and biomarkers are named once per paper and referred to by key.
- Where a number was read is a typed anchor: prose, table or figure.

The backfill that follows from it is [paper-result-schema-v2-backfill.md](paper-result-schema-v2-backfill.md).

| Part | Where |
| --- | --- |
| Version 2 schema | `src/lib/paper-result-v2.ts` |
| Conversion, pure and without file access | `src/lib/paper-result-v2-migrate.ts` |
| Migration command and coverage report | `scripts/migrate-paper-results-v2.ts` |
| Proof that nothing is lost | `scripts/migrate-paper-results-v2.test.ts` |
| Review decisions, one file per paper | `src/data/paper-result-reviews/<pmid>.json` |
| Review checker | `scripts/check-paper-result-reviews.ts` |
| Carrying review files to a changed corpus | `scripts/carry-paper-result-reviews.ts` (removed 24 December 2026; last at `55491784e5`) |
| Review files bundled for code that cannot read files | `src/data/paper-result-reviews/index.ts`, from `scripts/build-paper-result-review-index.ts` |
| The layer as the site reads it | `src/data/paper-results-v2.ts` (`paperResultsV2()`) |
| Its result ids, without converting | `src/data/paper-result-ids-v2.ts` (`paperResultIdsV2()`) |

## Decisions

1. **Version 1 stays the stored form. Version 2 is a typed layer derived from it.** The conversion is a pure
   function of the built `paperResults` and the review files. The reasoning graph takes its result ids from
   version 2 (backfill slice G1); no other reader does yet, and no page changes.
2. **A name is an id for good.** A result that version 1 names keeps that name as its version 2 id, so every claim
   binding resolves as before. Every other result gets a content id, `<statistic>-<hash8>`, that ignores its
   numbers, its quote and its annotations. No name may take the form of a content id.
3. **The per-paper population registry is `populations`.** Version 1 now uses `cohort` on a result for the shared
   reasoning cohort, so the 11 December `cohorts` registry is renamed and `cohort` keeps version 1's meaning.
4. **An interval's printed scale sits on the interval** (below). Version 1 has it already, so the audit of
   converted bounds can proceed before anything reads version 2.
5. **Convex and the Explorer do not change now.** They follow in the backfill: the Explorer reads version 2
   through the same conversion, and unnamed results move from positional keys to content ids.


## Stored form or derived layer

Version 2 is derived. `migrateAll(paperResults, contexts)` converts what the site reads today, after every JSON
file, pool registration and code patch in `src/data/paper-results.ts` and `src/data/reasoning/ingestion-pools.ts`
has been applied. Each paper's context (its recorded arms, linked trials, endpoints, cohorts, biomarker definitions
and review file) comes from the graph.

Why derived, not stored:

- Everything that writes results writes version 1: 558 data files, the pool registrations that enrich results in
  place (pool 77 swaps relabelled rows into their original slots) and the ingestion skill. The span verifier and
  the number gate in `src/lib/paper-result.test.ts` check version 1. Pools land several times a day. Converting
  storage would mean moving every writer in one step while they keep landing.
- Every reader read version 1: the reasoning graph through `citableResults()`, Ask, the site, the Convex
  validators in `packages/convex-mirror/convex/kinds.js` and the Explorer. A derived layer lets them move one at a
  time, each behind a parity check. `citableResults()` moved first: it takes its ids from version 2 and still hands
  the graph the version 1 result.
- The conversion is proved lossless over the whole corpus on every run (below), so a reader of version 2 sees the
  same facts as a reader of version 1. Review decisions are data in their own files and need no stored version 2.

What it costs: version 1 must hold every fact version 2 needs, and a field added to version 1 must be carried by the
conversion. The test "carries every version 1 value into version 2" fails as soon as one result uses a field the
conversion does not carry, so the two cannot drift apart silently.

Version 2 should become the stored form only when all three hold:

1. every reader listed above reads version 2;
2. the ingestion pools and the ingestion skill write version 2;
3. the review backfill is done, so registry links no longer depend on files applied at read time.

Then `--out` writes the stored files once, version 1 becomes the derived form or is retired, and the number gate
moves to `unsourcedNumbersV2`.

The layer is computed in code, not committed as generated JSON. `npx tsx scripts/migrate-paper-results-v2.ts --out
<file>` writes it for inspection.

## Result ids

Claims cite results by id through `citableResults()` in `src/data/reasoning/index.ts`, and only named results can be
cited. The rules:

- **A named result keeps its name.** A version 1 `id` is the version 2 `id`, unchanged, whatever else about the
  result changes later.
- **An unnamed result gets a content id**: its statistic and the first eight hex digits of a SHA-256 over what the
  result is about. That is the version 1 result with every number blanked and its quote, context and annotations
  removed, plus the section and location it was read from: its kind, endpoint, groups, population, subgroup and
  measure remain. Two results with the same identity add their quote; if they still match, the whole result. Exact
  duplicates take `-2`, `-3`.
- **Annotations do not move an id.** These fields are left out of the identity: `id`, `cohort`, `supersedes`,
  `timeOrigin`, `endpointType`, `endpointDefinition`, `biomarkerRole`, `statedSignificance`, `hazards`, `maturity`,
  `multiplicity`, `missingData`, `groupAscertainment` and `contextHeader`. Pools add these when they enrich a
  result in place, and the id holds.
- **Names cannot be mistaken for content ids.** `isContentId` matches `<statistic>-<8 hex>` for every statistic.
  `resultIds` refuses a name of that form, and refuses a content id that collides with a name in the same paper.
  No name in the corpus has that form.
- **What does change an unnamed id**: its endpoint, groups, population, subgroup, measure or anchor. Then it is a
  different result. No claim cites an unnamed result, so nothing breaks. To cite one, name it in version 1, as now.

The test checks all of this over the whole corpus. Every id is unique in its paper. Reversing a paper's results
gives every non-duplicate result the same id. A corrected number or an added annotation keeps the id, and a
changed endpoint changes it. Every result id cited in `argumentData` (any `result` or `results` key) resolves to
the same paper in version 2 as in version 1. At `cac30993c` that is all 26,043 cited ids, out of 59,273 named
results; the test's floor is 20,000.

## Field by field

### Kept from the 11 December proposal

| Version 2 | What it is |
| --- | --- |
| `Quantity` | One shape for every printed number: value as printed, scale, bound, intervals, printed words. |
| Six kinds with a `statistic` | `estimate`, `contrast`, `test`, `agreement`, `table`, `claim`, as in the proposal's kind mapping. |
| `groups`, `endpoints`, `biomarkers` registries | Named once per paper, referred to by key. |
| Typed anchor | `prose`, `table` (with its name) or `figure`, from `source.location`. |
| One adjustment block | Model adjustment, balancing by matching or weighting, covariates, model. |
| One follow-up shape | A statistic with a time quantity. |
| Bounds | `less-than`, `at-least`, `at-most`, `approximately`; `confidence` for `confidence-interval`. |
| `review` list | Questions for a reader with the paper open. Nothing in it changes a result. |
| Review decision files | As proposed, with the checks the proposal lists. |

### Version 1 additions since 11 December, now carried

Version 1 gained these after the proposal was written. The 11 December conversion did not carry them. Each is
carried now, and the value-coverage test fails if one is dropped.

| Version 1 | Version 2 | Note |
| --- | --- | --- |
| `id`, a result's name | `id` | See result ids. |
| `cohort`, a reasoning cohort id | `cohort` | Same meaning. The per-paper registry became `populations`. |
| `supersedes` | `supersedes` | The earlier data cut this result replaces. |
| `timeOrigin` | `timing.origin` | `timing` may now hold an origin alone. |
| `analysisMethod` | `analysisMethod` | `itt`, `per-protocol`, `ipcw`, `rpsft`, `two-stage`. |
| `subgroup.formedAt` | `subgroup.formedAt` | Before or after randomisation. |
| `contextHeader` `{ location, text }` | `contextHeader` `{ table, text }` | Quoted header cells; its numbers are context, not results. |
| `source.tableHeader` | anchor `tableHeader` | Arm headings for a detached table row. |
| `percent` on an observed proportion's group | a percent-scale `value` beside `count` and `n` | Kept as printed beside the counts. |
| p-value `relation` `less-than-or-equal`, `greater-than-or-equal` | bound `at-most`, `at-least` | |
| `hazards` on a relative effect | `hazards` on a contrast | Hazard ratios only. |
| `effectTime` on a relative effect | `effectTime` as time quantities | A moment, or a period open at either end. |
| `analysisUnit` (patients, tumours, lesions, cells and more) | `unit` | |
| interval `scale` | interval `scale` | See interval scale. |
| a model's covariates repeated in `comparisonContext` | read once | Identical lists are one list. |
| the covariates a propensity or risk score was built from | `adjustment.scoreBuiltFrom` | One paper, 32709715. |
| a differential-expression screen with counts and no highlighted features | a table with no rows | That statistic only. |

These stay on the paper record, not on results, so version 2 has no field for them: `reading` (which version of a
text was read), `competingInterests` and `fundedBy.sponsorRole`.

### Changed from the 11 December proposal

- **`cohorts` is `populations`, and `cohort` is the reasoning cohort.** A result's `population` keys the paper's
  wording of who was studied; its `cohort` names the shared cohort the reasoning graph uses.
- **Ids put names first**, and leave annotations out of the content hash (above).
- **The input is the built corpus.** The proposal read five files. The migration now reads `paperResults` as the
  site does, so pool registrations and code patches are included; `--in <file>` still converts one file.
- **The whole-number source check stays with version 1 while version 1 is stored.** The proposal's test listed 27
  numbers its stricter check could not find printed whole. Version 1's `reviewResultNumbers` is the gate for
  stored numbers, and two gates with different rules over one stored form would need two lists of exceptions.
  `unsourcedNumbersV2` stays in the schema for the day version 2 is stored.
- **The conversion is a library.** `src/lib/paper-result-v2-migrate.ts` has no file access, so the graph, Ask
  and Convex functions can import it. The script only reads files and prints the report.
- **The review checker can say what is undecided.** `--unanswered <pmid>...` lists each open question and each
  endpoint without an id that a paper's review file does not decide, and exits 1 if there are any. `--slice <id>`
  stands for one backfill slice's papers. The backfill uses the two together as its done check.

## Coverage today

At `fork/main` `cac30993c` the migration converts every result the site reads: **69,500 results in 2,325 papers,
in all 33 version 1 kinds. Every result converts and every paper validates.** The 11 December run covered 8,472
results in 312 papers.

The test (`scripts/migrate-paper-results-v2.test.ts`, 17 tests) proves for every result:

- every version 1 string, number and boolean appears in version 2, once registry keys are replaced by what they name
  (0 missing);
- every number sits under the same group as before, and a swap of two groups' values is caught (0 moved);
- the sorted list of numbers is the same before and after (0 changed);
- every version 1 name is kept, and every cited result id resolves to the same paper;
- ids behave as set out above;
- the conversion is a function of its input, and refuses what version 1 refuses.

| v1 kind | Results | v2 kind |
| --- | ---: | --- |
| reported-percentage | 17,001 | estimate |
| relative-effect | 11,671 | contrast |
| observed-proportion | 11,628 | estimate |
| continuous-summary | 10,368 | estimate, or contrast when only a difference is given |
| landmark-rate | 3,667 | estimate |
| median-time-to-event | 2,991 | estimate |
| diagnostic-accuracy | 2,153 | agreement |
| incidence-rate | 2,062 | estimate |
| comparison-test | 1,870 | test |
| event-count | 1,562 | estimate |
| categorical-distribution | 954 | table |
| stated-comparison | 652 | claim |
| interaction-test | 511 | test |
| model-discrimination | 507 | agreement |
| correlation | 339 | agreement |
| effect-modification-claim | 310 | claim |
| adverse-event-table | 307 | table |
| model-estimated-proportion | 237 | estimate |
| score-difference | 142 | contrast |
| relative-change | 141 | contrast |
| pharmacokinetics | 108 | estimate, or table for a time course |
| restricted-mean-time | 76 | estimate |
| number-needed | 48 | contrast |
| qualitative-assay | 34 | table |
| standardised-ratio | 33 | contrast |
| differential-expression | 30 | table |
| pathway-enrichment | 19 | table |
| dose-response | 19 | estimate |
| feature-importance | 17 | table |
| dose-escalation | 16 | table |
| analytical-detection | 16 | estimate |
| duration-bound | 7 | estimate |
| model-calibration | 4 | agreement |

Registries, and the questions left for a reader, with and without the 295 review files:

| | Without reviews | With reviews |
| --- | ---: | ---: |
| Groups | 25,713 | 25,713 |
| Groups formed by assignment | 2,554 | 2,554 |
| Assigned groups linked to an arm | 223 | 473 |
| Groups carrying drug ids | 95 | 124 |
| Groups formed by a measured characteristic | 8,691 | 8,691 |
| Groups linked to a biomarker | 48 | 509 |
| Endpoints | 45,212 | 45,212 |
| Endpoints with a canonical id | 8,573 | 9,056 |
| Populations | 15,842 | 15,842 |
| Biomarkers | 398 | 585 |
| Question: arms-not-recorded | 885 | 827 |
| Question: characteristic-not-linked | 8,643 | 7,650 |
| Question: arm-not-matched | 178 | 81 |
| Question: trial-arms-unmatched | 31 | 20 |
| Question: possibly-same-group | 12 | 5 |
| Question: endpoint-label-mixed | 13 | 12 |

Most questions are on the 2,030 papers that have no review file yet. 53 reviewed papers have 207 questions open
again, on labels their results gained after 11 December.

## Review decisions carried forward

The 297 review files from 11 December hold 3,324 decisions. `scripts/carry-paper-result-reviews.ts` checked each
decision alone against today's results and records, with the checker's rules and the migration's, then checked the
kept decisions together. **3,307 decisions in 295 files still check and are applied.** A file that lost nothing is
copied byte for byte; three files lost only the dropped decisions. Running the script again on `cac30993c`
reproduces `src/data/paper-result-reviews/` exactly.

17 decisions no longer apply, all because the label they decide is no longer used by any result. Later work
relabelled or re-read those results. The decisions are not moved to the new labels: whoever re-decides must check
the new label against the paper. That is backfill slice D1.

| PMID | Kind | Label decided on 11 December | Decision | Why it no longer applies |
| --- | --- | --- | --- | --- |
| 33610123 | endpoint | Deaths | canonical `all-cause-mortality` | Pool 77 relabelled it "Deaths at final analysis". |
| 33610123 | endpoint | Still on trial drug after 12 months | none | Pool 77 relabelled it "On trial drug beyond 12 months". |
| 33610123 | endpoint | Still on trial drug after 18 months | none | Pool 77 relabelled it "On trial drug beyond 18 months". |
| 33872070 | endpoint | Treatment-related death | canonical `adverse-event-term` | Pool 77 relabelled it "Treatment-related deaths". |
| 33872070 | endpoint | Completed 35 cycles of pembrolizumab | none | Pool 77 relabelled it "Completion of 35 cycles". |
| 38745967 | endpoint | Time to first subsequent anti-cancer therapy or death | canonical `tfst` | Pool 77 relabelled it "Time to first subsequent treatment or death". |
| 38745967 | endpoint | Treated with niraparib for five years or more | none | Pool 77 relabelled it "Received niraparib for at least five years". |
| 38745967 | endpoint | Any subsequent anti-cancer therapy | none | Pool 77 relabelled it "Any subsequent anticancer treatment". |
| 38745967 | endpoint | Subsequent PARP inhibitor | none | Pool 77 relabelled it "Subsequent PARP inhibition". |
| 41037308 | endpoint | Participants who died | canonical `all-cause-mortality` | Pool 119 relabelled it "Death from any cause during overall survival follow-up". |
| 42291245 | group | High mean expression of the 30-gene panel | characteristic (biomarker) | The paper was re-read from the published iScience article in place of the bioRxiv preprint (`774c72f98`). |
| 42291245 | group | High FOXM1 expression | characteristic (biomarker FOXM1) | As above. |
| 42291245 | group | High CCNB1 expression | characteristic (biomarker CCNB1) | As above. |
| 42291245 | group | High CCNA2 expression | characteristic (biomarker CCNA2) | As above. |
| 42291245 | group | High TOP2A expression | unsure | As above. |
| 42291245 | group | High BIRC5 expression | unsure | As above. |
| 42291245 | endpoint | Expression of the 30 panel genes in chemosensitive versus chemoresistant tumor cells | none | As above. |

Files 33872070 and 42291245 kept no decision and are not carried.

## Convex and the Explorer

Nothing changes in Convex or on the Explorer with this change. Convex keeps storing version 1 result bodies,
validated by `PaperResultSchema`. Two things follow later, as backfill slices:

1. **The Explorer reads version 2 through the same conversion.** `paper-result-v2-migrate.ts` has no file access,
   so a Convex query or the edition writer can import it, as Convex already imports the shared reasoning
   validators. Review files would be an edition collection beside results. Pages render the same until a page is
   changed on purpose.
2. **Unnamed results move from positional keys to content ids.** The edition writer
   (`packages/convex-mirror/src/edition-cutover.ts`, `explorer-sync.ts`) keys a result `PMID/id` when it has a name
   and `PMID/@ordinal` when it has none. A positional key changes whenever a result before it is inserted or
   removed, which gives every later result in that paper a new key and a new revision. With content ids, unnamed
   results are keyed `PMID/<statistic>-<hash8>`. Named keys do not change. This is a one-time rekey: every unnamed result's
   old key is retired and its new key put, in one staged edition, after the Convex functions that accept it are
   deployed.

The interval scale needs a Convex deploy before any edition carries it, as noted below.

## Still open

- **Who confirms review decisions.** The 11 December decisions were made by language-model agents and spot-checked.
  Whether a person confirms them before a page relies on an arm link is the owner's call.
- **The canonical list.** It covers time-to-event, response, death, recurrence and harm. Questionnaires, assays and
  measures of care received have no ids yet. Backfill slice E1 proposes the additions.
- **Directions in words** stay as words (`statedDirection`).
- **Table anchors** name the table, not its row or column.
- **Twin results.** When two results share everything but their quote, the quote joins both hashes, so adding such
  a twin later changes the first one's content id. Only unnamed results are affected.
- **A single-group ratio.** Three odds ratios in 34253579 compare two groups but say `single-group`. Version 2 keeps
  version 1's rule until that paper is fixed (backfill slice Q1).
- **Paper follow-up and trial outcomes** keep their own shapes. The proposal that `analysisTiming` use the follow-up
  block, and that a trial's `outcomes` cite result ids, stands.

## Interval scale

Settled first, because the audit of confidence bounds stored on a different scale from the printed value needs it.

**The printed scale of an interval lives on the interval, as `scale`.** It is set only when the bounds are printed
on a different scale from the estimate beside them. Absent, the bounds are on the estimate's scale. Bounds are kept
exactly as printed and never converted.

| Printed | Stored in version 1 | Read in version 2 |
| --- | --- | --- |
| 45.9% (95% CI 0.38 to 0.54) | `percent: 45.9`, `confidenceInterval: { lower: 0.38, upper: 0.54, scale: "proportion" }` | `{ scale: "percent", value: 45.9, intervals: [{ type: "confidence", lower: 0.38, upper: 0.54, scale: "proportion" }] }` |
| 0.459 (95% CI 38% to 54%) | `proportion: 0.459`, `confidenceInterval: { lower: 38, upper: 54, scale: "percent" }` | `{ scale: "proportion", value: 0.459, intervals: [{ type: "confidence", lower: 38, upper: 54, scale: "percent" }] }` |
| 45.9% (95% CI 38% to 54%) | `percent: 45.9`, `confidenceInterval: { lower: 38, upper: 54 }` | no `scale` on the interval |

The rules, in `src/lib/paper-result.ts` (version 1, the stored form). Version 2's `Interval.scale` in `src/lib/paper-result-v2.ts` takes the same values and the migration copies it unchanged:

- `scale` is `"percent"` or `"proportion"`. These are the only mixed pairs found in the corpus. If another appears
  (a median in months with an interval in weeks), the enum grows; the value is still not converted.
- It may sit on any interval beside a share: observed proportions, reported percentages, model-estimated
  proportions (credible intervals), landmark rates, diagnostic accuracy measures and model discrimination.
- It must differ from the estimate's scale. The estimate is a proportion when its object holds `proportion`, `auroc`
  or `auprc`, and a percentage otherwise. Marking a percent interval `"percent"` beside a percent is refused.
- `scale: "proportion"` bounds lie between 0 and 1.
- No interval bound gets an allowance in the number check. Until 18 December 2026 `reviewResultNumbers` accepted a
  bound of a reported percentage or landmark rate when the text printed that bound divided by 100. That allowance
  was how a converted bound passed, so it was the audit's list of candidates. The audit restored each one and the
  allowance is gone: every bound must be printed as stored. A rate printed as a proportion is held in `proportion`
  where the result has that field (landmark rates, diagnostic measures), and gets no allowance as a `percent` there.
- `src/lib/paper-result-intervals.test.ts` holds the corpus to it: no interval may leave out its own estimate, and
  bounds that contain the estimate only on the other scale must carry `scale`. Intervals a publication itself prints
  inconsistently are listed, with the printed words, in `src/data/paper-result-printed-inconsistencies.ts`.
  `scripts/audit-result-intervals.ts` writes the wider survey as a CSV.
- `confidenceIntervalProportion` on a diagnostic accuracy measure is the older spelling of
  `confidenceInterval` with `scale: "proportion"`. It stays valid, and both migrate to the same version 2 interval.
  New readings use `scale`.
- Ask prints a marked interval as "95% CI on the proportion scale 0.38 to 0.54", as it already did for
  `confidenceIntervalProportion`.

So the correction for a converted bound is: restore the printed digits from the source, and set `scale` on
that interval. Do not convert the estimate. A new conversion fails the gate.

Convex validates result bodies with `PaperResultSchema` (`packages/convex-mirror/convex/kinds.js`). Deploy the
Convex functions with this schema before staging an edition that carries `scale`, or staging refuses those rows.
