import { describe, expect, it } from "vitest";
import { codeCopy } from "./limits";
import { contradicts, narrows } from "./narrows";

const record = (inclusion: string, exclusion = "* Prior gene therapy") =>
  `Title: A trial\n## Eligibility criteria\nInclusion Criteria:\n\n${inclusion}\n\nExclusion Criteria:\n\n${exclusion}`;
const typed = (text: string) => Object.fromEntries(codeCopy(text).items.filter(i => i.field !== "criterion").map(i => [i.field, [i.value, i.exclusive]]));
const criteria = (text: string) => codeCopy(text).items.filter(i => i.field === "criterion").map(i => [i.value, i.quote]);

describe("codeCopy", () => {
  it("copies each item whole, under the list it stands in", () => {
    expect(criteria(record("* Measurable disease:\n\n  * by RECIST 1.1\n* Prior therapy is allowed", "* Active infection, except hepatitis B\n* Patients with treated metastases are eligible"))).toEqual([
      ["required", "Measurable disease: * by RECIST 1.1"], ["excluded", "Active infection, except hepatitis B"]]);
    expect(codeCopy(record("* Prior therapy is allowed")).left).toBe(1);
  });
  it("types a limit only when the item is that limit", () => {
    expect(typed(record("* ECOG performance status of 0 to 1 at screening\n* LVEF > 50% by echocardiogram\n* Creatinine clearance ≥ 60 mL/min (Cockcroft-Gault formula)", "* QTcF > 470 msec"))).toEqual({
      "fitness.ecogMax": [1, undefined], "cardiac.lvefMin": [50, true], "renal.minCrCl": [60, false], "cardiac.qtcFMaxMs": [{ male: 470, female: 470, exclusive: false }, undefined] });
    for (const item of ["ECOG 0-1, or 2 if caused by the tumour", "ECOG 0-1 for patients under 75", "Serum creatinine ≤ 1.5 x ULN or creatinine clearance ≥ 50 mL/min", "eGFR ≥ 50 mL/min"])
      expect(typed(record(`* ${item}`))).toEqual({});
  });
  it("types nothing when a second place speaks of the same thing", () => {
    expect(typed(record("* ECOG 0-1", "* ECOG 2 with liver metastases"))).toEqual({});
    expect(typed("Summary: ECOG 0-2 patients\n" + record("* ECOG 0-1"))).toEqual({});
  });
  it("leaves a record with cohorts, and what follows a sub-heading", () => {
    expect(codeCopy(record("* Cohort A: PD-L1 positive")).items).toEqual([]);
    expect(criteria(record("* Measurable disease\n\nSecond-line patients\n\n* Progression on platinum", ""))).toEqual([["required", "Measurable disease"]]);
  });
});

describe("narrower than the source", () => {
  it("copies no conditional or reversed item, and keeps an alternative with what it is the alternative to", () => {
    expect(criteria(record("* Creatinine within normal limits\n* Or GFR above 70\n* Tissue as much as possible", "* Women must have a negative test"))).toEqual([["required", "Creatinine within normal limits * Or GFR above 70"]]);
    expect(codeCopy(record("* Phase Ⅰb: measurable disease")).items).toEqual([]);
  });
  it("keeps a typed rule only when the whole item carries no condition", () => {
    const registry = "* Prior gene therapy\n* Any prior chemotherapy for the current cancer\n* Active CNS metastases.";
    expect(narrows("therapyRules", {}, "Prior gene therapy", registry)).toBeUndefined();
    expect(narrows("therapyRules", {}, "Any prior chemotherapy for the current cancer", registry)).toBeDefined();
    expect(narrows("therapyRules", {}, "Prior gene", registry)).toBeDefined();
    expect(narrows("cns.policy", "excluded", "Active CNS metastases.", registry)).toBeDefined();
    expect(narrows("cns.policy", "excluded", "Known brain metastases", registry)).toBeUndefined();
  });
});

