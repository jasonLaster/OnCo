#!/usr/bin/env python3
"""onco-cert-input-v1 or v2 JSON -> OncoCert/Data.lean + OncoCert/Checked.lean (deterministic; stdlib only).
usage: compile_cert.py INPUT.json [OUTDIR] [--tactic "decide +kernel"]"""
import hashlib, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from derivation import unpack, validate_extension

TIERS = {"high": "some .high", "moderate": "some .moderate", "low": "some .low",
         "very-low": "some .veryLow", "untested": "none"}
GAPS = {"population": "population", "endpoint": "endpoint", "comparison": "comparison", "clock": "clock",
        "assay": "assay", "same-study": "sameStudy", "design": "design", "analysis": "analysis"}
RELATIONS = ["opposes", "excludes"]
STATUSES = ["contradicted", "answered", "qualified", "corroborated", "unconfirmed", "searched", "unchallenged"]
VERDICT_LEAN = {
    "supported": "supported",
    "uncertain": "uncertain",
    "contested": "contested",
    "not-supported": "notSupported",
    "undetermined": "undetermined",
    "ineligible": "ineligible",
}
VERDICTS = list(VERDICT_LEAN)


class Bad(Exception):
    pass


def need(cond, msg):
    if not cond:
        raise Bad(msg)


def get(obj, key, kind, where):
    need(isinstance(obj, dict), "%s: expected an object" % where)
    need(key in obj, "%s: missing field %r" % (where, key))
    v = obj[key]
    ok = isinstance(v, kind) and not (kind is int and isinstance(v, bool))
    need(ok, "%s: field %r must be %s, got %r" % (where, key, kind.__name__, v))
    return v


def exact_keys(obj, allowed, where):
    need(isinstance(obj, dict), "%s: expected an object" % where)
    missing = sorted(allowed - set(obj))
    extra = sorted(set(obj) - allowed)
    need(not missing, "%s: missing field(s) %s" % (where, ", ".join(repr(k) for k in missing)))
    need(not extra, "%s: unknown field(s) %s" % (where, ", ".join(repr(k) for k in extra)))


def check_id(value, what, where):
    need(isinstance(value, str) and len(value) > 0 and value == value.strip(),
         "%s: %s must be a non-empty trimmed string id, got %r" % (where, what, value))
    return value


def id_strings(obj, key, where):
    v = get(obj, key, list, where)
    for i, x in enumerate(v):
        check_id(x, "%s[%d]" % (key, i), where)
    unique(v, "%s in %s" % (key, where))
    return v


def one_of(value, allowed, what, where):
    need(isinstance(value, str) and value in allowed, "%s: unknown %s %r" % (where, what, value))
    return value


def unique(xs, what):
    seen = set()
    for x in xs:
        need(x not in seen, "duplicate %s %r" % (what, x))
        seen.add(x)


def no_duplicate_keys(pairs):
    unique([k for k, _ in pairs], "JSON key")
    return dict(pairs)


def no_constants(const):
    raise Bad("non-standard JSON constant %r" % const)


TOP_KEYS = {"format", "edition", "model", "claims", "supports", "options"}
EDITION_KEYS = {"seq", "manifestSha256"}
CLAIM_KEYS = {"id", "tier", "premises", "disputes", "defeaters", "refuters", "kernelStatus"}
DEFEATER_KEYS = {"id", "basisResult", "basisClaim"}
REFUTER_KEYS = {"result", "relation", "harder", "gaps", "kernelAnswered"}
OPTION_KEYS = {"id", "argumentsFor", "branches"}
BRANCH_KEYS = {"index", "verdict"}


