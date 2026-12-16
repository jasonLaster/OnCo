/** Read a requested endpoint from a trial report. Keep each arm, population and conflict on its own row.
 * Browser-safe: the paper JSON comes from the same loader as the trial, never the full result registry. */
import type { AskEntityRecord } from "./ask-compose";
import type { PaperResult } from "./paper-result";
import { figuresOf, trialOutcome } from "./ask";
import { asksForSafety, isSafetyCount, safetyFigures, specificEndpointHits } from "./ask-safety";
import { tokenize } from "./semantic";
import { duration, endpointMatches, formatResult, populationLabel, requestedRatio, resultWords as words, sameDuration, subgroupHits } from "./ask-paper-results";

export function asksForTrialFigure(q: string): boolean {
  return asksForSafety(q) || !!requestedRatio(q) || /\b(?:how many|percent|percentages?|how frequent|incidence|frequency|how likely|numbers?|functional|deterioration|proportions?|rates?|responded|evaluable|denominators?|survival|median|(?:hazard|risk|odds) ratio|p[- ]values?|ORR|PFS|OS|EFS|i?DFS|RFS|p?CR|complete response|organ preservation|TME[- ]free|subgroups?|stratif(?:ied|ication)|follow[- ]?up|how common|how often|fraction|counts?)\b/i.test(q);
}

// Keep the safety report ranking independent of efficacy synonyms and landmark conversions.
// Normalise the language of the question, never the wording or figures shown to the reader.
function safetyWords(s: string): string[] {
  const text = s.replace(/\brespond(?:ed|s|ing)?\b/gi, "response").replace(/\bsub-study\b/gi, "substudy")
    .replace(/\bassign(?:ment|ed)?\b/gi, "assignment").replace(/\bORR\b/g, "objective response rate")
    .replace(/\bEFS\b/g, "event-free survival").replace(/\bDFS\b/g, "disease-free survival")
    .replace(/\bPFS\b/g, "progression-free survival").replace(/\bOS\b/g, "overall survival");
  return [...new Set(tokenize(text).filter(t => !/^(?:rate|patient|treatment|trial|study|group|people|arm|result|report|cancer|by)$/.test(t)))];
}

function safetyDuration(s: string) {
  const numbers = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const m = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ](year|month|week)s?\b/i.exec(s.toLowerCase());
  return m && { value: Number(m[1]) || numbers.indexOf(m[1]), unit: m[2] + "s" };
}

function safetyReport(question: string, reports: AskEntityRecord[], trialName: string) {
  const asked = new Set(safetyWords(question));
  for (const word of safetyWords(trialName)) asked.delete(word);
  const match = (s: string) => safetyWords(s).filter(w => asked.has(w));
  const time = safetyDuration(question);
  const first = /\b(?:first|initial|original) (?:report|analysis|publication)\b/i.test(question);
  const choices = reports.map(report => {
    const title = report.entity.name;
    const cut = safetyDuration(title);
    const sameTime = time && cut?.value === time.value && cut.unit === time.unit;
    const rows = safetyFigures(question, report.entity.reportedResults ?? [], trialName).map(item => ({ ...item, report }));
    const score = rows.reduce((total, r) => total + r.score, 0) + match(title).length;
    return { rows, score, sameTime, year: report.entity.year ?? 0 };
  }).filter(c => c.rows.length);
  choices.sort((a, b) => Number(!!b.sameTime) - Number(!!a.sameTime) ||
    (first && a.year && b.year ? a.year - b.year : 0) || b.score - a.score || b.year - a.year);
  return choices[0]?.rows ?? [];
}

export function trialFigures(question: string, reports: AskEntityRecord[], trialName = "") {
  // Run the two selectors independently. A question can name an efficacy endpoint
  // and an event, and specific event words can be absent from the intent vocabulary.
  const safety = safetyReport(question, reports, trialName);
  const clinical = clinicalFigures(question, reports, trialName);
  return [...clinical, ...safety];
}

