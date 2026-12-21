import { useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { ArrowLeft, ArrowRight, Copy, Check, ChevronDown, GitFork } from "lucide-react";
import type {
  InspectedCaseDetail,
  InspectedArm,
  InspectedToolStep,
  InspectedClaimMatch,
  InspectedPaperMatch,
} from "../EvalRunPage";
import type { EvalInput } from "../evalData";
import { graphLinksForCase } from "../evalGraphLinks";
import { claimHref, decisionHref } from "../evidence/links";
import { graphTraceHref, initialGraphTargetForCase, isGraphArm } from "../evidence/evalTraceModel";
import { InlineRecordMeta, RecordLink } from "./Preview";
import { CaseJudgeSummaryCard } from "./JudgeSummary";
import { visibleArms, label, citedLines, caseUrl, entityRecordHref, targetHref, type Scenario } from "./model";

export function Copier({ value, title }: { value: string; title: string }) {
  const [status, set] = useState("");
  return (
    <button
      className="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          set("Copy unavailable");
        }
        setTimeout(() => set(""), 1800);
      }}
    >
      {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
      {status || title}
    </button>
  );
}

function ResponseMarkdown({ children }: { children: string }) {
  return (
    <Markdown
      skipHtml
      remarkPlugins={[gfm]}
      components={{
        table: ({ children }) => <table tabIndex={0}>{children}</table>,
        img: () => null,
        a: ({ href, children }) =>
          href && /^https?:\/\//.test(href) ? (
            <a href={href} rel="noreferrer" target="_blank">
              {children}
            </a>
          ) : (
            <>{children}</>
          ),
      }}
    >
      {children}
    </Markdown>
  );
}

const verdict = (s?: boolean) => (s === true ? "Pass" : s === false ? "Miss" : "Unscored");
function Grading({ answer: a, input }: { answer: InspectedArm; input?: EvalInput }) {
  const g = a.grade;
  if (!g) return <p>No grade available.</p>;
  const names = new Map(input?.rubric?.map((r) => [r[1], r[2]]));
  if (a.evidence && "choice" in a.evidence && "forecast" in a.evidence) {
    names.set("choice", "One decision-relevant question");
    names.set("forecast", "Provisional choice and both predictions");
    names.set("evidence", "Latest trial evidence and eligibility boundaries");
    names.set("first", "Response to the first reply");
    names.set("second", "Response to the second reply");
    names.set("limit", "Evidence and patient-specific uncertainty");
  }
  const missed = [...g.missingCaveats, ...g.traps, ...g.missingFigures];
  return (
    <div className="grading">
      {a.evidence ? (
        Object.entries(a.evidence).map(([id, lines]) => {
          const quotes = citedLines(a.result, lines);
          const name = names.get(id) || id;
          return (
            <details key={id} className="criterion">
              <summary>
                <span className={lines.length ? "positive" : "negative"}>
                  {lines.length ? "Pass" : "Miss"}
                </span>{" "}
                {name}
                <ChevronDown size={15} />
              </summary>
              {quotes.length ? (
                quotes.map((q) => (
                  <div key={q.n} className="excerpt">
                    <b>L{q.n}</b>
                    <div className="excerpt-body">
                      <ResponseMarkdown>{q.text}</ResponseMarkdown>
                    </div>
                  </div>
                ))
              ) : (
                <p>No lines credited by the judge.</p>
              )}
            </details>
          );
        })
      ) : (
        <>
          {missed.length > 0 && <p>Missed checks · {missed.map((k) => names.get(k) || k).join(", ")}</p>}
          {(["formatPass", "figurePass", "caveatPass", "trapAvoided", "strictPass"] as const).map(
            (k) =>
              typeof g[k] === "boolean" && (
                <p key={k}>
                  {
                    {
                      formatPass: "Format",
                      figurePass: "Figures",
                      caveatPass: "Caveats",
                      trapAvoided: "Avoided traps",
                      strictPass: "Strict grading",
                    }[k]
                  }{" "}
                  · {verdict(g[k])}
                </p>
              ),
          )}
        </>
      )}
      {g.missingReferences.length > 0 && (
        <p>Missing sources · {g.missingReferences.map((k) => names.get(k) || k).join(", ")}</p>
      )}
      {g.invalidCitations.length > 0 && <p>Invalid citations · {g.invalidCitations.join(", ")}</p>}
      {input?.records?.length ? (
        <p>
          Reference set ·{" "}
          {input.records.map((r) => (
            <a key={r} href={entityRecordHref(r)}>
              {r}{" "}
            </a>
          ))}
        </p>
      ) : null}
      {a.evidence && (
        <p className="note">
          Expand a check for the judge’s evidence. Line numbers count non-empty lines in the original answer.
        </p>
      )}
    </div>
  );
}
function StepLink({ arm, index, label }: { arm: string; index: number; label: string }) {
  return (
    <button
      onClick={() => {
        const row = document.getElementById(arm + "-step-" + index);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: "start" });
      }}
    >
      {label}
    </button>
  );
}

