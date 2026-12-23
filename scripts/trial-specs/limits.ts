/** What code copies from a registry record's eligibility, with no model: each list item whole, as a criterion under the
 * heading it stands in, and a typed limit only when the whole item is that limit and nothing else in the record speaks of
 * it. Nothing is reworded or cut, so an item code cannot file without narrowing it is left out and counted. A record
 * whose criteria differ by cohort, arm, part or phase is left to the reader entirely. */

export type Copied = { field: string; value: unknown; quote: string; src: "registry"; exclusive?: boolean };

const SCOPE = /\b(cohort|arm|part|step|phase|group|module|sub-?study|stratum|regimen)s?\s*#?\s*([A-H]\b|[0-9]{1,2}[a-z]?\b|[IV]{1,4}\b)|\bcohorts?\b|\bphase\s*[0-9IV]{1,3}[ab]?\b|\b(dose[- ](escalation|expansion|optimi[sz]ation)|safety (run|lead)[- ]?in|(cohort|arm)s? only|sub-?study|substudy)\b/i;
const HEADING = /^[\s#*_]*(key |main |general |major )?(inclusion|exclusion)( criteria)?\s*:?[\s*_]*$/i;
/** A line at the head of a block that names an arm or cohort and nothing else ("Treatment Naïve Arm"). */
export const ARM_HEAD = /^(?![*•\d-])[^.;:,]{3,60}\s(arm|cohort|group)s?\s*:?$/i;
const BULLET = /^(\s*)([*•-]|\d{1,2}[.)]|[a-z][.)])\s+/;

/** A line that only says every item applies to everyone. */
const PREAMBLE = /^(?:to be (?:eligible|included|excluded)[^,:]{0,80},\s*)?(?:each |all |eligible )?(?:patients?|subjects?|participants?|an individual)\s+(?:must|will|should|are|is)\s+(?:be )?(?:meet|satisfy|fulfil+|eligible|excluded|included|not eligible)[^:]{0,60}\b(?:all|any)(?: one)?(?: of)?(?: the)? (?:following|criteria)\b[^:]{0,60}:?$/i;

export type Unit = { list: "inclusion" | "exclusion"; text: string; blankBefore?: boolean };

/** The top-level items of the two lists, each with its sub-items and any paragraph that follows it. */
export function units(registry: string): { units: Unit[]; skipped?: number; why?: string } {
  const at = registry.indexOf("## Eligibility criteria");
  if (at < 0) return { units: [], why: "no eligibility criteria" };
  const lines = registry.slice(at).split("\n").slice(1);
  // NFKC so that a phase written with a single Roman-numeral character is still read as one.
  if (lines.some(l => SCOPE.test(l.normalize("NFKC")))) return { units: [], why: "criteria differ by cohort, arm, part or phase" };
  if (lines.some(l => ARM_HEAD.test(l.trim()))) return { units: [], why: "criteria differ by cohort, arm, part or phase" };
  const out: Unit[] = [];
  let list: Unit["list"] | undefined, open: { depth: number; lead: boolean } | undefined;
  let under = false, skipped = 0;
  for (const [n, line] of lines.entries()) {
    const t = line.trim();
    if (!t) continue;
    const blankBefore = !lines[n - 1]?.trim();
    const heading = HEADING.exec(t);
    if (heading) { list = heading[2].toLowerCase() as Unit["list"]; open = undefined; under = false; continue; }
    const bullet = BULLET.exec(line), depth = bullet ? bullet[1].length : -1;
    if (!bullet && /criteria\s*(for\b[^:]*)?:?$/i.test(t) && t.length < 100) return { units: [], why: "a heading the lists do not explain" };
    if (!list || PREAMBLE.test(t.replace(BULLET, ""))) continue;
    if (!bullet && !/^\s/.test(line) && out.some(u => u.list === list) && SCOPING_HEAD.test(t) && BULLET.test(lines.slice(n + 1).find(l => l.trim()) ?? "")) { under = true; open = undefined; }
    // A short unpunctuated line at the margin over a list is a sub-heading: what follows it may bind only some patients.
    if (!bullet && !/^\s/.test(line) && t.length < 80 && /^[A-Z(]/.test(t) && !/[.;,):]$/.test(t) && BULLET.test(lines.slice(n + 1).find(l => l.trim()) ?? "")) { under = true; open = undefined; }
    if (under) { if (bullet) skipped++; continue; }
    // A sub-item, a paragraph under an item, or a bullet under a lead-in ending in a colon, stays with it.
    if (open && (!bullet || /^(or|and)\b/i.test(line.replace(BULLET, "").trim()) || depth > open.depth || (open.lead && depth >= open.depth))) out[out.length - 1].text += "\n" + line;
    else {
      out.push({ list, text: line.replace(BULLET, ""), blankBefore });
      open = { depth, lead: !bullet && t.endsWith(":") };
    }
  }
  return { units: out, skipped, ...(!out.length && { why: "no inclusion or exclusion heading" }) };
}

