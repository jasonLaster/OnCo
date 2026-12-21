import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useAction } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  GitFork,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  evalInspectRunResultsRef,
  type InspectedArm,
  type InspectedCaseDetail,
  type InspectedRunSummary,
  type InspectedToolStep,
} from "../EvalRunPage";
import { graphLinksForCase } from "../evalGraphLinks";
import { label as reviewArmLabel } from "../review/model";
import { atlasNodeHref } from "./atlasModel";
import {
  collectTraceRecordIds,
  pickDefaultTraceArm,
  stepToAtlasNodeKey,
  type GraphTraceParams,
} from "./evalTraceModel";

const traceCache = new Map<string, Promise<InspectedRunSummary | null>>();

export const TRACE_HEIGHT_STORAGE_KEY = "onco.atlas.traceHeight";
export const TRACE_DEFAULT_HEIGHT = 252;
export const TRACE_MIN_HEIGHT = 160;
const TRACE_MAX_RATIO = 0.8;
const TRACE_CANVAS_RESERVE = 160;

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function maxTraceDockHeight(canvasHeight?: number): number {
  const containerH =
    canvasHeight && canvasHeight > 0
      ? canvasHeight
      : typeof window !== "undefined"
        ? Math.max(0, window.innerHeight - 110)
        : 640;
  const byRatio = Math.round(containerH * TRACE_MAX_RATIO);
  const byReserve = Math.round(containerH - TRACE_CANVAS_RESERVE);
  return Math.max(TRACE_MIN_HEIGHT, Math.min(byRatio, byReserve));
}

export function clampTraceDockHeight(raw: number, canvasHeight?: number): number {
  const max = maxTraceDockHeight(canvasHeight);
  return Math.min(max, Math.max(TRACE_MIN_HEIGHT, Math.round(raw)));
}

export function nextTraceDockHeightForDrag(
  startHeight: number,
  startY: number,
  currentY: number,
  canvasHeight?: number,
): number {
  return clampTraceDockHeight(startHeight + (startY - currentY), canvasHeight);
}

export function nextTraceDockHeightForKey(
  currentHeight: number,
  key: string,
  shiftKey = false,
  canvasHeight?: number,
): number | null {
  const step = shiftKey ? 72 : 24;
  const diff = key === "ArrowUp" ? step : key === "ArrowDown" ? -step : 0;
  if (!diff) return null;
  return clampTraceDockHeight(currentHeight + diff, canvasHeight);
}

export function readStoredTraceHeight(storage?: Pick<Storage, "getItem"> | null): number | undefined {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return undefined;
  try {
    const raw = store.getItem(TRACE_HEIGHT_STORAGE_KEY);
    if (raw == null || raw === "") return undefined;
    const v = Number(raw);
    return Number.isFinite(v) && v >= TRACE_MIN_HEIGHT ? Math.round(v) : undefined;
  } catch {
    return undefined;
  }
}

export function writeStoredTraceHeight(
  px: number | undefined,
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return;
  try {
    if (px === undefined) {
      store.removeItem(TRACE_HEIGHT_STORAGE_KEY);
    } else {
      store.setItem(TRACE_HEIGHT_STORAGE_KEY, String(Math.round(px)));
    }
  } catch {
    /* ignore */
  }
}

