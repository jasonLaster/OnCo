"use node";

// Natural-language claim filter search.
//
// `parseClaimQuery` turns a free-text question ("adjuvant TNBC pembrolizumab
// safety") into the structured filters the Claims list already understands.
// The model is only ever a *proposer*: every value it returns is checked
// against the live facet taxonomy (`validateParsedFilters`), and anything that
// is not a real canonical slug is dropped. Without a gateway key, or when the
// gateway errors or times out, `fallbackParseQuery` produces the same shape
// deterministically, so the search bar always works.
//
// Convex env vars: AI_GATEWAY_API_KEY (required for AI mode), AI_GATEWAY_MODEL
// (optional, default google/gemini-2.5-flash), AI_GATEWAY_URL (optional).

import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";

const overview = makeFunctionReference("explorer:overview");

export const DEFAULT_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";
export const DEFAULT_MODEL = "google/gemini-2.5-flash";
export const GATEWAY_TIMEOUT_MS = 12_000;

/** Facet key (as returned by the filter) -> key inside `claimFacets`. */
export const FACET_KEYS = {
  cancer: "cancers",
  subtype: "subtypes",
  setting: "settings",
  stage: "stages",
  rcb: "rcb",
  drug: "drugs",
  target: "targets",
  payload: "payloads",
  endpoint: "endpoints",
  claimKind: "claimKinds",
};

/** The signals `explorer:searchClaims` understands (`clinical` hides trial-conduct claims). */
export const SIGNALS = ["clinical", "efficacy", "safety", "conduct"];
export const SORTS = ["priority", "newest", "relevance"];
const BOOLEAN_KEYS = ["onlyDecisions", "onlyConflicts", "hideZero"];

// Lists longer than this are trimmed to the top entries (they arrive sorted by
// claim count) plus anything the query mentions.
const PROMPT_LIST_CAP = 60;

const norm = s =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
const slugKey = s => norm(s).replace(/ /g, "-");

/**
 * Clinical shorthand -> canonical slug candidates, per filter. The first
 * candidate present in the live facets wins; an alias to a slug that does not
 * exist in this corpus is simply ignored.
 */
