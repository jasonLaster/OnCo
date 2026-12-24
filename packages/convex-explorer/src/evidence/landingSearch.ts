import type { ClaimFacets, ClaimRow, Entity, Evidence, FacetOption, Slice, Stats } from "../api";
import { humanize, mergeSettings } from "../claimView";
import { count, estimateParts, label } from "../format";
import { kindLabel, paperTypeDisplay, phaseDisplay } from "./entityModel";
import { claimHref, decisionHref, entityHref, filterClaimsHref } from "./links";
import { claimStanding, headlineFigure, optionLabel, primaryStudyCaption } from "./model";

export type GraphSearchScope = "all" | "claims" | "decisions" | "evidence";

export type ArgumentHitCategory = "decision" | "claim" | "evidence" | "facet";

export type ArgumentIconKind =
  | "decision"
  | "claim-effect"
  | "claim-translation"
  | "claim-safety"
  | "claim-absence"
  | "claim-prognosis"
  | "claim-practice"
  | "claim-rate"
  | "claim"
  | "evidence-effect"
  | "evidence-safety"
  | "evidence-rate"
  | "evidence"
  | "facet-cancer"
  | "facet-drug"
  | "facet-target"
  | "facet";

export type SearchBadgeTone = "neutral" | "blue" | "green" | "amber" | "rust";

export type SearchBadgeIcon = "check" | "conflict" | "shield" | "branch" | "flask" | "layers" | "doc";

