"""Preserve source bytes for extracted and explicitly reviewed papers. Run from the repository root."""
import argparse
import hashlib
import http.client
import io
import json
import re
import threading
import xml.etree.ElementTree as ET
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote

HOME = Path.home() / ".cache/onco-jats"
LOCAL = Path(".cache/paper-archive")
PUBLIC = Path("research/paper-archive")
HOST = "pmc-oa-opendata.s3.amazonaws.com"
LIMIT = 96 * 1024 * 1024
MAIN = {"article.xml", "article.pdf", "pmc.json", "jats-1.json"}
connections = threading.local()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(path, data):
    if path.exists() and path.read_bytes() == data:
        return
    path.parent.mkdir(exist_ok=True, parents=True)
    tmp = path.with_suffix(path.suffix + ".partial")
    tmp.write_bytes(data)
    tmp.replace(path)


def fetch(key):
    for attempt in range(3):
        try:
            if not getattr(connections, "http", None):
                connections.http = http.client.HTTPSConnection(HOST, timeout=25)
            conn = connections.http
            conn.request("GET", "/" + quote(key), headers={"User-Agent": "OnCo-paper-archive/1.0"})
            res = conn.getresponse()
            if res.status != 200:
                conn.close()
                if res.status in (403, 404):
                    raise ValueError("HTTP " + str(res.status))
                raise OSError("HTTP " + str(res.status))
            body = res.read(LIMIT + 1)
            if len(body) > LIMIT:
                conn.close()
                raise ValueError("size limit")
            return body
        except (OSError, http.client.HTTPException):
            connections.http = None
            if attempt == 2:
                raise


def matches(data, url, key):
    # PMC supplies MD5 for transport verification. The archive records SHA-256.
    expected = "s3://pmc-oa-opendata/" + key + "?md5=" + hashlib.md5(data).hexdigest()
    return url == expected


def get_version(folder, version, pmid, xml):
    prefix = version + "/" + version
    meta = folder / "pmc.json"
    raw = meta.read_bytes() if meta.exists() else fetch(prefix + ".json")
    info = json.loads(raw)
    if (str(info["pmid"]) != pmid or f"{info['pmcid']}.{info['version']}" != version
            or not matches(xml, info["xml_url"], prefix + ".xml")):
        raise ValueError("source version mismatch")
    save(meta, raw)
    if not info.get("pdf_url"):
        return "PDF not listed"
    pdf = folder / "article.pdf"
    data = pdf.read_bytes() if pdf.exists() else fetch(prefix + ".pdf")
    if not data.startswith(b"%PDF-") or not matches(data, info["pdf_url"], prefix + ".pdf"):
        raise ValueError("PDF mismatch")
    save(pdf, data)
    return "saved"


def papers():
    assigned = set()
    for file in Path("src/data").glob("*paper-results*.json"):
        assigned.update(p for p, rows in json.loads(file.read_bytes()).items() if rows and p.isdigit())
    ledger = Path("docs/ingestion/ledger.jsonl")
    if ledger.exists():
        for line in ledger.read_text().splitlines():
            if line.strip():
                event = json.loads(line)
                if event["event"] == "merge":
                    assigned.update(event.get("noCancerResults", []))
    assigned.difference_update(x["pmid"] for x in json.loads(Path("docs/ingestion/cohort-holdout.json").read_bytes()))
    for file in sorted(HOME.glob("PMC*.xml")):
        xml = file.read_bytes()
        article = ET.fromstring(xml)
        header = article.find("./front/article-meta")
        if header is None:
            continue
        pmid = header.findtext('article-id[@pub-id-type="pmid"]')
        if pmid not in assigned or not any(t.strip() for body in article.iterfind("./body") for t in body.itertext()):
            continue
        pmc = header.findtext('article-id[@pub-id-type="pmcid"]') or header.findtext('article-id[@pub-id-type="pmc"]')
        if not pmc or not re.fullmatch(r"PMC[1-9]\d*", file.stem) or pmc.removeprefix("PMC") != file.stem[3:]:
            raise ValueError("unconfirmed article identity " + file.stem)
        version = header.findtext('article-id[@pub-id-type="pmcid-ver"]')
        if version and not re.fullmatch(file.stem + r"\.[1-9]\d*", version):
            raise ValueError("unexpected PMC version")
        yield pmid, file.stem, version, xml


