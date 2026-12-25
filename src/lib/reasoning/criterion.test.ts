import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { evaluateRule, factKey, hasNegatedUnless, isLocalFilesystemPath, loadRules, RuleSchema, SourceSchema, type Atom, type Criterion, type Patient, type Rule } from "./criterion";
import { registryRules, tps } from "./criterion.fixtures";

const n = { atom: "number", quantity: "x", unit: "mm", min: 2 } satisfies Atom;
const text: Atom = { atom: "text", text: "untyped" };
const base: Rule = { ...tps, source: { kind: "authored-judgement", note: "test" }, trust: "checked", criterion: n };
const point = { facts: { [factKey(n)]: { min: 2, max: 2 } } };
const run = (criterion: Criterion, patient: Patient = point) => evaluateRule({ ...base, criterion }, patient).verdict;
test("registry wording round trips without promoting any unaudited record", () => {
  for (const r of [...registryRules,tps]) {
    expect(RuleSchema.parse(JSON.parse(JSON.stringify(r)))).toEqual(r);
    if ("quote" in r.source) expect(createHash("sha256").update(r.source.quote).digest("hex")).toBe(r.source.quoteSha256);
    expect(evaluateRule(r, point).verdict).toBe("unknown");
  }
});
test("missing, negated text and unknown cohort stay open", () => {
  expect(run(n,{ facts: {} })).toBe("unknown");
  expect(run({ not: text })).toBe("unknown");
  expect(evaluateRule({ ...base, reach: { kind: "cohort", text: "A" } },point).verdict).toBe("unknown");
});
test("trust gates even decisive facts", () => {
  for (const trust of ["quoted","inferred","rejected"] as const)
    expect(evaluateRule({ ...base, trust }, point).verdict).toBe("unknown");
  expect(loadRules([{ ...base, trust: "rejected" }])).toEqual([]);
});
test("strict endpoints and exception", () => {
  expect(run(n)).toBe("met");
  expect(run({ ...n,minExclusive:true })).toBe("not-met");
  expect(run({ ...n,max:2,min:undefined,maxExclusive:true })).toBe("not-met");
  expect(run({ unless: { rule:text,except:n } })).toBe("met");
});
test("consistent refinements preserve settled answers", () => {
  let seed = 174;
  const pick = (k:number) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * k);
  function tree(depth:number):Criterion {
    if (!depth || !pick(4)) return pick(6) ? { ...n,atom:"number",quantity:String(pick(4)),min:pick(5),minExclusive:!!pick(2) } : text;
    const a = tree(depth-1), b = tree(depth-1);
    return [{ all:[a,b] },{ any:[a,b] },{ not:a },{ unless:{ rule:a,except:b } }][pick(4)];
  }
  let settled = 0;
  for (let i=0;i<1500;i++) {
    const c = tree(4), before:Patient={ facts:{} }, after:Patient={ facts:{} };
    for (let j=0;j<4;j++) {
      const key = factKey({ ...n,atom:"number",quantity:String(j) }), x=pick(5);
      if (pick(3)) before.facts[key]={ min:x-pick(2),max:x+pick(2) };
      after.facts[key]={ min:x,max:x };
    }
    const answer=run(c,before);
    if (answer !== "unknown") { settled++; expect(run(c,after)).toBe(answer); }
  }
  expect(settled).toBeGreaterThan(100);
});
test("a permission neither requires nor excludes", () => {
  for (const min of [1,3]) {
    const r = evaluateRule({ ...base, statedAs: "permitted", criterion: { ...n, min } },point);
    expect(r).toEqual({ verdict:"unknown", missing:["permitted-not-a-constraint"], witness:{ ruleIds:[], atoms:[] } });
  }
});

test("hasNegatedUnless forbids unless under an odd number of nots and unless{not X, except Y} permits the exception", () => {
  const prevMalig: Atom = { atom: "finding", finding: "previous-malignancy", values: ["present"] };
  const skinCancer: Atom = { atom: "finding", finding: "previous-malignancy-type", values: ["non-melanoma-skin-cancer"] };
  const correct: Criterion = { unless: { rule: { not: prevMalig }, except: skinCancer } };
  const inverted: Criterion = { not: { unless: { rule: prevMalig, except: skinCancer } } };

  expect(hasNegatedUnless(correct)).toBe(false);
  expect(hasNegatedUnless(inverted)).toBe(true);
  expect(hasNegatedUnless({ all: [n, inverted] })).toBe(true);
  expect(hasNegatedUnless({ not: { all: [n, { unless: { rule: prevMalig, except: skinCancer } }] } })).toBe(true);
  expect(hasNegatedUnless({ not: { not: { unless: { rule: prevMalig, except: skinCancer } } } })).toBe(false);

  const onlyException: Patient = { facts: { [factKey(skinCancer)]: { values: ["non-melanoma-skin-cancer"] } } };
  const excludedAndExcepted: Patient = {
    facts: {
      [factKey(prevMalig)]: { values: ["present"] },
      [factKey(skinCancer)]: { values: ["non-melanoma-skin-cancer"] },
    },
  };
  const excludedNotExcepted: Patient = {
    facts: {
      [factKey(prevMalig)]: { values: ["present"] },
      [factKey(skinCancer)]: { values: ["melanoma"] },
    },
  };
  const neither: Patient = {
    facts: {
      [factKey(prevMalig)]: { values: ["absent"] },
      [factKey(skinCancer)]: { values: ["melanoma"] },
    },
  };

  expect(run(correct, onlyException)).toBe("met");
  expect(run(correct, excludedAndExcepted)).toBe("met");
  expect(run(correct, excludedNotExcepted)).toBe("not-met");
  expect(run(correct, neither)).toBe("met");
  // Demonstrate the bug hasNegatedUnless guards against: not{unless} turns the exception into an exclusion.
  expect(run(inverted, onlyException)).toBe("not-met");
});

test("SourceSchema rejects local filesystem paths", () => {
  const quote = "Patients must have ECOG 0-1.";
  const quoteSha256 = createHash("sha256").update(quote).digest("hex");
  for (const bad of [
    "/Users/example/onco-evals/trial-specs/crown.json",
    "/home/example/data.json",
    "/var/folders/xx/tmp.json",
    "/private/tmp/a.json",
    "/tmp/a.json",
    "C:\\Users\\example\\crown.json",
  ]) {
    expect(isLocalFilesystemPath(bad)).toBe(true);
    expect(SourceSchema.safeParse({ kind: "registry", ref: "NCT00000001", path: bad, quote, quoteSha256 }).success).toBe(false);
  }
  for (const ok of ["eligibilityCriteria", "eligibility", "[p12]", "claim:bsurg-margin"]) {
    expect(isLocalFilesystemPath(ok)).toBe(false);
    expect(SourceSchema.safeParse({ kind: "registry", ref: "NCT00000001", path: ok, quote, quoteSha256 }).success).toBe(true);
  }
});
