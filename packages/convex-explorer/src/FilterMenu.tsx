import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ClaimFacets, FacetOption } from "./api";
import { count, label } from "./format";
import {
  ChevronRightIcon,
  CloseIcon,
  FACET_ICONS,
  FiltersIcon,
  PresetCircleIcon,
  PresetGridIcon,
  QuickViewIcon,
  SearchIcon,
  TransferIcon,
} from "./icons";
import { TRANSFER_OPTIONS } from "./transfer";

export type FacetFilterKey =
  | "cancer"
  | "subtype"
  | "setting"
  | "stage"
  | "rcb"
  | "drug"
  | "target"
  | "payload"
  | "endpoint"
  | "claimKind";

export type FilterCategoryId = FacetFilterKey | "signal" | "scope" | "transfer" | "preset";

/** A saved combination of URL params, offered as a "quick view" in the menu. */
export type FilterPreset = { id: string; title: string; params: Record<string, string> };

export type FilterMenuEntry = {
  id: string;
  category: FilterCategoryId;
  categoryLabel: string;
  value: string;
  label: string;
  count?: number;
  active: boolean;
  /** Category-drill shortcut row when searching by category name */
  drillOnly?: boolean;
  /** For scope toggles */
  scopeKey?: "inDecision" | "conflict" | "hideZero" | "transfer";
  scopeNext?: string | undefined;
  /** For quick views */
  presetParams?: Record<string, string>;
};

export const FACET_CATEGORIES: ReadonlyArray<{
  key: FacetFilterKey;
  title: string;
  shortTitle: string;
  optionsKey: keyof ClaimFacets;
}> = [
  { key: "cancer", title: "Cancer", shortTitle: "Cancer", optionsKey: "cancers" },
  { key: "subtype", title: "Subtype / biomarker", shortTitle: "Subtype", optionsKey: "subtypes" },
  { key: "setting", title: "Setting / line", shortTitle: "Setting", optionsKey: "settings" },
  { key: "stage", title: "Stage", shortTitle: "Stage", optionsKey: "stages" },
  { key: "rcb", title: "RCB / pCR", shortTitle: "RCB / pCR", optionsKey: "rcb" },
  { key: "drug", title: "Drug", shortTitle: "Drug", optionsKey: "drugs" },
  { key: "target", title: "Target", shortTitle: "Target", optionsKey: "targets" },
  { key: "payload", title: "ADC payload", shortTitle: "Payload", optionsKey: "payloads" },
  { key: "endpoint", title: "Endpoint", shortTitle: "Endpoint", optionsKey: "endpoints" },
  { key: "claimKind", title: "Claim kind", shortTitle: "Kind", optionsKey: "claimKinds" },
];

export const SIGNAL_OPTIONS: ReadonlyArray<readonly [string, string, string]> = [
  ["clinical", "Clinical (hide conduct)", "Clinical"],
  ["efficacy", "Efficacy & synthesis", "Efficacy"],
  ["safety", "Safety", "Safety"],
  ["conduct", "Trial conduct", "Trial conduct"],
];

export type ActiveFilterSnapshot = {
  facets: Record<FacetFilterKey, string>;
  signal: string;
  inDecision: boolean | undefined;
  hasConflict: boolean | undefined;
  hideZero: boolean;
  /** `?transfer=` (typed | contested); absent on pages without the transferability filter. */
  transfer?: string;
};

/** Pure helper: rank a candidate label/slug against a normalized search query (lower score = better). */
export function scoreFilterMatch(query: string, ...fields: string[]): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const terms = q.split(/\s+/).filter(Boolean);
  const joined = fields.join(" ").toLowerCase();
  if (!terms.every(t => joined.includes(t))) return -1;

  const primary = (fields[0] ?? "").toLowerCase();
  const slug = (fields[1] ?? "").toLowerCase();
  if (primary === q || slug === q) return 0;
  if (primary.startsWith(q) || slug.startsWith(q)) return 1;
  const words = primary.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some(w => w.startsWith(q))) return 2;
  if (terms.every(t => words.some(w => w.startsWith(t)))) return 3;
  if (primary.includes(q) || slug.includes(q)) return 4;
  return 5;
}

