# Backfilling structured paper fields

How OnCo fills structured fields from the [OnCo data schema](/docs/schema) on papers that are already published: a script prepares each paper, a low-cost model reads it once, checks drop what the paper cannot show, and a second model audits what is left. The pipeline lives in [the backfill scripts](https://github.com/jasonLaster/OnCo/tree/main/scripts/v3-backfill). Measurements on this page are from 22 December 2026.

## The pipeline

Each round works in one directory outside the repository.

| Step | Command | What it does |
| --- | --- | --- |
| Prepare | `prepare.ts --n N --work DIR --rank rank.json` | Picks open-access papers with results, downloads their full text and writes one input per paper |
| Read | `read.ts --work DIR --parallel 6` | One call per paper to Mistral 5 Flash at low reasoning effort, through Mistral's Batch API at half price (through Vercel AI Gateway when no Mistral key is set). Run it again to collect. Returns a paper map, field values, leads and extras |
| Check | `check.ts --work DIR --model mistral/mistral-5-flash --effort low` | Drops values whose quote or table cannot support them. Add `--write` to store the rest |
| Sample | `sample.ts --work DIR --all` | Lists every accepted value for audit |
| Audit | `audit.ts --work DIR` | Claude Sonnet 5.6 at medium effort grades each value against the paper, in a message batch. Run it again to collect |
| Reject | `check.ts … --write --audited claude-sonnet-5-6` | Leaves out every value graded as a serious error, or not graded |

`read.ts` uses `MISTRAL_API_KEY` when it is set and `AI_GATEWAY_API_KEY` otherwise. The Gateway has no batches for Mistral. `audit.ts` uses `ANTHROPIC_API_KEY` when it is set and the Gateway otherwise. Keys stay in the environment, never in the repository.

If `check.ts` reports unmatched arm headers, add `DIR/arms.json` mapping each printed column header to an arm, then run it again. A paper whose table has no treatment arms has nothing to map.

## Audit rules

A value is a serious error when it is wrong or sits on the wrong arm, analysis or variable. A common case is the whole cohort's follow-up, data cut or analysis set put on a subgroup or a safety analysis.

- Audit every accepted value until audited rounds show that sampling is enough.
- The reader never audits its own work.
- A missing grade is not a pass. If a batch request fails, its values are left out.
- If more than 2% of a round's values are serious errors and they come from one paper or one cause, leave them out, fix the check and continue. If they are spread across causes, or a published value is wrong, stop and ask the owner.

After the audit, run the repository gates, land the values and their provenance lines, and sync hosted content only after checking what else changed since the last sync.

## Running larger rounds

Make one large round rather than several at once. `prepare.ts` skips papers that are already published or already in its own work directory, so two rounds prepared side by side would pick the same papers. To split a round, give each one its own list with `--pmids`.

Reading runs in parallel with `--parallel`. Six at once has been tested; raise it in steps and watch for rate limits. Audit batches cost half the standard price and can take up to 24 hours, though the ones so far finished in minutes. Large rounds are split into several batches automatically.

## What has been measured

A pilot of 10 papers that had not been backfilled, with every value audited:

| Measure | Result |
| --- | --- |
| Quoted values accepted by the checks | 157 |
| Serious errors | 1 |
| Minor errors | 2 |
| Reading cost | $0.22 for the round |
| Reading time | 66 to 174 seconds a paper, about 5 minutes for the round |
| Audit cost | $0.20 for the round |

On the same 10 papers, Claude Sonnet 5.6 as the reader had 155 quoted values accepted. The two readers shared 124, so each found values the other missed. Neither figure says how many values the papers hold in total.

The batch auditor was also run on 107 values that had been graded before. It gave the same grade on 103, including all 21 serious errors. The other four it called minor where the earlier audit passed them.

## Limits

- Ten papers is a small pilot. The error rate on a large round is not yet known.
- The checks for follow-up were written from errors seen on an earlier ten-paper evaluation.
- Some checks drop values that may be right. The largest group in the pilot was a quote that does not name the analysis, mostly from one paper's data cutoff sentence. Sonnet lost the same number there.
- Image-only tables are not read.
