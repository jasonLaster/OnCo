# Paper result schema, version 2

**This is a proposal.** It adds a new schema beside the current one and a script that converts the data. Nothing
reads the new schema yet, no page changes, and version 1 (`src/lib/paper-result.ts`) is untouched. Changes under
`src/lib` decide what pages can show, so adopting this needs the owner's approval (`docs/PRODUCT-APPROVAL.md`).

- Schema: `src/lib/paper-result-v2.ts`
- Migration: `scripts/migrate-paper-results-v2.ts`
- Tests: `scripts/migrate-paper-results-v2.test.ts`

## Why

Version 1 holds 8,472 results from 312 papers in 33 kinds, across the five files `src/data/paper-results.ts` joins.
It grew one case at a time, and an audit found the same idea written several ways: a value as a percent or a
proportion in two fields, four enums for "less than", six names for a group's size, three places for adjustment,
three shapes of follow-up, and endpoint and group names typed again in every result. Eleven kinds are used by four
papers or fewer and hold 3.1% of results. Results have no id, so nothing can cite one.

## What changes

1. **One `Quantity` for every printed number.** It holds the value as printed, its scale (percent, proportion,
   months, ratio, probability, a measured unit), a bound (`less-than`, `at-least`, `approximately`), its intervals
   (confidence, credible, IQR, range, SD, SEM, each with a level where printed; a one-sided bound says which side),
   and the words printed in place of a value: "not reached", "not estimable". A value is never converted to another
   scale. A p-value is a quantity too, so "P < 0.001" uses the same bound as everything else.
2. **Names once per paper.** Each paper has four keyed registries: `groups`, `endpoints`, `cohorts` and
   `biomarkers`. Results refer to them by key. What the registries know for certain is set out below.
3. **Six kinds.** `estimate` (per group), `contrast` (between groups, or per unit of a predictor), `test` (a test
   with no size of effect), `agreement` (correlation, diagnostic accuracy, discrimination, calibration), `table`
   (adverse events, categories, dose levels, a time course, a feature list) and `claim` (a stated difference with no
   numbers). A `statistic` says which measure: `hazard-ratio`, `median-time`, `auroc`, `adverse-events`.
4. **A typed anchor.** Where a result was read is `prose`, `table` (with the table's name, and room for row and
   column) or `figure`, instead of free text with an optional location.
5. **Stable ids.** An id is the statistic and a hash of what the result is about: kind, endpoint, groups, population,
   subgroup, measure and where it was read, without its numbers or its quote. Reordering results, or correcting a
   misread number, keeps the id.

Group size is `n` everywhere (the denominator) and `count` for the units with the outcome. Adjustment is one block:
whether a model adjusted the estimate, whether groups were matched or weighted (a separate question), the
covariates, and the model. Follow-up is one shape, a statistic with a time quantity.

## What the registries know, and what they leave as questions

A registry entry holds only what can be read off the results and the corpus without judgement. Anything else goes
in the paper's `review` list as a question for someone with the paper open. Nothing in the list changes a result.

**Endpoints.** Each endpoint gets a canonical id when its label begins with the outcome's name, after an optional
landmark or modifier: `os`, `pfs`, `rpfs`, `pcr`, `orr`, `adverse-events`, `all-cause-mortality` and 34 others,
listed in `CANONICAL_ENDPOINTS`. The words that qualify the outcome are kept apart: `modifiers` (confirmed,
investigator-assessed, centrally assessed, treatment-related, serious and so on), `grade` for adverse events, and
`scope` for the rest of the label ("by PD-L1 status", "adjusted for crossover"). So "Overall survival by stage" is
`os` with that scope, and two papers' overall survival can be found together.

A near miss gets no id rather than a near one. "Local progression-free survival", "Composite progression-free
survival", "Progression or death", "Grade 3 or 4 neutropenia" and "Non-pCR" get none. A label naming two outcomes
("Progression-free survival and overall survival") gets none and is flagged. An id says which outcome a label names,
never that two papers defined it the same way; the definition stays on the endpoint.

Of 8,123 results that name an endpoint, 3,820 (47%) now have a canonical id. The first draft gave one to 361 of
1,080 endpoint entries; this one gives one to 1,132 of 3,888. By the type version 1 records: 1,282 of 2,264 clinical results, 251 of 470 surrogate, 74 of 395 safety, and
2,150 of 3,911 that record no type. Patient-reported and biomarker endpoints get almost none (one of 1,083); the list
has no ids for questionnaires or assays yet. 73 endpoints are linked to the paper's own `endpoints` list, by exact name or by
being the paper's only endpoint with that id.

