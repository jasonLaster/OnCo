# Paper results v3

V3 derives one document per PMID from the site's merged and corrected v1 results, its paper and trial
context, the reader's decisions and an optional reviewed cohort inventory. The stored results, reasoning
graph, readers and production releases are unchanged.

## Reading a publication

Start with a result ID. Its `analysis` key identifies the comparison, and its `analysisRole` preserves
the authors' designation (for example, secondary). Follow `strata` to level keys that are unique within the paper. A single level describes a marginal result. Multiple levels describe a directly reported
intersection. They must belong to different families and appear together by their source labels in
`jointSource`. Separate marginal results never create an intersection.

| Registry | What it holds |
| --- | --- |
| `groups` | Compared groups and groups explicitly named in an intervention, analysis or baseline. Treatment and reference order lives in `analyses.arms`. |
| `analyses` | Cohort, population, endpoint, ordered arms, selection, analysis set and method, scale, model, origin, follow-up, maturity, data cut, assessor, adjustment, window and denominator explanation when available. |
| `subgroupFamilies` | Modifier, characteristic, basis, biomarker, assay, timing and evidence, prespecification, stratification, multiplicity, structure, unclassified count and levels. Level parents must be acyclic and within the family. |
| `baselines` | Eligible, measured and missing counts, partition, exact level counts, printed percentages and precision, with a source anchor or inspected regions. An explicit conflict retains discrepant counts. |
| `endpoints` | V2 labels, definitions, types, canonical IDs and review provenance. A pilot may supply a shared label while individual rows have more specific definitions. |
| `populations` | Paper-specific population labels, including parent populations. |
| `biomarkers` | Marker names referenced by groups, results and subgroup families. |

A paper can also record `gaps` with a note and the sections or regions inspected. The supported kinds
are `unreported`, `inaccessible`, `figure-only`, `supplement-only` and `no-interaction-test`. Conversion
creates gaps only from explicit unreported or inaccessible inventory rows. Pending work stays pending.

## Migration rules

- Reuse the six v2 statistical kinds, strict statistic validation, quantities, source anchors, field
  renames and stable IDs. Preserve row-specific fields even where an analysis shares them. Generate
  analysis keys from the full available analysis context, including orientation. Empty arms mean
  no named groups. A single observed group alone cannot establish a single-arm design.
- Apply every review against the original labels before separating registries. Keep the entire
  decision record in `decisions`, including evidence and unresolved decisions. Keep open v2 questions
  for retained groups and endpoints. A stale decision fails the migration.
- Resolve `containedIn` against known reasoning cohorts, then population labels. Preserve an unresolved
  hyphenated ID verbatim when neither resolves it. These references never create a group. A label
  that independently names an actual comparison group can still appear in that role.
- Preserve the source subgroup and reported interaction labels. Classify subgroup labels independently
  of compared groups. Use a reviewed classification or a delimited leading marker name from the paper's
  own vocabulary, preferring the longest match. Leave uncertain classifications unknown.
- Keep a compound label intact without evidence for its component levels. A lone label does not
  establish how levels partition a population. Structure is nullable until exclusive, nested,
  overlapping or continuous membership is known. Unknown prespecification, stratification and
  unclassified counts remain null. Formation relative to randomization and the time of measurement
  are separate facts.
- Each interaction test and effect-modification claim has `family`, `levels` and `appliesTo`.
  Only reviewed links to marginal estimates in the same analysis and tested levels qualify.
  Empty targets mean no verified links. An interaction without stated levels does not by itself
  establish a continuous modifier.
- The inventory preserves inspected scope, paper-local cohorts, source row IDs, status, denominators,
  regions and original order. Registry keys replace the source analysis, family and baseline arrays.
  Inventory references may include pending rows. Public result links contain only verified result IDs.

The [pilot](../../src/data/reasoning/cohort-pilot.ts) illustrates two boundaries. PMID 29590544
has two directly reported CAPOX and risk intersections. Its FOLFOX marginal cannot supply a FOLFOX
intersection. In PMID 34914339 the age test names two inventory rows, but only the younger stratum
has a verified result. Both source references survive, and the test has one verified target.

## Conversion proof

The [CLI](../../scripts/migrate-paper-results-v3.ts) and [test](../../scripts/migrate-paper-results-v3.test.ts)
use the same audit. Read all review files from disk and require an exact PMID match. Convert every
paper, serialize to JSON, reload and revalidate. Project each row back into v2 key space and compare
all normalized fields, in order, with a separate v2 conversion. Check v1 value multiplicity, the full
numeric multiset and each number's group independently. Compare reviews and reconstructed pilot
publications by canonical JSON, then run `compileDepth` against the reasoning graph for external
cohort ancestry, denominator totals and result compatibility.

Lossless here means preservation of the recorded information under the documented v2 normalizations,
including folding identical repeated adjustment details. JSON formatting and omitted JavaScript
`undefined` properties are immaterial. This audit cannot establish that the original extraction was
complete or that a source claim was correct.

### Measured corpus

The input is the site corpus at `43b3c7f8e43357b2384a2d6dbd02224711a66538`, including pool corrections.
The earlier audit counted a different snapshot and used filename-based totals.

| Check | Result |
| --- | ---: |
| Validated publications | 3,108 |
| Results | 89,490 |
| Review files retained | 2,898 |
| Pilot publications reconstructed | 9 of 9 |
| Pilot inventory rows | 38 (37 verified, 1 pending) |
| Baseline measurements | 2 |
| Analysis entries | 83,217 |
| Subgroup families | 23,791 |
| Results with source subgroups | 23,818 |
| Subgroup results linked to a biomarker | 486 |
| Parent references to known reasoning cohorts | 2,515 |
| Parent references to population labels | 6,745 |
| Unresolved ID-like parent labels retained | 3,863 |
| Direct joint results | 2 |
| Interaction tests | 797 |
| Effect-modification claims | 374 |
| Verified interaction target links | 9 |
| Changed normalized result rows | 0 |
| Dropped result records | 0 |
| Uncovered v1 values | 0 |
| Numbers assigned to the wrong group | 0 |

All 89,490 results passed (100%). Parent counts are references across rows, including repeats.
The Modal run `20261220-153346-t3-paper-result-v3-schema-migration-modal-f622` passed the
root typecheck and all ten tests in the named file.

### Reproduction

Run the small fixtures locally. Run the named file without a filter and the root typecheck on Modal.

```sh
npx vitest run scripts/migrate-paper-results-v3.test.ts -t "v3 fixtures"
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run \
  --worktree "$PWD" --gates typecheck --timeout 900 \
  --cmd "migration=npx vitest run scripts/migrate-paper-results-v3.test.ts"
```

For a standalone report, use the same runner with
`--cmd "corpus=npx tsx scripts/migrate-paper-results-v3.ts"`. The CLI writes only to stdout by
default. Optional `--report file` and `--out file` write the summary and PMID-keyed documents after
the proof succeeds.
