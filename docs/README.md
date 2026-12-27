# OnCo documentation index

Master index of OnCo's product, technical, editorial and historical documentation.

- **Reviewing the methods? Start here:**
  1. [System architecture](ARCHITECTURE.md) for the map of records, build paths, Convex editions and scale commands.
  2. [The argument graph](REASONING.md) for the typed records (paper results, cohorts, bindings, claims, assumptions, defeaters, decision options) and gates.
  3. [The reasoning kernel](KERNEL.md) for deterministic gap checking, doubts, GRADE certainty ledgers, three-valued eligibility, option comparison, safety gates and compiled safety rules.
  4. [The refutation audit](REFUTATION.md) for how the corpus challenges claims, the four-tier rubric and recorded literature searches.
  5. [Ingestion](INGESTION.md) for full-text extraction pools, verbatim span verification and yield scoring.
  6. [Evaluation suites](evals/README.md) for the deterministic probe suites, rising floors and public archive.
- **New to OnCo?** Start with [README](../README.md), [Product overview](PRODUCT.md) and [System architecture](ARCHITECTURE.md).
- **Making a change?** Read [Contributing](../CONTRIBUTING.md), [House style](HOUSE-STYLE.md) and [Releases](PRODUCT-APPROVAL.md).
- **Working as an agent?** Read [AGENTS.md](../AGENTS.md), [Records and merges](ops/AGENT-WORKFLOWS.md) and [Testing and gates](TESTING.md).
- **Looking for numbers?** Corpus counts live in one dated scale table in [System architecture](ARCHITECTURE.md) and print live from `npm run validate`.

## Product

| Document | Covers |
| --- | --- |
| [Product overview](PRODUCT.md) | Who OnCo serves, the Explorer, public MCP and API access, governance and licences |
| [Explorer guide](EXPLORER-GUIDE.md) | Reader guide to the pages and Revision History drawer of the standalone Convex Explorer |
| [Releases](PRODUCT-APPROVAL.md) | Automated checks, data-only jobs, optional proposals and live verification |
| [Operations dashboard](ops/README.md) | What `/ops` shows, where each panel's figures come from and what the privacy filter removes |
| [Decisions](DECISIONS.md) | Taken and open owner decisions, with dates and links to their in-repo sources |
| [Access: web, API and MCP](ACCESS.md) | Hosted `/mcp` endpoint (11 tools), `/skill.md`, reasoning/lineage/proof export scripts and local session graph server |
| [Press kit](press-kit.md) | Reusable copy blocks, live metadata count command, attribution and licence summary |
| [Launch copy](launch-copy.md) | Ready-to-post launch copy and factual guardrails |
| [Distribution plan](DISTRIBUTION.md) | Channel-by-channel reach plan and assets |
| [Vision press release](VISION-PRESS-RELEASE.md) | Working-backwards description of the intended end state |
| [Ideal architecture whitepaper](IDEAL-ARCHITECTURE-WHITEPAPER.md) | Evergreen target systems and epistemic architecture |

Repository entry points: [README](../README.md), [Contributing](../CONTRIBUTING.md), [Corrections log](../CORRECTIONS.md) and [Agent rules](../AGENTS.md).

## Technical

### Architecture, reasoning and Convex

| Document | Covers |
| --- | --- |
| [System architecture](ARCHITECTURE.md) | Start here. Map of the parts, build paths, browser data sources and the measured scale table with its commands |
| [The argument graph](REASONING.md) | The records: results, cohorts, bindings, claims, typed assumptions, defeaters, decision models, options and gates |
| [The reasoning kernel](KERNEL.md) | The program that reads the graph: gaps, doubts, certainty grades, eligibility, option comparison, safety gates, compiled safety rules and projection |
| [The refutation audit](REFUTATION.md) | What the corpus holds against each claim, the four-tier rubric, what a contradiction does to a grade and a verdict, and how a search for refuters is recorded |
| [Ingestion](INGESTION.md) | Pools, the ledger, verification against the source text, the archive and the yield audit |
| [Convex overview](convex/README.md) | What reads Convex and what the experiments established |
| [Cutover to Convex](convex/CUTOVER.md) | Current editing procedure, measured results, outstanding work and owner decisions |
| [Convex storage](convex/STORAGE.md) | Tables, indexes, editions, changesets and scopes |
| [Convex operations](convex/OPERATIONS.md) | Deployments, tokens and Bun commands for sync, editions and verification |
| [Convex Explorer architecture](convex/EXPLORER.md) | Explorer read model, its public queries, actions and mutation, limits and isolation test |

### Evaluations and testing

