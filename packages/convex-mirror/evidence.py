"""Stage changesets and cut editions on a local Convex deployment. Git stays authoritative.

  evidence.py enable-local                      save the site and a token read from stdin
  evidence.py tokens                            make one token a scope; print the hashes the deployment is given
  evidence.py plan-pool FILE --changeset KEY    write a changeset file from one result file
  evidence.py plan-assembled FILE.tsv.gz ...    the same from the corpus phase0-corpus.ts wrote
  evidence.py plan-raw --out DIR                one changeset file per raw result file in src/data
  evidence.py plan-shadow DUMP.tsv.gz ...       what a dump changes: puts, and a retirement for each record it lacks
  evidence.py stage CHANGESET.json              open, stage and seal; safe to repeat
  evidence.py diff KEY [--stat] [--limit N] [--full] [--json]
                                                a changeset for review: its receipt, then a diff a record
  evidence.py promote KEY                       promote, a page a call for a large changeset
  evidence.py cut --out DIR [--publish]         export the current sequence twice, compare, record
  evidence.py publish SEQ [--rollback]          move publication to a recorded edition; never back unless asked
  evidence.py materialise DIR --out FILE        write { pmid: [row, ...] } from an edition
  evidence.py materialise-graph DIR --out FILE  write the argument graph's slices from an edition
  evidence.py compare DIR FILE.tsv.gz           compare an edition row for row with the assembled corpus
  evidence.py compare-dump DIR DUMP.tsv.gz      compare an edition with a dump of every kind
  evidence.py bench FILE...                     time the schema check inside a mutation on real rows
  evidence.py normal-form FILE.tsv.gz           list assembled rows the schema would return differently

`--as SCOPE` uses the saved token of that scope (stage, promote, export or admin) for one command.
`--config FILE` addresses another deployment: its site and tokens are saved there, as `tokens` writes them.
shadow_sync.py runs a whole shadow integration, or a restore into an empty deployment, in one command.
Result rows, the argument graph and public metadata only. No source bytes pass through here.
"""
import argparse
import concurrent.futures
import difflib
import gzip
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import threading
import time

FORMAT = "onco-edition-v1"
DUMP = "#onco-dump-v1"
SCOPES = ("stage", "promote", "export", "admin")
# A slice's collections and the kind each member is stored as: convex/lib/collections.js, which a test compares.
COLLECTIONS = dict(claims="claim", defeaters="defeater", bindings="binding", cohorts="cohort", consumers="consumer",
                   inputs="model-input", decisions="decision-model")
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
            raise ValueError("Only a loopback deployment is written to")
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
            # The last is how the server words a mutation that lost every one of its own retries to other writers.
            if (response.status in (429, 502, 503, 504) or "Too many writes" in text or "OptimisticConcurrency" in text
                    or "changed while this mutation was being run" in text):
                if attempt < 5:
                    time.sleep(min(8, 2 ** attempt))
                    continue
            # A development deployment returns the function's own error message. Never a credential.
            raise Refused(f"{op}: HTTP {response.status} {text[:600]}")


# Planning: what a changeset says, decided once and written down so that a retry sends the same rows.

def result_key(pmid, ordinal, result_id):
    return f"{pmid}/{result_id}" if result_id else f"{pmid}/@{ordinal}"


def sized(texts, limit=1000, budget=2 * 1024 * 1024):
    batch, total = [], 0
    for text in texts:
        if batch and (len(batch) == limit or total + len(text) > budget):
            yield batch
            batch, total = [], 0
        batch.append(text)
        total += len(text)
    if batch:
        yield batch