export interface SearchBadge {
  label: string;
  tone: SearchBadgeTone;
  icon?: SearchBadgeIcon;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export interface EntitySearchHit {
  entityId: string;
  kind: string;
  kindLabel: string;
  title: string;
  description: string;
  meta: string[];
  badges: SearchBadge[];
  href: string;
  score: number;
  entity: Entity;
}

export interface ArgumentSearchHit {
  id: string;
  category: ArgumentHitCategory;
  iconKind: ArgumentIconKind;
  kindLabel: string;
  tone: "decision" | "claim" | "evidence" | "facet" | "conflict" | "conditional";
  title: string;
  description: string;
  badges: SearchBadge[];
  href: string;
  score: number;
}

// ---------------------------------------------------------------------------
// Oncology normalization, spelling folding & synonym / acronym expansion
// ---------------------------------------------------------------------------

const BRITISH_SPELLING_RULES: readonly [RegExp, string][] = [
  [/\boesophag/g, "esophag"],
  [/\bleukaem/g, "leukem"],
  [/\bhaematolog/g, "hematolog"],
  [/\bpaediatric/g, "pediatric"],
  [/\btumour/g, "tumor"],
  [/\brandomis/g, "randomiz"],
  [/\blocalis/g, "localiz"],
  [/\bsensitis/g, "sensitiz"],
  [/\bmetastasised\b/g, "metastasized"],
  [/\bpathological\b/g, "pathologic"],
  [/\bgynaecolog/g, "gynecolog"],
];

/**
 * Normalize text for fast, deterministic fuzzy matching:
 * lowercase, strip accents, fold British spellings, normalize hyphens/slashes to spaces.
 */
export function normalizeSearchText(raw: string): string {
  let s = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  for (const [re, rep] of BRITISH_SPELLING_RULES) {
    s = s.replace(re, rep);
  }
  return s
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function compactSearchId(raw: string): string {
  return normalizeSearchText(raw).replace(/[^a-z0-9]+/g, "");
}

export function tokenizeSearch(raw: string): string[] {
  const norm = normalizeSearchText(raw);
  return norm ? norm.split(" ").filter(Boolean) : [];
}

/**
 * Bidirectional oncology synonym & acronym groups so typing either shorthand ("tnbc", "enhertu", "adc")
 * or full phrasing ("triple negative", "trastuzumab deruxtecan", "antibody drug conjugate") finds the
 * broadest foundational concepts immediately.
 */
const ONCOLOGY_ALIAS_GROUPS: readonly (readonly string[])[] = [
  ["tnbc", "triple negative", "triple negative breast cancer"],
  ["nsclc", "non small cell lung cancer", "non small cell lung"],
  ["sclc", "small cell lung cancer", "small cell lung"],
  ["crc", "colorectal cancer", "colorectal"],
  ["gbm", "glioblastoma", "glioma glioblastoma"],
  ["mm", "multiple myeloma", "myeloma"],
  ["dlbcl", "diffuse large b cell lymphoma"],
  ["cll", "chronic lymphocytic leukemia"],
  ["aml", "acute myeloid leukemia"],
  ["pdac", "pancreatic ductal adenocarcinoma", "pancreatic cancer"],
  ["hcc", "hepatocellular carcinoma", "liver cancer"],
  ["rcc", "renal cell carcinoma", "kidney cancer"],
  ["her2", "erbb2"],
  ["her2+", "her2 positive"],
  ["hr+", "hr positive", "hormone receptor positive"],
  ["pd 1", "pd1", "pdcd1"],
  ["pd l1", "pdl1", "cd274"],
  ["ctla 4", "ctla4"],
  ["t dxd", "tdxd", "enhertu", "trastuzumab deruxtecan"],
  ["t dm1", "tdm1", "kadcyla", "trastuzumab emtansine"],
  ["trodelvy", "sacituzumab govitecan", "immu 132"],
  ["keytruda", "pembro", "pembrolizumab"],
  ["opdivo", "nivo", "nivolumab"],
  ["tecentriq", "atezo", "atezolizumab"],
  ["imfinzi", "durva", "durvalumab"],
  ["lynparza", "olaparib"],
  ["tagrisso", "osimertinib"],
  ["xeloda", "capecitabine"],
  ["adc", "antibody drug conjugate", "antibody drug conjugates"],
  ["car t", "cart", "car t cell therapy"],
  ["io", "immunotherapy", "checkpoint inhibitor"],
  ["pcr", "pathologic complete response"],
  ["os", "overall survival"],
  ["pfs", "progression free survival"],
  ["dfs", "disease free survival"],
  ["efs", "event free survival"],
  ["orr", "objective response rate"],
];

/** Brand / shorthand -> canonical query string to also send to Convex when exact brand names miss. */
const CONVEX_QUERY_CANONICAL: Record<string, string> = {
  enhertu: "trastuzumab deruxtecan",
  "t dxd": "trastuzumab deruxtecan",
  tdxd: "trastuzumab deruxtecan",
  kadcyla: "trastuzumab emtansine",
  "t dm1": "trastuzumab emtansine",
  tdm1: "trastuzumab emtansine",
  trodelvy: "sacituzumab govitecan",
  keytruda: "pembrolizumab",
  pembro: "pembrolizumab",
  opdivo: "nivolumab",
  nivo: "nivolumab",
  tecentriq: "atezolizumab",
  atezo: "atezolizumab",
  imfinzi: "durvalumab",
  durva: "durvalumab",
  lynparza: "olaparib",
  tagrisso: "osimertinib",
  xeloda: "capecitabine",
  herceptin: "trastuzumab",
  avastin: "bevacizumab",
  yervoy: "ipilimumab",
  ibrance: "palbociclib",
  kisqali: "ribociclib",
  verzenio: "abemaciclib",
  padcev: "enfortumab vedotin",
};

export function canonicalConvexQuery(rawQuery: string): string {
  const trimmed = rawQuery.trim();
  if (!trimmed) return "";
  const pmidMatch = trimmed.match(/^pmid[:\s-]+(\d{6,9})$/i);
  if (pmidMatch) return pmidMatch[1]!;
  const nctMatch = trimmed.match(/^nct[\s-]+(\d{4,10})$/i);
  if (nctMatch) return `NCT${nctMatch[1]!}`;
  const norm = normalizeSearchText(trimmed);
  return CONVEX_QUERY_CANONICAL[norm] ?? trimmed;
}

export function expandQueryVariants(rawQuery: string): string[] {
  const norm = normalizeSearchText(rawQuery);
  if (!norm) return [];
  const variants = new Set<string>([norm]);
  for (const group of ONCOLOGY_ALIAS_GROUPS) {
    for (const term of group) {
      if (norm === term) {
        for (const alt of group) variants.add(alt);
        break;
      }
      // Also expand when the query starts with or contains a well-known acronym token as a standalone word
      if (term.length >= 3 && (norm.startsWith(term + " ") || norm.endsWith(" " + term) || norm.includes(" " + term + " "))) {
        const primary = group[group.length - 1]!;
        if (primary !== term) {
          variants.add(norm.replace(term, primary));
        }
      }
    }
  }
  return [...variants];
}

/**
 * Split a display title into safe `{ text, match }` segments for real-time query highlighting
 * as the user types (word-prefix / substring matching, case-insensitive, handles hyphenated terms).
 */
export function highlightQuerySegments(displayText: string, rawQuery: string): HighlightSegment[] {
  if (!displayText) return [];
  const trimmed = rawQuery.trim();
  if (!trimmed) return [{ text: displayText, match: false }];

  const tokens = [
    ...new Set(
      trimmed
        .toLowerCase()
        .split(/[^a-z0-9+]+/)
        .filter(t => t.length >= (trimmed.length === 1 ? 1 : 2)),
    ),
  ].sort((a, b) => b.length - a.length);

  if (tokens.length === 0) return [{ text: displayText, match: false }];

  const lower = displayText.toLowerCase();
  const ranges: [number, number][] = [];

  for (const tok of tokens) {
    let idx = 0;
    while (idx < lower.length) {
      const found = lower.indexOf(tok, idx);
      if (found === -1) break;
      const atBoundary = found === 0 || !/[a-z0-9]/.test(lower[found - 1]!);
      if (atBoundary || tok.length >= 3) {
        ranges.push([found, found + tok.length]);
      }
      idx = found + tok.length;
    }
  }

  if (ranges.length === 0) return [{ text: displayText, match: false }];

  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const prev = merged[merged.length - 1];
    if (prev && start <= prev[1]) {
      prev[1] = Math.max(prev[1], end);
    } else {
      merged.push([start, end]);
    }
  }

  const out: HighlightSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) out.push({ text: displayText.slice(cursor, start), match: false });
    out.push({ text: displayText.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < displayText.length) out.push({ text: displayText.slice(cursor), match: false });
  return out;
}

// ---------------------------------------------------------------------------
// Fast bounded Damerau-Levenshtein & subsequence fuzzy token matcher
// ---------------------------------------------------------------------------

/**
 * Bounded Damerau-Levenshtein distance with early exit when distance exceeds `maxDist`.
 * Fast enough for sub-millisecond scoring over 1,000+ candidate tokens.
 */
export function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const prev2 = new Array<number>(lenB + 1);
  let prev = new Array<number>(lenB + 1);
  let curr = new Array<number>(lenB + 1);
  for (let j = 0; j <= lenB; j++) prev[j] = j;

  for (let i = 1; i <= lenA; i++) {
    curr[0] = i;
    let rowMin = curr[0]!;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lenB; j++) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) {
        val = Math.min(val, prev2[j - 2]! + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= lenB; j++) prev2[j] = prev[j]!;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lenB]!;
}

function isOrderedSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3 || needle.length > haystack.length) return false;
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack.charCodeAt(hi) === needle.charCodeAt(ni)) ni++;
  }
  return ni === needle.length;
}

/**
 * Score how well a single query token matches a list of candidate tokens.
 * Returns `[quality in 0..1, matchedTokenIndex]`.
 */
