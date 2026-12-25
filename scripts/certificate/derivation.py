"""V2 wire validation shared by the compiler and the independent checker."""


def unpack(doc):
    if not isinstance(doc, dict) or doc.get("format") != "onco-cert-input-v2":
        return doc, None
    base = dict(doc)
    base["format"] = "onco-cert-input-v1"
    ext = base.pop("derivation", None)
    if not isinstance(ext, dict):
        raise ValueError("missing derivation")
    return base, ext


def validate_extension(base, ext):
    def need(ok, where):
        if not ok:
            raise ValueError(f"invalid derivation at {where}")

    def array(value):
        need(isinstance(value, list), "array")
        return value

    def record(value, keys):
        need(isinstance(value, dict) and set(value) == set(keys), keys)

    def natural(x):
        return type(x) is int and x >= 0

    claims = {c["id"] for c in base["claims"]}
    options = {o["id"] for o in base["options"]}
    record(ext, ["grades", "cases", "cuts"])
    record(ext["grades"], claims)
    record(ext["cases"], options)
    tiers = ("untested", "very-low", "low", "moderate", "high")
    kinds = ("effect", "prognosis", "rate", "safety", "absence", "practice", "translation")
    safety_trusts = ("checked", "quoted", "inferred", "rejected")
    for cid, g in ext["grades"].items():
        record(g, ["start", "steps", "effect", "withoutSearch", "kind", "safetyProfile"])
        need(g["start"] in tiers and g["withoutSearch"] in tiers and type(g["effect"]) is bool, cid)
        need(g["kind"] in kinds and g["effect"] == (g["kind"] == "effect"), cid)
        need(all(natural(x) for x in array(g["steps"])), cid)
        sp = g["safetyProfile"]
        if sp is not None:
            record(sp, ["trust", "lostCount"])
            need(sp["trust"] in safety_trusts and natural(sp["lostCount"]), cid)
    cited = {o["id"]: set(o["argumentsFor"]) for o in base["options"]}
    for o in base["options"]:
        case = ext["cases"][o["id"]]
        record(case, ["branches", "against"])
        need(all(isinstance(k, str) and k in claims for k in array(case["against"])), o["id"])
        cited[o["id"]].update(case["against"])
        need(len(array(case["branches"])) == len(o["branches"]), o["id"])
        for b in case["branches"]:
            need(isinstance(b, dict), o["id"])
            b_keys = set(b)
            need(
                {"eligibility", "open", "dominance", "comparisons"}.issubset(b_keys)
                and b_keys.issubset(
                    {
                        "eligibility",
                        "open",
                        "dominance",
                        "comparisons",
                        "survivalGuardTriggered",
                        "argumentsFor",
                        "against",
                    }
                ),
                o["id"],
            )
            if "survivalGuardTriggered" in b:
                need(type(b["survivalGuardTriggered"]) is bool, o["id"])
            if "argumentsFor" in b:
                b_for = array(b["argumentsFor"])
                need(
                    all(isinstance(k, str) and k in o["argumentsFor"] for k in b_for)
                    and len(set(b_for)) == len(b_for),
                    o["id"],
                )
            if "against" in b:
                b_against = array(b["against"])
                need(
                    all(isinstance(k, str) and k in case["against"] for k in b_against)
                    and len(set(b_against)) == len(b_against),
                    o["id"],
                )
            need(b["eligibility"] in ("applies", "ineligible", "undetermined") and natural(b["open"]), o["id"])
            for key, size in (("dominance", 2), ("comparisons", 3)):
                for pair in array(b[key]):
                    need(len(array(pair)) == size and pair[0] != pair[1] and
                         all(isinstance(x, str) and x in options for x in pair[:2]), key)
                    if size == 3:
                        need(all(isinstance(x, str) and x in claims for x in array(pair[2])), key)
    for case in ext["cases"].values():
        for branch in case["branches"]:
            for x, y, ids in branch["comparisons"]:
                need(all(k in cited[x] or k in cited[y] for k in ids), "uncited comparison")
    if ext["cuts"] is not None:
        ids = set()
        for row in array(ext["cuts"]):
            need(len(array(row)) == 2, "cut")
            name, pred = row
            need(isinstance(name, str) and name.strip() == name and name and name not in ids, "cut id")
            ids.add(name)
            need(pred is None or isinstance(pred, str), "predecessor")
        need(all(p is None or p in ids for _, p in ext["cuts"]), "dangling predecessor")
