/** The reader's typed rules that read narrower than the source: each gate is for a cause an audit found. A typed rule
 * holds a figure or a word and none of its conditions, so it is kept only when its quote is a whole item (or sentence)
 * with no condition in it. A dropped rule is not lost: the whole item stands among the criteria where code or the reader
 * copied it. */

import { bindsSubgroup } from "./limits";

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const CONDITION = /\b(if|unless|except|excepting|exception|only|apart|other than|provided|however|but|whichever|allowed|permitted|eligible|specified|per protocol|protocol)\b/i;

/** The quote is the whole of its list item or sentence, give or take a lead word and the final stop. */
function wholeUnit(registry: string, quote: string) {
  const q = flat(quote).replace(/[.;]+$/, "");
  return registry.split(/\n|(?<=[.;])\s+/).some(line => flat(line).replace(/^([*•-]|\d{1,2}[.)])\s*/, "").replace(/[.;]+$/, "") === q);
}

export function narrows(field: string, value: unknown, quote: string, registry: string): string | undefined {
  const q = flat(quote);
  if (field === "therapyRules") {
    if (!wholeUnit(registry, q)) return "a therapy rule cut from a longer item";
    if (CONDITION.test(q) || /\b(or|and|for|with|who|which)\b|[;:(),]/i.test(q)) return "a therapy rule with a condition or a list";
  }
  if (field === "cns.policy" && value === "excluded" && (CONDITION.test(q) || /\b(active|untreated|symptomatic|uncontrolled|unstable|progressi\w+|requir\w+|new)\b/i.test(q)))
    return "a brain-metastasis exclusion that binds only some";
  if (field === "pulmonary.priorIldPneumonitis" && value !== "permitted" && (CONDITION.test(q) || /\b(severe|active|current\w*|requir\w+|grade)\b|;/i.test(q)))
    return "a lung exclusion that binds only some";
  if (field === "diseaseGates.stageAtEntry" && (CONDITION.test(q) || /\bor\b[^.]*\bstage\b|\balso\b|\(tumou?rs?\b|≥|>/i.test(q)))
    return "a stage rule with another route or a size condition";
  if (field === "diseaseGates.histologyRequired" && (/\b(also|suspected|including|unknown)\b/i.test(q) || /[a-z)0-9]\.\s+[A-Z]/.test(q)))
    return "a histology list that is not the whole of what is admitted";
  if (field === "diseaseGates.operability" && (value as { requirement?: string })?.requirement === "unresectable" && /recurren|metasta|refractory/i.test(q))
    return "operability given as one of several routes";
}

/** Gates on any value, copied or read: each is a cause the second unseen set's audit found. */
type Source = { registry: string; paper: string; exclusive?: boolean; inInclusion: boolean; src: "registry" | "paper" };

const LETS_IN = /\bNB\b|\b(except|excepting|exception|unless)\b|\b(may|can)( still)?( also)?( be)? (enrol\w*|includ\w*|eligible|participat\w*)/i;
const ENTRY = /^(fitness|cns|renal|cardiac|hepatic|pulmonary)\.|^(stage|operability|histology|biomarker|therapy|criterion)$/;
const NEGATED = /^(no|not|without|absence of)\b|\b(must|should|may) not\b/i;
const STAGING = /stag|TNM|FIGO|BCLC|Ann Arbor|\bRai\b|Binet|metasta|advanced|resect|extensive|limited|locali[sz]ed/i;
const SINGLE_BASIS: Record<string, RegExp> = {
  pathologic: /patholog\w*( tumou?r| nodal)? stag(e|ing)|\b[yr]?p(T|N|TNM)\s?[0-4x]|surgically[- ]staged/i,
  clinical: /clinical\w* stag(e|ing)|clinical (T|N)\d|\bc(T|N|TNM)\s?[0-4x]/i,
};
/** The word a brain-metastasis policy cannot be read without. */
const CNS_SAYS: Record<string, RegExp> = { "asymptomatic-allowed": /asymptomatic/i, "treated-stable-only": /treated|stable|radiotherapy|surgery/i,
  "active-allowed": /active|untreated/i };