function bestTokenMatch(qTok: string, candTokens: readonly string[]): [number, number] {
  let best = 0;
  let bestIdx = -1;
  const maxDist = qTok.length >= 7 ? 2 : qTok.length >= 4 ? 1 : 0;

  for (let i = 0; i < candTokens.length; i++) {
    const cTok = candTokens[i]!;
    if (cTok === qTok) return [1.0, i];
    if (cTok.startsWith(qTok)) {
      const ratio = qTok.length / cTok.length;
      const sc = 0.84 + 0.14 * ratio;
      if (sc > best) {
        best = sc;
        bestIdx = i;
      }
      continue;
    }
    if (qTok.length >= 3 && cTok.includes(qTok)) {
      const sc = 0.68 + 0.1 * (qTok.length / cTok.length);
      if (sc > best) {
        best = sc;
        bestIdx = i;
      }
      continue;
    }
    if (maxDist > 0) {
      // Allow typo on first char only if it's a transposition with second char
      const sameLead =
        cTok.charCodeAt(0) === qTok.charCodeAt(0) ||
        (cTok.length > 1 &&
          qTok.length > 1 &&
          cTok.charCodeAt(0) === qTok.charCodeAt(1) &&
          cTok.charCodeAt(1) === qTok.charCodeAt(0));
      if (sameLead) {
        const dist = boundedEditDistance(qTok, cTok, maxDist);
        if (dist <= maxDist) {
          const sc = dist === 1 ? 0.72 : 0.56;
          if (sc > best) {
            best = sc;
            bestIdx = i;
          }
          continue;
        }
        // Prefix typo match for partial typing (e.g. "capecitabne" vs "capecitabine", "tripl" vs "triple")
        if (cTok.length > qTok.length) {
          const prefDist = boundedEditDistance(qTok, cTok.slice(0, qTok.length + 1), 1);
          if (prefDist <= 1) {
            const sc = 0.62;
            if (sc > best) {
              best = sc;
              bestIdx = i;
            }
            continue;
          }
        }
      }
    }
    if (qTok.length >= 4 && cTok.charCodeAt(0) === qTok.charCodeAt(0) && isOrderedSubsequence(qTok, cTok)) {
      const sc = 0.48 + 0.12 * (qTok.length / cTok.length);
      if (sc > best) {
        best = sc;
        bestIdx = i;
      }
    }
  }
  return [best, bestIdx];
}

export interface FuzzyCandidateText {
  title: string;
  id?: string;
  aliases?: readonly string[];
  secondary?: string;
}

/**
 * Score a candidate against a query (with alias expansion).
 * Returns `0` when the candidate does not match; otherwise a score in `120..1000`.
 * Shorter, cleaner title matches with higher query coverage naturally score above long titles
 * that merely mention the query in passing.
 */
export function scoreFuzzyMatch(rawQuery: string, candidate: FuzzyCandidateText): number {
  const variants = expandQueryVariants(rawQuery);
  if (variants.length === 0) return 0;

  const primaryQuery = variants[0]!;
  const compactQ = compactSearchId(rawQuery);
  const titleNorm = normalizeSearchText(candidate.title);
  const titleCompact = compactSearchId(candidate.title);
  const titleStripped = normalizeSearchText(candidate.title.replace(/\([^)]*\)/g, " "));
  const titleStrippedCompact = titleStripped ? compactSearchId(titleStripped) : "";
  const titleTokens = titleNorm ? titleNorm.split(" ") : [];
  const idNorm = candidate.id ? normalizeSearchText(candidate.id) : "";
  const idCompact = candidate.id ? compactSearchId(candidate.id) : "";

  // Single-character instant typing: match only clean leading prefixes of title or title words
  if (primaryQuery.length === 1) {
    if (titleNorm.startsWith(primaryQuery)) return 760;
    if (titleTokens.some(t => t.startsWith(primaryQuery))) return 560;
    return 0;
  }

  // Extract parenthetical acronyms like "(TNBC)", "(LAR)", "(T-DM1)" as first-class title aliases
  // on concise canonical titles (never on long paper/trial titles that mention an acronym in passing).
  const parenAliases: string[] = [];
  if (titleNorm.length <= 68) {
    const parenRe = /\(([^)]+)\)/g;
    let m: RegExpExecArray | null;
    while ((m = parenRe.exec(candidate.title)) !== null) {
      const inner = normalizeSearchText(m[1]!);
      if (inner) parenAliases.push(inner);
    }
  }
  const aliasNorms = [
    ...parenAliases,
    ...(candidate.aliases ?? []).map(normalizeSearchText).filter(Boolean),
  ];
  const aliasCompacts = aliasNorms.map(compactSearchId);

  const secondaryNorm = candidate.secondary ? normalizeSearchText(candidate.secondary) : "";
  const combinedNorm = secondaryNorm ? `${titleNorm} ${idNorm} ${aliasNorms.join(" ")} ${secondaryNorm}`.trim() : titleNorm;
  const combinedTokens = combinedNorm ? combinedNorm.split(" ") : [];

  let bestScore = 0;

  for (let vi = 0; vi < variants.length; vi++) {
    const qNorm = variants[vi]!;
    const qCompact = compactSearchId(qNorm);
    const aliasPenalty = vi === 0 ? 0 : 12;
    let sc = 0;

    // 1. Exact ID or exact identifier match
    if (compactQ.length >= 2 && idCompact && (idCompact === compactQ || idCompact === qCompact)) {
      sc = Math.max(sc, 1000 - aliasPenalty);
    }

    // 2. Exact title match (full, without parenthetical, or compact punctuation-folded e.g. "keynote522" -> "KEYNOTE-522")
    if (
      titleNorm === qNorm ||
      (titleStripped && titleStripped === qNorm) ||
      (qCompact.length >= 3 && (titleCompact === qCompact || (titleStrippedCompact && titleStrippedCompact === qCompact)))
    ) {
      sc = Math.max(sc, 975 - aliasPenalty);
    }

    // 3. Exact alias / parenthetical acronym match (e.g. "tnbc" matching "(TNBC)")
    if (
      aliasNorms.includes(qNorm) ||
      (qCompact.length >= 2 && aliasCompacts.includes(qCompact))
    ) {
      sc = Math.max(sc, 945 - aliasPenalty);
    }

    // 4. Title phrase prefix or word-boundary phrase containment
    const coverage = titleNorm.length > 0 ? Math.min(1, qNorm.length / titleNorm.length) : 0;
    if (titleNorm.startsWith(qNorm)) {
      const boundaryBonus =
        titleNorm.length === qNorm.length || titleNorm[qNorm.length] === " " ? 30 : 0;
      sc = Math.max(sc, Math.round(770 + boundaryBonus + coverage * 100) - aliasPenalty);
    } else if (
      titleNorm.includes(` ${qNorm} `) ||
      titleNorm.endsWith(` ${qNorm}`)
    ) {
      sc = Math.max(sc, Math.round(670 + coverage * 110) - aliasPenalty);
    } else if (qNorm.length >= 3 && titleNorm.includes(qNorm)) {
      sc = Math.max(sc, Math.round(610 + coverage * 100) - aliasPenalty);
    }

    // 5. Multi-token fuzzy matching against title tokens
    const qTokens = qNorm.split(" ").filter(Boolean);
    if (qTokens.length > 0 && titleTokens.length > 0) {
      let sum = 0;
      let allMatched = true;
      let prevIdx = -1;
      let inOrder = true;
      for (const qt of qTokens) {
        const [qual, idx] = bestTokenMatch(qt, titleTokens);
        if (qual < 0.45) {
          allMatched = false;
          break;
        }
        sum += qual;
        if (idx <= prevIdx) inOrder = false;
        prevIdx = idx;
      }
      if (allMatched) {
        const avg = sum / qTokens.length;
        const orderBonus = qTokens.length > 1 && inOrder ? 40 : 0;
        const tokenCov = Math.min(1, qTokens.length / Math.max(1, titleTokens.length));
        const tokenScore = Math.round(450 + avg * 200 + orderBonus + tokenCov * 95) - aliasPenalty;
        sc = Math.max(sc, tokenScore);
      }
    }

    // 6. Fallback: ID prefix match (e.g. "tnbc-res" matching id "tnbc-residual")
    if (sc === 0 && idNorm && idNorm.startsWith(qNorm)) {
      sc = Math.max(sc, 640 - aliasPenalty);
    }

    // 7. Secondary text match (title + aliases + description/metadata combined)
    if (sc === 0 && qTokens.length > 0 && combinedTokens.length > 0) {
      if (secondaryNorm.includes(qNorm)) {
        sc = Math.max(sc, 380 - aliasPenalty);
      } else {
        let sum = 0;
        let allMatched = true;
        for (const qt of qTokens) {
          const [qual] = bestTokenMatch(qt, combinedTokens);
          if (qual < 0.55) {
            allMatched = false;
            break;
          }
          sum += qual;
        }
        if (allMatched) {
          const avg = sum / qTokens.length;
          sc = Math.max(sc, Math.round(220 + avg * 140) - aliasPenalty);
        }
      }
    }

    if (sc > bestScore) bestScore = sc;
  }

  // Tiny tiebreaker bonus if the raw unexpanded query directly matched the title
  if (bestScore > 0 && titleNorm.includes(primaryQuery)) {
    bestScore = Math.min(1000, bestScore + 10);
  }

  return bestScore;
}

