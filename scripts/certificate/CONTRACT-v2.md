# Decision argument certificate v2

The format is `onco-cert-input-v2`. It extends [v1](CONTRACT-v1.md) with a required
`derivation` object. Claims now include arguments against each option and their transitive
premises as well as the original supporting closure. R1–R6 still apply. R5 follows only
supporting arguments. Historical v1 files remain independently checkable, but cannot be
included in an edition summary.

## Grade and search checks

`grades` maps each exported claim id to exactly one object.

- **R7** starts at `start` and subtracts all nonnegative integer `steps` of the selected ledger,
  stopping at very low. An untested start requires an untested result and zero total steps.
  This checks arithmetic, leaving evidence selection and the assigned penalties to the kernel.
- **R8** requires the same tier in `withoutSearch`. The exporter regrades in a separate graph
  without claim searches or challenge blocks, keeping evidence, premises and defeaters.
  This checks the joint removal of recorded searches on this edition. It makes no universal
  assertion about hypothetical searches or every subset of searches.
- `effect` records whether the claim is an effect claim (must agree with `kind == "effect"`).
- `kind` records the raw claim kind (`effect`, `prognosis`, `rate`, `safety`, `absence`,
  `practice`, or `translation`).
- `safetyProfile` is either `null` or `{ trust, lostCount }`, carrying the raw trust tier
  (`checked`, `quoted`, `inferred`, or `rejected`) and the number of `lost` fields on a
  claim's tolerability profile. Both checkers independently determine whether a claim is a
  checked safety claim (`kind == "safety"`, `safetyProfile != null`, `trust == "checked"`,
  and `lostCount == 0`).

## Option checks

`cases` maps each option id to its full `against` claim ids (including safety claims) and a
`branches` array aligned by index with the original verdicts. Each branch supplies eligibility,
the open defeater count (`open`), dominance edges and head-to-head comparisons for that
situation, plus optional branch-scoped `argumentsFor` and `against` subsets when conditional
arguments (`requireClaimMatch: true`) filter the option's arguments for that branch.

- **R9** checks both directions of supported (plus the survival guard). Eligibility must be
  applies, the strongest argument for and strongest effect argument for must each be at least
  moderate, the strongest opposing benefit argument must be strictly weaker, the open count
  must be zero, the supporting closure must contain no contradicted claim, and
  `survivalGuardTriggered` must be false. Checked safety claims
  (`kind == "safety"` with `safetyProfile.trust == "checked"` and `lostCount == 0`) are
  evaluated on the orthogonal tolerability axis and do not count against benefit in R9;
  `quoted`, `inferred`, `rejected`, unprofiled, and non-safety claims in `against` still count
  against benefit. Untested and missing arguments rank below very low. Whenever eligibility is
  `applies` and `survivalGuardTriggered` is true, the branch verdict must be `not-supported`.
  Other verdicts are checked only for absence of support.
- **R10** checks every `dominance` edge [winner, loser] against an unordered pair in
  `comparisons` [a, b, claim ids] in that situation. At least one witness must be an effect
  claim. Each listed claim must be cited by one of the two options. The kernel identifies
  head-to-head comparisons and matches interventions and populations. The certificate checks
  the witness requirement on dominance edges, not a presentation sort order.

## Supersession

**R11** requires exactly one edition-wide `cuts` table, carried by the first model.
Other files set it to null. Each row contains a unique result id and its predecessor id
or null. The exporter visits all clinical supersedes links in the results graph, including
results outside these models. Every predecessor must be present at a strictly earlier
position. Lean proves that every nonempty path through those edges increases the index,
excluding cycles. This does not assess whether the two results measure the same estimate.

Both checkers share v2 shape validation and implement the rules separately. The compiler
aligns claims, options and branches with their typed inputs. Receipts must include
`OncoCert.Data.derived` as well as `OncoCert.edition_certified`. Both axiom lists are checked.
See [fixture-v2.json](lean/fixture-v2.json) for a complete synthetic example.
