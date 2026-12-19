# Wave 90k audit of full-text pools 535, 537, 538, 539 and 540

19 December 2026 PT. Reviewed 532 results in 19 papers at `2c34de328`. Every paper was read in full. Compared 1,065 source, header, context and conflict passages with article XML and supplement files. All matched. No trial or paper is duplicated, including in `src/data/trial-registry/`. Two papers have a published erratum, and neither changes a figure.

## Pool comparison

| | 535 | 537 | 538 | 539 | 540 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Papers | 3 | 4 | 4 | 4 | 4 |
| Results checked | 179 | 71 | 98 | 86 | 98 |
| P1 findings | 0 | 0 | 1 | 0 | 0 |
| P2 findings | 8 | 6 | 8 | 1 | 8 |
| P3 findings | 4 | 5 | 3 | 3 | 5 |
| (a) Results corrected, extraction | 7 | 1 | 2 | 0 | 0 |
| (b) Claims corrected, wording, binding or caveat | 37 | 28 | 20 | 1 | 28 |
| Corrections per 100 results | 24.6 | 40.8 | 22.4 | 1.2 | 28.6 |
| Trial and paper records corrected | 5 | 2 | 5 | 0 | 2 |
| Claims moved by rule A | 0 | 0 | 0 | 0 | 2 |
| Claims moved to an observational comparison | 1 | 0 | 1 | 1 | 2 |

The last three rows are counted separately from the rate, except that the claims that moved are also in row (b). A finding is one mistake, however many claims repeat it. A claim counts once, whether its text, population or limitation changed. P3 changes are not in the correction counts. The shared limitation for post hoc results accounts for 20 of the 37 claims in pool 535, and one missing population field for 17 of the 28 in pool 537.

No figure was copied wrongly in any pool. The ten result corrections are labels or missing conflicts. Almost everything else is claim writing: trials that missed their endpoint without the claim saying so, and causal verbs on post hoc results.

## Supplement tables

| Pool | Supplement quotes | `right-table` | `unresolved` | No status | `wrong-table` |
| --- | ---: | ---: | ---: | ---: | ---: |
| 535 | 62 | 60 | 2 | 0 | 0 |
| 537 | 0 | 0 | 0 | 0 | 0 |
| 538 | 5 | 2 | 2 | 1 | 0 |
| 539 | 4 | 4 | 0 | 0 | 0 |
| 540 | 21 | 0 | 21 | 0 | 0 |

There was no `wrong-table`, so none to settle as real or false. I opened the cited table for all 26 rows that were unresolved or had no status. Each is in the place cited:

- 38048391. The two POLLUX rows sit on the second page of Supplemental Table 6, which has no caption of its own.
- 38299578. Supplementary Table 2 has both response rows. The COVID-19 sensitivity analysis is prose on PDF page 19, not a table.
- 38418343. Tables S6, S8, S9, S11, S13 and S14 have all 21 rows. Tables S10 and S12 give similar unconfirmed endpoints, and no row uses them by mistake.

The tool does not give a table status to context and conflict passages. I checked the 36 that cite a supplement table against the document too, and all are right. The pre-check listed no ratios to re-read.

## P1

- 38299578, trial record `icaria-mm`. The result said that one-sided P = 0.0319 was "below the prespecified 0.02 boundary", which reads as a positive survival result. It now says that the analysis missed the boundary.

## P2 · Corrected

**Claims moved from `rate` to `effect`.** Two claims, both co-primary. No claim had to move from `effect` to `rate`.

| PMID | Claims | What moved |
| --- | ---: | --- |
| 38502052 | 2 | EORTC 1709 overall survival in the co-primary MGMT-unmethylated group |

**Groups formed after randomisation.** Five claims had a randomised inference and are now observational: `38059497-rfs-hr-claim` (people who had surgery), `38299578-subseq-dara-use-claim` (people who had further treatment), `38358753-os-post-io-claim` (treatment after the study), `38461323-dfs-tpcr-arm-5y-claim` and `38461323-dfs-residual-arm-5y-claim` (response groups).

**Other corrections, pool 535**

