import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { cancerParentsFrom } from "./argument";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

// Wave 12D red-team repairs for Slice 34 (oesophageal and junction cancer) and Slice 35 (chronic lymphocytic
// leukaemia), with the regulatory layer for both. Each test names the defect it closes.
const g = argumentGraph().setCancerParents(cancerParentsFrom(corpus().kind("cancer")));
const model = (id: string) => decisionModels.find(m => m.id === id)!;
const option = (modelId: string, optionId: string) => model(modelId).options.find(o => o.id === optionId)!;
const cited = (modelId: string, optionId: string) => {
  const o = option(modelId, optionId);
  return { for: o.argumentsFor.map(a => a.claim), against: o.argumentsAgainst.map(a => a.claim) };
};
const defeaterIds = (claim: string) => [...g.defeatersOn(claim)].map(d => d.id);
const directions = (claim: string) => (g.claims.get(claim)?.evidence ?? []).map(e => `${e.direction}:${e.result ?? "quote"}`);
const byId = new Map(REGULATORY_RECORDS.map(r => [r.id, r]));
const OES = "oesophageal-treatment-decision";
const CLL = "cll-treatment-decision";
const closures = () => g.surrogateClosure(decisionModels);
const gaps = (prefix: string) => g.citeClosure().filter(r => r.claim.startsWith(prefix));
const tool = (rec: string) => byId.get(rec)!;

describe("Wave 12D: oesophageal and junction cancer", () => {
  const first: Situation = {
    cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["metastatic"], checkpointEligibility: ["eligible"],
  };
  const applies = (s: Situation) => evaluateDecision(g, model(OES), s).filter(o => o.applies).map(o => o.id);

  it("states the five-year CheckMate 648 hazard ratios and keeps the primary analysis as the earlier one", () => {
    const trial = corpus().get("checkmate-648") as unknown as { result: string; outcomes?: { hr?: number; primary?: boolean; label?: string }[] };
    expect(trial.result).toContain("HR 0.62 for nivolumab + chemotherapy and HR 0.62 for nivolumab + ipilimumab");
    expect(trial.result).toContain("The primary analysis gave");
    const primary = trial.outcomes?.filter(o => o.primary) ?? [];
    expect(primary.length).toBeGreaterThan(0);
    expect(primary.every(o => o.hr === 0.62)).toBe(true);
  });

  it("closes the null-stratum gaps under both KEYNOTE-590 survival claims", () => {
    expect(gaps("oes-")).toEqual([]);
    for (const claim of ["oes-key-os", "oes-key-sq-os"]) expect(directions(claim)).toContain("disputes:oes-key-low-os");
    expect(g.results.get("oes-key-low-os")?.result).toMatchObject({ estimate: 1.05, confidenceInterval: { lower: 0.59, upper: 1.85 } });
  });

  it("keeps both inconclusive RATIONALE-302 strata alongside the overall survival estimate", () => {
    const claim = g.claims.get("oes-r302-os-hr-claim")!;
    expect(claim.evidence.filter(l => l.direction === "disputes").map(l => l.result).sort())
      .toEqual(["oes-r302-os-tap-low", "oes-r302-os-tap-unknown"]);
    expect(g.independentCohorts(claim)).toBe(1);
  });

  it("cites the survival claims for the pembrolizumab option that argues on progression-free survival", () => {
    const { for: pro, against } = cited(OES, "oes-pembro");
    expect([...pro, ...against]).toEqual(expect.arrayContaining(["oes-key-sq-pfs", "oes-key-os", "oes-key-sq-os", "oes-key-high-os", "oes-key-low-os"]));
    expect(closures().filter(r => r.option === "oes-pembro")).toEqual([]);
  });

  it("offers a first-line adenocarcinoma option only with a combined positive score of ten or more", () => {
    const adeno: Situation = { ...first, oesophagealHistology: ["adenocarcinoma"] };
    expect(applies({ ...adeno, oesophagealCps: ["10-or-more"] })).toContain("oes-pembro-adeno");
    expect(applies({ ...adeno, oesophagealCps: ["1-to-9"] })).not.toContain("oes-pembro-adeno");
    expect(applies({ ...first, oesophagealHistology: ["squamous"], oesophagealCps: ["10-or-more"] })).not.toContain("oes-pembro-adeno");
    expect(evaluateDecision(g, model(OES), adeno).find(o => o.id === "oes-pembro-adeno")).toMatchObject({ eligibility: "undetermined", missingDimensions: ["oesophagealCps"] });
    const { for: pro } = cited(OES, "oes-pembro-adeno");
    expect(pro).toEqual(expect.arrayContaining(["oes-key-high-os"]));
    expect(defeaterIds("oes-key-high-os").length).toBeGreaterThan(0);
  });

  it("records that CROSS enrolled few squamous patients and a stage limit", () => {
    const ids = defeaterIds("oes-cross-sq");
    expect(ids).toContain("oes-cross-sq-stage");
    expect(g.defeatersOn("oes-cross-sq").find(d => d.id === "oes-cross-sq-stage")?.basis).toMatchObject({ quote: { text: expect.stringContaining("clinical stage T1N1M0 or T2-3N0-1M0") } });
  });

  it("cites the oesophageal regulatory claims on the options they describe", () => {
    expect(cited(OES, "oes-pembro").for).toContain("oes-us-label-pembrolizumab");
    expect(cited(OES, "oes-pembro").against).toEqual(expect.arrayContaining(["oes-eu-label-pembrolizumab", "oes-nice-ta737"]));
    expect(cited(OES, "oes-nivo-chemo").against).toContain("oes-nice-ta865");
    expect(cited(OES, "oes-tisle").for).toEqual(expect.arrayContaining(["oes-us-label-tislelizumab", "oes-eu-label-tislelizumab"]));
    expect(cited(OES, "oes-adjuvant").for).toEqual(expect.arrayContaining(["oes-nice-ta746", "oes-us-label-nivolumab-adjuvant"]));
  });
});

