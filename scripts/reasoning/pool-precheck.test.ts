import { expect, it, vi } from "vitest";
import { PaperResultSchema } from "@/lib/paper-result";
import { ArgumentGraph, ClaimSchema } from "@/lib/reasoning/argument";
import { poolFindings } from "./gate-diagnostics";

it("finds an uncited pool result on older claims and decisions, and checks only matching numbers and notes", () => {
  const result = PaperResultSchema.parse({
    kind: "observed-proportion", groupBasis: "single-group", population: "Study", endpoint: "Survival",
    assessment: "At follow-up", groups: [{ group: "A", numerator: 3, denominator: 12 }],
    source: { section: "abstract", text: "3 of 12 survived." },
  });
  const claim = ClaimSchema.parse({
    id: "survival", kind: "effect", statement: "3 of 19 survived.", situation: { cancer: "test" },
    evidence: [{ result: "pool", direction: "supports", inference: "randomized-comparison" }],
  });
  const g = new ArgumentGraph({ claims: [claim], cohorts: [], bindings: [], consumers: [], defeaters: [] },
    new Map([["pool", { pmid: "123", result }]]));
  const gap = { claim: "old", cited: "other", stratum: "pool", trials: [], interval: { lower: 0.5, upper: 2 } };
  const decision = { model: "m", option: "o", claim: "old", endpoint: "response", survivalClaims: ["survival"] };
  const note = { claim: "survival", line: "pool", key: "analysis" };
  vi.spyOn(g, "citeClosure").mockReturnValue([gap, { ...gap, stratum: "unrelated" }]);
  vi.spyOn(g, "surrogateClosure").mockReturnValue([decision, { ...decision, survivalClaims: ["unrelated"] }]);
  vi.spyOn(g, "staleNotes").mockReturnValue([note, { ...note, line: "unrelated" }]);

  expect(poolFindings(g, [], new Set(["123"]))).toMatchObject({
    strata: [gap], numbers: ["survival: 19"], surrogates: [decision], stale: [note],
  });
  expect(poolFindings(g, [], new Set(["456"]))).toMatchObject({ strata: [], numbers: [], surrogates: [], stale: [] });
});
