import type { FacetOption } from "../api";
import {
  cancerGroups,
  cancerParents,
  drugClasses,
  endpointFamilies,
  settingGroups,
  subtypeFields,
  targetClasses,
} from "./facetGroupsData";

export type MenuLeaf = {
  value: string;
  label: string;
  count?: number;
  /** Steps under a broader record in the same group. */
  depth?: number;
  hint?: string;
  /** Where the option sits, shown beside it once the list is flat. */
  context?: string;
};
export type MenuGroup = { id: string; label: string; noun: string; items: MenuLeaf[] };
export type MenuEntry = MenuLeaf | MenuGroup;
export type FacetMenu = {
  /** What browsing shows. */
  entries: MenuEntry[];
  /** Every option once, in facet order: what filtering searches. */
  options: MenuLeaf[];
  /** What the options are, for "151 cancers". */
  noun?: string;
};
export type FacetKey = "cancer" | "setting" | "claimKind" | "drug" | "target" | "endpoint" | "subtype";

export const isGroup = (entry: MenuEntry): entry is MenuGroup => "items" in entry;

/** `{ group: "id id" }` read the other way: id to every group it is listed in. */
function invert(table: Record<string, string>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [group, ids] of Object.entries(table))
    for (const id of ids.split(" ")) out.set(id, [...(out.get(id) ?? []), group]);
  return out;
}

const OTHER = "Other";
const LABELS: Record<string, Record<string, string>> = {
  target: {
    "surface-antigen": "Surface antigens",
    kinase: "Kinases",
    checkpoint: "Immune checkpoints",
    "nuclear-receptor": "Nuclear receptors",
    enzyme: "Enzymes",
    transcription: "Transcription",
    oncogene: "Oncogenes",
    "tumor-suppressor": "Tumour suppressors",
    stroma: "Stroma",
    other: OTHER,
  },
  endpoint: {
    death: "Survival and death",
    event: "Progression and recurrence",
    response: "Response",
    harm: "Side effects and harms",
    function: "Function and quality of life",
    care: "Treatment and care",
    detection: "Detection",
    biomarker: "Biomarkers",
  },
  subtype: {
    receptorStatus: "Receptor status",
    driverAlteration: "Driver alteration",
    prostateDiseaseState: "Prostate disease state",
    oesophagealHistology: "Oesophageal histology",
    rasStatus: "RAS status",
    ovarianGrade: "Ovarian grade",
    allLineage: "ALL lineage",
  },
  setting: {
    metastatic: "Metastatic",
    adjuvant: "Adjuvant",
    "first-line": "First-line",
    "later-line": "Later-line",
    maintenance: "Maintenance",
  },
};
const NOUNS: Record<FacetKey, string> = {
  cancer: "cancers",
  setting: "settings",
  claimKind: "kinds",
  drug: "drugs",
  target: "targets",
  endpoint: "endpoints",
  subtype: "subtypes",
};
const TABLES: Partial<Record<FacetKey, Record<string, string>>> = {
  cancer: cancerGroups,
  drug: drugClasses,
  target: targetClasses,
  endpoint: endpointFamilies,
  subtype: subtypeFields,
  setting: settingGroups,
};
const lookups = new Map<FacetKey, Map<string, string[]>>();
const parentOf = new Map([...invert(cancerParents)].map(([id, parents]) => [id, parents[0]!]));

function groupsOf(key: FacetKey): Map<string, string[]> | undefined {
  const table = TABLES[key];
  if (!table) return;
  let found = lookups.get(key);
  if (!found) lookups.set(key, (found = invert(table)));
  return found;
}

function groupLabel(key: FacetKey, id: string) {
  return LABELS[key]?.[id] ?? (id === "other" ? OTHER : id.charAt(0).toUpperCase() + id.slice(1));
}

/** Records name a family page "Lung cancer (all types)", but the filter matches only claims recorded on that record. */
const facetLabel = (key: FacetKey, o: FacetOption) =>
  key === "cancer" ? o.label.replace(/ \(all types\)$/, "") : o.label;

