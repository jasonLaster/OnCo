import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { CareEventSchema, diffCareVisits, projectCareState, replayLiteratureShift, type CareEvent } from "./care-timeline";
import { evaluateDecision } from "./decision";
import { contextSafetyFindings } from "./patient-safety";
import { tumorBoard } from "./tumor-board";

// Synthetic histories only. The decision models, safety rules and evidence cuts are the corpus's.
const g = argumentGraph();
const model = (id: string) => decisionModels.find(m => m.id === id)!;
const day = (id: string, effectiveAt = "2025-01-01", knownAt = effectiveAt) => ({ id, effectiveAt, knownAt });
const jan = { asOfClinical: "2025-01-01" };
const feb = { asOfClinical: "2025-02-01" };
const march = { asOfClinical: "2025-03-01" };
const uro = model("urothelial-treatment-decision");
const diagnosis: CareEvent = {
  ...day("diagnosis"), kind: "diagnosis", cancerId: "urothelial",
  facts: { phase: "metastatic-first-line", platinumFitness: "cisplatin" },
};
const crcl = (id: string, value: number, date = jan.asOfClinical) =>
  ({ ...day(id, date), kind: "observation" as const, metric: "crcl", unit: "mL/min", value });

describe("what the team knew on a clinical date", () => {
  it("keeps the initial report, late biopsy, correction and retraction independently replayable", () => {
    const events: CareEvent[] = [
      { ...day("initial"), kind: "diagnosis", cancerId: "breast-cancer", stage: "III" },
      { ...day("biopsy", "2025-01-01", "2025-01-08"), kind: "specimen", specimen: "tissue", site: "breast",
        findings: { receptorStatus: "triple-negative" }, method: "IHC" },
      { ...day("amend", "2025-01-01", "2025-01-12"), kind: "specimen", specimen: "tissue", site: "breast",
        supersedesEventId: "biopsy", findings: { receptorStatus: "her2-positive" }, method: "ISH" },
      { ...day("remove", "2025-01-01", "2025-01-14"), kind: "retraction", supersedesEventId: "amend", reason: "Wrong specimen" },
      { ...day("future", "2025-03-01", "2025-01-01"), kind: "progression", sites: ["local"] },
    ];
    const original = structuredClone(events);
    const replay = (asOfKnown: string) => projectCareState([...events].reverse(), { ...jan, asOfKnown });
    const receptor = (date: string) => replay(date).toPatientInput({ cancer: "breast-cancer" }).patient.receptorStatus;
    expect(receptor("2025-01-01")).toBeUndefined();
    expect(receptor("2025-01-08")).toEqual(["triple-negative"]);
    expect(receptor("2025-01-12")).toEqual(["her2-positive"]);
    expect(replay("2025-01-14").events.map(e => e.id)).toEqual(["initial"]);
    expect(receptor("2025-01-08")).toEqual(["triple-negative"]);
    expect(events).toEqual(original);
  });

  it("does not choose a winner from conflicting measurements, including across specimens", () => {
    const events: CareEvent[] = [
      crcl("one", 42), crcl("two", 68),
      { ...day("plasma"), kind: "specimen", specimen: "plasma-ctdna", site: "blood",
        findings: { mismatchRepair: "proficient", her2Status: "not-amplified" } },
      { ...day("tissue"), kind: "specimen", specimen: "tissue", site: "colon",
        findings: { mismatchRepair: "deficient", her2Status: "amplified" } },
    ];
    const state = projectCareState(events, jan);
    expect(state.conflictingObservations.map(c => c.metric).sort()).toEqual(["crcl", "her2Status", "mismatchRepair"]);
    expect(state.conflictingObservations.find(c => c.metric === "her2Status")?.eventIds).toEqual(["plasma", "tissue"]);
    const input = state.toPatientInput({ cancer: "colorectal", renalFunction: ["crcl-60-or-higher"], mismatchRepair: ["proficient"] });
    expect(input.atoms.creatinineClearanceMlMin).toBeUndefined();
    expect(input.patient).toEqual({ cancer: "colorectal", specimenSource: ["tissue"] });
    const fixed = projectCareState([...events, { ...crcl("verified", 42), supersedesEventId: "two" }], jan);
    expect(fixed.latestObservations.crcl.value).toBe(42);
    expect(fixed.conflictingObservations).toHaveLength(2);
  });

  it("withholds equivocal HER2 and a plasma-only negative driver call", () => {
    const pending = projectCareState([{
      ...day("ihc"), kind: "specimen", site: "breast", specimen: "tissue", assay: "ihc-2+",
      equivocal: true, reflexStatus: "pending", findings: { receptorStatus: "her2-positive" },
    }], jan).toPatientInput({ cancer: "breast-cancer", receptorStatus: ["her2-positive"] });
    expect(pending.patient.receptorStatus).toBeUndefined();
    expect(pending.patient.her2Reflex).toEqual(["ihc-2-pending-ish"]);
    const plasma = projectCareState([{
      ...day("liquid"), kind: "specimen", site: "blood", specimen: "plasma-ctdna", findings: { driverAlteration: "no-egfr-alk" },
    }], jan).toPatientInput({ cancer: "nsclc" });
    expect(plasma.patient.driverAlteration).toBeUndefined();
  });

  it("rejects invalid dates, duplicate IDs, dangling and cyclic history even before it becomes visible", () => {
    const lab = crcl("one", 68);
    expect(CareEventSchema.safeParse({ ...lab, effectiveAt: "2025-02-29" }).success).toBe(false);
    expect(CareEventSchema.safeParse({ ...lab, knownAt: "2025-01" }).success).toBe(false);
    expect(CareEventSchema.safeParse({ ...day("x"), kind: "retraction", reason: "error" }).success).toBe(false);
    expect(() => projectCareState([lab, lab], jan)).toThrow(/duplicate/i);
    expect(() => projectCareState([{ ...lab, supersedesEventId: "gone" }], jan)).toThrow(/dangling/i);
    expect(() => projectCareState([
      { ...lab, supersedesEventId: "two" }, { ...crcl("two", 68, "2025-02-01"), supersedesEventId: "one" },
    ], jan)).toThrow(/cycle/i);
    expect(() => projectCareState([lab, { ...crcl("two", 59), supersedesEventId: "one" },
      { ...crcl("three", 68), supersedesEventId: "one" }], jan)).toThrow(/fork/i);
  });
});

describe("exposures are courses, not an inferred resistance history", () => {
  it.each([
    ["intolerance", false, "intolerant"], ["planned-completion", false, "completed"], ["progression", true, "progressed"],
    ["patient-preference", false, undefined], ["other", false, undefined],
  ] as const)("keeps the outcome %s", (reason, exhausted, outcome) => {
    const events: CareEvent[] = [
      { ...day("s"), kind: "treatment-start", drugs: ["trastuzumab-deruxtecan"], line: 2 },
      { ...day("e", "2025-02-01"), kind: "treatment-stop", startEventId: "s", reason, lastDoseDate: "2025-01-31" },
    ];
    expect(projectCareState(events, jan).activeMedicines).toEqual(["trastuzumab-deruxtecan"]);
    const state = projectCareState(events, march);
    expect(state.activeMedicines).toEqual([]);
    expect(state.priorExposures).toMatchObject([{
      drug: "trastuzumab-deruxtecan", classes: ["her2-adc", "top1i-adc"], payload: "top1i-adc", classExhausted: exhausted,
      stopReason: reason, lastDoseDate: "2025-01-31", treatmentFreeIntervalDays: 29, treatmentFreeIntervalMonths: 1,
    }]);
    const input = state.toPatientInput({ cancer: "breast-cancer" });
    expect(input.priorLines?.[0].outcome).toBe(outcome);
    expect(input.priorDrugs).toEqual(["trastuzumab-deruxtecan"]);
    expect(input.treatmentFreeInterval).toBe(exhausted ? "on-treatment" : undefined);
    expect(input.atoms.monthsSinceLastDose).toBeUndefined();
  });

  it("expands regimens, retains a stop pointing at a corrected start and handles a partial stop", () => {
    const events: CareEvent[] = [
      { ...day("s"), kind: "treatment-start", regimenId: "r-chop" },
      { ...day("s2", "2025-01-01", "2025-01-22"), kind: "treatment-start", supersedesEventId: "s", regimenId: "r-chop", line: 1 },
      { ...day("part", "2025-01-10"), kind: "treatment-stop", drugs: ["vincristine"], reason: "intolerance" },
      { ...day("e", "2025-02-01"), kind: "treatment-stop", startEventId: "s", reason: "planned-completion" },
    ];
    const during = projectCareState(events, { asOfClinical: "2025-01-20" });
    expect(during.activeMedicines).toContain("doxorubicin");
    expect(during.activeMedicines).not.toContain("vincristine");
    const after = projectCareState(events, feb);
    expect(after.activeMedicines).toEqual([]);
    expect(after.priorExposures.find(e => e.drug === "vincristine")?.stopReason).toBe("intolerance");
    expect(after.cumulativeDoses.doxorubicin.total).toBe("unknown");
  });

  it("sums like units, prefers actual dose, and never uses planned cycles or zero to fill a gap", () => {
    const events: CareEvent[] = [
      { ...day("a"), kind: "treatment-start", drugs: ["doxorubicin"], dosePerCycleMgPerM2: 50, plannedCycles: 6 },
      { ...day("a-end", "2025-01-10"), kind: "treatment-stop", startEventId: "a", reason: "intolerance", cyclesCompleted: 2 },
      { ...day("b"), kind: "treatment-start", regimenId: "bep", dosePerCycleMgPerM2: { cisplatin: 80 }, dosePerCycleUnits: { bleomycin: 30 } },
      { ...day("b-end", "2025-01-12"), kind: "treatment-stop", startEventId: "b", reason: "other", cyclesCompleted: 2,
        cumulativeDoseMgPerM2: { cisplatin: 150 } },
      { ...day("c", "2025-01-14"), kind: "treatment-stop", drugs: ["doxorubicin", "cisplatin", "bleomycin"], reason: "planned-completion",
        cumulativeDoseMgPerM2: { doxorubicin: 60, cisplatin: 100 }, cumulativeDoseUnits: { bleomycin: 20 } },
      { ...day("d", "2025-02-02"), kind: "treatment-start", drugs: ["doxorubicin"], plannedCycles: 3, dosePerCycleMgPerM2: 50 },
      { ...day("d-end", "2025-02-23"), kind: "treatment-stop", startEventId: "d", reason: "intolerance" },
    ];
    const known = projectCareState(events, feb);
    expect(known.cumulativeDoses).toMatchObject({
      doxorubicin: { unit: "mg/m²", total: 160 }, cisplatin: { total: 250 }, bleomycin: { unit: "units", total: 80 },
    });
    expect(known.toPatientInput({ cancer: "dlbcl" }).atoms).toMatchObject({ priorDoxorubicinMgM2: 160, priorCisplatinMgM2: 250 });
    const incomplete = projectCareState(events, march);
    expect(incomplete.cumulativeDoses.doxorubicin).toMatchObject({
      total: "unknown", knownTotal: 160, hasUnknownCourses: true, unknownCourseIds: ["d-end"],
    });
    expect(incomplete.toPatientInput({ cancer: "dlbcl" }).atoms.priorDoxorubicinMgM2).toBeUndefined();
  });

  it("distinguishes elapsed time from time to documented recurrence", () => {
    const events: CareEvent[] = [
      { ...day("last"), kind: "treatment-stop", drugs: ["cisplatin"], reason: "planned-completion" },
      { ...day("relapse", "2025-02-01"), kind: "progression", sites: ["local"] },
    ];
    expect(projectCareState(events, jan).toPatientInput(uro.situation).atoms.platinumFreeMonths).toBeUndefined();
    const later = projectCareState(events, march);
    expect(later.priorExposures[0].treatmentFreeIntervalMonths).toBe(2);
    expect(later.toPatientInput(uro.situation).atoms.platinumFreeMonths).toBe(1);
    expect(later.priorExposures[0].classExhausted).toBe(false);
  });

  it("retains field anatomy, procedures, pregnancy and active comedications", () => {
    const events: CareEvent[] = [
      { ...day("rt"), kind: "radiotherapy-field", totalGy: 40, fractions: 15, endDate: "2025-01-24", site: "pelvic" },
      { ...day("surgery"), kind: "procedure", procedure: "surgery", margins: "negative", nodes: 2 },
      { ...day("preg"), kind: "comorbidity-or-context", context: "pregnancy", value: "pregnant" },
      { ...day("other"), kind: "comorbidity-or-context", context: "comedication", drugId: "warfarin", value: "active" },
      { ...day("off", "2025-02-01"), kind: "comorbidity-or-context", context: "comedication", drugId: "warfarin", value: "stopped" },
    ];
    const during = projectCareState(events, jan);
    expect(during.radiotherapyFields).toMatchObject([{ site: "pelvic", active: true, effectiveAt: "2025-01-01" }]);
    expect(during.activeMedicines).toEqual(["warfarin"]);
    const input = during.toPatientInput({ cancer: "breast-cancer" });
    expect(input.patient.pregnancyStatus).toEqual(["pregnant"]);
    expect(input.patient.anticoagulation).toEqual(["therapeutic"]);
    expect(input.timeline.clinicalFlags).toEqual([
      expect.objectContaining({ kind: "radiotherapy-in-pregnancy", severity: "contraindicated", eventIds: ["rt"] }),
    ]);
    const later = projectCareState(events, feb);
    expect(later.radiotherapyFields[0].active).toBe(false);
    expect(later.activeMedicines).toEqual([]);
  });
});

