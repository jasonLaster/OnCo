import { expect, test } from "vitest";
import { hasNegatedUnless, type Rule } from "./criterion";
import { CANCER_PARENTS } from "./situation";
import {
  DCIS_WBI_MARGIN_RULE,
  describeTrialCaveatReason,
  evaluateDoubtAppliesWhen,
  evaluateTrialRules,
  normalizeTrialRule,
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

test("normalizes number keys/units without conflating scales and resolves audited finding/treatment synonyms", async () => {
  const { canonicalFinding, canonicalTreatment, normalizeNumberKey } = await import("./canonical-vocab");
  expect(normalizeNumberKey("alanineAminotransferase", "x institutional ULN")).toEqual(["alt", "xULN"]);
  expect(normalizeNumberKey("totalBilirubin", "times-uln")).toEqual(["bilirubin", "xULN"]);
  expect(normalizeNumberKey("totalBilirubin", "mg/dl")).toEqual(["bilirubin", "mg/dL"]);
  expect(normalizeNumberKey("plateletCount", "cells/mm^3")).toEqual(["platelets", "/mm3"]);
  expect(normalizeNumberKey("plateletCount", "x10^9/L")).toEqual(["platelets", "10^9/L"]);

  // True synonyms merge; clinically distinct states remain separate
  expect(canonicalFinding("active-central-nervous-system-metastases")).toBe(canonicalFinding("active-cns-metastases"));
  expect(canonicalFinding("untreated-cns-metastases")).not.toBe(canonicalFinding("treated-brain-metastasis"));
  expect(canonicalTreatment("pd-1-inhibitor")).toBe("anti-pd-1");
  expect(canonicalTreatment("anti-pd-1")).not.toBe(canonicalTreatment("anti-pd-l1"));
});

test("projects treatments, one-sided windows, audited schemaGaps, and chart quotes for caveats", () => {
  const chart: ChartRecord = {
    id: "showcase-check",
    situation: {
      cancer: "clear-cell-rcc",
      clinicalStage: ["IV"],
      cnsMetastasisStatus: ["active-untreated"],
    },
    facts: [
      {
        id: "f1",
        kind: "treatment",
        agent: "pembrolizumab",
        setting: "adjuvant",
        statusTreatment: "given",
        quote: "Completed one year of adjuvant pembrolizumab.",
        status: "live",
      },
      {
        id: "f2",
        kind: "treatment",
        agent: "nivolumab",
        setting: "metastatic-first-line",
        statusTreatment: "planned",
        quote: "Nivolumab planned.",
        status: "live",
      },
      {
        id: "f3",
        kind: "window",
        from: "initial-nephrectomy",
        to: "current-labs",
        value: 2,
        unit: "years",
        qualifier: "more-than",
        quote: "More than two years since initial nephrectomy.",
        status: "live",
      },
      {
        id: "f4",
        kind: "text",
        value: "Main portal vein tumor thrombosis (VP4)",
        schemaGap: "hcc-portal-vein-thrombosis-vp4",
        quote: "Final multiphasic CT addendum upgrades this to main portal vein tumor thrombosis (VP4).",
        status: "live",
      },
      {
        id: "f5",
        kind: "dimension",
        dimension: "cnsMetastasisStatus",
        values: ["active-untreated"],
        quote: "Two untreated metastases.",
        status: "live",
      },
    ],
  };

  const patient = projectChartToPatient(chart, parents);
  const rules: Rule[] = [
    {
      id: "rule-anti-pd1",
      subject: { kind: "trial", id: "keynote-426" },
      statedAs: "excluded",
      criterion: { not: { atom: "treatment", agentOrClass: "pd-1-inhibitor", settings: ["prior"] } },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "prior anti-PD-1 excluded" },
      trust: "checked",
      lost: [],
    },
    {
      id: "rule-planned-not-prior",
      subject: { kind: "trial", id: "keynote-426" },
      statedAs: "excluded",
      criterion: { not: { atom: "treatment", agentOrClass: "nivolumab", settings: ["prior"] } },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "planned nivolumab is not prior" },
      trust: "checked",
      lost: [],
    },
    {
      id: "rule-vp4",
      subject: { kind: "trial", id: "reflect" },
      statedAs: "excluded",
      criterion: { not: { atom: "finding", finding: "main-portal-branch-portal-vein-invasion-vp4", values: ["yes"] } },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "Vp4 excluded" },
      trust: "checked",
      lost: [],
    },
    {
      id: "rule-untreated-cns",
      subject: { kind: "trial", id: "checkmate-227" },
      statedAs: "excluded",
      criterion: { not: { atom: "finding", finding: "untreated-cns-metastases", values: ["yes"] } },
      reach: { kind: "all" },
      source: { kind: "authored-judgement", note: "untreated CNS excluded" },
      trust: "checked",
      lost: [],
    },
  ];

  const ev = evaluateTrialRules("mixed", rules, patient);
  expect(ev.caveats.map(c => c.ruleId)).toEqual(["rule-anti-pd1", "rule-vp4", "rule-untreated-cns"]);
  expect(ev.caveats[0]!.chartQuotes).toEqual(["Completed one year of adjuvant pembrolizumab."]);
  expect(ev.caveats[1]!.chartQuotes).toEqual([
    "Final multiphasic CT addendum upgrades this to main portal vein tumor thrombosis (VP4).",
  ]);
  expect(ev.caveats[2]!.chartQuotes).toEqual(["Two untreated metastases."]);
});

