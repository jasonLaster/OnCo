/** Safety endpoints in one reviewed report. Match on normalised concepts, but display the
 * paper's endpoint, attribution, population and arm values. Never infer counts or percentages. */
import type { PaperResult } from "./paper-result";
import { GENERIC_WORDS, tokenize } from "./semantic";

const eventTerms: Record<string, RegExp> = {
  ild: /\b(?:ild|interstitial lung disease|pneumonitis)\b/i,
  crs: /\b(?:crs|cytokine[- ]release)\b/i,
  neurotoxicity: /\b(?:icans|neurotoxicity|neurologic(?:al)? toxicity)\b/i,
  lysis: /\b(?:tls|tumou?r lysis)\b/i,
  fever: /\b(?:febrile neutropenia|neutropenic fever)\b/i,
  anemia: /\bana?emias?\b/i,
  neutropenia: /\bneutropenia\b/i,
  thrombocytopenia: /\bthrombocytopenia\b/i,
  leukopenia: /\bleu[ck]openia\b/i,
  lymphopenia: /\blympho(?:cyto)?penia\b/i,
  cytopenia: /\b(?:pan)?cytopenias?\b/i,
  neuropathy: /\bneuropath(?:y|ies)\b/i,
  cognitive: /\b(?:neuro)?cogniti(?:ve|on)\b/i,
  encephalopathy: /\bencephalopath(?:y|ies)\b/i,
  cardiac: /\b(?:cardiotoxicity|cardiac toxicity)\b/i,
  myocarditis: /\bmyocarditis\b/i,
  heartFailure: /\b(?:heart|cardiac) failure\b/i,
  hypertension: /\bhypertension\b/i,
  hepatotoxicity: /\b(?:hepatotoxicity|hepatitis|hepatic toxicity)\b/i,
  nephrotoxicity: /\b(?:nephrotoxicity|nephritis|renal toxicity|acute kidney injury)\b/i,
  colitis: /\bcolitis\b/i,
  diarrhea: /\bdiarrho?ea\b/i,
  mucositis: /\bmucositis\b/i,
  stomatitis: /\bstomatitis\b/i,
  nausea: /\bnausea\b/i,
  vomiting: /\bvomiting\b/i,
  rash: /\brash(?:es)?\b/i,
  dermatitis: /\bdermatitis\b/i,
  fatigue: /\bfatigue\b/i,
  bleeding: /\b(?:bleeding|ha?emorrhages?)\b/i,
  thrombosis: /\bthrombos(?:is|es)\b/i,
  embolism: /\b(?:thrombo)?embol(?:isms?|i)\b/i,
  sepsis: /\bsepsis\b/i,
  hypothyroidism: /\bhypothyroidism\b/i,
  hyperthyroidism: /\bhyperthyroidism\b/i,
  hypophysitis: /\bhypophysitis\b/i,
  adrenal: /\badrenal\b/i,
  osteonecrosis: /\bosteonecrosis\b/i,
  fracture: /\bfractures?\b/i,
  secondary: /\b(?:second|secondary) (?:primary )?(?:malignanc(?:y|ies)|cancers?)\b/i,
  infertility: /\binfertility\b/i,
  lymphedema: /\blympho?edema\b/i,
  hospitalization: /\bhospitali[sz]ations?\b/i,
  reduction: /\bdose[- ]reductions?\b/i,
  infection: /\binfections?\b/i,
  transaminases: /\b(?:alt|ast|aminotransferases?|transaminitis)\b/i,
};
export const adverse = /\b(?:serious adverse|adverse (?:events?|reactions?)|(?:tr|te)?aes?|side[- ]effects?|toxicit(?:y|ies)|toxic effects?)\b/i;
export const stopped = /\b(?:discontinu(?:e[ds]?|ation[s]?|ing)|stop(?:s|ped|ping)?)\b/i;
const related = /\b(?:(?:drug|treatment)[- ]related|traes?|(?:due to|from) (?:study )?(?:drug|treatment))\b/i;
const allCause = /\b(?:any[- ]cause|all[- ]cause|regardless of (?:cause|attribution))\b/i;
const fatal = /\b(?:fatal|deaths?|died|grade 5)\b/i;

