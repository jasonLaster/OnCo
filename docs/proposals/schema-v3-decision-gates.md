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

The [strict schema](../../src/lib/reasoning/argument-schema.ts) checks authority against strength,
rejects repeated triggers and requires a spec for label, safety and consensus gates. A trial result
alone cannot establish those rules. Only a trial-eligibility gate may rely solely on claims or results.

[Graph construction and derivation](../../src/lib/reasoning/argument.ts) index all claims before
calling [decisionGateFor](../../src/lib/reasoning/decision-gate.ts). This permits forward references.
Missing claim, result or spec IDs fail admission. The default catalog resolves authored pilot specs,
inline cohort envelopes and cited Wave 15 and 16 envelopes. An explicit `protocolSpecs` map replaces
that catalog for a particular edition and carries through derivation.

A protocol criterion must exist and have a nonblank quotation whose `supports` names it or a field
within it. For example, `biomarkerGates[2].positivityRule` supports `biomarkerGates[2]` alone.
Adapted envelope fields such as `ecogMax` resolve through the legacy field map. The envelopes establish
trial eligibility but may omit trial design. Checking the design and the wording of the two branches
against the source remains a review task.

## Which comparisons can share a control

`ResultBinding.background` is optional and adds the same components to both arms. A plus B against B
can be recorded as intervention A, comparator `[]`, kind `active`, background B. A named control still
works as before. An empty comparator needs an explicit background and kind. A background of `[]`
means no shared therapy. Placebo and observation remain distinct, and `none` supplies no anchor.
An active control must name at least one component. The matcher compares all three complete regimens,
including intervention kinds and qualifiers, and refuses self-comparisons.

The graph uses `armsOf(binding)` for evidence gaps, overlap, contradictions, subgroup closure,
the reasoner and Ask drug indexes, composition and indirect matching.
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
on Modal. Each pair comprises two distinct experimental regimens against a common control with the same
cancer, endpoint and set of treatment phases across population branches. Phase order is immaterial.
An unspecified phase matches only another unspecified phase. A loop additionally needs a direct
contrast and must pass the back-test provenance checks.
The audit counts an unsupported join when a leg has neither a named comparator nor a declared background.
These counts measure missing evidence of control identity. The trials have not all been adjudicated.

### Modal results on edition 38

The table counts comparator matches before the separate quality-of-life outcome check. Both rules
use the same cited, randomised, single-cancer hazard ratios with intervals, excluding subgroup,
per-unit, time-specific and explicitly non-proportional estimates. The control rule determines which
legs can enter the join.

| Matching rule | Legs | Pairs | Pairs using undocumented empty controls | Closed loops | Loops using undocumented empty controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Comparator key alone | 2,204 | 2,019 | 954 | 45 | 30 |
| Complete arms and control kind | 1,697 | 820 | 0 | 15 | 0 |

With phase held fixed, complete-arm matching yields 1,199 fewer pairs. Of those, 954 used
undocumented empty controls. The remaining difference of 245 reflects stricter control identity
rules. Clinical validity for those pairs remains unchecked. The earlier executable rule that
excluded unnamed controls also found 15 loops when given the same phase filter.

The [refreshed report](indirect-backtest.md) separates control identity from outcome identity.
Nine matches linked a direct emotional-function contrast to other quality-of-life scales within
[one report](https://pubmed.ncbi.nlm.nih.gov/35653981/). Matching the recorded outcome text within
this broad category removes those nine. All six phase-compatible, outcome-matched triples remain
by result ID. Four are whole-population checks. Two [treated-population contrasts](https://pmc.ncbi.nlm.nih.gov/articles/PMC12980530/)
remain visible separately because the study required at least one dose in its efficacy analysis.
The third arm also opened partway through enrolment. The direct and indirect estimates differ.
The whole-population arithmetic check keeps its original tolerance. All six hand-specified
candidate calculations keep their tested values.

### Why no cross-trial estimate remains

The two former cross-trial rows fail the phase check in the [edition 38 bindings](../../convex-edition.lock.json).
The [regression test](../../scripts/reasoning/indirect-backtest.test.ts) excludes both from the
back-test. Neither contributes a hit or a miss.

| Direct result | Direct phase | Left leg and phase | Right leg and phase |
| --- | --- | --- | --- |
| `36162037-os-hr-all` | Adjuvant after primary surgery | `checkmate-067-os-hr-nivo-ipi-vs-ipi-10y`, metastatic first line | `checkmate-238-os-hr-9y`, adjuvant after primary surgery |
| `ftp02-s1400i-os-hr` | Metastatic later line | `39778121-os`, neoadjuvant | `p132-cm-os`, metastatic first line |