- 38059497, AGENT, `38059497-interim-orr-or`. The printed odds ratio of 0.78 points the other way from the response rates (48.0% and 43.4%). The row now has a source conflict and the claim says that the direction is uncertain.
- 38059497, `orr`, `orr-test`, `pfs-hr`, `os-hr` and `dor-hr`. The methods describe two-tailed tests, but these P values are one-sided. Supplementary Figures 1 and 2 print two-sided values that are twice those in the text for progression-free survival and duration of response. The abstract labels the response P value as a superiority test. The survival value fits only a one-sided test. All five are marked one-sided with a source conflict.
- 38048391, CASTOR and POLLUX. Eleven hazard ratio claims said that daratumumab reduced or lowered risk. They now give the estimate and say it is post hoc. Both trial records and the paper record say "was longer with" instead of "lengthened".
- 38048391. The limitation said that relapse timing was defined after randomisation. It was counted from the start of first-line therapy, before randomisation.
- 38038862, `38038862-dlt-by-dose`. Dose levels were not randomised, so the group basis is now the treatment received.
- 38038862. The summary mentioned no serious "drug-limiting" side effects. It now says dose-limiting, and adds that 2 of 8 people had serious side effects.

**Other corrections, pool 537**

- 37861993, ATTLAS, `37861993-pfs-6mo-claim`, `-12mo-` and `-24mo-`. The printed P values do not fit the rates: the widest gap (72% and 48%) has the largest P value (.163). The erratum does not mention them. The claims, a new limitation and the paper record now warn the reader.
- 38252907, CheckMate 722. The four subgroup claims that favour nivolumab now say that the trial missed its primary endpoint. The full population now names its EGFR mutations, because without them 18 claims could match any metastatic lung cancer.
- 38280376, IMvigor130. The summary said that atezolizumab improved survival. It now describes an association, says that the trial as a whole did not show longer survival, and says that doctors chose the platinum drug. `38280376-os-atezo-gemcis-hr-claim` and the shared limitation say that overall survival did not reach its boundary.
- 38280218, CheckMate 214, `38280218-os-landmark-3mo-hr`. The result listed five covariates. Figure 2 says that response was the only covariate and the randomisation factors were strata.

**Other corrections, pool 538**

- 38299578, ICARIA-MM. The summary said that isatuximab "extended" median survival. It now gives the difference and says it missed the boundary. The two sensitivity claims that favour isatuximab say the same.
- 38299578, `38299578-teae-fatal-claim`. The text counts 23 and 19 fatal events. Supplementary Table 4 counts 15 and 16 during the treatment period only. The conflict was already recorded. The claim now gives both definitions and says that the excess is uncertain.
- 38308771, FIGHT. The primary analysis did not show a significant improvement in progression-free survival (HR 0.68, 95% CI 0.44 to 1.04, P = 0.07). The trial record, paper record, twelve claims and three limitations left this out and now say it.
- 38308771, `38308771-pfs-fgfr2b10-hr` and `38308771-os-fgfr2b10-hr`. Marked adjusted, but Figure 3 describes an unstratified model. Now unadjusted.
- 38302725, KEYNOTE-775 East Asia. The record said that Tables S1 to S5 could not be retrieved. Europe PMC failed again (HTTP 503), but PubMed Central has them. I read all five. They agree with the record and add nothing clearly worth a new result.

**Other corrections, pool 540**

- 38418343, EV-301. Nine claims said that enfortumab vedotin shortened, delayed or increased the odds of an outcome. They now give the estimate, and the time-to-event ones say post hoc. The trial result also said "reduced pain by -5.7 points", a double negative.
- 38461323, PEONY, `38461323-os-3y-claim` and `38461323-os-5y-claim`. The printed intervals (0.08 to 12.1 and 2.9 to 10.7) do not fit the P values. Supplementary Figure 1 prints the same ones, so a missing minus sign stays an inference. The claims now say that the difference is not established.
- 38461323. The three disease-free survival claims now say that only people who had surgery were counted, from the date of surgery.
- 38502052, EORTC 1709. Two limitations printed the planned 97% and 98% levels, which no result carries, so the strict numbers eval failed on them at the base. They now say so in words. The figures stay in the source conflicts.
- 38552197, CONTACT-01. Claims that favour the combination in men, and for progression-free survival, now say that the trial did not improve overall survival, its primary endpoint.

## Flagged items that needed no change

