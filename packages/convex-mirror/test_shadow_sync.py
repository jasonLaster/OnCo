"""python3 -m unittest discover -s packages/convex-mirror -p "test_shadow_sync.py"

A sync and a restore against a deployment held in memory. The same two against real deployments are the
Recovery tests of test_evidence.py.
"""
import gzip
import json
from pathlib import Path
import tempfile
import unittest

from evidence import DUMP, Refused, encode, sha, status
from shadow_sync import compare_editions, dump_delta, edition_puts, plan_key, restore, sync, tally, what

TOP = Path(__file__).resolve().parent.parent.parent
ENVELOPE = ("group", "ordinal", "graphId")


class Memory:
    """A deployment in memory: what convex/changesets.js and convex/editions.js do for one writer, without paging."""

    def __init__(self):
        self.heads, self.revisions, self.stored, self.changesets, self.editions = {}, [], {}, {}, {}
        self.seq, self.published, self.calls, self.asked, self.fail = 0, None, 0, [], None

    def __call__(self, op, **args):
        self.calls += 1
        self.asked.append(op)
        if op == self.fail:
            self.fail = None
            raise Refused(op + ": HTTP 500 the connection dropped")
        return getattr(self, op)(**args)

    def tip(self):
        return dict(seq=self.seq, inFlight=None, published=self.published)

    def kinds(self):
        return sorted({r["kind"] for r in self.revisions})

    def changeset(self, key):
        found = self.changesets.get(key)
        return found and {k: v for k, v in found.items() if k != "staged"}

    def live(self, kind, paginationOpts):
        rows = [dict(key=key, rev=head["rev"], **{f: head[f] for f in ENVELOPE if head.get(f) is not None})
                for (k, key), head in sorted(self.heads.items()) if k == kind and head["op"] == "put"]
        return dict(rows=rows, isDone=True, continueCursor=None)

    def open(self, key, author, schemaGitSha):
        self.changesets.setdefault(key, dict(key=key, author=author, schemaGitSha=schemaGitSha, state="open", rows=0, invalid=0, staged={}))
        return dict(state=self.changesets[key]["state"])

    def stage(self, changeset, rows):
        held, counts, revs = self.changesets[changeset], dict(inserted=0, existing=0, bodies=0), []
        for row in rows:
            row = dict(row)
            text = row.pop("json", None)
            if text is not None:
                body = encode(json.loads(text))
                row.update(rev=sha(body), bytes=len(body))
            revs.append(row.get("rev"))
            name = (row["kind"], row["key"])
            if name in held["staged"]:
                counts["existing"] += 1
                continue
            if held["state"] != "open":
                raise Refused(f"Changeset is {held['state']} and takes no new rows")
            if text is not None and row["rev"] not in self.stored:
                self.stored[row["rev"]] = body.decode()
                counts["bodies"] += 1
            held["staged"][name] = row
            counts["inserted"] += 1
        held["rows"] += counts["inserted"]
        return dict(ok=True, reported=0, checkMs=0.0, cpuMs=0.0, revs=revs, **counts)

    def seal(self, changeset, rows):
        held = self.changesets[changeset]
        assert held["rows"] == rows
        held["state"] = "sealed" if held["state"] == "open" else held["state"]
        return dict(state=held["state"])

    def rev(self, name):
        head = self.heads.get(name)
        return head["rev"] if head and head["op"] == "put" else None

    def promote(self, changeset, chunk):
        held = self.changesets[changeset]
        if held["state"] == "promoted":
            return dict(done=True, ok=True, seq=held["promotedSeq"], written=held["written"], repeated=True)
        conflicts = [dict(kind=kind, key=key) for (kind, key), row in held["staged"].items() if self.rev((kind, key)) != row["expectedHeadRev"]]
        if conflicts:
            held.update(state="conflicted", conflictCount=len(conflicts), conflicts=conflicts)
            return dict(done=True, ok=False, conflictCount=len(conflicts), conflicts=conflicts)
        self.seq += 1
        for name, row in held["staged"].items():
            if name in self.heads:
                self.heads[name]["supersededSeq"] = self.seq
            self.heads[name] = dict(row, createdSeq=self.seq, changeset=changeset, author=held["author"])
            self.revisions.append(self.heads[name])
        held.update(state="promoted", promotedSeq=self.seq, written=len(held["staged"]))
        return dict(done=True, ok=True, seq=self.seq, written=held["written"], ms=0.0)

    def edition(self, seq):
        return self.editions.get(seq)

    def record(self, seq, **hashes):
        if seq in self.editions:
            assert self.editions[seq]["manifestSha256"] == hashes["manifestSha256"]
            return dict(recorded=False)
        self.editions[seq] = dict(seq=seq, **hashes)
        return dict(recorded=True)

    def publish(self, seq, manifestSha256, expected):
        assert self.editions[seq]["manifestSha256"] == manifestSha256
        if expected != self.published or (self.published or 0) > seq:
            return dict(ok=False, moved=False, reason="moved" if expected != self.published else "older", published=self.published, requested=seq)
        previous, self.published = self.published, seq
        return dict(ok=True, moved=previous != seq, previous=previous, published=seq)

    def page(self, kind, seq, paginationOpts):
        rows = [dict(key=r["key"], rev=r["rev"], bytes=r["bytes"], seq=r["createdSeq"], **{f: r[f] for f in ENVELOPE if r.get(f) is not None})
                for r in self.revisions if r["kind"] == kind and r["op"] == "put" and r["createdSeq"] <= seq < r.get("supersededSeq", seq + 1)]
        return dict(rows=rows, isDone=True, continueCursor=None)

    def bodies(self, revs):
        return [self.stored[rev] for rev in revs]

    def review(self, changeset, paginationOpts):
        held, rows = self.changesets[changeset], []
        for (kind, key), row in held["staged"].items():
            history = [r for r in self.revisions if (r["kind"], r["key"]) == (kind, key) and r["createdSeq"] <= held.get("promotedSeq", self.seq)]
            landed = history[-1]["createdSeq"] if history and history[-1]["changeset"] == changeset else None
            before = ([None] + history)[-2 if landed else -1]
            shown = before and before["op"] == "put" and dict(seq=before["createdSeq"], **{f: before[f] for f in ("rev", "changeset", "author", *ENVELOPE) if before.get(f) is not None})
            rows.append(dict(kind=kind, key=key, op=row["op"], rev=row.get("rev"), bytes=row.get("bytes", 0), landedSeq=landed, before=shown or None,
                             **{f: row.get(f) for f in ENVELOPE}))
        return dict(rows=rows, isDone=True, continueCursor=None)


