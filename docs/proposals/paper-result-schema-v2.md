# Paper result schema, version 2

**This is a proposal.** It adds a new schema beside the current one and a script that converts the data. Nothing
reads the new schema yet, no page changes, and version 1 (`src/lib/paper-result.ts`) is untouched. Changes under
`src/lib` decide what pages can show, so adopting this needs the owner's approval (`docs/PRODUCT-APPROVAL.md`).

- Schema: `src/lib/paper-result-v2.ts`
- Migration: `scripts/migrate-paper-results-v2.ts`
- Tests: `scripts/migrate-paper-results-v2.test.ts`

## Why

Version 1 holds 1,698 results from 136 papers in 28 kinds. It grew one case at a time, and an audit found the same
idea written several ways: a value as a percent or a proportion in two fields, four enums for "less than", six names
for a group's size, three places for adjustment, three shapes of follow-up, and endpoint and group names typed again
in every result. Twelve kinds are used by four papers or fewer and hold 3.9% of results. Results have no id, so nothing can cite one.

## What changes

1. **One `Quantity` for every printed number.** It holds the value as printed, its scale (percent, proportion,
   months, ratio, probability, a measured unit), a bound (`less-than`, `at-least`, `approximately`), its intervals
   (confidence, credible, IQR, range, SD, SEM, each with a level where printed), and the words printed in place of a
   value: "not reached", "not estimable". A value is never converted to another scale. A p-value is a quantity too,
   so "P < 0.001" uses the same bound as everything else.
2. **Names once per paper.** Each paper has four keyed registries: `groups` (label, how it was formed, size,
   optional drug and biomarker links), `endpoints` (the paper's label and definition, and a canonical id such as
   `pcr`, `os` or `efs`), `cohorts` and `biomarkers`. Results refer to them by key.
3. **Six kinds.** `estimate` (per group), `contrast` (between groups, or per unit of a predictor), `test` (a test
   with no size of effect), `agreement` (correlation, diagnostic accuracy, discrimination), `table` (adverse events,
   categories, dose levels, a time course, a feature list) and `claim` (a stated difference with no numbers). A
   `statistic` says which measure: `hazard-ratio`, `median-time`, `auroc`, `adverse-events`.
4. **A typed anchor.** Where a result was read is `prose`, `table` (with the table's name, and room for row and
   column) or `figure`, instead of free text with an optional location.
5. **Stable ids.** An id is the statistic and a hash of what the result is about: kind, endpoint, groups, population,
   subgroup, measure and where it was read, without its numbers or its quote. Reordering results, or correcting a
   misread number, keeps the id.

Group size is `n` everywhere (the denominator) and `count` for the units with the outcome. Adjustment is one block:
whether a model adjusted the estimate, whether groups were matched or weighted (a separate question), the
covariates, and the model. Follow-up is one shape, a statistic with a time quantity.

## Kind mapping

| Version 1 kind | Results | Version 2 kind | Statistic |
| --- | ---: | --- | --- |
| relative-effect | 352 | contrast | hazard-ratio, odds-ratio |
| observed-proportion | 273 | estimate | proportion |
| reported-percentage | 225 | estimate | percentage |
| continuous-summary | 158 | estimate (contrast when only a difference is given) | summary (difference) |
| comparison-test | 147 | test | comparison |
| model-discrimination | 109 | agreement | auroc, c-index |
| landmark-rate | 82 | estimate | landmark-rate |
| correlation | 71 | agreement | correlation |
| median-time-to-event | 55 | estimate | median-time |
| categorical-distribution | 37 | table | categorical |
| diagnostic-accuracy | 33 | agreement | diagnostic-accuracy |
| adverse-event-table | 22 | table | adverse-events |
| interaction-test | 20 | test | interaction |
| qualitative-assay | 20 | table | qualitative |
| dose-response | 19 | estimate | ic50, ec50, gi50, cc50, kd |
| stated-comparison | 18 | claim | stated-comparison |
| relative-change | 12 | contrast | fold-change, percent-change |
| effect-modification-claim | 10 | claim | effect-modification |
| pharmacokinetics | 9 | estimate, or table for a time course | half-life, cmax and so on; time-course |
| analytical-detection | 7 | estimate | lod95, limit-of-detection and so on |
| pathway-enrichment | 6 | table | pathway-enrichment |
| differential-expression | 4 | table | differential-expression |
| feature-importance | 3 | table | feature-importance |
| event-count | 2 | estimate | event-count |
| score-difference | 1 | contrast | score-difference |
| model-estimated-proportion | 1 | estimate | model-proportion |
| duration-bound | 1 | estimate | duration-bound |
| dose-escalation | 1 | table | dose-levels |

After migration: 828 estimates, 366 contrasts, 213 agreements, 167 tests, 96 tables and 28 claims. Anchors are
1,396 prose, 235 table and 67 figure.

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