describe("two visits, one edition", () => {
  it("ages counts and clearance at the clinical date, keeps eGFR distinct, and never lets age reassure", () => {
    const events: CareEvent[] = [diagnosis, crcl("renal", 42),
      { ...day("blood"), kind: "observation", metric: "anc", value: 1.2, unit: "10^9/L" },
      { ...day("filter", "2025-02-01"), kind: "observation", metric: "egfr", value: 70, unit: "mL/min/1.73m²" },
    ];
    const day30 = projectCareState(events, { asOfClinical: "2025-01-31", asOfKnown: "2025-05-01" });
    expect(day30.latestObservations.anc).toMatchObject({ stale: true, carriedForward: true, freshnessDays: 14 });
    expect(day30.latestObservations.crcl.stale).toBe(false);
    expect(day30.toPatientInput(uro.situation).atoms).toMatchObject({ anc: 1200, creatinineClearanceMlMin: 42 });
    const later = projectCareState(events, feb);
    expect(later.latestObservations.crcl).toMatchObject({ stale: true, carriedForward: true });
    expect(later.repeatRequired).toEqual(["anc", "crcl"]);
    // A low clearance and a low count are still read until repeated, so their age alone changes nothing.
    expect(later.toPatientInput(uro.situation).atoms).toEqual({ anc: 1200, creatinineClearanceMlMin: 42, egfr: 70 });
    expect(diffCareVisits(events, jan, feb, uro, g).drivingEvents.map(e => e.id)).not.toContain("renal");
    const reassuring: CareEvent[] = [diagnosis, crcl("renal", 68)];
    const aged = projectCareState(reassuring, feb);
    expect(aged.latestObservations.crcl).toMatchObject({ stale: true, carriedForward: false });
    expect(aged.staleObservations).toEqual([expect.objectContaining({ metric: "crcl", repeatRequired: true, carriedForward: false })]);
    const input = aged.toPatientInput(uro.situation);
    expect(input.atoms).toEqual({});
    expect(input.patient.renalFunction).toBeUndefined();
    expect(projectCareState(reassuring, { ...feb, staleObservationDays: 31 }).latestObservations.crcl.stale).toBe(false);
    expect(projectCareState(reassuring, { ...feb, freshnessDays: { crcl: 31 } }).latestObservations.crcl.stale).toBe(false);
  });

  it("excludes cisplatin on a measured decline and identifies only the driving event, including in reverse", () => {
    const events: CareEvent[] = [diagnosis, crcl("baseline", 68), crcl("decline", 42, "2025-02-01"),
      { ...day("unrelated", "2025-02-01"), kind: "observation", metric: "weight", value: 75, unit: "kg" },
    ];
    const delta = diffCareVisits(events, jan, feb, uro, g);
    expect(delta.before.strata.flat()).toContain("uro-nivolumab-gc");
    expect(delta.after.strata.flat()).not.toContain("uro-nivolumab-gc");
    expect(delta.newlyIneligible).toContain("uro-nivolumab-gc");
    expect(delta.newlyContraindicated).toContainEqual(expect.objectContaining({ option: "uro-nivolumab-gc", gate: "cisplatin-renal" }));
    expect(delta.drivingEvents.map(e => e.id)).toEqual(["decline"]);
    const undo = diffCareVisits(events, feb, jan, uro, g);
    expect(undo.newlyEligible).toContain("uro-nivolumab-gc");
    expect(undo.resolvedAlerts).toContainEqual(expect.objectContaining({ option: "uro-nivolumab-gc", gate: "cisplatin-renal" }));
    const { patient, ...options } = projectCareState(events, feb).toPatientInput(uro.situation);
    expect(evaluateDecision(g, uro, patient, options).find(o => o.id === "uro-nivolumab-gc")?.eligibility).toBe("ineligible");
    expect(tumorBoard(g, uro, patient, options)).toEqual(delta.after);
  });

  it("isolates a retroactive correction and its later retraction at a fixed clinical visit", () => {
    const events: CareEvent[] = [diagnosis, crcl("baseline", 68),
      { ...crcl("amend", 42), knownAt: "2025-02-01", supersedesEventId: "baseline" },
      { ...day("withdraw", "2025-01-01", "2025-03-01"), kind: "retraction", supersedesEventId: "amend", reason: "Invalid assay" },
    ];
    const amended = { ...jan, asOfKnown: "2025-02-01" };
    const revision = diffCareVisits(events, jan, amended, uro, g);
    expect(revision.newlyIneligible).toContain("uro-nivolumab-gc");
    expect(revision.drivingEvents.map(e => e.id)).toEqual(["amend"]);
    const withdrawn = diffCareVisits(events, amended, { ...jan, asOfKnown: "2025-03-01" }, uro, g);
    expect(withdrawn.drivingEvents.map(e => e.id)).toEqual(["withdraw"]);
    expect(withdrawn.resolvedAlerts.some(a => a.gate === "cisplatin-renal")).toBe(true);
  });

  it("separates a cardiac hold from a change of DLBCL line at relapse", () => {
    const m = model("dlbcl-treatment-decision");
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "dlbcl", facts: { dlbclLine: "first-line", dlbclIpi: "3-5" } },
      { ...day("echo", "2025-02-01"), kind: "observation", metric: "lvef", value: 35, unit: "%" },
      { ...day("relapse", "2025-03-01"), kind: "progression", sites: ["systemic"],
        facts: { dlbclLine: "second-line", dlbclRelapseTiming: "relapse-within-12-months" } },
    ];
    const cardiac = diffCareVisits(events, jan, feb, m, g);
    expect(cardiac.newlyHeld.some(a => a.option === "dlbcl-r-chop" && a.dimension === "cardiacFunction")).toBe(true);
    expect(cardiac.newlyIneligible).not.toContain("dlbcl-r-chop");
    const relapse = diffCareVisits(events, feb, march, m, g);
    expect(relapse.newlyEligible).toContain("dlbcl-axi-cel-second-line");
    expect(relapse.newlyIneligible).toContain("dlbcl-r-chop");
  });

  it("carries prior therapy from residual breast disease to a metastatic decision and holds T-DXd after ILD", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "breast-cancer", stage: "III",
        facts: { phase: "post-neoadjuvant", receptorStatus: "her2-positive" } },
      { ...day("residual"), kind: "response", response: "residual" },
      { ...day("prior"), kind: "treatment-stop", drugs: ["trastuzumab"], reason: "planned-completion" },
      { ...day("spread", "2025-02-01"), kind: "progression", sites: ["cns"],
        facts: { phase: "metastatic-later-line", clinicalStage: "IV", cnsMetastasisStatus: "active-progressing" } },
      { ...day("lung", "2025-03-01"), kind: "toxicity", toxicity: "ild", grade: 2 },
    ];
    const m = model("metastatic-her2-decision");
    expect(projectCareState(events, jan).toPatientInput(m.situation).patient.pathologicResponse).toEqual(["residual-class-not-stated"]);
    const delta = diffCareVisits(events, feb, march, m, g);
    expect(delta.before.strata.flat()).toContain("mher2-tdxd-active");
    expect(delta.newlyHeld.some(a => a.option === "mher2-tdxd-active" && a.gate === "ild-deruxtecan")).toBe(true);
  });

  it("reports a warning without removing a checkpoint option", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "rcc", facts: { phase: "metastatic-first-line", rccHistology: "clear-cell" } },
      { ...day("lung", "2025-02-01"), kind: "toxicity", toxicity: "ild", grade: 2, resolved: true },
    ];
    const delta = diffCareVisits(events, jan, feb, model("rcc-treatment-decision"), g);
    expect(delta.newlyWarned.some(a => a.option === "opt-rcc-1l-nivolumab-ipilimumab" && a.gate === "ild-checkpoint")).toBe(true);
    expect(delta.after.strata.flat()).toContain("opt-rcc-1l-nivolumab-ipilimumab");
  });

  it("asks for acquired resistance testing only after documented progression on lorlatinib", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "nsclc", stage: "IV",
        facts: { phase: "metastatic-first-line", driverAlteration: "alk-rearranged" } },
      { ...day("s"), kind: "treatment-start", drugs: ["lorlatinib"], line: 1 },
      { ...day("e", "2025-02-01"), kind: "treatment-stop", startEventId: "s", reason: "progression" },
      { ...day("p", "2025-02-01"), kind: "progression", sites: ["systemic"], resistanceMutation: "synthetic-call" },
    ];
    const delta = diffCareVisits(events, jan, feb, model("metastatic-nsclc-1l-decision"), g);
    expect(delta.before.options.flatMap(o => o.caveats).some(c => c.kind === "acquired-resistance")).toBe(false);
    expect(delta.after.options.flatMap(o => o.caveats).some(c => c.kind === "acquired-resistance" && c.detail.includes("ALK"))).toBe(true);
    expect(projectCareState(events, feb).progressions[0].resistanceMutation).toBe("synthetic-call");
  });
});

describe("one patient, two literature editions", () => {
  it("replays IMbrave050 without advancing the patient or mutating the graph", () => {
    const m = model("hcc-treatment-decision");
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "hcc", facts: { childPugh: "a", performanceStatus: "0-1" } },
      { ...day("surgery"), kind: "procedure", procedure: "resection", facts: { hccSetting: "high-risk-after-resection" } },
      { ...day("later", "2025-02-01"), kind: "progression", sites: ["systemic"], facts: { hccSetting: "unresectable-first-line" } },
    ];
    const shift = replayLiteratureShift(events, jan, m, g, 2023, "2026-12-11");
    expect(shift.input.patient.hccSetting).toEqual(["high-risk-after-resection"]);
    expect(shift.drivingEvents).toEqual([]);
    expect(shift.newlyEligible).toEqual([]);
    expect(shift.newlyIneligible).toEqual([]);
    expect(shift.changedClaims.find(c => c.claim === "hcc-im050-rfs")).toMatchObject({
      before: { results: ["hcc-im050-rfs-interim"] }, after: { results: ["hcc-im050-rfs", "hcc-im050-rfs-interim"] },
    });
    expect(shift.changedGrades.find(c => c.claim === "hcc-im050-os")?.before.tier).toBe("untested");
    expect(shift.changedOptions.map(o => o.option)).toContain("hcc-surveillance");
    expect(g.supersededBy("hcc-im050-rfs-interim")).toBe("hcc-im050-rfs");
    const sameYear = replayLiteratureShift(events, jan, m, g, "2023-01-01", "2023-12-31");
    expect(sameYear.changedClaims).toEqual([]);
    expect(sameYear.changedOptions).toEqual([]);
  });
});

