import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  buildPrototypeFeedbackDraft,
  loadRefutationPreview,
  REFUTATION_PREVIEW_TIER,
  type RefutationClaimPreview,
  type RefutationTier,
} from "./prototypeFeedback";
import { useReaderFeedback } from "./ReaderFeedback";

const TIER_SCOPE_LABEL: Record<RefutationTier, string> = {
  scoped: "Scoped mismatch",
  insufficient: "Insufficient evidence",
  indirect: "Indirect comparison",
};

/**
 * Lazy-loaded research preview of refutation-search candidate rows for a single claim.
 *
 * Hard invariants:
 *  - Zero extra Convex reads (loads `/data/refutation-preview.json` statically on demand).
 *  - Display & feedback only: never modifies claim standing, grades, or filter counts.
 *  - Audit-rejected P1 rows are strictly excluded at build time.
 */
export function RefutationPreviewSection({
  claimId,
  claimStatement,
  initialPreview,
}: {
  claimId: string;
  claimStatement?: string;
  initialPreview?: RefutationClaimPreview | null;
}) {
  const [preview, setPreview] = useState<RefutationClaimPreview | null>(initialPreview ?? null);
  const { openFeedback } = useReaderFeedback();

  useEffect(() => {
    if (initialPreview !== undefined) {
      setPreview(initialPreview);
      return;
    }
    let cancelled = false;
    setPreview(null);
    loadRefutationPreview().then(payload => {
      if (cancelled || !payload) return;
      setPreview(payload.byClaim[claimId] ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [claimId, initialPreview]);

  if (!preview || preview.rows.length === 0) return null;

  return (
    <section className="section-block p2-section" data-testid="refutation-preview">
      <div className="section-label is-rust">
        Refutation search preview ({preview.rows.length})
      </div>

      <div className="ts-held-disclaimer" role="note">
        <strong>Research preview — display &amp; feedback only:</strong> Candidate counter-evidence papers from
        automated refutation search. This pipeline failed the 2% audit bar (33.0% serious errors, 33/100, in the 24 Dec
        fresh audit; all audit-rejected P1 rows are excluded here). These rows never alter claim standing, grades, or
        filter counts.
      </div>

      {preview.negation && (
        <p className="p2-negation">
          <strong>Negation tested:</strong> {preview.negation}
        </p>
      )}

      <ul className="ts-held-list">
        {preview.rows.map(row => {
          const pubmedUrl = `https://pubmed.ncbi.nlm.nih.gov/${row.pmid}/`;
          const feedbackDraft = buildPrototypeFeedbackDraft({
            category: "Refutation preview",
            subjectLabel: claimId,
            subjectId: claimId,
            path: `refutation:${row.tier}:pmid:${row.pmid}`,
            tier: REFUTATION_PREVIEW_TIER,
            pmid: row.pmid,
            value: claimStatement ? `${TIER_SCOPE_LABEL[row.tier]} — ${claimStatement}` : TIER_SCOPE_LABEL[row.tier],
            quote: row.gap,
          });
          return (
            <li key={row.pmid} className="ts-held-item" data-testid="refutation-preview-row">
              <div className="ts-held-item-top">
                <a href={pubmedUrl} target="_blank" rel="noreferrer" className="u-link">
                  PMID {row.pmid} <ArrowUpRight size={12} />
                </a>
                <span className="v3-chip is-plain">{TIER_SCOPE_LABEL[row.tier]}</span>
                <span
                  className="ts-badge is-preview p2-tier-badge"
                  title="Automated refutation-search candidate; failed 2% audit bar (33.0% P1, 33/100 in 24 Dec fresh audit)"
                >
                  {REFUTATION_PREVIEW_TIER}
                </span>
                <button
                  type="button"
                  className="ts-feedback-link"
                  data-feedback-trigger="refutation-preview"
                  onClick={() => openFeedback(feedbackDraft)}
                >
                  Feedback
                </button>
              </div>
              <p className="p2-gap-text">{row.gap}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
