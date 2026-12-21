import type { CancerInput, EntityInput } from "@/lib/schema";

export type CancerPatch = Partial<Omit<CancerInput, "id" | "kind">>;
export type SpikeSupplement = { id: string } & Record<string, unknown>;
export type Spike = { cancerId: string; entities: EntityInput[]; patch: CancerPatch; supplements?: SpikeSupplement[] };
