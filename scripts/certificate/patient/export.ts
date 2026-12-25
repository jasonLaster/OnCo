/** Emit one postfix expression per case. The TS oracle travels separately from its inputs. */
import { readFileSync, writeFileSync, writeSync } from "node:fs";
import { argumentData, argumentGraph, citableResults, decisionModels } from "../../../src/data/reasoning";
import { eligibilityOf, optionSituations } from "../../../src/lib/reasoning/decision";
import { awaitsBreastProcedure, careSettingConflict } from "../../../src/lib/reasoning/eligibility";
import { excludesSubtype } from "../../../src/lib/reasoning/subtype-exclusions";
import { DIMENSIONS, DIMENSION_META, normalizeSituation, situationDimensions, cancerRelation,
  CANCER_PARENTS, SituationSchema, type Dimension, type Situation } from "../../../src/lib/reasoning/situation";
import { evaluateRule, factKey, loadRules, lookupPatientFact, RuleSchema, type Criterion, type Patient, type Rule } from "../../../src/lib/reasoning/criterion";
import { registryRules, tps } from "../../../src/lib/reasoning/criterion.fixtures";
import { evaluateDoubtAppliesWhen, evaluateTrialRules, normalizeTrialRule, projectChartToPatient, resolveCohortTrialIds, scaleBoundsToIntegers,
  type ChartRecord } from "../../../src/lib/reasoning/trial-eligibility";

const parents = argumentGraph().cancerParents;
const cancers = Object.keys(CANCER_PARENTS);
const stats = { aids: decisionModels.length, options: 0, branches: 0, own: 0, removals: 0,
  changes: 0, cancerChanges: 0, gtnOmitted: 0, priorRequirements: 0, priorExclusions: 0,
  atomicCriteria: 0, safetyContextsExcluded: 0, fixtures: 0, faults: 0 };
const unknown = ["yes","no"];
function leaf(name: string, possible: readonly string[], allowed: readonly string[], source = "edition-64",
  trust = "authored-judgement") {
  return { input: { name, source, trust, factTrust: "checked", replaced: false, permitted: false }, possible, allowed,
    gtnOmitted: false, bounds: null as null | { lo:number; hi:number; lower:number|null; upper:number|null;
      strictLo:boolean; strictHi:boolean } };
}
type Tokens = (ReturnType<typeof leaf> | "all" | "any" | "not")[];
function join(op: "all" | "any", parts: Tokens[]): Tokens {
  if (!parts.length) throw Error("empty expression");
  return parts.reduce((a,b) => [...a,...b,op]);
}
function emit(name: string, expected: string, tokens: Tokens) {
  writeSync(1,JSON.stringify({ name,expected,tokens }) + "\n");
}
function domain(s: Situation, d: Dimension): readonly string[] {
  return s[d] ?? (DIMENSION_META[d].exhaustive ? DIMENSIONS[d] : [...DIMENSIONS[d],"@unlisted"]);
}

function branch(id:string, b:Situation, patient:Situation): Tokens {
  const relation = cancerRelation(b.cancer,patient.cancer,parents);
  if (relation === "differs") return [leaf(id+"/family",[patient.cancer],[b.cancer])];
  // When the stated cancer is a parent, test the named subtype as a possible refinement.
  const p = relation === "broader" ? { ...patient,cancer:b.cancer } : patient;
  const family = [p.cancer];
  if (relation === "broader") family.push(patient.cancer);
  const parts: Tokens[] = [[leaf(id+"/family",family,[p.cancer])],
    [leaf(id+"/subtype",[p.cancer],excludesSubtype(b,p.cancer,parents,p.analExtent) || careSettingConflict(b,p,parents) ? [] : [p.cancer])]];
  const implied = normalizeSituation(b,parents), norm = normalizeSituation(p,parents);
  // Whether the operation is done is not stated, so the choice of operation stays unknown.
  if (awaitsBreastProcedure(b,p)) parts.push([leaf(id+"/breastProcedure",DIMENSIONS.breastProcedure,["planning"])]);
  for (const d of situationDimensions(b,implied)) {
    if (!b[d] && !implied[d]) continue;
    const l = leaf(id+"/"+d,domain(norm,d),domain(implied,d));
    if (d === "clinicalStage" && b.cancer === "gestational-trophoblastic" &&
      b.gtnSetting?.every(x => ["low","upper-low","adverse"].includes(x)) &&
      b.clinicalStage?.length === 3 && !b.clinicalStage.includes("IV")) {
      l.input.name += "/low-risk-gtn";
      l.gtnOmitted = !p.clinicalStage;
      if (l.gtnOmitted) stats.gtnOmitted++;
    }
    parts.push([l]);
  }
  return join("all",parts);
}
const translate = { applies:"met",ineligible:"not-met",undetermined:"unknown" };
function compare(id:string, b:Situation, p:Situation) {
  emit(id,translate[eligibilityOf(p,b,parents).eligibility],branch(id,b,p));
}

