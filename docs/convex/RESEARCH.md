# Bets and hypotheses

The [Explorer research board](https://onco.jlast.io/research) tracks editorial bets and attributed
hypotheses. Each theme opens with a question, **OnCo’s test** and **OnCo’s assessment**.
**View argument** links to the same question and test, the original claims and the evidence.
Each analysis explains
the strongest case, an alternative explanation, what would change the assessment and the
limits of the search. Its numbered references open source details and original links.

- **Timeline** compares two dated events and reconstructs a question at selected publication
  dates. The assessment and annotations reflect the latest review. Later retractions stay flagged.
- **Evidence** keeps reports of one study, transaction or dataset together. Open a report to
  see which claim it addresses and why the comparison may be indirect. A registration can
  establish the study design without establishing a treatment effect.
- **Stress test** traces the effect of a failed assumption on the steps that require it.
  Separately, withholding a source group replays all linked questions without any of that
  group's readings, including updates that rely on the omitted evidence. Removing a group
  can reduce the evidence without changing the category. Neither exercise edits the journal.
- **Trial audit**, when present, counts distinct registry records under a stated definition.
  A recruiting-only filter and a sponsor exclusion show how the denominator changes.
- [Forecasts](https://onco.jlast.io/research?view=forecasts) lists OnCo’s estimates for
  future public events. The [author histories](https://onco.jlast.io/research?view=authors)
  compare evidence at publication with the latest review. Only a speaker’s own attributable
  forecasts with independently reviewed outcomes can earn a leaderboard rank.
- [Questions](https://onco.jlast.io/research?view=questions) retains the full set of bets and
  hypotheses. Earlier links with a question, filter or date still open the question reader.

Production Convex holds a reviewed release in its own table. A separate anonymous **local Convex**
deployment holds the full editorial journal, original captures and a fictional practice book.
Git holds the software, tests and a generator for that exercise. A new journal entry never goes
live automatically.

## Open the private reader

Run commands from the root of the research worktree with Bun, Node and the dependencies installed
(`npm ci` and `npm ci --prefix packages/convex-mirror`). Use an existing local research deployment
or restore the private export below. A fresh checkout has no editorial records.

```sh
umask 077
review_dir=$(mktemp -d)
bun run research verify
bun run research report "$review_dir/board.html"
open "$review_dir/board.html"
```

The reader is a single HTML file. It works offline, including the date controls and leaderboard.
The browser gets quoted spans, provenance, links and derived views. Raw captures and credentials
stay out of the file. Anyone with the file can read **all** its included statements and dates.
Keep it private. Rebuild to a new path after each import. No network polling or publication runs.

- **Arguments** groups speakers by question. Select a test in the bet matrix to see what was
  measured, why it applies and which conditions are still open. Expand a source for the exact
  wording, dates, access level and hashes. Removing an assumption only changes the current view.
- **Public sources** reconstructs a question using material public by the chosen UTC date.
  A year or month becomes visible at its end. Unknown publication dates stay out. An editorial
  question can be asked retrospectively. A review decision enters on its actual review date.
- **As reviewed** uses the server's admission clock. A backfilled article cannot appear in a
  prior edition. Replay lists changes to the selected argument. An article published before a
  statement enters its opening view, preserving the article's own date in the source details.
- **Leaderboard** shows named speakers, including the reason a statement remains unscored.
  Select **Fictional demo** and switch rounds to see ties, misses and overdue calls.

## Start or restore a dedicated journal

Use a fresh worktree with no hosted Convex configuration for a new instance. Start
`npm run mirror:local` and leave it running for writes. Confirm the deployment is anonymous and
on loopback. Never point the CLI at a shared environment. For an empty instance use
`bun run research sandbox` to try the fictional book. For recovery, import the native ZIP into
an **empty** instance first. The ZIP contains a whole deployment, including empty table definitions.

```sh
# In a second terminal, from the root. Set archive to the private Convex ZIP.
(cd packages/convex-mirror && CONVEX_AGENT_MODE=anonymous ./node_modules/.bin/convex import "$archive")
bun run research verify
```

Compare both journal hashes with the original receipt. To make a new recovery copy, with the
dedicated local backend running and a private destination outside Git, use

```sh
umask 077
(cd packages/convex-mirror && CONVEX_AGENT_MODE=anonymous ./node_modules/.bin/convex export --path "$review_dir/research.zip")
```

## Add a statement or a later result

1. Work in a private directory outside any checkout. Start from the public original. Keep the
   exact response or image at `artifacts/<sha256>` next to a JSON array of
   [research nodes](../../src/lib/reasoning/research-schema.ts). Preserve the authored span and
   hash its UTF-8 bytes separately. A slide transcription requires visual review. Its image hash
   verifies the file and cannot verify the transcription. Record preview and abstract limits.
2. Resolve referenced public entities by running
   `npx tsx scripts/research-refs.ts <public-id> ... > refs.json` on the
   [corpus runner](../TESTING.md) and pulling back `refs.json`. Send only public catalogue IDs.
   An empty array suffices when there are no references. Local import checks the exact ID, name
   and kind. The reverse index exists on the research side only.
3. Put roots before observations and observations before reviews. Use stable `research:` IDs.
   For a hypothesis, separate the speaker, any reporter, the publication and the editor. Split
   the attributed statement into claims and identify editorial tests as such. Group versions of
   the same experiment or transaction under one family. A result can address multiple claims.
4. Run the preflight, then import the reviewed batch. The import rechecks the entire bounded
   journal inside a mutation. A retry with the same IDs and bytes adds nothing. A changed body
   under an existing ID fails. Give new analyses, withdrawals and qualifications their own IDs.

```sh
bun run research check "$review_dir/entries.json" "$review_dir/refs.json"
bun run research import "$review_dir/entries.json" "$review_dir/refs.json"
bun run research verify
```

Keep original publication, event, capture and admission times separate. A source can be relevant
through an explicit assumption about a different population or model. That link stays indirect.
For the pilot bet, one product in one route and indication has to pass delivery, comparative benefit,
safety, manufacturing and access, and commercial backing. A financing event can speak only to
commercial questions. Read the clinical tests separately when judging whether a treatment works.
A safety stop applies to its own product. A search with no hits supplies
context and leaves the claim open.

## Publish a reviewed selection

Keep the selection file alongside the private export, outside Git. Its JSON object maps approved
root IDs to a short `question`, a `topic`, optional `title` and `scope`, and optional `related` root IDs.
Keys determine the public order. Select each author separately when several statements share one
question. Use the same title, question, scope and topic for every member of that group.

For an analysis edition, write the following fields for every question.

- Give `title` a short description of the idea someone would look for in a list. Earlier plans
  without a public title keep the journal title.
- Use `question` to say what a technology or approach would do for whom. It should make sense
  to readers who have never heard of the developer. A partnership, a trial count or a sale can
  motivate an investigation without demonstrating an effect.
- Use `scope` for the proposed test. Name the comparison, the observable outcome and the result
  that would support the idea. Separate delivery, activity at the target, patient benefit and harm.
  For example, to assess a carrier, compare how much of the same medicine reaches the intended
  tissue with and without the carrier at similar blood levels.

Show the current test separately from the dated assessment. A test can be an editorial extension
of a narrower statement about a business or a publication. Preserve that statement, its original
test, claim history and scoring. Keep the credited author’s words and OnCo’s interpretation distinct.
Recheck the timeline, assumptions and milestones against the new question. Preserve the exact terms
of any published event forecasts, even when they concern a different milestone.

For each author's correction or withdrawal, put an approved paraphrase under that author's
`revisions` map keyed by update ID. Preparation refuses to omit a correction or copy a review note.

To include an analysis, prepare a separate [analysis input](../../src/lib/reasoning/research-analysis.ts)
outside Git. Put the main question first in each theme’s `cases`. The reader uses that card’s
`kind` and `question` in the theme list and every section. Put the current assessment in
`headline` and the opening context in `lead`. Explain unfamiliar technologies and identify
the developer where its identity matters for interpreting a study.
The remaining cases appear as related questions. A question can start as a related case and
later receive its own analysis. Keep the earlier essay and its forecasts intact. The argument,
related links and author history prefer the theme where the question comes first. When there
is no dedicated theme, the argument still links to the broader analysis. The author history
shows one reading per statement, while each essay retains its own interpretation.
The topic filter uses the main question. Search lists direct matches ahead of related ones.
Forecast search includes the question, deadline, decision rules, resolver and cited records.
Readers can use a trial identifier even when it appears only in a link.

Each theme names the sources for its sections, comparisons, assumptions, author assessments,
forecasts and milestones. References use
the public observation or statement ID. Append `-revision-1`, `-revision-2` and so on for
author updates, or `-withdrawal` for a publisher's notice. A claim of an author update
requires that author's own revision. List prerequisites before the steps that use them.
An early call requires later evidence. Readers can inspect the reasoning behind the label.

For an optional trial roster, keep the pinned registry response and filing covers under
`artifacts/<sha256>` next to the analysis input. [The roster check](../../packages/convex-mirror/src/research-roster.ts)
verifies the referenced captures, distinct IDs, dates, status, actual start, lead sponsor,
intervention and results postings. Editors check which indications and issuers belong,
including the limits of name matching. Live links can change after review.

1. Run `bun run research prepare "$review_dir/selection.json" "$review_dir/release.json" "$review_dir/analysis.json"`.
   Omit the last argument for a questions-only release on a board without pinned forecasts.
   This verifies the journal before and after the read, then writes a new file containing a hash
   and canonical JSON. Inspect the complete payload, including every linked study, attribution,
   limitation and original URL. Check the public wording against original sources. The automatic
   quotation check can catch a copied span but cannot assess a paraphrase.
2. To release the verified public selection, use the deployment's authenticated Convex CLI to read
   `researchBoard:current` with no arguments. Pass only `json`, `hash` and `expected` to the internal
   mutation `researchBoard:publish` on that same deployment. Set `expected` to the reviewed
   previous hash, or null for the first release. A conflicting change requires another review.
   Never import the private ZIP, journal, plan or HTML into production.
3. Confirm the public query matches the reviewed JSON and digest, then check the Explorer's
   question, author, date and leaderboard links. Repeating the same publish should report no
   change. To withdraw the board, call the internal `researchBoard:unpublish` with the current
   `expected` hash. To restore the board, republish a reviewed file consistent with the pinned
   terms and decisions. Withdrawing the document leaves the forecast ledger intact.

The [public query](../../packages/convex-mirror/convex/researchBoard.js) reads a single bounded
document and accepts no filters or journal selectors. The [release schema](../../src/lib/reasoning/research-release.ts)
checks the allowed fields, source URL shape and dates. The [builder](../../packages/convex-mirror/src/research-release.ts)
replays each change date with the same rules as the private reader. The payload is capped at
750,000 UTF-8 bytes. Clinical editions, catalogue sync and the fictional demo are separate.

## OnCo forecasts

The first publication of an editorial forecast must fall on its issue date in UTC.
The internal mutation records its theme, exact wording, evidence references, rationale,
event probability, resolver, deadline and rules for yes, no and unresolved. Preserve those
fields in later editions. The board cannot drop an issued forecast during a replacement.
Publication is conditional on the current release hash. The forecast pins and the public
document change in the same transaction.

After the window closes, an editor can append one decision with a reason, review date and
subsequent primary source. Check the source against the stated rules. A missing report can
mean no or unresolved, depending on those rules. The decision becomes fixed at publication.
The Brier score is the mean squared difference between the published probability as a fraction
and the observed outcome (one for yes, zero for no). Unresolved and open calls are omitted.
There is no scheduled source collection, evaluation, reforecasting or publication.

## Author scoring

A score requires an original, asserted prediction admitted before its explicit deadline. Phase 0
accepts a narrow numeric contract with a quoted comparison, threshold and unit, an ISO day in the
original wording, and a specified external resolver. An independent editor must subsequently
adjudicate it against that resolver's dated observation. Editors check the speaker, source
independence and interpretation. Hostnames and hash checks alone cannot establish independence.

The score is met divided by met plus missed. Ties share rank. Pending, overdue and unresolved
forecasts have no weight. Factual snapshots, hypotheticals, unbounded claims, second-hand
accounts and subsequent revisions earn no score. A withdrawn source removes all its readings
from current assessments and reopens dependent scores. Earlier editions stay reproducible.

## Boundaries and checks

[Internal Convex functions](../../packages/convex-mirror/convex/research.js) authorize access through
the deployment's local operator credentials. Public Explorer, HTTP dispatch, clinical editions,
Ask and decision models have no path to the journals. The clinical kind registries and edition lock
stay unchanged. These are manual editorial judgments, never treatment recommendations.

Each book admits up to 512 rows and 750,000 bytes of canonical node JSON. Individual captures
are limited to 512 KiB. Keep batches small enough for Convex transaction limits. Capture upload
precedes the atomic journal append, so an interrupted import can leave an unreferenced capture.
Retry the batch. Verification rechecks each referenced capture, span, revision and sequence.

Run `npx vitest run src/lib/reasoning/research.test.ts --maxWorkers=1 --no-file-parallelism` for
synthetic mutation and replay tests. Run
`node --test packages/convex-mirror/test/research.test.mjs` for storage and access tests.
Follow [testing guidance](../TESTING.md) for broad checks.
For clinical noninterference compare `scripts/reasoning/ingestion-identity.ts` on the base and
candidate and compare generated reasoning, lineage and Ask artifacts, excluding build timestamps.
Keep private inputs, exports and generated boards out of both repository and remote test runner.