// ---------------------------------------------------------------------------
// Knowledge-Graph (Hero) Entity Search: Prefetching, Formatting & Breadth Ranking
// ---------------------------------------------------------------------------

/**
 * Breadth-first entity-kind hierarchy weights.
 * Foundational clinical & biological concepts bubble above narrower individual records.
 */
export const ENTITY_KIND_WEIGHT: Record<string, number> = {
  cancer: 240,
  target: 210,
  drug: 195,
  biomarker: 180,
  pathway: 175,
  technology: 170,
  section: 165,
  trial: 120,
  pairing: 115,
  roadmap: 110,
  term: 105,
  protocol: 100,
  bottleneck: 95,
  collection: 90,
  paper: 75,
  institution: 60,
  company: 60,
  idea: 55,
  person: 45,
  journal: 35,
  year: 25,
};

/** High-signal cancer subtypes & modalities guaranteed to be included in the client prefetch cache. */
const CORE_PREFETCH_CANCERS: readonly string[] = [
  "tnbc",
  "breast-cancer",
  "breast-hr-positive",
  "breast-her2-positive",
  "tnbc-early",
  "tnbc-metastatic",
  "nsclc",
  "prostate",
  "colorectal",
  "multiple-myeloma",
  "melanoma",
  "glioblastoma",
  "pancreatic",
  "ovarian",
  "dlbcl",
  "cll",
  "aml",
  "esophageal",
  "gastric",
];

const CORE_PREFETCH_TARGETS_AND_TECH: readonly string[] = [
  "her2",
  "trop2",
  "egfr",
  "kras",
  "pdl1",
  "pd1",
  "cd20",
  "btk",
  "parp",
  "ctla4",
  "ret",
  "alk",
  "braf",
  "bcma",
  "cd19",
  "adc",
  "car-t",
  "mced",
  "checkpoint-inhibitors",
  "bispecific-antibodies",
];

/**
 * Derive up to 3 compact batches (<=30 IDs each, matching Convex `searchEntities` entityIds cap)
 * of high-authority foundational entities from `stats.claimFacets` so client-side fuzzy matching
 * responds at 0ms before live Convex search round-trips return.
 */
export function buildPrefetchEntityIdBatches(stats: Stats | null): {
  cancers: string[];
  drugs: string[];
  targets: string[];
} {
  const dedupeTake = (ids: string[], limit = 30) => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const raw of ids) {
      const id = raw.trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
      if (out.length >= limit) break;
    }
    return out;
  };

  const facetCancers = (stats?.claimFacets?.cancers ?? []).map(c => c.value);
  const facetDrugs = (stats?.claimFacets?.drugs ?? []).map(d => d.value);
  const facetTargets = (stats?.claimFacets?.targets ?? []).map(t => t.value);

  return {
    cancers: dedupeTake([...CORE_PREFETCH_CANCERS, ...facetCancers], 30),
    drugs: dedupeTake(
      [
        "capecitabine",
        "pembrolizumab",
        "trastuzumab-deruxtecan",
        "sacituzumab-govitecan",
        "olaparib",
        "osimertinib",
        "trastuzumab",
        "trastuzumab-emtansine",
        "nivolumab",
        "atezolizumab",
        "durvalumab",
        "carboplatin",
        "paclitaxel",
        ...facetDrugs,
      ],
      30,
    ),
    targets: dedupeTake([...CORE_PREFETCH_TARGETS_AND_TECH, ...facetTargets], 30),
  };
}

