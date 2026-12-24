# FT7 Reconciliation — Phase 3 Full-Text Queue, Dispositions, Gaps, and Edition 68 Coverage

Pinned baseline: **Edition 68** (`seq: 68`, commit `2dfaed9182`, manifest `ac2b15da9063acb394b0c327aff4ee8c0676b91b1c48b874e7658474d8d71dd0`).
All counts below are deterministic (`$0` LLM calls, `0` hosted Convex reads/writes) against local Edition 68 artifacts, `docs/ingestion/ledger.jsonl`, `src/data/v3-backfill/`, and the local eval archive.

---

## 1. Phase 3 Full-Text Queue & Ledger Reconciliation

### Queue Accounting (`583` unique PMIDs, `0` duplicates, `0` unaccounted)

| Category | PMIDs | Notes |
|---|---:|---|
| Live in Edition 68 (full-text `paper-result`s) — Prior pools | **240** | Legacy pool flow (`ledger.jsonl`) |
| Live in Edition 68 (full-text `paper-result`s) — PILOT-25 v2 (Ed 66) | **21** | Plus `4` Pool-865 reopened papers (`33398162`, `36923281`, `28679654`, `29107330`) = **25** PILOT-25 papers |
| Live in Edition 68 (full-text `paper-result`s) — Scale Batches 1–6 (Ed 67) | **254** | `>= 1` mapped `paper-result` |
| Live in Edition 68 (`paper` entity, `0` mapped `paper-result`s) — Scale `batch-04` | **2** | `24610876`, `25424783` (all extracted rows P1-removed or quarantined in `unmapped.json`) |
| Excluded — Prior ledger `merge.noCancerResults` | **18** | Recorded in `docs/ingestion/ledger.jsonl` |
| Excluded — Scale protocol-only (`batch-01`..`batch-06`) | **44** | `5` B1, `6` B2, `4` B3, `5` B4, `20` B5, `4` B6 |
| Excluded — PILOT-25 protocol-only substitutions | **2** | `25849254`, `24906700` (Methods/Design, no Results section) |
| Open unmerged ledger Pool `867` (unextracted) | **2** | `41346252`, `38795024` |
| **Total** | **583** | Scale remaining queue (`300` lines) = **`256` extracted + `44` protocol-only** (`0` unaccounted) |

### Ledger Handling (`docs/ingestion/ledger.jsonl`)

`docs/ingestion/ledger.jsonl` (`2,508` events) is intentionally **left unmodified**:

- `packages/convex-mirror/convex/ledgerFormat.js` validates a fixed pool-lifecycle schema (`assign`, `run`, `merge`, `improve`, `trajectory`, `disposition`, `brief-replay`, `reopen`) with `pmids.length <= 256` and mirrors exact bytes to Convex.
- New-flow promotions (Editions 66, 67, 68) bypassed the legacy pool `assign`/`run`/`merge` cycle via `onco-pool-bundle-v1` + `pool-promote.ts`.
- Recording FT7 reconciliation in this companion document preserves full ledger-mirror parity.
- **Open legacy pools (`866–869`):** `12` unextracted PMIDs remain assigned in Wave 90 (`866`: `31570896`, `30924846`, `38897452`, `37010563`; `867`: `39843734`, `40659786`, `41346252`, `38795024`; `868`: `32493233`, `35608703`; `869`: `40273234`, `35393580`). Pool `865` (`4` PMIDs, disposed `blocked`) was extracted in PILOT-25.

---

## 2. Five Held Batch 22 Abstract-Sourced Rows

Per [W90-BATCH22-ABSTRACT-CHECK.md](W90-BATCH22-ABSTRACT-CHECK.md), Pools `858–862` added `229` results (`224` credited in `verification.byPmid`, `5` uncredited). Checked against Edition 68 `paper-results.json`:

