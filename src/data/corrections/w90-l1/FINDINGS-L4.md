# L4 finding map

Bundle `s4-l4-p2` (L4, pools 694-699), built on Edition 43 (21 rows/changes). "Proposal" means `proposals-l4.json`; T = unnamed row, cannot be replaced by id; S = source does not settle it.

## P2

| Finding | Status | Where |
| --- | --- | --- |
| 41491099 `@3` PD-L1 AUROC and `@4` TMB AUROC, n 148 | Proposal (T) | unnamed model-discrimination rows; Supplementary Table 4 gives PD-L1 unknown in 21 of 148, so n at most 127 |
| 41491099-stanford-io-pfs-mv-hr nAnalysed 148 | Proposal (S) | complete-case n is not printed (PD-L1 21 unknown, CNS metastases 12, smoking 1); whether the authors imputed is not stated. Left unchanged and proposed |
| 40570257-atm-rt-progression-hr n 343 | Fixed | nAnalysed removed; population says 168 patients and 343 lesions across all genotypes and that the contrast n is not printed |
| 40055382 cd4-total-pcr-adj and cd8-intratumoral-pcr-adj | Fixed | `analysis` primary -> exploratory (PFS was the trial's primary endpoint). Null PFS row: Proposal (the PFS result is in Supplementary Figure 1 only, not matchable as a quote) |
| 36709639 -cr, -progression, -death | Fixed | assessment states the comparison is crude, local treatment began a median 4.4 months after systemic treatment (range 0 to 47.1) and 13 patients had it first, so time bias applies |

## P3 applied

40570257 paper tldr "associated"; 25754329-high population states 4 of 12 biopsied patients (Extended Data Table 4); 25754329-dlt-claim-no-control limit notes the grade 3 toxicities in Extended Data Table 2 (no grade 4); 36709639 os-0-adj and pfs-0-adj covariates from Table 3; `analysis` primary removed from six 34385340 rows and set secondary on four unadjusted 40952741 odds ratios.

## Not applied

See `proposals-l4.json`: unnamed 41491099 rows, the 36709639 erratum rows, abstract-sourced re-sourcing, the 38280882 wording, 40952741 age-60 conflict, 40570257 group n.
Erratum PMC10300574 (PMID 37172498) for 36709639: Europe PMC fullTextXML returns HTTP 500 and the S3 bucket has no entry; the corrected Table 3 values for `-os-10`, `-os-11`, `-pfs-10`, `-pfs-11` are not invented and remain as landed. All 16 exclusions are upheld. The pool 698 receipt digest mismatch is documentation only.