export const ALIASES = {
  subtype: {
    tnbc: ["triple-negative"],
    "triple negative": ["triple-negative"],
    "her2+": ["her2-positive"],
    "her2 positive": ["her2-positive"],
    "her2-low": ["her2-low"],
    "hr+": ["hr-positive-her2-negative"],
    "hr+/her2-": ["hr-positive-her2-negative"],
    "hr positive": ["hr-positive-her2-negative"],
    brca: ["brca-mutated", "brca-mutant", "brca"],
    "brca1/2": ["brca-mutated", "brca-mutant", "brca"],
    "egfr+": ["egfr-sensitizing"],
    "kras g12c": ["kras-g12c"],
  },
  drug: {
    pembro: ["pembrolizumab"],
    keytruda: ["pembrolizumab"],
    nivo: ["nivolumab"],
    opdivo: ["nivolumab"],
    atezo: ["atezolizumab"],
    durva: ["durvalumab"],
    ipi: ["ipilimumab"],
    "t-dxd": ["trastuzumab-deruxtecan"],
    tdxd: ["trastuzumab-deruxtecan"],
    enhertu: ["trastuzumab-deruxtecan"],
    "t-dm1": ["trastuzumab-emtansine", "ado-trastuzumab-emtansine"],
    tdm1: ["trastuzumab-emtansine", "ado-trastuzumab-emtansine"],
    kadcyla: ["trastuzumab-emtansine", "ado-trastuzumab-emtansine"],
    sg: ["sacituzumab-govitecan"],
    trodelvy: ["sacituzumab-govitecan"],
    "dato-dxd": ["datopotamab-deruxtecan"],
    osi: ["osimertinib"],
    tagrisso: ["osimertinib"],
    cape: ["capecitabine"],
    xeloda: ["capecitabine"],
    lynparza: ["olaparib"],
  },
  endpoint: {
    os: ["overall-survival"],
    pfs: ["progression-free-survival"],
    orr: ["objective-response"],
    efs: ["event-free-survival"],
    dfs: ["disease-free-survival"],
    idfs: ["invasive-disease-free-survival"],
    ddfs: ["distant-disease-free-survival"],
    rfs: ["recurrence-free-survival"],
    pcr: ["pathologic-complete-response"],
    survival: ["overall-survival"],
    "overall survival": ["overall-survival"],
    "progression free survival": ["progression-free-survival"],
    "pathologic complete response": ["pathologic-complete-response"],
    "adverse event": ["adverse-event"],
    "adverse events": ["adverse-event"],
    ae: ["adverse-event"],
    aes: ["adverse-event"],
    toxicity: ["adverse-event"],
  },
  rcb: {
    pcr: ["pcr"],
    "rcb-i": ["rcb-i"],
    "rcb 1": ["rcb-i"],
    "rcb-ii": ["rcb-ii"],
    "rcb 2": ["rcb-ii"],
    "rcb-iii": ["rcb-iii"],
    "rcb 3": ["rcb-iii"],
    "any rcb": ["rcb-any"],
    "residual cancer burden": ["rcb-any"],
  },
  setting: {
    adjuvant: ["adjuvant"],
    neoadjuvant: ["neoadjuvant"],
    metastatic: ["metastatic"],
    mbc: ["metastatic"],
    "first line": ["first-line", "metastatic-first-line"],
    "1l": ["first-line", "metastatic-first-line"],
    "later line": ["later-line", "metastatic-later-line"],
    maintenance: ["maintenance", "metastatic-maintenance"],
  },
  cancer: {
    nsclc: ["non-small-cell-lung-cancer", "nsclc"],
    sclc: ["small-cell-lung-cancer", "sclc"],
    crc: ["colorectal-cancer"],
    hcc: ["hepatocellular-carcinoma"],
    aml: ["acute-myeloid-leukemia"],
    cll: ["chronic-lymphocytic-leukemia"],
    dlbcl: ["diffuse-large-b-cell-lymphoma"],
    "breast cancer": ["breast-cancer", "breast"],
    "lung cancer": ["lung-cancer", "lung"],
  },
  claimKind: {},
  target: { her2: ["her2"], trop2: ["trop2"], pdl1: ["pd-l1"], "pd-l1": ["pd-l1"], pd1: ["pd-1"], "pd-1": ["pd-1"] },
  payload: {},
};

/** Phrases that imply a signal / scope toggle rather than a facet value. */
const SIGNAL_PHRASES = [
  [/\b(safety|toxicit(?:y|ies)|adverse events?|side effects?|aes?)\b/i, "safety"],
  [/\b(efficacy|survival|response|effective(?:ness)?)\b/i, "efficacy"],
  [/\b(trial conduct|treatment discontinuation|adherence)\b/i, "conduct"],
];
const DECISION_RE = /\b(decision(?:s| models?| claims?)?|in decision models?)\b/i;
const CONFLICT_RE = /\b(conflict(?:s|ing)?|contradict(?:ion|ory|ing|s)?|disagree(?:ment|ing)?)\b/i;
const NONZERO_RE = /\b(hide|exclude|without|no) (?:zero|empty)[- ]?(?:count|event)s?\b/i;
const NEWEST_RE = /\b(newest|latest|most recent|recent)\b/i;

const isObject = x => x && typeof x === "object" && !Array.isArray(x);
const options = (facets, key) => {
  const list = facets?.[FACET_KEYS[key]];
  return Array.isArray(list) ? list.filter(o => o && typeof o.value === "string") : [];
};

/** Resolve a raw string to a canonical facet value, or undefined when none matches. */
export function resolveFacetValue(key, raw, facets) {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const opts = options(facets, key);
  if (opts.length === 0) return undefined;
  const lower = raw.trim().toLowerCase();
  const exact = opts.find(o => o.value === raw.trim() || o.value.toLowerCase() === lower);
  if (exact) return exact.value;
  const slugged = slugKey(raw);
  const bySlug = opts.find(o => o.value.toLowerCase() === slugged);
  if (bySlug) return bySlug.value;
  const byLabel = opts.find(o => o.label && norm(o.label) === norm(raw));
  if (byLabel) return byLabel.value;
  const alias = ALIASES[key]?.[norm(raw)] ?? ALIASES[key]?.[lower];
  if (alias) {
    for (const candidate of alias) {
      const hit = opts.find(o => o.value.toLowerCase() === candidate);
      if (hit) return hit.value;
    }
  }
  // Stages arrive as "Stage III" or "iii".
  if (key === "stage") {
    const m = norm(raw).match(/^(?:stage )?(iv|iii|ii|i|[1-4])$/);
    if (m) {
      const roman = { 1: "I", 2: "II", 3: "III", 4: "IV" }[m[1]] ?? m[1].toUpperCase();
      return opts.find(o => o.value.toUpperCase() === roman)?.value;
    }
  }
  return undefined;
}

