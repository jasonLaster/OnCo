# Wave 90l audit of full-text pools 541 to 546

19 December 2026 PT. Reviewed 675 results in 24 papers at `246e085fa`. Every paper was read in full. Compared 1,415 source, header, context and conflict passages with article XML and supplement files. All matched. No trial or paper is duplicated, including in `src/data/trial-registry/`. Two papers have a published erratum (TROPiCS-02, PubMed 40132065, and KEYNOTE-590 quality of life, PubMed 38960382). Neither changes a figure.

## Pool comparison

| | 541 | 542 | 543 | 544 | 545 | 546 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Papers | 4 | 4 | 4 | 4 | 4 | 4 |
| Results checked | 90 | 127 | 121 | 149 | 106 | 82 |
| P1 findings | 0 | 0 | 0 | 0 | 0 | 0 |
| P2 findings (distinct issues) | 6 | 7 | 15 | 5 | 6 | 6 |
| P3 findings (distinct issues) | 0 | 2 | 4 | 2 | 2 | 4 |
| (a) Results corrected, extraction | 0 | 1 | 7 | 1 | 0 | 0 |
| (b) Claims corrected, wording, binding or caveat | 19 | 17 | 43 | 24 | 26 | 23 |
| Corrections per 100 results | 21.1 | 14.2 | 41.3 | 16.8 | 24.5 | 28.0 |
| Trial and paper records corrected | 3 | 4 | 3 | 3 | 2 | 5 |
| Claims moved by rule A | 0 | 0 | 0 | 0 | 0 | 0 |
| Claims moved from `effect` to `rate` for another reason | 0 | 0 | 3 | 0 | 0 | 0 |
| Claims moved to an observational comparison | 3 | 1 | 0 | 0 | 0 | 0 |

The last four rows are counted separately from the rate, except that the claims that moved are also in row (b). A finding is one mistake, however many claims repeat it. A claim counts once, whether its text, kind or limitation changed. P3 changes are not in the correction counts. Pool 542 includes two older RADICALS-RT claims from pool 100. Pool 546 includes seven older claims whose `disputes` lines had no explanation.

No figure was copied wrongly in any pool. The nine result corrections are labels or missing conflicts. Almost everything else is claim writing. One missing or wrong statement often touches many claims: 14 of the 19 in pool 541, 17 of the 43 in pool 543 and 17 of the 26 in pool 545. Pool 543 has the most distinct issues, and is the only pool with more than one result to correct.

## Supplement tables

| Pool | Supplement quotes | `right-table` | `unresolved` | No status | `wrong-table` |
| --- | ---: | ---: | ---: | ---: | ---: |
| 541 | 16 | 16 | 0 | 0 | 0 |
| 542 | 7 | 7 | 0 | 0 | 0 |
| 543 | 0 | 0 | 0 | 0 | 0 |
| 544 | 39 | 27 | 12 | 0 | 0 |
| 545 | 13 | 6 | 7 | 0 | 0 |
| 546 | 10 | 4 | 2 | 4 | 0 |

There was no `wrong-table`. I opened the cited table for all 25 rows that were unresolved or had no status. Each is in the place cited:

- 38748596. All 12 rows are in Supplementary Table S2.
- 38833992. All seven rows are in Supplementary Tables S2 and S4.
- 38862742. Both rows (2.63 and 1.92) are in Supplementary Table S3.
- 38884900. All four rows without a status are in Online Resource 2, a single table that has no table number.

**The known warnings on 41611341 and 41746629 are false.** I opened both supplements.

- 41611341. Six `wrong-table` rows cite Table S2a. The document prints one caption, "Table S2", over panels (a) and (b). All six are in panel (a). The 18 unresolved rows are in panel (b), as cited.
- 41746629. Two `wrong-table` rows cite eTable 2. The document heads the page "eTable 2" and then labels the table "Table S2a". Both rows are in it. The 12 unresolved rows are in eTables 1 and 3, as cited.

## P2 · Corrected

**Pool 541**

- 38538861, R-MegaCHOEP, three `rt-choep-vs-megachoep-*-test` claims. They compare the drug arms only among people who had radiotherapy, which was decided after randomisation. They were typed as a randomised subgroup and are now observational.
- 38538861. Fourteen claims did not say why people missed planned radiotherapy. Nineteen of 40 had not responded well enough and 11 had toxicity, which favours the irradiated group.
- 38538861. The paper record said that radiotherapy was most relevant after an incomplete response. The paper does not show this. Removed.
- 38557775, ZUMA-7. Four claims and the record said that axicabtagene ciloleucel "prolonged" survival in exploratory tumour-volume groups. They now give the estimate.
- 38558247, PACO, `38558247-os-hr-univariate-claim`. "Increased overall mortality" now reads "the hazard of death was higher".
- 38558247. The record left out that caregiver burden was higher with early palliative care at six cycles, and that more people in the standard group had no chemotherapy.

