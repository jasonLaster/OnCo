"""File feedback and sync aggregate operational measurements to the OnCo mirror."""
import argparse
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from http.client import HTTPException
import fcntl
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import tempfile
import time
import urllib.request

from mirror import Client, LEDGER, NoRedirect, batches, encode, sha

HERE = Path(__file__).resolve().parent
STATE = HERE / ".convex"
POLICY = json.loads((HERE / "convex/opsPrivacy.json").read_bytes())
PRIVATE = re.compile("|".join(POLICY["private"]), re.I | re.ASCII)
STATUSES = ["open", "triaged", "in_progress", "done", "rejected"]


def clean(text):
    text = text.strip()
    return "Redacted" if PRIVATE.search(text) else text[:512]


def connect():
    site = os.getenv("ONCO_MIRROR_SITE", "")
    token = os.getenv("ONCO_MIRROR_TOKEN", "")
    config = STATE / "onco-local.json"
    saved = not site and config.exists()
    if saved:
        data = json.loads(config.read_bytes())
        site, token = data["site"], data["token"]
    # Client refuses redirects, proxies, non-Convex origins and hosted saved credentials.
    return Client(site, token, saved, timeout=10, attempts=1) if site else None


def atomic_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(encode(data) + b"\n")
    Path(f.name).replace(path)


