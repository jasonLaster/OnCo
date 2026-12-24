/**
 * Advisory trial-entry and doubt-scope evaluation against structured chart facts.
 * Preserves full rule provenance and strict trust discipline:
 * - Only `checked` rules with empty `lost` may return `met` or `not-met`.
 * - `quoted`, `inferred`, and `rejected` rules never constrain eligibility (`unknown`).
 * - `statedAs: "permitted"` never constrains (`unknown`).
 * - Failed trial entry rules are surfaced as caveats (Q2), never removing options.
 * - Doubts are set aside only when `appliesWhen` positively evaluates to `not-met` (Q3).
 */
import {
  evaluateRule,
  factKey,
  loadRules,
  type Atom,
  type Fact,
  type Patient,
  type Reach,
  type Rule,
  type Source,
  type Trust,
  type Verdict,
} from "./criterion";
import { normalizeSituation, type Situation } from "./situation";

export type ChartFact = {
  id?: string;
  kind: "dimension" | "number" | "window" | "treatment" | "text" | "finding";
  status: "live" | "unresolved" | "replaced";
  dimension?: string;
  values?: string[];
  quantity?: string;
  value?: number | string | null;
  unit?: string | null;
  from?: string;
  to?: string;
};

export type ChartRecord = {
  id: string;
  evaluable?: boolean;
  notEvaluableReason?: string;
  situation: Situation;
  facts: ChartFact[];
};

export type RuleProvenanceResult = {
  ruleId: string;
  trialId: string;
  statedAs: Rule["statedAs"];
  trust: Trust;
  reach: Reach;
  verdict: Verdict;
  witness: { ruleIds: string[]; atoms: Atom[] };
  missing: string[];
  source: Source;
};

export type TrialCaveat = {
  ruleId: string;
  trialId: string;
  /** Human-readable trial name for patient-facing display (no raw kebab-case slugs). */
  trialLabel: string;
  statedAs: Rule["statedAs"];
  trust: Trust;
  /** Plain-language patient-facing explanation of why the checked trial entry rule did not match. */
  reason: string;
  atoms: Atom[];
  missing: string[];
  source: Source;
};

export type TrialEvaluation = {
  trialId: string;
  verdict: Verdict;
  totalRules: number;
  loadedRules: number;
  rejectedRules: number;
  checkedRules: number;
  metCount: number;
  notMetCount: number;
  unknownCount: number;
  caveats: TrialCaveat[];
  witnessRuleIds: string[];
  missingFacts: string[];
  rules: RuleProvenanceResult[];
};

export type DoubtScopeEvaluation = {
  doubtId: string;
  ruleId: string;
  verdict: Verdict;
  /** Q3: stops blocking only when checked chart facts positively show it does not apply. */
  setAside: boolean;
  witness: { ruleIds: string[]; atoms: Atom[] };
  missing: string[];
};

export type SetAsideDoubt = {
  id: string;
  kind: "rebutting" | "undermining" | "undercutting";
  statement: string;
  ruleId: string;
  /** Plain-language explanation of why this doubt does not apply for this patient or situation. */
  reason: string;
  witness: { ruleIds: string[]; atoms: Atom[] };
  source: Source;
};

const PERFORMANCE_STATUS_TO_ECOG: Record<string, readonly [number, number]> = {
  "0-1": [0, 1],
  "2": [2, 2],
  "3-4": [3, 4],
};

const RESIDUAL_NODES_TO_AXILLARY: Record<string, readonly string[]> = {
  ypn0: ["none"],
  "ypn-positive": ["1-3", "4-or-more"],
};

/**
 * Project a clinical `Situation` (and optional extra checked `Patient` facts) into a `Patient` fact map
 * suitable for `evaluateRule` / `evaluateDoubtAppliesWhen`.
 */