/** A sub-heading that scopes the items under it ("Exclusion Criteria Related to Trastuzumab Emtansine in the Adjuvant Setting:"). */
const SCOPING_HEAD = /\b(criteria|only|setting|maintenance|(patients|participants|subjects) (receiving|with|in|who))\b.*:$/i;
/** An item whose own words bind only a subgroup: a "for X:" prefix, a named population, one arm of a case-control
 * study, or the definition of one risk group. Third unseen audit. */
const SUBGROUP = [/^(for|in) [^:.]{0,90}:/i, /^(for|in) (patients|participants|subjects|those)\b/i, /\b(case|control) group\b/i,
  /\b(negative|positive|(high|low)[- ]risk)\b[^.]{0,40}\b(was|were|is|are) defined as\b/i];
export const bindsSubgroup = (quote: string) => SUBGROUP.some(re => re.test(quote)) || /^[A-Z][A-Z0-9/+-]+ ([Pp]articipants|[Pp]atients|[Ss]ubjects)\b/.test(quote);
/** A heading inside a list, with no requirement of its own. */
const LABEL = /^([A-Z][\w/-]*\s){0,3}(Conditions|Assessments|Characteristics|Considerations)$/;
const ONE_OF = /\b(one|either|any)( or more)? of\b[^.]{0,80}:$/i;
/** Where a run of alternatives is over: a topic every patient is screened for, or a "Label:" item. */
const EVERYONE = /^(performance|ecog|eastern|karnofsky|age\b|life expectancy|organ|adequate|informed|compliance|measurable|estrogen|her2|no |[A-Z][\w /-]{2,30}:)/i;

/** The items that are one of several routes in: each side of an "or" chain, and what follows a "one of the following:" item. */
export function alternatives(all: Unit[]) {
  const out = new Set<Unit>();
  let open: Unit["list"] | undefined;
  all.forEach((unit, i) => {
    const text = flat(unit.text);
    if (/\bor$/i.test(text)) { out.add(unit); if (all[i + 1]?.list === unit.list) out.add(all[i + 1]); }
    if (open && (open !== unit.list || EVERYONE.test(text))) open = undefined;
    if (open) out.add(unit);
    if (ONE_OF.test(text) && !unit.text.includes("\n")) open = unit.list;
  });
  return out;
}

/** A lead-in that lets patients in, excepts some, or speaks to a subgroup ("... are allowed:", "except for:"). */
const LEAD_IN = /\b(allowed|permitted|(?<!not (be )?)eligible|except|unless|male (subjects|patients))\b[^:]*:$/i;

/** The items under such a lead-in that the record does not indent: all up to the next blank line. Third wave audit. */
export function underLeadIn(all: Unit[]) {
  const out = new Set<Unit>();
  let open: Unit["list"] | undefined;
  for (const unit of all) {
    if (open && (open !== unit.list || unit.blankBefore)) open = undefined;
    if (open) out.add(unit);
    const lead = flat(unit.text);
    // "to be eligible, patients must meet all of the following:" scopes nothing.
    if (LEAD_IN.test(lead) && !unit.text.includes("\n") && !PREAMBLE.test(lead) && !/\ball\b[^:]*\bfollowing\b/i.test(lead)) open = unit.list;
  }
  return out;
}

