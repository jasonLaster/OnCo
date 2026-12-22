/** The reader's typed rules that read narrower than the source: each gate is for a cause an audit found. A typed rule
 * holds a figure or a word and none of its conditions, so it is kept only when its quote is a whole item (or sentence)
 * with no condition in it. A dropped rule is not lost: the whole item stands among the criteria where code or the reader
 * copied it. */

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
