# 10x #2: a generalised cross-trial composition algebra

Proposal, 17 December 2026. Nothing here is implemented. Written against `947c1a5df` on
`t3/plan-10x-composition-algebra` (branched from `t3/standalone-claims-and-composed-inputs`).

Three models researched this independently and one synthesised it: Fable 5.2 (lead, engine and corpus reading),
Astra 6.3 (statistics, schema and engine design) and Neon High (audit of every `judgment` and `unsourced` input,
and the real trial pairs). Section 9 says who found what and where they disagreed.

Every figure below is read from a record in the graph and named by its id, or is arithmetic on such figures done
for this document. The arithmetic is here to test the design. None of it is a published result and none of it is
proposed for a page.

## 1. The decision in one page

`composeEstimate()` has one operator today, `proportional-hazards`: a landmark rate raised to a hazard ratio.
The request was to add operators so that the remaining cross-trial `judgment` inputs can be computed.

**What we recommend, in order:**

1. **Harden the operator that exists before adding any.** All three reviews found that the current engine already
   lets through calculations the evidence does not support (section 3). This is Phase 1 and it adds no operator.
2. **Add one new numeric operator, `bucher-indirect`**, restricted to two independent randomised comparisons
   against one declared anchor, with the interval propagated on the log scale from each result's own stated
   confidence level. It returns a ratio with an interval and one of three verdicts, and never one number alone.
3. **Add `landmark-difference`**, within one randomised result, for trials whose hazards are not proportional.
   It replaces a single hazard ratio that should not exist with a difference at a stated time.
4. **Make refusal a first-class, typed, checked outcome.** Seven of the open inputs should never produce a
   number. Today their reason is a sentence in `note`. It becomes a declared refusal that the engine re-derives,
   and that fails the build when the graph changes enough for the comparison to become possible.
5. **Refuse, by name:** unanchored comparisons (including matching-adjusted ones computed here), chains of
   indirect comparisons, piecewise-hazard projection, causal bounds for combinations and sequences, and any
   survival estimate built from a recurrence or progression ratio.

**The single most important finding.** For every live candidate pair, the indirect interval contains 1:

| Comparison (anchor) | Legs in the graph | Indirect hazard ratio, 95% interval |
| --- | --- | --- |
| Nivolumab plus relatlimab against nivolumab plus ipilimumab, overall survival (nivolumab) | `relativity-047-os-hr-5y`, `checkmate-067-os-hr-nivo-ipi-vs-nivo-10y` | 0.92 (0.69 to 1.22) |
| Nivolumab plus cabozantinib against nivolumab plus ipilimumab, overall survival, IMDC intermediate or poor risk (sunitinib) | `cm9er-os-hr-ip-2024`, `cm214-os-hr-ip-2026` | 0.94 (0.71 to 1.26) |
| Lenvatinib plus pembrolizumab against nivolumab plus ipilimumab, same setting (sunitinib) | `clear-os-hr-ip-2024`, `cm214-os-hr-ip-2026` | 1.07 (0.79 to 1.46) |
| Abemaciclib against ribociclib, invasive disease-free survival, node-positive (endocrine therapy alone) | `monarche-idfs-hr-itt-2026`, `p46-nat-nodes` | 1.00 (0.82 to 1.20) |
| Dabrafenib plus trametinib against pembrolizumab, recurrence-free survival (placebo) | `combi-ad-rfs-hr-final`, `keynote-054-rfs-hr-7y-2024` | 0.83 (0.64 to 1.06) |

So the value of this algebra to a patient is not a ranking. It is a checked, reproducible statement that
**these trials do not separate the two options**, with the interval that shows how far apart they could be and
the named assumptions it rests on. The design below is built so that a point estimate cannot be read as a
ranking: the verdict is computed from the interval, `not-distinguished` is never worded as "equivalent", and an
indirect line can never count as head-to-head evidence in `compareOptions` (it already cannot:
`reasoner.ts:572-593` excludes `cross-trial` lines).

**The Phase 1 cut, ready for approval,** is in section 8.1. It is one product pull request to `src/lib/reasoning`
that changes no rendered page, one data commit that follows it, and one script that needs no approval.

## 2. What the graph holds today

Measured on the live graph (`argumentGraph()`, 920 inputs, 25,755 claims, 56,865 results).

### 2.1 The 39 inputs that are not carried by a claim

There are 15 `judgment` and 24 `unsourced` inputs. Neon read every one against its source file. Only a minority
are composition problems at all.

| Group | Count | Inputs | What should happen |
| --- | --- | --- | --- |
| Anchored indirect comparison | 4 judgment | `mel-relatlimab-vs-ipi-nivo`, `rcc-input-checkpoint-tki-versus-checkpoint-pair`, `mel-adjuvant-dt-vs-pd1`, `hrpos-input-head-to-head-abemaciclib-vs-ribociclib` | `bucher-indirect`, each with its own conditions (section 8.2) |
| Hazards not proportional, or no ratio printed | 2 unsourced | `mel-dreamseq-os-hr`, `mel-s1801-efs-hr` | `landmark-difference`; S1801's ratio is also an extraction task |
| Must be refused by name | 4 judgment, 3 unsourced | `mel-neoadjuvant-ipi-nivo-vs-pembro`, `mel-sequence-after-adjuvant-pd1`, `mhrpos-input-dual`, `mhrpos-input-adc-order`, `mher2-active-comparison`, `mher2-next-line-effect`, `dlbcl-input-car-t-versus-bispecific` | Declared refusal (section 5) |
| Contested anchored comparison | 1 unsourced | `plan-adjuvant-phase-after-neoadjuvant-io` | Declared refusal now; revisit in Phase 3 |
| Already typed elsewhere, or imprecision in one trial | 2 judgment | `her2-baseline-clock-shift`, `rcc-input-favorable-risk-survival-benefit` | No operator. The first is already the typed assumption `symmans-rcb2-baseline-stands-for-patient`; the second is a subgroup that is too small, which no algebra fixes |
| Not an outcome | 5 judgment, 8 unsourced | The three `prostate-card-*` and two `bcc-card-*` question prompts; the colorectal, pancreatic and basal cell card thresholds and visit counts | Out of scope. A question prompt is not an estimate |
| Not yet read, or not yet mature | 10 unsourced | For example `her2-tdxd-os-hr`, `plan-alectinib-os`, `hrpos-input-ribociclib-idfs-6y-arm-rates`, `plan-cisplatin-absolute-benefit-by-stage` | Extraction or waiting. Never inferred from a surrogate |

The count that this project can honestly move is therefore eight cross-trial `judgment` inputs and six
`unsourced` ones, and eight of those fourteen start as a typed refusal, not as a number. The measure we
propose for the gate reflects that: **cross-trial inputs with neither a checked composition nor a checked
refusal**, 14 today, target 0.

### 2.2 Three facts about the data that shape the design

**The comparator list cannot identify an anchor.** `ResultBinding.comparator` is `[]` for true placebo
(KEYNOTE-054, COMBI-AD), for a background therapy both arms received and nobody recorded (monarchE's endocrine
therapy of choice, NATALEE's mandatory non-steroidal aromatase inhibitor, the chemotherapy in CheckMate 816 and
KEYNOTE-671), for a physician's choice of chemotherapy (EMERALD, DESTINY-Breast04 and 06, TROPiCS-02), for a
strategy (ZUMA-7, TRANSFORM) and for a single-arm cohort (DESTINY-Breast12). A scan that pairs cited hazard
ratios by endpoint and comparator key finds 2,249 "anchored pairs" and 152 "closed loops" among 2,238 results,
and the first forty loops are almost all artefacts of the empty list. An operator that matched anchors by key
would join incomparable trials silently. Anchors must be declared and evidenced (section 4.2).

