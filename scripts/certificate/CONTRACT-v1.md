# onco-cert-input-v1: the export contract

One JSON file per decision model. The exporter (TypeScript, reads the kernel) writes it. Checkers
(Lean, and an independent second checker) read ONLY this file. Arrays are sorted by id / result so
output is deterministic. All ids are strings. Model ids must match `[A-Za-z0-9][A-Za-z0-9._-]*` in full for safe filenames.

```json
{
  "format": "onco-cert-input-v1",
  "edition": { "seq": 47, "manifestSha256": "<64 hex>" },
  "model": "<decision model id>",
  "claims": [
    {
      "id": "<claim id>",
      "tier": "high | moderate | low | very-low | untested",
      "premises": ["<claim id>", "..."],
      "disputes": ["<result id>", "..."],
      "defeaters": [ { "id": "<defeater id>", "basisResult": "<result id> | null", "basisClaim": "<claim id> | null" } ],
      "refuters": [
        { "result": "<result id>", "relation": "opposes | excludes", "harder": false,
          "gaps": ["population", "..."], "kernelAnswered": true }
      ],
      "kernelStatus": "contradicted | answered | qualified | corroborated | unconfirmed | searched | unchallenged | null"
    }
  ],
  "supports": { "<claim id>": ["<result id>", "..."] },
  "options": [
    { "id": "<option id>", "argumentsFor": ["<claim id>", "..."],
      "branches": [ { "index": 0, "verdict": "supported | uncertain | contested | undetermined | ineligible" } ] }
  ]
}
```

## Field meanings

- `claims`: every claim an option of the model argues FOR, plus the transitive closure of their
  `premises`. Every argued-for claim and every premise must exist in the kernel graph.
  The exporter fails on a missing claim.
- `tier`: the kernel's grade (`gradeClaim`). Most certain first: high, moderate, low, very-low.
  `untested` means nothing was measured; it is NOT a fifth rank below very-low.
- `disputes`: results the claim cites on an evidence line with direction `disputes`.
- `defeaters`: every defeater the kernel counts as being on the claim (whatever its status).
  Exactly one of `basisResult` / `basisClaim` is non-null, or both are null (a quote basis).
- `supports`: for every non-null `basisClaim` `k` on any defeater, an explicit entry mapping `k`
  to the results that claim cites on an evidence line with direction `supports` (`[]` when none).
  Claims not used as a `basisClaim` may be omitted (extra entries are permitted).
- `refuters`: results against the claim, from the kernel's challenge. `harder` is true when the
  result is on a harder endpoint family than the claim's. `gaps` are gap kinds from: population,
  endpoint, comparison, clock, assay, same-study, design, analysis. Results that agree or are merely
  compatible are not listed.
- `kernelAnswered`, `kernelStatus`: what the kernel itself concluded. COMPARISON ONLY. A checker
  must recompute and then compare; it must never use these to decide anything else.
  `kernelStatus` is null for a claim with no assertion.
- `branches`: at least one entry, one per branch of the option's `appliesTo`, the verdict the kernel
  (`compareOptions`) gives the option for a patient who is exactly that branch.

## Shape and lexical rules (SHAPE)

Any violation of the rules below is rejected as `SHAPE` before or alongside R1–R6:

1. **No dangling claim references.** Every claim id in `option.argumentsFor` and every claim id in
   `claim.premises` MUST exist in `claims`. Checkers never silently skip unexported claims.
2. **Explicit `supports` keys for `basisClaim`.** Every non-null `defeater.basisClaim` `k` MUST
   appear as an explicit key in `supports` (with `[]` when `k` cites zero supporting results).
   Extra keys in `supports` for claims not referenced by any `basisClaim` are allowed.
3. **Strict JSON, uniqueness, and multi-claim defeater consistency.**
   - Duplicate keys in any JSON object, missing or unknown object fields, and non-standard JSON
     constants (`NaN`, `Infinity`, `-Infinity`) are rejected.
   - Duplicate ids or entries in `claims` (`id`), `options` (`id`), `claim.defeaters` (`id` per
     claim), `claim.refuters` (`result` per claim), `claim.premises`, `claim.disputes`,
     `refuter.gaps`, `supports[k]`, and `option.argumentsFor` are rejected.
   - If the same `defeater.id` appears on more than one claim, its `(basisResult, basisClaim)` pair
     MUST be identical across all occurrences.
4. **Edition metadata and ID lexical validity.**
   - `edition.seq` MUST be a strict JSON integer (not boolean or float) with `seq >= 0`.
   - `edition.manifestSha256` MUST match `^[0-9a-f]{64}$` (64 lowercase hexadecimal characters).
   - Every ID string (`model`, claim ids, result ids, defeater ids, option ids, and `supports` keys
     and values) MUST be non-empty with no leading or trailing whitespace (`len(s) > 0` and
     `s == s.strip()`).
5. **Contiguous `option.branches` indices.** Branch `index` values on each option MUST be strict
   JSON integers forming the exact 0-based contiguous sequence `0, 1, ..., len(branches) - 1` in
   order.
6. **Premise cycles allowed.** Cycles in `premises` are permitted by `SHAPE`; premise closure uses a
   visited set so cycles terminate cleanly.

## What a checker must compute (rules R1 to R6)

- **R1 tier of a refuter.** `indirect` if `harder`; else `direct` if `gaps` is empty; else `scoped`.
- **R2 answered.** A refuter with result r on claim c is answered iff r is in `c.disputes`, or some
  defeater d of c has `d.basisResult == r`, or some defeater d of c has `d.basisClaim == k` and r is
  in `supports[k]`.
- **R3 contradicted.** A claim is contradicted iff it has a refuter that is direct (R1) and not
  answered (R2).
- **R4 agreement with the kernel.** All three clauses run independently on every claim:
  1. for every refuter on the claim, R2 equals `kernelAnswered`;
  2. R3 equals (`kernelStatus == "contradicted"`);
  3. if `kernelStatus` is `null`, `refuters` must be empty (`[]`).
  Consequently, any refuter on a `kernelStatus: null` claim always triggers an R4 violation.
- **R5 veto.** For every option with verdict `supported` on ANY branch: no claim in the premise
  closure of its `argumentsFor` (each claim itself plus all transitive premises, computed with a
  visited set) is contradicted. Violation granularity: one violation per
  `(supported_option, contradicted_claim_in_closure)` pair (not multiplied by the number of
  `supported` branches or paths).
- **R6 weakest premise.** Evaluated on every direct `(c, p)` premise edge (`p` in `c.premises`),
  not transitive closure across an intermediate `untested` claim: whenever neither `c.tier` nor
  `p.tier` is `untested`, `c` is not more certain than `p`. (A premise graded `untested` places no
  constraint: owner decision, 21 December 2026.) A claim graded `untested` satisfies R6 trivially.
  On a `premises` cycle, every directed edge on the cycle is checked. Violation granularity: one
  violation per failing `(claim, premise)` edge.

A file is CERTIFIED iff `SHAPE`, R4, R5 and R6 all hold. A checker reports CERTIFIED or the list of
violations, each naming the rule and the ids.

## CLI directory targets

When a checker CLI accepts a directory target, passing a directory that contains zero `.json` input
files MUST exit non-zero (exit code 2) with an error on `stderr` rather than succeeding vacuously.
