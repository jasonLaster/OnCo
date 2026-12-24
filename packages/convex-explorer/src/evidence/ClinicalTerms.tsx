import { useEffect, useId, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { BookOpen, HelpCircle, X } from "lucide-react";

export type ClinicalTermId =
  | "ecog"
  | "crcl"
  | "lvef"
  | "child-pugh"
  | "hr"
  | "os"
  | "pfs"
  | "orr"
  | "pcr"
  | "ci-95"
  | "cns"
  | "ild";

export interface ClinicalTermDefinition {
  id: ClinicalTermId;
  shortLabel: string;
  fullName: string;
  category: "eligibility" | "endpoint";
  plain: string;
  inContext: string;
}

export const CLINICAL_TERM_DISCLAIMER =
  "General definition for reference only, not medical advice.";

export const CLINICAL_TERMS: Record<ClinicalTermId, ClinicalTermDefinition> = {
  ecog: {
    id: "ecog",
    shortLabel: "ECOG",
    fullName: "ECOG performance status",
    category: "eligibility",
    plain:
      "A 0 to 5 scale describing how daily activities and mobility are affected. 0 means fully active as before illness; 1 means light work and everyday tasks are manageable; 2 means able to care for yourself and up for more than half the day, though unable to work.",
    inContext:
      "Trials list a maximum ECOG score (often 0 to 1, or 0 to 2) to describe the general fitness level of people they enrolled.",
  },
  crcl: {
    id: "crcl",
    shortLabel: "CrCl",
    fullName: "Creatinine clearance (kidney function)",
    category: "eligibility",
    plain:
      "An estimate of how well the kidneys filter waste from the blood, measured in millilitres per minute (mL/min). Higher numbers indicate stronger kidney filtration.",
    inContext:
      "Trials set a minimum CrCl threshold (for example 45 or 60 mL/min) when a medicine is cleared through the kidneys or can strain them.",
  },
  lvef: {
    id: "lvef",
    shortLabel: "LVEF",
    fullName: "Left ventricular ejection fraction (heart pumping function)",
    category: "eligibility",
    plain:
      "The percentage of blood the heart's main pumping chamber pushes out with each beat, usually measured on an echocardiogram or MUGA scan. A typical resting value is about 50% to 70%.",
    inContext:
      "Trials list a minimum LVEF percentage (often 50% or 55%) when a treatment can affect heart muscle strength.",
  },
  "child-pugh": {
    id: "child-pugh",
    shortLabel: "Child-Pugh",
    fullName: "Child-Pugh liver function score",
    category: "eligibility",
    plain:
      "A class A, B, or C grouping based on blood tests and clinical signs that summarises how well the liver is working. Class A reflects well-compensated liver function; classes B and C reflect increasing impairment.",
    inContext:
      "Trials often restrict entry to Child-Pugh class A (or selected class B) because the liver processes many cancer medicines.",
  },
  cns: {
    id: "cns",
    shortLabel: "CNS",
    fullName: "Central nervous system (brain and spinal cord)",
    category: "eligibility",
    plain:
      "Refers to the brain, spinal cord, and the fluid and lining around them (leptomeninges).",
    inContext:
      "Trial rules often distinguish between treated, stable brain metastases and untreated or active brain involvement.",
  },
  ild: {
    id: "ild",
    shortLabel: "ILD",
    fullName: "Interstitial lung disease (or pneumonitis)",
    category: "eligibility",
    plain:
      "Inflammation or scarring of the lung tissue that can make breathing harder.",
    inContext:
      "Some cancer medicines carry a known risk of lung inflammation, so trials may exclude people with a history of ILD or steroid-treated pneumonitis.",
  },
  hr: {
    id: "hr",
    shortLabel: "HR",
    fullName: "Hazard ratio",
    category: "endpoint",
    plain:
      "Compares how quickly an event (such as cancer returning or death) happened in one study group versus another over time. An HR below 1.0 means events happened at a lower rate in the tested group; 1.0 means no difference; above 1.0 means a higher rate.",
    inContext:
      "Read an HR alongside the 95% confidence interval and the actual time difference, because a ratio alone does not show how large the absolute difference is.",
  },
  os: {
    id: "os",
    shortLabel: "OS",
    fullName: "Overall survival",
    category: "endpoint",
    plain:
      "How long people lived from the start of a study or treatment, regardless of the cause of death. Median OS is the midpoint of the group: half of the people counted lived longer than that figure, and some lived much longer.",
    inContext:
      "OS is the most direct measure of whether a treatment lengthens life, though it can take years of follow-up to measure.",
  },
  pfs: {
    id: "pfs",
    shortLabel: "PFS",
    fullName: "Progression-free survival",
    category: "endpoint",
    plain:
      "How long people lived after starting treatment without their cancer visibly growing or spreading on scans. Median PFS is the middle value of the group: half lived without progression for longer.",
    inContext:
      "PFS reads out earlier than overall survival, though a longer PFS does not always translate into living longer overall.",
  },
  orr: {
    id: "orr",
    shortLabel: "ORR",
    fullName: "Objective response rate",
    category: "endpoint",
    plain:
      "The percentage of people in a study whose tumour shrank by a predefined amount (partial response) or disappeared on scans (complete response) after treatment.",
    inContext:
      "ORR shows whether a treatment can shrink cancer, though it does not by itself tell you how long a response lasts or whether it extends life.",
  },
  pcr: {
    id: "pcr",
    shortLabel: "pCR",
    fullName: "Pathological complete response",
    category: "endpoint",
    plain:
      "When tissue removed at surgery after pre-surgery (neoadjuvant) treatment shows no remaining invasive cancer cells under the microscope.",
    inContext:
      "A higher pCR rate is often associated with lower recurrence risk, and teams still look at longer-term outcomes such as event-free and overall survival.",
  },
  "ci-95": {
    id: "ci-95",
    shortLabel: "95% CI",
    fullName: "95% confidence interval",
    category: "endpoint",
    plain:
      "The range of values consistent with the study's data. A narrower range means a more precise estimate; a wider range means more statistical uncertainty.",
    inContext:
      "For a hazard ratio, if the 95% CI stays entirely below 1.0, the difference is statistically unlikely to be due to chance alone; if it crosses 1.0, the result is consistent with no difference.",
  },
};

export const CLINICAL_TERM_ORDER: readonly ClinicalTermId[] = [
  "ecog",
  "crcl",
  "lvef",
  "child-pugh",
  "hr",
  "os",
  "pfs",
  "orr",
  "pcr",
  "ci-95",
  "cns",
  "ild",
];

/**
 * Detect known clinical or eligibility shorthand inside an interface label (never used to alter record prose).
 */
export function detectClinicalTermIds(text: string): ClinicalTermId[] {
  const found: ClinicalTermId[] = [];
  const push = (id: ClinicalTermId) => {
    if (!found.includes(id)) found.push(id);
  };
  if (/\bECOG\b/i.test(text) || /performance status/i.test(text)) push("ecog");
  if (/\bCrCl\b/i.test(text) || /creatinine clearance/i.test(text)) push("crcl");
  if (/\bLVEF\b/i.test(text) || /ejection fraction/i.test(text)) push("lvef");
  if (/child[-\s]?pugh/i.test(text)) push("child-pugh");
  if (/\b95%\s*CI\b/i.test(text) || /confidence interval/i.test(text)) push("ci-95");
  if (/\bHR\b/.test(text) || /hazard ratio/i.test(text)) push("hr");
  if (/\bOS\b/.test(text) || /overall survival/i.test(text)) push("os");
  if (/\bPFS\b/.test(text) || /progression[-\s]?free survival/i.test(text)) push("pfs");
  if (/\bORR\b/.test(text) || /objective response rate/i.test(text)) push("orr");
  if (/\bpCR\b/.test(text) || /pathologic(?:al)? complete response/i.test(text)) push("pcr");
  if (/\bCNS\b/.test(text)) push("cns");
  if (/\bILD\b/.test(text) || /pneumonitis/i.test(text)) push("ild");
  return found;
}

/**
 * Unobtrusive, keyboard-accessible plain-language popover for a single clinical or eligibility term.
 * Built on Radix Popover (click/tap toggle, Escape close, collision-aware for 390px mobile).
 */
export function ClinicalTermTip({
  term,
  label,
  className,
}: {
  term: ClinicalTermId;
  /** Optional visible text inside the trigger; omit for a compact "?" icon trigger. */
  label?: string;
  className?: string;
}) {
  const def = CLINICAL_TERMS[term];
  const headingId = useId();
  const bodyId = useId();

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={
            "term-tip-trigger" + (label ? " is-labeled" : " is-icon") + (className ? " " + className : "")
          }
          data-clinical-term={term}
          data-testid={`term-tip-${term}`}
          aria-label={`Explain ${def.shortLabel}: ${def.fullName}`}
          title={`What ${def.shortLabel} means`}
          onClick={e => e.stopPropagation()}
        >
          {label ? <span>{label}</span> : null}
          <HelpCircle size={12} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="term-tip-popover"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          role="dialog"
          aria-labelledby={headingId}
          aria-describedby={bodyId}
          data-testid={`term-tip-popover-${term}`}
          onClick={e => e.stopPropagation()}
        >
          <div className="term-tip-head">
            <div className="term-tip-title-wrap">
              <span className="term-tip-code">{def.shortLabel}</span>
              <strong id={headingId} className="term-tip-name">
                {def.fullName}
              </strong>
            </div>
            <Popover.Close asChild>
              <button
                type="button"
                className="term-tip-close"
                aria-label={`Close ${def.shortLabel} explanation`}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </Popover.Close>
          </div>
          <div id={bodyId} className="term-tip-body">
            <p className="term-tip-plain">{def.plain}</p>
            <p className="term-tip-context">{def.inContext}</p>
          </div>
          <p className="term-tip-disclaimer">{CLINICAL_TERM_DISCLAIMER}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * Plain-language clinical & eligibility terms guide dialog (clickable/tappable, Escape close, mobile sheet).
 */
export function ClinicalTermsGuideDialog({
  open,
  onClose,
  initialCategory = "all",
}: {
  open: boolean;
  onClose: () => void;
  initialCategory?: "all" | "eligibility" | "endpoint";
}) {
  const titleId = useId();
  const descId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [category, setCategory] = useState<"all" | "eligibility" | "endpoint">(initialCategory);

  useEffect(() => {
    if (!open) return;
    setCategory(initialCategory);
    const prevFocused =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      prevFocused?.focus?.();
    };
  }, [open, onClose, initialCategory]);

  if (!open) return null;

  const visibleTerms = CLINICAL_TERM_ORDER.map(id => CLINICAL_TERMS[id]).filter(
    t => category === "all" || t.category === category,
  );

  return (
    <div
      className="trust-legend-backdrop"
      data-testid="clinical-terms-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="trust-legend-dialog clinical-terms-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        data-testid="clinical-terms-dialog"
      >
        <div className="trust-legend-head">
          <div>
            <h2 id={titleId} className="trust-legend-title">
              Plain-language clinical terms
            </h2>
            <p id={descId} className="trust-legend-intro">
              Short plain-English explanations of common study outcomes and trial eligibility shorthand
              shown in OnCo. {CLINICAL_TERM_DISCLAIMER}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="trust-legend-close"
            onClick={onClose}
            aria-label="Close clinical terms guide"
            data-testid="clinical-terms-close"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="clinical-terms-tabs" role="group" aria-label="Filter clinical terms by category">
          {(
            [
              ["all", "All terms"],
              ["endpoint", "Study results (HR, OS, PFS, ORR, pCR, 95% CI)"],
              ["eligibility", "Trial eligibility (ECOG, CrCl, LVEF, Child-Pugh)"],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              className={"clinical-terms-tab" + (category === id ? " is-active" : "")}
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
            >
              {text}
            </button>
          ))}
        </div>

        <dl className="trust-legend-list" data-testid="clinical-terms-list">
          {visibleTerms.map(def => (
            <div key={def.id} className="trust-legend-item" data-clinical-term={def.id}>
              <dt className="trust-legend-term">
                <span className="term-guide-badge">{def.shortLabel}</span>
              </dt>
              <dd className="trust-legend-def">
                <strong className="term-guide-fullname">{def.fullName}</strong>
                <p className="trust-legend-plain">{def.plain}</p>
                <p className="trust-legend-usage">{def.inContext}</p>
              </dd>
            </div>
          ))}
        </dl>

        <div className="trust-legend-foot">
          <span>{CLINICAL_TERM_DISCLAIMER} Press Escape to close.</span>
          <button type="button" className="trust-legend-done" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Unobtrusive trigger button ("Plain-language terms") that opens the clinical terms guide dialog.
 */
export function ClinicalTermsGuideButton({
  category = "all",
  label = "Clinical terms",
  className,
  testId = "clinical-terms-trigger",
}: {
  category?: "all" | "eligibility" | "endpoint";
  label?: string;
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={"trust-legend-trigger clinical-terms-trigger" + (className ? " " + className : "")}
        data-testid={testId}
        aria-haspopup="dialog"
        title="Open plain-language definitions of clinical and eligibility terms"
        onClick={() => setOpen(true)}
      >
        <BookOpen size={13} aria-hidden="true" />
        <span>{label}</span>
      </button>
      <ClinicalTermsGuideDialog open={open} onClose={() => setOpen(false)} initialCategory={category} />
    </>
  );
}