"endpoints": { "pathological-complete-response-at": { "label": "Pathological complete response at surgery", "canonical": "pcr" } }
```

The reference standard becomes the endpoint, which is what it is: the outcome the test predicts.

## How the migration proves nothing was lost

Run `npx tsx scripts/migrate-paper-results-v2.ts`. It reads `src/data/paper-results.json` (or `--in`), so it can be
run again after the data fixes on the base branch land; `--out` writes the converted documents. On the current file
all 1,698 results convert and validate, and the test checks four things for every result:

- **Every value is carried.** Each string, number and true or false in the version 1 result, counted with its
  repeats, appears in the version 2 result once registry keys are replaced by what they name. Values whose spelling
  changed are listed in `RENAMED` in the script.
- **Every number is kept and none is added.** The sorted list of numbers is the same before and after.
- **Every number is printed whole in its source.** Version 1 checked substrings, so "38" passed inside "5-238". The
  new check reads whole printed numbers ("0.0150" is 0.015; "0.56" is not 0.5).
- **Ids are unique and stable.** Reversing a paper's results gives the same ids; changing a number keeps the id;
  changing the endpoint changes it.

The check proves that values are present, not that each sits under the right group. The spot tests cover the three
results above field by field.

## What was renamed or moved on purpose

- `greater-than-or-equal` is `at-least`, `less-than-or-equal` is `at-most`, `confidence-interval` is `confidence`.
- A screen's `up` and `down`, and a pathway's `enriched` and `depleted`, are both `higher` and `lower`; the statistic
  says which kind of list it is.
- A landmark of `time-not-stated` is `timeNotStated: true`.
- An adjustment status of `matched` or `weighted` is `balancing`, apart from `adjusted` or `unadjusted`. One paper
  (41463184) reports an unadjusted estimate in matched groups, which version 1 could only hold in two places.
- A comparison test's `groupSizes` repeated its group labels; the size now sits on the group in `groups`.
- A continuous summary that gives only a difference (one result) is a contrast. A pharmacokinetic time course (three
  results) is a table.
- A pathway screen's `geneSetSize` is the result's `n`. A score difference's free-text model type is `model.name`.

## What the migration found in the data

These are carried unchanged and listed in the test, which fails if the list grows. They are for the base branch to
fix; this change does not edit content.

- **37 numbers in 21 results are not printed whole in their quote.** Intervals printed as proportions but stored as
  percents (29228315, 34910554) and measures printed as 0.86 and 0.90 stored as 86 and 90 (29298117): version 2 can
  hold an interval on a different scale from its value, but version 1 cannot. Adverse-event grades not in the quote
  (29228315, 32278621, 33242536, 37578666, 41708868). Group sizes or a landmark not in the quote (26931369, 36405725,
  41662447). Zero counts printed as words or blank cells (38538867, 39389969). A footnote mark glued to a p-value,
  "<0.0011" (41463184).
- **Two results are exact duplicates** (40152443, results 2 and 3). The second gets the same id with `-2`.
- **Three hazard ratios compare two groups but say `single-group`** (34253579). Version 2 keeps version 1's rule,
  which did not check this for ratios.
- **What reads as one arm can have two labels in one paper.** In 24954781, "Gemcitabine and capecitabine alone" and
  "Chemotherapy alone" are separate groups, as are "Locally advanced" and "Locally advanced disease". The registry
  makes this visible; merging them needs someone to read the paper.

## What is not yet decided

- **Group sizes, drug links and biomarker links are empty.** The fields exist. Sizes and drugs could come from the
  paper's `studyDesign.arms` and `sampleFlow`; that is matching, and wants review. Linking a group to the biomarker
  that formed it is not safe to infer: a result can group by subtype while its biomarker is the thing measured.
- **Directions in words stay as words** (`statedDirection`). Whether to add a structured "which group did better"
  key is open.
- **Table anchors name the table but not the row or column.** Version 1 did not record them.
- **Endpoint labels often carry the grouping** ("Overall survival by stage"). Of 1,080 endpoint entries, 361 get a
  canonical id; the rest need either a longer canonical list or labels cut back to the endpoint alone.
- **Ids depend on siblings in rare cases.** When two results share everything but their quote, the quote is added to
  both hashes, so adding such a twin later changes the first one's id.
- **Two version 1 rules are looser in version 2.** A single-group result's one-group rule applies to estimates
  only, and a hazard ratio may say `single-group` (as in version 1). Tightening the second needs the 34253579 fix.
- **Paper follow-up and trial outcomes** keep their own shapes. The proposal is that `analysisTiming` uses the same
  follow-up block, and that a trial's `outcomes` cite result ids instead of retyping the numbers.
- **Where version 2 lives and how pages read it.** One file keyed by PubMed id, as the script writes, or a field on
  each paper; and an adapter so pages can move over one at a time.
