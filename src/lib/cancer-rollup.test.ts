import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { childrenOf, descendantsOf, familyRollup, isFamily, recordsOn, ROLLUP_KINDS, type RollupKind } from "./cancer-rollup";
import { sectionPlan } from "./record-sections";
import type { Cancer } from "./schema";

/**
 * The family roll-up (docs/CANCER-FAMILIES.md).
 */
/** The six families measured on 25 September 2026: the ones whose subtypes held more than the family record did. */
const FAMILIES = ["lung-cancer", "colorectal", "breast-cancer", "leukaemia", "skin-cancer", "brain-tumours"];

const g = graph();
const cancer = (id: string): Cancer => { const c = g.must(id); if (c.kind !== "cancer") throw new Error(id); return c; };
const families = g.kind("cancer").filter((c) => isFamily(c, g));

/** What the subtypes of a family hold and the family record does not: the ids a family page used to hide. */
function hiddenOn(c: Cancer, kind: RollupKind): Set<string> {
  const own = new Set(recordsOn(c, kind, g).map((e) => e.id));
  const out = new Set<string>();
  for (const d of descendantsOf(c, g)) for (const e of recordsOn(d, kind, g)) if (!own.has(e.id)) out.add(e.id);
  return out;
}

describe("the family tree", () => {
  it("reads children from the parent field and descends the chain without looping", () => {
    const lung = cancer("lung-cancer");
    expect(childrenOf(lung, g).map((x) => x.id)).toContain("nsclc");
    const deep = descendantsOf(lung, g);
    expect(deep.map((x) => x.id)).toContain("nsclc");
    // NSCLC's own subtypes are lung cancer's descendants, which is why the roll-up descends rather than stopping at the children.
    expect(deep.length).toBeGreaterThan(childrenOf(lung, g).length);
    expect(deep.some((x) => x.id === lung.id)).toBe(false);
    expect(new Set(deep.map((x) => x.id)).size).toBe(deep.length);
    // Every family in the corpus descends to a finite set; a cycle in `parent` would hang or repeat.
    for (const f of families) expect(descendantsOf(f, g).length).toBeGreaterThan(0);
  });

  it("has 86 families, and the six measured ones are among them", () => {
    expect(families.length).toBeGreaterThanOrEqual(86);
    for (const id of FAMILIES) expect(families.some((f) => f.id === id), id).toBe(true);
  });
});

describe("the roll-up model", () => {
  it("accounts for every record the subtypes hold and the family does not, with no duplication of the family's own", () => {
    for (const c of families) for (const kind of ROLLUP_KINDS) {
      const hidden = hiddenOn(c, kind);
      const roll = familyRollup(c, kind, g);
      expect(roll.total, `${c.id} ${kind}`).toBe(hidden.size);
      const own = new Set(recordsOn(c, kind, g).map((e) => e.id));
      const seen = new Set<string>();
      for (const grp of roll.groups) {
        expect(grp.items.length, `${c.id} ${kind} empty group`).toBeGreaterThan(0);
        expect(grp.child.parent, `${c.id} ${kind} group is a child`).toBe(c.id);
        for (const it of grp.items) {
          expect(own.has(it.e.id), `${c.id} ${kind} repeats its own ${it.e.id}`).toBe(false);
          expect(hidden.has(it.e.id), `${c.id} ${kind} invents ${it.e.id}`).toBe(true);
          // The record says which subtype it is attached to: the child itself or something under it.
          expect(it.via.id === grp.child.id || descendantsOf(grp.child, g).some((d) => d.id === it.via.id), `${it.e.id} via`).toBe(true);
          seen.add(it.e.id);
        }
      }
      expect(seen.size).toBe(hidden.size);
      // Largest group first: the subtype that holds most of the field is the first thing a reader sees.
      expect(roll.groups.map((x) => x.items.length)).toEqual([...roll.groups.map((x) => x.items.length)].sort((a, b) => b - a));
    }
  }, 300_000);

  it("is empty for a cancer with no subtypes", () => {
    const leaf = g.kind("cancer").find((c) => !isFamily(c, g))!;
    for (const kind of ROLLUP_KINDS) expect(familyRollup(leaf, kind, g).total, leaf.id).toBe(0);
  });

  it("tells the section registry what it weighs, so a heavy family pages its Evidence section", () => {
    const lung = sectionPlan(cancer("lung-cancer"), g).find((p) => p.def.id === "evidence")!;
    expect(lung.placement).toBe("page");
    expect(lung.counts.some((x) => x.label.endsWith("in the subtypes") && x.n > 0)).toBe(true);
    // A cancer with no subtypes carries no roll-up count at all.
    const leaf = g.kind("cancer").find((c) => !isFamily(c, g))!;
    for (const p of sectionPlan(leaf, g)) expect(p.counts.some((x) => x.label.endsWith("in the subtypes"))).toBe(false);
  });
});
