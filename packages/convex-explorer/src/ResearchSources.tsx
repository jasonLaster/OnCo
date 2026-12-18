import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { buildUrl } from "./router";
import type { Citation, Reading } from "./researchModel";
import type { ResearchSource, ThemeView } from "./themeModel";

export const words = (value: string) => value.replaceAll("-", " ");
export const dateLabel = (day: string) => new Date(day).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
export const labels: Record<string, string> = {
  supported: "Supported in scope", contradicted: "Evidence against", indirect: "Indirect evidence", contested: "Contested",
  untested: "Untested", cleared: "Met in scope", open: "Open", stopped: "Stopped", varies: "Varies by product",
  supports: "Supports", disputes: "Disputes", context: "Context", stop: "Safety stop",
};

export function Standing({ value }: { value?: string }) {
  return <span className={"rb-status rb-" + (value ?? "open")}><i />{labels[value ?? "open"]}</span>;
}

export function SourceLink({ citation: c, label }: { citation: Citation; label?: string }) {
  return <a href={c.url} target="_blank" rel="noopener noreferrer" className="rb-link">
    {label || c.publisher} <ArrowUpRight size={14} aria-hidden="true" />
  </a>;
}

export function sourceDate(s: Citation) {
  if (!s.period) return dateLabel(s.date);
  return s.period.length === 4 ? s.period : new Date(s.date).toLocaleDateString("en-GB", {
    month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function StudyFrame({ reading }: { reading: Reading }) {
  const f = reading.frame;
  if (!f) return null;
  return <dl className="rt-frame">
    <div><dt>Scope</dt><dd>{f.scope}</dd></div>
    {f.comparison && <div><dt>Comparator</dt><dd>{f.comparison}</dd></div>}
    {f.measure && <div><dt>{f.kind === "regulatory" ? "Decision" : "Measure"}</dt><dd>{f.measure}</dd></div>}
    {f.followUp && <div><dt>Time frame</dt><dd>{f.followUp}</dd></div>}
  </dl>;
}

const Sources = createContext<{ view: ThemeView; show: (s: ResearchSource) => void } | null>(null);

export function Cites({ refs }: { refs: string[] }) {
  const context = useContext(Sources);
  if (!context) return null;
  return <span className="rt-citations">
    {refs.map(key => {
      const s = context.view.sources.get(key)!;
      const title = "Source " + s.number + " · " + s.title + " · " + sourceDate(s.source);
      return <button type="button" key={key} title={title} aria-label={title} aria-haspopup="dialog"
        onClick={() => context.show(s)}>{s.number}</button>;
    })}
  </span>;
}

function SourceDialog({ entry, dismiss }: { entry: ResearchSource; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Close while still attached so the browser returns focus to the citation.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => { element.close(); };
  }, []);
  const { card, title, number, source, body, caveat, reading, statement } = entry;
  return <dialog className="rt-dialog" ref={dialog} aria-labelledby="rt-source-title"
    onCancel={e => { e.preventDefault(); dismiss(); }}
    onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
    <div>
      <div className="rb-line"><span className="rb-kicker">Source {number} · {sourceDate(source)}</span>
        <button aria-label="Close source" onClick={dismiss}><X size={18} /></button></div>
      <h3 id="rt-source-title">{title}</h3>
      <p className="rb-caption">{source.publisher} · {words(source.access)}{statement && " · Paraphrase"}</p>
      {reading?.withdrawal && <p className="rb-alert">Retracted on {sourceDate(reading.withdrawal)}. Excluded from the current assessment.{" "}
        <SourceLink citation={reading.withdrawal} label="Retraction notice" /></p>}
      <p>{body}</p>
      {caveat && <p className="rt-muted">{caveat}</p>}
      {reading && <StudyFrame reading={reading} />}
      <div className="rt-source-actions"><SourceLink citation={source} label="Open original" />
        <a href={buildUrl("research", card.id)}>Read the question</a></div>
    </div>
  </dialog>;
}

export function SourceScope({ view, children }: { view: ThemeView; children: ReactNode }) {
  const [active, show] = useState<ResearchSource | null>(null);
  return <Sources.Provider value={{ view, show }}>
    {children}
    {active && <SourceDialog entry={active} dismiss={() => show(null)} />}
  </Sources.Provider>;
}
