import { describe, expect, it } from "vitest";
import { ageBindsSome, assemble, excusesOrganLimit, gateFor, ownPapers, restOfPassage, type Item } from "./assemble";
import type { Input } from "./inputs";

const text = [
  "## Ages", "Minimum age: 2 Years; maximum age: 21 Years; sex: ALL",
  "## Eligibility criteria", "Inclusion Criteria:", "",
  "1. ECOG performance status 0 or 1", "",
  "2. HER2-positive disease", "",
  "9. Completed 9 weeks of chemotherapy.", "",
  "   * Patients with progression may also be considered.",
  "10. Tumour block available", "",
  "Exclusion Criteria:", "", "* Prior radiotherapy", "* Renal failure (creatinine twice normal)",
].join("\n");

const input = (paper?: string): Input => ({
  trialId: "t1", name: "T1", stratum: "registry-only", checkedOn: "2026-12-22",
  registry: { nct: "NCT00000001", type: "INTERVENTIONAL", allocation: "RANDOMIZED", minimumAge: "2 Years", maximumAge: "21 Years", arms: [], protocolPosted: false, text },
  ...(paper && { paper: { pmid: "1", kind: "abstract" as const, title: "T1", namesTrial: true, text: paper } }),
});
const read = (items: Omit<Item, "src">[], paper?: string) =>
  assemble(input(paper), { items: items.map(i => ({ ...i, src: "registry" as const })), pivotal: 0 }, "T1");

describe("trial spec gates", () => {
  it("keeps a quoted value and builds a spec with its quote", () => {
    const { spec, pivotal } = read([{ field: "biomarker", value: { marker: "HER2", requirement: "required-positive" }, quote: "HER2-positive disease" },
      { field: "fitness.ecogMax", value: 1, quote: "ECOG performance status 0 or 1" }]);
    expect(spec?.fitness).toEqual({ ageMin: 2, ageMax: 21, ecogMax: 1 });
    expect(spec?.sources.find(s => s.supports?.includes("fitness.ecogMax"))?.section).toBe("inclusion");
    expect(pivotal).toBe("biomarkerGates[0]");
  });

  it("drops what the source does not say", () => {
    const { dropped } = read([
      { field: "fitness.kpsMin", value: 70, quote: "Karnofsky 70 or more" },
      { field: "fitness.ecogMax", value: 2, quote: "ECOG performance status 0 or 1" },
      { field: "therapy", value: { agentOrClass: "radiotherapy", phase: "prior", rule: "required" }, quote: "Prior radiotherapy" },
    ]);
    expect(dropped.map(d => d.why)).toEqual(["quote is not verbatim in its source", "figure is not in the quote", "polarity against the registry list it stands in"]);
  });

  it("drops a rule whose list item qualifies it, sub-items included", () => {
    expect(restOfPassage(text, "Completed 9 weeks of chemotherapy.", "registry")).toContain("may also be considered");
    const { dropped } = read([{ field: "therapy", value: { agentOrClass: "chemotherapy", phase: "prior", rule: "required" }, quote: "Completed 9 weeks of chemotherapy." }]);
    expect(dropped[0].why).toBe("the rest of its passage qualifies it");
    expect(restOfPassage(text, "Tumour block available", "registry").trim()).toBe("10.");
  });

  it("keeps a rule with an exception as the quotation, not as a typed rule", () => {
    const quote = "Prior radiotherapy, except to bone";
    const { spec } = assemble(input(), { items: [{ field: "therapy", value: { agentOrClass: "radiotherapy", phase: "prior", rule: "excluded" }, quote, src: "registry" }] }, "T1");
    expect(spec?.therapyRules).toBeUndefined();
    const listed = input();
    listed.registry!.text = text.replace("* Prior radiotherapy", "* " + quote);
    expect(assemble(listed, { items: [{ field: "therapy", value: { agentOrClass: "radiotherapy", phase: "prior", rule: "excluded" }, quote, src: "registry" }] }, "T1")
      .spec?.diseaseGates?.otherCriteria).toContainEqual({ criterion: quote, requirement: "excluded" });
  });

  it("records no organ limit that the paper excuses", () => {
    const paper = "Patients were excluded for inadequate renal function, unless it was a result of the lymphoma.";
    expect(excusesOrganLimit(paper)).toBe(true);
    expect(excusesOrganLimit("The risk of heart failure cannot be removed.")).toBe(false);
    const { spec, gaps } = read([{ field: "criterion", value: "excluded", quote: "Renal failure (creatinine twice normal)" }], paper);
    expect(JSON.stringify(spec?.diseaseGates)).not.toContain("Renal failure");
    expect(gaps.join()).toContain("excuses an organ-function limit");
  });

  it("marks what code copied, and takes no criterion from the reader where code copied the lists", () => {
    const { values, spec } = read([{ field: "criterion", value: "required", quote: "HER2-positive disease" }, { field: "fitness.ecogMax", value: 1, quote: "ECOG performance status 0 or 1" }]);
    expect(values.filter(v => v.path === "fitness.ecogMax")).toEqual([expect.objectContaining({ code: true })]);
    expect(spec?.diseaseGates?.otherCriteria?.filter(c => c.criterion === "HER2-positive disease")).toHaveLength(1);
    expect(values.every(v => v.code)).toBe(true);
  });

  it("leaves no empty list where a gate dropped every typed rule", () => {
    const { spec, dropped } = read([{ field: "therapy", value: { agentOrClass: "radiotherapy", phase: "prior", rule: "excluded" }, quote: "Prior radio" }]);
    expect(dropped.map(d => d.why)).toContain("a therapy rule cut from a longer item");
    expect(spec?.therapyRules).toBeUndefined();
  });

  it("records no registry age that binds only some patients", () => {
    expect(ageBindsSome("Dose expansion: 2 years of age and above", "ageMax")).toBe(true);
    expect(ageBindsSome("Aged 18 years or older", "ageMin")).toBe(false);
  });

  it("makes a gate only from claims that rest on this trial's results alone", () => {
    const { spec, pivotal } = read([{ field: "biomarker", value: { marker: "HER2", requirement: "required-positive" }, quote: "HER2-positive disease" }]);
    const claims = [{ id: "own", evidence: [{ result: "r1" }] }, { id: "mixed", evidence: [{ result: "r1" }, { result: "other" }] }];
    expect(gateFor(spec!, pivotal, "T1", claims, new Set(["r1"])).gate?.claimIds).toEqual(["own"]);
    expect(gateFor(spec!, pivotal, "T1", claims, new Set(["none"])).gate).toBeUndefined();
  });
});

describe("arms and gate papers", () => {
  it("gives a comparator no role where no arm is experimental", () => {
    const i = input();
    i.registry!.arms = ["A", "B"].map(key => ({ key, label: key, type: "ACTIVE_COMPARATOR" }));
    expect(assemble(i, { items: [] }, "T1").spec?.arms).toBeUndefined();
  });
  it("counts a paper shared between trials only where the trial names it", () => {
    const papers = [{ id: "p", kind: "paper", pmid: "1", trials: ["a", "b"] }];
    expect(ownPapers({}, ["1"], papers)).toEqual([]);
    expect(ownPapers({ keyPapers: ["p"] }, ["1"], papers)).toEqual(["1"]);
  });
});
