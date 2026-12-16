"""A shadow integration in one command, and a recovery in one. Git stays authoritative.

  shadow_sync.py sync DUMP.tsv.gz --out DIR [--git GIT.json] [--commit SHA] [--previous OLD.tsv.gz] [--rebuild | --rebuilt FILE] [--keep]
  shadow_sync.py restore EDITION_DIR --config TARGET.json --out DIR [--git GIT.json] [--rebuild | --rebuilt FILE] [--keep]
  shadow_sync.py delta OLD.tsv.gz NEW.tsv.gz

`sync` takes a dump of every kind (scripts/convex/phase3-dump.ts) and makes the deployment hold exactly it: it plans
against the live heads, with a retirement for each record the dump lacks, then stages, promotes, cuts the edition,
publishes it, exports it and compares the export with the dump record for record. It writes DIR/receipt.json. A
second run on the same dump writes nothing and opens no changeset. A run that died is finished by the next one.

`restore` puts an exported edition (manifest.json and its .ndjson files) into an empty deployment, cuts an edition
there and compares the two record for record. It refuses a deployment that holds anything else.

`delta` prints what the second dump changes in the first, from the two files alone: what a sync's diff must show.

Each step uses the token of the one scope it needs (stage, promote, export) when the config holds scoped tokens.
`sync` finds git.json beside dump.tsv.gz unless given `--git`. With `--previous` the plan and the review must
both equal the delta from that dump. With `--rebuild` the corpus is rebuilt from the edition by
scripts/convex/phase3-rebuild.ts and its eight fingerprints are compared with git's. That needs about 2 GB here;
`--rebuilt FILE` takes the output of the same script run elsewhere, and checks it read this edition's files.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time

import evidence
from evidence import (Client, changeset, compare_dump, cut, dump_rows, edition_rows, encode, export, materialise,
                      materialise_graph, plan_shadow, promote, read_manifest, render, review, sha, stage, status)

RECEIPT = "onco-shadow-receipt-v1"
RESTORED = "onco-restore-receipt-v1"
WORDS = dict(add="added", change="changed", move="moved", retire="retired")
PLACE = ("group", "ordinal", "graphId")


class Stopped(Exception):
    """A step refused. The receipt written so far says which, and nothing after it ran."""


def clients(saved):
    """One client a scope: the scoped token where the config holds them, the single token where it does not."""
    tokens = saved.get("tokens") or {}
    return {scope: Client(saved["site"], tokens.get(scope) or saved["token"]) for scope in ("stage", "promote", "export")}


def timed(seconds, name, run):
    started = time.perf_counter()
    result = run()
    seconds[name] = round(seconds.get(name, 0) + time.perf_counter() - started, 2)
    return result


def what(row):
    """What a planned row does to the record it names: the plan holds the revision it replaces."""
    if row["op"] == "retire":
        return "retire"
    if row["expectedHeadRev"] is None:
        return "add"
    return "change" if row.get("rev") != row["expectedHeadRev"] else "move"


def tally(pairs):
    """{kind: {added, changed, moved, retired}} from (kind, what) pairs, with a line for the whole."""
    out = {}
    for kind, did in pairs:
        for name in (kind, "all"):
            out.setdefault(name, dict.fromkeys(WORDS.values(), 0))[WORDS[did]] += 1
    return out


def plan_key(prefix, rows):
    """A key that the same plan always gets, so a run repeated after a failure stages into the changeset it began."""
    said = [[r["kind"], r["key"], r["op"], r.get("rev"), r["expectedHeadRev"], *(r.get(f) for f in PLACE)] for r in rows]
    return f"{prefix}-{sha(encode(said))[:12]}"


def dump_delta(old, new):
    """{(kind, key): add | change | move | retire}: what the dump `new` changes in the dump `old`."""
    return row_delta(dump_rows(old)[1], dump_rows(new)[1])


def row_delta(old, new):
    def index(rows):
        return {(r["kind"], r["key"]): (r["rev"], *(r.get(f) for f in PLACE)) for r in rows}
    before, after = index(old), index(new)
    out = {name: "retire" for name in before if name not in after}
    for name, held in after.items():
        if name not in before:
            out[name] = "add"
        elif before[name][0] != held[0]:
            out[name] = "change"
        elif before[name] != held:
            out[name] = "move"
    return out


def cut_once(client, out):
    """The edition at the tip, exported under `out`/a. One that is not recorded yet is exported twice and recorded,
    as `cut` does. One that is recorded is exported once and must come out with the hash on record."""
    seq = client("tip")["seq"]
    known = client("edition", seq=seq)
    if not known:
        result = cut(client, out, seq)
        shutil.rmtree(Path(out) / "b")
        return result
    started = time.perf_counter()
    digest = export(client, seq, Path(out) / "a")
    manifest = read_manifest(Path(out) / "a")[0]
    if digest != known["manifestSha256"]:
        raise ValueError(f"Edition {seq} is recorded as {known['manifestSha256']} and exports as {digest}")
    return dict(seq=seq, manifestSha256=digest, contentSha256=manifest["contentSha256"], files=manifest["files"],
                rows=sum(f["rows"] for f in manifest["files"]), bytes=sum(f["bytes"] for f in manifest["files"]),
                exportSeconds=[round(time.perf_counter() - started, 2)], recorded=False)


def shown(edition):
    """An edition as a receipt holds it: what identifies it, and a line a kind."""
    return dict(seq=edition["seq"], manifestSha256=edition["manifestSha256"], contentSha256=edition["contentSha256"],
                rows=edition["rows"], bytes=edition["bytes"], recorded=edition["recorded"],
                kinds={f["kind"]: dict(rows=f["rows"], bytes=f["bytes"], sha256=f["sha256"]) for f in edition["files"]})


def materialised(directory, out, kinds):
    """The two files a build would read, written beside the receipt, with the hash of what each holds. A graph
    that cannot be put together (a member whose slice the edition does not list) is reported, not raised."""
    files = {}
    if "paper-result" in kinds:
        files["paperResults"] = dict(materialise(directory, Path(out) / "paper-results.materialised.json.gz"),
                                     file="paper-results.materialised.json.gz")
    if "slice" in kinds:
        try:
            files["graph"] = dict(materialise_graph(directory, Path(out) / "graph.materialised.json.gz"), file="graph.materialised.json.gz")
        except ValueError as error:
            files["graph"] = dict(error=str(error))
    return files


def fingerprints(top, out, files, git_file, rebuild, rebuilt_file):
    """The eight lines of scripts/reasoning/ingestion-identity.ts for the corpus rebuilt from the edition's two
    files, each beside git's. Rebuilt here, or read from a run of the same script elsewhere: its output names the
    hash of each file it read, and those must be this edition's."""
    if not git_file or not (rebuild or rebuilt_file):
        return dict(run=False, reason="no git.json" if not git_file else "pass --rebuild or --rebuilt")
    if set(files) != {"paperResults", "graph"} or "error" in files["graph"]:
        return dict(run=False, reason="the edition does not hold both the results and a whole graph")
    if rebuild:
        rebuilt_file = Path(out) / "rebuilt.json"
        rebuilt_file.unlink(missing_ok=True)
        done = subprocess.run(["npx", "tsx", "scripts/convex/phase3-rebuild.ts", str(Path(out) / files["graph"]["file"]),
                               str(Path(out) / files["paperResults"]["file"]), "--expect", str(git_file), "--out", str(rebuilt_file)],
                              cwd=top, capture_output=True, text=True)
        if not rebuilt_file.exists():
            raise Stopped("The rebuild failed: " + (done.stderr or done.stdout)[-600:])
    rebuilt = json.loads(Path(rebuilt_file).read_bytes())
    read = rebuilt.get("inputs") or {}
    if read != dict(graphSha256=files["graph"]["sha256"], paperResultsSha256=files["paperResults"]["sha256"]):
        raise Stopped(f"{rebuilt_file} was rebuilt from other files than this edition's: {read}")
    lines = {row["line"]: dict(git=row["git"], edition=row["rebuilt"], match=row["match"] is True) for row in rebuilt["lines"]}
    return dict(run=True, lines=lines, matched=sum(1 for row in lines.values() if row["match"]), of=len(lines),
                alsoInGitKeyOrder=sum(1 for row in rebuilt["lines"] if row.get("matchKeepingRecordOrder")),
                alsoAsPrinted=sum(1 for row in rebuilt["lines"] if row.get("matchAsPrinted")), counts=rebuilt["counts"])


