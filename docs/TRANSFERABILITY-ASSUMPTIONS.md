# Transferability assumptions

When a claim carries an estimate from the people a trial enrolled to the people the reader is asking about, it has
to assume something. Until now that assumption was one free-text sentence on the claim (`assumption`). This
document describes the typed form, `assumptions`, which the reasoner can check, grade and remove. The code is
`src/lib/reasoning/transferability.ts`, the grading is `premiseRoute` in `src/lib/reasoning/reasoner.ts`, and the
worked example is the triple-negative residual-disease slice (`src/data/reasoning/tnbc-residual/`).

Both fields are optional, and a claim may have one or the other but not both. Records without `assumptions` parse
and grade exactly as they did before.

## The shape

```ts
assumptions: [{
  id: "ratio-holds-after-io",          // unique within the claim
  kind: "effect-homogeneity",          // TRANSFER_KINDS
  statement: "…",                      // the sentence a reader sees
  from: ["capecitabine-dfs-residual-tnbc-without-io"],  // premises the estimate is carried from
  bridges: ["neoadjuvantImmunotherapy"],                 // the differences it crosses
  carries: "relative-effect",          // TRANSFER_SCALES: what is carried
  failsTo: "no-effect",                // what the claim falls back to if it is wrong
  untestedPer?: "<absence claim>",     // the search that found no direct test
  warrant?: ["<claim>"],               // claims that argue the assumption holds
  parameter?: { … },                   // a number the assumption itself sets, with its basis
}]
```

- **Kinds** (`TRANSFER_KINDS`): effect-homogeneity, baseline-exchangeability, hazard-shape, clock-shift,
  endpoint-equivalence, constant-effect, modifier-independence, effect-attenuation, mechanism and exposure-equivalence.
- **Scales** (`TRANSFER_SCALES`): relative-effect, absolute-risk, hazard-shape, null-effect and direction-only. Through
  a relative effect a claim may restate the source's ratios but nothing absolute: a landmark rate or a risk difference
  depends on the baseline risk, which needs an absolute-risk assumption of its own.
- **Failure**: one of `no-effect`, `smaller-effect`, `source-does-not-apply` or `unknown-direction`.

A defeater can aim at one assumption: `target: { claim, assumption }`.

## What the program checks

`assumptionAudit(claimId?)` returns one finding per broken rule. The gates in `gates.test.ts` require it to be empty
for the live graph.

| Code | Meaning |
| --- | --- |
| `unbridged-gap` | A premise differs from the claim (situation, endpoint, time origin, intervention, comparator or regimen) and no assumption from that premise names the difference. |
| `stale-bridge` | An assumption names a difference that its premise no longer has. |
| `absolute-transported` | The claim states an absolute number from a premise that it carries only on a relative scale. This is also an open doubt in `standing()`. |
| `not-a-premise`, `unknown-premise`, `self-warrant`, `unknown-warrant`, `unknown-untested`, `untested-not-absence`, `unknown-target`, `duplicate-id` | Reference errors. |

A difference counts as bridged when an assumption on the claim names it, or when another premise already carries the
same estimate across it and has no gap of its own on that dimension.

## How it grades

Each typed assumption writes an indirectness entry to the claim's ledger with the key `<claim>/assumption/<id>`.

- An assumption costs one step, or two if a difference it bridges is serious (the situation *differs*, not just
  narrower or partial). The claim's typed assumptions share a budget of two steps.
- An assumption that an open defeater contests costs two steps and stays open. Once the defeater is resolved, it
  costs its ordinary step and the resolution is kept as a note.
- Defeaters aimed at an assumption are graded here and not again as defeaters on the claim.
- A typed claim is never graded higher than a claim that cites its premises' result lines directly
  (`directCitationGrade`). Carrying an estimate cannot make it more certain than the estimate itself.

Legacy claims with a free-text `assumption` keep their old route. The gate counts them and the count can only go
down: there were 97 on 16 December 2026 and 2 on 17 December 2026.

### What is still untyped

A typed assumption has to name a recorded difference between the claim and a premise. The two claims left have none,
so typing them would mean writing a bridge over nothing, which the audit reports as `stale-bridge`.

- `bone-sarcoma-map-choice` applies a trial that included people with and without metastases, and its premises are
  recorded in the same situation as the claim, so the graph holds no difference to bridge. `gbpolyp-scope` rests on
  whether a published guideline is still current, and time is not a dimension.

Where a claim compares treatments that no premise compared (two regimens each tested against its own control), the
claim now names that comparison in `regimen` and its assumption bridges `regimen`. That difference counts as serious,
so five such claims moved from low to very low, where the other cross-trial choices already stood.

### A reading of a trial's own strata is not a translation

Twenty claims were kinded `translation` although they carry nothing to another setting. Each reads a subgroup, an
interaction test, a sensitivity analysis or an early data cut from its own evidence lines, and the strata it compares
(liver metastases, mismatch-repair status, a risk score) are not situation dimensions. They are now `effect` claims,
as most other claims that cite an interaction test or an effect-modification finding already are. No grade changed.

