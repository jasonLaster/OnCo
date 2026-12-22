#!/bin/bash
# usage: run.sh <abs path to onco-cert-input-v1 json> [tactic]     (default "decide +kernel")
# exit: 0 certified, 1 build failed, 2 input rejected. Not safe to run twice at once (shared Data.lean).
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
TC="$(dirname "$(command -v lake)")"
[ -x "$TC/lean" ] || { echo "Lean and Lake required on PATH" >&2; exit 2; }
[ $# -ge 1 ] || { echo "usage: run.sh <json> [tactic]" >&2; exit 2; }
IN="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; TAC="${2:-decide +kernel}"
cd "$HERE" || exit 2
mkdir "$HERE/.run.lock" 2>/dev/null || { echo "another run holds $HERE/.run.lock" >&2; exit 2; }
LOG="$HERE/.run.lock/build.log"
trap 'rm -rf "$HERE/.run.lock"' EXIT
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
since() { perl -e 'printf "%.2f", $ARGV[1]-$ARGV[0]' "$1" "$(now)"; }
t0=$(now)
cp "$IN" "$HERE/.run.lock/input.json" || exit 2
IN="$HERE/.run.lock/input.json"
python3 -I "$HERE/receipt.py" drop "$IN" || exit 2
if ! python3 -I "$HERE/compile_cert.py" "$IN" "$HERE/OncoCert" --tactic "$TAC"; then
  echo "exit=2 elapsed=$(since "$t0")s"; exit 2
fi
# rebuild the generated modules every time (Core stays cached), so timing and messages are fresh
for m in Data Checked Main; do rm -f "$HERE/.lake/build/lib/lean/OncoCert/$m".* "$HERE/.lake/build/ir/OncoCert/$m".*; done
PATH="$TC:$PATH" "$TC/lake" build >"$LOG" 2>&1
rc=$?
el=$(since "$t0")
if [ $rc -eq 0 ]; then
  if python3 -I "$HERE/receipt.py" write "$IN" "$LOG" "$el" "$("$TC/lean" --version)"; then
    echo "CERTIFIED exit=0 elapsed=${el}s"; exit 0
  fi
  echo "exit=1 elapsed=${el}s (build passed, receipt refused)"; exit 1
fi
# Lean error: first error block, then the (unproved) list of violations naming rule and ids
awk '/^error/{on=1} on{print; if(++n>=12) exit}' "$LOG"
grep -q '^error: OncoCert/Checked.lean' "$LOG" && {
  # Lean reports source coordinates, so include the generated rule name.
  awk -F: '/^error: OncoCert\/Checked.lean:[0-9]+:/ {print $3}' "$LOG" |
    while read -r line; do sed -n "${line}p" OncoCert/Checked.lean; done
  cat >"$HERE/.run.lock/Diag.lean" <<'LEAN'
import OncoCert.Data
open OncoCert
#eval do
  let vs := violations Data.model (fun i => Data.idTable.getD i s!"#{i}")
  if !vs.isEmpty then IO.println s!"{vs.length} R4–R6 violation(s)"
  for v in vs.take 20 do IO.println v
LEAN
  PATH="$TC:$PATH" "$TC/lake" env "$TC/lean" "$HERE/.run.lock/Diag.lean"
}
echo "exit=1 elapsed=${el}s"
exit 1