test("CLEAR clear-reg-9 catches prior adjuvant pembrolizumab in RCC and ignores non-RCC or investigational placebo", () => {
  const clearRule: Rule = {
    id: "clear-reg-9",
    subject: { kind: "trial", id: "clear" },
    statedAs: "excluded",
    criterion: {
      all: [
        {
          not: {
            any: [
              {
                atom: "treatment",
                agentOrClass: "non-investigational-systemic-anticancer-therapy-for-rcc",
                settings: ["prior"],
              },
              { atom: "treatment", agentOrClass: "anti-vegf-therapy", settings: ["prior"] },
            ],
          },
        },
        {
          unless: {
            rule: {
              not: {
                atom: "treatment",
                agentOrClass: "systemic-investigational-anticancer-agent",
                settings: ["prior"],
              },
            },
            except: {
              all: [
                {
                  atom: "treatment",
                  agentOrClass: "investigational-anticancer-agent",
                  settings: ["prior", "adjuvant"],
                },
                {
                  atom: "text",
                  text: "the investigator can provide evidence of participant's randomization to placebo arm.",
                },
              ],
            },
          },
        },
      ],
    },
    reach: { kind: "all" },
    source: {
      kind: "registry",
      ref: "NCT02811861",
      path: "waves/wave01/in/clear.json",
      quote:
        "1. Participants who have received any systemic anticancer therapy for RCC, including anti-vascular endothelial growth factor (VEGF) therapy, or any systemic investigational anticancer agent. Prior adjuvant treatment with an investigational anticancer agent is not allowed unless the investigator can provide evidence of participant's randomization to placebo arm.",
      quoteSha256: "4ce2afc2fd0fb38655c356ad04dcca16dd3cc1a3e233b81667ec01bf729284e7",
    },
    trust: "checked",
    lost: [],
  };

  const rccChart: ChartRecord = {
    id: "rcc-relapse-test",
    situation: { cancer: "clear-cell-rcc", clinicalStage: ["IV"], phase: ["metastatic-first-line"] },
    facts: [
      {
        id: "f4",
        kind: "treatment",
        agent: "pembrolizumab",
        setting: "adjuvant",
        statusTreatment: "given",
        quote: "Completed one year of adjuvant pembrolizumab.",
        status: "live",
      },
    ],
  };

  const rccEval = evaluateTrialRules("clear", [clearRule], projectChartToPatient(rccChart, parents));
  expect(rccEval.caveats.map(c => c.ruleId)).toEqual(["clear-reg-9"]);
  expect(rccEval.caveats[0]!.reason).toBe("Trial excluded prior systemic anticancer therapy for RCC matching the stated history.");
  expect(rccEval.caveats[0]!.chartQuotes).toEqual(["Completed one year of adjuvant pembrolizumab."]);

  // Non-RCC cancer does not project RCC-specific systemic therapy
  const lungChart: ChartRecord = {
    ...rccChart,
    id: "lung-non-rcc",
    situation: { cancer: "lung-adenocarcinoma", clinicalStage: ["IV"] },
  };
  expect(evaluateTrialRules("clear", [clearRule], projectChartToPatient(lungChart, parents)).caveats).toEqual([]);

  // Investigational / placebo-blinded adjuvant agent does not falsely trigger non-investigational branch
  const investigationalRcc: ChartRecord = {
    ...rccChart,
    id: "rcc-investigational",
    facts: [
      {
        id: "f4",
        kind: "treatment",
        agent: "investigational adjuvant pembrolizumab vs placebo",
        setting: "adjuvant",
        statusTreatment: "given",
        quote: "Randomized in blinded adjuvant clinical trial.",
        status: "live",
      },
    ],
  };
  expect(evaluateTrialRules("clear", [clearRule], projectChartToPatient(investigationalRcc, parents)).caveats).toEqual([]);
});

