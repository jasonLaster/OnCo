import { expect, it } from "vitest";
import { evidenceErrors, proportionErrors } from "./evidence-gates";

const group = { group: "Control", numerator: 0, denominator: 100, percent: 2 };
const row = {
  kind: "observed-proportion", endpoint: "Response", assessment: "Week 4",
  population: "All", groupBasis: "single-group",
  trust: "quoted", source: { section: "full-text", text: "0/100 (2%)", location: "Table 1" },
} as const;
const result = { ...row, groups: [group] };

it("screens zero counts with an unrounded strict floor and a small-sample allowance", () => {
  const check = (percent: number, denominator = 100) =>
    proportionErrors({ ...result, groups: [{ ...group, denominator, percent }] });
  expect(check(1.2)).toEqual([]);
  expect(check(1.201)[0]).toContain("F5.1");
  expect(check(5.6, 10)).toEqual([]);
  expect(check(5.61, 10)).toHaveLength(1);
});

it.each(["Kaplan–Meier", "KM", "competing-risk", "weighted", "adjusted", "model-based", "exposure rate", "per patient-year"])("skips %s estimates", endpoint => {
  expect(proportionErrors({ ...result, endpoint })).toEqual([]);
});

it("only exempts the adjudicated arm of a quoted result", () => {
  const sourceConflict = { location: "Table 1", text: "0/100 (2%)", note: "Control gives 0% versus 2%." };
  const groups = [group, { ...group, group: "Treatment", numerator: 10, percent: 12 }];
  const errors = proportionErrors({ ...result, groups, sourceConflict, groupBasis: "assigned-treatment" });
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain("Treatment");
  expect(proportionErrors({ ...result, sourceConflict, trust: "checked" })).toHaveLength(1);
});

it("checks only supporting results of effect claims", () => {
  const check = (kind: string, ids: string[]) => evidenceErrors({
    paperResults: { "1": [
      { ...result, id: "a", groups: [{ ...group, percent: 0 }] },
      { ...result, id: "b", groupBasis: "observed-outcome", groups: [{ ...group, percent: 0 }] },
      { ...result, id: "c", groupBasis: "assigned-treatment", groups: [{ ...group, percent: 0 }] },
    ] },
    graph: { cohortProtocols: [], slices: [["slice", { claims: [{
      id: "claim", kind, evidence: [...ids.map(result => ({ result, direction: "supports" })), { result: "c", direction: "disputes" }],
    }] }]] },
  });
  expect(check("effect", ["a", "b"])[0]).toContain("F4.2");
  expect(check("effect", ["a", "c"])).toEqual([]);
  expect(check("effect", [])).toEqual([]);
  expect(check("prognosis", ["b"])).toEqual([]);
});

it("recognizes a documented alternative count only for the retained fraction", () => {
  const sourceConflict = { location: "Table 2", text: "32 (43.8)", note: "Text gives 31 of 73. Retain text." };
  const groups = [{ ...group, numerator: 31, denominator: 73, percent: 43.8 }];
  expect(proportionErrors({ ...result, groups, sourceConflict, trust: "checked" })).toEqual([]);
  expect(proportionErrors({ ...result, groups, sourceConflict: { ...sourceConflict, note: "Other arm gives 30 of 73." } })).toHaveLength(1);
});

it("requires a named arm when both discrepancies have identical numbers", () => {
  const groups = [group, { ...group, group: "Treatment" }];
  const sourceConflict = { location: "Table 1", text: "0/100 (2%)", note: "Control gives 0% versus 2%." };
  const errors = proportionErrors({ ...result, groups, sourceConflict, groupBasis: "assigned-treatment" });
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain("Treatment");
});
