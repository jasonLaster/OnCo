# Wave 90 batch 22: separate abstract check for five abstract-sourced rows

21 December 2026 PT. Pools 858 to 862 landed 229 extracted results. The ledger `verification.byPmid` credits 224. All 289
full-text spans matched. The remaining five results quote the abstract, not the full text, and carry no primary check in
those logs. This note is the separate check for those five rows. It changes no result, no review and no ledger receipt.

## Status

| Pool | Result id | Source | Quote found in pinned abstract | Every figure printed in abstract |
| --- | --- | --- | --- | --- |
| 860 | `29678146-tfrd-all-median` | Abstract, Results | yes | yes |
| 860 | `29678146-tfrd-all-hr` | Abstract, Results | yes | yes |
| 861 | `29880603-orr-ibrutinib` | Abstract | yes | yes |
| 862 | `29958037-phq9-3m` | Abstract, Results | yes | yes |
| 862 | `29958037-phq9-6m` | Abstract, Results | yes | yes |

**The five rows stay unpromoted.** This check passing does not credit them in the ledger. Promotion waits for a recorded
receipt from the Coordinator or the pool owner. Nothing was promoted to live Convex.

## Pinned abstracts

Source: the MEDLINE abstract in the Europe PMC core record for each PMID, fetched 21 December 2026 PT. The hash is
SHA-256 of the abstract after this normalisation: remove inline tags (`sup`, `sub`, `i`, `b`, `em`, `strong`, `p`, `br`,
`h3`, `h4`), turn no-break and thin spaces into spaces, turn the right single quote into `'`, turn en dash and minus into
`-`, then collapse whitespace and trim.

| PMID | PMCID | Journal | SHA-256 of normalised abstract |
| --- | --- | --- | --- |
| 29678146 | PMC5910584 | BMC Cancer | `48d3378c4d8f26d83b7e557cf2543263f45de8b559a2fc50aa33563b249c52ae` |
| 29880603 | PMC6119145 | Haematologica | `12462392d110e2e64a5acbe081235586d4f534c49296c18fc2f2d8c19fb4683a` |
| 29958037 | PMC6085180 | Journal of Clinical Oncology | `f05087990f138360329c7884454fd000860a3bdeeee9e8399f71cb8e616b8d53` |

## What was checked

For each row, the normalised `source.text` must appear as a contiguous substring of the normalised abstract. Then every
number the row states must appear in the abstract as a whole token, not as part of a longer number.

- **29678146, median and hazard ratio.** The quote gives 11.4 months (95% CI 8.4 to 13.9) for adjuvant S-1, 11.3 months
  (95% CI 9.7 to 13.1) for surgery only, and HR 1.05 (95% CI 0.84 to 1.31). The abstract also prints 375 recurrences, 160
  and 215 by arm, which are the row's `nAnalysed` and group sizes. The row records this as a post-hoc subgroup formed after
  randomisation, as the abstract describes it.
- **29880603, ORR.** The abstract prints "Overall response rate was 92% (125/136)." 125/136 is 91.9%, which rounds to
  92%. The abstract names 136 patients on ibrutinib.
- **29958037, PHQ-9.** The abstract prints Δ = 1.09, P = .04, 95% CI 0.04 to 2.13 at 3 months and Δ = 1.29, P = .02, 95% CI
  0.24 to 2.35 at 6 months, with 151 on CALM, 154 on usual care and 305 randomised. "Less-severe depressive symptoms" in
  CALM matches the rows' `direction: "lower"` with a positive difference.

## Limits

- This is an abstract check only. It does not read the article body, tables or supplements, and it does not replace a
  full-text span match if the owner wants these rows credited that way.
- Matching quote text does not by itself prove which arm a figure belongs to. Arms were read from the sentence wording
  above, not from a table.
- The first attempt to match the ibrutinib ORR quote failed because a tag-stripping pattern removed the text between a `<`
  in "P<0.0001" and the next `>`. The pattern now removes only the listed inline tags, which the hashes above reflect.
