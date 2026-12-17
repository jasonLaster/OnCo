import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

function check(rows: unknown[]) {
  const dir = mkdtempSync(join(tmpdir(), "onco-results-"));
  try {
    const file = join(dir, "batch.json");
    writeFileSync(file, JSON.stringify({ "123": rows }));
    return spawnSync(process.execPath, ["--import", "tsx", "scripts/reasoning/check-results.ts", file], { encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const one = {
  id: "case", cohort: "series", kind: "observed-proportion", groupBasis: "single-group",
  population: "Case report", endpoint: "Response", assessment: "At follow-up",
  groups: [{ group: "Case", numerator: 1, denominator: 1 }],
  source: { section: "full-text", text: "1 of 1" },
};

const timed = {
  cohort: "series", groupBasis: "single-group", population: "Participants", endpoint: "Survival",
  timeOrigin: "diagnosis", source: { section: "full-text", text: "12 participants, 6 months, 50% at 8 months." },
};
const median = { ...timed, id: "median", kind: "median-time-to-event", unit: "months", groups: [{ group: "All", median: 6 }] };
const ratio = {
  ...timed, id: "hr", kind: "relative-effect", measure: "hazard-ratio", groupBasis: "assigned-treatment",
  group: "A", referenceGroup: "B", estimate: 2, confidenceInterval: { lower: 1, upper: 3 },
  source: { section: "full-text", text: "12 participants, 2 (1-3)" },
};

it("warns by batch, PMID, index and ID for TTE gaps without failing the batch", () => {
  const result = check([
    median,
    { ...timed, id: "landmark", kind: "landmark-rate", timeOrigin: "not-stated",
      landmark: { value: 8, unit: "months" }, groups: [{ group: "All", percent: 50, n: 12 }] },
    { ...timed, id: "restricted", kind: "restricted-mean-time", timeOrigin: "not-stated",
      restriction: { value: 8, unit: "months" }, groups: [{ group: "All", mean: 6 }] },
    ratio,
  ]);
  expect(result).toMatchObject({ status: 0, stdout: "ok: 4 results\n" });
  expect(result.stderr).toContain("WARNING: 4 time-to-event");
  expect(result.stderr).toContain("gates.test.ts enforces strict corpus-wide ratchets");
  expect(result.stderr).toContain("batch.json 123[0] median: missing structured n\n");
  expect(result.stderr).toContain("batch.json 123[1] landmark: timeOrigin=not-stated\n");
  expect(result.stderr).toContain("batch.json 123[2] restricted: missing structured n, timeOrigin=not-stated\n");
  expect(result.stderr).toContain("batch.json 123[3] hr: missing structured n\n");
});

it("accepts structured TTE sizes and skips non-hazard ratios and untimed rows", () => {
  expect(check([
    { ...median, groups: [{ ...median.groups[0], n: 12 }] },
    { ...ratio, nAnalysed: 12 },
    { ...ratio, id: "odds", measure: "odds-ratio", timeOrigin: "not-stated" },
    one,
  ])).toMatchObject({ status: 0, stderr: "" });
});

it("still fails an omitted timeOrigin and locates a row without an ID", () => {
  const result = check([{ ...median, id: undefined, timeOrigin: undefined }]);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("timed result without timeOrigin");
  expect(result.stderr).toContain("batch.json 123[0]: missing structured n");
});

it("accepts one of one as counts and accepts a percentage only when sourced", () => {
  const result = check([one, { ...one, id: "printed", kind: "reported-percentage",
    groups: [{ ...one.groups[0], percent: 100 }], source: { ...one.source, text: "1 of 1 (100%)" },
    followUp: { statistic: "median", value: 8, unit: "months" }, context: { text: "Median follow-up 8 months." } }]);
  expect(result.stdout).toContain("ok: 2 results");
  expect(result.status).toBe(0);
});

it("explains counts, perUnit and followUp while refusing unsourced numbers including unchecked headers", () => {
  const result = check([
    { ...one, kind: "reported-percentage" },
    { ...one, id: "unprinted", kind: "reported-percentage", groups: [{ ...one.groups[0], percent: 100 }] },
    { ...one, id: "follow", followUp: { statistic: "median", value: 8, unit: "months" }, source: { ...one.source, tableHeader: "8 months" } },
    { id: "ratio", cohort: "series", kind: "relative-effect", endpoint: "Response", population: "Study",
      groupBasis: "measured-characteristic", measure: "odds-ratio", estimate: 2, group: "A", referenceGroup: "B",
      perUnit: "one point", confidenceInterval: { lower: 1, upper: 3 }, source: { section: "full-text", text: "2 (1-3)" } },
  ]);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("use observed-proportion");
  expect(result.stdout).toContain("numbers not in source text: 100. Quote the printed 100%");
  expect(result.stdout).toContain("8. Quote followUp figures in source.text or context.text");
  expect(result.stdout).toContain("perUnit and omit both group fields");
  expect(result.stdout).toContain("4 problem(s)");
});

it("keeps the Methods context and grounds both comparison denominators in a separate heading", () => {
  const comparison = {
    id: "by-arm", cohort: "trial", kind: "comparison-test", groupBasis: "assigned-treatment",
    population: "Participants", endpoint: "Response", groups: ["A", "B"],
    groupSizes: [{ group: "A", n: 12 }, { group: "B", n: 15 }],
    hypothesisTest: { pValue: 0.04 }, followUp: { statistic: "median", value: 8, unit: "months" },
    source: { section: "full-text", text: "Response differed (P = .04)." },
    context: { text: "Median follow-up 8 months." },
  };
  const contextHeader = { location: "Table 1", text: "A (n=12) | B (n=15)" };
  expect(check([{ ...comparison, contextHeader }]).status).toBe(0);
  const failed = check([comparison, { ...comparison, id: "wrong", contextHeader: { ...contextHeader, text: "A (n=120) | B (n=15)" } }]);
  expect(failed.status).toBe(1);
  expect(failed.stdout).toContain("numbers not in source text: 12, 15.");
  expect(failed.stdout).toContain("numbers not in source text: 12.");
});

function safety(text: string, index: number) {
  return { ...one, id: "safety-" + index, endpoint: "Tolerability", endpointType: "safety",
    groups: [{ group: "Treated", numerator: 0, denominator: 15 }],
    source: { ...one.source, text }, context: { text: "15 participants received treatment." } };
}

it("accepts explicit absence of safety events with an independently sourced denominator", () => {
  const rows = [
    "Injections were well tolerated, with no infusion site reaction higher than grade 1 reported.",
    "No adverse events related to the study drug were observed.",
    "No serious adverse events occurred.",
    "No treatment-related adverse events occurred.",
    "No infusion-site reactions occurred.",
    "No infusion reaction was reported.",
    "No dose-limiting toxicity was observed.",
    "No grade 3 toxicity was observed.",
    "No deaths occurred.",
    "No drug-related deaths occurred.",
  ].map(safety);
  expect(check(rows).stdout).toContain(`ok: ${rows.length} results`);
});

it("does not infer zero from unrelated negatives or infer the denominator from a safety phrase", () => {
  const rows = [
    "No increase in adverse events occurred.",
    "No significant difference in toxicity was observed.",
    "No data on deaths were available.",
    "No infusion was given.",
    "No adverse event data were collected.",
    "No toxicity assessments were performed.",
    "No toxicity was assessed.",
    "No deathslope was reported.",
  ].map(safety);
  const result = check([...rows, { ...safety("No serious adverse events occurred.", rows.length), context: undefined }]);
  expect(result.stdout.match(/numbers not in source text: 0\./g)).toHaveLength(rows.length);
  expect(result.stdout).toContain("numbers not in source text: 15.");
});

function rate(text: string, index: number) {
  return { id: "rate-" + index, cohort: "series", kind: "incidence-rate", groupBasis: "single-group",
    population: "Children", endpoint: "Incidence", perPersonYears: 1000000,
    groups: [{ group: "All", rate: 12 }], source: { ...one.source, text } };
}

it("reads per million in words only as a rate denominator", () => {
  const rows = ["12 per million children", "12 PER MILLION person-years"].map(rate);
  expect(check(rows).stdout).toContain("ok: 2 results");
  const other = ["12 million children", "12 per millionth", "12 per 100,000", "12 upper million"].map(rate);
  const result = check([...other, { ...rate("12 per million", other.length), groups: [{ group: "All", rate: 12, events: 1000000 }] }]);
  expect(result.stdout.match(/numbers not in source text: 1000000\./g)).toHaveLength(other.length + 1);
});

it("reads ASCII grouping spaces only in explicit rate scales", () => {
  const rows = [
    { ...rate("12 per 100 000 person-years", 0), perPersonYears: 100000 },
    rate("12 PER 1 000 000 children", 1),
    { ...rate("12", 2), perPersonYears: 100000, contextHeader: { location: "Table 1", text: "Rate per 100 000" } },
  ];
  expect(check(rows).stdout).toContain("ok: 3 results");
});

it("does not join cells, excerpts or partial denominators or infer an event count from a rate scale", () => {
  const rows = ["12 100 000", "12 upper 100 000", "12 per 100 | 000", "12 per 100 0000",
    "12 per 100 000.5", "12 per 100 000 000"].map((text, i) => ({ ...rate(text, i), perPersonYears: 100000 }));
  const result = check([...rows,
    { ...rate("12 per 100", rows.length), perPersonYears: 100000, context: { text: "000" } },
    { ...rate("12 per 1 000 000", rows.length + 1), groups: [{ group: "All", rate: 12, events: 1000000 }] },
  ]);
  expect(result.stdout.match(/numbers not in source text: 100000\./g)).toHaveLength(rows.length + 1);
  expect(result.stdout).toContain("numbers not in source text: 1000000.");
});

it("keeps adjacent numbers separate in prose and table cells", () => {
  const rows = ["19 346 of 600,000", "19 | 346 | 600,000"].map((text, index) => ({
    ...one, id: "separate-" + index, groups: [{ group: "All", numerator: 19346, denominator: 600000 }],
    source: { ...one.source, text },
  }));
  expect(check(rows).stdout.match(/numbers not in source text: 19346\./g)).toHaveLength(2);
});
