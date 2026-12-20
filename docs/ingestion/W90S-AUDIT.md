# Wave 90s audit of pools 588 to 594

Base `1ed5c48884e6fc36724ef85993748066761b94e3`. The seven batches contain 232 results across 21 papers. No numerical estimate, arm order, denominator, time origin or source quotation changed. Two papers had unwarranted source-access notes (2/21).

## Corrections

- **589, PMID 42056527.** NIVIPIT [Extended Data Table 1](https://pmc-oa-opendata.s3.amazonaws.com/PMC13323097.1/41586_2026_10341_Tab1_ESM.jpg) gives enrolment by site. [Table 2](https://pmc-oa-opendata.s3.amazonaws.com/PMC13323097.1/41586_2026_10341_Tab2_ESM.jpg) gives treatment-related adverse events by grade. Both use 40 intratumoural and 21 intravenous participants. The primary six-month analysis uses 37 evaluable intratumoural participants.
- **591, PMID 36356599.** The [text](https://pmc.ncbi.nlm.nih.gov/articles/PMC9768791/) reports 11 progressions. [Extended Data Table 3](https://pmc-oa-opendata.s3.amazonaws.com/PMC9768791.2/41586_2022_5531_Tab3_ESM.jpg) lists ten progressions, five stable cases and one without a post-baseline assessment. The two response rows use the 16 infused participants. Removed the assertion that all 16 were evaluable and qualified the response claim.
- **591, PMID 40864501.** The [FDA summary](https://pmc.ncbi.nlm.nih.gov/articles/PMC12393668/) reports a final overall survival hazard ratio of 1.01 (95% CI 0.83 to 1.22). Clarified the uncertainty in the short summary. The existing interim claim points only to the final result.

## Pool 593 disposition correction

**Return PMID 42340017 to ingestion.** The historical merge entry incorrectly excludes it. [Table 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC13291886/#tbl-0005) reports time from the start of each line of therapy to discontinuation or death. Each cell below gives N and median months (95% CI). These are descriptive observational strata. Patients can contribute to successive lines.

| Line | HR+, HER2-ultralow | HR+, no staining | HR−, HER2-ultralow | HR−, no staining |
| --- | --- | --- | --- | --- |
| 1 | 87, 7.73 (5.10–11.83) | 48, 9.40 (6.07–19.47) | 33, 5.00 (2.93–6.57) | 31, 3.17 (2.03–4.20) |
| 2 | 49, 7.67 (4.63–12.10) | 27, 10.73 (5.17–13.07) | 22, 6.83 (3.27–8.67) | 18, 4.33 (2.47–10.30) |
| 3 | 31, 7.63 (5.20–13.97) | 19, 9.27 (3.63–16.17) | 15, 5.83 (1.63–9.00) | 13, 3.43 (1.10–5.47) |

The ledger is append-only. Its current commands cannot revoke a merged exclusion. These 12 estimates are outside the 232 audited results and remain unindexed.

[PMID 41351070](https://pmc.ncbi.nlm.nih.gov/articles/PMC12681140/) compares molecular findings in circulating tumour cells and plasma DNA in eight patients. No aggregate treatment outcome was identified.

## Additional checks

- **588.** I-SPY and Japan subgroup efficacy claims are descriptive. The Japan response strata are observational comparisons. No Japan result supersedes the main trial.
- **589.** [NOBROLA supplement](https://pmc-oa-opendata.s3.amazonaws.com/PMC11585816.1/mmc1.docx) confirms four patients with grade 3 events, three with related grade 3 events, two with grade 3 anaemia and no permanent discontinuation or death due to an event. Its image is a waterfall plot.
- **590 and 591.** The four outstanding precheck notes concern PMIDs 38471508, 30568305, 38060077 and 29109077. PMC download links returned HTML, the open-data file requests returned 404 and Europe PMC returned 503. These checks leave the supplements unverified.
- **592 and 594.** The stromal TIL and NOVA survival plots label months without defining the start. [NOVA Figure 4B](https://pmc-oa-opendata.s3.amazonaws.com/PMC10035404.1/crc-22-0240_fig4.jpg) labels the wild-type group, consistent with Results despite the caption. [LeVee Figures 1 and 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC11224989/) start at surgery with 74 responders and 43 nonresponders. Table 1 reports 75 responders. The existing limitation preserves this uncertainty.

## Verification

Strict verification matched 245 of 245 spans across the 21 papers, including 178 body, 56 table and 11 supplement matches. Receipt `a831bc18e50906b5e87e1cc477f13ea4dfa52f2fa4843ee0379ee060ebc63353`.

The seven pool builders generated 211 claims. Only the three final TROPION-Breast01 survival claims used effect wording. All single-arm claims had open no-control limitations. All 15 distinct NCT identifiers matched the study titles in the ClinicalTrials.gov API.

All 41 structured P values appear in the source or context spans. The baseline NLR and SII values in PMID 41838228 come from Tables 2 and 3. Rounded odds ratios and intervals allow only approximate cross-checks. Individual event times, covariates and paired measurements were unavailable for independent reproduction of all statistical tests.
