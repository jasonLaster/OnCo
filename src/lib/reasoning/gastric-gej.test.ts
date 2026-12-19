import { describe, expect, it } from "vitest";
import batch from "@/data/paper-results-gastric-gej.json";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { gastricGejTreatment as slice } from "@/data/reasoning/gastric-gej-treatment";
import { belowOne, claudin, doublePositive, first, negative, overlap, peri } from "@/data/reasoning/gastric-gej-treatment/situations";
import papers from "@/data/spikes/gastric-gej-papers";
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
    const cancer = graph().get("gastric")!;
    for (const p of papers.entities) expect(cancer.keyPapers).toContain(p.id);
    const ids = Object.values(batch).flatMap(rows => rows.map(r => r.id)).sort();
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
