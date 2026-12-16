"""Sync the full OnCo catalog (26k+ entities & edges) AND canonical Evidence/Reasoning Graph (148k+ rows) into Convex.

  python3 packages/convex-mirror/explorer_sync.py sync [--skip-evidence] [--skip-edges] [--all-edges] [--dump-dir DIR]
  python3 packages/convex-mirror/explorer_sync.py status

Reads `packages/convex-mirror/.convex/onco-local.json` by default, or `ONCO_MIRROR_SITE` + `ONCO_MIRROR_TOKEN` (or `--config`)
so the exact same pipeline targets local Convex (`127.0.0.1:3211`) or a hosted Convex Cloud deployment.
"""
import argparse
import concurrent.futures
import gzip
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

HERE = Path(__file__).resolve().parent
TOP = HERE.parent.parent
DEFAULT_CONFIG = HERE / ".convex/onco-local.json"


def load_config(config_path: str | None) -> tuple[str, str]:
    env_site = os.environ.get("ONCO_MIRROR_SITE")
    env_token = os.environ.get("ONCO_MIRROR_TOKEN")
    if env_site and env_token and not config_path:
        return env_site.rstrip("/"), env_token
    path = Path(config_path) if config_path else DEFAULT_CONFIG
    if not path.exists():
        raise SystemExit(f"Missing Convex config at {path}; pass --config or set ONCO_MIRROR_SITE and ONCO_MIRROR_TOKEN")
    data = json.loads(path.read_bytes())
    return str(data["site"]).rstrip("/"), str(data["token"])


