import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LABEL_SPECIFIC_SAFETY_RULES } from "./label-specific-safety";
import { buildReleaseManifestV2 } from "./proof-v2";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { canonicalJson, sha256Hex } from "./proof";
import { LABEL_ANC_FLOORS, LABEL_RENAL_RULES } from "@/components/ReasoningWorkbenchSafetyOrgan";
import {
  ANTHRACYCLINE_CUMULATIVE_ATOMS, ANTHRACYCLINE_CUMULATIVE_BASIS, MEDIASTINAL_BASIS, PDL1_BASIS, PLASMA_BASIS, PREOPERATIVE_BASIS,
  measuredSafetyFacts,
} from "@/components/ReasoningWorkbenchSafety";
import { interventionKey, strategyAlternatives } from "./intervention";
import {
  ASSAY_NEGATIVE_VALUES, CYTOTOXIC, PDL1_DIMENSIONS, PLATINUMS, SAFETY_DIMENSIONS,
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
import { DIMENSIONS, normalizeSituation, type AtomicValues, type Situation } from "./situation";
import {
  SAFETY_RULE_FAMILIES, auditSafetyMirrorCoverage, compileSafetyRulePack, decodeSafetyPack, digestRules, encodeSafetyPack, evaluateCompiledRules, evaluateCompiledSafetyPack,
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

function liveSource(withBoard = true): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of decisionModels) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  if (withBoard) Object.assign(bases, {
    "preoperative-unresectable": [PREOPERATIVE_BASIS], "plasma-ctdna-negative": [PLASMA_BASIS], "pdl1-assay": [PDL1_BASIS],
    "anthracycline-cumulative": [ANTHRACYCLINE_CUMULATIVE_BASIS], "anthracycline-after-mediastinal-radiotherapy": [MEDIASTINAL_BASIS],
  });
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    ...(withBoard ? { board: {
      cytotoxic: CYTOTOXIC, platinums: PLATINUMS, anthracyclineLimits: ANTHRACYCLINE_CUMULATIVE_ATOMS, renal: LABEL_RENAL_RULES,
      anc: LABEL_ANC_FLOORS, labels: LABEL_SPECIFIC_SAFETY_RULES,
    } } : {}),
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
    expect(() => decodeSafetyPack(JSON.stringify({ ...JSON.parse(wire), d: "stale" }))).toThrow(/dictionary/);
    expect(encodeSafetyPack(back)).toBe(wire);
    back.rules[0].drugs.push("changed");
    expect(decodeSafetyPack(wire)).toEqual(pack);
  });

  it("reuses reviewed label rows and preserves overrides without changing the dictionary", () => {
    const slice = sliceSafetyPack(compact, { drugs: ["enfortumab-vedotin"] });
    const wire = encodeSafetyPack(slice);
    const rule = slice.rules.find(r => r.gate === "enfortumab-vedotin-hyperglycaemia")!;
    expect(wire).not.toContain(rule.requiredCheck);
    const changed = decodeSafetyPack(wire);
    const override = changed.rules.find(r => r.gate === rule.gate)!;
    override.requiredCheck += " (test override)";
    override.sourceBasis.section = "test";
    changed.digest = digestRules(changed.rules);
    expect(decodeSafetyPack(encodeSafetyPack(changed))).toEqual(changed);
    expect(decodeSafetyPack(wire)).toEqual(slice);
  });

  it("decodes a version 1 pack and rejects changed rule data", () => {
    const empty = sliceSafetyPack(compileSafetyRulePack(liveSource(false)), { drugs: [] });
    const table = ["schema", empty.schema, "rules", "regimens", "topical", "routeLabels", "digest", empty.digest];
    const legacy = { f: "onco-safety-pack/1", s: table, b: { 0: 1, 2: [], 3: {}, 4: {}, 5: {}, 6: 7 } };
    expect(decodeSafetyPack(JSON.stringify(legacy))).toEqual(empty);
    const changed = { ...compact, rules: compact.rules.slice(1) };
    expect(() => decodeSafetyPack(encodeSafetyPack(changed))).toThrow(/digest/);
  });

  it("preserves the full proof manifest SHA-256 with the original source tables and with the additional board tables", () => {
    const digest = (p: CompiledSafetyPack) => sha256Hex(canonicalJson(p));
    for (const board of [false, true]) {
      const a = compileSafetyRulePack(liveSource(board), { includeBasisText: true });
      const b = compileSafetyRulePack(liveSource(board), { includeBasisText: true });
      const wire = encodeSafetyPack(a);
      expect(digest(b)).toBe(digest(a));
      if (board) expect(buildReleaseManifestV2(g, []).safetyRulePackSha256).toBe(digest(a));
      expect(digest(decodeSafetyPack(wire))).toBe(digest(a));
      expect(encodeSafetyPack(b)).toBe(wire);
      console.log("SAFETY-SHA256", { board, sha256: digest(a) });
    }
  });
});

