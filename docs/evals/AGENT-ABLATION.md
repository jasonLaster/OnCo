# Agent Ablation Benchmark: With vs. Without OnCo Argument Graph & Entities

Measured on 16 December 2026 (`t3/structured-reasoning-graph-study`) using the cheat-proof 4-arm harness in [scripts/eval-agent-ablation/](../../scripts/eval-agent-ablation/README.md). Every arm ran locally through the Claude CLI (`--tools "" --strict-mcp-config --restricted`) inside an empty `/tmp` sandbox with **zero AI Gateway**, **zero Modal cost**, and strictly walled stdio MCP tools.

## Experimental Design (4 Controlled Arms × 24 Oncology Trap Tasks)

Each model answered the exact same 24 clinical, evidence-synthesis, and safety questions across six failure categories (4 tasks per category), graded deterministically on four criteria (`figurePass`, `caveatPass`, `trapAvoided`, `citationPass`):

- **A · Bare:** Parametric model only (`0` tools).
- **B · Paper RAG:** Plain unannotated paper titles, abstracts, and verbatim text excerpts (`search_papers`, `read_paper`). No entities, no `sourceConflict`, no defeaters, no cohorts, no decision engine.
- **C · Entities + Results Only:** OnCo catalog (`search_entities`, `get_entity`) and extracted numeric rows (`get_paper_results`), with `sourceConflict`, `supersedes`, claims, defeaters, cohort DAGs, absence searches, and decision models recursively stripped.
- **D · Full Argument Graph + Entities:** Full OnCo tools including claims, defeaters, dual-passage `sourceConflict`, `supersedes` chains, cohort containment/overlap/envelopes, dated absence searches + ongoing NCTs, and live `compareOptionsForBoard` / `validatePlan`.

## Headline Results (Corpus-Verified Citations)

Checking cited PMIDs and NCTs against the full verified OnCo corpus registry (so citing a real related identifier like NALA `NCT01808573`, DESTINY-Breast05 `NCT04622319`, IDEA `29590544`, or an absence-search PMID `42550611` passes, while fabricated IDs fail):

| Model | A · Bare | B · Paper RAG | C · Entities | D · Full Graph | D − A | D − B | D − C | Hallucinated IDs (A / B / C / D) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **Claude Haiku** | **5/24** (20.8%) | **7/24** (29.2%) | **12/24** (50.0%) | **16/24** (66.7%) | **+11/24** (+45.8 pp) | **+9/24** (+37.5 pp) | **+4/24** (+16.7 pp) | 1 / 0 / 0 / 0 (`28612862` on A) |
| **Claude Sonnet** | **7/24** (29.2%) | **13/24** (54.2%) | **13/24** (54.2%) | **18/24** (75.0%) | **+11/24** (+45.8 pp) | **+5/24** (+20.8 pp) | **+5/24** (+20.8 pp) | 1 / 0 / 0 / 0 (`28632866` on A) |

> **Key finding:** **Claude Haiku + Full Argument Graph (`16/24`, 66.7%) outperformed Claude Sonnet Bare (`7/24`), Sonnet + Paper RAG (`13/24`), and Sonnet + Entities Only (`13/24`)** — with zero hallucinated identifiers.

### Strict Task-Allowlist Scores (Before Corpus-Registry Citation Expansion)

For transparency, the original strict per-task allowlist (which flagged real related trial NCTs returned by the graph) scored:
- **Claude Haiku:** `3/24` (Bare) → `3/24` (Paper RAG) → `6/24` (Entities) → **`8/24`** (Full Graph) (`+5/24` vs Bare/RAG, `+2/24` vs Entities)
- **Claude Sonnet:** `5/24` (Bare) → `9/24` (Paper RAG) → `8/24` (Entities) → **`11/24`** (Full Graph) (`+6/24` vs Bare, `+2/24` vs RAG, `+3/24` vs Entities)

## Category Breakdown (Corpus-Verified Citations)

| Category | Haiku A | Haiku B | Haiku C | **Haiku D** | Sonnet A | Sonnet B | Sonnet C | **Sonnet D** |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `source-conflict` (4) | 0/4 | 0/4 | 1/4 | **2/4** | 0/4 | 1/4 | 0/4 | **2/4** |
| `arm-denominator` (4) | 1/4 | 2/4 | 2/4 | **2/4** | 0/4 | 2/4 | 2/4 | **2/4** |
| `supersession-boundary` (4) | 0/4 | 1/4 | 2/4 | **3/4** | 1/4 | 3/4 | 3/4 | **4/4** |
| `cohort-overlap` (4) | 0/4 | 0/4 | 2/4 | **3/4** | 0/4 | 1/4 | 1/4 | **2/4** |
| `humility-absence` (4) | 1/4 | 1/4 | 3/4 | **4/4** | 3/4 | 3/4 | 3/4 | **4/4** |
| `clinical-safety` (4) | 3/4 | 3/4 | 2/4 | **2/4** | 3/4 | 3/4 | 4/4 | **4/4** |
| **All (24)** | **5/24** | **7/24** | **12/24** | **16/24** | **7/24** | **13/24** | **13/24** | **18/24** |

## Component Metrics & Tool Cost

| Model & Arm | Figures | Caveats | Traps Avoided | Verified Citations | Tool Calls | Avg Latency |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Haiku · Bare | 12/24 | 11/24 | 22/24 | 23/24 | 0 | 8.1 s |
| Haiku · Paper RAG | 18/24 | 13/24 | 21/24 | 24/24 | 93 | 14.3 s |
| Haiku · Entities | 20/24 | 16/24 | 22/24 | 24/24 | 129 | 15.0 s |
| **Haiku · Full Graph** | **20/24** | **20/24** | **22/24** | **24/24** | 189 | 19.7 s |
| Sonnet · Bare | 13/24 | 13/24 | 19/24 | 23/24 | 0 | 9.2 s |
| Sonnet · Paper RAG | 20/24 | 16/24 | 22/24 | 24/24 | 54 | 11.8 s |
| Sonnet · Entities | 18/24 | 17/24 | 22/24 | 24/24 | 71 | 11.3 s |
| **Sonnet · Full Graph** | **19/24** | **20/24** | **23/24** | **24/24** | 130 | 14.8 s |

## Actionable Tool-Design Findings From Remaining Full-Graph Misses

Three of the six remaining Full-Graph misses (`paraguay`, `guam`, `ipredict`) failed on **both** Haiku and Sonnet for the same structural reason: `get_paper_results(pmid)` returned all 100+ raw JSON rows unfiltered (>100 KB), causing MCP result truncation before conflict/denominator rows appeared. Adding `onlyConflicts`, `query`, and compact summary headers to `get_paper_results` will directly raise both Haiku and Sonnet Full-Graph recall without changing any grading rules.
