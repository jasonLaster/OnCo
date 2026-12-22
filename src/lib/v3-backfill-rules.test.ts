import { describe, expect, it } from "vitest";
import { originFromDefinition } from "./v3-backfill-rules";
import { migratePaperV3 } from "./paper-result-v3-migrate";
import { PaperResultSchema } from "./paper-result";
import type { RuleFill } from "./v3-backfill-rules";

describe("originFromDefinition", () => {
  it.each([
    ["time from randomization to disease progression or death from any cause", "randomization"],
    ["Time from the date of surgery to recurrence", "surgery"],
    ["from the first dose of study drug until death", "start-of-treatment"],
    ["time from diagnosis to death", "diagnosis"],
    ["From treatment initiation to death", "start-of-treatment"],
  ])("reads %s", (text, origin) => expect(originFromDefinition(text)).toBe(origin));

  it.each([
    "time to death after randomization",
    "time from randomization or registration to death",
    "time from the start of neoadjuvant therapy to an event",
    "death from any cause",
    "death from colorectal cancer after diagnosis",
    "from the six-month landmark after randomization to death",
    "from the start of follow-up to death",
    "time from surgery to progression, or from randomization to death",
    "time from the end of treatment to relapse",
  ])("leaves %s open", text => expect(originFromDefinition(text)).toBeUndefined());
});

describe("rule fills on a migrated paper", () => {
  const row = (id: string, definition: string, endpoint = "Overall survival") => PaperResultSchema.parse({
    id, kind: "observed-proportion", endpoint, population: "Sample", cohort: "sample", groupBasis: "assigned-treatment",
    source: { section: "abstract", text: "Female sex. A 1/3, B 2/4." }, assessment: "End", analysis: "secondary",
    groups: [{ group: "A", numerator: 1, denominator: 3 }, { group: "B", numerator: 2, denominator: 4 }],
    subgroup: { definition, basis: "measured-characteristic" },
  });
  const run = (definition: string) => {
    const fills: RuleFill[] = [];
    const doc = migratePaperV3("11", [row("a", definition)], {}, undefined, undefined, undefined, f => fills.push(f));
    return { fills, family: Object.values(doc.subgroupFamilies)[0] };
  };

  it("dates a fixed trait to baseline without claiming allocation", () => {
    const { fills, family } = run("Female");
    expect(family.characteristic).toBe("sex");
    expect(family.timing).toMatchObject({ at: "baseline-clinical", formedAt: "unknown", basis: "inferred" });
    expect(fills).toEqual([expect.objectContaining({ target: "subgroupFamily", fields: ["timing.at"] })]);
  });

  it("leaves a later event open", () => {
    const { fills, family } = run("Age at recurrence 65 years or older");
    expect(family.timing.at).toBe("unknown");
    expect(fills).toEqual([]);
  });

  it.each(["Age 65 to 74 years", "Female cancer types with recommended screening", "Female, 20 to 60 g/day"])(
    "does not date %s", definition => expect(run(definition).fills).toEqual([]));
});