export function isDirectIdentifierQuery(rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  return (
    /^(?:pmid[:\s-]*)?\d{6,9}$/i.test(trimmed) ||
    /^NCT[\s-]?\d{4,10}$/i.test(trimmed) ||
    /^10\.\d{4,9}\//.test(trimmed)
  );
}

export function entityAuthorityScore(e: Pick<Entity, "edgeCount" | "resultCount">): number {
  const edges = Math.max(0, e.edgeCount || 0);
  const results = Math.max(0, e.resultCount || 0);
  return Math.round(Math.log10(1 + edges) * 72 + Math.log10(1 + results) * 44);
}

export function formatEntityMeta(e: Entity): { meta: string[]; badges: SearchBadge[] } {
  const meta: string[] = [];
  const badges: SearchBadge[] = [];

  if (e.phase) {
    badges.push({ label: phaseDisplay(e.phase), tone: "blue", icon: "flask" });
  }
  if (e.status && (e.kind === "drug" || e.kind === "trial")) {
    const tone: SearchBadgeTone =
      e.status === "approved" || e.status === "positive"
        ? "green"
        : e.status === "negative" || e.status === "withdrawn"
          ? "rust"
          : "neutral";
    badges.push({
      label: label(e.status),
      tone,
      icon: tone === "green" ? "check" : tone === "rust" ? "conflict" : undefined,
    });
  }
  if (e.paperType && e.kind === "paper") {
    badges.push({ label: paperTypeDisplay(e.paperType), tone: "neutral", icon: "doc" });
  }
  if (e.conflictCount > 0) {
    badges.push({
      label: `${count(e.conflictCount)} ${e.conflictCount === 1 ? "conflict" : "conflicts"}`,
      tone: "rust",
      icon: "conflict",
    });
  }

  if (e.nctId) meta.push(e.nctId);
  if (e.pmid) meta.push(`PMID ${e.pmid}`);
  if (e.journal && e.kind === "paper") meta.push(e.journal);
  if (e.year) meta.push(String(e.year));
  if (e.resultCount > 0) {
    meta.push(`${count(e.resultCount)} ${e.resultCount === 1 ? "result" : "results"}`);
  }
  if (e.edgeCount > 0) {
    meta.push(`${count(e.edgeCount)} ${e.edgeCount === 1 ? "link" : "links"}`);
  }

  return { meta, badges };
}

export function describeEntity(e: Entity): string {
  const clean = (e.tldr || "").replace(/\s+/g, " ").trim();
  if (clean) return clean;
  const parts: string[] = [];
  if (e.phase) parts.push(phaseDisplay(e.phase));
  if (e.paperType) parts.push(paperTypeDisplay(e.paperType));
  if (e.journal) parts.push(e.journal);
  if (e.year) parts.push(String(e.year));
  if (e.nctId) parts.push(e.nctId);
  if (e.pmid) parts.push(`PMID ${e.pmid}`);
  if (parts.length > 0) return parts.join(" · ");
  return `${kindLabel(e.kind)} in the OnCo knowledge graph`;
}

export interface RankEntitiesOptions {
  /** Entities returned by live Convex search (allowed as fallback hits even when match was on an unreturned `aka` field). */
  liveEntityIds?: ReadonlySet<string>;
  limit?: number;
}

/**
 * Deduplicate, fuzzy-score, and breadth-rank knowledge-graph entities.
 * Foundational concepts (e.g. Triple-negative breast cancer) naturally rise above narrow trials,
 * single-drug records, or individual papers when searching broad concepts, while exact ID/name/PMID/NCT
 * lookups always pin the exact record first.
 */
export function rankEntityResults(
  rawQuery: string,
  candidates: readonly Entity[],
  opts: RankEntitiesOptions = {},
): EntitySearchHit[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];
  const limit = opts.limit ?? 8;
  const liveIds = opts.liveEntityIds;
  const compactQ = compactSearchId(trimmed);

  const byId = new Map<string, Entity>();
  for (const e of candidates) {
    if (!e?.entityId) continue;
    if (!byId.has(e.entityId)) byId.set(e.entityId, e);
  }

  const scored: EntitySearchHit[] = [];

  for (const e of byId.values()) {
    const aliases: string[] = [];
    if (e.pmid) aliases.push(e.pmid);
    if (e.nctId) aliases.push(e.nctId);
    if (e.doi) aliases.push(e.doi);

    const secondaryParts = [
      e.tldr,
      e.journal,
      e.phase,
      e.status,
      e.paperType,
      ...(Array.isArray(e.tags) ? e.tags : []),
    ]
      .filter(Boolean)
      .join(" ");

    let matchScore = scoreFuzzyMatch(trimmed, {
      title: e.name,
      id: e.entityId,
      aliases,
      secondary: secondaryParts,
    });

    // Exact PMID / NCT / DOI direct lookup always dominates
    const exactIdentifier =
      (e.pmid && e.pmid === trimmed) ||
      (e.nctId && e.nctId.toLowerCase() === trimmed.toLowerCase()) ||
      (e.doi && e.doi.toLowerCase() === trimmed.toLowerCase()) ||
      (compactQ.length >= 2 && compactSearchId(e.entityId) === compactQ);

    if (exactIdentifier) {
      matchScore = Math.max(matchScore, 1000);
    }

    // Keep live Convex hits that matched hidden `aka` / `searchText` fields, but score them conservatively
    if (matchScore === 0) {
      if (liveIds?.has(e.entityId)) {
        matchScore = 180;
      } else {
        continue;
      }
    }

    const kindWeight = ENTITY_KIND_WEIGHT[e.kind] ?? 60;
    const authority = entityAuthorityScore(e);
    const totalScore = matchScore + kindWeight + authority + (exactIdentifier ? 220 : 0);

    const { meta, badges } = formatEntityMeta(e);
    scored.push({
      entityId: e.entityId,
      kind: e.kind,
      kindLabel: kindLabel(e.kind),
      title: e.name,
      description: describeEntity(e),
      meta,
      badges,
      href: entityHref(e.entityId, e.kind),
      score: totalScore,
      entity: e,
    });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.entity.edgeCount - a.entity.edgeCount ||
      a.title.localeCompare(b.title),
  );

  return scored.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Argument-Graph (Claims Engine) Search: Decisions, Claims, Evidence & Facets
