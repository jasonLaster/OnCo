import type { CancerInput, EntityInput } from "@/lib/schema";
import gallbladderMolecular from "./gallbladder-molecular";

export type CancerPatch = Partial<Omit<CancerInput, "id" | "kind">>;
export type SpikeSupplement = { id: string } & Record<string, unknown>;
export type Spike = { cancerId: string; entities: EntityInput[]; patch: CancerPatch; supplements?: SpikeSupplement[] };

function dedupe<T>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = typeof item === "string" ? item : JSON.stringify(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

const supplementsById = new Map<string, SpikeSupplement[]>();
for (const sup of gallbladderMolecular.supplements ?? []) {
  supplementsById.set(sup.id, [...(supplementsById.get(sup.id) ?? []), sup]);
}

/** Merge spike supplements onto an entity: arrays append and de-duplicate, scalars fill gaps only. */
export function applySpikeSupplements(e: EntityInput): EntityInput {
  const list = supplementsById.get(e.id);
  if (!list) return e;
  const out: Record<string, unknown> = { ...e };
  for (const sup of list) {
    for (const [k, v] of Object.entries(sup)) {
      if (k === "id" || v === undefined) continue;
      if (Array.isArray(v)) out[k] = dedupe([...((out[k] as unknown[] | undefined) ?? []), ...v]);
      else if (out[k] === undefined) out[k] = v;
    }
  }
  return out as EntityInput;
}
