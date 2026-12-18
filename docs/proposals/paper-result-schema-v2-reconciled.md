# Paper result schema v2, reconciled with today's schema

The owner decided on 18 December 2026 to adopt the paper result schema v2 and reconcile it with the schema that grew
on `main` after it was written. This file is that reconciliation. It answers the open questions at the end of the
v2 proposal (branch `t3/paper-result-schema-v2`, commits `d90a21dff` to `fb0bba081`, 11 December, carried in
[judegomila/OnCo#568](https://github.com/judegomila/OnCo/pull/568) and never merged into this fork) and keeps its
four principles:

- A printed value is never converted to another scale.
- Every printed number has one shape, `Quantity`.
- Groups, endpoints, populations and biomarkers are named once per paper and referred to by key.
- Where a number was read is a typed anchor: prose, table or figure.

The backfill that follows from it will be `docs/proposals/paper-result-schema-v2-backfill.md`.

## Interval scale

Settled first, because the audit of confidence bounds stored on a different scale from the printed value needs it.

**The printed scale of an interval lives on the interval, as `scale`.** It is set only when the bounds are printed
on a different scale from the estimate beside them. Absent, the bounds are on the estimate's scale. Bounds are kept
exactly as printed and never converted.

| Printed | Stored in version 1 | Read in version 2 |
| --- | --- | --- |
| 45.9% (95% CI 0.38 to 0.54) | `percent: 45.9`, `confidenceInterval: { lower: 0.38, upper: 0.54, scale: "proportion" }` | `{ scale: "percent", value: 45.9, intervals: [{ type: "confidence", lower: 0.38, upper: 0.54, scale: "proportion" }] }` |
| 0.459 (95% CI 38% to 54%) | `proportion: 0.459`, `confidenceInterval: { lower: 38, upper: 54, scale: "percent" }` | `{ scale: "proportion", value: 0.459, intervals: [{ type: "confidence", lower: 38, upper: 54, scale: "percent" }] }` |
| 45.9% (95% CI 38% to 54%) | `percent: 45.9`, `confidenceInterval: { lower: 38, upper: 54 }` | no `scale` on the interval |

The rules, in `src/lib/paper-result.ts` (version 1, the stored form). Version 2's `Interval.scale` in `src/lib/paper-result-v2.ts` takes the same values and the migration copies it unchanged:

- `scale` is `"percent"` or `"proportion"`. These are the only mixed pairs found in the corpus. If another appears
  (a median in months with an interval in weeks), the enum grows; the value is still not converted.
- It may sit on any interval beside a share: observed proportions, reported percentages, model-estimated
  proportions (credible intervals), landmark rates, diagnostic accuracy measures and model discrimination.
- It must differ from the estimate's scale. The estimate is a proportion when its object holds `proportion`, `auroc`
  or `auprc`, and a percentage otherwise. Marking a percent interval `"percent"` beside a percent is refused.
- `scale: "proportion"` bounds lie between 0 and 1.
- A marked interval gets no allowance in the number check. Today `reviewResultNumbers` accepts a bound of a reported
  percentage or landmark rate when the text prints that bound divided by 100. That allowance is how a converted
  bound passes, so it is the audit's list of candidates. A bound on a marked interval must be printed as stored.
- `confidenceIntervalProportion` on a diagnostic accuracy measure is the older spelling of
  `confidenceInterval` with `scale: "proportion"`. It stays valid, and both migrate to the same version 2 interval.
  New readings use `scale`.
- Ask prints a marked interval as "95% CI on the proportion scale 0.38 to 0.54", as it already did for
  `confidenceIntervalProportion`.

So the audit's correction for a converted bound is: restore the printed digits from the source, and set `scale` on
that interval. Do not convert the estimate. Once the audit has worked through the candidates, the allowance for
interval bounds can be removed so a new conversion fails the gate.

Convex validates result bodies with `PaperResultSchema` (`packages/convex-mirror/convex/kinds.js`). Deploy the
Convex functions with this schema before staging an edition that carries `scale`, or staging refuses those rows.
