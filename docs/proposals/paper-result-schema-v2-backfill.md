# Paper result schema v2: the backfill

This plan follows the [reconciled design](paper-result-schema-v2-reconciled.md). It is cut into independent slices,
each sized for one agent, each with its scope, inputs, a verification command and a done criterion. The paper lists
are in [paper-result-schema-v2-backfill-slices.json](paper-result-schema-v2-backfill-slices.json).

The lists are a snapshot of `fork/main` at `cac30993c` on 18 December 2026. On that date 1,946 of 2,325 papers had
38,546 labels with no decision (Modal trace `20261218-105558-t3-reconcile-paper-result-schema-v2-modal-1666`):

- 28,833 endpoints without an id;
- 7,644 measured strata with no biomarker link;
- 1,969 group labels in papers whose arms no record holds;
- 78 assigned groups whose label names no arm;
- 10 pairs of labels that may be the same group;
- 12 endpoint labels that name two outcomes.

Pools keep adding results, so a paper can gain open labels after its slice is done. New papers are slice N1's job.

## Rules for every slice

- Work in your own worktree on the latest `fork/main` and land by fast-forward, as [AGENTS.md](../../AGENTS.md) says.
- Never invent or "fix" a figure. Resolve a PubMed or PMC id with Europe PMC before reading the paper. Quote
  `evidence` verbatim from the article, abstract or registry record it names.
