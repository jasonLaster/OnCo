# Parsers for supplements, figures and publisher PDFs

Research note, 12 December 2026. The recommendation is now wired in: see "Smallest next step", which is done.

The question: which parsers outside the Claude and Codex CLI plans would make ingestion cheaper or more complete
where open-access JATS falls short. The four gaps are supplementary appendices (PDF or DOCX, usually inside Europe
PMC's `supplementaryFiles` ZIP), image-only tables and figures, papers with only a publisher PDF, and the tokens an
agent spends re-reading documents.

## Recommendation, ranked

1. **Verify supplement quotes against the PDF's own text layer, with poppler's `pdftotext -layout`.** No model is
   needed for this. For the three benchmark papers (CheckMate 743, PACE-B, CheckMate 067), the December full-text
   result files hold 15 quotes located in a supplement. All 15 appear, as substrings, in the text layer of the page
   they cite once the verifier's normalisation is applied (whitespace collapsed, dashes unified). Seven of them
   appear only in layout mode, not raw mode. Today `verify-fulltext-spans.ts` can only call them
   `in-supplementary-appendix`, a lead. A `matched-supplement` status would make them verified quotes. poppler is
   already the tool `docs/DATA-SOURCES.md` uses for government PDFs; it read the 100 benchmark pages in 0.26 s.
2. **Use marker (`marker-pdf` 2.2.1) for what has no text layer: image-only pages, raster figures and scanned
   PDFs, as leads only.** It was the most accurate parser here and the fastest of the model-based ones: 278 of 278
   cells on born-digital tables, 274 of 278 on the same tables rasterised with no text layer, and all 69 numbers at
   risk read in order from a raster Kaplan-Meier figure. It ran 100 pages in 15.5 s on CPU (ONNX Runtime, no GPU).
   Its code is Apache-2.0, but its model weights use a modified OpenRAIL-M licence: "free for research, personal use,
   and startups under $5M funding/revenue". The OCR package it ships adds that they "cannot be used competitively
   with our API". The owner should confirm that fits OnCo before it is adopted.
3. **docling (2.158.0, MIT) is the alternative if the weights licence does not fit.** It matched marker on
   born-digital tables (277 of 278; the miss is a merged cell repeated across the columns it spans) and on scans
   (275 of 278). It is about 20 times slower (337 s for the 100 pages), and it replaced both figures that carry
   numbers (a forest plot and a Kaplan-Meier curve) with `<!-- image -->`, so it does not close gap (b).
4. **pymupdf4llm (2.2) is excellent on text-layer tables and weak on scans**: 276 of 278 cells, and it kept all 17
   forest-plot values as "picture text". Its built-in OCR read 36 of 278 and turned "≥10%" into "210%". PyMuPDF is
   AGPL-3.0 or commercial; OnCo is MIT. Using it as a tool does not obviously trigger the AGPL, but that is the
   owner's call.
5. **Mistral OCR is not adopted.** One run with the owner's key (below) matched the text layer on two born-digital
   tables, but on a page of three Kaplan-Meier panels it got 26 of 54 numbers-at-risk cells right, invented every
   time row, and returned panel A's numbers for panel C. That fails the decision rule below: it adds foreign numbers.

Not recommended: camelot (fast and MIT, but it silently dropped the top three lines of a continued table),
pdfplumber's table extraction (it cut borderless tables mid-cell), and unstructured `hi_res`. On a born-digital page
unstructured's table output carries OCR-style errors, so it appears to OCR the table region rather than read the
text layer. It printed `7 (24.6)` where the paper says `77 (24.6)`, and `2 (29.6)` for `92 (29.6)`. A plausible
wrong number is the worst output a parser can produce here.

## Benchmark

### Papers

Every identifier was resolved through the Europe PMC search API on 12 December 2026. The supplements came from
`https://www.ebi.ac.uk/europepmc/webservices/rest/<PMCID>/supplementaryFiles`, unzipped into an empty scratch
directory outside the repository. Each ZIP took 51 to 64 seconds to download, so it is worth caching.

| Trial | PMID | PMCID | DOI | Supplement | Table benchmarked |
|---|---|---|---|---|---|
| CheckMate 743, 5-year (J Clin Oncol 2026), RCT | 41734361 | PMC13001902 | 10.1200/jco-25-01328 | `jco-44-742-s001.pdf`, 28 pp (ZIP also holds the 137-page protocol) | Table S4, safety summary: PDF page 10, printed page 9; 19 rows, 74 cells; one merged row |
| PACE-B (N Engl J Med 2024), phase 3 | 39413377 | PMC7616714 | 10.1056/nejmoa2403365 | `EMS197589-supplement-Supplement.pdf`, 31 pp | S7, subgroup forest plot with printed HR, CI, events and interaction p: page 11; 7 rows, 17 cells |
| CheckMate 067, 10-year (N Engl J Med 2025), RCT | 39282897 | PMC12080919 | 10.1056/nejmoa2407417 | `NIHMS2020982-supplement-supplement.pdf`, 41 pp | Table S12, treatment-related AEs: pages 31 to 33; 34 rows, 204 cells; continued across pages without a repeated header, two wrapped labels |

The PACE-B page is a stress test of a different kind: its numbers are vector text drawn twice (a "fake bold"), so
every glyph appears twice in the text layer. The DOCX test used the UKALL14 nelarabine paper (PMID 42824995,
PMC13628557, DOI 10.1002/hem3.70480), whose supplement is one DOCX file with six tables and four embedded figures.

### Ground truth and how it was checked

The ground truth is each table page's text layer as `pdftotext -layout` (poppler 26.12.0) prints it, split into
cells on runs of two or more spaces. The two wrapped row labels in CheckMate 067 Table S12 were joined by hand. I
read every row of the three dumps against the layout text. For CheckMate 743 I also checked every row against the
page rendered at 200 dpi, because a broken font map can make a text layer differ from what the page shows; they
agree. Three other parsers that read the text layer through their own code (pymupdf4llm, marker and docling)
independently reproduced all 204 cells of Table S12 exactly. poppler is the ground truth here, not a contestant.

To test image-only input, each table page was rasterised at 200 dpi and rewrapped as a PDF with no text layer
(`pdftotext` returns 1 to 3 characters for these). The same ground truth applies.

### Scoring

A ground-truth row is located in a parser's output by its label at the start of a row's first cell. A label inside
a cell shorter than 90 characters also counts, which catches wrapped labels. Rows are markdown pipe rows, HTML
`<tr>`, or lines split on two or more spaces. Three numbers are reported per table:

- **exact**: cells equal to the ground truth, position by position, among the row's non-empty cells after the label.
  This is what importing a structured table needs.
- **in-row**: ground-truth cells found in order, as whole tokens, in the row's text with cell boundaries ignored.
  This is what a lead that is then matched in a text layer needs.
- **foreign**: numbers in the matched row that the ground-truth row does not contain. This catches misread digits,
  values pulled in from a neighbouring row, and duplicated cells.

Machine: Apple silicon, 18 cores, 36 GB, CPU only. Every Python library ran in a throwaway `uv run --no-project
--python 3.12 --with <pkg>` environment with `python -I`; nothing was installed globally.

### Accuracy

Cells are given as exact / in-row / foreign for each table. The total is exact cells for the two AE tables, out of
278.

| Parser (version) | Input | CM743 S4 (74) | CM067 S12 (204) | PACE-B S7 (17) | Exact, AE tables |
|---|---|---|---|---|---|
| marker 2.2.1 | text layer | 74 / 74 / 0 | 204 / 204 / 0 | 4 / 10 / 33 | **278 (100%)** |
| docling 2.158.0 | text layer | 73 / 74 / 4 | 204 / 204 / 0 | 0 / 0 / 0 | 277 (100%) |
| pymupdf4llm 2.2 | text layer | 72 / 73 / 0 | 204 / 204 / 0 | 0 / 17 / 0 | 276 (99%) |
| camelot 2.2.0, stream | text layer | 74 / 74 / 0 | 192 / 192 / 0 | 4 / 17 / 33 | 266 (96%) |
| pdfplumber 0.11.11, `extract_text(layout=True)`, `dedupe_chars()` | text layer | 43 / 74 / 0 | 72 / 204 / 0 | 0 / 17 / 0 | 115 (41%) |
| pdfplumber 0.11.11, `extract_tables` (text strategy), `dedupe_chars()` | text layer | 2 / 49 / 0 | 9 / 144 / 4 | 0 / 17 / 0 | 11 (4%) |
| unstructured 0.27.39, `hi_res` | text layer | 49 / 50 / 3 | 51 / 57 / 7 | 0 / 0 / 0 | 100 (36%) |
| marker 2.2.1 | scan | 70 / 70 / 0 | 204 / 204 / 0 | **16 / 17 / 0** | **274 (99%)** |
| docling 2.158.0 (RapidOCR) | scan | 73 / 74 / 4 | 202 / 202 / 2 | 0 / 0 / 0 | 275 (99%) |
| ocrmypdf 17.15.1 (Tesseract 5.5.5), then camelot | scan | 70 / 71 / 0 | 187 / 185 / 1 | 3 / 17 / 0 | 257 (92%) |
| unstructured 0.27.39, `hi_res` | scan | 43 / 44 / 2 | 69 / 81 / 0 | 0 / 0 / 0 | 112 (40%) |
| pymupdf4llm 2.2, `force_ocr=True` | scan | 30 / 30 / 1 | 6 / 7 / 6 | 0 / 13 / 1 | 36 (13%) |
| ocrmypdf, then pymupdf4llm | scan | 8 / 8 / 0 | 19 / 19 / 0 | 0 / 0 / 0 | 27 (10%) |
| Tesseract 5.5.5 alone, `--psm 6` | scan | 0 / 73 / 0 | 0 / 7 / 21 | 0 / 17 / 1 | 0 (0%) |

Notes:

- **PACE-B's doubled glyphs.** poppler and PyMuPDF collapse overlapping duplicate glyphs. pdfplumber does so only
  with `page.dedupe_chars()`; without it, it reads `00..5588 ((00..0055,, 66..4455))` (54 foreign numbers). marker
  and camelot print each value twice in a cell (`0.58 0.58 (0.05, (0.05, 6.45) 6.45)`). From the rasterised page,
  where nothing is doubled, marker scores 16 of 17. Any text-layer reader in the pipeline must de-duplicate glyphs.
- **The merged row** ("Treatment-related deaths", one value per arm spanning both grade columns) defeated every
  structured parser in some way. docling repeats the value into both columns, which accounts for its 4 foreign
  numbers. pymupdf4llm splits `3 (1)` into `3 | (1)`. marker and camelot keep the two values in the right places.
- **camelot dropped rows silently.** On the third page of Table S12 the first three lines (Dyspnea, Pneumonitis,
  and the first half of a wrapped label) are absent from its output, with no warning.
- **OCR errors that would pass a glance:** `7 (2)` read as `T (2)`, `2 (0.6)` as `2 (06)`, `0` as `0)` (ocrmypdf
  with camelot); `5 (1.6)` and `6 (1.9)` as `5..6)` and `661).9)` (docling); "≥10%" as "210%" (pymupdf4llm and
  unstructured); `77 (24.6)` as `7 (24.6)` (unstructured, on a page that *had* a text layer); the label "All SAEs"
  as "AlI SAEs" and the footnote mark "†" as the digit "1" (marker). Run on its own, Tesseract could not read the
  CheckMate 067 pages, where alternate table rows are shaded; ocrmypdf's preprocessing could.
- **Raster Kaplan-Meier figure** (CheckMate 067 supplement, Figure S2 panel D, page 9; one 929 × 556 image and no
  text layer). Checked by eye against the image: marker read all 69 numbers at risk (three arms × 23 time points) in
  order, with column alignment scrambled ("43 41 40" in one cell). It read the hazard-ratio inset correctly and lost
  one landmark label ("63%"). docling emitted only `<!-- image -->`; Tesseract's at-risk rows were garbled.
- **DOCX** (UKALL14). python-docx 1.2.0 read all six tables in 0.74 s, and its text is the document's own, so it is
  verifiable in the way a JATS table is. But it repeats a horizontally merged cell under every column it spans, so
  one hazard ratio, `0.91 (0.56 – 1.48) p=0.69`, appears under both arms, which reads as a per-arm figure.
  mammoth 1.13.1 inlined the four figures as base64: 946,070 characters of HTML for a 19,039-character text, unless
  an image converter is given that drops them. Neither tool can read the figures, which are where Figure S2's
  interaction p values sit.

### Time and size

Wall time on the machine above. "Cold" includes the first model load or download. Table-page times are with models
already loaded.

| Parser | Cold start | CM743 S4, 1 page | CM067 S12, 3 pages | Same pages, scanned | Full supplements, 100 pages |
|---|---|---|---|---|---|
| pdftotext (poppler) | none | under 0.1 s | under 0.1 s | n/a | 0.26 s |
| camelot | none | 0.03 s | 0.07 s | 0.02 to 0.05 s after ocrmypdf (1 to 6 s) | 1.4 s |
| pdfplumber | none | 0.1 s | 0.2 s | n/a | not run |
| pymupdf4llm | about 2 s (layout model) | 0.2 to 2.4 s | 0.6 s | 0.8 to 2.3 s | 19.9 s (one process per file) |
| marker | 1.5 s; 9 s on first download | 0.13 s | 0.40 s | 0.30 s / 0.74 s | **15.5 s** |
| docling | 2 to 32 s; first conversion 66 s | 6.9 s | 12.5 s | 6.9 s / 15.9 s | 337 s |
| unstructured `hi_res` | 32 s; first file 54 s | not timed warm | 6.1 s | 2.4 s / 5.8 s | not run |

Output in tokens, estimated as characters divided by 4. The figure in brackets has runs of spaces and dashes
squeezed out, which is what an agent should be given.

| Parser | One table: CM743 S4 | One table: CM067 S12 | Whole supplement: CM743 / PACE-B / CM067 |
|---|---|---|---|
| pymupdf4llm | 469 (466) | 757 (747) | 8.1K / 11.7K / 13.0K |
| marker | 930 (467) | 1,353 (854) | 19.1K (9.2K) / 22.5K (12.3K) / 35.2K (16.5K) |
| docling | 1,419 (485) | 1,802 (852) | 11.0K (6.2K) / 21.9K (10.7K) / 24.1K (11.6K) |
| pdftotext -layout | 780 (406) | 1,215 (702) | 7.6K (5.4K) / 19.3K (10.7K) / 15.8K (9.8K) |
| camelot | 337 | 809 | 5.4K / 11.1K / 9.4K |

So the token saving is in selection, not in the parser: one squeezed table costs 330 to 850 tokens and a whole
supplement 5K to 16K, roughly 10 to 20 times as much, before the agent's loop re-sends it on every later step. A pool
worker spends about 13.5M input tokens on four papers, and `docs/ingestion/POOL-BRIEF.md` rule 1 names the cause:
everything read is re-sent on every later step.
The supplement mode below should print one page or one table, never a file. It should also squeeze padding: marker
and docling pad markdown columns to width, which doubles their raw size.

## Prices of hosted parsers

Prices change; each was read on 12 December 2026 at the URL given.

| Service | Price | Source |
|---|---|---|
| Mistral OCR 4.1 (`mistral-ocr-latest` → `mistral-ocr-4-1`) | $4 per 1,000 pages | https://docs.mistral.ai/inference/pricing (rendered table; checked against the raw page) |
| Mistral OCR 3 (`mistral-ocr-2512`) | $2 per 1,000 pages | same page and check |
| Mistral batch | "Batch processing, for high-volume work, reduces the price by 50%". General pricing FAQ; the page does not say it applies to OCR | https://mistral.ai/pricing |
| Mistral annotations (structured extraction) | Not in the rendered table. The page's embedded data carries two conflicting figures ($3 and $5 per 1,000 pages). Unconfirmed | https://docs.mistral.ai/inference/pricing |
| AWS Textract, AnalyzeDocument Tables | "$0.015 per page for the first 1M pages" (US West, Oregon) = $15 per 1,000 | https://aws.amazon.com/textract/pricing/ (quoted by a fetch agent; not re-checked) |
| AWS Textract, DetectDocumentText | "$0.0015" per page for the first million (US West, Oregon) | same |
| LlamaParse | 1 to 25 credits per page by tier; $1.50 per 1,000 credits pay-as-you-go, i.e. $1.50 to $37.50 per 1,000 pages | https://www.llamaindex.ai/pricing (quoted by a fetch agent; not re-checked) |
| Azure Document Intelligence, Read and Layout | Not stated: the price cells on the page did not render | https://azure.microsoft.com/en-us/pricing/details/ai-document-intelligence/ |

What Mistral's documentation says, checked against the raw pages
(https://docs.mistral.ai/capabilities/document_ai/basic_ocr/ and https://docs.mistral.ai/resources/known-limitations):

- "Each document that you send to Mistral OCR must be 50 MB or less. A PDF can have up to 1,000 pages, even when
  pages selects fewer". One document per request.
- It accepts PDF, DOCX, PPTX, XLSX and images, among others. For billing, a PDF counts "One page for each
  processed page", but DOCX counts "One page for each document, whatever its length"; "Billing and rate limits
  use the same number". A DOCX supplement therefore costs one page.
  It returns each page's text as markdown in JSON. With
  `table_format` set to `markdown` or `html` it "Returns tables separately in `pages[].tables`"; when it is not
  set, "tables stay inline in the Markdown".
- `confidence_scores_granularity` can be `page`, `block` or `word`, and "Returns confidence scores at the chosen
  level". `include_blocks` returns content blocks with bounding boxes (OCR 4.1 only).
- "Zero data retention doesn't cover uploaded files". The Files API keeps a file "until you delete it, unless you
  set expiry (1 to 336 hours) when you upload it".
- The pricing page lists "Deploy self-hosted, in your private cloud, or on-premises" among plan features; it
  does not say whether that covers OCR.

Cost for OnCo: the three supplements average 33 pages, which is about $0.13 per paper at OCR 4.1 if every page went
through. Only pages without a usable text layer need OCR. Eight of the 100 benchmark pages carry fewer than 150
non-space characters, most of them figure pages, so in practice the cost is cents per wave.

### The Mistral comparison, if the owner provides a key

The inputs are the 5 table pages in both forms (born-digital and rasterised), the Kaplan-Meier page, and the three
full supplements: 111 pages, or $0.44 at OCR 4.1. All are open access (CC BY or CC BY-NC-ND).

1. Upload through the Files API with a 1-hour expiry, and call `mistral-ocr-4-1` with `table_format: "html"`,
   `confidence_scores_granularity: "word"` and `include_blocks: true`. Keep the raw JSON responses outside the
   repository.
2. Score `pages[].tables` with the same rules (exact, in-row, foreign) against the same ground truth, and the
   Kaplan-Meier numbers at risk against the 69 values read from the image.
3. Report, beside marker and docling, the word-confidence distribution of every *wrong* cell. If wrong cells carry
   high confidence, confidence cannot be used to triage leads, and that is worth knowing either way.
4. Decision rule: adopt Mistral for image-only pages only if it beats marker on the scans *and* has zero foreign
   numbers. Anything it reads remains a lead under the rules below.

### The Mistral run, 12 December 2026

Run by the coordinator with the owner's key, on a different paper from the benchmark above: the JAMA Network Open
supplement `s002.pdf` of PMC12449725 (a cervical cancer boost-radiotherapy RCT), pages 3, 4 and 8, model
`mistral-ocr-latest`, `table_format: markdown`, one request, 26.7 seconds. Numbers were scored as a multiset against
the page's PyMuPDF text layer, and page 8 by eye against a 400 dpi render.

| Page | Text-layer numbers | Mistral: numbers, of them in the layer, recall | PyMuPDF `find_tables`: numbers, in layer, recall |
|---|---|---|---|
| 3, eTable 2 subgroup hazard ratios | 57 | 59, 57, 100% (one stray "0") | 55, 55, 96.5% |
| 4, eTable 3 haematological toxicity | 24 | 26, 24, 100% (one stray "1") | 22, 22, 91.7% |
| 8, eFigure 3, three KM panels | (fragmentary) | 26 of 54 at-risk cells correct by eye | no table |

On page 8 the truth is: panels A and B, boost 233 222 182 123 54 2 and non-boost 233 214 170 128 62 4; panel C,
boost 233 232 206 142 60 3 and non-boost 233 233 199 143 74 7; months 0 to 50 by 10. Mistral returned one table three
times: 233 222 163 123 54 3 / 233 214 170 128 62 4, with a time row of 0 18 26 19 48 69. The page's own text layer
holds these numbers only in fragments (some digits are drawn as paths), so the text layer cannot verify them either.
Mistral on figures is the failure AGENTS.md describes: fluent, formatted and wrong. On born-digital tables it is a
usable second reader for cells a local parser dropped, provided every cell it adds is then found in the text layer.

## Provenance: using extracted text without breaking "verified quote"

`verify-fulltext-spans.ts` already treats figure and appendix locations as leads ("Figure and appendix locations
are leads, never verified quotes"). The benchmark suggests drawing the line at the text layer, not the parser:

| Status | Meaning | How it is reached | Counts as a quote? |
|---|---|---|---|
| `matched-supplement` (new) | The span is in the deterministic text of a supplement file: PDF text layer with duplicate glyphs collapsed, or DOCX document XML | The verifier fetches the file from Europe PMC, reads the cited page (`pdftotext -layout`, whitespace collapsed) and applies `matchesFullTextSpan`'s boundary rules; table spans use the row-ordered cell match it already applies to JATS | Yes, like `matched-table` |
| `in-supplementary-appendix` (as now) | A supplement location that did not match, or whose file could not be fetched | unchanged | No, a lead |
| `extracted-ocr` (new) | Text that exists only as pixels (a scanned page, a raster figure, an image-only table) and was read by OCR or a vision model | The span stores `extractedBy: { tool, version, file, sha256, page }` | No. A lead, shown, if at all, as "read from a figure"; that wording is a product decision for the owner |
| `in-figure` (as now) | A figure location with no extraction | unchanged | No |

Rules that follow:

1. **A model may find a row; only the text layer may verify it.** marker, docling or Mistral can be used to locate
   "Table S4, Rash row". The cells written into `source.text` must then be re-found in the text layer of the same
   page before the status is `matched-supplement`. On a page with a text layer this check catches every substitution
   listed above; on a page without one, the value stays a lead.
2. **Never verify OCR output against itself or against a second OCR engine.** Two engines agreeing is corroboration
   for a lead, not a quote. On the Kaplan-Meier page the second engine (Tesseract) could not read the numbers at all,
   so corroboration is often unavailable anyway. An `extracted-ocr` value becomes publishable only when a person
   has compared it with the image, and the record says so.
3. **Check the text layer before trusting it.** Refuse `matched-supplement` on a page with almost no text (an
   image-only page) and on a span whose characters appear doubled (the PACE-B pattern). A text layer can also
   differ from the rendered page when a font has no Unicode map; spot-check a rendered page when a new publisher's
   supplements first appear.
4. **Record the PDF page index, not the printed page number.** The corpus already says "page 9" for CheckMate 743
   Table S4, which is page 10 of the PDF (the printed number is offset by one), and "page 11" for PACE-B S7, where
   the two agree. Proposed form: `location: "Data Supplement, Table S4 (PDF page 10)"`, with the supplement's file
   name in `source.url`.
5. **DOCX merged cells** must be de-duplicated (python-docx repeats a cell across its span) before a row is quoted,
   or the quote attributes one arm's or one comparison's value to both.

## Not benchmarked, and why

- **GROBID** (Apache-2.0; a Java service that turns scholarly PDFs into TEI XML). It is the candidate for gap (c),
  papers with only a publisher PDF, where structure such as sections, references and figure captions matters more
  than table cells. It needs a Java service or Docker, and the Docker daemon was not running on this machine; a
  publisher-PDF benchmark is a separate task.
- **pubmed_parser** (0.5.1, MIT) parses PubMed and PMC XML. It duplicates what `fulltext-digest.ts` already does
  with jsdom and does not touch any of the four gaps.
- **MinerU** (4.4.5, "MinerU Open Source License", a custom licence), **olmOCR** (0.4.27, Apache-2.0) and
  **Tabula** were not run. They are worth a look only if marker's weights licence is refused and docling's speed
  is a problem.
- **Textract, LlamaParse and Azure** were not called (no keys). Mistral OCR was called once, by the coordinator,
  with the owner's key: see "The Mistral run" above.

## Smallest next step

**Done, 12 December 2026.** `fulltext-digest.ts --supplement` (with `--grep`, `--page <file>:<n>`, `--check` and
`--ocr <file>:<pages>`) and the `matched-supplement` status in `verify-fulltext-spans.ts` are built on
`scripts/reasoning/supplements.ts`. Differences from the plan below: the cache is `~/.cache/onco-jats/supp/<PMCID>/`;
the ZIP is read by a small reader in that module (stored and deflated entries, CRC checked, unsafe paths refused), so
`fflate` did not become a dependency; text is `pdftotext` in `-layout` and default mode, not `-raw`; every PDF page of
every supplement file is searched, so a span citing the printed page still matches its PDF page, which the check
reports; pages with fewer than 100 non-space characters verify nothing; `--table` was not built, since `--page` and
`--grep` print layout rows. With the owner's ruling that licences are no barrier, `--ocr` runs marker
(`marker-pdf==2.2.1`) and prints its output as leads; nothing stores an `extracted-ocr` status yet.
Measured on the three benchmark papers: all 15 supplement spans moved from `in-supplementary-appendix` to
`matched-supplement` (14 found only in layout mode, one in both), and none of the 15 matched with its last digit
changed. `pdftotext` is not on the Modal image, so the scripts stop with a message naming it, and the verifier takes
`--no-supplement` there.

The original plan:

A read-only `--supplement` mode for `scripts/reasoning/fulltext-digest.ts`, built on `pdftotext`, with no Python
and no model:

```
npx tsx scripts/reasoning/fulltext-digest.ts --pmid 41734361 --supplement
    files in the ZIP: name, type, pages; per page, characters of text (flag pages under ~100 as image-only)
    and any "Table S4 ..."/"Figure S2 ..."/"eTable 3 ..." captions found
... --supplement --file jco-44-742-s001.pdf --page 10       one page, layout text, padding squeezed
... --supplement --table S4                                  the captioned table's rows, cells split on 2+ spaces
                                                             and joined by " | " with tableText's normalisation
... --supplement --check "Any AE,a No. (%) 299 (>99) 159 (53) 277 (98) 120 (42)"
                                                             which file and PDF page match, if any
```

- Cache the ZIP once per PMCID under `~/.cache/onco-supp/<PMCID>/`, next to the existing JATS cache. The endpoint
  took about a minute per ZIP. Unzip with `fflate`, which is in `node_modules` only as a transitive dependency
  and would need to become a direct one; reject any entry path that would leave the cache directory. Read DOCX with the same unzip, through the document XML.
- Give `verify-fulltext-spans.ts` the `matched-supplement` status, using the same cache. Re-running it over the
  corpus would turn today's supplement leads into verified quotes wherever the text layer holds them. In the
  benchmark sample that is all 15.
- Confirm that `pdftotext` is on the Modal image before relying on it in gates.
- Later, and only after the owner rules on the weights licence: run marker on pages flagged image-only and store
  what it reads as `extracted-ocr` leads.
