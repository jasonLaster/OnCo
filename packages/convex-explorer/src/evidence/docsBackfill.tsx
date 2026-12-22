import type { DocSectionHeading } from "./docsHtml";

export const INGESTION_BACKFILL_HEADINGS: readonly DocSectionHeading[] = [
  { id: "raw-sources-to-structured-data", label: "From raw sources to structured data" },
  { id: "what-is-stored-for-reuse", label: "What is stored for later reuse" },
];

function PipelineReuseDiagram() {
  return (
    <figure className="cd-schema-diagram">
      <svg
        viewBox="0 0 820 190"
        role="img"
        aria-label="Diagram showing how open-access JATS XML flows through preparation, reading, deterministic checking and independent auditing into reusable sidecars, provenance logs and the external reader archive"
        className="cd-schema-svg"
      >
        <defs>
          <marker
            id="cd-ing-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" />
          </marker>
        </defs>

        <rect x="14" y="24" width="142" height="72" rx="10" className="cd-sd-box is-neutral" />
        <text x="26" y="48" className="cd-sd-title">Raw sources</text>
        <text x="26" y="66" className="cd-sd-sub">PMC open-access</text>
        <text x="26" y="82" className="cd-sd-sub">JATS XML</text>

        <line x1="156" y1="60" x2="184" y2="60" className="cd-sd-edge" markerEnd="url(#cd-ing-arrow)" />

        <rect x="188" y="24" width="136" height="72" rx="10" className="cd-sd-box is-teal" />
        <text x="200" y="48" className="cd-sd-title">Prepare &amp; read</text>
        <text x="200" y="66" className="cd-sd-sub">Clean text view,</text>
        <text x="200" y="82" className="cd-sd-sub">one model read</text>

        <line x1="324" y1="60" x2="352" y2="60" className="cd-sd-edge" markerEnd="url(#cd-ing-arrow)" />

        <rect x="356" y="24" width="142" height="72" rx="10" className="cd-sd-box is-blue" />
        <text x="368" y="48" className="cd-sd-title">Quote checks</text>
        <text x="368" y="66" className="cd-sd-sub">Verify spans &amp;</text>
        <text x="368" y="82" className="cd-sd-sub">table arm headers</text>

        <line x1="498" y1="60" x2="526" y2="60" className="cd-sd-edge" markerEnd="url(#cd-ing-arrow)" />

        <rect x="530" y="24" width="128" height="72" rx="10" className="cd-sd-box is-amber" />
        <text x="542" y="48" className="cd-sd-title">Batch audit</text>
        <text x="542" y="66" className="cd-sd-sub">Second model</text>
        <text x="542" y="82" className="cd-sd-sub">rejects errors</text>

        <line x1="658" y1="60" x2="686" y2="60" className="cd-sd-edge" markerEnd="url(#cd-ing-arrow)" />

        <rect x="690" y="24" width="116" height="72" rx="10" className="cd-sd-box is-violet" />
        <text x="702" y="48" className="cd-sd-title">Stored data</text>
        <text x="702" y="66" className="cd-sd-sub">Sidecars, log</text>
        <text x="702" y="82" className="cd-sd-sub">&amp; archive</text>

        <rect x="14" y="122" width="792" height="48" rx="10" className="cd-sd-frame" />
        <text x="30" y="143" className="cd-sd-title">Kept for later reuse</text>
        <text x="30" y="160" className="cd-sd-sub">
          Repo: checked sidecars + provenance.jsonl, applied when a paper is read. Outside repo: reader archive + cached XML.
        </text>
      </svg>
      <figcaption>
        Each paper's XML is read, checked against the source text, audited by a separate model, and split into checked
        structured records in the repository plus an archive outside it for future sweeps.
      </figcaption>
    </figure>
  );
}

