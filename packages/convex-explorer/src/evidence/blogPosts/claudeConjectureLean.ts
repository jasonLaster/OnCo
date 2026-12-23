export const CLAUDE_CONJECTURE_LEAN_BODY = `Earlier today, Tuomo Kiiskinen (Department of Biomedical Data Science, Stanford University) published [\`yuj1r0/claude-conjecture-01\`](https://github.com/yuj1r0/claude-conjecture-01), an experiment that formally proves an empirical biology conjecture — *Claude Conjecture 01* ("some soil bacteria may read the glutamate codon GAA as a 23rd amino acid") — in **Lean 4.16.0** with zero \`sorry\`s, zero external libraries, and zero axioms.

At first glance, proving an open empirical biology claim inside a theorem prover sounds impossible. The repository is candid about why it works: **the theorem is empty by design.** It does not prove that such a bacterium exists in nature. It proves that *relative to a strictly refutation-only, provenance-audited literature corpus*, no peer-reviewed paper rules out a localized witness — because after 13 isolated web-search agents ran 860 searches and audited 72 DOIs against a four-tier rubric, zero papers met the bar for direct refutation, leaving the compiled corpus empty ($\\mathcal{C}_{\\mathrm{aud}} = []$).

That architecture held an exact mirror up to OnCo. Our reasoning kernel already had strong machinery for recording *support* and *self-limitation* (GRADE downgrades, applicability gaps, automated metadata doubts), but almost no machinery for *adversarial challenge*. When we audited OnCo's live graph through the same lens, we found that **only 467 of 40,609 evidence lines disputed a claim**, **only 9 of 37,818 defeaters were rebutting**, and **83% (2,508 of 3,018) of assertable effect claims — including 437 claims actively argued for by clinical decision options — had never been tested against an independent result or a recorded search for one.**

This report walks through:

1. **What \`claude-conjecture-01\` actually built** — its formalization, Lean 4 architecture, and five-phase multi-agent web-search audit.
2. **How OnCo's reasoning kernel works** and what the adversarial audit exposed as weak.
3. **What we built and shipped** — OnCo's deterministic Refutation Audit.
4. **How this connects to Schema V3 and Translation Waves 5–6** across the argument graph.
5. **What a next-generation Lean-backed OnCo** could do if we bring formal proofs directly into our clinical reasoning engine.

---

## 1. Deep Dive into \`claude-conjecture-01\`

### 1.1 The Biological Target

In *Claude Conjectures* (*Catalog I: Life Sciences, Genome Gazing — Chapter I, Entry I*, Yoon et al., December 2026), the inaugural entry states:

> *"Some soil bacteria may read the glutamate codon GAA as a 23rd amino acid."*

The accompanying specification fixes the proposed mechanism as a seven-part predicate $\\Phi_{\\mathrm{CC01}}(x)$ over bacterial organisms $x$:

| # | Clause | Condition on organism $x$ |
| :--- | :--- | :--- |
| **(1)** | $P_{\\mathrm{taxon}}$ | Belongs to the soil bacterial order *Solirubrobacterales* (Actinomycetota, class Thermoleophilia) |
| **(2)** | $P_{\\mathrm{GAA}}$ | Systematically avoids GAA at catalytic and conserved glutamate positions ($0.03\\text{–}0.3\\%$ vs. $6\\text{–}8\\%$ in relatives) |
| **(3)** | $P_{\\mathrm{tRNA}}$ | Encodes a mature elongated ($\\approx +20\\text{ nt}$, enlarged D-loop) GAA-reading $\\mathrm{tRNA}(\\mathrm{UUC})$ |
| **(4)** | $P_{\\mathrm{enz}}$ | Encodes an auxiliary LeuRS homolog adjacent to a PLP-dependent MetM-like homocysteine-synthase homolog |
| **(5)** | $P_{\\mathrm{Hca}}$ | Synthesizes L-homocysteate ($\\mathrm{C_4H_9NO_5S}$; residue mass $165.010\\text{ Da}$) and charges it onto the elongated $\\mathrm{tRNA}(\\mathrm{UUC})$ |
| **(6)** | $P_{\\mathrm{dec}}$ | Incorporates L-homocysteate at GAA codons via ribosomes assisted by EF-Tu or a variant elongation factor |
| **(7)** | $P_{\\mathrm{GAG}}$ | Continues to decode the synonymous codon GAG as glutamate ($129.043\\text{ Da}$) |

Let $\\mathcal{E}_1$ denote the existence of an organism realizing $\\Phi_{\\mathrm{CC01}}$. Because the conjecture is modal — *"some soil bacteria **may** read GAA as a 23rd amino acid"* — Kiiskinen formalizes the target as $\\mathrm{May}_{\\mathcal{C}_{\\mathrm{aud}}}(\\mathcal{E}_1)$: epistemic possibility relative to an audited literature corpus $\\mathcal{C}_{\\mathrm{aud}}$.

### 1.2 How the Reasoning Was Formalized

Three structural moves reduce an intractable biospheric survey ($\\Omega_{\\mathrm{bio}}$) to a finite, machine-checkable refutation audit:

#### Move 1: Boundary Localization ($\\Psi := \\Phi_{\\mathrm{CC01}} \\wedge \\Sigma$)

Because epistemic possibility is upward closed under entailment, it suffices to certify a *strictly stronger* sub-specification $\\Psi := \\Phi_{\\mathrm{CC01}} \\wedge \\Sigma$, where $\\Sigma = (S_{\\mathrm{pock}}, S_{\\mathrm{occ}}, S_{\\mathrm{deg}})$ fixes a three-part boundary regime:

- **$S_{\\mathrm{pock}}$ (spatial):** an unsampled, uncultured *Solirubrobacterales* micro-lineage occupying a thermally buffered, geothermally warmed liquid-water soil or sediment pocket (such as an unfrozen sub-permafrost talik) beneath Antarctic permafrost.
- **$S_{\\mathrm{occ}}$ (temporal):** intermittent GAA decoding as L-homocysteate during transient physiological states, while either retaining canonical $\\mathrm{tRNA}^{\\mathrm{Glu}}(\\mathrm{UUC})$ or confining expressed GAA sites to transiently induced non-essential transcripts.
- **$S_{\\mathrm{deg}}$ (proteolytic):** L-homocysteate-containing polypeptides fail to attain a stable native fold and are rapidly cleared by intracellular bacterial ATP-dependent proteases (ClpXP, ClpAP, Lon, HslUV, or FtsH).

No clause of $\\Phi_{\\mathrm{CC01}}$ is weakened or dropped. Every organism satisfying $\\Psi$ satisfies $\\Phi_{\\mathrm{CC01}}$ identically.

#### Move 2: Strictly Negative Provenance & Possibility as the Dual of Refutation

Positive plausibility arguments, genomic hints, and un-peer-reviewed preprints are excluded. The audited corpus $\\mathcal{C}_{\\mathrm{aud}}$ admits **exclusively verified peer-reviewed refutations** — papers establishing $b_i = \\mathsf{false}$ for some necessary condition $i \\in \\mathcal{I} = \\{\\mathrm{C1}, \\mathrm{C2}, \\mathrm{C3}, \\mathrm{C4a}, \\mathrm{C4b}, \\mathrm{C5}\\}$, or $b_{\\Psi} = \\mathsf{false}$ jointly.

In \`Core.lean\`, the state space is an eight-coordinate finite Boolean record $\\mathcal{W} := \\{\\mathsf{true}, \\mathsf{false}\\}^8$. No coordinate embeds a modal operator; every coordinate is a plain Boolean state proposition. Structural validity is a ten-conjunct implication coupling $b_{\\Psi}$ to $b_{\\mathcal{E}_1}$ and all six necessary conditions, and coupling $b_{\\mathcal{E}_1}$ directly to the three non-localized biochemical conditions $\\mathcal{I}_{\\mathrm{bio}} = \\{\\mathrm{C3}, \\mathrm{C4a}, \\mathrm{C4b}\\}$:

$$
\\mathrm{Valid}(w) \\;\\equiv\\; \\bigl(b_{\\Psi}(w) = \\mathsf{true} \\to b_{\\mathcal{E}_1}(w) = \\mathsf{true}\\bigr) \\;\\wedge\\; \\bigwedge_{i \\in \\mathcal{I}} \\bigl(b_{\\Psi}(w) = \\mathsf{true} \\to b_i(w) = \\mathsf{true}\\bigr) \\;\\wedge\\; \\bigwedge_{i \\in \\mathcal{I}_{\\mathrm{bio}}} \\bigl(b_{\\mathcal{E}_1}(w) = \\mathsf{true} \\to b_i(w) = \\mathsf{true}\\bigr)
$$

Refutation and epistemic possibility are then defined purely constructively over corpus entries $e = (\\pi_e, h_e)$:

$$
\\mathrm{RefutedBy}(\\mathcal{C}, P) \\;\\equiv\\; \\forall w \\in \\mathcal{W},\\; \\mathrm{Valid}(w) \\to \\bigl(\\forall e \\in \\mathcal{C},\\; h_e(w)\\bigr) \\to \\neg P(w)
$$

$$
\\mathrm{May}_{\\mathcal{C}}(P) \\;\\equiv\\; \\neg \\mathrm{RefutedBy}(\\mathcal{C}, P)
$$

On the finite admissible subspace $\\mathcal{W}_{\\mathcal{C}} := \\{w \\in \\mathcal{W} : \\mathrm{Valid}(w) \\wedge \\forall e \\in \\mathcal{C},\\, h_e(w)\\}$ with any strictly positive measure $\\mu$, $\\mathrm{May}_{\\mathcal{C}}(P)$ is constructively equivalent to $\\mathcal{W}_{\\mathcal{C}} \\cap \\{w : P(w)\\} \\neq \\varnothing$, and hence to $p_\\mu(P \\mid \\mathcal{C}) > 0$.

#### Move 3: Genuine Single-Entry Veto & Constructive Reduction

Four short constructive lemmas in \`Core.lean\` govern the entire proof:

1. **Witness Sufficiency (\`witness_sufficiency\`):** Exhibiting one structurally valid world $w^\\star$ satisfying every corpus constraint and $Q(w^\\star)$ proves $\\mathrm{May}_{\\mathcal{C}}(Q)$.
2. **Upward Closure (\`may_mono\`):** If $\\forall w \\in \\mathcal{W},\\; \\mathrm{Valid}(w) \\to Q(w) \\to P(w)$, then $\\mathrm{May}_{\\mathcal{C}}(Q) \\to \\mathrm{May}_{\\mathcal{C}}(P)$.
3. **Mechanistic Projection (\`full_spec_proj\`):** Any organism realizing $\\mathrm{Witness}_{\\Psi}$ realizes $\\mathrm{FullSpec}$ by left conjunction elimination.
4. **Specialist Veto (\`specialist_veto\`, \`corpus_entry_veto\`):** A single admitted corpus entry asserting $b_i(w) = \\mathsf{false}$ immediately proves $\\neg \\mathrm{May}_{\\mathcal{C}}(b_{\\Psi})$ (and for $i \\in \\mathcal{I}_{\\mathrm{bio}}$, directly proves $\\neg \\mathrm{May}_{\\mathcal{C}}(b_{\\mathcal{E}_1})$).

In \`Main.lean\`, the explicit witness $w^\\star := (\\mathsf{true}, \\dots, \\mathsf{true})$ (\`wAntarctic\`) satisfies \`ValidWorld\` by reflexivity (\`rfl\`). Because the compiled refutation corpus is empty ($\\mathcal{C}_{\\mathrm{aud}} = []$), corpus satisfaction holds vacuously (\`cases he\`), yielding **Theorem A**: $\\mathrm{May}_{\\mathcal{C}_{\\mathrm{aud}}}(\\mathcal{E}_1)$. Two explicit veto sanity theorems (\`veto_if_C1_refuted\` and \`veto_if_C4b_refuted\`) prove that prepending a single refutation record breaks \`May\` immediately.

### 1.3 Tools, Lean 4 Package, and Deterministic Compilation

The formalization toolchain is deliberately self-contained:

- **Lean 4.16.0** (\`lean/lean-toolchain\`), built via \`lake build\` with **zero external dependencies** (no Mathlib).
- **Zero \`sorry\`s and zero axioms:** \`#print axioms\` on all five principal theorems reports \`does not depend on any axioms\` — not even \`propext\`, \`Classical.choice\`, or \`Quot.sound\`.
- **Deterministic offline compiler (\`scripts/compile_corpus.py\`):** Reads \`audit/ledger.json\`, computes its SHA-256 digest (\`f5e773c794dcbad1a2a77ae11634804aff851d1907c71bf7132e02b244b100ac\`), embeds the hash and summary audit counts into \`lean/ClaudeConjecture01/Corpus.lean\`, and emits each admitted record as a typed \`CorpusEntry\` mapping \`target_id\` to \`fun w => w.<field> = false\`.
- **Immediate falsifiability:** Adding a single verified peer-reviewed refutation DOI to \`audit/ledger.json\` and recompiling causes \`wAntarctic_satisfies_corpus\` to fail to compile.

### 1.4 The Internet Search & Five-Phase Multi-Agent Audit

The empirical core of \`claude-conjecture-01\` is a **five-phase multi-agent refutation audit** that populates \`audit/ledger.json\`:

- **Strict isolation & tool enforcement:** **13 isolated read-only \`research\` workers** across **6 distinct roles** ran on an identical model with **\`search_web\` only** and zero local workspace access. Automated transcript inspection (\`audit/blindness_check.json\`) confirmed **13/13 workers executed 0 local workspace tool calls** and performed **860 actual \`search_web\` calls** (475 itemized queries). Every dispatched prompt is archived verbatim and SHA-256 hashed in \`audit/prompts/manifest.json\`.
- **Anti-shortcut protocol:** Discovery workers were explicitly forbidden from exiting early with generic disclaimers (*"absence of evidence is not evidence of absence"*). Each had to run at least 6–10 distinct queries hunting exclusively for peer-reviewed proof of the *negation* (\`NEG-C1\`..\`NEG-C5\`, \`NEG-JOINT\`), state each paper's exact tested scope and exact remaining logical gap, and hand off concrete \`dropped_leads_for_recheck\`.

| Phase | Role (Workers) | Scope | Itemized Queries | Actual Calls | Outcome |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **1** | Clause specialists (6) & generalist (1) | \`NEG-C1\`–\`NEG-C5\`, \`NEG-JOINT\` | 302 | 610 | 56 raw candidates (48 unique DOIs), 28 dropped leads, 3 preprints excluded |
| **2** | Recovery reviewer / "grave digger" (1) | 12 highest-upside dropped leads | 40 | 101 | 30 candidates (24 new DOIs); 0 upgraded to direct proof |
| **3** | Sharded DOI auditors (3) | All 72 unique DOIs (24 each) | 125 | 125 | **71/72** verified peer-reviewed; **1/72** excluded for 1-letter DOI typo (\`FOPGAT\` vs. \`FOPGAS\`) |
| **4** | Terminal adjudicator (1) | 7 targets + 16-item benchmark | 8 | 24 | **0/7** admitted; joint deductive check \`false\` |
| **5** | Blinded grader (1) | Same 16 pairs, metadata stripped | 0 | 0 | **0/16** admitted ($\\max p = 0.03$) |
| **Total** | **6 roles (13 workers)** | — | **475** | **860** | **0/7 admitted; $\\mathcal{C}_{\\mathrm{aud}} = []$** |

Every candidate paper was classified on a **four-tier admissibility rubric**:

1. \`DIRECT_PROOF_OF_NONEXISTENCE\` — proves the universal target across its full stated domain with logical gap \`NONE\`. **Only this tier admits an entry into $\\mathcal{C}_{\\mathrm{aud}}$.**
2. \`SCOPED_NEGATIVE_EVIDENCE\` — proves absence or impossibility only inside a restricted sample, site, taxon, enzyme, temperature, or assay.
3. \`INDIRECT_OR_CONSTRAINT_EVIDENCE\` — establishes a physical, energetic, kinetic, or evolutionary barrier without proving impossibility directly.
4. \`INSUFFICIENT\` — related background or untested question.

On the 16-item benchmark, all four raters (discovery, adjudicator, blinded grader, coordinator) achieved **16/16 (100%) binary agreement** on non-admission. Exact four-tier agreement between adjudicator and blinded grader was **13/16 (81.25%)** ($\\kappa = 0.7108$, linear $\\kappa_w = 0.7091$, quadratic $\\kappa_{w^2} = 0.7073$), and **15/16 (93.75%)** ($\\kappa = 0.8961$) between adjudicator and coordinator. Raw worker JSON outputs were never altered; the coordinator logged **16 conservative downward-only adjustments** (14 downgrades from \`SCOPED\` to \`INDIRECT\`, 1 from \`INDIRECT\` to \`INSUFFICIENT\`, 1 DOI-mismatch exclusion, and **0 upward upgrades**).

### 1.5 What Transfers — and the Core Warning

Kiiskinen's own scope note makes the crucial distinction between **correctness** (machine-checked by Lean) and **adequacy** (whether the formal model faithfully captures reality, which is never machine-checkable). An empty refutation corpus yields no positive evidence that the bacterium exists — it reports only what the search reached.

From this, OnCo took **three concrete mechanisms and one warning**:

- **A genuine veto:** One admitted direct refutation must change a claim's grade and option verdict automatically, without an author wiring it in by hand.
- **A rubric with the gap stated:** A subgroup, neighbouring population, or surrogate endpoint must be recorded *with the exact premise it lacks*, rather than read as a rebuttal or silently dropped.
- **A recorded search:** The negation searched for, queries, dates, hit counts, and papers set aside must stay attached to the claim.
- **The epistemic warning:** *"No open defeater"* reads as strength even when nobody looked. An unsearched claim must be named \`unchallenged\`, never confused with a claim that survived scrutiny.

---

## 2. How OnCo's Reasoning System Works

OnCo is a public oncology reference for patients and carers where every claim requires a primary source. Its live content source of truth lives in Convex, materialized locally and read by a **deterministic, LLM-free reasoning kernel** that puts no numeric probability on belief.

\`\`\`diagram:onco-kernel
\`\`\`

The kernel separates raw published estimates (\`PaperResult\`), population/endpoint bindings (\`Situation\`), \`Cohort\`s (and their \`EnrolmentEnvelope\`s), typed \`Claim\`s (effect, prognosis, rate, safety, absence, practice, translation), \`EvidenceLine\`s, \`Defeater\`s, and \`DecisionModel\`s:

- **Three-valued gaps (\`lineGaps\`, \`eligibilityOf\`):** Populations are described in a controlled vocabulary of dimensions (stage, receptor status, prior treatment, performance status). An omitted dimension stays *open* — never silently treated as a match. Eligibility evaluates to \`applies\`, \`ineligible\`, or \`undetermined\` (naming the minimal missing tests).
- **Automated doubts (\`doubts\`):** Raises methodological objections directly from result metadata — intervals crossing no effect, post hoc subgroups, untested interactions, immature analyses, surrogate endpoints, unblinded assessments, confounded comparisons, superseded data cuts — and now unanswered corpus contradictions.
- **GRADE certainty with a causal ledger (\`gradeClaim\`):** Randomised comparisons start \`high\`; single-arm bodies cap at \`low\`; each GRADE domain (risk of bias, inconsistency, indirectness, imprecision) lowers a tier once when every line in a body carries a concern; a claim is never more certain than its weakest graded premise; every downgrade writes a causal ledger entry.
- **Head-to-head comparison only (\`compareOptions\`, \`tumor-board.ts\`):** Options are ordered only where a head-to-head claim compares them in co-eligible patients. Across 77 decision models, 96% of option pairs (4,654 of 4,825) are left honestly \`incomparable\` rather than ranked across trials.
- **Separate safety gates (\`patient-safety.ts\`):** 95 drug-label and clinical safety gates (\`contraindicated\`, \`hold\`, \`warning\`) act independently of evidence verdicts, and \`unreadFactsFor\` ensures no patient-stated fact is silently dropped.

---

## 3. What the Audit Exposed as Weak in OnCo

> **Correction, 22 December 2026:** At content edition seq 64, 33 claims that the audit read as "no difference" have no determinable direction. The figures below are left as first published.

Measuring OnCo's live graph (38,492 claims at \`68b010fe8\`) through \`claude-conjecture-01\`'s lens exposed a sharp asymmetry: **the graph recorded support and self-limitation, and almost no external challenge.**

| Measure | Count | Reading |
| :--- | ---: | :--- |
| Evidence lines that \`dispute\` a claim | **467** | of 40,609 total evidence lines (**1.1%**) |
| Rebutting defeaters | **9** | of 37,818 total defeaters (**0.02%**); 36,724 rest on a result, mostly the claim's own |
| Effect claims in the graph | **6,643** | — |
| Effect claims with an orientable assertion | **3,018** | 3,625 lack one (2,871 no oriented ratio, 617 non-comparable harm/care endpoint, 137 non-comparative) |
| Assertable claims with **no independent result and no recorded search** (\`unchallenged\`) | **2,508** | **83.1%** of all assertable effect claims |
| Of those \`unchallenged\` claims, actively argued for by a \`DecisionOption\` | **437** | High-priority clinical search queue |
| Direct refuters across the entire corpus | **2** | One known disagreement (**DESKTOP III vs. GOG-0213** in recurrent ovarian cancer), read from both sides and already answered by hand-written defeaters |
| Scoped refuters (54 from independent studies) / Indirect refuters | **198 / 207** | Previously invisible as structured counter-evidence |

Two structural flaws stood out:

1. **Unchallenged looked identical to battle-tested:** A single-trial claim nobody had ever tried to refute showed the same absence of open doubts as a claim that had survived a rigorous search for conflicting trials.
2. **The legacy \`contradictions.ts\` queue was ungraded:** It listed candidate conflicts for human review without checking assigned-group comparison, design parity, or study independence — over-reporting noise while carrying zero formal consequence in the kernel.

---

## 4. What We Built: OnCo's Refutation Audit

We built the refutation audit directly into the kernel (\`src/lib/reasoning/refutation.ts\`), wired it into the schema, doubts, GRADE engine, and option verdicts, added \`scripts/reasoning/refutation-audit.ts\`, and shipped it live to \`fork/main\` and hosted Convex (\`expert-gazelle-103\`).

### 4.1 Reading What a Claim Asserts

The kernel derives each comparative claim's assertion deterministically from its own supporting ratios on its comparison and endpoint:

- **\`difference\` (with side \`below-1\` or \`above-1\`):** A supporting ratio's two-sided CI excludes 1, or (with no CI printed) a two-sided superiority $p < 0.05$.
- **\`no-difference\`:** Every supporting ratio's interval includes 1.
- **Explicit exclusions:** \`not-comparative\`, \`endpoint-not-comparable\`, \`no-oriented-estimate\`, and \`mixed-sides\`.

### 4.2 A Computed Four-Tier Rubric

For every assertable claim, the kernel scans every other result in the corpus on the same comparison and computes its tier from typed bindings — **nobody asserts a tier by hand**:

| Tier | Meaning | Kernel Effect |
| :--- | :--- | :--- |
| **\`direct\`** | Opposes the claim (establishes the opposite side, or holds no effect with a CI wholly disjoint from the claim's CIs) on the same people, comparison, endpoint, and clock, from independent people, by a design and analysis at least as strong. **Gap = none.** | **Triggers veto** unless answered |
| **\`scoped\`** | Contradicts the claim inside a restricted or shifted scope. Every departure is named from 8 typed gaps: \`population\`, \`endpoint\`, \`comparison\`, \`clock\`, \`assay\`, \`same-study\`, \`design\`, \`analysis\`. | Recorded with named gaps; grade unchanged |
| **\`indirect\`** | Opposite finding on a harder endpoint than the claim's (response $\\to$ event $\\to$ death). | Recorded; grade unchanged |
| **\`insufficient\`** | On the claim's comparison and endpoint, compatible with both the claim and no effect. | Counted |

### 4.3 Seven-State Status, Computed Veto, and Recorded Searches

\`challengeOf\` assigns every assertable claim one status:

\`contradicted\` $\\to$ \`answered\` $\\to$ \`qualified\` $\\to$ \`corroborated\` $\\to$ \`unconfirmed\` $\\to$ \`searched\` $\\to$ \`unchallenged\`

An unanswered \`direct\` refuter triggers three computed consequences:

1. **Open doubt:** \`doubts\` raises an open rebutting doubt keyed \`<claim>/<result>/contradicted\`.
2. **GRADE downgrade:** \`gradeClaim\` lowers the claim one tier for inconsistency with a causal ledger entry naming the refuting result.
3. **Verdict block:** \`compareOptions\` refuses to call an option \`supported\` while a claim it argues from (or a premise of one) is contradicted.

Just like \`claude-conjecture-01\`'s Lean proof, the veto is **reversible in data**: citing the result as a \`disputing\` line or adding a \`Defeater\` resting on it answers the contradiction. \`refutation.test.ts\` (37 tests) and \`refutation-audit.ts --check\` hold the published corpus at **zero unanswered contradictions**.

For refuters not yet in the corpus, \`argument-schema.ts\` now carries a \`challenge\` block (\`negation\`, dated \`searches\`, and \`setAside\` papers with their gap). By design, **\`setAside\` forbids the \`direct\` tier** (enforced by live Convex schema validation): a direct refuter cannot be dismissed by assertion — it must be ingested as a quoted, bound \`PaperResult\` so the kernel grades it. After optimizing contrast lookups for mutated graph copies, the entire check adds only **0.9% (6.3 s of 709 s)** to the full \`eval-v4-bias\` suite.

---

## 5. How This Connects to Schema V3 and Ongoing Graph Work

The refutation audit is not an isolated check — it compounds directly with OnCo's **Schema V3** overhaul and **Translation Wave** scaling workstreams currently landing on \`fork/main\`.

\`\`\`diagram:schema-v3-loop
\`\`\`

### Schema V3 Taxonomies (Wave 1B)

Today 617 effect claims are excluded from refutation auditing as \`endpoint-not-comparable\`, and inconsistent subgroup labels weaken cross-study matching. Schema V3 Taxonomies close both gaps:

- **137-row canonical endpoint table:** Unifies 69 legacy v2 codes, 70 argument slugs, and 19 new v3 endpoints with explicit \`directionOfBenefit\` (distinguishing event counts from time-to-event) and \`isSurrogateFor\` links.
- **Expanded group characteristics:** Adds 11 specific subgroup kinds, cutting \`other\` classifications from 46.55% to 17.84% (a **61.7% relative reduction** across 9,933 review decisions).
- **Subgroup ancestry resolution (\`subgroup.containedIn\`):** Audits 13,123 subgroup parent references across 89,490 results so \`same-study\` and \`population\` gap detection operate on typed cohort ancestry.

### Schema V3 Protocol Specifications (Workstream 1D)

When two trials on the same question disagree (like DESKTOP III vs. GOG-0213), the reason often lives in protocol eligibility. Workstream 1D unifies **728 envelope/protocol rows** (plus 40 inline cohort envelopes and 2,303 quotations) into strict \`ProtocolSpecSchema\`:

- **Normative provenance:** Distinguishes \`randomized-protocol\`, \`single-arm-protocol\`, \`observational-cohort\`, \`guideline\`, and \`consensus-vote\` with explicit \`gateStrength\` and \`consensusLevel\`.
- **Typed positivity rules & directional time windows:** Replaces prose cut-offs with machine-readable \`positivityRule\` (\`comparator\`, \`thresholdPercent\`, \`classifiesAs\` — distinguishing OlympiA's ER $\\ge 1\\%$ positive from ASPRIA's $< 10\\%$ negative and ASCENT-05's $\\le 10\\%$ negative) and directional \`timeWindow\` (\`last-dose\` washouts vs. \`completion\` windows).
- **Automated number grounding:** Verified 111/111 quotations on the 10-study pilot against PMC, PubMed, and ClinicalTrials.gov v2.

### Translation Waves & Enrolment-Envelope Translations (Waves 5–6)

Just as \`claude-conjecture-01\` made boundary assumptions explicit via $\\Sigma$, OnCo is promoting hidden protocol exclusions out of side-channel caveats into first-class typed **translation claims**:

- **Waves 5A–5E (Edition 40, 38,375 claims):** Cleared all unbridged absence claims to **0** across all cancer families.
- **Waves 6A–6H (enrolment-envelope hotspots):** Turns protocol exclusions (ECOG 2, age 70+, active CNS metastases, moderate renal impairment CrCl 30–59, reduced LVEF) into typed translation claims that automatically attach an **open \`undercutting\` defeater** citing the exact protocol bound and NCT/PMID. Recent waves have already triaged competing option pairs from **657 $\\to$ 440 open** and envelope hotspots from **326 $\\to$ 160 open**.

### Next: Blinded Multi-Agent Refutation Search Waves & Explorer Surfacing

With the kernel audit live, two immediate follow-ons close the loop:

1. **Running the 437-claim refutation search queue:** Executing the five-step blinded search procedure (isolated searchers, Crossref/Europe PMC verification, blinded second-reader grading, downward-only coordinator review) starting at the top of \`refutation-audit.ts --queue\` (\`mher2-climb-os\`, \`mher2-active-os\`, \`mhrpos-alpelisib-pfs\`).
2. **Surfacing challenge status on [onco.jlast.io](/claims):** Showing each claim's \`challengeOf\` status and recorded searches directly on Explorer claim pages so readers can see whether anyone has tried to refute a claim.

---

## 6. Toward a Next-Generation OnCo: Incorporating Lean 4 Proofs into the Reasoning Engine

Our first step was borrowing the *method* of \`claude-conjecture-01\` (veto, gap-stated rubric, recorded search) and implementing it in TypeScript. The deeper question is: **what becomes possible if a next-generation OnCo incorporates Lean 4 proofs directly into the reasoning engine itself?**

### What Lean Can — and Cannot — Certify in Clinical Oncology

First, the same epistemic boundary applies. Lean will never prove that a drug extends survival in nature, and it cannot check clinical *adequacy* (whether a formal model captures every nuance of a patient's bedside history). What Lean *can* certify with zero-axiom mathematical certainty is **kernel soundness and derivation integrity**: that every published certainty grade, eligibility verdict, safety hold, transferability composition, and option dominance relation follows strictly from the cited evidence records, typed rules, and audited refutation ledger — with zero silent shortcuts or implementation bugs.

### Five Capabilities a Lean-Backed OnCo Unlocks

#### 1. Machine-Checked Kernel Invariants (Zero Spec Drift)

Today, OnCo's 11 kernel invariants (weakest premise, no cross-trial ranking, three-valued \`unknown\` semantics, renaming invariance, safety/evidence separation, no unread patient facts) are enforced by Vitest tests and large mutation evaluations (\`eval-v4-bias\`). Those check thousands of sampled mutations, not the entire space of graphs and patient situations.

Formalizing the core reasoning rules in Lean 4 turns sampled tests into **universal theorems** over *every* possible graph $G$ and *every* patient situation $s$:

$$
\\forall G,\\; \\forall s,\\; \\forall o_1, o_2:\\; \\mathrm{Dominates}(G, s, o_1, o_2) \\to \\mathrm{HeadToHead}(G, s, o_1, o_2)
$$

$$
\\forall G,\\; \\forall c,\\; \\forall p \\in \\mathrm{Premises}(c):\\; \\mathrm{Grade}(G, c) \\le \\mathrm{Grade}(G, p)
$$

$$
\\forall G,\\; \\forall s,\\; \\forall d \\in \\mathrm{Stated}(s):\\; d \\in \\mathrm{ReadByOptions}(G, s) \\;\\vee\\; d \\in \\mathrm{SafetyGates}(G, s) \\;\\vee\\; d \\in \\mathrm{UnreadFacts}(G, s)
$$

If a future refactor accidentally introduces a cross-trial ranking leak or drops a patient-stated biomarker, the proof fails to compile before a single line ships.

#### 2. Edition-Level Compile-Time Refutation Certificates

Mirroring \`claude-conjecture-01\`'s \`compile_corpus.py\` $\\to$ \`Corpus.lean\`, every Convex edition cut (pinned by \`convex-edition.lock.json\`) can deterministically compile its decision-linked claims, \`Defeater\`s, and audited refutation ledger into a Lean certificate bound by SHA-256 to the edition manifest.

An edition **literally fails to compile** if:
- Any \`supported\` decision option depends on a claim (or premise) with an unanswered \`direct\` refuter.
- Any \`translation\` claim has an unbridged dimension gap or an illegal scale transport.
- Any \`supersedes\` chain contains a cycle, cross-cohort jump, or stale citation.

Instead of trusting that a CI script ran the right subset of checks, every published edition carries a zero-axiom Lean build receipt.

#### 3. Proof-Carrying Clinical Recommendations

Today, OnCo's tumour board returns a structured verdict (\`supported\`, \`contested\`, \`undetermined\`, strata, safety alerts) alongside a lineage trace. In a Lean-backed engine, each patient evaluation can emit a compact, self-contained **proof term** tying together:

- the patient's stated \`Situation\` $s$,
- the matched \`ProtocolSpec\` eligibility gates and \`SAFETY_GATES\`,
- the GRADE downgrade ledger for every cited claim, and
- the SHA-256 digest of the audited refutation corpus $\\mathcal{C}_{\\mathrm{aud}}$.

Any external hospital EHR, clinical-trial matching service, regulatory reviewer, or third-party agent can run a tiny standalone Lean kernel offline — without trusting OnCo's servers or any LLM — to verify that the recommendation is deductively sound relative to the cited edition.

#### 4. Formal Minimal-Cut and Counterfactual Proofs

Today, \`minimalMissingDimensions\` and \`whatIfFails\` / \`whatIfResolved\` work by enumerating or mutating graph copies in TypeScript. In a Lean-formalized decision lattice, those become **provable optimality and necessity certificates**:

- **Minimal diagnostic workup:** Proving that a set of pending tests $M$ is strictly minimal — no proper subset $M' \\subsetneq M$ can settle eligibility from \`undetermined\` to \`applies\` or \`ineligible\`.
- **Invariance under unknowns:** Proving that an option's verdict or stratum is *invariant* across all valid completions of an unmeasured dimension, telling clinicians when an extra test will not change the decision.
- **Assumption sensitivity:** Proving the exact set of \`DecisionOption\`s whose \`supported\` status collapses if a single typed transferability assumption (e.g., \`effect-homogeneity\` for ECOG 2 or active CNS metastases) is falsified.

#### 5. Verified Schema V3 Boundary & Composition Algebra

As Schema V3 replaces prose eligibility with typed \`ProtocolSpec\`s (biomarker positivity rules, directional therapy washouts, organ thresholds, and 137 canonical endpoints with \`directionOfBenefit\` and \`isSurrogateFor\`), Lean can statically verify the entire **composition and transfer algebra**:

- **Scale legality:** Proving that an absolute survival difference can never be transported across a bridge that carries only \`relative-effect\` or \`direction-only\`.
- **Envelope subsumption:** Proving whether trial cohort $A$'s protocol bounds strictly enclose a patient's stated fitness and organ profile, or outputting the exact violated predicate.
- **Covariate non-double-counting:** Proving that composed estimates never multiply two hazard ratios whose underlying multivariable models already adjust for overlapping covariates.

### A Pragmatic Two-Layer Roadmap

Incorporating Lean 4 does **not** require rewriting OnCo in Lean:

1. **Layer 1 — Zero-Dependency Edition Certificate Checker (Near-Term):** Keep TypeScript + Convex as the fast runtime, and add a small standalone Lean 4 package (modeled directly on \`claude-conjecture-01\`'s ~170-line \`Core.lean\`) that compiles exported decision models, GRADE ledgers, and the refutation audit ledger on every edition cut, certifying zero unanswered direct refuters and sound option verdicts.
2. **Layer 2 — Formalized Eligibility, GRADE, and Transferability Core (Medium-Term):** Formalize the three-valued \`Situation\` lattice, \`ProtocolSpec\` positivity/window rules, GRADE/veto semantics, and scale-legality rules in Lean 4, validated against the TypeScript kernel via differential testing — and eventually compiled to WebAssembly for browser-side proof verification.

\`claude-conjecture-01\` demonstrated that pairing **adversarial, provenance-audited multi-agent retrieval** with a **zero-axiom Lean 4 kernel** turns "we didn't find anything against this" from a vague reassurance into a transparent, falsifiable, machine-checked contract. Bringing that same contract to clinical oncology — where every unchallenged claim and hidden eligibility boundary matters to real patients — is the natural next step for OnCo.
`;
