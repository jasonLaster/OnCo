import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  api,
  type ClaimFacets,
  type ClaimRow,
  type ClaimSort,
  type FacetOption,
  type Fields,
  type Stats,
} from "./api";
import { count, formatPaperResultEstimate, label, object, text } from "./format";
import { annotation, annotationsFor, closedReader, evidenceFor, openAnnotation, preferred, type Annotation } from "./annotations";
import { ArticlePane } from "./ArticlePane";
import { buildHash, setParams } from "./router";
import { HistoryButton, Raw, Skeleton } from "./ui";
import {
  ArticleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  FACET_ICONS,
  FiltersIcon,
  PresetCircleIcon,
  PresetCrossIcon,
  PresetGridIcon,
  PresetPairIcon,
  SearchIcon,
} from "./icons";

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
  ["", "All", "All claims"],
  ["clinical", "Clinical", "Clinical (hide conduct)"],
  ["efficacy", "Efficacy", "Efficacy & synthesis"],
  ["safety", "Safety", "Safety"],
  ["conduct", "Trial conduct", "Trial conduct"],
] as const;

const FACETS: ReadonlyArray<{ key: Exclude<FilterKey, "sliceId">; title: string; options: keyof ClaimFacets }> = [
  { key: "cancer", title: "Cancer", options: "cancers" },
  { key: "subtype", title: "Subtype / biomarker", options: "subtypes" },
  { key: "setting", title: "Setting / line", options: "settings" },
  { key: "stage", title: "Stage", options: "stages" },
  { key: "rcb", title: "RCB / pCR", options: "rcb" },
  { key: "drug", title: "Drug", options: "drugs" },
  { key: "target", title: "Target", options: "targets" },
  { key: "payload", title: "ADC payload", options: "payloads" },
  { key: "endpoint", title: "Endpoint", options: "endpoints" },
  { key: "claimKind", title: "Claim kind", options: "claimKinds" },
];

const PRESETS: ReadonlyArray<{
  title: string;
  icon: () => ReactNode;
  params: Partial<Record<FilterKey | "q" | "signal" | "inDecision", string>>;
}> = [
  { title: "Breast · TNBC", icon: PresetGridIcon, params: { cancer: "breast-cancer", subtype: "triple-negative" } },
  {
    title: "Breast · TNBC · Adjuvant",
    icon: PresetGridIcon,
    params: { cancer: "breast-cancer", subtype: "triple-negative", setting: "adjuvant" },
  },
  {
    title: "Breast · Post-neoadjuvant RCB",
    icon: PresetGridIcon,
    params: { cancer: "breast-cancer", setting: "post-neoadjuvant", rcb: "rcb-any" },
  },
  {
    title: "Breast · HER2 · DXd",
    icon: PresetCircleIcon,
    params: { cancer: "breast-cancer", target: "her2", payload: "dxd" },
  },
  { title: "Breast · Metastatic", icon: PresetCircleIcon, params: { cancer: "breast-cancer", setting: "metastatic" } },
  {
    title: "Breast · Neoadjuvant · pCR",
    icon: PresetCircleIcon,
    params: { cancer: "breast-cancer", setting: "neoadjuvant", rcb: "pcr" },
  },
  { title: "NSCLC · EGFR", icon: PresetCrossIcon, params: { cancer: "nsclc", subtype: "egfr-sensitizing" } },
  { title: "ADC · SN-38 payload", icon: PresetPairIcon, params: { payload: "sn-38" } },
];

const FACET_PREVIEW = 6;

function optionLabel(options: readonly FacetOption[] | undefined, value: string): string {
  return options?.find(o => o.value === value)?.label ?? label(value);
}

