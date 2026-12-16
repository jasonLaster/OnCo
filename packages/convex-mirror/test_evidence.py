"""python3 -m unittest discover -s packages/convex-mirror -p "test_evidence.py"

The Live tests need a throwaway local deployment (they add rows): set ONCO_EVIDENCE_TEST=1 after
`evidence.py enable-local`. Without it they are skipped and only the file format is tested.

The Recovery tests need a second one, empty, to restore into: save its site and tokens at
`.convex/onco-evidence-restore.json` (`ONCO_EVIDENCE_SITE=... evidence.py --config THAT tokens`). The drill
fills it, so it runs once a wipe; on a target that holds records it is skipped and says so.
"""
import concurrent.futures
import gzip
import json
import os
from pathlib import Path
import random
import re
import secrets
import tempfile
import unittest

from evidence import (COLLECTIONS, DUMP, Client, Refused, body_lines, changeset, compare, compare_dump, cut, dump_rows, edition_rows,
                      export, focus, groups, line, materialise, materialise_graph, order, plan_shadow, pool_rows, promote,
                      publish, raw_rows, read_manifest, render, result_key, review, sha, stage, with_heads)

from shadow_sync import clients, restore

HERE = Path(__file__).resolve().parent
RESTORE = HERE / ".convex/onco-evidence-restore.json"
POOL = HERE.parent.parent / "src/data/paper-results-fulltext-pool373-w52-2026-12.json"


class Fake:
    """Serves revisions in a different order for every export, as nothing promises an order."""

    def __init__(self, rows):
        self.rows = random.sample(rows, len(rows))

    def __call__(self, op, **args):
        if op == "kinds":
            return sorted({row.get("kind", "paper-result") for row in self.rows})
        if op == "page":
            start = int(args["paginationOpts"]["cursor"] or 0)
            rows = [row for row in self.rows if row.get("kind", "paper-result") == args["kind"]]
            return dict(rows=[{k: v for k, v in row.items() if k not in ("body", "kind")} for row in rows[start:start + 2]],
                        isDone=start + 2 >= len(rows), continueCursor=str(start + 2))
        if op == "bodies":
            return [next(row["body"] for row in self.rows if row["rev"] == rev) for rev in args["revs"]]
        raise AssertionError(op)


def row(group, ordinal, body, key=None, **extra):
    return dict(key=key or f"{group}/@{ordinal}", group=group, ordinal=ordinal, seq=1, body=body, bytes=len(body.encode()),
                rev=sha(body.encode()), **extra)


