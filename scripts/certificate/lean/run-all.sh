#!/bin/bash
# usage: run-all.sh <dir> [tactic]   runs every *.json directly in <dir>; never stops at a failure.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
[ $# -ge 1 ] && [ -d "$1" ] || { echo "usage: run-all.sh <dir> [tactic]" >&2; exit 2; }
DIR="$(cd "$1" && pwd)"; TAC="${2:-decide +kernel}"
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
pass=0; fail=0; t0=$(now)
shopt -s nullglob
files=("$DIR"/*.json)
[ ${#files[@]} -gt 0 ] || { echo "error: no .json files found in $DIR" >&2; exit 2; }
for f in "${files[@]}"; do
  s=$(now)
  if out=$("$HERE/run.sh" "$f" "$TAC" 2>&1); then r=PASS; pass=$((pass+1)); else r=FAIL; fail=$((fail+1)); fi
  printf '%s %s %ss\n' "$(basename "$f")" "$r" "$(perl -e 'printf "%.2f", $ARGV[1]-$ARGV[0]' "$s" "$(now)")"
  [ $r = FAIL ] && printf '%s\n' "$out" | sed 's/^/    /'
done
printf 'total: %d files, %d PASS, %d FAIL, %ss\n' $((pass+fail)) $pass $fail "$(perl -e 'printf "%.2f", $ARGV[1]-$ARGV[0]' "$t0" "$(now)")"
[ $fail -eq 0 ] && [ $pass -gt 0 ]
