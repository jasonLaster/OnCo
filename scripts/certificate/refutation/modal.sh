#!/usr/bin/env bash
# Runs in the Modal sandbox with its pre-seeded edition volume. No hosted Convex queries.
set -euo pipefail
node_modules/.bin/tsx -e 'import { materializeSite } from "./packages/convex-mirror/src/site-materialize";
  materializeSite(async () => { throw Error("offline cache miss") }).then(x=>console.log("cached site",x.cached))'
archive=/tmp/lean-4.37.1-linux.tar.zst
curl -fsSL --retry 3 -o "$archive" https://github.com/leanprover/lean4/releases/download/v4.37.1/lean-4.37.1-linux.tar.zst
echo "dd354d8f12414de3ca9c53290c70c38f4272bd6d6c9b659da24fd3438873bea1  $archive" | sha256sum -c -
node -e 'require("node:fs").createReadStream(process.argv[1]).pipe(require("node:zlib").createZstdDecompress()).pipe(process.stdout)' "$archive" | tar -xf - -C /tmp
export PATH="/tmp/lean-4.37.1-linux/bin:$PATH"
dir=scripts/certificate/refutation
# What the workflow runs, without the 77 model proofs. RULES=1 also changes each Lean rule in turn.
bash scripts/certificate/export-twice.sh /tmp/run > /tmp/export.log || { tail -20 /tmp/export.log; exit 1; }
status=0
python3 -I "$dir/certify.py" /tmp/run/refutation-inputs.json /tmp/run/refutation || status=$?
cp /tmp/run/refutation/*.json* .
if [[ -n "${RULES:-}" ]]; then python3 -I "$dir/test_certify.py" /tmp/run/refutation-inputs.json --rules || status=1; fi
python3 -I -c 'import json,sys; from pathlib import Path; sys.path.insert(0,"scripts/certificate"); from reconcile import refutations
print(refutations(Path("/tmp/run"), json.loads(Path("convex-edition.lock.json").read_bytes())))' || status=1
exit $status
