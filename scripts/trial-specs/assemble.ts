/** node_modules/.bin/tsx scripts/trial-specs/assemble.ts --work DIR
 * The hard gate, with no model: a value is kept only when its quote is verbatim in the source it names, its figures are
 * in that quote, and its field is one the quote speaks of. A dropped value is counted, never repaired. Writes
 * DIR/spec/<trialId>.json {spec, gate, gaps, dropped} and DIR/items.json, one row per value for grade.ts. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";
import { convexEdition } from "../../src/lib/convex-edition";
import { CNS_ENVELOPES, DecisionGateSchema, type DecisionGate } from "../../src/lib/reasoning/argument-schema";
import {
  ArmSpecSchema, AuthoredProtocolSpecSchema, BiomarkerGateSchema, CrossoverSchema, DiseaseGatesSchema,
  protocolSpecNumberGrounding, quoteFigures, ScheduleSchema, TherapyRuleSchema, type ProtocolSource, type ProtocolSpec,
} from "../../src/lib/reasoning/protocol-spec";
import { unescaped, type Arm, type Input } from "./inputs";
import { codeCopy, mixedPopulations } from "./limits";
import { contradicts, narrows } from "./narrows";
import { arg, trialsWithPapers } from "./shared";

export type Item = { field: string; value?: unknown; quote: string; src: "registry" | "paper"; exclusive?: boolean };
export type Reading = { items: Item[]; pivotal?: number | null };
/** `code` marks a value code copied from the registry, with no model. */
export type Value = { trialId: string; path: string; value: unknown; quote: string; src: string; code?: boolean };
type Claim = { id: string; evidence?: { result?: string }[] };

const flat = (s: string) => unescaped(s).replace(/\s+/g, " ").trim();

/** Words a passage must use for a figure or a bound to be about that field at all. */
const SPEAKS: Record<string, RegExp> = {
  "fitness.ecogMax": /ECOG|Eastern Cooperative|Zubrod|WHO|World Health|performance (status|score)/i,
  "fitness.kpsMin": /Karnofsky|Lansky|KPS/i,
  "cns.policy": /brain|CNS|central nervous|intracranial|cerebral/i,
  "cns.leptomeningeal": /leptomening|meningitis/i,
  "renal.minCrCl": /creatinine clearance|CrCl|CCr|GFR|glomerular|clearance/i,
  "renal.serumCrAlt": /creatinine/i,
  "cardiac.lvefMin": /LVEF|ejection fraction/i,
  "cardiac.qtcFMaxMs": /QTcF|Fridericia/i,
  "hepatic.childPugh": /Child/i,
  "pulmonary.priorIldPneumonitis": /interstitial|pneumonitis|ILD/,
};
const NEGATES = /\b(no|not|non|without|never|naive|naïve|absence|free|negative|ineligible)\b|naive|-naïve/i;

const plain: Record<string, z.ZodType> = {
  "fitness.ecogMax": z.number().int().min(0).max(4), "fitness.kpsMin": z.number().int().min(0).max(100),
  "cns.policy": z.enum(CNS_ENVELOPES), "cns.leptomeningeal": z.enum(["excluded", "allowed"]),
  "renal.minCrCl": z.number().positive(), "renal.serumCrAlt": z.null(), "cardiac.lvefMin": z.number().min(0).max(100),
  "cardiac.qtcFMaxMs": z.strictObject({ male: z.number().positive(), female: z.number().positive(), exclusive: z.boolean() }),
  "hepatic.childPugh": z.enum(["A", "B", "C"]), "pulmonary.priorIldPneumonitis": z.enum(["excluded", "excluded-if-active", "permitted"]),
  "enrolled.ecog2Percent": z.number().min(0).max(100), "enrolled.age75PlusPercent": z.number().min(0).max(100),
  "enrolled.medianAge": z.number().positive(), "enrolled.cnsPercent": z.number().min(0).max(100),
};
const GATES = DiseaseGatesSchema.shape;