function trial(r:Rule,p:Patient,c:Criterion): Tokens {
  if ("not" in c) return [...trial(r,p,c.not),"not"];
  if ("unless" in c) return join("any",[trial(r,p,c.unless.rule),trial(r,p,c.unless.except)]);
  if ("all" in c) return join("all",c.all.map(x=>trial(r,p,x)));
  if ("any" in c) return join("any",c.any.map(x=>trial(r,p,x)));
  const key = factKey(c), f = lookupPatientFact(p, c);
  const l = leaf(r.id+"/"+key,unknown,["yes"],"quote" in r.source ? r.source.quoteSha256 : r.source.note,
    r.trust === "checked" && r.source.kind === "authored-judgement" ? "authored-judgement" : r.trust);
  l.input.permitted = r.statedAs === "permitted";
  if (r.lost.length || (r.reach.kind !== "all" && p.reach?.[r.reach.kind] !== r.reach.text)) return [l];
  if (!f || c.atom === "text") return [l];
  if ("values" in c || (c.atom === "treatment" && !c.count)) {
    if (!("values" in f) || !f.values.length) return [l];
    l.possible = f.values;
    if ("values" in c) l.allowed = c.values;
  } else {
    if ("values" in f) return [l];
    const b = c.atom === "treatment" ? c.count : c;
    if (!b || (f.min === undefined && f.max === undefined)) return [l];
    // Preserve exact order for one-sided intervals (e.g. { min: 2 } -> [2, +Inf)) using finite sentinels strictly beyond b.min/b.max.
    const anchor = f.min ?? f.max!;
    const lo = f.min ?? Math.min(anchor, b.min ?? anchor, b.max ?? anchor) - 1;
    const hi = f.max ?? Math.max(anchor, b.min ?? anchor, b.max ?? anchor) + 1;
    const scaled = scaleBoundsToIntegers(lo, hi, b.min, b.max);
    l.bounds = { ...scaled,
      strictLo:c.atom==="number" && !!c.minExclusive,strictHi:c.atom==="number" && !!c.maxExclusive };
  }
  return [l];
}
function fixtures() {
  for (const r of [...registryRules,tps]) {
    for (const x of [undefined,0,1,2,3,49,50,51]) {
      const p:Patient = { facts:{} };
      function fill(c:Criterion) {
        if ("atom" in c) {
          if (x !== undefined) p.facts[factKey(c)] = "values" in c ?
            { values:[x%2 ? "no" : c.values[0]] } : { min:x,max:x };
        } else if ("not" in c) fill(c.not);
        else if ("unless" in c) { fill(c.unless.rule); fill(c.unless.except); }
        else ("all" in c ? c.all : c.any).forEach(fill);
      }
      fill(r.criterion);
      // The second run is synthetic. It does not confer an audit on the registry line.
      for (const rule of [r,{ ...r,trust:"checked",source:{kind:"authored-judgement",note:"synthetic test"} } as Rule]) {
        emit(rule.id+"/"+rule.trust+"/"+x,evaluateRule(rule,p).verdict,trial(rule,p,rule.criterion));
        stats.fixtures++;
        if (rule.trust === "checked") {
          const permission = { ...rule, statedAs: "permitted" as const };
          emit(rule.id+"/permitted/"+x,evaluateRule(permission,p).verdict,trial(permission,p,permission.criterion));
          stats.fixtures++;
        }
      }
    }
  }
}
function faults() {
  const good = leaf("synthetic",["yes"],["yes"]);
  const boundary = leaf("minimum",unknown,["yes"]);
  boundary.bounds = { lo:2,hi:2,lower:2,upper:null,strictLo:true,strictHi:false };
  const cases: [string,string,Tokens][] = [
    ["polarity","met",[good,"not"]],
    ["dropped-exception","met",[leaf("low-risk-gtn",["I","II","III","IV"],["I","II","III"])]],
    ["strict","met",[boundary]],
    ["unknown-as-met","met",[leaf("missing",unknown,["yes"])]],
    ["unverified","met",[{...good,input:{...good.input,factTrust:"quoted"}}]],
    ["replaced","met",[{...good,input:{...good.input,replaced:true}}]],
  ];
  for (const row of cases) { emit(...row); stats.faults++; }
}
function charts(path:string) {
  const patients = SituationSchema.array().length(21).parse(JSON.parse(readFileSync(path,"utf8")));
  const options = { applies:0,undetermined:0,ineligible:0 };
  let originals = 0, removals = 0, changes = 0, unions = 0;
  for (const [index,p] of patients.entries()) {
    for (const model of decisionModels) for (const option of model.options) {
      const branches = optionSituations(option);
      const prefix = "chart-"+index+"/"+model.id+"/"+option.id;
      const expected = eligibilityOf(p,branches,parents).eligibility;
      options[expected]++;
      emit(prefix,translate[expected],
        join("any",branches.map((b,i)=>branch(prefix+"/"+i,b,p))));
      unions++;
      for (const [i,b] of branches.entries()) {
        const id = prefix+"/"+i;
        compare(id,b,p); originals++;
        for (const d of situationDimensions(p)) {
          if (!p[d]) continue;
          const q = { ...p };
          delete q[d];
          compare(id+"/remove/"+d,b,q); removals++;
          for (const v of DIMENSIONS[d]) {
            if (p[d]?.length===1 && p[d]?.[0]===v) continue;
            compare(id+"/set/"+d+"/"+v,b,{ ...q,[d]:[v] }); changes++;
          }
        }
      }
    }
  }
  console.error(JSON.stringify({ charts:patients.length,originals,removals,changes,unions,options }));
}
type P1EvalBundle = {
  charts: ChartRecord[];
  rules: unknown[];
  chartTrials?: Record<string, { trials?: string[] }>;
  p6TrialLinks?: { result: string; trialId?: string | null }[];
  p5Doubts?: { id: string; targetClaim: string; axis: string; threatens: string; appliesWhen?: unknown }[];
};