def validate(d):
    exact_keys(d, TOP_KEYS, "top level")
    need(d.get("format") == "onco-cert-input-v1", "bad format: %r (want onco-cert-input-v1)" % d.get("format"))
    ed = get(d, "edition", dict, "top level")
    exact_keys(ed, EDITION_KEYS, "edition")
    need(get(ed, "seq", int, "edition") >= 0, "edition.seq must not be negative")
    need(re.fullmatch(r"[0-9a-f]{64}", get(ed, "manifestSha256", str, "edition")),
         "edition.manifestSha256 must be 64 lower-case hex characters")
    model = check_id(get(d, "model", str, "top level"), "model", "top level")
    need(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", model), "model id %r is not a safe file name" % model)
    claims = get(d, "claims", list, "top level")
    options = get(d, "options", list, "top level")
    supports = get(d, "supports", dict, "top level")
    for k in supports:
        check_id(k, "supports key", "supports")
        id_strings(supports, k, "supports")
    unique([check_id(get(c, "id", str, "claim"), "id", "claim") for c in claims], "claim id")
    unique([check_id(get(o, "id", str, "option"), "id", "option") for o in options], "option id")
    ids = {c["id"] for c in claims}
    defeater_bases = {}
    for c in claims:
        w = "claim %s" % c["id"]
        exact_keys(c, CLAIM_KEYS, w)
        one_of(get(c, "tier", str, w), TIERS, "tier", w)
        for p in id_strings(c, "premises", w):
            need(p in ids, "%s: premise %r is not in claims (the premise closure is incomplete)" % (w, p))
        id_strings(c, "disputes", w)
        defeaters = get(c, "defeaters", list, w)
        unique([check_id(get(f, "id", str, w + " defeater"), "id", w + " defeater") for f in defeaters],
               "defeater id in " + w)
        for f in defeaters:
            fw = "%s defeater %s" % (w, f["id"])
            exact_keys(f, DEFEATER_KEYS, fw)
            for key in ("basisResult", "basisClaim"):
                need(key in f and (f[key] is None or isinstance(f[key], str)), "%s: %s must be a string or null" % (fw, key))
                if f[key] is not None:
                    check_id(f[key], key, fw)
            need(f["basisResult"] is None or f["basisClaim"] is None, "%s: both basisResult and basisClaim are set" % fw)
            sig = (f["basisResult"], f["basisClaim"])
            prev_sig = defeater_bases.get(f["id"])
            if prev_sig is None:
                defeater_bases[f["id"]] = sig
            else:
                need(prev_sig == sig, "%s: defeater %r has conflicting bases across claims" % (fw, f["id"]))
            need(f["basisClaim"] is None or f["basisClaim"] in supports,
                 "%s: basisClaim %r has no supports entry" % (fw, f["basisClaim"]))
        refuters = get(c, "refuters", list, w)
        unique([check_id(get(r, "result", str, w + " refuter"), "result", w + " refuter") for r in refuters],
               "refuter result in " + w)
        for r in refuters:
            rw = "%s refuter %s" % (w, r["result"])
            exact_keys(r, REFUTER_KEYS, rw)
            one_of(get(r, "relation", str, rw), RELATIONS, "relation", rw)
            get(r, "harder", bool, rw)
            get(r, "kernelAnswered", bool, rw)
            gaps = get(r, "gaps", list, rw)
            for g in gaps:
                one_of(g, GAPS, "gap", rw)
            unique(gaps, "gap in " + rw)
        need("kernelStatus" in c, "%s: missing field 'kernelStatus'" % w)
        if c["kernelStatus"] is not None:
            one_of(c["kernelStatus"], STATUSES, "kernelStatus", w)
    for o in options:
        w = "option %s" % o["id"]
        exact_keys(o, OPTION_KEYS, w)
        for a in id_strings(o, "argumentsFor", w):
            need(a in ids, "%s: argumentsFor %r is not in claims" % (w, a))
        branches = get(o, "branches", list, w)
        need(branches, "%s: no branches" % w)
        indices = []
        for b in branches:
            exact_keys(b, BRANCH_KEYS, w + " branch")
            indices.append(get(b, "index", int, w + " branch"))
            one_of(get(b, "verdict", str, w + " branch"), VERDICTS, "verdict", w)
        need(indices == list(range(len(branches))),
             "%s: branch indices must be 0..%d, got %r" % (w, len(branches) - 1, indices))


def lstr(s):
    # Lean accepts \\ \" \n \t \r \xNN \uNNNN; other characters are written literally (UTF-8).
    out = []
    for ch in s:
        if ch in '\\"':
            out.append("\\" + ch)
        elif ch in "\n\t\r":
            out.append({"\n": "\\n", "\t": "\\t", "\r": "\\r"}[ch])
        elif ord(ch) < 32 or ord(ch) == 127:
            out.append("\\x%02x" % ord(ch))
        else:
            out.append(ch)
    return '"' + "".join(out) + '"'


def llist(xs):
    return "[" + ", ".join(str(x) for x in xs) + "]"


def block(items):
    return "[]" if not items else "[\n      " + ",\n      ".join(items) + "]"


def emit(d, sha, ext=None):
    claims = sorted(d["claims"], key=lambda c: c["id"])
    options = sorted(d["options"], key=lambda o: o["id"])
    supports = d["supports"]
    names = set(supports)
    for rs in supports.values():
        names.update(rs)
    for c in claims:
        names.add(c["id"])
        names.update(c["premises"])
        names.update(c["disputes"])
        names.update(r["result"] for r in c["refuters"])
        for f in c["defeaters"]:
            names.update(x for x in (f["id"], f["basisResult"], f["basisClaim"]) if x is not None)
    for o in options:
        names.add(o["id"])
        names.update(o["argumentsFor"])
    table = sorted(names)
    idx = {n: i for i, n in enumerate(table)}

    def ids(xs):
        return llist(sorted(idx[x] for x in set(xs)))

    def opt(x):
        return "none" if x is None else "some %d" % idx[x]

    def defeater(f):
        return "{ id := %d, basisResult := %s, basisClaim := %s }" % (idx[f["id"]], opt(f["basisResult"]), opt(f["basisClaim"]))

    def refuter(r):
        gaps = llist("." + GAPS[g] for g in sorted(set(r["gaps"])))
        return "{ result := %d, relation := .%s, harder := %s, gaps := %s, kernelAnswered := %s }" % (
            idx[r["result"]], r["relation"], str(r["harder"]).lower(), gaps, str(r["kernelAnswered"]).lower())

    def claim(c):
        fs = sorted((defeater(f) for f in c["defeaters"]))
        rs = [refuter(r) for r in sorted(c["refuters"], key=lambda r: (r["result"], json.dumps(r, sort_keys=True)))]
        status = "none" if c["kernelStatus"] is None else "some .%s" % c["kernelStatus"]
        return ("{ id := %d, tier := %s, premises := %s, disputes := %s, defeaters := %s, refuters := %s, "
                "kernelStatus := %s }") % (idx[c["id"]], TIERS[c["tier"]], ids(c["premises"]), ids(c["disputes"]),
                                           llist(fs), llist(rs), status)

    def option(o):
        bs = llist("{ index := %d, verdict := .%s }" % (b["index"], VERDICT_LEAN[b["verdict"]])
                   for b in sorted(o["branches"], key=lambda b: b["index"]))
        return "{ id := %d, argumentsFor := %s, branches := %s }" % (idx[o["id"]], ids(o["argumentsFor"]), bs)

    L = [
        "import OncoCert.Derivation",
        "/-! GENERATED by compile_cert.py -- do not edit. The hashes are embedded, not verified in Lean. -/",
        "set_option maxRecDepth 100000",
        "namespace OncoCert.Data",
        "open OncoCert",
        "def inputSha256 : String := %s" % lstr(sha),
        "def manifestSha256 : String := %s" % lstr(d["edition"]["manifestSha256"]),
        "def editionSeq : Nat := %d" % d["edition"]["seq"],
        "def modelId : String := %s" % lstr(d["model"]),
        "def idTable : Array String := #%s" % llist(lstr(n) for n in table),
        "def model : Model :=",
        "  { claims := %s" % block([claim(c) for c in claims]),
        "    supports := %s" % block(["(%d, %s)" % (idx[k], ids(supports[k])) for k in sorted(supports)]),
        "    options := %s }" % block([option(o) for o in options]),
        "end OncoCert.Data",
    ]
    if ext is not None:
        def ledger(c):
            g = ext["grades"][c["id"]]
            sp = g["safetyProfile"]
            sp_lean = "none" if sp is None else "some { trust := .%s, lostCount := %d }" % (sp["trust"], sp["lostCount"])
            return "{ start := %s, steps := %s, withoutSearch := %s, effect := %s, kind := .%s, safetyProfile := %s }" % (
                TIERS[g["start"]], llist(map(str, g["steps"])), TIERS[g["withoutSearch"]],
                str(g["effect"]).lower(), g["kind"], sp_lean)

        def context(b):
            edges = llist("(%d, %d)" % (idx[x], idx[y]) for x, y in b["dominance"])
            pairs = llist("(%d, %d, %s)" % (idx[x], idx[y], ids(cs)) for x, y, cs in b["comparisons"])
            sg = str(bool(b.get("survivalGuardTriggered", False))).lower()
            b_for = "some %s" % ids(b["argumentsFor"]) if "argumentsFor" in b else "none"
            b_against = "some %s" % ids(b["against"]) if "against" in b else "none"
            return ("{ applies := %s, openCount := %d, survivalGuardTriggered := %s, "
                    "argumentsFor := %s, against := %s, dominance := %s, comparisons := %s }") % (
                str(b["eligibility"] == "applies").lower(), b["open"], sg, b_for, b_against, edges, pairs)

        def case(o):
            k = ext["cases"][o["id"]]
            return "{ against := %s, contexts := %s }" % (ids(k["against"]), llist(map(context, k["branches"])))

        cuts = ext["cuts"] or []
        order = {name: i for i, (name, _) in enumerate(cuts)}
        edges = llist("(%d, %d)" % (order[pred], order[name]) for name, pred in cuts if pred is not None)
        L[-1:-1] = ["def derivation : Derivation :=",
                    "  { grades := %s" % block(list(map(ledger, claims))),
                    "    cases := %s" % block(list(map(case, options))),
                    "    cuts := %s }" % edges]
    counts = (len(claims), len(options), sum(len(c["refuters"]) for c in claims),
              sum(len(c["defeaters"]) for c in claims), len(table))
    return "\n".join(L) + "\n", counts


def checked(tactic, extended):
    L = ["import OncoCert.Data",
         "/-! GENERATED by compile_cert.py -- do not edit. One theorem per rule so a failure names it. -/",
         "set_option maxRecDepth 100000",
         "namespace OncoCert.Data",
         "open OncoCert"]
    for name, fn in (("r4_agrees", "checkAgrees"), ("r5_veto", "checkVerdict"), ("r6_weakest_premise", "checkWeakest")):
        L.append("theorem %s : %s model = true := by %s" % (name, fn, tactic))
    L.append("theorem model_check : check model = true := by")
    L.append("  simp only [check, r4_agrees, r5_veto, r6_weakest_premise, Bool.and_self]")
    if extended:
        L.extend(["set_option maxHeartbeats 4000000",
                  "theorem r7_ledger : checkLedgers model derivation = true := by decide +kernel",
                  "theorem r8_search : checkSearch model derivation = true := by decide +kernel",
                  "theorem r9_support : checkSupport model derivation = true := by decide +kernel",
                  "theorem r10_dominance : checkDominance model derivation = true := by decide +kernel",
                  "theorem r11_cuts : checkCuts derivation = true := by decide +kernel",
                  "theorem derived : Derived model derivation :=",
                  "  ⟨r7_ledger, r8_search, r9_support, r10_dominance, cuts_acyclic r11_cuts⟩",
                  "#print axioms OncoCert.Data.derived"])
    L.append("end OncoCert.Data")
    return "\n".join(L) + "\n"


def main(argv):
    args = argv[1:]
    tactic = "decide +kernel"
    if "--tactic" in args:
        i = args.index("--tactic")
        tactic = args[i + 1]
        del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    src = args[0]
    outdir = args[1] if len(args) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "OncoCert")
    try:
        with open(src, "rb") as f:
            raw = f.read()
        d = json.loads(raw.decode("utf-8"), object_pairs_hook=no_duplicate_keys, parse_constant=no_constants)
        d, ext = unpack(d)
        validate(d)
        if ext is not None:
            validate_extension(d, ext)
    except (Bad, OSError, ValueError) as e:
        sys.exit("malformed input %s: %s" % (src, e))
    sha = hashlib.sha256(raw).hexdigest()
    data, counts = emit(d, sha, ext)
    for name, text in (("Data.lean", data), ("Checked.lean", checked(tactic, ext is not None))):
        with open(os.path.join(outdir, name), "w", encoding="utf-8") as f:
            f.write(text)
    print("compiled %s: %d claims, %d options, %d refuters, %d defeaters, %d ids; input sha256 %s" % ((d["model"],) + counts + (sha,)))


if __name__ == "__main__":
    main(sys.argv)
