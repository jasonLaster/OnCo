import { expect, it } from "vitest";
import { ClaimSchema, ResultBindingSchema } from "./argument-schema";
import { monarchECohort1Risk } from "./situation/breast";

const population = { cancer: "breast-cancer", axillaryNodes: ["1-3", "4-or-more"],
  monarchECohort1Risk: ["meets"], ki67: ["20-percent-or-more"] };

it.each([
  "disease-control",
  "stable-disease",
  "duration-of-response",
  "tumour-shrinkage",
  "prescreening-biomarker-positivity",
  "screening-entry",
  "cell-product-manufacture",
  "cell-engraftment",
  "cell-persistence",
  "time-to-peak-cells",
  "time-to-peak-cytokines",
  "consent-withdrawal",
  "withdrawal-or-loss-to-follow-up",
  "overall-survival",
])("preserves %s on both sides of a graph pair", endpoint => {
  const binding = ResultBindingSchema.parse({ result: "result", population, endpoint });
  const claim = ClaimSchema.parse({ id: "claim", statement: "Observed outcome", kind: "rate",
    situation: population, outcome: { endpoint } });
  expect(binding.population).toEqual(population);
  expect(claim.situation).toEqual(binding.population);
  expect(claim.outcome?.endpoint).toBe(endpoint);
  expect(binding.endpoint).toBe(endpoint);
});

it("keeps all three cohort 1 routes and leaves incomplete evidence unknown", () => {
  expect(monarchECohort1Risk("4-or-more")).toBe("meets");
  expect(monarchECohort1Risk("1-3", "3")).toBe("meets");
  expect(monarchECohort1Risk("1-3", "2", 50)).toBe("meets");
  expect(monarchECohort1Risk("1-3", "2", 49)).toBe("outside");
  expect(monarchECohort1Risk("none", "3", 60)).toBe("outside");
  expect(monarchECohort1Risk("1-3", "2")).toBeUndefined();
  expect(monarchECohort1Risk("1-3", undefined, 49)).toBeUndefined();
});
