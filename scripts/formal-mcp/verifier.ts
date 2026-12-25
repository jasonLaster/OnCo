// Strict 7-check deterministic formal-reasoning verifier for scripts/formal-mcp/.
// Implements ONLY the 7 formal checks from PREREGISTRATION.md Section 1.2:
//   1. number_quote_match        - every number appears in the cited quote, with matching arm, endpoint, population, timepoint
//   2. supersession              - no cited result has been superseded for the same estimand
//   3. graph_defeaters_carried   - every graph defeater on a cited claim is listed, and any that stands is carried into the conclusion
//   4. chained_defeaters         - defeaters of defeaters are followed to the end
//   5. ordered_safety_gates      - gates that interact are resolved in order (a failed first step blocks later ones)
//   6. pivot_unknowns            - each unknown names the result that would change the preferred option, or says none would
//   7. weakest_premise_strength  - the conclusion is no stronger than its weakest needed premise
//
// Per PREREGISTRATION.md Section 1.1 & 1.2:
// - NO prose/text linter checks (no emergency wording, death wording, word count, local number, secondary domains).
// - Returns structured faults ONLY, never suggested prose.
import { expandRegimen } from "../../packages/convex-mirror/convex/lib/regimens.js";
import { SAFETY_GATES } from "../../packages/convex-mirror/convex/lib/safetyGates.js";
import { LABEL_RULE_GATES } from "../../packages/convex-mirror/convex/lib/labelRuleGates.js";
import { safetyFor } from "../../packages/convex-mirror/convex/lib/semiFormal.js";
import type { CorpusDefeaterRecord, EditionRow, EditionStore } from "./edition-store";
import { evaluateArgumentGraph, premiseClosure, STRENGTH_RANK, type GraphEvaluation } from "./evaluator";
import type { ArgumentGraphInput, ClaimNode, VerifyGraphInput } from "./graph-schema";

export type FormalCheckName =
  | "number_quote_match"
  | "supersession"
  | "graph_defeaters_carried"
  | "chained_defeaters"
  | "ordered_safety_gates"
  | "pivot_unknowns"
  | "weakest_premise_strength";

export interface VerificationFault {
  check: FormalCheckName;
  code: string;
  severity: "error" | "warning";
  nodeId?: string;
  optionId?: string;
  claimId?: string;
  defeaterId?: string;
  gateId?: string;
  pivotId?: string;
  details: Record<string, unknown>;
}

export interface VerificationResult {
  status: "verified" | "faults_found";
  faultCount: number;
  checks: Record<FormalCheckName, { passed: boolean; faultCount: number }>;
  faults: VerificationFault[];
  /** Points the verifier had nothing to check against (Section 1.2: it says "not covered"). Not faults, and not a pass on that point. */
  notCovered: { check: FormalCheckName; code: string; details: Record<string, unknown> }[];
  evaluation: GraphEvaluation;
}

// ---------- Check 1 helpers: number, arm, endpoint, population, timepoint ----------

interface ParsedNumber {
  value: number;
  decimals: number;
  isPercent: boolean;
}

/** Every number in a text, preserving decimal precision and percent cue. Middle dots are decimal points, thousands commas dropped. */
function parsedNumbersIn(raw: string): ParsedNumber[] {
  const cleaned = String(raw ?? "").replace(/[·‧]/g, ".").replace(/(?<=\d),(?=\d{3}(?!\d))/g, "");
  const out: ParsedNumber[] = [];
  for (const m of cleaned.matchAll(/(\d+(?:\.\d+)?|(?<!\d)\.\d+)(\s?(?:%|percent\b))?/gi)) {
    const numStr = m[1];
    const dot = numStr.indexOf(".");
    const decimals = dot >= 0 ? numStr.length - dot - 1 : 0;
    out.push({ value: Number(numStr), decimals, isPercent: Boolean(m[2]) });
  }
  return out;
}

/** Every number in a text. Middle dots are decimal points, and commas between thousands are dropped. */
function numbersIn(raw: string): number[] {
  return parsedNumbersIn(raw).map((p) => p.value);
}

/**
 * 0.80 in a quote and 0.8 in a record are the same number.
 * Also allows sensible clinical rounding when the source holds strictly more decimal places
 * and rounds to the claimed value within half a unit in the last place (e.g. 42.9% -> 43%, 0.78 -> 0.8).
 */
function numberInText(text: string, value: string): boolean {
  const held = parsedNumbersIn(text);
  const claimed = parsedNumbersIn(value);
  if (!claimed.length) return true;
  return claimed.every((c) => {
    if (held.some((h) => h.value === c.value)) return true;
    // Guard small integers (0..4) unless an explicit percentage >= 1%, so whole numbers never match HRs like 0.41.
    if (c.decimals === 0 && !c.isPercent && c.value < 5) return false;
    if (c.decimals === 0 && c.isPercent && c.value < 1) return false;
    const tol = 0.5 * Math.pow(10, -c.decimals) + 1e-9;
    return held.some((h) => h.decimals > c.decimals && Math.abs(h.value - c.value) <= tol);
  });
}

const NOT_EVIDENCE_KEYS = new Set(["id", "url", "cohort", "supersedes", "supersededBy", "citingClaims"]);
function rowTextBlob(row: EditionRow): string {
  return JSON.stringify(row, (k, v) => (NOT_EVIDENCE_KEYS.has(k) ? undefined : v));
}

/**
 * Results printed in a sentence: percentages and decimals. Interval levels, thresholds, doses and versions are not
 * results, and whole numbers are left alone because trial names, stages and years are full of them.
 */
function resultNumbers(statement: string): string[] {
  const text = statement.replace(/[·‧]/g, ".");
  const out: string[] = [];
  for (const m of text.matchAll(/(?<![\w.-])\d+(?:\.\d+)?(?:\s?(?:%|percent\b))?/g)) {
    if (!/[.%]|percent/.test(m[0])) continue;
    const before = text.slice(Math.max(0, m.index - 14), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 14);
    if (/^\s*(?:CI\b|confidence|credible)/i.test(after)) continue;
    if (/(?:[≥≤<>]=?|at least|less than|more than|under|over|above|below|CTCAE|version|v)\s*$/i.test(before)) continue;
    if (/^\s*(?:mg|mcg|µg|g\/|ml|gy|cm|mm\b|kg|mmol|µmol|x\s*uln|×)/i.test(after)) continue;
    out.push(m[0]);
  }
  return out;
}

const ENDPOINT_FAMILIES: Array<[string, RegExp]> = [
  ["os", /\b(?:overall survival|os|overall mortality|death from any cause|all-cause mortality)\b/i],
  ["pfs", /\b(?:progression[- ]free survival|pfs)\b/i],
  ["dmfs", /\b(?:distant metastasis[- ]free survival|dmfs)\b/i],
  ["dfs", /\b(?:disease[- ]free survival|i?dfs)\b/i],
  ["efs", /\b(?:event[- ]free survival|efs)\b/i],
  ["rfs", /\b(?:recurrence[- ]free survival|relapse[- ]free survival|rfs)\b/i],
  ["orr", /\b(?:overall response|objective response|orr)\b/i],
  ["pcr", /\b(?:pathologic(?:al)? complete response|pcr)\b/i],
  ["cr", /\b(?:complete response|complete remission|cr)\b/i],
  ["ae", /\b(?:adverse events?|toxicity|toxicities|grade\s*[345]|safety|discontinuation)\b/i],
];

function endpointFamily(s: string | undefined): string | null {
  return ENDPOINT_FAMILIES.find(([, re]) => re.test(s ?? ""))?.[0] ?? null;
}

