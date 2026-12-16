import { useQuery } from "convex/react";
import { X } from "lucide-react";
import { api, type ClaimFacets, type ClaimRow, type FacetOption, type Stats } from "./api";
import { count, label } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, FieldList, Heading, HistoryButton, Raw, SearchBox, Skeleton, Tag } from "./ui";

const FILTER_KEYS = [
  "cancer",
  "subtype",
  "setting",
  "stage",
  "rcb",
  "drug",
  "target",
  "payload",
  "endpoint",
  "claimKind",
  "sliceId",
] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

const PRESETS: ReadonlyArray<{ title: string; params: Partial<Record<FilterKey | "q", string>> }> = [
  { title: "Breast · TNBC", params: { cancer: "breast-cancer", subtype: "triple-negative" } },
  {
    title: "Breast · Post-neoadjuvant RCB",
    params: { cancer: "breast-cancer", setting: "post-neoadjuvant", rcb: "rcb-any" },
  },
  { title: "Breast · HER2 · DXd", params: { cancer: "breast-cancer", target: "her2", payload: "dxd" } },
  { title: "Breast · Metastatic", params: { cancer: "breast-cancer", setting: "metastatic" } },
  { title: "Breast · Neoadjuvant · pCR", params: { cancer: "breast-cancer", setting: "neoadjuvant", rcb: "pcr" } },
  { title: "NSCLC · EGFR", params: { cancer: "nsclc", subtype: "egfr-sensitizing" } },
  { title: "ADC · SN-38 payload", params: { payload: "sn-38" } },
];

function optionLabel(options: readonly FacetOption[] | undefined, value: string): string {
  return options?.find(o => o.value === value)?.label ?? label(value);
}

function FacetSelect({
  title,
  value,
  options,
  allLabel,
  onChange,
}: {
  title: string;
  value: string;
  options: readonly FacetOption[];
  allLabel: string;
  onChange: (next: string) => void;
}) {
  const hasCurrent = !value || options.some(o => o.value === value);
  return (
    <label className="facet-field">
      <span>{title}</span>
      <select aria-label={title} value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {!hasCurrent && <option value={value}>{label(value)}</option>}
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label} ({count(opt.count)})
          </option>
        ))}
      </select>
    </label>
  );
}

export function ClaimCard({
  row,
  facets,
  onFilter,
}: {
  row: ClaimRow;
  facets?: ClaimFacets | null;
  onFilter: (key: FilterKey, value: string) => void;
}) {
  const b = row.body;
  const visibleSettings = row.settings.filter(
    s => !(s === "adjuvant" && row.settings.some(other => other !== "adjuvant" && other.includes("adjuvant"))),
  );
  const visibleRcb = row.rcb.filter(r => r !== "rcb-any");
  return (
    <article className="panel pad evidence">
      <div className="spread">
        <div className="line">
          <Tag>{label(row.claimKind)}</Tag>
          {row.endpoint && (
            <button
              type="button"
              className="facet-badge endpoint"
              onClick={() => onFilter("endpoint", row.endpoint!)}
              title="Filter by endpoint"
            >
              {optionLabel(facets?.endpoints, row.endpoint)}
            </button>
          )}
          <a href={buildHash("slices", row.sliceId, { kind: "claim" })}>Slice · {row.sliceId} →</a>
        </div>
        <HistoryButton row={row} />
      </div>
      <h3>{row.statement}</h3>
      <div className="facet-badges" aria-label="Claim facets">
        {row.cancer && (
          <button type="button" className="facet-badge" onClick={() => onFilter("cancer", row.cancer)}>
            <strong>Cancer</strong> {optionLabel(facets?.cancers, row.cancer)}
          </button>
        )}
        {row.subtypes.map(v => (
          <button key={"st:" + v} type="button" className="facet-badge" onClick={() => onFilter("subtype", v)}>
            <strong>Subtype</strong> {optionLabel(facets?.subtypes, v)}
          </button>
        ))}
        {visibleSettings.map(v => (
          <button key={"set:" + v} type="button" className="facet-badge" onClick={() => onFilter("setting", v)}>
            <strong>Setting</strong> {optionLabel(facets?.settings, v)}
          </button>
        ))}
        {row.stages.map(v => (
          <button key={"stg:" + v} type="button" className="facet-badge" onClick={() => onFilter("stage", v)}>
            <strong>Stage</strong> {v}
          </button>
        ))}
        {visibleRcb.map(v => (
          <button key={"rcb:" + v} type="button" className="facet-badge" onClick={() => onFilter("rcb", v)}>
            <strong>RCB</strong> {optionLabel(facets?.rcb, v)}
          </button>
        ))}
        {row.drugs.slice(0, 6).map(v => (
          <button key={"drg:" + v} type="button" className="facet-badge drug" onClick={() => onFilter("drug", v)}>
            <strong>Drug</strong> {optionLabel(facets?.drugs, v)}
          </button>
        ))}
        {row.targets.slice(0, 6).map(v => (
          <button key={"tgt:" + v} type="button" className="facet-badge target" onClick={() => onFilter("target", v)}>
            <strong>Target</strong> {optionLabel(facets?.targets, v)}
          </button>
        ))}
        {row.payloads.map(v => (
          <button
            key={"pay:" + v}
            type="button"
            className="facet-badge payload"
            onClick={() => onFilter("payload", v)}
          >
            <strong>Payload</strong> {optionLabel(facets?.payloads, v)}
          </button>
        ))}
      </div>
      {b && (
        <FieldList
          fields={b}
          omit={["statement", "kind", "id", "situation", "intervention", "comparator", "outcome"]}
        />
      )}
      <div className="line foot">
        <code>{row.key}</code>
        {row.drugs[0] && (
          <a href={buildHash("entity", row.drugs[0])}>Inspect {optionLabel(facets?.drugs, row.drugs[0])} →</a>
        )}
      </div>
      {b && <Raw value={b} />}
    </article>
  );
}