**Confidence levels are not all 95%.** Of 3,453 cited hazard ratios with an interval, 3,306 state 95%, 120 state
another level (from 60% to 99.9%) and 27 state none. `nadina-efs-hr-2024` is 0.32 with a **99.9%** interval of
0.15 to 0.66. Reading that interval as 95% gives a standard error 1.68 times too large (0.378 against 0.225).
The three CheckMate 067 progression-free survival ratios from 2015 mix 99.5% and 95% intervals.

**Almost nothing says whether hazards were proportional.** `hazards` is present on 81 of 9,172 relative-effect
results (42 `non-proportional`, 39 `proportional`); 24 cited hazard ratios are marked `non-proportional` (KEYNOTE-177's `mcrc-kn-pfs` and `mcrc-kn-os-final`,
CheckMate 9DW's `hcc-cm9dw-os`, MARS-2, POUT, PARADIGM among them). Absence of the field is not evidence that the
assumption held, so it has to be carried as a named assumption, not inferred.

Two further facts. Enrolment envelopes exist for most candidate trials but are not on the graph: only 29 of 6,202
cohorts carry `envelope` (`src/data/reasoning/index.ts:487-498`); the 675 rows of `enrolmentEnvelopesWave16`,
which cover the root cohort of all twelve candidate trials checked, are read only by the tumour board
(`tumor-board.ts:542-544`). And an envelope records fitness bounds (performance status, age, brain metastases,
kidney and heart function), not the disease-risk mix, background partner, follow-up or crossover that decide
whether two trials can be compared. It is one input to a transitivity check and cannot be the check.

## 3. What is wrong with the engine as it stands

These were found independently and agree. Each is fixed in Phase 1.

1. **A hazard ratio marked non-proportional composes.** `composeEstimate` accepts a modifier on its kind,
   measure and estimate alone (`transferability.ts:519-533`) and reads neither `hazards` nor `effectTime`. The
   computed `non-proportional` doubt is cleared when the claim cites a landmark or restricted-mean line from the
   same people (`argument.ts:435-445`, `612-619`). That companion makes the claim more honest; it does not make
   one ratio valid as an exponent.
2. **A shared assumption fails wrongly.** In `hrpos-input-cdk46-after-olaparib-gbrca` both modifiers name
   `olaparib-and-cdk46-effects-add` (`failsTo: "smaller-effect"`). The scenarios give 80.0% and 81.1% for each
   drug alone and 87.3% for both. But `whatIfFails` on that one reference sets **both** ratios to 1 and reports
   70.9% to 87.3% (`transferability.ts:587-603`): the failure of "the two effects add" is read as "neither drug
   works". An assumption must be evaluated once across every component that names it, with a meaning its
   operator defines.
3. **The interval is understated and mislabelled.** Scenarios move one ratio to one end of its interval at a
   time and ignore the baseline's own interval. For the same input the one-at-a-time span is 83.7% to 90.1%; the
   two ratios' joint interval on the log scale gives 82.3% to 90.9%. The derivation strings of both HER2
   compositions call a ratio-only span a "95% CI" of the composed survival (`her2-residual/compositions.ts:116`,
   `152`). It is not one.
4. **A bridge is not checked against where it comes from or what it carries.** `closure()` unions the `bridges`
   of every assumption in `via` (`transferability.ts:491-496`). It does not check that an assumption's `from`
   reaches that component, or that a baseline is bridged on the absolute scale and a ratio on the relative one.
5. **Two treatment effects multiply with no assumption required.** `modifier-independence` is asked for only
   when covariates overlap. Two `treatment-effect` modifiers with no interaction evidence should not multiply
   unless the composition says, typed, that they may. `payloadClassOf()` (`intervention.ts:118-129`), which the
   reasoner already uses to warn on same-payload antibody-drug conjugate sequences (`reasoner.ts:952-988`), is
   never consulted here.
6. **The composition's shape is read in four places by hand.** `compositionClaims` and `compositionRefs` in
   `transferability.ts`, `reasoner.ts:1254` and `lineage.ts:593-596` each walk `baseline` and `modifiers`
   directly. A second operator would have to be taught to all four. One accessor fixes this.
7. **Nothing stops a survival estimate from a surrogate ratio.** An `overall-survival` estimand with a
   disease-free or event-free modifier is today bridged by any `endpoint-equivalence` assumption. That crossing
   should not be available at all.

## 4. The design

### 4.1 Principles

1. **The estimand comes first.** Every composition says what kind of thing it estimates. An operator is a way to
   reach one kind of output, and an output of one kind is never passed off as another.
2. **A set of figures, never one.** This is the existing rule (`docs/TRANSFERABILITY-ASSUMPTIONS.md`) and it
   holds for every operator: the estimate, its sampling interval, and what each named assumption's failure does.
3. **Sampling uncertainty and assumption uncertainty are kept apart.** An interval says how much chance could
   move the figure if every assumption holds. It says nothing about whether they hold, and is never labelled as
   if it did.
4. **A refusal is a result.** It has a code, a component, the fields that triggered it and what would lift it.
5. **Identity is positively evidenced.** Sameness of an anchor, an endpoint or a population is declared and
   checked. It is never concluded from a missing field or an empty list.
6. **Prefer what was published.** Where a peer-reviewed indirect comparison or network meta-analysis exists, it
   enters as a claim with `cross-trial` inference and its own doubts. A computed estimate for the same contrast
   is then a concordance check, and a disagreement raises a defeater.
7. **No threshold where a threshold would be false precision.** No universal cut-off on follow-up ratio,
   baseline-risk gap or publication year. Where a difference matters, it requires a named assumption that a
   defeater can be aimed at.

### 4.2 The operators

| Operator | Output | Status |
| --- | --- | --- |
| `proportional-hazards` | Landmark probability with scenarios | Exists. Hardened in Phase 1 |
| `bucher-indirect` | Hazard ratio, 95% interval, verdict | New, Phase 2 |
| `landmark-difference` | Percentage-point difference at one time, interval where the arms print one | New, Phase 2 |
| `unanchored` | Always a refusal | New, Phase 2. Exists so that the refusal can be recorded and checked |
| Restricted-mean difference | Months over a stated window | Not an operator. A published contrast is a claim; subtracting two arm means with no standard error is a described figure only |
| Anchored landmark contrast, pooling, piecewise projection, nesting | | Phase 3 research, each gated on the back-test (section 7) or refused (section 6) |

#### `bucher-indirect`

For two randomised comparisons against the same control C, on the log scale:

```
theta_AB = ln(HR_AC) - ln(HR_BC)
SE_AB    = sqrt(SE_AC^2 + SE_BC^2)            independent trials only
95% interval = exp(theta_AB +/- 1.959964 * SE_AB)
```

**Standard errors.** The graph stores no standard error. Each is rebuilt from a two-sided interval at its own
stated level p: `SE = (ln U - ln L) / (2 * z((1 + p) / 2))`. Rules:

- `levelPercent` absent: refuse (`ci-level-missing`). Never assume 95%.
- A one-sided bound (`confidenceBound`) or a credible interval: refuse (`ci-method-unsupported`).
- Require `0 < L < HR < U`, and `ln HR` within rounding of the midpoint of `ln L` and `ln U`. The check uses the
  printed precision: if no values inside the rounding cells satisfy `HR^2 = L * U`, refuse (`ci-log-asymmetry`).
- The standard error used is the largest the rounding cells allow, so rounding widens and never narrows.
- A level other than 95% is converted and recorded (`ci-level-converted`). An interim analysis with an
  alpha-spent interval is converted the same way but capped (`immature-follow-up`), since a repeated interval's
  construction is not recoverable from its level.
- The normal quantile needs a tested implementation accurate to 1e-9. The one at `argument.ts:1239-1246` is
  accurate to 4.5e-4, which is enough to restate an interval in prose and not enough here.

**The anchor is declared.** A composition names its anchor, and each leg must match it:

| What must match | Checked against | If it does not |
| --- | --- | --- |
| Control drugs and comparator kind | Each leg's `ResultBinding.comparator` keys and `comparatorKind` | `anchor-mismatch`, refused |
| That the control is specified at all | An empty comparator needs a new `ResultBinding.background` (what both arms received), stated even when it is nothing | `anchor-insufficiently-specified`, refused |
| Same agent, different dose, schedule or permitted partner | Declared on the leg | Needs a typed `exposure-equivalence` assumption with a warrant; the output is marked as bridged |
| Different agents of one class, or a choice against a fixed drug | | `anchor-mismatch`, refused, whatever is assumed. Adjuvant nivolumab is not adjuvant pembrolizumab here; "lenvatinib or sorafenib" is not sorafenib |
| Which arm is which | `group` and `referenceGroup` map to the binding's arms | `orientation-unknown`, refused |
| Endpoint and who assessed it | `ResultBinding.endpoint`; `endpointDefinition` and `reader` where both legs state one | `endpoint-definition-mismatch`, refused. `flaura2-pfs-hr-primary` (investigator assessment) and `mariposa-pfs-hr-primary` (blinded independent central review) share an osimertinib control and still fail |
| Clock | `timeOrigin` | Stated and different: refused. Not stated: needs a `clock-shift` assumption, as the live compositions already do |
| Kind of estimate | `analysisMethod`, `model.type`, `analysisSet`, `adjustment` | `estimand-class-mismatch`, refused, for intention-to-treat against crossover-adjusted, Cox against Fine and Gray, or covariate-adjusted against not. Different stratification factors in two primary analyses are recorded, not refused |
| Randomisation | The leg's evidence line is `randomized-comparison`, or `randomized-subgroup` with `subgroup.formedAt: "before-randomization"` | `non-randomized-leg` or `post-randomization-subgroup`, refused |
| Independence | `shareCohort`, trial id and source differ; both results have a cohort | `shared-control-double-count` or `independence-unverified`, refused |

**Shared controls are refused, and CheckMate 067 shows why.** Its 2015 report gives all three contrasts.
Dividing `checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015` (0.42) by `checkmate-067-pfs-hr-nivo-vs-ipi-2015` (0.57)
gives 0.737, and the direct `checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015` is 0.74: the algebra is right. But the
independent-legs standard error is 0.149 against 0.109 for the direct contrast, 36% too wide, because both legs
share one ipilimumab arm. The formula's interval is wrong whenever the legs are correlated, and the within-trial
contrast should simply be cited. This is a permanent test fixture.

**Exactly two legs and one anchor.** A `bucher-indirect` whose leg is itself indirect is `chain-too-long`. Longer
paths need a network model with covariance, heterogeneity and a consistency check, which is not this.

**Transitivity.** Mechanical where the graph can decide, a typed assumption where it cannot:

- Mechanical: each leg against the estimand through `componentGaps` (already built); the two legs against each
  other on every situation dimension (`unbridged-effect-modifier` when they differ and nothing bridges it);
  `population-disjoint` when no branch is common to both legs and the estimand; envelope bounds that disagree
  once envelopes are on the graph (CheckMate 214 excluded brain metastases, the three other first-line kidney
  trials admitted treated stable ones).
- Named and capped: a follow-up gap needs a `constant-effect` assumption (CheckMate 9ER's 44 months against
  CheckMate 214's 9.3 years, where the shorter trial's ratio is still drifting); an overall-survival leg with a
  subsequent-therapy imbalance of 15 points or more, the graph's existing rule (`reasoner.ts:1005-1022`), raises
  `crossover-asymmetry`; a subgroup that was not a stratification factor raises `subgroup-leg` (CLEAR's IMDC
  groups); a descriptive or alpha-spent leg raises `descriptive-leg` (both overall-survival legs of the melanoma
  pair).
- Reported, never thresholded: both control arms' rates at a common landmark, and each trial's enrolled mix
  where recorded, printed beside the estimate. A cap follows only from a tolerance the composition itself
  declares and justifies.
- Every leg carries a `hazard-shape` assumption unless its result says `hazards: "proportional"`.
  `hazards: "non-proportional"` or any `effectTime` is a refusal that no assumption can bridge.

**Output.** `{ estimate, interval95, logSE, verdict }`, where the verdict is `favours-left`, `favours-right` or
`not-distinguished`, computed from the unrounded interval. A failed transitivity or anchor assumption gives
`unknown`, not a ratio of 1: if the trials cannot be compared, nothing follows about which is better.

#### `landmark-difference`

Within one randomised result, at one stated time, `S_A(t) - S_B(t)` in percentage points. It uses a published
difference and interval where the result has one, and otherwise the two arms' intervals, marked approximate. It
refuses a cumulative incidence passed as survival (`unsupported-landmark-scale`), arms from different results,
and a landmark beyond the follow-up. DREAMseq is the fixture: `dreamseq-os-2y` gives 71.8% (62.5 to 79.1)
against 51.5% (41.7 to 60.4), a 20.3-point difference at two years, with the early-stop and crossover doubts
carried along and the single-ratio input left unsourced. Deriving a hazard ratio from two landmark rates is
refused (`hr-from-landmarks`): for S1801 the two-year rates imply a ratio of cumulative hazards of 0.46, which is
not the trial's hazard ratio and must not be stored as one.

#### Hardened `proportional-hazards`

Unchanged in shape and in every figure the four live compositions give centrally. Changed in what it refuses and
how it reports (section 8.1).

### 4.3 Schema

`argument-schema.ts`. The existing object becomes one member of a discriminated union and parses byte for byte as
before.

```ts
export const COMPOSITION_ISSUE_CODES = [/* the 13 existing, then the new ones of section 6 */] as const;

const Component = z.strictObject({ claim: id, result: id, via: z.array(AssumptionRefSchema).default([]) });
const Landmark = z.strictObject({ value: z.number().positive(), unit: z.enum(["months", "years"]) });

/** A refusal the author expects. The engine must reach at least these codes, or the build fails. */
const Expect = z.strictObject({
  refused: z.array(z.enum(COMPOSITION_ISSUE_CODES)).min(1),
  liftsWhen: z.strictObject({
    trials: z.array(z.string().regex(/^NCT\d{8}$/)).min(1).optional(),
    note: z.string().min(1),
  }).optional(),
});

export const ProportionalHazardsCompositionSchema = z.strictObject({
  estimand: z.strictObject({ situation: SituationSchema, endpoint: z.enum(ENDPOINTS), timeOrigin: z.enum(TIME_ORIGINS), landmark: Landmark }),
  baseline: Component.extend({ group: z.string().min(1) }),
  modifiers: z.array(Component.extend({ role: z.enum(["treatment-effect", "prognostic-factor"]) })).default([]),
  operator: z.literal("proportional-hazards"),
  expect: Expect.optional(),
});

const Leg = Component.extend({
  /** Same agent as the anchor at another dose, schedule or permitted partner; needs exposure-equivalence. */
  anchorDeparture: z.string().min(1).optional(),
});
export const BucherIndirectCompositionSchema = z.strictObject({
  operator: z.literal("bucher-indirect"),
  estimand: z.strictObject({
    situation: SituationSchema, endpoint: z.enum(ENDPOINTS), timeOrigin: z.enum(TIME_ORIGINS),
    measure: z.literal("hazard-ratio"),
    intervention: InterventionSchema, comparator: InterventionSchema,
  }),
  anchor: z.strictObject({
    intervention: InterventionSchema,
    comparatorKind: z.enum(["placebo", "observation", "active"]),
    background: InterventionSchema,
  }),
  left: Leg,    // estimand.intervention against the anchor
  right: Leg,   // estimand.comparator against the anchor
  expect: Expect.optional(),
});

export const LandmarkDifferenceCompositionSchema = z.strictObject({
  operator: z.literal("landmark-difference"),
  estimand: z.strictObject({ situation: SituationSchema, endpoint: z.enum(ENDPOINTS), timeOrigin: z.enum(TIME_ORIGINS), landmark: Landmark }),
  source: Component, minuend: z.string().min(1), subtrahend: z.string().min(1),
  expect: Expect.optional(),
});

export const UnanchoredCompositionSchema = z.strictObject({
  operator: z.literal("unanchored"),
  estimand: z.strictObject({ situation: SituationSchema, endpoint: z.enum(ENDPOINTS), intervention: InterventionSchema, comparator: InterventionSchema }),
  left: z.strictObject({ claim: id, result: id.optional() }),
  right: z.strictObject({ claim: id, result: id.optional() }),
  expect: Expect,   // required
});

export const CompositionSchema = z.discriminatedUnion("operator", [
  ProportionalHazardsCompositionSchema, BucherIndirectCompositionSchema,
  LandmarkDifferenceCompositionSchema, UnanchoredCompositionSchema,
]);
```

Three smaller changes:

- `ResultBindingSchema` gains `background: InterventionSchema.optional()`: what both arms received. Optional, so
  no existing binding changes; required only of a leg of an indirect comparison.
- `ModelInputSchema` gains two refinements. A composition that expects a refusal has `basis` `judgment` or
  `unsourced` and no `values`. Any other composition has `basis: "claim"`. Each value of a composed input names
  the output it is (`central`, an interval end, or a scenario) instead of being matched against any rounded
  figure, and `derivation` no longer excuses a value the engine did not produce (`transferability.ts:645-648`).
- **Operator obligations.** An operator needs assumptions that bridge no population difference: that hazards are
  proportional, that the trials are exchangeable, that two effects are independent. `assumptionAudit` would call
  these stale bridges (`transferability.ts:212-218`). A short list of obligation keys (`hazardShape`,
  `transitivity`, `anchorEquivalence`, `independence`) is added beside `NON_SITUATION_BRIDGES`; a bridge on one
  is live exactly when a composition names the assumption for that obligation.

### 4.4 Engine

```ts
type Estimate =
  | { kind: "landmark-probability"; percent: number }
  | { kind: "relative-effect"; measure: "hazard-ratio"; estimate: number; logSE: number; interval95: [number, number];
      verdict: "favours-left" | "favours-right" | "not-distinguished" }
  | { kind: "landmark-difference"; percentagePoints: number; interval95?: [number, number]; approximate: boolean };

type Evaluation =
  | { status: "estimated"; estimate: Estimate; scenarios: Scenario[]; caps: CompositionIssue[]; notes: CompositionIssue[] }
  | { status: "scenarios-only"; scenarios: Scenario[]; caps: CompositionIssue[]; notes: CompositionIssue[] }
  | { status: "unknown"; reason: string }
  | { status: "refused"; issues: CompositionIssue[]; expected: boolean };

type CompositionOperator<C> = {
  id: string;
  parts(c: C): ComponentRef[];                        // the one accessor: lineage, proof, impact, whatIfResolved
  obligations(c: C): Obligation[];                    // assumptions the operator itself needs, by kind
  validate(g: ArgumentGraph, c: C): CompositionIssue[];
  evaluate(g: ArgumentGraph, c: C, failed: AssumptionRef[]): Evaluation;
  onFailure(c: C, ref: AssumptionRef, a: Assumption): "null-effect" | "smaller" | "scenarios" | "unknown";
};
```

A shared executor owns what every operator needs: resolving references, cycle detection, citation and binding
checks, `componentGaps` closure with source and scale legality, issue severity and ordering, scenario
generation, and rounding. `CompositionIssue` gains `severity` (`refuse`, `cap`, `note`) and the observed and
expected values. Issues are all reported, in a fixed order: structure, identity, estimand, independence, hazard
shape, interval, transitivity.

`ComposedEstimate` keeps its present fields for `proportional-hazards` so that the existing tests and callers do
not move, and gains `evaluation`.

**Numbers.** Computed at full precision, units normalised once, a non-finite result refused, rounded once for
display. A rounded figure is never an operand. A ratio prints to two decimals and a percentage to one, and a
bound that rounds to 1.00 prints to three. The verdict uses the unrounded bounds.

### 4.5 Scenarios and counterfactuals, for every operator

| Function | Today | Generalised |
| --- | --- | --- |
| `withoutAssumption` | Graph surgery on one claim | Unchanged |
| `whatIfFails` | Recomputes a proportional-hazards figure with `failed` | Calls `evaluate(..., failed)` and reports the two evaluations. Each assumption is evaluated once across all components naming it; the operator's `onFailure` decides its meaning. Independence failing gives named scenarios (each drug alone, both), never a bound: antagonism is possible, so the product is neither a ceiling nor a floor. Transitivity failing gives `unknown` |
| `whatIfResolved` | Walks `baseline.via` and `modifiers.via` by hand (`reasoner.ts:1254`) | Uses `parts()`. A declared refusal's `liftsWhen.trials` appear as `ongoing-trial` targets that would unblock that input, which is what the trial-readout engine (10x #3) needs |
| `inputStanding` | `composition-invalid`, `unsourced-value`, `contested`, `conditional` | Adds `composition-refused` (declared and verified). A cap is a computed doubt on the input, open until a typed assumption or a stated residual defeater answers it, so a capped estimate is `contested`, never `conditional`. `conditional` stays the best a composed figure can be |
| `impactOfAssumption` | Hand walk | Uses `parts()` |
| Lineage | Baseline and modifier claims as children of the input | An operator node between the input and its operands: operator, formula version, ordered operands with their roles, the obligations and which assumption meets each. A refusal is a node with its codes |
| Proof | Hashes the stored input and its sources | Adds a calculation leaf: the hash of the operator, formula version, operand ids, the exact numbers read and the outputs. `verifyProofBundle` recomputes it through the engine. Roots change only for composed inputs |

## 5. Refusal as a typed result

A cross-trial `judgment` input today is `values: []` and a sentence. Under this design it carries a composition
with `expect.refused`, and three things become true:

- **The reason is checked.** The engine evaluates the composition and must refuse with at least the declared
  codes. If the note says "no common comparator" and the engine finds one, the build fails.
- **Staleness is detected.** If a later ingest adds the missing leg, the engine stops refusing, and the gate
  fails with `stale-refusal`: this comparison can now be composed. That is how the project learns that a named
  gap has closed, without anyone remembering to look.
- **The gap is connected to what would close it.** `liftsWhen.trials` names the registry ids, CARE1
  (NCT06364631) for the kidney comparison, so `whatIfResolved` can rank an ongoing trial by the refusals it
  would lift.

The first seven:

| Input | Declared codes | Why |
| --- | --- | --- |
| `mel-neoadjuvant-ipi-nivo-vs-pembro` | `anchor-mismatch`, `missing-result` | NADINA's control is adjuvant nivolumab, S1801's adjuvant pembrolizumab; S1801 has no ratio in the graph; landmarks at 12 and 24 months; stage IV admitted to one |
| `mel-sequence-after-adjuvant-pd1` | `protocol-excluded-exposure` | DREAMseq excluded prior adjuvant PD-1 (`dreamseq-excluded-adjuvant-pd1`) and its hazards are not proportional |
| `mhrpos-input-dual` | `anchor-insufficiently-specified`, `unbridged-effect-modifier` | EMERALD's control was a choice; no co-mutated subgroup is measured |
| `mhrpos-input-adc-order` | `mechanism-overlap`, `sequence-effect-unidentified` | Trastuzumab deruxtecan and sacituzumab govitecan share a payload class; no sequence trial |
| `mher2-active-comparison` | `unanchored-comparison` | DESTINY-Breast12 is single-arm |
| `mher2-next-line-effect` | `unanchored-comparison` | A cohort with no comparator, after a drug HER2CLIMB's patients had not received |
| `dlbcl-input-car-t-versus-bispecific` | `unanchored-comparison`, `population-disjoint` | No common control; transplant-eligible against transplant-ineligible |

## 6. The refusal taxonomy

The 13 existing codes stay. New codes, each with the field it reads and one test.

**Refuse.**

| Code | Trigger | Fixture |
| --- | --- | --- |
| `non-proportional-hazards` | An operand ratio has `hazards: "non-proportional"` | `mcrc-kn-pfs`, `hcc-cm9dw-os` as a modifier or a leg |
| `time-specific-ratio` | An operand ratio has `effectTime` | A POSH ratio "at 2 years" |
| `surrogate-to-survival` | Estimand endpoint family `death`, operand family `event` | An overall-survival estimand with `db05-idfs-hr-itt` |
| `interaction-unidentified` | Two `treatment-effect` modifiers without `modifier-independence` on each | The CDK4/6 composition with the assumption removed |
| `mechanism-overlap` | Two modifiers' drugs share `payloadClassOf` or a drug class, with no sequence evidence | Trastuzumab deruxtecan with sacituzumab govitecan |
| `assumption-source-mismatch` | A bridging assumption's `from` does not reach the component | A `via` borrowed from an unrelated claim |
| `assumption-scale-mismatch` | A baseline bridged by a relative-scale assumption, or a ratio by an absolute one | Swap the TNBC composition's two `via` lists |
| `unanchored-comparison` | The `unanchored` operator; or a leg whose result is single-group | `mher2-db12-active-pfs` against HER2CLIMB |
| `anchor-mismatch` | Leg comparator keys or kind differ from the anchor; a choice against a fixed drug; different agents | CheckMate 9DW against a sorafenib-controlled trial; NADINA against S1801 |
| `anchor-insufficiently-specified` | Empty comparator and no `background` | monarchE against NATALEE as bound today |
| `orientation-unknown` | `referenceGroup` not stated, or groups not mapped to arms | Synthetic |
| `non-randomized-leg`, `post-randomization-subgroup` | Evidence inference; `subgroup.formedAt` | An observational ratio as a leg |
| `endpoint-definition-mismatch` | Endpoints differ, or both legs state an `endpointDefinition` or `reader` and they differ | `flaura2-pfs-hr-primary` against `mariposa-pfs-hr-primary` |
| `clock-mismatch` | Both clocks stated and different | Synthetic |
| `estimand-class-mismatch` | `analysisMethod`, `model.type`, `analysisSet` or adjustment class differ | `clear-final-os-adjusted` against an intention-to-treat leg |
| `shared-control-double-count`, `independence-unverified` | Legs share a cohort root or trial; a leg has no cohort | The CheckMate 067 triangle |
| `superseded-estimate` | A later result `supersedes` the operand for the same estimand | An earlier data cut used as a leg where the graph marks a later one as superseding it |
| `ci-level-missing`, `ci-method-unsupported`, `ci-log-asymmetry`, `invalid-log-estimate` | Section 4.2 | `monarche-idfs-hr-nac-ypn-1-3-2022` (no level); a one-sided bound |
| `unbridged-effect-modifier`, `population-disjoint` | Legs differ on a situation dimension with no bridge; no common branch | monarchE against NATALEE at whole-trial level (node-negative admitted to one) |
| `protocol-excluded-exposure` | The estimand's prior therapy is one a leg's protocol barred (`PRIOR_THERAPY_EXCLUSIONS`, or an open defeater saying so) | DREAMseq after adjuvant PD-1 |
| `chain-too-long`, `composition-cycle` | An operand is itself indirect; an input depends on itself | Synthetic |
| `unsupported-landmark-scale`, `hr-from-landmarks` | Cumulative incidence as survival; a ratio derived from two rates | S1801 |
| `sequence-effect-unidentified` | A sequence estimand with no sequence trial | `mhrpos-input-adc-order` |
| `stale-refusal` | A composition expects a refusal the engine no longer reaches | Add the missing leg in a test graph |

**Cap** (it computes; the input is `contested` until each is answered): `follow-up-mismatch`,
`immature-follow-up`, `crossover-asymmetry`, `subgroup-leg`, `descriptive-leg`, `representation-unknown`,
`baseline-risk-divergence` (only against a tolerance the composition declares).

**Note** (printed, no effect on standing): `ci-level-converted`, `ci-rounding-widened`,
`model-specification-differs`, `closer-cut-available` (the graph holds another data cut of the same cohort and
endpoint with nearer follow-up), `shared-participants` (a baseline and a modifier from one trial: legitimate
for a figure, not independent for an interval).

## 7. Validation before anything is trusted

A new operator earns its place by being tested against what is known, on this graph.

- **Triangle back-test.** Wherever the graph holds a direct randomised contrast and both anchored legs, with
  anchors confirmed by hand, the indirect interval should contain the direct estimate. The script reports
  coverage and every miss. CheckMate 067 is the first row. A miss is a finding about the trials or the method,
  and is written down either way.
- **Concordance with published comparisons.** Where the corpus holds a published indirect comparison of a pair,
  the computed estimate is compared with it, and a disagreement beyond rounding blocks that conversion until it
  is explained.
- **Properties.** `HR_AB * HR_BA = 1` and reciprocal interval ends. A wider input interval never gives a
  narrower output. Level conversion round-trips. The quantile matches reference values (1.959964 at 97.5%,
  3.290527 at 99.95%). Refusal order is deterministic. Evaluation is pure: same graph, same bytes.
- **No regression.** Every existing composition parses to the same object and gives the same central figure,
  before and after the union (`transferability.test.ts:61-74`, `321-339`).

The back-test runs as a script under `scripts/reasoning/`, which is neither product nor data, so it can be built
and read before any engine change is proposed. Its report is the evidence that goes with the Phase 2 pull
request.

## 8. The build plan

Classes are from `scripts/change-class.ts`: `src/lib/**` is product and waits for the owner; `src/data/**` is
data except `decision.ts`, `decision-tools/` and `compiled-tools/`; tests, documents and scripts are neither.
Nothing in any phase changes a rendered page. Showing a composed figure to a reader is 10x #1 and is its own
product decision, with screenshots.

Tests are run as named files, at most six locally, and anything broader on Modal (`onco-modal-runner`).

### 8.1 Phase 1: harden what exists. Ready to start

**1A. Product pull request, through `scripts/propose-product-change.sh`.** No new operator, no change to any
page or `decision.ts`, and the four live compositions keep their central figures.

| File | Change |
| --- | --- |
| `src/lib/reasoning/argument-schema.ts` | `CompositionSchema` becomes a discriminated union with the one existing member, exported as `ProportionalHazardsCompositionSchema`. `COMPOSITION_ISSUE_CODES` as a const array. Obligation keys |
| `src/lib/reasoning/transferability.ts` | `compositionParts()`, used by `compositionClaims`, `compositionRefs` and `impactOfAssumption`. New refusals: `non-proportional-hazards`, `time-specific-ratio`, `surrogate-to-survival`, `interaction-unidentified`, `mechanism-overlap`, `assumption-source-mismatch`, `assumption-scale-mismatch`. `CompositionIssue.severity`. Each failed assumption evaluated once; independence failure gives scenarios. Baseline-interval scenarios; ratio-interval scenarios named as such; a joint log-scale ratio interval for two or more modifiers. The `hazard-shape` obligation as a counted gap, not yet a refusal. `evaluation` on `ComposedEstimate` |
| `src/lib/reasoning/reasoner.ts` | `whatIfResolved` uses `compositionParts()` (line 1254) |
| `src/lib/reasoning/lineage.ts` | Uses `compositionParts()` (lines 593 to 596) |
| `src/lib/reasoning/transferability.test.ts` | The existing assertions unchanged, plus those below |
| `src/lib/reasoning/composition-hardening.test.ts` (new) | Those below |
| `docs/TRANSFERABILITY-ASSUMPTIONS.md` | The new refusals and the failure semantics |

Tests in 1A:

1. Each of the four live compositions parses to the same object as before, and `central` is unchanged: 85.1,
   66.5, 94.3, 87.3.
2. A variant of the TNBC composition whose modifier is `mcrc-kn-pfs` refuses with `non-proportional-hazards`,
   and still refuses when the holder claim cites a landmark companion.
3. A modifier with `effectTime` refuses with `time-specific-ratio`.
4. An overall-survival estimand with an invasive disease-free survival modifier refuses with
   `surrogate-to-survival`, whatever `endpoint-equivalence` assumption is supplied.
5. `whatIfFails` on `olaparib-and-cdk46-effects-add` returns the three named scenarios (80.0, 81.1, 87.3) and no
   range reaching 70.9.
6. The CDK4/6 composition with `modifier-independence` removed refuses with `interaction-unidentified`.
7. Two same-payload conjugates as modifiers refuse with `mechanism-overlap`.
8. Swapping the baseline's and the modifier's `via` lists refuses with `assumption-scale-mismatch`; a `via` from
   an unrelated claim refuses with `assumption-source-mismatch`.
9. The baseline's interval appears as two scenarios where the landmark group prints one, and the composed
   `range` widens to include them.
10. `whatIfResolved(..., { assumptions: true })` and `traceLineage` give the same output for the four
    compositions before and after the accessor.
11. Refusals come back in the fixed order for a composition that breaks three rules at once.

**1B. Data commit, after 1A merges.** Ships on its own.

- `src/data/reasoning/her2-residual/compositions.ts`: both `derivation` strings stop calling the ratio-only span
  a "95% CI" of the composed survival.
- `src/data/reasoning/hr-positive-cdk46/compositions.ts`: the `derivation` states the three scenarios as
  scenarios.
- The four holder claims each gain a typed `hazard-shape` assumption for their ratio, with the obligation key.
- `src/lib/reasoning/gates.test.ts` (neither): three ratchets. Proportional-hazards modifiers without a
  `hazard-shape` assumption, 5 today, to 0. Composed inputs whose derivation claims a confidence interval the
  engine did not produce, 2 to 0. Cross-trial inputs with neither a checked composition nor a checked refusal,
  pinned at 14.

**1C. Neither, needs no approval, can start today.**

- `scripts/reasoning/indirect-backtest.ts` with its test: the standard-error rebuild, the quantile, the
  indirect formula and the triangle back-test, as pure functions over the graph, writing
  `docs/proposals/indirect-backtest.md`. It is the prototype of the Phase 2 mathematics, checked before it is
  proposed for `src/lib`.
- Extraction tasks, as data, each resolved from the source and never from memory: S1801's printed hazard ratio;
  KEYNOTE-054's BRAF-mutant recurrence-free survival subgroup; the IMDC intermediate or poor risk ratio for
  KEYNOTE-426; `levelPercent` on the 27 cited ratios that state none; `timeOrigin` on the candidate legs that
  say `not-stated`; whether each candidate subgroup was a stratification factor.

Phase 1 converts no `judgment` input. It makes the four compositions that exist say only what they can support,
and it builds the evidence for Phase 2.

### 8.1.1 Phase 1A and 1C as built, 17 December 2026

Approved and built on `t3/plan-10x-composition-algebra`. 1A is one product commit, 1C one commit of a script, its
test and its report, and the extraction results below are one data commit. Nothing is pushed.

**Where the build differs from the plan above.**

- The older fields of a composed estimate (`central`, `centralRange`, `scenarios`, `range`) are unchanged. The
  typed scenarios, the baseline's interval, the joint ratio interval and the widened range are on a new
  `evaluation` field. `packages/convex-mirror/src/explorer-sync.ts` reads the older `scenarios`, and changing
  what it reads is a product change of its own. Test 9 therefore reads `evaluation`.
- `src/lib/reasoning/interval-math.ts` landed in 1A, not 2A, because the joint interval needs the quantile and
  the standard-error rebuild. The back-test script imports it and holds no copy.
- The engine produces no joint interval for the CDK4/6 input, so the 82.3% to 90.9% in section 3 is not a
  figure the graph shows. OlympiA's ratio is stored as 0.648 (0.508 to 0.823), which is not symmetric on the
  log scale at three decimals, and the rule refuses to rebuild a standard error from it (`ci-log-asymmetry`).
  The input also carries a `shared-participants` note: its baseline and one ratio are both monarchE. The rule
  was kept as written. The record (`olympia-idfs-hr-neoadjuvant-2026`) says its values were read from a figure
  image. The adjuvant row of the same figure, 0.657 (0.479 to 0.897), is off centre in the same direction by about
  the same amount, which points to the trial's interval method and not to a slip in transcription. Phase 2 should
  decide whether an interval like that is refused or carried with a wider standard error.
- `hazard-shape-unstated` is a counted gap on five ratios, as planned. Phase 1B closes it.
- The explorer mirror still walks `baseline` and `modifiers` by hand. It is not in `src/lib` and was left alone.

**What the back-test found** (`docs/proposals/indirect-backtest.md`). After the rebase onto the fork's main branch, a standard
error can be rebuilt from 3,324 of 3,470 cited hazard-ratio intervals. 136 are refused as not log-symmetric beyond rounding, 5 state no level
and 5 are not valid on the log scale. The graph holds four triangles inside one report and none across separate
trials. In all four the direct estimate lies inside the indirect interval, and the indirect standard error is
1.19 to 1.37 times the direct one. The method is therefore checked only where the three arms were randomised
together. Phase 2 should not be read as validated across trials.

**Extraction results.** Each was read from the source text. Where the text does not say, the gap is named.

| Task | Outcome | Source |
| --- | --- | --- |
| `levelPercent` on the 27 ratios with none | 22 set to 95. Ten print "95% CI" with the figure, in a table header or as a defined abbreviation. Eleven sit in an abstract or passage that states 95% for the first interval of a series and prints the rest bare, the journal's house style. One (`idhg-e22033-codel-pfs`) is a table row whose neighbouring cell the abstract prints as a 95% interval. Five are left unset | The stored quote, the PubMed abstract, or the PMC full text of each paper |
| The five left unset | PALLAS (`pallas-idfs-hr-itt-2022`) prints "CI, 0.81 to 1.14" with no level. HD21 (`chl-hd21-pfs`) and ImadGIST (`gist-imadgist-dfs`) print a bare interval and their full texts are not open. TRACC (`p128-tracc-landmark-hr`) and ICON6's time to next treatment (`p77-i-tfst-hr`) print a bare interval in the full text, and the methods name no level | PMID 34874182, 38971175, 39241959, 38864835, 33610123 |
| S1801's hazard ratio | Not found. The report's text gives a log-rank P of 0.004 and two-year rates of 72% and 49%. The only hazard ratio in the text is the design assumption of 0.64. Figure 1 could not be read: it is an image and the archive refused the download. `mel-s1801-efs-hr` stays a `landmark-difference` candidate | PMID 36856617, PMC10410527 |
| S1801's clock | Stated: "Event-free survival was measured from the date of randomization". Events before adjuvant therapy were assigned to day 84. `s1801-efs-2y-2023` and `s1801-efs-logrank-2023` now say `randomization` | Same |
| KEYNOTE-054, BRAF-mutant recurrence-free survival | Found in the three-year report, which the corpus does not hold: "HR, 0.51 [99% CI, 0.36 to 0.73] v 0.66 [99% CI, 0.46 to 0.95] for V600E/K v wild type". The interval is at 99%, not 95%. Ingested in Wave 80 after this was written: the fork's main branch holds it from `ea6701128` as `32946353-braf-mutant-hr` and `32946353-braf-wild-type-hr`, clock from randomisation, `prespecified` unset because the full text does not say | PMID 32946353, J Clin Oncol 2020, PMC7676886 |
| KEYNOTE-426, IMDC intermediate or poor risk | Not found in text. The five-year report gives survival by risk group only in a figure (Fig. 2c). The three earlier reports are not open and their abstracts print no such ratio | PMID 40750932; 30779529, 33284113, 37500340 |
| `timeOrigin` on the candidate legs | None could be set. Eight legs say `not-stated`. CheckMate 9ER (2024), CLEAR (2024) and NATALEE (2025) do not define the clock in the report read; CheckMate 9ER says its methods "have been previously reported". RELATIVITY-047, CheckMate 214, monarchE, COMBI-AD and KEYNOTE-054 at seven years are not open and their abstracts do not say. The definitions are in each trial's first report | PMID 38642472, 38227898, 41320342; 42926136, 41786248, 41110697, 38899716, 39288737 |
| Was the subgroup a stratification factor | CheckMate 9ER: yes, by IMDC score, and the combined intermediate or poor group is a prespecified subgroup analysed with an unstratified Cox model. The record said "an additional subgroup analysis" and is corrected. CheckMate 214: yes, already recorded. CLEAR: no, already recorded. KEYNOTE-426: yes, by IMDC risk group and region. KEYNOTE-054: no, randomisation was stratified by stage and region, not BRAF status. NATALEE: the five-year report names no stratification factors, so nodal status is unknown | PMID 38642472, 41786248, 38227898, 40750932, 29658430, 41320342 |

One consequence for candidate 6 (dabrafenib plus trametinib against pembrolizumab). With the BRAF-mutant ratio
at its stated 99% level, the script's formula gives 1.02 (0.72 to 1.44), against 0.83 (0.64 to 1.06) from the
whole-trial ratio. Read as a 95% interval by mistake, the same figures give 0.67 to 1.54. Both contain 1, which
is not a finding of equivalence. The two legs also differ in follow-up, three years against the final COMBI-AD
analysis. The back-test report now carries this as its sixth comparison, computed from the ingested
record. It is a comparison in a script's report: no claim, input or page cites it.

**Tests at this base.** `src/lib/reasoning/lineage.test.ts` fails two assertions at the parent commit and with
this work alike: a paper record missing for PMID 42743832 and five figures in two Wave 77 claims. Both are
data, and the paper record is already on the fork's main branch.

### 8.1.2 Phase 1B as built, 17 December 2026

Approved after 1A and 1C reached the fork's main branch. One data commit with its tests. No `src/lib` code
changes, and the four central figures are unchanged (85.1, 66.5, 94.3, 87.3).

**Five hazard-shape assumptions.** Each sits on the composition's holder claim, carries from the ratio's own
claim, names the `hazardShape` obligation and fails to `unknown-direction`, so no figure follows if it is false.
Each is `unchallenged`, and no input's standing changed. An assumption of this kind is not evidence that the
hazards were proportional. It records that the composition relies on it and what the source says.

| Ratio | Assumption | Estimated at | Used at | What the source says |
| --- | --- | --- | --- | --- |
| `create-x-dfs-hr-tnbc` | `create-x-ratio-constant-over-follow-up` | not stated in the abstract | 36 months | Abstract only; it does not say (PMID 28564564) |
| `katherine-idfs-hr-itt-2025` | `katherine-ratio-constant-to-10y` | median 8.4 years | 10 years | Abstract only; it does not say (PMID 39813643) |
| `db05-idfs-hr-itt` | `db05-ratio-constant-to-3y` | median about 30 months | 3 years | Abstract only; it does not say (PMID 41370739) |
| `olympia-idfs-hr-neoadjuvant-2026` | `olympia-ratio-constant-to-7y` | median 6.1 years | 7 years | "The stratified Cox proportional hazards model was used to estimate HRs and CIs." No test of the assumption in the text (PMID 42636977, PMC13729705) |
| `monarche-idfs-hr-nac-2022` | `monarche-nac-ratio-constant-to-7y` | median 19 months | 7 years | Evaluated "using the Cox proportional hazard model and Kaplan-Meier method". No test of the assumption in the text (PMID 35653145, PMC9164117) |

The full texts of the three New England Journal reports are not open and were not read. The two open reports
were searched for any statement about proportionality, a Schoenfeld test, a piecewise or time-varying effect; the
sentences quoted are all they hold. Supplements were not read.

The last row is the weakest of the five. A ratio estimated at a median of 19 months is carried more than five
years past its follow-up. The claim it comes from already carries the open defeater
`hrpos-monarche-nac-exploratory-early-cut`, which is why that input stands as contested.

**Three derivation strings.** The two HER2 strings no longer call the ratio-only span a confidence interval of
the composed rate. They give the figure at each end of the ratio's own interval and say that the span leaves the
baseline's sampling error out. One figure was also wrong by rounding: the upper end for T-DM1 is 60.8%
(60.755), where the string said 60.7%. The CDK4/6 string gives the three scenarios as scenarios (80.0%, 81.1%,
87.3%) and says that no bound follows when the two effects do not multiply.

**Three ratchets** in `src/lib/reasoning/gates.test.ts`, each checked to fail on the data as it stood before:

- Ratios without a hazard-shape assumption: 5 before, held at 0. Every stored composition must also compose.
- Derivations that state a confidence interval for the composed rate: 2 before, held at 0. The same test checks
  that every percentage with a decimal in a derivation is one `composeEstimate` produced: the baseline, the
  central figure or a scenario.
- Cross-trial inputs with neither a checked composition nor a checked refusal: the fourteen of section 2.1 by id,
  held at 14 or fewer. Phase 2 lowers it.

**Left as found.** `packages/convex-mirror/src/explorer-sync.test.ts` fails one assertion with and without this
work: it expects the capecitabine holder claim to be absent from the live graph, and the holder has been live
since the four compositions were wired as planning inputs. The mirror itself handles both cases. The Explorer
will show one more assumption on each holder claim after its next data sync.

### 8.2 Phase 2: the indirect operator and typed refusals

**2A. Product pull request.** `bucher-indirect`, `landmark-difference`, `unanchored`, `expect`,
`ResultBinding.background`, the `composition-refused` standing, the lineage operator node and the proof
calculation leaf. New files `src/lib/reasoning/interval-math.ts`, `composition-bucher.ts`,
`composition-landmark.ts`, each with a test file; `composition-refusals.test.ts` with the real negative fixtures
of section 6; `composition-properties.test.ts` with the properties of section 7. `proof.test.ts` and
`CardEvidenceProvenance.test.ts` are re-pinned for the four composed inputs only. Envelopes from the wave
datasets are attached to their cohorts in `src/data/reasoning/index.ts` (data) so the envelope check has
something to read.

**2B. Data conversions, in this order.**

| Order | Input | Becomes | Needs first |
| --- | --- | --- | --- |
| 1 | The seven inputs of section 5, and `plan-adjuvant-phase-after-neoadjuvant-io` | Declared refusals | Nothing. Zero numerical risk, and it exercises the whole refusal path |
| 2 | `mel-relatlimab-vs-ipi-nivo` | `bucher-indirect` on overall and progression-free survival, anchor nivolumab | The cleanest pair: both whole-trial, an explicit nivolumab comparator on both, and `nivolumab-anchor-exchangeable` already typed. Caps expected: `descriptive-leg` (neither survival contrast was a powered test), `follow-up-mismatch` (10 years against 57.3 months), an anchor departure on dose (stated on the existing assumption) |
| 3 | `mel-dreamseq-os-hr` | `landmark-difference` at two years | Nothing |
| 4 | `hrpos-input-head-to-head-abemaciclib-vs-ribociclib` | `bucher-indirect` on node-positive disease only: `monarche-idfs-hr-itt-2026` against `p46-nat-nodes`. The whole-trial pairing is a declared refusal | `background` on both bindings; an `exposure-equivalence` assumption for the endocrine partner and the two-year against three-year schedule |
| 5 | `rcc-input-checkpoint-tki-versus-checkpoint-pair` | Two `bucher-indirect` compositions against `cm214-os-hr-ip-2026` | Caps expected on every one: `follow-up-mismatch`, `crossover-asymmetry` (`rcc-cm9er-later-treatment-narrows-difference`), `subgroup-leg` for CLEAR. The brain-metastasis envelope difference needs an assumption. If the back-test or the caps leave nothing a reader could use, this stays a declared refusal that CARE1 lifts |
| 6 | `mel-adjuvant-dt-vs-pd1` | `bucher-indirect` on recurrence-free survival, anchor placebo | KEYNOTE-054's BRAF-mutant subgroup ratio. Without it the whole-trial ratio mixes BRAF types and the composition refuses with `unbridged-effect-modifier` |
| 7 | `mel-s1801-efs-hr` | A cited claim once the printed ratio is read; `landmark-difference` at two years meanwhile | Extraction |

After Phase 2 the gate reads 0 of 14, with four to six numeric conversions and eight to ten checked refusals.
Which of rows 5 and 6 are numeric depends on the data and the back-test, and saying so now is the point.

### 8.3 Phase 3: only what the evidence supports

- **Nesting.** A validated indirect ratio as the modifier of a `proportional-hazards` composition, against a
  baseline that is the denominator treatment's own arm, depth one.
- **Anchored landmark contrast** for trials without proportional hazards: a comparison at one common time on the
  scale of the log cumulative hazard. It is not a standard method under that name, so it ships only if the
  back-test supports it, and otherwise is written up as refused.
- **`plan-adjuvant-phase-after-neoadjuvant-io`** (CheckMate 816 against KEYNOTE-671 and AEGEAN): revisited once
  bindings carry `background`. The drug, stage mix, staging edition and driver exclusions all differ, so the
  expected outcome is a refusal with better reasons.
- **Published restricted-mean contrasts** entered as claims wherever a non-proportional ratio is cited. The
  graph already cites 31 restricted-mean results, 20 with an interval on the difference.
- **Hand-off.** The what-if explorer (10x #1) reads `Evaluation`; the trial-readout engine (10x #3) reads
  `liftsWhen`.

## 9. How the three reviews compared

**All three found independently:** the empty-comparator trap; that `nadina-efs-hr-2024`'s 99.9% interval breaks
any formula that assumes 95%; that a non-proportional ratio must block both ratio operators; that NADINA
against S1801 is a refusal and the relatlimab pair is the cleanest first conversion; that engine changes are
product and conversions are data; and that the existing two-modifier composition overstates what it knows.

**Best of each.**

- *Astra 6.3:* the audit of the current engine (points 1, 2, 4 and part of 3 in section 3); the rule that
  operator obligations are distinct from population bridges; the standard-error reconstruction rules and what to
  refuse; non-collapsibility as the reason estimate classes must match; refusing causal bounds for combinations
  because independent action is neither a ceiling nor a floor; the calculation leaf in the proof; FLAURA2 against
  MARIPOSA and CheckMate 9DW as negative fixtures.
- *Neon High:* the input-by-input audit and the finding that 23 of 39 inputs are not composition problems;
  locating `p46-nat-nodes`, which makes the node-positive CDK4/6 comparison possible; that envelopes exist for
  most candidate trials but are not on the graph; the drift of the kidney trials' ratios with follow-up; that
  both melanoma survival legs are descriptive; `surrogate-to-survival` and `protocol-excluded-exposure`; the
  wording rules for a reader.
- *Fable 5.2:* that every live candidate's interval contains 1, so the product is a checked statement of
  indistinguishability and the design must stop a point estimate being read as a ranking; declared refusals that
  the engine re-derives, with staleness detection and `liftsWhen`; the triangle back-test and the CheckMate 067
  fixture that quantifies the shared-control error at 36%; measuring the confidence-level and hazards coverage;
  the single accessor; prototyping the mathematics in `scripts/` so the evidence exists before the product
  request; preferring published comparisons and using the computed one as a concordance check.

**Where they disagreed, and what was decided.**

| Question | Positions | Decision |
| --- | --- | --- |
| An anchor that is not identical | Astra: refuse any mismatch. Fable: let a typed assumption bridge it. Neon: refuse NADINA against S1801, allow the endocrine backbone with an assumption | Two tiers. The same agent at another dose, schedule or partner may be bridged by `exposure-equivalence` with a warrant. Different agents, or a choice against a fixed drug, are refused whatever is assumed |
| Subgroups as legs | Astra: whole-trial intention-to-treat only at first. Neon: the valuable comparisons need matched subgroups | Allowed when formed before randomisation. Capped (`subgroup-leg`) unless a stratification factor. Whole-trial legs that admit different people are refused instead (monarchE against NATALEE) |
| Different Cox specifications | Astra: the model must match, including stratification | Classes must match and are refused otherwise. Different stratification factors in two primary analyses are a note: requiring identity would refuse every pair that exists, and the standard method uses each trial's primary analysis |
| Piecewise hazards | Neon: use it for CheckMate 9DW's early ratio of 1.65. Astra: needs a joint covariance and baseline survival at each breakpoint, which no report gives | Refuse projection. A period-specific ratio is evidence with `effectTime`, shown as such. CheckMate 9DW's first-six-months ratio needs its `effectTime` structured, which is an extraction fix |
| Combinations and sequences | Neon: a bounded or ceiling-capped operator. Astra: no defensible bound | No operator. Named scenarios only, never called bounds |
| Unanchored comparisons | Brief asked: refuse, or allow direction only. All three: refuse | Refuse both number and direction. Aggregate arm summaries cannot show that every prognostic factor and effect modifier is accounted for. A published adjusted comparison can be cited as a claim with its limits |
| Non-proportional cross-trial comparison | Fable: a common-landmark contrast on the log cumulative hazard scale. Astra: differences need transport on the absolute scale | Not in Phase 2. Phase 3, only if the back-test supports it |
| A threshold for follow-up or baseline-risk gaps | Neon and Fable: flag wide gaps. Astra: any universal number is false precision | No universal threshold. A gap requires a named assumption; a cap follows only from a tolerance the composition states |

## 10. What a reader must be told, whenever this is shown

This proposal renders nothing. When the owner decides to show an indirect estimate, these are constraints on that
work, from `docs/HOUSE-STYLE.md` and `docs/TONE.md`:

- Say plainly that no trial compared the two treatments, and name both trials, the treatment they share, and how
  long each followed its patients.
- Never print the indirect figure alone. It appears with its interval and with what follows if the trials cannot
  be compared.
- When the interval contains 1, the sentence is that these trials do not show a difference between the two, and
  that this is not evidence that they are the same.
- A refusal does not end on the absence. It says what is known, which trial is running that would answer it, and
  what else bears on the choice: side effects, schedule, other conditions, the team's experience.
- The same care for harm as for benefit. An indirect efficacy figure beside a directly measured toxicity figure
  says which is which.

## 11. Decisions for the owner

1. **Approve Phase 1A** as a product change: hardening only, no new operator, no page change. It will change
   what `whatIfFails` reports for one input and make four refusals possible that are not possible today.
2. **Agree the measure.** Success is "every cross-trial input is either a checked composition or a checked
   refusal", not "fewer `judgment` inputs". By this measure most conversions are refusals.
3. **Agree that an indirect comparison never ranks.** No composed estimate feeds dominance in `compareOptions`,
   in any phase, unless separately proposed.
4. **Confirm the two-tier anchor rule** in section 9, which decides whether the endocrine-backbone and
   nivolumab-dose cases are computed or refused.

## 12. What this proposal does not claim

- That any indirect estimate above is right. Each rests on exchangeability nobody tested, and the interval does
  not include that doubt.
- That the trial facts not in the graph are verified. Where a review cited a fact from memory (the share of
  tamoxifen in monarchE, the share of lenvatinib in CheckMate 9DW, which first-line kidney trials stratified by
  IMDC risk) it is left out of the design and listed in 1C as something to read from the source.
- That the method references were resolved here. Bucher 1997, Tierney 2007, the Cochrane Handbook chapters on
  indirect comparison and NICE Decision Support Unit Technical Support Document 18 are named as the standard
  sources; their identifiers must be resolved through Crossref or Europe PMC before any of them is cited on a
  page.
- That the back-test will pass. If it does not, Phase 2 changes.
