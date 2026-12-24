import { endpointFamily, type Claim, type Defeater } from "./argument";

/**
 * Deterministic 7-type note classification (Release 1, DISCOUNTING.md Section 5).
 *
 * Every stated defeater/note is typed by what it actually doubts, and the type decides
 * whether it lowers a claim's grade, blocks an option, flags harm uncertainty, blocks
 * head-to-head ranking, sets population scope, or belongs in the OnCo correction queue.
 */
export const NOTE_TYPES = [
  "doubt-about-estimate",
  "decision-not-tested",
  "survival-not-shown",
  "population-scope",
  "safety-gap-or-signal",
  "no-head-to-head",
  "onco-housekeeping",
] as const;

export type NoteType = (typeof NOTE_TYPES)[number];

export type NoteClassification = {
  id: string;
  type: NoteType;
  reason: string;
  /** Whether this note lowers the target claim's GRADE tier (when open or residual). */
  lowersTargetGrade: boolean;
  /** Optional GRADE domain override when a doubt specifically concerns imprecision (e.g. untested comparison). */
  gradeDomain?: "imprecision";
  /** Whether this note blocks an option from being "supported" when open (and in scope). */
  blocksWhenOpen: "always" | "on-for" | "outside-scope" | "never";
  /** Whether this note should surface "Harm uncertain" beside the option label. */
  flagsHarmUncertain: boolean;
  /** Whether this note belongs in the OnCo correction queue rather than evidence grading. */
  housekeeping: boolean;
};