const PERMITS = /\b(authori[sz]ed|may|allowed|permitted|eligible|can be|can participate|not excluded|optional|waived|encouraged|acceptable|recommended)\b/i;
const EXCEPTS = /\b(except|excepting|exception|unless|other than)\b/i;
const BOILERPLATE = /informed consent|willing(ness)? (and able )?to|able to (understand|comply)|comply with/i;
const DEMOGRAPHIC = /^(age\b|aged?\b|(male|female)s? (or|and|\/)|men and women|.{0,20}\byears (of age )?(or|and) (older|above)).{0,40}$/i;

const who = "(?:(?:all )?(?:patients?|subjects?|participants?)\\s+)?(?:(?:must|should)\\s+)?(?:(?:have|has|having|with|were required to have)\\s+)?(?:an?\\s+)?";
const anchor = "(?:screening|enrol+ment|baseline|randomi[sz]ation|study entry|trial entry|registration|allocation|(?:first )?(?:dose|dosing|administration)|(?:study )?(?:treatment|intervention))";
/** What may follow a limit without bearing on it: a pointer, a definition, when it is measured, another demand. */
const after = `(?:\\s*(?:`
  + `\\((?:[^()]*(?:see|refer|appendix|0\\s*=)[^()]*)\\)`
  + `|points?\\b`
  + `|[,;]?\\s*(?:(?:as )?(?:assessed|determined|performed|measured|obtained)\\s+)?(?:at|within|during|prior to)\\s+[^.;,()]{0,50}?${anchor}(?:\\s+of\\s+[^.;,()]{0,30})?`
  + `|(?:[,;]|\\s+and|\\s+with)\\s*(?:an?\\s+)?(?:(?:expected|estimated)\\s+)?(?:life expectancy|survival)(?:\\s+time)?(?:\\s+of)?\\s*(?:≥|>=|>|at least|more than|greater than|not less than)?\\s*\\d+\\s*(?:months|weeks)`
  + `|[,]?\\s*(?:and|with) no (?:deterioration|worsening)\\s+(?:within|over|in) [^.;()]{0,50}`
  + `))*\\s*[.;；]?`;
const whole = (body: string, lead = "") => new RegExp(`^${lead}${who}${body}${after}$`, "i");
const ecog = "(?:ECOG|WHO|Eastern Cooperative (?:Oncology )?Group(?:[- ]?\\s*\\(ECOG\\))?)";
const status = "(?:[- ]?\\s*(?:performance(?:[- ]status)?|scale of performance status|PS\\b|score|scale|status|grade|\\((?:PS|ECOG|ECOG[- ]PS)\\))s?)*";
const link = "(?:\\s*(?:of|is|equals|is in the range of|:))?(?:\\s*(?:grade|score)\\b)?\\s*[:=]?\\s*";
const grades = "(?:0\\s*(?:or|to|-|–|~|and)\\s*([1-4])|0\\s*,\\s*1\\s*,?\\s*(?:or|and)\\s*(2)|(?:≤|<=|=<|⩽|</=)\\s*([0-4])|([1-4]) or (?:less|lower))";
const ECOG = [whole(`${ecog}${status}${link}${grades}`), whole(`performance[- ]status(?:\\s*of)?\\s*${grades}\\s*(?:on|according to|per)\\s*(?:the\\s*)?${ecog}${status}`)];
const KPS = whole("(?:Karnofsky(?:\\s*performance)?(?:\\s*(?:status|score|index))?(?:\\s*\\((?:KPS|PS)\\))?|KPS)(?:\\s*(?:score|index))?(?:\\s*of)?\\s*:?\\s*(?:≥|>=|=>|at least)\\s*(\\d{2,3})\\s*%?");
const atLeast = "(≥|>=|=>|at least|greater than or equal to|equal to or greater(?: than)?)";
const tool = "(?:\\s*[,]?\\s+(?:as\\s+)?(?:(?:assessed|determined|measured)\\s+)?(?:by|per|on|according to|as per)\\s+(?:(?:an?|the|local|cardiac|either|or|and|scan(?:ning)?|findings|\\(?ECHO\\)?|\\(?MUGA\\)?|echocardiogra\\w+|multi[- ]?gated|multiple[- ]gated|acquisition)\\b\\s*|\\((?:ECHO|MUGA|[^()]*acquisition[^()]*)\\)\\s*)+)?";
const LVEF = whole(`(?:left ventricular ejection fraction(?:\\s*\\(LVEF\\))?|LVEF)(?:\\s*of)?\\s*(≥|>=|=>|at least|greater than or equal to|equal to or greater(?: than)?|>|<=|≤|<)\\s*(\\d{2})\\s*%${tool}`,
  "(?:(?:adequate )?cardiac function\\s*(?::|defined (?:as|by))?\\s*)?(?:baseline\\s+)?");
