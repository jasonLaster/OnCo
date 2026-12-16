# Decisions log

This register consolidates product, governance, ingestion and storage decisions taken by the owner, together with open questions that still wait for an owner decision. Every entry comes directly from an in-repo source document; open questions keep their source wording and remain undecided until recorded otherwise.

For the current architecture and surface boundaries, see [the architecture overview](ARCHITECTURE.md) and [the Convex overview](convex/README.md).

## Decisions taken

| Date | Status | Decision | Source |
| --- | --- | --- | --- |
| 2026-09-21 | taken | `onco.cc` is a public, signed-out site and stores nothing personal. Sign-in, roles, cancer type and case data moved to the separate signed-in site `me.onco.cc`, and the WorkOS and Supabase account flows were removed from this repository. | [HEALTH-DATA-COMPLIANCE.md](HEALTH-DATA-COMPLIANCE.md#health-data-compliance-for-onco-accounts) |
| 2026-09-28 | taken | Product changes wait for the owner; data changes ship on their own. `scripts/change-class.ts` classifies every diff as `data`, `product` or `neither`, `scripts/ship.sh` refuses unapproved product changes, and proposals go through `scripts/propose-product-change.sh` to `/admin/` for pull-request merge approval. | [PRODUCT-APPROVAL.md](PRODUCT-APPROVAL.md#the-line), [AGENTS.md](../AGENTS.md#never) |
| 2026-10-09 | taken | Standing repository trust and quality rules: never invent a fact, figure, citation or date; resolve every DOI or PubMed ID before citing; never alter quotations; never store secrets or patient data in the repository; never lower a test floor or raise a budget to pass a test. | [AGENTS.md](../AGENTS.md#never) |
| 2026-12-12 | taken | Verify supplement quotes deterministically against the PDF text layer (`pdftotext`) and DOCX XML (`matched-supplement`). With the owner's ruling that licences are no barrier, `fulltext-digest.ts --supplement --ocr` runs `marker-pdf` 2.2.1 for image-only pages as leads only; Mistral OCR is not adopted. | [PARSERS.md](ingestion/PARSERS.md#smallest-next-step), [Recommendation, ranked](ingestion/PARSERS.md#recommendation-ranked) |
| 2026-12-15 | taken | Decision E: split pure Zod reasoning schemas into `src/lib/reasoning/schemas.ts` (`argument-schema.ts`, `decision-schema.ts`) and import them directly from `packages/convex-mirror/convex/graphSchema.js`, deleting the checked-in `graphSchemaBundle.js` and its build script. | [PHASE-3.md](convex/PHASE-3.md#decision-e-taken-the-bundle-is-gone) |
| 2026-12-16 | taken | Git stays authoritative for the corpus and `docs/ingestion/ledger.jsonl` stays authoritative for the ingestion ledger by default (`ONCO_LEDGER_SOURCE=file`). Convex holds shadow editions, the Explorer read model, the ledger mirror and ops telemetry; cutover remains undecided. | [SHADOW-RUNBOOK.md](convex/SHADOW-RUNBOOK.md#convex-shadow-integration-the-runbook-and-the-ledger), [INGESTION-WORKFLOW.md](INGESTION-WORKFLOW.md#mirroring-the-ledger-and-switching-coordinators) |

## Open owner decisions

### Governance, product and ingestion

| Date | Status | Open question or decision waiting for the owner | Source |
| --- | --- | --- | --- |
| 2026-09-28 | open | Account-level Vercel enforcement: whether to restrict Vercel production deployments to a branch only the owner merges and whether to place `/admin/` behind Vercel deployment protection (both settings live in the owner's Vercel account, outside this repository). | [PRODUCT-APPROVAL.md](PRODUCT-APPROVAL.md#what-this-does-not-do-stated-plainly) |
| 2026-12-12 | open | Display wording for OCR leads: whether and how `extracted-ocr` values (if stored) are shown to readers ("read from a figure"; "that wording is a product decision for the owner"). | [PARSERS.md](ingestion/PARSERS.md#provenance-using-extracted-text-without-breaking-verified-quote) |
| 2026-12-15 | open | Switching ingestion ledger authority to Convex: after one full wave with no new duplicate assignments and passing `parity`, whether to give the go-ahead to set `ONCO_LEDGER_SOURCE=convex` on every coordinator. | [INGESTION-WORKFLOW.md](INGESTION-WORKFLOW.md#mirroring-the-ledger-and-switching-coordinators) |

### Convex cutover and data architecture (proposal questions 1 to 11)

Raised in the 13 December 2026 proposal and recorded as unchanged and still open in Phase 0 (15 December 2026):

| Date | Status | Open question (quoted from source) | Source |
| --- | --- | --- | --- |
| 2026-12-13 | open | **1. Scope.** "Approve Phases 0 to 3 now and decide Phase 4 later, or Phases 0 to 2 only?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **2. Ownership.** "Whose Convex team holds the project, who pays, who holds admin keys? The upstream repository and this working branch have different owners." | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **3. Rights.** "May copies marked `TDM`, and non-commercial copies, be stored on a third-party cloud at all? If so, which region: US East, or Ireland at 1.3 times the price?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **4. Transparency.** "Is a published per-edition change log an acceptable replacement for public git history of the data? Should public snapshots also be committed to a public data repository?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **5. Promotion authority.** "Does the rule that data ships without waiting extend to automatic promotion of a changeset that passes its gates, or does an integrator approve each one?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **6. Second store.** "Where does the blob and edition mirror live?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **7. Traces.** "Should Modal traces and worker transcripts (948 MB, on one machine) be custodied? They can contain local paths and account details, and the ledger's rule is that nothing published holds either." | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **8. Contributors.** "Is a pull request carrying a changeset file an acceptable path for outside contributions if entities ever move?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **9. Retention and takedown.** "How long are superseded revisions and withdrawn blobs kept, and who can order a deletion?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **10. Agent identity.** "Hashed tokens in a table as proposed, or an identity provider the owner already trusts?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |
| 2026-12-13 | open | **11. Review surface.** "Is a script that prints a changeset diff enough for Phase 3, or is an `/admin/` page a condition of cutover?" | [CONVEX-DATA-PROPOSAL.md](CONVEX-DATA-PROPOSAL.md#open-questions-for-the-owner), [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make) |

### Convex shadow-phase decisions (A to F and cutover blockers)

Raised during Phases 0, 3A and 3B and confirmed still open after the shadow integrations through wave 72 (Decision E was taken on 15 December 2026):

| Date | Status | Decision waiting for the owner | Source |
| --- | --- | --- | --- |
| 2026-12-15 | open | **Decision A (Normalise git's corpus):** Normalise git's corpus so both sources print one fingerprint (removing 23,198 `undefined`-valued keys from slices and 64 from results and reordering 92 rows, with a new baseline for every pool worker), or define parity on the schema's normal-form output and leave git as it is? | [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make), [PHASE-3.md](convex/PHASE-3.md#decisions-the-owner-still-has-to-make), [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner) |
| 2026-12-15 | open | **Decision B (Raw-row copy in Convex):** Keep a raw-row copy in Convex (59,771 rows, 1,099 extra bodies at Phase 0) so every repeated ID stays inspectable, or let git history be the record of the raw files? | [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make), [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner) |
| 2026-12-15 | open | **Decision C (Staged rows after promotion):** Keep staged rows after promotion as the audit trail of who proposed what, or prune them? | [PHASE-0.md](convex/PHASE-0.md#decisions-the-owner-still-has-to-make), [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner) |
| 2026-12-15 | open | **Decision D (Order of applicability notes):** On 1,413 claims whose notes are listed in an order the store does not keep, sort them in the schema or display (product change), store them as a list (schema change), or accept sorted edition order and define parity on the normal form? | [PHASE-3.md](convex/PHASE-3.md#decisions-the-owner-still-has-to-make), [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner) |
| 2026-12-15 | open | **Decision F (Token scope holders):** Which agent or person holds `stage`, which holds `promote`, and are `promote` and `export` ever the same holder? | [PHASE-3.md](convex/PHASE-3.md#decisions-the-owner-still-has-to-make), [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner) |
| 2026-12-15 | open | **The edition loader:** Whether to write and approve the product-classified loader (via `scripts/propose-product-change.sh`) that reads `paperResults` and the argument graph from an edition's two files in place of `src/data`, needed to test the second half of Phase 0's cutover condition (gates passing from an edition). | [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner), [SHADOW-RUNBOOK.md](convex/SHADOW-RUNBOOK.md#three-of-three-what-is-proved-and-what-waits) |
| 2026-12-15 | open | **A cloud deployment:** Which account and deployment to open, where its tokens live, and lifting the loopback-only rule in the driver so Step 8's hosted recovery drill and measurements can run. | [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner), [SHADOW-RUNBOOK.md](convex/SHADOW-RUNBOOK.md#three-of-three-what-is-proved-and-what-waits) |
| 2026-12-15 | open | **Where the shadow sync runs:** After each merge to `main`, by whom, with which token, and where receipts are kept. | [PHASE-3B.md](convex/PHASE-3B.md#what-still-waits-for-the-owner), [SHADOW-RUNBOOK.md](convex/SHADOW-RUNBOOK.md#three-of-three-what-is-proved-and-what-waits) |
