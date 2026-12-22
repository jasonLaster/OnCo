# Trial specs

A `ProtocolSpec` (and, where a claim supports one, a `DecisionGate`) for each trial record, written by script from the
ClinicalTrials.gov record and one linked paper. Nothing here writes to the edition. `DIR` is outside the repository;
keys come from `. ~/.onco-modal/backfill.env`.

```
node_modules/.bin/tsx scripts/trial-specs/census.ts   --work DIR   # strata of all trials, and the pilot draw
node_modules/.bin/tsx scripts/trial-specs/inputs.ts   --work DIR   # fetch registry records and open full text
node_modules/.bin/tsx scripts/trial-specs/extract.ts  --work DIR   # Mistral batch read; run again to collect
node_modules/.bin/tsx scripts/trial-specs/assemble.ts --work DIR   # deterministic gates, specs, DIR/items.json
node_modules/.bin/tsx scripts/trial-specs/grade.ts    --work DIR   # Sonnet 5.6 batch audit; run again to collect
```

`census.ts` draws a fixed number of trials per stratum in the order of a hash of the trial id. `BRIEF.md` is the
reader's brief. A value is kept only when `assemble.ts` finds its quote verbatim in the source, with its figures, and
nothing else in the same list item or sentence qualifies it.

Stop rule: P1 over 2% of audited values. One cause gets a gate and a rerun; a spread of causes stops the run.

Known schema limits: `origin` has no value for machine-read specs (they are written as `authored`), and
`authorityKind` has none for a non-randomized trial with several arms or for a registry-only observational study.
