"""Exercise the same fixture bytes through both checkers and the receipt summary."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from reconcile import reconcile


class Pipeline(unittest.TestCase):
    def test_broken_rules(self):
        for rule in ("r4", "r5", "r6"):
            source = ROOT / "lean" / f"fixture-v1-bad-{rule}.json"
            for cmd in ([sys.executable, "-I", ROOT / "checker2/check.py"], [ROOT / "lean/run.sh"]):
                with self.subTest(rule=rule, checker=cmd[0]):
                    run = subprocess.run([*cmd, source], capture_output=True, text=True)
                    self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
                    self.assertIn(rule, run.stdout.lower())

    def test_derivation_mutations(self):
        mutations = [
            ("R7", lambda d: d["grades"]["fx-surgery-os"].update(steps=[0])),
            ("R8", lambda d: d["grades"]["fx-surgery-os"].update(withoutSearch="low")),
            ("R9", lambda d: d["grades"]["fx-surgery-os"].update(effect=False, kind="rate")),
            ("R9", lambda d: d["cases"]["fx-opt-surgery"].update(against=["fx-chemo-os"])),
            ("R9", lambda d: d["grades"]["fx-surgery-tox"]["safetyProfile"].update(trust="quoted")),
            ("R9", lambda d: d["grades"]["fx-surgery-tox"]["safetyProfile"].update(lostCount=1)),
            ("R9", lambda d: d["grades"]["fx-surgery-tox"].update(kind="rate")),
            ("R9", lambda d: d["grades"]["fx-surgery-tox"].update(safetyProfile=None)),
            ("R9", lambda d: d["cases"]["fx-opt-chemo"]["branches"][1].update(open=1)),
            ("R9", lambda d: d["cases"]["fx-opt-chemo"]["branches"][0].update(open=0)),
            ("R9", lambda d: d["cases"]["fx-opt-surgery"]["branches"][0].update(eligibility="undetermined")),
            ("R10", lambda d: d["cases"]["fx-opt-surgery"]["branches"][0].update(comparisons=[])),
            ("R11", lambda d: d.update(cuts=[["early", "late"], ["late", "early"]])),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "bad.json"
            for rule, mutate in mutations:
                doc = json.loads((ROOT / "lean/fixture-v2.json").read_bytes())
                mutate(doc["derivation"])
                source.write_text(json.dumps(doc))
                for cmd in ([sys.executable, "-I", ROOT / "checker2/check.py"], [ROOT / "lean/run.sh"]):
                    with self.subTest(rule=rule, checker=cmd[0]):
                        run = subprocess.run([*cmd, source], capture_output=True, text=True)
                        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
                        self.assertIn(rule, run.stdout.upper())

    def test_reconcile(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            (out / "inputs").mkdir()
            source = out / "inputs/cert-fixture-v1.json"
            source.write_bytes((ROOT / "lean/fixture-v2.json").read_bytes())
            lock = {**json.loads(source.read_bytes())["edition"], "kinds": {"decision-model": 1}}
            subprocess.run([ROOT / "lean/run.sh", source], check=True,
                           env={**os.environ, "ONCO_RECEIPTS_DIR": str(out / "receipts")})
            self.assertEqual(reconcile(out, lock)["certifiedModels"], 1)
            with self.assertRaises(ValueError):
                reconcile(out, {**lock, "seq": lock["seq"] + 1})
            with self.assertRaises(ValueError):
                reconcile(out, {**lock, "kinds": {"decision-model": 2}})
            extra = out / "receipts/stale.json"
            extra.write_text("{}")
            with self.assertRaises(ValueError):
                reconcile(out, lock)
            extra.unlink()
            source.write_bytes(source.read_bytes() + b" ")
            with self.assertRaises(FileNotFoundError):
                reconcile(out, lock)


if __name__ == "__main__":
    unittest.main()
