"""The measured Phase 0 run (docs/convex/PHASE-0.md) against an empty local deployment.

  python3 packages/convex-mirror/phase0.py --assembled assembled.tsv.gz --out DIR [--expect-sha256 HEX]

`assembled.tsv.gz` is what scripts/convex/phase0-corpus.ts wrote on Modal. Every step's result is written to
DIR/results.json as it finishes. The last step lands two marked test revisions of one real row, so the
deployment is for measuring and then for deleting.
"""
import argparse
import concurrent.futures
import gzip
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

import evidence
from evidence import Client, bench, changeset, compare, cut, export, materialise, promote, stage

HERE = Path(__file__).resolve().parent
TOP = HERE.parent.parent
POOL = TOP / "src/data/paper-results-fulltext-pool373-w52-2026-12.json"


def timed(run):
    started = time.perf_counter()
    result = run()
    return result, round(time.perf_counter() - started, 2)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--assembled", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--expect-sha256", help="SHA-256 of the materialised file Modal rebuilt the corpus from")
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    saved = json.loads((HERE / ".convex/onco-evidence.json").read_bytes())
    client = Client(saved["site"], saved["token"])
    if client("tip")["seq"] or client("kinds"):
        raise SystemExit("The deployment is not empty")
    schema = evidence.git("rev-parse", "HEAD")
    results = dict(commit=schema)

    def step(name, run):
        print(name, flush=True)
        results[name] = run()
        (out / "results.json").write_text(json.dumps(results, indent=1))

    # 1. The Zod schema inside a mutation, on real rows, up to the largest batch an argument can carry.
    largest = sorted(p for p in (TOP / "src/data").glob("*paper-results*.json"))
    largest = sorted(largest, key=lambda p: -p.stat().st_size)[:12]
    step("validation", lambda: dict(
        pool=list(bench(client, [POOL], [9])),
        scale=list(bench(client, largest, [100, 500, 1000, 2000, 4000, 8000, 16000]))))

    # 2. One real pool as a changeset: staged, staged again, promoted, promoted again.
    def pool():
        plan = changeset("cs-pool373", evidence.with_heads(client, "paper-result", evidence.pool_rows(POOL)), schema)
        (out / "cs-pool373.json").write_bytes(evidence.encode(plan))
        first, again = stage(client, plan), stage(client, plan)
        landed, repeat = promote(client, plan["key"]), promote(client, plan["key"])
        return dict(rows=len(plan["rows"]), stage=first, retriedStage=again, promote=landed, retriedPromote=repeat,
                    tip=client("tip"))
    step("pool", pool)

    # 5a. The assembled corpus as one changeset, promoted a page a call under one reserved sequence.
    def assembled():
        rows, planSeconds = timed(lambda: evidence.with_heads(client, "paper-result", evidence.assembled_rows(args.assembled)))
        plan = changeset("cs-import-assembled-" + schema[:12], rows, schema)
        staged, stageSeconds = timed(lambda: stage(client, plan, 500, 1024 * 1024))
        retried, retrySeconds = timed(lambda: stage(client, plan, 500, 1024 * 1024))
        landed, promoteSeconds = timed(lambda: promote(client, plan["key"]))
        return dict(rows=len(rows), alreadyAtHead=sum(1 for r in rows if r["expectedHeadRev"]), planSeconds=planSeconds,
                    stage=staged, stageSeconds=stageSeconds, retriedStage=retried, retrySeconds=retrySeconds,
                    promote=landed, promoteSeconds=promoteSeconds, tip=client("tip"))
    step("assembledImport", assembled)

    # 3a and 5b. Cut the edition: two independent exports that must agree before it is recorded.
    step("edition", lambda: cut(client, out / "edition-results", publish=True))

    # 4. The edition against the corpus git assembles: every row, in order, by revision; then the file a build reads.
    def parity():
        directory = out / "edition-results/a"
        rows = compare(directory, args.assembled)
        file = out / "paper-results.materialised.json.gz"
        written = materialise(directory, file)
        plain = out / "paper-results.materialised.json"
        plain.write_bytes(gzip.decompress(file.read_bytes()))
        fingerprint = subprocess.check_output(["node", str(HERE / "fingerprint.mjs"), str(plain)]).decode().strip()
        plain.unlink()
        return dict(rows=rows, materialised=written, expectedSha256=args.expect_sha256,
                    sameFileAsModalRebuilt=written["sha256"] == args.expect_sha256, fingerprintOfFileAsParsed=fingerprint)
    step("parity", parity)

    # 5c. Every raw row git holds, one changeset a file, keyed by file, paper and position.
    def raw():
        plans = list(evidence.raw_plans(TOP, schema))
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            staged, stageSeconds = timed(lambda: list(pool.map(lambda p: stage(client, p, 500, 1024 * 1024), plans)))
        landed, promoteSeconds = timed(lambda: [promote(client, p["key"], 4000) for p in plans])
        return dict(files=len(plans), rows=sum(len(p["rows"]) for p in plans), largestFile=max(len(p["rows"]) for p in plans),
                    inserted=sum(s["inserted"] for s in staged), bodies=sum(s["bodies"] for s in staged),
                    failingTheSchema=sum(s["reported"] for s in staged), stageSeconds=stageSeconds,
                    promoteSeconds=promoteSeconds, promoteCalls=sum(p["calls"] for p in landed),
                    promoted=sum(1 for p in landed if p.get("ok")), written=sum(p.get("written", 0) for p in landed),
                    tip=client("tip"))
    step("rawImport", raw)
    step("editionWithRaw", lambda: cut(client, out / "edition-all", publish=True))

    # 2c and 3b. Two changesets revise one real row from the same base. The first lands, and the publication
    # pointer moves, while an export of the earlier sequence is between pages. The second is then rejected.
    def interference():
        key = "37544479/37544479-countries-replied"
        seq = client("tip")["seq"]
        before = client("edition", seq=seq)["manifestSha256"]
        base = client("heads", kind="paper-result", keys=[key])[0]
        original = json.loads(POOL.read_bytes())["37544479"][0]

        def revision(name):
            body = dict(original, population=original["population"] + f" [phase 0 test revision {name}]")
            row = dict(kind="paper-result", key=key, op="put", group="37544479", ordinal=base["ordinal"],
                       graphId=original["id"], json=json.dumps(body), expectedHeadRev=base["rev"])
            plan = changeset("cs-pool373-test-revision-" + name, [row], schema)
            stage(client, plan)
            return plan["key"]
        a, b = revision("a"), revision("b")
        moved = {}

        def move():
            moved["promote"] = promote(client, a)
            moved["edition"] = cut(client, out / "edition-after-revision", publish=True)
        during = export(client, seq, out / "edition-during", between_pages=move)
        rejected = promote(client, b)
        history = client("history", kind="paper-result", key=key)
        return dict(history=history, sequence=seq, manifestBefore=before, manifestExportedWhilePublicationMoved=during,
                    same=before == during, publishedNow=client("published")["seq"],
                    laterManifest=moved["edition"]["manifestSha256"], firstRevision=moved["promote"],
                    secondRevision=rejected, headAfter=client("heads", kind="paper-result", keys=[key])[0], base=base)
    step("interference", interference)

    # 5d. What the deployment holds: Convex's own export, a line a document.
    def storage():
        archive = out / "convex-export.zip"
        _, seconds = timed(lambda: subprocess.run(["./node_modules/.bin/convex", "export", "--path", str(archive)],
                                                  cwd=HERE, check=True, capture_output=True,
                                                  env=dict(os.environ, CONVEX_AGENT_MODE="anonymous")))
        tables = {}
        with zipfile.ZipFile(archive) as z:
            for info in z.infolist():
                if info.filename.endswith("/documents.jsonl"):
                    with z.open(info) as f:
                        tables[info.filename.split("/")[0]] = dict(documents=sum(1 for _ in f), bytes=info.file_size)
        size = archive.stat().st_size
        archive.unlink()
        database = HERE / ".convex/local/default/convex_local_backend.sqlite3"
        return dict(tables=tables, documents=sum(t["documents"] for t in tables.values()),
                    jsonBytes=sum(t["bytes"] for t in tables.values()), exportZipBytes=size, exportSeconds=seconds,
                    sqliteBytes=database.stat().st_size, calls=client.calls)
    step("storage", storage)
    client.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