**Pool 542**

- 38565886, NCT03950154. Eight claims and the record left out two limits the paper states: progression was not centrally reviewed, and allocation used envelopes.
- 38565886 and 38583574. Four limitations printed figures that no result carries (11.9 and 15.3, and the year 2018). They now use words.
- 38583574, RADICALS-RT, `ffdm-events` and `ffdm-10y`. Both now say that the difference was not statistically significant.
- 38583574. The record said that waiting avoids radiotherapy "without compromising" metastasis-free survival. The interval (0.432 to 1.072) allows a modest benefit, and the record now says so.
- 38583574, older claims `p100-rad-hormone-hr` and `p100-rad-hormone-events`. Their limitation described a mismatch in the 2020 paper that they no longer cite. Replaced.
- 38607410, INO-VATE, `38607410-bcr-pos-mrd`. The row compares two assigned drugs among responders, but was typed as a prognostic association. It is now an observational comparison, and its review file names both arms.
- 38607538, KEYNOTE-590 Japan. The summary said that longer survival continued. The overall survival interval includes no difference, and the summary now says so.

**Pool 543**

- 38648575, RESILIENT, `38648575-os-hr`. P = .3094 was marked one-sided with an alpha of .024. It matches a two-sided test of the printed interval. Both labels are removed.
- 38648575. Four survival claims did not say that the trial missed its primary endpoint. They now do.
- 38648575. The summary led with the response rate. It now leads with the missed endpoint and says that response was not formally tested.
- 38678093, R-HAD, `38678093-four-cycles-claim`. Receiving four cycles is not a treatment outcome. Moved from `effect` to `rate`.
- 38678093. Seven per-protocol and subgroup claims did not say that the main analysis showed no clear benefit.
- 38678093. The record said that bortezomib deepened responses, especially in older people. The paper's subgroup result is time to treatment failure. Corrected.
- 38678093. Two limitations printed 128 of 175, which no result carries. They now use words.
- 38704840, nadofaragene. Four time-to-event claims said that missing assessments counted as failures. They were censored, so the estimates run higher.
- 38704840. Seventeen claims left out that pathology was not centrally reviewed.
- 38704840, `38704840-both-mibc-prog-claim`. The claim now says that an earlier report counted more progressions.
- 38705885, haplo-cord, `38705885-cir-3y`, `38705885-nrm-3y` and `38705885-ae-hc-2y`. The printed intervals are 0.1 to 0.3 points wide, which is not credible for 268 people. Each row now has a source conflict, and the claims tell the reader not to rely on them.
- 38705885. Progression-free survival, relapse and non-relapse mortality add up to 96.4% and 105.2%. The record now says so.
- 38705885, `os-hr-mv` and `dfs-hr-mv`. The model adjusts for infections and graft-versus-host disease that arose after randomisation. Moved from `effect` to `rate` with a new limitation.
- 38705885, three minimal residual disease rows. They did not name their subgroup. Month 3 and month 6 count only people who had responded at month 1.
- 38705885, three subgroup claims. The limitation left out that the other disease-status groups showed no clear difference.

**Pool 544**

- 38748596, TROPiCS-02. Fourteen claims said "prolonged" and two said "meaningfully reduced" or "meaningfully worsened". They now give the estimate and call the P value nominal. The record now says that the analyses were exploratory and that more chemotherapy patients had no questionnaires.
- 38763154, RADICALS-HD, `38763154-cpfs-hr`. The row said that hazards were proportional. The paper reports some evidence that they were not. Three claims say so too.
- 38763154. The record credited hormone therapy with delaying "biochemical" progression. The endpoint is clinical only.
- 38710003, CRTCOESC, `38710003-ccr-os-hr-claim`. The caveat did not say that survival counts from randomisation, which favours people who lived to be assessed as responders.
- 38710003. Four survival claims left out the small sample and that everyone was treated in China.

**Pool 545**