/** Pure helper: build the full searchable list of all filter items across all 12 categories. */
export function buildAllFilterEntries(
  facets: ClaimFacets | null | undefined,
  active: ActiveFilterSnapshot,
  presets: readonly FilterPreset[] = [],
): FilterMenuEntry[] {
  const out: FilterMenuEntry[] = [];
  for (const p of presets)
    out.push({
      id: `preset:${p.id}`,
      category: "preset",
      categoryLabel: "View",
      value: p.id,
      label: p.title,
      active: false,
      presetParams: p.params,
    });
  for (const cat of FACET_CATEGORIES) {
    const opts: readonly FacetOption[] = facets?.[cat.optionsKey] ?? [];
    const current = active.facets[cat.key];
    const seen = new Set<string>();
    if (current && !opts.some(o => o.value === current)) {
      seen.add(current);
      out.push({
        id: `${cat.key}:${current}`,
        category: cat.key,
        categoryLabel: cat.shortTitle,
        value: current,
        label: label(current),
        active: true,
      });
    }
    for (const opt of opts) {
      if (seen.has(opt.value)) continue;
      seen.add(opt.value);
      out.push({
        id: `${cat.key}:${opt.value}`,
        category: cat.key,
        categoryLabel: cat.shortTitle,
        value: opt.value,
        label: opt.label,
        count: opt.count,
        active: current === opt.value,
      });
    }
  }
  for (const opt of TRANSFER_OPTIONS) {
    const on = active.transfer === opt.value;
    out.push({
      id: `transfer:${opt.value}`,
      category: "transfer",
      categoryLabel: "Transfer",
      value: opt.value,
      label: opt.label,
      active: on,
      scopeKey: "transfer",
      scopeNext: on ? undefined : opt.value,
    });
  }
  for (const [val, longLabel] of SIGNAL_OPTIONS) {
    out.push({
      id: `signal:${val}`,
      category: "signal",
      categoryLabel: "Signal",
      value: val,
      label: longLabel,
      active: active.signal === val,
    });
  }
  out.push(
    {
      id: "scope:inDecision:1",
      category: "scope",
      categoryLabel: "Scope",
      value: "in-decision-only",
      label: "In decision models only",
      active: active.inDecision === true,
      scopeKey: "inDecision",
      scopeNext: active.inDecision === true ? undefined : "1",
    },
    {
      id: "scope:inDecision:0",
      category: "scope",
      categoryLabel: "Scope",
      value: "exclude-decision",
      label: "Exclude decision-model claims",
      active: active.inDecision === false,
      scopeKey: "inDecision",
      scopeNext: active.inDecision === false ? undefined : "0",
    },
    {
      id: "scope:conflict:1",
      category: "scope",
      categoryLabel: "Scope",
      value: "source-conflicts-only",
      label: "Source conflicts only",
      active: active.hasConflict === true,
      scopeKey: "conflict",
      scopeNext: active.hasConflict === true ? undefined : "1",
    },
    {
      id: "scope:conflict:0",
      category: "scope",
      categoryLabel: "Scope",
      value: "exclude-conflicts",
      label: "Exclude source conflicts",
      active: active.hasConflict === false,
      scopeKey: "conflict",
      scopeNext: active.hasConflict === false ? undefined : "0",
    },
    {
      id: "scope:hideZero:1",
      category: "scope",
      categoryLabel: "Scope",
      value: "hide-zero-events",
      label: "Hide 0-event rows",
      active: active.hideZero,
      scopeKey: "hideZero",
      scopeNext: active.hideZero ? undefined : "1",
    },
  );
  return out;
}

