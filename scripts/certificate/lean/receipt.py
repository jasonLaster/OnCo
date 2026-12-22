#!/usr/bin/env python3
"""receipt.py write INPUT.json BUILDLOG ELAPSED LEANVERSION | receipt.py drop INPUT.json
`drop` removes a receipt for exactly this input, so a re-run that fails leaves no passing receipt."""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def load(src):
    raw = open(src, "rb").read()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


def receipts_dir():
    return os.environ.get("ONCO_RECEIPTS_DIR") or os.path.join(HERE, "receipts")


def path(model, sha):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", model):
        sys.exit("unsafe model id %r" % model)
    if not re.fullmatch(r"[0-9a-f]{64}", sha):
        sys.exit("invalid input sha256 %r" % sha)
    return os.path.join(receipts_dir(), "%s-%s.json" % (model, sha))


def main():
    cmd, src = sys.argv[1], sys.argv[2]
    try:
        d, sha = load(src)
        out = path(d["model"], sha)
    except Exception:
        if cmd == "drop":
            return
        raise
    if cmd == "drop":
        if os.path.exists(out) and json.load(open(out)).get("inputSha256") == sha:
            os.remove(out)
        return
    log, elapsed, version = open(sys.argv[3]).read(), float(sys.argv[4]), sys.argv[5]
    name = "OncoCert.edition_certified"
    proofs = [name]
    if d["format"] == "onco-cert-input-v2":
        proofs.append("OncoCert.Data.derived")
    axioms = []
    for theorem in proofs:
        m = re.search(r"'%s' depends on axioms: \[([^\]]*)\]" % re.escape(theorem), log)
        if m:
            axioms.extend(a.strip() for a in m.group(1).split(",") if a.strip())
        elif "'%s' does not depend on any axioms" % theorem in log:
            continue
        else:
            sys.exit("no `#print axioms` output for %s in the build log" % theorem)
    axioms = sorted(set(axioms))
    extra = sorted(set(axioms) - {"propext", "Classical.choice", "Quot.sound"})
    if extra:
        sys.exit("unexpected axioms: %s" % extra)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        json.dump({"format": "onco-cert-receipt-v1", "model": d["model"], "editionSeq": d["edition"]["seq"],
                   "manifestSha256": d["edition"]["manifestSha256"], "inputSha256": sha, "leanVersion": version,
                   "theorems": proofs + [ "OncoCert.Data.r4_agrees", "OncoCert.Data.r5_veto",
                                "OncoCert.Data.r6_weakest_premise", "OncoCert.check_sound"],
                   "axioms": axioms, "elapsedSeconds": round(elapsed, 2),
                   "hashBinding": "embedded by compile_cert.py; not verified in Lean"}, f, indent=2)
        f.write("\n")
    print("receipt %s" % out)
    print("axioms of %s: %s" % (name, axioms))


if __name__ == "__main__":
    main()
