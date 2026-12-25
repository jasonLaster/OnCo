import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Box,
  Braces,
  ChartNoAxesColumn,
  FileText,
  FlaskConical,
  GitFork,
  Layers,
  MessagesSquare,
  PanelRight,
  Search,
  ShieldQuestion,
} from "lucide-react";
import { api, type ClaimRow, type Stats } from "../api";
import { isDesignDefeater } from "../claimView";
import { object, text } from "../format";
import {
  extractDecisionCitations,
  extractIndirectDecisionCitations,
  findDownstreamClaims,
} from "../sliceGraph";
import {
  atlasKindLabel,
  atlasNodeHref,
  buildCardSelection,
  buildClaimSelection,
  buildDecisionSelection,
  buildEntitySelection,
  buildResultSelection,
  filterByType,
  humanizeAtlas,
  parseAtlasNodeKey,
  pickDefaultSlice,
  resolveAtlasNodeKey,
  type AtlasLabel,
  type AtlasSelection,
} from "./atlasModel";
import { DecisionReport } from "./DecisionReport";
import { buildClientDecisionReport, evaluateCardAgainstFilters } from "./decisionReportModel";
import { EvalTraceDock } from "./EvalTraceDock";
import { isAtlasKeyInTrace, parseGraphTraceParams } from "./evalTraceModel";
import { useSsrFallback } from "./ssr";
import "./atlas.css";

const SIDE_STORAGE_KEY = "onco.atlas.side";

const KIND_ICONS: Record<string, typeof Search> = {
  paper: FileText,
  trial: FlaskConical,
  result: ChartNoAxesColumn,
  claim: MessagesSquare,
  decision: GitFork,
  card: Box,
  defeater: ShieldQuestion,
  assumption: ShieldQuestion,
};

function KindBadge({ type }: { type: string }) {
  const Icon = KIND_ICONS[type] || BookOpen;
  return (
    <span className={"atlas-kind " + type}>
      <Icon size={14} />
      {atlasKindLabel(type)}
    </span>
  );
}

function TypeFilter({
  title,
  total,
  shown,
  types,
  value,
  onChange,
  ariaLabel,
}: {
  title: string;
  total: number;
  shown: number;
  types: readonly [string, number][];
  value: string;
  onChange: (type: string) => void;
  ariaLabel: string;
}) {
  if (types.length < 2) {
    return (
      <>
        {title} <b>{total}</b>
      </>
    );
  }
  return (
    <>
      <label className={value ? "atlas-type-filter active" : "atlas-type-filter"}>
        {title}
        <b>{value ? `${atlasKindLabel(value)} · ${shown}` : total}</b>
        <select aria-label={ariaLabel} value={value} onChange={e => onChange(e.target.value)}>
          <option value="">All types ({total})</option>
          {types.map(([t, n]) => (
            <option key={t} value={t}>
              {atlasKindLabel(t)} ({n})
            </option>
          ))}
        </select>
      </label>
      {value && (
        <button
          type="button"
          className="atlas-type-clear"
          aria-label={"Clear " + ariaLabel}
          onClick={() => onChange("")}
        >
          ×
        </button>
      )}
    </>
  );
}

function roleLabel(i: AtlasLabel): string {
  const rel = i.relation || "";
  if (
    !rel ||
    [
      i.type,
      humanizeAtlas(i.type),
      atlasKindLabel(i.type),
      i.type + "s",
      "Source",
      "From",
      "Model",
      "Cites",
      "Compiled card",
    ].includes(rel)
  ) {
    return "";
  }
  return humanizeAtlas(rel);
}

function formatContext(raw?: string): string {
  if (!raw) return "";
  return humanizeAtlas(raw.replace(/\b(intention[- ]to[- ]treat|itt)\b/gi, "ITT"));
}

function resultIdentity(i: AtlasLabel, items: AtlasLabel[]): string {
  if (
    !i.study ||
    !items.some(l => l.key !== i.key && l.study === i.study && l.title === i.title)
  ) {
    return i.study || "";
  }
  if (
    items.some(
      l => l.key !== i.key && l.study === i.study && l.cohort === i.cohort && l.title === i.title,
    )
  ) {
    return [i.study, i.year].filter(Boolean).join(" · ");
  }
  return [i.study, i.year, i.cohort ? humanizeAtlas(i.cohort) : ""].filter(Boolean).join(" · ");
}

