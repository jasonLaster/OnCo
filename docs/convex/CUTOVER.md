# Cutover to Convex: status

First checked at `8b7cedb4f` on 16 December 2026. On 18 December 2026 at `056486323` the pin, the
loader default, the ledger default and the hosted deployment were checked again. The owner decided on
16 December 2026 that Convex is the source of truth for all content and that the Convex tooling moves
to Bun and TypeScript.

**The switchover is not finished.** [Edit records in Git](#until-the-switchover-where-a-record-is-edited)
for the public build. Reading a Convex edition is opt-in. The ingestion ledger has a separate switch.

## Landed

| What | Evidence |
| --- | --- |
| Bun and TypeScript run operations, Git mirroring, evidence, sync and edition commands. | [Root scripts](../../package.json), [package scripts](../../packages/convex-mirror/package.json), [Explorer sync](../../packages/convex-mirror/src/explorer-sync.ts) and [edition commands](../../packages/convex-mirror/src/edition-cutover.ts). The [post-commit hook](../../.githooks/post-commit) queues the Git tree with Bun when configured. |
| Convex validates catalogue entities, paper results and argument graph rows. | [Kind registry](../../packages/convex-mirror/convex/kinds.js) uses `EntitySchema`, `PaperResultSchema` and [graph schemas](../../packages/convex-mirror/convex/graphSchema.js). |
| An edition fixes the revisions at a sequence. Publishing it moves a pointer inside Convex. | [Edition queries and mutations](../../packages/convex-mirror/convex/editions.js) record the manifest and content hashes in `dataEditions`. |
| Git pins the build input independently of that pointer. | [convex-edition.lock.json](../../convex-edition.lock.json) records `format`, `seq`, `manifestSha256`, `contentSha256`, `rows`, `bytes`, `kinds`, `sourceCommit`, `cutAt` and `artifacts`. It contains neither a deployment address nor the records. |
| With `ONCO_CONTENT_SOURCE=convex-edition`, the loader checks the local manifest and three files. Otherwise the default is `git`. | [Loader](../../src/lib/convex-edition.ts) and [failure tests](../../src/lib/convex-edition.test.ts). The [catalogue](../../src/lib/graph.ts), [paper results](../../src/data/paper-results.ts) and [reasoning registry](../../src/data/reasoning/index.ts) use this switch. |
| A hosted deployment serves the Explorer at `onco.jlast.io`. | Read on 18 December 2026: the page's build id is an ancestor of `056486323`, and `explorer:overview` reported published edition 23, synced from commit `6d316a602`, with 23 editions recorded. See [what is live](../ARCHITECTURE.md#what-is-live). |

The [ledger coordinator](../../scripts/reasoning/ingestion-ledger.ts) still defaults to
`docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`). The ledger and operations telemetry
are separate from the rows in the pinned edition.

The [evaluation archive](../evals/ARCHIVE.md) has an independent lifecycle. Explorer reads the registered
inputs, run history, test outcomes and scores from Convex. Rerunning a check does not publish a new
content edition or rewrite the public leaderboard.

## Not yet

