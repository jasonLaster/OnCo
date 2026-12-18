# ClinicalTrials.gov interventional cancer registry

Courtesy of the National Library of Medicine. [Study search](https://clinicaltrials.gov/search?cond=cancer&aggFilters=studyType:int) · [API v2](https://clinicaltrials.gov/data-api/api) · [cutover](convex/CUTOVER.md).

## What belongs in the corpus

Track A uses the registry's own condition search (`query.cond=cancer`, `filter.advanced=AREA[StudyType]INTERVENTIONAL`). This is a reproducible search boundary. It includes supportive care and prevention, and it may miss studies indexed under other terms. Keep every phase array as supplied, including mixed phases, NA and missing phases. Exclude only WITHDRAWN among interventional statuses. Keep TERMINATED, SUSPENDED and UNKNOWN distinct. Results can be posted while a study is still active.

A registration lives once in `src/data/trial-registry/NN/KKKK.jsonl.gz`, sorted by NCT. Each line stores the study URL, UTC `checkedOn` from the successful detail request, and a projection of that response. Join keys live under `links` and `supplements`. For an existing trial, `supplements` names its OnCo owner IDs. A shared basket registration still has one row. The join uses the participation importer's own registrations and accepted alternate cross-references. Unexpected shared ownership stops the run. Product search hits and paper mentions alone do not establish ownership. The pilot writes only unowned studies. Each subsequent full shard replaces its pilot subset and includes supplements, preserving curated fields and verdicts in the graph.

The public build expands each graph entity into routes, static payloads and index entries. Keep these files outside the imports of `src/data/index.ts`, the static export, public snapshots and Ask. This keeps the page-weight and recall inputs unchanged. No invented setting, editorial summary or efficacy verdict is needed for a registry row. Paper discovery stays with `scripts/fetch-trial-papers.ts`. These records have no public page or listing. Under `scripts/change-class.ts` the records are data and the fetchers and tests are tooling. A listing, a new route, a change to ranking or an on-page lookup is a product change. For such changes, load only the selected NCTs and measure page weight and Ask recall before [release](PRODUCT-APPROVAL.md).

During cutover, edit this source in Git. The current Convex edition does not import JSONL. A future mirror should upsert by NCT and content hash, put large outcome tables in separate chunks keyed by NCT and ordinal, retain owner IDs and reconcile counts and hashes on readback before pinning. Keep this separate from the catalogue entity stream so promotion cannot create another trial. No Convex deployment, default reader switch or pin change is part of this load.

## Storage and integrity

Each two-digit shard directory has its own `manifest.json` and one or more gzip parts. Number parts from `0000` without gaps. Start a new part every 1,000 rows and bisect a batch recursively if its gzip exceeds **40,000,000 bytes**. A single oversized row stops the write. The writer uses gzip level 9, zero mtime, no filename and a fixed OS byte. The pilot produced identical bytes locally and on Modal.

The manifest records the number of parts, number of rows and SHA-256 of the complete sorted, uncompressed JSONL stream, including the final LF. Use `readShard` in `scripts/trial-registry-store.ts` and exhaust it. It checks contiguous filenames, size, header, strictly increasing NCT IDs across parts, range ownership, row count and digest. NCT numbers themselves are sparse. At ingestion the selected API ID set is the independent check on missing rows. The shell wrapper validates the staged copy before swapping the entire directory, so a smaller rerun retires every surplus part. Stage the whole directory with `git add -A -- src/data/trial-registry/NN`, including deletions.

The curated trial figure refresher scans TypeScript records. Participation uses the graph and its separate snapshots. Neither reads these parts. Their tests run alongside the store checks to guard that separation.

## Fields and evidence

- Keep the brief title, raw overall status, start, primary completion, completion, last update, arm labels and types, interventions and their arm labels, conditions and lead sponsor name and class. Keep partial dates and supplied ACTUAL or ESTIMATED labels. Count returned locations, leaving the count absent if no array was supplied. This says nothing about slots. Never request investigator or contact fields.
- Match whole normalised canonical names of four or more characters. Drop a trailing “(all types)” from cancer parent names. Search aliases are too broad for identity, for example “lymphoma” on the non-Hodgkin record. Reject ambiguous matches. Match only DRUG and BIOLOGICAL interventions and reject target and isotope keys. Match sponsors across companies and institutions. Preserve raw names even without a join. Each unmatched condition is marked `unmapped`. An empty condition list carries no cancer assignment. Links are local matches, separate from the registry's claims.
- Keep `enrollmentInfo` with its basis. Only ACTUAL counts are actual enrolment. Keep `whyStopped` and `resultsFirstPostDateStruct` where present. Never derive a date from completion. Preserve the registry status token because the legacy status map collapses termination and withdrawal.
- With `hasResults`, read outcome measures from the results section. Keep posted measurements in their classes and categories, including original strings, units, dispersion, population, time frame, denominators and group IDs and titles. Skip non-posted measures, tables without values and unresolved group references. No averaging or calculated effects. Retain a reported numeric hazard ratio only for a single measurement row covering every group exactly once with an analysis of exactly those groups. Keep the registry analysis text and ordering. Never assign a direction by arm position. This shares the exact-group check with wave 7. The page generator's selection caps do not apply here.

## Pilot and reconciliation, 18 December 2026

API v2 data timestamp `2026-12-18T10:00:05`. Paging returned 98,876 distinct studies, of which 3,620 were withdrawn. The 95,256 eligible registrations include existing owners. Phase 3 (including mixed phases) accounted for 11,159 studies. The participation ownership check found 6,826 distinct registrations across the graph and 2,350 phase 3 matches, leaving 8,809 before exclusions. Of 2,633 phase 3 registrations with posted results, 605 already had owners. The other 2,028 are in this pilot.

| Registry status | Added | With outcome tables |
| --- | ---: | ---: |
| COMPLETED | 1,568 | 1,562 |
| TERMINATED | 395 | 328 |
| ACTIVE_NOT_RECRUITING | 52 | 52 |
| UNKNOWN | 10 | 10 |
| RECRUITING | 2 | 2 |
| SUSPENDED | 1 | 1 |
| Total | 2,028 | 1,955 |

All 2,028 have a results-first-posted date. The 73 without tables have no arm measurements in the returned measures. Seven more have only non-numeric tokens, leaving 1,948 with a numeric arm value. The projection contains 17,482 tables and 1,752 matching hazard-ratio analyses. Posting alone establishes no benefit. Whole-name matching linked at least one cancer in 750 studies, a drug in 1,054 and a sponsor in 518. The remaining 1,278 studies without a cancer link include both genuinely broad terms and unrelated conditions returned by the search. Keep these outside disease-specific results pending review.

The 26 pilot shards compressed from 33,163,866 bytes (31.63 MiB) to 3,243,239 bytes (3.09 MiB) plus 2,552 bytes of manifests. All 2,028 original rows are byte-identical after decompression. The SHA-256 of the concatenated uncompressed pilot in shard order is `d434a5f62e83c92a39877a9d71315b3dcc21a73e1050f75c72a92369967358ab`. At the observed 9.78% ratio, a 500–600 MB uncompressed store would occupy approximately **49–59 MB** compressed. This estimates one checkout. The all-phase mix includes many more small records without results and may compress differently. Git history retains prior versions.

## Operations

From the root of a dedicated worktree run `python3 scripts/fetch-trial-registry.py inventory` to check the denominator or `bash scripts/ingest-trial-registry.sh pilot` to reproduce the initial selection before full shards land. Use Python 3, uv and the configured onco-modal-runner. The shell wrapper stages only public API fields, runs the graph join on Modal, copies the successful output back and removes its temporary input. Stage only the intended shard. The pilot command is for bootstrapping. Never use it to replace a full shard.

The cache in `~/.cache/onco-trial-registry/<dataTimestamp>/` is shared by worktrees. One inventory writer walks the result cursors. All workers share an advisory request clock with at least 1.4 seconds between starts. Use one host per egress address. Details are requested in batches of 50. Retry transient errors with backoff and respect Retry-After. Stop on duplicate IDs, incomplete sets, changed metadata or a changed data timestamp. Repeat the same command to resume from successful pages and batches. A new registry version starts a fresh capture. An unexpected disappearance from an existing shard blocks replacement for manual review. A confirmed withdrawal removes the registry row.

After initial coverage, run the 32 commands weekly with a fresh registry version and the same checks. Compare the union with the fresh non-withdrawn inventory and review changes in status, stop reason, dates, enrolment, postings and ownership. Re-run affected shards after new curated records land. Continue the existing weekly recheck for public trials and its protection of editorial verdicts. This is a runbook, with no new scheduler or deployment.

## Fan-out

Assign one command per worktree. The numeric part of the NCT ID divided by 250,000 and rounded down selects the shard, capped at 31 for future growth. This includes undated trials. Each command replaces one complete shard directory, including any pilot IDs in that range. No central index needs merging. The counts below are the expected rows including supplements on this snapshot.

Start with **four concurrent threads**, two per provider, sharing one request clock on one machine. Stagger starts about 90 seconds apart and assign the next shard to the first free thread. Start 00 early. Let one thread fetch while others join, gate and push their own branches. The coordinator integrates one branch at a time into local `main`.

With a warm inventory, allow `ceil(rows / 50) + 2` requests per shard including version checks, before retries or extra pages. At 1.4 seconds per start the median shard needs about 81 seconds of exclusive network time and 00 about 3.7 minutes. The pilot took about 90 seconds for 53 detail batches, 33 seconds for the join and 3.4–3.7 minutes for Modal gates. Budget roughly **6–8 minutes per typical staggered shard** and **9–11 minutes for 00** before retries or integration delays. Four simultaneous downloads can each take about four times their exclusive network time. All 32 need at least 46 minutes of shared request time (1,985 requests), plus about 2.3 minutes for a cold inventory. Plan for roughly 1–1.5 hours including gates if starts are staggered, with extra time for retries, new Modal snapshots and rebases.

| Shard | Expected rows | Command |
| --- | ---: | --- |
| 00 | 7,708 | `bash scripts/ingest-trial-registry.sh 0` |
| 01 | 4,065 | `bash scripts/ingest-trial-registry.sh 1` |
| 02 | 3,734 | `bash scripts/ingest-trial-registry.sh 2` |
| 03 | 3,326 | `bash scripts/ingest-trial-registry.sh 3` |
| 04 | 3,076 | `bash scripts/ingest-trial-registry.sh 4` |
| 05 | 2,988 | `bash scripts/ingest-trial-registry.sh 5` |
| 06 | 2,853 | `bash scripts/ingest-trial-registry.sh 6` |
| 07 | 2,872 | `bash scripts/ingest-trial-registry.sh 7` |
| 08 | 2,782 | `bash scripts/ingest-trial-registry.sh 8` |
| 09 | 2,975 | `bash scripts/ingest-trial-registry.sh 9` |
| 10 | 2,964 | `bash scripts/ingest-trial-registry.sh 10` |
| 11 | 2,801 | `bash scripts/ingest-trial-registry.sh 11` |
| 12 | 2,775 | `bash scripts/ingest-trial-registry.sh 12` |
| 13 | 2,818 | `bash scripts/ingest-trial-registry.sh 13` |
| 14 | 2,798 | `bash scripts/ingest-trial-registry.sh 14` |
| 15 | 2,684 | `bash scripts/ingest-trial-registry.sh 15` |
| 16 | 2,671 | `bash scripts/ingest-trial-registry.sh 16` |
| 17 | 2,391 | `bash scripts/ingest-trial-registry.sh 17` |
| 18 | 2,669 | `bash scripts/ingest-trial-registry.sh 18` |
| 19 | 2,617 | `bash scripts/ingest-trial-registry.sh 19` |
| 20 | 2,734 | `bash scripts/ingest-trial-registry.sh 20` |
| 21 | 2,685 | `bash scripts/ingest-trial-registry.sh 21` |
| 22 | 2,576 | `bash scripts/ingest-trial-registry.sh 22` |
| 23 | 2,590 | `bash scripts/ingest-trial-registry.sh 23` |
| 24 | 2,644 | `bash scripts/ingest-trial-registry.sh 24` |
| 25 | 2,610 | `bash scripts/ingest-trial-registry.sh 25` |
| 26 | 2,624 | `bash scripts/ingest-trial-registry.sh 26` |
| 27 | 2,633 | `bash scripts/ingest-trial-registry.sh 27` |
| 28 | 2,808 | `bash scripts/ingest-trial-registry.sh 28` |
| 29 | 2,685 | `bash scripts/ingest-trial-registry.sh 29` |
| 30 | 2,673 | `bash scripts/ingest-trial-registry.sh 30` |
| 31 | 2,427 | `bash scripts/ingest-trial-registry.sh 31` |

For **each shard**, check its row count against the fresh selection, read samples including the smallest and a stopped study where available, and run the following gates. The registry test reads the side store directly because graph validation alone cannot see it.

```sh
uv run --script "$HOME/.claude/skills/onco-modal-runner/scripts/onco_modal.py" run \
  --worktree "$PWD" --gates validate,typecheck \
  --cmd 'targeted=VITEST_MAX_WORKERS=2 npx vitest run scripts/ingest-trial-registry.test.ts scripts/trial-participation.test.ts scripts/refresh-trial-registry-figures.test.ts --maxWorkers=2'
git diff --check
```

Local `main` is authoritative. Rebase the shard onto the latest `fork/main` with `git fetch fork main` and `git rebase fork/main`. Review changed ownership and rerun the checks if the base changed. After green gates, replace `NN` below with the two-digit shard number (00 through 31).

```sh
git push fork HEAD:t3/trials-shard-NN
git ls-remote fork refs/heads/t3/trials-shard-NN
```

Confirm the remote SHA matches `git rev-parse HEAD` and report it to the coordinator for integration into local `main`. Never push directly to `fork/main`, force-push, raise a budget or lower a floor.
