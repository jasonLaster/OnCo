# Trial specs

A `ProtocolSpec` (and, where a claim supports one, a `DecisionGate`) for each trial record, written by script from the
ClinicalTrials.gov record and one linked paper. Nothing here writes to the edition. `DIR` is outside the repository;
keys come from `. ~/.onco-modal/backfill.env`.

```
node_modules/.bin/tsx scripts/trial-specs/census.ts   --work DIR   # strata of all trials, and the pilot draw
node_modules/.bin/tsx scripts/trial-specs/inputs.ts   --work DIR   # fetch registry records and open full text
node_modules/.bin/tsx scripts/trial-specs/extract.ts  --work DIR   # Mistral batch read; run again to collect
node_modules/.bin/tsx scripts/trial-specs/assemble.ts --work DIR   # code copy and gates, specs, DIR/items.json
node_modules/.bin/tsx scripts/trial-specs/grade.ts    --work DIR   # Sonnet 5.6 batch audit; run again to collect
```

`census.ts` draws a fixed number of trials per stratum in the order of a hash of the trial id. `BRIEF.md` is the
reader's brief.

- `limits.ts` copies each eligibility item whole, and a typed limit only when the item is that limit and nothing else
  speaks of it. A record whose criteria differ by cohort, arm, part or phase is left to the reader.
- `assemble.ts` keeps a reader's value only when its quote is verbatim in the source, with its figures, and nothing else
  in the same list item or sentence qualifies it.
- `narrows.ts` drops a reader's typed rule that carries less than its source says.
- `grade.ts` sends the auditor only what the values need. Every model-read value is audited; with
  `--aids ids.json --sample 0.1`, a code-copied value is audited for the listed trials and a sample of the rest.

Stop rule: P1 over 2% of audited values. One cause gets a gate and a rerun; a spread of causes stops the run. Write a
gate on one set of trials and measure it on another.

Known schema limits: `origin` has no value for machine-read specs (they are written as `authored`), and
`authorityKind` has none for a non-randomized trial with several arms or for a registry-only observational study.