/** A list item starts at a bullet or a number and runs, with its sub-items, to the next one no deeper than it. */
const ITEM = /^(\s*)([*•-]|\d+[.)]|[a-z][.)]|#{1,3})\s/;
const QUALIFIES = /\b(except|excepting|exception|unless|may|allowed|permitted|eligible|provided|however|if|can|waived)\b/i;

/** The whole of the list item (registry) or sentence (paper) a quote was taken from, less the quote. */
export function restOfPassage(text: string, quote: string, src: "registry" | "paper") {
  const units: string[] = [];
  if (src === "registry") {
    let depth = -1;
    for (const line of text.split("\n")) {
      const m = ITEM.exec(line);
      if (depth >= 0 && (!line.trim() || (m ? m[1].length > depth : /^\s/.test(line)))) units[units.length - 1] += "\n" + line;
      else { units.push(line); depth = m && !m[2].startsWith("#") ? m[1].length : -1; }
    }
  } else units.push(...text.split(/\n|(?<=[.!?])\s+(?=[A-Z])/));
  const parts = units.map(flat).filter(Boolean), whole = parts.join(" "), at = whole.indexOf(quote);
  if (at < 0) return "";
  let start = 0, from = -1, to = 0;
  for (const part of parts) {
    const end = start + part.length;
    if (from < 0 && at < end) from = start;
    if (at + quote.length <= end) { to = end; break; }
    start = end + 1;
  }
  return whole.slice(from, at) + " " + whole.slice(at + quote.length, to);
}

const ORGAN = /renal|kidney|creatinine|liver|hepatic|bilirubin|\bAST\b|\bALT\b|cardiac|heart/i;
/** A paper that excuses an organ limit ("inadequate renal function, unless it was a result of the lymphoma"). */
export const excusesOrganLimit = (paper: string) => paper.split(/\n|(?<=[.;])\s+/).some(s =>
  ORGAN.test(s) && /exclu|inclu|eligib|required/i.test(s) && /\b(unless|except|due to|result of|related to|attributable)\b/i.test(s));

/** An age limit the registry types that the criteria say binds only some of the patients. */
export const ageBindsSome = (eligibility: string, side: "ageMin" | "ageMax") => (side === "ageMax"
  ? /ceiling age[^.\n]*\b(phase|part|cohort)\b/i : /\(\d{2}\+?( years)? (for|in) [^)\n]*\)/i).test(eligibility) || (side === "ageMax"
  ? /\d+ years?( of age| old)? (and|or) (above|older|over)/i.test(eligibility) : /\d+ years?( of age| old)? (and|or) (below|younger|under)/i.test(eligibility))
  // A second age for one country or site, or for patients of one kind. Third wave audit.
  || ((side === "ageMin" ? /\byears( old)? in Japan\b|\bat non-US sites\b|except where local|patients under this age are eligible/i
    : /\ban age from \d+ to \d+ years\b/i).test(eligibility));

