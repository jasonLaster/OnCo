# L3 finding map

Bundle `s3-l3-p2` (L3, pools 688-693), built on Edition 43. "Fixed" means a guarded row change; "Proposal" means `proposals-l3.json`; "Blocked" gives the reason (T tooling: unnamed row cannot be replaced by id; S source does not settle it).

## P2

| Finding | Status | Where |
| --- | --- | --- |
| 25435541 brca-prevalence-fh-negative denominator | Fixed | population states the printed 10/530 and 15/740 include the 128 FH-positive participants (66 FH arm, 62 PS arm; 438 FH-negative in the FH arm, so 468 + 210 = 678, 15/678 = 2.2%); printed figures kept, conflict recorded, nothing recomputed in place |
| 15611793 row 0 (diagnostic accuracy, 24/616) | Proposal (T) | row has no id |
| 15611793 rows 2 and 4 percentages | Fixed | `sourceConflict` on surgical-complete-agreement (635/659 = 96.4%, printed 96.2%) and surgical-clear-disagreement (11/659 = 1.67%, printed 1.8%) |
| 12966422 orr | Fixed | `sourceConflict` (Table 2 divides by 66 despite n=65: 57/65 = 87.7%, 57/66 = 86%), claim and limit reworded |
| 12966422 correlation rows 12-13 sign | Proposal (T) | row 12 has no id |
| 24921915 rows 9-12 | Fixed | nAnalysed removed, analysisUnit specimens, population quotes the Table 2 footnote |
| 42056508 dfs, os | Fixed | population says all 24 died, selected on death and autopsy |

## P3 applied

25435541 carrier/psychological `analysis` labels; 41788987, 33743331 and 23035882 `analysis` labels removed (no primary endpoint designated); 24921915 myo10-mrna-elevated `analysis` removed; 36961981 rows 0-1 quotes now use the abstract's hyphen in "eosin-stained" (Europe PMC abstract SHA-256 `7e30c434...`). The 41792156 row 1 text matches the Europe PMC abstract exactly (SHA-256 `69f81145...`); no change.

## Not applied

See `proposals-l3.json`. Exclusions: all 11 zero-yield exclusions upheld; nothing reopened.
