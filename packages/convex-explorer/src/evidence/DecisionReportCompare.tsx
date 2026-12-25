import { Fragment, useMemo } from "react";
import { ArrowLeft, ArrowUpRight, RotateCcw, X } from "lucide-react";
import type {
  BenefitVerdict,
  DecisionCardClaim,
  DecisionCardRow,
  DecisionReportRow,
  TolerabilityAssessmentRow,
  TolerabilityClaimSummaryRow,
  TolerabilityStanding,
} from "../api";
import { humanize } from "../claimView";
import {
  BENEFIT_VERDICT_LABELS,
  COMPARE_VISIT_DISCLAIMER,
  EVIDENCE_FOUNDATION_HEADING,
  OPTION_EXCLUSIONS_HEADING,
  OPTION_EXCLUSIONS_NOTE,
  TOLERABILITY_STANDING_LABELS,
  evaluateCardAgainstFilters,
  evaluateCardDoubts,
  evaluateCardTolerability,
  explainCardIneligibility,
  formatBenefitOutcomeCaveat,
  formatCardApplicability,
  formatClaimCiteLabel,
  formatClinicalLabel,
  formatEvidenceFoundation,
  formatPricedInBenefitNote,
  selectCardDecidingExclusions,
  serializeCompareOptionIds,
} from "./decisionReportModel";
import { claimHref } from "./links";
import { TRUST_META } from "./trust";
import { ClinicalTermTip, ClinicalTermsGuideButton, detectClinicalTermIds } from "./ClinicalTerms";
import { PrintVisitFooter, PrintVisitHeader, PrintVisitSummaryButton } from "./VisitSummaryPrint";

export interface DecisionReportCompareProps {
  report: DecisionReportRow;
  cards: DecisionCardRow[];
  allCards: DecisionCardRow[];
  answers: Record<string, string>;
  onSituationChange: (next: Record<string, string>) => void;
  onSwapOption: (index: number, nextOptionId: string) => void;
  onRemoveOption: (optionId: string) => void;
  onExitCompare: () => void;
  onSelectOption?: (optionId: string) => void;
  claimLinkHref?: (claimId: string) => string;
  litClaimId?: string | null;
  onHighlightClaim?: (claimId: string | null) => void;
}

const TIER_LABELS: Record<DecisionCardClaim["tierDisplay"], string> = {
  high: "High",
  moderate: "Moderate",
  low: "Low",
  "very-low": "Very low",
  guideline: "Guideline",
  untested: "Unmeasured",
};

const ELIGIBILITY_LABELS: Record<"applies" | "undetermined" | "ineligible", string> = {
  applies: "Applies to stated situation",
  undetermined: "May apply (open criteria)",
  ineligible: "Not applicable to stated situation",
};

