import type { DocSectionHeading } from "./docsHtml";
import { DocsJsonCode } from "./DocsJsonCode";
import {
  ENDPOINTS_BY_FAMILY,
  ENTITY_ENUMS,
  POPULATION_ENUMS,
  REASONING_ENUMS,
  RESULT_ENUMS,
  SITUATION_DIMENSIONS,
} from "./docsSchemaConstants";

const CAPECITABINE_EXAMPLE = JSON.stringify({
  id: "capecitabine",
  kind: "drug",
  name: "Capecitabine",
  tldr: "Capecitabine is an oral prodrug that the body converts to fluorouracil. It is used in specified cancer treatments, and oral delivery does not remove the risk of serious toxicity.",
  summary:
    "Capecitabine is a fluoropyrimidine antimetabolite, converted through enzyme steps to fluorouracil.",
  status: "approved",
  asOf: "2026-11-11",
  modality: "Oral fluoropyrimidine prodrug (antimetabolite)",
  mechanism:
    "Converted in three steps, the last by thymidine phosphorylase, to fluorouracil; FdUMP blocks thymidylate synthase and FUTP is incorporated into RNA.",
  cancers: ["colorectal", "tnbc"],
  trials: ["create-x"],
});

const CREATE_X_RESULT_EXAMPLE = JSON.stringify({
  id: "create-x-os-hr-tnbc",
  kind: "relative-effect",
  measure: "hazard-ratio",
  cohort: "create-x-tnbc",
  population:
    "Patients with triple-negative residual invasive breast cancer after neoadjuvant chemotherapy (CREATE-X subgroup)",
  subgroup: {
    basis: "measured-characteristic",
    definition: "Triple-negative disease (definition and size not given in the abstract)",
    formedAt: "before-randomization",
    containedIn: "create-x-itt",
  },
  endpoint: "Overall survival",
  endpointType: "clinical",
  groupBasis: "assigned-treatment",
  group: "Capecitabine",
  referenceGroup: "Control (standard postsurgical treatment without capecitabine)",
  estimate: 0.52,
  confidenceInterval: { levelPercent: 95, lower: 0.3, upper: 0.9 },
  source: {
    section: "abstract",
    text: "overall survival rate was 78.8% versus 70.3% (hazard ratio for death, 0.52; 95% CI, 0.30 to 0.90).",
  },
});

export const SCHEMA_DOC_TITLE = "OnCo data schema";

export const SCHEMA_HEADINGS: readonly DocSectionHeading[] = [
  { id: "big-picture", label: "The model in one minute" },
  { id: "how-it-connects", label: "How the pieces connect" },
  { id: "record", label: "Record (Entity)" },
  { id: "trial", label: "Trial, paper and cohort" },
  { id: "paper-result", label: "Paper result" },
  { id: "evidence-link", label: "Evidence link" },
  { id: "claim", label: "Claim, assumption and defeater" },
  { id: "decision-aid", label: "Decision model" },
  { id: "edition", label: "Edition" },
  { id: "constant-catalogues", label: "Constant catalogues" },
];

