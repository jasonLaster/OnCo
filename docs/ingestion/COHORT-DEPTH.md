# Preserving the analysis behind each result

The pilot runs alongside the current yield score. Explicit interaction links are opt-in during validation. A cohort identifies the people. An analysis describes how the researchers compared them. Multiple analyses may use the same people.

## What a reader should get

For a question about people who meet two conditions, show any directly reported joint estimate first. If the paper gives separate estimates only, label them separately and say that the joint estimate was not reported in the material reviewed. If a relevant supplement is unavailable, name that gap. Never manufacture an intersection from marginal estimates.

Separate three questions.

1. What happened to this group? Retrieve an observed rate with its denominator, follow-up and endpoint.
2. How did outcomes differ between the treatment groups within this subgroup? Retrieve a comparison with its design and uncertainty.
3. Did the treatment comparison differ across subgroups? Require a compatible test of interaction and review its precision, design, prespecification, multiplicity and selection risks. A significant result in one subgroup and a nonsignificant result in another cannot establish a difference. A nonsignificant interaction cannot establish equivalence.

## Minimal additions

Keep [PaperResult](../../src/lib/paper-result.ts), the paper's [sample flow and cohorts](../../src/lib/schema.ts) and [cohort containment and overlap](../../src/lib/reasoning/argument.ts). Introduce optional references on results and a registry per publication. Use stable IDs. Validate references across the assembled graph. Keep the source inventory in ingestion tooling so that unreviewed candidates stay outside the published evidence graph.

| Object | Fields and relationships |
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

### Review each analysis before binding

Keep arm counts, measurement timing and missingness with the analysis that reports them.
Read sibling levels, null tests, notes and sensitivity analyses before making claims. Record inaccessible regions and conflicts in the handoff.
Separate coefficients, effect sizes and interaction tests when the source prints them separately.
Verify each test against its own row and column. A matching number in a nearby denominator quote
does not verify the test. Keep a rounded `p = 0.000` in the quotation without assigning an exact zero
or inventing a threshold. Flag caption-only tests separately when the batch verifier cannot check them.

Check the Discussion for additional breakdowns of the paper's own results. In PMID 39950102 the
Results give changes by age, while the Discussion splits each age group by sex. Preserve the joint
groups and directions when printed. A difference in direction alone cannot establish an interaction.

For an omnibus test, name only the groups the paper says it tested. A test across all time periods
does not compare the first period with the rest. If the groups cannot be represented faithfully,
describe the test in the paper notes and flag it for backfill. Never borrow labels from a nearby test.

Keep intervals with their estimates. Do not bury estimates in descriptions of the statistical model.
Label counts by arm or subgroup. Leave the fitted sample size unknown unless the analysis supports it.
Check eligibility criteria against baseline tables and the people included in each analysis.
When those sources disagree, flag the conflict and keep pooled findings out of subgroup-specific claims.
Keep a shared bound linked to the variables it covers. Never duplicate it as separate measured p-values.

Record a log-rank test of survival curves as a separate comparison. Attaching it to a survival rate
at a single time point changes what the graph says was tested. Keep observed and net survival distinct.
Check the observation window for each outcome, including activities that continue beyond the primary endpoint.
Compare signed differences with arm order and rates. Check model coding against reported subgroup estimates.
If direction is unclear, preserve the printed sign, flag the conflict and withhold the directional claim.
Keep clinical stage distinct from postoperative staging. Never infer a joint subgroup by combining marginal
rows or use an interaction p-value as the test for one row.

## Migration and acceptance

