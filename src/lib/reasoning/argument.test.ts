import { describe, expect, it, vi } from "vitest";
import { ArgumentGraph, armsOf, ClaimSchema, ResultBindingSchema, type CitedResult } from "./argument";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { protocolSpecsPilot } from "@/data/reasoning/protocol-specs-pilot";
import { auditContradictions } from "./contradictions";
import { buildReasoningAskIndex } from "./ask-reasoning-build";

describe("graph admission", () => {
  const spec = protocolSpecsPilot.find(s => s.specId === "pilot:aspria")!;
  const population = { cancer: "breast-cancer" };
  const resultId = "checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015";
  const results = new Map([[resultId, argumentGraph().results.get(resultId)!]]);
  const data = (patch = {}) => {
    const base = { kind: "practice", situation: population, statement: "Synthetic admission fixture" };
    const gate = {
      id: "entry", authorityKind: spec.authorityKind, gateStrength: spec.gateStrength, specIds: [spec.specId],
      resultIds: [resultId], claimIds: ["later"], branches: { met: "Inside", unmet: "Outside" },
      reversalTriggers: [{ factKind: "organ-fitness", condition: { kind: "protocol", specId: spec.specId, path: "fitness.ecogMax" } }],
      ...patch,
    };
    const claims = [ClaimSchema.parse({ ...base, id: "first", decisionGates: [gate] }), ClaimSchema.parse({ ...base, id: "later" })];
    return { claims, bindings: [], cohorts: [], consumers: [], defeaters: [] };
  };

  it.each(["wave15:sclc-adriatic-all", "wave16:acc-adiuvo-itt"])("resolves %s against the site edition", specId => {
    const condition = { kind: "protocol", specId, path: "fitness.ecogMax" };
    const input = data({ specIds: [specId], authorityKind: "randomized-protocol", reversalTriggers: [{ factKind: "organ-fitness", condition }] });
    expect(argumentGraph().derive(input).claims.size).toBe(2);
  });

  it("resolves forward references and rechecks the derived graph with its own claims and original specs", () => {
    expect(argumentGraph().derive(data()).claims.has("first")).toBe(true);
    const options = { protocolSpecs: new Map([[spec.specId, spec]]) };
    const graph = new ArgumentGraph(data(), results, options);
    expect(graph.derive(data()).claims.size).toBe(2);
    expect(() => graph.derive({ ...data(), claims: data().claims.slice(0, 1) })).toThrow(/Unresolved evidence: later/);
    expect(() => new ArgumentGraph(data(), results, { protocolSpecs: new Map() })).toThrow(/Unresolved evidence: pilot:aspria/);
    expect(() => new ArgumentGraph(data(), new Map(), options)).toThrow(/Unresolved evidence: checkmate/);
    const missing = { kind: "protocol", specId: spec.specId, path: "fitness.kpsMin" };
    expect(() => graph.derive(data({ reversalTriggers: [{ factKind: "organ-fitness", condition: missing }] }))).toThrow(/Criterion absent/);
  });
});

describe("shared background treatment", () => {
  const population = { cancer: "melanoma" };
  const endpoint = "overall-survival";
  const explicit = { intervention: ["nivo", "ipi"], comparator: ["nivo"] };
  const factored = { intervention: ["ipi"], comparator: [], background: ["nivo"] };
  type Arms = typeof explicit & { background?: string[] };
  const binding = (result: string, arms: Arms) => ResultBindingSchema.parse({
    result, population, endpoint, comparatorKind: "active", ...arms,
  });
  const empty = { get: () => undefined, kind: () => [] };

  it("expands both arms for applicability and contradiction checks", () => {
    const claims = ["a", "b"].map(id => ClaimSchema.parse({
      id, kind: "effect", statement: "Synthetic contrast", situation: population, outcome: { endpoint }, ...explicit,
      evidence: [{ direction: "supports", result: id, inference: "randomized-comparison" }],
    }));
    const results = new Map(claims.map(({ id }) => [id, { pmid: id, result: {
      kind: "relative-effect", measure: "hazard-ratio", estimate: id === "a" ? 0.7 : 1.2,
      endpoint, group: "Treatment", referenceGroup: "Control",
    } as CitedResult["result"] }]));
    const compare = (arms: Arms) => {
      const bindings = [binding("a", arms), binding("b", explicit)];
      const graph = new ArgumentGraph({ claims, bindings, cohorts: [], consumers: [], defeaters: [] }, results);
      return { gaps: graph.lineGaps(claims[0], claims[0].evidence[0]), findings: auditContradictions(graph, [], [], empty).findings };
    };
    expect(armsOf(binding("a", factored))).toEqual(explicit);
    expect(compare(factored)).toEqual(compare(explicit));
    expect(compare(factored)).toMatchObject({ gaps: [], findings: [{ category: "claim-vs-claim" }] });
    expect(compare({ ...factored, background: ["other"] }).gaps.length).toBeGreaterThan(0);
  });

  it("indexes drugs present only in the binding background", () => {
    const terms = (arms: Arms) => {
      const graph = new ArgumentGraph({ claims: [], bindings: [binding("a", arms)], cohorts: [], consumers: [], defeaters: [] }, new Map());
      return buildReasoningAskIndex(graph, [], { ...empty, get: id => ({ id, kind: "drug", name: id }) }).terms;
    };
    expect(terms(factored)).toEqual(terms(explicit));
    expect(terms(factored).some(([, kind, id]) => kind === "drug" && id === "nivo")).toBe(true);
  });
});