| Step | What it waits for | Who can do it |
| --- | --- | --- |
| Pin a hosted edition in Git | The [pin](../../convex-edition.lock.json) still names sequence 2 from a disposable local deployment. No build has read an edition from the hosted deployment. | Build maintainer |
| Verify an independent backup | An agreed second store and a checked copy of the edition and blobs | Designated storage operator |
| Run a hosted restore drill | A hosted recovery target and verification against the backup | Designated recovery operator |
| Run all gates and the complete static export on Modal | A materialised pin on the build machine and results from the [test and build chain](../TESTING.md) in edition mode | Build maintainer |
| Make the edition loader the default | Verified build, completed cutover prerequisites and [release checks](../PRODUCT-APPROVAL.md) | Build maintainer for the agreed cutover |
| Switch the ledger default | A full wave with no new duplicate assignments, passing `parity` and the owner's go-ahead | Owner and ingestion coordinators |
| Revise the [public repository promise](../../README.md#L5) and [data licence scope](../../LICENSE-DATA#L1) | Agreed wording for access, contributions and history when content moves | Owner |
| Remove the agreed content modules from `src/data/` | Verified hosting, backup and restore, the new default and an approved manifest listing what moves and what stays, including tests, fixtures and budgets | Owner approves the manifest and maintainers implement it |

## What the measurements cover

On 16 December 2026, U3 at `379a7a753` used a disposable local Convex deployment. The
[pin](../../convex-edition.lock.json) records sequence 2 and source commit `a1dd43e90`. Its **175,109 rows**
comprised 26,266 catalogue entities across 21 kinds, 65,863 paper results and 82,980 reasoning rows.
The [comparison](../../packages/convex-mirror/src/edition-cutover.ts) checked the reconstructed edition
against Git. Every entity passed strict field comparison. [8/8 fingerprints](../../scripts/convex/phase3-lib.ts)
matched under both Bun and Node, including the slices in insertion order.

With `ONCO_CONTENT_SOURCE=convex-edition`, `validate` and 57/57 loader and Ask tests passed.
Ask needed a 16 GiB Node heap in this mode. The complete `next build` static export remains unverified.
The lock records counts and hashes. The test results above are from the U3 run.

The [runbook](SHADOW-RUNBOOK.md#three-of-three-what-is-proved-and-what-waits) listed six questions
after three integrations. The fourth integration and U3 add the following evidence.

| Question | What the runs showed |
| --- | --- |
| Did any gate pass from an edition? | **Shown** for validation and the selected tests in U3. **Not shown** for the whole release chain. |
| Did the edition match Git as assembled? | **Shown** for the U3 entity comparison and eight fingerprints. **Not shown** across all [14 earlier comparisons](SHADOW-RUNBOOK.md#fingerprints-and-parity), which used normalised Git for their baseline. |
| Did a real wave change or retire a record? | **Shown** for changes. [Waves 63 to 72](SHADOW-RUNBOOK.md#what-changed) changed six paper result bodies. **Not shown** for retirements. |
| Did a deployment persist across waves? | **Not shown** in the experiments. The [fourth integration](SHADOW-RUNBOOK.md#integration-4-wave-63-to-wave-72) started from an empty store. U3 also used a disposable deployment. The hosted deployment listed 23 editions on 18 December 2026. Which waves they span was not checked. |
| Did an edition include anything beyond the ten evidence kinds? | **Shown** for catalogue entities in the [U3 pin](../../convex-edition.lock.json). It lists no full-text digests or source code. |
| Did any hosted deployment or recovery pass? | **Shown in part.** A hosted deployment serves the Explorer and reported published edition 23 on 18 December 2026. **Not shown** for recovery, backup or a build from a hosted edition. The [Phase 3B restore](PHASE-3B.md#2-the-recovery-drill) and U3 measurements were local. |

## Until the switchover: where a record is edited

1. Edit the owning record in `src/data/` and follow [Contributing](../../CONTRIBUTING.md) to validate
   and commit it. The public build uses these modules by default.
2. To bootstrap an edition, use a clean checkout of that commit and a configured local deployment.
   From the repository root, run `bun run packages/convex-mirror/src/edition-cutover.ts promote-all`.
   This reconciles the whole corpus, including retiring missing rows, checks the readback and publishes
   the sequence in Convex. It leaves the Git pin alone.
3. Run `bun run packages/convex-mirror/src/edition-cutover.ts materialize --write-lock` to fetch the
   published sequence and update the pin. Check the sequence and source commit before committing the
   lockfile. Run `bun run packages/convex-mirror/src/edition-cutover.ts verify-parity --dir DIR` with
   the directory printed by the previous command to compare it with the checkout.
4. To refresh the Explorer on that deployment, set `ONCO_CONTENT_SOURCE=git` and run
   `bun run packages/convex-mirror/src/explorer-sync.ts sync --skip-evidence`. Without this flag,
   [Explorer sync](../../packages/convex-mirror/src/explorer-sync.ts) can
   [promote and publish evidence](../../packages/convex-mirror/src/evidence.ts) again.

**For an existing pin**, use `bun run packages/convex-mirror/src/edition-cutover.ts materialize`
without `--write-lock` against a deployment holding that edition. A clean clone lacks the
[ignored cache](../../.gitignore). The loader reads `manifest.json`, `entities.json`, `paper-results.json`
and `graph.json` from `.convex-edition/<manifestSha256>/` without a network request. Missing or
mismatched files stop the opted-in build.

We checked the command forms against the [edition](../../packages/convex-mirror/src/edition-cutover.ts) and
[Explorer](../../packages/convex-mirror/src/explorer-sync.ts) parsers. Write actions were **not run here**.

## Owner decisions this still depends on

- [Governance, product and ingestion](../DECISIONS.md#governance-product-and-ingestion)
- [Proposal questions 1 to 11](../DECISIONS.md#convex-cutover-and-data-architecture-proposal-questions-1-to-11)
- [Decisions A to F and cutover blockers](../DECISIONS.md#convex-shadow-phase-decisions-a-to-f-and-cutover-blockers)
