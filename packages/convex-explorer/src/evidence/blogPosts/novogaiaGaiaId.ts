export const NOVOGAIA_GAIA_ID_BODY = `Yesterday, Tess Bevers (co-founder and CEO of [Novogaia](https://www.novogaia.bio/)) [shared on X](https://x.com/tessbevers/status/2135106945178816717) and published [*Decoding Nature's Medicines: Gaia-ID outranks top CASMI 2026 entry*](https://www.novogaia.bio/casmi2026), detailing how their mass-spectrometry-to-structure pipeline (\`Gaia-ID\`, built on their 1.8B-parameter JEPA foundation model \`Gaia-02\`) outperformed both the retrained top submission from CASMI 2026 and every published baseline on MassSpecGym v1.5.

At first glance, decoding fungal natural products from tandem mass spectra sits far from clinical oncology evidence synthesis. Look past the domain, however, and Novogaia is solving the same engineering problem OnCo faces every day: **turning noisy, heterogeneous primary scientific measurements into structured, high-stakes calls under strict leakage controls — and knowing when to trust a call versus route it for confirmation.**

What stood out in Novogaia's write-up was not just the headline lift (+14.5% MRR@25 on \`AMBER test\`, 60.7% vs. 32.4% Hit@1 on MassSpecGym v1.5 standard retrieval), but the *process discipline* behind it:

1. **Controlled, compute-matched head-to-head retraining** when external competition rules prevented a blind submission, paired with explicit disclosure of what has not yet been tested.
2. **Ruthless leakage hygiene and audit provenance** — separating independently audited baselines from self-reported and test-time-adapted methods, and excluding leaked competitors with footnotes explaining why.
3. **Task stratification by what can be matched** (CASMI Class 1 library lookup, Class 2 database retrieval, Class 3 *de novo* generation), fed into a **unified scorer** rather than brittle sequential fallbacks.
4. **Calibrated operational confidence** ($\\ge 90\\%$ reported confidence $\\implies \\ge 90\\%$ empirical accuracy) that turns a prediction system into an operational triage engine.
5. **Owning the core representation** (\`Gaia-01\` $\\to$ \`Gaia-02\`) and investing in an open, leakage-safe field benchmark (\`GaiaBench-NP\`).

Holding that process up as a mirror to OnCo exposed real gaps in how we benchmark Ask, run ingestion ablations, rank heterogeneous evidence rows, and route uncertain extractions. This report walks through:

1. **What Novogaia actually built and how they evaluated it** — CASMI 2026, MassSpecGym v1.5, \`Gaia-02\`, \`Gaia-ID\`, and \`GaiaBench-NP\`.
2. **How OnCo's evaluation, retrieval, and extraction pipelines work today.**
3. **What Novogaia's process exposes as weak in OnCo** (open-vs-holdout divergence, unstratified retrieval scores, model/effort confounding, and uncalibrated operational routing).
4. **Five concrete improvements we can adopt** without compromising OnCo's non-probabilistic GRADE kernel.
5. **A pragmatic near- and medium-term roadmap** tying into Schema V3, Schema V4 (Lean 4 certificates), and Explorer's [\`/evals\`](/evals) surface.

---

## 1. Deep Dive into Novogaia's Process (\`Gaia-ID\` & CASMI 2026)

### 1.1 The Scientific & Operational Problem

Nature produces far more complex bioactive chemistry than synthetic screening libraries — roughly half of all approved small-molecule drugs are structurally inspired by natural designs ([Gaia-01](https://www.novogaia.bio/gaia-01)), yet only ~1% of nature's molecules have been described ([Gaia-ID](https://www.novogaia.bio/casmi2026)). Tandem mass spectrometry (LC-MS/MS) breaks molecules in a biological extract into fragments and measures their mass-to-charge ratios, producing a spectrum in minutes. The bottleneck is turning that spectrum back into an exact 2D chemical structure reliably enough to guide wet-lab drug discovery.

### 1.2 Three-Class Difficulty Stratification (CASMI)

Founded in 2012 and modeled on CASP, the **Critical Assessment of Small Molecule Identification (CASMI)** gives the field a shared blind test where answers are withheld until the contest closes. Crucially, CASMI splits identification into **three classes defined by what the spectrum can be matched against**:

| Class | Matching Regime | Discovery Question |
| :---: | :--- | :--- |
| **Class 1** | Reference library (measured spectra with known structures) | Can we recognize a molecule measured by mass spectrometry before? |
| **Class 2** | Structure database (known structures, no reference spectrum) | Can we retrieve the right known molecule from a chemical database? |
| **Class 3** | Unknown / novel (neither spectrum nor structure exists) | Can we propose a novel structure from scratch (*de novo*)? |

CASMI 2026 — organized by Enveda, the first edition since 2022 and the first designed for the ML community — tests roughly 400 natural-product-like molecules with unpublished spectra, scored by Mean Reciprocal Rank across the top 25 predictions:

$$
\\mathrm{MRR@25} \\;=\\; \\frac{1}{N} \\sum_{i=1}^{N} \\frac{\\mathbf{1}[\\mathrm{rank}_i \\le 25]}{\\mathrm{rank}_i}
$$

And for structural closeness on worked examples and *de novo* rounds, Novogaia reports $J$, the share of bonds a predicted structure shares with the true molecule ($1.000$ = exact match), alongside round-by-round distributions comparing \`Gaia-ID\` against unguided search.

### 1.3 Controlled Head-to-Head Evaluation Under Real Constraints

Officially entering CASMI 2026 on Kaggle would have required Novogaia to publish its methods and model weights. Rather than either skipping the comparison or citing an apples-to-oranges leaderboard number, they ran a **controlled internal comparison**:

- **Identical data, time, and compute constraints:** They retrained *both* the top CASMI 2026 submission's model and \`Gaia-02\` on identical training splits under the competition's time and compute limits.
- **Two distinct evaluation sets:**
  - **\`AMBER test\`** — a held-out test split from AMBER, Novogaia's curated internal spectral database, with all \`AMBER test\` compounds strictly excluded from library search.
  - **\`Enveda NP Examples\`** — the 250-compound reference set released by the competition organizers.

| Evaluation Set | Gaia-ID (MRR@25) | Retrained Top CASMI 2026 Entry (MRR@25) | Relative Gain |
| :--- | :---: | :---: | :---: |
| **AMBER test** (held-out internal split) | **0.594** | 0.519 | **+14.5%** |
| **Enveda NP Examples** (250-compound reference set) | **0.944** | 0.852 | **+10.8%** |

Equally important is what they *disclose*: because the CASMI 2026 blind test spectra are not yet public at the time of writing, they state plainly that direct comparison on the original competition test set must wait until release.

### 1.4 Leakage Hygiene & Audit Provenance on MassSpecGym v1.5

On **MassSpecGym v1.5** (Liu et al., 2026; $n = 17{,}556$ test spectra, 256-candidate pools per spectrum), Novogaia retrained \`Gaia-ID\` on the official training split and enforced four explicit anti-leakage rules:

1. **No simulated spectra.**
2. **No test-time adaptation** on unlabeled test spectra.
3. **No test or validation overlap.**
4. **All hyperparameter tuning strictly on the MSG1.5 validation split.**

| MassSpecGym v1.5 Track | Gaia-ID Hit@1 | Next Best (All Reported) | Next Best (Independently Audited in MSG1.5) |
| :--- | :---: | :---: | :---: |
| **Standard track** (mass candidates, 256/spectrum) | **60.7%** | 32.4% — MIST (CF-5) | 32.4% — MIST (CF-5) |
| **Bonus track** (formula candidates, 256/spectrum) | **48.8%** | 43.0% — MIST-SOUR$^1$ | 39.5% — GLACIER |

Look at the chart footnotes — this is where the process discipline shines:

- **Suspected leakage excluded explicitly:** \`FLARE\` is excluded from the Standard track because its published run used MS2 subformula annotations derived from the ground-truth precursor formula.
- **Unaudited and test-time-adapted baselines flagged:** \`MIST-SOUR\` (\`arXiv:2612.12176\`) is footnoted as not independently audited and using bulk test-time adaptation across all 17,556 unlabeled test spectra; \`CSI 3\` (42.3%) is footnoted as self-reported with no paper or code yet; \`FRIGID (4M)\` (40.9%) is footnoted as using 4M simulated spectra.
- **Version carry-over justified:** MSG1.0 baselines carried onto MSG1.5 (\`DeepSets\`, \`FP FFN\`, \`DS+F\`, \`MIST\`, \`ESP\`, \`JESTR\`) are explicitly justified because MSG1.5 preserves the same 17,556 test spectra and 256-candidate pools and those models are unaffected by SMILES canonicalization fixes.

### 1.5 Architecture: Owned Foundation Encoder (\`Gaia-02\`), Unified Scorer (\`Gaia-ID\`), and Calibrated Confidence

Between October 2025 and December 2026, Novogaia made three architectural moves worth studying:

1. **Replacing an external dependency with an owned encoder (\`Gaia-01\` $\\to$ \`Gaia-02\`):** \`Gaia-01\` (1B autoregressive transformer, pre-trained on 100M small molecules, fine-tuned on 200k spectrum–structure pairs) relied on an external MIST fingerprint predictor checkpoint from DiffMS that could not be flexibly extended ([Gaia-01](https://www.novogaia.bio/gaia-01)). \`Gaia-02\` replaces it with a fully independent **1.8-billion-parameter** foundation model trained via a **Joint-Embedding Predictive Architecture (JEPA)** — predicting latent representations of masked spectral regions rather than raw peaks.
2. **A unified scorer across all three regimes:** Rather than treating library lookup, database retrieval, and *de novo* generation as disconnected fallbacks, \`Gaia-ID\` uses a **unified scorer** combining:
   - **Library search** against AMBER (with test compounds excluded),
   - **Structure retrieval** across $\\approx 123\\text{ million}$ known compounds from PubChem and COCONUT, and
   - ***De novo* structure generation** for novel compounds, iteratively refining predictions from a seed.
3. **Calibrated confidence for operational triage:** Every output carries a calibrated confidence score satisfying:

$$
P\\bigl(\\text{correct} \\mid \\hat{p} \\ge 0.90\\bigr) \\;\\ge\\; 0.90
$$

That single property turns a research model into an operational pipeline: discovery teams act directly on high-confidence calls and route lower-confidence calls to experimental confirmation.

Finally, backed by UKRI, Novogaia is building **\`GaiaBench-NP\`**, an open, leakage-safe benchmark for AI structure prediction on natural products so the entire field measures progress on realistic, uncontaminated data.

---

## 2. How OnCo Evaluates, Retrieves, and Reasons Today

OnCo already shares much of Novogaia's engineering ethos: deterministic scoring, zero LLM-as-judge evaluations, monotonic floors, and strict separation between what a check proves and what it cannot see.

Across the repository (\`docs/evals/README.md\`, verified at \`bcbf381d0\` / \`056486323\`), OnCo runs **25 evaluation commands** (31 registry rows) spanning five families:

- **Extraction gold (\`eval-extraction-gold.ts\`):** 12 trap-heavy papers covering 64 endpoints (28 primary), 130 JATS-verified gold strings, 12 intra-paper conflicts, floor **0.9953** composite and **zero silent arm swaps**.
- **Corpus cross-surface consistency (\`eval-corpus-consistency.ts\`):** Checks structured trial cards against reviewed full-text \`PaperResult\` rows (minima: 597 linked trials, 1,321 outcomes, 451 outcomes compared, 1,483 fields checked, 0 differences), stale access caveats across 1,518 papers, and conflict disclosures across 2,251 rows / 515 PMIDs.
- **Ask retrieval & composition (\`src/lib/ask.ts\`, \`eval-*-ask.ts\`, \`eval-ask-holdout.ts\`):** An LLM-free pipeline (\`ask-intent.ts\` $\\to$ \`retrieveIds\` $\\to$ \`ask-compose.ts\` $\\to$ \`supplementResults\` $\\to$ optional \`ask-reasoning.ts\`) tested by three open 15-question suites (clinical **15/15**, safety **15/15**, observational **14/15**), extractive recall (\`ask.test.ts\`), and a frozen 20-question holdout (\`eval-ask-holdout.ts\`).
- **Reasoning & safety suites (\`eval.ts\`, \`eval-v6\`–\`eval-v18\`, \`eval-real-world*\`, \`eval-multicancer-specialty\`, \`eval-vignettes\`):** Synthetic clinical histories and trial populations run through the deterministic kernel, plus the new **Refutation Audit** (\`refutation-audit.ts --check\`) and **Schema V4 Stage 4.1–4.3 Lean 4 certificates** (77 Edition 58 models proved in Lean + independent checker, 16,896 eligibility differential checks).
- **4-arm Agent Ablation (\`scripts/eval-agent-ablation/\`):** Controlled sandboxed comparisons (Bare vs. Paper RAG vs. Entities Only vs. Full Argument Graph + Entities) showing Claude Haiku + Full Graph (**16/24**, 66.7%) beating Claude Sonnet Bare (**7/24**), Paper RAG (**13/24**), and Entities Only (**13/24**) with zero hallucinated PMIDs/NCTs (\`docs/evals/AGENT-ABLATION.md\`).

---

## 3. What Novogaia's Process Exposes as Weak in OnCo

Holding Novogaia's CASMI / MassSpecGym discipline up to OnCo's own documentation exposes **four concrete structural weaknesses** that are already visible in our own numbers:

| Novogaia Discipline | What OnCo Has Today | The Gap Exposed |
| :--- | :--- | :--- |
| **Strict train/val/test separation & leakage footnotes** | Open Ask suites score **14–15/15**, while the frozen 20-question holdout (\`eval-ask-holdout.ts\`) sits at **11/20** (**1/6** observational). \`ask-index-build.ts\` includes *curated pairs from the open benchmark and patient questions* (\`docs/ASK.md\`). | Open Ask suites partially measure curated-pair recall rather than out-of-sample generalization; \`eval-extraction-gold.ts\` (12 papers) and agent-ablation sets are open, not sealed holdouts (\`docs/evals/EVIDENCE.md\`). |
| **Controlled same-split head-to-head comparisons** | \`docs/ingestion/ledger.jsonl\` tracks \`claude-sonnet-5-5/medium\` (82 pools), \`gemini-4-neon/high\` (13), and \`gpt-6.3-astra/high\` (115) / \`medium\` (1) across *different* papers. | As \`EVAL-COVERAGE-MAP.md\` Gap #6 notes: **no pair of settings has extracted the same paper**, confounding model, reasoning effort (\`medium\` vs \`high\`), and paper difficulty. |
| **CASMI Class 1 / 2 / 3 stratification + unified scorer** | Ask uses a sequential cascade (\`ask-intent.ts\` $\\to$ \`retrieveIds\` $\\to$ \`ask-compose.ts\` $\\to$ \`supplementResults\`). \`get_paper_results(pmid)\` returns 100+ raw JSON rows unfiltered. | Headline Ask and ablation scores mix direct curated matches (Class 1), multi-row conflict/denominator synthesis (Class 2), and boundary/absence calls (Class 3). Unfiltered row dumps caused **3 of 6** Full-Graph ablation misses (\`paraguay\`, \`guam\`, \`ipredict\`) via MCP truncation. |
| **Calibrated confidence for operational triage** | Kernel GRADE is rightly non-probabilistic; Ask has only an uncalibrated *"weak match"* note; ingestion tracks yield and token overhead without per-row extraction confidence. | No empirically calibrated precision curve tells ingestion which extracted rows can fast-track vs. which must route to human or strong-model audit (e.g., reversed-header tables, 16/1,053 unparsed tables, 119 unmatched supplement leads), or when Ask should abstain. |

Two of these gaps deserve special attention:

1. **The open-vs-holdout cliff in Ask:** Our open observational Ask suite passes **14/15** (93%), while the frozen holdout's observational group passes **1/6** (17%). That 76-percentage-point gap is the exact failure mode Novogaia guards against by tuning strictly on the MSG1.5 validation split, excluding \`AMBER test\` from library search, and refusing to count self-reported or test-time-adapted scores on the same footing as audited blind runs.
2. **Confounded cost/quality trade-offs in ingestion:** We run hundreds of ingestion pools across Claude, Gemini, and GPT at different reasoning efforts, yet we still cannot tell whether \`high\` effort buys measurable extraction accuracy over \`medium\` because no two settings have been scored head-to-head on the same gold papers under identical constraints.

---

## 4. Five Concrete Improvements OnCo Can Adopt

### 4.1 Benchmark Provenance Labels & Sealed Holdout Discipline

Adopt Novogaia's MassSpecGym footnote standard across Explorer's [\`/evals\`](/evals) page and \`docs/evals/README.md\`. Every benchmark suite should carry an explicit **leakage & provenance classification**:

- **\`sealed-holdout\`:** Frozen inputs excluded from \`ask-index-build.ts\` curated pairs, prompt examples, and developer inspection; aggregate scores only (expanding \`ask-holdout-probes.json\` from 20 to 60+ questions, especially observational and safety).
- **\`open-ratchet\`:** Public regression suite with monotonic floors (\`eval-extraction-gold.ts\`, \`eval-corpus-consistency.ts\`, \`eval-v6\`–\`eval-v18\`).
- **\`curated-pair-assisted\`:** Suites whose inputs overlap with \`ask-lexicon.ts\` / curated pairs — still valuable as production smoke tests, but never presented alongside sealed holdouts without a footnote.
- **\`diagnostic-repeat\`:** Repeatability checks on known failure modes (\`docs/evals/EVIDENCE.md\`).

In parallel, build a **sealed extraction holdout** (15–20 trap-bearing papers withheld from \`gold-extraction-cases.json\` and worker prompts) so prompt and parser changes are judged on unseen tables, reversed arms, and abstract-vs-body conflicts.

### 4.2 CASMI-Style Class 1 / 2 / 3 Stratification + Graded Closeness

Split Ask, extraction, and agent-ablation scoreboards into three explicit difficulty regimes mirroring CASMI:

| OnCo Class | Equivalent Regime | What It Tests |
| :---: | :--- | :--- |
| **Class 1** | Direct curated / structured lookup | Named trial or drug with a reviewed card and clean single-analysis full-text row. |
| **Class 2** | In-corpus synthesis & disambiguation | Resolving \`sourceConflict\` (NALA, IFM 2009), aligning shifting denominators (FIREFLY-1, I-PREDICT), traversing \`supersedes\` chains, or matching subgroup ancestry. |
| **Class 3** | Boundary, absence & humility | Enrolment-envelope exclusions (ECOG 2, active CNS mets), unchallenged claims, or unidentifiable quantities that must return \`null\` / \`undetermined\` / \`incomparable\`. |

Alongside strict binary pass rates, report **rank-sensitive and partial-credit metrics** — \`MRR@5\` / \`Hit@1\` / \`Hit@5\` for Ask entity and \`PaperResult\` retrieval, and field/source partial recall (already tracked in \`EVIDENCE.md\`) — so we can tell whether a miss was a near-miss (wrong rounding or truncated conflict row) or a total retrieval failure.

### 4.3 A Unified Schema-V3-Typed Scorer for Ask and MCP Retrieval

Just as \`Gaia-ID\` combines library search, 123M-compound retrieval, and *de novo* generation inside a single unified scorer, OnCo should unify candidate scoring across:

- **Reviewed \`PaperResult\` rows** (typed via Schema V3's 137-row canonical endpoint table and \`subgroup.containedIn\` ancestry),
- **\`Claim\` verdicts & \`challengeOf\` status** (so contradicted or unchallenged claims surface alongside primary figures),
- **\`sourceConflict\` & \`supersedes\` pointers** (promoting newer data cuts and intra-paper conflict disclosures automatically), and
- **Typed \`ProtocolSpec\` eligibility bounds** (matching patient constraints directly instead of relying on prose heuristics).

For agentic consumers via MCP, the immediate win is already documented in \`docs/evals/AGENT-ABLATION.md\`: adding \`onlyConflicts\`, \`query\`, and compact summary headers to \`get_paper_results\` directly eliminates the >100 KB truncation that caused 3 of 6 Full-Graph misses (\`paraguay\`, \`guam\`, \`ipredict\`) on both Haiku and Sonnet.

### 4.4 Calibrated Operational Confidence (Keeping GRADE Non-Probabilistic)

A crucial boundary: **OnCo's clinical reasoning kernel should stay strictly non-probabilistic.** Clinical certainty belongs in qualitative GRADE tiers (\`high\`, \`moderate\`, \`low\`, \`very-low\`), three-valued eligibility (\`applies\`, \`ineligible\`, \`undetermined\`), and honest \`incomparable\` option pairs — never invented posterior probabilities.

Where Novogaia's calibrated confidence *does* belong is in **OnCo's operational pipelines**:

1. **Ingestion & Extraction Triage:** Score every extracted \`PaperResult\` row on observable structural risk features (clean JATS table vs. dense narrative prose, reversed column headers, abstract-vs-table numeric divergence, supplement-only location, multi-denominator table, dual-worker agreement). Calibrate those buckets empirically against gold/audited precision so rows with $\\ge 98\\%$ empirical precision pass straight through deterministic span checks while lower-confidence rows automatically route to a stronger-model reviewer or human audit — the exact operational equivalent of Novogaia routing sub-90% spectra to wet-lab confirmation.
2. **Ask Retrieval Calibration:** Calibrate \`retrieveIds\` / \`ask-compose.ts\` margin scores against held-out precision so Ask knows when to answer directly, when to attach a quantified verification notice, and when to abstain rather than stitch together a low-confidence fallback sentence.

### 4.5 Controlled Model × Effort Head-to-Head Runs & an Open Oncology Benchmark

1. **Same-paper, compute-matched ingestion ablations:** Borrow Novogaia's CASMI retraining protocol to close \`EVAL-COVERAGE-MAP.md\` Gap #6. Run \`claude-sonnet\`, \`gemini-4-neon\`, and \`gpt-6.3-astra\` at both \`medium\` and \`high\` effort on the **exact same 12 gold papers** (and later the sealed extraction holdout) under identical tool budgets, scoring composite accuracy, zero-swap safety, and uncached tokens per verified result side by side.
2. **Publish \`OncoBench-EBM\` (an open, leakage-safe benchmark):** Just as Novogaia is building \`GaiaBench-NP\` with UKRI so the metabolomics community has a clean natural-product benchmark, OnCo already curates some of the hardest real-world oncology evidence traps in existence — arm transpositions (AAML1031), abstract-vs-Results conflicts (NALA, IFM 2009, Guam, Paraguay), shifting denominators (FIREFLY-1, I-PREDICT, Diamond), supersession chains, and cohort overlaps. Releasing a versioned, leakage-audited public split alongside a sealed private holdout gives both OnCo and the broader clinical-AI community a shared, honest yardstick.

---

## 5. A Pragmatic Two-Stage Roadmap

None of this requires pausing Schema V3 backfill or Schema V4 Lean certification — it plugs directly into both:

1. **Near-Term (Low-Cost, High-Signal):**
   - Add provenance/leakage badges (\`sealed-holdout\`, \`open-ratchet\`, \`curated-pair-assisted\`) to \`docs/evals/README.md\` and Explorer's [\`/evals\`](/evals) UI.
   - Add \`onlyConflicts\`, \`query\`, and compact summary headers to MCP \`get_paper_results\` and re-run the 24-task agent ablation.
   - Run a controlled same-paper head-to-head extraction benchmark across model × effort (\`medium\` vs \`high\`) on the 12 gold papers to close Gap #6.
   - Stratify Ask and ablation reports into Class 1 / Class 2 / Class 3 sub-scores.
2. **Medium-Term (Compounding With Schema V3 & V4):**
   - Expand \`ask-holdout-probes.json\` (especially observational and safety) and freeze a 15–20 paper **sealed extraction holdout**.
   - Build a calibrated operational triage scorer for ingestion pools (routing high-risk tables, reversed headers, and supplement leads to stronger-model review) and a calibrated abstention threshold for Ask.
   - Move Ask retrieval onto a unified Schema-V3-typed candidate scorer (canonical endpoints, subgroup ancestry, \`sourceConflict\`, \`supersedes\`, and \`challengeOf\`), and publish a versioned \`OncoBench-EBM\` release.

Yesterday, [\`claude-conjecture-01\`](/blog/claude-conjecture-lean-refutation-audit) showed us how adversarial refutation audits and zero-axiom Lean 4 proofs turn *"nothing contradicted this"* into a machine-checked contract. Today, Novogaia's \`Gaia-ID\` and CASMI 2026 write-up shows the complementary half: **how leakage-audited blind evaluation, difficulty stratification, unified scoring, and calibrated operational confidence turn strong models into a system a scientific team can actually rely on at scale.**
`;
