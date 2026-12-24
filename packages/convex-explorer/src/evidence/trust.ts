/**
 * Shared trust-tier vocabulary for OnCo Explorer surfaces (Rule Contract v0).
 *
 * Hard invariant: never invent a trust tier when absent on a record.
 * `parseTrustTier` returns `null` if the record carries no recognized trust value.
 */

export type TrustTier = "checked" | "quoted" | "inferred" | "rejected";

export type TrustMeta = {
  tier: TrustTier;
  /** Short pill label matching the Rule Contract v0 vocabulary. */
  pill: string;
  /** Descriptive badge label for display-only banners and result strips. */
  badge: string;
  /** Concise explanation for tooltips. */
  title: string;
  /** Inline note for display-only results excluded from reasoning/Lean. */
  displayOnlyNote: string;
  /** Tone token for `.v3-chip.is-*` styling. */
  chipTone: "decided" | "proposed" | "warn";
};

export const TRUST_META: Record<TrustTier, TrustMeta> = {
  checked: {
    tier: "checked",
    pill: "checked",
    badge: "Checked",
    title: "Exact quote verified and passed second-model audit with nothing lost (not clinician-reviewed).",
    displayOnlyNote: "",
    chipTone: "decided",
  },
  quoted: {
    tier: "quoted",
    pill: "quoted",
    badge: "Quoted · display-only",
    title: "Exact quote found; not audited or class failed audit bar. Excluded from grades, verdicts, eligibility, and Lean certificates.",
    displayOnlyNote:
      "Verbatim source quote shown for reference only; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "warn",
  },
  inferred: {
    tier: "inferred",
    pill: "inferred",
    badge: "Inferred · display-only",
    title: "Inferred from context without a verbatim statement. Excluded from grades, verdicts, eligibility, and Lean certificates.",
    displayOnlyNote:
      "Inferred from context without a verbatim statement; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "proposed",
  },
  rejected: {
    tier: "rejected",
    pill: "rejected",
    badge: "Rejected · excluded",
    title: "Flagged wrong by audit; excluded from clinical reasoning, verdicts, and Lean certificates.",
    displayOnlyNote:
      "Flagged wrong by audit; excluded from grades, verdicts, eligibility, and Lean certificates.",
    chipTone: "warn",
  },
};

export function parseTrustTier(raw: unknown): TrustTier | null {
  if (raw === "checked" || raw === "quoted" || raw === "inferred" || raw === "rejected") {
    return raw;
  }
  return null;
}

export function isDisplayOnlyTrust(tier: TrustTier | null): tier is "quoted" | "inferred" | "rejected" {
  return tier === "quoted" || tier === "inferred" || tier === "rejected";
}
