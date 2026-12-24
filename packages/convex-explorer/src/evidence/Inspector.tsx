import { Fragment, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type {
  ClaimAssumptionSummary,
  ClaimCompositionSummary,
  ClaimDefeater,
  ClaimEvidenceItem,
  ClaimFacets,
  ClaimRow,
  Fields,
} from "../api";
import { annotation, annotationsFor, evidenceFor, preferred, type Annotation } from "../annotations";
import { ClinicalTermTip, detectClinicalTermIds } from "./ClinicalTerms";
import {
  assumptionStatus,
  assumptionStatusLabel,
  bridgeSummary,
  bridgesLabel,
  carriesLabel,
  compositionView,
  defeaterKind,
  defeaterStatus,
  drugRoles,
  failsToLabel,
  groupEvidence,
  humanize,
  inferenceLabel,
  isDesignDefeater,
  mergeNotes,
  mergeSettings,
  noteKey,
  percent,
  scenarioKindLabel,
  strategyChips,
  transferKindLabel,
  type StudyGroup,
} from "../claimView";
import { classifyConflict, diffTokens, type DiffToken } from "../conflict";
import { count, estimateParts, label, object, text } from "../format";
import { deltaLabel, whatIfScenarios } from "../transfer";
import { ArticleView } from "./ArticleView";
import { RefutationPreviewSection } from "./RefutationPreviewSection";
import { isDisplayOnlyTrust, parseTrustTier, TRUST_META } from "./trust";
import { TrustLegendButton, TrustPill } from "./TrustLegend";
import {
  claimHref,
  decisionHref,
  entityHref,
  filterClaimsHref,
  graphHref,
} from "./links";
import {
  availableTabs,
  claimOverline,
  claimStanding,
  extractSubgroup,
  optionLabel,
  parseSafetyTable,
  type InspectorTab,
} from "./model";

export function DiffText({ tokens, conflict }: { tokens: DiffToken[]; conflict?: boolean }) {
  return (
    <>
      {tokens.map((t, i) =>
        t.changed ? (
          <mark key={i} className={"diff-mark" + (conflict ? " is-conflict" : "")}>
            {t.text}
          </mark>
        ) : (
          <Fragment key={i}>{t.text}</Fragment>
        ),
      )}
    </>
  );
}

export function SafetyTableBlock({ body }: { body: Fields }) {
  const parsed = parseSafetyTable(body);
  if (!parsed) return null;
  const meta = [
    parsed.attribution && humanize(parsed.attribution),
    parsed.leadingTo && `Leading to ${humanize(parsed.leadingTo, false)}`,
    parsed.gradingSystem,
  ].filter(Boolean);
  return (
    <div className="safety-card">
      <div className="safety-head">
        <strong>Adverse events</strong>
        {meta.length > 0 && <span>{meta.join(" · ")}</span>}
      </div>
      <div className="safety-scroll">
        <table className="safety-table">
          <thead>
            <tr>
              <th scope="col">Event</th>
              <th scope="col">Grade</th>
              {parsed.groups.map(g => (
                <th scope="col" key={g.group}>
                  {g.group}
                  {g.denominator != null ? ` (n=${g.denominator})` : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parsed.rows.map((r, i) => (
              <tr key={r.term + i}>
                <td>{r.term}</td>
                <td className="safety-grade">{r.grade}</td>
                {parsed.groups.map(g => (
                  <td key={g.group}>{r.cells[g.group] ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FindingEstimate({
  item,
  showPopulation,
}: {
  item: ClaimEvidenceItem;
  showPopulation: boolean;
}) {
  const body = item.body;
  if (!body) return null;
  if (body.kind === "adverse-event-table") {
    return <SafetyTableBlock body={body} />;
  }
  const { label: rawWhat, value, details } = estimateParts(body);
  const subgroup = extractSubgroup(body);
  const what = subgroup ? rawWhat.filter(part => !part.startsWith("Subgroup: ")) : rawWhat;
  if (!what.length && !value && !details.length) return null;

  const pop = showPopulation ? text(body.population) : "";
  const subParts = [...details, pop].filter(Boolean);

  return (
    <div className={"estimate-box" + (item.direction === "disputes" ? " is-disputes" : "")}>
      {what.length > 0 && <div className="estimate-kicker">{what.join(" · ")}</div>}
      <div className="estimate-val">{value || "No numeric estimate recorded"}</div>
      {subParts.length > 0 && <div className="estimate-sub">{subParts.join(" · ")}</div>}
      {subgroup && (
        <div className="subgroup-strip">
          <strong>Subgroup: {subgroup.definition}</strong>
          {subgroup.formedAt === "after-randomization" && (
            <span className="sg-flag is-warn">Post-randomization</span>
          )}
          {subgroup.formedAt === "before-randomization" && (
            <span className="sg-flag">Pre-randomization</span>
          )}
          {subgroup.prespecified === true && <span className="sg-flag">Prespecified</span>}
          {subgroup.prespecified === false && <span className="sg-flag is-warn">Exploratory / not prespecified</span>}
          {subgroup.containedIn && <span>Inside {subgroup.containedIn}</span>}
        </div>
      )}
    </div>
  );
}

function EvidenceFinding({
  row,
  item,
  target,
  conflicting,
  shownNotes,
  showPopulation,
  showQuoteInline,
  onOpenPassage,
}: {
  row: ClaimRow;
  item: ClaimEvidenceItem;
  target: Annotation;
  conflicting: Annotation;
  shownNotes: Set<string>;
  showPopulation: boolean;
  showQuoteInline: boolean;
  onOpenPassage: (ann: Annotation) => void;
}) {
  const body = item.body;
  const trustTier = parseTrustTier(body?.trust);
  const trustMeta = isDisplayOnlyTrust(trustTier) ? TRUST_META[trustTier] : null;
  const evSource = body ? object(body.source) : {};
  const evConflict = body ? object(body.sourceConflict) : {};
  const hasConflict = Boolean(item.hasConflict || text(evConflict.note) || text(evConflict.text));
  const keptText = text(evSource.text) || item.quoteText || "";
  const conflictText = text(evConflict.text);
  const sourceUrl = text(evSource.url) || item.quoteUrl || "";
  const cite = [text(evSource.section) && label(text(evSource.section)), text(evSource.location)]
    .filter(Boolean)
    .join(" · ");

  const notes = mergeNotes(Object.entries(item.applicability ?? {}), shownNotes);
  for (const n of notes) shownNotes.add(noteKey(n.text));
  const overlap = item.overlapNote && !shownNotes.has(noteKey(item.overlapNote)) ? item.overlapNote : "";
  if (overlap) shownNotes.add(noteKey(overlap));

  const diff = hasConflict && keptText && conflictText ? diffTokens(keptText, conflictText) : null;
  const conflictKind = hasConflict
    ? classifyConflict(keptText, conflictText, text(evConflict.note), item.conflictKind ?? row.conflictKind)
    : "";

  const quoteNode = keptText ? (
    <div className="quote-block">
      <blockquote>“{keptText}”</blockquote>
      <div className="quote-foot">
        <span>
          {cite || item.quoteLabel || "Source passage"}
          {cite && /^https?:\/\//i.test(sourceUrl) && " · "}
          {/^https?:\/\//i.test(sourceUrl) && (
            <a className="u-link" href={sourceUrl} target="_blank" rel="noreferrer">
              Source <ArrowUpRight size={13} />
            </a>
          )}
        </span>
        <button type="button" className="u-link" onClick={() => onOpenPassage(target)}>
          Read in article <ArrowRight size={13} />
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div className="evidence-finding" data-trust={trustTier ?? undefined}>
      {trustMeta && trustTier && (
        <div className="quoted-result-strip" data-testid="finding-trust-badge">
          <TrustPill
            tier={trustTier}
            className={"v3-chip is-" + trustMeta.chipTone}
            title={trustMeta.title}
          />
          <span className="quoted-result-note">{trustMeta.displayOnlyNote}</span>
          <TrustLegendButton tier={trustTier} compact />
        </div>
      )}
      <FindingEstimate item={item} showPopulation={showPopulation} />

      {hasConflict ? (
        <div className="conflict-box">
          <div className="conflict-title">
            Source conflict{conflictKind ? ` · ${conflictKind}` : ""}
          </div>
          {text(evConflict.note) && <p className="conflict-note">{text(evConflict.note)}</p>}
          <div className={"conflict-pair" + (conflictText ? "" : " is-single")}>
            <div className="conflict-pane">
              <small>Kept source {cite ? `· ${cite}` : ""}</small>
              <blockquote>{diff ? <DiffText tokens={diff.a} /> : keptText || "Quote unavailable"}</blockquote>
              <div className="quote-foot">
                <button type="button" className="u-link" onClick={() => onOpenPassage(target)}>
                  Inspect passage <ArrowRight size={13} />
                </button>
              </div>
            </div>
            {conflictText && (
              <div className="conflict-pane is-alt">
                <small>
                  Conflicting source {text(evConflict.location) ? `· ${text(evConflict.location)}` : ""}
                </small>
                <blockquote>{diff ? <DiffText tokens={diff.b} conflict /> : conflictText}</blockquote>
                <div className="quote-foot">
                  <button type="button" className="u-link" onClick={() => onOpenPassage(conflicting)}>
                    Inspect conflicting <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : showQuoteInline ? (
        quoteNode
      ) : quoteNode ? (
        <details className="fold">
          <summary>
            Verbatim passage{cite ? ` (${cite})` : ""} <ChevronDown size={14} />
          </summary>
          <div className="fold-body">{quoteNode}</div>
        </details>
      ) : null}

      {(notes.length > 0 || overlap) && (
        <div className="note-list">
          {notes.map(n => (
            <div key={n.labels.join("|") + n.text} className="margin-note">
              <b>{n.labels.join(" · ")}</b>
              {n.text}
            </div>
          ))}
          {overlap && (
            <div className="margin-note">
              <b>Overlap</b>
              {overlap}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StudySection({
  row,
  group,
  targets,
  shownNotes,
  isPrimaryStudy,
  onOpenPassage,
}: {
  row: ClaimRow;
  group: StudyGroup;
  targets: Annotation[];
  shownNotes: Set<string>;
  isPrimaryStudy: boolean;
  onOpenPassage: (ann: Annotation) => void;
}) {
  const first = group.items[0]!;
  const firstTarget = targets[group.indices[0]!]!;
  const title = first.paperTitle || (first.pmid ? `PMID ${first.pmid}` : first.quoteLabel || "Quoted source");
  const year = first.paperYear ? ` (${first.paperYear})` : "";
  const uniformPop = (() => {
    const pops = new Set(group.items.map(i => text(i.body?.population)));
    return pops.size === 1 ? [...pops][0] : "";
  })();

  const pinned = (idx: number) => {
    const item = group.items[idx]!;
    return idx === 0 || item.hasConflict || item.direction === "disputes" || Boolean(text(object(item.body?.sourceConflict).text));
  };
  const visible = group.items.map((item, k) => ({ item, k })).filter(({ k }) => pinned(k));
  const extra = group.items.map((item, k) => ({ item, k })).filter(({ k }) => !pinned(k));

  return (
    <section className="study-entry">
      <div className="study-head">
        <div>
          <h3 className="study-title">
            {first.paperId ? (
              <a href={entityHref(first.paperId, "paper")}>
                {title}
                {year} <ArrowRight size={13} style={{ verticalAlign: "-1px" }} />
              </a>
            ) : (
              <>
                {title}
                {year}
              </>
            )}
          </h3>
          <div className="study-meta">
            {first.direction && (
              <span className={"dir-tag" + (first.direction === "disputes" ? " is-disputes" : "")}>
                {label(first.direction)}
              </span>
            )}
            {first.inference && <span>{inferenceLabel(first.inference)}</span>}
            {first.pmid && <span>PMID {first.pmid}</span>}
          </div>
        </div>
        {(firstTarget.article !== "quote" || firstTarget.source.text) && (
          <button type="button" className="article-cta" onClick={() => onOpenPassage(firstTarget)}>
            <BookOpen size={14} />
            Read source
          </button>
        )}
      </div>

      {uniformPop && <p className="population-line">{uniformPop}</p>}

      {visible.map(({ item, k }) => {
        const globalIndex = group.indices[k]!;
        return (
          <EvidenceFinding
            key={item.key || item.resultId || globalIndex}
            row={row}
            item={item}
            target={targets[globalIndex]!}
            conflicting={annotation(row, item, globalIndex, true)}
            shownNotes={shownNotes}
            showPopulation={!uniformPop}
            showQuoteInline={isPrimaryStudy && k === 0}
            onOpenPassage={onOpenPassage}
          />
        );
      })}

      {extra.length > 0 && (
        <details className="fold">
          <summary>
            Show {extra.length} more {extra.length === 1 ? "result" : "results"} from this study{" "}
            <ChevronDown size={14} />
          </summary>
          <div className="fold-body">
            {extra.map(({ item, k }) => {
              const globalIndex = group.indices[k]!;
              return (
                <EvidenceFinding
                  key={item.key || item.resultId || globalIndex}
                  row={row}
                  item={item}
                  target={targets[globalIndex]!}
                  conflicting={annotation(row, item, globalIndex, true)}
                  shownNotes={shownNotes}
                  showPopulation={!uniformPop}
                  showQuoteInline={false}
                  onOpenPassage={onOpenPassage}
                />
              );
            })}
          </div>
        </details>
      )}
    </section>
  );
}

function DefeaterBlock({ defeaters }: { defeaters: ClaimDefeater[] }) {
  if (!defeaters.length) return null;
  const substantive = defeaters.filter(d => d.status === "open" && !isDesignDefeater(d));
  const quiet = defeaters.filter(d => !substantive.includes(d));

  const renderItem = (d: ClaimDefeater, muted: boolean) => {
    const isDesign = d.status === "open" && isDesignDefeater(d);
    const scopeTrust = d.appliesWhen ? parseTrustTier(d.appliesWhen.trust) : null;
    const scopeMeta = scopeTrust ? TRUST_META[scopeTrust] : null;
    return (
      <div key={d.id} className={"defeater-item" + (muted ? " is-quiet" : "")}>
        <div className="defeater-head">
          <span>
            {isDesign ? "Design limitation" : defeaterStatus(d.status)} · {defeaterKind(d.kind)}
          </span>
          {scopeMeta && scopeTrust && (
            <TrustPill
              tier={scopeTrust}
              prefix="Scope:"
              label={scopeMeta.pill}
              className={"v3-chip is-" + scopeMeta.chipTone}
              testId="defeater-scope-trust"
              title={`Scope rule trust: ${scopeMeta.title}`}
            />
          )}
        </div>
        <p>{d.statement}</p>
      </div>
    );
  };

  return (
    <section className="section-block" aria-label="Objections and limitations">
      {substantive.length > 0 && (
        <>
          <div className="section-label is-rust">
            Open {substantive.length === 1 ? "objection" : "objections"} ({substantive.length})
          </div>
          {substantive.map(d => renderItem(d, false))}
        </>
      )}
      {quiet.length > 0 &&
        (substantive.length === 0 && quiet.length === 1 ? (
          <>
            <div className="section-label">Limitation</div>
            {renderItem(quiet[0]!, true)}
          </>
        ) : (
          <details className="fold">
            <summary>
              {quiet.length} design or accepted {quiet.length === 1 ? "limitation" : "limitations"}{" "}
              <ChevronDown size={14} />
            </summary>
            <div className="fold-body">{quiet.map(d => renderItem(d, true))}</div>
          </details>
        ))}
    </section>
  );
}

function CompositionSection({
  c,
  whatIf,
  onWhatIf,
}: {
  c: ClaimCompositionSummary;
  whatIf: string | null;
  onWhatIf: (id: string | null) => void;
}) {
  const v = compositionView(c);
  const options = whatIfScenarios(c);
  const active = options.find(o => o.id === whatIf) ?? null;

  return (
    <div className="composed-block">
      <div className="section-label">
        Composed estimate {v.estimand ? `· ${v.estimand}` : ""} · {v.standing}
      </div>
      <p style={{ font: "500 17px/1.4 var(--serif)" }}>{c.label}</p>
      <div className="composed-figures">
        <div className="composed-stat">
          <small>Baseline</small>
          <strong>{percent(c.baselinePercent)}</strong>
        </div>
        <span aria-hidden="true" style={{ color: "var(--dim)", fontSize: 20 }}>
          →
        </span>
        {active ? (
          <div className="composed-stat is-fallback">
            <small>If {active.id} fails</small>
            <strong>
              {percent(active.valuePercent)}{" "}
              <span style={{ fontSize: 15, fontWeight: 500 }}>({deltaLabel(active.deltaPoints)})</span>
            </strong>
          </div>
        ) : (
          <div className="composed-stat is-central">
            <small>Central scenario</small>
            <strong>{percent(c.centralPercent)}</strong>
          </div>
        )}
      </div>

      {options.length > 0 && (
        <div className="whatif-row" role="group" aria-label="Test assumptions">
          {options.map(o => {
            const on = active?.id === o.id;
            return (
              <button
                key={o.id}
                type="button"
                className="whatif-btn"
                aria-pressed={on}
                onClick={() => onWhatIf(on ? null : o.id)}
              >
                What if {o.id} fails?
              </button>
            );
          })}
        </div>
      )}

      {v.scenarios.length > 0 && (
        <table className="scenario-table">
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">{v.estimand || "Estimate"}</th>
            </tr>
          </thead>
          <tbody>
            {v.scenarios.map((s, i) => {
              const isSelected = active && s.kind === "assumption-fails" && s.assumption?.assumption === active.id;
              return (
                <tr key={s.kind + i} className={isSelected ? "is-active" : undefined}>
                  <td>
                    <strong>{scenarioKindLabel(s.kind)}</strong>
                    {noteKey(s.label) !== noteKey(scenarioKindLabel(s.kind)) && ` · ${s.label}`}
                  </td>
                  <td>{percent(s.valuePercent)}</td>
                </tr>
              );
            })}
            {v.ciRange && (
              <tr>
                <td>
                  <strong>Range</strong> · across ratio 95% CI <ClinicalTermTip term="ci-95" />
                </td>
                <td>
                  {percent(v.ciRange[0])}–{percent(v.ciRange[1])}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <p className="note">
        Conditional scenario composed from baseline rate and carried ratio; not a directly measured trial rate.
      </p>
    </div>
  );
}

function ReasoningTab({ row }: { row: ClaimRow }) {
  const [whatIf, setWhatIf] = useState<string | null>(null);
  const assumptionNote = text(row.body?.assumption);
  const assumptions: ClaimAssumptionSummary[] = row.assumptions ?? [];
  const compositions = row.compositions ?? [];
  const rawSearches = Array.isArray(row.body?.searches) ? row.body.searches.map(object) : [];
  const bridge = assumptions.length ? bridgeSummary(assumptions) : null;

  return (
    <div>
      {assumptionNote && (
        <section className="section-block">
          <div className="section-label">Key assumption</div>
          <p style={{ font: "400 16px/1.6 var(--serif)" }}>{assumptionNote}</p>
        </section>
      )}

      {compositions.map(c => (
        <CompositionSection key={c.inputId} c={c} whatIf={whatIf} onWhatIf={setWhatIf} />
      ))}

      {assumptions.length > 0 && bridge && (
        <section className="section-block">
          <div className="section-label">
            Transferability bridge · {assumptionStatusLabel(bridge.status)} ({bridge.total})
          </div>
          <ol className="bridge-list">
            {assumptions.map(a => {
              const st = assumptionStatus(a.status);
              const bridges = bridgesLabel(a.bridges ?? []);
              const dropped = whatIf === a.id;
              return (
                <li key={a.id} className={"bridge-item" + (dropped ? " is-dropped" : "")}>
                  <div className="bridge-top">
                    <code>{a.id}</code>
                    <span className={"status-mark is-" + (st === "contested" ? "contested" : st === "unchallenged" ? "supported" : "neutral")}>
                      <i aria-hidden="true" />
                      {assumptionStatusLabel(st)}
                    </span>
                    <span>{transferKindLabel(a.kind)}</span>
                  </div>
                  {(a.sourceSummary || a.targetSummary) && (
                    <div className="bridge-path">
                      {a.sourceSummary && (
                        <span>
                          From <strong>{a.sourceSummary}</strong>
                        </span>
                      )}
                      <span aria-hidden="true">→</span>
                      {a.targetSummary && (
                        <span>
                          To <strong>{a.targetSummary}</strong>
                        </span>
                      )}
                    </div>
                  )}
                  <p className="bridge-statement">{a.statement}</p>
                  <div className="bridge-meta">
                    {a.carries && <span>{carriesLabel(a.carries)}</span>}
                    {bridges && <span>{bridges}</span>}
                    {a.failsTo && <span>{failsToLabel(a.failsTo)}</span>}
                    {a.untestedPer && (
                      <a className="u-link" href={claimHref({ claimId: a.untestedPer, sliceId: row.sliceId })}>
                        Untested search ({a.untestedPer}) <ArrowRight size={13} />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {row.premises && row.premises.length > 0 && (
        <section className="section-block">
          <div className="section-label">
            Supporting {row.premises.length === 1 ? "premise" : "premises"} ({row.premises.length})
          </div>
          <ul className="premise-list">
            {row.premises.map(p => (
              <li key={p.id} className="premise-row">
                <a className="premise-title" href={claimHref({ claimId: p.id, sliceId: p.sliceId })}>
                  {p.statement}
                </a>
                <div className="premise-sub">
                  <span>{label(p.kind)}</span>
                  <code>{p.id}</code>
                  {p.evidenceCount > 0 && (
                    <span>
                      {p.evidenceCount} {p.evidenceCount === 1 ? "result" : "results"}
                    </span>
                  )}
                  {p.openDefeatersCount > 0 && (
                    <span style={{ color: "var(--rust)" }}>
                      {p.openDefeatersCount} open {p.openDefeatersCount === 1 ? "objection" : "objections"}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {rawSearches.length > 0 && (
        <section className="section-block">
          <div className="section-label">Logged registry searches ({rawSearches.length})</div>
          <ul className="premise-list">
            {rawSearches.map((s, idx) => (
              <li key={idx} className="premise-row">
                <div className="premise-sub" style={{ marginTop: 0, marginBottom: 4 }}>
                  <strong style={{ color: "var(--ink)" }}>{text(s.registry) || "Registry"}</strong>
                  {s.on && <span>Checked {text(s.on)}</span>}
                  {s.found !== undefined && <span>{String(s.found)} hits</span>}
                  {/^https?:\/\//i.test(text(s.url)) && (
                    <a className="u-link" href={text(s.url)} target="_blank" rel="noreferrer">
                      Open query <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
                {text(s.reading) && <p style={{ fontSize: 14 }}>{text(s.reading)}</p>}
                {text(s.query) && <code style={{ display: "block", marginTop: 4 }}>{text(s.query)}</code>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ContextTab({
  row,
  facets,
}: {
  row: ClaimRow;
  facets?: ClaimFacets | null;
}) {
  const settings = mergeSettings(row.settings);
  const drugName = (d: string) => optionLabel(facets?.drugs, d);
  const drugs = drugRoles(row, drugName);
  const strategies = strategyChips(row.strategies);

  const filterLink = (key: string, value: string, display: string) => (
    <a key={key + value} className="spec-link" href={filterClaimsHref({ [key]: value })}>
      {display}
    </a>
  );
  const entityLink = (id: string, kind: string, display: string) => (
    <a key={kind + id} className="spec-link" href={entityHref(id, kind)}>
      {display}
    </a>
  );

  return (
    <div>
      <div className="section-label">Population &amp; scope</div>
      <dl className="spec-grid">
        {row.cancer && (
          <>
            <dt>Cancer</dt>
            <dd>{filterLink("cancer", row.cancer, optionLabel(facets?.cancers, row.cancer))}</dd>
          </>
        )}
        {row.subtypes.length > 0 && (
          <>
            <dt>Subtype</dt>
            <dd>{row.subtypes.map(v => filterLink("subtype", v, optionLabel(facets?.subtypes, v)))}</dd>
          </>
        )}
        {settings.length > 0 && (
          <>
            <dt>Setting</dt>
            <dd>{settings.map(v => filterLink("setting", v, optionLabel(facets?.settings, v)))}</dd>
          </>
        )}
        {row.stages.length > 0 && (
          <>
            <dt>Stage</dt>
            <dd>{row.stages.map(v => filterLink("stage", v, v))}</dd>
          </>
        )}
        {row.endpoint && (
          <>
            <dt>
              Endpoint
              {detectClinicalTermIds(`${row.endpoint} ${optionLabel(facets?.endpoints, row.endpoint)}`).map(termId => (
                <Fragment key={termId}>
                  {" "}
                  <ClinicalTermTip term={termId} />
                </Fragment>
              ))}
            </dt>
            <dd>{filterLink("endpoint", row.endpoint, optionLabel(facets?.endpoints, row.endpoint))}</dd>
          </>
        )}
        {(drugs.intervention.length > 0 || drugs.comparator.length > 0 || drugs.other.length > 0) && (
          <>
            <dt>Treatments</dt>
            <dd>
              {drugs.intervention.map(d => entityLink(d, "drug", drugName(d)))}
              {drugs.comparator.length > 0 && (
                <>
                  <span style={{ color: "var(--dim)" }}>vs</span>
                  {drugs.comparator.map(d => entityLink(d, "drug", drugName(d)))}
                </>
              )}
              {drugs.other.map(d => entityLink(d, "drug", drugName(d)))}
            </dd>
          </>
        )}
        {strategies.length > 0 && (
          <>
            <dt>Strategy</dt>
            <dd>{strategies.join(" · ")}</dd>
          </>
        )}
        {row.targets.length > 0 && (
          <>
            <dt>Targets</dt>
            <dd>{row.targets.map(v => entityLink(v, "target", optionLabel(facets?.targets, v)))}</dd>
          </>
        )}
        {row.payloads.length > 0 && (
          <>
            <dt>Payloads</dt>
            <dd>{row.payloads.map(v => entityLink(v, "term", optionLabel(facets?.payloads, v)))}</dd>
          </>
        )}
        {row.decisions.length > 0 && (
          <>
            <dt>Decision models</dt>
            <dd>
              {row.decisions.map(d => (
                <a key={d.sliceId + d.id} className="u-link" href={decisionHref(d.sliceId, d.id, row.claimId)}>
                  {d.title} <ArrowRight size={13} />
                </a>
              ))}
            </dd>
          </>
        )}
        <dt>Slice</dt>
        <dd>
          {filterLink("sliceId", row.sliceId, row.sliceId)}
          <code>{row.claimId}</code>
        </dd>
      </dl>

      <div className="ext-links">
        <a className="u-link" href={graphHref(row.sliceId, row.claimId)}>
          Trace in argument graph <ArrowRight size={13} />
        </a>
      </div>

      {row.body && (
        <details className="fold" style={{ marginTop: 22 }}>
          <summary>
            Raw record JSON <ChevronDown size={14} />
          </summary>
          <div className="fold-body">
            <pre className="raw-json">{JSON.stringify(row.body, null, 2)}</pre>
          </div>
        </details>
      )}
    </div>
  );
}

export interface InspectorProps {
  row: ClaimRow;
  facets?: ClaimFacets | null;
  tab: InspectorTab;
  full: boolean;
  backHref?: string;
  position?: { index: number; total: number; prevHref?: string; nextHref?: string };
  onToggleFull: () => void;
  onTabChange: (tab: InspectorTab) => void;
}

export function Inspector({
  row,
  facets,
  tab,
  full,
  backHref = "/claims",
  position,
  onToggleFull,
  onTabChange,
}: InspectorProps) {
  const standing = claimStanding(row);
  const overline = claimOverline(row, facets);
  const evItems = evidenceFor(row);
  const targets = evItems.map((item, i) => annotation(row, item, i));
  const allAnnotations = annotationsFor(row);
  const defaultAnn = preferred(targets) ?? allAnnotations[0] ?? null;
  const [selectedAnn, setSelectedAnn] = useState<Annotation | null>(null);
  const activeAnn =
    selectedAnn && selectedAnn.claim.key === row.key ? selectedAnn : defaultAnn;

  const tabs = availableTabs(row, Boolean(activeAnn));
  const effectiveTab: InspectorTab = tabs.some(t => t.id === tab) ? tab : "evidence";

  const groups = groupEvidence(evItems);
  const shownNotes = new Set(row.defeaters.map(d => noteKey(d.statement)));
  const primaryDecision = row.decisions[0];

  const openPassage = (ann: Annotation) => {
    setSelectedAnn(ann);
    onTabChange("article");
  };

  return (
    <div className={full ? "dossier-full" : undefined}>
      <div className="dossier-bar">
        <div className="dossier-bar-left">
          <a className="back-btn" href={backHref}>
            <ArrowLeft size={15} />
            All claims
          </a>
          {position && position.total > 1 && (
            <div className="stepper">
              {position.prevHref ? (
                <a className="step-btn" aria-label="Previous claim" href={position.prevHref}>
                  <ChevronLeft size={14} />
                </a>
              ) : (
                <span className="step-btn is-disabled" aria-disabled="true">
                  <ChevronLeft size={14} />
                </span>
              )}
              <span>
                {count(position.index + 1)} of {count(position.total)}
              </span>
              {position.nextHref ? (
                <a className="step-btn" aria-label="Next claim" href={position.nextHref}>
                  <ChevronRight size={14} />
                </a>
              ) : (
                <span className="step-btn is-disabled" aria-disabled="true">
                  <ChevronRight size={14} />
                </span>
              )}
            </div>
          )}
        </div>

        <div className="dossier-bar-right">
          <a className="mode-btn" href={graphHref(row.sliceId, row.claimId)}>
            <span className="hide-mobile">Trace in </span>Graph <ArrowRight size={13} />
          </a>
          <button
            type="button"
            className="mode-btn split-toggle"
            onClick={onToggleFull}
            title={full ? "Show ledger alongside" : "Expand to full page"}
          >
            {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {full ? "Split view" : "Full page"}
          </button>
        </div>
      </div>

      <header className="dossier-head" style={{ borderBottom: 0 }}>
        <div className="dossier-kicker">
          {overline.map((part, i) => (
            <Fragment key={part + i}>
              {i > 0 && <span className="sep">/</span>}
              {i === 0 && row.cancer ? (
                <a href={filterClaimsHref({ cancer: row.cancer })}>{part}</a>
              ) : (
                <span>{part}</span>
              )}
            </Fragment>
          ))}
        </div>

        <h1 className={"dossier-statement" + (row.statement.length > 140 ? " is-long" : "")}>
          {row.statement}
        </h1>

        <div className="standing-strip">
          <div className="standing-cell">
            <small>Standing</small>
            <span className={"status-mark is-" + standing.tone}>
              <i aria-hidden="true" />
              {standing.label}
            </span>
          </div>
          <div className="standing-cell">
            <small>Clinical role</small>
            {primaryDecision ? (
              <a
                className="standing-link"
                href={decisionHref(primaryDecision.sliceId, primaryDecision.id, row.claimId)}
              >
                {primaryDecision.title}
                <ArrowRight size={13} aria-hidden="true" />
              </a>
            ) : (
              <strong>{standing.detail}</strong>
            )}
          </div>
          <div className="standing-cell">
            <small>Identifier</small>
            <code>{row.claimId}</code>
          </div>
        </div>
      </header>

      <div className="dossier-tabs">
        <div className="switch" role="tablist" aria-label="Claim sections">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={effectiveTab === t.id}
              aria-pressed={effectiveTab === t.id}
              onClick={() => onTabChange(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="dossier-body" key={row.key + ":" + effectiveTab}>
        {effectiveTab === "evidence" && (
          <>
            {groups.length > 0 ? (
              <div className="section-block">
                <div className="section-label">
                  Supporting evidence ({groups.length} {groups.length === 1 ? "study" : "studies"})
                </div>
                {groups.map((g, i) => (
                  <StudySection
                    key={g.id}
                    row={row}
                    group={g}
                    targets={targets}
                    shownNotes={shownNotes}
                    isPrimaryStudy={i === 0}
                    onOpenPassage={openPassage}
                  />
                ))}
              </div>
            ) : (
              <div className="section-block">
                <div className="section-label">Evidence basis</div>
                <p className="note" style={{ marginTop: 0 }}>
                  {row.premises?.length
                    ? `Synthesised from ${row.premises.length} linked ${row.premises.length === 1 ? "premise" : "premises"}. Open the Reasoning tab to inspect each premise and transfer assumption.`
                    : row.claimKind === "absence"
                      ? "This claim documents an absence of direct trial evidence. Open the Reasoning tab to inspect the logged registry searches."
                      : "No direct paper result is linked to this claim."}
                </p>
              </div>
            )}

            <DefeaterBlock defeaters={row.defeaters} />
            <RefutationPreviewSection claimId={row.claimId} claimStatement={row.statement} />
          </>
        )}

        {effectiveTab === "reasoning" && <ReasoningTab row={row} />}

        {effectiveTab === "article" && activeAnn && (
          <ArticleView
            active={activeAnn}
            annotations={allAnnotations.length ? allAnnotations : [activeAnn]}
            onSelectAnnotation={setSelectedAnn}
          />
        )}

        {effectiveTab === "context" && <ContextTab row={row} facets={facets} />}
      </div>
    </div>
  );
}