export function assemble(input: Input, reading: Reading, name: string) {
  const gaps: string[] = [], dropped: { field: string; why: string; quote?: string }[] = [], values: Value[] = [];
  const texts = { registry: flat(input.registry?.text ?? ""), paper: flat(input.paper?.text ?? "") };
  const exclusionAt = texts.registry.search(/exclusion criteria|key exclusion|exclusion:/i);
  const sources: ProtocolSource[] = [];
  let coding = true;
  const cite = (path: string, quote: string, src: "registry" | "paper", value: unknown) => {
    const nct = input.registry?.nct, paper = input.paper;
    const url = src === "registry" ? `https://clinicaltrials.gov/study/${nct}` :
      paper!.pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${paper!.pmcid}/` : `https://pubmed.ncbi.nlm.nih.gov/${paper!.pmid}/`;
    const found = sources.find(s => s.url === url && s.text === quote);
    if (found) found.supports!.push(path);
    else {
      const at = src === "registry" ? texts.registry.indexOf(quote) : -1;
      const inEligibility = at >= texts.registry.indexOf("## Eligibility criteria") && at >= 0;
      sources.push({ label: src === "registry" ? `ClinicalTrials.gov ${nct}` : `PMID ${paper!.pmid}, ${paper!.kind === "paper" ? "full text" : "abstract"}`,
        url, text: quote, checkedOn: input.checkedOn, supports: [path],
        ...(inEligibility && exclusionAt >= 0 && { section: at >= exclusionAt ? "exclusion" as const : "inclusion" as const }) });
    }
    values.push({ trialId: input.trialId, path, value, quote, src, ...(coding && { code: true }) });
  };

  if (!input.registry) gaps.push("No registry record.");
  if (!input.paper) gaps.push("No linked paper with readable text.");
  else if (input.paper.kind === "abstract") gaps.push("Full text of the linked paper is not open; only its abstract was read.");
  if (input.paper && !input.paper.namesTrial) gaps.push("The linked paper's text names neither the registry number nor the trial.");
  if (input.registry?.protocolPosted) gaps.push("A protocol is posted on the registry and was not read.");

  // Built field by field and then parsed, so it has no type until the schema gives it one.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const spec: Record<string, any> = { specId: `trial:${input.trialId}`, origin: "authored", trialId: input.trialId, studyLabel: name,
    ...(input.registry && { nctId: input.registry.nct }), ...(input.paper && { pmid: input.paper.pmid }) };

  // Design, from the registry's own fields.
  const design = input.registry ? (input.registry.type === "OBSERVATIONAL" ? "observational" : input.registry.allocation === "RANDOMIZED" ? "randomized" : "single-arm")
    : undefined;
  const items = reading.items.filter(i => i && typeof i.field === "string");

  const excused = excusesOrganLimit(input.paper?.text ?? "");
  if (excused) gaps.push("The paper excuses an organ-function limit in some patients, so no organ limit is recorded.");
  const eligibility = texts.registry.slice(texts.registry.indexOf("## Eligibility criteria"));

  // Ages and arms need no reader: the registry types them.
  if (input.registry) {
    for (const [field, key, text] of [["Minimum age", "ageMin", input.registry.minimumAge], ["maximum age", "ageMax", input.registry.maximumAge]] as const) {
      const years = text?.match(/^(\d+) Years?$/)?.[1];
      if (years && ageBindsSome(eligibility, key)) gaps.push(`${field} ${text} binds only some patients, so it is not recorded.`);
      else if (years) { (spec.fitness ??= {})[key] = +years; cite(`fitness.${key}`, `${field}: ${text}`, "registry", +years); }
      else if (text) gaps.push(`${field} "${text}" is not in years.`);
    }
    const arms = input.registry.arms;
    // With no arm labelled experimental, a "comparator" label says nothing about which arm is the control.
    const tested = arms.some(a => a.type === "EXPERIMENTAL");
    // A label that says placebo first, or control, is not the arm under test, whatever type the registry gives it.
    const role = (a: Arm) => /^(oral )?placebo( \+|$)|\bcontrol (arm|group)\b/i.test(a.label) && a.type === "EXPERIMENTAL" ? undefined : /COMPARATOR|NO_INTERVENTION/.test(a.type ?? "") ? (tested || arms.length === 1 ? "control" : undefined) : arms.length === 1 ? "single-arm"
      : a.type === "EXPERIMENTAL" ? "experimental" : undefined;
    for (const a of arms) {
      const r = role(a);
      if (!r || (r === "control" && design === "single-arm")) { gaps.push(`Arm "${a.label}" (${a.type}) has no role the schema can hold.`); continue; }
      const long = flat(`[${a.type}] ${a.label}: ${a.description ?? ""}`), fits = long.length <= 700 && !!a.description;
      const i = (spec.arms ??= []).length;
      spec.arms.push({ key: a.key, label: a.label, role: r, ...(fits && { regimen: a.description }) });
      cite(`arms[${i}]`, fits ? long : flat(`[${a.type}] ${a.label}`), "registry", { label: a.label, role: r });
    }
  }

  const paths = new Map<number, string>(), seen = new Set<string>();
  const copied = input.registry ? codeCopy(input.registry.text) : undefined;
  if (copied?.why) gaps.push(`No criterion is copied by code: ${copied.why}.`);
  else if (copied?.left) gaps.push(`${copied.left} eligibility items were not copied: code could not file them without narrowing.`);
  const own: Item[] = copied?.items ?? [];
  const mixed = !!input.registry && mixedPopulations(input.registry.text);
  const hasCriteria = own.some(i => i.field === "criterion");
  // Code's items first, so the reader never fills a field code has filled; where code copied the lists, its criteria repeat them.
  const queue = [...own.map((item, i) => ({ item, index: -1 - i })),
    ...items.flatMap((item, index) => hasCriteria && item.field === "criterion" ? [] : [{ item, index }])];
  queue.forEach(({ item, index }) => {
    coding = index < 0;
    const { field, value, src } = item;
    const quote = typeof item.quote === "string" ? flat(item.quote) : "";
    const drop = (why: string) => void dropped.push({ field, why, quote: quote.slice(0, 200) });
    if (quote.length < 3 || quote.length > 700) return drop("no quote of usable length");
    if (src !== "registry" && src !== "paper") return drop("no source named");
    if (!texts[src].includes(quote)) return drop("quote is not verbatim in its source");
    if (src === "paper" && !input.paper!.namesTrial) return drop("the paper names neither the registry number nor the trial");
    if (field.startsWith("enrolled.") && /subgroup|subset|post[- ]hoc|pooled|combined|japanese|chinese|asian|korean/i.test(input.paper!.title))
      return drop("enrolled actuals from a paper on part of the trial or on several");
    if (SPEAKS[field] && !SPEAKS[field].test(quote)) return drop("quote does not speak of the field");
    if (!field.startsWith("enrolled.") && field !== "schedule" && field !== "design" && QUALIFIES.test(restOfPassage(input[src]!.text, quote, src)))
      return drop("the rest of its passage qualifies it");
    if (excused && ORGAN.test(field + " " + quote)) return drop("the paper excuses this organ limit");
    const figures = quoteFigures(quote), absent = (n: unknown) => typeof n === "number" && !figures.includes(n);
    const inclusion = src === "registry" && exclusionAt >= 0 && texts.registry.indexOf(quote) < exclusionAt;
    const exclusion = src === "registry" && exclusionAt >= 0 && texts.registry.indexOf(quote) >= exclusionAt;
    if (mixed && /^(criterion|stage|histology|operability|biomarker|therapy)$/.test(field)) return drop("criteria differ by disease population");
    const refused = contradicts(field, value, quote, { registry: input.registry?.text ?? "", paper: input.paper?.text ?? "",
      exclusive: item.exclusive, inInclusion: inclusion, src });
    if (refused) return drop(refused);
    const polarity = (rule: unknown) => (rule === "required" && exclusion) || (rule === "excluded" && inclusion && !NEGATES.test(quote));
    // A typed rule the reader cut narrower than its source is not kept.
    const narrower = (path: string, entry: unknown) => coding ? undefined : narrows(path, entry, quote, input.registry?.text ?? "");
    const add = (list: unknown[], path: string, entry: unknown) => {
      const why = narrower(path, entry);
      if (why) return drop(why);
      const at = `${path}[${list.length}]`;
      list.push(entry); paths.set(index, at); cite(at, quote, src, entry);
    };
    const one = (path: string, entry: unknown) => {
      const why = narrower(path, entry);
      if (why) return drop(why);
      if (seen.has(path)) return drop("a second value for a single field");
      seen.add(path);
      const parts = path.split(".");
      let at = spec;
      for (const p of parts.slice(0, -1)) at = at[p] ??= {};
      at[parts.at(-1)!] = entry; paths.set(index, path); cite(path, quote, src, entry);
    };

    if (field === "design") {
      if (!input.registry && ["randomized", "single-arm", "observational"].includes(value as string)) { spec.design = value; cite("authorityKind", quote, src, value); }
    } else if (field.startsWith("unverified.")) {
      const key = field.slice(11);
      if (!["renal", "cardiac", "hepatic", "pulmonary"].includes(key)) return drop("unknown field");
      (spec.unverified ??= {})[key] = quote; cite(`unverified.${key}`, quote, src, null);
    } else if (field in plain) {
      if (!plain[field].safeParse(value).success) return drop("value is not of the field's type");
      if (absent(value)) return drop("figure is not in the quote");
      if (field.startsWith("enrolled.") && src !== "paper") return drop("enrolled actuals come from a paper");
      // A paper on a basket or multi-cohort trial prints one cohort's figures.
      if (field.startsWith("enrolled.") && input.registry && input.registry.allocation !== "RANDOMIZED" && (input.registry.arms.length > 1 || /cohort/i.test(texts.registry)))
        return drop("enrolled actuals of a trial with several cohorts");
      if (field === "cardiac.qtcFMaxMs" && Object.values(value as object).some(absent)) return drop("figure is not in the quote");
      if (field === "renal.minCrCl" && !/m[lL]\s*\/\s*min/.test(quote)) return drop("no mL/min in the quote");
      if (field === "renal.serumCrAlt") return one(field, quote);
      one(field, value);
      if (item.exclusive && field === "renal.minCrCl") spec.renal.exclusive = true;
      if (item.exclusive && field === "cardiac.lvefMin") spec.cardiac.lvefExclusive = true;
    } else if (field === "stage" || field === "operability" || field === "histology") {
      const key = field === "stage" ? "stageAtEntry" : field === "operability" ? "operability" : "histologyRequired";
      const entry = field === "stage" ? { ...value as object, text: quote } : field === "operability" ? { requirement: value, text: quote } : { histologies: value, text: quote };
      if (!GATES[key].safeParse(entry).success) return drop("value is not of the field's type");
      if (exclusion) return drop("an entry requirement read from the exclusion list");
      one(`diseaseGates.${key}`, entry);
    } else if (field === "criterion") {
      // The criterion is the quotation itself, so nothing is reworded.
      const entry = { criterion: quote, requirement: value };
      if (!GATES.otherCriteria.unwrap().element.safeParse(entry).success) return drop("value is not of the field's type");
      if (polarity(value)) return drop("polarity against the registry list it stands in");
      add(((spec.diseaseGates ??= {}).otherCriteria ??= []), "diseaseGates.otherCriteria", entry);
    } else if (field === "biomarker") {
      const v = { ...value as Record<string, unknown> } as Record<string, unknown> & { thresholdPercent?: number; comparator?: string; classifiesAs?: string };
      const { thresholdPercent, comparator, classifiesAs } = v;
      delete v.thresholdPercent; delete v.comparator; delete v.classifiesAs;
      if (thresholdPercent != null) v.positivityRule = { text: quote, thresholdPercent, comparator, classifiesAs };
      if (!BiomarkerGateSchema.safeParse(v).success) return drop("value is not of the field's type");
      if (absent(thresholdPercent)) return drop("figure is not in the quote");
      add((spec.biomarkerGates ??= []), "biomarkerGates", v);
    } else if (field === "therapy") {
      if (!TherapyRuleSchema.safeParse(value).success) return drop("value is not of the field's type");
      const v = value as z.infer<typeof TherapyRuleSchema>;
      if ([v.timeWindow?.min, v.timeWindow?.max].some(absent)) return drop("figure is not in the quote");
      if (polarity(v.rule)) return drop("polarity against the registry list it stands in");
      // A typed rule cannot carry an exception, so such a rule is kept as the quotation itself.
      if (/\b(except|excepting|exception|unless|other than)\b/i.test(quote)) {
        const kept = contradicts("criterion", v.rule, quote, { registry: input.registry?.text ?? "", paper: input.paper?.text ?? "", inInclusion: inclusion, src });
        if (kept) return drop(kept);
        return add(((spec.diseaseGates ??= {}).otherCriteria ??= []), "diseaseGates.otherCriteria", { criterion: quote, requirement: v.rule });
      }
      add((spec.therapyRules ??= []), "therapyRules", v);
    } else if (field === "schedule") {
      const { arm, ...schedule } = (value ?? {}) as { arm?: string; description?: string; cycles?: number; calendarDuration?: { value: number } };
      const i = (spec.arms as { key: string }[] | undefined)?.findIndex(a => a.key === arm) ?? -1;
      if (i < 0 || !ScheduleSchema.safeParse(schedule).success) return drop("no such arm or not a schedule");
      if ([schedule.cycles, schedule.calendarDuration?.value].some(absent)) return drop("figure is not in the quote");
      delete schedule.description; // Prose of the reader's own.
      if (!Object.keys(schedule).length) return drop("a schedule with no figure");
      add((spec.arms[i].schedules ??= []), `arms[${i}].schedules`, ArmSpecSchema.shape.schedules.unwrap().element.parse(schedule));
    } else if (field === "crossover") {
      if (!CrossoverSchema.safeParse(value).success) return drop("value is not of the field's type");
      if (!/cross(ed|ing)?[\s-]?(over|to)|switch/i.test(quote)) return drop("quote does not speak of the field");
      if (absent((value as { actualControlRatePercent?: number }).actualControlRatePercent)) return drop("figure is not in the quote");
      one("crossover", value);
    } else drop("unknown field");
  });

  coding = false;
  // A list whose every entry a gate dropped is absent, not empty.
  for (const [holder, key] of [[spec, "therapyRules"], [spec, "biomarkerGates"], [spec.diseaseGates, "otherCriteria"],
    ...(spec.arms ?? []).map((arm: object) => [arm, "schedules"])]) if (holder?.[key]?.length === 0) delete holder[key];
  if (spec.diseaseGates && !Object.keys(spec.diseaseGates).length) delete spec.diseaseGates;
  const kind = design ?? spec.design;
  delete spec.design;
  if (!kind) return { spec: undefined, gaps: [...gaps, "Trial design unknown, so no spec."], dropped, values: [] as Value[], pivotal: undefined };
  spec.authorityKind = kind === "randomized" ? "randomized-protocol" : kind === "single-arm" ? "single-arm-protocol" : "observational-cohort";
  spec.gateStrength = kind === "observational" ? "conclusion-condition" : "trial-eligibility";
  if (kind === "single-arm" && input.registry && input.registry.allocation === "NON_RANDOMIZED" && input.registry.arms.length > 1)
    gaps.push("Non-randomized trial with several arms: the schema only has single-arm-protocol.");
  if (!sources.length) return { spec: undefined, gaps: [...gaps, "Nothing quotable was read."], dropped, values: [] as Value[], pivotal: undefined };
  spec.sources = sources;
  for (const [field, key] of [["fitness.ecogMax", "ecogMax"], ["renal.minCrCl", "renal"], ["cardiac.lvefMin", "cardiac"], ["diseaseGates.stageAtEntry", "stage"]] as const)
    if (!values.some(v => v.path === field)) gaps.push(`${key}: no value read from the sources.`);
  const parsed = AuthoredProtocolSpecSchema.parse(spec);
  const ungrounded = protocolSpecNumberGrounding(parsed);
  if (ungrounded.length) throw Error(`${input.trialId}: figures without a quote: ${JSON.stringify(ungrounded)}`);
  return { spec: parsed, gaps, dropped, values, pivotal: reading.pivotal == null ? undefined : paths.get(reading.pivotal) };
}