describe("gates from the second unseen audit", () => {
  const at = (field: string, value: unknown, quote: string, extra: Partial<Parameters<typeof contradicts>[3]> = {}) =>
    contradicts(field, value, quote, { registry: `## Eligibility criteria\n${quote}`, paper: "", inInclusion: true, src: "registry", ...extra });
  it("leaves a stage basis the quote does not state, and a grade", () => {
    expect(at("stage", { basis: "pathologic" }, "Histologically confirmed Stage II-III breast cancer")).toBeDefined();
    expect(at("stage", { basis: "pathologic" }, "Pathologic stage II-III")).toBeUndefined();
    expect(at("stage", { basis: "clinical-or-pathologic" }, "WHO III-IV brain stem glioma")).toBeDefined();
  });
  it("leaves age lines, reversed exclusions, lost exceptions and strict bounds", () => {
    expect(at("criterion", "required", "Minimum age: 18 Years; maximum age: undefined; sex: ALL")).toBeDefined();
    expect(at("criterion", "excluded", "No toxicity above grade 2", { inInclusion: false })).toBeDefined();
    expect(at("fitness.kpsMin", 50, "KPS > 50%. NB: patients with paresis can be included.")).toBeDefined();
    expect(at("fitness.kpsMin", 40, "The Karnofsky score has to >40")).toBeDefined();
    expect(at("fitness.kpsMin", 70, "Karnofsky score of at least 70")).toBeUndefined();
    expect(at("cns.policy", "asymptomatic-allowed", "Known active CNS metastases")).toBeDefined();
    expect(at("therapy", { rule: "excluded" }, "Corticosteroids within 14 days before randomization")).toBeDefined();
    expect(at("biomarker", { requirement: "required-positive" }, "including the assessment of the loss of H3K27me3")).toBeDefined();
    expect(at("fitness.ecogMax", 2, "WHO performance score > 2", { inInclusion: false, paper: "a WHO performance status of 0 or 1" })).toBeDefined();
  });
  it("copies no note to the site, no item with an exception elsewhere and no basket's items", () => {
    expect(criteria(record("* Measurable disease", "* Grade two diarrhea or greater\n* Participants with grade two diarrhea are eligible if stool is clear\n* Follow up to the label"))).toEqual([["required", "Measurable disease"]]);
    expect(codeCopy(record("* Subjects with advanced solid tumors\n* Subjects with relapsed AML", "")).items).toEqual([]);
  });
  it("leaves what binds only a subgroup, and the routes of an either-or", () => {
    const kept = criteria(record("* Measurable disease\n* For Maintenance only: ECOG 0\n* NSCLC Participants who refused therapy\n* One of the following conditions:\n* T1c N0 M0; or\n* T2 N0 M0\n* Adequate organ function",
      "* Active infection\n\nExclusion Criteria Related to the Adjuvant Drug:\n\n* Grade 2 neuropathy"));
    expect(kept).toEqual([["required", "Measurable disease"], ["required", "Adequate organ function"], ["excluded", "Active infection"]]);
  });
});

describe("contradicts, from the wave 1 audit", () => {
  const source = { registry: "## Eligibility criteria\n* Not pregnant\n* Histologically confirmed lymphoma * No nodular subtype", paper: "", inInclusion: true, src: "registry" as const };
  it("refuses a negated line read as an exclusion and a histology list with a condition", () => {
    expect(contradicts("criterion", "excluded", "* Not pregnant", source)).toBeDefined();
    expect(contradicts("criterion", "required", "* Not pregnant", source)).toBeUndefined();
    expect(contradicts("histology", ["lymphoma"], "Histologically confirmed lymphoma * No nodular subtype", source)).toBeDefined();
  });
});

describe("wave 2 gates", () => {
  const source = { registry: "## Eligibility criteria\n", paper: "", inInclusion: false, src: "registry" as const };
  const refused = (field: string, value: unknown, quote: string) =>
    contradicts(field, value, quote, { ...source, registry: source.registry + quote });
  it("copies nothing where a line heads an arm, and no note or exception as a criterion", () => {
    expect(codeCopy("## Eligibility criteria\nTreatment Naïve Arm\n\nInclusion Criteria:\n\n* Measurable disease").items).toEqual([]);
    expect(criteria(record("* Measurable disease\n* Palliative radiotherapy is authorized\n* Performance status 50-100%*", "* Adequate lung function\n* Known allergy does not apply"))).toEqual([["required", "Measurable disease"]]);
  });
  it("refuses a brain-metastasis policy that binds only the symptomatic", () => {
    expect(refused("cns.policy", "treated-stable-only", "Clinically active brain metastases that are not stable after treatment")).toBeTruthy();
    expect(refused("cns.policy", "treated-stable-only", "Symptomatic or untreated brain metastases; treated ones must be stable")).toBeUndefined();
  });
  it("refuses a performance floor that depends on age, and a rule that drops its threshold", () => {
    expect(refused("fitness.ecogMax", 3, "Age 18-65 years (with ECOG Performance Status 0-3) or 66-70 (with ECOG Performance Status 0-2)")).toBeTruthy();
    expect(refused("therapy", { rule: "excluded" }, "More than one line of treatment")).toBeTruthy();
    expect(refused("therapy", { rule: "permitted" }, "No more than one line of chemotherapy")).toBeUndefined();
    expect(refused("biomarker", { requirement: "excluded" }, "Positive FIT result within the previous 6 months")).toBeTruthy();
  });
});

describe("third wave gates", () => {
  const registry = (lines: string) => `## Eligibility criteria\nInclusion Criteria:\n\n${lines}`;
  const copied = (lines: string) => codeCopy(registry(lines)).items.map(i => i.quote);
  it("leaves what stands under an unindented lead-in, up to a blank line", () => {
    expect(copied("* Patients with these conditions are allowed:\n* history of autoimmune disease\n* a permanent pacemaker\n\n* Measurable disease by RECIST 1.1"))
      .toEqual(["Measurable disease by RECIST 1.1"]);
    expect(copied("* Patients are not eligible with these:\n* active hepatitis B infection")).toContain("active hepatitis B infection");
  });
  it("leaves one row of a table by sex", () => {
    expect(copied("* 2 to < 6 years male: 0.8 female: 0.8")).toEqual([]);
  });
});
