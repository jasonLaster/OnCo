import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { envelopesWave24GuMelHnscc as rows } from "@/data/reasoning/envelopes-wave24-gu-mel-hnscc";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("Wave 24 GU, melanoma, head and neck and thyroid protocols", () => {
  it("distinguishes strict clearance limits, alternatives and routes into a trial", () => {
    const graph = envelopeGraph(argumentGraph());
    const clearance = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(graph, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([30, 31].map(n => clearance("enzamet-itt", n))).toEqual(["outside", "inside"]);
    expect([50, 51].map(n => clearance("tgct-111", n))).toEqual(["outside", "inside"]);
    expect([49, 50].map(n => clearance("hn-rtog1016", n))).toEqual(["unknown", "inside"]);
    expect([59, 60].map(n => clearance("hn-escalate", n))).toEqual(["outside", "inside"]);
    expect(clearance("wave9h-ev303-itt", 29)).toBe("not-stated");
  });

  it("keeps limits specific to the phase, age and scale studied", () => {
    expect(rows).toHaveLength(23);
    expect(row("uro-im011-enrolled").ecogMax).toBeUndefined();
    expect(row("thy-estimabl2").ecogMax).toBeUndefined();
    expect(row("keynote-716-itt")).toMatchObject({ ageMin: 12, ecogMax: 1, kpsMin: 50 });
    expect(row("keynote-716-itt").notes?.kpsMin).toContain("below 18");
    expect(row("thy-hilo")).toMatchObject({ ageMin: 16, ageMax: 80 });
    for (const id of ["hn-escalate", "npc-gem2011-itt", "eortc22961-itt"]) expect(row(id).ageMin).toBeUndefined();
  });

  it("does not infer permission for treated disease from exclusion of active disease alone", () => {
    expect(row("npc-kn122-itt").cns).toBeUndefined();
    expect(row("hn-k689").cns).toBe("excluded");
    for (const id of ["thy-exam", "thy-zeta"]) expect(row(id).cns).toBe("treated-stable-only");
  });
});
