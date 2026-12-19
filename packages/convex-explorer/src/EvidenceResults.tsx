import { useEffect, useState } from "react";
import { ArrowLeftRight, ArrowUpRight, FileText, GitFork, Quote } from "lucide-react";
import { SkillReview, skillSources } from "./SkillReview";
import { BriefRepeats } from "./BriefRepeats";
import { linkDifference, comparableAnswer, allIdsInReads, groupDecisions, measured } from "./DecisionResults";
import { repeatSize, evidenceGrade, hasSensitivity, evidenceSet, evidenceTools, evidenceTopic, researchRun, unlimited, modelSuite, modelTitle, number, type EvalCase, type Run } from "./evalData";
import { graphLinksForRun } from "./evalGraphLinks";
import { findReportByRunKey } from "./evalReportsData";
import { buildUrl, setParams } from "./router";

type Row = EvalCase | null | undefined;
type Fraction = { correct: number; total: number };

function fields(rows: EvalCase[], label: string): Fraction | undefined {
  let correct = 0, total = 0;
  for (const row of rows) {
    const m = row.metrics.find(m => m.name === label);
    if (m?.unit !== "fraction" || !m.total || m.total < 1 || m.value < 0 || m.value > m.total ||
      !Number.isInteger(m.total) || !Number.isInteger(m.value)) return;
    correct += m.value;
    total += m.total;
  }
  return { correct, total };
}
function sum(rows: EvalCase[], name: string, binary = false) {
  let n = 0;
  for (const row of rows) {
    const value = measured(row, name);
    if (value === undefined || !Number.isInteger(value) || value < 0) return;
    if (name === "Graph reads" && (value > (measured(row, "Graph-only calls") ?? -1) ||
        measured(row, "Graph-only calls")! > (measured(row, "Tool calls") ?? -1))) return;
    n += binary ? Number(value > 0) : value;
  }
  return n;
}

const budgets = [2, 4, 6, 8];
const scored = (row: Row): row is EvalCase => row?.state === "pass" || row?.state === "miss";
const display = (f?: Fraction) => f ? f.correct + " / " + f.total : "—";
const pct = (f?: Fraction) => f && f.total ? Math.round((100 * f.correct) / f.total) : undefined;
const signed = (n: number) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");

export type ArmBreakdownRow = {
  arm: (typeof evidenceTools)[number][0];
  label: string;
  hint: string;
  score: Fraction;
  links?: Fraction;
  actions?: Fraction;
  limit?: Fraction;
  fields?: Fraction;
  roles?: Fraction;
  numbers?: Fraction;
  decisions?: Fraction;
  unknowns?: Fraction;
  unsupported?: number;
  seen?: Fraction;
  traced?: number;
  calls?: number;
  within?: number[];
  empty?: number;
  blocked?: number;
  reads?: number;
};

export type PairedCaseSummary = {
  id: string;
  title: string;
  byArm: Row[];
};

export function compareArms(
  cases: PairedCaseSummary[],
  armA: string,
  armB: string,
) {
  const idxA = evidenceTools.findIndex(([key]) => key === armA);
  const idxB = evidenceTools.findIndex(([key]) => key === armB);
  if (idxA < 0 || idxB < 0 || idxA === idxB) return;
  let gained = 0, lost = 0, tied = 0;
  const diffs: Array<{ id: string; title: string; winner: "a" | "b"; rowA: EvalCase; rowB: EvalCase }> = [];
  for (const item of cases) {
    const a = item.byArm[idxA], b = item.byArm[idxB];
    if (!scored(a) || !scored(b) || !comparableAnswer(a) || !comparableAnswer(b)) continue;
    if (a.state === b.state) tied++;
    else if (b.state === "pass") {
      gained++;
      diffs.push({ id: item.id, title: item.title, winner: "b", rowA: a, rowB: b });
    } else {
      lost++;
      diffs.push({ id: item.id, title: item.title, winner: "a", rowA: a, rowB: b });
    }
  }
  const total = gained + lost + tied;
  if (!total) return;
  return { gained, lost, tied, total, diffs };
}

