/** Read a requested endpoint from a trial report. Keep each arm, population and conflict on its own row.
 * Browser-safe: the paper JSON comes from the same loader as the trial, never the full result registry. */
import type { AskEntityRecord } from "./ask-compose";
import type { PaperResult } from "./paper-result";
import { figuresOf, trialOutcome } from "./ask";
import { asksForSafety, safetyFigures } from "./ask-safety";
import { tokenize } from "./semantic";

type Clinical = Extract<PaperResult, { kind: "observed-proportion" | "reported-percentage" | "median-time-to-event" | "landmark-rate" | "relative-effect" }>;

export function asksForTrialFigure(q: string): boolean {
  return asksForSafety(q) || /\b(?:how many|percentages?|proportions?|rates?|responded|evaluable|denominators?|survival|median|(?:hazard|risk|odds) ratio|p[- ]values?|ORR|PFS|OS|EFS|DFS|HR)\b/i.test(q);
}

// Normalise the language of the question, never the wording or figures shown to the reader.
function words(s: string): string[] {
  const text = s.replace(/\brespond(?:ed|s|ing)?\b/gi, "response").replace(/\bsub-study\b/gi, "substudy")
    .replace(/\bassign(?:ment|ed)?\b/gi, "assignment").replace(/\bORR\b/g, "objective response rate")
    .replace(/\bEFS\b/g, "event-free survival").replace(/\bDFS\b/g, "disease-free survival")
    .replace(/\bPFS\b/g, "progression-free survival").replace(/\bOS\b/g, "overall survival");
  return [...new Set(tokenize(text).filter(t => !/^(?:rate|patient|treatment|trial|study|group|people|arm|result|report|cancer|by)$/.test(t)))];
}

function duration(s: string) {
  const numbers = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const m = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ](year|month|week)s?\b/i.exec(s.toLowerCase());
  return m && { value: Number(m[1]) || numbers.indexOf(m[1]), unit: m[2] + "s" };
}

function formatResult(r: Clinical): string | undefined {
  let endpoint = r.endpoint;
  let values: string[];
  if (r.kind === "relative-effect") {
    if (!r.group || !r.referenceGroup || r.referenceGroup === "not-stated" || r.effectTime) return;
    const ci = r.confidenceInterval;
    const interval = ci?.levelPercent ? ` (${ci.levelPercent}% CI ${ci.lower} to ${ci.upper})` : "";
    values = [`${r.group} versus ${r.referenceGroup}, ${r.measure.replace("-", " ")} ${r.estimate}${interval}`];
  } else if (r.kind === "median-time-to-event") {
    values = r.groups.map(g => `${g.group}, median ${typeof g.median === "number" ? g.median + " " + r.unit : g.median.replace("-", " ")}${g.n !== undefined ? " (n = " + g.n + ")" : ""}`);
  } else if (r.kind === "landmark-rate") {
    if (r.landmark === "time-not-stated" || r.timeScale || r.groups.some(g => typeof g.percent !== "number")) return;
    endpoint += ` at ${r.landmark.value} ${r.landmark.unit}`;
    values = r.groups.map(g => `${g.group} ${g.percent}%${g.n !== undefined ? " (n = " + g.n + ")" : ""}`);
  } else {
    values = [];
    for (const g of r.groups) {
      const count = g.numerator !== undefined && g.denominator !== undefined ? `${g.numerator} of ${g.denominator}` : "";
      const percent = "percent" in g && g.percent !== undefined ? `${g.percent}%` : "";
      if (!count && !percent) return;
      const detail = count ? (percent ? ` (${percent})` : "") : g.denominator ? ` (n = ${g.denominator})` : "";
      values.push(`${g.group}, ${count || percent}${detail}`);
    }
  }
  const test = r.hypothesisTest;
  const p = test?.pValue === undefined ? "" : `, P ${test.relation === "less-than" ? "<" : test.relation === "greater-than" ? ">" : "="} ${test.pValue}`;
  return `${endpoint}: ${values.join(" versus ")}${p}.`;
}