export function IngestionBackfillSection() {
  return (
    <div className="cd-rich">
      <h2 id="raw-sources-to-structured-data">From raw sources to structured data</h2>
      <p>
        <strong>In plain words:</strong> OnCo turns published articles (full-text XML and
        open-access supplements) into checked, structured fields in two stages. First, pool workers extract the paper's
        headline results and claims. Then, a repeatable backfill pipeline fills in deeper structured fields from the{" "}
        <a href="/docs/schema">OnCo data schema</a> on papers that are already published, without trusting any single
        model call. This section describes the scripts as they are now; the pinned commit at the foot of the page covers
        the text above it.
      </p>
      <PipelineReuseDiagram />

      <h3>Reading article XML, supplements and PDFs</h3>
      <p>
        Open-access papers usually arrive as JATS XML from the PubMed Central open-access bucket or Europe PMC. Quotes
        are verified against that XML and against the text layer of open-access supplements (PDF supplements through{" "}
        <code>pdftotext</code>, DOCX through its document XML). A typeset article PDF can be screened for leads only
        (<code>fulltext-digest.ts --pdf</code>). Image-only tables and OCR are leads only, never verified quotes.
      </p>

      <h3>Backfilling structured fields on published papers</h3>
      <p>
        For open-access clinical papers that already have extracted results,{" "}
        <a
          href="https://github.com/jasonLaster/OnCo/tree/main/scripts/v3-backfill"
          target="_blank"
          rel="noopener noreferrer"
        >
          the backfill scripts
        </a>{" "}
        fill in missing structured fields (analysis metadata, subgroup families, baseline arm tables and canonical
        endpoint codes). Each round runs in a work directory outside the repository:
      </p>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Step</th>
              <th>Command</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Prepare</td>
              <td><code>prepare.ts --n N --work DIR --rank rank.json</code></td>
              <td>Picks open-access clinical papers with results, downloads their full-text XML, renders a clean text file and writes one task JSON per paper listing empty fields and eligible endpoint codes. It needs a PMC map (<code>--map</code>), and <code>--rank</code> takes the output of <code>rank.ts</code>.</td>
            </tr>
            <tr>
              <td>Read</td>
              <td><code>read.ts --work DIR --parallel 6</code></td>
              <td>Makes one call per paper to Mistral 5 Flash at low reasoning effort, through Mistral's Batch API at half price (through Vercel AI Gateway when no Mistral key is set). With a Mistral key, the first run submits and records <code>DIR/read-batch.json</code>; run it again to collect. Returns a paper map, field values, leads and extras.</td>
            </tr>
            <tr>
              <td>Check</td>
              <td><code>check.ts --work DIR --model mistral/mistral-5-flash --effort low</code></td>
              <td>Independently parses the raw XML, drops values whose quote or table cannot support them, and verifies the converted paper document parses cleanly. Run with <code>--write</code> to store passing entries before sampling.</td>
            </tr>
            <tr>
              <td>Sample</td>
              <td><code>sample.ts --work DIR --all</code></td>
              <td>Lists every accepted value so it can be audited against the paper.</td>
            </tr>
            <tr>
              <td>Audit</td>
              <td><code>audit.ts --work DIR</code></td>
              <td>Claude Sonnet 5.6 at medium effort grades each accepted value against the paper in a message batch. Run it again to collect results.</td>
            </tr>
            <tr>
              <td>Reject</td>
              <td><code>check.ts … --write --audited claude-sonnet-5-6</code></td>
              <td>Excludes every value graded as a serious error or left ungraded, then writes the final sidecars and provenance lines.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <code>read.ts</code> uses <code>MISTRAL_API_KEY</code> when it is set and <code>AI_GATEWAY_API_KEY</code> otherwise. The
        Gateway has no batches for Mistral. <code>audit.ts</code> uses <code>ANTHROPIC_API_KEY</code> when it is set and the
        Gateway otherwise. Keys stay in the environment, never in
        the repository. If <code>check.ts</code> reports unmatched arm headers, add <code>DIR/arms.json</code> mapping
        each printed column header to its arm label and rerun.
      </p>

      <h3>Audit rules and scaling rounds</h3>
      <p>
        A value is a serious error when it is wrong or attached to the wrong arm, analysis or variable (for example,
        putting a whole-cohort follow-up, data cutoff or analysis set onto a subgroup or safety row).
      </p>
      <ul>
        <li>Audit every accepted value until audited rounds show that sampling is sufficient.</li>
        <li>The reader model never audits its own work.</li>
        <li>A missing grade is not a pass: if a batch request fails, its values are excluded.</li>
        <li>
          If more than 2% of a round's values are serious errors from one paper or one cause, drop them, fix the check
          and continue. If errors spread across causes or a published value is wrong, stop and escalate.
        </li>
        <li>
          Run one large round rather than parallel side-by-side rounds so <code>prepare.ts</code> does not pick the same
          papers twice (use <code>--pmids</code> to split rounds cleanly). Large audit rounds split into multiple
          batches automatically.
        </li>
      </ul>

      <h3>Pilot measurements and limits</h3>
      <p>
        In a 10-paper pilot (measured on 22 December 2026) with every accepted value audited: 157 quoted values passed
        checks with 1 serious error and 2 minor errors, at $0.22 for reading (66 to 174 seconds per paper, about 5
        minutes total) and $0.20 for auditing. The reading cost and timings were measured through the Gateway, before the Batch API. On the same 10 papers, Claude Sonnet 5.6 as reader produced 155 accepted
        values (124 shared with Mistral). On a 107-value calibration set, the batch auditor matched 103 prior grades
        including all 21 serious errors.
      </p>
      <p>
        Current limits: 10 papers is a small pilot so large-round error rates are still being measured; strict quote
        checks sometimes drop values that may be right when a sentence omits the analysis name; and image-only tables are not read.
      </p>

      <h2 id="what-is-stored-for-reuse">What is stored for later reuse</h2>
      <p>
        <strong>In plain words:</strong> at the end of a round, OnCo separates what belongs in the public dataset from
        what stays in local archives. Checked fields go into the repository and reach the hosted site at the next manual sync. Full reader outputs and
        the backfill's XML cache stay outside Git so future sweeps can reuse them without re-reading every paper
        (eligible CC BY and CC0 originals are kept in <code>research/paper-archive/</code>).
      </p>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Artifact</th>
              <th>Where it lives</th>
              <th>What it stores and why it is reused</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Per-paper sidecars</td>
              <td><code>src/data/v3-backfill/&lt;pmid&gt;.json</code></td>
              <td>Checked entries (<code>quoted</code> ones are applied; <code>inferred</code> ones stay in the file) (<code>pmid</code>, <code>pmcid</code>, <code>model</code>, <code>effort</code>, <code>entries</code>). Merged into each paper document by <code>applyBackfill</code> so builds, queries and Explorer views reuse them without re-reading the paper.</td>
            </tr>
            <tr>
              <td>Provenance log</td>
              <td><code>docs/ingestion/provenance.jsonl</code></td>
              <td>One JSON line per quoted field recording <code>pmid</code>, <code>target</code>, <code>id</code>, <code>fields</code>, <code>model</code>, <code>effort</code>, <code>audit</code> (<code>script</code> or <code>full</code>), <code>auditModel</code> and <code>date</code>. Reruns replace earlier lines for the same model and paper.</td>
            </tr>
            <tr>
              <td>External reader archive</td>
              <td><code>$ONCO_BACKFILL_ARCHIVE/&lt;pmid&gt;/&lt;model&gt;-&lt;sha&gt;.json</code> (outside repo)</td>
              <td>Everything the reader returned, shown or not: raw output (paper map, leads, extras), <code>briefSha256</code>, <code>xmlSha256</code>, <code>leadsWithoutQuote</code>, <code>dropped</code> and <code>review</code> lists. Kept outside Git because it holds paper quotes; lets later schema sweeps mine leads without paying to read the paper again.</td>
            </tr>
            <tr>
              <td>XML cache &amp; round work directory</td>
              <td>Local cache + <code>DIR/xml/</code>, <code>DIR/text/</code>, <code>DIR/check.json</code>, <code>DIR/arms.json</code>, <code>DIR/reject*.json</code></td>
              <td>Avoids re-downloading JATS XML across rounds and preserves arm-header mappings, dropped entries and auditor rejections so a round can be rerun deterministically.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
