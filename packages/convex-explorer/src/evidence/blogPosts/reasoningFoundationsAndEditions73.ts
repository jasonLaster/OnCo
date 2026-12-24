export const REASONING_FOUNDATIONS_EDITIONS_73_BODY = `In [Part 1](/blog/claude-conjecture-lean-refutation-audit), we asked whether a clinical claim had ever been challenged. In [Part 2](/blog/schema-v3-backfill-and-lean-certificates), we gave OnCo's evidence one typed shape under Schema v3 and shipped advisory Lean 4 certificates.

Part 3 asks a harder question: **given a patient's notes, can the engine notice the one line that changes what a trial can tell them?**

Sometimes, yes. Here are the catches, and the misses beside them.

Two disclosures belong at the top:

- **Fictional patients, real trials, real registry sentences.** All 21 development charts used to test the engine are fictional clinical scenarios written to stress-test edge cases, evaluated against real published trials and verbatim ClinicalTrials.gov eligibility rules.
- **Engine vs. public site.** Chart-note parsing currently runs only in our evaluation and certificate code. On the public Explorer, caveats come from "Tailor to situation" answers and static trial exclusions rather than uploaded notes. Where this post says "the engine caught," that is what ran.

Every new extraction class in this cycle faced a hard **2% serious-error (P1) stop rule**. Classes that passed independent blind audit at or below 2% earned \`checked\` status and could enter live eligibility, tolerability, or Lean checks. Classes above 2% stayed \`quoted\` (display-only, never driving a verdict).

Measured across the 21 fictional charts (re-run on Edition 76 after our latest engine fixes):

- **Caveats raised on active or undetermined options:** rose from **7 to 14** unique \`chart x rule\` catches (16 \`chart x option x rule\` instances).
- **Chart facts that change an answer:** **82 of 245** live facts on active/undetermined options (**128 of 245** including newly surfaced ruled-out reasons).
- **The blunt scorecard (Edition 73 full read):** **42 faults** across the 21 charts (**6 wrong**, **17 missing**, **19 confusing**), with no option clearly applying on 8 of the 21 charts.

\`\`\`diagram:note-to-caveat
\`\`\`

---

## 1. One Line in a Scan Report: Liver Cancer (REFLECT and HIMALAYA)

In our lead fictional scenario, a patient with unresectable hepatocellular carcinoma had bleeding oesophageal varices four months ago. A CT addendum upgrades a branch clot to **main portal vein tumour thrombosis (VP4)**. Because of the prior bleed, the clinic proposes skipping bevacizumab and using tremelimumab plus durvalumab (STRIDE, from HIMALAYA) instead.

- **Before:** lenvatinib read \`supported\` with no caveat, and the proposed HIMALAYA option simply vanished from the output with no explanation.
- **Now (Edition 76):** lenvatinib stays visible, with REFLECT's \`checked\` exclusion attached verbatim: *"Portal vein invasion at the main portal branch (Vp4)"* (\`reflect-reg-20\`, \`NCT01761266\`). Meanwhile, HIMALAYA (\`hcc-stride\`) no longer disappears silently: the engine surfaces **three traceable ruled-out reasons** (the recent GI bleeding mismatch, plus HIMALAYA's own \`checked\` exclusions for *"Main portal vein tumor thrombosis"*, \`himalaya-reg-8\`, and GI bleeding *"within 12 months"*, \`himalaya-reg-9\`, \`NCT03298451\`).

![HIMALAYA checked exclusions on the live Explorer option card](/docs-diagrams/blog-part-3/himalaya-exclusions.png "HIMALAYA's own checked exclusions on the live Explorer card (Edition 76), quoted from NCT03298451. This describes who was studied, not who should be treated.")

Why it matters: avoiding the bleeding drug does not mean the alternative trial studied someone with main portal vein invasion or a recent variceal bleed. Showing both the exclusion and the registry sentence lets a clinician and family see the gap immediately.

**What it still misses:** VP4 reaches the rule through one hand-audited structured mapping rather than general radiology-report parsing.

---

## 2. Five More Signs of Life (and What Each Still Misses)

Every catch below uses a \`checked\` rule verified against its primary registry or trial source.

### Kidney cancer: relapse five months after adjuvant pembrolizumab

Before these changes, all four first-line metastatic clear-cell renal options applied with zero caveats. After plumbing prior-treatment projection and fixing a drug-name mismatch on CLEAR (\`clear-reg-9\`, \`NCT02811861\` Exclusion 1), the engine catches **3 of 4**:

| First-line option | Engine result (Edition 76) | What the trial says |
| :--- | :--- | :--- |
| Nivolumab + ipilimumab | **Caught** (\`checked\`) | CheckMate 214 excluded prior anti-PD-1 (\`checkmate-214-reg-7\`) |
| Pembrolizumab + axitinib | **Caught** (\`checked\`) | KEYNOTE-426 excluded prior anti-PD-1 (\`keynote-426-reg-13\`) |
| Lenvatinib + pembrolizumab | **Caught** (\`checked\`) | CLEAR excluded prior systemic anticancer therapy for RCC (\`clear-reg-9\`) |
| Nivolumab + cabozantinib | **Silent** (\`quoted\`) | CheckMate 9ER required recurrence at least 6 months after adjuvant therapy, but that rule is only \`quoted\` |

**What it still misses:** CheckMate 9ER stays silent because of the 2% trust boundary. A \`quoted\` rule never fires as a live caveat until its class passes audit.

### Leukaemia: the late lab result

In a fictional chronic lymphocytic leukaemia chart, the intake summary says "standard risk." A later FISH and sequencing report arrives showing **deletion 17p and a TP53 mutation**.

- **Before:** one-year venetoclax plus obinutuzumab carried no caveat.
- **Now:** the engine attaches CLL13/GAIA's \`checked\` exclusion: *"Detected del(17p) or TP53 mutation"* (\`cll13-gaia-reg-13\`, \`NCT02950051\`).

**What it still misses:** CLL13 also enrolled only fit patients (so CLL14 must still be read alongside it), and the live Explorer card currently surfaces 5 of 43 static exclusions and omits this one.

### DCIS: removing treatments meant for invasive cancer

Ductal carcinoma in situ (stage 0) should not inherit metastatic drug options from its parent \`breast-cancer\` category. Adding a shared subtype guard ([\`excludesSubtype\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/eligibility.ts)) across server, browser, and Lean export cut open breast-cancer branches for DCIS from **109 to 4** (all local surgery or radiotherapy, **0** invasive or metastatic). Across all five guarded in-situ and precursor diagnoses (DCIS, LCIS, lung AIS/MIA, pancreatic IPMN, and gallbladder CIS/dysplasia), **0** invasive or metastatic options remain open.

**What it still misses:** "not ruled out" never meant "recommended," and on the fictional DCIS close-margin chart the engine still has no surgical re-excision option.

### T-DXd: benefit and harm shown separately

For HER2-positive metastatic breast cancer progressing after trastuzumab and paclitaxel, trastuzumab deruxtecan (T-DXd) previously read \`contested\` solely because an interstitial lung disease (ILD) safety claim sat on \`argumentsAgainst\`. Readers could not tell whether experts disagreed about survival benefit or were flagging organ risk.

- **Now (Edition 65 onward):** benefit reads \`supported\` with \`severe-organ-risk\` (\`checked\`, 16.7% vs. 3.4% adjudicated drug-related ILD/pneumonitis in DESTINY-Breast03) displayed side by side.
- **Single-study fragility:** the card also notes that the verdict **rests on one study** (DESTINY-Breast03, 524 patients). Without it, the verdict drops from \`supported\` to \`uncertain\`.

![Metastatic HER2 T-DXd card showing separate benefit, severe-organ-risk tolerability, and single-study fragility](/docs-diagrams/blog-part-3/tdxd-benefit-tolerability.png "Metastatic HER2 T-DXd card on the live Explorer (Edition 76). Benefit and tolerability are separate, and the card states when a verdict rests on one study.")

**What it still misses:** this separation covers the two metastatic T-DXd branches; the adjuvant T-DXd card still reads \`uncertain\`.

### Lung cancer: declining to guess when testing failed

In a fictional metastatic NSCLC transfer packet, the summary says "drivers negative," but the plasma ctDNA assay failed quality control, tissue EGFR is pending, ECOG has moved from 0 to 2, and a scan shows two untreated brain metastases.

- **Now (Edition 76):** all 9 metastatic options stay \`undetermined\` rather than guessing before driver testing is complete. ECOG 2 raises caveats across five trials, and \`checked\` brain-metastasis exclusions fire on CheckMate 227 (\`checkmate-227-reg-5\`) plus the newly split KEYNOTE-024 (\`keynote-024-reg-19\`, \`NCT02142738\`, "untreated" CNS metastases) and KEYNOTE-189 (\`keynote-189-reg-20\`, \`NCT02578680\`, "known active" CNS metastases).

**What it still misses:** the engine does not yet tell the family in plain language that the failed plasma test is why every option stayed \`undetermined\`.

---

## 3. What Had to Change First

Four underlying changes made those catches possible:

- **One shared rule format and canonical vocabulary:** [\`criterion.ts\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/criterion.ts) and [\`canonical-vocab.ts\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/canonical-vocab.ts) evaluate typed trial rules in three-valued logic (\`met\`, \`not-met\`, \`unknown\`) while leaving original trial wording untouched. Extracting 8,922 rules across 446 decision-linked trials yielded **4,355 \`checked\`** (6 of 7 rule classes at 0.00% serious after one repair round), 4,454 \`quoted\`, and 113 \`rejected\`. Plumbing numbers, windows, treatments, and 574 audited synonym aliases (368 finding aliases, 1.08% serious before dropping 4; 206 treatment aliases, 1.44% before dropping 3) lifted the **answerability ceiling** from **460 to 3,935 of 4,355** rules. On the 21 fictional charts, **rules actually answered** rose from **29 to 53 of 3,554**.
- **Separate safety profiles:** profiling 119 safety claims in Edition 65 (118 \`checked\`, 1 \`quoted\`; 6.72% to 0.00% serious after repair) moved benefit verdicts across 1,010 branches from 182 supported / 369 uncertain / 459 contested to **197 supported / 465 uncertain / 348 contested**. Profiling the remaining 305 safety claims in Edition 70 (301 \`checked\`, 4 \`quoted\`; 2.95% to 0.00% after repair) cut \`unmeasured\` tolerability branches from **858 to 533** with **0 benefit verdict flips**.
- **Catching renderer polarity bugs:** a 150-item seeded rendering audit (\`render-audit-3\`) caught [\`V3Facets.tsx\`](https://github.com/jasonLaster/OnCo/blob/main/packages/convex-explorer/src/evidence/V3Facets.tsx) printing a contradictory \`[exclusion]\` chip beside \`required positive\` biomarker gates (such as required \`BRAF V600E\` positivity in trial \`BRF113928\`). Fixing the chip logic removed **144 contradictory chips** and took the audit from 4/150 to **2/150 (1.33% P1, pass)**.
- **Fixing false catches when we audited our own showcase:** reviewing these examples exposed a combined KEYNOTE-024/189 rule attributing KEYNOTE-024's sentence to KEYNOTE-189, a missed CLEAR drug-name match, silent HIMALAYA removal, and a false APHINITY node-negative caveat on post-neoadjuvant \`ypN0\` when baseline disease was node-positive. All four were fixed before this post was written (Edition 76).

---

## 4. What the 2% Bar Refused

A verbatim quote in a source is not enough to trust an extracted rule or number. We enforce four states across pipelines: **\`checked\`** (verbatim quote + SHA-256 hash + class audit at or below 2.0% P1), **\`quoted\`** (verbatim quote with audited P1s removed, display-only, never driving verdicts or Lean), **\`inferred\`** (hidden or display-only), and **\`rejected\`** (excluded).

\`\`\`diagram:two-percent-bar
\`\`\`

Several large runs missed 2% and stayed \`quoted\` or preview-only:

- **Overnight full-text results (Batches 7 to 9, 142 audited papers):** all three batches missed 2% on result tables, driven by heavy clustering in a few hard papers. All **8,452 mapped results** shipped as \`quoted\` (with 380 audited P1 rows removed), never \`checked\`:

| Overnight batch | Papers (excl.) | Results P1 (excl. top 3 papers) | v3 Fields P1 | Entry Rules P1 | Published trust |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Batch 7** | 50 (3) | **4.33%** (164/3,785; 1.77% excl. top 3) | 2.97% (98/3,305) | 2.67% (11/412) | Results \`quoted\`; rules \`quoted\`; 47 v3 sidecars held |
| **Batch 8 (OOS)** | 50 (0) | **2.21%** (80/3,618; 0.96% excl. top 3) | **0.10%** (3/3,048) | **1.21%** (5/412) | Results \`quoted\`; rules \`checked\`; 47 v3 sidecars \`checked\` |
| **Batch 9 (OOS)** | 42 (8) | **5.10%** (136/2,665; 1.67% excl. top 3) | **1.26%** (23/1,832) | **0.85%** (3/351) | Results \`quoted\`; rules \`checked\`; 38 v3 sidecars \`checked\` |

- **Refutation search set (33% serious errors in fresh audit):** after an earlier 8.3% (5/60) audit, a fresh stratified audit of 100 primary-study rows found **33 of 100 (33.0%)** seriously wrong (31 non-probative \`does-not-count\` contrasts and 2 \`wrong-direction\` errors; 0 misquoted figures). The Claims preview remains up as a labelled experimental surface for reader feedback while refutation quality work continues, and never feeds verdicts.
- **Option limits (0 of 974 promoted):** all three audited attribution classes missed 2% (\`stated\` 46/1,315 = 3.50%, \`narrower\` 16/307 = 5.21%, \`wider\` 8/44 = 18.18%).
- **Free-text trial entry rules:** stayed above 2% in both rings (3.56% in Ring 1, 2.61% in Ring 2) and remain \`quoted\`.
- **What did pass (with one honest caveat):** 2x Lanczos upscaling on narrow (\`<800px\`) image-only \`<graphic>\` JATS tables plus a denominator-attribution rule cut serious errors from 1.77% (20/1,131 in OV5) to **0.00% (0/550 across 38 fresh tables in OV5B)**, shipping **1,627 \`checked\` rows** in Edition 73. That audit measured **precision only, not recall**.

---

## 5. What Lean Checks, and What It Cannot

Part 2's 16,896-case eligibility scratch probe graduated into a standalone Lean 4.37.1 checker at [\`scripts/certificate/patient/Patient.lean\`](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/patient/Patient.lean) (237 lines, zero \`sorry\`, standard axioms only). It proves five theorems (\`independent\`, \`stableSets\`, \`stable\`, \`failingRule\`, \`trusted\`) and runs six injected negative controls (6/6 caught).

- **Differential parity:** **0 mismatches across 1,019,935 checks** on Edition 64 (branch/fixture grid, 21 fictional charts, real P1 trial rules, and 31 \`checked\` P5 \`appliesWhen\` doubt-scope rules), and **0 mismatches across 497,689 checks** on Edition 76 after the latest engine fixes.
- **Argument certificates and fragility:** Schema v4's Edition 59 advisory certificate certified all 77/77 decision models (R1 to R11), and a leave-one-study-out fragility check now backs the "rests on one study" cards.

**Exact limits:** Lean proves that eligibility and derivation verdicts follow from the exported normalised records under the formalised rules. It **does not** verify clinical truth, paper extraction, or the TypeScript exporter and interval scaling. Low-risk GTN omitted-stage handling (12 branches) stays an explicit non-refinement exception, and both Lean suites remain advisory rather than release-blocking.

---

## 6. Where It Still Fails: The 42-Fault Scorecard

Reading all 21 fictional charts as a patient would see them on Edition 73 surfaced **42 faults** (**6 wrong**, **17 missing**, **19 confusing**). Three failures show what still has to be built:

1. **A conflicting scan was dropped:** on a metastatic prostate chart with an intensely FDG-avid, PSMA-negative liver lesion under investigation, the engine projected \`psmaPet\` as \`positive\` alone and marked Lu-PSMA-617 \`supported\` with zero caveats.
2. **Silent option removal (partially fixed in Edition 76):** on the liver chart, HIMALAYA originally vanished without explanation. Edition 76 now surfaces all three ruled-out reasons across all 17,151 ineligible evaluations, though free-text radiology addenda still need structured mapping.
3. **Surgery offered after surgery was done:** on post-lumpectomy and post-neoadjuvant breast charts where surgery was already complete, \`mastectomy-type-decision\` still marked skin-sparing mastectomy as \`applies\`.

---

## 7. Appendix: The Build Log (Editions 60 to 76)

Between Edition 59 (Part 2) and Edition 76, [\`convex-edition.lock.json\`](https://github.com/jasonLaster/OnCo/blob/main/convex-edition.lock.json) grew from 248,450 rows (93,804 paper results) to **276,444 rows** (**121,099 paper results**, 28,858 entities, 39,167 claims, 38,501 defeaters, 77 decision models, 74 slices). The showcase examples above were re-run on Edition 76; the build log below summarises what shipped along the way.

| Track | What shipped | Key verified numbers |
| :--- | :--- | :--- |
| **Schema v3 trial specs** | Waves 1 to 5 across all 7,287 ordered trials (workstream closed) | **7,113 releasable specs** live (102,029 code-copied + 30,496 registry-model values; 1,272 paper-quoted held; 135 no source, 39 unlandable); committed \`v3-backfill\` sidecars grew 1,718 to **2,020** (+23 pilot, +194 Scale, +85 Overnight; 92 \`quoted\` held back) |
| **Full-text ingestion (Ed 66, 67, 72, 73)** | 25-paper pilot + 256 Scale papers + 142 Overnight papers + 73 image tables | Outlier re-read with monotone row-by-row merge cut Scale result P1s **5.97% to 2.34%** (0 OK rows lost; Batches 1, 3, 6 \`checked\`, Batches 2, 4, 5 \`quoted\`); Overnight results \`quoted\`; OV5B image tables **0.00% P1** (1,627 \`checked\` rows) |
| **Trial-link audits (Ed 68, 69)** | Deterministic PubMed \`DataBankList\` + JATS check + standing packager gate | **7 wrong + 19 missed** links fixed in 281 new papers; **9 confirmed wrong + 137 missed** links fixed in 5,455 older papers (plus 3 Nordic GBM cohorts); 0 clinical verdicts or Lean certificates affected |
| **Translation claims** | Core finish line met at Ed 59, clean through Ed 73 + Waves 8A to 8D | **1,144 core claims** across 72 slices (0 unbridged absences, 0 open hotspots, 0 open option pairs), plus **189 audited anchored indirect comparison claims** merged in Waves 8A to 8D |
| **Open doubts (P5)** | 645 claim-targeted open doubts typed across 7 axes | 2/645 (0.31%) to **0/645 (0.00%)** after repair; 31 population doubts carry \`checked\` \`appliesWhen\` rules (unknown still blocks) |
`;
