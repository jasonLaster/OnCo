"""Stage changesets and cut editions on a local Convex deployment. Phase 0: Git stays authoritative.

  evidence.py enable-local                      save the site and a token read from stdin
  evidence.py plan-pool FILE --changeset KEY    write a changeset file from one result file
  evidence.py plan-assembled FILE.tsv.gz ...    the same from the corpus phase0-corpus.ts wrote
  evidence.py plan-raw --out DIR                one changeset file per raw result file in src/data
  evidence.py stage CHANGESET.json              open, stage and seal; safe to repeat
  evidence.py promote KEY                       promote, a page a call for a large changeset
  evidence.py cut --out DIR                     export the current sequence twice, compare, record
  evidence.py materialise DIR --out FILE        write { pmid: [row, ...] } from an edition
  evidence.py compare DIR FILE.tsv.gz           compare an edition row for row with the assembled corpus
  evidence.py bench FILE...                     time the schema check inside a mutation on real rows
  evidence.py normal-form FILE.tsv.gz           list assembled rows the schema would return differently

Result rows and public metadata only. No source bytes pass through here.
"""
import argparse
import concurrent.futures
import gzip
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import threading
import time

FORMAT = "onco-edition-v1"
LOOPBACK = r"http://127\.0\.0\.1:(\d+)"
RESULTS = r"[^/]*paper-results[^/]*\.json"


def encode(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


class Refused(Exception):
    pass


class Client:
    """Named operations on /evidence. Every one is idempotent, so a failed call is repeated."""

    def __init__(self, site, token):
        match = re.fullmatch(LOOPBACK, site)
        if not match:
            raise ValueError("Phase 0 writes to a loopback deployment only")
        if len(token) < 32:
            raise ValueError("Set a private mirror token")
        self.port, self.token, self.local = int(match[1]), token, threading.local()
        self.calls, self.connections = 0, []

    def close(self):
        for conn in self.connections:
            conn.close()

    def __call__(self, op, **args):
        body = encode(dict(op=op, args=args))
        headers = {"Authorization": "Bearer " + self.token, "Content-Type": "application/json"}
        for attempt in range(6):
            try:
                conn = getattr(self.local, "conn", None)
                if conn is None:
                    conn = self.local.conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=125)
                    self.connections.append(conn)
                conn.request("POST", "/evidence", body, headers)
                response = conn.getresponse()
                data = response.read()
            except (OSError, http.client.HTTPException):
                self.local.conn = None
                if attempt == 5:
                    raise
                time.sleep(min(8, 2 ** attempt))
                continue
            self.calls += 1
            if response.status == 200:
                return json.loads(data)
            text = data.decode(errors="replace")
            if response.status in (429, 502, 503, 504) or "Too many writes" in text or "OptimisticConcurrency" in text:
                if attempt < 5:
                    time.sleep(min(8, 2 ** attempt))
                    continue
            # A development deployment returns the function's own error message. Never a credential.
            raise Refused(f"{op}: HTTP {response.status} {text[:600]}")


# Planning: what a changeset says, decided once and written down so that a retry sends the same rows.

def result_key(pmid, ordinal, result_id):
    return f"{pmid}/{result_id}" if result_id else f"{pmid}/@{ordinal}"


def with_heads(client, kind, rows):
    """Name the revision each row expects to replace. A row marked `append` keeps the place its record already
    has in the paper, or takes the next one after the paper's last row. An append without a key has no record to
    keep: it is keyed by the place it takes, and expects nothing there, so a head found there is a conflict."""
    keys = [row["key"] for row in rows if row["key"] is not None]
    heads, tails = {}, {}
    for start in range(0, len(keys), 1000):
        batch = keys[start:start + 1000]
        heads.update(zip(batch, client("heads", kind=kind, keys=batch)))
    for row in rows:
        head = heads.get(row["key"])
        row["expectedHeadRev"] = head["rev"] if head else None
        if not row.pop("append", False):
            continue
        if head and head["ordinal"] is not None:
            row["ordinal"] = head["ordinal"]
            continue
        paper = row["group"]
        if paper not in tails:
            last = client("tail", kind=kind, group=paper)
            tails[paper] = -1 if last is None else last
        tails[paper] += 1
        row["ordinal"] = tails[paper]
        if row["key"] is None:
            row["key"] = result_key(paper, row["ordinal"], None)
    return rows