def record(paper, ordinal, body, kind="paper-result", name=None):
    return dict(kind=kind, group=paper, ordinal=ordinal, key=f"{paper}/{name or '@' + str(ordinal)}", graphId=name or "", body=json.dumps(body, separators=(",", ":")))


FIRST = [record("100", 0, dict(id="os", n=1), name="os"), record("100", 1, dict(n=2)), record("200", 0, dict(id="pfs", n=3), name="pfs"),
         record("200", 1, dict(n=4)), record("f.json#100#0", 0, dict(raw=True), kind="raw-result")]
# The next integration: one result edited, one gone, one moved down its paper, one new paper.
SECOND = [FIRST[0], record("100", 1, dict(n=22)), record("200", 0, dict(n=4)), record("300", 0, dict(id="orr", n=5), name="orr")]
SECOND[2]["key"] = "200/@1"


class Sync(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.out, self.deployment = Path(self.directory.name), Memory()

    def dump(self, name, records, kinds="paper-result,raw-result"):
        path = self.out / f"{name}.tsv.gz"
        with gzip.open(path, "wt", encoding="utf-8", newline="\n") as f:
            f.write(f"{DUMP}\t{kinds}\n")
            f.writelines("\t".join([r["kind"], r["group"], str(r["ordinal"]), r["key"], r["graphId"], sha(r["body"].encode()), r["body"]]) + "\n" for r in records)
        return path

    def sync(self, dump, name, deployment=None, commit="c" * 40, **options):
        deployment = deployment or self.deployment
        return sync(dict(stage=deployment, promote=deployment, export=deployment), dump, self.out / name, commit, "5" * 40, TOP, **options)

    def restore(self, source, name, deployment):
        return restore(dict(stage=deployment, promote=deployment, export=deployment), source, self.out / name, "5" * 40, TOP)

    def test_stamp_identifies_the_dump_independently_of_the_schema_checkout(self):
        dump = self.dump("dump", FIRST)
        meta = dict(commit="c" * 40, dirty=False, dumpSha256=sha(dump.read_bytes()))
        (self.out / "git.json").write_bytes(encode(meta))
        for commit in ("c" * 40, None):
            receipt = self.sync(dump, "matched", commit=commit)
            self.assertTrue(receipt["ok"], receipt)
            self.assertEqual((receipt["commit"], receipt["dump"]["commit"], receipt["dump"]["dirty"], receipt["schemaGitSha"]),
                             ("c" * 40, "c" * 40, False, "5" * 40))
            self.assertNotIn("commitMismatchOverridden", receipt)

    def test_wrong_commit_stops_before_even_resuming_a_promotion_unless_overridden(self):
        dump = self.dump("w72-abc.dump", FIRST)
        (self.out / "w72-abc.git.json").write_bytes(encode(dict(commit="a" * 40, dirty=True, dumpSha256=sha(dump.read_bytes()))))
        refused = self.sync(dump, "wrong")
        self.assertFalse(refused["ok"])
        self.assertIn("differs from --commit", refused["stopped"])
        self.assertEqual(self.deployment.asked, [])
        allowed = self.sync(dump, "override", allow_commit_mismatch=True)
        self.assertTrue(allowed["ok"] and allowed["commitMismatchOverridden"])
        self.assertEqual((allowed["commit"], allowed["dump"]["commit"], allowed["dump"]["dirty"]), ("c" * 40, "a" * 40, True))

    def test_override_never_bypasses_the_dump_hash_and_legacy_metadata_still_works(self):
        dump, meta = self.dump("first", FIRST), self.out / "old.json"
        meta.write_bytes(encode(dict(dumpSha256="0" * 64)))
        refused = self.sync(dump, "wrong", git_file=meta, allow_commit_mismatch=True)
        self.assertIn("another dump", refused["stopped"])
        self.assertEqual(self.deployment.asked, [])
        meta.write_bytes(encode(dict(dumpSha256=sha(dump.read_bytes()))))
        receipt = self.sync(dump, "legacy", git_file=meta)
        self.assertTrue(receipt["ok"])
        self.assertNotIn("commit", receipt["dump"])

    def test_previous_checks_the_plan_before_staging_and_the_review_even_without_a_text_diff(self):
        first, second = self.dump("first", FIRST), self.dump("second", SECOND)
        refused = self.sync(second, "wrong", previous=first)
        self.assertFalse(refused["ok"])
        self.assertFalse(refused["deltaCheck"]["baselineMatches"])
        self.assertEqual(self.deployment.changesets, {})
        self.sync(first, "one")
        receipt = self.sync(second, "two", previous=first, diff_rows=0)
        self.assertTrue(receipt["ok"], receipt)
        self.assertIn("skipped", receipt["changeset"]["diff"])
        self.assertEqual(receipt["deltaCheck"], dict(previousSha256=sha(first.read_bytes()), deltaRecords=5, reviewRows=5,
                                                    baselineMatches=True, planEqualsDelta=True, reviewEqualsDelta=True, writtenEqualsDelta=True))
        same = self.sync(second, "again", previous=second)
        self.assertTrue(same["ok"] and same["deltaCheck"]["reviewEqualsDelta"])
        self.assertEqual(same["deltaCheck"]["reviewRows"], 0)

    def test_previous_catches_a_review_with_the_right_counts_but_another_key(self):
        first, second = self.dump("first", FIRST), self.dump("second", SECOND)
        self.sync(first, "one")
        review = self.deployment.review

        def changed_key(**args):
            page = review(**args)
            page["rows"][0]["key"] = "other"
            return page

        self.deployment.review = changed_key
        receipt = self.sync(second, "two", previous=first)
        self.assertFalse(receipt["ok"])
        self.assertFalse(receipt["deltaCheck"]["reviewEqualsDelta"])
        self.assertEqual(self.deployment.published, 1)

    def test_a_sync_makes_the_deployment_hold_the_dump_and_a_second_run_writes_nothing(self):
        dump = self.dump("first", FIRST)
        receipt = self.sync(dump, "one")
        self.assertTrue(receipt["ok"], receipt)
        self.assertEqual(receipt, json.loads((self.out / "one/receipt.json").read_bytes()))
        self.assertEqual((receipt["commit"], receipt["dump"]["rows"], receipt["dump"]["sha256"]), ("c" * 40, 5, sha(dump.read_bytes())))
        made = receipt["changeset"]
        self.assertEqual((made["rows"], made["written"], made["seq"], made["puts"], made["retirements"], made["unchanged"]), (5, 5, 1, 5, 0, 0))
        self.assertEqual(made["does"]["all"], dict(added=5, changed=0, moved=0, retired=0))
        self.assertEqual(made["does"]["raw-result"]["added"], 1)
        self.assertEqual((receipt["edition"]["seq"], receipt["edition"]["rows"], receipt["edition"]["recorded"]), (1, 5, True))
        self.assertEqual(receipt["edition"]["kinds"]["paper-result"]["rows"], 4)
        self.assertEqual(receipt["publication"], dict(ok=True, moved=True, previous=None, published=1))
        self.assertEqual([receipt["verify"][k] for k in ("missing", "extra", "differing", "match")], [0, 0, 0, True])
        self.assertEqual((receipt["materialised"]["paperResults"]["papers"], receipt["materialised"]["paperResults"]["rows"]), (2, 4))
        self.assertEqual(json.loads(gzip.decompress((self.out / "one/paper-results.materialised.json.gz").read_bytes()))["100"], [dict(id="os", n=1), dict(n=2)])
        self.assertEqual(receipt["fingerprints"], dict(run=False, reason="no git.json"))
        # The exported files are large and can be made again, so only `--keep` leaves them.
        self.assertFalse((self.out / "one/edition").exists())

        asked = len(self.deployment.asked)
        again = self.sync(dump, "two")
        self.assertTrue(again["ok"])
        self.assertEqual((again["changeset"]["key"], again["changeset"]["rows"], again["changeset"]["written"], again["changeset"]["unchanged"]), (None, 0, 0, 5))
        self.assertEqual(set(self.deployment.asked[asked:]) & {"open", "stage", "seal", "promote", "record"}, set())
        self.assertEqual((self.deployment.seq, list(self.deployment.changesets)), (1, [made["key"]]))
        # The edition is on record, so it is exported once and must come out as recorded. Publication stays.
        self.assertEqual({k: again["edition"][k] for k in ("seq", "manifestSha256", "contentSha256", "recorded")},
                         dict({k: receipt["edition"][k] for k in ("seq", "manifestSha256", "contentSha256")}, recorded=False))
        self.assertEqual(again["publication"], dict(ok=True, moved=False, previous=1, published=1))
        self.assertEqual(again["materialised"], receipt["materialised"])

    def test_the_next_dump_lands_as_its_delta_and_the_diff_shows_only_that(self):
        first, second = self.dump("first", FIRST), self.dump("second", SECOND, "paper-result,raw-result")
        self.sync(first, "one")
        receipt = self.sync(second, "two")
        self.assertTrue(receipt["ok"], receipt)
        made = receipt["changeset"]
        self.assertEqual(made["does"]["all"], dict(added=1, changed=1, moved=1, retired=2))
        self.assertEqual((made["written"], made["seq"], made["unchanged"], receipt["edition"]["rows"]), (5, 2, 1, 4))
        # What the changeset did, as the deployment reviews it, is what the two dump files differ by and nothing more.
        delta = dump_delta(first, second)
        self.assertEqual(delta, {("paper-result", "100/@1"): "change", ("paper-result", "200/pfs"): "retire", ("paper-result", "200/@1"): "move",
                                 ("paper-result", "300/orr"): "add", ("raw-result", "f.json#100#0/@0"): "retire"})
        reviewed = self.deployment.review(made["key"], None)["rows"]
        self.assertEqual({(r["kind"], r["key"]): status(r) for r in reviewed}, delta)
        text = (self.out / "two" / made["diff"]["file"]).read_text()
        self.assertEqual((made["diff"]["records"], made["diff"]["sha256"]), (5, sha(text.encode())))
        self.assertIn("rows       5: 1 added, 1 changed, 1 moved, 2 retired", text)
        self.assertIn('  - "n": 2\n  + "n": 22', text)
        self.assertIn("move paper-result 200/@1", text)
        self.assertIn("@ ordinal: 1 -> 0", text)
        self.assertNotIn("100/os", text)
        # A changeset too large to read is not rendered; the receipt says how to print it.
        back = self.sync(first, "three", diff_rows=2)
        self.assertEqual(back["changeset"]["diff"], dict(skipped=f"5 rows; evidence.py diff {back['changeset']['key']} --limit N prints them"))
        self.assertEqual(back["edition"]["contentSha256"], json.loads((self.out / "one/receipt.json").read_bytes())["edition"]["contentSha256"])

    def test_a_sync_that_died_is_finished_by_the_next_under_the_same_changeset(self):
        dump = self.dump("first", FIRST)
        for step in ("seal", "promote", "record", "publish"):
            deployment = Memory()
            deployment.fail = step
            with self.assertRaisesRegex(Refused, step):
                self.sync(dump, "died-" + step, deployment)
            receipt = self.sync(dump, "finished-" + step, deployment)
            self.assertTrue(receipt["ok"], step)
            self.assertEqual((len(deployment.changesets), deployment.seq, deployment.published, receipt["edition"]["rows"]), (1, 1, 1, 5), step)
            if step in ("seal", "promote"):
                self.assertEqual((receipt["changeset"]["staged"]["inserted"], receipt["changeset"]["staged"]["existing"]), (0, 5), step)

    def test_a_plan_is_keyed_by_what_it_says(self):
        rows = [dict(kind="claim", key="s/a", op="put", rev="1" * 64, expectedHeadRev=None, group="s", ordinal=0),
                dict(kind="claim", key="s/b", op="retire", expectedHeadRev="2" * 64)]
        self.assertRegex(plan_key("cs-shadow-abc", rows), r"^cs-shadow-abc-[0-9a-f]{12}$")
        self.assertEqual(plan_key("cs-x", rows), plan_key("cs-x", [dict(row) for row in rows]))
        self.assertNotEqual(plan_key("cs-x", rows), plan_key("cs-x", [dict(rows[0], ordinal=1), rows[1]]))
        self.assertEqual([what(row) for row in rows] + [what(dict(rows[0], expectedHeadRev="1" * 64)), what(dict(rows[0], expectedHeadRev="3" * 64))],
                         ["add", "retire", "move", "change"])
        self.assertEqual(tally([("claim", "add"), ("claim", "retire"), ("cohort", "add")])["all"], dict(added=2, changed=0, moved=0, retired=1))

    def test_an_edition_restored_into_an_empty_deployment_is_the_same_corpus(self):
        # A source with history: its second sequence replaced records, so its edition holds rows from two sequences.
        self.sync(self.dump("first", FIRST), "one")
        source = self.sync(self.dump("second", SECOND), "two", keep=True)
        directory = self.out / "two/edition/a"
        target = Memory()
        receipt = self.restore(directory, "restored", target)
        self.assertTrue(receipt["ok"], receipt)
        self.assertEqual(receipt, json.loads((self.out / "restored/receipt.json").read_bytes()))
        self.assertEqual((receipt["source"]["seq"], receipt["source"]["rows"], receipt["source"]["contentSha256"]), (2, 4, source["edition"]["contentSha256"]))
        self.assertEqual((receipt["changeset"]["written"], receipt["changeset"]["repeat"]), (4, False))
        checked = receipt["verify"]
        self.assertEqual([checked[k] for k in ("sourceRows", "restoredRows", "missing", "extra", "differing", "match")], [4, 4, 0, 0, 0, True])
        self.assertEqual(checked["kinds"], {"paper-result": dict(source=4, restored=4, sameBytesButSequence=True)})
        # The content is the source's. The manifest is not: it names the sequence, and every record was written at 1.
        self.assertEqual((receipt["edition"]["seq"], receipt["edition"]["contentSha256"]), (1, source["edition"]["contentSha256"]))
        self.assertNotEqual(receipt["edition"]["manifestSha256"], source["edition"]["manifestSha256"])
        self.assertEqual(receipt["materialised"]["paperResults"]["sha256"], source["materialised"]["paperResults"]["sha256"])
        self.assertTrue(receipt["materialised"]["paperResults"]["sameAsSource"])
        self.assertEqual(target.published, 1)
        # Restoring it again changes nothing. A sync of the dump it came from finds nothing to do either.
        again = self.restore(directory, "restored-again", target)
        self.assertEqual((again["ok"], again["changeset"]["written"], again["changeset"]["repeat"], target.seq), (True, 0, True, 1))
        self.assertEqual(self.sync(self.out / "second.tsv.gz", "after", target)["changeset"]["written"], 0)

    def test_a_restore_refuses_a_deployment_that_holds_anything_else(self):
        self.sync(self.dump("first", FIRST), "one", keep=True)
        other = Memory()
        self.sync(self.dump("second", SECOND), "other", other)
        asked = len(other.asked)
        receipt = self.restore(self.out / "one/edition/a", "refused", other)
        self.assertEqual((receipt["ok"], receipt["stopped"]), (False, "The deployment is not empty, and this edition was not restored into it"))
        self.assertEqual(set(other.asked[asked:]) & {"open", "stage", "seal", "promote", "record", "publish"}, set())
        # One that was restored and has moved on since is refused too: a restore never retires or replaces.
        target = Memory()
        self.assertTrue(self.restore(self.out / "one/edition/a", "restored", target)["ok"])
        self.sync(self.out / "second.tsv.gz", "moved-on", target)
        receipt = self.restore(self.out / "one/edition/a", "refused-again", target)
        self.assertEqual((receipt["ok"], target.seq), (False, 2))
        self.assertIn("holds other records", receipt["stopped"])

    def test_two_editions_are_compared_record_for_record(self):
        self.sync(self.dump("first", FIRST), "one", keep=True)
        self.sync(self.dump("second", SECOND), "two", Memory(), keep=True)
        found = compare_editions(self.out / "one/edition/a", self.out / "two/edition/a")
        self.assertEqual((found["match"], found["missing"], found["extra"], found["differing"]), (False, 2, 1, 2))
        self.assertEqual(found["first"][:2], ["paper-result 200/pfs", "raw-result f.json#100#0/@0"])
        self.assertEqual(found["kinds"]["raw-result"], dict(source=1, restored=0, sameBytesButSequence=False))
        manifest, digest, rows = edition_puts(self.out / "one/edition/a")
        self.assertEqual((len(rows), digest, rows[0]), (5, sha((self.out / "one/edition/a/manifest.json").read_bytes()),
                                                         dict(kind="paper-result", key="100/os", op="put", rev=sha(b'{"id":"os","n":1}'),
                                                              json='{"id":"os","n":1}', group="100", ordinal=0, graphId="os")))
        self.assertEqual(manifest["seq"], 1)


if __name__ == "__main__":
    unittest.main()
