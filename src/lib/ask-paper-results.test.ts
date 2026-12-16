import { describe, expect, it } from "vitest";
import { answerText, composeAnswer, recordFromEntity, retrieveIds } from "./ask";
import { composeTemplated, type AskEntityRecord } from "./ask-compose";
import type { PaperResult } from "./paper-result";

const source = { section: "full-text", text: "Synthetic table." } as const;
const conflict = (note: string) => ({ note, location: "Abstract", text: "Different reading." });
const base = { population: "Regional registry", groupBasis: "single-group", source } as const;
const percent = (endpoint: string, group: string, value: number): Extract<PaperResult, { kind: "reported-percentage" }> =>
  ({ ...base, kind: "reported-percentage", endpoint, assessment: "At entry", groups: [{ group, percent: value }] });
const paper = (rows: PaperResult[], tldr = ""): AskEntityRecord => ({
  entity: { id: "report", kind: "paper", paperType: "cohort", name: "Registry report", tldr, summary: "", reportedResults: rows },
  route: "/papers/report/", neighbours: {},
});
const extract = (question: string, rows: PaperResult[], tldr = "") => {
  const r = paper(rows, tldr);
  return answerText(composeAnswer(question, [recordFromEntity(r.entity, r.route)], { maxSentences: 1 }));
};
const compose = (question: string, primary: AskEntityRecord, retrieved: AskEntityRecord[] = []) =>
  composeTemplated({ question, primary, retrieved, intent: "results", primaryStrong: true,
    related: [], secondary: [], alternates: [], resolvedNotes: [], lookup: () => undefined });

describe("observational questions on reviewed rows", () => {
  it("keeps the requested screening accuracy beside uptake even when the trial selector could match a percentage", () => {
    const a = compose("How sensitive was screening and what was the uptake rate?", paper([
      percent("Screening uptake", "Invited", 72),
      { ...base, kind: "diagnostic-accuracy", test: "Screening", referenceStandard: "Biopsy",
        measures: [{ measure: "sensitivity", percent: 90, numerator: 18, denominator: 20 }] },
    ]));
    expect(answerText(a)).toContain("Invited, 72%");
    expect(answerText(a)).toContain("against Biopsy: sensitivity 90% (18 of 20)");
  });

  it("pairs prevalence with adjusted odds and keeps the reference group and P bound", () => {
    const a = extract("What was the prevalence of delayed diagnosis and the adjusted odds ratio for rural residents?", [
      percent("Delayed diagnosis prevalence", "All", 23),
      { ...base, kind: "relative-effect", endpoint: "Delayed diagnosis", measure: "odds-ratio",
        groupBasis: "measured-characteristic", group: "Rural", referenceGroup: "Urban", adjustment: "adjusted",
        estimate: 1.8, confidenceInterval: { levelPercent: 95, lower: 1.2, upper: 2.3 },
        hypothesisTest: { pValue: 0.004, relation: "less-than" } },
    ]);
    expect(a).toContain("All, 23%");
    expect(a).toContain("Rural versus Urban, adjusted odds ratio 1.8 (95% CI 1.2 to 2.3), P < 0.004");
  });

  it("finds a marker and era among many otherwise identical frequencies", () => {
    const rows = Array.from({ length: 100 }, (_, i) => percent("Mutation frequency", "Marker" + i, 11));
    const marker = percent("Mutation frequency", "MarkerZ", 17);
    const a = extract("How common were MarkerZ mutations in 2022?", [
      ...rows, { ...marker, assessment: "In 2010" }, { ...percent("Mutation frequency", "MarkerZ", 34), assessment: "In 2022" },
    ]);
    expect(a).toContain("In 2022: MarkerZ, 34%");
    expect(a).not.toMatch(/11%|17%/);
  });

  it("compares strata named only in registry populations", () => {
    const a = extract("What disparities in five-year survival were seen by sex?", ["Women", "Men"].map((population, i) => ({
      ...base, population, kind: "landmark-rate", endpoint: "Overall survival", landmark: { value: 60, unit: "months" },
      groups: [{ group: "All stages", percent: i ? 72 : 81 }],
    })));
    expect(a).toContain("Women. Overall survival at 60 months: All stages 81%");
    expect(a).toContain("Men. Overall survival at 60 months: All stages 72%");
  });

  it.each([["SMR", "mortality"], ["SIR", "incidence"]] as const)("uses the %s reference population", (abbr, measure) => {
    const a = extract("What was the cohort " + abbr + "?", (["incidence", "mortality"] as const).map(m => ({
      ...base, kind: "standardised-ratio", measure: m, endpoint: "Second malignancy", referencePopulation: "County residents",
      estimate: m === measure ? 1.7 : 3.9, nEvents: 32,
    })));
    expect(a).toContain("32 events");
    expect(a).toContain("standardised " + measure + " ratio 1.7 relative to County residents");
    expect(a).not.toContain("3.9");
  });

  it("keeps mortality risk distinct from adverse events and survival percentages", () => {
    const a = extract("How did the risk of death differ for smokers in the cohort?", [
      { ...base, kind: "relative-effect", endpoint: "All-cause mortality", measure: "risk-ratio",
        groupBasis: "measured-characteristic", group: "Smokers", referenceGroup: "Non-smokers", estimate: 1.6 },
      percent("Overall survival", "All", 48),
    ]);
    expect(a).toContain("Smokers versus Non-smokers, risk ratio 1.6");
    expect(a).not.toContain("48%");
  });

  it("selects named incidence periods from a large table and preserves printed counts", () => {
    const a = extract("Compare incidence in 2012 and 2019", [{
      ...base, kind: "incidence-rate", endpoint: "Incidence", perPersonYears: 100000,
      source: { ...source, text: "1,210 events" },
      groups: Array.from({ length: 15 }, (_, i) => ({ group: String(2010 + i), events: 1210, rate: 40 + i })),
    }]);
    expect(a).toContain("2012 42 per 100,000 person-years (1,210 events)");
    expect(a).toContain("2019 49 per 100,000");
    expect(a).not.toContain("2015");
  });

  it("restores only a printed percentage that agrees with the table count", () => {
    const a = extract("How many completed screening?", [{
      ...base, kind: "observed-proportion", endpoint: "Completed screening", assessment: "At entry",
      groups: [{ group: "East", numerator: 6, denominator: 20 }, { group: "West", numerator: 4, denominator: 20 }],
      source: { ...source, text: "Completed | 6 (30%) | 4 (45%)" },
    }]);
    expect(a).toContain("6 of 20 (30%) versus West, 4 of 20.");
    expect(a).not.toMatch(/45%|20%/);
  });
});