describe("compiled safety rules: boundaries, exactly as each label words its cut", () => {
  it("reviews cumulative bleomycin strictly above 400 units, including on a backbone", () => {
    const option = opt([], { regimens: [["bleomycin"], ["cisplatin"]] });
    const read = (priorBleomycinUnits: number) => run(option, {}, { priorBleomycinUnits });
    expect(read(400)).toEqual([]);
    expect(read(400.1)).toMatchObject([{
      gate: "bleomycin-cumulative", severity: "warning", viaBackbone: true, drugs: ["bleomycin"],
      requiredCheck: expect.stringMatching(/lung.*cumulative/i), sourceBasis: { citation: "dailymed:640602f9-a7df-46f0-a9b1-19c471008bee" },
    }]);
  });

  it("keeps mandatory and optional label holds distinct and coalesces duplicate triggers", () => {
    const atoms = { daysSinceMajorSurgery: 0, woundHealing: "unhealed", recentHaemoptysisMl: 2.5, recentHemoptysisMl: 5 };
    const optional = opt([], { regimens: [["bevacizumab"], ["cisplatin"]] });
    expect(brief(run(optional, {}, atoms))).toEqual(["bevacizumab-haemoptysis:warning:bevacizumab", "bevacizumab-surgery:warning:bevacizumab"]);
    expect(brief(run(opt(["bevacizumab"]), {}, atoms))).toEqual(["bevacizumab-haemoptysis:hold:bevacizumab", "bevacizumab-surgery:hold:bevacizumab"]);
    expect(run(opt(["bevacizumab"]), {}, { daysSinceMajorSurgery: 28, recentHemoptysisMl: 2.49 })).toEqual([]);
  });

  it.each([
    ["paclitaxel", "priorPaclitaxelHypersensitivityGrade", "contraindicated", "e4be6cbf-72b9-4f7f-9b1b-459b2d35961a"],
    ["oxaliplatin", "priorPlatinumHypersensitivityGrade", "contraindicated", "e9e47f3c-9acc-44f5-b0bd-d26fe9d35d64"],
    ["bevacizumab", "priorBevacizumabGiPerforation", "hold", "939b5d1f-9fb2-4499-80ef-0607aa6b114e"],
    ["enfortumab-vedotin", "priorEnfortumabSjsGrade", "hold", "b5631d3e-4604-4363-8f20-11dfc5a4a8ed"],
    ["lenalidomide", "priorThalidomideRashGrade", "hold", "5fa97bf5-28a2-48f1-8955-f56012d296be"],
    ["osimertinib", "priorOsimertinibSymptomaticChfGrade", "hold", "5e81b4a7-b971-45e1-9c31-29cea8c87ce7"],
    ["dasatinib", "priorDasatinibPahGrade", "hold", "4764f37b-c9e6-4ede-bcc2-8a03b7c521df"],
    ["trametinib", "priorTrametinibRvoGrade", "hold", "0002ad27-779d-42ab-83b5-bc65453412a1"],
    ["sunitinib", "priorSunitinibTmaGrade", "hold", "43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c"],
    ["enzalutamide", "priorEnzalutamideSeizureGrade", "hold", "b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf"],
    ["avapritinib", "priorAvapritinibIchGrade", "hold", "645c887c-8cd4-4623-8da9-ac223d71a8b9"],
    ["lenvatinib", "priorLenvatinibAteGrade", "hold", "f4bedd21-efde-44c6-9d9c-b48b78d7ed1e"],
    ["axitinib", "priorAxitinibRplsGrade", "hold", "84137882-e000-47da-bd5b-fa76ab3c76f9"],
  ])("blocks mandatory %s re-exposure and warns for an optional backbone", (drug, atom, severity, setid) => {
    const atoms = { [atom]: 4 };
    expect(run(opt([drug]), {}, atoms)).toMatchObject([{
      drugs: [drug], severity, trigger: { dimension: atom, values: ["4"] }, sourceBasis: { citation: "dailymed:" + setid },
    }]);
    expect(run(opt([], { regimens: [[drug], ["cisplatin"]] }), {}, atoms)).toMatchObject([{
      drugs: [drug], severity: "warning", viaBackbone: true,
    }]);
    expect(run(opt([drug]), {}, { [atom]: 0 })).toEqual([]);
    expect(run(opt(["carboplatin"]), {}, atoms)).toEqual([]);
  });

  it("retains permanent discontinuation at the lowest positive grade for each attributed toxicity", () => {
    const therapy = opt(["osimertinib", "dasatinib", "trametinib", "sunitinib"]);
    for (const [atom, drug] of [
      ["priorOsimertinibSymptomaticChfGrade", "osimertinib"], ["priorDasatinibPahGrade", "dasatinib"],
      ["priorTrametinibRvoGrade", "trametinib"], ["priorSunitinibTmaGrade", "sunitinib"],
    ]) {
      expect(run(therapy, {}, { [atom]: 1 })).toMatchObject([{
        drugs: [drug], severity: "hold", requiredCheck: expect.stringMatching(/^Permanently discontinue/),
      }]);
    }
  });

  it.each([
    ["priorEnzalutamideSeizureGrade", "enzalutamide"],
    ["priorAvapritinibIchGrade", "avapritinib"],
    ["priorLenvatinibAteGrade", "lenvatinib"],
    ["priorAxitinibRplsGrade", "axitinib"],
  ])("blocks re-exposure at grade 1 for %s", (atom, drug) => {
    expect(run(opt([drug]), {}, { [atom]: 1 })).toMatchObject([{
      drugs: [drug], severity: "hold", requiredCheck: expect.stringMatching(/^Permanently discontinue/),
    }]);
  });

  it("distinguishes any confirmed SJS/TEN history, grade 4 thalidomide rash and active PML", () => {
    const therapy = opt(["enfortumab-vedotin", "lenalidomide", "rituximab"]);
    expect(run(therapy, {}, { priorEnfortumabSjsGrade: 0, priorThalidomideRashGrade: 3, activePml: "resolved" })).toEqual([]);
    expect(brief(run(therapy, {}, { priorEnfortumabSjsGrade: 1 }))).toEqual(["enfortumab-sjs-ten:hold:enfortumab-vedotin"]);
    expect(run(therapy, {}, { activePml: "present" })).toMatchObject([{
      drugs: ["rituximab"], severity: "hold", sourceBasis: { citation: "dailymed:b172773b-3905-4a1c-ad95-bab4b6126563" },
    }]);
  });

  it("holds only QT-prolonging drugs while readings conflict", () => {
    const conflict = { qtcConflict: "conflict" };
    expect(pack.rules.find(r => r.gate === "qtc-conflict")?.drugs).toEqual(QT_PROLONGING);
    expect(brief(run(opt(["ribociclib", "letrozole"]), {}, conflict))).toEqual(["qtc-conflict:hold:ribociclib"]);
    expect(run(opt(["letrozole"]), {}, conflict)).toEqual([]);
    expect(run(opt(["ribociclib"]), {}, { qtcMs: 430 })).toEqual([]);
  });

  it("reports checkpoint history conflicts with the toxicity and never blocks for a conflict alone", () => {
    const atoms = { checkpointHistoryConflict: "conflict", priorCheckpointMyocarditisGrade: 2, checkpointRechallengeHold: "hold" };
    const option = opt(["nivolumab", "ipilimumab"]);
    expect(run(option, {}, atoms)).toMatchObject([{
      gate: "checkpoint-rechallenge", severity: "hold", drugs: ["nivolumab", "ipilimumab"],
      requiredCheck: expect.stringMatching(/checkpoint rechallenge.*myocarditis.*conflict/i),
    }]);
    expect(run(option, {}, { checkpointHistoryConflict: "conflict", priorCheckpointMyocarditisGrade: 1 })).toEqual([]);
  });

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

  it("distinguishes optional backbones from mandatory risks across regimens", () => {
    const chemo = opt(["pembrolizumab"], { regimens: [["pembrolizumab", "cisplatin"], ["pembrolizumab", "carboplatin"]] });
    const renal = run(chemo, { renalFunction: ["crcl-under-30"] }).filter(f => f.family === "organ-renal");
    expect(brief(renal)).toEqual(["cisplatin-renal:warning:cisplatin"]);
    expect(renal[0].viaBackbone).toBe(true);
    // Pregnancy reads every drug the option may give, at full severity.
    const pregnant = run(chemo, { pregnancyStatus: ["pregnant"] });
    expect(pregnant.find(f => f.gate === "pregnancy-fetal-harm")?.drugs.sort()).toEqual(["carboplatin", "cisplatin", "pembrolizumab"]);
    expect(pregnant.find(f => f.gate === "pregnancy-fetal-harm")?.severity).toBe("hold");
    // The only allowed backbone gives pemetrexed. Its own renal hold stands beside the cisplatin contraindication.
    const own = run(opt(["cisplatin"], { regimens: [["cisplatin", "pemetrexed"]] }), { renalFunction: ["crcl-under-30"] });
    expect(brief(own.filter(f => f.family === "organ-renal"))).toEqual(["cisplatin-renal:contraindicated:cisplatin", "pemetrexed-renal:hold:pemetrexed"]);
    const parp = opt(["pembrolizumab"], { regimens: [["pembrolizumab", "talazoparib"], ["pembrolizumab", "carboplatin"]] });
    expect(of("organ-haematologic", run(parp, {}, { anc: 500 }))).toEqual(["talazoparib-anc:warning:talazoparib"]);
    expect(of("organ-haematologic", run(opt(["talazoparib"], { regimens: [["talazoparib", "pembrolizumab"]] }), {}, { anc: 500 })))
      .toEqual(["talazoparib-anc:hold:talazoparib"]);
  });

  it("checks every permissible backbone and keeps TIP specific to penile cancer", () => {
    const dpd = (regimens: string[][]) => of("pharmacogenomic", run(opt([], { regimens }), { dpydStatus: ["poor-metaboliser"] }));
    expect(dpd([["fluorouracil"], ["capecitabine"]])).toEqual(["dpyd-deficiency:contraindicated:fluorouracil+capecitabine"]);
    expect(dpd([["fluorouracil"], ["irinotecan"]])).toEqual(["dpyd-deficiency:warning:fluorouracil"]);
    const tip = (modelCancer: string, extra: string[] = []) => run(opt(["paclitaxel", "ifosfamide", "cisplatin", ...extra], { modelCancer }),
      { baselineNeuropathy: ["grade-2-or-higher"] }).find(f => f.gate === "neuropathy")?.severity;
    expect(tip("penile")).toBe("hold");
    expect(tip("testicular")).toBe("warning");
    expect(tip("penile", ["carboplatin"])).toBe("warning");
  });

  it("honours measured organ thresholds even when the liver was marked adequate", () => {
    const liver = (drug: string, atoms: AtomicValues) => run(opt([drug]), { hepaticFunction: ["adequate"] }, atoms);
    const doxo = (atoms: AtomicValues) => liver("doxorubicin", atoms).map(f => f.severity);
    expect(doxo({ bilirubinUmolL: 19.9 })).toEqual([]);
    for (const bilirubinUmolL of [20, 50, 85.5]) expect(doxo({ bilirubinUmolL })).toEqual(["warning"]);
    expect(doxo({ bilirubinMgDl: 5 })).toEqual(["warning"]);
    expect(doxo({ bilirubinUmolL: 85.51 })).toEqual(["contraindicated"]);
    expect(doxo({ bilirubinMgDl: 6 })).toEqual(["contraindicated"]);
    expect(doxo({ childPugh: "C", bilirubinUmolL: 40 })).toEqual(["contraindicated"]);
    const doc = (atoms: AtomicValues) => liver("docetaxel", atoms);
    expect(doc({ astTimesUln: 1.5, alpTimesUln: 3 })).toEqual([]);
    expect(doc({ altTimesUln: 2, alkalinePhosphataseTimesUln: 2.5 })).toEqual([]);
    for (const rows of [doc({ bilirubinTimesUln: 2 }), doc({ bilirubinMgDl: 2, bilirubinUlnMgDl: 1 }),
      doc({ astTimesUln: 1.51, alpTimesUln: 2.51 }), doc({ altTimesUln: 2, alkalinePhosphataseTimesUln: 3 }),
      liver("brentuximab-vedotin", { childPugh: "B" }), liver("brentuximab-vedotin", { childPugh: "C" })]) {
      expect(rows).toMatchObject([{ severity: "hold", requiredCheck: expect.stringMatching(/conflicts.*adequate liver function/) }]);
    }
    expect(crcl(["brentuximab-vedotin"], 29)).toEqual(["brentuximab-vedotin-renal:hold:brentuximab-vedotin"]);
    expect(crcl(["brentuximab-vedotin"], 30)).toEqual([]);
  });

  it("screens pharmacogenomic atoms across backbones without extending the *6 label to other products", () => {
    const option = opt(["sacituzumab-govitecan"], { regimens: [["sacituzumab-govitecan", "irinotecan", "mercaptopurine"]] });
    for (const ugt1a1Genotype of ["*6/*6", "*6/*28", "*28/*6"]) {
      expect(run(option, {}, { ugt1a1Genotype })).toMatchObject([{ drugs: ["irinotecan"], severity: "warning", viaBackbone: true }]);
    }
    for (const ugt1a1Genotype of ["*28/*28", "homozygous-28"]) {
      expect(run(opt(["irinotecan"]), { ugt1a1Genotype: ["homozygous-28"] }, { ugt1a1Genotype })).toHaveLength(1);
      expect(run(opt(["irinotecan"]), {}, { ugt1a1Genotype })).toMatchObject([{ gate: "ugt1a1-homozygous" }]);
    }
    for (const ugt1a1Genotype of ["*1/*1", "6/6"]) expect(run(option, {}, {
      ugt1a1Genotype, tpmtStatus: "normal-metaboliser", nudt15Status: "normal-metaboliser",
    })).toEqual([]);
    expect(brief(run(option, {}, { tpmtStatus: "poor-metaboliser", nudt15Status: "poor-metaboliser" }))).toEqual([
      "nudt15-deficiency:warning:mercaptopurine", "tpmt-deficiency:warning:mercaptopurine",
    ]);
  });

  it("screens each six-month colon backbone for poor DPYD metabolism", () => {
    const o = decisionModels.flatMap(m => m.options).find(o => o.id === "opt-colon-doublet-6m")!;
    const regimens = safetyRegimens(o);
    expect(regimens).toEqual([["oxaliplatin", "capecitabine"], ["oxaliplatin", "fluorouracil"]]);
    const option = opt(optionDrugs(o), { regimens });
    expect(run(option, { dpydStatus: ["poor-metaboliser"] })).toMatchObject([{
      gate: "dpyd-deficiency", severity: "contraindicated", drugs: ["capecitabine", "fluorouracil"], viaBackbone: true,
    }]);
    expect(run(option, { dpydStatus: ["normal-metaboliser"] })).toEqual([]);
  });

  it("keeps moderate CYP3A inhibition distinct from strong-only restrictions", () => {
    const facts = { cyp3a4Comedication: ["moderate-inhibitor"] };
    expect(run(opt(["olaparib"]), facts)).toMatchObject([{
      gate: "drug-interaction-cyp3a4", severity: "warning", drugs: ["olaparib"],
      trigger: { dimension: "cyp3a4Comedication", values: ["moderate-inhibitor"] },
      sourceBasis: { citation: "dailymed:741ff3e3-dc1a-45a6-84e5-2481b27131aa" },
    }]);
    expect(run(opt(["pacritinib"]), facts)).toEqual([]);
    const everolimus = opt(["everolimus"]);
    expect(run(everolimus, facts)).toMatchObject([{
      gate: "drug-interaction-cyp3a4", severity: "warning", drugs: ["everolimus"],
      sourceBasis: { citation: "dailymed:2150f73a-179b-4afc-b8ce-67c85cc72f04", section: "7.1" },
      requiredCheck: expect.stringContaining("everolimus"),
    }]);
    expect(brief(run(everolimus, { ...facts, pgpComedication: ["inhibitor"] }))).toEqual([
      "drug-interaction-cyp3a4:warning:everolimus", "pgp-inhibitor:warning:everolimus",
    ]);
  });

  it("requires a confirmed simultaneous CYP3A4 exposure for the pharmacist hold", () => {
    const option = opt(["ribociclib", "cisplatin"]);
    const dual = { cyp3a4Comedication: ["strong-inducer", "strong-inhibitor"] };
    expect(run(option, dual)).toEqual([]);
    expect(run(option, dual, { cyp3a4ComedicationConflict: "hold" })).toMatchObject([{
      gate: "comedication-conflict", severity: "hold", drugs: ["ribociclib"], requiredCheck: expect.stringContaining("pharmacist"),
    }]);
    for (const direction of dual.cyp3a4Comedication)
      expect(brief(run(option, { cyp3a4Comedication: [direction] }))).toEqual(["drug-interaction-cyp3a4:warning:ribociclib"]);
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
// Include every declared safety value, even where it does not appear in a compiled predicate.
for (const d of SAFETY_DIMENSIONS) for (const value of DIMENSION_VALUES[d]) {
  cases.push({ id: `dimension:${d}:${value}`, kind: "positive", facts: { [d]: [value] }, atoms: {} });
}
for (const [atom, cut] of [["lvefPercent", 50], ["neuropathyGrade", 2]] as const) {
  for (const n of [cut - 1, cut, cut + 1]) cases.push({ id: `${atom}:${n}`, kind: "boundary", facts: {}, atoms: { [atom]: n } });
}
for (const [atom, value] of [["interstitialLungDisease", "active"], ["interstitialLungDisease", "history"],
  ["anticoagulation", "therapeutic"], ["bleedingRisk", "high"]] as const) {
  cases.push({ id: `${atom}:${value}`, kind: "positive", facts: {}, atoms: { [atom]: value } });
}
for (const ksType of ["hiv-associated", "classic"]) for (const anc of [999, 1000, 1499, 1500]) {
  cases.push({ id: `${ksType}:${anc}`, kind: "boundary", facts: { ksType: [ksType] }, atoms: { anc } });
}
function optionEvidence(o: DecisionOption) {
  const branches = optionSituations(o).map(branch => normalizeSituation(branch, parents));
  const negativeAssays = Object.fromEntries(Object.entries(ASSAY_NEGATIVE_VALUES).filter(([d, negative]) =>
    branches.some(b => (b as unknown as Record<string, string[]>)[d]?.includes(String(negative)))));
  return {
    preoperativeOnly: branches.length > 0 && branches.every(b => b.phase?.length && b.phase.every(v => v === "neoadjuvant")),
    negativeAssays: negativeAssays as Record<string, string>, pdl1Dimensions: PDL1_DIMENSIONS,
  };
}
const compiledOptionOf = (m: DecisionModel, o: DecisionOption): CompiledOption => ({
  ...optionEvidence(o), id: o.id, drugs: optionDrugs(o), ...(o.coAdministered?.length ? { regimens: safetyRegimens(o) } : {}), topical: topicalDrugs(o),
  procedures: optionProcedures(o), radiotherapy: radiotherapyItems(o.intervention.map(interventionKey)), alternatives: strategyAlternatives(o.intervention),
  reads: [...optionReads(o, parents)], modelReads: [...readDimensions(m, parents)], modelCancer: m.situation.cancer,
});
const compiledOptions = new Map(decisionModels.map(m => [m.id, m.options.map(o => compiledOptionOf(m, o))]));
const patientOf = (m: DecisionModel, c: MirrorCase) => ({ ...m.situation, ...c.facts }) as Situation;
function compiledPatientOf(m: DecisionModel, c: MirrorCase): CompiledPatient {
  const p = patientOf(m, c) as unknown as Record<string, unknown>;
  const facts = Object.fromEntries(Object.entries(p).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).map(String)]));
  const measured = measuredSafetyFacts(c.atoms);
  return {
    facts: { ...facts, ...measured.facts }, activeIld: measured.activeIld, atoms: c.atoms,
    lineage: lineageOf(typeof p.cancer === "string" ? p.cancer : m.situation.cancer),
  };
}
const scopeOf = (m: DecisionModel) => {
  const options = compiledOptions.get(m.id)!;
  return {
    drugs: [...new Set(options.flatMap(o => [...o.drugs, ...(o.regimens?.flat() ?? []), ...(o.alternatives?.flat() ?? [])]))].sort(),
    options: m.options.map(o => o.id), radiotherapy: options.some(o => o.radiotherapy?.length),
  };
};

const serverCache = new Map<string, ReturnType<typeof contraindicationAlertsFor>>();
function serverAlerts(m: DecisionModel, c: MirrorCase) {
  const key = `${m.id}\u0000${c.id}`;
  let hit = serverCache.get(key);
  if (!hit) {
    // Every option open, so that the comparison is of the safety rules, not of eligibility.
    const open = m.options.map(o => ({ id: o.id, eligibility: "applies" as const }));
    hit = contraindicationAlertsFor(g, m, patientOf(m, c), open, Object.keys(c.atoms).length ? { atoms: c.atoms as AtomicValues } : {});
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
    expect(a.uncoveredGates).toEqual({});
    expect(a.evaluations).toBe(decisionModels.length * cases.length);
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
  it("preserves every compiled finding and matches the board alert multiset, including deferred warnings", () => {
    const key = (a: MirrorAlert & { kind: string; dimension: string; values: readonly string[]; deferredToModel: boolean }) =>
      JSON.stringify([a.option, a.gate, a.kind, a.dimension, a.values, a.severity, [...a.drugs].sort(), a.deferredToModel]);
    let alerts = 0;
    let evaluations = 0;
    for (const m of decisionModels) {
      const original = sliceSafetyPack(compact, scopeOf(m));
      const slice = decodeSafetyPack(encodeSafetyPack(original));
      expect(slice, m.id).toEqual(original);
      const cited = sliceSafetyPack(pack, { ...scopeOf(m), includeBasisText: true });
      expect(decodeSafetyPack(encodeSafetyPack(cited)), m.id).toEqual(cited);
      expect(validateCompiledSafetyPack(slice), m.id).toEqual([]);
      for (const c of cases) {
        const patient = compiledPatientOf(m, c);
        const actual: string[] = [];
        for (const o of compiledOptions.get(m.id)!) {
          evaluations++;
          const whole = evaluateCompiledSafetyPack(o, patient, pack);
          const part = evaluateCompiledSafetyPack(o, patient, slice);
          if (canonicalJson(whole) !== canonicalJson(part)) expect(part, `${m.id} ${o.id} ${c.id}`).toEqual(whole);
          actual.push(...part.map(key));
        }
        const expected = serverAlerts(m, c).map(key).sort();
        alerts += expected.length;
        if (JSON.stringify(actual.sort()) !== JSON.stringify(expected)) expect(actual, `${m.id} ${c.id}`).toEqual(expected);
      }
    }
    console.log("SAFETY-EXACT", { models: decisionModels.length, dimensions: SAFETY_DIMENSIONS.length, cases: cases.length, evaluations, alerts });
    expect(evaluations).toBeGreaterThan(10_000);
  }, SLOW_MS);

  it("keeps every model below 5,120 UTF-8 bytes of uncompressed JSON", () => {
    const bytes = (p: CompiledSafetyPack) => Buffer.byteLength(encodeSafetyPack(p), "utf8");
    for (const [name, input] of [["original", compileSafetyRulePack(liveSource(false))], ["board", compact]] as const) {
      const rows = decisionModels.map(m => {
        const slice = sliceSafetyPack(input, scopeOf(m));
        return { model: m.id, rules: slice.rules.length, bytes: bytes(slice) };
      }).sort((a, b) => a.bytes - b.bytes);
      const mid = Math.floor(rows.length / 2);
      const median = (rows[mid].bytes + rows[Math.floor((rows.length - 1) / 2)].bytes) / 2;
      const full = bytes(input);
      console.log(`SAFETY-SLICES ${JSON.stringify({
        name, models: rows.length, full, smallest: rows[0], median, largest: rows.at(-1), top5: rows.slice(-5).reverse(),
        under5k: rows.filter(r => r.bytes < 5 * 1024).length, rows,
      })}`);
      expect(rows.length).toBeGreaterThanOrEqual(74);
      for (const r of rows) {
        expect(r.bytes, r.model).toBeLessThan(5 * 1024);
        expect(r.bytes, r.model).toBeLessThan(full);
      }
    }
  }, SLOW_MS);
});