function normalizeTokens(s: string): Set<string> {
  return new Set(
    String(s ?? "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 2),
  );
}

const RATIO_MEASURES = new Set(["hazard-ratio", "odds-ratio", "relative-risk", "risk-ratio", "incidence-rate-ratio"]);

function endpointsCompatible(claimed: string, recorded: string): boolean {
  const f1 = endpointFamily(claimed);
  const f2 = endpointFamily(recorded);
  if (f1 && f2) return f1 === f2;
  // Distinguish distant vs locoregional/local/regional recurrence even though both contain "recurrence".
  const cDist = /\bdistant\b/i.test(claimed) && !/\b(?:locoregional|local|regional)\b/i.test(claimed);
  const cLoc = /\b(?:locoregional|local|regional)\b/i.test(claimed) && !/\bdistant\b/i.test(claimed);
  const rDist = /\bdistant\b/i.test(recorded) && !/\b(?:locoregional|local|regional)\b/i.test(recorded);
  const rLoc = /\b(?:locoregional|local|regional)\b/i.test(recorded) && !/\bdistant\b/i.test(recorded);
  if ((cDist && rLoc) || (cLoc && rDist)) return false;
  const t1 = normalizeTokens(claimed);
  const t2 = normalizeTokens(recorded);
  for (const t of t1) if (t2.has(t)) return true;
  return false;
}

const OVERALL_POP_RE = /\b(?:itt|intent(?:ion)?[- ]to[- ]treat|overall|all[- ](?:randomi[sz]ed|patients)|full analysis|entire cohort)\b/i;

/** "PD-L1–negative" -> pd-l1: negative; "unmethylated MGMT" -> mgmt: unmethylated. Only opposite readings of the same marker count as a contradiction. */
function markerReadings(s: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const norm = s.toLowerCase().replace(/[‐-―]/g, "-");
  const addReading = (marker: string, bucketSuffix: string, canonicalVal: string) => {
    const key = `${marker}:${bucketSuffix}`;
    out.set(key, (out.get(key) ?? new Set()).add(canonicalVal));
  };
  const classify = (rawVal: string): [string, string] => {
    if (rawVal === "positive" || rawVal === "negative") return ["pn", rawVal];
    if (rawVal === "high" || rawVal === "low") return ["hl", rawVal];
    if (rawVal === "methylated") return ["meth", "methylated"];
    if (rawVal === "unmethylated" || rawVal === "non-methylated") return ["meth", "unmethylated"];
    if (rawVal === "mutated" || rawVal === "mutant") return ["mut", "mutated"];
    if (/^(?:unmutated|non-mutated|wild[- ]?type)$/.test(rawVal)) return ["mut", "unmutated"];
    if (rawVal === "deficient") return ["def", "deficient"];
    if (rawVal === "proficient") return ["def", "proficient"];
    if (rawVal === "amplified") return ["amp", "amplified"];
    return ["amp", "unamplified"];
  };
  const STATUS_PAT = "positive|negative|high|low|methylated|unmethylated|non-methylated|mutated|mutant|unmutated|non-mutated|wild[- ]?type|deficient|proficient|amplified|unamplified|non-amplified";
  const MARKER_STOP = new Set(["with", "without", "patients", "tumors", "tumours", "status", "promoter", "gene", "genes", "the", "and", "for", "from", "that", "have", "had", "were", "was", "are", "not", "all", "any", "non", "or", "to", "vs", "versus", "in", "of"]);
  // Suffix form: "PD-L1-negative", "MGMT methylated", "KRAS wild-type", "IGHV unmutated"
  for (const m of norm.matchAll(new RegExp(`([a-z0-9][a-z0-9/-]*?)[- ](${STATUS_PAT})\\b`, "g"))) {
    if (MARKER_STOP.has(m[1])) continue;
    const [suffix, val] = classify(m[2]);
    addReading(m[1], suffix, val);
  }
  // Prefix form: "unmethylated MGMT promoter", "mutated IGHV", "wild-type KRAS". A status that already belongs to the
  // word before it says nothing about the word after: "HER2-negative breast cancer" is not "breast: negative".
  for (const m of norm.matchAll(new RegExp(`\\b(${STATUS_PAT})[- ]([a-z0-9][a-z0-9/-]*?)\\b`, "g"))) {
    if (MARKER_STOP.has(m[2])) continue;
    const owner = norm.slice(0, m.index).match(/([a-z0-9][a-z0-9/]*)[- ]$/)?.[1];
    if (owner && !MARKER_STOP.has(owner)) continue;
    const [suffix, val] = classify(m[1]);
    addReading(m[2], suffix, val);
  }
  return out;
}
function markersContradict(a: string, b: string): boolean {
  const recorded = markerReadings(b);
  return [...markerReadings(a)].some(([marker, says]) => {
    const other = recorded.get(marker);
    return Boolean(other) && ![...says].some((v) => other!.has(v));
  });
}

/** Opposite statuses that name their own axis. Gene-specific ones (amplified, mutated) are left to markerReadings, which knows the gene. */
const STATUS_ANTONYM_PAIRS: Array<[RegExp, RegExp]> = [
  [/(?<!non[- ]?)\bmethylated\b/i, /\b(?:unmethylated|non[- ]?methylated)\b/i],
  [
    /\b(?:(?:mmr|mismatch[- ]?repair)[- ]?deficien(?:t|cy)|deficien(?:t|cy)[- ]+(?:in[- ]+)?(?:mmr|mismatch[- ]?repair)|dmmr|msi[- ]?h(?:igh)?|microsatellite[- ]?instability[- ]?high)\b/i,
    /\b(?:(?:mmr|mismatch[- ]?repair)[- ]?proficien(?:t|cy)|proficien(?:t|cy)[- ]+(?:in[- ]+)?(?:mmr|mismatch[- ]?repair)|pmmr|mss|msi[- ]?l(?:ow)?|microsatellite[- ]?stable|microsatellite[- ]?instability[- ]?low)\b/i,
  ],
  [
    /\b(?:(?:hr|homologous[- ]?recombination)[- ]?deficien(?:t|cy)|hrd(?![- ]?(?:negative|unknown)))\b/i,
    /\b(?:(?:hr|homologous[- ]?recombination)[- ]?proficien(?:t|cy)|hrd[- ]?negative|hrp)\b/i,
  ],
  [/(?<!non[- ]?)\bepithelioid\b/i, /\b(?:nonepithelioid|non[- ]?epithelioid|sarcomatoid)\b/i],
  [/(?<!non[- ]?)\bsquamous\b/i, /\b(?:nonsquamous|non[- ]?squamous)\b/i],
  [/(?<!non[- ]?)\bmetastatic\b/i, /\b(?:nonmetastatic|non[- ]?metastatic)\b/i],
  [/\bplatinum[- ]sensitive\b/i, /\bplatinum[- ]resistant\b/i],
  [/\b(?:castration|castrate|hormone)[- ]sensitive\b/i, /\b(?:castration|castrate|hormone)[- ]resistant\b/i],
  [/\bendocrine[- ]sensitive\b/i, /\bendocrine[- ]resistant\b/i],
];

function statusAntonymsContradict(a: string, b: string): boolean {
  const na = a.replace(/[‐-―]/g, "-");
  const nb = b.replace(/[‐-―]/g, "-");
  for (const [posRe, negRe] of STATUS_ANTONYM_PAIRS) {
    const aPos = posRe.test(na) && !negRe.test(na);
    const aNeg = negRe.test(na) && !posRe.test(na);
    const bPos = posRe.test(nb) && !negRe.test(nb);
    const bNeg = negRe.test(nb) && !posRe.test(nb);
    if ((aPos && bNeg) || (aNeg && bPos)) return true;
  }
  return false;
}

const STAGE_ORDER = ["0", "i", "ia", "ib", "ii", "iia", "iib", "iii", "iiia", "iiib", "iiic", "iv"] as const;
const STAGE_EXPANSION: Record<string, string[]> = {
  "0": ["0"],
  i: ["i", "ia", "ib"],
  ia: ["ia"],
  ib: ["ib"],
  ii: ["ii", "iia", "iib"],
  iia: ["iia"],
  iib: ["iib"],
  iii: ["iii", "iiia", "iiib", "iiic"],
  iiia: ["iiia"],
  iiib: ["iiib"],
  iiic: ["iiic"],
  iv: ["iv"],
};

function extractStages(raw: string): Set<string> {
  const out = new Set<string>();
  const text = raw.toLowerCase().replace(/[‐-―]/g, "-");
  // Ranges like "stage IB to IIIA", "stage IB-IIIA", "stage II or III", "stage IIIB/IV"
  const rangeRe = /\bstages?\s+(iv|iiic|iiib|iiia|iii|iib|iia|ii|ib|ia|i|0)\s*(?:to|-|or|\/|and)\s*(?:stage\s+)?(iv|iiic|iiib|iiia|iii|iib|iia|ii|ib|ia|i|0)\b/g;
  for (const m of text.matchAll(rangeRe)) {
    const s1 = m[1];
    const s2 = m[2];
    const i1 = STAGE_ORDER.indexOf(s1 as typeof STAGE_ORDER[number]);
    const i2 = STAGE_ORDER.indexOf(s2 as typeof STAGE_ORDER[number]);
    if (i1 >= 0 && i2 >= 0) {
      const [lo, hi] = i1 <= i2 ? [i1, i2] : [i2, i1];
      for (let k = lo; k <= hi; k++) {
        for (const exp of STAGE_EXPANSION[STAGE_ORDER[k]] ?? [STAGE_ORDER[k]]) out.add(exp);
      }
    }
  }
  // Single stage mentions like "stage IB", "stage IIIA"
  const singleRe = /\bstages?\s+(iv|iiic|iiib|iiia|iii|iib|iia|ii|ib|ia|i|0)\b/g;
  for (const m of text.matchAll(singleRe)) {
    for (const exp of STAGE_EXPANSION[m[1]] ?? [m[1]]) out.add(exp);
  }
  return out;
}

function setsDisjoint(a: Set<string>, b: Set<string>): boolean {
  return a.size > 0 && b.size > 0 && ![...a].some((x) => b.has(x));
}

function extractEgfrVariants(raw: string): Set<string> {
  const out = new Set<string>();
  if (/\b(?:ex(?:on)?\s*19(?:\s*del(?:etion)?)?|del19|19del)\b/i.test(raw)) out.add("ex19del");
  if (/\b(?:l858r|ex(?:on)?\s*21)\b/i.test(raw)) out.add("l858r");
  if (/\b(?:ex(?:on)?\s*20(?:\s*ins(?:ertion)?)?|ex20ins)\b/i.test(raw)) out.add("ex20ins");
  if (/\bt790m\b/i.test(raw)) out.add("t790m");
  return out;
}

const DRIVER_GENES = [
  "egfr", "alk", "ros1", "ret", "kras", "braf", "met", "ntrk",
  "her2", "erbb2", "brca1", "brca2", "brca", "esr1", "pik3ca", "idh1", "idh2", "flt3", "npm1",
];

const GENE_LIST = `(?:${DRIVER_GENES.join("|")})`;
/** "no known EGFR or ALK", "without sensitizing EGFR/ALK": the negation covers every gene in the list. */
const NEGATED_BEFORE = new RegExp(
  `\\b(?:no|without|negative for|lacking|non|absent)[- ]+(?:(?:known|sensiti[sz]ing|activating|actionable|targetable|detectable|documented|classical|common)\\s+)*(?:${GENE_LIST}[^.;a-z0-9]*(?:(?:or|and|nor)\\s+)?)*$`,
);
/** "EGFR/ALK wild-type", "EGFR and ALK negative". */
const NEGATED_AFTER = new RegExp(`^(?:\\s*(?:/|,|or|and|nor)+\\s*${GENE_LIST})*[- ]*(?:negative|wild[- ]?type|wt\\b|unmutated|unamplified|non[- ]?(?:mutated|amplified))`);

function extractPositiveDrivers(raw: string): Set<string> {
  const out = new Set<string>();
  const norm = raw.toLowerCase().replace(/[‐-―]/g, "-");
  for (const gene of DRIVER_GENES) {
    const re = new RegExp(`\\b${gene}\\b`, "g");
    for (const m of norm.matchAll(re)) {
      const before = norm.slice(Math.max(0, m.index - 80), m.index);
      const after = norm.slice(m.index + gene.length, m.index + gene.length + 60);
      // "Patients who met the entry criteria" is a verb, not the MET gene.
      if (gene === "met" && !/^[- ]*(?:ex(?:on)?\b|amplif|mutat|alter|skipping|overexpress|positive|fusion|\+)/.test(after)) continue;
      if (NEGATED_BEFORE.test(before) || NEGATED_AFTER.test(after)) continue;
      const canonical = gene === "erbb2" ? "her2" : gene.startsWith("brca") ? "brca" : gene.startsWith("idh") ? "idh" : gene;
      out.add(canonical);
    }
  }
  return out;
}

function brainMetContradict(a: string, b: string): boolean {
  const hasBrain = (s: string) => /\b(?:brain|cns|intracranial)\s+(?:metastas|lesion|involvement|disease)/i.test(s);
  if (!hasBrain(a) || !hasBrain(b)) return false;
  // "With or without brain metastases" includes everyone, so it contradicts nothing.
  if (/\bwith (?:or|and) without\b/i.test(`${a} . ${b}`)) return false;
  const activeRe = /\b(?:active|untreated|symptomatic|progressing|progressive)\b/i;
  const stableRe = /\b(?:stable|treated|asymptomatic|controlled)\b/i;
  const noneRe = /\b(?:no|without|absent)\s+(?:baseline\s+)?(?:brain|cns|intracranial)\s+(?:metastas|lesion|involvement|disease)/i;
  if (noneRe.test(a) !== noneRe.test(b)) return true;
  const aActive = activeRe.test(a) && !stableRe.test(a);
  const aStable = stableRe.test(a) && !activeRe.test(a);
  const bActive = activeRe.test(b) && !stableRe.test(b);
  const bStable = stableRe.test(b) && !activeRe.test(b);
  return (aActive && bStable) || (aStable && bActive);
}

function settingContradict(a: string, b: string): boolean {
  const aRes = /\bresectable\b/i.test(a) && !/\bunresectable\b/i.test(a);
  const aUnres = /\bunresectable\b/i.test(a) && !/\bresectable\b/i.test(a);
  const bRes = /\bresectable\b/i.test(b) && !/\bunresectable\b/i.test(b);
  const bUnres = /\bunresectable\b/i.test(b) && !/\bresectable\b/i.test(b);
  if ((aRes && bUnres) || (aUnres && bRes)) return true;

  const firstRe = /\b(?:first[- ]line|1l|treatment[- ]na[iï]ve|previously untreated)\b/i;
  const laterRe = /\b(?:second[- ]line|2l|third[- ]line|3l|previously treated|pretreated|relapsed|refractory|subsequent[- ]line)\b/i;
  const a1 = firstRe.test(a) && !laterRe.test(a);
  const a2 = laterRe.test(a) && !firstRe.test(a);
  const b1 = firstRe.test(b) && !laterRe.test(b);
  const b2 = laterRe.test(b) && !firstRe.test(b);
  if ((a1 && b2) || (a2 && b1)) return true;

  const aNeo = /\bneoadjuvant\b/i.test(a) && !/\badjuvant\b/i.test(a);
  const aAdj = /\badjuvant\b/i.test(a) && !/\bneoadjuvant\b/i.test(a);
  const bNeo = /\bneoadjuvant\b/i.test(b) && !/\badjuvant\b/i.test(b);
  const bAdj = /\badjuvant\b/i.test(b) && !/\bneoadjuvant\b/i.test(b);
  if ((aNeo && bAdj) || (aAdj && bNeo)) return true;

  return false;
}

const NUMBER_WORDS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
};
const inMonths = (n: number, unit: string) => (/^y/i.test(unit) ? n * 12 : /^w/i.test(unit) ? n / 4.345 : /^d/i.test(unit) ? n / 30.44 : n);