- First, run a parallel audit. [Current scoring](../../src/lib/reasoning/ingestion-yield.ts) gives full subgroup credit for one interaction test. Report verified eligible rows over enumerated eligible rows, denominator coverage, test coverage, inaccessible regions and unresolved conflicts separately. No printed tests means test recall is inapplicable. Record tokens, time and review minutes per additional verified row.
- Next, validate explicit links alongside [existing interaction lookup](../../src/lib/reasoning/argument.ts). Compare all changed links and resulting claim grades before switching behavior. Legacy results remain readable. When a migrated family lacks a test, never borrow a test through the older word match. Apply the same compatibility rule to observational comparisons and randomized studies.
- Use ten development reports and twenty unseen reports from distinct study families. Freeze eligibility and scoring before reviewing the holdout. Independently enumerate the holdout with two reviewers and adjudicate disagreements. Proposed thresholds are at least 90% eligible row recall, at least 99% exact row precision and zero invented intersections, swapped arms or false independent replications. Track unavailable material separately.
- Regression cases should include a matched subset with an interaction reported only before matching, clinical stage versus postoperative pathology, a nested biomarker cutoff, a directly reported intersection, and a sensitivity analysis changing only the denominator. Include an observational paper with no treatment comparison to test that a complete extraction can have zero treatment claims.

## Running the pilot

The [publication registry](../../src/data/reasoning/cohort-pilot.ts) indexes references by existing result ID. The [validator](../../src/lib/reasoning/cohort-depth.ts) resolves them against the assembled graph. This keeps review candidates out of the serialized results. For a migrated estimate even an empty list of compatible tests is authoritative. Other results keep the existing lookup. The default graph remains unchanged until review of the holdout.

Use the source inventory locally. Cache entries depend on the XML bytes and parser version. A citation without a result file is a discovery lead and may already have a paper record. Check identity before creating anything.

```sh
npx tsx scripts/reasoning/fulltext-digest.ts --pmid 34914339 --pmcid PMC9096864 --inventory > /tmp/rx-inventory.json
npx tsx scripts/reasoning/fulltext-digest.ts --pmid 34914339 --pmcid PMC9096864 --region t1.r11
npx tsx scripts/reasoning/cohort-source.ts 34914339
npx tsx scripts/reasoning/cohort-source.ts figure article.pdf first.json second.json
```

For a figure each independent reader records a reader ID, document SHA-256, one-based page, panel, crop in pixels (x, y, width, height at the same rendering resolution) and ordered rows of string cells. See the [transcript schema](../../scripts/reasoning/region-inventory.ts). Agreement gives a lead. Disagreement returns no rows and exits nonzero. The comparison checks reader identifiers and exact cells. The coordinator must arrange independent reads. OCR and images never enter the strict text verifier.

Run the corpus commands on Modal.

```sh
npx tsx scripts/reasoning/ingestion-audit.ts --coverage --json
npx tsx scripts/reasoning/ingestion-audit.ts --coverage --paper 29590544 --analysis duration --levels capox,low-risk
npx tsx scripts/reasoning/ingestion-audit.ts --coverage --paper 40250161 --analysis dfs --levels stage-iii,her2-low
```

The first lookup has a reported joint estimate. The second returns separate estimates. Unknown level IDs remain explicit. A direct estimate says that the authors reported a comparison. It cannot establish that treatment effects differ across levels. A treatment interaction still needs assessment of design, model, precision, timing and multiplicity.

## Development review

Nine reports have scoped inventories. The tenth, Lee (41111043), lacks public full text in this pilot. It remains a source gap. No private PDF, transcription or patient information is part of the corpus. The development counts describe selected families and cannot measure full-paper recall.

