"""Network-free ops tests. The committed dashboard is the real query's contract fixture."""
from copy import deepcopy
from datetime import date
import json
from pathlib import Path
from subprocess import CompletedProcess
import tempfile
import unittest
from unittest.mock import patch

import ops

SNAPSHOT = json.loads((ops.HERE.parents[1] / "public/ops-dashboard.json").read_bytes())
EXTRA = {k: SNAPSHOT[k] for k in ("effortBreakdown", "sinkTrends", "evalScoreboard")}


class Fake:
    site = "http://127.0.0.1:3511"

    def __init__(self):
        self.records = {}
        self.calls = []
        self.offline = False

    def __call__(self, op, **args):
        self.calls.append((op, args))
        if self.offline:
            raise OSError()
        if op == "ingest":
            batch = args["batch"]
            keys = {"job": ("runId", "job"), "run": ("runId",),
                    "billing": ("day", "app", "resource"), "usage": ("revision",)}
            changed = 0
            for row in batch["rows"]:
                key = (batch["type"], *(row[k] for k in keys[batch["type"]]))
                changed += self.records.get(key) != row
                self.records[key] = row
            return changed
        if op == "opsDashboard":
            return {k: deepcopy(v) for k, v in SNAPSHOT.items() if k not in EXTRA and k != "fixture"}
        if op == "submit":
            self.records.setdefault(args["id"], args)
        elif op == "setStatus":
            self.records[args["id"]].update(args)
        else:
            raise AssertionError(op)
        return args["id"]


