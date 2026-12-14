# Paper archive

[The manifest](manifest.json) lists original source files and parsed inventories by PMC version. Every file has a byte count and SHA-256. The article PDF is distinct from supplementary PDFs. `repository.pdf` is a separately obtained manuscript or publisher copy whose first page carries the expected DOI. Its pagination and wording may differ from the XML. The `review` list points to text mentioning subgroup, interaction, stratification or sensitivity analyses. It is a starting point for inspection. It cannot establish completeness.

When a reviewed paper has no cancer results, pass its PMID with `--no-cancer-results` to the ingestion ledger merge command. This preserves the source and prevents repeat assignment. Leave unfinished papers and inaccessible sources unmarked so they remain eligible for follow-up.

## Using the archive

Run these commands at the repository root. Use a Git checkout because source export bundles omit the large files.

```sh
python3 scripts/reasoning/paper_archive.py verify
python3 scripts/reasoning/paper_archive.py restore --pmid 38538574
python3 scripts/reasoning/paper_archive.py recover --pmid 38538574
npx tsx scripts/reasoning/fulltext-digest.ts --pmid 38538574 --pmcid PMC10973408 --region t1
```

Restore works offline. It verifies the files and repopulates the digest cache under the user's home directory. If two XML versions share a PMCID, it leaves existing XML intact. Compare the digest hash with the desired manifest entry. Recover also retrieves missing versioned raw files directly from PMC, accepting only the pinned bytes. Rebuild missing parsed inventories using the digest's `--inventory` option. Neither command follows third-party links.

The coordinator runs `python3 scripts/reasoning/paper_archive.py save` after integration. It uses the cached XML of result-bearing papers and papers explicitly reviewed without cancer results, excludes the frozen pilot, checks the PMC version, matches the PDF and XML to the provider's checksums and checks versioned attachments against the media list. Use `--pmid` for one paper. Inspect changes before committing. Run `verify --complete` on the collecting machine to require every listed file. A missing PDF is an access gap. Never substitute the parsed text or an attachment for the original PDF.

## Storage and rights

- Git stores eligible PDFs, unmodified article XML, PMC metadata and parsed text in `files/<version>/`. The authors, titles, copyright notices and license terms are in each original article. Source links appear in the manifest. The derived JATS inventory normalizes spacing and organizes body text and tables by region. It contains no review decisions. Keep the originals and attribution with it.
- The portable set requires matching PMC open-access metadata and an explicit CC BY or CC0 grant in the article. Case reports, retracted papers, attachments and alternate repository copies stay outside this set. Respect separately credited third-party content. See [PMC copyright](https://pmc.ncbi.nlm.nih.gov/about/copyright/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Files marked `tracked: false` stay in the checkout under `.cache/paper-archive/<version>/<XML SHA-256>/`. The complete local archive is ignored by Git and excluded from deployment. Back it up before deleting the worktree. The manifest cannot recover an unversioned document or a repository PDF if the original becomes unavailable.
- Do not add private PDFs or patient records. Keep source verification independent of the cache. A matching file hash confirms identity, not what an analysis means.

## Reviewed regions

Files in `review/` retain checks outside the published graph. The verifier compares each review's source hashes with the selected archive version. Where a caption has a `captionSpan`, concatenate the XML caption's descendant text in document order, split on whitespace and join with one space. Offsets count Unicode code points from zero, end exclusive. Hash the selected UTF-8 bytes with SHA-256. This lets reviewers check the exact passage without adding manuscript captions to Git. A valid digest verifies the passage, while the interpretation and any values transcribed from images still require review.

Where a review cites aggregate spreadsheet cells (`workbookFile`, `workbookSha256`, `workbookCellCount`, `workbookCells`), `paper_archive.py verify --complete` opens the archived `.xlsx` with bounded limits (`sharedStrings.xml <= 4 MiB`, each verified sheet XML `<= 1 MiB`), rejects workbooks with external links or formulas in verified sheets, and checks each trimmed cell value's UTF-8 SHA-256 against the archived workbook. Case-level sheets stay excluded.
