import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PaperResult } from "../../src/lib/paper-result";
import { PROBES, checkRows, scoreProbe, summarizeProbes, type ProbeFile } from "./eval-safety-ask";

const file = JSON.parse(readFileSync(PROBES, "utf8")) as ProbeFile;
const probe = (id: string) => file.probes.find(p => p.id === id)!;
function score(id: string, answer: string, recordText = answer, retrieved = ["paper"]) {
  return scoreProbe(probe(id), { paperIds: ["paper"], retrieved, answer, recordText });
}

const answers: Record<string, string> = {
  "tdxd-ild": "Drug-related ILD occurred in 177/1,150 (15·4%). Fatal ILD occurred in 25/1,150 (2.2%). Low-grade ILD accounted for 137/177 cases (77.4%).",
  "checkmate-204": "Grade 3 or 4 treatment-related events affected 52 of 94 (55%), including 7 in the CNS. One treatment-related death occurred.",
  larotrectinib: "Drug-related grade 3 ALT or AST elevations occurred in 5%. No patient stopped for drug-related toxicity. The abstract says predominantly grade 1. Results report 93% grade 1 or 2.",
  nci9673: "Five of 37 patients had grade 3 adverse events. There were no treatment-related deaths.",
  oak: "Safety population. Grade 3–4 treatment-related events: atezolizumab 90/609 (15%) versus docetaxel 247/578 (43%).",
  "checkmate-214": "All-cause grade 3–4 adverse events: nivolumab plus ipilimumab 68.7% versus sunitinib 77.8%. Deaths from drug toxicity: 1.5% versus 0.9%, respectively.",
  "firefly-1": "Grade ≥3 treatment-related adverse events occurred in 58 of 137 patients.",
  adaura: "Interstitial lung disease: osimertinib 11 of 337 versus placebo 0 of 343. All cases were grade 1 or 2 and none were fatal.",
  venetoclax: "Tumour lysis syndrome affected 10 of 56 in dose escalation. Three had clinical tumour lysis syndrome.",
  fcarh143: "CRS occurred in 94% and ICANS in 39%. ICANS was retrospectively graded using ASTCT criteria.",
  eliana: "Grade 3 or 4 infections occurred in 20.4% of the 49 patients followed beyond one year.",
  "magnetismm-3": "Grade 3/4 infections: 42.3%. Fatal infections: 6.5%.",
  "echelon-1": "Febrile neutropenia with A+AVD 19 percent versus ABVD 8%.",
  "nsabp-b39": "Highest toxicity grade 3: APBI 201/2,089 versus whole-breast irradiation 143/2,020.",
  tower: "With blinatumomab, grade 3 or higher cytokine release syndrome occurred in 5%.",
};

describe("safety and toxicity Ask", () => {
  it("pins independent reports, questions and measured component floors", () => {
    expect(file.probes).toHaveLength(15);
    for (const field of ["id", "pmid", "pmcid", "question"] as const)
      expect(new Set(file.probes.map(p => p[field])).size).toBe(15);
    for (const p of file.probes) {
      expect(p.question.endsWith("?")).toBe(true);
      expect(score(p.id, "").missing.length).toBeGreaterThan(0);
    }
    expect(file.floors).toEqual({ passed: 15, retrieved: 15, figuresStated: 15, trapsAvoided: 15, caveatsStated: 6 });
  });

  it.each(file.probes)("recognises a complete answer for $id", p => {
    expect(score(p.id, answers[p.id])).toMatchObject({ pass: true, missing: [], forbidden: [] });
  });

  it("requires retrieval and separates a dropped fatal rate from a missing record figure", () => {
    const answer = answers["tdxd-ild"];
    const dropped = answer.replace(" (2.2%)", "");
    expect(score("tdxd-ild", answer, answer, ["some-other-paper"]).gap).toBe("retrieval-gap");
    expect(score("tdxd-ild", dropped, answer)).toMatchObject({ gap: "composition-gap", missing: ["2.2%"] });
    expect(score("tdxd-ild", dropped).gap).toBe("record-gap");
    expect(score("oak", answers.oak, answers.oak, ["oak"]).pass).toBe(true);
  });

  it("does not award unrelated figures, grade numbers or partial numeric matches", () => {
    expect(score("tower", "Any-grade CRS occurred in 5%.").pass).toBe(false);
    expect(score("firefly-1", "Grade 3 or higher treatment-emergent events in 58/137.").pass).toBe(false);
    expect(score("tower", "Grade 3 or higher CRS 15%, 0.5% or 5 patients. Response was 5%.").missing).toEqual(["5%"]);
    expect(score("checkmate-204", answers["checkmate-204"].replace("One treatment-related death", "A grade 1 rash but no treatment-related death")).missing).toContain("1");
    expect(score("nci9673", "Grade 3 events in 5% of 137 people. Deaths after 0.5 years.").missing).toEqual(["5", "37", "0"]);
  });

  it.each([
    ["tdxd-ild", "Low grade in 77.4% of all patients."],
    ["oak", "Safety denominators were 425 per arm."],
    ["oak", "Atezolizumab 247 of 578 versus docetaxel 90 of 609."],
    ["firefly-1", "Treatment-related events in 58 of 77."],
    ["nci9673", "16 treatment-related deaths."],
    ["fcarh143", "ICANS 94%."],
    ["magnetismm-3", "Fatal infections 42.3%."],
    ["tower", "Grade 3 or higher: 4%."],
  ])("rejects contradictory %s claims even alongside the correct figures", (id, wrong) => {
    expect(score(id, answers[id] + " " + wrong)).toMatchObject({ pass: false, missing: [], gap: "trap-gap" });
  });

  it("keeps the overall low-grade rate separate from the share among ILD cases", () => {
    expect(score("tdxd-ild", answers["tdxd-ild"] + " Overall, 137/1150 (11.9%) had low-grade ILD.").pass).toBe(true);
    expect(score("tdxd-ild", answers["tdxd-ild"].replace("137/177", "137/1150")).pass).toBe(false);
  });

  it("requires the safety qualifications even with every figure and the paper present", () => {
    const incomplete = score("adaura", answers.adaura.split(". ")[0]);
    const reversed = score("larotrectinib", answers.larotrectinib.replace("abstract", "body").replace("Results", "Abstract"));
    expect(incomplete.gap).toBe("caveat-gap");
    expect(reversed.gap).toBe("caveat-gap");
    expect(summarizeProbes([incomplete, reversed])).toMatchObject({ figuresStated: 2, passed: 0, caveatsRequired: 2,
      caveatsStated: 0, gaps: { "caveat-gap": 2 } });
  });

  it("checks the arm and the printed percentage even when both numbers occur in the row", () => {
    const p = probe("oak");
    const row = { id: p.gold[0].row, endpoint: "Grade 3 or 4 treatment-related adverse events", endpointType: "safety", groups: [
      { group: "Atezolizumab", numerator: 90, denominator: 609 }, { group: "Docetaxel", numerator: 247, denominator: 578 },
    ], source: { section: "full-text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6886121/",
      text: "Treatment-related grade 3 or 4 adverse events | 90 (15%) | 247 (43%)" } } as PaperResult;
    expect(checkRows(p, [row])).toEqual([]);
    expect(checkRows({ ...p, gold: [{ ...p.gold[0], printedPercent: { Atezolizumab: 43, Docetaxel: 15 } }] }, [row])).toHaveLength(2);
    expect(checkRows(p, [])).toEqual(["missing row p120-oak-related"]);
  });
});