function events(s: string) {
  return Object.keys(eventTerms).filter(k => eventTerms[k].test(s));
}

export function asksForSafety(q: string) {
  return adverse.test(q) || fatal.test(q) || events(q).length > 0 ||
    /\b(?:safety|tolerability|discontinu\w*|complications?|grades?[- ]*≥?\s*[345]|radiation necrosis)\b/i.test(q);
}

// An unfamiliar endpoint can still match a reviewed row. Count and grade words,
// treatment names and study design alone do not identify an event.
export function specificEndpointHits(asked: Set<string>, endpoint: string) {
  return tokenize(endpoint).filter(t => asked.has(t) && !GENERIC_WORDS.has(t) &&
    !/^(?:\d.*|any|all|group|arm|overall|participant|people|rate|incidence|prevalence|count|number|percentage|proportion|fraction|grade|event|relat|treatment-related|adverse|plus|time|month|week|after|during|follow-up|cause|versus|vs|report|receiv|treat|dose|safety|analysis|result|outcome)$/.test(t));
}

type Grade = { minimum: number; maximum?: number };
function gradeText({ minimum, maximum }: Grade) {
  if (minimum === maximum) return "grade " + minimum;
  if (maximum === undefined) return "grade " + minimum + " or higher";
  if (minimum === 1 && maximum === 5) return "any grade";
  return "grades " + minimum + (maximum === minimum + 1 ? " or " : " to ") + maximum;
}

function grades(s: string) {
  const labels = new Set<string>();
  if (/\b(?:all|any)[- ]grade\b/i.test(s)) labels.add("1-5");
  if (/\blow[- ]grade\b(?! (?:glioma|tumou?r|cancer|lymphoma))/i.test(s)) labels.add("1-2");
  if (fatal.test(s)) labels.add("5-5");
  for (const m of s.matchAll(/(≥\s*)?\bgrades?[- ]*(≥\s*)?([1-5])\b(?:\s*(?:[-–/]|or|and|to)\s*([1-5])\b|(\+| or (?:higher|above|worse)))?/gi)) {
    labels.add(m[3] + "-" + (m[1] || m[2] || m[5] ? "5" : m[4] ?? m[3]));
  }
  return labels;
}

// A printed n (%) may be preserved only in the source table. Require column order,
// matching counts and compatible rounding. A grade subcolumn also needs its own heading.
export function printedPercent(r: Extract<PaperResult, { kind: "observed-proportion" }>, i: number) {
  const cells = r.source.text.split("|").map(x => x.trim());
  const headers = r.contextHeader?.text.split("|");
  const g = r.groups[i];
  const column = cells.length === r.groups.length + 1 ? i + 1 : undefined;
  const matches = cells.flatMap((cell, j) => {
    const m = /^(\d+)\s*\((\d+(?:\.\d+)?)(%?)\)$/.exec(cell);
    if (!m || Number(m[1]) !== g.numerator) return [];
    if (column !== undefined && column !== j) return [];
    if (!m[3] && !headers?.some(h => h.includes("%"))) return [];
    if (column === undefined) {
      const grade = r.adverseEventGrade;
      if (r.groups.length !== 1 || !grade || headers?.length !== cells.length ||
          !grades(headers[j]).has(grade.minimum + "-" + (grade.maximum ?? 5))) return [];
    }
    const precision = m[2].split(".")[1]?.length ?? 0;
    return Math.abs(Number(m[2]) - 100 * g.numerator / g.denominator) <= 0.5 * 10 ** -precision ? [m[2]] : [];
  });
  return matches.length === 1 ? matches[0] : undefined;
}

