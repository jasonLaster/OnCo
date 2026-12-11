#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["modal==1.5.2"]
# ///
"""Run OnCo's CPU- and memory-heavy work (gates, scripts) on Modal sandboxes, and trace every run locally.

  onco_modal.py run --worktree PATH [--gates validate,typecheck,lint,vitest|all] [--shards 6]
                    [--cmd NAME='shell command' ...] [--pull PATH ...] [--where modal|local] [--label TEXT]
  onco_modal.py base [--worktree PATH] [--list]    build (or list) the repository snapshot for HEAD
  onco_modal.py report [--last N] [--json]
  onco_modal.py show RUN_DIR_OR_ID
  onco_modal.py timings [--rebuild] [--top N]       the per-file test durations sharding uses

Remote runs start from a snapshot of the repository at a commit (dependencies installed, all of src/data in
place), and upload only the files that differ from it. Test files are split across shards by their measured
durations. State lives in ~/.onco-modal/: traces/<run-id>/, bases.json, test-timings.json.
"""
from __future__ import annotations

import argparse, asyncio, base64, hashlib, io, json, os, re, secrets, shlex, socket, statistics, subprocess, sys
import tarfile, time
from datetime import datetime, timezone
from pathlib import Path

HOME = Path(os.environ.get("ONCO_MODAL_HOME", Path.home() / ".onco-modal"))
TRACE_ROOT = HOME / "traces"
BASES = HOME / "bases.json"
TIMINGS = HOME / "test-timings.json"
APP_NAME = "onco-gates"
REMOTE_REPO = "/repo"
# Untracked files are uploaded only from these folders, so scratch files, screenshots and anything private
# that happens to sit in a worktree stay on the laptop. Bases are built with `git archive`: committed files only.
UNTRACKED_DIRS = ("src/", "scripts/", "packages/", "mcp/", "docs/", "public/", "tests/")
# vitest.config.ts `include`
TEST_FILE = re.compile(r"^(src/.+\.test\.ts|scripts/.+\.test\.ts|packages/[^/]+/src/.+\.test\.ts)$")
SLOW = "600000"
ENV = {"SLOW_TEST_MS": SLOW, "CI": "1", "NODE_OPTIONS": "--max-old-space-size=16384", "FORCE_COLOR": "0", "NO_COLOR": "1"}

# name -> (command, cpu, memory MiB). vitest shards are planned at run time.
GATES = {
    "validate": ("npm run -s validate", 2, 8192),
    "typecheck": ("npm run -s typecheck", 4, 24576),
    "lint": ("npm run -s lint", 4, 16384),
}


# ---------------------------------------------------------------- trace

class Trace:
    def __init__(self, run_id: str):
        self.dir = TRACE_ROOT / run_id
        (self.dir / "jobs").mkdir(parents=True, exist_ok=True)
        self.t0 = time.monotonic()
        self._ev = open(self.dir / "events.jsonl", "a")

    def event(self, phase: str, event: str, job: str | None = None, **kw):
        rec = {"t": round(time.monotonic() - self.t0, 3), "at": datetime.now(timezone.utc).isoformat(),
               "phase": phase, "event": event, **({"job": job} if job else {}), **kw}
        self._ev.write(json.dumps(rec) + "\n"); self._ev.flush()

    def write(self, name: str, obj):
        (self.dir / name).write_text(json.dumps(obj, indent=2, default=str) + "\n")


def git(wt: Path, *a: str, check=True) -> str:
    return subprocess.run(["git", "-C", str(wt), *a], capture_output=True, text=True, check=check).stdout


def zlist(s: str) -> list[str]:
    return [p for p in s.split("\0") if p]


def untracked(wt: Path) -> tuple[list[str], list[str]]:
    allp = zlist(git(wt, "ls-files", "-z", "-o", "--exclude-standard"))
    keep = [p for p in allp if p.startswith(UNTRACKED_DIRS)]
    return keep, [p for p in allp if not p.startswith(UNTRACKED_DIRS)]


def load_json(p: Path, default):
    try:
        return json.loads(p.read_text())
    except (OSError, ValueError):
        return default


