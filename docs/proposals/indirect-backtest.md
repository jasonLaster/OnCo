# Indirect comparison back-test

Written by `scripts/reasoning/indirect-backtest.ts --write`. Do not edit by hand. It is the evidence for Phase 2 of
`docs/proposals/10x-composition-algebra.md`: the arithmetic of an anchored indirect comparison, run against what
the graph already holds. Nothing here is on a page and nothing here ranks one treatment over another.

## 1. Can a standard error be rebuilt from a printed interval?

The graph cites 6,461 hazard ratios with a two-sided confidence interval. A standard error on the log scale is
rebuilt from 6,173 of them and refused for 288.

| Refused because | Intervals |
| --- | --- |
| The interval states no confidence level (`ci-level-missing`). 95% is never assumed | 22 |
| The estimate is not the geometric centre of its bounds at the printed precision (`ci-log-asymmetry`) | 252 |
| The three numbers are not an estimate inside a positive interval (`invalid-log-estimate`) | 14 |

171 intervals are printed at a level other than 95%, from 60% to 99.929%: 71 below it and 100 above.
The commonest are 90% (57), 97.5% (19), 80% (8), 99% (8). Each is converted at its own level. Read as 95%, a 99.9%
interval gives a standard error 1.68 times too large.

The log-symmetry refusals rise with the precision of the print, which is what a real effect looks like: the finer
the print, the less rounding can hide an interval that was not built as estimate times or divided by one factor.

| Decimal places stored | Intervals | Refused as not log-symmetric |
| --- | --- | --- |
| 0 | 1 | 0 |
| 1 | 141 | 7 |
| 2 | 5654 | 183 |
| 3 | 637 | 59 |
| 4 | 22 | 1 |
| 5 | 2 | 0 |
| 6 | 1 | 1 |
| 7 | 1 | 0 |
| 11 | 1 | 0 |
| 12 | 1 | 1 |

More than four stored decimal places is a number that was computed and not transcribed, and belongs in an extraction review.

## 2. Triangles: a direct contrast beside the indirect one

A triangle is three cited randomised hazard ratios on one endpoint in one cancer: A against B, A
against C and B against C, each with both arms named. The indirect estimate of A against B is the second divided by
the third. The graph holds 8 by this mechanical match, 8 with a standard error for both legs.

- **Within one trial** (4). The legs share the control arm, so the formula's standard error is too wide. The point
  estimate should agree with the direct one, which tests the algebra and the orientation of each ratio.
- **Within one trial, restricted analysis set** (2). Shown separately from whole-population checks.
- **Across trials** (2). The direct contrast comes from a different trial than the legs. This is the test of
  whether trials can be compared through a shared control at all.

### Within one trial

| Direct contrast | Direct | Indirect (95% interval) | Direct inside? | Standard error, indirect over direct | Anchor checked |
| --- | --- | --- | --- | --- | --- |
| `bcc-dutch-imi-fu` (imiquimod against fluorouracil, through methyl-aminolevulinate; legs `bcc-dutch-imi-pdt`, `bcc-dutch-fu-pdt`) | 0.65 | 0.65 (0.38 to 1.11) | yes | 1.27 | no |
| `checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015` (ipilimumab + nivolumab against nivolumab, through ipilimumab; legs `checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015`, `checkmate-067-pfs-hr-nivo-vs-ipi-2015`) | 0.74 | 0.74 (0.54 to 1.00) | yes | 1.36 | by hand |
| `p91-et-os-combo` (acalabrutinib + obinutuzumab against acalabrutinib, through chlorambucil + obinutuzumab; legs `p91-et-os-ao`, `p91-et-os-mono`) | 0.69 | 0.70 (0.37 to 1.31) | yes | 1.37 | no |
| `p91-et-pfs-combo` (acalabrutinib + obinutuzumab against acalabrutinib, through chlorambucil + obinutuzumab; legs `p91-et-pfs-ao`, `p91-et-pfs-mono`) | 0.58 | 0.58 (0.35 to 0.97) | yes | 1.19 | no |

The direct estimate lies inside the indirect interval in 4 of 4, and the two point estimates differ by at most
0.01. The ratio of standard errors runs from 1.19 to 1.37 (median 1.27): treating two legs that
share a control arm as independent overstates the uncertainty by that factor. This is why the proposal refuses
a shared control (`shared-control-double-count`) and cites the within-trial contrast.

### Within one trial, restricted analysis set

At least one contrast specifies an analysis set other than intention to treat. The legs share a control arm.

