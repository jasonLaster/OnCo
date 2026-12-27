import { Fragment, useState, type ReactNode } from "react";
import { ArrowRight, Code2, Cpu, ExternalLink, Layers, ShieldAlert } from "lucide-react";
import {
  CERTAINTY_TIERS,
  COMPILER_STEPS,
  DOCS_COMMIT,
  DOCS_MEASURED_AT,
  DOC_VALUE_REFS,
  GRADE_CLAIM_PSEUDOCODE,
  KERNEL_MODULES,
  PACIFIC_QUESTIONS,
  RUN_PROGRAM_PSEUDOCODE,
  WALKTHROUGH_DATA,
  docsBlobUrl,
  type CodeSourceLink,
} from "./docsData";
import { DocsJsonCode, DocsRefLink } from "./DocsJsonCode";

const PY_KEYWORDS = new Set([
  "def",
  "for",
  "in",
  "if",
  "else",
  "elif",
  "return",
  "not",
  "and",
  "or",
  "True",
  "False",
  "None",
]);

const PY_TOKEN_RE =
  /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b-?\d+(?:\.\d+)?\b)|\b(def|for|in|if|else|elif|return|not|and|or)\b|\b(True|False|None)\b/g;

const FLAT_PACIFIC_CELLS = PACIFIC_QUESTIONS.flatMap(q =>
  q.options.map((opt, idx) => ({
    key: `${q.id}-${opt.value}`,
    idx: q.offset + idx,
    code: opt.code,
  })),
);

function DocLink({ href, children }: { href: string; children: ReactNode }) {
  const external = /^https?:/.test(href);
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
      {external && <ExternalLink size={13} aria-hidden="true" />}
    </a>
  );
}

function HighlightedQuote({ text, numbers }: { text: string; numbers: readonly string[] }) {
  const escaped = numbers.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "g"));
  const numSet = new Set(numbers);
  let cursor = 0;
  return (
    <>
      {parts.map(part => {
        const key = `${cursor}-${part.slice(0, 12)}`;
        cursor += part.length;
        return numSet.has(part) ? <mark key={key}>{part}</mark> : <span key={key}>{part}</span>;
      })}
    </>
  );
}

function CodeRecordCard({
  title,
  code,
  sources,
}: {
  title: string;
  code: string;
  sources?: readonly CodeSourceLink[];
}) {
  return (
    <div className="ca-code-wrap">
      <div className="ca-code-head">
        <span>{title}</span>
        {sources && sources.length > 0 && (
          <span className="ca-code-sources">
            {sources.map(src => (
              <DocLink key={src.label} href={src.href}>
                <code>{src.label}</code>
              </DocLink>
            ))}
          </span>
        )}
      </div>
      <pre>
        <code>
          <DocsJsonCode code={code} valueRefs={DOC_VALUE_REFS} />
        </code>
      </pre>
    </div>
  );
}

function PythonCode({ code }: { code: string }) {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of code.matchAll(PY_TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > cursor) nodes.push(code.slice(cursor, idx));
    const [full, comment, str, num, kw, boolLit] = match;
    if (comment) {
      nodes.push(
        <span key={idx} className="jh-comment">
          {full}
        </span>,
      );
    } else if (str) {
      nodes.push(
        <span key={idx} className="jh-str">
          {full}
        </span>,
      );
    } else if (num) {
      nodes.push(
        <span key={idx} className="jh-num">
          {full}
        </span>,
      );
    } else if (kw) {
      nodes.push(
        <span key={idx} className={PY_KEYWORDS.has(kw) ? "jh-key" : "jh-bool"}>
          {full}
        </span>,
      );
    } else if (boolLit) {
      nodes.push(
        <span key={idx} className="jh-bool">
          {full}
        </span>,
      );
    }
    cursor = idx + full.length;
  }
  if (cursor < code.length) nodes.push(code.slice(cursor));
  return <Fragment>{nodes}</Fragment>;
}

function PseudocodeCard({ title, code }: { title: string; code: string }) {
  return (
    <div className="ca-pseudo-wrap">
      <div className="ca-pseudo-head">
        <Code2 size={14} aria-hidden="true" />
        <span>{title}</span>
      </div>
      <pre>
        <code>
          <PythonCode code={code} />
        </code>
      </pre>
    </div>
  );
}

function RefToken({ id, children }: { id: string; children?: ReactNode }) {
  const refData = DOC_VALUE_REFS[id];
  if (!refData) {
    return <code>{children ?? id}</code>;
  }
  return <DocsRefLink refData={refData}>{children ?? <code>{id}</code>}</DocsRefLink>;
}

function ChapterTag({
  tone,
  children,
}: {
  tone: "teal" | "accent" | "violet" | "amber" | "rose";
  children: ReactNode;
}) {
  return (
    <div className="ca-chapter-tag" data-tone={tone}>
      {children}
    </div>
  );
}

