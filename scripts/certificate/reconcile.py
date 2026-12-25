"""Refuse an edition summary unless every export has exactly one matching receipt."""
import hashlib
import json
import sys
from pathlib import Path


def reconcile(out, lock):
    expected = set()
    cut_tables = 0
    cut_edges = 0
    edition = {"seq": lock["seq"], "manifestSha256": lock["manifestSha256"]}
    for source in (out / "inputs").glob("*.json"):
        raw = source.read_bytes()
        data = json.loads(raw)
        if data["format"] != "onco-cert-input-v2":
            raise ValueError("an edition summary requires v2 proofs")
        cuts = data["derivation"]["cuts"]
        if cuts is not None:
            cut_tables += 1
            cut_edges += sum(pred is not None for _, pred in cuts)
        model = data["model"]
        if source.name != f"cert-{model}.json" or data["edition"] != edition:
            raise ValueError(f"wrong model or edition in {source}")
        digest = hashlib.sha256(raw).hexdigest()
        path = out / "receipts" / f"{model}-{digest}.json"
        expected.add(path)
        receipt = json.loads(path.read_bytes())
        if not {"OncoCert.Data.derived", "OncoCert.edition_certified"} <= set(receipt["theorems"]):
            raise ValueError("missing proof")
        fields = {"model": model, "inputSha256": digest, "editionSeq": edition["seq"],
                  "manifestSha256": edition["manifestSha256"], "format": "onco-cert-receipt-v1"}
        if any(receipt[k] != v for k, v in fields.items()):
            raise ValueError(f"receipt mismatch in {path}")
    if not expected or len(expected) != lock["kinds"]["decision-model"]:
        raise ValueError("model count mismatch or empty edition")
    if expected != set((out / "receipts").glob("*.json")):
        raise ValueError("unexpected receipts")
    if cut_tables != 1:
        raise ValueError("expected one edition-wide supersession witness")
    return {**edition, "supersessionEdges": cut_edges, "certifiedModels": len(expected)}


def refutations(out, lock):
    """The contrary findings the model proofs take as given are the ones Lean derived from the recorded facts."""
    edition = {"seq": lock["seq"], "manifestSha256": lock["manifestSha256"]}
    raw = (out / "refutation-inputs.json").read_bytes()
    receipt = json.loads((out / "refutation/summary.json").read_bytes())
    if receipt["certified"] is not True or receipt["edition"] != edition or receipt["inputSha256"] != hashlib.sha256(raw).hexdigest():
        raise ValueError("refutation receipt missing, failed or for another input")
    counts = {k: receipt[k] for k in ("claims", "claimsMatched", "findings", "findingsMatched", "altered", "alteredMatched", "staleRefused")}
    if not (counts["claims"] == counts["claimsMatched"] > 0 and counts["findings"] == counts["findingsMatched"]
            and counts["altered"] == counts["alteredMatched"] == counts["staleRefused"] > 0):
        raise ValueError("refutation receipt does not match every case")
    derived = {}
    for c in json.loads(raw)["claims"]:
        e = c["engine"]
        found = [(r["result"], r["relation"], r["tier"] == "indirect", sorted({g[0] for g in r["gaps"]}), r["answer"] is not None)
                 for r in e.get("refuters", [])]
        derived[c["name"]] = (e.get("status"), sorted(found))
    for source in (out / "inputs").glob("*.json"):
        for c in json.loads(source.read_bytes())["claims"]:
            used = sorted((r["result"], r["relation"], r["harder"], sorted(r["gaps"]), r["kernelAnswered"]) for r in c["refuters"])
            if derived.get(c["id"]) != (c["kernelStatus"], used):
                raise ValueError(f"{source.name}: contrary findings on {c['id']} are not the derived ones")
    return counts


if __name__ == "__main__":
    out = Path(sys.argv[1])
    lock = json.loads(Path("convex-edition.lock.json").read_bytes())
    result = {**reconcile(out, lock), "refutations": refutations(out, lock)}
    print(result)
    (out / "summary.json").write_text(json.dumps(result, indent=2) + "\n")