def finish_in_flight(scoped, mine=None):
    """A promotion that died between two pages holds every other one out. It is finished before anything is planned."""
    key = scoped["stage"]("tip")["inFlight"]
    if not key:
        return None
    if mine is not None and key != mine:
        raise Stopped(f"Another promotion is in flight: {key}")
    landed = promote(scoped["promote"], key)
    if not landed.get("ok"):
        raise Stopped(f"The promotion in flight could not be finished: {key}")
    return key


def land(scoped, plan, seconds):
    """Stage, seal and promote one plan. Returns what the receipt says about it."""
    staged = timed(seconds, "stage", lambda: stage(scoped["stage"], plan, 500, 1024 * 1024))
    if not staged["ok"]:
        raise Stopped(f"Staging was refused for {staged['refusedCount']} rows: {json.dumps(staged['refused'][:3])}")
    said = dict(key=plan["key"], rows=len(plan["rows"]), staged={k: staged[k] for k in ("inserted", "existing", "bodies", "calls")})
    if not plan["rows"]:
        return dict(said, key=None, written=0)
    landed = timed(seconds, "promote", lambda: promote(scoped["promote"], plan["key"]))
    if not landed.get("ok"):
        raise Stopped(f"Promotion did not land: {json.dumps({k: landed.get(k) for k in ('blockedBy', 'conflictCount', 'conflicts')})[:600]}")
    return dict(said, seq=landed["seq"], written=landed["written"], repeated=bool(landed.get("repeated")), promoteCalls=landed["calls"])