def with_heads(client, kind, rows):
    """Name the revision each row expects to replace. A row marked `append` keeps the place its record already
    has in the paper, or takes the next one after the paper's last live row, and then names that last place as
    `expectedTail`: promotion rejects it if another changeset has appended to the paper since. A row without an
    id has no key to be found by. If the paper already holds a record with the same body, the row names that
    record, so planning a pool that has landed stages nothing new; otherwise it is keyed by the place it takes."""
    keys = [row["key"] for row in rows if row["key"] is not None]
    heads, papers = {}, {}
    for start in range(0, len(keys), 1000):
        batch = keys[start:start + 1000]
        heads.update(zip(batch, client("heads", kind=kind, keys=batch)))
    nameless = [row for row in rows if row["key"] is None and row.get("append")]
    bodies = {}
    for batch in sized(list(dict.fromkeys(row["json"] for row in nameless))):
        bodies.update(zip(batch, client("revs", rows=batch)))

    def paper(group):
        if group not in papers:
            held, spare = client("group", kind=kind, group=group), {}
            for head in held:
                spare.setdefault(head["rev"], []).append(head)
            last = max((head["ordinal"] for head in held if head["ordinal"] is not None), default=None)
            papers[group] = dict(tail=last, next=0 if last is None else last + 1, spare=spare)
        return papers[group]
    for row in rows:
        head = heads.get(row["key"])
        row["expectedHeadRev"] = head["rev"] if head else None
        if not row.pop("append", False):
            continue
        if head and head["ordinal"] is not None:
            row["ordinal"] = head["ordinal"]
            continue
        state = paper(row["group"])
        same = state["spare"].get(bodies.get(row["json"])) if row["key"] is None else None
        if same:
            held = same.pop(0)
            row.update(key=held["key"], ordinal=held["ordinal"], expectedHeadRev=held["rev"])
            continue
        row.update(ordinal=state["next"], expectedTail=state["tail"])
        state["next"] += 1
        if row["key"] is None:
            row["key"] = result_key(row["group"], row["ordinal"], None)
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


def dump_rows(path):
    """A dump of every kind, as scripts/convex/phase3-dump.ts writes it: the kinds it covers, then a line a
    record with its kind, group, place, key, graph id, revision and body."""
    with gzip.open(path, "rt", encoding="utf-8", newline="\n") as lines:
        head = next(lines).rstrip("\n").split("\t")
        if head[0] != DUMP or len(head) != 2:
            raise ValueError("Not a dump: " + str(path))
        rows = []
        for text in lines:
            kind, group, ordinal, key, graph_id, rev, body = text.rstrip("\n").split("\t", 6)
            row = dict(kind=kind, key=key, op="put", ordinal=int(ordinal), rev=rev, json=body)
            if group:
                row["group"] = group
            if graph_id:
                row["graphId"] = graph_id
            rows.append(row)
    return head[1].split(","), rows


def live_heads(client, kind, page=2000):
    heads, cursor = {}, None
    while True:
        result = client("live", kind=kind, paginationOpts=dict(numItems=page, cursor=cursor))
        heads.update((head["key"], head) for head in result["rows"])
        if result["isDone"]:
            return heads
        cursor = result["continueCursor"]


def plan_shadow(client, kinds, rows, groups=None):
    """What a dump changes in the deployment, for the kinds it covers. A record the dump holds unchanged, in
    the same place, is left out. One that is new, different or moved is a put that names the revision it replaces.
    A live record the dump no longer holds is a retirement, which is what makes the next edition the dump and
    not the dump on top of everything earlier. `groups` narrows retirements to those groups, for a dump of part
    of a kind. Returns the rows and what was counted."""
    unknown = {row["kind"] for row in rows} - set(kinds)
    if unknown:
        raise ValueError("The dump holds kinds it does not declare: " + ", ".join(sorted(unknown)))
    live = {kind: live_heads(client, kind) for kind in kinds}
    out, seen = [], set()
    counts = {kind: dict(dump=0, live=len(live[kind]), put=0, retire=0, unchanged=0) for kind in kinds}
    for row in rows:
        name = (row["kind"], row["key"])
        if name in seen:
            raise ValueError("The dump holds a record twice: " + " ".join(name))
        seen.add(name)
        count, head = counts[row["kind"]], live[row["kind"]].get(row["key"])
        count["dump"] += 1
        if head and all(head.get(f) == row.get(f) for f in ("rev", "group", "ordinal", "graphId")):
            count["unchanged"] += 1
            continue
        count["put"] += 1
        out.append(dict(row, expectedHeadRev=head["rev"] if head else None))
    for kind in kinds:
        for key in sorted(live[kind]):
            head = live[kind][key]
            if (kind, key) not in seen and (groups is None or head.get("group") in groups):
                counts[kind]["retire"] += 1
                out.append(dict(kind=kind, key=key, op="retire", expectedHeadRev=head["rev"]))
    return out, counts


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
    totals = dict(inserted=0, existing=0, bodies=0, reported=0, calls=0, checkMs=0.0, cpuMs=0.0, slowestCpuMs=0.0)
    if not plan["rows"]:
        # Nothing changed, so there is nothing to open: an empty changeset could never be sealed.
        return dict(ok=True, state="empty", **totals)
    client("open", **meta)
    for group in groups(plan["rows"], limit, budget):
        # `rev` is what a dump says a body hashes to. The server names the revision; the plan's word is checked.
        result = client("stage", changeset=plan["key"], rows=[{k: v for k, v in row.items() if k != "rev"} for row in group])
        if not result["ok"]:
            return dict(ok=False, refused=result["refused"], refusedCount=result["refusedCount"])
        for row, rev in zip(group, result["revs"]):
            if row.get("rev", rev) != rev:
                raise ValueError(f"The plan names revision {row['rev']} for {row['kind']} {row['key']} and the server {rev}")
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
    sizes = {row["rev"]: row.get("bytes", 64 * 1024) for row in rows}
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
    result = dict(seq=seq, manifestSha256=digest, contentSha256=manifest["contentSha256"], exportSeconds=seconds,
                  files=manifest["files"], **totals, **recorded)
    if publish:
        # Compare-and-set on the pointer this cut saw. Refused, and reported, if an edition at or after it is out.
        result["publication"] = client("publish", seq=seq, manifestSha256=digest, expected=tip["published"])
    return result


