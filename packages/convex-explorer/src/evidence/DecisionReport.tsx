import { Fragment, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Columns2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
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
  CLINICIAN_REVIEW_NOTICE,
  EVIDENCE_FOUNDATION_HEADING,
  MAX_COMPARE_OPTIONS,
  OPTION_EXCLUSIONS_HEADING,
  OPTION_EXCLUSIONS_NOTE,
  TOLERABILITY_STANDING_LABELS,
  evaluateCardAgainstFilters,
  evaluateCardDoubts,
  evaluateCardTolerability,
  evaluateCardTrialCaveats,
  explainCardIneligibility,
  formatBenefitOutcomeCaveat,
  formatCardApplicability,
  formatClaimCiteLabel,
  formatClinicalLabel,
  formatEvidenceFoundation,
  formatPricedInBenefitNote,
  parseCompareOptionIds,
  selectCardDecidingExclusions,
  serializeCompareOptionIds,
} from "./decisionReportModel";
import { DecisionReportCompare } from "./DecisionReportCompare";
import { claimHref } from "./links";
import { parseTrustTier, TRUST_META } from "./trust";
import { TrustPill } from "./TrustLegend";
import { ClinicalTermTip, ClinicalTermsGuideButton, detectClinicalTermIds } from "./ClinicalTerms";
import { PrintVisitFooter, PrintVisitHeader, PrintVisitSummaryButton } from "./VisitSummaryPrint";
import "./decisionReport.css";

export interface DecisionReportProps {
  report: DecisionReportRow;
  /** When set, renders the single compiled option card drill-down (with clean `← Back to decision report`). */
  selectedOptionId?: string | null;
  /** Active situation filter answers (controlled by parent so graph left & report right stay in sync). */
  situationAnswers?: Record<string, string>;
  onSituationChange?: (next: Record<string, string>) => void;
  /** Navigate to a compiled card (`card:<decisionId>/<optionId>`). */
  onSelectOption?: (optionId: string) => void;
  /** Return from a compiled card to the full decision report. */
  onBackToReport?: () => void;
  /** Optional href builder for compiled card links (for real `<a href>` navigation). */
  optionHref?: (optionId: string) => string;
  /** Optional href builder for back-to-decision link. */
  decisionBackHref?: string;
  /** Optional href builder for claim links (defaults to `/claims?claim=...`). */
  claimLinkHref?: (claimId: string) => string;
  /** Hover/click highlight callback to light up the wired claim node in the left graph. */
  litClaimId?: string | null;
  onHighlightClaim?: (claimId: string | null) => void;
  /** Render mode: `"report"` (editorial HTML decision report) or `"evidence"` (structured GRADE ledger). */
  mode?: "report" | "evidence";
  /** URL-backed `?compare=optA,optB` query param for side-by-side option comparison. */
  compareParam?: string;
  /** Callback to sync `?compare=...` in the URL (preserving other query params). */
  onCompareChange?: (compare: string | undefined) => void;
  /** Optional future patient/case evaluation context. */
  evaluationContext?: {
    label: string;
    summaryParagraphs: string[];
    originalQuestion?: string;
  };
}

const TIER_LABELS: Record<DecisionCardClaim["tierDisplay"], string> = {
  high: "High",
  moderate: "Moderate",
  low: "Low",
  "very-low": "Very low",
  guideline: "Guideline",
  untested: "Unmeasured",
};

function TierBadge({ tier }: { tier: DecisionCardClaim["tierDisplay"] }) {
  return <span className={"dr-tier is-" + tier}>{TIER_LABELS[tier] || humanize(tier)}</span>;
}

function BenefitBadge({ verdict }: { verdict: BenefitVerdict }) {
  return (
    <span className={"dr-benefit-badge is-" + verdict}>
      Benefit: {BENEFIT_VERDICT_LABELS[verdict]}
    </span>
  );
}

