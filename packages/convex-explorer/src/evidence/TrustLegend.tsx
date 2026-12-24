import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { HelpCircle, X } from "lucide-react";
import {
  TRUST_LABEL_META,
  TRUST_LEGEND_ORDER,
  type TrustLabel,
} from "./trust";

type TrustLegendContextValue = {
  hasProvider: boolean;
  isOpen: boolean;
  activeTier: TrustLabel | null;
  openLegend: (tier?: TrustLabel | null) => void;
  closeLegend: () => void;
};

const TrustLegendContext = createContext<TrustLegendContextValue>({
  hasProvider: false,
  isOpen: false,
  activeTier: null,
  openLegend: () => {},
  closeLegend: () => {},
});

export function useTrustLegend(): TrustLegendContextValue {
  return useContext(TrustLegendContext);
}

export function TrustLegendDialog({
  open,
  activeTier = null,
  onClose,
}: {
  open: boolean;
  activeTier?: TrustLabel | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="trust-legend-backdrop"
      data-testid="trust-legend-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="trust-legend-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        data-testid="trust-legend-dialog"
      >
        <div className="trust-legend-head">
          <div>
            <h2 id={titleId} className="trust-legend-title">
              What these trust labels mean
            </h2>
            <p id={descId} className="trust-legend-intro">
              Every figure and scope rule on OnCo carries a label showing how closely it was checked
              against its original source. Automated checks help catch extraction mistakes, and they
              do not replace advice from your clinical team.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="trust-legend-close"
            onClick={onClose}
            aria-label="Close trust labels guide"
            data-testid="trust-legend-close"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <dl className="trust-legend-list" data-testid="trust-legend-list">
          {TRUST_LEGEND_ORDER.map(tier => {
            const meta = TRUST_LABEL_META[tier];
            const isActive = activeTier === tier;
            return (
              <div
                key={tier}
                className={"trust-legend-item" + (isActive ? " is-active" : "")}
                data-trust={tier}
                data-active={isActive ? "true" : undefined}
              >
                <dt className="trust-legend-term">
                  <span className={"trust-pill-static is-" + tier}>{meta.label}</span>
                </dt>
                <dd className="trust-legend-def">
                  <p className="trust-legend-plain">{meta.plainLanguage}</p>
                  <p className="trust-legend-usage">{meta.usageNote}</p>
                </dd>
              </div>
            );
          })}
        </dl>

        <div className="trust-legend-foot">
          <span>Press Escape to close</span>
          <button type="button" className="trust-legend-done" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function TrustLegendProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTier, setActiveTier] = useState<TrustLabel | null>(null);

  const openLegend = useCallback((tier?: TrustLabel | null) => {
    setActiveTier(tier ?? null);
    setIsOpen(true);
  }, []);

  const closeLegend = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <TrustLegendContext.Provider
      value={{ hasProvider: true, isOpen, activeTier, openLegend, closeLegend }}
    >
      {children}
      <TrustLegendDialog open={isOpen} activeTier={activeTier} onClose={closeLegend} />
    </TrustLegendContext.Provider>
  );
}

/**
 * Canonical clickable trust pill backed by an explicit underlying trust value.
 * Clicking opens the plain-language trust legend with that tier highlighted.
 */
export function TrustPill({
  tier,
  label,
  prefix,
  className,
  testId,
  title,
}: {
  tier: TrustLabel;
  /** Optional override for displayed label (defaults to canonical badge text). */
  label?: string;
  /** Optional short prefix, e.g. "Scope:". */
  prefix?: string;
  className?: string;
  testId?: string;
  title?: string;
}) {
  const ctx = useTrustLegend();
  const [localOpen, setLocalOpen] = useState(false);
  const meta = TRUST_LABEL_META[tier];
  const display = label ?? meta.badge;
  const fullText = prefix ? `${prefix} ${display}` : display;

  const handleClick = () => {
    if (ctx.hasProvider) {
      ctx.openLegend(tier);
    } else {
      setLocalOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className={"trust-pill is-" + tier + (className ? " " + className : "")}
        data-trust={tier}
        data-testid={testId}
        aria-haspopup="dialog"
        aria-label={`${fullText}. Open trust labels guide`}
        title={title ?? `${meta.title} Click to see what these labels mean.`}
        onClick={handleClick}
      >
        {fullText}
      </button>
      {!ctx.hasProvider && (
        <TrustLegendDialog open={localOpen} activeTier={tier} onClose={() => setLocalOpen(false)} />
      )}
    </>
  );
}

/**
 * Unobtrusive trigger button ("What do these labels mean?" or compact "?")
 * that opens the plain-language trust legend.
 */
export function TrustLegendButton({
  tier,
  compact = false,
  label,
  className,
  testId = "trust-legend-trigger",
}: {
  tier?: TrustLabel | null;
  compact?: boolean;
  label?: string;
  className?: string;
  testId?: string;
}) {
  const ctx = useTrustLegend();
  const [localOpen, setLocalOpen] = useState(false);

  const handleClick = () => {
    if (ctx.hasProvider) {
      ctx.openLegend(tier ?? null);
    } else {
      setLocalOpen(true);
    }
  };

  const textLabel = label ?? (compact ? "Trust labels" : "What do these labels mean?");

  return (
    <>
      <button
        type="button"
        className={
          "trust-legend-trigger" + (compact ? " is-compact" : "") + (className ? " " + className : "")
        }
        data-testid={testId}
        aria-haspopup="dialog"
        aria-label={compact ? "What do these trust labels mean?" : undefined}
        title="Open plain-language guide to trust labels"
        onClick={handleClick}
      >
        <HelpCircle size={13} aria-hidden="true" />
        {!compact && <span>{textLabel}</span>}
      </button>
      {!ctx.hasProvider && (
        <TrustLegendDialog
          open={localOpen}
          activeTier={tier ?? null}
          onClose={() => setLocalOpen(false)}
        />
      )}
    </>
  );
}