/** Pure helper: search across all filter categories (or within one category) with Linear-style ranking. */
export function searchFilterEntries(
  allEntries: readonly FilterMenuEntry[],
  query: string,
  category: FilterCategoryId | null,
  limit = 45,
): FilterMenuEntry[] {
  const q = query.trim();
  if (category) {
    const inCat = allEntries.filter(e => e.category === category);
    if (!q) return inCat;
    const scored: Array<{ entry: FilterMenuEntry; rank: number }> = [];
    for (const entry of inCat) {
      const rank = scoreFilterMatch(q, entry.label, entry.value);
      if (rank >= 0) scored.push({ entry, rank });
    }
    scored.sort((a, b) => a.rank - b.rank || (b.entry.count ?? 0) - (a.entry.count ?? 0) || a.entry.label.localeCompare(b.entry.label));
    return scored.slice(0, limit).map(s => s.entry);
  }

  if (!q) return [];
  const scored: Array<{ entry: FilterMenuEntry; rank: number }> = [];

  // Also include category-drill shortcuts if query matches a category name (e.g. "drug", "endpoint", "payload")
  const allCats: Array<{ id: FilterCategoryId; title: string; short: string }> = [
    ...FACET_CATEGORIES.map(c => ({ id: c.key as FilterCategoryId, title: c.title, short: c.shortTitle })),
    { id: "signal", title: "Clinical signal", short: "Signal" },
    { id: "scope", title: "Scope (decision / conflicts / 0-event)", short: "Scope" },
    { id: "transfer", title: "Transferability (typed / contested assumptions)", short: "Transfer" },
    { id: "preset", title: "Quick views", short: "Views" },
  ];
  for (const c of allCats) {
    const catRank = scoreFilterMatch(q, c.title, c.id);
    if (catRank >= 0 && catRank <= 2) {
      scored.push({
        entry: {
          id: `drill:${c.id}`,
          category: c.id,
          categoryLabel: "Category",
          value: c.id,
          label: `Browse all ${c.title}`,
          active: false,
          drillOnly: true,
        },
        rank: catRank + 0.5,
      });
    }
  }

  for (const entry of allEntries) {
    const rank = scoreFilterMatch(q, entry.label, entry.value, entry.categoryLabel, entry.category);
    // A quick view replaces every filter, so a filter of the same name is offered first: Enter then adds to the set.
    if (rank >= 0) scored.push({ entry, rank: entry.presetParams ? rank + 0.75 : rank });
  }

  scored.sort(
    (a, b) =>
      a.rank - b.rank ||
      (a.entry.drillOnly ? -1 : b.entry.drillOnly ? 1 : 0) ||
      (b.entry.count ?? 0) - (a.entry.count ?? 0) ||
      a.entry.label.localeCompare(b.entry.label),
  );
  return scored.slice(0, limit).map(s => s.entry);
}

function CategoryIcon({ id }: { id: FilterCategoryId }) {
  if (id === "signal") return <PresetGridIcon />;
  if (id === "scope") return <PresetCircleIcon />;
  if (id === "transfer") return <TransferIcon />;
  if (id === "preset") return <QuickViewIcon />;
  const Icon = FACET_ICONS[id];
  return Icon ? <Icon /> : <FiltersIcon />;
}

function categoryMeta(
  id: FilterCategoryId,
  facets: ClaimFacets | null | undefined,
  active: ActiveFilterSnapshot,
  presetCount = 0,
): { title: string; countLabel: string; activeText: string | null } {
  if (id === "preset") return { title: "Quick views", countLabel: String(presetCount), activeText: null };
  if (id === "transfer") {
    const found = TRANSFER_OPTIONS.find(o => o.value === active.transfer);
    return { title: "Transferability", countLabel: String(TRANSFER_OPTIONS.length), activeText: found ? found.short : null };
  }
  if (id === "signal") {
    const found = SIGNAL_OPTIONS.find(([v]) => v === active.signal);
    return { title: "Clinical signal", countLabel: String(SIGNAL_OPTIONS.length), activeText: found ? found[2] : null };
  }
  if (id === "scope") {
    const onCount =
      (active.inDecision !== undefined ? 1 : 0) +
      (active.hasConflict !== undefined ? 1 : 0) +
      (active.hideZero ? 1 : 0);
    return { title: "Scope", countLabel: "5", activeText: onCount > 0 ? `${onCount} active` : null };
  }
  const spec = FACET_CATEGORIES.find(c => c.key === id)!;
  const opts = facets?.[spec.optionsKey] ?? [];
  const val = active.facets[id];
  const activeOpt = val ? opts.find(o => o.value === val)?.label ?? label(val) : null;
  return { title: spec.title, countLabel: opts.length ? count(opts.length) : "", activeText: activeOpt };
}