function OutcomeGradesList({ card }: { card: DecisionCardRow }) {
  if (!card.outcomeGrades) return null;
  const order = ["survival", "progression", "response", "function"] as const;
  return (
    <dl className="dr-outcome-lines" data-testid="outcome-grades-list">
      {order.map(bucket => {
        const line = card.outcomeGrades![bucket];
        return (
          <div key={bucket} className={"dr-outcome-line is-" + line.status}>
            <dt>{line.label}</dt>
            <dd>{line.summary}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function ClinicianReviewBanner() {
  return (
    <p className="dr-review-notice" data-testid="clinician-review-notice" role="note">
      {CLINICIAN_REVIEW_NOTICE}
    </p>
  );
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

function tolerabilityItemsInOrder(t: TolerabilityAssessmentRow): TolerabilityClaimSummaryRow[] {
  return [
    ...t.claims.severeHarm,
    ...t.claims.tolerability,
    ...t.claims.manageable,
    ...t.claims.favorable,
    ...t.quotedClaims,
  ];
}

function ClaimCiteChips({
  claims,
  sliceId,
  claimLinkHref,
  litClaimId,
  onHighlightClaim,
}: {
  claims: string[];
  sliceId: string;
  claimLinkHref?: (claimId: string) => string;
  litClaimId?: string | null;
  onHighlightClaim?: (claimId: string | null) => void;
}) {
  if (!claims.length) return null;
  return (
    <div className="dr-cite-row">
      {claims.slice(0, 4).map(cid => {
        const href = claimLinkHref ? claimLinkHref(cid) : claimHref({ claimId: cid, sliceId });
        const isLit = litClaimId === cid;
        return (
          <a
            key={cid}
            href={href}
            className={"dr-cite-chip" + (isLit ? " is-lit" : "")}
            onMouseEnter={() => onHighlightClaim?.(cid)}
            onMouseLeave={() => onHighlightClaim?.(null)}
            title={`Inspect claim ${cid}`}
          >
            {formatClaimCiteLabel(cid)}
            <ArrowUpRight size={11} />
          </a>
        );
      })}
    </div>
  );
}

function formatDoubtSource(source: { kind: string; ref?: string; note?: string }): { label: string; url?: string } | null {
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

function CardDrillDown({
  report,
  card,
  answers,
  decisionBackHref,
  onBackToReport,
  claimLinkHref,
  litClaimId,
  onHighlightClaim,
}: {
  report: DecisionReportRow;
  card: DecisionCardRow;
  answers: Record<string, string>;
  decisionBackHref?: string;
  onBackToReport?: () => void;
  claimLinkHref?: (claimId: string) => string;
  litClaimId?: string | null;
  onHighlightClaim?: (claimId: string | null) => void;
}) {
  const { openDefeaters: activeOpenDefeaters, setAsideDoubts } = useMemo(
    () => evaluateCardDoubts(card, report.questions, answers, report.situation),
    [card, report.questions, answers, report.situation],
  );
  const trialCaveats = useMemo(
    () => evaluateCardTrialCaveats(card, report.questions, answers, report.situation),
    [card, report.questions, answers, report.situation],
  );
  const tolerability = useMemo(
    () => evaluateCardTolerability(card, report.questions, answers, report.situation),
    [card, report.questions, answers, report.situation],
  );
  const tolerabilityItems = useMemo(
    () => (tolerability ? tolerabilityItemsInOrder(tolerability) : []),
    [tolerability],
  );
  const decidingExclusions = useMemo(() => selectCardDecidingExclusions(card), [card]);
  const foundation = useMemo(() => formatEvidenceFoundation(card), [card]);
  const applicabilityLines = useMemo(() => formatCardApplicability(card), [card]);
  const forClaims = card.claims.filter(c => c.role === "for");
  const againstClaims = card.claims.filter(c => c.role === "against");
  const uncertainClaims = card.claims.filter(c => c.role === "uncertain");

  const renderClaimList = (list: DecisionCardClaim[], roleTone: "for" | "against" | "uncertain") =>
    list.map(c => {
      const href = claimLinkHref ? claimLinkHref(c.id) : claimHref({ claimId: c.id, sliceId: card.sliceId });
      const isLit = litClaimId === c.id;
      return (
        <div
          key={c.id + ":" + c.role}
          className={`dr-ev-claim is-${roleTone}${isLit ? " is-lit" : ""}`}
          onMouseEnter={() => onHighlightClaim?.(c.id)}
          onMouseLeave={() => onHighlightClaim?.(null)}
        >
          <div className="dr-ev-claim-top">
            <span className={`dr-role-pill is-${roleTone}`}>
              {roleTone === "for" ? "For" : roleTone === "against" ? "Against" : "Open gap"}
            </span>
            <TierBadge tier={c.tierDisplay} />
            <a className="dr-ev-claim-link" href={href}>
              Inspect claim <ArrowUpRight size={12} />
            </a>
          </div>
          <p className="dr-ev-claim-text">{c.statement}</p>
          {c.downgrades.length > 0 && (
            <div className="dr-downgrades">
              {c.downgrades.map((d, idx) => (
                <small key={d.domain + idx}>
                  <strong>{humanize(d.domain)} (−{d.steps}):</strong> {d.reason}
                </small>
              ))}
            </div>
          )}
        </div>
      );
    });

  return (
    <div className="dr dr-card-view">
      <PrintVisitHeader
        surfaceLabel="Clinical decision option card"
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
      {decisionBackHref ? (
        <a
          className="dr-back"
          href={decisionBackHref}
          onClick={e => {
            if (onBackToReport && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              onBackToReport();
            }
          }}
        >
          <ArrowLeft size={15} /> Back to decision report
        </a>
      ) : (
        <button type="button" className="dr-back" onClick={onBackToReport}>
          <ArrowLeft size={15} /> Back to decision report
        </button>
      )}

      <div className="dr-kicker">
        <span>
          {card.studyLabel} · {card.comparisonLabel}
        </span>
        <div className="dr-kicker-actions">
          <span className="dr-pill">Compiled option card</span>
          <ClinicalTermsGuideButton category="all" />
          <PrintVisitSummaryButton />
        </div>
      </div>

      <h1 className="dr-title">{card.shortName}</h1>
      {card.label !== card.shortName && <p className="dr-subtitle">{card.label}</p>}

      <p className="dr-prose">{card.detailNarrative.text}</p>

      <div className={tolerability ? "dr-ratings-grid" : "dr-tier-banner"}>
        <div className="dr-rating-box">
          <small>Benefit</small>
          <div className="dr-tier-banner-val">
            {card.benefitVerdict && <BenefitBadge verdict={card.benefitVerdict} />}
            {card.outcomeLabel && (
              <span className="dr-outcome-label" data-testid="outcome-split-label">
                {card.outcomeLabel}
              </span>
            )}
            {card.harmUncertain && (
              <span className="dr-harm-uncertain" data-testid="harm-uncertain-badge">
                Harm uncertain
              </span>
            )}
            {formatBenefitOutcomeCaveat(card) && (
              <span className="dr-benefit-caveat" data-testid="benefit-outcome-caveat">
                {formatBenefitOutcomeCaveat(card)}
              </span>
            )}
            <TierBadge tier={card.tierDisplay} />
            <strong>
              {card.tierDisplay === "guideline"
                ? "Guideline pathway"
                : card.tierDisplay === "untested"
                  ? "Unmeasured"
                  : `${TIER_LABELS[card.tierDisplay]} certainty`}
            </strong>
          </div>
          <OutcomeGradesList card={card} />
          <ClinicianReviewBanner />
          {!tolerability && (
            <div className="dr-tier-rule">
              <small>Rule</small>
              <span>{humanize(card.tierRule)}</span>
            </div>
          )}
        </div>
        {tolerability && (
          <div className={"dr-rating-box dr-tol-box is-" + (tolerability.standing === "unmeasured" && tolerability.quotedClaims.length ? "quoted" : tolerability.standing)}>
            <small>Tolerability and safety</small>
            <div className="dr-tier-banner-val">
              <TolerabilityBadge
                standing={tolerability.standing}
                hasQuotedOnly={tolerability.standing === "unmeasured" && tolerability.quotedClaims.length > 0}
              />
              <span className={"dr-trust-pill " + (tolerability.standing !== "unmeasured" ? "is-checked" : "is-quoted")}>
                {tolerability.standing !== "unmeasured" ? "checked" : "quoted"}
              </span>
            </div>
            {tolerability.standing !== "unmeasured" && formatPricedInBenefitNote(tolerability.pricedInBenefit) && (
              <p className="dr-tol-note">{formatPricedInBenefitNote(tolerability.pricedInBenefit)}</p>
            )}
            {tolerability.standing === "unmeasured" && tolerability.quotedClaims.length > 0 && (
              <p className="dr-tol-note">
                Safety profile is quoted only and continues to contest benefit until verified against the full source quote.
              </p>
            )}
          </div>
        )}
      </div>

      {foundation && (
        <section
          className={`dr-foundation-box is-${foundation.kind}`}
          aria-label={EVIDENCE_FOUNDATION_HEADING}
          data-testid="evidence-foundation-box"
        >
          <small className="dr-foundation-eyebrow">{EVIDENCE_FOUNDATION_HEADING}</small>
          <div className="dr-foundation-head">
            <strong className="dr-foundation-label">{foundation.headline}</strong>
            <span className="dr-foundation-meta">{foundation.studyMeta}</span>
          </div>
          <p className="dr-foundation-note">{foundation.contextNote}</p>
          <p className="dr-foundation-change" data-testid="evidence-foundation-change">
            <strong>What would change this answer:</strong> {foundation.whatWouldChange}
          </p>
        </section>
      )}

      {tolerability && (tolerability.standing === "severe-organ-risk" || tolerability.standing === "elevated-patient-risk") && (
        <section className="dr-severe-risk-callout" aria-label="Severe organ or patient-specific safety risk">
          <div className="dr-severe-risk-head">
            <ShieldAlert size={15} />
            <span>
              {tolerability.standing === "elevated-patient-risk"
                ? "Elevated patient-specific safety risk"
                : "Severe organ risk"}
            </span>
            <span className="dr-trust-pill is-checked">checked</span>
          </div>
          {tolerability.claims.severeHarm.map((item, idx) => (
            <div key={idx} className="dr-severe-risk-item">
              <p>{item.statement}</p>
              {(item.discontinuationRate || item.doseReductionRate) && (
                <p className="dr-tol-rates">
                  {item.discontinuationRate ? `Treatment stopped: ${item.discontinuationRate}` : ""}
                  {item.discontinuationRate && item.doseReductionRate ? ". " : ""}
                  {item.doseReductionRate ? `Dose reduced: ${item.doseReductionRate}` : ""}
                </p>
              )}
            </div>
          ))}
        </section>
      )}

      {(applicabilityLines.length > 0 || card.requiresPrior.length > 0) && (
        <div className="dr-elig-box">
          <small>Who this option applies to</small>
          {applicabilityLines.length > 0 && (
            <ul>
              {applicabilityLines.slice(0, 2).map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
          {applicabilityLines.length > 2 && (
            <details className="dr-elig-more">
              <summary>
                Show {applicabilityLines.length - 2} more matching{" "}
                {applicabilityLines.length - 2 === 1 ? "combination" : "combinations"}
              </summary>
              <ul>
                {applicabilityLines.slice(2).map((line, i) => (
                  <li key={i + 2}>{line}</li>
                ))}
              </ul>
            </details>
          )}
          {card.requiresPrior.length > 0 && (
            <p className="dr-constraint">
              <strong>Requires prior:</strong> {card.requiresPrior.map(r => formatClinicalLabel(r, false)).join(", ")}
            </p>
          )}
        </div>
      )}

      {card.watchFor && (
        <section className="dr-watch-box">
          <div className="dr-watch-head">
            <ShieldAlert size={14} />
            <span>Key trade-offs &amp; safety caveats</span>
          </div>
          <p>{card.watchFor.text}</p>
        </section>
      )}

      {decidingExclusions.items.length > 0 && (
        <details className="dr-fold dr-excl-fold" open data-testid="option-exclusions-section">
          <summary>
            <span>{OPTION_EXCLUSIONS_HEADING}</span>
            <span className="dr-fold-counts">
              {decidingExclusions.totalCheckedExclusions > decidingExclusions.items.length
                ? `Top ${decidingExclusions.items.length} of ${decidingExclusions.totalCheckedExclusions} checked exclusions`
                : `${decidingExclusions.items.length} checked ${decidingExclusions.items.length === 1 ? "exclusion" : "exclusions"}`}
            </span>
          </summary>
          <div className="dr-fold-body">
            <p className="dr-excl-note">{OPTION_EXCLUSIONS_NOTE}</p>
            <ul className="dr-excl-list">
              {decidingExclusions.items.map(excl => {
                const src = formatDoubtSource(excl.source);
                return (
                  <li
                    key={excl.ruleId}
                    className="dr-excl-item"
                    data-rule-id={excl.ruleId}
                    data-trial-id={excl.trialId}
                  >
                    <div className="dr-excl-item-head">
                      <strong>{excl.trialLabel}</strong>
                      <span
                        className="dr-trust-pill is-checked"
                        title={TRUST_META.checked.title}
                      >
                        checked
                      </span>
                      {excl.reachLabel && (
                        <span className="dr-excl-reach">{excl.reachLabel}</span>
                      )}
                      {src && (
                        src.url ? (
                          <a href={src.url} target="_blank" rel="noreferrer" className="dr-set-aside-src">
                            {src.label} <ArrowUpRight size={11} />
                          </a>
                        ) : (
                          <span className="dr-set-aside-src">{src.label}</span>
                        )
                      )}
                    </div>
                    <blockquote className="dr-excl-quote" data-testid="option-exclusion-quote">
                      {excl.quote}
                    </blockquote>
                  </li>
                );
              })}
            </ul>
          </div>
        </details>
      )}

      <details className="dr-fold" open>
        <summary>
          <span>
            Findings, caveats &amp; open questions ({card.claims.length})
          </span>
          <span className="dr-fold-counts">
            {forClaims.length} for · {againstClaims.length} against
            {uncertainClaims.length ? ` · ${uncertainClaims.length} open` : ""}
          </span>
        </summary>
        <div className="dr-fold-body">
          {renderClaimList(forClaims, "for")}
          {renderClaimList(againstClaims, "against")}
          {renderClaimList(uncertainClaims, "uncertain")}
        </div>
      </details>

      {card.quotes.length > 0 && (
        <details className="dr-fold">
          <summary>
            <span>Verbatim source passages ({card.quotes.length})</span>
          </summary>
          <div className="dr-fold-body">
            {card.quotes.map((q, idx) => (
              <blockquote key={idx} className="dr-quote">
                <p>“{q.text}”</p>
                <footer>
                  {q.sourceUrl ? (
                    <a href={q.sourceUrl} target="_blank" rel="noreferrer">
                      {q.sourceLabel} <ArrowUpRight size={11} />
                    </a>
                  ) : (
                    <span>{q.sourceLabel}</span>
                  )}
                </footer>
              </blockquote>
            ))}
          </div>
        </details>
      )}

      {(card.papers.length > 0 || card.trials.length > 0) && (
        <details className="dr-fold">
          <summary>
            <span>
              Original publications &amp; trials ({card.papers.length + card.trials.length})
            </span>
          </summary>
          <div className="dr-fold-body dr-source-chips">
            {card.papers.map(p => (
              <a key={p.pmid} href={p.url} target="_blank" rel="noreferrer" className="dr-source-chip">
                PubMed · {p.pmid} <ArrowUpRight size={12} />
              </a>
            ))}
            {card.trials.map(t => (
              <a key={t.nctId} href={t.url} target="_blank" rel="noreferrer" className="dr-source-chip">
                {t.nctId} <ArrowUpRight size={12} />
              </a>
            ))}
          </div>
        </details>
      )}

      {tolerability && tolerabilityItems.length > 0 && (
        <details className="dr-fold dr-tol-fold" open>
          <summary>
            <span>Tolerability and safety profile ({tolerabilityItems.length})</span>
          </summary>
          <div className="dr-fold-body">
            {tolerabilityItems.map((item, idx) => {
              const pricedNote = formatPricedInBenefitNote(item.pricedInBenefit);
              return (
                <div key={idx} className={"dr-tol-row is-" + (item.trust === "checked" ? item.standing : "quoted")}>
                  <div className="dr-tol-row-head">
                    <span className={"dr-tol-badge is-" + (item.trust === "checked" ? item.standing : "quoted")}>
                      {TOLERABILITY_STANDING_LABELS[item.standing]}
                    </span>
                    <span className={"dr-trust-pill is-" + item.trust}>{item.trust}</span>
                    {item.patientRiskMet && (
                      <span className="dr-tol-badge is-elevated-patient-risk">Matches stated patient risk</span>
                    )}
                  </div>
                  <p className="dr-tol-statement">{item.statement}</p>
                  {(item.discontinuationRate || item.doseReductionRate) && (
                    <p className="dr-tol-rates">
                      {item.discontinuationRate ? `Treatment stopped: ${item.discontinuationRate}` : ""}
                      {item.discontinuationRate && item.doseReductionRate ? ". " : ""}
                      {item.doseReductionRate ? `Dose reduced: ${item.doseReductionRate}` : ""}
                    </p>
                  )}
                  {item.trust === "checked" && pricedNote && (
                    <p className="dr-tol-priced">{pricedNote}</p>
                  )}
                  {item.trust === "quoted" && (
                    <p className="dr-tol-priced">
                      Quoted safety profile only: continues to contest benefit until verified against the full source quote.
                    </p>
                  )}
                  {item.source && (
                    <div className="dr-tol-source" data-testid="tolerability-source">
                      {item.source.quote && (
                        <blockquote className="dr-caveat-quote">“{item.source.quote}”</blockquote>
                      )}
                      {item.source.url ? (
                        <a href={item.source.url} target="_blank" rel="noreferrer" className="dr-set-aside-src">
                          {item.source.ref} <ArrowUpRight size={11} />
                        </a>
                      ) : item.source.ref ? (
                        <span className="dr-set-aside-src">{item.source.ref}</span>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      )}

      {trialCaveats.length > 0 && (
        <details className="dr-fold dr-caveat-fold" open>
          <summary>
            <span>Trial entry caveats ({trialCaveats.length})</span>
          </summary>
          <div className="dr-fold-body">
            <p className="dr-caveat-intro">
              Advisory check against checked trial entry criteria. These notes show where the stated clinical situation differs from who the supporting trial enrolled, and do not remove this option.
            </p>
            {trialCaveats.map(c => {
              const src = formatDoubtSource(c.source);
              const quote = "quote" in c.source ? c.source.quote : undefined;
              return (
                <div key={c.ruleId} className="dr-caveat-row" data-rule-id={c.ruleId} data-trial-id={c.trialId}>
                  <div className="dr-caveat-head">
                    <strong>{c.trialLabel}</strong>
                    <span
                      className={"dr-trust-pill is-" + c.trust}
                      title={TRUST_META[c.trust]?.title}
                    >
                      {c.trust}
                    </span>
                    {src && (
                      src.url ? (
                        <a href={src.url} target="_blank" rel="noreferrer" className="dr-set-aside-src">
                          {src.label} <ArrowUpRight size={11} />
                        </a>
                      ) : (
                        <span className="dr-set-aside-src">{src.label}</span>
                      )
                    )}
                  </div>
                  <p className="dr-caveat-reason">{c.reason}</p>
                  {quote && <blockquote className="dr-caveat-quote">“{quote}”</blockquote>}
                </div>
              );
            })}
          </div>
        </details>
      )}

      {activeOpenDefeaters.length > 0 && (
        <details className="dr-fold">
          <summary>
            <span>Open objections ({activeOpenDefeaters.length})</span>
          </summary>
          <div className="dr-fold-body">
            {activeOpenDefeaters.map(d => {
              const scopeTrust = d.appliesWhen ? parseTrustTier(d.appliesWhen.trust) : null;
              return (
                <p key={d.id} className="dr-defeater-row">
                  <strong>{humanize(d.kind)}:</strong> {d.statement}
                  {scopeTrust && (
                    <>
                      {" "}
                      <TrustPill
                        tier={scopeTrust}
                        label={scopeTrust}
                        className={"dr-trust-pill is-" + scopeTrust}
                        testId="open-defeater-trust"
                        title={
                          scopeTrust === "checked"
                            ? TRUST_META.checked.title
                            : `Scope rule is ${scopeTrust}; remains open because only checked rules can set aside an objection.`
                        }
                      />
                    </>
                  )}
                </p>
              );
            })}
          </div>
        </details>
      )}

      {setAsideDoubts.length > 0 && (
        <details className="dr-fold dr-set-aside-fold" open>
          <summary>
            <span>Set aside for this situation ({setAsideDoubts.length})</span>
          </summary>
          <div className="dr-fold-body">
            <p className="dr-set-aside-intro">
              Checked against the stated clinical situation. These concerns apply to a different patient group and do not block this option here.
            </p>
            {setAsideDoubts.map(d => {
              const src = formatDoubtSource(d.source);
              return (
                <div key={d.id} className="dr-set-aside-row" data-doubt-id={d.id} data-rule-id={d.ruleId}>
                  <p className="dr-defeater-row">
                    <strong>{humanize(d.kind)}:</strong> {d.statement}{" "}
                    <TrustPill
                      tier="checked"
                      label="checked"
                      className="dr-trust-pill is-checked"
                      testId="set-aside-trust"
                      title={TRUST_META.checked.title}
                    />
                  </p>
                  <p className="dr-set-aside-reason">
                    {d.reason}
                    {src && (
                      <>
                        {" "}
                        {src.url ? (
                          <a href={src.url} target="_blank" rel="noreferrer" className="dr-set-aside-src">
                            {src.label} <ArrowUpRight size={11} />
                          </a>
                        ) : (
                          <span className="dr-set-aside-src">{src.label}</span>
                        )}
                      </>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </details>
      )}

      <section className={"dr-verdict" + (report.comparabilityMode === "incomparable" ? " is-warn" : "")}>
        <div className="dr-verdict-eyebrow">What this means for the decision</div>
        <p className="dr-verdict-text">
          {report.comparabilityMode === "incomparable"
            ? `This study alone cannot establish whether ${card.shortName} works better than the other modelled options. Return to the decision report to view all eligible options side by side.`
            : report.comparabilityMode === "guideline"
              ? `${card.shortName} is part of a guideline-anchored clinical pathway. Return to the decision report to check which clinical gates select this route.`
              : `${card.shortName} sits inside a decision with direct randomized comparisons. Return to the decision report to compare efficacy maturity against toxicity across eligible options.`}
        </p>
      </section>
      <PrintVisitFooter
        pagePath={`/decisions/${report.sliceId}?decision=${encodeURIComponent(report.decisionId)}`}
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
    </div>
  );
}

function EvidenceLedgerView({
  report,
  activeCards,
  selectedCard,
  decisionBackHref,
  onBackToReport,
  claimLinkHref,
  litClaimId,
  onHighlightClaim,
}: {
  report: DecisionReportRow;
  activeCards: DecisionCardRow[];
  selectedCard: DecisionCardRow | null;
  decisionBackHref?: string;
  onBackToReport?: () => void;
  claimLinkHref?: (claimId: string) => string;
  litClaimId?: string | null;
  onHighlightClaim?: (claimId: string | null) => void;
}) {
  const cards = selectedCard ? [selectedCard] : activeCards;
  const totalClaims = cards.reduce((n, c) => n + c.claims.length, 0);

  return (
    <div className="dr dr-evidence-view">
      <PrintVisitHeader
        surfaceLabel="Evidence standing ledger"
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
      {selectedCard && (
        decisionBackHref ? (
          <a
            className="dr-back"
            href={decisionBackHref}
            onClick={e => {
              if (onBackToReport && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                onBackToReport();
              }
            }}
          >
            <ArrowLeft size={15} /> Back to decision report
          </a>
        ) : (
          <button type="button" className="dr-back" onClick={onBackToReport}>
            <ArrowLeft size={15} /> Back to decision report
          </button>
        )
      )}

      <div className="dr-kicker">
        <span>Evidence standing ledger</span>
        <div className="dr-kicker-actions">
          <span className="dr-pill">
            {cards.length} {cards.length === 1 ? "card" : "cards"} · {totalClaims} claim bindings
          </span>
          <ClinicalTermsGuideButton category="endpoint" />
          <PrintVisitSummaryButton />
        </div>
      </div>

      <h1 className="dr-title is-compact">
        {selectedCard ? `${selectedCard.shortName} — Evidence` : report.title}
      </h1>
      <p className="dr-lede">
        Certainty tiers grade how sure the evidence is (GRADE), not how large a benefit is. Hover or click any claim to trace it in the graph.
      </p>

      {cards.map(card => (
        <section key={card.optionId} className="dr-ev-card-block">
          <div className="dr-ev-card-head">
            <div>
              <strong>{card.shortName}</strong>
              <small>{card.studyLabel} · {card.comparisonLabel}</small>
            </div>
            <TierBadge tier={card.tierDisplay} />
          </div>
          {card.claims.map(c => {
            const href = claimLinkHref ? claimLinkHref(c.id) : claimHref({ claimId: c.id, sliceId: card.sliceId });
            const isLit = litClaimId === c.id;
            return (
              <div
                key={card.optionId + ":" + c.id + ":" + c.role}
                className={`dr-ev-claim is-${c.role}${isLit ? " is-lit" : ""}`}
                onMouseEnter={() => onHighlightClaim?.(c.id)}
                onMouseLeave={() => onHighlightClaim?.(null)}
              >
                <div className="dr-ev-claim-top">
                  <span className={`dr-role-pill is-${c.role}`}>
                    {c.role === "for" ? "For" : c.role === "against" ? "Against" : "Open gap"}
                  </span>
                  <TierBadge tier={c.tierDisplay} />
                  <a className="dr-ev-claim-link" href={href}>
                    {c.id} <ArrowRight size={11} />
                  </a>
                </div>
                <p className="dr-ev-claim-text">{c.statement}</p>
              </div>
            );
          })}
        </section>
      ))}
      <PrintVisitFooter
        pagePath={`/decisions/${report.sliceId}?decision=${encodeURIComponent(report.decisionId)}`}
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
    </div>
  );
}

export function DecisionReport({
  report,
  selectedOptionId,
  situationAnswers: controlledAnswers,
  onSituationChange,
  onSelectOption,
  onBackToReport,
  optionHref,
  decisionBackHref,
  claimLinkHref,
  litClaimId,
  onHighlightClaim,
  mode = "report",
  compareParam,
  onCompareChange,
  evaluationContext,
}: DecisionReportProps) {
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>({});
  const [stagedCompareIds, setStagedCompareIds] = useState<string[]>([]);
  const [localCompareIds, setLocalCompareIds] = useState<string[]>([]);
  const answers = controlledAnswers ?? localAnswers;
  const setAnswers = (next: Record<string, string>) => {
    if (onSituationChange) onSituationChange(next);
    else setLocalAnswers(next);
  };

  const activeFilterCount = Object.values(answers).filter(Boolean).length;

  const cardById = useMemo(
    () => new Map(report.cards.map(c => [c.optionId, c])),
    [report.cards],
  );
  const validOptionIds = useMemo(() => report.cards.map(c => c.optionId), [report.cards]);

  const urlCompareIds = useMemo(
    () => parseCompareOptionIds(compareParam, validOptionIds, MAX_COMPARE_OPTIONS),
    [compareParam, validOptionIds],
  );
  const activeCompareIds = useMemo(() => {
    if (urlCompareIds.length >= 2) return urlCompareIds;
    if (onCompareChange) return [];
    return localCompareIds.filter(id => cardById.has(id)).slice(0, MAX_COMPARE_OPTIONS);
  }, [urlCompareIds, onCompareChange, localCompareIds, cardById]);

  const validStagedIds = useMemo(
    () => stagedCompareIds.filter(id => cardById.has(id)).slice(0, MAX_COMPARE_OPTIONS),
    [stagedCompareIds, cardById],
  );
  const pinnedForCompare = activeCompareIds.length >= 2 ? activeCompareIds : validStagedIds;
  const canCompare = report.cards.length >= 2;

  const commitCompareIds = (nextIds: string[]) => {
    const serialized = serializeCompareOptionIds(nextIds, MAX_COMPARE_OPTIONS);
    if (onCompareChange) {
      onCompareChange(serialized);
    } else {
      setLocalCompareIds(serialized ? serialized.split(",") : []);
    }
  };

  const togglePinOption = (optionId: string) => {
    setStagedCompareIds(prev => {
      const clean = prev.filter(id => cardById.has(id));
      if (clean.includes(optionId)) {
        return clean.filter(id => id !== optionId);
      }
      if (clean.length >= MAX_COMPARE_OPTIONS) {
        return [...clean.slice(1), optionId];
      }
      return [...clean, optionId];
    });
  };

  const eligibilityByOption = useMemo(() => {
    const out = new Map<string, "applies" | "undetermined" | "ineligible">();
    for (const card of report.cards) {
      out.set(card.optionId, evaluateCardAgainstFilters(card, report.questions, answers));
    }
    return out;
  }, [report.cards, report.questions, answers]);

  const doubtsByOption = useMemo(() => {
    const out = new Map<string, ReturnType<typeof evaluateCardDoubts>>();
    for (const card of report.cards) {
      out.set(card.optionId, evaluateCardDoubts(card, report.questions, answers, report.situation));
    }
    return out;
  }, [report.cards, report.questions, answers, report.situation]);

  const trialCaveatsByOption = useMemo(() => {
    const out = new Map<string, ReturnType<typeof evaluateCardTrialCaveats>>();
    for (const card of report.cards) {
      out.set(card.optionId, evaluateCardTrialCaveats(card, report.questions, answers, report.situation));
    }
    return out;
  }, [report.cards, report.questions, answers, report.situation]);

  const tolerabilityByOption = useMemo(() => {
    const out = new Map<string, ReturnType<typeof evaluateCardTolerability>>();
    for (const card of report.cards) {
      out.set(card.optionId, evaluateCardTolerability(card, report.questions, answers, report.situation));
    }
    return out;
  }, [report.cards, report.questions, answers, report.situation]);

  const exclusionsByOption = useMemo(() => {
    const out = new Map<string, ReturnType<typeof selectCardDecidingExclusions>>();
    for (const card of report.cards) {
      out.set(card.optionId, selectCardDecidingExclusions(card));
    }
    return out;
  }, [report.cards]);

  const activeCards = useMemo(() => {
    if (!activeFilterCount) return report.cards;
    return report.cards.filter(c => eligibilityByOption.get(c.optionId) !== "ineligible");
  }, [report.cards, activeFilterCount, eligibilityByOption]);

  const ruledOutCards = useMemo(() => {
    if (!activeFilterCount) return [];
    return report.cards
      .filter(c => eligibilityByOption.get(c.optionId) === "ineligible")
      .map(card => ({
        card,
        reasons: explainCardIneligibility(card, report.questions, answers, report.situation),
      }));
  }, [report.cards, report.questions, report.situation, answers, activeFilterCount, eligibilityByOption]);

  const activeOptionSet = useMemo(() => new Set(activeCards.map(c => c.optionId)), [activeCards]);
  const selectedCard = selectedOptionId ? cardById.get(selectedOptionId) ?? null : null;

  if (mode === "evidence") {
    return (
      <EvidenceLedgerView
        report={report}
        activeCards={activeCards}
        selectedCard={selectedCard}
        decisionBackHref={decisionBackHref}
        onBackToReport={onBackToReport}
        claimLinkHref={claimLinkHref}
        litClaimId={litClaimId}
        onHighlightClaim={onHighlightClaim}
      />
    );
  }

  if (selectedCard) {
    return (
      <CardDrillDown
        report={report}
        card={selectedCard}
        answers={answers}
        decisionBackHref={decisionBackHref}
        onBackToReport={onBackToReport}
        claimLinkHref={claimLinkHref}
        litClaimId={litClaimId}
        onHighlightClaim={onHighlightClaim}
      />
    );
  }

  const comparedCards = activeCompareIds
    .map(id => cardById.get(id))
    .filter((c): c is DecisionCardRow => Boolean(c));

  if (comparedCards.length >= 2) {
    return (
      <DecisionReportCompare
        report={report}
        cards={comparedCards}
        allCards={report.cards}
        answers={answers}
        onSituationChange={setAnswers}
        onSwapOption={(index, nextOptionId) => {
          if (!cardById.has(nextOptionId)) return;
          const next = [...activeCompareIds];
          const existingIdx = next.indexOf(nextOptionId);
          if (existingIdx >= 0 && existingIdx !== index) {
            next[existingIdx] = next[index]!;
          }
          next[index] = nextOptionId;
          commitCompareIds(next);
        }}
        onRemoveOption={optionId => {
          const remaining = activeCompareIds.filter(id => id !== optionId);
          setStagedCompareIds(remaining);
          commitCompareIds(remaining);
        }}
        onExitCompare={() => {
          setStagedCompareIds([]);
          commitCompareIds([]);
        }}
        onSelectOption={onSelectOption}
        claimLinkHref={claimLinkHref}
        litClaimId={litClaimId}
        onHighlightClaim={onHighlightClaim}
      />
    );
  }

  const openCompareMode = () => {
    const pool = activeCards.length >= 2 ? activeCards : report.cards;
    const next = [...validStagedIds];
    for (const c of pool) {
      if (next.length >= MAX_COMPARE_OPTIONS) break;
      if (!next.includes(c.optionId)) next.push(c.optionId);
    }
    if (next.length >= 2) {
      commitCompareIds(next);
    }
  };

  const activeComparators = report.comparators.filter(c => activeOptionSet.has(c.optionId));
  const showDiagram = activeComparators.length > 0 && activeComparators.length <= 10;

  // Group active cards according to authored `optionGroups`, falling back to a single clean group.
  const visibleGroups = report.optionGroups
    .map(g => ({
      ...g,
      cards: g.options
        .filter(id => activeOptionSet.has(id))
        .map(id => cardById.get(id))
        .filter((c): c is DecisionCardRow => Boolean(c)),
    }))
    .filter(g => g.cards.length > 0);

  const groupedIds = new Set(visibleGroups.flatMap(g => g.cards.map(c => c.optionId)));
  const ungrouped = activeCards.filter(c => !groupedIds.has(c.optionId));
  if (ungrouped.length) {
    visibleGroups.push({
      id: "other-options",
      label: visibleGroups.length ? "Additional modelled options" : "Modelled options",
      options: ungrouped.map(c => c.optionId),
      cards: ungrouped,
    });
  }

  const verdictWarn = report.comparabilityMode === "incomparable";

  return (
    <div className="dr">
      <PrintVisitHeader
        surfaceLabel="Clinical decision report"
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
      <div className="dr-kicker">
        <span>{humanize(report.cancer)} · Decision report</span>
        <div className="dr-kicker-actions">
          <span className="dr-pill">
            {report.narrativeStatus === "authored" ? (
              <>
                <Sparkles size={11} /> Authored + Compiled
              </>
            ) : (
              "Compiled from graph"
            )}
          </span>
          <ClinicalTermsGuideButton category="all" />
          {canCompare && (
            <button
              type="button"
              className="dr-compare-launch-btn"
              data-testid="open-compare-btn"
              onClick={openCompareMode}
              title={`Compare up to ${MAX_COMPARE_OPTIONS} treatment options side by side`}
            >
              <Columns2 size={13} aria-hidden="true" />
              <span>Compare options</span>
            </button>
          )}
          <PrintVisitSummaryButton />
        </div>
      </div>

      <h1 className="dr-title">{report.questionTitle}</h1>
      <p className="dr-lede">{report.lede.text}</p>

      {evaluationContext && (
        <section className="dr-case-box">
          <div className="dr-case-eyebrow">{evaluationContext.label}</div>
          {evaluationContext.summaryParagraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      )}

      {report.questions.length > 0 && (
        <section className="dr-sit-panel" aria-label="Filter options by clinical situation">
          <div className="dr-sit-head">
            <span className="dr-sit-title">
              Tailor to situation
              <small>
                Showing {activeCards.length} of {report.optionCount}{" "}
                {report.optionCount === 1 ? "option" : "options"}
              </small>
            </span>
            {activeFilterCount > 0 && (
              <button type="button" className="dr-sit-reset" onClick={() => setAnswers({})}>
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
                              setAnswers(next);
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

      {/* Up-front conclusion & comparability framing */}
      <section className={"dr-verdict" + (verdictWarn ? " is-warn" : "")}>
        <div className="dr-verdict-eyebrow">
          {report.comparabilityMode === "incomparable"
            ? "Comparability · Why no ranking is given"
            : report.comparabilityMode === "guideline"
              ? "Clinical pathway · How options are chosen"
              : "Comparability · Direct randomized evidence"}
        </div>
        <h2 className="dr-verdict-headline">{report.comparabilityHeadline}</h2>
        <p className="dr-verdict-text">{report.comparabilityNarrative.text}</p>
        <ClaimCiteChips
          claims={report.comparabilityNarrative.claims}
          sliceId={report.sliceId}
          claimLinkHref={claimLinkHref}
          litClaimId={litClaimId}
          onHighlightClaim={onHighlightClaim}
        />
      </section>

      {/* Trial-arm comparator diagram */}
      {showDiagram && (
        <section className="dr-comp-diagram" aria-label="What each study compared">
          <div className="dr-comp-title">What each study actually compared</div>
          {activeComparators.map(comp => (
            <div key={comp.optionId} className="dr-comp-row">
              <span className="dr-comp-left">{comp.leftLabel}</span>
              {comp.mode === "single-arm" ? (
                <span className="dr-comp-tag is-single">single-arm</span>
              ) : comp.mode === "guideline" ? (
                <span className="dr-comp-tag is-guide">guideline</span>
              ) : (
                <span className="dr-comp-line" aria-hidden="true">
                  <i className={"dr-comp-dot" + (comp.mode === "head-to-head" ? " is-h2h" : "")} />
                  <i className={"dr-comp-bar" + (comp.mode === "head-to-head" ? " is-h2h" : "")} />
                  <i
                    className={
                      "dr-comp-dot " + (comp.mode === "head-to-head" ? "is-h2h" : "is-ctrl")
                    }
                  />
                </span>
              )}
              <span className={"dr-comp-right" + (comp.mode === "head-to-head" ? " is-h2h" : "")}>
                {comp.rightLabel}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Grouped compiled option cards */}
      {canCompare && pinnedForCompare.length > 0 && (
        <section className="dr-cmp-tray" aria-label="Pinned options for comparison" data-testid="compare-pin-tray">
          <div className="dr-cmp-tray-chips">
            <span className="dr-cmp-tray-label">
              Compare ({pinnedForCompare.length}/{MAX_COMPARE_OPTIONS}):
            </span>
            {pinnedForCompare.map(id => {
              const pinnedCard = cardById.get(id);
              if (!pinnedCard) return null;
              return (
                <span key={id} className="dr-cmp-tray-chip">
                  <span>{pinnedCard.shortName}</span>
                  <button
                    type="button"
                    className="dr-cmp-tray-chip-x"
                    aria-label={`Unpin ${pinnedCard.shortName}`}
                    onClick={() => togglePinOption(id)}
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </span>
              );
            })}
          </div>
          <div className="dr-cmp-tray-actions">
            <button
              type="button"
              className="dr-cmp-tray-go"
              data-testid="compare-tray-submit"
              disabled={pinnedForCompare.length < 2}
              onClick={() => commitCompareIds(pinnedForCompare)}
            >
              <Columns2 size={13} aria-hidden="true" />
              <span>
                {pinnedForCompare.length < 2 ? "Pick 1 more option" : "Compare side by side"}
              </span>
            </button>
            <button
              type="button"
              className="dr-sit-reset"
              onClick={() => setStagedCompareIds([])}
            >
              Clear
            </button>
          </div>
        </section>
      )}
      {visibleGroups.length === 0 ? (
        <div className="dr-empty">
          <p>No modelled option matches that exact combination of answers.</p>
          <button type="button" className="dr-sit-reset" onClick={() => setAnswers({})}>
            <RotateCcw size={12} /> Show all {report.optionCount} options
          </button>
        </div>
      ) : (
        visibleGroups.map(group => (
          <Fragment key={group.id}>
            <div className="dr-group-head">
              <h2 className="dr-h2">{group.label}</h2>
              {group.summary && <p className="dr-group-sub">{group.summary}</p>}
            </div>
            <ClinicianReviewBanner />
            <div className="dr-opt-list">
              {group.cards.map(card => {
                const href = optionHref ? optionHref(card.optionId) : undefined;
                const elig = eligibilityByOption.get(card.optionId);
                const setAsideCount = doubtsByOption.get(card.optionId)?.setAsideDoubts.length ?? 0;
                const caveatCount = trialCaveatsByOption.get(card.optionId)?.length ?? 0;
                const exclCount = exclusionsByOption.get(card.optionId)?.totalCheckedExclusions ?? 0;
                const cardTol = tolerabilityByOption.get(card.optionId);
                const cardFoundation = formatEvidenceFoundation(card);
                const cardBenefitCaveat = formatBenefitOutcomeCaveat(card);
                const content = (
                  <>
                    <div className="dr-opt-main">
                      <div className="dr-opt-top">
                        <span className="dr-opt-name">{card.shortName}</span>
                        <span className="dr-opt-study">· {card.studyLabel}</span>
                        <TierBadge tier={card.tierDisplay} />
                        {card.benefitVerdict && <BenefitBadge verdict={card.benefitVerdict} />}
                        {card.outcomeLabel && (
                          <span className="dr-outcome-label" data-testid="outcome-split-label">
                            {card.outcomeLabel}
                          </span>
                        )}
                        {card.harmUncertain && (
                          <span className="dr-harm-uncertain" data-testid="harm-uncertain-badge">
                            Harm uncertain
                          </span>
                        )}
                        {cardBenefitCaveat && (
                          <span className="dr-benefit-caveat" data-testid="benefit-outcome-caveat">
                            {cardBenefitCaveat}
                          </span>
                        )}
                        {cardFoundation && (
                          <span
                            className={`dr-foundation-tag is-${cardFoundation.kind}`}
                            data-testid="evidence-foundation-tag"
                          >
                            {cardFoundation.rowTag}
                          </span>
                        )}
                        {cardTol && (
                          <TolerabilityBadge
                            standing={cardTol.standing}
                            hasQuotedOnly={cardTol.standing === "unmeasured" && cardTol.quotedClaims.length > 0}
                          />
                        )}
                        {activeFilterCount > 0 && elig === "undetermined" && (
                          <span className="dr-elig-tag">May apply</span>
                        )}
                        {caveatCount > 0 && (
                          <span className="dr-caveat-tag">
                            {caveatCount} {caveatCount === 1 ? "trial caveat" : "trial caveats"}
                          </span>
                        )}
                        {exclCount > 0 && (
                          <span className="dr-excl-tag">
                            {exclCount} {exclCount === 1 ? "trial exclusion" : "trial exclusions"}
                          </span>
                        )}
                        {setAsideCount > 0 && (
                          <span className="dr-set-aside-tag">
                            {setAsideCount} {setAsideCount === 1 ? "objection" : "objections"} set aside
                          </span>
                        )}
                      </div>
                      <p className="dr-opt-desc">{card.cardSummary.text}</p>
                    </div>
                    <ChevronRight size={16} className="dr-opt-chev" />
                  </>
                );
                const isPinned = pinnedForCompare.includes(card.optionId);
                const rowNav = href ? (
                  <a
                    href={href}
                    className="dr-opt-row"
                    onClick={e => {
                      if (onSelectOption && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onSelectOption(card.optionId);
                      }
                    }}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="dr-opt-row"
                    onClick={() => onSelectOption?.(card.optionId)}
                  >
                    {content}
                  </button>
                );
                if (!canCompare) {
                  return <Fragment key={card.optionId}>{rowNav}</Fragment>;
                }
                return (
                  <div key={card.optionId} className="dr-opt-item">
                    {rowNav}
                    <button
                      type="button"
                      className={"dr-opt-pin-btn" + (isPinned ? " is-pinned" : "")}
                      aria-pressed={isPinned}
                      aria-label={isPinned ? `Remove ${card.shortName} from comparison` : `Pin ${card.shortName} to compare`}
                      data-testid={`pin-compare-${card.optionId}`}
                      onClick={() => togglePinOption(card.optionId)}
                    >
                      {isPinned ? <Check size={12} aria-hidden="true" /> : <Columns2 size={12} aria-hidden="true" />}
                      <span>{isPinned ? "Pinned" : "Compare"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </Fragment>
        ))
      )}

      {ruledOutCards.length > 0 && (
        <details className="dr-ruled-out" data-testid="ruled-out-options">
          <summary>
            Ruled out for this situation ({ruledOutCards.length}{" "}
            {ruledOutCards.length === 1 ? "option" : "options"})
          </summary>
          <ul className="dr-ruled-out-list">
            {ruledOutCards.map(({ card, reasons }) => (
              <li key={card.optionId} className="dr-ruled-out-item">
                <strong>{card.shortName}</strong>
                {card.studyLabel ? <span> · {card.studyLabel}</span> : null}
                {reasons.length > 0 && (
                  <ul>
                    {reasons.map((r, idx) => (
                      <li key={idx}>
                        {r.trialLabel ? <span>{r.trialLabel}: </span> : null}
                        {r.reason}
                        {r.quote ? <small> (“{r.quote}”)</small> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Visit conversation prompt */}
      <section className="dr-visit-box">
        <small>For your next conversation</small>
        <p>{report.visitPrompt}</p>
      </section>

      <p className="dr-footnote">
        Compiled from cited claims and study results in OnCo’s argument graph
        {report.reviewedOn ? ` · Narrative reviewed ${report.reviewedOn}` : ""}. Certainty tiers grade evidence confidence (GRADE), not effect size. Educational reference only — not medical advice.
      </p>
      <PrintVisitFooter
        pagePath={`/decisions/${report.sliceId}?decision=${encodeURIComponent(report.decisionId)}`}
        editionLabel={report.reviewedOn ? `Narrative reviewed ${report.reviewedOn}` : undefined}
      />
    </div>
  );
}
