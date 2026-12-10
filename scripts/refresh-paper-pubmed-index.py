#!/usr/bin/env python3
"""Refresh public PubMed-indexed paper metadata, preserving previous unresolved records.

Run from any directory: python3 scripts/refresh-paper-pubmed-index.py [--dry-run]
For an offline audit: add --xml-dir DIRECTORY containing PubmedArticleSet XML files.
Live requests use NCBI E-utilities; set NCBI_EMAIL and optionally NCBI_API_KEY.
Only public PMIDs and DOIs are sent to NCBI. The default roster is the current
index; use --add PAPER_ID to add a reviewed paper. A failed
request, malformed response, or DOI conflict aborts before the index is replaced.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'src/data/paper-pubmed-index.json'
API = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'


def normalize_doi(value):
    return re.sub(r'^https?://(?:dx\.)?doi\.org/', '', value.strip(), flags=re.I).lower() if value else None


def load_identities():
    expr = ('import {graph} from "./src/lib/graph"; '
            'console.log(JSON.stringify(graph().kind("paper").map(p => '
            '({id:p.id,pmid:p.pmid,doi:p.doi}))));')
    result = subprocess.run([str(ROOT / 'node_modules/.bin/tsx'), '-e', expr], cwd=ROOT,
                            check=True, text=True, capture_output=True)
    records = json.loads(result.stdout)
    if not isinstance(records, list) or not records or len({p['id'] for p in records}) != len(records):
        raise ValueError('Invalid or duplicate graph paper identities')
    return records


def request(endpoint, params):
    params.update({'db': 'pubmed', 'tool': 'onco-paper-pubmed-index'})
    if os.environ.get('NCBI_EMAIL'):
        params['email'] = os.environ['NCBI_EMAIL']
    if os.environ.get('NCBI_API_KEY'):
        params['api_key'] = os.environ['NCBI_API_KEY']
    url = API + endpoint + '?' + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'OnCo PubMed index (https://onco.cc)'})
            with urllib.request.urlopen(req, timeout=90) as response:
                data = response.read()
            time.sleep(0.4)
            return data
        except (OSError, TimeoutError) as error:
            if attempt == 3:
                raise RuntimeError(f'NCBI {endpoint} failed: {error}') from error
            time.sleep(2 ** attempt)


def parse_articles(data):
    root = ET.fromstring(data)
    if root.tag != 'PubmedArticleSet':
        raise ValueError(f'Unexpected PubMed XML root: {root.tag}')
    articles = []
    for article in root:
        if article.tag == 'PubmedArticle':
            pmid = article.findtext('./MedlineCitation/PMID')
            id_paths = ['./PubmedData/ArticleIdList/ArticleId']
            type_path = './MedlineCitation/Article/PublicationTypeList/PublicationType'
            bank_path = './MedlineCitation/Article/DataBankList/DataBank'
        elif article.tag == 'PubmedBookArticle':
            pmid = article.findtext('./BookDocument/PMID')
            id_paths = ['./BookDocument/ArticleIdList/ArticleId', './PubmedBookData/ArticleIdList/ArticleId']
            type_path = './BookDocument/PublicationType'
            bank_path = './BookDocument/DataBankList/DataBank'
        else:
            continue
        if not pmid or not re.fullmatch(r'\d+', pmid):
            raise ValueError('PubMed article missing valid PMID')
        ids = {x.get('IdType'): ''.join(x.itertext()).strip()
               for path in id_paths for x in article.findall(path)}
        types = [''.join(x.itertext()).strip() for x in
                 article.findall(type_path)]
        registrations = set()
        for bank in article.findall(bank_path):
            if (bank.findtext('DataBankName') or '').strip().lower() != 'clinicaltrials.gov':
                continue
            for entry in bank.findall('./AccessionNumberList/AccessionNumber'):
                value = ''.join(entry.itertext()).strip().upper()
                if re.fullmatch(r'NCT\d{8}', value):
                    registrations.add(value)
        record = {'pmid': pmid, 'publicationTypes': types, 'registrations': sorted(registrations)}
        if ids.get('doi'):
            record['doi'] = normalize_doi(ids['doi'])
        if ids.get('pmc'):
            record['pmcid'] = ids['pmc']
        articles.append((pmid, normalize_doi(ids.get('doi')), record))
    return articles


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run', action='store_true', help='report results without writing')
    parser.add_argument('--xml-dir', type=Path, help='offline XML fixtures; no network requests')
    parser.add_argument('--add', action='append', default=[], metavar='PAPER_ID',
                        help='include another reviewed graph paper in the index')
    args = parser.parse_args()
    previous = json.loads(DEST.read_text()) if DEST.exists() else {}
    if not isinstance(previous, dict):
        raise ValueError('Existing index is not an object')
    selected_ids = set(previous).union(args.add)
    identities = [paper for paper in load_identities() if paper['id'] in selected_ids]
    unknown = set(args.add).difference(paper['id'] for paper in identities)
    if unknown:
        raise ValueError(f'Unknown paper ids: {sorted(unknown)}')
    articles = []
    if args.xml_dir:
        paths = sorted(args.xml_dir.glob('*.xml'))
        if not paths:
            raise ValueError('No XML fixtures found')
        for path in paths:
            articles.extend(parse_articles(path.read_bytes()))
    else:
        pmids = sorted({str(p['pmid']) for p in identities if p.get('pmid')})
        for start in range(0, len(pmids), 150):
            articles.extend(parse_articles(request('efetch.fcgi', {'id': ','.join(pmids[start:start+150]), 'retmode': 'xml'})))
        dois = sorted({normalize_doi(p['doi']) for p in identities if not p.get('pmid') and p.get('doi')})
        for start in range(0, len(dois), 15):
            group = dois[start:start+15]
            term = ' OR '.join('"' + doi.replace('"', '') + '"[AID]' for doi in group)
            response = json.loads(request('esearch.fcgi', {'term': term, 'retmode': 'json', 'retmax': 100}))
            search = response['esearchresult']
            if int(search['count']) > len(search['idlist']):
                raise ValueError('DOI search returned a truncated result set')
            if search['idlist']:
                articles.extend(parse_articles(request('efetch.fcgi', {'id': ','.join(search['idlist']), 'retmode': 'xml'})))
    by_pmid, by_doi = {}, {}
    for pmid, doi, record in articles:
        if pmid in by_pmid and by_pmid[pmid] != (doi, record):
            raise ValueError(f'Conflicting PubMed results for PMID {pmid}')
        by_pmid[pmid] = (doi, record)
        if doi:
            by_doi.setdefault(doi, {})[pmid] = record
    output = {}
    matched = unresolved = retained = 0
    for paper in identities:
        pmid, doi = str(paper.get('pmid') or ''), normalize_doi(paper.get('doi'))
        found = by_pmid.get(pmid) if pmid else None
        if found:
            returned_doi, record = found
            if doi and returned_doi and doi != returned_doi:
                raise ValueError(f'DOI conflict for {paper["id"]}: graph {doi}, PubMed {returned_doi}')
        elif not pmid and doi and len(by_doi.get(doi, {})) == 1:
            record = next(iter(by_doi[doi].values()))
        else:
            unresolved += 1
            old = previous.get(paper['id'])
            if old:
                old_doi = normalize_doi(old.get('doi'))
                # PMID verifies a PMID-bearing record; DOI-only records require an
                # explicit stored DOI. Never retain a conflicting DOI.
                same_identity = (bool(pmid) and old.get('pmid') == pmid and
                                 not (doi and old_doi and doi != old_doi)) or (
                                 not pmid and bool(doi) and doi == old_doi)
                if same_identity:
                    output[paper['id']] = old
                    retained += 1
            continue
        output[paper['id']] = record
        matched += 1
    serialized = '{\n' + ',\n'.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' +
        json.dumps(output[k], ensure_ascii=False, separators=(',', ':')) for k in sorted(output)) + '\n}\n'
    print(f'papers={len(identities)} matched={matched} unresolved={unresolved} retained={retained} indexed={len(output)} dry_run={args.dry_run}')
    if not args.dry_run:
        tmp_name = None
        try:
            with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=DEST.parent, delete=False) as handle:
                tmp_name = handle.name
                handle.write(serialized)
                handle.flush()
                os.fsync(handle.fileno())
            os.chmod(tmp_name, 0o644)
            os.replace(tmp_name, DEST)
        finally:
            if tmp_name and os.path.exists(tmp_name):
                os.unlink(tmp_name)


if __name__ == '__main__':
    try:
        main()
    except (Exception, KeyboardInterrupt) as error:
        print(f'PubMed refresh aborted; index unchanged: {error}', file=sys.stderr)
        sys.exit(1)
