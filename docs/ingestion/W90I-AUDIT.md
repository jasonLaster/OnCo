# Wave 90i audit of full-text pools 527–532

18 December 2026 PT. Reviewed 796 results in 19 papers at `3ab501312`. See [pins and runs](ledger.jsonl). Compared 1,467 source, header, context and conflict passages with article XML and extracted supplements. All matched. No decision model or tool card cites a claim from these pools, so no option comparison changed. No claim statement, quotation, figure, floor or guard changed.

## Wrong-table check

Opened every supplement and compared each supplement-only row with the table number, caption, section and endpoint. All 219 rows sit in the cited place and match its cells.

| PMID | Rows | Place |
| --- | ---: | --- |
| 41013487 | 17 | Table S1, intention-to-treat and per-protocol |
| 41115259 | 16 | Tables S1 to S3 |
| 41173494 | 14 | Supplementary Table 4 |
| 41188218 | 17 | Supplementary Tables 3 to 7 |
| 41397917 | 90 | Tables S2 to S4, each treatment group |
| 41413016 | 37 | Supplementary Tables 2, 3 and 7 |
| 41891861 | 28 | Two text estimates, Tables 3 and 5 (13 rows each) |

The other 12 papers have no supplement-only rows. HIPECT4 Table 3 is captioned locoregional control but sits in the disease-free survival section and matches that endpoint's main estimate (0.76). Table 5 holds the locoregional control models. The stored rows follow this, and the caption conflict is recorded. Old `.xls` supplements for 40968753 were not read. No result cites them.

## P1

None found.

## P2 · Corrected

- 40963055, Falcón. 24 claims about a mixed solid tumour dose escalation were filed under small-cell lung cancer. Moved them to advanced solid tumours in `cup-treatment`, as pools 471 and 476 do.
- 41421991, MEQAPAG. 14 claims from several cancers were filed under breast cancer in `metastatic-hrpos`. Moved them to advanced solid tumours. The per-protocol `41421991-qol` is now a rate.
- 40968753, Japanese BEATcc. The paper calls every analysis exploratory. Relabelled `40968753-pfs-median`, `40968753-os-median`, `40968753-hr-2` and `40968753-hr-6`, previously `co-primary`.
- 150 claims moved from `effect` to `rate`, following the [Wave 90h](W90H-AUDIT.md) rule for subgroup, exploratory, post hoc and per-protocol analyses. `descriptiveAnalysis` in `ingestion-pool.ts` now holds the rule. Assigned comparisons keep randomised inference.

| PMID | Claims | What moved |
| --- | ---: | --- |
| 37584290 | 10 | IKEMA post hoc relapse groups |
| 37589219 | 6 | KEYNOTE-564 exploratory questionnaires |
| 37852850 | 3 | JAVELIN Renal 101 interaction tests |
| 40968753 | 19 | Japanese BEATcc |
| 40973474 | 6 | SUNRISE-CRC, which excluded people with under two weeks of treatment |
| 40991883 | 4 | EMPOWER-Lung 1, high PD-L1 on both tests |
| 41173494 | 2 | ATTLAS post hoc marker groups |
| 41188218 | 42 | HER2DX treatment, subgroup and interaction rows |
| 41397917 | 12 | E3201 sex and race subgroups |
| 41413016 | 12 | Culmerciclib subgroups, sensitivity and per-protocol rows |
| 41421991 | 1 | MEQAPAG quality of life |
| 41891861 | 33 | HIPECT4 subgroups, covariate models and restricted means for locoregional control |

## P3

- 41188218, `41188218-censor-5-node-rate-os` and `41188218-censor-6-node-rate-os`. The printed intervals (59.7 to 99.8 around 72.2, 57.5 to 99.9 around 70.8) sit high around their estimates. Kept as printed, with a new caveat on the paper.
- 41188218. Ten-year rates in the censored tables differ from the main text. The paper record already says so.
- 41013487. Table S1 prints the same intention-to-treat percentages for visceral and total fat. The paper record already says so.
- 41335575. All nine results have no claim. The endpoint list has no hepatitis B reactivation endpoint.

## HER2DX volume

Only `41188218-treatment-rfs` and `41188218-treatment-os` compare the assigned treatments across everyone profiled (154 of 266 eligible). The marker groups compare assigned treatments within exploratory subgroups. The risk score rows compare people by a measured feature, not by treatment.

Recommend keeping all 133 results and dropping 84 of the 133 claims. These are the 72 year-censored risk rows and 12 year-censored interaction tests, which repeat one analysis at six cut-offs. The 26 HIPECT4 covariate models are a similar case. Neither change is made here.

## Earlier data failures

Feedback `fb-4bc611e6d89600cae76fbe1a`. Checked the figures in 35 limitation notes against their papers.

- Added quoted sources for R-miniCHOP (21482186), RadioPARP (36301572) and CheckMate 914 (39303200).
- Reworded derived or recomputed figures in 42743832, 36531080, 38793063, 41213939, 29288237, 35658487, 39785866 and 34266984, and a table label in 40045118.
- 38689097. The note said people with under 12 months of follow-up were excluded. The paper kept those who died in that time. Corrected ten notes and the cohort description.
- 33903692. `33903692-longer-ttp` now says that it describes the same eight people as `33903692-ttp`.
- 37883734, pool 533. This pool was merged during the audit and added four notes with the same fault. Both figures were right. Reworded the one sentence they share. The rest of pool 533 was not audited.