**Groups.** A group is linked to a designed arm only when its label is the arm's name, ignoring case, dashes and
spacing. Arms come from the paper's `studyDesign.arms` or a linked trial's `arms`. A linked group carries the arm and
the drug ids its regimen links; its designed size stays on the arm and is not copied. A group formed by a measured
characteristic is linked to a biomarker only when its label begins with that biomarker's name ("PD-L1 positive", not
"No ctDNA detected").

Of 473 groups formed by assignment, 151 are linked to arms and 81 of those carry drug ids. Of 1,038 groups formed by
a measured characteristic, 27 are linked to a biomarker. The rest are questions:

| Issue | Papers' entries | What it asks |
| --- | ---: | --- |
| arm-not-matched | 104 | An assigned group whose label is no arm's name. The closest arms are listed when they share half their words. |
| possibly-same-group | 9 | Two labels that may be one arm: "Every-3-week paclitaxel plus carboplatin" and "Paclitaxel every 3 weeks plus carboplatin". |
| arms-not-recorded | 74 | The paper compares assigned groups, but neither it nor a linked trial records its arms. |
| trial-arms-unmatched | 17 | A linked trial whose arms no label names. Mostly different wording; see the findings below. |
| characteristic-not-linked | 1,011 | A measured stratum (a biomarker, a stage, an age) with no biomarker at the start of its label. |
| endpoint-label-mixed | 1 | An endpoint label that names two outcomes. |

## Kind mapping

| Version 1 kind | Results | Version 2 kind | Statistic |
| --- | ---: | --- | --- |
| relative-effect | 2,294 | contrast | hazard-ratio, odds-ratio, risk-ratio, rate-ratio |
| observed-proportion | 1,339 | estimate | proportion |
| continuous-summary | 902 | estimate (contrast when only a difference is given) | summary (difference) |
| reported-percentage | 797 | estimate | percentage |
| landmark-rate | 656 | estimate | landmark-rate |
| median-time-to-event | 628 | estimate | median-time |
| comparison-test | 270 | test | comparison |
| diagnostic-accuracy | 200 | agreement | diagnostic-accuracy |
| interaction-test | 184 | test | interaction |
| incidence-rate | 176 | estimate | incidence-rate |
| model-discrimination | 176 | agreement | auroc, c-index, auprc |
| categorical-distribution | 166 | table | categorical |
| adverse-event-table | 149 | table | adverse-events |
| correlation | 108 | agreement | correlation |
| event-count | 95 | estimate | event-count |
| restricted-mean-time | 56 | estimate | restricted-mean-time |
| score-difference | 44 | contrast | score-difference |
| number-needed | 37 | contrast | number-needed |
| stated-comparison | 33 | claim | stated-comparison |
| pharmacokinetics | 29 | estimate, or table for a time course | half-life, cmax, absorbed-dose and so on; time-course |
| model-estimated-proportion | 25 | estimate | model-proportion |
| qualitative-assay | 21 | table | qualitative |
| dose-response | 19 | estimate | ic50, ec50, gi50, cc50, kd |
| relative-change | 17 | contrast | fold-change, percent-change |
| effect-modification-claim | 13 | claim | effect-modification |
| pathway-enrichment | 10 | table | pathway-enrichment |
| analytical-detection | 9 | estimate | lod95, limit-of-detection and so on |
| standardised-ratio | 4 | contrast | standardised-mortality-ratio, standardised-incidence-ratio |
| differential-expression | 4 | table | differential-expression |
| feature-importance | 4 | table | feature-importance |
| model-calibration | 4 | agreement | calibration |
| dose-escalation | 2 | table | dose-levels |
| duration-bound | 1 | estimate | duration-bound |

After migration: 4,672 estimates, 2,453 contrasts, 488 agreements, 454 tests, 359 tables and 46 claims. Anchors are
3,977 prose, 3,575 table and 920 figure.

## Three results, before and after

Registry entries are shown beside each result. Keys are made from the label.

**A hazard ratio** (PubMed 24954781). Follow-up, multiplicity and the context quote are left out of both versions
here; they move across unchanged, except that follow-up becomes `{ statistic, time: Quantity, method }`.

```json
{ "kind": "relative-effect", "measure": "hazard-ratio", "endpoint": "Overall survival",
  "population": "Treatment-naive locally advanced or metastatic pancreatic cancer, intention to treat",
  "groupBasis": "assigned-treatment", "analysis": "primary", "analysisSet": "intention-to-treat",
  "group": "Chemotherapy plus sequential GV1001", "referenceGroup": "Gemcitabine and capecitabine alone",
  "adjustment": "adjusted", "estimate": 1.19,
  "confidenceInterval": { "levelPercent": 98.25, "lower": 0.97, "upper": 1.48 },
  "hypothesisTest": { "pValue": 0.05, "relation": "equal", "sidedness": "two-sided" },
  "source": { "section": "full-text", "text": "Median overall survival was not significantly different ... hazard ratio [HR] 1·19, 98·25% CI 0·97–1·48, p=0·05)" } }
```

