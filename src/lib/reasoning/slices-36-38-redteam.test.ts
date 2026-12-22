import { measureCheck } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import { PaperResultSchema, unsourcedNumbers } from "@/lib/paper-result";
import { runFreshnessRatchet } from "../../../scripts/reasoning/check-freshness-ratchet";
import { allowedNumbers, statementNumbers } from "./argument";
import { auditContradictions } from "./contradictions";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { evaluateDecision } from "./decision";
import { auditLineage } from "./lineage";
import { lineageCorpus } from "./lineage-export";
import type { Situation } from "./situation";

const g = argumentGraph(), corpus = graph();
const model = (id: string) => decisionModels.find(m => m.id === id + "-decision")!;
const crc = model("metastatic-colorectal"), aml = model("aml-mds-treatment"), sclc = model("sclc-treatment");
const choices = (m: typeof crc, patient: Situation) => evaluateDecision(g, m, patient).filter(o => o.applies).map(o => o.id);
const option = (id: string) => [crc, aml, sclc].flatMap(m => m.options).find(o => o.id === id)!;
const against = (id: string) => option(id).argumentsAgainst.map(a => a.claim);
const claims = [...g.claims.values()].filter(c => /^(mcrc|aml|mds|sclc)-/.test(c.id));

describe("Treatment evidence for metastatic colorectal cancer, AML, MDS and SCLC", () => {
  it("covers three previously empty colorectal branches without suggesting targeted retreatment", () => {
    const mutant: Situation = { cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["other-mutant"],
      brafStatus: ["wild-type"], mismatchRepair: ["proficient"], crcTripletFitness: ["outside"] };
    expect(choices(crc, mutant)).toEqual(["mcrc-doublet-bev"]);
    expect(choices(crc, { ...mutant, rasStatus: ["kras-g12c"] })).toEqual(["mcrc-doublet-bev"]);
    const later: Situation = { cancer: "colorectal", phase: ["metastatic-later-line"], priorCrcLines: ["one"] };
    expect(choices(crc, { ...later, mismatchRepair: ["deficient"], checkpointEligibility: ["eligible"] })).toEqual(["mcrc-nivo-ipi-later"]);
    expect(choices(crc, { ...later, mismatchRepair: ["deficient"], checkpointEligibility: ["ineligible"] })).not.toContain("mcrc-nivo-ipi-later");
    expect(choices(crc, { ...later, brafStatus: ["v600e"], priorRafMekEgfr: ["given"] })).toEqual(["mcrc-post-raf-chemo"]);
  });

  it("keeps comparison denominators, uncertain survival and severe neutropenia visible", () => {
    expect(g.cohorts.get("mcrc-code")?.n).toBe(107);
    expect(g.cohorts.get("mcrc-beacon")?.n).toBe(441);
    expect(g.results.get("mcrc-code-os")).toMatchObject({ pmid: "40215429", result: { estimate: 0.7, confidenceInterval: { lower: 0.41, upper: 1.18 } } });
    expect(against("mcrc-sotorasib")).toContain("mcrc-code-os");
    expect(against("mcrc-sunlight")).toContain("mcrc-sunlight-neutropenia");
    expect(g.results.get("mcrc-sunlight-neutropenia")).toMatchObject({ pmid: "37133585", result: {
      adverseEventGrade: { minimum: 3, maximum: 4 }, groups: [{ percent: 43.1 }, { percent: 32.1 }],
    } });
    const colorectal = corpus.must("colorectal");
    expect(colorectal.kind === "cancer" && colorectal.standardOfCare?.some(row => row.approach.includes("39.3 percent at final analysis"))).toBe(true);
    expect(corpus.get("mountaineer")).toMatchObject({ keyPapers: expect.arrayContaining(["paper-mountaineer-nat-commun-2026-update"]),
      outcomes: expect.arrayContaining([expect.objectContaining({ arms: [{ name: "Tucatinib + trastuzumab", n: 84, value: 39.3 }] })]) });
  });

  it.each([
    ["breakwater", "paper-breakwater-nejm-2025"], ["checkmate-8hw", "paper-andre-checkmate-8hw-nivolumab-ipilimumab-nejm-2024"],
    ["checkmate-8hw", "paper-checkmate-8hw-lancet-2025"], ["ratify", "paper-ratify-midostaurin-nejm-2017"],
    ["viale-a", "paper-viale-a-venetoclax-azacitidine-nejm-2020"], ["quantum-first", "paper-quantum-first-quizartinib-lancet-2023"],
    ["admiral", "paper-admiral-gilteritinib-flt3-nejm-2019"], ["agile", "paper-agile-ivosidenib-azacitidine-nejm-2022"],
    ["cpx-351-301", "paper-cpx-351-study-301-lancet-je-jco-2018"], ["codebreak-300", "paper-codebreak-300-os-jco-2025"],
  ])("links %s to %s without orphaning the paper", (id, paper) => {
    expect(corpus.get(id)?.keyPapers).toContain(paper);
    expect(corpus.incoming(paper).size).toBeGreaterThan(0);
  });

  it("keeps intensive induction available and the PARADIGM exclusions explicit", () => {
    const fit: Situation = { cancer: "aml", amlSetting: ["newly-diagnosed"], amlOrigin: ["de-novo"], treatmentFitness: ["fit"], flt3Status: ["wild-type"] };
    expect(choices(aml, fit)).toEqual(expect.arrayContaining(["aml-intensive-induction", "aml-venetoclax-azacitidine-fit"]));
    expect(choices(aml, { ...fit, treatmentFitness: ["not-fit"] })).not.toContain("aml-intensive-induction");
    expect(against("aml-venetoclax-azacitidine-fit")).toContain("aml-paradigm-limits");
    expect(g.claims.get("aml-paradigm-limits")?.statement).toMatch(/core binding factor.*NPM1.*60/);
    expect(g.claims.get("aml-no-gilteritinib-vs-revumenib")?.searches).toContainEqual(expect.objectContaining({ registry: "clinicaltrials.gov", found: 0 }));
    for (const id of ["aml-gilteritinib", "aml-revumenib-npm1"]) expect(option(id).uncertainties).toContain("aml-no-gilteritinib-vs-revumenib");
  });

  it("distinguishes hazard ratios from medians and higher-risk survival from lower-risk transfusion outcomes", () => {
    for (const id of ["ratify-os", "ratify-efs", "ratify-subtypes", "quazar-os", "quazar-rfs"]) expect(g.staleNotes("aml-" + id)).toEqual([]);
    expect(g.claims.get("aml-quazar-os")?.statement).toContain("0.69");
    expect(g.claims.get("aml-quazar-rfs")?.statement).toContain("0.65");
    expect(g.defeatersOn("aml-quazar-os").map(d => d.id)).not.toContain("aml-quazar-no-hazard-ratio");
    expect(g.bindings.get("mds-aza-001-os")).toMatchObject({ population: { cancer: "mds-higher-risk" }, endpoint: "overall-survival" });
    for (const id of ["commands", "medalist"]) expect(g.claims.get("mds-" + id + "-transfusions")?.situation.cancer).toBe("mds-lower-risk");
  });

  it("offers quotable historical evidence on both limited-stage cards and retains uncertainty about MRI", () => {
    // Exercise the real card compiler without registering a new tool or changing its questions.
    const compiled = compileDecisionModelToTool(g, sclc, {
      cancerId: "sclc", entityIds: ["sclc"], title: sclc.title, short: "SCLC", lede: sclc.title, icon: "compass",
      guideline: { label: "Aupérin", url: "https://pubmed.ncbi.nlm.nih.gov/10441603/" },
      questions: [{ id: "prior", icon: "clock", label: "Prior induction", options: [
        { value: "given", label: "Given", drugs: ["atezolizumab", "carboplatin", "etoposide"] }, { value: "none", label: "None" },
      ] }],
      unasked: distinguishingDimensions(sclc).map(dimension => ({ dimension, label: dimension, reason: "Only the evidence on each card is under test." })),
      toolQuestions: [], notes: [], links: [], asOf: "2026-12-11",
    });
    for (const id of ["sclc-limited-pci-with-mri", "sclc-limited-mri"]) {
      expect(compiled.cards.find(card => card.id === id)?.quotes[0].source.url).toContain("10441603");
      const o = option(id);
      expect([...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim)).toContain("sclc-auperin-os");
      expect(o.uncertainties).toContain("sclc-limited-pci-survival-gap");
    }
    expect(g.results.get("sclc-auperin-os")).toMatchObject({ pmid: "10441603", result: { measure: "risk-ratio", estimate: 0.84 } });
    expect(corpus.get("slotman-pci-es-sclc")).toMatchObject({ nct: "NCT00016211" });
    expect(corpus.get("takahashi-pci")).toMatchObject({ registrations: [{ registry: "UMIN", id: "UMIN000001755" }] });
  });

  it("separates single-agent withdrawal from maintenance and respects trial line and follow-up", () => {
    const relapse = option("sclc-lurbinectedin-relapse-evidence");
    expect([...relapse.argumentsFor, ...relapse.argumentsAgainst].some(a => a.claim.startsWith("sclc-atlantis"))).toBe(false);
    expect(against(relapse.id)).toContain("sclc-us-relapse-withdrawn");
    expect(g.defeatersOn("sclc-basket-response").map(d => d.id)).toContain("sclc-basket-us-withdrawal");
    for (const [id, b] of g.bindings) if (id.startsWith("sclc-dellphi301-")) expect(b.population).toMatchObject({ sclcPriorLines: ["two-or-more"] });
    for (const trial of ["impower", "caspian"]) {
      const id = "sclc-" + trial + "-os";
      expect(g.claims.get(id)?.evidence[0].result).toBe("sclc-" + trial + "-update-os");
      expect(g.claims.get(id)?.evidence.find(l => l.result === id)?.applicability.superseded).toBeTruthy();
    }
  });

  it("links each regulator to each slice, distinguishing withdrawal and continued approval", () => {
    for (const prefix of ["mcrc-", "aml-", "sclc-"]) {
      const docs = REGULATORY_RECORDS.filter(r => r.affectedClaims.some(c => c.startsWith(prefix)));
      expect(new Set(docs.map(r => r.authority))).toEqual(new Set(["FDA", "EMA", "NICE"]));
    }
    for (const [claim, status, record] of [
      ["sclc-us-relapse-withdrawn", "withdrawn", "fda-zepzelca-relapse-withdrawn-2026-09-30"],
      ["sclc-us-label-maintenance", "active-label", "fda-zepzelca-label-2026-09-30"],
    ]) {
      // Named, because records that share the FDA's withdrawals page also list this claim and sort before Zepzelca.
      const found = REGULATORY_RECORDS.find(r => r.id === record);
      expect(found).toMatchObject({ status, effectiveDate: "2026-09-30" });
      expect(found?.affectedClaims).toContain(claim);
    }
  });

  it("leaves no unsourced figures, uncited results, unanswered mandatory doubts or broken lineage", () => {
    const WAVE13B_RESULTS: readonly [string, string][] = [
      ["10441603", "sclc-auperin-os"],
      ["19230772", "mds-aza-001-os"],
      ["37133585", "mcrc-sunlight-neutropenia"],
      ["40215429", "mcrc-code-os"],
    ];
    for (const [pmid, resultId] of WAVE13B_RESULTS) {
      const row = (paperResults[pmid] ?? []).find(r => "id" in r && r.id === resultId);
      expect(row, `${pmid}:${resultId}`).toBeDefined();
      expect(unsourcedNumbers(PaperResultSchema.parse(row)), resultId).toEqual([]);
      expect(g.results.get(resultId)?.pmid).toBe(pmid);
      expect(g.bindings.has(resultId)).toBe(true);
      expect(claims.some(c => c.evidence.some(l => l.result === resultId))).toBe(true);
    }
    for (const c of claims) {
      const allowed = allowedNumbers(g, c);
      expect(statementNumbers(c.statement).filter(n => !allowed.has(String(n))), c.id).toEqual([]);
      expect(g.doubts(c).filter(d => !d.advisory && d.status === "open" &&
        c.evidence.find(l => l.result === d.on.result)?.inference.startsWith("randomized")), c.id).toEqual([]);
    }
    const variant = "Slices 36–38 regression test";
    const review = measureCheck("audit-contradictions", variant, () => auditContradictions(g, decisionModels, REGULATORY_RECORDS, corpus));
    expect(review.findings.filter(f => f.category === "dual-side-claim")).toEqual([]);
    const audit = measureCheck("trace-lineage", variant, () => auditLineage(g, decisionModels, DECISION_TOOLS, lineageCorpus(), { regulatory: REGULATORY_RECORDS }));
    expect(audit.broken).toEqual([]);
    expect(measureCheck("check-freshness-ratchet", variant, () => runFreshnessRatchet(g, corpus))).toMatchObject({ stale: 0, mixed: 0 });
  });
});