class Deployment:
    """The reads a plan makes, answered from a dictionary of live heads: {key: (rev, group, ordinal)}."""

    def __init__(self, heads):
        self.heads, self.asked = heads, []

    def __call__(self, op, **args):
        if op == "heads":
            self.asked.extend(args["keys"])
            found = [self.heads.get(key) for key in args["keys"]]
            return [head and dict(rev=head[0], seq=1, ordinal=head[2]) for head in found]
        if op == "group":
            held = [dict(key=key, rev=rev, ordinal=ordinal) for key, (rev, group, ordinal) in self.heads.items()
                    if group == args["group"]]
            return sorted(held, key=lambda head: head["ordinal"])
        if op == "revs":
            return [sha(text.encode()) for text in args["rows"]]
        if op == "live":
            keys = sorted(self.heads)
            start = int(args["paginationOpts"]["cursor"] or 0)
            rows = [dict(key=key, rev=self.heads[key][0], group=self.heads[key][1], ordinal=self.heads[key][2])
                    for key in keys[start:start + 2]]
            return dict(rows=rows, isDone=start + 2 >= len(keys), continueCursor=str(start + 2))
        raise AssertionError(op)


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

    def plan_pool(self, client, pool):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "pool.json"
            path.write_text(json.dumps(pool))
            return with_heads(client, "paper-result", pool_rows(path))

    def test_an_id_less_pool_row_appends_instead_of_taking_a_record_at_its_file_position(self):
        # Paper 7 holds rows up to ordinal 5, one of them at 7/@0, and a record 7/g at ordinal 2.
        client = Deployment({"7/@0": ("r0", "7", 0), "7/g": ("rg", "7", 2), "7/@5": ("r5", "7", 5)})
        rows = self.plan_pool(client, {"7": [{"a": 1}, {"id": "g", "a": 2}, {"a": 3}], "8": [{"a": 4}]})
        found = [(r["key"], r["ordinal"], r["expectedHeadRev"], r.get("expectedTail", "-")) for r in rows]
        # A row that appends names the last place it saw in its paper; a row that keeps its record's place does not.
        self.assertEqual(found, [("7/@6", 6, None, 5), ("7/g", 2, "rg", "-"), ("7/@7", 7, None, 5), ("8/@0", 0, None, None)])
        self.assertEqual(client.asked, ["7/g"])
        self.assertFalse(any("append" in r for r in rows))

    def test_planning_a_landed_pool_again_names_the_records_the_paper_already_holds(self):
        def rev(body):
            return sha(json.dumps(body, separators=(",", ":")).encode())
        # The paper holds the body {"a":1} twice and {"a":3} once, all without ids.
        client = Deployment({"7/@0": (rev({"a": 1}), "7", 0), "7/@1": (rev({"a": 1}), "7", 1), "7/@2": (rev({"a": 3}), "7", 2)})
        rows = self.plan_pool(client, {"7": [{"a": 1}, {"a": 1}, {"a": 1}, {"a": 3}, {"a": 9}]})
        found = [(r["key"], r["ordinal"], r["expectedHeadRev"] is not None, r.get("expectedTail", "-")) for r in rows]
        # Each body the paper holds is matched once, in order. The third {"a":1} and the new body are appended.
        self.assertEqual(found, [("7/@0", 0, True, "-"), ("7/@1", 1, True, "-"), ("7/@3", 3, False, 2), ("7/@2", 2, True, "-"),
                                 ("7/@4", 4, False, 2)])
        self.assertEqual([r["expectedHeadRev"] for r in rows[:2]], [rev({"a": 1})] * 2)

    def test_a_shadow_plan_stages_what_changed_and_retires_what_the_dump_no_longer_holds(self):
        def put(key, group, ordinal, body):
            return dict(kind="claim", key=key, op="put", group=group, ordinal=ordinal, rev=sha(body.encode()), json=body)
        live = {"s/kept": (sha(b'{"a":1}'), "s", 0), "s/edited": (sha(b'{"a":2}'), "s", 1), "s/moved": (sha(b'{"a":3}'), "s", 2),
                "s/gone": (sha(b'{"a":4}'), "s", 3), "t/other": (sha(b'{"a":5}'), "t", 0)}
        dump = [put("s/kept", "s", 0, '{"a":1}'), put("s/edited", "s", 1, '{"a":22}'), put("s/moved", "s", 5, '{"a":3}'),
                put("s/new", "s", 6, '{"a":6}'), put("t/other", "t", 0, '{"a":5}')]
        rows, counts = plan_shadow(Deployment(live), ["claim"], dump)
        self.assertEqual([(r["key"], r["op"], r["expectedHeadRev"]) for r in rows],
                         [("s/edited", "put", live["s/edited"][0]), ("s/moved", "put", live["s/moved"][0]), ("s/new", "put", None),
                          ("s/gone", "retire", live["s/gone"][0])])
        self.assertEqual(counts, dict(claim=dict(dump=5, live=5, put=3, retire=1, unchanged=2)))
        self.assertNotIn("json", rows[3])
        # A dump of one group retires nothing outside it, and a dump is refused if it names a record twice.
        partial, _ = plan_shadow(Deployment(live), ["claim"], dump[4:], groups={"t"})
        self.assertEqual(partial, [])
        with self.assertRaisesRegex(ValueError, "twice"):
            plan_shadow(Deployment(live), ["claim"], dump + dump[:1])
        with self.assertRaisesRegex(ValueError, "does not declare"):
            plan_shadow(Deployment(live), ["cohort"], dump)

    def test_a_dump_is_read_with_its_kinds_and_an_edition_is_compared_with_it(self):
        rows = [dict(row("s", 1, '{"id":"b"}', "s/b", graphId="b"), kind="claim"), dict(row("s", 0, '{"n":1e-7}', "s/a"), kind="claim"),
                dict(row("", 0, '{"collections":["claims"]}', "s"), kind="slice")]
        with tempfile.TemporaryDirectory() as directory:
            def write(lines):
                with gzip.open(Path(directory) / "dump.tsv.gz", "wt", encoding="utf-8", newline="\n") as f:
                    f.write(DUMP + "\tclaim,slice,cohort\n")
                    f.writelines("\t".join(map(str, line)) + "\n" for line in lines)
                return Path(directory) / "dump.tsv.gz"
            lines = [[r["kind"], r["group"], r["ordinal"], r["key"], r.get("graphId", ""), r["rev"], r["body"]] for r in rows]
            kinds, read = dump_rows(write(lines))
            self.assertEqual(kinds, ["claim", "slice", "cohort"])
            self.assertEqual(read[0], dict(kind="claim", key="s/b", op="put", group="s", ordinal=1, graphId="b",
                                           rev=rows[0]["rev"], json='{"id":"b"}'))
            self.assertNotIn("group", read[2])
            export(Fake([dict(r, group=r["group"] or None) for r in rows]), 1, Path(directory) / "edition")
            self.assertTrue(compare_dump(Path(directory) / "edition", write(lines))["match"])
            lines[1][2] = 7
            result = compare_dump(Path(directory) / "edition", write(lines))
            self.assertEqual((result["match"], result["differing"], result["first"]), (False, 1, ["claim s/a"]))
            result = compare_dump(Path(directory) / "edition", write(lines[1:]))
            self.assertEqual((result["match"], result["extra"]), (False, 1))

    def test_the_graph_is_materialised_slice_by_slice_in_registry_order(self):
        def member(kind, group, ordinal, body):
            return dict(row(group, ordinal, body, f"{group}/{ordinal}"), kind=kind)
        rows = [dict(row(None, 1, '{"collections":["claims","defeaters"]}', "alpha"), kind="slice"),
                dict(row(None, 0, '{"collections":["defeaters","claims"]}', "zeta"), kind="slice"),
                member("claim", "alpha", 1, '{"id":"a2"}'), member("claim", "alpha", 0, '{"id":"a1","n":1e-7}'),
                member("claim", "zeta", 0, '{"id":"z1"}'), member("defeater", "zeta", 0, '{"id":"d1"}'),
                dict(row(None, 0, '{"trial":"t"}', "t/c"), kind="cohort-protocol")]
        with tempfile.TemporaryDirectory() as directory:
            export(Fake(rows), 1, Path(directory) / "e")
            result = materialise_graph(Path(directory) / "e", Path(directory) / "graph.json")
            text = (Path(directory) / "graph.json").read_text()
            self.assertEqual(text, '{"cohortProtocols":[{"trial":"t"}],"slices":[["zeta",{"defeaters":[{"id":"d1"}],"claims":[{"id":"z1"}]}],'
                                   '["alpha",{"claims":[{"id":"a1","n":1e-7},{"id":"a2"}],"defeaters":[]}]]}')
            self.assertEqual((result["slices"], result["members"], result["cohortProtocols"]), (2, 4, 1))
            export(Fake(rows + [member("claim", "unlisted", 0, '{"id":"u"}')]), 1, Path(directory) / "orphan")
            with self.assertRaisesRegex(ValueError, "claim unlisted"):
                materialise_graph(Path(directory) / "orphan", Path(directory) / "graph.json")

    def test_staging_sends_no_revision_and_checks_the_one_a_plan_names(self):
        sent = []

        def client(op, **args):
            sent.append((op, args))
            if op == "stage":
                return dict(ok=True, inserted=1, existing=0, bodies=1, reported=0, checkMs=0, cpuMs=0, revs=["server"])
            return dict(state="sealed")
        plan = changeset("cs-x", [dict(kind="claim", key="k", op="put", json="{}", expectedHeadRev=None, rev="server")], "0" * 40)
        self.assertTrue(stage(client, plan)["ok"])
        self.assertNotIn("rev", sent[1][1]["rows"][0])
        plan["rows"][0]["rev"] = "other"
        with self.assertRaisesRegex(ValueError, "the server"):
            stage(client, plan)
        # A plan that changes nothing opens no changeset.
        sent.clear()
        self.assertEqual(stage(client, changeset("cs-y", [], "0" * 40))["state"], "empty")
        self.assertEqual(sent, [])

    def test_a_changeset_reads_as_a_receipt_and_a_diff_for_each_record(self):
        old, new = '{"hr":0.71,"n":1e-7,"population":"All randomised","tags":["a"]}', '{"hr":0.68,"n":1e-7,"population":"All randomised","tags":["a","b"]}'
        bodies = {sha(text.encode()): text for text in (old, new, '{"id":"x"}')}
        o, n, x = bodies
        def staged(key, op, rev=None, before=None, landed=None, **place):
            return dict(kind="paper-result", key=key, op=op, rev=rev, bytes=1, expectedHeadRev=before and before["rev"],
                        landedSeq=landed, before=before, **place)
        was = dict(op="put", rev=o, group="7", ordinal=0, changeset="cs-first", author="pool", seq=3)
        rows = [staged("7/a", "put", n, was, 9, group="7", ordinal=0), staged("7/b", "put", x, None, 9, group="7", ordinal=1),
                staged("7/c", "retire", None, dict(was, rev=x), 9), staged("7/d", "put", o, dict(was, ordinal=4), 9, group="7", ordinal=5),
                staged("7/e", "put", o, was, None, group="7", ordinal=0)]
        receipt = dict(key="cs-second", author="reviewer", schemaGitSha="f" * 40, state="promoted", rows=5, invalid=0,
                       promotedSeq=9, written=4)
        text = render(receipt, rows, bodies)
        self.assertIn("state      promoted at sequence 9 (4 of 5 rows written)", text)
        self.assertIn("rows       5: 1 added, 1 changed, 1 moved, 1 retired, 1 unchanged", text)
        self.assertIn(f"change paper-result 7/a  [{o[:12]} -> {n[:12]}]  landed at sequence 9", text)
        self.assertIn("  replaces the revision of cs-first by pool at sequence 3", text)
        # Only what differs is marked, and a number is printed as the body holds it.
        self.assertIn('  - "hr": 0.71,\n  + "hr": 0.68,\n    "n": 1e-7,', text)
        self.assertIn('  +  "b"', text)
        self.assertNotIn('- "population"', text)
        self.assertIn(f"add paper-result 7/b  [nothing -> {x[:12]}]", text)
        self.assertIn('  +{\n  + "id": "x"\n  +}', text)
        self.assertIn(f"retire paper-result 7/c  [{x[:12]} -> nothing]", text)
        self.assertIn("move paper-result 7/d", text)
        self.assertIn("  @ ordinal: 4 -> 5", text)
        self.assertNotIn("7/e", text)
        self.assertEqual(body_lines('{"a":[1.50,{"b":null}],"c":{}}'), ["{", ' "a": [', "  1.50,", "  {", '   "b": null', "  }", " ],", ' "c": {}', "}"])
        brief = render(dict(receipt, state="conflicted", conflictCount=1, conflicts=[
            dict(kind="paper-result", key="7/z", expected=None, actual=None, expectedTail=4, actualTail=5)]), rows, bodies, stat=True)
        self.assertIn("state      conflicted (1 conflicts, nothing landed)", brief)
        self.assertIn("conflict   paper-result 7/z: expected nothing, found nothing; expected the group to end at 4, found 5", brief)
        self.assertNotIn("7/a", brief)
        self.assertIn("... and 3 more records", render(receipt, rows, bodies, limit=1))

    def test_a_long_changed_line_is_cut_down_to_what_changed(self):
        shared, end = "word " * 80, " and a long tail that both share" * 5
        lines = ["@@ -1,3 +1,3 @@", " {", f'- "statement": "{shared}ratio 0.44{end}",', f'+ "statement": "{shared}ratio 0.47{end}",', " }"]
        cut = focus(lines)
        self.assertEqual((cut[0], cut[1], cut[4]), (lines[0], lines[1], lines[4]))
        self.assertTrue(cut[2].startswith('- "statement": …') and cut[2].endswith("…") and "ratio 0.44 and a long tail" in cut[2])
        self.assertTrue(cut[3].startswith('+ "statement": …') and "ratio 0.47 and a long tail" in cut[3])
        self.assertLess(len(cut[2]), 160)
        # Short lines, and a removal that is not paired with one addition, are left whole.
        short = ["- a", "+ b"]
        self.assertEqual(focus(short), short)
        block = ["-" + "x" * 300, "-" + "y" * 300, "+" + "x" * 299 + "z"]
        self.assertEqual(focus(block), block)

    def test_the_driver_and_the_deployment_name_a_slices_collections_alike(self):
        text = (HERE / "convex/lib/collections.js").read_text()
        self.assertEqual(dict(re.findall(r'(\w+): "([\w-]+)"', text)), COLLECTIONS)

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
        cls.site, cls.tokens = saved["site"], saved.get("tokens")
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

    def test_publication_moves_forward_and_a_late_retry_cannot_take_it_back(self):
        self.land("base", self.rows(range(3)))
        older = cut(self.client, Path(self.directory.name) / "older", publish=True)
        self.assertEqual(older["publication"]["published"], older["seq"])
        self.land("revise", self.rows([0], self.heads([0]), "newer"))
        newer = cut(self.client, Path(self.directory.name) / "newer", publish=True)
        self.assertEqual(newer["publication"], dict(ok=True, moved=True, previous=older["seq"], published=newer["seq"]))
        # The first `publish`, arriving again after the second: refused, and the pointer stays.
        retry = self.client("publish", seq=older["seq"], manifestSha256=older["manifestSha256"])
        self.assertEqual(retry, dict(ok=False, moved=False, reason="older", published=newer["seq"], requested=older["seq"]))
        self.assertEqual(self.client("published")["seq"], newer["seq"])
        # So is the same call made as a compare-and-set on the pointer its caller saw.
        stale = self.client("publish", seq=older["seq"], manifestSha256=older["manifestSha256"], expected=None)
        self.assertEqual((stale["ok"], stale["reason"], self.client("published")["seq"]), (False, "moved", newer["seq"]))
        self.assertFalse(publish(self.client, older["seq"])["ok"])
        # Publishing what is already published is a no-op, and a forward move from a stale view is refused too.
        self.assertEqual(self.client("publish", seq=newer["seq"], manifestSha256=newer["manifestSha256"]),
                         dict(ok=True, moved=False, previous=newer["seq"], published=newer["seq"]))
        self.land("again", self.rows([1], self.heads([1]), "newest"))
        newest = cut(self.client, Path(self.directory.name) / "newest")
        raced = self.client("publish", seq=newest["seq"], manifestSha256=newest["manifestSha256"], expected=older["seq"])
        self.assertEqual((raced["ok"], raced["reason"], self.client("published")["seq"]), (False, "moved", newer["seq"]))
        # Rolling back is deliberate: it names the pointer it replaces, and says that it is a rollback.
        self.assertEqual(self.client("publish", seq=older["seq"], manifestSha256=older["manifestSha256"], rollback=True)["reason"],
                         "rollback-needs-expected")
        back = publish(self.client, older["seq"], rollback=True)
        self.assertEqual(back, dict(ok=True, moved=True, previous=newer["seq"], published=older["seq"]))
        self.assertEqual(self.client("published")["manifestSha256"], older["manifestSha256"])

    def pool(self, paper, results):
        path = Path(self.directory.name) / f"pool-{secrets.token_hex(4)}.json"
        path.write_text(json.dumps({paper: results}))
        return with_heads(self.client, "paper-result", pool_rows(path))

    def held(self, paper):
        return self.client("group", kind="paper-result", group=paper)

    def test_two_changesets_appending_to_one_paper_cannot_take_the_same_position(self):
        paper = "t" + self.nonce
        result = lambda i: dict(self.results[i], id=f"{paper}-r{i}")
        self.land("base", self.pool(paper, [result(0), result(1)]))
        # Two pools planned from the same tail, each adding one row with an id of its own.
        plans = []
        for name, i in (("a", 2), ("b", 3)):
            rows = self.pool(paper, [result(i)])
            self.assertEqual([(r["ordinal"], r["expectedTail"], r["expectedHeadRev"]) for r in rows], [(2, 1, None)])
            plans.append(self.plan(name, rows))
            self.assertTrue(stage(self.client, plans[-1])["ok"])
        self.assertTrue(promote(self.client, plans[0]["key"])["ok"])
        lost = promote(self.client, plans[1]["key"])
        self.assertFalse(lost["ok"])
        self.assertEqual(lost["conflicts"], [dict(kind="paper-result", key=f"{paper}/{paper}-r3", expected=None, actual=None,
                                                  expectedTail=1, actualTail=2)])
        self.assertEqual([(h["key"], h["ordinal"]) for h in self.held(paper)],
                         [(f"{paper}/{paper}-r{i}", i) for i in range(3)])
        self.assertIn("expected the group to end at 1, found 2", render(*review(self.client, plans[1]["key"]), stat=True))
        # Planned again, the loser takes the next place.
        rows = self.pool(paper, [result(3)])
        self.assertEqual([(r["ordinal"], r["expectedTail"]) for r in rows], [(3, 2)])
        self.assertTrue(self.land("b-again", rows)[1]["ok"])
        self.assertEqual([h["ordinal"] for h in self.held(paper)], [0, 1, 2, 3])
        # Staging refuses a row that names a tail it does not come after.
        bad = stage(self.client, self.plan("bad", [dict(self.pool(paper, [result(4)])[0], ordinal=2)]))
        self.assertEqual((bad["ok"], bad["refused"][0]["issues"][0][:12]), (False, "expectedTail"))

    def test_eight_racing_appends_to_one_paper_leave_one_row_at_each_position(self):
        paper = "t" + self.nonce
        result = lambda i: dict(self.results[i % 9], id=f"{paper}-r{i}")
        self.land("base", self.pool(paper, [result(0)]))
        plans = [self.plan(f"racer{i}", self.pool(paper, [result(i), result(i + 10)])) for i in range(1, 9)]
        for plan in plans:
            self.assertEqual([(r["ordinal"], r["expectedTail"]) for r in plan["rows"]], [(1, 0), (2, 0)])
            self.assertTrue(stage(self.client, plan)["ok"])
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda plan: promote(self.client, plan["key"]), plans))
        self.assertEqual(sum(1 for r in results if r["ok"]), 1)
        for lost in (r for r in results if not r["ok"]):
            self.assertEqual({(c["expectedTail"], c["actualTail"]) for c in lost["conflicts"]}, {(0, 2)})
        self.assertEqual([h["ordinal"] for h in self.held(paper)], [0, 1, 2])

    def test_planning_a_landed_pool_without_ids_again_under_a_new_key_adds_nothing(self):
        paper = "t" + self.nonce
        bare = [{k: v for k, v in self.results[i].items() if k != "id"} for i in (0, 1, 0, 2)]
        first = self.pool(paper, bare[:3])
        self.assertEqual([r["key"] for r in first], [f"{paper}/@{i}" for i in range(3)])
        self.assertEqual(self.land("first", first)[1]["written"], 3)
        seq, held = self.client("tip")["seq"], self.held(paper)
        # The same file planned again: every row names the record that already holds its body, the two equal ones too.
        again = self.pool(paper, bare[:3])
        self.assertEqual([(r["key"], r["ordinal"], r["expectedHeadRev"], "expectedTail" in r) for r in again],
                         [(h["key"], h["ordinal"], h["rev"], False) for h in held])
        _, landed = self.land("again", again)
        self.assertEqual((landed["ok"], landed["written"], self.client("tip")["seq"]), (True, 0, seq))
        self.assertEqual(self.held(paper), held)
        # A file that holds one row more appends that row and nothing else.
        more = self.pool(paper, bare)
        self.assertEqual([(r["key"], r.get("expectedTail", "-")) for r in more[3:]], [(f"{paper}/@3", 2)])
        self.assertEqual(self.land("more", more)[1]["written"], 1)
        self.assertEqual([h["ordinal"] for h in self.held(paper)], [0, 1, 2, 3])

    def dump(self, indexes, edit=None):
        """Rows as a dump holds them: each with the revision the dump says its body has."""
        rows = [{k: v for k, v in row.items() if k != "expectedHeadRev"} for row in self.rows(indexes, edit=edit)]
        for row, rev in zip(rows, self.client("revs", rows=[row["json"] for row in rows])):
            row["rev"] = rev
        return rows

    def test_a_record_the_dump_no_longer_holds_is_retired_and_leaves_the_next_edition(self):
        group = {"t" + self.nonce}
        first, counts = plan_shadow(self.client, ["paper-result"], self.dump(range(4)), group)
        self.assertEqual((len(first), counts["paper-result"]["put"], counts["paper-result"]["retire"]), (4, 4, 0))
        self.land("first", first)
        before = self.client("tip")["seq"]
        # The same dump again changes nothing, so there is nothing to stage.
        self.assertEqual(plan_shadow(self.client, ["paper-result"], self.dump(range(4)), group)[0], [])
        # The next dump has lost record 2 and changed record 3.
        dump = self.dump([0, 1]) + self.dump([3], edit="second dump")
        rows, counts = plan_shadow(self.client, ["paper-result"], dump, group)
        self.assertEqual([(r["key"], r["op"]) for r in rows], [(self.key(3), "put"), (self.key(2), "retire")])
        self.assertEqual(rows[1]["expectedHeadRev"], self.heads([2])[2])
        _, landed = self.land("second", rows)
        self.assertEqual((landed["ok"], landed["written"], landed["seq"]), (True, 2, before + 1))
        self.assertEqual(self.heads([2]), {2: None})

        def keys(seq):
            directory = Path(self.directory.name) / secrets.token_hex(4)
            export(self.client, seq, directory)
            return {r["key"] for r, _ in edition_rows(directory, "paper-result")} & {self.key(i) for i in range(4)}
        self.assertEqual(keys(before + 1), {self.key(0), self.key(1), self.key(3)})
        # The edition cut before the retirement still holds the record, and its history says who retired it.
        self.assertEqual(keys(before), {self.key(i) for i in range(4)})
        history = self.client("history", kind="paper-result", key=self.key(2))
        self.assertEqual([(r["op"], r["changeset"]) for r in history], [("put", self.plan("first", [])["key"]), ("retire", self.plan("second", [])["key"])])
        # A dump that holds the record again brings it back under the same key.
        back, _ = plan_shadow(self.client, ["paper-result"], self.dump(range(3)) + self.dump([3], edit="second dump"), group)
        self.assertEqual([(r["key"], r["op"], r["expectedHeadRev"]) for r in back], [(self.key(2), "put", None)])
        self.assertTrue(self.land("third", back)[1]["ok"])
        self.assertEqual(keys(before + 2), {self.key(i) for i in range(4)})

    def test_a_changeset_is_reviewed_as_a_diff_beside_its_receipt(self):
        self.land("base", self.rows(range(3)))
        base = self.heads(range(3))
        rows = self.rows([0], base, "reviewed") + self.rows([1], base) + self.rows([3]) + [
            dict(kind="paper-result", key=self.key(2), op="retire", expectedHeadRev=base[2])]
        plan = self.plan("review", rows)
        self.assertTrue(stage(self.client, plan)["ok"])
        staged = render(*review(self.client, plan["key"]))
        population = json.dumps(self.results[0]["population"], ensure_ascii=False)
        self.assertIn("state      sealed", staged)
        self.assertIn("rows       4: 1 added, 1 changed, 1 retired, 1 unchanged", staged)
        self.assertIn(f"change paper-result {self.key(0)}  [{base[0][:12]} -> ", staged)
        self.assertIn(f'  - "population": {population}', staged)
        self.assertIn(f'  + "population": {population[:-1]} [test revision reviewed]"', staged)
        self.assertIn(f"  replaces the revision of {self.plan('base', [])['key']} by test at sequence", staged)
        self.assertIn(f"add paper-result {self.key(3)}  [nothing -> ", staged)
        self.assertIn(f"retire paper-result {self.key(2)}  [{base[2][:12]} -> nothing]  staged", staged)
        self.assertNotIn(self.key(1), staged)
        landed = promote(self.client, plan["key"])
        after = render(*review(self.client, plan["key"]))
        self.assertIn(f"state      promoted at sequence {landed['seq']} (3 of 4 rows written)", after)
        self.assertEqual(after.count(f"landed at sequence {landed['seq']}"), 3)
        # A later changeset on the same record does not move the diff of this one.
        self.land("later", self.rows([0], self.heads([0]), "later still"))
        self.assertEqual(render(*review(self.client, plan["key"])), after)
        self.assertEqual(after.split("\n", 4)[4], staged.replace("  staged", f"  landed at sequence {landed['seq']}").split("\n", 4)[4])

    def test_the_argument_graph_kinds_are_checked_by_their_own_schemas(self):
        slice_ = "t" + self.nonce
        defeater = dict(id="d-" + self.nonce, target=dict(claim="some-claim"), kind="undercutting", statement="The trial was open label.",
                        basis=dict(claim="another-claim"), status="residual")

        def member(kind, name, body, ordinal=0, **place):
            return dict(kind=kind, key=f"{slice_}/{name}", op="put", ordinal=ordinal, json=json.dumps(body), expectedHeadRev=None, **place)
        good = [member("defeater", "d", defeater, group=slice_), member("consumer", "c", dict(tool="a-tool", card="a-card", claims=["some-claim"]), group=slice_),
                member("slice", "s", dict(collections=["claims", "defeaters", "consumers"]))]
        self.assertEqual(self.land("graph", good)[1]["written"], 3)
        for bad, issue in ((member("defeater", "x", dict(defeater, status="resolved"), group=slice_), "A resolved defeater says what resolved it"),
                           (member("consumer", "x", dict(tool="a-tool", card="a-card", claims=[]), group=slice_), "claims"),
                           (member("claim", "x", dict(id="x", statement="No situation."), group=slice_), "kind"),
                           (member("slice", "x", dict(collections=["claims", "claims"])), "named once"),
                           (member("cohort-protocol", "x", dict(trial="t", cohorts=["c"], envelope=dict(ageMin=80, ageMax=70, sources=[]))), "envelope")):
            result = stage(self.client, self.plan("bad-" + secrets.token_hex(3), [bad]))
            self.assertFalse(result["ok"], bad)
            self.assertIn(issue, " ".join(result["refused"][0]["issues"]))
        with self.assertRaisesRegex(Refused, "Unknown kind"):
            stage(self.client, self.plan("unknown", [member("theorem", "x", {})]))

    def test_a_token_opens_only_the_operations_of_its_scope(self):
        if not self.tokens:
            self.skipTest("the deployment has no scoped tokens: evidence.py tokens, then set ONCO_EVIDENCE_TOKENS")
        author, promoter, exporter = (Client(self.site, self.tokens[scope]) for scope in ("stage", "promote", "export"))
        for client in (author, promoter, exporter):
            self.addCleanup(client.close)
        page = dict(kind="paper-result", seq=0, paginationOpts=dict(numItems=1, cursor=None))
        plan = self.plan("scoped", self.rows([0]))

        def refused(client, scope, op, **args):
            with self.assertRaisesRegex(Refused, f'{op}: HTTP 403 .*"needs":\\[[^\\]]*"{scope}"'):
                client(op, **args)
        # An author plans, stages and seals, and can neither promote nor read the corpus.
        self.assertTrue(stage(author, plan)["ok"])
        self.assertEqual(author("heads", kind="paper-result", keys=[self.key(0)]), [None])
        refused(author, "promote", "promote", changeset=plan["key"])
        refused(author, "export", "page", **page)
        refused(author, "export", "kinds")
        refused(author, "export", "bodies", revs=[])
        refused(author, "export", "record", seq=0, manifestSha256="0" * 64, contentSha256="0" * 64, rows=0, bytes=0)
        self.assertEqual(self.client("changeset", key=plan["key"])["state"], "sealed")
        # An exporter reads everything and can change no record.
        self.assertEqual(exporter("page", **page)["rows"], [])
        self.assertEqual(exporter("changeset", key=plan["key"])["rows"], 1)
        refused(exporter, "stage", "open", key=plan["key"] + "-x", author="test", schemaGitSha="0" * 40)
        refused(exporter, "stage", "stage", changeset=plan["key"], rows=[])
        refused(exporter, "stage", "seal", changeset=plan["key"], rows=1)
        refused(exporter, "promote", "promote", changeset=plan["key"])
        self.assertEqual(self.heads([0]), {0: None})
        # A promoter promotes what an author sealed, and can neither stage nor export nor roll publication back.
        refused(promoter, "stage", "stage", changeset=plan["key"], rows=[])
        refused(promoter, "export", "page", **page)
        self.assertTrue(promote(promoter, plan["key"])["ok"])
        edition = cut(exporter, Path(self.directory.name) / "scoped")
        moved = promoter("publish", seq=edition["seq"], manifestSha256=edition["manifestSha256"])
        self.assertTrue(moved["ok"])
        for client in (author, promoter, exporter):
            refused(client, "admin", "publish", seq=edition["seq"], manifestSha256=edition["manifestSha256"], rollback=True,
                    expected=edition["seq"])
            refused(client, "admin", "validate", rows=[])
        refused(author, "promote", "publish", seq=edition["seq"], manifestSha256=edition["manifestSha256"])
        # A token the deployment does not know opens nothing, whatever it asks for, and neither does no token.
        known = self.tokens["stage"]
        for token in ("0" * 64, known[:-1] + ("1" if known[-1] == "0" else "0")):
            stranger = Client(self.site, token)
            self.addCleanup(stranger.close)
            with self.assertRaisesRegex(Refused, "HTTP 401"):
                stranger("tip")
        with self.assertRaisesRegex(Refused, "HTTP 400"):
            self.client("everything")


