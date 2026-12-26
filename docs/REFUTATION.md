# The refutation audit

A claim with no open doubt reads as sound. That reading is only as good as the search for something
against it. Before this audit the [argument graph](REASONING.md) recorded support and self-limitation
and almost no challenge: of 40,609 evidence lines, 467 dispute; of 37,818 defeaters, 9 are rebutting and
36,724 rest on a result, in most cases the claim's own. A claim nobody tried to refute and a claim that
survived the attempt looked the same.

The audit makes the attempt and writes it down. For each comparative claim, the
[kernel](KERNEL.md) reads every other result in the corpus on the same comparison, grades how far each
goes against the claim, and reports one status. The code is
[refutation.ts](../src/lib/reasoning/refutation.ts).

## Where the method comes from

The design adapts a public experiment,
[claude-conjecture-01](https://github.com/yuj1r0/claude-conjecture-01). It breaks a claim into necessary
conditions, has isolated workers search only for evidence of each condition's negation, grades what they
find on four tiers by the logical gap left between the paper and the negation, admits only the tier with
no gap, and checks the result in Lean. Its theorem is empty by design: the audited corpus of refutations
has no entries, so the proof shows only that nothing was admitted.

OnCo takes three things from it and one warning.

- **A veto.** One admitted refutation of a claim changes what may be said, without an author wiring it in.
- **A rubric with the gap stated.** A subgroup, a neighbouring population or a surrogate is recorded
  with the premise it lacks, and is not read as a rebuttal.
- **A recorded search.** The queries, their dates and what was set aside stay with the claim.
- **The warning.** An empty list of refuters is not evidence. It says what the search reached.

## What a claim asserts

A claim does not write down which way its effect runs. The audit reads that from the claim's own
evidence: its supporting ratios on its own comparison and endpoint, each read against 1.

| Assertion | When |
| --- | --- |
| `difference`, with a side | A supporting ratio's two-sided interval excludes 1, or it prints no interval and a two-sided superiority test is below 0.05. |
| `no-difference` | No supporting ratio establishes a side, and each can show it: its interval includes 1, or it prints no interval and a two-sided superiority test is not below 0.05. |

Some claims assert nothing a result could contradict. The audit names the reason and leaves them out.

| Reason | Meaning |
| --- | --- |
| `not-comparative` | Not an effect claim with an outcome and an intervention. |
| `endpoint-not-comparable` | A harm, function or care endpoint. One endpoint id covers many events, so two results on it may not measure the same thing. |
| `no-oriented-estimate` | No supporting ratio on the claim's comparison and endpoint. A median or a rate has no side of no effect. |
| `mixed-sides` | Its own supporting ratios establish opposite sides. |
| `direction-unknown` | No supporting ratio establishes a side, and at least one prints no interval and no two-sided superiority test that settles it (for example a one-sided or non-inferiority test, or no test). |

## The rubric

The kernel computes the tier from the typed records it already uses for applicability. Nobody asserts it.

| Tier | Meaning | Effect |
| --- | --- | --- |
| `direct` | Contradicts the claim on its own terms: the same people, comparison, endpoint and clock, from other people than the claim's evidence, by a design and analysis at least as strong. No gap remains. | Contradicts the claim. |
| `scoped` | Contradicts it inside a restricted or shifted scope. Each departure is named. | Recorded with its gaps. Changes nothing. |
| `indirect` | The opposite finding on a harder endpoint than the claim's (response, then event, then death). It limits what the claim stands for. | Recorded. Changes nothing. |
| `insufficient` | On the claim's comparison and endpoint, and compatible with both the claim and no effect. | Counted. |

A result goes against a claim in one of two ways. It **opposes** when it establishes the other side. It
**excludes** when it holds no effect and its interval lies wholly apart from every interval the claim
rests on. Against a claim of no difference, a result opposes only when it establishes a side and lies
wholly apart from the claim's intervals. Two overlapping intervals settle nothing between them.

Across families, an indirect refuter must establish the opposite direction of benefit after aligning
the treatment arms. For example, greater ctDNA clearance and fewer deaths both favour treatment.
The [canonical table](../src/lib/canonical-endpoints.ts) supplies the direction for a named outcome.
For a survival endpoint, a hazard ratio measures the event ending survival. A risk or odds ratio
labelled only with a survival duration leaves the counted event unclear. The audit skips ambiguous
measures, neutral outcomes and comparisons whose arms cannot be distinguished.

The named gaps are `population` (narrower or broader than the claim, read both ways), `endpoint`,
`comparison`, `clock`, `assay`, `same-study`, `design` and `analysis`. A result from the claim's own
trial is `same-study`: a difference within one study is not a second study.

## One status per claim

`challengeOf` reduces the reading to a status.

| Status | Meaning |
| --- | --- |
| `contradicted` | A direct refuter the claim does not name. |
| `answered` | Every direct refuter is named by a disputing line or a defeater, so the grade already weighs it. |
| `qualified` | No direct refuter. The strongest result against the claim is scoped or indirect, with its gap stated. |
| `corroborated` | Nothing against it beyond insufficient results, and independent people found the same. |
| `unconfirmed` | Independent results exist on the comparison and none establishes either side. |
| `searched` | The corpus holds no independent result on the comparison, and a dated search for one is recorded on the claim. |
| `unchallenged` | The corpus holds no independent result on the comparison and nobody recorded looking. Nothing here could have refuted the claim. |

`unchallenged` is the honest name for most single-trial claims. It is not a finding in the claim's favour.

## What a contradiction does

A direct refuter the claim does not name has three effects, all computed.

- **A doubt.** `doubts` raises an open rebutting doubt with the key `<claim>/<result>/contradicted`.
- **The grade.** `gradeClaim` lowers the claim one tier for inconsistency, with a ledger entry naming the
  result. The domain is lowered once, as for any other cause.
- **The verdict.** `compareOptions` does not call an option `supported` while a claim it argues from, or
  a premise of one, is contradicted.

Remove the refuter and the tier returns. Add one and it falls. The claim answers a refuter in data:

- cite the result as a **disputing line**, and the grade weighs it by the rules it already has, or
- add a **defeater** whose basis is the result or a claim it supports. A `resolved` defeater with its
  resolution is the route for a gap the vocabulary cannot express, such as a difference in how patients
  were selected, and it restores the tier.

[refutation.test.ts](../src/lib/reasoning/refutation.test.ts) holds the corpus at zero unanswered
contradictions, and `refutation-audit.ts --check` exits 1 on one. A contradiction therefore reaches the
published graph only with its answer, and the lowering applies between the two: in a probe, a replay or
an ingestion that has not been reviewed.

One example in the corpus. DESKTOP III and GOG-0213 randomised the same question, secondary
cytoreductive surgery at first platinum-sensitive relapse of ovarian cancer, and disagree on survival:

```
ovrec-desktop3-os  [answered]
  asserts a difference, below 1 on overall-survival: hazard-ratio 0.75 (0.59 to 0.96)
  - direct (excludes) ovrec-gog213-surgery-os-hr, PMID 31722153: hazard-ratio 1.29 (0.97 to 1.72), randomized; answered by defeater ovrec-desktop3-selection
      gap: none
```

Each claim already carried a hand-written defeater naming the other trial, so both read `answered`.

## Searching the literature

The audit reads the corpus. A refuter the corpus does not hold needs a search, recorded on the claim in
`challenge` ([argument-schema.ts](../src/lib/reasoning/argument-schema.ts)):

| Field | Content |
| --- | --- |
| `negation` | The proposition searched for, stated so that finding it would contradict the claim. |
| `searches` | Dated searches with source, query, count and what reading them showed, as on an absence claim. |
| `setAside` | Papers read and not admitted: PubMed id, tier (`scoped`, `indirect` or `insufficient`) and the gap between what the paper measured and the negation. |

`setAside` has no `direct` tier on purpose. A paper that contradicts the claim on its own terms is
[ingested](INGESTION.md) as a quoted, bound result, and the kernel grades it. A person or a model never
admits a refutation by assertion.

A recorded search moves a claim from `unchallenged` to `searched`. It never changes a grade.

Procedure for a search wave, adapted from the source experiment:

1. Take claims from the queue (`--queue`), most argued-from first.
2. Give each searcher one claim's negation and nothing else, with the instruction to find the strongest
   peer-reviewed evidence for it. Keep every query and its count.
3. Resolve every identifier with Crossref or Europe PMC and read the abstract before recording a paper.
4. Have a second reader grade each paper on the rubric without seeing the first grade. Record
   disagreements. A coordinator may lower a tier and may not raise one.
5. Ingest anything graded direct as a result. Record the rest in `setAside` with its gap.

## What the audit does not show

- A search shows what its queries reached on its date. It never shows that no refuter exists.
- The audit reads ratios. A claim resting only on medians or rates is `no-oriented-estimate`, and nothing
  here tests it.
- A direct refuter needs the two bindings to agree on every dimension. A gap the vocabulary cannot
  express is invisible to the rubric and is answered by a resolved defeater.
- `corroborated` counts independent results on the claim's side. It does not weigh their quality beyond
  the claim's grade.

## Measured

Measured on 21 December 2026 at `68b010fe8` (38,492 claims) with `refutation-audit.ts`.

Correction, 22 December 2026: At content edition seq 64, 33 claims that the audit read as "no difference" have no determinable direction. The figures below are left as first published.

| Measure | Count |
| --- | ---: |
| Effect claims | 6,643 |
| Effect claims with an assertion | 3,018 |
| Without one: no oriented estimate, endpoint not comparable, not comparative, mixed sides | 2,871 · 617 · 137 · 0 |
| Status: contradicted, answered, qualified, corroborated, unconfirmed, searched, unchallenged | 0 · 2 · 187 · 137 · 184 · 0 · 2,508 |
| Refuters by tier: direct, scoped, indirect | 2 · 198 · 207 |
| Scoped refuters from an independent study | 54 |
| Effect claims an option argues for, and those with an assertion | 1,005 · 689 |
| Their status, in the same order | 0 · 2 · 29 · 41 · 40 · 0 · 577 |
| Queue: claims an option argues for that are unchallenged | 437 |

Two readings. 83% of claims with an assertion are unchallenged: the corpus holds one study on the
comparison and no recorded search. And the two direct refuters are one known disagreement, read from
both sides.

## Commands

Run these on Modal from the repository root. Each is read-only.

| Question | Command |
| --- | --- |
| What does the corpus hold against each claim? | `npx tsx scripts/reasoning/refutation-audit.ts` |
| What stands against one claim? | `npx tsx scripts/reasoning/refutation-audit.ts --claim <id>` |
| Which argued-for claims has nothing tested? | `npx tsx scripts/reasoning/refutation-audit.ts --queue [n]` |
| Is any claim contradicted by a result it does not name? | `npx tsx scripts/reasoning/refutation-audit.ts --check` |
| The whole ledger as JSON | `npx tsx scripts/reasoning/refutation-audit.ts --json` |

The older [contradiction queue](../src/lib/reasoning/contradictions.ts) lists candidate conflicts for a
reviewer and grades none of them. It does not check that two results compare assigned groups, share a
design or come from different people, so it over-reports. The refutation audit is the graded reading.
