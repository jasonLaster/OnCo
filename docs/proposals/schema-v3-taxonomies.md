# Schema v3 taxonomies

Wave 1B proposes one endpoint table and a more specific vocabulary for measured groups.
The [audit](../../scripts/audit-subgroup-contained-in.ts) also tests what a subgroup's parent
label refers to before a converter gives it a typed reference. The two existing schemas, stored
results, reviews and application readers are unchanged.

## Endpoint identity

The [canonical table](../../src/lib/canonical-endpoints.ts) has **137 rows**. The exports at the
audited revision contain 69 distinct [v2 codes](../../src/lib/paper-result-v2.ts) and 70 distinct
[argument slugs](../../src/lib/reasoning/argument-schema.ts). These counts supersede the planning
estimates of 68 and 69.

| Origin | Rows | Names supplied by this proposal |
| --- | ---: | --- |
| Both | 21 | Neither, e.g. `os` ↔ `overall-survival` and `orr` ↔ `objective-response` |
| v2 only | 48 | Slug, e.g. `ttp` ↔ `time-to-progression` |
| Argument only | 49 | Code, sometimes identical to the slug, e.g. `psa-response` |
| New in v3 | 19 | Both, e.g. `ae-death` ↔ `adverse-event-death` |

Use `slugForCode` and `codeForSlug` for typed inputs or `canonicalEndpoint` for either spelling,
including unknown strings. A proposed name may still be outside a legacy enum. Compile-time
checks cover both imports. [Tests](../../src/lib/canonical-endpoints.test.ts) check unique names,
round trips, origins, family parity, definitions, exclusions and references.

