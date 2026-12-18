"""ClinicalTrials.gov v2 network step. See docs/TRIAL-REGISTRY.md for the offline join."""
import argparse
import fcntl
import gzip
import json
import os
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path.home() / ".cache/onco-trial-registry"
API = "https://clinicaltrials.gov/api/v2/"
SUMMARY = "NCTId,OverallStatus,HasResults,Phase,StudyType,LastUpdatePostDateStruct"
FIELDS = SUMMARY + (",BriefTitle,WhyStopped,StartDateStruct,PrimaryCompletionDateStruct,"
                    "CompletionDateStruct,ResultsFirstPostDateStruct,LeadSponsor,EnrollmentInfo,"
                    "Condition,ArmGroupLabel,ArmGroupType,InterventionType,InterventionName,"
                    "InterventionArmGroupLabel,LocationCountry,OutcomeMeasuresModule")


def today():
    return datetime.now(timezone.utc).date().isoformat()


def pace(delay=0):
    # Shards in sibling worktrees share one request clock, including Retry-After.
    ROOT.mkdir(parents=True, exist_ok=True)
    with (ROOT / "next-request").open("a+") as clock:
        fcntl.flock(clock, fcntl.LOCK_EX)
        clock.seek(0)
        due = float(clock.read() or 0)
        if not delay:
            time.sleep(max(0, due - time.time()))
        clock.seek(0)
        clock.truncate()
        clock.write(str(max(due, time.time() + (delay or 1.4))))


def fetch(path, **params):
    url = API + path + ("?" + urlencode(params) if params else "")
    for attempt in range(6):
        pace()
        try:
            req = Request(url, headers={"User-Agent": "OnCo registry ingestion (https://onco.cc)"})
            with urlopen(req, timeout=120) as response:
                return json.load(response)
        except (OSError, ValueError) as error:
            delay = 2 ** (attempt + 1)
            if isinstance(error, HTTPError):
                if error.code != 429 and error.code < 500:
                    raise
                retry = error.headers.get("Retry-After", "")
                delay = max(delay, int(retry) if retry.isdigit() else 60)
            if attempt == 5:
                raise
            pace(delay)


def save(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(f".{os.getpid()}.tmp")
    with gzip.open(temp, "wt") as stream:
        json.dump(obj, stream, separators=(",", ":"))
    temp.replace(path)


def load(path):
    with gzip.open(path, "rt") as stream:
        return json.load(stream)


def summary(study):
    p = study["protocolSection"]
    nct = p["identificationModule"]["nctId"]
    design, status = p["designModule"], p["statusModule"]
    if not re.fullmatch(r"NCT[0-9]{8}", nct) or design["studyType"] != "INTERVENTIONAL":
        raise ValueError(nct)
    return nct, (status["overallStatus"], study["hasResults"], design.get("phases", []),
                 status.get("lastUpdatePostDateStruct"))


def inventory(cache):
    rows = {}
    page = 0
    params = {"query.cond": "cancer", "filter.advanced": "AREA[StudyType]INTERVENTIONAL",
              "pageSize": 1000, "fields": SUMMARY, "countTotal": "true"}
    while True:
        path = cache / f"page-{page}.json.gz"
        if not path.exists():
            save(path, fetch("studies", **params))
        data = load(path)
        if page == 0:
            total = data["totalCount"]
        if total != data.get("totalCount", total) or not data["studies"]:
            raise ValueError("Incomplete or changing inventory")
        for study in data["studies"]:
            nct, info = summary(study)
            if nct in rows:
                raise ValueError(f"Repeated {nct}")
            rows[nct] = info
        page += 1
        if page % 10 == 0:
            print(len(rows), "/", total, flush=True)
        if not data.get("nextPageToken"):
            break
        params["pageToken"] = data["nextPageToken"]
    if len(rows) != total:
        raise ValueError(f"Only {len(rows)} of {total}")
    return dict(sorted(rows.items()))


def batch(cache, ids, rows):
    path = cache / f"{ids[0]}-{ids[-1]}-{len(ids)}.json.gz"
    if path.exists():
        records = load(path)
    else:
        records = []
        params = {"filter.ids": ",".join(ids), "fields": FIELDS, "pageSize": 1000}
        seen = set()
        while True:
            page = fetch("studies", **params)
            records.extend({"checkedOn": today(), "study": s} for s in page["studies"])
            token = page.get("nextPageToken")
            if not token:
                break
            if token in seen:
                raise ValueError("Repeated detail cursor")
            seen.add(token)
            params["pageToken"] = token
    actual = sorted(summary(r["study"]) for r in records)
    if actual != [(nct, rows[nct]) for nct in ids]:
        raise ValueError(f"Missing, duplicate or changed studies in {ids[0]}..{ids[-1]}")
    if not path.exists():
        save(path, records)
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scope", choices=["inventory", "pilot", *map(str, range(32))])
    args = parser.parse_args()
    stamp = fetch("version")["dataTimestamp"]
    if not re.fullmatch(r"[0-9T:.+-]+", stamp):
        raise ValueError("Unexpected registry timestamp")
    cache = ROOT / stamp
    # Only one inventory download even when a whole wave starts at once.
    cache.mkdir(parents=True, exist_ok=True)
    with (cache / "lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        rows = inventory(cache)
    phase3 = [r for r in rows.values() if "PHASE3" in r[2]]
    print(stamp, len(rows), "interventional;", len(phase3), "phase 3;",
          sum(r[1] for r in phase3), "phase 3 with results;",
          sum(r[0] == "WITHDRAWN" for r in rows.values()), "withdrawn overall", flush=True)
    if args.scope == "inventory":
        return
    pilot = args.scope == "pilot"
    selected = {nct: r for nct, r in rows.items() if
                (r[1] and "PHASE3" in r[2] if pilot else min(31, int(nct[3:]) // 250000) == int(args.scope))}
    ids = [nct for nct, r in selected.items() if r[0] != "WITHDRAWN"]
    withdrawn = [nct for nct, r in selected.items() if r[0] == "WITHDRAWN"]
    records = []
    for offset in range(0, len(ids), 50):
        records.extend(batch(cache, ids[offset:offset+50], rows))
        if offset % 500 == 0:
            print(len(records), "/", len(ids), flush=True)
    if not records or fetch("version")["dataTimestamp"] != stamp:
        raise ValueError("Empty or changing registry, retry with a fresh inventory")
    phase_ids = [nct for nct, r in rows.items() if "PHASE3" in r[2]] if pilot else []
    save(Path("scripts/registry-input.json.gz"), dict(scope=args.scope, ids=ids, phaseIds=phase_ids,
         withdrawn=withdrawn, records=records))
    print("Staged", len(records), "studies for the Modal join")


if __name__ == "__main__":
    main()
