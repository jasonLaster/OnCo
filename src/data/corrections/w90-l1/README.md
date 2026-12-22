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

The twelve-bundle chain (p1, p2, q1, q2, r3, s1 to s7) is consolidated for promotion. `p1` and `q1-l5-p1` are shipped and stay as they are. The ten later bundles are replaced by `t1-l-consolidated.bundle.json` and `.guards.json`: one row per key at its last revision, with `oldSha256` the first old hash of the chain and `newSha256` the last new hash. 434 guarded keys across all twelve labels were checked: every chain is continuous (each hop's old hash equals the previous new hash, including the 11 keys the shipped bundles also touched), and all 423 consolidated keys sit at the first old revision in Edition 47, so no unrelated overwrite. 10 keys were touched more than once (the duplicates in the combined promotion dry-run): 31492766-erse-rr-egfr-tki and 41832987 tumour-1 to 7, luminal and hr. The consolidated bundle holds 292 paper results, 74 claims, 24 defeaters, 4 bindings and 18 entities (412 rows) and adds none. The 429 per-hop change entries are kept with a `label` naming the original bundle. The source receipts under `receipts/` are unchanged.

## Evidence verification (final pass)

Which receipt covers which kind of slot. This replaces the earlier statements that supplements were "not enabled" (676, 677, 705 only: those three strict runs did not fetch supplements, so 16 slots in each stay leads) and that figures were "not re-read":

| Evidence | Covered by | What it shows |
| --- | --- | --- |
| Main-text XML and tables | `676`, `677`, `681`, `701`, `702`, `704`, `705`, `l2-l7`, `l3`, `l4`, `l6`, `l8`, `l9` strict span runs | quote found in the body, a table or a caption; supplements counted as leads only in 676, 677 and 705 |
| Supplement tables and figure captions | `l2-l7` (supplements enabled, 23 matched) and `705-supplement-leads` | 16 of 16 40860669 rows and the 41142474 Table 7 rows |
| Figure, table-image and supplement-image values | `r3-figures` guards (read from originals; the span run does not check images) and `evidence-verification.json` | risk sets, SA8 forest plots, clocks |
| The 41 supplement-separate slots (33 rows) | `receipts/evidence-verification.json` | per slot: unchanged baseline quote, changed locator only, or changed claim, with the exact locator and what was re-read from the original |

Re-read from the originals in this pass (not from the receipts): the 34702260 eTable 11 row (PDF p.13), all 16 40860669 rows (Table S7 for OS and Table S9 for DFS in `peerj-13-19888-s001.docx`, each an exact row match under that caption), the 41142474 Table 7 rows and Figure 4 panel (c) legend, the 41832987 Table S9 Luminal A TP53 row, 34709929 Figure 5B–C numbers at risk (original image), 39592577 Supplementary Figure 33a and 33b on PDF p.54 (all five SA8 rows), and 31785830 clocks (Methods, Fig. 2 and Fig. 4 captions define time from randomisation for local, in-field, DFS and OS; none is stated for distant recurrence).

Changed claims in those 33 rows: 34702260-total-cost (new sourceConflict), 41142474 tumor-to-cd8 and cd8-to-tumor (new sourceConflict), and the 16 40860669 locators (quote unchanged). All others keep their baseline quote and only had other fields corrected. No changed row is held.

## Edition 48 repair (Modal run 20261221-180726)

The consolidated bundle was replayed on Edition 48 (pin `68b23a2f6`, one added defeater, no overlap with these keys). `validate` passed. Two jobs failed and are repaired here:

- **Numeric claim gate (20 unsupported tokens in 7 claims).** Numbers a claim states must come from a result it cites, a quote, a search or a premise. Removed, not sourced: the figure and table numbers in the two `41142474` proximity claims (now "the paper's figure legend" and "its supplemental table"); the derived 87.7% and the divisor 66 in `12966422-orr-claim` (the result's sourceConflict still records both); the doublet-versus-triplets hazard ratio 1.05 (0.87 to 1.25) in `31582542-ind-pfs-medians-claim`, because no cited result carries it and a new result row would break the zero-add rule; and the data-cut date and 5- and 6-year wording in the three `34709929` claims (now "later, longer follow-up reports exist"). The gate itself is unchanged.
- **Seven stale review labels** (27426056, 30914433, 31388834, 35011579, 36859416, 40971094, 41142474). The corrected rows no longer use some labels the pinned reviews decide. Each pinned review was run through `carryReview` (scripts/carry-paper-result-reviews.ts) against the corrected results: every decision that still checks is kept word for word, and the 33 whose label no result uses are dropped. They are carried in the bundle's `paperResultReviews`, which replaces each PMID's review row. Renamed labels that would otherwise have been left open took the earlier decision for the same measure: five 31388834 Table 2 p-value endpoints and the 40971094 survival endpoint (`none`), and for 35011579 Tie2+CD14 the `os` endpoint with the paper's own sentence as evidence, a continuous biomarker group and an outcome group. `check-paper-result-reviews.ts` passes and `--unanswered` is empty for all seven with the overlay.
- **Closure ratchet (citeClosure 184 over the 169 ceiling, gates.test.ts).** Earlier L2 to L7 findings removed 16 `disputes` evidence lines from 11 claims: null-interval regional or sibling subgroups (CheckMate 214 Japanese, GALLIUM China, SECRAB CMF) whose estimates agree in direction. The ratchet counts every such stratum under a positive effect claim that the claim does not cite, and the evidence schema has only `supports` and `disputes`, so removing the line leaves 16 uncited strata (168 became 184). The same lines in sibling claims already carry the qualifier "The interval includes no difference" and the exploratory-analysis notes. They are restored exactly as in Edition 48, which leaves the 11 claims identical to their baseline: their bundle rows, guards and change entries are removed (bundle now 74 claims, 412 guarded rows, 429 change entries). The findings are withdrawn in this bundle and not applied. If the owner wants those lines gone, the ceiling or a neutral evidence direction would have to change; neither is done here. `citeClosure()` is back to 168 with and without the overlay.

Guards for the seven edited claims were refreshed. `receipts/evidence-verification.json` lists the changes.

## Adjudication of 41832987-tumour-23 (TP53, ATM versus sporadic luminal A)

Results prose: 10.3% versus 27.7%. Table S9, Luminal A, TP53: ATM 3 of 29 (10.3%) versus sporadic 354 of 1,632 (21.7%). 354/1632 = 21.69%, and no count in S9 gives 27.7%. The row now carries the count-supported table values with counts, the prose sentence verbatim as a `sourceConflict`, and a note that author confirmation was not obtained. The comparator is therefore qualified rather than settled. The adjacent CCND1 values (31.0% and 16.6%) agree in both sources.

See `FINDINGS.md` for the per-finding fixed/partly/blocked map, `proposals.json` for source-backed offline proposals for unnamed and review rows, `reopen-worksheets.json` for the two reopened exclusions and `LEDGER.md` for the ledger viability report.

## Not applied, unresolved or blocked (superseded in part by FINDINGS.md)

Applied only where I read the raw source. These items are **not** in any bundle:

- **Figure- or image-only evidence.** Superseded by the consolidated bundle and the evidence section above: 34709929 Fig. 5B–C risk sets, 31221782 Table 2 image, the 31537689, 31645648 and 31582542 clocks, 31492766-erse-rr-egfr-tki and 41832987 tumour-1…7, luminal and hr were read from original images and are in `t1-l-consolidated`. See the next section for what was re-read in the final pass. Direction stays unresolved where a source disagrees with itself, and no HR is inverted.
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
