# OnCo: Total information dominance on cancer.

**Live:** https://onco.cc

OnCo is an open repository for cancer. The whole corpus, every page, source, drawing, translation and script, is in this repository under an open licence (CC BY-NC 4.0 for the data, MIT for the code), built in public, corrected through issues and pull requests, and free for patients, clinicians, researchers, companies and AI agents to read and reuse. If you know something the site does not, open an issue or a pull request: the gate runs the same checks on every contribution.

OnCo is a public, cited knowledge graph of oncology, aiming at total information dominance on cancer: every cancer, front, technology, target, biomarker readout, treatment and test, company, institution, person, pathway, trial, key paper, journal, pairing, roadmap, bottleneck, idea, collection, year and care protocol, one page each, with a plain-English TL;DR before the technical layer and links in every direction. Readers start in a Global view and pick their country, so "approved" means their regulator's verdict. It exists so that a patient, a carer, a clinician, a scientist, an investor or a policymaker can walk from any object to everything connected to it and see the state of the art, the history, what is being done about each problem, and what is coming.

## Two surfaces, one source of truth

1. **Convex is the source of truth for content.** The owner decided this on 16 December 2026. Content means
   the catalogue entities (kind `entity`), the full-text result rows (`paper-result`), the argument graph
   (`claim`, `defeater`, `binding`, `cohort`, `decision-model`, `model-input`, `consumer`, `slice` and
   `cohort-protocol`), the ingestion ledger and operations telemetry. Convex checks each body against the
   schemas this repository defines (`EntitySchema`, `PaperResultSchema`, `GRAPH_SCHEMAS`) and records each
   export as an immutable edition (`dataEditions`) with SHA-256 manifest and content hashes. The ledger still
   defaults to the file `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`). Its switch is tracked on
   the same status page.
2. **Git holds the software and one pin.** Code, Zod schemas, tests, the interface, documentation and
   `convex-edition.lock.json`, which names the edition a build reads.
3. **The public site** is a static Next.js export (`next.config.ts`: `output: "export"`). Content pages make
   no database call in the browser. With `ONCO_CONTENT_SOURCE=convex-edition` the build reads the pinned
   edition. Without it the build reads the content modules under `src/data/`, and until the default changes
   that is how the live site is built.
4. **The Explorer** (`packages/convex-explorer/`) is a separate Vite app. It reads only public
   Convex queries and two public actions (an article reader and a query parser), and it ships no corpus.
5. **One page crosses the line:** `/admin/ops/` reads `ops:dashboard` in the browser when
   `NEXT_PUBLIC_OPS_CONVEX_URL` is set, and the committed snapshot `public/ops-dashboard.json` otherwise.
6. **The Convex tooling has one runtime.** The command-line tools in `packages/convex-mirror/src/`
   (`ops.ts`, `mirror.ts`, `evidence-cli.ts`, `shadow-sync.ts`, `explorer-sync.ts`, `edition-cutover.ts`) and
   the Explorer in `packages/convex-explorer/` run on Bun and TypeScript.

**The switchover is not finished.** The content modules under `src/data/` are still in Git. They are removed
after a hosted Convex deployment and its backup have been verified and the edition loader has become the
default. [Cutover status](docs/convex/CUTOVER.md) lists what has landed, with the evidence for each line, and
what still waits.

The same corpus ships as:

- **the public site** (https://onco.cc): tables with filters, tooltips on every technical term, molecule and target renderings, animated schematics, a graph explorer, deterministic Ask OnCo question answering (no language model; grounded in record text, structured fields and a build-time argument-graph index), an argument graph and structured decision models, a living-with-cancer area (side effects, symptoms, second opinions, hair loss, complementary approaches graded by evidence), coverage of what insurers and the NHS pay for, a completeness dashboard that states how much of the known world each kind covers, and an operations dashboard at `/admin/ops/`;
- **the standalone Explorer** (`packages/convex-explorer/`): a live, read-only React and Vite app over the public Convex queries for inspecting entities, full-text paper results, source conflicts, clinical reasoning slices, immutable editions and revision history ([Explorer guide](docs/EXPLORER-GUIDE.md));
- **a static JSON API** under https://onco.cc/api/v1/ with CORS, reasoning and lineage endpoints, per-entity Markdown context files for language models, Atom and JSON feeds and RDF triples;
- **an MCP server and a command-line tool** (`packages/onco-mcp/`, `packages/onco-cli/`), so agents and scripts can search, fetch, compare and ask over the corpus;
- **browser WebMCP tools** for read-only record search and lookup in supporting browsers ([implementation and testing](docs/webmcp.md));
- **nine interface languages** (English, Spanish, Chinese, Portuguese, Hindi, French, German, Japanese and Arabic, with right-to-left layout for Arabic) and translated TL;DRs where a translation exists.

> **Work in progress. Verify at source.** Every fact is being built and checked in the open and may be incomplete, out of date or wrong. Nothing here is medical advice. Do your own research and check anything that matters at its primary source, which every page links.

Current counts live at https://onco.cc/about/ and print from `npm run validate`; the single dated scale table lives in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). This file deliberately carries no numbers, so it never goes stale.

## Documentation

Start with the [documentation index](docs/README.md). The main entry points are:

- [Product overview](docs/PRODUCT.md): who OnCo serves, the two surfaces, what Ask OnCo and the decision aids guarantee, and governance.
- [System architecture](docs/ARCHITECTURE.md): as-built system diagram, authority boundaries, data flow and dated scale table.
- [Explorer guide](docs/EXPLORER-GUIDE.md): reader guide to the pages of the standalone Convex Explorer.
- [Argument graph](docs/REASONING.md) and [Ask OnCo](docs/ASK.md): claims, defeaters, decision models and the deterministic question-answering pipeline.
- [Evaluations](docs/evals/README.md), [Testing](docs/TESTING.md) and [Operations](docs/ops/README.md): eval suites, ratchet floors, CI, Modal gates and `/admin/ops/`.

## Screenshots

Captured from the built site on 17 September 2026. Click any image to open the live page.

| | |
|---|---|
| [![Home: total information dominance on cancer](docs/screenshots/home.png)](https://onco.cc/) | [![Body map: pick where the cancer is](docs/screenshots/body-map.png)](https://onco.cc/body/) |
| [![Graph explorer: every page is a node](docs/screenshots/graph.png)](https://onco.cc/graph/) | [![Molecule gallery: 3D structures of every product](docs/screenshots/molecules.png)](https://onco.cc/molecules/) |
| [![Cancer page: leukaemia with its subtypes](docs/screenshots/cancer-leukaemia.png)](https://onco.cc/cancers/leukaemia/) | [![Timeline: scrub through the years](docs/screenshots/timeline.png)](https://onco.cc/timeline/) |
| [![Landscape grid: count what exists where](docs/screenshots/pivot.png)](https://onco.cc/pivot/) | [![Models and datasets with maker logos](docs/screenshots/models.png)](https://onco.cc/models/) |

<p align="center"><a href="https://onco.cc/cancers/pancreatic/"><img src="docs/screenshots/mobile-cancer.png" width="280" alt="A cancer page on a phone"></a></p>

## How the site is organised

| Area | What it holds |
|---|---|
| **Start here** | Explore (ranked, filterable view of everything for a cancer), For me (pick your cancer type), Navigator, Tumour board, Compare, Landscape grid, Timeline, Query builder, Graph explorer, Body map |
| **Cancers & treatments** | One page per cancer type, front, technology, target, treatment or test, trial, pairing, pathway, roadmap, key paper and glossary term; the Mechanics of cancer atlas; the Resistance atlas |
| **News & evidence** | Evidence ranking, readout calendar, congress digests, research pulse, what the world is publishing, approvals by region, failures, payloads and linkers, toxicity, isotopes, key papers, journals, annual report, changelog, audit and corrections |
| **Who's who** | Institutions, universities, trial leadership, companies, countries and country deep dives, cases by country, funding, people with portraits, heroes and heroines |
| **Living with cancer** | Preparing for appointments, side effects and symptoms, report reader, second opinions, diet and lifestyle, hair loss, complementary and supportive approaches with evidence grades, survivorship |
| **Learn & contribute** | Reading paths, About and methodology, Roadmap (what we are building), Completeness (how much of the known world we cover), Gaps, Bottlenecks of the war on cancer, Ideas, Suggest an edit, Evaluation, Open API, MCP and CLI |

Every treatment with a small-molecule structure shows the exact molecule as a slowly rotating wireframe; antibodies, cells, vaccines, devices and tests show an explained placeholder. Fronts, technologies, cancers, targets and glossary categories carry hand-drawn animated schematics. Readers pick their country in the header, and "approved" then means their regulator's verdict, with other regions shown as flags.

## Repository layout

```
convex-edition.lock.json  Pinned Convex edition manifest and content hashes for edition builds
src/data/            Content modules replaced by the pinned edition at switchover (one array per kind or theme)
  index.ts           ALL_INPUTS: every array that becomes part of the graph
  cancers.ts, drugs.ts, targets.ts, technologies.ts, companies.ts, institutions.ts, ...
  spikes/            Per-cancer deep dives merged into the cancer records at load time
  reasoning/         Argument graph slices: claims, bindings, cohorts, defeaters, decision models
  people/, key-papers/, ideas-waves/, institutions/, protocols/   Multi-file kinds, each with an index
  decision-tools/, compiled-tools/, i18n/, simple/, rare/         Decision tools, translations and side data
src/lib/             Core libraries
  schema.ts, kinds.ts  Zod schemas, KINDS, KIND_META (routes, labels) and REL_FIELDS
  graph.ts           Builds the graph: validates ids, resolves references, derives backlinks
  nav.ts             Navigation groups and every top-level route
  i18n/              Interface dictionaries and navigation labels in nine languages
  ask*.ts            Deterministic Ask OnCo retrieval, intent templates and reasoning matcher
  reasoning/         Argument-graph engine, GRADE ledger, decision models, lineage and proofs
src/app/             Next.js App Router pages; src/app/[kind]/ renders kind indexes, /admin/ and /admin/ops/ render approval queue and ops
src/components/      UI: EntityDetail, EntityBrowser, Wireframe3D and schematics, Tip (tooltips), OpsDashboard, maps
scripts/             Fetchers, checks and build scripts (API, feeds, factcheck, audit, dedupe, provenance, ship)
  reasoning/         Full-text ingestion, verification, argument-graph lint/reports and eval suites
  convex/            Convex edition export, rebuild and parity helpers
public/              Self-hosted structures, logos, portraits, snapshots (including ops-dashboard.json), static JSON API under /api/v1/
packages/
  onco-cli/          Command-line client (`npx onco-cc`) over the static API
  onco-mcp/          Model Context Protocol server (`npx -y onco-mcp`) over the static API
  convex-mirror/     Convex store schema, queries, mutations and Bun TypeScript CLIs (ops, mirror, evidence, Explorer sync, cutover)
  convex-explorer/   Standalone read-only React and Vite app over public Convex queries
mcp/                 In-checkout repository MCP server (`npm run mcp`)
docs/                Documentation index (docs/README.md), product and architecture docs, plus convex/, evals/, ingestion/ and ops/
research/            Dated research working notes and reference studies
```

### Adding or fixing a record

1. Find the kind's file under `src/data/` (or the right sub-file for multi-file kinds) and add or edit the record. Every record needs an `id`, `name`, `tldr` (plain English, one or two sentences), `summary`, `asOf`, and at least one primary `links` entry.
2. Reference other objects by id in the relationship fields (`cancers`, `drugs`, `targets`, `technologies`, `trials`, `terms`, `people`, `bottlenecks`, `keyPapers`, `related`, and so on). Backlinks are derived, so link in one direction only.
3. Run `npm run validate`. It rejects duplicate ids, dangling references and malformed records, and prints the counts per kind.
4. Run `npm run typecheck && npm run lint && npm test && npm run build`.
5. Open an issue first (the site's forms prefill it); pull requests that change data reference the triaged issue, so every change passes the same safety check.

New kinds need: a schema in `src/lib/schema.ts` (plus `KIND_META`, and the rel field in `Base` and `REL_FIELDS` if objects can point at it), a data file spread into `ALL_INPUTS`, a `case` in `buildBrowser` (`src/app/[kind]/page.tsx`) for the index table, a `case` in `kindTabs` (`src/components/EntityDetail.tsx`) for the page, a colour in `src/lib/text.ts` and `GraphExplorer`, and a nav entry.

### Scripts

| Command | Purpose |
|---|---|
| `npm run validate` | Parse the corpus, check ids and references, print counts |
| `npm run dev` / `npm run build` | Develop / build the static site into `out/` |
| `npm run typecheck` / `npm run lint` / `npm test` | Run TypeScript checks, ESLint and the Vitest suite |
| `npm run build:api` | Emit the static JSON API, reasoning and lineage files, Ask indexes, RDF triples and feeds |
| `npm run fetch:structures` | Pull molecule structures from PubChem and RCSB for `src/data/structures.ts` |
| `npm run fetch:logos` | Self-host institution and company logos (Wikidata or favicon) |
| `npm run fetch:openalex`, `fetch:countries`, `fetch:globocan`, `fetch:trials`, `fetch:papers` | Refresh research output, country rankings, incidence, trial registry and literature snapshots |
| `npm run factcheck`, `npm run audit`, `npm run dedupe`, `npm run provenance` | Cross-check against openFDA and ClinicalTrials.gov, find stale or duplicate records, map records to commits |
| `npm run freshness:check` | Check corpus freshness against review intervals |
| `npm run mirror:status`, `npm run ops:snapshot` | Check Convex mirror status and refresh `public/ops-dashboard.json` |

GitHub Actions run the checks on every push and open weekly pull requests with refreshed snapshots (see [docs/TESTING.md](docs/TESTING.md) for CI and the Modal gate runner). To run the standalone Explorer locally against Convex, see [docs/EXPLORER-GUIDE.md](docs/EXPLORER-GUIDE.md).

## Principles

- **One page per object, links everywhere.** If it can be a page, it is a page.
- **Plain English first.** Every object opens with a TL;DR a newcomer understands; the technical layer follows. Technical terms are glossary objects and get hover explanations wherever they appear.
- **Cited, dated, honest about gaps.** Every record links a primary source, carries the date it was last checked, and says "no data" rather than guessing.
- **Nothing stale by design.** Counts and dates are computed at build time from the corpus, never written into copy.
- **Open for good.** Code is MIT. Data is copyright OnCo, free for individual and educational use under CC BY-NC 4.0 with attribution; commercial use must contact us to pay for the data (see `LICENSE-DATA`). Logos remain their owners' trademarks.

## Changelog

What changed, release by release, is in [CHANGELOG.md](CHANGELOG.md) and rendered live at [onco.cc/changelog](https://onco.cc/changelog/). The Unreleased section is regenerated from the commit log every time the site ships (`npm run changelog`, also run by `npm run build`), so it is never behind the live site. Version sections are written by hand when a release is cut.

## Cite and reuse

- **Cite:** `CITATION.cff` holds the citation for the software and, under `preferred-citation`, for the corpus as a dataset; GitHub's "Cite this repository" button reads it. Each tagged release attaches the corpus (JSON, NDJSON, CSV, JSON Schema, OpenAPI, Markdown context files) at https://github.com/judegomila/OnCo/releases, and Zenodo archives releases with a DOI once the repository is linked there; the DOI goes into `CITATION.cff` when issued.
- **Reuse:** data under CC BY-NC 4.0 (`LICENSE-DATA`): free for individual and educational use with the attribution line "Data from OnCo (onco.cc)" and a link to https://onco.cc; commercial use must contact us to pay for the data (issue labelled "licensing", or the contact on https://onco.cc/about/). Code under MIT (`LICENSE`). Every export, API file and CLI result carries the same attribution line.
- **Machine access:** https://onco.cc/api/ (endpoint list), https://onco.cc/api/v1/openapi.json (OpenAPI 3.1), https://onco.cc/llms.txt and https://onco.cc/llms-full.txt (for language models), `npx onco-cc` and `npx -y onco-mcp` ([docs/ACCESS.md](docs/ACCESS.md)). Distribution plan and press kit: [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md), [docs/press-kit.md](docs/press-kit.md).

## Contributing and safety

See `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and `SECURITY.md`. No personal or patient data belongs in this repository; only public knowledge about the science, the products and the organisations.

Data and structures from PubChem, RCSB PDB, Wikimedia Commons and Wikidata, OpenAlex, GLOBOCAN (IARC), ClinicalTrials.gov, Europe PMC, openFDA and the publishers and institutions linked on each page.
