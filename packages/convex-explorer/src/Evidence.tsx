import { useQuery } from "convex/react";
import { TriangleAlert } from "lucide-react";
import { api, type Fields, type Row, type Evidence } from "./api";
import { formatPaperResultEstimate, label, object, text } from "./format";
import { buildHash, setParams } from "./router";
import { Empty, FieldList, Heading, HistoryButton, Raw, SearchBox, Skeleton, Tag } from "./ui";
import { isDisplayOnlyTrust, parseTrustLabel, TRUST_LABEL_META } from "./evidence/trust";
import { TrustLegendButton, TrustPill } from "./evidence/TrustLegend";

function Passage({ source, title }: { source: Fields; title: string }) {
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
      {source.tableHeader && <div className="prose">{text(source.tableHeader)}</div>}
      <blockquote>{text(source.text) || "Quote unavailable"}</blockquote>
    </div>
  );
}
function PaperResult({ body: b, note }: { body: Fields; note?: string | null }) {
  const trustTier = parseTrustLabel(b.trust);
  const trustMeta = isDisplayOnlyTrust(trustTier) ? TRUST_LABEL_META[trustTier] : null;
  const conflict = object(b.sourceConflict);
  const estimate = formatPaperResultEstimate(b);
  // The estimate line already names the endpoint, time point, analysis, subgroup and assessment.
  const subgroup = estimate ? "" : text(object(b.subgroup).definition) || text(b.subgroup);
  return (
    <>
      {trustMeta && trustTier && (
        <div
          className="warn quoted-result-disclaimer"
          role="note"
          data-trust={trustTier}
          data-testid={trustTier === "quoted" ? "quoted-result-disclaimer" : "result-trust-disclaimer"}
        >
          <div className="spread">
            <strong className="line">
              <TriangleAlert size={16} />
              {trustTier === "quoted" ? "Quoted result (display-only)" : trustMeta.badge}
            </strong>
            <TrustLegendButton tier={trustTier} />
          </div>
          <p>{trustMeta.displayOnlyNote}</p>
        </div>
      )}
      <p>
        {[
          text(b.population),
          subgroup && "Subgroup · " + subgroup,
          text(b.groupBasis),
          estimate ? "" : text(b.analysisMethod),
          estimate ? "" : text(b.assessment),
          text(b.attribution),
          text(b.leadingTo),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {estimate && <div className="estimate">{estimate}</div>}
      {b.endpointDefinition && <p>{text(b.endpointDefinition)}</p>}
      {b.sourceConflict || note ? (
        <div className="warn">
          <strong className="line">
            <TriangleAlert size={16} />
            Source conflict
          </strong>
          <p>{text(conflict.note) || note}</p>
          <Passage source={object(b.source)} title="Kept source" />
          <Passage source={conflict} title="Conflicting source" />
        </div>
      ) : (
        <Passage source={object(b.source)} title="Source" />
      )}
      {b.contextHeader && <Passage source={object(b.contextHeader)} title="Header" />}
      {b.context && <Passage source={object(b.context)} title="Context" />}
      {!estimate && (
        <FieldList
          fields={b}
          omit={["source", "sourceConflict", "context", "contextHeader", "endpoint", "population", "kind"]}
        />
      )}
    </>
  );
}

export function EvidenceCard({
  row,
  focused = false,
  focusLabel,
  extraAction,
}: {
  row: Row | Evidence;
  focused?: boolean;
  focusLabel?: string;
  extraAction?: { href: string; label: string };
}) {
  const b = row.body;
  const index = "title" in row ? row : undefined;
  const paper = row.kind === "paper-result";
  const title =
    text(b?.endpoint) ||
    text(b?.title) ||
    text(b?.statement) ||
    text(b?.label) ||
    text(b?.name) ||
    index?.title ||
    (paper && label(text(b?.kind))) ||
    text(b?.id) ||
    row.key;
  const paperId = index?.entityId || row.group;
  return (
    <article className={"panel pad evidence" + (focused ? " focused-row" : "")}>
      <div className="spread">
        <div className="line">
          <Tag>{label(row.kind)}</Tag>
          {focused && (
            <span className="signal-pill decision">
              {focusLabel ?? (row.kind === "claim" ? "Focused claim" : "Focused decision")}
            </span>
          )}
          {b?.kind && <span className="meta">{label(text(b.kind))}</span>}
          {(() => {
            const trustTier = parseTrustLabel(b?.trust);
            const scopeTrust = parseTrustLabel(object(b?.appliesWhen).trust);
            return (
              <>
                {trustTier && (
                  <TrustPill
                    tier={trustTier}
                    testId={trustTier === "quoted" ? "quoted-result-badge" : "result-trust-badge"}
                  />
                )}
                {scopeTrust && (
                  <TrustPill
                    tier={scopeTrust}
                    prefix="Scope:"
                    label={TRUST_LABEL_META[scopeTrust].pill}
                    testId="evidence-scope-trust-badge"
                  />
                )}
              </>
            );
          })()}
          {paper && paperId ? (
            <a href={buildHash("entity", paperId)}>Paper {row.group && "· PMID " + row.group} →</a>
          ) : (
            index?.group && <a href={buildHash("slices", index.group, { kind: row.kind })}>Open slice →</a>
          )}
          {extraAction && <a href={extraAction.href}>{extraAction.label}</a>}
        </div>
        <HistoryButton row={row} />
      </div>
      <h3>{title}</h3>
      {!b ? (
        <p>{index?.conflictNote} · Body unavailable</p>
      ) : paper ? (
        <PaperResult body={b} note={index?.conflictNote} />
      ) : (
        <FieldList fields={b} omit={Object.keys(b).filter(k => b[k] === title || k === "kind")} />
      )}
      <div className="line foot">
        <code>{row.key}</code>
        {"seq" in row && <span>#{String(row.seq)}</span>}
      </div>
      {b && <Raw value={b} />}
    </article>
  );
}

const kinds = ["paper-result", "claim", "defeater", "decision-model", "cohort"];
export function Conflicts({ params }: { params: URLSearchParams }) {
  const only = !params.has("all"),
    q = params.get("q") ?? "";
  // Without text or a kind, searchEvidence browses conflicts even when the
  // flag is omitted. Pick a visible kind for unfiltered evidence browsing.
  const kind = params.get("kind") || (!only && !q.trim() ? "paper-result" : undefined);
  const data = useQuery(api.searchEvidence, { q: q.trim(), kind, hasConflict: only || undefined, limit: 80 });
  return (
    <>
      <div className="spread">
        <Heading>Source conflicts & evidence</Heading>
        <TrustLegendButton label="What do trust labels mean?" />
      </div>
      <div className="line panel pad filters">
        <SearchBox
          placeholder="Search evidence, populations, endpoints or PMID"
          value={q}
          onChange={q => setParams({ q })}
        />
        <label>
          <input
            type="checkbox"
            checked={only}
            onChange={e => setParams({ all: e.target.checked ? undefined : "1" })}
          />
          Conflicts only
        </label>
        <select
          aria-label="Evidence kind"
          value={kind ?? ""}
          onChange={e => setParams({ kind: e.target.value })}
        >
          {(only || q.trim()) && <option value="">All kinds</option>}
          {kinds.map(k => (
            <option key={k} value={k}>
              {label(k)}
            </option>
          ))}
        </select>
      </div>
      {!data ? (
        <Skeleton />
      ) : !data.items.length ? (
        <Empty>
          {data.incomplete
            ? "No current match in the part of the index that was read. Narrow the search by kind or paper."
            : "No matching evidence."}{" "}
          {only && "Turn off Conflicts only to include other rows."}
        </Empty>
      ) : (
        <>
          <p className="meta">
            {data.items.length} shown · Up to 80 matches
            {data.incomplete && " · More may exist beyond the part of the index read; narrow the search"}
          </p>
          {data.items.map(row => (
            <EvidenceCard key={row.kind + ":" + row.key} row={row} />
          ))}
        </>
      )}
    </>
  );
}
