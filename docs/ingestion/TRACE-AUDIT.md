# Worker trace review through pool 376

The [snapshot](trace-audit.json) covers the integrated checkout at `c8064ad82` plus the six worker commits for pools 371–376. Those six are recorded separately and await integration. The audit covers ingestion workers recorded here. Branch matching cannot find an unrecorded attempt on an unknown branch, and these counts exclude unrelated research work and the coordinator's general session.

## What can be verified

- All 198 committed worker runs match their local session counts, request totals, token totals, settings and recorded phase splits. Ten predate assignment records. Pool 192 has two observations of one revision. The later check supersedes the earlier one.
- All 384 assigned paper slots have an outcome or an explicit pending integration state. Two originally blocked papers have coordinator commits (307 and 319). Three remain blocked (both in 344 and one in 369). Pool 344 has no worker commit. Its stopped transcript adds 122,127 uncached input, 1,089,403 cache reads and 8,063 output tokens to observed spend. No new extraction was attempted.
- Of 350 branch-linked Modal batches, six have no summary. All expected job log files exist. Sixteen command endings are missing across seven pools, including some with summaries. The summaries recover nine exit codes (eight 99 and one 137). Seven remain unknown. The six summary-less batches still show three failed commands. An absent exit remains unknown. These are historical observations, so rerunning a gate today would answer a different question.
- Exact rendering of historical templates with the original assignment, paper IDs, PMC IDs and base matched 112 saved briefs. The ledger retains both template and rendered hashes for these recoveries. Nine assignments lack a recoverable template. Requested settings were absent on 121 assignments. Observed settings do not establish intent. Twelve workers lack a usable phase boundary. Costs for two coordinator recoveries cannot be isolated from the shared session.
- The independent strict replay of 353 papers with positive historical verification counts matched 28,573 of 28,573 integrated full-text quotations, including 7,023 supplement matches. This checks current source text and can include other rows for the same paper. Thirteen early runs lacked per-run verification. A separate check of the remaining 36 papers with current full-text rows matched 310 of 815. The other 505 have no PMC identifier in their own URL. They span ten older topic files. Preserve those as provenance gaps.
- As a diagnostic only, a second pass tried the unique URL on other results for the same PMID, with the verifier checking article identity. Of the 505, 200 matched, 183 pointed to supplements, 68 to figures and 54 did not match. The snapshot lists them by PMID. This did not change any result, source URL or verification credit.
- The six new worker commits added 345 rows. The separate replay matched all 341 full-text quotes, including nine from supplements. Four new abstract rows are outside this check. No legacy source gap earns credit through the independent replay.

## What changed

Run `npx tsx scripts/reasoning/audit-ingestion-traces.ts --raw --through 376` from a checkout with the original local evidence. Omit `--raw` for ledger-only reconciliation. A nonzero status is expected while gaps remain. The audit emits only aggregate counts, paper IDs and pool IDs. Retain the original event stream even when a later retry succeeds.

Use `verify-fulltext-spans.ts --cloud-first --strict --json --trace --pmid <ids>` after the last result edit. The local receipt in `~/.onco-modal/span-traces` includes the checks and flags. Use the receipt as `--verification` when recording the worker. The public digest covers the serialized checks array. The audit verifies the digest, flags and counts for linked runs. An unknown strict flag on a historical receipt means the capture used the verifier directly. The six worker replays explicitly required every check to match.

Before recording a merge, account for each assigned paper. For example, use `ingestion-ledger.ts disposition --pool <pool> --pmids <ids> --reason blocked --write` for an interrupted paper. Other reasons include `failed`, `retracted`, `no-original-results` and `no-eligible-results`. Continue using the merge command for drops and reviewed papers without cancer results. Do not mark a blocked source as reviewed. Coordinator runs remain visible alongside worker runs, with unknown combined cost when either measurement is missing.

## Decision on efficiency

Keep the current Sonnet medium setting. No paired comparison supports changing it. In Fable's pre-reconciliation sample, median uncached tokens per matched row were 2,174 below 50 XML rows per pool and 879 above or at that threshold. First-batch gate size also changed from a median of 11 jobs to seven. Neither raw cost per quote nor first-batch success identifies a model effect.

The report now labels the percentage of assigned papers with a matched quote as `quotedPaperPct`. It excludes coordinator-assisted pools from worker medians and compares process changes only within a common observed setting and brief hash. Only one of seven historical changes has any overlapping group. Even that comparison is observational. The comparator preserves zero-output failures and refuses a candidate with more review time.

## Earlier proposals still open

1. **Time and model assumptions.** POSH has six main and 18 appendix ratios needing typed effect times. The existing hazards field can carry the reported assumption separately. Check each population against the appendix before filling it. The 210 time-related text hits across 11 papers are review candidates only.
2. **Source access.** Merkel caption results, Ibadan's BRCA2 count and Giannakis workbook estimates remain open. Current workbook tooling hashes files and counts structural elements only. It cannot verify aggregate cells. PDF review sidecars for Sybil and Solomon Islands do not supply graph-level coverage or automatic source routing.
3. **Analysis context.** Source region IDs do not reach results. Interaction links remain opt-in for the pilot. Missing tests cannot be interpreted as evidence of no difference. A test for a stated comparison needs its own comparison-test row. Caption and table coverage checks remain missing.
4. **Quality measurement.** The exposed development pilot recovered 1,540 of 2,018 reference items and 39 of 107 tests. No fresh adjudicated recall estimate exists. Keep the frozen 20-family holdout separate. Measure source access, pre-reading overhead, file reads, review minutes, missed critical results and tests before experimenting with pool sizes or lower effort. Use a single frozen brief and identical packets in both arms.

See [worker calibration](WORKER-CALIBRATION.md) and the [cohort protocol](COHORT-DEPTH.md). No publication, schema change or model switch follows from this audit.