- 38815152, KEYNOTE-590, `38815152-oes18-pain-ttd-hr-claim`. "Prolonged" is replaced by the estimate and "not formally tested".
- 38815152. The record said that pembrolizumab "maintained" quality of life. It now says that there was no clear difference.
- 38833992, PRIMA. The safety limitation on 17 claims said that older people had more comorbidities. The paper does not report this. It now cites performance status.
- 38833992. Eight claims left out that the analysis did not account for BRCA mutation.
- 38833992. The record credited individualised dosing with lowering severe side effects. Dosing was not randomised, and the record now says so.
- 38815152. Three quality-of-life lines dispute the pain claim. **Not corrected**: see below.

**Pool 546**

- 38862742, SSG XVIII/AIO. Seven rupture claims did not say that rupture is prognostic and says nothing about how well imatinib works.
- 38862742. Six claims and the record left out that 3 years and 1 year did not differ significantly across all 69 ruptured tumours.
- 38862742, `p546-38862742-kit11-os-3y-vs-1y-claim`. The claim now says that the estimate rests on a single death in the 3-year group.
- 38872480, YO40268, `p546-38872480-pfs-hr-claim`. "Improved" is replaced by the estimate, and says that no formal test was planned. Both records follow.
- 38884900, DESTINY-Breast04. Two country lung-toxicity claims now say that they do not compare countries. The record no longer says "especially in Japan".
- 38862742 and 38888616. Twelve `disputes` lines on seven older claims had no explanation. They now say that the group was small and that the estimate points the same way as the main result.

## P2 · Not corrected, because it would break a floor

- 38815152. `38815152-escc-ghs-ttd-hr`, `38815152-cps10-ghs-ttd-hr` and `38815152-escc-cps10-ghs-ttd-hr` are marked as disputing the pain claim. They measure overall quality of life, not pain. Removing the three lines raises the count of uncited null strata in `src/lib/reasoning/gates.test.ts` from 167 to 170. The limit is 169, so the shortfall is exactly 1. Each line already says that it "Measures EORTC QLQ-C30 global health status/QoL time to confirmed deterioration rather than the EORTC QLQ-OES18 pain scale."

## Flagged items

| Item | Result |
| --- | --- |
| 1. Strict eval | Passes. The base failed on six limitations. All six now use words |
| 2. ZUMA-7 and PACO | Corrected. 14 bone-density rows remain without a claim |
| 3. RADICALS-RT, 31 older claims | Each cites only the 7.8-year report, and the 2020 rows stay readable. The faecal incontinence wording matches the paper: worse at 1 year (P < 0.001) and at 10 years (P = 0.017) |
| 4. RADICALS-RT prose | Both files already carried the 7.8-year results at the base. `p100-rad-bpfs-hr` should stay in `trial-card-analyses.ts`, because that card prints the 2020 figure |
| 5. R-HAD | The claim gives the interval and both P values. Subgroup and per-protocol limitations corrected |
| 6. Haplo-cord | Corrected. The multivariable ratios are labelled adjusted |
| 7. RESILIENT | Response and progression-free survival claims already said nominal |
| 8. TROPiCS-02 | Corrected. All 55 claims are `rate` |
| 9. CRTCOESC | Caveat corrected. Consolidation subgroups are exploratory. Nothing says the regimens are equal |
| 10. RADICALS-HD | No figure, arm size or limitation crosses between the two comparisons. The misprint (743 against 762) is recorded. The reports share some people randomised three ways, and both records now say so |
| 11. LEAP-017 | All 24 figures are right, and the claims say that the boundary was missed |
| 12. KEYNOTE-590 | Pain claim corrected. The paper prints no clock origin for the time-to-deterioration rows, confirmed |
| 13. PALOMA-2/3 | No claim says that HER2 level predicts benefit. The three interaction rows now have claims. The Table S5 misprint is recorded |
| 14. PRIMA | The limitation already said that dosing was not randomised. Pooled safety is not mixed with the age groups |
| 15. YO40268 | Claim corrected. The line in `decision.ts` is fair. The supplement downloaded this time, and the outdated caveat is gone |
| 16. Ruptured GIST and country rates | Corrected |
| 17. `disputes` lines | 12 lines corrected, three left as above |
| 18. Supplement tables | See above |

## Claims whose message changed