function clinicalFigures(question: string, reports: AskEntityRecord[], trialName: string) {
  const safety = asksForSafety(question);
  const tokens = new Set(tokenize(question));
  for (const t of tokenize(trialName)) tokens.delete(t);
  const asked = new Set(words(question));
  for (const word of words(trialName)) asked.delete(word);
  const match = (s: string) => words(s).filter(w => asked.has(w));
  const time = duration(question);
  const followUp = /\bfollow[- ]?up\b/i.test(question);
  const first = /\b(?:first|initial|original) (?:report|analysis|publication)\b/i.test(question);
  const multi = /\b(?:and|or|both|versus|vs|subgroups?|stratified|by sex|by stage|by menopausal status)\b/i.test(question);
  const ratio = requestedRatio(question);
  const paired = ratio && /\b(?:and|with|plus)\b/i.test(question) && (time || /\b(?:rates?|median|percentages?)\b/i.test(question));
  const candidates = reports.flatMap(report => {
    const e = report.entity;
    const titleTime = duration(e.name);
    const rows: readonly PaperResult[] = e.reportedResults ?? [];
    return rows.flatMap(r => {
      if (r.kind !== "event-count" && r.kind !== "continuous-summary" && r.kind !== "score-difference" && r.kind !== "observed-proportion" && r.kind !== "reported-percentage" && r.kind !== "median-time-to-event" && r.kind !== "landmark-rate" && r.kind !== "relative-effect") return [];
      if (!endpointMatches(question, r.endpoint)) return [];
      // Count and proportion rows about adverse events are selected above, with
      // grade and attribution checks. Other measures (including time to decline)
      // still compete on their own endpoint, even in a safety analysis set.
      const safetyRow = r.endpointType === "safety" || r.analysisSet === "safety";
      if (isSafetyCount(r)) return [];
      const groups = r.kind === "relative-effect" || r.kind === "score-difference" ? [r.group, r.referenceGroup] : r.groups?.map(g => g.group) ?? [];
      const labels = new Set(tokenize(groups.join(" ")));
      if ((safety || safetyRow) && !specificEndpointHits(tokens, r.endpoint).some(w => !labels.has(w)) &&
          !match(r.endpoint).some(w => /^(?:response|survival|preservation)$/.test(w))) return [];
      if (r.kind === "relative-effect" ? !ratio || r.measure !== ratio + "-ratio" : ratio && !paired) return [];
      if (r.kind === "relative-effect" && r.effectTime &&
          (!("at" in r.effectTime) || !sameDuration(time, r.effectTime.at))) return [];
      if (asked.has("median") && !multi && r.kind !== "median-time-to-event" && !ratio) return [];
      const sameCut = sameDuration(time, titleTime) || sameDuration(time, r.followUp);
      if (time && followUp && !sameCut) return [];
      if (r.kind === "landmark-rate" && time && !followUp && (r.landmark === "time-not-stated" || r.timeScale || !sameDuration(time, r.landmark))) return [];
      if (time && !followUp && asked.has("survival") && r.kind === "median-time-to-event" && !asked.has("median")) return [];
      const hits = match(r.endpoint);
      const subgroup = subgroupHits(question, r.subgroup?.definition);
      if (r.subgroup && /\b(?:node-(?:positive|negative)|(?:pre|post)menopausal)\b/.test(words(question).join(" ")) &&
          !subgroup.some(t => /^(?:node-(?:positive|negative)|(?:pre|post)menopausal)$/.test(t))) return [];
      const context = match([populationLabel(r), r.analysisSet, ...groups].join(" "));
      if (!hits.length && !(ratio && (subgroup.length || context.length))) return [];
      if (asked.has("survival") && !hits.includes("survival") && !multi) return [];
      if (asked.has("response") && !hits.includes("response") && !(multi && hits.includes("survival"))) return [];
      const text = formatResult(r);
      if (!text) return [];
      let score = hits.length * 4 + context.length;
      if (r.analysis === "primary" || r.analysis === "co-primary") score++;
      if (r.subgroup) score += subgroup.length ? 4 + subgroup.length : -6;
      if (sameCut && followUp) score += 4;
      if (r.kind === "median-time-to-event" && asked.has("median")) score += 5;
      if (r.kind === "landmark-rate" && time && !followUp) score += 5;
      if (r.kind === "reported-percentage" && /\b(?:percentage|percent|rates?|responded)\b/i.test(question)) score += 6;
      if (r.kind === "observed-proportion" && /\bhow many\b/i.test(question)) score += 2;
      return [{ report, row: r, text, hits, context, score, subgroup }];
    });
  });
  candidates.sort((a, b) => {
    const years = (a.report.entity.year ?? 0) - (b.report.entity.year ?? 0);
    return (first && a.report.entity.year && b.report.entity.year ? years : 0) || b.score - a.score || -years;
  });
  const best = candidates[0];
  if (!best) return [];
  // Further rows must add a requested criterion, subgroup or measure in this same report.
  const chosen = [best];
  const covered = new Set([...best.hits, ...best.context]);
  for (const c of candidates) {
    if (chosen.length >= 3 || (!multi && !paired)) break;
    if (c.report !== best.report || c === best) continue;
    const anotherMeasure = paired && !chosen.some(x => x.row.kind === c.row.kind);
    const stratum = c.subgroup.some(w => !covered.has(w)) ||
      (best.subgroup.length && c.subgroup.length && c.row.subgroup?.definition !== best.row.subgroup?.definition &&
       /\b(?:subgroups?|by menopausal status|by sex|by stage)\b/i.test(question));
    const endpoint = c.hits.length >= 2 && c.hits.some(w => !covered.has(w)) && c.score >= best.score * 0.5;
    if (!anotherMeasure && !stratum && !endpoint) continue;
    chosen.push(c);
    for (const word of [...c.hits, ...c.context]) covered.add(word);
  }
  return chosen;
}

/** Fall back to a trial's own structured outcomes when no publication supplied the endpoint. */
export function matchingOutcomes(question: string, trial: AskEntityRecord) {
  const asked = new Set(words(question));
  return (trial.entity.outcomes ?? []).map(o => {
    const time = duration(question), landmark = duration(o.endpoint);
    const hits = endpointMatches(question, o.endpoint) && !(time && landmark && !sameDuration(time, landmark))
      ? words(o.endpoint).filter(w => asked.has(w)) : [];
    const text = trialOutcome(trial.entity.name, o, true);
    return { hits, text };
  }).filter(x => x.text && x.hits.length && (!asked.has("survival") || x.hits.includes("survival")))
    .sort((a, b) => b.hits.length - a.hits.length).slice(0, 3);
}

/** When only the trial's summary or outcome is being quoted, require a shared endpoint and
 * figure before carrying a paper's conflict. An arm-order note can itself contain no numbers. */
export function trialConflict(record: AskEntityRecord, text: string, checkRows = true) {
  const said = new Set(figuresOf(text));
  if (!said.size) return;
  const tokens = new Set(words(text));
  if (checkRows) for (const row of record.entity.reportedResults ?? []) {
    if (!("sourceConflict" in row) || !row.sourceConflict || !("endpoint" in row) || !row.endpoint || !words(row.endpoint).every(t => tokens.has(t))) continue;
    if (figuresOf(row.source?.text ?? "").some(f => said.has(f))) return row.sourceConflict.note;
  }
  return record.entity.caveats?.find(note =>
    /\b(?:abstract|arm order|order of (?:the )?arms|disagree\w*|conflict\w*)\b/i.test(note) &&
    figuresOf(note).some(f => said.has(f)));
}
