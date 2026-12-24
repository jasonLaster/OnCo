#!/usr/bin/env python3
"""Tests for Lean certificate SHAPE validation, empty-dir CLI rule, and hash-keyed receipts."""

from __future__ import annotations

import copy
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any

LEAN_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(LEAN_DIR))

import compile_cert  # noqa: E402
import receipt  # noqa: E402

VALID_SHA = "a" * 64


def make_doc() -> dict[str, Any]:
    return {
        "format": "onco-cert-input-v1",
        "edition": {"seq": 47, "manifestSha256": VALID_SHA},
        "model": "test-model",
        "claims": [
            {
                "id": "c1",
                "tier": "high",
                "premises": ["c2"],
                "disputes": [],
                "defeaters": [{"id": "d1", "basisResult": None, "basisClaim": "k1"}],
                "refuters": [
                    {
                        "result": "r1",
                        "relation": "opposes",
                        "harder": False,
                        "gaps": ["population"],
                        "kernelAnswered": True,
                    }
                ],
                "kernelStatus": "qualified",
            },
            {
                "id": "c2",
                "tier": "high",
                "premises": [],
                "disputes": [],
                "defeaters": [],
                "refuters": [],
                "kernelStatus": "unchallenged",
            },
        ],
        "supports": {"k1": ["r1"]},
        "options": [
            {
                "id": "opt1",
                "argumentsFor": ["c1"],
                "branches": [
                    {"index": 0, "verdict": "supported"},
                    {"index": 1, "verdict": "contested"},
                ],
            }
        ],
    }


