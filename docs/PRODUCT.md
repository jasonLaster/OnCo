# OnCo product overview

OnCo (served in this fork at `https://onco.jlast.io`; upstream at `https://onco.cc`) is a public, cited knowledge graph of oncology maintained in the open. Readers are patients and the people caring for them, alongside clinicians, scientists, advocates, policymakers, builders and AI agents who need primary sources they can verify directly.

This document states what OnCo is, how the Explorer and public MCP surface work, what the argument graph guarantees, and how changes are governed. It carries no corpus counts: live counts print from `npm run validate`, and the single dated scale table lives in [System architecture](ARCHITECTURE.md).

## Who OnCo serves and what it does not claim

Every record opens with a plain-English TL;DR written for a reader with no medical background, followed by a technical summary and structured facts. Every claim carries a date (`asOf`) and links to a primary source. Where a source cannot be reached or does not state a figure, OnCo leaves the gap named rather than guessing.

Three boundaries hold across every surface:

- **Not medical advice.** OnCo is a cited reference, not clinical guidance for an individual patient, and it does not replace a conversation with a clinical team.
- **No personalisation or stored patient data.** OnCo is a signed-out public site (`docs/HEALTH-DATA-COMPLIANCE.md`). Saved table views, watched pages, region and reading-layer settings stay in the reader's own browser; no personal or patient data is sent to or stored in this repository.
- **No claim of completeness.** Every corpus is unfinished. Coverage against named external catalogues is computed by `src/lib/completeness.ts` and `npm run content:gaps` (the `/completeness/`, `/gaps/` and `/corrections/` pages remain on upstream `onco.cc`), and confirmed factual errors are logged publicly in [CORRECTIONS.md](../CORRECTIONS.md).

## One source of truth, live Explorer and public MCP

1. **Convex (`expert-gazelle-103`) is the live source of truth for content.** The owner decided this on 16 December 2026,
   and Phases 1 to 3 of the cutover are complete ([Cutover status](convex/CUTOVER.md)). Content means
   the catalogue entities (kind `entity`), the full-text result rows (`paper-result`), the argument graph
   (`claim`, `defeater`, `binding`, `cohort`, `decision-model`, `model-input`, `consumer`, `slice` and
   `cohort-protocol`), the 9 `siteSchema.js` site tables, the ingestion ledger and operations telemetry. Convex
   checks each body against the schemas this repository defines (`EntitySchema`, `PaperResultSchema`, `GRAPH_SCHEMAS`)
   and records each export as an immutable edition (`dataEditions`) with SHA-256 manifest and content hashes. The
   ledger still defaults to the file `docs/ingestion/ledger.jsonl` (`ONCO_LEDGER_SOURCE=file`).
2. **Git holds the software and two content pins.** Code, Zod schemas, tests, the interface, documentation,
   `convex-edition.lock.json` and `convex-site.lock.json`, which pin the exact inputs a build reads.
