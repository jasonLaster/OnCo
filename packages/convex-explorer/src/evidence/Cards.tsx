import { Fragment } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ClaimRow, Fields, Json, Row } from "../api";
import { defeaterKind, defeaterStatus, humanize, isDesignDefeater } from "../claimView";
import { label, object, text } from "../format";
import type { DecisionCitation, DecisionCitationRole } from "../sliceGraph";
import { claimStanding, headlineFigure } from "./model";

function asArray(v: Json | undefined): Json[] {
  return Array.isArray(v) ? v : [];
}

/** Human-readable formatting for an InterventionItem (string slug or `{ kind, id }` object). */
export function formatInterventionItem(raw: Json): string {
  if (typeof raw === "string") return humanize(raw);
  const obj = object(raw);
  const id = text(obj.id);
  const kind = text(obj.kind);
  if (id && kind && kind !== "drug") return `${humanize(id)} (${humanize(kind, false)})`;
  return id ? humanize(id) : kind ? humanize(kind) : "";
}

/** Flatten a typed Situation or union of Situations into concise key/value branches. */
export function formatSituationBranches(raw: Json | undefined): { entries: [string, string][] }[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .map(item => {
      const obj = object(item);
      const entries: [string, string][] = [];
      for (const [k, v] of Object.entries(obj)) {
        if (v == null) continue;
        if (Array.isArray(v)) {
          const vals = v.map(x => humanize(text(x), false)).filter(Boolean);
          if (vals.length) entries.push([humanize(k), vals.join(", ")]);
        } else {
          const s = humanize(text(v), false);
          if (s) entries.push([humanize(k), s]);
        }
      }
      return { entries };
    })
    .filter(b => b.entries.length > 0);
}

