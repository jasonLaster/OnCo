/**
 * Resistance mechanism atlas: for each drug class, how tumours escape and what closes the route.
 * `refs` are entity ids (targets, drugs, technologies, terms, trials, ideas).
 * `category` places each escape route in the fixed taxonomy in `src/lib/resistance-categories.ts`.
 */
import { siteContentData } from "@/lib/convex-site";
import type { MechanismCategory } from "@/lib/resistance-categories";

export type Countermeasure = { text: string; refs: string[] };

export type Mechanism = { name: string; category: MechanismCategory; how: string; frequency?: string; countermeasures: Countermeasure[]; refs: string[] };

export type ResistanceClass = { id: string; drugClass: string; tldr: string; exemplars: string[]; mechanisms: Mechanism[]; sources: Array<{ label: string; url: string }> };

const _data = siteContentData<{
  resistance: ResistanceClass[];
}>("matrix/resistance");

export const resistance: ResistanceClass[] = _data.resistance;
