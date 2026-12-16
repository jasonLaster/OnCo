import { useState } from "react";
import { useQuery } from "convex/react";
import { ChevronDown, ChevronRight, FileText, Layers, List, ShieldAlert, TriangleAlert, X } from "lucide-react";
import { api, type ClaimFacets, type ClaimRow, type FacetOption, type Fields, type Stats } from "./api";
import { count, formatPaperResultEstimate, label, object, text } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, Heading, HistoryButton, Raw, SearchBox, Skeleton, Tag } from "./ui";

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

const SIGNALS = [
  ["", "All claims"],
  ["clinical", "Clinical (hide conduct)"],
  ["efficacy", "Efficacy & prognosis"],
  ["safety", "Safety"],
  ["conduct", "Trial conduct"],
] as const;

const PRESETS: ReadonlyArray<{ title: string; params: Partial<Record<FilterKey | "q" | "signal", string>> }> = [
  { title: "Breast · TNBC", params: { cancer: "breast-cancer", subtype: "triple-negative" } },
  {
    title: "Breast · TNBC · Adjuvant",
    params: { cancer: "breast-cancer", subtype: "triple-negative", setting: "adjuvant" },
  },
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

function ClaimPassage({ source, title }: { source: Fields; title: string }) {
  const url = text(source.url);
  return (
    <div className="passage">
      <div className="meta">
        {[title, text(source.section), text(source.location)].filter(Boolean).join(" · ")}
        {/^https?:\/\//i.test(url) && (
          <>
            {" "}
            ·{" "}
            <a target="_blank" rel="noreferrer" href={url}>
              Source ↗
            </a>
          </>
        )}
      </div>
      <blockquote>{text(source.text) || "Quote unavailable"}</blockquote>
    </div>
  );
}

