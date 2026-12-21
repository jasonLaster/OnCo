import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAction, usePaginatedQuery, useQuery } from "convex/react";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import {
  ArrowLeft, ArrowUpRight, Check, CheckCircle2, Columns2, Copy, FileText, GitFork, Link2, Quote, Wrench, XCircle,
} from "lucide-react";
import { buildUrl, setParams } from "./router";
import { Empty, Skeleton } from "./ui";
import {
  chartRun, coreRun, date, evals, evidenceRun, evidenceSet, evidenceTools, modelSuite, modelTitle, modelTools,
  scenarioGrade, scoreScope, status, value,
  type Detail, type EvalCase,
} from "./evalData";
import { ArmOutcomesGrid, groupDecisions } from "./DecisionResults";
import { EvidenceScores } from "./EvidenceResults";
import { graphLinksForCase, type ResolvedCaseGraphLinks } from "./evalGraphLinks";
import { findReportByRunKey } from "./evalReportsData";
import { MarkdownResponse } from "./MarkdownResponse";

export type InspectedGrade = {
  overallPass?: boolean;
  answerPass?: boolean;
  citationPass?: boolean;
  formatPass?: boolean;
  figurePass?: boolean;
  caveatPass?: boolean;
  trapAvoided?: boolean;
  strictPass?: boolean;
  sensitivityPass?: boolean;
  extraText?: boolean;
  answerFields?: number;
  actionFields?: number;
  sourceFields?: number;
  numberFields?: number;
  choiceFields?: number;
  unknownFields?: number;
  unknownCorrect?: number;
  unsupportedNumbers?: number;
  missingCaveats: string[];
  missingFigures: string[];
  traps: string[];
  missingReferences: string[];
  invalidCitations: string[];
};

export type InspectedToolTarget = {
  claimId?: string;
  modelId?: string;
  cohortId?: string;
  entityId?: string;
  resultId?: string;
  pmid?: string;
  sliceId?: string;
  kind?: string;
  view?: string;
  query?: string;
  drug?: string;
  cancer?: string;
  limit?: number;
  id?: string;
};

export type InspectedClaimMatch = { id: string; kind: string; statement: string };
export type InspectedPaperMatch = { pmid: string; title: string; year?: number };

export type InspectedToolStep = {
  index: number;
  tool: string;
  readIds: string[];
  resultBytes?: number;
  originalBytes?: number;
  found?: boolean;
  isError?: boolean;
  blocked?: boolean;
  target?: InspectedToolTarget;
  matches?: (InspectedClaimMatch | InspectedPaperMatch)[];
  replayed?: boolean;
  draftRead?: boolean;
  draft?:
    | { id: string; statement: string; limitation: string; premises: string[] }
    | {
        id: string;
        title: string;
        revises?: string;
        patientQuestions?: { ask: string; question: string; impact: string }[];
        options: { label: string; supports: string[]; opposes: string[] }[];
      };
};

export type InspectedArm = {
  arm: string;
  model?: string;
  modelIds: string[];
  isError: boolean;
  result: string;
  grade?: InspectedGrade;
  evidence?: Record<string, number[]>;
  telemetry: {
    toolCalls?: number;
    toolErrors?: number;
    emptyLookups?: number;
    blockedCalls?: number;
    graphCalls?: number;
    graphReads?: number;
    durationMs?: number;
    numTurns?: number;
    toolNames: string[];
    toolSteps?: InspectedToolStep[];
    readIds: string[];
  };
};

export type InspectedCaseDetail = {
  id: string;
  title: string;
  category: string;
  question: string;
  arms: InspectedArm[];
};

export type InspectedRunSummary = {
  graphSkill?: boolean;
  model?: string;
  set?: string;
  revision?: string;
  citationPolicy?: string;
  cases?: Array<{
    id: string;
    title: string;
    category: string;
    question: string;
    arms: Array<{
      arm: string;
      overallPass?: boolean;
      answerPass?: boolean;
      citationPass?: boolean;
      toolCalls?: number;
      emptyLookups?: number;
      hasResult: boolean;
      hasEvidence: boolean;
    }>;
  }>;
  caseDetail?: InspectedCaseDetail | null;
};

export const evalInspectRunResultsRef = makeFunctionReference<"action">(
  "evalInspect:runResults",
) as FunctionReference<"action", "public", { key: string; caseId?: string }, InspectedRunSummary | null>;

const ARM_LABELS: Record<string, string> = {
  bare: "No tools",
  "paper-rag": "Simple RAG",
  entities: "Entities",
  "full-graph": "OnCo graph",
  "guided-graph": "Graph + skill",
};

const CHECK_LABELS: Record<string, string> = {
  history: "Chart history",
  link: "Evidence link",
  impact: "Link impact",
  next: "Next steps",
  limit: "Evidence limit",
};

