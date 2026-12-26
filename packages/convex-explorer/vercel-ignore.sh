#!/bin/sh
# Vercel's "ignored build step" for the Explorer (vercel.json ignoreCommand). Vercel runs it from this
# directory in a shallow clone. Exit 0 skips the build; any other exit builds.
#
# Build when anything under packages/convex-explorer changed since the base. Content lives in Convex and
# reaches the page at request time, so commits elsewhere in the repository need no build.
#
# On main the base is the build that is live on onco.jlast.io, not Vercel's last successful deployment: a
# production deployment can build and then be held by a Deployment Check (docs/ops/DEPLOY.md), and comparing
# against it would skip the next push and leave the held change off the site. Elsewhere the base is the
# branch's last deployment, or its previous commit for a new branch. When the comparison cannot be made, build.
if [ "${VERCEL_GIT_COMMIT_REF:-}" = main ]; then
  base=$(curl -fsS -A 'OnCo-Internal-Check/1.0 (vercel-ignore)' --max-time 10 "${ONCO_LIVE_BUILD_ID_URL:-https://onco.jlast.io/build-id.txt}" 2>/dev/null) || exit 1
else
  base=${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}
fi
[ -n "$base" ] || exit 1
git cat-file -e "$base^{commit}" 2>/dev/null || exit 1
if git diff --quiet "$base" HEAD -- .; then
  echo "No Explorer change since $base: skipping the build"
  exit 0
fi
exit 1