// ---------------------------------------------------------------------------

const CLAIM_KIND_BREADTH: Record<string, number> = {
  effect: 95,
  translation: 85,
  absence: 75,
  practice: 55,
  prognosis: 50,
  rate: 30,
  safety: 15,
};

const EVIDENCE_RESULT_KIND_WEIGHT: Record<string, number> = {
  "relative-effect": 95,
  "landmark-rate": 75,
  "survival-median": 75,
  "rate-difference": 70,
  "response-rate": 65,
  "adverse-event-table": 45,
  "observed-proportion": 35,
  "reported-percentage": 30,
  "continuous-summary": 20,
};

function claimIconKind(claimKind: string): ArgumentIconKind {
  switch (claimKind) {
    case "effect":
      return "claim-effect";
    case "translation":
      return "claim-translation";
    case "safety":
      return "claim-safety";
    case "absence":
      return "claim-absence";
    case "prognosis":
      return "claim-prognosis";
    case "practice":
      return "claim-practice";
    case "rate":
      return "claim-rate";
    default:
      return "claim";
  }
}

function evidenceIconKind(ev: Evidence): ArgumentIconKind {
  if (ev.resultKind === "relative-effect") return "evidence-effect";
  if (ev.resultKind === "adverse-event-table") return "evidence-safety";
  if (ev.resultKind === "landmark-rate" || ev.resultKind === "observed-proportion" || ev.resultKind === "reported-percentage") {
    return "evidence-rate";
  }
  return "evidence";
}

function formatSliceHit(slice: Slice, score: number): ArgumentSearchHit {
  const parts: string[] = [
    `${count(slice.decisions)} ${slice.decisions === 1 ? "decision model" : "decision models"}`,
    `${count(slice.claims)} claims`,
  ];
  if (slice.cohorts > 0) parts.push(`${count(slice.cohorts)} cohorts`);
  if (typeof slice.openDefeaters === "number" && slice.openDefeaters > 0) {
    parts.push(`${count(slice.openDefeaters)} open doubts`);
  }

  const badges: SearchBadge[] = [
    {
      label: `${count(slice.decisions)} ${slice.decisions === 1 ? "model" : "models"}`,
      tone: "green",
      icon: "branch",
    },
    { label: `${count(slice.claims)} claims`, tone: "neutral", icon: "layers" },
  ];

  return {
    id: `decision:${slice.id}`,
    category: "decision",
    iconKind: "decision",
    kindLabel: "Decision",
    tone: "decision",
    title: slice.title,
    description: `Clinical decision slice · ${parts.join(" · ")}`,
    badges,
    href: decisionHref(slice.id),
    score,
  };
}

function formatClaimHit(row: ClaimRow, facets: ClaimFacets | null | undefined, score: number): ArgumentSearchHit {
  const standing = claimStanding(row);
  const cancerLabel = row.cancer ? optionLabel(facets?.cancers, row.cancer) : "";
  const settings = mergeSettings(row.settings);
  const settingLabel = settings[0]
    ? optionLabel(facets?.settings, settings[0])
    : row.subtypes[0]
      ? optionLabel(facets?.subtypes, row.subtypes[0])
      : "";
  const figure = headlineFigure(row);
  const study = primaryStudyCaption(row);

  const descParts = [cancerLabel, settingLabel, figure, study].filter(Boolean);
  const badges: SearchBadge[] = [];

  if (row.inDecision || row.decisions.length > 0) {
    badges.push({ label: "In decision", tone: "green", icon: "check" });
  }
  if (standing.tone === "contested") {
    badges.push({ label: standing.label, tone: "rust", icon: "conflict" });
  } else if (standing.tone === "conditional") {
    badges.push({ label: standing.label, tone: "amber", icon: "branch" });
  } else if (standing.tone === "supported") {
    badges.push({ label: standing.label, tone: "blue", icon: "shield" });
  } else {
    badges.push({ label: standing.label, tone: "neutral" });
  }

  const kindText = row.claimKind ? `${label(row.claimKind)} claim` : "Claim";
  const tone =
    standing.hasConflict || standing.tone === "contested"
      ? "conflict"
      : standing.tone === "conditional"
        ? "conditional"
        : "claim";

  return {
    id: `claim:${row.key}`,
    category: "claim",
    iconKind: claimIconKind(row.claimKind),
    kindLabel: kindText,
    tone,
    title: row.statement,
    description: descParts.join(" · ") || `${standing.label} · ${standing.detail}`,
    badges,
    href: claimHref({ claimKey: row.key }),
    score,
  };
}

function formatEvidenceHit(ev: Evidence, activeQuery: string, score: number): ArgumentSearchHit {
  const est = ev.body ? estimateParts(ev.body).value.replace(/\s+/g, " ").trim() : "";
  const titleBase = ev.title || ev.key;
  const title = est && !titleBase.includes(est) ? `${titleBase} — ${est}` : titleBase;

  const descParts: string[] = [];
  if (ev.subtitle) descParts.push(ev.subtitle);
  if (ev.kind === "paper-result" && ev.group && /^\d{6,9}$/.test(ev.group)) {
    descParts.push(`PMID ${ev.group}`);
  } else if (ev.group) {
    descParts.push(humanize(ev.group));
  }

  const badges: SearchBadge[] = [];
  if (ev.hasConflict) {
    badges.push({ label: "Source conflict", tone: "rust", icon: "conflict" });
  }
  if (ev.resultKind) {
    badges.push({ label: label(ev.resultKind), tone: "neutral", icon: "doc" });
  }

  const href =
    ev.kind === "paper-result"
      ? ev.group && /^\d{6,9}$/.test(ev.group)
        ? `/entities/papers/${encodeURIComponent(ev.entityId || ev.group)}?tab=results&pmid=${encodeURIComponent(ev.group)}`
        : `/graph?node=${encodeURIComponent(`result:${ev.key}`)}`
      : ev.kind === "claim"
        ? claimHref({ claimKey: ev.key })
        : ev.kind === "decision-model" && ev.group
          ? decisionHref(ev.group)
          : filterClaimsHref({ q: activeQuery });

  const kindText = ev.kind === "paper-result" ? "Evidence" : label(ev.kind);

  return {
    id: `evidence:${ev.kind}:${ev.key}`,
    category: "evidence",
    iconKind: evidenceIconKind(ev),
    kindLabel: kindText,
    tone: ev.hasConflict ? "conflict" : "evidence",
    title,
    description: descParts.join(" · ") || "Extracted study evidence",
    badges,
    href,
    score,
  };
}

