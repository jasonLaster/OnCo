import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PaperResult } from "../../src/lib/paper-result";
import { PROBES, checkRows, scoreProbe, summarizeProbes, type ProbeFile } from "./eval-clinical-ask";

const file = JSON.parse(readFileSync(PROBES, "utf8")) as ProbeFile;
const probe = (id: string) => file.probes.find(p => p.id === id)!;
function score(id: string, answer: string, recordText = answer, retrieved = ["paper"]) {
  return scoreProbe(probe(id), { paperIds: ["paper"], retrieved, answer, recordText });
}

describe("clinical trial Ask", () => {
  it("pins distinct reports and reader questions to reviewed result rows", () => {
    expect(file.probes).toHaveLength(15);
    for (const field of ["id", "pmid", "pmcid", "question"] as const)
      expect(new Set(file.probes.map(p => p[field])).size).toBe(15);
    for (const p of file.probes) {
      expect(p.question.endsWith("?")).toBe(true);
      expect(score(p.id, "").expected.length).toBeGreaterThan(0);
      if (p.caveat) expect(p.gold.map(g => g.row)).toContain(p.caveat.row);
    }
    expect(file.floors.passed).toBeGreaterThanOrEqual(3);
  });

  it("checks gold against the named row and arm even when the same numbers still occur", () => {
    const oak = probe("oak");
    const swapped = { id: oak.gold[0].row, groups: [
      { group: "Atezolizumab", median: 9.6 }, { group: "Docetaxel", median: 13.8 },
    ] } as PaperResult;
    expect(checkRows(oak, [swapped])).toHaveLength(2);
    expect(checkRows(oak, [])).toEqual(["missing row p120-oak-os-median"]);
  });

  it("accepts either the named trial or its report, and requires retrieval even with both figures", () => {
    const answer = "Atezolizumab 13·8 months versus docetaxel 9.6 months.";
    expect(score("oak", answer).pass).toBe(true);
    expect(score("oak", answer, answer, ["oak"]).pass).toBe(true);
    expect(score("oak", answer, answer, ["docetaxel"]).gap).toBe("retrieval-gap");
    expect(score("oak", "Atezolizumab 13.8 months.", answer)).toMatchObject({ gap: "composition-gap", missing: ["9.6"] });
    expect(score("oak", "Atezolizumab 13.8 months.").gap).toBe("record-gap");
  });

  it("does not borrow counts from percentages, decimal fractions, larger numbers or identifiers", () => {
    expect(score("i-predict", "20%, 49 percent, 0.028, 155, NCT20").missing).toEqual(["20", "49", "28", "55"]);
    expect(score("nci9673", "24 percent responded.").pass).toBe(true);
    expect(score("nci9673", "124% or 0.24%").pass).toBe(false);
  });

  it.each([
    ["oak", "9.6 months with atezolizumab versus 13.8 months with docetaxel."],
    ["aaml1031", "Bortezomib 44.8% and 63.6%, control 47.0% and 67.2%. The Results list control first."],
    ["firefly-1", "RANO-HGG 46/76 and RAPNO-LGG 39/69."],
    ["firefly-1", "RANO-HGG 39/76 and RAPNO-LGG 46/69."],
    ["i-predict", "DCR 28 vs 55, PFS 20 vs 49."],
  ])("rejects a swap in %s even with every figure present", (id, answer) => {
    expect(score(id, answer)).toMatchObject({ pass: false, gap: "trap-gap", missing: [] });
  });

  it("distinguishes enrolment from response and catches a contradictory second statement", () => {
    const answer = "77 enrolled. RANO-HGG 46/69 and RAPNO-LGG 39/76.";
    expect(score("firefly-1", answer).pass).toBe(true);
    expect(score("firefly-1", answer + " Responses in 67% of the 77 children.").gap).toBe("trap-gap");
    expect(score("i-predict", "DCR 20 vs 49, PFS 28 vs 55.").pass).toBe(true);
    expect(score("aaml1031", "Control first. No bortezomib 44.8% and 63.6%, bortezomib 47.0 percent and 67.2%.").pass).toBe(true);
  });

  it("rejects the right P values attributed to the wrong sources", () => {
    expect(score("nala", "OS HR 0.88, Results P = .2098, abstract P = .2086.").gap).toBe("caveat-gap");
  });

  it.each([
    ["ifm-2009", "Complete response 59% versus 48%, P = 0.006.", "Indexed abstract P = 0.03."],
    ["nala", "OS HR 0.88, stratified log-rank P = .2086.", "The abstract reports P = .2098."],
    ["lung-map", "1,404 of 1,674.", "The manuscript gives 75% and the published abstract gives 83·9%."],
  ])("requires the actual conflict in %s", (id, result, caveat) => {
    const pass = score(id, result + " " + caveat);
    const fail = score(id, result + " See abstract.");
    expect(pass.pass).toBe(true);
    expect(fail.gap).toBe("caveat-gap");
    expect(summarizeProbes([pass, fail])).toMatchObject({ probes: 2, passed: 1, figuresStated: 2,
      caveatsRequired: 2, caveatsStated: 1, gaps: { "caveat-gap": 1 } });
  });
});
