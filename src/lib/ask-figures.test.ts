import { answerQuestion } from "./ask-pipeline";
import type { AskEntityRecord } from "./ask-compose";
import type { PaperResult } from "./paper-result";
import { describe, expect, it } from "vitest";
import { answerText, asksForFigure, composeAnswer, distinctiveFigures, figuresOf, measureWords, recordFromEntity, resultKindsAsked, type EntityLike } from "./ask";
import { askedWords, nameStatesQuestion } from "./semantic";

/** A paper shaped like the corpus's registry papers: a rounded TL;DR, an exact finding, and reviewed result rows. */
const paper = (over: Partial<EntityLike> = {}): EntityLike => ({
  id: "paper-x", kind: "paper", name: "Household cost of breast cancer treatment at one hospital", summary: "",
  tldr: "Among 74 breast cancer patients, average household spending on treatment was about 990 US dollars, most of it medical.",
  findings: [
    "Average household expenditure was 990.40 US dollars: 789.78 medical and 150.73 non-medical.",
    "Patients were aged 16 or over and came from 112 districts.",
  ],
  caveats: ["One unit of one hospital."],
  reportedResults: [
    { kind: "continuous-summary", endpoint: "Average household expenditure", source: { text: "The average household expenditure was USD 990.40 (medical cost: USD 789.78; non-medical cost: USD 150.73)." } },
    { kind: "reported-percentage", endpoint: "Age group share", source: { text: "Most were aged 16 to 112 years." } },
  ],
  ...over,
});
const other: EntityLike = { id: "insurer", kind: "institution", name: "National insurer", summary: "", tldr: "The national insurer pays for breast cancer treatment in its benefit package." };
const answer = (q: string, e: EntityLike[]) => answerText(composeAnswer(q, e.map((x) => recordFromEntity(x, `/x/${x.id}/`))));

describe("figures", () => {
  it("reads figures with grouping commas and trailing zeros dropped, and leaves out years and single digits", () => {
    expect(figuresOf("1,365,248 (14.23%) in 2018 and USD 990.40 for 3 arms")).toEqual(["1365248", "14.23", "990.4"]);
  });

  it("counts as distinctive only decimals, percentages and whole numbers of 100 or more", () => {
    expect(distinctiveFigures("aged 16, 47% within 100 km, a median of 110.6 km, 341 per 100,000 in 2020")).toEqual(["47", "100", "110.6", "341", "100000"]);
  });

  it("cuts measure words to six letters so incident meets incidence", () => {
    expect(measureWords("Incident cancer (all types)")).toContain(measureWords("an incidence of 341")[0]);
  });

  it("knows a quantity question and the kind of result it asks for", () => {
    for (const q of ["How much does breast cancer treatment cost a household in Ghana?", "How far do people travel to reach radiotherapy?", "Is liver cancer becoming less common in Bamako?"]) expect(asksForFigure(q), q).toBe(true);
    expect(asksForFigure("What is trastuzumab deruxtecan?")).toBe(false);
    expect(resultKindsAsked("Do patients who are refused a permit die sooner?")).toContain("relative-effect");
    expect(resultKindsAsked("How often do people living with HIV develop cancer?")).toContain("incidence-rate");
    expect(resultKindsAsked("How much does it cost?")).toEqual([]);
  });
});

describe("a figure the reviewed results verify", () => {
  it("is added beside a TL;DR that rounds it, when the question asks for a quantity", () => {
    const a = answer("How much does breast cancer treatment cost a household?", [paper(), other]);
    expect(a).toContain("about 990 US dollars");
    expect(a).toContain("990.40 US dollars");
  });

  it("changes nothing when the question does not ask for a quantity", () => {
    const q = "What did the household survey of breast cancer treatment find?";
    expect(answer(q, [paper(), other])).toBe(answer(q, [paper({ reportedResults: undefined }), other]));
  });

  it("is the one sentence the rows add when the record's best-matching sentences leave the exact figure out", () => {
    const q = "How much does breast cancer treatment cost a household?";
    const e = paper({ summary: "A cost-of-illness study of breast cancer treatment and household cost at one hospital, by structured questionnaire." });
    const without = answer(q, [paper({ ...e, reportedResults: undefined }), other]);
    const withRows = answer(q, [e, other]);
    expect(without).not.toContain("990.40");
    expect(withRows).toContain("Average household expenditure was 990.40 US dollars");
    expect(withRows.replace(" Average household expenditure was 990.40 US dollars: 789.78 medical and 150.73 non-medical. [1]", "")).toBe(without);
  });

  it("is not borrowed from a row that measures something else and shares a number by chance", () => {
    const a = answer("How much does breast cancer treatment cost a household?", [paper({ findings: ["Patients were aged 16 or over and came from 112 districts."] }), other]);
    expect(a).not.toContain("112 districts");
  });
});