def publish(client, seq, rollback=False):
    """Move publication to a recorded edition. Forward only, unless `rollback`, which needs an administrator."""
    edition = client("edition", seq=seq)
    if not edition:
        raise ValueError(f"No edition is recorded at sequence {seq}")
    args = dict(seq=seq, manifestSha256=edition["manifestSha256"], expected=client("tip")["published"])
    return client("publish", **args, rollback=True) if rollback else client("publish", **args)


def edition_rows(directory, kind, manifest=None):
    """Each line's envelope and its body exactly as stored, checked against the revision it names. Pass the
    manifest when reading several kinds, so that the files are checked against it once and not once a kind."""
    manifest = manifest or read_manifest(directory)[0]
    if not any(entry["kind"] == kind for entry in manifest["files"]):
        return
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


def materialise_graph(directory, out):
    """The argument graph's raw slices from an edition: `{ cohortProtocols: [...], slices: [[name, slice], ...] }`,
    slices in registry order, each with its collections in the order the slice lists them and their members in
    theirs, every body as stored. scripts/convex/phase3-lib.ts builds the graph from this file."""
    manifest = read_manifest(directory)[0]
    members = {}
    for kind in COLLECTIONS.values():
        for row, body in edition_rows(directory, kind, manifest):
            members.setdefault((kind, row["group"]), []).append(body)
    slices, used, rows = [], set(), 0
    for row, body in edition_rows(directory, "slice", manifest):
        parts = []
        for name in json.loads(body)["collections"]:
            held = members.get((COLLECTIONS[name], row["key"]), [])
            used.add((COLLECTIONS[name], row["key"]))
            rows += len(held)
            parts.append(encode(name) + b":[" + b",".join(held) + b"]")
        slices.append(b"[" + encode(row["key"]) + b",{" + b",".join(parts) + b"}]")
    orphans = sorted(set(members) - used)
    if orphans:
        raise ValueError("Records in a slice the edition does not list: " + ", ".join(f"{k} {g}" for k, g in orphans[:5]))
    protocols = [body for _row, body in edition_rows(directory, "cohort-protocol", manifest)]
    data = b'{"cohortProtocols":[' + b",".join(protocols) + b'],"slices":[' + b",".join(slices) + b"]}"
    Path(out).write_bytes(gzip.compress(data, mtime=0) if str(out).endswith(".gz") else data)
    return dict(slices=len(slices), members=rows, cohortProtocols=len(protocols), bytes=len(data), sha256=sha(data))


def compare_dump(directory, dump):
    """The edition must hold the dump exactly, for every kind the dump covers: the same records, each in the
    same group and place and at the same revision. Order within a group is the place, so it is compared too."""
    kinds, rows = dump_rows(dump)
    expected = {(r["kind"], r["key"]): (r.get("group"), r["ordinal"], r["rev"]) for r in rows}
    manifest, found = read_manifest(directory)[0], {}
    for kind in kinds:
        for row, _body in edition_rows(directory, kind, manifest):
            found[(kind, row["key"])] = (row.get("group"), row.get("ordinal"), row["rev"])
    missing, extra = sorted(set(expected) - set(found)), sorted(set(found) - set(expected))
    differing = sorted(name for name in set(expected) & set(found) if expected[name] != found[name])
    per_kind = {kind: dict(dump=sum(1 for k, _ in expected if k == kind), edition=sum(1 for k, _ in found if k == kind))
                for kind in kinds}
    return dict(dumpRows=len(expected), editionRows=len(found), missing=len(missing), extra=len(extra),
                differing=len(differing), first=[" ".join(name) for name in (missing + extra + differing)[:5]],
                kinds=per_kind, match=expected == found and len(rows) == len(expected))


