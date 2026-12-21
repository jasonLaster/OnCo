#!/bin/sh
# Vercel's "ignored build step" for the Explorer (vercel.json ignoreCommand). Vercel runs it from this
# directory in a shallow clone. Exit 0 skips the build; any other exit builds.
#
# Build when anything under packages/convex-explorer changed since the last deployment of this branch. Content
# lives in Convex and reaches the page at request time, so commits elsewhere in the repository need no build.
# When the comparison cannot be made (first deployment, commit outside the shallow clone), build.
base=${VERCEL_GIT_PREVIOUS_SHA:-}
if [ -z "$base" ]; then
  # Production has no earlier Git deployment to compare against: build. A new branch compares its last commit.
  [ "${VERCEL_GIT_COMMIT_REF:-}" = main ] && exit 1
  base=HEAD^
fi
git cat-file -e "$base^{commit}" 2>/dev/null || exit 1
if git diff --quiet "$base" HEAD -- .; then
  echo "No Explorer change since $base: skipping the build"
  exit 0
fi
exit 1
