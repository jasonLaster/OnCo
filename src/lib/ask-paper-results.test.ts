import { describe, expect, it } from "vitest";
import { answerText, composeAnswer, recordFromEntity, retrieveIds } from "./ask";
import { composeTemplated, type AskEntityRecord } from "./ask-compose";
import {
  answersEndpoint, attributionConflict, attributionOf, compactRegistries, decidedEndpointCode, endpointCodesIn, expandRegistries,
  linkedGroupNames, paperFigures, resultRegistries, rowEndpointCode, subgroupHits, type ResultRegistry,
} from "./ask-paper-results";
import { canonicalEndpoint, codeForSlug, slugForCode } from "./canonical-endpoints";
import type { PaperResult } from "./paper-result";
import type { PaperResultsV3 } from "./paper-result-v3";

const source = { section: "full-text", text: "Synthetic table." } as const;
const conflict = (note: string) => ({ note, location: "Abstract", text: "Different reading." });
const base = { population: "Regional registry", groupBasis: "single-group", source } as const;
const percent = (endpoint: string, group: string, value: number): Extract<PaperResult, { kind: "reported-percentage" }> =>
  ({ ...base, kind: "reported-percentage", endpoint, assessment: "At entry", groups: [{ group, percent: value }] });
const paper = (rows: PaperResult[], tldr = "", registries?: (ResultRegistry | undefined)[]): AskEntityRecord => ({
  entity: { id: "report", kind: "paper", paperType: "cohort", name: "Registry report", tldr, summary: "", reportedResults: rows,
    ...(registries ? { resultRegistries: compactRegistries(registries.map(r => r ?? {})) } : {}) },
  route: "/papers/report/", neighbours: {},
});
const extract = (question: string, rows: PaperResult[], tldr = "", registries?: (ResultRegistry | undefined)[]) => {
  const r = paper(rows, tldr, registries);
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

describe("version 3 registries: canonical endpoints, linked arms, subgroups and safety attribution", () => {
  const trialBase = { population: "Randomised patients", groupBasis: "assigned-treatment", source } as const;
  const median = (endpoint: string, groups: [string, number][], extra: Partial<PaperResult> = {}) => ({
    ...trialBase, kind: "median-time-to-event", endpoint, unit: "months", groups: groups.map(([group, m]) => ({ group, median: m })), ...extra,
  }) as Extract<PaperResult, { kind: "median-time-to-event" }>;
  const hazard = (endpoint: string, estimate: number) => ({
    ...trialBase, kind: "relative-effect", endpoint, measure: "hazard-ratio", group: "Drug", referenceGroup: "Placebo", estimate,
  }) as Extract<PaperResult, { kind: "relative-effect" }>;
  const texts = (q: string, rows: PaperResult[], registry?: (row: PaperResult) => ResultRegistry | undefined) =>
    paperFigures(q, rows, registry).map(c => c.text);

  it("reads short codes and long names both ways, longest first and without common lookalikes", () => {
    expect([...endpointCodesIn("What were the DoR and rPFS?")].sort()).toEqual(["dor", "rpfs"]);
    expect([...endpointCodesIn("Radiographic progression-free survival")]).toEqual(["rpfs"]);
    expect([...endpointCodesIn("Second progression-free survival (PFS2)")]).toEqual(["pfs2"]);
    expect([...endpointCodesIn("Overall response rate")]).toEqual(["orr"]);
    expect([...endpointCodesIn("Pathological complete response")]).toEqual(["pcr"]);
    // MMR, PR and PD name mismatch repair, progesterone receptor and PD-1 far more often than an endpoint.
    expect([...endpointCodesIn("Outcomes in MMR-deficient, PR-positive, PD-L1 high tumours")]).toEqual([]);
    for (const code of ["dor", "rpfs", "ttp", "dmfs"] as const) {
      expect(codeForSlug(slugForCode(code))).toBe(code);
      expect([...endpointCodesIn(slugForCode(code).replace(/-/g, " "))]).toEqual([code]);
      expect(canonicalEndpoint(code)?.directionOfBenefit).toBe("higher-is-better");
    }
  });

  it("finds a row named by another spelling of its endpoint and drops a different response endpoint", () => {
    const rows = [median("Duration of response", [["Drug", 14.2]]), percent("Objective response rate", "Drug", 41)];
    const answer = texts("What was the median DoR?", rows);
    expect(answer[0]).toContain("Duration of response: Drug, median 14.2 months");
    // "Duration of response" shares "response" with ORR, but ORR does not answer it.
    expect(texts("What was the duration of response?", rows).join(" ")).not.toContain("41%");
  });

  it("keeps rPFS from a PFS row but lets a PFS question take a radiographic PFS row", () => {
    const pfs = median("Progression-free survival", [["Drug", 8.1]]);
    const rpfs = median("Radiographic progression-free survival", [["Drug", 11.3]]);
    expect(texts("What was median rPFS?", [pfs, rpfs])).toEqual(["Radiographic progression-free survival: Drug, median 11.3 months."]);
    expect(texts("What was the median progression-free survival?", [rpfs])[0]).toContain("11.3 months");
  });

  it("uses only a decided registry id and falls back to the label without a registry", () => {
    const row = median("Freedom from progression", [["Drug", 9.4]]);
    const reviewed: ResultRegistry = { endpoint: { label: row.endpoint, code: "ttp", codeFrom: "review" } };
    expect(texts("What was the median TTP?", [row])).toEqual([]);
    expect(texts("What was the median TTP?", [row], () => reviewed)[0]).toContain("9.4 months");
    // A reviewer's "none" is final: the label is not re-read, even where it names a canonical endpoint.
    const pfs = median("Progression-free survival", [["Drug", 8.1]]);
    expect(rowEndpointCode(pfs)).toBe("pfs");
    expect(rowEndpointCode(pfs, { endpoint: { label: pfs.endpoint, reviewedNone: true } })).toBeUndefined();
    // A registry built for another label is not this row's.
    expect(rowEndpointCode(pfs, reviewed)).toBe("pfs");
  });

  it("never treats a version 3 label rule or a suggestion as a decision", () => {
    const endpoint = (extra: object) => ({ label: "Partial response", ...extra }) as PaperResultsV3["endpoints"][string];
    expect(decidedEndpointCode(endpoint({ code: "orr", codeFrom: "review", canonical: "orr", idFrom: "review" }))).toBe("orr");
    expect(decidedEndpointCode(endpoint({ code: "os", codeFrom: "label", canonical: "os", idFrom: "label" }))).toBe("os");
    expect(decidedEndpointCode(endpoint({ code: "pr", codeFrom: "rule" }))).toBeUndefined();
    expect(decidedEndpointCode(endpoint({ suggestedCode: "pr", idFrom: "review" }))).toBeUndefined();
  });

  it("builds row views from a version 3 document: decided ids, arm links both ways, strata and table attribution", () => {
    const doc = {
      pmid: "1",
      groups: {
        "arm-a": { label: "Arm A", arm: { record: "trial-x", name: "Olaparib maintenance", by: "review" } },
        "arm-b": { label: "Arm B", sameAs: "placebo" },
        placebo: { label: "Placebo" },
      },
      endpoints: {
        pfs: { label: "Progression-free survival", canonical: "pfs", idFrom: "label", code: "pfs", codeFrom: "label" },
        pr: { label: "Partial response", code: "pr", codeFrom: "rule" },
        none: { label: "Freedom from progression", idFrom: "review", suggestedCode: "ttp" },
        ae: { label: "Adverse events", canonical: "adverse-events", idFrom: "label", code: "adverse-events", codeFrom: "label" },
      },
      subgroupFamilies: { histology: { levels: [{ key: "nsq", definition: "Non-squamous histology" }] } },
      results: [
        { kind: "estimate", endpoint: "pfs", strata: ["nsq"] }, { kind: "estimate", endpoint: "pr" },
        { kind: "estimate", endpoint: "none" }, { kind: "table", endpoint: "ae", attribution: "treatment-related" },
      ],
    } as unknown as PaperResultsV3;
    const [pfs, pr, none, ae] = resultRegistries(doc);
    expect(pfs.endpoint).toMatchObject({ code: "pfs", codeFrom: "label" });
    expect(pfs.strata).toEqual(["Non-squamous histology"]);
    expect(pr.endpoint?.code).toBeUndefined();
    expect(none.endpoint).toMatchObject({ reviewedNone: true });
    expect(none.endpoint?.code).toBeUndefined();
    expect(ae.attribution).toBe("treatment-related");
    expect(linkedGroupNames("Arm A", pfs)).toEqual(["Olaparib maintenance"]);
    expect(linkedGroupNames("Arm B", pfs)).toEqual(["Placebo"]);
    expect(linkedGroupNames("Placebo", pfs)).toEqual(["Arm B"]);
    expect(linkedGroupNames("Arm A")).toEqual([]);
  });

  it("lets a question name a linked designed arm and a subgroup level the row reports", () => {
    const arms = median("Progression-free survival", [["Arm A", 19.1], ["Arm B", 5.5]], { population: "Randomised cohort" });
    // Without the link, the population word is the only match beyond the endpoint, and the pooled row wins.
    const pooled = median("Progression-free survival", [["Pooled", 7.2]], { population: "Maintenance cohort, pooled" });
    const groups = { "Arm A": { arm: { record: "trial-x", name: "Olaparib maintenance", by: "review" as const } } };
    const q = "What was median progression-free survival with olaparib maintenance?";
    expect(paperFigures(q, [pooled, arms], () => ({ groups }))[0].row).toBe(arms);
    expect(paperFigures(q, [pooled, arms], () => undefined)[0].row).toBe(pooled);
    const itt = median("Progression-free survival", [["Drug", 6.1]]);
    const stratum = median("Progression-free survival", [["Drug", 9.8]], { subgroup: { definition: "Stratum B", basis: "measured-characteristic" } });
    const levels = (row: PaperResult) => row === stratum ? { strata: ["Non-squamous histology"] } : undefined;
    const asked = "What was median progression-free survival in non-squamous histology?";
    expect(paperFigures(asked, [itt, stratum], levels)[0].row).toBe(stratum);
    expect(paperFigures(asked, [itt, stratum])[0].row).toBe(itt);
  });

  it("keeps a treatment-related question from an any-cause row, by registry modifiers or by the label", () => {
    const anyCause = hazard("Any-cause grade 3 or higher adverse events", 1.9);
    const related = hazard("Treatment-related grade 3 or higher adverse events", 2.4);
    const q = "What was the hazard ratio for treatment-related grade 3 or higher adverse events?";
    expect(texts(q, [anyCause, related]).join(" ")).not.toContain("1.9");
    expect(texts(q, [anyCause, related])[0]).toContain("hazard ratio 2.4");
    const bare = hazard("Grade 3 or higher adverse events", 1.7);
    const decided: ResultRegistry = { endpoint: { label: bare.endpoint, code: "adverse-events", codeFrom: "label", modifiers: ["any-cause"] } };
    expect(attributionOf(bare.endpoint)).toBeUndefined();
    expect(attributionOf(bare.endpoint, decided)).toBe("any-cause");
    expect(texts(q, [bare])[0]).toContain("1.7");
    expect(texts(q, [bare], () => decided)).toEqual([]);
    expect(attributionOf("Grade 3 uterine bleeding unrelated to treatment")).toBe("unrelated");
  });

  it("takes no row whose decided endpoint does not answer the one asked, whatever the measure", () => {
    const os = hazard("Overall survival", 0.71), rpfsHr = hazard("Radiographic progression-free survival", 0.44);
    const pfsHr = hazard("Progression-free survival", 0.52);
    // HR for rPFS: the OS hazard ratio is never the answer.
    expect(texts("What was the hazard ratio for rPFS?", [os, rpfsHr]).join(" ")).not.toContain("0.71");
    expect(texts("What was the hazard ratio for rPFS?", [os])).toEqual([]);
    // HR for DoR: a PFS hazard ratio is not one.
    expect(texts("What was the hazard ratio for DoR?", [pfsHr])).toEqual([]);
    // Median PFS: PFS2 is a later progression, not PFS.
    const pfs2 = median("Second progression-free survival", [["Drug", 21.4]]), pfs = median("Progression-free survival", [["Drug", 8.1]]);
    expect(texts("What was the median PFS?", [pfs2])).toEqual([]);
    expect(texts("What was the median PFS?", [pfs2, pfs])).toEqual(["Progression-free survival: Drug, median 8.1 months."]);
    // Median rPFS: ordinary PFS is not radiographic PFS.
    expect(texts("What was the median rPFS?", [pfs])).toEqual([]);
    expect(answersEndpoint("pfs", "rpfs")).toBe(true);
    expect(answersEndpoint("rpfs", "pfs")).toBe(false);
    expect(answersEndpoint("pfs", "pfs2")).toBe(false);
    expect(answersEndpoint("dor", "pfs")).toBe(false);
  });

  it("matches long and short forms both ways, without a literal \"survival\" on the row", () => {
    const rpfs = median("rPFS", [["Drug", 11.3]]), dmfs = median("DMFS", [["Drug", 40.2]]);
    expect(texts("What was the median radiographic progression-free survival?", [rpfs])[0]).toContain("11.3 months");
    expect(texts("What was the median distant metastasis-free survival?", [dmfs])[0]).toContain("40.2 months");
    expect(texts("What was the median DMFS?", [median("Distant metastasis-free survival", [["Drug", 40.2]])])[0]).toContain("40.2 months");
  });

  it("treats unrelated as an attribution and filters safety counts by it", () => {
    const q = "What was the hazard ratio for treatment-related grade 3 or higher adverse events?";
    expect(texts(q, [hazard("Grade 3 or higher adverse events unrelated to treatment", 0.9)])).toEqual([]);
    expect(attributionConflict(q, "Grade 3 or higher adverse events unrelated to treatment")).toBe(true);
    const count = (endpoint: string, n: number) => ({ ...trialBase, kind: "observed-proportion", endpoint, endpointType: "safety",
      analysisSet: "safety", assessment: "On treatment", groups: [{ group: "Drug", numerator: n, denominator: 120 }] }) as PaperResult;
    const rows = [count("Any-cause grade 3 or higher adverse events", 61), count("Treatment-related grade 3 or higher adverse events", 37)];
    const answer = extract("How many grade 3 or higher adverse events were related to treatment?", rows);
    expect(answer).toContain("37 of 120");
    expect(answer).not.toContain("61 of 120");
    // The attribution decided in the registry applies to a count whose label is silent.
    const silent = [count("Grade 3 or higher adverse events", 61), count("Treatment-related grade 3 or higher adverse events", 37)];
    const anyCause: ResultRegistry = { endpoint: { label: silent[0].kind === "observed-proportion" ? silent[0].endpoint : "", code: "adverse-events", codeFrom: "label", modifiers: ["any-cause"] } };
    expect(extract("How many grade 3 or higher adverse events were related to treatment?", silent, "", [anyCause, undefined])).not.toContain("61 of 120");
  });

  it("never takes a non-squamous stratum for a squamous question", () => {
    expect(subgroupHits("What was PFS in squamous patients?", "Non-squamous histology")).toEqual([]);
    expect(subgroupHits("What was PFS in non-squamous patients?", "Non-squamous histology")).toEqual(["nonsquamous"]);
    expect(subgroupHits("What was PFS in nonsquamous patients?", "Non squamous histology")).toEqual(["nonsquamous"]);
    const itt = median("Progression-free survival", [["Drug", 6.1]]);
    const sub = (definition: string, m: number) => median("Progression-free survival", [["Drug", m]], { subgroup: { definition, basis: "measured-characteristic" } });
    const nsq = sub("Non-squamous histology", 9.8), sq = sub("Squamous histology", 4.2);
    expect(paperFigures("What was median progression-free survival in squamous histology?", [nsq, sq])[0].row).toBe(sq);
    expect(paperFigures("What was median progression-free survival in squamous histology?", [nsq, itt])[0].row).toBe(itt);
    expect(paperFigures("What was median progression-free survival in squamous histology?", [nsq])).toEqual([]);
    expect(paperFigures("What was median progression-free survival in non-squamous histology?", [sq])).toEqual([]);
  });

  it("keeps an arm link's owning record", () => {
    const groups = { "Arm A": { arm: { record: "trial-x", name: "Olaparib maintenance", by: "review" as const } } };
    expect(linkedGroupNames("Arm A", { groups }, record => record === "trial-x")).toEqual(["Olaparib maintenance"]);
    expect(linkedGroupNames("Arm A", { groups }, record => record === "trial-y")).toEqual([]);
  });

  it("reads registry views carried on the entity record, in production composition", () => {
    const row = median("Freedom from progression", [["Drug", 9.4]]);
    const reviewed: ResultRegistry = { endpoint: { label: row.endpoint, code: "ttp", codeFrom: "review" } };
    const views = expandRegistries(compactRegistries([reviewed]));
    expect(views[0].endpoint).toEqual(reviewed.endpoint);
    expect(extract("What was the median TTP?", [row])).not.toContain("9.4");
    expect(extract("What was the median TTP?", [row], "", [reviewed])).toContain("Drug, median 9.4 months");
    // The template composer reads the same views (src/lib/ask-compose.ts supplementResults).
    const linked = median("Progression-free survival", [["Arm A", 19.1], ["Arm B", 5.5]], { population: "Randomised cohort" });
    const pooled = median("Progression-free survival", [["Pooled", 7.2]], { population: "Maintenance cohort, pooled" });
    const groups = { "Arm A": { arm: { record: "trial-x", name: "Olaparib maintenance", by: "review" as const } } };
    const q = "What was median progression-free survival with olaparib maintenance?";
    const a = answerText(compose(q, paper([pooled, linked], "", [{ groups }, { groups }])));
    expect(a).toContain("Arm A, median 19.1 months");
    // A view of another row count is not used.
    const wrong = paper([row]);
    wrong.entity.resultRegistries = compactRegistries([reviewed, reviewed]);
    expect(answerText(composeAnswer("What was the median TTP?", [recordFromEntity(wrong.entity, wrong.route)], { maxSentences: 1 }))).not.toContain("9.4");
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
