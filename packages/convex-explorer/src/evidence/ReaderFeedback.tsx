import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useMutation } from "convex/react";
import { CheckCircle2, MessageSquareWarning, X } from "lucide-react";
import { api, type ReaderFeedbackCategory, type SubmitFeedbackArgs, type SubmitFeedbackResult } from "../api";

export const FEEDBACK_NOTE_MIN = 5;
export const FEEDBACK_NOTE_MAX = 2000;

export const READER_FEEDBACK_CATEGORIES: readonly {
  value: ReaderFeedbackCategory;
  label: string;
}[] = [
  { value: "wrong-figure", label: "Wrong or misleading figure" },
  { value: "missing-source", label: "Missing or broken source" },
  { value: "eligibility-edge-case", label: "Eligibility rule edge case" },
  { value: "confusing-wording", label: "Confusing wording or layout" },
  { value: "other", label: "Other" },
];

export type ReaderFeedbackDraft = {
  surface?: string;
  recordKind?: string;
  recordId?: string;
  recordLabel?: string;
  nctId?: string;
  pmid?: string;
  fieldPath?: string;
  trustTier?: string;
  displayedValue?: string;
  quote?: string;
  pageUrl?: string;
  defaultCategory?: ReaderFeedbackCategory;
};

type ReaderFeedbackContextValue = {
  openFeedback: (draft?: ReaderFeedbackDraft) => void;
  closeFeedback: () => void;
  isOpen: boolean;
};

const ReaderFeedbackContext = createContext<ReaderFeedbackContextValue>({
  openFeedback: () => {},
  closeFeedback: () => {},
  isOpen: false,
});

export function useReaderFeedback(): ReaderFeedbackContextValue {
  return useContext(ReaderFeedbackContext);
}

const CLIENT_KEY_STORAGE = "onco:feedback-client-key";
let fallbackClientKey: string | null = null;

function generateClientKey(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID().replace(/-/g, "");
    }
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {
    // Fall through to Math.random fallback
  }
  return `rf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function getOrCreateFeedbackClientKey(): string {
  if (typeof window !== "undefined") {
    try {
      const existing = window.localStorage.getItem(CLIENT_KEY_STORAGE);
      if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
      const next = generateClientKey();
      window.localStorage.setItem(CLIENT_KEY_STORAGE, next);
      return next;
    } catch {
      try {
        const existing = window.sessionStorage.getItem(CLIENT_KEY_STORAGE);
        if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
        const next = generateClientKey();
        window.sessionStorage.setItem(CLIENT_KEY_STORAGE, next);
        return next;
      } catch {
        // Storage disabled; use in-memory token for this session.
      }
    }
  }
  if (!fallbackClientKey) fallbackClientKey = generateClientKey();
  return fallbackClientKey;
}

function currentPagePath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`.slice(0, 500);
}

export type FeedbackSubmitFn = (args: SubmitFeedbackArgs) => Promise<SubmitFeedbackResult>;

