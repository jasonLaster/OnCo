import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { gastricGejTreatment as slice } from "@/data/reasoning/gastric-gej-treatment";
import { belowOne, claudin, doublePositive, first, negative, overlap, peri } from "@/data/reasoning/gastric-gej-treatment/situations";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "gastric-gej-treatment-decision")!;
const options = (s: Situation) => evaluateDecision(g, model, s);
const eligible = (s: Situation) => options(s).filter(o => o.applies).map(o => o.id);
const fit = (s: Situation): Situation => ({ ...s, checkpointEligibility: ["eligible"] });

describe("gastric and junction adenocarcinoma", () => {
  it("separates perioperative trials, the missed statistical boundary and single-arm evidence", () => {
    const resectable = fit({ ...peri, clinicalStage: ["III"], mismatchRepair: ["deficient"] });
    expect(eligible(resectable)).toEqual(["gge-flot", "gge-durvalumab"]);
    expect(eligible({ ...resectable, clinicalStage: ["I"] })).not.toContain("gge-durvalumab");
    expect(eligible({ ...resectable, resectability: ["metastatic"] })).toEqual([]);
    expect(eligible({ ...resectable, phase: ["post-neoadjuvant"] })).toEqual([]);
    expect(g.results.get("gge-k585-efs-test")?.result).toMatchObject({ hypothesisTest: { pValue: 0.0198, prespecifiedAlpha: 0.0178 } });
    expect(g.results.get("gge-k585-os")?.result).toMatchObject({ maturity: { final: true }, confidenceInterval: { upper: 1.06 } });
    expect(g.results.get("gge-mh-os")?.result).toMatchObject({ maturity: { final: true }, estimate: 0.78 });
    for (const id of ["gge-neo-pcr", "gge-inf-pcr"]) {
      expect(g.claims.get(id)).toMatchObject({ kind: "rate", evidence: [{ inference: "single-arm" }] });
    }
    expect(g.cohorts.get("gge-neo-surgery")).toMatchObject({ n: 29, containedIn: "gge-neo" });
    expect(g.cohorts.get("gge-inf-assessed")).toMatchObject({ n: 15, containedIn: "gge-inf" });
  });

  it("keeps nested score populations and successive data cuts linked", () => {
    for (const id of ["cm", "k859"]) expect(g.cohortChain("gge-" + id + "-high")).toContain("gge-" + id + "-one");
    for (const endpoint of ["os", "pfs"]) {
      const id = "gge-cm-" + endpoint;
      expect(g.supersededBy(id + "-primary")).toBe(id + "-three");
      expect(g.supersededBy(id + "-three")).toBe(id);
      expect(g.standing(id).independentCohorts).toBe(1);
    }
    for (const id of ["spot", "glow"]) {
      expect(g.supersededBy("gge-" + id + "-os-interim")).toBe("gge-" + id + "-os");
      expect(g.cohortChain("gge-" + id)).toContain("gge-zol");
    }
    expect(g.results.get("gge-k859-high-os")?.result).toMatchObject({ estimate: 0.64, supersedes: "gge-k859-high-os-initial" });
  });

  it("keeps CheckMate 649 claims on the matching four-year estimates", () => {
    for (const [claim, result, inference] of [
      ["gge-cm-one-os", "40632415-one-os", "randomized-subgroup"],
      ["p43-cm-os-all-claim", "40632415-all-os", "randomized-comparison"],
      ["p43-cm-pfs-all-claim", "40632415-all-pfs", "randomized-comparison"],
      ["p43-cm-os-claim", "40632415-five-median-os", "randomized-subgroup"],
      ["p43-cm-pfs-claim", "40632415-five-median-pfs", "randomized-subgroup"],
    ]) {
      expect(g.claims.get(claim)?.evidence).toMatchObject([{ result, direction: "supports", inference }]);
    }
    expect(g.claims.get("p43-cm-any-claim")?.evidence.map(l => l.result)).toEqual(["p43-cm-any", "40632415-safety-severe"]);
  });

  it("does not infer HER2 or a positive score from missing tests", () => {
    expect(eligible(fit(first))).toEqual([]);
    expect(eligible(fit(negative))).toEqual([]);
    expect(eligible(fit({ ...negative, gastricCps: ["below-1"], cldn182: ["negative"] }))).toEqual([]);
    expect(eligible(fit({ ...negative, gastricCps: ["1-to-4"] }))).toEqual(["gge-nivolumab", "gge-pembrolizumab"]);
    expect(eligible(fit(claudin))).toEqual(["gge-zolbetuximab"]);
    expect(eligible(fit(belowOne))).toEqual(["gge-trastuzumab"]);
    expect(eligible(fit(doublePositive))).toEqual(["gge-trastuzumab", "gge-trastuzumab-pembrolizumab"]);
    expect(eligible(fit({ ...doublePositive, gastricHer2: ["ihc-0-1-fish-positive"] }))).toEqual([]);
    expect(options(fit(negative)).find(o => o.id === "gge-nivolumab")?.missingDimensions).toContain("gastricCps");
  });

  it("leaves the marker overlap unranked and prevents combining alternatives", () => {
    const patient = fit(overlap);
    expect(eligible(patient)).toEqual(["gge-nivolumab", "gge-pembrolizumab", "gge-zolbetuximab"]);
    expect(g.validatePlan(model, patient, ["gge-nivolumab", "gge-zolbetuximab"]).valid).toBe(false);
    expect(eligible({ ...patient, checkpointEligibility: ["ineligible"] })).toEqual(["gge-zolbetuximab"]);
    const questions = options(patient).find(o => o.id === "gge-zolbetuximab")!.uncertainties;
    expect(questions.map(q => q.claim)).toEqual(["gge-no-zol-vs-cm", "gge-no-zol-vs-k859"]);
    for (const q of questions) expect(g.claims.get(q.claim)?.searches.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
  });

  it("pairs progression evidence with survival in the same score population", () => {
    expect(g.surrogateClosure([model])).toEqual([]);
    const addOn = model.options.find(o => o.id === "gge-trastuzumab-pembrolizumab")!;
    expect(addOn.argumentsFor.map(a => a.claim)).toEqual(expect.arrayContaining(["gge-k811-one-pfs", "gge-k811-one-os"]));
    expect(addOn.argumentsAgainst.map(a => a.claim)).not.toContain("gge-k811-low-os");
  });

  it("links every new paper, result and planning input", () => {
    const GGE_PAPER_IDS = [
      "paper-matterhorn-final-lancet-2026", "paper-keynote-585-lancet-oncol-2024", "paper-keynote-585-final-jco-2025",
      "paper-neonipiga-jco-2023", "paper-infinity-ann-oncol-2025", "paper-checkmate-649-three-year-jco-2024",
      "paper-checkmate-649-five-year-ann-oncol-2026", "paper-keynote-859-esmo-open-2026",
      "paper-spotlight-glow-final-nejm-2024", "paper-toga-screening-gastric-cancer-2015",
      "paper-keynote-811-final-nejm-2024", "paper-keynote-811-fda-2026",
    ] as const;
    const GGE_BATCH_RESULTS: Record<string, readonly string[]> = {
      "20728210": ["gge-toga-os"],
      "25038874": ["gge-toga-high-os"],
      "30982686": ["gge-flot-os"],
      "31513484": ["gge-msi-os"],
      "34102137": ["gge-cm-os-primary", "gge-cm-pfs-primary", "gge-cm-one-os-initial", "gge-cm-os-initial"],
      "35969830": ["gge-neo-pcr"],
      "37068504": ["gge-spot-pfs", "gge-spot-os-interim"],
      "37524953": ["gge-glow-pfs", "gge-glow-os-interim"],
      "37871604": ["gge-k811-pfs-interim", "gge-k811-os-interim", "gge-k811-ae"],
      "37875143": ["gge-k859-os-initial", "gge-k859-one-os-initial", "gge-k859-high-os-initial"],
      "38134948": ["gge-k585-pcr", "gge-k585-efs-test", "gge-k585-os-interim"],
      "38382001": ["gge-cm-os-three", "gge-cm-pfs-three"],
      "39282917": ["gge-k811-os", "gge-k811-pfs", "gge-k811-one-pfs"],
      "39282934": ["gge-spot-os", "gge-glow-os", "gge-zol-os", "gge-zol-nausea", "gge-zol-vomiting"],
      "39637944": ["gge-inf-pcr"],
      "40454643": ["gge-mh-efs", "gge-mh-pcr", "gge-mh-ae"],
      "40829093": ["gge-k585-os", "gge-k585-efs"],
      "41687718": ["gge-cm-os", "gge-cm-pfs", "gge-cm-ae"],
      "41790455": ["gge-k811-one-os", "gge-k811-low-os"],
      "42716074": ["gge-mh-os"],
      "42748509": ["gge-k859-os", "gge-k859-one-os", "gge-k859-high-os", "gge-k859-ae"],
    };
    const cancer = graph().get("gastric")!;
    for (const id of GGE_PAPER_IDS) expect(cancer.keyPapers).toContain(id);
    const ids: string[] = [];
    for (const [pmid, resultIds] of Object.entries(GGE_BATCH_RESULTS)) {
      for (const id of resultIds) {
        expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
        ids.push(id);
      }
    }
    ids.sort();
    expect(slice.bindings.map(b => b.result).sort()).toEqual(ids);
    // The original CPS ≥1 binding stays here, but the claim cites the later cut bound by Pool 522.
    expect(g.supersededBy("gge-cm-one-os-initial")).toBe("40632415-one-os");
    const cited = ids.map(id => id === "gge-cm-one-os-initial" ? "40632415-one-os" : id).sort();
    expect([...new Set(slice.claims.flatMap(c => c.evidence?.map(l => l.result) ?? []).filter(Boolean))].sort()).toEqual(cited);
    const inputs = g.inputs.filter(i => i.use === "gastric-gej-treatment-plan");
    expect(inputs).toHaveLength(34);
    for (const i of inputs) expect(g.inputStanding(i).verdict, i.id).toBe("traceable");
  });
});
