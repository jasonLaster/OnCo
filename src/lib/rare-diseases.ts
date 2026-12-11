import { generatedPages } from "@/data/rare/generated";
import { graph } from "./graph";
import type { Entity, Kind } from "./schema";

/**
 * The rare-disease prototype (/rare/, December 2026): can the structure built for cancers hold another disease?
 * There is no rare-disease kind. A disease is its glossary record, and its page is everything the graph links to that
 * record, grouped by kind. Kept out of the menu and the sitemap while it is a test.
 */
const HUBS = [
  { slug: "tuberous-sclerosis-complex", hub: "tuberous-sclerosis-complex" },
  { slug: "cloves-syndrome", hub: "cloves-syndrome" },
  // Written by scripts/rare/pipeline.ts.
  ...generatedPages.map((p) => ({ slug: p.slug, hub: p.slug })),
];

/** The kinds in reading order, with the heading each has on a disease page. */
export const RARE_SECTIONS: Array<{ kind: Kind; title: string }> = [
  { kind: "term", title: "The condition, part by part" },
  { kind: "protocol", title: "Care, step by step" },
  { kind: "drug", title: "Treatments and tests" },
  { kind: "trial", title: "Trials" },
  { kind: "cancer", title: "Tumours linked to it" },
  { kind: "target", title: "Genes" },
  { kind: "pathway", title: "Pathways" },
  { kind: "institution", title: "Specialist centres" },
  { kind: "company", title: "Charities and companies" },
  { kind: "collection", title: "Registries and databases" },
  { kind: "person", title: "People" },
  { kind: "idea", title: "Open questions and ideas" },
  { kind: "paper", title: "Key papers" },
];

export type RareDisease = { slug: string; hub: Entity };

/** The diseases whose hub record exists; one without a record has no page rather than an empty one. */
export function rareDiseases(): RareDisease[] {
  const g = graph();
  return HUBS.flatMap(({ slug, hub }) => {
    const e = g.get(hub);
    return e ? [{ slug, hub: e }] : [];
  });
}

/** Everything linked to the disease, in either direction, by section; empty sections are left out. */
export function rareSections(d: RareDisease): Array<{ title: string; kind: Kind; items: Entity[] }> {
  const n = graph().neighbours(d.hub.id);
  return RARE_SECTIONS.map((s) => ({ ...s, items: [...(n.get(s.kind) ?? [])].sort((a, b) => a.name.localeCompare(b.name)) })).filter((s) => s.items.length);
}
