import { expect, it } from "vitest";
import { canonicalEndpoint } from "../canonical-endpoints";
import { ClaimSchema, ENDPOINT_FAMILY, ResultBindingSchema } from "./argument-schema";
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

it.each([
  ["all-cause-mortality", "death", "lower-is-better"],
  ["cancer-mortality", "death", "lower-is-better"],
  ["other-cause-mortality", "death", "lower-is-better"],
  ["distant-recurrence-free-survival", "event", "higher-is-better"],
  ["metastasis-free-survival", "event", "higher-is-better"],
  ["time-to-progression", "event", "higher-is-better"],
  ["time-to-first-subsequent-therapy", "event", "higher-is-better"],
  ["recurrence", "event", "lower-is-better"],
  ["cancer-incidence", "event", "lower-is-better"],
  ["local-control", "event", "higher-is-better"],
  ["psa-progression", "event", "lower-is-better"],
  ["time-to-psa-progression", "event", "higher-is-better"],
  ["clinical-benefit", "response", "higher-is-better"],
  ["best-overall-response", "response", "neutral"],
  ["partial-response", "response", "neutral"],
  ["progressive-disease", "response", "lower-is-better"],
  ["very-good-partial-response-or-better", "response", "higher-is-better"],
  ["major-molecular-response", "response", "higher-is-better"],
  ["ctdna-clearance", "response", "higher-is-better"],
  ["time-to-response", "response", "neutral"],
  ["transfusion-independence", "response", "higher-is-better"],
  ["spleen-volume-response", "response", "higher-is-better"],
  ["adverse-event-discontinuation", "harm", "lower-is-better"],
  ["dose-reduction", "harm", "lower-is-better"],
  ["treatment-duration", "care", "neutral"],
  ["relative-dose-intensity", "care", "neutral"],
] as const)("preserves the family and direction of %s", (endpoint, family, directionOfBenefit) => {
  const binding = ResultBindingSchema.parse({ result: "result", population, endpoint });
  const claim = ClaimSchema.parse({ id: "claim", statement: "Observed outcome", kind: "rate",
    situation: population, outcome: { endpoint } });
  expect(binding.endpoint).toBe(endpoint);
  expect(claim.outcome?.endpoint).toBe(endpoint);
  expect(ENDPOINT_FAMILY[endpoint]).toBe(family);
  expect(canonicalEndpoint(endpoint)).toMatchObject({ slug: endpoint, family, directionOfBenefit });
});
