import { expect, it } from "vitest";
import { PaperResultSchema } from "./paper-result";
import { PaperResultsV3Schema } from "./paper-result-v3";
import { migratePaperV3 } from "./paper-result-v3-migrate";
import { applyRefutationRules, type GateFill } from "./v3-refutation-rules";
import { verifyResults } from "../../scripts/migrate-paper-results-v3";

const row = (id: string, extra: object = {}) => PaperResultSchema.parse({
  id, kind: "observed-proportion", population: "Cohort adults", cohort: "adults",
  endpoint: "Response", groupBasis: "assigned-treatment", assessment: "End",
  groups: [{ group: "A", numerator: 1, denominator: 3 }, { group: "B", numerator: 2, denominator: 4 }],
  source: { section: "abstract", text: "A 1/3, B 2/4." }, ...extra,
});
const randomized = { comparisonContext: { comparatorKind: "concurrent-randomized" }, analysisSet: "intention-to-treat" };
const subgroup = { definition: "Male participants", basis: "measured-characteristic" };
const one = (extra: object) => migratePaperV3("11", [row("r", extra)]).results[0];

it("copies only an identical finding with an uncontested role and keeps the original recoverable", () => {
  const rows = [row("a", { analysis: "primary" }), row("b"), row("c", { subgroup })];
  const d = migratePaperV3("11", rows);
  expect(d.results[1]).toMatchObject({ analysisRole: "primary", derived: { roleFrom: "a" } });
  expect(d.results[2].analysisRole).toBeUndefined();
  verifyResults(rows, PaperResultsV3Schema.parse(d));
  expect(migratePaperV3("11", [...rows, row("d", { analysis: "secondary" })]).results[1].analysisRole).toBeUndefined();
});

it("requires a separate parent population and the exact subgroup suffix", () => {
  const child = row("b", { population: "Cohort adults, Male participants", subgroup });
  const d = migratePaperV3("11", [row("a"), child]);
  expect(d.results[1].reportedSubgroup?.parent).toEqual({ kind: "population", id: d.results[0].population });
  verifyResults([row("a"), child], d);
  expect(migratePaperV3("11", [child]).results[0].reportedSubgroup?.parent).toBeUndefined();
  expect(migratePaperV3("11", [row("a"), row("c", { population: "Cohort adults, Older participants", subgroup })])
    .results[1].reportedSubgroup?.parent).toBeUndefined();
});

it("separates randomized arms, post-assignment selection and ambiguous pretrial responders", () => {
  expect(one(randomized).derived?.formed?.at).toBe("at-randomization");
  expect(one({ ...randomized, analysisSet: "per-protocol" }).derived?.formed?.at).toBe("after-randomization");
  expect(one({ ...randomized, endpoint: "Duration of response" }).derived?.formed?.rule).toBe("response-duration");
  for (const definition of ["Responders to assigned treatment", "Alive at 6 months after randomization", "On treatment at 6 months after randomisation"])
    expect(one({ ...randomized, subgroup: { ...subgroup, definition } }).derived?.formed?.rule).toBe("late-group");
  expect(one({ ...randomized, subgroup: { ...subgroup, definition: "Responders" } }).derived?.formed).toBeUndefined();
  expect(one({ analysisSet: "per-protocol" }).derived?.formed).toBeUndefined();
});

it("requires a unique anchor and rejects a changed derived denominator on replay", () => {
  const raw = row("r", { context: { text: "Another 3 patients" }, analysisUnit: "patients" });
  const d = migratePaperV3("11", [raw]);
  const f = d.results[0].derived!;
  expect(f.groupN).toEqual([{ group: "b", n: 4, locator: "source", rule: "printed-size" }]);
  expect(f.countUnit?.unit).toBe("patients");
  f.groupN![0].n++;
  expect(() => verifyResults([raw], d)).toThrow(/derived/);
  expect(one({}).derived?.countUnit).toBeUndefined();
});

it("does not assume event-count counts events rather than affected patients", () => {
  const r = PaperResultSchema.parse({ id: "e", kind: "event-count", population: "Adults", endpoint: "Sepsis",
    groupBasis: "single-group", groups: [{ group: "A", events: 9 }], source: { section: "abstract", text: "Sepsis in 9 patients" } });
  expect(migratePaperV3("11", [r]).results[0].derived?.countUnit).toBeUndefined();
});

it("does not pair groups on a P for trend", () => {
  const r = PaperResultSchema.parse({ id: "x-trend", kind: "comparison-test", population: "Adults", groupBasis: "measured-characteristic",
    endpoint: "Incidence, P for trend", groups: ["Highest", "Lowest"], hypothesisTest: { pValue: 0.002 },
    source: { section: "abstract", text: "P for trend=0.002" } });
  expect(migratePaperV3("11", [r]).results[0].derived?.pComparison).toBeUndefined();
});

it("binds only named pairwise tests and preserves a reviewed same-as link", () => {
  const test = (groups: string[]) => PaperResultSchema.parse({ kind: "comparison-test", population: "Adults",
    groupBasis: "assigned-treatment", endpoint: "Response", groups, hypothesisTest: { pValue: 0.2 },
    source: { section: "abstract", text: "A vs B, P=0.2" } });
  const d = migratePaperV3("11", [test(["A", "B"]), test(["A", "B", "C"])]);
  expect(d.results[0].derived?.pComparison?.[0].groups).toEqual(["a", "b"]);
  expect(d.results[1].derived?.pComparison).toBeUndefined();
  d.groups.c.sameAs = "a";
  d.groups.a.arm = { name: "A", record: "paper", by: "name" };
  d.groups.a.drugIds = ["drug-a"];
  const fills: GateFill[] = [];
  applyRefutationRules(d, f => fills.push(f));
  expect(d.groups.c).toMatchObject({ sameAs: "a", linkedFrom: "a", drugIds: ["drug-a"], arm: { by: "review" } });
  applyRefutationRules(d, f => fills.push(f));
  expect(fills.map(f => f.rule)).toEqual(["reviewed-same-as"]);
});
