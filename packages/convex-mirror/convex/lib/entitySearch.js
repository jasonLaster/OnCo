// Pure trial and entity search matching helpers shared by Convex explorer queries and unit tests.
// Keeps trial identity resolution strict (exact / word-boundary on name, entityId, or NCT id) so
// unrelated trials do not leak via substring collisions (LAURA -> FLAURA/ADAURA/AURELIA),
// space-collapsed false matches ("CHOP in" -> CHOPIN), or secondary mentions in searchText
// (CLL13 -> CLL14, CHOPIN -> POLARIX).

export const TRIAL_MATCH_TIER = {
  SECONDARY: 0,
  PREFIX: 1,
  WORD: 2,
  EXACT: 3,
};

/** Split text into lowercase alphanumeric tokens. */
export function tokenize(value) {
  return String(value ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Normalize punctuation and whitespace while collapsing separators ONLY across letter<->digit
 * boundaries (e.g. "KEYNOTE-522" / "keynote 522" -> "keynote522", "CLL-13" / "CLL 13" -> "cll13").
 * Separators between letters are preserved so distinct words like "CHOP in" never collapse into "chopin".
 */
export function normalizeEntityName(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/([a-z])\s+(\d)/g, "$1$2")
    .replace(/(\d)\s+([a-z])/g, "$1$2");
}

function normalizedTokens(value) {
  const norm = normalizeEntityName(value);
  return norm ? norm.split(" ") : [];
}

/** True when a record's whole name matches the query, ignoring case and letter/digit punctuation variants. */
export function isExactEntityNameMatch(docName, query) {
  const nameLower = String(docName ?? "").trim().toLowerCase();
  const wanted = String(query ?? "").trim().toLowerCase();
  if (!wanted) return false;
  if (nameLower === wanted) return true;
  const wantedNorm = normalizeEntityName(wanted);
  return wantedNorm.length >= 3 && normalizeEntityName(nameLower) === wantedNorm;
}

function matchesAllTokensExact(fieldValue, queryNormTokens, queryRawTokens) {
  if (queryNormTokens.length === 0) return false;
  const fieldNormSet = new Set(normalizedTokens(fieldValue));
  if (queryNormTokens.every(t => fieldNormSet.has(t))) return true;
  const fieldRawSet = new Set(tokenize(fieldValue));
  return queryRawTokens.length > 0 && queryRawTokens.every(t => fieldRawSet.has(t));
}

function matchesAllTokensPrefix(fieldValue, queryNormTokens, queryRawTokens) {
  if (queryNormTokens.length === 0) return false;
  const fieldNorm = normalizedTokens(fieldValue);
  if (queryNormTokens.every(t => fieldNorm.some(ft => ft.startsWith(t)))) return true;
  const fieldRaw = tokenize(fieldValue);
  return queryRawTokens.length > 0 && queryRawTokens.every(t => fieldRaw.some(ft => ft.startsWith(t)));
}

/**
 * Classify how strongly a trial entity's own identity fields (entityId, nctId, name) match a query.
 * Does NOT inspect tldr/summary/searchText so secondary mentions of other trials stay Tier 0.
 */
export function classifyTrialMatch(doc, query) {
  const text = String(query ?? "").trim();
  if (!text) return TRIAL_MATCH_TIER.SECONDARY;

  const slugCandidate = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (doc.entityId === text || (slugCandidate && doc.entityId === slugCandidate)) {
    return TRIAL_MATCH_TIER.EXACT;
  }

  const nctMatch = text.match(/^NCT[\s-]?(\d{6,10})$/i);
  if (nctMatch && typeof doc.nctId === "string" && doc.nctId.toUpperCase() === `NCT${nctMatch[1]}`) {
    return TRIAL_MATCH_TIER.EXACT;
  }

  if (isExactEntityNameMatch(doc.name, text) || isExactEntityNameMatch(doc.entityId, text)) {
    return TRIAL_MATCH_TIER.EXACT;
  }

  const qNormTokens = normalizedTokens(text);
  const qRawTokens = tokenize(text);
  if (
    matchesAllTokensExact(doc.name, qNormTokens, qRawTokens) ||
    matchesAllTokensExact(doc.entityId, qNormTokens, qRawTokens)
  ) {
    return TRIAL_MATCH_TIER.WORD;
  }

  if (
    matchesAllTokensPrefix(doc.name, qNormTokens, qRawTokens) ||
    matchesAllTokensPrefix(doc.entityId, qNormTokens, qRawTokens)
  ) {
    return TRIAL_MATCH_TIER.PREFIX;
  }

  return TRIAL_MATCH_TIER.SECONDARY;
}

/** Word-start boundary check on searchText for descriptive/topic fallback queries (never mid-word substring). */
export function matchesSearchTextBoundary(doc, query) {
  if (typeof doc.searchText !== "string" || doc.searchText.length === 0) return true;
  const qNormTokens = normalizedTokens(query);
  if (qNormTokens.length === 0) return true;
  const textNorm = normalizedTokens(doc.searchText);
  return qNormTokens.every(t => textNorm.some(ft => ft.startsWith(t)));
}

/**
 * Merge exact hits and full-text candidates while preventing trial identity leaks:
 * - Exact / word-boundary trial matches always rank first and exclude prefix-only or secondary-mention trials.
 * - When no exact / word-boundary trial match exists, prefix trial matches exclude secondary-mention trials.
 * - When no trial name/id matches at all (e.g. drug/topic search), secondary trial hits are kept only if
 *   their searchText matches on word-start boundaries (blocking substring & space-collapse collisions).
 * - Non-trial entities (e.g. papers when kind is omitted) remain intact alongside matching trials.
 */
export function mergeEntitySearchResults({ exactHits, searchDocs, query, take }) {
  const seen = new Set();
  const candidates = [];
  for (const doc of exactHits) {
    if (seen.has(doc.entityId)) continue;
    seen.add(doc.entityId);
    candidates.push({ doc, fromExact: true });
  }
  for (const doc of searchDocs) {
    if (seen.has(doc.entityId)) continue;
    seen.add(doc.entityId);
    candidates.push({ doc, fromExact: false });
  }

  let bestTrialTier = TRIAL_MATCH_TIER.SECONDARY;
  const scored = candidates.map((entry, idx) => {
    if (entry.doc.kind !== "trial") return { ...entry, idx, trialTier: null };
    const trialTier = entry.fromExact
      ? Math.max(TRIAL_MATCH_TIER.EXACT, classifyTrialMatch(entry.doc, query))
      : classifyTrialMatch(entry.doc, query);
    if (trialTier > bestTrialTier) bestTrialTier = trialTier;
    return { ...entry, idx, trialTier };
  });

  const minTrialTier =
    bestTrialTier >= TRIAL_MATCH_TIER.WORD
      ? TRIAL_MATCH_TIER.WORD
      : bestTrialTier >= TRIAL_MATCH_TIER.PREFIX
        ? TRIAL_MATCH_TIER.PREFIX
        : TRIAL_MATCH_TIER.SECONDARY;

  const filtered = scored.filter(entry => {
    if (entry.doc.kind !== "trial") return true;
    if (entry.trialTier < minTrialTier) return false;
    if (entry.trialTier === TRIAL_MATCH_TIER.SECONDARY) {
      return matchesSearchTextBoundary(entry.doc, query);
    }
    return true;
  });

  filtered.sort((a, b) => {
    const rankA = a.fromExact ? 3 : a.trialTier !== null && a.trialTier >= TRIAL_MATCH_TIER.WORD ? 2 : a.trialTier === TRIAL_MATCH_TIER.PREFIX ? 1 : 0;
    const rankB = b.fromExact ? 3 : b.trialTier !== null && b.trialTier >= TRIAL_MATCH_TIER.WORD ? 2 : b.trialTier === TRIAL_MATCH_TIER.PREFIX ? 1 : 0;
    if (rankA !== rankB) return rankB - rankA;
    if (a.trialTier !== null && b.trialTier !== null && a.trialTier !== b.trialTier) {
      return b.trialTier - a.trialTier;
    }
    return a.idx - b.idx;
  });

  return filtered.slice(0, take).map(entry => entry.doc);
}