function SchemaDiagram() {
  return (
    <figure className="cd-schema-diagram">
      <svg
        viewBox="0 0 820 340"
        role="img"
        aria-label="Diagram showing how Records, Trials, Papers, PaperResults, ResultBindings, EvidenceLines, Claims, Defeaters, DecisionModels and Editions connect in OnCo"
        className="cd-schema-svg"
      >
        <defs>
          <marker
            id="cd-arrow"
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

        {/* Edition outer frame */}
        <rect
          x="10"
          y="10"
          width="800"
          height="320"
          rx="14"
          className="cd-sd-frame"
        />
        <text x="26" y="34" className="cd-sd-frame-label">
          EDITION (immutable, SHA-256 verified snapshot in Convex)
        </text>

        {/* Row 1: Source layer */}
        <rect x="30" y="54" width="160" height="72" rx="10" className="cd-sd-box is-neutral" />
        <text x="44" y="78" className="cd-sd-title">Record (Entity)</text>
        <text x="44" y="96" className="cd-sd-sub">Cancer, drug, target,</text>
        <text x="44" y="112" className="cd-sd-sub">trial, paper, protocol</text>

        <line x1="190" y1="90" x2="226" y2="90" className="cd-sd-edge" markerEnd="url(#cd-arrow)" />

        <rect x="230" y="54" width="165" height="72" rx="10" className="cd-sd-box is-teal" />
        <text x="244" y="78" className="cd-sd-title">PaperResult</text>
        <text x="244" y="96" className="cd-sd-sub">Quoted number or table</text>
        <text x="244" y="112" className="cd-sd-sub">with verbatim source</text>

        <line x1="395" y1="90" x2="431" y2="90" className="cd-sd-edge" markerEnd="url(#cd-arrow)" />

        <rect x="435" y="54" width="170" height="72" rx="10" className="cd-sd-box is-blue" />
        <text x="449" y="78" className="cd-sd-title">ResultBinding</text>
        <text x="449" y="96" className="cd-sd-sub">Typed Situation, arms</text>
        <text x="449" y="112" className="cd-sd-sub">and canonical endpoint</text>

        <line x1="605" y1="90" x2="641" y2="90" className="cd-sd-edge" markerEnd="url(#cd-arrow)" />

        <rect x="645" y="54" width="145" height="72" rx="10" className="cd-sd-box is-blue" />
        <text x="659" y="78" className="cd-sd-title">EvidenceLine</text>
        <text x="659" y="96" className="cd-sd-sub">supports / disputes +</text>
        <text x="659" y="112" className="cd-sd-sub">applicability notes</text>

        {/* Connector down to Claim */}
        <path d="M 717 126 L 717 156 L 420 156 L 420 184" className="cd-sd-edge" fill="none" markerEnd="url(#cd-arrow)" />

        {/* Row 2: Reasoning and Decision layer */}
        <rect x="30" y="188" width="215" height="114" rx="10" className="cd-sd-box is-amber" />
        <text x="44" y="212" className="cd-sd-title">Defeater &amp; Assumption</text>
        <text x="44" y="232" className="cd-sd-sub">Open, resolved or residual</text>
        <text x="44" y="248" className="cd-sd-sub">objections; typed bridges</text>
        <text x="44" y="264" className="cd-sd-sub">carrying an estimate across</text>
        <text x="44" y="280" className="cd-sd-sub">populations or endpoints</text>

        <line x1="245" y1="245" x2="296" y2="245" className="cd-sd-edge" markerEnd="url(#cd-arrow)" />

        <rect x="300" y="188" width="235" height="114" rx="10" className="cd-sd-box is-violet" />
        <text x="314" y="212" className="cd-sd-title">Claim</text>
        <text x="314" y="232" className="cd-sd-sub">One checkable sentence for a</text>
        <text x="314" y="248" className="cd-sd-sub">typed Situation and outcome.</text>
        <text x="314" y="264" className="cd-sd-sub">Cites EvidenceLines, premises</text>
        <text x="314" y="280" className="cd-sd-sub">or dated absence searches.</text>

        <line x1="535" y1="245" x2="576" y2="245" className="cd-sd-edge" markerEnd="url(#cd-arrow)" />

        <rect x="580" y="188" width="210" height="114" rx="10" className="cd-sd-box is-rose" />
        <text x="594" y="212" className="cd-sd-title">Decision model</text>
        <text x="594" y="232" className="cd-sd-sub">DecisionModel options for</text>
        <text x="594" y="248" className="cd-sd-sub">a clinical choice, evaluated</text>
        <text x="594" y="264" className="cd-sd-sub">by the reasoning kernel,</text>
        <text x="594" y="280" className="cd-sd-sub">proofs and evaluations.</text>
      </svg>
      <figcaption>
        Numbers on a decision card trace back through claims and evidence lines to a paper result or a quoted
        guideline or label. Planning inputs without a source are marked judgment or unsourced.
      </figcaption>
    </figure>
  );
}

