# Leave-one-study-out fragility certificate

Standalone Lean 4.37.1 checker that verifies every supported verdict's leave-one-study-out fragility classification (`single-study`, `joint-studies`, or `multi-study`) independently of the TypeScript engine's final label.

## What Lean proves

In `Fragility.lean` (zero `sorry`, standard axioms only):

- `isSupported` recomputes the support predicate directly from raw claim ranks, eligibility, open defeater count, contradiction cleanliness, and contesting opposing rank.
- `critical_means_verdict_falls`: every study listed in `criticalStudies` genuinely causes `isSupported` to become `false` when removed.
- `multi_study_resilient`: a `multi-study` classification guarantees every single-study removal leaves `isSupported = true`.
- `single_study_has_unique_critical`: a `single-study` classification guarantees exactly one critical study whose removal causes the verdict to fall.

## Running on Modal

```sh
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run \
  --worktree "$PWD" --cmd 'fragility=test -x node_modules/.bin/tsx && bash scripts/certificate/fragility/modal.sh' \
  --label fragility-certificate
```