An effect claim is checked for more than a translation is, so the change raised seventeen doubts on seven of them.

- Seven are owed an answer on the evidence line. Six already had one. The seventh is new: one De-ESCALaTE interval
  includes no difference, although its log-rank P value is below 0.05.
- Ten are advisory. The graph reports them, and the gate does not accept a note in answer to one. Nine lines in four
  trials give an estimate within a subgroup with no recorded test that the effect differs between subgroups
  (De-ESCALaTE by stage, EV-302 by liver metastases, IMpower133 and CheckMate 498 by PD-L1). The text of each article
  was searched on 17 December 2026 and reports no such test, so there is no result to record. The supplements were
  not read. One LUNAR line counts time from random assignment for a group formed from samples taken after
  radiotherapy.

## Questions the graph can answer

- `assumptionStatus(ref)`: contested, qualified or unchallenged.
- `assumptionsUnder(claimId)`: every typed assumption the claim rests on, at any depth.
- `impactOfAssumption(ref, models)`: the claims, inputs, decision cards and options that rest on it.
- `whatIfFails(ref, models)`: rebuilds the graph without the assumption and without the premises it carried from,
  then reports each affected claim, input and option before and after.
- `whatIfResolved(model, patient, { assumptions: true })`: adds contested assumptions to the list of things whose
  resolution would change a verdict. This is opt-in, and without it the output is unchanged.
- `standing()` and `inputStanding()` gain an `assumptions` field only on claims that have typed assumptions.
- Lineage draws each assumption as its own node under its claim.

## Composed estimates

A model input can be computed from a baseline rate and one or more hazard ratios instead of being cited:

```ts
composition: {
  estimand: { situation, endpoint, timeOrigin, landmark: { value: 36, unit: "months" } },
  baseline: { claim, result, group, via: [assumption refs] },
  modifiers: [{ claim, result, role: "treatment-effect" | "prognostic-factor", via: [assumption refs] }],
  operator: "proportional-hazards",
}
```

`composeEstimate` computes S = S0^(HR1 × HR2 × …) and refuses to give a figure when:

- the baseline is not a landmark rate for the named group at the estimand's landmark, or a value is uncited;
- a difference between a component and the estimand is not bridged by an assumption in `via`;
- two hazard ratios come from models that adjust for the same covariate, unless a modifier-independence assumption
  is listed (*covariate double count*);
- a modifier is a prognostic factor on a dimension the baseline group is already restricted to (*stratum double
  count*);
- a modifier is a treatment the baseline group already received.

Since Phase 1 of the composition algebra (`docs/proposals/10x-composition-algebra.md`) it also refuses when:

| Code | Refused because |
| --- | --- |
| `non-proportional-hazards` | A modifier is a hazard ratio whose publication reports the hazards as non-proportional. One ratio averages an effect that changed over follow-up and cannot be one exponent. A landmark or restricted-mean line on the same claim answers the claim's own doubt and does not lift this. No assumption lifts it. |
| `time-specific-ratio` | A modifier is printed for one time or one period of follow-up (`effectTime`). |
| `surrogate-to-survival` | The estimand is a survival endpoint and an operand counts recurrence or progression. No `endpoint-equivalence` assumption may carry it across. |
| `interaction-unidentified` | Two treatments' ratios are multiplied and one of them names no `modifier-independence` assumption. |
| `mechanism-overlap` | Two treatments' ratios measure one drug, one antibody-drug conjugate payload class or one drug class. They are not two separate effects. No assumption lifts it. |
| `assumption-source-mismatch` | An assumption in an operand's `via` does not carry from that operand's claim and is not held by it. It bridges nothing there, so the differences it was listed for are open again. |
| `assumption-scale-mismatch` | A rate is carried by an assumption that is not `absolute-risk`, or a ratio by one that is not `relative-effect`. |

Each finding has a `severity`. `refuse` stops the figure and is listed in `errors`. `cap` and `note` do not stop it and
are listed in `evaluation`. Findings come back in one fixed order whatever order the operands are written in:
structure, identity, estimand, independence, hazard shape, interval. `COMPOSITION_ISSUE_CODES` in
`argument-schema.ts` is the full list.

### What a composition comes to

`composeEstimate` returns the fields it always did (`central`, `centralRange`, `scenarios`, `range`) and a typed
`evaluation` with one of four outcomes:

- `estimated`: a figure, with every case that moves it.
- `scenarios-only`: named cases and no single figure.
- `unknown`: a failed assumption leaves nothing to compute from.
- `refused`: a rule above is broken, and `issues` says which.

`evaluation.scenarios` differs from the older `scenarios` in three ways:

- **An assumption is read once**, across every operand that names it. Where two ratios share the assumption that
  they both hold across nodal burden, its failure moves both.