export function contradicts(field: string, value: unknown, quote: string, source: Source): string | undefined {
  const q = flat(quote), v = (value ?? {}) as Record<string, unknown>;
  // Causes the wave 1 audit found in the reader's values. A list marker hides the word that negates a line.
  const bare = q.replace(/^([*•-]|\d{1,2}[.)])\s*/, "");
  if (field === "criterion" && value !== "required" && NEGATED.test(bare)) return "a negated line not read as a requirement";
  if (field === "criterion" && value === "excluded" && /\b(eligibility|inclusion) criteria (included|were)\b/i.test(q)) return "a list of requirements read as an exclusion";
  if (field === "histology" && /\b(no|not|except\w*|excluding|unless|only|if|weakly)\b|\*|%/i.test(bare)) return "a histology list with a condition";
  if (field === "biomarker" && /\b(unless|ineligible|sensitive to|low|prior to)\b/i.test(q)) return "a biomarker rule with a condition";
  if (/^(renal|cardiac|fitness)\./.test(field) && /\bor\b[^.]{0,60}(creatinine|fraction|shortening|normal)|\bfor patients\b/i.test(q)) return "one of several routes to a limit";
  if (field === "cardiac.lvefMin" && /\bnormal\b/i.test(q)) return "one of several routes to a limit";
  if (field === "pulmonary.priorIldPneumonitis" && value === "excluded" && /\b(symptomatic|extensive|uncontrolled|prior to)\b/i.test(q)) return "a lung exclusion that binds only some";
  if (field === "cns.policy" && value === "excluded" && /\bnot (been )?treated\b/i.test(q)) return "a brain-metastasis exclusion that binds only some";
  // Causes the wave 2 audit found in the reader's values.
  if (field === "cns.policy" && value === "treated-stable-only" && !/\buntreated\s*(,|or\b|and\/or)|(\bor|and\/or)\s+untreated/i.test(q)
    && /\b(clinical(ly)? (symptoms|active|inactive)|symptomatic)\b/i.test(q)) return "a brain-metastasis exclusion that binds only some";
  if (field === "cns.leptomeningeal" && value === "excluded" && /\b(extensive|symptomatic) (leptomening|primary CNS)/i.test(q)) return "a leptomeningeal exclusion that binds only some";
  if (/^fitness\./.test(field) && /\badolescent|\(age less|\byears\b.*\byears\b|\(with ECOG[^)]*\)\s*or\b/i.test(q)) return "a performance limit that depends on age";
  if (field === "schedule" && /\b(anticipated|average expected|expected (average|duration|time|exposure))\b/i.test(q)) return "an expected length read as the schedule";
  if (field === "therapy" && /(?<!\bno )\bmore than\b[^.]{0,30}(\blines?\b|\bregimens?\b|mg)/i.test(q)) return "a therapy rule that drops its threshold";
  if (field === "biomarker" && v.requirement === "excluded" && /\bwithin\b|[>≥]\s*\d/i.test(q)) return "a biomarker rule that drops its window or threshold";
  if (field === "biomarker" && v.requirement === "testing-required" && /\b(was|were) (\w+ )?assessed\b/i.test(q)) return "an assessment read as a required test";
  if (field === "criterion" && value === "permitted" && !/\b(allow\w*|permit\w*|eligible|may|authori[sz]ed|can)\b/i.test(q)) return "a permission the quote does not give";
  if (field === "criterion" && value === "excluded" && /^\W*(\d+\W+)?(non[- ]pregnant|adequate\b)/i.test(q)) return "a requirement read as an exclusion";
  if (field === "pulmonary.priorIldPneumonitis" && value === "excluded" && /\bwithin\b/i.test(q)) return "a lung exclusion that binds only some";
  if (field === "histology" && /\bor known\b/i.test(q)) return "a histology list with another route";
  if (field === "crossover" && typeof v.actualControlRatePercent === "number" && /post[- ]hoc|subgroup|japanese|asian|chinese/i.test(source.paper.slice(0, 300) + " " + q))
    return "a crossover rate of part of the trial";
  if (field === "operability" && /recurren|relapsed|metasta/i.test(q)) return "operability given as one of several routes";
  if (field === "schedule" && /\bbreak\b|consolidation|maintenance|induction|blinatumomab group/i.test(q)) return "the length of one part of a treatment";
  // Causes the wave 3 audit found.
  if (/^fitness\./.test(field) && /\bonly (if|for|in)\b|\brestricted to\b/i.test(q)) return "a performance limit that binds only some";
  if (field === "operability" && value === "unresectable" && /\binoperab|not (suitable|fit|a candidate) for surgery/i.test(q)
    && !/unresect|not (be )?resect|non-?resect/i.test(q)) return "medically inoperable read as unresectable";
  if (ENTRY.test(field) && source.src === "registry") {
    const registry = flat(source.registry), at = registry.indexOf("## Eligibility criteria");
    if (registry.indexOf(q) < at) return "an entry rule read from outside the eligibility criteria";
  }
  if (field === "criterion") {
    if (bindsSubgroup(q)) return "a criterion that binds only a subgroup";
    if (/^(minimum|maximum) age\b|\bsex:\s*(all|female|male)\b/i.test(q)) return "the registry's age and sex line, not a criterion";
    if (v && value === "excluded" && (source.inInclusion || NEGATED.test(q))) return "an exclusion read from an inclusion or a negated line";
    if (/histolog|cytolog/i.test(q) && /(radiologically|clinically|strongly)[^.]{0,30}suspected/i.test(source.paper)) return "the paper admits suspected disease";
  }
  if (field === "histology" && /(radiologically|clinically|strongly)[^.]{0,30}suspected/i.test(source.paper)) return "the paper admits suspected disease";
  if (field === "stage") {
    if (!STAGING.test(q)) return "a tumour grade, or no staging term, read as a stage";
    const basis = SINGLE_BASIS[v.basis as string];
    if (basis && !basis.test(q)) return "a stage basis the quote does not state";
  }
  if (field === "cns.policy" && CNS_SAYS[value as string] && !CNS_SAYS[value as string].test(q)) return "a brain-metastasis policy wider than the quote states";
  if (/^(fitness|renal|cardiac)\./.test(field) && typeof value === "number") {
    if (LETS_IN.test(q)) return "a limit whose own quote admits an exception";
    const strict = field === "fitness.ecogMax" ? `(<(?!=)|less than(?! or)|below)\\s*${value}\\b` : `(>(?!=)|greater than(?! or)|more than|above)\\s*${value}\\b`;
    const inclusive = source.inInclusion || source.src === "paper";
    if (inclusive && !source.exclusive && new RegExp(strict, "i").test(q)) return "a strict bound recorded as inclusive";
    if (field === "fitness.ecogMax") {
      const stated = [...source.paper.matchAll(/(?:performance[- ]status|ECOG)[^.;]{0,25}?\b0\s*(?:or|to|-|–|and)\s*([1-4])\b/gi)].map(m => +m[1]);
      if (stated.length && !stated.includes(value)) return "the paper states another performance limit";
    }
  }
  if (field === "therapy" && !v.timeWindow && /\bwithin\b|\bcumulative\b|\bin the (past|last|previous)\b|\b\d+\s*(days?|weeks?|months?|years?)\b/i.test(q))
    return "a therapy rule that drops its time window";
  if (field === "biomarker" && /^required-/.test(v.requirement as string) && /\b(assessment|evaluation|determination|testing) (of|for)\b|\bassess(ed|ing)? for\b/i.test(q))
    return "an assessment read as a required result";
}