describe("Wave 12D: chronic lymphocytic leukaemia", () => {
  const applies = (s: Situation) => evaluateDecision(g, model(CLL), s).filter(o => o.applies).map(o => o.id);

  it("states the five-year SEQUOIA hazard ratio as current and the primary analysis as earlier", () => {
    const trial = corpus().get("sequoia") as unknown as { result: string; outcomes?: { hr?: number; primary?: boolean }[] };
    expect(trial.result).toContain("PFS HR 0.29");
    expect(trial.result).toContain("HR 0.42 at the primary analysis");
    expect(trial.outcomes?.find(o => o.primary)?.hr).toBe(0.29);
  });

  it("wires the six primary reports onto their trials", () => {
    const expected: Record<string, string[]> = {
      cll14: ["paper-cll14-venetoclax-obinutuzumab-nejm-2019"],
      "elevate-tn": ["paper-elevate-tn-acalabrutinib-lancet-2020"],
      sequoia: ["paper-zanubrutinib-cll-lancet-oncol-2022"],
      alpine: ["paper-zanubrutinib-cll-n-engl-j-med-2023", "paper-zanubrutinib-del17p-tp53-cll-blood-adv-2026"],
      murano: ["paper-murano-venetoclax-rituximab-nejm-2018"],
    };
    for (const [trial, papers] of Object.entries(expected)) {
      const entity = corpus().get(trial);
      expect(entity?.kind, trial).toBe("trial");
      expect((entity as { keyPapers: string[] }).keyPapers, trial).toEqual(expect.arrayContaining(papers));
      for (const paper of papers) expect(corpus().get(paper)?.kind, paper).toBe("paper");
    }
  });

  it("gives continuous first-line ibrutinib arguments against, marked as indirect", () => {
    const { against } = cited(CLL, "cll-ibrutinib-continuous");
    expect(against).toEqual(expect.arrayContaining(["cll-alpine-cardiac", "cll-elevate-rr-af"]));
    expect(defeaterIds("cll-alpine-cardiac")).toContain("cll-alpine-cardiac-venetoclax-exposed");
    expect(defeaterIds("cll-elevate-rr-af")).toContain("cll-elevate-rr-af-relapsed-only");
  });

  it("cites the survival claim on each option argued on progression-free survival against ibrutinib", () => {
    expect(cited(CLL, "cll-venetoclax-obinutuzumab").against).toContain("cll-cll17-vo-os");
    expect(cited(CLL, "cll-ibrutinib-venetoclax").for).toContain("cll-cll17-vi-os");
    expect(cited(CLL, "cll-ibrutinib-relapsed").for).toContain("cll-elevate-rr-os");
    expect(closures().filter(r => r.model === CLL)).toEqual([]);
  });

  it("binds the SEQUOIA atrial fibrillation rate to everyone treated, not only those with intact TP53", () => {
    const binding = g.bindings.get("cll-sequoia-af-2025")!;
    expect(binding.population).toMatchObject({ cllFitness: ["older-or-comorbid"] });
    expect(JSON.stringify(binding.population)).not.toContain("intact");
    expect(g.claims.get("cll-sequoia-af")!.situation).not.toHaveProperty("cllTp53Status");
  });

  it("documents the mixed chemoimmunotherapy control in CLL13", () => {
    expect(defeaterIds("cll-cll13-gv-pfs")).toContain("cll-cll13-comparator-mixed-gv");
    expect(defeaterIds("cll-cll13-giv-pfs")).toContain("cll-cll13-comparator-mixed-giv");
    expect(g.defeatersOn("cll-cll13-gv-pfs").find(d => d.id === "cll-cll13-comparator-mixed-gv")?.basis).toMatchObject({ quote: { url: expect.stringContaining("NCT02950051") } });
  });

  it("excludes TP53 from GLOW and venetoclax exposure from ALPINE in the defeaters", () => {
    expect(defeaterIds("cll-glow-pfs")).toContain("cll-glow-tp53-excluded");
    expect(defeaterIds("cll-glow-os")).toContain("cll-glow-os-tp53-excluded");
    expect(defeaterIds("cll-alpine-pfs")).toContain("cll-alpine-venetoclax-exposed");
    expect(g.defeatersOn("cll-alpine-pfs").find(d => d.id === "cll-alpine-venetoclax-exposed")?.status).toBe("open");
  });

  it("names the absence of randomised evidence after both a BTK inhibitor and venetoclax", () => {
    const claim = g.claims.get("cll-no-randomised-double-exposed")!;
    expect(claim.kind).toBe("absence");
    expect(claim.searches?.map(s => s.registry)).toEqual(["clinicaltrials.gov", "clinicaltrials.gov", "pubmed"]);
    expect(claim.searches?.every(s => s.on === "2026-12-11")).toBe(true);
    expect(claim.searches?.some(s => s.reading.includes("NCT06205290") && s.reading.includes("withdrawn"))).toBe(true);
    expect(option(CLL, "cll-venetoclax-rituximab").uncertainties).toContain("cll-no-randomised-double-exposed");
    expect(option(CLL, "cll-pirtobrutinib-venetoclax-rituximab").uncertainties).toContain("cll-no-randomised-double-exposed");
    expect(applies({ cancer: "cll", cllLine: ["relapsed-refractory"], cllPriorTargeted: ["btk-inhibitor-and-venetoclax-exposed"] })).toEqual([]);
  });

  it("argues the US, EU and UK positions on the fixed-duration combinations separately", () => {
    expect(cited(CLL, "cll-ibrutinib-venetoclax").for).toEqual(expect.arrayContaining(["cll-eu-label-ibrutinib-venetoclax", "cll-nice-ta891"]));
    expect(cited(CLL, "cll-ibrutinib-venetoclax").against).toContain("cll-us-label-ibrutinib");
    expect(cited(CLL, "cll-venetoclax-obinutuzumab").for).toEqual(expect.arrayContaining(["cll-us-label-venetoclax-obinutuzumab", "cll-eu-label-venetoclax-first-line", "cll-nice-ta1119"]));
    expect(cited(CLL, "cll-acalabrutinib-obinutuzumab").against).toContain("cll-nice-ta689-obinutuzumab");
    expect(cited(CLL, "cll-zanubrutinib-relapsed").for).toContain("cll-nice-ta931");
  });
});