function AtlasWires({
  nodeKey,
  viewKey,
  litRecordKey,
}: {
  nodeKey: string;
  viewKey: string;
  litRecordKey?: string | null;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<{ d: string; relation?: string; opacity: number; record?: string }[]>([]);

  useLayoutEffect(() => {
    const svg = ref.current;
    const el = svg?.parentElement;
    if (!el || typeof window === "undefined") return;
    const stacks = Array.from(el.querySelectorAll<HTMLElement>(".atlas-stack-scroll"));
    const middleBody = el.querySelector<HTMLElement>(".atlas-middle-body");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 701px)");

    type StackMetrics = {
      el: HTMLElement;
      top: number;
      height: number;
      max: number;
    };

    let rafId = 0;
    let measureRafId = 0;
    let paint = () => {};
    const measure = () => {
      const centerEl = el.querySelector(".center");
      if (!centerEl) return;
      const box = el.getBoundingClientRect();
      const center = centerEl.getBoundingClientRect();

      const stackMap = new Map<HTMLElement, StackMetrics>();
      for (const stackEl of stacks) {
        const sr = stackEl.getBoundingClientRect();
        const height = stackEl.clientHeight;
        stackMap.set(stackEl, {
          el: stackEl,
          top: sr.top - box.top,
          height,
          max: Math.max(0, stackEl.scrollHeight - height),
        });
      }

      const nodes = Array.from(el.querySelectorAll<HTMLElement>(".atlas-stack .atlas-node"), node => {
        const link = node.parentElement!;
        const r = link.getBoundingClientRect();
        const left = r.left < center.left;
        const parentStack = link.parentElement ? stackMap.get(link.parentElement) ?? null : null;
        return {
          node,
          parentStack,
          x: (left ? r.right : r.left) - box.left,
          base: r.top + r.height / 2 - box.top + (parentStack ? parentStack.el.scrollTop : 0),
          u: (left ? center.left : center.right) - box.left,
          v: center.top + center.height / 2 - box.top,
        };
      });

      paint = () => {
        const scrollOffsets = new Map<HTMLElement, number>();
        for (const s of stackMap.values()) {
          scrollOffsets.set(s.el, s.el.scrollTop);
        }
        for (const s of stackMap.values()) {
          const offset = scrollOffsets.get(s.el) ?? 0;
          s.el.style.setProperty("--fade-top", `${Math.min(20, offset)}px`);
          s.el.style.setProperty("--fade-bottom", `${Math.min(20, Math.max(0, s.max - offset))}px`);
        }

        const next: { d: string; relation?: string; opacity: number; record?: string }[] = [];
        for (const { node, parentStack, x, base, u, v } of nodes) {
          const offset = parentStack ? (scrollOffsets.get(parentStack.el) ?? 0) : 0;
          const y = base - offset;
          let opacity = 1;
          if (parentStack && desktop.matches && parentStack.height > 0) {
            const { top, height, max } = parentStack;
            const band = Math.min(110, height * 0.2);
            const topEdge = y - top;
            const bottomEdge = top + height - y;
            const edge = Math.min(topEdge, bottomEdge);
            if (edge < -band) {
              node.style.setProperty("--depth", "1");
              continue;
            }
            const depth =
              reduced.matches || band <= 0 || max <= 0
                ? 0
                : Math.max(
                    0,
                    Math.min(1, (band - topEdge) / band, offset / band),
                    Math.min(1, (band - bottomEdge) / band, (max - offset) / band),
                  );
            node.style.setProperty("--depth", String(depth * depth));
            if (edge <= 0) continue;
            const topClip = offset > 1 ? Math.min(1, Math.max(0, topEdge / 36)) : 1;
            const bottomClip = max - offset > 1 ? Math.min(1, Math.max(0, bottomEdge / 36)) : 1;
            opacity = (1 - 0.65 * depth * depth) * (reduced.matches ? 1 : Math.min(topClip, bottomClip));
          } else {
            node.style.setProperty("--depth", "0");
          }
          const m = (x + u) / 2;
          next.push({
            d: `M${x} ${y} C${m} ${y} ${m} ${v} ${u} ${v}`,
            relation: node.dataset.relation,
            record: node.dataset.record,
            opacity: Math.max(0, Math.min(1, opacity)),
          });
        }
        setPaths(next);
      };
      paint();
    };

    const schedulePaint = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        paint();
      });
    };

    const scheduleMeasure = () => {
      if (measureRafId) return;
      measureRafId = window.requestAnimationFrame(() => {
        measureRafId = 0;
        measure();
      });
    };

    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (observer) {
      observer.observe(el);
      for (const stackEl of stacks) observer.observe(stackEl);
      if (middleBody) observer.observe(middleBody);
      el.querySelectorAll(".atlas-node").forEach(e => observer.observe(e));
    }
    for (const stackEl of stacks) {
      stackEl.addEventListener("scroll", schedulePaint, { passive: true });
    }
    middleBody?.addEventListener("scroll", scheduleMeasure, { passive: true });
    reduced.addEventListener("change", schedulePaint);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (measureRafId) window.cancelAnimationFrame(measureRafId);
      observer?.disconnect();
      for (const stackEl of stacks) {
        stackEl.removeEventListener("scroll", schedulePaint);
      }
      middleBody?.removeEventListener("scroll", scheduleMeasure);
      reduced.removeEventListener("change", schedulePaint);
    };
  }, [nodeKey, viewKey]);

  return (
    <svg className="atlas-wires" ref={ref} aria-hidden="true">
      {paths.map((p, k) => {
        const isLit = Boolean(litRecordKey && p.record && (p.record === litRecordKey || p.record.endsWith("/" + litRecordKey)));
        return (
          <path
            key={k}
            d={p.d}
            opacity={isLit ? 1 : p.opacity}
            data-relation={p.relation}
            className={isLit ? "is-lit" : undefined}
          />
        );
      })}
    </svg>
  );
}

export function AtlasBranch({
  items,
  side,
  position,
  local,
  type,
  chooseType,
  filter,
  chooseFilter,
  params,
  litRecordKey,
  traceRecordIds,
}: {
  items: AtlasLabel[];
  side: string;
  position: "left" | "right";
  local: boolean;
  type: string;
  chooseType: (s: string) => void;
  filter: string;
  chooseFilter: (s: string) => void;
  params: URLSearchParams;
  litRecordKey?: string | null;
  traceRecordIds?: Set<string>;
}) {
  const [types, activeType, typed] = filterByType(items, type);
  const endpoints = Array.from(new Set(typed.filter(i => i.type === "result").map(i => i.title)));
  const activeFilter = endpoints.includes(filter) ? filter : "";
  const visible = activeFilter ? typed.filter(i => i.title === activeFilter) : typed;

  return (
    <section className={`atlas-branch atlas-branch-${position}`}>
      <div className="atlas-branch-head">
        <div className="atlas-caption">
          <TypeFilter
            title={side}
            total={items.length}
            shown={typed.length}
            types={types}
            value={activeType}
            onChange={chooseType}
            ariaLabel={side + " type"}
          />
        </div>

        {endpoints.length > 1 && typed.length > 4 && (
          <select
            className="atlas-outcome-filter"
            aria-label={"Filter " + side + " outcomes"}
            value={activeFilter}
            onChange={e => chooseFilter(e.target.value)}
          >
            <option value="">All outcomes</option>
            {endpoints.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        )}
      </div>

      <div
        key={side + ":" + activeType + ":" + activeFilter + ":" + items.length}
        className="atlas-stack atlas-stack-scroll"
        data-branch-side={position}
        role="region"
        aria-label={side}
        tabIndex={0}
      >
        {visible.map(i => {
          const isDefeater = i.type === "defeater";
          const href = isDefeater ? atlasNodeHref(i.key.split("#")[0]!, params) : atlasNodeHref(i.key, params);
          const isLit = Boolean(
            litRecordKey && (i.key === litRecordKey || i.key.endsWith("/" + litRecordKey)),
          );
          const inTrace = Boolean(traceRecordIds && isAtlasKeyInTrace(i.key, traceRecordIds, i.pmid));
          return (
            <a key={i.key + ":" + (i.relation || "")} href={href} title={i.detail || i.title}>
              <div
                className={"atlas-node" + (isLit ? " is-lit" : "") + (inTrace ? " is-trace-hit" : "")}
                data-record={i.key}
                data-relation={i.relation}
              >
                <div>
                  <KindBadge type={i.type} />
                  {inTrace && <span className="atlas-trace-pill">In trace</span>}
                  <small>{local && i.type === "result" ? i.value : roleLabel(i) || i.value}</small>
                </div>
                <strong>{local ? i.title : resultIdentity(i, items) || i.title}</strong>
                {i.study ? (
                  <span>
                    {local ? (
                      formatContext(i.context)
                    ) : (
                      <>
                        {i.title}
                        {i.value ? ` · ${i.value}` : ""}
                      </>
                    )}
                  </span>
                ) : i.detail ? (
                  <span>{i.detail}</span>
                ) : null}
              </div>
            </a>
          );
        })}

        {!visible.length && (
          <span className="atlas-quiet">
            {side === "References" || side === "Option inputs" ? "No linked sources" : "No additional backlinks"}
          </span>
        )}
      </div>
    </section>
  );
}

function AtlasLinksList({
  title,
  list,
  params,
}: {
  title: string;
  list: AtlasLabel[];
  params: URLSearchParams;
}) {
  const [max, setMax] = useState(6);
  const [type, setType] = useState("");
  if (!list.length) return null;
  const [types, activeType, visible] = filterByType(list, type);

  return (
    <section className="atlas-links">
      <h3>
        <TypeFilter
          title={title}
          total={list.length}
          shown={visible.length}
          types={types}
          value={activeType}
          onChange={next => {
            setType(next);
            setMax(6);
          }}
          ariaLabel={title + " list type"}
        />
      </h3>
      {visible.slice(0, max).map(i => {
        const href =
          i.type === "defeater" ? atlasNodeHref(i.key.split("#")[0]!, params) : atlasNodeHref(i.key, params);
        return (
          <a key={i.key + ":" + (i.relation || "")} href={href} title={i.detail || i.title}>
            <span>
              {i.study && title === "References" ? resultIdentity(i, list) || i.title : i.title}
              <small data-relation={i.relation}>
                {i.type === "result"
                  ? title === "References"
                    ? i.title
                    : formatContext(i.context) || i.title
                  : atlasKindLabel(i.type)}
                {roleLabel(i) ? " · " + roleLabel(i) : ""}
              </small>
            </span>
            {i.value && <em>{i.value}</em>}
            <ArrowRight size={13} />
          </a>
        );
      })}
      {visible.length > max && (
        <button type="button" className="atlas-more-btn" onClick={() => setMax(max + 12)}>
          Show more ({visible.length - max} remaining)
        </button>
      )}
    </section>
  );
}

const JSON_HINTS: Record<string, string> = {
  estimate: "Point estimate reported for this comparison.",
  confidenceInterval: "Interval around the estimate at the reported confidence level.",
  cohort: "Group of participants included in this analysis.",
  evidence: "Paper results and how they relate to the claim.",
  source: "Verbatim excerpt and location recorded for this result.",
  premises: "Other claims used to derive this one.",
  assumptions: "Conditions the inference depends on.",
  direction: "Whether this result supports or disputes the claim.",
  situation: "Population and treatment setting for this claim.",
  referenceGroup: "Comparator arm for the reported effect.",
  endpoint: "Outcome measured in the study.",
  intervention: "Treatment or strategy being evaluated.",
};

function SyntaxJson({ data }: { data: unknown }) {
  const source = JSON.stringify(data, null, 2);
  const parts: ReactNode[] = [];
  let offset = 0;
  const tokens = /"(?:[^"\\]|\\.)*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g;
  for (const match of source.matchAll(tokens)) {
    const start = match.index!;
    const token = match[0];
    parts.push(source.slice(offset, start));
    offset = start + token.length;
    const field = token.slice(1, -1);
    parts.push(
      source[offset] === ":" ? (
        <b
          key={start}
          title={
            JSON_HINTS[field] ||
            humanizeAtlas(field.replace(/[A-Z]/g, v => " " + v.toLowerCase()))
          }
        >
          {token}
        </b>
      ) : (
        <span key={start} className={token.startsWith('"') ? "string" : "number"}>
          {token}
        </span>
      ),
    );
  }
  return (
    <pre className="atlas-json">
      {parts}
      {source.slice(offset)}
    </pre>
  );
}