// Wave 26C red-team findings. Each history is synthetic; the gates, models and label cuts are the corpus's.
describe("red-team regressions", () => {
  const stopOf = (id: string, drug: string, mg: number | undefined, at: string): CareEvent => ({
    ...day(id, at), kind: "treatment-stop", drugs: [drug], reason: "planned-completion",
    ...(mg === undefined ? {} : { cumulativeDoseMgPerM2: mg }),
  });

  it("keeps a known anthracycline total when a later course has no recorded dose (P0-2)", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "dlbcl", facts: { dlbclLine: "first-line", dlbclIpi: "3-5" } },
      { ...day("a"), kind: "treatment-start", drugs: ["doxorubicin"] },
      { ...day("a-end", "2025-01-20"), kind: "treatment-stop", startEventId: "a", reason: "planned-completion", cumulativeDoseMgPerM2: 450 },
      { ...day("b", "2025-01-25"), kind: "treatment-start", drugs: ["doxorubicin"] },
      { ...day("b-end", "2025-02-01"), kind: "treatment-stop", startEventId: "b", reason: "intolerance" },
    ];
    const state = projectCareState(events, march);
    expect(state.cumulativeDoses.doxorubicin).toMatchObject({
      total: "unknown", knownTotal: 450, hasUnknownCourses: true, unknownCourseIds: ["b-end"],
    });
    expect(state.anthracyclineEquivalent).toMatchObject({ knownTotal: 450, hasUnknownCourses: true, unknownCourseIds: ["b-end"] });
    const input = state.toPatientInput({ cancer: "dlbcl" });
    expect(input.atoms.priorDoxorubicinMgM2).toBe(450);
    expect(input.timeline.doseFloors).toEqual(["priorDoxorubicinMgM2"]);
    expect(contextSafetyFindings(["doxorubicin"], input.patient, { atoms: input.atoms }).map(f => f.gate))
      .toContain("anthracycline-cumulative");
    // Still running: the course has given a dose nobody has totalled.
    const running = projectCareState(events.slice(0, 4), { asOfClinical: "2025-01-28" });
    expect(running.cumulativeDoses.doxorubicin).toMatchObject({ knownTotal: 450, unknownCourseIds: ["b"] });
    expect(running.toPatientInput({ cancer: "dlbcl" }).atoms.priorDoxorubicinMgM2).toBe(450);
  });

  it("keeps an incomplete bleomycin total only when the known dose alone exceeds 400 units", () => {
    const partial = (cumulativeDoseUnits: number) => projectCareState([
      { ...day("known"), kind: "treatment-stop", drugs: ["bleomycin"], reason: "planned-completion", cumulativeDoseUnits },
      { ...day("unknown", "2025-01-02"), kind: "treatment-stop", drugs: ["bleomycin"], reason: "planned-completion" },
    ], feb).toPatientInput({ cancer: "hodgkin-lymphoma" });
    expect(partial(400).atoms.priorBleomycinUnits).toBeUndefined();
    const high = partial(420);
    expect(high.atoms.priorBleomycinUnits).toBe(420);
    expect(high.timeline.doseFloors).toContain("priorBleomycinUnits");
  });

  it.each([
    ["epirubicin", "priorEpirubicinMgM2", 900],
    ["pegylated-liposomal-doxorubicin", "priorLiposomalDoxorubicinMgM2", 450],
  ] as const)("forwards the actual %s dose and marks incomplete totals only when they warrant review", (drug, key, threshold) => {
    const events = [
      stopOf("first", drug, threshold - 50, "2025-01-02"),
      stopOf("second", drug, 50, "2025-01-03"),
      stopOf("unknown", drug, undefined, "2025-01-04"),
    ];
    const input = (history: CareEvent[]) => projectCareState(history, feb).toPatientInput({ cancer: "dlbcl" });
    const complete = input(events.slice(0, 2));
    expect(complete.atoms[key]).toBe(threshold);
    expect(complete.timeline.doseFloors).toEqual([]);
    if (drug === "epirubicin") expect(complete.atoms.priorDoxorubicinMgM2).toBe(720);
    else expect(complete.atoms.priorDoxorubicinMgM2).toBeUndefined();
    const partial = input(events);
    expect(partial.atoms[key]).toBe(threshold);
    expect(partial.timeline.doseFloors).toContain(key);
    expect(contextSafetyFindings(["doxorubicin"], partial.patient, { atoms: partial.atoms })).toContainEqual(expect.objectContaining({
      gate: "anthracycline-cumulative", severity: "hold", detail: expect.stringContaining(`${threshold} mg/m²`),
    }));
    const below = input([events[0], events[2]]);
    expect(below.atoms[key]).toBeUndefined();
    expect(below.timeline.doseFloors).not.toContain(key);
    const irradiated = input([events[0], events[2], { ...day("rt"), kind: "radiotherapy-field", site: "mantle", totalGy: 20, fractions: 10 }]);
    expect(irradiated.atoms[key]).toBe(threshold - 50);
    expect(irradiated.timeline.doseFloors).toContain(key);
  });

  it("sums anthracyclines and mitoxantrone as doxorubicin equivalents, never counting an unratioed drug as zero (P0-2)", () => {
    const mixed = projectCareState([
      stopOf("dox", "doxorubicin", 300, "2025-01-05"), stopOf("epi", "epirubicin", 200, "2025-01-10"),
      stopOf("mito", "mitoxantrone", 10, "2025-01-15"), stopOf("later", "epirubicin", undefined, "2025-01-20"),
    ], feb);
    expect(mixed.anthracyclineEquivalent).toMatchObject({
      knownTotal: 565, hasUnknownCourses: true, unknownCourseIds: ["later"], unconvertedDrugs: [],
      byDrug: { doxorubicin: { mgM2: 300, ratio: 1 }, epirubicin: { mgM2: 200, ratio: 0.8 }, mitoxantrone: { mgM2: 10, ratio: 10.5 } },
    });
    expect(mixed.priorExposures.find(e => e.drug === "mitoxantrone")?.classes).toContain("anthracenedione");
    expect(mixed.toPatientInput({ cancer: "dlbcl" }).atoms.priorDoxorubicinMgM2).toBe(565);
    const epirubicin = projectCareState([stopOf("epi", "epirubicin", 900, "2025-01-05")], feb);
    expect(epirubicin.toPatientInput({ cancer: "dlbcl" }).atoms.priorDoxorubicinMgM2).toBe(720);
    const liposomal = projectCareState([
      stopOf("pld", "pegylated-liposomal-doxorubicin", 500, "2025-01-05"), stopOf("dox", "doxorubicin", 300, "2025-01-10"),
    ], feb);
    expect(liposomal.anthracyclineEquivalent).toMatchObject({
      knownTotal: 300, hasUnknownCourses: true, unknownCourseIds: ["pld"], unconvertedDrugs: ["pegylated-liposomal-doxorubicin"],
    });
    expect(liposomal.toPatientInput({ cancer: "dlbcl" }).atoms.priorDoxorubicinMgM2).toBeUndefined();
  });

  it("keeps a stale abnormal clearance and asks for a repeat instead of dropping it (P0-5)", () => {
    const visit = { asOfClinical: "2025-02-12" };
    const state = projectCareState([diagnosis, crcl("old", 25)], visit);
    expect(state.latestObservations.crcl).toMatchObject({ stale: true, carriedForward: true, ageDays: 42, freshnessDays: 30 });
    expect(state.staleObservations).toEqual([
      expect.objectContaining({ metric: "crcl", eventId: "old", value: 25, carriedForward: true, repeatRequired: true }),
    ]);
    expect(state.repeatRequired).toEqual(["crcl"]);
    const { patient, ...options } = state.toPatientInput(uro.situation);
    expect(options.atoms.creatinineClearanceMlMin).toBe(25);
    expect(patient.renalFunction).toEqual(["crcl-under-30"]);
    const gc = tumorBoard(g, uro, patient, options).options.find(o => o.id === "uro-nivolumab-gc")!;
    expect(gc.eligibility).toBe("ineligible");
    expect(gc.safety.some(a => a.gate === "cisplatin-renal" && a.severity === "contraindicated")).toBe(true);

    const tet = model("thymic-tumours-decision");
    const thymic = projectCareState([
      { ...day("tdx"), kind: "diagnosis", cancerId: "thymic-epithelial", facts: { thymicSetting: "advanced-first-line", thymicHistology: "thymoma" } },
      crcl("old", 25),
    ], visit).toPatientInput(tet.situation);
    const { patient: tp, ...topts } = thymic;
    const cap = tumorBoard(g, tet, tp, topts).options.find(o => o.id === "tet-cap")!;
    expect(cap.safety.some(a => a.drugs.includes("cisplatin") && a.severity !== "warning")).toBe(true);
  });

  it("ages each metric on its own window, honours overrides, and expires an old not-pregnant status (P1-3)", () => {
    const events: CareEvent[] = [
      { ...day("count"), kind: "observation", metric: "anc", value: 2.5, unit: "10^9/L" },
      { ...day("echo"), kind: "observation", metric: "lvef", value: 60, unit: "%" },
      crcl("renal", 80),
    ];
    const day20 = projectCareState(events, { asOfClinical: "2025-01-21" });
    expect(day20.latestObservations.anc).toMatchObject({ stale: true, carriedForward: false, freshnessDays: 14 });
    expect(day20.latestObservations.crcl).toMatchObject({ stale: false, freshnessDays: 30 });
    expect(day20.latestObservations.lvef).toMatchObject({ stale: false, freshnessDays: 90 });
    expect(day20.toPatientInput({ cancer: "breast-cancer" }).atoms).toEqual({ creatinineClearanceMlMin: 80, lvefPercent: 60 });
    expect(projectCareState(events, { asOfClinical: "2025-01-21", freshnessDays: { anc: 21 } }).latestObservations.anc.stale).toBe(false);
    expect(projectCareState(events, { asOfClinical: "2025-03-15" }).latestObservations.lvef.stale).toBe(false);

    const negative: CareEvent[] = [{ ...day("test", "2023-08-18"), kind: "comorbidity-or-context", context: "pregnancy", value: "not-pregnant" }];
    const old = projectCareState(negative, jan);
    expect(old.staleObservations).toEqual([expect.objectContaining({ metric: "pregnancy", ageDays: 502, carriedForward: false })]);
    expect(old.repeatRequired).toEqual(["pregnancy"]);
    expect(old.toPatientInput({ cancer: "breast-cancer" }).patient.pregnancyStatus).toBeUndefined();
    const recent = projectCareState(negative, { asOfClinical: "2023-08-25" });
    expect(recent.toPatientInput({ cancer: "breast-cancer" }).patient.pregnancyStatus).toEqual(["not-pregnant"]);
  });

  it("resolves corrections by what was known before asking what was clinically true (P1-1)", () => {
    const start: CareEvent = { ...day("s"), kind: "treatment-start", drugs: ["osimertinib"], line: 1 };
    const moved = projectCareState([start,
      { ...day("s2", "2025-03-01", "2025-01-10"), kind: "treatment-start", drugs: ["osimertinib"], line: 1, supersedesEventId: "s" },
    ], feb);
    expect(moved.activeMedicines).toEqual([]);
    expect(moved.events).toEqual([]);
    const wrongPatient = projectCareState([start,
      { ...day("r", "2025-03-01", "2025-01-10"), kind: "retraction", supersedesEventId: "s", reason: "Wrong patient" },
    ], feb);
    expect(wrongPatient.activeMedicines).toEqual([]);
    const undone: CareEvent[] = [start,
      { ...day("r1", "2025-01-01", "2025-01-10"), kind: "retraction", supersedesEventId: "s", reason: "Wrong patient" },
      { ...day("r2", "2025-01-01", "2025-01-20"), kind: "retraction", supersedesEventId: "r1", reason: "Right patient after all" },
    ];
    expect(projectCareState(undone, { ...feb, asOfKnown: "2025-01-15" }).activeMedicines).toEqual([]);
    expect(projectCareState(undone, feb).activeMedicines).toEqual(["osimertinib"]);
    expect(projectCareState(undone, feb).events.map(e => e.id)).toEqual(["s"]);
    const again: CareEvent[] = [...undone,
      { ...day("r3", "2025-01-01", "2025-01-25"), kind: "retraction", supersedesEventId: "r2", reason: "Wrong patient" },
    ];
    expect(projectCareState(again, feb).activeMedicines).toEqual([]);
  });

  it("gives no exposure, line or dose for a course withdrawn as never given (P1-2)", () => {
    const events: CareEvent[] = [diagnosis,
      { ...day("s"), kind: "treatment-start", drugs: ["cisplatin"], line: 1 },
      { ...day("e", "2025-02-01"), kind: "treatment-stop", startEventId: "s", drugs: ["cisplatin"], reason: "planned-completion",
        cumulativeDoseMgPerM2: 300 },
      { ...day("never", "2025-01-01", "2025-02-10"), kind: "retraction", supersedesEventId: "s", reason: "Never given" },
    ];
    expect(projectCareState(events, { ...march, asOfKnown: "2025-02-05" }).toPatientInput(uro.situation).atoms.priorCisplatinMgM2).toBe(300);
    const state = projectCareState(events, march);
    expect(state.priorExposures).toEqual([]);
    expect(state.cumulativeDoses).toEqual({});
    expect(state.timelineWarnings).toEqual([expect.objectContaining({ kind: "suppressed-stop", eventIds: ["e", "s"] })]);
    const input = state.toPatientInput(uro.situation);
    expect(input.priorDrugs).toBeUndefined();
    expect(input.priorLines).toBeUndefined();
    expect(input.atoms.priorCisplatinMgM2).toBeUndefined();
  });

  it("projects radiotherapy fields into the visit: mediastinal history and pelvic fields in pregnancy (P1-4)", () => {
    const events: CareEvent[] = [
      { ...day("mantle", "2024-01-01"), kind: "radiotherapy-field", site: "Mediastinal", totalGy: 60, fractions: 30, endDate: "2024-02-12" },
      stopOf("dox", "doxorubicin", 250, "2024-06-01"),
      { ...day("dox2", "2024-09-01"), kind: "treatment-stop", drugs: ["doxorubicin"], reason: "intolerance" },
    ];
    const input = projectCareState(events, jan).toPatientInput({ cancer: "dlbcl" });
    expect(input.atoms.priorMediastinalRadiotherapyGy).toBe(60);
    expect(contextSafetyFindings(["epirubicin"], input.patient, { atoms: input.atoms })).toMatchObject([
      { gate: "anthracycline-after-mediastinal-radiotherapy", severity: "warning", drugs: ["epirubicin"] },
    ]);
    expect(input.atoms.priorDoxorubicinMgM2).toBe(250);
    expect(input.timeline.doseFloors).toEqual(["priorDoxorubicinMgM2"]);
    expect(input.timeline.clinicalFlags).toEqual([
      expect.objectContaining({ kind: "anthracycline-after-mediastinal-radiotherapy", severity: "warning", eventIds: ["mantle"] }),
    ]);
    expect(input.timeline.radiotherapyFields).toEqual([
      expect.objectContaining({ eventId: "mantle", totalGy: 60, active: false, planned: false }),
    ]);
    const without = projectCareState(events.slice(1), jan).toPatientInput({ cancer: "dlbcl" });
    expect(without.atoms.priorDoxorubicinMgM2).toBeUndefined();
    expect(without.timeline.clinicalFlags).toEqual([]);

    const pregnant: CareEvent = { ...day("preg"), kind: "comorbidity-or-context", context: "pregnancy", value: "pregnant" };
    const planned = projectCareState([pregnant,
      { ...day("plan", "2025-01-20", "2025-01-01"), kind: "radiotherapy-field", site: "Whole pelvis", totalGy: 45, fractions: 25 },
    ], jan);
    expect(planned.plannedRadiotherapyFields.map(f => f.id)).toEqual(["plan"]);
    expect(planned.toPatientInput({ cancer: "cervical" }).timeline.clinicalFlags).toEqual([
      expect.objectContaining({ kind: "radiotherapy-in-pregnancy", severity: "contraindicated", eventIds: ["plan"] }),
    ]);
    const brain = projectCareState([pregnant,
      { ...day("brain"), kind: "radiotherapy-field", site: "brain", totalGy: 30, fractions: 10 },
    ], jan);
    expect(brain.toPatientInput({ cancer: "cervical" }).timeline.clinicalFlags).toEqual([
      expect.objectContaining({ kind: "radiotherapy-in-pregnancy", severity: "hold" }),
    ]);
  });

  it("carries an explicit strong P-gp inducer only while active", () => {
    const events: CareEvent[] = [
      { ...day("on"), kind: "comorbidity-or-context", context: "comedication", drugClass: "pgpComedication", value: "strong-inducer" },
      { ...day("off", "2025-02-01"), kind: "comorbidity-or-context", context: "comedication", drugClass: "pgpComedication", value: "stopped" },
    ];
    const active = projectCareState(events, jan).toPatientInput({ cancer: "kaposi-sarcoma" });
    expect(active.atoms.pgpComedication).toBe("strong-inducer");
    expect(active.patient.pgpComedication).toBeUndefined();
    expect(projectCareState(events, feb).toPatientInput({ cancer: "kaposi-sarcoma" }).atoms.pgpComedication).toBeUndefined();
  });

  it("keeps concurrent acid reducers and clears only the stopped methotrexate interactions", () => {
    const events: CareEvent[] = ["famotidine", "omeprazole", "ibuprofen", "probenecid"].map((drugId): CareEvent => ({
      ...day(drugId), kind: "comorbidity-or-context", context: "comedication", drugId, value: "active",
    }));
    for (const drugId of ["omeprazole", "ibuprofen"]) events.push({
      ...day("stop-" + drugId, feb.asOfClinical), kind: "comorbidity-or-context", context: "comedication", drugId, value: "stopped",
    });
    const read = (q: typeof jan) => projectCareState(events, q).toPatientInput({ cancer: "pcnsl" });
    const both = read(jan);
    expect(both.patient.acidReducer?.slice().sort()).toEqual(["h2", "ppi"]);
    expect(both.safetyHolds).toEqual([]);
    expect(both.atoms).toMatchObject({ activePpi: "active", activeIbuprofen: "active", activeProbenecid: "active" });
    const after = read(feb);
    expect(after.patient.acidReducer).toEqual(["h2"]);
    expect(after.atoms.activePpi).toBeUndefined();
    expect(after.atoms.activeIbuprofen).toBeUndefined();
    expect(after.atoms.activeProbenecid).toBe("active");
  });

  it("screens named anticoagulants, inhibitors and inducers only while active", () => {
    const med = (drugId: string): CareEvent =>
      ({ ...day(drugId), kind: "comorbidity-or-context", context: "comedication", drugId, value: "active" });
    const read = (...events: CareEvent[]) => projectCareState(events, feb).toPatientInput({ cancer: "breast-cancer" });
    for (const [dimension, value, drugs] of [
      ["anticoagulation", "therapeutic", ["apixaban", "rivaroxaban", "edoxaban", "dabigatran", "warfarin"]],
      ["cyp2d6Comedication", "strong-inhibitor", ["paroxetine", "fluoxetine", "bupropion", "quinidine", "terbinafine", "cinacalcet"]],
      ["cyp3a4Comedication", "moderate-inhibitor", ["fluconazole", "diltiazem", "verapamil", "erythromycin", "aprepitant", "isavuconazole"]],
      ["cyp3a4Comedication", "strong-inhibitor", ["itraconazole", "nirmatrelvir-ritonavir", "nefazodone", "cobicistat"]],
      ["cyp3a4Comedication", "strong-inducer", ["phenobarbital", "lumacaftor-ivacaftor"]],
      ["pgpComedication", "inhibitor", ["carvedilol", "verapamil", "quinidine"]],
      ["cyp2c8Comedication", "strong-inhibitor", ["gemfibrozil"]],
      ["cyp1a2Comedication", "strong-inhibitor", ["fluvoxamine"]],
    ] as const) for (const drugId of drugs) {
      expect(read(med(drugId)).patient[dimension], drugId).toEqual([value]);
      expect(read(med(drugId), {
        ...day("stop", feb.asOfClinical), kind: "comorbidity-or-context", context: "comedication", drugId, value: "stopped",
      }).patient[dimension], drugId).toBeUndefined();
    }
    const prevention = read(med("apixaban"), {
      ...day("dose"), kind: "comorbidity-or-context", context: "anticoagulation", value: "prophylactic",
    });
    expect(prevention.patient.anticoagulation).toEqual(["prophylactic"]);
    expect(prevention.atoms.anticoagulant).not.toBe("warfarin");
    const both = read(med("fluconazole"), med("itraconazole"));
    expect(both.patient.cyp3a4Comedication).toEqual(["strong-inhibitor"]);
    expect(both.safetyHolds).toEqual([]);
    expect(read(med("verapamil"), med("nefazodone")).patient).toMatchObject({
      cyp3a4Comedication: ["strong-inhibitor"], pgpComedication: ["inhibitor"],
    });
    expect(read(med("carvedilol")).patient.cyp3a4Comedication).toBeUndefined();
    expect(read(med("nefazodone")).patient.pgpComedication).toBeUndefined();
    expect(read(med("fluconazole"), med("rifampin")).atoms.cyp3a4ComedicationConflict).toBe("hold");
  });

  it("maps named comedications onto the interaction screens (P1-5)", () => {
    const med = (id: string, drug: string): CareEvent =>
      ({ ...day(id), kind: "comorbidity-or-context", context: "comedication", drugId: drug, value: "active" });
    const facts = (events: CareEvent[]) => projectCareState(events, jan).toPatientInput({ cancer: "nsclc" });
    expect(facts([med("a", "itraconazole")]).patient).toMatchObject({
      cyp3a4Comedication: ["strong-inhibitor"], pgpComedication: ["inhibitor"],
    });
    for (const inhibitor of ["ketoconazole", "clarithromycin"])
      expect(facts([med("a", inhibitor)]).patient.cyp3a4Comedication).toEqual(["strong-inhibitor"]);
    for (const inducer of ["rifampicin", "rifampin", "carbamazepine", "phenytoin"])
      expect(facts([med("a", inducer)]).patient.cyp3a4Comedication).toEqual(["strong-inducer"]);
    expect(facts([med("a", "omeprazole")]).patient.acidReducer).toEqual(["ppi"]);
    const warfarin = facts([med("a", "warfarin")]);
    expect(warfarin.patient.anticoagulation).toEqual(["therapeutic"]);
    expect(warfarin.atoms.anticoagulant).toBe("warfarin");
    expect(facts([med("a", "warfarin"),
      { ...day("b"), kind: "comorbidity-or-context", context: "anticoagulation", value: "prophylactic" },
    ]).patient.anticoagulation).toEqual(["prophylactic"]);
    const both = projectCareState([med("a", "itraconazole"), med("b", "rifampicin")], jan);
    expect(both.timelineWarnings).toEqual([
      expect.objectContaining({ kind: "comedication-conflict", severity: "hold", eventIds: ["a", "b"] }),
    ]);

    const m = model("metastatic-nsclc-1l-decision");
    const { patient, ...options } = projectCareState([
      { ...day("dx"), kind: "diagnosis", cancerId: "nsclc", stage: "IV",
        facts: { phase: "metastatic-first-line", driverAlteration: "alk-rearranged" } },
      med("rif", "rifampicin"),
    ], jan).toPatientInput(m.situation);
    expect(tumorBoard(g, m, patient, options).options.flatMap(o => o.safety).some(a =>
      a.gate === "drug-interaction-cyp3a4" && a.drugs.includes("lorlatinib") && a.severity === "contraindicated")).toBe(true);
  });

  it("keeps a tissue-positive driver when a later plasma test reads negative (P1-7)", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", cancerId: "nsclc", stage: "IV", facts: { phase: "metastatic-first-line" } },
      { ...day("biopsy", "2025-01-05"), kind: "specimen", specimen: "tissue", site: "lung", findings: { driverAlteration: "egfr-sensitizing" } },
      { ...day("liquid", "2025-02-01"), kind: "specimen", specimen: "plasma-ctdna", site: "blood", findings: { driverAlteration: "no-egfr-alk" } },
    ];
    const state = projectCareState(events, march);
    expect(state.nonInformativeResults).toEqual([{
      metric: "driverAlteration", eventId: "liquid", value: "no-egfr-alk", priorEventIds: ["biopsy"],
      reason: "plasmaNegativeAfterTissuePositive",
    }]);
    expect(state.conflictingObservations).toEqual([]);
    const input = state.toPatientInput({ cancer: "nsclc" });
    expect(input.patient.driverAlteration).toEqual(["egfr-sensitizing"]);
    expect(input.patient.specimenSource).toEqual(["tissue"]);
  });

  it("rejects corrections that change kind or predate their record, and flags doses and overlaps to check (P2)", () => {
    const lab = crcl("one", 68);
    expect(() => projectCareState([lab,
      { ...day("two"), kind: "toxicity", toxicity: "ild", grade: 2, supersedesEventId: "one" },
    ], jan)).toThrow(/changes kind/);
    expect(() => projectCareState([{ ...lab, knownAt: "2025-01-05" },
      { ...crcl("two", 42), knownAt: "2025-01-02", supersedesEventId: "one" },
    ], jan)).toThrow(/known before/);
    expect(projectCareState([lab,
      { ...day("void", "2025-01-01", "2025-01-03"), kind: "retraction", supersedesEventId: "one", reason: "Wrong patient" },
    ], { ...jan, asOfKnown: "2025-01-03" }).events).toEqual([]);

    const course = (per: number, doseConfirmed?: boolean): CareEvent =>
      ({ ...day("s"), kind: "treatment-start", drugs: ["doxorubicin"], dosePerCycleMgPerM2: per, ...(doseConfirmed ? { doseConfirmed } : {}) });
    expect(projectCareState([course(600)], jan).timelineWarnings).toEqual([
      expect.objectContaining({ kind: "implausible-dose", eventIds: ["s"], drugs: ["doxorubicin"] }),
    ]);
    expect(projectCareState([course(600, true)], jan).timelineWarnings).toEqual([]);
    expect(projectCareState([course(75)], jan).timelineWarnings).toEqual([]);

    const tkis = projectCareState([
      { ...day("a"), kind: "treatment-start", drugs: ["osimertinib"] },
      { ...day("b"), kind: "treatment-start", drugs: ["erlotinib"] },
    ], jan);
    expect(tkis.timelineWarnings).toEqual([
      expect.objectContaining({ kind: "overlapping-same-class", drugs: ["osimertinib", "erlotinib"], eventIds: ["a", "b"] }),
    ]);

    const resistant = projectCareState([{ ...day("p"), kind: "progression", sites: ["systemic"], resistanceMutation: "synthetic-call" }], jan);
    expect(resistant.resistanceEvidence).toEqual([{ eventId: "p", effectiveAt: "2025-01-01", mutation: "synthetic-call", sites: ["systemic"] }]);
    expect(resistant.toPatientInput({ cancer: "nsclc" }).timeline.resistanceEvidence).toHaveLength(1);
  });
});