test("prostate-scans: FDG+/PSMA- discordant liver lesion triggers checked TheraP therap-reg-17 caveat", () => {
  const therapRule: Rule = {
    id: "therap-reg-17",
    subject: { kind: "trial", id: "therap" },
    statedAs: "excluded",
    criterion: {
      not: {
        all: [
          { atom: "finding", finding: "fdg-positive-sites-of-disease", values: ["yes"] },
          {
            any: [
              { atom: "text", text: "FDG intensity > 68Ga-PSMA activity" },
              { atom: "text", text: "68Ga-PSMA SUVmax < 10" },
            ],
          },
        ],
      },
    },
    reach: { kind: "all" },
    source: {
      kind: "registry",
      ref: "NCT03392428",
      path: "waves/wave02/in/therap.json",
      quote: "2. Site(s) of disease that are FDG positive with minimal PSMA expression defined as FDG intensity > 68Ga-PSMA activity OR 68Ga-PSMA SUVmax < 10",
      quoteSha256: "1bf1f834edf86533acc355a049c0c8415b2bb4d91c6bc31463b35894b188ce54",
    },
    trust: "checked",
    lost: [],
  };

  const prostateScansChart: ChartRecord = {
    id: "prostate-scans",
    situation: {
      cancer: "prostate-mcrpc",
      ageBand: ["70-or-older"],
      prostateDiseaseState: ["mcrpc"],
      clinicalStage: ["IV"],
      phase: ["metastatic-later-line"],
      priorArpi: ["given"],
      priorTaxane: ["given"],
      psmaPet: ["positive"],
    },
    facts: [
      {
        id: "f13",
        kind: "text",
        schemaGap: "fdg-psma-discordant-lesion",
        quote: "New liver focus is intensely FDG avid with negligible PSMA uptake. Small and indeterminate on CT. Diagnostic liver imaging requested.",
        status: "live",
      },
    ],
  };

  const pt = projectChartToPatient(prostateScansChart, parents);
  expect(pt.facts["finding:fdg-positive-sites-of-disease"]).toEqual({ values: ["yes"] });
  expect(pt.facts["finding:fdg-psma-discordant-disease"]).toEqual({ values: ["yes"] });

  const normalized = normalizeTrialRule(therapRule);
  const evalRes = evaluateTrialRules("therap", normalized, pt);
  expect(evalRes.caveats.map(c => c.ruleId)).toEqual(["therap-reg-17"]);
  expect(evalRes.caveats[0]!.trialLabel).toBe("TheraP");
  expect(evalRes.caveats[0]!.reason).toContain("FDG/PSMA discordance");
  expect(evalRes.caveats[0]!.chartQuotes).toEqual([
    "New liver focus is intensely FDG avid with negligible PSMA uptake. Small and indeterminate on CT. Diagnostic liver imaging requested.",
  ]);
});