def save_json(p: Path, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp"); tmp.write_text(json.dumps(obj, indent=2) + "\n"); tmp.replace(p)


# ---------------------------------------------------------------- images and bases

def deps_key(wt: Path, node: str) -> str:
    h = hashlib.sha256((wt / "package-lock.json").read_bytes() + (wt / "package.json").read_bytes() + node.encode())
    return h.hexdigest()[:16]


def deps_image(wt: Path, node: str):
    import modal
    return (modal.Image.from_registry(f"node:{node}-bookworm")
            .apt_install("git", "time", "ca-certificates")
            .add_local_file(str(wt / "package.json"), f"{REMOTE_REPO}/package.json", copy=True)
            .add_local_file(str(wt / "package-lock.json"), f"{REMOTE_REPO}/package-lock.json", copy=True)
            .run_commands(f"cd {REMOTE_REPO} && npm ci --no-audit --no-fund"))


async def build_base(wt: Path, sha: str, node: str, trace: Trace | None = None) -> dict:
    """Snapshot a sandbox holding the dependency image plus the repository at `sha` (committed files only)."""
    import modal
    ev = trace.event if trace else (lambda *a, **k: None)
    t0 = time.monotonic(); ev("base", "start", sha=sha)
    HOME.mkdir(parents=True, exist_ok=True)
    tar = HOME / f"base-{sha[:12]}.tgz"
    subprocess.run(["git", "-C", str(wt), "archive", "--format=tar.gz", "-o", str(tar), sha], check=True)
    size = tar.stat().st_size
    app = await modal.App.lookup.aio(APP_NAME, create_if_missing=True)
    img = deps_image(wt, node).add_local_file(str(tar), "/base.tgz", copy=False)
    sb = await modal.Sandbox.create.aio(image=img, app=app, cpu=4, memory=8192, timeout=1800, workdir=REMOTE_REPO)
    try:
        p = await sb.exec.aio("sh", "-c", f"tar xzf /base.tgz -C {REMOTE_REPO} && echo {sha} > /base-sha")
        await p.wait.aio()
        if p.returncode != 0:
            raise RuntimeError(f"extract failed: {await p.stderr.read.aio()}")
        image = await sb.snapshot_filesystem.aio(timeout=600)
    finally:
        await sb.terminate.aio()
        tar.unlink(missing_ok=True)
    rec = {"sha": sha, "image_id": image.object_id, "node": node, "deps": deps_key(wt, node), "tar_bytes": size,
           "created": datetime.now(timezone.utc).isoformat(), "build_s": round(time.monotonic() - t0, 1)}
    bases = load_json(BASES, [])
    bases.append(rec); save_json(BASES, bases)
    ev("base", "end", **rec)
    return rec


def changed_since(wt: Path, sha: str) -> tuple[list[str], list[str]]:
    """Files that differ between commit `sha` and the worktree as it is on disk: (to upload, to delete)."""
    names = zlist(git(wt, "diff", "--name-only", "--no-renames", "-z", sha))
    up, rm = [], []
    for p in names:
        (up if (wt / p).is_file() or (wt / p).is_symlink() else rm).append(p)
    keep, _ = untracked(wt)
    return sorted(set(up + keep)), rm


async def choose_base(wt: Path, node: str, args, trace: Trace) -> tuple[dict, list[str], list[str]]:
    key = deps_key(wt, node)
    best = None
    for b in load_json(BASES, []):
        if b["deps"] != key or b["node"] != node:
            continue
        if subprocess.run(["git", "-C", str(wt), "cat-file", "-e", f"{b['sha']}^{{commit}}"], capture_output=True).returncode:
            continue
        up, rm = changed_since(wt, b["sha"])
        if best is None or len(up) + len(rm) < len(best[1]) + len(best[2]):
            best = (b, up, rm)
    head = git(wt, "rev-parse", "HEAD").strip()
    if best is None or len(best[1]) + len(best[2]) > args.rebase_after:
        why = "none cached" if best is None else f"{len(best[1]) + len(best[2])} files differ from the nearest"
        print(f"building a repository snapshot at {head[:9]} ({why})", flush=True)
        b = await build_base(wt, head, node, trace)
        up, rm = changed_since(wt, head)
        best = (b, up, rm)
    return best


def pack(wt: Path, files: list[str]) -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=1) as tf:
        for p in files:
            tf.add(wt / p, arcname=p, recursive=False)
    return buf.getvalue()


# ---------------------------------------------------------------- sharding

