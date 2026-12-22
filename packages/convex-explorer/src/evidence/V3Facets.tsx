import type { Fields, ResultFacets } from "../api";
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