export function trialFigures(question: string, reports: AskEntityRecord[], trialName = "") {
  const asked = new Set(words(question));
  for (const word of words(trialName)) asked.delete(word);
  const match = (s: string) => words(s).filter(w => asked.has(w));
  const time = duration(question);
  const followUp = /\bfollow[- ]?up\b/i.test(question);
  const first = /\b(?:first|initial|original) (?:report|analysis|publication)\b/i.test(question);
  if (asksForSafety(question)) {
    const choices = reports.map(report => {
      const title = report.entity.name;
      const cut = duration(title);
      const sameTime = time && cut?.value === time.value && cut.unit === time.unit;
      const rows = safetyFigures(question, report);
      const score = rows.reduce((total, r) => total + r.score, 0) + match(title).length;
      return { rows, score, sameTime, year: report.entity.year ?? 0 };
    }).filter(c => c.rows.length);
    choices.sort((a, b) => Number(!!b.sameTime) - Number(!!a.sameTime) ||
      (first && a.year && b.year ? a.year - b.year : 0) || b.score - a.score || b.year - a.year);
    return choices[0]?.rows ?? [];
  }
  const multi = /\b(?:and|or|both)\b/i.test(question);
  const ratio = /\b(hazard|odds|risk|rate) ratio\b/i.exec(question)?.[1].toLowerCase() ?? (/\bHR\b/.test(question) ? "hazard" : undefined);
  const candidates = reports.flatMap(report => {
    const e = report.entity;
    const titleTime = duration(e.name);
    const sameTime = time && titleTime?.value === time.value && titleTime.unit === time.unit;
    if (time && followUp && !sameTime) return [];
    const rows: readonly PaperResult[] = e.reportedResults ?? [];
    return rows.flatMap(r => {
      if (r.kind !== "observed-proportion" && r.kind !== "reported-percentage" && r.kind !== "median-time-to-event" && r.kind !== "landmark-rate" && r.kind !== "relative-effect") return [];
      if (r.kind === "relative-effect" ? !ratio || r.measure !== ratio + "-ratio" : !!ratio) return [];
      if (asked.has("median") && !multi && r.kind !== "median-time-to-event") return [];
      if (r.kind === "landmark-rate" && time && !followUp && (r.landmark === "time-not-stated" || r.landmark.value !== time.value || r.landmark.unit !== time.unit)) return [];
      const groups = r.kind === "relative-effect" ? [r.group, r.referenceGroup] : r.groups.map(g => g.group);
      const hits = match(r.endpoint);
      if (!hits.length) return [];
      if (asked.has("survival") && !hits.includes("survival") && !multi) return [];
      if (asked.has("response") && !hits.includes("response")) return [];
      const text = formatResult(r);
      if (!text) return [];
      const context = match([r.population, r.analysisSet, ...groups].join(" "));
      // Endpoint words outweigh setting and arm names shared across the report.
      let score = hits.length * 4 + context.length;
      if (r.analysis === "primary" || r.analysis === "co-primary") score++;
      if (r.subgroup) score -= 6;
      if (r.kind === "median-time-to-event" && asked.has("median")) score += 5;
      if (r.kind === "landmark-rate" && time && !followUp) score += 5;
      if (r.kind === "reported-percentage" && /\b(?:percentage|percent|rates?|responded)\b/i.test(question)) score += 6;
      if (r.kind === "observed-proportion" && /\bhow many\b/i.test(question)) score += 2;
      return [{ report, row: r, text, hits, context, score }];
    });
  });
  candidates.sort((a, b) => {
    const years = (a.report.entity.year ?? 0) - (b.report.entity.year ?? 0);
    return (first && a.report.entity.year && b.report.entity.year ? years : 0) || b.score - a.score || -years;
  });
  const best = candidates[0];
  if (!best) return [];
  // A second endpoint or response criterion must answer an additional word in the question.
  const second = multi && candidates.find(c =>
    c.report === best.report && c.hits.length >= 2 &&
    c.hits.some(w => !best.hits.includes(w) && !best.context.includes(w)) && c.score >= best.score * 0.6);
  return second ? [best, second] : [best];
}

/** Fall back to a trial's own structured outcomes when no publication supplied the endpoint. */
export function matchingOutcomes(question: string, trial: AskEntityRecord) {
  const asked = new Set(words(question));
  return (trial.entity.outcomes ?? []).map(o => {
    const hits = words(o.endpoint).filter(w => asked.has(w));
    const text = trialOutcome(trial.entity.name, o, true);
    return { hits, text };
  }).filter(x => x.text && x.hits.length && (!asked.has("survival") || x.hits.includes("survival")))
    .sort((a, b) => b.hits.length - a.hits.length).slice(0, 2);
}

/** When only the trial's summary or outcome is being quoted, require a shared endpoint and
 * figure before carrying a paper's conflict. An arm-order note can itself contain no numbers. */
export function trialConflict(record: AskEntityRecord, text: string, checkRows = true) {
  const said = new Set(figuresOf(text));
  if (!said.size) return;
  const tokens = new Set(words(text));
  if (checkRows) for (const row of record.entity.reportedResults ?? []) {
    if (!row.sourceConflict || !row.endpoint || !words(row.endpoint).every(t => tokens.has(t))) continue;
    if (figuresOf(row.source?.text ?? "").some(f => said.has(f))) return row.sourceConflict.note;
  }
  return record.entity.caveats?.find(note =>
    /\b(?:abstract|arm order|order of (?:the )?arms|disagree\w*|conflict\w*)\b/i.test(note) &&
    figuresOf(note).some(f => said.has(f)));
}