export function situationToPatient(
  situation: Situation,
  cancerParents?: ReadonlyMap<string, string>,
  extraFacts?: Patient,
): Patient {
  const norm = normalizeSituation(situation, cancerParents);
  const facts: Record<string, Fact | undefined> = {};

  for (const [key, value] of Object.entries(norm)) {
    if (key === "cancer" || !Array.isArray(value) || value.length === 0) continue;
    facts[key] = { values: [...value] };
  }

  if (norm.performanceStatus?.length) {
    const intervals = norm.performanceStatus
      .map(v => PERFORMANCE_STATUS_TO_ECOG[v])
      .filter((r): r is readonly [number, number] => r !== undefined);
    if (intervals.length === norm.performanceStatus.length && intervals.length > 0) {
      const min = Math.min(...intervals.map(r => r[0]));
      const max = Math.max(...intervals.map(r => r[1]));
      facts[JSON.stringify(["ecogScore", "score"])] = { min, max };
      facts[JSON.stringify(["whoPerformanceStatus", "score"])] = { min, max };
    }
  }

  if (norm.residualNodes?.length && !facts.axillaryNodes) {
    const mapped = new Set<string>();
    let allMapped = true;
    for (const v of norm.residualNodes) {
      const targets = RESIDUAL_NODES_TO_AXILLARY[v];
      if (!targets) {
        allMapped = false;
        break;
      }
      for (const t of targets) mapped.add(t);
    }
    if (allMapped && mapped.size > 0) {
      facts.axillaryNodes = { values: [...mapped] };
    }
  }

  if (extraFacts?.facts) {
    for (const [key, value] of Object.entries(extraFacts.facts)) {
      if (value !== undefined) facts[key] = value;
    }
  }

  return extraFacts?.reach ? { facts, reach: extraFacts.reach } : { facts };
}

/**
 * Deterministically project live/unresolved chart facts to a `Patient` fact map.
 * Excludes `replaced` facts, never promotes `text` notes into `finding`s, and applies
 * only unit-exact canonical quantity aliases (`age` -> `ageYears`,
 * `karnofsky-performance-status` -> `karnofsky`, `performanceStatus` -> `ecogScore` /
 * `whoPerformanceStatus`).
 */
export function projectChartToPatient(
  chart: ChartRecord,
  cancerParents?: ReadonlyMap<string, string>,
): Patient {
  if (chart.evaluable === false) {
    throw new Error(`Chart ${chart.id} is marked unevaluable: ${chart.notEvaluableReason ?? "no reason given"}`);
  }
  const { facts } = situationToPatient(chart.situation, cancerParents);

  for (const fact of chart.facts) {
    if (fact.status !== "live" && fact.status !== "unresolved") continue;
    if (fact.kind === "number" && typeof fact.value === "number" && fact.quantity && fact.unit != null) {
      const point: Fact = { min: fact.value, max: fact.value };
      facts[JSON.stringify([fact.quantity, fact.unit])] = point;
      if (fact.quantity === "age" && fact.unit === "years") {
        facts[JSON.stringify(["ageYears", "years"])] = point;
      } else if (fact.quantity === "karnofsky-performance-status" && fact.unit === "%") {
        facts[JSON.stringify(["karnofsky", "%"])] = point;
      }
    } else if (fact.kind === "window" && typeof fact.value === "number" && fact.from && fact.to && fact.unit) {
      facts[JSON.stringify([fact.from, fact.to, fact.unit])] = { min: fact.value, max: fact.value };
    }
  }

  return { facts };
}

/**
 * Evaluate all P1 rules for a single trial against a patient, retaining full provenance
 * and surfacing failed rules as caveats (Q2).
 */