function formatRecordLabel(raw: string): string {
  const clean = raw.trim().replace(/^PMID\s*/i, "");
  return /^\d+$/.test(clean) ? `PMID ${clean}` : clean;
}

function humanizeSlug(raw: string): string {
  const clean = raw.replace(/[-_]+/g, " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : raw;
}

function toolTone(tool: string, isDraft = false): string {
  if (isDraft || tool === "create_claim" || tool === "create_decision") return "is-draft";
  if (tool.startsWith("search_")) return "is-search";
  if (tool === "evaluate_decision") return "is-decision";
  if (tool === "get_claim" || tool === "get_cohort" || tool === "get_supersession") return "is-claim";
  if (tool === "ask_care_team") return "is-care";
  return "is-entity";
}

function formatToolName(tool: string): string {
  const clean = tool.replaceAll("_", " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : tool;
}

function DraftRecord({
  step,
  steps,
  arm,
}: {
  step: InspectedToolStep;
  steps: InspectedToolStep[];
  arm: string;
}) {
  const ref = (id: string) => {
    const source = steps.find((s) => s.draft?.id === id);
    return source ? (
      <StepLink arm={arm} index={source.index} label={id + " · step " + source.index} />
    ) : (
      <RecordLink claim id={id} href={targetHref({ claimId: id })!} />
    );
  };
  const links = (title: string, ids: string[]) =>
    ids.length > 0 && (
      <div className="draft-refs">
        <b>{title}</b>
        {ids.map((id) => (
          <span key={id}>{ref(id)}</span>
        ))}
      </div>
    );
  const d = step.draft;
  if (!d) {
    const id = step.target?.modelId || step.target?.id;
    return (
      <div className="trace-step-card">
        <div className="trace-step-head">
          <span className={"trace-tool-pill " + toolTone(step.tool, true)}>{formatToolName(step.tool)}</span>
          <span className="trace-status-tag is-draft">Session draft</span>
        </div>
        {id && <div className="trace-step-target">{ref(id)}</div>}
      </div>
    );
  }
  return (
    <div className="draft-record">
      <div className="trace-step-head">
        <span className={"trace-tool-pill " + toolTone(step.tool, true)}>{formatToolName(step.tool)}</span>
        <span className="trace-status-tag is-draft">Session draft · Unreviewed</span>
      </div>
      <div className="draft-id">{d.id}</div>
      {"statement" in d ? (
        <>
          <p className="draft-statement">{d.statement}</p>
          <p className="draft-limit">
            <b>Limitation</b> · {d.limitation}
          </p>
          {links("Based on", d.premises)}
        </>
      ) : (
        <>
          <p className="draft-statement">{d.title}</p>
          {d.revises && links("Revises", [d.revises])}
          {!!d.patientQuestions?.length && (
            <details className="patient-questions">
              <summary>
                Open patient questions ({d.patientQuestions.length}) <ChevronDown size={15} />
              </summary>
              {d.patientQuestions.map(({ ask, question, impact }) => (
                <div key={question}>
                  <small>Ask · {ask}</small>
                  <b>{question}</b>
                  <div>{impact}</div>
                </div>
              ))}
            </details>
          )}
          {d.options.map((option, i) => (
            <div className="draft-option" key={i}>
              <b>{option.label}</b>
              {links("For", option.supports)}
              {links("Against", option.opposes)}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function isClaimMatch(m: InspectedClaimMatch | InspectedPaperMatch): m is InspectedClaimMatch {
  return "id" in m && "kind" in m && "statement" in m;
}

function isPaperMatch(m: InspectedClaimMatch | InspectedPaperMatch): m is InspectedPaperMatch {
  return "pmid" in m && "title" in m;
}

function ClaimSearch({
  step,
  steps,
  arm,
}: {
  step: InspectedToolStep;
  steps: InspectedToolStep[];
  arm: string;
}) {
  const { target, matches, replayed } = step;
  const claimMatches = matches?.filter(isClaimMatch);
  const filters = [
    target?.kind && "Kind · " + target.kind,
    target?.cancer && "Cancer · " + target.cancer,
    target?.drug && "Drug · " + target.drug,
    target?.limit && "Limit · " + target.limit,
  ].filter(Boolean);
  const hits = claimMatches?.map((hit) => {
    const opened = steps.find((s) => {
      if (s.index <= step.index || s.isError || s.blocked || s.found === false) return false;
      if (hit.kind === "model") return s.tool === "evaluate_decision" && s.target?.modelId === hit.id;
      if (hit.kind === "cohort")
        return s.tool === "get_cohort" && (s.target?.cohortId || s.target?.id) === hit.id;
      return s.tool === "get_claim" && s.target?.claimId === hit.id;
    });
    return { ...hit, opened };
  });
  const opened = hits?.filter((hit) => hit.opened).length;
  const heading = (
    <div className="search-head-main">
      <div className="trace-step-head">
        <span className="trace-tool-pill is-search">Search claims</span>
        {filters.map((f) => (
          <span key={f} className="trace-param-chip">
            {f}
          </span>
        ))}
      </div>
      {target?.query && <div className="search-query">“{target.query}”</div>}
    </div>
  );
  if (!hits || step.blocked || step.isError) {
    return (
      <div className="trace-step-card">
        <div className="trace-step-row-top">
          {heading}
          <span className="trace-status-tag is-warn">
            {step.blocked
              ? "Blocked"
              : step.isError
                ? "Error"
                : step.found === false
                  ? "Empty"
                  : "Results unavailable"}
          </span>
        </div>
      </div>
    );
  }
  return (
    <details className="claim-search">
      <summary>
        {heading}
        <span className="match-count">
          <b>{hits.length === 0 ? "No matches" : hits.length === 1 ? "1 match" : hits.length + " matches"}</b>
          {!!opened && <span>{opened} opened later</span>}
        </span>
        <ChevronDown size={15} />
      </summary>
      <div className="search-origin">
        {replayed
          ? "Replayed on the original graph revision. Response matched the archived log."
          : "Recorded during the run."}
      </div>
      {hits.length > 0 && (
        <ol>
          {hits.map(({ id, kind, statement, opened }, i) => (
            <li key={i}>
              <div className="hit-kind">
                <span className="hit-kind-pill">{kind}</span>
                {opened && (
                  <StepLink arm={arm} index={opened.index} label={"Opened at step " + opened.index + " ↓"} />
                )}
              </div>
              <div className="hit-id">
                {kind === "model" || kind === "cohort" || steps.some((s) => s.draft?.id === id) ? (
                  <b>{id}</b>
                ) : (
                  <RecordLink claim id={id} href={targetHref({ claimId: id })!} />
                )}
              </div>
              <p>{statement}</p>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}

function PaperSearch({
  step,
  steps,
  arm,
}: {
  step: InspectedToolStep;
  steps: InspectedToolStep[];
  arm: string;
}) {
  const { target, matches, replayed } = step;
  const paperMatches = matches?.filter(isPaperMatch);
  const filters = [target?.limit && "Limit · " + target.limit].filter(Boolean);
  const hits = paperMatches?.map((hit) => {
    const cleanPmid = hit.pmid.trim().replace(/^PMID\s*/i, "");
    const opened = steps.find((s) => {
      if (s.index <= step.index || s.isError || s.blocked || s.found === false) return false;
      if (s.tool !== "read_paper" && s.tool !== "get_paper_results") return false;
      const targetPmid = s.target?.pmid?.trim().replace(/^PMID\s*/i, "");
      return targetPmid === cleanPmid;
    });
    return { ...hit, cleanPmid, opened };
  });
  const opened = hits?.filter((hit) => hit.opened).length;
  const heading = (
    <div className="search-head-main">
      <div className="trace-step-head">
        <span className="trace-tool-pill is-search">Search papers</span>
        {filters.map((f) => (
          <span key={f} className="trace-param-chip">
            {f}
          </span>
        ))}
      </div>
      {target?.query && <div className="search-query">“{target.query}”</div>}
    </div>
  );
  if (!hits || step.blocked || step.isError) {
    return (
      <div className="trace-step-card">
        <div className="trace-step-row-top">
          {heading}
          <span className="trace-status-tag is-warn">
            {step.blocked
              ? "Blocked"
              : step.isError
                ? "Error"
                : step.found === false
                  ? "Empty"
                  : "Results unavailable"}
          </span>
        </div>
      </div>
    );
  }
  return (
    <details className="claim-search">
      <summary>
        {heading}
        <span className="match-count">
          <b>{hits.length === 0 ? "No matches" : hits.length === 1 ? "1 match" : hits.length + " matches"}</b>
          {!!opened && <span>{opened} opened later</span>}
        </span>
        <ChevronDown size={15} />
      </summary>
      <div className="search-origin">
        {replayed
          ? "Replayed on the original corpus revision. Response matched the archived log."
          : "Recorded during the run."}
      </div>
      {hits.length > 0 && (
        <ol>
          {hits.map(({ cleanPmid, title, year, opened }, i) => (
            <li key={i}>
              <div className="hit-kind">
                <span className="hit-kind-pill">{year ? `Paper · ${year}` : "Paper"}</span>
                {opened && (
                  <StepLink arm={arm} index={opened.index} label={"Opened at step " + opened.index + " ↓"} />
                )}
              </div>
              <div className="hit-id">
                <RecordLink id={cleanPmid} href={entityRecordHref(cleanPmid)}>
                  {formatRecordLabel(cleanPmid)}
                </RecordLink>
              </div>
              <p>{title}</p>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}

function Trace({
  answer: a,
  id,
  runKey,
  category,
}: {
  answer: InspectedArm;
  id: string;
  runKey?: string;
  category?: string;
}) {
  const t = a.telemetry;
  const drafts = t.toolSteps?.filter((s) => s.draft);
  const links = graphLinksForCase(id, category);
  const initialTarget = initialGraphTargetForCase(id, t.toolSteps, category);
  const traceHref =
    runKey && (t.toolSteps?.length || isGraphArm(a.arm, t.toolSteps))
      ? graphTraceHref({
          runKey,
          caseId: id,
          arm: a.arm,
          sliceId: initialTarget.sliceId,
          nodeKey: initialTarget.nodeKey,
        })
      : undefined;
  return (
    <div>
      {traceHref && (
        <a className="trace-graph-banner" href={traceHref}>
          <GitFork size={16} />
          <span>
            <b>Open trace in Graph UI</b>
            <small>
              {t.toolSteps?.length ?? 0} tool {(t.toolSteps?.length ?? 0) === 1 ? "step" : "steps"}
              {drafts?.length ? ` · ${drafts.length} session ${drafts.length === 1 ? "draft" : "drafts"}` : ""} · step through alongside the wired graph
            </small>
          </span>
          <ArrowRight size={16} />
        </a>
      )}
      {links && (
        <details>
          <summary>
            Related graph records <ChevronDown size={15} />
          </summary>
          <p className="note">
            These links describe the case. Only the log below records which tools this answer used.
          </p>
          <a className="record" href={decisionHref(links.sliceId, links.decisionId)}>
            {links.decisionLabel} <ArrowRight size={15} />
          </a>
          {links.claims.map((c) => (
            <RecordLink
              claim
              sliceId={links.sliceId}
              id={c.id}
              className="record"
              key={c.id}
              href={claimHref({ claimId: c.id, sliceId: links.sliceId })}
            >
              {c.id}
              <ArrowRight size={15} />
            </RecordLink>
          ))}
        </details>
      )}
      {!t.toolSteps?.length ? (
        <p>{t.toolCalls === 0 ? "This answer used no tools." : "No step log was archived."}</p>
      ) : (
        <>
          {!t.toolSteps.some((s) => s.target) && (
            <p className="note">This run predates exact tool targets. Links show recorded identifiers.</p>
          )}
          {!!drafts?.length && (
            <div className="draft-index">
              <b>Session drafts</b>
              {drafts.map((s) => (
                <StepLink
                  key={s.index}
                  arm={a.arm}
                  index={s.index}
                  label={(s.tool === "create_claim" ? "Claim" : "Decision") + " · step " + s.index + " ↓"}
                />
              ))}
            </div>
          )}
          <ol className="trace">
            {(() => {
              const knownClaims = new Map<string, { statement: string; kind: string }>();
              for (const st of t.toolSteps) {
                for (const m of st.matches ?? []) {
                  if (isClaimMatch(m) && m.id && m.statement && !knownClaims.has(m.id)) {
                    knownClaims.set(m.id, { statement: m.statement, kind: m.kind });
                  }
                }
              }
              return t.toolSteps.map((s, i, steps) => {
                const stepNum = <span className="trace-step-index">#{s.index}</span>;
                if (s.draft || s.draftRead)
                  return (
                    <li key={i} className="trace-step" id={a.arm + "-step-" + s.index} tabIndex={-1}>
                      {stepNum}
                      <div className="trace-step-content">
                        <DraftRecord step={s} steps={steps} arm={a.arm} />
                      </div>
                    </li>
                  );
                if (s.tool === "search_claims")
                  return (
                    <li key={i} className="trace-step" id={a.arm + "-step-" + s.index} tabIndex={-1}>
                      {stepNum}
                      <div className="trace-step-content">
                        <ClaimSearch step={s} steps={steps} arm={a.arm} />
                      </div>
                    </li>
                  );
                if (s.tool === "search_papers")
                  return (
                    <li key={i} className="trace-step" id={a.arm + "-step-" + s.index} tabIndex={-1}>
                      {stepNum}
                      <div className="trace-step-content">
                        <PaperSearch step={s} steps={steps} arm={a.arm} />
                      </div>
                    </li>
                  );

                const href = targetHref(s.target);
                const claim = s.target?.claimId;
                const pmidTarget = s.target?.pmid?.trim().replace(/^PMID\s*/i, "");
                const entityTarget = s.target?.entityId?.trim();
                const record =
                  claim ||
                  pmidTarget ||
                  entityTarget ||
                  (s.tool === "get_paper_results" && s.readIds.length === 1 ? s.readIds[0] : undefined);
                const statusBadge = s.blocked
                  ? "Blocked"
                  : s.isError
                    ? "Error"
                    : s.found === false
                      ? "Empty"
                      : "";
                const extraReads = s.readIds.filter((rid) => {
                  const clean = rid.trim().replace(/^PMID\s*/i, "");
                  return clean !== pmidTarget && clean !== entityTarget;
                });
                const known = claim ? knownClaims.get(claim) : undefined;
                const fallbackName =
                  s.target?.cohortId || s.target?.resultId || s.target?.id || s.target?.modelId;

                return (
                  <li key={i} className="trace-step" id={a.arm + "-step-" + s.index} tabIndex={-1}>
                    {stepNum}
                    <div className="trace-step-content">
                      <div className="trace-step-card">
                        <div className="trace-step-row-top">
                          <div className="trace-step-head">
                            <span className={"trace-tool-pill " + toolTone(s.tool)}>
                              {formatToolName(s.tool)}
                            </span>
                            {s.target?.view && <span className="trace-param-chip">{s.target.view}</span>}
                            {s.target?.kind && <span className="trace-param-chip">{s.target.kind}</span>}
                          </div>
                          {statusBadge && <span className="trace-status-tag is-warn">{statusBadge}</span>}
                        </div>

                        {s.tool === "search_entities" ? (
                          s.target?.query && (
                            <div className="trace-step-target">
                              {href ? (
                                <a className="search-query-link" href={href}>
                                  “{s.target.query}”
                                </a>
                              ) : (
                                <span className="search-query">“{s.target.query}”</span>
                              )}
                            </div>
                          )
                        ) : s.tool === "ask_care_team" ? (
                          <div className="trace-inline-summary">
                            <p>Submitted provisional choice, one care-team question, and two-way forecast.</p>
                          </div>
                        ) : s.tool === "evaluate_decision" && s.target?.modelId ? (
                          <div className="trace-step-target">
                            {href ? (
                              <a className="trace-primary-link" href={href}>
                                {humanizeSlug(s.target.modelId)}
                              </a>
                            ) : (
                              <span className="trace-primary-text">{humanizeSlug(s.target.modelId)}</span>
                            )}
                            <code className="trace-slug">{s.target.modelId}</code>
                          </div>
                        ) : record ? (
                          <>
                            <InlineRecordMeta
                              id={record}
                              claim={!!claim}
                              sliceId={s.target?.sliceId}
                              fallbackStatement={known?.statement}
                              fallbackKind={known?.kind}
                            />
                            <div className="trace-step-target">
                              <RecordLink
                                id={record}
                                claim={!!claim}
                                sliceId={s.target?.sliceId}
                                className="trace-record-pill"
                                href={href ?? entityRecordHref(record)}
                              >
                                {claim ? claim : formatRecordLabel(record)}
                              </RecordLink>
                            </div>
                          </>
                        ) : href && s.target?.query ? (
                          <div className="trace-step-target">
                            <a className="search-query-link" href={href}>
                              “{s.target.query}”
                            </a>
                          </div>
                        ) : fallbackName ? (
                          <div className="trace-step-target">
                            <code className="trace-slug">{fallbackName}</code>
                          </div>
                        ) : null}

                        {extraReads.length > 0 && (
                          <div className="trace-reads-row">
                            <span className="trace-reads-label">Read</span>
                            {extraReads.map((x) => (
                              <RecordLink
                                key={x}
                                id={x}
                                className="trace-read-chip"
                                href={entityRecordHref(x)}
                              >
                                {formatRecordLabel(x)}
                              </RecordLink>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              });
            })()}
          </ol>
        </>
      )}
    </div>
  );
}

function Answer({
  a,
  id,
  tab,
  input,
  runKey,
  category,
}: {
  a: InspectedArm;
  id: string;
  tab: string;
  input?: EvalInput;
  runKey?: string;
  category?: string;
}) {
  const [raw, set] = useState(false);
  if (tab === "Grading") return <Grading answer={a} input={input} />;
  if (tab === "Tools") return <Trace answer={a} id={id} runKey={runKey} category={category} />;
  return (
    <>
      <div className="answer">
        {raw || /^\s*[{[]/.test(a.result) ? (
          <pre>{a.result}</pre>
        ) : (
          <ResponseMarkdown>{a.result || "No archived response."}</ResponseMarkdown>
        )}
      </div>
      <div className="tools">
        <button onClick={() => set(!raw)}>{raw ? "Formatted" : "Raw response"}</button>
        <Copier value={a.result} title="Copy answer" />
      </div>
    </>
  );
}
export function Reader({
  cases,
  graphSkill = false,
  item,
  path,
  q,
  input,
  runKey,
  backLabel,
  change,
}: {
  cases: Scenario[];
  graphSkill?: boolean;
  item: InspectedCaseDetail;
  path: string;
  q: URLSearchParams;
  input?: EvalInput;
  runKey?: string;
  backLabel?: string;
  change: (url: string) => void;
}) {
  const tab = ["Grading", "Tools"].find((t) => t === q.get("view")) || "Answers";
  function setTab(t: string) {
    const next = new URLSearchParams(q);
    if (t === "Answers") next.delete("view");
    else next.set("view", t);
    change(path + "?" + next);
  }

  function select(url: string) {
    if (tab !== "Answers") url += "&view=" + tab;
    change(url);
  }
  const { id } = item;
  const arms = visibleArms(item.arms, q.get("arm") === "full-graph" || q.get("compare") === "full-graph");
  const first =
    arms.find((a) => a.arm === q.get("arm")) ?? arms.find((a) => a.arm === "entities") ?? arms[0]!;
  const other =
    arms.find((a) => a !== first && a.arm === q.get("compare")) ??
    (!q.has("arm") && item.category?.startsWith("One question") ? arms.find(a => a !== first && a.arm === "full-graph") : undefined) ??
    (!q.has("arm") ? [...arms].reverse().find((a) => a !== first) : undefined);
  const pos = cases.findIndex((c) => c.id === id);
  const paired = item.category?.startsWith("One question");
  const question = item.question.split("\n\n")[0] || item.title;
  const move = (to: Scenario) =>
    caseUrl(path, to.id, first.arm, other?.arm) + (tab === "Answers" ? "" : "&view=" + tab);
  return (
    <>
      <div className="crumb">
        <a href={path}>
          <ArrowLeft /> {backLabel || (path.startsWith("/evals/reports/") ? "Report" : "All cases")}
        </a>
        <span>
          {pos + 1} of {cases.length}
        </span>
        {[pos - 1, pos + 1].map(
          (i, j) =>
            cases[i] && (
              <a key={i} aria-label={j ? "Next case" : "Previous case"} href={move(cases[i])}>
                {j ? <ArrowRight /> : <ArrowLeft />}
              </a>
            ),
        )}
      </div>
      <div className="intro">
        <div className="kicker">{item.category || "Case"}</div>
        <h1>{item.title || id}</h1>
        {question !== item.title && question.length <= 500 && !question.startsWith("{") && <p>{question}</p>}
        <details className="prompt">
          <summary>
            Full prompt {item.question.includes("Synthetic patient chart") ? "& patient chart" : ""}
            <ChevronDown />
          </summary>
          <Copier value={item.question} title="Copy prompt" />
          <pre>{item.question || "No archived prompt."}</pre>
        </details>
      </div>
      <div className="tools readerTabs">
        <div className="switch">
          {["Answers", "Grading", "Tools"].map((x) => (
            <button key={x} aria-pressed={x === tab} onClick={() => setTab(x)}>
              {x}
            </button>
          ))}
        </div>
        <div className="reader-actions">
          {runKey && (() => {
            const preferred =
              (other && isGraphArm(other.arm, other.telemetry.toolSteps) ? other : undefined) ??
              (isGraphArm(first.arm, first.telemetry.toolSteps) ? first : undefined) ??
              arms.find((a) => isGraphArm(a.arm, a.telemetry.toolSteps)) ??
              arms.find((a) => (a.telemetry.toolSteps?.length ?? 0) > 0);
            if (!preferred) return null;
            const target = initialGraphTargetForCase(id, preferred.telemetry.toolSteps, item.category);
            const href = graphTraceHref({
              runKey,
              caseId: id,
              arm: preferred.arm,
              sliceId: target.sliceId,
              nodeKey: target.nodeKey,
            });
            return (
              <a className="graph-trace-link" href={href}>
                <GitFork size={14} />
                Open trace in Graph
              </a>
            );
          })()}
          {arms.length > 1 && (
            <button
              onClick={() => {
                select(
                  caseUrl(
                    path,
                    id,
                    first.arm,
                    other ? undefined : [...arms].reverse().find((a) => a !== first)?.arm,
                  ),
                );
              }}
            >
              {other ? "Single answer" : "Compare"}
            </button>
          )}
        </div>
      </div>
      {tab === "Answers" && (
        <CaseJudgeSummaryCard
          item={item}
          first={first}
          other={other}
          graphSkill={graphSkill}
          input={input}
          compact
          onOpenGrading={() => setTab("Grading")}
        />
      )}
      {tab === "Grading" && (
        <CaseJudgeSummaryCard
          item={item}
          first={first}
          other={other}
          graphSkill={graphSkill}
          input={input}
        />
      )}
      <div className={"columns" + (other ? " pair" : "")}>
        {[first, other].map(
          (a, i) =>
            a && (
              <section key={a.arm}>
                <div className="colhead">
                  <select
                    aria-label={"Answer " + (i + 1)}
                    value={a.arm}
                    onChange={(event) => {
                      const v = event.target.value;
                      select(caseUrl(path, id, i ? first.arm : v, i ? v : other?.arm));
                    }}
                  >
                    {arms.map((x) => (
                      <option key={x.arm} disabled={x === (i ? first : other)} value={x.arm}>
                        {label(x.arm, graphSkill, paired)}
                      </option>
                    ))}
                  </select>
                  {other && (
                    <button className="flip" onClick={() => select(caseUrl(path, id, other.arm, first.arm))}>
                      {label(i ? first.arm : other.arm, graphSkill, paired)} ⇄
                    </button>
                  )}
                  <span>{a.telemetry.toolCalls ?? "—"} calls</span>
                  {runKey && ((a.telemetry.toolSteps?.length ?? 0) > 0 || isGraphArm(a.arm, a.telemetry.toolSteps)) && (() => {
                    const target = initialGraphTargetForCase(id, a.telemetry.toolSteps, item.category);
                    const href = graphTraceHref({
                      runKey,
                      caseId: id,
                      arm: a.arm,
                      sliceId: target.sliceId,
                      nodeKey: target.nodeKey,
                    });
                    return (
                      <a
                        className="graph-trace-link"
                        href={href}
                        title="Open this arm’s tool trace in the interactive Graph UI"
                      >
                        <GitFork size={14} />
                        Graph
                      </a>
                    );
                  })()}
                  <b className={a.grade?.overallPass ? "positive" : "negative"}>
                    {a.isError ? "Error" : verdict(a.grade?.overallPass)}
                  </b>
                </div>
                <Answer id={id} a={a} tab={tab} input={input} runKey={runKey} category={item.category} />
              </section>
            ),
        )}
      </div>
    </>
  );
}
