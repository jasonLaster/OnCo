# Deployment

The fork deploys continuously from `fork/main` (`jasonLaster/OnCo`, branch `main`). Landing a commit there
is the release. There is no release script to run. `scripts/ship.sh` was retired on 21 December 2026: it
pushed to upstream `origin/main` and deployed `onco.cc`, which this fork no longer publishes.

| What | Where it runs | Trigger | How to verify |
| --- | --- | --- | --- |
| Explorer app (`packages/convex-explorer`) | Vercel project `onco-explorer`, served at `onco.jlast.io` | Vercel Git integration on every push to `main` that changes the package, promoted once the Convex deploy for that commit passes | `https://onco.jlast.io/build-id.txt` is the pushed commit or an ancestor with no Explorer change since |
| Convex functions (`packages/convex-mirror/convex`) | Hosted deployment `expert-gazelle-103` | [Deploy Convex](../../.github/workflows/deploy-convex.yml) on every push to `main` | The workflow run for the commit succeeded |
| Explorer content (claims, papers, edges) | Hosted deployment `expert-gazelle-103` | By hand, after a wave's audit lands | `explorer:overview` reports the synced commit and edition |
| Static Next site (`onco.cc`) | Upstream only | Removed from this fork on 24 December 2026 (`src/app/`, `src/components/`, CI `build` job deleted) | None |

## Explorer app

Vercel builds the Explorer from `packages/convex-explorer` (the project's root directory) with the settings
in its [vercel.json](../../packages/convex-explorer/vercel.json). The build runs `npm ci` and `npm run build`,
which type-checks, builds the client into `dist/` and the server render into `dist-ssr/ssr.mjs`.
[api/ssr.mjs](../../packages/convex-explorer/api/ssr.mjs) is a committed stub that re-exports that render.
Vercel builds functions only from files in `api/` before the build runs, so a build-generated copy is never
served. The project environment sets `VITE_CONVEX_URL` to the hosted deployment for production and previews.

[vercel-ignore.sh](../../packages/convex-explorer/vercel-ignore.sh) skips a build when nothing under the
package changed. On `main` it compares against the build live on `onco.jlast.io`, so a deployment held by the
Convex check (below) is rebuilt by the next push rather than skipped; on other branches, against the branch's
last deployment. Content reaches the page from Convex at request time, so
commits elsewhere need no build. Every other branch push that changes the package gets a preview deployment.
Its URL appears on the commit and the pull request.

Check a release by ancestry, not equality: a skipped build leaves an older commit in `/build-id.txt`.

```sh
live=$(curl -fsS -A 'OnCo-Internal-Check/1.0 (deploy-check)' https://onco.jlast.io/build-id.txt)
git merge-base --is-ancestor "$live" fork/main && git diff --quiet "$live" fork/main -- packages/convex-explorer
```

To roll back, promote an earlier production deployment in Vercel (`vercel promote <url> --scope jlasters-projects`).
Do not upload from a local checkout. The project's root directory is `packages/convex-explorer`, so a CLI
upload must start at the repository root, and the next push replaces it anyway.

## Convex functions

[Deploy Convex](../../.github/workflows/deploy-convex.yml) runs `convex deploy` with the `CONVEX_DEPLOY_KEY`
repository secret, a production deploy key named `github-actions-cd`. It runs for every commit on `main`, not
only Convex changes: a no-op deploy takes seconds, and it repairs an earlier deploy that failed. A run whose
commit is no longer the tip of `main` passes without deploying. `main` only fast-forwards, so the newer run
deploys a superset, and an overtaken run never rolls the functions back. There is no concurrency group,
because GitHub cancels queued runs in a group and a cancelled run would strand a held Explorer deployment.
Run it by hand with `gh workflow run "Deploy Convex" --repo jasonLaster/OnCo`.

The job's name, `Deploy Convex functions`, is a Vercel Deployment Check on `onco-explorer`. Vercel builds each
production deployment straight away but holds it off `onco.jlast.io` until that job passes on the same commit
(timeout 20 minutes). So an Explorer page never goes live before the Convex functions it calls. A commit whose
Convex deploy fails is never promoted, and the next push retries both. Renaming the job means updating the
check too: `GET /v2/projects/onco-explorer/checks` lists it. [deploy-convex.test.ts](../../scripts/deploy-convex.test.ts)
keeps the trigger, job name, tip guard and installed root packages in step.

To ship past a stuck check, promote the held deployment by hand (`vercel promote <url> --scope jlasters-projects`).

To rotate the key, create a new one with
`npx convex deployment token create <name> --deployment expert-gazelle-103` into a private file, store it with
`gh secret set CONVEX_DEPLOY_KEY --repo jasonLaster/OnCo < file`, delete the file, then delete the old key.
Never print a key.

## Explorer content

Content is deliberately not continuous. An unaudited wave has put a wrong figure live before, so the Explorer
data sync (`npx tsx packages/convex-mirror/src/explorer-sync.ts sync --allow-remote`, on Node, never Bun) runs by hand after a wave's
audit lands on `main`. Read the hosted edition and commit from `explorer:overview` before and after the sync.

## Pull requests

A pull request needs no release script. Its Vercel preview builds automatically when it changes the
Explorer. Put labelled before/after screenshots in the description, as [AGENTS.md](../../AGENTS.md) asks.

## Internal check User-Agent and reader counts

Every automated check, deploy probe, smoke test, or manual agent `curl` against `onco.jlast.io` or
`expert-gazelle-103.convex.{site,cloud}` should send an unmistakable User-Agent header:

```text
OnCo-Internal-Check/1.0 (<check-name>)
```

Examples:
- `curl -fsS -A 'OnCo-Internal-Check/1.0 (deploy-check)' https://onco.jlast.io/build-id.txt`
- `OnCo-Internal-Check/1.0 (vercel-ignore)` in [vercel-ignore.sh](../../packages/convex-explorer/vercel-ignore.sh)
- `OnCo-Internal-Check/1.0 (search-health)` in [search-health.ts](../../scripts/search-health.ts)

This keeps internal verification traffic cleanly separated from external readers and bots in Vercel CDN
request logs. To estimate daily likely real readers without extra Convex reads, paid services, or PII, run:

```sh
npx tsx scripts/ops/count-readers.ts
```

It reads production CDN request logs via `vercel logs requests` (free-tier retention is 24 hours; no IP
addresses, cookies, or personal identifiers are collected or printed).