def capture(item):
    pmid, pmcid, version, xml = item
    folder = LOCAL / (version or pmcid) / sha(xml)
    save(folder / "article.xml", xml)
    parsed = HOME / "inventory" / ("jats-1-" + sha(xml) + ".json")
    if parsed.exists():
        content = parsed.read_bytes()
        doc = json.loads(content)
        if doc["sha256"] != sha(xml) or doc["parser"] != "jats-1":
            raise ValueError("inventory mismatch")
        save(folder / "jats-1.json", content)
    for source in (HOME / "supp" / (version or pmcid) / "files").glob("*"):
        if source.is_file() and not source.is_symlink():
            save(folder / "supp" / source.name, source.read_bytes())
    try:
        status = get_version(folder, version, pmid, xml) if version else "no version"
    except (OSError, ValueError, KeyError, http.client.HTTPException) as error:
        status = str(error)[:80]
    return pmid, status


# Only public, version-matched articles carrying an explicit redistribution grant.
# Supplements can have separate rights, so preserve their hashes separately.
def portable(info, xml):
    if not info.get("is_pmc_openaccess") or info.get("is_retracted"):
        return False
    grant = {"CC BY": r"licenses/by/[234]\.0", "CC0": r"publicdomain/zero/1\.0"}.get(info.get("license_code"))
    if not grant:
        return False
    root = ET.fromstring(xml)
    if root.get("article-type") == "case-report":
        return False
    terms = root.find("./front/article-meta/permissions/license")
    if terms is None:
        return False
    text = ET.tostring(terms, encoding="unicode")
    return bool(re.search(r"https?://creativecommons\.org/" + grant + r'/?(?=["<\s])', text)
                and "licenses/by-" not in text)


def record(item):
    pmid, pmcid, version, xml = item
    key = version or pmcid
    folder = LOCAL / key / sha(xml)
    meta = folder / "pmc.json"
    info = json.loads(meta.read_bytes()) if meta.exists() else {}
    if info:
        get_version(folder, version, pmid, xml)
    share = portable(info, xml)
    files = {}
    for src in sorted(folder.rglob("*")):
        if not src.is_file() or src.is_symlink():
            continue
        name = str(src.relative_to(folder))
        if name not in MAIN and name != "repository.pdf" and not name.startswith("supp/"):
            continue
        data = src.read_bytes()
        if version and name.startswith("supp/") and not any(matches(data, u, key + "/" + src.name)
                                                            for u in info.get("media_urls", [])):
            raise ValueError(f"unconfirmed attachment {key}/{name}")
        tracked = share and name in MAIN and (name != "article.pdf" or info.get("pdf_url"))
        if tracked:
            save(PUBLIC / "files" / key / name, data)
        files[name] = {"sha256": sha(data), "bytes": len(data), "tracked": bool(tracked)}
        if name == "repository.pdf":
            record_pdf = json.loads((folder / "repository.json").read_bytes())
            if (not data.startswith(b"%PDF-") or record_pdf["doi"] != info["doi"].lower()
                    or not re.fullmatch(r"https://[a-zA-Z0-9.-]+/[^?#\s]+", record_pdf["url"])):
                raise ValueError("unconfirmed repository PDF")
            files[name]["source"] = record_pdf["url"]
    if files["article.xml"]["sha256"] != sha(xml):
        raise ValueError("source changed")
    result = {"pmid": pmid, "pmcid": pmcid, "source": f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/",
              "license": info.get("license_code"), "files": files}
    if version:
        result["metadata"] = f"https://{HOST}/{key}/{key}.json"
    if "jats-1.json" in files:
        doc = json.loads((folder / "jats-1.json").read_bytes())
        result["index"] = {kind: sum(r["kind"] == kind for r in doc["regions"])
                           for kind in ["row", "section", "figure", "supplement"]}
        result["review"] = [r["id"] for r in doc["regions"]
                            if re.search(r"\b(interaction[s]?|subgroup[s]?|stratified|sensitivity analys[ie]s)\b",
                                         r["text"], re.I)]
    return key, result