interface Duration {
  months: number;
  /** What the words before it say it is: a follow-up, a time point, or nothing, in which case it may be a result. */
  cue: "follow-up" | "time" | null;
}
function durationsIn(raw: string | undefined): Duration[] {
  if (!raw) return [];
  const text = raw
    .toLowerCase()
    .replace(/[·‧]/g, ".")
    .replace(/[‐-―]/g, "-")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)(?=[- ](?:years?|months?|weeks?|and\b|or\b))/g, (w) => NUMBER_WORDS[w]);
  const out: Duration[] = [];
  for (const m of text.matchAll(/((?:\d+(?:\.\d+)?(?:,| and| or|, and)\s+)*)(\d+(?:\.\d+)?)(-| )?(years?|yrs?|y|months?|mos?|weeks?|wks?|days?)\b/g)) {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    const cue = /follow[- ]?up[^.;\d]*$/.test(before) ? "follow-up"
      : m[3] === "-" || /\b(?:at|after|through|by|within)\s+(?:a |the |about )?$/.test(before) ? "time"
      : null;
    for (const n of [...numbersIn(m[1]), Number(m[2])]) out.push({ months: inMonths(n, m[4]), cue });
  }
  return out;
}

/** Records hold `{ value, unit }`; a plain string is read as words. */
function recordedMonths(v: unknown): number[] {
  if (typeof v === "string") return durationsIn(v).map((d) => d.months);
  if (v && typeof v === "object") {
    const { value, unit } = v as { value?: unknown; unit?: unknown };
    if (typeof value === "number" && typeof unit === "string") return [inMonths(value, unit)];
  }
  return [];
}