def deliver(client, calls, root=STATE / "ops"):
    # Persist before sending. Keep order on failure, especially for status changes.
    # An unconfigured worktree's submissions may only drain to local Convex.
    destination = sha(client.site.encode())[:24] if client else "local"
    queue = root / destination
    queue.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (root / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if client and client.site.startswith("http://127.0.0.1:"):
            for job in (root / "local").glob("*.pending"):
                job.replace(queue / job.name)
        for call in calls:
            atomic_json(queue / f"{time.time_ns()}-{secrets.token_hex(4)}.pending", call)
        jobs = sorted(queue.glob("*.pending"))
        sent = changed = 0
        for job in jobs:
            if not client:
                break
            op, args = json.loads(job.read_bytes())
            try:
                result = client(op, **args)
            except (OSError, HTTPException, ValueError) as exc:
                print(type(exc).__name__, getattr(exc, "code", ""), "pending", file=sys.stderr)
                break
            if op == "setStatus" and result is None:
                job.unlink()
                raise SystemExit("Unknown feedback id")
            if op == "ingest":
                changed += result
            job.unlink()
            sent += 1
        return dict(sent=sent, pending=len(jobs) - sent, changed=changed)


def classify(name, cmd):
    for kind, pattern in (
        ("vitest", r"\bvitest\b"), ("typecheck", r"\b(?:typecheck|tsc)\b"),
        ("validate", r"\bvalidate\b"), ("lint", r"\b(?:lint|eslint)\b"),
        ("lineage", r"\b(?:trace-)?lineage\b"), ("spans", r"\b(?:verify-)?spans?\b"),
        ("freshness", r"\bfresh(?:ness)?\b"), ("audit", r"\baudits?\b"),
        ("eval", r"\bevals?\b"), ("yield", r"\byield\b"), ("dedupe", r"\bdedupe\b"),
        ("render", r"\brender\b"), ("build", r"\bbuild\b"),
    ):
        if re.search(pattern, name + " " + cmd, re.I):
            return kind
    return "other"


def running(pid):
    if not pid:
        return False
    try:
        os.kill(int(pid), 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True


def modal_rows(since, root=Path.home() / ".onco-modal/traces"):
    runs, jobs = [], []
    for path in sorted(root.glob("*/meta.json")):
        # The directory uses local time. Use the actual UTC start for billing comparisons.
        if path.parent.name[:8] < (since - timedelta(days=1)).strftime("%Y%m%d"):
            continue
        meta = json.loads(path.read_bytes())
        if meta.get("where") != "modal":
            continue
        day = datetime.fromisoformat(meta["started"].replace("Z", "+00:00")).astimezone(timezone.utc).date()
        if day < since:
            continue
        run_id = sha(path.parent.name.encode())
        summary = path.with_name("summary.json")
        if not summary.exists() and running(meta.get("pid")):
            continue
        runs.append(dict(runId=run_id, day=day.isoformat(), interrupted=not summary.exists()))
        if runs[-1]["interrupted"]:
            continue
        worktree = Path(meta.get("worktree") or "")
        branch = ("coordinator" if worktree.name == "t3-123bd678-6dcf81135ee31a1f"
                  else "worker" if "worktrees" in worktree.parts or worktree.name.startswith("t3-") else "other")
        commands = {j["name"]: j.get("cmd") or "" for j in meta.get("jobs", [])}
        names = Counter()
        for r in json.loads(summary.read_bytes()).get("jobs", []):
            wall = r.get("wall_s") or 0
            if r.get("where") != "modal" or not wall:
                continue
            name = r["job"]
            names[name] += 1  # Some historical runs repeated the same job name.
            cpu, memory = r.get("cpu") or 0, r.get("memory_mb") or 0
            used, rss = (r.get("user_s") or 0) + (r.get("sys_s") or 0), r.get("max_rss_mb") or 0
            estimate = max(cpu * wall, used) * 0.00003942 + max(memory, rss) / 1024 * wall * 0.00000672
            jobs.append(dict(runId=run_id, job=sha(encode([name, names[name]])), day=day.isoformat(),
                             kind=classify(name, commands.get(name, "")), branchClass=branch,
                             cpu=cpu, memoryMb=memory, wallS=wall, usedCoreS=used, maxRssMb=rss,
                             exit=r["exit"], estUsd=r.get("est_usd", estimate), failed=r["exit"] != 0))
    return {"run": runs, "job": jobs}


def billing_rows(since):
    report = subprocess.run(["modal", "billing", "report", "--start", since.isoformat(),
                             "--show-resources", "--json"], cwd="/tmp", capture_output=True, check=True, timeout=60)
    totals = defaultdict(Decimal)
    for row in json.loads(report.stdout):
        if row["description"] == "onco-gates":
            totals[row["interval_start"][:10], row["resource"]] += Decimal(str(row["cost"]))
    return {"billing": [dict(day=d, app="onco-gates", resource=r, usd=float(value))
                        for (d, r), value in sorted(totals.items())]}


def label(key, values):
    known = set(values) - {"<synthetic>"}
    value = "mixed" if len(known) > 1 else next(iter(known), None)
    return value if value in POLICY[key] else POLICY[key][-1]


def token_rows(since, ledger=HERE.parents[1] / LEDGER):
    # Match revisions() and report() in scripts/reasoning/ingestion-ledger.ts.
    # A later verification replaces one observation. A rescue retains its own cost.
    runs, replay, dropped = {}, {}, defaultdict(set)
    with ledger.open() as stream:
        for line in stream:
            if not line.strip():
                continue
            e = json.loads(line)
            if e["event"] == "run":
                runs[e["pool"], e.get("kind", "pool"), e["branch"], e["commit"]] = e
            elif e["event"] == "trajectory":
                replay[e["pool"], e["commit"]] = e["trajectory"]
            elif e["event"] == "merge":
                dropped[e["pool"]].update(e["dropped"])
    rows = []
    for key, run in runs.items():
        pool, kind, _, commit = key
        usage = run.get("usage")
        day = run["at"][:10]
        if not usage or day < since.isoformat():
            continue
        cached = usage.get("cached", 0)
        uncached = usage["input"] - cached
        trace = run.get("trajectory") or replay.get((pool, commit), {})
        total = trace.get("total", {})
        matched = (trace.get("complete") and total.get("uncached") == uncached
                   and total.get("read") == cached and total.get("output") == usage["output"])
        models = [s.split("/")[0] for s in trace.get("settings", [])] if matched else []
        verified = sum(n for pmid, n in run.get("verification", {}).get("byPmid", {}).items()
                       if pmid not in dropped[pool])
        row = dict(revision=sha(encode(key)), day=day, taskKind=label("taskKind", [kind]),
                   provider=label("provider", usage.get("providers", [])),
                   model=label("model", models or usage.get("models", [])),
                   requests=total["requests"] if matched else usage.get("requests", 0),
                   uncached=uncached, cacheRead=cached, output=usage["output"],
                   resultsAdded=run["resultsAdded"], verifiedResults=verified)
        if re.fullmatch(r"[0-9]{1,6}", pool):
            row["pool"] = pool
        rows.append(row)
    return {"usage": rows}


def ingest(data):
    for kind, rows in data.items():
        for group in batches(rows, size=lambda row: len(encode(row))):
            yield "ingest", dict(batch=dict(type=kind, rows=group))


def submit(area, severity, title, observation, **kwargs):
    source = {key: clean(kwargs.pop(key, None) or "unknown") for key in ("provider", "model", "role")}
    if not title.strip() or not observation.strip():
        raise ValueError("Empty feedback")
    # Hash before redaction so unrelated findings with private details do not collide.
    identity = sha(encode([area, title.strip(), observation.strip()]))[:24]
    return dict(id="fb-" + identity, area=area, severity=severity, title=clean(title),
                observation=clean(observation), source=source,
                **{k: clean(value) for k, value in kwargs.items() if value})


def feedback_list(client, status):
    cursor, items = None, []
    while True:
        result = client("opsList", paginationOpts=dict(numItems=50, cursor=cursor),
                        **({"status": status} if status else {}))
        items.extend({k: v for k, v in row.items() if not k.startswith("_")} for row in result["page"])
        if result["isDone"]:
            return items
        cursor = result["continueCursor"]


def local_dashboard(op):
    """Read the public query without mirror credentials in an isolated worktree."""
    if op != "opsDashboard":
        raise ValueError("Only the dashboard query is public")
    request = urllib.request.Request("http://127.0.0.1:3210/api/query",
        data=encode(dict(path="ops:dashboard", args={}, format="json")),
        headers={"Content-Type": "application/json"})
    opener = urllib.request.build_opener(NoRedirect, urllib.request.ProxyHandler({}))
    with opener.open(request, timeout=10) as response:
        body = json.load(response)
    if body.get("status") != "success":
        raise ValueError("Dashboard query failed")
    return body["value"]


def learning():
    root = HERE.parents[1]
    if not (root / "node_modules/tsx").exists():
        print("No tsx installation. Wave and eval data unavailable.", file=sys.stderr)
        return {}
    result = subprocess.run(["node", "--import", "tsx", "scripts/ops-snapshot.ts"],
                            cwd=root, stdout=subprocess.PIPE, check=True)
    return json.loads(result.stdout)


def check_public(value):
    if isinstance(value, dict):
        for key, field in value.items():
            check_public(key)
            check_public(field)
    elif isinstance(value, list):
        for field in value:
            check_public(field)
    elif isinstance(value, str) and clean(value) != value:
        raise ValueError("Unexpected private telemetry")


def snapshot(client, out):
    result = client("opsDashboard")
    if set(result) != {"generatedAt", "budget", "modal", "tokens", "yield", "feedback"}:
        raise ValueError("Bad dashboard")
    # Fail closed if a deployment ever returns full feedback documents here.
    allowed = {"id", "createdAt", "area", "severity", "title", "status", "expectedSaving",
               "evidenceRef", "resolvedBy", "measuredEffect"}
    for item in result["feedback"]["items"]:
        if set(item) != allowed or any(item[k] and clean(item[k]) != item[k] for k in
                                      ("title", "expectedSaving", "evidenceRef", "measuredEffect")):
            raise ValueError("Unexpected public feedback")
    extra = learning()
    if extra and set(extra) != {"effortBreakdown", "sinkTrends", "evalScoreboard"}:
        raise ValueError("Unexpected telemetry")
    check_public(extra)
    result.update(extra, fixture=False)
    atomic_json(out, result)
    out.chmod(0o644)
    return dict(generatedAt=result["generatedAt"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    feedback = commands.add_parser("feedback").add_subparsers(dest="action", required=True)
    create = feedback.add_parser("submit")
    create.add_argument("--area", required=True, choices=["modal", "tokens", "brief", "tooling", "data", "gate", "other"])
    create.add_argument("--severity", required=True, choices=["low", "medium", "high"])
    create.add_argument("--title", required=True)
    create.add_argument("--observation", required=True)
    create.add_argument("--evidence", dest="evidenceRef")
    create.add_argument("--expected-saving", dest="expectedSaving")
    for field in ("proposal", "metric", "provider", "model", "role"):
        create.add_argument("--" + field)
    feedback.add_parser("list").add_argument("--status", choices=STATUSES)
    update = feedback.add_parser("set-status")
    update.add_argument("id")
    update.add_argument("status", choices=STATUSES)
    update.add_argument("--owner")
    update.add_argument("--resolved-by")
    update.add_argument("--effect")
    export = commands.add_parser("snapshot")
    export.add_argument("--out", type=Path, required=True)
    export.add_argument("--local", action="store_true", help="Read the public query on loopback port 3210")
    commands.add_parser("drain")
    sources = {"sync-modal": modal_rows, "sync-tokens": token_rows, "sync-billing": billing_rows}
    for name in [*sources, "sync"]:
        commands.add_parser(name).add_argument("--since", type=date.fromisoformat,
            default=datetime.now(timezone.utc).date() - timedelta(days=13))
    args = vars(parser.parse_args())
    command, action = args.pop("command"), args.pop("action", None)
    client = local_dashboard if args.pop("local", False) else connect()
    if command == "snapshot" or action == "list":
        if not client:
            parser.error("Configure the mirror before reading")
        result = snapshot(client, **args) if command == "snapshot" else feedback_list(client, **args)
    elif command == "feedback":
        if action == "submit":
            op, payload = "submit", submit(**args)
        else:
            if not re.fullmatch(r"fb-[0-9a-f]{24}", args["id"]):
                parser.error("Expected a feedback id")
            op = "setStatus"
            payload = dict(id=args["id"], eventId=secrets.token_hex(16), status=args["status"])
            if args["resolved_by"]:
                if not re.fullmatch("[a-f0-9]{7,40}", args["resolved_by"]):
                    parser.error("Expected a commit SHA")
                payload["resolvedBy"] = args["resolved_by"]
            for field, key in [("owner", "owner"), ("effect", "measuredEffect")]:
                if args[field]:
                    payload[key] = clean(args[field])
        result = dict(id=payload["id"], **deliver(client, [(op, payload)]))
    elif command == "drain":
        if not client:
            parser.error("Configure the mirror before draining")
        result = deliver(client, [])
    else:
        result = {}
        for name in sources if command == "sync" else [command]:
            try:
                result[name] = deliver(client, ingest(sources[name](**args)))
            except (OSError, ValueError, subprocess.SubprocessError) as exc:
                result[name] = {"error": type(exc).__name__}
    print(json.dumps(result, allow_nan=False))
    if command == "drain" and result["pending"]:
        return 1
    if command.startswith("sync") and any("error" in row for row in result.values()):
        return 1
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, HTTPException, ValueError) as exc:
        sys.exit(f"Mirror unavailable ({type(exc).__name__}). Check configuration and retry.")
