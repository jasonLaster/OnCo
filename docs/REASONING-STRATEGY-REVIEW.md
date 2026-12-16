# Argument Graph Strategy Review (Five-Run Evidence)

> Historical record, 11 December 2026. Current reference: [The argument graph](REASONING.md).

This review evaluates the 12 structural strategies proposed for OnCo after running five independent slices spanning three cancers and five evidence shapes:

| Slice | Cancer & Evidence Shape | Papers added | Bound results | Claims | Defeaters | Inputs (scorecard before engine fixes) |
|---|---|---:|---:|---:|---:|---|
| `tnbc-residual` | Breast (TNBC): borrowed post-IO evidence, heavy indirectness | 47 | 120 | 30 | 6 | `tnbc-after-chemotherapy`: 3 traceable, 2 unsourced-value, 1 contested, 2 unsourced |
| `her2-residual` | Breast (HER2+): direct RCTs (KATHERINE, DB05, ExteNET) | 6 | 31 | 18 | 5 | `her2-residual-adjuvant-plan`: 19 traceable, 1 contested, 3 unsourced, 3 judgment |
| `nsclc-resected` | Lung (NSCLC): biomarker splits + multi-cut supersession | 8 | 78 | 39 | 11 | `lung-early-stage`: 5 contested, 4 traceable; `lung-adjuvant-planning`: 11 traceable, 5 unsourced, 1 contested, 1 unsourced-value |
| `hr-positive-cdk46` | Breast (HR+): conflicting trials of one drug class | 13 | 66 | 21 | 11 | `hr-positive-cdk46-model`: 16 traceable, 5 contested, 1 unsourced, 2 judgment |
| `colon-adjuvant` | Colorectal (stage II/III): non-breast vocabulary + pooled IPD | 10 | 110 | 39 | 10 | `colorectal-adjuvant-chemotherapy`: 9 contested, 1 traceable, 1 unsourced-value, 7 unsourced |
| **Combined** | **3 cancers, 5 shapes** | **84** | **405** | **147** | **43** | **103 inputs across 3 live decision tools and 3 planning models** |

## What the five runs proved

1. **Tracing decision cards against an argument graph caught real errors in all three existing decision tools.**
   - `tnbc-after-chemotherapy`: olaparib card prints whole-trial OlympiA rates on a residual-disease card; capecitabine card adds "at 5 years" not stated in CREATE-X.
   - `lung-early-stage`: `perioperative-treatment` states NICE recommends "a tablet instead" of chemotherapy for EGFR (true for ALK/ALINA, false for EGFR/ADAURA where 410/682 received chemotherapy first), attributes a TA1030 durvalumab quote to NG122, misquotes "chemoradiation" for "chemoradiotherapy", and omits NG122 1.4.2 for its 30-day cardiac threshold.
   - `colorectal-adjuvant-chemotherapy`: `stage2-no-recommendation` displays whole-trial SCOT 2018 figures (76.7% vs 77.1%) on a high-risk stage II card where IDEA's dedicated high-risk stage II analysis failed non-inferiority (80.7% vs 83.9%, HR 1.17); `colon-stage3-capox` quotes 2004 MOSAIC stage II+III and 2018 combined-regimen IDEA next to CAPOX and omits dMMR/ATOMIC (NEJM 2026); `off-label-note` reuses colon wording for rectal cancer.
2. **Existing corpus trial and paper records silently drifted behind newer papers already in the repo.**
   - `katherine` claimed DESTINY-Breast05 superseded KATHERINE "in the same population" (DB05 enrolled only high-risk `ypN+` or inoperable disease; fixed).
   - `monarche`, `natalee`, `idea-collaboration`, `mosaic`, `scot`, and `dynamic` trail behind later published OS/DFS cuts.
   - `paper-idea-duration-adjuvant-stage-iii-colon-nejm-2018` falsely denied pooled neurotoxicity data; `pallas-penelope-b` merges two distinct phase 3 trials and duplicates `penelope-b`; four key papers lacked `pmid`.