describe("independent confirmations", () => {
  const g = argumentGraph();
  function pair(samePaper: boolean, sameRegistration: boolean, disjoint = false) {
    const claim = structuredClone(g.claims.get("dlbcl-glofitamab-single-arm")!);
    const [line] = claim.evidence;
    const id = line.result!, alias = "other";
    const { pmid, result } = g.results.get(id)!;
    if (result.kind !== "reported-percentage") throw new Error(id);
    const cohort = g.cohorts.get(result.cohort!)!, binding = g.bindings.get(id)!;
    claim.evidence = [line, { ...line, result: alias }];
    const copy = new ArgumentGraph({
      claims: [claim], consumers: [], defeaters: [],
      cohorts: [cohort, { id: alias, description: "Another report", trial: sameRegistration ? cohort.trial : undefined }],
      bindings: [
        { ...binding, population: { cancer: claim.situation.cancer, clinicalStage: ["III"] } },
        { ...binding, result: alias, population: { cancer: claim.situation.cancer, clinicalStage: disjoint ? ["IV"] : ["III", "IV"] } },
      ],
    }, new Map([
      [id, { pmid, result }],
      [alias, { pmid: samePaper ? pmid : "other", result: { ...result, id: alias, cohort: alias } }],
    ]));
    return {
      count: copy.independentCohorts(claim),
      open: copy.doubts(claim).some(d => d.key.endsWith("/overlap-" + alias) && d.status === "open"),
      confirmed: copy.shareCohort(id, alias),
    };
  }

  it("raises a doubt for overlapping populations from one paper or registration without asserting identity", () => {
    for (const [paper, registration] of [[true, false], [false, true]]) {
      expect(pair(paper, registration)).toEqual({ count: 1, open: true, confirmed: false });
    }
  });

  it("keeps disjoint populations, unrelated studies and separate trials on one page independent", () => {
    expect(pair(true, true, true)).toEqual({ count: 2, open: false, confirmed: false });
    expect(pair(false, false)).toEqual({ count: 2, open: false, confirmed: false });
    expect(g.standing("ovarian-bev-os").independentCohorts).toBe(2);
  });
});

