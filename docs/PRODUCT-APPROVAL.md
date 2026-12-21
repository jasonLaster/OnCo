# Release scope

For work requested on a release target, continue through its checks, publication and live
verification without a second approval. A request for a review, preview, local change or a
worker handoff ends at that boundary. Do not widen a data job, publish a different project,
or change repository protections to finish a task.

## The line

[Classification](../scripts/change-class.ts) records what changed. It also enforces the scope of
[gap filling](../.github/workflows/fill-gaps.yml) and [weekly rechecks](../.github/workflows/weekly-recheck.yml).

| Class | Examples | Requested release | Data-only job |
| --- | --- | --- | --- |
| Product | Routes, components, rankings, translated labels, decision routing, compiled aids, build configuration | Run the release checks | Reject |
| Data | Cited records, fetcher output, generated public files | Run the release checks | Allow only within the job's path list |
| Neither | Tests, docs, tooling | Include in the checks | Follow the job's path list |

A mixed change follows the same checks. The classifier normally exits 2 when it finds product
changes; `--report` records them without failing. Classification errors stop the run in either mode.

## Continuous deployment

The fork releases by landing on `fork/main`. Vercel deploys the Explorer (`onco.jlast.io`) and the
[Deploy Convex](../.github/workflows/deploy-convex.yml) workflow deploys the hosted Convex functions.
[Deployment](ops/DEPLOY.md) describes both, how to verify a release and how to roll one back.
Explorer content still syncs by hand after each wave's audit lands.

1. Run the targeted checks for the change, inspect the rendered result, and land it on `main` by
   [fast-forward](ops/AGENT-WORKFLOWS.md#merging). Keep branch protections and secret scanning enabled.
2. Verify the live build: `/build-id.txt` names the landed commit, or an ancestor with no Explorer change
   since. For a Convex change, check the workflow run for that commit. Then check the changed behaviour and
   real query results on the live site. A push alone, or an old page returning 200, is not a release.
3. Only the [reviewed public selection](convex/RESEARCH.md#publish-a-reviewed-selection) of research
   belongs in production. A release never switches the static site's edition, retires records or changes
   the [cutover plan](convex/CUTOVER.md) by itself.

The static Next site (`onco.cc`) is upstream's and is not deployed from the fork. `scripts/ship.sh`,
which pushed to `origin/main` and deployed it, was retired on 21 December 2026.

## Optional review

For an explicitly requested review, open a pull request against `main`. Vercel posts a preview when it
changes the Explorer. Include matched before/after screenshots in the PR description and keep the files
outside Git. A preview-only request does not authorise opening a PR.
