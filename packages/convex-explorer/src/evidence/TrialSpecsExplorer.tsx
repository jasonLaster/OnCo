import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ChevronDown, ExternalLink, RotateCcw, Search, ShieldAlert, X } from "lucide-react";
import { api, type Json } from "../api";
import { count } from "../format";
import { AppPanes, PaneEmpty } from "./AppPanes";
import { EntityKindMobileNav, EntityKindNav, KindIcon } from "./EntitiesDirectory";
import {
  PHASE_OPTIONS,
  STATUS_OPTIONS_BY_KIND,
  parseSidebarTab,
  phaseDisplay,
  type SidebarTab,
} from "./entityModel";
import { entitiesHref, entityHref, trialsHref } from "./links";
import { formatSpecValue, specFieldLabel, TrialSpecSection } from "./V3Facets";
import { useReaderFeedback } from "./ReaderFeedback";
import { TrustLegendButton } from "./TrustLegend";
import { ClinicalTermTip, ClinicalTermsGuideButton } from "./ClinicalTerms";
import { PrintVisitFooter, PrintVisitHeader, PrintVisitSummaryButton } from "./VisitSummaryPrint";
import {
  AUTHORITY_LABELS,
  DIMENSION_LABELS,
  PASSAGE_TOPIC_LABELS,
  STATUS_LABELS,
  TRIAL_SPEC_ONLY_PARAM_KEYS,
  buildTrialSpecFeedbackDraft,
  countActiveEligibilityFilters,
  countActiveProtocolDesignFilters,
  countActiveTrialFilters,
  filterAndCountTrialSpecs,
  formatHeldPaperValue,
  formatStatedAge,
  formatStatedCns,
  formatStatedCrCl,
  formatStatedEcog,
  formatStatedLvef,
  formatStatedOperability,
  formatTrialPhase,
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

export function loadTrialSpecsIndex(): Promise<TrialSpecIndexPayload> {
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

export function useTrialSpecsIndex(enabled: boolean, initialIndex?: TrialSpecIndexPayload | null) {
  const [index, setIndex] = useState<TrialSpecIndexPayload | null>(initialIndex ?? cachedIndex);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialIndex) {
      setIndex(initialIndex);
      return;
    }
    if (!enabled || index) return;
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
  }, [enabled, initialIndex, index]);

  return { index, error };
}

export interface UnifiedTrialFiltersProps {
  specState: TrialSpecsFilterState;
  evidence?: {
    hasResults: boolean;
    fullText: boolean;
    conflicts: boolean;
  };
  index: TrialSpecIndexPayload | null;
  result: TrialSpecsFilterResult | null;
  specMode: boolean;
  activeFilterCount: number;
  onUpdateSpec: (changes: Record<string, string | undefined>) => void;
  onToggleEvidence: (key: "results" | "full" | "conflicts") => void;
  onReset: () => void;
}

const DEFAULT_CRCL_THRESHOLDS = [30, 40, 50, 60] as const;
const DEFAULT_LVEF_THRESHOLDS = [40, 45, 50] as const;

const DEFAULT_CNS_OPTIONS = [
  { value: "excluded", label: "Brain / CNS metastases excluded" },
  { value: "lepto-excluded", label: "Leptomeningeal disease excluded" },
  { value: "lepto-allowed", label: "Leptomeningeal disease allowed" },
  { value: "has-passage", label: "Has conditional CNS registry passage" },
] as const;

const DEFAULT_HEPATIC_OPTIONS = [
  { value: "A", label: "Child-Pugh A" },
  { value: "B", label: "Child-Pugh B" },
] as const;

const DEFAULT_PULMONARY_OPTIONS = [
  { value: "excluded", label: "Prior ILD / pneumonitis excluded" },
  { value: "excluded-if-active", label: "Active ILD / pneumonitis excluded" },
] as const;

const DEFAULT_OPERABILITY_OPTIONS = [
  { value: "unresectable", label: "Unresectable" },
  { value: "operable-or-unresectable", label: "Operable or unresectable" },
  { value: "has-passage", label: "Has surgery registry passage" },
] as const;

const DEFAULT_AUTHORITY_OPTIONS = [
  { value: "randomized-protocol", label: "Randomized trial" },
  { value: "single-arm-protocol", label: "Single-arm trial" },
  { value: "observational-cohort", label: "Observational study" },
] as const;