def compare(directory, assembled, kind="paper-result"):
    """The edition must hold the assembled corpus exactly: same papers, same order, same revision each."""
    expected = [(pmid, ordinal, rev) for pmid, ordinal, _id, rev, _ordered, _text in assembled_lines(assembled)]
    found = [(row["group"], row["ordinal"], row["rev"]) for row, _body in edition_rows(directory, kind)]
    differing = [i for i, pair in enumerate(zip(expected, found)) if pair[0] != pair[1]]
    return dict(assembledRows=len(expected), editionRows=len(found), differing=len(differing) + abs(len(expected) - len(found)),
                first=[dict(assembled=expected[i], edition=found[i]) for i in differing[:5]],
                match=expected == found)


# Review: a changeset as a person reads it, each record beside the revision it replaces.

class Verbatim(str):
    """A number exactly as it is stored, so the diff never prints one that the body does not hold."""


def pretty(value, depth=0):
    """A stored body as indented lines, one field a line, keys in stored order and numbers untouched."""
    pad = " " * depth
    if isinstance(value, Verbatim) or not isinstance(value, (dict, list)):
        return [str(value) if isinstance(value, Verbatim) else json.dumps(value, ensure_ascii=False)]
    if not value:
        return ["{}" if isinstance(value, dict) else "[]"]
    items = value.items() if isinstance(value, dict) else ((None, item) for item in value)
    out = ["{" if isinstance(value, dict) else "["]
    for name, item in items:
        first, *rest = pretty(item, depth + 1)
        out += [pad + " " + ("" if name is None else json.dumps(name, ensure_ascii=False) + ": ") + first, *rest]
        out[-1] += ","
    out[-1] = out[-1][:-1]
    return out + [pad + ("}" if isinstance(value, dict) else "]")]


def body_lines(text):
    return pretty(json.loads(text, parse_float=Verbatim, parse_int=Verbatim))


PLACE = ("group", "ordinal", "graphId")


def status(row):
    before = row["before"]
    if row["op"] == "retire":
        return "retire" if before else "absent"
    if not before:
        return "add"
    if before["rev"] != row["rev"]:
        return "change"
    return "same" if all(before.get(f) == row.get(f) for f in PLACE) else "move"


def review(client, key, page=500):
    """A changeset's receipt and every row it stages, each with the revision it replaces and both bodies."""
    receipt = client("changeset", key=key)
    if not receipt:
        raise ValueError("Unknown changeset " + key)
    rows, cursor = [], None
    while True:
        result = client("review", changeset=key, paginationOpts=dict(numItems=page, cursor=cursor))
        rows += result["rows"]
        if result["isDone"]:
            break
        cursor = result["continueCursor"]
    wanted = [dict(rev=row["rev"], bytes=row["bytes"]) for row in rows if row["op"] == "put" and status(row) != "same"]
    wanted += [dict(rev=row["before"]["rev"]) for row in rows if row["before"] and status(row) in ("change", "retire")]
    return receipt, rows, fetch(client, wanted)


def focus(lines, keep=60, long=200):
    """A long line that was replaced by another, cut down to where the two differ: a statement of a thousand
    characters with one word changed reads as that word and what surrounds it. `…` marks what both lines share."""
    out = list(lines)
    for i in range(len(out) - 1):
        a, b = out[i], out[i + 1]
        alone = (i == 0 or not out[i - 1].startswith("-")) and (i + 2 == len(out) or not out[i + 2].startswith("+"))
        if not (a.startswith("-") and b.startswith("+") and alone and max(len(a), len(b)) > long):
            continue
        head = next((n for n, (x, y) in enumerate(zip(a[1:], b[1:])) if x != y), min(len(a), len(b)) - 1)
        tail = next((n for n, (x, y) in enumerate(zip(reversed(a[1 + head:]), reversed(b[1 + head:]))) if x != y),
                    min(len(a), len(b)) - 1 - head)
        # The field's name stays, so the reader knows which value this is.
        name = len(re.match(r'\s*(?:"(?:[^"\\]|\\.)*": )?', a[1:])[0])
        start = max(name, head - keep)

        def cut(line):
            end = len(line) - max(0, tail - keep)
            return line[:1 + name] + ("…" if start > name else "") + line[1 + start:end] + ("…" if end < len(line) else "")
        out[i], out[i + 1] = cut(a), cut(b)
    return out


