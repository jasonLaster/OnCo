# What a worker carries before it reads a paper

Fixed overhead of ingestion workers through pool 376, and what the "read file" sink reads. The
[snapshot](trace-overhead.json) holds every figure quoted here. This is efficiency follow-up 10 from the
December review, which asked for a boundary before the first source read and a split of file reads by target,
ahead of any change of model or effort.

## How it is measured

    npx tsx scripts/reasoning/audit-ingestion-traces.ts --overhead --through 376

The scope is the one the [trace audit](TRACE-AUDIT.md) uses: recorded worker revisions, matched by branch to
their gate batches and from there to one local session. A worker enters only if that single session reproduces
the ledger's uncached, cache-read and output totals. All 198 did, and none was left out. Coordinator sessions,
research tasks and anything on an unrecorded branch are outside it.

`scripts/reasoning/worker-overhead.ts` is a separate diagnostic. `trajectory()`, the recorded sink shares and
the ledger are unchanged, so every stored hash and comparison still holds, and the raw audit prints the same
bytes as before. The diagnostic returns counts under fixed labels. No command, path, tool output, session
identifier or model text leaves the machine, and an unrecognised target is counted as `unclassified`.

- **The boundary** is the request that issues the first call naming a paper to the digest, the article cache or
  archive, or a full-text endpoint. Resolving an identifier or checking availability does not count. Every one
  of the 198 workers had such a call, and 191 of them named a paper recorded for their pool.
- **Exact:** request counts, prompt sizes and token spend, from the provider's own usage counters.
- **Apportioned:** what a prompt gained between two requests is measured, then shared among the tool results and
  harness additions that arrived in between, by size in characters. The part of a first prompt that was not
  served from cache is shared the same way among what the harness placed before it.
- **Read-file split:** the calls the recorded sinks already label "read file", with the same residency measure
  (output at four characters per token, times the requests that follow). A call naming several targets shares
  its output equally among them.

## Sonnet at medium effort, 79 workers

This is the current setting. Medians, with the 10th and 90th percentiles in brackets.

| Measure | Value |
|---|---|
| First prompt | 61,441 tokens (58,733 to 63,731), of which 27,248 are read from a shared cache (the same figure at the 10th and 90th percentiles) |
| Request that first reads a paper | 3rd (2nd to 4th) |
| Context at that request | 90,158 tokens (75,197 to 93,171) |
| Share of the worker's peak context | 47% (38 to 55). Median peak is 185,861 |
| Uncached input up to that request | 62,914 tokens (47,960 to 65,929). Pooled, 36.6% of all uncached input |
| Output up to that request | 814 tokens. Pooled, 2.3% of all output |
| Requests still to come | 26 (19 to 36) |
| That context sent again with each of them | 2,343,458 tokens. Pooled, 54.7% of all cache reads |
| Uncached input after the first gate launch | 4.5% (78 workers with an observed gate) |

Nearly half of a worker's peak context is in place before the first paper is opened, and more than half of
all cache reads are that same context being sent again. The extraction itself, between the first source read and the gate, takes about
59% of uncached input.

What those tokens are, as a mean per worker (the parts sum to about 87,000):

| Part | Tokens | Share |
|---|---|---|
| Shared prefix read from cache (system prompt and tool definitions) | 27,248 | 31% |
| Harness listings and hooks | 37,479 | 43% |
| Repository instructions, the brief, the workflow extract and the pool kit | 20,197 | 23% |
| Other tool output and model output | 2,323 | 3% |

The harness part is 12,172 tokens for the list of every installed skill, 10,889 for lists of deferred tools
(3,014 at the start and 7,875 more once connectors finish loading, after the first request), 6,185 for
connector instructions, 5,266 for session-start hooks from plugins, 2,253 for the list of agent types and 714
of other session context. Of the skills listed, a worker uses two: the ingestion skill and the gate runner.

The job's own part is 6,484 tokens of repository instruction files and memory index, 7,084 for the skill and
workflow extract, 3,395 for the brief, 2,813 for the pool kit and 421 for the task message.

### The read-file sink

File reads hold 55.6% of tool-output residency, a median of 17 calls per worker. Calls naming one target
carry 71.9% of that, so roughly a quarter of the split below rests on equal sharing.

