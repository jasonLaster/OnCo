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

A mixed release follows the same checks. The classifier normally exits 2 when it finds product
changes. The release and optional review scripts use `--report` to record them. Classification
errors stop the run in either mode.

## Static site

[The ship script](../scripts/ship.sh) targets `origin/main` and the existing Vercel project for
`onco.cc`. The contributor fork and the standalone Explorer have different destinations.
A successful push to `fork/main` does not publish the static site.

1. Use an isolated release worktree tracking `origin/main` with the existing project link or
   configured Vercel project and organisation IDs. Never relink. Check the branch, remote,
   committed range and staged diff. Keep unrelated work and review artefacts outside the checkout.
2. Commit or stage only the requested work. Pass a public commit subject, a run number and at
   least one affected path. An `id:` check looks up the route in the generated entity JSON.

   ```sh
   scripts/ship.sh 160 "Clarify how proposals are reviewed" /admin/ /admin/ops/
   ```

3. The script takes an exclusive lock, checks the base, refreshes generated files and records
   the candidate Git tree. Validation, type checking, lint and the full release suite must pass.
   Do not start a second build or run other gates during the release.
4. The script checks the resulting commit against the tested tree, reports the change classes,
   pushes by fast-forward and confirms the remote tip before each deployment attempt. A failed
   hook, changed tree or rejected push stops deployment. If the base moves, [integrate it](ops/AGENT-WORKFLOWS.md#merging)
   and rerun the checks. Keep branch protections and secret scanning enabled.
5. Verify the full SHA at `/build-id.txt` and HTTP 200 on every check page. Inspect the changed
   behaviour on the live site. Report the actual commit and URLs. A push or an old page returning
   200 is insufficient. If deployment is interrupted, inspect the run logs and live build ID
   before retrying. The script retries a refused upload once if no deployment URL was issued.

## Optional review

For an explicitly requested public PR with a preview, commit the change and run
`scripts/propose-product-change.sh "what changed and why"`. The script creates a `product/`
branch, a preview and a pull request. Include matched before/after screenshots in the PR
description. Keep the files outside Git. A preview-only request does not authorise opening a PR.

The public [proposals page](../src/app/admin/page.tsx) lists open `product/` pull requests from
GitHub with a labelled snapshot fallback. It cannot approve, merge or deploy anything. GitHub and
Vercel permissions still apply.

## Standalone Convex Explorer

For requested changes to `onco.jlast.io`, run the [package checks](../packages/convex-explorer/README.md#verify),
test the staged build, deploy it and check both the public build ID and actual query results.
Keep the private journal local. Only the [reviewed public selection](convex/RESEARCH.md#publish-a-reviewed-selection)
belongs in production. An Explorer release never switches the static site's edition, retires
records or changes the [cutover plan](convex/CUTOVER.md) by itself.