/** A broader cancer's listed subtypes follow it, one step in. Facet order is kept among siblings. */
function nest(items: MenuLeaf[]): MenuLeaf[] {
  const here = new Set(items.map(i => i.value));
  const children = new Map<string, MenuLeaf[]>();
  const roots: MenuLeaf[] = [];
  for (const item of items) {
    let parent = parentOf.get(item.value);
    while (parent && !here.has(parent)) parent = parentOf.get(parent);
    if (parent) children.set(parent, [...(children.get(parent) ?? []), item]);
    else roots.push(item);
  }
  const out: MenuLeaf[] = [];
  const add = (item: MenuLeaf, depth: number) => {
    out.push({ ...item, depth });
    for (const child of children.get(item.value) ?? []) add(child, depth + 1);
  };
  for (const root of roots) add(root, 0);
  return out;
}

export function buildFacetMenu(key: FacetKey, facet: readonly FacetOption[]): FacetMenu {
  const lookup = groupsOf(key);
  const listed = new Map(facet.map(o => [o.value, facetLabel(key, o)]));
  const broader = new Set(
    key === "cancer" ? facet.flatMap(o => (parentOf.has(o.value) ? [parentOf.get(o.value)!] : [])) : [],
  );
  // A setting that names itself a broader one ("metastatic") leads its own group.
  const memberships = (value: string) => {
    const found = lookup?.get(value) ?? [];
    return key === "setting" && settingGroups[value] ? [value, ...found] : found;
  };

  const options: MenuLeaf[] = facet.map(o => {
    const parent = key === "cancer" ? parentOf.get(o.value) : undefined;
    const context = [
      ...memberships(o.value)
        .filter(g => g !== o.value)
        .map(g => groupLabel(key, g)),
      ...(parent && listed.has(parent) ? [listed.get(parent)!] : []),
    ].join(" · ");
    return {
      value: o.value,
      label: listed.get(o.value)!,
      count: o.count,
      ...(context ? { context } : {}),
      // Counts never roll up, so a broader cancer must not read as including what is listed under it.
      ...(broader.has(o.value) ? { hint: "Subtypes counted separately" } : {}),
    };
  });
  if (!lookup) return { entries: options, options, noun: NOUNS[key] };

  const groups = new Map<string, MenuLeaf[]>();
  const loose: MenuLeaf[] = [];
  for (const item of options) {
    const found = memberships(item.value);
    if (!found.length) loose.push(item);
    for (const id of found) groups.set(id, [...(groups.get(id) ?? []), item]);
  }

  const total = (items: MenuLeaf[]) => items.reduce((sum, i) => sum + (i.count ?? 0), 0);
  // Settings have no catch-all: the ones without a broader setting are listed directly, under the groups.
  if (key !== "setting" && loose.length) {
    const id = key === "cancer" || key === "target" ? "other" : OTHER;
    groups.set(id, [...(groups.get(id) ?? []), ...loose]);
  }
  const noun = NOUNS[key];
  const built = [...groups]
    .map(([id, items]) => ({
      id,
      label: groupLabel(key, id),
      noun: key === "cancer" && (id === "other" || id === OTHER) ? "topics" : noun,
      items:
        key === "cancer"
          ? nest(items)
          : key === "setting"
            ? [...items.filter(i => i.value === id), ...items.filter(i => i.value !== id)]
            : items,
    }))
    .sort((a, b) => Number(a.label === OTHER) - Number(b.label === OTHER) || total(b.items) - total(a.items));
  return { entries: [...built, ...(key === "setting" ? loose : [])], options, noun };
}

/** A fixed list with no grouping and no counts. */
export function flatMenu(options: readonly { value: string; label: string }[]): FacetMenu {
  const items = options.map(o => ({ ...o }));
  return { entries: items, options: items };
}