| Document | Covers |
| --- | --- |
| [Evaluation suites](evals/README.md) | Registry of eval suites, fixtures, floors, ratchets and `/ops` and `/evals` mapping |
| [Opus and graph guidance](evals/EVIDENCE.md) | [Use the skill](ACCESS.md#research-with-the-argument-graph), compare [clinical judgment](evals/JUDGMENT.md) and inspect [decisions under changed assumptions](evals/PLANS.md) |
| [Eval coverage map](evals/EVAL-COVERAGE-MAP.md) | Eval gap audit, coverage status and dated suite baselines |
| [Testing and gates](TESTING.md) | Validation gates, GitHub Actions CI, Modal runner and load-sensitive render tests |

### Ingestion, operations and automation

| Document | Covers |
| --- | --- |
| [Ingestion overview](ingestion/README.md) | Map of ingestion procedure, tooling, dated research notes and frozen code-read files |
| [Ingestion workflow](INGESTION-WORKFLOW.md) | Full-text paper extraction, span verification, supplements and pool tooling |
| [Deployment](ops/DEPLOY.md) | Continuous deployment from `fork/main`: the Explorer on Vercel, Convex functions by workflow, content sync after audits |
| [Continual improvement CLI](ops/CONTINUAL-IMPROVEMENT.md) | Ops CLI commands for feedback, sync and snapshots |
| [Trace and feedback review, 17 Dec 2026](ops/reviews/2026-12-17-trace-and-feedback-review.md) | First standing review: Modal spend, false full-suite failures, ops data gaps, ranked backlog |
| [Weekly gap fill](AUTOMATION-FILL-GAPS.md) | Weekly workflow that drafts records for corpus gaps |
| [Weekly re-check](AUTOMATION-WEEKLY-RECHECK.md) | Weekly workflow comparing OnCo records against public sources |
| [Research lead monitor](RESEARCH-LEAD-MONITOR.md) | Private editorial queue for approvals, readouts and guidelines |
| [X research monitor](X-RESEARCH-MONITOR.md) | Allowlist monitor for official oncology accounts |

### Package documentation

| Package | README |
| --- | --- |
| `packages/convex-mirror` | [Convex mirror README](../packages/convex-mirror/README.md) |
| `packages/convex-explorer` | [Convex Explorer README](../packages/convex-explorer/README.md) |

## Editorial & Standards

| Document | Covers |
| --- | --- |
| [House style](HOUSE-STYLE.md) | Checked tone rules, mechanical rules (no em/en dashes, plain sentences) and quotation rule |
| [Tone](TONE.md) | Writing about cancers that kill people, with worked before-and-after examples |
| [Cancer pages](CANCER-PAGES.md) | What counts as a cancer record and required fields |
| [Cancer families](CANCER-FAMILIES.md) | How a cancer family page aggregates its child subtypes |
| [Open data behind OnCo](DATA-SOURCES.md) | Inventory of upstream public databases, licences and refresh cadence |
| [Duplicate records](DUPLICATE-RECORDS.md) | Merge rules and deduplication workflow (`npm run dedupe`) |
| [Care protocols](PROTOCOLS.md) | Step-by-step care protocol schema, domains and sourcing |
| [Tables](TABLES.md) | Shared table engine, filter state and column width rules |
| [Mobile](MOBILE.md) | Two-column tools and mobile layout standards |
| [Page titles](PAGE-TITLES.md) | Page title review rules |
| [Information architecture](INFORMATION-ARCHITECTURE.md) | Survey of page furniture, labels and entry points |
| [Search misses](SEARCH-MISSES.md) | Privacy-preserving counting of unanswered reader searches |
| [Open pipeline](OPEN-PIPELINE.md) | Combination proposal rules and non-advice framing |
| [Analytics](ANALYTICS.md) | Analytics loader configuration |
| [Dataset card](dataset-card.md) | Hugging Face dataset card template for tagged releases |

## Dated / Historical Records

These files are kept intact for traceability and code-comment links. Check the date on each record before relying on its figures.

### Architecture, Convex and reasoning logs

| Date | Document | Summary |
| --- | --- | --- |
| 4 September 2026 | [OnCo initial design spec](superpowers/specs/2026-09-04-onco-design.md) | Original design specification |
| 17 September 2026 (retired) | [WebMCP](webmcp.md) | Browser WebMCP tools for the legacy static Next.js site (removed on 24 December 2026) |
| 21 September 2026 (superseded) | [Health data compliance](HEALTH-DATA-COMPLIANCE.md) | Account compliance analysis superseded by the signed-out site decision |
| 11 December 2026 | [Argument graph strategy review](REASONING-STRATEGY-REVIEW.md) | Five-run evaluation of structural reasoning strategies |
| 11 December 2026 | [Reimagining OnCo around the argument graph](REIMAGINING-ONCO.md) | Migration contract for argument-graph integration |
| 13 December 2026 | [Convex data proposal](CONVEX-DATA-PROPOSAL.md) | Pre-implementation storage proposal (draft; table names differ from as-built) |
| 13 December 2026 | [Convex cutover acceptance tests](ingestion/CONVEX-CUTOVER-TESTS.md) | Pilot acceptance criteria measured at `b604b8821` |
| 15 December 2026 | [Convex Phase 0 log](convex/PHASE-0.md) | Baseline measurements of storage and sync primitives |
| 15 December 2026 | [Convex Phase 3A log](convex/PHASE-3.md) | Hardened store, argument graph in shadow, changeset diffs and Decision E |
| 15 December 2026 | [Convex Phase 3B log](convex/PHASE-3B.md) | One-command shadow integration, recovery drill and parity checks |
| 16 December 2026 | [Convex shadow runbook](convex/SHADOW-RUNBOOK.md) | Historical procedure and ledger of local comparisons through wave 72 |

### Ingestion research notes and frozen templates

| Date / status | Document | Summary |
| --- | --- | --- |
| 12 December 2026 | [Parsers](ingestion/PARSERS.md) | Evaluation of parsers for supplements, figures and publisher PDFs |
| 13 December 2026 | [Worker calibration](ingestion/WORKER-CALIBRATION.md) | Model and reasoning-effort calibration note |
| 13 December 2026 | [Worker trace audit](ingestion/TRACE-AUDIT.md) | Worker trace review through pool 376 |
| 13 December 2026 (frozen) | [Worker trace overhead](ingestion/TRACE-OVERHEAD.md) | Fixed worker overhead through pool 376 (asserted verbatim by `worker-overhead.test.ts`; do not edit) |
| 15 December 2026 | [Cohort depth](ingestion/COHORT-DEPTH.md) | Preserving the analysis behind each extracted result |
| Frozen template | [Pool brief template](ingestion/POOL-BRIEF.md) | Worker prompt template rendered and hashed by `ingestion-ledger.ts` (do not edit) |

### Planning records and coverage audits

| Date | Document | Summary |
| --- | --- | --- |
| 8 September 2026 | [Gap audit](GAPS.md) | Early corpus audit at `2f94c7e` |
| 9 September 2026 | [100 improvements](IMPROVEMENTS-100.md) | Early improvement plan |
| 10 to 15 September 2026 | [Launch checklist](LAUNCH.md) | September launch readiness checklist |
| 22 September 2026 | [Content roadmap](CONTENT-ROADMAP.md) | Pages to write and cross-connections measured in September |
| 24 September 2026 | [Cancersim terms gap](CANCERSIM-TERMS-GAP.md) | Term gap audit worked through the same day |
| 28 September 2026 | [Cancer page plan](CANCER-PAGE-PLAN.md) | Cancer page information-architecture plan |
| 7 October 2026 | [Trial participation size impact](TRIAL-PARTICIPATION-SIZE.md) | Repository size and build impact measurement for PR #234 |
| 10 October 2026 | [UCSF breast-study coverage audit](audits/ucsf-breast-2026-10-10.md) | Coverage comparison against UCSF breast cancer studies |
| 6 November 2026 (updated 25 November 2026) | [Elicit AI for Pharma map audit](elicit-market-map-audit-2026-11-06.md) | Company coverage audit against Elicit's pharma AI map |
| 8 November 2026 | [OncoGuide payload coverage gaps](ONCOGUIDE-PAYLOAD-GAPS.md) | ADC payload coverage audit |

### Deep-dive QA checklists (September 2026)

| Date | Document | Cancer / family |
| --- | --- | --- |
| 24 September 2026 | [Gallbladder QA](GALLBLADDER-QA.md) | Gallbladder cancer deep dive |
| 24 September 2026 | [Pancreatic QA](PANCREATIC-QA.md) | Pancreatic cancer deep dive |
| 24 September 2026 | [TNBC QA](TNBC-QA.md) | Triple-negative breast cancer deep dive |
| 25 September 2026 | [Breast family QA](BREAST-QA.md) | Breast cancer family round |
| 25 September 2026 | [Colorectal QA](COLORECTAL-QA.md) | Colorectal cancer deep dive |
| 25 September 2026 | [Lung QA](LUNG-QA.md) | Lung cancer deep dive |
| 25 September 2026 | [Prostate QA](PROSTATE-QA.md) | Prostate cancer deep dive |
| 25 September 2026 | [Skin QA](SKIN-QA.md) | Skin cancer family round |

### September 2026 wiring hand-off notes

| Date | Document | Batch |
| --- | --- | --- |
| 9 September 2026 | [Batch A](wiring/A.md) | Patients and families |
| 10 September 2026 | [Batch B](wiring/B.md) | Clinician power tools |
| 10 September 2026 | [Batch C](wiring/C.md) | Scientist tools |
| 9 September 2026 | [Batch D](wiring/D.md) | Builders and investors |
| 9 September 2026 | [Batch E](wiring/E.md) | Data quality and currency checks |
| 11 September 2026 | [Batch F](wiring/F.md) | Site mechanics |
| 10 September 2026 | [Batch G](wiring/G.md) | Visuals |
| 9 September 2026 | [Batch H](wiring/H.md) | Community |
| 9 September 2026 | [Batch I](wiring/I.md) | AI, search and graph power |
| 9 September 2026 | [Batch J](wiring/J.md) | Intelligence feeds and currency automation |
| 10 September 2026 | [Batch K](wiring/K.md) | Every page has content |
| 10 September 2026 | [Ask wiring](wiring/ASK.md) | First templated Ask OnCo wiring |
| 10 September 2026 | [Portraits wiring](wiring/PORTRAITS.md) | Wikimedia Commons portrait fetching |

## Generated files (not listed above)

Files under `docs/proposals/` and `docs/TRIAL-PARTICIPATION-COVERAGE.md` are written by scripts and weekly workflows and are intentionally omitted from the curated tables above.