def publish_forward(scoped, edition):
    """Move publication to this edition. Forward only, and only from where this run saw it: a refusal is reported."""
    seen = scoped["promote"]("tip")["published"]
    return scoped["promote"]("publish", seq=edition["seq"], manifestSha256=edition["manifestSha256"], expected=seen)


def write(out, receipt):
    (Path(out) / "receipt.json").write_bytes(encode(receipt) + b"\n")
    return receipt


def dump_metadata(dump):
    """Both phase3-dump's dump.tsv.gz and a kept wNN-SHA.dump.tsv.gz have a matching git.json."""
    path = Path(dump)
    if path.name == "dump.tsv.gz" or path.name.endswith(".dump.tsv.gz"):
        sibling = path.with_name(path.name.removesuffix("dump.tsv.gz") + "git.json")
        if sibling.is_file():
            return sibling


def dump_identity(dump, git_file):
    """Check bytes even for pre-stamp dumps. Never infer a clean checkout from missing metadata."""
    identity = dict(sha256=sha(Path(dump).read_bytes()))
    if not git_file:
        return identity
    try:
        git = json.loads(Path(git_file).read_bytes())
    except (OSError, ValueError) as error:
        raise Stopped(f"Cannot read {git_file}: {error}") from error
    if not isinstance(git, dict) or git.get("dumpSha256") != identity["sha256"]:
        raise Stopped(f"{git_file} was written with another dump")
    if "commit" in git or "dirty" in git:
        stamp = git.get("commit")
        if not isinstance(stamp, str) or not re.fullmatch("[0-9a-f]{40}", stamp) or not isinstance(git.get("dirty"), bool):
            raise Stopped(f"Invalid commit or dirty flag in {git_file}")
        identity.update(commit=stamp, dirty=git["dirty"])
    return identity