// A graph pair is useful even in a deliberately smaller repeat. A missing
// result, duplicate ID or failed invocation must never become a skill win.
export function evidenceBreakdown(run: Run, rows: EvalCase[], params: URLSearchParams) {
  if (!run.cases || rows.length !== run.cases) return;
  const grade = evidenceGrade(params.get("grade"), run);
  const topic = evidenceTopic(params.get("topic"), evidenceSet(run));
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade });
  const grouped = groupDecisions([{ run, rows }], [], scope);
  const matrix = grouped.map(q => q.byModel[0]!);
  const scoped = topic ? rows.filter(r => r.group?.startsWith(topic + " · ")) : rows;
  if (!matrix.length || matrix.flat().filter(scored).length !== scoped.length) return;
  const cases: PairedCaseSummary[] = grouped.map(q => ({
    id: q.id,
    title: q.title,
    byArm: q.byModel[0]!,
  }));
  const table: ArmBreakdownRow[] = evidenceTools.flatMap(([arm, label, hint], i) => {
    const results = matrix.map(q => q[i]).filter(scored);
    if (!results.length) return [];
    const passed = results.filter(r => r.state === "pass").length;
    const traced = results.every(r => allIdsInReads(r) !== undefined)
      ? results.filter(r => r.state === "pass" && allIdsInReads(r)).length : undefined;
    const calls = sum(results, "Tool calls");
    const within = calls === undefined ? undefined : budgets.map(k =>
      results.filter(r => r.state === "pass" && measured(r, "Tool calls")! <= k).length);
    return [{ arm, label, hint, score: { correct: passed, total: results.length },
      links: fields(results, "Evidence links"), actions: fields(results, "Clinical actions"), limit: fields(results, "Evidence limit"),
      fields: fields(results, "Answer fields"), roles: fields(results, "Source roles"),
      numbers: fields(results, "Numbers"), decisions: fields(results, "Decisions and limits"),
      unknowns: fields(results, "Correctly unknown"), unsupported: sum(results, "Unsupported numbers"),
      seen: fields(results, "IDs in reads"), traced, calls, within, empty: sum(results, "Empty lookups"), blocked: sum(results, "Blocked calls"),
      reads: sum(results, "Graph reads", true),
    }];
  });
  function compare(other: "full-graph" | "paper-rag" | "entities", candidate: "full-graph" | "guided-graph" = "guided-graph") {
    const res = compareArms(cases, other, candidate);
    if (!res) return;
    return { gained: res.gained, lost: res.lost, total: res.total };
  }
  const linkDeltas = matrix.flatMap(q => linkDifference(q[2], q[3]) ?? []);
  const links = linkDeltas.length ? {
    gained: linkDeltas.filter(x => x > 0).length, lost: linkDeltas.filter(x => x < 0).length, total: linkDeltas.length,
  } : undefined;
  return { table, cases, links, entities: compare("entities", "full-graph"), paired: compare("full-graph"), rag: compare("paper-rag") };
}