class TestCompileCertStrictShape(unittest.TestCase):
    def test_valid_baseline_passes(self) -> None:
        compile_cert.validate(make_doc())

    def test_ambiguity1_dangling_premise_and_argument_rejected(self) -> None:
        d1 = make_doc()
        d1["claims"][0]["premises"] = ["c-missing"]
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d1)

        d2 = make_doc()
        d2["options"][0]["argumentsFor"] = ["c-missing"]
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d2)

    def test_ambiguity2_basis_claim_must_exist_in_supports(self) -> None:
        d = make_doc()
        d["supports"] = {}
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d)

        # Explicit empty list is valid
        d_empty = make_doc()
        d_empty["supports"] = {"k1": []}
        d_empty["claims"][0]["refuters"][0]["kernelAnswered"] = False
        compile_cert.validate(d_empty)

    def test_ambiguity3_duplicates_constants_unknown_keys_and_multi_claim_defeaters(self) -> None:
        # Duplicate JSON keys and NaN/Infinity rejected by compile_cert CLI
        with tempfile.TemporaryDirectory() as tmp:
            dup_key_path = Path(tmp) / "dup.json"
            dup_key_path.write_text('{"format":"onco-cert-input-v1","format":"onco-cert-input-v1"}', encoding="utf-8")
            p1 = subprocess.run(
                [sys.executable, "-I", str(LEAN_DIR / "compile_cert.py"), str(dup_key_path), tmp],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertNotEqual(p1.returncode, 0)
            self.assertIn("duplicate JSON key", p1.stderr)

            nan_doc = json.dumps(make_doc()).replace('"seq": 47', '"seq": NaN')
            nan_path = Path(tmp) / "nan.json"
            nan_path.write_text(nan_doc, encoding="utf-8")
            p2 = subprocess.run(
                [sys.executable, "-I", str(LEAN_DIR / "compile_cert.py"), str(nan_path), tmp],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertNotEqual(p2.returncode, 0)
            self.assertIn("non-standard JSON constant", p2.stderr)

        # Unknown field rejected
        d_extra = make_doc()
        d_extra["unexpected"] = 1
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d_extra)

        # Duplicate entries in lists rejected
        mutators = [
            lambda d: d["claims"][0].update({"premises": ["c2", "c2"]}),
            lambda d: d["claims"][0].update({"disputes": ["r9", "r9"]}),
            lambda d: d["claims"][0].update(
                {
                    "defeaters": [
                        {"id": "d1", "basisResult": None, "basisClaim": "k1"},
                        {"id": "d1", "basisResult": None, "basisClaim": "k1"},
                    ]
                }
            ),
            lambda d: d["claims"][0].update(
                {"refuters": [copy.deepcopy(d["claims"][0]["refuters"][0]), copy.deepcopy(d["claims"][0]["refuters"][0])]}
            ),
            lambda d: d["claims"][0]["refuters"][0].update({"gaps": ["population", "population"]}),
            lambda d: d["supports"].update({"k1": ["r1", "r1"]}),
            lambda d: d["options"][0].update({"argumentsFor": ["c1", "c1"]}),
        ]
        for mutate in mutators:
            d = make_doc()
            mutate(d)
            with self.assertRaises(compile_cert.Bad):
                compile_cert.validate(d)

        # Same defeater ID across claims with identical bases -> allowed
        d_same = make_doc()
        d_same["claims"][1]["defeaters"] = [{"id": "d1", "basisResult": None, "basisClaim": "k1"}]
        compile_cert.validate(d_same)

        # Same defeater ID across claims with conflicting bases -> rejected
        d_conflict = make_doc()
        d_conflict["claims"][1]["defeaters"] = [{"id": "d1", "basisResult": "r-other", "basisClaim": None}]
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d_conflict)

    def test_ambiguity4_edition_and_trimmed_ids(self) -> None:
        for bad_seq in [-1, True, 1.5]:
            d = make_doc()
            d["edition"]["seq"] = bad_seq
            with self.assertRaises(compile_cert.Bad):
                compile_cert.validate(d)

        for bad_sha in ["A" * 64, "a" * 63]:
            d = make_doc()
            d["edition"]["manifestSha256"] = bad_sha
            with self.assertRaises(compile_cert.Bad):
                compile_cert.validate(d)

        for bad_id in ["", " c2", "c2 ", "\t"]:
            d = make_doc()
            d["claims"][1]["id"] = bad_id
            d["claims"][0]["premises"] = [bad_id]
            with self.assertRaises(compile_cert.Bad):
                compile_cert.validate(d)

    def test_ambiguity5_contiguous_branch_indices(self) -> None:
        # Skipped index [0, 2]
        d_skip = make_doc()
        d_skip["options"][0]["branches"][1]["index"] = 2
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d_skip)

        # Out-of-order [1, 0]
        d_order = make_doc()
        d_order["options"][0]["branches"] = [
            {"index": 1, "verdict": "contested"},
            {"index": 0, "verdict": "supported"},
        ]
        with self.assertRaises(compile_cert.Bad):
            compile_cert.validate(d_order)

    def test_ambiguity8_run_all_empty_dir_exits_2_on_stderr(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            proc = subprocess.run(
                ["/bin/bash", str(LEAN_DIR / "run-all.sh"), tmp],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 2)
            self.assertTrue(len(proc.stderr.strip()) > 0)


class TestReceiptIsolation(unittest.TestCase):
    def test_default_receipt_path_includes_input_hash(self) -> None:
        old_env = os.environ.pop("ONCO_RECEIPTS_DIR", None)
        try:
            sha_a = "1" * 64
            sha_b = "2" * 64
            path_a = receipt.path("ovarian-recurrent-decision", sha_a)
            path_b = receipt.path("ovarian-recurrent-decision", sha_b)
            self.assertNotEqual(path_a, path_b)
            self.assertTrue(path_a.endswith(f"ovarian-recurrent-decision-{sha_a}.json"))
            self.assertTrue(path_b.endswith(f"ovarian-recurrent-decision-{sha_b}.json"))
        finally:
            if old_env is not None:
                os.environ["ONCO_RECEIPTS_DIR"] = old_env

    def test_mutated_runs_cannot_overwrite_or_drop_real_receipt(self) -> None:
        real_json = LEAN_DIR / "fixture-v1.json"
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        mut_pass_json = Path(tmp.name) / "second-edition.json"
        changed = json.loads(real_json.read_bytes())
        changed["edition"]["seq"] += 1
        mut_pass_json.write_text(json.dumps(changed))
        mut_fail_json = LEAN_DIR / "fixture-v1-bad-r5.json"

        real_bytes = real_json.read_bytes()
        mut_pass_bytes = mut_pass_json.read_bytes()
        mut_fail_bytes = mut_fail_json.read_bytes()

        # Confirm all three share the exact same model id ("fixture-v1")
        model_id = json.loads(real_bytes)["model"]
        self.assertEqual(model_id, "fixture-v1")
        self.assertEqual(json.loads(mut_pass_bytes)["model"], model_id)
        self.assertEqual(json.loads(mut_fail_bytes)["model"], model_id)

        real_sha = hashlib.sha256(real_bytes).hexdigest()
        mut_pass_sha = hashlib.sha256(mut_pass_bytes).hexdigest()
        mut_fail_sha = hashlib.sha256(mut_fail_bytes).hexdigest()
        self.assertEqual(len({real_sha, mut_pass_sha, mut_fail_sha}), 3)

        with tempfile.TemporaryDirectory() as tmp_receipts:
            env = {**os.environ, "ONCO_RECEIPTS_DIR": tmp_receipts}
            run_sh = str(LEAN_DIR / "run.sh")

            # 1. Certify real export -> writes hash-keyed real receipt
            r_real = subprocess.run(
                ["/bin/bash", run_sh, str(real_json)],
                env=env,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(r_real.returncode, 0, r_real.stdout + r_real.stderr)
            real_receipt_path = Path(tmp_receipts) / f"{model_id}-{real_sha}.json"
            self.assertTrue(real_receipt_path.is_file())
            saved_real_receipt = real_receipt_path.read_bytes()
            saved_real_mtime = real_receipt_path.stat().st_mtime_ns
            self.assertEqual(json.loads(saved_real_receipt)["inputSha256"], real_sha)

            # 2. Certify passing mutated export (same model id!) -> must NOT overwrite real receipt
            r_mut_pass = subprocess.run(
                ["/bin/bash", run_sh, str(mut_pass_json)],
                env=env,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(r_mut_pass.returncode, 0, r_mut_pass.stdout + r_mut_pass.stderr)
            mut_receipt_path = Path(tmp_receipts) / f"{model_id}-{mut_pass_sha}.json"
            self.assertTrue(mut_receipt_path.is_file())
            self.assertTrue(real_receipt_path.is_file())
            self.assertEqual(real_receipt_path.read_bytes(), saved_real_receipt)
            self.assertEqual(real_receipt_path.stat().st_mtime_ns, saved_real_mtime)
            self.assertEqual(json.loads(mut_receipt_path.read_bytes())["inputSha256"], mut_pass_sha)

            # 3. Run failing tampered export (same model id!) -> must NOT drop or overwrite real receipt
            r_mut_fail = subprocess.run(
                ["/bin/bash", run_sh, str(mut_fail_json)],
                env=env,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(r_mut_fail.returncode, 1, r_mut_fail.stdout + r_mut_fail.stderr)
            fail_receipt_path = Path(tmp_receipts) / f"{model_id}-{mut_fail_sha}.json"
            self.assertFalse(fail_receipt_path.exists())
            self.assertTrue(real_receipt_path.is_file())
            self.assertEqual(real_receipt_path.read_bytes(), saved_real_receipt)
            self.assertEqual(real_receipt_path.stat().st_mtime_ns, saved_real_mtime)

            # Restore Data.lean / Checked.lean to the passing baseline fixture
            r_restore = subprocess.run(
                ["/bin/bash", run_sh, str(real_json)],
                env=env,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(r_restore.returncode, 0, r_restore.stdout + r_restore.stderr)

    def test_v2_checked_safety_planted_errors(self) -> None:
        fixture = LEAN_DIR / "fixture-v2.json"
        base = json.loads(fixture.read_text(encoding="utf-8"))
        run_sh = str(LEAN_DIR / "run.sh")
        with tempfile.TemporaryDirectory() as tmp:
            env = {**os.environ, "ONCO_RECEIPTS_DIR": str(Path(tmp) / "receipts")}
            # Baseline fixture with checked safety claim in against must certify in Lean.
            r_ok = subprocess.run(["/bin/bash", run_sh, str(fixture)], env=env, capture_output=True, text=True, check=False)
            self.assertEqual(r_ok.returncode, 0, r_ok.stdout + r_ok.stderr)

            # Planted errors: mutating safety trust, lostCount, or kind must fail r9_support in Lean.
            for label, mutate in (
                ("quoted-trust", lambda d: d["derivation"]["grades"]["fx-surgery-tox"]["safetyProfile"].update(trust="quoted")),
                ("nonzero-lost", lambda d: d["derivation"]["grades"]["fx-surgery-tox"]["safetyProfile"].update(lostCount=1)),
                ("non-safety-kind", lambda d: d["derivation"]["grades"]["fx-surgery-tox"].update(kind="rate")),
                ("missing-profile", lambda d: d["derivation"]["grades"]["fx-surgery-tox"].update(safetyProfile=None)),
            ):
                with self.subTest(case=label):
                    mut = copy.deepcopy(base)
                    mutate(mut)
                    p = Path(tmp) / f"bad-{label}.json"
                    p.write_text(json.dumps(mut), encoding="utf-8")
                    r = subprocess.run(["/bin/bash", run_sh, str(p)], env=env, capture_output=True, text=True, check=False)
                    self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
                    self.assertIn("r9_support", r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