describe("Wave 12D: the regulatory layer", () => {
  const added = {
    oesophageal: ["fda-tevimbra-label-2026-09-01", "ema-tevimbra-epar", "nice-ta737-2021-10-20", "nice-ta746-2021-11-17", "nice-ta865-2023-02-08"],
    cll: [
      "fda-venclexta-label-2026-05-20", "fda-calquence-label-2026-02-19", "fda-brukinsa-label-2026-09-04", "fda-imbruvica-label-2025-10-21",
      "ema-venclyxto-epar", "ema-calquence-epar", "ema-brukinsa-epar", "ema-imbruvica-epar",
      "nice-ta1119-2026-01-07", "nice-ta689-2021-04-21", "nice-ta931-2023-11-22", "nice-ta891-2023-05-31",
    ],
  };

  it("adds seventeen records, each with a date or the reason there is none", () => {
    const ids = [...added.oesophageal, ...added.cll];
    expect(ids).toHaveLength(17);
    for (const id of ids) {
      const r = tool(id);
      expect(r, id).toBeDefined();
      expect(r.effectiveDate !== undefined || r.note !== undefined, id).toBe(true);
    }
  });

  it("checks DailyMed label dates and the specific EU authorisation or variation dates", () => {
    expect(tool("fda-tevimbra-label-2026-09-01").effectiveDate).toBe("2026-09-01");
    expect(tool("fda-venclexta-label-2026-05-20").effectiveDate).toBe("2026-05-20");
    expect(tool("fda-calquence-label-2026-02-19").effectiveDate).toBe("2026-02-19");
    expect(tool("fda-brukinsa-label-2026-09-04").effectiveDate).toBe("2026-09-04");
    expect(tool("fda-imbruvica-label-2025-10-21").effectiveDate).toBe("2025-10-21");
    expect(tool("ema-tevimbra-epar").effectiveDate).toBe("2024-11-25");
    expect(tool("ema-venclyxto-epar").effectiveDate).toBe("2020-03-09");
    expect(tool("ema-calquence-epar").effectiveDate).toBe("2020-11-05");
    expect(tool("ema-imbruvica-epar").effectiveDate).toBe("2022-08-02");
    expect(tool("ema-brukinsa-epar").effectiveDate).toBeUndefined();
  });

  it("notes that TA1119 replaced TA663 without inventing a supersession chain", () => {
    expect(byId.has("nice-ta663-2020-12-09")).toBe(false);
    expect(tool("nice-ta1119-2026-01-07").supersedes).toBeUndefined();
    expect(tool("nice-ta1119-2026-01-07").summary).toContain("TA663");
  });

  it("lists every new claim and option card on a record", () => {
    const claimsOnRecords = new Set(REGULATORY_RECORDS.flatMap(r => r.affectedClaims));
    for (const prefix of ["oes-", "cll-"]) {
      const regulatory = [...g.claims.values()].filter(c => c.id.startsWith(prefix) && c.evidence.some(e => e.inference === "regulatory"));
      expect(regulatory.length, prefix).toBeGreaterThan(0);
      for (const c of regulatory) expect(claimsOnRecords.has(c.id), c.id).toBe(true);
    }
    const cards = new Set(REGULATORY_RECORDS.flatMap(r => r.affectedToolCards));
    expect(cards.has(`${OES}#oes-pembro-adeno`)).toBe(true);
    expect(cards.has(`${CLL}#cll-ibrutinib-venetoclax`)).toBe(true);
  });
});