type Safety = Extract<PaperResult, { kind: "observed-proportion" | "reported-percentage" | "event-count" | "adverse-event-table" }>;
type Cell = { group: string; numerator?: number; denominator?: number; percent?: string | number; percentRange?: { lower: number; upper: number } };
function format(endpoint: string, groups: Cell[]) {
  const values = groups.map(({ group, numerator, denominator, percent, percentRange }) => {
    const count = numerator === undefined ? "" : denominator === undefined ? String(numerator) : numerator + " of " + denominator;
    const rate = percentRange ? percentRange.lower + "% to " + percentRange.upper + "%" : percent === undefined ? "" : percent + "%";
    const detail = count && rate ? " (" + rate + ")" : !count && denominator ? " (n = " + denominator + ")" : "";
    return group + ", " + (count || rate) + detail;
  });
  return endpoint + ": " + values.join(" versus ") + ".";
}

/** One routing rule for both selectors. An explicitly coded safety count and
 * an unlabelled count naming a toxicity both need the grade-aware formatter. */
export function isSafetyCount(row: PaperResult) {
  return (row.kind === "observed-proportion" || row.kind === "reported-percentage" || row.kind === "event-count") &&
    (row.endpointType === "safety" || row.analysisSet === "safety" || asksForSafety(row.endpoint));
}

function safetyRows(rows: readonly PaperResult[]) {
  return rows.flatMap((row): { row: Safety; endpoint: string; grade?: Grade; text: string }[] => {
    if (row.kind === "adverse-event-table") return row.events.map(event => {
      const grade = event.adverseEventGrade;
      const attribution = row.attribution && !related.test(event.term) && !allCause.test(event.term) ? row.attribution : undefined;
      const endpoint = [event.term, attribution, grade && gradeText(grade),
        row.leadingTo && "leading to " + row.leadingTo.replace("-", " "), row.gradingSystem].filter(Boolean).join(", ");
      const cells = event.counts.map(c => ({ group: c.group, percent: c.percent, numerator: c.n,
        denominator: row.groups.find(g => g.group === c.group)?.denominator }));
      return { row, endpoint, grade, text: format(endpoint, cells) };
    });
    if (row.kind !== "observed-proportion" && row.kind !== "reported-percentage" && row.kind !== "event-count") return [];
    if (!isSafetyCount(row)) return [];
    const groups = row.kind === "event-count" ? row.groups.map(g => ({ group: g.group, numerator: g.events }))
      : row.kind === "observed-proportion" ? row.groups.map((g, i) => ({ ...g, percent: printedPercent(row, i) })) : row.groups;
    const grade = row.kind === "event-count" ? undefined : row.adverseEventGrade;
    const endpoint = grade && !grades(row.endpoint).size ? row.endpoint + ", " + gradeText(grade) : row.endpoint;
    return [{ row, endpoint, grade, text: format(endpoint, groups) }];
  });
}

/** Prefer the exact event and grade. A second or third row must add a requested distinction
 * (for instance a fatal grade, a second toxicity or the clinical subset of a syndrome). */
