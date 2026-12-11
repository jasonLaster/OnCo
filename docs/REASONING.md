# The argument graph

OnCo holds results: a hazard ratio, a landmark rate, a count, each quoted from its paper. A decision is made from
claims built out of those results: "capecitabine lowers the risk of death for residual triple-negative disease", "the
outlook after RCB-II is about three in four at three years". Between a result and a claim there are steps a reader
cannot see on a page: the people measured were not the people the claim speaks for, the clock started somewhere else,
the subgroup was formed after randomization, a later data cut moved the number. The argument graph writes those steps
down as data, so a program can find the ones nobody stated.

It borrows from assurance cases (GSN, NASA's AdvoCATE), eliminative argumentation (a claim is as strong as the doubts
it has answered), GRADE's indirectness, and CIViC's evidence lines. Five slices currently exercise distinct evidence
shapes across breast, lung, and colorectal cancers (`tnbc-residual`, `her2-residual`, `nsclc-resected`,
`hr-positive-cdk46`, and `colon-adjuvant`); see `docs/REASONING-STRATEGY-REVIEW.md` for the five-run strategy review.

## The parts

- **Result** (`src/lib/paper-result.ts`): unchanged in kind, now addressable. A cited result has an `id`, a `cohort`
  (a named group of patients, supporting multi-parent `containedIn` DAGs and symmetric `overlapsWith` partial overlaps),
  a `timeOrigin` where its clock starts, and `supersedes` when it is a later data cut of an earlier estimate.
- **Situation** (`src/lib/reasoning/situation.ts`): the people a statement is about, in a controlled vocabulary across
  breast, lung, and colorectal dimensions. An absent dimension is unrestricted.
- **Binding** (`bindings.ts`): a result's population as a situation, with its endpoint and the treatments compared.
  A dimension is set only where the paper or its registry says so; where a paper is silent the dimension stays open.
- **Claim** (`claims-*.ts`): one sentence, a kind (effect, prognosis, rate, safety, absence, practice, translation), the
  situation it speaks for, and its evidence lines. Each line cites a result, says whether it supports or disputes the
  claim, names the inference (randomized comparison, randomized subgroup, observational comparison, prognostic
  association, cross-trial, ...), and carries an applicability note for every way the result departs from the claim.
- **Absence claim**: that no trial has reported something, with the registry and literature searches that looked, the
  number of records found, what reading them showed, and optional `ongoingTrials` (NCT ids).
- **Translation claim**: a claim borrowed from another setting, resting on premises and a stated `assumption`.
- **Defeater** (`defeaters.ts`): a reason to doubt a claim or result that the program cannot find itself, with what it
  rests on and whether it is open, resolved or accepted.
- **Consumer**: a decision-tool card and the claims it rests on.
- **Decision model** (`src/lib/reasoning/decision.ts`): options as data with disjunctive `appliesTo`, claim-backed
  `argumentsFor`/`argumentsAgainst`, `uncertainties` (absence claims), and sequencing constraints (`requiresPrior`,
  `conflictsWith`).
- **Argument patterns** (`src/lib/reasoning/patterns.ts`): reusable trial-level defaults (`withLineDefaults`) and
  automated slot audits (`adjuvant-drug-evidence`, `absence-bridge`, `decision-card-integrity`).

## What the program computes

`ArgumentGraph` (`src/lib/reasoning/argument.ts`) compares each line's binding with its claim and finds:

- **Gaps**: every population dimension that differs, is broader or only overlaps; a different intervention,
  comparator or endpoint; a different or unrecorded clock.
- **Doubts**: an interval that includes no effect, a subgroup not stated as prespecified, a comparison within groups
  formed by response after randomization, a post-hoc or exploratory analysis, an interim or immature analysis, groups
  formed by treatment received rather than assigned, a later data cut, and two supporting lines that share patients.

## The gates

`src/lib/reasoning/gates.test.ts` holds the graph to:

1. Every cited result exists and has a binding; every cohort, drug, trial, cancer and card id resolves.
2. Every claim rests on evidence, a premise, an assumption or a search; premises are acyclic.
3. No claim rests only on superseded data cuts.
4. Every number in a claim's statement appears in a cited result, the sentence it quotes, a premise, or a search.
5. Every computed gap has an applicability note, and no note names a gap that is not there.
6. Every doubt on a randomized line is answered or stated as accepted.

Doubts on observational lines may stay open: that is what makes them observational.

## Tools

- `npx tsx scripts/reasoning/lint.ts [prefix]`: what each claim still owes, line by line.
- `npx tsx scripts/reasoning/report.ts`: every claim's standing (lines, independent cohorts, doubts by status).
  - `--impact <result-id>`: the claims, defeaters, cards, inputs, and corpus trials a change to that result moves.
  - `--stale`: open defeaters, superseded results still cited, and non-traceable model inputs across the graph.
  - `--decisions`: every structured decision model and its options' live standing.
- `npx tsx scripts/reasoning/patterns.ts [pattern]`: unfilled slots across `adjuvant-drug-evidence`, `absence-bridge`,
  and `decision-card-integrity`.
- `npx tsx scripts/reasoning/check-results.ts <file.json>`: validate extracted results before merging them.
- `npx tsx scripts/reasoning/inputs.ts [use]`: the model-inputs scorecard. Each slice's `inputs.ts` lists the
  numbers a decision card shows or a planning model needs, each resting on a claim, declared a judgment, or named as
  unsourced. A claim input is `traceable` when the claim carries every value (or a `derivation` explains it) and
  nothing beneath it is open, `contested` when a doubt or defeater is open (including one on any result in the same
  cohort/trial/PMID provenance that states the value), and `unsourced-value` when the number on the card is not one
  the claim carries: usually a figure from a different population or analysis than the claim's.

## Writing a claim

Start from the situation the reader is in, not the trial's. Cite the latest data cut. Let the lint tell you the gaps,
and write each note as a fact about the source ("No patient had immunotherapy", "Measured from randomization, before
about 24 weeks of neoadjuvant treatment"), never as reassurance. If the number you want to state is not in a result,
extract the result first. If no trial answers the question, write the absence claim with its search, and a
translation claim that names the assumption.

## Combining estimates

Hazard ratios from different models are not mutually adjusted. A hazard ratio for lymphovascular invasion from a model
that adjusts for RCB class already holds RCB's information; multiplying it by an RCB slope from another cohort counts
RCB twice. A per-unit RCB hazard ratio from a model that includes complete responses as RCB 0 is partly the pCR
effect. A rate measured from randomization is not a rate from surgery. The claims in this slice keep each estimate
inside its own model and say which model that is.
