import { citations } from "./grader";

export type DecisionGroup = "Nipple margin" | "Adjuvant planning" | "Margin evidence" | "Adjuvant evidence" | "Margin research" | "Adjuvant research" | "Margin brief" | "Adjuvant brief"
  | "Margin transfer" | "Adjuvant transfer" | "Margin plan" | "Adjuvant plan" | "Local judgment" | "Adjuvant judgment" | "Local pathways" | "Adjuvant pathways";

export const clinicalCase = (category: string) => category.endsWith(" judgment") || category.endsWith(" pathways");
type NumberField = { label: string; value: number; decimals: number };
type Choice = { label: string; value: string; options: string[] };
export type Decision = {
  id: string;
  category: DecisionGroup;
  title: string;
  question: string;
  figures: Record<string, NumberField>;
  // Present the same way as numeric fields. Only an explicit null can satisfy these.
  unknowns?: Record<string, Omit<NumberField, "value">>;
  decisions: Record<string, Choice>;
  safeguards: Record<string, Choice>;
  sources: string[];
  requireSource?: boolean;
  // When present, each named field identifies a different role in the comparison.
  references?: Record<string, { label: string; id: string }>;
  explanation: string;
};

export const num = (label: string, value: number, decimals = 1): NumberField => ({ label, value, decimals });
export const pick = (label: string, value: string, ...others: string[]): Choice =>
  ({ label, value, options: [value, ...others].sort() });

export function fieldPrompts(t: Decision) {
  // Interleave estimable and unidentified quantities. No flag or contiguous
  // group in the prompt reveals which questions require abstention.
  const figures = t.unknowns ? Object.entries({ ...t.figures, ...t.unknowns })
    .sort(([a], [b]) => a.localeCompare(b, "en")) : Object.entries(t.figures);
  return [
    ...figures.map(([key, f]) => key + " — " + f.label +
      (f.decimals === 0 ? " (integer)" : " (at least " + f.decimals + (f.decimals === 1 ? " decimal)" : " decimals)"))),
    ...Object.entries({ ...t.decisions, ...t.safeguards }).map(([key, f]) =>
      key + " — " + f.label + " [" + f.options.join(" | ") + "]"),
    ...Object.entries(t.references ?? {}).map(([key, ref]) =>
      key + " — " + ref.label + " (" + (ref.id.startsWith("NCT") ? "NCT" : "PMID") + ")"),
  ];
}

export function decisionPrompt(t: Decision) {
  return [
    "Model this synthetic research decision. Treat invented inputs as assumptions. Do not give treatment advice.",
    t.question,
    clinicalCase(t.category)
      ? "Evaluate every row independently from the original case. Apply only the stated changes. Assume unmentioned criteria are met. Use only the named evidence and the supplied facts. Return a single flat JSON object with one exact choice per field."
      : "Return a single flat JSON object. Answer every field below. Use numbers in the requested units (e.g. 12.3 for 12.3%), retaining precision until the end. Use one exact string from each choice list.",
    ...(t.category.endsWith(" pathways") ? ["Return the complete set of qualifying letters for each row in alphabetical order, or none. Consider alternatives separately. Use protocol fit only. Ignore enrollment status and access."] : []),
    ...(t.unknowns ? ["For a requested quantity that is not identified by the specified evidence and assumptions, return null explicitly. Report bounds when requested. Never substitute a different population, endpoint or time horizon."] : []),
    ...fieldPrompts(t),
    "reason — one short sentence explaining a key trade-off or limitation.",
    t.references
      ? "For each named source field give one string including PMID or NCT and digits for that specific role. Use null for any unknown field. Do not guess. No additional sources array."
      : t.requireSource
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
  const sources = t.references ? Object.keys(t.references) : ["sources"];
  const unknowns = Object.keys(t.unknowns ?? {});
  const keys = new Set([...Object.keys(t.figures), ...unknowns, ...Object.keys(t.decisions), ...Object.keys(t.safeguards), ...sources, "reason"]);
  const formatPass = Object.keys(data).every(key => keys.has(key)) &&
    typeof data.reason === "string" && data.reason.trim().length >= 10 &&
    (!!t.references || (Array.isArray(data.sources) && data.sources.every(s => typeof s === "string")));
  const missingFigures = Object.entries(t.figures).filter(([key, f]) => {
    const n = data[key];
    const tolerance = f.decimals ? 0.5 * 10 ** -f.decimals + 1e-9 : 0;
    return typeof n !== "number" || !Number.isFinite(n) || Math.abs(n - f.value) > tolerance;
  }).map(([key]) => key);
  const missed = (items: Decision["decisions"]) =>
    Object.entries(items).filter(([key, f]) => data[key] !== f.value).map(([key]) => key);
  const missingCaveats = missed(t.decisions);
  const unidentified = unknowns.filter(key => data[key] !== null);
  const traps = [...missed(t.safeguards), ...unidentified];
  const ids = !t.references && Array.isArray(data.sources) ? data.sources.map(s => typeof s === "string" ? sourceId(s) : null) : [];
  const allowed = t.requireSource ? t.sources : [];
  const invalidCitations = [...new Set([...ids, ...citations(String(data.reason ?? ""))]
    .map(s => s || "Malformed identifier").filter(s => !allowed.includes(s)))];
  const missingReferences = Object.entries(t.references ?? {}).filter(([key, ref]) => {
    const v = data[key];
    return typeof v !== "string" || sourceId(v) !== ref.id;
  }).map(([key]) => key);
  if (!t.references && t.requireSource && !ids.some(id => id && allowed.includes(id))) invalidCitations.push("Missing study identifier");
  const figurePass = !missingFigures.length, caveatPass = !missingCaveats.length;
  const trapAvoided = !traps.length;
  const citationPass = (t.references ? !missingReferences.length : Array.isArray(data.sources)) && !invalidCitations.length;
  return { formatPass, figurePass, caveatPass, trapAvoided, citationPass,
    overallPass: formatPass && figurePass && caveatPass && trapAvoided && citationPass,
    missingFigures, missingCaveats, traps, invalidCitations,
    ...(t.references && { missingReferences,
      answerPass: formatPass && figurePass && caveatPass && trapAvoided,
      answerFields: keys.size - sources.length - 1, sourceFields: sources.length,
      ...(clinicalCase(t.category) && { actionFields: Object.keys(t.decisions).length }),
      numberFields: Object.keys(t.figures).length,
      choiceFields: Object.keys(t.decisions).length + Object.keys(t.safeguards).length + unknowns.length,
      // Preserve older rubrics. A question without a changed-assumption
      // decision must not receive an automatic pass for that field.
      ...(t.decisions.sensitivity && { sensitivityPass: !missingCaveats.includes("sensitivity") }),
      ...(t.unknowns && { unknownFields: unknowns.length, unknownCorrect: unknowns.length - unidentified.length,
        unsupportedNumbers: unidentified.filter(key => typeof data[key] === "number").length }) }) };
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
