# Approved-products recheck, 2026-12-22

92 `approved-products` drug records were past the 90-day freshness limit (limit 25 critical). Result: 80 unchanged, 9 corrected (savolitinib and everolimus at audit), 3 unverifiable (left stale). Receipts per record, with URL and what the source says, are in [the JSON file](approved-products-recheck-2026-12-22.json). The content change is `src/data/pool-bundles/approved-products-recheck-2026-12-22.bundle.json`; it is not published.

## Corrections

- `aumolertinib`: EU: approved again 21 December 2026 (record said not authorised). Added three China approvals (2025 to 2026) and UK approval.
- `talquetamab`: US: combination approval and conversion to regular approval on 10 December 2026 (record said accelerated, monotherapy only).
- `inaticabtagene-autoleucel`: Added paediatric B-ALL approval of 25 November 2026 (record said adults).
- `trastuzumab-rezetecan`: Added China approvals for HER2-positive breast (March 2026) and colorectal cancer (August 2026).
- `dalpiciclib`: Added China adjuvant early breast cancer approval (June 2026).
- `obinutuzumab`: US label of December 2026 adds systemic lupus erythematosus.
- `adebrelimab`: First approval month: the company's own filings give March 2023 and February 2023; summary now states both.

## Left stale

- `cetuximab-sarotalocan`: No primary Japanese source could be reached.
- `varnimcabtagene-autoleucel`: Company site shows nothing about the approval.
- `hpv-quadrivalent-vaccine`: EMA medicines report of 2026-12-22: Gardasil, status Authorised, latest EC decision 20/10/2025.

## Limits of the check

- The check covered current approval status, indications and the dates behind recent changes. Older approval years and some entries outside the US, EU and China (for example Japan 2019 quizartinib, Japan 2024 zolbetuximab, Japan 1999 tegafur, UK 2022 Locametz) were not re-read.
- EMA status comes from the EMA medicines report, not from each product information PDF.
- FDA oncology announcement pages, NMPA and several company investor pages refused requests; DailyMed, openFDA, FDA letters and company exchange filings were used instead.
- Records not corrected but incomplete: sugemalimab lists two of five China indications.
