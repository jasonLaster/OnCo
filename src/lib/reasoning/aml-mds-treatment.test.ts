import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { gradeClaim } from "./reasoner";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "aml-mds-treatment-decision")!;
const evaluate = (s: Situation) => evaluateDecision(graph, model, s);
const options = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const newlyDiagnosed: Situation = { cancer: "aml", amlSetting: ["newly-diagnosed"] };
const unfit: Situation = { ...newlyDiagnosed, treatmentFitness: ["not-fit"] };
const fit: Situation = { ...newlyDiagnosed, treatmentFitness: ["fit"] };
const relapsed: Situation = { cancer: "aml", amlSetting: ["relapsed-refractory"] };

describe("acute myeloid leukaemia", () => {
  it("separates people not fit for intensive chemotherapy from fit adults, and keeps the IDH1 option to IDH1-mutated disease", () => {
    expect(options({ ...unfit, idh1Mutation: ["mutant"] })).toEqual(
      expect.arrayContaining(["aml-venetoclax-azacitidine-unfit", "aml-ivosidenib-azacitidine", "aml-venetoclax-low-dose-cytarabine"]));
    expect(options({ ...unfit, idh1Mutation: ["wild-type"] })).toEqual(["aml-venetoclax-azacitidine-unfit", "aml-venetoclax-low-dose-cytarabine"]);
    const fitItd = options({ ...fit, flt3Status: ["itd-positive"] });
    expect(fitItd).toEqual(expect.arrayContaining(["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy"]));
    expect(fitItd).not.toContain("aml-venetoclax-azacitidine-unfit");
    // QuANTUM-First enrolled FLT3-ITD only; RATIFY enrolled both kinds of FLT3 mutation.
    const tkd = options({ ...fit, flt3Status: ["tkd-only"] });
    expect(tkd).toContain("aml-midostaurin-chemotherapy");
    expect(tkd).not.toContain("aml-quizartinib-chemotherapy");
    // PARADIGM excluded FLT3 mutations.
    expect(options({ ...fit, flt3Status: ["wild-type"] })).toContain("aml-venetoclax-azacitidine-fit");
    expect(options({ ...fit, flt3Status: ["itd-positive"] })).not.toContain("aml-venetoclax-azacitidine-fit");
    expect(evaluate(newlyDiagnosed).find(o => o.id === "aml-venetoclax-azacitidine-unfit")).toMatchObject({ eligibility: "undetermined", missingDimensions: ["treatmentFitness"] });
  });

  it("splits maintenance and relapsed disease by setting and by molecular marker", () => {
    expect(options({ cancer: "aml", amlSetting: ["first-remission"], amlTransplantCandidate: ["not-candidate"] })).toEqual(["aml-oral-azacitidine-maintenance"]);
    expect(options({ cancer: "aml", amlSetting: ["first-remission"], amlTransplantCandidate: ["candidate"] })).toEqual([]);
    expect(options({ ...relapsed, flt3Status: ["itd-positive"] })).toEqual(["aml-gilteritinib"]);
    expect(options({ ...relapsed, kmt2aNpm1Status: ["kmt2a-rearranged"] })).toEqual(["aml-revumenib-kmt2a"]);
    expect(options({ ...relapsed, kmt2aNpm1Status: ["npm1-mutated"] })).toEqual(["aml-revumenib-npm1"]);
  });

  it("chains the data cuts of each trial and keeps the earlier cuts as superseded", () => {
    const chains: [string, string][] = [
      ["aml-viale-a-os-hr-2020", "aml-viale-a-os-hr-2024"],
      ["aml-viale-a-os-median-2020", "aml-viale-a-os-median-2024"],
      ["aml-agile-os-hr-2022", "aml-agile-os-hr-2025"],
      ["aml-cpx-351-os-hr-2018", "aml-cpx-351-os-hr-2021"],
      ["aml-cpx-351-os-median-2018", "aml-cpx-351-os-median-2021"],
    ];
    for (const [a, b] of chains) {
      expect(graph.supersededBy(a), a).toBe(b);
      expect(graph.supersededBy(b), b).toBeUndefined();
    }
    // VIALE-C's planned primary analysis stays visible: the later follow-up does not replace the result that missed its endpoint.
    expect(graph.supersededBy("aml-viale-c-os-hr-2020")).toBeUndefined();
    expect(graph.results.get("aml-viale-a-os-hr-2024")?.pmid).toBe("38343151");
    expect(graph.results.get("aml-agile-os-hr-2025")?.pmid).toBe("40706052");
    expect(graph.results.get("aml-cpx-351-os-hr-2021")?.pmid).toBe("34171279");
    expect(graph.cohortChain("aml-augment-kmt2ar-efficacy")).toEqual(expect.arrayContaining(["aml-augment-kmt2ar-efficacy", "aml-augment-kmt2ar-treated"]));
    expect(graph.shareCohort("aml-viale-a-os-hr-2024", "aml-viale-a-crc-2020")).toBe(true);
    expect(graph.shareCohort("aml-viale-a-os-hr-2024", "aml-viale-c-os-hr-2020")).toBe(false);
  });

  it("reads VIALE-C as a trial whose planned primary analysis was not significant", () => {
    expect(graph.results.get("aml-viale-c-os-hr-2020")?.result).toMatchObject({ estimate: 0.75, confidenceInterval: { lower: 0.52, upper: 1.07 } });
    expect(graph.claims.get("aml-viale-c-os")!.statement).toContain("did not significantly prolong");
    expect(graph.defeatersOn("aml-viale-c-os").map(d => d.id)).toEqual(expect.arrayContaining(["aml-viale-c-primary-not-significant", "aml-viale-c-interval-differs"]));
    expect(model.options.find(o => o.id === "aml-venetoclax-low-dose-cytarabine")?.argumentsAgainst.map(a => a.claim)).toContain("aml-viale-c-os");
    expect(model.options.find(o => o.id === "aml-venetoclax-low-dose-cytarabine")?.argumentsFor.map(a => a.claim)).not.toContain("aml-viale-c-os");
  });

  it("records the dated searches for what no randomised trial compared", () => {
    for (const id of ["aml-no-phase-iii-venetoclax-azacitidine-vs-induction", "aml-no-midostaurin-vs-quizartinib", "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine"]) {
      const absence = graph.claims.get(id)!;
      expect(absence.kind, id).toBe("absence");
      expect(absence.searches.length, id).toBeGreaterThanOrEqual(2);
      expect(absence.searches.every(s => s.on === "2026-12-11"), id).toBe(true);
    }
    // PARADIGM is published and randomised but is phase II with FLT3 mutations excluded, so the absence is stated as phase III only.
    const induction = graph.claims.get("aml-no-phase-iii-venetoclax-azacitidine-vs-induction")!;
    expect(induction.statement).toContain("PARADIGM");
    expect(induction.premises).toContain("aml-paradigm-efs");
    expect(induction.searches.some(s => s.reading.includes("42685316"))).toBe(true);
    expect(model.options.find(o => o.id === "aml-venetoclax-azacitidine-fit")?.uncertainties).toContain("aml-no-phase-iii-venetoclax-azacitidine-vs-induction");
    expect(model.options.find(o => o.id === "aml-midostaurin-chemotherapy")?.uncertainties).toContain("aml-no-midostaurin-vs-quizartinib");
    expect(model.options.find(o => o.id === "aml-quizartinib-chemotherapy")?.uncertainties).toContain("aml-no-midostaurin-vs-quizartinib");
    expect(model.options.find(o => o.id === "aml-ivosidenib-azacitidine")?.uncertainties).toContain("aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine");
  });

  it("grades AUGMENT-101 as a single group and names its toxicity beside its response", () => {
    for (const id of ["aml-augment-kmt2ar", "aml-augment-npm1"]) {
      expect(graph.claims.get(id)!.kind, id).toBe("rate");
      expect(graph.claims.get(id)!.evidence.every(l => l.inference === "single-arm"), id).toBe(true);
      expect(gradeClaim(graph, id), id).toMatchObject({ basis: "prognostic-cohort" });
    }
    expect(graph.defeatersOn("aml-augment-kmt2ar").map(d => d.id)).toEqual(expect.arrayContaining(["aml-augment-kmt2ar-single-arm", "aml-augment-kmt2ar-toxicity"]));
    expect(graph.defeatersOn("aml-augment-npm1").map(d => d.id)).toContain("aml-augment-npm1-short-remission");
    expect(graph.results.get("aml-augment-kmt2ar-qtc-2025")?.result).toMatchObject({ groups: [{ percent: 13.8 }] });
    expect(model.options.find(o => o.id === "aml-revumenib-kmt2a")?.argumentsAgainst.map(a => a.claim)).toContain("aml-augment-kmt2ar-safety");
  });

  it("keeps the QTc gap and the ITD-only scope of QuANTUM-First, and the ADMIRAL event-free survival interval", () => {
    expect(graph.defeatersOn("aml-quantum-first-safety").find(d => d.id === "aml-quantum-first-qtc-not-reported")?.status).toBe("open");
    expect(graph.defeatersOn("aml-quantum-first-os").map(d => d.id)).toContain("aml-quantum-first-itd-only");
    expect(graph.claims.get("aml-quantum-first-os")!.situation).toMatchObject({ flt3Status: ["itd-positive"] });
    expect(graph.results.get("aml-admiral-efs-hr-2019")?.result).toMatchObject({ estimate: 0.79, confidenceInterval: { lower: 0.58, upper: 1.09 } });
    expect(graph.defeatersOn("aml-admiral-efs").map(d => d.id)).toContain("aml-admiral-efs-interval");
  });

  it("registers the model, binds every cited result and gives each new paper and trial an incoming link", () => {
    const AML_BATCH_RESULTS: Record<string, readonly string[]> = {
      "28644114": ["aml-ratify-os-hr-2017", "aml-ratify-efs-hr-2017", "aml-ratify-flt3-subtypes-2017", "aml-ratify-severe-ae-2017"],
      "30024784": ["aml-cpx-351-os-hr-2018", "aml-cpx-351-os-median-2018", "aml-cpx-351-remission-2018", "aml-cpx-351-early-mortality-30d-2018", "aml-cpx-351-early-mortality-60d-2018"],
      "31665578": ["aml-admiral-os-hr-2019", "aml-admiral-os-median-2019", "aml-admiral-efs-hr-2019", "aml-admiral-crh-2019", "aml-admiral-grade3-ae-adjusted-2019", "aml-admiral-febrile-neutropenia-2019"],
      "32219442": ["aml-viale-c-os-hr-2020", "aml-viale-c-os-median-2020", "aml-viale-c-os-hr-2020-unplanned", "aml-viale-c-crc-2020", "aml-viale-c-neutropenia-2020", "aml-viale-c-efs-hr-2020"],
      "32786187": ["aml-viale-a-os-hr-2020", "aml-viale-a-os-median-2020", "aml-viale-a-cr-2020", "aml-viale-a-crc-2020", "aml-viale-a-febrile-neutropenia-2020"],
      "33369355": ["aml-quazar-os-median-2020", "aml-quazar-rfs-median-2020", "aml-quazar-neutropenia-2020"],
      "34171279": ["aml-cpx-351-os-hr-2021", "aml-cpx-351-os-median-2021", "aml-cpx-351-os-5y-2021"],
      "34599139": ["aml-viale-c-os-hr-2021", "aml-viale-c-os-median-2021", "aml-viale-c-efs-hr-2021", "aml-viale-c-crc-2021"],
      "35443108": ["aml-agile-efs-hr-2022", "aml-agile-efs-12m-2022", "aml-agile-os-hr-2022", "aml-agile-os-median-2022", "aml-agile-neutropenia-2022", "aml-agile-febrile-neutropenia-2022", "aml-agile-differentiation-syndrome-2022"],
      "37116523": ["aml-quantum-first-os-hr-2023", "aml-quantum-first-os-median-2023", "aml-quantum-first-grade3-ae-2023"],
      "38343151": ["aml-viale-a-os-hr-2024", "aml-viale-a-os-median-2024", "aml-viale-a-os-24m-2024"],
      "39121437": ["aml-augment-kmt2ar-crh-2025", "aml-augment-kmt2ar-orr-2025", "aml-augment-kmt2ar-mrd-2025", "aml-augment-kmt2ar-differentiation-syndrome-2025", "aml-augment-kmt2ar-qtc-2025"],
      "40332046": ["aml-augment-npm1-crh-2025", "aml-augment-npm1-orr-2025", "aml-augment-npm1-duration-2025", "aml-augment-npm1-discontinuation-2025"],
      "40706052": ["aml-agile-os-hr-2025", "aml-agile-os-median-2025"],
      "42685316": ["aml-paradigm-efs-hr-2026", "aml-paradigm-efs-median-2026", "aml-paradigm-infection-2026", "aml-paradigm-hemorrhage-2026"],
    };
    const AML_SPIKE_ENTITY_IDS = [
      "viale-c", "paradigm-aml",
      "paper-viale-a-venetoclax-azacitidine-ajh-2024", "paper-agile-ivosidenib-azacitidine-blood-adv-2025",
      "paper-viale-c-venetoclax-ldac-blood-2020", "paper-viale-c-venetoclax-ldac-blood-cancer-j-2021",
      "paper-cpx-351-study-301-lancet-haematol-2021", "paper-augment-101-revumenib-kmt2a-jco-2025",
      "paper-augment-101-revumenib-npm1-blood-2025", "paper-paradigm-azacitidine-venetoclax-nejm-2026",
    ] as const;
    expect(reasoningSlices.find(s => s.slice === "aml-mds-treatment")?.decisionIds).toEqual([model.id]);
    const ids: string[] = [];
    for (const [pmid, resultIds] of Object.entries(AML_BATCH_RESULTS)) {
      for (const id of resultIds) {
        expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
        ids.push(id);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
    const cited = new Set([...graph.claims.values()].filter(c => c.id.startsWith("aml-")).flatMap(c => c.evidence.map(l => l.result).filter(Boolean)));
    for (const id of cited) expect(graph.bindings.has(id as string), id as string).toBe(true);
    for (const id of ids) expect(graph.results.has(id), id).toBe(true);
    for (const input of graph.inputs.filter(i => i.use === model.id)) expect(["traceable", "contested"], input.id).toContain(graph.inputStanding(input).verdict);
    for (const id of AML_SPIKE_ENTITY_IDS) expect(corpus().incoming(id).size, id).toBeGreaterThan(0);
  });
});
