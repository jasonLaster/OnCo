"""Live race. Run only against a disposable anonymous deployment on 3410/3411."""
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import threading
import unittest
from uuid import uuid4

from mirror import Client


@unittest.skipUnless(os.getenv("ONCO_LEDGER_RACE") == "1", "requires disposable Convex deployment")
class LedgerRace(unittest.TestCase):
    def test_claim(self):
        config = json.loads((Path(__file__).parent / ".convex/onco-local.json").read_text())
        self.assertEqual(config["site"], "http://127.0.0.1:3411")
        post = Client(config["site"], config["token"], True)
        wave = "race-" + uuid4().hex
        base = 10**12 + uuid4().int % 10**12
        start = threading.Barrier(20)

        def line(pool, *ids):
            return json.dumps(dict(event="assign", wave=wave, pool=f"{wave}-{pool}", at="",
                                   pmids=[str(base + n) for n in ids]), separators=(",", ":"))

        def worker(i):
            # Five groups of four race for one shared and one private paper per pool.
            proposal = line(i, i % 5, 100 + i)
            start.wait(timeout=30)
            return proposal, post("ledgerClaim", lines=[proposal])

        with ThreadPoolExecutor(max_workers=20) as workers:
            results = list(workers.map(worker, range(20)))
        winners = [s for s, r in results if r.get("claimed") == 2]
        conflicts = [s for s, r in results if "conflict" in r]
        ids = [p for s in winners for p in json.loads(s)["pmids"]]
        self.assertEqual((len(winners), len(conflicts)), (5, 15))
        self.assertEqual(len(ids), len(set(ids)))
        for s, _ in results:
            pending = post("ledgerPending", pool=json.loads(s)["pool"])
            self.assertEqual(pending, s if s in winners else None)
        self.assertEqual(post("ledgerAppend", lines=winners)["added"], 5)
        self.assertEqual(post("ledgerAppend", lines=winners)["added"], 0)
        first = json.loads(winners[0])
        self.assertIsNone(post("ledgerPending", pool=first["pool"]))
        self.assertIn("conflict", post("ledgerClaim", lines=[line("unused", 50), line("retry", 0)]))
        self.assertIsNone(post("ledgerPending", pool=wave + "-unused"))
        a, b = first["pmids"]
        disposition = dict(event="disposition", at="", pool=first["pool"], pmids=[a], reason="failed")
        post("ledgerAppend", lines=[json.dumps(disposition)])
        self.assertIn("conflict", post("ledgerClaim", lines=[line("sibling", int(b)-base)]))
        self.assertEqual(post("ledgerClaim", lines=[line("released", int(a)-base)])["claimed"], 1)
        merge = dict(event="merge", at="", pool=first["pool"], commit="test", dropped=[b])
        post("ledgerAppend", lines=[json.dumps(merge)])
        self.assertEqual(post("ledgerClaim", lines=[line("merged", int(b)-base)])["claimed"], 1)
        self.assertIn("conflict", post("ledgerClaim", lines=[line("still-held", int(a)-base)]))
        print(json.dumps(dict(claims=len(results), winners=len(winners), conflicts=len(conflicts),
                              assigned=len(ids), duplicates=len(ids)-len(set(ids)), releaseChecks="passed")))


if __name__ == "__main__":
    unittest.main()
