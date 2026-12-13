# Preserving the analysis behind each result

Proposed pilot. No runtime changes. Start with the existing result and cohort schemas. A cohort identifies the people. An analysis describes how the researchers compared them. Multiple analyses may use the same people.

## What a reader should get

For a question about people who meet two conditions, show any directly reported joint estimate first. If the paper gives separate estimates only, label them separately and say that the joint estimate was not reported in the material reviewed. If a relevant supplement is unavailable, name that gap. Never manufacture an intersection from marginal estimates.

Separate three questions.

1. What happened to this group? Retrieve an observed rate with its denominator, follow-up and endpoint.
2. How did outcomes differ between the treatment groups within this subgroup? Retrieve a comparison with its design and uncertainty.
3. Did the treatment comparison differ across subgroups? Require a compatible test of interaction and review its precision, design, prespecification, multiplicity and selection risks. A significant result in one subgroup and a nonsignificant result in another cannot establish a difference. A nonsignificant interaction cannot establish equivalence.

## Minimal additions

Keep [PaperResult](../../src/lib/paper-result.ts), the paper's [sample flow and cohorts](../../src/lib/schema.ts) and [cohort containment and overlap](../../src/lib/reasoning/argument.ts). Introduce optional references on results and a registry per publication. Use stable IDs. Validate references across the assembled graph. Keep the source inventory in ingestion tooling so that unreviewed candidates stay outside the published evidence graph.

| Object | Proposed fields and relationships |
| --- | --- |
| Source region | Document hash and version, page, table or panel, row, column, header and footnote references, extraction method and review state. A result can cite separate regions for the estimate, denominator and definitions. Keep the verbatim source span. |
| Analysis | ID, cohort ID, study arms and orientation, endpoint, time origin, follow-up window, assessor, data cut and model. Reuse existing analysis set, adjustment and covariate types. Distinguish matching that selects patients from regression on the selected set. |
| Baseline measurement | Cohort, arm, variable, unit, assay, assessment time and how that time was established. Record eligible, measured and missing counts per arm. Keep baseline characteristics separate from outcome estimates. |
| Subgroup family | ID, analysis ID, modifier, level IDs, threshold definition, prespecification and relationship among levels. Distinguish exclusive categories from overlapping or nested thresholds. State which levels were unclassified. |
| Result | Add analysis ID, source region IDs and a list of directly observed level IDs. Keep existing estimates, group counts, events, intervals, within-group tests and conflicts. Multiple level IDs on one estimate require a cited joint analysis. |
| Interaction test | Keep the existing result kind. Reference the exact family, participating levels, contrast, model, effect scale and applicable result IDs. Distinguish continuous from categorical tests of the same variable. Keep null findings. |

Record the state of each expected item. Separate verified, pending review, inaccessible, conflicting, unreported after inspection and inapplicable. Record what was inspected before asserting absence. An unknown characteristic cannot establish applicability or exclusion.

## Worker workflow

1. **Inventory once.** Extend [fulltext-digest](../../scripts/reasoning/fulltext-digest.ts) to emit sections, table hierarchies, figure panels and supplement listings. Cache by document hash, region and parser version. Include cited publications missing from the graph in discovery.
2. **Reconstruct the denominators.** Read participant flow, baseline tables and methods first. Identify who entered each analysis, exclusions, overlap, measurement time and missingness by arm. Record a reason for every change of denominator.
3. **Extract complete families.** Read relevant rows with their headings and notes, including null tests and sensitivity analyses. Send only ambiguous regions to a second reader. A second read of an image must be independent. Preserve image-only values as leads until a dedicated figure review process is approved. Never treat OCR as a verified text span.
4. **Validate.** Check counts against denominators, percentages against rounding, child counts against parents and stage or assay timing against methods. Sum only mutually exclusive levels with compatible units. Check every source span. Preserve discrepancies for review. Never invent missing observations.
5. **Decide which claims are supported.** Keep verified observations searchable at paper level when no applicable treatment claim exists. Require a direct link for a claim of differential benefit. A shared root cohort and similar labels may suggest a candidate for review. They cannot establish analysis identity.

## Migration and acceptance

- First, run a parallel audit. [Current scoring](../../src/lib/reasoning/ingestion-yield.ts) gives full subgroup credit for one interaction test. Report verified eligible rows over enumerated eligible rows, denominator coverage, test coverage, inaccessible regions and unresolved conflicts separately. No printed tests means test recall is inapplicable. Record tokens, time and review minutes per additional verified row.
- Next, validate explicit links alongside [existing interaction lookup](../../src/lib/reasoning/argument.ts). Compare all changed links and resulting claim grades before switching behavior. Legacy results remain readable. When a migrated family lacks a test, never borrow a test through the older word match. Apply the same compatibility rule to observational comparisons and randomized studies.
- Use ten development reports and twenty unseen reports from distinct study families. Freeze eligibility and scoring before reviewing the holdout. Independently enumerate the holdout with two reviewers and adjudicate disagreements. Proposed thresholds are at least 90% eligible row recall, at least 99% exact row precision and zero invented intersections, swapped arms or false independent replications. Track unavailable material separately.
- Regression cases should include a matched subset with an interaction reported only before matching, clinical stage versus postoperative pathology, a nested biomarker cutoff, a directly reported intersection, and a sensitivity analysis changing only the denominator. Include an observational paper with no treatment comparison to test that a complete extraction can have zero treatment claims.