interface FacetCandidateSpec {
  dimension: "cancer" | "subtype" | "drug" | "target" | "setting" | "endpoint" | "payload" | "claimKind";
  kindLabel: string;
  iconKind: ArgumentIconKind;
  breadthBonus: number;
  option: FacetOption;
}

function collectFacetCandidates(facets: ClaimFacets | null | undefined): FacetCandidateSpec[] {
  if (!facets) return [];
  const out: FacetCandidateSpec[] = [];
  const push = (
    list: readonly FacetOption[] | undefined,
    dimension: FacetCandidateSpec["dimension"],
    kindLabelText: string,
    iconKind: ArgumentIconKind,
    breadthBonus: number,
  ) => {
    for (const option of list ?? []) {
      if (!option?.value || option.count <= 0) continue;
      out.push({ dimension, kindLabel: kindLabelText, iconKind, breadthBonus, option });
    }
  };
  push(facets.cancers, "cancer", "Cancer claims", "facet-cancer", 110);
  push(facets.subtypes, "subtype", "Subtype claims", "facet-cancer", 105);
  push(facets.drugs, "drug", "Drug claims", "facet-drug", 90);
  push(facets.targets, "target", "Target claims", "facet-target", 85);
  push(facets.settings, "setting", "Setting claims", "facet", 70);
  push(facets.endpoints, "endpoint", "Endpoint claims", "facet", 65);
  push(facets.payloads, "payload", "Payload claims", "facet-drug", 60);
  push(facets.claimKinds, "claimKind", "Claim kind", "facet", 55);
  return out;
}

export interface ArgumentGraphRankInput {
  query: string;
  scope: GraphSearchScope;
  slices?: readonly Slice[];
  facets?: ClaimFacets | null;
  claims?: readonly ClaimRow[];
  evidence?: readonly Evidence[];
  /** Live claim keys from Convex (kept with conservative base score even on indirect searchText match). */
  liveClaimKeys?: ReadonlySet<string>;
  /** Live evidence keys (`kind:key`) from Convex. */
  liveEvidenceKeys?: ReadonlySet<string>;
  limit?: number;
}

/**
 * Unified breadth-first fuzzy ranking across Decisions (`stats.slices`), Claim Topics (`stats.claimFacets`),
 * live Claims (`api.searchClaims`), and live Evidence rows (`api.searchEvidence`).
 *
 * Heuristics ensure broad clinical decisions & flagship decision-linked efficacy/translation claims
 * rank above narrow single-subgroup safety claims or isolated evidence rows.
 */
