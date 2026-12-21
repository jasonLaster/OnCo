# Finding map: fixed, partly fixed or blocked

Bundles: `p1`, `p2` (L1), `q1-l5-p1`, `q2-l5-p2` (L5), `r3-figures` (figure and supplement-image evidence read from the originals). "Row" below means the row IDs in `MANIFEST.md`. Blocked reasons use these codes: **T** production tooling change needed, **L** ledger cannot express it, **O** row owned by another pool, **S** source does not settle it.

## L1

| Pool | Finding | Status | Where / reason |
| --- | --- | --- | --- |
| 676 | 34653210 igg-trajectory secondary | Fixed | p2, protocol S2 read |
| 676 | 34687398 four rate links `single-arm` | Fixed | p2 |
| 676 | 34687398-dlt arms B and C | Partly | claim text only (p2). Structured zero rows blocked: checker rejects an unquoted 0 (T) |
| 676 | 34702260 LNs, complications, mortality, summary | Fixed | p2 |
| 676 | 34702260 total-cost P | Fixed | p2, S11 PDF read (P = .120) |
| 677 | 34717692 DLT summary (P1) | Fixed | p1 |
| 677 | mrd-doubling | Fixed | p2 |
| 677 | pfs-{tp53,mighv,uighv} risk sets | Fixed | r3, Figure 5B–C read |
| 677 | pfs-hr/pfs-median/os-hr follow-up links to 5- and 6-year records | Partly | claims labelled as historic cut (p2). `supersedes` on the later records needs their owners' rows (O) |
| 677 | exploratory unadjusted P, OS wording | Fixed | p2 (claim, entity) |
| 677 | 34928359 pp inference; late-auditory conflict | Fixed | p2 |
| 677 | 34962562 three P wording | Fixed | p2 |
| 678 | 35011579 tie2 | Fixed | p2 (Figure 5 caption is an image lead) |
| 678 | 35149535 eight rows | Fixed | p2. Review payload: proposal only (T) |
| 678 | 35194005 os-3y; six disputes | Fixed | p2 |
| 678 | 31221782 11 clocks; four safety rows | Fixed | p2 |
| 678 | 31221782 eight denominators | Fixed | r3, Table 2 page read; recorded as population text, not structured n |
| 679 | 31573078 VAS; 31492766 cetuximab (P1) | Fixed | p1 |
| 679 | skindex-composite | Fixed | p2, matches the pinned Europe PMC abstract |
| 679 | egfr-tki P | Fixed | r3, Supplementary Figure S2 read |
| 679 | no-concomitant | Fixed | p2 |
| 679 | 31537689 six clocks | Fixed | r3, Figures 2, 4, 5 read. Nordic clock stays unknown (S) |
| 679 | prevalence rows | Fixed | p2 |
| 680 | nine induction clocks | Fixed | r3, Figures 1 and 2 captions and axes read |
| 680 | three-arm rows scope | Partly | claim text scoped (r3). Bindings still name MPR versus Rd; splitting rows adds rows (T) |
| 680 | fit-only binding | Fixed | r3 (broader match removed) |
| 680 | 12 TAGS clocks | Fixed | p2, Supplement 1 pp. 63–64 read |
| 680 | nine disputes | Fixed | p2 |
| 680 | 31645648 two EFS clocks | Fixed | r3, Figure 6C read |
| 681 | hr-3 dispute; hr-4/rate-4; skin denominators | Fixed | p2 |

## L5

| Pool | Finding | Status | Where / reason |
| --- | --- | --- | --- |
| 701 | 40273234 reopen | Blocked | worksheet `reopen-worksheets.json`, Figure 1E read. Ledger cannot reopen (L) |
| 701 | t2-stil reader; caveat and summary; P3 claim | Fixed | q2 (appendix pp. 21, 22, 25 read) |
| 702 | neoadj-pcr; treatment-related-death; reassurance (P1) | Fixed | q1 |
| 702 | renal-impairment | Fixed | q2, matches the audit pin (`receipts/702-renal-abstract.json`) |
| 702 | five OS and six DFS origins | Fixed | q2 |
| 702 | pcr-sens, os-sens | Fixed | q2, PDF pp. 133, 134 read |
| 702 | dfs-hrd P | Fixed | q2, PDF p. 113 read |
| 702 | estimated events | Fixed | q2 |
| 702 | dfs-*/os-* interpretation | Partly | paper `whatItMeans` corrected. Row text of each subgroup unchanged because the rows already state only their own estimates |
| 702 | QoL count | Partly | abstract says five, body counts differently. The four named studies were not re-read (S) |
| 702 | early-cessation | Fixed | q2 |
| 703 | 35393580 reopen | Blocked | worksheet, Figure 6 read. Ledger cannot reopen (L) |
| 704 | three P1 | Fixed | q1 |
| 704 | 33268821 population flags | Fixed | q2. Figure 5b read: n = 71, warm 26, 20 hot |
| 704 | 33268821 @14 | Blocked (T) | proposal, Figure 6c read |
| 704 | 32130895 ra-prs group fields | Partly | population note. Structured group fields unchanged (S, no cut point to keep) |
| 704 | cd4/cd8 model and FDR | Fixed | q2 |
| 704 | tn Wilcoxon | Fixed | r3 |
| 704 | til-increase P3 | Fixed | q2 |
| 705 | tumour-23 (P1) | Fixed, qualified | q1 |
| 705 | luminal, hr direction | Fixed, unresolved | r3: figure labels read, direction left unresolved (S) |
| 705 | tumour-1…7 | Fixed | r3, Figure 1 and Table S4 read |
| 705 | tumour-1…25 endpointType | Fixed | q2 |
| 705 | 40860669 @6 | Blocked (T) | proposal, Table S6 read |
| 705 | cg02096552; screening; 16 locators | Fixed | q2. 16 leads match the original Word rows (`receipts/705-supplement-leads.json`) |
| 705 | 38992094 @11…@15 | Blocked (T) | proposal, Table 2 read |

Other uphold items in L1 and L5 needed no change.
