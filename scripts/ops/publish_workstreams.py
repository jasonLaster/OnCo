"""Build the public Ops snapshot locally. Never copy a source record wholesale."""
import argparse
from datetime import datetime
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sqlite3
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "packages/convex-explorer/src/ops/workstreams.generated.ts"
PREFIX = "export const snapshot = "
PUBLIC = ("schema", "translation", "ingestion", "evals", "reasoning",
          "explorer", "marketing", "research", "ops", "schema4")
STATES = dict(run="running", idle="idle", snooze="snoozed", done="done")
PRIVATE = re.compile(
    r"t3code:|t3-thread|/Users/|mcp:|webhook|quota|diana|obsidian|other projects|"
    r"provider|burn rate|thread|snooz(?!ed\")|\bholds?\b|https?:|~/|@|secret|credential|password|"
    r"codex|claude|antigravity|openai|anthropic|google|gemini|gpt-|astra|opus|sonnet|"
    r"fable|modal\b|[a-f0-9]{8}-[a-f0-9]{4}-|[\w-]{32,}", re.I)


def check(data, private=()):
    text = json.dumps(data, ensure_ascii=False).casefold()
    if PRIVATE.search(text) or any(s and s.casefold() in text for s in private):
        raise ValueError("Private content detected. Do not publish.")


def progress(items, unit):
    if not items:
        return None
    remaining = [m for m in items if m["status"] != "done"]
    hours = [m["estHoursLeft"] for m in remaining if m["estHoursLeft"] is not None]
    if any(type(h) not in (float, int) or h < 0 for h in hours):
        raise ValueError("Invalid estimate")
    return dict(done=len(items)-len(remaining), total=len(items),
                hours=round(sum(hours), 6) if hours or not remaining else None,
                partial=len(hours) < len(remaining), unit=unit)


def basis(item):
    # Only the measurement, never the surrounding worker or operational notes.
    text = item["basis"]
    if "scoped reviews (" in text and "extrapolation." in text:
        return "Based on scoped reviews (" + text.split("scoped reviews (")[1].split("extrapolation.")[0] + "extrapolation."
    if "weakest-flagged claims" in text and " h," in text:
        return "Review sample: " + text.split(": read ")[1].split(" h,")[0] + " h)."
    for start, end in [("Measured 65 pools", "resumes."),
                       ("Estimate 0.4 h =", "rebase and landing."),
                       ("Estimate unchanged", "a further one."),
                       ("Estimate, not measured", "quality assurance"),
                       ("No measured final reconciliation", "queue."),
                       ("no similar slice", "to measure."),
                       ("no similar wiring slice", "spec authoring).")]:
        if start in text and end in text.split(start)[1]:
            return start + text.split(start)[1].split(end)[0] + end
    return None


def build(home):
    manager, portfolio = home / "pace-governor", home / "portfolio"
    prd = json.loads((manager / "prd.json").read_text())
    source = json.loads((manager / "portfolio.json").read_text())
    rows = {w["id"]: w for w in source["workstreams"]}
    db = sqlite3.connect((portfolio / "portfolio.db").as_uri()+"?mode=ro", uri=True)
    states = dict(db.execute("SELECT ws,state FROM snapshots WHERE ts=(SELECT max(ts) FROM snapshots)"))
    db.close()
    result = []
    for key in PUBLIC:
        w, report = rows[key], prd[key]
        path = portfolio / "milestones" / (key+".json")
        plan = json.loads(path.read_text()) if key in ("schema", "translation", "ingestion") else {}
        milestones = {m["id"]: m for m in plan.get("milestones", [])}
        unit = plan.get("unit", "wall-clock hours")
        goals, linked = [], {}
        for goal in report["goals"]:
            text, measure = goal["text"], goal["measure"]
            if key == "ops" and text.startswith("Provider quotas"):
                continue
            measure = measure.replace(", accepted by the owner", "").replace("other Modal use", "other computing work")
            items = [milestones[mid] for mid in goal.get("ms", [])]
            linked.update((m["id"], m) for m in items)
            notes = list(dict.fromkeys(filter(None, (basis(m) for m in items if m["status"] != "done"))))
            goals.append(dict(text=text, measure=measure, progress=progress(items, unit), basis=notes))
        problem = report["problem"].replace("time and quota", "time")
        if key == "ops" and "Without a manager, workstreams stall" in problem:
            problem = "Without a manager, workstreams stall and nobody can see where things stand."
        exclusions = [s.split(": held at")[0].replace("takes quota from", "takes resources from")
                      for s in report["nonGoals"] if "snooze" not in s and not (key == "schema4" and s.startswith("Spending "))]
        facts = [dict(label=k, value=v, date=source["asOf"].split()[0])
                 for k, v in w["facts"] if k not in ("Next", "Active slices") and not PRIVATE.search(k+" "+v)]
        result.append(dict(name=w["name"], priority=w["priority"], state=STATES[states[key]],
                           problem=problem, goals=goals, nonGoals=exclusions, facts=facts,
                           progress=progress(list(linked.values()), unit), finish=plan.get("finishLine")))
    result.sort(key=lambda w: w["priority"])
    check(result, [rows["other"]["name"], *rows["other"]["titles"]])
    return result


def read_snapshot():
    return json.loads(OUTPUT.read_text().removeprefix(PREFIX).removesuffix(";\n"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reviewed", help="digest of locally reviewed public wording")
    args = parser.parse_args()
    rows = build(Path(os.environ.get("ONCO_PORTFOLIO_HOME", "~/.onco-modal")).expanduser().resolve())
    old = read_snapshot()["rows"] if OUTPUT.exists() else []
    if old == rows:
        print("Unchanged")
        return
    names = {w["name"] for w in rows}
    print("Changed:", [r["name"] for r in rows if r not in old],
          "Removed:", [r["name"] for r in old if r["name"] not in names])
    # A denylist cannot identify arbitrary personal information. Require local
    # review of new prose, while allowing routine numeric and state changes.
    def wording(records):
        if isinstance(records, dict):
            records = list(records.values())
        if isinstance(records, list):
            return set().union(*(wording(v) for v in records))
        return {records} if isinstance(records, str) and records not in STATES.values() else set()
    new = sorted(wording(rows) - wording(old))
    digest = sha256(json.dumps(new).encode()).hexdigest()
    if new and args.reviewed != digest:
        print(*new, sep="\n")
        raise SystemExit("Review locally before rerunning with --reviewed "+digest)
    now = datetime.now(ZoneInfo("America/Los_Angeles"))
    snapshot = dict(generated=now.strftime("%b %-d, %Y at %-I:%M %p PT"), rows=rows)
    check(snapshot)
    OUTPUT.write_text(PREFIX + json.dumps(snapshot, ensure_ascii=False, indent=2, allow_nan=False) + ";\n")


if __name__ == "__main__":
    main()
