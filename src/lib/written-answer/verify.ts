import { extractFigures, extractIdentifiers, normalise, proseWords } from "./extract";
import type { SourceReader } from "./sources";
import type { CitedFigure, CitedIdentifier, Finding, SourceRecord, VerificationReport } from "./types";
import { isConfirmed } from "./types";

const EPS = 1e-9;
/** Does the source value round to what the answer wrote? */
function roundsTo(source: number, written: number, decimals: number, slack = 0) {
  return Math.abs(source - written) <= 0.5 * 10 ** -decimals + slack + EPS;
}

type Hit = { at: number; how: "printed" | "derived"; part: string; excerpt: string };
const NUMBER = /(?<![\d.])(\d{1,3}(?:,\d{3})+|\d*\.\d+|\d+)(?![\d]|\.\d)/g;
const num = (s: string) => Number(s.replace(/,/g, ""));

/** Is this number in the source being used as a value of the right sort? Decimals identify themselves; integers do not. */
function unitFits(kind: CitedFigure["kind"], unit: CitedFigure["unit"], text: string, end: number, raw: string): boolean {
  const after = text.slice(end, end + 45);
  if (kind === "percent") return /^\s*(?:%|percent)/i.test(after) || /^[^.;:]{0,40}?\d\s*%/.test(after) || (raw.includes(".") && /^\s*(?:\)|\]|\(|vs|versus|-)/.test(after)) || /"(?:percent|value)":\s*$/.test(text.slice(end - raw.length - 14, end - raw.length));
  if (kind === "duration") return (raw.includes(".") && !/^\s*(?:%|scores?|units?|participants|percent|mg|ml|cm|mm)/i.test(after)) || new RegExp(`^[^.;]{0,40}?${unit?.slice(0, -1)}|^\\s*mo\\b`, "i").test(after);
  if (kind === "count") return true;
  return raw.includes(".");
}

const OVERALL = /\b(?:overall survival|\bOS\b|alive|lived|living|live longer|died|deaths?|survived|mortality)\b/i;
const EVENT_FREE = /\b(?:progress\w*|disease-free|event-free|relapse\w*|recur\w*|metastasis-free|came? back|come back|returned|grew|growing|PFS|DFS|EFS|controlled|under control)\b/i;

function findValue(value: number, decimals: number, f: CitedFigure, source: SourceRecord): Hit | undefined {
  const slack = (f.slack ?? 0) + (f.approximate && decimals === 0 && f.kind !== "count" ? 0.5 : 0);
  const countSlack = f.kind === "count" && f.approximate ? value * 0.05 : 0;
  let derived: Hit | undefined;
  for (const { part, text } of source.texts) {
    if (part === "title") continue;
    for (const m of text.matchAll(NUMBER)) {
      const n = num(m[1]!);
      const end = m.index + m[0].length;
      const hit = (how: Hit["how"]): Hit => ({ at: m.index, how, part, excerpt: text.slice(Math.max(0, m.index - 110), end + 70).trim() });
      if (roundsTo(n, value, decimals, slack + countSlack) && unitFits(f.kind, f.unit, text, end, m[1]!)) return hit("printed");
      if (derived) continue;
      if (f.kind === "percent" && m[1]!.includes(".") && n > 0 && n < 1) {
        // "36% lower risk" from a hazard ratio of 0.64.
        const fromRatio = /\b(?:lower|less|reduc\w+|cut|fewer|drop\w*|decreas\w+)\b/i.test(f.sentence) && /(?:hazard|HR|risk|ratio|odds|RR)[^.;]{0,60}$/i.test(text.slice(Math.max(0, m.index - 70), m.index));
        if (fromRatio && roundsTo((1 - n) * 100, value, decimals, slack)) derived = hit("derived");
      } else if (f.kind === "percent" && unitFits("percent", f.unit, text, end, m[1]!) && part !== "full-text" && part !== "edition" && roundsTo(100 - n, value, decimals, slack)) derived = hit("derived");
      else if (f.kind === "duration" && f.unit === "years" && /^[^.;]{0,40}?month/i.test(text.slice(end, end + 45)) && roundsTo(n / 12, value, decimals, slack)) derived = hit("derived");
      else if (f.kind === "duration" && f.unit === "months" && /^[^.;]{0,25}?year/i.test(text.slice(end, end + 30)) && roundsTo(n * 12, value, decimals, slack)) derived = hit("derived");
    }
  }
  return derived;
}

function differenceOf(f: CitedFigure, source: SourceRecord): Hit | undefined {
  if (f.values.length !== 1 || !/\b(?:points?|difference|fewer|more|extra|gain|longer|added|improve\w*)\b/i.test(f.sentence)) return;
  for (const { part, text } of source.texts) {
    if (part !== "abstract" && part !== "registry") continue;
    const nums = [...text.matchAll(NUMBER)].filter(m => unitFits(f.kind, f.unit, text, m.index + m[0].length, m[1]!));
    for (let i = 1; i < nums.length; i++) {
      const [a, b] = [nums[i - 1]!, nums[i]!];
      if (b.index - a.index < 120 && roundsTo(Math.abs(num(a[1]!) - num(b[1]!)), f.values[0]!, f.decimals[0]!, 0))
        return { at: a.index, how: "derived", part, excerpt: text.slice(Math.max(0, a.index - 100), b.index + 60).trim() };
    }
  }
}