export function TraceDockDivider({
  height,
  onResize,
  onReset,
}: {
  height: number;
  onResize: (px: number) => void;
  onReset: () => void;
}) {
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const getCanvasHeight = (el: HTMLElement | null): number | undefined => {
    const canvas = el?.closest<HTMLElement>(".atlas-canvas") ?? el?.parentElement?.parentElement;
    return canvas && canvas.clientHeight > 0 ? canvas.clientHeight : undefined;
  };

  const stopDrag = (el: HTMLElement, pointerId?: number) => {
    if (pointerId !== undefined && el.hasPointerCapture?.(pointerId)) {
      try {
        el.releasePointerCapture(pointerId);
      } catch {
        /* ignore */
      }
    }
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <div
      className={"trace-dock-divider" + (dragging ? " is-dragging" : "")}
      role="separator"
      tabIndex={0}
      aria-label="Resize eval trace dock"
      aria-orientation="horizontal"
      aria-valuemin={TRACE_MIN_HEIGHT}
      aria-valuenow={Math.round(height)}
      title="Drag to resize · Double-click to reset"
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.preventDefault();
        const el = e.currentTarget;
        el.setPointerCapture?.(e.pointerId);
        dragRef.current = {
          startY: e.clientY,
          startH: el.parentElement?.offsetHeight || height || TRACE_DEFAULT_HEIGHT,
        };
        setDragging(true);
      }}
      onPointerMove={e => {
        if (!dragRef.current) return;
        if (e.currentTarget.hasPointerCapture && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        onResize(
          nextTraceDockHeightForDrag(
            dragRef.current.startH,
            dragRef.current.startY,
            e.clientY,
            getCanvasHeight(e.currentTarget),
          ),
        );
      }}
      onPointerUp={e => {
        if (!dragRef.current) return;
        stopDrag(e.currentTarget, e.pointerId);
      }}
      onPointerCancel={e => {
        if (!dragRef.current) return;
        stopDrag(e.currentTarget, e.pointerId);
      }}
      onLostPointerCapture={() => {
        dragRef.current = null;
        setDragging(false);
      }}
      onDoubleClick={e => {
        e.preventDefault();
        onReset();
      }}
      onKeyDown={e => {
        const current = e.currentTarget.parentElement?.offsetHeight || height || TRACE_DEFAULT_HEIGHT;
        const next = nextTraceDockHeightForKey(current, e.key, e.shiftKey, getCanvasHeight(e.currentTarget));
        if (next === null) return;
        e.preventDefault();
        onResize(next);
      }}
    />
  );
}

type TraceFilter = "all" | "nodes" | "searches" | "drafts";

function toolCategory(step: InspectedToolStep): "draft" | "search" | "claim" | "decision" | "entity" {
  if (step.draft || step.tool === "create_claim" || step.tool === "create_decision") return "draft";
  if (step.tool.startsWith("search_")) return "search";
  if (step.tool === "evaluate_decision") return "decision";
  if (step.tool === "get_claim" || step.tool === "get_cohort" || step.tool === "get_supersession") return "claim";
  return "entity";
}

function stepTargetPreview(step: InspectedToolStep): string {
  if (step.draft) {
    return "statement" in step.draft ? `${step.draft.id} · ${step.draft.statement}` : `${step.draft.id} · ${step.draft.title}`;
  }
  const t = step.target;
  if (t?.query) return `“${t.query}”`;
  if (t?.claimId) return t.claimId;
  if (t?.modelId) return t.modelId;
  if (t?.pmid) return `PMID ${t.pmid}`;
  if (t?.entityId) return t.entityId;
  if (t?.cohortId || t?.resultId || t?.id) return t.cohortId || t.resultId || t.id || "";
  if (step.readIds.length > 0) return step.readIds.slice(0, 3).join(", ");
  return "";
}

