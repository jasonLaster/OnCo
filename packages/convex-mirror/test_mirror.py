import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from mirror import Client, LEDGER, MANIFEST, PREFIX, archive, drain, encode, mirror, parts, sha


class Fake:
    """Fault injection at the network boundary. Use 'verify' for the real server."""
    def __init__(self):
        self.objects = {}
        self.editions = {}
        self.fail = True

    def __call__(self, op, **args):
        if op == "missing":
            return [d for d in args["digests"] if d not in self.objects]
        if op == "put":
            for entry in args["entries"]:
                body = json.loads(entry["body"])
                if body["kind"] == "page":
                    if self.fail:
                        raise OSError("offline")
                    for child in body["data"]:
                        assert child["digest"] in self.objects
                assert sha(PREFIX + encode(body)) == entry["digest"]
                self.objects[entry["digest"]] = body
        elif op == "read":
            return self.objects[args["digest"]]
        elif op == "status":
            return self.editions.get(args["commit"])
        elif op == "seal":
            assert args["root"] in self.objects
            self.editions[args["commit"]] = args["root"]
            return args["root"]
        else:
            raise AssertionError(op)


class Tests(unittest.TestCase):
    def test_interruption_retry_and_readback(self):
        client = Fake()
        with tempfile.TemporaryDirectory() as directory:
            queue = Path(directory)
            job = queue / "HEAD.pending"
            job.touch()
            with patch("mirror.index", return_value={LEDGER: self.oid()}):
                self.assertEqual(drain(client, queue, False), 1)
                self.assertTrue(job.exists())
                self.assertFalse(client.editions)
                uploaded = set(client.objects)
                self.assertTrue(uploaded)
                client.fail = False
                self.assertEqual(drain(client, queue, False), 0)
                self.assertFalse(job.exists())
                self.assertTrue(uploaded < set(client.objects))
                self.assertTrue(mirror(client, "HEAD")["alreadyPresent"])
                self.assertEqual(mirror(client, "HEAD", verify=True)["uploaded"], 0)
                client.objects[next(iter(uploaded))] = {}
                with self.assertRaisesRegex(ValueError, "Readback mismatch"):
                    mirror(client, "HEAD", verify=True)

    @staticmethod
    def oid():
        from mirror import git
        return git("rev-parse", "HEAD:" + LEDGER).decode().strip()

    def test_preserve_duplicate_missing_ids_split_files_and_text(self):
        group = [{"id":"same"}, {"id":"same"}, {"label":"é"}]
        for path in ("src/data/prostate-paper-results.json", "src/data/paper-results-pool.json"):
            raw = encode({"11":group})
            data = list(parts(path, raw))[1][1]
            self.assertEqual([r["ordinal"] for r in data], [0, 1, 2])
            self.assertEqual([json.loads(r["payload"]) for r in data], group)
            self.assertEqual({r["pmid"] for r in data}, {"11"})

    def test_chunk_limits_and_raw_roundtrip(self):
        import base64
        raw = encode({"1":[{"text":"a"*1700}]*999})
        chunks = list(parts("src/data/paper-results.json", raw))
        self.assertEqual(b"".join(base64.b64decode(s) for k,s in chunks if k=="raw"), raw)
        self.assertTrue(all(len(encode(c)) < 400000 for c in chunks))
        self.assertEqual(sum(len(s) for k,s in chunks if k=="rows"), 999)

    def test_archive_portability_and_local_only(self):
        entries = json.loads(Path(MANIFEST).read_bytes())
        paths = {f"research/paper-archive/files/{key}/{name}": "tracked"
                 for key, e in entries.items() for name, m in e["files"].items() if m["tracked"]}
        public = list(archive(entries, paths, False))
        self.assertEqual(len(public), len(paths))
        self.assertTrue(all(source == "tracked" for _, source in public))
        self.assertGreater(len(list(archive(entries, paths, True))), len(public))
        with self.assertRaises(ValueError):
            list(archive(entries, dict(paths, **{"research/paper-archive/files/extra":"bad"}), False))
        for site in ("https://demo.convex.site", "http://127.0.0.1:3211.evil", "http://example.org"):
            with self.assertRaises(ValueError):
                Client(site, "x"*32, True)
        with self.assertRaises(ValueError):
            Client("https://example.org", "x"*32, False)

    def test_session_cache_matches_uncached_root(self):
        client = Fake()
        client.fail = False
        session = {}
        oid = self.oid()
        with patch("mirror.index", return_value={LEDGER: oid}):
            first = mirror(client, "HEAD~1", session=session)
            with patch("mirror.parts", side_effect=AssertionError("should reuse cached file")), \
                 patch("mirror.git", return_value=b"changed\n"):
                second = mirror(client, "HEAD", session=session)
            verified = mirror(client, "HEAD", verify=True)
        self.assertEqual(first["root"], second["root"])
        self.assertEqual(first["ledger"], second["ledger"])
        self.assertEqual(verified["root"], second["root"])
        self.assertEqual(second["uploaded"], 0)


if __name__ == "__main__":
    unittest.main()
