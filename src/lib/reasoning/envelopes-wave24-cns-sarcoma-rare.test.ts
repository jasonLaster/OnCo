import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { envelopesWave24CnsSarcomaRare as rows } from "@/data/reasoning/envelopes-wave24-cns-sarcoma-rare";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("CNS, sarcoma and rare trial protocols", () => {
  it("keeps primary brain disease distinct from brain metastases", () => {
    expect(rows).toHaveLength(34);
    const brain = rows.filter(r => /^(gbm|idhg)-/.test(r.cohortId));
    expect(brain).toHaveLength(8);
    for (const r of brain) expect(r.cns).toBeUndefined();
    expect(row("gbm-cm498").kpsMin).toBe(70);
    expect(row("gbm-cm498").ecogMax).toBeUndefined();
    expect(row("gbm-noa").kpsMin).toBeUndefined();
    expect(row("idhg-e22033-itt")).toMatchObject({ ageMin: 18, ecogMax: 2 });
  });

  it("preserves conflicts, alternative tests and strict renal thresholds", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    for (const id of ["gbm-noa", "sts-isg", "net-netter2"]) expect(row(id).ageMin).toBeUndefined();
    expect(row("bone-sarcoma-int").ageMax).toBe(35);
    expect(row("bone-sarcoma-interval").ageMax).toBe(50);
    expect(row("bone-sarcoma-interval").lvefMin).toBeUndefined();
    expect(row("net-netter2").lvefMin).toBeUndefined();
    expect(renal("bone-sarcoma-interval", 40)).toBe("not-stated");
    expect([49, 50].map(v => renal("gist-imadgist", v))).toEqual(["unknown", "inside"]);
    expect([50, 51].map(v => renal("sts-eri", v))).toEqual(["outside", "inside"]);
    expect([39, 40].map(v => renal("net-netter2", v))).toEqual(["outside", "inside"]);
  });

  it("distinguishes conditional CNS exclusions and QT corrections", () => {
    expect(row("gist-intrigue").cns).toBeUndefined();
    expect(row("gist-grid").cns).toBe("asymptomatic-allowed");
    expect(row("gist-voyager").cns).toBe("excluded");
    expect(row("net-netter2").cns).toBe("treated-stable-only");
    expect(row("sts-announce")).toMatchObject({ cns: "treated-stable-only", lvefMin: 50 });
    expect(row("sts-announce").qtcFMaxMs).toBeUndefined();
    expect(row("gist-intrigue").qtcFMaxMs).toEqual({ male: 450, female: 470, exclusive: false });
  });
});

describe("Full-text cohort and analysis boundaries", () => {
  it("keeps CATNON treatment periods separate and retires the earlier estimates", () => {
    const g = argumentGraph();
    expect(g.supersededBy("idhg-catnon-interim-adj-hr")).toBe("idhg-catnon-adj-os-hr");
    expect(g.supersededBy("idhg-catnon-interim-adj-5y")).toBe("idhg-catnon-adj-five");
    for (const [period, pValue] of [["adj", 0.001], ["concurrent", 0.29]] as const) {
      expect(g.results.get(`idhg-catnon-${period}-idh`)?.result).toMatchObject({
        kind: "interaction-test", cohort: "idhg-catnon-profiled", analysis: "exploratory", hypothesisTest: { pValue },
      });
    }
  });

  it("keeps the two EURAMOS randomisations distinct and counts only assessed interferon recipients", () => {
    const g = argumentGraph();
    expect(g.cohorts.get("bone-sarcoma-ifn-assessed")).toMatchObject({ n: 268, containedIn: "bone-sarcoma-ifn-started" });
    expect(g.cohorts.get("bone-sarcoma-ifn-started")).toMatchObject({ n: 271, containedIn: "bone-sarcoma-good" });
    expect(g.results.get("bone-sarcoma-ifn-os-hr")?.result).toMatchObject({
      cohort: "bone-sarcoma-good", maturity: { final: false, eventsObserved: 84, eventsPlanned: 147 },
    });
  });
});
