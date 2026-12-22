"""Refuse an edition summary unless every export has exactly one matching receipt."""
import hashlib
import json
import sys
from pathlib import Path


def reconcile(out, lock):
    expected = set()
    edition = {"seq": lock["seq"], "manifestSha256": lock["manifestSha256"]}
    for source in (out / "inputs").glob("*.json"):
        raw = source.read_bytes()
        data = json.loads(raw)
        model = data["model"]
        if source.name != f"cert-{model}.json" or data["edition"] != edition:
            raise ValueError(f"wrong model or edition in {source}")
        digest = hashlib.sha256(raw).hexdigest()
        path = out / "receipts" / f"{model}-{digest}.json"
        expected.add(path)
        receipt = json.loads(path.read_bytes())
        fields = {"model": model, "inputSha256": digest, "editionSeq": edition["seq"],
                  "manifestSha256": edition["manifestSha256"], "format": "onco-cert-receipt-v1"}
        if any(receipt[k] != v for k, v in fields.items()):
            raise ValueError(f"receipt mismatch in {path}")
    if not expected or len(expected) != lock["kinds"]["decision-model"]:
        raise ValueError("model count mismatch or empty edition")
    if expected != set((out / "receipts").glob("*.json")):
        raise ValueError("unexpected receipts")
    return {**edition, "certifiedModels": len(expected)}


if __name__ == "__main__":
    out = Path(sys.argv[1])
    result = reconcile(out, json.loads(Path("convex-edition.lock.json").read_bytes()))
    print(result)
    (out / "summary.json").write_text(json.dumps(result, indent=2) + "\n")
