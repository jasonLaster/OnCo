export const SCHEMA_V3_LEAN_FOLLOWUP_BODY = `In [our previous post](/blog/claude-conjecture-lean-refutation-audit), we borrowed the structure of \`claude-conjecture-01\` to build a deterministic refutation audit into OnCo's reasoning kernel. That piece ended with two open bets: unifying the corpus around Schema v3 so cross-study checks have typed inputs to read, and testing whether Lean 4 can verify derivations over OnCo's argument graph rather than leaving every invariant to sampled unit tests.

Over the following two days we built both, ran the first backfill and trial-spec pipelines, tried a cheaper way to search the 437-claim refutation queue, and tested a small Lean 4 proof of eligibility monotonicity. Several parts worked cleanly. Others missed their targets or exposed limits that were not obvious on paper.

This follow-up reports what we shipped, what stayed experimental, and what did not work:

1. **Schema v3 in production and a paired evaluation that failed its pass rule.**
2. **Backfilling v3 fields across 1,718 papers**, where most stored values remain inferred and hidden from readers.
3. **Scripted trial protocol specs**, which are still partial, gated, and not yet served to readers.
4. **Advisory Lean 4 argument certificates (v1 to v2)** checking rules R1 to R11 across all 77 decision models, alongside an independent Python checker.
5. **A scratch Lean 4 eligibility probe** that matched TypeScript on 16,896 synthetic checks and exposed why naive field-addition monotonicity is false.
6. **A first search experiment on the 437-claim queue**, where paper maps failed to find contrary studies and no tested claim was contradicted on its own terms.
7. **An aside on how we coordinate all of this:** workstream managers, milestone tracking, and the portfolio view at [/ops/workstreams](/ops/workstreams).

---

## 1. Schema v3: One Shape Across Surfaces, and a Paired Eval Miss

The goal of Schema v3 was to stop maintaining separate ad hoc representations of paper results, trial eligibility, and decision-relevant gates across the codebase. Three typed shapes now sit at the centre:

- **[Paper results](https://github.com/jasonLaster/OnCo/blob/main/src/lib/paper-results-v3.ts):** merges stored results, reviewed interactions, rule-derived timing fields, and audited backfill sidecars into one canonical document per paper.
- **[Protocol specifications](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/protocol-spec.ts):** typed eligibility criteria, biomarker positivity rules, directional therapy washouts, and organ-function bounds.
- **[Decision gates](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/decision-gate.ts):** pivotal protocol or situation conditions attached to claims that can flip a decision branch.

Those shapes are now read by three consumers: [corpus consistency evaluations](https://github.com/jasonLaster/OnCo/blob/main/scripts/reasoning/eval-corpus-consistency.ts), [production Ask](https://github.com/jasonLaster/OnCo/blob/main/src/lib/ask-result-registries.ts), and the [Explorer](https://github.com/jasonLaster/OnCo/blob/main/packages/convex-mirror/src/explorer-sync.ts). During the hosted sync to prod, 11,742 ordinal result keys were migrated to content IDs with zero conflicts, bringing six-kind index parity from 71 legacy slice differences to 0 across 178,215 rows, and publishing 61,644 stored facet signatures across 2,925 PMIDs plus 749 protocol summaries across 711 trials.

### Where the paired evaluation failed

Before calling Schema v3 done, we ran a paired before-and-after evaluation across 100 clinical questions spanning three difficulty tiers (\`core\`, \`complex\`, and \`briefs\`). Each question was run under two tool configurations (an ablation comparing how much structured context the model gets): an \`entities\` arm that can only read summary records, and a \`full-graph\` arm that can also traverse typed claims, evidence lines, and defeaters. Dropping five pre-existing quirk cases from both sides gave a 90-row headline comparison with a pre-declared pass rule: pooled change $\\Delta \\ge -5$ and no individual cell below $-2$.

**The run failed both floors.**

| Suite | Arm | $n$ | Before pass | After pass | $\\Delta$ |
| :--- | :--- | ---: | ---: | ---: | ---: |
| \`core\` | \`entities\` | 20 | 8/20 | 7/20 | $-1$ |
| \`core\` | \`full-graph\` | 20 | 8/20 | 5/20 | $-3$ |
| \`complex\` | \`entities\` | 16 | 2/16 | 1/16 | $-1$ |
| \`complex\` | \`full-graph\` | 16 | 10/16 | 9/16 | $-1$ |
| \`briefs\` | \`entities\` | 9 | 7/9 | 7/9 | $0$ |
| \`briefs\` | \`full-graph\` | 9 | 8/9 | 7/9 | $-1$ |
| **Headline total** | | **90** | **43/90** | **36/90** | **$-7$** |

Across the full 100 rows (as-run and re-scored under the constant tip grader), pass counts dropped from 46/100 to 40/100 ($\\Delta = -6$). Repeating \`core\` full-graph gave 5/20 again. Of the three flagship acceptance targets, the seizure case moved from fail to pass, while both arms of the adjuvant immunotherapy rechallenge case still failed.

Diagnosing all 10 pass-to-fail flips showed two different lessons:

1. **Six flips were grading artefacts, and four were real answer defects without an identified schema regression.** Two were label-distance regex failures where a markdown table separated a ratio from its header by more than 50 characters; three were citation allowlist rejections on real PMIDs or NCTs visible in search results; one matched a negated phrase ("rather than as independent confirmation"). The remaining four were real omissions or wrong source selections, though none traced to a Schema v3 data change between the before and after snapshots.
2. **Schema validation did not guarantee retrieval wiring.** Inspecting the tool paths showed that neither eval arm could actually reach the new flagship \`ProtocolSpec\` records, and the serialised argument graph had zero claims with non-empty \`decisionGates\`. Exporting typed gates alongside claims was not enough; they were never attached to the claims returned by the tools.

The recorded FAIL stands. We tightened the strict offline grader rule afterwards (an off-list ID counts only when the model explicitly requested that study, lifting \`core\` after-pass from 14/48 to 19/48 in offline regrading), but the larger lesson was operational: a schema migration is only real once the retrieval tools return the new fields and an end-to-end eval proves readers use them.

---

## 2. Backfilling Schema v3 Fields: Small Visible Gains and Many Inferred Values

Schema v3 defines rich metadata on every paper result, but most of the 3,479 papers already in OnCo were extracted before those fields existed. To fill them without trusting a single model pass, we built a [repeatable backfill pipeline](https://github.com/jasonLaster/OnCo/tree/main/scripts/v3-backfill) (documented under [Ingestion and backfill](/docs/ingestion)):

1. **Prepare:** render clean text from PubMed Central JATS XML and list empty v3 fields for each paper.
2. **Read:** one pass per paper with Mistral 5 Flash at low reasoning effort, returning verbatim quotes and candidate values.
3. **Check:** deterministic XML verification drops any value whose quote or table header does not literally appear in the source.
4. **Audit:** Claude Sonnet 5.6 at medium effort independently grades every accepted value against the paper. Any value graded as a serious error, or left ungraded by a failed batch request, is excluded.

We also enforce a strict visibility boundary in the [per-paper sidecars](https://github.com/jasonLaster/OnCo/tree/main/src/data/v3-backfill): **only \`quoted\` values are applied and shown to readers. Values marked \`inferred\` stay stored in the sidecar file and are not applied.**

Across 3,479 papers (0 conversion failures), comparing prod before the backfill (21 December) against prod after, the backfill produced **69,352 stored sidecar values across 1,718 paper files**: **25,294 quoted** and **44,058 inferred** (43,213 of those inferred values would fill an empty cell if applied, but remain hidden). Readers currently see 13,613 of 13,853 quoted field values plus 11,441 of 11,441 quoted baseline rows across 1,086 papers.

| Field | What it captures | Denominator | Before | Visible in prod | Quoted sidecar | Rule fill | Inferred only (not shown) |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| Analysis set | Which patients were counted (e.g. intention-to-treat, safety, per-protocol) | 87,374 analyses | 32.2% | 33.5% | 1,153 | 0 | 7,627 |
| Follow-up | Median or stated follow-up duration for that readout | 87,374 analyses | 8.9% | 11.0% | 1,790 | 0 | 2,124 |
| Maturity | Event count or fraction of planned events reached (interim vs. final) | 87,374 analyses | 2.8% | 4.7% | 1,639 | 0 | 2,843 |
| Time origin | When the time-to-event clock started (e.g. randomisation, surgery, treatment start) | 87,374 analyses | 28.9% | 31.2% | 1,794 | 198 | 3,452 |
| Data cutoff | Exact calendar date the trial database was locked for that analysis | 87,374 analyses | 0.0% | 3.4% | 2,960 | 0 | 12,439 |
| Subgroup timing | Whether a subgroup was defined from baseline or post-baseline features | 24,539 families | 0.0% | 29.1% | 2,494 | 4,635 | 6,109 |
| Formed before/after randomisation | Whether subgroup membership was fixed before treatment assignment | 24,539 families | 28.1% | 30.0% | 171 | 293 | 3,672 |
| Prespecified | Whether the subgroup analysis was planned in the protocol or post hoc | 24,539 families | 20.4% | 22.5% | 519 | 0 | 1,229 |
| Multiplicity | Whether subgroup p-values or intervals were adjusted for multiple testing | 24,539 families | 0.0% | 4.5% | 1,093 | 0 | 498 |
| Stratification factor | Whether randomisation was stratified on this subgroup variable | 24,539 families | 0.0% | 0.0% | 0 | 0 | 3,220 |
| Papers with baseline rows | Structured Table 1 patient characteristics extracted per treatment arm | 3,479 papers | 0.0% (1) | 8.7% (301) | 300 | 0 | - |
| Subgroup parent resolved | Link from a subgroup result back to the parent cohort it sits inside | 24,527 results | 39.3% | 42.6% | 0 | 809 | - |
| Group linked to arm or drugs | Link from a reported group label to its canonical trial arm or drugs | 25,246 groups | 13.9% | 14.6% | 0 | 179 | - |

Two honest observations stand out from this census:

- **Most visible gains are small.** Aside from subgroup timing (which jumped from 0.0% to 29.1%, mostly through 4,635 deterministic rule fills) and baseline arm tables (1 paper to 301), most fields moved by only one to three percentage points. Endpoint code (54.9%), analysis role (41.9%), and selection method (0.2%) barely changed.
- **Strict quoting catches real extraction bugs, at the cost of coverage.** Across audit rounds we had to remove and gate whole error classes: 50 quoted values placed on the wrong kind of endpoint, 15 whole-cohort values mistakenly attached to subgroup levels, and 5 wrong time origins. Leaving 44,058 inferred values unapplied keeps precision high, but means the refutation rubric still faces large blank regions where a missing field cannot yet distinguish "not stated in the paper" from "not extracted yet".

---

## 3. Trial Protocol Specs: Partial, Gated, and Not Served Yet

To populate \`ProtocolSpec\` and \`DecisionGate\` beyond hand-authored flagships, we built a separate [scripted pipeline](https://github.com/jasonLaster/OnCo/tree/main/scripts/trial-specs). [Deterministic code](https://github.com/jasonLaster/OnCo/blob/main/scripts/trial-specs/limits.ts) copies whole eligibility criteria from ClinicalTrials.gov records when a trial's criteria apply uniformly across arms; [a model reader](https://github.com/jasonLaster/OnCo/blob/main/scripts/trial-specs/extract.ts) extracts typed organ, biomarker, stage, and washout bounds from the registry record and one linked paper; [narrowing gates](https://github.com/jasonLaster/OnCo/blob/main/scripts/trial-specs/narrows.ts) drop values that omit exceptions or reverse polarity; and [Claude Sonnet 5.6](https://github.com/jasonLaster/OnCo/blob/main/scripts/trial-specs/grade.ts) audits every model-read value plus a sample of code-copied values against a **2% serious-error (P1) stop rule**.

Across three waves so far, the pipeline has processed **1,130 trials** (Wave 1: 250, Wave 2: 500, Wave 3: partial 380 of 1,000 before pausing partway through):

| Wave | Trials read (specs) | Code-copied P1 (frozen gates) | Model-read P1 (frozen gates) | Status |
| :--- | :--- | ---: | ---: | :--- |
| Wave 1 | 250 (248) | 24/3,429 (0.70%) | 52/1,491 (3.49%) | Model-read held; released only after gates + recheck |
| Wave 2 | 500 (482) | 70/6,775 (1.03%) | 68/2,644 (2.57%) | Model-read held; reader switched to high effort |
| Wave 3 (partial) | 380 of 1,000 (375) | 73/5,433 (1.34%) | 25/1,934 (1.29%) | Overall under 2%, but paper-quoted model values at 7/306 (2.29%) remain held |

What worked: copying clean registry criteria by code stayed safely under the 2% P1 ceiling across all three waves, and switching the reader to higher reasoning effort plus adding narrowing gates brought overall model-read P1 down from 3.49% in Wave 1 and 2.57% in Wave 2 to 1.29% in Wave 3.

What did not work yet:

- **Paper-quoted model values remain above the 2% bar** (7/306, or 2.29% in Wave 3), so they are held out of landable outputs across all waves until gated and re-measured.
- **Single-pass audits understate errors.** Re-running the medium-effort auditor on 50 Wave 1 trials with known P1s re-found only 46 of 63 (73%), and the union of three audit runs reached 68.
- **None of these scripted specs are in prod or served to readers.** They remain staged outside the repository while Wave 3 finishes and paper-quoted values are brought under the stop rule.

---

## 4. Formal Reasoning in Lean 4: Advisory Argument Certificates (v1 to v2)

In our previous post, we sketched a two-layer Lean roadmap. Before writing code, we drew a clean boundary between two tracks:

- **Schema v3 (refutation track)** owns *what a refutation is*: typed assertions, search records, and the rubric rules in the kernel.
- **Schema v4 (Lean track)** owns *whether conclusions follow from records*: the formal contract, the Lean package and soundness proofs, an independent second checker, and CI receipts.

The contract ([v1](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/CONTRACT-v1.md) and [v2](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/CONTRACT-v2.md)) is the interface between them. If someone changes a kernel rule without updating the contract and Lean checker, the certificate fails as an intended tripwire.

\`\`\`diagram:lean-cert-pipeline
\`\`\`

### v1: One-slice proof to CI

First, we built a [self-contained Lean 4.37.1 package](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/lean/OncoCert/Core.lean) (277 lines, zero Mathlib) with a formal soundness theorem (\`check_sound\`), no \`sorry\`, and no \`native_decide\`. Alongside it, a separate worker wrote an [independent Python checker](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/checker2/check.py) (1,234 lines) from the one-page contract alone.

Rules **R1 to R6** verify:

- **R1 to R3 (refuter tier, answered, contradicted):** recomputed from each refuter's \`harder\` flag, gap list, \`disputes\` lines, and defeater bases.
- **R4 (kernel agreement):** Lean's recomputed answered flags and contradiction status match the kernel on every claim.
- **R5 (supported-option veto):** no option marked \`supported\` on any \`appliesTo\` branch argues from a contradicted claim, directly or through transitive premises.
- **R6 (weakest graded premise):** no graded claim outranks a direct graded premise (an \`untested\` premise places no constraint).

On the live decision graph, we ran all three checkers (Lean, TypeScript, and the independent Python checker) across all **77 decision models** (1,379 claims, 77 premise edges, 1,091 defeaters, 837 options, and 1,010 \`appliesTo\` branches) plus **16 mutation files** (10 edits to a live graph copy where the kernel reran, and 6 tampered exports where the kernel's output was altered afterwards).

All three checkers agreed on every single model (77/77) and every single mutation (16/16), certifying all 77 models in **81 seconds** (about 1 second per model). The kernel moved correctly on every graph edit, and the certificate caught every tampered export that the live refutation gate cannot see: forcing a contradicted option back to \`supported\`, faking an answered refuter, hiding a veto through a premise, grading a claim above four graded premises, and stripping a refuter's gap.

### v2: Ledger arithmetic, full support, dominance, and acyclicity

The second revision extended the contract and added [\`OncoCert/Derivation.lean\`](https://github.com/jasonLaster/OnCo/blob/main/scripts/certificate/lean/OncoCert/Derivation.lean) (82 lines), covering rules **R7 to R11**:

$$
\\mathrm{Derived}(m, d) \\;\\equiv\\; \\mathrm{checkLedgers}(m, d) \\;\\wedge\\; \\mathrm{checkSearch}(m, d) \\;\\wedge\\; \\mathrm{checkSupport}(m, d) \\;\\wedge\\; \\mathrm{checkDominance}(m, d) \\;\\wedge\\; \\forall i,\\; \\neg \\mathrm{CutPath}(d, i, i)
$$

- **R7 (ledger arithmetic):** every claim's tier equals \`start\` minus the sum of its nonnegative downgrade \`steps\`, floored at \`very-low\` (and an \`untested\` start must stay \`untested\` with zero steps).
- **R8 (search invariance on this edition):** regrading in a separate graph with recorded searches removed yields the exact same tier for every claim.
- **R9 (both directions of \`supported\`):** a branch is \`supported\` if and only if eligibility is \`applies\`, the strongest argument for and strongest effect argument for are each at least \`moderate\`, the strongest argument against is strictly weaker, the open defeater count is zero, and the supporting premise closure contains no contradicted claim.
- **R10 (dominance witnesses):** every dominance edge $(a, b)$ is backed by a head-to-head comparison containing at least one effect claim cited by one of the two options.
- **R11 (acyclic supersession):** across an edition-wide table of \`supersedes\` links, every predecessor sits at a strictly earlier index. Lean's theorem \`cuts_acyclic\` proves by induction on \`CutPath\` that every nonempty path strictly increases index, ruling out cycles.

### Exact limits of the certificate

Being precise about what Lean actually proves here matters as much as the proof itself:

- **It is advisory, not a release gate.** [The argument-certificate workflow](https://github.com/jasonLaster/OnCo/blob/main/.github/workflows/argument-certificate.yml) runs with read-only access on changes to the edition lock, reasoning code, or certificate scripts. There is no automatic promotion to a blocking gate.
- **It proves derivation consistency, not clinical truth.** The certificate shows that grades and verdicts follow from the exported records under rules R1 to R11. It cannot prove that the underlying paper extraction is accurate, that a literature search was complete, or that a trial applies to a real patient.
- **Trust remains in the exporter and toolchain.** Lean receives the gap list, harder-endpoint flag, eligibility result, and open-defeater count from the TypeScript exporter rather than recomputing gaps from raw populations, endpoints, and clocks. SHA-256 hashing happens outside Lean, and the receipt writer permits three standard axioms (\`propext\`, \`Classical.choice\`, \`Quot.sound\`) rather than zero axioms.
- **Real data barely exercises the veto yet.** Across the 77 decision-model exports in prod, there was only **1 direct refuter** (and it was already answered), alongside 56 scoped and 1 indirect refuter. Until search waves ingest new conflicting trials, the mutation suite carries the test of the veto.

---

## 5. Layer 2 Scratch Probe: Eligibility Under Refinement

To test whether Layer 2 (formalising the clinical rules themselves) is practical, we ran a one-day scratch experiment with no change to the public site, clinical kernel, or edition certificate.

In the Lean model, each patient dimension is represented as a finite list of admitted values (an omitted dimension admits its whole domain, including an unclassified sentinel when non-exhaustive). A branch is a conjunction of restrictions and a rule is a disjunction of branches: a branch \`applies\` when every restriction contains all admitted values, is \`ineligible\` when some restriction is disjoint, and stays \`undetermined\` otherwise.

Lean 4.37.1 checked three theorems without \`sorry\` (using \`propext\` and \`Quot.sound\` for stability, plus \`Classical.choice\` for the other two):

- **\`rejectionWitness\`:** an \`ineligible\` rule has a disjoint dimension on every branch.
- **\`possible\`:** one branch that overlaps every restricted dimension prevents rejection (a missing fact alone cannot exclude someone).
- **\`stable\`:** replacing each admitted set with any nonempty subset preserves both \`applies\` and \`ineligible\`, while \`undetermined\` may resolve in either direction.

To check alignment with the real TypeScript kernel, we enumerated all combinations of \`receptorStatus\` and \`residualNodes\` (32 patient situations $\\times$ 528 single-branch and two-branch rules = **16,896 checks**) and compared Lean's answers against [\`eligibilityOf\`](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/decision.ts). The result: **6,667 \`applies\`, 8,243 \`undetermined\`, and 1,986 \`ineligible\`, with zero mismatches.**

### What broke the naive theorem

The probe also surfaced an important negative result: **monotonicity under raw field addition is false for the live kernel.**

In [the decision kernel](https://github.com/jasonLaster/OnCo/blob/main/src/lib/reasoning/decision.ts), a low-risk gestational trophoblastic neoplasia (GTN) rule intentionally skips the stage restriction when \`clinicalStage\` is omitted. Testing a schema-parsed untreated low-risk GTN situation against stages I to III produced:

- \`clinicalStage\` omitted $\\to$ \`applies\`
- \`clinicalStage = I\` $\\to$ \`applies\`
- \`clinicalStage = IV\` $\\to$ \`ineligible\`
- \`clinicalStage = I or IV\` $\\to$ \`undetermined\`

Adding a raw field (\`IV\`) flipped \`applies\` to \`ineligible\`, because stage IV conflicts with what the omitted-stage rule had accepted implicitly. That matches [the GTN decision test](https://github.com/jasonLaster/OnCo/blob/main/src/data/reasoning/gtn-treatment/decision.test.ts), so it is not a bug in the kernel. It does mean that any future Layer 2 proof must either keep the theorem at the normalised admitted-set boundary or make implicit defaults explicit before checking refinement.

---

## 6. First Experiment on the 437-Claim Refutation Queue

Our first post left a concrete queue: **437 unchallenged decision-linked effect claims** with no independent opposing result and no recorded search. Grouping those 437 claims by treatment, control, and cancer revealed **275 distinct comparisons**, so searching per comparison avoids 1.6x duplicate work.

Instead of running one frontier research agent per claim, we tested a three-stage pipeline: free PubMed lookups (plus cheap Haiku query expansion) to fetch up to 60 candidate abstracts, a cheap abstract reader (Mistral 5 Flash in 30-abstract batches) to flag candidates, and Opus 5.6 to grade only the shortlist. We compared that pipeline head-to-head against a Sonnet worker running its own web search on **12 unseen comparisons** (not used during tuning):

| Measure (12 unseen comparisons) | Pipeline (PubMed + Mistral 5 Flash + Opus grader) | Sonnet worker (own web search) |
| :--- | ---: | ---: |
| Useful results found (of 55 union) | 37 (67%) | 39 (71%) |
| Randomised or pooled evidence only (of 40) | 30 | 29 |
| Share of flagged candidates graded useful | 43% | 71% |

Three findings stood out, two of them negative:

1. **No tested claim was contradicted on its own terms.** Almost every useful find was a near neighbour, such as a different drug in the same class failing in the same disease, rather than a direct refutation of the claim's exact comparison.
2. **Search depth, not abstract reading, was the bottleneck.** Only 21 of the 55 useful results were found by both methods. Every single one of the 18 results that only the Sonnet worker found was never placed in front of the abstract reader at all: 5 sat between ranks 61 and 150 on the PubMed candidate list, and most of the rest were retrospective or very recent papers.
3. **Existing paper maps did not work for finding contrary studies.** Testing 30 graded author-stated conflict pairs ("our result conflicts with study X") yielded only 6 useful results and **0 of 13** on queued claims; testing 50 graded "no significant difference" pairs on the same drug and cancer yielded only 4 useful results. Where paper maps *did* look useful was a different job entirely: checking a claim against its own paper for an unmentioned missed primary endpoint. Code checked 1,632 claims and flagged 42 from 28 papers; reading 16 of those turned up about 5 worth fixing (such as \`aml-morpho-rfs-detected\`, which reports a subgroup favouring gilteritinib without noting that the overall primary endpoint narrowly missed at $P = 0.0518$, and \`p51-ino-pfs\`, which reports progression benefit without noting that overall survival missed its planned threshold).

### Limits of the search experiment

These numbers are directional, not a finished benchmark:

- **Twelve comparisons is a small sample.** A gap of 37 against 39 is a tie.
- **One model grader, no human check.** "Useful" is a single Opus 5.6 grader's reading of abstracts (blinded to which method found each paper). Every decimal figure it cited appeared in the abstract, but no human has audited the grades.
- **True recall is lower for both methods.** The 55-result denominator is only what the two methods found between them; studies both missed are not counted.

---

## 7. Aside: Tracking Parallel Work with Workstream Managers and the Portfolio App

Running Schema v3 unification, corpus backfills, scripted trial specs, Lean certificates, and refutation search experiments at the same time creates a coordination problem of its own: it is easy for one track to quietly drift, drop a failed check, or duplicate another track's scope.

To keep parallel work legible, we split the project into **10 public workstreams** (\`schema\`, \`translation\`, \`ingestion\`, \`evals\`, \`reasoning\`, \`explorer\`, \`marketing\`, \`research\`, \`ops\`, and \`schema4\`), each owned by a workstream manager and coordinated by a portfolio manager:

- **Explicit problem, goals, and non-goals:** Every workstream carries a short problem statement, concrete measures for each goal, and explicit exclusions. That is how Schema v3 kept corpus-wide backfill out of its initial finish line, and how Schema v4 was rescoped cleanly to formal argument modelling in Lean once the paper-read fields moved to the backfill and refutation tracks.
- **Honest milestone accounting:** Active workstreams track milestone counts and remaining work estimates (measured in active wall-clock hours, with missing estimates left explicitly unknown rather than turned into a guessed completion date). Failures stay visible in the record: the Schema v3 goal measure records the missed before-and-after evaluation verbatim rather than burying it.
- **A reviewed public surface at [/ops/workstreams](/ops/workstreams):** [A local generator](https://github.com/jasonLaster/OnCo/blob/main/scripts/ops/publish_workstreams.py) reads the local portfolio state and compiles a [static snapshot](https://github.com/jasonLaster/OnCo/blob/main/packages/convex-explorer/src/ops/workstreams.generated.ts) into the Explorer build with no extra runtime query or API. It never copies raw operational records wholesale: an automated privacy check blocks internal notes, and any change to public wording requires a local review sign-off before it can be written.

The setup has clear limits today. Detailed milestone files are only wired for three workstreams (\`schema\`, \`translation\`, and \`ingestion\`); newer tracks like \`schema4\` still appear without milestone counts, and the public snapshot only updates when the portfolio manager publishes a refresh. Even so, forcing each parallel track to state its finish line, its exclusions, and its unresolved misses in one place has made it much harder to confuse activity with progress.

---

## Where This Leaves OnCo

Looking back at the roadmap from our previous post, the picture is much clearer and more grounded:

- **Done and live:** Schema v3 unifies paper results, protocol specs, and decision gates across evals, Ask, and Explorer; 1,718 paper backfill sidecars are checked and committed (with inferred values kept separate from quoted ones); and an advisory Lean 4 + Python certificate workflow verifies rules R1 to R11 across all 77 decision models on every relevant change.
- **Proved feasible as a scratch probe, not yet integrated:** Formalising normalised three-valued eligibility in Lean matched TypeScript on 16,896 cases and identified the exact exception class (implicit omitted-stage defaults) that blocks naive raw-record monotonicity.
- **Still open:** Raising visible backfill coverage where papers do not print fields verbatim, finishing Wave 3 of scripted trial specs and bringing paper-quoted model values under the 2% error bar before serving them, widening the Lean certificate to recompute gaps from typed inputs instead of trusting the exporter's gap list, and running the deeper candidate search across all 275 comparisons in the refutation queue with human spot-checks.

Formal proofs in Lean have already earned their keep on OnCo as an advisory tripwire over derivation rules. The harder part remains what it always was: faithfully extracting structured clinical facts from messy papers and verifying that the retrieval path actually puts them in front of the reader.
`;
