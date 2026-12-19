import { expect, it, vi } from "vitest";
import { PaperResultSchema } from "@/lib/paper-result";
import { ArgumentGraph, ClaimSchema, type ClaimInput } from "@/lib/reasoning/argument";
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

const cut = (supersedes?: string) => PaperResultSchema.parse({
  kind: "observed-proportion", groupBasis: "measured-characteristic", population: "Study", endpoint: "Survival",
  assessment: "At follow-up", groups: [{ group: "A", numerator: 3, denominator: 12 }, { group: "B", numerator: 4, denominator: 12 }],
  source: { section: "abstract", text: "3 of 12 and 4 of 12 survived." }, supersedes,
});

const support = (result: string) => ({ result, direction: "supports", inference: "randomized-comparison" } as const);
const effect = (id: string, evidence: ClaimInput["evidence"]) => ClaimSchema.parse({
  id, kind: "effect", statement: "Survival differed.", situation: { cancer: "test" }, evidence,
});

it("finds older claims by the replacing PMID only when all supporting results are superseded", () => {
  const claims = [
    effect("old-claim", [support("early"), { ...support("other"), direction: "disputes" }]),
    effect("updated", [support("early"), support("later")]),
    effect("no-support", [{ ...support("early"), direction: "disputes" }]),
  ];
  const g = new ArgumentGraph({ claims, cohorts: [], bindings: [], consumers: [], defeaters: [] },
    new Map([
      ["early", { pmid: "100", result: cut() }],
      ["other", { pmid: "100", result: cut() }],
      ["later", { pmid: "200", result: cut("early") }],
    ]));

  expect(poolFindings(g, [], new Set(["200"])).superseded).toEqual([
    { claim: "old-claim", result: "early", supersededBy: "later" },
  ]);
  expect(poolFindings(g, [], new Set(["100"])).superseded).toEqual([]);
});

it("lists unanswered randomized doubts only on the requested lines", () => {
  const claims = [
    effect("open", [support("pool"), { ...support("other"), inference: "randomized-subgroup" }]),
    effect("answered", [{ ...support("pool"), applicability: { confounded: "Measured groups can differ." } }]),
    effect("observational", [{ ...support("pool"), inference: "observational-comparison" }]),
  ];
  const g = new ArgumentGraph({ claims, cohorts: [], bindings: [], consumers: [], defeaters: [] },
    new Map([["pool", { pmid: "100", result: cut() }], ["other", { pmid: "200", result: cut() }]]));

  expect(poolFindings(g, [], new Set(["100"])).doubts).toEqual(["open/pool/confounded"]);
  expect(poolFindings(g, [], new Set(["200"])).doubts).toEqual(["open/other/confounded"]);
  expect(poolFindings(g, [], new Set(["300"])).doubts).toEqual([]);
});