3. **The Explorer** (`packages/convex-explorer/`, served at `onco.jlast.io`) is the live web application, built
   with React and Vite. It reads public Convex queries, two read-only actions (`articles:getArticle` and the eval
   trace inspector) and one write-only reader feedback mutation (`explorer:submitFeedback`), and it ships no corpus.
   (The legacy static Next.js site in `src/app/`, `src/components/` and `next.config.ts` was removed from this fork
   on 24 December 2026; `onco.cc` remains upstream's.)
4. **The Convex tooling has one runtime.** The command-line tools in `packages/convex-mirror/src/`
   (`ops.ts`, `mirror.ts`, `evidence-cli.ts`, `shadow-sync.ts`, `explorer-sync.ts`, `edition-cutover.ts`) and
   the Explorer in `packages/convex-explorer/` run on Bun and TypeScript; materializers and revision writers also
   run on Node via `tsx`.

## The catalogue and entity kinds

The corpus organises oncology into 21 entity kinds (`src/lib/kinds.ts`: cancers, fronts, technologies, targets, biomarkers, treatments and tests, companies, institutions, pathways, glossary terms, trials, pairings, roadmaps, ideas, collections, people, bottlenecks, key papers, journals, years and care protocols), browsable in the Explorer under `/entities`, `/claims`, `/graph` and `/trials`.

## Asking questions: bring Claude + OnCo skill

The Explorer (`onco.jlast.io`) serves **no on-site model answers** and runs no paid model API. Readers who want to ask clinical or research questions bring their own Claude session, load the hosted skill (`https://onco.jlast.io/skill.md`), and connect to OnCo's Convex-backed public MCP endpoint (`https://onco.jlast.io/mcp`). Old `/ask` links redirect to **Getting started** (`/#getting-started`).

The deterministic retrieval library (`src/lib/ask*.ts`) remains in the repository for the evaluation suites and retrieval benchmarks:

- **No language model is involved.** Retrieval fuses lexical search and concept search, then assembles answers deterministically from record text and reviewed structured rows.
- **Every sentence carries a citation.** Intent templates cover twelve question shapes (define, treatments, approval, mechanism, side effects, trials, results, compare, prognosis, who, cost and biomarkers), putting the plain-English TL;DR first and one level deeper after. When no template applies, extractive sentence retrieval returns the highest-scoring sentences from the retrieved records with their source links.
- **Structured reasoning sits beside the answer, never in place of it.** In the deterministic retrieval library and its evaluation suites, a build-time index distilled from the argument graph (`src/lib/reasoning/ask-reasoning-build.ts`) surfaces computed GRADE tiers, downgrades, open defeaters, latest data cuts, ongoing registry trials and head-to-head or incomparable verdicts across decision-model options (on the live Explorer, `/ask` redirects to `/#getting-started`).
- **Built to say nothing rather than say something doubtful.** The reasoning matcher fires only when the question names a trial, two drugs, or a drug with a cancer and an evidence cue; it never fires on definitions, approvals, cost, people, companies or journals. Claims restricted to one phase of treatment or population stratum are not shown for another, matching runs on whole tokens longest-first so fragments cannot collide inside unrelated words, and unselected strata are listed in `otherPopulations` rather than hidden.
- **Source conflicts travel with their figures.** When a publication itself prints two conflicting readings (`sourceConflict`), Ask carries that disagreement alongside any cited answer sentence that states the affected figure.

## Argument graph and decision models

Beyond individual entity pages, OnCo encodes the evidence chain between a paper's reported result and a clinical claim as structured data ([The argument graph](REASONING.md)):

- **Explicit evidence steps:** Addressable paper results (`src/lib/paper-result.ts`) carry cohorts, time origins and data-cut supersession links. Bindings map each result's population, intervention, comparator and endpoint into a controlled situation vocabulary (`src/lib/reasoning/situation.ts`).
- **Computed gaps and doubts:** `ArgumentGraph` (`src/lib/reasoning/argument.ts`) compares each evidence line's binding against its claim to surface population or clock gaps, wide intervals, post-hoc or response-defined subgroups, interim analyses, superseded cuts and overlapping cohorts.
- **Defeaters, absences and translations:** Defeaters record open, resolved or accepted reasons to doubt a claim or result. Absence claims record the registry and literature searches that found no reporting trial, along with ongoing NCT numbers. Translation claims state the assumption required to borrow evidence across settings.
- **Decision models:** Structured decision models (`src/lib/reasoning/decision.ts`, `src/lib/reasoning/decision-schema.ts`) pair options with claim-backed arguments for and against, explicit uncertainties and sequencing constraints. Interactive decision aids and the decision compiler were removed from this fork on 27 December 2026; decision models and options remain in the graph for the reasoning kernel, proof bundles, Lean certificates and evaluations.
- **Enforced gates:** `src/lib/reasoning/gates.test.ts` checks that every number in a claim appears in a cited result, quoted sentence, premise or search, that no claim rests solely on superseded cuts, and that every computed gap carries a factual applicability note.

## The standalone Explorer

The Explorer (`packages/convex-explorer/`, served at `onco.jlast.io`) is a standalone React and Vite application that reads public Convex queries, two read-only actions (`articles:getArticle` and the eval trace inspector) and one write-only reader feedback mutation (`explorer:submitFeedback`). It imports nothing from `src/data`, holds no credentials, and lets readers and contributors inspect live synced entities, full-text paper results, source conflicts, clinical reasoning slices, immutable editions and per-row revision history.

See the [Explorer guide](EXPLORER-GUIDE.md) for a walkthrough of its pages and [Convex Explorer architecture](convex/EXPLORER.md) for the read model and query bounds.

## Machine access

- **Public `/mcp` endpoint (`https://onco.jlast.io/mcp`):** Keyless Streamable HTTP MCP server exposing 11 tools over the hosted Convex read model, paired with `https://onco.jlast.io/skill.md`.
- **Reasoning, lineage and proof exports:** `scripts/build-reasoning-api.ts`, `scripts/build-lineage-api.ts` and `scripts/build-proof-api.ts` write static JSON bundles under `public/api/v1/reasoning/`.
- **Local session graph server:** `scripts/eval-agent-ablation/mcp-server.ts` serves the argument graph directly from a checkout for research and evaluation runs.

See [Access to OnCo](ACCESS.md) for tool lists and commands.

## Governance, operations and licensing

- **Releases.** The fork deploys continuously from `main` ([Deployment](ops/DEPLOY.md)). Data-only jobs reject product edits. Reviews go through [pull requests](PRODUCT-APPROVAL.md#optional-review).
- **Operations transparency:** `/ops` in the Explorer publishes aggregate compute spend, worker efficiency, evaluation scoreboard status and filed process improvements ([Operations dashboard](ops/README.md)).
- **Editorial standards:** Tone, plain-English writing, sourcing and duplicate prevention are governed by [House style](HOUSE-STYLE.md), [Tone](TONE.md), [Open data](DATA-SOURCES.md) and [Duplicate records](DUPLICATE-RECORDS.md).
- **Decisions and vision:** Taken and open owner decisions are collected in [Decisions](DECISIONS.md). The intended end state is described in [Vision press release](VISION-PRESS-RELEASE.md) and [Ideal architecture whitepaper](IDEAL-ARCHITECTURE-WHITEPAPER.md).
- **Licences:** Code is licensed under MIT ([LICENSE](../LICENSE)). Data under `src/data/` and derived files are licensed under CC BY-NC 4.0 ([LICENSE-DATA](../LICENSE-DATA)): free for individual and educational use with attribution (`Data from OnCo (onco.cc)` linked to `https://onco.cc`), paid licence required for commercial use. Citation metadata lives in [CITATION.cff](../CITATION.cff).