- **Live status:** **0 / 5** present in Edition 68 (`29678146-tfrd-all-median`, `29678146-tfrd-all-hr`, `29880603-orr-ibrutinib`, `29958037-phq9-3m`, `29958037-phq9-6m`).
- **Parent papers in Edition 68:** All three are live with their credited full-text rows only (`29678146`: 8 FT / 0 abs; `29880603`: 13 FT / 0 abs; `29958037`: 8 FT / 0 abs).
- **Final disposition:** All 5 remain **held / unpromoted**. Four fail strict exact-substring matching (`U+2013` en dash, `U+2019` curly apostrophe, or spliced `…` context) and quotations are preserved verbatim; `29880603-orr-ibrutinib` passes strict matching but remains blocked by the mixed-source ledger credit rule.

---

## 3. Image-Only `<graphic>` JATS Table Coverage Gap

Deterministic XML scan across all **281** new-flow JATS XML files (`<table-wrap>` containing `<graphic>` with `0` XML `<tr>` rows):

| Scope | XMLs Scanned | All Image-Only `<graphic>` Tables | Result-Classified (Batch Gate) | Unique Papers |
|---|---:|---:|---:|---:|
| `pilot25` | 25 | **3** | — | **1** (`25314641`) |
| `batch-01` | 50 | **39** | 7 | **11** |
| `batch-02` | 50 | **10** | 8 | **4** |
| `batch-03` | 50 | **11** | 9 | **4** |
| `batch-04` | 50 | **5** | 5 | **1** |
| `batch-05` | 50 | **8** | 6 | **2** |
| `batch-06` | 6 | **0** | 0 | **0** |
| **Scale Batches 1–6** | **256** | **73** | **35** | **22** |
| **All 281 New-Flow Papers** | **281** | **76** | — | **23** |

This reconciles the two earlier figures: **`35`** counted only result-classified (efficacy/safety) image-only tables flagged by the batch coverage gates (`7+8+9+5+6+0`), whereas **`73`** counted all `<table-wrap>` `<graphic>`-only elements across Batches 1–6 (including baseline/exposure/schema tables). Including PILOT-25 (`3` tables in `1` paper), the verified total is **76 image-only tables across 23 unique papers**.

---

## 4. Edition 68 Explorer Coverage, Trust Labels & Spend

### Live Corpus Totals (Edition 68)

- **Entities:** `28,671` (`5,736` papers, `7,480` trials)
- **`paper-result`s:** `111,020` (`93,804` legacy checked + `6,910` `checked` + `10,306` `quoted`)
- **`entryRules`:** `6,467` (`5,222` `checked` / `1,243` `quoted` / `2` `inferred`)
- **Repo `v3-sidecars` (`src/data/v3-backfill/`):** `1,935` files
- **Reasoning graph:** `74` slices, `39,167` claims, `38,501` defeaters, `37,794` bindings, `9,739` cohorts, `930` model-inputs, `141` consumers, `77` decision-models, `35` cohort-protocols

### New-Flow 281 Papers (`25` PILOT-25 + `256` Scale B1–B6)

- **Papers live:** `281 / 281`
- **`paper-result`s:** `17,216` (`6,910` `checked` [B1, B3, B6] / `10,306` `quoted` [PILOT-25, B2, B4, B5])
- **`entryRules` (attributed to the 281 PMIDs):** `2,101` (`867` `checked` / `1,232` `quoted` / `2` `inferred`)
- **`v3-sidecars`:** **217** synced in `src/data/v3-backfill/` (`23` PILOT-25 + `194` Scale `checked`; `14,331` entries), **45** `batch-04` `quoted` sidecars cleanly held back (`2,193` entries, `0` leaked), **19** papers with `0` v3 fields
- **Post-Edition-68 primary trial links:** **242** verified NCT + **10** verified ISRCTN (**252 / 281 = 89.7%** verified registry), **20** synthetic `trial-pmid-*`, **9** unlinked non-trial papers; **0 / 10** retired synthetic stubs remaining
- **Total extraction + audit spend:** **$42.1678** (`$7.4181` pilot + `$34.7497` scale; **$37.8286** production-only across the 281 papers)