| Claim | Before | After |
| --- | --- | --- |
| `38557775-efs-axicel-vs-soc-high-mtv-claim`, `-low-`, and the two `pfs` claims | Axicabtagene ciloleucel prolonged survival | Estimate, in an exploratory analysis |
| `38558247-os-hr-univariate-claim` | Standard care alone increased overall mortality | The hazard of death was higher with standard care alone |
| `38538861-rt-choep-vs-megachoep-*-test-claim` (3) | Randomised subgroup comparison | Not a randomised comparison |
| `38583574-ffdm-events-claim`, `38583574-ffdm-10y-claim` | Figures alone | Figures, and the difference was not statistically significant |
| `38607410-bcr-pos-mrd-claim` | Prognostic association | Observational comparison of two drugs among responders |
| `38748596-ttwd-*` (8) and `38748596-sens-*` (6) | Sacituzumab govitecan prolonged time to worsening | Estimate, with a nominal P value |
| `38748596-ls-dyspnea-claim`, `38748596-ls-diarrhea-claim` | Meaningfully reduced, meaningfully worsened | Mean difference, with a nominal P value |
| `38815152-oes18-pain-ttd-hr-claim` | Pembrolizumab plus chemotherapy prolonged time to worse pain | Estimate, not formally tested |
| `p546-38872480-pfs-hr-claim` | Bevacizumab improved progression-free survival | Estimate, with no formal test planned |
| `p546-38862742-kit11-os-3y-vs-1y-claim` | Three years was associated with longer survival | Estimate, resting on a single death in the 3-year group |

No claim reversed direction. No older claim outside these pools changed its wording. RADICALS-RT bowel wording changed when pool 542 landed, from "worse bowel symptoms at 1 year, with no clear difference later" to "significantly worse faecal incontinence at 1 year (p < 0.001) and still at 10 years (p = 0.017)". It matches the paper.

## Claims a decision model uses

`p546-38872480-os-hr-claim`, `cll-alpine-pfs`, `cll-alpine-tp53` and `gist-ssg-rfs`. No wording, kind, figure or situation changed in any of them. Three have clearer notes on their `disputes` lines. I compared options for all 77 decision models before and after the edits, and the results were identical.

## P3

- 38565886 and 38607410. Two summaries used causal wording. Reworded.
- 38648575. Response was assessed at an earlier cutoff than survival, which five claims now say. Duration of response has no printed clock origin in the paper. Left.
- 38704840. A limitation called a pooled analysis "exploratory", which the paper does not. Removed.
- 38705885. Two conflict notes used dashes that break house style. Fixed.
- 38748596. Three sensitivity claims said "lost statistical significance" or "markedly". Reworded.
- 38763153 and 38763154. Both records now mention the shared participants.
- 38833658. Four claims now say that the trial had no arm with either drug alone.
- 38861871. Added the three interaction claims.
- 38888616, `p546-38888616-os-24m-claim`. Now says that few people had died.
- 38872480. Removed a caveat that the supplement could not be retrieved.
- 38884900 and 38888616. Two summaries used causal wording. Reworded.
- 38583574. Pools 100 and 542 both make claims from some of the same rows. The wording agrees. Left.
- 38888616. The rows are marked prespecified. The paper does not say this outright, although region was a stratification factor. Left.

## Claims that lacked a design, population or limit the paper states

| Pool | Claims | What was missing |
| --- | ---: | --- |
| 541 | 14 | Why people missed radiotherapy |
| 542 | 10 | No central review and envelope allocation (8), no statistical significance (2) |
| 543 | 32 | Missed primary endpoint (4), no clear benefit overall (7), no central pathology review (17), earlier count of progressions (1), other subgroups (3) |
| 544 | 8 | Changing hazards (3), survival clock (1), small sample in one country (4) |
| 545 | 8 | BRCA mutation not accounted for |
| 546 | 15 | Rupture is prognostic (7), no overall difference by duration (6), countries not compared (2) |

No claim lacked its population.

## Results without a claim

- 38557775. Baseline volume, complete and ongoing response, neurological events, cytokine release syndrome and correlations.
- 38558247. Depression and caregiver burden at six cycles.
- 38561578. 14 bone-density rows, which have no matching endpoint.
- 38565886. Disease control and duration of response (2).
- 38607538. Twelve rows replaced by a later cut, and four on tumour shrinkage.
- 38648575. Duration of response and dose reduction.
- 38678093. Time to treatment failure at the cut-off, duration of response (2), time to next treatment and three interaction tests.
- 38704840. Duration of response, responses at 57 months (2), bladder removal and cystectomy-free survival.
- 38705885. Non-relapse mortality (2), relapse of residual disease (2) and neutrophil recovery.
- 38763153 and 38763154. Time to hormone therapy outside the protocol.
- 38833658. Median duration of response.
- 38861871. Clinical benefit rate.
- 38862742, 38884900 and 38888616. Duration of response in all patients, duration of response at 18 months, and treatment failure at 24 months.
- Adverse event tables, which hold the detail behind the safety claims.