describe("surrogate closure", () => {
  const g = argumentGraph();
  const first = decisionModels.find(m => m.id === "ovarian-maintenance-decision")!;
  const recurrent = decisionModels.find(m => m.id === "ovarian-recurrent-decision")!;

  it("keeps first maintenance, relapse and retreatment separate, but still requires each trial's own survival result", () => {
    expect(g.surrogateClosure([first, recurrent])).toEqual([]);
    const omitted = [first, recurrent].map(m => ({
      ...m,
      options: m.options.map(o => ({
        ...o,
        argumentsFor: o.argumentsFor.filter(a => a.claim !== "ovarian-solo-os"),
        argumentsAgainst: o.argumentsAgainst.filter(a => a.claim !== "ovrec-solo2-os"),
      })),
    }));
    expect(g.surrogateClosure(omitted).map(x => [x.claim, x.survivalClaims])).toEqual([
      ["ovarian-solo-pfs", ["ovarian-solo-os"]],
      ["ovrec-solo2-pfs", ["ovrec-solo2-os"]],
    ]);
  });

  it("requires both endpoints to overlap the same eligibility branch", () => {
    const option = first.options.find(o => o.id === "ovarian-olaparib")!;
    const os = g.claims.get("ovarian-solo-os")!;
    const copy = new ArgumentGraph({
      claims: [g.claims.get("ovarian-solo-pfs")!, { ...os, situation: { cancer: "ovarian", clinicalStage: ["IV"] } }],
      bindings: [], cohorts: [], consumers: [], defeaters: [],
    }, g.results);
    // The surrogate includes stages III and IV but excludes prior bevacizumab.
    const restricted = {
      ...option, argumentsFor: option.argumentsFor.filter(a => a.claim !== os.id),
      appliesTo: [{ cancer: "ovarian", clinicalStage: ["III"] }, { cancer: "ovarian", firstLineBevacizumab: ["given"] }],
    } satisfies typeof option;
    expect(copy.surrogateClosure([{ ...first, options: [restricted] }])).toEqual([]);
    expect(copy.surrogateClosure([{ ...first, options: [{ ...restricted, appliesTo: option.appliesTo }] }]))
      .toMatchObject([{ survivalClaims: [os.id] }]);
  });

  // One survival claim is taken off an option that keeps another from the same corpus trial page. What is left
  // closes the gap only when it shows the same evidence: the same comparison, for the same eligible people, from the
  // same study. Removing a claim the option does not cite changes nothing, so a gap open in the corpus still counts.
  const cites = (model: string, option: string) => {
    const o = decisionModels.find(m => m.id === model)!.options.find(x => x.id === option)!;
    return [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim);
  };
  const gapsWithout = (model: string, option: string, removed: string) => {
    const m = decisionModels.find(x => x.id === model)!;
    const strip = <T extends { claim: string }>(args: T[]) => args.filter(a => a.claim !== removed);
    const edited = { ...m, options: m.options.map(o => (o.id === option ? { ...o, argumentsFor: strip(o.argumentsFor), argumentsAgainst: strip(o.argumentsAgainst) } : o)) };
    return g.surrogateClosure([edited]).filter(r => r.option === option).flatMap(r => r.survivalClaims.map(s => `${r.claim} needs ${s}`));
  };

  it.each([
    // ELEVATE-TN: survival against chlorambucil-obinutuzumab does not answer whether adding obinutuzumab to acalabrutinib helped.
    ["another comparison of the same trial", "cll-treatment-decision", "cll-acalabrutinib-obinutuzumab", "cll-elevate-tn-ao-vs-a", "p91-et-os-combo", "cll-elevate-tn-ao-os"],
    // SPOTLIGHT and GLOW share one corpus page and differ in chemotherapy.
    ["another trial and backbone on the same page", "gastric-gej-treatment-decision", "gge-zolbetuximab", "gge-spot-pfs", "gge-spot-os", "gge-glow-os"],
    // HER2CLIMB survival in people with brain metastases, on an option for people with none.
    ["the same trial in people the option does not cover", "metastatic-her2-decision", "mher2-tucatinib-clear", "mher2-climb-pfs", "mher2-climb-os", "mher2-active-os"],
    // GOG-0218's null survival result beside ICON7's exploratory high-risk subgroup.
    ["another trial on the same page", "ovarian-maintenance-decision", "ovarian-bevacizumab", "ovarian-bev-pfs", "ovarian-bev-os", "ovarian-bev-high-risk"],
    // MIRASOL survival in the subgroup given bevacizumab before, on an option that also covers people who were not.
    ["a subgroup that leaves eligible people out", "ovarian-recurrent-decision", "ovrec-mirvetuximab-soravtansine", "ovrec-mirasol-pfs", "ovrec-mirasol-os", "ovrec-mirasol-prior-bev-os"],
    // Death from breast cancer in SEER beside death from any cause in the California registry: two studies that share some patients.
    ["another study that shares some patients", "mastectomy-type-decision", "mst-cpm", "mst-opposite", "p298-ca-os-bilateral-vs-unilateral-claim", "mst-mortality"],
  ])("stays open beside survival from %s", (_why, model, option, surrogate, removed, stays) => {
    expect(cites(model, option)).toEqual(expect.arrayContaining([surrogate, stays]));
    expect(gapsWithout(model, option, removed)).toContain(`${surrogate} needs ${removed}`);
  });

  it.each([
    // KEYNOTE-355's regional survival analysis beside the trial's own.
    ["the same trial, comparison and people", "metastatic-tnbc-sequencing-decision", "mtnbc-pembro-chemo", "mtnbc-keynote-pfs", "mtnbc-keynote-355-asia-os", "mtnbc-keynote-os"],
    // The stable-metastasis result is still a line of the whole-trial survival claim.
    ["the same result under another cited claim", "metastatic-her2-decision", "mher2-tucatinib-stable", "mher2-stable-cns", "mher2-stable-os", "mher2-climb-os"],
    // Survival with active brain metastases is not owed to an option for people with none.
    ["a claim about people the option does not cover", "metastatic-her2-decision", "mher2-tucatinib-clear", "mher2-climb-pfs", "mher2-active-os", "mher2-climb-os"],
  ])("stays closed when what was removed is %s", (_why, model, option, surrogate, removed, stays) => {
    expect(cites(model, option)).toEqual(expect.arrayContaining([surrogate, removed, stays]));
    expect(gapsWithout(model, option, removed)).not.toContain(`${surrogate} needs ${removed}`);
  });
});

