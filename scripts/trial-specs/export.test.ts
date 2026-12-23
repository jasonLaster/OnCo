import { describe, expect, it } from "vitest";
import type { DecisionGate } from "../../src/lib/reasoning/argument-schema";
import type { ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import type { Value } from "./assemble";
import type { Input } from "./inputs";
import {
  assertReleasablePayload,
  isWithheldClass, buildTrialSpecRow,
  classifyValue,
  isNegatedExclusionCriterion,
  semanticValueKey,
  validateCliOptions,
  valueKey,
  type SpecFile,
} from "./export";
import { extractPassageForPointer, passageHeading } from "./passages";

const REG_URL = "https://clinicaltrials.gov/study/NCT01234567";
const PAPER_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9999999/";

function fixture(): { specFile: SpecFile; values: Value[]; grades: Map<string, string> } {
  const spec: ProtocolSpec = {
    specId: "trial:demo-trial",
    origin: "authored",
    trialId: "demo-trial",
    studyLabel: "DEMO-1",
    nctId: "NCT01234567",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    fitness: { ageMin: 18, ecogMax: 1 },
    renal: { minCrCl: 60 },
    enrolled: { medianAge: 62 },
    diseaseGates: {
      otherCriteria: [
        { criterion: "Histologically confirmed breast cancer", requirement: "required" },
        { criterion: "Prior platinum chemotherapy", requirement: "excluded" },
      ],
    },
    sources: [
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Minimum age: 18 Years", checkedOn: "2026-12-22", supports: ["fitness.ageMin"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "ECOG performance status 0 or 1", checkedOn: "2026-12-22", section: "inclusion", supports: ["fitness.ecogMax"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Creatinine clearance >= 60 mL/min", checkedOn: "2026-12-22", section: "inclusion", supports: ["renal.minCrCl"] },
      { label: "PMID 12345678, full text", url: PAPER_URL, text: "Median age was 62 years", checkedOn: "2026-12-22", supports: ["enrolled.medianAge"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Histologically confirmed breast cancer", checkedOn: "2026-12-22", section: "inclusion", supports: ["diseaseGates.otherCriteria[0]"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Prior platinum chemotherapy", checkedOn: "2026-12-22", section: "exclusion", supports: ["diseaseGates.otherCriteria[1]"] },
    ],
  };

  const gate: DecisionGate = {
    id: "trial-gate-demo-trial",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    claimIds: ["claim-demo-1"],
    resultIds: ["res-demo-1"],
    specIds: ["trial:demo-trial"],
    branches: {
      met: "The patient satisfies this entry rule of DEMO-1.",
      unmet: "The patient would not have satisfied this entry rule of DEMO-1.",
    },
    reversalTriggers: [{ factKind: "organ-fitness", condition: { kind: "protocol", specId: "trial:demo-trial", path: "fitness.ecogMax" } }],
  };

  const values: Value[] = [
    { trialId: "demo-trial", path: "fitness.ageMin", value: 18, quote: "Minimum age: 18 Years", src: "registry", code: true },
    { trialId: "demo-trial", path: "fitness.ecogMax", value: 1, quote: "ECOG performance status 0 or 1", src: "registry" },
    { trialId: "demo-trial", path: "renal.minCrCl", value: 60, quote: "Creatinine clearance >= 60 mL/min", src: "registry" },
    { trialId: "demo-trial", path: "enrolled.medianAge", value: 62, quote: "Median age was 62 years", src: "paper" },
    { trialId: "demo-trial", path: "diseaseGates.otherCriteria[0]", value: { criterion: "Histologically confirmed breast cancer", requirement: "required" }, quote: "Histologically confirmed breast cancer", src: "registry", code: true },
    { trialId: "demo-trial", path: "diseaseGates.otherCriteria[1]", value: { criterion: "Prior platinum chemotherapy", requirement: "excluded" }, quote: "Prior platinum chemotherapy", src: "registry" },
    { trialId: "demo-trial", path: "gate", value: { pivotalRule: gate.reversalTriggers[0].condition, claims: ["Claim 1"] }, quote: "", src: "edition" },
  ];

  const grades = new Map<string, string>([
    [valueKey(values[0]), "OK"],
    [valueKey(values[1]), "OK"],
    [valueKey(values[2]), "P1"], // Audit-rejected
    [valueKey(values[3]), "OK"], // Paper-quoted model value: HELD even though audited OK!
    [valueKey(values[4]), "P2"], // Code-copied P2: releasable
    // values[5] deliberately omitted from grades -> ungraded ("missing") -> excluded!
    [valueKey(values[6]), "OK"],
  ]);

  return {
    specFile: {
      spec,
      gate,
      gaps: ["cardiac: no value read from the sources."],
      dropped: [{ field: "hepatic.childPugh", why: "quote is not verbatim in its source" }],
    },
    values,
    grades,
  };
}

describe("trial-specs export release rules", () => {
  it("classifies code-copied and registry-model OK/P2 as releasable, and holds paper or rejected values", () => {
    const base = { trialId: "t1", path: "fitness.ageMin", value: 18, quote: "q" };
    expect(classifyValue({ ...base, src: "registry", code: true }, "OK")).toBe("code-copied");
    expect(classifyValue({ ...base, src: "registry", code: true }, "P2")).toBe("code-copied");
    expect(classifyValue({ ...base, src: "registry" }, "OK")).toBe("registry-model");
    expect(classifyValue({ ...base, src: "registry" }, "P2")).toBe("registry-model");

    // Held: paper-quoted values are NEVER releasable regardless of grade or code flag.
    expect(classifyValue({ ...base, src: "paper" }, "OK")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper" }, "P2")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper" }, "P1")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper", code: true }, "OK")).toBe("held-paper-model");

    // Rejected or ungraded: NEVER releasable.
    expect(classifyValue({ ...base, src: "registry", code: true }, "P1")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, "P1")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, "missing")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, undefined)).toBe("rejected-or-ungraded");

    // Gate: only when audited OK/P2.
    expect(classifyValue({ ...base, path: "gate", src: "edition" }, "OK")).toBe("gate");
    expect(classifyValue({ ...base, path: "gate", src: "edition" }, "P1")).toBe("rejected-or-ungraded");
  });

  it("exports only releasable values, excludes paper-quoted and P1/ungraded values, and records gaps", () => {
    const { specFile, values, grades } = fixture();
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;

    const { row, payload } = res;
    expect(row.codeValueCount).toBe(2);
    expect(row.modelValueCount).toBe(1);
    expect(row.heldValueCount).toBe(1);
    expect(row.rejectedValueCount).toBe(2);
    expect(row.hasGate).toBe(true);

    // Paper-quoted value (enrolled.medianAge) and its PMC source MUST be gone.
    expect(payload.spec.enrolled).toBeUndefined();
    expect(payload.spec.sources.every(s => s.url.startsWith("https://clinicaltrials.gov/"))).toBe(true);
    expect(JSON.stringify(payload)).not.toContain(PAPER_URL);
    expect(JSON.stringify(payload)).not.toContain("Median age was 62");

    // P1-rejected renal.minCrCl and ungraded otherCriteria[1] MUST be gone.
    expect(payload.spec.renal).toBeUndefined();
    expect(payload.spec.diseaseGates?.otherCriteria).toHaveLength(1);
    expect(JSON.stringify(payload)).not.toContain("Prior platinum chemotherapy");

    // Surviving values carry fillMethod, grade, and valid sourceIndex into spec.sources.
    expect(payload.values.map(v => [v.path, v.fillMethod, v.grade])).toEqual([
      ["fitness.ageMin", "code-copied", "OK"],
      ["fitness.ecogMax", "registry-model", "OK"],
      ["diseaseGates.otherCriteria[0]", "code-copied", "P2"],
    ]);

    // Gaps explain both original missing fields and held/excluded values.
    expect(payload.gaps).toContain("cardiac: no value read from the sources.");
    expect(payload.gaps.some(g => g.includes("1 paper-quoted model value held"))).toBe(true);
    expect(payload.gaps.some(g => g.includes("2 values excluded after audit"))).toBe(true);
  });

  it("drops a decision gate whose pivotal rule was paper-quoted or audit-rejected", () => {
    const { specFile, values, grades } = fixture();
    // Reject the pivotal rule fitness.ecogMax
    grades.set(valueKey(values[1]), "P1");
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    expect(res.row.hasGate).toBe(false);
    expect(res.payload.gate).toBeUndefined();
  });

  it("skips a trial when only paper-quoted or rejected values remain", () => {
    const { specFile, values, grades } = fixture();
    grades.set(valueKey(values[0]), "P1");
    grades.set(valueKey(values[1]), "P1");
    grades.set(valueKey(values[4]), "P1");
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("skipped");
    if (res.status === "skipped") {
      expect(res.reason).toBe("unlandable");
      expect(res.counts.heldPaperModel).toBe(1);
    }
  });

  it("assertReleasablePayload throws if a non-registry source ever leaks", () => {
    const { specFile, values, grades } = fixture();
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    const tampered = structuredClone(res.payload);
    tampered.spec.sources[0].url = PAPER_URL;
    expect(() => assertReleasablePayload(tampered)).toThrow(/non-registry source/);
  });

  it("drops values and gates that current assemble() no longer emits", () => {
    const { specFile, values, grades } = fixture();
    // Simulate current assemble() no longer emitting fitness.ecogMax (the pivotal rule)
    const currentEmittedKeys = new Set(
      values.filter(v => v.path !== "fitness.ecogMax").map(semanticValueKey),
    );
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades, {
      currentHasSpec: true,
      currentHasPivotal: false,
      currentEmittedKeys,
    });
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    expect(res.payload.values.some(v => v.path === "fitness.ecogMax")).toBe(false);
    expect(res.payload.spec.fitness?.ecogMax).toBeUndefined();
    expect(res.row.hasGate).toBe(false);
    expect(res.payload.gate).toBeUndefined();

    // If current assemble() produces no spec at all, the trial is skipped.
    const gone = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades, {
      currentHasSpec: false,
    });
    expect(gone.status).toBe("skipped");
  });

  it("excludes any value rejected (P1) by an earlier or arm audit run, even with a shifted array index", () => {
    const { specFile, values, grades } = fixture();
    // otherCriteria[0] is graded P2 in main audit.json, but rejected as otherCriteria[2] in an arm audit:
    const shiftedArmP1 = semanticValueKey({ ...values[4], path: "diseaseGates.otherCriteria[2]" });
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades, {
      rejectedInAnyAudit: new Set([shiftedArmP1]),
    });
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    expect(res.payload.values.some(v => v.path.startsWith("diseaseGates.otherCriteria"))).toBe(false);
    expect(res.payload.spec.diseaseGates?.otherCriteria).toBeUndefined();
  });

  it("withholds the classes the schema cannot state faithfully", () => {
    expect(isWithheldClass("arms[0].schedules[0]", { cycles: 6 })).toBe(true);
    expect(isWithheldClass("cns.policy", "asymptomatic-allowed")).toBe(true);
    expect(isWithheldClass("cns.policy", "excluded")).toBe(false);
    expect(isWithheldClass("diseaseGates.operability", "operable")).toBe(true);
    expect(isWithheldClass("diseaseGates.operability", { requirement: "operable", text: "Resected" })).toBe(true);
    expect(isWithheldClass("diseaseGates.operability", { requirement: "unresectable", text: "Unresectable" })).toBe(false);
    expect(isWithheldClass("biomarkerGates[0]", { requirement: "testing-required" })).toBe(true);
    expect(isWithheldClass("arms[0]", { label: "A" })).toBe(false);
  });

  it("emits verbatim code-copied passages for withheld classes while keeping typed values withheld", () => {
    const { specFile, values, grades } = fixture();
    const regInput: Input = {
      trialId: "demo-trial",
      name: "DEMO-1",
      stratum: "breast",
      checkedOn: "2026-12-22",
      registry: {
        nct: "NCT01234567",
        protocolPosted: false,
        arms: [
          {
            key: "arm1",
            label: "Arm A (Drug X)",
            type: "EXPERIMENTAL",
            description: "Drug X 100 mg IV Q3W for up to 6 cycles in the induction phase, followed by maintenance until progression.",
          },
        ],
        text: [
          "## Arms",
          "arm1 [EXPERIMENTAL] Arm A (Drug X): Drug X 100 mg IV Q3W for up to 6 cycles in the induction phase, followed by maintenance until progression.",
          "## Eligibility criteria",
          "Inclusion Criteria:",
          "",
          "Cohort A (Biomarker-selected):",
          "",
          "* Tumor tissue must be submitted for central PD-L1 testing prior to randomization.",
          "* Patients must have undergone complete R0 surgical resection within 8 weeks.",
          "",
          "Exclusion Criteria:",
          "",
          "* Active or untreated brain metastases, except:",
          "",
          "  * Asymptomatic treated metastases stable for \\>= 4 weeks",
          "  * Off systemic steroids for at least 14 days",
        ].join("\n"),
      },
    };

    specFile.spec!.arms = [
      { key: "arm1", label: "Arm A (Drug X)", role: "experimental", schedules: [{ cycles: 6 }, { cycles: 6 }] },
    ];
    specFile.spec!.cns = { policy: "treated-stable-only" };
    specFile.spec!.diseaseGates!.operability = {
      requirement: "operable",
      text: "Patients must have undergone complete R0 surgical resection within 8 weeks.",
    };
    specFile.spec!.biomarkerGates = [{ marker: "PD-L1", requirement: "testing-required" }];

    const extraValues: Value[] = [
      {
        trialId: "demo-trial",
        path: "arms[0].schedules[0]",
        value: { cycles: 6 },
        quote: "Drug X 100 mg IV Q3W for up to 6 cycles",
        src: "registry",
      },
      // Duplicate schedule pointer on same arm should dedupe to a single passage
      {
        trialId: "demo-trial",
        path: "arms[0].schedules[1]",
        value: { cycles: 6 },
        quote: "for up to 6 cycles in the induction phase",
        src: "registry",
      },
      {
        trialId: "demo-trial",
        path: "cns.policy",
        value: "treated-stable-only",
        quote: "Asymptomatic treated metastases stable for >= 4 weeks",
        src: "registry",
      },
      {
        trialId: "demo-trial",
        path: "diseaseGates.operability",
        value: { requirement: "operable", text: "Patients must have undergone complete R0 surgical resection within 8 weeks." },
        quote: "Patients must have undergone complete R0 surgical resection within 8 weeks.",
        src: "registry",
      },
      {
        trialId: "demo-trial",
        path: "biomarkerGates[0]",
        value: { marker: "PD-L1", requirement: "testing-required" },
        quote: "Tumor tissue must be submitted for central PD-L1 testing prior to randomization.",
        src: "registry",
      },
      // Paper-quoted withheld pointer must NEVER emit a passage
      {
        trialId: "demo-trial",
        path: "biomarkerGates[1]",
        value: { marker: "HER2", requirement: "testing-required" },
        quote: "HER2 testing was performed centrally.",
        src: "paper",
      },
    ];

    for (const v of extraValues) {
      values.push(v);
      grades.set(valueKey(v), "OK");
    }

    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades, { input: regInput });
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;

    const { payload } = res;
    // Typed values remain withheld from spec and values
    expect(payload.spec.cns).toBeUndefined();
    expect(payload.spec.diseaseGates?.operability).toBeUndefined();
    expect(payload.spec.biomarkerGates).toBeUndefined();
    expect(payload.spec.arms?.[0]?.schedules).toBeUndefined();
    expect(payload.values.some(v => v.path.includes("schedules") || v.path === "cns.policy" || v.path === "diseaseGates.operability" || v.path.startsWith("biomarkerGates"))).toBe(false);

    // Four deduplicated passages emitted (schedule, cns, surgery, testing)
    expect(payload.passages).toHaveLength(4);

    // 1. Schedule with cap: whole arm description, label + type in leadIns, never truncated
    const sched = payload.passages!.find(p => p.topic === "schedule")!;
    expect(sched.heading).toBe("Registry description of arm Arm A (Drug X)");
    expect(sched.section).toBeUndefined();
    expect(sched.leadIns).toEqual(["Arm A (Drug X) (Experimental)"]);
    expect(sched.text).toContain("for up to 6 cycles in the induction phase, followed by maintenance until progression.");

    // 2. Exclusion item with sub-item exceptions: includes parent + all sub-items + unescaped markdown
    const cns = payload.passages!.find(p => p.topic === "cns")!;
    expect(cns.heading).toBe("Registry text about brain or CNS metastases");
    expect(cns.section).toBe("exclusion");
    expect(cns.text).toContain("Active or untreated brain metastases, except:");
    expect(cns.text).toContain("Asymptomatic treated metastases stable for >= 4 weeks");
    expect(cns.text).toContain("Off systemic steroids for at least 14 days");
    expect(cns.text).not.toContain("\\>=");

    // 3. Cohort lead-in preserved for testing & surgery
    const testing = payload.passages!.find(p => p.topic === "testing")!;
    expect(testing.heading).toBe("Registry text about biomarker testing");
    expect(testing.section).toBe("inclusion");
    expect(testing.leadIns).toEqual(["Cohort A (Biomarker-selected):"]);

    const surgery = payload.passages!.find(p => p.topic === "surgery")!;
    expect(surgery.heading).toBe("Registry text about surgery");
    expect(surgery.section).toBe("inclusion");
    expect(surgery.leadIns).toEqual(["Cohort A (Biomarker-selected):"]);

    // 4. Neutral headings never contain verdict words
    const verdictWord = /\b(allowed|excluded|required|operable)\b/i;
    for (const p of payload.passages!) {
      expect(p.heading).not.toMatch(verdictWord);
    }
    expect(passageHeading("cns")).not.toMatch(verdictWord);
    expect(passageHeading("surgery")).not.toMatch(verdictWord);
    expect(passageHeading("testing")).not.toMatch(verdictWord);
  });

  it("files a 'will be excluded' lead-in as exclusion", () => {
    const quote = "Active or untreated brain metastases";
    const text = `## Eligibility criteria\n\nKey Inclusion Criteria:\n\n* Adults\n\nKey Exclusion Criteria:\n\nA patient who meets any of the following criteria will be excluded from the study:\n\n* ${quote}\n`;
    const res = extractPassageForPointer({ path: "cns.policy", value: "required", quote }, {} as ProtocolSpec,
      { trialId: "t", checkedOn: "2026-12-22", registry: { nct: "NCT00000000", text, arms: [] } } as unknown as Input);
    expect(res.ok && res.passage.section).toBe("exclusion");
  });

  it("omits a passage whose exclusion heading is fused to its first bullet", () => {
    const quote = "Active or untreated brain metastases";
    const text = `## Eligibility criteria\n\nInclusion Criteria:\n\n* Adults\n\nExclusion Criteria:• ${quote}\n`;
    const res = extractPassageForPointer({ path: "cns.policy", value: "required", quote }, {} as ProtocolSpec,
      { trialId: "t", checkedOn: "2026-12-22", registry: { nct: "NCT00000000", text, arms: [] } } as unknown as Input);
    expect(res.ok).toBe(false);
  });

  it("omits a passage when section cannot be determined or quote appears more than once", () => {
    const { specFile } = fixture();
    const ambiguousInput: Input = {
      trialId: "demo-trial",
      name: "DEMO-1",
      stratum: "breast",
      checkedOn: "2026-12-22",
      registry: {
        nct: "NCT01234567",
        protocolPosted: false,
        arms: [],
        text: [
          "## Eligibility criteria",
          "Inclusion Criteria:",
          "* Complete resection within 6 weeks",
          "Exclusion Criteria:",
          "* Active infection",
          "ELIGIBILITY CRITERIA FOR STEP 1:",
          "* Must have central biomarker assay completed",
          "Inclusion Criteria:",
          "* Complete resection within 6 weeks",
        ].join("\n"),
      },
    };
    const dup = extractPassageForPointer(
      { path: "diseaseGates.operability", value: { requirement: "operable" }, quote: "Complete resection within 6 weeks" },
      specFile.spec!,
      ambiguousInput,
    );
    expect(dup).toEqual({ ok: false, reason: "ambiguous-quote-location" });

    // Step 1 resets section so Exclusion Criteria from Step 0 does NOT leak into Step 1
    const noSec = extractPassageForPointer(
      { path: "biomarkerGates[0]", value: { marker: "PAM50", requirement: "testing-required" }, quote: "Must have central biomarker assay completed" },
      specFile.spec!,
      ambiguousInput,
    );
    expect(noSec).toEqual({ ok: false, reason: "no-section-heading" });
  });

  it("omits excluded-type otherCriteria whose text is itself negated", () => {
    expect(
      isNegatedExclusionCriterion("diseaseGates.otherCriteria[3]", {
        criterion: "6.1 No history of other malignancy within the past 4 years",
        requirement: "excluded",
      }),
    ).toBe(true);
    expect(
      isNegatedExclusionCriterion("diseaseGates.otherCriteria[0]", {
        criterion: "Prior platinum chemotherapy",
        requirement: "excluded",
      }),
    ).toBe(false);
    expect(
      isNegatedExclusionCriterion("diseaseGates.otherCriteria[0]", {
        criterion: "No prior chemotherapy",
        requirement: "required",
      }),
    ).toBe(false);

    const { specFile, values, grades } = fixture();
    // Replace otherCriteria[0] with a negated exclusion like bwel's
    const negatedCrit = { criterion: "Patients must have no uncontrolled infection.", requirement: "excluded" as const };
    specFile.spec!.diseaseGates!.otherCriteria![0] = negatedCrit;
    specFile.spec!.sources[4].text = negatedCrit.criterion;
    values[4] = { ...values[4], value: negatedCrit, quote: negatedCrit.criterion };
    grades.set(valueKey(values[4]), "OK");

    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    expect(res.payload.spec.diseaseGates?.otherCriteria).toBeUndefined();
    expect(JSON.stringify(res.payload)).not.toContain("No diabetes mellitus");
  });

  it("refuses --prune with a --wave subset and enables pruning by default on full syncs", () => {
    expect(() => validateCliOptions({ waves: ["/tmp/wave01"], prune: true })).toThrow(/Refusing --prune/);
    expect(validateCliOptions({ waves: ["/tmp/wave01"], prune: false })).toEqual({ shouldPrune: false });
    expect(validateCliOptions({ waves: [], prune: false })).toEqual({ shouldPrune: true });
    expect(validateCliOptions({ waves: [], prune: true })).toEqual({ shouldPrune: true });
    expect(validateCliOptions({ waves: [], prune: false, noPrune: true })).toEqual({ shouldPrune: false });
  });
});