describe("disclosures after row and prose selection", () => {
  const trial: AskEntityRecord = {
    entity: { id: "study", kind: "trial", name: "Synthetic trial", tldr: "A study.", summary: "",
      result: "Overall survival was roughly half at two years." },
    neighbours: { paper: [{ kind: "paper", id: "report", route: "/papers/report/", name: "Registry report" }] },
    route: "/trials/study/",
  };
  it("retains the complete discrepancy once after the prose budget is full", () => {
    const note = "The abstract reports 32% and the table reports 35%. The denominators differ.";
    const a = extract("What was screening uptake?", [
      { ...percent("Screening uptake", "All", 35), source: { ...source, text: "Uptake 35%" }, sourceConflict: conflict(note) },
    ], "Screening uptake in the registry reached 35% overall.");
    expect(a.split(note)).toHaveLength(2);
    expect(a.split("The abstract reports")).toHaveLength(2);
  });

  it("cites the publication even for a rounded trial headline without a shared number", () => {
    const note = "The abstract reverses the order of the arms.";
    const a = compose("What did the trial show?", trial, [paper([
      { ...base, kind: "landmark-rate", endpoint: "Overall survival", landmark: { value: 2, unit: "years" },
        groups: [{ group: "All", percent: 49 }], sourceConflict: conflict(note) },
    ])]);
    const line = a.sentences.find(s => s.text === note)!;
    expect(a.sources[line.cite - 1].id).toBe("report");
    expect(answerText(a)).not.toContain("49%");
  });

  it("finds a companion safety disclosure by event synonym without borrowing another grade", () => {
    const note = "The abstract and table use different safety populations.";
    const event = { ...percent("Interstitial lung disease", "Arm A", 7), endpointType: "safety",
      adverseEventGrade: { minimum: 3, maximum: 4 } } as const;
    const a = compose("What was the grade 3–4 ILD rate?", trial, [paper([
      event, { ...event, endpoint: "Pneumonitis", sourceConflict: conflict(note) },
      { ...event, adverseEventGrade: { minimum: 5, maximum: 5 }, sourceConflict: conflict("A fatal event discrepancy.") },
    ])]);
    expect(a.sentences.filter(s => s.field === "source conflict").map(s => s.text)).toEqual([note]);
    expect(answerText(a)).toContain("Arm A, 7%");
  });
});

it("rescues a strong paper title match from rank fusion only with an independent topic match", () => {
  const overlap = Array.from({ length: 6 }, (_, i) => ({ id: "term" + i }));
  const lexical = [{ id: "paper" }, ...overlap];
  const lookup = (id: string) => id === "paper" ? { kind: "paper", names: ["Regional cervical screening participation in coastal counties"] } : undefined;
  const ids = (place: string) => retrieveIds(lexical, overlap, 6, { lookup, question: "What was the regional cervical screening participation rate in " + place + "?" });
  expect(ids("coastal areas")).toContain("paper");
  expect(ids("urban areas")).not.toContain("paper");
});
