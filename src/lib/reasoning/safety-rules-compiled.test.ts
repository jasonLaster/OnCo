import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import type { DecisionModel, DecisionOption } from "./decision";
import { interventionKey, strategyAlternatives } from "./intervention";
import {
  ANTHRACYCLINES, ANTI_CD20, ANTI_VEGF, BLEEDING_HIGH_RISK_LABELLED, BLEEDING_LABELLED, BTK_INHIBITORS, CARDIAC_LVEF_LABELLED_DRUGS,
  CHECKPOINT_INHIBITORS, CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED,
  HEPATIC_DELIVERY_PROCEDURES, HER2_DIRECTED, HORMONAL, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC, QTC_PLAUSIBLE_MS, QT_MONITORED,
  QT_PROLONGING, QT_START_LIMIT_MS, SAFETY_GATES, SN38_DRUGS, contraindicationAlertsFor, optionDrugs, optionProcedures, optionReads,
  qtcBarsStart, readDimensions, safetyRegimens,
} from "./patient-safety";
import { organRules } from "./patient-safety-organ";
import { ddiIndex } from "./patient-safety-ddi";
import { REGIMEN_COMPONENTS, TOPICAL_OPTIONS, systemic, topicalDrugs } from "./safety-fitness";
import {
  COMBINATION_IDS, EMBRYO_FETAL_TOXIC, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS,
  PREGNANCY_CONTRAINDICATED, ROUTE_LABELS, radiotherapyItems,
} from "./reproductive-safety";
import { DIMENSIONS, type AtomicValues, type Situation } from "./situation";
import {
  SAFETY_RULE_FAMILIES, auditSafetyMirrorCoverage, compileSafetyRulePack, decodeSafetyPack, digestRules, encodeSafetyPack, evaluateCompiledRules,
  mirrorCases, packGates, sliceSafetyPack, sortFindings, validateCompiledSafetyPack,
  type CompiledOption, type CompiledPatient, type CompiledSafetyPack, type MirrorAlert, type MirrorAudit, type MirrorCase, type SafetyFinding,
  type SafetyRuleSource,
} from "./safety-rules-compiled";

/**
 * The compiled safety rules (safety-rules-compiled.ts) against the board's own gates (patient-safety.ts). The source
 * the compiler reads is assembled here from the live tables, so a drug added to a list, a threshold moved in a label
 * row or a gate added to the board shows up in the audit below as a divergence by (model, option, gate family).
 */

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
const g = argumentGraph();
const parents = g.cancerParents;

function liveSource(): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of decisionModels) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    lists: {
      checkpoint: CHECKPOINT_INHIBITORS, anthracyclines: ANTHRACYCLINES, her2Directed: HER2_DIRECTED, lvefLabelled: CARDIAC_LVEF_LABELLED_DRUGS,
      neurotoxic: NEUROTOXIC, ildAdcs: ILD_HIGH_RISK_ADCS, ildLabelled: ILD_LABELLED, antiVegf: ANTI_VEGF, fluoropyrimidines: FLUOROPYRIMIDINES,
      sn38: SN38_DRUGS, qtMonitored: QT_MONITORED, qtProlonging: QT_PROLONGING, antiCd20: ANTI_CD20, hbvLabelled: HBV_LABELLED, hormonal: HORMONAL,
      // safety-fitness.ts `systemic`: leucovorin and the regimen ids are not anticancer drugs of their own.
      nonSystemic: [...Object.keys(REGIMEN_COMPONENTS), ...[...universe].filter(d => !systemic([d]).length)],
      btk: BTK_INHIBITORS, bleeding: BLEEDING_LABELLED, bleedingHighRisk: BLEEDING_HIGH_RISK_LABELLED,
      hepaticDeliveryProcedures: HEPATIC_DELIVERY_PROCEDURES, cyp3a4InducerTargets: CYP3A4_INDUCER_TARGETS, cyp3a4InhibitorTargets: CYP3A4_INHIBITOR_TARGETS,
    },
    qt: {
      startLimitMs: QT_START_LIMIT_MS,
      // Kisqali starts only below its limit, so its limit itself bars it (patient-safety.ts `qtcBarsStart`).
      barredAtLimit: Object.keys(QT_START_LIMIT_MS).filter(d => qtcBarsStart(d, QT_START_LIMIT_MS[d])),
      plausibleMs: [QTC_PLAUSIBLE_MS.min, QTC_PLAUSIBLE_MS.max],
    },
    // patient-safety.ts `measuredDrugFindings`: the cumulative cisplatin dose that prompts a review.
    cisplatinCumulativeReviewMgM2: 300,
    organ: { renal: organRules.renal, liver: organRules.liver, counts: organRules.counts },
    // patient-safety-ddi via ReasoningWorkbenchSafetyDdi.ts `ddiWarnings`: the prostate switch gives one drug at a time.
    ddi: { ...ddi, inPlanExceptions: [{ option: "mprost-arpi-switch", perpetrator: "enzalutamide", substrate: "abiraterone" }] },
    pregnancy: {
      contraindicated: PREGNANCY_CONTRAINDICATED, fetalHarm: EMBRYO_FETAL_TOXIC, noStatement: Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      notDrugs: [...COMBINATION_IDS, ...NON_DRUG_IDS], routeLabels: ROUTE_LABELS,
    },
    // reproductive-safety.ts `pelvicRadiotherapy` and `abdominalRadiotherapy`, whose word and id lists are not exported.
    radiotherapy: {
      pelvicWords: ["pelvic", "pelvis"], pelvicIds: PELVIC_RADIOTHERAPY_IDS, pelvicCancers: PELVIC_RADIOTHERAPY_CANCERS,
      abdominalIds: ["pancreatic-radiotherapy", "retroperitoneal-radiotherapy"],
    },
    regimens: REGIMEN_COMPONENTS, topical: TOPICAL_OPTIONS, bases, labelSources,
  };
}

