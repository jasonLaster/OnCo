import type { ApiDecision } from "./api-export";
import { OTHER_VALUE } from "./eligibility";
import { dimensionLabel } from "./reasoning-labels";

type SituationLite = { cancer: string } & Record<string, string | readonly string[] | undefined>;

export type ProfileDimension = {
  id: string;
  label: string;
  values: string[];
  decisive: number;
  /** True when "something else" is a real answer: the decision's situation leaves the dimension unrestricted and it is not exhaustive. */
  open: boolean;
};

const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/**
 * Dimensions whose values cover every person (situation.ts `DIMENSION_META`, `exhaustive`): a polyp is in one of the
 * size bands, so there is no "something else" to offer. src/lib/reasoning/api-export.test.ts holds this to the schema.
 */
export const EXHAUSTIVE_PROFILE_DIMENSIONS: readonly string[] = ["axillaryNodes", "ageBand", "polypSizeBand", "gbmAgeGroup"];

/**
 * The characteristics that can change which options apply: every dimension an option's branches restrict that the
 * decision's own situation leaves open or open to more than one value, and the cancer when branches name more than
 * one. Those the engine named as deciding an option at the decision's situation come first.
 */
export function profileDimensions(d: Pick<ApiDecision, "situation" | "options">): ProfileDimension[] {
  const situation = d.situation as unknown as Record<string, unknown>;
  const values = new Map<string, string[]>();
  const decisive = new Map<string, number>();
  const add = (k: string, v: string) => { const l = values.get(k) ?? []; if (!l.includes(v)) l.push(v); values.set(k, l); };
  for (const o of d.options) {
    for (const m of o.missingDimensions) decisive.set(m, (decisive.get(m) ?? 0) + 1);
    for (const b of o.branches as unknown as Record<string, unknown>[]) {
      for (const [k, v] of Object.entries(b)) {
        if (k === "cancer") { if (typeof v === "string") add(k, v); continue; }
        const own = listOf(situation[k]);
        for (const x of listOf(v)) if (!own.length || own.includes(x)) add(k, x);
      }
    }
  }
  const out: ProfileDimension[] = [];
  for (const [id, vs] of values) {
    if (id === "cancer") {
      const cancers = vs.filter((c) => c !== situation.cancer);
      if (cancers.length) out.push({ id, label: "Cancer", values: [String(situation.cancer), ...cancers], decisive: 0, open: false });
      continue;
    }
    const own = listOf(situation[id]);
    if (own.length === 1 || vs.length < 1) continue;
    out.push({ id, label: dimensionLabel(id), values: vs, decisive: decisive.get(id) ?? 0, open: own.length === 0 && !EXHAUSTIVE_PROFILE_DIMENSIONS.includes(id) });
  }
  return out.sort((a, b) => b.decisive - a.decisive || (a.id === "cancer" ? -1 : b.id === "cancer" ? 1 : 0) || a.label.localeCompare(b.label));
}

/**
 * The profile's "something else": a value none of the option's branches names, which the engine and its mirror read the
 * same way (eligibility.ts `OTHER_VALUE`).
 */
export const PROFILE_OTHER = "other-value";

/** The person the profile describes: the decision's own situation, narrowed by each value the reader chose. */
export function patientOf(d: Pick<ApiDecision, "situation">, profile: Record<string, string>): SituationLite {
  const out: Record<string, unknown> = { ...(d.situation as unknown as Record<string, unknown>) };
  for (const [k, v] of Object.entries(profile)) out[k] = k === "cancer" ? v : [v === PROFILE_OTHER ? OTHER_VALUE : v];
  return out as SituationLite;
}