describe("primary-specific replay and patient-wide safety (v13)", () => {
  it("isolates a new cancer while retaining the original stage and MMR on follow-up (v13-b01)", () => {
    const events: CareEvent[] = [
      { ...day("colon"), kind: "diagnosis", cancerId: "colorectal", stage: "IV",
        biomarkers: { mismatchRepair: "deficient" }, facts: { phase: "metastatic-first-line", hepaticFunction: "mildly-impaired" } },
      { ...day("sample"), kind: "specimen", site: "colon", specimen: "tissue", clone: "22C3",
        findings: { her2Status: "amplified", pdl1Cps: "10-or-more" } },
      { ...day("follow", "2025-01-20"), kind: "diagnosis", cancerId: "colorectal" },
      { ...day("other", "2025-02-01"), kind: "diagnosis", cancerId: "penile", histology: "squamous" },
    ];
    const first = projectCareState(events, { ...feb, asOfKnown: "2025-01-31" }).toPatientInput({ cancer: "colorectal" });
    expect(first.patient).toMatchObject({ clinicalStage: ["IV"], mismatchRepair: ["deficient"], specimenSource: ["tissue"] });
    const second = projectCareState(events, feb).toPatientInput(first.patient);
    expect(second.patient).toEqual({ cancer: "penile", penileHistology: ["squamous"], hepaticFunction: ["mildly-impaired"] });
    expect(projectCareState(events, { ...feb, primaryId: "colorectal" }).toPatientInput(second.patient).patient).toEqual(first.patient);
  });

  it("retains legacy exposure without using another cancer's treatment to qualify for maintenance", () => {
    const events: CareEvent[] = [
      { ...day("first"), kind: "diagnosis", cancerId: "pancreatic" },
      { ...day("start", "2025-01-02"), kind: "treatment-start", drugs: ["gemcitabine"], line: 1 },
      { ...day("stop", "2025-01-15"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion" },
      { ...day("next", "2025-02-01"), kind: "diagnosis", cancerId: "urothelial" },
    ];
    const read = () => projectCareState(events, march).toPatientInput(uro.situation);
    const input = read();
    expect(input.priorDrugs).toEqual(["gemcitabine"]);
    expect(input.priorLines).toBeUndefined();
    expect(input.priorDrugsForPrimary).toBeNull();
    const prerequisite = (visit: typeof input) => tumorBoard(g, uro, visit.patient, visit).options
      .find(o => o.id === "uro-avelumab")!.prerequisites[0].status;
    expect(prerequisite(input)).toBe("unknown");
    expect(prerequisite(JSON.parse(JSON.stringify(input)))).toBe("unknown");
    events.push({ ...day("later", "2025-02-02"), kind: "treatment-start", drugs: ["cisplatin"], line: 1 });
    const later = read();
    expect(later.priorDrugsForPrimary).toEqual(["cisplatin"]);
    expect(later.priorLines?.map(l => l.drug)).toEqual(["cisplatin"]);
    expect(prerequisite(later)).toBe("unmet");
    const scoped = projectCareState(events, { ...march, primaryId: "urothelial" }).toPatientInput(uro.situation);
    expect(scoped.priorDrugs).toEqual(["cisplatin"]);
    expect(scoped.timeline.lifetimeDrugs).toEqual(["gemcitabine", "cisplatin"]);
  });

  it("keeps same-site primaries separate through a late corrected biopsy and linked treatment stop", () => {
    const events: CareEvent[] = [
      { ...day("dx"), primaryId: "a", kind: "diagnosis", cancerId: "rcc", stage: "IV", histology: "clear-cell" },
      { ...day("start"), primaryId: "a", kind: "treatment-start", drugs: ["cisplatin"], line: 1 },
      { ...day("other", "2025-02-01"), primaryId: "b", kind: "diagnosis", cancerId: "rcc" },
      { ...day("sample", "2025-02-02"), primaryId: "a", kind: "specimen", site: "kidney", specimen: "tissue",
        findings: { mismatchRepair: "proficient" } },
      { ...day("revised", "2025-02-02", "2025-03-01"), supersedesEventId: "sample", kind: "specimen",
        site: "kidney", specimen: "tissue", findings: { mismatchRepair: "deficient" } },
      { ...day("stop", "2025-02-03"), kind: "treatment-stop", startEventId: "start", cumulativeDoseMgPerM2: 200, reason: "planned-completion" },
      { ...day("relapse", "2025-02-12"), primaryId: "a", kind: "progression", sites: ["lung"], resistanceMutation: "synthetic-call" },
    ];
    const a = projectCareState(events, { ...march, primaryId: "a" });
    const first = a.toPatientInput({ cancer: "rcc" });
    expect(first.patient).toMatchObject({ clinicalStage: ["IV"], rccHistology: ["clear-cell"], mismatchRepair: ["deficient"] });
    expect(first.priorLines).toEqual([{ drug: "cisplatin", line: 1, outcome: "completed" }]);
    expect(a.progressions).toHaveLength(1);
    const b = projectCareState(events, march);
    const second = b.toPatientInput(first.patient);
    expect(second.timeline.primaryId).toBe("b");
    expect(second.patient).toEqual({ cancer: "rcc" });
    expect(second.priorDrugs).toBeUndefined();
    expect(second.timeline.lifetimeDrugs).toEqual(["cisplatin"]);
    expect(second.atoms).toEqual({ priorCisplatinMgM2: 200 });
    expect(second.timeline.resistanceEvidence).toEqual([]);
    expect(b.progressions).toEqual([]);
  });

  it("withholds an unassigned biopsy between concurrent diagnoses while retaining the lab", () => {
    const events: CareEvent[] = [
      { ...day("left"), kind: "diagnosis", primaryId: "a", cancerId: "rcc" },
      { ...day("right"), kind: "diagnosis", primaryId: "b", cancerId: "rcc" },
      { ...day("sample"), kind: "specimen", site: "kidney", specimen: "tissue", findings: { mismatchRepair: "deficient" } },
      crcl("lab", 25),
    ];
    for (const primaryId of ["a", "b"]) {
      const input = projectCareState(events, { ...jan, primaryId }).toPatientInput({ cancer: "rcc" });
      expect(input.patient.mismatchRepair).toBeUndefined();
      expect(input.patient.specimenSource).toBeUndefined();
      expect(input.timeline.timelineWarnings).toMatchObject([{ kind: "unassigned-primary", eventIds: ["sample"] }]);
      expect(input.atoms.creatinineClearanceMlMin).toBe(25);
    }
  });

  it("uses a shared explicit id for a revised diagnosis, never a coincident cancer name", () => {
    const initial: CareEvent = { ...day("dx"), kind: "diagnosis", primaryId: "penile", cancerId: "colorectal",
      stage: "IV", biomarkers: { mismatchRepair: "deficient" } };
    const later: CareEvent = { ...day("later", "2025-02-01"), kind: "diagnosis", cancerId: "penile" };
    expect(projectCareState([initial, later], feb).toPatientInput({ cancer: "penile" }).patient).toEqual({ cancer: "penile" });
    const same = projectCareState([initial, { ...later, primaryId: initial.primaryId }], feb);
    expect(same.toPatientInput({ cancer: "penile" }).patient).toMatchObject({ clinicalStage: ["IV"], mismatchRepair: ["deficient"] });
  });

  it("pairs simultaneous courses of the same drug by primary and rejects a contradictory stop", () => {
    const events: CareEvent[] = [
      { ...day("a"), kind: "treatment-start", primaryId: "left", drugs: ["cisplatin"] },
      { ...day("b"), kind: "treatment-start", primaryId: "right", drugs: ["cisplatin"] },
      { ...day("end"), kind: "treatment-stop", primaryId: "left", drugs: ["cisplatin"], reason: "planned-completion" },
    ];
    expect(projectCareState(events, { ...jan, primaryId: "right" }).toPatientInput({ cancer: "rcc" }).priorLines)
      .toMatchObject([{ drug: "cisplatin", outcome: "ongoing" }]);
    expect(projectCareState(events, jan).priorExposures).toMatchObject([{ primaryId: "left", startEventId: "a" }]);
    expect(() => projectCareState([...events, { ...day("invalid"), kind: "treatment-stop", primaryId: "left",
      startEventId: "b", reason: "planned-completion" }], jan)).toThrow(/different primary/);
  });

  it("keeps cumulative exposures, organ function, toxicities, medicines and reproductive context across primaries", () => {
    const input = projectCareState([
      { ...day("dx"), kind: "diagnosis", cancerId: "breast-cancer" },
      { ...day("d"), kind: "treatment-stop", drugs: ["doxorubicin"], cumulativeDoseMgPerM2: 150, reason: "planned-completion" },
      { ...day("b"), kind: "treatment-stop", drugs: ["bleomycin"], cumulativeDoseUnits: 100, reason: "planned-completion" },
      { ...day("lu"), kind: "treatment-stop", drugs: ["pluvicto"], cyclesCompleted: 6, reason: "planned-completion" },
      { ...day("field"), kind: "radiotherapy-field", site: "mediastinum", fractions: 1, totalGy: 2 },
      { ...day("lung"), kind: "toxicity", toxicity: "ild", grade: 2, resolved: true },
      { ...day("nerve"), kind: "toxicity", toxicity: "neuropathy", grade: 2 },
      { ...day("preg"), kind: "comorbidity-or-context", context: "pregnancy", value: "pregnant" },
      { ...day("contraception"), kind: "comorbidity-or-context", context: "contraception", value: "none" },
      { ...day("med"), kind: "comorbidity-or-context", context: "comedication", drugId: "rifampin", value: "active" },
      crcl("kidney", 25),
      { ...day("echo"), kind: "observation", metric: "lvef", unit: "%", value: 40 },
      { ...day("other", "2025-02-01"), kind: "diagnosis", cancerId: "nsclc" },
    ], feb).toPatientInput({ cancer: "nsclc" });
    expect(input.atoms).toMatchObject({
      priorDoxorubicinMgM2: 150, priorBleomycinUnits: 100, priorLuPsmaCycles: 6, priorMediastinalRadiotherapyGy: 2,
      creatinineClearanceMlMin: 25, lvefPercent: 40, interstitialLungDisease: "history", neuropathyGrade: 2, contraceptionStatus: "none",
    });
    expect(input.patient).toMatchObject({ pregnancyStatus: ["pregnant"], cyp3a4Comedication: ["strong-inducer"] });
    expect(input.priorLines).toBeUndefined();
  });

  it("uses the latest platinum dose and first subsequent same-primary recurrence across lines (v13-b02)", () => {
    const events: CareEvent[] = [
      { ...day("dx"), kind: "diagnosis", primaryId: "a", cancerId: "urothelial" },
      { ...day("old"), kind: "treatment-stop", drugs: ["oxaliplatin"], reason: "planned-completion" },
      { ...day("first", "2025-01-10"), kind: "progression", sites: ["lung"] },
      { ...day("other", "2025-01-11"), kind: "treatment-stop", drugs: ["paclitaxel"], reason: "planned-completion" },
      { ...day("last", "2025-02-10"), kind: "treatment-stop", drugs: ["carboplatin"], lastDoseDate: "2025-01-31", reason: "planned-completion" },
      { ...day("unrelated", "2025-02-12"), kind: "progression", primaryId: "b", sites: ["liver"] },
      { ...day("relapse", "2025-02-28"), kind: "progression", sites: ["lung"] },
      { ...day("later", "2025-04-01"), kind: "progression", sites: ["lung"] },
    ];
    const atoms = (asOfClinical: string) => projectCareState(events, { asOfClinical }).toPatientInput(uro.situation).atoms;
    expect(atoms("2025-02-20").platinumFreeMonths).toBeUndefined();
    expect(atoms("2025-04-01").platinumFreeMonths).toBe(1);
    expect(atoms("2025-04-01").monthsSinceLastDose).toBeUndefined();
    events.push({ ...day("restart", "2025-04-02"), kind: "treatment-start", drugs: ["cisplatin"] });
    expect(atoms("2025-04-03").platinumFreeMonths).toBeUndefined();
  });

  it.each([449, 450])("requires a day-31 ECG repeat and carries only a non-reassuring QTc of %i ms (v13-b03)", value => {
    const input = projectCareState([{ ...day("ecg"), kind: "observation", metric: "qtc", unit: "ms", value }], feb)
      .toPatientInput({ cancer: "breast-cancer" });
    expect(input.timeline.repeatRequired).toEqual(["qtc"]);
    expect(input.timeline.staleObservations).toMatchObject([{ ageDays: 31, carriedForward: value === 450 }]);
    expect(input.atoms.qtcMs).toBe(value === 450 ? 450 : undefined);
    expect(contextSafetyFindings(["ribociclib"], input.patient, input).some(f =>
      f.gate === "qtc-measured" && f.severity === "hold")).toBe(value === 450);
  });

  it("hands off a named pharmacist hold and clears it when one agent stops (v13-b04)", () => {
    const events: CareEvent[] = [
      { ...day("a"), kind: "comorbidity-or-context", context: "comedication", drugId: "itraconazole", value: "active" },
      { ...day("b"), kind: "comorbidity-or-context", context: "comedication", drugId: "rifampin", value: "active" },
      { ...day("off", "2025-02-01"), kind: "comorbidity-or-context", context: "comedication", drugId: "itraconazole", value: "stopped" },
    ];
    const both = projectCareState(events, jan).toPatientInput({ cancer: "nsclc" });
    expect(both.safetyHolds).toMatchObject([{
      kind: "comedication-conflict", severity: "hold", dimension: "cyp3a4Comedication",
      eventIds: ["a", "b"], drugs: ["itraconazole", "rifampin"], detail: expect.stringMatching(/CYP3A4-sensitive.*pharmacist/),
    }]);
    expect(both.timeline.comedicationConflicts).toEqual(both.safetyHolds);
    expect(both.atoms.cyp3a4ComedicationConflict).toBe("hold");
    const single = projectCareState(events, feb).toPatientInput({ cancer: "nsclc" });
    expect(single.safetyHolds).toEqual([]);
    expect(single.atoms.cyp3a4ComedicationConflict).toBeUndefined();
    expect(single.patient.cyp3a4Comedication).toEqual(["strong-inducer"]);
    expect(single.patient.pgpComedication).toBeUndefined();
    const delta = diffCareVisits(events, jan, feb, model("metastatic-nsclc-1l-decision"), g);
    expect(delta.beforeTimeline.safetyHolds).toEqual(both.safetyHolds);
    expect(delta.afterTimeline.safetyHolds).toEqual([]);
  });

  it.each([2, 3, 4])("retains grade %i checkpoint myocarditis after resolution and a second diagnosis", grade => {
    const input = projectCareState([
      { ...day("dx"), kind: "diagnosis", cancerId: "nsclc" },
      { ...day("heart"), kind: "toxicity", toxicity: "myocarditis", grade, organ: "heart", causality: "pembrolizumab", resolved: true },
      { ...day("other", "2025-02-01"), kind: "diagnosis", cancerId: "rcc" },
    ], feb).toPatientInput({ cancer: "rcc" });
    expect(input.timeline.toxicityHistory).toMatchObject([{ organ: "heart", causality: "pembrolizumab", grade, resolved: true }]);
    expect(input.atoms.priorCheckpointMyocarditisGrade).toBe(grade);
    expect(input.safetyHolds).toMatchObject([{
      kind: "checkpoint-rechallenge", eventIds: ["heart"], detail: expect.stringContaining("permanent discontinuation"),
    }]);
  });

  it("retains severe immune toxicity without inferring checkpoint causality from an unrelated event", () => {
    const input = projectCareState([
      { ...day("colitis"), kind: "toxicity", toxicity: "colitis", grade: 3, immuneRelated: true, organ: "bowel" },
      { ...day("skin"), kind: "toxicity", toxicity: "rash", grade: 3, immuneRelated: false },
      { ...day("mild"), kind: "toxicity", toxicity: "checkpoint-myocarditis", grade: 1 },
    ], jan).toPatientInput({ cancer: "nsclc" });
    expect(input.safetyHolds).toMatchObject([{ kind: "checkpoint-rechallenge", eventIds: ["colitis"] }]);
    expect(input.atoms.priorCheckpointMyocarditisGrade).toBeUndefined();
  });

  it("times cardiac and reproductive counselling from the last trastuzumab dose, excluding ADCs and later lines", () => {
    const events: CareEvent[] = [
      { ...day("dx", "2024-01-01"), kind: "diagnosis", cancerId: "breast-cancer" },
      { ...day("old", "2024-03-01"), kind: "treatment-stop", drugs: ["trastuzumab"], reason: "planned-completion" },
      { ...day("last", "2025-02-15"), kind: "treatment-stop", drugs: ["trastuzumab"], lastDoseDate: "2025-01-31", reason: "planned-completion" },
      { ...day("adc", "2025-05-10"), kind: "treatment-stop", drugs: ["trastuzumab-deruxtecan"], reason: "planned-completion" },
      { ...day("other", "2025-06-01"), kind: "diagnosis", cancerId: "dlbcl" },
    ];
    const input = (asOfClinical: string) => projectCareState(events, { asOfClinical }).toPatientInput({ cancer: "dlbcl" });
    const within = input("2025-08-30");
    expect(within.atoms.monthsSinceLastTrastuzumab).toBe(6);
    expect(within.timeline.clinicalFlags).toMatchObject([{
      kind: "trastuzumab-washout", eventIds: ["last"], detail: expect.stringMatching(/cardiac.*anthracyclines.*contraception.*7 months/),
    }]);
    expect(input("2025-08-31").timeline.monthsSinceLastTrastuzumab).toBe(7);
    expect(input("2025-08-31").timeline.clinicalFlags).toEqual([]);
    expect(projectCareState(events.filter(e => e.id === "adc"), { asOfClinical: "2025-06-01" }).monthsSinceLastTrastuzumab).toBeUndefined();
  });
});

describe("attributed toxicity and current symptoms (v14 B01–B03)", () => {
  const tox = (toxicity: string, grade: number, drugId?: string, resolved = true) =>
    ({ ...day("tox"), kind: "toxicity" as const, toxicity, grade, drugId, resolved });
  const read = (...events: CareEvent[]) => projectCareState(events, jan).toPatientInput({ cancer: "hodgkin-lymphoma" });

  it.each(["pembrolizumab", "nivolumab", "atezolizumab", "durvalumab", "ipilimumab", "cemiplimab"])(
    "retains specific resolved checkpoint holds and flags a conflicting history for %s", drugId => {
      const state = projectCareState([
        tox("myocarditis", 2, drugId), { ...tox("pneumonitis", 3, drugId), id: "lung" },
      ], jan);
      const input = state.toPatientInput({ cancer: "hodgkin-lymphoma", chlPriorCheckpoint: ["none"] });
      expect(input.atoms).toMatchObject({
        priorCheckpointMyocarditisGrade: 2, priorCheckpointPneumonitisGrade: 3,
        checkpointRechallengeHold: "hold", checkpointHistoryConflict: "conflict",
      });
      expect(input.safetyHolds).toMatchObject([
        { kind: "checkpoint-rechallenge", severity: "hold", drugId, grade: 3, eventIds: ["lung"], detail: expect.stringMatching(/pneumonitis/) },
        { kind: "checkpoint-rechallenge", severity: "hold", drugId, grade: 2, eventIds: ["tox"], detail: expect.stringMatching(/myocarditis/) },
      ]);
      expect(input.timeline.conflicts).toContainEqual(expect.objectContaining({
        kind: "checkpoint-history-conflict", dimension: "chlPriorCheckpoint", eventIds: ["tox"], values: ["none", drugId],
      }));
      const exposed = state.toPatientInput({ cancer: "hodgkin-lymphoma", chlPriorCheckpoint: ["exposed"] });
      expect(exposed.timeline.conflicts).toEqual([]);
      expect(exposed.safetyHolds).toEqual(input.safetyHolds);
      expect(exposed.atoms.checkpointHistoryConflict).toBeUndefined();
    },
  );

  it("does not infer a checkpoint hold from a course, low grade, rash or expressly nonimmune pneumonitis", () => {
    for (const e of [tox("rash", 1, "pembrolizumab"), tox("myocarditis", 1, "pembrolizumab"),
      tox("pneumonitis", 2, "nivolumab"), tox("pneumonitis", 3), tox("myocarditis", 3, "doxorubicin"),
      { ...tox("pneumonitis", 3, "nivolumab"), immuneRelated: false }]) {
      const input = read({ ...day("start"), kind: "treatment-start", drugs: ["pembrolizumab"] }, e);
      expect(input.safetyHolds).toEqual([]);
      expect(input.atoms.checkpointRechallengeHold).toBeUndefined();
      expect(input.atoms.priorCheckpointPneumonitisGrade).toBeUndefined();
    }
  });

  it("distinguishes a checkpoint history conflict from a drug-specific PD-1 history and a mild rash from a hold", () => {
    const readHistory = (drug: string) => projectCareState([tox("rash", 1, drug)], jan)
      .toPatientInput({ cancer: "nasopharyngeal", npcPriorPd1: ["none"] });
    expect(readHistory("ipilimumab").timeline.conflicts).toEqual([]);
    const prior = readHistory("pembrolizumab");
    expect(prior.timeline.conflicts).toMatchObject([{ dimension: "npcPriorPd1", severity: "warning" }]);
    expect(prior.safetyHolds).toEqual([]);
  });

  it("retains peak attributed grade through lower grades, then replays correction and withdrawal on both clocks", () => {
    const events: CareEvent[] = [
      { ...tox("pneumonitis", 4, "pembrolizumab"), ...day("original", "2025-01-10", "2025-01-12") },
      { ...tox("ild", 3, "nivolumab"), ...day("later", "2025-01-11", "2025-01-13") },
      { ...tox("rash", 1, "pembrolizumab"), ...day("fix", "2025-01-10", "2025-01-14"), supersedesEventId: "original" },
      { ...day("withdraw", "2025-01-11", "2025-01-15"), kind: "retraction", supersedesEventId: "later", reason: "Wrong chart" },
    ];
    const replay = (asOfKnown: string, asOfClinical = "2025-01-11") =>
      projectCareState([...events].reverse(), { asOfKnown, asOfClinical }).toPatientInput({ cancer: "rcc" });
    expect(replay("2025-01-13", "2025-01-09").safetyHolds).toEqual([]);
    expect(replay("2025-01-11").safetyHolds).toEqual([]);
    expect(replay("2025-01-13").atoms.priorCheckpointPneumonitisGrade).toBe(4);
    expect(replay("2025-01-14").atoms.priorCheckpointPneumonitisGrade).toBe(3);
    expect(replay("2025-01-15").safetyHolds).toEqual([]);
    expect(replay("2025-01-15").atoms.interstitialLungDisease).toBeUndefined();
  });

  it.each(["pneumonitis", "drug-induced-pneumonitis", "interstitial-pneumonitis", "interstitial-lung-disease",
    "drug induced interstitial lung disease", "drug-induced interstitial lung disease", "drug-induced ILD"])(
    "projects %s like canonical ILD, retaining the original T-DXd event", name => {
      const input = read(tox(name, 2, "t-dxd"));
      const canonical = read(tox("ild", 2, "trastuzumab-deruxtecan"));
      expect(input.atoms).toEqual(canonical.atoms);
      expect(input.patient).toEqual(canonical.patient);
      expect(input.safetyHolds).toEqual(canonical.safetyHolds);
      expect(input.timeline.toxicityHistory).toMatchObject([{
        toxicity: name, rawTerm: name, canonicalTerm: "ild", drugId: "t-dxd", attributedDrug: "t-dxd", grade: 2, resolved: true,
      }]);
      expect(input.patient.priorIld).toEqual(["history-of-ild"]);
      expect(input.atoms).toMatchObject({ interstitialLungDisease: "history", priorTdxdIldGrade: 2 });
      expect(input.safetyHolds).toMatchObject([{ kind: "adc-ild-rechallenge", drugId: "trastuzumab-deruxtecan", grade: 2 }]);
    },
  );

  it("keeps ADC grades drug-specific and separates the grade 2 hold from generic lung history", () => {
    const active = read(tox("pneumonitis", 3, "datopotamab-deruxtecan", false));
    expect(active.atoms).toEqual({ interstitialLungDisease: "active", priorDatoDxdIldGrade: 3 });
    expect(active.safetyHolds).toMatchObject([{ kind: "adc-ild-rechallenge", drugId: "datopotamab-deruxtecan" }]);
    expect(read(tox("pneumonitis", 1, "t-dxd")).safetyHolds).toEqual([]);
    expect(read(tox("rash", 1, "trastuzumab-deruxtecan")).atoms).toEqual({});
    expect(read(tox("pneumonitis", 3, "trastuzumab")).safetyHolds).toEqual([]);
  });

  it.each(["peripheral-neuropathy", "sensory-neuropathy", "motor-neuropathy", "chemotherapy-induced-peripheral-neuropathy"])(
    "projects unresolved %s like neuropathy and clears it at resolution", name => {
      const active = read(tox(name, 3, undefined, false));
      expect(active.atoms).toEqual(read(tox("neuropathy", 3, undefined, false)).atoms);
      expect(active.atoms.neuropathyGrade).toBe(3);
      expect(active.patient.baselineNeuropathy).toEqual(["grade-2-or-higher"]);
      const mild = read(tox(name, 1, undefined, false));
      expect(mild.patient.baselineNeuropathy).toEqual(["none-or-grade-1"]);
      expect(mild.safetyHolds).toEqual([]);
      const resolved = read({ ...tox("neuropathy", 3, undefined, false), id: "initial" }, tox(name, 3));
      expect(resolved.atoms.neuropathyGrade).toBeUndefined();
      expect(resolved.patient.baselineNeuropathy).toBeUndefined();
    },
  );
});

describe("attributed rechallenge holds and disputed medicine status (v15 B01–B04)", () => {
  it.each([
    ["paclitaxel", "anaphylaxis", "priorPaclitaxelHypersensitivityGrade", "hypersensitivity-rechallenge"],
    ["carboplatin", "anaphylaxis", "priorPlatinumHypersensitivityGrade", "hypersensitivity-rechallenge"],
    ["cisplatin", "severe hypersensitivity reaction", "priorPlatinumHypersensitivityGrade", "hypersensitivity-rechallenge"],
    ["oxaliplatin", "anaphylactic shock", "priorPlatinumHypersensitivityGrade", "hypersensitivity-rechallenge"],
    ["bevacizumab", "gastrointestinal perforation", "priorBevacizumabGiPerforation", "bevacizumab-gi-perforation"],
  ])("replays a resolved %s reaction only while known and uncorrected", (drugId, toxicity, atom, kind) => {
    const event = { ...day("tox", "2025-01-10", "2025-01-12"), kind: "toxicity" as const, drugId, toxicity, grade: 4, resolved: true };
    const events: CareEvent[] = [
      { ...day("start"), kind: "treatment-start", drugs: [drugId] },
      { ...day("stop", "2025-01-09"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion" },
      event,
      { ...event, id: "fix", supersedesEventId: "tox", knownAt: "2025-01-14", toxicity: "rash", grade: 1 },
    ];
    const read = (asOfKnown: string, asOfClinical = feb.asOfClinical) =>
      projectCareState(events, { asOfClinical, asOfKnown }).toPatientInput({ cancer: "colon" });
    for (const input of [read("2025-01-11"), read("2025-01-12", "2025-01-09"), read("2025-01-14")]) {
      expect(input.priorDrugs).toContain(drugId);
      expect(input.atoms[atom]).toBeUndefined();
      expect(input.safetyHolds).toEqual([]);
    }
    const input = read("2025-01-12");
    expect(input.atoms[atom]).toBe(4);
    expect(input.timeline.toxicityHistory).toMatchObject([{ ...event, rawTerm: toxicity, canonicalDrug: drugId }]);
    expect(input.safetyHolds).toMatchObject([{
      kind, severity: "hold", eventIds: ["tox"], drugId, grade: 4, basis: expect.stringContaining("dailymed.nlm.nih.gov"),
    }]);
  });

  it("retains peak grades for named causes, including any positive grade of GI perforation", () => {
    const events: CareEvent[] = [
      { ...day("early"), kind: "toxicity", toxicity: "anaphylaxis", grade: 4, drugId: "carboplatin", resolved: true },
      { ...day("later", feb.asOfClinical), kind: "toxicity", toxicity: "hypersensitivity", grade: 3, causality: "Cisplatin" },
      { ...day("gi"), kind: "toxicity", toxicity: "GI perforation", grade: 1, causality: "Bevacizumab", resolved: true },
    ];
    expect(projectCareState(events, feb).toPatientInput({ cancer: "colon" }).atoms).toEqual({
      priorPlatinumHypersensitivityGrade: 4, priorBevacizumabGiPerforation: 1,
    });
  });

  it("requires a positive grade, exact term and specific attribution, even after a matching course", () => {
    const events: CareEvent[] = [
      { ...day("start"), kind: "treatment-start", drugs: ["bevacizumab", "paclitaxel", "carboplatin"] },
      { ...day("unknown"), kind: "toxicity", toxicity: "anaphylaxis", grade: 4, causality: "possibly carboplatin" },
      { ...day("other"), kind: "toxicity", toxicity: "GI perforation", grade: 4, drugId: "paclitaxel" },
      { ...day("none"), kind: "toxicity", toxicity: "GI perforation", grade: 0, drugId: "bevacizumab" },
      { ...day("rash"), kind: "toxicity", toxicity: "rash", grade: 1, drugId: "carboplatin" },
    ];
    const input = projectCareState(events, jan).toPatientInput({ cancer: "colon" });
    expect(input.atoms).toEqual({});
    expect(input.safetyHolds).toEqual([]);
  });

  const med = (id: string, value: string) =>
    ({ ...day(id), kind: "comorbidity-or-context" as const, context: "comedication" as const, drugId: "rifampin", value });
  it("retains disputed rifampin exposure regardless of id assignment and input order", () => {
    for (const [on, off] of [["a", "z"], ["z", "a"]]) {
      const active = med(on, "active"), stopped = med(off, "stopped");
      for (const events of [[active, stopped], [stopped, active]]) {
        const state = projectCareState(events, jan);
        expect(state.activeMedicines).toEqual(["rifampin"]);
        expect(state.timelineWarnings).toMatchObject([{
          kind: "comedication-conflict", severity: "hold", dimension: "comedication", drugs: ["rifampin"],
          eventIds: ["a", "z"], values: ["active", "stopped"],
        }]);
        const input = state.toPatientInput({ cancer: "nsclc" });
        expect(input.safetyHolds).toEqual(state.timelineWarnings);
        expect(input.patient.cyp3a4Comedication).toEqual(["strong-inducer"]);
        expect(input.atoms.cyp3a4ComedicationConflict).toBeUndefined();
      }
    }
  });

  it("distinguishes late reports from corrections and clears a tie only on a later date or supersession", () => {
    const active = med("a", "active"), stop = { ...med("z", "stopped"), knownAt: "2025-01-10" };
    const later = { ...med("later", "stopped"), ...day("later", feb.asOfClinical) };
    const events = [later, stop, active];
    expect(projectCareState(events, jan).timelineWarnings).toEqual([]);
    expect(projectCareState(events, { ...jan, asOfKnown: stop.knownAt }).comedicationConflicts).toHaveLength(1);
    for (const state of [projectCareState(events, feb),
      projectCareState([{ ...stop, supersedesEventId: "a" }, active], { ...jan, asOfKnown: stop.knownAt })]) {
      expect(state.activeMedicines).toEqual([]);
      expect(state.timelineWarnings).toEqual([]);
      expect(state.toPatientInput({ cancer: "nsclc" }).patient.cyp3a4Comedication).toBeUndefined();
    }
  });
});

describe("skin reaction history, active PML and simultaneous QTc reports (v16 B01–B04)", () => {
  const base = { cancer: "breast-cancer" };
  const tox = (id: string, drugId: string, toxicity: string, grade: number, resolved = true) =>
    ({ ...day(id), kind: "toxicity" as const, drugId, toxicity, grade, resolved });

  it.each([
    ["enfortumab-vedotin", "Stevens-Johnson syndrome", 3, true, "priorEnfortumabSjsGrade", 3],
    ["rituximab", "progressive multifocal leukoencephalopathy", 4, false, "activePml", "present"],
    ["thalidomide", "rash", 4, true, "priorThalidomideRashGrade", 4],
  ] as const)("projects %s toxicity only while clinically visible, known and uncorrected", (drug, term, grade, resolved, atom, value) => {
    const event = { ...tox("tox", drug, term, grade, resolved), ...day("tox", "2025-01-10", "2025-01-12") };
    const events = [event, { ...event, id: "fix", knownAt: "2025-01-14", supersedesEventId: "tox", grade: 0 }];
    const read = (asOfKnown: string, asOfClinical = feb.asOfClinical) =>
      projectCareState(events, { asOfClinical, asOfKnown }).toPatientInput(base);
    expect(read("2025-01-11").atoms[atom]).toBeUndefined();
    expect(read("2025-01-12", "2025-01-09").atoms[atom]).toBeUndefined();
    const visible = read("2025-01-12");
    expect(visible.atoms[atom]).toBe(value);
    expect(visible.timeline.toxicityHistory).toMatchObject([{ ...event, rawTerm: term, canonicalDrug: drug }]);
    expect(read("2025-01-14").atoms[atom]).toBeUndefined();
  });

  it.each(["exfoliative dermatitis", "exfoliative rash", "severe cutaneous reaction", "rash"])(
    "keeps peak attributed grades after recovery from TEN and %s", term => {
      const events: CareEvent[] = [
        { ...day("ten"), kind: "toxicity", causality: "Enfortumab-vedotin", toxicity: "TEN", grade: 4, resolved: true },
        { ...day("skin"), kind: "toxicity", causality: "Thalidomide", toxicity: term, grade: 4, resolved: true },
        { ...tox("sjs", "enfortumab-vedotin", "SJS", 3), ...day("sjs", feb.asOfClinical) },
        { ...tox("mild", "thalidomide", "rash", 1), ...day("mild", feb.asOfClinical) },
      ];
      expect(projectCareState(events.reverse(), feb).toPatientInput(base).atoms).toEqual({
        priorEnfortumabSjsGrade: 4, priorThalidomideRashGrade: 4,
      });
    },
  );

  it("keeps mild rash distinct from SJS and does not infer drug attribution from a course", () => {
    const events: CareEvent[] = [
      { ...day("start"), kind: "treatment-start", drugs: ["enfortumab-vedotin", "thalidomide"] },
      { ...day("unknown"), kind: "toxicity", toxicity: "TEN", grade: 4 },
      { ...day("possible"), kind: "toxicity", toxicity: "rash", grade: 4, causality: "possibly thalidomide" },
      tox("other", "paclitaxel", "SJS", 4), tox("mild", "enfortumab-vedotin", "rash", 1),
      tox("rash", "thalidomide", "rash", 1), tox("past", "rituximab", "PML", 4),
    ];
    const input = projectCareState(events, jan).toPatientInput(base);
    expect(input.atoms).toEqual({ priorThalidomideRashGrade: 1 });
    expect(input.safetyHolds).toEqual([]);
  });

  it("tracks active PML across drugs until a later resolution becomes known", () => {
    const events = [
      tox("active", "obinutuzumab", "PML", 3, false), tox("past", "rituximab", "PML", 4),
      { ...tox("resolved", "obinutuzumab", "PML", 3), ...day("resolved", "2025-01-10", "2025-01-12") },
    ];
    expect(projectCareState(events, { ...feb, asOfKnown: "2025-01-11" }).toPatientInput(base).atoms.activePml).toBe("present");
    expect(projectCareState(events, feb).toPatientInput(base).atoms.activePml).toBeUndefined();
  });

  const qtc = (id: string, value: number) => ({ ...day(id), kind: "observation" as const, metric: "qtc", unit: "ms", value });
  it.each([["a", "z"], ["z", "a"]])("preserves the QTc conflict for %s=510 and %s=430 in either order", (high, low) => {
    const a = qtc(high, 510), b = qtc(low, 430);
    for (const events of [[a, b], [b, a]]) {
      const state = projectCareState(events, jan);
      expect(state.conflictingObservations).toEqual([{ metric: "qtc", effectiveAt: jan.asOfClinical, eventIds: ["a", "z"] }]);
      expect(state.latestObservations.qtc).toBeUndefined();
      const input = state.toPatientInput({ ...base, baselineQtc: ["qtc-480-or-below"] });
      expect(input.atoms).toEqual({ qtcConflict: "conflict" });
      expect(input.patient.baselineQtc).toBeUndefined();
    }
  });

  it("clears the QTc conflict on correction or repeat and accepts matching reports", () => {
    const high = qtc("a", 510), low = qtc("z", 430);
    const correction = { ...low, supersedesEventId: high.id, knownAt: "2025-01-02" };
    expect(projectCareState([correction, high], jan).toPatientInput(base).atoms).toEqual({ qtcMs: 510 });
    for (const events of [[correction, high], [low, qtc("same", 430)], [high, low, { ...low, ...day("repeat", "2025-01-02") }]]) {
      const state = projectCareState(events, { asOfClinical: "2025-01-02" });
      expect(state.conflictingObservations).toEqual([]);
      expect(state.toPatientInput(base).atoms).toEqual({ qtcMs: 430 });
    }
  });
});

describe.each([
  ["osimertinib", "symptomatic congestive heart failure", "symptomatic CHF", 3, "priorOsimertinibSymptomaticChfGrade"],
  ["dasatinib", "pulmonary arterial hypertension", "confirmed PAH", 3, "priorDasatinibPahGrade"],
  ["trametinib", "retinal vein occlusion", "RVO", 3, "priorTrametinibRvoGrade"],
  ["sunitinib", "thrombotic microangiopathy", "TMA", 4, "priorSunitinibTmaGrade"],
  ["enzalutamide", "seizure", "Seizure", 3, "priorEnzalutamideSeizureGrade"],
  ["avapritinib", "intracranial hemorrhage", "intracranial haemorrhage", 3, "priorAvapritinibIchGrade"],
  ["lenvatinib", "arterial thrombotic event", "arterial_thrombotic_event", 3, "priorLenvatinibAteGrade"],
  ["axitinib", "reversible posterior leukoencephalopathy syndrome", "RPLS", 3, "priorAxitinibRplsGrade"],
] as const)("%s attributed toxicity history (v17 and v18 B01–B04)", (drugId, toxicity, alias, grade, atom) => {
  const base = { cancer: "breast-cancer" };
  const event = { ...day("tox", "2025-01-10", "2025-01-12"), kind: "toxicity" as const, drugId, toxicity, grade, resolved: true };

  it("requires both dates and honours a later correction to grade zero", () => {
    const events = [event, { ...event, id: "fix", knownAt: "2025-01-14", supersedesEventId: event.id, grade: 0 }];
    const read = (asOfKnown: string, asOfClinical = feb.asOfClinical) =>
      projectCareState(events, { asOfClinical, asOfKnown }).toPatientInput(base);
    expect(read("2025-01-11").atoms).toEqual({});
    expect(read("2025-01-12", "2025-01-09").atoms).toEqual({});
    const visible = read("2025-01-12", "2025-01-10");
    expect(visible.atoms).toEqual({ [atom]: grade });
    expect(visible.timeline.toxicityHistory).toMatchObject([{ ...event, rawTerm: toxicity, canonicalDrug: drugId }]);
    expect(read("2025-01-14").atoms).toEqual({});
  });

  it("keeps the highest attributed grade across aliases, resolution and later milder events", () => {
    const mild = { ...event, ...day("mild", feb.asOfClinical), grade: 1, resolved: false };
    const peak = { ...day("peak"), kind: "toxicity" as const, causality: drugId.toUpperCase(), toxicity: alias, grade: 3, resolved: true };
    const other = { ...event, id: "other", drugId: "dabrafenib", grade: 4 };
    expect(projectCareState([mild, other], feb).toPatientInput(base).atoms).toEqual({ [atom]: 1 });
    expect(projectCareState([mild, other, peak], feb).toPatientInput(base).atoms).toEqual({ [atom]: 3 });
  });

  it("does not infer attribution from exposure or uncertain text, or flag a resolved grade 1 rash", () => {
    const events: CareEvent[] = [
      { ...day("start"), kind: "treatment-start", drugs: [drugId] },
      { ...event, id: "unknown", drugId: undefined },
      { ...event, id: "possible", drugId: undefined, causality: "possibly " + drugId },
      { ...event, id: "other", drugId: "dabrafenib", causality: drugId },
      { ...event, id: "rash", toxicity: "rash", grade: 1 },
    ];
    const input = projectCareState(events, feb).toPatientInput(base);
    expect(input.atoms).toEqual({});
    expect(input.safetyHolds).toEqual([]);
  });
});

describe("Child-Pugh scores, classifications and discrepancies (v14 B04)", () => {
  const score = (value: number, categorical?: string, metric = "childPugh") =>
    ({ ...day("score"), kind: "observation" as const, metric, value, unit: "points", categorical });

  it.each([
    [5, "A", "a"], [6, "A", "a"], [7, "B", "b7"], [8, "B", "b8-9"], [9, "B", "b8-9"],
    [10, "C", "c"], [11, "C", "c"], [15, "C", "c"],
  ] as const)("projects %i points as class %s", (value, grade, band) => {
    for (const metric of ["childPugh", "childPughScore"]) {
      const input = projectCareState([score(value, undefined, metric)], jan).toPatientInput({ cancer: "dlbcl" });
      expect(input.atoms).toMatchObject({ childPughScore: value, childPugh: grade, childPughClass: grade });
      expect(input.patient.childPugh).toEqual([band]);
      expect(input.timeline.conflicts).toEqual([]);
    }
  });

  it.each([4, 6.5, 16])("does not manufacture a class from %i points", value => {
    const input = projectCareState([score(value)], jan).toPatientInput({ cancer: "hcc" });
    expect(input.atoms.childPugh).toBeUndefined();
    expect(input.patient.childPugh).toBeUndefined();
  });

  it("retains C and a named hold whichever source gives the reassuring class", () => {
    const base = { cancer: "dlbcl" };
    for (const input of [
      projectCareState([score(5)], jan).toPatientInput({ ...base, childPugh: ["c"] }),
      projectCareState([score(5)], jan).toPatientInput({ ...base, hepaticFunction: ["severely-impaired"] }),
      projectCareState([score(11)], jan).toPatientInput({ ...base, childPugh: ["a"] }),
      projectCareState([score(11, "A")], jan).toPatientInput(base),
      projectCareState([score(5, "C")], jan).toPatientInput(base),
      projectCareState([score(5), { ...day("dx"), kind: "diagnosis", cancerId: "dlbcl", facts: { childPugh: "c" } }], jan).toPatientInput(base),
    ]) {
      expect(input.atoms).toMatchObject({ childPugh: "C", childPughClass: "C", childPughConflict: "conflict" });
      expect(input.patient.childPugh).toEqual(["c"]);
      expect(input.timeline.conflicts).toEqual(input.safetyHolds);
      expect(input.safetyHolds).toMatchObject([{
        kind: "child-pugh-conflict", severity: "hold", eventIds: expect.arrayContaining(["score"]), detail: expect.stringMatching(/Child-Pugh.*conflict/),
      }]);
    }
    expect(projectCareState([score(5, "A")], jan).toPatientInput({ ...base, childPugh: ["a"] }).safetyHolds).toEqual([]);
  });

  it("preserves conflicting scores without selecting a numeric winner, and retracts only the withdrawn score", () => {
    const events: CareEvent[] = [
      score(5), { ...score(11), id: "severe" },
      { ...day("withdraw", "2025-01-01", "2025-01-02"), kind: "retraction", supersedesEventId: "severe", reason: "Correction" },
    ];
    const state = projectCareState(events, jan);
    const before = state.toPatientInput({ cancer: "hcc" });
    expect(state.conflictingObservations).toMatchObject([{ metric: "childPugh", eventIds: ["score", "severe"] }]);
    expect(before.atoms.childPughScore).toBeUndefined();
    expect(before.atoms.childPugh).toBe("C");
    expect(before.safetyHolds).toMatchObject([{ kind: "child-pugh-conflict", eventIds: ["score", "severe"] }]);
    const after = projectCareState(events, { ...jan, asOfKnown: "2025-01-02" }).toPatientInput({ cancer: "hcc" });
    expect(after.atoms.childPugh).toBe("A");
    expect(after.safetyHolds).toEqual([]);
  });

  it("carries stale severe scores even under a discordant A, expires reassurance and accepts a fresh repeat", () => {
    const read = (...events: CareEvent[]) => projectCareState(events, feb).toPatientInput({ cancer: "hcc" });
    expect(read(score(5)).atoms.childPugh).toBeUndefined();
    const old = projectCareState([score(5, undefined, "childPughScore")], { ...feb, freshnessDays: { childPugh: 31 } });
    expect(old.toPatientInput({ cancer: "hcc" }).atoms.childPugh).toBe("A");
    expect(read(score(11, "A")).atoms.childPugh).toBe("C");
    expect(read(score(11), { ...score(5), ...day("repeat", "2025-02-01") }).atoms.childPugh).toBe("A");
  });
});
