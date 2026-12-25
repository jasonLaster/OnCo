# Advisory argument certificate

The Argument certificate workflow runs on changes to the edition lock, reasoning code or certificate,
and on manual dispatch. Review failures for two weeks before deciding whether to require the check.
It has read-only repository access. There is no automatic promotion to a release gate.

A successful run has a **summary.json** in the commit's artifact. A green workflow alone is
insufficient because the job is advisory. The summary counts distinct model exports against the
edition lock. Each receipt names the edition manifest, hash of the exact input bytes, Lean version,
theorems and axioms. Inputs, independent results and the build log are retained alongside receipts.
Failed runs may have partial artifacts. Check the failed step and the model in the log.

## Scope

For each model, Lean checks agreement on answered refuters and contradiction, the veto on
supported options across all branches, and the grade ceiling on direct graded premises.
Lean also checks ledger arithmetic, search removal, full support, dominance witnesses and
supersession order. See [the v2 contract](CONTRACT-v2.md) for R1–R11. The Python checker
implements the same rules independently. The fixtures exercise both passing and failing cases.

The [refutation check](refutation/README.md) derives the gap kinds, harder-endpoint flag, relations and
answers from the recorded facts, and reconciliation requires every model input to use what it derived.
The exporter supplies the graph, those facts, grades and branch verdicts.
Lean checks consequences of those inputs. It cannot establish clinical truth, completeness of
literature searches, correctness of extraction, eligibility or the full derivation of a grade.
The materializer, exporter, JSON-to-Lean compiler and receipt writer are trusted.
Hash computation happens outside Lean. The receipt writer permits only propext, Classical.choice
and Quot.sound. No system installation or Mathlib is required.

## Reproduction

Use Python 3.11 or newer and put the bin directory of Lean 4.37.1 on PATH.
Run from scripts/certificate for a targeted check.

```sh
python3 -I checker2/test_check.py
python3 -I lean/test_lean_cert.py
python3 -I test_pipeline.py
```

For the whole edition use the workflow. It materializes the pin, exports to two fresh directories
in separate processes, compares file names and bytes and runs the independent checker.
The Lean runner serializes generated modules in one workspace. It rejects a concurrent writer.
Reconciliation writes the summary only after the model count, filenames, edition IDs and hashes agree.
To diagnose one exported model, use an absolute path to an artifact input and a fresh receipt directory.

```sh
ONCO_RECEIPTS_DIR="$(mktemp -d)" lean/run.sh /path/to/cert-model.json
```