export function safetyFigures(question: string, rows: readonly PaperResult[], trialName = "") {
  const requested = events(question), severity = grades(question), asked = new Set(tokenize(question));
  for (const t of tokenize(trialName)) asked.delete(t);
  const safety = asksForSafety(question);
  const candidates = safetyRows(rows).flatMap(item => {
    const { endpoint, grade, row } = item;
    const terms = events(endpoint);
    const hits = terms.filter(t => requested.includes(t));
    const specific = specificEndpointHits(asked, endpoint);
    if (!safety && !specific.length) return [];
    // An unlisted event alongside a known one still counts. Ignore words that
    // describe the population or arms, which can be shared by every event.
    const contextWords = new Set(tokenize([row.population, ...row.groups.map(g => g.group)].join(" ")));
    const named = specific.filter(w => !contextWords.has(w));
    if (requested.length && !hits.length && !(adverse.test(question) && adverse.test(endpoint)) &&
        (terms.length || !named.length)) return [];
    const range = grade ? grade.minimum + "-" + (grade.maximum ?? 5) : [...grades(endpoint)][0];
    // An explicit statement that none were fatal can answer a fatality question
    // even when the observed grade range is lower.
    const excludesFatal = severity.has("5-5") && /\b(?:non[- ]?fatal|none (?:were )?fatal|no fatal)\b/i.test(row.source.text);
    if (severity.size && !excludesFatal && !(range && severity.has(range)) && !stopped.test(endpoint)) return [];
    if (stopped.test(endpoint) && !stopped.test(question)) return [];
    if (fatal.test(endpoint) && !severity.has("5-5")) return [];
    if (allCause.test(endpoint) && related.test(question) && !allCause.test(question)) return [];
    if (stopped.test(question) && !stopped.test(endpoint) && !requested.length && !severity.size) return [];
    if (related.test(question) && !allCause.test(question) && /\btreatment-emergent\b/i.test(endpoint)) return [];
    if (allCause.test(question) && related.test(endpoint) && !fatal.test(endpoint)) return [];
    const coverage = [...hits];
    if (!safety) coverage.push(...specific);
    else if (requested.length && !terms.length) coverage.push(...named);
    if (range && severity.has(range)) coverage.push(range);
    if (stopped.test(endpoint)) coverage.push("discontinuation");
    // A location-specific event does not cover a separate question about all events.
    const location = /\b(?:cns|central nervous system)\b/i;
    if (adverse.test(question) && adverse.test(endpoint) && !location.test(endpoint)) coverage.push("adverse");
    // A combined endpoint and a subset may both be requested.
    if (/\bclinical or laboratory\b/i.test(endpoint) &&
        hits.some(t => (question.match(new RegExp(eventTerms[t], "gi")) ?? []).length > 1)) coverage.push("overall");
    for (const re of [location, /\bclinical(?! or laboratory)\b/i, /\bhighest\b/i, /\bserious\b/i]) {
      if (re.test(question) && re.test(endpoint)) coverage.push(re.source);
    }
    const words = tokenize(endpoint);
    const shared = words.filter(w => asked.has(w)).length;
    if (!coverage.length && !shared && !/\b(?:safety|tolerability|side[- ]effects?)\b/i.test(question)) return [];
    const context = tokenize(row.population).filter(w => asked.has(w)).length;
    let score = coverage.length * 5 + shared + context * 0.5 - words.length * 0.25;
    if (related.test(question) && related.test(endpoint)) score += 5;
    if (allCause.test(question) && allCause.test(endpoint)) score += 5;
    // Prefer a structured percentage over a count alone when both describe the same event.
    if (item.text.includes("%") && /\b(?:percentages?|rates?)\b/i.test(question)) score += 2;
    if ("subgroup" in row && row.subgroup) score -= 6;
    if (location.test(endpoint) && !location.test(question)) score -= 6;
    if (/\b(?:clinical|laboratory) (?!or )/i.test(endpoint) && !/\b(?:clinical|laboratory)\b/i.test(question)) score -= 6;
    if (/\b(?:among|of) (?:the )?(?:\w+ )?cases\b/i.test(question) && /\b(?:among|of) patients with\b/i.test(endpoint)) score += 6;
    return [{ ...item, score, coverage }];
  }).sort((a, b) => b.score - a.score);
  const covered = new Set<string>();
  return candidates.filter((c, i) => {
    if (i && !c.coverage.some(k => !covered.has(k))) return false;
    c.coverage.forEach(k => covered.add(k));
    return true;
  }).slice(0, 3).sort((a, b) => rows.indexOf(a.row) - rows.indexOf(b.row));
}

export function safetyConflict(note: string, question: string) {
  const specific = events(note);
  return (adverse.test(note) || specific.length > 0) && /\b(?:abstract|body|disagree\w*|conflict\w*)\b/i.test(note) &&
    (!specific.length || specific.some(t => eventTerms[t].test(question)));
}
