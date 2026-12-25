#!/usr/bin/env python3
"""certify.py INPUT.json OUTDIR: compile the exported facts to Lean, let the kernel check them, and report.

The kernel checks that the derivation from the facts gives the engine's reading of every recorded claim and every
altered copy, and does not give the reading the engine had before the alteration. Lean also prints what it derived.
This script compares that text with the engine's answer on its own, so a slip in the Lean comparison would show.
Exit: 0 certified, 1 not certified, 2 malformed input."""
import collections
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
AXIOMS = {"propext", "Classical.choice", "Quot.sound"}
CAMEL = {"not-comparative": "notComparative", "endpoint-not-comparable": "endpointNotComparable", "mixed-sides": "mixedSides",
         "no-oriented-estimate": "noOrientedEstimate", "direction-unknown": "directionUnknown"}
SIDES = {-1: "below", 0: "neither", 1: "above"}


def nm(s):
    if not isinstance(s, str) or not s or "\0" in s:
        raise ValueError(f"bad name {s!r}")
    return 'nm!"%s"' % "".join("\\" + c if c in '\\"' else "\\x%02x" % ord(c) if ord(c) < 32 or ord(c) == 127 else c for c in s)


def opt(x, f=nm):
    return "none" if x is None else f"(some {f(x)})"


def lst(xs, f=nm):
    return "[" + ", ".join(map(f, xs)) + "]"


def flag(x):
    if not isinstance(x, bool):
        raise ValueError(f"bad flag {x!r}")
    return str(x).lower()


def num(x):
    n, d = Decimal(x).as_integer_ratio()
    return f"⟨{n}, {d}⟩" if n >= 0 else f"⟨({n}), {d}⟩"


def pair(x):
    return f"({num(x[0])}, {num(x[1])})"


def item(x):
    return f"⟨{nm(x['kind'])}, {nm(x['id'])}, {opt(x['qualifier'])}⟩"


def situation(s):
    return f"⟨{nm(s['cancer'])}, {lst(s['dims'], lambda d: '⟨%s, %s⟩' % (nm(d['dim']), lst(d['values'])))}⟩"


def result(r):
    test = lambda t: f"⟨{opt(t['p'], num)}, {opt(t['sidedness'])}, {opt(t['type'])}, {opt(t['relation'])}⟩"
    names = ("groupBasis", "analysisMethod")
    tail = ("analysis", "timeOrigin", "cohort", "supersedes", "landmark")
    return "⟨" + ", ".join([nm(r["id"]), nm(r["pmid"]), nm(r["kind"]), flag(r["perUnit"]), opt(r["referenceGroup"]), opt(r["measure"]),
                            opt(r["estimate"], num), opt(r["interval"], pair), opt(r["test"], test), *(opt(r[k]) for k in names),
                            flag(r["subgroup"]), *(opt(r[k]) for k in tail)]) + "⟩"


def binding(b):
    return "⟨" + ", ".join([nm(b["result"]), lst(b["population"], situation), nm(b["endpoint"]), lst(b["intervention"], item),
                            lst(b["comparator"], item), lst(b["background"], item), opt(b["comparatorKind"]), opt(b["regimen"]), opt(b["assay"])]) + "⟩"


def cohort(c):
    return f"⟨{nm(c['id'])}, {lst(c['parents'])}, {opt(c['trial'])}, {lst(c['overlaps'])}⟩"


def citation(c):
    return f"⟨{nm(c['result'])}, {nm(c['claim'])}, {nm(c['direction'])}, {nm(c['inference'])}⟩"


def doubt(d):
    return "⟨" + ", ".join([nm(d["id"])] + [opt(d[k]) for k in ("targetClaim", "targetResult", "basisResult", "basisClaim")]) + "⟩"


def claim(c):
    line = lambda l: f"⟨{nm(l['result'])}, {nm(l['direction'])}, {nm(l['inference'])}⟩"
    return "⟨" + ", ".join([nm(c["id"]), nm(c["kind"]), opt(c["endpoint"]), opt(c["timeOrigin"]), lst(c["intervention"], item),
                            lst(c["comparator"], item), situation(c["situation"]), opt(c["regimen"]), opt(c["assay"]), str(int(c["searches"])),
                            lst(c["lines"], line)]) + "⟩"