function p1Eval(bundlePath: string, outPath?: string) {
  const bundle = JSON.parse(readFileSync(bundlePath, "utf8")) as P1EvalBundle;
  const allRules = bundle.rules.flatMap(r => normalizeTrialRule(RuleSchema.parse(r)));
  const loadedRules = loadRules(allRules);
  const rulesByTrial = new Map<string, Rule[]>();
  for (const r of allRules) {
    const arr = rulesByTrial.get(r.subject.id) ?? [];
    arr.push(r);
    rulesByTrial.set(r.subject.id, arr);
  }

  const resultsById = citableResults();
  const cohortsById = new Map(argumentData.cohorts.map(c => [c.id, c]));
  const claimsById = new Map(argumentData.claims.map(c => [c.id, c]));
  const p6ByResult = new Map<string, string>();
  for (const row of bundle.p6TrialLinks ?? []) {
    if (row.trialId) p6ByResult.set(row.result, row.trialId);
  }

  function cohortChainIds(cohortId: string | undefined, seen = new Set<string>()): string[] {
    if (!cohortId || seen.has(cohortId)) return [];
    const c = cohortsById.get(cohortId);
    if (!c) return [];
    seen.add(cohortId);
    const parentIds = typeof c.containedIn === "string" ? [c.containedIn] : (c.containedIn ?? []);
    return [cohortId, ...parentIds.flatMap(pid => cohortChainIds(pid, seen))];
  }
  function rootTrials(cohortId: string | undefined): string[] {
    const chain = cohortChainIds(cohortId);
    const out = new Set<string>();
    for (const cid of chain) {
      const t = cohortsById.get(cid)?.trial;
      if (t) for (const resolved of resolveCohortTrialIds(chain, t)) out.add(resolved);
    }
    return [...out];
  }
  function claimClosure(ids: string[]): Set<string> {
    const out = new Set<string>();
    const stack = [...ids];
    while (stack.length) {
      const id = stack.pop()!;
      if (out.has(id)) continue;
      const cl = claimsById.get(id);
      if (!cl) continue;
      out.add(id);
      for (const p of cl.premises ?? []) stack.push(p);
    }
    return out;
  }

  const optionTrials = new Map<string, { base: string[]; p6Added: string[]; all: string[]; claims: string[] }>();
  for (const model of decisionModels) {
    for (const option of model.options) {
      const cf = claimClosure((option.argumentsFor ?? []).map(a => a.claim));
      const baseSet = new Set<string>();
      const p6Added = new Set<string>();
      for (const cid of cf) {
        const cl = claimsById.get(cid);
        if (!cl || !("evidence" in cl) || !Array.isArray(cl.evidence)) continue;
        for (const ev of cl.evidence) {
          if (ev.direction !== "supports" || !ev.result) continue;
          const cited = resultsById.get(ev.result);
          const cohort = cited?.result && "cohort" in cited.result ? (cited.result as { cohort?: string }).cohort : undefined;
          for (const t of rootTrials(cohort)) baseSet.add(t);
          const linked = p6ByResult.get(ev.result);
          if (linked && !baseSet.has(linked)) p6Added.add(linked);
        }
      }
      const all = [...new Set([...baseSet, ...p6Added])].sort();
      optionTrials.set(`${model.id}/${option.id}`, {
        base: [...baseSet].sort(),
        p6Added: [...p6Added].sort(),
        all,
        claims: [...cf].sort(),
      });
    }
  }

  const p5AppliesWhen = (bundle.p5Doubts ?? [])
    .filter(d => d.appliesWhen !== undefined && d.appliesWhen !== null)
    .map(d => ({ ...d, rule: RuleSchema.parse(d.appliesWhen) }));

  const emittedLean = new Set<string>();
  let leanTrialChecks = 0;
  let leanDoubtChecks = 0;
  let totalOptionTrialRuleChecks = 0;
  const chartReports: unknown[] = [];

  for (const chart of bundle.charts) {
    if (chart.evaluable === false) {
      chartReports.push({
        chartId: chart.id,
        evaluable: false,
        notEvaluableReason: chart.notEvaluableReason ?? "marked unevaluable",
        options: [],
        referencedTrials: [],
        doubtScope: [],
      });
      continue;
    }

    const patient = projectChartToPatient(chart, parents);
    const trialEvalCache = new Map<string, ReturnType<typeof evaluateTrialRules>>();
    const evalTrialOnce = (trialId: string) => {
      let cached = trialEvalCache.get(trialId);
      if (!cached) {
        const trialRules = rulesByTrial.get(trialId) ?? [];
        cached = evaluateTrialRules(trialId, trialRules, patient);
        trialEvalCache.set(trialId, cached);
        for (const r of loadRules(trialRules)) {
          const key = `p1/${chart.id}/${trialId}/${r.id}`;
          if (!emittedLean.has(key)) {
            emittedLean.add(key);
            const res = evaluateRule(r, patient);
            emit(key, res.verdict, trial(r, patient, r.criterion));
            leanTrialChecks++;
          }
        }
      }
      return cached;
    };

    const optionReports: unknown[] = [];
    let appliesCount = 0;
    let undeterminedCount = 0;
    for (const model of decisionModels) {
      for (const option of model.options) {
        const elig = eligibilityOf(chart.situation, optionSituations(option), parents);
        if (elig.eligibility === "ineligible") continue;
        if (elig.eligibility === "applies") appliesCount++;
        else undeterminedCount++;
        const linkInfo = optionTrials.get(`${model.id}/${option.id}`) ?? { base: [], p6Added: [], all: [], claims: [] };
        const trialResults = linkInfo.all.map(tid => {
          const ev = evalTrialOnce(tid);
          totalOptionTrialRuleChecks += ev.loadedRules;
          return {
            trialId: tid,
            viaP6: linkInfo.p6Added.includes(tid),
            hasP1Rules: (rulesByTrial.get(tid)?.length ?? 0) > 0,
            verdict: ev.verdict,
            totalRules: ev.totalRules,
            loadedRules: ev.loadedRules,
            rejectedRules: ev.rejectedRules,
            checkedRules: ev.checkedRules,
            metCount: ev.metCount,
            notMetCount: ev.notMetCount,
            unknownCount: ev.unknownCount,
            caveats: ev.caveats,
            witnessRuleIds: ev.witnessRuleIds,
            missingFacts: ev.missingFacts,
          };
        });
        optionReports.push({
          modelId: model.id,
          optionId: option.id,
          optionLabel: option.label,
          eligibility: elig.eligibility,
          missingDimensions: elig.missingDimensions,
          linkedTrials: trialResults,
          caveatCount: trialResults.reduce((n, t) => n + t.caveats.length, 0),
        });
      }
    }

    const refTrialIds = [...new Set(bundle.chartTrials?.[chart.id]?.trials ?? [])].sort();
    const referencedTrials = refTrialIds.map(tid => {
      const ev = evalTrialOnce(tid);
      return {
        trialId: tid,
        hasP1Rules: (rulesByTrial.get(tid)?.length ?? 0) > 0,
        verdict: ev.verdict,
        totalRules: ev.totalRules,
        loadedRules: ev.loadedRules,
        rejectedRules: ev.rejectedRules,
        checkedRules: ev.checkedRules,
        metCount: ev.metCount,
        notMetCount: ev.notMetCount,
        unknownCount: ev.unknownCount,
        caveats: ev.caveats,
        witnessRuleIds: ev.witnessRuleIds,
        missingFacts: ev.missingFacts,
      };
    });

    const doubtScope = p5AppliesWhen.map(d => {
      const ev = evaluateDoubtAppliesWhen(d.id, d.rule, patient);
      const key = `p5/${chart.id}/${d.id}/${d.rule.id}`;
      if (!emittedLean.has(key)) {
        emittedLean.add(key);
        emit(key, ev.verdict, trial(d.rule, patient, d.rule.criterion));
        leanDoubtChecks++;
      }
      return {
        ...ev,
        targetClaim: d.targetClaim,
        axis: d.axis,
        threatens: d.threatens,
      };
    });

    chartReports.push({
      chartId: chart.id,
      evaluable: true,
      cancer: chart.situation.cancer,
      optionCount: optionReports.length,
      appliesCount,
      undeterminedCount,
      options: optionReports,
      referencedTrials,
      doubtScope,
    });
  }

  const summary = {
    totalCharts: bundle.charts.length,
    evaluableCharts: bundle.charts.filter(c => c.evaluable !== false).length,
    excludedCharts: bundle.charts.filter(c => c.evaluable === false).map(c => ({ id: c.id, reason: c.notEvaluableReason })),
    totalP1Rules: allRules.length,
    loadedP1Rules: loadedRules.length,
    rejectedP1Rules: allRules.length - loadedRules.length,
    checkedP1Rules: allRules.filter(r => r.trust === "checked").length,
    leanTrialChecks,
    leanDoubtChecks,
    leanTotalChecks: leanTrialChecks + leanDoubtChecks,
    totalOptionTrialRuleChecks,
  };
  if (outPath) {
    writeFileSync(outPath, JSON.stringify({ summary, charts: chartReports }, null, 2));
  }
  console.error(JSON.stringify(summary));
}