test("chart-skin: DCIS 1 mm anterior margin clearance projects marginClearanceMm and triggers 2 mm DCIS guideline caveat", () => {
  const chartSkin: ChartRecord = {
    id: "chart-skin",
    situation: {
      cancer: "ductal-carcinoma-in-situ",
      breastProcedure: ["conservation"],
      breastRtField: ["whole-breast"],
    },
    facts: [
      {
        id: "f5",
        kind: "number",
        quantity: "anterior-margin-clearance",
        value: 1,
        unit: "mm",
        quote: "Anterior clearance 1 mm, no ink on DCIS.",
        status: "live",
      },
    ],
  };

  const pt = projectChartToPatient(chartSkin, parents);
  expect(pt.facts[JSON.stringify(["marginClearanceMm", "mm"])]).toEqual({ min: 1, max: 1 });
  const evalRes = evaluateTrialRules("sso-astro-asco-dcis-margin", [DCIS_WBI_MARGIN_RULE], pt);
  expect(evalRes.caveats.map(c => c.ruleId)).toEqual(["sso-astro-asco-dcis-margin-2mm"]);
  expect(evalRes.caveats[0]!.reason).toContain("2 mm");
  expect(evalRes.caveats[0]!.reason).toContain("1 mm");
  expect(evalRes.caveats[0]!.reason).toContain("re-excision");
  expect(evalRes.caveats[0]!.chartQuotes).toEqual(["Anterior clearance 1 mm, no ink on DCIS."]);

  // >= 2 mm DCIS clearance does not trigger the caveat
  const wideMarginChart: ChartRecord = {
    ...chartSkin,
    id: "chart-skin-2mm",
    facts: [{ ...chartSkin.facts[0]!, value: 2, quote: "Anterior clearance 2 mm, no ink on DCIS." }],
  };
  expect(evaluateTrialRules("sso-astro-asco-dcis-margin", [DCIS_WBI_MARGIN_RULE], projectChartToPatient(wideMarginChart, parents)).caveats).toEqual([]);

  // Multiple margin facts: "<1 mm" followed by "5 mm" keeps "<1 mm" and its quote; "5 mm" followed by "1 mm" keeps "1 mm" and replaces the quote.
  const underOneThenFive = projectChartToPatient({
    ...chartSkin,
    id: "chart-skin-under1-then-5",
    facts: [
      { id: "m1", kind: "number", quantity: "radial-margin-clearance", value: 1, qualifier: "less-than", unit: "mm", quote: "Radial margin <1 mm.", status: "live" },
      { id: "m2", kind: "number", quantity: "superior-margin-clearance", value: 5, unit: "mm", quote: "Superior margin 5 mm.", status: "live" },
    ],
  }, parents);
  expect(underOneThenFive.facts[JSON.stringify(["marginClearanceMm", "mm"])]).toEqual({ max: 1 });
  expect(underOneThenFive.factQuotes?.[JSON.stringify(["marginClearanceMm", "mm"])]).toBe("Radial margin <1 mm.");

  const fiveThenOne = projectChartToPatient({
    ...chartSkin,
    id: "chart-skin-5-then-1",
    facts: [
      { id: "m1", kind: "number", quantity: "superior-margin-clearance", value: 5, unit: "mm", quote: "Superior margin 5 mm.", status: "live" },
      { id: "m2", kind: "number", quantity: "anterior-margin-clearance", value: 1, unit: "mm", quote: "Anterior margin 1 mm.", status: "live" },
    ],
  }, parents);
  expect(fiveThenOne.facts[JSON.stringify(["marginClearanceMm", "mm"])]).toEqual({ min: 1, max: 1 });
  expect(fiveThenOne.factQuotes?.[JSON.stringify(["marginClearanceMm", "mm"])]).toBe("Anterior margin 1 mm.");
});

test("Audit 01 S1 / Audit 09 S1: normalizeTrialRule re-encodes not{unless{X, except Y}} as unless{not X, except Y}", () => {
  const prevMalig = { atom: "finding" as const, finding: "previous malignancy", values: ["present"] };
  const skinCancer = { atom: "finding" as const, finding: "previous malignancy type", values: ["non-melanoma skin cancer"] };
  const invertedRule: Rule = {
    id: "pmid-21236730-previous-malignancy",
    subject: { kind: "trial", id: "trial-pmid-21236730" },
    statedAs: "excluded",
    criterion: { not: { unless: { rule: prevMalig, except: skinCancer } } },
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: "previous malignancy except non-melanoma skin cancer" },
    trust: "checked",
    lost: [],
  };

  const normalized = normalizeTrialRule(invertedRule);
  expect(normalized).toHaveLength(1);
  expect(hasNegatedUnless(normalized[0]!.criterion)).toBe(false);
  expect(normalized[0]!.criterion).toEqual({ unless: { rule: { not: prevMalig }, except: skinCancer } });

  // Patient holding only the excepted fact (non-melanoma skin cancer) must NOT get an exclusion caveat
  const onlyException = evaluateTrialRules("trial-pmid-21236730", normalized, {
    facts: { "finding:previous malignancy type": { values: ["non-melanoma skin cancer"] } },
  });
  expect(onlyException.caveats).toEqual([]);

  // Patient with previous malignancy that is NOT non-melanoma skin cancer DOES get the caveat
  const notExcepted = evaluateTrialRules("trial-pmid-21236730", normalized, {
    facts: {
      "finding:previous malignancy": { values: ["present"] },
      "finding:previous malignancy type": { values: ["melanoma"] },
    },
  });
  expect(notExcepted.caveats).toHaveLength(1);
  expect(notExcepted.caveats[0]!.reason).toContain("Trial excluded patients when previous malignancy is present");
  expect(notExcepted.caveats[0]!.reason).toContain("Trial made an exception when previous malignancy type is non melanoma skin cancer");
});