export function FilterMenu({
  open,
  initialCategory,
  facets,
  active,
  onClose,
  onSelectFacet,
  onSelectSignal,
  onSelectScope,
  presets = [],
  onSelectPreset,
  trigger,
}: {
  open: boolean;
  initialCategory: FilterCategoryId | null;
  facets: ClaimFacets | null | undefined;
  active: ActiveFilterSnapshot;
  onClose: () => void;
  onSelectFacet: (key: FacetFilterKey, value: string) => void;
  onSelectSignal: (value: string) => void;
  onSelectScope: (changes: Record<string, string | undefined>) => void;
  presets?: readonly FilterPreset[];
  onSelectPreset?: (params: Record<string, string>) => void;
  trigger: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategoryId | null>(initialCategory);
  const [cursor, setCursor] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setCategory(initialCategory);
      setQuery("");
      setCursor(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialCategory]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const allEntries = useMemo(() => buildAllFilterEntries(facets, active, presets), [facets, active, presets]);
  const rootCategories: FilterCategoryId[] = useMemo(
    () => [
      ...(presets.length && onSelectPreset ? (["preset"] as const) : []),
      ...FACET_CATEGORIES.map(c => c.key),
      "transfer",
      "signal",
      "scope",
    ],
    [presets.length, onSelectPreset],
  );

  const showingRootMenu = !category && !query.trim();
  const matchedEntries = useMemo(
    () => (showingRootMenu ? [] : searchFilterEntries(allEntries, query, category, category ? 120 : 45)),
    [allEntries, query, category, showingRootMenu],
  );
  const itemCount = showingRootMenu ? rootCategories.length : matchedEntries.length;

  useEffect(() => {
    setCursor(0);
  }, [query, category]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${cursor}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
  }, [cursor]);

  const applyEntry = (entry: FilterMenuEntry, keepOpen = false) => {
    if (entry.drillOnly) {
      setCategory(entry.category);
      setQuery("");
      inputRef.current?.focus();
      return;
    }
    if (entry.presetParams) {
      onSelectPreset?.(entry.presetParams);
      onClose();
      return;
    }
    if (entry.category === "signal") {
      onSelectSignal(entry.active ? "" : entry.value);
    } else if (entry.scopeKey) {
      if (entry.scopeKey === "conflict") {
        onSelectScope({ conflict: entry.scopeNext, hasConflict: undefined, offset: undefined });
      } else {
        onSelectScope({ [entry.scopeKey]: entry.scopeNext, offset: undefined });
      }
    } else {
      onSelectFacet(entry.category as FacetFilterKey, entry.active ? "" : entry.value);
    }
    if (keepOpen) {
      setQuery("");
      setCategory(null);
      inputRef.current?.focus();
    } else {
      onClose();
    }
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (itemCount > 0) setCursor(c => (c + 1) % itemCount);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (itemCount > 0) setCursor(c => (c - 1 + itemCount) % itemCount);
    } else if (e.key === "ArrowRight" && showingRootMenu && rootCategories[cursor]) {
      e.preventDefault();
      setCategory(rootCategories[cursor]);
    } else if (e.key === "Backspace" && !query && category) {
      e.preventDefault();
      setCategory(null);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showingRootMenu) {
        const picked = rootCategories[cursor];
        if (picked) setCategory(picked);
      } else {
        const entry = matchedEntries[cursor];
        if (entry) applyEntry(entry, e.shiftKey);
      }
    }
  };

  const activeCategoryMeta = category ? categoryMeta(category, facets, active, presets.length) : null;

  return (
    <div className="filter-menu-anchor" ref={rootRef}>
      {trigger}
      {open && (
        <div className="filter-popover" role="dialog" aria-label="Filter claims">
          <div className="filter-popover-head">
            {category && activeCategoryMeta ? (
              <button
                type="button"
                className="filter-back-btn"
                onClick={() => {
                  setCategory(null);
                  setQuery("");
                  inputRef.current?.focus();
                }}
                title="Back to all categories (Backspace)"
              >
                ← {activeCategoryMeta.title}
              </button>
            ) : (
              <SearchIcon />
            )}
            <input
              ref={inputRef}
              type="text"
              className="filter-popover-input"
              aria-label={
                activeCategoryMeta
                  ? `Filter ${activeCategoryMeta.title}`
                  : "Filter by cancer, drug, target, subtype, setting, endpoint"
              }
              placeholder={
                activeCategoryMeta
                  ? `Search ${activeCategoryMeta.title.toLowerCase()}…`
                  : "Filter by cancer, drug, subtype, setting, transfer…"
              }
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={onInputKeyDown}
            />
            {query && (
              <button
                type="button"
                className="filter-clear-q"
                aria-label="Clear filter search"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
              >
                <CloseIcon small />
              </button>
            )}
          </div>

          <div className="filter-popover-list" role="listbox" ref={listRef}>
            {showingRootMenu ? (
              rootCategories.map((catId, idx) => {
                const meta = categoryMeta(catId, facets, active, presets.length);
                return (
                  <button
                    key={catId}
                    type="button"
                    role="option"
                    data-idx={idx}
                    aria-selected={cursor === idx}
                    className={"filter-option" + (cursor === idx ? " is-highlighted" : "")}
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => setCategory(catId)}
                  >
                    <span className="filter-option-left">
                      <CategoryIcon id={catId} />
                      <span className="filter-option-label">{meta.title}</span>
                    </span>
                    <span className="filter-option-right">
                      {meta.activeText && <span className="filter-option-active">{meta.activeText}</span>}
                      {meta.countLabel && <span className="filter-option-count">{meta.countLabel}</span>}
                      <ChevronRightIcon />
                    </span>
                  </button>
                );
              })
            ) : matchedEntries.length === 0 ? (
              <div className="filter-popover-empty">No matching filters for “{query}”.</div>
            ) : (
              matchedEntries.map((entry, idx) => (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  data-idx={idx}
                  aria-selected={cursor === idx}
                  className={
                    "filter-option" +
                    (cursor === idx ? " is-highlighted" : "") +
                    (entry.active ? " is-checked" : "")
                  }
                  onMouseEnter={() => setCursor(idx)}
                  onClick={e => applyEntry(entry, e.shiftKey)}
                >
                  <span className="filter-option-left">
                    {entry.drillOnly || entry.presetParams ? (
                      <CategoryIcon id={entry.category} />
                    ) : (
                      <span className={"filter-check" + (entry.active ? " is-on" : "")} aria-hidden="true" />
                    )}
                    {!category && !entry.drillOnly && (
                      <span className="filter-cat-tag">{entry.categoryLabel}</span>
                    )}
                    <span className="filter-option-label">{entry.label}</span>
                  </span>
                  <span className="filter-option-right">
                    {entry.count !== undefined && (
                      <span className="filter-option-count">{count(entry.count)}</span>
                    )}
                    {entry.drillOnly && <ChevronRightIcon />}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="filter-popover-foot">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> navigate · <kbd>↵</kbd> apply · <kbd>⇧↵</kbd> add multiple
            </span>
            <span>
              {category ? (
                <>
                  <kbd>⌫</kbd> categories
                </>
              ) : (
                <>
                  <kbd>esc</kbd> close
                </>
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