const FACT: [RegExp, DecisionGate["reversalTriggers"][number]["factKind"]][] = [
  [/^biomarkerGates/, "molecular-assay"], [/^therapyRules/, "prior-exposure"], [/stageAtEntry|operability/, "staging-imaging"],
  [/histologyRequired/, "pathology-confirmation"], [/^(fitness|renal|cardiac|hepatic|pulmonary|cns)/, "organ-fitness"],
];

/** A trial-eligibility gate, where a claim rests only on results of this trial's papers. Its prose is fixed. */
export function gateFor(spec: ProtocolSpec, pivotal: string | undefined, name: string, claims: Claim[], results: Set<string>) {
  const mine = claims.filter(c => c.evidence?.length && c.evidence.every(e => e.result && results.has(e.result)));
  const path = pivotal && /^arms|^enrolled|^crossover/.test(pivotal) ? undefined : pivotal;
  if (!mine.length) return { gap: "No claim rests on this trial's results alone, so no gate." };
  if (spec.gateStrength !== "trial-eligibility") return { gap: "An observational study imposes no gate." };
  const factKind = FACT.find(([re]) => path && re.test(path))?.[1];
  if (!path || !factKind) return { gap: "No typed pivotal criterion, so no gate." };
  const gate = DecisionGateSchema.safeParse({ id: `trial-gate-${spec.trialId}`, authorityKind: spec.authorityKind, gateStrength: "trial-eligibility",
    claimIds: mine.map(c => c.id), resultIds: [...new Set(mine.flatMap(c => c.evidence!.map(e => e.result!)))], specIds: [spec.specId],
    branches: { met: `The patient satisfies this entry rule of ${name}, so the cited results come from people like them in this respect.`,
      unmet: `The patient would not have satisfied this entry rule of ${name}, so the cited results do not show the effect in people like them.` },
    reversalTriggers: [{ factKind, condition: { kind: "protocol", specId: spec.specId, path } }] });
  return gate.success ? { gate: gate.data } : { gap: `Gate rejected: ${gate.error.issues[0].message}` };
}