export function ReaderFeedbackModal({
  draft,
  onClose,
  submitOverride,
}: {
  draft: ReaderFeedbackDraft;
  onClose: () => void;
  /** Optional test-only override for submitting without a live Convex client. */
  submitOverride?: FeedbackSubmitFn;
}) {
  const convexSubmit = useMutation(api.submitFeedback);
  const submitFn: FeedbackSubmitFn = submitOverride ?? (args => convexSubmit(args));

  const [category, setCategory] = useState<ReaderFeedbackCategory>(draft.defaultCategory ?? "wrong-figure");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const doneBtnRef = useRef<HTMLButtonElement | null>(null);

  const pageUrl = draft.pageUrl || currentPagePath();
  const trimmedLen = note.trim().length;
  const charCount = note.length;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (status === "success") {
      doneBtnRef.current?.focus();
    }
  }, [status]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "submitting") return;

    if (trimmedLen < FEEDBACK_NOTE_MIN) {
      setStatus("error");
      setErrorMsg(`Please enter at least ${FEEDBACK_NOTE_MIN} characters describing what looks wrong or unclear.`);
      textareaRef.current?.focus();
      return;
    }
    if (trimmedLen > FEEDBACK_NOTE_MAX) {
      setStatus("error");
      setErrorMsg(`Please keep your note under ${FEEDBACK_NOTE_MAX} characters.`);
      textareaRef.current?.focus();
      return;
    }

    setStatus("submitting");
    setErrorMsg(null);

    try {
      const result = await submitFn({
        category,
        note: note.trim(),
        clientKey: getOrCreateFeedbackClientKey(),
        website: website || undefined,
        pageUrl,
        surface: draft.surface,
        recordKind: draft.recordKind,
        recordId: draft.recordId,
        recordLabel: draft.recordLabel,
        nctId: draft.nctId,
        pmid: draft.pmid,
        fieldPath: draft.fieldPath,
        trustTier: draft.trustTier,
        displayedValue: draft.displayedValue,
        quote: draft.quote,
      });

      if (result.ok) {
        setStatus("success");
      } else {
        setStatus("error");
        setErrorMsg(result.error || "Could not send feedback right now. Please try again.");
      }
    } catch {
      setStatus("error");
      setErrorMsg("Could not reach the server. Please check your connection and try again.");
    }
  };

  const hasContext = Boolean(
    draft.recordId ||
      draft.recordLabel ||
      draft.nctId ||
      draft.pmid ||
      draft.fieldPath ||
      draft.displayedValue ||
      draft.quote ||
      pageUrl,
  );

  return (
    <div
      className="rf-backdrop"
      role="presentation"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="rf-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rf-modal-title"
        aria-describedby="rf-privacy-note"
        data-testid="reader-feedback-modal"
      >
        <div className="rf-head">
          <div className="rf-title-row">
            <MessageSquareWarning size={17} aria-hidden="true" className="rf-title-icon" />
            <h2 id="rf-modal-title">Send feedback</h2>
          </div>
          <button
            type="button"
            className="rf-close"
            onClick={onClose}
            aria-label="Close feedback dialog"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {status === "success" ? (
          <div className="rf-success" role="status" data-testid="reader-feedback-success">
            <CheckCircle2 size={28} aria-hidden="true" className="rf-success-icon" />
            <h3>Thank you — feedback received</h3>
            <p>
              Your note has been stored privately for the OnCo editorial team to review. No account or contact
              information was collected.
            </p>
            <div className="rf-actions">
              <button
                ref={doneBtnRef}
                type="button"
                className="rf-submit"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="rf-form" onSubmit={handleSubmit} noValidate>
            {hasContext && (
              <div className="rf-context" data-testid="reader-feedback-context">
                <div className="rf-context-label">Attached context (read-only)</div>
                <dl className="rf-context-grid">
                  {pageUrl && (
                    <>
                      <dt>Page</dt>
                      <dd className="rf-mono">{pageUrl}</dd>
                    </>
                  )}
                  {(draft.recordLabel || draft.recordId) && (
                    <>
                      <dt>{draft.recordKind ? `${draft.recordKind}` : "Record"}</dt>
                      <dd>
                        <span>{draft.recordLabel || draft.recordId}</span>
                        {draft.recordLabel && draft.recordId && draft.recordLabel !== draft.recordId && (
                          <span className="rf-mono rf-sub-id"> ({draft.recordId})</span>
                        )}
                        {draft.nctId && <span className="rf-mono rf-sub-id"> · {draft.nctId}</span>}
                        {draft.pmid && <span className="rf-mono rf-sub-id"> · PMID {draft.pmid}</span>}
                      </dd>
                    </>
                  )}
                  {draft.fieldPath && (
                    <>
                      <dt>Field</dt>
                      <dd className="rf-mono">{draft.fieldPath}</dd>
                    </>
                  )}
                  {draft.trustTier && (
                    <>
                      <dt>Trust tier</dt>
                      <dd>{draft.trustTier}</dd>
                    </>
                  )}
                  {draft.displayedValue && (
                    <>
                      <dt>Value</dt>
                      <dd>{draft.displayedValue}</dd>
                    </>
                  )}
                  {draft.quote && (
                    <>
                      <dt>Quote</dt>
                      <dd className="rf-quote">“{draft.quote}”</dd>
                    </>
                  )}
                </dl>
              </div>
            )}

            <div className="rf-field">
              <label htmlFor="rf-category" className="rf-label">
                Category
              </label>
              <select
                id="rf-category"
                name="category"
                className="rf-select"
                value={category}
                onChange={e => setCategory(e.target.value as ReaderFeedbackCategory)}
                disabled={status === "submitting"}
              >
                {READER_FEEDBACK_CATEGORIES.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div id="rf-privacy-note" className="rf-privacy" role="note">
              <strong>Privacy:</strong> Please do not include personal or health details (no names, contact info, or
              medical records).
            </div>

            {/* Hidden honeypot field for automated bots */}
            <div className="rf-hp" aria-hidden="true">
              <label htmlFor="rf-website">Website</label>
              <input
                id="rf-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={e => setWebsite(e.target.value)}
              />
            </div>

            <div className="rf-field">
              <div className="rf-label-row">
                <label htmlFor="rf-note" className="rf-label">
                  What looks wrong, missing, or unclear?
                </label>
                <span
                  className={"rf-counter" + (charCount > FEEDBACK_NOTE_MAX ? " is-over" : "")}
                  aria-live="polite"
                >
                  {charCount} / {FEEDBACK_NOTE_MAX}
                </span>
              </div>
              <textarea
                ref={textareaRef}
                id="rf-note"
                name="note"
                className="rf-textarea"
                rows={4}
                maxLength={FEEDBACK_NOTE_MAX}
                required
                placeholder="Describe the discrepancy, missing citation, or edge case…"
                value={note}
                onChange={e => {
                  setNote(e.target.value);
                  if (status === "error") {
                    setStatus("idle");
                    setErrorMsg(null);
                  }
                }}
                disabled={status === "submitting"}
              />
            </div>

            {errorMsg && (
              <div className="rf-error" role="alert" data-testid="reader-feedback-error">
                {errorMsg}
              </div>
            )}

            <div className="rf-actions">
              <button
                type="button"
                className="rf-cancel"
                onClick={onClose}
                disabled={status === "submitting"}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rf-submit"
                disabled={status === "submitting" || trimmedLen < FEEDBACK_NOTE_MIN}
              >
                {status === "submitting" ? "Sending…" : "Send feedback"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Provider mounted at the EvidenceApp root.
 * Zero Convex reads on mount or browse: `ReaderFeedbackModal` (and its `useMutation`)
 * only mounts when the user explicitly opens the feedback dialog.
 */
export function ReaderFeedbackProvider({
  children,
  submitOverride,
}: {
  children: ReactNode;
  submitOverride?: FeedbackSubmitFn;
}) {
  const [draft, setDraft] = useState<ReaderFeedbackDraft | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const openFeedback = useCallback((nextDraft: ReaderFeedbackDraft = {}) => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement;
    }
    setDraft(nextDraft);
  }, []);

  const closeFeedback = useCallback(() => {
    setDraft(null);
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener && opener.isConnected) {
      setTimeout(() => opener.focus(), 0);
    }
  }, []);

  return (
    <ReaderFeedbackContext.Provider value={{ openFeedback, closeFeedback, isOpen: draft !== null }}>
      {children}
      {draft !== null && (
        <ReaderFeedbackModal
          draft={draft}
          onClose={closeFeedback}
          submitOverride={submitOverride}
        />
      )}
    </ReaderFeedbackContext.Provider>
  );
}
