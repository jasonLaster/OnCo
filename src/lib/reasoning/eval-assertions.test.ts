import { describe, expect, it } from "vitest";
import type { ArgumentGraph } from "./argument";
import type { evaluateDecision } from "./decision";
import { cohortOnlyProblems, priorHistoryProblems } from "./eval-assertions";

describe("cohort-only slices", () => {
  const cohort = { id: "c1", trial: "t1", population: { cancer: "breast-cancer", phase: ["adjuvant"] } };
  const graph = (c: object) => new Map([["c1", c]]) as unknown as ArgumentGraph["cohorts"];
  const slice = { cohorts: [cohort], claims: [], decisions: [] };

  it("accepts an inventory whose cohorts the graph holds, schema defaults included", () => {
    expect(cohortOnlyProblems(slice, graph({ ...cohort, overlapsWith: [] }))).toEqual([]);
  });

  it("rejects a missing slice, no cohorts, a cohort that differs, and any other content", () => {
    expect(cohortOnlyProblems(undefined, graph(cohort))).toHaveLength(1);
    expect(cohortOnlyProblems({ claims: [] }, graph(cohort))).toEqual(["registers no cohorts"]);
    expect(cohortOnlyProblems(slice, new Map())).toEqual(["cohort c1 does not match the graph"]);
    expect(cohortOnlyProblems(slice, graph({ ...cohort, population: { cancer: "breast-cancer", phase: ["adjuvant", "neoadjuvant"] } }))).toEqual(["cohort c1 does not match the graph"]);
    expect(cohortOnlyProblems({ ...slice, claims: [{ id: "x" }] }, graph(cohort))).toEqual(["claims is not empty"]);
  });
});

describe("prior history comparison", () => {
  type Options = ReturnType<typeof evaluateDecision>;
  const caveat = (ruleId: string, atom: object, reason = "r") => ({ ruleId, reason, atoms: [atom] });
  const prior = { atom: "treatment", agentOrClass: "chemotherapy", settings: ["prior"] };
  const age = { atom: "number", quantity: "age", unit: "years", min: 18 };
  const options = (trialCaveats: object[], extra: object = {}) => [{ id: "o", eligibility: "applies", setAsideDoubts: [], trialCaveats, ...extra }] as unknown as Options;
  const base = options([caveat("a", age)]);

  it("allows only an added caveat about prior treatment", () => {
    expect(priorHistoryProblems(base, options([caveat("a", age), caveat("b", prior)]))).toEqual({ changedFields: [], lostCaveats: [], unexplainedCaveats: [], addedCaveats: ["o/b"] });
  });

  it("reports a changed field, a lost or altered caveat, and an added caveat about something else", () => {
    expect(priorHistoryProblems(base, options([caveat("a", age)], { eligibility: "ineligible" })).changedFields).toEqual(["o.eligibility"]);
    expect(priorHistoryProblems(base, []).changedFields).toHaveLength(1);
    expect(priorHistoryProblems(base, options([])).lostCaveats).toEqual(["o/a"]);
    expect(priorHistoryProblems(base, options([caveat("a", age, "reworded")]))).toMatchObject({ lostCaveats: ["o/a"], unexplainedCaveats: ["o/a"] });
    expect(priorHistoryProblems(base, options([caveat("a", age), caveat("b", age)])).unexplainedCaveats).toEqual(["o/b"]);
    expect(priorHistoryProblems(base, options([caveat("a", age), caveat("b", { ...prior, settings: ["concurrent"] })])).unexplainedCaveats).toEqual(["o/b"]);
  });
});