def pool_rows(path, kind="paper-result"):
    """One result file as rows that append to each paper. A row without an id is keyed by `with_heads`, by the
    place it takes in the paper: its place in this file would name a record the paper already has."""
    rows = []
    for pmid, group in json.loads(Path(path).read_bytes()).items():
        for i, result in enumerate(group):
            key = result_key(pmid, i, result["id"]) if result.get("id") else None
            row = dict(kind=kind, key=key, op="put", group=pmid, ordinal=i,
                       json=json.dumps(result, ensure_ascii=False, separators=(",", ":")), append=True)
            if result.get("id"):
                row["graphId"] = result["id"]
            rows.append(row)
    return rows


def raw_rows(path):
    """A raw file as custody rows: keyed by file, paper and position, so repeated ids all survive."""
    name = Path(path).name
    rows = []
    for pmid, group in json.loads(Path(path).read_bytes()).items():
        for i, result in enumerate(group):
            row = dict(kind="raw-result", key=f"{name}#{pmid}#{i}", op="put", group=pmid, ordinal=i,
                       json=json.dumps(result, ensure_ascii=False, separators=(",", ":")))
            if isinstance(result, dict) and result.get("id"):
                row["graphId"] = result["id"]
            rows.append(row)
    return rows


def raw_plans(top, schema):
    """One changeset a raw result file. Nothing is expected at a head: this is the first copy."""
    for path in sorted((Path(top) / "src/data").iterdir()):
        if re.fullmatch(RESULTS, path.name):
            key = "cs-raw-" + re.sub(r"[^a-z0-9.-]", "-", path.stem.lower())[:80]
            yield changeset(key, [dict(row, expectedHeadRev=None) for row in raw_rows(path)], schema)


def assembled_lines(path):
    with gzip.open(path, "rt", encoding="utf-8", newline="\n") as lines:
        for line in lines:
            pmid, ordinal, result_id, rev, ordered, text = line.rstrip("\n").split("\t", 5)
            yield pmid, int(ordinal), result_id, rev, ordered, text


def assembled_rows(path):
    rows = []
    for pmid, ordinal, result_id, _rev, _ordered, text in assembled_lines(path):
        row = dict(kind="paper-result", key=result_key(pmid, ordinal, result_id), op="put", group=pmid,
                   ordinal=ordinal, json=text)
        if result_id:
            row["graphId"] = result_id
        rows.append(row)
    return rows


def changeset(key, rows, schema, author="phase-0"):
    return dict(key=key, author=author, schemaGitSha=schema, rows=rows)


def groups(rows, limit, budget):
    group, total = [], 0
    for row in rows:
        size = len(row.get("json", ""))
        if group and (len(group) == limit or total + size > budget):
            yield group
            group, total = [], 0
        group.append(row)
        total += size
    if group:
        yield group


def stage(client, plan, limit=100, budget=256 * 1024):
    """Open, stage and seal. Returns what the server wrote, which is nothing on a repeat."""
    meta = {k: plan[k] for k in ("key", "author", "schemaGitSha", "baseEdition") if k in plan}
    client("open", **meta)
    totals = dict(inserted=0, existing=0, bodies=0, reported=0, calls=0, checkMs=0.0, cpuMs=0.0, slowestCpuMs=0.0)
    for group in groups(plan["rows"], limit, budget):
        result = client("stage", changeset=plan["key"], rows=group)
        if not result["ok"]:
            return dict(ok=False, refused=result["refused"], refusedCount=result["refusedCount"])
        for name in ("inserted", "existing", "bodies", "reported", "checkMs", "cpuMs"):
            totals[name] += result[name]
        totals["calls"] += 1
        totals["slowestCpuMs"] = max(totals["slowestCpuMs"], result["cpuMs"])
    state = client("seal", changeset=plan["key"], rows=len(plan["rows"]))["state"]
    return dict(ok=True, state=state, **totals)