const source = liveSource();
const pack = compileSafetyRulePack(source, { includeBasisText: true });
const compact = compileSafetyRulePack(source);
const DIMENSION_VALUES = DIMENSIONS as unknown as Record<string, readonly string[]>;

const lineageOf = (cancer?: string): string[] => {
  const out: string[] = [];
  for (let id = cancer; id && !out.includes(id); id = parents.get(id)) out.push(id);
  return out;
};
const opt = (drugs: string[], extra: Partial<CompiledOption> = {}): CompiledOption => ({ id: "test", drugs, ...extra });
const run = (o: CompiledOption, facts: Record<string, string[]> = {}, atoms: Record<string, number | string | undefined> = {}, lineage: string[] = []) =>
  evaluateCompiledRules(o, { facts, atoms, lineage }, pack);
const brief = (fs: readonly SafetyFinding[]) => fs.map(f => `${f.gate}:${f.severity}:${f.drugs.join("+")}`);
const of = (family: string, fs: readonly SafetyFinding[]) => brief(fs.filter(f => f.family === family));
const crcl = (drugs: string[], n: number, extra: Partial<CompiledOption> = {}) => of("organ-renal", run(opt(drugs, extra), {}, { creatinineClearanceMlMin: n }));
const qtc = (drugs: string[], n: number | string, facts: Record<string, string[]> = {}, extra: Partial<CompiledOption> = {}) =>
  of("qtc", run(opt(drugs, extra), facts, { qtcMs: n }));

// ---------------------------------------------------------------------------------------------------------------------