def sync(scoped, dump, out, commit, schema, top, git_file=None, rebuild=False, rebuilt_file=None, diff_rows=5000, keep=False,
         allow_commit_mismatch=False, previous=None):
    """Make the deployment hold exactly `dump`, and say what that took. Every step can be repeated."""
    out, seconds = Path(out), {}
    out.mkdir(parents=True, exist_ok=True)
    started = time.perf_counter()
    receipt = dict(format=RECEIPT, ok=False, commit=commit or schema, schemaGitSha=schema)
    try:
        git_file = git_file or dump_metadata(dump)
        identity = receipt["dump"] = dump_identity(dump, git_file)
        stamp = identity.get("commit")
        commit = receipt["commit"] = commit or stamp or schema
        if stamp and commit != stamp:
            if not allow_commit_mismatch:
                raise Stopped(f"Dump commit {stamp} differs from --commit {commit}")
            receipt["commitMismatchOverridden"] = True
        kinds, rows = timed(seconds, "read", lambda: dump_rows(dump))
        identity.update(rows=len(rows), kinds=kinds)
        expected = None
        if previous:
            prior = dump_identity(previous, dump_metadata(previous))
            old_kinds, old_rows = dump_rows(previous)
            expected = timed(seconds, "delta", lambda: row_delta(old_rows, rows))
            check = receipt["deltaCheck"] = dict(previousSha256=prior["sha256"], deltaRecords=len(expected))
        # Even resuming an interrupted promotion writes to the deployment. Check identity first.
        resumed = finish_in_flight(scoped)
        if previous:
            # Different starting revisions can give the same list of changes. Verify the baseline too.
            drift, _ = timed(seconds, "baseline", lambda: plan_shadow(scoped["stage"], old_kinds, old_rows))
            check["baselineMatches"] = not drift
            if drift:
                raise Stopped(f"The deployment differs from --previous by {len(drift)} records")
            del old_rows
        planned, counts = timed(seconds, "plan", lambda: plan_shadow(scoped["stage"], kinds, rows))
        if expected is not None:
            check["planEqualsDelta"] = {(r["kind"], r["key"]): what(r) for r in planned} == expected
            if not check["planEqualsDelta"]:
                raise Stopped("The plan differs from the delta against --previous")
        plan = changeset(plan_key("cs-shadow-" + commit[:12], planned), planned, schema, "shadow")
        receipt["changeset"] = dict(land(scoped, plan, seconds), resumed=resumed, puts=sum(1 for r in planned if r["op"] == "put"),
                                    retirements=sum(1 for r in planned if r["op"] == "retire"),
                                    does=tally((r["kind"], what(r)) for r in planned),
                                    unchanged=sum(c["unchanged"] for c in counts.values()))
        # The diff size limit applies to text, never to an explicitly requested review.
        staged = []
        if planned and (len(planned) <= diff_rows or expected is not None):
            said, staged, bodies = timed(seconds, "review", lambda: review(scoped["export"], plan["key"]))
            reviewed = tally((r["kind"], status(r)) for r in staged if status(r) in WORDS)
            if reviewed != receipt["changeset"]["does"]:
                raise Stopped(f"The changeset as reviewed is not the plan: {json.dumps(reviewed)}")
        if expected is not None:
            actual = {(r["kind"], r["key"]): status(r) for r in staged}
            check.update(reviewRows=len(staged), reviewEqualsDelta=actual == expected,
                         writtenEqualsDelta=receipt["changeset"]["written"] == len(expected))
            if not check["reviewEqualsDelta"] or check["reviewRows"] != len(expected) or not check["writtenEqualsDelta"]:
                raise Stopped("The changeset differs from the delta against --previous")
        if planned and len(planned) <= diff_rows:
            text = render(said, staged, bodies)
            (out / f"diff-{plan['key']}.txt").write_text(text, encoding="utf-8")
            receipt["changeset"]["diff"] = dict(file=f"diff-{plan['key']}.txt", sha256=sha(text.encode()), records=sum(
                1 for r in staged if status(r) in WORDS), groups=len({(r["kind"], r.get("group")) for r in staged if status(r) in WORDS}))
        elif planned:
            receipt["changeset"]["diff"] = dict(skipped=f"{len(planned)} rows; evidence.py diff {plan['key']} --limit N prints them")
        edition = timed(seconds, "export", lambda: cut_once(scoped["export"], out / "edition"))
        receipt["edition"] = shown(edition)
        receipt["publication"] = publish_forward(scoped, edition)
        if not receipt["publication"]["ok"]:
            raise Stopped("Publication did not move: " + json.dumps(receipt["publication"]))
        compared = timed(seconds, "verify", lambda: compare_dump(out / "edition/a", dump))
        receipt["verify"] = {k: compared[k] for k in ("dumpRows", "editionRows", "missing", "extra", "differing", "first", "match")}
        if not compared["match"]:
            raise Stopped("The edition is not the dump")
        files = timed(seconds, "materialise", lambda: materialised(out / "edition/a", out, kinds))
        receipt["materialised"] = files
        receipt["fingerprints"] = timed(seconds, "rebuild", lambda: fingerprints(top, out, files, git_file, rebuild, rebuilt_file))
        if receipt["fingerprints"]["run"] and receipt["fingerprints"]["matched"] != receipt["fingerprints"]["of"]:
            raise Stopped("The corpus rebuilt from the edition does not have git's fingerprints")
        receipt["ok"] = True
    except Stopped as stopped:
        receipt["stopped"] = str(stopped)
    finally:
        receipt["seconds"] = dict(seconds, total=round(time.perf_counter() - started, 2))
        receipt["calls"] = sum(client.calls for client in scoped.values())
        if not keep:
            shutil.rmtree(out / "edition", ignore_errors=True)
    return write(out, receipt)


