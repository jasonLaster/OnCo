import { describe, expect, it } from "vitest";
import { envelopesWave24Gi as rows } from "@/data/reasoning/envelopes-wave24-gi";
import { argumentGraph } from "@/data/reasoning";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("GI and anal protocol boundaries", () => {
  it("keeps age-dependent performance rules and conflicting minimum ages out of inclusive bounds", () => {
    expect(rows).toHaveLength(21);
    expect(row("mcrc-tribe").ecogMax).toBeUndefined();
    expect(row("mcrc-tribe").unverified?.ecogMax).toContain("71 to 75");
    expect(row("gge-flot").ageMin).toBeUndefined();
    expect(row("anal-scc-anchor")).toMatchObject({ ageMin: 35, ecogMax: 1, kpsMin: 70 });
    expect(row("anal-scc-rtog").ecogMax).toBeUndefined();
    expect(row("panc-mpact").kpsMin).toBe(70);
  });

  it("preserves alternative renal routes and avoids converting GFR or indexed clearance", () => {
    const graph = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(graph, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    for (const id of ["gge-flot", "mcrc-tribe"]) {
      expect([renal(id, 50), renal(id, 51)]).toEqual(["unknown", "inside"]);
    }
    expect([renal("anal-scc-rtog", 79), renal("anal-scc-rtog", 80)]).toEqual(["unknown", "inside"]);
    expect([renal("btc-abc06", 29), renal("btc-abc06", 30)]).toEqual(["outside", "inside"]);
    for (const id of ["oes-neo", "oes-eso", "btc-abc02", "mcrc-code", "panc-mpact"]) {
      expect(renal(id, 25), id).toBe("not-stated");
    }
  });

  it("retains strict cardiac thresholds and the distinction between active disease and treated exceptions", () => {
    for (const id of ["gge-flot", "oes-neo"]) expect(row(id)).toMatchObject({ lvefMin: 50, lvefMinExclusive: true });
    expect(row("gge-zol").qtcFMaxMs).toBeUndefined();
    expect(row("mcrc-code")).toMatchObject({ cns: "treated-stable-only", qtcFMaxMs: { male: 470, female: 470, exclusive: false } });
    expect(row("gge-k811").cns).toBeUndefined();
    expect(row("hcc-leap").cns).toBe("excluded");
  });
});
