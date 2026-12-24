/**
 * Shared trust-tier vocabulary for OnCo Explorer surfaces (Rule Contract v0).
 *
 * Hard invariant: never invent a trust tier when absent on a record.
 * `parseTrustTier` returns `null` if the record carries no recognized trust value.
 */

export type TrustTier = "checked" | "quoted" | "inferred" | "rejected";
export type TrustLabel = TrustTier | "withheld";

export type TrustMeta = {
  tier: TrustLabel;
  /** Short pill label matching the Rule Contract v0 vocabulary. */
  pill: string;
  /** Capitalized display name for legends and headings. */
  label: string;
  /** Descriptive badge label for display-only banners and result strips. */
  badge: string;
  /** Concise explanation for tooltips. */
  title: string;
  /** Plain-language explanation for patients and carers (used in the trust legend). */
  plainLanguage: string;
  /** Short note on how OnCo uses this tier in summaries, verdicts, and filters. */
  usageNote: string;
  /** Inline note for display-only results excluded from reasoning/Lean. */
  displayOnlyNote: string;
  /** Tone token for `.v3-chip.is-*` styling. */
  chipTone: "decided" | "proposed" | "warn";
};

export const TRUST_META: Record<TrustTier, TrustMeta> = {
  checked: {
    tier: "checked",
    pill: "checked",
    label: "Checked",
    badge: "Checked",
    title: "Exact quote verified and passed second-model audit with nothing lost (not clinician-reviewed).",
    plainLanguage:
      "The exact quote was found in the source paper or registry and passed a second-model check with nothing left out. This is an automated check, not a review by a clinician.",
    usageNote: "Used in summaries, comparisons, and decision filters.",
    displayOnlyNote: "",
    chipTone: "decided",
  },
  quoted: {
    tier: "quoted",
    pill: "quoted",
    label: "Quoted",
    badge: "Quoted · display-only",
    title: "Exact quote found; not audited or class failed audit bar. Excluded from grades, verdicts, eligibility, and Lean certificates.",
    plainLanguage:
      "The exact wording was found in the source so you can read it directly, but it has not passed the full audit check.",
    usageNote: "Shown for reference only. Not used in grades, verdicts, or trial filters.",
    displayOnlyNote:
      "Verbatim source quote shown for reference only; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "warn",
  },
  inferred: {
    tier: "inferred",
    pill: "inferred",
    label: "Inferred",
    badge: "Inferred · display-only",
    title: "Inferred from context without a verbatim statement. Excluded from grades, verdicts, eligibility, and Lean certificates.",
    plainLanguage:
      "Worked out from surrounding context in the paper rather than stated word for word.",
    usageNote: "Shown for reference only. Not used in grades, verdicts, or trial filters.",
    displayOnlyNote:
      "Inferred from context without a verbatim statement; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "proposed",
  },
  rejected: {
    tier: "rejected",
    pill: "rejected",
    label: "Rejected",
    badge: "Rejected · excluded",
    title: "Flagged wrong by audit; excluded from clinical reasoning, verdicts, and Lean certificates.",
    plainLanguage:
      "Flagged as incorrect during checking. Shown only where needed for transparency.",
    usageNote: "Excluded from grades, verdicts, eligibility, and Lean certificates.",
    displayOnlyNote:
      "Flagged wrong by audit; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "warn",
  },
};

export const WITHHELD_META: TrustMeta = {
  tier: "withheld",
  pill: "withheld",
  label: "Withheld",
  badge: "Withheld · check source",
  title: "Value withheld pending verification or too nuanced for a single structured field; check the original source or registry.",
  plainLanguage:
    "A detail was held back while awaiting verification or could not be reduced to a single value without losing context. Narrowing filters keep these records visible so nothing is silently hidden.",
  usageNote: "Check the original source or trial registry record directly.",
  displayOnlyNote:
    "Value withheld pending verification; check the original source or registry record directly.",
  chipTone: "warn",
};

export const TRUST_LABEL_META: Record<TrustLabel, TrustMeta> = {
  ...TRUST_META,
  withheld: WITHHELD_META,
};

export const TRUST_LEGEND_ORDER: readonly TrustLabel[] = [
  "checked",
  "quoted",
  "inferred",
  "rejected",
  "withheld",
];

export function parseTrustTier(raw: unknown): TrustTier | null {
  if (raw === "checked" || raw === "quoted" || raw === "inferred" || raw === "rejected") {
    return raw;
  }
  return null;
}

export function parseTrustLabel(raw: unknown): TrustLabel | null {
  if (raw === "withheld") return "withheld";
  return parseTrustTier(raw);
}

export function isDisplayOnlyTrust(
  tier: TrustLabel | null,
): tier is "quoted" | "inferred" | "rejected" | "withheld" {
  return tier === "quoted" || tier === "inferred" || tier === "rejected" || tier === "withheld";
}
