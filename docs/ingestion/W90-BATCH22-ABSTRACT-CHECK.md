# Wave 90 batch 22: separate pinned abstract check for five abstract-sourced rows

21 December 2026 PT. Pools 858 to 862 landed 229 extracted results. The ledger `verification.byPmid` credits 224. The other
five quote the abstract. `verify-fulltext-spans.ts` skips abstract-section rows in a full-text pool, so those logs carry no
primary check for them. This note is the separate check, run with the repository's own pinned abstract verifier.

**Outcome as landed: one of the five rows passed the strict check and four failed. None is credited. All five stay
unpromoted.** The four were then repaired on a branch and now pass (see Repair). No ledger event has been written, so
nothing is credited yet. The sections "Command and receipt" and "Per row" describe the landed rows before the repair.

An earlier version of this note said all five passed. That came from an ad hoc comparison that normalised dashes,
apostrophes and spaces before matching. The repository check is an exact substring match, so that note was wrong. It also
used hashes that are not the repository pins for 29678146.

## Command and receipt (landed rows, before the repair)

```sh
ONCO_POOL_OVERLAY=src/data/pool-bundles/pool-860.json,src/data/pool-bundles/pool-861.json,src/data/pool-bundles/pool-862.json \
npx tsx scripts/reasoning/verify-fulltext-spans.ts --abstract-only --trace \
  --pmid 29678146 --pmid 29880603 --pmid 29958037 \
  --pins 29678146:europepmc:41cc7d39ba9a74e552ceac2d6170e34827af8f30a46990dffb20f20640c0dbab,29880603:europepmc:12462392d110e2e64a5acbe081235586d4f534c49296c18fc2f2d8c19fb4683a,29958037:europepmc:f05087990f138360329c7884454fd000860a3bdeeee9e8399f71cb8e616b8d53
```

Result: 7 spans checked (5 primary quotes and 2 `context` quotes), 1 matched, 6 mismatched. Span receipt digest
`ee03aaeae18331a9f5e01f486df95e095973f83e919d9d7d3f2b1d89915f5764`, saved as a local trace under
`~/.onco-modal/span-traces`. `scripts/reasoning/abstract-source.ts --check-batch` on the same five rows gives the same
verdicts.

## Pins

Provider Europe PMC, fetched 21 December 2026 PT. The hash is the repository's SHA-256 of the abstract text as
`fetchAbstract` returns it.

| PMID | PMCID | Pin |
| --- | --- | --- |
| 29678146 | PMC5910584 | `europepmc:41cc7d39ba9a74e552ceac2d6170e34827af8f30a46990dffb20f20640c0dbab` |
| 29880603 | PMC6119145 | `europepmc:12462392d110e2e64a5acbe081235586d4f534c49296c18fc2f2d8c19fb4683a` |
| 29958037 | PMC6085180 | `europepmc:f05087990f138360329c7884454fd000860a3bdeeee9e8399f71cb8e616b8d53` |

## Per row

| Pool | Result id | Strict result | Exact reason |
| --- | --- | --- | --- |
| 860 | `29678146-tfrd-all-median` | mismatch | The quote has an en dash (U+2013) in "8.4–13.9"; the pinned abstract has a hyphen. |
| 860 | `29678146-tfrd-all-median#context` | mismatch | The context quote joins two separate passages with "…" (U+2026); the abstract has no such contiguous text. |
| 860 | `29678146-tfrd-all-hr` | mismatch | Same en dash as above. |
| 860 | `29678146-tfrd-all-hr#context` | mismatch | Same spliced context quote as above. |
| 861 | `29880603-orr-ibrutinib` | **matched-abstract** | Exact. "Overall response rate was 92% (125/136)." |
| 862 | `29958037-phq9-3m` | mismatch | The quote has a curly apostrophe (U+2019) in "Cohen’s d"; the pinned abstract has a straight one. |
| 862 | `29958037-phq9-6m` | mismatch | Same curly apostrophe. |

With dashes and apostrophes normalised, each of the five primary quotes and every number in the rows is printed in the
abstract. I did not run that normalised test on the two context quotes, which are spliced. It is a weaker test than the
repository check and does not earn credit.

## Repair (branch `t3/batch22-abstract-quote-repair`, not landed)

The four failing rows now quote one contiguous passage in the pinned Europe PMC abstract's own characters. Figures, arms
and meaning are unchanged.

- **`29678146-tfrd-all-median` and `-hr` (pool 860).** `source.text` is the abstract's sentence from "In cohort 1," through
  "(hazard ratio [HR], 1.05; 95% CI, 0.84-1.31)." with its hyphens, so the cohort is named in the quote. `context.text` is
  one passage naming both cohorts and the split of 375 recurrences into 160 (adjuvant S-1) and 215 (surgery only).
  **Flagged, evidence removed:** the old context also quoted "The median duration of follow-up from recurrence was 43.4
  months." That sentence is not in the abstract, so the 43.4 month `followUp` is not supported by these abstract-sourced
  rows and was removed from both. The figure may still be in the full text; restoring it needs a row that quotes it there.
- **`29958037-phq9-3m` and `-6m` (pool 862).** The curly apostrophe in "Cohen’s d" is now the abstract's straight one.
- **`29880603-orr-ibrutinib` (pool 861).** No change; it matched exactly.

Strict pinned verification of the repaired rows, one trace per pool (every span `matched-abstract`):

| Pool | PMID | Spans | Span receipt digest |
| --- | --- | ---: | --- |
| 860 | 29678146 | 4 of 4 | `1f5c316afdd9e8cbc37fe1cd2c208df0df58111f57cec69bac9c85632f06771b` |
| 861 | 29880603 | 1 of 1 | `5fc7698acdfedae4b95ce49f71262aba70f4906c53c51f9193c90aabe676e53f` |
| 862 | 29958037 | 2 of 2 | `fe264f3e5fe357774a79d1789fdc5c148f6ef399100977b622f83576395921f4` |

## Ledger tooling

`ingestion-ledger.ts record-abstract` now writes an additive run of kind `abstract-check` for the abstract rows of a pool
assigned from full text. It adds no results and no cost, leaves the original run and its receipt alone, refuses a paper
assigned from its abstract, and refuses a row an earlier abstract check at another revision already credited. Pins and
credited ids sit inside `verification`, so the Convex ledger format needs no change. A dry run against the real ledger
credits 2 rows for pool 860, 1 for 861 and 2 for 862: 5 in all, which would bring credit from 224 to 229 of 229 without
counting any result twice. Regression tests are in `ingestion-ledger.test.ts`.

## Still owed before any ledger event is written

1. Modal gates on the repaired bundles and the tooling (`typecheck`, `validate`, `reviews`, `gates`). Modal spend on 21
   December PT is above the $8 hold, so these wait for the hold to lift. A scoped local typecheck of the two changed files
   and a local `check-paper-result-reviews.ts` run on the three PMIDs both passed.
2. Landing the branch on `main`.
3. Running `record-abstract --write` for pools 860, 861 and 862 at the landed commit.

## Status

All five rows stay unpromoted. Nothing went to live Convex, no ledger event was written, and `verification.byPmid` is
unchanged, so the ledger still credits 224 of 229 until step 3.