function ClaimReferencesGrouped({
  selection,
  params,
}: {
  selection: AtlasSelection;
  params: URLSearchParams;
}) {
  const groups = new Map<string, AtlasLabel[]>();
  for (const link of selection.left) {
    const name =
      link.relation === "Premise"
        ? "Premises"
        : link.type === "result"
          ? link.title
          : atlasKindLabel(link.type);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(link);
  }
  if (!selection.left.length) return null;

  return (
    <section className="atlas-links">
      <h3>
        References <b>{selection.left.length}</b>
      </h3>
      {[...groups].map(([name, links]) => (
        <div key={name} className="atlas-cs-group">
          <h4>{name}</h4>
          {links.map(l => (
            <div key={l.key} className="atlas-cs-row">
              <a href={atlasNodeHref(l.key, params)}>
                <span>{l.type === "result" ? l.study || l.title : l.title}</span>
                {l.value && <strong>{l.value}</strong>}
              </a>
              {l.type === "result" && (l.relation || l.context) && (
                <small>{[l.relation, formatContext(l.context)].filter(Boolean).join(" · ")}</small>
              )}
              {l.type !== "result" && l.detail && <small>{l.detail}</small>}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

function DecisionOptionsInspector({
  selection,
  optionId,
  onPickOption,
  params,
}: {
  selection: AtlasSelection;
  optionId: string;
  onPickOption: (id: string) => void;
  params: URLSearchParams;
}) {
  const options = Array.isArray(selection.body?.options) ? selection.body.options.map(object) : [];
  if (!options.length) return null;

  return (
    <div>
      {options.map(opt => {
        const id = text(opt.id);
        const optLabel = text(opt.label) || humanizeAtlas(id);
        const isOpen = optionId === id;
        const groups: [string, unknown][] = [
          ["For", opt.argumentsFor],
          ["Against", opt.argumentsAgainst],
          ["Uncertain", opt.uncertainties],
        ];
        return (
          <details key={id} className="atlas-details" open={isOpen}>
            <summary
              onClick={e => {
                e.preventDefault();
                onPickOption(isOpen ? "" : id);
              }}
            >
              {optLabel}
            </summary>
            {groups.map(([grpLabel, rawArgs]) => {
              const list = Array.isArray(rawArgs) ? rawArgs : [];
              if (!list.length) return null;
              return (
                <div key={grpLabel} className="atlas-opt-group">
                  <h4>{grpLabel}</h4>
                  {list.map((rawArg, idx) => {
                    const argObj = typeof rawArg === "string" ? { claim: rawArg, summary: "" } : object(rawArg);
                    const cId = text(argObj.claim);
                    const matched = selection.left.find(
                      l => l.key === `claim:${selection.sliceId}/${cId}` || l.key.endsWith("/" + cId),
                    );
                    if (matched) {
                      return (
                        <a key={matched.key + idx} href={atlasNodeHref(matched.key, params)}>
                          <span>{text(argObj.summary) || matched.title}</span>
                          <ArrowRight size={13} />
                        </a>
                      );
                    }
                    return <p key={cId || idx}>{text(argObj.summary) || humanizeAtlas(cId)}</p>;
                  })}
                </div>
              );
            })}
          </details>
        );
      })}
    </div>
  );
}

function AtlasFinder({
  params,
  onNavigate,
}: {
  params: URLSearchParams;
  onNavigate: (href: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = term.trim();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === "Escape" && document.activeElement === inputRef.current) {
        inputRef.current?.blur();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const entityHits = useQuery(
    api.searchEntities,
    open && trimmed.length >= 2 ? { q: trimmed, limit: 8 } : "skip",
  );
  const claimHits = useQuery(
    api.searchClaims,
    open && trimmed.length >= 2 ? { q: trimmed, limit: 6 } : "skip",
  );

  const entities = entityHits?.items ?? [];
  const claims = claimHits?.items ?? [];

  return (
    <div
      className="atlas-finder"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Search size={16} />
      <input
        ref={inputRef}
        type="search"
        aria-label="Search graph nodes"
        value={term}
        onFocus={() => setOpen(true)}
        onChange={e => setTerm(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") {
            const firstHref = entities[0]
              ? atlasNodeHref(`entity:${entities[0].entityId}`, params)
              : claims[0]
                ? atlasNodeHref(`claim:${claims[0].key}`, params)
                : "";
            if (firstHref) {
              e.preventDefault();
              setOpen(false);
              onNavigate(firstHref);
            }
          }
        }}
        placeholder="Search trials, papers, drugs, claims…"
      />
      <kbd>⌘K</kbd>

      {open && trimmed.length >= 2 && (
        <div className="atlas-matches" role="listbox" aria-label="Search matches">
          {entities.length > 0 && (
            <>
              <div className="atlas-matches-group">Entities</div>
              {entities.map(ent => (
                <a
                  key={ent.entityId}
                  href={atlasNodeHref(`entity:${ent.entityId}`, params)}
                  onClick={() => setOpen(false)}
                >
                  <KindBadge type={ent.kind} />
                  <span>{ent.name}</span>
                </a>
              ))}
            </>
          )}
          {claims.length > 0 && (
            <>
              <div className="atlas-matches-group">Claims</div>
              {claims.map(c => (
                <a
                  key={c.key}
                  href={atlasNodeHref(`claim:${c.key}`, params)}
                  onClick={() => setOpen(false)}
                >
                  <KindBadge type="claim" />
                  <span>{c.statement}</span>
                </a>
              ))}
            </>
          )}
          {entityHits !== undefined && claimHits !== undefined && !entities.length && !claims.length && (
            <div className="atlas-matches-empty">No matching trials, papers, entities, or claims.</div>
          )}
          {(entityHits === undefined || claimHits === undefined) && (
            <div className="atlas-matches-empty">Searching live index…</div>
          )}
        </div>
      )}
    </div>
  );
}

function SidebarDivider({ onResize }: { onResize: (px: number) => void }) {
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);

  const clampApply = (raw: number) => {
    const min = 310;
    const max = typeof window !== "undefined" ? Math.max(min, window.innerWidth - 580) : 560;
    onResize(Math.min(max, Math.max(min, Math.round(raw))));
  };

  return (
    <div
      className="atlas-divider"
      role="separator"
      tabIndex={0}
      aria-label="Resize inspector sidebar"
      aria-orientation="vertical"
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.preventDefault();
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        dragRef.current = { startX: e.clientX, startW: el.parentElement?.clientWidth || 400 };
      }}
      onPointerMove={e => {
        if (!dragRef.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        clampApply(dragRef.current.startW + (dragRef.current.startX - e.clientX));
      }}
      onLostPointerCapture={() => {
        dragRef.current = null;
      }}
      onDoubleClick={() => {
        if (typeof window !== "undefined") clampApply(window.innerWidth * 0.31);
      }}
      onKeyDown={e => {
        const diff = e.key === "ArrowLeft" ? 24 : e.key === "ArrowRight" ? -24 : 0;
        if (!diff) return;
        e.preventDefault();
        clampApply((e.currentTarget.parentElement?.clientWidth || 400) + diff);
      }}
    />
  );
}

export function AtlasGraphView({
  stats,
  routeSliceId,
  params,
  onNavigate,
}: {
  stats: Stats;
  routeSliceId: string;
  params: URLSearchParams;
  onNavigate: (dest: string, replace?: boolean) => void;
}) {
  const [sideWidth, setSideWidth] = useState<number | undefined>(() => {
    if (typeof window === "undefined") return undefined;
    try {
      const v = Number(localStorage.getItem(SIDE_STORAGE_KEY));
      return Number.isFinite(v) && v >= 300 ? v : undefined;
    } catch {
      return undefined;
    }
  });

  const handleResize = (px: number) => {
    setSideWidth(px);
    try {
      localStorage.setItem(SIDE_STORAGE_KEY, String(px));
    } catch {
      /* ignore */
    }
  };

  const [situationAnswers, setSituationAnswers] = useState<Record<string, string>>({});
  const [litClaimId, setLitClaimId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<"report" | "graph">("report");
  const traceParams = useMemo(() => parseGraphTraceParams(params), [params]);
  const [traceRecordIds, setTraceRecordIds] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!traceParams) setTraceRecordIds(new Set());
  }, [traceParams]);

  const slices = useMemo(
    () =>
      [...stats.slices].sort(
        (a, b) =>
          Number(b.decisions > 0) - Number(a.decisions > 0) ||
          b.claims - a.claims ||
          a.id.localeCompare(b.id),
      ),
    [stats.slices],
  );
  const defaultSlice = pickDefaultSlice(slices, routeSliceId);
  const explicitKey = resolveAtlasNodeKey(routeSliceId, params);
  const parsedExplicit = explicitKey ? parseAtlasNodeKey(explicitKey, defaultSlice?.id || "") : null;

  // When no explicit node is given, prefer the slice's primary decision model (opening the Decision Report),
  // falling back to a focal claim only if the slice has no decision model.
  const defaultSliceHasDecision = Boolean(!parsedExplicit && defaultSlice && defaultSlice.decisions > 0);
  const defaultSliceDecisionsArgs = defaultSliceHasDecision
    ? { sliceId: defaultSlice!.id, kind: "decision-model", limit: 150 }
    : ("skip" as const);
  const liveDefaultSliceDecisions = useQuery(api.getSlice, defaultSliceDecisionsArgs);
  const defaultSliceDecisions = useSsrFallback(liveDefaultSliceDecisions, "getSlice", defaultSliceDecisionsArgs);

  const defaultDecisionRow = useMemo(() => {
    const list = defaultSliceDecisions?.sections["decision-model"] ?? [];
    if (!list.length) return undefined;
    if (defaultSlice?.id === "tnbc-residual") {
      return list.find(r => text(r.body?.id) === "tnbc-residual-adjuvant-decision") ?? list[0];
    }
    return list[0];
  }, [defaultSliceDecisions, defaultSlice?.id]);

  const defaultSliceClaimsArgs =
    !parsedExplicit && defaultSlice && !defaultSliceHasDecision
      ? { sliceId: defaultSlice.id, sort: "priority" as const, limit: 20 }
      : ("skip" as const);
  const liveDefaultSliceClaims = useQuery(api.searchClaims, defaultSliceClaimsArgs);
  const defaultSliceClaims = useSsrFallback(liveDefaultSliceClaims, "searchClaims", defaultSliceClaimsArgs);

  const defaultClaim = useMemo(() => {
    const list = defaultSliceClaims?.items ?? [];
    return list.find(c => c.evidenceItems.length > 0 && c.decisions.length > 0) ?? list[0];
  }, [defaultSliceClaims]);

  const parsed = useMemo(() => {
    if (parsedExplicit) return parsedExplicit;
    if (defaultDecisionRow && defaultSlice) {
      const decId = text(defaultDecisionRow.body?.id) || defaultDecisionRow.key.split("/").pop() || defaultDecisionRow.key;
      return parseAtlasNodeKey(`decision:${defaultSlice.id}/${decId}`);
    }
    if (defaultClaim) return parseAtlasNodeKey(`claim:${defaultClaim.key}`);
    return null;
  }, [parsedExplicit, defaultDecisionRow, defaultSlice, defaultClaim]);

  // --- Claim queries ---
  const isClaim = parsed?.kind === "claim";
  const isCard = parsed?.kind === "card";
  const isDecision = parsed?.kind === "decision";
  const isDecisionOrCard = isDecision || isCard;

  const claimLookupArgs = isClaim
    ? parsed.sliceId && parsed.claimId
      ? { claimKey: `${parsed.sliceId}/${parsed.claimId}`, limit: 1 }
      : { claimId: parsed.claimId || parsed.id, limit: 1 }
    : ("skip" as const);
  const liveClaimLookup = useQuery(api.searchClaims, claimLookupArgs);
  const claimLookup = useSsrFallback(liveClaimLookup, "searchClaims", claimLookupArgs);

  const focusedClaim: ClaimRow | undefined = isClaim
    ? claimLookup?.items?.[0] ?? (defaultClaim && parsed?.id === defaultClaim.key ? defaultClaim : undefined)
    : undefined;

  const activeSliceId =
    focusedClaim?.sliceId ||
    (isDecisionOrCard ? parsed?.sliceId : undefined) ||
    defaultSlice?.id ||
    "";

  const claimDownArgs =
    isClaim && focusedClaim
      ? { sliceId: focusedClaim.sliceId, q: focusedClaim.claimId, limit: 50 }
      : ("skip" as const);
  const liveClaimDown = useQuery(api.searchClaims, claimDownArgs);
  const claimDown = useSsrFallback(liveClaimDown, "searchClaims", claimDownArgs);

  const sliceDecisionsArgs =
    (isClaim && focusedClaim) || (isDecisionOrCard && activeSliceId)
      ? { sliceId: isClaim && focusedClaim ? focusedClaim.sliceId : activeSliceId, kind: "decision-model", limit: 150 }
      : ("skip" as const);
  const liveSliceDecisions = useQuery(api.getSlice, sliceDecisionsArgs);
  const sliceDecisions = useSsrFallback(liveSliceDecisions, "getSlice", sliceDecisionsArgs);

  // --- Decision & Card claims query ---
  const decisionSliceClaimsArgs =
    isDecisionOrCard && activeSliceId
      ? { sliceId: activeSliceId, sort: "priority" as const, limit: 120 }
      : ("skip" as const);
  const liveDecisionSliceClaims = useQuery(api.searchClaims, decisionSliceClaimsArgs);
  const decisionSliceClaims = useSsrFallback(liveDecisionSliceClaims, "searchClaims", decisionSliceClaimsArgs);

  // Reset situation filter when switching to a different decision model.
  const activeDecisionId = isDecisionOrCard ? parsed?.decisionId || "" : "";
  useEffect(() => {
    setSituationAnswers({});
    setLitClaimId(null);
  }, [activeDecisionId]);

  // --- Entity queries ---
  const isEntity = parsed?.kind === "entity";
  const entityArgs = isEntity ? { entityId: parsed.id } : ("skip" as const);
  const liveEntity = useQuery(api.getEntity, entityArgs);
  const entityDetail = useSsrFallback(liveEntity, "getEntity", entityArgs);

  const entityPaperResultsArgs =
    isEntity && entityDetail?.entity.kind === "paper" && entityDetail.entity.pmid
      ? { pmid: entityDetail.entity.pmid, onlyConflicts: false, limit: 200 }
      : ("skip" as const);
  const liveEntityPaperResults = useQuery(api.getPaperResults, entityPaperResultsArgs);
  const entityPaperResults = useSsrFallback(liveEntityPaperResults, "getPaperResults", entityPaperResultsArgs);

  const entityClaimsArgs = useMemo(() => {
    if (!isEntity || !entityDetail) return "skip" as const;
    const e = entityDetail.entity;
    if (e.kind === "paper" && e.pmid) return { pmid: e.pmid, limit: 40 };
    if (e.kind === "drug") return { drug: e.entityId, limit: 40 };
    if (e.kind === "target") return { target: e.entityId, limit: 40 };
    if (e.kind === "cancer") return { cancer: e.entityId, limit: 40 };
    if (e.kind === "trial" && entityDetail.linkedPmids.length) {
      return { pmids: entityDetail.linkedPmids.slice(0, 10), limit: 40 };
    }
    return "skip" as const;
  }, [isEntity, entityDetail]);
  const liveEntityClaims = useQuery(api.searchClaims, entityClaimsArgs);
  const entityClaims = useSsrFallback(liveEntityClaims, "searchClaims", entityClaimsArgs);

  // --- Paper result queries ---
  const isResult = parsed?.kind === "result";
  const resultRevArgs = isResult ? { kind: "paper-result", key: parsed.id } : ("skip" as const);
  const liveResultRev = useQuery(api.getRevisionHistory, resultRevArgs);
  const resultRev = useSsrFallback(liveResultRev, "getRevisionHistory", resultRevArgs);

  const resultPmid = isResult
    ? text(resultRev?.body?.pmid) || parsed.id.split("/")[0] || ""
    : "";
  const resultPaperArgs = isResult && resultPmid ? { entityId: resultPmid } : ("skip" as const);
  const liveResultPaper = useQuery(api.getEntity, resultPaperArgs);
  const resultPaper = useSsrFallback(liveResultPaper, "getEntity", resultPaperArgs);

  const resultSiblingsArgs =
    isResult && resultPmid ? { pmid: resultPmid, onlyConflicts: false, limit: 150 } : ("skip" as const);
  const liveResultSiblings = useQuery(api.getPaperResults, resultSiblingsArgs);
  const resultSiblings = useSsrFallback(liveResultSiblings, "getPaperResults", resultSiblingsArgs);

  const resultClaimsArgs = isResult && resultPmid ? { pmid: resultPmid, limit: 40 } : ("skip" as const);
  const liveResultClaims = useQuery(api.searchClaims, resultClaimsArgs);
  const resultClaims = useSsrFallback(liveResultClaims, "searchClaims", resultClaimsArgs);

  // --- Synthesize active Decision Report (for decision & card nodes) ---
  const activeDecisionRow = useMemo(() => {
    if (!parsed || !isDecisionOrCard) return null;
    const decisionRows =
      sliceDecisions?.sections["decision-model"] ??
      defaultSliceDecisions?.sections["decision-model"] ??
      [];
    const targetId = parsed.decisionId || parsed.id;
    return (
      decisionRows.find(
        r => r.key === parsed.id || r.key.endsWith("/" + targetId) || text(r.body?.id) === targetId,
      ) ?? decisionRows[0] ?? null
    );
  }, [parsed, isDecisionOrCard, sliceDecisions, defaultSliceDecisions]);

  // --- Live Convex Decision Report (prefers server-compiled GRADE + downgrades + trials; instant client fallback) ---
  const resolvedDecisionId =
    (activeDecisionRow && text(activeDecisionRow.body?.id)) ||
    (isDecisionOrCard ? parsed?.decisionId || parsed?.id || "" : "");
  const serverReportArgs =
    isDecisionOrCard && resolvedDecisionId
      ? { decisionId: resolvedDecisionId }
      : isDecisionOrCard && activeSliceId
        ? { sliceId: activeSliceId }
        : ("skip" as const);
  const liveServerReport = useQuery(api.getDecisionReport, serverReportArgs);
  const serverReport = useSsrFallback(liveServerReport, "getDecisionReport", serverReportArgs);

  const clientDecisionReport = useMemo(() => {
    if (!activeDecisionRow || !activeSliceId) return null;
    return buildClientDecisionReport(activeDecisionRow, activeSliceId, decisionSliceClaims?.items ?? []);
  }, [activeDecisionRow, activeSliceId, decisionSliceClaims]);

  const decisionReport = serverReport ?? clientDecisionReport;

  const activeFilteredOptionIds = useMemo(() => {
    if (!decisionReport) return undefined;
    const hasFilter = Object.values(situationAnswers).some(Boolean);
    if (!hasFilter) return undefined;
    const kept = new Set<string>();
    for (const c of decisionReport.cards) {
      if (
        evaluateCardAgainstFilters(
          c,
          decisionReport.questions,
          situationAnswers,
          decisionReport.situation,
          decisionReport.cancerParents,
        ) !== "ineligible"
      ) {
        kept.add(c.optionId);
      }
    }
    return kept;
  }, [decisionReport, situationAnswers]);

  // --- Build unified AtlasSelection ---
  const selection: AtlasSelection | null = useMemo(() => {
    if (!parsed) return null;
    if (parsed.kind === "claim") {
      if (!focusedClaim) return null;
      const downstream = findDownstreamClaims(claimDown?.items ?? [], focusedClaim.claimId);
      const decisionRows = sliceDecisions?.sections["decision-model"] ?? [];
      const direct = extractDecisionCitations(decisionRows, focusedClaim.claimId);
      const indirect = extractIndirectDecisionCitations(decisionRows, downstream);
      return buildClaimSelection(focusedClaim, downstream, direct, indirect);
    }
    if (parsed.kind === "decision") {
      if (!activeDecisionRow) return null;
      return buildDecisionSelection(
        activeDecisionRow,
        activeSliceId,
        decisionSliceClaims?.items ?? [],
        decisionReport,
        activeFilteredOptionIds,
      );
    }
    if (parsed.kind === "card") {
      if (!decisionReport) return null;
      const card =
        decisionReport.cards.find(c => c.optionId === parsed.optionId) ?? decisionReport.cards[0];
      if (!card) return null;
      return buildCardSelection(decisionReport, card, decisionSliceClaims?.items ?? []);
    }
    if (parsed.kind === "entity") {
      if (!entityDetail) return null;
      return buildEntitySelection(entityDetail, entityClaims?.items ?? [], entityPaperResults?.rows);
    }
    if (parsed.kind === "result") {
      if (!resultRev?.body) return null;
      const citing = (resultClaims?.items ?? []).filter(
        c =>
          c.evidenceKey === parsed.id ||
          c.evidenceItems.some(ev => ev.key === parsed.id || ev.resultId === parsed.id),
      );
      return buildResultSelection(
        parsed.id,
        resultRev.body,
        resultPaper,
        citing,
        resultSiblings?.rows ?? [],
      );
    }
    return null;
  }, [
    parsed,
    focusedClaim,
    claimDown,
    sliceDecisions,
    activeDecisionRow,
    activeSliceId,
    decisionSliceClaims,
    decisionReport,
    activeFilteredOptionIds,
    entityDetail,
    entityClaims,
    entityPaperResults,
    resultRev,
    resultPaper,
    resultClaims,
    resultSiblings,
  ]);

  const loading =
    (!parsed && (defaultSliceHasDecision ? defaultSliceDecisions === undefined : defaultSliceClaims === undefined)) ||
    (isClaim && claimLookup === undefined && !focusedClaim) ||
    (isDecisionOrCard && sliceDecisions === undefined && defaultSliceDecisions === undefined) ||
    (isEntity && entityDetail === undefined) ||
    (isResult && resultRev === undefined);

  const updateParam = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    if (selection && !next.get("node")) next.set("node", selection.label.key);
    for (const [k, v] of Object.entries(changes)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    onNavigate(qs ? `/graph?${qs}` : "/graph", true);
  };

  const optionId = params.get("option") || "";
  const selectedOption =
    selection?.label.type === "decision" && optionId && Array.isArray(selection.body?.options)
      ? selection.body.options.map(object).find(o => text(o.id) === optionId)
      : undefined;

  const leftItems: AtlasLabel[] = useMemo(() => {
    if (!selection) return [];
    if (!selectedOption) return selection.left;
    const fields: [string, string][] = [
      ["argumentsFor", "For"],
      ["argumentsAgainst", "Against"],
      ["uncertainties", "Uncertain"],
    ];
    const items: AtlasLabel[] = [];
    for (const [field, rel] of fields) {
      const list = Array.isArray(selectedOption[field]) ? selectedOption[field] : [];
      for (const rawArg of list) {
        const argObj = typeof rawArg === "string" ? { claim: rawArg, summary: "" } : object(rawArg);
        const cId = text(argObj.claim);
        const link = selection.left.find(
          l => l.key === `claim:${selection.sliceId}/${cId}` || l.key.endsWith("/" + cId),
        );
        if (link) {
          items.push({
            ...link,
            relation: rel,
            title: text(argObj.summary) || link.title,
          });
        }
      }
    }
    return items;
  }, [selection, selectedOption]);

  const activeTab = params.get("tab") || "";
  const isJsonTab = activeTab === "json";
  const isEvidenceTab = activeTab === "evidence";
  const hasDecisionReport = Boolean(decisionReport && (selection?.label.type === "decision" || selection?.label.type === "card"));
  const selectedCardOptionId =
    selection?.label.type === "card" ? parsed?.optionId || optionId || null : optionId || null;

  const viewKey = [
    selection?.label.key,
    params.get("before"),
    params.get("beforeType"),
    params.get("beforeFilter"),
    params.get("after"),
    params.get("afterType"),
    params.get("afterFilter"),
    optionId,
    JSON.stringify(situationAnswers),
    leftItems.length,
    selection?.right.length,
  ].join("|");

  const style = sideWidth ? ({ "--atlas-side": `${sideWidth}px` } as CSSProperties) : undefined;
  const openDefeaters =
    selection?.claimRow?.defeaters.filter(d => d.status === "open" && !isDesignDefeater(d)) ?? [];
  const body = selection?.body ?? {};
  const bPmid = text(body.pmid) || selection?.pmid || "";
  const bNct = text(body.nct) || text(body.nctId) || selection?.entityDetail?.entity.nctId || "";
  const bPhase = text(body.phase) || selection?.entityDetail?.entity.phase || "";

  return (
    <div className="atlas" style={style}>
      <div className="atlas-bar">
        <div className="atlas-nav-btns">
          <button
            type="button"
            className="atlas-btn"
            aria-label="Back"
            onClick={() => typeof window !== "undefined" && window.history.back()}
          >
            <ArrowLeft size={16} />
          </button>
          <button
            type="button"
            className="atlas-btn"
            aria-label="Forward"
            onClick={() => typeof window !== "undefined" && window.history.forward()}
          >
            <ArrowRight size={16} />
          </button>
        </div>

        <AtlasFinder params={params} onNavigate={dest => onNavigate(dest)} />

        {slices.length > 0 && (
          <div className="atlas-slice-jump">
            <select
              aria-label="Jump to clinical slice"
              value={selection?.sliceId || activeSliceId}
              onChange={e => {
                if (e.target.value) onNavigate(`/graph/${encodeURIComponent(e.target.value)}`);
              }}
            >
              <option value="">Jump to slice…</option>
              {slices.map(s => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.claims})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="atlas-status" role="status">
          Opening graph record…
        </div>
      ) : !selection ? (
        <div className="atlas-status" role="status">
          Record not found in the live index. Use search above or pick a clinical slice.
        </div>
      ) : (
        <div
          className={
            "atlas-workspace" +
            (hasDecisionReport ? " is-report" : "") +
            (hasDecisionReport && mobilePane === "report" ? " mobile-report" : "")
          }
        >
          {hasDecisionReport && (
            <div className="atlas-mobile-switch" role="tablist" aria-label="Switch between decision report and graph">
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "report"}
                onClick={() => setMobilePane("report")}
              >
                <BookOpen size={14} /> Decision report
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "graph"}
                onClick={() => setMobilePane("graph")}
              >
                <GitFork size={14} /> Reasoning graph
              </button>
            </div>
          )}

          <div className="atlas-canvas">
            <div className="atlas-map-scroll">
              <div className="atlas-plot">
                <AtlasWires nodeKey={selection.label.key} viewKey={viewKey} litRecordKey={litClaimId} />

                <AtlasBranch
                  key={selection.label.key + ":before"}
                  items={leftItems}
                  side={
                    selection.label.type === "card"
                      ? "Card claims"
                      : selection.label.type === "decision"
                        ? selectedOption
                          ? "Option inputs"
                          : "Claims"
                        : "References"
                  }
                  position="left"
                  local={selection.label.type === "paper"}
                  type={params.get("beforeType") || ""}
                  chooseType={t =>
                    updateParam({
                      before: undefined,
                      beforeType: t || undefined,
                      beforeFilter: t && t !== "result" ? undefined : params.get("beforeFilter") || undefined,
                    })
                  }
                  filter={params.get("beforeFilter") || ""}
                  chooseFilter={s => updateParam({ before: undefined, beforeFilter: s || undefined })}
                  params={params}
                  litRecordKey={litClaimId}
                  traceRecordIds={traceRecordIds}
                />

                <section className="atlas-branch middle">
                  <div className="atlas-branch-head">
                    <div className="atlas-caption">Selected</div>
                  </div>
                  <div className="atlas-middle-body">
                    <div
                      data-record={selection.label.key}
                      className={"atlas-node center " + selection.label.type}
                    >
                      <KindBadge type={selection.label.type} />
                      <strong>
                        {selection.label.study && `${selection.label.study} · `}
                        {selectedOption ? text(selectedOption.label) || selection.label.title : selection.label.title}
                      </strong>
                      {selection.standing ? (
                        <span className={"atlas-standing is-" + selection.standing.tone}>
                          {selection.standing.label} · {selection.standing.detail}
                        </span>
                      ) : selection.label.type === "result" ? (
                        <span>
                          {[selection.label.value, formatContext(selection.label.context)]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : (
                        selection.label.detail && <span>{selection.label.detail}</span>
                      )}
                    </div>
                  </div>
                </section>

                <AtlasBranch
                  key={selection.label.key + ":after"}
                  items={selection.right}
                  side={
                    selection.label.type === "decision"
                      ? "Compiled cards"
                      : selection.label.type === "card"
                        ? "Decision & sources"
                        : "Referenced by"
                  }
                  position="right"
                  local={selection.label.type === "paper"}
                  type={params.get("afterType") || ""}
                  chooseType={t =>
                    updateParam({
                      after: undefined,
                      afterType: t || undefined,
                      afterFilter: t && t !== "result" ? undefined : params.get("afterFilter") || undefined,
                    })
                  }
                  filter={params.get("afterFilter") || ""}
                  chooseFilter={s => updateParam({ after: undefined, afterFilter: s || undefined })}
                  params={params}
                  litRecordKey={litClaimId}
                  traceRecordIds={traceRecordIds}
                />
              </div>
            </div>

            {traceParams && (
              <EvalTraceDock
                trace={traceParams}
                activeSliceId={selection.sliceId || activeSliceId}
                params={params}
                onNavigate={onNavigate}
                onTraceRecordIds={setTraceRecordIds}
                onClose={() =>
                  updateParam({
                    run: undefined,
                    case: undefined,
                    arm: undefined,
                    step: undefined,
                  })
                }
              />
            )}

            <div className="atlas-origin">
              <div className="atlas-origin-left">
                <BookOpen size={15} />
                <span>Convex · {atlasKindLabel(selection.label.type)}</span>
                <code>{selection.label.key}</code>
                {stats.commit && <span>· {stats.commit.slice(0, 9)}</span>}
              </div>
              {selection.dossierHref && (
                <a className="atlas-origin-cta" href={selection.dossierHref}>
                  {selection.dossierLabel || "Open dossier"} <ArrowRight size={14} />
                </a>
              )}
            </div>
          </div>

          <aside className="atlas-aside" aria-label="Selected record inspector">
            <SidebarDivider onResize={handleResize} />
            <div className="atlas-aside-nav">
              {hasDecisionReport ? (
                <>
                  <button
                    type="button"
                    aria-pressed={!isJsonTab && !isEvidenceTab}
                    onClick={() => updateParam({ tab: undefined })}
                  >
                    <BookOpen size={15} />
                    Decision report
                  </button>
                  <button
                    type="button"
                    aria-pressed={isEvidenceTab}
                    onClick={() => updateParam({ tab: "evidence" })}
                  >
                    <Layers size={15} />
                    Evidence
                  </button>
                  <button
                    type="button"
                    aria-pressed={isJsonTab}
                    onClick={() => updateParam({ tab: "json" })}
                  >
                    <Braces size={15} />
                    JSON
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    aria-pressed={!isJsonTab}
                    onClick={() => updateParam({ tab: undefined })}
                  >
                    <PanelRight size={15} />
                    Summary
                  </button>
                  <button
                    type="button"
                    aria-pressed={isJsonTab}
                    onClick={() => updateParam({ tab: "json" })}
                  >
                    <Braces size={15} />
                    JSON
                  </button>
                </>
              )}
            </div>

            <article
              className={"atlas-article" + (hasDecisionReport && !isJsonTab ? " is-report-article" : "")}
              key={selection.label.key + ":" + activeTab}
            >
              {hasDecisionReport && decisionReport && !isJsonTab ? (
                <DecisionReport
                  report={decisionReport}
                  mode={isEvidenceTab ? "evidence" : "report"}
                  selectedOptionId={selectedCardOptionId}
                  situationAnswers={situationAnswers}
                  onSituationChange={setSituationAnswers}
                  optionHref={optId =>
                    atlasNodeHref(`card:${decisionReport.sliceId}/${decisionReport.decisionId}/${optId}`, params)
                  }
                  decisionBackHref={atlasNodeHref(
                    `decision:${decisionReport.sliceId}/${decisionReport.decisionId}`,
                    params,
                    { option: undefined, tab: undefined },
                  )}
                  onSelectOption={optId =>
                    onNavigate(
                      atlasNodeHref(`card:${decisionReport.sliceId}/${decisionReport.decisionId}/${optId}`, params, {
                        option: undefined,
                      }),
                    )
                  }
                  onBackToReport={() =>
                    onNavigate(
                      atlasNodeHref(`decision:${decisionReport.sliceId}/${decisionReport.decisionId}`, params, {
                        option: undefined,
                        tab: undefined,
                      }),
                    )
                  }
                  claimLinkHref={cid => atlasNodeHref(`claim:${decisionReport.sliceId}/${cid}`, params)}
                  litClaimId={litClaimId}
                  onHighlightClaim={setLitClaimId}
                />
              ) : (
                <>
                  <div className="atlas-kinds">
                    <KindBadge type={selection.label.type} />
                    {selection.standing && (
                      <span className={"atlas-standing is-" + selection.standing.tone}>
                        {selection.standing.label}
                      </span>
                    )}
                  </div>

                  <h1 className={selection.label.title.length > 84 ? "long" : ""}>{selection.label.title}</h1>

                  {isJsonTab ? (
                    <>
                      <small>Convex · {selection.label.key}</small>
                      <SyntaxJson
                        data={
                          hasDecisionReport && decisionReport
                            ? selectedCardOptionId
                              ? decisionReport.cards.find(c => c.optionId === selectedCardOptionId) ?? decisionReport
                              : decisionReport
                            : selection.body ?? selection.label
                        }
                      />
                    </>
                  ) : (
                    <>
                      {(selection.dossierHref || bPmid) && (
                        <div className="atlas-meta-actions">
                          {selection.dossierHref && (
                            <a className="atlas-dossier-btn" href={selection.dossierHref}>
                              {selection.dossierLabel || "Open full dossier"} <ArrowRight size={14} />
                            </a>
                          )}
                          {bPmid && (
                            <a
                              className="atlas-pub"
                              href={`https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(bPmid)}/`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {[text(body.journal) || selection.entityDetail?.entity.journal, text(body.year) || selection.entityDetail?.entity.year, `PMID ${bPmid}`]
                                .filter(Boolean)
                                .join(" · ")}{" "}
                              <ArrowUpRight size={13} />
                            </a>
                          )}
                        </div>
                      )}

                      {selection.label.type === "result" && (
                        <>
                          <p>
                            {[selection.label.study, text(body.group), text(body.referenceGroup) && `vs ${text(body.referenceGroup)}`]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          <div className="atlas-metric">
                            {selection.label.value || selection.label.title}
                            {selection.label.context && <small>{formatContext(selection.label.context)}</small>}
                            {(() => {
                              const ci = object(body.confidenceInterval);
                              return ci.lower != null && ci.upper != null ? (
                                <small>
                                  {String(ci.levelPercent ?? 95)}% CI {String(ci.lower)}–{String(ci.upper)}
                                </small>
                              ) : null;
                            })()}
                          </div>
                          {text(body.population) && <p>{text(body.population)}</p>}
                          {text(object(body.source).text) && (
                            <details className="atlas-details" open>
                              <summary>Paper excerpt</summary>
                              <blockquote>{text(object(body.source).text)}</blockquote>
                            </details>
                          )}
                        </>
                      )}

                      {bNct && (
                        <p>
                          {bNct}
                          {bPhase ? ` · Phase ${bPhase}` : ""}
                        </p>
                      )}

                      {text(body.tldr) && text(body.tldr) !== selection.label.title && <p>{text(body.tldr)}</p>}
                      {text(body.summary) && (
                        <details className="atlas-details">
                          <summary>Full summary</summary>
                          <p>{text(body.summary)}</p>
                        </details>
                      )}

                      {openDefeaters.length > 0 && (
                        <div className="atlas-defeater-box">
                          <h3>Open objections ({openDefeaters.length})</h3>
                          {openDefeaters.map(d => (
                            <p key={d.id}>
                              <strong>{humanizeAtlas(d.kind)}:</strong> {d.statement}
                            </p>
                          ))}
                        </div>
                      )}

                      {selection.label.type === "decision" && (
                        <DecisionOptionsInspector
                          selection={selection}
                          optionId={optionId}
                          onPickOption={id => updateParam({ before: undefined, option: id || undefined })}
                          params={params}
                        />
                      )}

                      {selection.label.type === "claim" ? (
                        <ClaimReferencesGrouped selection={selection} params={params} />
                      ) : (
                        <AtlasLinksList title="References" list={selection.left} params={params} />
                      )}

                      <AtlasLinksList
                        title="Other results in this paper"
                        list={selection.siblings}
                        params={params}
                      />
                      <AtlasLinksList title="Referenced by" list={selection.right} params={params} />
                    </>
                  )}
                </>
              )}
            </article>
          </aside>
        </div>
      )}
    </div>
  );
}