@unittest.skipUnless(os.getenv("ONCO_EVIDENCE_TEST") == "1", "needs a throwaway local deployment")
class Recovery(unittest.TestCase):
    """The recovery drill: an edition exported from one deployment, restored into another that holds nothing."""

    @classmethod
    def setUpClass(cls):
        cls.source = clients(json.loads((HERE / ".convex/onco-evidence.json").read_bytes()))
        cls.saved = json.loads(RESTORE.read_bytes()) if RESTORE.exists() else None
        cls.target = clients(cls.saved) if cls.saved else {}
        cls.results = [r for group in json.loads(POOL.read_bytes()).values() for r in group]

    @classmethod
    def tearDownClass(cls):
        for client in [*cls.source.values(), *cls.target.values()]:
            client.close()

    def setUp(self):
        self.nonce = secrets.token_hex(4)
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.out = Path(self.directory.name)

    def land(self, name, rows):
        plan = changeset(f"cs-test-{self.nonce}-{name}", rows, "0" * 40, "test")
        self.assertTrue(stage(self.source["stage"], plan)["ok"])
        self.assertTrue(promote(self.source["promote"], plan["key"])["ok"])

    def source_edition(self):
        """Records of four kinds, landed in the source in two changesets so that its edition holds rows written
        at two sequences, one of them replaced and one retired. Returns the group they are in and the cut."""
        group = "r" + self.nonce

        def put(kind, key, body, ordinal, expected=None, **place):
            return dict(kind=kind, key=key, op="put", ordinal=ordinal, json=json.dumps(body), expectedHeadRev=expected, **place)
        defeater = dict(id="d-" + self.nonce, target=dict(claim="some-claim"), kind="undercutting", statement="The trial was open label.",
                        basis=dict(claim="another-claim"), status="residual")
        self.land("first", [put("paper-result", f"{group}/{i}", self.results[i], i, group=group) for i in range(6)] + [
            put("defeater", f"{group}/d", defeater, 0, group=group),
            put("consumer", f"{group}/c", dict(tool="a-tool", card="a-card", claims=["some-claim"]), 0, group=group),
            put("slice", group, dict(collections=["defeaters", "consumers"]), 0)])
        held = [head["rev"] for head in self.source["stage"]("heads", kind="paper-result", keys=[f"{group}/0", f"{group}/5"])]
        edited = dict(self.results[0], population=self.results[0]["population"] + " [second sequence]")
        self.land("second", [put("paper-result", f"{group}/0", edited, 0, held[0], group=group),
                             dict(kind="paper-result", key=f"{group}/5", op="retire", expectedHeadRev=held[1])])
        return group, cut(self.source["export"], self.out / "source")

    def test_an_edition_restored_into_an_empty_deployment_is_the_same_corpus(self):
        if not self.target:
            self.skipTest("no restore target: save a second, empty deployment's site and tokens at .convex/onco-evidence-restore.json")
        if self.target["export"]("tip")["seq"] or self.target["export"]("kinds"):
            self.skipTest("the restore target holds records already: the drill runs once a wipe")
        group, edition = self.source_edition()
        directory = self.out / "source/a"
        receipt = restore(self.target, directory, self.out / "restored", "0" * 40, HERE.parent.parent, keep=True)
        self.assertTrue(receipt["ok"], receipt.get("stopped"))
        # Every record, in every kind: the same key, group, place and revision, and so the same bytes.
        checked = receipt["verify"]
        self.assertEqual([checked[k] for k in ("sourceRows", "restoredRows", "missing", "extra", "differing", "match")],
                         [edition["rows"], edition["rows"], 0, 0, 0, True])
        self.assertEqual({kind: (found["source"], found["restored"], found["sameBytesButSequence"]) for kind, found in checked["kinds"].items()},
                         {f["kind"]: (f["rows"], f["rows"], True) for f in edition["files"]})
        self.assertGreaterEqual(set(checked["kinds"]), {"paper-result", "defeater", "consumer", "slice"})
        self.assertEqual((receipt["source"]["contentSha256"], receipt["edition"]["contentSha256"], receipt["source"]["manifestSha256"]),
                         (edition["contentSha256"], edition["contentSha256"], edition["manifestSha256"]))
        self.assertEqual((receipt["changeset"]["written"], receipt["changeset"]["repeat"]), (edition["rows"], False))
        self.assertTrue(all(file["sameAsSource"] for file in receipt["materialised"].values()), receipt["materialised"])
        # It is published there, as the edition it is. The source's rows were written at several sequences and
        # the restored ones at one, which is all that the two manifests differ by.
        published = self.target["export"]("published")
        self.assertEqual((published["seq"], published["contentSha256"], published["rows"]), (receipt["edition"]["seq"], edition["contentSha256"], edition["rows"]))

        def sequences(where):
            return {row["seq"] for row, _ in edition_rows(where, "paper-result") if row.get("group") == group}
        self.assertEqual((len(sequences(directory)), len(sequences(self.out / "restored/edition/a"))), (2, 1))
        self.assertNotEqual(receipt["edition"]["manifestSha256"], edition["manifestSha256"])
        # An edition is what is live, not how it came to be: the record retired in the source is absent, and the
        # one replaced there has a single revision here, written by the restore.
        self.assertEqual(self.target["stage"]("heads", kind="paper-result", keys=[f"{group}/5"]), [None])
        history = self.target["export"]("history", kind="paper-result", key=f"{group}/0")
        self.assertEqual([(r["op"], r["changeset"], r["author"]) for r in history], [("put", receipt["changeset"]["key"], "restore")])
        self.assertEqual(len(self.source["export"]("history", kind="paper-result", key=f"{group}/0")), 2)
        # The restore ran with one token a scope: the token that exported cannot stage, and the one that staged
        # cannot read a body.
        if self.saved.get("tokens"):
            with self.assertRaisesRegex(Refused, 'HTTP 403 .*"needs":\\["stage"'):
                self.target["export"]("open", key="cs-test-" + self.nonce, author="test", schemaGitSha="0" * 40)
            with self.assertRaisesRegex(Refused, 'HTTP 403 .*"needs":\\["export"'):
                self.target["stage"]("bodies", revs=[])
        # Restoring it again changes nothing, and takes no sequence.
        again = restore(self.target, directory, self.out / "again", "0" * 40, HERE.parent.parent)
        self.assertEqual((again["ok"], again["changeset"]["written"], again["changeset"]["repeat"], again["edition"]["seq"]),
                         (True, 0, True, receipt["edition"]["seq"]))
        self.assertEqual(again["edition"]["manifestSha256"], receipt["edition"]["manifestSha256"])
        # Once the target has moved on, the same restore is refused: it would have to retire what it finds.
        extra = changeset(f"cs-test-{self.nonce}-after", [dict(kind="paper-result", key=f"{group}/after", op="put", ordinal=9, group=group,
                                                               json=json.dumps(self.results[1]), expectedHeadRev=None)], "0" * 40, "test")
        self.assertTrue(stage(self.target["stage"], extra)["ok"])
        self.assertTrue(promote(self.target["promote"], extra["key"])["ok"])
        moved = restore(self.target, directory, self.out / "moved", "0" * 40, HERE.parent.parent)
        self.assertEqual(moved["ok"], False)
        self.assertIn("holds other records", moved["stopped"])

    def test_a_restore_refuses_a_deployment_that_holds_records(self):
        _group, edition = self.source_edition()
        before = self.source["export"]("tip")
        receipt = restore(self.source, self.out / "source/a", self.out / "refused", "0" * 40, HERE.parent.parent)
        self.assertEqual((receipt["ok"], receipt["stopped"]), (False, "The deployment is not empty, and this edition was not restored into it"))
        self.assertEqual(self.source["export"]("tip"), before)
        self.assertIsNone(self.source["export"]("changeset", key="cs-restore-" + edition["contentSha256"][:16]))


if __name__ == "__main__":
    unittest.main()
