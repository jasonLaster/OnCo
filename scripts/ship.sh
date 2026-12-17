#!/bin/zsh
# The ship chain: gates, commit, push, remote build on Vercel, then verify the alias serves the new pages.
#
#   scripts/ship.sh <n> "<commit subject>" <check-page> [<check-page> ...]
#   scripts/ship.sh 160 "What changed" "cancers/prostate/" id:egfr
#
# A check page is a path, or `id:<entity-id>` to have the record's real route resolved from the built API. It ran
# nineteen times on 25 September 2026 and lived in /tmp until then, which is why it is here now.
# The local `next build` was dropped: Vercel builds from source on deploy, a failed remote build never aliases, and the
# local build cost 25 minutes and 9 GB of disk per chain (it also triggered the 21 Sept memory crash). We verify after.
set -o pipefail
cd "$(dirname "$0")/.." || exit 1   # the repo root, wherever this checkout lives
N="$1"; S="$2"; shift 2; CHECKS=("$@")
# Four whole-page render tests carry their own wall-clock guard, which --testTimeout does not override. On this
# machine agents are usually building in other worktrees, so the guard measures contention rather than the code:
# chain 150 failed on all four at 149 seconds and every one passed on a re-run. The chain says how loaded it is.
export SLOW_TEST_MS=600000
# The full local run below is deliberate and nothing else may run beside a ship, so it passes the guard that
# sends broad runs to Modal (scripts/vitest-local-guard.ts).
export ONCO_LOCAL_OK=1
npx tsx scripts/changelog-sync.ts "$S" && npm run -s validate
rc=$?; if [ $rc -ne 0 ]; then echo "GATES-FAILED rc=$rc"; exit 1; fi
# Typecheck and lint do not depend on the tests or on each other, so they run beside them (9 December 2026: this
# took a minute or two off every ship). Their output is held and printed after, so the log does not interleave.
npm run -s typecheck > /tmp/onco-gate-$N-typecheck.log 2>&1 & tc=$!
npm run -s lint > /tmp/onco-gate-$N-lint.log 2>&1 & li=$!
npx vitest run --testTimeout=600000 --hookTimeout=600000; vt=$?
wait $tc; tcr=$?; wait $li; lir=$?
cat /tmp/onco-gate-$N-typecheck.log /tmp/onco-gate-$N-lint.log
if [ $tcr -ne 0 ] || [ $lir -ne 0 ] || [ $vt -ne 0 ]; then echo "GATES-FAILED typecheck=$tcr lint=$lir vitest=$vt"; exit 1; fi
# From chain 147: `vercel deploy --archive=tgz` reads public/ while it packs, and `build:api` begins by clearing
# public/api/v1. A gate run started in another shell during the deploy deleted a file mid-archive and the upload
# died with ENOENT on a path that existed a second earlier. The lock makes the two mutually exclusive: nothing
# else may rebuild the API or deploy while this chain is between its build and the end of its upload.
# macOS has no flock(1), so the lock is a directory: mkdir is atomic on APFS and fails if it already exists.
LOCK=/tmp/onco-api-build.lock
for i in $(seq 1 240); do mkdir "$LOCK" 2>/dev/null && break; sleep 5; done
if [ ! -d "$LOCK" ]; then echo "LOCK-FAILED: could not take /tmp/onco-api-build.lock"; exit 1; fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT INT TERM

# The owner's rule, 28 September 2026: data ships, product waits for him. A wave of fetched trials is freshness
# and goes live; moving a block, renaming a section or editing a component changes the product he is responsible
# for, and he has not seen it. scripts/change-class.ts draws the line and scripts/change-class.test.ts holds it.
#
# This refuses rather than silently doing something else, because a chain that quietly changes what it does is
# worse than one that stops. To send a product change for review instead: scripts/propose-product-change.sh.
# Nothing here can bind an agent holding the owner's credentials; what it does is make the safe path the default,
# make every product change visible before it ships, and leave a trail. Real enforcement is the Vercel setting
# that restricts production to a branch only he merges, which is his to turn on.
if [ -z "$ONCO_PRODUCT_APPROVED" ]; then
  npx tsx scripts/change-class.ts "origin/main..HEAD" > /tmp/onco-change-class.txt 2>&1
  if [ $? -eq 2 ]; then
    echo "PRODUCT-CHANGE-NOT-APPROVED: this ship contains changes to the product, not just the data."
    cat /tmp/onco-change-class.txt
    echo ""
    echo "Send it for the owner's review:  scripts/propose-product-change.sh \"<what changed and why>\""
    echo "Or, if he has approved it:       ONCO_PRODUCT_APPROVED=\"<where he said so>\" scripts/ship.sh ..."
    exit 1
  fi
fi