function resolveSignal(raw) {
  if (typeof raw !== "string") return undefined;
  const s = norm(raw);
  if (SIGNALS.includes(s)) return s;
  if (/^(safety|toxicity|ae|aes|adverse events?|side effects?)$/.test(s)) return "safety";
  if (/^(efficacy|survival|response)$/.test(s)) return "efficacy";
  return undefined;
}

function resolveSort(raw) {
  const s = norm(raw);
  if (SORTS.includes(s)) return s;
  if (/^(latest|recent|most recent)$/.test(s)) return "newest";
  return undefined;
}

const truthy = x => x === true || x === "true" || x === 1 || x === "1";

function describe(filters, facets) {
  const parts = [];
  for (const key of Object.keys(FACET_KEYS)) {
    const value = filters[key];
    if (!value) continue;
    const opt = options(facets, key).find(o => o.value === value);
    parts.push(opt?.label ?? value);
  }
  if (filters.signal) parts.push(`${filters.signal} signal`);
  if (filters.onlyDecisions) parts.push("in decision models");
  if (filters.onlyConflicts) parts.push("with source conflicts");
  if (filters.hideZero) parts.push("zero-count hidden");
  if (filters.q) parts.push(`text “${filters.q}”`);
  return parts;
}

const countApplied = f =>
  Object.keys(FACET_KEYS).filter(k => f[k]).length +
  (f.signal ? 1 : 0) +
  BOOLEAN_KEYS.filter(k => f[k]).length +
  (f.q ? 1 : 0) +
  (f.sort ? 1 : 0);

/**
 * Strict allowlist. Every facet value must resolve to a canonical slug in
 * `facets`; anything else is dropped. A rejected value that is a plain phrase
 * is kept as free-text `q` (the server searches claim text), a hallucinated
 * slug-looking string is not.
 */
export function validateParsedFilters(raw, facets) {
  const input = isObject(raw?.filters) ? raw.filters : isObject(raw) ? raw : {};
  const filters = {};
  const rejected = [];
  for (const key of Object.keys(FACET_KEYS)) {
    const value = input[key];
    if (value == null || value === "") continue;
    const resolved = resolveFacetValue(key, value, facets);
    if (resolved) filters[key] = resolved;
    else rejected.push({ key, value: String(value) });
  }
  const signal = resolveSignal(input.signal);
  if (signal) filters.signal = signal;
  for (const key of BOOLEAN_KEYS) if (truthy(input[key])) filters[key] = true;
  const sort = resolveSort(input.sort);
  if (sort) filters.sort = sort;

  const terms = [];
  if (typeof input.q === "string" && input.q.trim()) terms.push(input.q.trim().replace(/\s+/g, " ").slice(0, 120));
  for (const { value } of rejected) {
    // "unknown-slug-looking" values are hallucinations; keep only readable phrases.
    if (/^[A-Za-z0-9][A-Za-z0-9 .+/-]{1,40}$/.test(value) && /[a-z]{3}/i.test(value) && !/^[a-z0-9]+(-[a-z0-9]+)+$/.test(value)) {
      if (!terms.some(t => t.toLowerCase() === value.toLowerCase())) terms.push(value.trim());
    }
  }
  const q = terms.join(" ").trim().slice(0, 160);
  if (q) filters.q = q;
  return { filters, rejected };
}

function tokens(query) {
  return norm(query)
    .split(" ")
    .filter(t => t.length > 1);
}

/**
 * Facet entries that the query mentions (by slug, label, or a distinctive word
 * of the slug), used to protect them from prompt trimming. A word shared by
 * many entries ("drug", "cancer") says nothing, so it is ignored.
 */