export function SituationLine({ raw, compact = false }: { raw: Json | undefined; compact?: boolean }) {
  const branches = formatSituationBranches(raw);
  if (!branches.length) return null;
  if (compact) {
    return (
      <div className="sit-inline">
        {branches.map((b, bi) => (
          <Fragment key={bi}>
            {bi > 0 && <span className="sit-or">OR</span>}
            {b.entries.map(([k, v]) => (
              <span key={k} className="sit-pair">
                <small>{k}</small> {v}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    );
  }
  return (
    <div className="sit-block">
      {branches.map((b, bi) => (
        <div key={bi} className="sit-branch">
          {bi > 0 && <div className="sit-or-rule">or eligible if</div>}
          <dl className="sit-grid">
            {b.entries.map(([k, v]) => (
              <div key={k} className="sit-cell">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export function roleTone(role: DecisionCitationRole): "supported" | "contested" | "neutral" {
  return role === "for" ? "supported" : role === "against" ? "contested" : "neutral";
}

export function roleName(role: DecisionCitationRole): string {
  return role === "for" ? "For" : role === "against" ? "Against" : "Uncertainty";
}

export interface ParsedDecisionArg {
  claim: string;
  summary: string;
}

export interface ParsedDecisionOption {
  id: string;
  label: string;
  appliesTo?: Json;
  interventions: string[];
  argumentsFor: ParsedDecisionArg[];
  argumentsAgainst: ParsedDecisionArg[];
  uncertainties: string[];
  requiresPrior: string[];
  conflictsWith: string[];
}

export interface ParsedDecisionModel {
  id: string;
  title: string;
  situation?: Json;
  options: ParsedDecisionOption[];
  citedClaimIds: string[];
}

export function parseDecisionModel(row: Row): ParsedDecisionModel | null {
  const b = row.body;
  if (!b) return null;
  const id = text(b.id) || row.key.split("/").pop() || row.key;
  const title = text(b.title) || humanize(id);
  const cited = new Set<string>();
  const parseArgs = (raw: Json | undefined): ParsedDecisionArg[] =>
    asArray(raw)
      .map(item => {
        if (typeof item === "string") {
          cited.add(item);
          return { claim: item, summary: "" };
        }
        const o = object(item);
        const claim = text(o.claim);
        if (claim) cited.add(claim);
        return { claim, summary: text(o.summary) };
      })
      .filter(a => a.claim || a.summary);

  const options: ParsedDecisionOption[] = asArray(b.options).map((raw, idx) => {
    const o = object(raw);
    const optId = text(o.id) || `option-${idx + 1}`;
    const argumentsFor = parseArgs(o.argumentsFor);
    const argumentsAgainst = parseArgs(o.argumentsAgainst);
    const uncertainties = asArray(o.uncertainties)
      .map(u => (typeof u === "string" ? u : text(object(u).claim) || text(object(u).id)))
      .filter(Boolean);
    for (const u of uncertainties) cited.add(u);
    return {
      id: optId,
      label: text(o.label) || text(o.title) || humanize(optId),
      appliesTo: o.appliesTo,
      interventions: asArray(o.intervention).map(formatInterventionItem).filter(Boolean),
      argumentsFor,
      argumentsAgainst,
      uncertainties,
      requiresPrior: asArray(o.requiresPrior).map(formatInterventionItem).filter(Boolean),
      conflictsWith: asArray(o.conflictsWith).map(x => humanize(text(x))).filter(Boolean),
    };
  });

  return { id, title, situation: b.situation, options, citedClaimIds: [...cited] };
}

/** Unified Editorial Decision Model Card — shared by Decisions view and Graph viewer. */
export function DecisionCard({
  row,
  sliceId,
  highlightClaimId,
  onOpenClaim,
  onOpenGraph,
}: {
  row: Row;
  sliceId: string;
  highlightClaimId?: string;
  onOpenClaim: (claimId: string, sliceId: string) => void;
  onOpenGraph?: (claimId: string, sliceId: string) => void;
}) {
  const model = parseDecisionModel(row);
  if (!model) return null;

  const isHit = (id: string) => Boolean(highlightClaimId && id === highlightClaimId);

  return (
    <article className="u-decision-card">
      <div className="u-card-kicker">
        <span>{humanize(sliceId)}</span>
        <span className="sep">/</span>
        <span>Decision model</span>
        <code>{model.id}</code>
      </div>
      <h2 className="u-decision-title">{model.title}</h2>
      <div className="u-decision-summary">
        <span>
          {model.options.length} {model.options.length === 1 ? "option" : "options"}
        </span>
        <span>·</span>
        <span>
          {model.citedClaimIds.length} cited {model.citedClaimIds.length === 1 ? "claim" : "claims"}
        </span>
      </div>

      {model.situation && (
        <div className="u-situation-wrap">
          <div className="section-label">Clinical situation</div>
          <SituationLine raw={model.situation} />
        </div>
      )}

      <div className="u-options-list">
        {model.options.map(opt => {
          const optionMatches =
            Boolean(highlightClaimId) &&
            (opt.argumentsFor.some(a => isHit(a.claim)) ||
              opt.argumentsAgainst.some(a => isHit(a.claim)) ||
              opt.uncertainties.some(isHit));
          return (
            <section
              key={opt.id}
              className={"u-option" + (optionMatches ? " is-traced" : "")}
              aria-label={opt.label}
            >
              <div className="u-option-head">
                <div>
                  <h3 className="u-option-title">{opt.label}</h3>
                  {opt.interventions.length > 0 && (
                    <p className="u-option-rx">{opt.interventions.join(" + ")}</p>
                  )}
                </div>
                <code>{opt.id}</code>
              </div>

              {opt.appliesTo && <SituationLine raw={opt.appliesTo} compact />}

              {(opt.requiresPrior.length > 0 || opt.conflictsWith.length > 0) && (
                <div className="u-option-constraints">
                  {opt.requiresPrior.length > 0 && (
                    <span>
                      <strong>Requires prior:</strong> {opt.requiresPrior.join(", ")}
                    </span>
                  )}
                  {opt.conflictsWith.length > 0 && (
                    <span>
                      <strong>Conflicts with:</strong> {opt.conflictsWith.join(", ")}
                    </span>
                  )}
                </div>
              )}

              <div className="u-arg-columns">
                <div className="u-arg-col is-for">
                  <div className="u-arg-label">Arguments for ({opt.argumentsFor.length})</div>
                  {opt.argumentsFor.length ? (
                    <ul>
                      {opt.argumentsFor.map((arg, idx) => (
                        <li key={arg.claim + idx} className={isHit(arg.claim) ? "is-hit" : undefined}>
                          {arg.summary && <p>{arg.summary}</p>}
                          <div className="u-claim-links">
                            <button
                              type="button"
                              className="u-claim-ref"
                              onClick={() => onOpenClaim(arg.claim, sliceId)}
                            >
                              {arg.claim}
                              <ArrowRight size={12} />
                            </button>
                            {onOpenGraph && (
                              <button
                                type="button"
                                className="u-graph-ref"
                                onClick={() => onOpenGraph(arg.claim, sliceId)}
                              >
                                Graph
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="u-arg-empty">None recorded.</p>
                  )}
                </div>

                <div className="u-arg-col is-against">
                  <div className="u-arg-label">Arguments against ({opt.argumentsAgainst.length})</div>
                  {opt.argumentsAgainst.length ? (
                    <ul>
                      {opt.argumentsAgainst.map((arg, idx) => (
                        <li key={arg.claim + idx} className={isHit(arg.claim) ? "is-hit" : undefined}>
                          {arg.summary && <p>{arg.summary}</p>}
                          <div className="u-claim-links">
                            <button
                              type="button"
                              className="u-claim-ref is-rust"
                              onClick={() => onOpenClaim(arg.claim, sliceId)}
                            >
                              {arg.claim}
                              <ArrowRight size={12} />
                            </button>
                            {onOpenGraph && (
                              <button
                                type="button"
                                className="u-graph-ref"
                                onClick={() => onOpenGraph(arg.claim, sliceId)}
                              >
                                Graph
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="u-arg-empty">None recorded.</p>
                  )}
                </div>
              </div>

              {opt.uncertainties.length > 0 && (
                <div className="u-uncertainties">
                  <div className="u-arg-label">Open uncertainties ({opt.uncertainties.length})</div>
                  <div className="u-uncertainty-list">
                    {opt.uncertainties.map(u => (
                      <button
                        key={u}
                        type="button"
                        className={"u-claim-ref is-muted" + (isHit(u) ? " is-hit" : "")}
                        onClick={() => onOpenClaim(u, sliceId)}
                      >
                        {u}
                        <ArrowRight size={12} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}

/** Compact Claim Card used in Graph columns and Slice lists. */
export function UnifiedClaimCard({
  claim,
  roleTag,
  focused = false,
  onFocusGraph,
  onOpenDossier,
}: {
  claim: ClaimRow;
  roleTag?: string;
  focused?: boolean;
  onFocusGraph?: () => void;
  onOpenDossier?: () => void;
}) {
  const standing = claimStanding(claim);
  const figure = headlineFigure(claim);
  return (
    <article className={"u-card" + (focused ? " is-focused" : "")}>
      <div className="u-card-top">
        <span className="u-card-kind">{roleTag || label(claim.claimKind)}</span>
        <span className={"status-mark is-" + standing.tone}>
          <i aria-hidden="true" />
          {standing.label}
        </span>
      </div>
      <p className="u-card-stmt">{claim.statement}</p>
      {figure && <div className="u-card-figure">{figure}</div>}
      <div className="u-card-foot">
        <code>{claim.claimId}</code>
        <div className="u-card-actions">
          {onFocusGraph && !focused && (
            <button type="button" className="text-action" onClick={onFocusGraph}>
              Focus graph
            </button>
          )}
          {onOpenDossier && (
            <button type="button" className="text-action" onClick={onOpenDossier}>
              Dossier →
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Compact Decision Citation Card used in the Graph's Downstream column. */
export function DecisionCitationCard({
  citation,
  sliceId,
  claimId,
  onOpenDecision,
}: {
  citation: DecisionCitation;
  sliceId: string;
  claimId: string;
  onOpenDecision: (sliceId: string, decisionId: string, claimId: string) => void;
}) {
  return (
    <article className="u-card is-decision">
      <div className="u-card-top">
        <span className="u-card-kind">Decision model</span>
        <button
          type="button"
          className="text-action"
          onClick={() => onOpenDecision(sliceId, citation.decisionId, claimId)}
        >
          Open decision →
        </button>
      </div>
      <h4 className="u-card-title">{citation.title}</h4>
      <ul className="u-cit-list">
        {citation.matches.slice(0, 6).map((m, idx) => (
          <li key={`${m.optionId}-${m.role}-${idx}`} className="u-cit-row">
            <div className="u-cit-head">
              <span className={"u-role-tag is-" + roleTone(m.role)}>{roleName(m.role)}</span>
              <strong>{m.optionLabel}</strong>
            </div>
            {m.summary && <p>{m.summary}</p>}
          </li>
        ))}
      </ul>
      {citation.matches.length > 6 && (
        <div className="u-card-meta">+{citation.matches.length - 6} more option citations</div>
      )}
    </article>
  );
}

/** Unified Editorial Defeater Card for Slice & Graph views. */
export function UnifiedDefeaterCard({
  row,
  sliceId,
  onOpenClaim,
}: {
  row: Row;
  sliceId: string;
  onOpenClaim: (claimId: string, sliceId: string) => void;
}) {
  const b = row.body;
  if (!b) return null;
  const status = text(b.status) || "open";
  const kind = text(b.kind);
  const statement = text(b.statement);
  const isDesign = status === "open" && isDesignDefeater({ statement });
  const quiet = status !== "open" || isDesign;
  const target = object(b.target);
  const targetClaim = text(target.claim) || text(b.targetClaim);

  return (
    <article className={"defeater-item" + (quiet ? " is-quiet" : "")}>
      <div className="defeater-head">
        {isDesign ? "Design limitation" : defeaterStatus(status)}
        {kind ? ` · ${defeaterKind(kind)}` : ""}
      </div>
      <p>{statement || row.key}</p>
      <div className="u-card-foot" style={{ marginTop: 8 }}>
        <code>{text(b.id) || row.key}</code>
        {targetClaim && (
          <button type="button" className="text-action" onClick={() => onOpenClaim(targetClaim, sliceId)}>
            Target: {targetClaim} →
          </button>
        )}
      </div>
    </article>
  );
}

/** Unified Editorial Cohort Card — highlights nesting, overlap, and Enrolment Envelope. */
export function UnifiedCohortCard({ row }: { row: Row }) {
  const b = row.body;
  if (!b) return null;
  const id = text(b.id) || row.key;
  const n = typeof b.n === "number" ? b.n : null;
  const contained = Array.isArray(b.containedIn)
    ? b.containedIn.map(text).filter(Boolean)
    : text(b.containedIn)
      ? [text(b.containedIn)]
      : [];
  const overlaps = asArray(b.overlapsWith).map(text).filter(Boolean);
  const env = b.envelope ? object(b.envelope) : null;
  const enrolled = env?.enrolled ? object(env.enrolled) : null;

  const envPairs: [string, string][] = [];
  if (env) {
    if (env.ecogMax != null) envPairs.push(["ECOG max", `0–${env.ecogMax}`]);
    if (env.ageMin != null || env.ageMax != null)
      envPairs.push(["Age bounds", `${env.ageMin ?? "—"} to ${env.ageMax ?? "—"} yr`]);
    if (env.cns) envPairs.push(["CNS mets", humanize(text(env.cns), false)]);
    if (env.renalMinCrCl != null)
      envPairs.push(["Min CrCl", `${env.renalMinCrClExclusive ? ">" : "≥"}${env.renalMinCrCl} mL/min`]);
    if (env.lvefMin != null) envPairs.push(["Min LVEF", `≥${env.lvefMin}%`]);
    if (enrolled?.medianAge != null) envPairs.push(["Enrolled median age", `${enrolled.medianAge} yr`]);
    if (enrolled?.ecog2Percent != null) envPairs.push(["Enrolled ECOG 2", `${enrolled.ecog2Percent}%`]);
    if (enrolled?.age75PlusPercent != null) envPairs.push(["Enrolled 75+", `${enrolled.age75PlusPercent}%`]);
    if (enrolled?.cnsPercent != null) envPairs.push(["Enrolled CNS", `${enrolled.cnsPercent}%`]);
  }

  return (
    <article className="u-card">
      <div className="u-card-top">
        <span className="u-card-kind">Cohort{n != null ? ` · n = ${n.toLocaleString("en-US")}` : ""}</span>
        {text(b.trial) && (
          <a href={`/entity/${encodeURIComponent(text(b.trial))}`} className="text-action">
            Trial: {text(b.trial)} <ArrowUpRight size={12} />
          </a>
        )}
      </div>
      <p className="u-card-stmt">{text(b.description) || humanize(id)}</p>
      {(contained.length > 0 || overlaps.length > 0) && (
        <div className="u-card-meta">
          {contained.length > 0 && <span>Inside: {contained.join(", ")}</span>}
          {overlaps.length > 0 && <span>Overlaps: {overlaps.join(", ")}</span>}
        </div>
      )}
      {envPairs.length > 0 && (
        <dl className="sit-grid" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--hair-soft)" }}>
          {envPairs.map(([k, v]) => (
            <div key={k} className="sit-cell">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="u-card-foot">
        <code>{id}</code>
      </div>
    </article>
  );
}

/** Unified Editorial Result Binding Card — shows typed population, endpoint, and arms. */
export function UnifiedBindingCard({ row }: { row: Row }) {
  const b: Fields | null = row.body;
  if (!b) return null;
  const endpoint = text(b.endpoint);
  const intervention = asArray(b.intervention).map(formatInterventionItem).filter(Boolean);
  const comparator = asArray(b.comparator).map(formatInterventionItem).filter(Boolean);
  const compKind = text(b.comparatorKind);

  return (
    <article className="u-card">
      <div className="u-card-top">
        <span className="u-card-kind">Result binding</span>
        {endpoint && <span className="u-role-tag is-supported">{humanize(endpoint)}</span>}
      </div>
      {(intervention.length > 0 || comparator.length > 0 || compKind) && (
        <div className="u-card-figure">
          {intervention.join(" + ") || "Single group"}
          {(comparator.length > 0 || (compKind && compKind !== "none")) && (
            <> vs {comparator.length ? comparator.join(" + ") : humanize(compKind, false)}</>
          )}
        </div>
      )}
      {b.population && <SituationLine raw={b.population} compact />}
      <div className="u-card-foot">
        <code>{text(b.result) || row.key}</code>
        {text(b.assay) && <span className="u-card-meta">Assay: {text(b.assay)}</span>}
      </div>
    </article>
  );
}
