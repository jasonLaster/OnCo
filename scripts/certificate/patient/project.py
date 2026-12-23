"""Project the final synthetic P4 charts to anonymous situation inputs only."""
import collections
import json
import sys

with open(sys.argv[1]) as src:
    data = json.load(src)
if data["status"] != "final" or len(data["charts"]) != 22:
    raise ValueError("Expected 22 final charts")
counts = collections.Counter()
situations = []
for chart in data["charts"]:
    if chart.get("evaluable") is False:
        print("Excluded", chart["id"], file=sys.stderr)
        continue
    s = chart["situation"]
    current = collections.defaultdict(set)
    for f in chart["facts"]:
        counts[(f["kind"], f["status"])] += 1
        if f["kind"] == "dimension" and f["status"] in ("live", "unresolved"):
            current[f["dimension"]].update(f["values"])
    if current != {k: set(v) for k, v in s.items() if k != "cancer"}:
        raise ValueError("Projection differs from active alternatives")
    situations.append(s)
print(counts, file=sys.stderr)
print(json.dumps(situations, separators=(",", ":")))