def record_diff(row, bodies, full=False):
    """One record's lines: what was removed with `-`, what was added with `+`, a line of context around each."""
    kind, before = status(row), row["before"]
    old = body_lines(bodies[before["rev"]]) if kind in ("change", "retire") else []
    new = body_lines(bodies[row["rev"]]) if kind in ("change", "add") else []
    lines = [line for line in difflib.unified_diff(old, new, lineterm="", n=1) if not line.startswith(("---", "+++"))]
    lines = lines if full else focus(lines)
    if kind in ("change", "move"):
        moved = [f for f in PLACE if before.get(f) != row.get(f)]
        lines = [f"@ {f}: {before.get(f)} -> {row.get(f)}" for f in moved] + lines
    return lines


def short(rev):
    return rev[:12] if rev else "nothing"


def render(receipt, rows, bodies, limit=None, stat=False, full=False):
    """The text a reviewer reads: the receipt, a count of what the changeset does, then a diff a record."""
    counts = {}
    for row in rows:
        counts[status(row)] = counts.get(status(row), 0) + 1
    state = receipt["state"]
    if state == "promoted":
        state += f" at sequence {receipt['promotedSeq']} ({receipt['written']} of {receipt['rows']} rows written)"
    if state == "conflicted":
        state += f" ({receipt['conflictCount']} conflicts, nothing landed)"
    names = dict(add="added", change="changed", move="moved", retire="retired", same="unchanged", absent="already absent")
    out = [f"changeset  {receipt['key']}", f"author     {receipt['author']}", f"schema     {receipt['schemaGitSha']}",
           f"state      {state}",
           f"rows       {len(rows)}: " + ", ".join(f"{counts[k]} {names[k]}" for k in names if counts.get(k)),
           f"invalid    {receipt['invalid']} recorded as failing a schema that is not enforced"]
    for conflict in receipt.get("conflicts") or []:
        text = f"conflict   {conflict['kind']} {conflict['key']}: expected {short(conflict['expected'])}, found {short(conflict['actual'])}"
        if "expectedTail" in conflict:
            text += f"; expected the group to end at {conflict['expectedTail']}, found {conflict['actualTail']}"
        out.append(text)
    if stat:
        return "\n".join(out) + "\n"
    changed = [row for row in rows if status(row) not in ("same", "absent")]
    for row in changed[:limit]:
        kind, before = status(row), row["before"]
        where = "skipped, the record already held this" if receipt["state"] == "promoted" and row["landedSeq"] is None else \
            f"landed at sequence {row['landedSeq']}" if row["landedSeq"] is not None else "staged"
        revisions = f"{short(before and before['rev'])} -> {short(row.get('rev'))}"
        out += ["", f"{kind} {row['kind']} {row['key']}  [{revisions}]  {where}"]
        if before:
            out.append(f"  replaces the revision of {before['changeset']} by {before['author']} at sequence {before['seq']}")
        out += ["  " + line for line in record_diff(row, bodies, full)]
    if limit is not None and len(changed) > limit:
        out += ["", f"... and {len(changed) - limit} more records"]
    return "\n".join(out) + "\n"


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