| Direct contrast | Direct | Indirect (95% interval) | Direct inside? | Standard error, indirect over direct | Anchor checked |
| --- | --- | --- | --- | --- | --- |
| `41819560-maintenance-overall-os` (camrelizumab + capox + rivoceranib against camrelizumab + capox, through capox; legs `41819560-apa-overall-os`, `41819560-cam-overall-os`) | 1.02 | 1.00 (0.76 to 1.31) | yes | 1.22 | no |
| `41819560-maintenance-overall-pfs` (camrelizumab + capox + rivoceranib against camrelizumab + capox, through capox; legs `41819560-apa-overall-pfs`, `41819560-cam-overall-pfs`) | 0.92 | 0.85 (0.62 to 1.16) | yes | 1.36 | no |

### Across trials

| Direct contrast | Direct | Indirect (95% interval) | Direct inside? | Standard error, indirect over direct | Anchor checked |
| --- | --- | --- | --- | --- | --- |
| `36162037-os-hr-all` (ipilimumab + nivolumab against nivolumab, through ipilimumab; legs `checkmate-067-os-hr-nivo-ipi-vs-ipi-10y`, `checkmate-238-os-hr-9y`) | 1.09 | 0.60 (0.44 to 0.83) | **no** | not rebuilt | no |
| `ftp02-s1400i-os-hr` (ipilimumab + nivolumab against nivolumab, through strategy:platinum-doublet-chemotherapy; legs `39778121-os`, `p132-cm-os`) | 0.87 | 0.72 (0.43 to 1.20) | yes | 1.79 | no |

The direct estimate lies inside the indirect interval in 1 of 2. None of these anchors has been checked by hand: same
drug names on one endpoint in one cancer is not the same line of therapy, dose or population. A miss here is a
finding about the trials or about the match, and each needs reading before it counts for or against the method.

## 3. The comparisons the proposal names

Computed from the two results named, with each standard error at its own stated level. The anchor of each was named
by hand in the proposal and is not checked here. None of these is a conversion: each caveat is a reason it may be
refused or capped in Phase 2.

| Comparison (anchor) | Legs | Indirect hazard ratio (95% interval) | From the bounds as printed | Reads as | What stands in the way |
| --- | --- | --- | --- | --- | --- |
| Nivolumab plus relatlimab against nivolumab plus ipilimumab, overall survival (nivolumab) | `relativity-047-os-hr-5y`, `checkmate-067-os-hr-nivo-ipi-vs-nivo-10y` | 0.92 (0.68 to 1.24) | 0.688 to 1.224 | not distinguished | Five years of follow-up against ten. Both overall-survival analyses are descriptive. |
| Nivolumab plus cabozantinib against nivolumab plus ipilimumab, overall survival, IMDC intermediate or poor risk (sunitinib) | `cm9er-os-hr-ip-2024`, `cm214-os-hr-ip-2026` | 0.94 (0.70 to 1.27) | 0.705 to 1.260 | not distinguished | 44 months of follow-up against 9.3 years. CheckMate 214 excluded brain metastases. IMDC risk score was a stratification factor in both trials; in CheckMate 9ER the combined group is a prespecified subgroup analysed with an unstratified Cox model. |
| Lenvatinib plus pembrolizumab against nivolumab plus ipilimumab, overall survival, IMDC intermediate or poor risk (sunitinib) | `clear-os-hr-ip-2024`, `cm214-os-hr-ip-2026` | 1.07 (0.78 to 1.47) | 0.791 to 1.455 | not distinguished | IMDC risk was a subgroup in CLEAR and not a stratification factor. Crossover differed between the trials. |
| Abemaciclib against ribociclib, invasive disease-free survival, node-positive (endocrine therapy alone) | `monarche-idfs-hr-itt-2026`, `p46-nat-nodes` | 1.00 (0.82 to 1.21) | 0.823 to 1.205 | not distinguished | Neither result names its comparator in the graph. The endocrine backbones differ. NATALEE's node-positive result is a subgroup. |
| Dabrafenib plus trametinib against pembrolizumab, recurrence-free survival (placebo) | `combi-ad-rfs-hr-final`, `keynote-054-rfs-hr-7y-2024` | 0.83 (0.63 to 1.08) | 0.641 to 1.064 | not distinguished | COMBI-AD enrolled BRAF V600-mutant disease only; KEYNOTE-054 enrolled any, so this whole-trial leg mixes BRAF types. The next row uses the matching subgroup. |
| Dabrafenib plus trametinib against pembrolizumab, recurrence-free survival, BRAF V600E/K-mutant leg for KEYNOTE-054 (placebo) | `combi-ad-rfs-hr-final`, `32946353-braf-mutant-hr` | 1.02 (0.72 to 1.44) | 0.733 to 1.418 | not distinguished | KEYNOTE-054's leg is a subgroup at three years of follow-up, printed with a 99% interval, against COMBI-AD's final analysis. BRAF status was not a stratification factor in KEYNOTE-054 and its report does not say the subgroup analysis was prespecified. |

"Not distinguished" means the interval contains 1. It does not mean the two treatments are equivalent.
