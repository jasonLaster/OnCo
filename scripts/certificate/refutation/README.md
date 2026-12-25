# Why a contrary study does or does not count

Lean works out, from the recorded facts alone, how every contrary result stands to the claims behind a decision,
and must reach the engine's reading: the relation, the tier, each named gap, whether the claim answers it and by
which doubt, and the claim's status. The rules are those of [the refutation audit](../../../docs/REFUTATION.md).

| File | Role |
| --- | --- |
| `facts.ts` | The facts of one claim as recorded, and separately the engine's reading |
| `altered.ts` | 200 altered copies of the findings on record, each read again by the engine |
| `export.ts` | Writes both for every claim behind a decision |
| `Refutation.lean` | The rulebook, the derivation and what it guarantees for any facts |
| `certify.py` | Compiles the facts to Lean, runs the kernel, compares the printed readings, writes the receipt |
| `test_certify.py` | Planted wrong answers must fail. `--rules` changes each Lean rule in turn |

## What stops the answer being copied

`derive : Facts → Reading` takes only `Facts`, which has no field for a gap, relation, tier, side, independence or
answer. The engine's answer is compiled to a separate `Reading` and the two meet only in `matches`. Each altered copy
is also paired with the reading its finding had before the change, and Lean must refuse all 200 of those pairs.
The endpoint families, exhaustive dimensions and definitions are written by hand in Lean and compared with the
engine's tables, so a change on one side alone fails.

## What is proved

`refutations_certified` states the match for every recorded claim and altered copy, the number of contrary findings
and the refusal of every earlier reading. For any facts, `finding_sound` shows that a finding comes from people the
claim speaks for and goes against the claim, and that it is direct exactly when it measures the claim's kind of outcome with no
gap. `contradicted_iff` shows that a contradiction is a direct finding the claim does not name.
`same_study_not_direct` shows that the claim's own study cannot supply one. There is no `sorry` or `native_decide`.
Only propext, Classical.choice and Quot.sound are allowed.

`reconcile.py` then requires each model certificate to use exactly these refuters, gaps and statuses. That closes
the gap in R1 to R5, which take them as given.

## What it does not prove

The exporter chooses which records Lean sees: ratios bound to the claim's treatments in either order, what the claim
cites, and the cohorts, later cuts, citations and doubts they lead to. An omission there would be missed only if
the engine omitted it too. The JSON-to-Lean compiler is trusted. Prices of a gap in the grade, the
ledger's study count and clinical truth are outside this check.

## Running

```sh
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run --worktree "$PWD" --cpu 8 --timeout 1500 \
  --cmd 'refute=test -x node_modules/.bin/tsx && RULES=1 bash scripts/certificate/refutation/modal.sh' --label refutation
```

Leave `RULES=1` out for the kernel check alone. The Argument certificate workflow runs that check and the planted
answers on every change.