Each row retains the graph family where one exists. The eight families are death, event, response,
harm, function, care, detection and biomarker. The publication's definition, population, time origin,
assessment and exclusions govern whether results can be compared. A `broader` link supports
navigation only. A possible `isSurrogateFor` link flags an inference to review. It cannot establish
benefit on the later endpoint. See the [FDA endpoint guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/clinical-trial-endpoints-approval-cancer-drugs-and-biologics)
and [context of use for surrogate endpoints](https://www.fda.gov/drugs/development-resources/table-surrogate-endpoints-were-basis-drug-approval-or-licensure).

`directionOfBenefit` describes the endpoint quantity. Fewer events and longer time to an
event have opposite directions. The table therefore distinguishes PSA progression and symptomatic
skeletal event counts from their time-to-event counterparts. Neutral leaves direction to the
instrument or context, including unordered response categories. Check the event and reference
group separately when interpreting an effect estimate.

## Coverage of the v2 reviews

The audit parsed 2,898 files in [paper-result-reviews](../../src/data/paper-result-reviews) with
`PaperReviewSchema`. The unit is a label decision within one paper. Repeated labels in different
papers count separately. The after column models accepting every suggestion from the label rules.
It measures candidate coverage only. No reviewer decisions were overwritten or clinically validated.

| Decision | Before | After | Fewer | Relative reduction |
| --- | ---: | ---: | ---: | ---: |
| Endpoint `none` | 17,420 / 35,121 (49.60%) | 16,602 / 34,926 (47.53%) | 818 | 4.70% |
| Characteristic `other` | 4,624 / 9,933 (46.55%) | 1,772 / 9,933 (17.84%) | 2,852 | 61.68% |

### Endpoint candidates

Only `none` decisions were reconsidered. The 17,113 canonical and 588 unsure decisions stay in
place. Of the 818 candidates, **623** map to endpoints (543 new in v3 and 80 previously available
only to arguments). The other **195** would leave the endpoint denominator for `baselines` (106 age,
32 sex and 57 social or demographic). Confirm entry timing and the source table before moving
a value. A label like “Age-adjusted incidence” stays out of baselines.

| New endpoint | Candidates | New endpoint | Candidates |
| --- | ---: | --- | ---: |
| `pr` | 151 | `spleen-volume-response` | 14 |
| `sd` | 90 | `local-control` | 14 |
| `pd` | 63 | `non-relapse-mortality` | 10 |
| `time-to-response` | 48 | `composite-complete-remission` | 8 |
| `pd-discontinuation` | 38 | `transfusion-independence` | 6 |
| `ae-death` | 21 | `time-to-symptomatic-skeletal-event` | 5 |
| `organ-function` | 19 | `vgpr` | 4 |
| `mmr` | 15 | `psa-progression` | 4 |
| `time-to-psa-progression` | 15 | `symptomatic-skeletal-event` | 4 |
| `vgpr-or-better` | 14 |  |  |

The other 80 endpoint candidates map to `psa-response` (40), `second-primary` (18),
`false-negative-rate` (13), `stringent-complete-response` (6) and `complete-response-or-better` (3).

The remaining 16,602 decisions span 16,375 distinct labels. The largest named lexical themes
are incidence, prevalence or burden (3,168), care access, delays or cost (1,867) and screening or
vaccination uptake (1,181). These are first-match search hints for the next review. Another
8,616 decisions matched no theme.

### Group characteristics

`EXPANDED_GROUP_CHARACTERISTICS` retains all 12 v2 kinds including `other`. The 11 additions
account for 2,467 suggestions. Another 385 match an existing specific kind.

| New kind | Candidates | New kind | Candidates |
| --- | ---: | --- | ---: |
| demographics-social | 763 | cancer-type | 565 |
| calendar-period | 354 | geography-region | 276 |
| risk-score | 186 | organ-site | 107 |
| comorbidity | 99 | care-setting | 69 |
| imaging-feature | 26 | surgical-margin | 22 |
| line-of-therapy | 0 | | |

First match determines the projected count. The classifier retains all matches for review.
In 458 cases several kinds matched, which may indicate compound strata or ambiguity. Of the
1,772 remaining in `other`, 76 gave no useful characteristic and 1,696 were unclassified.

## What subgroup.containedIn refers to

The audit read 89,490 [results](../../src/data/paper-results.ts) in 3,108 papers. Of 23,818
subgroup rows, **13,123** in 645 papers supplied a parent. The audit assigns each occurrence
once in the order below, checking IDs against 9,594 [reasoning cohorts](../../src/data/reasoning/index.ts).

| First matching category | Rows | Share | Breakdown |
| --- | ---: | ---: | --- |
| `cohort-id` | 2,515 | 19.16% | 2,222 ancestors, 239 same cohort, 14 with no ancestry path, 40 with unregistered row cohort, 0 descendants, 0 missing row cohort |
| `parent-subgroup` | 89 | 0.68% | Same-paper definition different from the row's own |
| `population-label` | 4,976 | 37.92% | 3,715 paper populations, 519 bounded prefixes of the row population, 125 cohort descriptions, 617 generic population phrases |
| `unresolved` | 5,543 | 42.24% | 3,826 IDs used on rows but absent from the graph, 37 unknown IDs, 1,680 unmatched text values, 0 self-references |

Of the 89 parent subgroup matches, 77 also matched population labels. Review these before
creating a link. A description match can come from a different paper. Even a valid ID establishes
only that the cohort exists. Of 6,378 kebab-case entries, 3,863 have no graph ID. For example,
[PMID 26282128](../../src/data/paper-results-fulltext-pool298-2026-12.json) uses `p298-action`
on its own rows. Keep that label recoverable pending registration.

## Wave 2 integration

1. Generate schema enums and graph family lookups from the table behind compatibility adapters.
   Run both readers on the same inputs and require round trips for every old code and slug.
   Preserve original labels, definitions, evidence and reviewer decisions. Keep narrower endpoints
   separate when composing claims.
2. Join suggestions to Wave 1C by paper and original label. Verify the source, arm, timing and
   denominator before routing a baseline. Review ambiguous and compound group matches explicitly.
   Retain `none`, `other` and `unsure` when the evidence is insufficient.
3. Refine the Wave 1C parent resolver (`8908db856`). Its fallback to a population for free text
   covers 6,745 rows here. This audit separates 4,976 population candidates, 89 subgroup candidates
   and 1,680 unmatched strings. Preserve the raw parent and add a subgroup reference only after
   confirming the family and level. Pass the graph ID set explicitly. Check ancestry and flag
   unresolved or overlapping matches without inventing a group or independent cohort.
4. Repeat the audit and the Wave 1C lossless conversion checks on one pinned corpus. Compare
   reconstructed rows, source spans, quantities, parent references and eval results before
   changing readers. Review residuals by paper and measure precision on held-out labels.

## Reproduction

Corpus revision `43b3c7f8e43357b2384a2d6dbd02224711a66538` with the four TypeScript files in
this change. Modal trace `20261220-155304-schema-v3-canonical-endpoints-taxonomies-modal-ad1f`,
pre-commit tree fingerprint `6a247d90e12d83a3`. The JSON report includes detail counts and examples.
Only this proposal was updated after the run to record its receipt.

```sh
npx vitest run src/lib/canonical-endpoints.test.ts scripts/audit-subgroup-contained-in.test.ts
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run \
  --worktree "$PWD" --gates typecheck \
  --cmd 'audit=npx tsx scripts/audit-subgroup-contained-in.ts --out /repo/containedin-audit.json' \
  --cmd 'focused=npx eslint src/lib/canonical-endpoints*.ts scripts/audit-subgroup-contained-in*.ts' \
  --pull containedin-audit.json --label 'schema v3 taxonomy final census'
```