function mentioned(key, query, facets) {
  const q = ` ${norm(query)} `;
  const toks = new Set(tokens(query));
  const opts = options(facets, key);
  const partCount = new Map();
  for (const o of opts)
    for (const part of new Set(o.value.toLowerCase().split("-"))) partCount.set(part, (partCount.get(part) ?? 0) + 1);
  return opts.filter(o => {
    const slug = o.value.toLowerCase();
    if (q.includes(` ${norm(slug)} `)) return true;
    if (o.label && q.includes(` ${norm(o.label)} `)) return true;
    return slug.split("-").some(part => part.length > 3 && toks.has(part) && (partCount.get(part) ?? 0) <= 8);
  });
}

const SMALL_ENUMS = ["subtype", "setting", "stage", "rcb", "target", "payload", "endpoint", "claimKind"];

// Vaccine protection and immune responses do not imply a tumour response.
function vaccineWithoutTumourResponse(phrase) {
  return /\bvaccin(?:es?|ations?)\b/.test(phrase) &&
    !/\b(?:orr|objective (?:tumou?r )?responses?|tumou?r responses?|overall response rates?)\b/.test(phrase);
}

export function buildPrompt(query, facets) {
  const lines = [];
  for (const key of Object.keys(FACET_KEYS)) {
    const opts = options(facets, key);
    if (opts.length === 0) continue;
    let shown = opts;
    if (!SMALL_ENUMS.includes(key) && opts.length > PROMPT_LIST_CAP) {
      const keep = new Map();
      for (const o of mentioned(key, query, facets)) keep.set(o.value, o);
      for (const o of opts) {
        if (keep.size >= PROMPT_LIST_CAP) break;
        keep.set(o.value, o);
      }
      shown = [...keep.values()];
    }
    lines.push(`${key}: ${shown.map(o => (o.label && norm(o.label) !== norm(o.value) ? `${o.value} (${o.label})` : o.value)).join(", ")}`);
  }
  const system = [
    "You convert a clinician's or patient's search phrase into filters for a cited oncology claim database.",
    "Reply with a single JSON object and nothing else. Use ONLY the allowed slugs below, exactly as written. Never invent a slug.",
    "If part of the phrase has no matching slug, put the words in `q` as free text. Omit any key you are not sure about.",
    "Only set rcb-any for explicit RCB or residual cancer burden. Never infer it from residual disease, MRD or ctDNA.",
    ...(vaccineWithoutTumourResponse(norm(query))
      ? ["Vaccine effectiveness is not objective-response. Keep the vaccine, condition and location in q. Use the specific cancer site if known."]
      : []),
    "Keys: cancer, subtype, setting, stage, rcb, drug, target, payload, endpoint, claimKind, signal, onlyDecisions, onlyConflicts, hideZero, sort, q.",
    `signal is one of: ${SIGNALS.join(", ")} (safety = toxicity / adverse events; efficacy = survival and response).`,
    "onlyDecisions, onlyConflicts and hideZero are booleans: onlyDecisions for claims used in decision models, onlyConflicts for conflicting or contradictory sources.",
    `sort is one of: ${SORTS.join(", ")}; use newest only when asked for recent results.`,
    'Add "explanation": one short sentence saying which filters you applied.',
    "Abbreviations: TNBC = triple-negative; HER2+ = her2-positive; OS = overall-survival; PFS = progression-free-survival; pCR = pathologic-complete-response; AE or toxicity = signal safety; pembro = pembrolizumab; T-DXd = trastuzumab-deruxtecan; SG = sacituzumab-govitecan.",
    "",
    "Allowed values:",
    ...lines,
  ].join("\n");
  return { system, user: `Search phrase: ${String(query).trim().slice(0, 500)}` };
}