def test_files(wt: Path) -> list[str]:
    files = zlist(git(wt, "ls-files", "-z")) + untracked(wt)[0]
    return sorted({p for p in files if TEST_FILE.match(p) and (wt / p).is_file()})


def ingest_vitest_json(path: Path, timings: dict) -> int:
    n = 0
    for tr in load_json(path, {}).get("testResults", []):
        try:
            rel = re.sub(r"^.*?/(?=(src|scripts|packages)/)", "", tr["name"])
            secs = (tr["endTime"] - tr["startTime"]) / 1000
        except (KeyError, TypeError):
            continue
        if secs <= 0:
            continue
        old = timings.get(rel)
        timings[rel] = round(secs if old is None else 0.5 * old + 0.5 * secs, 3)  # smooth run-to-run noise
        n += 1
    return n


def plan_shards(files: list[str], n: int, timings: dict, workers: int, per_file: float) -> list[dict]:
    """Assign files, longest first, to the shard whose estimated finish grows least.

    A shard runs `workers` files at once, so it finishes at about max(longest file, total / workers), not at the sum.
    Each file also costs `per_file` seconds of import and transform that vitest's per-file times leave out
    (about half of every shard's time in the December 2026 traces). An unknown file costs the median.
    """
    known = [timings[f] for f in files if f in timings]
    guess = statistics.median(known) if known else 1.0
    cost = {f: timings.get(f, guess) + per_file for f in files}
    bins = [{"files": [], "sum": 0.0, "max": 0.0} for _ in range(n)]
    est = lambda s, m: max(m, s / workers)
    for f in sorted(files, key=lambda f: -cost[f]):
        b = min(bins, key=lambda b: (est(b["sum"] + cost[f], max(b["max"], cost[f])), b["sum"]))
        b["files"].append(f); b["sum"] += cost[f]; b["max"] = max(b["max"], cost[f])
    out = []
    for b in bins:
        if b["files"]:
            out.append({"files": b["files"], "est_s": round(est(b["sum"], b["max"]), 1),
                        "unknown": sum(1 for f in b["files"] if f not in timings)})
    return out


def vitest_cache_seed(timings: dict) -> str:
    """Shell that writes vitest's results cache, so its sequencer starts the slowest files first.

    Vitest 5 keeps durations in node_modules/.vite/vitest/<sha1 of the project name, "" here>/results.json. A fresh
    sandbox has none, so a two-minute file can be picked last: search-health.test.ts started at 264 s of 383.
    """
    results = [[f":{f}", {"duration": round(s * 1000), "failed": False}] for f, s in timings.items()]
    body = json.dumps({"version": "__V__", "results": results})
    d = "node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709"
    return (f"mkdir -p {d} && V=$(node -p \"require('vitest/package.json').version\") && "
            f"printf '%s' {shlex.quote(body)} | sed \"s/__V__/$V/\" > {d}/results.json")


def vitest_cmd(files: list[str], cpu: int, root: str, out: str) -> str:
    # --maxWorkers must be explicit: inside a container os.cpus() reports the host's cores, not the quota.
    # Filters are absolute paths, because vitest matches a filter as a substring of the file's path.
    paths = " ".join(shlex.quote(f"{root}/{f}") for f in files)
    return (f"npx vitest run --maxWorkers={cpu} --testTimeout={SLOW} --hookTimeout={SLOW} "
            f"--reporter=default --reporter=json --outputFile={out} {paths}")


# ---------------------------------------------------------------- jobs