def promote(client, key, chunk=2000, after_call=None):
    calls, slowest = 0, 0.0
    while True:
        result = client("promote", changeset=key, chunk=chunk)
        calls += 1
        slowest = max(slowest, result.get("ms", 0.0))
        if result["done"] or "blockedBy" in result:
            return dict(result, calls=calls, slowestMs=slowest)
        if after_call and after_call(result) is False:
            return dict(result, calls=calls, slowestMs=slowest, stopped=True)


# Editions: every revision live at one sequence, as files whose bytes depend on nothing else.

def order(row):
    # ASCII digits only ("²".isdigit() is True), and the string breaks a tie so "012" and "12" never interleave.
    group = row.get("group") or ""
    numeric = (0, int(group), group) if re.fullmatch(r"[0-9]+", group) else (1, 0, group)
    return numeric, row.get("ordinal", -1), row["key"]


def line(row, body):
    """One canonical line. The body is spliced in as stored, so no number is ever printed twice."""
    fields = {name: row[name] for name in ("graphId", "group", "key", "ordinal", "rev", "seq") if row.get(name) is not None}
    return b'{"body":' + body.encode() + b"," + encode(fields)[1:] + b"\n"


def export(client, seq, out, page=2000, between_pages=None):
    """Write edition `seq` under `out` and return its manifest hash. Every call names the sequence."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    files, content, first = [], [], True
    for kind in client("kinds"):
        rows, cursor = [], None
        while True:
            result = client("page", kind=kind, seq=seq, paginationOpts=dict(numItems=page, cursor=cursor))
            rows += result["rows"]
            if first and between_pages:
                between_pages()
            first = False
            if result["isDone"]:
                break
            cursor = result["continueCursor"]
        rows.sort(key=order)
        if len({row["key"] for row in rows}) != len(rows):
            raise ValueError("Two live revisions of one record in " + kind)
        bodies = fetch(client, rows)
        data = b"".join(line(row, bodies[row["rev"]]) for row in rows)
        name = kind + ".ndjson"
        (out / name).write_bytes(data)
        if rows:
            files.append(dict(kind=kind, name=name, rows=len(rows), bytes=len(data), sha256=sha(data)))
            content += [f"{kind}\t{row['key']}\t{row['rev']}\n" for row in rows]
    manifest = encode(dict(format=FORMAT, seq=seq, files=files, contentSha256=sha("".join(sorted(content)).encode())))
    (out / "manifest.json").write_bytes(manifest)
    return sha(manifest)


def fetch(client, rows):
    """Bodies by revision, in calls bounded by the bytes the envelopes declare. Each is checked against its hash."""
    sizes = {row["rev"]: row["bytes"] for row in rows}
    batches, batch, total = [], [], 0
    for rev, size in sizes.items():
        if batch and (len(batch) == 1000 or total + size > 2 * 1024 * 1024):
            batches.append(batch)
            batch, total = [], 0
        batch.append(rev)
        total += size
    if batch:
        batches.append(batch)
    bodies = {}

    def get(revs):
        return list(zip(revs, client("bodies", revs=revs)))
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for pairs in pool.map(get, batches):
            for rev, body in pairs:
                if sha(body.encode()) != rev:
                    raise ValueError("Body does not match its revision " + rev)
                bodies[rev] = body
    return bodies


def read_manifest(directory):
    data = (Path(directory) / "manifest.json").read_bytes()
    manifest = json.loads(data)
    if manifest["format"] != FORMAT:
        raise ValueError("Unknown edition format")
    for entry in manifest["files"]:
        if sha((Path(directory) / entry["name"]).read_bytes()) != entry["sha256"]:
            raise ValueError("Edition file does not match its manifest: " + entry["name"])
    return manifest, sha(data)


def cut(client, out, seq=None, publish=False):
    """Export twice, independently. Only an edition that comes out the same both times is recorded."""
    tip = client("tip")
    seq = tip["seq"] if seq is None else seq
    hashes, seconds = [], []
    for attempt in ("a", "b"):
        started = time.perf_counter()
        hashes.append(export(client, seq, Path(out) / attempt))
        seconds.append(round(time.perf_counter() - started, 2))
    if hashes[0] != hashes[1]:
        raise ValueError(f"Edition {seq} is not deterministic: {hashes[0]} and {hashes[1]}")
    manifest, digest = read_manifest(Path(out) / "a")
    totals = dict(rows=sum(f["rows"] for f in manifest["files"]), bytes=sum(f["bytes"] for f in manifest["files"]))
    recorded = client("record", seq=seq, manifestSha256=digest, contentSha256=manifest["contentSha256"], **totals)
    if publish:
        client("publish", seq=seq, manifestSha256=digest)
    return dict(seq=seq, manifestSha256=digest, contentSha256=manifest["contentSha256"], exportSeconds=seconds,
                files=manifest["files"], **totals, **recorded)


def edition_rows(directory, kind):
    """Each line's envelope and its body exactly as stored, checked against the revision it names."""
    read_manifest(directory)
    decoder = json.JSONDecoder()
    with (Path(directory) / (kind + ".ndjson")).open(encoding="utf-8", newline="\n") as lines:
        for text in lines:
            end = decoder.raw_decode(text, len('{"body":'))[1]
            row, body = json.loads("{" + text[end + 1:]), text[len('{"body":'):end].encode()
            if sha(body) != row["rev"]:
                raise ValueError("Body does not match its revision " + row["rev"])
            yield row, body


