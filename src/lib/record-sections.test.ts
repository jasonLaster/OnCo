import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { SECTIONS, SECTION_IDS, anchorHref, pagedSectionParams, sectionForAnchor, sectionPlan, sectionsJson, type SectionId } from "./record-sections";

const g = graph();
const cancer = (id: string) => { const e = g.must(id); if (e.kind !== "cancer") throw new Error(`${id} is not a cancer`); return e; };
const SMALL = "gallbladder-papillary-carcinoma";
const ALWAYS_PAGED: SectionId[] = ["where-you-are", "coming", "data"];

describe("section registry", () => {
  it("lists the ten sections once each, in story order, with unique anchors and a purpose", () => {
    expect(SECTIONS.map((s) => s.id)).toEqual([...SECTION_IDS]);
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(10);
    expect(SECTIONS[0].id).toBe("overview");
    expect(SECTIONS[0].pinned).toBe(true);
    expect(SECTIONS.at(-1)!.id).toBe("data");
    const anchors = SECTIONS.flatMap((s) => s.anchors);
    expect(new Set(anchors).size, "anchors are unique across sections").toBe(anchors.length);
    for (const s of SECTIONS) {
      expect(s.title.length).toBeGreaterThan(2);
      expect(s.purpose).toMatch(/\.$/);
      expect(s.fields.length + s.patches.length).toBeGreaterThan(0);
      expect(anchors.includes(s.id), s.id).toBe(false);
    }
  });

  it("maps every tab id of the previous layout to a section", () => {
    for (const legacy of ["care", "biology", "history", "changes", "pipeline", "trials", "centres", "questions", "relevant", "key-papers", "papers", "notes", "geography", "overview"]) {
      expect(sectionForAnchor(legacy), legacy).toBeDefined();
      expect(sectionForAnchor(`sec-${legacy}`), `sec-${legacy}`).toBe(sectionForAnchor(legacy));
    }
  });

  it("plans a small cancer on its hub bar the three record-list sections, and sends the heavy sections of the spikes to pages", () => {
    const small = sectionPlan(cancer(SMALL));
    expect(small.filter((p) => p.placement === "page").map((p) => p.def.id)).toEqual(ALWAYS_PAGED);
    expect(SECTIONS.filter((s) => s.alwaysPage).map((s) => s.id)).toEqual(ALWAYS_PAGED);
    for (const id of ["gallbladder", "nsclc"]) {
      const plan = sectionPlan(cancer(id));
      expect(plan.find((p) => p.def.id === "overview")!.placement).toBe("inline");
      const paged = plan.filter((p) => p.placement === "page").map((p) => p.def.id);
      expect(paged, `${id} pages`).toContain("evidence");
      expect(paged, `${id} pages`).toContain("data");
      expect(paged.length, `${id} keeps the first sections inline`).toBeLessThanOrEqual(8);
    }
    const params = pagedSectionParams();
    expect(params.some((p) => p.id === "gallbladder" && p.section === "evidence")).toBe(true);
    expect(params.filter((p) => p.id === SMALL).map((p) => p.section)).toEqual(ALWAYS_PAGED);
  });

  it("sections.json carries every section with its route, counts and anchors", () => {
    const c = cancer("gallbladder");
    const json = sectionsJson(c) as { sections: Array<{ id: string; placement: string; route: string | null; href: string; anchors: string[]; counts: Record<string, number> }> };
    expect(json.sections.map((s) => s.id)).toEqual([...SECTION_IDS]);
    for (const s of json.sections) {
      if (s.placement === "page") { expect(s.route).toBe(`/cancers/gallbladder/${s.id}/`); expect(s.href).toBe(s.route); }
      else { expect(s.route).toBeNull(); expect(s.href).toBe(`/cancers/gallbladder/#${s.id}`); }
      for (const a of s.anchors) expect(a.startsWith(s.placement === "page" ? s.route! : "/cancers/gallbladder/#")).toBe(true);
    }
    expect(json.sections.find((s) => s.id === "evidence")!.counts.trials).toBeGreaterThan(0);
  });

  it("anchorHref sends a link to the hub when the section is inline and to the section page when it is not", () => {
    const gb = cancer("gallbladder");
    expect(anchorHref(gb, "overview")).toBe("/cancers/gallbladder/#overview");
    expect(anchorHref(gb, "evidence")).toBe("/cancers/gallbladder/evidence/#evidence");
  });
});
