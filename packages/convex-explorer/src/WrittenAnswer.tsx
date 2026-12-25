import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { annotate, checkSummary, isConfirmed, QUESTION_MAX, QUESTION_MIN, requestAnswer, type AnswerState, type Written } from "./answerClient";

/** Same words as URGENT_NOTICE in src/lib/written-answer/intake.ts; written-answer.test.ts keeps them in step. */
export const URGENT_NOTICE =
  "Do not wait for this page if you are on cancer treatment and have a fever, trouble breathing, chest pain, new confusion, bleeding that will not stop, or new weakness or numbness in the legs. Call your cancer team's 24-hour line now. In an emergency, call your local emergency services.";

export const PRIVACY_NOTICE =
  "Do not paste real charts, letters or test reports, and leave out names, dates, contact details and ID numbers. Describe the situation in general terms. To write the answer, your question is sent to an AI company's model (Claude, by Anthropic, reached through Vercel), which may keep it for a limited time. OnCo does not store or log it.";

function Urgent() {
  return (
    <p className="wa-urgent is-loud" role="alert">
      <strong>What you describe may need urgent care. </strong>
      {URGENT_NOTICE}
    </p>
  );
}

export function Labels() {
  return (
    <ul className="wa-labels" aria-label="About this answer">
      <li>Model-written</li>
      <li>Research prototype</li>
      <li>Not clinician-reviewed</li>
    </ul>
  );
}

export function AnswerCard({ written }: { written: Written }) {
  const doubtful = written.findings.filter(f => !isConfirmed(f));
  return (
    <article className="wa-card" aria-label="Written answer">
      <Labels />
      <p className="wa-caution">
        An AI model wrote this and it can be wrong. No clinician has checked it. Use it to prepare for a conversation with
        your care team, not to start, stop or change a treatment.
      </p>
      <div className="wa-answer">
        <ReactMarkdown
          allowedElements={["h2", "h3", "p", "ul", "ol", "li", "strong", "em", "a", "br", "table", "thead", "tbody", "tr", "th", "td"]}
          remarkPlugins={[remarkGfm]}
          unwrapDisallowed
          components={{
            table: ({ children }) => (
              <div className="wa-table">
                <table>{children}</table>
              </div>
            ),
            a: ({ href, children }) =>
              href === "#unconfirmed" ? (
                <a className="wa-dagger" href="#unconfirmed" title="The check could not confirm this figure">
                  {children}
                </a>
              ) : /^https:\/\//.test(href ?? "") ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              ) : (
                <>{children}</>
              ),
          }}
        >
          {annotate(written)}
        </ReactMarkdown>
      </div>
      <section className="wa-check" aria-label="Citation check" id="unconfirmed">
        <h3>Citation check</h3>
        <p>
          {checkSummary(written)} This shows that a number is in its source, not that the advice is right for you.
        </p>
        {doubtful.length > 0 && (
          <ul>
            {doubtful.map(f => (
              <li key={f.start + f.text}>
                <strong>{f.text}</strong>: {f.detail}
              </li>
            ))}
          </ul>
        )}
        <h3>Sources</h3>
        <ol className="wa-sources">
          {written.studies.map(s => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title ?? s.id.replace(":", " ")}
              </a>
              <span>{[s.journal, s.year, s.id.startsWith("LABEL:") ? null : s.id.replace(":", " ")].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

function Writing({ steps }: { steps: string[] }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <section className="wa-card" aria-label="Writing the answer">
      <h2>Writing your answer</h2>
      <p className="wa-muted">
        This usually takes two to four minutes. Keep this page open: nothing is saved, so leaving loses the answer.
      </p>
      <ol className="wa-steps" role="status">
        {steps.map((s, i) => (
          <li key={i + s} className={i === steps.length - 1 ? "is-now" : "is-done"}>
            {s}
          </li>
        ))}
      </ol>
      <p className="wa-muted" aria-hidden="true">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
    </section>
  );
}

export function AskForm({ draft, setDraft, busy, closed, onAsk }: { draft: string; setDraft: (v: string) => void; busy: boolean; closed: string | null; onAsk: (question: string) => void }) {
  const text = draft.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.length >= QUESTION_MIN && !busy) onAsk(text);
  };
  return (
    <form className="wa-form" onSubmit={submit}>
      <label htmlFor="ask-question">Your question</label>
      <textarea
        id="ask-question"
        value={draft}
        rows={4}
        maxLength={QUESTION_MAX}
        placeholder="Name the cancer, the stage if you know it, treatments so far, and the choice you face."
        aria-describedby="ask-privacy"
        autoComplete="off"
        onChange={e => setDraft(e.target.value)}
      />
      <p id="ask-privacy" className="wa-privacy">
        <strong>No real charts or personal details.</strong> {PRIVACY_NOTICE}
      </p>
      {closed && (
        <p className="wa-closed" role="status">
          {closed} You can still see what OnCo's own records hold; no AI model is used for that.
        </p>
      )}
      <div className="wa-actions">
        <button type="submit" className="btn-primary" disabled={text.length < QUESTION_MIN || busy}>
          {busy ? "Writing…" : closed ? "Search OnCo's records" : "Write an answer"}
        </button>
        <span className="wa-muted">
          {draft.length}/{QUESTION_MAX}
        </span>
      </div>
    </form>
  );
}

/** Runs one request at a time and drops it when the reader leaves. */
export function useWrittenAnswer(endpoint: string) {
  const [state, setState] = useState<AnswerState>({ kind: "idle" });
  const [closed, setClosed] = useState<string | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => {
    const status = new AbortController();
    fetch(endpoint, { signal: status.signal, credentials: "omit" })
      .then(r => r.json())
      .then((s: { open: boolean; message?: string }) => setClosed(s.open ? null : (s.message ?? "Written answers are not available.")))
      .catch(() => { if (!status.signal.aborted) setClosed("Written answers are not available at the moment."); });
    return () => {
      status.abort();
      running.current?.abort();
    };
  }, [endpoint]);
  const ask = (question: string) => {
    running.current?.abort();
    running.current = new AbortController();
    void requestAnswer(endpoint, question, setState, running.current.signal);
  };
  return { state, closed, ask };
}

export function AnswerPanel({ state }: { state: AnswerState }) {
  if (state.kind === "idle") return null;
  return (
    <div className="wa-panel">
      {state.urgent && <Urgent />}
      {state.kind === "writing" && <Writing steps={state.steps} />}
      {state.kind === "done" && <AnswerCard written={state.written} />}
      {state.kind === "stopped" && (
        <p className="wa-closed" role="alert">
          {state.message}
          {!state.edit && " Below is what OnCo's own records hold; no AI model is used for that."}
        </p>
      )}
    </div>
  );
}
