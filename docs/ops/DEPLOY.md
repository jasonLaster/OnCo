# Deployment

The fork deploys continuously from `fork/main` (`jasonLaster/OnCo`, branch `main`). Landing a commit there
is the release. There is no release script to run. `scripts/ship.sh` was retired on 21 December 2026: it
pushed to upstream `origin/main` and deployed `onco.cc`, which this fork no longer publishes.

| What | Where it runs | Trigger | How to verify |
| --- | --- | --- | --- |
| Explorer app (`packages/convex-explorer`) | Vercel project `onco-explorer`, served at `onco.jlast.io` | Vercel Git integration on every push to `main` that changes the package | `https://onco.jlast.io/build-id.txt` is the pushed commit or an ancestor with no Explorer change since |
| Convex functions (`packages/convex-mirror/convex`) | Hosted deployment `expert-gazelle-103` | [Deploy Convex](../../.github/workflows/deploy-convex.yml) on every push to `main` that changes a bundled file | The workflow run for the commit succeeded |
| Explorer content (claims, papers, edges) | Hosted deployment `expert-gazelle-103` | By hand, after a wave's audit lands | `explorer:overview` reports the synced commit and edition |
| Static Next site (`onco.cc`) | Upstream only | Not deployed from the fork | None |

## Explorer app

Vercel builds the Explorer from `packages/convex-explorer` (the project's root directory) with the settings
in its [vercel.json](../../packages/convex-explorer/vercel.json). The build runs `npm ci` and `npm run build`,
which type-checks, builds the client into `dist/` and the server render into `dist-ssr/ssr.mjs`.
[api/ssr.mjs](../../packages/convex-explorer/api/ssr.mjs) is a committed stub that re-exports that render.
Vercel builds functions only from files in `api/` before the build runs, so a build-generated copy is never
served. The project environment sets `VITE_CONVEX_URL` to the hosted deployment for production and previews.

[vercel-ignore.sh](../../packages/convex-explorer/vercel-ignore.sh) skips a build when nothing under the
package changed since the branch's last deployment. Content reaches the page from Convex at request time, so
commits elsewhere need no build. Every other branch push that changes the package gets a preview deployment.
Its URL appears on the commit and the pull request.

Check a release by ancestry, not equality: a skipped build leaves an older commit in `/build-id.txt`.

```sh
live=$(curl -fsS https://onco.jlast.io/build-id.txt)
git merge-base --is-ancestor "$live" fork/main && git diff --quiet "$live" fork/main -- packages/convex-explorer
```

To roll back, promote an earlier production deployment in Vercel (`vercel promote <url> --scope jlasters-projects`).
Do not upload from a local checkout. The project's root directory is `packages/convex-explorer`, so a CLI
upload must start at the repository root, and the next push replaces it anyway.

## Convex functions

[Deploy Convex](../../.github/workflows/deploy-convex.yml) runs `convex deploy` with the `CONVEX_DEPLOY_KEY`
repository secret, a production deploy key named `github-actions-cd`. Its path filter lists every file the
function bundle reads, including the `src/lib` schema modules that hosted `validate.js` and `kinds.js` bundle.
[deploy-convex.test.ts](../../scripts/deploy-convex.test.ts) bundles the functions and fails when an input
falls outside that list. Run the workflow by hand with `gh workflow run "Deploy Convex" --repo jasonLaster/OnCo`.

Deploys run one at a time and are never cancelled midway. `main` is the source: a function deployed from an
unlanded branch is replaced by the next deploy from `main`.

The Explorer build and the Convex deploy start together. When one commit adds a Convex function and the page
that calls it, the page can be live a minute or two before the function. Land the Convex change first when
that window matters.

To rotate the key, create a new one with
`npx convex deployment token create <name> --deployment expert-gazelle-103` into a private file, store it with
`gh secret set CONVEX_DEPLOY_KEY --repo jasonLaster/OnCo < file`, delete the file, then delete the old key.
Never print a key.

## Explorer content

Content is deliberately not continuous. An unaudited wave has put a wrong figure live before, so the Explorer
data sync (`packages/convex-mirror/src/explorer-sync.ts sync --allow-remote`) runs by hand after a wave's
audit lands on `main`. Read the hosted edition and commit from `explorer:overview` before and after the sync.

## Pull requests

A pull request needs no release script. Its Vercel preview builds automatically when it changes the
Explorer. Put labelled before/after screenshots in the description, as [AGENTS.md](../../AGENTS.md) asks.
