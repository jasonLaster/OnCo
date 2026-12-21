import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { EvalInput } from "../evalData";
import type { InspectedArm, InspectedCaseDetail } from "../EvalRunPage";
import { label, type Scenario } from "./model";
import { buildCaseJudgeSummary, buildRunJudgeSummary, defaultComparisonPair } from "./summary";

export function RunJudgeSummaryCard({
  cases,
  path,
  graphSkill = false,
}: {
  cases: Scenario[];
  path: string;
  graphSkill?: boolean;
}) {
  const initial = defaultComparisonPair(cases);
  const [pair, setPair] = useState<[string, string] | null>(initial);
  const summary = buildRunJudgeSummary(cases, path, graphSkill, pair?.[0], pair?.[1]);
  if (!summary) return null;

  return (
    <section className="judge-summary" aria-label="Judge's summary">
      <div className="judge-head">
        <div>
          <div className="kicker">Judge’s summary</div>
          <p className="judge-headline">{summary.headline}</p>
        </div>
        {summary.availableArms.length > 2 && (
          <div className="judge-pickers">
            <label>
              <span>Baseline</span>
              <select
                aria-label="Compare baseline arm"
                value={summary.leftArm}
                onChange={(e) => setPair([e.target.value, summary.rightArm])}
              >
                {summary.availableArms.map((arm) => (
                  <option key={arm} value={arm} disabled={arm === summary.rightArm}>
                    {label(arm, graphSkill, summary.paired)}
                  </option>
                ))}
              </select>
            </label>
            <span className="judge-vs" aria-hidden="true">
              vs
            </span>
            <label>
              <span>Compared</span>
              <select
                aria-label="Compare target arm"
                value={summary.rightArm}
                onChange={(e) => setPair([summary.leftArm, e.target.value])}
              >
                {summary.availableArms.map((arm) => (
                  <option key={arm} value={arm} disabled={arm === summary.leftArm}>
                    {label(arm, graphSkill, summary.paired)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="judge-grid">
        <div className="judge-col">
          <h3>What worked well</h3>
          <ul>
            {summary.strengths.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          {summary.rightWins.length > 0 && (
            <div className="judge-cases">
              <div className="judge-subhead">
                {summary.rightLabel} passed · {summary.leftLabel} missed ({summary.rightWins.length})
              </div>
              <div className="judge-links">
                {summary.rightWins.slice(0, 6).map((c) => (
                  <a key={c.id} href={c.href}>
                    {c.title} <ArrowRight size={14} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="judge-col">
          <h3>What was missing</h3>
          <ul>
            {summary.missing.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          {summary.leftWins.length > 0 && (
            <div className="judge-cases">
              <div className="judge-subhead">
                {summary.leftLabel} passed · {summary.rightLabel} missed ({summary.leftWins.length})
              </div>
              <div className="judge-links">
                {summary.leftWins.slice(0, 6).map((c) => (
                  <a key={c.id} href={c.href}>
                    {c.title} <ArrowRight size={14} />
                  </a>
                ))}
              </div>
            </div>
          )}
          {summary.bothMissed.length > 0 && (
            <div className="judge-cases">
              <div className="judge-subhead">Shared misses ({summary.bothMissed.length})</div>
              <div className="judge-links">
                {summary.bothMissed.slice(0, 6).map((c) => (
                  <a key={c.id} href={c.href}>
                    {c.title} <ArrowRight size={14} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function CaseJudgeSummaryCard({
  item,
  first,
  other,
  graphSkill = false,
  input,
  compact = false,
  onOpenGrading,
}: {
  item: InspectedCaseDetail;
  first: InspectedArm;
  other?: InspectedArm;
  graphSkill?: boolean;
  input?: EvalInput;
  compact?: boolean;
  onOpenGrading?: () => void;
}) {
  const summary = buildCaseJudgeSummary(item, first, other, graphSkill, input);

  if (compact) {
    return (
      <section className="judge-summary judge-summary-compact" aria-label="Judge's summary">
        <div className="judge-compact-row">
          <div>
            <div className="kicker">Judge’s summary</div>
            <p className="judge-headline">{summary.headline}</p>
          </div>
          {onOpenGrading && (
            <button type="button" className="judge-more" onClick={onOpenGrading}>
              Full write-up &amp; evidence <ArrowRight size={14} />
            </button>
          )}
        </div>
        {summary.divergences.length > 0 && (
          <ul className="judge-diff-list">
            {summary.divergences.slice(0, 3).map((d) => (
              <li key={d.winnerArm + ":" + d.checkId}>
                <b>
                  {d.winnerLabel} credited · {d.loserLabel} missed
                </b>{" "}
                — {d.checkLabel}
                {d.lineRef ? ` (${d.lineRef})` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <section className="judge-summary" aria-label="Judge's summary">
      <div className="kicker">Judge’s summary</div>
      <p className="judge-headline">{summary.headline}</p>

      {summary.divergences.length > 0 && (
        <div className="judge-divergences">
          <h3>Where the two answers diverged</h3>
          <ul>
            {summary.divergences.map((d) => (
              <li key={d.winnerArm + ":" + d.checkId}>
                <div className="judge-div-head">
                  <span className="positive">{d.winnerLabel} passed</span>
                  <span aria-hidden="true">·</span>
                  <span className="negative">{d.loserLabel} missed</span>
                  <strong>{d.checkLabel}</strong>
                </div>
                {d.snippet && (
                  <p className="judge-quote">
                    {d.lineRef && <b>{d.lineRef}</b>} “{d.snippet}”
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="judge-grid">
        <div className="judge-col">
          <h3>What worked well</h3>
          <ul>
            {summary.strengths.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
        <div className="judge-col">
          <h3>What was missing</h3>
          <ul>
            {summary.missing.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
