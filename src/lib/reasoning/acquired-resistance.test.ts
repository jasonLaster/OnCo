import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { ACQUIRED_RESISTANCE_RULES, acquiredResistanceFindings } from "./acquired-resistance";
import type { PriorLine } from "./intervention";
import type { Situation } from "./situation";

const parents = argumentGraph().cancerParents;
const lung = (driverAlteration?: string[]): Situation => ({ cancer: "nsclc", ...(driverAlteration ? { driverAlteration } : {}) } as Situation);
const progressedOn = (...drugs: string[]): PriorLine[] => drugs.map(drug => ({ drug, outcome: "progressed" }));
const genes = (patient: Situation, lines: PriorLine[]) => acquiredResistanceFindings(patient, lines, parents).map(f => f.gene);

describe("acquired resistance: a lung rule is kept to its own driver (Wave 21C)", () => {
  it("does not raise an ALK note for a ROS1 or MET-driven tumour that progressed on crizotinib or lorlatinib", () => {
    expect(genes(lung(["ros1-rearranged"]), progressedOn("crizotinib"))).toEqual([]);
    expect(genes(lung(["ros1-rearranged"]), progressedOn("lorlatinib"))).toEqual([]);
    expect(genes(lung(["met-exon14-skipping"]), progressedOn("crizotinib"))).toEqual([]);
    // ALK-rearranged, or a driver not stated, still raises it.
    expect(genes(lung(["alk-rearranged"]), progressedOn("lorlatinib"))).toEqual(["ALK"]);
    expect(genes(lung(), progressedOn("crizotinib"))).toEqual(["ALK"]);
  });

  it("does not raise an EGFR note for an ALK-driven or driver-negative tumour that progressed on osimertinib or erlotinib", () => {
    expect(genes(lung(["alk-rearranged"]), progressedOn("osimertinib"))).toEqual([]);
    expect(genes(lung(["no-egfr-alk"]), progressedOn("erlotinib"))).toEqual([]);
    expect(genes(lung(["egfr-sensitizing"]), progressedOn("osimertinib"))).toEqual(["EGFR"]);
    expect(genes(lung(["egfr-exon20-insertion"]), progressedOn("amivantamab"))).toEqual(["EGFR"]);
    // Two stated values, one of them EGFR: the gene is not ruled out.
    expect(genes(lung(["egfr-sensitizing", "alk-rearranged"]), progressedOn("osimertinib"))).toEqual(["EGFR"]);
  });

  it("counts progression on lazertinib, dacomitinib or amivantamab as progression on EGFR-targeted treatment, and names each drug for what it is", () => {
    for (const drug of ["lazertinib", "dacomitinib", "amivantamab"]) {
      expect(genes(lung(["egfr-sensitizing"]), progressedOn(drug)), drug).toEqual(["EGFR"]);
    }
    const [tki] = acquiredResistanceFindings(lung(["egfr-sensitizing"]), progressedOn("dacomitinib"), parents);
    expect(tki.detail).toContain("The disease progressed on dacomitinib, an EGFR tyrosine kinase inhibitor.");
    const [both] = acquiredResistanceFindings(lung(["egfr-sensitizing"]), progressedOn("amivantamab", "lazertinib"), parents);
    expect(both.drugs).toEqual(["amivantamab", "lazertinib"]);
    expect(both.detail).toContain("amivantamab (a bispecific antibody against EGFR and MET) and lazertinib (an EGFR tyrosine kinase inhibitor)");
    // A stated, not progressed, line is not resistance.
    expect(acquiredResistanceFindings(lung(["egfr-sensitizing"]), [{ drug: "lazertinib", outcome: "intolerant" }], parents)).toEqual([]);
  });

  it("rules a gene out only by drivers other than its own", () => {
    const egfr = ACQUIRED_RESISTANCE_RULES.find(r => r.gene === "EGFR")!.notThisGene!.values;
    const alk = ACQUIRED_RESISTANCE_RULES.find(r => r.gene === "ALK")!.notThisGene!.values;
    expect(egfr).not.toContain("egfr-sensitizing");
    expect(egfr).not.toContain("egfr-exon20-insertion");
    expect(egfr).toEqual(expect.arrayContaining(["alk-rearranged", "no-egfr-alk", "ros1-rearranged", "met-exon14-skipping"]));
    expect(alk).not.toContain("alk-rearranged");
    expect(alk).toEqual(expect.arrayContaining(["egfr-sensitizing", "no-egfr-alk", "ros1-rearranged", "met-exon14-skipping"]));
  });
});
