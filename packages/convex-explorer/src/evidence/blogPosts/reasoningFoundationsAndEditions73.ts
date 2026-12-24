export const REASONING_FOUNDATIONS_EDITIONS_73_BODY = `In [Part 1](/blog/claude-conjecture-lean-refutation-audit), we borrowed the refutation structure of \`claude-conjecture-01\` to add a deterministic contradiction audit to OnCo's reasoning kernel. In [Part 2](/blog/schema-v3-backfill-and-lean-certificates), we unified the corpus under Schema v3, ran the first paper backfills and scripted trial specs, and shipped advisory Lean 4 argument certificates across all 77 decision models.

Over the next two days (from Edition 59 to Edition 73), we pushed that architecture from isolated prototypes into live clinical reasoning and full-text ingestion, while enforcing a hard **2% serious-error (P1) stop rule** on every extracted class. When a class passed independent blind audit at or below 2% serious errors, it earned \`checked\` status and could enter live eligibility, tolerability, or Lean verification. When a class missed 2%, it stayed \`quoted\` (display-only, with audited errors removed) and never drove a verdict.

Here is what changed since Part 2, what passed, and what missed the bar:

1. **Schema v3 backfill closed:** all 7,287 trials read and audited (7,113 specs live), a rendering audit caught 144 contradictory section chips, and refutation search waves stopped after failing the 2% bar (8.3% serious errors).
2. **Reasoning foundations live:** answerable \`checked\` trial entry rules jumped from 460 to 3,935 of 4,355, checked exclusions now appear on Explorer option cards, five in-situ/precursor diagnoses explicitly exclude invasive and metastatic options, and orthogonal safety profiles cut \`unmeasured\` tolerability branches from 858 to 533.
3. **Translation claims core finish line met:** 1,144 translation claims across all 72 slices with zero unbridged absences, zero open enrolment-envelope hotspots, and zero open competing option pairs through the Edition 73 census.
4. **Editions 60 to 73:** full-text ingestion grew the corpus from 93,804 to 121,099 paper results, deterministic trial-link audits repaired wrong and missed registry links across both new and older papers, and image-only \`<graphic>\` tables reached 0.00% serious errors on fresh tables.
5. **What missed the 2% bar:** overnight full-text result batches (4.33%, 2.21%, and 5.10% serious errors, published as \`quoted\`), option-limit source attribution (3.50% to 18.18% across all three classes, 0 promoted to \`checked\`), free-text trial entry rules (3.56% and 2.61%), and refutation search rows (8.3%).
6. **Schema v4 and Lean 4 checks:** Edition 59 advisory argument certificates (R1 to R11) completed their planned exploration, and a standalone Lean 4.37.1 patient-eligibility checker graduated from Part 2's 16,896-case scratch probe to over one million zero-mismatch differential checks against TypeScript.

---

## 1. The Trust Boundary: \`checked\` vs. \`quoted\`

Every new pipeline in this cycle followed one operational rule: **a model extraction is not trusted just because its quote appears verbatim in the source.**

We separate four trust states across paper results, trial rules, safety profiles, and sidecar fields:

- **\`checked\`:** every value is backed by a verbatim source quote (with SHA-256 hash) and its class passed an independent blind audit (Claude Sonnet 5.6 at medium effort) at or below **2.0% serious errors (P1)**. Only \`checked\` records can drive live eligibility, doubt scoping, tolerability verdicts, or Lean checks.
- **\`quoted\`:** the verbatim quote exists in the source, and any audited P1 rows have been removed, but the class missed the 2% bar (or a stored quote omitted a material clause). \`quoted\` records may be shown on the Explorer with explicit labels for transparency and feedback, and **never feed grades, verdicts, eligibility, or Lean certificates**.
- **\`inferred\`:** derived without a verbatim source statement (kept hidden or display-only, never applied to live reasoning).
- **\`rejected\`:** flagged as a serious error by audit and excluded from live outputs.

Keeping that boundary strict is why several large runs below shipped as \`quoted\` rather than \`checked\`.

---

## 2. Schema v3 Backfill: Closed Across All 7,287 Trials, With Three Held Classes

In Part 2, scripted trial protocol specs had paused partway through Wave 3 (1,130 of 7,287 trials read) and none were served to readers. Since then, we completed Waves 3, 4, and 5 across all **7,287 ordered trials** and closed the Schema v3 backfill workstream.

| Wave | Trials inspected | Releasable specs | Code-copied P1 | Registry model P1 | Paper-quoted model P1 | Status |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| Wave 1 | 250 | 232 | 24/3,429 (0.70%) | 52/1,491 (3.49%, combined model pre-gate) | Held | Live (registry + code) |
| Wave 2 | 500 | 464 | 70/6,775 (1.03%) | 68/2,644 (2.57%, combined model pre-gate) | Held | Live (registry + code) |
| Wave 3 | 1,000 | 966 | 83/13,631 (0.61%) | 53/4,588 (1.16%) | 20/696 (2.87%) | Live (paper-quoted held) |
| Wave 4 | 2,000 | 1,964 | 204/28,289 (0.72%) | 128/10,027 (1.28%) | None (no linked papers) | Live |
| Wave 5 | 3,537 | 3,487 | 375/50,731 (0.74%) | 205/17,797 (1.15%) | None (no linked papers) | Live |
| **Total** | **7,287** | **7,113** | **102,029 values** | **30,496 values** | **1,272 held** | **135 no source, 39 unlandable** |

All **7,113 releasable trial specs** are now live on Convex and browsable in the Explorer alongside 100 static paper-backfill shards (1,492 papers, 25,294 quoted entries, and 44,058 display-only inferred entries, served with zero extra Convex browse reads). Since Part 2, the committed sidecar directory in [\`src/data/v3-backfill\`](https://github.com/jasonLaster/OnCo/tree/main/src/data/v3-backfill) has also grown from 1,718 to **2,020 files** after adding 23 checked sidecars from the 25-paper pilot, 194 checked sidecars from Scale ingestion, and 85 checked sidecars from Overnight Batches 8 and 9. Ninety-two \`quoted\` sidecar files (45 from Scale Batch 4 and 47 from Overnight Batch 7) remain held outside that directory until the sidecar loader enforces a trust guard.

### What audits caught after extraction

Even when extracted fields pass audit, the renderer can still invert their meaning. A 150-item seeded rendering audit (\`render-audit-3\`) across Waves 2 to 5 initially **failed** at 4/150 serious errors (3/30 in the biomarker stratum). Two of those four errors came from [\`V3Facets.tsx\`](https://github.com/jasonLaster/OnCo/blob/main/packages/convex-explorer/src/evidence/V3Facets.tsx) printing a contradictory \`[exclusion]\` section chip beside \`required positive\` biomarker gates. Fixing the chip logic removed **144 contradictory chips** across the corpus (57 biomarker gates and 87 therapy rules) and brought the audit to **2/150 (1.33% P1, pass)**.

### What stayed held as display-only preview

Two classes from the Schema v3 backfill track failed the 2% bar and were stopped rather than promoted:

- **Paper-quoted trial-spec values (2.87% P1 in Wave 3):** corpus-wide re-gating stopped once Reasoning Foundations introduced a cleaner trial-entry rule format. The surviving **1,125 values across 625 trials** (with 30 audit-rejected P1s removed) are shown in the Explorer strictly as a labelled \`quoted\` research preview.
- **Refutation search queue (8.3% P1 in Audit 3):** after running the 437-claim queue and repairing non-inferiority negations and own-trial pooling, a third independent 60-row audit still found **5/60 serious errors (8.3%)** against a bar allowing at most 1 in 60: three studies that did not actually test the claim's comparison, one factual error on the chemotherapy regimen, and one borderline row citing an interim overall-survival analysis superseded by mature data. Search waves were closed; the **738 surviving rows across 262 claims** (all audited P1s removed) appear on the Claims inspector only as a labelled research preview.

---

## 3. Reasoning Foundations: Answerable Rules, Checked Exclusions, and Safety Profiles

The largest clinical reasoning shift since Part 2 came from the Reasoning Foundations workstream: moving from free-text caveats to one shared, typed criterion format ([src/lib/reasoning/criterion.ts](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/criterion.ts)) that both TypeScript and Lean evaluate with three-valued semantics (\`met\`, \`not-met\`, \`unknown\`).

### 3.1 Answerable trial entry rules (460 to 3,935 of 4,355)

We extracted whole entry rules across **446 decision-linked trials** (444 of 456 in-scope trials plus 2 extra; 12 in-scope trials had no registry record), yielding **8,922 rules**: **4,355 \`checked\`**, **4,454 \`quoted\`**, and **113 \`rejected\`**.

| Scope | Total rules | \`checked\` | \`quoted\` | \`rejected\` | Classes passing 2% bar | Class held at \`quoted\` |
| :--- | ---: | ---: | ---: | ---: | :--- | :--- |
| Ring 1 (92 chart-linked trials) | 2,006 | 1,284 | 702 | 20 | 6 of 7 (0.00% serious after repair) | \`text\`: 20/562 (3.56%) |
| Ring 2 (354 registry trials) | 6,916 | 3,071 | 3,752 | 93 | 6 of 7 (0.00% serious after repair) | \`text\`: 93/3,568 (2.61%) |
| **Combined (446 trials)** | **8,922** | **4,355** | **4,454** | **113** | **compound, finding, number, treatment, dimension, window** | **\`text\` (remains display-only)** |

Having 4,355 \`checked\` rules on disk did not automatically make them answerable: initially only **460 of 4,355** could fire against a patient situation, because numeric measurements, time windows, prior treatments, and clinical findings were not plumbed into evaluation and equivalent names did not match across trials.

We solved this in two code steps ([src/lib/reasoning/canonical-vocab.ts](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/canonical-vocab.ts), [src/lib/reasoning/trial-eligibility.ts](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/trial-eligibility.ts)) while leaving every trial's original source words untouched:

1. **Plumbing numbers, windows, and treatments:** lifted live-answerable \`checked\` rules from **460 to 2,026 of 4,355** (328 to 411 trials).
2. **Audited canonical vocabulary:** deterministic unit normalisation cut distinct number keys from 624 to 385 (-38.3%) without conflating distinct scales (such as \`mg/dL\` vs. \`xULN\`). A blind audit of 581 proposed true-synonym aliases passed both classes (\`finding\` 4/372 = 1.08% serious; \`treatment\` 3/209 = 1.44% serious); all 7 flagged aliases were unmapped, leaving **368 finding aliases** and **206 treatment aliases** active. That lifted answerable \`checked\` rules to **3,935 of 4,355** across **422 trials**.

Tested across **21 evaluable development charts** (of 22 audited charts; 1 excluded because no note confirmed invasive or in-situ cancer), rules answered rose from **29 to 53 of 3,554**, and failed-rule caveats rose from **7 to 13** (13 of 13 backed by \`checked\` rules and verbatim quotes). Crucially, under our caveat rule, **a failed trial entry criterion surfaces as a provenance-backed caveat and never removes the option**: across 662 checked chart-option evaluations, **0 options were removed** and **0 verdicts flipped**.

### 3.2 Checked exclusions on Explorer cards and five in-situ diagnoses

Two reader-facing exclusion upgrades landed directly from this work:

- **Explorer option cards ("Would this trial have included you?"):** [\`DecisionReport.tsx\`](https://github.com/jasonLaster/OnCo/blob/main/packages/convex-explorer/src/evidence/DecisionReport.tsx) now surfaces \`checked\` deciding exclusions from the supporting trials directly on decision option cards, with their verbatim registry quotes and provenance.
- **In-situ and precursor subtype exclusions:** [\`excludesSubtype\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/eligibility.ts) (shared across server, browser, and Lean export) now blocks invasive and metastatic parent-cancer branches for five non-invasive or precursor diagnoses while keeping appropriate local management branches open:

| Diagnosis | Parent cancer | Open branches before | Open branches after | Invasive/metastatic open after |
| :--- | :--- | ---: | ---: | ---: |
| Ductal carcinoma in situ (DCIS) | Breast cancer | 109 | 4 | 0 |
| Lobular carcinoma in situ (LCIS) | Breast cancer | 109 | 0 | 0 |
| Lung adenocarcinoma in situ / minimally invasive | NSCLC | 39 | 4 | 0 |
| Pancreatic IPMN cystic precursors | Pancreatic | 18 | 0 | 0 |
| Gallbladder carcinoma in situ and dysplasia | Gallbladder | 11 | 6 | 0 |

### 3.3 Orthogonal safety profiles (tolerability separated from clinical benefit)

Previously, an option backed by strong survival evidence could be marked \`contested\` solely because it also carried an adverse-event claim on \`argumentsAgainst\`. Readers could not tell whether experts disagreed about whether the treatment worked or were flagging side-effect burden.

We separated **tolerability** from **clinical benefit** in [\`reasoner.ts\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/reasoner.ts) and Explorer cards, driven exclusively by \`checked\` safety profiles (four severity categories and four \`pricedInBenefit\` classes, plus verbatim discontinuation and dose-reduction rates and typed \`elevatedRiskWhen\` rules):

- **Phase 1 (Edition 65, 119 safety claims on safety-only contested branches):** initial blind audit found **8/119 serious errors (6.72%)**. One targeted repair round and blind re-audit brought serious errors to **0/119 (0.00%)** across all four category classes and all four \`pricedInBenefit\` classes (**118 \`checked\`**, **1 held at \`quoted\`** because its stored quote omitted a fatal-toxicity sentence). Separating those 118 \`checked\` safety claims moved benefit verdicts across the 1,010 branches from **182 supported / 369 uncertain / 459 contested** to **197 supported / 465 uncertain / 348 contested**, while displaying tolerability side by side (including \`severe-organ-risk\` badges on newly benefit-supported options such as trastuzumab deruxtecan).
- **Phase 2 (Edition 70, remaining 305 unprofiled safety claims):** initial blind audit found **9/305 serious errors (2.95%)**; one repair round and blind re-audit took all classes to **0/305 (0.00%)** (**301 \`checked\`**, **4 held at \`quoted\`** for material quote gaps). Promoting those 301 profiles cut \`unmeasured\` tolerability branches from **858 to 533** (-325; and among \`supported\` branches from 179 to 79), with **0 benefit verdict flips** and **0 ranking or dominance changes**.

### 3.4 Typed open doubts (\`appliesWhen\`) and what missed the bar in option limits

Two additional Foundations audits completed the picture:

- **645 open doubts typed (passed):** auditing all 645 open claim-targeted doubts across 7 axes found **2/645 serious errors (0.31%)** before repair and **0/645 (0.00%)** after one repair round (7/7 classes passed). Thirty-one population doubts received \`checked\` \`appliesWhen\` rules: a doubt stops blocking only when checked patient facts positively contradict its scope, while \`unknown\` continues to block.
- **974 option limits source-attributed (failed 2% bar, 0 promoted):** auditing 2,510 witness records covering all 974 distinct option limits found serious errors above 2% in every audited class: **\`stated\` 46/1,315 (3.50%)**, **\`narrower\` 16/307 (5.21%)**, and **\`wider\` 8/44 (18.18%)**. Under the stop rule, **0** records were promoted to \`checked\` (1,607 stay \`quoted\`, 833 \`inferred\`, 70 \`rejected\`).

---

## 4. Translation Claims: Core Finish Line Met Through Edition 73

In Part 1, translation waves were still working through enrolment-envelope hotspots (326 down to 160 open) and competing option pairs (657 down to 440 open). That workstream reached its core finish line at Edition 59 and stayed clean through the Edition 73 census:

- **1,144 translation claims** live across all **72 slices** (1,142 typed).
- **0 unbridged absences**, **0 open enrolment-envelope hotspots** (581 envelope claims, 165 triaged as non-exclusion stage flags, 15 written skips), and **0 open competing option pairs** (375 closed by claim, 254 written skips with reasons).
- **Quality audit:** all 581 envelope quotes were checked (0 no-match, 0 wrong axis; 20 wording refinements published in Edition 45, plus verified protocol/control corrections for TROPiCS-02 and ARIEL4).

Two optional backlogs sat outside that core finish line: 371 anchored indirect comparison pairs (optional waves on the compatible subset are now underway, not yet shipped) and 511 randomised hazard ratios with an empty comparator (a schema/ingestion normalisation task rather than translation authoring).

---

## 5. Editions 60 to 73: Full-Text Ingestion, Trial-Link Audits, and Image Tables

Between Edition 59 (at Part 2) and Edition 73, the pinned corpus in [\`convex-edition.lock.json\`](https://github.com/jasonLaster/OnCo/blob/main/convex-edition.lock.json) grew from **248,450 rows** (93,804 paper results, 28,197 entities) to **276,415 rows** (**121,099 paper results**, **28,858 entities**, 39,167 claims, 38,501 defeaters, 77 decision models, and 74 slices).

| Editions | What shipped live | Key verification result |
| :--- | :--- | :--- |
| **60 to 64** | MPN platelet units, 92 stale-record approval rechecks, CI record corrections, conditional trial age rules | Freshness and reasoning regressions cleared |
| **65** | Reasoning Foundations Increments 2 to 4 (Q2 trial caveats, Q3 doubt scope, Q4 tolerability) | 118 \`checked\` safety profiles live; side-by-side benefit and tolerability cards |
| **66 to 67** | New-flow full-text ingestion: 25-paper pilot + 256 audited Scale papers (Batches 1 to 6, 44 protocol-only excluded) + 194 \`checked\` v3 sidecars | Outlier re-read with monotone row-by-row merge cut Scale result P1s from **5.97% to 2.34%** (0 prior OK rows lost); Batches 1, 3, and 6 reached \`checked\` (1.45%, 1.42%, 0.95%), while Batches 2, 4, and 5 stayed \`quoted\` (3.02%, 2.93%, 3.21%) |
| **68 to 69** | Deterministic trial-link audits and repairs across 281 new-flow papers (Ed 68) and 5,455 older papers (Ed 69), plus a standing packager gate | 7 wrong + 19 missed links fixed in new papers; 9 confirmed wrong + 137 missed links fixed in older papers (plus 3 Nordic GBM cohorts); 0 clinical verdicts or Lean certificates affected |
| **70 to 71** | 305 remaining safety profiles + 12 HR-to-risk-difference repairs (Ed 70); CI paper-result and regulatory repairs (Ed 71) | \`unmeasured\` tolerability branches 858 to 533; 0 verdict flips |
| **72** | Overnight continual-learning Batches 7 to 9 (142 audited papers + 11 exclusions, 8,452 \`quoted\` results, 85 \`checked\` v3 sidecars; Pool 867 closed) | v3 fields and entry rules passed \`checked\` in B8 and B9; all results published \`quoted\` (missed 2% bar) |
| **73** | Image-only \`<graphic>\` JATS tables (OV5 + OV5B): 1,627 \`checked\` paper results across 27 existing papers | OV5 1.77% P1 -> OV5B **0.00% P1 (0/550)** across 38 fresh tables |

### 5.1 Overnight Batches 7 to 9: where continual learning worked, and where results missed 2%

Across three fresh overnight batches (142 audited open-access papers plus 11 protocol/review exclusions), deterministic gates that were **replayed against already-audited \`OK\` items before deployment** delivered clean out-of-sample gains on v3 fields and entry rules, while full-text **result tables still missed the 2% serious-error bar in all three batches**:

| Overnight batch | Papers (excl.) | Results P1 (excl. top 3 papers) | v3 Fields P1 | Entry Rules P1 | Real XML table coverage | Published trust |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **Batch 7** | 50 (3) | **4.33%** (164/3,785; 1.77% excl. top 3) | **2.97%** (98/3,305) | **2.67%** (11/412) | 78/78 (100.0%) | Results \`quoted\`; rules \`quoted\`; 47 v3 sidecars held back |
| **Batch 8 (OOS)** | 50 (0) | **2.21%** (80/3,618; 0.96% excl. top 3) | **0.10%** (3/3,048) | **1.21%** (5/412) | 74/77 (96.1%) | Results \`quoted\`; rules \`checked\`; 47 v3 sidecars \`checked\` |
| **Batch 9 (OOS)** | 42 (8) | **5.10%** (136/2,665; 1.67% excl. top 3) | **1.26%** (23/1,832) | **0.85%** (3/351) | 65/65 (100.0%) | Results \`quoted\`; rules \`checked\`; 38 v3 sidecars \`checked\` |

Two operational lessons stood out:

1. **Errors cluster sharply in a few hard papers, so headline rates stay volatile.** Excluding the top three outlier papers in each batch drops overnight result P1 rates to **1.77%**, **0.96%**, and **1.67%** (in Batch 9, two papers accounted for 62.5% of all result P1s). Because the stop rule applies to the unedited batch total, all **8,452 mapped results** from Batches 7 to 9 shipped as \`quoted\` (with all 380 audited P1 rows removed), never \`checked\`.
2. **Always replay a deterministic gate on audited \`OK\` rows before shipping it.** During Scale Batch 2, an over-eager deterministic gate treating \`%\` units as counts caused 68 of 169 result errors before it was reversed. Once we enforced OK-replay first, targeted fixes eliminated whole error classes out of sample with zero regressions: wrong-row quotes dropped from 35 to 0 in Batch 8, and parent carry-forward (12 to 0) and swapped reference groups (18 to 0) dropped to zero in Batch 9, taking Entry Rules P1 to an all-time low of **0.85%**.

### 5.2 Trial-link bugs and image-only \`<graphic>\` tables

Two structural ingestion blind spots turned up during Scale and Overnight audits:

- **First-NCT XML linking picks the wrong trial.** Every extracted figure in a paper can pass audit while the paper itself is linked to a background trial mentioned in the introduction. A deterministic cross-check against PubMed \`<DataBankList>\` and JATS registration text found **7 wrong and 19 missed links** across the 281 new-flow papers (Edition 68, moving 38 wrongly attached entry rules cleanly) and **9 confirmed wrong links and 137 double-verified missed links** across 5,455 older papers (Edition 69, fixing 3 Nordic glioblastoma cohorts). A standing packager gate now blocks wrong or missed trial links before publication.
- **Image-only \`<graphic>\` tables (OV5 to OV5B):** 73 result-classified tables across Scale and Overnight papers were embedded as raster images rather than XML \`<tr>\` rows. Vision extraction with Mistral 5 Flash and 100% precision audit with Claude Sonnet 5.6 medium started at **1.77% P1 (20/1,131 rows)** on 35 Scale tables (OV5), driven by OCR digit misreads (7) and denominator attribution errors (9). Adding **2x Lanczos upscaling** on narrow (\`<800px\`) images and a denominator-attribution rule before extraction cut serious errors on 38 fresh Overnight tables (OV5B) to **0.00% (0/550 rows across 38/38 tables)**. **1,627 \`checked\` rows** across 27 existing papers shipped in Edition 73. One clear limit: this audit measured precision only, not recall.

---

## 6. Schema v4 and Lean 4 Checks: Advisory Certificates Plus Patient Eligibility

In Part 2, Schema v4 had two tracks: advisory edition argument certificates (R1 to R11) and a one-day scratch probe checking normalised eligibility on 16,896 synthetic cases.

### What finished in Schema v4

The planned Schema v4 exploration (steps 4.1 to 4.3) finished on 22 December:

- **Edition 59 advisory argument certificate (v2, R1 to R11):** certified all **77/77 decision models** (2,153 distinct claims, 1,010 branches, 180 dominance instances, and 582 supersession edges) in 91.60 seconds, with full agreement from the independent Python checker.
- **Status:** the certificate remains **advisory** (it does not block releases yet; promotion to a required gate is undecided).

### What graduated in Reasoning Foundations: \`Patient.lean\`

Building directly on Part 2's eligibility probe, we landed a standalone Lean 4.37.1 patient and trial-rule checker at [\`scripts/certificate/patient/Patient.lean\`](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/patient/Patient.lean) (237 lines, zero \`sorry\`, standard axioms only). It proves **five theorems**:

- **\`independent\`:** varying unusable or untrusted facts leaves the entire verdict unchanged.
- **\`stableSets\` and \`stable\`:** nonempty subset refinements of admitted sets preserve both \`applies\` and \`ineligible\` across arbitrary logical combinations and negation.
- **\`failingRule\`:** every negative answer carries a named failing-rule witness.
- **\`trusted\`:** every witness input is usable, not replaced, and comes from a \`checked\` or \`authored-judgement\` source.

Six negative controls (flipped polarity, dropped exception, strict vs. inclusive bound, unknown treated as met, unverified fact, replaced fact) are injected on every run, and **6 of 6** must disagree with their faulty counterparts.

| Differential parity suite (Lean 4.37.1 vs. TypeScript) | Evaluated checks | Mismatches |
| :--- | ---: | ---: |
| Edition 64 branch + fixture grid (77 aids, 837 options, 1,010 branches, 144 fixtures) | 494,955 | **0** |
| P4 chart-situation grid (21 evaluable charts x 837 options + branch perturbations) | 520,557 | **0** |
| Real P1 trial entry rules (21 charts x 135 linked/referenced trials) | 3,772 | **0** |
| Real P5 \`appliesWhen\` doubt-scope rules (21 charts x 31 checked population doubts) | 651 | **0** |
| **Combined Edition 64 differential parity** | **1,019,935** | **0** |
| **Edition 69 parity after canonical vocabulary & chart-fact plumbing** (core + 2,733 P1 chart rules) | **497,688** | **0** |

### Exact limits of what Lean certifies

The boundary from Part 2 has not moved, and stating it plainly matters:

- **Lean does not check clinical truth or extraction accuracy.** It proves that eligibility and derivation answers follow from the exported normalised records under the formalised rules. If a paper extraction is wrong or a registry quote is misread, Lean will faithfully certify the wrong input.
- **The TypeScript exporter and interval reduction remain outside Lean.** Decimal bounds (such as \`1.5 mm\`) are scaled to integers and numeric intervals are reduced to possible truth values before Lean's stability theorems apply.
- **Explicit kernel exceptions stay outside subset-refinement monotonicity.** Low-risk gestational trophoblastic neoplasia (GTN) omitted-stage handling (12 branches) remains an explicit non-refinement exception documented in [\`scripts/certificate/patient/README.md\`](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/patient/README.md).
- **Both Lean suites are advisory.** Neither blocks releases today, and a separate Reasoning and Lean planning track is currently underway to decide what formal checks to build next; none of those future plans are shipped yet.

---

## Where This Leaves OnCo

Compared with Part 2, the biggest change is not just scale (Edition 59 to Edition 73, 7,113 live trial specs, 121,099 paper results, and 3,935 live-answerable \`checked\` trial rules). It is that the **2% serious-error bar and the \`checked\` vs. \`quoted\` boundary actually held under pressure**:

- **What earned \`checked\` and went live:** 4,355 structured trial entry rules (6 of 7 classes at 0.00% serious after repair), 574 canonical vocabulary aliases, 419 safety profiles across two waves (cutting \`unmeasured\` tolerability branches from 858 to 533 with 0 benefit flips), 645 typed open doubts, 1,627 image-only table rows (0.00% P1 on fresh tables), and v3 fields plus entry rules in Overnight Batches 8 and 9.
- **What missed 2% and stayed \`quoted\` or preview-only:** all 8,452 overnight full-text results (4.33%, 2.21%, 5.10%), Scale Batches 2, 4, and 5 results, all 974 option-limit attributions (3.50% to 18.18%), free-text trial entry rules (3.56% / 2.61%), 1,125 paper-quoted trial-spec values (2.87%), and 738 refutation-search rows (8.3%).
- **Still open:** adding a trust guard to \`SidecarSchema\` so the 92 held \`quoted\` v3 sidecars can be stored safely without entering verdicts; solving the outlier-paper concentration that keeps full-text result tables above 2%; measuring recall alongside precision on vision-extracted tables; and deciding which next-stage Lean checks earn promotion from advisory to release-gating.
`;
