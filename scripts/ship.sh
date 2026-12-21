#!/usr/bin/env bash
# Publish the static export from an isolated release worktree tracking origin/main.
#   scripts/ship.sh 160 "What changed" "/cancers/prostate/" id:egfr
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "$*" >&2; exit 1; }
if [[ $# -lt 3 || ! $1 =~ ^[0-9]+$ || -z $2 ]]; then
  fail 'usage: scripts/ship.sh <number> "<commit subject>" <check-page> [<check-page> ...]'
fi
N=$1; S=$2; shift 2
CHECKS=("$@")
for page in "${CHECKS[@]}"; do
  [[ -n $page ]] || fail "CHECK-UNRESOLVED: empty page"
done

# Do not turn a fork push into a release or let the CLI create a project on a fresh checkout.
[[ $(git rev-parse --abbrev-ref --symbolic-full-name '@{upstream}') == origin/main ]] ||
  fail "WRONG-TARGET: use the static release worktree tracking origin/main"
[[ -f .vercel/project.json || ( -n ${VERCEL_ORG_ID:-} && -n ${VERCEL_PROJECT_ID:-} ) ]] ||
  fail "WRONG-TARGET: no existing Vercel project configured for this checkout"

# mkdir is atomic. Only the process that acquired the lock may release it. Keep concurrent
# gates away from the full test run and build:api away from the archive upload.
LOCK=${TMPDIR:-/tmp}/onco-api-build.lock
for ((i=0; i<240; i++)); do
  if mkdir "$LOCK" 2>/dev/null; then break; fi
  sleep 5
done
(( i < 240 )) || fail "LOCK-FAILED: another ship holds $LOCK"
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
logs=$(mktemp -d "${TMPDIR:-/tmp}/onco-ship-$N.XXXXXX")
echo "RELEASE-LOGS $logs"

# Only the staged change, committed work and generated outputs belong in this release.
git diff --quiet || fail "UNSTAGED: stage the intended files first"
untracked=$(git ls-files --others --exclude-standard)
[[ -z $untracked ]] || fail "UNTRACKED: isolate the release from unrelated files"
git fetch -q origin main
base=$(git rev-parse FETCH_HEAD)
git merge-base --is-ancestor "$base" HEAD ||
  fail "BASE-CHANGED: integrate origin/main and rerun the checks"

npm run -s convex:materialize || fail "MATERIALIZE-FAILED"
npx tsx scripts/changelog-sync.ts "$S"
npm run -s queue:sync || echo "Queue refresh unavailable, retaining the existing public snapshot"
npm run -s build:api || fail "BUILD-API-FAILED"
for i in "${!CHECKS[@]}"; do
  case "${CHECKS[$i]}" in
    id:*)
      eid=${CHECKS[$i]#id:}
      [[ $eid =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || fail "CHECK-UNRESOLVED: invalid entity id"
      route=$(node -e '
        const { entity, route } = require("./public/api/v1/entities/" + process.argv[1] + ".json");
        if (entity.id !== process.argv[1] || !route?.startsWith("/")) process.exit(1);
        console.log(route);
      ' "$eid") || fail "CHECK-UNRESOLVED: no route for $eid"
      CHECKS[i]=$route ;;
  esac
done
git add -A -- CHANGELOG.md public src/lib/github-stars.json
candidate=$(git write-tree)

# Gate the actual release tree. The exclusive release run uses the same render allowances as CI.
export SLOW_TEST_MS=600000
npm run -s validate || fail "GATES-FAILED: validate"
npm run -s typecheck > "$logs/typecheck.log" 2>&1 & tc=$!
npm run -s lint > "$logs/lint.log" 2>&1 & li=$!
vt=0; tcr=0; lir=0
ONCO_LOCAL_OK=1 npx vitest run --maxWorkers=2 --testTimeout=600000 --hookTimeout=600000 || vt=$?
wait "$tc" || tcr=$?
wait "$li" || lir=$?
cat "$logs/typecheck.log" "$logs/lint.log"
if (( tcr || lir || vt )); then
  fail "GATES-FAILED typecheck=$tcr lint=$lir vitest=$vt"
fi

git diff --quiet && [[ $(git write-tree) == "$candidate" ]] ||
  fail "TREE-CHANGED: recheck the release before committing"
if [[ $(git rev-parse 'HEAD^{tree}') != "$candidate" ]]; then
  git commit -q -m "$S" || fail "COMMIT-FAILED"
fi
SHA=$(git rev-parse HEAD)
assert_candidate() {
  local changes
  changes=$(git status --porcelain --untracked-files=normal) || fail "TREE-CHECK-FAILED"
  [[ -z $changes && $(git rev-parse HEAD) == "$SHA" && $(git rev-parse 'HEAD^{tree}') == "$candidate" ]] ||
    fail "TREE-CHANGED: recheck the release before publishing"
}
assert_candidate

# Product, data and mixed releases all run the same gates. Keep the report for the exact
# range being pushed. The CLI's default mode still rejects product changes in data-only jobs.
npx tsx scripts/change-class.ts "$base..$SHA" --report || fail "CLASSIFICATION-FAILED"
# A normal fast-forward push rejects a competing update. Never merge new code after testing.
git push origin "$SHA:refs/heads/main" || fail "PUSH-FAILED: check origin/main and rerun with any new changes"
echo "UPLOADED $SHA"

# Refresh the CLI login. Only retry a refusal that created no deployment. If the CLI
# disconnects after a deployment starts, the alias can still prove the build went live.
log=$logs/vercel.log
vercel whoami >/dev/null 2>&1 || true
deploy() {
  local remote
  remote=$(git ls-remote --exit-code origin refs/heads/main) || fail "REMOTE-UNAVAILABLE"
  [[ ${remote%%[[:space:]]*} == "$SHA" ]] || fail "BASE-CHANGED: origin/main moved before deployment"
  assert_candidate
  echo "$SHA" > public/build-id.txt || fail "BUILD-ID-FAILED"
  vercel deploy --prod --yes --archive=tgz > "$log" 2>&1
}
if ! deploy; then
  if grep -q '"deploy_failed"' "$log" && ! grep -q 'vercel\.app' "$log"; then
    mv "$log" "$logs/refused.log"
    echo "DEPLOY-REFUSED: retrying once in 30 seconds. See $logs/refused.log"
    sleep 30
    deploy || grep -q 'vercel\.app' "$log" || fail "DEPLOY-FAILED: see $log"
  else
    grep -q 'vercel\.app' "$log" || fail "DEPLOY-FAILED: see $log"
  fi
fi
grep -iE 'aliased|error' "$log" | head -3 || true

# A 200 from the previous deployment is insufficient. Check the commit and every requested
# route on the public alias, including the root path when supplied as "/".
verify() {
  local sha page code
  sha=$(curl -fsS --max-time 15 https://onco.cc/build-id.txt) || return 1
  [[ $sha == "$SHA" ]] || return 1
  for page in "${CHECKS[@]}"; do
    code=$(curl -sS --max-time 15 -o /dev/null -w "%{http_code}" "https://onco.cc/${page#/}") || return 1
    [[ $code == 200 ]] || return 1
  done
}
for ((i=0; i<180; i++)); do
  if verify; then
    echo "VERIFIED build $SHA and ${#CHECKS[@]} pages"
    echo CHAIN-DONE
    exit 0
  fi
  sleep 10
done
fail "VERIFY-TIMEOUT: onco.cc did not serve build $SHA and every check page. See $log"
