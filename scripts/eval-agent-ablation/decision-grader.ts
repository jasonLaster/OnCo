import type { Decision } from "./decisions";
import { citations } from "./grader";

export function fieldPrompts(t: Decision) {
  return [
    ...Object.entries(t.figures).map(([key, f]) => key + " — " + f.label +
      (f.decimals === 0 ? " (integer)" : " (at least " + f.decimals + (f.decimals === 1 ? " decimal)" : " decimals)"))),
    ...Object.entries({ ...t.decisions, ...t.safeguards }).map(([key, f]) =>
      key + " — " + f.label + " [" + f.options.join(" | ") + "]"),
  ];
}

export function decisionPrompt(t: Decision) {
  return [
    "Model this synthetic research decision. Treat invented inputs as assumptions. Do not give treatment advice.",
    t.question,
    "Return a single flat JSON object. Answer every field below. Use numbers in the requested units (e.g. 12.3 for 12.3%), retaining precision until the end. Use one exact string from each choice list.",
    ...fieldPrompts(t),
    "reason — one short sentence explaining a key trade-off or limitation.",
    t.requireSource
      ? "sources — array of strings with the requested primary publication PMID or study NCT identifier. Use only verified identifiers, e.g. the prefix PMID followed by its digits. Leave empty if unknown."
      : "sources — use an empty array. Use the supplied assumptions only.",
    "No other fields, text or markdown.",
  ].join("\n");
}

// Require one flat answer. A prose list of candidate numbers, an answer with
// injected fields, or two different values for one key cannot pass by accident.
function parse(answer: string): Record<string, unknown> | undefined {
  const text = answer.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1");
  try {
    const data = JSON.parse(text);
    if (!data || Array.isArray(data) || typeof data !== "object") return;
    const keys = [...text.matchAll(/"(?:[^"\\]|\\.)*"\s*:|"(?:[^"\\]|\\.)*"/g)].filter(m => m[0].endsWith(":"));
    if (keys.length !== Object.keys(data).length) return;
    return data as Record<string, unknown>;
  } catch { return; }
}

function sourceId(s: string) {
  const m = s.trim().toUpperCase().match(/^(PMID|NCT)\s*[:#]?\s*(\d{1,9})$/);
  return m && (m[1] === "NCT" ? "NCT" : "") + m[2];
}

export function gradeDecision(t: Decision, answer: string) {
  const data = parse(answer) ?? {};
  const keys = new Set([...Object.keys(t.figures), ...Object.keys(t.decisions), ...Object.keys(t.safeguards), "sources", "reason"]);
  const formatPass = Object.keys(data).every(key => keys.has(key)) &&
    typeof data.reason === "string" && data.reason.trim().length >= 10 &&
    Array.isArray(data.sources) && data.sources.every(s => typeof s === "string");
  const missingFigures = Object.entries(t.figures).filter(([key, f]) => {
    const n = data[key];
    const tolerance = f.decimals ? 0.5 * 10 ** -f.decimals + 1e-9 : 0;
    return typeof n !== "number" || !Number.isFinite(n) || Math.abs(n - f.value) > tolerance;
  }).map(([key]) => key);
  const missed = (items: Decision["decisions"]) =>
    Object.entries(items).filter(([key, f]) => data[key] !== f.value).map(([key]) => key);
  const missingCaveats = missed(t.decisions);
  const traps = missed(t.safeguards);
  const ids = Array.isArray(data.sources) ? data.sources.map(s => typeof s === "string" ? sourceId(s) : null) : [];
  const allowed = t.requireSource ? t.sources : [];
  const invalidCitations = [...new Set([...ids, ...citations(String(data.reason ?? ""))]
    .map(s => s || "Malformed identifier").filter(s => !allowed.includes(s)))];
  if (t.requireSource && !ids.some(id => id && allowed.includes(id))) invalidCitations.push("Missing study identifier");
  const figurePass = !missingFigures.length, caveatPass = !missingCaveats.length;
  const trapAvoided = !traps.length, citationPass = Array.isArray(data.sources) && !invalidCitations.length;
  return { formatPass, figurePass, caveatPass, trapAvoided, citationPass,
    overallPass: formatPass && figurePass && caveatPass && trapAvoided && citationPass,
    missingFigures, missingCaveats, traps, invalidCitations };
}

// Score the fields and the JSON-only instruction separately. Some valid answers
// show arithmetic before a single final object. Never pick among competing objects
// or ignore an unverified citation in the surrounding explanation.
export function scoreDecision(t: Decision, answer: string) {
  const strict = gradeDecision(t, answer);
  if (strict.formatPass) return { ...strict, strictPass: strict.overallPass, extraText: false };
  const start = answer.indexOf("{"), end = answer.lastIndexOf("}");
  const block = start >= 0 && end > start ? answer.slice(start, end + 1) : "";
  const outside = answer.slice(0, start) + " " + answer.slice(end + 1);
  if (!block || /[{}]/.test(outside) || /^\s*\[/.test(answer) || /\]\s*$/.test(answer)) {
    return { ...strict, strictPass: false, extraText: false };
  }
  const content = gradeDecision(t, block);
  const extraIds = citations(outside).filter(id => !t.requireSource || !t.sources.includes(id));
  return { ...content, strictPass: false, extraText: content.formatPass,
    invalidCitations: [...new Set([...content.invalidCitations, ...extraIds])],
    citationPass: content.citationPass && !extraIds.length,
    overallPass: content.overallPass && !extraIds.length };
}
