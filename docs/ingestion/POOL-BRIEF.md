Pool {{POOL}} (wave {{WAVE}}). OnCo repository. Commit locally on your own branch, based on {{BASE}}; no push.

Papers, assigned to this pool only. Do not take others, even ones that look better: another pool may hold them.
{{PMIDS}}

Follow AGENTS.md and read `.claude/skills/ingest-oncology-article/SKILL.md` once. In `docs/INGESTION-WORKFLOW.md`,
read the source rules and stages 2 to 4 with the command below. Consult stage 1 for the retrieval method you
need, including supplement and PDF handling. The coordinator owns queue selection, tracing and wave evaluation.

```sh
sed -n '/^### 2\. Deduplicate/,/^### 5\. Run the gates/p; /^## Rules this workflow/,/^## The December/p' docs/INGESTION-WORKFLOW.md
```

Run `npx tsx scripts/reasoning/pool-kit.ts` once. It gives typical result rows,
the types a pool fills, the smallest pool and its registry line. Do not read `src/lib/paper-result.ts`,
`ingestion-yield.ts`, `reasoning/index.ts` or other pools for the same: in pools 180 to 187 those reads, repeated,
were half of all context. Three rules decide most of the rest:

1. Read papers only through `scripts/reasoning/fulltext-digest.ts` (`--pmid`, `--grep`, `--section`, `--table`,
   `--check`), and supplements through its `--supplement` mode (`--grep`, `--page <file>:<n>`, `--check`): one page
   or line at a time, never a whole file. Never print raw XML, a whole JSON data file or a whole source file into your
   context: everything you read is re-sent on every later step. Pass the assigned --pmcid alongside --pmid to skip
   repeat ID lookups. Use `grep -n` (or `rg -n`) for a narrow search, `sed -n` for a range. `--ocr` output is a lead, never a quote.
2. Write the pool as data plus one `definePool` call (`src/data/reasoning/ingestion-pool.ts`; docs/INGESTION-WORKFLOW.md,
   stage 4) and register it with one line appended to `src/data/reasoning/ingestion-pools.ts`. Never copy another
   pool's loop, and do not edit `paper-results.ts` or `reasoning/index.ts` for the pool. Read one migrated pool
   (the kit prints the smallest) for the shape, once.
3. Run `--check` on every span before writing it. A result quotes the paper it is keyed under.
   Claims and defeaters may use only numbers in the cited evidence. For an interval spanning the null, write “crosses no effect”.

For cohort work, save `--pmid <id> --pmcid <id> --inventory` to a temporary file once. Select rows by ID from
that file. Print each shared heading and note once per table, then only the cells needed for review. Read the
owning record once by ID. Keep large gate logs on disk and inspect summaries and failure locations only.
Use `--supplement --inventory` for the page index. For DOCX tables, map cells to headers with empty
cells still in place. Only then omit blanks when formatting the quote for verification. A matching
quote alone cannot establish which sex, age band or time interval a value belongs to. Keep arm counts,
measurement timing and missingness with the analysis that reports them. Read sibling levels, null tests, notes
and sensitivity analyses before making claims. Record inaccessible regions and conflicts in the handoff.
Separate coefficients, effect sizes and interaction tests when the source prints them separately.
Verify each test against its own row and column. A matching number in a nearby denominator quote
does not verify the test. Keep a rounded `p = 0.000` in the quotation without assigning an exact zero
or inventing a threshold. Flag caption-only tests separately when the batch verifier cannot check them.
When an important table is an image in XML, check the same article's PDF with `pdftotext -layout`.
Verify column headings, footnotes and row alignment. Give the PDF page and table number for any
manually checked findings. Identify those numbers separately from automatically matched quotes.
For example, Table 4 on PDF page 8 of PMID 36862976 separates new cases from chemotherapy sessions.
Check the Discussion for additional breakdowns of the paper's own results. In PMID 39950102 the
Results give changes by age, while the Discussion splits each age group by sex. Preserve the joint
groups and directions when printed. A difference in direction alone cannot establish an interaction.
For an omnibus test, name only the groups the paper says it tested. A test across all time periods
does not compare the first period with the rest. If the groups cannot be represented faithfully,
describe the test in the paper notes and flag it for backfill. Never borrow labels from a nearby test.
Keep intervals with their estimates. Do not bury estimates in descriptions of the statistical model.
Label counts by arm or subgroup. Leave the fitted sample size unknown unless the analysis supports it.
Check eligibility criteria against baseline tables and the people included in each analysis.
When those sources disagree, flag the conflict and keep pooled findings out of subgroup-specific claims.
Keep a shared bound linked to the variables it covers. Never duplicate it as separate measured p-values.
Record a log-rank test of survival curves as a separate comparison. Attaching it to a survival rate
at a single time point changes what the graph says was tested. Keep observed and net survival distinct.
Check the observation window for each outcome, including activities that continue beyond the primary endpoint.
Compare signed differences with arm order and rates. Check model coding against reported subgroup estimates.
If direction is unclear, preserve the printed sign, flag the conflict and withhold the directional claim.
Keep clinical stage distinct from postoperative staging. Never infer a joint subgroup by combining marginal
rows or use an interaction p-value as the test for one row. See [cohort review](COHORT-DEPTH.md).
Use `timeOrigin: "sequencing"` when survival starts at sequencing. For an explicitly age-zero risk window,
use `timeOrigin: "birth"` with `timeScale: "attained-age"`. A reported upper age alone is insufficient.

