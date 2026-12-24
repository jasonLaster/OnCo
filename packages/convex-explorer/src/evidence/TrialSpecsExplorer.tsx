import { useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ExternalLink, RotateCcw, Search, ShieldAlert, X } from "lucide-react";
import { api, type Json } from "../api";
import { count } from "../format";
import { AppPanes, PaneEmpty } from "./AppPanes";
import { EntityKindMobileNav, EntityKindNav } from "./EntitiesDirectory";
import { parseSidebarTab, type SidebarTab } from "./entityModel";
import { TrialViewSwitch } from "./TrialViewSwitch";
import { entitiesHref, entityHref, trialsHref } from "./links";
import { formatSpecValue, specFieldLabel, TrialSpecSection } from "./V3Facets";
import {
  AUTHORITY_LABELS,
  DIMENSION_LABELS,
  PASSAGE_TOPIC_LABELS,
  STATUS_LABELS,
  buildTrialSpecFeedbackUrl,
  countActiveTrialFilters,
  filterAndCountTrialSpecs,
  formatHeldPaperValue,
  formatStatedAge,
  formatStatedCns,
  formatStatedCrCl,
  formatStatedEcog,
  formatStatedLvef,
  formatStatedOperability,
  hasAnyTrialFilter,
  parseTrialSpecsParams,
  type EvaluatedTrialEntry,
  type HeldPaperIndexPayload,
  type HeldPaperSpecValue,
  type TrialSpecIndexEntry,
  type TrialSpecIndexPayload,
  type TrialSpecsFilterResult,
  type TrialSpecsFilterState,
} from "./trialSpecsModel";

const INDEX_URL = "/data/trial-specs-index.json";
const HELD_PAPER_URL = "/data/trial-specs-held-paper.json";
const PAGE_STEP = 50;

let cachedIndex: TrialSpecIndexPayload | null = null;
let inflightIndex: Promise<TrialSpecIndexPayload> | null = null;
let cachedHeldPaper: HeldPaperIndexPayload | null = null;
let inflightHeldPaper: Promise<HeldPaperIndexPayload> | null = null;

function loadHeldPaperIndex(): Promise<HeldPaperIndexPayload> {
  if (cachedHeldPaper) return Promise.resolve(cachedHeldPaper);
  if (!inflightHeldPaper) {
    inflightHeldPaper = fetch(HELD_PAPER_URL)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HeldPaperIndexPayload>;
      })
      .then(data => {
        cachedHeldPaper = data;
        return data;
      })
      .catch(err => {
        inflightHeldPaper = null;
        throw err;
      });
  }
  return inflightHeldPaper;
}

function loadTrialSpecsIndex(): Promise<TrialSpecIndexPayload> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (!inflightIndex) {
    inflightIndex = fetch(INDEX_URL)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<TrialSpecIndexPayload>;
      })
      .then(data => {
        cachedIndex = data;
        return data;
      })
      .catch(err => {
        inflightIndex = null;
        throw err;
      });
  }
  return inflightIndex;
}

