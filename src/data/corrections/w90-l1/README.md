# Wave 90 audit corrections: L1 (pools 676–681) and L5 (pools 700–705)

Git-only correction artifacts for the independent audits in `~/onco-evals/schema-v3-sync/audit/L1.md` and `L5.md`. Base: Edition 42 as pinned by `convex-edition.lock.json` (manifest `5c4380f9…3436944`). Nothing here writes to Convex, changes a lock, edits `.convex-edition/`, or ships a tooling change. Promotion is a separate, gated step for the release operator.

## What each bundle is

Each correction is a pair:

- `<label>.bundle.json`: an `onco-pool-bundle-v1` overlay. It **replaces** rows by their existing keys (result id within a PMID, graph member key within a slice, entity id). It adds no row. Apply offline with `ONCO_POOL_OVERLAY=<bundle> npm run validate`.
- `<label>.guards.json`: for every replaced row, the SHA-256 of its canonical JSON before (`oldSha256`) and after (`newSha256`), plus a `changes` list with severity, source locator, before and after text.

`corrections.test.ts` replays the bundles in label order against the pinned edition, entirely offline. A row must be at its old revision, or already at the new one (idempotent after a later edition carries the fix). Any other revision fails the replay. It also checks that no row count changes (zero adds), that every result passes `PaperResultSchema`, and that replaying twice is stable.

| Bundle | Scope |
| --- | --- |
| `p1` | L1 P1: 31573078 VAS denominator, 31492766 cetuximab subgroup arms, 34717692 summary (people not toxicities) |
| `p2` | L1 P2/P3 that could be verified against text, tables or supplements I could read |
| `q1-l5-p1` | L5 P1: 37681577 (three), 32130895, 33268821 (two), 41832987-tumour-23 |
| `q2-l5-p2` | L5 P2/P3 on named rows |
| `r3-figures` (now in `t1-l-consolidated`) | Findings settled by reading original figure, table-image and supplement pages (EMN01, MCL0208, TARGET, CASTOR/POLLUX, CLL14, ERSE, Park, Yadav) |

`MANIFEST.md` is the generated changed-row manifest (every guarded row, including downstream claims and paper summaries). Regenerate it from the guards files.

## Consolidated final-value bundle (Edition 47 pin `80c10fd9c`)

The twelve-bundle chain (p1, p2, q1, q2, r3, s1 to s7) is consolidated for promotion. `p1` and `q1-l5-p1` are shipped and stay as they are. The ten later bundles are replaced by `t1-l-consolidated.bundle.json` and `.guards.json`: one row per key at its last revision, with `oldSha256` the first old hash of the chain and `newSha256` the last new hash. 434 guarded keys across all twelve labels were checked: every chain is continuous (each hop's old hash equals the previous new hash, including the 11 keys the shipped bundles also touched), and all 423 consolidated keys sit at the first old revision in Edition 47, so no unrelated overwrite. 10 keys were touched more than once (the duplicates in the combined promotion dry-run): 31492766-erse-rr-egfr-tki and 41832987 tumour-1 to 7, luminal and hr. The consolidated bundle holds 292 paper results, 85 claims, 24 defeaters, 4 bindings and 18 entities (423 rows) and adds none. The 442 per-hop change entries are kept with a `label` naming the original bundle. The source receipts under `receipts/` are unchanged.

## Adjudication of 41832987-tumour-23 (TP53, ATM versus sporadic luminal A)

Results prose: 10.3% versus 27.7%. Table S9, Luminal A, TP53: ATM 3 of 29 (10.3%) versus sporadic 354 of 1,632 (21.7%). 354/1632 = 21.69%, and no count in S9 gives 27.7%. The row now carries the count-supported table values with counts, the prose sentence verbatim as a `sourceConflict`, and a note that author confirmation was not obtained. The comparator is therefore qualified rather than settled. The adjacent CCND1 values (31.0% and 16.6%) agree in both sources.

See `FINDINGS.md` for the per-finding fixed/partly/blocked map, `proposals.json` for source-backed offline proposals for unnamed and review rows, `reopen-worksheets.json` for the two reopened exclusions and `LEDGER.md` for the ledger viability report.

## Not applied, unresolved or blocked (superseded in part by FINDINGS.md)

Applied only where I read the raw source. These items are **not** in any bundle:

- **Figure- or image-only evidence I did not re-read:** 34709929 PFS subgroup risk sets (Fig. 5B–C); 31221782 response-evaluable denominators (Table 2 image, 8 rows); 31537689 six enrolment clocks and 31645648 two diagnosis clocks (axis labels); 31582542 nine induction clocks (captions are not in the XML); 31492766-erse-rr-egfr-tki population (supplemental Fig. 2, only a label change); 41832987 tumour-1…7 denominator flags (Fig. 1A–C, S4) and the carrier/sporadic direction in `luminal` and `hr` (Fig. 3E and B). Direction stays unresolved and no HR is inverted.
- **Other pools' rows:** later 5- and 6-year CLL14 records (PMIDs 37072421, 39082668) need `supersedes` on their own rows.
- **31582542 scoping and frailty binding** (three-arm rows bound to MPR versus Rd; `fit-or-intermediate` on fit-only rows): needs a split of rows or a vocabulary decision.
- **Unnamed results.** `onco-pool-bundle-v1` replaces a result by `id`. Rows without an id (33268821 `@13`–`@15`, 40860669 `@6`, 38992094 `@11`–`@15`) cannot be addressed without a content-key aware change to `pool-bundle.ts`/`result-key.ts`. That is a production tooling change, so it is reported, not made.
- **Review payloads** (`paperResultReviews`, for example the 35149535 group decisions) are not covered by the guard format. Row bodies are corrected; review payloads are not.
- **34687398-dlt arms B and C** are described in the claim, not as structured zero rows: the source prints no numeral for them and the number checker rejects an unquoted 0.
- **33268821 Wilcoxon tests (Supplementary Fig. 11c–e) and 32130895 group fields** are only noted in text.
- **Reopened exclusions 40273234 (pool 701) and 35393580 (pool 703).** No result rows were authored. Review notes: 40273234 reports TCGA_LIHC and LIRI-JR_LIHC high-EPO survival comparisons (Results, Fig. 1E; P = .0017 and .0270 per the audit); 35393580 reports CD8-stratified CAST analyses (Fig. 6b–m, n = 214/248/141/82 high-CD8 strata, with one worse high-CAST pancreatic panel). Both are descriptive prognosis with unknown clocks and no HR read from curves. I did not re-read the figures. The ledger is append-only and has no command that revokes a merged exclusion (see below).

## Ledger (`ONCO_LEDGER_SOURCE=file`)

`ingestion-ledger.ts` supports `plan`, `record`, `disposition`, `merge`, `replay`, `improve` and related commands. None records a correction to already landed rows or revokes a merged exclusion. A dry run of `record --kind fix --pool l1-l5-corrections` produced a single `run` event with zero results added or changed, which says nothing about verification, so I did not append it. Gaps: no correction event type, no disposition revocation for 701/40273234 and 703/35393580, and no ledger rows for the pool 702 gap (L5 ledger 173 of 174). The per-pool verification receipts in `receipts/` are plain JSON summaries of strict span runs and are not ledger events.

## Required gates (not run)

Modal gates are held. Before promotion: `onco-modal-runner` for `validate`, `typecheck` and the gates suite, then an independent recheck of the rows listed above as unresolved and of the P1 rows' rendered public bodies.
