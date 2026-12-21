import { useState } from "react";
import { ArrowUpRight, CircleHelp, FileText, GitFork, Info, ListChecks } from "lucide-react";
import {
  WALKTHROUGH_DECISION,
  WALKTHROUGH_ENDPOINTS,
  WALKTHROUGH_TRANSLATION,
  type WalkthroughEndpointId,
  type WalkthroughNodeId,
} from "./landingModel";

type WalkthroughTab = "graph" | "estimates" | "certainty";

/** Map a hazard ratio onto a 0..100 horizontal percentage track covering HR 0.2 to 1.5. */
function hrToPct(hr: number): number {
  const min = 0.2;
  const max = 1.5;
  const clamped = Math.max(min, Math.min(max, hr));
  return ((clamped - min) / (max - min)) * 100;
}

export function ClaimsWalkthrough() {
  const [endpointId, setEndpointId] = useState<WalkthroughEndpointId>("os");
  const [tab, setTab] = useState<WalkthroughTab>("graph");
  const [selected, setSelected] = useState<WalkthroughNodeId>("claim");

  const ep = WALKTHROUGH_ENDPOINTS[endpointId];

  const activeFooter = (() => {
    if (selected === "claim") {
      return {
        title: "Effect claim",
        text: ep.claimDetail,
        href: ep.claimHref,
        graphHref: ep.graphHref,
      };
    }
    if (selected === "translation") {
      return {
        title: "Translation assumption",
        text: WALKTHROUGH_TRANSLATION.detail,
        href: WALKTHROUGH_TRANSLATION.href,
        graphHref: WALKTHROUGH_TRANSLATION.graphHref,
      };
    }
    if (selected === "decision") {
      return {
        title: "Decision option",
        text: WALKTHROUGH_DECISION.detail,
        href: WALKTHROUGH_DECISION.href,
        graphHref: WALKTHROUGH_DECISION.graphHref,
      };
    }
    const trial = ep.trials.find(t => t.id === selected) ?? ep.trials[0]!;
    return {
      title: trial.name,
      text: trial.detail,
      href: trial.href,
      graphHref: trial.graphHref,
    };
  })();

  const nullLinePct = hrToPct(1.0);

  return (
    <div className="walkthrough" aria-label="Interactive argument graph example">
      <div className="wt-head">
        <div className="wt-example-badge">
          <GitFork size={14} aria-hidden="true" />
          <span>Example · Capecitabine in residual TNBC</span>
        </div>
        <label className="wt-endpoint-wrap">
          <span className="sr-only">Endpoint</span>
          <select
            aria-label="Walkthrough endpoint"
            value={endpointId}
            onChange={e => setEndpointId(e.target.value as WalkthroughEndpointId)}
          >
            <option value="os">Overall survival</option>
            <option value="dfs">Disease-free survival</option>
          </select>
        </label>
      </div>

      <p className="wt-question">{ep.question}</p>

      <div className="wt-toolbar">
        <div className="wt-tabs" role="tablist" aria-label="Walkthrough view">
          {(
            [
              ["graph", "Graph"],
              ["estimates", "Estimates"],
              ["certainty", "Certainty"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "is-active" : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "graph" && (
        <div className="wt-canvas">
          <svg
            className="wt-wires"
            viewBox="0 0 960 320"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Trial -> Effect claim connectors */}
            <path className="wt-wire is-supports" d="M 308 56 C 350 56, 352 152, 392 152" />
            <path className="wt-wire is-supports" d="M 308 160 C 348 160, 352 160, 392 160" />
            <path className="wt-wire is-disputes" d="M 308 264 C 350 264, 352 168, 392 168" />
            {/* Effect claim -> Translation & Decision connectors */}
            <path className="wt-wire is-translation" d="M 598 150 C 636 150, 636 114, 676 114" />
            <path className="wt-wire is-decision" d="M 598 170 C 636 170, 636 206, 676 206" />
          </svg>

          <div className="wt-col wt-col-trials">
            {ep.trials.map(trial => (
              <button
                key={trial.id}
                type="button"
                className={
                  "wt-node wt-node-trial is-" +
                  trial.relation +
                  (selected === trial.id ? " is-selected" : "")
                }
                onClick={() => setSelected(trial.id)}
              >
                <span className="wt-node-top">
                  <strong>
                    {trial.name} <Info size={12} aria-hidden="true" />
                  </strong>
                  <em className={"wt-pill is-" + trial.relation}>{trial.relationLabel}</em>
                </span>
                <span className="wt-node-sub">{trial.cohortLabel}</span>
                <span className="wt-node-est">{trial.estimateText}</span>
              </button>
            ))}
          </div>

          <div className="wt-col wt-col-claim">
            <button
              type="button"
              className={"wt-node wt-node-claim" + (selected === "claim" ? " is-selected" : "")}
              onClick={() => setSelected("claim")}
            >
              <span className="wt-node-kicker">
                <FileText size={13} aria-hidden="true" />
                Effect claim
              </span>
              <strong>{ep.claimTitle}</strong>
              <span className="wt-node-sub">{ep.claimSubtitle}</span>
              <span className="wt-certainty">
                <span className="wt-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map(step => (
                    <i key={step} className={step <= ep.certaintyLevel ? "is-on" : undefined} />
                  ))}
                </span>
                <span>{ep.certaintyLabel}</span>
              </span>
            </button>
          </div>

          <div className="wt-col wt-col-outcomes">
            <button
              type="button"
              className={
                "wt-node wt-node-translation" + (selected === "translation" ? " is-selected" : "")
              }
              onClick={() => setSelected("translation")}
            >
              <span className="wt-node-kicker is-amber">
                <CircleHelp size={13} aria-hidden="true" />
                {WALKTHROUGH_TRANSLATION.kicker}
              </span>
              <strong>{WALKTHROUGH_TRANSLATION.title}</strong>
              <span className="wt-node-sub">{WALKTHROUGH_TRANSLATION.subtitle}</span>
            </button>

            <button
              type="button"
              className={"wt-node wt-node-decision" + (selected === "decision" ? " is-selected" : "")}
              onClick={() => setSelected("decision")}
            >
              <span className="wt-node-kicker is-blue">
                <ListChecks size={13} aria-hidden="true" />
                {WALKTHROUGH_DECISION.kicker}
              </span>
              <strong>{WALKTHROUGH_DECISION.title}</strong>
              <span className="wt-node-sub">{WALKTHROUGH_DECISION.subtitle}</span>
            </button>
          </div>
        </div>
      )}

      {tab === "estimates" && (
        <div className="wt-panel wt-estimates" role="tabpanel">
          <div className="wt-est-legend">
            <span>Favours capecitabine (HR &lt; 1.0)</span>
            <span>No difference (HR 1.0)</span>
            <span>Favours control (HR &gt; 1.0)</span>
          </div>
          <div className="wt-forest">
            {ep.trials.map(trial => {
              const left = hrToPct(trial.ciLow);
              const right = hrToPct(trial.ciHigh);
              const mid = hrToPct(trial.hr);
              return (
                <button
                  key={trial.id}
                  type="button"
                  className={"wt-forest-row" + (selected === trial.id ? " is-selected" : "")}
                  onClick={() => setSelected(trial.id)}
                >
                  <span className="wt-forest-label">
                    <strong>{trial.name}</strong>
                    <small>{trial.cohortLabel}</small>
                  </span>
                  <span className="wt-forest-track" aria-hidden="true">
                    <i className="wt-null-line" style={{ left: `${nullLinePct}%` }} />
                    <span
                      className={"wt-ci-bar is-" + trial.relation}
                      style={{ left: `${left}%`, width: `${Math.max(1.5, right - left)}%` }}
                    />
                    <span
                      className={"wt-point is-" + trial.relation}
                      style={{ left: `${mid}%` }}
                    />
                  </span>
                  <span className="wt-forest-val">
                    <strong>HR {trial.hr.toFixed(2)}</strong>
                    <small>
                      {trial.ciLow.toFixed(2)} to {trial.ciHigh.toFixed(2)}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === "certainty" && (
        <div className="wt-panel wt-certainty-panel" role="tabpanel">
          <ol className="wt-grade-list">
            {ep.certaintySteps.map(step => (
              <li key={step.domain}>
                <span className={"wt-grade-delta" + (step.delta.startsWith("-") ? " is-down" : "")}>
                  {step.delta}
                </span>
                <div>
                  <strong>{step.domain}</strong>
                  <p>{step.reason}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="wt-assumption-callout">
            <CircleHelp size={15} aria-hidden="true" />
            <div>
              <strong>Post-immunotherapy translation gap:</strong> {WALKTHROUGH_TRANSLATION.detail}
            </div>
          </div>
        </div>
      )}

      <div className="wt-footer">
        <p>
          <strong>{activeFooter.title}.</strong> {activeFooter.text}
        </p>
        <div className="wt-footer-links">
          <a href={activeFooter.href} className="wt-record-link">
            View record <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a href={activeFooter.graphHref} className="wt-record-link is-graph">
            <GitFork size={14} aria-hidden="true" />
            View graph <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="wt-caption">
        Every node traces to a live record in Convex. Select any node to inspect its source.
      </div>
    </div>
  );
}
