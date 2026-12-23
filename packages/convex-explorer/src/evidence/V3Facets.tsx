import type { Fields, Json, ResultFacets, TrialSpecRecord, TrialSpecValue } from "../api";
import { endpointFacet, protocolSummariesOf, subgroupFacet, subgroupTimingFacet, timeOriginFacet, type FacetChip } from "./model";

function Chip({ chip }: { chip: FacetChip }) {
  return (
    <span className={"v3-chip is-" + chip.tone} title={chip.title}>
      {chip.text}
    </span>
  );
}

/**
 * Schema v3 facets of one paper result: the canonical endpoint with who decided it, and the subgroup family with its
 * levels, formation time and flags. Renders nothing for a row the version 3 registries do not describe.
 */
export function ResultFacetStrip({
  facets,
  bodyShowsSubgroup,
  bodyShowsFormedAt,
}: {
  facets?: ResultFacets;
  bodyShowsSubgroup?: boolean;
  bodyShowsFormedAt?: boolean;
}) {
  const endpoint = endpointFacet(facets);
  const subgroup = subgroupFacet(facets, bodyShowsSubgroup, bodyShowsFormedAt);
  const timing = subgroupTimingFacet(facets);
  const origin = timeOriginFacet(facets);
  if (!endpoint && !subgroup && !timing && !origin) return null;
  return (
    <div className="v3-facets" data-testid="v3-facets">
      {endpoint && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Endpoint</span>
          <code className="v3-code">{endpoint.code}</code>
          {endpoint.family && <span className="v3-family">{endpoint.family}</span>}
          <Chip chip={endpoint.from} />
        </div>
      )}
      {subgroup && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Subgroup</span>
          {subgroup.family && <strong>{subgroup.family}</strong>}
          {subgroup.strata.length > 0 && <span className="v3-family">{subgroup.strata.join(" · ")}</span>}
          {subgroup.chips.map(c => (
            <Chip key={c.text} chip={c} />
          ))}
        </div>
      )}
      {timing && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Subgroup timing</span>
          <span>{timing.text}</span>
          {timing.chip && <Chip chip={timing.chip} />}
        </div>
      )}
      {origin && (
        <div className="v3-facet-row">
          <span className="v3-facet-label">Time origin</span>
          <span>{origin.text}</span>
          {origin.chip && <Chip chip={origin.chip} />}
        </div>
      )}
    </div>
  );
}

