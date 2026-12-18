# Bets and hypotheses

The [Explorer research board](https://onco.jlast.io/research) tracks editorial bets and attributed
hypotheses. It shows named authors, paraphrases, original links, claims, evidence and limitations.
Filter by author, topic or kind. Select a date to reconstruct what the sources showed then.
Later retractions stay visible as warnings. The [leaderboard](https://onco.jlast.io/research?view=authors)
shows how many statements each author made and ranks only independently resolved forecasts.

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
commercial questions. A safety stop applies to its own product. A search with no hits supplies
context and leaves the claim open.

## Publish a reviewed selection

Keep the selection file alongside the private export, outside Git. Its JSON object maps approved
root IDs to a short `question`, a `topic` and optional `scope` and `related` root IDs. Keys determine
the public order. Select each author separately when several statements share one question.
For each author's correction or withdrawal, put an approved paraphrase under that author's
`revisions` map keyed by update ID. Preparation refuses to omit a correction or copy a review note.

1. Run `bun run research prepare "$review_dir/selection.json" "$review_dir/release.json"`.
   This verifies the journal before and after the read, then writes a new file containing a hash
   and canonical JSON. Inspect the complete payload, including every linked study, attribution,
   limitation and original URL. Check the public wording against original sources. The automatic
   quotation check can catch a copied span but cannot assess a paraphrase.
2. With approval to publish, use the deployment's authenticated Convex CLI to read
   `researchBoard:current` with no arguments. Pass only `json`, `hash` and `expected` to the internal
   mutation `researchBoard:publish` on that same deployment. Set `expected` to the reviewed
   previous hash, or null for the first release. A conflicting change requires another review.
   Never import the private ZIP, journal, plan or HTML into production.
3. Confirm the public query matches the reviewed JSON and digest, then check the Explorer's
   question, author, date and leaderboard links. Repeating the same publish should report no
   change. To withdraw the board, call the internal `researchBoard:unpublish` with the current
   `expected` hash. To restore a previous release, republish the retained, reviewed file.

The [public query](../../packages/convex-mirror/convex/researchBoard.js) reads a single bounded
document and accepts no filters or journal selectors. The [release schema](../../src/lib/reasoning/research-release.ts)
checks the allowed fields, source URL shape and dates. The [builder](../../packages/convex-mirror/src/research-release.ts)
replays each change date with the same rules as the private reader. The payload is capped at
750,000 UTF-8 bytes. Clinical editions, catalogue sync and the fictional demo are separate.

## What a score means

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