def schema_bundle_stale(top):
    """Sources of the graph schema bundle that have changed since it was built: its header names each one's hash."""
    bundle = (Path(top) / "packages/convex-mirror/convex/lib/graphSchemaBundle.js").read_text(encoding="utf-8")
    sources = json.loads(re.search(r"^// sources: (\{.*\})$", bundle, re.M)[1])
    return sorted(path for path, digest in sources.items()
                  if not (Path(top) / path).exists() or sha((Path(top) / path).read_bytes()) != digest)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("action", choices=["enable-local", "tokens", "plan-pool", "plan-assembled", "plan-raw", "plan-shadow",
                                           "stage", "promote", "cut", "publish", "materialise", "materialise-graph", "compare",
                                           "compare-dump", "diff", "status", "bench", "normal-form"])
    parser.add_argument("paths", nargs="*")
    parser.add_argument("--changeset")
    parser.add_argument("--out")
    parser.add_argument("--chunk", type=int, default=2000)
    parser.add_argument("--rows", type=int, default=100, help="Rows a stage call carries at most")
    parser.add_argument("--publish", action="store_true")
    parser.add_argument("--rollback", action="store_true", help="publish: move publication back; an administrator's token")
    parser.add_argument("--as", dest="scope", choices=SCOPES, help="Use the saved token of this scope")
    parser.add_argument("--config", help="Another deployment's saved site and tokens, in place of this package's own")
    parser.add_argument("--stat", action="store_true", help="diff: the receipt and the counts only")
    parser.add_argument("--limit", type=int, help="diff: print at most this many records")
    parser.add_argument("--json", action="store_true", help="diff: print the review as JSON")
    parser.add_argument("--full", action="store_true", help="diff: print long changed lines whole")
    args = parser.parse_args()
    top = Path(git("rev-parse", "--show-toplevel"))
    config = Path(args.config) if args.config else top / "packages/convex-mirror/.convex/onco-evidence.json"
    saved = json.loads(config.read_bytes()) if config.exists() else {}
    site = os.getenv("ONCO_EVIDENCE_SITE") or saved.get("site", "")
    token = os.getenv("ONCO_EVIDENCE_TOKEN") or os.getenv("ONCO_MIRROR_TOKEN") or saved.get("token", "")
    if args.scope:
        token = saved.get("tokens", {}).get(args.scope, "")

    def save(**values):
        config.parent.mkdir(mode=0o700, exist_ok=True)
        with os.fdopen(os.open(config, os.O_CREAT | os.O_TRUNC | os.O_WRONLY, 0o600), "wb") as f:
            f.write(encode(values))
    if args.action == "enable-local":
        token = sys.stdin.read().strip()
        Client(site, token)("tip")
        save(site=site, token=token)
        return 0
    if args.action == "tokens":
        # The tokens stay in this machine's config, mode 0600. What is printed, and what the deployment is given
        # as ONCO_EVIDENCE_TOKENS, is their hashes: `convex env set ONCO_EVIDENCE_TOKENS '<the line printed>'`.
        Client(site, "x" * 32)
        tokens = {scope: secrets.token_hex(32) for scope in SCOPES}
        save(site=site, token=tokens["admin"], tokens=tokens)
        print(json.dumps({scope: sha(value.encode()) for scope, value in tokens.items()}))
        return 0
    if args.action == "materialise":
        print(json.dumps(materialise(args.paths[0], args.out)))
        return 0
    if args.action == "materialise-graph":
        print(json.dumps(materialise_graph(args.paths[0], args.out)))
        return 0
    if args.action in ("compare", "compare-dump"):
        result = (compare if args.action == "compare" else compare_dump)(*args.paths)
        print(json.dumps(result))
        return 0 if result["match"] else 1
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
    elif args.action == "plan-shadow":
        kinds, rows = dump_rows(args.paths[0])
        stale = schema_bundle_stale(top) if set(kinds) - {"paper-result", "raw-result"} else []
        if stale:
            raise SystemExit("Rebuild and redeploy the graph schema bundle (node scripts/convex/build-graph-schema.mjs); changed: "
                             + ", ".join(stale))
        rows, counts = plan_shadow(client, kinds, rows)
        Path(args.out).write_bytes(encode(changeset(args.changeset, rows, schema, "shadow")))
        print(json.dumps(dict(changeset=args.changeset, rows=len(rows), kinds=counts)))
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
    elif args.action == "diff":
        receipt, rows, bodies = review(client, args.paths[0])
        if args.json:
            print(json.dumps(dict(changeset=receipt, records=[dict(row, status=status(row), diff=record_diff(row, bodies, True))
                                                              for row in rows[:args.limit]]), ensure_ascii=False))
        else:
            sys.stdout.write(render(receipt, rows, bodies, args.limit, args.stat, args.full))
    elif args.action == "publish":
        result = publish(client, int(args.paths[0]), args.rollback)
        print(json.dumps(result))
        return 0 if result["ok"] else 1
    elif args.action == "bench":
        for result in bench(client, args.paths, [9, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000]):
            print(json.dumps(result))
    elif args.action == "normal-form":
        print(json.dumps(normal_form(client, args.paths[0])))
    elif args.action == "cut":
        result = cut(client, args.out, publish=args.publish)
        print(json.dumps(result))
        return 0 if result.get("publication", dict(ok=True))["ok"] else 1
    else:
        print(json.dumps(dict(client("tip"), published=client("published"))))
    return 0


if __name__ == "__main__":
    sys.exit(main())
