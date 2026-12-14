import { expect, it } from "vitest";
import { describeKind } from "./pool-kit";

it("distinguishes required schema fields and stricter batch checks", () => {
  const ratio = describeKind("relative-effect");
  expect(ratio).toContain("measure hazard-ratio|odds-ratio|risk-ratio|rate-ratio");
  expect(ratio).toContain("effectTime?");
  expect(ratio).toContain("Supply id and cohort");
  expect(describeKind("correlation")).not.toContain("Supply id");
});

it("returns only the requested input shape and refuses invented fields", () => {
  expect(describeKind("relative-effect", "effectTime")).toContain('"until"');
  expect(() => describeKind("correlation", "id")).toThrow("no field");
  expect(() => describeKind("correlation", "constructor")).toThrow("no field");
  expect(() => describeKind("survival")).toThrow("Choose a kind");
});
