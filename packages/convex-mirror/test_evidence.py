"""python3 -m unittest packages/convex-mirror/test_evidence.py

The Live tests need a throwaway local deployment (they add rows): set ONCO_EVIDENCE_TEST=1 after
`evidence.py enable-local`. Without it they are skipped and only the file format is tested.
"""
import concurrent.futures
import gzip
import json
import os
from pathlib import Path
import random
import secrets
import tempfile
import unittest

from evidence import (Client, Refused, changeset, compare, cut, edition_rows, export, groups, line, materialise, order,
                      pool_rows, promote, raw_rows, read_manifest, result_key, sha, stage, with_heads)

HERE = Path(__file__).resolve().parent
POOL = HERE.parent.parent / "src/data/paper-results-fulltext-pool373-w52-2026-12.json"


class Fake:
    """Serves revisions in a different order for every export, as nothing promises an order."""

    def __init__(self, rows):
        self.rows = random.sample(rows, len(rows))

    def __call__(self, op, **args):
        if op == "kinds":
            return ["paper-result"]
        if op == "page":
            start = int(args["paginationOpts"]["cursor"] or 0)
            return dict(rows=[{k: v for k, v in row.items() if k != "body"} for row in self.rows[start:start + 2]],
                        isDone=start + 2 >= len(self.rows), continueCursor=str(start + 2))
        if op == "bodies":
            return [next(row["body"] for row in self.rows if row["rev"] == rev) for rev in args["revs"]]
        raise AssertionError(op)


def row(group, ordinal, body, key=None, **extra):
    return dict(key=key or f"{group}/@{ordinal}", group=group, ordinal=ordinal, seq=1, body=body, bytes=len(body.encode()),
                rev=sha(body.encode()), **extra)


