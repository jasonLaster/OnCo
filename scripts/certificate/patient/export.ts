/** Emit one postfix expression per case. The TS oracle travels separately from its inputs. */
import { readFileSync, writeSync } from "node:fs";
import { argumentGraph, decisionModels } from "../../../src/data/reasoning";
import { eligibilityOf, optionSituations } from "../../../src/lib/reasoning/decision";
import { excludesSubtype } from "../../../src/lib/reasoning/subtype-exclusions";
import { DIMENSIONS, DIMENSION_META, normalizeSituation, situationDimensions, cancerRelation,
  CANCER_PARENTS, SituationSchema, type Dimension, type Situation } from "../../../src/lib/reasoning/situation";
import { evaluateRule, factKey, type Criterion, type Patient, type Rule } from "../../../src/lib/reasoning/criterion";
import { registryRules, tps } from "../../../src/lib/reasoning/criterion.fixtures";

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
    [leaf(id+"/subtype",[p.cancer],excludesSubtype(b,p.cancer,parents,p.analExtent) ? [] : [p.cancer])]];
  const implied = normalizeSituation(b,parents), norm = normalizeSituation(p,parents);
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
  const key = factKey(c), f = p.facts[key];
  const l = leaf(r.id+"/"+key,unknown,["yes"],"quote" in r.source ? r.source.quoteSha256 : r.source.note,
    r.trust === "checked" && r.source.kind === "authored-judgement" ? "authored-judgement" : r.trust);
  l.input.permitted = r.statedAs === "permitted";
  if (r.lost.length || (r.reach.kind !== "all" && p.reach?.[r.reach.kind] !== r.reach.text)) return [l];
  if (!f || c.atom === "text") return [l];
  if ("values" in f) {
    l.possible = f.values;
    if ("values" in c) l.allowed = c.values;
  } else {
    const b = c.atom === "treatment" ? c.count : "values" in c ? undefined : c;
    if (!b || f.min === undefined || f.max === undefined ||
      ![f.min,f.max,b.min,b.max].every(v=>v===undefined || Number.isSafeInteger(v))) throw Error("unsupported range "+key);
    l.bounds = { lo:f.min,hi:f.max,lower:b.min??null,upper:b.max??null,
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
if (process.argv[2] === "--charts") charts(process.argv[3]);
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