function formatBytes(bytes?: number): string {
  if (bytes == null) return "";
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export function EvalTraceDockBody({
  trace,
  summary,
  loading,
  failed,
  activeSliceId,
  params,
  onNavigate,
  onClose,
}: {
  trace: GraphTraceParams;
  summary: InspectedRunSummary | null | undefined;
  loading: boolean;
  failed: boolean;
  activeSliceId?: string;
  params: URLSearchParams;
  onNavigate: (dest: string, replace?: boolean) => void;
  onClose: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [filter, setFilter] = useState<TraceFilter>("all");
  const dockRef = useRef<HTMLElement>(null);
  const [dockHeight, setDockHeight] = useState<number | undefined>(undefined);
  const restoreHeightRef = useRef<number | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const saved = readStoredTraceHeight();
    if (saved !== undefined) {
      setDockHeight(saved);
    }
  }, []);

  const getCanvasHeight = (): number | undefined => {
    const canvas = dockRef.current?.closest<HTMLElement>(".atlas-canvas") ?? dockRef.current?.parentElement;
    return canvas && canvas.clientHeight > 0 ? canvas.clientHeight : undefined;
  };

  const handleResize = (px: number) => {
    setDockHeight(px);
    writeStoredTraceHeight(px);
  };

  const handleResetHeight = () => {
    setDockHeight(undefined);
    restoreHeightRef.current = undefined;
    writeStoredTraceHeight(undefined);
  };

  const tallCutoff =
    dockHeight !== undefined ? Math.min(420, Math.round(maxTraceDockHeight(getCanvasHeight()) * 0.85)) : 420;
  const isTall = dockHeight !== undefined && dockHeight >= tallCutoff;

  const toggleTallHeight = () => {
    const canvasH = getCanvasHeight();
    const targetTall = clampTraceDockHeight(canvasH ? canvasH * 0.75 : 540, canvasH);
    const cutoff = Math.min(420, Math.round(maxTraceDockHeight(canvasH) * 0.85));
    const currentRendered = dockRef.current?.offsetHeight || dockHeight || TRACE_DEFAULT_HEIGHT;
    if (currentRendered >= cutoff) {
      const prev = restoreHeightRef.current;
      restoreHeightRef.current = undefined;
      if (prev !== undefined && prev < cutoff) {
        handleResize(clampTraceDockHeight(prev, canvasH));
      } else {
        handleResetHeight();
      }
    } else {
      restoreHeightRef.current = dockHeight;
      handleResize(targetTall);
    }
  };

  const detail: InspectedCaseDetail | null = summary?.caseDetail ?? null;
  const arms = detail?.arms ?? [];
  const activeArm: InspectedArm | undefined = useMemo(
    () => pickDefaultTraceArm(arms, trace.arm),
    [arms, trace.arm],
  );
  const steps = activeArm?.telemetry.toolSteps ?? [];
  const caseRef = detail ? graphLinksForCase(detail.id, detail.category) : graphLinksForCase(trace.caseId);
  const fallbackSliceId = activeSliceId || caseRef?.sliceId;
  const fallbackDecisionId = caseRef?.decisionId;
  const paired = Boolean(detail?.category?.startsWith("One question"));

  const nodeSteps = useMemo(
    () => steps.filter(s => Boolean(stepToAtlasNodeKey(s, fallbackSliceId, fallbackDecisionId))),
    [steps, fallbackSliceId, fallbackDecisionId],
  );
  const searchSteps = useMemo(() => steps.filter(s => s.tool.startsWith("search_")), [steps]);
  const draftSteps = useMemo(
    () => steps.filter(s => Boolean(s.draft) || s.tool === "create_claim" || s.tool === "create_decision"),
    [steps],
  );

  const visibleSteps = useMemo(() => {
    if (filter === "nodes") return nodeSteps;
    if (filter === "searches") return searchSteps;
    if (filter === "drafts") return draftSteps;
    return steps;
  }, [filter, steps, nodeSteps, searchSteps, draftSteps]);

  const activeStep = useMemo(() => {
    if (trace.step) {
      const exact = steps.find(s => s.index === trace.step);
      if (exact) return exact;
    }
    return visibleSteps[0] ?? steps[0];
  }, [steps, visibleSteps, trace.step]);

  const activeStepPos = activeStep ? visibleSteps.findIndex(s => s.index === activeStep.index) : -1;

  function selectStep(step: InspectedToolStep) {
    const nodeKey = stepToAtlasNodeKey(step, fallbackSliceId, fallbackDecisionId);
    if (nodeKey) {
      onNavigate(
        atlasNodeHref(nodeKey, params, {
          run: trace.runKey,
          case: trace.caseId,
          arm: activeArm?.arm ?? trace.arm,
          step: String(step.index),
        }),
      );
      return;
    }
    const next = new URLSearchParams(params);
    next.set("run", trace.runKey);
    next.set("case", trace.caseId);
    if (activeArm?.arm) next.set("arm", activeArm.arm);
    next.set("step", String(step.index));
    onNavigate(`/graph?${next.toString()}`, true);
  }

  function switchArm(nextArm: string) {
    const next = new URLSearchParams(params);
    next.set("run", trace.runKey);
    next.set("case", trace.caseId);
    next.set("arm", nextArm);
    next.delete("step");
    onNavigate(`/graph?${next.toString()}`, true);
  }

  const evalBackHref = `/evals/${encodeURIComponent(trace.runKey)}?case=${encodeURIComponent(trace.caseId)}${
    activeArm ? `&arm=${encodeURIComponent(activeArm.arm)}` : ""
  }&view=Tools`;

  const selectedNodeKey = activeStep ? stepToAtlasNodeKey(activeStep, fallbackSliceId, fallbackDecisionId) : undefined;
  const activeStepHref = selectedNodeKey
    ? atlasNodeHref(selectedNodeKey, params, {
        run: trace.runKey,
        case: trace.caseId,
        arm: activeArm?.arm ?? trace.arm,
        step: String(activeStep!.index),
      })
    : undefined;

  const dockStyle =
    dockHeight !== undefined ? ({ "--atlas-trace-h": `${dockHeight}px` } as CSSProperties) : undefined;

  return (
    <section
      ref={dockRef}
      className={"atlas-trace-dock" + (collapsed ? " is-collapsed" : "")}
      style={dockStyle}
      aria-label="Evaluation tool trace"
    >
      {!collapsed && (
        <TraceDockDivider
          height={dockHeight ?? TRACE_DEFAULT_HEIGHT}
          onResize={handleResize}
          onReset={handleResetHeight}
        />
      )}
      <div className="trace-dock-head">
        <div className="trace-dock-title">
          <span className="trace-dock-kicker">
            <Wrench size={13} />
            Eval trace
          </span>
          <strong title={detail?.title || trace.caseId}>{detail?.title || trace.caseId}</strong>
          {arms.length > 0 && activeArm && (
            <select
              className="trace-arm-select"
              aria-label="Trace arm"
              value={activeArm.arm}
              onChange={e => switchArm(e.target.value)}
            >
              {arms.map(a => (
                <option key={a.arm} value={a.arm}>
                  {reviewArmLabel(a.arm, summary?.graphSkill, paired)} ({a.telemetry.toolSteps?.length ?? 0} steps)
                </option>
              ))}
            </select>
          )}
          {activeArm?.grade?.overallPass != null && (
            <span className={"trace-verdict " + (activeArm.grade.overallPass ? "is-pass" : "is-miss")}>
              {activeArm.grade.overallPass ? "Pass" : "Miss"}
            </span>
          )}
        </div>

        <div className="trace-dock-controls">
          {visibleSteps.length > 0 && (
            <div className="trace-stepper">
              <button
                type="button"
                className="atlas-btn"
                aria-label="Previous tool step"
                disabled={activeStepPos <= 0}
                onClick={() => activeStepPos > 0 && selectStep(visibleSteps[activeStepPos - 1]!)}
              >
                <ArrowLeft size={14} />
              </button>
              <span>
                Step {activeStep?.index ?? 1} / {steps.length}
              </span>
              <button
                type="button"
                className="atlas-btn"
                aria-label="Next tool step"
                disabled={activeStepPos < 0 || activeStepPos >= visibleSteps.length - 1}
                onClick={() =>
                  activeStepPos >= 0 &&
                  activeStepPos < visibleSteps.length - 1 &&
                  selectStep(visibleSteps[activeStepPos + 1]!)
                }
              >
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          <a className="trace-back-link" href={evalBackHref}>
            <ArrowLeft size={13} />
            Back to eval
          </a>

          {!collapsed && (
            <button
              type="button"
              className="atlas-btn"
              aria-label={isTall ? "Restore trace dock height" : "Expand trace dock taller"}
              aria-pressed={isTall}
              title={isTall ? "Restore trace dock height" : "Expand trace dock taller"}
              onClick={toggleTallHeight}
            >
              {isTall ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          )}

          <button
            type="button"
            className="atlas-btn"
            aria-label={collapsed ? "Expand trace dock" : "Collapse trace dock"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(c => !c)}
          >
            {collapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          <button
            type="button"
            className="atlas-btn"
            aria-label="Close eval trace"
            title="Close eval trace"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {loading ? (
            <div className="trace-dock-status" role="status">
              Loading tool trace from archive…
            </div>
          ) : failed ? (
            <div className="trace-dock-status" role="alert">
              Couldn’t load this eval trace.{" "}
              <a href={evalBackHref}>Open in Evals</a>
            </div>
          ) : !steps.length ? (
            <div className="trace-dock-status">
              No archived tool steps for {activeArm ? reviewArmLabel(activeArm.arm, summary?.graphSkill, paired) : "this arm"}.
            </div>
          ) : (
            <>
              <div className="trace-dock-filters" role="group" aria-label="Filter trace steps">
                <button
                  type="button"
                  className="trace-filter-pill"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                >
                  All tools <b>{steps.length}</b>
                </button>
                <button
                  type="button"
                  className="trace-filter-pill"
                  aria-pressed={filter === "nodes"}
                  onClick={() => setFilter("nodes")}
                >
                  <GitFork size={12} />
                  Graph nodes <b>{nodeSteps.length}</b>
                </button>
                {searchSteps.length > 0 && (
                  <button
                    type="button"
                    className="trace-filter-pill"
                    aria-pressed={filter === "searches"}
                    onClick={() => setFilter("searches")}
                  >
                    <Search size={12} />
                    Searches <b>{searchSteps.length}</b>
                  </button>
                )}
                {draftSteps.length > 0 && (
                  <button
                    type="button"
                    className="trace-filter-pill is-draft"
                    aria-pressed={filter === "drafts"}
                    onClick={() => setFilter("drafts")}
                  >
                    <Sparkles size={12} />
                    Created drafts <b>{draftSteps.length}</b>
                  </button>
                )}
              </div>

              <div className="trace-dock-body">
                <ol className="trace-step-list" aria-label="Tool calls">
                  {visibleSteps.map(step => {
                    const isSelected = activeStep?.index === step.index;
                    const cat = toolCategory(step);
                    const preview = stepTargetPreview(step);
                    const hasNode = Boolean(stepToAtlasNodeKey(step, fallbackSliceId, fallbackDecisionId));
                    const meta = step.blocked
                      ? "Blocked"
                      : step.isError
                        ? "Error"
                        : step.draft
                          ? "Draft"
                          : step.matches
                            ? `${step.matches.length} hits`
                            : step.found === false
                              ? "Empty"
                              : formatBytes(step.resultBytes);

                    return (
                      <li key={step.index}>
                        <button
                          type="button"
                          className={"trace-step-btn" + (isSelected ? " is-active" : "")}
                          aria-current={isSelected ? "step" : undefined}
                          onClick={() => selectStep(step)}
                        >
                          <span className="trace-step-num">#{step.index}</span>
                          <span className={"trace-tool-tag is-" + cat}>{step.tool.replaceAll("_", " ")}</span>
                          <span className="trace-step-preview">{preview || "—"}</span>
                          {hasNode && <span className="trace-node-dot" title="Links to a node in Graph UI" />}
                          {meta && <small className="trace-step-meta">{meta}</small>}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {activeStep && (
                  <div className="trace-step-detail">
                    <div className="trace-detail-head">
                      <div>
                        <span className="trace-step-num">Step #{activeStep.index}</span>{" "}
                        <strong>{activeStep.tool.replaceAll("_", " ")}</strong>
                        {activeStep.resultBytes != null && (
                          <small> · {formatBytes(activeStep.resultBytes)}</small>
                        )}
                      </div>
                      {activeStepHref && (
                        <a className="trace-focus-btn" href={activeStepHref}>
                          <GitFork size={13} />
                          Focus in Graph <ArrowRight size={13} />
                        </a>
                      )}
                    </div>

                    {activeStep.target?.query && (
                      <div className="trace-detail-query">
                        Query: <code>“{activeStep.target.query}”</code>
                        {[
                          activeStep.target.kind && `kind:${activeStep.target.kind}`,
                          activeStep.target.cancer && `cancer:${activeStep.target.cancer}`,
                          activeStep.target.drug && `drug:${activeStep.target.drug}`,
                        ]
                          .filter(Boolean)
                          .map(tag => (
                            <span key={tag} className="trace-filter-chip">
                              {tag}
                            </span>
                          ))}
                      </div>
                    )}

                    {activeStep.draft && (
                      <div className="trace-draft-box">
                        <div className="trace-draft-kicker">Session draft · Created by agent</div>
                        {"statement" in activeStep.draft ? (
                          <>
                            <p className="trace-draft-statement">{activeStep.draft.statement}</p>
                            <p className="trace-draft-limit">
                              <b>Limitation:</b> {activeStep.draft.limitation}
                            </p>
                            {activeStep.draft.premises.length > 0 && (
                              <div className="trace-chip-row">
                                <span>Premises:</span>
                                {activeStep.draft.premises.map(pid => (
                                  <a
                                    key={pid}
                                    className="trace-record-chip"
                                    href={atlasNodeHref(
                                      fallbackSliceId ? `claim:${fallbackSliceId}/${pid}` : `claim:${pid}`,
                                      params,
                                    )}
                                  >
                                    {pid}
                                  </a>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <p className="trace-draft-statement">{activeStep.draft.title}</p>
                            <div className="trace-draft-options">
                              {activeStep.draft.options.map((opt, idx) => (
                                <div key={idx} className="trace-draft-opt">
                                  <b>{opt.label}</b>
                                  {opt.supports.length > 0 && (
                                    <div className="trace-chip-row">
                                      <span>For:</span>
                                      {opt.supports.map(cid => (
                                        <a
                                          key={cid}
                                          className="trace-record-chip"
                                          href={atlasNodeHref(
                                            fallbackSliceId ? `claim:${fallbackSliceId}/${cid}` : `claim:${cid}`,
                                            params,
                                          )}
                                        >
                                          {cid}
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                  {opt.opposes.length > 0 && (
                                    <div className="trace-chip-row">
                                      <span>Against:</span>
                                      {opt.opposes.map(cid => (
                                        <a
                                          key={cid}
                                          className="trace-record-chip"
                                          href={atlasNodeHref(
                                            fallbackSliceId ? `claim:${fallbackSliceId}/${cid}` : `claim:${cid}`,
                                            params,
                                          )}
                                        >
                                          {cid}
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {activeStep.matches && activeStep.matches.length > 0 && (
                      <div className="trace-matches-box">
                        <div className="trace-sublabel">
                          {activeStep.tool === "search_papers"
                            ? `Ranked paper matches (${activeStep.matches.length})`
                            : `Ranked matches (${activeStep.matches.length}) — click any claim or model to focus in Graph`}
                        </div>
                        <ol className="trace-match-list">
                          {activeStep.matches.map((m, idx) => {
                            if ("pmid" in m) {
                              const cleanPmid = m.pmid.trim().replace(/^PMID\s*/i, "");
                              return (
                                <li key={idx}>
                                  <a
                                    href={atlasNodeHref(`entity:${cleanPmid}`, params, { step: String(activeStep.index) })}
                                    className="trace-match-link"
                                  >
                                    <span className="trace-match-kind">{m.year ? `paper · ${m.year}` : "paper"}</span>
                                    <strong>PMID {cleanPmid}</strong>
                                    <span>{m.title}</span>
                                  </a>
                                </li>
                              );
                            }
                            const matchNodeKey =
                              m.kind === "model"
                                ? fallbackSliceId
                                  ? `decision:${fallbackSliceId}/${m.id}`
                                  : `decision:${m.id}`
                                : m.kind === "cohort"
                                  ? undefined
                                  : fallbackSliceId
                                    ? `claim:${fallbackSliceId}/${m.id}`
                                    : `claim:${m.id}`;
                            return (
                              <li key={idx}>
                                {matchNodeKey ? (
                                  <a
                                    href={atlasNodeHref(matchNodeKey, params, { step: String(activeStep.index) })}
                                    className="trace-match-link"
                                  >
                                    <span className="trace-match-kind">{m.kind}</span>
                                    <strong>{m.id}</strong>
                                    <span>{m.statement}</span>
                                  </a>
                                ) : (
                                  <div className="trace-match-link is-static">
                                    <span className="trace-match-kind">{m.kind}</span>
                                    <strong>{m.id}</strong>
                                    <span>{m.statement}</span>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    )}

                    {activeStep.readIds.length > 0 && (
                      <div className="trace-chip-row">
                        <span>Records read:</span>
                        {activeStep.readIds.map(rid => {
                          const clean = rid.replace(/^PMID\s*/i, "").trim();
                          return (
                            <a
                              key={rid}
                              className="trace-record-chip"
                              href={atlasNodeHref(`entity:${clean}`, params, { step: String(activeStep.index) })}
                            >
                              {/^\d+$/.test(clean) ? `PMID ${clean}` : clean}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

export function EvalTraceDock({
  trace,
  activeSliceId,
  params,
  onNavigate,
  onTraceRecordIds,
  onClose,
}: {
  trace: GraphTraceParams;
  activeSliceId?: string;
  params: URLSearchParams;
  onNavigate: (dest: string, replace?: boolean) => void;
  onTraceRecordIds?: (ids: Set<string>) => void;
  onClose: () => void;
}) {
  const inspect = useAction(evalInspectRunResultsRef);
  const cacheKey = `${trace.runKey}/${trace.caseId}`;
  const [summary, setSummary] = useState<InspectedRunSummary | null | "failed">();

  useEffect(() => {
    let active = true;
    const req = traceCache.get(cacheKey) ?? inspect({ key: trace.runKey, caseId: trace.caseId });
    traceCache.set(cacheKey, req);
    if (traceCache.size > 24) traceCache.delete(traceCache.keys().next().value!);
    req.then(
      val => {
        if (active) setSummary(val);
      },
      () => {
        traceCache.delete(cacheKey);
        if (active) setSummary("failed");
      },
    );
    return () => {
      active = false;
    };
  }, [inspect, cacheKey, trace.runKey, trace.caseId]);

  const activeArm = useMemo(() => {
    if (!summary || summary === "failed" || !summary.caseDetail) return undefined;
    return pickDefaultTraceArm(summary.caseDetail.arms, trace.arm);
  }, [summary, trace.arm]);

  useEffect(() => {
    if (!onTraceRecordIds) return;
    onTraceRecordIds(collectTraceRecordIds(activeArm?.telemetry.toolSteps));
  }, [activeArm, onTraceRecordIds]);

  return (
    <EvalTraceDockBody
      trace={trace}
      summary={summary === "failed" ? null : summary}
      loading={summary === undefined}
      failed={summary === "failed"}
      activeSliceId={activeSliceId}
      params={params}
      onNavigate={onNavigate}
      onClose={onClose}
    />
  );
}
