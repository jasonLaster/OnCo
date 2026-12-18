#!/usr/bin/env bash
# Keep the network cache across runs. Relay only the selected public projection to Modal.
set -euo pipefail
scope=${1:?expected pilot or a shard number}
runner="$HOME/.claude/skills/onco-modal-runner/scripts/onco_modal.py"
mkdir -p .cache
input=scripts/registry-input.json.gz
trap 'rm -f "$input"' EXIT
python3 scripts/fetch-trial-registry.py "$scope"
log=".cache/registry-$scope.log"
# Avoid sending a full wave of committed JSONL in the same overlay as the API batch.
uv run --script "$runner" run --worktree "$PWD" --rebase-after 20 --label "registry join $scope" \
  --cmd 'join=npx tsx scripts/ingest-trial-registry.ts' --pull registry-output | tee "$log"
trace=$(sed -n 's/^trace: //p' "$log")
test -n "$trace"
out="$trace/pulled/join/registry-output"
cat "$trace/jobs/join.log"
mkdir -p src/data/trial-registry
if [[ "$scope" == pilot ]]; then
  cp "$out"/*.jsonl src/data/trial-registry/
else
  cp "$out/$(printf '%02d' "$scope").jsonl" src/data/trial-registry/
fi
