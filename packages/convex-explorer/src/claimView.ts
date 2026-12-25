import type {
  ClaimAssumptionSummary,
  ClaimCompositionScenario,
  ClaimCompositionSummary,
  ClaimDefeater,
  ClaimEvidenceItem,
  ClaimRow,
} from "./api";
import { label, object, text } from "./format";

/** Compare note text the way a reader would: case, spacing and a final full stop do not make two notes different. */
export const noteKey = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.\s]+$/, "")
    .toLowerCase();

const NOTE_LABELS: Record<string, string> = {
  imprecise: "Imprecise",
  immature: "Immature data",
  superseded: "Superseded",
  analysis: "Analysis",
  subgroup: "Subgroup",
  confounded: "Confounding",
  "post-randomization": "Formed after randomization",
  neoadjuvantImmunotherapy: "Neoadjuvant immunotherapy",
};
export const noteLabel = (key: string) => NOTE_LABELS[key] ?? label(key);

export type MergedNote = { labels: string[]; text: string };

/**
 * Applicability notes keyed by concern often repeat one sentence under two keys (immature and imprecise). Show the
 * sentence once with both labels, and drop it entirely when a defeater on the same card already says it.
 */
export function mergeNotes(entries: [string, string][], shown: Set<string> = new Set()): MergedNote[] {
  const byText = new Map<string, MergedNote>();
  for (const [key, value] of entries) {
    const k = noteKey(value);
    if (!k || shown.has(k)) continue;
    const existing = byText.get(k);
    const name = noteLabel(key);
    if (existing) {
      if (!existing.labels.includes(name)) existing.labels.push(name);
    } else byText.set(k, { labels: [name], text: value.trim() });
  }
  return [...byText.values()];
}