def edition_puts(directory):
    """An edition as the rows that would make an empty deployment hold it: every record a put of its stored body."""
    manifest, digest = read_manifest(directory)
    rows = []
    for entry in manifest["files"]:
        for row, body in edition_rows(directory, entry["kind"], manifest):
            put = dict(kind=entry["kind"], key=row["key"], op="put", rev=row["rev"], json=body.decode())
            put.update((f, row[f]) for f in PLACE if row.get(f) is not None)
            rows.append(put)
    return manifest, digest, rows


def envelopes(directory):
    """Every record of an edition by kind and key, and for each kind the hash of its file with the sequences left
    out: a restored record is the same record at another sequence."""
    manifest = read_manifest(directory)[0]
    found, files = {}, {}
    for entry in manifest["files"]:
        digest = hashlib.sha256()
        for row, body in edition_rows(directory, entry["kind"], manifest):
            place = {f: row[f] for f in ("graphId", "group", "key", "ordinal", "rev") if row.get(f) is not None}
            found[(entry["kind"], row["key"])] = place
            digest.update(b'{"body":' + body + b"," + encode(place)[1:] + b"\n")
        files[entry["kind"]] = dict(rows=entry["rows"], sha256=digest.hexdigest())
    return manifest, found, files


def compare_editions(source, restored):
    """Two editions hold the same corpus when each holds the other's records, each in the same group and place
    and at the same revision, and so with the same body. Their sequences differ, and so do their manifests."""
    (first, expected, was), (second, found, now) = envelopes(source), envelopes(restored)
    missing, extra = sorted(set(expected) - set(found)), sorted(set(found) - set(expected))
    differing = sorted(name for name in set(expected) & set(found) if expected[name] != found[name])
    kinds = {kind: dict(source=was.get(kind, {}).get("rows", 0), restored=now.get(kind, {}).get("rows", 0),
                        sameBytesButSequence=kind in was and kind in now and was[kind]["sha256"] == now[kind]["sha256"])
             for kind in sorted(set(was) | set(now))}
    return dict(sourceRows=len(expected), restoredRows=len(found), missing=len(missing), extra=len(extra), differing=len(differing),
                first=[" ".join(name) for name in (missing + extra + differing)[:5]], kinds=kinds,
                sourceContentSha256=first["contentSha256"], restoredContentSha256=second["contentSha256"],
                match=expected == found and first["contentSha256"] == second["contentSha256"]
                and all(kind["sameBytesButSequence"] for kind in kinds.values()))


