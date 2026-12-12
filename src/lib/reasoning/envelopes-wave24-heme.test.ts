import { describe, expect, it } from "vitest";
import { argumentGraph, namedSlices } from "@/data/reasoning";
import { envelopesWave24Heme as rows } from "@/data/reasoning/envelopes-wave24-heme";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { graph } from "@/lib/graph";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("Wave 24 haematology protocols", () => {
  it("covers the remaining registered phase 3 trials in the haematology slices", () => {
    const slices = new Set([
      "cll-treatment", "hodgkin-lymphoma", "indolent-mantle-lymphoma", "t-cell-lymphoma",
      "pcnsl-treatment", "aml-mds-treatment", "all-treatment", "mpn-treatment", "cml-treatment",
      "myeloma-treatment", "dlbcl-treatment", "waldenstrom-treatment",
    ]);
    const covered = new Set(enrolmentEnvelopesWave16.map(r => r.nctId));
    const missing = new Set<string>();
    for (const [name, slice] of namedSlices) {
      if (!slices.has(name)) continue;
      for (const cohort of slice.cohorts) {
        if (!("trial" in cohort) || !cohort.trial) continue;
        const trial = graph().get(cohort.trial);
        if (trial?.kind === "trial" && trial.phase === "3" && trial.nct && /^NCT\d{8}$/.test(trial.nct) && !covered.has(trial.nct)) {
          missing.add(trial.nct);
        }
      }
    }
    expect([...missing]).toEqual([]);
    expect(new Set(rows.map(r => r.nctId)).size).toBe(34);
  });

  it("preserves the strict renal floor without making alternative or conditional rules universal", () => {
    const g = envelopeGraph(argumentGraph());
    const fit = (id: string, clearance: number) => evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin: clearance })
      .findings.find(f => f.criterion === "renal")?.fit;
    expect([50, 51].map(n => fit("pcnsl-g-first", n))).toEqual(["outside", "inside"]);
    expect([29, 30].map(n => fit("iml-relevance", n))).toEqual(["outside", "inside"]);
    for (const id of ["cll-cll17", "tcl-oracle", "mpn-verify-itt"]) expect(row(id).renalMinCrCl).toBeUndefined();
    expect(row("chl-rathl").lvefMin).toBeUndefined();
    expect(row("all-a2820")).toMatchObject({ lvefMin: 45, renalMinCrCl: 50 });
  });

  it("keeps conditional performance and CNS restrictions separate from blanket exclusions", () => {
    expect(row("chl-hd10").ecogMax).toBeUndefined();
    expect(row("chl-hd16").ecogMax).toBe(2);
    expect(row("aml-viale-c").ecogMax).toBeUndefined();
    expect(row("pcnsl-g-first").ageMin).toBeUndefined();
    expect(row("all-aall0434")).toMatchObject({ ageMin: 1, ageMax: 30 });
    for (const id of ["all-aall0434", "all-a2820", "pcnsl-g-first", "aml-cpx-351"]) expect(row(id).cns).toBeUndefined();
  });
});
