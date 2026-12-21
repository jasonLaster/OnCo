# File-only ledger: viability report (nothing written)

Inspected `scripts/reasoning/ingestion-ledger.ts` and `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`). No event was appended.

## How the two exclusions are recorded

- 701/40273234 is in the `merge` event for pool 701: `noCancerResults: ["39917260","38922307","40273234"]`.
- 703/35393580 is in the `merge` event for pool 703: `noCancerResults: [...4 PMIDs]`.
- Neither carries a `disposition` event.

## What `disposition` does and why it cannot reopen

- `disposition --pool P --pmids … --reason {blocked|failed|retracted|no-original-results|no-eligible-results}` requires each PMID to be assigned in pool P. Both are.
- `openAssignments()` then marks the PMID as held by pool P ("A merged sibling does not clear a blocked or deliberately excluded paper"). `filterCandidates()` reports it as `assigned to pool P, not yet merged`.
- `plan` also skips every PMID in any merge's `noCancerResults` as `reviewed without cancer results`. That set is rebuilt from all merge events, and the ledger is append-only.

So `disposition blocked` would keep the papers unavailable, which is the opposite of reopening. No existing event removes a PMID from `noCancerResults`. The reopen needs either a new event type or a `filterCandidates` change. That is a production tooling change, so it is not made. Viability for the exclusions: **not viable**.

## Reservations

- An `assign` event reserves its PMIDs until a `merge` for that pool (or a `disposition` per PMID).
- `leaseUntil` is optional and expiry is advisory (`expired` lists it).
- With a Convex claim (`--claim convex`) `reserve()` posts to `ledgerClaim`. That is a hosted write, so it is out of scope.
- A new assignment of 40273234 or 35393580 for review would also need a fresh pool number. The brief forbids a new pool assignment.

## Other events

- `record --kind fix --pool l1-l5-corrections` dry run produced a `run` event with 0 results added or changed (it counts only `src/data` result files). It would not be a correction receipt. Not appended.
- There is no correction-event type, no way to record "row X changed from revision A to B", and no event for the pool 702 credit gap (173 of 174).

## What exists instead

The branch carries `receipts/<pool>.json` (strict span run summaries) and the guards files, which give old and new revisions per row. Those are the honest receipts available without tooling changes.