def plan_jobs(args, wt: Path, root: str) -> tuple[list[dict], dict]:
    jobs, shard_info = [], {}
    for g in [g for g in (args.gates or "").split(",") if g]:
        if g == "vitest":
            timings = load_json(TIMINGS, {})
            files = test_files(wt)
            shards = plan_shards(files, args.shards, timings, args.vitest_cpu, args.per_file_s)
            shard_info = {"files": len(files), "timed": sum(1 for f in files if f in timings),
                          "est_s": [s["est_s"] for s in shards], "per_file_s": args.per_file_s}
            seed = vitest_cache_seed({f: timings[f] for f in files if f in timings}) if root == REMOTE_REPO else ""
            for i, s in enumerate(shards, 1):
                name = f"vitest-{i}of{len(shards)}"
                out = f"/tmp/{name}.json" if root == REMOTE_REPO else "{TRACE}/vitest/" + name + ".json"
                cmd = vitest_cmd(s["files"], args.vitest_cpu, root, out)
                jobs.append({"name": name, "cmd": f"{seed} && {cmd}" if seed else cmd,
                             "cpu": args.vitest_cpu, "mem": args.vitest_mem, "vitest_json": out,
                             "est_s": s["est_s"], "test_files": len(s["files"]), "unknown_files": s["unknown"]})
        elif g in GATES:
            c, cpu, mem = GATES[g]
            jobs.append({"name": g, "cmd": c, "cpu": cpu, "mem": mem})
        else:
            sys.exit(f"unknown gate {g!r}; known: {', '.join([*GATES, 'vitest'])}")
    for spec in args.cmd or []:
        name, _, c = spec.partition("=")
        if not c:
            sys.exit(f"--cmd needs NAME='command', got {spec!r}")
        jobs.append({"name": re.sub(r"[^\w.-]", "_", name), "cmd": c, "cpu": args.cpu, "mem": args.memory})
    if not jobs:
        sys.exit("nothing to run: give --gates and/or --cmd")
    return jobs, shard_info


async def run_modal(job: dict, image, overlay: bytes, deletions: list[str], trace: Trace, pulls: list[str], args) -> dict:
    import modal
    name = job["name"]
    log = open(trace.dir / "jobs" / f"{name}.log", "w")
    res = {"job": name, "cpu": job["cpu"], "memory_mb": job["mem"], "where": "modal",
           **{k: job[k] for k in ("est_s", "test_files", "unknown_files") if k in job}}
    t = time.monotonic(); trace.event("sandbox", "start", name)
    app = await modal.App.lookup.aio(APP_NAME, create_if_missing=True)
    sb = await modal.Sandbox.create.aio(image=image, app=app, cpu=job["cpu"], memory=job["mem"],
                                        timeout=args.timeout, workdir=REMOTE_REPO)
    res["sandbox_id"] = sb.object_id
    res["sandbox_create_s"] = round(time.monotonic() - t, 2)
    trace.event("sandbox", "end", name, sandbox_id=sb.object_id, seconds=res["sandbox_create_s"])
    try:
        t = time.monotonic(); trace.event("overlay", "start", name, bytes=len(overlay), deletions=len(deletions))
        p = await sb.exec.aio("sh", "-c", f"base64 -d | tar xzf - -C {REMOTE_REPO}")
        p.stdin.write(base64.b64encode(overlay)); p.stdin.write_eof(); await p.stdin.drain.aio()
        await p.wait.aio()
        if p.returncode != 0:
            raise RuntimeError(f"overlay failed: {await p.stderr.read.aio()}")
        if deletions:
            p = await sb.exec.aio("sh", "-c", f"cd {REMOTE_REPO} && xargs -0 rm -f --")
            p.stdin.write("\0".join(deletions).encode()); p.stdin.write_eof(); await p.stdin.drain.aio()
            await p.wait.aio()
        res["overlay_s"] = round(time.monotonic() - t, 2)
        trace.event("overlay", "end", name, seconds=res["overlay_s"])
        env = " ".join(f"{k}={shlex.quote(v)}" for k, v in ENV.items())
        wrapped = f"cd {REMOTE_REPO} && env {env} /usr/bin/time -o /tmp/rusage -f '%e %U %S %M' sh -c {shlex.quote(job['cmd'])}"
        t = time.monotonic(); trace.event("command", "start", name)
        p = await sb.exec.aio("bash", "-c", f"{wrapped} 2>&1", timeout=args.timeout)
        async for line in p.stdout:
            log.write(line); log.flush()
        await p.wait.aio()
        res["exit"] = p.returncode
        res["wall_s"] = round(time.monotonic() - t, 2)
        r = await sb.exec.aio("cat", "/tmp/rusage")
        # GNU time prepends "Command exited with non-zero status N" on failure; the figures are on the last line.
        lines = (await r.stdout.read.aio()).strip().splitlines(); ru = lines[-1].split() if lines else []
        if len(ru) >= 4:
            res.update(cmd_elapsed_s=float(ru[0]), user_s=float(ru[1]), sys_s=float(ru[2]), max_rss_mb=round(int(ru[3]) / 1024))
        trace.event("command", "end", name, exit=res["exit"], seconds=res["wall_s"])
        if job.get("vitest_json"):
            r = await sb.exec.aio("cat", job["vitest_json"]); body = await r.stdout.read.aio()
            if body.strip():
                (trace.dir / "vitest").mkdir(exist_ok=True)
                (trace.dir / "vitest" / f"{name}.json").write_text(body)
        if pulls:
            t = time.monotonic()
            q = " ".join(shlex.quote(x) for x in pulls)
            r = await sb.exec.aio("bash", "-c", f"cd {REMOTE_REPO} && tar czf - --ignore-failed-read {q} 2>/dev/null | base64 -w0")
            data = base64.b64decode(await r.stdout.read.aio())
            out = trace.dir / "pulled" / name; out.mkdir(parents=True, exist_ok=True)
            with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tf:
                tf.extractall(out, filter="data")
            res["pulled_to"] = str(out)
            trace.event("pull", "end", name, seconds=round(time.monotonic() - t, 2), bytes=len(data))
    except Exception as e:  # noqa: BLE001 - record it, then fail the job
        res["exit"] = res.get("exit", 99); res["error"] = repr(e)
        trace.event("error", "error", name, error=repr(e))
    finally:
        await sb.terminate.aio()
        log.close()
    return res