```json
{ "id": "hazard-ratio-28072ae2", "kind": "contrast", "statistic": "hazard-ratio",
  "endpoint": "overall-survival", "cohort": "treatment-naive-locally-advanced-d5186",
  "basis": "assigned-treatment", "analysis": "primary", "analysisSet": "intention-to-treat",
  "group": "chemotherapy-plus-sequential-gv1001", "reference": "gemcitabine-and-capecitabine-alone",
  "adjustment": { "status": "adjusted" },
  "estimate": { "scale": "ratio", "value": 1.19,
    "intervals": [{ "type": "confidence", "level": 98.25, "lower": 0.97, "upper": 1.48 }] },
  "test": { "p": { "scale": "probability", "value": 0.05, "relation": "equal" }, "sidedness": "two-sided" },
  "source": { "type": "prose", "section": "full-text", "text": "Median overall survival was not significantly different ... p=0·05)" } }

"groups": { "chemotherapy-plus-sequential-gv1001": { "label": "Chemotherapy plus sequential GV1001", "basis": "assigned-treatment" }, ... }
"endpoints": { "overall-survival": { "label": "Overall survival", "canonical": "os" } }
```

The paper's record names the arms "Chemotherapy alone", "Sequential chemoimmunotherapy" and "Concurrent
chemoimmunotherapy", and some of its results use those names while others use "Chemotherapy plus sequential
GV1001". Only the exact names are linked; the others are flagged `arm-not-matched`.

**A median that was not reached** (PubMed 39282897).

```json
{ "kind": "median-time-to-event", "endpoint": "Melanoma-specific survival",
  "population": "Patients with previously untreated advanced melanoma", "groupBasis": "assigned-treatment",
  "unit": "months",
  "groups": [{ "group": "Nivolumab plus ipilimumab", "median": "not-reached" },
             { "group": "Nivolumab", "median": 49.4 }, { "group": "Ipilimumab", "median": 21.9 }],
  "source": { "section": "abstract", "text": "Median melanoma-specific survival was more than 120 months with nivolumab plus ipilimumab (not reached, ...), 49.4 months with nivolumab, and 21.9 months with ipilimumab" } }
```

```json
{ "id": "median-time-8cf1e615", "kind": "estimate", "statistic": "median-time",
  "endpoint": "melanoma-specific-survival", "cohort": "patients-with-previously-untreated", "basis": "assigned-treatment",
  "estimates": [
    { "group": "nivolumab-plus-ipilimumab", "value": { "scale": "months", "printed": "not-reached" } },
    { "group": "nivolumab", "value": { "scale": "months", "value": 49.4 } },
    { "group": "ipilimumab", "value": { "scale": "months", "value": 21.9 } } ],
  "source": { "type": "prose", "section": "abstract", "text": "Median melanoma-specific survival was more than 120 months ..." } }
```

**Diagnostic accuracy read from a table** (PubMed 34638323).

```json
{ "kind": "diagnostic-accuracy", "test": "27-gene IO signature",
  "referenceStandard": "Pathological complete response at surgery",
  "population": "Patients with triple-negative breast cancer treated with neoadjuvant durvalumab and chemotherapy",
  "threshold": "Score of 0.09 or higher", "validation": "apparent",
  "measures": [{ "measure": "sensitivity", "percent": 65.2 }, { "measure": "specificity", "percent": 68.8 }],
  "source": { "section": "full-text", "location": "Table 3",
    "text": "27-gene IO signature | 0.09 | 4.13 (1.36–13.5) | 0.012 | 65.2 | 68.8 | 0.60 | 0.73 | 2.09 | 0.51" } }
```

```json
{ "id": "diagnostic-accuracy-3d832415", "kind": "agreement", "statistic": "diagnostic-accuracy",
  "endpoint": "pathological-complete-response-at", "cohort": "patients-with-triple-negative-breast",
  "validation": "apparent", "indexTest": "27-gene IO signature", "threshold": "Score of 0.09 or higher",
  "measures": [
    { "measure": "sensitivity", "value": { "scale": "percent", "value": 65.2 } },
    { "measure": "specificity", "value": { "scale": "percent", "value": 68.8 } } ],
  "source": { "type": "table", "section": "full-text", "table": "Table 3", "text": "27-gene IO signature | 0.09 | ..." } }

"endpoints": { "pathological-complete-response-at": { "label": "Pathological complete response at surgery", "canonical": "pcr", "scope": "at surgery" } }
```

The reference standard becomes the endpoint, which is what it is: the outcome the test predicts.

## How the migration proves nothing was lost

Run `npx tsx scripts/migrate-paper-results-v2.ts`. It reads every results file `src/data/paper-results.ts` joins
(or one file with `--in`), so it can be run again whenever the data changes; `--out` writes the converted documents.
All 8,472 results convert and validate, and the test checks five things for every result:

