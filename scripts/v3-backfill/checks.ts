/** The hard gate. An entry that fails is dropped and counted, never repaired. Node only (jsdom reads the JATS XML). */
import { JSDOM } from "jsdom";
import type { PaperResultsV3 } from "../../src/lib/paper-result-v3";
import { BaselineEntrySchema, FieldEntrySchema, fieldValue, groupBy, isEmpty, type BackfillEntry } from "../../src/lib/v3-backfill";

export const norm = (s: string) => s.replace(/\s+/g, " ").trim();
type Cell = { text: string; name: string; marks: string[]; raw: string; indented: boolean; column: number; span: number };
/** A footnote letter or symbol, never an ordinal ("1st") or a unit ("m2"). */
const FOOTNOTE = /^(?!(st|nd|rd|th)$)([a-z]|[*†‡§¶#‖])([, ]{0,2}([a-z]|[*†‡§¶#‖]))*$/;
/** A label without its footnote marks, which plain text would fuse into the last word. */
function unmarked(cell: Element) {
  const copy = cell.cloneNode(true) as Element;
  for (const mark of copy.querySelectorAll('sup, xref[ref-type="table-fn"]')) if (FOOTNOTE.test((mark.textContent ?? "").trim())) mark.remove();
  // A raised power of ten is part of the number: printed flat, 10³ reads as one hundred and three.
  for (const up of copy.querySelectorAll("sup"))
    if (/^[−–-]?\d+$/.test((up.textContent ?? "").trim()) && !up.querySelector("xref") && /(?<![\d.,])10$/.test(up.previousSibling?.textContent ?? "")) up.prepend("^");
  return norm(copy.textContent ?? "");
}
/** `head[column]` lists that column's header cells, top down. */
type Table = { label: string; head: string[][]; rows: Cell[][]; short: string[]; left: string[]; sized: { mark: string; sizes: number[] }[]; preSurgery: boolean };
/** A table note saying its row was counted on fewer patients than the column header. */
const SHORT_NOTE = /\bexcludes? (\d+|\w+) (\w+ )?patients\b|\bmissing (\d+|one|two|three|four|five|six|seven|eight|nine|ten) values\b/i;
/** A note saying a counted patient was left out of the rows it marks. */
const LEFT_OUT = /\bpatients?\b.{0,120}\b(was|were) (not included|excluded)\b/i;
/** The footnote marks printed on a label: superscripts, table-note links and trailing symbols. */
const marksOn = (cell: Element) => [...[...cell.querySelectorAll('sup, xref[ref-type="table-fn"]')].map(m => (m.textContent ?? "").trim()),
  (cell.textContent ?? "").trim().match(/[*†‡§¶#‖]+$/)?.[0] ?? ""].filter(Boolean);
type Float = { label: string; text: string };
export type Article = { type: string; text: string; tables: Table[]; floats?: Float[]; years: number[]; published?: number };

/** Lay cells on the printed grid, so a header is matched to a value by column, spans included. */
function grid(trs: Element[]) {
  const taken: boolean[][] = [];
  return trs.map((tr, y) => {
    let column = 0;
    return [...tr.children].map(c => {
      while (taken[y]?.[column]) column++;
      const span = Number(c.getAttribute("colspan") ?? 1), down = Number(c.getAttribute("rowspan") ?? 1);
      for (let r = y; r < y + down; r++) for (let x = column; x < column + span; x++) (taken[r] ??= [])[x] = true;
      const raw = c.textContent ?? "";
      const cell = { text: norm(raw), name: unmarked(c), marks: marksOn(c), raw, column, span, indented: /^[ \u00a0\u2002\u2003\u2009]+\S/.test(raw) ||
        /padding-left|text-indent/.test(c.getAttribute("style") ?? "") };
      column += span;
      return cell;
    });
  });
}

export function parseArticle(xml: string): Article {
  const { window } = new JSDOM(xml.replace(/<!DOCTYPE[^>]*>/, ""), { contentType: "application/xml" });
  const doc = window.document;
  const all = (sel: string, at: ParentNode = doc) => [...at.querySelectorAll(sel)];
  const tables = all("table-wrap").map(w => {
    const trs = all("tr", w), heads = trs.filter(tr => tr.closest("thead")).length || 1;
    const cells = grid(trs);
    // The one label in a table that starts with a line break, between indented siblings, lost only its indent space.
    const broken = cells.slice(heads).filter(r => /^\n\S/.test(r[0]?.raw ?? ""));
    if (broken.length === 1) {
      const i = cells.indexOf(broken[0]);
      if (cells[i - 1]?.[0]?.indented && cells[i + 1]?.[0]?.indented && cells[i].slice(1).some(c => c.text)) cells[i][0].indented = true;
    }
    const width = Math.max(0, ...cells.flat().map(c => c.column + c.span));
    const head = Array.from({ length: width }, (_, x) => cells.slice(0, heads)
      .flatMap(row => row.filter(c => c.column <= x && x < c.column + c.span).map(c => c.text).filter(Boolean)));
    return { label: norm(w.querySelector("label")?.textContent ?? w.getAttribute("id") ?? ""), head, rows: cells.slice(heads),
      short: all("table-wrap-foot fn", w).filter(n => SHORT_NOTE.test(n.textContent ?? ""))
        .map(n => (n.querySelector("label")?.textContent ?? "").trim()).filter(Boolean),
      left: all("table-wrap-foot p, table-wrap-foot fn", w).filter(n => LEFT_OUT.test(n.textContent ?? ""))
        .map(n => (n.querySelector("label, sup")?.textContent ?? "").trim()).filter(Boolean),
      sized: all("table-wrap-foot p, table-wrap-foot fn", w).flatMap(n => {
        const mark = (n.querySelector("label, sup")?.textContent ?? "").trim(), text = norm(n.textContent ?? "");
        const sizes = /\b(arm|group)\b/i.test(text) ? [...text.matchAll(/\bn\s*=\s*([\d,]+)/gi)].map(m => Number(m[1].replace(/,/g, ""))) : [];
        return mark && sizes.length ? [{ mark, sizes }] : [];
      }),
      preSurgery: all("table-wrap-foot", w).some(n => /random(ly|i[sz]ed).{0,60}\bbefore surgery\b/i.test(n.textContent ?? "")) };
  });
  // A caption or footnote speaks for its own table or figure.
  const floats = all("table-wrap, fig").map(w => ({ label: norm(w.querySelector("label")?.textContent ?? ""),
    text: all("caption, table-wrap-foot", w).map(x => norm(x.textContent ?? "")).join(" ") }));
  const text = norm(doc.documentElement.textContent ?? "");
  const spaced: string[] = [];
  const walk = (n: Node) => n.nodeType === 3 ? void spaced.push(n.textContent ?? "") : n.childNodes.forEach(walk);
  walk(doc.documentElement);
  // Years the paper gives for when patients were seen: the study window starts at the earliest.
  const years = text.split(/(?<=\.)\s+/).filter(s => /enrol|recruit|randomi[sz]|diagnos|treated|between/i.test(s))
    .flatMap(s => [...s.matchAll(/\b(19[6-9]\d|20[0-4]\d)\b/g)].map(m => Number(m[1])));
  const published = Number(doc.querySelector("article-meta pub-date year")?.textContent) || undefined;
  const type = doc.documentElement.getAttribute("article-type") ?? "";
  window.close(); // Thousands of papers are read in one process.
  return { type, text: text + "\n" + norm(spaced.join(" ")), tables, floats, years, published };
}

const STOP = new Set("group arm with plus and the of patients alone a b n no".split(" "));
const tokens = (s: string) => new Set(s.toLowerCase().replace(/\(?\bn\s*=\s*[\d,]+\)?/g, " ").replace(/\barm [a-z]\b/g, " ")
  .split(/[^a-z0-9]+/).filter(t => t && !STOP.has(t)));
const within = (a: Set<string>, b: Set<string>) => a.size > 0 && [...a].every(t => b.has(t));
/** The one arm a column header names: an exact set of words, else the only arm containing it or contained in it. */
export function headerArm(header: string, arms: string[]) {
  const h = tokens(header);
  const exact = arms.filter(a => within(tokens(a), h) && within(h, tokens(a)));
  const near = exact.length ? exact : arms.filter(a => within(h, tokens(a)) || within(tokens(a), h));
  // Two labels with the same words ("with" for "plus") are one arm.
  return near.length && near.every(a => sameArm(a, near[0])) ? near[0] : undefined;
}
const sameArm = (a: string, b: string) => within(tokens(a), tokens(b)) && within(tokens(b), tokens(a));
export const headerN = (header = "") => {
  const m = header.match(/(?:\b[nN]|N)\s*=\s*([\d,]+)/);
  return m ? Number(m[1].replace(/,/g, "")) : undefined;
};

const MONTHS = { days: 1 / 30.44, weeks: 7 / 30.44, months: 1, years: 12 } as const;
const months = (value: number, unit: string) => value * (MONTHS[(unit.toLowerCase().replace(/s?$/, "s")) as keyof typeof MONTHS] ?? NaN);
/** Follow-up must sit inside its own printed range and be possible inside the study window. */
export function followUpProblem(value: { time: { value: number; scale: string } }, quote: string, a: Pick<Article, "years" | "published">) {
  const time = months(value.time.value, value.time.scale);
  if (Number.isNaN(time)) return "follow-up unit";
  if (!new RegExp(`(?<![\\d.])${value.time.value}(?![\\d]|\\.\\d)`).test(quote)) return "follow-up number not in quote";
  const r = quote.match(/range[^\d]{0,12}?([\d.]+)\s*(days?|weeks?|months?|years?)?\s*(?:to|-|–|—)\s*[<>≥≤]?\s*([\d.]+)\s*(days?|weeks?|months?|years?)?/i);
  if (r) {
    const unit = r[4] ?? r[2] ?? value.time.scale;
    if (time < months(Number(r[1]), r[2] ?? unit) - 0.5 || time > months(Number(r[3]), unit) + 0.5) return "follow-up outside its range";
  }
  if (a.years.length && a.published && time > (a.published - Math.min(...a.years) + 1) * 12) return "follow-up longer than the study";
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !["the", "of", "to", "in", "and", "at", "rate", "time"].includes(w));
/** Whether a sentence says which analysis it is about. */
function namesAnalysis(quote: string, endpoint: { label: string; code?: string } | undefined) {
  const q = quote.toLowerCase(), label = endpoint?.label.toLowerCase() ?? "";
  if (/\ball (\w+ )?analys[ei]s\b/.test(q)) return true;
  if (/safety|adverse|toxicit/.test(q) && /adverse|toxicit|safety|event/.test(label)) return true;
  if (/efficacy/.test(q) && !/adverse|toxicit|safety/.test(label)) return true;
  if (/surviv/.test(q) && /surviv/.test(label)) return true;
  const own = words(label), said = new Set(words(q));
  return (own.length > 0 && own.every(w => said.has(w))) || (!!endpoint?.code && said.has(endpoint.code.replace(/-/g, "")));
}

const QUOTE_MUST: Record<string, RegExp> = {
  prespecified: /pre-?specified|pre-?planned|\bplanned\b/i, stratificationFactor: /stratif/i,
  "timing.formedAt": /randomi|stratif/i, multiplicity: /multiplicity|multiple (comparison|testing)|hierarch|bonferroni|alpha/i,
};

/** A stratum or filtered cut: its cohort id or population name extends another one in the same paper. */
function partOfAnother(a: PaperResultsV3["analyses"][string], d: PaperResultsV3) {
  const name = (x: typeof a) => x.population ? d.populations[x.population].label : undefined;
  const own = name(a);
  return Object.values(d.analyses).some(o => (a.cohort && o.cohort && a.cohort.startsWith(o.cohort + "-")) ||
    (own && name(o) && own.startsWith(name(o) + ", ")));
}

const RESPONDERS = /duration of (\w+ )*response|time to (\w+ )*response|responders|with (a )?response\b/i;
const EFFICACY_SET = /\befficacy[- ](evaluable|population|analysis set)\b/i;
/** "P values for multiple comparisons were adjusted by X" does not say which comparisons. */
const WHICHEVER_COMPARISONS = /^(all )?p[ -]values? for multiple comparisons\b/i;
/** The paper calling itself a planned analysis does not show that each cut inside one of its strata was planned. */
const PLANNED_STUDY = /\b(this|the present) (study|analysis|report) (was|is) (a |the )pre-?(planned|specified)\b/i;
/** Whether the sentence that carries the date is about follow-up or efficacy alone, so its date is not shown to reach harms. */
function datedForEfficacy(quote: string, date: string) {
  const dated = quote.split(/(?<=\.)\s+(?=[A-Z])/).filter(s => s.includes(date.slice(0, 4)));
  // A cut given for the efficacy set is not the harms', even when the sentence calls it a cut-off.
  if (!ALL_ANALYSES.test(quote) && dated.length > 0 && dated.every(s => EFFICACY_SET.test(s) && !/safety|adverse|toxic/i.test(s))) return true;
  return !ALL_ANALYSES.test(quote) && dated.length > 0 && dated.every(s => !/safety|adverse|toxic|cut-?off|(data|database)[ -]lock/i.test(s) &&
    /follow-?up|efficacy|surviv|response|\b[OP]FS\b|\bOS\b/i.test(s));
}

/** Endpoints measured only in those who responded. */
const RESPONDER_ONLY = /\b(duration of|time to) (\w+ )*response\b/i;
const SAYS_RESPONDERS = /\b(responders|responded|DOR|DoR|TTR)\b|\b(duration of|time to) (\w+ )*response\b|\bwith (an? )?(\w+ )?response\b/i;
/** The words that name an analysis set, so the sentence that names it can be told from the sentences around it. */
const SET_WORDS = /intention[ -]to[ -]treat|\b(m?ITT|EE)\b|evaluable|per[ -]protocol|analysis set|safety population/i;
/** A clock that restarts at every dose is not the start of treatment. */
const EACH_DOSE = /\b(post|after|following)[- ]((each|every) (\w+ )?(dose|administration|injection|infusion|vaccination)|(\w+ ){0,2}?\w*(vac|vaccine) (administration|dose|injection))/i;
/** Table 1 rows that count what happened after randomisation. */
const OUTCOME_ROW = /\b(relapse|recurrence|death)s? events?\b|\breasons? for [\w -]*discontinuation\b|\bat study closure\b/i;

const SAFETY = /adverse|toxicit|safety|\bAEs?\b|neutropenia|discontinuation|dose (reduction|interruption)/i;

const PATIENT_REPORTED = /quality[ -]of[ -]life|\bQoL\b|\bHRQ[oO]L\b|QLQ|patient[ -]reported/i;
const SOME_PATIENTS = /\b(patients|participants|cohorts?|populations?|among|sub-?(group|set)s?)\b/i;
const PROFILE = /\b(safety|tolerability)([\/ ](and )?(safety|tolerability))? profile\b/i;
/** The paper's own result rows, which say what part of its cohort each result is about. */
export type PaperRow = { id?: string; endpointType?: string; groupBasis?: string; analysis?: string; source?: { location?: string };
  subgroup?: { definition?: string; containedIn?: string; formedAt?: string; prespecified?: boolean } };
const SUBSET = /sub-?(group|set)|post[ -]hoc/i;
const ALL_ANALYSES = /\ball (\w+ )?analys[ei]s\b/i;
/** A median given for one round of a repeated schedule is not the follow-up of the other rounds. */
const ONE_ROUND = /\bafter (the (second|third|fourth|fifth|final|last)|each of)\b.{0,60}\b(round|screening|course)s?\b/i;
/** A sentence that plans subgroups for one survival endpoint does not plan them for the other. */
const PFS = /progression[ -]free|\bPFS\b/i, OS = /overall survival|\bOS\b/;
/** Where an analysis sits: inside a wider group, or reported as a subset of the randomised one, and where it is printed. */
function scopeOf(id: string, d: PaperResultsV3, paper: PaperRow[]) {
  const analysis = d.analyses[id];
  const cohortOf = (r: { analysis?: string }) => r.analysis ? d.analyses[r.analysis]?.cohort : undefined;
  const results = Object.values(d.results ?? {}) as { id?: string; analysis?: string }[];
  const byId = new Map(paper.map(r => [r.id, r]));
  const own = results.filter(r => r.analysis === id).map(r => byId.get(r.id)).filter(r => r !== undefined);
  const within = own.filter(r => r.subgroup?.containedIn);
  const label = analysis.population ? d.populations[analysis.population]?.label ?? "" : "";
  return {
    stratum: within.length > 0,
    // A claim across the levels of a marker is read off those with a result for it, not off the whole cohort.
    markerClaim: analysis.scale === "effect-modification" && analysis.analysisSet === "evaluable",
    // A population the paper itself labels intention-to-treat keeps the value.
    subset: !/\bITT\b|intention[ -]to[ -]treat/i.test(label) && (SUBSET.test(label) || (!!analysis.cohort && results.some(r => cohortOf(r) === analysis.cohort &&
      SUBSET.test(byId.get(r.id)?.subgroup?.definition ?? "")))),
    names: (quote: string) => {
      const said = new Set(words(quote));
      return ALL_ANALYSES.test(quote) || within.some(r => words(r.subgroup!.definition ?? "").every(w => said.has(w)));
    },
    // Unplanned groups formed after randomisation, or a post hoc count in one group, are not an intention-to-treat analysis.
    postHoc: own.some(r => (r.subgroup?.formedAt === "after-randomization" && r.subgroup.prespecified === false) ||
      (r.analysis === "post-hoc" && r.groupBasis === "single-group")),
    // Every paper row behind it is a level inside a wider group.
    level: own.length > 0 && within.length === own.length,
    locations: own.map(r => r.source?.location ?? "").filter(Boolean),
  };
}

type Row = { supersedes?: string; analysis?: string; family?: string; kind?: string; statistic?: string; test?: unknown; groups?: { test?: unknown }[]; estimates?: { test?: unknown }[] };
const rows = (d: PaperResultsV3, analysis?: string, family?: string) => (Object.values(d.results ?? {}) as Row[])
  .filter(r => (analysis !== undefined && r.analysis === analysis) || (family !== undefined && r.family === family));
const tested = (r: Row) => (r.kind !== undefined && r.kind !== "estimate") || r.test !== undefined ||
  [...(r.groups ?? []), ...(r.estimates ?? [])].some(g => g.test !== undefined);

const printsP = (r: Row) => /"p(Value)?":/.test(JSON.stringify([r.test, r.groups, r.estimates]));

/** Clocks and cuts of a part of the cohort, which the cohort's own median follow-up does not describe. */
const PART = /\blandmark\b|\bby stage\b|^week \d+$|^stage [0IV]+[ABC]?$/i;
const COMPLETION = /^complet(ed|ion of)\b|\boff-protocol\b/i;

/** The wider "A or B" group a measured subgroup is one half of, when the paper has one. */
function halfOfAnother(id: string, d: PaperResultsV3) {
  const own = (Object.values(d.results ?? {}) as { analysis?: string; reportedSubgroup?: { definition?: string; basis?: string } }[])
    .filter(r => r.analysis === id);
  const pop = d.analyses[id].population;
  return d.analyses[id].arms.length === 1 && own.length > 0 && own.every(r => {
    const definition = r.reportedSubgroup?.definition ?? "", part = words(definition).filter(w => w !== "other"), last = part.at(-1);
    return r.reportedSubgroup?.basis === "measured-characteristic" && !!last && !/\bor\b/i.test(definition) &&
      Object.entries(d.populations).some(([key, p]) => {
        const said = new Set(words(p.label));
        return key !== pop && part.every(w => said.has(w)) && new RegExp(`\\b(${last} or|or ${last})\\b`, "i").test(p.label);
      });
  });
}

/** Whether an analysis compares measured levels that together cover fewer patients than its cohort, some having no value. */
function knownValuesOnly(id: string, d: PaperResultsV3) {
  const analysis = d.analyses[id];
  if (analysis.arms.length < 2 || !analysis.arms.every(k => d.groups[k].basis === "measured-characteristic")) return false;
  const results = Object.values(d.results ?? {}) as { population?: string; n?: number; reportedSubgroup?: { definition?: string; parent?: { id?: string } } }[];
  const most = (of: typeof results) => Math.max(0, ...of.map(r => r.n ?? 0));
  const sizes = analysis.arms.map(k => most(results.filter(r => r.reportedSubgroup?.definition === d.groups[k].label && r.reportedSubgroup.parent?.id === analysis.population)));
  return sizes.every(Boolean) && sizes.reduce((a, b) => a + b, 0) < most(results.filter(r => r.population === analysis.population && !r.reportedSubgroup));
}

/** The one level all of an analysis's results are about, when only the results say so: the analysis carries the whole
 * cohort's population and no paper row linked to it is labelled. */
function unlabelledLevel(id: string, d: PaperResultsV3, paper: PaperRow[]) {
  const results = Object.values(d.results ?? {}) as { id?: string; analysis?: string; population?: string; reportedSubgroup?: { definition?: string } }[];
  const own = results.filter(r => r.analysis === id), pop = d.analyses[id].population;
  const [level, ...others] = new Set(own.map(r => r.reportedSubgroup?.definition));
  const ids = new Set(own.map(r => r.id).filter(Boolean));
  if (!level || others.length || paper.some(r => r.id && ids.has(r.id) && r.subgroup)) return;
  return own.every(r => r.population === pop) && results.some(r => r.population === pop && !r.reportedSubgroup) ? level : undefined;
}

const sentencesOf = (quote: string) => quote.split(/(?<=\.)\s+(?=[A-Z])/);
const PLANNED = /pre-?specified|pre-?planned|\bplanned\b/i;
/** What a plan has to speak of before it is a subgroup's: "met prespecified criteria" or "only OS was prespecified" do not. */
const OF_SUBGROUPS = /sub-?group|sub-?set|sub-?population|stratif|forest|interaction|biomarker|correlative|according to|\banaly(sis|ses|[sz]ed)( (was|were))?( (done|performed|conducted))? (of|by|in(?! accordance)|across)\b/i;
const PATHOLOGY = /patholog\w* (complete )?(response|remission)|\bpCR\b/i;
const MONTH = "(?:January|February|March|April|May|June|July|August|September|October|November|December)\\b";
/** A few words of one sentence that do not run into a calendar date: "From January 2012 ... diagnosed" sets no clock. */
const GAP = `(?: (?!${MONTH})[^ .;]+){0,8}? ?[^ .;]*?`;
const ORIGIN_WORDS = { surgery: "(?:surg|resection|operation|\\w+ectomy|transplant)", diagnosis: "diagnos" };
/** Whether a sentence starts a clock at surgery or diagnosis, not merely mentions when something was looked at. */
function startsClock(quote: string, origin: keyof typeof ORIGIN_WORDS) {
  const q = norm(quote), o = `\\b\\w*${ORIGIN_WORDS[origin]}`;
  const said = [`\\b(from|since)\\b${GAP}${o}`,
    `\\b(starting|started|begin\\w*|began|counted|computed|calculated|measured|defined|monitored|timed) (at|on|after|with|upon)\\b${GAP}${o}`,
    `\\b(time|interval|months?|years?|days?|weeks?|survival|follow-?up|within|during) (after|following|of|post[- ])${GAP}${o}`,
    `${o}\\w*(?: [^ .;]+){0,6}? (to|until|through|and) `,
    `\\b(date of|starting point|index date|time zero)\\b${GAP}${o}`,
    "\\bpost-?(surg|operat)[^.;]{0,60}\\b(at|within|after) \\d+ ?(days?|weeks?|months?|years?)\\b",
  ].some(p => new RegExp(p, "i").test(q));
  // "First diagnosed cases from 2012" is who was counted; a diagnosis clock also speaks of time.
  return said && (origin !== "diagnosis" || /\btime\b|surviv|interval|follow|measured|calculat|computed|defined|duration|starting point|person-years|\b[A-Z]?[DPOER]FS\b|\bOS\b|within/i.test(q));
}
/** A sentence about the software used says "all analyses" of the software, not of the data's date. */
const SOFTWARE = /\bSPSS\b|\bSAS\b|\bStata\b|\bsoftware\b|\bR \(?(version|statistical|Foundation)|two-sided/i;

/** Why a quoted value cannot belong to the kind of endpoint it sits on. */
export function kindMisfit(e: { field: string; value: unknown; quote: string }, endpoint: { label: string; code?: string } | undefined) {
  const label = endpoint?.label ?? "", q = e.quote.replace(/\p{Pd}/gu, "-");
  const harm = !!endpoint?.code?.startsWith("adverse") || SAFETY.test(label) ||
    /treatment[- ](related|emergent)|immune-related|dose (modif|reduc|interrupt)|discontinu|death|mortality|toxic|dose-limiting|\bgrade\b|serious (adverse )?events/i.test(label);
  if (e.field === "followUp") {
    // "Median PFS was 1.6 years" is a survival time.
    if (!/follow(ed)?[\s-]?up|\bfollowed\b|\bFU\b|observation (period|time)|cut-?off|data ?base lock|time on study/i.test(q)) return "quote does not speak of follow-up";
    if (PATHOLOGY.test(label) && !/surviv|-free|recurr|duration/i.test(label)) return "a pathology readout is not followed up";
  }
  if (e.field === "analysisSet") {
    // "Safety and efficacy were analysed in all treated patients" names the treated set, not a safety set.
    if (e.value === "safety" && endpoint && !harm && (/safety and efficacy|efficacy and safety/i.test(q) ||
        !/safety[- ](evaluable )?(analysis|analyses|set|population)/i.test(q))) return "safety set on an efficacy endpoint";
    if (e.value === "intention-to-treat" && !/inten\w*[- ]to[- ]treat|\bm?ITT\b|random|full[- ]analysis/i.test(q)) return "quote does not say intention-to-treat";
  }
  if (e.field === "timeOrigin") {
    if (harm && /\btime (from [^.]* )?to\b/i.test(q) && !/time to|onset|duration|-free|incidence rate|exposure-adjusted|discontinu|death|mortality/i.test(label))
      return "a time-to-event definition on an adverse-event proportion";
    if (e.value === "start-of-treatment" && /after the second (\w+ )?(infusion|dose|injection)/i.test(q)) return "clock restarts at each dose";
  }
  if (e.field === "prespecified" && e.value === true && /planned[^.]*\(post[ -]hoc\)/i.test(q)) return "the paper also calls it post hoc";
}

/** Why a quoted value is a general sentence stretched over something it does not cover, or a date taken for a clock. */
function stretched(entry: unknown, d: PaperResultsV3, paper: PaperRow[]) {
  const e = entry as { target: string; id: string; field: string; value: unknown; basis: string; quote: string }, id = e.id;
  if (e.basis !== "quoted") return;
  const q = e.quote, sentences = sentencesOf(q);
  const subject = e.target === "analysis" ? d.analyses[id]?.endpoint : undefined;
  const misfit = kindMisfit(e, subject ? d.endpoints[subject] : undefined);
  if (misfit) return misfit;
  if (e.target === "subgroupFamily") {
    const family = d.subgroupFamilies[id], analysis = family.analysis ? d.analyses[family.analysis] : undefined;
    const endpoint = analysis?.endpoint ? d.endpoints[analysis.endpoint].label : "";
    if (e.field === "prespecified" && e.value === true) {
      // A modifier that calls itself prespecified is the paper's own planned set.
      if (!PLANNED.test(family.modifier) && !sentences.some(s => PLANNED.test(s) && OF_SUBGROUPS.test(s))) return "plan does not speak of subgroups";
      if (/surviv|progression|recurr|relapse/i.test(endpoint) && /\bresponse\b|\bORR\b/i.test(q) &&
          !/surviv|progression|recurr|outcome|efficacy|\b[OPDE]FS\b|\bOS\b/i.test(q)) return "planned for response, not survival";
    }
    // "We also adjusted P values ... maximum Harrell C" corrects the search for a cut-off, not a comparison made with it.
    if (e.field === "multiplicity" && /\bcut-?points?\b|\bHarrell\b/i.test(q)) return "multiplicity of a cut-off search";
    // Randomisation makes the arms; "randomisation between A and B" does not say a characteristic came first.
    if (e.field === "timing.formedAt" && e.value === "before-randomization" && /randomi[sz]ation between|\d ?: ?\d randomi/i.test(q) &&
        !/stratif|before randomi|prior to randomi/i.test(q)) return "the groups are the randomisation itself";
    if (e.field === "timing.formedAt" && e.value === "after-randomization" && /post[ -]hoc/i.test(q) &&
        !/after randomi|post-?randomi|on[ -]treatment|during|respon/i.test(q)) return "a post hoc analysis is not when the groups formed";
    return;
  }
  const analysis = d.analyses[id];
  const endpoint = analysis.endpoint ? d.endpoints[analysis.endpoint] : undefined, label = endpoint?.label ?? "";
  const population = analysis.population ? d.populations[analysis.population].label : "";
  const results = (Object.values(d.results ?? {}) as { id?: string; analysis?: string; reportedSubgroup?: { definition?: string } }[]).filter(r => r.analysis === id);
  const ids = new Set(results.map(r => r.id));
  const subgroups = [...results.map(r => r.reportedSubgroup?.definition), ...paper.filter(r => ids.has(r.id)).map(r => r.subgroup?.definition)].filter(s => s !== undefined);
  if (e.field === "timeOrigin") {
    // Pathology is read at one operation; nothing is timed to it.
    if (PATHOLOGY.test(label) && !/surviv|time to|-free|recurr|duration/i.test(label)) return "a pathology readout has no clock";
    if ((e.value === "surgery" || e.value === "diagnosis") && !startsClock(q, e.value)) return "no clock starts there";
  }
  if (e.field === "analysisSet" && typeof e.value === "string" && e.value.endsWith("intention-to-treat") && subgroups.length) {
    if (/intent\w*.to.treat\)?,[^.]*\bpopulations\b/i.test(q)) return "one of a list of populations";
    if (subgroups.some(s => /respon|\bpCR\b/i.test(s))) return "responders are not intention-to-treat";
  }
  if (e.field === "dataCut") {
    const harm = analysis.analysisSet === "safety" || !!endpoint?.code?.startsWith("adverse") || SAFETY.test(label);
    const dated = sentences.filter(s => s.includes(String(e.value).slice(0, 4))), all = sentences.filter(s => ALL_ANALYSES.test(s));
    // "At data cut-off, 436 patients had been randomly assigned" dates the enrolment, not the harms.
    if (harm && dated.length && dated.every(s => /random/i.test(s) && !/safety|adverse|toxic|treated|received/i.test(s))) return "date of the randomised count on a safety analysis";
    if (harm && all.length && all.every(s => SOFTWARE.test(s) && !/cut-?off|data[ -]?(cut|base lock)/i.test(s)) && !/safety|adverse|toxic/i.test(q)) return "all analyses of the software";
  }
  if (["followUp", "dataCut", "maturity"].includes(e.field) && /\bcombined median\b|\bcohorts [A-Z]\s*[–-]\s*[A-Z]\b/.test(q) &&
      new Set(population.match(/\bcohort [A-Z0-9]\b/g)).size === 1) return "several cohorts together on one of them";
}

/** Why a field entry is dropped, or undefined. */
function fieldProblem(raw: unknown, d: PaperResultsV3, a: Article, paper: PaperRow[]) {
  const parsed = FieldEntrySchema.safeParse(raw);
  if (!parsed.success) return "shape";
  const e = parsed.data;
  const registry: Record<string, object> = e.target === "analysis" ? d.analyses : d.subgroupFamilies;
  if (!Object.hasOwn(registry, e.id)) return "unknown id";
  if (!fieldValue(e)?.success) return "field or value not allowed";
  if ((e.target === "analysis" ? d.inventory?.analyses : d.inventory?.families)?.includes(e.id)) return "reviewed by an inventory";
  const held = e.field.split(".").reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], registry[e.id]);
  if (!isEmpty(held)) return "would overwrite";
  if (!a.text.includes(norm(e.quote))) return "quote not in XML";
  // The cohort's median follow-up and event count are not one level's, however the value was read.
  if (e.target === "analysis" && ["followUp", "maturity"].includes(e.field) && !ALL_ANALYSES.test(e.quote)) {
    const level = unlabelledLevel(e.id, d, paper), said = new Set(words(e.quote));
    if (level && !words(level).every(w => said.has(w))) return "cohort value on a level's rows";
  }
  if (e.basis !== "quoted") return;
  if (e.target === "analysis") {
    const analysis = d.analyses[e.id];
    // A general intention-to-treat sentence does not reach a subset: responders only, or those with measurable disease.
    if (e.field === "analysisSet" && e.value === "intention-to-treat") {
      const label = (analysis.endpoint ? d.endpoints[analysis.endpoint].label : "") + " " +
        (analysis.population ? d.populations[analysis.population].label : "");
      if (RESPONDERS.test(label)) return "responders are not intention-to-treat";
      if (/response|measurable/i.test(label) && !/respon|measurable/i.test(e.quote)) return "quote does not reach a response analysis";
    }
    const sentences = e.quote.split(/(?<=\.)\s+(?=[A-Z])/), naming = sentences.filter(s => SET_WORDS.test(s));
    if (e.field === "analysisSet" && !ALL_ANALYSES.test(e.quote)) {
      const endpoint = analysis.endpoint ? d.endpoints[analysis.endpoint] : undefined;
      // A general efficacy or evaluable sentence does not reach duration of, or time to, response.
      if (RESPONDER_ONLY.test(endpoint?.label ?? "") && !(naming.length ? naming : [e.quote]).some(s => SAYS_RESPONDERS.test(s)))
        return "quote does not reach a responder-only analysis";
      // "For evaluable patients, the response rate was ..." does not make a later sentence's analysis evaluable.
      if (e.value === "evaluable" && sentences.length > 1 && naming.length && !naming.some(s => namesAnalysis(s, endpoint))) return "set named for another analysis";
    }
    if (e.field === "timeOrigin" && e.value === "start-of-treatment" && EACH_DOSE.test(e.quote) && !/\bfirst\b/i.test(e.quote)) return "clock restarts at each dose";
    const late = (Object.values(d.results ?? {}) as { analysis?: string; analysisRole?: string; comparisonContext?: { comparatorKind?: string };
      reportedSubgroup?: { definition?: string; formedAt?: string } }[]).filter(r => r.analysis === e.id);
    // Only groups formed after randomisation are held, so the whole cohort's follow-up is not theirs.
    if (e.field === "followUp" && late.length && late.every(r => r.reportedSubgroup?.formedAt === "after-randomization") &&
        !late.some(r => words(r.reportedSubgroup!.definition ?? "").every(w => words(e.quote).includes(w)))) return "quote does not reach a stratum";
    // A post hoc split of one arm does not inherit the paper's per-protocol sentence.
    if (e.field === "analysisSet" && e.value === "per-protocol" && late.length && !/post[ -]hoc/i.test(e.quote) && !ALL_ANALYSES.test(e.quote) &&
        late.every(r => r.analysisRole === "post-hoc" && r.comparisonContext?.comparatorKind === "concurrent-nonrandomized"))
      return "per-protocol on a post hoc split";
    // A single-arm study's whole-population sentence does not name one half of an "A or B" cohort.
    if (["analysisSet", "maturity"].includes(e.field) && !ALL_ANALYSES.test(e.quote) && halfOfAnother(e.id, d) &&
        !late.every(r => words(r.reportedSubgroup!.definition ?? "").every(w => words(e.quote).includes(w)))) return "quote does not reach a half of the cohort";
    // The final analysis's cut and event count do not belong to an interim result.
    if (["dataCut", "maturity"].includes(e.field) && late.length && late.every(r => r.analysisRole === "interim") &&
        e.quote.split(/(?<=\.)\s+(?=[A-Z])/).some(s => /\bfinal (analysis|OS)\b/i.test(s) && !/\binterim\b/i.test(s) &&
          (e.field === "maturity" ? !!(e.value as { final?: boolean }).final : s.includes(String(e.value).slice(0, 4)))))
      return "final analysis on an interim result";
    const scope = scopeOf(e.id, d, paper);
    const ep = analysis.endpoint ? d.endpoints[analysis.endpoint] : undefined;
    const harm = analysis.analysisSet === "safety" || !!ep?.code?.startsWith("adverse") || SAFETY.test(ep?.label ?? "");
    if (["dataCut", "followUp"].includes(e.field)) {
      // A table's or figure's own note does not reach a safety result or a marker claim printed somewhere else.
      const floats = (a.floats ?? []).filter(f => f.text.includes(norm(e.quote)));
      const printed = (label: string) => new RegExp(label.replace(/[.\s]+$/, "").replace(/[^\w ]/g, "\\$&") + "(?![\\d])", "i");
      if ((harm || scope.markerClaim) && scope.locations.length && floats.length && !ALL_ANALYSES.test(e.quote) &&
          !floats.some(f => f.label && scope.locations.some(l => printed(f.label).test(l)))) return "note of another table or figure";
    }
    if (e.field === "followUp" && ONE_ROUND.test(e.quote)) return "follow-up of one round of a schedule";
    // A landmark analysis starts its clock at the landmark, not at the event the landmark is counted from.
    if (e.field === "timeOrigin" && /\blandmarked at\b/i.test(e.quote)) return "clock starts at a landmark";
    // Events counted across every arm are not those of a comparison between some of them.
    if (e.field === "maturity" && /\bacross all (\w+ )?(treatment )?arms\b/i.test(e.quote) &&
        analysis.arms.length < new Set(Object.values(d.analyses).flatMap(x => x.arms.filter(k => d.groups[k].basis !== "measured-characteristic"))).size)
      return "events of all arms on some of them";
    // "34 of 35 patients were treated" counts who was dosed, not who could be evaluated.
    if (e.field === "analysisSet" && e.value === "evaluable" && /treated with at least one dose/i.test(e.quote) && !/evaluable/i.test(e.quote))
      return "dosed patients are not the evaluable set";
    // "For the entire cohort" is said before matching; the matched patients are fewer.
    if (e.field === "followUp" && /\bentire cohort\b/i.test(e.quote) && /matched/i.test(analysis.population ? d.populations[analysis.population].label : ""))
      return "follow-up before matching on a matched analysis";
    if (e.field === "followUp" && !ALL_ANALYSES.test(e.quote)) {
      const names = [ep?.label ?? "", analysis.population ? d.populations[analysis.population].label : "", ...analysis.arms.map(k => d.groups[k].label)];
      if (names.some(n => PART.test(n)) && !/\blandmark\b|\bstage\b|\bweek\b/i.test(e.quote)) return "follow-up of a wider group";
    }
    // A data cut named for the primary analysis of the whole trial is not shown to be a subset's.
    if (e.field === "dataCut" && scope.subset && /\bprimary (\w+ )?analysis\b/i.test(e.quote) && !SUBSET.test(e.quote) && !scope.names(e.quote))
      return "primary analysis cut on a subset";
    // A trial's final pathology readout is not shown to be the cut or maturity of its measured subgroups.
    if (["dataCut", "maturity"].includes(e.field) && late.length && late.every(r => r.reportedSubgroup) &&
        /\bfinal (pCR|analysis of patholog)/i.test(e.quote) && !SUBSET.test(e.quote) && !scope.names(e.quote)) return "final analysis cut on a subset";
    // An outcome's definition sets the clock of that outcome, not of a risk classification made at baseline.
    if (e.field === "timeOrigin" && /\bclassification\b/i.test(ep?.label ?? "") && /\b(primary|secondary) (outcome|end[ -]?point)/i.test(e.quote) &&
        !/classif/i.test(e.quote)) return "another outcome's definition";
    // The whole cohort's follow-up or maturity is not a stratum's. A data cutoff often is the same, so it is left to the reader and auditor.
    if (["followUp", "maturity"].includes(e.field) && (scope.stratum || scope.markerClaim) && !scope.names(e.quote))
      return "quote does not reach a stratum";
    if (e.field === "analysisSet" && e.value === "intention-to-treat") {
      if (harm && !SAFETY.test(e.quote) && !ALL_ANALYSES.test(e.quote)) return "intention-to-treat on a safety analysis";
      if (scope.postHoc && !/post[ -]hoc/i.test(e.quote) && !ALL_ANALYSES.test(e.quote)) return "intention-to-treat on a post hoc group";
      if ((scope.subset || scope.level) && !SUBSET.test(e.quote) && !scope.names(e.quote)) return "intention-to-treat on a subset";
      // Those with a sample to measure, or who finished or left treatment, are not named by a paper-wide sentence.
      const ids = new Set(late.map(r => (r as { id?: string }).id));
      const measured = paper.filter(r => ids.has(r.id));
      if (!ALL_ANALYSES.test(e.quote) && !/biomarker|allele|complet|off-protocol/i.test(e.quote) && (COMPLETION.test(ep?.label ?? "") ||
          (!/^time to\b|surviv/i.test(ep?.label ?? "") && measured.length && measured.every(r => r.endpointType === "biomarker")))) return "intention-to-treat on an evaluable subset";
    }
    if (["analysisSet", "dataCut", "maturity"].includes(e.field) &&
        !namesAnalysis(e.quote, analysis.endpoint ? d.endpoints[analysis.endpoint] : undefined)) return "quote does not name the analysis";
    if (e.field === "dataCut" && !e.quote.includes(String(e.value).slice(0, 4))) return "date not in quote";
    if (e.field === "dataCut" && harm && datedForEfficacy(e.quote, String(e.value))) return "date not tied to a safety analysis";
    if (e.field === "followUp") {
      if (partOfAnother(analysis, d)) return "follow-up of a wider group";
      // A sentence that names no patients at all is the trial's, so it is not one subgroup level's.
      if (late.length && late.every(r => r.reportedSubgroup) && !SOME_PATIENTS.test(e.quote) && !ALL_ANALYSES.test(e.quote) && !scope.names(e.quote) &&
          !late.some(r => words(r.reportedSubgroup!.definition ?? "").every(w => words(e.quote).includes(w)))) return "follow-up of the whole cohort on a subgroup";
      // Questionnaires are answered at their own visits, by those still there to answer.
      if (PATIENT_REPORTED.test(ep?.label ?? "") && !PATIENT_REPORTED.test(e.quote)) return "follow-up of the trial on a quality-of-life row";
      // "... an improved safety profile" concludes something about harms; it does not say how long they were watched.
      if (harm && PROFILE.test(e.quote)) return "conclusion about safety is not a safety follow-up";
      if (knownValuesOnly(e.id, d) && !ALL_ANALYSES.test(e.quote) && !scope.names(e.quote)) return "follow-up of the whole cohort on those with a known value";
      // A paper's overall follow-up sentence says nothing about how long adverse events were watched.
      const endpoint = ep;
      if (harm && !SAFETY.test(e.quote)) return "quote does not reach a safety analysis";
      const value = fieldValue(e)!.data as { statistic: string; time: { value: number; scale: string } };
      if (["median", "mean"].includes(value.statistic) && !new RegExp(value.statistic, "i").test(e.quote)) return "statistic not in quote";
      // Follow-up belongs to outcomes watched over time, not to how many had a treatment or an operation.
      const own = rows(d, e.id);
      if (own.length && own.every(r => /^(proportion|percentage|event-count)$/.test(r.statistic ?? "")) &&
          !/respon|benefit|stable disease|disease control|surviv|recurr|relapse|progress|event|death|mortality/i.test(endpoint?.label ?? "")) return "follow-up on a row not watched over time";
      // The cohort's median is not that of those who could be evaluated, unless the sentence speaks of them.
      const narrowed = `${analysis.analysisSet ?? ""} ${analysis.population ? d.populations[analysis.population].label : ""}`;
      if (/evaluable|safety/i.test(narrowed) && !/evaluable|safety (population|analysis set|set)|all (treated|patients)/i.test(e.quote))
        return "follow-up of the cohort on an evaluable or safety set";
      return followUpProblem(value, e.quote, a);
    }
  } else {
    if (QUOTE_MUST[e.field] && !QUOTE_MUST[e.field].test(e.quote)) return "quote cannot show this";
    // A sentence about planned efficacy subgroups says nothing about adverse events by the same groups.
    const family = d.subgroupFamilies[e.id], of = family.analysis ? d.analyses[family.analysis]?.endpoint : undefined;
    if (e.field === "prespecified" && of && SAFETY.test(d.endpoints[of].label) && !SAFETY.test(e.quote)) return "quote does not reach a safety analysis";
    if (e.field === "prespecified") {
      const of_ = family.analysis ? d.analyses[family.analysis] : undefined;
      if (e.value === true && PLANNED_STUDY.test(e.quote) && of_ && partOfAnother(of_, d)) return "planned study, not this cut of a stratum";
      // A plan for interim looks at one endpoint does not plan subgroups of another.
      if (/\binterim\b/i.test(e.quote) && !ALL_ANALYSES.test(e.quote) && !namesAnalysis(e.quote, of ? d.endpoints[of] : undefined))
        return "planned interim analysis of another endpoint";
      const own = of ? d.endpoints[of].label : "";
      if (e.value === true && !ALL_ANALYSES.test(e.quote) && ((PFS.test(e.quote) && !OS.test(e.quote) && OS.test(own)) ||
          (OS.test(e.quote) && !PFS.test(e.quote) && PFS.test(own)))) return "planned for another survival endpoint";
      const made = rows(d, family.analysis, e.id) as { analysisRole?: string }[];
      if (e.value === true && made.length && made.every(r => r.analysisRole === "post-hoc") && !/post[ -]hoc/i.test(e.quote))
        return "prespecification on a post hoc comparison";
      // A planned subgroup does not reach an analysis among responders only.
      const analysis = family.analysis ? d.analyses[family.analysis] : undefined;
      const label = (of ? d.endpoints[of].label : "") + " " + (analysis?.population ? d.populations[analysis.population].label : "");
      if (e.value === true && RESPONDERS.test(label) && !/respon/i.test(e.quote)) return "quote does not reach a responder analysis";
    }
    // One sentence naming both planned and post hoc analyses does not say which this family is.
    if (e.field === "prespecified" && e.value === false && /\bpre-?specified\b/i.test(e.quote) && /\bpost[ -]hoc\b/i.test(e.quote))
      return "sentence names planned and post hoc analyses";
    // What is said of the blinded central review's analyses is not said of the investigator's.
    if (e.field === "multiplicity" && /\bfor BICR analyses\b/i.test(e.quote) && /investigator/i.test(of ? d.endpoints[of].label : ""))
      return "note on central review's analyses only";
    if (e.field === "stratificationFactor" && e.value === false) return "absence cannot be quoted";
    // Any multiplicity sentence, "none was made" included, means nothing on a row with no test.
    if (e.field === "multiplicity") {
      if (WHICHEVER_COMPARISONS.test(e.quote)) return "multiplicity sentence names no comparison";
      const own = rows(d, family.analysis, e.id);
      if (own.length && !own.some(tested)) return "no tested comparison for multiplicity";
      // A sentence about P values says nothing on an update of an earlier result that prints none.
      if (/\bp[ -]values?\b/i.test(e.quote) && !/\bintervals?\b|\bCIs?\b|subgroup|explorat|hazard ratio/i.test(e.quote) &&
          own.length && own.every(r => r.supersedes !== undefined && !printsP(r))) return "no printed P value for multiplicity";
    }
  }
}

export const COUNT = /^([\d,]+)\s*(?:\(\s*(<?\s*[\d.]+)\s*%?\s*\))?$/;
const sameText = (a: string, b: string) => norm(a).toLowerCase() === norm(b).toLowerCase();

type Raw = Record<string, unknown>;
export type Checked = { entries: BackfillEntry[]; dropped: { reason: string; entry: unknown }[]; review: { reason: string; entry: unknown }[] };

/** A worker's baseline row is {target, field: "Header: Level" or "Level", quote: "cell | cell", value: [{arm, n, percent?}]}. */
function baselineRow(raw: Raw, d: PaperResultsV3, a: Article, arms: string[], out: Checked, mapped: Record<string, string>) {
  const drop = (reason: string) => void out.dropped.push({ reason, entry: raw });
  const review = (reason: string) => void out.review.push({ reason, entry: raw });
  const quote = typeof raw.quote === "string" ? norm(raw.quote) : "", field = String(raw.field ?? "");
  const values = Array.isArray(raw.value) ? raw.value as Raw[] : [];
  if (Object.keys(d.baselines).length) return drop("would overwrite");
  const hits = a.tables.flatMap(t => t.rows.flatMap((row, i) => sameText(row.map(c => c.text).join(" | "), quote) ? [{ t, i }] : []));
  if (!quote || !hits.length) return drop("quote is not a table row");
  if (hits.length > 1) return review("row printed twice");
  const { t, i } = hits[0], row = t.rows[i];
  // A printed header a reviewer has matched to an arm names that arm; every number gate still applies.
  const named = (header: string) => mapped[header] ?? headerArm(header, arms);
  const namingCell = (head: string[]) => [...head].reverse().find(h => named(h) !== undefined);
  if (values.length < 1) return drop("no values");
  if (values.length > 2 || t.head.filter(h => headerN(h.at(-1)) !== undefined && !/\b(total|overall|all)\b/i.test(h.at(-1)!)).length > 2) return review("3 or more arms");
  // A header applies only to indented rows below it.
  let header: Cell | undefined;
  if (row[0].indented) for (let k = i - 1; k >= 0 && !header; k--) if (!t.rows[k][0]?.indented && t.rows[k][0]?.text) header = t.rows[k][0];
  const printedAs = header ? `${header.text}: ${row[0].text}` : row[0].text;
  const level = row[0].name, section = header?.name ?? "", variable = section || level;
  // A table with no indentation can still group rows under a heading line, and then a bare row loses what it measured.
  const heading = (r: Cell[]) => !!r[0]?.text && r.slice(1).every(c => !c.text);
  const flat = !t.rows.some(r => r[0]?.indented && r[0].text);
  if (!header && flat && t.rows.slice(0, i).some(heading)) return review("row under a heading the table does not indent");
  // In a table that indents its other sections, a later heading with two or more unindented counts under it has lost them.
  if (!header && !row[0].indented && !/%/.test(row[0].name)) {
    let k = i - 1;
    while (k > 0 && !t.rows[k][0]?.indented && !heading(t.rows[k])) k--;
    const sections = t.rows.filter((r, n) => heading(r) && t.rows[n + 1]?.[0]?.indented).length;
    if (k > 0 && sections >= 2 && heading(t.rows[k]) && !t.rows[k + 1]?.[0]?.indented && !t.rows[k + 2]?.[0]?.indented &&
        t.rows.slice(k + 1, k + 3).every(r => r.slice(1).some(c => COUNT.test(c.text.replace(/\s*\(/, " (")))))
      return review("row under a heading the table does not indent");
  }
  // Indented rows elsewhere, but counts set left of their own indented heading: the table's indentation cannot be trusted.
  const inverted = t.rows.some((r, n) => heading(r) && r[0].indented && !!t.rows[n + 1] && !t.rows[n + 1][0]?.indented && !heading(t.rows[n + 1]));
  if (!header && !row[0].indented && inverted && t.rows.slice(0, i).some(heading)) return review("row under a heading the table does not indent");
  // A first-column cell spanning several rows names them all, and a row below its top does not carry it.
  if (!header && row[0].column > 0 && t.rows.slice(0, i).findLast(r => r[0]?.column === 0)?.[0]?.text) return review("row under a spanning label");
  if (!header && /^(\d+|yes|no|nos|other|unknown|missing|not reported|high|intermediate|low)$|^[<>≥≤]/i.test(row[0].name)) return review("label does not say what was measured");
  // The same words on two rows of one table mean the section that told them apart was lost.
  if (!header && t.rows.filter(r => r[0]?.name && sameText(r[0].name, level) && !heading(r) && !r[0].indented).length > 1) return review("label printed on two rows");
  // "..., n" is the denominator of the question under it, not one of its answers.
  if (/,\s*n$/i.test(level)) return drop("denominator row, not a category");
  // "..., No." with no percent over its own indented answers counts those asked, not those who said yes.
  if (/,\s*no\.$/i.test(level) && values.every(v => v.percent === undefined) && !row[0].indented && t.rows[i + 1]?.[0]?.indented)
    return drop("denominator row, not a category");
  if (!sameText(field, printedAs) && !sameText(field, section ? `${section}: ${level}` : level)) return drop("section header does not match the indentation");
  // A heading row with bare counts over its own indented answers counts those with data.
  if (/\bn \(%\)\s*$/i.test(level) && values.every(v => v.percent === undefined) && !row[0].indented && t.rows[i + 1]?.[0]?.indented)
    return drop("denominator row, not a category");
  // Under a "median" or "mean" heading a bare number is the statistic itself, unless the row is a counted category.
  if (/\b(median|mean)\b/i.test(printedAs) && !/[\d<>≥≤]|above|below|higher|lower/i.test(level) && values.every(v => v.percent === undefined))
    return drop("median or mean, not a count");
  // "No. of patients" beside a median is how many had the measurement, not a category of it.
  if (header && /^(no\.?|number) of (patients|participants)$/i.test(level)) {
    let from = i, to = i;
    while (t.rows[from - 1]?.[0]?.indented) from--;
    while (t.rows[to + 1]?.[0]?.indented) to++;
    if (t.rows.slice(from, to + 1).some(r => /^(median|mean)\b/i.test(r[0].name))) return drop("denominator row, not a category");
  }
  // Where patients were randomised before their operation, what was found at it came after.
  if (t.preSurgery && t.rows.slice(0, i).some(r => heading(r) && /^(intra-?)?operative (data|findings)$/i.test(r[0].name)))
    return drop("outcome after randomisation, not a baseline variable");
  if (OUTCOME_ROW.test(printedAs)) return drop("outcome after randomisation, not a baseline variable");
  // A note on the row or its headings gives a smaller count than the column, which a whole-number percent cannot rule out.
  const above = t.rows.slice(0, i).reverse().find(heading);
  const noted = [row[0], header, above?.[0]].some(c => c?.marks.some(m => t.short.includes(m)));
  if (noted && values.some(v => v.percent === undefined || Number.isInteger(v.percent))) return drop("table note gives a smaller denominator");
  // Where the mark's note leaves a patient out, one percent that only works on fewer patients shows that arm's section was counted short.
  const marked = [row[0], header, above?.[0]].some(c => c?.marks.some(m => t.left.includes(m)));
  let from = i, to = i;
  while (from > 0 && !heading(t.rows[from - 1])) from--;
  while (t.rows[to + 1] && !heading(t.rows[to + 1])) to++;
  const countedShort = (column: number, armN: number) => marked && t.rows.slice(from, to + 1).some(r => {
    const m = r.find(c => c.column === column)?.text.match(COUNT);
    return !!m?.[2] && !m[2].startsWith("<") &&
      Number(m[2]) - 100 * Number(m[1].replace(/,/g, "")) / armN > 0.5 * 10 ** -(m[2].split(".")[1]?.length ?? 0) + 1e-9;
  });
  // A sibling printed as 100% of fewer patients than the header shows its whole section was counted on fewer.
  let first = i, last = i;
  while (header && t.rows[first - 1]?.[0]?.indented) first--;
  while (header && t.rows[last + 1]?.[0]?.indented) last++;
  const wholeOfFewer = (column: number, armN: number) => !!header && t.rows.slice(first, last + 1).some(r => {
    const m = r.find(c => c.column === column)?.text.match(COUNT);
    return !!m?.[2] && /^100(\.0+)?$/.test(m[2]) && 100 - 100 * Number(m[1].replace(/,/g, "")) / armN > 0.5 * 10 ** -(m[2].split(".")[1]?.length ?? 0) + 1e-9;
  });
  // A footnote on the row or its heading that states the arms' own sizes replaces the column header's.
  const sizes = t.sized.filter(n => [row[0], header, above?.[0]].some(c => c?.marks.includes(n.mark))).flatMap(n => n.sizes);
  const made: BackfillEntry[] = [], used = new Set<number>();
  for (const v of values) {
    if (!arms.includes(v.arm as string)) return review("arm header not matched");
    const columns = row.filter(c => {
      const cell = c.column > 0 ? namingCell(t.head[c.column] ?? []) : undefined;
      return cell !== undefined && sameArm(named(cell)!, v.arm as string);
    });
    if (columns.length !== 1 || used.has(columns[0].column)) return review("arm header not matched");
    used.add(columns[0].column);
    // The size may be printed on a line under the arm's name, never above it, where it could be a total.
    const head = t.head[columns[0].column], under = head.slice(head.lastIndexOf(namingCell(head)!));
    const armN = under.map(headerN).find(n => n !== undefined);
    if (!armN) return review("arm size not in header");
    const cell = columns[0].text.match(COUNT);
    if (!cell || Number(cell[1].replace(/,/g, "")) !== v.n) return drop("n is not this arm's cell");
    const printed = cell[2] && !cell[2].startsWith("<") ? cell[2] : undefined;
    if (v.percent !== undefined && (typeof v.percent !== "number" || v.percent !== Number(printed))) return drop("percent is not the printed number");
    const decimals = printed?.split(".")[1]?.length ?? 0;
    if ((v.n as number) > armN) return drop("n above the arm size");
    if (v.percent !== undefined && Math.abs(100 * (v.n as number) / armN - (v.percent as number)) > 0.5 * 10 ** -decimals + 1e-9) return drop("percent disagrees with n and arm size");
    if (countedShort(columns[0].column, armN) || wholeOfFewer(columns[0].column, armN)) { drop("a sibling row is counted out of fewer patients"); continue; }
    if (sizes.length && !sizes.includes(armN)) { drop("table note gives a smaller denominator"); continue; }
    const entry = BaselineEntrySchema.safeParse({ target: "baseline", variable, level, arm: v.arm, n: v.n,
      ...(v.percent === undefined ? {} : { percent: v.percent, decimals }), armN, table: t.label || "Table", basis: "quoted", quote });
    if (!entry.success) return drop("shape");
    made.push(entry.data);
  }
  out.entries.push(...made);
}

export function checkEntries(raws: unknown[], d: PaperResultsV3, a: Article, mapped: Record<string, string> = {}, paper: PaperRow[] = []): Checked {
  const out: Checked = { entries: [], dropped: [], review: [] };
  const arms = [...new Set(Object.values(d.analyses).flatMap(x => x.arms.map(k => d.groups[k].label)))];
  const seen = new Set<string>();
  for (const raw of raws) {
    const r = (raw ?? {}) as Raw;
    if (r.target === "gap") out.review.push({ reason: "gaps are not stored", entry: raw });
    else if (r.target === "baseline") baselineRow(r, d, a, arms, out, mapped);
    else {
      // A worker may give one reading for several ids. Each id is judged alone.
      const { ids, ...rest } = r;
      for (const id of Array.isArray(ids) ? ids : [r.id]) {
        const entry: Record<string, unknown> = { basis: "inferred", ...rest, id }, key = JSON.stringify([entry.target, id, entry.field]);
        const reason = seen.has(key) ? "given twice" : fieldProblem(entry, d, a, paper) ?? stretched(entry, d, paper);
        seen.add(key);
        if (reason) out.dropped.push({ reason, entry });
        // A quote can list a stratification factor cut differently from the subgroup, which no script can see.
        else if (entry.field === "stratificationFactor" && entry.basis === "quoted") out.review.push({ reason: "stratification factor needs a reviewer", entry });
        else out.entries.push(FieldEntrySchema.parse(entry));
      }
    }
  }
  // Two rows under one name would be shown as one thing counted twice.
  for (const same of groupBy(out.entries.filter(e => e.target === "baseline"), e => [e.table, e.variable, e.level, e.arm])) {
    if (same.length < 2) continue;
    out.entries = out.entries.filter(e => !(same as BackfillEntry[]).includes(e));
    out.dropped.push(...same.map(entry => ({ reason: "two rows share one name", entry })));
  }
  // Levels of one variable in one arm cannot add up to more than the arm.
  const sets = groupBy(out.entries.filter(e => e.target === "baseline"), e => [e.table, e.variable, e.arm]);
  for (const rows of sets) {
    if (rows.reduce((n, r) => n + r.n, 0) <= rows[0].armN) continue;
    out.entries = out.entries.filter(e => !(rows as BackfillEntry[]).includes(e));
    out.dropped.push(...rows.map(entry => ({ reason: "levels add up to more than the arm", entry })));
  }
  return out;
}