class RpcClient:
    def __init__(self, site: str, token: str, endpoint: str = "/mirror"):
        self.url = site.rstrip("/") + endpoint
        self.token = token

    def __call__(self, op: str, args: dict | None = None, timeout: float = 120.0):
        body = json.dumps({"op": op, "args": args or {}}, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.token}",
        }
        last_err = None
        for attempt in range(5):
            req = urllib.request.Request(self.url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    raw = resp.read()
                    return json.loads(raw.decode("utf-8")) if raw else None
            except urllib.error.HTTPError as err:
                detail = err.read().decode("utf-8", errors="ignore")[:300]
                if err.code in (429, 500, 502, 503, 504) and attempt < 4:
                    time.sleep(0.6 * (attempt + 1))
                    last_err = RuntimeError(f"HTTP {err.code} on {op}: {detail}")
                    continue
                raise RuntimeError(f"HTTP {err.code} on {op}: {detail}") from err
            except Exception as err:
                if attempt < 4:
                    time.sleep(0.6 * (attempt + 1))
                    last_err = err
                    continue
                raise
        raise last_err  # type: ignore[misc]


def iter_ndjson_gz(path: Path):
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                yield json.loads(line)


def byte_batches(items, max_items: int, max_bytes: int):
    chunk, size = [], 0
    for item in items:
        item_bytes = len(json.dumps(item, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
        if chunk and (len(chunk) >= max_items or size + item_bytes > max_bytes):
            yield chunk
            chunk, size = [], 0
        chunk.append(item)
        size += item_bytes
    if chunk:
        yield chunk


def run_tsx(script: str, *args: str):
    env = dict(os.environ)
    if not env.get("NODE_PATH") and Path("/tmp/onco-deps/node_modules").exists():
        env["NODE_PATH"] = "/tmp/onco-deps/node_modules"
    cmd = ["npx", "tsx", script, *args]
    res = subprocess.run(cmd, cwd=TOP, env=env, text=True, capture_output=True)
    if res.returncode != 0:
        raise RuntimeError(f"{' '.join(cmd)} failed ({res.returncode}):\n{res.stderr[-1200:]}\n{res.stdout[-800:]}")
    return res.stdout


def fetch_all_pages(client: RpcClient, op: str, num_items: int = 1500):
    rows = []
    cursor = None
    while True:
        args = {"numItems": num_items}
        if cursor is not None:
            args["cursor"] = cursor
        page = client(op, args)
        rows.extend(page["rows"])
        if page["isDone"]:
            break
        cursor = page["continueCursor"]
    return rows


def sync_evidence_graph(site: str, token: str, phase3_dir: Path, workers: int) -> dict:
    """Sync canonical 148k+ evidence & reasoning graph rows into `heads`, `bodies`, `revisions`, `dataEditions`."""
    sys.path.insert(0, str(HERE))
    import evidence  # type: ignore[import-not-found]

    client = evidence.Client(site, token)
    print("  [evidence] dumping phase3 corpus...", flush=True)
    t0 = time.perf_counter()
    run_tsx("scripts/convex/phase3-dump.ts", str(phase3_dir))
    dump_file = phase3_dir / "dump.tsv.gz"
    git_meta = json.loads((phase3_dir / "git.json").read_bytes())
    schema_sha = git_meta["commit"]
    print(f"  [evidence] dumped in {time.perf_counter() - t0:.1f}s (commit {schema_sha[:9]})", flush=True)

    # Load all rows from dump.tsv.gz and plan exact shadow delta (puts, moves, retirements)
    t1 = time.perf_counter()
    kinds_list, dump_rows = evidence.dump_rows(dump_file)
    dirty_rows, kind_counts = evidence.plan_shadow(client, kinds_list, dump_rows)
    print(
        f"  [evidence] planned {len(dump_rows)} total rows across {len(kinds_list)} kinds; "
        f"{len(dirty_rows)} changes ({time.perf_counter() - t1:.1f}s)",
        flush=True,
    )

    promoted = None
    if dirty_rows:
        cs_key = f"cs-explorer-{schema_sha[:12]}-{int(time.time())}"
        plan = evidence.changeset(cs_key, dirty_rows, schema_sha, author="explorer-sync")
        t2 = time.perf_counter()
        staged = evidence.stage(client, plan, 400, 1024 * 1024)
        print(f"  [evidence] staged {len(dirty_rows)} rows in {time.perf_counter() - t2:.1f}s: {staged}", flush=True)
        t3 = time.perf_counter()
        promoted = evidence.promote(client, cs_key)
        print(f"  [evidence] promoted in {time.perf_counter() - t3:.1f}s: {promoted}", flush=True)

    # Ensure an immutable edition is recorded & published at tip
    tip = client("tip")
    pub = client("published")
    if tip["seq"] > 0 and (not pub or pub["seq"] != tip["seq"]):
        print(f"  [evidence] cutting & publishing edition at seq={tip['seq']}...", flush=True)
        t4 = time.perf_counter()
        cut_dir = phase3_dir / "edition"
        evidence.cut(client, cut_dir, publish=True)
        pub = client("published")
        print(f"  [evidence] published seq={pub['seq']} in {time.perf_counter() - t4:.1f}s", flush=True)

    return {
        "totalRows": len(dump_rows),
        "writtenRows": len(dirty_rows),
        "kindCounts": kind_counts,
        "promoted": promoted,
        "published": pub,
        "tip": client("tip"),
    }


def cmd_sync(args):
    site, token = load_config(args.config)
    mirror = RpcClient(site, token, "/mirror")
    started = time.perf_counter()

    if args.dump_dir:
        work = Path(args.dump_dir)
        work.mkdir(parents=True, exist_ok=True)
        temp_ctx = None
    else:
        temp_ctx = tempfile.TemporaryDirectory(prefix="onco-explorer-sync-")
        work = Path(temp_ctx.name)

    try:
        evidence_summary = None
        if not args.skip_evidence:
            evidence_summary = sync_evidence_graph(site, token, work / "phase3", args.workers)
        else:
            sys.path.insert(0, str(HERE))
            import evidence  # type: ignore[import-not-found]
            ev_client = evidence.Client(site, token)
            evidence_summary = {"skipped": True, "published": ev_client("published"), "tip": ev_client("tip")}

        explorer_dir = work / "explorer"
        print("[catalog] dumping 26k entities, edges & searchable evidence index...", flush=True)
        t_dump = time.perf_counter()
        dump_out = run_tsx("scripts/convex/explorer-dump.ts", str(explorer_dir))
        print(f"[catalog] dump finished in {time.perf_counter() - t_dump:.1f}s: {dump_out.strip()}", flush=True)

        # 1. Sync explorerEntities incrementally by sha256
        t_ent = time.perf_counter()
        existing_entities = {r["entityId"]: r["sha256"] for r in fetch_all_pages(mirror, "explorerEntityHashes")}
        all_entities = list(iter_ndjson_gz(explorer_dir / "entities.ndjson.gz"))
        seen_ids = {e["entityId"] for e in all_entities}
        to_upsert = [e for e in all_entities if existing_entities.get(e["entityId"]) != e["sha256"]]
        stale_ids = sorted(set(existing_entities) - seen_ids)
        changed_ids = {e["entityId"] for e in to_upsert}

        print(
            f"[catalog] entities: {len(all_entities)} total, {len(to_upsert)} to upsert, "
            f"{len(stale_ids)} stale ({len(existing_entities)} already in Convex)",
            flush=True,
        )

        ent_inserted = ent_updated = 0
        batches_list = list(byte_batches(to_upsert, max_items=35, max_bytes=1_100_000))
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            for res in pool.map(lambda b: mirror("explorerUpsertEntities", {"entries": b}), batches_list):
                ent_inserted += res["inserted"]
                ent_updated += res["updated"]

        ent_pruned = 0
        for chunk in byte_batches(stale_ids, max_items=100, max_bytes=200_000):
            ent_pruned += mirror("explorerPruneEntities", {"entityIds": chunk})["deleted"]
        print(
            f"[catalog] entities synced in {time.perf_counter() - t_ent:.1f}s "
            f"(inserted={ent_inserted}, updated={ent_updated}, pruned={ent_pruned})",
            flush=True,
        )

        # 2. Sync explorerEdges for changed entities (or all entities on initial sync / --all-edges)
        edges_written = 0
        if not args.skip_edges:
            t_edge = time.perf_counter()
            need_all_edges = args.all_edges or len(existing_entities) == 0
            edge_items = [
                row
                for row in iter_ndjson_gz(explorer_dir / "edges.ndjson.gz")
                if need_all_edges or row["fromId"] in changed_ids
            ]
            print(f"[catalog] edges: syncing {len(edge_items)} entity neighborhoods...", flush=True)
            edge_batches = list(byte_batches(edge_items, max_items=15, max_bytes=700_000))
            with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
                for res in pool.map(lambda b: mirror("explorerReplaceEdges", {"items": b}), edge_batches):
                    edges_written += res["inserted"]
            print(f"[catalog] edges synced in {time.perf_counter() - t_edge:.1f}s (inserted={edges_written})", flush=True)

        # 3. Sync explorerEvidenceIndex incrementally by (kind, key) -> rev
        t_idx = time.perf_counter()
        existing_idx = {
            (r["kind"], r["key"]): r["rev"] for r in fetch_all_pages(mirror, "explorerEvidenceRevs", num_items=2500)
        }
        all_idx = list(iter_ndjson_gz(explorer_dir / "evidence-index.ndjson.gz"))
        seen_idx = {(r["kind"], r["key"]) for r in all_idx}
        idx_to_upsert = [r for r in all_idx if existing_idx.get((r["kind"], r["key"])) != r["rev"]]
        idx_stale = [{"kind": k, "key": key} for (k, key) in sorted(set(existing_idx) - seen_idx)]

        print(
            f"[catalog] evidence index: {len(all_idx)} total, {len(idx_to_upsert)} to upsert, {len(idx_stale)} stale",
            flush=True,
        )
        idx_inserted = idx_updated = 0
        idx_batches = list(byte_batches(idx_to_upsert, max_items=140, max_bytes=750_000))
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            for res in pool.map(lambda b: mirror("explorerUpsertEvidence", {"entries": b}), idx_batches):
                idx_inserted += res["inserted"]
                idx_updated += res["updated"]

        idx_pruned = 0
        for chunk in byte_batches(idx_stale, max_items=150, max_bytes=200_000):
            idx_pruned += mirror("explorerPruneEvidence", {"items": chunk})["deleted"]
        print(
            f"[catalog] evidence index synced in {time.perf_counter() - t_idx:.1f}s "
            f"(inserted={idx_inserted}, updated={idx_updated}, pruned={idx_pruned})",
            flush=True,
        )

        # 4. Write explorerStats atomically with live published edition info
        stats = json.loads((explorer_dir / "stats.json").read_bytes())
        pub = (evidence_summary or {}).get("published")
        if pub:
            stats["editionSeq"] = pub["seq"]
            stats["editionManifestSha256"] = pub["manifestSha256"]
            stats["editionContentSha256"] = pub["contentSha256"]
        mirror("explorerSetStats", stats)

        receipt = {
            "ok": True,
            "seconds": round(time.perf_counter() - started, 2),
            "commit": stats["commit"],
            "edition": pub,
            "entities": {"total": len(all_entities), "inserted": ent_inserted, "updated": ent_updated, "pruned": ent_pruned},
            "edgesWritten": edges_written,
            "evidenceIndex": {"total": len(all_idx), "inserted": idx_inserted, "updated": idx_updated, "pruned": idx_pruned},
            "evidenceGraph": evidence_summary,
        }
        print(json.dumps(receipt, indent=2))
    finally:
        if temp_ctx is not None:
            temp_ctx.cleanup()


def cmd_status(args):
    site, _ = load_config(args.config)
    # Query the public explorer:overview endpoint directly on the Convex client port (3210 for local 3211)
    query_url = args.convex_url or (site.replace(":3211", ":3210") if ":3211" in site else site)
    req = urllib.request.Request(
        query_url.rstrip("/") + "/api/query",
        data=json.dumps({"path": "explorer:overview", "args": {}}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    val = data.get("value") or {}
    stats = val.get("stats") or {}
    summary = {
        "tip": val.get("tip"),
        "editions": len(val.get("editions") or []),
        "commit": stats.get("commit"),
        "syncedAt": stats.get("syncedAt"),
        "totalEntities": stats.get("totalEntities"),
        "totalEdges": stats.get("totalEdges"),
        "totalEvidenceRows": stats.get("totalEvidenceRows"),
        "totalPaperResults": stats.get("totalPaperResults"),
        "totalClaims": stats.get("totalClaims"),
        "totalConflicts": stats.get("totalConflicts"),
        "totalSlices": stats.get("totalSlices"),
    }
    print(json.dumps(summary, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--config", help="Path to Convex site/token JSON (defaults to .convex/onco-local.json)")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_sync = sub.add_parser("sync", help="Sync full catalog + evidence graph into Convex")
    p_sync.add_argument("--skip-evidence", action="store_true", help="Skip syncing canonical evidenceTables")
    p_sync.add_argument("--skip-edges", action="store_true", help="Skip syncing explorerEdges")
    p_sync.add_argument("--all-edges", action="store_true", help="Force re-syncing all edges")
    p_sync.add_argument("--dump-dir", help="Keep intermediate dump files in DIR")
    p_sync.add_argument("--workers", type=int, default=4, help="Parallel upload workers (default 4)")
    p_sync.set_defaults(func=cmd_sync)

    p_status = sub.add_parser("status", help="Read live explorer:overview stats from Convex")
    p_status.add_argument("--convex-url", help="Convex client URL (defaults to http://127.0.0.1:3210)")
    p_status.set_defaults(func=cmd_status)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