async def run_local(job: dict, wt: Path, trace: Trace, sem: asyncio.Semaphore) -> dict:
    name = job["name"]
    res = {"job": name, "where": "local", "loadavg_before": os.getloadavg(),
           **{k: job[k] for k in ("est_s", "test_files", "unknown_files") if k in job}}
    (trace.dir / "vitest").mkdir(exist_ok=True)
    cmd = job["cmd"].replace("{TRACE}", str(trace.dir))
    async with sem:
        def go():
            with open(trace.dir / "jobs" / f"{name}.log", "w") as log:
                p = subprocess.Popen(["bash", "-c", cmd], cwd=wt, stdout=log, stderr=subprocess.STDOUT,
                                     env={**os.environ, **ENV})
                _, status, ru = os.wait4(p.pid, 0)
                return os.waitstatus_to_exitcode(status), ru
        t = time.monotonic(); trace.event("command", "start", name)
        code, ru = await asyncio.to_thread(go)
        res.update(exit=code, wall_s=round(time.monotonic() - t, 2), user_s=round(ru.ru_utime, 2),
                   sys_s=round(ru.ru_stime, 2),
                   max_rss_mb=round(ru.ru_maxrss / (1024 * 1024 if sys.platform == "darwin" else 1024)))
        trace.event("command", "end", name, exit=code, seconds=res["wall_s"])
    return res


async def cmd_run(args) -> int:
    wt = Path(args.worktree).resolve()
    branch = git(wt, "rev-parse", "--abbrev-ref", "HEAD").strip()
    run_id = f"{datetime.now().strftime('%Y%m%d-%H%M%S')}-{re.sub(r'[^\w.-]', '-', branch)[-40:]}-{args.where}-{secrets.token_hex(2)}"
    trace = Trace(run_id)
    root = REMOTE_REPO if args.where == "modal" else str(wt)
    jobs, shard_info = plan_jobs(args, wt, root)
    _, skipped = untracked(wt)
    meta = {"run_id": run_id, "label": args.label, "where": args.where, "worktree": str(wt), "branch": branch,
            "head": git(wt, "rev-parse", "HEAD").strip(), "dirty_files": len(git(wt, "status", "--porcelain").splitlines()),
            "host": socket.gethostname(), "loadavg_start": os.getloadavg(), "node": args.node, "argv": sys.argv,
            "t3_thread": os.environ.get("T3_THREAD_ID"), "started": datetime.now(timezone.utc).isoformat(),
            "untracked_skipped": skipped[:200], "untracked_skipped_count": len(skipped), "shards": shard_info,
            "jobs": [{k: v for k, v in j.items() if k != "cmd" or len(v) < 400} for j in jobs]}
    trace.write("meta.json", meta)
    print(f"trace: {trace.dir}", flush=True)
    if shard_info:
        print(f"vitest: {shard_info['files']} files ({shard_info['timed']} with timings), estimated shard seconds "
              f"{shard_info['est_s']}", flush=True)
    t_all = time.monotonic()
    if args.where == "local":
        sem = asyncio.Semaphore(args.local_parallel)
        results = await asyncio.gather(*(run_local(j, wt, trace, sem) for j in jobs))
    else:
        import modal
        t = time.monotonic(); trace.event("base", "choose")
        base, up, rm = await choose_base(wt, args.node, args, trace)
        overlay = pack(wt, up)
        meta["base"] = {"sha": base["sha"], "image_id": base["image_id"], "upload_files": len(up),
                        "delete_files": len(rm), "overlay_bytes": len(overlay), "prepare_s": round(time.monotonic() - t, 2)}
        trace.write("meta.json", meta)
        print(f"base {base['sha'][:9]}: uploading {len(up)} files ({len(overlay) / 1e6:.2f} MB), deleting {len(rm)}", flush=True)
        image = modal.Image.from_id(base["image_id"])
        results = await asyncio.gather(*(run_modal(j, image, overlay, rm, trace, args.pull or [], args) for j in jobs))
    total = round(time.monotonic() - t_all, 2)
    timings = load_json(TIMINGS, {})
    if sum(ingest_vitest_json(f, timings) for f in (trace.dir / "vitest").glob("*.json")) if (trace.dir / "vitest").exists() else 0:
        save_json(TIMINGS, timings)
    failed = [r["job"] for r in results if r.get("exit") != 0]
    summary = {"run_id": run_id, "where": args.where, "branch": branch, "label": args.label, "total_s": total,
               "ok": not failed, "failed": failed, "jobs": results,
               "finished": datetime.now(timezone.utc).isoformat()}
    trace.write("summary.json", summary)
    print_summary(summary, meta)
    return 1 if failed else 0


