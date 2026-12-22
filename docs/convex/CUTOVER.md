# Cutover to Convex: status

First checked at `8b7cedb4f` on 16 December 2026, updated on 18 December 2026 (`056486323`), and completed
through Phases 1–3 on 20–21 December 2026. The owner decided on 16 December 2026 that Convex is the source
of truth for all content and that the Convex tooling moves to Bun and TypeScript.

**Phases 1–3 of the content cutover are complete.** Convex (`expert-gazelle-103`) is the live content source
of truth. Builds, validation, tests, and static exports read the SHA-256-verified local cache materialized
from Convex via `bun run convex:materialize` (or `npm run convex:materialize`), pinned by
[convex-edition.lock.json](../../convex-edition.lock.json) and [convex-site.lock.json](../../convex-site.lock.json).

## Landed (Phases 1–3)

| What | Evidence |
| --- | --- |
| Live hosted Convex deployment serves both the canonical evidence edition and the 9 site dataset tables (`expert-gazelle-103`). | Credential-free public export in [publicExport.js](../../packages/convex-mirror/convex/publicExport.js) and site tables in [siteSchema.js](../../packages/convex-mirror/convex/siteSchema.js). |
| Edition 37 is pinned in Git with full corpus parity through Pools 682–687. | [convex-edition.lock.json](../../convex-edition.lock.json) pins `format: "onco-edition-v1"`, `seq: 37`, **241,556 rows** (323,077,708 bytes): 27,857 `entity`, 90,029 `paper-result`, 37,919 `claim`, 37,593 `binding`, 37,254 `defeater`, 9,649 `cohort`, 930 `model-input`, 141 `consumer`, 77 `decision-model`, 72 `slice`, and 35 `cohort-protocol` rows (`manifestSha256: caa88efef72119d05bd6dcff7ba6b66bdbc8c33126b3a0b07ba3f186fc0b0cac`, `sourceCommit: a267668c18ab3b91b7b5075aa61235d2cafb3e57`). |
| All 9 `siteSchema.js` tables are pinned in Git. | [convex-site.lock.json](../../convex-site.lock.json) pins `format: "onco-site-v1"`, **80,850 rows** (86,533,820 bytes): `paperResultReviews` (2,931), `enrolmentEnvelopes` (741), `regulatoryRecords` (1,143), `rareDossiers` (476), `siteTranslations` (57,431), `siteSimpleSummaries` (11,460), `trialSites` (2,896), `targetEnrichments` (3,473), and `siteContent` (299) (`manifestSha256: babcdb9a0478d2b7467358ba7afae1c7939f0904a665dcfa3880461e51518a53`). |
| Credential-free materialization runs on both Bun and Node/`tsx` with <1s cache hits. | [edition-cutover.ts](../../packages/convex-mirror/src/edition-cutover.ts) and [site-materialize.ts](../../packages/convex-mirror/src/site-materialize.ts), wired into `convex:materialize`, `dev`, `build`, `build:api`, `validate` in [package.json](../../package.json) and [.github/workflows/ci.yml](../../.github/workflows/ci.yml). |
| Default synchronous loaders read the verified `.convex-edition/` cache with zero network requests during builds. | [convex-edition.ts](../../src/lib/convex-edition.ts) and [convex-site.ts](../../src/lib/convex-site.ts), backed by thin compatibility facades in `src/lib/graph.ts` and `src/data/`. |
| Raw `src/data/` content modules and one-time Git-to-Convex migrators retired. | Raw entity, paper-result JSON, reasoning slice/pool, envelope, review, rare-dossier, translation, and site-content data files moved to Convex; obsolete `site-sync-*.ts` migrators deleted; `scripts/` and `packages/convex-mirror/src/` read through the Convex facades. |
| Explorer sync preserves edition ownership. | [explorer-sync.ts](../../packages/convex-mirror/src/explorer-sync.ts) skips evidence promotion by default (opt-in via `--promote-evidence`) and preserves `_editionOrder` on `slice` rows so `edition-cutover.ts` owns the published edition. |
| Hosted Explorer serves `onco.jlast.io`. | Separate Vite client in `packages/convex-explorer/` reading public Convex queries directly. See [what is live](../ARCHITECTURE.md#what-is-live). |

The [ledger coordinator](../../scripts/reasoning/ingestion-ledger.ts) has a separate switch (`ONCO_LEDGER_SOURCE=file`
for `docs/ingestion/ledger.jsonl`), independent of the content edition and site dataset locks.

The [evaluation archive](../evals/ARCHIVE.md) has an independent lifecycle. Explorer reads the registered
inputs, run history, test outcomes and scores from Convex. Rerunning a check does not publish a new
content edition or rewrite the public leaderboard.

## Materializing locally and in CI

A clean clone does not carry the [ignored `.convex-edition/` cache](../../.gitignore). Run:

```bash
bun run convex:materialize
# or on Node without Bun:
npm run convex:materialize
```

Both commands fetch Edition 37 and the 9 site tables from the public credential-free `publicExport` queries on
`expert-gazelle-103`, verify every file against `convex-edition.lock.json` and `convex-site.lock.json`, and
write `.convex-edition/<manifestSha256>/` and `.convex-edition/site/<manifestSha256>/`. Subsequent runs verify
the local cache and return in under a second with zero network calls. `npm run validate`, `npm run build:api`,
`npm run build`, `npm run dev` and CI workflows invoke `convex:materialize` automatically.

**Each download is about 450 MB of hosted Convex reads and egress**, so it happens once per pinned dataset, not once per
job. Workflows use [the materialize action](../../.github/actions/materialize/action.yml), which caches each dataset
under its lock hash ([guard](../../scripts/convex-download-guard.test.ts)). Local checkouts share
`~/.cache/onco/convex-edition` (`ONCO_EDITION_CACHE=off` disables it), and each real download is appended to
`~/.onco-modal/convex-downloads.jsonl`.

A new edition or site lock does not mean a full download. Revision bodies are kept by SHA-256 and only new ones are
fetched (a repeat export of Edition 59 went from 335 MB to 53 MB), by materialize, the publish readback and CI alike;
site tables whose SHA-256 is unchanged are reused. `ONCO_BODY_STORE=off` reads every body back from the server. The
Explorer sync likewise remembers its last hashes on this machine (`ONCO_SYNC_FULL_HASHES=1` reads them again).

## Follow-up operational items

| Item | Notes |
| --- | --- |
| Independent backup & hosted restore drill | Verify automated off-Convex snapshots of editions + blobs and run a hosted recovery drill. |
| Ingestion ledger default switch | Switch `ONCO_LEDGER_SOURCE` from `file` to `convex` after wave parity sign-off. |
| Public repository wording | Update [README.md](../../README.md#L5) and [LICENSE-DATA](../../LICENSE-DATA#L1) wording if needed to reflect Convex-hosted datasets. |

## References

- [Governance, product and ingestion](../DECISIONS.md#governance-product-and-ingestion)
- [Proposal questions 1 to 11](../DECISIONS.md#convex-cutover-and-data-architecture-proposal-questions-1-to-11)
- [Decisions A to F and cutover blockers](../DECISIONS.md#convex-shadow-phase-decisions-a-to-f-and-cutover-blockers)
