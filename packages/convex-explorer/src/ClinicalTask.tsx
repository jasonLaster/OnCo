import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy, Link2 } from "lucide-react";
import { type clinicalPrompt, clinicalSource } from "./clinicalPrompt";
import { holdoutRun, modelTitle, type EvalInput, type Run } from "./evalData";

type Prompt = NonNullable<ReturnType<typeof clinicalPrompt>>;
type Field = Prompt["actions"][number];
export type FieldMiss = { labels: string[]; graphDifference: boolean };

function CopyButton({ label, value, link }: { label: string; value: string; link?: boolean }) {
  const [status, setStatus] = useState<"copied" | "manual">();
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus(undefined), 2000);
    return () => clearTimeout(timer);
  }, [status]);
  const text = () => link ? new URL(value, window.location.origin).href : value;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      setStatus("copied");
    } catch { setStatus("manual"); }
  }
  const Icon = status === "copied" ? Check : link ? Link2 : Copy;
  return <>
    <button type="button" onClick={copy} aria-live="polite">
      <Icon size={15} aria-hidden />{status === "copied" ? "Copied" : label}
    </button>
    {status === "manual" && <textarea readOnly aria-label={label + " manually"} value={text()}
      onFocus={e => e.currentTarget.select()} autoFocus />}
  </>;
}

const rules: Record<string, string> = {
  actions: "All four actions must match. The limit and source IDs are scored separately.",
  answer: "All four actions and the evidence limit must match. Source IDs are scored separately.",
  all: "All four actions, the evidence limit and every source must match.",
  strict: "All checks must pass and the reply must contain only the JSON object.",
  sources: "Only the source checks count. Each ID must match its role with no unapproved citations.",
};

export function ClinicalTask({ input, prompt, misses, run, grade, url, sourceLink }: {
  input: EvalInput; prompt: Prompt; misses: Map<string, FieldMiss>; run: Run; grade: string; url: string;
  sourceLink: (id: string) => string | undefined;
}) {
  const [raw, setRaw] = useState(false);
  const [onlyChanges, setOnlyChanges] = useState(false);
  const hasChanges = [...misses.values()].some(m => m.graphDifference);
  const { actions, limit, sources, pathways } = prompt;
  const shared = actions.every(f => f.choices === actions[0]?.choices);
  const repo = run.dirty === false && run.commit && /^[a-f0-9]{40}$/.test(run.commit)
    ? "https://github.com/jasonLaster/OnCo/blob/" + run.commit + "/scripts/eval-agent-ablation/" : undefined;
  function field(f: Field, choices: boolean, id?: string) {
    const miss = misses.get(f.key);
    if (onlyChanges && hasChanges && !miss?.graphDifference) return null;
    return <div className="ev-check" key={f.key}>
      <div><code>{f.key}</code> {f.label.replace(/ \((PMID|NCT)\)$/, "")}
        {id && <> · <a href={sourceLink(id)} target="_blank" rel="noreferrer">{id}</a></>}
      </div>
      {choices && <div className="ev-options">{f.choices}</div>}
      {miss && <div className="ev-miss">Missed by {miss.labels.join(", ")}</div>}
    </div>;
  }

  return <div className="ev-clinical-task">
    <div className="ev-task-head">
      <h3>Prompt</h3>
      <button type="button" onClick={() => setRaw(!raw)} aria-expanded={raw}>{raw ? "Read summary" : "Full prompt"}</button>
      <CopyButton label="Copy prompt" value={prompt.text} />
      <CopyButton key={url} label="Copy link" value={url} link />
    </div>
    {raw ? <pre>{prompt.text}</pre> : <>
      <p>{input.title}</p>
      <p className="ev-instruction">Start each variation from the original case. Assume unmentioned criteria are met.{" "}
        {pathways ? "Choose every qualifying option, ignoring recruitment and access." : "Choose one action per variation."}</p>
    </>}
    <div className="ev-task-head">
      <h3>Verifier</h3>
      {repo && <>
        <a href={repo + clinicalSource(run.commit!, input)}
          target="_blank" rel="noreferrer">Answer key <ArrowUpRight size={14} aria-hidden /></a>
        <a href={repo + "decision-grader.ts#L56"} target="_blank" rel="noreferrer">Grader code <ArrowUpRight size={14} aria-hidden /></a>
      </>}
    </div>
    <p>{rules[grade] ?? rules.actions}</p>
    {hasChanges && <label className="ev-field-focus">
      <input type="checkbox" checked={onlyChanges} onChange={e => setOnlyChanges(e.target.checked)} />
      Only fields that changed with the skill
    </label>}
    <div className="ev-check-grid">
      <section>
        <h4>Clinical actions</h4>
        {shared && <div className="ev-options">{actions[0]?.choices}</div>}
        {actions.map(f => field(f, !shared))}
      </section>
      <section>
        <h4>Evidence limit</h4>
        {field(limit, true)}
        <h4>Source checks</h4>
        {sources.map(f => field(f, false, f.id))}
      </section>
    </div>
    <p className="ev-instruction">The verifier checks exact choices and study IDs. It requires a reason of at least 10 characters but does not grade the reasoning. Misses reflect the full rubric.</p>
  </div>;
}

