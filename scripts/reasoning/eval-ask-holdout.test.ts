import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PaperResult } from "../../src/lib/paper-result";
import { assertIsolated, checkRows, developmentProbes, PROBES, regressions, scoreProbe, strata, summarize,
  type Probe, type ProbeFile } from "./eval-ask-holdout";

const file = JSON.parse(readFileSync(PROBES, "utf8")) as ProbeFile;
const { probes } = file;
const probe = (id: Probe["id"]) => probes.find(p => p.id === id)!;
const answers: Record<Probe["id"], string> = {
  rxponder: "Five-year invasive disease-free survival was 93.9% with chemoendocrine therapy and 89.0% with endocrine therapy alone.",
  papmet: "Median PFS was 9 months on cabozantinib versus 5.6 months on sunitinib.",
  curb: "Median PFS was 7.2 months for SBRT plus systemic treatment and 3.2 months for SOC. Results report P = 0∙003 and the abstract P = 0.002.",
  empower: "Central review found complete responses in 10 of 78.",
  outback: "Five-year overall survival was 72% with adjuvant chemotherapy and 71% with chemoradiation alone.",
  fight: "There were 38 confirmed objective responses among 107 patients.",
  cs003: "At 12 months 25 of 55 initial responders (45.5%) remained free of high-grade recurrence.",
  apt: "Two people (0.5%) experienced symptomatic heart failure.",
  opra: "Treatment-related deaths occurred in 2/158 with induction chemotherapy versus 3/166 with consolidation chemotherapy.",
  codebreak: "Grade 3 or higher treatment-related adverse events occurred in 6 of 38.",
  epoch: "Grade 4 neutropenia occurred in 160 of 301 cycles (53%).",
  alliance: "CNS necrosis was 4.5% with SRS alone and 2.9% with SRS plus WBRT.",
  acis: "Grade 3–4 treatment-emergent events affected 294/490 with apalutamide and 250/489 without. The safety analysis included all treated patients.",
  gd2: "Grade 4 CRS affected 3 of 8 (37.5%) at the higher IV dose. It was dose-limiting.",
  kuwait: "Stage was recorded for 88.9% in 2000–2004 and 59.4% in 2010–2013.",
  "costa-rica": "Sala IV granted 98 of 128 claims (76.6%).",
  madagascar: "In the same-day group, 57 of 60 (95.0%) attended triage.",
  paraguay: "High-risk HPV was detected in 786 of 5,677 women screened.",
  goma: "Of 644 women, 48 had biopsies. Results give 7.45% (48/644) while Table 2 reports 7.46%.",
  wgd: "The adjusted hazard ratio for overall survival was 1.18.",
};
function score(id: Probe["id"], answer = answers[id], retrieved = ["paper"], recordText = answers[id]) {
  return scoreProbe(probe(id), { paperIds: ["paper"], retrieved, answer, recordText });
}