const gault = "(?:\\s*[(,\\[]?\\s*(?:(?:as )?(?:calculated|estimated)\\s+)?(?:(?:by|using|per|according to)\\s*)?(?:the\\s*)?Cock?c?k?roft[- ]?(?:and )?Gault(?:['’]s)?(?:\\s*(?:formula|equation|method))?[)\\]]?)?";
const CRCL = whole(`(?:(?:calculated|estimated|measured)\\s+)?(?:creatinine clearance(?:\\s*rate)?|CrCl)(?:\\s*\\((?:CrCl|CLcr|CCr)\\))?(?:\\s*(?:must be|estimated of|of))?\\s*${atLeast.replace(")", "|>)")}\\s*(\\d{2,3})\\s*m[lL]\\s*/\\s*min(?:ute)?${gault}`,
  "(?:adequate renal function\\s*(?::|,|\\(?defined (?:as|by)|as evidenced by)?\\s*(?:an?\\s+)?)?");
const QTCF = whole("(?:(?:resting )?ECG (?:in screening )?(?:with (?:measurable )?|showing ))?(?:mean )?(?:resting )?(?:QTcF|QTc(?: interval)?(?=[^<>≥]*Fridericia))(?:\\s*interval)?(?:\\s*\\((?:as )?calculated (?:with|using) Fridericia['’]?s? formula\\))?\\s*(>=|=>|≥|>)\\s*(\\d{3})\\s*(?:ms|msec|milliseconds)");

/** Each parameter, the words that mean the record speaks of it, and its value when an item is exactly that limit. */
const LIMITS: [string, RegExp, (s: string, list: Unit["list"]) => { value: unknown; exclusive?: boolean } | undefined][] = [
  ["fitness.ecogMax", /ECOG|Eastern Cooperative|Zubrod|WHO performance/i, (s, list) => {
    const m = list === "inclusion" ? ECOG[0].exec(s) ?? ECOG[1].exec(s) : null;
    if (m) return { value: +m.slice(1).find(Boolean)! };
    const over = list === "exclusion" ? whole(`${ecog}${status}\\s*(?:of\\s*)?(?:>|greater than|more than)\\s*([1-4])`).exec(s) : null;
    return over ? { value: +over[1] } : undefined;
  }],
  ["fitness.kpsMin", /Karnofsky|\bKPS\b|Lansky/i, (s, list) => { const m = list === "inclusion" ? KPS.exec(s) : null; return m ? { value: +m[1] } : undefined; }],
  ["cardiac.lvefMin", /LVEF|ejection fraction/i, (s, list) => {
    const m = LVEF.exec(s);
    if (!m || /</.test(m[1].replace(/<=|≤/, "<")) !== (list === "exclusion")) return;
    // "Required above N" leaves N out; "excluded at or below N" leaves N out.
    return { value: +m[2], exclusive: m[1] === ">" || m[1] === "≤" || m[1] === "<=" };
  }],
  ["renal.minCrCl", /creatinine clearance|CrCl|CCr\b|GFR|glomerular/i, (s, list) => {
    const m = list === "inclusion" ? CRCL.exec(s) : null;
    return m ? { value: +m[2], exclusive: m[1] === ">" } : undefined;
  }],
  ["cardiac.qtcFMaxMs", /QTc/i, (s, list) => {
    const m = list === "exclusion" ? QTCF.exec(s) : null;
    return m ? { value: { male: +m[2], female: +m[2], exclusive: m[1] !== ">" } } : undefined;
  }],
];