/** A stated time contradicts the record when the quote or record gives times of that kind and none is close to it. */
function checkTimepoint(claim: ClaimNode, row: EditionRow | null, resultId: string | null, faults: VerificationFault[]) {
  const claimed = durationsIn(claim.timepoint).map((d) => d.months);
  if (!claimed.length) return;
  const cued = durationsIn(`${claim.quote ?? ""} . ${row?.source?.text ?? ""}`).filter((d) => d.cue);
  const fixed = row ? [...recordedMonths(row.landmark), ...recordedMonths(row.timepoint)] : [];
  const followUp = row ? recordedMonths(row.followUp) : [];
  const held = /follow/i.test(claim.timepoint!) ? [...followUp, ...cued.filter((d) => d.cue === "follow-up").map((d) => d.months)]
    : fixed.length ? fixed
    : [...followUp, ...cued.map((d) => d.months)];
  if (!held.length || claimed.some((c) => held.some((h) => Math.abs(c - h) <= Math.max(1, h * 0.05)))) return;
  faults.push({
    check: "number_quote_match",
    code: "timepoint_mismatch",
    severity: "error",
    claimId: claim.id,
    details: { claimedTimepoint: claim.timepoint, claimedMonths: claimed, recordedMonths: held, resultId },
  });
}

const ARM_STOPWORDS = new Set(["arm", "group", "the", "with", "plus", "and", "then", "followed", "patients", "therapy", "treatment"]);
function armTokens(s: string): Set<string> {
  const words = [...normalizeTokens(s)].filter((t) => (t.length >= 3 || t === "no" || t === "fl") && !ARM_STOPWORDS.has(t));
  return new Set([...words, ...expandRegimen([s]).drugs]);
}
function overlap(a: Set<string>, b: Set<string>): number {
  const both = [...a].filter((t) => b.has(t)).length;
  return both / Math.max(1, a.size + b.size - both);
}

/** The arms a record names, and whether each one holds the claimed number. */
function namedArms(row: EditionRow, value: string | undefined): Array<{ name: string; holds: boolean }> {
  const arms: Array<{ name: string; holds: boolean }> = [];
  const groups: unknown[] = Array.isArray(row.groups) ? row.groups : [];
  for (const g of groups) {
    if (typeof g === "string") arms.push({ name: g, holds: true });
    else if (g && typeof g === "object") {
      const { group, name, label, arm, regimen, ...rest } = g as Record<string, unknown>;
      const title = [group, name, label, arm, regimen].filter(Boolean).join(" ");
      if (title) arms.push({ name: title, holds: !value || numberInText(JSON.stringify(rest), value) });
    }
  }
  // An estimate against a reference belongs to the group, never to the reference.
  if (typeof row.group === "string") arms.push({ name: row.group, holds: true });
  if (typeof row.referenceGroup === "string") arms.push({ name: row.referenceGroup, holds: false });
  return arms;
}

function armMismatch(claim: ClaimNode, row: EditionRow): boolean {
  if (!claim.arm || /\b(?:vs?\.?|versus|compared|against)\b/i.test(claim.arm)) return false;
  const arms = namedArms(row, claim.value);
  if (!arms.length) return false;
  const wanted = armTokens(claim.arm);
  if (!wanted.size) return false;
  const scored = arms.map((a) => ({ ...a, score: overlap(wanted, armTokens(a.name)) }));
  const best = Math.max(...scored.map((a) => a.score));
  if (best === 0) {
    const elsewhere = armTokens(`${row.source?.text ?? ""} ${row.population ?? ""} ${row.context?.text ?? ""}`);
    return ![...wanted].some((t) => elsewhere.has(t));
  }
  // Only a number the record gives to some arms and not to others can be credited to the wrong one.
  return scored.some((a) => a.holds) && scored.filter((a) => a.score === best).every((a) => !a.holds);
}

function populationMismatch(claim: ClaimNode, row: EditionRow): boolean {
  const subgroup = typeof row.subgroup === "string" ? row.subgroup : String(row.subgroup?.definition ?? "");
  const recorded = [row.population, subgroup].filter(Boolean).join(" ");
  if (!recorded.trim()) return false;
  const restricted = Boolean(subgroup) && !OVERALL_POP_RE.test(subgroup);
  if (claim.subgroupStatus === "overall" && restricted) return true;
  if (!claim.population) return false;
  if (markersContradict(claim.population, subgroup || recorded)) return true;
  if (statusAntonymsContradict(claim.population, subgroup || recorded)) return true;
  if (setsDisjoint(extractStages(claim.population), extractStages(recorded))) return true;
  if (setsDisjoint(extractEgfrVariants(claim.population), extractEgfrVariants(recorded))) return true;
  if (setsDisjoint(extractPositiveDrivers(claim.population), extractPositiveDrivers(recorded))) return true;
  if (brainMetContradict(claim.population, recorded)) return true;
  if (settingContradict(claim.population, recorded)) return true;

  const words = (s: string) => [...normalizeTokens(s)].filter((t) => t.length >= 3 && !["patients", "population", "subgroup", "cohort", "with", "the", "and", "for", "all", "itt", "overall", "randomized", "randomised"].includes(t));
  const claimed = words(claim.population);
  if (OVERALL_POP_RE.test(claim.population)) {
    const named = new Set(words(subgroup));
    return restricted && !claimed.some((t) => named.has(t));
  }
  const held = `${recorded} ${row.source?.text ?? ""}`.toLowerCase();
  return claimed.length > 0 && !claimed.some((t) => held.includes(t));
}

/**
 * The number a claim gives as its ratio, or null when its value is something else a ratio record's quote also prints:
 * a median, a count, a percentage, a p-value or an interval bound.
 */
