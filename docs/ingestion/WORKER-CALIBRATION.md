# Choosing a model and reasoning effort

Run ordinary Sonnet extraction through **Antigravity Sonnet** (`providerInstanceId: "antigravity"`, `model: "claude-sonnet-5-5"`, `options: { thought_level: "medium" }`) rather than Claude Code (`claudeAgent`, `effort: "medium"`). This is the current operating choice during measurement. The history cannot establish that it is cheapest or most accurate. Route by the work remaining on the paper. A more capable reader cannot recover a source that the parser withheld.

## What we measured

We replayed 128 distinct recorded jobs through pool 302, including three non-ingestion jobs. The 125 ingestion jobs account for 8,814 model requests. We matched the prompt, cache-read and output totals to the original ledger before assigning each setting. Of those pools, 115 ran on Codex high, one on Codex medium, three on Opus high and six on Sonnet medium. None compared two settings on the same frozen task. There is no evidence here to tune effort automatically.

A combined Modal check has an observed timestamp inside 114 trajectories. The six Sonnet workers spent 930,199 of 986,192 uncached input tokens and 206,013 of 234,013 output tokens before that check. The 28,000 later output tokens include ordinary review and handoff. Reasoning tokens are included in output. The six workers recorded 68,205 reasoning tokens. These counters cannot be converted to a percentage of a subscription. Provider token definitions differ.

For 104 Codex high pools with an observed boundary, ten with a passing first batch had a median 10,520 uncached input tokens after launch. The 92 that failed had 27,327.5. Two lacked a completed first-batch verdict. Many aggregate failures involved unrelated style checks. The difference motivates keeping common editorial baseline comparisons at the coordinator. It is not an estimate of savings from reducing reasoning effort. Source volume, supplement availability, code version, assignment policy and the brief varied across jobs.

## Dispatch and feedback

1. Run the deterministic inventory and source checks first. Route missing XML, inaccessible supplements, graphics, unsupported spreadsheets or OCR-only text to source recovery. Preserve named gaps. Do not spend another model call rereading identical incomplete inputs.
2. Keep a routine extraction together by analysis family, with headings, notes, denominators and sibling levels. Use one typed template for repeated rows. A large registry table alone does not justify more reasoning. Send only unresolved regions back to the reader.
3. Flag conflicting denominators, time-varying effects, unmatched versus matched populations, changing reference groups, overlapping cohorts and possible treatment interactions for independent review. Include the competing source spans, analysis IDs and precise question. Test higher effort on these cases separately. Do not automatically invoke another model or assume access to more Fable quota.
4. Keep coverage, missingness and query tests separate from quote verification. Record a source discrepancy separately from a worker mistake. Track retry cost and review minutes, including unsuccessful attempts. A safety error blocks promotion even if more rows were recovered.

At dispatch, pass the actual requested model and effort together to the ledger planner. These flags document dispatch intent. The orchestrator still selects the model. Assignments preserve the template hash, source hashes, XML row counts, tables with no parsed rows and listed supplements. At completion, record the worker using the ordinary command. Read the setting from the trace. A mismatch or unknown setting must be investigated before comparing settings. Runs can specify a task kind with --kind. Keep reviews, fixes and research separate from pool medians.

    L=scripts/reasoning/ingestion-ledger.ts
    npx tsx $L replay                 # dry run, historical jobs with exact usage matches only
    npx tsx $L replay --write         # append missing observations once
    npx tsx $L report --json

The report counts unique Claude messages, Antigravity `PLANNER_RESPONSE` turns, and differences between successive cumulative Codex counters, keeping `antigravity`, `claude` and `codex` medians separate because provider token definitions differ. A boundary is the first launch containing verification plus validation or typecheck. Missing timestamps, multiple sessions or a boundary outside the observed requests give an unknown phase split. A trace can contain multiple settings. Never assign its total to one of them. The ledger stores aggregate measurements. Keep raw transcripts, paths, source packets and adjudication notes local.

## Measuring an alternative

Use the exposed audit examples for development. The first study should hold the model fixed and test lower effort for explicit table transcription. In a separate study test higher effort for resolving conflicts. Compare different models only after isolating the task and effort settings. Blind the reviewer to model and effort. Keep the input bytes, allowed tools, output schema and retry budget the same. Randomize execution order within each independent study family. Count failures, zero-yield packets and manual corrections. Assign no rescue to just one arm.

For a confirmatory study freeze at least 20 new independent families per job, outside prior development and the previous pilot. Before dispatch write a plan with job, briefHash, control and candidate (model/effort), and families (family and packetHash). Each hash is a lowercase SHA-256 digest. The packet covers the exact source versions, regions, tool configuration and extraction contract. Keep a separate sealed reference with two independent inventories, reconciled rows and a predeclared list of critical items. Use the cohort evaluation rules for one-to-one matching and independent safety review.

    npx tsx scripts/reasoning/compare-workers.ts plan.json scores.json

The score file contains planHash over the exact plan bytes and a scores array. Submit one object per family and setting. Include family, setting, packetHash, briefHash, referenceHash, eligible, submitted, matched, tests, matchedTests, safetyErrors, unresolved, reviewed, criticalMisses, uncached, read, output, seconds and reviewMinutes. Include all attempts per arm. Use the same reference digest for the pair. This comparator consumes reviewed counts. It cannot independently verify blinding, family independence or the reviewer's judgments.

Report paired differences by family, including changes in interaction recovery. A usable candidate needs at least 90% recall, 99% precision, no safety errors, no critical omissions and no loss of interaction tests in any family. Include papers containing tests. An experiment with no tests cannot qualify subgroup work. Inspect family-level uncertainty and replication on fresh material before switching. A passing diagnostic does not change dispatch. Reject apparent improvements bought through more manual review or worse coverage. Compare uncached input, cache reads, output and review time separately until a reliable cost function is available.
