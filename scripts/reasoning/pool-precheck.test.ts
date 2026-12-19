import { expect, it, vi } from "vitest";
import { PaperResultSchema } from "@/lib/paper-result";
import { ArgumentGraph, ClaimSchema, type ClaimInput } from "@/lib/reasoning/argument";
import { poolFindings, ratioReview, unreadableNotes } from "./gate-diagnostics";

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

it("finds claims resting only on superseded results, from either the older or the replacing PMID", () => {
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
      ["unrelated", { pmid: "300", result: cut() }],
    ]));

  const stale = [{ claim: "old-claim", result: "early", supersededBy: "later" }];
  expect(poolFindings(g, [], new Set(["200"])).superseded).toEqual(stale);
  // A pool can add the interim report after the final one is already recorded.
  expect(poolFindings(g, [], new Set(["100"])).superseded).toEqual(stale);
  expect(poolFindings(g, [], new Set(["300"])).superseded).toEqual([]);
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

const ratio = (estimate: number, fields = {}, pmid = "123") => ({ pmid, result: PaperResultSchema.parse({
  kind: "relative-effect", cohort: "trial", groupBasis: "assigned-treatment", population: "Study",
  endpoint: "Control", measure: "hazard-ratio", group: "A", referenceGroup: "B", estimate,
  confidenceInterval: { lower: 0.42, upper: 1.40 }, source: { section: "full-text", text: "Trial result" }, ...fields,
}) });

it("prompts only when every comparable main estimate falls outside the adjusted or sensitivity interval", () => {
  const results = new Map([
    ["main", ratio(0.19)], ["adjusted", ratio(0.76, { adjustment: "adjusted" })],
    ["model", ratio(0.77, { endpointDefinition: "Sensitivity analysis" })],
    ["interaction", ratio(0.78, { adjustment: "adjusted" })],
    ["other", ratio(0.78, { adjustment: "adjusted" }, "456")],
  ]);
  const review = () => ratioReview(results, new Set(["123"]));
  expect(review().flagged.map(r => r.id)).toEqual(["adjusted", "model"]);
  results.set("alt", ratio(0.42));
  expect(review().flagged).toEqual([]);
  results.set("alt", ratio(1.40));
  expect(review().flagged).toEqual([]);
});

it("keeps papers, populations, cohorts, groups, subgroups, endpoints and measures separate", () => {
  const results = new Map([
    ["main", ratio(0.19)], ["another-paper", ratio(0.19, {}, "456")],
    ["adjusted", ratio(0.76, { adjustment: "adjusted" }, "789")],
  ]);
  for (const [i, fields] of [
    { groupBasis: "measured-characteristic" }, { population: "Other" }, { cohort: "other" },
    { group: "C" }, { referenceGroup: "D" }, { subgroup: { definition: "Older", basis: "measured-characteristic" } },
    { endpoint: "Survival" }, { measure: "odds-ratio" }, { endpointDefinition: "Treatment interaction with stage" },
  ].entries()) results.set("adjusted-" + i, ratio(0.76, fields));
  expect(ratioReview(results, new Set(["123", "456", "789"])).comparable).toEqual([]);
});

it("lists sentences saying a source could not be read, not other uses of the words or quotations", () => {
  const listed = [
    "Table 1 and Figures 3 and 4 are image-only in the PubMed Central XML.",
    "The supplementary PDF could not be retrieved from Europe PMC (HTTP 502/503).",
    "Supplementary Tables 1 to 2 were not linked in the XML.",
    "Modified analysis rates appear in Figure 2E and 2F only.",
  ];
  const ordinary = [
    "Figure 2 shows survival by arm.",
    "eTable 3 adjusts for treatment duration, so those hazard ratios cannot be read as pure randomised effects.",
  ];
  const record = { id: "paper", limitations: [[...listed, ...ordinary].join(" ")], source: { text: listed[0] } };
  expect(unreadableNotes([record, record, { ...record, id: "claim" }]))
    .toEqual(listed.map(sentence => ({ sentence, ids: ["paper", "claim"] })));
});