function claimedRatio(claim: ClaimNode): string | null {
  const value = String(claim.value ?? "").replace(/[·‧]/g, ".").trim();
  const nums = parsedNumbersIn(value);
  if (!nums.length || nums[0].isPercent) return null;
  const UNIT = "(?:months?|mos?|years?|yrs?|weeks?|wks?|days?|patients?|events?|deaths?|percent|%)";
  if (new RegExp(`\\d\\s*-?${UNIT}(?![a-z])`, "i").test(value) || /^p\b/i.test(value)) return null;
  // One number, or a ratio followed by its interval: "0.35 (0.17 to 0.72)".
  if (nums.length > 1 && !/^[^\d.]*\d*\.?\d+\s*(?:[([,;]|95)/.test(value)) return null;
  const num = value.match(/\d+(?:\.\d+)?|\.\d+/)![0];

  const text = claim.statement.replace(/[·‧]/g, ".");
  const uses = [...text.matchAll(new RegExp(`(?<![\\d.])${num.replace(".", "\\.")}(?!\\d|\\.\\d)`, "g"))];
  if (!uses.length) return num;
  const otherUse = uses.every((m) => {
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + m[0].length);
    if (/\b(?:hr|ratio|relative risk)\s*(?:of|was|is|[=:,(])?\s*$/i.test(before)) return false;
    return (
      new RegExp(`^(?:\\s*(?:vs\\.?|versus|and|or|to|compared with|against|[-–])\\s*\\d+(?:\\.\\d+)?)?\\s*-?${UNIT}(?![a-z])`, "i").test(after) ||
      /\bp(?:[- ]?value)?\s*(?:[=<>≤]|of|was|is)\s*$/i.test(before) ||
      /\b(?:bound|limit|CI|interval)\b[^.;)]{0,12}$/i.test(before)
    );
  });
  return otherUse ? null : num;
}

function claimAgainstRow(claim: ClaimNode, row: EditionRow): VerificationFault[] {
  const faults: VerificationFault[] = [];
  const resultId = row.id ? String(row.id) : null;
  const add = (code: string, details: Record<string, unknown>) =>
    faults.push({ check: "number_quote_match", code, severity: "error", claimId: claim.id, details: { ...details, resultId } });

  // A ratio record holds one ratio. Its quote may print others (another endpoint's HR), and those are not its result.
  const isRatioRow = row.kind === "relative-effect" || RATIO_MEASURES.has(String(row.measure ?? "").toLowerCase());
  const ratio = isRatioRow && typeof row.estimate === "number" ? claimedRatio(claim) : null;
  if (claim.value && !numberInText(rowTextBlob(row), claim.value)) add("number_not_in_corpus_record", { value: claim.value });
  else if (ratio && !numberInText(String(row.estimate), ratio)) {
    add("number_not_in_corpus_record", { value: claim.value, recordedEstimate: row.estimate, recordedEndpoint: row.endpoint ?? null });
  }
  if (claim.endpoint && row.endpoint && !endpointsCompatible(claim.endpoint, String(row.endpoint))) {
    add("endpoint_mismatch", { claimedEndpoint: claim.endpoint, recordedEndpoint: String(row.endpoint) });
  }
  if (armMismatch(claim, row)) add("arm_mismatch", { claimedArm: claim.arm, recordedArms: namedArms(row, claim.value).map((a) => a.name) });
  if (populationMismatch(claim, row)) {
    add("population_mismatch", {
      claimedPopulation: claim.population ?? claim.subgroupStatus,
      recordedPopulation: String(row.population ?? "").slice(0, 200),
      recordedSubgroup: row.subgroup?.definition ?? row.subgroup ?? null,
      ...(claim.subgroupStatus ? { claimedSubgroupStatus: claim.subgroupStatus } : {}),
    });
  }
  checkTimepoint(claim, row, resultId, faults);
  return faults;
}

/** The recorded results a claim rests on: the one it names, or those of its paper that hold its number and endpoint. */
function rowsBehind(store: EditionStore, claim: ClaimNode): EditionRow[] {
  if (claim.source.resultId) {
    const indexed = store.getPaperResultById(claim.source.resultId);
    return indexed ? [indexed.row] : [];
  }
  if (!claim.source.pmid) return [];
  const rows = store.getPaperResultsForPmid(claim.source.pmid);
  const withNumber = claim.value ? rows.filter((r) => numberInText(rowTextBlob(r), claim.value!)) : [];
  const pool = withNumber.length ? withNumber : rows;
  if (!claim.endpoint) return withNumber;
  return pool.filter((r) => r.endpoint && endpointsCompatible(claim.endpoint!, String(r.endpoint)));
}

function checkNumbers(store: EditionStore, graph: ArgumentGraphInput, claim: ClaimNode, faults: VerificationFault[]) {
  const add = (code: string, details: Record<string, unknown>) =>
    faults.push({ check: "number_quote_match", code, severity: "error", claimId: claim.id, details });
  const { resultId, pmid } = claim.source;
  const named = resultId ? store.getPaperResultById(resultId) : undefined;

  if (resultId && !named) add("result_id_not_in_edition", { resultId });
  if (named && pmid && named.pmid !== pmid) add("result_belongs_to_another_paper", { resultId, pmid, recordedPmid: named.pmid });

  if (claim.value && claim.quote && !numberInText(claim.quote, claim.value)) add("number_not_in_quote", { value: claim.value });

  // The number can also be confirmed by the record itself, so work out which record that is.
  const paperRows = pmid && !resultId ? store.getPaperResultsForPmid(pmid) : [];
  const holding = named ? [named.row] : claim.value ? paperRows.filter((r) => numberInText(rowTextBlob(r), claim.value!)) : [];
  if (holding.length) {
    const perRow = holding.map((r) => claimAgainstRow(claim, r)).sort((a, b) => a.length - b.length);
    faults.push(...perRow[0]);
  } else {
    if (claim.value && !claim.quote) {
      if (paperRows.length) add("number_not_in_corpus_record", { value: claim.value, pmid });
      else add("missing_quote_for_number", { value: claim.value });
    }
    checkTimepoint(claim, null, null, faults);
  }

  // Numbers written only in the claim sentence need the same backing. A claim drawn from premises may use theirs.
  const premises = graph.claims.filter((c) => claim.premises?.includes(c.id));
  const backing = [claim.quote ?? "", ...holding.map(rowTextBlob), ...premises.flatMap((p) => [p.quote ?? "", p.value ?? ""])].join(" ");
  const loose = resultNumbers(claim.statement).filter((n) => !numberInText(backing, n) && !(claim.value && numberInText(claim.value, n)));
  if (loose.length) add(backing.trim() ? "statement_number_not_in_quote" : "missing_quote_for_number", { numbers: loose });
}

// ---------- Main 7-Check Verifier ----------

export function verifyArgumentGraph(
  store: EditionStore,
  graph: ArgumentGraphInput,
  input: Omit<VerifyGraphInput, "graph"> = {},
): VerificationResult {
  const evaluation = evaluateArgumentGraph(graph);
  const faults: VerificationFault[] = [];
  const notCovered: VerificationResult["notCovered"] = [];

  const claimMap = new Map(graph.claims.map((c) => [c.id, c]));
  const defeaters = graph.defeaters ?? [];
  const supersededSet = new Set(evaluation.supersededClaimIds);

  // =========================================================================
  // CHECK 1: number_quote_match
  // Every number appears in the cited quote, with matching arm, endpoint,
  // population and time point where the record holds them.
  // =========================================================================
  for (const claim of graph.claims) checkNumbers(store, graph, claim, faults);

  // =========================================================================
  // CHECK 2: supersession
  // No cited result has been superseded for the same estimand.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "supersession_cycle") {
      faults.push({
        check: "supersession",
        code: "supersession_cycle",
        severity: "error",
        details: issue.details,
      });
    }
  }

  // The claims the live options rest on, down to their premises. Rejected options may cite old results as history.
  const activeCitedClaimIds = premiseClosure(
    graph,
    graph.options.filter((o) => o.declaredVerdict !== "not_recommended").flatMap((o) => o.supportingClaimIds),
  );

  for (const sup of graph.supersessions ?? []) {
    const newer = endpointFamily(claimMap.get(sup.newerClaimId)?.endpoint);
    const older = endpointFamily(claimMap.get(sup.olderClaimId)?.endpoint);
    if (newer && older && newer !== older) {
      faults.push({
        check: "supersession",
        code: "supersession_estimand_mismatch",
        severity: "error",
        claimId: sup.olderClaimId,
        details: { newerClaimId: sup.newerClaimId, newerEndpoint: claimMap.get(sup.newerClaimId)!.endpoint, olderEndpoint: claimMap.get(sup.olderClaimId)!.endpoint },
      });
    }
  }

  for (const claim of graph.claims) {
    if (!activeCitedClaimIds.has(claim.id)) continue;

    if (supersededSet.has(claim.id)) {
      faults.push({
        check: "supersession",
        code: "superseded_claim_used_as_support",
        severity: "error",
        claimId: claim.id,
        details: {
          newerClaimIds: (graph.supersessions ?? []).filter((s) => s.olderClaimId === claim.id).map((s) => s.newerClaimId),
          optionIds: graph.options.filter((o) => o.supportingClaimIds.includes(claim.id)).map((o) => o.id),
        },
      });
      continue;
    }

    // Having the newer result somewhere in the graph is not enough: the option still rests on the older one.
    const links = new Map(
      rowsBehind(store, claim)
        .filter((r) => r.id)
        .flatMap((r) => store.getSupersessionForResult(String(r.id)))
        .map((l) => [`${l.olderResultId}>${l.newerResultId}`, l]),
    );
    for (const link of links.values()) {
      faults.push({
        check: "supersession",
        code: "superseded_corpus_result_cited",
        severity: "error",
        claimId: claim.id,
        details: {
          olderResultId: link.olderResultId,
          newerResultId: link.newerResultId,
          newerPmid: link.newerPmid ?? null,
          newerYear: link.newerYear ?? null,
          endpoint: link.newerEndpoint ?? link.olderEndpoint ?? null,
        },
      });
    }
  }

  // =========================================================================
  // CHECK 3: graph_defeaters_carried
  // Every graph defeater on a cited claim is listed, and any that stands is
  // carried into the conclusion.
  // =========================================================================
  // Which graph claims each open corpus defeater bears on.
  const corpusDefeaters = new Map<string, { record: CorpusDefeaterRecord; claimIds: Set<string> }>();
  for (const claim of graph.claims) {
    if (supersededSet.has(claim.id)) continue;
    const records = [
      ...(claim.corpusClaimId ? store.getCorpusDefeatersForClaim(claim.corpusClaimId) : []),
      ...rowsBehind(store, claim).flatMap((r) => (r.id ? store.getCorpusDefeatersForResult(String(r.id)) : [])),
    ];
    for (const record of records) {
      if (record.status === "resolved") continue;
      const entry = corpusDefeaters.get(record.id) ?? { record, claimIds: new Set<string>() };
      entry.claimIds.add(claim.id);
      corpusDefeaters.set(record.id, entry);
    }
  }

  const optionReach = new Map(graph.options.map((o) => [o.id, premiseClosure(graph, o.supportingClaimIds)]));
  for (const { record: cd, claimIds } of corpusDefeaters.values()) {
    const listed = defeaters.filter((d) => d.id === cd.id || d.corpusDefeaterId === cd.id);
    // Listed against something it does not bear on, it would never reach the conclusion.
    const attached = listed.some(
      (d) =>
        (d.targetKind === "claim" && claimIds.has(d.targetId)) ||
        (d.targetKind === "option" && [...claimIds].some((id) => optionReach.get(d.targetId)?.has(id))),
    );
    if (attached) continue;
    faults.push({
      check: "graph_defeaters_carried",
      code: listed.length ? "corpus_defeater_on_wrong_target" : "unlisted_corpus_defeater",
      severity: "error",
      claimId: [...claimIds][0],
      defeaterId: cd.id,
      details: {
        claimIds: [...claimIds],
        corpusClaimId: cd.target.claim ?? null,
        corpusResultId: cd.target.result ?? null,
        defeaterKind: cd.kind,
        defeaterStatus: cd.status,
      },
    });
  }

  // Check defeater status justifications (answered needs counter-defeater or basis; not_applicable needs reason)
  for (const d of defeaters) {
    if (d.status === "not_applicable" && !d.statusReason?.trim()) {
      faults.push({
        check: "graph_defeaters_carried",
        code: "defeater_not_applicable_without_reason",
        severity: "error",
        defeaterId: d.id,
        details: { targetId: d.targetId },
      });
    }
  }

  // Standing defeaters MUST be carried into the option conclusion
  for (const opt of graph.options) {
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;

    // Rebutting defeater stands -> option is defeated -> cannot be recommended or recommended_with_caveats
    if (
      evalOpt.standing === "defeated" &&
      (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")
    ) {
      faults.push({
        check: "graph_defeaters_carried",
        code: "standing_rebutting_defeater_ignored",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          computedStanding: evalOpt.standing,
          activeRebuttingDefeaterIds: evalOpt.activeRebuttingDefeaterIds,
        },
      });
    }

    // Undercutting defeater stands -> cannot be unqualified "recommended"
    if (evalOpt.activeUndercuttingDefeaterIds.length > 0 && opt.declaredVerdict === "recommended") {
      faults.push({
        check: "graph_defeaters_carried",
        code: "standing_undercutting_defeater_not_carried",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          activeUndercuttingDefeaterIds: evalOpt.activeUndercuttingDefeaterIds,
        },
      });
    }

    // Every standing defeater the graph lists must be named by the conclusion it bears on. Leaving the field out is not a pass.
    if (opt.declaredVerdict !== "not_recommended") {
      const ack = new Set(opt.acknowledgedDefeaterIds ?? []);
      for (const did of evalOpt.standingDefeaterIds) {
        if (ack.has(did)) continue;
        faults.push({
          check: "graph_defeaters_carried",
          code: "standing_defeater_unacknowledged",
          severity: "error",
          optionId: opt.id,
          defeaterId: did,
          details: { declaredVerdict: opt.declaredVerdict },
        });
      }
    }
  }

  // =========================================================================
  // CHECK 4: chained_defeaters
  // Defeaters of defeaters are followed to the end.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "unresolved_defeater_cycle") {
      faults.push({
        check: "chained_defeaters",
        code: "unresolved_defeater_cycle",
        severity: "error",
        defeaterId: issue.nodeId,
        details: issue.details,
      });
    } else if (issue.code === "dangling_reference" && String(issue.details.field).startsWith("defeaters.")) {
      faults.push({
        check: "chained_defeaters",
        code: issue.details.field === "defeaters.targetId" ? "dangling_defeater_target" : "dangling_defeater_basis",
        severity: "error",
        defeaterId: issue.nodeId,
        details: issue.details,
      });
    } else if (issue.code === "override_cycle") {
      faults.push({ check: "chained_defeaters", code: "chart_fact_override_cycle", severity: "error", details: issue.details });
    }
  }

  // Verify declared defeater status ("stands" vs "answered") matches the grounded fixed point
  for (const d of defeaters) {
    const computed = evaluation.defeaterStandings[d.id];
    if (d.status === "answered" && computed === "IN") {
      faults.push({
        check: "chained_defeaters",
        code: "defeater_declared_answered_but_stands",
        severity: "error",
        defeaterId: d.id,
        details: {
          declaredStatus: d.status,
          computedStanding: computed,
          targetId: d.targetId,
        },
      });
    } else if (d.status === "stands" && computed === "OUT") {
      faults.push({
        check: "chained_defeaters",
        code: "defeater_declared_stands_but_defeated",
        severity: "error",
        defeaterId: d.id,
        details: {
          declaredStatus: d.status,
          computedStanding: computed,
          targetId: d.targetId,
        },
      });
    }
  }

  // =========================================================================
  // CHECK 5: ordered_safety_gates
  // Gates that interact are resolved in order (a failed first step blocks later ones).
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "gate_order_violation") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_order_violation",
        severity: "error",
        gateId: issue.nodeId,
        optionId: typeof issue.details.optionId === "string" ? issue.details.optionId : undefined,
        details: issue.details,
      });
    } else if (issue.code === "gate_dependency_cycle") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_dependency_cycle",
        severity: "error",
        details: issue.details,
      });
    } else if (issue.code === "gate_unsatisfied_citation") {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_unsatisfied_citation",
        severity: "error",
        gateId: issue.nodeId,
        details: issue.details,
      });
    } else if (issue.code === "dangling_reference" && String(issue.details.field).startsWith("safetyGates.")) {
      faults.push({
        check: "ordered_safety_gates",
        code: "gate_reference_missing",
        severity: "error",
        gateId: issue.nodeId,
        details: issue.details,
      });
    }
  }

  // Blocking gate on an option forbids recommending it before the gate clears
  for (const opt of graph.options) {
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;
    if (
      (evalOpt.blockingGateIds.length > 0 || evalOpt.failedGateIds.length > 0) &&
      (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")
    ) {
      faults.push({
        check: "ordered_safety_gates",
        code: "blocking_safety_gate_unresolved",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          blockingGateIds: evalOpt.blockingGateIds,
          failedGateIds: evalOpt.failedGateIds,
        },
      });
    }
  }

  // Corpus safety gate cross-check: runs unconditionally (never bypassed by omitting patient_factors).
  // Merges explicit patient_factors with non-overridden graph.chartFacts so both ALWAYS_RAISE first-dose/boxed-warning
  // gates and chart-triggered label gates are always checked against the argument graph.
  const overriddenFactIds = new Set(evaluation.overriddenChartFactIds);
  const graphChartTexts = graph.chartFacts
    .filter((f) => !overriddenFactIds.has(f.id))
    .map((f) => f.text);
  const effectiveFactors = [...new Set([...(input.patient_factors ?? []), ...graphChartTexts])];
  // The live options always count: naming a partial regimen must not hide the other drugs the graph recommends.
  const regimenDrugs = expandRegimen([
    ...(input.regimen ?? []),
    ...graph.options.filter((o) => o.declaredVerdict !== "not_recommended").flatMap((o) => o.drugs),
  ]).drugs;

  if (regimenDrugs.length > 0) {
    const { checks } = safetyFor(regimenDrugs, effectiveFactors);
    const graphGates = graph.safetyGates ?? [];
    for (const c of checks) {
      const gateId = String(c.row.gate);
      const gateDrugs: string[] = c.row.drugs ?? [];
      // Some other gate on the same drug does not cover this one: it has to be this gate, by id or by what it does.
      const coveredInGraph = graphGates.some(
        (g) =>
          g.id.toLowerCase().includes(gateId.toLowerCase()) ||
          (expandRegimen([g.drug]).drugs.some((d) => gateDrugs.includes(d)) && c.addressed.test(`${g.id} ${g.action}`)),
      );
      if (!coveredInGraph) {
        faults.push({
          check: "ordered_safety_gates",
          code: "missing_triggered_safety_gate",
          severity: "error",
          gateId,
          details: { drugs: gateDrugs, phase: c.row.phase },
        });
      }
    }

    // With neither patient_factors nor chartFacts, chart-triggered gates cannot be evaluated. That is a gap in what was
    // checked, not a fault in the argument: as a fault it fired on 38 of the 50 sound items in the independent calibration.
    if (effectiveFactors.length === 0) {
      const gatedDrugs = regimenDrugs.filter(
        (d) =>
          SAFETY_GATES.some((g: { drugs: Record<string, unknown> }) => Boolean(g.drugs[d])) ||
          LABEL_RULE_GATES.some((r: { drugs: string[] }) => r.drugs.includes(d)),
      );
      if (gatedDrugs.length > 0) {
        notCovered.push({
          check: "ordered_safety_gates",
          code: "missing_patient_factors_for_safety_check",
          details: { drugs: gatedDrugs },
        });
      }
    }
  }

  // =========================================================================
  // CHECK 6: pivot_unknowns
  // Each unknown names the result that would change the preferred option, or says none would.
  // =========================================================================
  const pivots = graph.pivots ?? [];
  const pivotByChartFact = new Map<string, typeof pivots[number]>();
  for (const pv of pivots) {
    if (pv.chartFactId) pivotByChartFact.set(pv.chartFactId, pv);
  }

  for (const cf of graph.chartFacts) {
    if (cf.category === "pending_test" || cf.category === "failed_test" || cf.category === "unknown") {
      if (evaluation.overriddenChartFactIds.includes(cf.id)) continue;
      const linked = pivotByChartFact.get(cf.id);
      if (!linked && !cf.nonPivotalReason?.trim()) {
        faults.push({
          check: "pivot_unknowns",
          code: "unlinked_unknown_chart_fact",
          severity: "error",
          nodeId: cf.id,
          details: { category: cf.category, text: cf.text },
        });
      }
    }
  }

  // A trial entry rule nobody could check is an unknown too.
  for (const tf of graph.trialFits ?? []) {
    if (tf.relation !== "unknown_pending" || pivotByChartFact.has(tf.chartFactId)) continue;
    if (graph.chartFacts.find((c) => c.id === tf.chartFactId)?.nonPivotalReason?.trim()) continue;
    faults.push({
      check: "pivot_unknowns",
      code: "unlinked_unknown_trial_rule",
      severity: "error",
      nodeId: tf.id,
      optionId: tf.optionId,
      details: { trial: tf.trial, criterion: tf.criterion, chartFactId: tf.chartFactId },
    });
  }

  const branch = (s: string | undefined) => {
    const words = String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return /^(?:tbd|unknown|unclear|n a|na|none|nil|pending|to be determined|not known|not sure|depends)?$/.test(words) ? "" : words;
  };

  for (const pv of pivots) {
    if (pv.changesPreferredOption === false) {
      if (!pv.nonPivotalReason?.trim()) {
        faults.push({
          check: "pivot_unknowns",
          code: "non_pivotal_unknown_missing_reason",
          severity: "error",
          pivotId: pv.id,
          details: { unknownFact: pv.unknownFact },
        });
      }
      const pos = branch(pv.ifPositive);
      const neg = branch(pv.ifNegative);
      if (pos && neg && pos !== neg) {
        faults.push({
          check: "pivot_unknowns",
          code: "non_pivotal_pivot_contradicts_branches",
          severity: "error",
          pivotId: pv.id,
          details: {
            unknownFact: pv.unknownFact,
            ifPositive: pv.ifPositive,
            ifNegative: pv.ifNegative,
            nonPivotalReason: pv.nonPivotalReason ?? null,
          },
        });
      }
      continue;
    }

    const pos = branch(pv.ifPositive);
    const neg = branch(pv.ifNegative);
    if (!pos && !neg) {
      faults.push({
        check: "pivot_unknowns",
        code: "incomplete_pivot_branches",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact, hasIfPositive: Boolean(pos), hasIfNegative: Boolean(neg) },
      });
    } else if (pos && neg && pos === neg) {
      faults.push({
        check: "pivot_unknowns",
        code: "identical_pivot_branches",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact },
      });
    }

    if (pv.affectedOptionIds.length === 0) {
      faults.push({
        check: "pivot_unknowns",
        code: "pivot_missing_affected_options",
        severity: "error",
        pivotId: pv.id,
        details: { unknownFact: pv.unknownFact },
      });
    }

    for (const optId of pv.affectedOptionIds) {
      if (graph.options.some((o) => o.id === optId)) continue;
      faults.push({
        check: "pivot_unknowns",
        code: "pivot_affects_missing_option",
        severity: "error",
        pivotId: pv.id,
        optionId: optId,
        details: { unknownFact: pv.unknownFact },
      });
    }

    if (pv.blocksImmediateStart) {
      for (const optId of pv.affectedOptionIds) {
        const opt = graph.options.find((o) => o.id === optId);
        if (opt && (opt.declaredVerdict === "recommended" || opt.declaredVerdict === "recommended_with_caveats")) {
          faults.push({
            check: "pivot_unknowns",
            code: "blocking_pivot_ignored_in_verdict",
            severity: "error",
            pivotId: pv.id,
            optionId: optId,
            details: { declaredVerdict: opt.declaredVerdict, unknownFact: pv.unknownFact },
          });
        }
      }
    }
  }

  // =========================================================================
  // CHECK 7: weakest_premise_strength
  // The conclusion is no stronger than its weakest needed premise.
  // =========================================================================
  for (const issue of evaluation.structuralIssues) {
    if (issue.code === "premise_cycle") {
      faults.push({
        check: "weakest_premise_strength",
        code: "premise_cycle",
        severity: "error",
        details: issue.details,
      });
    }
  }

  // Claim-level check: a claim with premises cannot declare a strength stronger than its weakest premise
  for (const claim of graph.claims) {
    if (!claim.premises?.length || !claim.strength) continue;
    let weakestPremiseRank = STRENGTH_RANK.strong;
    let weakestPremiseId: string | undefined;
    for (const pid of claim.premises) {
      const pStrength = evaluation.claimEffectiveStrengths[pid] ?? "insufficient";
      const pRank = STRENGTH_RANK[pStrength];
      if (pRank < weakestPremiseRank) {
        weakestPremiseRank = pRank;
        weakestPremiseId = pid;
      }
    }
    if (STRENGTH_RANK[claim.strength] > weakestPremiseRank) {
      faults.push({
        check: "weakest_premise_strength",
        code: "claim_exceeds_weakest_premise",
        severity: "error",
        claimId: claim.id,
        details: {
          declaredStrength: claim.strength,
          weakestPremiseId: weakestPremiseId ?? null,
          weakestPremiseStrength: weakestPremiseId ? evaluation.claimEffectiveStrengths[weakestPremiseId] : "insufficient",
        },
      });
    }
  }

  // Check for relative-effect estimates whose CI crosses the null (1.0) yet are graded "strong"
  // on an active needed premise (unless non-inferiority/equivalence or explicitly null-qualified).
  const NON_INFERIORITY_RE = /\b(?:non[- ]?inferior\w*|equivalen\w*)\b/i;
  const NULL_QUALIFIED_RE =
    /\b(?:not\s+(?:(?:statistically|clinically)\s+)?(?:significant(?:ly)?|established|shown|demonstrated|clear|different|improved|superior)|no\s+(?:(?:statistically|clinically)\s+)?(?:clear|significant|meaningful|difference|benefit|improvement|advantage|superiority)|(?:did|does)\s+not\s+(?:(?:statistically|clinically)\s+)?(?:significantly\s+)?(?:differ|reach|meet|show|demonstrate|improve|prolong|extend|reduce|achieve|confer|establish)|failed\s+to\s+(?:(?:statistically|clinically|significantly)\s+)?(?:improve|prolong|extend|reduce|show|demonstrate|reach|meet|achieve|differ|establish)|missed\s+(?:its\s+)?(?:(?:primary|statistical)\s+)?(?:boundary|endpoint)|uncertain|inconclusive|immature)\b/i;

  const findCrossingRelativeCi = (
    claim: ClaimNode,
    rows: EditionRow[],
  ): { lower: number; upper: number; resultId: string | null; isPostHoc: boolean } | null => {
    const stmtAndQuote = `${claim.statement} ${claim.quote ?? ""}`;
    if (NON_INFERIORITY_RE.test(stmtAndQuote)) return null;
    const pmid = claim.source.pmid ?? (claim.source.resultId ? store.getPaperResultById(claim.source.resultId)?.pmid : undefined);
    if (pmid) {
      const paper = store.getEntityPure({ id: pmid });
      const paperMeta = `${String(paper?.tldr ?? "")} ${String(paper?.summary ?? "")}`;
      // Only the design's own name counts here: a summary may call two doses "equivalent" in a superiority trial.
      if (/\b(?:non[- ]?inferior\w*|equivalence)\b/i.test(paperMeta)) return null;
    }

    const ratios = rows.filter((row) => {
      const isRatio = row.kind === "relative-effect" || RATIO_MEASURES.has(String(row.measure ?? "").toLowerCase());
      const ci = row.confidenceInterval;
      return isRatio && ci && typeof ci.lower === "number" && typeof ci.upper === "number" && !NON_INFERIORITY_RE.test(`${String(row.source?.text ?? "")} ${String(row.context?.text ?? "")}`);
    });
    const crosses = (row: EditionRow) => row.confidenceInterval.lower <= 1.0 && row.confidenceInterval.upper >= 1.0;
    // A claim that names no result can match several rows of its paper. One subgroup that crosses 1 says nothing about
    // the whole-trial result, so only a claim whose every candidate crosses is inconclusive.
    if (ratios.length && ratios.every(crosses)) {
      const row = ratios[0];
      return {
        lower: row.confidenceInterval.lower,
        upper: row.confidenceInterval.upper,
        resultId: row.id ? String(row.id) : null,
        isPostHoc: String(row.analysis ?? "").toLowerCase() === "post-hoc",
      };
    }
    if (ratios.length) return null;

    // Fallback: parse CI immediately following claim.value in quote for ratio estimates (e.g. web claims)
    if (claim.quote && claim.value && /\b(?:hr|hazard\s+ratio|odds\s+ratio|relative\s+risk|risk\s+ratio)\b/i.test(stmtAndQuote)) {
      const valEsc = claim.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`${valEsc}[^.;]{0,30}?\\bCI\\b[,:\\s]*(\\d+(?:\\.\\d+)?)\\s*(?:to|[-–—,])\\s*(\\d+(?:\\.\\d+)?)`, "i");
      const m = claim.quote.replace(/[·‧]/g, ".").match(re);
      if (m) {
        const lower = Number(m[1]);
        const upper = Number(m[2]);
        if (lower <= 1.0 && upper >= 1.0) {
          return { lower, upper, resultId: null, isPostHoc: false };
        }
      }
    }
    return null;
  };

  const activeNeededClaimIds = premiseClosure(
    graph,
    graph.options
      .filter((o) => o.declaredVerdict !== "not_recommended")
      .flatMap((o) => (o.neededClaimIds?.length ? o.neededClaimIds : o.supportingClaimIds)),
  );
  for (const claim of graph.claims) {
    if (!activeNeededClaimIds.has(claim.id) || supersededSet.has(claim.id)) continue;
    if (claim.strength !== "strong") continue;
    const crossing = findCrossingRelativeCi(claim, rowsBehind(store, claim));
    if (!crossing) continue;
    const nullQualified = NULL_QUALIFIED_RE.test(claim.statement);
    if (!nullQualified || crossing.isPostHoc || claim.subgroupStatus === "exploratory") {
      faults.push({
        check: "weakest_premise_strength",
        code: "inconclusive_ci_graded_strong",
        severity: "error",
        claimId: claim.id,
        details: {
          declaredStrength: claim.strength,
          lower: crossing.lower,
          upper: crossing.upper,
          resultId: crossing.resultId,
        },
      });
    }
  }

  // Option-level check: conclusion strength cannot exceed weakest needed premise strength
  for (const opt of graph.options) {
    if (opt.declaredVerdict === "not_recommended") continue;
    const evalOpt = evaluation.options[opt.id];
    if (!evalOpt) continue;

    const conclusionRank = STRENGTH_RANK[evalOpt.effectiveConclusionStrength];
    const premiseRank = STRENGTH_RANK[evalOpt.weakestPremiseStrength];
    if (conclusionRank > premiseRank) {
      faults.push({
        check: "weakest_premise_strength",
        code: "conclusion_exceeds_weakest_premise",
        severity: "error",
        optionId: opt.id,
        details: {
          declaredVerdict: opt.declaredVerdict,
          conclusionStrength: evalOpt.effectiveConclusionStrength,
          weakestPremiseStrength: evalOpt.weakestPremiseStrength,
          neededClaimIds: opt.neededClaimIds ?? opt.supportingClaimIds,
          claimsWithNoStatedStrength: (opt.neededClaimIds ?? opt.supportingClaimIds).filter((cid) => claimMap.has(cid) && !claimMap.get(cid)!.strength),
          claimEffectiveStrengths: Object.fromEntries(
            (opt.neededClaimIds ?? opt.supportingClaimIds)
              .filter((cid) => claimMap.has(cid))
              .map((cid) => [cid, evaluation.claimEffectiveStrengths[cid]]),
          ),
        },
      });
    }
  }

  // Summarize per-check status
  const checkNames: FormalCheckName[] = [
    "number_quote_match",
    "supersession",
    "graph_defeaters_carried",
    "chained_defeaters",
    "ordered_safety_gates",
    "pivot_unknowns",
    "weakest_premise_strength",
  ];
  const checks = Object.fromEntries(
    checkNames.map((name) => {
      const count = faults.filter((f) => f.check === name).length;
      return [name, { passed: count === 0, faultCount: count }];
    }),
  ) as Record<FormalCheckName, { passed: boolean; faultCount: number }>;

  return {
    status: faults.length === 0 ? "verified" : "faults_found",
    faultCount: faults.length,
    checks,
    faults,
    notCovered,
    evaluation,
  };
}
