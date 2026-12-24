import { Fragment, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  api,
  type ClaimAssumptionSummary,
  type ClaimCompositionSummary,
  type ClaimDefeater,
  type ClaimEvidenceItem,
  type ClaimFacets,
  type ClaimRow,
  type ClaimSort,
  type FacetOption,
  type Fields,
  type Stats,
} from "./api";
import { count, estimateParts, label, object, text } from "./format";
import { classifyConflict, diffTokens, type DiffToken } from "./conflict";
import {
  assumptionStatus,
  assumptionStatusLabel,
  bridgeSummary,
  bridgesLabel,
  carriesLabel,
  compositionView,
  defeaterKind,
  defeaterStatus,
  failsToLabel,
  percent,
  scenarioKindLabel,
  transferKindLabel,
  drugRoles,
  groupEvidence,
  inferenceLabel,
  isDesignDefeater,
  mergeNotes,
  mergeSettings,
  noteKey,
  openDefeaters,
  quoteSummary,
  strategyChips,
  type MergedNote,
  type StudyGroup as EvidenceGroup,
} from "./claimView";
import { annotation, annotationsFor, closedReader, evidenceFor, openAnnotation, preferred, type Annotation } from "./annotations";
import { ArticlePane } from "./ArticlePane";
import { FilterMenu, type FacetFilterKey, type FilterCategoryId, type FilterPreset } from "./FilterMenu";
import { filtersToUrlParams, sourceBadge, useClaimQueryParser } from "./SmartClaimSearch";
import {
  deltaLabel,
  parseTransfer,
  transferLabel,
  whatIfScenarios,
} from "./transfer";
import { buildHash, buildUrl, setParams } from "./router";
import { HistoryButton, Raw, Skeleton } from "./ui";
import { isDisplayOnlyTrust, parseTrustLabel, TRUST_LABEL_META } from "./evidence/trust";
import { TrustLegendButton, TrustPill } from "./evidence/TrustLegend";
import {
  ArticleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  FiltersIcon,
  SearchIcon,
  SparkleIcon,
  TransferIcon,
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

/** Quick views: offered inline when no filter is set and as the "Quick views" category of the filter menu. */
const PRESETS: readonly FilterPreset[] = [
  { id: "typed-transfer", title: "Typed transfer", params: { transfer: "typed" } },
  { id: "contested-assumptions", title: "Contested assumptions", params: { transfer: "contested" } },
  { id: "tnbc", title: "Breast · TNBC", params: { cancer: "breast-cancer", subtype: "triple-negative" } },
  {
    id: "breast-rcb",
    title: "Breast · Post-neoadjuvant RCB",
    params: { cancer: "breast-cancer", setting: "post-neoadjuvant", rcb: "rcb-any" },
  },
  { id: "her2-dxd", title: "Breast · HER2 · DXd", params: { cancer: "breast-cancer", target: "her2", payload: "dxd" } },
  { id: "nsclc-egfr", title: "NSCLC · EGFR", params: { cancer: "nsclc", subtype: "egfr-sensitizing" } },
  { id: "crc-metastatic", title: "Colorectal · Metastatic", params: { cancer: "colorectal", setting: "metastatic" } },
  { id: "mcrpc", title: "Prostate · mCRPC", params: { cancer: "prostate", subtype: "mcrpc" } },
  { id: "melanoma", title: "Melanoma", params: { cancer: "melanoma" } },
  { id: "myeloma", title: "Myeloma", params: { cancer: "multiple-myeloma" } },
  { id: "cll-btk", title: "CLL · BTK", params: { cancer: "cll", target: "btk" } },
];

function optionLabel(options: readonly FacetOption[] | undefined, value: string): string {
  return options?.find(o => o.value === value)?.label ?? label(value);
}

function SourceLink({ url, children = "Source ↗" }: { url: string; children?: ReactNode }) {
  return /^https?:\/\//i.test(url) ? (
    <a target="_blank" rel="noreferrer" href={url}>
      {children}
    </a>
  ) : null;
}

function Tokens({ tokens, conflict }: { tokens: DiffToken[]; conflict?: boolean }) {
  return (
    <>
      {tokens.map((t, i) =>
        t.changed ? (
          <mark key={i} className={"diff-token" + (conflict ? " is-conflict" : "")}>
            {t.text}
          </mark>
        ) : (
          <Fragment key={i}>{t.text}</Fragment>
        ),
      )}
    </>
  );
}

function QuotePanel({
  source,
  kicker,
  conflict,
  action,
  tokens,
}: {
  source: Fields;
  kicker: string;
  conflict?: boolean;
  action?: ReactNode;
  tokens?: DiffToken[];
}) {
  const cite = [text(source.section) && label(text(source.section)), text(source.location)].filter(Boolean).join(" · ");
  return (
    <div className={"quote-panel " + (conflict ? "is-conflict" : "is-kept")}>
      <div>
        <div className="quote-kicker">{kicker}</div>
        <blockquote className="quote-text">
          {tokens ? <Tokens tokens={tokens} conflict={conflict} /> : text(source.text) || "Quote unavailable"}
        </blockquote>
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

function Disclosure({
  summary,
  children,
  open,
  className = "",
}: {
  summary: ReactNode;
  children: ReactNode;
  open?: boolean;
  className?: string;
}) {
  return (
    <details className={"disclosure-block " + className} open={open}>
      <summary className="disclosure-trigger">
        <ChevronRightIcon className="chevron" />
        {summary}
      </summary>
      <div className="disclosure-panel">{children}</div>
    </details>
  );
}

/** What was measured and when, the numbers, then who stands behind them. Never a bare number. */
export function EstimateBlock({ body, population }: { body: Fields; population?: string }) {
  const { label: what, value, details } = estimateParts(body);
  if (!value && !details.length) {
    if (!what.length) return null;
    return (
      <div className="estimate-callout is-empty">
        <span className="estimate-label">{what.join(" · ")}</span>
        <span className="estimate-meta">No numeric estimate recorded for this result</span>
      </div>
    );
  }
  return (
    <div className="estimate-callout">
      {what.length > 0 && <span className="estimate-label">{what.join(" · ")}</span>}
      {value && <span className="estimate-value">{value}</span>}
      {(details.length > 0 || population) && (
        <span className="estimate-meta">{[...details, population].filter(Boolean).join(" · ")}</span>
      )}
    </div>
  );
}

function DirectionBadge({ item }: { item: ClaimEvidenceItem }) {
  const isDisputes = item.direction === "disputes";
  const isIndirect =
    !isDisputes && Object.values(item.applicability ?? {}).some(v => /indirect contextual/i.test(String(v)));
  const text = isIndirect ? "Indirect evidence" : item.direction ? label(item.direction) : "";
  if (!text) return null;
  return (
    <span className={"badge evidence-dir " + (isDisputes ? "badge-conflict" : isIndirect ? "" : "badge-sage")}>
      {text}
    </span>
  );
}

function StudyLine({
  item,
  dir,
  inference,
  compact,
}: {
  item: ClaimEvidenceItem;
  dir?: ReactNode;
  inference?: string;
  compact?: boolean;
}) {
  const sourceUrl = text(object(item.body?.source).url) || item.quoteUrl || "";
  if (!item.paperTitle && !item.pmid && !item.paperId) {
    return (
      <p className="study-line">
        {dir}
        <span>{item.quoteLabel || "Quoted source"}</span>
        {inference && <span> · {inferenceLabel(inference)}</span>}
        {item.quoteCheckedOn && <span> · Checked {item.quoteCheckedOn}</span>}
        {/^https?:\/\//i.test(sourceUrl) && (
          <>
            {" · "}
            <SourceLink url={sourceUrl} />
          </>
        )}
      </p>
    );
  }
  const title = item.paperTitle || (item.pmid ? `PMID ${item.pmid}` : item.resultId);
  const year = item.paperYear ? ` (${item.paperYear})` : "";
  return (
    <p className="study-line">
      {dir}
      {compact ? (
        <span>This study</span>
      ) : item.paperId ? (
        <a href={buildHash("entity", item.paperId)}>
          {title}
          {year}
        </a>
      ) : (
        <span>
          {title}
          {year}
        </span>
      )}
      {item.pmid && !compact && <span> · PMID {item.pmid}</span>}
      {inference && <span> · {inferenceLabel(inference)}</span>}
      {/^https?:\/\//i.test(sourceUrl) && (
        <>
          {" · "}
          <SourceLink url={sourceUrl}>PMC / Source ↗</SourceLink>
        </>
      )}
    </p>
  );
}