class Format(unittest.TestCase):
    # A body holding the envelope's own field names, a line separator and a non-ASCII quotation.
    tricky = '{"key":"\\"key\\":","note":"a b } ,\\"rev\\":","text":"café ≤ 5"}'

    def rows(self):
        return [row("9", 0, '{"a":1}', graphId="x"), row("10", 1, self.tricky), row("10", 0, '{"n":1e-7}'),
                row("9", 1, '{"a":1}')]

    def test_export_is_deterministic_and_ordered_by_paper_number(self):
        with tempfile.TemporaryDirectory() as directory:
            hashes = {export(Fake(self.rows()), 1, Path(directory) / str(i)) for i in range(5)}
            self.assertEqual(len(hashes), 1)
            found = [(r["group"], r["ordinal"]) for r, _ in edition_rows(Path(directory) / "0", "paper-result")]
            self.assertEqual(found, [("9", 0), ("9", 1), ("10", 0), ("10", 1)])
            manifest, digest = read_manifest(Path(directory) / "0")
            self.assertEqual({digest}, hashes)
            self.assertEqual(sorted(manifest), ["contentSha256", "files", "format", "seq"])

    def test_bodies_come_back_byte_for_byte(self):
        with tempfile.TemporaryDirectory() as directory:
            export(Fake(self.rows()), 1, directory)
            bodies = {r["key"]: body.decode() for r, body in edition_rows(directory, "paper-result")}
            self.assertEqual(bodies["10/@1"], self.tricky)
            self.assertEqual(bodies["10/@0"], '{"n":1e-7}')
            result = materialise(directory, Path(directory) / "m.json.gz")
            data = gzip.decompress((Path(directory) / "m.json.gz").read_bytes()).decode()
            self.assertEqual(data, '{"9":[{"a":1},{"a":1}],"10":[{"n":1e-7},' + self.tricky + "]}")
            self.assertEqual(result["sha256"], sha(data.encode()))

    def test_a_line_is_canonical_json(self):
        entry = row("9", 0, '{"b":1}', graphId="g")
        text = line(entry, entry["body"]).decode()
        self.assertEqual(list(json.loads(text)), ["body", "graphId", "group", "key", "ordinal", "rev", "seq"])
        self.assertNotIn(" ", text)

    def test_a_wrong_body_or_a_changed_file_is_refused(self):
        with tempfile.TemporaryDirectory() as directory:
            bad = self.rows()
            bad[0]["rev"] = "0" * 64
            with self.assertRaisesRegex(ValueError, "does not match its revision"):
                export(Fake(bad), 1, directory)
            export(Fake(self.rows()), 1, directory)
            with (Path(directory) / "paper-result.ndjson").open("ab") as f:
                f.write(b"\n")
            with self.assertRaises(ValueError):
                read_manifest(directory)

    def test_compare_names_the_first_row_that_differs(self):
        with tempfile.TemporaryDirectory() as directory:
            export(Fake(self.rows()), 1, directory)
            lines = [(r["group"], r["ordinal"], r["rev"]) for r, _ in edition_rows(directory, "paper-result")]
            def write(rows):
                with gzip.open(Path(directory) / "a.tsv.gz", "wt", encoding="utf-8", newline="\n") as f:
                    f.writelines(f"{pmid}\t{ordinal}\t\t{rev}\t-\t{{}}\n" for pmid, ordinal, rev in rows)
                return compare(directory, Path(directory) / "a.tsv.gz")
            self.assertTrue(write(lines)["match"])
            lines[2] = ("10", 0, "f" * 64)
            result = write(lines)
            self.assertFalse(result["match"])
            self.assertEqual(result["first"][0]["assembled"], ("10", 0, "f" * 64))

    def test_keys_and_batches(self):
        self.assertEqual(result_key("123", 4, "os-hr"), "123/os-hr")
        self.assertEqual(result_key("123", 4, ""), "123/@4")
        rows = [dict(json="x" * 60)] * 5
        self.assertEqual([len(g) for g in groups(rows, 2, 1000)], [2, 2, 1])
        self.assertEqual([len(g) for g in groups(rows, 9, 130)], [2, 2, 1])
        pool = pool_rows(POOL)
        self.assertEqual(len(pool), 9)
        self.assertEqual(pool[0]["key"], "37544479/37544479-countries-replied")
        self.assertTrue(raw_rows(POOL)[8]["key"].endswith(".json#37544479#8"))

    def test_an_id_less_pool_row_appends_instead_of_taking_a_record_at_its_file_position(self):
        # Paper 7 holds rows up to ordinal 5, one of them at 7/@0, and a record 7/g at ordinal 2.
        heads = {"7/@0": dict(rev="r0", seq=1, ordinal=0), "7/g": dict(rev="rg", seq=1, ordinal=2)}
        asked = []

        def client(op, **args):
            if op == "heads":
                asked.extend(args["keys"])
                return [heads.get(key) for key in args["keys"]]
            if op == "tail":
                return {"7": 5}.get(args["group"])
            raise AssertionError(op)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "pool.json"
            path.write_text(json.dumps({"7": [{"a": 1}, {"id": "g", "a": 2}, {"a": 3}], "8": [{"a": 4}]}))
            rows = with_heads(client, "paper-result", pool_rows(path))
        found = [(r["key"], r["ordinal"], r["expectedHeadRev"]) for r in rows]
        self.assertEqual(found, [("7/@6", 6, None), ("7/g", 2, "rg"), ("7/@7", 7, None), ("8/@0", 0, None)])
        self.assertEqual(asked, ["7/g"])
        self.assertFalse(any("append" in r for r in rows))

    def test_order_is_total_and_keeps_plain_paper_numbers_in_numeric_order(self):
        def keyed(group, ordinal):
            return dict(group=group, ordinal=ordinal, key=f"{group}/@{ordinal}")
        corpus = [keyed(g, o) for g in ("9", "10", "37544479", "100") for o in (1, 0)]
        self.assertEqual([(r["group"], r["ordinal"]) for r in sorted(corpus, key=order)],
                         [("9", 0), ("9", 1), ("10", 0), ("10", 1), ("100", 0), ("100", 1), ("37544479", 0), ("37544479", 1)])
        # A superscript digit is not a number, and two spellings of one number never interleave their rows.
        mixed = [keyed("12", 1), keyed("012", 0), keyed("²", 0), keyed("12", 0), keyed("012", 1)]
        self.assertEqual([(r["group"], r["ordinal"]) for r in sorted(mixed, key=order)],
                         [("012", 0), ("012", 1), ("12", 0), ("12", 1), ("²", 0)])

    def test_a_line_prints_an_integer_ordinal_as_an_integer(self):
        entry = row("9", 6, '{"b":1}')
        # JavaScript prints a whole float as "6", so an ordinal comes back from the HTTP response as a Python int.
        self.assertIn(b'"ordinal":6,', line(json.loads(json.dumps(entry)), entry["body"]))

    def test_only_a_loopback_deployment_is_written_to(self):
        with self.assertRaises(ValueError):
            Client("https://example.convex.site", "x" * 64)
        with self.assertRaises(ValueError):
            Client("http://127.0.0.1:3311", "short")