function TrialFilters({
  state,
  index,
  result,
  onUpdate,
  onReset,
}: {
  state: TrialSpecsFilterState;
  index: TrialSpecIndexPayload;
  result: TrialSpecsFilterResult;
  onUpdate: (changes: Record<string, string | undefined>) => void;
  onReset: () => void;
}) {
  const anyFilter = hasAnyTrialFilter(state);
  const { facets } = result;

  return (
    <div className="ts-sidebar">
      <div className="ts-side-head">
        <h2>Filter trial specs</h2>
        {anyFilter && (
          <button type="button" className="text-action ts-reset-btn" onClick={onReset}>
            <RotateCcw size={13} aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-search">
          Search
        </label>
        <div className="ts-search-wrap">
          <Search size={14} aria-hidden="true" className="ts-search-ico" />
          <input
            id="ts-search"
            type="search"
            data-search-input="true"
            className="ts-input ts-input-search"
            placeholder="Trial, NCT ID, cancer, marker…"
            value={state.q}
            onChange={e => onUpdate({ q: e.target.value || undefined })}
          />
          {state.q && (
            <button
              type="button"
              className="ts-clear-x"
              aria-label="Clear search"
              onClick={() => onUpdate({ q: undefined })}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-cancer">
          Cancer
        </label>
        <select
          id="ts-cancer"
          className="ts-select"
          value={state.cancer}
          onChange={e => onUpdate({ cancer: e.target.value || undefined })}
        >
          <option value="">All cancers ({count(result.items.length)})</option>
          {facets.cancers.map(c => (
            <option key={c.value} value={c.value}>
              {c.label} ({count(c.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-spec-status">
          Spec availability
        </label>
        <select
          id="ts-spec-status"
          className="ts-select"
          value={state.specStatus}
          onChange={e => onUpdate({ spec: e.target.value || undefined })}
        >
          <option value="">All corpus trials ({count(index.totalTrialsInCorpus)})</option>
          <option value="audited">Audited spec ({count(index.releasableCount)})</option>
          <option value="no-spec">No audited spec ({count(index.noSpecCount + index.unlandableCount)})</option>
        </select>
      </div>

      <div className="ts-filter-section">Stated protocol limits</div>

      <div className="ts-filter-row-2">
        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-age">
            Age (years)
          </label>
          <input
            id="ts-age"
            type="number"
            min={0}
            max={120}
            inputMode="numeric"
            className="ts-input"
            placeholder="e.g. 68"
            value={state.age ?? ""}
            onChange={e => onUpdate({ age: e.target.value || undefined })}
          />
        </div>

        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-ecog">
            ECOG status
          </label>
          <select
            id="ts-ecog"
            className="ts-select"
            value={state.ecog ?? ""}
            onChange={e => onUpdate({ ecog: e.target.value || undefined })}
          >
            <option value="">Any</option>
            {[0, 1, 2, 3, 4].map(val => {
              const bucket = facets.ecog.find(x => x.value === val);
              return (
                <option key={val} value={String(val)}>
                  {val}
                  {bucket ? ` (${count(bucket.count)})` : ""}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="ts-filter-row-2">
        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-crcl">
            Kidney CrCl (mL/min)
          </label>
          <input
            id="ts-crcl"
            type="number"
            min={1}
            max={300}
            inputMode="numeric"
            className="ts-input"
            placeholder="e.g. 45"
            value={state.crcl ?? ""}
            onChange={e => onUpdate({ crcl: e.target.value || undefined })}
          />
          <div className="ts-preset-row">
            {facets.crclThresholds.map(t => (
              <button
                key={t.value}
                type="button"
                className={"ts-preset" + (state.crcl === t.value ? " is-active" : "")}
                onClick={() => onUpdate({ crcl: state.crcl === t.value ? undefined : String(t.value) })}
              >
                {t.value} ({t.count})
              </button>
            ))}
          </div>
        </div>

        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-lvef">
            Heart LVEF (%)
          </label>
          <input
            id="ts-lvef"
            type="number"
            min={1}
            max={100}
            inputMode="numeric"
            className="ts-input"
            placeholder="e.g. 50"
            value={state.lvef ?? ""}
            onChange={e => onUpdate({ lvef: e.target.value || undefined })}
          />
          <div className="ts-preset-row">
            {facets.lvefThresholds.map(t => (
              <button
                key={t.value}
                type="button"
                className={"ts-preset" + (state.lvef === t.value ? " is-active" : "")}
                onClick={() => onUpdate({ lvef: state.lvef === t.value ? undefined : String(t.value) })}
              >
                {t.value}% ({t.count})
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-cns">
          Brain / CNS metastases
        </label>
        <select
          id="ts-cns"
          className="ts-select"
          value={state.cns}
          onChange={e => onUpdate({ cns: e.target.value || undefined })}
        >
          <option value="">Any</option>
          {facets.cns.map(c => (
            <option key={c.value} value={c.value}>
              {c.label} ({count(c.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="ts-filter-row-2">
        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-hepatic">
            Liver (Child-Pugh)
          </label>
          <select
            id="ts-hepatic"
            className="ts-select"
            value={state.hepatic}
            onChange={e => onUpdate({ hepatic: e.target.value || undefined })}
          >
            <option value="">Any</option>
            {facets.hepatic.map(h => (
              <option key={h.value} value={h.value}>
                {h.label} ({count(h.count)})
              </option>
            ))}
          </select>
        </div>

        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-pulmonary">
            Lung (prior ILD)
          </label>
          <select
            id="ts-pulmonary"
            className="ts-select"
            value={state.pulmonary}
            onChange={e => onUpdate({ pulmonary: e.target.value || undefined })}
          >
            <option value="">Any</option>
            {facets.pulmonary.map(p => (
              <option key={p.value} value={p.value}>
                {p.label} ({count(p.count)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-operability">
          Operability
        </label>
        <select
          id="ts-operability"
          className="ts-select"
          value={state.operability}
          onChange={e => onUpdate({ operability: e.target.value || undefined })}
        >
          <option value="">Any</option>
          {facets.operability.map(o => (
            <option key={o.value} value={o.value}>
              {o.label} ({count(o.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-biomarker">
          Biomarker
        </label>
        <input
          id="ts-biomarker"
          type="text"
          list="ts-biomarker-list"
          className="ts-input"
          placeholder="e.g. HER2, EGFR, PD-L1"
          value={state.biomarker}
          onChange={e => onUpdate({ biomarker: e.target.value || undefined })}
        />
        <datalist id="ts-biomarker-list">
          {facets.biomarkers.map(b => (
            <option key={b.value} value={b.value}>
              {b.value} ({b.count})
            </option>
          ))}
        </datalist>
      </div>

      {result.hasNarrowingFilter && (
        <label className="ts-checkbox ts-unstated-toggle">
          <input
            type="checkbox"
            checked={state.includeNotStated}
            onChange={e => onUpdate({ unstated: e.target.checked ? "1" : undefined })}
          />
          <span>
            Also show trials where filtered limits are <strong>Not stated</strong> (
            {count(state.includeNotStated ? result.notStatedShownCount : result.notStatedHiddenCount)})
          </span>
        </label>
      )}

      <div className="ts-filter-section">Study design & passages</div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-authority">
          Study design
        </label>
        <select
          id="ts-authority"
          className="ts-select"
          value={state.authority}
          onChange={e => onUpdate({ authority: e.target.value || undefined })}
        >
          <option value="">All designs</option>
          {facets.authorities.map(a => (
            <option key={a.value} value={a.value}>
              {a.label} ({count(a.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="ts-filter-row-2">
        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-phase">
            Phase
          </label>
          <select
            id="ts-phase"
            className="ts-select"
            value={state.phase}
            onChange={e => onUpdate({ phase: e.target.value || undefined })}
          >
            <option value="">Any</option>
            {facets.phases.map(p => (
              <option key={p.value} value={p.value}>
                {p.label} ({count(p.count)})
              </option>
            ))}
          </select>
        </div>

        <div className="ts-filter-group">
          <label className="ts-label" htmlFor="ts-status">
            Status
          </label>
          <select
            id="ts-status"
            className="ts-select"
            value={state.status}
            onChange={e => onUpdate({ status: e.target.value || undefined })}
          >
            <option value="">Any</option>
            {facets.statuses.map(s => (
              <option key={s.value} value={s.value}>
                {s.label} ({count(s.count)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-passage">
          Registry passage topic
        </label>
        <select
          id="ts-passage"
          className="ts-select"
          value={state.passage}
          onChange={e => onUpdate({ passage: e.target.value || undefined })}
        >
          <option value="">Any</option>
          {facets.passages.map(p => (
            <option key={p.value} value={p.value}>
              {p.label} ({count(p.count)})
            </option>
          ))}
        </select>
      </div>

      <label className="ts-checkbox">
        <input
          type="checkbox"
          checked={state.hasGate}
          onChange={e => onUpdate({ gate: e.target.checked ? "1" : undefined })}
        />
        <span>Has decision gate ({count(facets.gateCount)})</span>
      </label>
    </div>
  );
}

function HeldPaperPreviewSection({
  entry,
  initialHeldPaper,
}: {
  entry: TrialSpecIndexEntry;
  initialHeldPaper?: HeldPaperIndexPayload | null;
}) {
  const [heldPayload, setHeldPayload] = useState<HeldPaperIndexPayload | null>(initialHeldPaper ?? cachedHeldPaper);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (initialHeldPaper) {
      setHeldPayload(initialHeldPaper);
      return;
    }
    if (!entry.hv || heldPayload) return;
    let cancelled = false;
    loadHeldPaperIndex()
      .then(data => {
        if (!cancelled) setHeldPayload(data);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [entry.hv, heldPayload, initialHeldPaper]);

  if (!entry.hv) return null;
  const items: HeldPaperSpecValue[] = heldPayload?.byTrial[entry.id] ?? [];

  return (
    <section className="section-block ts-held-section" data-testid="held-paper-preview">
      <div className="section-label">Held paper-quoted values (research preview · {entry.hv})</div>
      <div className="ts-held-disclaimer" role="note">
        <strong>Failed audit bar (2.87% P1) — research preview.</strong> Shown for reader feedback only; audit-rejected
        P1 items are excluded. These values do <strong>not</strong> drive eligibility filters or verdicts.
      </div>
      {loadFailed ? (
        <p className="u-card-meta">Could not load held paper-quoted preview values.</p>
      ) : !heldPayload ? (
        <p className="u-card-meta">Loading held paper-quoted preview…</p>
      ) : items.length === 0 ? null : (
        <ul className="ts-held-list">
          {items.map((item, idx) => {
            const formatted =
              item.value === null && item.path.startsWith("unverified.")
                ? "Limit stated in paper (see quote)"
                : (formatSpecValue(item.path, item.value as Json) ?? formatHeldPaperValue(item.value));
            return (
              <li key={`${item.path}-${idx}`} className="ts-held-item">
                <div className="ts-held-item-top">
                  <strong>{specFieldLabel(item.path)}</strong>: <span>{formatted}</span>
                  <span className="ts-badge is-preview">Failed audit bar (2.87% P1) — research preview</span>
                  <a
                    href={buildTrialSpecFeedbackUrl({
                      trialId: entry.id,
                      studyLabel: entry.label,
                      nctId: entry.nct,
                      path: item.path,
                      tier: "Failed audit bar (2.87% P1) — research preview",
                      value: formatted,
                      quote: item.quote,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="ts-feedback-link"
                  >
                    Feedback
                  </a>
                </div>
                {item.quote && (
                  <div className="v3-family">
                    “{item.quote}”{" "}
                    {item.sourceUrl ? (
                      <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="u-link">
                        {item.sourceLabel}
                      </a>
                    ) : (
                      <span>{item.sourceLabel}</span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function TrialSpecInspector({
  entry,
  cancerLabels,
  backHref,
  initialHeldPaper,
}: {
  entry: TrialSpecIndexEntry;
  cancerLabels: Record<string, string>;
  backHref: string;
  initialHeldPaper?: HeldPaperIndexPayload | null;
}) {
  const isNoSpec = Boolean(entry.ss);
  const spec = useQuery(api.getTrialSpec, isNoSpec ? "skip" : { trialId: entry.id });

  return (
    <div className="ts-inspector" data-testid="trial-spec-inspector">
      <div className="ts-inspector-nav">
        <a href={backHref} className="u-link ts-back-link">
          <ArrowLeft size={14} aria-hidden="true" />
          All trials
        </a>
        <div className="ts-inspector-links">
          <a href={entityHref(entry.id, "trial")} className="u-link">
            Open trial dossier
          </a>
          {entry.nct && (
            <a
              href={`https://clinicaltrials.gov/study/${encodeURIComponent(entry.nct)}`}
              target="_blank"
              rel="noreferrer"
              className="u-link"
            >
              {entry.nct} <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
          {entry.pmid && (
            <a
              href={`https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(entry.pmid)}/`}
              target="_blank"
              rel="noreferrer"
              className="u-link"
            >
              PMID {entry.pmid} <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <header className="ts-inspector-head">
        <div className="ts-inspector-kicker">
          {[
            entry.ak ? (AUTHORITY_LABELS[entry.ak] ?? entry.ak) : null,
            entry.phase ? `Phase ${entry.phase}` : null,
            entry.status ? (STATUS_LABELS[entry.status] ?? entry.status) : null,
          ]
            .filter((part): part is string => Boolean(part))
            .map((part, idx) => (
              <span key={part}>{idx > 0 ? `· ${part}` : part}</span>
            ))}
          {isNoSpec && <span className="ts-badge is-nospec">No audited spec</span>}
        </div>
        <h1>{entry.name}</h1>
        {entry.name !== entry.label && <div className="ts-inspector-sub">{entry.label}</div>}
        {entry.cancers.length > 0 && (
          <div className="ts-chip-row">
            {entry.cancers.map(c => (
              <span key={c} className="v3-chip is-plain">
                {cancerLabels[c] ?? c}
              </span>
            ))}
          </div>
        )}
      </header>

      {isNoSpec ? (
        <section className="u-card ts-fallback-card" data-testid="trial-spec-no-spec">
          <div className="ts-held-item-top">
            <span className="ts-badge is-nospec">No audited spec</span>
            <a
              href={buildTrialSpecFeedbackUrl({
                trialId: entry.id,
                studyLabel: entry.label,
                nctId: entry.nct,
                path: "spec",
                tier: "No audited spec",
                value: entry.ss,
              })}
              target="_blank"
              rel="noreferrer"
              className="ts-feedback-link"
            >
              Feedback
            </a>
          </div>
          <p>
            <strong>No audited spec available</strong> for this trial (
            {entry.ss === "unlandable"
              ? "no extracted values passed the audit release rules"
              : "no ClinicalTrials.gov registry record was available to copy"}
            ). This trial is excluded from stated-limit filter matches.
          </p>
          <p className="u-card-meta">
            {entry.nct && (
              <>
                <a
                  href={`https://clinicaltrials.gov/study/${encodeURIComponent(entry.nct)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="u-link"
                >
                  Check ClinicalTrials.gov ({entry.nct}) <ExternalLink size={12} aria-hidden="true" />
                </a>{" "}
              </>
            )}
            {entry.pmid && (
              <a
                href={`https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(entry.pmid)}/`}
                target="_blank"
                rel="noreferrer"
                className="u-link"
              >
                Linked paper PMID {entry.pmid} <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}
          </p>
        </section>
      ) : (
        <>
          {entry.hg === 1 && (
            <section className="ts-gate-card" data-testid="trial-spec-gate-summary">
              <div className="ts-gate-head">
                <strong>Decision gate</strong>
                <span className="ts-badge is-gate">
                  {entry.gateClaims
                    ? `Links ${entry.gateClaims} finding${entry.gateClaims === 1 ? "" : "s"}`
                    : "Key eligibility rule"}
                </span>
              </div>
              <div className="ts-gate-body">
                Pivotal entry condition{entry.gatePath ? `: ${specFieldLabel(entry.gatePath)}` : " recorded on this trial spec"}.
              </div>
            </section>
          )}

          <section className="ts-summary-grid" aria-label="Stated limits overview">
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Age</span>
              <span
                className={"ts-cell-v" + (entry.amin === undefined && entry.amax === undefined ? " is-unstated" : "")}
              >
                {formatStatedAge(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">ECOG max</span>
              <span className={"ts-cell-v" + (entry.ecog === undefined ? " is-unstated" : "")}>
                {formatStatedEcog(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Kidney (CrCl)</span>
              <span className={"ts-cell-v" + (entry.crcl === undefined ? " is-unstated" : "")}>
                {formatStatedCrCl(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Heart (LVEF)</span>
              <span className={"ts-cell-v" + (entry.lvef === undefined ? " is-unstated" : "")}>
                {formatStatedLvef(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Brain / CNS</span>
              <span
                className={"ts-cell-v" + (!entry.cns && !entry.lepto && !entry.pt?.includes("cns") ? " is-unstated" : "")}
              >
                {formatStatedCns(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Operability</span>
              <span className={"ts-cell-v" + (!entry.op && !entry.pt?.includes("surgery") ? " is-unstated" : "")}>
                {formatStatedOperability(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Liver (Child-Pugh)</span>
              <span className={"ts-cell-v" + (!entry.cp ? " is-unstated" : "")}>
                {entry.cp ? `Child-Pugh ${entry.cp}` : "Not stated"}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">Lung (prior ILD)</span>
              <span className={"ts-cell-v" + (!entry.ild ? " is-unstated" : "")}>
                {entry.ild === "excluded"
                  ? "Excluded"
                  : entry.ild === "excluded-if-active"
                    ? "Active excluded"
                    : entry.ild === "permitted"
                      ? "Permitted"
                      : "Not stated"}
              </span>
            </div>
          </section>

          {entry.wh && entry.wh.length > 0 && (
            <div className="ts-withheld-note" role="note">
              <strong>Withheld fields on this trial:</strong>{" "}
              {entry.wh.map(d => DIMENSION_LABELS[d]).join(", ")}. Some values were withheld pending audit or shown only
              as verbatim registry passages below; check the registry record directly.
            </div>
          )}

          {spec === undefined ? (
            <div className="loading" role="status">
              Loading quoted protocol spec…
            </div>
          ) : spec === null ? (
            <section className="u-card ts-fallback-card" data-testid="trial-spec-not-synced">
              <div className="ts-held-item-top">
                <span className="v3-chip is-decided">Audited</span>
                <a
                  href={buildTrialSpecFeedbackUrl({
                    trialId: entry.id,
                    studyLabel: entry.label,
                    nctId: entry.nct,
                    path: "spec",
                    tier: "Audited",
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="ts-feedback-link"
                >
                  Feedback
                </a>
              </div>
              <p>
                <strong>Full spec not yet synced</strong> to the live database for this trial. The summary above
                reflects the audited registry index ({entry.cv} copied · {entry.mv} extracted). Checked by a second
                model, not by a clinician.
              </p>
              {entry.bm && entry.bm.length > 0 && (
                <p className="u-card-meta">
                  <strong>Stated biomarkers:</strong> {entry.bm.map(([m, r]) => `${m} (${r})`).join(", ")}
                </p>
              )}
              {entry.pt && entry.pt.length > 0 && (
                <p className="u-card-meta">
                  <strong>Registry passages present:</strong> {entry.pt.map(t => PASSAGE_TOPIC_LABELS[t]).join(", ")}
                </p>
              )}
              {(entry.nct || entry.pmid) && (
                <p className="u-card-meta">
                  {entry.nct && (
                    <>
                      <a
                        href={`https://clinicaltrials.gov/study/${encodeURIComponent(entry.nct)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="u-link"
                      >
                        Read verbatim criteria on ClinicalTrials.gov ({entry.nct}){" "}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>{" "}
                    </>
                  )}
                  {entry.pmid && (
                    <a
                      href={`https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(entry.pmid)}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="u-link"
                    >
                      Linked paper PMID {entry.pmid} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                </p>
              )}
            </section>
          ) : (
            <TrialSpecSection trialSpec={spec} />
          )}
        </>
      )}

      <HeldPaperPreviewSection entry={entry} initialHeldPaper={initialHeldPaper} />
    </div>
  );
}

export function TrialSpecsExplorer({
  trialId,
  params,
  onNavigate,
  initialIndex,
  initialHeldPaper,
}: {
  trialId?: string;
  params: URLSearchParams;
  onNavigate: (dest: string, replace?: boolean) => void;
  initialIndex?: TrialSpecIndexPayload | null;
  initialHeldPaper?: HeldPaperIndexPayload | null;
}) {
  const [index, setIndex] = useState<TrialSpecIndexPayload | null>(initialIndex ?? cachedIndex);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (initialIndex) {
      setIndex(initialIndex);
      return;
    }
    if (index) return;
    let cancelled = false;
    loadTrialSpecsIndex()
      .then(data => {
        if (!cancelled) setIndex(data);
      })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load trial specs index.");
      });
    return () => {
      cancelled = true;
    };
  }, [initialIndex, index]);

  const state = useMemo(() => parseTrialSpecsParams(params), [params]);

  const filterKey = params.toString();
  useEffect(() => {
    setVisibleCount(PAGE_STEP);
  }, [filterKey]);

  const result = useMemo<TrialSpecsFilterResult | null>(() => {
    if (!index) return null;
    return filterAndCountTrialSpecs(index.entries, state, index.cancerLabels);
  }, [index, state]);

  const selectedEntry = useMemo(() => {
    if (!trialId || !index) return undefined;
    return index.entries.find(e => e.id === trialId);
  }, [trialId, index]);

  const currentParamsObj = useMemo(() => Object.fromEntries(params.entries()), [params]);

  const updateFilters = (changes: Record<string, string | undefined>) => {
    const next = { ...currentParamsObj, ...changes };
    onNavigate(trialsHref(trialId, next), true);
  };

  const resetFilters = () => {
    const sidebar = params.get("sidebar") ?? undefined;
    onNavigate(trialsHref(trialId, sidebar ? { sidebar } : {}), true);
  };

  const sidebarTab: SidebarTab = parseSidebarTab(params.get("sidebar")) ?? "filters";
  const activeFilterCount = countActiveTrialFilters(state);

  const handleSidebarTabChange = (next: SidebarTab) => {
    const nextParams = { ...currentParamsObj, sidebar: next === "filters" ? undefined : next };
    onNavigate(trialsHref(trialId, nextParams), false);
  };

  const backHref = trialsHref("", currentParamsObj);

  if (error) {
    return (
      <div className="shell empty" role="alert">
        <p>Could not load the trial specs index ({error}).</p>
      </div>
    );
  }

  if (!index || !result) {
    return (
      <div className="shell loading" role="status">
        Loading audited trial protocol specs…
      </div>
    );
  }

  const visibleItems: EvaluatedTrialEntry[] = result.items.slice(0, visibleCount);
  const hasMore = visibleItems.length < result.items.length;

  const sidebarNode = (
    <TrialFilters state={state} index={index} result={result} onUpdate={updateFilters} onReset={resetFilters} />
  );

  const mobileNavNode = (
    <EntityKindMobileNav
      stats={null}
      activeKind="trial"
      kindSubtitle={`${count(result.items.length)} specs`}
      mobileOpen={mobileFiltersOpen}
      onToggleMobile={() => setMobileFiltersOpen(v => !v)}
      onSelectKind={() => setMobileFiltersOpen(false)}
      filters={sidebarNode}
      sidebarTab={sidebarTab}
      onSidebarTabChange={handleSidebarTabChange}
      activeFilterCount={activeFilterCount}
      showQuickStrip={false}
    />
  );

  const listNode = (
    <div className="ts-list-wrap">
      <div className="trial-view-bar">
        <TrialViewSwitch view="specs" />
      </div>
      <div className="ts-advice-banner" role="note" data-testid="trial-specs-disclaimer">
        <ShieldAlert size={15} aria-hidden="true" className="ts-banner-ico" />
        <div>
          <strong>Reference filter of registry-stated protocol limits — not eligibility advice.</strong> A trial with no
          stated limit is marked “Not stated”, never shown as eligible. Narrowing filters keep trials whose value was
          withheld so they are not silently hidden. Checked by a second model, not by a clinician.
        </div>
      </div>

      <div className="ts-list-head">
        <div className="ts-list-counts" data-testid="trial-specs-counts">
          <strong>{count(result.items.length)}</strong> of {count(index.totalTrialsInCorpus)} corpus trials
          {result.hasNarrowingFilter ? (
            <span className="ts-count-breakdown">
              {" "}
              ({count(result.matchedCount)} match stated limits
              {result.withheldCount > 0 && ` · ${count(result.withheldCount)} kept — value withheld`}
              {state.includeNotStated &&
                result.notStatedShownCount > 0 &&
                ` · ${count(result.notStatedShownCount)} not stated`}
              {result.noSpecExcludedByFilterCount > 0 &&
                ` · ${count(result.noSpecExcludedByFilterCount)} no audited spec excluded`}
              )
            </span>
          ) : hasAnyTrialFilter(state) ? (
            <span className="ts-count-breakdown">
              {" "}
              ({count(result.matchedCount)} audited specs
              {result.noSpecShownCount > 0 && ` · ${count(result.noSpecShownCount)} no audited spec`})
            </span>
          ) : (
            <span className="ts-count-breakdown">
              {" "}
              ({count(index.releasableCount)} audited specs · {count(index.noSpecCount + index.unlandableCount)} no
              audited spec)
            </span>
          )}
        </div>
        {result.hasNarrowingFilter && !state.includeNotStated && result.notStatedHiddenCount > 0 && (
          <div className="ts-unstated-note">
            {count(result.notStatedHiddenCount)} trials do not state a limit for an active filter (“Not stated”).{" "}
            <button type="button" className="text-action" onClick={() => updateFilters({ unstated: "1" })}>
              Show them as “Not stated”
            </button>
          </div>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <div className="ts-empty-list" role="status">
          <p>
            No audited trial specs match
            {state.q.trim() ? ` “${state.q.trim()}”` : " these filters"}
            {state.q.trim() && countActiveTrialFilters(state) > 1 ? " with the current filters" : ""}.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
            {state.q.trim() && countActiveTrialFilters(state) > 1 && (
              <button type="button" className="text-action" onClick={() => updateFilters({ q: undefined })}>
                Clear search
              </button>
            )}
            {hasAnyTrialFilter(state) && (
              <button type="button" className="text-action" onClick={resetFilters}>
                Clear all filters
              </button>
            )}
            {state.q.trim() && (
              <a className="u-link" href={entitiesHref("trial", { q: state.q.trim() })}>
                Search all trial records
              </a>
            )}
          </div>
        </div>
      ) : (
        <ul className="ts-list" data-testid="trial-specs-list">
          {visibleItems.map(({ entry, matchKind, withheldDims, notStatedDims }) => {
            const selected = entry.id === trialId;
            return (
              <li key={entry.id} className="ts-row">
                <a
                  href={trialsHref(entry.id, currentParamsObj)}
                  className={"ts-row-link" + (selected ? " is-selected" : "")}
                  aria-current={selected ? "true" : undefined}
                >
                  <div className="ts-row-top">
                    <span className="ts-row-label">{entry.label}</span>
                    {entry.nct && <span className="ts-row-nct">{entry.nct}</span>}
                  </div>
                  {entry.name !== entry.label && <div className="ts-row-name">{entry.name}</div>}
                  <div className="ts-row-meta">
                    {[
                      entry.ak ? (AUTHORITY_LABELS[entry.ak] ?? entry.ak) : null,
                      entry.phase ? `Phase ${entry.phase}` : null,
                      entry.status ? (STATUS_LABELS[entry.status] ?? entry.status) : null,
                      ...entry.cancers.slice(0, 2).map(c => index.cancerLabels[c] ?? c),
                    ]
                      .filter((part): part is string => Boolean(part))
                      .map((part, idx) => (
                        <span key={`${part}-${idx}`}>{idx > 0 ? `· ${part}` : part}</span>
                      ))}
                  </div>
                  {entry.ss ? (
                    <div className="ts-row-limits">
                      <span>No audited spec available</span>
                    </div>
                  ) : (
                    <div className="ts-row-limits">
                      <span>Age: {formatStatedAge(entry)}</span>
                      <span>ECOG: {formatStatedEcog(entry)}</span>
                      <span>CrCl: {formatStatedCrCl(entry)}</span>
                      {entry.lvef !== undefined && <span>LVEF: {formatStatedLvef(entry)}</span>}
                    </div>
                  )}
                  {(matchKind === "withheld" ||
                    matchKind === "not-stated" ||
                    matchKind === "no-spec" ||
                    entry.hg ||
                    entry.hv) && (
                    <div className="ts-row-badges">
                      {matchKind === "no-spec" && (
                        <span className="ts-badge is-nospec" data-testid="no-spec-badge">
                          No audited spec
                        </span>
                      )}
                      {matchKind === "withheld" && (
                        <span className="ts-badge is-withheld" data-testid="withheld-badge">
                          Withheld ({withheldDims.map(d => DIMENSION_LABELS[d]).join(", ")}) — check registry
                        </span>
                      )}
                      {matchKind === "not-stated" && (
                        <span className="ts-badge is-unstated" data-testid="not-stated-badge">
                          Not stated ({notStatedDims.map(d => DIMENSION_LABELS[d]).join(", ")})
                        </span>
                      )}
                      {entry.hg && <span className="ts-badge is-gate">Decision gate</span>}
                      {entry.hv ? (
                        <span className="ts-badge is-preview">+{entry.hv} held paper preview</span>
                      ) : null}
                    </div>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && (
        <div className="ts-load-more">
          <button
            type="button"
            className="text-action"
            onClick={() => setVisibleCount(n => n + PAGE_STEP)}
          >
            Show more ({count(result.items.length - visibleItems.length)} remaining)
          </button>
        </div>
      )}
    </div>
  );

  const detailNode = selectedEntry ? (
    <TrialSpecInspector
      entry={selectedEntry}
      cancerLabels={index.cancerLabels}
      backHref={backHref}
      initialHeldPaper={initialHeldPaper}
    />
  ) : trialId ? (
    <PaneEmpty title="Trial spec not found">
      <code>{trialId}</code> does not have an audited protocol spec in this index.{" "}
      <a href={entityHref(trialId, "trial")}>Open trial dossier</a> · <a href={backHref}>All trial specs</a>
    </PaneEmpty>
  ) : (
    <PaneEmpty title="Select a trial">
      Open any trial to inspect its registry-stated eligibility limits, verbatim ClinicalTrials.gov quotes, withheld
      passages, and what is not recorded. Every value was checked by a second model, not by a clinician.
    </PaneEmpty>
  );

  return (
    <AppPanes
      sidebarLabel="Trial spec filters"
      listLabel="Audited trial specs"
      detailLabel="Selected trial spec"
      hasDetail={Boolean(trialId)}
      detailKey={trialId}
      sidebar={
        // Without stats the kind list shows no counts, which keeps this page free of Convex browse reads.
        <EntityKindNav
          stats={null}
          activeKind="trial"
          kindSubtitle="Protocol specs"
          filters={sidebarNode}
          sidebarTab={sidebarTab}
          onSidebarTabChange={handleSidebarTabChange}
          activeFilterCount={activeFilterCount}
        />
      }
      mobileNav={mobileNavNode}
      list={listNode}
      detail={detailNode}
    />
  );
}
