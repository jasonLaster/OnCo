"""Replay immutable Git snapshots into an optional, write-only Convex shadow."""
import argparse
import base64
import concurrent.futures
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

ARCHIVE = "research/paper-archive"
LEDGER = "docs/ingestion/ledger.jsonl"
MANIFEST = ARCHIVE + "/manifest.json"
LIMIT = 320 * 1024
PREFIX = b"onco-mirror-v1\n"


def git(*args):
    return subprocess.check_output(["git", *args])


def encode(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def batches(items, limit=128, size=lambda _: 1, budget=LIMIT):
    group, total = [], 0
    for item in items:
        n = size(item)
        if n > budget:
            raise ValueError("Single item exceeds batch budget")
        if group and (len(group) == limit or total + n > budget):
            yield group
            group, total = [], 0
        group.append(item)
        total += n
    if group:
        yield group


def rows(path, data):
    if path == LEDGER:
        for i, line in enumerate(data.splitlines()):
            event = json.loads(line)
            yield "ledger", str(event.get("pmid", "")), i, event
    elif path == MANIFEST:
        for i, (key, entry) in enumerate(sorted(json.loads(data).items())):
            yield "archive", entry["pmid"], i, {"key": key, "entry": entry}
    elif re.fullmatch(r"src/data/[^/]*paper-results[^/]*\.json", path):
        for pmid, group in json.loads(data).items():
            if not isinstance(group, list):
                raise ValueError(f"Unexpected results shape in {path}")
            for i, result in enumerate(group):
                yield "result", pmid, i, result


def parts(path, data):
    # Preserve the exact source as well as indexable results. No evaluation of TS from Git.
    for i in range(0, len(data) or 1, 192 * 1024):
        yield "raw", base64.b64encode(data[i:i + 192 * 1024]).decode()
    records = (dict(collection=c, pmid=str(p), ordinal=i, payload=encode(r).decode())
               for c, p, i, r in rows(path, data))
    for chunk in batches(records, 256, lambda r: len(encode(r)) + 1):
        yield "rows", chunk


def index(commit):
    paths = {}
    for row in git("ls-tree", "-rz", commit, "--", "src/data", LEDGER, ARCHIVE).split(b"\0"):
        if not row:
            continue
        meta, path = row.decode().split("\t", 1)
        mode, kind, oid = meta.split()
        if kind != "blob" or mode not in ("100644", "100755"):
            raise ValueError("Unexpected file type " + path)
        paths[path] = oid
    return paths


def archive(entries, paths, local):
    expected = set()
    for key, entry in sorted(entries.items()):
        xml = entry["files"]["article.xml"]["sha256"]
        for name, meta in sorted(entry["files"].items()):
            path = f"{ARCHIVE}/files/{key}/{name}"
            if meta["tracked"]:
                if entry["license"] not in ("CC BY", "CC0"):
                    raise ValueError("Unexpected portable rights " + key)
                expected.add(path)
                source = paths[path]
            elif local:
                source = Path(".cache/paper-archive", key, xml, name).resolve()
                if not source.is_relative_to(Path(".cache/paper-archive").resolve()):
                    raise ValueError("Unsafe archive path")
            else:
                continue
            yield dict(path=path, kind="blob", digest=meta["sha256"], bytes=meta["bytes"]), source
    if expected != {p for p in paths if p.startswith(ARCHIVE + "/files/")}:
        raise ValueError("Archive files and manifest differ")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("Unexpected redirect")


class Client:
    def __init__(self, site, token, local, *, timeout=125, attempts=6):
        self.timeout, self.attempts = timeout, attempts
        if re.fullmatch(r"http://127\.0\.0\.1:\d+", site):
            self.upload_origin = r"http://127\.0\.0\.1:\d+"
        elif not local and re.fullmatch(r"https://[a-z0-9-]+(?:\.[a-z0-9-]+)*\.convex\.site", site):
            self.upload_origin = re.escape(site[:-4] + "cloud")
        else:
            raise ValueError("Expected a Convex site URL. Complete archives require loopback.")
        if len(token) < 32:
            raise ValueError("Set a private mirror token")
        self.token = token
        self.site = site

    def post(self, url, data, headers):
        req = urllib.request.Request(url, data=data, headers=headers)
        opener = urllib.request.build_opener(NoRedirect, urllib.request.ProxyHandler({}))
        for attempt in range(self.attempts):
            try:
                with opener.open(req, timeout=self.timeout) as response:
                    return json.load(response)
            except urllib.error.HTTPError as error:
                # Only replay idempotent API calls. Direct file POSTs allocate fresh storage IDs.
                if attempt + 1 == self.attempts or url != self.site + "/mirror" or error.code not in (429, 500, 502, 503, 504):
                    raise
                if error.code == 500 and b"Too many writes" not in error.read():
                    raise
                time.sleep(min(8, 2 ** attempt))

    def __call__(self, op, **args):
        return self.post(self.site + "/mirror", encode(dict(op=op, args=args)),
                         {"Authorization": "Bearer " + self.token, "Content-Type": "application/json"})

    def blob(self, pair):
        ref, source = pair
        data = source.read_bytes() if isinstance(source, Path) else git("cat-file", "blob", source)
        if len(data) != ref["bytes"] or sha(data) != ref["digest"]:
            raise ValueError("Source mismatch " + ref["path"])
        url = self("upload")
        if not re.fullmatch(self.upload_origin + r"/api/storage/upload\?.+", url):
            raise ValueError("Unexpected upload destination")
        result = self.post(url, data, {"Content-Type":"application/octet-stream"})
        self("attach", storage=result["storageId"], digest=ref["digest"], bytes=len(data))


def mirror(client, commit, local=False, verify=False, session=None):
    rev = dict(commit=commit, format="v1-local" if local else "v1-portable")
    existing = client("status", **rev) if client else None
    if existing and not verify:
        return dict(**rev, root=existing, alreadyPresent=True)
    if client and not verify:
        parents = git("rev-list", "--parents", "-n1", commit).decode().split()[1:]
        for parent in parents:
            if not git("diff", "--name-only", parent, commit, "--", "src/data", ARCHIVE, LEDGER):
                root = client("status", commit=parent, format=rev["format"])
                if root:
                    if client("seal", **rev, root=root) != root:
                        raise ValueError("Parent edition mismatch")
                    return dict(**rev, root=root, reusedParent=parent, uploaded=0)
    use_cache = session is not None and not verify
    cached_files = session.setdefault("files", {}) if use_cache else {}
    known = session.setdefault("known", set()) if use_cache else None
    paths = index(commit)
    entries = json.loads(git("cat-file", "blob", paths[MANIFEST])) if MANIFEST in paths else {}
    files = list(archive(entries, paths, local))
    refs = [ref for ref, _ in files]
    stats = dict(**rev, files=0, blobs=len(files), result=0, ledger=0, archive=0, uploaded=0)
    pending = {}
    stage_cache = {}

    def transfer():
        if not client:
            pending.clear()
            stage_cache.clear()
            return
        if pending:
            if verify:
                def check(digest):
                    if sha(PREFIX + encode(client("read", digest=digest))) != digest:
                        raise ValueError("Readback mismatch " + digest)
                with concurrent.futures.ThreadPoolExecutor(max_workers=4) as readers:
                    list(readers.map(check, pending))
            else:
                to_check = [d for d in pending if known is None or d not in known]
                missing = client("missing", digests=to_check) if to_check else []
                parts_to_put = (dict(digest=d, body=pending[d]) for d in missing)
                for group in batches(parts_to_put, 8, lambda r: len(r["body"].encode()), 1024 * 1024):
                    client("put", entries=group)
                    stats["uploaded"] += len(group)
                if known is not None:
                    known.update(to_check)
            pending.clear()
        if stage_cache:
            cached_files.update(stage_cache)
            stage_cache.clear()

    def add(kind, data, **fields):
        body = encode(dict(kind=kind, data=data))
        digest = sha(PREFIX + body)
        if known is None or digest not in known:
            pending[digest] = body.decode()
            if len(pending) >= 128:
                transfer()
        return dict(kind=kind, digest=digest, **fields)

    if client:
        unique = {ref["digest"]:(ref, source) for ref, source in files}
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            to_check = list(unique) if known is None else [d for d in unique if d not in known]
            for group in batches(to_check):
                if verify:
                    def check_blob(d):
                        if client("read", digest=d) != dict(sha256=d, bytes=unique[d][0]["bytes"]):
                            raise ValueError("Blob metadata mismatch")
                    list(pool.map(check_blob, group))
                else:
                    missing = client("missing", digests=group)
                    list(pool.map(client.blob, (unique[d] for d in missing)))
                    stats["uploaded"] += len(missing)
                    if known is not None:
                        known.update(group)

    cat = None
    try:
        for path, oid in sorted(paths.items()):
            if path.startswith(ARCHIVE + "/files/"):
                continue
            stats["files"] += 1
            hit = cached_files.get((path, oid)) if use_cache else None
            if hit is not None:
                file_refs, counts = hit
                refs.extend(file_refs)
                for col, n in counts.items():
                    stats[col] += n
                continue
            if cat is None:
                cat = subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            cat.stdin.write((oid + "\n").encode())
            cat.stdin.flush()
            name, kind, length = cat.stdout.readline().split()
            data = cat.stdout.read(int(length))
            if name.decode() != oid or kind != b"blob" or cat.stdout.read(1) != b"\n":
                raise ValueError("Git read failed")
            file_refs = []
            counts = {}
            for part, (kind, content) in enumerate(parts(path, data)):
                if kind == "rows":
                    for row in content:
                        col = row["collection"]
                        stats[col] += 1
                        counts[col] = counts.get(col, 0) + 1
                ref = add(kind, content, path=path, part=part, oid=oid)
                refs.append(ref)
                file_refs.append(ref)
            if use_cache:
                stage_cache[(path, oid)] = (file_refs, counts)
    finally:
        if cat is not None:
            cat.stdin.close()
            cat.stdout.close()
            cat.wait()
    transfer()
    if not refs:
        raise ValueError("No data to mirror")
    while True:
        refs = [add("page", group) for group in batches(refs)]
        transfer()
        if len(refs) == 1:
            break
    stats["root"] = refs[0]["digest"]
    if verify and existing != stats["root"]:
        raise ValueError("Edition digest mismatch")
    if client and not verify and client("seal", root=stats["root"], **rev) != stats["root"]:
        raise ValueError("Failed to seal")
    return stats


def revision(name):
    return git("rev-parse", "--verify", "--end-of-options", name + "^{commit}").decode().strip()


def drain(client, queue, local):
    with (queue / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        failed = 0
        session = {}
        for job in sorted(queue.glob("*.pending")):
            try:
                result = mirror(client, job.stem, local, session=session)
                print(json.dumps(result), flush=True)
                job.unlink()
            except Exception as error:
                # Neither file contents nor credentials nor signed upload URLs belong in logs.
                print(job.stem, type(error).__name__, getattr(error, "code", ""), "pending", flush=True)
                failed += 1
                if isinstance(error, (OSError, TimeoutError)):
                    break
        return int(bool(failed))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["enable-local", "disable-local", "plan", "sync", "verify", "enqueue", "drain", "status"])
    parser.add_argument("revision", nargs="?", default="HEAD")
    parser.add_argument("--since", help="Replay all data-changing commits after this ancestor")
    args = parser.parse_args()
    os.chdir(git("rev-parse", "--show-toplevel").decode().strip())
    local = os.getenv("ONCO_MIRROR_LOCAL_ARCHIVE") == "1"
    site = os.getenv("ONCO_MIRROR_SITE", "")
    config = Path("packages/convex-mirror/.convex/onco-local.json")
    if args.action == "disable-local":
        config.unlink(missing_ok=True)
        return 0
    if args.action == "enable-local":
        token = sys.stdin.read().strip()
        if not re.fullmatch(r"http://127\.0\.0\.1:\d+", site):
            raise ValueError("Specify a loopback ONCO_MIRROR_SITE")
        Client(site, token, True)("missing", digests=[])
        config.parent.mkdir(mode=0o700, exist_ok=True)
        temp = config.with_suffix(".tmp")
        with os.fdopen(os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "wb") as f:
            f.write(encode(dict(site=site, token=token, local=local)))
        temp.replace(config)
        return 0
    token = os.getenv("ONCO_MIRROR_TOKEN", "")
    if not site and config.exists():
        saved = json.loads(config.read_bytes())
        site, token, local = saved["site"], saved["token"], saved["local"]
        if not re.fullmatch(r"http://127\.0\.0\.1:\d+", site):
            raise ValueError("Saved credentials are only for loopback")
    if args.action == "plan":
        print(json.dumps(mirror(None, revision(args.revision), local)))
        return 0
    if not site:
        raise ValueError("Set ONCO_MIRROR_SITE")
    # Queues are worktree-, destination- and policy-specific. A hosted sync must never
    # consume pending local archive jobs.
    state = Path(git("rev-parse", "--git-path", "onco-mirror").decode().strip())
    queue = state / sha(encode([site, local]))[:24]
    queue.mkdir(mode=0o700, parents=True, exist_ok=True)
    commit = revision(args.revision)
    if args.action == "enqueue":
        (queue / (commit + ".pending")).touch()
        with (queue / "sync.log").open("ab") as log:
            subprocess.Popen([sys.executable, str(Path(__file__).resolve()), "drain"],
                             stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
        return 0
    client = Client(site, token, local)
    if args.action == "status":
        print(json.dumps(dict(pending=sorted(p.stem for p in queue.glob("*.pending")),
                              root=client("status", commit=commit, format="v1-local" if local else "v1-portable"))))
        return 0
    if args.action == "drain":
        return drain(client, queue, local)
    if args.since:
        start = revision(args.since)
        git("merge-base", "--is-ancestor", start, commit)
        session = None if args.action == "verify" else {}
        for oid in git("rev-list", "--reverse", "--full-history", start + ".." + commit,
                       "--", "src/data", ARCHIVE, LEDGER).decode().splitlines():
            print(json.dumps(mirror(client, oid, local, args.action == "verify", session=session)), flush=True)
        print(json.dumps(mirror(client, commit, local, args.action == "verify", session=session)))
        return 0
    print(json.dumps(mirror(client, commit, local, args.action == "verify")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