test("Audit 01 S4: two-sided numeric ranges preserve strict bounds (< / >)", () => {
  const ecogBelow3: Rule = {
    id: "ielsg20-reg-7",
    subject: { kind: "trial", id: "ielsg20" },
    statedAs: "required",
    criterion: { atom: "number", quantity: "ecogScore", unit: "score", min: 0, max: 3, maxExclusive: true },
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: "ECOG performance status < 3" },
    trust: "checked",
    lost: [],
  };
  const ecog34 = evaluateTrialRules("ielsg20", [ecogBelow3], {
    facts: { [JSON.stringify(["ecogScore", "score"])]: { min: 3, max: 4 } },
  });
  expect(ecog34.caveats).toHaveLength(1);
  expect(ecog34.caveats[0]!.reason).toBe(
    "Trial required ECOG performance status 0 to below 3; the stated situation is 3 to 4.",
  );
  expect(ecog34.caveats[0]!.reason).not.toContain("0 to 3");

  const minExclAtom = { atom: "number" as const, quantity: "age", unit: "years", min: 10, max: 20, minExclusive: true };
  const minExclReason = describeTrialCaveatReason(
    { ...ecogBelow3, id: "min-excl", criterion: minExclAtom },
    { ruleIds: ["min-excl"], atoms: [minExclAtom] },
    { facts: { [JSON.stringify(["age", "years"])]: { min: 10, max: 10 } } },
  );
  expect(minExclReason).toBe("Trial required age above 10 up to 20 years; the stated situation is 10 years.");

  const bothExclAtom = {
    atom: "number" as const,
    quantity: "age",
    unit: "years",
    min: 10,
    max: 20,
    minExclusive: true,
    maxExclusive: true,
  };
  const bothExclReason = describeTrialCaveatReason(
    { ...ecogBelow3, id: "both-excl", criterion: bothExclAtom },
    { ruleIds: ["both-excl"], atoms: [bothExclAtom] },
    { facts: { [JSON.stringify(["age", "years"])]: { min: 20, max: 20 } } },
  );
  expect(bothExclReason).toBe("Trial required age above 10 to below 20 years; the stated situation is 20 years.");
});

test("Audit 09 S2: normalizeTrialRule scopes KEYNOTE-024-only rules (reg-7, reg-8, reg-14) to keynote-024", () => {
  const mkRule = (id: string): Rule => ({
    id,
    subject: { kind: "trial", id: "keynote-024-189" },
    statedAs: "required",
    criterion: { atom: "dimension", dimension: "pdl1TumourCells", values: ["50-or-more"] },
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: id },
    trust: "checked",
    lost: [],
  });
  for (const id of ["keynote-024-189-reg-7", "keynote-024-189-reg-8", "keynote-024-189-reg-14"]) {
    const out = normalizeTrialRule(mkRule(id));
    expect(out).toHaveLength(1);
    expect(out[0]!.subject).toEqual({ kind: "trial", id: "keynote-024" });
  }
  // Shared rules (e.g. ECOG reg-4) remain on keynote-024-189
  expect(normalizeTrialRule(mkRule("keynote-024-189-reg-4"))[0]!.subject).toEqual({ kind: "trial", id: "keynote-024-189" });
});
