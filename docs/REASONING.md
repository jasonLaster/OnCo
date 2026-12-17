# The argument graph

A paper may measure time from randomisation while a claim describes time from surgery. Even when
both use the same endpoint, a reader needs to know where each clock started. OnCo records the result,
the claim and the reasoning that connects them separately. That lets the graph flag a change of clock,
a different population or a later report that replaces an earlier estimate.

A **slice** groups the claims, evidence and decision options for a subject. The
[registry](../src/data/reasoning/index.ts) assembles the slices and applies additions from ingestion
pools. A slice can contain several decision models. See the [dated slice and model counts](ARCHITECTURE.md#measured-scale)
and the [strategy review](REASONING-STRATEGY-REVIEW.md) for the original pilot.

## The parts

[schemas.ts](../src/lib/reasoning/schemas.ts) exposes the validators without loading the corpus or
running the reasoning engine. Its `SliceSchema` describes the collections before the protocol join.
[argument-schema.ts](../src/lib/reasoning/argument-schema.ts) defines the records below.
[decision-schema.ts](../src/lib/reasoning/decision-schema.ts) defines models and options.
The [Convex store](convex/STORAGE.md#what-identifies-a-record) imports these same validators.

- A **result** keeps the paper's wording and source span. [PaperResultSchema](../src/lib/paper-result.ts)
  allows an `id`, `cohort`, `timeOrigin` and `supersedes` link to an earlier estimate. The registry's
  `citableResults()` indexes rows with ids and rejects duplicate ids across papers.
- A **situation** describes a population in a [controlled vocabulary](../src/lib/reasoning/situation.ts).
  An omitted dimension places no restriction on the population. A **binding** records the result's
  population, endpoint and comparison in that vocabulary. It can express alternative populations,
  a regimen, a measurement interval or an assay. Leave a dimension open when the source is silent.
- A **cohort** identifies the people behind a result. `containedIn` names one or more parent cohorts.
  `overlapsWith` records partial overlap. Separate papers can report on the same people.
- A **claim** states a proposition about a situation. Its kind is effect, prognosis, rate, safety,
  absence, practice or translation. Each evidence line cites a result or a quotation, says whether it
  supports or disputes the claim, names the inference and records limits on applicability.
- An **absence claim** records the dated searches, their queries, how many records they returned and
  what reading them showed. `ongoingTrials` can name studies that may answer the question.
  A **translation claim** carries an inference into another setting. Name its premises and assumption.
- A **defeater** records a reason to doubt a claim, result or connection between them. It cites a basis.
  Its status is `open` if unanswered, `resolved` with a stated resolution or `residual` if accepted
  and still present.
- A **consumer** links a decision-tool card to its claims. A **model input** names a value used by a
  card or planning model. Its basis is a claim, an explicit judgement (`judgment`) or `unsourced`.
- A **decision model** lists options. Each option gives the situations in `appliesTo`, arguments
  for or against it and any uncertainties backed by absence claims. `requiresPrior` and `conflictsWith`
  describe sequencing constraints.
- [Argument patterns](../src/lib/reasoning/patterns.ts) supply shared defaults for a trial's evidence
  lines and checks for missing parts of an argument.

### Cohort protocols and enrolment envelopes

Keep three questions separate. Whom does the claim describe? Whom did the protocol admit?
Who actually enrolled? A cohort's **enrolment envelope** records quoted protocol limits on age,
performance status, brain metastases, kidney function and heart function. Its optional `enrolled`
fields describe the people represented in the report.

A cohort can carry its own envelope. For shared limits, a row in
[cohortProtocols](../src/data/reasoning/enrolment-envelopes-pool-closure-2026-12.ts) names a trial,
the cohorts and the envelope. During assembly, `protocolCohorts()` parses the cohorts, looks up
each id and checks that it belongs to the trial and has no envelope yet. A missing cohort, a trial
mismatch or a second envelope stops assembly. The join preserves the distinction between authored
cohort rows and the separate protocol records.

[enrolment-envelope.ts](../src/lib/reasoning/enrolment-envelope.ts) fills missing bounds from the
parent chain. With several parents it inherits a bound only where all parents agree. Each criterion
can be `inside`, `outside`, `unknown` when the available facts cannot decide it, or `not-stated`
when the protocol bound is missing. A missing bound cannot establish a match. This check describes
how closely a situation fits the study population. It leaves option eligibility unchanged.

## What the program computes

[ArgumentGraph](../src/lib/reasoning/argument.ts) compares the claim with the binding on each
result line. It uses the corpus cancer hierarchy to distinguish a broader population from a different
one. It also checks the treatment, comparator, regimen, assay, endpoint and time origin.
A line covering a narrower population can leave a gap that other supporting lines fill.
`coverageGaps` checks combinations of dimensions that separate checks can miss.

The graph raises doubts when, for example, a supporting interval includes no effect, a subgroup
was defined by response after randomisation, a later data cut exists or supporting lines share
patients. [reasoner.ts](../src/lib/reasoning/reasoner.ts) records the starting certainty tier and
each downgrade, compares the arguments for options and checks proposed sequences against prerequisites
and exclusions. A claim with no measured evidence can remain `untested`.

[decision.ts](../src/lib/reasoning/decision.ts) tests the branches of `appliesTo` and reports
`applies`, `ineligible` or `undetermined`. A missing fact can leave the answer open.
[eligibility.ts](../src/lib/reasoning/eligibility.ts) includes the lightweight evaluator for validated
branches and helpers that narrow down which missing facts could change the answer.

### Lineage

To check a figure on a card, start with the card's tool and card ids. Follow the claim to its
premises, doubts and supporting or disputing lines. For a result, compare the estimate with the
verbatim source span, cohort, paper and trial. For a quotation, inspect the statement, its issuer
and the hash of its normalised text. An absence claim leads to the searches that looked for evidence.

[lineage.ts](../src/lib/reasoning/lineage.ts) builds this tree for a card, option, input, claim or
figure. Repeated claims become references and cycles are reported. The audit distinguishes a path
that reaches a source from a number found verbatim in it. A derived value still needs an explanation.
[lineage-export.ts](../src/lib/reasoning/lineage-export.ts) prepares compact files for the static site.

## The gates

[gates.test.ts](../src/lib/reasoning/gates.test.ts) checks the following rules among others.

- Cited results resolve and have bindings. Cohort links, corpus references and card ids resolve.
- Claims rest on evidence, premises, a stated assumption or a search. Premises contain no cycles.
- No claim relies entirely on superseded estimates.
- Numbers in a claim come from a cited result, quotation, premise or search.
- Each required gap has an applicability note. Notes must address a current gap or recognised doubt.
  A narrower population left uncovered by other evidence is advisory.
- Non-advisory doubts on randomised lines must be answered or explicitly accepted. Observational
  lines can retain open doubts.

## Tools

Run corpus checks on Modal from the repository root. The [lineage command](../scripts/reasoning/trace-lineage.ts)
works backwards from an output. The [impact report](../scripts/reasoning/report.ts) works forwards
from a result.

| Question | Command |
| --- | --- |
| Where did a card's claims come from? | `npx tsx scripts/reasoning/trace-lineage.ts --card <toolId>:<cardId>` |
| Where did this number come from? | `npx tsx scripts/reasoning/trace-lineage.ts --figure <claimId>:<number>` |
| Which paths have broken links? | `npx tsx scripts/reasoning/trace-lineage.ts --audit` |
| What would change if a result changed? | `npx tsx scripts/reasoning/report.ts --impact <result-id>` |
| Which notes or answers does a claim still need? | `npx tsx scripts/reasoning/lint.ts [prefix]` |
| What is each claim's standing? | `npx tsx scripts/reasoning/report.ts` |
| Which doubts, earlier cuts or inputs need review? | `npx tsx scripts/reasoning/report.ts --stale` |
| How do the options stand? | `npx tsx scripts/reasoning/report.ts --decisions` |
| Which argument patterns have missing parts? | `npx tsx scripts/reasoning/patterns.ts [pattern]` |
| Do extracted results validate before merge? | `npx tsx scripts/reasoning/check-results.ts <file.json>` |
| What supports a model input? | `npx tsx scripts/reasoning/inputs.ts [use]` |

A claim-backed input is `traceable` when the claim carries the values or a `derivation` explains them
and the supporting chain has no open doubts or defeaters. The scorecard can mark an input
`contested` when an open doubt or defeater affects the evidence, including a related result from the same cohort, trial or paper. An `unsourced-value` needs a check
against the population and analysis that produced the figure.

## Writing a claim

State the situation the reader is asking about. Cite the latest data cut and run the lint check.
For each difference, say what the source measured and where its clock started. If a number is missing
from the evidence, extract the result first. If the search found no answer, record the search in an
absence claim. State any assumption needed to carry evidence over from another setting.

## Combining estimates

Keep each estimate with its model, population and time origin. For example, if a model for
lymphovascular invasion already adjusts for residual cancer burden, multiplying its estimate by
a separate slope for residual cancer burden can count the same information twice.
[The overlap check](../src/lib/reasoning/reasoner.ts) flags shared adjustments.
Check the starting point too. A rate measured from randomisation answers a different question
from one measured from surgery.

An assumption that carries an estimate to another setting can be typed, so the program checks what
it bridges, grades it and can ask what happens if it fails. A composed estimate combines a baseline
rate with hazard ratios under named assumptions. Both are described in
[Transferability assumptions](TRANSFERABILITY-ASSUMPTIONS.md).
