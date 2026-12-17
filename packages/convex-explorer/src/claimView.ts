import type { ClaimDefeater, ClaimEvidenceItem, ClaimRow } from "./api";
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

/** A defeater that only says the design had no control group. It is a property of the study, not an open dispute. */
export const isDesignDefeater = (d: Pick<ClaimDefeater, "statement">) =>
  /\bno (?:concurrent |randomi[sz]ed |internal )?(?:control|comparator)(?: group| arm)?\b|\bsingle[- ]arm\b|\bwithout a (?:control|comparator)\b|\buncontrolled\b/i.test(
    d.statement,
  );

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