@unittest.skipUnless(os.getenv("ONCO_EVIDENCE_TEST") == "1", "needs a throwaway local deployment")
class Live(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        saved = json.loads((HERE / ".convex/onco-evidence.json").read_bytes())
        cls.client = Client(saved["site"], saved["token"])
        cls.results = [r for group in json.loads(POOL.read_bytes()).values() for r in group]

    @classmethod
    def tearDownClass(cls):
        cls.client.close()

    def setUp(self):
        self.nonce = secrets.token_hex(4)
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)

    def key(self, i):
        return f"t{self.nonce}/{i}"

    def rows(self, indexes, expected=None, edit=None):
        """Real rows under test keys. `edit` marks a revision in a field every kind of result has."""
        rows = []
        for i in indexes:
            result = dict(self.results[i])
            if edit:
                result["population"] += f" [test revision {edit}]"
            rows.append(dict(kind="paper-result", key=self.key(i), op="put", group="t" + self.nonce, ordinal=i,
                             json=json.dumps(result), expectedHeadRev=(expected or {}).get(i)))
        return rows

    def plan(self, name, rows):
        return changeset(f"cs-test-{self.nonce}-{name}", rows, "0" * 40, "test")

    def land(self, name, rows, **options):
        plan = self.plan(name, rows)
        self.assertTrue(stage(self.client, plan)["ok"])
        return plan["key"], promote(self.client, plan["key"], **options)

    def heads(self, indexes):
        found = self.client("heads", kind="paper-result", keys=[self.key(i) for i in indexes])
        return {i: head and head["rev"] for i, head in zip(indexes, found)}

    def export(self, seq, **options):
        return export(self.client, seq, Path(self.directory.name) / secrets.token_hex(4), **options)

    def test_a_retried_stage_and_a_retried_promotion_write_nothing(self):
        plan = self.plan("base", self.rows(range(9)))
        first = stage(self.client, plan)
        self.assertEqual((first["inserted"], first["existing"]), (9, 0))
        again = stage(self.client, plan)
        self.assertEqual((again["inserted"], again["existing"], again["bodies"]), (0, 9, 0))
        before = self.client("tip")["seq"]
        landed = promote(self.client, plan["key"])
        self.assertEqual((landed["ok"], landed["seq"], landed["written"]), (True, before + 1, 9))
        repeat = promote(self.client, plan["key"])
        self.assertEqual((repeat["seq"], repeat["repeated"]), (before + 1, True))
        self.assertEqual(self.client("tip")["seq"], before + 1)
        self.assertEqual(stage(self.client, plan)["inserted"], 0)
        with self.assertRaisesRegex(Refused, "takes no new rows"):
            self.client("stage", changeset=plan["key"], rows=[dict(self.rows([0])[0], key=self.key("extra"))])
        # The same content landed again changes nothing and takes no sequence number.
        _, same = self.land("same", self.rows(range(9), self.heads(range(9))))
        self.assertEqual((same["written"], self.client("tip")["seq"]), (0, before + 1))

    def test_a_row_the_schema_refuses_stages_nothing(self):
        plan = self.plan("bad", self.rows([0]) + [dict(self.rows([1])[0], json='{"kind":"observed-proportion"}')])
        result = stage(self.client, plan)
        self.assertFalse(result["ok"])
        self.assertEqual([r["key"] for r in result["refused"]], [self.key(1)])
        self.assertEqual(self.client("changeset", key=plan["key"])["rows"], 0)

    def test_an_ordinal_that_is_not_a_whole_number_stages_nothing(self):
        bad = [dict(r, key=self.key(f"o{n}"), ordinal=n) for r, n in zip(self.rows([1, 2, 3]), (1.5, -1, 2 ** 53))]
        plan = self.plan("ordinal", self.rows([0]) + bad)
        result = stage(self.client, plan)
        self.assertFalse(result["ok"])
        self.assertEqual([r["key"] for r in result["refused"]], [r["key"] for r in bad])
        self.assertEqual(self.client("changeset", key=plan["key"])["rows"], 0)

    def test_an_id_less_pool_row_appends_after_the_paper_and_leaves_its_rows_alone(self):
        paper = "t" + self.nonce
        first, second = [{k: v for k, v in self.results[i].items() if k != "id"} for i in (0, 1)]
        self.land("base", [dict(kind="paper-result", key=f"{paper}/@0", op="put", group=paper, ordinal=0,
                                json=json.dumps(first), expectedHeadRev=None)])
        before = self.client("heads", kind="paper-result", keys=[f"{paper}/@0"])[0]
        pool = Path(self.directory.name) / "pool.json"
        pool.write_text(json.dumps({paper: [second]}))
        rows = with_heads(self.client, "paper-result", pool_rows(pool))
        self.assertEqual([(r["key"], r["ordinal"], r["expectedHeadRev"]) for r in rows], [(f"{paper}/@1", 1, None)])
        _, landed = self.land("pool", rows)
        self.assertEqual((landed["ok"], landed["written"]), (True, 1))
        after = self.client("heads", kind="paper-result", keys=[f"{paper}/@0", f"{paper}/@1"])
        self.assertEqual(after[0], before)
        self.assertEqual((after[1]["ordinal"], after[1]["seq"]), (1, landed["seq"]))
        self.assertEqual([h["rev"] for h in self.client("history", kind="paper-result", key=f"{paper}/@0")], [before["rev"]])

    def test_a_second_changeset_on_one_record_is_rejected_with_the_key_named(self):
        self.land("base", self.rows([0, 1]))
        base = self.heads([0, 1])
        a = self.plan("a", self.rows([0], base, "A"))
        b = self.plan("b", self.rows([0, 1], base, "B"))
        self.assertTrue(stage(self.client, a)["ok"] and stage(self.client, b)["ok"])
        self.assertTrue(promote(self.client, a["key"])["ok"])
        after = self.heads([0, 1])
        self.assertNotEqual(after[0], base[0])
        rejected = promote(self.client, b["key"])
        self.assertFalse(rejected["ok"])
        self.assertEqual(rejected["conflicts"], [dict(kind="paper-result", key=self.key(0), expected=base[0], actual=after[0])])
        # Nothing of the rejected changeset landed, not even its row on the record nobody else touched.
        self.assertEqual(self.heads([0, 1]), after)
        self.assertEqual(promote(self.client, b["key"])["conflicts"], rejected["conflicts"])
        history = self.client("history", kind="paper-result", key=self.key(0))
        self.assertEqual([(r["rev"], r["changeset"]) for r in history], [(base[0], self.plan("base", [])["key"]), (after[0], a["key"])])
        self.assertEqual(history[0]["supersededSeq"], history[1]["createdSeq"])

    def test_twenty_racing_promotions_all_land_and_one_of_two_rivals_loses(self):
        self.land("base", self.rows([0]))
        base = self.heads([0])
        plans = [self.plan(f"new{i}", [dict(self.rows([1])[0], key=self.key(f"new{i}"))]) for i in range(20)]
        rivals = [self.plan(f"rival{name}", self.rows([0], base, name)) for name in "ab"]
        for plan in plans + rivals:
            self.assertTrue(stage(self.client, plan)["ok"])
        before = self.client("tip")["seq"]
        with concurrent.futures.ThreadPoolExecutor(max_workers=22) as pool:
            results = list(pool.map(lambda plan: promote(self.client, plan["key"]), plans + rivals))
        # Every independent edit survives, each at its own sequence, with no gap.
        landed = [r["seq"] for r in results if r["ok"]]
        self.assertEqual(sorted(landed), list(range(before + 1, before + 22)))
        self.assertTrue(all(r["ok"] for r in results[:20]))
        lost = [r for r in results[20:] if not r["ok"]]
        self.assertEqual(len(lost), 1)
        self.assertEqual([c["key"] for c in lost[0]["conflicts"]], [self.key(0)])
        self.assertEqual(self.client("tip")["seq"], before + 21)

    def test_a_promotion_killed_halfway_leaves_the_last_sequence_readable(self):
        self.land("base", self.rows(range(9)))
        seq = self.client("tip")["seq"]
        before = self.export(seq)
        plan = self.plan("big", self.rows(range(9), self.heads(range(9)), "chunked"))
        self.assertTrue(stage(self.client, plan)["ok"])
        # Stop after the first page that wrote rows, as a crashed driver would.
        stopped = promote(self.client, plan["key"], chunk=4, after_call=lambda r: not r["written"])
        self.assertTrue(stopped["stopped"] and stopped["written"] == 4)
        tip = self.client("tip")
        self.assertEqual((tip["seq"], tip["inFlight"]), (seq, plan["key"]))
        self.assertEqual(self.export(seq), before)
        with self.assertRaisesRegex(Refused, "not committed"):
            self.client("page", kind="paper-result", seq=seq + 1, paginationOpts=dict(numItems=5, cursor=None))
        other = self.plan("other", [dict(self.rows([0])[0], key=self.key("other"))])
        self.assertTrue(stage(self.client, other)["ok"])
        self.assertEqual(promote(self.client, other["key"])["blockedBy"], plan["key"])
        done = promote(self.client, plan["key"], chunk=4)
        self.assertEqual((done["ok"], done["seq"], done["written"]), (True, seq + 1, 9))
        self.assertEqual(self.client("tip"), dict(tip, seq=seq + 1, inFlight=None))
        self.assertEqual(self.export(seq), before)
        self.assertNotEqual(self.export(seq + 1), before)
        self.assertEqual(promote(self.client, other["key"])["seq"], seq + 2)

    def test_an_edition_is_pinned_while_publication_moves_under_the_export(self):
        self.land("base", self.rows(range(9)))
        seq = self.client("tip")["seq"]
        first = cut(self.client, Path(self.directory.name) / "first", publish=True)
        self.assertEqual((first["seq"], self.client("published")["seq"]), (seq, seq))

        def move():
            self.land("revise", self.rows([2, 3], self.heads([2, 3]), "mid-export"))
            later = cut(self.client, Path(self.directory.name) / "later", publish=True)
            self.assertEqual(later["seq"], seq + 1)
        # Pages of three rows, so the promotion and the new publication land between two pages.
        during = self.export(seq, page=3, between_pages=move)
        self.assertEqual(self.client("published")["seq"], seq + 1)
        self.assertEqual(during, first["manifestSha256"])
        self.assertNotEqual(self.export(seq + 1), during)
        with self.assertRaisesRegex(Refused, "another hash"):
            self.client("record", seq=seq, manifestSha256="0" * 64, contentSha256="0" * 64, rows=1, bytes=1)
        # Rolling back is publishing the earlier edition again.
        self.client("publish", seq=seq, manifestSha256=during)
        self.assertEqual(self.client("published")["manifestSha256"], during)


if __name__ == "__main__":
    unittest.main()
