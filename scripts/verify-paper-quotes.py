#!/usr/bin/env python3
"""Check that the quotes behind publication results appear in the article they cite.

src/lib/paper-result.test.ts proves every number in a result appears in the result's own quote. It cannot prove the
quote is in the article. This script can, for papers with a copy in PubMed Central: it downloads the article XML,
strips the markup and looks for each `source`, `context` and `sourceConflict` text, ignoring case, spacing and
punctuation. Table rows quoted as "a | b | c" are checked cell by cell.

It reports and does not fail a build: PubMed Central holds some tables only as images, some articles only as
accepted manuscripts whose wording differs from the published version, and no supplements.

  python3 scripts/verify-paper-quotes.py                 # every paper with results
  python3 scripts/verify-paper-quotes.py 32101663 ...    # these PubMed ids
  python3 scripts/verify-paper-quotes.py --cache DIR     # keep downloaded XML between runs
"""
import html, json, os, re, sys, tempfile, time, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AGENT = {"User-Agent": "onco-quote-check"}
INLINE = r"</?(italic|bold|sup|sub|xref|ext-link|named-content|styled-content|underline|sc|monospace|uri|email)\b[^>]*>"


def fetch(url):
    for attempt in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40).read()
        except Exception:
            time.sleep(2 * (attempt + 1))
    return None


def norm(text):
    text = unicodedata.normalize("NFKC", html.unescape(html.unescape(text))).lower()
    return "".join(c for c in text if c.isalnum())


def article_text(xml):
    if "<body" not in xml:
        return None
    return norm(re.sub(r"<[^>]+>", " ", re.sub(INLINE, "", xml)))


def found(quote, article):
    if norm(quote) in article:
        return True
    cells = [norm(c) for c in re.split(r"\||\n|\.\.\.|…", quote)]
    cells = [c for c in cells if len(c) >= 3]
    return bool(cells) and all(c in article for c in cells)


def main():
    args = sys.argv[1:]
    cache = tempfile.mkdtemp(prefix="onco-quotes-")
    if "--cache" in args:
        i = args.index("--cache")
        cache = args[i + 1]
        del args[i:i + 2]
        os.makedirs(cache, exist_ok=True)
    results = json.load(open(os.path.join(ROOT, "src/data/paper-results.json")))
    pmids = args or sorted(results)
    ids = json.loads(fetch("https://pmc.ncbi.nlm.nih.gov/tools/idconv/api/v1/articles/?format=json&ids=" + ",".join(pmids)) or "{}")
    pmcid = {str(r.get("pmid")): r.get("pmcid") for r in ids.get("records", [])}
    total = missing = unreadable = 0
    for pmid in pmids:
        if not pmcid.get(pmid):
            unreadable += 1
            print(f"{pmid}: no PubMed Central copy, not checked")
            continue
        path = os.path.join(cache, f"{pmid}.xml")
        if not os.path.exists(path):
            xml = fetch("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&rettype=xml&id=" + pmcid[pmid][3:])
            if not xml:
                unreadable += 1
                print(f"{pmid}: download failed, not checked")
                continue
            open(path, "wb").write(xml)
            time.sleep(0.4)
        article = article_text(open(path, encoding="utf-8", errors="ignore").read())
        if article is None:
            unreadable += 1
            print(f"{pmid}: PubMed Central holds no article body ({pmcid[pmid]}), not checked")
            continue
        for index, result in enumerate(results[pmid]):
            for part in ("source", "context", "sourceConflict"):
                span = result.get(part)
                if not span:
                    continue
                total += 1
                if not found(span["text"], article):
                    missing += 1
                    where = f" [{span['location']}]" if span.get("location") else ""
                    print(f"{pmid} #{index} {part}{where}: {span['text'][:110]!r}")
    print(f"\n{total} quotes checked, {missing} not found in the article text; {unreadable} of {len(pmids)} papers could not be checked.")


if __name__ == "__main__":
    main()