type Linked = { id: string; kind: string; pmid?: string; pubmedIndex?: { pmid?: string }; trials?: string[] };
/** The papers a gate's claims may rest on. A paper tagged to several trials may report another one, so it counts only
 * where the trial itself names it. */
export function ownPapers(trial: { keyPapers?: string[] }, pmids: string[], entities: Linked[]) {
  const shared = new Set(entities.filter(p => p.kind === "paper" && (p.trials?.length ?? 0) > 1 && !trial.keyPapers?.includes(p.id))
    .map(p => p.pmid ?? p.pubmedIndex?.pmid));
  return pmids.filter(p => !shared.has(p));
}

async function main() {
  const work = resolve(arg("work"));
  mkdirSync(join(work, "spec"), { recursive: true });
  const e = convexEdition()!;
  const claims = e.graph.slices.flatMap(([, s]) => (s.claims ?? []) as Claim[]);
  const trials = new Map(trialsWithPapers().map(t => [t.trial.id, t]));
  const all: Value[] = [];
  for (const f of readdirSync(join(work, "in")).sort()) {
    const input = JSON.parse(readFileSync(join(work, "in", f), "utf8")) as Input;
    const out = join(work, "out", f);
    if (!existsSync(out) && (input.registry || input.paper)) { console.log(input.trialId, "not read yet"); continue; }
    const reading: Reading = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : { items: [] };
    const { trial, pmids } = trials.get(input.trialId)!;
    const a = assemble(input, reading, trial.name);
    const read = input.paper?.namesTrial ? input.paper.pmid : undefined;
    const results = new Set(ownPapers(trial, pmids, e.entities as never).filter(p => p === read).flatMap(p => (e.paperResults[p] ?? []).map(r => (r as { id?: string }).id!)));
    const g = a.spec ? gateFor(a.spec, a.pivotal, trial.name, claims, results) : { gap: "No spec, so no gate." };
    if (g.gap) a.gaps.push(g.gap);
    if (g.gate) a.values.push({ trialId: input.trialId, path: "gate", quote: "", src: "edition", value: {
      pivotalRule: g.gate.reversalTriggers[0].condition, claims: claims.filter(c => g.gate!.claimIds.includes(c.id)).map(c => (c as { statement?: string }).statement) } });
    writeFileSync(join(work, "spec", f), JSON.stringify({ spec: a.spec, gate: g.gate, gaps: a.gaps, dropped: a.dropped }, null, 1));
    all.push(...a.values);
    console.log(input.trialId, { values: a.values.length, dropped: a.dropped.length, gaps: a.gaps.length, gate: !!g.gate,
      bytes: a.spec ? Buffer.byteLength(JSON.stringify(a.spec)) + (g.gate ? Buffer.byteLength(JSON.stringify(g.gate)) : 0) : 0 });
  }
  writeFileSync(join(work, "items.json"), JSON.stringify(all, null, 1));
  console.log("values", all.length);
}
if (process.argv[1]?.endsWith("assemble.ts")) main();
