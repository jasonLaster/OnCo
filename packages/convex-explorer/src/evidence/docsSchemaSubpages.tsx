import { useMemo, useState } from "react";
import type { DocSectionHeading } from "./docsHtml";
import {
  ENDPOINTS_BY_FAMILY,
  ENTITY_ENUMS,
  POPULATION_ENUMS,
  REASONING_ENUMS,
  RESULT_ENUMS,
  SITUATION_DIMENSIONS,
  type SchemaEnumGroup,
} from "./docsSchemaConstants";

export const SCHEMA_ENTITIES_TITLE = "Records and entities";
export const SCHEMA_POPULATIONS_TITLE = "Populations, cohorts and subgroups";
export const SCHEMA_RESULTS_TITLE = "Paper results and endpoints";
export const SCHEMA_REASONING_TITLE = "Claims, assumptions and decisions";

function headingsFromGroups(groups: readonly SchemaEnumGroup[]): DocSectionHeading[] {
  return groups.map(g => ({ id: g.id, label: `${g.title.split(" (")[0]} (${g.values.length})` }));
}

export const SCHEMA_ENTITIES_HEADINGS: readonly DocSectionHeading[] = [
  { id: "summary", label: "Overview" },
  ...headingsFromGroups(ENTITY_ENUMS),
];

export const SCHEMA_POPULATIONS_HEADINGS: readonly DocSectionHeading[] = [
  { id: "summary", label: "Overview" },
  ...headingsFromGroups(POPULATION_ENUMS),
  { id: "situation-dimensions", label: `Situation dimensions (${SITUATION_DIMENSIONS.length})` },
];

export const SCHEMA_RESULTS_HEADINGS: readonly DocSectionHeading[] = [
  { id: "summary", label: "Overview" },
  ...headingsFromGroups(RESULT_ENUMS),
  {
    id: "canonical-endpoints",
    label: `Canonical endpoints (${Object.values(ENDPOINTS_BY_FAMILY).reduce((n, xs) => n + xs.length, 0)})`,
  },
];

export const SCHEMA_REASONING_HEADINGS: readonly DocSectionHeading[] = [
  { id: "summary", label: "Overview" },
  ...headingsFromGroups(REASONING_ENUMS),
];