export function ClaimCard({
  row,
  facets,
  onFilter,
  compactStudy = false,
}: {
  row: ClaimRow;
  facets?: ClaimFacets | null;
  onFilter: (key: FilterKey, value: string) => void;
  compactStudy?: boolean;
}) {
  const b = row.body;
  const ev = row.evidenceBody;
  const estimate = ev ? formatPaperResultEstimate(ev) : "";
  const evSource = ev ? object(ev.source) : {};
  const evConflict = ev ? object(ev.sourceConflict) : {};
  const hasQuote = Boolean(text(evSource.text));
  const hasConflict = Boolean(row.hasConflict || text(evConflict.note) || text(evConflict.text));
  const sourceUrl = text(evSource.url);

  const visibleSettings = row.settings.filter(
    s => !(s === "adjuvant" && row.settings.some(other => other !== "adjuvant" && other.includes("adjuvant"))),
  );
  const visibleRcb = row.rcb.filter(r => r !== "rcb-any");
  const openDefs = row.defeaters.filter(d => d.status === "open");

  return (
    <article className="panel pad evidence claim-card">
      <div className="spread">
        <div className="line">
          <Tag>{label(row.claimKind)}</Tag>
          {row.signal === "conduct" && <span className="signal-pill conduct">Trial conduct</span>}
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
          {hasConflict && (
            <span className="signal-pill conflict">
              <TriangleAlert size={13} /> Source conflict
            </span>
          )}
          {openDefs.length > 0 && (
            <span className="signal-pill defeater">
              <ShieldAlert size={13} /> {openDefs.length} open {openDefs.length === 1 ? "defeater" : "defeaters"}
            </span>
          )}
          <a href={buildHash("slices", row.sliceId, { kind: "claim" })}>Slice · {row.sliceId} →</a>
        </div>
        <HistoryButton row={row} />
      </div>

      {!compactStudy && (row.paperTitle || row.pmid) && (
        <div className="claim-study">
          <FileText size={14} />
          {row.paperId ? (
            <a href={buildHash("entity", row.paperId)}>
              {row.paperTitle || `PMID ${row.pmid}`}
              {row.paperYear ? ` (${row.paperYear})` : ""}
            </a>
          ) : (
            <span>
              {row.paperTitle || `PMID ${row.pmid}`}
              {row.paperYear ? ` (${row.paperYear})` : ""}
            </span>
          )}
          {row.pmid && <span className="meta">PMID {row.pmid}</span>}
          {/^https?:\/\//i.test(sourceUrl) && (
            <a className="meta" target="_blank" rel="noreferrer" href={sourceUrl}>
              PMC / Source ↗
            </a>
          )}
        </div>
      )}

      <h3>{row.statement}</h3>

      {estimate && (
        <div className="estimate claim-estimate">
          {estimate}
          {ev && text(ev.population) && <span className="meta"> · {text(ev.population)}</span>}
        </div>
      )}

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
        {(row.strategies ?? []).map(s => (
          <span key={"str:" + s} className="facet-badge strategy">
            <strong>Strategy</strong> {s}
          </span>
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

      {hasConflict && (
        <div className="warn claim-conflict">
          <strong className="line">
            <TriangleAlert size={15} />
            Source conflict
          </strong>
          {text(evConflict.note) && <p>{text(evConflict.note)}</p>}
          {hasQuote && <ClaimPassage source={evSource} title="Kept source" />}
          {text(evConflict.text) && <ClaimPassage source={evConflict} title="Conflicting source" />}
        </div>
      )}

      {row.defeaters.length > 0 && (
        <div className="claim-defeaters">
          {row.defeaters.map(d => (
            <div key={d.id} className={"defeater-row " + d.status}>
              <span className="defeater-status">{label(d.status)} · {label(d.kind)}</span>
              <span>{d.statement}</span>
            </div>
          ))}
        </div>
      )}

      {hasQuote && !hasConflict && (
        <details className="claim-quote">
          <summary>
            Verbatim source quote {[text(evSource.section), text(evSource.location)].filter(Boolean).join(" · ")}
          </summary>
          <ClaimPassage source={evSource} title="Source" />
        </details>
      )}

      <div className="line foot">
        <code>{row.key}</code>
        {row.drugs[0] && (
          <a href={buildHash("entity", row.drugs[0])}>Inspect {optionLabel(facets?.drugs, row.drugs[0])} →</a>
        )}
        {row.evidenceKey && (
          <HistoryButton row={{ kind: "paper-result", key: row.evidenceKey }} />
        )}
      </div>
      {b && <Raw value={b} />}
    </article>
  );
}

type StudyGroup = {
  id: string;
  title: string;
  year: number | null;
  pmid: string | null;
  paperId: string | null;
  claims: ClaimRow[];
  conflicts: number;
  openDefeaters: number;
};

function StudyAccordion({
  group,
  facets,
  onFilter,
  defaultOpen,
}: {
  group: StudyGroup;
  facets?: ClaimFacets | null;
  onFilter: (key: FilterKey, value: string) => void;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const preview = group.claims.slice(0, 2);
  return (
    <section className="panel study-group">
      <div className="study-header">
        <button
          type="button"
          className="study-toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          <div className="study-meta">
            <strong>
              {group.title}
              {group.year ? ` (${group.year})` : ""}
            </strong>
            <div className="line meta">
              <span>{group.claims.length} {group.claims.length === 1 ? "claim" : "claims"}</span>
              {group.pmid && <span>· PMID {group.pmid}</span>}
              {group.conflicts > 0 && (
                <span className="amber">· {group.conflicts} source {group.conflicts === 1 ? "conflict" : "conflicts"}</span>
              )}
              {group.openDefeaters > 0 && <span>· {group.openDefeaters} with open defeaters</span>}
            </div>
          </div>
        </button>
        {group.paperId && (
          <a className="study-link" href={buildHash("entity", group.paperId)}>
            Open paper →
          </a>
        )}
      </div>
      {!open && preview.length > 0 && (
        <div className="study-preview">
          {preview.map(c => (
            <div key={c.key} className="preview-line">
              <Tag>{label(c.claimKind)}</Tag>
              <span>{c.statement}</span>
            </div>
          ))}
          {group.claims.length > preview.length && (
            <button type="button" className="text" onClick={() => setOpen(true)}>
              Show all {group.claims.length} claims from this study →
            </button>
          )}
        </div>
      )}
      {open && (
        <div className="study-body">
          {group.claims.map(row => (
            <ClaimCard key={row.key} row={row} facets={facets} onFilter={onFilter} compactStudy />
          ))}
        </div>
      )}
    </section>
  );
}

export function Claims({ stats, params }: { stats: Stats; params: URLSearchParams }) {
  const facets = stats.claimFacets;
  const q = params.get("q") ?? "";
  const signal = params.get("signal") ?? "";
  const hasConflict = params.get("conflict") === "1";
  const hideZero = params.get("hideZero") === "1";
  const groupByStudy = params.get("view") === "study";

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
    signal: signal || undefined,
    hasConflict: hasConflict || undefined,
    hideZero: hideZero || undefined,
    limit: 60,
  });

  const applyFilter = (key: FilterKey, value: string) => setParams({ [key]: value || undefined });
  const clearAll = () => {
    const reset: Record<string, undefined> = { q: undefined, signal: undefined, conflict: undefined, hideZero: undefined };
    for (const k of FILTER_KEYS) reset[k] = undefined;
    setParams(reset);
  };
  const applyPreset = (preset: Partial<Record<FilterKey | "q" | "signal", string>>) => {
    const next: Record<string, string | undefined> = { q: undefined, signal: undefined, conflict: undefined, hideZero: undefined };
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

  const hasAnyFilter = Boolean(q.trim()) || activeEntries.length > 0 || Boolean(signal) || hasConflict || hideZero;

  const items = data?.items ?? [];
  const groups: StudyGroup[] = [];
  const groupMap = new Map<string, StudyGroup>();
  for (const item of items) {
    const gid = item.pmid || item.paperId || `slice:${item.sliceId}`;
    let g = groupMap.get(gid);
    if (!g) {
      g = {
        id: gid,
        title: item.paperTitle || (item.pmid ? `PMID ${item.pmid}` : `Slice · ${item.sliceId}`),
        year: item.paperYear,
        pmid: item.pmid,
        paperId: item.paperId,
        claims: [],
        conflicts: 0,
        openDefeaters: 0,
      };
      groupMap.set(gid, g);
      groups.push(g);
    }
    g.claims.push(item);
    if (item.hasConflict) g.conflicts++;
    if (item.openDefeatersCount > 0) g.openDefeaters++;
  }
  const conflictCount = items.filter(i => i.hasConflict).length;
  const openDefeaterClaims = items.filter(i => i.openDefeatersCount > 0).length;

  return (
    <>
      <Heading aside={count(stats.totalClaims) + " structured claims"}>Claims viewer</Heading>
      <div className="panel pad filters claims-filters">
        <div className="line">
          <SearchBox
            placeholder="Search claims, trials, papers, drugs, targets, payloads or biomarkers"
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

        <div className="signal-toolbar">
          <div className="pills" aria-label="Clinical signal">
            {SIGNALS.map(([val, title]) => (
              <button
                key={val || "all"}
                type="button"
                aria-pressed={signal === val}
                onClick={() => setParams({ signal: val || undefined })}
              >
                {title}
              </button>
            ))}
          </div>
          <div className="line toggles">
            <label>
              <input
                type="checkbox"
                checked={hasConflict}
                onChange={e => setParams({ conflict: e.target.checked ? "1" : undefined })}
              />
              Source conflicts only
            </label>
            <label>
              <input
                type="checkbox"
                checked={hideZero}
                onChange={e => setParams({ hideZero: e.target.checked ? "1" : undefined })}
              />
              Hide 0-event rows
            </label>
          </div>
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
      ) : !items.length ? (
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
          <div className="spread results-bar">
            <p className="meta">
              {items.length} shown across {groups.length} {groups.length === 1 ? "study" : "studies"}
              {conflictCount > 0 && ` · ${conflictCount} source ${conflictCount === 1 ? "conflict" : "conflicts"}`}
              {openDefeaterClaims > 0 && ` · ${openDefeaterClaims} with open defeaters`}
              {data.hasMore ? " · More matches available" : ""}
            </p>
            <div className="view-switch" role="group" aria-label="Display mode">
              <button
                type="button"
                aria-pressed={!groupByStudy}
                onClick={() => setParams({ view: undefined })}
              >
                <List size={14} /> Flat list
              </button>
              <button
                type="button"
                aria-pressed={groupByStudy}
                onClick={() => setParams({ view: "study" })}
              >
                <Layers size={14} /> Group by study ({groups.length})
              </button>
            </div>
          </div>

          {groupByStudy ? (
            groups.map(g => (
              <StudyAccordion
                key={g.id}
                group={g}
                facets={facets}
                onFilter={applyFilter}
                defaultOpen={groups.length <= 2 || g.claims.length <= 3}
              />
            ))
          ) : (
            items.map(row => <ClaimCard key={row.key} row={row} facets={facets} onFilter={applyFilter} />)
          )}
        </>
      )}
    </>
  );
}