if (process.argv[2] === "--charts") charts(process.argv[3]);
else if (process.argv[2] === "--p1-eval") {
  const outIdx = process.argv.indexOf("--out");
  p1Eval(process.argv[3], outIdx !== -1 ? process.argv[outIdx + 1] : undefined);
}
else if (process.argv.includes("--faults")) faults();
else {
  fixtures();
  for (const model of decisionModels) for (const o of model.options) {
    stats.options++;
    stats.priorRequirements += o.requiresPriorClass?.length ?? 0;
    stats.priorExclusions += o.excludesPriorOutcome?.length ?? 0;
    stats.atomicCriteria += Number(!!o.atomicCriteria);
    for (const [i,b] of optionSituations(o).entries()) {
      stats.branches++;
      stats.safetyContextsExcluded++;
      const id = model.id+"/"+o.id+"/"+i;
      compare(id,b,b); stats.own++;
      for (const d of situationDimensions(b)) {
        if (!b[d]) continue;
        const p = { ...b };
        delete p[d];
        compare(id+"/remove/"+d,b,p); stats.removals++;
        for (const v of DIMENSIONS[d]) {
          if (b[d]?.length===1 && b[d]?.[0]===v) continue;
          compare(id+"/set/"+d+"/"+v,b,{ ...p,[d]:[v] }); stats.changes++;
        }
      }
      for (const cancer of cancers) if (cancer!==b.cancer) {
        compare(id+"/cancer/"+cancer,b,{ ...b,cancer }); stats.cancerChanges++;
      }
    }
  }
  if (stats.aids !== 77 || stats.branches !== 1010) throw Error("unexpected edition");
}
console.error(JSON.stringify(stats));
