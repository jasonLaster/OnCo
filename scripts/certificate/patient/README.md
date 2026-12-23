# Advisory patient check

Run from the repository root with the Modal runner. Its command needs to mention
`tsx` so the runner mounts the pinned edition volume.

```sh
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run \
  --worktree "$PWD" --cmd 'patient=test -x node_modules/.bin/tsx && bash scripts/certificate/patient/modal.sh' \
  --label patient-certificate
```

The sandbox verifies the workflow's Lean 4.37.1 archive and compiles a standalone
checker. It writes newline-delimited inputs and witness receipts in its temporary
directory. Nothing is imported into the live decision path. No materialization
command or hosted query is needed.

Each line contains a name, a TypeScript oracle verdict and a postfix expression.
The checker reads the oracle only after evaluation. Each leaf contains the
patient's possible values and the allowed values for one dimension, or a closed
integer range and optional strict or inclusive bounds in the same unit. An open
non-exhaustive dimension includes an unlisted alternative. Missing trial observations
and untyped text allow both truth values. Each witness identifies its rule and
source. The exporter uses option and branch IDs for authored edition rules,
the quote hash for sourced rules and explicit synthetic provenance for test copies.
Checked patient observations here are generated test inputs, not clinical audits.

The TypeScript boundary expands implications, families and subtype exceptions.
Each branch is checked alone against eligibilityOf at its own situation, with
each stated optional dimension deleted or replaced by every listed singleton,
and with every other listed cancer substituted. Cancer is mandatory. No claim
is made about arbitrary unions of branches or the rest of evaluateDecision.
The trial grid compares evaluateRule on the registry records plus a synthetic
authored copy of each so that an unaudited quote never has to be promoted.

Lean proves stability for nonempty subset refinements at fixed predicates,
including arbitrary logical combinations and negation. Numeric intervals are
reduced to possible truth values before this theorem. The theorem does not
verify the exporter, interval reduction, or a change of applicability policy.
In particular, missing stage in low-risk GTN is an explicit exception. A later
stage IV replaces that assumption and can reverse the kernel answer. It is
not a subset refinement. Lean also proves that a negative answer has a named
witness, all witness inputs are usable, and varying unusable facts leaves the
entire answer unchanged. No proof verifies clinical correctness or source support.

The six negative controls must each disagree with their deliberately faulty
counterpart. The run fails if any of those disagreements disappears, if an
ordinary comparison differs, or if the edition counts change.

## Optional synthetic charts

Run `python3 scripts/certificate/patient/project.py /path/to/charts.json` outside
the sandbox and save stdout outside the checkout. This checks the final status,
omits charts flagged unevaluable, and verifies each exported dimension against
active alternatives. Only the anonymous situation array goes into the sandbox.
Set `CHARTS` there to the array's path before running the command above. The
current grid requires 21 evaluable situations from 22 charts. It checks each
whole option and each branch, then deletes and changes each stated non-cancer
dimension at fixed cancer on every branch. The chart comparison uses the
situation only. It does not run the separate registry fixtures against the
charts, infer values from notes, or consume treatment sequences, windows,
free text or raw measurements outside the situation.
