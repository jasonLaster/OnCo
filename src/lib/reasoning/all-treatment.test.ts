import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { allTreatment } from "@/data/reasoning/all-treatment";
import { e1910, eliana, phFirstB, relapsed, relapsedPhNegative, tAdult, tYoung } from "@/data/reasoning/all-treatment/situations";
import { excludesAllSubtype } from "@/data/reasoning/all-treatment/subtype-exclusions";
import { graph } from "@/lib/graph";
import { evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";

const reasoning = argumentGraph();
const decision = decisionModels.find(model => model.id === "all-treatment-decision")!;
const options = (patient: Situation) => new Map(evaluateDecision(reasoning, decision, patient).map(option => [option.id, option]));

const ALL_PAPER_IDS = [
  "paper-phallcon-ponatinib-ph-all-jama-2024",
  "paper-d-alba-dasatinib-blinatumomab-nejm-2020",
  "paper-d-alba-long-term-jco-2024",
  "paper-ino-vate-final-report-cancer-2019",
  "paper-ino-vate-hepatic-lancet-haematol-2017",
  "paper-zuma-3-brexucabtagene-lancet-2021",
  "paper-zuma-3-five-year-tct-2026",
  "paper-eliana-three-year-jco-2023",
  "paper-eliana-five-year-jco-2026",
  "paper-gimema-all2820-ponatinib-blinatumomab-nejm-2026",
  "paper-ukall14-nelarabine-t-all-hemasphere-2026",
] as const;

describe("Acute lymphoblastic leukaemia trial reasoning", () => {
  it("links every paper to its trial and traces each binding to a leukaemia cohort", () => {
    for (const id of ALL_PAPER_IDS) {
      const paper = graph().must(id);
      expect(paper.kind, id).toBe("paper");
      if (paper.kind !== "paper") continue;
      expect(paper.trials?.length, paper.id).toBeGreaterThan(0);
      for (const trial of paper.trials ?? []) {
        expect(graph().get(trial), trial).toHaveProperty("keyPapers", expect.arrayContaining([paper.id]));
      }
    }
    for (const { result } of allTreatment.bindings) {
      expect(reasoning.results.get(result)?.result, result).toHaveProperty("cohort", expect.stringMatching(/^all-/));
    }
  });

  it("keeps Philadelphia status, residual disease and age limits distinct", () => {
    expect(options(e1910).get("all-blina-consolidation")?.eligibility).toBe("applies");
    expect(options(e1910).get("all-blina-mrd-positive")?.eligibility).toBe("ineligible");
    expect(options({ ...e1910, allMrd: ["positive"] }).get("all-blina-consolidation")?.eligibility).toBe("ineligible");
    expect(options({ ...e1910, allMrd: ["positive"] }).get("all-blina-mrd-positive")?.eligibility).toBe("applies");
    expect(options({ ...relapsedPhNegative, allAge: ["32-to-65"] }).get("all-tisa")?.eligibility).toBe("ineligible");
    expect(options({ ...eliana, allAge: ["3-to-17"] }).get("all-tisa")?.eligibility).toBe("applies");
    expect(options({ ...relapsed, allAge: ["32-to-65"] }).get("all-blina-relapse"))
      .toMatchObject({ eligibility: "undetermined", missingDimensions: ["allPhStatus"] });
    expect(options({ ...phFirstB, allPhStatus: ["ph-negative"] }).get("all-ponatinib-chemo")?.eligibility).toBe("ineligible");
    expect(options({ ...tYoung, allAge: ["3-to-17"] }).get("all-nelarabine-adult")?.eligibility).toBe("ineligible");
    expect(options({ ...tAdult, allAge: ["32-to-65"] }).get("all-nelarabine-young")?.eligibility).toBe("ineligible");
  });

  it("rejects incompatible paediatric branches without inferring eligibility from a diagnosis", () => {
    const excluded = (id: string, cancer: string) =>
      optionSituations(decision.options.find(o => o.id === id)!).every(b => excludesAllSubtype(b, cancer));
    for (const o of decision.options) expect(excluded(o.id, "all-infant"), o.id).toBe(true);
    for (const cancer of ["all-paediatric-standard-risk", "all-paediatric-ph-positive"]) {
      for (const id of ["all-blina-relapse", "all-chemo-relapse", "all-brexu", "all-inotuzumab"]) {
        expect(excluded(id, cancer), id).toBe(true);
      }
      expect(excluded("all-tisa", cancer)).toBe(false);
      expect(options({ ...eliana, cancer, allAge: undefined }).get("all-tisa")?.eligibility).toBe("undetermined");
      expect(options({ ...eliana, cancer, allAge: ["3-to-17"] }).get("all-tisa")?.eligibility).toBe("applies");
    }
    expect(excluded("all-nelarabine-young", "all-paediatric-standard-risk")).toBe(true);
    expect(excludesAllSubtype({ ...relapsedPhNegative, allAge: undefined }, "all-paediatric-ph-positive")).toBe(true);
    expect(excludesAllSubtype({ ...eliana, allAge: ["under-1"] }, "all-infant")).toBe(false);
    expect(excluded("all-blina-relapse", "all-leukemia")).toBe(false);
  });

  it("blocks contradictory subtype answers on the board and in the browser", () => {
    const cases: [string, Situation][] = [
      ["all-tisa", { ...eliana, cancer: "all-infant", allAge: ["3-to-17"] }],
      ["all-blina-relapse", { ...relapsedPhNegative, cancer: "all-paediatric-ph-positive", allAge: ["32-to-65"] }],
      ["all-nelarabine-young", { ...tYoung, cancer: "all-paediatric-standard-risk", allAge: ["3-to-17"] }],
    ];
    for (const [id, patient] of cases) {
      const branches = optionSituations(decision.options.find(o => o.id === id)!);
      expect(options(patient).get(id)?.eligibility, id).toBe("ineligible");
      expect(evaluateEligibilityLite(branches, patient, reasoning.cancerParents).eligibility, id).toBe("ineligible");
    }
  });

  it("marks every single-group option with an open doubt about the missing comparison", () => {
    const dalba = options({ ...phFirstB, allAge: ["32-to-65"] }).get("all-dasatinib-blina")!;
    expect(dalba.openDefeaters).toContain("all-dalba-no-control");
    expect(options({ ...relapsed, allAge: ["32-to-65"] }).get("all-brexu")!.openDefeaters).toContain("all-zuma3-no-control");
    expect(options({ ...eliana, allAge: ["3-to-17"] }).get("all-tisa")!.openDefeaters).toContain("all-eliana-no-control");
  });

  it("never ranks two relapse products without a direct trial", () => {
    const pairs = compareOptions(reasoning, decision, { ...relapsedPhNegative, allAge: ["32-to-65"] }).pairs;
    for (const [a, b] of [["all-blina-relapse", "all-inotuzumab"], ["all-inotuzumab", "all-brexu"]]) {
      expect(pairs.find(pair => [pair.a, pair.b].includes(a) && [pair.a, pair.b].includes(b)))
        .toMatchObject({ relation: "incomparable", claims: [] });
    }
  });

  it("gives every option a reason and keeps liver injury against inotuzumab", () => {
    for (const option of decision.options) {
      const for_ = (option.argumentsFor ?? []).map(argument => argument.claim);
      const against = (option.argumentsAgainst ?? []).map(argument => argument.claim);
      expect(for_.length + against.length, option.id).toBeGreaterThan(0);
      expect(for_.filter(claim => against.includes(claim)), option.id).toEqual([]);
    }
    const inotuzumab = decision.options.find(option => option.id === "all-inotuzumab")!;
    expect(inotuzumab.argumentsAgainst?.map(argument => argument.claim)).toEqual(["all-inovate-vod", "all-inovate-vod-hsct"]);
  });

  it("uses the final analyses in place of the earlier ones", () => {
    expect(reasoning.supersededBy("all-inovate-os-early")).toBe("all-inovate-os");
    expect(reasoning.supersededBy("all-inovate-vod-early")).toBe("all-inovate-vod");
    expect(reasoning.supersededBy("all-dalba-os-early")).toBe("all-dalba-os");
    expect(reasoning.supersededBy("all-dalba-dfs-early")).toBe("all-dalba-dfs");
  });
});
