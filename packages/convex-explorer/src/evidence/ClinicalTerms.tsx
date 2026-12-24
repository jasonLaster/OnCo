import { useEffect, useId, useRef, useState, type ReactNode } from "react";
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
  sourceLabel: string;
  sourceUrl: string;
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
      "A 0 to 5 scale describing a patient's ability to care for themselves, daily activity, and physical ability. 0 means fully active without restriction; 1 means restricted in strenuous activity but able to do light or sedentary work; 2 means able to care for yourself and up more than half of waking hours, though unable to work.",
    inContext:
      "Clinical trials use this scale to define the patient population studied, guide enrollment, and track changes in functioning during treatment.",
    sourceLabel: "ECOG-ACRIN Performance Status Scale",
    sourceUrl: "https://ecog-acrin.org/resources/ecog-performance-status/",
  },
  crcl: {
    id: "crcl",
    shortLabel: "CrCl",
    fullName: "Creatinine clearance (kidney function)",
    category: "eligibility",
    plain:
      "A test or calculation, reported in milliliters per minute (mL/min), that estimates how well the kidneys' filtering units clear the waste product creatinine from the blood.",
    inContext:
      "It estimates the glomerular filtration rate (GFR); lower clearance indicates reduced kidney filtering, and normal ranges vary by sex, age, and lab.",
    sourceLabel: "MedlinePlus Medical Encyclopedia",
    sourceUrl: "https://medlineplus.gov/ency/article/003611.htm",
  },
  lvef: {
    id: "lvef",
    shortLabel: "LVEF",
    fullName: "Left ventricular ejection fraction (heart pumping function)",
    category: "eligibility",
    plain:
      "The percentage of blood in the heart's lower left chamber (the left ventricle) that is pumped out with each heartbeat, commonly measured by echocardiography (echo) or another heart imaging test.",
    inContext:
      "It measures how well the heart pumps, helps identify heart failure, and guides treatment decisions.",
    sourceLabel: "NHLBI (NIH): Heart Failure Diagnosis",
    sourceUrl: "https://www.nhlbi.nih.gov/health/heart-failure/diagnosis",
  },
  "child-pugh": {
    id: "child-pugh",
    shortLabel: "Child-Pugh",
    fullName: "Child-Pugh liver function score",
    category: "eligibility",
    plain:
      "A scoring system (also called Child-Turcotte-Pugh) that assesses cirrhosis severity using three blood tests (bilirubin, albumin, and clotting time/INR) and two clinical findings (ascites and encephalopathy).",
    inContext:
      "Points across the five measures are summed into Class A (5 to 6 points), Class B (7 to 9 points), or Class C (10 to 15 points), from lowest to highest severity.",
    sourceLabel: "U.S. Department of Veterans Affairs: Child-Turcotte-Pugh Calculator",
    sourceUrl: "https://www.hepatitis.va.gov/cirrhosis/background/child-pugh-calculator.asp",
  },
  cns: {
    id: "cns",
    shortLabel: "CNS",
    fullName: "Central nervous system (brain and spinal cord)",
    category: "eligibility",
    plain: "The brain and spinal cord (abbreviated CNS).",
    inContext:
      "In oncology records, CNS refers specifically to the brain and spinal cord.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/central-nervous-system",
  },
  ild: {
    id: "ild",
    shortLabel: "ILD",
    fullName: "Interstitial lung disease",
    category: "eligibility",
    plain:
      "A large group of diseases that inflame or scar the lungs, making it hard to get enough oxygen.",
    inContext:
      "Scarring of the lungs is called pulmonary fibrosis; causes vary and can include exposures, autoimmune diseases, or unknown causes.",
    sourceLabel: "MedlinePlus: Interstitial Lung Diseases",
    sourceUrl: "https://medlineplus.gov/interstitiallungdiseases.html",
  },
  hr: {
    id: "hr",
    shortLabel: "HR",
    fullName: "Hazard ratio",
    category: "endpoint",
    plain:
      "A measure of how often a particular event happens in one group compared to another group over time. An HR of 1.0 means no difference between the groups; a value below or above 1.0 means survival or event rates differed between the groups.",
    inContext:
      "In cancer clinical trials, hazard ratios are commonly used to compare survival at any point in time between a treatment group and a control group.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/hazard-ratio",
  },
  os: {
    id: "os",
    shortLabel: "OS",
    fullName: "Overall survival",
    category: "endpoint",
    plain:
      "The length of time from either the date of diagnosis or the start of treatment for a disease, such as cancer, that patients are still alive.",
    inContext:
      "In a clinical trial, measuring overall survival is one way to see how well a new treatment works.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/overall-survival",
  },
  pfs: {
    id: "pfs",
    shortLabel: "PFS",
    fullName: "Progression-free survival",
    category: "endpoint",
    plain:
      "The length of time during and after treatment of a disease, such as cancer, that a patient lives with the disease without it getting worse.",
    inContext:
      "In a clinical trial, measuring progression-free survival is one way to see how well a new treatment works.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/progression-free-survival",
  },
  orr: {
    id: "orr",
    shortLabel: "ORR",
    fullName: "Objective response rate",
    category: "endpoint",
    plain:
      "The percentage of people in a study or treatment group who have a partial response (a decrease in tumor size or amount of cancer) or a complete response (disappearance of all signs of cancer) within a set period of time.",
    inContext:
      "In a clinical trial, measuring the objective response rate is one way to see how well a new treatment works.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/objective-response-rate",
  },
  pcr: {
    id: "pcr",
    shortLabel: "pCR",
    fullName: "Pathological complete response",
    category: "endpoint",
    plain:
      "The lack of all signs of cancer in tissue samples removed during surgery or biopsy after anticancer treatment, checked by a pathologist under a microscope.",
    inContext:
      "Knowing whether there is a pathologic complete response may help show how well treatment is working or whether the cancer may come back.",
    sourceLabel: "NCI Dictionary of Cancer Terms",
    sourceUrl: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/pathologic-complete-response",
  },
  "ci-95": {
    id: "ci-95",
    shortLabel: "95% CI",
    fullName: "95% confidence interval",
    category: "endpoint",
    plain:
      "A range of values, calculated from study data, that is used to estimate where the true value in the broader population lies. A narrower interval reflects a more precise estimate.",
    inContext:
      "95% is the standard confidence level: if an experiment were repeated many times, 95% of such intervals would contain the true population value. Larger studies generally produce narrower intervals.",
    sourceLabel: "Dorey (2010), Clin Orthop Relat Res (NIH PMC)",
    sourceUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2947664/",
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

export function ClinicalTermPopoverBody({
  def,
  headingId,
  bodyId,
  closeButton,
}: {
  def: ClinicalTermDefinition;
  headingId: string;
  bodyId: string;
  closeButton?: ReactNode;
}) {
  return (
    <>
      <div className="term-tip-head">
        <div className="term-tip-title-wrap">
          <span className="term-tip-code">{def.shortLabel}</span>
          <strong id={headingId} className="term-tip-name">
            {def.fullName}
          </strong>
        </div>
        {closeButton}
      </div>
      <div id={bodyId} className="term-tip-body">
        <p className="term-tip-plain">{def.plain}</p>
        <p className="term-tip-context">{def.inContext}</p>
      </div>
      <p className="term-tip-source">
        <span>Source: </span>
        <a
          href={def.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="term-source-link"
          data-testid={`term-tip-source-${def.id}`}
        >
          {def.sourceLabel}
          <span aria-hidden="true"> ↗</span>
        </a>
      </p>
      <p className="term-tip-disclaimer">{CLINICAL_TERM_DISCLAIMER}</p>
    </>
  );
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
          <ClinicalTermPopoverBody
            def={def}
            headingId={headingId}
            bodyId={bodyId}
            closeButton={
              <Popover.Close asChild>
                <button
                  type="button"
                  className="term-tip-close"
                  aria-label={`Close ${def.shortLabel} explanation`}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </Popover.Close>
            }
          />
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
                <p className="term-guide-source">
                  <span>Source: </span>
                  <a
                    href={def.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="term-source-link"
                    data-testid={`term-guide-source-${def.id}`}
                  >
                    {def.sourceLabel}
                    <span aria-hidden="true"> ↗</span>
                  </a>
                </p>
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