function checkAgainst(f: CitedFigure, source: SourceRecord): { how: Hit["how"]; excerpt: string } | undefined {
  const hits = f.values.map((v, i) => findValue(v, f.decimals[i]!, f, source));
  if (hits.every(Boolean)) return { how: hits.some(h => h!.how === "derived") ? "derived" : "printed", excerpt: hits[0]!.excerpt };
  return differenceOf(f, source);
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const COMMON = new Set("patients patient treatment treated therapy cancer cancers study trial disease people survival months years after before compared results result with without chemotherapy surgery radiation immunotherapy combined median group groups longer shorter better during against option options whether should would could another tumour tumours tumor tumors review shows showed found women their cells" .split(" "));

function checkIdentifier(x: CitedIdentifier, source: SourceRecord, related: SourceRecord[], answer: string): Finding {
  const base = { subject: "identifier" as const, text: x.kind === "label" ? "Drug label" : x.id.replace(/^(PMID|DOI):/, "$1 "), start: x.start, kind: x.kind, source: x.id };
  const name = source.title ? `“${source.title.replace(/\.$/, "")}”${source.year ? ` (${source.year})` : ""}` : "";
  if (source.state === "unreachable") return { ...base, status: "unreachable", detail: "The public record could not be reached, so this identifier was not checked." };
  if (source.state === "missing") return { ...base, status: "missing-record", detail: "No public record has this identifier." };
  if (x.linkTarget) return { ...base, status: "wrong-study", detail: `The link opens ${x.linkTarget}, a different paper from the one written.` };
  if (source.retracted) return { ...base, status: "retracted", detail: `${name} has been retracted.`, excerpt: name };
  const all = [source, ...related];
  const line = answer.slice(answer.lastIndexOf("\n", x.start) + 1, (answer.indexOf("\n", x.start) + 1 || answer.length + 1) - 1);
  // A bullet leans on the lines above it for its subject, so the drug may be named there and not beside the number.
  const section = answer.slice(Math.max(answer.lastIndexOf("\n## ", x.start), x.start - 500, 0), x.start) + line;
  const studyName = /^(?:about|around|nearly|only|just|some|roughly|over|under)\b/i.test(x.studyName ?? "") ? undefined : x.studyName;
  if (studyName) {
    const want = squash(studyName);
    if (!all.some(s => s.texts.some(t => squash(t.text).includes(want)))) {
      // Abstracts often omit the acronym. Only call it the wrong study when the subject does not match either.
      if (!sharesSubject(section, source)) return { ...base, status: "wrong-study", detail: `Cited as ${studyName}, but the record is ${name}.`, excerpt: name };
    }
  } else if (!isLinkList(line) && !sharesSubject(section, source)) return { ...base, status: "wrong-study", detail: `The sentence does not match the record, which is ${name}.`, excerpt: name };
  if (x.kind === "nct" && /\b(?:recruiting|enrolling|open to|now open|still open)\b/i.test(line) && source.trialStatus && !/^(?:RECRUITING|NOT_YET_RECRUITING|ENROLLING_BY_INVITATION)$/.test(source.trialStatus))
    return { ...base, status: "status-conflict", detail: `Described as open, but the registry says ${source.trialStatus.toLowerCase().replace(/_/g, " ")}.`, excerpt: name };
  return { ...base, status: "verified", detail: name };
}

/** A closing "Sources: a · b · c" line names pages, not findings. */
const isLinkList = (line: string) => /^\W*sources?\b/i.test(line) || (line.match(/\]\(/g) ?? []).length >= 3;

function sharesSubject(line: string, source: SourceRecord) {
  const words = new Set((normalise(line).toLowerCase().match(/[a-z][a-z0-9-]{4,}/g) ?? []).filter(w => !COMMON.has(w)));
  if (words.size < 2) return true;
  const text = source.texts.filter(t => t.part !== "full-text").map(t => t.text.toLowerCase()).join(" ");
  return [...words].some(w => text.includes(w.replace(/s$/, "")));
}

const LABEL: Record<CitedFigure["kind"], string> = { "hazard-ratio": "hazard ratio", interval: "interval", duration: "time", percent: "percentage", count: "number of people" };

export async function verifyAnswer(answer: string, read: SourceReader, opts: { chartText?: string } = {}): Promise<VerificationReport> {
  const identifiers = extractIdentifiers(answer);
  const figures = extractFigures(answer, opts.chartText);
  const records = new Map<string, SourceRecord>();
  await Promise.all(identifiers.map(async x => { records.set(x.id, await read(x.id)); }));
  // The registry entry a paper names is the same study: its posted results can confirm the paper's figures.
  const linked = new Map<string, SourceRecord[]>();
  await Promise.all([...records.values()].map(async r => { linked.set(r.id, (await Promise.all(r.linkedTrials.slice(0, 2).map(read))).filter(t => t.state === "found")); }));
  // And a figure cited to a registry entry can be printed in that trial's own paper, when the answer cites it too.
  const papersOf = (id: string) => id.startsWith("NCT") ? [...records.values()].filter(r => r.linkedTrials.includes(id)) : [];
  const family = (id: string) => [records.get(id)!, ...(linked.get(id) ?? []), ...papersOf(id)].filter(r => r?.state === "found");

  const findings: Finding[] = identifiers.map(x => checkIdentifier(x, records.get(x.id)!, linked.get(x.id) ?? [], normalise(answer)));

  for (const f of figures) {
    const base = { subject: "figure" as const, text: f.text, start: f.start, kind: f.kind };
    if (f.kind === "interval" && f.values[0]! > f.values[1]!) { findings.push({ ...base, status: "mismatch", detail: "The lower limit is above the upper limit." }); continue; }
    if (!f.sources.length) { findings.push({ ...base, status: "no-source", detail: `This ${LABEL[f.kind]} has no study beside it to check against.` }); continue; }
    let done: Finding | undefined;
    for (const id of f.sources) for (const r of family(id)) {
      if (done) break;
      const hit = checkAgainst(f, r);
      if (!hit) continue;
      const printed = hit.excerpt;
      const said = f.kind === "duration" || f.kind === "hazard-ratio" ? [OVERALL.test(f.sentence), EVENT_FREE.test(f.sentence)] : [false, false];
      const shown = [OVERALL.test(printed), EVENT_FREE.test(printed)];
      // Same number, other outcome: the answer says people lived this long and the paper says the cancer was held this long.
      if ((said[0] && !said[1] && shown[1] && !shown[0]) || (said[1] && !said[0] && shown[0] && !shown[1]))
        done = { ...base, status: "mismatch", source: id, detail: "The number is in the study, but beside a different outcome from the one described.", excerpt: printed };
      else done = { ...base, status: hit.how === "printed" ? "verified" : "derived", source: id, detail: hit.how === "printed" ? "Printed in the study." : "Follows by arithmetic from a number in the study.", excerpt: printed };
    }
    // A label or a whole paper holds almost every small whole number. Only a telling one (a decimal or a pair) points to
    // another study from its full text; for the rest, look only in that study's abstract or registry entry.
    const telling = f.values.length > 1 || f.decimals.some(d => d > 0) || f.sources.every(id => records.get(id)?.readInFull);
    if (!done) for (const id of records.keys()) {
      if (done || f.sources.includes(id) || id.startsWith("LABEL:")) continue;
      for (const r of family(id)) {
        const hit: ReturnType<typeof checkAgainst> = done ? undefined : checkAgainst(f, telling ? r : { ...r, texts: r.texts.filter(t => t.part !== "full-text") });
        if (hit) done = { ...base, status: "wrong-source", source: id, detail: `Found in ${id.replace(":", " ")}, not in the study beside it.`, excerpt: hit.excerpt };
      }
    }
    if (!done) {
      const readable = f.sources.flatMap(family);
      const full = readable.length > 0 && f.sources.every(id => records.get(id)?.readInFull);
      done = !readable.length
        ? { ...base, status: "unreachable", detail: "None of the studies beside this number could be read." }
        : { ...base, status: full ? "mismatch" : "unverified", source: f.sources[0],
            detail: full ? "The cited paper was read in full and does not print this number." : "Only the abstract or registry entry could be read, and it does not print this number." };
    }
    findings.push(done);
    // Its own telling number is better proof of the right paper than shared words are.
    if (telling && done.status === "verified") for (const x of findings) if (x.subject === "identifier" && x.status === "wrong-study" && x.source === done.source && x.detail.startsWith("The sentence")) {
      x.status = "verified"; x.detail = x.excerpt ?? ""; delete x.excerpt;
    }
  }

  findings.sort((a, b) => a.start - b.start);
  const confirmed = findings.filter(f => isConfirmed(f.status)).length;
  return {
    findings,
    studies: identifiers.map(x => { const r = records.get(x.id)!; return { id: x.id, title: r.title, year: r.year, journal: r.journal, url: r.url, state: r.state }; }),
    counts: { identifiers: identifiers.length, figures: figures.length, confirmed, flagged: findings.length - confirmed },
    words: proseWords(answer),
    verdict: !findings.length ? "nothing-to-check" : confirmed === findings.length ? "clear" : "flagged",
  };
}

export const flagged = (r: VerificationReport) => r.findings.filter(f => !isConfirmed(f.status));