const HOUSEKEEPING_RE =
  /\b(card headline|perioperative-treatment card|decision tool|the card should say|the aid says|headline limits|onco(?:'s)? (?:own )?card|without naming a regimen|the page says|correction queue)\b/i;

const DECISION_NOT_TESTED_RE =
  /\b(not stopping against continuing|stopping against continuing|no randomi[sz]ed trial has tested|does not test (?:whether|stopping|continuing|switching)|cannot establish a benefit from skipping|was not (?:tested|randomi[sz]ed) (?:to|for|against)|gives no figure for the complete-response group|overall survival report gives no figure for)\b/i;

const SURVIVAL_NOT_SHOWN_RE =
  /\b(does not establish (?:that people live(?:d)? longer|an overall survival|overall survival)|cannot show (?:an overall survival|how long (?:people|patients|children) lived)|overall survival (?:data )?(?:were|was|are|is) (?:immature|not (?:yet )?(?:reported|mature|shown|established))|gives no overall survival comparison|alone does not establish that people live|is not overall survival|no overall survival comparison|survival (?:advantage|benefit) (?:is|was) not (?:yet )?(?:established|shown)|alone cannot show how long)\b/i;

const NO_HEAD_TO_HEAD_RE =
  /\b(no randomi[sz]ed trial compares|did not randomi[sz]e (?:the two|patients between)|separate .{0,40}control groups|common control|direct comparison remains missing|head[- ]to[- ]head|cannot (?:identify a superior regimen|rank these options|determine which .{0,30} to choose)|cross-trial comparison|comparing their hazard ratios cannot identify)\b/i;

const SAFETY_GAP_RE =
  /\b(safety claim does not|cardiac risk|qtc prolongation|adverse events in general|excess risk from|past allergic reaction|risk of death among everyone treated|cardiac and sudden deaths)\b/i;

const POPULATION_SCOPE_RE =
  /\b(drug(?:'s)? label covers|fda label|ema label|authorisations? cover|label (?:limits|covers|restricts|is restricted)|enrolled node-positive disease at earlier stages|stages? [ivx]+(?:\s*(?:to|–|-)\s*[ivx]+)?\s+only|cannot separate those contributions or establish the effect of adding|not a basis for treating the earlier stages on the label)\b/i;

const UNTESTED_COMPARISON_RE =
  /\b(percentages are printed without a comparison|printed without a (?:formal |statistical )?comparison|not tested for a difference|no (?:formal |statistical )?comparison between|without a statistical comparison|gives limited evidence for repeating)\b/i;

/**
 * Deterministically classify a defeater/note into one of the 7 Release 1 note types.
 */
export function classifyNote(
  defeater: Pick<Defeater, "id" | "kind" | "status" | "statement" | "appliesWhen">,
  targetClaim?: Pick<Claim, "id" | "kind" | "outcome">,
): NoteClassification {
  const text = defeater.statement ?? "";
  const id = defeater.id;
  const targetFamily = endpointFamily(targetClaim?.outcome?.endpoint);

  // Narrow rollback (24 Dec, AUDIT-R1 stop rule: 9/122 = 7.4% false benefit):
  // Every open note blocks ("always") and lowers target claim grade ("lowersTargetGrade: true") again
  // until note-typing rules are re-audited without id-suffix shortcuts.
  // Keep classification metadata (`type`, `flagsHarmUncertain`, `housekeeping`, and `gradeDomain: "imprecision"`
  // for untested-comparison / limited-repeat-evidence notes).
  const isUntestedComparison = UNTESTED_COMPARISON_RE.test(text);

  // 1. OnCo housekeeping (flagged for correction queue; still blocks/lowers during narrow rollback)
  if (HOUSEKEEPING_RE.test(text)) {
    return {
      id,
      type: "onco-housekeeping",
      reason: "OnCo card/copy housekeeping note; blocks and lowers grade during narrow rollback",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: false,
      housekeeping: true,
    };
  }

  // 2. The decision itself was not tested (blocks wherever the note sits — e.g. Case 12 KEYNOTE-522 continuation)
  if (DECISION_NOT_TESTED_RE.test(text)) {
    return {
      id,
      type: "decision-not-tested",
      reason: "Notes that the clinical decision itself was not tested; blocks option wherever it sits",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: false,
      housekeeping: false,
    };
  }

  // 3. Survival not shown (blocks and lowers grade during narrow rollback; no id-suffix unblocking)
  const isNonSurvivalClaim = targetFamily !== "death";
  if (isNonSurvivalClaim && SURVIVAL_NOT_SHOWN_RE.test(text)) {
    return {
      id,
      type: "survival-not-shown",
      reason: "Notes missing/unproven overall survival on a non-survival endpoint; blocks and lowers grade during narrow rollback",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: false,
      housekeeping: false,
    };
  }

  // 4. No head-to-head comparison (blocks and lowers grade during narrow rollback)
  if (
    NO_HEAD_TO_HEAD_RE.test(text) ||
    (targetClaim?.kind === "translation" && /ranking|comparison|common-control/i.test(id))
  ) {
    return {
      id,
      type: "no-head-to-head",
      reason: "Notes absence of a head-to-head comparison; blocks and lowers grade during narrow rollback",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: false,
      housekeeping: false,
    };
  }

  // 5. Safety gap or signal (blocks and lowers grade during narrow rollback; keeps 'Harm uncertain' flag)
  if (targetClaim?.kind === "safety" || (targetClaim?.kind !== "effect" && SAFETY_GAP_RE.test(text))) {
    return {
      id,
      type: "safety-gap-or-signal",
      reason: "Safety gap or signal; blocks and lowers grade during narrow rollback and surfaces 'Harm uncertain'",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: true,
      housekeeping: false,
    };
  }

  // 6. Population / label scope (blocks and lowers grade during narrow rollback)
  if (id.includes("label-stage") || POPULATION_SCOPE_RE.test(text)) {
    return {
      id,
      type: "population-scope",
      reason: "Defines who the trial or label covers; blocks and lowers grade during narrow rollback",
      lowersTargetGrade: true,
      blocksWhenOpen: "always",
      flagsHarmUncertain: false,
      housekeeping: false,
    };
  }

  // 7. Default: genuine doubt about the estimate itself
  // When the note records that figures/percentages are printed without a statistical comparison
  // (or limited evidence for repeating a drug), it specifically concerns imprecision rather than indirectness.
  return {
    id,
    type: "doubt-about-estimate",
    reason: isUntestedComparison
      ? "Doubt about an untested comparison or sparse repeat evidence; lowers imprecision and blocks if open"
      : "Doubt about the clinical estimate itself; lowers claim grade and blocks if open",
    lowersTargetGrade: true,
    ...(isUntestedComparison ? { gradeDomain: "imprecision" as const } : {}),
    blocksWhenOpen: "always",
    flagsHarmUncertain: false,
    housekeeping: false,
  };
}
