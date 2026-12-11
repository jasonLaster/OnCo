# Ingesting a paper, and measuring what it yielded

A paper can be in this corpus and still be mostly unread. One hazard ratio copied from an abstract makes the paper
look covered, and nothing about its overall survival, its harms, its subgroups, its clock or its later data cuts
reaches a page. This workflow has two halves: a procedure for ingesting a paper so that it yields as much as it
can, and an audit that scores every paper already here against that procedure so the thin ones can be found.

The skill that runs the procedure is `.claude/skills/ingest-oncology-article/SKILL.md`. This file is the reference
behind it.

## The audit

```
npx tsx scripts/reasoning/ingestion-audit.ts --summary          # corpus score, checklist coverage, debt, slices
npx tsx scripts/reasoning/ingestion-audit.ts --top-backfill 30  # where another read is worth most
npx tsx scripts/reasoning/ingestion-audit.ts --slice metastatic-tnbc
npx tsx scripts/reasoning/ingestion-audit.ts --paper 38422473   # one paper's scorecard, item by item
npx tsx scripts/reasoning/ingestion-audit.ts --json             # everything, for a script
```

The scoring lives in `src/lib/reasoning/ingestion-yield.ts` and is pure, so `ingestion-yield.test.ts` can feed it
small corpora. A paper scores 0 to 100: 70 per cent for what its extracted results contain, 30 per cent for whether
the results the checklist picked as load-bearing are wired into the argument graph.

The eight checklist items:

| Item | Full credit when |
| --- | --- |
| primary-efficacy | the primary efficacy result has an interval, a typed test and a verbatim source span |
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
ids come from ClinicalTrials.gov. Get the full text where it is open (Europe PMC `fullTextXML`, then PMC), and
keep the raw text: every figure is checked against it, not against a summary of it. If only the abstract can be
reached, say so on the record; an abstract-only paper does not report its time origins or its harms.

### 2. Deduplicate and check coverage

A paper is its DOI and its PubMed id; a trial is its registry id. Run `npm run dedupe` and search the corpus for the
PMID, the DOI and the NCT id. If a record exists, supplement it. Run `ingestion-audit.ts --paper <pmid>` to see what
is already extracted: the scorecard names what is missing. Write a new paper record only when none exists.

### 3. Extract for yield

Work down the checklist against the raw text. Every result is a `PaperResult` whose `source.text` is a verbatim
span, and every number in it must appear in that span or its context. In order:

1. The primary efficacy endpoint: effect, interval, test, the analysis it belongs to.
2. Overall survival, and the maturity of each analysis (final or interim, events, follow-up).
3. Grade 3 or higher events and discontinuations, per arm.
4. Subgroups, and an interaction test where the paper gives one. Where it only says the effect was consistent,
   record that as an effect-modification claim and say it has no test.
5. The clock: `timeOrigin` on every timed result. If the paper does not say, write `not-stated`. Never guess.
6. Cohorts with their sample sizes, contained in the trial's wider cohort.
7. Supersession: if a result replaces an earlier cut, say which one.

Add the results to a dated additive file such as `src/data/paper-results-backfill-2026-12.json` and register it in
`src/data/paper-results.ts`. Where the result already exists in an older file, give that result its id and fields in
place rather than writing a second copy. Run `npx tsx scripts/reasoning/check-results.ts <file>` until it is clean.

### 4. Wire it into the graph, and say what is not known

A result that no claim cites changes no page. For each paper: bind each citable result to a typed situation and
endpoint, cite it from a claim, and write a defeater wherever the paper itself, or the way it was analysed, limits
what the claim can say (a post hoc analysis, no alpha assigned, an interim cut, a small adaptive arm, a nested
population). The additions go in a dated module such as `src/data/reasoning/ingestion-backfill-2026-12.ts`, which
`src/data/reasoning/index.ts` appends to the slice it names, so a backfill never rewrites a slice's hand-built
claims. `npx tsx scripts/reasoning/lint.ts` lists what each claim still owes (applicability notes for every gap
between the claim's population and the result's); the target is "0 owed". A dimension the situation vocabulary
cannot express (a PD-L1 score below 1, for one) is a reason to leave a result unbound, not to bend the binding.

### 5. Run the gates

```
npx tsx scripts/reasoning/check-results.ts <file>
npx tsx scripts/reasoning/lint.ts
npx tsx scripts/reasoning/eval.ts
npm run validate && npm run typecheck && npm run lint
npx vitest run src/lib/reasoning/gates.test.ts src/lib/paper-result.test.ts src/lib/tone.test.ts scripts/audit.test.ts
```

Then run the audit on the paper again and keep its before and after in the pull request. The heavy gates are what
`onco-modal-runner` is for.

## Rules this workflow does not relax

- A source that cannot be reached is a named gap on the page, never a plausible number.
- Quotations keep their authors' words.
- A paper record that cites a trial is the trial's report, secondary analysis or update, said in `studyRole`.
- If PubMed identifiers were found in material outside this repository, only the identifiers cross the line. They
  are public. Nothing else from the place they were found is copied here, and nothing about the place is recorded.
- The audit's floors are not lowered to make a test pass. If the measure is wrong, change what it counts and say why.

## The December 2026 pilot

Five public papers on triple-negative breast cancer went through the workflow: three backfills and two new
ingestions. The before and after scores, from `ingestion-audit.ts --paper`, are in the pull request description;
the floors they reached are held by `src/lib/reasoning/ingestion-yield.test.ts`. What remained below 100 is the
honest ceiling: abstract-only papers (I-SPY2, GeparSixto) do not state their time origins or harms; the ASCENT final
analysis gives no p-values for its intention-to-treat hazard ratios; a subgroup paper (KEYNOTE-522 Asia) is the
same trial as its global report, which the supersession check reads as another data cut and cannot tell apart.