const flat = (s: string) => s.replace(/\s+/g, " ").trim();

/** A note to the site, not a condition of the patient. */
const INSTRUCTION = /^(follow[- ]?up|follow |refer to|see |please|note\b|plan |(the )?investigators? should)/i;
const LETS_IN = /\b(eligible|allowed|permitted|(may|can)( still)?( be)? (enrol\w*|includ\w*|participat\w*))\b/i;
const COMMON = new Set("the of and or to in with for a an are is be been have has patients patient subjects subject participants participant study treatment therapy prior previous must will any other at on by as not no".split(" "));
const pairs = (s: string) => {
  const words = s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return new Set(words.slice(1).flatMap((w, i) => COMMON.has(w) || COMMON.has(words[i]) ? [] : [`${words[i]} ${w}`]));
};

/** The record admits patients with solid tumours and patients with a blood cancer, so an item about one disease binds
 * only that group. */
export function mixedPopulations(registry: string) {
  const all = units(registry).units.filter(u => u.list === "inclusion").map(u => flat(u.text));
  const of = (disease: string) => all.some(t => new RegExp(`^(?:for )?(?:patients|subjects|participants) with [^.]{0,80}\\b(?:${disease})`, "i").test(t));
  return of("solid tumou?rs?") && of("AML|MDS|leuk|lymphoma|myeloma|h(a)?ematolog");
}

export function codeCopy(registry: string) {
  const { units: all, skipped = 0, why } = units(registry);
  const items: Copied[] = [];
  let left = skipped;
  const mixed = mixedPopulations(registry);
  // Another item that lets some patients in, about the same thing, is an exception this item does not carry.
  const excepted = (unit: Unit) => {
    const mine = pairs(unit.text);
    return all.some(o => o !== unit && LETS_IN.test(o.text) && [...pairs(o.text)].filter(x => mine.has(x)).length >= 2);
  };
  const routes = alternatives(all), led = underLeadIn(all);
  for (const unit of mixed ? [] : all) {
    const quote = flat(unit.text), list = unit.list;
    if (BOILERPLATE.test(quote) || DEMOGRAPHIC.test(quote)) continue;
    const permits = PERMITS.test(quote) && (list === "inclusion" || !EXCEPTS.test(quote));
    // A demand or a negation under "exclusion" reads backwards as an excluded criterion.
    const reversed = list === "exclusion" && /\b(must|should not)\b|^(no|not|adequate)\b/i.test(quote);
    // A criterion that binds only on a condition, or is no criterion at all, is not required of everyone.
    const conditional = /\bif\b|\bwill be\b|as much as possible|at high risk|no (additional |specific )?(exclusion|inclusion) criteria|^exceptions?\b|does not apply|high[- ]risk countr|at the investigator'?s'? discretion|\bonly:|\b(for [A-Z]\w+|stratum|portion|collection) only\b|\bportion of the study\b|cross(ed|ing)?[- ]?over|open[- ]label|\d+ for \(|\w[%)]?\*$/i.test(quote);
    if (quote.length < 8 || quote.length > 700 || permits || reversed || conditional || INSTRUCTION.test(quote) || excepted(unit) || quote.endsWith(":")
      || bindsSubgroup(quote) || LABEL.test(quote) || routes.has(unit) || led.has(unit)
      // One row of a table by age and sex.
      || /\bmale:\s*[\d.]+\s*female:/i.test(quote)) { left++; continue; }
    items.push({ field: "criterion", value: list === "inclusion" ? "required" : "excluded", quote, src: "registry" });
  }
  const text = flat(registry);
  for (const [field, speaks, parse] of LIMITS) {
    const about = all.filter(u => speaks.test(u.text));
    const mentions = (s: string) => s.match(new RegExp(speaks, "gi"))?.length ?? 0;
    // One item speaks of it, and nothing outside that item does.
    if (about.length !== 1 || mentions(text) !== mentions(flat(about[0].text))) continue;
    const quote = flat(about[0].text), found = parse(quote, about[0].list);
    if (found) items.push({ field, quote, src: "registry", ...found });
  }
  return { items, left, why: mixed ? "criteria differ by disease population" : why };
}