def verify_captions(review, xml):
    article = ET.fromstring(xml)
    checked = 0
    for group in review.values():
        if not isinstance(group, dict):
            continue
        for item in group.get("items", []):
            if "captionSpan" not in item:
                continue
            span = item["captionSpan"]
            figures = [fig for fig in article.iter("fig") if fig.get("id") == group["region"]]
            caption = figures[0].find("caption") if len(figures) == 1 else None
            if caption is None:
                raise ValueError("missing or ambiguous reviewed caption")
            text = " ".join("".join(caption.itertext()).split())
            a, b = span["start"], span["end"]
            if not 0 <= a < b <= len(text) or sha(text[a:b].encode()) != span["sha256"]:
                raise ValueError("reviewed caption does not match the archived source")
            checked += 1
    if checked != review["captionSpanCount"]:
        raise ValueError("incomplete caption review")


def verify_workbook(review, data):
    # Bounded, aggregate-only OOXML reader: reject external links, formulas and oversized parts.
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
          "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if any("external" in n.lower() for n in z.namelist()):
            raise ValueError("workbook contains external links")
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = {el.attrib["Id"]: el.attrib["Target"]
                for el in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        targets = {}
        for sh in wb.findall("m:sheets/m:sheet", ns):
            rid = sh.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            targets[sh.attrib["name"]] = "xl/" + rels[rid].lstrip("/")
        ss = []
        if "xl/sharedStrings.xml" in z.namelist():
            if z.getinfo("xl/sharedStrings.xml").file_size > 4 * 1024 * 1024:
                raise ValueError("sharedStrings exceeds 4 MiB bound")
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
                ss.append("".join(si.itertext()))
        sheets = {}
        checked = 0
        for item in review.get("workbookCells", []):
            name, ref, digest = item["sheet"], item["cell"], item["sha256"]
            if name not in sheets:
                target = targets.get(name)
                if not target or z.getinfo(target).file_size > 1024 * 1024:
                    raise ValueError(f"missing or oversized workbook sheet {name}")
                root = ET.fromstring(z.read(target))
                if root.findall(".//m:f", ns):
                    raise ValueError(f"formula cell rejected in {name}")
                cells = {}
                for c in root.findall(".//m:sheetData/m:row/m:c", ns):
                    t = c.attrib.get("t", "")
                    v = c.find("m:v", ns)
                    if t == "s" and v is not None:
                        val = ss[int(v.text)]
                    elif t == "inlineStr":
                        val = "".join(c.itertext())
                    elif v is not None:
                        val = v.text
                    else:
                        continue
                    cells[c.attrib["r"]] = val.strip()
                sheets[name] = cells
            actual = sheets[name].get(ref)
            if actual is None or sha(actual.encode()) != digest:
                raise ValueError(f"workbook cell {name}!{ref} does not match the archived source")
            checked += 1
        if checked != review["workbookCellCount"]:
            raise ValueError("incomplete workbook review")


def verify(entries, restore=False, complete=False, recover=False):
    checked = skipped = 0
    reviews = {}
    pmids = {entry["pmid"] for entry in entries.values()}
    for path in (PUBLIC / "review").glob("*.json"):
        if path.stem not in pmids:
            continue
        review = json.loads(path.read_bytes())
        key = review["version"]
        if review["pmid"] != path.stem or key not in entries or entries[key]["pmid"] != path.stem:
            raise ValueError(f"wrong archive version for {path}")
        for field, artifact in [("xmlSha256", "article.xml"), ("pdfSha256", "article.pdf")]:
            if field in review and review[field] != entries[key]["files"][artifact]["sha256"]:
                raise ValueError(f"wrong source hash for {path}")
        if "workbookFile" in review:
            wb_file = review["workbookFile"]
            if review.get("workbookSha256") != entries[key]["files"].get(wb_file, {}).get("sha256"):
                raise ValueError(f"wrong workbook hash for {path}")
        reviews[key] = review
    for key, entry in entries.items():
        pmcid = entry["pmcid"]
        digest = entry["files"]["article.xml"]["sha256"]
        if not (re.fullmatch(r"PMC[1-9]\d*", pmcid) and re.fullmatch(pmcid + r"(?:\.[1-9]\d*)?", key)
                and re.fullmatch("[a-f0-9]{64}", digest)):
            raise ValueError("invalid archive key")
        for name, details in entry["files"].items():
            if name not in MAIN and name != "repository.pdf" and not re.fullmatch(r"supp/[^/\\]+", name):
                raise ValueError("invalid artifact name")
            source = (PUBLIC / "files" / key if details["tracked"] else LOCAL / key / digest) / name
            # Only replay the exact PMC version. Repository copies require manual review.
            if recover and not details["tracked"] and not source.exists() and "." in key:
                remote = {"article.xml": key + ".xml", "article.pdf": key + ".pdf", "pmc.json": key + ".json"}.get(name)
                if name.startswith("supp/") and re.fullmatch(r"[a-zA-Z0-9_.-]+", Path(name).name):
                    remote = Path(name).name
                if remote:
                    raw = fetch(key + "/" + remote)
                    if sha(raw) != details["sha256"]:
                        raise ValueError(f"changed upstream bytes for {key}/{name}")
                    save(source, raw)
            if not details["tracked"] and not complete and not source.exists():
                skipped += 1
                continue
            data = source.read_bytes()
            if len(data) != details["bytes"] or sha(data) != details["sha256"]:
                raise ValueError(f"corrupt {key}/{name}")
            if name == "article.xml" and "captionSpanCount" in reviews.get(key, {}):
                verify_captions(reviews[key], data)
            if name == reviews.get(key, {}).get("workbookFile") and "workbookCellCount" in reviews.get(key, {}):
                verify_workbook(reviews[key], data)
            checked += 1
            if restore:
                if name == "article.xml":
                    target = HOME / (pmcid + ".xml")
                elif name == "jats-1.json":
                    target = HOME / "inventory" / ("jats-1-" + digest + ".json")
                elif name.startswith("supp/"):
                    target = HOME / "supp" / key / "files" / Path(name).name
                else:
                    continue
                if target.exists() and sha(target.read_bytes()) != details["sha256"]:
                    if name == "article.xml":
                        print(f"Keeping existing {pmcid} XML. Skipped {key}/{name}")
                        continue
                    raise ValueError(f"refusing to replace a different cached version of {key}/{name}")
                save(target, data)
    print(f"{len(entries)} reports, {checked} files verified, {skipped} local files unavailable")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["save", "verify", "restore", "recover"])
    parser.add_argument("--pmid", help="select a single paper")
    parser.add_argument("--complete", action="store_true", help="require every local file as well")
    args = parser.parse_args()
    manifest = PUBLIC / "manifest.json"
    entries = json.loads(manifest.read_bytes()) if manifest.exists() else {}
    if args.command == "save":
        items = [item for item in papers() if not args.pmid or item[0] == args.pmid]
        if not items:
            raise ValueError("No cached full text for the selected results")
        with ThreadPoolExecutor(max_workers=3) as pool:
            for item, (pmid, status) in zip(items, pool.map(capture, items)):
                if status not in ("saved", "PDF not listed", "no version"):
                    raise ValueError(f"{pmid} {status}")
                key, entry = record(item)
                if key in entries:
                    for name, pinned in entries[key]["files"].items():
                        if name in entry["files"] and entry["files"][name] != pinned:
                            raise ValueError(f"{key}/{name} changed under the same version")
                        entry["files"].setdefault(name, pinned)
                    for field in ("index", "review"):
                        if field in entries[key]:
                            entry.setdefault(field, entries[key][field])
                entries[key] = entry
        verify(entries, complete=args.complete)
        save(manifest, (json.dumps(entries, indent=2, sort_keys=True) + "\n").encode())
    elif not entries:
        raise ValueError("No archive manifest")
    else:
        selected = {k: v for k, v in entries.items() if not args.pmid or v["pmid"] == args.pmid}
        if not selected:
            raise ValueError("No archive entry for the requested PMID")
        verify(selected, args.command in ("restore", "recover"), args.complete, args.command == "recover")


if __name__ == "__main__":
    main()
