# OnCo: Total information dominance on cancer.

**Live:** https://onco.jlast.io (Explorer and public MCP; upstream static site at https://onco.cc)

OnCo is an open repository for cancer. The software, schemas, reasoning kernel, evaluation suites, Explorer web app and documentation live in this repository under an open licence (CC BY-NC 4.0 for the data, MIT for the code), and the live corpus is served from Convex and pinned by lock files, built in public, corrected through issues and pull requests, and free for patients, clinicians, researchers, companies and AI agents to read and reuse. If you know something the reference does not, open an issue or a pull request: the gate runs the same checks on every contribution.

OnCo is a public, cited knowledge graph and argument graph of oncology: cancers, fronts, technologies, targets, biomarkers, treatments and tests, companies, institutions, people, pathways, trials, key papers, journals, pairings, roadmaps, bottlenecks, ideas, collections, years and care protocols, with a plain-English TL;DR before the technical layer and links in every direction. Every clinical figure traces to a verbatim source span in a paper, regulatory label or guideline, alongside structured applicability gaps, defeaters and decision models. It exists so that a patient, a carer, a clinician, a scientist, an investor or a policymaker can walk from any object or claim to the primary evidence behind it.

## One source of truth, live Explorer and public MCP

1. **Convex (`expert-gazelle-103`) is the live source of truth for content.** The owner decided this on 16 December 2026,
   and Phases 1 to 3 of the cutover are complete ([Cutover status](docs/convex/CUTOVER.md)). Content means
   the catalogue entities (kind `entity`), the full-text result rows (`paper-result`), the argument graph
   (`claim`, `defeater`, `binding`, `cohort`, `decision-model`, `model-input`, `consumer`, `slice` and
   `cohort-protocol`), the 9 `siteSchema.js` site tables, the ingestion ledger and operations telemetry. Convex
   checks each body against the schemas this repository defines (`EntitySchema`, `PaperResultSchema`, `GRAPH_SCHEMAS`)
   and records each export as an immutable edition (`dataEditions`) with SHA-256 manifest and content hashes. The
   ledger still defaults to the file `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`).
2. **Git holds the software and two content pins.** Code, Zod schemas, tests, the Explorer interface, documentation,
   `convex-edition.lock.json` and `convex-site.lock.json`, which pin the exact edition and site tables materialized
   locally via `bun run convex:materialize` (or `npm run convex:materialize`).