export function ChartTask({ input, url, run, grade, misses, sourceLink }: {
  input: EvalInput; url?: string; run?: Run; grade?: string; misses?: Map<string, FieldMiss>;
  sourceLink: (id: string) => string | undefined;
}) {
  const [raw, setRaw] = useState(false);
  const rows = input.rubric ?? [];
  const complex = rows.some(([kind, key]) => kind === "check" && key === "link");
  const notes = rows.filter(([kind]) => kind === "note");
  const checks = rows.filter(([kind]) => kind === "check");
  const sources = rows.filter(([kind]) => kind === "source");
  const prompt = [input.title, "Synthetic patient chart", ...notes.map(([, name, text]) => name + "\n" + text)].join("\n\n");
  const repo = run?.dirty === false && run.commit && /^[a-f0-9]{40}$/.test(run.commit)
    ? "https://github.com/jasonLaster/OnCo/blob/" + run.commit + "/scripts/eval-agent-ablation/" : undefined;
  function field([, key, label]: string[], id?: string) {
    const miss = key && misses?.get(key);
    return <div className="ev-check" key={key}>
      <div>{complex && (key === "link" || key === "impact") && <strong>Evidence link · </strong>}{label}{id && <> · <a href={sourceLink(id)} target="_blank" rel="noreferrer">{id}</a></>}</div>
      {miss && <div className="ev-miss">Missed by {miss.labels.join(", ")}</div>}
    </div>;
  }
  return <div className="ev-clinical-task">
    <div className="ev-task-head">
      <h3>Patient question</h3>
      <button type="button" onClick={() => setRaw(!raw)} aria-expanded={raw}>{raw ? "Read chart" : "Full prompt"}</button>
      <CopyButton label="Copy prompt" value={prompt} />
      {url && <CopyButton key={url} label="Copy link" value={url} link />}
    </div>
    {raw ? <pre>{prompt}</pre> : <>
      <p>{input.title}</p>
      <h4 className="ev-chart-heading">Synthetic patient chart</h4>
      <dl className="ev-chart-notes">
        {notes.map(([, name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
      </dl>
    </>}
    <div className="ev-task-head">
      <h3>Verifier</h3>
      {repo && <>
        <a href={repo + (holdoutRun(run) ? "holdout" : complex ? "complex" : "charts") + ".ts#:~:text=" + encodeURIComponent(input.id)} target="_blank" rel="noreferrer">Rubric <ArrowUpRight size={14} aria-hidden /></a>
        <a href={repo + "chart-grader.ts"} target="_blank" rel="noreferrer">Grader code <ArrowUpRight size={14} aria-hidden /></a>
      </>}
    </div>
    <p>{grade === "links" ? "Only the two evidence link checks count." : grade === "sources" ? "Only the listed study IDs count." : grade === "all" ?
      "All five checks and every listed ID must pass." : "All five checks must pass. Study IDs are scored separately."}{" "}
      A separate {run && modelTitle(run).startsWith("Neon") ? "Gemini Neon High" : "Opus"} session reviews the prose without seeing the tool set. Only the question and chart go to the answering model as its task.</p>
    <div className="ev-check-grid">
      <section><h4>Reasoning and limits</h4>{checks.map(row => field(row))}</section>
      <section><h4>Reference IDs</h4>{sources.map((row, i) => field(row, input.records?.[i]))}</section>
    </div>
    <p className="ev-instruction">ID coverage measures which references appeared. It cannot verify how the answer used them.</p>
  </div>;
}