const PURE_DESIGN_STATEMENT_PATTERNS: readonly RegExp[] = [
  /^(?:(?:there (?:is|was)|(?:this|the) (?:study|trial|cohort|design|estimate|analysis|series) (?:has|had|is|was)) )?(?:no (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?|without (?:a |an )?(?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?)[.!]?$/i,
  /^(?:(?:this|the|a|an) )?(?:study|trial|cohort|design|estimate|analysis|series) (?:(?:has|had) no|(?:lacks?|lacked)(?: a| an)?|with no|without(?: a| an)?) (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?[.!]?$/i,
  /^(?:(?:this|the) (?:study|trial|cohort|design|estimate|analysis|series) (?:is|was) )?(?:(?:a|an) )?(?:(?:open[- ]label|non[- ]randomi[sz]ed|phase (?:[12]|i{1,2}|1\/2|i\/ii)|uncontrolled|single[- ]arm) )*(?:single[- ]arm|uncontrolled)(?: (?:study|trial|cohort|design|analysis|series))?(?: (?:with no|without(?: a| an)?) (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?)?[.!]?$/i,
];

/**
 * True only when an open undercutting defeater's entire statement is purely a single-arm / no-control-group
 * design note. Strictly aligned with `designWarning` in `packages/convex-mirror/src/explorer-sync.ts` so
 * undermining defeaters and multi-sentence bundled objections are never demoted.
 */
export function isDesignDefeater(d: Pick<ClaimDefeater, "kind" | "statement"> & { status?: string }): boolean {
  if (d.status !== undefined && d.status !== "open") return false;
  if (d.kind !== "undercutting" && d.kind !== "uncontrolled" && d.kind !== "single-arm") return false;
  const statement = d.statement.trim().replace(/\s+/g, " ");
  if (!statement) return false;
  return PURE_DESIGN_STATEMENT_PATTERNS.some(re => re.test(statement));
}

/**
 * Open defeaters that are real disputes, using the corpus's count when it has one. Older records fall back to
 * reading the statements, so "no control group" is shown as a design badge rather than as an open problem.
 */
export function openDefeaters(row: ClaimRow) {
  const open = row.defeaters.filter(d => d.status === "open");
  const design = open.filter(isDesignDefeater);
  const singleArm = row.isSingleArmDesign ?? (design.length > 0 || row.evidenceItems.some(e => e.inference === "single-arm"));
  const substantive = row.substantiveOpenDefeatersCount ?? open.length - design.length;
  return { open, design, singleArm, substantive: Math.max(0, substantive) };
}

const STATUS: Record<string, string> = {
  open: "Open defeater",
  residual: "Accepted limitation",
  resolved: "Resolved",
};
const KIND: Record<string, string> = {
  undercutting: "weakens the inference",
  undermining: "questions the evidence",
  rebutting: "contrary evidence",
};
export const defeaterStatus = (status: string) => STATUS[status] ?? label(status);
export const defeaterKind = (kind: string) => KIND[kind] ?? label(kind).toLowerCase();

const INFERENCE: Record<string, string> = {
  "rate-description": "Observed rate",
  "randomized-comparison": "Randomized comparison",
  "randomized-subgroup": "Randomized subgroup",
  "observational-comparison": "Observational comparison",
  "single-arm": "Single-arm study",
  "cross-trial": "Cross-trial comparison",
  "systematic-review": "Systematic review",
  regulatory: "Regulatory review",
};
export const inferenceLabel = (inference: string) => INFERENCE[inference] ?? label(inference);

const sectionNames: Record<string, string> = { abstract: "abstract", "full-text": "full text" };
export const quoteSummary = (section: string, location: string) =>
  "Source quote" + (section || location ? " (" + [sectionNames[section] ?? section, location].filter(Boolean).join(" · ") + ")" : "");

/**
 * Settings are tagged both as parts and as their compound ("metastatic", "first-line" and "metastatic-first-line").
 * Keep the most specific one. "Adjuvant (all)" is also implied by any other adjuvant setting.
 */
export function mergeSettings(settings: string[]) {
  return settings.filter(
    s =>
      !settings.some(
        other =>
          other !== s &&
          (other.startsWith(s + "-") ||
            other.endsWith("-" + s) ||
            other.includes("-" + s + "-") ||
            (s === "adjuvant" && other.includes("adjuvant"))),
      ),
  );
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
/** Strategy chips humanised; trial-registration bookkeeping is not a treatment strategy and is not shown. */
export function strategyChips(strategies: string[] | undefined) {
  return (strategies ?? [])
    .filter(s => !/\bregistration$/i.test(s.trim()))
    .map(s =>
      s
        .split(" · ")
        .map(part => (SLUG.test(part) ? part.replaceAll("-", " ") : part))
        .join(" · "),
    );
}

/**
 * Drugs in the order a reader needs them: what was given, then what it was compared with. The corpus says which is
 * which when it can; otherwise the arms named by the first result decide, and failing that the statement's order.
 */
export function drugRoles(
  row: Pick<ClaimRow, "drugs" | "statement" | "interventionDrugs" | "comparatorDrugs" | "evidenceItems">,
  name: (drug: string) => string = label,
) {
  const all = row.drugs ?? [];
  const mentioned = (drug: string, s: string) => {
    const words = [drug, drug.replaceAll("-", " "), name(drug)].map(w => w.toLowerCase());
    const hay = s.toLowerCase();
    return words.some(w => w && new RegExp("(?:^|[^a-z])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:$|[^a-z])").test(hay));
  };
  if (row.interventionDrugs?.length || row.comparatorDrugs?.length) {
    const intervention = row.interventionDrugs ?? [];
    const comparator = (row.comparatorDrugs ?? []).filter(d => !intervention.includes(d));
    const other = all.filter(d => !intervention.includes(d) && !comparator.includes(d));
    return { intervention, comparator, other, explicit: true };
  }
  const body = row.evidenceItems.find(e => e.body)?.body;
  const group = text(body?.group),
    reference = text(body?.referenceGroup);
  if (group && reference) {
    const intervention = all.filter(d => mentioned(d, group));
    const comparator = all.filter(d => !intervention.includes(d) && mentioned(d, reference));
    if (intervention.length) {
      const other = all.filter(d => !intervention.includes(d) && !comparator.includes(d));
      return { intervention, comparator, other, explicit: false };
    }
  }
  const position = (d: string) => {
    const hay = row.statement.toLowerCase();
    const at = [d, d.replaceAll("-", " "), name(d)].map(w => hay.indexOf(w.toLowerCase())).filter(i => i >= 0);
    return at.length ? Math.min(...at) : Infinity;
  };
  const ordered = [...all].sort((a, b) => position(a) - position(b));
  return { intervention: ordered, comparator: [] as string[], other: [] as string[], explicit: false };
}

export type StudyGroup = { id: string; items: ClaimEvidenceItem[]; indices: number[] };

/** Evidence grouped by the study it came from, in first-seen order. */
export function groupEvidence(items: ClaimEvidenceItem[]): StudyGroup[] {
  const groups = new Map<string, StudyGroup>();
  items.forEach((item, index) => {
    const id =
      item.paperId ||
      item.pmid ||
      (item.quoteLabel ? "quote:" + item.quoteLabel : "") ||
      text(object(item.body?.source).url) ||
      "result:" + (item.resultId || index);
    const group = groups.get(id) ?? { id, items: [], indices: [] };
    group.items.push(item);
    group.indices.push(index);
    groups.set(id, group);
  });
  return [...groups.values()];
}

/* Typed transferability (docs/TRANSFERABILITY-ASSUMPTIONS.md). Every field is optional on older editions. */

const ACRONYMS: Record<string, string> = {
  brca: "BRCA",
  her2: "HER2",
  egfr: "EGFR",
  pdl1: "PD-L1",
  ild: "ILD",
  rcb: "RCB",
  ecog: "ECOG",
  msi: "MSI",
  hrd: "HRD",
  alk: "ALK",
  kras: "KRAS",
};

/** "neoadjuvantImmunotherapy", "time-origin" or "germlineBrca" as words: "neoadjuvant immunotherapy", "germline BRCA". */
export function humanize(raw: string, capital = true) {
  const words = raw
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(w => ACRONYMS[w.toLowerCase()] ?? w.toLowerCase());
  const out = words.join(" ");
  return capital && out ? out[0]!.toUpperCase() + out.slice(1) : out;
}

const TRANSFER_KIND: Record<string, string> = {
  "effect-homogeneity": "Effect homogeneity",
  "baseline-exchangeability": "Baseline exchangeability",
  "hazard-shape": "Hazard shape",
  "clock-shift": "Clock shift",
  "endpoint-equivalence": "Endpoint equivalence",
  "constant-effect": "Constant effect",
  "modifier-independence": "Modifier independence",
  "effect-attenuation": "Effect attenuation",
  mechanism: "Mechanism",
  "exposure-equivalence": "Exposure equivalence",
};
export const transferKindLabel = (kind: string) => TRANSFER_KIND[kind] ?? humanize(kind);

const CARRIES: Record<string, string> = {
  "relative-effect": "relative effect",
  "absolute-risk": "absolute risk",
  "hazard-shape": "hazard shape",
  "null-effect": "null effect",
  "direction-only": "direction only",
};
export const carriesLabel = (scale: string) => "Carries " + (CARRIES[scale] ?? humanize(scale, false));

const FAILS_TO: Record<string, string> = {
  "no-effect": "no effect",
  "smaller-effect": "smaller effect",
  "source-does-not-apply": "source does not apply",
  "unknown-direction": "direction unknown",
};
export const failsToLabel = (failsTo: string) => "If wrong: " + (FAILS_TO[failsTo] ?? humanize(failsTo, false));

/** The differences an assumption crosses, as one phrase: "Bridges: pathologic response, phase, time origin". */
export const bridgesLabel = (bridges: string[]) =>
  bridges.length ? "Bridges: " + bridges.map(b => humanize(b, false)).join(", ") : "";

export type AssumptionStatus = ClaimAssumptionSummary["status"];
const ASSUMPTION_STATUS: Record<AssumptionStatus, string> = {
  contested: "Contested",
  qualified: "Qualified",
  unchallenged: "Unchallenged",
};
/** A status this client does not know is shown as qualified, never as unchallenged. */
export const assumptionStatus = (status: string): AssumptionStatus =>
  status in ASSUMPTION_STATUS ? (status as AssumptionStatus) : "qualified";
export const assumptionStatusLabel = (status: string) => ASSUMPTION_STATUS[assumptionStatus(status)];

/** The bridge's status is its weakest assumption's; the detail counts each status in order of concern. */
export function bridgeSummary(assumptions: Pick<ClaimAssumptionSummary, "status">[]) {
  const counts: Record<AssumptionStatus, number> = { contested: 0, qualified: 0, unchallenged: 0 };
  for (const a of assumptions) counts[assumptionStatus(a.status)]++;
  const status: AssumptionStatus = counts.contested ? "contested" : counts.qualified ? "qualified" : "unchallenged";
  const detail = (Object.keys(counts) as AssumptionStatus[])
    .filter(k => counts[k])
    .map(k => `${counts[k]} ${k}`)
    .join(" · ");
  return { status, counts, detail, total: assumptions.length };
}

/** "event-free-survival" keeps its compound: "event-free survival". */
export const endpointPhrase = (endpoint: string) => humanize(endpoint, false).replace(/ free\b/g, "-free");

/** "36-month event-free survival": the landmark and endpoint a composed figure estimates. */
export function estimandLabel(c: Pick<ClaimCompositionSummary, "landmarkValue" | "landmarkUnit" | "endpoint">) {
  const unit = humanize(c.landmarkUnit ?? "", false).replace(/s$/, "");
  const landmark = Number.isFinite(c.landmarkValue) && unit ? `${c.landmarkValue}-${unit}` : "";
  return [landmark, endpointPhrase(c.endpoint ?? "")].filter(Boolean).join(" ");
}

export const percent = (value: number) => (Number.isFinite(value) ? value.toFixed(1) + "%" : "Not given");

const STANDING: Record<string, string> = { contested: "Contested", conditional: "Conditional" };
export const standingLabel = (standing: string) => STANDING[standing] ?? humanize(standing);
/** Tone for a standing: contested is a warning; anything else composed is still only conditional. */
export const standingTone = (standing: string) => (standing === "contested" ? "contested" : "qualified");

const SCENARIO_KIND: Record<ClaimCompositionScenario["kind"], string> = {
  central: "Central",
  "assumption-fails": "If an assumption fails",
  "ci-lower": "95% CI bound",
  "ci-upper": "95% CI bound",
};
export const scenarioKindLabel = (kind: string) => SCENARIO_KIND[kind as ClaimCompositionScenario["kind"]] ?? humanize(kind);
const SCENARIO_ORDER: Record<string, number> = { central: 0, "assumption-fails": 1, "ci-lower": 2, "ci-upper": 2 };

/**
 * A composed estimate as a reader needs it: what it estimates, every scenario with the central one first, and the
 * span of the interval scenarios. The span is taken from the figures, not from which bound is called lower, because
 * a lower hazard ratio gives a higher survival rate.
 */
export function compositionView(c: ClaimCompositionSummary) {
  const scenarios = (c.scenarios ?? [])
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (SCENARIO_ORDER[a.s.kind] ?? 3) - (SCENARIO_ORDER[b.s.kind] ?? 3) || a.i - b.i)
    .map(({ s }) => s);
  const bounds = scenarios
    .filter(s => s.kind === "ci-lower" || s.kind === "ci-upper")
    .map(s => s.valuePercent)
    .filter(Number.isFinite);
  const ciRange = bounds.length >= 2 ? ([Math.min(...bounds), Math.max(...bounds)] as const) : null;
  return {
    estimand: estimandLabel(c),
    timeOrigin: c.timeOrigin ? humanize(c.timeOrigin, false) : "",
    scenarios,
    ciRange,
    standing: standingLabel(c.standing),
    tone: standingTone(c.standing),
  };
}
