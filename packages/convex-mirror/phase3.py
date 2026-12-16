"""The measured Phase 3A run (docs/convex/PHASE-3.md) against an empty local deployment.

  python3 packages/convex-mirror/phase3.py --dump dump.tsv.gz --out DIR

`dump.tsv.gz` is what scripts/convex/phase3-dump.ts wrote: the results and the argument graph, a line a record.
The run imports it as one shadow changeset, cuts and publishes an edition, compares the edition with the dump
and materialises the two files scripts/convex/phase3-rebuild.ts rebuilds the corpus from. It then syncs the same
dump again (nothing to do), a dump with two records removed and one edited (two retirements and a put, reviewed
as a diff), and the first dump once more (the records return). Every step's result is written to
DIR/results.json as it finishes. The deployment is for measuring and then for deleting.
"""
import argparse
import gzip
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

import evidence
from evidence import (Client, Refused, changeset, compare_dump, cut, dump_rows, edition_rows, materialise, materialise_graph,
                      plan_shadow, promote, read_manifest, render, review, stage)

HERE = Path(__file__).resolve().parent


def timed(run):
    started = time.perf_counter()
    result = run()
    return result, round(time.perf_counter() - started, 2)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dump", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--keep", action="store_true", help="Keep the exported .ndjson files (about 270 MB an edition)")
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    saved = json.loads((HERE / ".convex/onco-evidence.json").read_bytes())
    client = Client(saved["site"], saved["token"])
    if client("tip")["seq"] or client("kinds"):
        raise SystemExit("The deployment is not empty")
    stale = evidence.schema_bundle_stale(HERE.parent.parent)
    if stale:
        raise SystemExit("The graph schema bundle is stale: " + ", ".join(stale))
    schema = evidence.git("rev-parse", "HEAD")
    results = dict(commit=schema)

    def step(name, run):
        print(name, flush=True)
        results[name] = run()
        (out / "results.json").write_text(json.dumps(results, indent=1))

    def sync(key, dump):
        """One shadow sync: plan against what is live, stage, promote. Returns what each part did and took."""
        (kinds, rows), readSeconds = timed(lambda: dump_rows(dump))
        (rows, counts), planSeconds = timed(lambda: plan_shadow(client, kinds, rows))
        plan = changeset(key, rows, schema, "shadow")
        staged, stageSeconds = timed(lambda: stage(client, plan, 500, 1024 * 1024))
        landed, promoteSeconds = timed(lambda: promote(client, key)) if rows else (None, 0.0)
        return dict(changeset=key, rows=len(rows), puts=sum(1 for r in rows if r["op"] == "put"),
                    retirements=sum(1 for r in rows if r["op"] == "retire"), kinds=counts, readSeconds=readSeconds,
                    planSeconds=planSeconds, stage=staged, stageSeconds=stageSeconds, promote=landed,
                    promoteSeconds=promoteSeconds, tip=client("tip")), plan

    # 1. The first shadow import: every record is a put, checked by its kind's schema inside the mutation.
    def first():
        result, plan = sync("cs-shadow-1-" + schema[:12], args.dump)
        retried, retrySeconds = timed(lambda: stage(client, plan, 500, 1024 * 1024))
        return dict(result, retriedStage=retried, retrySeconds=retrySeconds)
    step("import", first)

    # 2. The edition: two independent exports that must agree before it is recorded, then published.
    step("edition", lambda: cut(client, out / "edition-1", publish=True))

    # 3. The edition against the dump, record for record, and the files a build would read.
    def parity():
        directory = out / "edition-1/a"
        compared, compareSeconds = timed(lambda: compare_dump(directory, args.dump))
        papers, resultsSeconds = timed(lambda: materialise(directory, out / "paper-results.materialised.json.gz"))
        graph, graphSeconds = timed(lambda: materialise_graph(directory, out / "graph.materialised.json.gz"))
        return dict(compare=compared, compareSeconds=compareSeconds, paperResults=papers, graph=graph,
                    materialiseSeconds=round(resultsSeconds + graphSeconds, 2))
    step("parity", parity)

    # 4. The same dump again: nothing differs, so nothing is staged and no sequence is taken.
    step("resync", lambda: sync("cs-shadow-2-" + schema[:12], args.dump)[0])

    # 5. A dump that has lost a result and a claim and changed a defeater: two retirements and one put.
    def retire():
        kinds, rows = dump_rows(args.dump)
        result = next(r for r in rows if r["kind"] == "paper-result" and r.get("graphId"))
        claim = next(r for r in rows if r["kind"] == "claim")
        defeater = next(r for r in rows if r["kind"] == "defeater")
        body = json.loads(defeater["json"])
        body["statement"] += " [phase 3 test revision]"
        edited = json.dumps(body, ensure_ascii=False, separators=(",", ":"))
        rev = client("revs", rows=[edited])[0]
        lost = {(result["kind"], result["key"]), (claim["kind"], claim["key"])}
        path = out / "dump-with-two-records-removed.tsv.gz"
        with gzip.open(args.dump, "rt", encoding="utf-8", newline="\n") as source, \
                gzip.open(path, "wt", encoding="utf-8", newline="\n") as target:
            target.write(next(source))
            for line in source:
                kind, group, ordinal, key, graph_id, _rev, _body = line.rstrip("\n").split("\t", 6)
                if (kind, key) in lost:
                    continue
                if (kind, key) == (defeater["kind"], defeater["key"]):
                    line = "\t".join([kind, group, ordinal, key, graph_id, rev, edited]) + "\n"
                target.write(line)
        synced, plan = sync("cs-shadow-3-" + schema[:12], path)
        (receipt, staged, bodies), reviewSeconds = timed(lambda: review(client, plan["key"]))
        (out / "diff-cs-shadow-3.txt").write_text(render(receipt, staged, bodies))
        edition = cut(client, out / "edition-2", publish=True)
        manifest = read_manifest(out / "edition-2/a")[0]
        held = {(kind, row["key"]) for kind in ("paper-result", "claim") for row, _ in edition_rows(out / "edition-2/a", kind, manifest)}
        compared = compare_dump(out / "edition-2/a", path)
        path.unlink()
        return dict(removed=sorted(" ".join(name) for name in lost), edited=f"{defeater['kind']} {defeater['key']}", sync=synced,
                    reviewSeconds=reviewSeconds, edition=edition, stillInEdition=sorted(" ".join(n) for n in lost & held),
                    compare=compared, history={" ".join(name): client("history", kind=name[0], key=name[1]) for name in sorted(lost)})
    step("retirement", retire)

    # 6. The first dump again: the two records come back, the edit is undone, and the content is the first edition's.
    def restore():
        synced, _plan = sync("cs-shadow-4-" + schema[:12], args.dump)
        edition = cut(client, out / "edition-3", publish=True)
        first = results["edition"]
        # A retried publish of the first edition, arriving now, must not take publication back.
        late = client("publish", seq=first["seq"], manifestSha256=first["manifestSha256"])
        return dict(sync=synced, edition=edition, sameContentAsFirstEdition=edition["contentSha256"] == first["contentSha256"],
                    sameManifestAsFirstEdition=edition["manifestSha256"] == first["manifestSha256"],
                    compare=compare_dump(out / "edition-3/a", args.dump), latePublishOfFirstEdition=late,
                    published=client("published")["seq"])
    step("restore", restore)

    # 7. Scopes on the corpus itself: what each token of the deployment may not do.
    def scopes():
        tokens = saved.get("tokens")
        if not tokens:
            return dict(skipped="the deployment has no scoped tokens")
        found = {}
        page = dict(kind="claim", seq=client("tip")["seq"], paginationOpts=dict(numItems=1, cursor=None))
        for scope, op, call in (("stage", "promote", dict(changeset="cs-shadow-1-" + schema[:12])), ("stage", "page", page),
                                ("stage", "bodies", dict(revs=[])), ("export", "stage", dict(changeset="cs-x", rows=[])),
                                ("export", "promote", dict(changeset="cs-x")), ("promote", "stage", dict(changeset="cs-x", rows=[])),
                                ("promote", "page", page)):
            other = Client(saved["site"], tokens[scope])
            try:
                other(op, **call)
                found[f"{scope} token: {op}"] = "allowed"
            except Refused as error:
                found[f"{scope} token: {op}"] = str(error)[:120]
            other.close()
        found["export token: page"] = len(Client(saved["site"], tokens["export"])("page", **page)["rows"])
        return found
    step("scopes", scopes)

    # 8. What the deployment holds: Convex's own export, a line a document.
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
                    sqliteBytes=database.stat().st_size if database.exists() else None, calls=client.calls)
    step("storage", storage)
    client.close()
    # The exports are large and can be made again from the deployment; each edition's manifest is what is kept.
    if not args.keep:
        for path in out.rglob("*.ndjson"):
            path.unlink()
    return 0


if __name__ == "__main__":
    sys.exit(main())