npm run -s queue:sync >/dev/null 2>&1 || true   # /admin/ shows what is open, so refresh it before every build
npm run -s build:api || { echo "BUILD-API-FAILED"; exit 1; }
# A check written as id:<entity-id> is resolved to the record's real route from the built API, because guessing a
# route is the one way this verification fails on a deploy that actually worked: /glossary/<id>/ looked obvious and
# the route is /terms/<id>/, so chain 141 reported a timeout on a site that was serving every page.
for i in {1..${#CHECKS[@]}}; do
  case "${CHECKS[$i]}" in
    id:*) eid="${CHECKS[$i]#id:}"
      route=$(grep -m1 "\"id\":\"$eid\"" public/api/v1/all.ndjson | sed -n 's/.*"route":"\([^"]*\)".*/\1/p')
      [ -n "$route" ] || { echo "CHECK-UNRESOLVED: no record with id $eid in public/api/v1/all.ndjson"; exit 1; }
      CHECKS[$i]="${route#/}" ;;
  esac
done
git add -A
git commit -q -m "$S" -m "Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>" || echo "nothing new to commit"
# The gates take ten minutes or more, and the weekly bots push during them. Three chains were lost to that in a
# week (197, 199 and 202, to EMA rows, trial counts and the Tuesday universe refresh), each costing a full re-run
# of gates that had already passed. So take whatever landed while we worked, by merge rather than rebase: these
# are merge commits of contributors' pull requests and rebasing them rewrites history GitHub has already seen.
# A genuine conflict still stops the ship, which is right: nobody should resolve one unattended.
git fetch -q origin main
if ! git merge --no-edit -m "Merge remote-tracking branch 'origin/main'" origin/main; then
  git merge --abort 2>/dev/null
  echo "PUSH-CONFLICT: origin/main moved and the merge conflicts; resolve by hand and ship again"; exit 1
fi
git push origin HEAD || { echo PUSH-FAILED; exit 1; }
echo UPLOADED
# The commit this deploy is built from, served at /build-id.txt, so the verify loop below can tell the new build from
# the old one. Chain 214 printed VERIFIED on a deploy that never happened: the CLI was refused ("Not authorized"),
# no build ran, and the check pages answered 200 because the previous deploy was still serving them.
SHA=$(git rev-parse HEAD)
echo "$SHA" > public/build-id.txt
# The CLI's login lasts eight hours. Ships 295, 298 and 299 were each the first Vercel command after it lapsed,
# each was refused with "Not authorized" before any upload, and each time the saved login was rewritten in that
# same minute and the retry went through. A small signed-in call first renews the login, so the deploy starts
# with a fresh one. The retry below stays, because ship 296 was refused 26 minutes after a renewal and this
# does not explain that one.
vercel whoami > /dev/null 2>&1
vercel deploy --prod --yes --archive=tgz > /tmp/vercel-tick$N.log 2>&1
# Chains 214 and 216 were refused outright ("deploy_failed", "Not authorized") with no deployment created, and a
# manual retry a few minutes later deployed cleanly both times. A refusal that created a deployment is different:
# the remote build may still be running, so only retry when the log names no deployment URL at all.
if grep -q '"deploy_failed"' /tmp/vercel-tick$N.log && ! grep -q 'vercel\.app' /tmp/vercel-tick$N.log; then
  # The retry below writes to the same log, which is how ships 295, 296 and 298 were each refused and none of
  # the three kept the reason. Keep the refused log and print what it said, so the cause can be read afterwards.
  cp /tmp/vercel-tick$N.log /tmp/vercel-tick$N.refused.log
  grep -i 'deploy_failed\|error\|not authorized\|limit\|code' /tmp/vercel-tick$N.refused.log | head -5
  echo "DEPLOY-REFUSED: retrying once in 30 seconds; the refused log is /tmp/vercel-tick$N.refused.log"; sleep 30
  vercel deploy --prod --yes --archive=tgz > /tmp/vercel-tick$N.log 2>&1
fi
rmdir "$LOCK" 2>/dev/null; trap - EXIT INT TERM
grep -i "aliased\|error" /tmp/vercel-tick$N.log | head -3
# Verify: the alias must serve every check page with 200 within 30 minutes (the CLI can drop while the remote build continues).
# It asks every 10 seconds (180 tries), not every 30, so a live build is reported up to 20 seconds sooner.
# A check page given as "/" or "/status/" would be curled as "https://onco.cc//status/", which answers 308 and
# never 200, so the loop span the full thirty minutes and reported a timeout for a deploy that was already live
# (chain 204). The leading slash is stripped rather than being something to remember.
for i in $(seq 1 180); do ok=1; [ "$(curl -s "https://onco.cc/build-id.txt")" = "$SHA" ] || ok=0; [ $ok = 1 ] && for p in "${CHECKS[@]}"; do c=$(curl -s -o /dev/null -w "%{http_code}" "https://onco.cc/${p#/}"); [ "$c" = "200" ] || { ok=0; break; }; done; [ $ok = 1 ] && { echo "VERIFIED build ${SHA:0:9} and ${#CHECKS[@]} pages"; echo CHAIN-DONE; exit 0; }; sleep 10; done
echo "VERIFY-TIMEOUT: onco.cc is not serving build ${SHA:0:9} with every check page after 30 minutes; read /tmp/vercel-tick$N.log"; exit 1
