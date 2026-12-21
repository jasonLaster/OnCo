# Decision gates and shared controls

## What a decision gate says

A claim can carry optional `decisionGates`. Each gate records the source authority, the force of the rule,
two distinct consequences and the facts that can reverse the branch. All conditions must be met for the
`met` branch. One known failure gives `unmet`. Otherwise a missing fact leaves the branch unresolved.
These fields describe the rule. No patient recommendation or eval score is computed here.

A trigger identifies a protocol criterion by spec ID and path, or gives disjoint sets of values for a
Situation dimension. Missing and unlisted answers are never treated as negative tests. A protocol
reference keeps the source cut, inclusivity, specimen, timing and exceptions together. The
[registry-backed pilot](../../src/data/reasoning/protocol-specs-pilot.ts) illustrates why. With PR below
the cut, ER at 10% fails the receptor criterion of [ASPRIA](https://clinicaltrials.gov/study/NCT04434040)
and meets that of [ASCENT-05](https://clinicaltrials.gov/study/NCT05633654). This resolves only this
criterion. Neither study's entry criteria establish a safety contraindication.

The [strict schema](../../src/lib/reasoning/decision-gate.ts) checks authority against strength, requires
evidence, rejects repeated triggers and requires protocol references in `specIds`. At admission,
`decisionGateFor({ claims, results, specs })` additionally checks that the caller's edition contains
the IDs and criteria and agrees on protocol authority. A structural parse alone cannot establish
that a source supports a branch's wording. That remains a source review.

## Which comparisons can share a control

`ResultBinding.background` is optional and adds the same components to both arms. A plus B against B
can be recorded as intervention A, comparator `[]`, kind `active`, background B. A named control still
works as before. An empty comparator needs an explicit background and kind. A background of `[]`
means no shared therapy. Placebo and observation remain distinct, and `none` supplies no anchor.
An active control must name at least one component. The matcher compares all three complete regimens,
including intervention kinds and qualifiers, and refuses self-comparisons.

The proportional-hazards composition counts shared baseline drugs as already given and removes shared
components when checking which treatments a modifier adds. No corpus bindings were rewritten. A match
alone does not establish exchangeability, independence, or clinical applicability.

## Reproducible audit

The [original scan](10x-composition-algebra.md#22-three-facts-about-the-data-that-shape-the-design)
reported 2,249 candidate pairs and 152 loops among 2,238 results. It did not adjudicate 2,249 false
loops. The original executable scan is unavailable. The [back-test](../../scripts/reasoning/indirect-backtest.ts)
already skipped unnamed controls. To measure the risk separately, the audit replays a comparator-key
join that permits empty controls, then compares full arms on the same pinned edition (38).

Run `npm run -s convex:materialize && npx tsx scripts/reasoning/indirect-backtest.ts --anchor-audit`
on Modal. Each pair comprises two distinct experimental regimens against a common control in one cancer
and endpoint. A loop additionally needs a direct contrast and must pass the back-test provenance checks.
The audit counts an unsupported join when a leg has neither a named comparator nor a declared background.
These counts measure missing evidence of control identity. The trials have not all been adjudicated.

### Modal results on edition 38

The table counts comparator matches before the separate quality-of-life outcome check. Both rules
use the same cited, randomised, single-cancer hazard ratios with intervals, excluding subgroup,
per-unit, time-specific and explicitly non-proportional estimates. The control rule determines which
legs can enter the join.

| Matching rule | Legs | Pairs | Pairs using undocumented empty controls | Closed loops | Loops using undocumented empty controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Comparator key alone | 2,204 | 3,172 | 1,928 | 47 | 30 |
| Complete arms and control kind | 1,697 | 929 | 0 | 17 | 0 |

Complete-arm matching yields 2,243 fewer pairs. Of those, 1,928 used undocumented empty
controls. The remaining difference of 315 reflects stricter control identity rules. Clinical validity
for those pairs remains unchecked. The executable pre-change back-test already excluded
empty controls and found 17 loops, zero through an undocumented empty control. That specific
failure count therefore stays at zero in the executable back-test.

The [refreshed report](indirect-backtest.md) separates control identity from outcome identity.
Nine matches linked a direct emotional-function contrast to other quality-of-life scales within
[one report](https://pubmed.ncbi.nlm.nih.gov/35653981/). Matching the recorded outcome text within
this broad category removes those nine. Two [treated-population contrasts](https://pmc.ncbi.nlm.nih.gov/articles/PMC12980530/)
remain visible separately because the study required at least one dose in its efficacy analysis.
The third arm also opened partway through enrolment. The direct and indirect estimates differ.
The whole-population arithmetic check keeps its original tolerance. Of the 17 previous triangles,
all eight with matching outcomes remain by result ID
(four whole-population checks, two restricted analyses and two cross-trial matches). The cross-trial
matches remain unconfirmed. All six hand-specified candidate calculations keep their tested values.