class Tests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.client = Fake()
        self.since = date(2026, 12, 11)

    def test_private_fields_removed_before_spooling_and_retry(self):
        for value in [
            "/Users/example/path", "~/.config", "file:///tmp/private", r"C:\Users\example", "a@b.org",
            "npm run validate", "git status", "tool --private", "test.local", "test-macbook",
            "session 123", "thread abc", "account name", "10.0.0.1", "Bearer " + "x"*12,
            "sk-" + "x"*16, "API_KEY=" + "x"*10, "a"*40, "safe\nuname -a",
        ]:
            with self.subTest(value=value):
                data = ops.submit("modal", "high", value, value, proposal=value, metric=value, role=value,
                                  provider=value, model=value, expectedSaving=value, evidenceRef=value)
                self.assertNotIn(value, json.dumps(data))
                self.assertEqual(data["title"], "Redacted")
        item = ops.submit("modal", "high", "Repeat checks", "/tmp/private", metric="Failed spend")
        self.assertEqual(item["title"], "Repeat checks")
        self.assertEqual(item["id"], ops.submit("modal", "low", "Repeat checks", "/tmp/private")["id"])
        queue = self.root / "jobs"
        self.client.offline = True
        ops.deliver(self.client, [("submit", item)], queue)
        update = dict(id=item["id"], eventId="b"*32, status="triaged")
        self.assertEqual(ops.deliver(self.client, [("setStatus", update)], queue)["pending"], 2)
        for job in queue.rglob("*.pending"):
            self.assertNotIn("private", job.read_text())
            self.assertEqual(job.stat().st_mode & 0o777, 0o600)
        self.client.offline = False
        self.client.site = "https://example.convex.site"
        self.assertEqual(ops.deliver(self.client, [], queue)["sent"], 0)
        self.client.site = Fake.site
        self.assertEqual(ops.deliver(self.client, [], queue)["sent"], 2)
        ops.deliver(self.client, [("submit", item)], queue)
        self.assertEqual(self.client.records[item["id"]]["status"], "triaged")

    def test_unconfigured_submission_drains_only_to_loopback(self):
        item = ops.submit("gate", "medium", "Slow validation", "Repeated runs")
        self.assertEqual(ops.deliver(None, [("submit", item)], self.root)["pending"], 1)
        self.client.site = "https://example.convex.site"
        self.assertEqual(ops.deliver(self.client, [], self.root)["sent"], 0)
        self.client.site = Fake.site
        self.assertEqual(ops.deliver(self.client, [], self.root)["sent"], 1)

    def test_saved_credentials_only_for_loopback(self):
        ops.atomic_json(self.root / "onco-local.json", dict(site="https://example.convex.site", token="x"*32))
        with patch.object(ops, "STATE", self.root), patch.dict(ops.os.environ, {}, clear=True):
            with self.assertRaises(ValueError):
                ops.connect()

    def test_modal_prices_interruptions_and_unique_jobs(self):
        def trace(name, worktree, where="modal"):
            path = self.root / ("20261211-" + name)
            ops.atomic_json(path / "meta.json", dict(where=where, worktree=worktree,
                            started="2026-12-11T19:00:00-08:00", jobs=[dict(name="private", cmd="npm run lint")]))
            return path
        path = trace("first", "/worktrees/t3-123bd678-6dcf81135ee31a1f")
        trace("interrupted", "/worktrees/t3-other")
        trace("skip", "/tmp/local", "local")
        row = dict(job="private", cpu=1, memory_mb=1024, user_s=18, sys_s=2,
                   max_rss_mb=2048, where="modal", exit=1, wall_s=10)
        ops.atomic_json(path / "summary.json", dict(jobs=[row, dict(row, est_usd=0.5)]))
        data = ops.modal_rows(self.since, self.root)
        self.assertEqual(sum(r["interrupted"] for r in data["run"]), 1)
        self.assertEqual(len(data["run"]), 2)
        a, b = data["job"]
        self.assertAlmostEqual(a["estUsd"], 20*(0.00003942 + 0.00000672))
        self.assertEqual((a["kind"], a["branchClass"], a["day"]), ("lint", "coordinator", "2026-12-12"))
        self.assertTrue(a["failed"])
        self.assertEqual(b["estUsd"], 0.5)
        self.assertNotEqual(a["job"], b["job"])
        self.assertNotIn("private", str(data))
        for n in [4, 0]:
            result = ops.deliver(self.client, ops.ingest(ops.modal_rows(self.since, self.root)), self.root / "jobs")
            self.assertEqual(result["changed"], n)

    def test_billing_by_app_resource(self):
        row = dict(interval_start="2026-12-13T00:00:00", description="onco-gates", resource="CPU", cost="0.01")
        rows = [row, row, dict(row, description="different"), dict(row, resource="Memory")]
        with patch("ops.subprocess.run", return_value=CompletedProcess([], 0, stdout=json.dumps(rows))) as run:
            data = ops.billing_rows(self.since)
            self.assertEqual(run.call_args.kwargs["cwd"], "/tmp")
            self.assertIn("--show-resources", run.call_args.args[0])
        self.assertEqual([r["usd"] for r in data["billing"]], [0.02, 0.01])

    def test_ledger_revision_replay_dropped_results_and_mixed_models(self):
        run = dict(event="run", pool="5", commit="test", branch="private", at="2026-12-12T00:00:00Z",
                   usage=dict(input=100, cached=40, output=20, providers=["codex"]), resultsAdded=4,
                   verification=dict(byPmid={"1": 2, "2": 3}))
        trace = dict(event="trajectory", pool="5", commit="test", trajectory=dict(complete=True,
                     settings=["gpt-6.3-astra/high", "claude-sonnet-5-5/medium"],
                     total=dict(requests=2, uncached=60, read=40, output=20)))
        rows = [run, dict(run, resultsAdded=6), trace, dict(event="merge", pool="5", dropped=["2"]),
                dict(run, commit="rescue", kind="fix", usage=dict(input=7, cached=2, output=3,
                     providers=["private"], models=["private"]))]
        ledger = self.root / "ledger"
        ledger.write_text("\n".join(map(json.dumps, rows)))
        pool, fix = ops.token_rows(self.since, ledger)["usage"]
        self.assertEqual((pool["model"], pool["requests"], pool["resultsAdded"]), ("mixed", 2, 6))
        self.assertEqual((pool["uncached"], pool["cacheRead"], pool["verifiedResults"]), (60, 40, 2))
        self.assertEqual((fix["taskKind"], fix["provider"], fix["model"]), ("fix", "unknown", "unknown"))
        self.assertNotIn("private", str([pool, fix]))
        self.assertEqual(ops.token_rows(date(2026, 12, 13), ledger)["usage"], [])

    @patch("ops.learning", return_value=EXTRA)
    def test_snapshot_exact_public_contract_and_offline_preservation(self, learning):
        path = self.root / "snapshot"
        ops.snapshot(self.client, path)
        result = json.loads(path.read_bytes())
        self.assertEqual(set(result), {"generatedAt", "budget", "modal", "tokens", "yield", "feedback", "fixture", *EXTRA})
        self.assertIs(result["fixture"], False)
        self.assertEqual(result, SNAPSHOT)
        self.assertEqual(set(result["budget"]), {"modalDailyUsd"})
        self.assertEqual(set(result["yield"]), {"costPerVerifiedResultUsd", "tokensPerVerifiedResult"})
        self.assertEqual(set(result["feedback"]), {"open", "byStatus", "items"})
        self.assertEqual(set(result["feedback"]["byStatus"]), set(ops.STATUSES))
        self.assertEqual(set(result["modal"]), {"days", "byKind", "byBranchClass"})
        self.assertEqual(set(result["tokens"]), {"days", "byTaskKind"})
        for section, name, keys in [
            ("modal", "days", "day estUsd billedUsd jobs failedJobs failedUsd cpuUtilPct memUtilPct interruptedRuns"),
            ("modal", "byKind", "kind jobs estUsd failedUsd cpuUtilPct memUtilPct"),
            ("modal", "byBranchClass", "class jobs estUsd"),
            ("tokens", "days", "day provider model requests uncached cacheRead output"),
            ("tokens", "byTaskKind", "kind tasks uncached cacheRead output resultsAdded verifiedResults"),
            ("feedback", "items", "id createdAt area severity title status expectedSaving evidenceRef resolvedBy measuredEffect"),
        ]:
            for row in result[section][name]:
                self.assertEqual(set(row), set(keys.split()))
        for item in result["feedback"]["items"]:
            for key in ["title", "expectedSaving", "evidenceRef", "measuredEffect"]:
                if item[key]:
                    self.assertEqual(ops.clean(item[key]), item[key])
        for value in ["/tmp/test", "a@b.org", "tool --flag", "npm run validate", "sk-testsecret"]:
            learning.return_value = dict(EXTRA, effortBreakdown=[{"model": value}])
            with self.assertRaisesRegex(ValueError, "private telemetry"):
                ops.snapshot(self.client, path)
        learning.return_value = dict(EXTRA, feedback={})
        with self.assertRaisesRegex(ValueError, "Unexpected telemetry"):
            ops.snapshot(self.client, path)
        learning.return_value = EXTRA
        unsafe = self.client("opsDashboard")
        unsafe["feedback"]["items"] = [{"observation": "private"}]
        with self.assertRaises(ValueError):
            ops.snapshot(lambda op: unsafe, path)
        self.client.offline = True
        with self.assertRaises(OSError):
            ops.snapshot(self.client, path)
        self.assertEqual(json.loads(path.read_bytes()), result)

    def test_snapshot_without_node_still_keeps_the_live_data(self):
        path = self.root / "snapshot"
        with patch("ops.learning", return_value={}):
            ops.snapshot(self.client, path)
        self.assertEqual(json.loads(path.read_bytes()), dict(self.client("opsDashboard"), fixture=False))

    def test_local_snapshot_only_queries_the_public_dashboard(self):
        with patch("ops.urllib.request.build_opener") as make:
            with self.assertRaises(ValueError):
                ops.local_dashboard("ingest")
            response = make.return_value.open.return_value.__enter__.return_value
            response.read.return_value = json.dumps(dict(status="success", value=self.client("opsDashboard")))
            self.assertEqual(ops.local_dashboard("opsDashboard"), self.client("opsDashboard"))
            request = make.return_value.open.call_args.args[0]
            self.assertEqual(request.full_url, "http://127.0.0.1:3210/api/query")
            self.assertEqual(json.loads(request.data), dict(path="ops:dashboard", args={}, format="json"))
            self.assertFalse(request.has_header("Authorization"))


if __name__ == "__main__":
    unittest.main()
