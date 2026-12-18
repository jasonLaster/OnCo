#!/usr/bin/env bash
# Optional review path. This publishes a branch, preview and pull request only.
#   scripts/propose-product-change.sh "what changed and why"
set -euo pipefail
cd "$(dirname "$0")/.."
WHY=${1:-}
[[ -n $WHY ]] || { echo 'usage: scripts/propose-product-change.sh "what changed and why"' >&2; exit 1; }
changes=$(git status --porcelain)
[[ -z $changes ]] || { echo "Commit the proposed changes before creating a preview" >&2; exit 1; }
[[ -f .vercel/project.json || ( -n ${VERCEL_ORG_ID:-} && -n ${VERCEL_PROJECT_ID:-} ) ]] ||
  { echo "No existing Vercel project configured for this checkout" >&2; exit 1; }

REPORT=$(npx tsx scripts/change-class.ts "origin/main..HEAD" --report)
FILES=$(awk 'NR == 1 {print $2}' <<< "$REPORT")
BRANCH="product/$(date +%Y%m%d-%H%M%S)"
git checkout -b "$BRANCH"
git push -u origin "$BRANCH"

# Take the deployment URL from the CLI output, which may also include a JSON hint.
output=$(vercel deploy --yes --archive=tgz)
PREVIEW=$(grep -oE 'https://[a-z0-9-]+\.vercel\.app' <<< "$output" | sed -n '1p')
echo "preview $PREVIEW"
PR=$(gh pr create --title "Product change: ${WHY:0:70}" --body "$WHY

$REPORT

[Open the preview]($PREVIEW). This proposal does not deploy to production.")
echo "opened $PR"
npx tsx scripts/queue-product-change.ts "$BRANCH" "$WHY" "$PR" "$PREVIEW" "$FILES"
echo "QUEUED: proposal available for review at /admin/"
