import { describe, expect, it } from "vitest";
import { platformTrials } from "@/data/platform-trials-wave";
import pool from "@/data/paper-results-fulltext-pool414-w65-2026-12.json";
import breast from "@/data/paper-results-fulltext-wave25-breast-2026-12.json";
import { trialsSubtypesWave } from "@/data/trials-subtypes-wave";
import { PaperResultSchema } from "@/lib/paper-result";
import { evaluateConsistency } from "./eval-corpus-consistency";

const pmid = "31011206";
const results = pool[pmid].map(r => PaperResultSchema.parse(r));
const trial = platformTrials.find(t => t.id === "i-predict")!;
const paper = { id: "report", name: "I-PREDICT", kind: "paper" as const, pmid, doi: trial.outcomes![0].source!.split("doi.org/")[1],
  trials: [trial.id], caveats: [] as string[], summary: "", tldr: "", reportedResults: results };
const card = () => ({ id: trial.id, outcomes: structuredClone(trial.outcomes!), keyPapers: [paper.id], links: [] });
const run = (t = card(), p = paper, rows = results) => evaluateConsistency([t], [p], { [pmid]: rows });

describe("corpus cross-surface consistency", () => {
  it("checks NALA's overall survival P even when the card explains the abstract conflict", () => {
    const id = "32678716";
    const rows = [PaperResultSchema.parse(breast[id].find(r => r.id === "b25-nala-os"))];
    const nala = trialsSubtypesWave.find(t => t.id === "nala")!;
    const outcome = structuredClone(nala.outcomes!.find(o => o.endpoint === "Overall survival")!);
    const article = { ...paper, pmid: id, id: "nala-report", name: "NALA", trials: [nala.id],
      doi: outcome.source!.split("doi.org/")[1], reportedResults: rows };
    const evaluate = () => evaluateConsistency([{ id: nala.id, outcomes: [outcome], links: [], keyPapers: [] }], [article], { [id]: rows });
    expect(outcome.arms[0].note).toMatch(/abstract.*0\.2098/i);
    expect(evaluate().counts).toMatchObject({ fields: 4, differences: 0 });
    outcome.p = "0.2098";
    const report = evaluate();
    expect(report.differences).toMatchObject([{ field: "pValue", verified: 0.2086 }]);
    expect(report.belowFloor).toContain("New trial differences");
  });

  it("checks both DCR and PFS and accepts their distinct populations and rounded medians", () => {
    const report = run();
    expect(report.counts).toMatchObject({ compared: 2, fields: 11, differences: 0 });
    expect(report.stalePapers).toEqual([]);
    expect(report.unreferenced).toEqual([]);
  });

  it("catches the pre-fix I-PREDICT card even if the table lists the arms in another order", () => {
    const t = card(), dcr = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!;
    [dcr.arms[0].n, dcr.arms[1].n] = [28, 55];
    dcr.arms.reverse();
    const report = run(t);
    expect(report.differences).toHaveLength(2);
    expect(report.differences).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "n", card: 55, verified: 49 }),
      expect.objectContaining({ field: "n", card: 28, verified: 20 }),
    ]));
    expect(report.belowFloor).toContain("New trial differences");
  });

  it("checks a unique aligned estimate, interval and exact P but skips subgroups, bounds and unrelated reports", () => {
    const t = card(), o = t.outcomes.find(o => o.hr)!;
    const rows = results.filter(r => "id" in r && r.id?.endsWith("ms-pfs-multi-hr"));
    o.hr = 0.5;
    o.ci = [0.25, 0.8];
    o.p = "0.002";
    expect(run(t, paper, rows).differences.map(d => d.field)).toEqual(["hr", "ciLower", "ciUpper", "pValue"]);
    o.p = "<0.01";
    expect(run(t, paper, rows).differences).toHaveLength(3);
    expect(run(t, paper, rows.map(r => ({ ...r, subgroup: { definition: "Subset", basis: "measured-characteristic" as const,
      containedIn: "All" } }))).counts.fields).toBe(0);
    o.source = "https://example.org/unrelated";
    expect(run(t, paper, rows).counts.fields).toBe(0);
  });

  it("does not compare disease control defined at a different duration", () => {
    const t = card(), dcr = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!;
    dcr.endpoint = dcr.endpoint.replace("6 months", "3 months");
    dcr.arms[0].n = 28;
    expect(run(t).counts).toMatchObject({ compared: 1, differences: 0 });
  });

  it("checks an arm value but respects a different denominator explained in the note", () => {
    const t = card(), a = t.outcomes.find(o => o.endpoint.startsWith("Disease control"))!.arms;
    a[0].value = 60;
    a[1].n = 55;
    a[1].note = "Denominator includes all treated patients instead of those evaluable for response.";
    expect(run(t).differences.map(d => d.field)).toEqual(["value"]);
  });

  it.each([
    { caveats: ["OnCo read the abstract, not the full text."] },
    { summary: "Only the abstract was available." },
    { limitations: ["Full text was unavailable."] },
  ])("detects stale access statements only after body extraction in %o", patch => {
    const p = { ...paper, ...patch };
    const report = run(card(), p);
    expect(report.stalePapers).toHaveLength(1);
    expect(report.floors).toMatchObject({ differences: 0, stale: 0, unreferenced: 0 });
    expect(report.belowFloor).toContain("New stale caveats");
    const abstract = results.map(r => ({ ...r, source: { ...r.source, section: "abstract" as const } }));
    expect(run(card(), p, abstract).stalePapers).toHaveLength(0);
    expect(run(card(), { ...paper, caveats: ["From the full text, not only the abstract.", "The abstract reports a different estimate."] }).stalePapers).toHaveLength(0);
  });

  it("checks each conflict against the assembled paper, even if a different notice survives", () => {
    const conflict = results.find(r => "id" in r && r.id?.endsWith("ms-pfs-multi-hr"))!;
    const p = { ...paper, reportedResults: results.map(r => r === conflict ? { ...r, sourceConflict: undefined } : r) };
    const report = run(card(), p);
    expect(report.unreferenced).toEqual([{ pmid, row: "p414-31011206-t2-ms-pfs-multi-hr" }]);
    expect(report.belowFloor).toContain("Unreferenced conflicts");
    expect(report.counts.paperPmids).toBe(0);
    expect(evaluateConsistency([], [], { [pmid]: results }).unreferenced.length).toBe(report.counts.conflictRows);
  });
});