describe("compiled safety rules: the module is browser-safe", () => {
  const text = readFileSync("src/lib/reasoning/safety-rules-compiled.ts", "utf8");

  it("imports nothing at run time: no corpus, no graph, no engine, no Node built-in", () => {
    const imports = [...text.matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[^;]*?\bfrom\s+)?["']([^"']+)["']/gm)].map(m => m[1]);
    expect(imports).toEqual([]);
    expect(text).not.toMatch(/@\/data\//);
    expect(text).not.toMatch(/\brequire\(|\bimport\(/);
  });

  it("compiles a sound, deterministic pack", () => {
    expect(validateCompiledSafetyPack(pack)).toEqual([]);
    expect(validateCompiledSafetyPack(compact)).toEqual([]);
    const again = compileSafetyRulePack(liveSource());
    expect(JSON.stringify(again)).toBe(JSON.stringify(compact));
    expect(again.digest).toBe(compact.digest);
    expect(pack.digest).toBe(compact.digest);
    // Every family is present, and every rule names its basis and the check it asks for.
    expect(new Set(pack.rules.map(r => r.family))).toEqual(new Set(SAFETY_RULE_FAMILIES));
    for (const r of pack.rules) {
      expect(r.sourceBasis.citation.length, r.ruleId).toBeGreaterThan(4);
      if (r.sourceBasis.citation.startsWith("dailymed:")) expect(r.sourceBasis.citation, r.ruleId).toMatch(/^dailymed:[0-9a-f-]{36}$/);
      expect(r.requiredCheck.length, r.ruleId).toBeGreaterThan(3);
    }
  });

  it("names what breaks the schema", () => {
    const broken = structuredClone(compact) as CompiledSafetyPack;
    const renal = broken.rules.find(r => r.condition.kind === "stated" && r.condition.measured)!;
    if (renal.condition.kind === "stated") renal.condition.measured!.cutoff = Number.NaN;
    broken.rules.push({ ...broken.rules[0] });
    const problems = validateCompiledSafetyPack(broken);
    expect(problems.some(p => p.includes("cutoff"))).toBe(true);
    expect(problems.some(p => p.includes("duplicate"))).toBe(true);
    expect(problems.some(p => p.includes("digest"))).toBe(true);
  });

  it("round-trips the wire form exactly", () => {
    const wire = encodeSafetyPack(pack);
    const back = decodeSafetyPack(wire);
    expect(back).toEqual(pack);
    expect(digestRules(back.rules)).toBe(pack.digest);
    expect(() => decodeSafetyPack(JSON.stringify({ f: "other", s: [], b: {} }))).toThrow();
  });
});

describe("compiled safety rules: boundaries, exactly as each label words its cut", () => {
  it("creatinine clearance: strict below a 'less than' cut, inclusive at a 'to' or 'or lower' cut", () => {
    expect(crcl(["cisplatin"], 59)).toEqual(["cisplatin-renal:contraindicated:cisplatin"]);
    expect(crcl(["cisplatin"], 60)).toEqual([]);
    expect(crcl(["cisplatin"], 61)).toEqual([]);
    expect(crcl(["cisplatin", "carboplatin"], 59)).toEqual(["cisplatin-renal:warning:cisplatin"]);
    expect(crcl(["capecitabine"], 29)).toEqual(["capecitabine-renal:hold:capecitabine"]);
    expect(crcl(["capecitabine"], 30)).toEqual(["capecitabine-renal:warning:capecitabine"]);
    expect(crcl(["capecitabine"], 50)).toEqual(["capecitabine-renal:warning:capecitabine"]);
    expect(crcl(["capecitabine"], 51)).toEqual([]);
    expect(crcl(["capecitabine", "fluorouracil"], 29)).toEqual(["capecitabine-renal:warning:capecitabine"]);
    expect(crcl(["pemetrexed"], 44)).toEqual(["pemetrexed-renal:hold:pemetrexed"]);
    expect(crcl(["pemetrexed"], 45)).toEqual([]);
    expect(crcl(["pemetrexed"], 46)).toEqual([]);
    expect(crcl(["bleomycin"], 49)).toEqual(["bleomycin-renal:warning:bleomycin"]);
    expect(crcl(["bleomycin"], 50)).toEqual([]);
    expect(crcl(["vorasidenib"], 39)).toEqual(["vorasidenib-renal:warning:vorasidenib"]);
    expect(crcl(["vorasidenib"], 40)).toEqual(["vorasidenib-renal:warning:vorasidenib"]);
    expect(crcl(["vorasidenib"], 41)).toEqual([]);
    expect(crcl(["lenalidomide"], 59)).toEqual(["lenalidomide-renal:warning:lenalidomide"]);
    expect(crcl(["lenalidomide"], 60)).toEqual(["lenalidomide-renal:warning:lenalidomide"]);
    expect(crcl(["lenalidomide"], 61)).toEqual([]);
    expect(crcl(["mitotane"], 29)).toEqual(["mitotane-renal:warning:mitotane"]);
    expect(crcl(["mitotane"], 30)).toEqual([]);
    expect(crcl(["mitotane"], 31)).toEqual([]);
  });

  it("eGFR is its own measure: a clearance never stands in for it", () => {
    const egfr = (n: number) => of("organ-renal", run(opt(["afatinib"]), {}, { egfr: n }));
    expect(egfr(28)).toEqual(["afatinib-renal:warning:afatinib"]);
    expect(egfr(29)).toEqual(["afatinib-renal:warning:afatinib"]);
    expect(egfr(30)).toEqual([]);
    expect(crcl(["afatinib"], 10)).toEqual([]);
  });

  it("a stated band acts only when every stated value is one the rule acts on", () => {
    const band = (drugs: string[], values: string[]) => of("organ-renal", run(opt(drugs), { renalFunction: values }));
    expect(band(["capecitabine"], ["crcl-under-30"])).toEqual(["capecitabine-renal:hold:capecitabine"]);
    expect(band(["capecitabine"], ["crcl-30-to-59", "crcl-under-30"])).toEqual(["capecitabine-renal:warning:capecitabine"]);
    expect(band(["capecitabine"], ["crcl-60-or-higher", "crcl-under-30"])).toEqual([]);
    // Vorasidenib's row is "40 mL/min or lower": the 30 to 59 band straddles it and proves nothing.
    expect(band(["vorasidenib"], ["crcl-30-to-59"])).toEqual([]);
    expect(band(["vorasidenib"], ["crcl-under-30"])).toEqual(["vorasidenib-renal:warning:vorasidenib"]);
  });

  it("a measurement takes precedence over a stated band on the same quantity", () => {
    expect(of("organ-renal", run(opt(["cisplatin"]), { renalFunction: ["crcl-under-30"] }, { creatinineClearanceMlMin: 90 }))).toEqual([]);
    expect(of("organ-renal", run(opt(["cisplatin"]), { renalFunction: ["crcl-60-or-higher"] }, { creatinineClearanceMlMin: 25 })))
      .toEqual(["cisplatin-renal:contraindicated:cisplatin"]);
  });

  it("QTc: Kisqali bars at 450 ms, the others only above their limit; 480 ms for the monitored drugs", () => {
    expect(qtc(["ribociclib"], 449)).toEqual([]);
    expect(qtc(["ribociclib"], 450)).toEqual(["qt-prolongation:hold:ribociclib"]);
    expect(qtc(["ribociclib"], 451)).toEqual(["qt-prolongation:hold:ribociclib"]);
    for (const drug of ["vandetanib", "quizartinib"]) {
      expect(qtc([drug], 449)).toEqual([]);
      expect(qtc([drug], 450)).toEqual([]);
      expect(qtc([drug], 451)).toEqual([`qt-prolongation:hold:${drug}`]);
    }
    expect(qtc(["pacritinib"], 479)).toEqual([]);
    expect(qtc(["pacritinib"], 480)).toEqual([]);
    expect(qtc(["pacritinib"], 481)).toEqual(["qt-prolongation:hold:pacritinib"]);
    expect(qtc(["nilotinib"], 480)).toEqual([]);
    expect(qtc(["nilotinib"], 481)).toEqual(["qt-prolongation:hold:nilotinib"]);
    const monitored = QT_MONITORED.find(d => d !== "nilotinib")!;
    expect(qtc([monitored], 479)).toEqual([]);
    expect(qtc([monitored], 480)).toEqual([]);
    expect(qtc([monitored], 481)).toEqual([`qt-prolongation:warning:${monitored}`]);
  });

  it("QTc: a stated band above 480 ms speaks instead of the measurement; a value in seconds is not read as one", () => {
    const both = run(opt(["ribociclib"]), { baselineQtc: ["qtc-over-480"] }, { qtcMs: 455 }).filter(f => f.family === "qtc");
    expect(both.map(f => f.ruleId)).toEqual(["qt-prolongation:start-limit"]);
    expect(both[0].severity).toBe("hold");
    const seconds = run(opt(["ribociclib"]), {}, { qtcMs: 0.45 }).filter(f => f.family === "qtc");
    expect(seconds.map(f => `${f.ruleId}:${f.severity}`)).toEqual(["qtc-implausible:warning"]);
  });

  it("QTc: a drug the option may replace with an unbarred alternative is a warning, not a hold", () => {
    const either = { alternatives: [["cabozantinib", "vandetanib"]] };
    expect(qtc(["cabozantinib", "vandetanib"], 460, {}, either)).toEqual(["qt-prolongation:warning:vandetanib"]);
    expect(qtc(["cabozantinib", "vandetanib"], 470, { baselineQtc: ["qtc-over-480"] }, either)).toEqual(["qt-prolongation:warning:vandetanib"]);
  });

  it("neutrophil and platelet floors: below the floor holds, on it does not; a broader band proves nothing", () => {
    const count = (drug: string, atoms: Record<string, number>, facts: Record<string, string[]> = {}) => of("organ-haematologic", run(opt([drug]), facts, atoms));
    expect(count("talazoparib", { anc: 999 })).toEqual(["talazoparib-anc:hold:talazoparib"]);
    expect(count("talazoparib", { anc: 1000 })).toEqual([]);
    expect(count("talazoparib", { anc: 1001 })).toEqual([]);
    expect(count("talazoparib", { platelets: 49_999 })).toEqual(["talazoparib-platelets:hold:talazoparib"]);
    expect(count("talazoparib", { platelets: 50_000 })).toEqual([]);
    expect(count("trifluridine-tipiracil", { anc: 1499 })).toEqual(["trifluridine-tipiracil-anc:hold:trifluridine-tipiracil"]);
    expect(count("trifluridine-tipiracil", { anc: 1500 })).toEqual([]);
    expect(count("niraparib", { platelets: 149_999 })).toEqual(["niraparib-platelets:warning:niraparib"]);
    expect(count("niraparib", { platelets: 150_000 })).toEqual([]);
    expect(count("talazoparib", {}, { anc: ["below-1000"] })).toEqual(["talazoparib-anc:hold:talazoparib"]);
    expect(count("talazoparib", {}, { anc: ["below-1500"] })).toEqual([]);
    expect(count("talazoparib", { anc: 2000 }, { anc: ["below-1000"] })).toEqual([]);
  });

  it("cumulative cisplatin: a review from 300 mg/m², not before", () => {
    const dose = (n: number) => brief(run(opt(["cisplatin"]), {}, { priorCisplatinMgM2: n }).filter(f => f.gate === "cisplatin-cumulative"));
    expect(dose(299)).toEqual([]);
    expect(dose(300)).toEqual(["cisplatin-cumulative:warning:cisplatin"]);
    expect(dose(301)).toEqual(["cisplatin-cumulative:warning:cisplatin"]);
  });
});

describe("compiled safety rules: route, backbone, absence and lineage", () => {
  const cream = opt(["fluorouracil"], { id: "bcc-fluorouracil", topical: ["fluorouracil"] });
  const infusion = opt(["fluorouracil"]);
  const rule = (fs: readonly SafetyFinding[], gate: string) => fs.filter(f => f.gate === gate).map(f => `${f.ruleId}:${f.severity}`);

  it("reads fluorouracil cream on its own label and the infusion on the injection's", () => {
    expect(rule(run(cream, { dpydStatus: ["poor-metaboliser"] }), "dpyd-deficiency")).toEqual(["dpyd-deficiency:topical:contraindicated"]);
    expect(rule(run(cream, { dpydStatus: ["intermediate-metaboliser"] }), "dpyd-deficiency")).toEqual(["dpyd-deficiency:topical:warning"]);
    expect(rule(run(infusion, { dpydStatus: ["poor-metaboliser"] }), "dpyd-deficiency")).toEqual(["dpyd-deficiency:poor-systemic:contraindicated"]);
    expect(rule(run(infusion, { dpydStatus: ["intermediate-metaboliser"] }), "dpyd-deficiency")).toEqual(["dpyd-deficiency:intermediate-systemic:warning"]);
    expect(brief(run(cream, { anticoagulation: ["therapeutic"] }).filter(f => f.gate === "warfarin-inr"))).toEqual([]);
    expect(brief(run(infusion, { anticoagulation: ["therapeutic"] }).filter(f => f.gate === "warfarin-inr"))).toEqual(["warfarin-inr:warning:fluorouracil"]);
    expect(brief(run(cream, { pregnancyStatus: ["pregnant"] }))).toEqual(["pregnancy-contraindicated:contraindicated:fluorouracil"]);
    expect(brief(run(infusion, { pregnancyStatus: ["pregnant"] }))).toEqual(["pregnancy-fetal-harm:hold:fluorouracil"]);
    const imiquimod = (topical: boolean) => brief(run(opt(["imiquimod"], topical ? { id: "bcc-imiquimod", topical: ["imiquimod"] } : {}), { hbvStatus: ["hbsag-positive"] })
      .filter(f => f.gate === "hbv-reactivation"));
    expect(imiquimod(true)).toEqual([]);
    expect(imiquimod(false)).toEqual(["hbv-reactivation:warning:imiquimod"]);
  });

  it("never drops a drug a backbone gives: a board gate warns on it, a screen holds only what every regimen gives", () => {
    const chemo = opt(["pembrolizumab"], { regimens: [["pembrolizumab", "cisplatin"], ["pembrolizumab", "carboplatin"]] });
    const renal = run(chemo, { renalFunction: ["crcl-under-30"] }).filter(f => f.family === "organ-renal");
    expect(brief(renal)).toEqual(["cisplatin-renal:warning:cisplatin"]);
    expect(renal[0].viaBackbone).toBe(true);
    // Pregnancy reads every drug the option may give, at full severity.
    const pregnant = run(chemo, { pregnancyStatus: ["pregnant"] });
    expect(pregnant.find(f => f.gate === "pregnancy-fetal-harm")?.drugs.sort()).toEqual(["carboplatin", "cisplatin", "pembrolizumab"]);
    expect(pregnant.find(f => f.gate === "pregnancy-fetal-harm")?.severity).toBe("hold");
    // The option's own drug keeps its severity; a backbone drug the gate also names is a warning beside it.
    const own = run(opt(["cisplatin"], { regimens: [["cisplatin", "pemetrexed"]] }), { renalFunction: ["crcl-under-30"] });
    expect(brief(own.filter(f => f.family === "organ-renal"))).toEqual(["cisplatin-renal:contraindicated:cisplatin", "pemetrexed-renal:warning:pemetrexed"]);
    const parp = opt(["pembrolizumab"], { regimens: [["pembrolizumab", "talazoparib"], ["pembrolizumab", "carboplatin"]] });
    expect(of("organ-haematologic", run(parp, {}, { anc: 500 }))).toEqual(["talazoparib-anc:warning:talazoparib"]);
    expect(of("organ-haematologic", run(opt(["talazoparib"], { regimens: [["talazoparib", "pembrolizumab"]] }), {}, { anc: 500 })))
      .toEqual(["talazoparib-anc:hold:talazoparib"]);
  });

  it("says nothing on a fact that was not stated or a value that was not measured", () => {
    const many = opt(["cisplatin", "pemetrexed", "ribociclib", "talazoparib", "fluorouracil"]);
    expect(run(many)).toEqual([]);
    expect(run(many, {}, { creatinineClearanceMlMin: "", qtcMs: undefined, anc: -5, platelets: "n/a", egfr: Number.NaN, priorCisplatinMgM2: " " })).toEqual([]);
    expect(run(many, { renalFunction: ["crcl-60-or-higher"], dpydStatus: ["normal-metaboliser"], pregnancyStatus: ["not-pregnant"] })).toEqual([]);
  });

  it("reads the venetoclax label for the patient's disease", () => {
    const inhibitor = (lineage: string[]) => brief(run(opt(["venetoclax"]), { cyp3a4Comedication: ["strong-inhibitor"] }, {}, lineage)
      .filter(f => f.gate === "drug-interaction-cyp3a4"));
    expect(inhibitor(["aml", "myeloid"])).toEqual(["drug-interaction-cyp3a4:warning:venetoclax"]);
    expect(inhibitor(["cll"])).toEqual(["drug-interaction-cyp3a4:hold:venetoclax"]);
    expect(inhibitor([])).toEqual(["drug-interaction-cyp3a4:hold:venetoclax"]);
  });

  it("defers to the option's evidence, and warns where the model reads the fact elsewhere", () => {
    expect(of("organ-renal", run(opt(["cisplatin"], { reads: ["renalFunction"] }), { renalFunction: ["crcl-under-30"] }))).toEqual([]);
    const deferred = run(opt(["cisplatin"], { modelReads: ["renalFunction"] }), { renalFunction: ["crcl-under-30"] }).filter(f => f.family === "organ-renal");
    expect(brief(deferred)).toEqual(["cisplatin-renal:warning:cisplatin"]);
    expect(deferred[0].deferredToModel).toBe(true);
  });

  it("places radiotherapy in pregnancy by its field", () => {
    const rt = (radiotherapy: string[], modelCancer = "rectal") => brief(run(opt([], { radiotherapy, modelCancer }), { pregnancyStatus: ["pregnant"] }));
    expect(rt(["short-course-pelvic-radiotherapy"])).toEqual(["pregnancy-radiotherapy:contraindicated:short-course-pelvic-radiotherapy"]);
    expect(rt(["pancreatic-radiotherapy"])).toEqual(["pregnancy-radiotherapy:contraindicated:pancreatic-radiotherapy"]);
    expect(rt(["whole-breast-radiotherapy"], "breast")).toEqual(["pregnancy-radiotherapy:hold:whole-breast-radiotherapy"]);
    expect(rt(["chemoradiotherapy"], "anal")).toEqual(["pregnancy-radiotherapy:contraindicated:chemoradiotherapy"]);
  });

  it("is deterministic and sorted, and a bare rule list evaluates as the pack does apart from route labels", () => {
    const o = opt(["cisplatin", "ribociclib", "talazoparib", "venetoclax", "capecitabine"], { regimens: [["cisplatin", "ribociclib", "talazoparib", "venetoclax", "capecitabine", "bevacizumab"]] });
    const facts = { renalFunction: ["crcl-under-30"], pregnancyStatus: ["pregnant"], cyp3a4Comedication: ["strong-inhibitor"], varicesBleedingRisk: ["unscreened"] };
    const atoms = { qtcMs: 500, anc: 800 };
    const a = run(o, facts, atoms), b = run(o, facts, atoms);
    expect(a).toEqual(b);
    expect(sortFindings([...a].reverse())).toEqual(a);
    expect(a.length).toBeGreaterThan(5);
    expect(evaluateCompiledRules(o, { facts, atoms }, pack.rules)).toEqual(evaluateCompiledRules(o, { facts, atoms }, pack));
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Every model, every case: the compiled rules against the board.
// ---------------------------------------------------------------------------------------------------------------------

const cases = mirrorCases(pack, DIMENSION_VALUES);
const compiledOptionOf = (m: DecisionModel, o: DecisionOption): CompiledOption => ({
  id: o.id, drugs: optionDrugs(o), ...(o.coAdministered?.length ? { regimens: safetyRegimens(o) } : {}), topical: topicalDrugs(o),
  procedures: optionProcedures(o), radiotherapy: radiotherapyItems(o.intervention.map(interventionKey)), alternatives: strategyAlternatives(o.intervention),
  reads: [...optionReads(o, parents)], modelReads: [...readDimensions(m, parents)], modelCancer: m.situation.cancer,
});
const compiledOptions = new Map(decisionModels.map(m => [m.id, m.options.map(o => compiledOptionOf(m, o))]));
const patientOf = (m: DecisionModel, c: MirrorCase) => ({ ...m.situation, ...c.facts }) as Situation;
function compiledPatientOf(m: DecisionModel, c: MirrorCase): CompiledPatient {
  const p = patientOf(m, c) as unknown as Record<string, unknown>;
  const facts = Object.fromEntries(Object.entries(p).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).map(String)]));
  return { facts, atoms: c.atoms, lineage: lineageOf(typeof p.cancer === "string" ? p.cancer : m.situation.cancer) };
}
const scopeOf = (m: DecisionModel) => {
  const options = compiledOptions.get(m.id)!;
  return {
    drugs: [...new Set(m.options.flatMap(o => safetyRegimens(o).flat()))].sort(),
    options: m.options.map(o => o.id), radiotherapy: options.some(o => o.radiotherapy?.length),
  };
};

const serverCache = new Map<string, MirrorAlert[]>();
function serverAlerts(m: DecisionModel, c: MirrorCase): MirrorAlert[] {
  const key = `${m.id}\u0000${c.id}`;
  let hit = serverCache.get(key);
  if (!hit) {
    // Every option open, so that the comparison is of the safety rules, not of eligibility.
    const open = m.options.map(o => ({ id: o.id, eligibility: "applies" as const }));
    hit = contraindicationAlertsFor(g, m, patientOf(m, c), open, Object.keys(c.atoms).length ? { atoms: c.atoms as AtomicValues } : {})
      .map(a => ({ option: a.option, gate: a.gate, severity: a.severity, drugs: a.drugs }));
    serverCache.set(key, hit);
  }
  return hit;
}
/** The browser path: slice the pack to the model's drugs, send it over the wire, decode it, evaluate it. */
function browserFor(p: CompiledSafetyPack) {
  const slices = new Map<string, CompiledSafetyPack>();
  return (m: DecisionModel, _g: unknown, c: MirrorCase): SafetyFinding[] => {
    let s = slices.get(m.id);
    if (!s) slices.set(m.id, s = decodeSafetyPack(encodeSafetyPack(sliceSafetyPack(p, scopeOf(m)))));
    const patient = compiledPatientOf(m, c);
    return compiledOptions.get(m.id)!.flatMap(o => evaluateCompiledRules(o, patient, s));
  };
}
const GATES = packGates(pack);
const audit = (p: CompiledSafetyPack, models: readonly DecisionModel[] = decisionModels) =>
  auditSafetyMirrorCoverage(models, g, pack, { modelId: m => m.id, server: (m, _g, c) => serverAlerts(m, c), browser: browserFor(p), cases, gates: GATES });
let baselineAudit: MirrorAudit | undefined;
const baseline = () => (baselineAudit ??= audit(pack));

describe("compiled safety rules: the board and the compiled rules agree on every model", () => {
  it("covers every rule family with positive, negative, absent, boundary and conflicting cases", () => {
    const kinds = new Set(cases.map(c => c.kind));
    for (const k of ["absent", "positive", "negative", "mixed", "boundary", "conflict", "invalid"]) expect(kinds.has(k as MirrorCase["kind"]), k).toBe(true);
    const atoms = (atom: string) => cases.filter(c => c.kind === "boundary" && atom in c.atoms).map(c => Number(c.atoms[atom]));
    for (const n of [29, 30, 31, 39, 40, 41, 44, 45, 46, 49, 50, 51, 59, 60, 61]) expect(atoms("creatinineClearanceMlMin"), `crcl ${n}`).toContain(n);
    for (const n of [449, 450, 451, 479, 480, 481]) expect(atoms("qtcMs"), `qtc ${n}`).toContain(n);
    for (const n of [999, 1000, 1001, 1499, 1500, 1501]) expect(atoms("anc"), `anc ${n}`).toContain(n);
    for (const n of [49_999, 50_000, 50_001, 149_999, 150_000, 150_001]) expect(atoms("platelets"), `platelets ${n}`).toContain(n);
    for (const n of [299, 300, 301]) expect(atoms("priorCisplatinMgM2"), `cisplatin ${n}`).toContain(n);
  });

  it("raises the same alerts as contraindicationAlertsFor, by option, gate, severity and drugs", () => {
    const a = baseline();
    const summary = {
      models: a.models, cases: a.cases, evaluations: a.evaluations, comparisons: a.comparisons, agreements: a.agreements,
      agreementRate: a.agreementRate, divergenceCount: a.divergenceCount, divergencesByFamily: a.divergencesByFamily,
      firedByFamily: a.firedByFamily, casesByKind: a.casesByKind, uncoveredGates: a.uncoveredGates,
      rules: pack.rules.length, gates: GATES.size,
    };
    console.log(`SAFETY-AUDIT ${JSON.stringify(summary)}`);
    expect(a.divergences.slice(0, 15), JSON.stringify(a.divergences.slice(0, 15), null, 1)).toEqual([]);
    expect(a.divergenceCount).toBe(0);
    expect(a.agreementRate).toBe(1);
    expect(a.models).toBe(decisionModels.length);
    expect(a.comparisons).toBeGreaterThan(1000);
    for (const family of SAFETY_RULE_FAMILIES) expect(a.firedByFamily[family] ?? 0, family).toBeGreaterThan(0);
  }, SLOW_MS);

  it("detects a rule stripped from the mirror, and names its model, option and family", () => {
    const a = baseline();
    const target = ["cisplatin-renal", ...Object.keys(a.firedByGate).sort()].find(gate => (a.firedByGate[gate] ?? 0) > 0)!;
    const stripped: CompiledSafetyPack = { ...pack, rules: pack.rules.filter(r => r.gate !== target) };
    const m = audit(stripped);
    expect(m.divergenceCount).toBeGreaterThan(0);
    expect(Object.keys(m.divergencesByFamily)).toEqual([GATES.get(target)]);
    for (const d of m.divergences) {
      expect(d.gate).toBe(target);
      expect(d.kind).toBe("server-only");
      expect(d.family).toBe(GATES.get(target));
      expect(a.modelsByGate[target]).toContain(d.model);
    }
  }, SLOW_MS);

  it("detects a cut moved from strict to inclusive, on the case exactly at the cut", () => {
    const a = baseline();
    const rule = pack.rules.find(r => r.condition.kind === "stated" && r.condition.measured && (a.firedByGate[r.gate] ?? 0) > 0 && r.gate === "cisplatin-renal")
      ?? pack.rules.find(r => r.condition.kind === "stated" && !!r.condition.measured && (a.firedByGate[r.gate] ?? 0) > 0)!;
    const c = rule.condition;
    if (c.kind !== "stated" || !c.measured) throw new Error("no measured renal rule fired");
    const flipped = c.measured.comparator === "<" ? "<=" : "<";
    const moved: CompiledSafetyPack = {
      ...pack,
      rules: pack.rules.map(r => (r === rule ? { ...r, condition: { ...c, measured: { ...c.measured!, comparator: flipped } } } : r)),
    };
    const m = audit(moved, decisionModels.filter(x => a.modelsByGate[rule.gate]?.includes(x.id)));
    expect(m.divergenceCount).toBeGreaterThan(0);
    const atCut = m.divergences.filter(d => d.gate === rule.gate && d.case.includes(`"creatinineClearanceMlMin":${c.measured!.cutoff}}`));
    expect(atCut.length).toBeGreaterThan(0);
    expect(new Set(m.divergences.map(d => d.gate))).toEqual(new Set([rule.gate]));
  }, SLOW_MS);
});

describe("compiled safety rules: a page ships only its own rules", () => {
  it("gives the whole pack's findings from a model's slice, for every option and case", () => {
    let evaluations = 0;
    for (const m of decisionModels) {
      const slice = sliceSafetyPack(pack, scopeOf(m));
      expect(validateCompiledSafetyPack(slice), m.id).toEqual([]);
      for (const c of cases) {
        const patient = compiledPatientOf(m, c);
        for (const o of compiledOptions.get(m.id)!) {
          evaluations++;
          const whole = evaluateCompiledRules(o, patient, pack);
          const part = evaluateCompiledRules(o, patient, slice);
          if (JSON.stringify(whole) !== JSON.stringify(part)) expect(part, `${m.id} ${o.id} ${c.id}`).toEqual(whole);
        }
      }
    }
    expect(evaluations).toBeGreaterThan(10_000);
  }, SLOW_MS);

  it("keeps a single cancer's rule pack under 5 KB on the wire", () => {
    const full = encodeSafetyPack(compact).length;
    const rows = decisionModels.map(m => {
      const slice = sliceSafetyPack(compact, scopeOf(m));
      return { model: m.id, rules: slice.rules.length, wire: encodeSafetyPack(slice).length, json: JSON.stringify(slice).length };
    }).sort((a, b) => a.wire - b.wire);
    const median = rows[Math.floor(rows.length / 2)];
    const withText = encodeSafetyPack(sliceSafetyPack(pack, { ...scopeOf(decisionModels.find(m => m.id === median.model)!), includeBasisText: true })).length;
    console.log(`SAFETY-SLICES ${JSON.stringify({
      fullRules: compact.rules.length, fullWire: full, fullJson: JSON.stringify(compact).length, models: rows.length,
      smallest: rows[0], median, largest: rows[rows.length - 1], medianWithBasisText: withText,
      under5k: rows.filter(r => r.wire < 5 * 1024).length,
    })}`);
    expect(median.wire).toBeLessThan(5 * 1024);
    expect(rows[0].wire).toBeLessThan(5 * 1024);
    for (const r of rows) expect(r.wire, r.model).toBeLessThan(full);
  }, SLOW_MS);
});