def gap(g):
    kind, *rest = g
    if kind == "population":
        return f".population {nm(rest[0])} .{ {'partial': 'partly'}.get(rest[1], rest[1]) }"
    if kind in ("endpoint", "assay"):
        return f".{kind} {nm(rest[0])} {nm(rest[1])}"
    if kind == "comparison":
        return f".{rest[0]}"
    if kind in ("clock", "analysis"):
        return f".{kind} {nm(rest[0])}"
    return {"same-study": ".sameStudy", "design": ".design"}[kind]


def finding(r):
    a = r["answer"]
    reply = "none" if a is None else "(some .line)" if a == {"line": True} else f"(some (.doubt {nm(a['defeater'])}))"
    return (f"⟨{nm(r['result'])}, .{r['relation']}, .{r['tier']}, {lst(r['gaps'], gap)}, {flag(r['independent'])}, "
            f"{flag(r['randomized'])}, {reply}, {lst(r['citedBy'])}⟩")


def reading(e):
    if e["unassertable"] is not None:
        return f".silent .{CAMEL[e['unassertable']]}"
    if (e["asserts"] == "no-difference") != (e["side"] == 0):
        raise ValueError("a side and an assertion of no difference")
    return (f".read .{SIDES[int(e['side'])]} {int(e['strength'])} .{e['status']} {int(e['insufficient'])} "
            f"{lst(e['corroborations'])} {lst(e['refuters'], finding)}")


def normal(e, printed=False):
    """The engine's reading and Lean's printed one in the same words, with list order removed."""
    if e.get("unassertable") is not None:
        return CAMEL.get(e["unassertable"], e["unassertable"])
    side = e["side"] if printed else SIDES[int(e["side"])]
    words = lambda g: ["partly" if x == "partial" else x for x in g]
    found = [{**r, "gaps": sorted(words(g) for g in r["gaps"]), "citedBy": sorted(r["citedBy"])} for r in e["refuters"]]
    return [side, int(e["strength"]), e["status"], int(e["insufficient"]), sorted(e["corroborations"]),
            sorted(found, key=lambda r: json.dumps(r, sort_keys=True))]


class Module:
    """Cases with each distinct record written once."""

    def __init__(self, name):
        self.name, self.defs, self.names, self.groups, self.members = name, [], {}, collections.defaultdict(list), []

    def share(self, prefix, kind, body):
        if (kind, body) not in self.names:
            self.names[kind, body] = ref = f"{prefix}{len(self.names)}"
            self.defs.append(f"def {ref} : {kind} := {body}")
        return self.names[kind, body]

    def add(self, group, case):
        f = case["facts"]
        many = lambda key, prefix, kind, fn: lst(f[key], lambda x: self.share(prefix, kind, fn(x)))
        parents = lst(f["parents"], lambda x: f"({nm(x[0])}, {nm(x[1])})")
        facts = self.share("f", "Facts", "⟨" + ", ".join([
            self.share("c", "Claim", claim(f["claim"])), many("results", "r", "Result", result), many("bindings", "b", "Binding", binding),
            many("cohorts", "k", "Cohort", cohort), many("citations", "q", "Citation", citation), many("defeaters", "d", "Doubt", doubt), parents]) + "⟩")
        self.groups[group].append(f"⟨{facts}, {reading(case['engine'])}⟩")
        if group == "altered":
            self.groups["stale"].append(f"⟨{facts}, {reading(case['before'])}⟩")
        self.members.append((group, case))

    def text(self):
        groups = "\n".join(f"def {g} : List Case := [{', '.join(self.groups[g])}]" for g in ("recorded", "altered", "stale"))
        nl = "\n"
        return f"""import Refutation
/-! GENERATED by certify.py. -/
set_option maxRecDepth 100000
set_option maxHeartbeats 0
namespace OncoRefutation.{self.name}
{nl.join(self.defs)}
{groups}
#eval (recorded ++ altered).forM fun c => IO.println ("DERIVED " ++ (derive c.facts).json)
theorem recorded_ok : recorded.all Case.ok = true := by decide +kernel
theorem altered_ok : altered.all Case.ok = true := by decide +kernel
theorem stale_refused : stale.all (!·.ok) = true := by decide +kernel
end OncoRefutation.{self.name}
"""