function FacetGroup({
  facet,
  value,
  options,
  defaultOpen,
  onChange,
}: {
  facet: (typeof FACETS)[number];
  value: string;
  options: readonly FacetOption[];
  defaultOpen: boolean;
  onChange: (next: string) => void;
}) {
  const [toggled, setOpen] = useState<boolean | null>(null);
  const [all, setAll] = useState(false);
  const open = toggled ?? (defaultOpen || Boolean(value));
  const rows: Array<{ value: string; label: string; count?: number }> =
    !value || options.some(o => o.value === value) ? [...options] : [{ value, label: label(value) }, ...options];
  const preview = rows.slice(0, FACET_PREVIEW);
  const current = rows.find(r => r.value === value);
  const shown = all ? rows : current && !preview.includes(current) ? [...preview, current] : preview;
  const Icon = FACET_ICONS[facet.key]!;
  return (
    <div className={"facet-group" + (open ? " is-open" : "")}>
      <button type="button" className="facet-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="facet-trigger-left">
          <Icon />
          {facet.title}
        </span>
        <ChevronDownIcon className="facet-chevron" />
      </button>
      {open && (
        <div className={"facet-body" + (all ? " is-all" : "")} role="group" aria-label={facet.title}>
          {!rows.length && <div className="facet-empty">No values</div>}
          {shown.map(opt => (
            <label key={opt.value} className="facet-row">
              <span className="facet-row-left">
                <input
                  type="checkbox"
                  className="facet-checkbox"
                  checked={value === opt.value}
                  onChange={e => onChange(e.target.checked ? opt.value : "")}
                />
                <span className="facet-label" title={opt.label}>
                  {opt.label}
                </span>
              </span>
              {opt.count !== undefined && <span className="facet-count">{count(opt.count)}</span>}
            </label>
          ))}
          {rows.length > FACET_PREVIEW && (
            <button type="button" className="facet-more" onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${count(rows.length)}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SourceLink({ url, children = "Source ↗" }: { url: string; children?: ReactNode }) {
  return /^https?:\/\//i.test(url) ? (
    <a target="_blank" rel="noreferrer" href={url}>
      {children}
    </a>
  ) : null;
}

function QuotePanel({
  source,
  kicker,
  conflict,
  action,
}: {
  source: Fields;
  kicker: string;
  conflict?: boolean;
  action?: ReactNode;
}) {
  const cite = [text(source.section) && label(text(source.section)), text(source.location)].filter(Boolean).join(" · ");
  return (
    <div className={"quote-panel " + (conflict ? "is-conflict" : "is-kept")}>
      <div>
        <div className="quote-kicker">{kicker}</div>
        <blockquote className="quote-text">{text(source.text) || "Quote unavailable"}</blockquote>
      </div>
      <div className="quote-footer">
        <span className="quote-cite">
          {cite}
          {cite && /^https?:\/\//i.test(text(source.url)) && " · "}
          <SourceLink url={text(source.url)} />
        </span>
        {action}
      </div>
    </div>
  );
}

function Jump({ target, primary }: { target: Annotation; primary?: boolean }) {
  return (
    <button
      type="button"
      className={(primary ? "btn-primary" : "btn-secondary") + " btn-sm jump-passage"}
      onClick={() => openAnnotation(target)}
    >
      Jump to passage
    </button>
  );
}

function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="disclosure-block">
      <summary className="disclosure-trigger">
        <ChevronRightIcon className="chevron" />
        {summary}
      </summary>
      <div className="disclosure-panel">{children}</div>
    </details>
  );
}

function StudyLine({
  item,
  dir,
}: {
  item: ReturnType<typeof evidenceFor>[number];
  dir?: ReactNode;
}) {
  const sourceUrl = text(object(item.body?.source).url) || item.quoteUrl || "";
  const title = item.paperTitle || (item.pmid ? `PMID ${item.pmid}` : item.resultId);
  return (
    <p className="study-line">
      {dir}
      {item.paperId ? (
        <a href={buildHash("entity", item.paperId)}>
          {title}
          {item.paperYear ? ` (${item.paperYear})` : ""}
        </a>
      ) : (
        <span>
          {title}
          {item.paperYear ? ` (${item.paperYear})` : ""}
        </span>
      )}
      {item.pmid && <span> · PMID {item.pmid}</span>}
      {item.inference && <span> · {label(item.inference)}</span>}
      {/^https?:\/\//i.test(sourceUrl) && (
        <>
          {" · "}
          <SourceLink url={sourceUrl}>PMC / Source ↗</SourceLink>
        </>
      )}
    </p>
  );
}

function EvidenceBlock({
  target,
  conflicting,
  showStudyHeader,
  showEstimate,
  seenApplicability,
}: {
  target: Annotation;
  conflicting: Annotation;
  showStudyHeader: boolean;
  showEstimate: boolean;
  seenApplicability?: Set<string>;
}) {
  const { item } = target;
  const ev = item.body;
  const estimate = ev ? formatPaperResultEstimate(ev) : "";
  const evSource = ev ? object(ev.source) : {};
  const evConflict = ev ? object(ev.sourceConflict) : {};
  const hasQuote = Boolean(text(evSource.text));
  const isQuoteOnly = !ev && Boolean(item.quoteText);
  const hasConflict = Boolean(item.hasConflict || text(evConflict.note) || text(evConflict.text));
  const sourceUrl = text(evSource.url) || item.quoteUrl || "";
  const rawAppEntries = item.applicability ? Object.entries(item.applicability) : [];
  const appEntries = seenApplicability
    ? rawAppEntries.filter(([k, v]) => {
        const sig = `${k}::${v.trim()}`;
        if (seenApplicability.has(sig)) return false;
        seenApplicability.add(sig);
        return true;
      })
    : rawAppEntries;
  const isDisputes = item.direction === "disputes";
  const isIndirect =
    !isDisputes &&
    rawAppEntries.some(([, v]) => /indirect contextual/i.test(String(v)));
  const dirLabel = isIndirect ? "Indirect evidence" : item.direction ? label(item.direction) : "";
  const dirClass = isDisputes ? "badge-conflict" : isIndirect ? "" : "badge-sage";
  const dir = dirLabel ? <span className={"badge evidence-dir " + dirClass}>{dirLabel}</span> : null;

  return (
    <div className={"evidence-item" + (isDisputes ? " is-disputes" : "")}>
      {isQuoteOnly ? (
        <p className="study-line">
          {dir}
          <span>{item.quoteLabel || "Quoted source"}</span>
          {item.inference && <span> · {label(item.inference)}</span>}
          {item.quoteCheckedOn && <span> · Checked {item.quoteCheckedOn}</span>}
          {/^https?:\/\//i.test(sourceUrl) && (
            <>
              {" · "}
              <SourceLink url={sourceUrl} />
            </>
          )}
        </p>
      ) : (
        (showStudyHeader || isDisputes) &&
        (item.paperTitle || item.pmid || isDisputes) && <StudyLine item={item} dir={dir} />
      )}

      {showEstimate && estimate && (
        <div className="estimate-callout">
          {estimate}
          {ev && text(ev.population) && <span className="estimate-population">{text(ev.population)}</span>}
        </div>
      )}

      {appEntries.map(([k, v]) => (
        <div key={k} className="note-block">
          <span className="note-label">Applicability · {label(k)}</span>
          {v}
        </div>
      ))}

      {item.overlapNote && (
        <div className="note-block">
          <span className="note-label">Overlap note</span>
          {item.overlapNote}
        </div>
      )}

      {hasConflict ? (
        <div className="claim-conflict">
          {text(evConflict.note) && (
            <div className="note-block is-conflict">
              <span className="note-label">Source conflict</span>
              {text(evConflict.note)}
            </div>
          )}
          <div className={"conflict-grid" + (text(evConflict.text) ? "" : " is-single")}>
            <QuotePanel
              source={hasQuote ? evSource : { ...evSource, text: item.quoteText ?? "" }}
              kicker={text(evConflict.text) ? "Kept source" : "Source conflict · kept source"}
              action={<Jump target={target} primary />}
            />
            {text(evConflict.text) && (
              <QuotePanel
                source={evConflict}
                kicker="Conflicting source"
                conflict
                action={<Jump target={conflicting} />}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="evidence-foot">
          {isQuoteOnly && item.quoteText ? (
            <Disclosure summary={<>Verbatim source quote · {item.quoteLabel || "Quoted passage"}</>}>
              <QuotePanel source={{ text: item.quoteText, url: sourceUrl }} kicker={item.quoteLabel || "Quoted passage"} />
            </Disclosure>
          ) : hasQuote ? (
            <Disclosure
              summary={
                <>
                  Verbatim source quote{" "}
                  {[text(evSource.section), text(evSource.location)].filter(Boolean).join(" · ")}
                </>
              }
            >
              <QuotePanel source={evSource} kicker="Source" />
            </Disclosure>
          ) : (
            <span />
          )}
          <Jump target={target} />
        </div>
      )}
    </div>
  );
}

export function ClaimCard({
  row,
  facets,
  onFilter,
  compactStudy = false,
  selected = false,
}: {
  row: ClaimRow;
  facets?: ClaimFacets | null;
  onFilter: (key: FilterKey, value: string) => void;
  compactStudy?: boolean;
  selected?: boolean;
}) {
  const b = row.body;
  const evItems = evidenceFor(row);
  const targets = evItems.map((item, i) => annotation(row, item, i));
  const primary = preferred(targets);
  const primaryItem = evItems[0];
  const hasConflict = Boolean(row.hasConflict || evItems.some(i => i.hasConflict));
  const assumption = text(b?.assumption);
  const rawSearches = Array.isArray(b?.searches) ? b.searches.map(s => object(s)) : [];
  const single = evItems.length === 1;
  const singleEstimate = single && primaryItem?.body ? formatPaperResultEstimate(primaryItem.body) : "";
  const singlePopulation = single && primaryItem?.body ? text(primaryItem.body.population) : "";

  const visibleSettings = row.settings.filter(
    s => !(s === "adjuvant" && row.settings.some(other => other !== "adjuvant" && other.includes("adjuvant"))),
  );
  const allGenericResidual =
    row.rcb.includes("rcb-i") &&
    row.rcb.includes("rcb-ii") &&
    row.rcb.includes("rcb-iii") &&
    row.rcb.includes("residual-class-not-stated");
  const visibleRcb = allGenericResidual ? ["rcb-any"] : row.rcb.filter(r => r !== "rcb-any");
  const openDefs = row.defeaters.filter(d => d.status === "open");
  const seenApplicability = new Set<string>();

  const facet = (key: FilterKey, dim: string, value: string, shown: string, visibleDim = false) => (
    <button
      key={key + ":" + value}
      type="button"
      className="facet-tag"
      onClick={() => onFilter(key, value)}
      title={`Filter by ${dim}: ${shown}`}
    >
      <strong className={visibleDim ? undefined : "sr-only"}>{dim}</strong> {shown}
    </button>
  );

  return (
    <article className={"claim-card" + (selected ? " is-selected" : "")} data-claim={row.key}>
      <div className="card-top">
        <div className="badge-row">
          <span className="badge">{label(row.claimKind)}</span>
          {row.inDecision &&
            row.decisions.map(dec => (
              <a
                key={dec.sliceId + "/" + dec.id}
                className="badge badge-sage"
                href={buildHash("slices", dec.sliceId, { kind: "decision-model", decision: dec.id })}
                title={`Used in decision model: ${dec.title}`}
              >
                Decision: {dec.title} →
              </a>
            ))}
          {row.signal === "conduct" && <span className="badge">Trial conduct</span>}
          {row.isExtrapolated && (
            <span className="badge badge-extrapolated" title={row.extrapolatedFrom || "Cross-trial or cross-cancer extrapolation"}>
              Extrapolated{row.extrapolatedFrom ? ` · ${row.extrapolatedFrom}` : ""}
            </span>
          )}
          {row.endpoint && (
            <button
              type="button"
              className="badge badge-button"
              onClick={() => onFilter("endpoint", row.endpoint!)}
              title="Filter by endpoint"
            >
              {optionLabel(facets?.endpoints, row.endpoint)}
            </button>
          )}
          {hasConflict && <span className="badge badge-conflict">Source conflict</span>}
          {!hasConflict && row.premiseHasConflict && (
            <span
              className="badge badge-conflict"
              title="One or more supporting premises cite a study with a documented source conflict"
            >
              Premise source conflict
            </span>
          )}
          {openDefs.length > 0 && (
            <span className="badge badge-conflict">
              {openDefs.length} open {openDefs.length === 1 ? "defeater" : "defeaters"}
            </span>
          )}
          <a className="badge badge-mono" href={buildHash("slices", row.sliceId, { kind: "claim" })}>
            Slice · {row.sliceId} →
          </a>
        </div>
        <span className="claim-id">{row.claimId}</span>
      </div>

      {!compactStudy && single && primaryItem && primaryItem.direction !== "disputes" && (primaryItem.paperTitle || primaryItem.pmid) && (
        <StudyLine item={primaryItem} />
      )}

      <h3 className="claim-statement">{row.statement}</h3>

      {singleEstimate && (
        <div className="estimate-callout">
          {singleEstimate}
          {singlePopulation && <span className="estimate-population">{singlePopulation}</span>}
        </div>
      )}

      <div className="card-facets" aria-label="Claim facets">
        {row.cancer && facet("cancer", "Cancer", row.cancer, optionLabel(facets?.cancers, row.cancer))}
        {row.subtypes.map(v => facet("subtype", "Subtype", v, optionLabel(facets?.subtypes, v)))}
        {visibleSettings.map(v => facet("setting", "Setting", v, optionLabel(facets?.settings, v)))}
        {row.stages.map(v => facet("stage", "Stage", v, v, true))}
        {visibleRcb.map(v => facet("rcb", "RCB", v, optionLabel(facets?.rcb, v)))}
        {row.drugs.slice(0, 6).map(v => facet("drug", "Drug", v, optionLabel(facets?.drugs, v)))}
        {(row.strategies ?? []).map(s => (
          <span key={"str:" + s} className="facet-tag is-static">
            <strong className="sr-only">Strategy</strong> {s}
          </span>
        ))}
        {row.targets.slice(0, 6).map(v => facet("target", "Target", v, optionLabel(facets?.targets, v)))}
        {row.payloads.map(v => facet("payload", "Payload", v, optionLabel(facets?.payloads, v)))}
      </div>

      {assumption && (
        <div className="note-block">
          <span className="note-label">Key assumption:</span>
          {assumption}
        </div>
      )}

      {evItems.length > 0 && (
        <div className="evidence-chain">
          {evItems.map((item, idx) => (
            <EvidenceBlock
              key={item.key || item.resultId || idx}
              target={targets[idx]!}
              conflicting={annotation(row, item, idx, true)}
              showStudyHeader={evItems.length > 1}
              showEstimate={!single}
              seenApplicability={seenApplicability}
            />
          ))}
        </div>
      )}

      {row.premises && row.premises.length > 0 && (
        <div aria-label="Supporting premises">
          <Disclosure
            summary={
              <>
                Built from {row.premises.length} {row.premises.length === 1 ? "premise" : "premises"}
              </>
            }
          >
            <ul className="premises-list">
              {row.premises.map(p => (
                <li key={p.id} className="premise-item">
                  <span className="premise-tag">[{label(p.kind).toUpperCase()}]</span>
                  <div className="premise-main">
                    <a className="premise-link" href={buildHash("claims", "", { claimId: p.id })}>
                      {p.statement}
                    </a>
                    <div className="premise-meta">
                      <code>{p.id}</code>
                      {p.sliceId !== row.sliceId && <span>cross-slice · {p.sliceId}</span>}
                      {p.evidenceCount > 0 && (
                        <span>
                          {p.evidenceCount} {p.evidenceCount === 1 ? "result" : "results"}
                        </span>
                      )}
                      {p.searchesCount > 0 && (
                        <span>
                          {p.searchesCount} {p.searchesCount === 1 ? "search" : "searches"}
                        </span>
                      )}
                      {p.openDefeatersCount > 0 && (
                        <span>
                          {p.openDefeatersCount} open {p.openDefeatersCount === 1 ? "defeater" : "defeaters"}
                        </span>
                      )}
                      {p.hasConflict && <span className="badge badge-conflict">Source conflict</span>}
                    </div>
                    {p.applicabilityNotes.map((n, i) => (
                      <div key={i} className="premise-caveat">
                        ↳ {n}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Disclosure>
        </div>
      )}

      {rawSearches.length > 0 && (
        <div aria-label="Registry searches">
          <Disclosure
            summary={
              <>
                Verified registry {rawSearches.length === 1 ? "search" : "searches"} ({rawSearches.length})
              </>
            }
          >
            <ul className="premises-list">
              {rawSearches.map((s, idx) => (
                <li key={idx} className="premise-item">
                  <span className="premise-tag">[{(text(s.registry) || "Registry").toUpperCase()}]</span>
                  <div className="premise-main">
                    <div className="premise-meta">
                      {s.on && <span>Checked {text(s.on)}</span>}
                      {s.found !== undefined && <span>{String(s.found)} hits</span>}
                      <SourceLink url={text(s.url)}>Open query ↗</SourceLink>
                    </div>
                    {text(s.reading) && <div className="premise-reading">{text(s.reading)}</div>}
                    {text(s.query) && <code className="search-query">{text(s.query)}</code>}
                  </div>
                </li>
              ))}
            </ul>
          </Disclosure>
        </div>
      )}

      {row.defeaters.length > 0 && (
        <div className="claim-defeaters">
          {row.defeaters.map(d => (
            <div key={d.id} className={"note-block defeater-row " + d.status}>
              <span className="note-label">
                {label(d.status)} · {label(d.kind)}
              </span>
              {d.statement}
            </div>
          ))}
        </div>
      )}

      <div className="card-actions">
        <div className="action-group">
          <button
            type="button"
            className="btn-primary read-article"
            disabled={!primary}
            title={primary ? primary.item.paperTitle || primary.item.quoteLabel : "No direct source for this claim"}
            onClick={() => primary && openAnnotation(primary)}
          >
            <ArticleIcon />
            Read in article
          </button>
        </div>
        <div className="action-group">
          {row.drugs[0] && (
            <a className="card-link" href={buildHash("entity", row.drugs[0])}>
              Inspect {optionLabel(facets?.drugs, row.drugs[0])} →
            </a>
          )}
          <HistoryButton row={row} className="btn-secondary btn-sm" />
          {row.evidenceKey && (
            <HistoryButton row={{ kind: "paper-result", key: row.evidenceKey }} className="btn-secondary btn-sm" />
          )}
        </div>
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
  decisionCount: number;
};

function StudyAccordion({
  group,
  facets,
  onFilter,
  defaultOpen,
  selectedKey,
}: {
  group: StudyGroup;
  facets?: ClaimFacets | null;
  onFilter: (key: FilterKey, value: string) => void;
  defaultOpen: boolean;
  selectedKey?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const preview = group.claims.slice(0, 2);
  return (
    <section className="study-group">
      <div className="study-group-header">
        <button type="button" className="study-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
          <span className="study-meta">
            <strong>
              {group.title}
              {group.year ? ` (${group.year})` : ""}
            </strong>
            <span className="study-counts">
              <span>
                {group.claims.length} {group.claims.length === 1 ? "claim" : "claims"}
              </span>
              {group.decisionCount > 0 && <span>· {group.decisionCount} in decision models</span>}
              {group.pmid && <span>· PMID {group.pmid}</span>}
              {group.conflicts > 0 && (
                <span className="is-conflict">
                  · {group.conflicts} source {group.conflicts === 1 ? "conflict" : "conflicts"}
                </span>
              )}
              {group.openDefeaters > 0 && <span>· {group.openDefeaters} with open defeaters</span>}
            </span>
          </span>
        </button>
        {group.paperId && (
          <a className="card-link" href={buildHash("entity", group.paperId)}>
            Open paper →
          </a>
        )}
      </div>
      {!open && preview.length > 0 && (
        <ul className="premises-list study-preview">
          {preview.map(c => (
            <li key={c.key} className="premise-item">
              <span className="premise-tag">[{label(c.claimKind).toUpperCase()}]</span>
              <span>{c.statement}</span>
            </li>
          ))}
          {group.claims.length > preview.length && (
            <li>
              <button type="button" className="disclosure-trigger" onClick={() => setOpen(true)}>
                Show all {group.claims.length} claims from this study →
              </button>
            </li>
          )}
        </ul>
      )}
      {open && (
        <div className="claims-list">
          {group.claims.map(row => (
            <ClaimCard
              key={row.key}
              row={row}
              facets={facets}
              onFilter={onFilter}
              compactStudy
              selected={row.key === selectedKey}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function Switch({
  label: title,
  sage,
  checked,
  onChange,
}: {
  label: string;
  sage?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-row">
      <span className={"toggle-label" + (sage ? " is-sage" : "")}>{title}</span>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span className="switch-track">
          <span className="switch-knob" />
        </span>
      </span>
    </label>
  );
}

export function Claims({ stats, params }: { stats: Stats; params: URLSearchParams }) {
  const facets = stats.claimFacets;
  const PAGE_SIZE = 60;
  const q = params.get("q") ?? "";
  const claimId = params.get("claimId") ?? "";
  const claimKey = params.get("claimKey") ?? "";
  const signal = params.get("signal") ?? "";
  const parseTriBool = (raw: string | null): boolean | undefined => {
    if (raw === "1" || raw === "true") return true;
    if (raw === "0" || raw === "false") return false;
    return undefined;
  };
  const conflictParam = params.get("conflict") ?? params.get("hasConflict");
  const hasConflictFilter = parseTriBool(conflictParam);
  const hasConflict = hasConflictFilter === true;
  const hideZero = parseTriBool(params.get("hideZero")) === true;
  const inDecisionFilter = parseTriBool(params.get("inDecision"));
  const inDecision = inDecisionFilter === true;
  const groupByStudy = params.get("view") === "study";
  const offsetRaw = Number(params.get("offset") ?? "0");
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;
  const sortParam = params.get("sort");
  const sort: ClaimSort | undefined =
    sortParam === "priority" || sortParam === "relevance" || sortParam === "newest" ? sortParam : undefined;
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
    claimId: claimId.trim() || undefined,
    claimKey: claimKey.trim() || undefined,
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
    hasConflict: hasConflictFilter,
    hideZero: hideZero || undefined,
    inDecision: inDecisionFilter,
    sort,
    offset: offset || undefined,
    limit: PAGE_SIZE,
  });

  const changeFilters = (changes: Record<string, string | undefined>) => setParams({ ...closedReader, ...changes });
  const applyFilter = (key: FilterKey, value: string) =>
    changeFilters({ [key]: value || undefined, offset: undefined, claimId: undefined, claimKey: undefined });
  const clearAll = () => {
    const reset: Record<string, undefined> = {
      q: undefined,
      claimId: undefined,
      claimKey: undefined,
      signal: undefined,
      conflict: undefined,
      hasConflict: undefined,
      hideZero: undefined,
      inDecision: undefined,
      sort: undefined,
      offset: undefined,
    };
    for (const k of FILTER_KEYS) reset[k] = undefined;
    changeFilters(reset);
  };
  const applyPreset = (preset: Partial<Record<FilterKey | "q" | "signal" | "inDecision", string>>) => {
    const next: Record<string, string | undefined> = {
      q: undefined,
      claimId: undefined,
      claimKey: undefined,
      signal: undefined,
      conflict: undefined,
      hasConflict: undefined,
      hideZero: undefined,
      inDecision: undefined,
      offset: undefined,
    };
    for (const k of FILTER_KEYS) next[k] = undefined;
    for (const [k, v] of Object.entries(preset)) next[k] = v;
    changeFilters(next);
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

  const activeFilterCount =
    activeEntries.length +
    (signal ? 1 : 0) +
    (hasConflictFilter !== undefined ? 1 : 0) +
    (hideZero ? 1 : 0) +
    (inDecisionFilter !== undefined ? 1 : 0);
  const hasAnyFilter =
    Boolean(q.trim()) || Boolean(claimId.trim()) || Boolean(claimKey.trim()) || activeFilterCount > 0;

  const items = data?.items ?? [];
  const article = params.get("article");
  const passage = params.get("passage");
  const selected = params.get("annotation");
  const annotations = useMemo(() => article ? (data?.items ?? []).flatMap(annotationsFor) : [], [data?.items, article]);
  const current = annotations.find(a => a.article === article && (!passage || a.passage === passage)
    && (!selected || a.claim.key === selected));
  const related = current && annotations.filter(a => a.claim === current.claim ||
    (a.article === current.article && a.article !== "quote") || (a.pmcid && a.pmcid === current.pmcid));
  useLayoutEffect(() => {
    if (!selected || !current || matchMedia("(max-width: 960px)").matches) return;
    const card = document.querySelector('[data-claim="' + CSS.escape(selected) + '"]');
    const box = card?.getBoundingClientRect();
    if (box && (box.top > innerHeight - 100 || box.bottom < 0)) card?.scrollIntoView({ block: "start" });
  }, [selected, current]);
  const selectedKey = current?.claim.key;
  const totalMatched = data?.totalMatched ?? items.length;
  const pageStart = items.length > 0 ? offset + 1 : 0;
  const pageEnd = offset + items.length;
  const totalPages = totalMatched > 0 ? Math.ceil(totalMatched / PAGE_SIZE) : 1;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  const groups: StudyGroup[] = [];
  const groupMap = new Map<string, StudyGroup>();
  for (const item of items) {
    const distinctPmids = new Set(item.evidenceItems.map(e => e.pmid).filter((p): p is string => Boolean(p)));
    const isMultiStudy = distinctPmids.size > 1;
    const gid = isMultiStudy
      ? `multi:${item.sliceId}`
      : item.pmid || item.paperId || `slice:${item.sliceId}:${item.claimKind}`;
    let g = groupMap.get(gid);
    if (!g) {
      g = {
        id: gid,
        title: isMultiStudy
          ? `Multi-study syntheses · ${item.sliceId}`
          : item.paperTitle ||
            (item.pmid ? `PMID ${item.pmid}` : `${label(item.claimKind)} syntheses · ${item.sliceId}`),
        year: isMultiStudy ? null : item.paperYear,
        pmid: isMultiStudy ? null : item.pmid,
        paperId: isMultiStudy ? null : item.paperId,
        claims: [],
        conflicts: 0,
        openDefeaters: 0,
        decisionCount: 0,
      };
      groupMap.set(gid, g);
      groups.push(g);
    }
    g.claims.push(item);
    if (item.hasConflict) g.conflicts++;
    if (item.openDefeatersCount > 0) g.openDefeaters++;
    if (item.inDecision) g.decisionCount++;
  }
  const conflictCount = items.filter(i => i.hasConflict).length;
  const openDefeaterClaims = items.filter(i => i.openDefeatersCount > 0).length;
  const decisionClaimCount = items.filter(i => i.inDecision).length;

  const chip = (key: string, dim: string, value: ReactNode, onRemove: () => void) => (
    <span key={key} className="filter-chip">
      <span className="chip-dim">{dim}:</span> {value}
      <button type="button" onClick={onRemove} aria-label={`Remove ${dim} filter`} title={`Remove ${dim} filter`}>
        <CloseIcon small />
      </button>
    </span>
  );

  const rail = (
    <aside
      id="claims-filter-rail"
      className={"filter-rail" + (mobileFiltersOpen ? " is-drawer-open" : "")}
      aria-label="Filters"
    >
      <div className="rail-header-mobile">
        <strong>Filters</strong>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setMobileFiltersOpen(false)}>
          Done
        </button>
      </div>

      <div className="rail-section">
        <h2 className="rail-heading">Clinical signal</h2>
        <div className="signal-pills" role="group" aria-label="Clinical signal">
          {SIGNALS.map(([val, title, long]) => (
            <button
              key={val || "all"}
              type="button"
              className={"signal-pill" + (signal === val ? " is-active" : "")}
              aria-pressed={signal === val}
              title={long}
              onClick={() => changeFilters({ signal: val || undefined, offset: undefined })}
            >
              {title}
            </button>
          ))}
        </div>
      </div>

      <div className="rail-section">
        <h2 className="rail-heading">Scope</h2>
        <div className="toggle-list">
          <Switch
            label="In decision models only"
            sage
            checked={inDecision}
            onChange={on => changeFilters({ inDecision: on ? "1" : undefined, offset: undefined })}
          />
          <Switch
            label="Source conflicts only"
            checked={hasConflict}
            onChange={on => changeFilters({ conflict: on ? "1" : undefined, hasConflict: undefined, offset: undefined })}
          />
          <Switch
            label="Hide 0-event rows"
            checked={hideZero}
            onChange={on => changeFilters({ hideZero: on ? "1" : undefined, offset: undefined })}
          />
        </div>
      </div>

      <div className="rail-section">
        <h2 className="rail-heading">Facets</h2>
        {FACETS.map(f => (
          <FacetGroup
            key={f.key}
            facet={f}
            value={active[f.key]}
            options={facets?.[f.options] ?? []}
            defaultOpen={f.key === "cancer" || f.key === "subtype"}
            onChange={v => applyFilter(f.key, v)}
          />
        ))}
      </div>
    </aside>
  );

  const resultsSummary = data && items.length > 0 && (
    <span className="results-count">
      {data.truncated && data.truncationReason === "scan" && totalMatched === offset + items.length + 1 ? (
        <>
          Showing {count(pageStart)}–{count(pageEnd)} (more available) across {groups.length}{" "}
          {groups.length === 1 ? "group" : "groups"}
        </>
      ) : (
        <>
          Showing {count(pageStart)}–{count(pageEnd)} of {count(totalMatched)}
          {data.truncated ? "+" : ""} matching {totalMatched === 1 ? "claim" : "claims"} across {groups.length}{" "}
          {groups.length === 1 ? "group" : "groups"}
        </>
      )}
      {decisionClaimCount > 0 && ` · ${decisionClaimCount} in decision models`}
      {conflictCount > 0 && ` · ${conflictCount} source ${conflictCount === 1 ? "conflict" : "conflicts"}`}
      {openDefeaterClaims > 0 && ` · ${openDefeaterClaims} with open defeaters`}
      {data.truncated && " · Some matches may be omitted — narrow filters for complete results"}
    </span>
  );

  const column = (
    <div className="claims-column">
      <div className="claims-heading">
        <h1>Claims viewer</h1>
        <span className="explorer-status">{count(stats.totalClaims)} structured claims</span>
      </div>

      {(claimId || claimKey) && (
        <div className="note-block focus-banner">
          <span>
            Focused on claim <code>{claimKey || claimId}</code>
          </span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => changeFilters({ claimId: undefined, claimKey: undefined, offset: undefined })}
          >
            <CloseIcon small /> Show all claims
          </button>
        </div>
      )}

      <section className="controls-bar" aria-label="Search and filter controls">
        <div className="search-row">
          <button
            type="button"
            className="btn-filter-toggle mobile-filter-toggle"
            aria-expanded={mobileFiltersOpen}
            aria-controls="claims-filter-rail"
            onClick={() => setMobileFiltersOpen(v => !v)}
          >
            <FiltersIcon />
            {mobileFiltersOpen ? "Hide filters" : `Filters${activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}`}
          </button>
          <label className="search-field">
            <SearchIcon />
            <input
              type="search"
              aria-label="Search claims, trials, papers, drugs, targets, payloads or biomarkers"
              placeholder="Search claims, trials, papers, drugs, targets, payloads or biomarkers"
              value={q}
              onChange={e => changeFilters({ q: e.target.value, offset: undefined, claimId: undefined, claimKey: undefined })}
            />
          </label>
          <span className="sort-wrap">
            <select
              className="sort-select"
              aria-label="Sort claims"
              value={sort ?? (q.trim() ? "relevance" : "priority")}
              onChange={e => changeFilters({ sort: e.target.value, offset: undefined })}
            >
              <option value="priority">Decision-cited first</option>
              <option value="relevance">Search relevance</option>
              <option value="newest">Newest study</option>
            </select>
            <ChevronDownIcon className="sort-chevron" />
          </span>
          {hasAnyFilter && (
            <button type="button" className="btn-clear" onClick={clearAll}>
              Clear all
            </button>
          )}
        </div>

        <div className="presets-row" role="group" aria-label="Quick clinical filters">
          {PRESETS.map(p => {
            const isPressed = Object.entries(p.params).every(([k, v]) => params.get(k) === v);
            const PresetIcon = p.icon;
            return (
              <button
                key={p.title}
                type="button"
                className={"preset-pill" + (isPressed ? " is-active" : "")}
                aria-pressed={isPressed}
                onClick={() => applyPreset(p.params)}
              >
                <PresetIcon />
                {p.title}
              </button>
            );
          })}
        </div>

        <div className="meta-bar">
          <div className="active-chips" aria-label="Active filters">
            {resultsSummary}
            {activeEntries.map(entry => chip(entry.key, entry.dimLabel, entry.text, () => applyFilter(entry.key, "")))}
            {signal &&
              chip("signal", "Signal", SIGNALS.find(([v]) => v === signal)?.[2] ?? label(signal), () =>
                changeFilters({ signal: undefined, offset: undefined }),
              )}
            {inDecisionFilter !== undefined &&
              chip("inDecision", "Decision models", inDecision ? "Only" : "Excluded", () =>
                changeFilters({ inDecision: undefined, offset: undefined }),
              )}
            {hasConflictFilter !== undefined &&
              chip("conflict", "Source conflicts", hasConflict ? "Only" : "Excluded", () =>
                changeFilters({ conflict: undefined, hasConflict: undefined, offset: undefined }),
              )}
            {hideZero &&
              chip("hideZero", "0-event rows", "Hidden", () => changeFilters({ hideZero: undefined, offset: undefined }))}
          </div>
          <div className="display-toggle" role="group" aria-label="Display mode">
            <button
              type="button"
              className={groupByStudy ? undefined : "is-active"}
              aria-pressed={!groupByStudy}
              onClick={() => setParams({ view: undefined })}
            >
              Flat list
            </button>
            <button
              type="button"
              className={groupByStudy ? "is-active" : undefined}
              aria-pressed={groupByStudy}
              onClick={() => setParams({ view: "study" })}
            >
              Group by study{data && items.length > 0 ? ` (${groups.length})` : ""}
            </button>
          </div>
        </div>
      </section>

      {!data ? (
        <Skeleton />
      ) : !items.length ? (
        <div className="empty-state" role="status">
          {data.truncated
            ? data.truncationReason === "scan"
              ? "Reached the 3,500-row scan window for this compound filter combination without reaching this page. Add a Cancer or Slice filter to browse all matching claims. "
              : "No matches found within the search candidate window (up to 1,024 rows). Add a Cancer or Slice filter to search all claims completely. "
            : offset > 0 && totalMatched > 0
              ? `This page is past the end of the ${count(totalMatched)} matching claims. `
              : "No claims match this filter combination. "}
          {(offset > 0 || hasAnyFilter) && (
            <span className="empty-actions">
              {offset > 0 && (
                <button type="button" className="btn-secondary btn-sm" onClick={() => changeFilters({ offset: undefined })}>
                  Back to page 1
                </button>
              )}
              {hasAnyFilter && (
                <button type="button" className="btn-secondary btn-sm" onClick={clearAll}>
                  Reset filters
                </button>
              )}
            </span>
          )}
        </div>
      ) : (
        <>
          <div className={"claims-list" + (groupByStudy ? " is-grouped" : "")}>
            {groupByStudy
              ? groups.map(g => (
                  <StudyAccordion
                    key={g.id}
                    group={g}
                    facets={facets}
                    onFilter={applyFilter}
                    defaultOpen={groups.length <= 2 || g.claims.length <= 3}
                    selectedKey={selectedKey}
                  />
                ))
              : items.map(row => (
                  <ClaimCard
                    key={row.key}
                    row={row}
                    facets={facets}
                    onFilter={applyFilter}
                    selected={row.key === selectedKey}
                  />
                ))}
          </div>

          {(offset > 0 || data.hasMore) && (
            <nav className="pagination-bar" aria-label="Claims pagination">
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={offset <= 0}
                onClick={() => {
                  const nextOffset = Math.max(0, offset - PAGE_SIZE);
                  changeFilters({ offset: nextOffset > 0 ? String(nextOffset) : undefined });
                  window.scrollTo?.({ top: 0, behavior: "smooth" });
                }}
              >
                ← Previous {PAGE_SIZE}
              </button>
              <span className="results-count">
                Page {count(currentPage)}
                {!data.truncated && totalPages > 1 ? ` of ${count(totalPages)}` : ""} · Showing {count(pageStart)}–
                {count(pageEnd)} of {count(totalMatched)}
                {data.truncated ? "+" : ""}
              </span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={!data.hasMore}
                onClick={() => {
                  changeFilters({ offset: String(offset + PAGE_SIZE) });
                  window.scrollTo?.({ top: 0, behavior: "smooth" });
                }}
              >
                Next {PAGE_SIZE} →
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
  return (
    <div className={"claims-page workspace" + (current ? " is-reader-open" : "")}>
      {rail}
      {column}
      {current && related && <ArticlePane key={current.article} active={current} annotations={related} />}
    </div>
  );
}