function RunArmChart({
  table,
  charts,
  clinical,
  complex,
  grade,
}: {
  table: ArmBreakdownRow[];
  charts: boolean;
  clinical: boolean;
  complex: boolean;
  grade: string;
}) {
  if (table.length < 2) return null;
  const checksLabel = charts ? "Checks" : clinical ? "Actions" : "Fields";
  const checksOf = (r: ArmBreakdownRow) => (clinical && !charts ? r.actions : r.fields);
  const series = [
    { key: "passed", label: "Passed", cls: "is-s1", value: (r: ArmBreakdownRow) => pct(r.score) },
    ...(table.every(r => checksOf(r))
      ? [{ key: "checks", label: checksLabel, cls: "is-s2", value: (r: ArmBreakdownRow) => pct(checksOf(r)) }]
      : []),
    ...(complex && grade !== "sources" && table.every(r => r.links)
      ? [{ key: "links", label: "Evidence links", cls: "is-s3", value: (r: ArmBreakdownRow) => pct(r.links) }]
      : []),
    ...(table.every(r => r.roles)
      ? [{ key: "roles", label: charts ? "Reference IDs" : "Sources", cls: "is-s4", value: (r: ArmBreakdownRow) => pct(r.roles) }]
      : []),
  ];
  if (series.length < 2) return null;

  const bestRate = Math.max(...table.map(r => r.score.correct / r.score.total));
  const minRate = Math.min(...table.map(r => r.score.correct / r.score.total));
  const hasWinner = bestRate > minRate;

  const baselineY = 158;
  const maxBarH = 136;
  const barW = series.length === 4 ? 24 : series.length === 3 ? 28 : 32;
  const gap = 5;
  const barsSpan = series.length * barW + (series.length - 1) * gap;
  const groupW = Math.max(134, barsSpan + 36);
  const startX = 56;
  const width = Math.max(620, startX + table.length * groupW + 14);

  return (
    <div className="ev-arm-chart">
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
          className="ev-report-svg ev-arm-svg"
          viewBox={`0 0 ${width} 200`}
          role="img"
          aria-label="Grouped bar chart comparing tool arms on this run"
        >
          {[0, 25, 50, 75, 100].map(tick => {
            const y = baselineY - (tick / 100) * maxBarH;
            return (
              <g key={tick}>
                <line
                  x1={42}
                  y1={y}
                  x2={width - 10}
                  y2={y}
                  className={tick === 0 ? "ev-report-axis-line" : "ev-report-grid-line"}
                />
                <text x={36} y={y + 4} className="ev-report-axis-text" textAnchor="end">
                  {tick}%
                </text>
              </g>
            );
          })}
          {table.map((row, idx) => {
            const gx = startX + idx * groupW;
            const center = barsSpan / 2;
            const isTop = hasWinner && row.score.correct / row.score.total === bestRate;
            return (
              <g key={row.arm} transform={`translate(${gx}, 0)`}>
                {series.map((s, sIdx) => {
                  const val = s.value(row) ?? 0;
                  const barH = Math.max(2, Math.round((val / 100) * maxBarH));
                  const x = sIdx * (barW + gap);
                  const y = baselineY - barH;
                  return (
                    <g key={s.key}>
                      <rect x={x} y={y} width={barW} height={barH} rx={2} className={"ev-report-bar " + s.cls} />
                      <text
                        x={x + barW / 2}
                        y={y - 5}
                        className={isTop ? "ev-report-val-text is-strong" : "ev-report-val-text"}
                        textAnchor="middle"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}
                <text
                  x={center}
                  y={178}
                  className={isTop ? "ev-report-arm-text is-winner" : "ev-report-arm-text"}
                  textAnchor="middle"
                >
                  {row.label}
                </text>
                <text x={center} y={193} className="ev-report-sub-text" textAnchor="middle">
                  {row.score.correct}/{row.score.total} pass
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function ArmPairCompare({
  run,
  table,
  cases,
  params,
  charts,
  clinical,
  complex,
}: {
  run: Run;
  table: ArmBreakdownRow[];
  cases: PairedCaseSummary[];
  params: URLSearchParams;
  charts: boolean;
  clinical: boolean;
  complex: boolean;
}) {
  const defaultB = table.find(r => r.arm === "guided-graph")?.arm ?? table[table.length - 1]?.arm ?? "";
  const defaultA =
    (defaultB === "guided-graph" && table.find(r => r.arm === "full-graph")?.arm) ||
    table.find(r => r.arm === "entities" && r.arm !== defaultB)?.arm ||
    table.find(r => r.arm !== defaultB)?.arm ||
    "";
  const [armA, setArmA] = useState(defaultA);
  const [armB, setArmB] = useState(defaultB);

  useEffect(() => {
    setArmA(prev => (table.some(r => r.arm === prev) ? prev : defaultA));
    setArmB(prev => (table.some(r => r.arm === prev) ? prev : defaultB));
  }, [run.key, defaultA, defaultB, table]);

  if (table.length < 2) return null;
  const rowA = table.find(r => r.arm === armA) ?? table[0]!;
  const rowB = table.find(r => r.arm === armB) ?? table[table.length - 1]!;
  const diff = compareArms(cases, rowA.arm, rowB.arm);
  const set = evidenceSet(run);
  const grade = evidenceGrade(params.get("grade"), run) || undefined;
  const checksOf = (r: ArmBreakdownRow) => (clinical && !charts ? r.actions : r.fields);
  const checksDelta =
    checksOf(rowA) && checksOf(rowB) && checksOf(rowA)!.total === checksOf(rowB)!.total
      ? checksOf(rowB)!.correct - checksOf(rowA)!.correct
      : undefined;
  const linksDelta =
    complex && rowA.links && rowB.links && rowA.links.total === rowB.links.total
      ? rowB.links.correct - rowA.links.correct
      : undefined;
  const rolesDelta =
    rowA.roles && rowB.roles && rowA.roles.total === rowB.roles.total
      ? rowB.roles.correct - rowA.roles.correct
      : undefined;
  const callsDelta =
    rowA.calls !== undefined && rowB.calls !== undefined ? rowB.calls - rowA.calls : undefined;

  return (
    <div className="ev-arm-compare" aria-label="Compare any two tool arms">
      <div className="ev-arm-compare-head">
        <div className="ev-arm-compare-title">
          <ArrowLeftRight size={15} aria-hidden="true" />
          <strong>Compare two arms</strong>
        </div>
        <div className="ev-arm-compare-pickers">
          <label>
            <span className="sr-only">Baseline arm</span>
            <select aria-label="Baseline arm" value={rowA.arm} onChange={e => setArmA(e.target.value)}>
              {table.map(r => (
                <option key={r.arm} value={r.arm}>
                  {r.label} ({r.score.correct}/{r.score.total})
                </option>
              ))}
            </select>
          </label>
          <span className="ev-arm-vs">vs.</span>
          <label>
            <span className="sr-only">Comparison arm</span>
            <select aria-label="Comparison arm" value={rowB.arm} onChange={e => setArmB(e.target.value)}>
              {table.map(r => (
                <option key={r.arm} value={r.arm}>
                  {r.label} ({r.score.correct}/{r.score.total})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {rowA.arm === rowB.arm ? (
        <p className="ev-caption">Choose two different tool sets to see case-by-case gains, losses, and metric deltas.</p>
      ) : !diff ? (
        <p className="ev-caption">No comparable paired answers between {rowA.label} and {rowB.label}.</p>
      ) : (
        <>
          <div className="ev-arm-deltas">
            <span className={"ev-arm-delta" + (diff.gained > diff.lost ? " is-good" : diff.lost > diff.gained ? " is-bad" : "")}>
              <strong>{signed(diff.gained - diff.lost)} net</strong>
              <span>
                +{diff.gained} {rowB.label} only · −{diff.lost} {rowA.label} only · {diff.tied} tied
              </span>
            </span>
            {checksDelta !== undefined && (
              <span className={"ev-arm-delta" + (checksDelta > 0 ? " is-good" : checksDelta < 0 ? " is-bad" : "")}>
                <strong>{signed(checksDelta)}</strong>
                <span>{charts ? "checks" : clinical ? "actions" : "fields"}</span>
              </span>
            )}
            {linksDelta !== undefined && (
              <span className={"ev-arm-delta" + (linksDelta > 0 ? " is-good" : linksDelta < 0 ? " is-bad" : "")}>
                <strong>{signed(linksDelta)}</strong>
                <span>evidence links</span>
              </span>
            )}
            {rolesDelta !== undefined && (
              <span className={"ev-arm-delta" + (rolesDelta > 0 ? " is-good" : rolesDelta < 0 ? " is-bad" : "")}>
                <strong>{signed(rolesDelta)}</strong>
                <span>{charts ? "reference IDs" : "sources"}</span>
              </span>
            )}
            {callsDelta !== undefined && (
              <span className="ev-arm-delta">
                <strong>{signed(callsDelta)}</strong>
                <span>tool calls</span>
              </span>
            )}
          </div>

          {diff.diffs.length > 0 && (
            <div className="ev-arm-diff-cases">
              <span className="ev-arm-diff-label">Cases where {rowA.label} and {rowB.label} differ ({diff.diffs.length}):</span>
              <div className="ev-arm-diff-chips">
                {diff.diffs.map(item => {
                  const href = buildUrl("evals", "", {
                    suite: modelSuite,
                    set,
                    run: run.key,
                    grade,
                    topic: params.get("topic") ?? undefined,
                    case: item.id,
                  });
                  return (
                    <a
                      key={item.id}
                      href={href}
                      className={"ev-arm-diff-chip " + (item.winner === "b" ? "is-gain" : "is-loss")}
                      title={item.title}
                    >
                      <b>{item.winner === "b" ? "+" + rowB.label : "+" + rowA.label}</b>
                      <span>{item.id}</span>
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const criteria = {
  links: "Passing requires both evidence links.",
  actions: "A case passes when all four clinical actions are correct. Citations and evidence limits are scored separately.",
  all: "Passes require all four actions, the evidence limit and each study ID.",
  "": "Passes require the answer and every source in its correct role.",
  answer: "Passes require every number, decision and evidence limit, regardless of source IDs.",
  choices: "Only decisions, evidence limits and explicitly unknown quantities count. Numerical estimates and citations are scored separately.",
  sensitivity: "Only the decision after changing one assumption counts. A pass can include errors in the original scenario.",
  numbers: "Only requested calculations and numeric values count. Decisions and unidentified quantities are scored separately.",
  sources: "Passes require every source ID in its correct role, regardless of the calculations.",
  strict: "Passes require the answer, every source and a JSON response with no extra text.",
};

export function EvidenceScores({ run, rows, params, history, standalone = false }: { run: Run; rows: EvalCase[]; params: URLSearchParams; history?: Run[]; standalone?: boolean }) {
  const grade = evidenceGrade(params.get("grade"), run);
  const scores = evidenceBreakdown(run, rows, params);
  const set = evidenceSet(run);
  const capped = researchRun(run) && !unlimited(run);
  const brief = !!repeatSize(run);
  const complex = set === "complex" || set === "holdout";
  const charts = complex || set === "charts";
  const clinical = charts || set === "judgment" || set === "pathways";
  const paired = scores?.paired;
  const graph = scores?.table.find(row => row.arm === "full-graph");
  const skill = scores?.table.find(row => row.arm === "guided-graph");
  const report = findReportByRunKey(run.key);
  const showLinks = !!(complex && grade !== "sources" && scores?.table.some(r => r.links));
  const showRoles = !!scores?.table.some(r => r.roles);
  const showCalls = !!scores?.table.some(r => r.calls !== undefined);
  const runGraph = scores
    ? graphLinksForRun(
        scores.cases.map(c => ({
          id: c.id,
          group: c.byArm.find(Boolean)?.group,
        })),
      )
    : undefined;
  const rates = scores?.table.map(r => r.score.correct / r.score.total) ?? [];
  const bestRate = rates.length ? Math.max(...rates) : 0;
  const highlightBest = rates.length > 1 && bestRate > Math.min(...rates);

  const review = (outcome: string) => {
    setParams({ set, outcome, case: undefined });
    requestAnimationFrame(() => {
      const list = document.getElementById("eval-cases");
      list?.focus({ preventScroll: true });
      list?.scrollIntoView({ block: "start" });
    });
  };
  return <div className="ev-agent ev-evidence" data-single="true">
    {report && (
      <a className="ev-report-banner" href={buildUrl("evals", "reports/" + report.slug)}>
        <FileText size={16} aria-hidden="true" />
        <span>
          <strong>Report #{report.number}:</strong> {report.title} — read analysis &amp; verbatim 5-arm examples
        </span>
        <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    )}
    <div className="ev-chart-title">
      <h2>{modelTitle(run)} by tool set</h2>
      <div className="ev-research-controls">
      {!standalone && (
        <a className="ev-open-run-btn" href={buildUrl("evals", "runs/" + run.key)}>
          Open run page <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      )}
      {researchRun(run) && <label><span>Lookups</span>
        <select aria-label="Lookup allowance" value={unlimited(run) ? "unlimited" : ""}
          onChange={e => setParams({ set, budget: e.target.value, run: undefined, compare: undefined })}>
          <option value="">8 per answer</option>
          <option value="unlimited">Unlimited</option>
        </select>
      </label>}
      <label><span>Grading</span>
        <select aria-label="Grading rule" value={grade}
          onChange={e => setParams({ grade: e.target.value, set })}>
          {charts ? <>
            <option value="answer">Reasoning and limits</option>
            {complex && <option value="links">Evidence links only</option>}
            <option value="all">Include reference IDs</option>
            <option value="sources">Reference IDs only</option>
          </> : <>
          {clinical ? <>
            <option value="actions">Clinical actions</option>
            <option value="answer">Actions and limit</option>
            <option value="all">All checks</option>
          </> : <>
          <option value="">All checks</option>
          <option value="answer">Answer only</option>
          <option value="choices">Decisions and limits</option>
          {hasSensitivity(run) && <option value="sensitivity">Changed assumption</option>}
          <option value="numbers">Numbers only</option>
          </>}
          <option value="sources">Sources only</option>
          <option value="strict">Strict format</option></>}
        </select>
      </label>
      </div>
    </div>
    {!scores ? <p className="ev-caption" role="status">{rows.length < run.cases ? "Loading the matched results…" :
      "No unambiguous results for this selection."}</p> : <>
      <RunArmChart table={scores.table} charts={charts} clinical={clinical} complex={complex} grade={grade} />
      <div className="ev-report-table-wrap">
        <table aria-label="Evidence challenge results by tool set">
          <thead><tr>
            <th scope="col">Tool set</th>
            <th scope="col">Passed</th>
            <th scope="col">{charts ? "Checks" : clinical ? "Actions" : "Fields"}</th>
            {showLinks && <th scope="col">Links</th>}
            {showRoles && <th scope="col">{charts ? "IDs" : "Sources"}</th>}
            {showCalls && <th scope="col">{capped ? "Calls (Blocked)" : "Calls (Empty)"}</th>}
          </tr></thead>
          <tbody>{scores.table.map(({ arm, label, hint, score, fields, actions, roles, links, calls, empty, blocked }) => {
            const rate = 100 * score.correct / score.total;
            const isBest = highlightBest && score.correct / score.total === bestRate;
            const extra = capped ? blocked : empty;
            return <tr key={arm} className={isBest ? "is-best-arm" : undefined}>
              <th scope="row">{label}<small>{hint}</small></th>
              <td><div><strong>{display(score)}</strong><span>{number(Math.round(rate * 10) / 10)}%</span></div>
                <div className="ev-score-track" aria-hidden="true"><i style={{ width: rate + "%" }} /></div>
              </td>
              <td>{display(clinical && !charts ? actions : fields)}</td>
              {showLinks && <td>{display(links)}</td>}
              {showRoles && <td>{display(roles)}</td>}
              {showCalls && <td className="ev-calls-cell">
                {calls === undefined ? "—" : extra !== undefined ? `${calls} (${extra})` : String(calls)}
              </td>}
            </tr>;
          })}</tbody>
        </table>
      </div>
      <ArmPairCompare run={run} table={scores.table} cases={scores.cases} params={params} charts={charts} clinical={clinical} complex={complex} />
      {runGraph && runGraph.decisions.length > 0 && (
        <details className="ev-graph-links" open={runGraph.decisions.length <= 7}>
          <summary>
            <span>
              <GitFork size={15} aria-hidden="true" />
              <strong>Decisions &amp; claims used in this run</strong>
            </span>
            <span className="ev-graph-links-count">
              {runGraph.decisions.length} {runGraph.decisions.length === 1 ? "decision model" : "decision models"} · {runGraph.totalClaims} key claims
            </span>
          </summary>
          <div className="ev-graph-grid">
            {runGraph.decisions.map(item => (
              <div key={item.sliceId + "/" + item.decisionId} className="ev-graph-item">
                <div className="ev-graph-item-head">
                  <a className="ev-graph-decision" href={item.decisionHref}>
                    <GitFork size={13} aria-hidden="true" />
                    {item.decisionLabel}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                  <a className="ev-graph-slice-claims" href={item.claimsHref}>
                    <Quote size={12} aria-hidden="true" />
                    All {item.sliceLabel} claims
                  </a>
                </div>
                <div className="ev-graph-claim-chips">
                  {item.claims.map(claim => (
                    <a key={claim.id} href={claim.href} className="ev-graph-claim-chip">
                      <code>{claim.id}</code>
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
      {complex && scores.entities && <div className="ev-paired" aria-live="polite">
        <div><strong>Graph vs. entities</strong>
          <span>{scores.entities.gained} graph only · {scores.entities.lost} entities only · {scores.entities.total - scores.entities.gained - scores.entities.lost} tied</span>
        </div>
        {!!(scores.entities.gained + scores.entities.lost) && <button className="subtle" onClick={() => review("entities")}>Review differences</button>}
      </div>}
      {complex && scores.links && <div className="ev-paired">
        <div><strong>Individual links</strong>
          <span>{scores.links.gained} graph only · {scores.links.lost} entities only · {scores.links.total - scores.links.gained - scores.links.lost} tied</span>
        </div>
        {!!(scores.links.gained + scores.links.lost) && <button className="subtle" onClick={() => review("link-difference")}>Review links</button>}
      </div>}
      {paired && <div className="ev-paired" aria-live="polite">
        <div><strong>Adding the skill{brief && " on this run"}</strong>
          <span>{paired.gained} gained · {paired.lost} lost · {paired.total - paired.gained - paired.lost} unchanged</span>
        </div>
        {(paired.gained + paired.lost) > 0 && <button className="subtle" onClick={() => review("skill")}>Review changes</button>}
      </div>}
      {brief && history && <BriefRepeats run={run} rows={rows} history={history} params={params} />}
      {charts ? <p className="ev-caption">
        {grade === "links" ? criteria.links : grade === "sources" ? "Passing requires all listed study IDs." : grade === "all" ? "Passing requires all five checks and every listed study ID." : "Passing requires all four reasoning checks and one evidence limit."}{" "}
        {complex && "Two of the five checks test whether the answer connects studies and explains what the connection changes. "}
        A separate {modelTitle(run).startsWith("Neon") ? "Gemini Neon High" : "Opus"} session grades each written answer without the tool history. IDs measure citation coverage only.
        These exploratory scores need human review.</p> :
      clinical ? <p className="ev-caption">{grade === "answer" ? "Passes require all four actions and the evidence limit." : criteria[grade]}{" "}
        {set === "pathways" ? "Each action must include every viable option and exclude every unsupported one. Assess protocol fit regardless of recruitment status." :
          "Actions count individual decisions across independent versions of each synthetic case."} Sources count matched study IDs.{" "}
        {repeatSize(run) === 10 && "This pilot used an ambiguous anterior margin option. The revised set separates margin width from the decision to reoperate. "}
        Paper retrieval includes study methods. Registry records require entity or graph access.</p> :
      <p className="ev-caption">{criteria[grade]} Fields count individual numbers{brief ? ", choices and unknowns" : " and choices"}. Sources count correctly matched study IDs.</p>}
      {set === "plans" && <p className="ev-caption">Six synthetic decisions combine timing, risk and access using earlier studies.
        {" "}{hasSensitivity(run) ? "Each case also asks what to do when one assumption changes." :
          "This earlier version excludes the changed-assumption questions."}</p>}
      {set === "transfer" && <p className="ev-caption">These eight questions draw on 18 publications absent from the earlier answer keys.
        Only the two graph conditions have access to recorded source conflicts.</p>}
      {run.key === skillSources[0].receipt && !grade && !params.has("topic") && !params.has("case") && !params.has("outcome") &&
        <SkillReview run={run} rows={rows} open={params.get("review") === "skill"} />}
      {graph?.traced !== undefined && skill?.traced !== undefined && <details className="ev-criteria ev-trace">
        <summary>Passed with all source IDs in reads
          <span>Graph {graph.traced}/{graph.score.total} · With skill {skill.traced}/{skill.score.total}</span>
        </summary>
        <p className="ev-caption">These answers passed the selected checks and every expected study ID appeared
          in a successful lookup beyond search. A link to another study counts as a mention. This cannot establish
          that the model checked the study or used it correctly. Grades stay the same.</p>
        {(graph.traced < graph.score.correct || skill.traced < skill.score.correct) &&
          <button className="subtle" onClick={() => review("read-gap")}>Show passes missing IDs in reads</button>}
      </details>}
      {brief && !clinical && <details className="ev-criteria">
        <summary>Unsupported numbers and source checks</summary>
        <table aria-label="Uncertainty and study IDs">
          <thead><tr><th scope="col">Tool set</th><th scope="col">Left unknown</th>
            <th scope="col">Gave a number</th><th scope="col">IDs in reads</th><th scope="col">IDs correct</th></tr></thead>
          <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
            <td>{display(row.unknowns)}</td><td>{row.unsupported ?? "—"}</td>
            <td>{display(row.seen)}</td><td>{display(row.roles)}</td></tr>)}</tbody>
        </table>
        <p className="ev-caption">Some quantities cannot be determined. “Left unknown” counts explicit nulls
          for those quantities. “Gave a number” counts unsupported estimates. Omitting a field also fails the check.</p>
        <p className="ev-caption">IDs in reads counts expected papers or trials opened or mentioned in a successful
          tool response beyond search. This includes links to related reports. IDs correct counts the matches in
          the answer. Neither proves the model used the right result.</p>
      </details>}
      <details className="ev-criteria">
        <summary>Scoring and graph use</summary>
        <table aria-label="Correct fields and tool calls">
          <thead><tr><th scope="col">Tool set</th><th scope="col">{charts ? "Reasoning" : clinical ? "Actions" : "Numbers"}</th><th scope="col">{clinical ? "Limits" : "Choices"}</th>
            <th scope="col">Calls</th><th scope="col">{capped ? "Blocked" : "Empty"}</th></tr></thead>
          <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
            <td>{display(clinical ? row.actions : row.numbers)}</td><td>{display(clinical ? row.limit : row.decisions)}</td>
            <td>{row.calls ?? "—"}</td><td>{(capped ? row.blocked : row.empty) ?? "—"}</td></tr>)}</tbody>
        </table>
        {capped && <p className="ev-caption">Calls include attempts blocked after eight lookups per answer.
          Every request counts, including empty or invalid lookups.</p>}
        {graph?.reads !== undefined && skill?.reads !== undefined && <p className="ev-caption">
          {modelTitle(run)} read graph evidence in <strong>{graph.reads} of {graph.score.total}</strong> answers without guidance and{" "}
          <strong>{skill.reads} of {skill.score.total}</strong> with the skill. Both conditions have the same tools.
          A read requires a successful lookup beyond search results or input instructions.
        </p>}
        {scores.rag && <p className="ev-caption">Compared with simple RAG on {scores.rag.total} paired cases,
          graph + skill gained {scores.rag.gained} passes and lost {scores.rag.lost}.
          Simple RAG searches papers. The entity and graph tools can also look up trial records.
          Only the two graph conditions isolate the effect of the skill.</p>}
        {scores.table.some(row => row.within) && <>
          <table aria-label="Passing answers by total calls">
            <thead><tr><th scope="col">Passes within</th>{budgets.map(k => <th scope="col" key={k}>{k} calls</th>)}</tr></thead>
            <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
              {budgets.map((k, i) => <td key={k}>{row.within?.[i] ?? "—"}</td>)}</tr>)}</tbody>
          </table>
          <p className="ev-caption">Each column counts passing answers completed in that many calls or fewer.
            These are observed totals. A different lookup limit could change how the model searches.</p>
        </>}
        <p className="ev-caption">{charts ? "The grader points to lines in the answer for each check it credits." : "Choices cover decisions and evidence limits. The grader checks structured fields."}
          Tool use earns no points. These synthetic exercises cannot estimate an individual’s prognosis.</p>
      </details>
    </>}
  </div>;
}
