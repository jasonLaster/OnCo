import { expect, test } from "vitest";
import { type Rule } from "./criterion";
import { CANCER_PARENTS } from "./situation";
import {
  evaluateDoubtAppliesWhen,
  evaluateTrialRules,
  projectChartToPatient,
  scaleBoundsToIntegers,
  type ChartRecord,
} from "./trial-eligibility";

const parents = new Map<string, string>();
for (const [k, v] of Object.entries(CANCER_PARENTS)) {
  if (typeof v === "string") parents.set(k, v);
}

const sampleChart: ChartRecord = {
  id: "synthetic-lung",
  situation: {
    cancer: "lung-adenocarcinoma",
    clinicalStage: ["IV"],
    performanceStatus: ["2"],
    pdl1TumourCells: ["50-or-more"],
  },
  facts: [
    { kind: "number", quantity: "age", value: 64, unit: "years", status: "live" },
    { kind: "number", quantity: "axillary-node-deposit-size", value: 1.5, unit: "mm", status: "live" },
    { kind: "number", quantity: "age", value: 99, unit: "years", status: "replaced" },
    { kind: "window", from: "radiation-completion", to: "oncology-note", value: 4, unit: "weeks", status: "live" },
  ],
};

test("projects live dimensions, ECOG range, canonical number aliases, and excludes replaced facts", () => {
  const patient = projectChartToPatient(sampleChart, parents);
  expect(patient.facts["clinicalStage"]).toEqual({ values: ["IV"] });
  expect(patient.facts[JSON.stringify(["ecogScore", "score"])]).toEqual({ min: 2, max: 2 });
  expect(patient.facts[JSON.stringify(["whoPerformanceStatus", "score"])]).toEqual({ min: 2, max: 2 });
  expect(patient.facts[JSON.stringify(["age", "years"])]).toEqual({ min: 64, max: 64 });
  expect(patient.facts[JSON.stringify(["ageYears", "years"])]).toEqual({ min: 64, max: 64 });
  expect(patient.facts[JSON.stringify(["axillary-node-deposit-size", "mm"])]).toEqual({ min: 1.5, max: 1.5 });
  expect(patient.facts[JSON.stringify(["radiation-completion", "oncology-note", "weeks"])]).toEqual({ min: 4, max: 4 });
});

test("rejects unevaluable charts", () => {
  expect(() =>
    projectChartToPatient({ ...sampleChart, id: "chart-frozen", evaluable: false, notEvaluableReason: "pending" }, parents),
  ).toThrow(/unevaluable/);
});

test("evaluates trial rules with strict trust discipline and surfaces Q2 caveats", () => {
  const patient = projectChartToPatient(sampleChart, parents);
  const rules: Rule[] = [
    {
      id: "trial-ecog-checked",
      subject: { kind: "trial", id: "demo-trial" },
      statedAs: "required",
      criterion: { atom: "number", quantity: "ecogScore", unit: "score", min: 0, max: 1 },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "test ecog" },
      trust: "checked",
      lost: [],
    },
    {
      id: "trial-quoted-ignored",
      subject: { kind: "trial", id: "demo-trial" },
      statedAs: "required",
      criterion: { atom: "number", quantity: "ageYears", unit: "years", max: 50 },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "quoted should stay unknown" },
      trust: "quoted",
      lost: [],
    },
    {
      id: "trial-permitted-ignored",
      subject: { kind: "trial", id: "demo-trial" },
      statedAs: "permitted",
      criterion: { atom: "number", quantity: "ageYears", unit: "years", max: 50 },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "permitted never constrains" },
      trust: "checked",
      lost: [],
    },
    {
      id: "trial-rejected-filtered",
      subject: { kind: "trial", id: "demo-trial" },
      statedAs: "required",
      criterion: { atom: "number", quantity: "ageYears", unit: "years", max: 50 },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "rejected" },
      trust: "rejected",
      lost: [],
    },
  ];
  const res = evaluateTrialRules("demo-trial", rules, patient);
  expect(res.verdict).toBe("not-met");
  expect(res.rejectedRules).toBe(1);
  expect(res.loadedRules).toBe(3);
  expect(res.notMetCount).toBe(1);
  expect(res.unknownCount).toBe(2);
  expect(res.caveats.map(c => c.ruleId)).toEqual(["trial-ecog-checked"]);
});

test("Q3 doubt appliesWhen sets aside only when positively not-met", () => {
  const patient = projectChartToPatient(sampleChart, parents);
  const notMetRule: Rule = {
    id: "doubt-stage-iii-only",
    subject: { kind: "doubt", id: "d1" },
    statedAs: "required",
    criterion: { atom: "dimension", dimension: "clinicalStage", values: ["III"] },
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: "stage III only" },
    trust: "checked",
    lost: [],
  };
  const unknownRule: Rule = {
    ...notMetRule,
    id: "doubt-missing-dim",
    criterion: { atom: "dimension", dimension: "driverAlteration", values: ["egfr-sensitizing"] },
  };
  expect(evaluateDoubtAppliesWhen("d1", notMetRule, patient).setAside).toBe(true);
  expect(evaluateDoubtAppliesWhen("d2", unknownRule, patient).setAside).toBe(false);
});

test("scales finite decimal bounds to order-preserving integers", () => {
  expect(scaleBoundsToIntegers(1.5, 1.5, 2, undefined)).toEqual({ lo: 15, hi: 15, lower: 20, upper: null });
  expect(scaleBoundsToIntegers(0.25, 0.75, 0.5, 1.5)).toEqual({ lo: 25, hi: 75, lower: 50, upper: 150 });
});
