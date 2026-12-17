import { useLayoutEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  GitBranch,
  Layers,
  List,
  Scale,
  SearchCheck,
  ShieldAlert,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from "lucide-react";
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
  ["efficacy", "Efficacy & synthesis"],
  ["safety", "Safety"],
  ["conduct", "Trial conduct"],
] as const;

const PRESETS: ReadonlyArray<{
  title: string;
  params: Partial<Record<FilterKey | "q" | "signal" | "inDecision", string>>;
}> = [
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

function Jump({ target }: { target: Annotation }) {
  return <button type="button" className="subtle jump-passage" onClick={() => openAnnotation(target)}>
    <BookOpen size={13} /> Jump to passage
  </button>;
}

function EvidenceBlock({
  target,
  conflicting,
  showStudyHeader,
  seenApplicability,
}: {
  target: Annotation;
  conflicting: Annotation;
  showStudyHeader: boolean;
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
  const dirClass = isDisputes ? "disputes" : isIndirect ? "indirect" : "supports";

  return (
    <div className={"evidence-item" + (isDisputes ? " is-disputes" : "")}>
      {isQuoteOnly ? (
        <div className="claim-study quote-only-head">
          <FileText size={14} />
          {dirLabel && <span className={"evidence-dir " + dirClass}>{dirLabel}</span>}
          <span>{item.quoteLabel || "Quoted source"}</span>
          {item.inference && <span className="meta">· {label(item.inference)}</span>}
          {item.quoteCheckedOn && <span className="meta">· Checked {item.quoteCheckedOn}</span>}
          {/^https?:\/\//i.test(sourceUrl) && (
            <a className="meta" target="_blank" rel="noreferrer" href={sourceUrl}>
              Source ↗
            </a>
          )}
        </div>
      ) : (
        (showStudyHeader || isDisputes) &&
        (item.paperTitle || item.pmid || isDisputes) && (
          <div className="claim-study">
            <FileText size={14} />
            {dirLabel && <span className={"evidence-dir " + dirClass}>{dirLabel}</span>}
            {item.paperId ? (
              <a href={buildHash("entity", item.paperId)}>
                {item.paperTitle || `PMID ${item.pmid}`}
                {item.paperYear ? ` (${item.paperYear})` : ""}
              </a>
            ) : (
              <span>
                {item.paperTitle || (item.pmid ? `PMID ${item.pmid}` : item.resultId)}
                {item.paperYear ? ` (${item.paperYear})` : ""}
              </span>
            )}
            {item.pmid && <span className="meta">PMID {item.pmid}</span>}
            {item.inference && <span className="meta">· {label(item.inference)}</span>}
            {/^https?:\/\//i.test(sourceUrl) && (
              <a className="meta" target="_blank" rel="noreferrer" href={sourceUrl}>
                PMC / Source ↗
              </a>
            )}
          </div>
        )
      )}

      {estimate && (
        <div className="estimate claim-estimate">
          {estimate}
          {ev && text(ev.population) && <span className="meta"> · {text(ev.population)}</span>}
        </div>
      )}

      <Jump target={target} />

      {isQuoteOnly && item.quoteText && (
        <details className="claim-quote">
          <summary>Verbatim source quote · {item.quoteLabel || "Quoted passage"}</summary>
          <div className="passage">
            <blockquote>{item.quoteText}</blockquote>
          </div>
        </details>
      )}

      {appEntries.length > 0 && (
        <div className="claim-applicability">
          {appEntries.map(([k, v]) => (
            <div key={k} className="applicability-row">
              <strong>Applicability ({label(k)}):</strong> {v}
            </div>
          ))}
        </div>
      )}

      {item.overlapNote && (
        <div className="applicability-row">
          <strong>Overlap note:</strong> {item.overlapNote}
        </div>
      )}

      {hasConflict && (
        <div className="warn claim-conflict">
          <strong className="line">
            <TriangleAlert size={15} />
            Source conflict
          </strong>
          {text(evConflict.note) && <p>{text(evConflict.note)}</p>}
          {hasQuote && <ClaimPassage source={evSource} title="Kept source" />}
          {text(evConflict.text) && <>
            <ClaimPassage source={evConflict} title="Conflicting source" />
            <Jump target={conflicting} />
          </>}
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
  const evItems = evidenceFor(row);
  const targets = evItems.map((item, i) => annotation(row, item, i));
  const primary = preferred(targets);
  const primaryItem = evItems[0];
  const hasConflict = Boolean(row.hasConflict || evItems.some(i => i.hasConflict));
  const assumption = text(b?.assumption);
  const rawSearches = Array.isArray(b?.searches) ? b.searches.map(s => object(s)) : [];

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

  return (
    <article className="panel pad evidence claim-card" data-claim={row.key}>
      <div className="spread">
        <div className="line">
          <Tag>{label(row.claimKind)}</Tag>
          {row.inDecision &&
            row.decisions.map(dec => (
              <a
                key={dec.sliceId + "/" + dec.id}
                className="signal-pill decision"
                href={buildHash("slices", dec.sliceId, { kind: "decision-model", decision: dec.id })}
                title={`Used in decision model: ${dec.title}`}
              >
                <Scale size={13} /> Decision: {dec.title} →
              </a>
            ))}
          {row.signal === "conduct" && <span className="signal-pill conduct">Trial conduct</span>}
          {row.isExtrapolated && (
            <span className="signal-pill extrapolated" title={row.extrapolatedFrom || "Cross-trial or cross-cancer extrapolation"}>
              Extrapolated{row.extrapolatedFrom ? ` · ${row.extrapolatedFrom}` : ""}
            </span>
          )}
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
          {!hasConflict && row.premiseHasConflict && (
            <span className="signal-pill premise-conflict" title="One or more supporting premises cite a study with a documented source conflict">
              <TriangleAlert size={13} /> Premise source conflict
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

      {!compactStudy && evItems.length === 1 && primaryItem && primaryItem.direction !== "disputes" && (primaryItem.paperTitle || primaryItem.pmid) && (
        <div className="claim-study">
          <FileText size={14} />
          {primaryItem.paperId ? (
            <a href={buildHash("entity", primaryItem.paperId)}>
              {primaryItem.paperTitle || `PMID ${primaryItem.pmid}`}
              {primaryItem.paperYear ? ` (${primaryItem.paperYear})` : ""}
            </a>
          ) : (
            <span>
              {primaryItem.paperTitle || `PMID ${primaryItem.pmid}`}
              {primaryItem.paperYear ? ` (${primaryItem.paperYear})` : ""}
            </span>
          )}
          {primaryItem.pmid && <span className="meta">PMID {primaryItem.pmid}</span>}
          {primaryItem.inference && <span className="meta">· {label(primaryItem.inference)}</span>}
          {primaryItem.body && /^https?:\/\//i.test(text(object(primaryItem.body.source).url)) && (
            <a className="meta" target="_blank" rel="noreferrer" href={text(object(primaryItem.body.source).url)}>
              PMC / Source ↗
            </a>
          )}
        </div>
      )}

      <h3>{row.statement}</h3>
      <button type="button" className="primary read-article" disabled={!primary}
        title={primary ? primary.item.paperTitle || primary.item.quoteLabel : "No direct source for this claim"}
        onClick={() => primary && openAnnotation(primary)}>
        <BookOpen size={15} /> Read in article
      </button>

      {assumption && (
        <div className="claim-assumption">
          <strong>Key assumption:</strong> {assumption}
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

      {evItems.length > 0 && (
        <div className="evidence-chain">
          {evItems.map((item, idx) => (
            <EvidenceBlock
              key={item.key || item.resultId || idx}
              target={targets[idx]!}
              conflicting={annotation(row, item, idx, true)}
              showStudyHeader={evItems.length > 1}
              seenApplicability={seenApplicability}
            />
          ))}
        </div>
      )}

      {row.premises && row.premises.length > 0 && (
        <div className="claim-premises" aria-label="Supporting premises">
          <div className="section-kicker">
            <GitBranch size={14} /> Built from {row.premises.length} {row.premises.length === 1 ? "premise" : "premises"}
          </div>
          {row.premises.map(p => (
            <div key={p.id} className="premise-row">
              <div className="spread">
                <div className="line">
                  <Tag>{label(p.kind)}</Tag>
                  <a href={buildHash("claims", "", { claimId: p.id })}>{p.id}</a>
                  {p.sliceId !== row.sliceId && <span className="meta">cross-slice · {p.sliceId}</span>}
                  {p.hasConflict && (
                    <span className="signal-pill premise-conflict">
                      <TriangleAlert size={12} /> Source conflict
                    </span>
                  )}
                </div>
                <span className="meta">
                  {[
                    p.evidenceCount > 0 && `${p.evidenceCount} ${p.evidenceCount === 1 ? "result" : "results"}`,
                    p.searchesCount > 0 && `${p.searchesCount} ${p.searchesCount === 1 ? "search" : "searches"}`,
                    p.openDefeatersCount > 0 &&
                      `${p.openDefeatersCount} open ${p.openDefeatersCount === 1 ? "defeater" : "defeaters"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              <p>{p.statement}</p>
              {p.applicabilityNotes.length > 0 && (
                <div className="premise-caveats">
                  {p.applicabilityNotes.map((n, i) => (
                    <div key={i} className="meta">
                      ↳ {n}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rawSearches.length > 0 && (
        <div className="claim-searches" aria-label="Registry searches">
          <div className="section-kicker">
            <SearchCheck size={14} /> Verified registry {rawSearches.length === 1 ? "search" : "searches"} ({rawSearches.length})
          </div>
          {rawSearches.map((s, idx) => {
            const url = text(s.url);
            return (
              <div key={idx} className="search-row">
                <div className="spread">
                  <div className="line">
                    <Tag>{text(s.registry) || "Registry"}</Tag>
                    {s.on && <span className="meta">Checked {text(s.on)}</span>}
                    {s.found !== undefined && <span className="meta">· {String(s.found)} hits</span>}
                  </div>
                  {/^https?:\/\//i.test(url) && (
                    <a target="_blank" rel="noreferrer" href={url}>
                      Open query ↗
                    </a>
                  )}
                </div>
                {text(s.reading) && <p>{text(s.reading)}</p>}
                {text(s.query) && <code className="search-query">{text(s.query)}</code>}
              </div>
            );
          })}
        </div>
      )}

      {row.defeaters.length > 0 && (
        <div className="claim-defeaters">
          {row.defeaters.map(d => (
            <div key={d.id} className={"defeater-row " + d.status}>
              <span className="defeater-status">
                {label(d.status)} · {label(d.kind)}
              </span>
              <span>{d.statement}</span>
            </div>
          ))}
        </div>
      )}

      <div className="line foot">
        <code>{row.key}</code>
        {row.drugs[0] && (
          <a href={buildHash("entity", row.drugs[0])}>Inspect {optionLabel(facets?.drugs, row.drugs[0])} →</a>
        )}
        {row.evidenceKey && <HistoryButton row={{ kind: "paper-result", key: row.evidenceKey }} />}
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
        <button type="button" className="study-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          <div className="study-meta">
            <strong>
              {group.title}
              {group.year ? ` (${group.year})` : ""}
            </strong>
            <div className="line meta">
              <span>
                {group.claims.length} {group.claims.length === 1 ? "claim" : "claims"}
              </span>
              {group.decisionCount > 0 && <span>· {group.decisionCount} in decision models</span>}
              {group.pmid && <span>· PMID {group.pmid}</span>}
              {group.conflicts > 0 && (
                <span className="amber">
                  · {group.conflicts} source {group.conflicts === 1 ? "conflict" : "conflicts"}
                </span>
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

  const list = (
    <div className="claims-list">
      <Heading aside={count(stats.totalClaims) + " structured claims"}>Claims viewer</Heading>

      {(claimId || claimKey) && (
        <div className="panel pad focus-banner">
          <span>
            Focused on claim <code>{claimKey || claimId}</code>
          </span>
          <button
            type="button"
            className="subtle"
            onClick={() => changeFilters({ claimId: undefined, claimKey: undefined, offset: undefined })}
          >
            <X size={14} /> Show all claims
          </button>
        </div>
      )}

      <div className="panel pad filters claims-filters">
        <div className="line">
          <SearchBox
            placeholder="Search claims, trials, papers, drugs, targets, payloads or biomarkers"
            value={q}
            onChange={next => changeFilters({ q: next, offset: undefined, claimId: undefined, claimKey: undefined })}
          />
          <select
            aria-label="Sort claims"
            value={sort ?? (q.trim() ? "relevance" : "priority")}
            onChange={e => changeFilters({ sort: e.target.value, offset: undefined })}
          >
            <option value="priority">Sort: Decision-cited first</option>
            <option value="relevance">Sort: Search relevance</option>
            <option value="newest">Sort: Newest study</option>
          </select>
          <button
            type="button"
            className="subtle mobile-filter-toggle"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen(v => !v)}
          >
            <SlidersHorizontal size={14} />
            {mobileFiltersOpen ? "Hide filters" : `Filters${activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}`}
          </button>
          {hasAnyFilter && (
            <button type="button" className="subtle" onClick={clearAll}>
              <X size={14} /> Clear all
            </button>
          )}
        </div>

        <div className={"filters-body" + (mobileFiltersOpen ? " is-open" : "")}>
          <div className="pills presets" aria-label="Quick clinical filters">
            {PRESETS.map(p => {
              const isPressed = Object.entries(p.params).every(([k, v]) => params.get(k) === v);
              return (
                <button key={p.title} type="button" aria-pressed={isPressed} onClick={() => applyPreset(p.params)}>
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
                  onClick={() => changeFilters({ signal: val || undefined, offset: undefined })}
                >
                  {title}
                </button>
              ))}
            </div>
            <div className="line toggles">
              <label>
                <input
                  type="checkbox"
                  checked={inDecision}
                  onChange={e => changeFilters({ inDecision: e.target.checked ? "1" : undefined, offset: undefined })}
                />
                In decision models only
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={hasConflict}
                  onChange={e =>
                    changeFilters({ conflict: e.target.checked ? "1" : undefined, hasConflict: undefined, offset: undefined })
                  }
                />
                Source conflicts only
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={hideZero}
                  onChange={e => changeFilters({ hideZero: e.target.checked ? "1" : undefined, offset: undefined })}
                />
                Hide 0-event rows
              </label>
            </div>
          </div>
        </div>

        {(activeEntries.length > 0 || hasConflictFilter === false || inDecisionFilter === false) && (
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
            {inDecisionFilter === false && (
              <button
                type="button"
                className="active-chip"
                onClick={() => changeFilters({ inDecision: undefined, offset: undefined })}
                title="Remove Decision models exclusion filter"
              >
                <span>Decision models:</span> Excluded <X size={12} />
              </button>
            )}
            {hasConflictFilter === false && (
              <button
                type="button"
                className="active-chip"
                onClick={() => changeFilters({ conflict: undefined, hasConflict: undefined, offset: undefined })}
                title="Remove Source conflicts exclusion filter"
              >
                <span>Source conflicts:</span> Excluded <X size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {!data ? (
        <Skeleton />
      ) : !items.length ? (
        <Empty>
          {data.truncated
            ? data.truncationReason === "scan"
              ? "Reached the 3,500-row scan window for this compound filter combination without reaching this page. Add a Cancer or Slice filter to browse all matching claims. "
              : "No matches found within the search candidate window (up to 1,024 rows). Add a Cancer or Slice filter to search all claims completely. "
            : offset > 0 && totalMatched > 0
              ? `This page is past the end of the ${count(totalMatched)} matching claims. `
              : "No claims match this filter combination. "}
          {offset > 0 && (
            <>
              <button type="button" className="text" onClick={() => changeFilters({ offset: undefined })}>
                Back to page 1
              </button>{" "}
            </>
          )}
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
              {data.truncated &&
              data.truncationReason === "scan" &&
              totalMatched === offset + items.length + 1 ? (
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
            </p>
            <div className="view-switch" role="group" aria-label="Display mode">
              <button type="button" aria-pressed={!groupByStudy} onClick={() => setParams({ view: undefined })}>
                <List size={14} /> Flat list
              </button>
              <button type="button" aria-pressed={groupByStudy} onClick={() => setParams({ view: "study" })}>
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

          {(offset > 0 || data.hasMore) && (
            <nav className="pagination-bar" aria-label="Claims pagination">
              <button
                type="button"
                className="subtle"
                disabled={offset <= 0}
                onClick={() => {
                  const nextOffset = Math.max(0, offset - PAGE_SIZE);
                  changeFilters({ offset: nextOffset > 0 ? String(nextOffset) : undefined });
                  window.scrollTo?.({ top: 0, behavior: "smooth" });
                }}
              >
                ← Previous {PAGE_SIZE}
              </button>
              <span className="meta">
                Page {count(currentPage)}
                {!data.truncated && totalPages > 1 ? ` of ${count(totalPages)}` : ""} · Showing {count(pageStart)}–
                {count(pageEnd)} of {count(totalMatched)}
                {data.truncated ? "+" : ""}
              </span>
              <button
                type="button"
                className="subtle"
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
    <div className={current ? "claims-split" : undefined}>
      {list}
      {current && related && <ArticlePane key={current.article} active={current} annotations={related} />}
    </div>
  );
}
