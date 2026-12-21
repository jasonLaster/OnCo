# Wave 90 batch 22: separate pinned abstract check for five abstract-sourced rows

21 December 2026 PT. Pools 858 to 862 landed 229 extracted results. The ledger `verification.byPmid` credits 224. The other
five quote the abstract. `verify-fulltext-spans.ts` skips abstract-section rows in a full-text pool, so those logs carry no
primary check for them. This note is the separate check, run with the repository's own pinned abstract verifier. It changes
no result, no review and no ledger receipt, and it adds no ledger event.

**Outcome: one of the five rows passes the strict check and four fail. None is credited. All five stay unpromoted.**

An earlier version of this note said all five passed. That came from an ad hoc comparison that normalised dashes,
apostrophes and spaces before matching. The repository check is an exact substring match, so that note was wrong. It also
used hashes that are not the repository pins for 29678146.

## Command and receipt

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

## Blockers

1. **Four rows fail the strict check on punctuation and a spliced context quote.** Making them pass means changing
   `source.text` or `context.text` in landed rows, for example to the provider's hyphen and straight apostrophe, and either
   quoting one contiguous passage for `context` or dropping it. AGENTS.md says to preserve quotations exactly, so the pool
   owner or Coordinator should decide whether to match the provider's abstract text or to move these rows to a different
   source. Not changed here.
2. **The ledger cannot give mixed-source credit.** `verificationYield` in `scripts/reasoning/ingestion-ledger.ts` credits a
   row only when `assignment.sources[pmid].section` equals the row's section. These PMIDs were assigned as full text, so
   an abstract-section row gets no credit even with a matching check. `record()` also derives rows from a git diff of the
   result file, so recording these five again would count them in `resultsAdded` a second time. An additive receipt that
   preserves the original ones needs a tooling change, for example a run event of its own `kind` with zero results added
   that credits rows by the abstract pin. Not implemented, and no ledger event was written.
3. **Even the one passing row (`29880603-orr-ibrutinib`) is blocked by item 2.** It can be credited once the tooling
   supports it.

## Status

All five rows stay unpromoted. Nothing went to live Convex. `verification.byPmid` is unchanged, so the ledger still credits
224 of 229.