export function evaluateTrialRules(trialId: string, allTrialRules: Rule[], patient: Patient): TrialEvaluation {
  const loaded = loadRules(allTrialRules);
  const rejectedRules = allTrialRules.length - loaded.length;
  const results: RuleProvenanceResult[] = [];
  const caveats: TrialCaveat[] = [];
  const witnessRuleIds = new Set<string>();
  const missingFacts = new Set<string>();
  let metCount = 0;
  let notMetCount = 0;
  let unknownCount = 0;
  let checkedRules = 0;

  for (const rule of loaded) {
    if (rule.trust === "checked" && !rule.lost.length) checkedRules++;
    const res = evaluateRule(rule, patient);
    results.push({
      ruleId: rule.id,
      trialId,
      statedAs: rule.statedAs,
      trust: rule.trust,
      reach: rule.reach,
      verdict: res.verdict,
      witness: res.witness,
      missing: res.missing,
      source: rule.source,
    });
    for (const id of res.witness.ruleIds) witnessRuleIds.add(id);
    for (const m of res.missing) missingFacts.add(m);
    if (res.verdict === "met") {
      metCount++;
    } else if (res.verdict === "not-met") {
      notMetCount++;
      caveats.push({
        ruleId: rule.id,
        trialId,
        trialLabel: formatTrialLabel(trialId),
        statedAs: rule.statedAs,
        trust: rule.trust,
        reason: describeTrialCaveatReason(rule, res.witness, patient),
        atoms: res.witness.atoms,
        missing: res.missing,
        source: rule.source,
      });
    } else {
      unknownCount++;
    }
  }

  const verdict: Verdict =
    notMetCount > 0 ? "not-met" : loaded.length > 0 && unknownCount === 0 ? "met" : "unknown";

  return {
    trialId,
    verdict,
    totalRules: allTrialRules.length,
    loadedRules: loaded.length,
    rejectedRules,
    checkedRules,
    metCount,
    notMetCount,
    unknownCount,
    caveats,
    witnessRuleIds: [...witnessRuleIds],
    missingFacts: [...missingFacts],
    rules: results,
  };
}

/**
 * Q3: Evaluate a doubt's `appliesWhen` rule against a patient.
 * A doubt stops blocking ONLY when checked facts positively evaluate `appliesWhen` to `not-met`.
 */
export function evaluateDoubtAppliesWhen(
  doubtId: string,
  appliesWhen: Rule,
  patient: Patient,
): DoubtScopeEvaluation {
  const res = evaluateRule(appliesWhen, patient);
  return {
    doubtId,
    ruleId: appliesWhen.id,
    verdict: res.verdict,
    setAside: res.verdict === "not-met",
    witness: res.witness,
    missing: res.missing,
  };
}

const DIMENSION_LABELS: Record<string, string> = {
  adjuvantImmunotherapy: "adjuvant immunotherapy",
  axillaryNodes: "axillary lymph nodes",
  boneSarcomaSetting: "bone sarcoma setting",
  clinicalStage: "clinical stage",
  cllLine: "CLL treatment line",
  cllPriorTargeted: "prior targeted therapy",
  cupCourse: "disease course",
  gallbladderT: "gallbladder tumour stage",
  gtnSetting: "gestational trophoblastic neoplasia risk group",
  mesoCheckpointHistory: "prior checkpoint therapy",
  neoadjuvantHer2Therapy: "neoadjuvant HER2 therapy",
  neoadjuvantImmunotherapy: "neoadjuvant immunotherapy",
  osteosarcomaMtpGroup: "osteosarcoma treatment group",
  penileSetting: "penile cancer setting",
  performanceStatus: "performance status",
  residualNodes: "residual lymph nodes",
  thymicHistology: "thymic tumour histology",
};

const QUANTITY_LABELS: Record<string, string> = {
  age: "age",
  ageYears: "age",
  ecogScore: "ECOG performance status",
  karnofsky: "Karnofsky performance status",
  whoPerformanceStatus: "WHO performance status",
};

const KNOWN_TRIAL_LABELS: Record<string, string> = {
  aphinity: "APHINITY",
  alex: "ALEX",
  crown: "CROWN",
  flaura: "FLAURA",
  flaura2: "FLAURA2",
  katherine: "KATHERINE",
  mariposa: "MARIPOSA",
  olympia: "OlympiA",
  "checkmate-9la": "CheckMate 9LA",
  "checkmate-227": "CheckMate 227",
  "destiny-breast05": "DESTINY-Breast05",
  "keynote-024-189": "KEYNOTE-024 / KEYNOTE-189",
  "keynote-407": "KEYNOTE-407",
};