Before the first Modal batch, run both checks locally on the new JSON. Resolve failures before submitting.
- `npx tsx scripts/reasoning/check-results.ts <file>` checks the schema and quoted numbers.
  For integers printed with spaced thousands inside a single table cell, confirm the grouping
  against the column heading and neighbouring cells. The checker accepts a thin space (U+2009)
  between thousands groups, as in Bolivia Table 1 (PMID 40433197). Preserve the digits and cell
  boundaries, check the rate against the printed counts where possible, and verify the span
  against the original XML. Never join adjacent cells or ambiguous numbers.
- `npx tsx scripts/reasoning/fulltext-digest.ts --check-batch <file>` checks the final locations and table cells
  against cached XML. Check appendix spans separately. The independent strict gate below still applies.

Run the following gates on Modal (onco-modal-runner skill), two batches at most. Keep the four required
test files in their own job. The coordinator checks identity, orphan records, tone and house style against
the integrated wave and its base. Flag edits to IDs or prose in the handoff. The coordinator runs
the corpus-wide `eval.ts` separately on the integrated wave. Leave `eval-v4-surfaces-stress.test.ts`
to the coordinator too. Its setup repeats the entire benchmark, even for one named test. For a
targeted numeric provenance check use `npx tsx scripts/reasoning/eval.ts --only v4-e2e-free-text-numbers --strict`
and compare findings with the assigned base. Keep each gate in its own job.
- `npm run validate && npm run typecheck`
- `npx tsx scripts/reasoning/lint.ts`, `trace-lineage.ts --audit`, `check-freshness-ratchet.ts --strict-all-fields`,
  `verify-fulltext-spans.ts --pmid <your pmids> --cloud-first --strict --json --no-supplement` in its own job named spans,
  `ingestion-audit.ts --paper <pmid>` for each paper (add `--baseline-json <file>` if supplied). For supplement quotes, omit --strict in the Modal spans job
  and run the complete strict check locally with pdftotext, using `--cloud-first --strict --json --trace`
  without `--no-supplement`. Report the receipt digest, including any failed attempt. Repeat after the last result edit.
- `npx vitest run src/lib/reasoning/gates.test.ts src/lib/paper-result.test.ts src/lib/reasoning/ask-reasoning.test.ts scripts/audit.test.ts`

A failure in a file you did not touch: compare with a Modal run on {{BASE}} before reporting it. Report: commit sha,
per paper PMID / results added / yield before and after / spans matched, gate results with trace paths.