- **An interval says whose it is.** `ratio-interval` is one ratio at an end of its own interval, at the level its
  publication states, every other operand as measured. `joint-ratio-interval` is two or more ratios together at an
  end of their joint 95% interval on the log scale. `baseline-interval` is the baseline's own interval where its
  publication prints one. None of them is a confidence interval of the composed figure, and none says anything
  about whether the assumptions hold.
- **A standard error is rebuilt at the stated level**, never an assumed 95% (`interval-math.ts`). A joint interval
  is not given when a ratio states no level (`ci-level-missing`), when its estimate is not the geometric centre of
  its bounds at the printed precision (`ci-log-asymmetry`), or when two ratios come from the same people. The
  reason is in `evaluation.notes`. `shared-participants` notes a baseline and a ratio from one trial: legitimate for
  a figure, not two independent samples for an interval.

### When an assumption fails

`composeEstimate(input, { failed })` and `whatIfFails` read each failed assumption once. `no-effect` sets every
ratio that names it to 1. `smaller-effect` bounds the figure between that and the measured ratios.
`source-does-not-apply` and `unknown-direction` leave no figure.

A `modifier-independence` assumption is different. If "these two effects multiply" is false, nothing says by how
much they fall short, and the effects could also work against each other, so the product is neither a ceiling
nor a floor. The outcome is named scenarios with no bound: each effect alone, and both in full. For
`hrpos-input-cdk46-after-olaparib-gbrca` that is 80.0% (olaparib's ratio alone), 81.1% (abemaciclib's alone) and
87.3% (both). Before this change the failure was reported as a range down to 70.9%, the endocrine-alone rate,
which read "the effects do not multiply" as "neither drug works".

### What the operator itself assumes

Raising a rate to a hazard ratio assumes the hazards kept one proportion across follow-up. That is not a
difference between two groups of people, so no premise "differs" on it. `OPERATOR_OBLIGATIONS` names such keys
(`hazardShape`, `transitivity`, `anchorEquivalence`, `independence`). An assumption meets one by naming it in
`bridges`, and `assumptionAudit` calls that bridge stale unless a composition names the assumption.

A modifier whose result does not say `hazards: "proportional"` and whose `via` holds no `hazard-shape` assumption
is reported as `hazard-shape-unstated`, a `cap`. In Phase 1 this is counted and does not change the input's
standing. Five ratios across the four live compositions had the gap. Each now has a `hazard-shape` assumption on
its holder claim, carried from that ratio's own claim, and `gates.test.ts` holds the count at none.

Such an assumption is not evidence that the hazards were proportional. It says the composition relies on it, and
what the source says about it: for CREATE-X, KATHERINE and DESTINY-Breast05 only the abstract has been read, and it
does not say; OlympiA's and monarchE's reports estimate their ratios with a Cox proportional hazards model and
report no test of it in their text. Each fails to `unknown-direction`, so no figure follows if it is false. Where
a publication does report that hazards were not proportional, the result is marked `hazards: "non-proportional"`
and the composition is refused, whatever is assumed.

`compositionParts(composition)` in `argument-schema.ts` is the one accessor of a composition's operands. Lineage,
`impactOfAssumption`, `whatIfResolved` and the engine read through it, so a second operator is taught to one
function.

`inputStanding()` gives a composed input the verdict `conditional` when everything holds, or `contested` while an
assumption it uses is contested. Pages do not show composed inputs yet. Wiring one into a decision model is a product
change. Check the affected decisions and follow the [release guide](PRODUCT-APPROVAL.md).

## The worked example

`capecitabine-effect-carries-over-after-io` carries CREATE-X and the meta-analysis over to people who had neoadjuvant
pembrolizumab. Its typed assumption `ratio-holds-after-io` bridges `neoadjuvantImmunotherapy`, carries a relative
effect and falls back to no effect. The defeater `capecitabine-after-io-extrapolation-untested` now aims at that
assumption, so the assumption is contested and the claim stays very low.

`src/data/reasoning/tnbc-residual/compositions.ts` composes KEYNOTE-522's 36-month event-free survival for RCB-II
(75.7%) with CREATE-X's disease-free survival hazard ratio for triple-negative disease (0.58, 0.39 to 0.87):

| Scenario | 36-month EFS |
| --- | --- |
| Central | 85.1% |
| Capecitabine has no effect after immunotherapy | 75.7% |
| Hazard ratio at its upper limit (0.87) | 78.5% |
| Hazard ratio at its lower limit (0.39) | 89.7% |

Its verdict is contested while the defeater is open. If the ratio assumption fails, the composed figure falls back to
75.7%. Adding Yau's RCB-class hazard ratio is refused as a stratum double count, because the baseline is already
RCB-II. Lee's lymphovascular-invasion ratio passes the stratum check, but it still needs assumptions bridging
neoadjuvant immunotherapy, residual disease, endpoint and time origin before it composes. `src/lib/reasoning/transferability.test.ts` checks each of these.
