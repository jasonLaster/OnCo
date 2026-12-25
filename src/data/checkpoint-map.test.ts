import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { CHECKPOINT_CLASSES, CHECKPOINT_MEMBERS, IMMUNE_CHECKPOINT_TARGET_IDS, checkpointTargets, checkpointTerms } from "./checkpoint-map";

/**
 * The checkpoint map (src/data/checkpoint-map.ts). Every member must be a target record, every drug it
 * names a drug record, every partner pair declared on both sides, every immune member carry the immune-checkpoint
 * role, and every statement carry a source.
 */

const banned = (s: string) => /—|–|\bas of\b|\bspike\b/i.test(s);

const g = graph();
const classIds = new Set(CHECKPOINT_CLASSES.map((c) => c.id));
const memberIds = new Set(CHECKPOINT_MEMBERS.map((m) => m.id));

describe("checkpoint map taxonomy", () => {
  it("has two roots with at least four classes each and unique class ids", () => {
    expect(classIds.size).toBe(CHECKPOINT_CLASSES.length);
    expect(CHECKPOINT_CLASSES.filter((c) => c.root === "immune").length).toBeGreaterThanOrEqual(6);
    expect(CHECKPOINT_CLASSES.filter((c) => c.root === "cell-cycle").length).toBe(4);
  });

  it("every member is unique, in a known class, and resolves to a target record with a matching HGNC id", () => {
    expect(memberIds.size).toBe(CHECKPOINT_MEMBERS.length);
    for (const m of CHECKPOINT_MEMBERS) {
      expect(classIds.has(m.classId), `${m.id} class ${m.classId}`).toBe(true);
      const t = g.get(m.id);
      expect(t?.kind, `${m.id} is a target`).toBe("target");
      if (t?.kind === "target" && t.hgnc) expect(m.hgnc, `${m.id} HGNC id`).toContain(t.hgnc);
      expect(m.hgnc).toMatch(/^HGNC:\d+(, HGNC:\d+)*$/);
      expect(m.symbol.length).toBeGreaterThan(0);
    }
  });

  it("every drug id exists and is a drug", () => {
    for (const m of CHECKPOINT_MEMBERS) for (const d of m.drugs) expect(g.get(d.id)?.kind, `${m.id} drug ${d.id}`).toBe("drug");
  });

  it("every partner pair is declared on both sides and never on itself", () => {
    const byId = new Map(CHECKPOINT_MEMBERS.map((m) => [m.id, m]));
    for (const m of CHECKPOINT_MEMBERS) for (const p of m.partners) {
      expect(p, `${m.id} names itself`).not.toBe(m.id);
      const other = byId.get(p);
      expect(other, `${m.id} partner ${p} is a member`).toBeDefined();
      expect(other!.partners, `${p} lists ${m.id} back`).toContain(m.id);
    }
  });

  it("every statement carries a source with an https URL and follows house style", () => {
    const urls: string[] = [];
    const texts: string[] = [];
    for (const c of CHECKPOINT_CLASSES) { texts.push(c.name, c.plain); if (c.evidence) { texts.push(c.evidence.text); urls.push(c.evidence.source.url); } }
    for (const m of CHECKPOINT_MEMBERS) {
      texts.push(m.label, m.expressedOn.text); urls.push(m.expressedOn.source.url);
      if (m.partnerNote) { texts.push(m.partnerNote.text); urls.push(m.partnerNote.source.url); }
      for (const n of m.pipelineNotes ?? []) { texts.push(n.text); urls.push(n.source.url); }
      for (const d of m.discontinued ?? []) { texts.push(d.name, d.reason); urls.push(d.source.url); }
      for (const d of m.drugs) if (d.note) texts.push(d.note);
    }
    for (const u of urls) expect(u).toMatch(/^https:\/\//);
    for (const t of texts) expect(banned(t), t).toBe(false);
  });

  it("immune members carry the immune-checkpoint role in the graph; cell-intrinsic members name their gates", () => {
    for (const m of CHECKPOINT_MEMBERS) {
      const cls = CHECKPOINT_CLASSES.find((c) => c.id === m.classId)!;
      const t = g.get(m.id);
      if (cls.root === "immune") {
        expect(IMMUNE_CHECKPOINT_TARGET_IDS.has(m.id)).toBe(true);
        expect(t?.kind === "target" && t.role, `${m.id} role`).toContain("immune-checkpoint");
      } else {
        expect(m.gates?.length, `${m.id} gates`).toBeGreaterThan(0);
      }
    }
  });

  it("new target and term records are in the graph, with sources and kebab-case ids from their symbols", () => {
    for (const t of checkpointTargets) {
      expect(g.get(t.id)?.kind, t.id).toBe("target");
      expect(t.id).toBe(t.symbol!.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
      expect(t.sources!.length).toBeGreaterThanOrEqual(2);
      expect(memberIds.has(t.id), `${t.id} is a member`).toBe(true);
    }
    for (const t of checkpointTerms) expect(g.get(t.id)?.kind, t.id).toBe("term");
    // The disambiguation term owns the bare words; the immune term keeps its own aliases.
    const immune = g.get("immune-checkpoint");
    expect(immune?.aka).not.toContain("checkpoint");
    expect(g.get("checkpoint")?.aka).toContain("checkpoints");
  });
});