export function Claims({ stats, params }: { stats: Stats; params: URLSearchParams }) {
  const facets = stats.claimFacets;
  const q = params.get("q") ?? "";
  const active: Record<FilterKey, string> = {
    cancer: params.get("cancer") ?? "",
    subtype: params.get("subtype") ?? "",
    setting: params.get("setting") ?? "",
    stage: params.get("stage") ?? "",
    rcb: params.get("rcb") ?? "",
    drug: params.get("drug") ?? "",
    target: params.get("target") ?? "",
    payload: params.get("payload") ?? "",
    endpoint: params.get("endpoint") ?? "",
    claimKind: params.get("claimKind") ?? "",
    sliceId: params.get("sliceId") ?? "",
  };

  const data = useQuery(api.searchClaims, {
    q: q.trim() || undefined,
    cancer: active.cancer || undefined,
    subtype: active.subtype || undefined,
    setting: active.setting || undefined,
    stage: active.stage || undefined,
    rcb: active.rcb || undefined,
    drug: active.drug || undefined,
    target: active.target || undefined,
    payload: active.payload || undefined,
    endpoint: active.endpoint || undefined,
    claimKind: active.claimKind || undefined,
    sliceId: active.sliceId || undefined,
    limit: 60,
  });

  const applyFilter = (key: FilterKey, value: string) => setParams({ [key]: value || undefined });
  const clearAll = () => {
    const reset: Record<string, undefined> = { q: undefined };
    for (const k of FILTER_KEYS) reset[k] = undefined;
    setParams(reset);
  };
  const applyPreset = (preset: Partial<Record<FilterKey | "q", string>>) => {
    const next: Record<string, string | undefined> = { q: undefined };
    for (const k of FILTER_KEYS) next[k] = undefined;
    for (const [k, v] of Object.entries(preset)) next[k] = v;
    setParams(next);
  };

  const activeEntries = FILTER_KEYS.filter(k => Boolean(active[k])).map(k => {
    const val = active[k];
    const map: Record<FilterKey, [string, readonly FacetOption[] | undefined]> = {
      cancer: ["Cancer", facets?.cancers],
      subtype: ["Subtype", facets?.subtypes],
      setting: ["Setting", facets?.settings],
      stage: ["Stage", facets?.stages],
      rcb: ["RCB / pCR", facets?.rcb],
      drug: ["Drug", facets?.drugs],
      target: ["Target", facets?.targets],
      payload: ["Payload", facets?.payloads],
      endpoint: ["Endpoint", facets?.endpoints],
      claimKind: ["Kind", facets?.claimKinds],
      sliceId: ["Slice", undefined],
    };
    const [dimLabel, opts] = map[k];
    return { key: k, dimLabel, text: optionLabel(opts, val) };
  });

  const hasAnyFilter = Boolean(q.trim()) || activeEntries.length > 0;

  return (
    <>
      <Heading aside={count(stats.totalClaims) + " structured claims"}>Claims viewer</Heading>
      <div className="panel pad filters claims-filters">
        <div className="line">
          <SearchBox
            placeholder="Search claims, trials, drugs, targets, payloads or biomarkers"
            value={q}
            onChange={next => setParams({ q: next })}
          />
          {hasAnyFilter && (
            <button type="button" className="subtle" onClick={clearAll}>
              <X size={14} /> Clear all
            </button>
          )}
        </div>

        <div className="pills presets" aria-label="Quick clinical filters">
          {PRESETS.map(p => {
            const isPressed = Object.entries(p.params).every(([k, v]) => params.get(k) === v);
            return (
              <button
                key={p.title}
                type="button"
                aria-pressed={isPressed}
                onClick={() => applyPreset(p.params)}
              >
                {p.title}
              </button>
            );
          })}
        </div>

        <div className="facet-grid">
          <FacetSelect
            title="Cancer"
            value={active.cancer}
            options={facets?.cancers ?? []}
            allLabel="All cancers"
            onChange={v => applyFilter("cancer", v)}
          />
          <FacetSelect
            title="Subtype / biomarker"
            value={active.subtype}
            options={facets?.subtypes ?? []}
            allLabel="All subtypes"
            onChange={v => applyFilter("subtype", v)}
          />
          <FacetSelect
            title="Setting / line"
            value={active.setting}
            options={facets?.settings ?? []}
            allLabel="All settings"
            onChange={v => applyFilter("setting", v)}
          />
          <FacetSelect
            title="Stage"
            value={active.stage}
            options={facets?.stages ?? []}
            allLabel="All stages"
            onChange={v => applyFilter("stage", v)}
          />
          <FacetSelect
            title="RCB / pCR"
            value={active.rcb}
            options={facets?.rcb ?? []}
            allLabel="All responses"
            onChange={v => applyFilter("rcb", v)}
          />
          <FacetSelect
            title="Drug"
            value={active.drug}
            options={facets?.drugs ?? []}
            allLabel="All drugs"
            onChange={v => applyFilter("drug", v)}
          />
          <FacetSelect
            title="Target"
            value={active.target}
            options={facets?.targets ?? []}
            allLabel="All targets"
            onChange={v => applyFilter("target", v)}
          />
          <FacetSelect
            title="ADC payload"
            value={active.payload}
            options={facets?.payloads ?? []}
            allLabel="All payloads"
            onChange={v => applyFilter("payload", v)}
          />
          <FacetSelect
            title="Endpoint"
            value={active.endpoint}
            options={facets?.endpoints ?? []}
            allLabel="All endpoints"
            onChange={v => applyFilter("endpoint", v)}
          />
          <FacetSelect
            title="Claim kind"
            value={active.claimKind}
            options={facets?.claimKinds ?? []}
            allLabel="All kinds"
            onChange={v => applyFilter("claimKind", v)}
          />
        </div>

        {activeEntries.length > 0 && (
          <div className="active-filters" aria-label="Active filters">
            {activeEntries.map(entry => (
              <button
                key={entry.key}
                type="button"
                className="active-chip"
                onClick={() => applyFilter(entry.key, "")}
                title={`Remove ${entry.dimLabel} filter`}
              >
                <span>{entry.dimLabel}:</span> {entry.text} <X size={12} />
              </button>
            ))}
          </div>
        )}
      </div>

      {!data ? (
        <Skeleton />
      ) : !data.items.length ? (
        <Empty>
          No claims match this filter combination.{" "}
          {hasAnyFilter && (
            <button type="button" className="text" onClick={clearAll}>
              Reset filters
            </button>
          )}
        </Empty>
      ) : (
        <>
          <p className="meta">
            {data.items.length} shown{data.hasMore ? " · More matches available (narrow filters to refine)" : ""}
          </p>
          {data.items.map(row => (
            <ClaimCard key={row.key} row={row} facets={facets} onFilter={applyFilter} />
          ))}
        </>
      )}
    </>
  );
}
