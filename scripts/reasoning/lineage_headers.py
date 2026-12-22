"""Rebuild or verify the row-specific lineage supplement against cached JATS.

python3 scripts/reasoning/lineage_headers.py --check
Pass --candidates with the output of lineage-header-candidates.ts to discover
additional rows. Missing XML never supplies a confidence level.
"""
import argparse
import hashlib
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path

OUTPUT = Path("src/lib/reasoning/lineage-headers.json")
CACHE = Path.home() / ".cache/onco-jats"
LEVEL = re.compile(r"\b95\s*%\s*(?:CI|CrI|Crl|confidence interval)", re.I)


def text(node):
    return " ".join("".join(node.itertext()).split())


def normalized(row):
    # Ignore typesetting, preserving every cell boundary, digit, and sign.
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", row)).replace("–", "-").replace("−", "-")


@lru_cache(maxsize=16)
def article(pmid, pmcid):
    path = CACHE / (pmcid + ".xml")
    if not path.exists():
        return None
    xml = path.read_bytes()
    root = ET.fromstring(xml)
    if root.tag == "pmc-articleset" and len(root.findall("article")) == 1:
        root = root.find("article")
    ids = {x.get("pub-id-type"): x.text for x in root.findall("./front/article-meta/article-id")}
    if ids.get("pmid") != pmid or ids.get("pmcid", ids.get("pmc", "")).removeprefix("PMC") != pmcid[3:]:
        return None
    return root, hashlib.sha256(xml).hexdigest()


def applies(header, result):
    # A survival probability and a hazard ratio may share a row. A level
    # attached only to the former cannot establish the latter's interval.
    if not LEVEL.search(header):
        return False
    if re.match(r"^95\s*%", header):
        return True
    if result.get("measure") == "hazard-ratio":
        return bool(re.search(r"\bHR[a-z]?\b|hazard ratio", header, re.I))
    if result.get("measure") == "odds-ratio":
        return bool(re.search(r"\bOR\b|odds ratio", header, re.I))
    if result.get("kind") == "score-difference":
        return bool(re.search(r"difference|estimated effects", header, re.I))
    return True


def evidence(pmid, result):
    source = result["source"]
    location = source.get("location", "")
    table = re.match(r"Table\s*(\d+)\b", location, re.I)
    pmc = re.search(r"/(PMC\d+)\b", source.get("url", ""))
    if not table or not pmc or source.get("section") != "full-text":
        return None
    paper = article(pmid, pmc[1])
    if not paper:
        return None
    root, digest = paper
    matches = []
    for wrap in root.findall("./body//table-wrap") + root.findall("./floats-group//table-wrap"):
        label = wrap.findtext("label", "").strip()
        if not re.fullmatch(r"Table\s*" + table[1] + r"[.:]?", label, re.I):
            continue
        for grid in wrap.findall(".//table"):
            headings = []
            index = 0
            for block in grid:
                if block.tag == "thead":
                    headings = [text(c) for c in block.findall("./tr/*")]
                    continue
                if block.tag != "tbody":
                    continue
                section = []
                for tr in block.findall("./tr"):
                    index += 1
                    cells = [text(c) for c in tr]
                    if not cells:
                        continue
                    # A section label spanning the row governs the following rows
                    # only until the next section. Never inherit an earlier outcome.
                    if cells[0] and not any(cells[1:]):
                        section = cells[:1]
                        continue
                    if tr.findall("th"):
                        headings = cells
                        section = []
                        continue
                    row = " | ".join(cells)
                    if normalized(row) != normalized(source["text"]):
                        continue
                    quotes = list(dict.fromkeys(h for h in section + headings if applies(h, result)))
                    if quotes:
                        matches.append(dict(pmid=pmid, pmcid=pmc[1], table=label, row=index,
                                            location=location, text=source["text"], xmlRow=row,
                                            headers=quotes, xmlSha256=digest))
    return matches[0] if len(matches) == 1 else None


def verify(stored, extracted):
    if not extracted or stored != extracted:
        raise ValueError("lineage header or row does not match the article XML")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--candidates", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    lock = json.loads(Path("convex-edition.lock.json").read_text())
    edition = Path(".convex-edition") / lock["manifestSha256"]
    stored = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    wanted = set(json.loads(args.candidates.read_text()) if args.candidates else stored)
    records = json.loads((edition / "paper-results.json").read_text())
    found = {}
    for pmid, rows in records.items():
        for result in rows:
            key = result.get("id")
            if key in wanted and (match := evidence(pmid, result)):
                if key in found:
                    raise ValueError(f"duplicate result {key}")
                found[key] = match
    if args.check:
        for key, entry in stored.items():
            verify(entry, found.get(key))
    elif not stored.keys() <= found.keys():
        raise ValueError("missing existing evidence, check cache and edition")
    else:
        OUTPUT.write_text(json.dumps(found, ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    print(len(found), "verified rows")


if __name__ == "__main__":
    main()
