"""The measured Phase 3B run (docs/convex/PHASE-3B.md): two integrations in shadow, then the recovery drill.

  python3 packages/convex-mirror/phase3b.py --old OLD.tsv.gz --old-git OLD.json --old-commit SHA \\
      --new NEW.tsv.gz --new-git NEW.json --new-commit SHA --target TARGET.json --out DIR [--rebuild]

Both deployments start empty: this package's own, and the one whose site and tokens are saved at TARGET.json. The
two dumps are what scripts/convex/phase3-dump.ts wrote at two commits, each with its git.json.

  1. sync the older dump, then sync it again: the second run writes nothing and opens no changeset
  2. sync the newer dump: one changeset, which is the difference between the two dump files and nothing else
  3. sync it again: nothing
  4. restore the edition that left into the empty target, compare, and restore it again: nothing

Every step is `shadow_sync.py` as a person would run it. Each receipt is under DIR, and DIR/results.json holds
them all with what this script checked between them. With --rebuild each new edition is rebuilt and fingerprinted
here (about 2 GB and a minute each, three times).
"""
import argparse
import json
from pathlib import Path
import shutil
import sys

import evidence
from evidence import review, status
from shadow_sync import clients, dump_delta, restore, sync, tally

HERE = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for name in ("old", "old-git", "old-commit", "new", "new-git", "new-commit", "target", "out"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--rebuild", action="store_true")
    parser.add_argument("--keep", action="store_true", help="Keep the exported .ndjson files of the restored edition")
    args = parser.parse_args()
    out, top = Path(args.out), HERE.parent.parent
    out.mkdir(parents=True, exist_ok=True)
    source = clients(json.loads((HERE / ".convex/onco-evidence.json").read_bytes()))
    target = clients(json.loads(Path(args.target).read_bytes()))
    for name, scoped in (("source", source), ("target", target)):
        if scoped["export"]("tip")["seq"] or scoped["export"]("kinds"):
            raise SystemExit(f"The {name} deployment is not empty")
    schema = evidence.git("rev-parse", "HEAD")
    results = dict(schemaGitSha=schema, scopedTokens=dict(source=source["stage"].token != source["export"].token,
                                                           target=target["stage"].token != target["export"].token))

    def step(name, run):
        print(name, flush=True)
        results[name] = run()
        (out / "results.json").write_text(json.dumps(results, indent=1))
        if not results[name].get("ok", True):
            raise SystemExit(f"{name} did not pass: {results[name].get('stopped') or results[name].get('failed')}")
        return results[name]

    def checked(receipt, **facts):
        """A receipt with what this script expected of it. `failed` names each expectation it did not meet."""
        failed = [name for name, held in facts.items() if not held]
        return dict(receipt, expected=sorted(facts), failed=failed, ok=receipt["ok"] and not failed)

    def changesets():
        return source["export"]("tip")["seq"]

    older = dict(commit=args.old_commit, git_file=args.old_git)
    newer = dict(commit=args.new_commit, git_file=args.new_git)
    first = step("syncOld", lambda: sync(source, args.old, out / "sync-old", schema=schema, top=top, rebuild=args.rebuild, **older))

    def again(name, dump, before, options):
        seq = changesets()
        receipt = sync(source, dump, out / name, schema=schema, top=top, **options)
        return checked(receipt, noChangeset=receipt["changeset"]["key"] is None, nothingWritten=receipt["changeset"]["written"] == 0,
                       nothingStaged=receipt["changeset"]["staged"]["inserted"] == 0, sameSequence=changesets() == seq,
                       sameEdition=receipt["edition"]["manifestSha256"] == before["edition"]["manifestSha256"],
                       editionNotRecordedAgain=receipt["edition"]["recorded"] is False, publicationStayed=receipt["publication"]["moved"] is False,
                       sameMaterialisedFiles=receipt["materialised"] == before["materialised"])
    step("syncOldAgain", lambda: again("sync-old-again", args.old, first, older))

    def wave():
        expected = dump_delta(args.old, args.new)
        receipt = sync(source, args.new, out / "sync-new", schema=schema, top=top, rebuild=args.rebuild, keep=True, diff_rows=20000, **newer)
        _said, staged, _bodies = review(source["export"], receipt["changeset"]["key"])
        reviewed = {(row["kind"], row["key"]): status(row) for row in staged}
        return dict(checked(receipt, diffIsTheDumpDelta=reviewed == expected, oneSequence=receipt["edition"]["seq"] == first["edition"]["seq"] + 1,
                            everyRowLanded=receipt["changeset"]["written"] == len(expected)),
                    dumpDelta=dict(records=len(expected), does=tally((kind, did) for (kind, _key), did in expected.items()),
                                   groups=sorted({f"{row['kind']} {row.get('group') or row['key']}" for row in staged})))
    second = step("syncNew", wave)
    step("syncNewAgain", lambda: again("sync-new-again", args.new, second, newer))

    # The recovery drill: the edition the source just published, into a deployment that holds nothing.
    directory = out / "sync-new/edition/a"

    def drill():
        receipt = restore(target, directory, out / "restore", schema, top, git_file=args.new_git, rebuild=args.rebuild, keep=True)
        return checked(receipt, sameContent=receipt["edition"]["contentSha256"] == second["edition"]["contentSha256"],
                       sameRows=receipt["edition"]["rows"] == second["edition"]["rows"],
                       sameRowsAKind={k: v["rows"] for k, v in receipt["edition"]["kinds"].items()} == {k: v["rows"] for k, v in second["edition"]["kinds"].items()},
                       sameMaterialisedFiles={k: v["sha256"] for k, v in receipt["materialised"].items()} == {k: v["sha256"] for k, v in second["materialised"].items()},
                       sameFingerprints=receipt["fingerprints"].get("lines") == second["fingerprints"].get("lines"))
    restored = step("restore", drill)

    def repeat():
        seq = target["export"]("tip")["seq"]
        receipt = restore(target, directory, out / "restore-again", schema, top)
        return checked(receipt, nothingWritten=receipt["changeset"]["written"] == 0, repeat=receipt["changeset"]["repeat"] is True,
                       sameSequence=target["export"]("tip")["seq"] == seq, sameEdition=receipt["edition"]["manifestSha256"] == restored["edition"]["manifestSha256"])
    step("restoreAgain", repeat)

    # What each deployment says of itself at the end, read with the export token alone.
    step("published", lambda: dict(source=source["export"]("published"), target=target["export"]("published"),
                                   sourceTip=source["export"]("tip"), targetTip=target["export"]("tip")))
    for client in [*source.values(), *target.values()]:
        client.close()
    if not args.keep:
        for name in ("sync-new", "restore"):
            shutil.rmtree(out / name / "edition", ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
