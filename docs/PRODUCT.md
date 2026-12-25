# OnCo product overview

OnCo (`https://onco.cc`) is a public, cited knowledge graph of oncology maintained in the open. Readers are patients and the people caring for them, alongside clinicians, scientists, advocates, policymakers, builders and AI agents who need primary sources they can verify directly.

This document states what OnCo is, what its two surfaces do, what Ask OnCo and the decision aids guarantee, and how changes are governed. It carries no corpus counts: live counts print from `npm run validate` and appear on `https://onco.cc/about/`, and the single dated scale table lives in [System architecture](ARCHITECTURE.md).

## Who OnCo serves and what it does not claim

Every record opens with a plain-English TL;DR written for a reader with no medical background, followed by a technical summary and structured facts. Every claim carries a date (`asOf`) and links to a primary source. Where a source cannot be reached or does not state a figure, OnCo leaves the gap named rather than guessing.

Three boundaries hold across every surface:

- **Not medical advice.** OnCo is a cited reference, not clinical guidance for an individual patient, and it does not replace a conversation with a clinical team.
- **No personalisation or stored patient data.** OnCo is a signed-out public site (`docs/HEALTH-DATA-COMPLIANCE.md`). Saved table views, watched pages, region and reading-layer settings stay in the reader's own browser; no personal or patient data is sent to or stored in this repository.
- **No claim of completeness.** Every corpus is unfinished. Coverage against named external catalogues is published openly at `/completeness/` and `/gaps/`, and confirmed factual errors are logged publicly in [CORRECTIONS.md](../CORRECTIONS.md) and at `/corrections/`.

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
default. [Cutover status](convex/CUTOVER.md) lists what has landed, with the evidence for each line, and
what still waits.

## The public site

The public site organises oncology into 21 entity kinds (`src/lib/kinds.ts`: cancers, fronts, technologies, targets, biomarkers, treatments and tests, companies, institutions, pathways, glossary terms, trials, pairings, roadmaps, ideas, collections, people, bottlenecks, key papers, journals, years and care protocols), grouped into six navigation areas (`src/lib/nav.ts`):

- **Start here:** browse by cancer, search, connections, For me, Navigator, biomarker matrix, calculators, drug interactions, decision aids, checkpoint side effects, tumour board, compare, counts by category, rankings, timeline, year by year, query builder, graph explorer, saved views and body map.
- **Cancers & treatments:** one page per cancer, front, technology, target, biomarker, treatment or test, trial, pairing, pathway, roadmap, bottleneck, idea, care protocol, glossary term and collection, plus target dossiers, regimens, lines of therapy, staging and risk scores, treatment journeys, organ maps, 3D molecules and the mechanics of cancer.
- **News & evidence:** Edge feed, journals, key papers, trials in plain words, trial design picker, guideline comparisons, forest plot, evidence strength, catalyst calendar, deals, exclusivity expiry, pipeline funnel, open drug engine, regulatory regions, funding verdicts, country coverage, survival statistics, side-effect rates, audit and corrections.
- **Institutions & people:** cancer centres, universities, trial leadership, people, heroes and heroines, companies, startups, investors, company scorecards, trial sponsors, manufacturing map, countries, cases by country and funding flows.
- **Living with cancer:** For me, the first 60 days, appointment prep packs, side effects, symptom to test, report reader (runs locally in the browser; nothing is stored), survivorship planner, second opinion, financial help, free in oncology, regional coverage guides, diet and lifestyle, supportive care, recovery and complementary approaches graded by evidence.
- **Learn & contribute:** reading paths, methodology, roadmap, gaps, coverage of the field, review queue, reviewer roster, contributors, idea votes, teaching packs, weekly issue, suggest an edit, answer quality, data dictionary, Open API, open data and open-source and commercial oncology software.