/** Format a corpus trial id for patient-facing display without raw internal slugs. */
export function formatTrialLabel(trialId: string): string {
  const known = KNOWN_TRIAL_LABELS[trialId];
  if (known) return known;
  if (/^nct\d+$/i.test(trialId)) return trialId.toUpperCase();
  if (/^[a-z]+$/.test(trialId) && trialId.length <= 12) return trialId.toUpperCase();
  return trialId
    .split("-")
    .map(w => (/^(nct\d+|\d+|[ivx]+|\d+[a-z]+)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function humanizeToken(raw: string): string {
  return raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function formatDimensionName(dim: string): string {
  return DIMENSION_LABELS[dim] ?? humanizeToken(dim);
}

function formatQuantityName(quantity: string): string {
  return QUANTITY_LABELS[quantity] ?? humanizeToken(quantity);
}

function formatValueList(values: readonly string[]): string {
  const items = values.map(v => humanizeToken(v));
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

function formatNumericRange(
  bounds: { min?: number; max?: number; minExclusive?: boolean; maxExclusive?: boolean },
  unit: string,
): string {
  const unitSuffix = unit && unit !== "score" ? ` ${unit}` : "";
  if (bounds.min !== undefined && bounds.max !== undefined) {
    if (bounds.min === bounds.max) return `${bounds.min}${unitSuffix}`;
    return `${bounds.min} to ${bounds.max}${unitSuffix}`;
  }
  if (bounds.min !== undefined) {
    return `${bounds.minExclusive ? "above" : "at least"} ${bounds.min}${unitSuffix}`;
  }
  if (bounds.max !== undefined) {
    return `${bounds.maxExclusive ? "below" : "at most"} ${bounds.max}${unitSuffix}`;
  }
  return "";
}

function formatNumericFact(fact: { min?: number; max?: number }, unit: string): string {
  const unitSuffix = unit && unit !== "score" ? ` ${unit}` : "";
  if (fact.min !== undefined && fact.max !== undefined) {
    return fact.min === fact.max ? `${fact.min}${unitSuffix}` : `${fact.min} to ${fact.max}${unitSuffix}`;
  }
  if (fact.min !== undefined) return `at least ${fact.min}${unitSuffix}`;
  if (fact.max !== undefined) return `at most ${fact.max}${unitSuffix}`;
  return "";
}

/**
 * Plain-language patient-facing explanation of why a checked Q2 trial entry rule produced a caveat.
 * Uses no internal identifiers, camelCase slugs, or em/en dashes.
 */
export function describeTrialCaveatReason(
  rule: Rule,
  witness: { ruleIds: string[]; atoms: Atom[] },
  patient: Patient,
): string {
  const parts: string[] = [];
  for (const atom of witness.atoms) {
    const fact = patient.facts[factKey(atom)];
    if (atom.atom === "dimension" && fact && "values" in fact && fact.values.length > 0) {
      if (atom.dimension === "axillaryNodes" && atom.values.length === 1 && atom.values[0] === "none" && fact.values.includes("none")) {
        parts.push("Trial excluded node-negative disease; the stated situation is node-negative.");
        continue;
      }
      const dim = formatDimensionName(atom.dimension);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Trial excluded patients when ${dim} is ${patientText}; the stated situation is ${patientText}.`);
      } else {
        parts.push(`Trial required ${dim} to be ${formatValueList(atom.values)}; the stated situation is ${patientText}.`);
      }
    } else if (atom.atom === "number" && fact && !("values" in fact)) {
      const qty = formatQuantityName(atom.quantity);
      const range = formatNumericRange(atom, atom.unit);
      const stated = formatNumericFact(fact, atom.unit);
      if (range && stated) {
        if (rule.statedAs === "excluded") {
          parts.push(`Trial excluded ${qty} ${range}; the stated situation is ${stated}.`);
        } else {
          parts.push(`Trial required ${qty} ${range}; the stated situation is ${stated}.`);
        }
      }
    } else if (atom.atom === "finding" && fact && "values" in fact && fact.values.length > 0) {
      const label = humanizeToken(atom.finding);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Trial excluded patients when ${label} is ${patientText}; the stated finding is ${patientText}.`);
      } else {
        parts.push(`Trial required ${label} to be ${formatValueList(atom.values)}; the stated finding is ${patientText}.`);
      }
    } else if (atom.atom === "window" && fact && !("values" in fact)) {
      const fromLabel = humanizeToken(atom.from);
      const toLabel = humanizeToken(atom.to);
      const range = formatNumericRange(atom, atom.unit);
      const stated = formatNumericFact(fact, atom.unit);
      if (range && stated) {
        parts.push(`Trial required time from ${fromLabel} to ${toLabel} of ${range}; the stated interval is ${stated}.`);
      }
    } else if (atom.atom === "treatment" && fact) {
      const agent = humanizeToken(atom.agentOrClass);
      if (rule.statedAs === "excluded") {
        parts.push(`Trial excluded prior ${agent} treatment matching the stated history.`);
      } else {
        parts.push(`Trial required prior ${agent} treatment not matched by the stated history.`);
      }
    }
  }
  if (parts.length > 0) return [...new Set(parts)].join(" ");
  return "The stated clinical situation falls outside a checked entry criterion for this trial.";
}

/**
 * Plain-language patient-facing explanation of why a Q3 doubt was set aside for a patient/situation.
 * Uses no internal identifiers, camelCase slugs, or em/en dashes.
 */
export function describeSetAsideReason(
  _appliesWhen: Rule,
  witness: { ruleIds: string[]; atoms: Atom[] },
  patient: Patient,
): string {
  const parts: string[] = [];
  for (const atom of witness.atoms) {
    const fact = patient.facts[factKey(atom)];
    if (atom.atom === "dimension" && fact && "values" in fact && fact.values.length > 0) {
      const dim = formatDimensionName(atom.dimension);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Set aside when ${dim} is ${patientText}.`);
      } else {
        parts.push(`Applies when ${dim} is ${formatValueList(atom.values)}; the stated situation is ${patientText}.`);
      }
    } else if (atom.atom === "finding" && fact && "values" in fact && fact.values.length > 0) {
      const label = humanizeToken(atom.finding);
      const patientText = formatValueList(fact.values);
      const overlaps = fact.values.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Set aside when ${label} is ${patientText}.`);
      } else {
        parts.push(`Applies when ${label} is ${formatValueList(atom.values)}; the stated finding is ${patientText}.`);
      }
    }
  }
  if (parts.length > 0) return [...new Set(parts)].join(" ");
  return "Set aside because the stated patient facts fall outside the scope of this concern.";
}

/** Count decimal places of a finite JS number string representation. */
function decimalPlaces(x: number): number {
  if (!Number.isFinite(x) || Number.isInteger(x)) return 0;
  const s = x.toString().toLowerCase();
  const expIdx = s.indexOf("e");
  if (expIdx !== -1) {
    const [mantissa, expStr] = [s.slice(0, expIdx), s.slice(expIdx + 1)];
    const exp = Number(expStr);
    const dot = mantissa.indexOf(".");
    const frac = dot === -1 ? 0 : mantissa.length - dot - 1;
    return Math.max(0, frac - exp);
  }
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
}

/**
 * Exact order-preserving decimal-to-integer scaling for Lean `Bounds` (`Int`).
 * Multiplying finite decimals by 10^k preserves `<`, `<=`, `>`, `>=`, and `=` identically.
 */
export function scaleBoundsToIntegers(
  lo: number,
  hi: number,
  lower: number | undefined,
  upper: number | undefined,
): { lo: number; hi: number; lower: number | null; upper: number | null } {
  const vals = [lo, hi, lower, upper].filter((v): v is number => v !== undefined);
  const scalePow = Math.max(0, ...vals.map(decimalPlaces));
  const factor = 10 ** scalePow;
  const toInt = (v: number) => {
    const scaled = Math.round(v * factor);
    if (!Number.isSafeInteger(scaled)) throw new Error(`Scaled bound out of safe integer range: ${v} * 10^${scalePow}`);
    return scaled;
  };
  return {
    lo: toInt(lo),
    hi: toInt(hi),
    lower: lower === undefined ? null : toInt(lower),
    upper: upper === undefined ? null : toInt(upper),
  };
}
