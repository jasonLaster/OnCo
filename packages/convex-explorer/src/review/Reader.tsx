import { useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { ArrowLeft, ArrowRight, Copy, Check, ChevronDown, GitFork } from "lucide-react";
import type { InspectedCaseDetail, InspectedArm, InspectedToolStep } from "../EvalRunPage";
import type { EvalInput } from "../evalData";
import { graphLinksForCase } from "../evalGraphLinks";
import { claimHref, decisionHref } from "../evidence/links";
import { graphTraceHref, initialGraphTargetForCase, isGraphArm } from "../evidence/evalTraceModel";
import { RecordLink } from "./Preview";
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
      <>
        <b>{step.tool.replaceAll("_", " ")}</b> · Session draft<div>{id && ref(id)}</div>
      </>
    );
  }
  return (
    <div className="draft-record">
      <div className="hit-kind">Session draft · Unreviewed</div>
      <b>{step.tool.replaceAll("_", " ")}</b> · {d.id}
      {"statement" in d ? (
        <>
          <p>{d.statement}</p>
          <p>
            <b>Limitation</b> · {d.limitation}
          </p>
          {links("Based on", d.premises)}
        </>
      ) : (
        <>
          <p>{d.title}</p>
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
  const filters = [
    target?.kind && "Kind · " + target.kind,
    target?.cancer && "Cancer · " + target.cancer,
    target?.drug && "Drug · " + target.drug,
    target?.limit && "Limit · " + target.limit,
  ].filter(Boolean);
  const hits = matches?.map((hit) => {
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
    <span>
      <b>search claims</b>
      {target?.query && <span className="search-query">“{target.query}”</span>}
      {filters.length > 0 && <span className="search-filters">{filters.join("  /  ")}</span>}
    </span>
  );
  if (!hits || step.blocked || step.isError) {
    return (
      <>
        <small>
          {step.blocked
            ? "Blocked"
            : step.isError
              ? "Error"
              : step.found === false
                ? "Empty"
                : "Results unavailable"}
        </small>
        {heading}
      </>
    );
  }
  return (
    <details className="claim-search">
      <summary>
        {heading}
        <span className="match-count">
          {hits.length === 0 ? "No matches" : hits.length === 1 ? "1 match" : hits.length + " matches"}
          {!!opened && <span>{opened} opened later</span>}
        </span>
        <ChevronDown size={15} />
      </summary>
      <div className="search-origin">
        {replayed
          ? "Replayed on the original graph revision. Response size matched the log."
          : "Recorded during the run."}
        {step.resultBytes != null && " · " + step.resultBytes.toLocaleString() + " B"}
      </div>
      {hits.length > 0 && (
        <ol>
          {hits.map(({ id, kind, statement, opened }, i) => (
            <li key={i}>
              <div className="hit-kind">
                {kind}
                {opened && (
                  <StepLink arm={arm} index={opened.index} label={"Opened at step " + opened.index + " ↓"} />
                )}
              </div>
              {kind === "model" || kind === "cohort" || steps.some((s) => s.draft?.id === id) ? (
                <b>{id}</b>
              ) : (
                <RecordLink claim id={id} href={targetHref({ claimId: id })!} />
              )}
              <p>{statement}</p>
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
            {t.toolSteps.map((s, i, steps) => {
              if (s.draft || s.draftRead)
                return (
                  <li key={i} id={a.arm + "-step-" + s.index} tabIndex={-1}>
                    <DraftRecord step={s} steps={steps} arm={a.arm} />
                  </li>
                );
              if (s.tool === "search_claims")
                return (
                  <li key={i}>
                    <ClaimSearch step={s} steps={steps} arm={a.arm} />
                  </li>
                );
              const href = targetHref(s.target);
              const name =
                s.target?.claimId ||
                s.target?.modelId ||
                s.target?.entityId ||
                s.target?.pmid ||
                s.target?.query;
              const claim = s.target?.claimId;
              const record =
                claim ||
                s.target?.pmid ||
                s.target?.entityId ||
                (s.tool === "get_paper_results" && s.readIds.length === 1 ? s.readIds[0] : undefined);
              const title = <b>{s.tool.replaceAll("_", " ")}</b>;
              return (
                <li key={i} id={a.arm + "-step-" + s.index} tabIndex={-1}>
                  {record ? (
                    <RecordLink
                      id={record}
                      claim={!!claim}
                      sliceId={s.target?.sliceId}
                      href={href ?? entityRecordHref(record)}
                    >
                      {title}
                    </RecordLink>
                  ) : (
                    title
                  )}{" "}
                  <small>
                    {s.blocked
                      ? "Blocked"
                      : s.isError
                        ? "Error"
                        : s.found === false
                          ? "Empty"
                          : s.resultBytes != null
                            ? s.resultBytes.toLocaleString() + " B"
                            : ""}
                  </small>
                  {href ? (
                    <div>
                      {record ? (
                        <RecordLink id={record} claim={!!claim} sliceId={s.target?.sliceId} href={href}>
                          {name}
                        </RecordLink>
                      ) : (
                        <a href={href}>{name}</a>
                      )}
                    </div>
                  ) : (
                    <div>{s.target?.cohortId || s.target?.resultId || s.target?.id || s.target?.modelId}</div>
                  )}
                  {s.readIds.map((x) => (
                    <RecordLink key={x} id={x} href={entityRecordHref(x)} />
                  ))}
                </li>
              );
            })}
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
