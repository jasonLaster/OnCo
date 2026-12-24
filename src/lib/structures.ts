import structureIndex from "../../public/structures/index.json";
export type StructureEntry = { label: string; file: string; note?: string; dim: 2 | 3; source: string; ref: string };

export const STRUCTURES = structureIndex as Record<string, StructureEntry[]>;
/** Does this product have a 3D structure to show? Safe on server and client. */
export function hasMolecule(drugId: string): boolean {
  return !!STRUCTURES[drugId]?.length;
}