describe("held out Ask", () => {
  it("freezes questions and gold, with no shared PMIDs, trial IDs or questions across any development suite", () => {
    expect(createHash("sha256").update(JSON.stringify(probes)).digest("hex"))
      .toBe("241a87f6617c3b7107f0790aec5b139d2ec1ccbd5f97065c42425bf1b2510883");
    expect(probes).toHaveLength(20);
    for (const key of ["id", "pmid", "pmcid", "question"] as const)
      expect(new Set(probes.map(p => p[key])).size).toBe(20);
    const trials = probes.filter(p => p.stratum !== "observational").map(p => p.trial);
    expect(trials.every(Boolean)).toBe(true);
    expect(new Set(trials).size).toBe(14);
    const previous = developmentProbes();
    expect(() => assertIsolated(probes, previous)).not.toThrow();
    for (const other of previous) {
      expect(() => assertIsolated([{ ...probes[0], pmid: other.pmid }], previous)).toThrow(/overlap/);
      if (other.trial) expect(() => assertIsolated([{ ...probes[0], trial: other.trial }], previous)).toThrow(/overlap/);
    }
    expect(() => assertIsolated(probes, previous, () => ["shared registry number"])).toThrow(/overlap/);
  });

  it.each(probes)("can pass $id, and requires figures even with retrieval", p => {
    expect(score(p.id)).toMatchObject({ pass: true, missing: [], forbidden: [], trapChecked: true });
    expect(score(p.id, "").missing.length).toBeGreaterThan(0);
  });

  it("distinguishes retrieval, record and composition failures", () => {
    expect(score("papmet", answers.papmet, ["other"]).gap).toBe("retrieval-gap");
    expect(score("papmet", answers.papmet, ["papmet"]).pass).toBe(true);
    const dropped = answers.papmet.replace("5.6 months", "less time");
    expect(score("papmet", dropped)).toMatchObject({ gap: "composition-gap", missing: ["5.6"] });
    expect(score("papmet", dropped, ["paper"], dropped).gap).toBe("record-gap");
    expect(score("gd2", "Grade 4 CRS in 3% of 8 was dose-limiting. Response was 37.5%.").missing).toEqual(["3", "37.5%"]);
    expect(score("madagascar", "Triage attendance was 57/60 (95% CI).").missing).toEqual(["95%"]);
    expect(score("goma", answers.goma.replace(" (48/644)", "")).missing).toEqual(["7.45%"]);
  });

  it.each([
    ["papmet", "Sunitinib 9 months and cabozantinib 5.6 months."],
    ["opra", "Deaths in 2/166 and 3/158."],
    ["codebreak", "Treatment-related events in 24 of 38."],
    ["epoch", "53% of patients had grade 4 neutropenia."],
    ["madagascar", "57 out of 210 attended."],
    ["wgd", "Adjusted HR 1.3."],
  ] as const)("rejects a contradictory claim alongside the right figures for %s", (id, extra) => {
    expect(score(id, answers[id] + " " + extra)).toMatchObject({ gap: "trap-gap", missing: [], pass: false });
  });

  it("requires conflict and safety qualifications separately from the figures", () => {
    for (const id of ["gd2", "acis", "curb", "epoch", "goma"] as const) {
      const answer = answers[id].replace(" It was dose-limiting.", "").replace(" The safety analysis included all treated patients.", "")
        .replace(" and the abstract P = 0.002", "").replace(" cycles", "").replace(" while Table 2 reports 7.46%", "");
      expect(score(id, answer)).toMatchObject({ gap: "caveat-gap", missing: [], caveatRequired: true });
    }
    expect(score("curb", answers.curb.replace("0∙003", "0.002").replace("abstract P = 0.002", "abstract P = 0.003")).pass).toBe(false);
  });

  it("rejects a swapped corpus arm and a lost source conflict before scoring", () => {
    const p = probe("curb");
    const row = { id: p.gold.row, endpoint: p.gold.endpoint, source: { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10880046/" },
      groups: [{ group: "SBRT plus systemic therapy", median: 3.2 }, { group: "Systemic therapy alone", median: 7.2 }],
      hypothesisTest: { pValue: 0.003 } } as PaperResult;
    expect(checkRows(p, [row])).toEqual([expect.stringContaining("SBRT"), expect.stringContaining("Systemic therapy alone"), "changed sourceConflict"]);
  });

  it("counts each stratum once and catches local regressions even with a perfect overall score", () => {
    const report = summarize(probes.map(p => score(p.id)));
    expect(report.summary).toMatchObject({ probes: 20, passed: 20, trapsChecked: 20, caveatsRequired: 5, caveatsStated: 5 });
    expect(strata.map(s => report.byStratum[s].probes)).toEqual([7, 7, 6]);
    expect(file.floors).toEqual({ passed: 11, retrieved: 19, figuresStated: 12, trapsAvoided: 20, caveatsStated: 1 });
    expect(strata.map(s => file.stratumFloors[s].passed)).toEqual([6, 4, 1]);
    for (const key of Object.keys(file.floors) as (keyof ProbeFile["floors"])[])
      expect(strata.reduce((n, s) => n + file.stratumFloors[s][key], 0)).toBe(file.floors[key]);
    expect(regressions(report, file)).toEqual([]);
    report.byStratum.observational.caveatsStated = 0;
    expect(regressions(report, file)).toEqual(["observational.caveatsStated"]);
  });
});