function Notes({ notes }: { notes: MergedNote[] }) {
  return (
    <>
      {notes.map(n => (
        <div key={n.labels.join("|") + n.text} className="note-block">
          <span className="note-label">{n.labels.join(" · ")}</span>
          {n.text}
        </div>
      ))}
    </>
  );
}

function ConflictPanel({
  row,
  item,
  target,
  conflicting,
}: {
  row: ClaimRow;
  item: ClaimEvidenceItem;
  target: Annotation;
  conflicting: Annotation;
}) {
  const ev = item.body;
  const evSource = ev ? object(ev.source) : {};
  const evConflict = ev ? object(ev.sourceConflict) : {};
  const keptText = text(evSource.text) || item.quoteText || "";
  const conflictText = text(evConflict.text);
  const note = text(evConflict.note);
  const kind = classifyConflict(keptText, conflictText, note, item.conflictKind ?? row.conflictKind);
  const affects = item.conflictAffectsEstimate ?? row.conflictAffectsEstimate;
  const diff = conflictText && keptText ? diffTokens(keptText, conflictText) : null;
  return (
    <div className="claim-conflict">
      <div className="note-block is-conflict">
        <span className="note-label conflict-head">
          <span className="badge badge-conflict conflict-kind">{kind}</span>
          Source conflict
          {affects != null && (
            <span className="conflict-effect">{affects ? "· changes the estimate" : "· kept estimate unchanged"}</span>
          )}
        </span>
        {note}
      </div>
      <div className={"conflict-grid" + (conflictText ? "" : " is-single")}>
        <QuotePanel
          source={{ ...evSource, text: keptText }}
          kicker={conflictText ? "Kept source" : "Source conflict · kept source"}
          action={<Jump target={target} primary />}
          tokens={diff?.a}
        />
        {conflictText && (
          <QuotePanel
            source={evConflict}
            kicker="Conflicting source"
            conflict
            action={<Jump target={conflicting} />}
            tokens={diff?.b}
          />
        )}
      </div>
    </div>
  );
}

