# Ingesting a paper, and measuring what it yielded

A paper can be in this corpus and still be mostly unread. One hazard ratio copied from an abstract makes the paper
look covered, and nothing about its overall survival, its harms, its subgroups, its clock or its later data cuts
reaches a page. This workflow has two halves: a procedure for ingesting a paper so that it yields as much as it
can, and an audit that scores every paper already here against that procedure so the thin ones can be found.

The skill that runs the procedure is `.claude/skills/ingest-oncology-article/SKILL.md`. This file is the reference
behind it. Assigned workers start with their brief, that skill and the generated pool kit. Consult only the
relevant section here when a paper needs it.

## Where the commands run

Run corpus commands and tests on Modal. The ingestion skill allows local use of `pool-kit.ts`,
`fulltext-digest.ts`, `table-grid.ts`, `wave-review.ts`, `ingestion-ledger.ts` and `check-results.ts` on one file. Several
worktrees running Node at once ran the host out of memory; `tsc` alone peaks near 5 GB. The runner is the
`onco-modal-runner` skill, `R=~/.claude/skills/onco-modal-runner/scripts/onco_modal.py`, invoked from the worktree as
`uv run --script $R run --worktree "$PWD" --cmd "<name>=<command>"` (`python3 $R` fails with "No module named
'modal'"). Each `--cmd` gets its own sandbox, so independent checks run side by side; `--gates
validate,typecheck,lint` runs the three repository gates; `--pull <path>` copies an output into the trace at
`~/.onco-modal/traces/<run>/`. The laptop keeps `git`, `rg`, `curl`, small `python3` scripts and file edits.

For one route, use `--cmd "anchors=npx vitest run src/app/nested-anchors.test.ts -t 'countries/np/page.tsx'"` and replace the path with the route to check.
The runner refuses a whole-suite run, including `--gates vitest`, unless the owner approves it. Name the test files instead. See [testing](TESTING.md#running-checks-on-modal). A standalone `--cmd` requests one core.

## The audit

```
npx tsx scripts/reasoning/ingestion-audit.ts --summary          # corpus score, checklist coverage, debt, slices
npx tsx scripts/reasoning/ingestion-audit.ts --top-backfill 30  # where another read is worth most
npx tsx scripts/reasoning/ingestion-audit.ts --candidates --json > queue.json  # include trial papers with no results
npx tsx scripts/reasoning/ingestion-audit.ts --slice metastatic-tnbc
npx tsx scripts/reasoning/ingestion-audit.ts --paper 38422473   # one paper's scorecard, item by item
npx tsx scripts/reasoning/ingestion-audit.ts --json             # summary for a script
npx tsx scripts/reasoning/ingestion-audit.ts --scores-json > base.json  # once on the unedited wave base
npx tsx scripts/reasoning/ingestion-audit.ts --paper 38422473 --baseline-json base.json  # score and change in points
```

For parallel work the coordinator generates a shared score file with the queue once per wave (see below).
The file carries the same `scores` map as `--scores-json`, the base commit and any known gate findings.
A saved `--paper <pmid> --json` report also works for that PMID. With `--json`, the comparison adds
`baseScore` and `delta`. An unscored paper has no measurable change, so its delta is null.

The scoring lives in `src/lib/reasoning/ingestion-yield.ts` and is pure, so `ingestion-yield.test.ts` can feed it
small corpora. A paper scores 0 to 100: 70 per cent for what its extracted results contain, 30 per cent for whether
the results the checklist picked as load-bearing are wired into the argument graph.

The eight checklist items:

| Item | Full credit when |
| --- | --- |
| primary-efficacy | a declared primary or co-primary endpoint, including safety, has an interval, a typed test and a verbatim source span. If none is marked, the audit scores an eligible efficacy result and flags the missing designation |
| survival | overall survival is extracted with its maturity, or immaturity is stated |
| safety | grade 3 or higher events or discontinuation are extracted |
| subgroup | a subgroup carries a tested interaction (a stated effect modification with no test scores 0.6) |
| typing | timed results carry a time origin, intervals a confidence level, non-inferiority tests a margin |
| supersession | a later or earlier cut of the same trial is joined by a `supersedes` edge |
| provenance | results name a cohort with a sample size, and the trial's registry id is recorded |
| defeaters | a defeater is argued, or the caveats are typed on the results |

An item that cannot apply is left out, not scored 0: survival, safety and subgroups are owed only by a trial paper
that reports efficacy; supersession only where another paper of the same trial reports the same endpoint family.
The score is a map of where to look. It cannot know that a trial reported no subgroup analysis, and a paper with
an abstract and no full text has a ceiling the checklist does not see.

Wiring has three steps for each load-bearing result: it has an `id`, a binding types it, a claim cites it. The
audit's debt counts show the corpus-wide gap at each step.

## The five stages

### 1. Resolve and verify the primary source

Resolve every identifier before it is written down, through Crossref or Europe PMC, and read the abstract it
returns. A DOI or PubMed id remembered from training is usually a real paper, and usually the wrong one. Registry
ids come from ClinicalTrials.gov. Get the full text where it is open (Europe PMC, NCBI EFetch or the PMC cloud archive), and
keep the raw text: every figure is checked against it, not against a summary of it. If only the abstract can be
reached, say so on the record; an abstract-only paper does not report its time origins or its harms.

**Read it through the digest, not the XML.** `scripts/reasoning/fulltext-digest.ts` fetches the JATS once, caches it
under `~/.cache/onco-jats`, and prints only what is asked for. Reading raw XML into context, or writing a new
fetch-and-parse script for each paper, is where an ingestion round spends most of its tokens: one December pool
wrote about 25 such scripts, and a third of them failed.

```
D=scripts/reasoning/fulltext-digest.ts
npx tsx $D --sources <pmid,pmid,...>      # repository and PDF leads for papers without usable XML
npx tsx $D --pmid <pmid> --pdf <public-copy.pdf> --grep "Table" --max 5
npx tsx $D --check-batch <file.json>       # local replay of final body, table and footnote locations
npx tsx $D --available <pmid,pmid,...>    # PMCID or no-pmc, and which corpus files already key each PMID
npx tsx $D --pmid <pmid>                  # outline: sections with sizes, tables with shape, figures, supplements
npx tsx $D --pmid <pmid> --abstract       # main JATS abstract with section headings (combine with --section/--table only)
npx tsx $D --pmid <pmid> --grep "hazard ratio|grade 3"   # matching sentences, tagged with their section
npx tsx $D --pmid <pmid> --section "Adverse"           # one section's prose
npx tsx $D --pmid <pmid> --table 2 [--max-rows 20]     # one table, cells joined by " | " (or "Table 2" by label)
npx tsx $D --pmid <pmid> --check "<span>" --check "<cell | cell>"   # would the span verifier match it?
npx tsx $D --help                         # full flag summary including --inventory, --region and --max-rows
```

Pass the assigned `--pmcid` with `--pmid` to skip the ID lookup. The reader checks the PMID and any PMCID in
the article header and requires a nonempty body even on a cache hit. The verifier fetches its own copy.

`--sources` looks up free and open copies in Europe PMC and falls back to OpenAlex on lookup failure. These links
are leads. Check the publication identity and access terms separately. The reader never follows third-party links
from a metadata response. For an accessible public copy, `--pdf` searches the text layer after checking the DOI
on page one. An identifier on a cover page alone cannot establish that a passage belongs to that paper.
Keep these leads outside the verified result count until an independent source check passes.

A row printed by `--table` is already in the span verifier's cell form, so a run of its cells joined by `|` is a valid
`source.text` for a table span. Check every span with `--check` while writing, and gate with
`verify-fulltext-spans.ts --pmid <pmid>` at the end. The digest needs `jsdom`; where a worktree's `node_modules`
lacks it, run it on Modal.

**Reading cached tables.** Run `npx tsx $D --pmid <id> --pmcid <id> --grid --table "Table 1"` after
the first digest read. A bare integer selects by document order. Save `--json` to disk to select individual
rows. Row and column numbers start at one. In multi-level tables use `columns[].headerRows` for all checked
rows over a column and `contextHeaderRow` for the suggested one. Match it to `headers[].row`, then copy the
location and text only. Check whether the result actually needs a different row from the default attached
to the candidate. A merged path is for orientation only. After a body heading the earlier labels may be
wrong, so the remaining rows are leads. Review flags against the original, including CI bounds touching or
crossing the estimate and totals smaller than a subgroup. Population rates can lie between subgroup rates,
so the grid tests these against the bottom of the range. Nothing is corrected automatically.

`--grid` splits table footnotes per paragraph (retaining each footnote marker) into verified `footnoteCandidates`
and unverified `uncheckedFootnotes` (printed with `? footnote` in text mode). Use `footnoteCandidates` as location
and text in a full-text source; the verifier checks table footnotes separately from rows. A question mark in text
output marks an unchecked lead. Neither a cached match nor `--check` establishes the final location. Use
`--check-batch` and the independent strict gate.

**Supplements.** When an identified article includes a versioned PMC manifest, the reader can fetch the named
PDF and DOCX files from that version of the PMC archive. It ignores external URLs and paths. If the archive
does not supply them, it tries the Europe PMC supplement ZIP. The cache under `~/.cache/onco-jats/supp/` keeps
versioned copies separate from the ZIP. Nothing in a supplement is executed.

The reader also opens one layer of publisher ZIPs from either source. It keeps the archive and member
path together, for example `data.zip/tables/appendix.pdf`. Use this path with `--page`. The archive
and its expanded contents must each fit within 32 MiB. Unreadable archives remain unverified.
Leave the Europe PMC cache intact. Never substitute a publisher file for the Europe PMC bundle.

```
npx tsx $D --pmid <pmid> --supplement                       # files, types, PDF pages; Table S4 / eFigure 2 lines per page
npx tsx $D --pmid <pmid> --supplement --inventory           # hashes, page headings and XLSX structure
npx tsx $D --pmid <pmid> --supplement --grep "Any AE|Rash"  # matching lines, with file and PDF page
npx tsx $D --pmid <pmid> --supplement --page <file>:<n>     # one page, pdftotext -layout, padding squeezed (--wide keeps it)
npx tsx $D --pmid <pmid> --supplement --check "<span>"      # which file and page hold it, judged as the verifier will
npx tsx $D --pmid <pmid> --supplement --ocr <file>:<pages>  # marker OCR of an image-only page or figure: leads only
```

Inventory also checks XLSX files in the identified manifest or ZIP. A `structure-only` worksheet entry counts
XML rows, distinct referenced columns and formula elements. Rows can include headings and empty cells. Never use
these counts as patient denominators. The inventory omits worksheet names and cell contents. Workbook files never
verify a quotation. A failed workbook fetch is `unavailable`. Invalid workbooks and those over the 4 MiB
uncompressed inspection limit are `unreadable`. Record these gaps separately from missing appendices.

Supplement text is the file's own text layer: poppler's `pdftotext` (`-layout` and default mode) for a PDF, the
document XML for a DOCX, never OCR. A span found there is `matched-supplement` in `verify-fulltext-spans.ts` and is a
verified quote; one that is not stays `in-supplementary-appendix`, a lead. Pages are PDF page indexes, which can differ
from the printed number (CheckMate 743's Table S4 is printed page 9 and PDF page 10), so write the PDF page in the
location: `"Data Supplement, Table S4 (PDF page 10)"`. An image-only page or a raster figure has no text layer.
`--ocr` reads it with marker and prints the result under a header that calls it leads: compare every value with the
page image before using it, and never pass OCR output to `--check`, because nothing can verify it. When Europe PMC
answers "not open access" the digest says so; the supplement is then a gap to name, not a figure to type. Supplement
checks need poppler (`brew install poppler`). The Modal image has none, so run them locally, or pass
`--no-supplement` to the verifier on Modal, which leaves appendix spans as leads.

Look for omitted or null strata in supplementary tables. Keep the abstract's own findings too. Quote
supplementary rows verbatim, naming the file, table and PDF page where applicable. Use `--supplement --inventory`
and inspect one page or matching line at a time. Map DOCX cells to headings before removing any empty cells
for a quote. Check each row for swapped columns against its totals and percentages over the stated arm sizes.
A text match cannot by itself establish sex, age band or observation window.

When an important table is an image in XML, check the same article's PDF with `pdftotext -layout`.
Verify column headings, footnotes and row alignment. Give the PDF page and table number for any
manually checked findings. Identify those numbers separately from automatically matched quotes.
For example, Table 4 on PDF page 8 of PMID 36862976 separates new cases from chemotherapy sessions.

**DOI-only updates.** A later cut presented at ASCO or ESMO, or published online first and not yet in PubMed, has a
DOI and no PubMed id. Results are keyed by PubMed id (`src/data/paper-results.ts` refuses any other key), so such a
cut cannot be a `PaperResult`. Resolve the DOI through Crossref, read the abstract it resolves to, and record what it
says where the graph can show it honestly: a defeater or quote whose `basis.quote` carries the abstract's own words,
a `doi.org` URL, `checkedOn`, and a label that says it is a meeting abstract. `oes-adj-survival` in
`src/data/reasoning/oesophageal-treatment/defeaters.ts`, the CheckMate 577 final survival analysis from an ASCO
abstract, is the model. Never borrow, guess or recall a PubMed id for it. Once the full paper is indexed, ingest it
as a result that `supersedes` the earlier cut, and retire the quote.

### 2. Deduplicate and check coverage

A paper is its DOI and its PubMed id; a trial is its registry id. `fulltext-digest.ts --available` names every corpus
file that already keys a PMID. In a parallel round, a coordinator assigns each pool its PMIDs: in one December wave,
CheckMate 9ER went into three pools and TOWER into three, and all but one copy of each had to be thrown away at merge.
The coordinator runs `npm run dedupe` and supplies the base yields. Search for the PMID, DOI and NCT id locally.
Supplement an existing record. For standalone work, run dedupe and `ingestion-audit.ts --paper <pmid>` to find gaps.

### 3. Extract for yield

Work down the checklist against the raw text. Every result is a `PaperResult` whose `source.text` is a verbatim
span. Every number must appear there or in a quoted context. Keep Methods or follow-up in `context.text`.
For full-text denominators printed in column headings, add a separate
`contextHeader: { location: "Table 1", text: "A (n=12) | B (n=15)" }`. Copy consecutive cells from one
header row, preserving empty cells and order. Both XML checks require the named table and a JATS header row
(`thead` or all `th`). Check arm alignment yourself. The legacy `source.tableHeader` alone cannot source numbers.
Work through these steps in order.

1. Extract the declared primary endpoints, including safety when applicable, with their effects, intervals, tests and analysis roles.
2. Overall survival, and the maturity of each analysis (final or interim, events, follow-up).
3. Grade 3 or higher events and discontinuations, per arm.
4. Subgroups, and an interaction test where the paper gives one. Where it only says the effect was consistent,
   record that as an effect-modification claim and say it has no test.
5. Record `timeOrigin` on every timed result. Use `sequencing` only if the analysis starts at sequencing.
   A sample collection date or a diagnosis can precede it. For risk calculated over ages 0 through 74, use
   `birth` with `timeScale: "attained-age"` and a 75-year landmark. This describes the age range in the estimate.
   It does not imply 75 years of individual follow-up. An upper age alone cannot establish a start at birth.
   Where the lower bound or starting event is unknown, use `not-stated`.
6. Cohorts with their sample sizes, contained in the trial's wider cohort.
7. Supersession: if a result replaces an earlier cut, say which one.

**One comparison per result.** When a paper reports three or more arms, write one `PaperResult` per pairwise
comparison, each with its own `group` and `referenceGroup`, and give each its own binding. A three-arm estimate bound
to the union of the arms lets `compareOptions()` read a head-to-head comparison that no one made, and lets
`gradeClaim()` grade one arm on another's effect. ELEVATE-TN's `arms.etAo`, `arms.etA` and `arms.etAoVsA` in
`src/data/reasoning/cll-treatment/bindings.ts`, and the pairwise Dutch BCC bindings in
`src/data/reasoning/bcc-treatment/bindings.ts`, are the models.

**History on the result, not on the claim.** A claim cites the latest cut. The earlier cut stays in the corpus and the
later `PaperResult` names it in `supersedes`; that edge is what the freshness ratchet, the outcome cards and Ask's
latest-cut view read. Do not keep the earlier cut as a second evidence line on the head claim: the graph turns each
such line into an undermining "superseded" doubt (`src/lib/reasoning/argument.ts`), which muddies the grade and the
real-world eval, and `gates.test.ts` refuses a claim that rests only on superseded cuts.

Add the results to a dated additive file such as `src/data/paper-results-fulltext-pool171-gi-2026-12.json`. A pool
registers it with its wiring (stage 4), in `src/data/reasoning/ingestion-pools.ts`; any other additive file is
registered in `src/data/paper-results.ts`. Where the result already exists in an older file, give that result its id and fields in
place rather than writing a second copy. Run `npx tsx scripts/reasoning/check-results.ts <file>` until it is clean.

#### Special cases for results

- Keep intervals with their estimates, outside model descriptions. A regression `model` takes `{ type, covariates }`.
  `hypothesisTest.pValue` is numeric with `relation: "less-than"` for a printed upper bound. For shared bounds,
  rounded zeros, omnibus tests or interactions see [cohort review](ingestion/COHORT-DEPTH.md#worker-workflow).
- A hazard ratio printed for one time or one period of follow-up ("HR at 2 years" from a flexible parametric model, a
  piecewise ratio for the first 28 months) carries `effectTime` with `{ at }` or `{ from, until }` with either end open. The
  number must be in the row's quotation. Type it only when the publication prints the ratio for that time. "5-year overall
  survival" from one Cox model is not such a ratio, so leave it untyped and never fill a time from an endpoint string. Set
  `hazards` only for the population and analysis the publication's test names. POSH (pool 288) is the worked example.
- `timeOrigin: "not-stated"` counts as missing in the typing score. An abstract that gives no clock cannot earn that item.
  Adding timed abstract-only results can lower the score.
- A numeric word such as “eight” or “Twenty-five” and leading-dot p-values count as source numbers.
- A PMC author manuscript can print a sample size with a space after the comma ("n = 7, 180" in a figure legend), which
  `check-results.ts` reads as two numbers. Take the count from a Methods sentence that prints it whole, as `context`
  (pool 350, PMID 38504017).
- For integers printed with spaced thousands inside a single table cell, confirm the grouping
  against the column heading and neighbouring cells. The checker accepts a thin space (U+2009)
  between thousands groups, as in Bolivia Table 1 (PMID 40433197). Preserve the digits and cell
  boundaries, check the rate against the printed counts where possible, and verify the span
  against the original XML. Never join adjacent cells or ambiguous numbers.
- For a block of several adverse-event rows join cells with spaces. Only one row can use pipes.
  A dash or a cell containing multiple paragraphs can pass a location-free check and fail the batch check.
- Check an older abstract result against the paper's counts and Results for reversed directions.
  If a manuscript and abstract differ on an interval or value, retain both and mark the later result
  with `sourceConflict`. Never silently select the version that fits.

### 4. Wire it into the graph, and say what is not known

A result that no claim cites changes no page. For each paper: bind each citable result to a typed situation and
endpoint, cite it from a claim, and write a defeater wherever the paper itself, or the way it was analysed, limits
what the claim can say (a post hoc analysis, no alpha assigned, an interim cut, a small adaptive arm, a nested
population). The additions go in their own dated module, appended to the slice they name, so a backfill never
rewrites a slice's hand-built claims.

A full-text pool is a module of data and one call, `src/data/reasoning/ingestion-backfill-pool<N>-<area>-<date>.ts`:

- `additions`: per slice, the cohorts the pool adds (`bindings`, `claims` and `defeaters` start empty);
- `designs`: per contrast, `{ slice, population, intervention, comparator, comparatorKind, regimen }` (`PoolDesign`);
- `limits`: the limitation of each kind of reading, in plain words;
- `readings`: one tuple per result row, `[result, design, endpoint, limit, statement]`. Every `statement` must
  stand alone in the Claims viewer without opening the raw JSON: name the study or cohort (trial acronym or
  first author, omitting loose digits like publication years or numeric protocol suffixes absent from the cited
  quote because `gates.test.ts` checks every digit against the cited result), disease and clinical setting,
  treatment or regimen, and the exact verified figure and denominator with proper singular/plural agreement
  (`1 was`, never `1 were`). When a disposition count differs from the abstract (for example randomised versus
  mITT), state both populations plainly;
- `export const pool<N> = definePool({ pool: <N>, results: batch, additions, designs, limits, readings })`, with
  `prefix` when the readings leave off `p<N>-`, `complete: true` to fail on any `p<N>-` row left unread, and
  `rules` where the pool reads its rows differently from `DEFAULT_RULES`.

`definePool` (`src/data/reasoning/ingestion-pool.ts`) writes the binding, the claim and the `-limit` defeater for each
reading. Its `DEFAULT_RULES` make safety rows safety claims described by rate, every other row a randomised (or
subgroup) effect, and add a note for an unplanned subgroup, an exploratory or post hoc analysis, an interim or
immature result and a hazard ratio whose interval spans 1. A pool with descriptive rates, single-arm rows, prognostic
associations or effect modifiers overrides `kind`, `inference` or `applicability`; one with uncontrolled rows sets
`uncontrolled` so their defeater is open and says so. Override the rule; do not copy the loop. Then register the pool
with one line appended to `src/data/reasoning/ingestion-pools.ts`, which feeds both `paper-results.ts` (its results)
and `index.ts` (its records). Edit neither of those two files for a pool: every parallel round conflicted on them.

Before reading a slice file or schema source, inspect it through `scripts/reasoning/pool-kit.ts`:

```
npx tsx scripts/reasoning/pool-kit.ts                                      # pool guide, examples and registration line
npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect [--field effectTime]  # input fields or nested schema
npx tsx scripts/reasoning/pool-kit.ts --slice metastatic-nsclc [--match flaura]    # slice keys, presets, cohorts, arms
npx tsx scripts/reasoning/pool-kit.ts --help                               # options (--kind, --field, --slice repeatable)
```

A pool module may not read `paperResults` when it is imported, because `paper-results.ts` imports the registry;
`definePool` reads them only when `index.ts` first appends the pool. Older pools wire themselves in `index.ts` and
list their results in `paper-results.ts`; leave them where they are, since order can change what a slice holds.
`npx tsx scripts/reasoning/ingestion-identity.ts` fingerprints the built graph and results: a change to the
generator or to the registration must leave every line identical at base and head. The coordinator’s `npx tsx scripts/reasoning/lint.ts` lists what each claim still owes (applicability notes for every gap
between the claim's population and the result's); the target is "0 owed". A dimension the situation vocabulary
cannot express (a PD-L1 score below 1, for one) is a reason to leave a result unbound, not to bend the binding.

For a standalone backfill outside a pool, register the results in the `batches` array of
`src/data/paper-results.ts` and the wiring with `extend()` in `src/data/reasoning/index.ts`.

### 5. Run the gates, on Modal

**Assigned pool.** Run `check-results.ts <file>` and `fulltext-digest.ts --check-batch <file>` locally first.
[Review result labels](ingestion/README.md#review-result-labels) on Modal after registration.
Use space-separated PMIDs with results for the reviews job. Skip that job if there are none.
Then run only these jobs in one Modal batch, with a second batch only for fixes. Add an audit for each PMID.
Copy the supplied file into your worktree under `scripts/` so the runner includes it in the overlay. Remove
your temporary copy before committing. Omit `--baseline-json` if no file was supplied. Never rerun the base.
For supplement quotes follow the strict local verification procedure in [the pool brief](ingestion/POOL-BRIEF.md).

```sh
uv run --script $R run --worktree "$PWD" --label "pool <id>" \
  --cmd "reviews=npx tsx scripts/check-paper-result-reviews.ts <pmids> && npx tsx scripts/check-paper-result-reviews.ts --unanswered <pmids>" \
  --cmd "validate=npm run validate && npm run typecheck" \
  --cmd "spans=npx tsx scripts/reasoning/verify-fulltext-spans.ts --pmid <pmid,pmid> --strict --json --cloud-first --no-supplement" \
  --cmd "audit=npx tsx scripts/reasoning/ingestion-audit.ts --paper <pmid> --baseline-json scripts/wave-<base>.json" \
  --cmd "tests=npx vitest run src/lib/reasoning/gates.test.ts"
```

The narrow Vitest command applies to an assigned results batch, its pool module and its registration.
For changes to schema, Ask, spike sources or other shared code, also run the affected tests immediately.
On retry, keep the receipts for passing jobs with unchanged inputs. Retry missing and failed checks.
A result edit requires all pool jobs again. A transient source outage alone requires only the span job.
Always verify the final data. Release checks are unchanged.

**Coordinator.** Run the corpus checks once on the integrated wave. Compare failure IDs and counts with
the shared baseline. Investigate unknowns centrally and keep failed gates visible. For standalone work,
run both sets of checks.

```sh
uv run --script $R run --worktree "$PWD" --label "integrated evaluation" \
  --cmd "lint=npx tsx scripts/reasoning/lint.ts" \
  --cmd "lineage=npx tsx scripts/reasoning/trace-lineage.ts --audit" \
  --cmd "fresh=npx tsx scripts/reasoning/check-freshness-ratchet.ts --strict-all-fields" \
  --cmd "eval=npx tsx scripts/reasoning/eval.ts --strict --trace" \
  --cmd "vignettes=npx tsx scripts/reasoning/eval-vignettes.ts --strict" \
  --cmd "span-ledger=npx tsx scripts/reasoning/verify-spans.ts --check" \
  --cmd "consistency=npx tsx scripts/reasoning/eval-corpus-consistency.ts --check"
uv run --script $R run --worktree "$PWD" --gates validate,typecheck,lint
uv run --script $R run --worktree "$PWD" --cmd "t=npx vitest run src/lib/paper-result.test.ts src/lib/reasoning/ask-reasoning.test.ts scripts/audit.test.ts \
  src/lib/tone.test.ts src/lib/corpus-rules.test.ts \
  src/data/paper-identity.test.ts src/data/orphans.test.ts src/lib/reasoning/eval-v4-surfaces-stress.test.ts src/lib/reasoning/eval-v<newest>.test.ts"
```

Give each check its own `--cmd`. A job reports only the exit of its command line, so `a && b` never runs `b`
when `a` fails: in Wave 77 Pool 441 one stale span receipt (`verify-spans.ts --check`) hid the corpus consistency
eval, and the worker reported the failure as pre-existing. When the span ledger says a span has changed since it
was checked, confirm the new span against the source and run the `--pmid <id,id> --write` command it prints.

Review the integrated wave with `npx tsx scripts/reasoning/wave-review.ts --last 4` or `--wave <id> --json`.
The report uses recorded workers, drops superseded observations of the same revision, and excludes rescues
and ambiguous multi-revision pools. Unverified results get no credit. Spend needs a complete set of local
Modal summaries for the branch. Compare estimated cost and failed jobs per pool against the previous wave.
Wave 53–56 traces showed 21 worker Vitest jobs costing an estimated $0.384 total. Their sole test failure
was an unsupported claim number in `gates.test.ts`. Keep that check per pool, plus the local result checks,
strict spans, audits and validation. Run the three broader files once together on the merged data.
Measure savings from new traces before assuming file counts predict cost.

Briefs have named scripts that do not exist. The real names are `trace-lineage.ts --audit`, `audit-contradictions.ts`,
`check-freshness-ratchet.ts --strict-all-fields` and `eval-multicancer-specialty.ts`; list `scripts/reasoning` before
running a name you were given. `ask-reasoning.test.ts` is on the list because a new result can change which claim Ask
puts first.

Run the integrated evaluation once per wave. With `--strict`, any failed check exits nonzero, even when the rounded
score is 100%. `--trace` writes each check's start and finish to stderr with its duration in milliseconds on finish.
To investigate a failure, append `--only pat-drug-os-safety,v4-e2e-free-text-numbers` with the relevant check IDs.
The resulting scores cover only the selected checks. Keep the full run as the wave's record.

What each must say: `verify-fulltext-spans.ts` reports every non-abstract span as `matched-*` (a figure or appendix
span is a lead, never a verified quote); `check-results.ts` clean (with no argument it checks the whole corpus); `lint.ts` "0 owed";
`trace-lineage.ts --audit` exits 0, since it exits 1 on any broken hop from a card to a raw source;
`check-freshness-ratchet.ts` exits 0 only when no trial summary is stale or mixed; `eval-vignettes.ts --strict`
fails on known gaps as well as on regressions. Include the worker audit’s before and after scores in the pull request.

With no filenames, `check-results.ts` audits every raw `*paper-results*.json` file in `src/data` and checks IDs
across files. It exits nonzero for an empty audit. Record both the file count and schema-valid row count.
Raw-file findings include missing fields and repeated IDs that the corpus assembler may resolve when loading
older batches. Check the assembled graph separately before attributing these findings to published records.
Run the same command with the changed filenames to isolate the batch. Preserve both outcomes.

### Coordinator checks before integration

- No orphan paper. A new paper record needs an inbound link, usually the trial's or the cancer's `keyPapers`;
  `src/data/orphans.test.ts` fails when orphans rise above `src/data/orphans-floor.json`.
- Every new PubMed id is in `src/data/paper-ids.json`. Refresh it with `npx tsx scripts/paper-ids.ts` on Modal and
  pull the file back; `src/data/paper-identity.test.ts` fails when a record's DOI disagrees with the DOI PubMed holds
  for its PubMed id.
- No unsourced digit in an option label, an option summary, a defeater statement or an input label. The
  `v4-e2e-free-text-numbers` probe (`src/lib/reasoning/eval-v4-surfaces-stress.test.ts`) accepts a figure only if a
  cited result carries it, it is a year of a cut, or it is part of a name. Spell out what no result carries.
- The freshness ratchet at 0 stale and 0 mixed: a trial summary that still prints an earlier cut's figure fails.
- `src/lib/tone.test.ts` and `src/lib/corpus-rules.test.ts`: no em or en dash anywhere rendered, paper summaries
  included (write "to" for a range), and no trial or endpoint abbreviation in a `tldr` that the glossary does not
  define.
- Upload verified result-bearing papers to Convex `explorerArticles` (PMC JATS XML, OA PDF, and parsed full text) at
  Coordinator batch landing, right after the combined Modal verification batch passes and the batch lands on `main`:
  ```sh
  bun run packages/convex-mirror/src/article-backfill.ts \
    --config packages/convex-mirror/.convex/onco-cloud.json \
    --allow-remote \
    --pool-bundles src/data/pool-bundles/pool-<N>.json,... \
    --pmids <result-pmid-1>,<result-pmid-2>,...
  ```
  Run this only from the Coordinator (never inside pool-worker sandboxes, so mirror write credentials stay out of worker
  environments). Exclude `--no-cancer-results` and `--dropped` papers; `"extracted"` scope rejects any PMID without
  `paperResults` rows. If it prints only "Check CLI arguments, extracted PMIDs, configuration..." (errors are hidden on
  purpose), first check that `.convex-edition` matches `convex-edition.lock.json`: after the lock moves to a new
  edition, run `npm run -s convex:materialize` and retry. Without `--pmids`, passing `--pool-bundles
  src/data/pool-bundles` backfills any remaining uncached result-bearing papers (`--only-missing` defaults to `true`).

- Promoting a bundle's evidence rows to Convex (`packages/convex-mirror/src/pool-promote.ts --bundle FILE --apply`) checks, from one
  read of the live store, that the papers and slices the bundle writes to are what the pinned edition held (same rows, positions and
  revisions) and that no other paper uses a result id it writes. It refuses with what moved named. Separate invocations proceed only
  if their placements are independent: different PMIDs alone do not ensure that, because new entities and slices share global
  positions and papers can share a slice. Put bundles whose additions overlap in one invocation (several `--bundle` arguments share one
  placement and one promotion). A second bundle on the same paper needs an edition that already holds the first: cut and materialize the sequence the first bundle printed (its changeset is named so the edition readers resolve it), then place the next bundle from that edition. `plan-pool`
  refuses a plan that adds a result, and a field it adds to an existing result leaves the whole store unable to reconstruct until
  the owner is rewritten, so route additions and shape changes through bundles. See
  [Applying a pool bundle](convex/OPERATIONS.md#applying-a-pool-bundle).

## Running ingestion in parallel, and auditing what it cost

A wave of pools is planned, briefed, recorded and reported through `scripts/reasoning/ingestion-ledger.ts`, which
appends to `docs/ingestion/ledger.jsonl`. The ledger is the audit trail: which pool was given which papers, what each
pool cost in tokens, tool calls, failed commands and Modal runs, what it added, and which duplicates were dropped.

```
L=scripts/reasoning/ingestion-ledger.ts
# 1. On a clean wave base, generate both files once in the same Modal job.
BASE=$(git rev-parse HEAD)
uv run --script $R run --worktree "$PWD" \
  --cmd "wave=npx tsx scripts/reasoning/wave-baseline.ts --base $BASE --out base.json --queue-out queue.json" \
  --pull base.json --pull queue.json
# Set WAVE_DIR to the trace's pulled/wave directory. Omit --write for a dry run.
npx tsx "$L" plan --wave <id> --pools <new-pool-ids> --per 2 --base "$BASE" \
  --candidates "$WAVE_DIR/queue.json" --baseline-json "$WAVE_DIR/base.json" --model <model> --effort <level> --write
# 2. Brief each pool with exactly the text plan printed (docs/ingestion/POOL-BRIEF.md, filled in).
# 3. When a pool finishes, record what it cost and added (Codex rollout, Claude Code or Antigravity transcript, Modal traces, git diff):
npx tsx $L record --pool <pool> --branch <branch> --commit <sha> --write
# 4. At merge, note the commit that landed and any duplicate PMIDs thrown away:
npx tsx $L merge --pool <pool> --commit <integration sha> --dropped <pmid,...> --write
# 5. Report, and put the table in the milestone changelog:
npx tsx $L report --wave <id>
```

Brief pools only with the text `plan` prints, and record and merge every pool before the wave's integration suite
runs. `scripts/reasoning/ingestion-ledger.test.ts` fails when a pool registered in
`src/data/reasoning/ingestion-pools.ts` has no assign, run or merge event, and `report` names those pools. Waves 75 to
77 (pools 433 to 441) were briefed by hand through `delegate_task` and merged without the ledger, and nothing failed.
If a wave has already merged without its events, rebuild them through the same commands with `--reconstructed --at
<original time>`. Take each time from a primary source: the delegation, the worker commit or the merge commit. Run
`plan` once per pool with `--pmids` and `--base`, and use `disposition --reason failed --branch --worktree` for an
attempt that produced no commit. These events carry `reconstructed` with the date they were rebuilt. They have no
`sources` or `briefHash`, so they get no verified-result credit.

The helper accepts `--known-json scripts/known.json` for previously recorded counts or failure IDs on that
base, for example `{"lint":0,"lineage":["example-id"]}`. Supply only public findings. Omitted checks are unknown.
The planner checks the snapshot’s base SHA before assigning papers and includes its path in each brief.
Keep the shared file outside git and accessible to each worker. The helper and `--candidates` use the same ranking.

`plan` deduplicates the queue and removes papers with a full-text result or an open assignment before any network
calls. It resolves batches of up to 200 IDs, checks article bodies in candidate order and stops when the wave is full.
Generate the queue with `--queue-out` so it checks the assembled corpus, including full-text results registered
directly in TypeScript. The local planner checks JSON batches and open assignments again. Manually supplied
PMIDs bypass the assembled check. Check their existing results with `--paper` before assigning them.
The queue uses the backfill ranking, followed by unextracted trial records, then observational and real-world
papers with no full-text results. Each of the latter two groups is ordered by inbound links and year.
The `observational` queue includes papers with abstract results. Check existing rows before extracting.
One full-text result can leave other endpoints uncovered. Use the yield audit to find those gaps. A failed provider request or missing PMC mapping does not establish that a paper has no public copy.

The planner checks the latest listed version in the PMC cloud archive first. Its stderr summary counts candidate
IDs, locally eligible IDs, IDs sent to the converter, bodies probed, cache hits and papers ready for assignment.
An assignment records the XML SHA-256 and counts of tables and listed supplements. Save the plan outside the checkout.
Use a single coordinator to assign unique pools and replace workers only when a slot opens.

The pool brief is short on purpose because whatever a worker prints is re-sent
on every later step. Send the brief without the planner’s `===== POOL … =====` separator.
The instructions come first so providers can cache the same prefix across pools. Only the final block
varies by pool, wave, base commit, papers and baseline. `briefHash` identifies the template before substitution,
so `report` keeps different versions separate.

In the first recorded wave (pools 177 to 187, December 2026) a pool used a median of 13.5 million
input tokens, 98.7 per cent of them cached, with peak context near the 258,000-token window, 455,000 input tokens per
result, and 5.5 per cent of commands failing; six PMIDs went to more than one pool. Those are the numbers to beat.
Compare each wave's `report` medians with the last wave on the same provider before changing the process again: `report`
splits medians by provider, because Codex, Claude Code and Antigravity count and spend tokens differently. For Claude Code
and Antigravity, `input` counts cache reads (and cache writes where reported) as well as fresh input, so all providers share
one definition of input tokens.

### Reopening an excluded paper

`plan` never assigns a paper the ledger has excluded: a merge that lists it under `noCancerResults`, or a
`disposition`. When a later audit finds original results in such a paper, do not edit or delete that event.
Append a `reopen` event after it:

```json
{"event":"reopen","at":"…","pool":"741","pmid":"33398162","exclusion":{"event":"merge","commit":"<merge commit>"},"reason":"…","audit":"audit/B2.md"}
```

`pool` is the pool that excluded the paper, and `exclusion` names that event: the merge commit, or the disposition's
`at` time. `reason` says in one line what the audit found and `audit` names the report. Both are public, so keep local
paths and account details out of them. The ledger stays append-only.

The rule is read in file order, not by `at`, because a reconstructed event keeps its original time:

- A paper is assignable again once a `reopen` follows its latest exclusion. It then goes through the usual `plan`,
  `record` and `merge`, and `report` does not count its earlier pool as a duplicate assignment.
- A later `merge --no-cancer-results` or `disposition` for the same paper blocks it again. A second reopen can lift that.
- `merge --dropped` is not an exclusion. It means another pool holds the paper.
- `audit-ingestion-traces.ts` shows the original pool's row as `reopened`. The new pool has its own row.

```sh
# Dry run (the default): prints the events and changes nothing.
npx tsx $L reopen --pmids 33398162,36923281 --reason "Audit found original results" --audit audit/B2.md
# Different reasons or reports per paper: a JSON list of { pmid, reason?, audit? }, with --reason and --audit as defaults.
npx tsx $L reopen --entries reopen.json
# Append, one event per paper. All of them, or none.
npx tsx $L reopen --entries reopen.json --apply
```

`reopen` uses `--apply` and rejects `--write`. It refuses every paper, and appends nothing, if any paper has no current
exclusion (including one already reopened), has an unmerged assignment, already has full-text or abstract results, or
is listed twice. The pool and the exclusion come from the ledger. Do not supply them. `--reconstructed --at` works as
for the other commands. The Convex ledger format (`packages/convex-mirror/convex/ledgerFormat.js`) accepts the
event, so deploy the Convex functions before `--apply` or `drain` cannot mirror it.

### Mirroring the ledger and switching coordinators

The ingestion ledger still defaults to the file `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`); switching ledger authority to Convex waits on the owner decision tracked in [Cutover status](convex/CUTOVER.md).
Use the mirror's existing loopback-only `packages/convex-mirror/.convex/onco-local.json` or set both
`ONCO_MIRROR_SITE` and `ONCO_MIRROR_TOKEN` in the environment. Only the explicit environment pair can
select an approved HTTPS Convex site. Never put credentials in a brief, a command argument or the ledger.

From the repository root, seed a fresh deployment before planning. The import verifies the complete export,
preserves original JSONL bytes and refuses a divergent sequence. Repeating it is safe.

```sh
L=scripts/reasoning/ingestion-ledger.ts
npx tsx "$L" import --write --spans
npx tsx "$L" drain
npx tsx "$L" report --source convex --json
npx tsx "$L" parity
```

Every append writes the file first. With the mirror configured, a detached process sends queued events in
file order. The worktree's ignored `.convex/ledger-*/` queues are separate per site. The next append or
`drain` retries interrupted jobs. Drain each writing worktree before comparing. During file authority a
missing predecessor triggers a checked file import. If a job cannot be queued, repair the configuration,
repeat the import from the integrated ledger and run parity. Never reorder or overwrite divergent histories.
Each row uses SHA-256 of canonical JSON for identity and retains its original line and sequence for export.

When a batch of pool commits is cherry-picked onto `main`, every one after the first conflicts in `ledger.jsonl`,
because each pool appends at the end of the file. Resolve by keeping both sides in pick order and deleting only the
conflict marker lines. Then confirm that every line parses as JSON, that the diff against the base is additions only,
and that `ingestion-ledger.test.ts` passes before the combined Modal batch.

`record` sends the linked verifier checks with the queued event. For historical runs, `import --write --spans`
looks only for receipts named by the ledger digest under `~/.onco-modal/span-traces`. It verifies the checks
digest and count and reports missing receipts separately. Only result identifiers, locations, statuses, hashes
and run metadata enter `spanChecks`. Keep transcripts, raw verifier reports, account details and local paths private.

To try transactional planning during the comparison wave, add `--claim convex` to **every** coordinator's
`plan --write`. All must use the same deployment. File-only planners cannot see another worktree's reservations.
Dry runs reserve nothing. The planner synchronously reserves the whole wave before appending or printing briefs.
A conflict reserves nothing and requires replanning. A merge releases its pool's holds. A disposition releases
only the named papers, while the usual queue filter continues to exclude unresolved and deliberately excluded
papers. An optional `--lease-until` ISO timestamp with a time zone lets `expired` list overdue work for review.
Time alone never releases a reservation.

After a lost claim response or interrupted file write, check `pending --pool <id>` and the file before retrying.
If the exact reservation is already in the file, drain or re-import. Otherwise reconcile with the coordinator,
restore the missing line once in plan order and re-import before issuing briefs. Use an explicit disposition for
abandoned work. Pending reservations remain protected until reconciled.

After one full wave with no new duplicate assignments, run `parity` on the integrated file. It fails on different
report JSON or event bytes, including events a report omits. Only on the owner's go-ahead, set
`ONCO_LEDGER_SOURCE=convex` on every coordinator. This switches the ledger CLI's reads and makes transactional
planning automatic. Explicit reads fail if Convex is unavailable. Allow the detached drain to finish before
dependent operations. Use `report --source file` to compare. For an edition or rollback, pause writers, drain
all queues, check pending plans and run `npx tsx "$L" export > /tmp/ledger-export.jsonl`. Compare the export
with the file, reconcile any differences and restore the verified export before switching back to `file`.

The race test writes synthetic events. Run it **only on a disposable deployment**. From
`packages/convex-mirror` run `CONVEX_AGENT_MODE=anonymous npx convex dev --local-cloud-port 3410 --local-site-port 3411 --codegen disable --typecheck disable`.
Configure its own local mirror token, then from the root run
`ONCO_LEDGER_RACE=1 bun test packages/convex-mirror/src/mirror.test.ts`.
Use a separate clean deployment for parity.

### Counting verified results

Run the verifier in a separate Modal job named `spans` with `--cloud-first --strict --json --pmid <pmid,pmid>` (comma-separated, or repeat `--pmid`).
Strict mode fails for a missing paper or any unmatched quote. For supplements use the complete local check with
poppler as described in the pool brief. Keep the complete verifier JSON outside the repository.

`record` reads the latest JSON span log for the worker branch. Pass `--verification <path>` to use a complete
local check or a newer integration check. If a worker used a verifier predating quote hashes, run the current
verifier on the integrated batches and record again with that JSON. The most recent record for each pool wins.
A changed or added row counts when its PMID, PMCID, result ID, location, article hash and quote hash match a unique
successful check. A row with `contextHeader` also requires a unique `#contextHeader` receipt with the current
heading hash, location and a table match. Two verified spans count as one verified result. The verifier scans every paper-results JSON file so it includes upgrades in the original file.
Rows without graph IDs use file, PMID and array position to join the check to that exact batch. This locator
cannot be used as a graph ID. A source version change needs review. A match verifies the quotation, not its interpretation.

`report` excludes dropped papers from verified counts. Coverage is the percentage of assigned papers with at least
one retained verified result. Uncached input per verified result uses the worker's input less cache reads. If there
is no verification log or no verified result, the cost ratio is unknown. First-batch success counts the earliest
completed Modal run containing both a span check and a validation or typecheck job. Runs without such a batch stay
outside the denominator. The aggregate status includes every job in that batch. `firstBatchFailures` lists failed
job categories with exit codes when available. Keep corpus-wide evaluation separate from worker gates so an
interrupted evaluation cannot mask the extraction outcome. Run the evaluation against the integrated wave.
Compare providers separately and inspect low coverage alongside cost.

### The improvement loop

Use [worker calibration](ingestion/WORKER-CALIBRATION.md) to compare the requested and observed model and effort, separate work before and after verification, and evaluate alternatives against the same evidence.

Every delegated task is recorded, not only pools: `record --kind eval|fix|research|merge|coordinator --pool <task id>`.
Pools alone count towards the cost-per-result medians; the other kinds are listed so their cost is visible.

```
# after each task: where its tokens went
npx tsx $L diagnose --branch <branch>        # or --worktree <dir>, or --transcript <file.jsonl>
# once per milestone: one change to the process, named with the measure it should move
npx tsx $L improve --hypothesis "pool kit replaces source reads" --change <sha> --metric inputTokensPerResult --write
npx tsx $L report                            # each change with the medians of the pool runs before and after it
```

`diagnose` (`scripts/reasoning/agent-diagnose.ts`) charges each tool output for every model request that follows it,
because everything printed stays in context and is re-sent: a 6,000-token file read at step 3 of 100 costs 600,000
input tokens. It groups that cost by kind of call (reading files, searching, Modal, paper text, parsing XML by hand),
lists the largest single outputs and the files read more than once. `record` stores the shares by kind with the run.

The first diagnosis, of pool 180 (Codex) and the generator task (Claude), found the same thing on both providers:
about half of all context residency was source files read to learn the code, `src/lib/paper-result.ts` seven times in
one pool. `scripts/reasoning/pool-kit.ts` now prints what a pool needs from the code in about 4,000 tokens, generated
from the code so it cannot drift, and the pool brief says to read it instead. The next wave's `report` says whether
cost per result fell.

The report groups pools by when they received their assignments. A worker already running when a brief
changes stays in the earlier group, even if its verification is recorded again. For legacy runs with no
assignment the report uses the run timestamp. Check source coverage alongside cost per verified result.

## Rules this workflow does not relax

- A source that cannot be reached is a named gap on the page, never a plausible number.
- Quotations keep their authors' words.
- A paper record that cites a trial is the trial's report, secondary analysis or update, said in `studyRole`.
- If PubMed identifiers were found in material outside this repository, only the identifiers cross the line. They
  are public. Nothing else from the place they were found is copied here, and nothing about the place is recorded.
- The audit's floors are not lowered to make a test pass. If the measure is wrong, change what it counts and say why.

## The December 2026 pilot

*Status: completed. The workflow moved from this five-paper pilot into parallel waves recorded in `docs/ingestion/ledger.jsonl` (see [the ingestion folder index](ingestion/README.md)); the five pilot floors below remain enforced.*

Five public papers on triple-negative breast cancer went through the workflow: three backfills and two new
ingestions. The before and after scores, from `ingestion-audit.ts --paper`, are in the pull request description;
the floors they reached are held by `src/lib/reasoning/ingestion-yield.test.ts`. What remained below 100 is the
honest ceiling: abstract-only papers (I-SPY2, GeparSixto) do not state their time origins or harms; the ASCENT final
analysis gives no p-values for its intention-to-treat hazard ratios; a subgroup paper (KEYNOTE-522 Asia) is the
same trial as its global report, which the supersession check reads as another data cut and cannot tell apart.