def print_summary(s: dict, meta: dict):
    print(f"\n{'OK' if s['ok'] else 'FAILED'}  {s['run_id']}  total {s['total_s']}s")
    b = meta.get("base")
    if b:
        print(f"base {b['sha'][:9]}; overlay {b['upload_files']} files, {b['overlay_bytes'] / 1e6:.2f} MB, "
              f"{b['delete_files']} deleted; prepared in {b['prepare_s']}s")
    snap = meta.get("snapshot")  # runs from before bases existed
    if snap:
        print(f"snapshot {snap['files']} files, {snap['tar_bytes'] / 1e6:.1f} MB in {snap['seconds']}s; image {meta.get('image_s')}s")
    print(f"{'job':<16}{'exit':>5}{'wall':>9}{'est':>7}{'create':>8}{'overlay':>8}{'user':>9}{'rss MB':>8}")
    for r in s["jobs"]:
        print(f"{r['job']:<16}{r.get('exit', '-')!s:>5}{r.get('wall_s', '-')!s:>9}{r.get('est_s', '-')!s:>7}"
              f"{r.get('sandbox_create_s', '-')!s:>8}{r.get('overlay_s', '-')!s:>8}"
              f"{r.get('user_s', '-')!s:>9}{r.get('max_rss_mb', '-')!s:>8}" + (f"  {r['error']}" if r.get("error") else ""))
    for r in s["jobs"]:
        if r.get("exit") != 0:
            log = TRACE_ROOT / s["run_id"] / "jobs" / f"{r['job']}.log"
            print(f"--- tail of {r['job']} ({log})")
            try:
                print("".join(open(log).readlines()[-25:]))
            except OSError:
                pass


def cmd_report(args) -> int:
    rows = []
    for d in sorted(TRACE_ROOT.glob("*/summary.json"))[-args.last:]:
        rows.append((json.loads(d.read_text()), json.loads((d.parent / "meta.json").read_text())))
    if args.json:
        print(json.dumps([{"summary": s, "meta": m} for s, m in rows], indent=2, default=str)); return 0
    print(f"{'run':<58}{'where':<7}{'ok':<4}{'total':>8}{'slowest job':>28}{'upload MB':>10}{'load':>7}")
    for s, m in rows:
        slow = max(s["jobs"], key=lambda r: r.get("wall_s") or 0)
        mb = (m.get("base") or {}).get("overlay_bytes") or (m.get("snapshot") or {}).get("tar_bytes") or 0
        print(f"{s['run_id']:<58}{s['where']:<7}{'y' if s['ok'] else 'n':<4}{s['total_s']:>8}"
              f"{slow['job'] + ' ' + str(slow.get('wall_s')):>28}{mb / 1e6:>10.2f}{m['loadavg_start'][0]:>7.1f}")
    return 0


