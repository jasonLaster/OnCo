# Hosted Convex spend

The deployment (`expert-gazelle-103`) hit its spending limit on 22 December 2026 at about 9:40 AM PT. The owner
raised it to $70 a month and asked for the reads to be cut before work resumed. Daily check:
`npx tsx scripts/convex-spend.ts --check` (see [continual improvement](CONTINUAL-IMPROVEMENT.md)).

## Where 20 to 22 December went

Payload, at about 450 MB for one full materialization (333 MB edition, 117 MB site dataset). Pacific days; the 22nd
is up to the outage. These are counts of downloads times size, not Convex's bill.

| Source | How measured | 20 Dec | 21 Dec | 22 Dec | Total |
| --- | --- | --- | --- | --- | --- |
| Modal sandboxes | materialize output in traced job logs | 105 downloads | 1,512 | 94 | about 770 GB |
| CI (21 jobs a run) | successful materialize steps on GitHub | 19 | 612 | 912 | about 690 GB |
| CI, failed or cancelled jobs | steps of 20 s or more; how much they fetched is unknown | 5 | 188 | 55 | 0 to 110 GB |
| Local checkouts | distinct cache timestamps still on disk (a floor) | 5 | 16 | 9 | about 14 GB |
| Publish readbacks | one edition per lock change | 3 | 15 | 5 | about 8 GB |
| Explorer sync, public traffic | not counted per day | | | | unknown |

Total: about 1.5 TB. At list price ($0.20 a GB of database I/O and $0.12 of egress) that would be near $480. The
limit that stopped it was lower, so the billed figure is evidently much smaller (cached query results and
compressed responses are likely reasons, neither confirmed). **The dashboard usage page is the only billed figure;
until it is compared, every dollar figure here is an upper estimate.**

Heavy functions (`npx convex insights`, 72 hours): `explorer:entityHashes` read 16.8 MB a page, about 350 MB for
the whole table on every Explorer sync; public `explorer:searchClaims` read up to 17 MB a query and failed on the
limit (5 times on 20 December).

## What changed

| Path | Before | After |
| --- | --- | --- |
| CI run | 21 full downloads, 9.5 GB | none on a warm cache; a new lock fetches what changed, once |
| Modal run | one full download a job | none: datasets are seeded from a Modal volume |
| Another local checkout | full download | copied from `~/.cache/onco/convex-edition` |
| New edition, anywhere | 335 MB | 53 MB plus new bodies (measured on Edition 59) |
| `evidence-cli cut --publish` | the edition exported twice, about 670 MB | two row listings and the new bodies; a real export of Edition 59 fetched 53 MB and matched its lock |
| New site lock | 117 MB | only the tables whose SHA-256 changed (not on a `--write-lock` cut) |
| Explorer sync hashes | several hundred MB (estimate from the 350 MB entity table) | none when this machine synced last |
| Vercel | none | none: the Explorer does not materialize, and the root project is not built from the fork |

## Still open

- A checkout on a commit older than 22 December still downloads in full when it materializes locally.
- The Edition 60 cut of 22 December ran before the `evidence-cli` change and read the edition in full.
- `evidence-cli export` still reads every body, so a backup is a full readback. `ONCO_BODY_STORE=off` does the same for a cut.
- An export still lists every live row (about 53 MB, so about 106 MB a cut). A query by changed sequence would remove most of it.
- A `--write-lock` site cut reads all nine tables, because the server publishes no per-table hash.
- The Argument certificate workflow does not wait for CI's cache, so a lock change costs one extra fetch.
- `searchClaims` scans too much for broad filters. It is a reliability fault more than a cost.

## Monitoring on /ops

The Explorer's compute page shows today and the month to date against the $70 limit, a month-end
projection, days, sources, the heaviest functions and Convex's own warnings; the briefing shows the
totals and raises an attention item when the pace is over or the figures are stale (older than three
hours). Every dollar is an estimate unless it says billed.

- Collection is `ops sync-convex`. `ops sync-modal --auto` (after each Modal run) and the
  `sync-telemetry --auto` launchd timer run it at most once an hour, from a checkout at or after this
  change. It reads this computer's logs, GitHub and `convex insights` and `convex logs`, never Convex data.
- Over pace, the collector files one high-severity feedback item a week, which the improvement loop
  reads. `npx tsx scripts/convex-spend.ts --check` remains the command-line alert.
- Convex has no usage or billing API (the Management API reference and CLI were checked on
  22 December 2026). Copy the figure from team settings, usage, then run
  `bun run packages/convex-mirror/src/ops.ts convex-billed 12.34 --period-start 2026-12-01`.
- `convex logs --jsonl` reports each execution's database read bytes, but its history holds only about
  a thousand executions, minutes at busy times, so function figures are a sample.
- Cached query results showed zero database read bytes in that log. Export pages read about three times
  the bytes they returned, so the payload estimate can be low for them.
- The collection starts on the day it first runs; `ops sync-convex --days 10` backfills from the logs and
  GitHub that still exist.

## Decisions on the remaining reads (22 December 2026)

Figures come from the first Explorer sync (10:36 AM PT, full hash listing), a `convex logs` sample
taken during it, `convex insights`, and CI and Modal records after the fix landed at 9:57 AM PT.

| Read | Measured | Decision |
| --- | --- | --- |
| `explorer:entityHashes` and the other hash listings | about 0.7 GB a full listing (claims 112 MB in 16 pages, index 71 MB in 35, entities about 350 MB), about $0.14 | Keep. The sync manifest skips it except on a machine's first sync, after seven days or after another machine synced. A separate hash table would double catalogue writes. Entity pages are now 1,000 documents, because 1,500 reached the 16 MiB read limit |
| Public `explorer:searchClaims` | 24 calls, 41 MB (1.7 MB a call, about $0.35 per 1,000 searches); 5 calls failed at the read limit on 20 December | No spend change. The failures are a product fault to fix in search, not a cost one |
| Export live-row listing (`publicExport:page`) | 53 MB returned an export, about three times that read; two exports a cut, under $0.10 a cut | Keep. A change feed would save cents and complicate the two-export determinism check |
| Argument certificate download | since the fix, at most 0.45 GB ($0.14) once per new pin, when it runs beside CI's cache fill | Keep. Removing it means folding the workflow into CI |
| Old checkouts | no full download from Modal or a local checkout on old code in the hour after the fix; CI's only downloads filled the new cache | Keep. Watch CI, Modal and local rows on /ops |

The first cut with incremental body fetches has not happened yet (Edition 60 was cut with the old code).