- **Every value is carried.** Each string, number and true or false in the version 1 result, counted with its
  repeats, appears in the version 2 result once registry keys are replaced by what they name. Values whose spelling
  changed are listed in `RENAMED` in the script.
- **Every number stays under its group.** Each number is paired with the group it sits under, or with none, and the
  pairs must match before and after. Swapping two groups' values fails the test.
- **Every number is kept and none is added.** The sorted list of numbers is the same before and after.
- **Every number is printed whole in its source.** Version 1 checked substrings, so "38" passed inside "5-238". The
  new check reads whole printed numbers ("0.0150" is 0.015; "0.56" is not 0.5) and honours a comma decimal separator.
- **Ids are unique and stable.** Reversing a paper's results gives the same ids; changing a number keeps the id;
  changing the endpoint changes it.

## What was renamed or moved on purpose

- `greater-than-or-equal` is `at-least`, `less-than-or-equal` is `at-most`, `confidence-interval` is `confidence`.
- A screen's `up` and `down`, and a pathway's `enriched` and `depleted`, are both `higher` and `lower`; the statistic
  says which kind of list it is.
- A landmark of `time-not-stated` is `timeNotStated: true`. An attained age is `timing.timeScale`.
- An adjustment status of `matched` or `weighted` is `balancing`, apart from `adjusted` or `unadjusted`. One paper
  (41463184) reports an unadjusted estimate in matched groups, which version 1 could only hold in two places.
- A comparison test's `groupSizes` repeated its group labels; the size now sits on the group in `groups`.
- A continuous summary that gives only a difference is a contrast. A pharmacokinetic time course is a table.
- A relative change printed as a ratio ("2.9:1") is a fold change on the ratio scale.
- A standardised ratio's measure (`mortality`, `incidence`) is its statistic. A number needed's `denominators` are
  its `sizes`, and its horizon is its timing.
- A one-sided confidence bound is an interval with `oneSided` set and only that bound.
- A pathway screen's `geneSetSize` is the result's `n`. A score difference's free-text model type is `model.name`.

## What the migration found in the data

- **56 numbers in 40 results were not printed whole in their quote.** 29 were fixed in this change, each checked
  against the paper: the quote was extended with the paper's own words where the number sat just outside it, two
  measures printed as 0.86 and 0.90 now use version 1's `proportion` field, and grades the quote never printed were
  removed. Two fixes want a second look: the grade headers for 41708868 were read from an image-only table, and the
  32278621 grades were removed because the quote prints none, without the full text, which is not open access.
  The other 27 are listed in the test, which fails if the list grows:
  - intervals printed as proportions beside a percentage (29228315, 34910554), which version 1 cannot hold and
    version 2 can, with an interval `scale`;
  - zero printed as "no patients" or "none" (six papers), ">grade 2" held as grade 3, and "5%" held as an alpha of
    0.05;
  - a footnote mark glued to a p-value, "<0.0011" (41463184);
  - five numbers in two papers that are not open access, so the table that would print them could not be read.
- **Two results are exact duplicates** (40152443). The second gets the same id with `-2`.
- **Three odds ratios compare two groups but say `single-group`** (34253579). Version 2 keeps version 1's rule,
  which did not check this for ratios.
- **Two papers may be linked to the wrong trial.** 25092775 and 32278621 link KEYNOTE-522, whose arms none of their
  groups name. The other 15 `trial-arms-unmatched` papers mostly word the arms differently ("Arm A (nab-paclitaxel
  plus gemcitabine)").

## What is not yet decided

- **Group facts beyond exact names.** 104 assigned groups and 1,011 measured strata are open questions in `review`.
  Settling them needs someone, or an agent, with the paper open; the migration will not guess.
- **The canonical list.** It covers time-to-event, response, death, recurrence and harm. Questionnaires, assays and
  measures of care received have no ids yet.
- **Directions in words stay as words** (`statedDirection`). Whether to add a structured "which group did better"
  key is open.
- **Table anchors name the table but not the row or column.** Version 1 did not record them.
- **Ids depend on siblings in rare cases.** When two results share everything but their quote, the quote is added to
  both hashes, so adding such a twin later changes the first one's id.
- **Two version 1 rules are looser in version 2.** A single-group result's one-group rule applies to estimates
  only, and a ratio may say `single-group` (as in version 1). Tightening the second needs the 34253579 fix.
- **Paper follow-up and trial outcomes** keep their own shapes. The proposal is that `analysisTiming` uses the same
  follow-up block, and that a trial's `outcomes` cite result ids instead of retyping the numbers.
- **Where version 2 lives and how pages read it.** One file keyed by PubMed id, as the script writes, or a field on
  each paper; and an adapter so pages can move over one at a time.