- In [RxPONDER](https://pmc.ncbi.nlm.nih.gov/articles/PMC9096864/), Table 1 includes 34 withdrawals excluded from survival analyses. Four main interaction tests and one age interaction restricted to premenopausal participants now have distinct records. The estimate for participants aged 50 or older remains pending because it lacks an interval or a within-stratum test.
- The original lookup attached a FOXC1 interaction to two PAM50 estimates. The explicit links retain only the corresponding PAM50 test. Four 2018 IDEA estimates no longer inherit a regimen test from a separate publication. The age estimate in RxPONDER gains its own interaction.
- In the nine scopes, 37 of 38 enumerated rows have result links, including eight interaction tests. Eight of 30 estimate rows have explicit denominator references. Missing references are work to review, not proof that the source omitted a denominator. Ten directly affected claims were compared, with no grade changes.

## Held-out evaluation

[Eligibility and thresholds](cohort-pilot.json) were frozen before [study selection](cohort-holdout.json). Keep raw reader files and source material outside the repository. Run the [evaluator](../../scripts/reasoning/cohort-evaluation.ts) without submitting extraction output to the adjudicator until the reference rows are settled.

```sh
npx tsx scripts/reasoning/cohort-evaluation.ts reader-a.json reader-b.json > disagreements.json
npx tsx scripts/reasoning/cohort-evaluation.ts reader-a.json reader-b.json adjudication.json submission.json > score.json
```

Each reader file contains one object per PMID with inspected regions, gaps and rows. Resolve disagreements from the sources. Use consistent terms and source coordinates across files. The scorer uses exact field equality, so different spellings need review. Preserve conflicting values instead of averaging them. The adjudication file names the reviewer, the resolved rows and reason per PMID, and audited counts of invented intersections, reversed arms and false replications. The submission holds reports, baseline reports and measured costs. Use null for unmeasured costs. The scorer consumes each submitted row at most once. Missing reports or adjudications withhold aggregate metrics. No eligible tests gives null test recall. The scoring command exits nonzero until the holdout passes.

## Checking extraction completeness before scoring

Keep one candidate per independently printed statistic. A coefficient, its effect size and the associated interaction test can share an analysis and a source row. Give each its own measure, value and location. Keep an interval with the estimate it describes. Never convert an unlabelled interaction statistic into a p-value, infer the fitted sample size from enrollment, or expand a common p-value bound into individual exact values.

For a blinded extraction, run the first command on the candidate report array alone. A nonzero exit with flags identifies numbers embedded in model descriptions. Inspect each cell against the source. The diagnostic neither authors results nor changes the submission. The second command is for the coordinator after sealing both files.

```sh
npx tsx scripts/reasoning/cohort-evaluation.ts --preflight reports.json
npx tsx scripts/reasoning/cohort-evaluation.ts --bounds reference.json submission.json
```

The ceiling sums the smaller of the submitted and adjudicated counts for each report and row kind. It assumes every possible match succeeds. The frozen pilot has 2,018 eligible rows and 1,790 submitted rows, so at most 88.7% can match. Meeting the 90% gate requires at least 1,817 correct rows. The first pass fails regardless of the final precision finding. Keep this submission sealed. Use these reports for error analysis and reserve fresh study families to validate any revised pipeline.

## Direction and safety review

Check arm order against the column headings and reported rates. Check the reference category and model coding before interpreting a signed interaction. When these conflict, retain the printed value, interval and exact location. Record the contradiction and withhold the directional claim. A conflict in the source does not establish that the extractor reversed the arms.

Record `reviewedRows` and `unresolvedRows` in the adjudication's `safety` object alongside `intersections`, `reversals` and `falseReplications`. Count every submission row, including repeated rows and ambiguous directions. Keep an itemized list keyed by submission hash, PMID and row index. The scorer withholds aggregate metrics and acceptance until the reviewed count matches the submission and no rows remain unresolved. A completed review with confirmed safety errors still fails acceptance.

In the first pilot, all 1,790 submitted rows were reviewed. Six directions remain open across [MAGIC Table 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC5446958/) and [NUCAI Tables 2 and 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC4483179/). Keep these examples for regression testing.

## First reconciliation

Reviewers mapped 1,501 estimates and 39 interaction tests one to one, with all six unresolved directions excluded. The 1,540 reviewed matches cover 76.31% of reference rows and 86.03% of submitted rows. These are conservative diagnostics. Differences in descriptions, presentation of intervals and source coordinates require judgment. Keep the exact scorer unchanged.

Of the 68 uncredited interaction tests, 50 had the interaction p-value inside the model description, ten had ambiguous group denominators, and eight shared a single reported bound. The revised blinded preflight flags coefficients in test rows, unlabelled pairs of counts, and language suggesting a shared bound. It flagged the 61 uncredited test submissions and six matched tests on this development replay. Verify each flag against the source. Arm counts can be valid context. Keep a collective bound at its stated scope, even when it cannot earn individual test credit.

For the next extraction, distinguish analysis sample size from counts by level, retain the effective observation window of each measure, and link each printed statistic to its own source location. Use the exposed reports to debug these changes. Measure generalization on fresh study families.