- 37861993. The four subgroup lines marked `disputes` on `37861993-pfs-hr-claim` follow the rule in `null-strata-2026-12.ts`: each interval includes no difference. The "positive" status is right, because the primary endpoint was met.
- 38302725. The five lines added to `gyn-k775-os`, `gyn-k775-p-os`, `gyn-k775-pfs` and `gyn-k775-p-pfs` are fair for the same reason.
- 38280218. All five claims are prognostic, and none credits quality of life or treatment with longer survival.
- 38315832, ZUMA-7. Every third-line comparison is observational and says so.
- 38502052. Both source conflicts are right. The printed intervals fit 97% and 98% better than 95% when recomputed from the P values.

## Claims whose message changed

| Claim | Before | After |
| --- | --- | --- |
| `38059497-interim-orr-or-claim` | Odds ratio for arfolitixorin versus leucovorin was 0.78, crossing no effect | The paper prints 0.78, which points the other way from the response rates, and does not name the reference arm |
| `38059497-rfs-hr-claim` | Recurrence-free survival did not differ between arms | The hazard ratio is far too imprecise to compare the drugs, and the groups are not randomised |
| `38299578-teae-fatal-claim` | 15% versus 13%, with a lower count in the supplement | Same figures, and the excess with isatuximab is uncertain |
| `38252907-pfs-egfr-sensitizing-claim`, `-1l-tki-`, `-sensitizing-1l-tki-`, `-pdl1-ge50-` | Estimate alone | Estimate, and the trial missed its primary endpoint |
| `38308771-pfs-*` and `38308771-os-*` (12) | Estimate alone | Estimate, and the trial missed its primary endpoint |
| `38461323-os-3y-claim`, `38461323-os-5y-claim` | Difference with the printed interval | The difference is not established |
| `38461323-dfs-tpcr-arm-5y-claim`, `38461323-dfs-residual-arm-5y-claim` | Randomised subgroup comparison | Not a randomised comparison |
| `38552197-os-male-hr-claim` | Estimate alone | Estimate, and it does not show that the combination helps men |

No claim reversed direction.

## Claims a decision model uses

None of the corrected claims is used by a decision model. The only claims in these papers that a model uses are the KEYNOTE-775 ones above, and they did not change. I compared options for all 77 decision models before and after the edits, and the results were identical.

## P3

- RATHL. `lymphoma-uk.ts`, `rare-subtypes.ts`, `lymphoma-evidence-roadmap.ts` and `lymphoma-living.ts` now add the 7.3-year result (37883739) beside the 2016 one. `first-60-days-checklists.ts` and `lymphoma-treatment-hodgkin.ts` still give only the 2016 result.
- 38048391. Added the erratum (PubMed 38743411), which corrected table footnotes. Our test names already matched it.
- 37861993. The erratum (PubMed 38885462) changes "ALK-mutated" to "ALK-rearranged or translocated". Eleven claims and the paper name now follow it.
- 38252907, 38502052 and others. Reworded "crosses no effect" and "did not differ" where I was already editing. Others remain.
- 38280376. Four rows said that groups formed before randomisation, which the paper does not state. Removed. The trial record now has a result.
- 38315832. The summary compared third-line with second-line CAR T-cell therapy across arms. Removed.
- 38418343 and 38502052. Removed dashes that break house style.
- 38329745, MW032. Two `untx-w13` P values are typed as equivalence tests, which the paper does not say clearly. Left.
- 38377176, MAURIS. `38377176-pfs-median` counts progressions only. Left.
- 38502052. The two progression-free survival subgroup models do not list strata although the paper calls the ratios stratified. Left.

## Results without a claim

- 38038862. Disease control, stable and progressive disease, the iRECIST unconfirmed progression, and deaths from progression.
- 38048391. The twelve very good partial response rows. Complete response and minimal residual disease have claims.
- 38059497. Disease control and duration of response (3).
- 37861993 and 38252907. Duration of response, the ATTLAS interaction test, and CheckMate 722 progression on next therapy.
- 38299578. Progression on next therapy, time to next treatment, very good partial response, and results on later daratumumab (3).
- 38308771 and 38552197. Duration of response.
- 38329745. Ten bone-marker and skeletal event results. This is the widest gap: only the safety results have claims, and the trial was about these endpoints.
- 38358753. Duration of response (2), disease control and any adverse event.
- 38394384. Dose modification in the double-blind period.
- Ten adverse event tables, which hold the detail behind the safety claims.
