# Trial readout watch

Phase 1 of the [impact engine](proposals/10x-trial-impact-engine.md) gives editors a list of source changes to verify. It never writes claims, figures, trial records, decision rankings or public pages. A match means a source merits a look. It says nothing about benefit, eligibility or whether a question has been answered.

## Run it

From the worktree root with dependencies installed, use Bun. The default command builds the inventory offline. The pilot also queries ClinicalTrials.gov, Europe PMC and PubMed.

```sh
bun scripts/reasoning/readout-watch/index.ts
bun scripts/reasoning/readout-watch/index.ts --scope pilot
```

Use `--dir` to isolate a comparison or start a fresh baseline. Keep that directory outside tracked files and public assets. A second run in the same directory compares against the previous successful readings. One writer holds `writer.lock` for the run. After a crash, check that its process has exited before clearing a leftover lock.

| Scope | Registrations at `947c1a5df` | Coverage |
| --- | ---: | --- |
| `inventory` | 763 | Build and validate the manifest only |
| `pilot` | 7 | OptimICE-pCR, SCARLET, PLANET, CARE1, HORIZON-01, STORM and DREAM3R |
| `questions` | 122 | All NCTs named in dated absence searches, including 64 without catalogue records |
| `daily` | 584 | Questions plus registrations behind option evidence, including enclosing cohorts |
| `weekly` | 763 | Daily set plus leads from open objections, with a fresh registry detail fetch for every study |

These sets overlap. The [manifest builder](../scripts/reasoning/readout-watch/manifest.ts) keeps each reason for inclusion, flags searches without NCTs and separates direct, premise and broader dependency paths. On the pinned graph, 87 tagged claims contain 132 mentions. Following all paths reaches 140 options in 46 models and 143 distinct model/situation keys. These are dependencies. Branches can overlap and do not count individual patients or changed decisions.

## Read and replay a run

The default directory is `.cache/readout-watch/`. Start with `latest.json`. Check `stale` before interpreting an empty `changes` list. Each failed source retains its last good reading, independent sources advance, and the command exits nonzero. A recording or replay failure stops checkpoint publication.

- `manifest.json` contains the graph hash, memberships, question links, coverage, cited PMIDs and [reviewed designs](../scripts/reasoning/readout-watch/targets.ts). Missing design fields remain unknown. Check the pinned registry version again when a design changes.
- `latest.json` lists changes in this run and groups all pending event IDs by registration, DOI or PMID. First readings queue existing posted results and publication leads separately from later changes. Two providers can produce two events for one paper.
- `state.json` contains source timestamps, last good records and event history with dispositions. Follow pending IDs here to see the original source, before and after values, and graph version. Phase 1 creates pending events only. It has no approval action.
- `runs/<timestamp>/` holds the selected input and prior checkpoint, raw responses, report and SHA-256 receipts. Every scan replays offline before advancing state. Keep the entire run directory for later reproduction with the same code and dependencies. The receipts check integrity against the saved hashes and are not signatures.

To replay a saved run without loading the current graph or contacting the sources, pass its directory from the scan output. This example verifies every local recording.

```sh
for run in .cache/readout-watch/runs/*; do
  bun scripts/reasoning/readout-watch/index.ts --replay "$run" || break
done
```

## Verify a lead

1. Separate recruitment or withdrawal from posted results. Compare the saved design, endpoint and results hashes with the raw registry modules. A results posting can concern another endpoint or population.
2. Check registry references and publication matches independently. The collector searches all years to catch delayed indexing. It checks exact NCT mentions, PubMed accession links and weaker acronym matches constrained by disease and therapy. A missing search hit never retracts a paper. Daily and weekly checks also examine all 932 decision evidence PMIDs on the pinned graph, plus discovered references. Inspect EFetch citation links and publication types for corrections and retractions.
3. Resolve the DOI through Europe PMC or Crossref. Read the raw abstract and relevant tables. Confirm registration, arms, cohort, analysis population, objective, time origin, cut, uncertainty and endpoint. Verify quotations using the [abstract](../scripts/reasoning/verify-spans.ts) and [full text](../scripts/reasoning/verify-fulltext-spans.ts) checks. If evidence is inaccessible or mismatched, leave the question open.
4. Keep verified evidence edits separate from changes to what the product shows or how it ranks options. Follow [product approval](PRODUCT-APPROVAL.md) for the latter.

## Scheduled checks

The [workflow](../.github/workflows/trial-readout-watch.yml) runs on the default branch at 06:41 UTC, daily Monday through Saturday and weekly on Sunday. Manual dispatch defaults to the pilot. Set the repository variable `READOUT_WATCH_PAUSED` to `true` to pause it. Requests are paced and retried, so the larger scopes take longer.

The job has read-only repository permissions. It caches only the derived checkpoint for the next scan. Cache eviction starts a new baseline and can repeat existing leads. The 30-day artifact includes manifest, report, checkpoint and receipts. Treat these as visible to repository readers. Keep private notes and patient information out. Raw responses and replay inputs stay on the runner and expire with it. For a durable replay, run locally and retain that recording.