function formatExclusionSource(source: { kind: string; ref?: string; note?: string }): {
  label: string;
  url?: string;
} | null {
  if (source.kind === "paper" && source.ref) {
    const pmid = source.ref.replace(/^PMID:/i, "").trim();
    if (/^\d+$/.test(pmid)) {
      return { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` };
    }
    return { label: source.ref };
  }
  if (source.kind === "registry" && source.ref) {
    const nct = source.ref.trim();
    if (/^NCT\d{8}$/i.test(nct)) {
      return { label: nct.toUpperCase(), url: `https://clinicaltrials.gov/study/${nct.toUpperCase()}` };
    }
    return { label: nct };
  }
  if ((source.kind === "protocol" || source.kind === "label") && source.ref) {
    return { label: `${humanize(source.kind)} (${source.ref})` };
  }
  if (source.kind === "authored-judgement" && source.note) {
    return { label: source.note };
  }
  return null;
}

function tolerabilityItemsInOrder(t: TolerabilityAssessmentRow): TolerabilityClaimSummaryRow[] {
  return [
    ...t.claims.severeHarm,
    ...t.claims.tolerability,
    ...t.claims.manageable,
    ...t.claims.favorable,
    ...t.quotedClaims,
  ];
}

function TierBadge({ tier }: { tier: DecisionCardClaim["tierDisplay"] }) {
  return <span className={"dr-tier is-" + tier}>{TIER_LABELS[tier] || humanize(tier)}</span>;
}

function BenefitBadge({ verdict }: { verdict: BenefitVerdict }) {
  return <span className={"dr-benefit-badge is-" + verdict}>Benefit: {BENEFIT_VERDICT_LABELS[verdict]}</span>;
}

function TolerabilityBadge({ standing, hasQuotedOnly }: { standing: TolerabilityStanding; hasQuotedOnly?: boolean }) {
  if (standing === "unmeasured" && hasQuotedOnly) {
    return <span className="dr-tol-badge is-quoted">Safety profile quoted</span>;
  }
  if (standing === "unmeasured") return null;
  return (
    <span className={"dr-tol-badge is-" + standing}>
      Tolerability: {TOLERABILITY_STANDING_LABELS[standing]}
    </span>
  );
}

export function DecisionReportCompare({
  report,
  cards,
  allCards,
  answers,
  onSituationChange,
  onSwapOption,
  onRemoveOption,
  onExitCompare,
  onSelectOption,
  claimLinkHref,
  litClaimId,
  onHighlightClaim,
}: DecisionReportCompareProps) {
  const activeFilterCount = Object.values(answers).filter(Boolean).length;

  const activeSituationPairs = useMemo(() => {
    const pairs: Array<{ question: string; answer: string }> = [];
    for (const q of report.questions) {
      const val = answers[q.id];
      if (!val || val === q.unknownValue) continue;
      const opt = q.options.find(o => o.value === val);
      if (opt) pairs.push({ question: q.label, answer: opt.label });
    }
    return pairs;
  }, [report.questions, answers]);

  const evaluated = useMemo(() => {
    return cards.map(card => {
      const eligibility = evaluateCardAgainstFilters(
        card,
        report.questions,
        answers,
        report.situation,
        report.cancerParents,
      );
      const ineligibilityReasons =
        eligibility === "ineligible"
          ? explainCardIneligibility(card, report.questions, answers, report.situation, report.cancerParents)
          : [];
      const applicabilityLines = formatCardApplicability(card);
      const benefitCaveat = formatBenefitOutcomeCaveat(card);
      const tolerability = evaluateCardTolerability(card, report.questions, answers, report.situation);
      const tolerabilityItems = tolerability ? tolerabilityItemsInOrder(tolerability) : [];
      const pricedInNote =
        tolerability && tolerability.standing !== "unmeasured"
          ? formatPricedInBenefitNote(tolerability.pricedInBenefit)
          : null;
      const foundation = formatEvidenceFoundation(card);
      const exclusions = selectCardDecidingExclusions(card);
      const doubts = evaluateCardDoubts(card, report.questions, answers, report.situation);
      const forClaims = card.claims.filter(c => c.role === "for");
      const againstClaims = card.claims.filter(c => c.role === "against");
      const uncertainClaims = card.claims.filter(c => c.role === "uncertain");
      return {
        card,
        eligibility,
        ineligibilityReasons,
        applicabilityLines,
        benefitCaveat,
        tolerability,
        tolerabilityItems,
        pricedInNote,
        foundation,
        exclusions,
        doubts,
        forClaims,
        againstClaims,
        uncertainClaims,
      };
    });
  }, [cards, report.questions, report.situation, report.cancerParents, answers]);

  const pinnedIdSet = useMemo(() => new Set(cards.map(c => c.optionId)), [cards]);
  const compareQuery = serializeCompareOptionIds(cards.map(c => c.optionId));
  const canonicalPath = `/decisions/${report.sliceId}?decision=${encodeURIComponent(report.decisionId)}${
    compareQuery ? `&compare=${encodeURIComponent(compareQuery)}` : ""
  }`;

  return (
    <div className="dr is-compare-view" data-testid="decision-compare-view">
      <PrintVisitHeader
        surfaceLabel="Treatment option comparison"
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />

      <div className="dr-cmp-top-nav">
        <button type="button" className="dr-back" data-testid="exit-compare-btn" onClick={onExitCompare}>
          <ArrowLeft size={15} /> Back to decision report
        </button>
        <div className="dr-kicker-actions">
          <ClinicalTermsGuideButton category="all" />
          <PrintVisitSummaryButton label="Print comparison for visit" testId="print-compare-visit" />
        </div>
      </div>

      <div className="dr-kicker">
        <span>
          {humanize(report.cancer)} · Option comparison ({cards.length} options)
        </span>
      </div>

      <h1 className="dr-title is-compact">{report.questionTitle}</h1>
      {report.title !== report.questionTitle && <p className="dr-subtitle">{report.title}</p>}
      <p className="dr-cmp-neutral-note" data-testid="compare-neutral-note">
        Factual side-by-side summary from the same cited records. OnCo does not rank or choose between options.
      </p>

      {report.questions.length > 0 && (
        <section className="dr-sit-panel" aria-label="Filter options by clinical situation">
          <div className="dr-sit-head">
            <span className="dr-sit-title">
              Tailor to situation
              <small>Updates applicability, safety notes, and doubts live</small>
            </span>
            {activeFilterCount > 0 && (
              <button type="button" className="dr-sit-reset" onClick={() => onSituationChange({})}>
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
          <div className="dr-sit-rows">
            {report.questions.slice(0, 3).map(q => {
              const qTerms = detectClinicalTermIds(q.label);
              return (
                <div key={q.id} className="dr-sit-row">
                  <span className="dr-sit-q">
                    {q.label}
                    {qTerms.map(termId => (
                      <Fragment key={termId}>
                        {" "}
                        <ClinicalTermTip term={termId} />
                      </Fragment>
                    ))}
                  </span>
                  <div className="dr-sit-chips" role="group" aria-label={q.label}>
                    {q.options
                      .filter(o => o.value !== q.unknownValue)
                      .slice(0, 5)
                      .map(opt => {
                        const pressed = answers[q.id] === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            className="dr-sit-chip"
                            aria-pressed={pressed}
                            onClick={() => {
                              const next = { ...answers };
                              if (pressed) delete next[q.id];
                              else next[q.id] = opt.value;
                              onSituationChange(next);
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeSituationPairs.length > 0 && (
        <section className="dr-cmp-print-sit" data-testid="compare-active-situation">
          <strong>Active situation context:</strong>{" "}
          {activeSituationPairs.map(p => `${p.question}: ${p.answer}`).join(" · ")}
        </section>
      )}

      {/* Pinned option headers with swap / remove controls */}
      <div className="dr-cmp-headers" data-testid="compare-option-headers">
        {cards.map((card, index) => (
          <div key={card.optionId} className="dr-cmp-col-head" data-testid={`compare-col-head-${card.optionId}`}>
            <div className="dr-cmp-col-controls">
              <label className="dr-cmp-swap-label">
                <span className="dr-cmp-sr-only">Option {index + 1}</span>
                <select
                  className="dr-cmp-swap-select"
                  aria-label={`Change compared option ${index + 1}`}
                  value={card.optionId}
                  onChange={e => onSwapOption(index, e.target.value)}
                >
                  {allCards.map(opt => (
                    <option
                      key={opt.optionId}
                      value={opt.optionId}
                      disabled={opt.optionId !== card.optionId && pinnedIdSet.has(opt.optionId)}
                    >
                      {opt.shortName}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="dr-cmp-remove-btn"
                aria-label={`Remove ${card.shortName} from comparison`}
                title={`Remove ${card.shortName}`}
                onClick={() => onRemoveOption(card.optionId)}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
            <h2 className="dr-cmp-opt-title">{card.shortName}</h2>
            <p className="dr-cmp-opt-sub">
              {card.studyLabel} · {card.comparisonLabel}
            </p>
            {onSelectOption && (
              <button
                type="button"
                className="dr-cmp-open-card"
                onClick={() => onSelectOption(card.optionId)}
              >
                Open full option card <ArrowUpRight size={12} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Dimension 1: Applicability */}
      <section className="dr-cmp-dim" data-testid="compare-dim-applicability">
        <h3 className="dr-cmp-dim-title">1. Applicability</h3>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, eligibility, ineligibilityReasons, applicabilityLines }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              <div className="dr-cmp-badge-row">
                <span className={`dr-cmp-elig-pill is-${activeFilterCount > 0 ? eligibility : "all"}`}>
                  {activeFilterCount > 0 ? ELIGIBILITY_LABELS[eligibility] : "No situation filter selected"}
                </span>
              </div>
              {ineligibilityReasons.length > 0 && (
                <ul className="dr-cmp-list dr-cmp-inelig-list">
                  {ineligibilityReasons.map((r, idx) => (
                    <li key={idx}>
                      {r.trialLabel ? <strong>{r.trialLabel}: </strong> : null}
                      {r.reason}
                      {r.quote ? <blockquote className="dr-excl-quote">{r.quote}</blockquote> : null}
                    </li>
                  ))}
                </ul>
              )}
              {applicabilityLines.length > 0 && (
                <ul className="dr-cmp-list">
                  {applicabilityLines.slice(0, 3).map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              )}
              {card.requiresPrior.length > 0 && (
                <p className="dr-cmp-meta">
                  <strong>Requires prior:</strong>{" "}
                  {card.requiresPrior.map(r => formatClinicalLabel(r, false)).join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dimension 2: Benefit verdict & OS caveat */}
      <section className="dr-cmp-dim" data-testid="compare-dim-benefit">
        <h3 className="dr-cmp-dim-title">2. Benefit verdict &amp; overall survival caveat</h3>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, benefitCaveat, pricedInNote }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              <div className="dr-cmp-badge-row">
                {card.benefitVerdict ? (
                  <BenefitBadge verdict={card.benefitVerdict} />
                ) : (
                  <span className="dr-cmp-muted-pill">Benefit verdict not rated</span>
                )}
                <TierBadge tier={card.tierDisplay} />
              </div>
              {benefitCaveat && (
                <p className="dr-benefit-caveat" data-testid="compare-benefit-caveat">
                  {benefitCaveat}
                </p>
              )}
              <p className="dr-cmp-prose">{card.cardSummary.text}</p>
              {pricedInNote && (
                <p className="dr-cmp-note" data-testid="compare-priced-in-note">
                  {pricedInNote}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dimension 3: Tolerability & Safety standing */}
      <section className="dr-cmp-dim" data-testid="compare-dim-tolerability">
        <h3 className="dr-cmp-dim-title">3. Tolerability &amp; safety standing</h3>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, tolerability, tolerabilityItems, pricedInNote }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              {tolerability ? (
                <>
                  <div className="dr-cmp-badge-row">
                    <TolerabilityBadge
                      standing={tolerability.standing}
                      hasQuotedOnly={tolerability.standing === "unmeasured" && tolerability.quotedClaims.length > 0}
                    />
                    <span
                      className={
                        "dr-trust-pill " + (tolerability.standing !== "unmeasured" ? "is-checked" : "is-quoted")
                      }
                    >
                      {tolerability.standing !== "unmeasured" ? "checked" : "quoted"}
                    </span>
                  </div>
                  {pricedInNote && <p className="dr-cmp-note">{pricedInNote}</p>}
                  {tolerability.standing === "unmeasured" && tolerability.quotedClaims.length > 0 && (
                    <p className="dr-cmp-note">
                      Safety profile is quoted only and continues to contest benefit until verified against the full source quote.
                    </p>
                  )}
                  {tolerabilityItems.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="dr-cmp-subitem">
                      <p className="dr-cmp-prose">{item.statement}</p>
                      {(item.discontinuationRate || item.doseReductionRate) && (
                        <p className="dr-tol-rates">
                          {item.discontinuationRate ? `Treatment stopped: ${item.discontinuationRate}` : ""}
                          {item.discontinuationRate && item.doseReductionRate ? ". " : ""}
                          {item.doseReductionRate ? `Dose reduced: ${item.doseReductionRate}` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <div className="dr-cmp-badge-row">
                  <span className="dr-cmp-muted-pill">
                    Tolerability: {TOLERABILITY_STANDING_LABELS.unmeasured}
                  </span>
                </div>
              )}
              {card.watchFor && (
                <p className="dr-cmp-prose dr-cmp-watch">{card.watchFor.text}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dimension 4: Evidence foundation & primary trial(s) */}
      <section className="dr-cmp-dim" data-testid="compare-dim-evidence">
        <h3 className="dr-cmp-dim-title">4. {EVIDENCE_FOUNDATION_HEADING} &amp; primary trial(s)</h3>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, foundation, forClaims }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              <div className="dr-cmp-badge-row">
                <TierBadge tier={card.tierDisplay} />
                <span className="dr-cmp-study-pill">{card.studyLabel}</span>
              </div>
              <p className="dr-cmp-meta">{card.comparisonLabel}</p>
              {foundation && (
                <div className="dr-cmp-foundation" data-testid="compare-evidence-foundation">
                  <strong>{foundation.headline}</strong>
                  <p className="dr-cmp-meta">{foundation.studyMeta}</p>
                  <p className="dr-cmp-note">{foundation.whatWouldChange}</p>
                </div>
              )}
              {(card.papers.length > 0 || card.trials.length > 0) && (
                <div className="dr-cmp-links">
                  {card.papers.slice(0, 4).map(p => (
                    <a key={p.pmid} href={p.url} target="_blank" rel="noreferrer" className="dr-source-chip">
                      PubMed · {p.pmid} <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  ))}
                  {card.trials.slice(0, 3).map(t => (
                    <a key={t.nctId} href={t.url} target="_blank" rel="noreferrer" className="dr-source-chip">
                      {t.nctId} <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
              {forClaims.length > 0 && (
                <div className="dr-cite-row">
                  {forClaims.slice(0, 3).map(c => {
                    const href = claimLinkHref
                      ? claimLinkHref(c.id)
                      : claimHref({ claimId: c.id, sliceId: card.sliceId });
                    const isLit = litClaimId === c.id;
                    return (
                      <a
                        key={c.id}
                        href={href}
                        className={"dr-cite-chip" + (isLit ? " is-lit" : "")}
                        onMouseEnter={() => onHighlightClaim?.(c.id)}
                        onMouseLeave={() => onHighlightClaim?.(null)}
                        title={`Inspect claim ${c.id}`}
                      >
                        {formatClaimCiteLabel(c.id)}
                        <ArrowUpRight size={11} aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dimension 5: Checked trial exclusions */}
      <section className="dr-cmp-dim" data-testid="compare-dim-exclusions">
        <h3 className="dr-cmp-dim-title">5. {OPTION_EXCLUSIONS_HEADING}</h3>
        <p className="dr-excl-note" data-testid="compare-exclusions-note">
          {OPTION_EXCLUSIONS_NOTE}
        </p>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, exclusions }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              {exclusions.items.length > 0 ? (
                <>
                  <p className="dr-cmp-meta">
                    {exclusions.totalCheckedExclusions > exclusions.items.length
                      ? `Showing ${exclusions.items.length} of ${exclusions.totalCheckedExclusions} checked exclusions`
                      : `${exclusions.items.length} checked ${exclusions.items.length === 1 ? "exclusion" : "exclusions"}`}
                  </p>
                  <ul className="dr-excl-list">
                    {exclusions.items.map(excl => {
                      const src = formatExclusionSource(excl.source);
                      return (
                        <li
                          key={excl.ruleId}
                          className="dr-excl-item"
                          data-rule-id={excl.ruleId}
                          data-trial-id={excl.trialId}
                        >
                          <div className="dr-excl-item-head">
                            <strong>{excl.trialLabel}</strong>
                            <span className="dr-trust-pill is-checked" title={TRUST_META.checked.title}>
                              checked
                            </span>
                            {excl.reachLabel && <span className="dr-excl-reach">{excl.reachLabel}</span>}
                            {src &&
                              (src.url ? (
                                <a href={src.url} target="_blank" rel="noreferrer" className="dr-set-aside-src">
                                  {src.label} <ArrowUpRight size={11} aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="dr-set-aside-src">{src.label}</span>
                              ))}
                          </div>
                          <blockquote className="dr-excl-quote" data-testid="compare-exclusion-quote">
                            {excl.quote}
                          </blockquote>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="dr-cmp-meta">No checked trial exclusions recorded for this option.</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Dimension 6: Open questions & counter-evidence / doubts */}
      <section className="dr-cmp-dim" data-testid="compare-dim-doubts">
        <h3 className="dr-cmp-dim-title">6. Open questions &amp; counter-evidence</h3>
        <div className="dr-cmp-grid">
          {evaluated.map(({ card, doubts, againstClaims, uncertainClaims }) => (
            <div key={card.optionId} className="dr-cmp-cell" data-option-id={card.optionId}>
              <div className="dr-cmp-cell-opt">{card.shortName}</div>
              <div className="dr-cmp-badge-row">
                <span className="dr-cmp-count-pill">
                  {doubts.openDefeaters.length}{" "}
                  {doubts.openDefeaters.length === 1 ? "open objection" : "open objections"}
                </span>
                <span className="dr-cmp-count-pill">
                  {uncertainClaims.length} {uncertainClaims.length === 1 ? "open gap" : "open gaps"}
                </span>
                {againstClaims.length > 0 && (
                  <span className="dr-cmp-count-pill">{againstClaims.length} against</span>
                )}
                {doubts.setAsideDoubts.length > 0 && (
                  <span className="dr-set-aside-tag">
                    {doubts.setAsideDoubts.length} set aside
                  </span>
                )}
              </div>
              {doubts.openDefeaters.length > 0 && (
                <ul className="dr-cmp-list">
                  {doubts.openDefeaters.slice(0, 3).map(d => (
                    <li key={d.id}>
                      <strong>{humanize(d.kind)}:</strong> {d.statement}
                    </li>
                  ))}
                </ul>
              )}
              {uncertainClaims.length > 0 && (
                <ul className="dr-cmp-list">
                  {uncertainClaims.slice(0, 2).map(c => (
                    <li key={c.id}>{c.statement}</li>
                  ))}
                </ul>
              )}
              {doubts.openDefeaters.length === 0 && uncertainClaims.length === 0 && (
                <p className="dr-cmp-meta">No open objections or unmeasured gaps recorded.</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="dr-cmp-disclaimer-box" data-testid="compare-disclaimer">
        <p>{COMPARE_VISIT_DISCLAIMER}</p>
      </section>

      <PrintVisitFooter
        pagePath={canonicalPath}
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
        disclaimer={COMPARE_VISIT_DISCLAIMER}
      />
    </div>
  );
}