def materialise(directory, out, kind="paper-result"):
    """{ pmid: [row, ...] } in edition order, each row as stored."""
    papers = {}
    for row, body in edition_rows(directory, kind):
        papers.setdefault(row["group"], []).append(body)
    data = b"{" + b",".join(encode(pmid) + b":[" + b",".join(rows) + b"]" for pmid, rows in papers.items()) + b"}"
    Path(out).write_bytes(gzip.compress(data, mtime=0) if str(out).endswith(".gz") else data)
    return dict(papers=len(papers), rows=sum(len(rows) for rows in papers.values()), bytes=len(data), sha256=sha(data))


def compare(directory, assembled, kind="paper-result"):
    """The edition must hold the assembled corpus exactly: same papers, same order, same revision each."""
    expected = [(pmid, ordinal, rev) for pmid, ordinal, _id, rev, _ordered, _text in assembled_lines(assembled)]
    found = [(row["group"], row["ordinal"], row["rev"]) for row, _body in edition_rows(directory, kind)]
    differing = [i for i, pair in enumerate(zip(expected, found)) if pair[0] != pair[1]]
    return dict(assembledRows=len(expected), editionRows=len(found), differing=len(differing) + abs(len(expected) - len(found)),
                first=[dict(assembled=expected[i], edition=found[i]) for i in differing[:5]],
                match=expected == found)


def bench(client, paths, sizes):
    """Time the schema check inside a mutation on real rows, in batches up to the size that fails."""
    rows = [json.dumps(result, ensure_ascii=False, separators=(",", ":"))
            for path in paths for group in json.loads(Path(path).read_bytes()).values() for result in group]
    for size in sizes:
        batch = rows[:size]
        started = time.perf_counter()
        try:
            result = client("validate", rows=batch)
        except Refused as error:
            yield dict(rows=len(batch), bytes=sum(map(len, batch)), refused=str(error)[:300])
            return
        yield dict(result, bytes=sum(map(len, batch)), wallMs=round(1000 * (time.perf_counter() - started), 1))
        if size >= len(rows):
            return