describe("a disagreement the source prints", () => {
  const conflicted = paper({
    tldr: "A city-wide search found 430 cancers in twelve months, an incidence of 71.7 per 100,000.",
    findings: ["430 cancers were identified in a population of 600,000."],
    reportedResults: [{ kind: "incidence-rate", endpoint: "Cancer incidence", source: { text: "giving a cancer incidence rate of 71.7 per 100 000 population." },
      sourceConflict: { text: "Cancer incidence established in this study stands at 71.1.", location: "Abstract, Conclusion", note: "Abstract Conclusion prints 71.1, whereas the Results report 71.7 per 100,000. Second sentence." } }],
  });

  it("travels with the figure it is about", () => {
    const a = answer("What is the cancer incidence in the city?", [conflicted, other]);
    expect(a).toContain("71.7 per 100,000");
    expect(a).toContain("Abstract Conclusion prints 71.1, whereas the Results report 71.7 per 100,000.");
    expect(a).not.toContain("Second sentence");
  });

  it("is not repeated when the answer already gives the other reading", () => {
    const said = { ...conflicted, tldr: "An incidence of 71.7 per 100,000 (the abstract's conclusion gives 71.1)." };
    expect(answer("What is the cancer incidence in the city?", [said, other])).not.toContain("Abstract Conclusion prints");
  });

  it("is carried for the paper as a whole by a caveat that restates it, when no figure-level conflict applies", () => {
    const e = paper({
      tldr: "Liver cancer incidence in men fell from 19.41 to 8.15 per 100,000 over three periods.",
      caveats: ["The paper disagrees with itself: the text prints 634 liver cancer cases where the tables give 1,633."],
      reportedResults: [{ kind: "reported-percentage", endpoint: "Liver cancer by diagnostic method", source: { text: "Biopsy | 429 (26.3)" },
        sourceConflict: { text: "There were 634 primary liver cancer cases.", location: "Results", note: "The Results count 634 cases, whereas Table 1 sums to 1633." } }],
    });
    const r = recordFromEntity(e, "/x/");
    expect(r.conflicts?.map((c) => c.scope)).toEqual(["record"]);
    expect(answer("Is liver cancer becoming less common?", [e, other])).toContain("disagrees with itself");
  });
});

describe("a record whose name states the question", () => {
  it("holds nearly every informative word of the question", () => {
    expect(nameStatesQuestion(askedWords("How common is interstitial lung disease with trastuzumab deruxtecan?"),
      "Pooled analysis of drug-related interstitial lung disease and/or pneumonitis in nine trastuzumab deruxtecan monotherapy studies")).toBe(true);
  });

  it("is not one that shares only the question's setting", () => {
    expect(nameStatesQuestion(askedWords("Which TROP2 ADCs are approved for first-line metastatic triple-negative breast cancer?"),
      "Capivasertib plus paclitaxel as first-line therapy for metastatic triple-negative breast cancer")).toBe(false);
  });
});

