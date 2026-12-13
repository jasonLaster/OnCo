import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { enrolmentEnvelopesWave15 } from "@/data/reasoning/enrolment-envelopes-wave15";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { envelopesWave25Closure as rows } from "@/data/reasoning/envelopes-wave25-closure-2026-12";
import { graph } from "@/lib/graph";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("Wave 25 registered trial eligibility", () => {
  it("covers the NCT registrations behind slice cohorts, including article backfills", () => {
    const g = argumentGraph();
    const records = graph();
    const covered = new Set([...enrolmentEnvelopesWave15, ...enrolmentEnvelopesWave16].map(r => r.nctId));
    const registered = new Set<string>();
    for (const c of g.cohorts.values()) {
      const trial = c.trial && records.get(c.trial);
      if (!trial || trial.kind !== "trial" || !trial.nct || !/^NCT\d{8}$/.test(trial.nct)) continue;
      registered.add(trial.nct);
      if (c.envelope) covered.add(trial.nct);
    }
    expect(rows).toHaveLength(293);
    expect(covered.size).toBeGreaterThanOrEqual(653);
    expect(rows.filter(r => !registered.has(r.nctId) || !covered.has(r.nctId))).toEqual([]);
    expect(rows.some(r => r.nctId === "NCT01220583")).toBe(false);
    for (const r of rows) {
      expect(enrolmentEnvelopesWave15.some(old => old.nctId === r.nctId), r.nctId).toBe(false);
      expect(envelopeGraph(g).cohorts.get(r.cohortId)?.envelope?.sources.map(s => s.text), r.cohortId)
        .toEqual(r.sources.map(s => s.text));
      for (const source of r.sources) {
        expect(source.label).toBe(`ClinicalTrials.gov ${r.nctId}, eligibility criteria`);
        expect(source.url).toBe(`https://clinicaltrials.gov/study/${r.nctId}`);
      }
    }
  });

  it("preserves the double-blind HER2CLIMB exception through nested cohorts", () => {
    const g = envelopeGraph(argumentGraph());
    const cns = (id: string, status: "active-untreated" | "active-progressing" | "stable-treated") =>
      evaluateEnrolmentEnvelope(g, id, { cnsMetastasisStatus: [status] }).findings.find(f => f.criterion === "cns")?.fit;
    expect(cns("mher2-climb-untreated", "active-untreated")).toBe("inside");
    expect(cns("mher2-climb-active", "active-progressing")).toBe("inside");
    expect(row("mher2-climb").sources).toContainEqual(expect.objectContaining({
      section: "inclusion", text: "Untreated brain metastases not needing immediate local therapy",
    }));
    expect(cns("btc-herizon", "stable-treated")).toBe("inside");
    expect(cns("btc-herizon", "active-untreated")).toBe("outside");
    expect(cns("s1801-itt", "stable-treated")).toBe("outside");
    expect(cns("pcnsl-ielsg32", "active-untreated")).toBe("not-stated");
  });

  it("distinguishes strict, inclusive and alternative routes at the boundary", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([30, 31].map(n => renal("s1801-itt", n))).toEqual(["outside", "inside"]);
    expect([49, 50].map(n => renal("bre12-158-secondary-analysis", n))).toEqual(["outside", "inside"]);
    expect([50, 51].map(n => renal("ea1131-efficacy", n))).toEqual(["outside", "inside"]);
    expect([45, 46].map(n => renal("panc-alliance-chemo", n))).toEqual(["unknown", "inside"]);
    expect([29, 30].map(n => renal("sgc-alliance", n))).toEqual(["unknown", "inside"]);
    expect([50, 51].map(lvefPercent => evaluateEnrolmentEnvelope(g, "aml-paradigm", {}, { lvefPercent })
      .findings.find(f => f.criterion === "cardiac")?.fit)).toEqual(["outside", "inside"]);
  });

  it("retains scale, phase and age gaps, including the salivary and bladder cohorts", () => {
    expect(row("aml-augment-kmt2ar-treated").ageMin).toBeUndefined();
    expect(row("c-trak-tn-registered")).toMatchObject({ ageMin: 16, ecogMax: 2 });
    expect(row("pcnsl-ielsg32").ecogMax).toBeUndefined();
    expect(row("panc-norpact").ageMin).toBeUndefined();
    expect(row("sgc-li")).toMatchObject({ kpsMin: 70, lvefMin: 50 });
    expect(row("sgc-li").ecogMax).toBeUndefined();
    expect(row("sgc-len").cns).toBe("asymptomatic-allowed");
    expect(row("nmibc-eortc")).toMatchObject({ ageMax: 85, ecogMax: 2 });
    expect(row("nmibc-eortc").ageMin).toBeUndefined();
    expect(row("nmibc-crest").ecogMax).toBeUndefined();
    expect(row("nmibc-bond")).toMatchObject({ ageMin: 18, ecogMax: 2, cns: "excluded" });
  });
});
