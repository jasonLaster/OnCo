import type { AnswerParts, CitedFigure, CitedIdentifier, FigureKind, PartKey } from "./types";
import { PARTS } from "./types";

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Words of prose the person reads: headings, identifiers and link addresses are not counted. */
export const proseWords = (answer: string) => wordCount(answer
  .replace(/^#{1,6}\s.*$/gm, " ")
  .replace(/\]\([^)]*\)/g, "]")
  .replace(/https?:\/\/\S+/g, " ")
  .replace(/\(?\[?\b(?:PMIDs?:?\s*\d{6,9}(?:\s*(?:,|and)\s*\d{6,9})*|NCT\d{8}|PMC\d{5,9})\b\]?[;,]?\s*\)?/g, " ")
  .replace(/(?:^|\s)[-*•–—]+(?=\s)/g, " "));

/** Same-length replacements only, so offsets still point into the answer the reader sees. */
export const normalise = (text: string) =>
  text.replace(/[\u00a0\u2009\u202f\u2007\u2002\u2003]/g, " ").replace(/·(?=\d)/g, ".").replace(/[‐‑‒–—−]/g, "-");

export function splitParts(answer: string): { parts: AnswerParts; missing: PartKey[] } {
  const parts = { decides: "", evidence: "", week: "", ask: "" } as AnswerParts;
  let current: PartKey | undefined;
  for (const line of answer.split(/\r?\n/)) {
    const label = line.replace(/^[#*\s\d.]+|[*:\s]+$/g, "").toLowerCase();
    const part = PARTS.find(p => p.heading.toLowerCase() === label);
    if (part) current = part.key;
    else if (current) parts[current] += line + "\n";
  }
  for (const p of PARTS) parts[p.key] = parts[p.key].trim();
  return { parts, missing: PARTS.filter(p => !parts[p.key]).map(p => p.key) };
}

/* ---------- identifiers ---------- */

const NOT_A_TRIAL = /^(?:PMID|PMC|NCT|DOI|HER2|HER-2|BRCA[12]?|EGFR|KRAS|NRAS|BRAF|FGFR[1-4]?|FLT3|IDH[12]|MYD88|CXCR4|CD\d+|ESR1|PIK3CA|PSMA|PD-?L?1|MLH1|PMS2|MSH[26]|MSI-?H?|DMMR|TP53|ALK|ROS1|RET|MET|KIT|FDA|EMA|NCCN|ASCO|ESMO|AJCC|FIGO|ECOG|IGHV|HPV|EBV|DNA|RNA|MRI|FOLFOX|FOLFIRI|FOLFIRINOX|CAPOX|BCG|IPSS|HIPEC|SBRT|PARP|CAR-?T|V600E|G12[CD]|D842V|COVID|T-?DXD|R-?CHOP|R-?CHP|TNBC|NSCLC|SCLC|DCIS|DLBCL|HCC|AML|MDS|GIST|USA?|NHS|NICE|NCI|NEJM|JAMA|JCO|LANCET|PUBMED|TRIAL|PHASE|STAGE|GRADE|TYPE|CDK4|CDK6|IL-?\d+|CTLA-?4|T\d[ABC]?|N\d[ABC]?|M\d)$/i;
/** DESTINY-Breast04, KEYNOTE-522, NADINA, CheckMate 816, GOG-0213, NSABP B-32. */
const TRIAL_NAME = /\b(?:[A-Z][A-Za-z]*[A-Z][A-Za-z]*(?:[- ]?[A-Z]?[a-z]*-?\d+[A-Z]?)?|[A-Z][a-z]+[- ][A-Z]?[a-z]*\d{2,}|[A-Z]{3,}(?:[- ][A-Z]?\d+[A-Z]?)?)\b/g;

function studyNameBefore(text: string, at: number): string | undefined {
  // Stop at the previous sentence or identifier: that name belongs to something else.
  const before = text.slice(Math.max(0, at - 90), at).split(/(?:PMID:?\s*\d+|NCT\d{8}|[.;]\s|\n)/).pop() ?? "";
  const names = [...before.matchAll(TRIAL_NAME)].map(m => m[0]).filter(n => !NOT_A_TRIAL.test(n) && !/^\d/.test(n));
  return names.pop();
}

export function extractIdentifiers(answer: string): CitedIdentifier[] {
  const text = normalise(answer);
  const out: CitedIdentifier[] = [];
  const add = (kind: CitedIdentifier["kind"], id: string, start: number, extra: Partial<CitedIdentifier> = {}) => {
    const studyName = studyNameBefore(text, start);
    out.push({ kind, id, start, ...(studyName && { studyName }), ...extra });
  };
  // "PMID 123", "PMIDs 123 and 456", and the optional markdown link that follows.
  for (const m of text.matchAll(/\bPMIDs?\b[\s:#]*((?:\d{6,9})(?:(?:\s*(?:,|;|and|&|\/)\s*)(?:PMID:?\s*)?\d{6,9})*)(?:\]\(([^)\s]+)\))?/gi)) {
    const linked = m[2]?.match(/pubmed(?:\.ncbi\.nlm\.nih\.gov|[^)]*?)\/(\d{6,9})/)?.[1];
    for (const n of m[1]!.matchAll(/\d{6,9}/g))
      add("pmid", `PMID:${n[0]}`, m.index, linked && !m[1]!.includes(linked) ? { linkTarget: `PMID:${linked}` } : {});
  }
  for (const m of text.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{6,9})/g)) add("pmid", `PMID:${m[1]}`, m.index);
  for (const m of text.matchAll(/\bNCT\s?(\d{8})\b/g)) add("nct", `NCT${m[1]}`, m.index);
  for (const m of text.matchAll(/\bPMC\s?(\d{5,9})\b/g)) add("pmcid", `PMC${m[1]}`, m.index);
  for (const m of answer.matchAll(/\b10\.\d{4,9}\/[^\s)\]>"]+/g)) add("doi", `DOI:${m[0].replace(/[.,;]+$/, "").toLowerCase()}`, m.index);
  for (const m of answer.matchAll(LABEL_LINK)) add("label", `LABEL:${m[1]!.toLowerCase()}`, m.index);
  const seen = new Map<string, CitedIdentifier>();
  for (const x of out.sort((a, b) => a.start - b.start)) {
    const prior = seen.get(x.id);
    // One identifier is often written twice, as text and as its link. Keep the first, with anything the second adds.
    if (prior) { prior.studyName ??= x.studyName; prior.linkTarget ??= x.linkTarget; }
    else seen.set(x.id, x);
  }
  return [...seen.values()];
}

/** A US drug label on DailyMed. Labels carry the safety figures patients most need checked. */
const LABEL_LINK = /dailymed\.nlm\.nih\.gov\/[^\s)]*?setid=([0-9a-f-]{36})/gi;

/** Every mention, for deciding which study a figure is attributed to. */
function mentions(text: string) {
  const out: { id: string; start: number }[] = [];
  for (const m of text.matchAll(/\bPMIDs?\b[\s:#]*((?:\d{6,9})(?:(?:\s*(?:,|;|and|&|\/)\s*)(?:PMID:?\s*)?\d{6,9})*)/gi))
    for (const n of m[1]!.matchAll(/\d{6,9}/g)) out.push({ id: `PMID:${n[0]}`, start: m.index });
  for (const m of text.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{6,9})/g)) out.push({ id: `PMID:${m[1]}`, start: m.index });
  for (const m of text.matchAll(/\bNCT\s?(\d{8})\b/g)) out.push({ id: `NCT${m[1]}`, start: m.index });
  for (const m of text.matchAll(/\bPMC\s?(\d{5,9})\b/g)) out.push({ id: `PMC${m[1]}`, start: m.index });
  for (const m of text.matchAll(/\b10\.\d{4,9}\/[^\s)\]>"]+/g)) out.push({ id: `DOI:${m[0].replace(/[.,;]+$/, "").toLowerCase()}`, start: m.index });
  for (const m of text.matchAll(LABEL_LINK)) out.push({ id: `LABEL:${m[1]!.toLowerCase()}`, start: m.index });
  return out;
}

/* ---------- figures ---------- */

const NUM = String.raw`(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)`;
const JOIN = String.raw`\s*(?:-|to|,|and)\s*`;
const VERSUS = String.raw`(?:,?\s*(?:versus|vs\.?|compared (?:with|to)|against|and|or|to|rather than|instead of|down from|up from|from)\s+(?:about |around |roughly |nearly |only |just |a median of )*)`;
const UNIT = String.raw`(months?|years?|weeks?)`;
const value = (s: string) => Number(s.replace(/,/g, ""));
const places = (s: string) => s.split(".")[1]?.length ?? 0;
const APPROX = /(?:about|around|roughly|nearly|almost|approximately|just (?:over|under)|more than|over|under|some|~|≈)\s*$/i;
/** Measurements of the patient or a lab cut-off, not of what a study found. Whole words: "EF" is also in "side effects". */
const MARKER = /\b(?:PD-?L1|TPS|CPS|Ki-?67|ER|PR|LVEF|FEV1|DLCO|ejection fraction|EF|blasts?|sideroblasts?|hematocrit|staining|depth|necrosis|cut-?off|threshold)\b[^.;%]{0,25}$/i;
const STUDY_TIME = /\b(?:median|average|typical(?:ly)?|half (?:of|the)|survival|lived|living|live|surviv\w+|controlled|progress\w*|before (?:it|the cancer|the disease|growing)|longer|held)\b/i;
const SCHEDULE = /\b(?:at|every|for|within|after|over|in|until|by|first|next|last|past|age|aged|least|up to|lasting)\s+(?:about |around |roughly )?$/i;

type Block = { start: number; end: number; section: number };
function blocksOf(text: string): Block[] {
  const out: Block[] = [];
  let section = 0;
  let at = 0;
  for (const line of text.split("\n")) {
    if (/^\s*(?:#{1,6}\s|\*\*[^*]+\*\*:?\s*(?:\(.*\))?\s*$)/.test(line)) section++;
    if (line.trim()) out.push({ start: at, end: at + line.length, section });
    at += line.length + 1;
  }
  return out;
}

function sentenceAt(text: string, block: Block, at: number): { start: number; end: number } {
  const body = text.slice(block.start, block.end);
  let start = 0;
  for (const m of body.matchAll(/(?<!\b(?:vs|Dr|No|e\.g|i\.e|al|approx))[.!?](?:\*\*|["')\]])*\s+(?=[*"'([]*[A-Z0-9])/g)) {
    const next = m.index + m[0].length;
    if (block.start + next > at) return { start: block.start + start, end: block.start + next };
    start = next;
  }
  return { start: block.start + start, end: block.end };
}

export function extractFigures(answer: string, chartText = ""): CitedFigure[] {
  const text = normalise(answer);
  const blocks = blocksOf(text);
  const ids = mentions(text);
  const chart = normalise(chartText).toLowerCase();
  const out: CitedFigure[] = [];
  const taken: [number, number][] = [];

  const push = (kind: FigureKind, start: number, raw: string, numbers: string[], unit?: CitedFigure["unit"], slack?: number, values?: number[]) => {
    const end = start + raw.length;
    if (taken.some(([a, b]) => start < b && end > a)) return;
    const block = blocks.find(b => start >= b.start && start < b.end);
    if (!block) return;
    const s = sentenceAt(text, block, start);
    const sentence = text.slice(s.start, s.end).trim();
    // A number copied from the chart is the patient's own, not a study's.
    if (kind !== "hazard-ratio" && kind !== "interval" && chart && numbers.every(n => new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?![\\d]|\\.\\d)\\s*-?\\s*${unit === "percent" ? "(?:%|percent)" : (unit ?? "").replace(/s$/, "") || "\\w"}`, "i").test(chart))) return;
    taken.push([start, end]);
    const within = (a: number, b: number) => [...new Set(ids.filter(i => i.start >= a && i.start < b).map(i => i.id))];
    let sources = within(s.start, s.end);
    let binding: CitedFigure["binding"] = "sentence";
    if (!sources.length) { sources = within(block.start, block.end); binding = "block"; }
    if (!sources.length) {
      const mates = blocks.filter(b => b.section === block.section);
      sources = within(mates[0]!.start, mates.at(-1)!.end); binding = "section";
    }
    if (!sources.length) { sources = [...new Set(ids.map(i => i.id))]; binding = "document"; }
    if (!sources.length) binding = "none";
    out.push({
      kind, text: answer.slice(start, end).trim(), start, values: values ?? numbers.map(value), decimals: numbers.map(places),
      ...(unit && { unit }), ...(slack !== undefined && { slack }),
      approximate: APPROX.test(text.slice(Math.max(0, start - 18), start)), sentence, sources, binding,
    });
  };

  for (const m of text.matchAll(new RegExp(String.raw`\b(?:9[059])\s*%?\s*(?:CI|confidence interval)s?\b[^\d\n]{0,14}?${NUM}\s*%?${JOIN}${NUM}`, "gi")))
    push("interval", m.index, m[0], [m[1]!, m[2]!]);
  for (const m of text.matchAll(new RegExp(String.raw`\b(?:HR|hazard ratios?)\b[^\d.;\n]{0,45}?(\d?\.\d+|\d+\.\d+)(?:\s*\(\s*(\d*\.\d+)${JOIN}(\d*\.\d+)\s*\))?`, "g"))) {
    push("hazard-ratio", m.index, m[2] ? m[0].slice(0, m[0].indexOf("(")).trimEnd() : m[0], [m[1]!]);
    if (m[2]) push("interval", m.index + m[0].indexOf("("), m[0].slice(m[0].indexOf("(")), [m[2]!, m[3]!]);
  }

  // Percentages, then the other half of "72% versus 58" and "72 versus 58%".
  const pct = String.raw`(?:%|percent\b|per cent\b)`;
  const percentAllowed = (at: number, raw: string) =>
    !MARKER.test(text.slice(Math.max(0, at - 40), at)) && !/^\s*(?:CI\b|confidence|or (?:more|higher|less)|of normal|isotope)/i.test(text.slice(at + raw.length, at + raw.length + 16));
  for (const re of [String.raw`${NUM}\s*${pct}${VERSUS}${NUM}(?!\.?\d|\s*(?:${pct}|months|years|weeks|\w*\s*%))`, String.raw`${NUM}(?:${VERSUS}|\s*-\s*)${NUM}\s*${pct}`])
    for (const m of text.matchAll(new RegExp(String.raw`(?<![\d.,-])` + re, "gi")))
      if (percentAllowed(m.index, m[0]) && value(m[1]!) <= 100 && value(m[2]!) <= 100) push("percent", m.index, m[0], [m[1]!, m[2]!], "percent");
  for (const m of text.matchAll(new RegExp(String.raw`(?<![\d.,])${NUM}\s*${pct}`, "gi")))
    if (percentAllowed(m.index, m[0]) && value(m[1]!) <= 100) push("percent", m.index, m[0], [m[1]!], "percent");
  // "12 in 100", "3 of every 10".
  for (const m of text.matchAll(/(?<![\d.,/])(\d+(?:\.\d+)?)\s*(?:out of|in|of)\s*(?:every\s*)?(10|20|100|1,000|1000)\b(?!\s*(?:mg|cm|mm|months|years|weeks|%))/gi)) {
    const d = value(m[2]!);
    if (Number(m[1]) <= d) push("percent", m.index, m[0], [m[1]!], "percent", 50 / d, [(Number(m[1]) * 100) / d]);
  }

  const timeAllowed = (at: number, numbers: string[]) => {
    const block = blocks.find(b => at >= b.start && at < b.end);
    if (!block) return false;
    if (numbers.some(n => n.includes("."))) return true;
    const s = sentenceAt(text, block, at);
    const lead = text.slice(Math.max(0, at - 30), at);
    return STUDY_TIME.test(text.slice(s.start, s.end)) && !SCHEDULE.test(lead);
  };
  const unitOf = (u: string) => (u.toLowerCase().replace(/s$/, "") + "s") as "months" | "years" | "weeks";
  for (const [re, u] of [[String.raw`${NUM}\s*${UNIT}${VERSUS}${NUM}(?!\.?\d|\s*(?:%|\d|months|years|weeks|percent))`, 2], [String.raw`${NUM}${VERSUS}${NUM}\s*${UNIT}\b`, 3]] as const)
    for (const m of text.matchAll(new RegExp(String.raw`(?<![\d.,-])` + re, "gi"))) {
      const nums = u === 2 ? [m[1]!, m[3]!] : [m[1]!, m[2]!];
      if (timeAllowed(m.index, nums)) push("duration", m.index, m[0], nums, unitOf(m[u]!));
    }
  for (const m of text.matchAll(new RegExp(String.raw`(?<![\d.,-])${NUM}\s${UNIT}\b(?!\s*(?:old|ago|of (?:age|treatment|chemo|immuno)))`, "gi")))
    if (timeAllowed(m.index, [m[1]!])) push("duration", m.index, m[0], [m[1]!], unitOf(m[2]!));

  for (const m of text.matchAll(/(?<![\d.,-])(\d{1,3}(?:,\d{3})+|\d{2,5})\s+(?:(?:randomi[sz]ed|older|younger|similar|such|treated)\s+)?(?:patients|people|women|men|participants|adults|volunteers)\b/gi))
    push("count", m.index, m[0], [m[1]!]);

  return out.sort((a, b) => a.start - b.start);
}