describe("named trial results from a linked publication", () => {
  const trial: AskEntityRecord = {
    entity: { id: "sample", kind: "trial", name: "SAMPLE-42", tldr: "Trial summary.", summary: "",
      result: "Overall survival at two years was 62% with A and 51% with B." },
    route: "/trials/sample/", neighbours: { paper: [{ id: "report", name: "Study report", kind: "paper", route: "/papers/report/" }] },
  };
  const landmark: PaperResult = {
    kind: "landmark-rate", endpoint: "Overall survival", groupBasis: "assigned-treatment", population: "Randomised participants",
    landmark: { value: 2, unit: "years" }, groups: [{ group: "A", percent: 62 }, { group: "B", percent: 51 }],
    source: { section: "full-text", text: "At two years survival was 51% on B and 62% on A." },
    sourceConflict: { text: "Survival was 51% versus 62%.", location: "Abstract",
      note: "The abstract leaves the order unclear. The Results list arm B first." },
  };
  const ask = (question: string, rows: PaperResult[], study = trial) => {
    const report: AskEntityRecord = { entity: { id: "report", kind: "paper", name: "Study report", year: 2020,
      tldr: "", summary: "", reportedResults: rows }, route: "/papers/report/", neighbours: {} };
    const records = [study, report];
    return answerQuestion(question, {
      index: { version: 1, pairs: [], entries: records.map(({ entity: e, route }) =>
        ({ id: e.id, name: e.name, aliases: [e.name], kind: e.kind, route })) },
      lexical: () => [], concept: () => [], load: async id => records.find(r => r.entity.id === id) ?? null,
    });
  };

  it("cites the paper for the arm values and its full order caveat, even when the note contains no figures", async () => {
    const a = await ask("In SAMPLE-42, what was two-year overall survival?", [landmark]);
    expect(answerText(a)).toContain("A 62% versus B 51%");
    expect(answerText(a)).toContain(landmark.sourceConflict!.note);
    expect(a.sentences.filter(x => x.field === "source conflict")).toHaveLength(1);
    expect(a.sentences.every(x => a.sources[x.cite - 1].id === "report")).toBe(true);
  });

  it("carries the conflict beside the trial's own headline when the question asks generally about results", async () => {
    const a = await ask("What did SAMPLE-42 show?", [landmark]);
    expect(a.sentences.some(s => s.field === "result")).toBe(true);
    expect(a.sentences.find(s => s.field === "source conflict")?.text).toBe(landmark.sourceConflict!.note);
  });

  it("reads a later outcome and its own arm sizes when there is no matching report", async () => {
    const unrelated = { endpoint: "Time to relapse", arms: [{ name: "A", value: 12, n: 55 }] };
    const study = { ...trial, entity: { ...trial.entity, result: undefined, outcomes: [
      unrelated, unrelated, unrelated, { endpoint: "Overall survival", unit: "months",
        arms: [{ name: "A", value: 15, n: 31 }, { name: "B", value: 10, n: 28 }] },
    ] } };
    const a = await ask("In SAMPLE-42, what was median overall survival?", [], study);
    expect(answerText(a)).toContain("A 15 months (n = 31) versus B 10 months (n = 28)");
    expect(answerText(a)).not.toContain("n = 55");
  });

  it("keeps the two analysis sets and a bounded P value distinct without borrowing a different endpoint's caveat", async () => {
    const a = await ask("In SAMPLE-42, how many were evaluable for disease control and progression-free survival by treatment?", [
      landmark,
      { kind: "observed-proportion", groupBasis: "assigned-treatment", endpoint: "Disease control by treatment",
        population: "Evaluable participants", assessment: "Central review", source: { section: "full-text", text: "A 11/22, B 9/21" },
        groups: [{ group: "A", numerator: 11, denominator: 22 }, { group: "B", numerator: 9, denominator: 21 }] },
      { kind: "median-time-to-event", groupBasis: "assigned-treatment", endpoint: "Progression-free survival by treatment",
        population: "All treated participants", unit: "months", source: { section: "full-text", text: "A 12 months (30), B 8 months (29), P < 0.01" },
        hypothesisTest: { pValue: 0.01, relation: "less-than" }, groups: [{ group: "A", n: 30, median: 12 }, { group: "B", n: 29, median: 8 }] },
    ]);
    expect(answerText(a)).toContain("11 of 22 versus B, 9 of 21");
    expect(answerText(a)).toContain("median 12 months (n = 30) versus B, median 8 months (n = 29), P < 0.01");
    expect(answerText(a)).not.toContain("abstract");
  });

  const safety: PaperResult = {
    kind: "observed-proportion", endpointType: "safety", endpoint: "Grade 3 or 4 treatment-related adverse events",
    adverseEventGrade: { minimum: 3, maximum: 4 }, analysisSet: "safety", groupBasis: "assigned-treatment",
    population: "Participants who received a dose", assessment: "During treatment",
    groups: [{ group: "A", numerator: 4, denominator: 20 }, { group: "B", numerator: 3, denominator: 30 }],
    source: { section: "full-text", text: "Related events | 4 (20%) | 3 (10%)" },
    sourceConflict: { location: "Abstract", text: "Any grade", note: "The abstract includes mild events. The table separates grades." },
  };

  it("keeps the safety denominators, printed rates and conflict away from the efficacy result", async () => {
    const a = await ask("What were the rates of grade 3–4 treatment-related adverse events in SAMPLE-42?", [landmark, safety]);
    const text = answerText(a);
    expect(text).toContain("Participants who received a dose");
    expect(text).toContain("A, 4 of 20 (20%) versus B, 3 of 30 (10%)");
    expect(text).toContain(safety.sourceConflict!.note);
    expect(text).not.toContain("62%");
    expect(a.sources.map(s => s.id)).toEqual(["report"]);
  });

  it("does not manufacture rates from counts or borrow the next arm's percentage", async () => {
    const a = await ask("How many had grade 3 or 4 adverse events in SAMPLE-42?", [
      { ...safety, source: { section: "full-text", text: "Events | 3 (10%) | 4 (20%)" } },
    ]);
    expect(answerText(a)).toContain("A, 4 of 20 versus B, 3 of 30");
    expect(answerText(a)).not.toContain("%");
  });

  it("matches table cells by arm and distinguishes any grade from grade 3 or higher", async () => {
    const a = await ask("How common was grade 3+ CRS in SAMPLE-42?", [landmark, {
      kind: "adverse-event-table", population: "Treated participants", groupBasis: "assigned-treatment",
      groups: [{ group: "A", denominator: 20 }, { group: "B", denominator: 30 }],
      events: [
        { term: "Cytokine release syndrome", adverseEventGrade: { minimum: 1, maximum: 5 }, counts: [{ group: "A", n: 9 }] },
        { term: "Cytokine release syndrome", adverseEventGrade: { minimum: 3 }, counts: [{ group: "B", n: 0 }, { group: "A", n: 2 }] },
      ], source: { section: "full-text", text: "Cytokine release syndrome | 9 | 0 | 2" },
    }]);
    expect(answerText(a)).toContain("grade 3 or higher: B, 0 of 30 versus A, 2 of 20");
    expect(answerText(a)).not.toContain("9 of 20");
  });

  it("keeps a row's severity qualification and a relevant record caveat even without shared figures", async () => {
    const note = "The abstract and body describe different adverse event grades.";
    const study = { ...trial, entity: { ...trial.entity, caveats: ["The abstract omits survival data.", note] } };
    const a = await ask("Were any cases of ILD fatal in SAMPLE-42?", [{
      ...safety, endpoint: "Interstitial lung disease", adverseEventGrade: { minimum: 1, maximum: 2 },
      sourceConflict: undefined, source: { section: "full-text", text: "All cases were grades 1 or 2 and none were fatal." },
    }], study);
    expect(answerText(a)).toContain("grades 1 or 2 and none were fatal");
    expect(answerText(a)).toContain(note);
    expect(answerText(a)).not.toContain("survival");
    expect(a.sources[a.sentences.find(s => s.text === note)!.cite - 1].id).toBe("sample");
  });

  it("does not supply a denominator for a count-only safety result", async () => {
    const a = await ask("How many treatment-related deaths were there in SAMPLE-42?", [landmark, {
      kind: "event-count", endpointType: "safety", endpoint: "Treatment-related deaths", groupBasis: "single-group",
      population: "Safety cohort", groups: [{ group: "A", events: 0 }],
      source: { section: "full-text", text: "No treatment-related deaths occurred." },
    }]);
    expect(answerText(a)).toContain("Treatment-related deaths: A, 0.");
    expect(answerText(a)).not.toContain("0 of");
  });

  it("withholds the headline when only a different grade was reported", async () => {
    const a = await ask("How common were grade 5 adverse events in SAMPLE-42?", [landmark, safety]);
    expect(answerText(a)).not.toMatch(/62%|4 of 20/);
  });
});