export function KernelArchitectureSection() {
  const [selectedId, setSelectedId] = useState("reasoner");
  const active = KERNEL_MODULES.find(m => m.id === selectedId) ?? KERNEL_MODULES[0]!;

  return (
    <section id="reasoning-kernel" className="ca-subpage-visual">
      <div className="ca-viz" aria-label="Reasoning kernel module architecture">
        <div className="ca-viz-head">
          <span className="ca-viz-title">
            <Cpu size={16} aria-hidden="true" />
            Reasoning kernel modules (deterministic · no LLM · no numeric belief probabilities)
          </span>
          <span className="ca-viz-meta">Select a module to inspect</span>
        </div>

        <div className="ca-kernel-layers">
          {(
            [
              { key: "read", title: "1. Read & detect" },
              { key: "evaluate", title: "2. Grade & compare" },
              { key: "guard", title: "3. Safety & project" },
            ] as const
          ).map(col => (
            <div key={col.key} className="ca-kernel-col">
              <div className="ca-kernel-col-head">{col.title}</div>
              {KERNEL_MODULES.filter(m => m.layer === col.key).map(mod => (
                <button
                  key={mod.id}
                  type="button"
                  className="ca-mod-btn"
                  aria-pressed={mod.id === active.id}
                  onClick={() => setSelectedId(mod.id)}
                >
                  <strong>{mod.name}</strong>
                  <code>{mod.file}</code>
                  <span>{mod.stat}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="ca-mod-detail" aria-live="polite">
          <div className="ca-mod-detail-head">
            <strong>{active.name}</strong>
            <DocLink href={active.href}>
              <code>src/lib/reasoning/{active.file}</code>
            </DocLink>
          </div>
          <p>{active.role}</p>
          <div className="ca-mod-exports">
            <span className="ca-links-label">Key exports:</span>
            {active.keyExports.map(exp => (
              <code key={exp}>{exp}</code>
            ))}
          </div>
          <div className="ca-mod-inv">
            <ShieldAlert size={15} aria-hidden="true" />
            <span>
              <strong>Invariant:</strong> {active.invariant}
            </span>
          </div>
        </div>

        <div className="ca-tiers-box">
          <div className="ca-tiers-head">
            <strong>
              Measured certainty grades across all 26,879 claims (commit {DOCS_MEASURED_AT})
            </strong>
            <span>4,825 option pairs: 171 head-to-head (3.5%) · 4,654 incomparable (96.5%)</span>
          </div>
          <div className="ca-bar" aria-hidden="true">
            {CERTAINTY_TIERS.map(tier => (
              <span key={tier.id} data-tone={tier.tone} style={{ flexGrow: tier.count }} />
            ))}
          </div>
          <ul className="ca-tier-legend">
            {CERTAINTY_TIERS.map(tier => (
              <li key={tier.id} data-tone={tier.tone}>
                <span className="ca-legend-name">
                  <span className="ca-swatch" />
                  {tier.label}
                </span>
                <span className="ca-legend-val">
                  {tier.count.toLocaleString("en-US")} ({tier.pct}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function CompilerArchitectureSection() {
  const [answers, setAnswers] = useState<Record<"surgery" | "treatment" | "driver" | "pdl1", string>>({
    surgery: "no",
    treatment: "together",
    driver: "neither",
    pdl1: "unknown",
  });

  const selections = PACIFIC_QUESTIONS.map(q => {
    const idx = q.options.findIndex(opt => opt.value === answers[q.id]);
    const safeIdx = idx >= 0 ? idx : 0;
    return {
      question: q,
      option: q.options[safeIdx]!,
      flatIndex: q.offset + safeIdx,
    };
  });

  const activeIndices = new Set(selections.map(s => s.flatIndex));
  const disqualifying = selections.filter(s => s.option.code === "d");
  const openItems = selections.filter(s => s.option.code === "o");

  const verdict =
    disqualifying.length > 0
      ? {
          state: "ineligible",
          tone: "rose",
          detail: `Contradicted by ${disqualifying
            .map(s => `${s.question.label}: "${s.option.label}" (d)`)
            .join("; ")}.`,
        }
      : openItems.length > 0
        ? {
            state: "undetermined",
            tone: "amber",
            detail: `Still waiting on ${openItems
              .map(s => `${s.question.label} (o)`)
              .join(", ")} — never guesses applies or ineligible.`,
          }
        : {
            state: "applies",
            tone: "teal",
            detail:
              "Every selected answer maps to m (inside branch) — matches the compiler's verified reachability witness.",
          };

  return (
    <section id="decision-compiler" className="ca-subpage-visual">
      <div
        className="ca-viz"
        aria-label="Decision compiler pipeline and interactive EligibilityProgram evaluator"
      >
        <div className="ca-viz-head">
          <span className="ca-viz-title">
            <Layers size={16} aria-hidden="true" />
            Archived decision compiler (commit {DOCS_COMMIT}): 77 models → 76 compiled aids (removed 27 Dec 2026)
          </span>
          <span className="ca-viz-meta">
            Historical snapshot: 943 cards · 2,571 quotes · 0 browser graph imports
          </span>
        </div>

        <div className="ca-comp-steps">
          {COMPILER_STEPS.map(step => (
            <div key={step.title} className="ca-comp-step">
              <strong>{step.title}</strong>
              <span className="ca-comp-stat">{step.stat}</span>
              <p>{step.detail}</p>
            </div>
          ))}
        </div>

        <div className="ca-eval">
          <div className="ca-eval-head">
            <strong>
              Interactive demo of retired browser program: <code>siii-pacific</code> in{" "}
              <code>nsclc-stage3-decision</code>
            </strong>
            <div className="ca-presets">
              <button
                type="button"
                onClick={() =>
                  setAnswers({
                    surgery: "no",
                    treatment: "together",
                    driver: "neither",
                    pdl1: "unknown",
                  })
                }
              >
                PD-L1 unknown (undetermined)
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnswers({
                    surgery: "no",
                    treatment: "together",
                    driver: "neither",
                    pdl1: "high",
                  })
                }
              >
                Witness (applies)
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnswers({
                    surgery: "no",
                    treatment: "together",
                    driver: "egfr",
                    pdl1: "high",
                  })
                }
              >
                EGFR+ (ineligible)
              </button>
            </div>
          </div>

          <div
            className="ca-rel-strip"
            aria-label="Compiled m, d, o eligibility character string for siii-pacific"
          >
            <span className="ca-rel-prefix">rel:</span>
            {FLAT_PACIFIC_CELLS.map(cell => (
              <span
                key={cell.key}
                className="ca-rel-char"
                data-code={cell.code}
                data-active={activeIndices.has(cell.idx)}
                title={`Index ${cell.idx}: ${
                  cell.code === "m"
                    ? "m (inside branch)"
                    : cell.code === "d"
                      ? "d (contradicts branch)"
                      : "o (leaves dimension open)"
                }`}
              >
                {cell.code}
              </span>
            ))}
          </div>

          <div className="ca-q-grid">
            {PACIFIC_QUESTIONS.map(q => (
              <div key={q.id} className="ca-q-card">
                <fieldset>
                  <legend>{q.label}</legend>
                  <div className="ca-q-opts">
                    {q.options.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        className="ca-q-opt"
                        aria-pressed={answers[q.id] === opt.value}
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt.value }))}
                      >
                        <span>{opt.label}</span>
                        <span className="ca-q-code" data-code={opt.code}>
                          {opt.code}
                        </span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            ))}
          </div>

          <div className="ca-eval-verdict" data-tone={verdict.tone} aria-live="polite">
            <strong>runProgram → {verdict.state}</strong>
            <span>{verdict.detail}</span>
          </div>
        </div>

        <div className="ca-safety-strip">
          <span>
            <strong>Compiled safety rules:</strong> 198 declarative rules in{" "}
            <DocLink href={docsBlobUrl("src/lib/reasoning/safety-rules-compiled.ts")}>
              <code>safety-rules-compiled.ts</code>
            </DocLink>{" "}
            (106 warning · 75 hold · 17 contraindicated across 7 families, SHA-256 pinned in{" "}
            <DocLink href={docsBlobUrl("src/lib/reasoning/proof-v2.ts")}>
              the release manifest helper
            </DocLink>
            ).
          </span>
        </div>
      </div>
    </section>
  );
}

export function ArchitectureWalkthrough() {
  const {
    quote,
    paperResult,
    resultBinding,
    directClaim,
    translationClaim,
    defeater,
    decisionOption,
    kernel,
    compiler,
  } = WALKTHROUGH_DATA;

  return (
    <>
      <p>
        OnCo turns published clinical papers into checkable claims, defeaters, and evaluated
        decision models where every figure traces back to the exact sentence it was read from.
        Rather than asking a language model to summarize trials on the fly, OnCo moves evidence
        through four active, checkable stages (Stage 5 below is an archived design note from commit{" "}
        <code>{DOCS_COMMIT}</code>).
      </p>

      <h2 id="the-five-parts">The five parts</h2>
      <p>
        Each stage reads the typed output of the one before it, enforces its own invariants, and
        hands off a clean record:
      </p>
      <ol>
        <li>
          <strong>
            <DocLink href="/docs/ingestion">Ingestion</DocLink>
          </strong>{" "}
          — Reads published papers and locks every extracted number to a verbatim quote in the
          source text, verified against an independent refetch.
        </li>
        <li>
          <strong>
            <DocLink href="/docs/argument-graph">Evidence IR</DocLink>
          </strong>{" "}
          — Turns each quoted measurement into a typed <code>PaperResult</code>, maps it into
          OnCo’s controlled clinical vocabulary with a <code>ResultBinding</code>, and tracks cohort
          nesting without guessing unstated details.
        </li>
        <li>
          <strong>
            <DocLink href="/docs/argument-graph">Argument graph</DocLink>
          </strong>{" "}
          — Connects trials into direct and translation claims, spells out clinical leaps as typed
          assumptions, attaches open objections (defeaters), and wires options into decision models.
        </li>
        <li>
          <strong>
            <DocLink href="/docs/kernel">Reasoning kernel</DocLink>
          </strong>{" "}
          — Runs deterministic TypeScript rules (no LLM, no made-up belief probabilities) to grade
          GRADE certainty, track contested assumptions, evaluate three-valued eligibility, and check
          separate safety gates.
        </li>
        <li>
          <strong>
            <DocLink href="/docs/compiler">Decision compiler (archived)</DocLink>
          </strong>{" "}
          — Removed from this fork on 27 December 2026. Previously lowered a decision model and its
          projected claims at build time into a compact browser program with zero graph imports,
          verifying every quote verbatim and proving every card reachable.
        </li>
      </ol>
      <p>
        Below is a single end-to-end walkthrough of how those five parts work on a real clinical
        question — one concept and one real JSON record at a time. Hover or focus any dashed link,
        in the text or inside the JSON, to inspect where it lives in OnCo{" "}
        <code>{DOCS_COMMIT}</code>.
      </p>

      <h2 id="walkthrough">Walkthrough: the question and the papers</h2>
      <p>
        Start with the kind of question a patient and oncologist actually face in clinic. Someone
        with Stage II or III triple-negative breast cancer (TNBC) finishes modern pre-surgery
        chemotherapy <em>plus</em> immunotherapy (pembrolizumab, the KEYNOTE-522 schedule). At
        surgery, some invasive cancer is still left behind — residual disease — and germline testing
        finds no inherited <em>BRCA</em> variant. The practical question is direct: should they add
        oral <strong>capecitabine</strong> after surgery?
      </p>
      <p>
        To answer that honestly, you cannot lean on a single paper. You have to pull a shelf of very
        different studies and reconcile them:
      </p>
      <ul className="ca-prose-list">
        <li>
          <strong>CREATE-X</strong> (Masuda et al., <em>N Engl J Med</em> 2017) — the landmark
          randomized trial where adjuvant capecitabine lowered the risk of death in patients with
          residual triple-negative disease. The catch: it enrolled between 2007 and 2015, before
          neoadjuvant immunotherapy existed.
        </li>
        <li>
          <strong>SYSUCC-001</strong> and <strong>GEICAM/CIBOMA</strong> — two other
          pre-immunotherapy randomized trials of adjuvant capecitabine in early TNBC, pointing in
          different directions (SYSUCC-001 positive for disease-free survival with a borderline
          10-year overall survival HR of <code>0.67</code>, 95% CI <code>0.45–1.01</code>;
          GEICAM/CIBOMA overall negative, OS HR <code>0.92</code>, 95% CI <code>0.66–1.28</code>).
        </li>
        <li>
          <strong>Retrospective cohorts and trial registries</strong> — four observational series
          (Strahan, Ma/Henan, Tavares, Graciano) with mixed survival estimates, plus dated PubMed
          and ClinicalTrials.gov searches showing that no randomized trial has yet tested
          capecitabine <em>after</em> neoadjuvant pembrolizumab.
        </li>
      </ul>
      <p>
        A free-text summary tends to blur those papers together and quietly gloss over the era gap.
        Watch what happens when OnCo walks one sentence from CREATE-X all the way through its
        pipeline, keeping every seam visible.
      </p>

      <ChapterTag tone="teal">Stage 1 · Ingestion</ChapterTag>
      <h2 id="from-quote-to-paper-result">From a quote to a PaperResult</h2>
      <h3 id="source-span">Pulling and verifying the verbatim span</h3>
      <p>
        Before OnCo trusts a single number, it pins down the exact sentence the number came from.
        For CREATE-X, the extraction reads the abstract of Masuda et al., <em>N Engl J Med</em> 2017
        (<code>PMID 28564564</code>, <code>DOI 10.1056/NEJMoa1612645</code>), and locks the sentence
        verbatim:
      </p>

      <div className="ca-quote-box">
        <div className="ca-quote-meta">
          <span>
            <strong>{quote.citation}</strong> · {quote.sectionLabel}
          </span>
          <span className="ca-quote-tags">
            {quote.identifiers.map(id => (
              <code key={id}>{id}</code>
            ))}
          </span>
        </div>
        <blockquote>
          “<HighlightedQuote text={quote.text} numbers={quote.verifiedNumbers} />”
        </blockquote>
        <div className="ca-quote-note">
          <RefToken id="check-results.ts" /> verifies that every extracted number (<code>0.52</code>
          , <code>0.30</code>, <code>0.90</code>) appears verbatim in <code>source.text</code>{" "}
          before the record can merge.
        </div>
      </div>

      <p>
        Just as important is what OnCo refuses to invent. That abstract sentence never says when
        survival follow-up began, never states how many patients were in the triple-negative
        subgroup, and never says whether the subgroup was prespecified. Instead of filling in a
        plausible guess, OnCo records those gaps explicitly.
      </p>

      <h3 id="paper-result">Turning the quote into a PaperResult</h3>
      <p>
        Next, that verified sentence becomes a{" "}
        <strong>
          <code>PaperResult</code>
        </strong>{" "}
        — one immutable, typed JSON row per reported estimate. Notice how closely a{" "}
        <code>PaperResult</code> stays to the paper’s own words: it carries the paper’s free-text{" "}
        <code>endpoint</code> (<code>&quot;Overall survival&quot;</code>), free-text{" "}
        <code>population</code>, comparison arm names, exact hazard ratio and 95% confidence
        interval, subgroup nesting (<code>containedIn:</code> <RefToken id="create-x-itt" />
        ), <code>timeOrigin:</code> <RefToken id="not-stated" />, and the verbatim{" "}
        <code>source</code> span itself.
      </p>
      <CodeRecordCard
        title={paperResult.title}
        code={paperResult.code}
        sources={paperResult.sources}
      />

      <ChapterTag tone="accent">Stage 2 · Evidence IR</ChapterTag>
      <h2 id="mapping-with-result-binding">Mapping it with a ResultBinding</h2>
      <p>
        A <code>PaperResult</code> records what one paper literally said, but free-text strings like{" "}
        <code>&quot;Patients with triple-negative residual invasive breast cancer...&quot;</code>{" "}
        cannot be compared mechanically across dozens of trials. To make CREATE-X computable
        alongside SYSUCC-001 and GEICAM/CIBOMA, OnCo creates a separate{" "}
        <strong>
          <code>ResultBinding</code>
        </strong>{" "}
        that maps <RefToken id="create-x-os-hr-tnbc" /> into OnCo’s controlled 373-dimension
        clinical vocabulary (<code>Situation</code>).
      </p>

      <div className="ca-contrast">
        <div className="ca-contrast-col">
          <strong>PaperResult — what the paper reported</strong>
          <ul>
            <li>
              Stays in the paper’s own wording (free-text endpoint, arm labels, and population
              description).
            </li>
            <li>
              Holds the raw measurement (<code>0.52</code>, 95% CI <code>0.30–0.90</code>), subgroup
              metadata, and verbatim quote.
            </li>
            <li>Immutable extraction fact: one row per reported figure in the paper.</li>
          </ul>
        </div>
        <div className="ca-contrast-col">
          <strong>ResultBinding — what it means in OnCo’s vocabulary</strong>
          <ul>
            <li>
              Translates into typed IDs (<code>endpoint:</code> <RefToken id="overall-survival" />,{" "}
              <code>intervention:</code> [<RefToken id="capecitabine" />],{" "}
              <code>comparatorKind: &quot;observation&quot;</code>).
            </li>
            <li>
              Can incorporate registry facts outside the quote — here, CREATE-X enrolled 2007–2015
              (UMIN000000843), so <code>neoadjuvantImmunotherapy: [&quot;not-given&quot;]</code>.
            </li>
            <li>
              Leaves unstated dimensions open (notice <code>clinicalStage</code> and{" "}
              <code>germlineBrca</code> are omitted, never guessed).
            </li>
          </ul>
        </div>
      </div>

      <p>
        Here is the exact <code>ResultBinding</code> for <RefToken id="create-x-os-hr-tnbc" />.
        Because <code>clinicalStage</code> is omitted here, any claim that asks specifically about
        Stage II–III disease will automatically detect that CREATE-X’s abstract did not restrict
        stage:
      </p>
      <CodeRecordCard
        title={resultBinding.title}
        code={resultBinding.code}
        sources={resultBinding.sources}
      />

      <p>
        Alongside the binding, OnCo tracks who was studied through a{" "}
        <DocLink href={docsBlobUrl("src/data/reasoning/tnbc-residual/cohorts.json", "L98-L109")}>
          <code>Cohort</code>
        </DocLink>{" "}
        hierarchy: <RefToken id="create-x-tnbc" /> nests inside the parent intention-to-treat cohort{" "}
        <RefToken id="create-x-itt" /> (<code>n = 910</code>, <code>trial: &quot;create-x&quot;</code>
        ). Nesting does two quiet jobs: it stops the engine from counting two results from the same
        trial as independent confirmation, and it lets the subgroup inherit CREATE-X’s quoted
        protocol enrolment bounds (ECOG ≤ 1, age 20–74, CrCl &gt; 50 mL/min, no distant metastases).
      </p>

      <ChapterTag tone="violet">Stage 3 · Argument graph</ChapterTag>
      <h2 id="building-the-argument-graph">Claims, assumptions, and defeaters</h2>
      <p>
        A bound result is still just one measurement from one trial. Clinical reasoning requires
        weighing multiple studies, separating what trials directly measured from what we extrapolate
        to today’s patients, and recording explicit objections. In OnCo’s argument graph, those are
        distinct, typed records.
      </p>

      <h3 id="direct-claim">First, a direct claim for what the trials actually measured</h3>
      <p>
        We start with a <strong>direct effect claim</strong> (<code>kind: &quot;effect&quot;</code>)
        scoped strictly to the population the randomized trials actually enrolled: residual Stage
        II–III TNBC with <code>neoadjuvantImmunotherapy: [&quot;not-given&quot;]</code>. Rather than
        cherry-picking CREATE-X alone, the claim places supporting randomized lines (CREATE-X and
        SYSUCC-001) right beside the disputing trial (GEICAM/CIBOMA).
      </p>
      <p>
        Notice the <code>applicability</code> object on each evidence line. Whenever a bound result
        leaves a dimension open or differs from the claim’s target situation (for example, CREATE-X
        leaving <code>clinicalStage</code> open, or SYSUCC-001 and GEICAM/CIBOMA enrolling mostly
        after upfront surgery), OnCo’s graph gates fail the build unless the author explains that
        gap explicitly:
      </p>
      <CodeRecordCard
        title={directClaim.title}
        code={directClaim.code}
        sources={directClaim.sources}
      />

      <h3 id="translation-claim">
        Next, a translation claim to bridge into the immunotherapy era
      </h3>
      <p>
        That direct claim answers a chemotherapy-only question, but our patient <em>did</em> receive
        neoadjuvant pembrolizumab (<code>neoadjuvantImmunotherapy: [&quot;given&quot;]</code>). OnCo
        will not silently reuse a pre-immunotherapy claim for a post-immunotherapy patient. To cross
        that boundary, we write a <strong>translation claim</strong> (
        <code>kind: &quot;translation&quot;</code>).
      </p>
      <p>
        A translation claim names its <code>premises</code> — here, our direct overall-survival
        claim (<RefToken id="capecitabine-os-residual-tnbc-without-io" />), its companion
        disease-free-survival claim (<RefToken id="capecitabine-dfs-residual-tnbc-without-io" />),
        and a dated <strong>absence claim</strong> (
        <RefToken id="no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab" />) built from
        PubMed and ClinicalTrials.gov searches — and then declares every leap as a{" "}
        <strong>typed transfer assumption</strong>:
      </p>
      <ul className="ca-prose-list">
        <li>
          <RefToken id="ratio-holds-after-io" /> (<RefToken id="effect-homogeneity" />): explicitly
          bridges <code>neoadjuvantImmunotherapy</code>, carries only the{" "}
          <code>relative-effect</code> (never raw survival percentages), and specifies{" "}
          <code>failsTo: &quot;no-effect&quot;</code> if the assumption breaks.
        </li>
        <li>
          <RefToken id="dfs-benefit-points-to-survival" /> (<RefToken id="endpoint-equivalence" />
          ): bridges <code>endpoint</code>, reading the disease-free-survival premise for{" "}
          <code>direction-only</code> rather than copying its magnitude.
        </li>
      </ul>
      <p>
        Four retrospective observational cohorts sit in <code>evidence</code> alongside those
        premises, each noting its own limitation on prior pembrolizumab:
      </p>
      <CodeRecordCard
        title={translationClaim.title}
        code={translationClaim.code}
        sources={translationClaim.sources}
      />

      <h3 id="defeater">Then, a defeater aimed directly at the untested assumption</h3>
      <p>
        Naming an assumption is only half the safeguard; OnCo also records structured reasons to
        doubt it as{" "}
        <strong>
          <code>Defeater</code>
        </strong>{" "}
        records. A defeater has a kind — <code>rebutting</code> (argues the opposite),{" "}
        <code>undermining</code> (challenges a premise or source), or <code>undercutting</code>{" "}
        (weakens the inference link without claiming the opposite) — and a status (<code>open</code>
        , <code>residual</code>, or <code>resolved</code>).
      </p>
      <p>
        Here, <RefToken id="capecitabine-after-io-extrapolation-untested" /> is an <code>open</code>,{" "}
        <RefToken id="undercutting" /> defeater. Look closely at its <code>target</code>: it aims
        surgically at <code>assumption:</code> <RefToken id="ratio-holds-after-io" /> inside our
        translation claim, backed by the dated absence search (
        <RefToken id="no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab" />, which also
        tracks ongoing trials like NCT07869628 and CAPPA / NCT05973864):
      </p>
      <CodeRecordCard title={defeater.title} code={defeater.code} sources={defeater.sources} />

      <h3 id="decision-option">Connecting the claims into a decision option</h3>
      <p>
        Finally, the argument graph wires our direct claims, our translation claim, six opposing
        claims (covering combined capecitabine-pembrolizumab toxicity, subtype disagreement, and
        observational confounding), and our open uncertainty into a single{" "}
        <strong>
          <code>DecisionOption</code>
        </strong>{" "}
        (<RefToken id="opt-tnbc-adjuvant-capecitabine" />) inside the 8-option model{" "}
        <RefToken id="tnbc-residual-adjuvant-decision" />. Across all 28 pairs of options in that
        model (capecitabine, olaparib, continuing or stopping pembrolizumab, radiotherapy timing,
        ctDNA escalation), <strong>0 pairs have a head-to-head randomized trial</strong> — so OnCo
        keeps every pair explicitly incomparable rather than inventing a ranking:
      </p>
      <CodeRecordCard
        title={decisionOption.title}
        code={decisionOption.code}
        sources={decisionOption.sources}
      />

      <ChapterTag tone="amber">Stage 4 · Reasoning kernel</ChapterTag>
      <h2 id="reasoning-kernel">Grading certainty deterministically</h2>
      <p>
        With the argument graph assembled, the <strong>reasoning kernel</strong> reads it like a
        strict referee following a written rulebook — pure deterministic TypeScript, no language
        model, and no made-up numeric probabilities on belief.
      </p>

      <h3 id="grade-direct-claim">Walking the GRADE ledger on the direct claim</h3>
      <p>
        First, <RefToken id="gradeClaim" /> grades our direct claim (
        <RefToken id="capecitabine-os-residual-tnbc-without-io" />). Because it cites randomized
        trials, it starts at <code>high</code>. The kernel then checks each GRADE domain at most
        once — no domain is ever double-counted — and logs every downgrade with its exact cause:
      </p>

      <div className="ca-ledger-box">
        <div className="ca-ledger-head">
          <span>
            GRADE ledger for <RefToken id="capecitabine-os-residual-tnbc-without-io" />
          </span>
          <span className="ca-tier-flow">
            <span className="ca-pill" data-tone="teal">
              start: {kernel.startTier}
            </span>
            <ArrowRight size={14} aria-hidden="true" />
            <span className="ca-pill" data-tone="amber">
              tier: {kernel.finalTier}
            </span>
          </span>
        </div>
        <ol className="ca-ledger-rows">
          {kernel.directLedger.map(row => (
            <li key={`${row.domain}-${row.reason}`}>
              <span className="ca-ledger-domain">{row.domain}</span>
              <span className="ca-ledger-step" data-down={row.steps > 0}>
                {row.steps > 0 ? `−${row.steps}` : "0"}
              </span>
              <span className="ca-ledger-reason">{row.reason}</span>
            </li>
          ))}
        </ol>
      </div>

      <PseudocodeCard
        title="Python pseudocode · how gradeClaim builds a deterministic certainty ledger (reasoner.ts)"
        code={GRADE_CLAIM_PSEUDOCODE}
      />

      <h3 id="project-translation-claim">
        Projecting the translation claim and its contested assumption
      </h3>
      <p>
        Next, <RefToken id="projectClaim" /> and <code>standing</code> evaluate our translation
        claim (<RefToken id="capecitabine-effect-carries-over-after-io" />). Its own four
        observational cohorts start at <RefToken id="low" /> and step down once for{" "}
        <code>indirectness</code> to <RefToken id="very-low" /> (the two extra indirectness
        defeaters on Tavares and Graciano log <code>0</code> steps because indirectness was already
        lowered), and its route through the direct premises also reaches <RefToken id="very-low" />.
      </p>
      <p>
        Crucially, because our open defeater (
        <RefToken id="capecitabine-after-io-extrapolation-untested" />) targets{" "}
        <RefToken id="ratio-holds-after-io" />, the kernel marks that assumption{" "}
        <RefToken id="contested" /> (while <RefToken id="dfs-benefit-points-to-survival" /> remains{" "}
        <RefToken id="unchallenged" />), and rolls up <code>3</code> open doubts and <code>32</code>{" "}
        accepted residual doubts across the claim and its premises. One cached{" "}
        <code>ClaimProjection</code> feeds the reasoning API (<code>api-export.ts</code>), entity
        reasoning views (<code>entity-views.ts</code>), and Convex parity checks so those surfaces
        agree (Ask’s reasoning index reads <code>gradeClaim</code> directly; static record pages and
        the decision compiler were removed in December 2026):
      </p>
      <CodeRecordCard
        title={kernel.projectionTitle}
        code={kernel.projectionCode}
        sources={kernel.projectionSources}
      />

      <p>
        When a patient’s own clinical facts are supplied, the kernel runs two companion passes:
        three-valued <RefToken id="eligibilityOf" /> (which returns <code>applies</code>,{" "}
        <code>ineligible</code>, or <code>undetermined</code> with the exact missing test when a
        fact is unknown — never guessing yes or no) and <code>95</code> label-quoted safety gates
        that warn without altering trial efficacy. Inspect all 8 kernel modules and the 26,879-claim
        GRADE distribution on <DocLink href="/docs/kernel">The reasoning kernel</DocLink>.
      </p>

      <ChapterTag tone="rose">Stage 5 · Decision compiler (archived)</ChapterTag>
      <h2 id="decision-compiler">Archived: compiling into a browser card</h2>
      <p>
        <strong>Archived design note:</strong> Interactive decision aids and{" "}
        <RefToken id="decision-compiler.ts" /> were removed from this fork on 27 December 2026;
        decision models and options remain in the argument graph for the reasoning kernel, proof
        bundles, Lean certificates and evaluations. The walkthrough below preserves the historical
        stage from commit <code>36f4e04d4</code>.
      </p>
      <p>
        A patient’s browser shouldn’t have to download 70,579 paper results or 26,879 claims just to
        answer three questions (<code>response</code>, <code>brca</code>, and <code>pembro</code>).
        At build time, <RefToken id="decision-compiler.ts" /> lowered{" "}
        <RefToken id="tnbc-residual-adjuvant-decision" /> and its cached projections into a
        self-contained <strong>2,323-byte</strong> browser program for{" "}
        <RefToken id="tnbc-after-chemotherapy" /> with <strong>zero graph imports</strong>.
      </p>
      <p>
        Before emitting that JSON, the compiler enforces three strict checks on our{" "}
        <code>capecitabine</code> card:
      </p>
      <ul className="ca-prose-list">
        <li>
          <strong>Zero figure drift</strong> — The older hand-written aid rounded CREATE-X’s
          survival numbers to{" "}
          <em>“about 79 in 100 with capecitabine and 70 in 100 without it.”</em> Because no quote in
          the graph says <code>79</code>, the compiler refuses to build until the wording matches
          CREATE-X’s exact <code>78.8%</code> and <code>70.3%</code>, with the verbatim quote baked
          directly onto the card.
        </li>
        <li>
          <strong>
            Verified reachability and <code>m</code>/<code>d</code>/<code>o</code> encoding
          </strong>{" "}
          — Across all 24 combinations of answers, the compiler proves the card is reachable with a
          concrete witness (<code>{compiler.witness}</code>) and encodes every answer button into a
          12-character string: <RefToken id="dmmmdmdmmmmm" /> (<code>m</code> matches,{" "}
          <code>d</code> disqualifies, <code>o</code> leaves open).
        </li>
        <li>
          <strong>Attached certainty and open objections</strong> — <code>CardEvidenceMeta</code>{" "}
          stamps the card with <code>tier:</code> <RefToken id="very-low" /> (
          <RefToken id="weakest-claim" />), <code>7</code> linked claims, <code>12</code> cited
          PubMed papers, and all <code>4</code> open defeaters — including{" "}
          <RefToken id="capecitabine-after-io-extrapolation-untested" /> — so the era gap stays
          visible all the way to the patient’s screen.
        </li>
      </ul>

      <PseudocodeCard
        title="Python pseudocode · browser-side m/d/o evaluation with zero graph imports (decision-tool-core.ts)"
        code={RUN_PROGRAM_PSEUDOCODE}
      />

      <p>Here is the finished patient-facing card that emerges at the end of the pipeline:</p>
      <div className="ca-card-preview">
        <div className="ca-card-preview-top">
          <strong>{compiler.cardTitle}</strong>
          <span className="ca-pill" data-tone="amber">
            tier: {compiler.cardTier} ({compiler.cardTierRule})
          </span>
        </div>
        <p className="ca-card-preview-meaning">{compiler.cardMeaning}</p>
        <blockquote>“{compiler.cardQuote}”</blockquote>
        <div className="ca-card-preview-meta">
          Source: {compiler.cardQuoteSource} · Reachability witness: <code>{compiler.witness}</code>{" "}
          · Branch program: <RefToken id="dmmmdmdmmmmm" />
        </div>
      </div>

      <p>
        And here is the exact compiled program entry, reachability witness, and{" "}
        <code>CardEvidenceMeta</code> JSON shipped for that card:
      </p>
      <CodeRecordCard
        title={compiler.codeTitle}
        code={compiler.code}
        sources={compiler.sources}
      />

      <h2 id="go-deeper">Go deeper</h2>
      <p>
        Every stage in this story has its own specification and interactive tooling on its
        dedicated doc page, and the full field reference lives on{" "}
        <DocLink href="/docs/schema">OnCo data schema</DocLink>:
      </p>
      <div className="ca-deep-grid">
        <a className="ca-deep-card" href="/docs/schema">
          <strong>OnCo data schema →</strong>
          <span>
            Plain-language guide and exact fields for records, trials, paper results, evidence
            links, claims, decision models and editions.
          </span>
        </a>
        <a className="ca-deep-card" href="/docs/skills">
          <strong>Skills: using OnCo →</strong>
          <span>
            Playbooks for tracing evidence with an agent, calling the public MCP API, ingesting a
            paper or publishing an evaluation report.
          </span>
        </a>
        <a className="ca-deep-card" href="/docs/kernel">
          <strong>The reasoning kernel →</strong>
          <span>
            Inspect all 8 kernel modules, the GRADE certainty breakdown, and full specification.
          </span>
        </a>
        <a className="ca-deep-card" href="/docs/compiler#decision-compiler">
          <strong>The decision compiler (archived) →</strong>
          <span>
            Archived design note (removed on 27 December 2026) with an interactive m/d/o
            demonstration of the retired EligibilityProgram evaluator and compile-time gates.
          </span>
        </a>
        <a className="ca-deep-card" href="/docs/explorer#measured-scale">
          <strong>Explorer &amp; measured scale →</strong>
          <span>
            See the as-built Convex/static deployment, live sync status, and reproducible count
            commands.
          </span>
        </a>
      </div>
    </>
  );
}
