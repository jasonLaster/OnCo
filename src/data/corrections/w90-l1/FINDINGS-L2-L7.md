# L2 and L7 finding map

Bundles `s1-l2-p2` (L2, pools 682-687) and `s2-l7-p2` (L7, pools 712-714), built on Edition 43. "Fixed" means a guarded row change; "Proposal" means `proposals-l2-l7.json`; "Blocked" gives the reason (T tooling, L ledger, S source does not settle it, D design decision).

## L2 P2

| Finding | Status | Where |
| --- | --- | --- |
| 31388834 best-*-p (5 rows) and findings sentence | Fixed | endpoint says "Table 2 'p value' column", cut-off attribution and `analysis: primary` removed; the 20 mm text P values were already separate rows |
| 30914433 tcga-hr-loh-cytolytic | Fixed | restricted to the two groups the P value is printed for; sidedness removed |
| 36859416 cdk2-pfs, low-pfs, low-os, msk-pfs, msk-year-pfs | Fixed | per-unit coding, scale not stated; high/low group fields removed |
| 36859416 combined-os P | Fixed | legend P = 0.004 carried (with n = 152), text P < 0.001 kept as `sourceConflict` |
| 36859416 omitted 158-biopsy null stratum | Partly | paper caveat added; the new result row is a proposal (adds a row) |
| 37173324 pics-renal n | Fixed | 68 retained, Fig 5A n = 70 as `sourceConflict` |
| 37173324 responder definition | Fixed | group labels, paper tldr and summary say CR, PR or SD against PD |

## L7 P2

| Finding | Status | Where |
| --- | --- | --- |
| 32493233 reopen | Blocked (L) | ledger cannot reopen a merged exclusion; see LEDGER.md |
| 40971094-sysmh | Fixed | population says the cohort is undefined; paper summary reworded |
| 40897689 entity cancers | Fixed | tags cleared, note added (pan-cancer) |
| 40624052 discovery validation label | Fixed | `apparent`; claim limit gains the data-driven cut-off |
| 39592577 SA8 validation and n | Fixed | `validation` removed, n removed from DRFS and OS rows, claims and limits reworded; iBCFS keeps 1,101 |
| 41142474 nAnalysed 218 | Fixed | removed from adjusted rows; "at most 213 / 208" in the population |
| 41142474 proximity direction | Fixed, unresolved | `sourceConflict` with the Figure 4 legend; table values kept |
| 41142474 dichotomised wording | Fixed | per-unit wording, unit not stated; claims reworded |
| 41142474 slice applicability | Partly | receptor mix added to every claim limit. A structured applicability note would be a stale note (no live gap on a claim that already lists all three receptor groups), so unbinding or re-slicing is a design decision (D) |

## P3 not applied

Listed in `proposals-l2-l7.json` with reasons: unnamed model rows (40971094 @10 and @11, 40897689 @2-@8, 40624052 @0 and @2, 41142474 @13-@22) cannot be replaced by id (T); 30914433 GSVA multiplicity label (source does not settle it); 41142474 cd8-density interval 1.23 against 1.27 (already disclosed on the row and claim; left as a judgement); receipt, provenance and exclusion-consistency notes (no data change).