def normal_form(client, assembled):
    """Which assembled rows the schema would return differently, and whether more than key order differs."""
    rows = [(pmid, ordinal, text) for pmid, ordinal, _id, _rev, _ordered, text in assembled_lines(assembled)]
    totals = dict(rows=len(rows), failed=0, reshaped=[], changed=[])
    for start in range(0, len(rows), 4000):
        batch = rows[start:start + 4000]
        result = client("validate", rows=[text for _pmid, _ordinal, text in batch])
        totals["failed"] += result["failed"]
        for name in ("reshaped", "changed"):
            totals[name] += [f"{batch[i][0]}#{batch[i][1]}" for i in result[name]]
    return totals


def git(*args):
    return subprocess.check_output(["git", *args]).decode().strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("action", choices=["enable-local", "plan-pool", "plan-assembled", "plan-raw", "stage", "promote",
                                           "cut", "materialise", "compare", "status", "bench", "normal-form"])
    parser.add_argument("paths", nargs="*")
    parser.add_argument("--changeset")
    parser.add_argument("--out")
    parser.add_argument("--chunk", type=int, default=2000)
    parser.add_argument("--rows", type=int, default=100, help="Rows a stage call carries at most")
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    top = Path(git("rev-parse", "--show-toplevel"))
    config = top / "packages/convex-mirror/.convex/onco-evidence.json"
    site, token = os.getenv("ONCO_EVIDENCE_SITE", ""), os.getenv("ONCO_MIRROR_TOKEN", "")
    if args.action == "enable-local":
        token = sys.stdin.read().strip()
        Client(site, token)("tip")
        config.parent.mkdir(mode=0o700, exist_ok=True)
        with os.fdopen(os.open(config, os.O_CREAT | os.O_TRUNC | os.O_WRONLY, 0o600), "wb") as f:
            f.write(encode(dict(site=site, token=token)))
        return 0
    if args.action == "materialise":
        print(json.dumps(materialise(args.paths[0], args.out)))
        return 0
    if args.action == "compare":
        result = compare(*args.paths)
        print(json.dumps(result))
        return 0 if result["match"] else 1
    if not site and config.exists():
        saved = json.loads(config.read_bytes())
        site, token = saved["site"], saved["token"]
    client = Client(site, token)
    schema = git("rev-parse", "HEAD")
    if args.action == "plan-pool":
        plan = changeset(args.changeset, with_heads(client, "paper-result", pool_rows(args.paths[0])), schema)
        Path(args.out).write_bytes(encode(plan))
        print(json.dumps(dict(changeset=plan["key"], rows=len(plan["rows"]))))
    elif args.action == "plan-assembled":
        plan = changeset(args.changeset, with_heads(client, "paper-result", assembled_rows(args.paths[0])), schema)
        Path(args.out).write_bytes(encode(plan))
        print(json.dumps(dict(changeset=plan["key"], rows=len(plan["rows"]))))
    elif args.action == "plan-raw":
        Path(args.out).mkdir(parents=True, exist_ok=True)
        total = 0
        for plan in raw_plans(top, schema):
            (Path(args.out) / (plan["key"] + ".json")).write_bytes(encode(plan))
            total += len(plan["rows"])
        print(json.dumps(dict(rows=total)))
    elif args.action == "stage":
        started = time.perf_counter()
        result = stage(client, json.loads(Path(args.paths[0]).read_bytes()), args.rows)
        print(json.dumps(dict(result, seconds=round(time.perf_counter() - started, 2))))
        return 0 if result["ok"] else 1
    elif args.action == "promote":
        started = time.perf_counter()
        result = promote(client, args.paths[0], args.chunk)
        print(json.dumps(dict(result, seconds=round(time.perf_counter() - started, 2))))
        return 0 if result.get("ok") else 1
    elif args.action == "bench":
        for result in bench(client, args.paths, [9, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000]):
            print(json.dumps(result))
    elif args.action == "normal-form":
        print(json.dumps(normal_form(client, args.paths[0])))
    elif args.action == "cut":
        print(json.dumps(cut(client, args.out, publish=args.publish)))
    else:
        print(json.dumps(dict(client("tip"), published=client("published"))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
