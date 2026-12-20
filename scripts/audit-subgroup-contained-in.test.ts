import { describe, expect, it } from "vitest";
import {
  CONTAINED_IN_CATEGORIES, auditContainedIn, characteristicCoverage, classifyContainedIn, endpointCoverage, indexPaper,
  type CohortIndex, type RowLike,
} from "./audit-subgroup-contained-in";

/**
 * A small corpus with one example of each class: a trial cohort and its sub-cohort, a paper whose strata nest, a
 * registry paper whose subgroup sits inside a population the paper words, and the unresolved cases.
 */
const parents: Record<string, string[]> = { "kn-522-itt": [], "kn-522-pdl1": ["kn-522-itt"], "other-trial": [] };
const cohorts: CohortIndex = {
  has: id => id in parents,
  chain: id => {
    const out = [id];
    for (let i = 0; i < out.length; i++) for (const p of parents[out[i]] ?? []) if (!out.includes(p)) out.push(p);
    return out;
  },
  byDescription: new Map([["women in kyrgyzstan, 2003 to 2017", ["kg-women"]]]),
};
const sub = (definition: string, containedIn?: string) => ({ definition, ...(containedIn ? { containedIn } : {}) });

describe("classifyContainedIn", () => {
  const paper = indexPaper([
    { population: "Patients with PD-L1 CPS of 1 or more", subgroup: sub("PD-L1 CPS 1 or more") },
    { population: "Intention-to-treat population" },
    { population: "Women in Kyrgyzstan, 2003 to 2017, Jalal-Abad region", subgroup: sub("Jalal-Abad region") },
  ]);
  const read = (row: RowLike) => classifyContainedIn(row, paper, cohorts);

  it("verifies cohort ids against the reasoning cohorts and relates them to the row's own cohort", () => {
    expect(read({ cohort: "kn-522-itt", subgroup: sub("Age 65 or older", "kn-522-itt") })).toEqual({ category: "cohort-id", detail: "row-cohort", overlaps: [] });
    expect(read({ cohort: "kn-522-pdl1", subgroup: sub("CPS 10 or more", "kn-522-itt") }).detail).toBe("ancestor-of-row-cohort");
    expect(read({ cohort: "kn-522-itt", subgroup: sub("CPS 10 or more", "kn-522-pdl1") }).detail).toBe("descendant-of-row-cohort");
    expect(read({ cohort: "other-trial", subgroup: sub("CPS 10 or more", "kn-522-itt") }).detail).toBe("no-ancestry-path");
    expect(read({ cohort: "not-indexed", subgroup: sub("Age 65 or older", "kn-522-itt") }).detail).toBe("row-cohort-unregistered");
    expect(read({ subgroup: sub("CPS 10 or more", "kn-522-itt") }).detail).toBe("row-without-cohort");
  });

  it("finds a parent stratum among the same paper's subgroup definitions", () => {
    expect(read({ subgroup: sub("PD-L1 CPS 10 or more", "PD-L1 CPS 1 or more") })).toEqual({ category: "parent-subgroup", detail: "subgroup-definition", overlaps: [] });
    // Case and spacing do not matter.
    expect(read({ subgroup: sub("PD-L1 CPS 10 or more", "pd-l1  cps 1 or more") }).category).toBe("parent-subgroup");
  });

  it("finds population labels four ways", () => {
    expect(read({ subgroup: sub("Asia", "Patients with PD-L1 CPS of 1 or more") }).detail).toBe("paper-population");
    expect(read({ population: "Women in Kyrgyzstan, 2003 to 2017, Chui region", subgroup: sub("Chui region", "Women in Kyrgyzstan, 2003 to 2017") }).detail).toBe("own-population-prefix");
    expect(classifyContainedIn({ subgroup: sub("Chui region", "Women in Kyrgyzstan, 2003 to 2017") }, indexPaper([]), cohorts).detail).toBe("cohort-description");
    expect(read({ subgroup: sub("Asia", "KEYNOTE-355 ITT population") }).detail).toBe("generic-population");
  });

  it("requires a boundary after a population prefix and recognises standalone intention-to-treat", () => {
    expect(read({ population: "Participants aged 60", subgroup: sub("Women", "Participants aged 6") }).category).toBe("unresolved");
    expect(read({ subgroup: sub("Women", "intention-to-treat") }).detail).toBe("generic-population");
  });

  it("orders the classes and counts what a value would also have matched", () => {
    const both = indexPaper([{ population: "PD-L1 CPS 1 or more", subgroup: sub("PD-L1 CPS 1 or more") }, { subgroup: sub("CPS 10") }]);
    expect(classifyContainedIn({ subgroup: sub("CPS 10", "PD-L1 CPS 1 or more") }, both, cohorts)).toEqual({ category: "parent-subgroup", detail: "subgroup-definition", overlaps: ["population-label"] });
  });

  it("leaves unknown ids, self-references and unmatched text unresolved", () => {
    expect(read({ subgroup: sub("CPS 10", "p279-alcohol") })).toEqual({ category: "unresolved", detail: "unknown-cohort-id", overlaps: [] });
    // An id the paper's rows use as their cohort, which no reasoning slice registers, is named as such.
    const registered = indexPaper([{ cohort: "p279-alcohol", population: "Drinkers" }]);
    expect(classifyContainedIn({ cohort: "p279-alcohol", subgroup: sub("Heavy drinkers", "p279-alcohol") }, registered, cohorts).detail).toBe("unregistered-row-cohort");
    expect(read({ subgroup: sub("Jalal-Abad region", "Jalal-Abad region") }).detail).toBe("self-reference");
    expect(read({ subgroup: sub("CPS 10", "Patients from a different paper") }).detail).toBe("unmatched-text");
  });

  it("keeps blank entries and partial numeric prefixes unresolved", () => {
    expect(read({ population: "Patients aged 65 years", subgroup: sub("Women", "Patients aged 6") }).category).toBe("unresolved");
    const t = auditContainedIn({ "1": [{ subgroup: sub("Women", "  ") }] }, cohorts);
    expect(t.containedInRows).toBe(1);
    expect(t.byCategory.unresolved).toBe(1);
  });

  it("refuses a row without containedIn", () => {
    expect(() => read({ subgroup: sub("CPS 10") })).toThrow();
  });
});