const DEFAULT_PASSAGE_OPTIONS = [
  { value: "schedule", label: "Dosing schedule" },
  { value: "cns", label: "Brain / CNS metastases" },
  { value: "surgery", label: "Surgery / operability" },
  { value: "testing", label: "Biomarker testing" },
] as const;

/** Unified Trials Filters tab: Core trial filters (Phase, Outcome/Status, Evidence, Cancer, Spec) + Eligibility limits section. */
export function UnifiedTrialFilters({
  specState,
  evidence,
  index,
  result,
  specMode,
  activeFilterCount,
  onUpdateSpec,
  onToggleEvidence,
  onReset,
}: UnifiedTrialFiltersProps) {
  const facets = result?.facets ?? null;
  const eligibilityCount = countActiveEligibilityFilters(specState);
  const designCount = countActiveProtocolDesignFilters(specState);
  const statusOptions = STATUS_OPTIONS_BY_KIND.trial ?? [];
  const statusCountMap = useMemo(
    () => new Map((facets?.statuses ?? []).map(s => [s.value, s.count])),
    [facets?.statuses],
  );
  const hasAnyEvidence = Boolean(evidence && (evidence.hasResults || evidence.fullText || evidence.conflicts));

  return (
    <div className="ts-sidebar ts-unified-sidebar" aria-label="Filter trials" role="group">
      <div className="ent-filters-head ts-unified-head">
        <h2>Trials filters</h2>
        {activeFilterCount > 0 && (
          <button type="button" className="text-action ts-reset-btn" onClick={onReset}>
            <RotateCcw size={12} aria-hidden="true" />
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      <div className="ts-filter-group">
        <div className="ent-sidebar-group-label ts-group-kicker">Phase</div>
        <div className="ts-pill-wrap" role="group" aria-label="Phase">
          <button
            type="button"
            className={"ts-pill" + (!specState.phase ? " is-active" : "")}
            aria-pressed={!specState.phase}
            onClick={() => onUpdateSpec({ phase: undefined })}
          >
            All
          </button>
          {PHASE_OPTIONS.map(opt => {
            const active = specState.phase === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={"ts-pill" + (active ? " is-active" : "")}
                aria-pressed={active}
                onClick={() => onUpdateSpec({ phase: active ? undefined : opt.value })}
              >
                {opt.shortLabel ?? opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-status">
          Outcome or status
        </label>
        <select
          id="ts-status"
          aria-label="Filter by outcome or status"
          className={"ts-select" + (specState.status ? " is-active" : "")}
          value={specState.status}
          onChange={e => onUpdateSpec({ status: e.target.value || undefined })}
        >
          <option value="">All outcomes &amp; statuses</option>
          {statusOptions.map(o => {
            const n = statusCountMap.get(o.value);
            return (
              <option key={o.value} value={o.value}>
                {o.label}
                {n != null ? ` (${count(n)})` : ""}
              </option>
            );
          })}
          {(facets?.statuses ?? [])
            .filter(s => !statusOptions.some(o => o.value === s.value))
            .map(s => (
              <option key={s.value} value={s.value}>
                {s.label} ({count(s.count)})
              </option>
            ))}
        </select>
      </div>

      <div className="ts-filter-group">
        <div className="ent-sidebar-group-label ts-group-kicker">Evidence</div>
        <div className="ts-pill-wrap" role="group" aria-label="Evidence coverage filters">
          <button
            type="button"
            className={"ts-pill" + (evidence?.hasResults ? " is-active" : "")}
            aria-pressed={Boolean(evidence?.hasResults)}
            onClick={() => onToggleEvidence("results")}
          >
            Has results
          </button>
          <button
            type="button"
            className={"ts-pill" + (evidence?.fullText ? " is-active" : "")}
            aria-pressed={Boolean(evidence?.fullText)}
            onClick={() => onToggleEvidence("full")}
          >
            Full text
          </button>
          <button
            type="button"
            className={"ts-pill" + (evidence?.conflicts ? " is-active" : "")}
            aria-pressed={Boolean(evidence?.conflicts)}
            onClick={() => onToggleEvidence("conflicts")}
          >
            Conflicts
          </button>
        </div>
        {specMode && !hasAnyEvidence && (
          <div className="ts-micro-hint">Selecting an evidence toggle clears protocol limits.</div>
        )}
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-cancer">
          Cancer
        </label>
        <select
          id="ts-cancer"
          className={"ts-select" + (specState.cancer ? " is-active" : "")}
          value={specState.cancer}
          onChange={e => onUpdateSpec({ cancer: e.target.value || undefined })}
        >
          <option value="">All cancers{result ? ` (${count(result.items.length)})` : ""}</option>
          {(facets?.cancers ?? []).map(c => (
            <option key={c.value} value={c.value}>
              {c.label} ({count(c.count)})
            </option>
          ))}
        </select>
      </div>

      <div className="ts-filter-group">
        <label className="ts-label" htmlFor="ts-spec-status">
          Protocol spec
        </label>
        <select
          id="ts-spec-status"
          className={"ts-select" + (specState.specStatus ? " is-active" : "")}
          value={specState.specStatus}
          onChange={e => onUpdateSpec({ spec: e.target.value || undefined })}
        >
          <option value="">All trials{index ? ` (${count(index.totalTrialsInCorpus)})` : ""}</option>
          <option value="audited">Audited spec{index ? ` (${count(index.releasableCount)})` : ""}</option>
          <option value="no-spec">
            No audited spec{index ? ` (${count(index.noSpecCount + index.unlandableCount)})` : ""}
          </option>
        </select>
      </div>

      <details className="ts-collapsible" open data-testid="eligibility-limits-section">
        <summary className="ts-collapsible-summary">
          <span className="ts-collapsible-title">
            <span>Eligibility limits</span>
            {eligibilityCount > 0 && (
              <span className="ent-tab-badge" aria-label={`${eligibilityCount} active`}>
                {eligibilityCount}
              </span>
            )}
          </span>
          <ChevronDown size={13} className="ts-collapsible-chev" aria-hidden="true" />
        </summary>

        <div className="ts-collapsible-body">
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
                value={specState.age ?? ""}
                onChange={e => onUpdateSpec({ age: e.target.value || undefined })}
              />
            </div>

            <div className="ts-filter-group">
              <div className="ts-label-row">
                <label className="ts-label" htmlFor="ts-ecog">
                  ECOG status
                </label>
                <ClinicalTermTip term="ecog" />
              </div>
              <select
                id="ts-ecog"
                className={"ts-select" + (specState.ecog !== undefined ? " is-active" : "")}
                value={specState.ecog ?? ""}
                onChange={e => onUpdateSpec({ ecog: e.target.value || undefined })}
              >
                <option value="">Any</option>
                {[0, 1, 2, 3, 4].map(val => {
                  const bucket = facets?.ecog.find(x => x.value === val);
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
              <div className="ts-label-row">
                <label className="ts-label" htmlFor="ts-crcl">
                  Kidney CrCl (mL/min)
                </label>
                <ClinicalTermTip term="crcl" />
              </div>
              <input
                id="ts-crcl"
                type="number"
                min={1}
                max={300}
                inputMode="numeric"
                className="ts-input"
                placeholder="e.g. 45"
                value={specState.crcl ?? ""}
                onChange={e => onUpdateSpec({ crcl: e.target.value || undefined })}
              />
              <div className="ts-preset-row">
                {(facets?.crclThresholds ?? DEFAULT_CRCL_THRESHOLDS.map(v => ({ value: v, count: undefined }))).map(
                  t => (
                    <button
                      key={t.value}
                      type="button"
                      className={"ts-preset" + (specState.crcl === t.value ? " is-active" : "")}
                      onClick={() => onUpdateSpec({ crcl: specState.crcl === t.value ? undefined : String(t.value) })}
                    >
                      {t.value}
                      {t.count !== undefined ? ` (${t.count})` : ""}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="ts-filter-group">
              <div className="ts-label-row">
                <label className="ts-label" htmlFor="ts-lvef">
                  Heart LVEF (%)
                </label>
                <ClinicalTermTip term="lvef" />
              </div>
              <input
                id="ts-lvef"
                type="number"
                min={1}
                max={100}
                inputMode="numeric"
                className="ts-input"
                placeholder="e.g. 50"
                value={specState.lvef ?? ""}
                onChange={e => onUpdateSpec({ lvef: e.target.value || undefined })}
              />
              <div className="ts-preset-row">
                {(facets?.lvefThresholds ?? DEFAULT_LVEF_THRESHOLDS.map(v => ({ value: v, count: undefined }))).map(
                  t => (
                    <button
                      key={t.value}
                      type="button"
                      className={"ts-preset" + (specState.lvef === t.value ? " is-active" : "")}
                      onClick={() => onUpdateSpec({ lvef: specState.lvef === t.value ? undefined : String(t.value) })}
                    >
                      {t.value}%{t.count !== undefined ? ` (${t.count})` : ""}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="ts-filter-group">
            <div className="ts-label-row">
              <label className="ts-label" htmlFor="ts-cns">
                Brain / CNS metastases
              </label>
              <ClinicalTermTip term="cns" />
            </div>
            <select
              id="ts-cns"
              className={"ts-select" + (specState.cns ? " is-active" : "")}
              value={specState.cns}
              onChange={e => onUpdateSpec({ cns: e.target.value || undefined })}
            >
              <option value="">Any</option>
              {(facets?.cns ?? DEFAULT_CNS_OPTIONS.map(o => ({ ...o, count: undefined }))).map(c => (
                <option key={c.value} value={c.value}>
                  {c.label}
                  {c.count !== undefined ? ` (${count(c.count)})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="ts-filter-row-2">
            <div className="ts-filter-group">
              <div className="ts-label-row">
                <label className="ts-label" htmlFor="ts-hepatic">
                  Liver (Child-Pugh)
                </label>
                <ClinicalTermTip term="child-pugh" />
              </div>
              <select
                id="ts-hepatic"
                className={"ts-select" + (specState.hepatic ? " is-active" : "")}
                value={specState.hepatic}
                onChange={e => onUpdateSpec({ hepatic: e.target.value || undefined })}
              >
                <option value="">Any</option>
                {(facets?.hepatic ?? DEFAULT_HEPATIC_OPTIONS.map(o => ({ ...o, count: undefined }))).map(h => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                    {h.count !== undefined ? ` (${count(h.count)})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="ts-filter-group">
              <div className="ts-label-row">
                <label className="ts-label" htmlFor="ts-pulmonary">
                  Lung (prior ILD)
                </label>
                <ClinicalTermTip term="ild" />
              </div>
              <select
                id="ts-pulmonary"
                className={"ts-select" + (specState.pulmonary ? " is-active" : "")}
                value={specState.pulmonary}
                onChange={e => onUpdateSpec({ pulmonary: e.target.value || undefined })}
              >
                <option value="">Any</option>
                {(facets?.pulmonary ?? DEFAULT_PULMONARY_OPTIONS.map(o => ({ ...o, count: undefined }))).map(p => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                    {p.count !== undefined ? ` (${count(p.count)})` : ""}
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
              className={"ts-select" + (specState.operability ? " is-active" : "")}
              value={specState.operability}
              onChange={e => onUpdateSpec({ operability: e.target.value || undefined })}
            >
              <option value="">Any</option>
              {(facets?.operability ?? DEFAULT_OPERABILITY_OPTIONS.map(o => ({ ...o, count: undefined }))).map(o => (
                <option key={o.value} value={o.value}>
                  {o.label}
                  {o.count !== undefined ? ` (${count(o.count)})` : ""}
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
              value={specState.biomarker}
              onChange={e => onUpdateSpec({ biomarker: e.target.value || undefined })}
            />
            <datalist id="ts-biomarker-list">
              {(facets?.biomarkers ?? []).map(b => (
                <option key={b.value} value={b.value}>
                  {b.value} ({b.count})
                </option>
              ))}
            </datalist>
          </div>

          {result?.hasNarrowingFilter && (
            <label className="ts-checkbox ts-unstated-toggle">
              <input
                type="checkbox"
                checked={specState.includeNotStated}
                onChange={e => onUpdateSpec({ unstated: e.target.checked ? "1" : undefined })}
              />
              <span>
                Also show trials where filtered limits are <strong>Not stated</strong> (
                {count(specState.includeNotStated ? result.notStatedShownCount : result.notStatedHiddenCount)})
              </span>
            </label>
          )}
        </div>
      </details>

      <details className="ts-collapsible" open={designCount > 0} data-testid="study-design-section">
        <summary className="ts-collapsible-summary">
          <span className="ts-collapsible-title">
            <span>Study design &amp; passages</span>
            {designCount > 0 && (
              <span className="ent-tab-badge" aria-label={`${designCount} active`}>
                {designCount}
              </span>
            )}
          </span>
          <ChevronDown size={13} className="ts-collapsible-chev" aria-hidden="true" />
        </summary>

        <div className="ts-collapsible-body">
          <div className="ts-filter-group">
            <label className="ts-label" htmlFor="ts-authority">
              Study design
            </label>
            <select
              id="ts-authority"
              className={"ts-select" + (specState.authority ? " is-active" : "")}
              value={specState.authority}
              onChange={e => onUpdateSpec({ authority: e.target.value || undefined })}
            >
              <option value="">All designs</option>
              {(facets?.authorities ?? DEFAULT_AUTHORITY_OPTIONS.map(o => ({ ...o, count: undefined }))).map(a => (
                <option key={a.value} value={a.value}>
                  {a.label}
                  {a.count !== undefined ? ` (${count(a.count)})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="ts-filter-group">
            <label className="ts-label" htmlFor="ts-passage">
              Registry passage topic
            </label>
            <select
              id="ts-passage"
              className={"ts-select" + (specState.passage ? " is-active" : "")}
              value={specState.passage}
              onChange={e => onUpdateSpec({ passage: e.target.value || undefined })}
            >
              <option value="">Any</option>
              {(facets?.passages ?? DEFAULT_PASSAGE_OPTIONS.map(o => ({ ...o, count: undefined }))).map(p => (
                <option key={p.value} value={p.value}>
                  {p.label}
                  {p.count !== undefined ? ` (${count(p.count)})` : ""}
                </option>
              ))}
            </select>
          </div>

          <label className="ts-checkbox">
            <input
              type="checkbox"
              checked={specState.hasGate}
              onChange={e => onUpdateSpec({ gate: e.target.checked ? "1" : undefined })}
            />
            <span>
              Has decision gate{facets ? ` (${count(facets.gateCount)})` : ""}
            </span>
          </label>
        </div>
      </details>
    </div>
  );
}

export function buildTrialSpecChips(
  specState: TrialSpecsFilterState,
  cancerLabels: Record<string, string>,
  onUpdate: (changes: Record<string, string | undefined>) => void,
): { key: string; text: string; onClear: () => void }[] {
  const chips: { key: string; text: string; onClear: () => void }[] = [];
  if (specState.cancer) {
    chips.push({
      key: "cancer",
      text: cancerLabels[specState.cancer] ?? specState.cancer,
      onClear: () => onUpdate({ cancer: undefined }),
    });
  }
  if (specState.specStatus) {
    chips.push({
      key: "spec",
      text: specState.specStatus === "audited" ? "Audited spec" : "No audited spec",
      onClear: () => onUpdate({ spec: undefined }),
    });
  }
  if (specState.age !== undefined) {
    chips.push({
      key: "age",
      text: `Age ${specState.age} yr`,
      onClear: () => onUpdate({ age: undefined }),
    });
  }
  if (specState.ecog !== undefined) {
    chips.push({
      key: "ecog",
      text: `ECOG ${specState.ecog}`,
      onClear: () => onUpdate({ ecog: undefined }),
    });
  }
  if (specState.crcl !== undefined) {
    chips.push({
      key: "crcl",
      text: `CrCl ${specState.crcl} mL/min`,
      onClear: () => onUpdate({ crcl: undefined }),
    });
  }
  if (specState.lvef !== undefined) {
    chips.push({
      key: "lvef",
      text: `LVEF ${specState.lvef}%`,
      onClear: () => onUpdate({ lvef: undefined }),
    });
  }
  if (specState.cns) {
    const labelMap: Record<string, string> = {
      excluded: "CNS excluded",
      "lepto-excluded": "Leptomeningeal excluded",
      "lepto-allowed": "Leptomeningeal allowed",
      "has-passage": "CNS passage",
    };
    chips.push({
      key: "cns",
      text: labelMap[specState.cns] ?? specState.cns,
      onClear: () => onUpdate({ cns: undefined }),
    });
  }
  if (specState.hepatic) {
    chips.push({
      key: "hepatic",
      text: `Child-Pugh ${specState.hepatic}`,
      onClear: () => onUpdate({ hepatic: undefined }),
    });
  }
  if (specState.pulmonary) {
    chips.push({
      key: "pulmonary",
      text: specState.pulmonary === "excluded" ? "Prior ILD excluded" : "Active ILD excluded",
      onClear: () => onUpdate({ pulmonary: undefined }),
    });
  }
  if (specState.operability) {
    const labelMap: Record<string, string> = {
      unresectable: "Unresectable",
      "operable-or-unresectable": "Operable or unresectable",
      "has-passage": "Surgery passage",
    };
    chips.push({
      key: "operability",
      text: labelMap[specState.operability] ?? specState.operability,
      onClear: () => onUpdate({ operability: undefined }),
    });
  }
  if (specState.biomarker.trim()) {
    chips.push({
      key: "biomarker",
      text: `Biomarker: ${specState.biomarker.trim()}`,
      onClear: () => onUpdate({ biomarker: undefined }),
    });
  }
  if (specState.authority) {
    chips.push({
      key: "authority",
      text: AUTHORITY_LABELS[specState.authority] ?? specState.authority,
      onClear: () => onUpdate({ authority: undefined }),
    });
  }
  if (specState.passage) {
    chips.push({
      key: "passage",
      text: `Passage: ${PASSAGE_TOPIC_LABELS[specState.passage]}`,
      onClear: () => onUpdate({ passage: undefined }),
    });
  }
  if (specState.hasGate) {
    chips.push({
      key: "gate",
      text: "Has decision gate",
      onClear: () => onUpdate({ gate: undefined }),
    });
  }
  if (specState.includeNotStated) {
    chips.push({
      key: "unstated",
      text: 'Including "Not stated"',
      onClear: () => onUpdate({ unstated: undefined }),
    });
  }
  return chips;
}

export function TrialSpecSafetyList({
  index,
  result,
  state,
  selectedId,
  visibleCount,
  onLoadMore,
  onUpdate,
  onReset,
  rowHref,
}: {
  index: TrialSpecIndexPayload;
  result: TrialSpecsFilterResult;
  state: TrialSpecsFilterState;
  selectedId?: string;
  visibleCount: number;
  onLoadMore: () => void;
  onUpdate: (changes: Record<string, string | undefined>) => void;
  onReset: () => void;
  rowHref: (entry: TrialSpecIndexEntry) => string;
}) {
  const visibleItems: EvaluatedTrialEntry[] = result.items.slice(0, visibleCount);
  const hasMore = visibleItems.length < result.items.length;

  return (
    <div className="ts-list-wrap">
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
            <button type="button" className="text-action" onClick={() => onUpdate({ unstated: "1" })}>
              Show them as “Not stated”
            </button>
          </div>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <div className="ts-empty-list" role="status">
          <p>
            No trials match
            {state.q.trim() ? ` “${state.q.trim()}”` : " these filters"}
            {state.q.trim() && countActiveTrialFilters(state) > 1 ? " with the current filters" : ""}.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
            {state.q.trim() && countActiveTrialFilters(state) > 1 && (
              <button type="button" className="text-action" onClick={() => onUpdate({ q: undefined })}>
                Clear search
              </button>
            )}
            {hasAnyTrialFilter(state) && (
              <button type="button" className="text-action" onClick={onReset}>
                Clear all filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="ts-list" data-testid="trial-specs-list">
          {visibleItems.map(({ entry, matchKind, withheldDims, notStatedDims }) => {
            const selected = entry.id === selectedId;
            return (
              <li key={entry.id} className="ts-row">
                <a
                  href={rowHref(entry)}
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
                      entry.phase ? formatTrialPhase(entry.phase) : null,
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
          <button type="button" className="text-action" onClick={onLoadMore}>
            Show more ({count(result.items.length - visibleItems.length)} remaining)
          </button>
        </div>
      )}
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
  const { openFeedback } = useReaderFeedback();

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
                  <button
                    type="button"
                    className="ts-feedback-link"
                    data-feedback-trigger="trial-spec-held"
                    onClick={() =>
                      openFeedback(
                        buildTrialSpecFeedbackDraft({
                          trialId: entry.id,
                          studyLabel: entry.label,
                          nctId: entry.nct,
                          path: item.path,
                          tier: "Failed audit bar (2.87% P1) — research preview",
                          value: formatted,
                          quote: item.quote,
                        }),
                      )
                    }
                  >
                    Feedback
                  </button>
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
  generatedAt,
}: {
  entry: TrialSpecIndexEntry;
  cancerLabels: Record<string, string>;
  backHref: string;
  initialHeldPaper?: HeldPaperIndexPayload | null;
  generatedAt?: string;
}) {
  const isNoSpec = Boolean(entry.ss);
  const spec = useQuery(api.getTrialSpec, isNoSpec ? "skip" : { trialId: entry.id });
  const { openFeedback } = useReaderFeedback();
  const editionLabel = generatedAt ? `Trial specs index ${generatedAt}` : undefined;

  return (
    <div className="ts-inspector" data-testid="trial-spec-inspector">
      <PrintVisitHeader surfaceLabel="Clinical trial eligibility summary" editionLabel={editionLabel} />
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
          <ClinicalTermsGuideButton category="eligibility" />
          <PrintVisitSummaryButton />
          <button
            type="button"
            className="ts-feedback-link"
            data-feedback-trigger="trial-spec-header"
            onClick={() =>
              openFeedback(
                buildTrialSpecFeedbackDraft({
                  trialId: entry.id,
                  studyLabel: entry.label,
                  nctId: entry.nct,
                  path: "spec",
                  tier: isNoSpec ? "No audited spec" : "Audited",
                }),
              )
            }
          >
            Report an issue
          </button>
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
            <button
              type="button"
              className="ts-feedback-link"
              data-feedback-trigger="trial-spec-no-spec"
              onClick={() =>
                openFeedback(
                  buildTrialSpecFeedbackDraft({
                    trialId: entry.id,
                    studyLabel: entry.label,
                    nctId: entry.nct,
                    path: "spec",
                    tier: "No audited spec",
                    value: entry.ss,
                  }),
                )
              }
            >
              Feedback
            </button>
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
              <span className="ts-cell-k">
                ECOG max <ClinicalTermTip term="ecog" />
              </span>
              <span className={"ts-cell-v" + (entry.ecog === undefined ? " is-unstated" : "")}>
                {formatStatedEcog(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">
                Kidney (CrCl) <ClinicalTermTip term="crcl" />
              </span>
              <span className={"ts-cell-v" + (entry.crcl === undefined ? " is-unstated" : "")}>
                {formatStatedCrCl(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">
                Heart (LVEF) <ClinicalTermTip term="lvef" />
              </span>
              <span className={"ts-cell-v" + (entry.lvef === undefined ? " is-unstated" : "")}>
                {formatStatedLvef(entry)}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">
                Brain / CNS <ClinicalTermTip term="cns" />
              </span>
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
              <span className="ts-cell-k">
                Liver (Child-Pugh) <ClinicalTermTip term="child-pugh" />
              </span>
              <span className={"ts-cell-v" + (!entry.cp ? " is-unstated" : "")}>
                {entry.cp ? `Child-Pugh ${entry.cp}` : "Not stated"}
              </span>
            </div>
            <div className="ts-summary-cell">
              <span className="ts-cell-k">
                Lung (prior ILD) <ClinicalTermTip term="ild" />
              </span>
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
              as verbatim registry passages below; check the registry record directly.{" "}
              <TrustLegendButton tier="withheld" />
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
                <button
                  type="button"
                  className="ts-feedback-link"
                  data-feedback-trigger="trial-spec-not-synced"
                  onClick={() =>
                    openFeedback(
                      buildTrialSpecFeedbackDraft({
                        trialId: entry.id,
                        studyLabel: entry.label,
                        nctId: entry.nct,
                        path: "spec",
                        tier: "Audited",
                      }),
                    )
                  }
                >
                  Feedback
                </button>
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
      <PrintVisitFooter pagePath={`/trials/${entry.id}`} editionLabel={editionLabel} />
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
  const { index, error } = useTrialSpecsIndex(true, initialIndex);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const state = useMemo(() => parseTrialSpecsParams(params), [params]);
  const deferredQuery = useDeferredValue(state.q);
  const filterState = useMemo(
    () => (deferredQuery === state.q ? state : { ...state, q: deferredQuery }),
    [state, deferredQuery],
  );

  const filterKey = params.toString();
  useEffect(() => {
    setVisibleCount(PAGE_STEP);
  }, [filterKey]);

  const result = useMemo<TrialSpecsFilterResult | null>(() => {
    if (!index) return null;
    return filterAndCountTrialSpecs(index.entries, filterState, index.cancerLabels);
  }, [index, filterState]);

  const selectedEntry = useMemo(() => {
    if (!trialId || !index) return undefined;
    return index.entries.find(e => e.id === trialId);
  }, [trialId, index]);

  const currentParamsObj = useMemo(() => Object.fromEntries(params.entries()), [params]);

  const updateFilters = (changes: Record<string, string | undefined>) => {
    const next = { ...currentParamsObj, ...changes };
    onNavigate(trialsHref(trialId, next), true);
  };

  const toggleEvidenceFromTrials = (key: "results" | "full" | "conflicts") => {
    const next: Record<string, string | undefined> = {
      q: state.q || undefined,
      phase: state.phase || undefined,
      status: state.status || undefined,
      sidebar: params.get("sidebar") ?? undefined,
      [key]: "1",
    };
    for (const k of TRIAL_SPEC_ONLY_PARAM_KEYS) delete next[k];
    onNavigate(entitiesHref("trial", next), false);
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

  const activeChips: { key: string; text: string; onClear: () => void }[] = [];
  if (state.phase) {
    activeChips.push({
      key: "phase",
      text: phaseDisplay(state.phase),
      onClear: () => updateFilters({ phase: undefined }),
    });
  }
  if (state.status) {
    activeChips.push({
      key: "status",
      text: `Status: ${STATUS_LABELS[state.status] ?? state.status}`,
      onClear: () => updateFilters({ status: undefined }),
    });
  }
  activeChips.push(...buildTrialSpecChips(state, index.cancerLabels, updateFilters));

  const sidebarNode = (
    <UnifiedTrialFilters
      specState={state}
      index={index}
      result={result}
      specMode={true}
      activeFilterCount={activeFilterCount}
      onUpdateSpec={updateFilters}
      onToggleEvidence={toggleEvidenceFromTrials}
      onReset={resetFilters}
    />
  );

  const mobileNavNode = (
    <EntityKindMobileNav
      stats={null}
      activeKind="trial"
      kindSubtitle={`${count(result.items.length)}`}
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
    <>
      <div className="pane-list-head" role="search" aria-label="Filter and search trials">
        <div className="pane-list-title">
          <KindIcon kind="trial" size={16} className="ent-head-icon" />
          <h1>Trials</h1>
          <span className="pane-list-count" aria-live="polite">
            {count(result.items.length)} of {count(index.totalTrialsInCorpus)}
          </span>
        </div>
        <label className="search-wrap pane-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            data-search-input="true"
            aria-label="Search trials"
            placeholder="Search trials by name, acronym, NCT ID, cancer, or biomarker…"
            value={state.q}
            onChange={e => updateFilters({ q: e.target.value || undefined })}
          />
          {state.q ? (
            <button
              type="button"
              className="icon-clear"
              aria-label="Clear search"
              onClick={() => updateFilters({ q: undefined })}
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="ent-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </label>
        {activeChips.length > 0 && (
          <div className="active-strip" aria-label="Active filters">
            {activeChips.map(chip => (
              <button key={chip.key} type="button" className="chip" onClick={chip.onClear}>
                {chip.text}
                <X size={12} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      <TrialSpecSafetyList
        index={index}
        result={result}
        state={state}
        selectedId={trialId}
        visibleCount={visibleCount}
        onLoadMore={() => setVisibleCount(n => n + PAGE_STEP)}
        onUpdate={updateFilters}
        onReset={resetFilters}
        rowHref={entry => trialsHref(entry.id, currentParamsObj)}
      />
    </>
  );

  const detailNode = selectedEntry ? (
    <TrialSpecInspector
      entry={selectedEntry}
      cancerLabels={index.cancerLabels}
      backHref={backHref}
      initialHeldPaper={initialHeldPaper}
      generatedAt={index.generatedAt}
    />
  ) : trialId ? (
    <PaneEmpty title="Trial spec not found">
      <code>{trialId}</code> does not have an audited protocol spec in this index.{" "}
      <a href={entityHref(trialId, "trial")}>Open trial dossier</a> · <a href={backHref}>All trials</a>
    </PaneEmpty>
  ) : (
    <PaneEmpty title="Select a trial">
      Open any trial to inspect its registry-stated eligibility limits, verbatim ClinicalTrials.gov quotes, withheld
      passages, and what is not recorded. Every value was checked by a second model, not by a clinician.
    </PaneEmpty>
  );

  return (
    <AppPanes
      sidebarLabel="Trial filters and entity types"
      listLabel="Trials directory"
      detailLabel="Selected trial"
      hasDetail={Boolean(trialId)}
      detailKey={trialId}
      sidebar={
        // Without stats the kind list shows no counts, which keeps this page free of Convex browse reads.
        <EntityKindNav
          stats={null}
          activeKind="trial"
          kindSubtitle={count(index.totalTrialsInCorpus)}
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