def book(b):
    imp = lambda x: "(" + ", ".join([lst(x["cancers"]), nm(x["if"]["dimension"]), lst(x["if"]["values"]), nm(x["then"]["dimension"]),
                                     lst(x["then"]["values"]), lst(x["values"][0]), lst(x["values"][1])]) + ")"
    return (f"⟨{lst(b['families'].items(), lambda x: f'({nm(x[0])}, {nm(x[1])})')}, "
            f"{lst(b['exhaustive'].items(), lambda x: f'({nm(x[0])}, {lst(x[1])})')}, {lst(b['implications'], imp)}⟩")


def edition(doc, sha, modules, found):
    names = [m.name for m in modules]
    union = lambda g: " ++ ".join(f"{n}.{g}" for n in names)
    parts = lambda t: ", ".join(f"{n}.{t}" for n in names)
    nl = "\n"
    return f"""import Refutation
{nl.join('import ' + n for n in names)}
/-! GENERATED by certify.py. The hashes are embedded, not verified in Lean. -/
set_option maxRecDepth 100000
namespace OncoRefutation
def inputSha256 : String := "{sha}"
def manifestSha256 : String := "{doc['edition']['manifestSha256']}"
def rulebook : Rulebook := {book(doc['rulebook'])}
theorem rulebook_agrees : rulebook.agrees = true := by decide +kernel
def recorded : List Case := {union('recorded')}
def altered : List Case := {union('altered')}
def stale : List Case := {union('stale')}
/-- From the facts alone: the engine's reading of every recorded claim and every altered copy, the stated number of
    contrary findings, and never the reading an altered copy had before it was altered. -/
theorem refutations_certified :
    (∀ c ∈ recorded, (derive c.facts).matches c.engine = true) ∧ (∀ c ∈ altered, (derive c.facts).matches c.engine = true) ∧
    (∀ c ∈ stale, (derive c.facts).matches c.engine = false) ∧
    (recorded.map fun c => c.engine.count).sum = {found} ∧ altered.length = {len(doc['altered'])} ∧ stale.length = {len(doc['altered'])} := by
  have r : recorded.all Case.ok = true := by simp only [recorded, List.all_append, {parts('recorded_ok')}, Bool.and_self]
  have a : altered.all Case.ok = true := by simp only [altered, List.all_append, {parts('altered_ok')}, Bool.and_self]
  have s : stale.all (!·.ok) = true := by simp only [stale, List.all_append, {parts('stale_refused')}, Bool.and_self]
  refine ⟨fun c h => List.all_eq_true.mp r c h, fun c h => List.all_eq_true.mp a c h, fun c h => ?_, ?_, ?_, ?_⟩
  · simpa [Case.ok] using List.all_eq_true.mp s c h
  all_goals decide +kernel
#print axioms refutations_certified
#print axioms rulebook_agrees
#print axioms finding_sound
#print axioms contradicted_iff
#print axioms same_study_not_direct
end OncoRefutation
"""


def lean(work, name):
    t = time.time()
    run = subprocess.run(["lean", "-o", f"{name}.olean", f"{name}.lean"], cwd=work, capture_output=True, text=True,
                         env={**os.environ, "LEAN_PATH": str(work)})
    return run.returncode, run.stdout + run.stderr, time.time() - t