// An outcome being predicted is not the patient's current treatment setting.
// A generic vaccine question does not specify a particular vaccine formulation.
function removeUnrequestedFilters(filters, text) {
  const phrase = norm(text);
  let corrected = false;
  if (filters.endpoint === "objective-response" && vaccineWithoutTumourResponse(phrase)) {
    delete filters.endpoint;
    corrected = true;
  }
  if (filters.rcb === "rcb-any" && !/\b(?:rcb|residual cancer burden)\b/.test(phrase)) {
    delete filters.rcb;
    corrected = true;
  }
  if (filters.setting === "relapse" && /\b(?:predict(?:s|ing)?|prediction of|risk of) relapse\b/.test(phrase)) {
    delete filters.setting;
    corrected = true;
  }
  if (filters.drug === "hpv-bivalent-vaccine" && /\bhpv vaccine\b/.test(phrase) && !/\b(?:bivalent|cervarix)\b/.test(phrase)) {
    delete filters.drug;
    if (!/\bhpv\b/i.test(filters.q ?? "")) filters.q = ("HPV vaccine " + (filters.q ?? "")).trim().slice(0, 160);
    corrected = true;
  }
  return corrected;
}

/** Deterministic parser: longest alias/label/slug match per facet, plus signal and scope phrases. */
export function fallbackParseQuery(query, facets) {
  const text = String(query ?? "");
  const padded = ` ${norm(text)} `;
  const filters = {};
  const used = [];
  for (const key of Object.keys(FACET_KEYS)) {
    const candidates = [];
    for (const o of options(facets, key)) {
      for (const needle of [o.value, o.label]) {
        const n = norm(needle);
        if (n.length >= 3 || (key === "stage" && n.length >= 1 && /^stage /.test(n))) candidates.push([n, o.value]);
      }
    }
    for (const [alias, slugs] of Object.entries(ALIASES[key] ?? {})) {
      const hit = slugs.map(s => options(facets, key).find(o => o.value.toLowerCase() === s)).find(Boolean);
      if (hit) candidates.push([norm(alias), hit.value]);
    }
    if (key === "stage") {
      const m = text.match(/\bstage\s+(iv|iii|ii|i|[1-4])\b/i);
      const hit = m && resolveFacetValue("stage", m[1], facets);
      if (hit) {
        filters.stage = hit;
        used.push(norm(m[0]));
      }
      continue;
    }
    candidates.sort((a, b) => b[0].length - a[0].length);
    for (const [needle, value] of candidates) {
      if (needle && padded.includes(` ${needle} `)) {
        filters[key] = value;
        used.push(needle);
        break;
      }
    }
  }
  const signalMatch = SIGNAL_PHRASES.find(([re]) => re.test(text));
  if (signalMatch) filters.signal = signalMatch[1];
  // A survival/AE endpoint already says what the reader wants; don't double up.
  if (filters.endpoint === "adverse-event" && !filters.signal) filters.signal = "safety";
  if (DECISION_RE.test(text)) filters.onlyDecisions = true;
  if (CONFLICT_RE.test(text)) filters.onlyConflicts = true;
  if (NONZERO_RE.test(text)) filters.hideZero = true;
  if (NEWEST_RE.test(text)) filters.sort = "newest";

  removeUnrequestedFilters(filters, text);
  // A signal alone loses the subject. The text index requires every word,
  // so omit the matched signal and linking words in the remaining phrase.
  if (signalMatch && countApplied(filters) === 1 && /\bvaccines?\b/i.test(text)) {
    const subject = text.replace(signalMatch[0], " ")
      .replace(/\b(?:of|in|for|against|the|with|and)\b/gi, " ").trim().replace(/\s+/g, " ");
    if (subject) filters.q = subject.slice(0, 160);
  }
  if (/\bctDNA\b/i.test(text) && !filters.endpoint && filters.cancer && !filters.q) filters.q = "ctDNA";
  if (countApplied(filters) === 0 && text.trim()) filters.q = text.trim().replace(/\s+/g, " ").slice(0, 160);
  return filters;
}

function buildResult(filters, facets, mode, model, explanation, warning) {
  const parts = describe(filters, facets);
  const result = {
    filters,
    explanation: explanation?.trim() || (parts.length ? `Filtering by ${parts.join(", ")}.` : "No filters recognised; showing all claims."),
    appliedCount: countApplied(filters),
    mode,
    model,
  };
  if (warning) result.warning = warning;
  return result;
}