describe("auditContainedIn", () => {
  it("tallies every class once per row and keeps examples", () => {
    const t = auditContainedIn({
      "1": [
        { cohort: "kn-522-itt", population: "All patients" },
        { cohort: "kn-522-itt", subgroup: sub("Age 65 or older", "kn-522-itt") },
        { subgroup: sub("Age 75 or older", "Age 65 or older") },
        { subgroup: sub("Asia", "All patients") },
      ],
      "2": [{ subgroup: sub("Men", "p2-unknown") }, { subgroup: sub("Women") }, { kind: "interaction" }],
      "3": [{ cohort: "p3-registry", subgroup: sub("Women", "p3-registry") }],
    }, cohorts, 1);
    expect(t).toMatchObject({ papers: 3, rows: 8, subgroupRows: 6, containedInRows: 5, papersWithContainedIn: 3, kebabCaseValues: 3 });
    expect(t.byCategory).toEqual({ "cohort-id": 1, "parent-subgroup": 1, "population-label": 1, unresolved: 2 });
    expect(t.byDetail["unregistered-row-cohort"]).toBe(1);
    expect(Object.values(t.byCategory).reduce((a, b) => a + b, 0)).toBe(t.containedInRows);
    expect(t.byDetail["unknown-cohort-id"]).toBe(1);
    expect(t.examples["row-cohort"]).toEqual([{ pmid: "1", containedIn: "kn-522-itt", definition: "Age 65 or older" }]);
    expect(Object.keys(t.byCategory)).toEqual([...CONTAINED_IN_CATEGORIES]);
  });
});

describe("review coverage", () => {
  const reviews = [
    {
      groups: {
        Married: { decision: "characteristic", characteristic: "other" },
        Total: { decision: "characteristic", characteristic: "other" },
        Contracted: { decision: "characteristic", characteristic: "other" },
        "PD-L1 positive": { decision: "characteristic", characteristic: "biomarker" },
        "Arm A": { decision: "arm" },
      },
      endpoints: {
        "Partial response": { decision: "none" },
        Age: { decision: "none" },
        "Deaths at home": { decision: "none" },
        "Overall survival": { decision: "canonical", canonical: "os" },
      },
    },
  ];

  it("measures the endpoints marked none before and after the new rows and baselines", () => {
    const e = endpointCoverage(reviews);
    expect(e.total).toBe(4);
    expect(e.before).toEqual({ none: 3, noneShareOfDecisions: 75 });
    expect(e.after).toMatchObject({ toCanonical: 1, toBaseline: 1, stillNone: 1, canonicalByCode: { pr: 1 }, baselineByCharacteristic: { age: 1 } });
    // The baseline row leaves the denominator: 1 of 3 endpoint decisions is still none.
    expect(e.after.noneShareOfDecisions).toBe(33.33);
    expect(e.after.noneReductionPercent).toBe(66.67);
    expect(e.residualThemes).toEqual({ "survival-mortality": 1 });
    expect(e.topStillNone).toEqual([{ label: "Deaths at home", count: 1 }]);
  });

  it("measures the characteristics marked other before and after the expanded kinds", () => {
    const c = characteristicCoverage(reviews);
    expect(c.characteristicDecisions).toBe(4);
    expect(c.before).toMatchObject({ other: 3, otherShare: 75 });
    expect(c.after).toMatchObject({ reassigned: 1, stillOther: 2, uninformative: 1, unclassified: 1, reassignedTo: { "demographics-social": 1 } });
    expect(c.after.byCharacteristic).toEqual({ biomarker: 1, "demographics-social": 1, other: 2 });
    expect(c.topStillOther.map(x => x.label)).toEqual(["Contracted", "Total"]);
  });
});