Readers can switch **region** (so "approved" reflects their regulator's verdict, with other regions shown beside it), **reading layer** (Technical, Plain or Simple in `src/lib/layer.ts`), and **interface language** across nine languages (English, Spanish, Chinese, Portuguese, Hindi, French, German, Japanese and Arabic, with right-to-left layout for Arabic, in `src/lib/i18n/`).

## Ask OnCo: what it guarantees

The Explorer's Ask page (`onco.jlast.io/ask`) is the exception to everything in this section: an AI model writes its answers. It is labelled model-written, a research prototype and not clinician-reviewed. A program checks its citations and figures, spending is capped, and questions are not stored. Its rules are in [the model-written answer](ASK.md#the-model-written-answer).

Elsewhere, Ask OnCo (`onco.cc/ask/`, `npx onco-cc ask` and the `ask` tool in `onco-mcp`) answers questions directly from the OnCo corpus. Its technical pipeline is documented in [Ask OnCo](ASK.md); its product guarantees come from `src/lib/ask.ts`, `src/lib/ask-compose.ts` and `src/lib/ask-reasoning.ts`:

- **No language model is involved.** Retrieval fuses lexical search and concept search, then assembles answers deterministically from record text and reviewed structured rows.
- **Every sentence carries a citation.** Intent templates cover twelve question shapes (define, treatments, approval, mechanism, side effects, trials, results, compare, prognosis, who, cost and biomarkers), putting the plain-English TL;DR first and one level deeper after. When no template applies, extractive sentence retrieval returns the highest-scoring sentences from the retrieved records with their source links.
- **Structured reasoning sits beside the answer, never in place of it.** On `/ask/`, a build-time index distilled from the argument graph (`src/lib/reasoning/ask-reasoning-build.ts`) surfaces computed GRADE tiers, downgrades, open defeaters, latest data cuts, ongoing registry trials and head-to-head or incomparable verdicts across decision-model options.
- **Built to say nothing rather than say something doubtful.** The reasoning matcher fires only when the question names a trial, two drugs, or a drug with a cancer and an evidence cue; it never fires on definitions, approvals, cost, people, companies or journals. Claims restricted to one phase of treatment or population stratum are not shown for another, matching runs on whole tokens longest-first so fragments cannot collide inside unrelated words, and unselected strata are listed in `otherPopulations` rather than hidden.
- **Source conflicts travel with their figures.** When a publication itself prints two conflicting readings (`sourceConflict`), Ask carries that disagreement alongside any cited answer sentence that states the affected figure.

## Argument graph and decision aids

Beyond individual entity pages, OnCo encodes the evidence chain between a paper's reported result and a clinical claim as structured data ([The argument graph](REASONING.md)):

- **Explicit evidence steps:** Addressable paper results (`src/lib/paper-result.ts`) carry cohorts, time origins and data-cut supersession links. Bindings map each result's population, intervention, comparator and endpoint into a controlled situation vocabulary (`src/lib/reasoning/situation.ts`).
- **Computed gaps and doubts:** `ArgumentGraph` (`src/lib/reasoning/argument.ts`) compares each evidence line's binding against its claim to surface population or clock gaps, wide intervals, post-hoc or response-defined subgroups, interim analyses, superseded cuts and overlapping cohorts.
- **Defeaters, absences and translations:** Defeaters record open, resolved or accepted reasons to doubt a claim or result. Absence claims record the registry and literature searches that found no reporting trial, along with ongoing NCT numbers. Translation claims state the assumption required to borrow evidence across settings.
- **Decision models and aids:** Structured decision models (`src/lib/reasoning/decision.ts`) pair options with claim-backed arguments for and against, explicit uncertainties and sequencing constraints. Interactive decision aids on `/tools/` quote the guideline statements that apply with their sources rather than issuing clinical advice.
- **Enforced gates:** `src/lib/reasoning/gates.test.ts` checks that every number in a claim appears in a cited result, quoted sentence, premise or search, that no claim rests solely on superseded cuts, and that every computed gap carries a factual applicability note.

## The standalone Explorer

The Explorer (`packages/convex-explorer/`) is a standalone, read-only React and Vite application that reads only public Convex queries and two public actions (`packages/convex-mirror/convex/`). It imports nothing from `src/data`, holds no credentials, and lets readers and contributors inspect live synced entities, full-text paper results, source conflicts, clinical reasoning slices, immutable editions and per-row revision history.

See the [Explorer guide](EXPLORER-GUIDE.md) for a walkthrough of its pages and [Convex Explorer architecture](convex/EXPLORER.md) for the read model and query bounds.

## Machine access

The same static build serves:

- **Static API (`/api/v1/`):** JSON, NDJSON, CSV per kind, JSON Schema, OpenAPI 3.1, per-entity Markdown context files, RDF N-Triples and Turtle, reasoning and lineage bundles, and Atom, JSON and iCalendar feeds.
- **CLI (`packages/onco-cli/`):** `npx onco-cc` for searching, fetching, listing, exporting and running `ask` from terminals and scripts.
- **MCP (`packages/onco-mcp/` and `mcp/`):** `npx -y onco-mcp` over the static API, plus `npm run mcp` for the larger in-checkout server.
- **WebMCP:** five read-only browser tools exposed progressively in supporting browsers ([WebMCP](webmcp.md)).

See [Access to OnCo](ACCESS.md) for file tables and commands.

## Governance, operations and licensing

- **Releases.** The fork deploys continuously from `main` ([Deployment](ops/DEPLOY.md)). Data-only jobs reject product edits. Reviews go through [pull requests](PRODUCT-APPROVAL.md#optional-review).
- **Operations transparency:** `/admin/ops/` publishes aggregate compute spend, worker efficiency, evaluation scoreboard status and filed process improvements ([Operations dashboard](ops/README.md)).
- **Editorial standards:** Tone, plain-English writing, sourcing and duplicate prevention are governed by [House style](HOUSE-STYLE.md), [Tone](TONE.md), [Open data](DATA-SOURCES.md) and [Duplicate records](DUPLICATE-RECORDS.md).
- **Decisions and vision:** Taken and open owner decisions are collected in [Decisions](DECISIONS.md). The intended end state is described in [Vision press release](VISION-PRESS-RELEASE.md) and [Ideal architecture whitepaper](IDEAL-ARCHITECTURE-WHITEPAPER.md).
- **Licences:** Code is licensed under MIT ([LICENSE](../LICENSE)). Data under `src/data/` and derived files are licensed under CC BY-NC 4.0 ([LICENSE-DATA](../LICENSE-DATA)): free for individual and educational use with attribution (`Data from OnCo (onco.cc)` linked to `https://onco.cc`), paid licence required for commercial use. Citation metadata lives in [CITATION.cff](../CITATION.cff).