- A review decision changes registry links only. It never edits a result, a number or a quote. A result that looks
  wrong goes to slice Q1's list, or is fixed in version 1 with the source checked, following
  [record guidance](../ops/AGENT-WORKFLOWS.md#records).
- `unsure` is always allowed and needs a note saying what the article leaves unclear. Use it rather than guess.
- Run the checker, the migration and tests on Modal with the `onco-modal-runner` skill. Name the test files; never
  run a whole Vitest suite.
- Commit subjects are public. Write them plainly.

The decision rules are `PaperReviewSchema`, `CANONICAL_ENDPOINTS` and `GROUP_CHARACTERISTICS` in
`src/lib/paper-result-v2.ts`. The 11 December proposal explains them under "Review decisions"
(`git show fb0bba081:docs/proposals/paper-result-schema-v2.md`). The 295 files in `src/data/paper-result-reviews/`
are worked examples.

## Slices

| Slice | What | Depends on |
| --- | --- | --- |
| R01 to R109 | Review decisions for 1,925 papers, by area | None |
| D1 | Re-decide the 17 decisions that no longer apply | None |
| T1 | Check 24 papers' trial links | None |
| Q1 | Check 10 papers' questioned results | None |
| V1 | Verify every review file's evidence against the article | None; rerun after R slices land |
| E1 | Extend the canonical endpoint list | None; R slices can run before or after |
| I1 | Remove the interval allowance from the number gate | The interval-scale audit |
| G1 | The reasoning graph reads version 2 | None |
| C1 | Deploy the Convex functions that accept an interval `scale` | None; before any edition carries `scale` |
| C2 | Key unnamed results by content id in Convex | C1, G1 |
| N1 | New papers come with a review file | None |

### R01 to R109: review decisions by area

Each R slice holds at most 30 papers and about 300 units of work. A unit is one undecided group question or two
undecided endpoints; a paper larger than that has a slice of its own. Papers in D1, T1 and Q1 are left out. Areas come
from each paper's first cancer, or else from the name of its first results file.

| Area | Slices | Papers | Group questions | Endpoints without an id |
| --- | --- | ---: | ---: | ---: |
| Breast | R01 to R22 | 342 | 2,546 | 5,297 |
| Thoracic | R23 to R29 | 144 | 497 | 1,685 |
| Gynaecological | R30 to R43 | 181 | 1,631 | 3,372 |
| Genitourinary | R44 to R53 | 220 | 766 | 2,287 |
| Gastrointestinal | R54 to R65 | 247 | 988 | 3,252 |
| Haematological | R66 to R74 | 233 | 523 | 2,346 |
| Central nervous system | R75 to R78 | 88 | 207 | 1,475 |
| Skin | R79 to R82 | 87 | 246 | 752 |
| Head, neck and endocrine | R83 to R86 | 71 | 278 | 1,323 |
| Sarcoma and paediatric | R87 to R88 | 51 | 125 | 462 |
| Other or not yet assigned | R89 to R109 | 261 | 1,833 | 6,421 |

**Scope.** The papers listed under the slice's id. 65 of them were reviewed on 11 December and have gained labels
since. Add decisions to those files and leave the existing decisions alone.

**Inputs.**

- `npx tsx scripts/check-paper-result-reviews.ts --open <pmid>` for each paper. It lists the arms on record, linked
  trials, the paper's biomarkers, every group, the open questions with candidates, and endpoints without an id.
- The article: Europe PMC full text when the paper is open access, else its abstract. Resolve the PMCID through
  Europe PMC; many pool registrations also record the PMCID and a hash of the text they read.
- The rules and examples above.

**Work.** Write or extend `src/data/paper-result-reviews/<pmid>.json` for each paper:

- one decision for every label in an open question;
- one decision for every endpoint without an id. `none` for an outcome the canonical list does not name;
  `canonical` with the article's definition as evidence when it does.

After adding a review file, run `npx tsx scripts/build-paper-result-review-index.ts`, which lists it in
`src/data/paper-result-reviews/index.ts`; the checker fails until it is listed. If the index conflicts in a rebase,
take either side and run the script again.

**Verify** (on Modal; replace `R07` with the slice's id):

```sh
R=~/.claude/skills/onco-modal-runner/scripts/onco_modal.py
uv run --script $R run --worktree "$PWD" \
  --cmd "check=npx tsx scripts/check-paper-result-reviews.ts --slice R07 && npx tsx scripts/check-paper-result-reviews.ts --unanswered --slice R07" \
  --cmd "t=npx vitest run scripts/migrate-paper-results-v2.test.ts"
```

**Done** when the first command prints "Every review file checks.", the second prints "Every question and endpoint
has a decision.", the test passes, and every `arm`, `same-as` and `canonical` decision's evidence can be found word
for word in the article. Until V1 lands, check the evidence by searching the article text yourself.

### D1: re-decide the dropped decisions

**Scope.** 33610123, 33872070, 38745967, 41037308 and 42291245: the five papers whose 17 decisions no longer apply
because their labels changed. The table in the [reconciled design](paper-result-schema-v2-reconciled.md#review-decisions-carried-forward)
gives each old label, its decision and what replaced it. 33872070 and 42291245 have no review file now.

**Inputs.** As for an R slice, plus that table. Treat the old decisions as leads, not answers. 42291245 is now read from
the published iScience article (PMC13264094), not the preprint the old decisions quoted.

**Work, verify and done.** As for an R slice, with `--slice D1`.

### T1: trial links

**Scope.** 24 papers. On 11 December the reviewers found eight that may be linked to the wrong trial:

- 25092775 (CALGB 40603) and 32278621 (KEYNOTE-173), both linked to KEYNOTE-522;
- 38246194 (KEYNOTE-942), linked to INTerpath-001;
- 39972124 and 37165196, which report NCT04161755 but are linked to another trial;
- 27384348, an observational cohort linked to the DYNAMIC trial;
- 26115797 (ICON7), linked to a record that combines GOG-0218 and ICON7;
- 42545411 (I-SPY2.0), linked to I-SPY2.2.

On 18 December, 18 papers had a linked trial whose arms no label names (`trial-arms-unmatched`). Two of them are on the
list above. None of these links has been checked since 11 December. Check each before changing it.

**Inputs.** `--open` for each paper (linked trials and their arms); the registry ids and trial names the article
prints; the ClinicalTrials.gov record for each registry id; [duplicate records](../DUPLICATE-RECORDS.md) and
[record guidance](../ops/AGENT-WORKFLOWS.md#records).

**Work.** For each paper, establish which trial it reports from the registry id or trial name the article prints.

- If the link is wrong, correct it in the paper's record.
- If the link is right but the arms carry other names, decide the groups as arms in the review file.
- If the trial record holds no arms, add them from the registry, with the registry as source.

Then decide the papers' other open labels, as in an R slice.

**Verify.**

```sh
npx tsx scripts/check-paper-result-reviews.ts --slice T1
npx tsx scripts/check-paper-result-reviews.ts --unanswered --slice T1
npx tsx scripts/migrate-paper-results-v2.ts --papers /repo/papers.jsonl > /dev/null
node -e 'const ids = new Set(require("./docs/proposals/paper-result-schema-v2-backfill-slices.json").slices.find(s => s.id === "T1").pmids); for (const l of require("fs").readFileSync("/repo/papers.jsonl", "utf8").trim().split("\n")) { const p = JSON.parse(l); if (ids.has(p.pmid) && p.issues["trial-arms-unmatched"]) console.log(p.pmid); }'
```

Also run `npm run -s validate` and the tests for each record file changed (`npx vitest related <files>`).

**Done** when both checker commands print their success lines, the last command prints no PMID, `validate` passes,
and the commit message names each paper's trial with the registry id that settles it.

### Q1: questioned results

**Scope.** Ten papers whose stored results the 11 December reviewers questioned. Check each against the article
before acting. Some may have been fixed since; `git log -S` on the result's quote shows it.

- 39255537: the two medians may be in the wrong groups against Figure 4's print order.
- 28734759: 12 deaths or 23.
- 40160974.
- 36627285: the endpoint does not match the quote.
- 34764486: labelled adverse events; the quote is about deaths.
- 41115454, 39266535 and 38129136: a label misdescribes its result.
- 29378733: the odds ratio 0.14 lies outside its own interval, 0.32 to 0.64. The sentence prints both, so compare it
  with the abstract and the tables before deciding the paper is inconsistent.
- 34253579: three odds ratios compare two groups but say `single-group`.

**Inputs.** The article text, the results files holding each paper (search `src/data` for the PMID), and the 11
December proposal's findings section.

**Work.** Fix a stored result only from the article's own words and numbers, in version 1, with its quote exact. Where
the article itself disagrees with itself, keep its words and say so in the result's context. Decide each paper's open
labels as in an R slice.

**Verify.**

```sh
npx tsx scripts/check-paper-result-reviews.ts --unanswered --slice Q1
npx vitest run src/lib/paper-result.test.ts scripts/migrate-paper-results-v2.test.ts
```

Also run the tests for each results file changed.

**Done** when the checker prints its success line, the tests pass, and the commit message gives, for each of the ten,
the fix with the article location that supports it, or why the stored result stands.

### V1: verify review evidence

**Scope.** Every decision with `evidence` in `src/data/paper-result-reviews/`: 3,307 decisions in 295 files today,
more as R slices land. The 11 December decisions were made by language-model agents and only spot-checked.

**Inputs.** The review files; each paper's article text, fetched and normalised the way
`scripts/reasoning/verify-fulltext-spans.ts` fetches and normalises it.

**Work.** Write `scripts/verify-paper-result-review-evidence.ts`. It reports each decision's evidence as found
verbatim (after whitespace normalisation only), not found, or no text available. Correct each not-found decision by
quoting the article's own words, or turn it into `unsure` with a note. Never reword evidence to make it match.

**Verify.** `npx tsx scripts/verify-paper-result-review-evidence.ts --json > /repo/evidence.json` on Modal, pulled back.
Add a test for the script's matching rules.

**Done** when the report has no not-found decisions, papers with no text available are listed by PMID in the commit
message, and `npx tsx scripts/check-paper-result-reviews.ts` prints "Every review file checks."

### E1: extend the canonical endpoint list

**Scope.** `CANONICAL_ENDPOINTS` and its parser in `src/lib/paper-result-v2.ts` and
`src/lib/paper-result-v2-migrate.ts`. The list covers time-to-event, response, death, recurrence and harm.
Patient-reported and biomarker endpoints get no id, and measures of care received have none.

**Inputs.** `npx tsx scripts/migrate-paper-results-v2.ts --out /repo/v2.json` on Modal, pulled back. Count endpoint
labels without an id by their leading words to find the most common outcomes missing from the list.

**Work.** Add ids for outcomes that many papers name in the same words: a questionnaire's named scale, an assay's
named measure, a named measure of care. Every id needs a definition that says what it does not cover. A label gets an
id only when it begins with the outcome's name, as now. This stays within the owner's 18 December approval of
version 2 and changes no page.

**Verify.** `npx vitest run scripts/migrate-paper-results-v2.test.ts`, with a test for each new id that covers a match
and a near miss. Then the migration report.

**Done** when the tests pass and the commit message gives the canonical endpoint count before and after, from the
report.

### I1: remove the interval allowance

**Scope.** `reviewResultNumbers` in `src/lib/paper-result.ts`. It accepts a reported percentage's or landmark rate's
interval bound when the text prints that bound divided by 100. See [interval scale](paper-result-schema-v2-reconciled.md#interval-scale).

**Depends on** the interval-scale audit. That audit corrects each converted bound by restoring the printed digits and
setting `scale`.

**Work.** Remove the allowance. A result that then fails is a converted bound the audit missed: correct it by the
same procedure. Never restore the allowance or widen another one.

**Verify.** `npx vitest run src/lib/paper-result.test.ts src/lib/paper-result-interval-scale.test.ts scripts/migrate-paper-results-v2.test.ts`.

**Done** when the allowance is gone and these tests pass.

### G1: the reasoning graph reads version 2

**Scope.** A memoised `paperResultsV2()` beside `paperResults` that converts once, with the review files, and one
reader moved to it: `citableResults()` in `src/data/reasoning/index.ts`. Code that cannot read files, such as a
Convex function, needs the review files bundled, for example through a generated index.

**Work.** Add the accessor and a parity test: every binding resolves to the same paper, and the result it reaches
carries the same values. No rendered output changes.

**Verify.** The new parity test, `scripts/migrate-paper-results-v2.test.ts`, the reasoning tests for the files
changed, and typecheck on Modal. Inspect the smallest page that shows a bound result before and after.

**Done** when the tests pass and the page is unchanged.

**Landed** (18 December 2026). `paperResultIdsV2()` in `src/data/paper-result-ids-v2.ts` gives every paper's
version 2 result ids, and `paperResultsV2()` in `src/data/paper-results-v2.ts` every paper's version 2 document,
converted with its record and review file the first time it is read and kept. `citableResults()` takes its ids from
`paperResultIdsV2()` and still hands the graph the version 1 result. Ids are a function of the version 1 results
alone, so the graph's cold start neither converts the results it does not read nor loads the review files:
converting every paper took about 7 seconds on a 1-CPU Modal sandbox. Review files reach code that cannot read files
through `src/data/paper-result-reviews/index.ts`, generated by `scripts/build-paper-result-review-index.ts`. A review
decision that no longer applies converts the paper without its review and is listed by `paperResultsV2Problems()`,
which the parity test (`src/data/paper-results-v2.test.ts`) requires to be empty. For C2, `paperResultIdsV2()` gives
the content id of every unnamed result in the source corpus, and `resultIds` gives the same ids from any copy of a
paper's results. `scripts/reasoning/graph-build-time.ts` measures the graph's cold start.

### C1: Convex accepts an interval scale

**Scope.** The Convex functions in `packages/convex-mirror/convex/`, which validate result bodies with
`PaperResultSchema`.

**Work.** Deploy the functions built from current `fork/main` to the hosted deployment, with the credentials
[operating the Convex mirror](../convex/OPERATIONS.md#which-credentials-work) describes. Do it before any staged
edition carries an interval `scale`, or staging refuses those rows.

**Verify.** Stage one paper whose result carries `scale` against the deployment, and read it back through the
Explorer's query. Check the live build id.

**Done** when the row stages, reads back unchanged, and the deploy is recorded with its build id.

### C2: key unnamed results by content id

**Scope.** `packages/convex-mirror/src/edition-cutover.ts` and `explorer-sync.ts`, which key a result `PMID/id` when
it has a name and `PMID/@ordinal` when it has none.

**Work.** Key unnamed results `PMID/<content id>` using `resultIds` from `src/lib/paper-result-v2-migrate.ts`. Named
keys do not change. Retire every `@ordinal` key and put its content-id key in one staged edition. Update the tests
that pin `@ordinal` keys.

**Verify.** The convex-mirror tests that cover keys (`bun test` in `packages/convex-mirror`). A dry run of the staged
edition: as many puts as retires, equal to the number of unnamed results (10,227 on 18 December), and no named key
touched. After the deploy, a live query of three papers returns the same bodies under the new keys.

**Done** when the edition is live, the counts match, and a paper's results read back unchanged.

### N1: new papers come with a review file

**Scope.** The ingestion skill and the pool checks, so each pool decides its new papers' labels as it adds them.

**Work.** Add `check-paper-result-reviews.ts <pmids>` and `--unanswered <pmids>` to a pool's checks, and the review
step to the ingestion instructions. `docs/ingestion/POOL-BRIEF.md` is rendered and hashed by
`scripts/reasoning/ingestion-ledger.ts`, so a change to it must keep saved briefs replayable: read that script first.

**Verify.** One pool run end to end with the new step, and `scripts/reasoning/ingestion-ledger.test.ts`.

**Done** when the next pool lands with a review file for every paper it adds and both checker commands pass for them.
