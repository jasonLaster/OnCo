import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { envelopesWave24ThoracicBreastGynae as rows } from "@/data/reasoning/envelopes-wave24-thoracic-breast-gynae";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

describe("Thoracic, breast and gynaecological protocols", () => {
  it("keeps the two populations of the shared ovarian trial page separate", () => {
    expect(new Set(rows.map(r => r.nctId)).size).toBe(29);
    expect(rows.find(r => r.nctId === "NCT00262847")?.cohortId).toBe("gog218-itt");
    const graph = envelopeGraph(argumentGraph());
    const brain = (id: string) => evaluateEnrolmentEnvelope(graph, id, { cnsMetastasisStatus: ["stable-treated"] })
      .findings.find(f => f.criterion === "cns")?.fit;
    expect(brain("gog218-throughout")).toBe("outside");
    expect(brain("icon7-high")).toBe("not-stated");
    expect(brain("ovrec-aurelia")).toBe("not-stated");
  });

  it("distinguishes the brain metastasis cohort from the wider DESTINY-Breast12 trial", () => {
    const graph = envelopeGraph(argumentGraph());
    const brain = (status: "none" | "stable-treated" | "active-untreated") =>
      evaluateEnrolmentEnvelope(graph, "mher2-db12-brain", { cnsMetastasisStatus: [status] })
        .findings.find(f => f.criterion === "cns")?.fit;
    expect([brain("none"), brain("stable-treated"), brain("active-untreated")]).toEqual(["outside", "inside", "inside"]);
  });

  it("keeps strict and conditional organ criteria distinct", () => {
    const graph = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(graph, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([50, 51].map(v => renal("meso-confirm", v))).toEqual(["unknown", "inside"]);
    expect([59, 60].map(v => renal("penelope-b-itt", v))).toEqual(["outside", "inside"]);
    for (const id of ["ovrec-rosella", "gyn-interlace", "geparsixto-tnbc", "sclc-convert-all"]) {
      expect(renal(id, 30), id).toBe("not-stated");
    }
    expect([55, 56].map(lvefPercent => evaluateEnrolmentEnvelope(graph, "geparsixto-tnbc", {}, { lvefPercent })
      .findings.find(f => f.criterion === "cardiac")?.fit)).toEqual(["outside", "inside"]);
  });

  it("keeps conditional performance and Karnofsky scores off the ECOG scale", () => {
    for (const id of ["sclc-convert-all", "meso-vog", "geicam-ciboma-adjuvant", "geparsixto-tnbc"]) {
      expect(rows.find(r => r.cohortId === id)?.unverified?.ecogMax, id).toBeTruthy();
    }
    expect(rows.find(r => r.cohortId === "ovrec-desktop3")?.ecogMax).toBe(0);
  });
});