/** Read one complete object, ignoring prose and fences but never salvaging a nested partial reply. */
export function parseModelJson(content) {
  if (Array.isArray(content)) {
    content = content.filter(part => part?.type === "text" && typeof part.text === "string").map(part => part.text).join("");
  }
  if (typeof content !== "string") return null;
  try {
    const value = JSON.parse(content);
    return isObject(value) ? value : null;
  } catch {
    // Match balanced objects in decorated replies. Quotes can contain escaped quotes and braces.
    let start = 0, depth = 0, quoted = false;
    let result = null;
    for (let i = 0; i < content.length; i++) {
      const ch = content[i];
      if (quoted) {
        if (ch === "\\") i++;
        else if (ch === '"') quoted = false;
      } else if (ch === '"' && depth) quoted = true;
      else if (ch === "{") {
        if (depth++ === 0) start = i;
      } else if (ch === "}" && depth && --depth === 0) {
        try {
          const value = JSON.parse(content.slice(start, i + 1));
          if (result) return null; // Multiple answers are ambiguous.
          result = value;
        } catch {
          // A brace in the surrounding prose need not be JSON.
        }
      }
    }
    return depth ? null : result;
  }
}

/**
 * Core logic, separated from Convex so it can be tested with a fake `fetch`.
 * Never throws: every failure degrades to the deterministic parser.
 */
export async function parseWithGateway(query, facets, env = process.env, fetchImpl = fetch) {
  const text = String(query ?? "").trim();
  if (!text) return buildResult({}, facets, "fallback", null, "Type a question to filter claims.");
  const key = env.AI_GATEWAY_API_KEY;
  const fallback = warning => {
    const filters = validateParsedFilters(fallbackParseQuery(text, facets), facets).filters;
    return buildResult(filters, facets, "fallback", null, undefined, warning);
  };
  if (!key) return fallback("AI_GATEWAY_API_KEY is not set; used the local parser.");
  const model = env.AI_GATEWAY_MODEL || DEFAULT_MODEL;
  const { system, user } = buildPrompt(text, facets);
  try {
    const res = await fetchImpl(env.AI_GATEWAY_URL || DEFAULT_GATEWAY_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0,
        // Reasoning tokens count against `max_tokens` on thinking models such as
        // google/gemini-2.5-flash. At 2048 the colorectal ctDNA question spent the whole
        // allowance thinking and hit finish_reason "length" (3 of 3 hosted calls, 19 Dec 2026).
        // Cap the thinking with the AI Gateway `reasoning` extension (Vercel docs: OpenAI Chat
        // Completions > Reasoning). For Gemini 2.5 the gateway maps `low` to a 1,024-token
        // thinkingBudget; `effort` cannot be combined with `reasoning.max_tokens`. The larger
        // `max_tokens` leaves headroom for the short JSON answer after that budget.
        max_tokens: 4096,
        reasoning: { effort: "low" },
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
    });
    if (!res.ok) return fallback(`AI Gateway returned ${res.status}; used the local parser.`);
    const body = await res.json();
    const choice = body?.choices?.[0];
    if (choice?.finish_reason === "length") return fallback("AI Gateway reply reached the token limit; used the local parser.");
    const raw = parseModelJson(choice?.message?.content);
    if (!raw) return fallback("AI Gateway reply was not valid JSON; used the local parser.");
    const { filters } = validateParsedFilters(raw, facets);
    // Discard the model's explanation too if it describes a filter we removed.
    const corrected = removeUnrequestedFilters(filters, text);
    if (countApplied(filters) === 0) return fallback("AI Gateway returned no usable filters; used the local parser.");
    return buildResult(filters, facets, "ai-gateway", model, !corrected && typeof raw.explanation === "string" ? raw.explanation.slice(0, 280) : undefined);
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return fallback(timedOut ? "AI Gateway timed out; used the local parser." : "AI Gateway was unreachable; used the local parser.");
  }
}

export const parseClaimQuery = actionGeneric({
  // `words` keeps the question on this server: the Ask page promises its record search uses no model.
  args: { query: v.string(), words: v.optional(v.boolean()) },
  handler: async (ctx, { query, words }) => {
    const data = await ctx.runQuery(overview, {});
    const facets = data?.stats?.claimFacets ?? null;
    if (words) return buildResult(validateParsedFilters(fallbackParseQuery(query, facets), facets).filters, facets, "fallback", null);
    return parseWithGateway(query, facets);
  },
});
