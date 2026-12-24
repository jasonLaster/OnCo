import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Search, X } from "lucide-react";
import { api, type ClaimRow, type Edge, type EntityDetail, type Fields, type HeadRow, type Stats } from "../api";
import { count, label, object, text } from "../format";
import { UnifiedClaimCard } from "./Cards";
import { EntityPaperResultsSection, EntitySourceTextTab } from "./EntityResults";
import {
  claimFilterForEntity,
  externalLinksForEntity,
  externalUrlLabel,
  kindLabel,
  matchPayloadFamily,
  objectList,
  paperTypeDisplay,
  phaseDisplay,
  prevalenceMidpoint,
  safeExternalHref,
  stringList,
} from "./entityModel";
import { decisionHref, entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useSsrFallback } from "./ssr";
import { PaperBackfillSection } from "./PaperBackfillSection";
import { ProtocolSummarySection, TrialSpecSection } from "./V3Facets";
import { ClinicalTermTip, ClinicalTermsGuideButton, detectClinicalTermIds } from "./ClinicalTerms";
import { PrintVisitFooter, PrintVisitHeader, PrintVisitSummaryButton } from "./VisitSummaryPrint";

const EDGE_KIND_ORDER = [
  "trial",
  "paper",
  "drug",
  "target",
  "cancer",
  "biomarker",
  "institution",
  "company",
  "person",
  "technology",
  "pathway",
  "term",
];

function edgeSpecificityRank(edge: Edge): number {
  const isGeneric = !edge.relation || edge.relation === "referenced-by";
  if (!isGeneric && edge.direction === "out") return 3;
  if (!isGeneric) return 2;
  if (edge.direction === "out") return 1;
  return 0;
}

export function dedupeEdgesById(edges: Edge[]): Edge[] {
  const byId = new Map<string, Edge>();
  for (const edge of edges) {
    const prev = byId.get(edge.toId);
    if (!prev || edgeSpecificityRank(edge) > edgeSpecificityRank(prev)) {
      byId.set(edge.toId, edge);
    }
  }
  return [...byId.values()];
}

function orderedEdgeGroups(edgesByKind: Record<string, Edge[]>): [string, Edge[]][] {
  return Object.entries(edgesByKind)
    .map(([kind, list]) => [kind, dedupeEdgesById(list)] as [string, Edge[]])
    .filter(([, list]) => list.length > 0)
    .sort(([a], [b]) => {
      const ia = EDGE_KIND_ORDER.indexOf(a);
      const ib = EDGE_KIND_ORDER.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.localeCompare(b);
    });
}

const SOURCE_ORG: Record<string, string> = {
  "doi.org": "Papers & guidelines (DOI)",
  "pubmed.ncbi.nlm.nih.gov": "PubMed",
  "ncbi.nlm.nih.gov": "NCBI",
  "clinicaltrials.gov": "ClinicalTrials.gov",
  "cancerresearchuk.org": "Cancer Research UK",
  "macmillan.org.uk": "Macmillan Cancer Support",
  "nice.org.uk": "NICE",
  "nhs.uk": "NHS",
  "cancer.gov": "National Cancer Institute",
  "seer.cancer.gov": "SEER",
  "gco.iarc.who.int": "IARC Global Cancer Observatory",
  "who.int": "World Health Organization",
  "fda.gov": "US FDA",
  "accessdata.fda.gov": "US FDA",
  "ema.europa.eu": "European Medicines Agency",
  "dailymed.nlm.nih.gov": "DailyMed",
  "esmo.org": "ESMO",
  "asco.org": "ASCO",
  "nccn.org": "NCCN",
  "scottishmedicines.org.uk": "Scottish Medicines Consortium",
  "en.wikipedia.org": "Wikipedia",
};

function sourceHostKey(url: string): string {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    if (SOURCE_ORG[h]) return h;
    const parts = h.split(".");
    const twoPart = /^(co|org|ac|gov|net|com)\.[a-z]{2}$/.test(parts.slice(-2).join("."));
    return parts.slice(twoPart ? -3 : -2).join(".");
  } catch {
    return url;
  }
}