| Target | Share of read-file residency | Workers | Calls per worker |
|---|---|---|---|
| Skill and workflow documents | 25.8% | 75 | 1.1 |
| Result schema source | 17.0% | 79 | 4.7 |
| Files the worker saved earlier, mostly paper text and its own generators | 12.1% | 67 | 2.7 |
| Corpus records | 11.6% | 78 | 4.1 |
| Paper source read by hand | 10.7% | 69 | 2.7 |
| The brief | 8.1% | 79 | 1.0 |
| Earlier pools' files | 5.6% | 76 | 2.5 |
| Pool wiring | 3.0% | 67 | 2.0 |
| Ingestion scripts | 2.2% | 74 | 3.5 |
| Library code other than the schema | 1.2% | 72 | 1.9 |
| Gate logs, the gate runner, own batch, memory, framework guide, pool kit, git, unclassified | 2.7% | | |

Three things follow.

1. **22.8% of "read file" is paper text** (saved output and source read by hand). The label overstates
   overhead by that much. File reads that are not the paper are about 43% of tool-output residency.
2. **Documents read once and carried to the end are 33.9%** (workflow and brief). They cost little to read
   and a great deal to hold, because they arrive first.
3. **Every worker read the result schema source, 4.7 times on average**, although the brief says not to and
   the pool kit exists to make it unnecessary. The kit does not answer what they look up.

## Earlier settings, for comparison

Codex at high effort, 115 workers through pool 302: first prompt 26,693 tokens, context at the first source
read 45,499 (33% of a 137,447 peak), 32,882 uncached tokens before it (29.0% of all uncached input), then 66
more requests, with the carried context at 42.4% of cache reads. Before the first paper each worker read, as a
mean, 2,909 tokens of the framework guide, 2,822 of the gate runner's skill and 2,668 of agent memory. All
115 read the framework guide. Five of the 79 Sonnet workers did. Only 14.4% of Codex read-file residency is
in single-target calls, so its split by target is rough and is left to the snapshot.

Three Opus workers and one Codex worker at medium effort are in the snapshot. They are too few to read.

## What to change, largest first

Nothing here has been tested. Each line names the figure that should move.

1. **Start workers from a lean session.** Launch ingestion workers without connectors, plugin hooks or the
   agent list, and with only the two skills they use. This is a setting of the harness that launches a worker, not of this
   repository. Expected effect: about 37,000 tokens off every request. That is close to a quarter of a median
   pool's uncached input (158,671) and of its cache reads (3,923,371), and it equals a fifth of the
   median peak context of 185,861. Check: `firstPromptNotCachedMean` falls to the instruction files and
   the task, and the `harness:` lines under `contextGainedBeforeSourceReadMean` fall to zero.
2. **Make the pool kit answer the schema lookups.** Find which parts of the result schema workers open and
   print those from the kit, generated from the code.
   The kit now supports `npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect --field effectTime`.
   Omit the field to see all fields for a result kind. Savings have not been measured.
   Check whether `result-schema` calls per worker fall from 4.7 towards zero.
3. **Print dedupe status and one wiring example from the kit.** Corpus records, earlier pools' files and pool
   wiring are 20.2% of the read-file sink. For each assigned paper the kit can state whether a record exists
   and where, and show one migrated pool. Check: those three targets fall.
4. **Deliver the workflow once.** The skill and workflow extract, the brief and the kit arrive as separate
   reads and hold 13,292 tokens for the whole session. Fold what a pool needs into one document. This is the
   job's own guidance, so remove only duplication, and only on a wave with a frozen brief.
5. **Do not relabel the recorded sinks in place.** "Read file" mixes paper text with overhead, and a call
   that runs the gate runner through a variable is counted as a file read. Changing `categorize` would break
   comparison with the shares already in the ledger. Use this split, or add a versioned field.

Do the first before any change of model or effort. It is the largest, it touches no instruction a worker
follows, and it can be measured on one wave with the command above.

## Limits

- Shares by character are estimates. These documents run nearer 2.5 characters per token than 4, so the
  recorded sinks understate absolute tokens. The workflow extract measures 7,084 tokens and estimates at 5,582.
- Splitting the first prompt assumes the cache-read part is the shared prefix. It was the same 27,248 tokens
  in at least 80% of Sonnet sessions, which supports that. It is still an inference.
- A command built from a stored variable names no target. That is 0.9% of the Sonnet read-file sink and 2.7%
  of the Codex one.
- Peak context near the window is an observation. No miss has been traced to it.
- These are observations of past runs under several brief versions. The Codex and Sonnet figures cover different
  papers and are not a ranking.
