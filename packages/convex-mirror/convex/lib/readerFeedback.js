// Pure validation, privacy sanitization, and rate-limit helpers for private reader feedback.
// Never stores PII/contact fields (no name, email, phone), IP addresses, or user-agent strings.

export const FEEDBACK_CATEGORIES = [
  "wrong-figure",
  "missing-source",
  "eligibility-edge-case",
  "confusing-wording",
  "other",
];

export const FEEDBACK_STATUSES = ["new", "triaged", "resolved", "dismissed"];

export const NOTE_MIN_LEN = 5;
export const NOTE_MAX_LEN = 2000;

export const FIELD_LIMITS = {
  pageUrl: 500,
  surface: 80,
  recordKind: 60,
  recordId: 200,
  recordLabel: 300,
  nctId: 40,
  pmid: 40,
  fieldPath: 300,
  trustTier: 200,
  displayedValue: 500,
  quote: 800,
  triageNote: 1000,
};

export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
export const CLIENT_MAX_PER_WINDOW = 5;
export const GLOBAL_MAX_PER_WINDOW = 60;

const CATEGORY_SET = new Set(FEEDBACK_CATEGORIES);

function cleanOptional(value, maxLen) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export function sanitizeClientKey(raw) {
  if (typeof raw !== "string") return "anon";
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return cleaned || "anon";
}

/**
 * Validate and normalize a reader feedback submission.
 * Returns one of:
 *   - `{ kind: "honeypot" }` (silent drop; 0 DB reads, 0 DB writes)
 *   - `{ kind: "error", code: "validation", error: string }`
 *   - `{ kind: "valid", doc: object }`
 */
export function prepareFeedbackSubmission(args, now = Date.now()) {
  if (typeof args?.website === "string" && args.website.trim().length > 0) {
    return { kind: "honeypot" };
  }

  const category = typeof args?.category === "string" ? args.category.trim() : "";
  if (!CATEGORY_SET.has(category)) {
    return { kind: "error", code: "validation", error: "Please choose a valid feedback category." };
  }

  const note = typeof args?.note === "string" ? args.note.trim() : "";
  if (note.length < NOTE_MIN_LEN) {
    return {
      kind: "error",
      code: "validation",
      error: `Please enter at least ${NOTE_MIN_LEN} characters describing what looks wrong or unclear.`,
    };
  }
  if (note.length > NOTE_MAX_LEN) {
    return {
      kind: "error",
      code: "validation",
      error: `Feedback note must be ${NOTE_MAX_LEN} characters or fewer.`,
    };
  }

  const doc = {
    createdAt: now,
    status: "new",
    clientBucket: sanitizeClientKey(args?.clientKey),
    category,
    note,
  };

  for (const field of [
    "pageUrl",
    "surface",
    "recordKind",
    "recordId",
    "recordLabel",
    "nctId",
    "pmid",
    "fieldPath",
    "trustTier",
    "displayedValue",
    "quote",
  ]) {
    const val = cleanOptional(args?.[field], FIELD_LIMITS[field]);
    if (val !== undefined) doc[field] = val;
  }

  return { kind: "valid", doc };
}

function formatRetryMinutes(retryAfterSec) {
  const mins = Math.max(1, Math.ceil(retryAfterSec / 60));
  return mins === 1 ? "about 1 minute" : `about ${mins} minutes`;
}

/**
 * Shared mutation handler for `explorer:submitFeedback`.
 * Bounded index reads: at most CLIENT_MAX_PER_WINDOW + GLOBAL_MAX_PER_WINDOW docs per submission.
 */
export async function handleSubmitFeedback(ctx, args, now = Date.now()) {
  const prepared = prepareFeedbackSubmission(args, now);
  if (prepared.kind === "honeypot") {
    return { ok: true, accepted: false };
  }
  if (prepared.kind === "error") {
    return { ok: false, code: prepared.code, error: prepared.error };
  }

  const { doc } = prepared;
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  const recentClient = await ctx.db
    .query("readerFeedback")
    .withIndex("by_clientBucket_createdAt", q =>
      q.eq("clientBucket", doc.clientBucket).gte("createdAt", windowStart),
    )
    .take(CLIENT_MAX_PER_WINDOW);

  if (recentClient.length >= CLIENT_MAX_PER_WINDOW) {
    const oldest = recentClient[0]?.createdAt ?? now;
    const retryAfterSec = Math.max(60, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return {
      ok: false,
      code: "rate_limited",
      retryAfterSec,
      error: `You have sent several feedback notes recently. Please try again in ${formatRetryMinutes(retryAfterSec)}.`,
    };
  }

  const recentGlobal = await ctx.db
    .query("readerFeedback")
    .withIndex("by_createdAt", q => q.gte("createdAt", windowStart))
    .take(GLOBAL_MAX_PER_WINDOW);

  if (recentGlobal.length >= GLOBAL_MAX_PER_WINDOW) {
    const oldest = recentGlobal[0]?.createdAt ?? now;
    const retryAfterSec = Math.max(60, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    return {
      ok: false,
      code: "rate_limited",
      retryAfterSec,
      error: `Feedback is temporarily busy. Please try again in ${formatRetryMinutes(retryAfterSec)}.`,
    };
  }

  const id = await ctx.db.insert("readerFeedback", doc);
  return { ok: true, accepted: true, id };
}
