/** Values a small model read from a paper's full text and scripts/v3-backfill/check.ts accepted, one sidecar per paper
 * (src/data/v3-backfill/<pmid>.json). Applied fill-only: a stored, reviewed or inventory value is never changed, a
 * stale id is skipped, and only "quoted" values are applied ("inferred" ones stay in the file). Pure: no file system. */
import { z } from "zod";
import { analysisSet, TIME_ORIGINS } from "./paper-result";
import { FollowUpSchema, PaperResultV2Schema } from "./paper-result-v2";
import type { PaperResultsV3 } from "./paper-result-v3";

const label = z.string().min(1);
const day = z.string().regex(/^(19|20)\d\d-\d\d(-\d\d)?$/);

/** The fields a model may fill, each with the values the v3 schema takes. */
export const BACKFILL_FIELDS = {
  analysis: {
    analysisSet, timeOrigin: z.enum(TIME_ORIGINS).exclude(["not-stated"]), dataCut: day,
    maturity: PaperResultV2Schema.options[0].shape.maturity.unwrap(), followUp: FollowUpSchema,
  },
  subgroupFamily: {
    prespecified: z.boolean(), stratificationFactor: z.boolean(), multiplicity: label,
    "timing.formedAt": z.enum(["before-randomization", "after-randomization"]),
    "timing.at": z.enum(["baseline-clinical", "randomization", "pre-treatment", "surgery", "post-treatment", "follow-up", "on-treatment"]),
  },
} as const;

const read = { basis: z.enum(["quoted", "inferred"]), quote: label };
export const FieldEntrySchema = z.strictObject({
  target: z.enum(["analysis", "subgroupFamily"]), id: label, field: label, value: z.unknown(), ...read,
});
export const BaselineEntrySchema = z.strictObject({
  target: z.literal("baseline"), variable: label, level: label, arm: label, n: z.number().int().nonnegative(),
  percent: z.number().min(0).max(100).optional(), decimals: z.number().int().nonnegative().max(6).optional(),
  armN: z.number().int().positive(), table: label, ...read,
});
export const SidecarSchema = z.strictObject({
  pmid: z.string().regex(/^\d+$/), pmcid: label, model: label, effort: label,
  entries: z.array(z.union([FieldEntrySchema, BaselineEntrySchema])),
});
export type Sidecar = z.infer<typeof SidecarSchema>;
export type BackfillEntry = Sidecar["entries"][number];
export type FieldEntry = z.infer<typeof FieldEntrySchema>;
export type BaselineEntry = z.infer<typeof BaselineEntrySchema>;

/** Unset, or the schema's own word for "not known". */
export const isEmpty = (v: unknown) => v === undefined || v === null || v === "unknown" || v === "not-stated";

export function fieldValue(e: Pick<FieldEntry, "target" | "field" | "value">) {
  const fields: Record<string, z.ZodType> = BACKFILL_FIELDS[e.target];
  return Object.hasOwn(fields, e.field) ? fields[e.field].safeParse(e.value) : undefined;
}

/** Fill one field entry. False if the id is stale, reviewed, already filled or the value is not allowed. */
function applyField(d: PaperResultsV3, e: FieldEntry) {
  const registry: Record<string, object> = e.target === "analysis" ? d.analyses : d.subgroupFamilies;
  const reviewed = e.target === "analysis" ? d.inventory?.analyses : d.inventory?.families;
  const value = fieldValue(e);
  if (!Object.hasOwn(registry, e.id) || reviewed?.includes(e.id) || !value?.success) return false;
  const path = e.field.split(".");
  const at = (path.length > 1 ? (registry[e.id] as Record<string, object>)[path[0]] : registry[e.id]) as Record<string, unknown>;
  const name = path.at(-1)!;
  if (!isEmpty(at[name])) return false;
  at[name] = value.data;
  if (path[0] === "timing") {
    if (at.basis === "unknown") at.basis = "stated";
    at.evidence ??= e.quote.slice(0, 700);
  }
  return true;
}

export function groupBy<T>(items: readonly T[], key: (item: T) => unknown) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = JSON.stringify(key(item));
    groups.set(k, [...groups.get(k) ?? [], item]);
  }
  return [...groups.values()];
}

/** Baseline rows of one table, variable and arm become one baseline record. An inventory's own baselines stand. */
function applyBaselines(d: PaperResultsV3, entries: BaselineEntry[]) {
  if (Object.keys(d.baselines).length) return 0;
  const sets = groupBy(entries, e => [e.table, e.variable, e.arm, e.armN]);
  let applied = 0, i = 0;
  for (const rows of sets) {
    const { arm, armN, variable, table } = rows[0];
    const group = Object.keys(d.groups).find(k => d.groups[k].label === arm);
    if (!group || new Set(rows.map(r => r.level)).size !== rows.length || rows.some(r => r.n > armN)) continue;
    d.baselines["backfill-" + ++i] = {
      variable, unit: "patients", arm: group, eligible: armN, partition: "partial",
      levels: rows.map(r => ({ id: r.level, n: r.n, percent: r.percent, decimals: r.decimals })),
      source: { type: "table", table, text: [...new Set(rows.map(r => r.quote))].join("\n").slice(0, 4000) },
    };
    applied += rows.length;
  }
  return applied;
}

/** Fill `d` in place. Returns the number of entries applied. */
export function applyBackfill(d: PaperResultsV3, entries: readonly BackfillEntry[]) {
  const quoted = entries.filter(e => e.basis === "quoted");
  const fields = quoted.filter((e): e is FieldEntry => e.target !== "baseline").filter(e => applyField(d, e)).length;
  return fields + applyBaselines(d, quoted.filter((e): e is BaselineEntry => e.target === "baseline"));
}
