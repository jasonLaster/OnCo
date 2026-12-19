import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, CheckCircle2, FileText, GitFork, MinusCircle, Quote, XCircle } from "lucide-react";
import { buildUrl } from "./router";
import { Empty } from "./ui";
import { graphLinksForCase } from "./evalGraphLinks";
import {
  EVAL_REPORTS,
  findReport,
  type ArmId,
  type CaseOutcome,
  type EvalReport,
  type ReportArmScore,
} from "./evalReportsData";

const ARM_COLUMNS: { id: ArmId; label: string }[] = [
  { id: "bare", label: "Bare" },
  { id: "paper-rag", label: "RAG" },
  { id: "entities", label: "Entities" },
  { id: "full-graph", label: "Graph" },
  { id: "guided-graph", label: "Skill" },
];

function pct(num: number, den: number) {
  return den ? Math.round((num / den) * 100) : 0;
}

function ArmBarChart({ scores }: { scores: ReportArmScore[] }) {
  const baselineY = 188;
  const maxBarH = 168;
  const groupW = 122;
  const startX = 62;
  const barW = 21;
  const gap = 3;
  const width = Math.max(680, startX + scores.length * groupW + 16);
  const series = [
    { key: "holdoutOverall", label: "Holdout overall", cls: "is-s1", value: (s: ReportArmScore) => pct(s.holdoutPass, s.holdoutTotal) },
    { key: "holdoutLinks", label: "Holdout links", cls: "is-s2", value: (s: ReportArmScore) => pct(s.holdoutLinks, s.holdoutLinksTotal) },
    { key: "devOverall", label: "Dev overall", cls: "is-s3", value: (s: ReportArmScore) => pct(s.devPass, s.devTotal) },
    { key: "devLinks", label: "Dev links", cls: "is-s4", value: (s: ReportArmScore) => pct(s.devLinks, s.devLinksTotal) },
  ];

  return (
    <div className="ev-report-card">
      <div className="ev-report-eyebrow">Five-arm progression</div>
      <h2>Overall pass rate &amp; evidence-link accuracy across dev and locked holdout</h2>
      <div className="ev-report-legend">
        {series.map(item => (
          <span key={item.key}>
            <i className={"ev-report-swatch " + item.cls} aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>
      <div className="ev-report-chart-wrap">
        <svg
          className="ev-report-svg"
          viewBox={`0 0 ${width} 232`}
          role="img"
          aria-label="Grouped bar chart comparing all five arms across holdout and dev sets"
        >
          {[0, 25, 50, 75, 100].map(tick => {
            const y = baselineY - (tick / 100) * maxBarH;
            return (
              <g key={tick}>
                <line
                  x1={46}
                  y1={y}
                  x2={width - 12}
                  y2={y}
                  className={tick === 0 ? "ev-report-axis-line" : "ev-report-grid-line"}
                />
                <text x={40} y={y + 4} className="ev-report-axis-text" textAnchor="end">
                  {tick}%
                </text>
              </g>
            );
          })}
          {scores.map((arm, idx) => {
            const gx = startX + idx * groupW;
            const center = (series.length * barW + (series.length - 1) * gap) / 2;
            return (
              <g key={arm.arm} transform={`translate(${gx}, 0)`}>
                {series.map((s, sIdx) => {
                  const val = s.value(arm);
                  const barH = Math.max(2, Math.round((val / 100) * maxBarH));
                  const x = sIdx * (barW + gap);
                  const y = baselineY - barH;
                  return (
                    <g key={s.key}>
                      <rect x={x} y={y} width={barW} height={barH} rx={2} className={"ev-report-bar " + s.cls} />
                      <text
                        x={x + barW / 2}
                        y={y - 5}
                        className={arm.highlight ? "ev-report-val-text is-strong" : "ev-report-val-text"}
                        textAnchor="middle"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}
                <text
                  x={center}
                  y={208}
                  className={arm.highlight ? "ev-report-arm-text is-winner" : "ev-report-arm-text"}
                  textAnchor="middle"
                >
                  {arm.shortLabel}
                </text>
                <text x={center} y={223} className="ev-report-sub-text" textAnchor="middle">
                  {arm.roleLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function OutcomeCell({ outcome }: { outcome: CaseOutcome }) {
  if (outcome === "pass") {
    return (
      <span className="ev-report-outcome is-pass" title="Passed overall (reasoning + citations)">
        <CheckCircle2 size={14} aria-hidden="true" />
        Pass
      </span>
    );
  }
  if (outcome === "citation-only") {
    return (
      <span className="ev-report-outcome is-warn" title="Passed all reasoning checks; missed one required citation">
        <MinusCircle size={14} aria-hidden="true" />
        5/5 reas.
      </span>
    );
  }
  return (
    <span className="ev-report-outcome is-fail" title="Failed overall">
      <XCircle size={14} aria-hidden="true" />
      Fail
    </span>
  );
}

function ReportDetail({ report, tabs }: { report: EvalReport; tabs: ReactNode }) {
  const [activeCaseId, setActiveCaseId] = useState(report.caseExamples[0]?.id ?? "");
  const activeCase = report.caseExamples.find(c => c.id === activeCaseId) ?? report.caseExamples[0];
  const activeGraph = activeCase ? graphLinksForCase(activeCase.id) : undefined;

  return (
    <article className="ev-report">
      <div className="ev-report-top">
        <nav className="ev-crumb" aria-label="Breadcrumb">
          <a href={buildUrl("evals", "reports")}>
            <ArrowLeft size={15} />
            All reports
          </a>
          <span>/</span>
          <span>Report #{report.number}</span>
        </nav>
        {tabs}
      </div>

      <header className="ev-report-hero">
        <div className="ev-report-meta">
          <span className="ev-report-pill is-accent">Report #{report.number}</span>
          <span>{report.date}</span>
          <span>·</span>
          <span>Model: {report.model}</span>
          <span>·</span>
          <span>Judge: {report.judge}</span>
          <span>·</span>
          <span>
            Commit <code>{report.commit}</code>
          </span>
        </div>
        <h1>{report.title}</h1>
        <p className="ev-report-lead">{report.subtitle}</p>

        <div className="ev-report-runs" aria-label="Linked evaluation runs">
          {report.runs.map(run => (
            <a key={run.runKey} className="ev-report-run-chip" href={run.href}>
              <div>
                <strong>{run.label}</strong>
                <span>{run.summary}</span>
              </div>
              <span className="ev-report-run-id">
                <code>{run.runKey.slice(0, 8)}</code>
                <ArrowUpRight size={14} />
              </span>
            </a>
          ))}
        </div>
      </header>

      <section className="ev-report-kpis" aria-label="Key results">
        {report.kpis.map(kpi => (
          <div key={kpi.eyebrow} className="ev-report-kpi">
            <div className="ev-report-eyebrow">{kpi.eyebrow}</div>
            <div className={"ev-report-kpi-val" + (kpi.tone === "good" ? " is-good" : "")}>{kpi.value}</div>
            <p>{kpi.detail}</p>
          </div>
        ))}
      </section>

      <section className="ev-report-card">
        <div className="ev-report-eyebrow">Benchmark evolution · Breaking ceiling saturation</div>
        <h2>Why this evaluation improves on earlier saturated structured prompts</h2>
        <p className="ev-report-intro">{report.saturation.intro}</p>
        <div className="ev-report-compare">
          <div className="ev-report-compare-box">
            <h3>{report.saturation.beforeTitle}</h3>
            <ul>
              {report.saturation.beforePoints.map(pt => (
                <li key={pt.lead}>
                  <strong>{pt.lead}</strong> {pt.body}
                </li>
              ))}
            </ul>
          </div>
          <div className="ev-report-compare-box is-new">
            <h3>{report.saturation.afterTitle}</h3>
            <ul>
              {report.saturation.afterPoints.map(pt => (
                <li key={pt.lead}>
                  <strong>{pt.lead}</strong> {pt.body}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="ev-report-inline-links">
          {report.saturation.links.map(link => (
            <a key={link.href} href={link.href}>
              {link.label}
              <ArrowUpRight size={13} />
            </a>
          ))}
        </div>
      </section>

      <ArmBarChart scores={report.armScores} />

      <section className="ev-report-card">
        <div className="ev-report-eyebrow">Complete scoreboard · Zero CLI or tool errors</div>
        <h2>Combined benchmark results across all five tool arms</h2>
        <div className="ev-report-table-wrap">
          <table className="ev-report-table">
            <thead>
              <tr>
                <th scope="col">Arm</th>
                <th scope="col" className="num">Holdout</th>
                <th scope="col" className="num">H. Links</th>
                <th scope="col" className="num">Dev All</th>
                <th scope="col" className="num">Dev Reas.</th>
                <th scope="col" className="num">Dev Links</th>
                <th scope="col" className="num">20 Checks</th>
                <th scope="col" className="num">Calls (Empty)</th>
              </tr>
            </thead>
            <tbody>
              {report.armScores.map(row => (
                <tr key={row.arm} className={row.highlight ? "is-highlight" : undefined}>
                  <th scope="row">
                    <span className="ev-report-pill">{row.shortLabel}</span>
                  </th>
                  <td className="num">
                    {row.holdoutPass} / {row.holdoutTotal}
                  </td>
                  <td className="num">
                    {row.holdoutLinks} / {row.holdoutLinksTotal}
                  </td>
                  <td className="num">
                    {row.devPass} / {row.devTotal}
                  </td>
                  <td className="num">
                    {row.devReasoning} / {row.devTotal}
                  </td>
                  <td className="num">
                    {row.devLinks} / {row.devLinksTotal}
                  </td>
                  <td className="num">
                    {row.checksPassed} / {row.checksTotal}
                  </td>
                  <td className="num">
                    {row.calls} ({row.emptyCalls})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ev-report-footnote">{report.scoreboardNote.text}</p>
        <div className="ev-report-inline-links">
          {report.scoreboardNote.links.map(link => (
            <a key={link.href} href={link.href}>
              {link.label}
              <ArrowUpRight size={13} />
            </a>
          ))}
        </div>
      </section>

      <section className="ev-report-card">
        <div className="ev-report-eyebrow">{report.skillSection.eyebrow}</div>
        <h2>{report.skillSection.title}</h2>
        <p className="ev-report-intro">{report.skillSection.intro}</p>
        <div className="ev-report-mechanisms">
          {report.skillSection.mechanisms.map(item => (
            <div key={item.number} className="ev-report-mech">
              <div className="ev-report-mech-head">
                <span className="ev-report-mech-num">{item.number}</span>
                <h3>{item.title}</h3>
              </div>
              <p>{item.summary}</p>
              <div className="ev-report-mech-evidence">{item.evidence}</div>
              {item.exampleCase && (
                <a className="ev-report-mech-link" href={item.exampleCase.href}>
                  {item.exampleCase.label}
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {activeCase && (
        <section className="ev-report-card">
          <div className="ev-report-eyebrow">Verbatim arm-by-arm examples · Locked unseen holdout</div>
          <h2>How each tool arm behaves on the same patient chart</h2>

          <div className="ev-report-case-tabs" role="tablist" aria-label="Walkthrough cases">
            {report.caseExamples.map(ex => (
              <button
                key={ex.id}
                type="button"
                role="tab"
                aria-selected={ex.id === activeCase.id}
                onClick={() => setActiveCaseId(ex.id)}
              >
                {ex.tabLabel}
              </button>
            ))}
          </div>

          <div className="ev-report-case-head">
            <div>
              <div className="ev-report-eyebrow">{activeCase.setLabel}</div>
              <h3>
                <a href={activeCase.caseHref}>
                  {activeCase.title} <code>{activeCase.id}</code>
                </a>
              </h3>
            </div>
            <div className="ev-report-case-actions">
              <a className="ev-report-btn" href={activeCase.caseHref}>
                Inspect case in Explorer
                <ArrowUpRight size={14} />
              </a>
              <a className="ev-report-btn is-subtle" href={activeCase.runHref}>
                Open full run
                <ArrowUpRight size={14} />
              </a>
              {activeGraph && (
                <>
                  <a className="ev-report-btn is-subtle" href={activeGraph.decisionHref}>
                    <GitFork size={13} aria-hidden="true" />
                    Decision model
                  </a>
                  <a className="ev-report-btn is-subtle" href={activeGraph.claimsHref}>
                    <Quote size={13} aria-hidden="true" />
                    Slice claims
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="ev-report-question">
            <div>
              <strong>Patient chart:</strong> {activeCase.patientContext}
            </div>
            <p>“{activeCase.patientQuestion}”</p>
          </div>

          <div className="ev-report-arms">
            {activeCase.arms.map(arm => (
              <div key={arm.arm} className={"ev-report-arm" + (arm.winner ? " is-winner" : "")}>
                <div className="ev-report-arm-head">
                  <div className="ev-report-arm-left">
                    <span className="ev-report-pill">{arm.label}</span>
                    <span className={"ev-report-pill " + (arm.passed ? "is-pass" : "is-fail")}>
                      {arm.passed ? "PASS" : "FAIL"} · {arm.checks}
                    </span>
                  </div>
                  <div className="ev-report-arm-stats">
                    {arm.calls} · {arm.citations} · missed: {arm.missed}
                  </div>
                </div>
                <blockquote>“{arm.quote}”</blockquote>
                <p className="ev-report-takeaway">
                  <strong>{arm.passed ? "Why it passed:" : "Why it missed:"}</strong> {arm.takeaway}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="ev-report-card">
        <div className="ev-report-eyebrow">Direct case links · All 20 evaluation charts</div>
        <h2>Case-by-case breakdown across locked holdout and dev sets</h2>
        <p className="ev-report-intro">
          Every chart below links directly to its archived run and expanded task view in Explorer so you can inspect the full prompt, rubric checks, tool trace, and model responses.
        </p>
        <div className="ev-report-groups">
          {report.caseGroups.map(group => (
            <div key={group.id} className="ev-report-group">
              <div className="ev-report-group-head">
                <h3>{group.label}</h3>
                <a href={group.runHref}>
                  {group.runLabel}
                  <ArrowUpRight size={14} />
                </a>
              </div>
              <div className="ev-report-table-wrap">
                <table className="ev-report-table ev-report-matrix">
                  <thead>
                    <tr>
                      <th scope="col">Case</th>
                      <th scope="col">Type</th>
                      {ARM_COLUMNS.map(col => (
                        <th key={col.id} scope="col" className="center">
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map(row => {
                      const g = graphLinksForCase(row.id);
                      return (
                      <tr key={row.id}>
                        <th scope="row">
                          <a href={row.href} className="ev-report-case-link">
                            <span>{row.title}</span>
                            <code>{row.id}</code>
                          </a>
                          {g && (
                            <div className="ev-report-row-graph">
                              <a href={g.decisionHref}><GitFork size={11} aria-hidden="true" />{g.decisionLabel}</a>
                              <span>·</span>
                              <a href={g.claimsHref}><Quote size={11} aria-hidden="true" />Claims</a>
                            </div>
                          )}
                          {row.note && <div className="ev-report-row-note">{row.note}</div>}
                        </th>
                        <td>
                          <span className="ev-report-cat">{row.category}</span>
                        </td>
                        {ARM_COLUMNS.map(col => (
                          <td key={col.id} className="center">
                            <OutcomeCell outcome={row.outcomes[col.id]} />
                          </td>
                        ))}
                      </tr>
                    );})}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="ev-report-footer">
        <div className="ev-report-eyebrow">Provenance &amp; caveats</div>
        <ul>
          {report.caveats.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </footer>
    </article>
  );
}

function ReportsIndex({ tabs }: { tabs: ReactNode }) {
  const ordered = [...EVAL_REPORTS].sort((a, b) => b.number - a.number);
  return (
    <div className="ev-reports-index">
      <div className="ev-title">
        <div>
          <h1>Evaluation reports</h1>
          <p>
            Published findings from OnCo agent and graph evaluations, pairing summary charts and verbatim arm comparisons with direct links to archived Convex runs and individual cases.
          </p>
        </div>
        {tabs}
      </div>

      <div className="ev-report-list">
        {ordered.map(report => {
          const href = buildUrl("evals", "reports/" + report.slug);
          return (
            <article key={report.slug} className="ev-report-index-card">
              <div className="ev-report-meta">
                <span className="ev-report-pill is-accent">
                  <FileText size={13} aria-hidden="true" />
                  Report #{report.number}
                </span>
                <span>{report.date}</span>
                <span>·</span>
                <span>{report.model}</span>
                <span>·</span>
                <span>
                  <code>{report.commit}</code>
                </span>
              </div>
              <h2>
                <a href={href}>{report.title}</a>
              </h2>
              <p className="ev-report-index-summary">{report.summary}</p>
              <div className="ev-report-index-kpis">
                {report.kpis.map(kpi => (
                  <div key={kpi.eyebrow} className="ev-report-mini-kpi">
                    <span>{kpi.eyebrow}</span>
                    <strong className={kpi.tone === "good" ? "is-good" : undefined}>{kpi.value}</strong>
                  </div>
                ))}
              </div>
              <div className="ev-report-index-foot">
                <a className="ev-report-btn" href={href}>
                  Read Report #{report.number}
                  <ArrowUpRight size={14} />
                </a>
                <div className="ev-report-inline-links">
                  {report.runs.map(run => (
                    <a key={run.runKey} href={run.href}>
                      {run.label}
                      <ArrowUpRight size={13} />
                    </a>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function EvalReports({ slug, tabs }: { slug: string; tabs: ReactNode }) {
  if (!slug) return <ReportsIndex tabs={tabs} />;
  const report = findReport(slug);
  if (!report) {
    return (
      <div className="ev-report">
        <div className="ev-report-top">
          <nav className="ev-crumb" aria-label="Breadcrumb">
            <a href={buildUrl("evals", "reports")}>
              <ArrowLeft size={15} />
              All reports
            </a>
          </nav>
          {tabs}
        </div>
        <Empty>
          <h2>Unknown evaluation report</h2>
          <p>No published report matches <code>{slug}</code>.</p>
          <a href={buildUrl("evals", "reports")}>View all reports</a>
        </Empty>
      </div>
    );
  }
  return <ReportDetail report={report} tabs={tabs} />;
}
