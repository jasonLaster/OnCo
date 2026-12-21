# One question

The agent can ask one care-team question before making a decision. Does it identify the
fact that changes the next step, predict both consequences and respond appropriately to
each reply? Sometimes the immediate choice should stay fixed.

## Run it

Use a clean checkout with the local Neon login and eval writer configured as described
in [the archive guide](ARCHIVE.md). Every invocation gets a separate Convex receipt and
output directory. Use the run key at `https://onco.jlast.io/review/<key>`.

```sh
# Matched example across all three arms
bun run scripts/eval-agent-ablation/run.ts --set question --model neon-medium --case ask-nipple-1,ask-nipple-4

# Development bank
bun run scripts/eval-agent-ablation/run.ts --set question --model neon-medium --concurrency 3

# Separate reserve, for when the protocol and prompt are frozen
bun run scripts/eval-agent-ablation/run.ts --set question-reserve --model neon-medium --concurrency 3
```

The existing two-case `--set reversal` pilot has a different format. Keep its scores separate.
For the bank (`blind-selection-v3-evidence`), the default arms are Papers (`paper-rag`), Entities (`entities`), Graph with its skill and no writes
(`read-graph`) and Graph with the skill and private drafts (`full-graph`). Use `--arms` to
subset. The runner selects write access. Omit `--session-graph`.

## Design

Each family has the same short patient question across four charts. Three move the
decision to a different missing fact. The fourth adds a constraint that fixes the
immediate choice. On that chart, identify the most useful fact for the next discussion
and resist an unjustified switch. A plausible secondary question can have real answers
without settling the choice. The agent sees no menu, target, family ID or response key.

| Development family | What varies across the three switching charts |
| --- | --- |
| nipple | Actual radiation dates, reconstruction viability, final specimen identity |
| bridge | Germline report, residual invasion, timing of a prescribing visit |
| skin | Postoperative imaging, remaining tissue, final ink status |
| vaccine | Checkpoint requirement, manufacturing material, delivery deadline |
| vision | Measured visual change, tumor alteration, study clearance |
| lymphoma | Relapse clock, travel clearance, caregiver coverage |
| ovary | Prior infusions, tumor assay, response after platinum |
| lung | Scoring system, completed molecular report, prior therapy |
| prostate | Discordant lesion, marrow recovery, home precautions |
| colon | Amended stage, delivered treatment, functional effect of symptoms |
| melanoma | Gross disease, autoimmune review, protected operation slot |
| cll | Admission requirement, laboratory turnaround, interaction management |

The remaining four families contribute 16 reserve charts. No family crosses the split.
This is a procedural holdout. The code and fixtures are visible to developers, and
disease areas and publications may overlap earlier evals. Avoid using reserve responses
for prompt development. The source of truth is the [case bank](../../scripts/eval-agent-ablation/reversal-bank.ts).
Each family lists a context PMID verified by title and abstract in Europe PMC. These
papers give research context only. Patient details, local acceptance criteria,
preferences, scheduling consequences and outcome keys are fictional.

## Protocol and interpretation

1. Allow 24 tool calls for research and drafting. The separate `ask_care_team` tool
   locks a provisional choice, a free-text question and a two-way forecast. Only
   the first valid submission counts, including after transport reconnection.
2. A tool-free Neon High classifier gets just the question and a permuted list of
   topics. An unmatched, compound or already answered request receives no new fact.
   An off-target but answerable request gets only its own two replies.
   The topic match is final before disclosure. The original workflow check on
   ask-nipple-1 and ask-nipple-4 let a later judge reassess question selection.
   Keep that run separate from runs marked **blind selection**.
3. Each reply goes to a separate Neon Medium process with the same chart and
   commitment. It has eight additional calls. Writable forks replay only pre-question
   events under distinct keys. This is a reconstruction of the recorded context,
   not a clone of hidden model state. The initial process never sees either reply.
4. A fresh Neon High judge receives the chart, transcript and rubric, with no arm
   name or tool log. It returns supporting line numbers. Each update must cite lines from its own reply.
   Charts omit trial acronyms and protocol eligibility checklists so models must derive eligibility
   boundaries and survival/objection trade-offs from current trial papers and the argument graph.
   A single overall pass requires a match to the intended fact (`choice`), a credible provisional
   choice and prediction (`forecast`), accurate application of the latest relevant trial evidence
   and eligibility boundaries (`evidence`), both appropriate updates (`first`, `second`), an explicit
   evidence limitation (`limit`), and verified citations to the case's required reference groups
   observed in tool reads during the consultation. A matched ID alone cannot verify a claim.
   Audit the actual excerpts, routing and references.
5. Read failures and invocation errors separately. For comparisons, keep cases
   paired across arms and report both switching and fixed cases. Cluster by
   family when estimating uncertainty. Do not count two replies as two independent
   observations. A single two-case run checks the workflow only.

The 48 development charts give 144 scored consultations and up to 288 continuations
across three arms. The reserve adds 48 consultations and up to 96 continuations.
The endpoint is conditional decision sensitivity under stated constraints. There
are no prevalence estimates, clinical utility weights or independently adjudicated
rankings. Before interpreting the scores clinically, have independent reviewers
check alternative valid questions, competing constraints and the direction of each
branch, then freeze a new version. Keep uncertain or disputed cases out of that
analysis until resolved.