3. **Multi-slice execution exposed engine bugs invisible in a single pilot.**
   - **Cross-slice `inputStanding()` bare-number bug** (hit independently by NSCLC, HR+, and Colon): matching open result-targeted defeaters by raw float equality across the whole graph caused breast A-BRAVE's `3`-year landmark to contest lung and colon cards (`[3, 5]`, `[3]`), SCOT's `78.2` CI to contest MOSAIC (`78.2%`), and monarchE's `83.6%` to contest NATALEE (`83.6%`).
   - **Single-parent cohort trees (`containedIn?: id`) broke on pooled IPD analyses and partial overlaps:** Colon had 5 pooled overlaps (SCOT inside IDEA inside ACCENT/IDEA; MOSAIC inside three ACCENT analyses) and HER2 had MD Anderson overlap between Symmans and Yau.
   - **One-PMID-one-file collision:** HER2 and HR+ collided in `paper-results-tnbc-residual-2026-12.json` because foundational pan-subtype papers (Symmans 2017, Yau 2022) could only live in one batch file.
   - **Disputing null trials triggered false `imprecise` doubts:** PALLAS, PENELOPE-B, PEARLS, and ANVIL dispute a benefit precisely because their confidence intervals cross 1.
   - **`statementNumbers()` tokenisation quirks:** parsed `6` out of `"CDK4/6"` and `19` out of `"exon 19"`, while `allowedNumbers()` ignored numbers in `search.reading`.

## Revised prioritization of the 12 strategies

| Rank | Original # | Strategy | Status & Revised Verdict from 5 Runs |
|---:|---:|---|---|
| **1** | 1 | Addressable `PaperResult` with id, cohort, time origin | **Built; keep refining.** Allow multi-file PMID merging in `paper-results.ts` so pan-subtype papers don't collide across slices. |
| **2** | 6 | Supersession and shared cohorts (**moved up from #6**) | **Top feature vote across runs (avg rank 1.25).** Upgrade `Cohort` from single-parent tree to multi-parent DAG (`containedIn: id \| id[]`) + symmetric `overlapsWith: id[]`, compute true connected-component `independentCohorts`, and scope `inputStanding()` defeater propagation by cohort/trial/PMID provenance. |
| **3** | 3–5 | Claims, per-dimension applicability gaps, first-class defeaters | **Built; refine edge cases.** Suppress `imprecise` doubts on `disputes` lines (null trials). Note two remaining open design questions for a later round: narrower-result signalling and regulatory label quotes joining supersession chains. |
| **4** | 7 | Graph gates & impact analysis | **Built; expand impact.** Add affected `inputs` and corpus `trials` to `impactOfResult`, plus a `--stale` freshness report across slices and cards. |
| **5** | 8 | Sourced negative / null claims (**moved up from #8**) | **#2 feature vote across runs (avg rank 2.75).** Add structured `ongoingTrials` (NCT ids) to `SearchSchema`, include `search.reading` in `allowedNumbers()`, fix `statementNumbers()` on `CDK4/6` and `exon`/`cohort`, and separate disputing null results from imprecise positive claims. |
| **6** | 9 | Model-inputs query & scorecard | **Built; fixed by provenance-scoped `inputStanding()`.** The scorecard proved the clearest quantitative audit across all 5 runs. |
| **7** | 2 | Typed `Situation` vocabulary | **Built, needs future factoring.** Grew from 15 to 31 flat dimensions (11 of the original 15 were breast-only). Next schema iteration should group cancer-specific dimensions, add cancer-hierarchy containment (`colorectal` ⊃ `colon`), and support disjunctive populations (`ypN+ OR inoperable`; `high-risk stage II OR stage III`), as pioneered on `DecisionOption.appliesTo`. |
| **8** | 11 | Argument patterns (**moved up from #11**) | **#3 feature vote across runs (avg rank 3.25).** Now grounded in 5 slices: codify `adjuvant-drug-evidence`, `absence-translation-pair`, and `decision-card-coverage` slot audits (`patterns.ts`) plus `withLineDefaults()` to cut trial-level applicability boilerplate. |
| **9** | 10 | Decisions as data | **#4 feature vote (avg rank 4.0).** Build the pure data schema and evaluator (`decision.ts`) with disjunctive `appliesTo`, claim-backed arguments for/against, and sequencing constraints (`requiresPrior`, `conflictsWith`), validated by gates and demonstrated on TNBC and HER2 slices before touching rendered decision-tool pages (which require owner product approval). |
| **10** | 12 | VA-Spec / FHIR export | **Unanimous #6 (last) across all four new runs.** Keep last until the cohort, situation, and decision schemas settle. |
