"""Offline checks for the shipped JSON. No access to the portfolio needed."""
import unittest

from publish_workstreams import check, progress, read_snapshot


class Workstreams(unittest.TestCase):
    def test_snapshot(self):
        snapshot = read_snapshot()
        check(snapshot)
        ranks = [row["priority"] for row in snapshot["rows"]]
        self.assertEqual(ranks, sorted(set(ranks)))
        for row in snapshot["rows"]:
            self.assertIn(row["state"], {"running", "idle", "snoozed", "done"})
            self.assertEqual(set(row), {"name", "priority", "state", "problem", "goals",
                                        "nonGoals", "facts", "progress", "finish"})
            for goal in row["goals"]:
                self.assertEqual(set(goal), {"text", "measure", "progress", "basis"})

    def test_private_strings(self):
        for value in ("T3Code://", "t3-thread", "/Users/", "MCP:", "webhook", "quota",
                      "OpenAI", "Anthropic", "Codex", "Claude", "Gemini", "Google",
                      "Antigravity", "Opus", "Astra", "Diana", "Obsidian", "Other projects",
                      "private sample title"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                check({"goals": [{"basis": [value]}]}, ["Private sample title"])

    def test_partial_estimates(self):
        unknown = {"status": "todo", "estHoursLeft": None}
        self.assertIsNone(progress([], "hours"))
        self.assertIsNone(progress([unknown], "hours")["hours"])
        result = progress([unknown, {"status": "done"}, {"status": "todo", "estHoursLeft": 2}], "hours")
        self.assertEqual(result, dict(done=1, total=3, partial=True, hours=2, unit="hours"))


if __name__ == "__main__":
    unittest.main()
