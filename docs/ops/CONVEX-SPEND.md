# Hosted Convex spend

The deployment (`expert-gazelle-103`) hit its spending limit on 22 December 2026 at about 9:40 AM PT. The owner
raised it to $70 and asked for the reads to be cut before work resumed; on 24 December 2026 the owner raised the
on-demand limit in the Convex dashboard to $100 and then **$120** (650 GB total database I/O per billing period:
50 GB included + 600 GB on demand at $0.20/GB). Check on every review:
`npx tsx scripts/convex-spend.ts --check` (see [continual improvement](CONTINUAL-IMPROVEMENT.md)).

## What the limit counts

- The billing period runs from the 18th to the 18th, in UTC.
- The spending limit counts only usage beyond what the plan includes; seat fees do not count. Crossing the disable
  threshold disables every project in the team, so the live Explorer stops
  ([team docs](https://docs.convex.dev/dashboard/teams#billing)).
- Database I/O has 50 GB included, then $0.20 a GB in US regions ([pricing](https://www.convex.dev/pricing)). On
  22 December it was the only resource over its allowance; at the current $120 on-demand limit (raised from $70 to $100
  and then $120 on 24 December 2026), that buys 650 GB of I/O in a period (400 GB under the earlier $70 limit).

**Dashboard reading, 22 December about 12:00 PM PT** (owner's screenshots): 344.7 GB of database I/O since
18 December, of which 294.7 GB on demand, about $59 at list price (not an invoice). 22 December UTC alone: 106.85 GB.
Data egress: 274 MB. That left about 55 GB until 18 January, or 0.085 GB an hour.

## What was downloaded, 20 to 22 December

Payload from CI steps and Modal job logs: CI about 820 GB, Modal about 200 GB, local checkouts and publish readbacks
under 25 GB: about 1 TB (Pacific days, CI an upper figure because a step with no size notice is counted as a full
450 MB). An earlier version of this page said 1.5 TB and about $480. Both were wrong: it counted 450 MB for every
Modal download, though many fetched only one dataset, and priced payload as if it were billed. Convex billed far less
I/O than was downloaded, because a result served from its query cache reads nothing from the database.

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

The compute page shows database I/O this billing period, the estimated on-demand dollars against $120, the current
rate, how long the headroom lasts, downloads by source, the heaviest functions and Convex's own warnings; the
briefing shows the totals and raises an attention item when the pace is over or the figures are stale.

- **Read from the dashboard:** period-to-date Database I/O, copied from team settings, usage:
  `bun run packages/convex-mirror/src/ops.ts convex-reading 344.7 --at 2026-12-22T19:03:00Z`.
  Convex has no usage API (checked 22 December 2026). Record one daily while headroom is short.
- **Estimated:** the reading plus the sampled rate since. `ops sync-convex` (run at most hourly by
  `ops sync-modal --auto` and the launchd `sync-telemetry` timer) reads `convex logs`, whose history holds about a
  thousand executions, and keeps two days of samples. Gaps are assumed to run at the same rate, so a burst between
  samples is missed: the next dashboard reading corrects it.
- Over pace, the collector files one high-severity feedback item a week. `convex-spend --check` exits 1 when over
  pace, stale, or there is no reading.

## Decisions on the remaining reads (22 December 2026)

Figures come from the first Explorer sync (10:36 AM PT, full hash listing), a `convex logs` sample
taken during it, `convex insights`, and CI and Modal records after the fix landed at 9:57 AM PT.

| Read | Measured | Decision |
| --- | --- | --- |
| `explorer:entityHashes` and the other hash listings | about 0.7 GB a full listing (claims 112 MB in 16 pages, index 71 MB in 35, entities about 350 MB), about $0.14 at most | Keep. The sync manifest skips it except on a machine's first sync, after seven days or after another machine synced. A separate hash table would double catalogue writes. Entity pages are now 1,000 documents, because 1,500 reached the 16 MiB read limit |
| Public `explorer:searchClaims` | 24 calls, 41 MB (1.7 MB a call, about $0.35 per 1,000 searches); 5 calls failed at the read limit on 20 December | No spend change. The failures are a product fault to fix in search, not a cost one |
| Export live-row listing (`publicExport:page`) | 53 MB returned an export, about three times that read; two exports a cut, under $0.10 a cut at most | Keep. A change feed would save cents and complicate the two-export determinism check |
| Argument certificate download | since the fix, at most 0.45 GB ($0.14) once per new pin, when it runs beside CI's cache fill | Keep. Removing it means folding the workflow into CI |
| Old checkouts | no full download from Modal or a local checkout on old code in the hour after the fix; CI's only downloads filled the new cache | Keep. Watch CI, Modal and local rows on /ops |

The first cut with incremental body fetches has not happened yet (Edition 60 was cut with the old code).


**Measured after the fix** (34 minutes of log, 10:39 to 11:13 AM PT): about 0.2 GB an hour once a one-off certificate
download and a sync's hash listing are set aside, against 0.085 that lasts the period. The steady readers were the
public `evals:catalog` (every eval upload asked for it, about 350 KB each time; uploads now ask only when they see a
suite for the first time) and public `explorer:searchClaims`.

## Crawlers

The Explorer renders entity pages on the server, so each crawled page reads Convex. On 22 December at about 3:00 PM PT,
GPTBot made 1,970 of the last 2,000 requests to onco.jlast.io (about 115 a minute), and `explorer:getEntity` and
`explorer:searchClaims` read about 98 MB of database I/O in under 8 minutes (about 0.8 GB an hour). On 23 December at
about 1:05 PM PT, ExaSearchBot made 1,689 of 1,809 requests in 60 minutes, driving 408.6 MB of `explorer:searchClaims`
and 16.8 MB of `explorer:getEntity` in 22 minutes (about 1.16 GB an hour). The server render now answers GPTBot and
ExaSearchBot with 429 before reading Convex, and `robots.txt` disallows both. Later on 23 December (2:00 to 4:52 PM PT),
ExaSearchBot bypassed the user-agent block by rotating proxies on EGIHosting (`172.120.120.0/24`) and Leaseweb USA
(`45.81.149.0/24`) with spoofed Chrome user agents (initially matching its `t13d1011h2_61a7ad8aa9b6_f9531d972513` JA4
fingerprint, then falling back to macOS/Linux Chrome on 403). When a spoofed Chrome-155 `/entities/*` crawl rotated onto
LogicWeb Inc. (`AS64286`) right after v11, Vercel WAF v12 (published 23 December at 8:39 PM PT / 24 December 04:39Z)
added `AS64286` to `Block ExaSearchBot Proxy ASNs` alongside `AS18779` (EGIHosting) and `AS395954` (Leaseweb USA),
keeping edge `deny` (`403`) on `GPTBot` and `ExaSearchBot` user agents, Exa's
`t13d1011h2_61a7ad8aa9b6_f9531d972513` JA4 fingerprint, and the proxy `/24` subnets (`172.120.120.0/24`,
`166.88.58.0/24`, `45.81.149.0/24`) on `onco-explorer`, while keeping managed Bot Protection in `log` mode so plain
non-browser clients (`/`, `/skill.md`, `/trials`, `/entities/*`, `/mcp`) receive HTTP 200 without interstitial
challenges. Post-v12 traffic dropped LogicWeb to zero with ~3,000+ abusive requests denied and no new datacenter proxy
ASNs rotating in. On 29 December at 2:55 PM PT, `ClaudeBot/1.0` (~229 HTTP 200 / 20m), `meta-externalagent/1.1`
(~221 HTTP 200 / 20m), and spoofed Chrome residential proxies (~603 HTTP 200 / 20m on `/graph` and `/claims`)
pushed the estimated pace to `0.493 GB/h` against `0.483 GB/h` (`429.4 GB` / `$75.88` on demand of `$120`).
Explorer SSR now answers `ClaudeBot` and `meta-externalagent` with `429` before reading Convex (leaving
`Claude-User` allowed), `robots.txt` disallows both, `/claims?claim=*` SSR skips the broad `searchClaims` list
scan in favor of an O(1) `claimKey`/`claimId` lookup, SSR edge caching was raised to `s-maxage=900,
stale-while-revalidate=86400` (`120`/`600` for search/cursor), and a Vercel WAF draft was staged to deny
`ClaudeBot`/`meta-externalagent` at the edge and rate-limit `/graph` + `/claims` GETs to `3/60s` by JA4
(awaiting owner approval to publish). To check who is crawling:
`vercel --scope jlasters-projects logs requests --project onco-explorer --since 20m --limit 2000 --json`.