const GRAPH_TOOLS = new Set(["get_claim", "search_claims", "get_supersession", "get_cohort", "evaluate_decision"]);

function armLabel(arm: string) {
  return ARM_LABELS[arm] ?? arm;
}

function toolTone(tool: string): "decision" | "graph" | "entity" | "search" {
  if (tool === "evaluate_decision") return "decision";
  if (tool === "get_claim" || tool === "get_supersession" || tool === "get_cohort") return "graph";
  if (tool === "get_paper_results" || tool === "get_entity") return "entity";
  return "search";
}

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return "";
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  return (bytes / 1024).toFixed(1) + " KB";
}

function formatRefLabel(id: string): string {
  return /^\d{7,9}$/.test(id) ? "PMID " + id : id;
}

function CopyTextButton({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* Ignore clipboard errors when unavailable. */
    }
  }
  return (
    <button type="button" className="ev-run-copy" onClick={handleCopy}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function ToolTracePanel({
  telemetry,
  graphLinks,
}: {
  telemetry: InspectedArm["telemetry"];
  graphLinks?: ResolvedCaseGraphLinks;
}) {
  const [stepFilter, setStepFilter] = useState<"all" | "graph" | "records">("all");
  const steps: InspectedToolStep[] = useMemo(() => {
    if (telemetry.toolSteps?.length) return telemetry.toolSteps;
    return telemetry.toolNames.map((tool, i) => ({ index: i + 1, tool, readIds: [] }));
  }, [telemetry.toolSteps, telemetry.toolNames]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of steps) map.set(s.tool, (map.get(s.tool) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [steps]);

  const usedDecision = steps.some(s => s.tool === "evaluate_decision");
  const usedClaims = steps.some(s => s.tool === "get_claim" || s.tool === "search_claims" || s.tool === "get_supersession");
  const explicitModels = useMemo(() => {
    const out = new Set<string>();
    for (const s of steps) if (s.target?.modelId) out.add(s.target.modelId);
    return [...out];
  }, [steps]);
  const explicitClaims = useMemo(() => {
    const out = new Set<string>();
    for (const s of steps) if (s.target?.claimId) out.add(s.target.claimId);
    return [...out];
  }, [steps]);

  const graphStepCount = steps.filter(s => GRAPH_TOOLS.has(s.tool)).length;
  const recordStepCount = steps.filter(s => s.readIds.length > 0 || !!s.target).length;
  const visibleSteps = steps.filter(s => {
    if (stepFilter === "graph") return GRAPH_TOOLS.has(s.tool);
    if (stepFilter === "records") return s.readIds.length > 0 || !!s.target;
    return true;
  });

  if (!steps.length) return null;

  return (
    <details className="ev-trace-panel">
      <summary>
        <span className="ev-trace-summary-left">
          <Wrench size={14} aria-hidden="true" />
          <strong>Tool trace</strong>
          <span>
            {steps.length} {steps.length === 1 ? "call" : "calls"}
            {telemetry.graphCalls !== undefined ? ` · ${telemetry.graphCalls} graph-only` : ""}
            {telemetry.graphReads !== undefined ? ` · ${telemetry.graphReads} evidence reads` : ""}
            {telemetry.readIds.length > 0 ? ` · ${telemetry.readIds.length} records` : ""}
            {telemetry.emptyLookups ? ` · ${telemetry.emptyLookups} empty` : ""}
          </span>
        </span>
      </summary>

      <div className="ev-trace-body">
        {/* Explorer links to decisions, claims, and studies touched by this trace */}
        {(usedDecision || usedClaims || telemetry.readIds.length > 0) && (
          <div className="ev-trace-explorer" aria-label="Explorer decisions and claims used in this tool trace">
            <div className="ev-trace-explorer-title">Explorer decisions, claims &amp; studies touched by this answer</div>
            <div className="ev-trace-explorer-links">
              {explicitModels.map(modelId => (
                <a
                  key={"m-" + modelId}
                  className="ev-graph-decision"
                  href={
                    graphLinks
                      ? buildUrl("slices", graphLinks.sliceId, { kind: "decision-model", decision: modelId })
                      : buildUrl("catalog", "", { q: modelId })
                  }
                >
                  <GitFork size={13} aria-hidden="true" />
                  Decision: {modelId}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              ))}
              {!explicitModels.length && usedDecision && graphLinks && (
                <a className="ev-graph-decision" href={graphLinks.decisionHref}>
                  <GitFork size={13} aria-hidden="true" />
                  Decision: {graphLinks.decisionLabel}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              )}
              {explicitClaims.map(claimId => (
                <a
                  key={"c-" + claimId}
                  className="ev-graph-claim-chip"
                  href={buildUrl("claims", "", { claimId })}
                >
                  <Quote size={11} aria-hidden="true" />
                  <code>{claimId}</code>
                  <ArrowUpRight size={11} aria-hidden="true" />
                </a>
              ))}
              {usedClaims && graphLinks && (
                <>
                  <a className="ev-graph-slice-claims" href={graphLinks.claimsHref}>
                    <Quote size={12} aria-hidden="true" />
                    {graphLinks.sliceLabel} claims
                  </a>
                  {!explicitClaims.length &&
                    graphLinks.claims.map(claim => (
                      <a key={claim.id} href={claim.href} className="ev-graph-claim-chip">
                        <code>{claim.id}</code>
                        <ArrowUpRight size={11} aria-hidden="true" />
                      </a>
                    ))}
                </>
              )}
              {telemetry.readIds.map(id => (
                <a
                  key={"r-" + id}
                  className="ev-trace-record-chip"
                  href={usedClaims ? buildUrl("claims", "", { q: id }) : buildUrl("catalog", "", { q: id })}
                  title={usedClaims ? "View claims citing " + formatRefLabel(id) : "View " + formatRefLabel(id) + " in Catalog"}
                >
                  <span>{formatRefLabel(id)}</span>
                  <ArrowUpRight size={11} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Tool call counts summary + step filter */}
        <div className="ev-trace-toolbar">
          <div className="ev-trace-counts">
            {counts.map(([tool, count]) => (
              <span key={tool} className={"ev-tool-tag is-" + toolTone(tool)}>
                <b>{count}×</b> {tool}
              </span>
            ))}
          </div>
          <div className="ev-arm-grid-filters" role="group" aria-label="Filter tool trace steps">
            <button type="button" aria-pressed={stepFilter === "all"} onClick={() => setStepFilter("all")}>
              All ({steps.length})
            </button>
            {graphStepCount > 0 && (
              <button type="button" aria-pressed={stepFilter === "graph"} onClick={() => setStepFilter("graph")}>
                Graph &amp; decisions ({graphStepCount})
              </button>
            )}
            {recordStepCount > 0 && (
              <button type="button" aria-pressed={stepFilter === "records"} onClick={() => setStepFilter("records")}>
                With records ({recordStepCount})
              </button>
            )}
          </div>
        </div>

        {/* Step-by-step timeline */}
        <ol className="ev-trace-steps">
          {visibleSteps.map(step => {
            const tone = toolTone(step.tool);
            const isEmpty = step.found === false || (step.resultBytes !== undefined && step.resultBytes <= 2);
            const target = step.target;
            return (
              <li key={step.index} className={"ev-trace-step" + (step.isError ? " is-error" : isEmpty ? " is-empty" : "")}>
                <span className="ev-trace-idx">#{step.index}</span>
                <span className={"ev-tool-tag is-" + tone}>{step.tool}</span>
                <div className="ev-trace-step-links">
                  {target?.modelId && (
                    <a
                      className="ev-trace-link is-decision"
                      href={
                        graphLinks
                          ? buildUrl("slices", graphLinks.sliceId, { kind: "decision-model", decision: target.modelId })
                          : buildUrl("catalog", "", { q: target.modelId })
                      }
                    >
                      <GitFork size={11} aria-hidden="true" />
                      {target.modelId}
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                  {!target?.modelId && step.tool === "evaluate_decision" && graphLinks && (
                    <a className="ev-trace-link is-decision" href={graphLinks.decisionHref}>
                      <GitFork size={11} aria-hidden="true" />
                      {graphLinks.decisionLabel}
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                  {target?.claimId && (
                    <a className="ev-trace-link is-claim" href={buildUrl("claims", "", { claimId: target.claimId })}>
                      <Quote size={11} aria-hidden="true" />
                      {target.claimId}
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                  {target?.query && (
                    <a
                      className="ev-trace-link"
                      href={
                        step.tool === "search_claims"
                          ? buildUrl("claims", "", { q: target.query })
                          : buildUrl("catalog", "", { q: target.query })
                      }
                    >
                      “{target.query}”
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                  {step.readIds.map(id => (
                    <span key={id} className="ev-trace-id-pair">
                      <a
                        className="ev-trace-link"
                        href={buildUrl("catalog", "", { q: id })}
                        title={"Open " + formatRefLabel(id) + " in Explorer Catalog"}
                      >
                        {formatRefLabel(id)}
                      </a>
                      {(tone === "graph" || tone === "decision") && (
                        <a
                          className="ev-trace-sublink"
                          href={buildUrl("claims", "", { q: id })}
                          title={"View Explorer claims for " + formatRefLabel(id)}
                        >
                          claims ↗
                        </a>
                      )}
                    </span>
                  ))}
                  {!step.readIds.length && !target && step.tool !== "evaluate_decision" && (
                    <span className="ev-trace-muted">
                      {step.tool === "search_claims" && graphLinks ? (
                        <a className="ev-trace-sublink" href={graphLinks.claimsHref}>
                          Browse {graphLinks.sliceLabel} claims ↗
                        </a>
                      ) : (
                        step.tool.startsWith("search_") ? "search query" : "lookup"
                      )}
                    </span>
                  )}
                </div>
                <span className="ev-trace-size">
                  {step.blocked
                    ? "blocked"
                    : step.isError
                      ? "error"
                      : isEmpty
                        ? "empty"
                        : formatBytes(step.resultBytes)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </details>
  );
}

export function RunArmResponseCard({
  armData,
  graphLinks,
}: {
  armData: InspectedArm;
  graphLinks?: ResolvedCaseGraphLinks;
}) {
  const [selectedCheck, setSelectedCheck] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<"formatted" | "raw">("formatted");
  const g = armData.grade;
  const lines = useMemo(() => (armData.result ? armData.result.split("\n") : []), [armData.result]);
  const evidenceEntries = useMemo(() => Object.entries(armData.evidence ?? {}), [armData.evidence]);
  const missedSet = useMemo(
    () => new Set([...(g?.missingCaveats ?? []), ...(g?.traps ?? []), ...(g?.missingFigures ?? [])]),
    [g],
  );
  const allChecks = useMemo(() => {
    const keys = new Set<string>();
    for (const [k] of evidenceEntries) keys.add(k);
    for (const k of g?.missingCaveats ?? []) keys.add(k);
    for (const k of g?.traps ?? []) keys.add(k);
    return [...keys];
  }, [evidenceEntries, g]);

  const highlightedLines = useMemo(() => {
    if (!selectedCheck) return new Set<number>();
    return new Set(armData.evidence?.[selectedCheck] ?? []);
  }, [selectedCheck, armData.evidence]);

  const pass = g?.overallPass === true;
  const answerOnlyPass = !pass && g?.answerPass === true && g?.citationPass === false;

  return (
    <div className={"ev-run-arm-pane" + (pass ? " is-pass" : "")}>
      <div className="ev-run-arm-pane-head">
        <div className="ev-run-arm-pane-title">
          <h3>{armLabel(armData.arm)}</h3>
          <span className={"ev-report-pill " + (pass ? "is-pass" : "is-fail")}>
            {pass ? <CheckCircle2 size={13} aria-hidden="true" /> : <XCircle size={13} aria-hidden="true" />}
            {pass ? "PASS" : "MISS"}
          </span>
          {answerOnlyPass && <span className="ev-arm-note is-warn">Reasoning passed · citation missed</span>}
        </div>
        <div className="ev-run-arm-pane-meta">
          {armData.telemetry.toolCalls !== undefined && (
            <span>
              {armData.telemetry.toolCalls} calls
              {armData.telemetry.emptyLookups ? ` (${armData.telemetry.emptyLookups} empty)` : ""}
            </span>
          )}
          {armData.telemetry.graphCalls !== undefined && <span>{armData.telemetry.graphCalls} graph-only</span>}
          {armData.telemetry.durationMs !== undefined && (
            <span>{Math.round(armData.telemetry.durationMs / 1000)}s</span>
          )}
          <CopyTextButton label="Copy output" text={armData.result} />
        </div>
      </div>

      {/* How this arm was graded */}
      {g && (
        <div className="ev-run-grading" aria-label={"Grading details for " + armLabel(armData.arm)}>
          <div className="ev-run-grading-head">
            <strong>How it was graded</strong>
            <div className="ev-run-grade-flags">
              {g.answerPass !== undefined && (
                <span className={"ev-grade-flag " + (g.answerPass ? "is-pass" : "is-fail")}>
                  Reasoning: {g.answerPass ? "Pass" : "Miss"}
                </span>
              )}
              {g.citationPass !== undefined && (
                <span className={"ev-grade-flag " + (g.citationPass ? "is-pass" : "is-fail")}>
                  Citations: {g.citationPass ? "Pass" : "Miss"}
                </span>
              )}
              {g.formatPass !== undefined && (
                <span className={"ev-grade-flag " + (g.formatPass ? "is-pass" : "is-fail")}>
                  Format: {g.formatPass ? "Pass" : "Miss"}
                </span>
              )}
              {g.strictPass !== undefined && (
                <span className={"ev-grade-flag " + (g.strictPass ? "is-pass" : "is-fail")}>
                  Strict JSON: {g.strictPass ? "Pass" : "Miss"}
                </span>
              )}
            </div>
          </div>

          {allChecks.length > 0 && (
            <div className="ev-run-checks">
              <span className="ev-run-checks-hint">
                {evidenceEntries.length > 0
                  ? "Rubric checks (click a check to highlight cited sections below):"
                  : "Rubric checks:"}
              </span>
              <div className="ev-run-check-pills">
                {allChecks.map(key => {
                  const missed = missedSet.has(key);
                  const cited = armData.evidence?.[key] ?? [];
                  const active = selectedCheck === key;
                  const canHighlight = cited.length > 0;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={
                        "ev-check-pill " +
                        (missed ? "is-miss" : "is-pass") +
                        (active ? " is-active" : "")
                      }
                      aria-pressed={canHighlight ? active : undefined}
                      disabled={!canHighlight}
                      onClick={() => canHighlight && setSelectedCheck(active ? null : key)}
                      title={
                        canHighlight
                          ? `Credited lines: ${cited.join(", ")}`
                          : missed
                            ? "Missed check"
                            : "Passed check"
                      }
                    >
                      {missed ? <XCircle size={12} aria-hidden="true" /> : <CheckCircle2 size={12} aria-hidden="true" />}
                      <span>{CHECK_LABELS[key] ?? key}</span>
                      {cited.length > 0 && <code>L{cited.slice(0, 4).join(",")}{cited.length > 4 ? "…" : ""}</code>}
                    </button>
                  );
                })}
                {selectedCheck && (
                  <button type="button" className="ev-check-clear" onClick={() => setSelectedCheck(null)}>
                    Clear highlight
                  </button>
                )}
              </div>
            </div>
          )}

          {(g.missingCaveats.length > 0 ||
            g.traps.length > 0 ||
            g.missingFigures.length > 0 ||
            g.missingReferences.length > 0 ||
            g.invalidCitations.length > 0 ||
            (g.unsupportedNumbers ?? 0) > 0) && (
            <div className="ev-run-misses">
              {g.missingCaveats.length > 0 && (
                <div><strong>Missed checks:</strong> {g.missingCaveats.join(", ")}</div>
              )}
              {g.traps.length > 0 && (
                <div><strong>Limit / traps missed:</strong> {g.traps.join(", ")}</div>
              )}
              {g.missingFigures.length > 0 && (
                <div><strong>Missing figures:</strong> {g.missingFigures.join(", ")}</div>
              )}
              {g.missingReferences.length > 0 && (
                <div><strong>Missing citations:</strong> {g.missingReferences.join(", ")}</div>
              )}
              {g.invalidCitations.length > 0 && (
                <div><strong>Invalid citations:</strong> {g.invalidCitations.join(", ")}</div>
              )}
              {(g.unsupportedNumbers ?? 0) > 0 && (
                <div><strong>Unsupported numbers:</strong> {g.unsupportedNumbers}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Structured Tool Trace with direct Explorer links */}
      <ToolTracePanel telemetry={armData.telemetry} graphLinks={graphLinks} />

      {/* Actual model response (Formatted Markdown default + Raw lines toggle) */}
      <div className="ev-run-output">
        <div className="ev-run-output-head">
          <div>
            <strong>Actual model response</strong>
            <span>
              {" "}· {lines.length} lines
              {selectedCheck && highlightedLines.size > 0
                ? ` · highlighting ${highlightedLines.size} lines cited for "${CHECK_LABELS[selectedCheck] ?? selectedCheck}"`
                : ""}
            </span>
          </div>
          <div className="ev-arm-grid-filters" role="group" aria-label="Response display format">
            <button type="button" aria-pressed={renderMode === "formatted"} onClick={() => setRenderMode("formatted")}>
              Formatted
            </button>
            <button type="button" aria-pressed={renderMode === "raw"} onClick={() => setRenderMode("raw")}>
              Raw lines
            </button>
          </div>
        </div>
        {armData.isError && !armData.result ? (
          <p className="ev-caption">Invocation failed before producing an answer.</p>
        ) : renderMode === "formatted" ? (
          <MarkdownResponse
            content={armData.result}
            highlightedLines={highlightedLines}
            ariaLabel={"Formatted response for " + armLabel(armData.arm)}
          />
        ) : (
          <div className="ev-run-lines" role="region" aria-label={"Response text for " + armLabel(armData.arm)}>
            {lines.map((line, i) => {
              const lineNo = i + 1;
              const isHit = highlightedLines.has(lineNo);
              return (
                <div key={lineNo} className={"ev-run-line" + (isHit ? " is-cited" : "")}>
                  <span className="ev-run-lineno" aria-hidden="true">{lineNo}</span>
                  <span className="ev-run-linetext">{line || "\u00a0"}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function RunCaseInspector({
  caseDetail,
  loading,
  error,
  initialArm,
  graphLinks,
}: {
  caseDetail: InspectedCaseDetail | null;
  loading: boolean;
  error?: string;
  initialArm?: string;
  graphLinks?: ResolvedCaseGraphLinks;
}) {
  const arms = caseDetail?.arms ?? [];
  const defaultPrimary =
    (initialArm && arms.some(a => a.arm === initialArm) ? initialArm : undefined) ??
    arms.find(a => a.arm === "guided-graph")?.arm ??
    arms[arms.length - 1]?.arm ??
    "";
  const defaultCompare =
    arms.find(a => a.arm === "full-graph" && a.arm !== defaultPrimary)?.arm ??
    arms.find(a => a.arm === "entities" && a.arm !== defaultPrimary)?.arm ??
    arms.find(a => a.arm !== defaultPrimary)?.arm ??
    "";

  const [mode, setMode] = useState<"single" | "compare">("single");
  const [selectedArm, setSelectedArm] = useState(defaultPrimary);
  const [compareArm, setCompareArm] = useState(defaultCompare);

  useEffect(() => {
    setSelectedArm(prev => (arms.some(a => a.arm === prev) ? prev : defaultPrimary));
    setCompareArm(prev => (arms.some(a => a.arm === prev && a.arm !== defaultPrimary) ? prev : defaultCompare));
  }, [caseDetail?.id, defaultPrimary, defaultCompare]);

  if (loading) {
    return (
      <div className="ev-run-inspector-loading" role="status">
        Loading exact prompt, archived model responses, and line-level grading…
      </div>
    );
  }
  if (error) {
    return <p className="ev-caption">Could not load archived responses for this case ({error}).</p>;
  }
  if (!caseDetail) {
    return <p className="ev-caption">No archived prompt or full model response was recorded for this run.</p>;
  }

  const primaryData = arms.find(a => a.arm === selectedArm) ?? arms[0];
  const secondaryData = arms.find(a => a.arm === compareArm) ?? arms.find(a => a.arm !== primaryData?.arm);

  return (
    <div className="ev-run-inspector">
      {/* Exact verbatim prompt */}
      <section className="ev-run-prompt-box" aria-label="Exact model prompt">
        <div className="ev-run-section-head">
          <div>
            <div className="ev-report-eyebrow">Exact prompt sent to the model</div>
            <h3>{caseDetail.title}</h3>
          </div>
          <CopyTextButton label="Copy prompt" text={caseDetail.question} />
        </div>
        <pre className="ev-run-prompt-pre">{caseDetail.question}</pre>
      </section>

      {/* Actual outputs & grading */}
      {arms.length > 0 && (
        <section className="ev-run-outputs-box" aria-label="Actual outputs and grading">
          <div className="ev-run-outputs-bar">
            <div className="ev-run-arm-tabs" role="tablist" aria-label="Select tool arm">
              {arms.map(a => {
                const pass = a.grade?.overallPass === true;
                const active = mode === "single" && a.arm === primaryData?.arm;
                return (
                  <button
                    key={a.arm}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode("single");
                      setSelectedArm(a.arm);
                    }}
                  >
                    <span>{armLabel(a.arm)}</span>
                    <b className={pass ? "ev-good" : "ev-miss"}>{pass ? "Pass" : "Miss"}</b>
                  </button>
                );
              })}
            </div>
            {arms.length >= 2 && (
              <button
                type="button"
                className={"ev-run-compare-toggle" + (mode === "compare" ? " is-active" : "")}
                aria-pressed={mode === "compare"}
                onClick={() => setMode(mode === "compare" ? "single" : "compare")}
              >
                <Columns2 size={14} aria-hidden="true" />
                {mode === "compare" ? "Single arm view" : "Compare 2 arms side by side"}
              </button>
            )}
          </div>

          {mode === "compare" && primaryData && secondaryData ? (
            <>
              <div className="ev-run-side-pickers">
                <label>
                  <span>Left arm</span>
                  <select value={secondaryData.arm} onChange={e => setCompareArm(e.target.value)}>
                    {arms.map(a => (
                      <option key={a.arm} value={a.arm}>
                        {armLabel(a.arm)} ({a.grade?.overallPass ? "Pass" : "Miss"})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Right arm</span>
                  <select value={primaryData.arm} onChange={e => setSelectedArm(e.target.value)}>
                    {arms.map(a => (
                      <option key={a.arm} value={a.arm}>
                        {armLabel(a.arm)} ({a.grade?.overallPass ? "Pass" : "Miss"})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="ev-run-side-by-side">
                <RunArmResponseCard key={secondaryData.arm} armData={secondaryData} graphLinks={graphLinks} />
                <RunArmResponseCard key={primaryData.arm} armData={primaryData} graphLinks={graphLinks} />
              </div>
            </>
          ) : (
            primaryData && <RunArmResponseCard key={primaryData.arm} armData={primaryData} graphLinks={graphLinks} />
          )}
        </section>
      )}
    </div>
  );
}

function useRunCasePages(detail?: Detail | null) {
  const pages = usePaginatedQuery(
    evals.cases,
    detail && detail.pages > 1 ? { key: detail.run.key } : "skip",
    { initialNumItems: 4 },
  );
  const more = pages.loadMore;
  useEffect(() => {
    if (pages.status === "CanLoadMore") more(8);
  }, [pages.status, more, pages.results.length]);
  return pages;
}

export function EvalRunPage({ runKey, params, tabs }: { runKey: string; params: URLSearchParams; tabs: ReactNode }) {
  const detail = useQuery(evals.detail, runKey ? { key: runKey, page: 0 } : "skip");
  const more = useRunCasePages(detail);
  const run = detail?.run;
  const allRows: EvalCase[] = useMemo(
    () => (detail ? [...detail.rows, ...more.results.flat()] : []),
    [detail, more.results],
  );
  const scenarioInputs = useQuery(
    evals.inputs,
    run && run.suite === modelSuite && run.inputs ? { suite: run.suite, version: run.inputs } : "skip",
  );
  const fetchReport = useAction(evalInspectRunResultsRef);

  const grouped = useMemo(() => {
    if (!run || !allRows.length) return [];
    const scope = new URLSearchParams(params);
    scope.delete("case");
    return groupDecisions([{ run, rows: allRows }], scenarioInputs ?? [], scope);
  }, [run, allRows, scenarioInputs, params]);

  const requestedCase = params.get("case") ?? "";
  const activeCase = grouped.find(q => q.id === requestedCase) ?? grouped[0];
  const activeCaseId = activeCase?.id ?? "";

  const [caseCache, setCaseCache] = useState<Record<string, InspectedCaseDetail | null>>({});
  const [loadingCase, setLoadingCase] = useState(false);
  const [inspectError, setInspectError] = useState<string | undefined>();

  useEffect(() => {
    if (!run || run.suite !== modelSuite || !run.report || !activeCaseId) return;
    const cacheKey = run.key + "::" + activeCaseId;
    if (cacheKey in caseCache) return;
    let cancelled = false;
    setLoadingCase(true);
    setInspectError(undefined);
    fetchReport({ key: run.key, caseId: activeCaseId })
      .then(res => {
        if (cancelled) return;
        setCaseCache(prev => ({ ...prev, [cacheKey]: res?.caseDetail ?? null }));
      })
      .catch(err => {
        if (cancelled) return;
        setInspectError(err instanceof Error ? err.message : "Failed to load archived report");
      })
      .finally(() => {
        if (!cancelled) setLoadingCase(false);
      });
    return () => {
      cancelled = true;
    };
  }, [run, activeCaseId, fetchReport, caseCache]);

  if (detail === undefined) return <Skeleton />;
  if (!detail || !run) {
    return (
      <div className="ev-run-page">
        <div className="ev-report-top">
          <nav className="ev-crumb" aria-label="Breadcrumb">
            <a href={buildUrl("evals", "", { suite: modelSuite })}>
              <ArrowLeft size={15} />
              Model comparison
            </a>
          </nav>
          {tabs}
        </div>
        <Empty>
          <h2>Run not found</h2>
          <p>No archived evaluation run matches <code>{runKey}</code>.</p>
          <a href={buildUrl("evals", "", { view: "history", suite: modelSuite })}>Browse run history</a>
        </Empty>
      </div>
    );
  }

  const evidence = evidenceRun(run);
  const core = coreRun(run);
  const chart = chartRun(run);
  const tools = evidence ? evidenceTools : modelTools;
  const { strict } = scenarioGrade(run, core ? new URLSearchParams() : params);
  const set = evidence ? evidenceSet(run) : undefined;
  const report = findReportByRunKey(run.key);
  const duration = run.durationMs != null ? value({ name: "Duration", value: run.durationMs, unit: "ms" }) : null;
  const s = status(run);
  const cacheKey = run.key + "::" + activeCaseId;
  const activeDetail = caseCache[cacheKey] ?? null;
  const activeGraph = activeCase ? graphLinksForCase(activeCase.id, activeCase.topic || activeCase.input?.group) : undefined;
  const shareUrl =
    typeof window !== "undefined"
      ? window.location.origin + buildUrl("evals", "runs/" + run.key, { case: activeCaseId || undefined })
      : buildUrl("evals", "runs/" + run.key, { case: activeCaseId || undefined });

  return (
    <div className="ev-run-page">
      <div className="ev-report-top">
        <nav className="ev-crumb" aria-label="Breadcrumb">
          <a href={buildUrl("evals", "", { suite: run.suite, set })}>
            <ArrowLeft size={15} />
            {run.suite === modelSuite ? "Model comparison" : run.suite}
          </a>
          <span>/</span>
          <a href={buildUrl("evals", "", { view: "history", suite: run.suite })}>Run history</a>
          <span>/</span>
          <code>{run.key.slice(0, 10)}</code>
        </nav>
        {tabs}
      </div>

      <header className="ev-report-hero ev-run-hero">
        <div className="ev-report-meta">
          <span className={"ev-badge is-" + s.kind}>{s.text}</span>
          <time dateTime={run.at}>{date(run.at)}</time>
          {scoreScope(run) && <><span>·</span><span>{scoreScope(run)}</span></>}
          {duration && <><span>·</span><span>{duration}</span></>}
          {run.commit && (
            <>
              <span>·</span>
              <code title={run.commit}>{run.commit.slice(0, 9)}{run.dirty ? " + changes" : ""}</code>
            </>
          )}
        </div>
        <div className="ev-run-hero-row">
          <div>
            <h1>{run.suite === modelSuite ? modelTitle(run) : run.suite} · {run.mode || "Evaluation run"}</h1>
            <p className="ev-report-lead">
              Dedicated single-run view with full arm comparison, exact prompts, formatted model responses, tool traces, and line-level grading.
            </p>
          </div>
          <div className="ev-run-hero-actions">
            <CopyTextButton label="Copy run link" text={shareUrl} />
            {report && (
              <a className="ev-report-btn" href={buildUrl("evals", "reports/" + report.slug)}>
                <FileText size={14} aria-hidden="true" />
                Report #{report.number}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </header>

      {evidence && (
        <section className="ev-panel">
          <EvidenceScores run={run} rows={allRows} params={params} standalone />
        </section>
      )}

      {grouped.length > 0 && (
        <section className="ev-panel ev-run-cases-panel" id="eval-cases">
          <div className="ev-run-cases-head">
            <div>
              <div className="ev-report-eyebrow">Case-by-case prompt, output &amp; grading inspector</div>
              <h2>Select a case ({grouped.length})</h2>
            </div>
          </div>

          <div className="ev-run-case-picker" role="tablist" aria-label="Cases in this run">
            {grouped.map(q => {
              const armRows = q.byModel[0] ?? [];
              const passed = armRows.filter(r => r?.state === "pass").length;
              const total = armRows.filter(r => r && r.state !== "gap").length;
              const selected = q.id === activeCaseId;
              return (
                <button
                  key={q.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={"ev-run-case-pill" + (selected ? " is-selected" : "")}
                  onClick={() => setParams({ case: q.id })}
                >
                  <code>{q.id}</code>
                  <span className="ev-run-case-score">{passed}/{total}</span>
                </button>
              );
            })}
          </div>

          {activeCase && (
            <div className="ev-run-case-body">
              <div className="ev-run-case-titlebar">
                <div>
                  {activeCase.topic && <span className="ev-scenario-topic">{activeCase.topic}</span>}
                  <h3>{activeCase.title} <code>{activeCase.id}</code></h3>
                </div>
                <a
                  className="ev-report-btn is-subtle"
                  href={buildUrl("evals", "runs/" + run.key, { case: activeCase.id })}
                >
                  <Link2 size={13} aria-hidden="true" />
                  Case permalink
                </a>
              </div>

              {activeGraph && (
                <div className="ev-case-graph-bar" aria-label="Explorer decisions and claims for this case">
                  <span className="ev-case-graph-label">Explorer graph:</span>
                  <a className="ev-graph-decision" href={activeGraph.decisionHref}>
                    <GitFork size={13} aria-hidden="true" />
                    {activeGraph.decisionLabel}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                  <a className="ev-graph-slice-claims" href={activeGraph.claimsHref}>
                    <Quote size={12} aria-hidden="true" />
                    {activeGraph.sliceLabel} claims
                  </a>
                  {activeGraph.claims.map(claim => (
                    <a key={claim.id} href={claim.href} className="ev-graph-claim-chip">
                      <code>{claim.id}</code>
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}

              <ArmOutcomesGrid
                q={activeCase}
                run={run}
                tools={tools}
                evidence={evidence}
                chart={chart}
                strict={strict}
                corpus={core}
                standalone
              />

              <RunCaseInspector
                caseDetail={activeDetail}
                loading={loadingCase && !(cacheKey in caseCache)}
                error={inspectError}
                initialArm={params.get("arm") ?? undefined}
                graphLinks={activeGraph}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
