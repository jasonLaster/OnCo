import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { CareEventSchema, diffCareVisits, projectCareState, replayLiteratureShift, type CareEvent } from "./care-timeline";
import { evaluateDecision } from "./decision";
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
    expect(incomplete.cumulativeDoses.doxorubicin).toMatchObject({ total: "unknown", knownSubtotal: 160, unknownCourseIds: ["d-end"] });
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
    expect(during.toPatientInput({ cancer: "breast-cancer" }).patient.pregnancyStatus).toEqual(["pregnant"]);
    const later = projectCareState(events, feb);
    expect(later.radiotherapyFields[0].active).toBe(false);
    expect(later.activeMedicines).toEqual([]);
  });
});

describe("two visits, one edition", () => {
  it("ages counts and clearance at the clinical date, and keeps eGFR distinct", () => {
    const events: CareEvent[] = [diagnosis, crcl("renal", 42),
      { ...day("blood"), kind: "observation", metric: "anc", value: 1.2, unit: "10^9/L" },
      { ...day("filter", "2025-02-01"), kind: "observation", metric: "egfr", value: 70, unit: "mL/min/1.73m²" },
    ];
    const day30 = projectCareState(events, { asOfClinical: "2025-01-31", asOfKnown: "2025-05-01" });
    expect(day30.latestObservations.anc.stale).toBe(false);
    expect(day30.toPatientInput(uro.situation).atoms).toMatchObject({ anc: 1200, creatinineClearanceMlMin: 42 });
    const later = projectCareState(events, feb);
    expect(later.latestObservations.anc.stale).toBe(true);
    expect(later.latestObservations.crcl.stale).toBe(true);
    const input = later.toPatientInput(uro.situation);
    expect(input.atoms).toEqual({ egfr: 70 });
    expect(input.patient.renalFunction).toBeUndefined();
    expect(projectCareState(events, { ...feb, staleObservationDays: 31 }).latestObservations.crcl.stale).toBe(false);
    expect(diffCareVisits(events, jan, feb, uro, g).drivingEvents.map(e => e.id)).toEqual(["renal"]);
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
