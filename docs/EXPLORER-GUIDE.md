# OnCo Explorer guide

OnCo Explorer (`packages/convex-explorer/`) is a standalone, read-only React and Vite application that queries OnCo's public Convex read model (`packages/convex-mirror/convex/`). It lets readers, reviewers and editors inspect entities, full-text paper results, source conflicts, clinical reasoning slices, immutable editions and per-row revision history live over WebSockets.

## Where Explorer fits

Convex (`expert-gazelle-103`) is the live source of truth for content, by the owner's decision of 16 December 2026.
Phases 1 to 3 of the cutover are complete ([Cutover status](convex/CUTOVER.md)): Git holds the software and two
content pins (`convex-edition.lock.json` and `convex-site.lock.json`).

- **The Explorer** (`packages/convex-explorer/`, served at `onco.jlast.io`) is the live web application, built
  with React and Vite. It reads public Convex queries, two read-only actions (`articles:getArticle` and the eval
  trace inspector) and one write-only reader feedback mutation (`explorer:submitFeedback`), plus small static JSON
  assets under `public/data/`.
- **Legacy surfaces removed:** The static Next.js site (`src/app/`, `src/components/`, `next.config.ts`) was
  removed from this fork on 24 December 2026 (`onco.cc` remains upstream's). Interactive decision aids and
  `/decisions` were removed on 27 December 2026; decision models and options remain in the argument graph for
  the reasoning kernel, proof bundles, Lean certificates and evaluations.

Explorer has zero `src/data` imports, holds no static corpus snapshot and carries no credentials (`packages/convex-explorer/src/isolation.test.ts`). This guide carries no corpus counts; for the dated scale table see [System architecture](ARCHITECTURE.md), and for the Convex read model and sync details see [Convex Explorer architecture](convex/EXPLORER.md) and [Convex operations](convex/OPERATIONS.md).

## Quick start (Bun)

1. Ensure a Convex deployment is running (for local development, `npm run mirror:local` runs the local Convex backend on `http://127.0.0.1:3210`).
2. If the deployment has no matching published edition, set it up first with the edition bootstrap in [Convex operations](convex/OPERATIONS.md#build-from-an-edition). Then, from the repository root, populate the Explorer tables with the single-process in-memory sync. It runs on Node through tsx, never Bun ([why](convex/OPERATIONS.md#runtime-for-revision-writers)). The default sync writes derived tables only and refuses unless the deployment's published edition matches the repository pin; **write operation, not run here**:
   ```sh
   npx tsx packages/convex-mirror/src/explorer-sync.ts sync
   ```
3. Start the Explorer from `packages/convex-explorer/`:
   ```sh
   cd packages/convex-explorer
   bun install
   bun run dev
   ```
   Open `http://127.0.0.1:4173/`.

By default Explorer connects to `http://127.0.0.1:3210`. To point at another Convex deployment, set `VITE_CONVEX_URL` before starting Vite or building; never place a secret or admin token in `VITE_CONVEX_URL`.

To verify the package locally:

```sh
cd packages/convex-explorer
bun run typecheck
bun run test
bun run build
```

## Navigation, shortcuts and shareable URLs

The primary reader interface (`packages/convex-explorer/src/evidence/EvidenceApp.tsx`) routes across **Home** (`/`), **Claims** (`/claims`), **Graph** (`/graph` and `/graph/<slice-id>`), **Entities** (`/entities`, `/entities/<kind>` and `/entities/id/<id>`), **Trials** (`/trials`), **Docs** (`/docs` and `/docs/<slug>`) and **Blog** (`/blog`). Operational and workbench routes (`packages/convex-explorer/src/router.ts`) serve **Catalog** (`/catalog`), **Entity** (`/entity/<id>`), **Slices** (`/slices`), **Conflicts** (`/conflicts`), **Ingest** (`/ingest`), **Ops & Admin** (`/ops`, `/admin`), **Evals** (`/evals`) and **Review** (`/review/`). Old `/ask` links redirect to Getting started (`/#getting-started`), and `/decisions` was removed on 27 December 2026.

- **Keyboard shortcut:** Press `/` anywhere outside an input, textarea, select or open modal dialog to focus the active search box (or jump to `/catalog` if the current view has no search box).
- **Header actions:** Click the magnifying glass (**Search catalog**) to jump straight to `/catalog` and focus search, or click the sun/moon toggle (**Use light mode** / **Use dark mode**) to switch themes.
- **Shareable URLs:** Except on Ask, which keeps questions out of the address, every view, search term, kind filter, sort order, slice tab and open revision drawer is stored in the path and query of the address (for example `/catalog?kind=paper&sort=results` or `/slices/<slice-id>?kind=claim`), so links can be shared and browser Back/Forward works directly.
- **Connection status:** When connected, **Overview** shows `Connected to Convex · <url>`. If the WebSocket drops for more than 2.5 seconds, a warning banner states `Disconnected from Convex at <url>. Retrying automatically.` Before the first sync finishes, Explorer displays **Waiting for the first sync** with the Bun sync command and updates automatically when the sync completes.

## The six views

These six sections were written on 16 December 2026. On 18 December 2026 the query names and limits
in them were checked against the code, and the addresses were changed from the older `#/` form to
paths. The labels and link parameters they quote were not rechecked. [More pages](#more-pages) lists
the seven pages added since.

### 1. Overview (`/`)

Heading: **Knowledge graph & evidence**.

- **Quick search:** Enter a term in `Keyword, PMID, NCT or entity ID` and press **Search** to open **Catalog** with that query.
- **Exact corpus metric strip:** Seven clickable cards show exact corpus totals computed during sync:
  - **Entities** (links to `/catalog`)
  - **Evidence rows** (links to `/conflicts?all=1`)
  - **Paper results**, with `<N> full-text papers` below (links to `/catalog?kind=paper&sort=results`)
  - **Claims** (links to `/conflicts?all=1&kind=claim`)
  - **Defeaters**, with exact open defeaters `<N> open` from `totalOpenDefeaters` (links to `/conflicts?all=1&kind=defeater`)
  - **Source conflicts**, with `<N> papers` below (links to `/conflicts`)
  - **Clinical slices** (links to `/slices`)
- **Browse by kind:** Lists every entity kind with its count, proportional bar and total connection count (`<N> kinds · <M> connections`). Clicking a kind opens **Catalog** filtered to that kind.
- **Publication & Recent editions:** Shows the published edition number (`Edition #<seq>` or `No published edition`), the synced Git commit short SHA, the `Content SHA-256` digest, `Catalog synced <timestamp>`, and the latest 3 editions with an **Audit trail →** link to `/editions`.

### 2. Catalog (`/catalog`)

Heading: **Catalog** (with `<N> entities` beside it).

- **Search and direct identifier lookup:** The search box (`Keyword, PMID, NCT or entity ID`) searches entity names, `aka` aliases, PMIDs, DOIs and `Trial.nct` identifiers. Exact entity IDs, 6 to 9 digit PMIDs and `NCT` registry IDs are checked via direct indexes first and pinned at the top unless you pick an explicit sort order.
- **Filters and sort:**
  - **Full-text only** checkbox (`?full=1`) restricts results to records with indexed full-text results.
  - **Sort by** menu offers **Relevance** (available when a search query is entered), **Name**, **Most results** and **Most conflicts**.
  - Kind pills (**All kinds** when searching, plus one pill per kind with its count) toggle the active kind filter.
- **Browse defaults:** With no search query, Catalog defaults to `cancer` (or `paper` when **Full-text only** is checked). Unqueried `paper` and `trial` views default to **Most results**; other kinds default to **Name**.
- **Result cards and limit:** Each card shows kind and metadata tags (year, phase, status, journal, paper type, PMID, NCT, `Full text`), name, TL;DR and result, conflict and edge counts. Catalog loads up to **100** records per request (`Up to 100 search matches` or `Up to 100 records per kind`, matching `explorer:searchEntities` limit `100`).

### 3. Entity (`/entity/<id>`)

Opened from any Catalog card, connection edge or direct link using an entity ID, PMID or NCT ID.

- **Header card:** Breadcrumb (`← <Kind> catalog`), metadata tags, entity name, `entityId`, external links (**PubMed**, **DOI** and ClinicalTrials.gov for `NCT` IDs), **TL;DR**, full summary, result/conflict/edge totals and jump buttons (**Paper results ↓** for papers and trials, and **Connections ↓**).
- **Record details:** Structured fields with kind-specific priority fields expanded first (trials: phase, enrolled, enrollment, arms, outcomes, result; papers: authors, journal, findings, caveats; other kinds: aliases, mechanism, indications, description), followed by a collapsible **Raw JSON** view.
- **Full-text paper results** (shown on `paper` and `trial` entities):
  - Filter box (`Filter results, populations or source text`), **Conflicts only** checkbox and, on trials with linked papers, a **Paper** selector (**Trial preview** or individual `PMID <pmid>` choices).
  - On a paper (or when a specific PMID is selected on a trial), `explorer:getPaperResults` loads up to **300** rows (`First 300 rows per paper`). In **Trial preview** mode, `explorer:getEntity` resolves up to 6 linked paper edges and previews up to **40** rows from each of up to **4** linked PMIDs (`Preview of up to 40 rows from each of four papers. Select a PMID for more.`).
  - Each result card displays the formatted estimate, population and subgroup details, **Source** passage (with **Source ↗** link when a URL is present), optional **Header** and **Context** passages, **Revision History** button and **Raw JSON**. Rows with a source conflict display a highlighted **Source conflict** box showing the conflict note, **Kept source** and **Conflicting source** side by side.
- **Connected graph** sidebar:
  - Displays `<loaded> of <total> edges loaded` (capped at **350** edges per entity by `explorer:getEntity`), a **Filter connections** search box, and collapsible groups by target kind showing direction (`in` or `out`), relation name and links to neighbouring entities.

### 4. Slices (`/slices` and `/slices/<slice-id>`)

Heading: **Reasoning slices** (with `<N> clinical slices`).

- **Slice list sidebar:** Filterable with **Find a slice**, sorted by claim count descending. Each slice lists its title, `<claims> claims`, and exact defeater standing (`<openDefeaters> open / <defeaters> defeaters`).
- **Slice workbench:** Shows the slice ID, a **Revision History** button for the slice record itself, the slice title and seven evidence kind tabs with exact per-slice counts:
  - **Decision model** (`decision-model`)
  - **Claim** (`claim`)
  - **Defeater** (`defeater`)
  - **Cohort** (`cohort`)
  - **Binding** (`binding`)
  - **Model input** (`model-input`)
  - **Consumer** (`consumer`)
- **Limit:** Selecting a tab loads up to **150** hydrated rows for that kind (`<shown> of <total> shown · Up to 150 rows per kind`, matching `explorer:getSlice` limit `150`). Each row renders as an evidence card with **Revision History** and **Raw JSON**.

### 5. Conflicts (`/conflicts`)

Heading: **Source conflicts & evidence**.

- **Controls:** Search box (`Search evidence, populations, endpoints or PMID`), **Conflicts only** checkbox (checked by default; unchecking adds `?all=1` to browse all evidence rows) and **Evidence kind** dropdown (**All kinds** when searching or filtering conflicts, plus **Paper result**, **Claim**, **Defeater**, **Decision model** and **Cohort**).
- **Cards and links:** Each result renders an evidence card with its kind tag, a link to either `Paper · PMID <pmid> →` (for paper results) or `Open slice →` (for reasoning rows), the **Source conflict** comparison box when conflicted, **Revision History** button, row key, sequence number and **Raw JSON**.
- **Limit:** Loads up to **80** matches per query (`<N> shown · Up to 80 matches`, matching `explorer:searchEvidence` limit `80`).

### 6. Editions (`/editions`)

Heading: **Editions & audit trail** (with `Promotion #<seq>` and optional `In flight <changeset>` beside it).

- **Revision inspector:** A direct lookup form with **Kind** (defaults to `paper-result`) and **Key** (`Exact row key`). Clicking **Inspect** opens the **Revision History** drawer for that exact row.
- **Immutable editions:** Lists **Up to 50 latest editions** (matching `explorer:overview` `.take(50)`), each showing `Edition #<seq>`, a **Published** tag on the active published edition, row count, byte count, `Parent #<seq>` (when present), `Manifest SHA-256` and `Content SHA-256`.

### Revision History drawer (`RevisionDrawer`)

Clicking **Revision History** on any paper result, reasoning row or slice, or submitting the **Revision inspector** form on **Editions**, opens the **Revision History** modal dialog (stored in the URL as `?inspect=<kind>&key=<key>`):

- **Current head:** Shows the kind tag, row key, `Head #<seq> · <status>` (`live` or `retired`), group, optional `Position <ordinal>`, revision SHA-256 and collapsible **Raw JSON** of the current body (or `No head found for this kind and key.` if absent).
- **Timeline:** Shows `Timeline · <N> most recent`, loading up to **25** immutable revisions (`explorer:getRevisionHistory` `.take(25)`), newest first. Each entry shows `#<createdSeq> · <op>` (`put` or `retire`), author, byte count, `Superseded at #<supersededSeq>` when superseded, changeset ID and revision hash.

## More pages

Seven pages were added after the six above. [Convex Explorer architecture](convex/EXPLORER.md#views-and-query-limits)
gives the function and limit behind each.

| Page | What it shows | Reads |
| --- | --- | --- |
| **Claims** (`/claims`) | Every claim in the argument graph, filtered by cancer, setting, drug, endpoint, claim kind and more. | `explorer:searchClaims` |
| **Trials** (`/trials`) | Trial eligibility specifications and structured entry criteria. | `explorer:getTrialSpec` |
| **Ingest** (`/ingest`) | The queue of papers awaiting ingestion, with counts by status and source. | `ingestQueue:summary`, `ingestQueue:list` |
| **Ops** (`/ops`) | Operations measurements, Convex spend, schema inventory and open feedback. | `ops:dashboard`, `explorer:overview` |
| **Evals** (`/evals`) | Evaluation suites, their inputs, runs, case results and trace inspection. | Six `evals:*` queries, eval trace inspector action |
| **Docs & Blog** (`/docs`, `/blog`) | Technical documentation, schema reference, hosted agent skills and project notes. | Static build modules (`docsData.ts`, `skill.md`) |

An article opened from an entity loads in a reading pane through `articles:getArticle`.

## Summary of query limits

All limits below are enforced in `packages/convex-mirror/convex/explorer.js`:

| View / control | Query | Per-request display bound |
| --- | --- | --- |
| Overview totals (`totalOpenDefeaters`, per-slice `openDefeaters`, `totalConflicts`, `fullTextPapers`, breakdowns) | `explorer:overview` | Exact corpus totals (precomputed during sync) |
| Editions list | `explorer:overview` | Up to 50 latest immutable editions |
| Catalog search and browse | `explorer:searchEntities` | Up to 100 hits (default query arg 40, clamped 1 to 100) |
| Entity connected graph | `explorer:getEntity` | Up to 350 edges per entity |
| Entity paper results (selected PMID or paper page) | `explorer:getPaperResults` | Up to 300 rows per PMID (default query arg 150, clamped 1 to 300) |
| Entity trial preview (no PMID selected) | `explorer:getEntity` | Up to 40 rows from each of up to 4 linked PMIDs (from up to 6 linked paper edges) |
| Reasoning slice workbench | `explorer:getSlice` | Up to 150 rows per kind (unfiltered default: 20 decision models, 30 per other kind) |
| Source conflicts & evidence search | `explorer:searchEvidence` | Up to 80 matches (default query arg 30, clamped 1 to 80) |
| Claims | `explorer:searchClaims` | Up to 80 claims (default query arg 50, clamped 1 to 80) |
| Trial specification lookup | `explorer:getTrialSpec` | One structured trial eligibility spec by `trialId` or `nctId` |
| Revision History drawer | `explorer:getRevisionHistory` | Live head plus up to 25 most recent immutable revisions |
