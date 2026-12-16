# What a Convex pilot has to prove

> Historical record, 13 December 2026. Current reference: [Convex in OnCo](../convex/README.md).
> Superseded on 16 December 2026: the owner decided to make Convex the source of truth for content. The Python tools named below were removed in `79a4573fc` and `29081b84d`. Status: [Cutover to Convex](../convex/CUTOVER.md).

**Keep Git and the existing archive authoritative during the pilot.** The first experiment can use synthetic blobs and public metadata. Approve the storage location, permissions and retention rules before transferring any source files. Nothing here authorises an upload.

## Freeze the input

The custody and performance reviews used `b604b8821`. Regenerate these counts on the actual pilot revision. Pin the code commit, manifest hash, parser version, schema version and ordered input list together. The quantities below cover raw input rows before any merging by the application.

| Input | Expected at the review revision | Failure to catch |
| --- | --- | --- |
| Archive | 371 entries, 1,624 file references, 889,854,759 bytes | A Git-only import omits 1,064 local files (584,304,551 bytes). |
| Unique file contents | 1,623 SHA-256 digests | One supplement belongs to two papers. Removing one reference must preserve the other. |
| Article versions | Two XML hashes for PMID 38538574 | Resolving a PMID to the latest XML silently changes the source. |
| Extracted results | 59,771 rows, 9,727 without an ID, 57 repeated PMID and ID pairs | Upserting on PMID and result ID loses rows. |
| Full-text sources | 1,393 PMIDs, 364 represented in the archive | A matching PMID alone cannot prove an exact version. Flag the 1,029 missing papers and any unresolved versions separately. |

Run `python3 scripts/reasoning/paper_archive.py verify --complete` before and after the drill. Preserve the eleven repository PDFs and hash their DOI and URL sidecars. An independent, access-controlled backup is needed before retiring the original worktree. A second directory on the same disk has the same failure risk.

## Tests in release order

1. **Rights and authentication.** Default to withholding bytes. Separate permission to store, permission to process and permission to publish. Review the 276 supplements individually. Test denial for a TDM manuscript, an NC-ND paper, a case report, an IGO paper, a supplement and a repository PDF, including direct access, logs, previews and exported snapshots. Never issue a reusable [file URL](https://docs.convex.dev/file-storage/serve-files) for restricted bytes. Exercise retrieval of the largest permitted object through the intended access path, including responses larger than an HTTP action permits. Keep oversized restricted files local until a suitable path exists.
2. **Round trip.** Stage each source version with a digest and each artifact with its path, size, rights decision and [storage checksum](https://docs.convex.dev/file-storage/file-metadata). Compare every authorised file to the input manifest. Re-download and hash all non-recoverable files and a random sample of the rest. Account for withheld files in a separate manifest. Retry after a timeout and require zero new blobs or rows. For each result preserve original file, paper, ordinal and raw content hash. Mint a stable key once and maintain a revision history across edits. Test the oversized paper groups 34270924 and 32353313 as individual result documents against [Convex limits](https://docs.convex.dev/production/state/limits).
3. **Atomic publication.** Kill an import halfway through. Readers must still obtain the last approved generation. Race 20 workers registering different papers and two revising the same row. Require every independent edit to survive and the stale revision to conflict. Pin a generation before pagination, then advance the publication pointer mid-export. Reject any mixed snapshot.
4. **Build parity.** Materialise in explicit order and compare canonical row hashes, source references, public API bytes, rankings and static pages with the Git baseline. List any volatile build metadata separately. Exercise the product approval check, affected pages and provenance on both data-only and product changes. Build from a pinned public snapshot without secrets or network access. Fail closed on a digest mismatch.
5. **Recovery.** Roll back by changing the approved generation. Separately restore a dated export into an empty deployment after the [backup retention window](https://docs.convex.dev/database/backup-restore). Restore can retain unwanted files and bring back previously deleted ones. Replay an independent withdrawal log before serving anything. Demonstrate a takedown, a shared-file deletion, an orphan sweep and a retraction discovered after publication. Rebuild the archive with any withheld material supplied from its authorised store. Repeat the drill twice and record elapsed time and all discrepancies.
6. **Cost and throughput.** Measure one day of actual gate fan-out with 24 simultaneous clients. Compare direct reads with one cached export per approved generation and incremental refreshes. Record database I/O, calls, file transfer, backup costs, cache misses and wall time. Measure the largest PDF upload on a slow connection against the [upload timeout](https://docs.convex.dev/file-storage/upload-files).

For scale, assume 0.225 GB per corpus load and 30 days. At 100 loads a day that is 675 GB. At 30 exports a day it is 202.5 GB. Under the [Professional US pricing](https://www.convex.dev/pricing) used for the review, 50 GB included and $0.20 per extra GB imply $125 and $30.50 respectively in monthly database I/O alone. These are scenarios. They exclude seats, storage, transfer, backups, calls and other workloads sharing the allowance. Replace the assumptions with metered values before choosing a plan.

**Stop conditions** include any unaccounted row or byte, unauthorised access, mixed generation, lost concurrent edit, unexplained public output difference, bypassed approval or failed restore. Record the failed generation and keep serving the previous one.
