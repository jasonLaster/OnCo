# How Ask answers a question

There are two kinds of Ask, and they follow different rules:

- **The Explorer page, `onco.jlast.io/ask`, shows an answer written by an AI model.** It is a research prototype and no
  clinician has reviewed it. See [the model-written answer](#the-model-written-answer).
- **The CLI, the MCP `ask` tool and the `onco.cc/ask` page use no language model.** The rest of this guide describes them.

## The model-written answer

`POST /written-answer` on the hosted Convex deployment ([writtenAnswer.js](../packages/convex-mirror/convex/writtenAnswer.js))
runs the pipeline in [src/lib/written-answer](../src/lib/written-answer/generate.ts). The answer has four parts: what decides it,
what the evidence shows and does not show, what to do this week, and what to ask. It has at most 400 words, not counting
headings and citations. Claude Opus 5.6 searches and writes; a second pass with fresh eyes may only patch exact sentences; then the
citation check runs, with one repair.

**The rules that replace "no model text":**

- The page labels the answer model-written, a research prototype and not clinician-reviewed, above the first sentence.
- A program, not a model, looks up every PMID, trial number, label link, percentage, survival time, hazard ratio and
  interval in Europe PMC, PubMed Central, ClinicalTrials.gov or DailyMed ([verify.ts](../src/lib/written-answer/verify.ts)).
  The page marks each one it could not confirm. An answer that cites a study which does not exist or was retracted, or
  cites none, is not shown. The check shows that a number is in its source. It does not show that the advice is sound.
- The urgent-care notice is always on the page. A word list, not the model, puts it above the answer when the question
  mentions a sign such as fever or trouble breathing ([intake.ts](../src/lib/written-answer/intake.ts)).
- Computed outcome labels (`outcomeLabel`, `outcomeGrades`) stay off the page.
- The page tells people not to paste real charts or personal details. The server refuses a question over 700 characters, or
  one that looks as if it holds a name, a date, contact details, an ID number or text from a record.
- **Questions and answers are never stored or logged by OnCo.** The question travels in a request body, never in the address.
  Do not add a table field, a mutation argument, a log line or an analytics event that carries either. The model provider
  receives the question and may keep it for a limited time, and the page says so.

**Limits** ([limits.ts](../src/lib/written-answer/limits.ts)), all checked on the server before the paid API is called:

| Limit | Value | When it is reached |
| --- | --- | --- |
| Month | $50, UTC calendar month | No model is called. The page says so and shows OnCo's own records, matched without a model. |
| Day | $8 | The same |
| One visitor | 3 answers a day | The same. Counted by a keyed hash of the network address that changes daily |
| At once | 3 | The visitor is asked to try again in a few minutes |

Each run reserves $3 before its first call and settles at what the API reports. A run that crashes keeps its reservation, so
the total can only be overstated. A run stops itself before $2. When a run has no money left for more research, it writes from what it has already found.
It also stops researching after two and a half minutes and always ends within five, because some HTTP callers of Convex
wait no longer than that.

**To switch it off now:** `npx convex env set WRITTEN_ANSWERS_ENABLED off --prod` in `packages/convex-mirror`. Anything but
`on` is off, and unset is off. **To see the spend and cost per answer:** `npx convex run writtenAnswer:spend --prod`.
`AI_GATEWAY_API_KEY` pays for it. `WRITTEN_ANSWER_MODEL` overrides the model.

## The deterministic pipeline

This pipeline uses **no language model**. It searches OnCo records, selects passages and fills templates from
structured fields. Each answer sentence points to a record. When checking a figure, follow that citation
and read the population, endpoint, treatment group and time point together. A record in the list of
consulted sources may have supplied no sentence at all.

## What the build prepares

Convex is the source of truth for content, by the owner's decision of 16 December 2026. Git holds the
software and `convex-edition.lock.json`, which pins the edition a build reads. The switchover is not finished:
the public site builds from the content modules under `src/data/` unless `ONCO_CONTENT_SOURCE=convex-edition`
is set. [Cutover status](convex/CUTOVER.md) lists what has landed and what still waits.

The [build scripts](../package.json) create the entity files before the Ask indexes. Running
`scripts/build-api.ts` again clears the output directory, so rebuild the indexes afterwards.

- [ask-lexicon.ts](../src/lib/ask-lexicon.ts) supplies hand-written aliases keyed by record id.
  [ask-index-build.ts](../src/lib/ask-index-build.ts) combines them with names, brands, codes and
  other record fields. It includes curated pairs from the open benchmark and patient questions.
  [build-ask.ts](../scripts/build-ask.ts) writes `public/api/v1/ask-index.json`.
- [ask-index.ts](../src/lib/ask-index.ts) defines the compact format, derives aliases and handles
  encoding, decoding and the browser cache. The browser can resolve names before fetching full records.
- [ask-reasoning-build.ts](../src/lib/reasoning/ask-reasoning-build.ts) reduces the argument graph to
  matching terms and evidence summaries. [build-ask-reasoning.ts](../scripts/build-ask-reasoning.ts)
  writes `ask-reasoning.json`, plus `ask-reasoning/manifest.json` and files split by cancer.
  The browser can load the relevant parts without importing the graph.

## From question to answer

[ask-pipeline.ts](../src/lib/ask-pipeline.ts) runs `answerQuestion`. It receives the indexes, search
functions and a record loader. The browser reads `/api/v1/entities/<id>.json`.
[ask-harness.ts](../src/lib/ask-harness.ts) runs the same pipeline for tests and scripts, with a loader
that reads the graph directly. Keep the harness and the index builders out of client components.

1. **Identify the question and the records it names.** [ask-intent.ts](../src/lib/ask-intent.ts) uses
   ordered wording rules for intent. It matches the longest names and aliases, gives extra weight to the
   subject of the question and looks for a curated pair by token overlap or edit distance.
2. **Rank candidates.** [ask.ts](../src/lib/ask.ts) fuses word and concept search in `retrieveIds`.
   The pipeline ranks named entities and pair candidates by strength, kind and order. If no primary
   record emerges, it looks for agreement between the searches. A specific trial match can take priority.
   A reader's explicit choice pins the primary record.
3. **Load records, then follow links.** The pipeline reads the primary, other named records and retrieval
   candidates. It can check the first author or identify a pooled report. A second request fetches what
   the intent needs, such as a drug's target or the papers reporting a trial. It skips records already read.
4. **Compose cited sentences.** [ask-compose.ts](../src/lib/ask-compose.ts) tries an evidence grade or
   indication-specific approval where applicable, then the intent template. It can fall back to a
   definition or short orientation. When no template applies, `composeAnswer` in `ask.ts` scores sentences
   from the retrieved records. A weak match can carry a note asking the reader to check the chosen record.
5. **Check figures and disclosures.** Result templates can select reviewed rows directly. After composition,
   `supplementResults` checks the answer against the rows and linked reports. It restricts extra estimates,
   for example to keep an unrelated cohort's survival figure out of a general prognosis answer.
6. **Attach optional reasoning.** [ask-reasoning.ts](../src/lib/ask-reasoning.ts) matches the question and
   strongly named records, then adds available trial outcomes for the trials being answered. The separate
   card can show evidence grades, reasons for downgrades, unresolved objections, later data cuts, ongoing
   trials and whether options have been compared directly. The cited answer stands on its own.

### Which result belongs to the question

[ask-trial-results.ts](../src/lib/ask-trial-results.ts) looks for the requested endpoint in trial reports
and matches structured trial outcomes. Each selected report keeps its own population and citation.
[ask-safety.ts](../src/lib/ask-safety.ts) matches event names and checks attribution and grade within a
report. It uses reported counts and percentages without inferring one from the other.
[ask-paper-results.ts](../src/lib/ask-paper-results.ts) ranks and formats reviewed rows on a retrieved
paper. It keeps denominators with their rows and does no arithmetic on the estimates.

## When a paper gives two values

A [`sourceConflict`](../src/lib/paper-result.ts) keeps the other passage verbatim in `text`, identifies
its `location` and explains the disagreement in `note`. The selected reading stays in the result row.

For example, the [NALA trial card](../src/data/trials-subtypes-wave.ts) (line 556) uses **P = 0.2086**
for overall survival from the stratified log-rank test in Results. The abstract gives **P = 0.2098**.
The [reviewed row](../src/data/paper-results-fulltext-wave25-breast-2026-12.json) (lines 131 and 146 to 149)
records both readings. The [coverage map](evals/EVAL-COVERAGE-MAP.md#corpus-cross-surface-consistency)
links to the original publication.

There are two paths to disclosure. For legacy quotations, `recordFromEntity` in `ask.ts` builds
`record.conflicts` from matching figures and record caveats. For structured rows, Ask v4 carries
`record.rows` forward. A selected trial row can supply its note directly. After composition,
`resultConflicts` in `ask-paper-results.ts` checks the question and the words actually used, including
subgroup, time point and safety context. A related row can carry the disagreement even if its wording
differs. Ask can credit a linked paper for the disclosure and suppress a duplicate already stated.

[Consistency check C](../scripts/reasoning/eval-corpus-consistency.ts) (lines 1068 to 1095) checks both
channels using the paper's passages. A notice can be attached to a paper, available to Ask, or displayed
in a particular answer. To verify the last step, inspect the composed sentences and their citations.

## Checking a retrieval change

`npx tsx scripts/ask-recall.ts` measures the extractive path. It builds `namedLookup(searchDocs())`,
selects six records and calls `composeAnswer` directly ([lines 19 to 28](../scripts/ask-recall.ts)).
The full pipeline constructs its own lookup from Ask index entries in `ask-pipeline.ts:105`.
A new field wired into search documents and `namedLookup` can improve the script without reaching the
reader. For example, `target` is present in [search-index.ts](../src/lib/search-index.ts) at line 93 and
`ask.ts:455-458`. The pipeline passes kind, names, status, approvals and class there.

Check the compact index builder, encoding, decoding and pipeline lookup together. Compare the extractive
result with `npx vitest run src/lib/ask.test.ts` and inspect an answer through the harness. See the
[eval registry](evals/README.md) for commands and floors. Use development examples for debugging.

The other tests in `src/lib/` isolate approval dates (`ask-approval-date.test.ts`), browser caching
(`ask-index-client.test.ts`), figures (`ask-figures.test.ts`), reviewed rows and notices
(`ask-paper-results.test.ts`), reasoning cards (`ask-reasoning.test.ts`) and whether adding the reasoning
index leaves the answer text intact (`ask-pipeline.test.ts`).