export function rankArgumentGraphResults(input: ArgumentGraphRankInput): ArgumentSearchHit[] {
  const trimmed = input.query.trim();
  if (!trimmed) return [];

  const limit = input.limit ?? 9;
  const scope = input.scope;
  const slices = input.slices ?? [];
  const facets = input.facets ?? null;
  const claims = input.claims ?? [];
  const evidence = input.evidence ?? [];

  const decisionHits: ArgumentSearchHit[] = [];
  const facetHits: ArgumentSearchHit[] = [];
  const claimHits: ArgumentSearchHit[] = [];
  const evidenceHits: ArgumentSearchHit[] = [];

  const seenDecisionSliceIds = new Set<string>();
  const seenClaimKeys = new Set<string>();

  // 1. Clinical Decisions (stats.slices — 0ms local fuzzy matching, highest breadth tier)
  if (scope === "all" || scope === "decisions") {
    for (const s of slices) {
      if (s.decisions <= 0) continue;
      const matchScore = scoreFuzzyMatch(trimmed, {
        title: s.title,
        id: s.id,
        aliases: [humanize(s.id)],
      });
      if (matchScore === 0) continue;
      const hubAuthority = Math.round(
        Math.log10(1 + Math.max(0, s.claims)) * 75 + Math.min(s.decisions, 4) * 25,
      );
      const total = matchScore + 320 + hubAuthority;
      seenDecisionSliceIds.add(s.id);
      decisionHits.push(formatSliceHit(s, total));
    }
    decisionHits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  // 2. Instant Claim Facet / Topic Jumps (stats.claimFacets — 0ms broad ledger coverage)
  if (scope === "all" || scope === "claims") {
    for (const spec of collectFacetCandidates(facets)) {
      const matchScore = scoreFuzzyMatch(trimmed, {
        title: spec.option.label,
        id: spec.option.value,
        aliases: [humanize(spec.option.value)],
      });
      if (matchScore < 420) continue;
      const volume = Math.round(Math.log10(1 + spec.option.count) * 35);
      const total = matchScore + spec.breadthBonus + volume;
      facetHits.push({
        id: `facet:${spec.dimension}:${spec.option.value}`,
        category: "facet",
        iconKind: spec.iconKind,
        kindLabel: spec.kindLabel,
        tone: "facet",
        title: spec.option.label,
        description: `Browse ${count(spec.option.count)} structured ${spec.option.count === 1 ? "claim" : "claims"} in the ledger`,
        badges: [{ label: `${count(spec.option.count)} claims`, tone: "blue", icon: "layers" }],
        href: filterClaimsHref({ [spec.dimension]: spec.option.value }),
        score: total,
      });
    }
    facetHits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  // 3. Claims (live api.searchClaims, reranked by breadth + decision centrality + match)
  if (scope === "all" || scope === "claims") {
    for (const c of claims) {
      if (!c?.key || seenClaimKeys.has(c.key)) continue;
      seenClaimKeys.add(c.key);

      const cancerName = c.cancer ? optionLabel(facets?.cancers, c.cancer) : "";
      const subtypeNames = (c.subtypes ?? []).map(s => optionLabel(facets?.subtypes, s));
      const drugNames = (c.drugs ?? []).map(d => optionLabel(facets?.drugs, d));
      const settingNames = (c.settings ?? []).map(s => optionLabel(facets?.settings, s));

      const secondary = [
        cancerName,
        ...subtypeNames,
        ...drugNames,
        ...settingNames,
        c.paperTitle ?? "",
        c.sliceId,
        c.endpoint ?? "",
      ]
        .filter(Boolean)
        .join(" ");

      let matchScore = scoreFuzzyMatch(trimmed, {
        title: c.statement,
        id: c.claimId,
        aliases: [c.key, ...subtypeNames, ...drugNames, cancerName].filter(Boolean),
        secondary,
      });
      // Keep live Convex hits even when matched on an unreturned field; drop non-matching cached claims
      if (matchScore === 0) {
        if (!input.liveClaimKeys || input.liveClaimKeys.has(c.key)) {
          matchScore = 240;
        } else {
          continue;
        }
      }

      const inDecBonus = c.inDecision || c.decisions.length > 0 ? 210 : 0;
      const multiDecisionBonus = Math.min(c.decisions.length, 3) * 20;
      const kindBonus = CLAIM_KIND_BREADTH[c.claimKind] ?? 30;
      const signalBonus =
        c.signal === "efficacy" ? 45 : c.signal === "safety" ? -10 : c.signal === "conduct" ? -140 : 0;
      const zeroPenalty = c.isZeroCount ? -120 : 0;
      const studyDepth = Math.min((c.evidenceItems?.length ?? 0) * 18, 54);
      const conflictSignal = c.hasConflict ? 25 : 0;

      // Narrow single-subgroup safety claims without decision backing get nudged down relative to flagship claims
      const narrowSubgroupPenalty =
        c.claimKind === "safety" && !c.inDecision && c.decisions.length === 0 ? -50 : 0;

      const total =
        matchScore +
        inDecBonus +
        multiDecisionBonus +
        kindBonus +
        signalBonus +
        zeroPenalty +
        studyDepth +
        conflictSignal +
        narrowSubgroupPenalty;

      claimHits.push(formatClaimHit(c, facets, total));
    }
    claimHits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  // 4. Evidence rows (live api.searchEvidence, deduplicated against Decisions & Claims)
  if (scope === "all" || scope === "evidence") {
    const seenEvidence = new Set<string>();
    for (const ev of evidence) {
      if (!ev?.key) continue;
      // Avoid duplicating claims or decision models already surfaced in richer slots
      if (scope === "all" && ev.kind === "claim" && seenClaimKeys.has(ev.key)) continue;
      if (scope === "all" && ev.kind === "decision-model" && ev.group && seenDecisionSliceIds.has(ev.group)) continue;
      // Skip raw slug-only cohort rows in unified mode when better paper results exist
      const dedupeKey = `${ev.kind}:${ev.key}`;
      if (seenEvidence.has(dedupeKey)) continue;
      seenEvidence.add(dedupeKey);

      const secondary = [ev.subtitle ?? "", ev.group ?? "", ev.resultKind ?? "", ev.conflictNote ?? ""]
        .filter(Boolean)
        .join(" ");

      let matchScore = scoreFuzzyMatch(trimmed, {
        title: ev.title || ev.key,
        id: ev.key,
        secondary,
      });
      if (matchScore === 0) {
        if (!input.liveEvidenceKeys || input.liveEvidenceKeys.has(dedupeKey)) {
          matchScore = 200;
        } else {
          continue;
        }
      }

      const isPaperResult = ev.kind === "paper-result";
      const isRawCohort = ev.kind === "cohort";
      const resultKindWeight = ev.resultKind ? (EVIDENCE_RESULT_KIND_WEIGHT[ev.resultKind] ?? 25) : 15;
      const hasEstimate = Boolean(ev.body && estimateParts(ev.body).value);
      const total =
        matchScore +
        (isPaperResult ? 90 : isRawCohort ? -120 : 10) +
        resultKindWeight +
        (hasEstimate ? 45 : 0) +
        (ev.hasConflict ? 35 : 0);

      evidenceHits.push(formatEvidenceHit(ev, trimmed, total));
    }
    evidenceHits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  }

  if (scope === "decisions") return decisionHits.slice(0, limit);
  if (scope === "evidence") return evidenceHits.slice(0, limit);
  if (scope === "claims") {
    // Lead with top flagship claims, plus at most 1-2 instant facet jumps (especially while claims load)
    const combined = [...claimHits.slice(0, limit), ...facetHits.slice(0, claimHits.length > 0 ? 2 : limit)];
    combined.sort((a, b) => b.score - a.score);
    return combined.slice(0, limit);
  }

  // Unified "all" mode: breadth-first ranked blend with balanced representation across
  // Decisions, Claims, Evidence, and top instant Facets so no single type crowds out the others.
  const picked: ArgumentSearchHit[] = [];
  const used = new Set<string>();
  const take = (list: readonly ArgumentSearchHit[], max: number) => {
    let added = 0;
    for (const item of list) {
      if (used.has(item.id)) continue;
      used.add(item.id);
      picked.push(item);
      added++;
      if (added >= max) break;
    }
  };

  // Reserve high-signal breadth-first slots, then fill remaining slots by pure score
  take(decisionHits, 3);
  take(facetHits, claimHits.length > 0 || decisionHits.length > 0 ? 1 : 2);
  take(claimHits, 4);
  take(evidenceHits, 2);

  if (picked.length < limit) {
    const rest = [...decisionHits, ...claimHits, ...evidenceHits]
      .filter(item => !used.has(item.id))
      .sort((a, b) => b.score - a.score);
    for (const item of rest) {
      if (picked.length >= limit) break;
      used.add(item.id);
      picked.push(item);
    }
  }

  picked.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return picked.slice(0, limit);
}