def restore(scoped, directory, out, schema, top, git_file=None, rebuild=False, rebuilt_file=None, keep=False):
    """Put the edition under `directory` into an empty deployment, cut an edition there, and compare the two."""
    out, seconds = Path(out), {}
    out.mkdir(parents=True, exist_ok=True)
    started = time.perf_counter()
    receipt = dict(format=RESTORED, ok=False, schemaGitSha=schema)
    try:
        manifest, digest, rows = timed(seconds, "read", lambda: edition_puts(directory))
        kinds = [entry["kind"] for entry in manifest["files"]]
        receipt["source"] = dict(seq=manifest["seq"], manifestSha256=digest, contentSha256=manifest["contentSha256"], rows=len(rows),
                                 kinds={f["kind"]: f["rows"] for f in manifest["files"]})
        key = "cs-restore-" + manifest["contentSha256"][:16]
        tip, began = scoped["export"]("tip"), scoped["export"]("changeset", key=key)
        if (tip["seq"] or tip["inFlight"] or scoped["export"]("kinds")) and not began:
            raise Stopped("The deployment is not empty, and this edition was not restored into it")
        resumed = finish_in_flight(scoped, key)
        planned, _counts = timed(seconds, "plan", lambda: plan_shadow(scoped["stage"], kinds, rows))
        # A first restore is every record added. A repeat adds nothing. Anything else is a deployment that holds
        # other records, or one that has changed since, and a restore never retires or replaces what it finds.
        if planned and (began or {}).get("state") in ("promoted", "conflicted") or any(what(row) != "add" for row in planned):
            raise Stopped(f"The deployment holds other records than this edition's: {len(planned)} differ")
        receipt["changeset"] = dict(land(scoped, changeset(key, planned, schema, "restore"), seconds), resumed=resumed,
                                    key=key, repeat=not planned)
        edition = timed(seconds, "export", lambda: cut_once(scoped["export"], out / "edition"))
        receipt["edition"] = shown(edition)
        receipt["publication"] = publish_forward(scoped, edition)
        compared = timed(seconds, "verify", lambda: compare_editions(directory, out / "edition/a"))
        receipt["verify"] = compared
        if not compared["match"]:
            raise Stopped("The restored edition is not the source edition")

        def both():
            (out / "source").mkdir(exist_ok=True)
            return materialised(directory, out / "source", kinds), materialised(out / "edition/a", out, kinds)
        was, files = timed(seconds, "materialise", both)
        shutil.rmtree(out / "source")
        receipt["materialised"] = {name: dict(file, sameAsSource=file == was[name]) for name, file in files.items()}
        if not all(file["sameAsSource"] for file in receipt["materialised"].values()):
            raise Stopped("A file materialised from the restored edition is not the source's")
        receipt["fingerprints"] = timed(seconds, "rebuild", lambda: fingerprints(top, out, files, git_file, rebuild, rebuilt_file))
        if receipt["fingerprints"]["run"] and receipt["fingerprints"]["matched"] != receipt["fingerprints"]["of"]:
            raise Stopped("The corpus rebuilt from the restored edition does not have git's fingerprints")
        receipt["ok"] = True
    except Stopped as stopped:
        receipt["stopped"] = str(stopped)
    finally:
        receipt["seconds"] = dict(seconds, total=round(time.perf_counter() - started, 2))
        receipt["calls"] = sum(client.calls for client in scoped.values())
        if not keep:
            shutil.rmtree(out / "edition", ignore_errors=True)
    return write(out, receipt)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("action", choices=["sync", "restore", "delta"])
    parser.add_argument("paths", nargs="+")
    parser.add_argument("--out")
    parser.add_argument("--config", help="The deployment's saved site and tokens; the package's own by default")
    parser.add_argument("--commit", help="sync: expected full SHA, defaults to the dump stamp or HEAD for legacy dumps")
    parser.add_argument("--allow-commit-mismatch", action="store_true", help="sync: record an explicit override of the dump commit")
    parser.add_argument("--previous", help="sync: check the plan and review record for record against the delta from this dump")
    parser.add_argument("--git", help="The git.json written with the dump: git's eight fingerprints")
    parser.add_argument("--rebuild", action="store_true", help="Rebuild the corpus from the edition here and fingerprint it")
    parser.add_argument("--rebuilt", help="The output of phase3-rebuild.ts --out on this edition's two files, run elsewhere")
    parser.add_argument("--diff-rows", type=int, default=5000, help="sync: write the diff of a changeset of at most this many rows")
    parser.add_argument("--keep", action="store_true", help="Keep the exported .ndjson files under DIR/edition/a")
    args = parser.parse_args()
    if args.action == "delta":
        found = dump_delta(*args.paths)
        print(json.dumps(dict(records=len(found), does=tally((kind, did) for (kind, _key), did in found.items()),
                              first=[f"{did} {kind} {key}" for (kind, key), did in sorted(found.items())[:20]])))
        return 0
    top = Path(evidence.git("rev-parse", "--show-toplevel"))
    config = Path(args.config) if args.config else top / "packages/convex-mirror/.convex/onco-evidence.json"
    if args.action == "restore" and not args.config:
        raise SystemExit("restore: name the empty deployment with --config; the package's own is never the target by default")
    scoped = clients(json.loads(config.read_bytes()))
    head = evidence.git("rev-parse", "HEAD")
    options = dict(git_file=args.git, rebuild=args.rebuild, rebuilt_file=args.rebuilt, keep=args.keep)
    if args.action == "sync":
        receipt = sync(scoped, args.paths[0], args.out, args.commit, head, top, diff_rows=args.diff_rows,
                       allow_commit_mismatch=args.allow_commit_mismatch, previous=args.previous, **options)
    else:
        receipt = restore(scoped, args.paths[0], args.out, head, top, **options)
    for client in scoped.values():
        client.close()
    print(json.dumps(receipt))
    return 0 if receipt["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
