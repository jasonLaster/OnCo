# Review of subgroup citations and applicability notes

Baseline commit `947c1a5df`. Counts below refer to the source graph. A citation candidate is a claim and a
result, so a single estimate can appear under several claims. The review used the recorded source excerpts,
study, arms, endpoint, analysis and subgroup definitions. Neither detector was changed.

## Subgroups

The 361 candidates span 171 claims and 161 subgroup results. The additions in
[null-strata-2026-12.ts](../src/data/reasoning/null-strata-2026-12.ts) name the supporting result and the
subgroup result for each of 102 claims. Of 51 candidates under claims cited by decisions, 47 were added
across 33 claims. A confidence interval crossing one leaves benefit uncertain. It cannot establish no
benefit or a treatment-by-subgroup interaction. A dispute shares participants with the headline analysis.

| Slice | Candidates | Added | Left |
| --- | ---: | ---: | ---: |
| all-treatment | 1 | 1 | 0 |
| breast-survivorship | 6 | 2 | 4 |
| cll-treatment | 6 | 5 | 1 |
| colon-adjuvant | 2 | 2 | 0 |
| dlbcl-treatment | 4 | 4 | 0 |
| gastric-gej-treatment | 1 | 1 | 0 |
| gynae-endometrial-cervical | 3 | 1 | 2 |
| her2-residual | 2 | 0 | 2 |
| hnscc-treatment | 7 | 3 | 4 |
| hr-positive-cdk46 | 23 | 13 | 10 |
| indolent-mantle-lymphoma | 5 | 4 | 1 |
| melanoma-io | 14 | 8 | 6 |
| metastatic-colorectal | 8 | 5 | 3 |
| metastatic-her2 | 9 | 7 | 2 |
| metastatic-hrpos | 26 | 16 | 10 |
| metastatic-nsclc | 59 | 15 | 44 |
| metastatic-prostate | 7 | 3 | 4 |
| metastatic-tnbc | 40 | 12 | 28 |
| nasopharyngeal-carcinoma | 13 | 4 | 9 |
| nsclc-resected | 2 | 2 | 0 |
| nsclc-stage3 | 27 | 27 | 0 |
| oesophageal-treatment | 21 | 21 | 0 |
| ovarian-maintenance | 1 | 1 | 0 |
| ovarian-recurrent | 1 | 1 | 0 |
| pancreatic-first | 4 | 2 | 2 |
| pleural-mesothelioma | 2 | 2 | 0 |
| prostate-localised | 40 | 11 | 29 |
| rcc-treatment | 5 | 5 | 0 |
| sclc-treatment | 2 | 2 | 0 |
| soft-tissue-sarcoma | 3 | 3 | 0 |
| thyroid-treatment | 6 | 2 | 4 |
| tnbc-residual | 10 | 6 | 4 |
| urothelial-treatment | 1 | 1 | 0 |
| **Total** | **361** | **192** | **169** |

The remaining candidates stay visible to the detector.

- **153 population mismatches.** A sibling group or a subgroup on a different axis does not supply
  an estimate within the positive group. For example, APHINITY node-negative results cannot qualify a
  node-positive claim. An age subgroup across a trial cannot describe that age group within a biomarker
  stratum without a joint estimate. A tissue assay and a blood assay may have different evaluable sets.
- **12 endpoint or analysis mismatches.** Three CNS progression estimates were paired with overall
  progression, five prostate cancer-specific disease-free survival estimates with disease-free survival,
  two all-breast-cancer estimates with narrower incidence endpoints, one ordinary progression estimate
  with a COVID-censored analysis and one with progression after the next line of treatment.
- **Four duplicate estimates.** The two KEYNOTE-355 records `kn355-asia-os-hr-cps10-2024` and
  `p88-adv-cps10-os-cox` report the same Asian CPS ≥10 survival estimate from the same publication.
  Each affected claim cites one copy.

The four remaining decision pairs are the KEYNOTE-355 duplicate on `mtnbc-keynote-355-asia-os`,
the APHINITY sibling on `her2-pertuzumab-node-positive-not-residual` and two EXAM subgroups
(M918T-negative and RAS-mutated) without an estimate within `thy-exam-os-m918t`.

## Applicability notes

The original 2,557 notes used 259 distinct texts. In 1,853 cases the exact text already appeared in the
claim, its overlap note or a recorded limitation. The most frequent pattern was a template repeating a
design limitation as a confounding note across safety (1,590), prognosis (202) and rate (31) claims.

| Key | Before | After |
| --- | ---: | ---: |
| confounded | 1823 | 15 |
| analysis | 296 | 0 |
| subgroup | 168 | 0 |
| imprecise | 140 | 0 |
| superseded | 65 | 0 |
| immature | 43 | 0 |
| post-randomization | 22 | 0 |
| **Total** | **2,557** | **15** |

The largest sources under `src/data/reasoning/` were the following pools, counted by result family.

| Source | Notes |
| --- | ---: |
| [ingestion-backfill-pool84-heme-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool84-heme-2026-12.ts) | 521 |
| [ingestion-backfill-pool83-gu-mel-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool83-gu-mel-2026-12.ts) | 365 |
| [ingestion-backfill-pool107-unread-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool107-unread-2026-12.ts) | 250 |
| [ingestion-backfill-pool75-gi-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool75-gi-2026-12.ts) | 233 |
| [ingestion-backfill-pool88-breast-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool88-breast-2026-12.ts) | 206 |
| [ingestion-backfill-pool91-heme-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool91-heme-2026-12.ts) | 161 |
| [ingestion-backfill-pool89-thoracic-gynae-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool89-thoracic-gynae-2026-12.ts) | 135 |
| [ingestion-backfill-pool74-heme-2026-12.ts](../src/data/reasoning/ingestion-backfill-pool74-heme-2026-12.ts) | 97 |

Keep design, exposure and follow-up caveats in the claim limitations. Scope notes to the specific estimate
that raises a doubt. For example, a hazard ratio may need an imprecision note even though a companion
median does not. A disputed interval can be explained in the overlap note. Prespecified subgroup
descriptions belong with the population, and earlier cuts need a supersession note only where a later
result replaces them.

The remaining 15 `p88-cnp-*` notes explicitly warn about confounding in single-arm biopsy associations.
These are prognostic claims, outside the reasoner's treatment-effect confounding check. The design warning
is required by the within-arm association test in [reasoner.test.ts](../src/lib/reasoning/reasoner.test.ts).
