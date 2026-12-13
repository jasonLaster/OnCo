import { describe, expect, it } from "vitest";
import { argumentData, argumentGraph } from "@/data/reasoning";
import { pilotPublications } from "@/data/reasoning/cohort-pilot";
import { ArgumentGraph } from "./argument";
import { baselineErrors, compileDepth, coverage, lookupLevels, type Publication } from "./cohort-depth";

const original = argumentGraph();
const shadow = new ArgumentGraph(argumentData, original.results, { publications: pilotPublications });
const paper = (id: string) => structuredClone(pilotPublications.find(p => p.pmid === id)!);
const compile = (p: Publication) => compileDepth(original, [p]);

describe("analysis-specific inference", () => {
  it("separates PAM50 from FOXC1 even with a common trial and endpoint", () => {
    const result = "geicam-ciboma-pam50-drfs-hr-basal";
    expect(shadow.interactionTestsFor(result)).toEqual(["geicam-ciboma-pam50-drfs-interaction"]);
    expect(shadow.interactionTestsFor("p141-rx-under50-hr")).toEqual(["p141-rx-age-test"]);
  });
  it("never borrows a test for a migrated family, including observational analyses", () => {
    const p = paper("34914339");
    p.rows = p.rows.filter(r => r.id !== "menopause-test");
    expect(compile(p).get("p141-rx-pre-idfs")).toEqual([]);
    expect(shadow.analysisLinks.get("ma-henan-dfs-capecitabine-stage-iii")).toEqual([]);
  });
  it("rejects a test before matching applied to a selected analysis or a different denominator", () => {
    const p = paper("34914339");
    p.analyses.push({ ...p.analyses[0], id: "matched", selection: "matched" });
    p.families.push({ ...p.families[0], id: "matched-menopause", analysis: "matched", levels: [{ id: "selected", definition: "Selected" }] });
    const r = p.rows[0];
    if (r.kind !== "estimate") throw Error("fixture");
    r.analysis = "matched";
    r.levels = ["selected"];
    expect(() => compile(p)).toThrow(/target/);
    const q = paper("34914339");
    q.analyses[0].cohort = "p141-rx-pre";
    expect(() => compile(q)).toThrow(/cohort/);
  });
  it("rejects arm swaps, incompatible timing and an interaction on a continuous score applied to categories", () => {
    const p = paper("38369015");
    p.analyses[0].arms.reverse();
    expect(() => compile(p)).toThrow(/contrast/);
    p.analyses[0].arms.reverse();
    p.families[0].timing.at = "baseline-clinical";
    expect(() => compile(p)).toThrow(/timing/);
    const q = paper("34914339");
    const t = q.rows.find(r => r.id === "continuous-test")!;
    if (t.kind === "test") t.levels = ["low","high"];
    expect(() => compile(q)).toThrow(/interaction/);
  });
  it("retrieves direct joint estimates only and leaves unknown factors unknown", () => {
    const p = paper("29590544");
    expect(lookupLevels(p, "duration", ["capox", "low-risk"]).direct.map(r => r.result)).toEqual(["idea-dfs-hr-low-risk-capox-2018"]);
    expect(lookupLevels(p, "duration", ["folfox", "low-risk"]).state).toBe("marginal-only");
    const r = p.rows.find(r => r.kind === "estimate" && r.jointRegion)!;
    if (r.kind === "estimate") delete r.jointRegion;
    expect(() => compile(p)).toThrow(/joint/);
    expect(lookupLevels(paper("40250161"), "dfs", ["stage-iii","her2-low"]).state).toBe("marginal-only");
    expect(lookupLevels(paper("40250161"), "dfs", ["brca"]).state).toBe("unknown");
  });
  it("cannot relabel a CAPOX source as a FOLFOX intersection or swap baseline denominators into survival", () => {
    const p = paper("29590544");
    const joint = p.rows.find(r => r.kind === "estimate" && r.jointRegion)!;
    joint.levels = ["low-risk", "folfox"];
    expect(() => compile(p)).toThrow(/source labels/);
    const rx = paper("34914339");
    const pre = rx.rows[0];
    if (pre.kind === "estimate") pre.denominators![0].n = 834;
    expect(() => compile(rx)).toThrow(/denominator sum/);
  });
  it("keeps overlapping thresholds out of mutually exclusive sums", () => {
    const b = paper("34914339").baselines[0];
    expect(baselineErrors(b)).toEqual([]);
    b.missing++;
    b.levels[0].n++;
    expect(baselineErrors(b)).toEqual(expect.arrayContaining(["measured + missing","partition","percentage"]));
    b.partition = "nested";
    expect(baselineErrors(b)).not.toContain("partition");
    expect(lookupLevels(paper("35857659"), "pfs", ["cps1"]).direct).toHaveLength(1);
  });
  it("counts pending estimates, tracks conflicts and distinguishes no tests from zero recall", () => {
    const p = paper("34914339");
    expect(coverage(p).tests).toEqual({ eligible: 5, found: 5, recall: 1 });
    expect(coverage(p).estimates).toMatchObject({ eligible: 4, found: 3 });
    p.baselines[0].conflict = "Review source";
    expect(coverage(p).conflicts).toBe(1);
    const en = paper("39908431");
    expect(coverage(en).tests.recall).toBeNull();
    expect(coverage(en).denominators.found).toBe(4);
    expect(en.rows.every(r => !original.bindings.has(r.result!))).toBe(true);
  });
});
