# Wave 90j audit of full-text pools 533, 534 and 536

19 December 2026 PT. Reviewed 267 results in 12 papers at `57a140f7f`. Compared 754 source, header, context and conflict passages with article XML, and the supplement passages with their tables. All matched. One published correction was missing from our records and is now linked. Every trial registration, DOI and PubMed ID resolves to the right record, and no trial or paper is duplicated.

## Wrong-table check

15 rows come from supplement tables, all in 37903909 (KG4/2015): one in Table S2, two in Table S7 and twelve in Table 4. All 15 are `right-table`. None is `wrong-table` or `unresolved`. I also compared each with the supplement document, and each sits in the cited place. The pre-check listed no ratios to re-read.

## P1

None found.

## P2 · Corrected

**RATHL decision model.** The option to continue with AVD said "Three-year overall survival was similar", but its claim reports seven years. It now says seven-year. No other survival sentence in that file was wrong. The head claims `chl-rathl-pfs` and `chl-rathl-os` cite the latest cut, the 2016 results stay behind `supersedes`, and the non-inferiority wording matches the paper. A limitation on `chl-rathl-pfs` used the later result to support the claim it was meant to limit. It now says that the original analysis missed the margin.

**Claims moved from `effect` to `rate`.** 21 claims. The inference stays randomised wherever the arms were randomised.

| PMID | Claims | What moved |
| --- | ---: | --- |
| 37883734 | 3 | Eflornithine exploratory sensitivity analyses, still observational |
| 37883739 | 1 | RATHL secondary per-protocol analysis |
| 37903909 | 4 | KG4/2015 full-analysis-set rows, observational |
| 37906724 | 1 | GASTRIPEC-I completed surgery, settled before HIPEC |
| 38181312 | 4 | ERMES secondary per-protocol rows and tumour-side interaction |
| 38231126 | 8 | ASTRAL-2 subgroups |

ERMES `38181312-pfs-mpp-hr` and `38181312-pfs-mpp-median` stay `effect`, because the modified per-protocol set is co-primary.

**Other corrections**

- 37903909, KG4/2015. 37 of the 73 controls were not randomised. The twelve subgroup claims were marked as randomised and are now observational. The overall survival claim and the paper summary now name the problem. Biomarker limitations now say that protein markers were chosen from good and poor responders, and that T-cell response was measured after treatment started.
- 37906724, `37906724-ae-g3-periop`. The result held 46.3% from the Results text. The Abstract and Table 2 of the typeset article give 43.6% (17 of 39). The result now uses 43.6%, with the Results sentence as the conflict.
- 37906724, `37906724-ae-g3-periop` and `37906724-ae-g3-postop`. The claims said 50 patients per arm. The rates count only people who reached that stage.
- 37906724, `37906724-mfs-median`. Removed the count of 105. Table 2 of the typeset article gives 100.
- 37906724, `37906724-secondary-surgery`. Removed a note that called the printed P value wrong. It tests three outcome groups, not two.
- 37855029, Hokusai, `37855029-gi-thrombocytopenia-major-bleeding-180d` and `37855029-gi-thrombocytopenia-crnmb-180d`. Removed the count of 33. Table 3 of the typeset article gives 23. The summary no longer says that low platelets caused bleeding.
- 37883739, RATHL. The paper record said that omitting bleomycin reduced treatment-related deaths. The trial recorded fewer but did not compare them.
- 38031761, PETHEMA/GEM. The gain in C-index now carries its interval (-0.04 to 0.14), which includes no difference. Limitations now say that people had to reach maintenance to be counted.
- 38112922, LUCY. The summary said that outcomes were consistent after prior platinum. Medians were shorter.
- 38181312, ERMES. The record implied that de-escalation was safe for survival. The trial was not powered for that.
- 38185538, VISION. The summary said that toxicity did not build up across cycles. The cycle claims now say who is counted, and that they do not show more cycles cause fewer events.
- 38231126, ASTRAL-2. Six subgroup claims that favoured guadecitabine now say that the trial did not improve overall survival.

## Claims a decision model uses

`hodgkin-lymphoma` uses `chl-rathl-pfs` and `chl-rathl-os`. `neuroblastoma-treatment` uses `37883734-os-overall-hr-claim`. Their kinds, figures and situations did not change. I compared options for all decision models, and for every stored Hodgkin and neuroblastoma situation, before and after the edits. All 98 comparisons were identical. The eflornithine option text calls the comparison external and unmatched, and nothing reads as a randomised effect.

## P3

- RATHL records written from the 2016 paper now add the 7.3-year result: `rathl`, `bleomycin-omission-caution`, PET-adapted therapy, the ABVD regimen, the Hodgkin treatment page and the 2016 paper. Four others still give only the 2016 result: `lymphoma-uk.ts`, `rare-subtypes.ts`, `lymphoma-evidence-roadmap.ts` and `lymphoma-living.ts`.
- 37903909. Added the December 2023 correction (eotaxin in pg/mL, not ng/mL). Our figures already used pg/mL.
- 37883739. The interval for Hodgkin-related deaths on AVD (2.3 to 6.2 around 2.8) sits high around its estimate. Kept as a caveat.
- 37906724. A footnote to Table 2 says that nobody died from toxicity, but the text reports one death. Kept as a caveat.
- 38181312. The text gives 303 deaths as 56.2% of 593 people, which is 51.1%. Kept as a caveat.
- 37883734. As rates, the three sensitivity claims now grade low instead of very low, because the grading starts rates higher than observational effects. No option uses them.
- 37947140 (FOxTROT) and 37976444 (SKYSCRAPER-02) needed no change.

## Results without a claim

- 37855029. All 17 Hokusai results. This is right: they are post hoc results about anticoagulation, and no decision slice covers it.
- 37976444. `37976444-pas-dor` and `37976444-pas-os-interim-hr`. The final overall survival result has a claim.
- 38112922. Complete response (3), duration of complete response, and times to later treatment (4).
- 38231126. Response with partial or incomplete count recovery, response duration and transfusion independence.