it("distinguishes an unanswered survival comparison from a direct result and a single-arm estimate", () => {
  const g = argumentGraph();
  const limit = (id: string) => g.defeatersOn(id).find(d => d.id === `${id}-survival-limit`);
  expect(limit("ovrec-oreo-pfs-brca")).toMatchObject({ status: "open", basis: { result: "ovrec-oreo-pfs-brca-hr" } });
  expect(limit("ovrec-ariel4-pfs")).toMatchObject({ status: "resolved", resolution: { basis: { claim: "ovrec-ariel4-os" } } });
  expect(limit("colon-stage2-dynamic-rfs-os")?.resolution?.basis).toEqual({ result: "dynamic-os-hr-itt-2025" });
  expect(limit("mher2-db12-active")?.resolution?.statement).toContain("without a comparison group");
  expect(limit("nsclc-alectinib-dfs-alk")).toMatchObject({
    status: "open", basis: { quote: { text: "Data for overall survival were immature." } },
  });
  expect(limit("dlbcl-epcoritamab-single-arm")).toMatchObject({
    status: "open", statement: expect.stringContaining("A single-arm study can describe survival but cannot establish an overall survival benefit"),
  });
});

describe("interactionTestsFor", () => {
  const original = argumentGraph();
  const target = "p141-rx-under50-hr", linked = "p141-rx-age-test", decoy = "other-test";
  const estimate = original.results.get(target)!;
  const test = original.results.get(linked)!;
  const data = { claims: [], bindings: [], cohorts: [...original.cohorts.values()], consumers: [], defeaters: [] };
  function fixture(id: string, includeTest = true) {
    if (test.result.kind !== "interaction-test" || estimate.result.kind !== "relative-effect") throw Error("Missing pilot fixture");
    const results = new Map<string, CitedResult>([[id, { ...estimate, result: { ...estimate.result, id } }], [decoy, {
      ...test, result: { ...test.result, id: decoy, modifier: "Premenopausal" },
    }]]);
    if (includeTest) results.set(linked, test);
    return new ArgumentGraph(data, results);
  }

  it("prefers a verified age link over the overlapping word premenopausal", () => {
    expect(fixture(target).interactionTestsFor(target)).toEqual([linked]);
    expect(original.interactionTestsFor(target)).toEqual([linked]);
  });

  it("keeps word matching for an unlinked estimate in the same paper", () => {
    expect(fixture("unlinked").interactionTestsFor("unlinked")).toEqual([decoy]);
    expect(original.interactionTestsFor("meso-beat-non")).toEqual(["meso-beat-interaction"]);
  });

  it("does not borrow a word match when a linked test is hidden or explicitly excluded", () => {
    expect(fixture(target, false).interactionTestsFor(target)).toEqual([]);
    const override = new ArgumentGraph(data, fixture(target).results, { analysisLinks: new Map([[target, []]]) });
    expect(override.interactionTestsFor(target)).toEqual([]);
  });
});

describe("loading", () => {
  it("reads no corpus or reasoning data when the graph module is imported or a graph is built", async () => {
    vi.resetModules();
    const loaded: string[] = [];
    const refuse = (name: string) => () => { loaded.push(name); throw Error(name + " loaded at import"); };
    for (const name of ["@/data/paper-results", "@/data/paper-results-v2", "@/data/paper-result-ids-v2", "@/data/reasoning", "@/data/reasoning/cohort-pilot"]) {
      vi.doMock(name, refuse(name));
    }
    const edition = vi.fn(() => { throw Error("convex edition read"); });
    const site = vi.fn(() => { throw Error("convex site read"); });
    vi.doMock("@/lib/convex-edition", () => ({ convexEdition: edition }));
    vi.doMock("@/lib/convex-site", () => ({ siteEnrolmentEnvelopes: site, sitePaperResultReviews: site }));
    try {
      const { ArgumentGraph: Fresh } = await import("./argument");
      const g = new Fresh({ claims: [], bindings: [], cohorts: [], consumers: [], defeaters: [] }, new Map());
      expect(g.interactionTestsFor("absent")).toEqual([]);
      g.derive({ claims: [], bindings: [], cohorts: [], consumers: [], defeaters: [] });
      expect(loaded).toEqual([]);
      expect(edition).not.toHaveBeenCalled();
      expect(site).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock("@/lib/convex-edition");
      vi.doUnmock("@/lib/convex-site");
      for (const name of ["@/data/paper-results", "@/data/paper-results-v2", "@/data/paper-result-ids-v2", "@/data/reasoning", "@/data/reasoning/cohort-pilot"]) vi.doUnmock(name);
      vi.resetModules();
    }
  });
});