def cmd_show(args) -> int:
    d = Path(args.run) if Path(args.run).is_dir() else TRACE_ROOT / args.run
    s = json.loads((d / "summary.json").read_text()); m = json.loads((d / "meta.json").read_text())
    print_summary(s, m)
    files = []
    for f in sorted((d / "vitest").glob("*.json")) if (d / "vitest").exists() else []:
        for tr in load_json(f, {}).get("testResults", []):
            try:
                files.append((tr["endTime"] - tr["startTime"], tr["status"], tr["name"], f.stem))
            except KeyError:
                pass
    if files:
        print("\nslowest test files:")
        for ms, st, n, shard in sorted(files, reverse=True)[:args.top]:
            print(f"{ms / 1000:>8.1f}s {st:<7} {shard:<12} {re.sub(r'^.*?/(?=(src|scripts|packages)/)', '', n)}")
    return 0


def cmd_timings(args) -> int:
    timings = {} if args.rebuild else load_json(TIMINGS, {})
    if args.rebuild:
        for f in sorted(TRACE_ROOT.glob("*/vitest/*.json")):  # oldest first, so recent runs weigh most
            ingest_vitest_json(f, timings)
        save_json(TIMINGS, timings)
    print(f"{len(timings)} files timed, {sum(timings.values()):.0f}s in all ({TIMINGS})")
    for f, s in sorted(timings.items(), key=lambda kv: -kv[1])[:args.top]:
        print(f"{s:>8.1f}s  {f}")
    return 0


async def cmd_base(args) -> int:
    if args.list:
        for b in load_json(BASES, []):
            print(f"{b['sha'][:9]}  node {b['node']}  deps {b['deps']}  {b['tar_bytes'] / 1e6:.0f} MB  "
                  f"built in {b['build_s']}s  {b['created'][:16]}  {b['image_id']}")
        return 0
    wt = Path(args.worktree).resolve()
    rec = await build_base(wt, git(wt, "rev-parse", args.ref).strip(), args.node)
    print(json.dumps(rec, indent=2))
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="sub", required=True)
    r = sub.add_parser("run")
    r.add_argument("--worktree", default=os.getcwd())
    r.add_argument("--gates", default="", help="comma list of validate,typecheck,lint,vitest (or 'all')")
    r.add_argument("--shards", type=int, default=8)
    r.add_argument("--vitest-cpu", type=int, default=8)
    r.add_argument("--vitest-mem", type=int, default=32768)
    r.add_argument("--per-file-s", type=float, default=14.0,
                   help="import and transform seconds per test file, added to its measured time when sharding")
    r.add_argument("--cmd", action="append", help="NAME='shell command' run in its own sandbox; repeatable")
    r.add_argument("--cpu", type=int, default=8, help="for --cmd jobs")
    r.add_argument("--memory", type=int, default=32768, help="MiB, for --cmd jobs")
    r.add_argument("--pull", action="append", help="repo-relative path to copy back into the trace; repeatable")
    r.add_argument("--where", choices=["modal", "local"], default="modal")
    r.add_argument("--local-parallel", type=int, default=3)
    r.add_argument("--node", default="22", help="Node major for the image; CI uses 22")
    r.add_argument("--timeout", type=int, default=3600)
    r.add_argument("--rebase-after", type=int, default=400,
                   help="build a fresh snapshot at HEAD when more files than this differ from the nearest one")
    r.add_argument("--label", default=None)
    b = sub.add_parser("base")
    b.add_argument("--worktree", default=os.getcwd()); b.add_argument("--ref", default="HEAD")
    b.add_argument("--node", default="22"); b.add_argument("--list", action="store_true")
    rp = sub.add_parser("report"); rp.add_argument("--last", type=int, default=20); rp.add_argument("--json", action="store_true")
    sh = sub.add_parser("show"); sh.add_argument("run"); sh.add_argument("--top", type=int, default=15)
    tm = sub.add_parser("timings"); tm.add_argument("--rebuild", action="store_true"); tm.add_argument("--top", type=int, default=15)
    a = ap.parse_args()
    if a.sub == "run":
        if a.gates == "all":
            a.gates = "validate,typecheck,lint,vitest"
        return asyncio.run(cmd_run(a))
    if a.sub == "base":
        return asyncio.run(cmd_base(a))
    return {"report": cmd_report, "show": cmd_show, "timings": cmd_timings}[a.sub](a)


if __name__ == "__main__":
    sys.exit(main())
