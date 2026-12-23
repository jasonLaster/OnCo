<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Working in OnCo

OnCo is a public oncology reference for patients and carers. Every claim needs a source.
Convex (`expert-gazelle-103`) is the live content source of truth, materialized locally to
`.convex-edition/` via `bun run convex:materialize` (or `npm run convex:materialize`) and pinned
by `convex-edition.lock.json` and `convex-site.lock.json`. See [cutover](docs/convex/CUTOVER.md)
and [architecture](docs/ARCHITECTURE.md).

## Finish the task

- For requested changes, work through implementation, checks, integration, publication and live
  verification on the intended target. Product and data changes follow the same release checks.
  Continue without asking for approval at each step. Honour narrower requests such as read-only,
  local only, a worker handoff, PR only or preview only.
- Fix failures within scope and rerun the affected checks. If blocked, finish independent work and
  report the precise blocker, last verified state and outstanding work. Never bypass permissions.
- Work in your own Git worktree. Leave other checkouts untouched. Use `cp -cR` on macOS APFS for
  `node_modules` if needed. A full copy fills the disk and Turbopack rejects external symlinks.
  See [merge procedures](docs/ops/AGENT-WORKFLOWS.md#merging) before resolving conflicts.
- Remove your own worktrees. Once its commits are pushed, remove any checkout you made with
  `git worktree add` (`git worktree remove`, without `--force`). Keep it if it holds uncommitted
  work or data you still need, and say where it is. T3 removes the worktrees it made: settle a
  finished thread, as archiving it alone does not.
- Verify the branch, commit and remote tip before reporting them. When integrating on the fork,
  use `fork/main`. An upstream merge and a live deployment are separate results.

## Never

- Invent a fact, figure, citation or date. Check claims against raw sources. Name unavailable
  evidence on the page. Resolve DOIs and PubMed IDs with Crossref or Europe PMC, verify the
  paper and read its abstract before using a figure. Preserve quotations exactly.
- Put secrets in Git, commit messages or chat. Commit subjects are public. Keep the Gitleaks
  checks. Exclude patient data, private project material and the private journal from releases
  and this repository.
- Lower a floor or raise a budget to pass a test. Fix the cause. If a measurement is wrong,
  explain the correction in the code.
- Run `vercel link` or edit `.vercel/`. Use the existing project. During a static ship, leave
  the main checkout alone and run no competing gates, build or upload.

## Check the result

- Before editing records, [check for duplicates](docs/DUPLICATE-RECORDS.md) and supplement the
  existing record. Follow [record guidance](docs/ops/AGENT-WORKFLOWS.md#records),
  [house style](docs/HOUSE-STYLE.md) and [tone](docs/TONE.md).
- Run up to six named test files locally. Use `onco-modal-runner` for directories, corpus checks,
  `validate`, `typecheck` and long `tsx` jobs. Leave whole-suite runs to CI. Follow [testing](docs/TESTING.md) and [eval receipts](docs/evals/ARCHIVE.md).
- Inspect the rendered result, including the smallest affected page. For a product PR, put
  labelled before/after screenshots side by side at identical viewport and scroll position in
  the description. Keep review images and recordings outside the checkout.

## Publish

- **Continuous deployment** from `fork/main`. Landing there is the release: Vercel deploys the
  Explorer (`onco.jlast.io`) and a workflow deploys the Convex functions. See
  [deployment](docs/ops/DEPLOY.md) and the [release guide](docs/PRODUCT-APPROVAL.md). Explorer
  content syncs by hand after a wave's audit lands. Publish only the
  [reviewed public selection](docs/convex/RESEARCH.md#publish-a-reviewed-selection).
- The static export (`onco.cc`) is upstream's. Never push to `origin` or deploy it from the fork.
- Check the deployment, exact live commit, HTTP 200 and the changed behaviour before claiming
  success. Report what shipped, where, and how you verified it.

See the [documentation index](docs/README.md) for task-specific guides.