function EvidenceRow({
  row,
  item,
  target,
  conflicting,
  shownNotes,
  showPopulation,
  badge,
}: {
  row: ClaimRow;
  item: ClaimEvidenceItem;
  target: Annotation;
  conflicting: Annotation;
  shownNotes: Set<string>;
  showPopulation: boolean;
  badge?: ReactNode;
}) {
  const ev = item.body;
  const trustTier = parseTrustLabel(ev?.trust);
  const displayOnlyMeta = isDisplayOnlyTrust(trustTier) ? TRUST_LABEL_META[trustTier] : null;
  const evSource = ev ? object(ev.source) : {};
  const evConflict = ev ? object(ev.sourceConflict) : {};
  const hasConflict = Boolean(item.hasConflict || text(evConflict.note) || text(evConflict.text));
  const sourceUrl = text(evSource.url) || item.quoteUrl || "";
  const notes = mergeNotes(Object.entries(item.applicability ?? {}), shownNotes);
  for (const n of notes) shownNotes.add(noteKey(n.text));
  const overlap = item.overlapNote && !shownNotes.has(noteKey(item.overlapNote)) ? item.overlapNote : "";
  if (overlap) shownNotes.add(noteKey(overlap));
  return (
    <div
      className={"evidence-item" + (item.direction === "disputes" ? " is-disputes" : "")}
      data-trust={trustTier ?? undefined}
    >
      {badge && <p className="study-line">{badge}</p>}
      {trustTier && (
        <div className="claim-trust-strip">
          <TrustPill tier={trustTier} testId="claim-evidence-trust-badge" />
          {displayOnlyMeta && (
            <span className="claim-trust-note" data-testid="claim-evidence-trust-note">
              {displayOnlyMeta.displayOnlyNote}
            </span>
          )}
          <TrustLegendButton tier={trustTier} compact />
        </div>
      )}
      {ev && <EstimateBlock body={ev} population={showPopulation ? text(ev.population) : undefined} />}
      <Notes notes={notes} />
      {overlap && (
        <div className="note-block">
          <span className="note-label">Overlap</span>
          {overlap}
        </div>
      )}
      {hasConflict ? (
        <ConflictPanel row={row} item={item} target={target} conflicting={conflicting} />
      ) : (
        <div className="evidence-foot">
          {!ev && item.quoteText ? (
            <Disclosure summary={<>Source quote · {item.quoteLabel || "quoted passage"}</>}>
              <QuotePanel source={{ text: item.quoteText, url: sourceUrl }} kicker={item.quoteLabel || "Quoted passage"} />
            </Disclosure>
          ) : text(evSource.text) ? (
            <Disclosure summary={quoteSummary(text(evSource.section), text(evSource.location))}>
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

const uniform = (items: ClaimEvidenceItem[], pick: (i: ClaimEvidenceItem) => string | undefined) => {
  const values = new Set(items.map(pick));
  return values.size === 1 ? [...values][0] : undefined;
};

function StudyBlock({
  row,
  group,
  targets,
  shownNotes,
  compact,
  pinned,
}: {
  row: ClaimRow;
  group: EvidenceGroup;
  targets: Annotation[];
  shownNotes: Set<string>;
  compact: boolean;
  /** Rows a reader must see without a click: the first, and any that conflict or dispute. */
  pinned: (index: number) => boolean;
}) {
  const first = group.items[0]!;
  const direction = uniform(group.items, i => i.direction);
  const inference = uniform(group.items, i => i.inference);
  const population = uniform(group.items, i => text(i.body?.population));
  const own = compact && (first.pmid === row.pmid || first.paperId === row.paperId) && Boolean(row.pmid || row.paperId);
  const rowFor = (item: ClaimEvidenceItem, k: number) => {
    const index = group.indices[k]!;
    return (
      <EvidenceRow
        key={item.key || item.resultId || index}
        row={row}
        item={item}
        target={targets[index]!}
        conflicting={annotation(row, item, index, true)}
        shownNotes={shownNotes}
        showPopulation={!population}
        badge={
          (direction === undefined && item.direction) || (inference === undefined && item.inference) ? (
            <>
              {direction === undefined && <DirectionBadge item={item} />}
              {inference === undefined && item.inference && <span>{inferenceLabel(item.inference)}</span>}
            </>
          ) : undefined
        }
      />
    );
  };
  const shown = group.items.map((item, k) => ({ item, k })).filter(({ k }) => pinned(group.indices[k]!));
  const hidden = group.items.map((item, k) => ({ item, k })).filter(({ k }) => !pinned(group.indices[k]!));
  return (
    <section className="study-block">
      <StudyLine
        item={first}
        dir={direction !== undefined ? <DirectionBadge item={first} /> : undefined}
        inference={inference}
        compact={own}
      />
      {population && <p className="study-population">{population}</p>}
      {shown.map(({ item, k }) => rowFor(item, k))}
      {hidden.length > 0 && (
        <Disclosure
          className="more-evidence"
          summary={
            <>
              Show {hidden.length} more evidence {hidden.length === 1 ? "row" : "rows"} from this study
            </>
          }
        >
          {hidden.map(({ item, k }) => rowFor(item, k))}
        </Disclosure>
      )}
    </section>
  );
}

function DefeaterList({ defeaters }: { defeaters: ClaimDefeater[] }) {
  return (
    <>
      {defeaters.map(d => {
        const design = d.status === "open" && isDesignDefeater(d);
        const scopeTrust = d.appliesWhen ? parseTrustLabel(d.appliesWhen.trust) : null;
        return (
          <div key={d.id} className={"note-block defeater-row " + (design ? "design" : d.status)} title={label(d.kind)}>
            <span className="note-label">
              {design ? "Design limitation" : defeaterStatus(d.status)}
              <span className="defeater-kind"> · {defeaterKind(d.kind)}</span>
              {scopeTrust && (
                <>
                  {" "}
                  <TrustPill
                    tier={scopeTrust}
                    prefix="Scope:"
                    label={TRUST_LABEL_META[scopeTrust].pill}
                    testId="claim-defeater-scope-trust"
                  />
                </>
              )}
            </span>
            {d.statement}
          </div>
        );
      })}
    </>
  );
}

const claimHref = (id: string) => buildHash("claims", "", { claimId: id });
/** An element id for the card's bridge block; claim keys hold a slash. */
export const bridgeAnchor = (row: Pick<ClaimRow, "key">) => "transfer-" + row.key.replace(/[^\w-]+/g, "-");

function ClaimRefs({ ids, label: name, titles }: { ids: string[]; label: string; titles?: Map<string, string> }) {
  if (!ids.length) return null;
  return (
    <span className="transfer-refs-group">
      <span className="transfer-ref-label">{name}</span>
      {ids.map(id => (
        <a key={id} className="transfer-ref" href={claimHref(id)} title={titles?.get(id) ?? `Open claim ${id}`}>
          {id}
        </a>
      ))}
    </span>
  );
}

function AssumptionItem({
  a,
  showStatus,
  premises,
  dropped = false,
}: {
  a: ClaimAssumptionSummary;
  showStatus: boolean;
  premises: Map<string, string>;
  dropped?: boolean;
}) {
  const status = assumptionStatus(a.status);
  const source = a.sourceSummary?.trim() ?? "";
  const target = a.targetSummary?.trim() ?? "";
  const bridges = bridgesLabel(a.bridges ?? []);
  const p = a.parameter;
  return (
    <li className={"transfer-item is-" + status + (dropped ? " is-dropped" : "")}>
      <div className="transfer-item-head">
        <code className="transfer-id">{a.id}</code>
        {showStatus && <span className={"badge transfer-status is-" + status}>{assumptionStatusLabel(status)}</span>}
        {dropped && <span className="badge whatif-dropped">Dropped in what-if</span>}
      </div>
      {(source || target) && (
        <div className="transfer-line" title={[source, target].filter(Boolean).join(" → ")}>
          {source && (
            <span className="transfer-end is-source">
              <span className="transfer-end-label">From</span>
              {source}
            </span>
          )}
          <span className="transfer-arrow" aria-hidden="true">
            →
          </span>
          <span className="sr-only">carried to</span>
          {target && (
            <span className="transfer-end is-target">
              <span className="transfer-end-label">To</span>
              {target}
            </span>
          )}
        </div>
      )}
      <div className="transfer-chips">
        <span className="transfer-chip is-kind">{transferKindLabel(a.kind)}</span>
        {a.carries && <span className="transfer-chip">{carriesLabel(a.carries)}</span>}
        {bridges && <span className="transfer-chip">{bridges}</span>}
        {a.failsTo && <span className="transfer-chip is-fails">{failsToLabel(a.failsTo)}</span>}
      </div>
      <p className="transfer-statement">{a.statement}</p>
      {p && (
        <div className="transfer-param">
          <span className="transfer-ref-label">Sets</span>
          <span className="transfer-param-value">
            {p.value} {p.unit}
          </span>
          {p.basis && <span> · {label(p.basis)}</span>}
          {p.claim && (
            <>
              {" · "}
              <a className="transfer-ref" href={claimHref(p.claim)}>
                {p.claim}
              </a>
            </>
          )}
          {p.note && <span className="transfer-param-note">{p.note}</span>}
        </div>
      )}
      {Boolean(a.from?.length || a.warrant?.length || a.untestedPer) && (
        <div className="transfer-refs">
          <ClaimRefs ids={a.from ?? []} label="Carried from" titles={premises} />
          <ClaimRefs ids={a.warrant ?? []} label="Warrant" titles={premises} />
          {a.untestedPer && (
            <a
              className="transfer-untested"
              href={claimHref(a.untestedPer)}
              title={premises.get(a.untestedPer) ?? "Open the search that found no direct test"}
            >
              <span className="transfer-untested-label">Untested:</span> <code>{a.untestedPer}</code> →
            </a>
          )}
        </div>
      )}
    </li>
  );
}

/** Typed transferability assumptions: what is carried, across which differences, and what follows if it is wrong. */
export function TransferabilityBridge({ row, dropped = null }: { row: ClaimRow; dropped?: string | null }) {
  const assumptions = row.assumptions ?? [];
  if (!assumptions.length) return null;
  const summary = bridgeSummary(assumptions);
  const premises = new Map((row.premises ?? []).map(p => [p.id, p.statement]));
  return (
    <section
      id={bridgeAnchor(row)}
      tabIndex={-1}
      className={"transfer-bridge is-" + summary.status}
      aria-label="Transferability bridge"
    >
      <div className="transfer-head">
        <span className="transfer-title">Transferability bridge</span>
        <span className={"badge transfer-status is-" + summary.status}>{assumptionStatusLabel(summary.status)}</span>
        <span className="transfer-count">
          {summary.total} typed {summary.total === 1 ? "assumption" : "assumptions"}
          {summary.total > 1 && <> · {summary.detail}</>}
        </span>
      </div>
      <ol className="transfer-list">
        {assumptions.map(a => (
          <AssumptionItem
            key={a.id}
            a={a}
            showStatus={summary.total > 1}
            premises={premises}
            dropped={dropped === a.id}
          />
        ))}
      </ol>
    </section>
  );
}

export const COMPOSED_NOTE =
  "Conditional scenario composed from baseline rate and carried ratio; not a directly measured trial rate.";

function CompositionCard({
  c,
  whatIf = null,
  onWhatIf,
}: {
  c: ClaimCompositionSummary;
  whatIf?: string | null;
  onWhatIf?: (id: string | null) => void;
}) {
  const v = compositionView(c);
  const options = whatIfScenarios(c);
  const active = options.find(o => o.id === whatIf) ?? null;
  return (
    <section
      className={"composed-estimate is-" + v.tone + (active ? " is-whatif" : "")}
      aria-label={"Composed estimate: " + c.label}
    >
      <div className="composed-head">
        <span className="composed-kicker">Composed estimate</span>
        {v.estimand && <span className="badge composed-estimand">{v.estimand}</span>}
        <span className={"badge transfer-status is-" + v.tone}>{v.standing}</span>
      </div>
      <p className="composed-title">{c.label}</p>
      <div className="composed-headline">
        <div className="composed-figure is-baseline">
          <span className="composed-figure-label">Baseline</span>
          <span className="composed-figure-value">{percent(c.baselinePercent)}</span>
          <a className="composed-figure-meta" href={claimHref(c.baselineClaimId)} title={c.baselineClaimId}>
            {c.baselineGroup || c.baselineClaimId}
          </a>
        </div>
        <span className="composed-arrow" aria-hidden="true">
          →
        </span>
        {active ? (
          <div className="composed-figure is-central is-fallback">
            <span className="composed-figure-label">
              If <code>{active.id}</code> fails
            </span>
            <span className="composed-figure-value">
              <s className="whatif-was" aria-label={"was " + percent(c.centralPercent)}>
                {percent(c.centralPercent)}
              </s>{" "}
              <span aria-hidden="true">→</span> {percent(active.valuePercent)}
              <span className="whatif-delta">{deltaLabel(active.deltaPoints)}</span>
            </span>
            <span className="composed-figure-meta">{active.label}</span>
          </div>
        ) : (
          <div className="composed-figure is-central">
            <span className="composed-figure-label">Central scenario</span>
            <span className="composed-figure-value">{percent(c.centralPercent)}</span>
            <span className="composed-figure-meta">
              if every assumption holds{v.timeOrigin ? ` · clock from ${v.timeOrigin}` : ""}
            </span>
          </div>
        )}
      </div>
      {options.length > 0 && onWhatIf && (
        <div className="whatif-bar" role="group" aria-label="What-if scenarios">
          {options.map(o => {
            const on = active?.id === o.id;
            return (
              <button
                key={o.id}
                type="button"
                className={"whatif-toggle" + (on ? " is-on" : "")}
                aria-pressed={on}
                title={on ? "Restore the central scenario" : `Drop ${o.id} and show the fallback scenario`}
                onClick={() => onWhatIf(on ? null : o.id)}
              >
                <span className="whatif-switch" aria-hidden="true">
                  <i />
                </span>
                What if <code>{o.id}</code> fails?
              </button>
            );
          })}
          <span className="sr-only" aria-live="polite">
            {active
              ? `Assumption ${active.id} dropped: ${percent(c.centralPercent)} falls to ${percent(active.valuePercent)}, ${deltaLabel(active.deltaPoints)}.`
              : ""}
          </span>
        </div>
      )}
      {v.scenarios.length > 0 && (
        <table className="composed-table">
          <caption className="sr-only">Scenarios for {c.label}</caption>
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">{v.estimand || "Estimate"}</th>
            </tr>
          </thead>
          <tbody>
            {v.scenarios.map((s, i) => (
              <tr
                key={s.kind + i}
                className={
                  "is-" +
                  s.kind +
                  (active && s.kind === "assumption-fails" && s.assumption?.assumption === active.id
                    ? " is-whatif-active"
                    : active && s.kind === "central"
                      ? " is-whatif-dimmed"
                      : "")
                }
              >
                <th scope="row">
                  <span className="composed-kind">{scenarioKindLabel(s.kind)}</span>
                  {noteKey(s.label) !== noteKey(scenarioKindLabel(s.kind)) && (
                    <span className="composed-scenario">{s.label}</span>
                  )}
                  {s.assumption && (
                    <a className="transfer-ref" href={claimHref(s.assumption.claim)} title={s.assumption.claim}>
                      {s.assumption.assumption}
                    </a>
                  )}
                </th>
                <td>{percent(s.valuePercent)}</td>
              </tr>
            ))}
            {v.ciRange && (
              <tr className="is-range">
                <th scope="row">
                  <span className="composed-kind">Range</span>
                  <span className="composed-scenario">Across the ratio's 95% confidence interval</span>
                </th>
                <td>
                  {percent(v.ciRange[0])}–{percent(v.ciRange[1])}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <p className="composed-note">{COMPOSED_NOTE}</p>
    </section>
  );
}

/** Composed estimates the claim holds. Each is a conditional scenario, shown so it cannot pass for a trial rate. */
export function ComposedEstimates({
  row,
  whatIf = null,
  onWhatIf,
}: {
  row: ClaimRow;
  whatIf?: string | null;
  onWhatIf?: (id: string | null) => void;
}) {
  const compositions = row.compositions ?? [];
  if (!compositions.length) return null;
  return (
    <>
      {compositions.map(c => (
        <CompositionCard key={c.inputId} c={c} whatIf={whatIf} onWhatIf={onWhatIf} />
      ))}
    </>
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
  const [whatIf, setWhatIf] = useState<string | null>(null);
  // Only an assumption this claim holds is marked in its own bridge.
  const droppedHere =
    whatIf && (row.compositions ?? []).some(c => whatIfScenarios(c).some(o => o.id === whatIf && o.claim === row.claimId))
      ? whatIf
      : null;
  const evItems = evidenceFor(row);
  const targets = evItems.map((item, i) => annotation(row, item, i));
  const primary = preferred(targets);
  const hasConflict = Boolean(row.hasConflict || evItems.some(i => i.hasConflict));
  const conflictItem = evItems.find(i => i.hasConflict || text(object(i.body?.sourceConflict).text));
  const conflictKind =
    conflictItem &&
    classifyConflict(
      text(object(conflictItem.body?.source).text) || conflictItem.quoteText || "",
      text(object(conflictItem.body?.sourceConflict).text),
      text(object(conflictItem.body?.sourceConflict).note),
      conflictItem.conflictKind ?? row.conflictKind,
    );
  const assumption = text(b?.assumption);
  const typed = row.assumptions?.length ? bridgeSummary(row.assumptions) : null;
  const rawSearches = Array.isArray(b?.searches) ? b.searches.map(s => object(s)) : [];
  const synthesis = row.claimKind === "absence" || row.claimKind === "translation";
  const lastChecked = rawSearches.map(s => text(s.on)).filter(Boolean).sort().at(-1);

  const visibleSettings = mergeSettings(row.settings);
  const allGenericResidual =
    row.rcb.includes("rcb-i") &&
    row.rcb.includes("rcb-ii") &&
    row.rcb.includes("rcb-iii") &&
    row.rcb.includes("residual-class-not-stated");
  const visibleRcb = allGenericResidual ? ["rcb-any"] : row.rcb.filter(r => r !== "rcb-any");
  const { open: openDefs, singleArm, substantive } = openDefeaters(row);
  const drugName = (d: string) => optionLabel(facets?.drugs, d);
  const roles = drugRoles(row, drugName);
  const inspect = roles.intervention[0] ?? row.drugs[0];

  // Defeaters are shown on the card; a note repeating one verbatim is not shown again.
  const shownNotes = new Set(row.defeaters.map(d => noteKey(d.statement)));
  const groups = groupEvidence(evItems);
  const pinned = (index: number) => {
    const item = evItems[index]!;
    return index === 0 || item.hasConflict || item.direction === "disputes" || Boolean(text(object(item.body?.sourceConflict).text));
  };
  const visibleGroups = groups.filter((g, i) => i === 0 || g.indices.some(pinned));
  const hiddenGroups = groups.filter((g, i) => i !== 0 && !g.indices.some(pinned));
  const hiddenResults = hiddenGroups.reduce((n, g) => n + g.items.length, 0);
  const inlineDefeaters = row.defeaters.filter(d => d.status === "open" && !isDesignDefeater(d));
  const otherDefeaters = row.defeaters.filter(d => !inlineDefeaters.includes(d));
  const otherSummary = (["residual", "design", "resolved"] as const)
    .map(kind => {
      const n = otherDefeaters.filter(d =>
        kind === "design" ? d.status === "open" : d.status === kind,
      ).length;
      if (!n) return "";
      return kind === "residual"
        ? `${n} accepted ${n === 1 ? "limitation" : "limitations"}`
        : kind === "design"
          ? `${n} design ${n === 1 ? "limitation" : "limitations"}`
          : `${n} resolved`;
    })
    .filter(Boolean)
    .join(" · ");

  const facet = (key: FilterKey, dim: string, value: string, shown: string, visibleDim = false, extra = "") => (
    <button
      key={key + ":" + value}
      type="button"
      className={"facet-tag" + extra}
      onClick={() => onFilter(key, value)}
      title={`Filter by ${dim}: ${shown}`}
    >
      <strong className={visibleDim ? undefined : "sr-only"}>{dim}</strong> {shown}
    </button>
  );
  const drugChips = [...roles.intervention, ...roles.other, ...roles.comparator].slice(0, 6);
  const isComparator = (d: string) => roles.comparator.includes(d);
  const marked = roles.explicit || roles.comparator.length > 0;

  return (
    <article className={"claim-card" + (selected ? " is-selected" : "")} data-claim={row.key}>
      <div className="card-top">
        <div className="badge-row">
          <span className="badge">{label(row.claimKind)}</span>
          {(() => {
            const claimTrust = parseTrustLabel(b?.trust);
            return claimTrust ? <TrustPill tier={claimTrust} testId="claim-trust-badge" /> : null;
          })()}
          {row.inDecision &&
            row.decisions.map(dec => (
              <a
                key={dec.sliceId + "/" + dec.id}
                className="badge badge-sage"
                href={buildHash("slices", dec.sliceId, { kind: "decision-model", decision: dec.id, claim: row.claimId })}
                title={`Used in decision model: ${dec.title} — inspect with this claim highlighted`}
              >
                Decision: {dec.title} →
              </a>
            ))}
          {row.signal === "conduct" && <span className="badge">Trial conduct</span>}
          {typed ? (
            <button
              type="button"
              className={"badge badge-button badge-transfer is-" + typed.status}
              title={[row.extrapolatedFrom, "Show the transferability bridge"].filter(Boolean).join(" · ")}
              onClick={() => {
                const el = document.getElementById(bridgeAnchor(row));
                el?.scrollIntoView({ block: "nearest" });
                el?.focus({ preventScroll: true });
              }}
            >
              Typed transfer ({typed.total})
            </button>
          ) : (
            row.isExtrapolated && (
              <span className="badge badge-extrapolated" title={row.extrapolatedFrom || "Cross-trial or cross-cancer extrapolation"}>
                Extrapolated{row.extrapolatedFrom ? ` · ${row.extrapolatedFrom}` : ""}
              </span>
            )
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
          {hasConflict && (
            <span className="badge badge-conflict">Source conflict{conflictKind ? ` · ${conflictKind}` : ""}</span>
          )}
          {!hasConflict && row.premiseHasConflict && (
            <span
              className="badge badge-conflict"
              title="One or more supporting premises cite a study with a documented source conflict"
            >
              Premise source conflict
            </span>
          )}
          {singleArm && (
            <span className="badge badge-design" title="The study had no control group. This is a property of the design, not an open dispute.">
              No control group
            </span>
          )}
          {substantive > 0 && (
            <span className="badge badge-conflict" title={`${openDefs.length} open in total`}>
              {substantive} open {substantive === 1 ? "defeater" : "defeaters"}
            </span>
          )}
          <a
            className="badge badge-mono"
            href={buildHash("slices", row.sliceId, { kind: "claim", claim: row.claimId })}
            title={`View ${row.claimId} in the ${row.sliceId} slice graph and linked decisions`}
          >
            Slice · {row.sliceId} →
          </a>
        </div>
        <span className="claim-id">{row.claimId}</span>
      </div>

      <h3 className="claim-statement">{row.statement}</h3>

      <div className="card-facets" aria-label="Claim facets">
        {row.cancer && facet("cancer", "Cancer", row.cancer, optionLabel(facets?.cancers, row.cancer))}
        {row.subtypes.map(v => facet("subtype", "Subtype", v, optionLabel(facets?.subtypes, v)))}
        {visibleSettings.map(v => facet("setting", "Setting", v, optionLabel(facets?.settings, v)))}
        {row.stages.map(v => facet("stage", "Stage", v, v, true))}
        {visibleRcb.map(v => facet("rcb", "RCB", v, optionLabel(facets?.rcb, v)))}
        {drugChips.map((v, i) => (
          <Fragment key={"drug:" + v}>
            {marked && isComparator(v) && !isComparator(drugChips[i - 1] ?? "") && (
              <span className="facet-vs">vs</span>
            )}
            {facet(
              "drug",
              isComparator(v) ? "Comparator" : "Drug",
              v,
              drugName(v),
              false,
              marked ? (isComparator(v) ? " is-comparator" : roles.intervention.includes(v) ? " is-intervention" : "") : "",
            )}
          </Fragment>
        ))}
        {strategyChips(row.strategies).map(s => (
          <span key={"str:" + s} className="facet-tag is-static">
            <strong className="sr-only">Strategy</strong> {s}
          </span>
        ))}
        {row.targets.slice(0, 6).map(v => facet("target", "Target", v, optionLabel(facets?.targets, v)))}
        {row.payloads.map(v => facet("payload", "Payload", v, optionLabel(facets?.payloads, v)))}
      </div>

      {assumption && (
        <div className="note-block">
          <span className="note-label">Key assumption</span>
          {assumption}
        </div>
      )}

      <TransferabilityBridge row={row} dropped={droppedHere} />
      <ComposedEstimates row={row} whatIf={whatIf} onWhatIf={setWhatIf} />

      {groups.length > 0 && (
        <div className="evidence-chain">
          {visibleGroups.map(g => (
            <StudyBlock
              key={g.id}
              row={row}
              group={g}
              targets={targets}
              shownNotes={shownNotes}
              compact={compactStudy}
              pinned={pinned}
            />
          ))}
          {hiddenGroups.length > 0 && (
            <Disclosure
              className="more-evidence"
              summary={
                <>
                  Show {hiddenGroups.length} more {hiddenGroups.length === 1 ? "study" : "studies"}
                  {hiddenResults > hiddenGroups.length ? ` (${hiddenResults} results)` : ""}
                </>
              }
            >
              {hiddenGroups.map(g => (
                <StudyBlock
                  key={g.id}
                  row={row}
                  group={g}
                  targets={targets}
                  shownNotes={shownNotes}
                  compact={compactStudy}
                  pinned={() => true}
                />
              ))}
            </Disclosure>
          )}
        </div>
      )}

      {row.premises && row.premises.length > 0 && (
        <div aria-label="Supporting premises">
          <Disclosure
            open={synthesis}
            summary={
              <>
                Built from {row.premises.length} {row.premises.length === 1 ? "premise" : "premises"}
                {" · "}
                {[...new Set(row.premises.map(p => label(p.kind).toLowerCase()))].join(", ")}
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
                      <a href={buildHash("slices", p.sliceId, { kind: "claim", claim: p.id })}>View in graph →</a>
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
                    {[...new Set(p.applicabilityNotes.map(n => n.trim()))].map((n, i) => (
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
            open={synthesis}
            summary={
              <>
                Logged registry {rawSearches.length === 1 ? "search" : "searches"} ({rawSearches.length})
                {lastChecked && <> · last checked {lastChecked}</>}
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
                      {s.found !== undefined && <span>{String(s.found)} {s.found === 1 ? "hit" : "hits"}</span>}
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
          <DefeaterList defeaters={inlineDefeaters} />
          {otherDefeaters.length > 0 &&
            (inlineDefeaters.length === 0 && otherDefeaters.length === 1 ? (
              <DefeaterList defeaters={otherDefeaters} />
            ) : (
              <Disclosure summary={otherSummary}>
                <DefeaterList defeaters={otherDefeaters} />
              </Disclosure>
            ))}
        </div>
      )}

      <div className="card-actions">
        <div className="action-group">
          {primary ? (
            <button
              type="button"
              className="btn-primary read-article"
              title={primary.item.paperTitle || primary.item.quoteLabel}
              onClick={() => openAnnotation(primary)}
            >
              <ArticleIcon />
              Read in article
            </button>
          ) : (
            <span className="no-article">
              {row.premises?.length
                ? `No article of its own: this claim is reasoned from ${row.premises.length} ${row.premises.length === 1 ? "premise" : "premises"}${rawSearches.length ? " and logged searches" : ""}.`
                : rawSearches.length
                  ? "No article of its own: this claim rests on the logged registry searches."
                  : "No source article is linked to this claim."}
            </span>
          )}
        </div>
        <div className="action-group">
          <a
            className="card-link"
            href={buildHash("slices", row.sliceId, { kind: "claim", claim: row.claimId })}
            title={`Inspect ${row.claimId} relative to its slice graph, premises, and decisions`}
          >
            View in slice graph →
          </a>
          {inspect && (
            <a className="card-link" href={buildHash("entity", inspect)}>
              Inspect {drugName(inspect)} →
            </a>
          )}
          <HistoryButton row={row} className="btn-secondary btn-sm" label="Claim history" />
          {row.evidenceKey && (
            <HistoryButton
              row={{ kind: "paper-result", key: row.evidenceKey }}
              className="btn-secondary btn-sm"
              label="Result history"
            />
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

export function Claims({ stats, params }: { stats: Stats; params: URLSearchParams }) {
  const facets = stats.claimFacets;
  const PAGE_SIZE = 60;
  const q = params.get("q") ?? "";
  const claimId = params.get("claimId") ?? "";
  const claimKey = params.get("claimKey") ?? "";
  const signal = params.get("signal") ?? "";
  const transfer = parseTransfer(params.get("transfer"));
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
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState<FilterCategoryId | null>(null);
  const parser = useClaimQueryParser();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "f" && e.key !== "F") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
        return;
      }
      e.preventDefault();
      setFilterCategory(null);
      setFilterMenuOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openFilterMenu = (cat: FilterCategoryId | null = null) => {
    setFilterCategory(cat);
    setFilterMenuOpen(true);
  };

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

  const baseArgs = {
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
    transfer,
    sort,
  };
  const data = useQuery(api.searchClaims, { ...baseArgs, offset: offset || undefined, limit: PAGE_SIZE });

  const changeFilters = (changes: Record<string, string | undefined>) => setParams({ ...closedReader, ...changes });
  const applyFilter = (key: FilterKey, value: string) =>
    changeFilters({ [key]: value || undefined, offset: undefined, claimId: undefined, claimKey: undefined });
  const resetAll = (): Record<string, string | undefined> => {
    const reset: Record<string, undefined> = {
      q: undefined,
      claimId: undefined,
      claimKey: undefined,
      signal: undefined,
      conflict: undefined,
      hasConflict: undefined,
      hideZero: undefined,
      inDecision: undefined,
      transfer: undefined,
      offset: undefined,
    };
    for (const k of FILTER_KEYS) reset[k] = undefined;
    return reset;
  };
  const clearAll = () => {
    parser.reset();
    changeFilters({ ...resetAll(), sort: undefined });
  };
  const applyPreset = (preset: Record<string, string>) => changeFilters({ ...resetAll(), ...preset });
  const interpret = async () => {
    const parsed = await parser.run(q);
    if (parsed) changeFilters({ ...filtersToUrlParams(parsed.filters), transfer: undefined, sliceId: undefined });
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
    (inDecisionFilter !== undefined ? 1 : 0) +
    (transfer ? 1 : 0);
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

  const chip = (
    key: string,
    dim: string,
    value: ReactNode,
    onRemove: () => void,
    editCategory?: FilterCategoryId,
  ) => (
    <span key={key} className={"filter-chip" + (editCategory ? " is-editable" : "")}>
      {editCategory ? (
        <button
          type="button"
          className="chip-edit"
          onClick={() => openFilterMenu(editCategory)}
          title={`Change ${dim} filter`}
        >
          <span className="chip-dim">{dim}:</span> <span className="chip-val">{value}</span>
        </button>
      ) : (
        <>
          <span className="chip-dim">{dim}:</span> {value}
        </>
      )}
      <button
        type="button"
        className="chip-remove"
        onClick={onRemove}
        aria-label={`Remove ${dim} filter`}
        title={`Remove ${dim} filter`}
      >
        <CloseIcon small />
      </button>
    </span>
  );

  const filterSnapshot = useMemo(
    () => ({
      facets: {
        cancer: active.cancer,
        subtype: active.subtype,
        setting: active.setting,
        stage: active.stage,
        rcb: active.rcb,
        drug: active.drug,
        target: active.target,
        payload: active.payload,
        endpoint: active.endpoint,
        claimKind: active.claimKind,
      } satisfies Record<FacetFilterKey, string>,
      signal,
      inDecision: inDecisionFilter,
      hasConflict: hasConflictFilter,
      hideZero,
      transfer: transfer ?? "",
    }),
    [
      active.cancer,
      active.subtype,
      active.setting,
      active.stage,
      active.rcb,
      active.drug,
      active.target,
      active.payload,
      active.endpoint,
      active.claimKind,
      signal,
      inDecisionFilter,
      hasConflictFilter,
      hideZero,
      transfer,
    ],
  );

  const resultsSummary = data && items.length > 0 && (
    <span className="results-count">
      {data.truncated && data.truncationReason === "scan" && !transfer && totalMatched === offset + items.length + 1 ? (
        <>
          {count(pageStart)}–{count(pageEnd)} (more available) · {groups.length}{" "}
          {groups.length === 1 ? "group" : "groups"}
        </>
      ) : (
        <>
          {count(pageStart)}–{count(pageEnd)} of {count(totalMatched)}
          {data.truncated ? "+" : ""} {totalMatched === 1 ? "claim" : "claims"} · {groups.length}{" "}
          {groups.length === 1 ? "group" : "groups"}
        </>
      )}
      {decisionClaimCount > 0 && ` · ${decisionClaimCount} in decision models`}
      {conflictCount > 0 && ` · ${conflictCount} source ${conflictCount === 1 ? "conflict" : "conflicts"}`}
      {openDefeaterClaims > 0 && ` · ${openDefeaterClaims} with open defeaters`}
    </span>
  );
  const truncationNote =
    data?.truncated && "Some matches may be omitted. Narrow the filters for complete results.";

  const isPresetActive = (p: FilterPreset) => Object.entries(p.params).every(([k, v]) => params.get(k) === v);

  const column = (
    <div className="claims-column">
      <div className="claims-heading">
        <h1>Claims viewer</h1>
        <span className="explorer-status">{count(stats.totalClaims)} structured claims</span>
        <TrustLegendButton label="What do trust labels mean?" />
        <a className="ask-link" href={buildUrl("ask", "", { q: q.trim() || undefined })}>
          <SparkleIcon />
          Ask a clinical question
        </a>
      </div>

      {(claimId || claimKey) && (() => {
        const matchedClaim = items.length === 1 ? items[0] : items.find(r => r.claimId === claimId || r.key === claimKey);
        const keySlash = claimKey ? claimKey.indexOf("/") : -1;
        const focusSliceId =
          matchedClaim?.sliceId || active.sliceId || (keySlash > 0 ? claimKey.slice(0, keySlash) : "");
        const focusClaimId =
          matchedClaim?.claimId || claimId || (keySlash > 0 ? claimKey.slice(keySlash + 1) : claimKey);
        return (
          <div className="note-block focus-banner">
            <span>
              Focused on claim <code>{claimKey || claimId}</code>
            </span>
            <div className="line">
              {focusSliceId && focusClaimId && (
                <a
                  className="btn-secondary btn-sm"
                  href={buildHash("slices", focusSliceId, { kind: "claim", claim: focusClaimId })}
                >
                  View in slice graph →
                </a>
              )}
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => changeFilters({ claimId: undefined, claimKey: undefined, offset: undefined })}
              >
                <CloseIcon small /> Show all claims
              </button>
            </div>
          </div>
        );
      })()}

      <section className="claims-toolbar" aria-label="Search and filter controls">
        <div className="toolbar-main">
          <FilterMenu
            open={filterMenuOpen}
            initialCategory={filterCategory}
            facets={facets}
            active={filterSnapshot}
            onClose={() => setFilterMenuOpen(false)}
            onSelectFacet={(key, val) => applyFilter(key, val)}
            onSelectSignal={val => changeFilters({ signal: val || undefined, offset: undefined })}
            onSelectScope={changes => changeFilters(changes)}
            presets={PRESETS}
            onSelectPreset={applyPreset}
            trigger={
              <button
                type="button"
                className={"btn-filter-command" + (activeFilterCount > 0 ? " has-active" : "")}
                aria-expanded={filterMenuOpen}
                aria-haspopup="dialog"
                onClick={() => (filterMenuOpen ? setFilterMenuOpen(false) : openFilterMenu(null))}
              >
                <FiltersIcon />
                <span>Filter{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}</span>
                <kbd className="filter-kbd">F</kbd>
              </button>
            }
          />
          <label className="search-field">
            <SearchIcon />
            <input
              type="search"
              aria-label="Search claims, trials, papers, drugs, targets, payloads or biomarkers"
              placeholder="Search claims, trials, drugs, biomarkers…"
              value={q}
              onChange={e => changeFilters({ q: e.target.value, offset: undefined, claimId: undefined, claimKey: undefined })}
              onKeyDown={e => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void interpret();
                }
              }}
            />
            {q.trim() && (
              <button
                type="button"
                className="search-interpret"
                disabled={parser.loading}
                onClick={() => void interpret()}
                title="Turn this text into structured filters (⌘↵)"
              >
                <SparkleIcon />
                <span>{parser.loading ? "Reading…" : "Interpret"}</span>
              </button>
            )}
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
          <div className="display-toggle" role="group" aria-label="Display mode">
            <button
              type="button"
              className={groupByStudy ? undefined : "is-active"}
              aria-pressed={!groupByStudy}
              onClick={() => setParams({ view: undefined })}
            >
              List
            </button>
            <button
              type="button"
              className={groupByStudy ? "is-active" : undefined}
              aria-pressed={groupByStudy}
              onClick={() => setParams({ view: "study" })}
            >
              By study{data && items.length > 0 && <span className="toggle-count"> ({groups.length})</span>}
            </button>
          </div>
        </div>

        <div className="toolbar-pills">
          {activeFilterCount > 0 ? (
            <div className="active-chips" aria-label="Active filters">
              {activeEntries.map(entry =>
                chip(
                  entry.key,
                  entry.dimLabel,
                  entry.text,
                  () => applyFilter(entry.key, ""),
                  entry.key === "sliceId" ? undefined : (entry.key as FilterCategoryId),
                ),
              )}
              {transfer &&
                chip(
                  "transfer",
                  "Transfer",
                  transferLabel(transfer),
                  () => changeFilters({ transfer: undefined, offset: undefined }),
                  "transfer",
                )}
              {signal &&
                chip(
                  "signal",
                  "Signal",
                  SIGNALS.find(([v]) => v === signal)?.[2] ?? label(signal),
                  () => changeFilters({ signal: undefined, offset: undefined }),
                  "signal",
                )}
              {inDecisionFilter !== undefined &&
                chip(
                  "inDecision",
                  "Decision models",
                  inDecision ? "Only" : "Excluded",
                  () => changeFilters({ inDecision: undefined, offset: undefined }),
                  "scope",
                )}
              {hasConflictFilter !== undefined &&
                chip(
                  "conflict",
                  "Source conflicts",
                  hasConflict ? "Only" : "Excluded",
                  () => changeFilters({ conflict: undefined, hasConflict: undefined, offset: undefined }),
                  "scope",
                )}
              {hideZero &&
                chip(
                  "hideZero",
                  "0-event rows",
                  "Hidden",
                  () => changeFilters({ hideZero: undefined, offset: undefined }),
                  "scope",
                )}
              <button
                type="button"
                className="chip-add-btn"
                onClick={() => openFilterMenu(null)}
                title="Add another filter (F)"
              >
                + Filter
              </button>
            </div>
          ) : (
            <div className="quick-views" role="group" aria-label="Quick views">
              <span className="quick-views-label">Quick views</span>
              {PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className={"preset-pill" + (p.params.transfer ? " is-transfer" : "")}
                  aria-pressed={isPresetActive(p)}
                  onClick={() => applyPreset(p.params)}
                >
                  {p.params.transfer ? <TransferIcon /> : null}
                  {p.title}
                </button>
              ))}
            </div>
          )}
          {hasAnyFilter && (
            <button type="button" className="btn-clear" onClick={clearAll}>
              Clear all
            </button>
          )}
          {resultsSummary}
        </div>

        {parser.result && (
          <div className="interpret-status" role="status">
            <SparkleIcon />
            <span className="interpret-text">
              <strong>Read “{parser.result.query}” as:</strong> {parser.result.explanation}
            </span>
            <span className="interpret-badge" title={parser.result.warning}>
              {sourceBadge(parser.result)}
            </span>
            <a className="interpret-ask" href={buildUrl("ask", "", { q: parser.result.query })}>
              Explore as a question →
            </a>
            <button type="button" className="interpret-dismiss" onClick={parser.reset} aria-label="Dismiss">
              <CloseIcon small />
            </button>
          </div>
        )}
        {parser.error && (
          <p className="interpret-status is-error" role="alert">
            {parser.error}
          </p>
        )}
        {truncationNote && items.length > 0 && <p className="toolbar-note">{truncationNote}</p>}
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
              : transfer
                ? `No claims with ${transfer === "contested" ? "contested" : "typed"} transfer assumptions match these filters. `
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
      {column}
      {current && related && <ArticlePane key={current.article} active={current} annotations={related} />}
    </div>
  );
}
