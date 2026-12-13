import { describe, expect, it } from "vitest";
import batch from "@/data/paper-results-breast-survivorship-2026-12.json";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import papers from "@/data/spikes/breast-survivorship-papers";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { gradeClaim } from "./reasoner";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "breast-survivorship-decision")!;
const evaluate = (s: Situation) => evaluateDecision(graph, model, s);
const options = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const early: Situation = { cancer: "breast-cancer", clinicalStage: ["II"] };
const adjuvant: Situation = {
  ...early, menopausalStatus: ["premenopausal"], phase: ["adjuvant-after-primary-surgery"], fertilityGoal: ["future-pregnancy"],
};
const followUp: Situation = { ...early, surveillanceContext: ["asymptomatic-curative-follow-up"] };

describe("breast survivorship", () => {
  it("distinguishes ovarian protection during chemotherapy from endocrine treatment", () => {
    const negative: Situation = { ...adjuvant, receptorStatus: ["triple-negative"] };
    expect(options(negative)).toEqual(["bsurv-goserelin", "bsurv-cryopreservation"]);
    expect(options({ ...negative, menopausalStatus: ["postmenopausal"] })).toEqual([]);
    expect(options({ ...negative, fertilityGoal: ["not-applicable"] })).toEqual([]);
    expect(options({ ...negative, clinicalStage: ["IV"] })).toEqual([]);
    const positive: Situation = { ...adjuvant, receptorStatus: ["hr-positive-her2-negative"] };
    expect(options(positive)).toEqual(["bsurv-cryopreservation", "bsurv-pause", "bsurv-tamoxifen", "bsurv-exemestane"]);
    expect(options({ ...positive, phase: ["neoadjuvant"] })).toEqual(["bsurv-cryopreservation"]);
    expect(options({ ...positive, fertilityGoal: ["not-applicable"] })).toEqual(["bsurv-tamoxifen", "bsurv-exemestane"]);
    expect(options({ ...positive, menopausalStatus: ["postmenopausal"] })).toEqual([]);
    expect(graph.defeatersOn("bsurv-pooled-ovarian").some(d => d.id === "bsurv-no-substitution")).toBe(true);
  });

  it("does not infer hormone receptor status from HER2 positivity", () => {
    const her2: Situation = { ...adjuvant, receptorStatus: ["her2-positive"] };
    for (const id of ["bsurv-pause", "bsurv-tamoxifen", "bsurv-exemestane", "bsurv-goserelin"]) {
      expect(evaluate(her2).find(o => o.id === id)).toMatchObject({ eligibility: "undetermined", missingDimensions: ["hormoneReceptor"] });
    }
    expect(options({ ...her2, hormoneReceptor: ["negative"] })).toEqual(["bsurv-goserelin", "bsurv-cryopreservation"]);
    expect(options({ ...her2, hormoneReceptor: ["positive"] })).toContain("bsurv-pause");
  });

  it("keeps POSITIVE single-arm and the carrier comparison observational", () => {
    expect(graph.results.get("bsurv-positive-5y")?.result).toMatchObject({
      groupBasis: "single-group", groups: [{ percent: 12.3 }], externalComparator: { basis: "historical-cohort", value: 13.2 },
    });
    expect(graph.claims.get("bsurv-positive-events")?.evidence[0].inference).toBe("single-arm");
    expect(graph.bindings.get("bsurv-positive-5y")?.comparatorKind).toBe("none");
    expect(graph.claims.get("bsurv-brca-pregnancy")?.evidence[0].inference).toBe("observational-comparison");
    for (const claim of ["bsurv-positive-events", "bsurv-brca-pregnancy"]) {
      expect(gradeClaim(graph, claim)).toMatchObject({ start: "low", basis: "observational" });
    }
    expect(graph.defeatersOn("bsurv-brca-pregnancy").map(d => d.id)).toContain("bsurv-healthy-mother");
    const carrier: Situation = { ...adjuvant, receptorStatus: ["triple-negative"], germlineBrca: ["pathogenic-variant"] };
    expect(options(carrier)).toContain("bsurv-carrier-counselling");
    expect(options(carrier)).not.toContain("bsurv-pause");
    expect(options({ ...carrier, germlineBrca: ["no-variant"] })).not.toContain("bsurv-carrier-counselling");
  });

  it("restricts routine follow-up to asymptomatic disease and distinguishes detection from survival", () => {
    expect(options(followUp)).toEqual(["bsurv-standard", "bsurv-intensive", "bsurv-breast-mri"]);
    expect(options({ ...followUp, surveillanceContext: ["new-symptoms-or-suspicion"] })).toEqual([]);
    expect(options({ ...followUp, clinicalStage: ["IV"] })).toEqual([]);
    expect(options(early)).toEqual([]);
    expect(graph.bindings.get("bsurv-mri-sensitivity")?.endpoint).toBe("breast-imaging-sensitivity");
    expect(graph.results.get("bsurv-cochrane-os")?.result).toMatchObject({
      group: "Clinical visits and mammography", estimate: 0.98, confidenceInterval: { lower: 0.84, upper: 1.15 },
    });
    expect(model.options.find(o => o.id === "bsurv-intensive")).toMatchObject({
      argumentsFor: [], uncertainties: ["bsurv-modern-surveillance"],
    });
    const search = graph.claims.get("bsurv-modern-surveillance")!.searches;
    expect(search.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
    expect(search[1].ongoingTrials).toEqual(["NCT05658172", "NCT04985266"]);
  });

  it("keeps the limited power of POEMS visible when rates and hazard ratios are both reported", () => {
    for (const id of ["bsurv-poems-dfs", "bsurv-poems-os"]) {
      expect(graph.standing(id).independentCohorts).toBe(1);
      expect(gradeClaim(graph, id).tier).not.toBe("high");
      expect(graph.defeatersOn(id).some(d => d.id === id + "-power")).toBe(true);
    }
  });

  it("compares only the two pooled ovarian suppression arms for adverse events", () => {
    expect(graph.results.get("bsurv-combined-toxicity")?.result).toMatchObject({
      analysisSet: "safety", cohort: "bsurv-combined-safety",
      groups: [{ group: "Exemestane with ovarian suppression", percent: 32.3 }, { group: "Tamoxifen with ovarian suppression", percent: 31 }],
    });
    expect(graph.results.get("bsurv-soft-dfs")?.pmid).toBe("36493334");
    expect(graph.results.get("bsurv-combined-dfs")?.pmid).toBe("36521078");
  });

  it("links updates only within the same trial comparison and accounts for pooled participants", () => {
    for (const head of ["poems-pregnancy", "poems-dfs", "poems-os", "promise-dfs", "promise-pregnancy", "soft-dfs", "combined-dfs", "combined-os"]) {
      expect(graph.supersededBy("bsurv-" + head + "-first")).toBe("bsurv-" + head);
    }
    expect(graph.supersededBy("bsurv-del-turco-5y")).toBe("bsurv-palli-10y");
    expect(graph.results.get("bsurv-palli-10y")?.pmid).toBe("29052503"); // review reporting the letter
    expect(graph.supersededBy("bsurv-positive-3y")).toBe("bsurv-positive-5y");
    expect(graph.supersededBy("bsurv-poems-failure")).toBeUndefined();
    expect(graph.shareCohort("bsurv-soft-dfs", "bsurv-combined-dfs")).toBe(true);
    expect(graph.shareCohort("bsurv-poems-failure", "bsurv-ipd-poi")).toBe(true);
    expect(graph.shareCohort("bsurv-promise-menses", "bsurv-ipd-poi")).toBe(true);
    expect(graph.shareCohort("bsurv-palli-10y", "bsurv-cochrane-os")).toBe(true);
    expect(graph.shareCohort("bsurv-givio-deaths", "bsurv-cochrane-os")).toBe(true);
  });

  it("registers the model, binds every result and gives each new paper an incoming link", () => {
    expect(reasoningSlices.find(s => s.slice === "breast-survivorship")?.decisionIds).toEqual([model.id]);
    expect([...graph.bindings.keys()].filter(id => id.startsWith("bsurv-")).sort()).toEqual(Object.values(batch).flat().map(r => r.id).sort());
    // POSITIVE measured live births in a single group. Its no-control objection remains open below.
    expect(graph.gradeClaim("bsurv-positive-birth")).toMatchObject({ basis: "prognostic-cohort", tier: "low" });
    for (const input of graph.inputs.filter(i => i.use === model.id)) {
      const standing = graph.inputStanding(input);
      if (input.id === "bsurv-input-positive-birth") {
        expect(standing).toMatchObject({ verdict: "contested", unsourcedValues: [], open: ["bsurv-positive-birth: defeater bsurv-positive-no-control"] });
      } else expect(standing.verdict, input.id).toBe("traceable");
    }
    for (const { id } of papers.entities) expect(corpus().incoming(id).size, id).toBeGreaterThan(0);
  });
});
