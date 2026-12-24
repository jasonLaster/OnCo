import { Printer } from "lucide-react";

export const PRINT_VISIT_DISCLAIMER =
  "OnCo is an educational oncology reference tool, not medical advice. Bring this summary to discuss with your clinical team.";

/**
 * Button to print or save a clean visit summary PDF via window.print().
 */
export function PrintVisitSummaryButton({
  label = "Print visit summary",
  className,
  testId = "print-visit-summary",
}: {
  label?: string;
  className?: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      className={"print-visit-btn" + (className ? " " + className : "")}
      data-testid={testId}
      title="Print or save a clean PDF visit summary for your oncology appointment"
      onClick={() => {
        if (typeof window !== "undefined" && typeof window.print === "function") {
          window.print();
        }
      }}
    >
      <Printer size={13} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

/**
 * Print-only header rendered at the top of printed Decision Reports and Trial summaries.
 * Hidden on screen via CSS (`display: none`), shown in `@media print`.
 */
export function PrintVisitHeader({
  surfaceLabel,
  editionLabel,
}: {
  surfaceLabel: string;
  editionLabel?: string;
}) {
  return (
    <div className="print-visit-header" data-testid="print-visit-header" aria-hidden="true">
      <span className="print-visit-brand">OnCo · Visit summary</span>
      <span className="print-visit-meta">
        {surfaceLabel}
        {editionLabel ? ` · ${editionLabel}` : ""}
      </span>
    </div>
  );
}

/**
 * Print-only footer rendered at the bottom of printed Decision Reports and Trial summaries.
 * Hidden on screen via CSS (`display: none`), shown in `@media print`.
 */
export function PrintVisitFooter({
  pagePath,
  editionLabel,
  disclaimer = PRINT_VISIT_DISCLAIMER,
}: {
  /** Fallback canonical path when window.location is unavailable (e.g. SSR/tests). */
  pagePath?: string;
  editionLabel?: string;
  /** Optional surface-specific plain-language disclaimer. */
  disclaimer?: string;
}) {
  const resolvedUrl =
    typeof window !== "undefined" && window.location?.href
      ? window.location.href
      : pagePath
        ? `https://onco.jlast.io${pagePath.startsWith("/") ? pagePath : `/${pagePath}`}`
        : "https://onco.jlast.io";

  return (
    <footer className="print-visit-footer" data-testid="print-visit-footer">
      <p className="print-visit-disclaimer">{disclaimer}</p>
      <p className="print-visit-source">
        Source page: {resolvedUrl}
        {editionLabel ? ` · ${editionLabel}` : ""}
      </p>
    </footer>
  );
}