3. **The Explorer** (`packages/convex-explorer/`) is the live Vite + React app served at https://onco.jlast.io.
   It reads public Convex queries, two read-only actions (`articles:getArticle` and the eval trace inspector) and
   one write-only reader feedback mutation (`explorer:submitFeedback`), and it ships no corpus. (The legacy static
   Next.js site in `src/app/` and `src/components/` was removed from this fork on 24 December 2026; `onco.cc`
   remains upstream's.)
4. **The Convex tooling has one runtime.** The command-line tools in `packages/convex-mirror/src/`
   (`ops.ts`, `mirror.ts`, `evidence-cli.ts`, `shadow-sync.ts`, `explorer-sync.ts`, `edition-cutover.ts`) and
   the Explorer in `packages/convex-explorer/` run on Bun and TypeScript; materializers and revision writers also
   run on Node via `tsx`.

This fork serves:

- **the Explorer** (https://onco.jlast.io, `packages/convex-explorer/`): a live React and Vite web app over the public Convex read model for inspecting entities, claims, full-text paper results, source conflicts, argument graph slices, trial eligibility specifications, ingestion queues, immutable editions, operations telemetry and evaluations ([Explorer guide](docs/EXPLORER-GUIDE.md));
- **a keyless public MCP endpoint and hosted skill** (https://onco.jlast.io/mcp and https://onco.jlast.io/skill.md): a stateless Streamable HTTP MCP server exposing 11 tools over the hosted Convex read model (`get_clinical_dossier`, `check_trial_fit_and_safety`, `verify_argument`, `search_claims`, `get_claim`, `search_entities`, `get_entity`, `get_paper_results`, `create_claim`, `create_decision`, `get_session`), so readers can connect their own assistant to ask questions grounded in OnCo ([Access to OnCo](docs/ACCESS.md));
- **the argument graph and deterministic reasoning kernel** (`src/lib/reasoning/`): typed paper results, cohorts, bindings, claims, assumptions, defeaters and decision models evaluated deterministically for applicability gaps, doubts, GRADE certainty ledgers, three-valued eligibility, option comparison and safety gates, with static reasoning, lineage and proof JSON exports (`scripts/build-reasoning-api.ts`, `scripts/build-lineage-api.ts`, `scripts/build-proof-api.ts`) and Lean argument certificates ([The argument graph](docs/REASONING.md), [The reasoning kernel](docs/KERNEL.md)).

The legacy static Next.js site (`onco.cc`), its static JSON API (`onco.cc/api/v1/`), browser WebMCP tools, and the `onco-cli` and `onco-mcp` npm packages remain upstream's at https://onco.cc.

> **Work in progress. Verify at source.** Every fact is being built and checked in the open and may be incomplete, out of date or wrong. Nothing here is medical advice. Do your own research and check anything that matters at its primary source, which every page links.

Live corpus totals appear in the Explorer at https://onco.jlast.io and print from `npm run validate`; the single dated scale table lives in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). This file deliberately carries no numbers, so it never goes stale.

## Documentation

Start with the [documentation index](docs/README.md). **Reviewing the methods?** Follow the six-step reading path at the top of [docs/README.md](docs/README.md) ([System architecture](docs/ARCHITECTURE.md), [The argument graph](docs/REASONING.md), [The reasoning kernel](docs/KERNEL.md), [The refutation audit](docs/REFUTATION.md), [Ingestion](docs/INGESTION.md) and [Evaluation suites](docs/evals/README.md)).

Other main entry points:

- [Product overview](docs/PRODUCT.md): who OnCo serves, the Explorer and public MCP surface, what the argument graph guarantees, and governance.
- [Explorer guide](docs/EXPLORER-GUIDE.md): reader guide to the pages and Revision History drawer of the standalone Convex Explorer.
- [Access: web, API and MCP](docs/ACCESS.md): hosted `/mcp` endpoint (11 tools), `/skill.md`, reasoning/lineage/proof export scripts and the local session graph server.
- [Evaluations](docs/evals/README.md), [Testing](docs/TESTING.md) and [Operations](docs/ops/README.md): eval suites, ratchet floors, CI, Modal gates and `/ops`.

## How the Explorer is organised

| Route | What it holds |
|---|---|
| **Home** (`/`) | Overview, Getting started prompt for bringing an assistant to `/mcp` and `/skill.md`, and live corpus totals |
| **Claims** (`/claims`) | Every claim in the argument graph, filterable by cancer, setting, drug, endpoint, claim kind and contested status |
| **Graph** (`/graph`) | Clinical reasoning slices with decision models, claims, defeaters, cohorts, bindings and model inputs |
| **Entities** (`/entities`) | All 21 entity kinds (cancers, drugs, targets, trials, papers, institutions, glossary terms and more) with full-text paper results and connected edges |
| **Trials** (`/trials`) | Trial eligibility specifications and structured entry criteria |
| **Docs & Blog** (`/docs`, `/blog`) | Architecture, reasoning kernel, schema reference, hosted skill and project notes |
| **Ops, Ingest, Evals & Review** (`/ops`, `/ops/schema`, `/ingest`, `/evals`, `/review/`) | Immutable editions, schema inventory, ingestion queue, operations measurements, evaluation runs and review workbench |
| **Public MCP & Skill** (`/mcp`, `/skill.md`) | Keyless Streamable HTTP MCP server (11 tools) and hosted agent skill |

See [Explorer guide](docs/EXPLORER-GUIDE.md) for query limits, keyboard shortcuts and the Revision History drawer.

## Repository layout

```
convex-edition.lock.json  Pinned Convex edition manifest and content hashes
convex-site.lock.json     Pinned Convex site-table manifest and content hashes
src/data/                 Compatibility facades and side data modules backed by the materialized Convex cache
src/lib/                  Core libraries
  schema.ts, kinds.ts     Zod schemas, KINDS, KIND_META (routes, labels) and REL_FIELDS
  graph.ts                Builds the graph: validates ids, resolves references, derives backlinks
  convex-edition.ts       Synchronous loader for the materialized .convex-edition/ cache
  ask*.ts                 Deterministic retrieval, intent templates and reasoning matcher (used by evaluations)
  reasoning/              Argument-graph engine, GRADE ledger, decision models, safety gates, lineage and proofs
scripts/                  Fetchers, checks, ingestion, certificate and export scripts
  reasoning/              Full-text ingestion, span verification, argument-graph lint/reports and eval suites
  certificate/            Lean argument certificate and refutation exports
  eval-agent-ablation/    Local session graph server and agent evaluation runner
  convex/                 Convex edition export, rebuild and parity helpers
public/                   Self-hosted structures, logos, portraits, snapshots (including ops-dashboard.json) and static reasoning exports
packages/
  convex-mirror/          Convex store schema, public queries, MCP endpoint (`convex/agent.js`), mutations and Bun TypeScript CLIs
  convex-explorer/        Live React and Vite web app served at https://onco.jlast.io
docs/                     Documentation index (docs/README.md), product, architecture and reasoning docs, plus convex/, evals/, ingestion/ and ops/
research/                 Dated research working notes and reference studies
```

### Adding or fixing a record

Content edits go through the Convex edition workflow documented in [docs/convex/CUTOVER.md](docs/convex/CUTOVER.md) and [docs/ops/AGENT-WORKFLOWS.md](docs/ops/AGENT-WORKFLOWS.md#records):

1. Check for duplicates ([docs/DUPLICATE-RECORDS.md](docs/DUPLICATE-RECORDS.md)) and follow [docs/HOUSE-STYLE.md](docs/HOUSE-STYLE.md) and [docs/TONE.md](docs/TONE.md). Every record needs an `id`, `name`, `tldr` (plain English, one or two sentences), `summary`, `asOf`, and at least one primary `links` entry.
2. Reference other objects by id in the relationship fields (`cancers`, `drugs`, `targets`, `technologies`, `trials`, `terms`, `people`, `bottlenecks`, `keyPapers`, `related`, and so on). Backlinks are derived, so link in one direction only.
3. Run `npm run convex:materialize` and `npm run validate`. Validation rejects duplicate ids, dangling references and malformed records, and prints the counts per kind.
4. Run targeted tests, typecheck and lint (see [docs/TESTING.md](docs/TESTING.md) for local and Modal checks).
5. Open an issue or pull request so every change passes the same automated safety checks.

### Scripts

| Command | Purpose |
|---|---|
| `npm run convex:materialize` | Materialize the pinned Convex edition and site tables into `.convex-edition/` |
| `npm run validate` | Materialize, parse the corpus, check ids and references, print counts |
| `npm run typecheck` / `npm run lint` / `npm test` | Run TypeScript checks, ESLint and the Vitest suite |
| `npm run fetch:structures` | Pull molecule structures from PubChem and RCSB |
| `npm run fetch:logos` | Self-host institution and company logos (Wikidata or favicon) |
| `npm run fetch:openalex`, `fetch:countries`, `fetch:globocan`, `fetch:trials`, `fetch:papers` | Refresh research output, country rankings, incidence, trial registry and literature snapshots |
| `npm run factcheck`, `npm run audit`, `npm run dedupe`, `npm run provenance` | Cross-check against openFDA and ClinicalTrials.gov, find stale or duplicate records, map records to commits |
| `npm run freshness:check` | Check corpus freshness against review intervals |
| `npm run mirror:status`, `npm run ops:snapshot` | Check Convex mirror status and refresh `public/ops-dashboard.json` |

GitHub Actions run the checks on every push (see [docs/TESTING.md](docs/TESTING.md) for CI and the Modal gate runner). To run the Explorer locally against Convex, see [docs/EXPLORER-GUIDE.md](docs/EXPLORER-GUIDE.md).

## Principles

- **One page per object, links everywhere.** If it can be a page, it is a page.
- **Plain English first.** Every object opens with a TL;DR a newcomer understands; the technical layer follows. Technical terms are glossary objects and get hover explanations wherever they appear.
- **Cited, dated, honest about gaps.** Every record links a primary source, carries the date it was last checked, and says "no data" rather than guessing.
- **Nothing stale by design.** Counts and dates are computed at build time from the corpus, never written into copy.
- **Open for good.** Code is MIT. Data is copyright OnCo, free for individual and educational use under CC BY-NC 4.0 with attribution; commercial use must contact us to pay for the data (see `LICENSE-DATA`). Logos remain their owners' trademarks.

## Changelog

What changed, release by release, is in [CHANGELOG.md](CHANGELOG.md). The Unreleased section is regenerated from the commit log with `npm run changelog`. Version sections are written by hand when a release is cut.

## Cite and reuse

- **Cite:** `CITATION.cff` holds the citation for the software and, under `preferred-citation`, for the corpus as a dataset; GitHub's "Cite this repository" button reads it. Upstream tagged releases attach the corpus (JSON, NDJSON, CSV, JSON Schema, OpenAPI, Markdown context files) at https://github.com/judegomila/OnCo/releases, and Zenodo archives releases with a DOI once the repository is linked there; the DOI goes into `CITATION.cff` when issued.
- **Reuse:** data under CC BY-NC 4.0 (`LICENSE-DATA`): free for individual and educational use with the attribution line "Data from OnCo (onco.cc)" and a link to https://onco.cc; commercial use must contact us to pay for the data (issue labelled "licensing", or the contact on https://onco.cc/about/). Code under MIT (`LICENSE`). Every export, API file and CLI result carries the same attribution line.
- **Machine access:** https://onco.jlast.io/mcp (keyless Streamable HTTP MCP server, 11 tools), https://onco.jlast.io/skill.md (hosted agent skill), static reasoning, lineage and proof exports (`scripts/build-reasoning-api.ts`, `scripts/build-lineage-api.ts`, `scripts/build-proof-api.ts`), and the local session graph server (`scripts/eval-agent-ablation/mcp-server.ts`); see [docs/ACCESS.md](docs/ACCESS.md). The upstream static API (`onco.cc/api/`), `llms.txt`, `npx onco-cc` and `npx -y onco-mcp` remain upstream's at https://onco.cc. Distribution plan and press kit: [docs/DISTRIBUTION.md](docs/DISTRIBUTION.md), [docs/press-kit.md](docs/press-kit.md).

## Contributing and safety

See `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and `SECURITY.md`. No personal or patient data belongs in this repository; only public knowledge about the science, the products and the organisations.

Data and structures from PubChem, RCSB PDB, Wikimedia Commons and Wikidata, OpenAlex, GLOBOCAN (IARC), ClinicalTrials.gov, Europe PMC, openFDA and the publishers and institutions linked on each page.
