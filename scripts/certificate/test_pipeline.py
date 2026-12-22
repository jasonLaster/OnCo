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

    def test_reconcile(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            (out / "inputs").mkdir()
            source = out / "inputs/cert-fixture-v1.json"
            source.write_bytes((ROOT / "lean/fixture-v1.json").read_bytes())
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