function EnumSummaryTable({ groups }: { groups: readonly SchemaEnumGroup[] }) {
  return (
    <div className="cd-table">
      <table>
        <thead>
          <tr>
            <th>Constant</th>
            <th style={{ textAlign: "right" }}>Count</th>
            <th>Defined in</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(g => (
            <tr key={g.id}>
              <td>
                <a href={`#${g.id}`}>{g.title}</a>
              </td>
              <td style={{ textAlign: "right" }}>
                <strong>{g.values.length}</strong>
              </td>
              <td>
                <code>{g.source}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EnumGroupSection({ group }: { group: SchemaEnumGroup }) {
  return (
    <section className="cd-enum-section" aria-labelledby={group.id}>
      <h2 id={group.id}>
        {group.title} <span className="cd-count-pill">{group.values.length}</span>
      </h2>
      <p>
        {group.description} Source: <code>{group.source}</code>.
      </p>
      <ul className="cd-enum-chips">
        {group.values.map(val => (
          <li key={val}>
            <code>{val}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SchemaEntitiesDoc() {
  const totalValues = ENTITY_ENUMS.reduce((sum, g) => sum + g.values.length, 0);
  return (
    <div className="cd-rich">
      <p className="cd-lede-inline">
        Every allowed constant for top-level <a href="/docs/schema#record">records (entities)</a>, target annotations
        and care protocols: <strong>{ENTITY_ENUMS.length} constant sets</strong> totalling{" "}
        <strong>{totalValues} values</strong>, read directly from <code>src/lib/kinds.ts</code>.
      </p>
      <h2 id="summary">Overview</h2>
      <EnumSummaryTable groups={ENTITY_ENUMS} />
      {ENTITY_ENUMS.map(g => (
        <EnumGroupSection key={g.id} group={g} />
      ))}
    </div>
  );
}

export function SchemaPopulationsDoc() {
  const [query, setQuery] = useState("");
  const totalDimensionValues = useMemo(
    () => SITUATION_DIMENSIONS.reduce((sum, d) => sum + d.values.length, 0),
    [],
  );
  const filteredDimensions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SITUATION_DIMENSIONS;
    return SITUATION_DIMENSIONS.filter(
      d =>
        d.name.toLowerCase().includes(q) ||
        d.values.some(v => v.toLowerCase().includes(q)),
    );
  }, [query]);

  return (
    <div className="cd-rich">
      <p className="cd-lede-inline">
        Every controlled constant used to describe who was studied: group formation, analysis populations, subgroup
        timing, cohort CNS envelopes, observation units and the full{" "}
        <strong>{SITUATION_DIMENSIONS.length}-dimension Situation vocabulary</strong> (
        <strong>{totalDimensionValues} allowed values</strong>). See{" "}
        <a href="/docs/schema#trial">Trial, paper and cohort</a> for how these fields fit together.
      </p>

      <h2 id="summary">Overview</h2>
      <EnumSummaryTable groups={POPULATION_ENUMS} />
      <p>
        In addition to the {POPULATION_ENUMS.length} constant sets above, <code>Situation</code> defines{" "}
        <strong>{SITUATION_DIMENSIONS.length} typed dimensions</strong> with{" "}
        <strong>{totalDimensionValues} values</strong> in{" "}
        <code>src/lib/reasoning/situation/dimensions.ts</code>. An omitted dimension stays open rather than silently
        matching.
      </p>

      {POPULATION_ENUMS.map(g => (
        <EnumGroupSection key={g.id} group={g} />
      ))}

      <section className="cd-enum-section" aria-labelledby="situation-dimensions">
        <h2 id="situation-dimensions">
          Situation dimensions (<code>DIMENSION_NAMES</code>){" "}
          <span className="cd-count-pill">{SITUATION_DIMENSIONS.length}</span>
        </h2>
        <p>
          Every patient-population dimension checked by <code>SituationSchema</code> and its allowed values. Filter by
          dimension name or value below.
        </p>
        <div className="cd-enum-filter">
          <label htmlFor="cd-dim-search" className="cd-enum-filter-label">
            Filter dimensions or values
          </label>
          <input
            id="cd-dim-search"
            type="search"
            className="cd-enum-filter-input"
            placeholder="e.g. stage, brca, pdl1, neoadjuvant..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <span className="cd-enum-filter-meta">
            Showing {filteredDimensions.length} of {SITUATION_DIMENSIONS.length} dimensions ({totalDimensionValues}{" "}
            values)
          </span>
        </div>
        <div className="cd-table">
          <table>
            <thead>
              <tr>
                <th>Dimension</th>
                <th style={{ textAlign: "right" }}>Values</th>
                <th>Allowed values</th>
              </tr>
            </thead>
            <tbody>
              {filteredDimensions.map(dim => (
                <tr key={dim.name}>
                  <td>
                    <code>{dim.name}</code>
                  </td>
                  <td style={{ textAlign: "right" }}>{dim.values.length}</td>
                  <td>
                    <span className="cd-enum-inline-list">
                      {dim.values.map(v => (
                        <code key={v}>{v}</code>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function SchemaResultsDoc() {
  const families = Object.entries(ENDPOINTS_BY_FAMILY);
  const totalEndpoints = families.reduce((sum, [, xs]) => sum + xs.length, 0);

  return (
    <div className="cd-rich">
      <p className="cd-lede-inline">
        Every allowed statistical shape for a <a href="/docs/schema#paper-result">PaperResult</a>, time origin,
        interval scale and all <strong>{totalEndpoints} canonical endpoints</strong> grouped across{" "}
        <strong>{families.length} endpoint families</strong>.
      </p>

      <h2 id="summary">Overview</h2>
      <EnumSummaryTable groups={RESULT_ENUMS} />

      {RESULT_ENUMS.map(g => (
        <EnumGroupSection key={g.id} group={g} />
      ))}

      <section className="cd-enum-section" aria-labelledby="canonical-endpoints">
        <h2 id="canonical-endpoints">
          Canonical endpoints (<code>ENDPOINTS</code>){" "}
          <span className="cd-count-pill">{totalEndpoints}</span>
        </h2>
        <p>
          Defined in <code>src/lib/reasoning/argument-schema.ts</code> and grouped by{" "}
          <code>ENDPOINT_FAMILY</code> ({families.length} families). An evidence line answers a doubt on another line
          only when both measure the same endpoint family.
        </p>
        <div className="cd-table">
          <table>
            <thead>
              <tr>
                <th>Family</th>
                <th style={{ textAlign: "right" }}>Count</th>
                <th>Endpoints</th>
              </tr>
            </thead>
            <tbody>
              {families.map(([family, eps]) => (
                <tr key={family}>
                  <td>
                    <code>{family}</code>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <strong>{eps.length}</strong>
                  </td>
                  <td>
                    <span className="cd-enum-inline-list">
                      {eps.map(ep => (
                        <code key={ep}>{ep}</code>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function SchemaReasoningDoc() {
  const totalValues = REASONING_ENUMS.reduce((sum, g) => sum + g.values.length, 0);
  return (
    <div className="cd-rich">
      <p className="cd-lede-inline">
        Every controlled constant for <a href="/docs/schema#claim">claims, assumptions and defeaters</a> and{" "}
        <a href="/docs/schema#decision-aid">decision aids</a>: <strong>{REASONING_ENUMS.length} constant sets</strong>{" "}
        totalling <strong>{totalValues} values</strong>.
      </p>
      <h2 id="summary">Overview</h2>
      <EnumSummaryTable groups={REASONING_ENUMS} />
      {REASONING_ENUMS.map(g => (
        <EnumGroupSection key={g.id} group={g} />
      ))}
    </div>
  );
}