function CuratedSourcesBlock({ links, wikipedia }: { links: Fields[]; wikipedia?: string }) {
  const seen = new Set<string>();
  const valid: { label: string; url: string }[] = [];
  for (const item of links) {
    const url = safeExternalHref(text(item.url));
    if (!url || url === wikipedia || seen.has(url)) continue;
    seen.add(url);
    valid.push({ label: text(item.label) || externalUrlLabel(url), url });
  }
  if (!valid.length) return null;

  const byHost = new Map<string, { label: string; url: string }[]>();
  for (const item of valid) {
    const host = sourceHostKey(item.url);
    const list = byHost.get(host);
    if (list) list.push(item);
    else byHost.set(host, [item]);
  }
  const groups = [...byHost.entries()]
    .map(([host, items]) => ({ host, name: SOURCE_ORG[host] ?? host, items }))
    .sort(
      (a, b) =>
        (a.host === "doi.org" ? 1 : b.host === "doi.org" ? -1 : 0) ||
        b.items.length - a.items.length ||
        a.name.localeCompare(b.name),
    );

  const body = (
    <div className="entity-sources-grid">
      {groups.map(g => (
        <div key={g.host} className="entity-source-group">
          <div className="entity-source-host">
            {g.name} <small>· {count(g.items.length)}</small>
          </div>
          <ul className="entity-source-list">
            {g.items.map(l => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer" className="u-link">
                  {l.label} <ArrowUpRight size={12} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <section className="section-block" data-curated-sources>
      <div className="section-label">Sources ({count(valid.length)})</div>
      {valid.length > 18 ? (
        <details className="fold" style={{ marginTop: 0 }}>
          <summary>
            Show all {count(valid.length)} curated sources across {count(groups.length)} publishers{" "}
            <ChevronDown size={14} />
          </summary>
          <div className="fold-body">{body}</div>
        </details>
      ) : (
        body
      )}
    </section>
  );
}

const CARGO_KIND_LABEL: Record<string, string> = {
  "small-molecule": "Small-molecule drug",
  protein: "Protein",
  oligonucleotide: "Oligonucleotide",
  radionuclide: "Radioactive atom",
  other: "Other cargo",
};

const REG_CLAIM_TYPE_LABEL: Record<string, string> = {
  "laboratory-certification": "Laboratory certification",
  "development-designation": "Development designation",
  "marketing-authorization": "Approved for sale",
  clearance: "Cleared",
  "emergency-authorization": "Emergency authorisation",
  "conformity-mark": "Conformity mark",
  "registration-listing": "Registered",
  "laboratory-developed": "Laboratory-developed test",
  "research-use": "Research use only",
  withdrawal: "Withdrawn",
  other: "Other",
};

const REG_SUBJECT_TYPE_LABEL: Record<string, string> = {
  laboratory: "Laboratory",
  product: "Test product",
  "test-system": "Test system",
};

const ACCESS_COUNTRY_LABEL: Record<string, string> = {
  US: "United States",
  UK: "United Kingdom",
  EU: "European Union",
  JP: "Japan",
  CN: "China",
  DE: "Germany",
  FR: "France",
  CA: "Canada",
  AU: "Australia",
  KR: "South Korea",
};

function ObservationSourcesRow({
  sources,
  checkedOn,
  sourceDate,
  sourceVersion,
}: {
  sources: Fields[];
  checkedOn?: string;
  sourceDate?: string;
  sourceVersion?: string;
}) {
  const validLinks = sources
    .map(s => ({ label: text(s.label), href: safeExternalHref(text(s.url)) }))
    .filter((s): s is { label: string; href: string } => Boolean(s.href));
  if (!validLinks.length && !checkedOn) return null;
  return (
    <div className="u-card-foot">
      <div className="entity-source-links">
        {validLinks.map((s, idx) => (
          <a key={idx} href={s.href} target="_blank" rel="noreferrer" className="u-link">
            {s.label || externalUrlLabel(s.href)} <ArrowUpRight size={12} />
          </a>
        ))}
      </div>
      {checkedOn && (
        <span className="u-card-meta">
          Checked {checkedOn}
          {sourceDate ? ` · dated ${sourceDate}` : ""}
          {sourceVersion ? ` · ${sourceVersion}` : ""}
        </span>
      )}
    </div>
  );
}

function SummaryProse({ value }: { value: string }) {
  const paragraphs = value
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);
  if (!paragraphs.length) return null;
  return (
    <div className="entity-prose">
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

function SpecGrid({ pairs }: { pairs: [string, ReactNode][] }) {
  const visible = pairs.filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (!visible.length) return null;
  return (
    <dl className="spec-grid">
      {visible.map(([k, v]) => (
        <Fragment key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function ChemicalObservationsBlock({ observations }: { observations: Fields[] }) {
  if (!observations.length) return null;
  return (
    <section className="section-block">
      <div className="section-label">Scoped chemical observations ({observations.length})</div>
      <div className="u-stack">
        {observations.map((obs, idx) => {
          const prop = text(obs.property);
          const species = text(object(obs.species).name);
          const conjugate = text(object(obs.conjugate).name);
          const sources = objectList(obs.sources);
          return (
            <article key={idx} className="u-card">
              <div className="u-card-top">
                <span className="u-card-kind">{label(prop || "observation")}</span>
                {text(obs.evidenceType) && (
                  <span className="u-role-tag is-neutral">{label(text(obs.evidenceType))}</span>
                )}
              </div>
              <p className="u-card-stmt">{text(obs.statement)}</p>
              <div className="u-card-meta">
                {[species && `Species: ${species}`, conjugate && `Conjugate: ${conjugate}`, text(obs.method)]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              {text(obs.limitation) && <p className="entity-caveat-line">{text(obs.limitation)}</p>}
              {sources.length > 0 && (
                <div className="u-card-foot">
                  <div className="entity-source-links">
                    {sources.map((s, si) => {
                      const href = safeExternalHref(text(s.url));
                      return href ? (
                        <a key={si} href={href} target="_blank" rel="noreferrer" className="u-link">
                          {text(s.label) || externalUrlLabel(href)} <ArrowUpRight size={12} />
                        </a>
                      ) : null;
                    })}
                  </div>
                  {text(obs.checkedOn) && <span className="u-card-meta">Checked {text(obs.checkedOn)}</span>}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* -------------------- Per-kind Editorial Templates -------------------- */

function PaperOverview({ data, onJumpSource }: { data: EntityDetail; onJumpSource: () => void }) {
  const p = data.payload;
  const findings = stringList(p.findings);
  const caveats = stringList(p.caveats);
  const whatItMeans = text(p.whatItMeans);
  const timing = object(p.analysisTiming);
  const funded = object(p.fundedBy);
  const endpoints = objectList(p.endpoints);
  const biomarkers = objectList(p.biomarkerDefinitions);
  const cohorts = objectList(p.cohorts);
  const studyDesign = object(p.studyDesign);
  const allocation = object(studyDesign.allocation);

  const timingText = [
    text(timing.dataCutoff) && `Cutoff ${text(timing.dataCutoff)}`,
    typeof timing.medianFollowUpMonths === "number" && `Median follow-up ${timing.medianFollowUpMonths} mo`,
    text(timing.population),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      {whatItMeans && (
        <section className="section-block">
          <div className="section-label">What it means</div>
          <div className="entity-callout">
            <p>{whatItMeans}</p>
          </div>
        </section>
      )}

      <section className="section-block">
        <div className="section-label">Bibliographic details</div>
        <SpecGrid
          pairs={[
            ["Authors", text(p.authors)],
            ["Journal", [text(p.journal), data.entity.year ? String(data.entity.year) : ""].filter(Boolean).join(" · ")],
            ["Study type", [paperTypeDisplay(data.entity.paperType), text(p.studyRole) && label(text(p.studyRole))].filter(Boolean).join(" · ")],
            ["Participants", typeof p.participants === "number" ? count(p.participants) : ""],
            ["Analysis timing", timingText],
            [
              "Allocation",
              [text(allocation.method) && label(text(allocation.method)), text(allocation.ratio), text(allocation.masking) && label(text(allocation.masking))]
                .filter(Boolean)
                .join(" · "),
            ],
            [
              "Funding",
              stringList(funded.sources).length
                ? `${stringList(funded.sources).join(", ")}${funded.industry === true ? " (industry)" : ""}`
                : "",
            ],
          ]}
        />
        {data.entity.pmid && (
          <div style={{ marginTop: 12 }}>
            <button type="button" className="article-cta" onClick={onJumpSource}>
              <BookOpen size={14} /> Read full source article (Europe PMC)
            </button>
          </div>
        )}
      </section>

      {findings.length > 0 && (
        <section className="section-block">
          <div className="section-label">Key findings</div>
          <ul className="entity-bullets">
            {findings.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </section>
      )}

      {caveats.length > 0 && (
        <section className="section-block">
          <div className="section-label is-rust">Caveats &amp; limitations</div>
          <ul className="entity-bullets is-caveat">
            {caveats.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {endpoints.length > 0 && (
        <section className="section-block">
          <div className="section-label">Defined endpoints ({endpoints.length})</div>
          <div className="safety-scroll">
            <table className="safety-table">
              <thead>
                <tr>
                  <th scope="col">Endpoint</th>
                  <th scope="col">Role</th>
                  <th scope="col">Definition</th>
                </tr>
              </thead>
              <tbody>
                {endpoints.map((ep, i) => (
                  <tr key={i}>
                    <td><strong>{text(ep.name)}</strong></td>
                    <td>{text(ep.role) ? label(text(ep.role)) : "—"}</td>
                    <td>{text(ep.definition) || text(ep.population) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {biomarkers.length > 0 && (
        <section className="section-block">
          <div className="section-label">Biomarker assays ({biomarkers.length})</div>
          <div className="u-stack">
            {biomarkers.map((bm, i) => (
              <article key={i} className="u-card">
                <div className="u-card-top">
                  <span className="u-card-kind">{text(bm.name)}</span>
                  {text(bm.cutoffBasis) && <span className="u-role-tag is-neutral">{label(text(bm.cutoffBasis))}</span>}
                </div>
                <p className="u-card-stmt">{text(bm.method)}</p>
                {text(bm.positivity) && <div className="u-card-meta">Positivity: {text(bm.positivity)}</div>}
              </article>
            ))}
          </div>
        </section>
      )}

      {cohorts.length > 0 && (
        <section className="section-block">
          <div className="section-label">Study cohorts ({cohorts.length})</div>
          <div className="u-stack">
            {cohorts.map((c, i) => (
              <article key={i} className="u-card">
                <div className="u-card-top">
                  <span className="u-card-kind">{text(c.role) ? label(text(c.role)) : "Cohort"}</span>
                  {typeof c.n === "number" && <span className="u-card-meta">n = {count(c.n)}</span>}
                </div>
                <h4 className="u-card-title">{text(c.name)}</h4>
                {text(c.description) && <p className="u-card-meta">{text(c.description)}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}

      <PaperBackfillSection
        pmid={data.entity.pmid}
        paperTitle={data.entity.name}
        entityId={data.entity.entityId}
      />
    </>
  );
}

function TrialOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const arms = objectList(p.arms);
  const participation = objectList(p.participation)[0];
  const allocation = object(p.allocation);
  const enrolled = typeof p.enrolled === "number" ? count(p.enrolled) : "";
  const enrolledBasis = text(p.enrolledBasis);
  const enrolledNote = text(p.enrolledNote);
  const studies = objectList(p.participation);
  const registry = p.nct ? studies.find(row => row.nct === p.nct) : studies.length === 1 ? studies[0] : undefined;
  const estimated = (!enrolledBasis || enrolledBasis === "registry") &&
    registry?.enrolmentType === "ESTIMATED" && registry.enrolment === p.enrolled;

  return (
    <>
      {text(p.result) && (
        <section className="section-block">
          <div className="section-label">Headline result</div>
          <div className="entity-callout">
            <p>{text(p.result)}</p>
          </div>
        </section>
      )}

      <section className="section-block">
        <div className="section-label">Trial overview</div>
        <SpecGrid
          pairs={[
            ["Setting", text(p.setting)],
            ["Phase", phaseDisplay(data.entity.phase || text(p.phase))],
            ["Design", [text(p.design) && label(text(p.design)), text(allocation.method) && label(text(allocation.method)), text(allocation.ratio)].filter(Boolean).join(" · ")],
            ["Sponsor", text(p.sponsor)],
            [
              estimated ? "Estimated enrollment" : "Enrollment",
              enrolled ? (
                <span>
                  {enrolled}
                  {enrolledBasis && enrolledBasis !== "registry" ? ` (${enrolledBasis})` : ""}
                  {enrolledNote && <span className="entity-sub-note">{enrolledNote}</span>}
                </span>
              ) : (
                ""
              ),
            ],
            ["Started", text(p.started)],
            ["Reported", typeof p.yearReported === "number" ? String(p.yearReported) : ""],
            ["Replication", text(p.replication)],
          ]}
        />
      </section>

      {arms.length > 0 && (
        <section className="section-block">
          <div className="section-label">Designed arms ({arms.length})</div>
          <div className="u-stack">
            {arms.map((arm, idx) => {
              const reg = objectList(arm.regimen);
              return (
                <article key={idx} className="u-card">
                  <div className="u-card-top">
                    <span className="u-card-kind">{text(arm.role) ? label(text(arm.role)) : "Arm"}</span>
                    {typeof arm.n === "number" && <span className="u-card-meta">n = {count(arm.n)}</span>}
                  </div>
                  <h4 className="u-card-title">{text(arm.name)}</h4>
                  {text(arm.description) && <p className="u-card-meta">{text(arm.description)}</p>}
                  {reg.length > 0 && (
                    <div className="entity-regimen-list">
                      {reg.map((r, ri) => {
                        const drugId = text(r.drugId);
                        const detail = [text(r.dose), text(r.route), text(r.schedule), text(r.duration)]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <div key={ri} className="entity-regimen-row">
                            {drugId ? (
                              <a href={entityHref(drugId, "drug")} className="u-link">
                                {text(r.agent)}
                              </a>
                            ) : (
                              <strong>{text(r.agent)}</strong>
                            )}
                            {detail && <span>{detail}</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <ProtocolSummarySection payload={p} />
      <TrialSpecSection trialSpec={data.trialSpec} />
      {data.entity.pmid && (
        <PaperBackfillSection
          pmid={data.entity.pmid}
          paperTitle={data.entity.name}
          entityId={data.entity.entityId}
        />
      )}

      {participation && (
        <section className="section-block">
          <div className="section-label">Registry snapshot (ClinicalTrials.gov)</div>
          <SpecGrid
            pairs={[
              ["Overall status", text(participation.overallStatus) ? label(text(participation.overallStatus)) : ""],
              ["Lead sponsor", text(participation.leadSponsor)],
              [
                "Sites",
                typeof participation.siteCount === "number"
                  ? `${count(participation.siteCount)} total${
                      typeof participation.recruitingSiteCount === "number" && participation.recruitingSiteCount > 0
                        ? ` (${count(participation.recruitingSiteCount)} recruiting)`
                        : ""
                    }`
                  : "",
              ],
              ["Eligibility", [text(participation.sex), text(participation.minimumAge) && `min ${text(participation.minimumAge)}`, text(participation.maximumAge) && `max ${text(participation.maximumAge)}`].filter(Boolean).join(" · ")],
              ["Countries", stringList(participation.countries).slice(0, 12).join(", ")],
              ["Last updated", text(participation.lastUpdatePosted)],
            ]}
          />
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}
    </>
  );
}

function TrialOutcomesTab({ outcomes }: { outcomes: Fields[] }) {
  if (!outcomes.length) {
    return <div className="empty">No structured trial outcome rows recorded yet.</div>;
  }
  const sorted = [...outcomes].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));
  return (
    <section className="section-block">
      <div className="section-label">Structured outcomes ({sorted.length})</div>
      <div className="u-stack">
        {sorted.map((o, idx) => {
          const arms = objectList(o.arms);
          const unit = text(o.unit) || "months";
          const maxVal = Math.max(
            ...arms.map(a => (typeof a.value === "number" ? a.value : 0)),
            unit === "%" ? 100 : 1,
          );
          const ci = Array.isArray(o.ci) && o.ci.length === 2 ? `${o.ci[0]}–${o.ci[1]}` : "";
          const hrLine = [
            typeof o.hr === "number" ? `HR ${o.hr}` : "",
            ci ? `95% CI ${ci}` : "",
            text(o.p) ? `p ${text(o.p).startsWith("<") || text(o.p).startsWith("=") ? text(o.p) : `= ${text(o.p)}`}` : "",
          ]
            .filter(Boolean)
            .join(" · ");
          const sourceHref = safeExternalHref(text(o.source));

          const endpointTerms = detectClinicalTermIds(text(o.endpoint));
          const statTerms = [
            ...(typeof o.hr === "number" ? (["hr"] as const) : []),
            ...(ci ? (["ci-95"] as const) : []),
          ];

          return (
            <article key={idx} className="u-card">
              <div className="u-card-top">
                <span className="u-card-kind">
                  {o.primary ? "Primary endpoint" : "Secondary / exploratory"}
                  {endpointTerms.map(termId => (
                    <Fragment key={termId}>
                      {" "}
                      <ClinicalTermTip term={termId} />
                    </Fragment>
                  ))}
                </span>
                {hrLine && (
                  <span className="u-role-tag is-supported">
                    {hrLine}
                    {statTerms.map(termId => (
                      <Fragment key={termId}>
                        {" "}
                        <ClinicalTermTip term={termId} />
                      </Fragment>
                    ))}
                  </span>
                )}
              </div>
              <h4 className="u-card-title">{text(o.endpoint)}</h4>
              <div className="outcome-bars">
                {arms.map((a, ai) => {
                  const val = typeof a.value === "number" ? a.value : null;
                  const pct = val != null ? Math.min(100, Math.max(3, (val / maxVal) * 100)) : 0;
                  return (
                    <div key={ai} className="outcome-arm">
                      <div className="outcome-arm-head">
                        <span>
                          {text(a.name)}
                          {typeof a.n === "number" ? ` (n=${count(a.n)})` : ""}
                        </span>
                        <strong>
                          {val != null ? `${val} ${unit === "%" ? "%" : unit}` : text(a.note) || "—"}
                        </strong>
                      </div>
                      {val != null && (
                        <div className="bar-track">
                          <div className={"bar-fill" + (ai > 0 ? " is-alt" : "")} style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {(text(o.dataCutoff) || typeof o.medianFollowUpMonths === "number" || sourceHref) && (
                <div className="u-card-foot">
                  <span className="u-card-meta">
                    {[
                      text(o.dataCutoff) && `Cutoff ${text(o.dataCutoff)}`,
                      typeof o.medianFollowUpMonths === "number" && `Median follow-up ${o.medianFollowUpMonths} mo`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {sourceHref && (
                    <a href={sourceHref} target="_blank" rel="noreferrer" className="u-link">
                      Source <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function DrugOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const dosing = object(p.dosing);
  const dosingSource = safeExternalHref(text(dosing.source));
  const mechanismSteps = stringList(p.mechanismSteps);
  const comp = object(p.conjugateComposition);
  const deliveryTargetIds = stringList(comp.deliveryTargetIds);
  const compPayloads = objectList(comp.payloads);
  const rawPayload = text(p.payload);
  const rawLinker = text(p.linker);
  const primaryCompChem = text(object(compPayloads[0]?.chemical).name);
  const payloadMatch = matchPayloadFamily(rawPayload || primaryCompChem);
  const hasConjugate = compPayloads.length > 0 || deliveryTargetIds.length > 0 || Boolean(rawPayload || rawLinker);

  return (
    <>
      <section className="section-block">
        <div className="section-label">Drug profile</div>
        <SpecGrid
          pairs={[
            ["Modality", text(p.modality)],
            ["Brand / code", [text(p.brand), text(p.code)].filter(Boolean).join(" · ")],
            ["Mechanism", text(p.mechanism)],
            ["Role", p.supportive === true ? "Supportive care medicine" : ""],
          ]}
        />
      </section>

      {mechanismSteps.length > 0 && (
        <section className="section-block">
          <div className="section-label">How it works ({mechanismSteps.length} steps)</div>
          <ol className="entity-steps">
            {mechanismSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {hasConjugate && (
        <section className="section-block" data-conjugate-composition>
          <div className="section-label">Conjugate &amp; payload architecture</div>
          {compPayloads.length > 0 ? (
            <div className="u-stack">
              {deliveryTargetIds.length > 0 && (
                <div className="estimate-box">
                  <div className="estimate-kicker">Delivery target</div>
                  <div className="entity-ref-row" style={{ marginTop: 6 }}>
                    {deliveryTargetIds.map(tid => (
                      <a key={tid} href={entityHref(tid, "target")} className="entity-mini-pill">
                        {label(tid)}
                      </a>
                    ))}
                    {rawLinker && <span className="u-card-meta">Linker: {rawLinker}</span>}
                  </div>
                </div>
              )}

              {compPayloads.map((cp, idx) => {
                const chem = object(cp.chemical);
                const chemName = text(chem.name);
                const chemEntityId = text(chem.entityId);
                const cargoKind = text(cp.cargoKind);
                const classIds = stringList(cp.classIds);
                const molTargets = objectList(cp.molecularTargets);
                const attached = text(cp.attachedSpecies);
                const released = objectList(cp.releasedSpecies);
                const loadings = objectList(cp.loadingObservations);
                const cpMatch = matchPayloadFamily(chemName || chemEntityId);
                const cpSources = objectList(cp.sources);

                return (
                  <article key={text(cp.id) || idx} className="u-card">
                    <div className="u-card-top">
                      <span className="u-card-kind">
                        {CARGO_KIND_LABEL[cargoKind] ?? (cargoKind ? label(cargoKind) : "Payload")}
                      </span>
                      {cpMatch && (
                        <a href={filterClaimsHref({ payload: cpMatch.familyId })} className="u-link">
                          Claims for {cpMatch.label} <ArrowRight size={12} />
                        </a>
                      )}
                    </div>
                    <h4 className="u-card-title">
                      {chemEntityId ? (
                        <a href={entityHref(chemEntityId, "term")} className="u-link">
                          {chemName || label(chemEntityId)}
                        </a>
                      ) : cpMatch ? (
                        <a href={entityHref(cpMatch.termId, "term")} className="u-link">
                          {chemName || cpMatch.label}
                        </a>
                      ) : (
                        chemName || "Conjugated payload"
                      )}
                    </h4>
                    {text(cp.mechanism) && <p className="entity-prose-sm">{text(cp.mechanism)}</p>}

                    <div style={{ marginTop: 10 }}>
                      <SpecGrid
                        pairs={[
                          [
                            "Payload class",
                            classIds.length > 0 ? (
                              <div className="entity-ref-row">
                                {classIds.map(cid => (
                                  <a key={cid} href={entityHref(cid, "term")} className="entity-mini-pill">
                                    {label(cid)}
                                  </a>
                                ))}
                              </div>
                            ) : (
                              ""
                            ),
                          ],
                          [
                            "Intracellular target",
                            molTargets.length > 0 ? (
                              <div className="entity-ref-row">
                                {molTargets.map((mt, mi) => {
                                  const mtId = text(mt.entityId);
                                  const mtName = text(mt.name) || label(mtId);
                                  return mtId ? (
                                    <a key={mi} href={entityHref(mtId)} className="entity-mini-pill">
                                      {mtName}
                                    </a>
                                  ) : (
                                    <span key={mi} className="entity-tag-pill">
                                      {mtName}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              ""
                            ),
                          ],
                          ["Attached species", attached],
                          [
                            "Released species",
                            released.length > 0 ? (
                              <ul className="entity-compact-list">
                                {released.map((rs, ri) => (
                                  <li key={ri}>
                                    <strong>{text(object(rs.chemical).name)}</strong>
                                    {text(rs.context) ? `: ${text(rs.context)}` : ""}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              ""
                            ),
                          ],
                          [
                            "Drug-to-antibody ratio",
                            loadings.length > 0 ? (
                              <ul className="entity-compact-list">
                                {loadings.map((lo, li) => {
                                  const unitText =
                                    text(lo.unit) === "payload-molecules/antibody"
                                      ? "payload molecules/antibody"
                                      : text(lo.unit) === "radionuclide-atoms/antibody"
                                        ? "radionuclide atoms/antibody"
                                        : text(lo.unit);
                                  const loSources = objectList(lo.sources);
                                  return (
                                    <li key={li}>
                                      <strong>
                                        {text(lo.value)}
                                        {unitText ? ` ${unitText}` : ""}
                                      </strong>
                                      {text(lo.scope) ? ` · ${text(lo.scope)}` : ""}
                                      {text(lo.method) ? ` (Method: ${text(lo.method)})` : ""}
                                      {text(lo.distributionNote) ? ` — ${text(lo.distributionNote)}` : ""}
                                      {loSources.length > 0 && (
                                        <span className="entity-inline-sources">
                                          {loSources.map((s, si) => {
                                            const href = safeExternalHref(text(s.url));
                                            return href ? (
                                              <a key={si} href={href} target="_blank" rel="noreferrer" className="u-link">
                                                {text(s.label) || externalUrlLabel(href)} <ArrowUpRight size={11} />
                                              </a>
                                            ) : null;
                                          })}
                                        </span>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : (
                              ""
                            ),
                          ],
                        ]}
                      />
                    </div>
                    {text(cp.note) && <p className="entity-sub-note" style={{ marginTop: 8 }}>{text(cp.note)}</p>}
                    <ObservationSourcesRow
                      sources={cpSources}
                      checkedOn={text(cp.checkedOn)}
                      sourceDate={text(cp.sourceDate)}
                      sourceVersion={text(cp.sourceVersion)}
                    />
                  </article>
                );
              })}

              {text(comp.note) && <p className="note" style={{ marginTop: 0 }}>{text(comp.note)}</p>}
              <ObservationSourcesRow
                sources={objectList(comp.sources)}
                checkedOn={text(comp.checkedOn)}
                sourceDate={text(comp.sourceDate)}
                sourceVersion={text(comp.sourceVersion)}
              />
            </div>
          ) : (
            <div className="estimate-box">
              <div className="estimate-kicker">Antibody-drug conjugate composition</div>
              <div className="estimate-val">
                {[rawPayload && `Payload: ${rawPayload}`, rawLinker && `Linker: ${rawLinker}`]
                  .filter(Boolean)
                  .join(" · ") || "Conjugate details"}
              </div>
              {payloadMatch && (
                <div className="subgroup-strip">
                  <a href={entityHref(payloadMatch.termId, "term")} className="u-link">
                    Payload chemistry ({payloadMatch.label}) <ArrowRight size={13} />
                  </a>
                  <a href={filterClaimsHref({ payload: payloadMatch.familyId })} className="u-link">
                    Claims for {payloadMatch.label} <ArrowRight size={13} />
                  </a>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {Object.keys(dosing).length > 0 && (
        <section className="section-block">
          <div className="section-label">Dosing &amp; monitoring</div>
          <SpecGrid
            pairs={[
              ["Route", text(dosing.route)],
              ["Schedule", text(dosing.schedule)],
              ["Modifications", text(dosing.modifications)],
              ["Monitoring", text(dosing.monitoring)],
            ]}
          />
          {dosingSource && (
            <p className="note">
              Source:{" "}
              <a href={dosingSource} target="_blank" rel="noreferrer" className="u-link">
                {dosingSource.includes("dailymed")
                  ? "US prescribing information (DailyMed)"
                  : externalUrlLabel(dosingSource)}{" "}
                <ArrowUpRight size={12} />
              </a>
              . Doses are for orientation; the current label governs.
            </p>
          )}
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}
    </>
  );
}

function DrugRegulatoryTab({ payload }: { payload: Fields }) {
  const approvals = objectList(payload.approvals);
  const events = objectList(payload.regulatoryEvents);
  const regClaims = objectList(payload.regulatoryClaims);
  if (!approvals.length && !events.length && !regClaims.length) {
    return <div className="empty">No regulatory approvals or milestones recorded.</div>;
  }
  return (
    <>
      {approvals.length > 0 && (
        <section className="section-block">
          <div className="section-label">Approvals ({approvals.length})</div>
          <div className="safety-scroll">
            <table className="safety-table">
              <thead>
                <tr>
                  <th scope="col">Region</th>
                  <th scope="col">Year</th>
                  <th scope="col">Indication</th>
                </tr>
              </thead>
              <tbody>
                {approvals.map((a, i) => (
                  <tr key={i}>
                    <td><strong>{text(a.region)}</strong></td>
                    <td>{text(a.year)}</td>
                    <td>
                      {text(a.indication)}
                      {text(a.note) && <span className="entity-sub-note">{text(a.note)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {regClaims.length > 0 && (
        <section className="section-block" data-regulatory-claims>
          <div className="section-label">Scoped regulatory claims ({regClaims.length})</div>
          <div className="u-stack">
            {regClaims.map((rc, i) => {
              const subject = object(rc.subject);
              const claimType = text(rc.claimType);
              const subjectType = text(subject.type);
              const intended = object(rc.intendedUse);
              const diseaseIds = stringList(intended.diseaseIds);
              const therapyIds = stringList(intended.therapyIds);
              return (
                <article key={i} className="u-card">
                  <div className="u-card-top">
                    <span className="u-card-kind">
                      {[REG_SUBJECT_TYPE_LABEL[subjectType] ?? label(subjectType), text(rc.authority), text(rc.jurisdiction)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {claimType && (
                      <span className="u-role-tag is-supported">
                        {REG_CLAIM_TYPE_LABEL[claimType] ?? label(claimType)}
                      </span>
                    )}
                  </div>
                  <h4 className="u-card-title">{text(subject.name)}</h4>
                  {text(rc.scope) && <p className="entity-prose-sm">{text(rc.scope)}</p>}
                  {text(rc.statement) && <p className="u-card-stmt" style={{ marginTop: 6 }}>{text(rc.statement)}</p>}
                  <div style={{ marginTop: 10 }}>
                    <SpecGrid
                      pairs={[
                        [
                          "Cancer",
                          diseaseIds.length > 0 ? (
                            <div className="entity-ref-row">
                              {diseaseIds.map(id => (
                                <a key={id} href={entityHref(id, "cancer")} className="entity-mini-pill">
                                  {label(id)}
                                </a>
                              ))}
                            </div>
                          ) : (
                            ""
                          ),
                        ],
                        [
                          "Paired therapy",
                          therapyIds.length > 0 ? (
                            <div className="entity-ref-row">
                              {therapyIds.map(id => (
                                <a key={id} href={entityHref(id, "drug")} className="entity-mini-pill">
                                  {label(id)}
                                </a>
                              ))}
                            </div>
                          ) : (
                            ""
                          ),
                        ],
                        ["Sample tested", text(intended.specimen)],
                        ["Decision rule", text(intended.decisionRule)],
                        ["Setting", text(intended.setting)],
                        ["In force from", text(rc.effectiveOn)],
                        ["Ended", text(rc.endedOn)],
                      ]}
                    />
                  </div>
                  <ObservationSourcesRow
                    sources={objectList(rc.sources)}
                    checkedOn={text(rc.checkedOn)}
                    sourceDate={text(rc.sourceDate)}
                    sourceVersion={text(rc.sourceVersion)}
                  />
                </article>
              );
            })}
          </div>
        </section>
      )}

      {events.length > 0 && (
        <section className="section-block">
          <div className="section-label">Regulatory timeline ({events.length})</div>
          <ol className="entity-timeline">
            {events.map((ev, i) => {
              const href = safeExternalHref(text(ev.source));
              return (
                <li key={i}>
                  <div className="entity-tl-head">
                    <strong>{text(ev.date)}</strong>
                    <span>{text(ev.region)}</span>
                    <span className="u-role-tag is-neutral">{label(text(ev.type))}</span>
                  </div>
                  <p>{text(ev.note)}</p>
                  {href && (
                    <a href={href} target="_blank" rel="noreferrer" className="u-link">
                      Source <ArrowUpRight size={12} />
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}

function DrugAccessTab({ payload }: { payload: Fields }) {
  const access = objectList(payload.access);
  if (!access.length) return <div className="empty">No cost or access records available.</div>;
  return (
    <section className="section-block" data-drug-access>
      <div className="section-label">Cost &amp; access ({access.length} jurisdictions)</div>
      <div className="safety-scroll">
        <table className="safety-table">
          <thead>
            <tr>
              <th scope="col">Country</th>
              <th scope="col">Reimbursement</th>
              <th scope="col">List price</th>
              <th scope="col">Assistance &amp; source</th>
            </tr>
          </thead>
          <tbody>
            {access.map((a, i) => {
              const countryCode = text(a.country);
              const assistanceHref = safeExternalHref(text(a.assistance));
              const sourceHref = safeExternalHref(text(a.source));
              return (
                <tr key={i}>
                  <td>
                    <strong>{ACCESS_COUNTRY_LABEL[countryCode] ?? countryCode}</strong>
                    {a.generic === true && (
                      <span className="u-role-tag is-supported" style={{ marginLeft: 6 }}>
                        Generic
                      </span>
                    )}
                  </td>
                  <td>{text(a.reimbursement) || "—"}</td>
                  <td>{text(a.listPrice) || <span className="standing-muted">Not disclosed</span>}</td>
                  <td>
                    <div className="entity-source-links">
                      {assistanceHref ? (
                        <a href={assistanceHref} target="_blank" rel="noreferrer" className="u-link">
                          {assistanceHref.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}{" "}
                          <ArrowUpRight size={12} />
                        </a>
                      ) : null}
                      {sourceHref && sourceHref !== assistanceHref ? (
                        <a href={sourceHref} target="_blank" rel="noreferrer" className="u-link">
                          Source <ArrowUpRight size={12} />
                        </a>
                      ) : null}
                      {!assistanceHref && !sourceHref && "—"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        List prices are manufacturer or public-payer figures where disclosed; net prices after rebates are usually
        lower. Reimbursement changes; verify with the payer.
      </p>
    </section>
  );
}

function DrugSafetyTab({ payload }: { payload: Fields }) {
  const toxicity = objectList(payload.toxicity);
  if (!toxicity.length) return <div className="empty">No structured toxicity table recorded.</div>;
  return (
    <section className="section-block">
      <div className="section-label">Reported adverse events ({toxicity.length})</div>
      <div className="safety-scroll">
        <table className="safety-table">
          <thead>
            <tr>
              <th scope="col">Event</th>
              <th scope="col">Any grade</th>
              <th scope="col">Grade ≥3</th>
              <th scope="col">Note / source</th>
            </tr>
          </thead>
          <tbody>
            {toxicity.map((t, i) => {
              const href = safeExternalHref(text(t.source));
              return (
                <tr key={i}>
                  <td><strong>{text(t.event)}</strong></td>
                  <td>{typeof t.anyGradePct === "number" ? `${t.anyGradePct}%` : "—"}</td>
                  <td className={typeof t.grade3PlusPct === "number" && t.grade3PlusPct >= 10 ? "is-high-tox" : ""}>
                    {typeof t.grade3PlusPct === "number" ? `${t.grade3PlusPct}%` : "—"}
                  </td>
                  <td>
                    {text(t.note)}
                    {href && (
                      <>
                        {text(t.note) ? " · " : ""}
                        <a href={href} target="_blank" rel="noreferrer" className="u-link">
                          Source <ArrowUpRight size={12} />
                        </a>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TargetOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const roles = stringList(p.role);
  const whereFound = stringList(p.whereFound);
  const prevalence = objectList(p.prevalence).sort(
    (a, b) => (prevalenceMidpoint(b.pct) ?? -1) - (prevalenceMidpoint(a.pct) ?? -1),
  );
  const xrefs = [
    text(p.hgnc) && { label: text(p.hgnc), href: `https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/${encodeURIComponent(text(p.hgnc))}` },
    text(p.ensembl) && { label: text(p.ensembl), href: `https://www.ensembl.org/id/${encodeURIComponent(text(p.ensembl))}` },
    text(p.uniprot) && { label: `UniProt ${text(p.uniprot)}`, href: `https://www.uniprot.org/uniprotkb/${encodeURIComponent(text(p.uniprot))}/entry` },
    text(p.entrez) && { label: `NCBI ${text(p.entrez)}`, href: `https://www.ncbi.nlm.nih.gov/gene/${encodeURIComponent(text(p.entrez))}` },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <>
      <section className="section-block">
        <div className="section-label">Target classification</div>
        <SpecGrid
          pairs={[
            ["Gene symbol", text(p.symbol)],
            ["Target class", text(p.targetClass) ? label(text(p.targetClass)) : ""],
            ["Roles", roles.length ? roles.map(label).join(" · ") : ""],
            ["Evidence tier", text(p.evidenceTier) ? label(text(p.evidenceTier)) : ""],
            [
              "Specificity",
              [
                text(p.specificity) && label(text(p.specificity)),
                text(p.distribution) && label(text(p.distribution)),
                p.tumourAgnostic === true && "Tumour-agnostic approval",
              ]
                .filter(Boolean)
                .join(" · "),
            ],
            [
              "First described",
              typeof p.firstDescribed === "number"
                ? `${p.firstDescribed}${text(p.firstDescribedNote) ? ` — ${text(p.firstDescribedNote)}` : ""}`
                : "",
            ],
          ]}
        />

        {xrefs.length > 0 && (
          <div className="entity-xref-strip">
            {xrefs.map(x => (
              <a key={x.label} href={x.href} target="_blank" rel="noreferrer" className="entity-mini-pill">
                <code>{x.label}</code> <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        )}

        {text(p.specificityNote) && (
          <details className="fold" style={{ marginTop: 12 }}>
            <summary>
              Specificity rationale &amp; source data <ChevronDown size={14} />
            </summary>
            <div className="fold-body">
              <p className="entity-prose-sm">{text(p.specificityNote)}</p>
            </div>
          </details>
        )}
      </section>

      {text(p.biology) && (
        <section className="section-block">
          <div className="section-label">Biology</div>
          <SummaryProse value={text(p.biology)} />
        </section>
      )}

      {prevalence.length > 0 && (
        <section className="section-block">
          <div className="section-label">Prevalence across cancers ({prevalence.length})</div>
          <div className="prevalence-list">
            {prevalence.map((row, i) => {
              const mid = prevalenceMidpoint(row.pct);
              const cancerId = text(row.cancerId);
              const pctLabel =
                typeof row.pct === "number"
                  ? `${row.pct}%`
                  : /^n\/?a$/i.test(text(row.pct))
                    ? "n/a"
                    : `${text(row.pct)}%`;
              const sourceHref = safeExternalHref(text(row.source));
              return (
                <div key={i} className="prevalence-row">
                  <div className="prevalence-head">
                    <a href={entityHref(cancerId, "cancer")} className="u-link">
                      {label(cancerId)}
                    </a>
                    <strong>{pctLabel}</strong>
                  </div>
                  {mid != null && (
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.max(2, mid)}%` }} />
                    </div>
                  )}
                  {(text(row.measure) || text(row.note) || sourceHref) && (
                    <div className="prevalence-sub">
                      <span>{[text(row.measure), text(row.note)].filter(Boolean).join(" · ")}</span>
                      {sourceHref && (
                        <a href={sourceHref} target="_blank" rel="noreferrer" className="u-link">
                          {externalUrlLabel(sourceHref)} <ArrowUpRight size={12} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {whereFound.length > 0 && (
        <section className="section-block">
          <div className="section-label">Where found</div>
          <ul className="entity-bullets">
            {whereFound.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}
    </>
  );
}

function CancerOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const stateOfArt = stringList(p.stateOfArt);
  const biomarkers = stringList(p.biomarkers);
  const subtypes = stringList(p.subtypes);
  const openProblems = stringList(p.openProblems);
  const history = objectList(p.history);
  const basics = object(p.basics);
  const symptoms = stringList(basics.symptoms);
  const diagnosis = stringList(basics.diagnosis);
  const staging = stringList(basics.staging);

  return (
    <>
      {text(p.burden) && (
        <section className="section-block">
          <div className="section-label">Burden &amp; context</div>
          <div className="entity-callout">
            <p>{text(p.burden)}</p>
          </div>
        </section>
      )}

      {stateOfArt.length > 0 && (
        <section className="section-block">
          <div className="section-label">State of the art</div>
          <ul className="entity-bullets">
            {stateOfArt.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}

      {biomarkers.length > 0 && (
        <section className="section-block">
          <div className="section-label">Key biomarkers ({biomarkers.length})</div>
          <div className="entity-pill-cloud">
            {biomarkers.map((b, i) => (
              <span key={i} className="entity-tag-pill">
                {b}
              </span>
            ))}
          </div>
        </section>
      )}

      {(symptoms.length > 0 || diagnosis.length > 0 || staging.length > 0) && (
        <section className="section-block">
          <div className="section-label">Presentation, diagnosis &amp; staging</div>
          <SpecGrid
            pairs={[
              ["Symptoms", symptoms.length ? symptoms.join(" · ") : ""],
              ["Diagnosis", diagnosis.length ? diagnosis.join(" · ") : ""],
              ["Staging", staging.length ? staging.join(" · ") : ""],
            ]}
          />
        </section>
      )}

      {subtypes.length > 0 && (
        <section className="section-block">
          <div className="section-label">Subtypes</div>
          <ul className="entity-bullets">
            {subtypes.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}

      {openProblems.length > 0 && (
        <section className="section-block">
          <div className="section-label is-rust">Open clinical problems</div>
          <ul className="entity-bullets is-caveat">
            {openProblems.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </section>
      )}

      {history.length > 0 && (
        <section className="section-block">
          <div className="section-label">Milestones ({history.length})</div>
          <ol className="entity-timeline">
            {history.map((h, i) => (
              <li key={i}>
                <div className="entity-tl-head">
                  <strong>{text(h.year)}</strong>
                  <span>{text(h.title)}</span>
                </div>
                {text(h.note) && <p>{text(h.note)}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Clinical summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}
    </>
  );
}

function CancerStandardOfCareTab({ payload }: { payload: Fields }) {
  const soc = objectList(payload.standardOfCare);
  if (!soc.length) {
    return <div className="empty">No standard-of-care rows recorded on this cancer record.</div>;
  }
  return (
    <section className="section-block">
      <div className="section-label">Standard of care ({soc.length} settings)</div>
      <div className="u-stack">
        {soc.map((row, idx) => {
          const guideline = object(row.guideline);
          const refs = stringList(row.refs);
          const gUrl = safeExternalHref(text(guideline.url));
          return (
            <article key={idx} className="u-card">
              <div className="u-card-top">
                <span className="u-card-kind">{text(row.setting)}</span>
                {text(guideline.esmoMcbs) && (
                  <span className="u-role-tag is-supported">ESMO-MCBS {text(guideline.esmoMcbs)}</span>
                )}
              </div>
              <p className="u-card-stmt">{text(row.approach)}</p>
              {text(guideline.nccn) && (
                <div className="u-card-meta">NCCN: {text(guideline.nccn)}</div>
              )}
              {(refs.length > 0 || gUrl) && (
                <div className="u-card-foot">
                  <div className="entity-ref-row">
                    {refs.map(refId => (
                      <a key={refId} href={entityHref(refId)} className="entity-mini-pill">
                        {label(refId)}
                      </a>
                    ))}
                  </div>
                  {gUrl && (
                    <a href={gUrl} target="_blank" rel="noreferrer" className="u-link">
                      {text(guideline.version) || "Guideline"} <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function InstitutionOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const programs = stringList(p.programs);
  const website = safeExternalHref(text(p.website));
  return (
    <>
      <section className="section-block">
        <div className="section-label">Institution details</div>
        <SpecGrid
          pairs={[
            ["Location", [text(p.city), text(p.country)].filter(Boolean).join(", ")],
            ["Type", [text(p.institutionType) && label(text(p.institutionType)), text(p.university)].filter(Boolean).join(" · ")],
            ["NCI designation", text(p.nci) ? label(text(p.nci)) : ""],
            ["Newsweek 2026 Oncology", typeof p.newsweekOncology2026 === "number" ? `#${p.newsweekOncology2026}` : ""],
            [
              "Website",
              website ? (
                <a href={website} target="_blank" rel="noreferrer" className="u-link">
                  {website.replace(/^https?:\/\//, "")} <ArrowUpRight size={12} />
                </a>
              ) : (
                ""
              ),
            ],
          ]}
        />
      </section>

      {programs.length > 0 && (
        <section className="section-block">
          <div className="section-label">Flagship programmes ({programs.length})</div>
          <div className="entity-pill-cloud">
            {programs.map((prog, i) => (
              <span key={i} className="entity-tag-pill">
                {prog}
              </span>
            ))}
          </div>
        </section>
      )}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}
    </>
  );
}

function GenericEntityOverview({ data }: { data: EntityDetail }) {
  const p = data.payload;
  const chemObs = objectList(p.chemicalObservations);
  const omit = new Set([
    "id",
    "kind",
    "name",
    "aka",
    "tldr",
    "summary",
    "status",
    "tags",
    "links",
    "related",
    "cancers",
    "sections",
    "technologies",
    "targets",
    "drugs",
    "companies",
    "institutions",
    "pathways",
    "terms",
    "trials",
    "people",
    "bottlenecks",
    "keyPapers",
    "journals",
    "dependsOn",
    "notes",
    "provenance",
    "chemicalObservations",
  ]);
  const specPairs: [string, ReactNode][] = [];
  for (const [k, v] of Object.entries(p)) {
    if (omit.has(k) || v == null) continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      specPairs.push([label(k), String(v)]);
    } else if (Array.isArray(v) && v.length > 0 && v.every(item => typeof item === "string")) {
      specPairs.push([label(k), (v as string[]).slice(0, 10).join(" · ")]);
    }
  }
  const notes = stringList(p.notes);

  return (
    <>
      {specPairs.length > 0 && (
        <section className="section-block">
          <div className="section-label">Record details</div>
          <SpecGrid pairs={specPairs.slice(0, 14)} />
        </section>
      )}

      {chemObs.length > 0 && <ChemicalObservationsBlock observations={chemObs} />}

      {text(p.summary) && (
        <section className="section-block">
          <div className="section-label">Summary</div>
          <SummaryProse value={text(p.summary)} />
        </section>
      )}

      {notes.length > 0 && (
        <section className="section-block">
          <div className="section-label">Editorial notes</div>
          <ul className="entity-bullets">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/* -------------------- Connected Rail & Claims Tab -------------------- */

function ConnectedGraphList({
  edgesByKind,
  totalEdgesLoaded,
  totalEdgeCount,
  compact = false,
}: {
  edgesByKind: Record<string, Edge[]>;
  totalEdgesLoaded: number;
  totalEdgeCount: number;
  compact?: boolean;
}) {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const dedupedGroups = orderedEdgeGroups(edgesByKind);
  const uniqueLoaded = dedupedGroups.reduce((sum, [, list]) => sum + list.length, 0);
  const groups = dedupedGroups
    .map(([kind, list]) => ({
      kind,
      edges: q
        ? list.filter(e => [e.toName, e.toId, e.relation, kind].join(" ").toLowerCase().includes(q))
        : list,
    }))
    .filter(g => g.edges.length > 0);

  return (
    <div className="connected-panel">
      <div className="section-label">
        Connected graph ({count(uniqueLoaded)}
        {totalEdgeCount > totalEdgesLoaded ? ` of ${count(totalEdgeCount)}` : ""})
      </div>
      {uniqueLoaded > 8 && (
        <label className="search-wrap" style={{ marginBottom: 12 }}>
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            aria-label="Filter connected records"
            placeholder="Filter connections…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
          {filter && (
            <button type="button" className="icon-clear" aria-label="Clear connection filter" onClick={() => setFilter("")}>
              <X size={12} />
            </button>
          )}
        </label>
      )}

      {!groups.length ? (
        <p className="note" style={{ marginTop: 0 }}>
          No connected records match.
        </p>
      ) : (
        <div className="edge-groups">
          {groups.map(({ kind, edges }) => (
            <details key={kind} open={!compact || edges.length <= 12} className="edge-group">
              <summary>
                <span>{kindLabel(kind, true)}</span>
                <small>{count(edges.length)}</small>
              </summary>
              <div className="edge-list">
                {edges.slice(0, compact ? 16 : 60).map(edge => (
                  <a
                    key={`${edge.toId}:${edge.direction}:${edge.relation}`}
                    href={entityHref(edge.toId, edge.toKind)}
                    className="edge-row"
                    title={edge.toTldr}
                  >
                    <strong>{edge.toName}</strong>
                    <small>{edge.relation === "referenced-by" ? "referenced by" : label(edge.relation)}</small>
                  </a>
                ))}
                {compact && edges.length > 16 && (
                  <div className="edge-more">+{edges.length - 16} more in Connected tab</div>
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

function EntityClaimsTab({
  claims,
  totalMatched,
  loading,
  ledgerHref,
  matchingSlices,
}: {
  claims: ClaimRow[];
  totalMatched: number;
  loading: boolean;
  ledgerHref: string;
  matchingSlices: Stats["slices"];
}) {
  return (
    <section className="section-block">
      {matchingSlices.length > 0 && (
        <div className="section-block" style={{ marginBottom: 22 }}>
          <div className="section-label">Clinical decision slices ({matchingSlices.length})</div>
          <div className="u-stack">
            {matchingSlices.map(s => (
              <article key={s.id} className="u-card is-decision">
                <div className="u-card-top">
                  <span className="u-card-kind">{s.id}</span>
                  <a href={decisionHref(s.id)} className="u-link">
                    Open decisions <ArrowRight size={13} />
                  </a>
                </div>
                <h4 className="u-card-title">{s.title}</h4>
                <div className="u-card-meta">
                  {s.decisions} {s.decisions === 1 ? "decision" : "decisions"} · {s.claims} claims
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="entity-claims-head">
        <div className="section-label" style={{ marginBottom: 0 }}>
          Ledger claims ({loading ? "…" : count(totalMatched)})
        </div>
        <a href={ledgerHref} className="u-link">
          Open full claims ledger <ArrowRight size={13} />
        </a>
      </div>

      {loading ? (
        <div className="loading" role="status">
          Finding structured claims…
        </div>
      ) : !claims.length ? (
        <div className="empty" role="status">
          No structured claims indexed for this entity yet.
        </div>
      ) : (
        <div className="u-stack">
          {claims.map(c => (
            <UnifiedClaimCard key={c.key} claim={c} />
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------- Main Dossier Content (pure/SSR-friendly) & Live Wrapper -------------------- */

export function EntityDossierContent({
  data,
  stats,
  tab,
  selectedPmid,
  claims,
  claimsTotal,
  claimsLoading,
  claimsSpec,
  onTabChange,
  onSelectPmid,
}: {
  data: EntityDetail;
  stats: Stats | null;
  tab: string;
  selectedPmid: string;
  claims: ClaimRow[];
  claimsTotal: number;
  claimsLoading: boolean;
  claimsSpec: ReturnType<typeof claimFilterForEntity>;
  onTabChange: (nextTab: string) => void;
  onSelectPmid: (pmid: string) => void;
}) {
  const [focusRow, setFocusRow] = useState<HeadRow | null>(null);
  const [focusConflict, setFocusConflict] = useState(false);

  const { entity: e, payload: p } = data;
  const aka = stringList(p.aka);
  const extLinks = externalLinksForEntity(e, p);
  const outcomes = e.kind === "trial" ? objectList(p.outcomes) : [];
  const approvals = e.kind === "drug" ? objectList(p.approvals) : [];
  const regEvents = e.kind === "drug" ? objectList(p.regulatoryEvents) : [];
  const regClaims = e.kind === "drug" ? objectList(p.regulatoryClaims) : [];
  const toxicity = e.kind === "drug" ? objectList(p.toxicity) : [];
  const access = e.kind === "drug" ? objectList(p.access) : [];
  const soc = e.kind === "cancer" ? objectList(p.standardOfCare) : [];
  const curatedLinks = objectList(p.links);
  const changedPractice = e.kind === "paper" && p.changedPractice === true;
  const dedupedConnectedCount = orderedEdgeGroups(data.edgesByKind).reduce((sum, [, list]) => sum + list.length, 0);
  const connectedBadgeCount = Math.max(dedupedConnectedCount, e.edgeCount > data.totalEdgesLoaded ? e.edgeCount : dedupedConnectedCount);
  const hasPaperResults = e.kind === "paper" || e.kind === "trial";
  const canReadSource = e.kind === "paper" && Boolean(e.pmid || text(object(p.reading).pmcid));

  const matchingSlices =
    e.kind === "cancer" && stats
      ? stats.slices.filter(s => {
          const slug = e.entityId.toLowerCase();
          const group = text(p.group).toLowerCase();
          return (
            s.id.includes(slug) ||
            (group && s.id.startsWith(group)) ||
            s.title.toLowerCase().includes(e.name.toLowerCase().replace(/\s*\(.*\)$/, ""))
          );
        })
      : [];

  const tabs: { id: string; label: string; badge?: string }[] = [{ id: "overview", label: "Overview" }];
  if (e.kind === "trial" && outcomes.length > 0) {
    tabs.push({ id: "outcomes", label: "Outcomes", badge: count(outcomes.length) });
  }
  if (hasPaperResults && (e.resultCount > 0 || data.paperResults.length > 0 || data.linkedPmids.length > 0)) {
    tabs.push({
      id: "results",
      label: "Paper results",
      badge: e.resultCount > 0 ? count(e.resultCount) : count(data.paperResults.length),
    });
  }
  if (canReadSource) {
    tabs.push({ id: "source", label: "Source text", badge: "PMC" });
  }
  if (e.kind === "drug" && (approvals.length > 0 || regEvents.length > 0 || regClaims.length > 0)) {
    tabs.push({
      id: "regulatory",
      label: "Regulatory",
      badge: count(approvals.length + regClaims.length || regEvents.length),
    });
  }
  if (e.kind === "drug" && toxicity.length > 0) {
    tabs.push({ id: "safety", label: "Safety", badge: count(toxicity.length) });
  }
  if (e.kind === "drug" && access.length > 0) {
    tabs.push({ id: "access", label: "Cost & access", badge: count(access.length) });
  }
  if (e.kind === "cancer" && soc.length > 0) {
    tabs.push({ id: "soc", label: "Standard of care", badge: count(soc.length) });
  }
  if (claimsSpec && (claimsLoading || claimsTotal > 0 || matchingSlices.length > 0)) {
    tabs.push({
      id: "claims",
      label: e.kind === "cancer" && matchingSlices.length > 0 ? "Claims & Decisions" : "Claims",
      badge: claimsLoading ? undefined : count(claimsTotal),
    });
  }
  tabs.push({ id: "connected", label: "Connected", badge: count(connectedBadgeCount) });

  const effectiveTab = tabs.some(t => t.id === tab) ? tab : "overview";
  const ledgerHref = claimsSpec ? filterClaimsHref(claimsSpec.ledgerParams) : "/claims";
  const showClaimsBridge = Boolean(claimsSpec && (claimsLoading || claimsTotal > 0));
  const showConnectedRail = effectiveTab !== "connected";
  const showAside = showClaimsBridge || matchingSlices.length > 0 || showConnectedRail;

  const kickerParts = [
    kindLabel(e.kind),
    e.kind === "trial" && phaseDisplay(e.phase),
    e.kind === "paper" && paperTypeDisplay(e.paperType),
    e.kind === "drug" && text(p.modality),
    e.kind === "target" && text(p.symbol),
    e.kind === "cancer" && text(p.group) && label(text(p.group)),
    e.kind === "institution" && [text(p.city), text(p.country)].filter(Boolean).join(", "),
    e.status && label(e.status),
  ].filter(Boolean) as string[];

  const primaryTrialEdge = e.kind === "paper" ? data.edgesByKind.trial?.[0] : undefined;
  const primaryTargetEdge = e.kind === "drug" ? data.edgesByKind.target?.[0] : undefined;

  const openSourceFromResult = (row: HeadRow, conflict: boolean) => {
    setFocusRow(row);
    setFocusConflict(conflict);
    onTabChange("source");
  };

  return (
    <div className="entity-dossier-shell">
      {e.kind === "trial" && (
        <PrintVisitHeader
          surfaceLabel="Clinical trial dossier"
          editionLabel={stats?.editionSeq ? `Edition ${stats.editionSeq}` : undefined}
        />
      )}
      <div className="dossier-bar">
        <div className="dossier-bar-left">
          <a href={entitiesHref(e.kind)} className="back-btn">
            <ArrowLeft size={15} /> {kindLabel(e.kind, true)}
          </a>
          <code className="entity-id-chip" title={e.entityId}>{e.entityId}</code>
        </div>
        <div className="dossier-bar-right">
          {e.kind === "trial" && (
            <>
              <ClinicalTermsGuideButton category="all" />
              <PrintVisitSummaryButton />
            </>
          )}
          <a href={`/graph?node=${encodeURIComponent("entity:" + e.entityId)}`} className="mode-btn">
            Graph <ArrowRight size={13} />
          </a>
          {extLinks.slice(0, 3).map(l => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="mode-btn">
              {l.label} <ArrowUpRight size={13} />
            </a>
          ))}
        </div>
      </div>

      <header className="dossier-head" style={{ borderBottom: 0 }}>
        <div className="dossier-kicker">
          {kickerParts.map((part, i) => (
            <Fragment key={part + i}>
              {i > 0 && <span className="sep">/</span>}
              <span>{part}</span>
            </Fragment>
          ))}
          {changedPractice && <span className="u-role-tag is-supported">Changed practice</span>}
        </div>

        <h1 className="entity-title">{e.name}</h1>

        {aka.length > 0 && (
          <p className="entity-aka">Also known as: {aka.slice(0, 6).join(" · ")}</p>
        )}

        {(text(p.tldr) || e.tldr) && <p className="entity-lede">{text(p.tldr) || e.tldr}</p>}

        <div className="standing-strip">
          <div className="standing-cell">
            <small>{e.kind === "paper" ? "Published" : e.kind === "institution" ? "Recognition" : "Evidence"}</small>
            {e.kind === "paper" ? (
              <strong>{[e.journal, e.year].filter(Boolean).join(" · ") || "Key paper"}</strong>
            ) : e.kind === "institution" ? (
              <strong>
                {[
                  text(p.nci) && `NCI ${label(text(p.nci))}`,
                  typeof p.newsweekOncology2026 === "number" && `Newsweek #${p.newsweekOncology2026}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || label(text(p.institutionType) || "Institution")}
              </strong>
            ) : e.resultCount > 0 ? (
              <span className={"status-mark " + (e.conflictCount > 0 ? "is-contested" : "is-supported")}>
                <i aria-hidden="true" />
                {count(e.resultCount)} {e.resultCount === 1 ? "result" : "results"}
                {e.conflictCount > 0 ? ` · ${count(e.conflictCount)} conflicts` : ""}
              </span>
            ) : (
              <strong>{count(e.edgeCount)} connected records</strong>
            )}
          </div>

          <div className="standing-cell">
            <small>
              {primaryTrialEdge
                ? "Primary trial"
                : primaryTargetEdge
                  ? "Primary target"
                  : claimsSpec
                    ? "Ledger claims"
                    : "Connections"}
            </small>
            {primaryTrialEdge ? (
              <a href={entityHref(primaryTrialEdge.toId, "trial")} className="u-link">
                {primaryTrialEdge.toName} <ArrowRight size={13} />
              </a>
            ) : primaryTargetEdge ? (
              <a href={entityHref(primaryTargetEdge.toId, "target")} className="u-link">
                {primaryTargetEdge.toName} <ArrowRight size={13} />
              </a>
            ) : claimsSpec ? (
              claimsLoading ? (
                <span className="standing-muted">Checking…</span>
              ) : claimsTotal > 0 ? (
                <a href={ledgerHref} className="u-link">
                  {count(claimsTotal)} structured {claimsTotal === 1 ? "claim" : "claims"} <ArrowRight size={13} />
                </a>
              ) : (
                <span className="standing-muted">0 claims</span>
              )
            ) : (
              <strong>{count(e.edgeCount)} edges</strong>
            )}
          </div>

          <div className="standing-cell">
            <small>{e.kind === "trial" ? "Registry" : "Last checked"}</small>
            {e.kind === "trial" && (e.nctId || text(p.nct)) ? (
              <code>{(e.nctId || text(p.nct)).toUpperCase()}</code>
            ) : (
              <strong>{text(p.asOf) || e.entityId}</strong>
            )}
          </div>
        </div>
      </header>

      <div className="dossier-tabs">
        <div className="switch" role="tablist" aria-label="Entity sections">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={effectiveTab === t.id}
              onClick={() => onTabChange(t.id)}
            >
              {t.label}
              {t.badge ? <small className="tab-badge">{t.badge}</small> : null}
            </button>
          ))}
        </div>
      </div>

      <div className={"entity-layout" + (showAside ? "" : " is-single")}>
        <div className="entity-main" key={`${e.entityId}:${effectiveTab}`}>
          {effectiveTab === "overview" && (
            <>
              {e.kind === "paper" ? (
                <PaperOverview data={data} onJumpSource={() => onTabChange("source")} />
              ) : e.kind === "trial" ? (
                <TrialOverview data={data} />
              ) : e.kind === "drug" ? (
                <DrugOverview data={data} />
              ) : e.kind === "target" ? (
                <TargetOverview data={data} />
              ) : e.kind === "cancer" ? (
                <CancerOverview data={data} />
              ) : e.kind === "institution" ? (
                <InstitutionOverview data={data} />
              ) : (
                <GenericEntityOverview data={data} />
              )}

              <CuratedSourcesBlock links={curatedLinks} wikipedia={safeExternalHref(text(p.wikipedia)) ?? undefined} />

              <details className="fold" style={{ marginTop: 22 }}>
                <summary>
                  Raw record JSON <ChevronDown size={14} />
                </summary>
                <div className="fold-body">
                  <pre className="raw-json">{JSON.stringify(p, null, 2)}</pre>
                </div>
              </details>
            </>
          )}

          {effectiveTab === "outcomes" && <TrialOutcomesTab outcomes={outcomes} />}

          {effectiveTab === "results" && (
            <EntityPaperResultsSection
              data={data}
              selectedPmid={selectedPmid}
              onSelectPmid={onSelectPmid}
              onOpenSource={canReadSource ? openSourceFromResult : undefined}
            />
          )}

          {effectiveTab === "source" && canReadSource && (
            <EntitySourceTextTab data={data} focusRow={focusRow} focusConflict={focusConflict} />
          )}

          {effectiveTab === "regulatory" && <DrugRegulatoryTab payload={p} />}

          {effectiveTab === "safety" && <DrugSafetyTab payload={p} />}

          {effectiveTab === "access" && <DrugAccessTab payload={p} />}

          {effectiveTab === "soc" && <CancerStandardOfCareTab payload={p} />}

          {effectiveTab === "claims" && (
            <EntityClaimsTab
              claims={claims}
              totalMatched={claimsTotal}
              loading={claimsLoading}
              ledgerHref={ledgerHref}
              matchingSlices={matchingSlices}
            />
          )}

          {effectiveTab === "connected" && (
            <ConnectedGraphList
              edgesByKind={data.edgesByKind}
              totalEdgesLoaded={data.totalEdgesLoaded}
              totalEdgeCount={e.edgeCount}
            />
          )}
        </div>

        {showAside && (
          <aside className="entity-rail" aria-label="Related evidence and connections">
            {showClaimsBridge && claimsSpec && (
              <div className="entity-bridge-card">
                <a href={ledgerHref} className="u-link">
                  {claimsSpec.label} <ArrowRight size={13} />
                </a>
                <p>
                  {claimsLoading
                    ? "Checking structured claims…"
                    : `${count(claimsTotal)} structured ${claimsTotal === 1 ? "claim" : "claims"} in the editorial ledger.`}
                </p>
              </div>
            )}

            {matchingSlices.length > 0 && (
              <div className="entity-bridge-card">
                <a href={decisionHref(matchingSlices[0]!.id)} className="u-link">
                  Clinical decision models <ArrowRight size={13} />
                </a>
                <p>
                  {matchingSlices.length} decision {matchingSlices.length === 1 ? "slice" : "slices"} mapped to this
                  cancer.
                </p>
              </div>
            )}

            {showConnectedRail && (
              <ConnectedGraphList
                edgesByKind={data.edgesByKind}
                totalEdgesLoaded={data.totalEdgesLoaded}
                totalEdgeCount={e.edgeCount}
                compact
              />
            )}
          </aside>
        )}
      </div>
      {e.kind === "trial" && (
        <PrintVisitFooter
          pagePath={entityHref(e.entityId, "trial")}
          editionLabel={stats?.editionSeq ? `Edition ${stats.editionSeq}` : undefined}
        />
      )}
    </div>
  );
}

export function EntityDossier({
  entityId,
  routeKind,
  stats,
  tab,
  selectedPmid,
  listParams = {},
  onNavigate,
}: {
  entityId: string;
  routeKind: string;
  stats: Stats | null;
  tab: string;
  selectedPmid: string;
  /** Directory list params kept in the URL beside the open record. */
  listParams?: Record<string, string | undefined>;
  onNavigate: (dest: string, replace?: boolean) => void;
}) {
  const entityArgs = { entityId };
  const liveData = useQuery(api.getEntity, entityArgs);
  const data = useSsrFallback(liveData, "getEntity", entityArgs);

  // Normalize `/entities/id/:id` or mismatched kind slugs to canonical `/entities/:kind/:id`
  useEffect(() => {
    if (!data) return;
    if (routeKind !== data.entity.kind || entityId !== data.entity.entityId) {
      const canonical = entityHref(data.entity.entityId, data.entity.kind, {
        ...listParams,
        tab: tab && tab !== "overview" ? tab : undefined,
        pmid: selectedPmid || undefined,
      });
      onNavigate(canonical, true);
    }
    // listParams is rebuilt each render from the same URL, so it is left out of the dependencies.
  }, [data, routeKind, entityId, tab, selectedPmid, onNavigate]);

  const claimsSpec = data
    ? claimFilterForEntity(data.entity, data.payload, data.linkedPmids, stats?.claimFacets)
    : null;
  const needsClaimsQuery = Boolean(claimsSpec && (tab === "claims" || claimsSpec.knownTotal === undefined));
  const claimsArgs =
    needsClaimsQuery && claimsSpec
      ? { ...claimsSpec.queryArgs, limit: tab === "claims" ? claimsSpec.queryArgs.limit ?? 40 : 1 }
      : ("skip" as const);
  const liveClaimsData = useQuery(api.searchClaims, claimsArgs);
  const claimsData = useSsrFallback(liveClaimsData, "searchClaims", claimsArgs);

  useEffect(() => {
    if (data?.entity) {
      document.title = `${data.entity.name} · ${kindLabel(data.entity.kind)} · OnCo`;
    }
  }, [data?.entity]);

  if (data === undefined) {
    return (
      <div className="shell loading" role="status">
        Reading entity record…
      </div>
    );
  }
  if (!data) {
    return (
      <div className="shell empty" role="status">
        <p>
          Entity <code>{entityId}</code> was not found in the live index.
        </p>
        <a href={entitiesHref(routeKind)} className="text-action">
          Browse entity directory <ArrowRight size={14} />
        </a>
      </div>
    );
  }

  const updateParams = (changes: { tab?: string; pmid?: string }) => {
    const nextTab = "tab" in changes ? changes.tab : tab || undefined;
    const nextPmid = "pmid" in changes ? changes.pmid : selectedPmid || undefined;
    onNavigate(
      entityHref(data.entity.entityId, data.entity.kind, {
        ...listParams,
        tab: nextTab && nextTab !== "overview" ? nextTab : undefined,
        pmid: nextPmid || undefined,
      }),
      true,
    );
  };

  return (
    <EntityDossierContent
      data={data}
      stats={stats}
      tab={tab}
      selectedPmid={selectedPmid}
      claims={claimsData?.items ?? []}
      claimsTotal={
        needsClaimsQuery
          ? (claimsData?.totalMatched ?? claimsSpec?.knownTotal ?? 0)
          : (claimsSpec?.knownTotal ?? 0)
      }
      claimsLoading={Boolean(needsClaimsQuery && claimsData === undefined)}
      claimsSpec={claimsSpec}
      onTabChange={nextTab => updateParams({ tab: nextTab })}
      onSelectPmid={pmid => updateParams({ pmid })}
    />
  );
}