/** What each protocol spec naming this trial obliges: its authority, gate strength, bounds and therapy rules. */
export function ProtocolSummarySection({ payload }: { payload: Fields }) {
  const specs = protocolSummariesOf(payload);
  if (!specs.length) return null;
  return (
    <section className="section-block" data-testid="protocol-summaries">
      <div className="section-label">Protocol eligibility ({specs.length})</div>
      <div className="u-stack">
        {specs.map(s => (
          <article key={s.specId} className="u-card">
            <div className="u-card-top">
              <span className="u-card-kind">{s.authority}</span>
              <span className="v3-chip is-plain">{s.gate}</span>
              {s.consensus && <span className="v3-chip is-plain">Consensus: {s.consensus}</span>}
              {s.supersededBy && (
                <span className="v3-chip is-warn" title={`Readers apply ${s.supersededBy} in its place`}>
                  Superseded
                </span>
              )}
            </div>
            {s.cohorts.length > 0 && (
              <p className="u-card-meta" data-testid="protocol-cohorts">
                Applies to cohort{s.cohorts.length === 1 ? "" : "s"}: {s.cohorts.join(", ")}
              </p>
            )}
            {s.eligibility.length > 0 ? (
              <p className="u-card-meta">{s.eligibility.join(" · ")}</p>
            ) : (
              <p className="u-card-meta">No fitness or organ bounds stated.</p>
            )}
            {s.caveats.length > 0 && (
              <ul className="v3-rules" data-testid="protocol-caveats">
                {s.caveats.map((c, i) => (
                  <li key={i} className="v3-family">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            {s.therapyRules.length > 0 && (
              <ul className="v3-rules">
                {s.therapyRules.map((r, i) => (
                  <li key={i}>
                    <span className={"v3-chip is-" + (r.rule === "excluded" ? "warn" : "plain")}>{r.rule}</span>{" "}
                    {r.agent}
                    {r.phase && <span className="v3-family"> · {r.phase}</span>}
                    {r.timing && <span className="v3-family" data-testid="rule-timing"> · {r.timing}</span>}
                    {r.note && <span className="v3-family"> · {r.note}</span>}
                  </li>
                ))}
                {s.therapyRuleCount > s.therapyRules.length && (
                  <li className="v3-family">and {s.therapyRuleCount - s.therapyRules.length} more therapy rules</li>
                )}
              </ul>
            )}
            <p className="u-card-meta">
              {[
                s.biomarkerGateCount > 0 && `${s.biomarkerGateCount} biomarker gate${s.biomarkerGateCount === 1 ? "" : "s"}`,
                s.hasDiseaseGates && "disease gates",
                s.amendmentCount > 0 && `${s.amendmentCount} amendment${s.amendmentCount === 1 ? "" : "s"}`,
                `${s.sourceCount} quoted source${s.sourceCount === 1 ? "" : "s"}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

const SPEC_AUTHORITY_LABELS: Record<string, string> = {
  "randomized-protocol": "Randomized protocol",
  "single-arm-protocol": "Single-arm protocol",
  "observational-cohort": "Observational cohort",
  "regulatory-label": "Regulatory label",
  guideline: "Guideline",
  "consensus-vote": "Consensus vote",
};

const SPEC_GATE_LABELS: Record<string, string> = {
  "trial-eligibility": "Trial eligibility",
  "conclusion-condition": "Conclusion condition",
  "label-indication": "Label indication",
  "safety-contraindication": "Safety contraindication",
  "consensus-recommendation": "Consensus recommendation",
};

const SPEC_FIELD_LABELS: Record<string, string> = {
  "fitness.ageMin": "Minimum age",
  "fitness.ageMax": "Maximum age",
  "fitness.ecogMax": "ECOG max",
  "fitness.kpsMin": "KPS min",
  "cns.policy": "CNS policy",
  "cns.leptomeningeal": "Leptomeningeal disease",
  "renal.minCrCl": "Minimum CrCl",
  "renal.serumCrAlt": "Serum creatinine alternative",
  "cardiac.lvefMin": "Minimum LVEF",
  "cardiac.qtcFMaxMs": "Maximum QTcF",
  "hepatic.childPugh": "Child-Pugh",
  "pulmonary.priorIldPneumonitis": "Prior ILD / pneumonitis",
  "diseaseGates.stageAtEntry": "Stage at entry",
  "diseaseGates.operability": "Operability",
  "diseaseGates.histologyRequired": "Required histology",
  crossover: "Crossover",
  authorityKind: "Trial design",
};

function specFieldLabel(path: string): string {
  if (SPEC_FIELD_LABELS[path]) return SPEC_FIELD_LABELS[path];
  if (path.startsWith("arms[") && path.includes(".schedules[")) return "Arm schedule";
  if (path.startsWith("arms[")) return "Trial arm";
  if (path.startsWith("diseaseGates.otherCriteria[")) return "Eligibility criterion";
  if (path.startsWith("biomarkerGates[")) return "Biomarker gate";
  if (path.startsWith("therapyRules[")) return "Therapy rule";
  if (path.startsWith("unverified.")) return `Unverified ${path.slice(11)} limit`;
  return path;
}

function formatSpecValue(path: string, value: Json): string {
  if (value === null || value === undefined) return "Not specified";
  if (typeof value === "number") {
    if (path === "fitness.ageMin") return `≥ ${value} years`;
    if (path === "fitness.ageMax") return `≤ ${value} years`;
    if (path === "fitness.ecogMax") return `≤ ${value}`;
    if (path === "fitness.kpsMin") return `≥ ${value}`;
    if (path === "renal.minCrCl") return `≥ ${value} mL/min`;
    if (path === "cardiac.lvefMin") return `≥ ${value}%`;
    return String(value);
  }
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(item => formatSpecValue(path, item)).join(", ");
  const obj = value as Record<string, Json>;
  if (path.startsWith("arms[") && !path.includes(".schedules[")) {
    const labelText = typeof obj.label === "string" ? obj.label : "";
    const roleText = typeof obj.role === "string" ? obj.role : "";
    return [labelText, roleText && `(${roleText})`].filter(Boolean).join(" ");
  }
  if (path.startsWith("diseaseGates.otherCriteria[")) {
    const req = typeof obj.requirement === "string" ? obj.requirement : "";
    const crit = typeof obj.criterion === "string" ? obj.criterion : "";
    return [req && `[${req}]`, crit].filter(Boolean).join(" ");
  }
  if (path.startsWith("therapyRules[")) {
    const rule = typeof obj.rule === "string" ? obj.rule : "";
    const agent = typeof obj.agentOrClass === "string" ? obj.agentOrClass : "";
    const phase = typeof obj.phase === "string" ? obj.phase : "";
    return [rule, agent, phase && `(${phase})`].filter(Boolean).join(" ");
  }
  if (path.startsWith("biomarkerGates[")) {
    const marker = typeof obj.biomarker === "string" ? obj.biomarker : typeof obj.marker === "string" ? obj.marker : "";
    const req = typeof obj.requirement === "string" ? obj.requirement : "";
    return [marker, req].filter(Boolean).join(" · ") || JSON.stringify(obj);
  }
  if (path === "cardiac.qtcFMaxMs") {
    const parts = [
      typeof obj.male === "number" && `male ${obj.exclusive ? "<" : "≤"} ${obj.male} ms`,
      typeof obj.female === "number" && `female ${obj.exclusive ? "<" : "≤"} ${obj.female} ms`,
    ].filter(Boolean);
    if (parts.length) return parts.join(", ");
  }
  if (typeof obj.text === "string" && obj.text.trim()) return obj.text.trim();
  return JSON.stringify(obj);
}

function fillMethodChip(fillMethod: TrialSpecValue["fillMethod"]): FacetChip {
  if (fillMethod === "code-copied") {
    return {
      text: "Code-copied",
      tone: "decided",
      title: "Copied directly from structured ClinicalTrials.gov registry fields or deterministic eligibility rules",
    };
  }
  return {
    text: "Model-read (registry)",
    tone: "proposed",
    title: "Extracted by a model from ClinicalTrials.gov registry text, verbatim-verified and audited",
  };
}

/**
 * Audited protocol spec for a trial (Schema v3, TS-SERVE).
 * Shows only releasable values (code-copied and registry-quoted model values audited OK/P2),
 * how each value was filled, its verbatim registry quote and source, and what is missing.
 */
export function TrialSpecSection({ trialSpec }: { trialSpec?: TrialSpecRecord | null }) {
  if (!trialSpec) {
    return (
      <section className="section-block" data-testid="trial-spec-empty">
        <div className="section-label">Audited protocol spec</div>
        <p className="u-card-meta">
          No audited protocol spec is available for this trial yet.
        </p>
      </section>
    );
  }

  const authority = SPEC_AUTHORITY_LABELS[trialSpec.authorityKind] ?? trialSpec.authorityKind;
  const gateLabel = SPEC_GATE_LABELS[trialSpec.gateStrength] ?? trialSpec.gateStrength;
  const values = trialSpec.values ?? [];
  const gaps = trialSpec.gaps ?? [];

  return (
    <section className="section-block" data-testid="trial-spec">
      <div className="section-label">Audited protocol spec</div>
      <article className="u-card">
        <div className="u-card-top">
          <span className="u-card-kind">{authority}</span>
          <span className="v3-chip is-plain">{gateLabel}</span>
          <span className="v3-chip is-plain">{trialSpec.wave}</span>
        </div>
        <p className="u-card-meta" data-testid="trial-spec-counts">
          {[
            `${trialSpec.codeValueCount} code-copied`,
            `${trialSpec.modelValueCount} model-read (registry)`,
            trialSpec.heldValueCount > 0 && `${trialSpec.heldValueCount} paper-quoted held`,
            trialSpec.rejectedValueCount > 0 && `${trialSpec.rejectedValueCount} audit-omitted`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {values.length > 0 ? (
          <ul className="v3-rules" data-testid="trial-spec-values">
            {values.map((item, idx) => (
              <li key={`${item.path}-${idx}`}>
                <div>
                  <strong>{specFieldLabel(item.path)}</strong>: {formatSpecValue(item.path, item.value)}{" "}
                  <Chip chip={fillMethodChip(item.fillMethod)} />
                  {item.section && <span className="v3-chip is-plain">{item.section}</span>}
                </div>
                {item.quote && (
                  <div className="v3-family">
                    “{item.quote}”{" "}
                    {item.sourceUrl ? (
                      <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="u-link">
                        {item.sourceLabel || "ClinicalTrials.gov"}
                      </a>
                    ) : (
                      <span>{item.sourceLabel}</span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="u-card-meta">No releasable protocol values recorded.</p>
        )}

        {trialSpec.gate && (
          <div className="v3-facets" data-testid="trial-spec-gate">
            <div className="v3-facet-row">
              <span className="v3-facet-label">Decision gate</span>
              <code className="v3-code">{trialSpec.gate.reversalTriggers[0]?.condition?.path ?? trialSpec.gate.id}</code>
              <span className="v3-family">
                {trialSpec.gate.claimIds.length} linked claim{trialSpec.gate.claimIds.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        )}

        {gaps.length > 0 && (
          <div data-testid="trial-spec-gaps">
            <p className="u-card-meta">
              <strong>Missing or not recorded ({gaps.length})</strong>
            </p>
            <ul className="v3-rules">
              {gaps.map((gap, idx) => (
                <li key={idx} className="v3-family">
                  {gap}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </section>
  );
}