export function SchemaDoc() {
  return (
    <div className="cd-rich">
      <p className="cd-lede-inline">
        OnCo stores oncology knowledge as structured data rather than loose prose. This page explains each core building
        block in plain words first, then lists the exact fields checked by the code.
      </p>

      <h2 id="big-picture">The model in one minute</h2>
      <p>
        Think of OnCo as a chain of receipts. At one end sits a published study or guideline. At the other end sits a
        checked claim, an evaluated decision model or a verified MCP answer.
      </p>
      <p>
        Nothing jumps straight from a paper to a patient screen. Each step has its own small schema with strict rules:
      </p>
      <ul>
        <li>
          <strong>Record (Entity)</strong>: a named card in the encyclopaedia, such as a cancer, a drug, a trial or a
          paper.
        </li>
        <li>
          <strong>Trial</strong>: a clinical study record that stores registry identifiers, phase, design, enrolment
          and structured outcomes.
        </li>
        <li>
          <strong>Paper result</strong>: one extracted number or table from a paper, paired with the exact words the
          paper printed.
        </li>
        <li>
          <strong>Evidence link</strong>: a binding and an evidence line that connect a paper result to a claim and
          note every gap between them.
        </li>
        <li>
          <strong>Claim</strong>: one checkable sentence about what happens in a specific patient situation, together
          with its assumptions and objections.
        </li>
        <li>
          <strong>Decision model</strong>: a clinical choice modelled as options, eligibility rules and cited
          arguments for the reasoning kernel, proof bundles and evaluations.
        </li>
        <li>
          <strong>Edition</strong>: a numbered, tamper-checked snapshot of the whole dataset in Convex so every page
          and test reads the exact same version.
        </li>
      </ul>

      <h2 id="how-it-connects">How the pieces connect</h2>
      <p>
        Every object uses a lowercase, hyphen-separated <code>id</code> (kebab-case). Objects point to one another by
        storing those IDs. When a paper reports a new follow-up cut, the chain makes it possible to trace which claims
        and decision cards are affected.
      </p>
      <SchemaDiagram />

      <h2 id="record">Record (Entity)</h2>
      <p>
        <strong>In plain words:</strong> a record is one reference entry. Every cancer, drug, target, trial, paper,
        biomarker and care protocol shares the same base shape, then adds fields for its own kind.
      </p>
      <p>
        Defined in <code>src/lib/schema.ts</code> and <code>src/lib/kinds.ts</code>. Every record carries both a
        plain-language explanation (<code>tldr</code>) and a technical summary (<code>summary</code>). Relationships
        are written as lists of IDs, and backlinks are generated automatically so a link only needs to be stored once.
      </p>

      <h3>Entity kinds</h3>
      <p>
        Every record sets <code>kind</code> to one of these values: <code>cancer</code>, <code>section</code>,{" "}
        <code>technology</code>, <code>target</code>, <code>drug</code>, <code>company</code>,{" "}
        <code>institution</code>, <code>pathway</code>, <code>term</code>, <code>trial</code>, <code>pairing</code>,{" "}
        <code>roadmap</code>, <code>idea</code>, <code>collection</code>, <code>person</code>,{" "}
        <code>bottleneck</code>, <code>paper</code>, <code>journal</code>, <code>biomarker</code>, <code>year</code>{" "}
        or <code>protocol</code>.
      </p>

      <h3>Base fields shared by every record</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>Type</th>
              <th>What it holds</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>id</code></td>
              <td>kebab-case string</td>
              <td>Unique identifier across the corpus.</td>
            </tr>
            <tr>
              <td><code>kind</code></td>
              <td>enum</td>
              <td>Which kind of record this is.</td>
            </tr>
            <tr>
              <td><code>name</code>, <code>aka</code></td>
              <td>string, string[]</td>
              <td>Canonical display name and alternative names or abbreviations.</td>
            </tr>
            <tr>
              <td><code>tldr</code>, <code>simple</code></td>
              <td>string, optional string</td>
              <td>Plain-language summary for any reader, plus an optional simpler reading level.</td>
            </tr>
            <tr>
              <td><code>summary</code></td>
              <td>string</td>
              <td>Technical summary for clinicians, scientists and engineers.</td>
            </tr>
            <tr>
              <td><code>status</code></td>
              <td>optional enum</td>
              <td>Lifecycle state such as <code>approved</code>, <code>phase-3</code>, <code>standard-of-care</code>, <code>recruiting</code> or <code>completed</code>.</td>
            </tr>
            <tr>
              <td><code>asOf</code></td>
              <td><code>YYYY-MM-DD</code></td>
              <td>Date the facts on the record were last checked.</td>
            </tr>
            <tr>
              <td><code>links</code>, <code>wikipedia</code></td>
              <td><code>{"{ label, url }[]"}</code>, URL</td>
              <td>External source pages and optional Wikipedia link.</td>
            </tr>
            <tr>
              <td><code>subjectArticles</code></td>
              <td>optional array</td>
              <td>PubMed articles that name the subject in their title or major MeSH headings.</td>
            </tr>
            <tr>
              <td><code>tags</code>, <code>notes</code></td>
              <td>string[], string[]</td>
              <td>Topic tags and optional editorial notes on what is hard or uncertain.</td>
            </tr>
            <tr>
              <td><code>provenance</code></td>
              <td>optional object</td>
              <td>Who last substantively edited the record (<code>editedBy</code>, <code>editedOn</code>, <code>note</code>).</td>
            </tr>
            <tr>
              <td><code>confidence</code></td>
              <td>optional object</td>
              <td>Named probability range for speculative entries (<code>probability</code>, <code>by</code>, <code>on</code>).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Relationship arrays</h3>
      <p>
        Every record can link to other records through typed ID arrays (<code>REL_FIELDS</code>):{" "}
        <code>related</code>, <code>cancers</code>, <code>sections</code>, <code>technologies</code>,{" "}
        <code>targets</code>, <code>drugs</code>, <code>companies</code>, <code>institutions</code>,{" "}
        <code>pathways</code>, <code>terms</code>, <code>trials</code>, <code>people</code>,{" "}
        <code>bottlenecks</code>, <code>keyPapers</code>, <code>journals</code> and <code>dependsOn</code>.
      </p>

      <p>Excerpt of the capecitabine record:</p>

      <pre className="cd-code-block">
        <code>
          <DocsJsonCode code={CAPECITABINE_EXAMPLE} />
        </code>
      </pre>

      <h2 id="trial">Trial, paper and cohort</h2>
      <p>
        <strong>In plain words:</strong> a trial is the clinical study itself. A paper is one published report from
        that study. A cohort is a specific group of patients inside a study or pooled analysis.
      </p>
      <p>
        Keeping those three separate prevents double-counting. One trial can produce several papers over time (primary
        report, five-year update, biomarker substudy), and two cohorts can share the same patients.
      </p>

      <h3>Trial fields (<code>TrialSchema</code> in <code>src/lib/schema.ts</code>)</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it records</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>nct</code>, <code>registrations</code></td>
              <td>Primary ClinicalTrials.gov ID and any secondary registry IDs (EudraCT, ISRCTN, ChiCTR).</td>
            </tr>
            <tr>
              <td><code>phase</code>, <code>design</code></td>
              <td>Trial phase (<code>1</code> to <code>4</code>, <code>1/2</code>, <code>2/3</code>, <code>not-applicable</code>, <code>observational</code>, <code>platform</code>) and aim (<code>superiority</code>, <code>non-inferiority</code>, <code>de-escalation</code>, <code>equivalence</code>).</td>
            </tr>
            <tr>
              <td><code>setting</code>, <code>sponsor</code></td>
              <td>Clinical setting studied and the trial sponsor.</td>
            </tr>
            <tr>
              <td><code>started</code>, <code>startedType</code>, <code>yearReported</code></td>
              <td>Start date from the registry (<code>actual</code> or <code>estimated</code>) and reporting year.</td>
            </tr>
            <tr>
              <td><code>enrolled</code>, <code>enrolledBasis</code>, <code>enrolledNote</code></td>
              <td>Participant count and what it counts (<code>registry</code>, <code>randomised</code>, <code>analysed</code>, <code>treated</code> or <code>registered</code>), plus a note whenever it differs from the registry.</td>
            </tr>
            <tr>
              <td><code>outcomes</code></td>
              <td>Structured headline outcomes: <code>endpoint</code>, <code>dataCutoff</code>, <code>medianFollowUpMonths</code>, <code>analysis</code>, <code>arms</code>, <code>hr</code>, <code>ci</code>, <code>p</code> and <code>source</code>.</td>
            </tr>
            <tr>
              <td><code>allocation</code>, <code>arms</code>, <code>sampleSize</code>, <code>eligibility</code></td>
              <td>Randomisation method, planned treatment arms, statistical sample size plan and structured eligibility criteria.</td>
            </tr>
            <tr>
              <td><code>participation</code>, <code>replication</code></td>
              <td>Registry recruiting status and site coverage, plus whether independent studies confirmed the result.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>How Paper and Cohort attach to a Trial</h3>
      <ul>
        <li>
          <strong>Paper</strong> (<code>PaperSchema</code>): sets <code>kind: "paper"</code> and adds{" "}
          <code>journal</code>, <code>year</code>, <code>doi</code>, <code>pmid</code>, <code>authors</code>,{" "}
          <code>paperType</code> (<code>rct</code>, <code>meta-analysis</code>, <code>observational</code>,{" "}
          <code>guideline</code> and more), <code>studyRole</code> (<code>primary-report</code>,{" "}
          <code>updated-analysis</code>, <code>secondary-analysis</code>, <code>biomarker-substudy</code>,{" "}
          <code>pooled-analysis</code>), <code>analysisTiming</code>, <code>reading</code> (which text version was
          checked) and <code>reportedResults</code>.
        </li>
        <li>
          <strong>Cohort</strong> (<code>CohortSchema</code> in <code>src/lib/reasoning/argument-schema.ts</code>):
          tracks <code>id</code>, <code>description</code>, <code>n</code>, <code>trial</code>,{" "}
          <code>containedIn</code> (parent cohort or cohorts), <code>overlapsWith</code> (cohorts sharing patients)
          and an optional <code>envelope</code> (<code>EnrolmentEnvelopeSchema</code>: protocol bounds on ECOG
          performance status, age, brain metastases, kidney and heart function, plus who actually enrolled, each backed
          by verbatim quotes).
        </li>
      </ul>

      <h2 id="paper-result">Paper result</h2>
      <p>
        <strong>In plain words:</strong> a paper result is one quoted fact from a published article, such as a hazard
        ratio, a five-year survival rate or a side-effect table. Every number must appear word for word in the attached
        source quote, its second context span or a verified table header.
      </p>
      <p>
        Defined in <code>src/lib/paper-result.ts</code>. OnCo never computes a hidden rate or repairs a printed value.
        If an abstract and a table disagree, the result keeps one reading and stores the other verbatim in{" "}
        <code>sourceConflict</code>.
      </p>

      <h3>Common fields on a <code>PaperResult</code></h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it records</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>id</code>, <code>kind</code></td>
              <td>Result ID and statistical shape, such as <code>relative-effect</code>, <code>landmark-rate</code>, <code>median-time-to-event</code>, <code>observed-proportion</code>, <code>reported-percentage</code>, <code>adverse-event-table</code>, <code>comparison-test</code>, <code>interaction-test</code>, <code>continuous-summary</code>, <code>event-count</code>, <code>diagnostic-accuracy</code> or <code>score-difference</code>.</td>
            </tr>
            <tr>
              <td><code>cohort</code>, <code>population</code></td>
              <td>Cohort ID and the paper's own description of who was studied.</td>
            </tr>
            <tr>
              <td><code>endpoint</code>, <code>endpointType</code></td>
              <td>Outcome name as printed, and its type: <code>clinical</code>, <code>surrogate</code>, <code>patient-reported</code>, <code>safety</code> or <code>biomarker</code>.</td>
            </tr>
            <tr>
              <td><code>groupBasis</code></td>
              <td>How compared groups were formed: <code>assigned-treatment</code>, <code>assigned-strategy</code>, <code>received-treatment</code>, <code>measured-characteristic</code>, <code>observed-outcome</code>, <code>repeated-measurement</code> or <code>single-group</code>.</td>
            </tr>
            <tr>
              <td><code>analysis</code>, <code>analysisSet</code>, <code>unit</code></td>
              <td>Analysis role (<code>primary</code>, <code>co-primary</code>, <code>secondary</code>, <code>exploratory</code>, <code>post-hoc</code>, <code>interim</code>), counted set (such as <code>intention-to-treat</code> or <code>safety</code>) and unit (defaults to <code>patients</code>).</td>
            </tr>
            <tr>
              <td><code>subgroup</code></td>
              <td>Subgroup definition, its own <code>basis</code>, whether it was <code>prespecified</code>, whether it was formed <code>before-randomization</code> or <code>after-randomization</code>, and <code>containedIn</code>.</td>
            </tr>
            <tr>
              <td><code>timeOrigin</code>, <code>followUp</code>, <code>supersedes</code></td>
              <td>When the clock started, follow-up duration, and the ID of an earlier data cut this result replaces.</td>
            </tr>
            <tr>
              <td><code>source</code>, <code>contextHeader</code>, <code>context</code></td>
              <td>Verbatim quote (<code>section</code>, <code>location</code>, <code>text</code>), optional verified table header row, and optional second verbatim span for methods or follow-up numbers.</td>
            </tr>
            <tr>
              <td><code>sourceConflict</code></td>
              <td>Verbatim conflicting text and location when two places in the same paper print different values.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <pre className="cd-code-block">
        <code>
          <DocsJsonCode code={CREATE_X_RESULT_EXAMPLE} />
        </code>
      </pre>

      <h2 id="evidence-link">Evidence link</h2>
      <p>
        <strong>In plain words:</strong> a paper uses its own wording, while a reasoning program needs consistent
        labels. An evidence link bridges the two in two small steps: a <strong>ResultBinding</strong> translates the
        paper result into OnCo's controlled vocabulary, and an <strong>EvidenceLine</strong> attaches it to a claim.
      </p>
      <p>
        Both are defined in <code>src/lib/reasoning/argument-schema.ts</code>. Because the binding is typed, the
        reasoning program can automatically detect when a study's population, arms, endpoint or assay differs from the
        claim it is cited for.
      </p>

      <h3><code>ResultBinding</code> fields</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it maps</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>result</code></td>
              <td>ID of the <code>PaperResult</code> being bound.</td>
            </tr>
            <tr>
              <td><code>population</code></td>
              <td>Typed <code>Situation</code> (or a union of situations for disjunctive eligibility).</td>
            </tr>
            <tr>
              <td><code>endpoint</code></td>
              <td>Canonical endpoint ID from <code>ENDPOINTS</code>, belonging to a family in <code>ENDPOINT_FAMILY</code> (<code>death</code>, <code>event</code>, <code>response</code>, <code>harm</code>, <code>function</code>, <code>care</code> or <code>detection</code>).</td>
            </tr>
            <tr>
              <td><code>intervention</code>, <code>comparator</code>, <code>background</code></td>
              <td>Drug IDs or typed non-drug interventions for each arm, plus any shared backbone.</td>
            </tr>
            <tr>
              <td><code>comparatorKind</code>, <code>regimen</code></td>
              <td>Control type (<code>placebo</code>, <code>observation</code>, <code>active</code>, <code>none</code>) and schedule label when both arms use the same drugs.</td>
            </tr>
            <tr>
              <td><code>sourceInterval</code>, <code>assay</code></td>
              <td>Exact numeric cut used by the paper on a thresholded dimension, and the assay that measured a biomarker split.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3><code>EvidenceLine</code> fields</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it records</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>result</code> or <code>quote</code></td>
              <td>Either a bound <code>PaperResult</code> ID or a verbatim guideline or label <code>Quote</code> (<code>label</code>, <code>url</code>, <code>text</code>, <code>checkedOn</code>). Exactly one is required.</td>
            </tr>
            <tr>
              <td><code>direction</code></td>
              <td>Whether the line <code>supports</code> or <code>disputes</code> the claim.</td>
            </tr>
            <tr>
              <td><code>inference</code></td>
              <td>Design-level inference type, such as <code>randomized-comparison</code>, <code>randomized-subgroup</code> or <code>observational-comparison</code>.</td>
            </tr>
            <tr>
              <td><code>applicability</code></td>
              <td>Map of gap keys (such as <code>clinicalStage</code>, <code>phase</code>, <code>endpoint</code> or <code>assay</code>) to plain-language notes explaining every departure from the claim. A missing note fails validation.</td>
            </tr>
            <tr>
              <td><code>overlapNote</code></td>
              <td>What this line adds when its cohort shares patients with another line on the same claim.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="claim">Claim, assumption and defeater</h2>
      <p>
        <strong>In plain words:</strong> a claim is one clear, checkable sentence about a treatment or outcome in a
        defined patient situation. Every number in that sentence must come from a cited result, quotation, premise or search.
      </p>
      <p>
        Defined in <code>src/lib/reasoning/argument-schema.ts</code>. Claims can build on earlier claims through{" "}
        <code>premises</code> (without cycles). When a claim carries an estimate from one group of patients to another,
        it states each bridge as a typed <code>Assumption</code>. Any challenge to a claim, result or assumption is
        stored as a <code>Defeater</code> so disagreements stay visible.
      </p>

      <h3><code>ClaimSchema</code> fields</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it holds</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>id</code>, <code>statement</code></td>
              <td>Claim ID and the one-sentence proposition.</td>
            </tr>
            <tr>
              <td><code>kind</code></td>
              <td><code>effect</code>, <code>prognosis</code>, <code>rate</code>, <code>safety</code>, <code>absence</code>, <code>practice</code> or <code>translation</code>.</td>
            </tr>
            <tr>
              <td><code>situation</code></td>
              <td>Typed patient <code>Situation</code> (cancer, stage, biomarkers, prior therapy, phase and related dimensions).</td>
            </tr>
            <tr>
              <td><code>outcome</code></td>
              <td>Optional canonical <code>endpoint</code> and <code>timeOrigin</code>.</td>
            </tr>
            <tr>
              <td><code>intervention</code>, <code>comparator</code>, <code>regimen</code>, <code>assay</code></td>
              <td>What is being given or compared, plus schedule or biomarker assay when relevant.</td>
            </tr>
            <tr>
              <td><code>evidence</code></td>
              <td>Array of <code>EvidenceLine</code> links supporting or disputing the claim.</td>
            </tr>
            <tr>
              <td><code>premises</code></td>
              <td>Acyclic list of claim IDs this claim rests on.</td>
            </tr>
            <tr>
              <td><code>assumptions</code></td>
              <td>Typed <code>AssumptionSchema</code> entries bridging differences from <code>premises</code>: <code>id</code>, <code>kind</code> (such as <code>effect-homogeneity</code>, <code>baseline-exchangeability</code>, <code>endpoint-equivalence</code>), <code>statement</code>, <code>from</code>, <code>bridges</code>, <code>carries</code> (scale carried), <code>failsTo</code> (fallback if false), <code>warrant</code> and <code>untestedPer</code>.</td>
            </tr>
            <tr>
              <td><code>decisionGates</code></td>
              <td>Optional <code>DecisionGateSchema</code> entries naming pivotal protocol or situation conditions that can reverse a decision branch.</td>
            </tr>
            <tr>
              <td><code>searches</code>, <code>challenge</code></td>
              <td>Dated registry or PubMed searches (<code>SearchSchema</code>, required when <code>kind</code> is <code>absence</code>) and optional refutation search records (<code>ChallengeSchema</code>).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3><code>DefeaterSchema</code> (objections)</h3>
      <p>
        A defeater records a concrete reason to doubt or qualify a claim, a result or a typed assumption:
      </p>
      <ul>
        <li>
          <code>target</code>: points to <code>{"{ claim }"}</code>, <code>{"{ result }"}</code>,{" "}
          <code>{"{ claim, result }"}</code> or <code>{"{ claim, assumption }"}</code>.
        </li>
        <li>
          <code>kind</code>: <code>rebutting</code> (evidence for the opposite), <code>undermining</code> (questions
          the underlying result) or <code>undercutting</code> (breaks the step from evidence to claim).
        </li>
        <li>
          <code>statement</code> and <code>basis</code>: plain-language objection backed by a <code>result</code>, a{" "}
          <code>claim</code> or a verbatim <code>quote</code>.
        </li>
        <li>
          <code>status</code> and <code>resolution</code>: <code>open</code> (unanswered), <code>residual</code>{" "}
          (accepted and stated) or <code>resolved</code> (must include a <code>resolution</code> with its own basis).
        </li>
      </ul>

      <h2 id="decision-aid">Decision model</h2>
      <p>
        <strong>In plain words:</strong> a <code>DecisionModel</code> is a structured list of treatment options for one
        clinical choice, with eligibility rules, supporting and opposing claims, and sequencing constraints read by the
        reasoning kernel, proof bundles, Lean certificates and evaluations. (Interactive browser decision aids /{" "}
        <code>DecisionTool</code> were removed from this fork on 27 December 2026.)
      </p>
      <p>
        If a required patient fact is missing, the model never guesses "no". It returns <code>undetermined</code> and
        lists the exact question or test that would settle it.
      </p>

      <h3><code>DecisionModel</code> and <code>DecisionOption</code> (<code>src/lib/reasoning/decision-schema.ts</code>)</h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it defines</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>id</code>, <code>title</code>, <code>situation</code></td>
              <td>Model identifier, title and the overall clinical situation it addresses.</td>
            </tr>
            <tr>
              <td><code>options[].id</code>, <code>label</code>, <code>intervention</code></td>
              <td>Each clinical choice, its readable label and what it gives.</td>
            </tr>
            <tr>
              <td><code>options[].appliesTo</code></td>
              <td>One <code>Situation</code> or a union of situations for which the option is eligible.</td>
            </tr>
            <tr>
              <td><code>options[].argumentsFor</code>, <code>argumentsAgainst</code></td>
              <td>Lists of <code>{"{ claim, summary }"}</code> entries weighing for or against the option, with optional <code>requireClaimMatch</code> and <code>scopeNote</code>.</td>
            </tr>
            <tr>
              <td><code>options[].uncertainties</code></td>
              <td>IDs of absence claims naming questions no trial has answered yet for this option.</td>
            </tr>
            <tr>
              <td><code>options[].requiresPrior</code>, <code>requiresPriorClass</code>, <code>excludesPriorOutcome</code></td>
              <td>Prior drugs, drug classes or treatment outcomes required before or ruled out by this option.</td>
            </tr>
            <tr>
              <td><code>options[].conflictsWith</code>, <code>atomicCriteria</code>, <code>coAdministered</code></td>
              <td>Options that cannot be combined without untested sequencing, atomic lab or pathology criteria, and protocol chemotherapy backbones read by safety gates.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Archived compiled browser aid (<code>src/lib/decision-tool-core.ts</code>, removed 27 Dec 2026)</h3>
      <ul>
        <li>
          <code>ToolInput</code> and <code>ToolOption</code>: the questions shown to the reader and their selectable
          answers.
        </li>
        <li>
          <code>ToolCard</code>: each resulting card carries an <code>id</code>, <code>title</code>, visual{" "}
          <code>tone</code> (<code>surgery</code>, <code>watch</code>, <code>stop</code>, <code>discuss</code>,{" "}
          <code>refer</code>, <code>info</code>), clinical <code>action</code>, verbatim <code>quotes</code>, plain{" "}
          <code>meaning</code>, suggested <code>questions</code> for the care team and explanatory <code>links</code>.
        </li>
        <li>
          <code>EligibilityProgram</code>: a compact factorised table of branch strings using three codes per answer:{" "}
          <code>m</code> (inside the branch), <code>d</code> (disqualifies) and <code>o</code> (leaves the dimension
          open). The browser evaluates <code>applies</code>, <code>ineligible</code> or <code>undetermined</code> with
          zero access to the full graph.
        </li>
        <li>
          <code>Consumer</code> and <code>ModelInput</code> (<code>argument-schema.ts</code>): record which claims each card and
          number rests on; a number with no claim is marked <code>judgment</code> or <code>unsourced</code>, including composed estimates (<code>CompositionSchema</code>).
        </li>
      </ul>

      <h2 id="edition">Edition</h2>
      <p>
        <strong>In plain words:</strong> an edition is a sealed, numbered snapshot of the entire OnCo dataset. Convex
        holds the live content, and Git pins the exact snapshot that builds, tests and releases read.
      </p>
      <p>
        When you run <code>bun run convex:materialize</code> (or <code>npm run convex:materialize</code>), OnCo reads{" "}
        <code>convex-edition.lock.json</code>, fetches only the changed records into <code>.convex-edition/</code> and
        verifies every SHA-256 hash. Subsequent builds and tests read that local cache with zero network requests.
      </p>

      <h3>Fields in <code>convex-edition.lock.json</code></h3>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>What it pins</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>seq</code></td>
              <td>Monotonically increasing edition number.</td>
            </tr>
            <tr>
              <td><code>manifestSha256</code>, <code>contentSha256</code></td>
              <td>Cryptographic hashes verifying the manifest and full dataset content.</td>
            </tr>
            <tr>
              <td><code>rows</code>, <code>bytes</code></td>
              <td>Total row count and byte size of the edition bundle.</td>
            </tr>
            <tr>
              <td><code>kinds</code></td>
              <td>Row counts per dataset kind: <code>entity</code>, <code>paper-result</code>, <code>claim</code>, <code>binding</code>, <code>defeater</code>, <code>cohort</code>, <code>cohort-protocol</code>, <code>decision-model</code>, <code>model-input</code>, <code>consumer</code> and <code>slice</code>.</td>
            </tr>
            <tr>
              <td><code>sourceCommit</code>, <code>cutAt</code></td>
              <td>Git commit and UTC timestamp when the edition was cut.</td>
            </tr>
            <tr>
              <td><code>artifacts</code></td>
              <td>SHA-256 hashes for the materialised JSON artifacts (<code>entities.json</code>, <code>paper-results.json</code>, <code>graph.json</code>).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="constant-catalogues">Constant catalogues</h2>
      <p>
        The main controlled vocabularies are enumerated with counts on its own reference sub-page:
      </p>
      <div className="cd-table">
        <table>
          <thead>
            <tr>
              <th>Sub-page</th>
              <th>What it enumerates</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><a href="/docs/schema/entities">Records and entities</a></td>
              <td>{ENTITY_ENUMS.length} constant sets (entity kinds, statuses, relationship arrays, target roles, care protocol domains).</td>
            </tr>
            <tr>
              <td><a href="/docs/schema/populations">Populations, cohorts and subgroups</a></td>
              <td>{POPULATION_ENUMS.length} population/cohort constant sets plus all {SITUATION_DIMENSIONS.length} Situation dimensions.</td>
            </tr>
            <tr>
              <td><a href="/docs/schema/results-and-endpoints">Paper results and endpoints</a></td>
              <td>{RESULT_ENUMS.length} result constant sets ({RESULT_ENUMS.find(g => g.id === "paper-result-kinds")?.values.length} result kinds, time origins, interval scales) plus {Object.values(ENDPOINTS_BY_FAMILY).reduce((n, xs) => n + xs.length, 0)} canonical endpoints across {Object.keys(ENDPOINTS_BY_FAMILY).length} families.</td>
            </tr>
            <tr>
              <td><a href="/docs/schema/claims-and-reasoning">Claims, assumptions and decisions</a></td>
              <td>{REASONING_ENUMS.length} constant sets (claim kinds, inferences, transfer kinds, defeaters, composition codes and card tones/actions).</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