def main(source, out):
    raw = source.read_bytes()
    try:
        doc = json.loads(raw, parse_float=Decimal)
        if doc["format"] != "onco-refutation-input-v1" or not doc["claims"] or not doc["altered"]:
            raise ValueError("wrong format or empty input")
        if len({c["name"] for c in doc["claims"]}) != len(doc["claims"]):
            raise ValueError("a claim appears twice")
        # Claims on the same treatments sit together, so that they share records.
        cases = [("recorded", c) for c in sorted(doc["claims"], key=lambda c: (json.dumps([c["facts"]["claim"]["intervention"], c["facts"]["claim"]["comparator"]]), c["name"]))]
        cases += [("altered", c) for c in doc["altered"]]
        modules, size = [], 0
        for group, case in cases:
            weight = 1 + len(case["facts"]["bindings"])
            if not modules or size + weight > 700:
                modules.append(Module(f"Part{len(modules)}")); size = 0
            modules[-1].add(group, case); size += weight
        found = sum(len(c["engine"].get("refuters", [])) for c in doc["claims"])
        work = out / "lean"
        work.mkdir(parents=True)
        (work / "Refutation.lean").write_bytes((HERE / "Refutation.lean").read_bytes())
        for m in modules:
            (work / f"{m.name}.lean").write_text(m.text())
        (work / "Edition.lean").write_text(edition(doc, hashlib.sha256(raw).hexdigest(), modules, found))
    except (KeyError, TypeError, ValueError) as e:
        print(f"malformed input: {e!r}", file=sys.stderr)
        return 2
    start = time.time()
    code, log, _ = lean(work, "Refutation")
    if code or "sorry" in log:
        print(log)
        return 1
    with ThreadPoolExecutor(int(os.environ.get("LEAN_JOBS") or os.cpu_count() or 1)) as pool:
        runs = list(pool.map(lambda m: lean(work, m.name), modules))
    rows, wrong, kernel = {"recorded": [], "altered": []}, 0, True
    for m, (code, log, seconds) in zip(modules, runs):
        lines = [json.loads(x[8:]) for x in log.splitlines() if x.startswith("DERIVED ")]
        rest = "\n".join(x for x in log.splitlines() if not x.startswith("DERIVED "))
        print(f"{m.name}: {len(m.members)} cases, exit {code}, {seconds:.1f}s")
        if code or rest.strip():
            kernel = False
            print(rest[:3000])
        if len(lines) != len(m.members):
            kernel = False
            print(f"{m.name}: {len(lines)} of {len(m.members)} readings printed")
            continue
        for (group, case), got in zip(m.members, lines):
            same = normal(got, True) == normal(case["engine"])
            row = {"name": case["name"], "claim": case["facts"]["claim"]["id"], "match": same, "lean": got, "engine": case["engine"]}
            if group == "altered":
                row.update(change=case["change"], staleRefused=normal(got, True) != normal(case["before"]))
            if not same or row.get("staleRefused") is False:
                wrong += 1
                if wrong <= 10:
                    print("MISMATCH", json.dumps(row, default=str)[:3000])
            rows[group].append(row)
    axioms = set()
    if kernel:
        code, log, _ = lean(work, "Edition")
        print(log)
        blocks = re.findall(r"depends on axioms: \[([^\]]*)\]", log)
        axioms = {a.strip() for b in blocks for a in b.split(",")}
        kernel = code == 0 and len(re.findall(r"depends on axioms|does not depend on any axioms", log)) == 5 and axioms <= AXIOMS
    findings = [{"claim": r["claim"], "result": x["result"], "status": r["engine"]["status"], "match": r["match"], "engine": x,
                 "lean": next((y for y in r["lean"].get("refuters", []) if y["result"] == x["result"]), None)}
                for r in rows["recorded"] for x in r["engine"].get("refuters", [])]
    for name, data in (("findings", findings), ("altered", rows["altered"])):
        (out / f"{name}.jsonl").write_text("".join(json.dumps(r, default=float) + "\n" for r in data))
    kinds = collections.Counter(g[0] for r in rows["altered"] for x in r["engine"].get("refuters", []) for g in x["gaps"])
    summary = {
        "format": "onco-refutation-receipt-v1", "edition": doc["edition"], "inputSha256": hashlib.sha256(raw).hexdigest(),
        "certified": kernel and wrong == 0, "claims": len(rows["recorded"]), "claimsMatched": sum(r["match"] for r in rows["recorded"]),
        "findings": len(findings), "findingsMatched": sum(f["match"] for f in findings),
        "altered": len(rows["altered"]), "alteredMatched": sum(r["match"] for r in rows["altered"]),
        "staleRefused": sum(r["staleRefused"] for r in rows["altered"]), "changes": len({r["change"] for r in rows["altered"]}),
        "alteredGapKinds": dict(sorted(kinds.items())), "axioms": sorted(axioms), "seconds": round(time.time() - start, 1),
    }
    (out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary))
    return 0 if summary["certified"] else 1


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.exit(main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()))
